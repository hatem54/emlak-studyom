/**
 * ============================================
 * EMLAK STÜDYOM - YAZI SERBEST NOKTA DEFORMASYONU
 * modules/text-free-corner.js
 * ============================================
 * 2D metinlerin üst/alt köşe ve orta kenarlarında tutamaç noktaları
 * çıkararak (varsayılan 6 nokta) kullanıcı sürükledikçe metni pürüzsüz
 * biçimde esnetir; nokta ekleme/kaldırma ve tüm noktaları sürüklemeyi destekler.
 */
(function(window) {
    'use strict';

    let _overlayEl = null;
    let _dotsLayerEl = null;
    let _activeEl = null;
    let _active = false;
    let _topPts = [];
    let _botPts = [];
    let _selectedPt = null; // { rail: 'top' | 'bot', idx: number }
    let _lastAddedPt = null; // { rail: 'top' | 'bot', idx: number }
    let _userPickedRail = null; // 'top' | 'bot' | null
    let _rafPending = false;
    let _resizeObs = null;
    let _classObs = null;
    let _internalSync = false;
    let _suppressResizeUntil = 0;
    let _expectedBox = null;

    function _stopObserving() {
        if (_resizeObs) {
            try { _resizeObs.disconnect(); } catch (e) {}
        }
        if (_classObs) {
            try { _classObs.disconnect(); } catch (e) {}
        }
    }

    function _observeActiveEl(el) {
        _stopObserving();
        if (!el) return;
        if (typeof MutationObserver === 'function') {
            if (!_classObs) {
                _classObs = new MutationObserver(() => {
                    if (!_active || !_activeEl) return;
                    if (!_activeEl.isConnected || !_activeEl.classList.contains('el-selected')) {
                        TextFreeCorner.hide();
                    }
                });
            }
            try { _classObs.observe(el, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
        }
        if (typeof ResizeObserver !== 'function') return;
        if (!_resizeObs) {
            _resizeObs = new ResizeObserver(() => {
                if (_internalSync || Date.now() < _suppressResizeUntil || !_active || !_activeEl || !_activeEl.isConnected) return;
                const act = _activeEl;
                const w = act.offsetWidth || parseFloat(act.style.width) || 0;
                const h = act.offsetHeight || parseFloat(act.style.height) || 0;
                if (w <= 0 || h <= 0) return;
                if (act.dataset.textWarpActive !== 'true') {
                    TextFreeCorner.syncBoxFromDom(act);
                    return;
                }
                if (_expectedBox && _expectedBox.w > 10 && _expectedBox.h > 10) {
                    const rx = w / _expectedBox.w;
                    const ry = h / _expectedBox.h;
                    // freequad modunda yalnizca genislik disaridan degistiginde olcekle; PNG yukseklik reflow'unda asla kucultme
                    const widthChanged = Math.abs(rx - 1) > 0.025;
                    const heightChanged = act.dataset.textWarpMode !== 'freequad' && Math.abs(ry - 1) > 0.025;
                    if (widthChanged || heightChanged) {
                        TextFreeCorner.syncScale(act, _expectedBox.w, w, null, null, null, null, _expectedBox.h, h);
                    }
                }
            });
        }
        try { _resizeObs.observe(el); } catch (e) {}
    }

    function _getScale() {
        if (typeof window.getGlobalScale === 'function') {
            const gs = window.getGlobalScale();
            if (typeof gs === 'number' && isFinite(gs) && gs > 0) return gs;
        }
        return (typeof window.scaleFactor === 'number' && window.scaleFactor > 0) ? window.scaleFactor : 1.0;
    }

    function _getActive2DText() {
        if (window.selectedEl && window.selectedEl.isConnected && window.selectedEl.classList &&
            (window.selectedEl.classList.contains('custom-text-el') || window.selectedEl.classList.contains('custom-text-box') || window.selectedEl.classList.contains('editable-text'))) {
            return window.selectedEl;
        }
        return document.querySelector('#canvas-container .canvas-el.el-selected');
    }

    function _toast(msg, type) {
        if (typeof window.showToast === 'function') {
            window.showToast(msg, type || 'info');
        }
    }

    function _computePchipTangents(vals, us) {
        const n = vals.length;
        const m = new Array(n).fill(0);
        if (n < 2) return m;
        if (n === 2) {
            const slope = (vals[1] - vals[0]) / Math.max(1e-4, us[1] - us[0]);
            m[0] = slope;
            m[1] = slope;
            return m;
        }
        const h = [];
        const d = [];
        for (let i = 0; i < n - 1; i++) {
            const hi = Math.max(1e-4, us[i + 1] - us[i]);
            h.push(hi);
            d.push((vals[i + 1] - vals[i]) / hi);
        }
        for (let i = 1; i < n - 1; i++) {
            if (d[i - 1] * d[i] <= 0) {
                m[i] = 0;
            } else {
                const w1 = 2 * h[i] + h[i - 1];
                const w2 = h[i] + 2 * h[i - 1];
                m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
            }
        }
        const edgeSlope = (d0, d1, h0, h1) => {
            let s = ((2 * h0 + h1) * d0 - h0 * d1) / Math.max(1e-4, h0 + h1);
            if (s * d0 <= 0) s = 0;
            else if (d0 * d1 <= 0 && Math.abs(s) > Math.abs(3 * d0)) s = 3 * d0;
            return s;
        };
        m[0] = edgeSlope(d[0], d[1], h[0], h[1]);
        m[n - 1] = edgeSlope(d[n - 2], d[n - 3], h[n - 2], h[n - 3]);
        return m;
    }

    function _buildRailEvaluator(pts) {
        if (!pts || pts.length === 0) return () => ({ x: 0, y: 0 });
        if (pts.length === 1) return () => ({ x: pts[0].x, y: pts[0].y });
        const us = pts.map(p => p.u);
        const xs = pts.map(p => p.x);
        const ys = pts.map(p => p.y);
        const tx = _computePchipTangents(xs, us);
        const ty = _computePchipTangents(ys, us);

        return (u) => {
            const uc = Math.max(0, Math.min(1, u));
            let seg = 0;
            for (let i = 0; i < us.length - 1; i++) {
                seg = i;
                if (uc <= us[i + 1] || i === us.length - 2) break;
            }
            const h = Math.max(1e-4, us[seg + 1] - us[seg]);
            const s = Math.max(0, Math.min(1, (uc - us[seg]) / h));
            const s2 = s * s;
            const s3 = s2 * s;
            const h00 = 2 * s3 - 3 * s2 + 1;
            const h10 = s3 - 2 * s2 + s;
            const h01 = -2 * s3 + 3 * s2;
            const h11 = s3 - s2;
            return {
                x: h00 * xs[seg] + h10 * h * tx[seg] + h01 * xs[seg + 1] + h11 * h * tx[seg + 1],
                y: h00 * ys[seg] + h10 * h * ty[seg] + h01 * ys[seg + 1] + h11 * h * ty[seg + 1]
            };
        };
    }

    function _drawTexturedTriangle(ctx, img, sx0, sy0, sx1, sy1, sx2, sy2, dx0, dy0, dx1, dy1, dx2, dy2) {
        const denom = (sx0 * (sy1 - sy2) + sx1 * (sy2 - sy0) + sx2 * (sy0 - sy1));
        if (Math.abs(denom) < 1e-5) return;

        const cx = (dx0 + dx1 + dx2) / 3;
        const cy = (dy0 + dy1 + dy2) / 3;
        const expand = (x, y) => {
            const vx = x - cx;
            const vy = y - cy;
            const len = Math.hypot(vx, vy) || 1;
            return [x + (vx / len) * 0.32, y + (vy / len) * 0.32];
        };
        const [ex0, ey0] = expand(dx0, dy0);
        const [ex1, ey1] = expand(dx1, dy1);
        const [ex2, ey2] = expand(dx2, dy2);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(ex0, ey0);
        ctx.lineTo(ex1, ey1);
        ctx.lineTo(ex2, ey2);
        ctx.closePath();
        ctx.clip();

        const m11 = (dx0 * (sy1 - sy2) + dx1 * (sy2 - sy0) + dx2 * (sy0 - sy1)) / denom;
        const m12 = (dy0 * (sy1 - sy2) + dy1 * (sy2 - sy0) + dy2 * (sy0 - sy1)) / denom;
        const m21 = (dx0 * (sx2 - sx1) + dx1 * (sx0 - sx2) + dx2 * (sx1 - sx0)) / denom;
        const m22 = (dy0 * (sx2 - sx1) + dy1 * (sx0 - sx2) + dy2 * (sx1 - sx0)) / denom;
        const dx = (dx0 * (sx1 * sy2 - sx2 * sy1) + dx1 * (sx2 * sy0 - sx0 * sy2) + dx2 * (sx0 * sy1 - sx1 * sy0)) / denom;
        const dy = (dy0 * (sx1 * sy2 - sx2 * sy1) + dy1 * (sx2 * sy0 - sx0 * sy2) + dy2 * (sx0 * sy1 - sx1 * sy0)) / denom;

        ctx.transform(m11, m12, m21, m22, dx, dy);
        ctx.drawImage(img, 0, 0);
        ctx.restore();
    }

    function _renderMeshWarped(el, isLiveDrag) {
        if (!el || !window.TextProTools || typeof window.TextProTools.renderPlainTextCanvas !== 'function') return;
        if (!el._freeQuadSrc || !el._freeQuadSrc.canvas) {
            el._freeQuadSrc = window.TextProTools.renderPlainTextCanvas(el, isLiveDrag ? 2.5 : 3.5);
        }
        let src = el._freeQuadSrc;
        if (!src || !src.canvas) return;

        const evalTopAbs = _buildRailEvaluator(_topPts);
        const evalBotAbs = _buildRailEvaluator(_botPts);

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        const checkPt = (p) => {
            if (p.x < minX) minX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.x > maxX) maxX = p.x;
            if (p.y > maxY) maxY = p.y;
        };
        _topPts.forEach(checkPt);
        _botPts.forEach(checkPt);
        const samples = 24;
        for (let i = 0; i <= samples; i++) {
            const u = i / samples;
            checkPt(evalTopAbs(u));
            checkPt(evalBotAbs(u));
        }

        const pad = 6;
        minX -= pad;
        minY -= pad;
        maxX += pad;
        maxY += pad;

        const outW = Math.max(40, Math.ceil(maxX - minX));
        const outH = Math.max(40, Math.ceil(maxY - minY));

        const stretchRatio = Math.max(outW / Math.max(1, src.width || outW), outH / Math.max(1, src.height || outH));
        if (!isLiveDrag) {
            const desiredSrcDpi = Math.min(5.5, Math.max(3.0, stretchRatio * 2.5));
            if (!src.hiDpi || src.hiDpi + 0.35 < desiredSrcDpi) {
                const upgraded = window.TextProTools.renderPlainTextCanvas(el, desiredSrcDpi);
                if (upgraded && upgraded.canvas) {
                    el._freeQuadSrc = upgraded;
                    src = upgraded;
                }
            }
        }

        const dpi = isLiveDrag
            ? 2.0
            : Math.min(3.0, Math.max(2.0, Math.min(2400 / Math.max(1, outW), 2400 / Math.max(1, outH))));

        const outCvs = document.createElement('canvas');
        outCvs.width = Math.round(outW * dpi);
        outCvs.height = Math.round(outH * dpi);
        const oCtx = outCvs.getContext('2d');
        oCtx.scale(dpi, dpi);
        oCtx.imageSmoothingEnabled = true;
        oCtx.imageSmoothingQuality = 'high';

        const evalMeshLocal = (u, v) => {
            const tp = evalTopAbs(u);
            const bp = evalBotAbs(u);
            return {
                x: ((1 - v) * tp.x + v * bp.x) - minX,
                y: ((1 - v) * tp.y + v * bp.y) - minY
            };
        };

        const cols = 28;
        const rows = 10;
        const sw = src.canvas.width;
        const sh = src.canvas.height;

        for (let r = 0; r < rows; r++) {
            const v0 = r / rows;
            const v1 = (r + 1) / rows;
            const sy0 = v0 * sh;
            const sy1 = v1 * sh;
            for (let c = 0; c < cols; c++) {
                const u0 = c / cols;
                const u1 = (c + 1) / cols;
                const sx0 = u0 * sw;
                const sx1 = u1 * sw;

                const d00 = evalMeshLocal(u0, v0);
                const d10 = evalMeshLocal(u1, v0);
                const d11 = evalMeshLocal(u1, v1);
                const d01 = evalMeshLocal(u0, v1);

                _drawTexturedTriangle(oCtx, src.canvas, sx0, sy0, sx1, sy0, sx1, sy1, d00.x, d00.y, d10.x, d10.y, d11.x, d11.y);
                _drawTexturedTriangle(oCtx, src.canvas, sx0, sy0, sx1, sy1, sx0, sy1, d00.x, d00.y, d11.x, d11.y, d01.x, d01.y);
            }
        }

        // CSS rotate/scale daha önce canvasa işlendiyse, çift dönüşümü önlemek için inline transform'u ve scaleX/scaleY'yi temizle
        if (el.dataset.textWarpActive !== 'true' && !el.dataset.preWarpTransformSaved) {
            el.dataset.preWarpTransformSaved = 'true';
            el.dataset.preWarpTransform = el.style.transform || '';
            el.dataset.preWarpRotation = el.dataset.rotation || '0';
            el.dataset.preWarpScale = el.dataset.scale || '1';
            if (el.dataset.scaleX !== undefined) el.dataset.preWarpScaleX = el.dataset.scaleX;
            if (el.dataset.scaleY !== undefined) el.dataset.preWarpScaleY = el.dataset.scaleY;
        }
        const curTransform2D = _getElTransform2D(el);
        if (_hasNonTrivialTransform2D(curTransform2D)) {
            el.style.transform = 'none';
            el.dataset.rotation = '0';
            el.dataset.scale = '1';
            delete el.dataset.scaleX;
            delete el.dataset.scaleY;
            if (el.style && el.style.removeProperty) {
                el.style.removeProperty('--inv-sx');
                el.style.removeProperty('--inv-sy');
            }
        }

        el.style.left = Math.round(minX) + 'px';
        el.style.top = Math.round(minY) + 'px';

        const relMesh = {
            top: _topPts.map(p => ({ x: Number((p.x - minX).toFixed(2)), y: Number((p.y - minY).toFixed(2)), u: Number(p.u.toFixed(4)) })),
            bot: _botPts.map(p => ({ x: Number((p.x - minX).toFixed(2)), y: Number((p.y - minY).toFixed(2)), u: Number(p.u.toFixed(4)) }))
        };
        el.dataset.freeMeshRel = JSON.stringify(relMesh);
        if (_topPts.length >= 2 && _botPts.length >= 2) {
            const corners4 = [_topPts[0], _topPts[_topPts.length - 1], _botPts[_botPts.length - 1], _botPts[0]];
            el.dataset.freeQuadRel = JSON.stringify(corners4.map(pt => ({ x: Number((pt.x - minX).toFixed(2)), y: Number((pt.y - minY).toFixed(2)) })));
        }
        if (src && src.width && src.height) {
            el.dataset.freeRefSize = JSON.stringify({
                w: src.width,
                h: src.height,
                fs: parseFloat(el.style.fontSize) || 64
            });
        }

        const boxW = Math.max(40, Math.round(outW));
        const boxH = Math.max(10, Math.round(outH));
        _internalSync = true;
        _suppressResizeUntil = Date.now() + 450;
        _expectedBox = { w: boxW, h: boxH };
        if (typeof window.TextProTools.applyWarpedImage === 'function') {
            window.TextProTools.applyWarpedImage(el, outCvs.toDataURL('image/png'), outW, outH, 'freequad');
        }
        _expectedBox = { w: boxW, h: boxH };
        requestAnimationFrame(() => { _internalSync = false; });
    }

    function _rebuildDotsDOM() {
        if (!_dotsLayerEl) return;
        _dotsLayerEl.innerHTML = '';

        const makeDots = (arr, rail, labelPrefix) => {
            arr.forEach((p, idx) => {
                const isCorner = (idx === 0 || idx === arr.length - 1);
                const isSel = _selectedPt && _selectedPt.rail === rail && _selectedPt.idx === idx;
                const dot = document.createElement('div');
                dot.className = 'free-corner-dot ' + (isCorner ? 'is-corner' : 'is-mid') + (isSel ? ' is-selected' : '');
                dot.dataset.rail = rail;
                dot.dataset.idx = String(idx);
                if (isCorner) {
                    dot.title = idx === 0 ? `Sol-${labelPrefix} Köşe` : `Sağ-${labelPrefix} Köşe`;
                } else {
                    dot.title = `${labelPrefix} Ara Nokta ${idx} — Düzlem boyunca kaydırıp istediğiniz yeri esnetin`;
                }
                _dotsLayerEl.appendChild(dot);
            });
        };

        makeDots(_topPts, 'top', 'Üst');
        makeDots(_botPts, 'bot', 'Alt');
        _renderOverlayDOM();
    }

    let _cachedVisBounds = null;

    function _computeVisBounds(cc, cw) {
        let minVisX = -Infinity, maxVisX = Infinity, minVisY = -Infinity, maxVisY = Infinity;
        const previewArea = cc ? cc.closest('.preview-area') : null;
        if (cc && previewArea) {
            const ccRect = cc.getBoundingClientRect();
            const paRect = previewArea.getBoundingClientRect();
            if (ccRect.width > 10 && paRect.width > 10) {
                const visScale = ccRect.width / Math.max(1, cw);
                const padPx = 12 / Math.max(0.2, visScale);
                minVisX = (paRect.left - ccRect.left) / visScale + padPx;
                maxVisX = (paRect.right - ccRect.left) / visScale - padPx;
                minVisY = (paRect.top - ccRect.top) / visScale + padPx;
                maxVisY = (paRect.bottom - ccRect.top) / visScale - padPx;
            }
        }
        return { minVisX, maxVisX, minVisY, maxVisY };
    }

    function _renderOverlayDOM(opts) {
        if (!_overlayEl) return;
        const fastTranslate = !!(opts && opts.fastTranslate);
        const sf = _getScale();
        const dotScale = Math.max(1.0, 0.72 / Math.max(0.25, sf));
        if (!fastTranslate) {
            _overlayEl.style.setProperty('--fc-dot-scale', dotScale.toFixed(2));
        }

        const cc = document.getElementById('canvas-container');
        if (cc && !fastTranslate) {
            const cw = parseFloat(cc.style.width) || cc.offsetWidth || 1920;
            const ch = parseFloat(cc.style.height) || cc.offsetHeight || 1080;
            if (_overlayEl.parentElement && _overlayEl.parentElement.classList.contains('canvas-wrapper')) {
                _overlayEl.style.left = '0px';
                _overlayEl.style.top = '0px';
                _overlayEl.style.right = 'auto';
                _overlayEl.style.bottom = 'auto';
                _overlayEl.style.width = cw + 'px';
                _overlayEl.style.height = ch + 'px';
                _overlayEl.style.transformOrigin = 'top left';
                _overlayEl.style.transform = cc.style.transform || `scale(${sf})`;
            }
            _cachedVisBounds = _computeVisBounds(cc, cw);
        }
        const vis = (opts && opts.visBounds) || _cachedVisBounds || (cc ? _computeVisBounds(cc, parseFloat(cc.style.width) || 1920) : { minVisX: -Infinity, maxVisX: Infinity, minVisY: -Infinity, maxVisY: Infinity });
        const { minVisX, maxVisX, minVisY, maxVisY } = vis;

        if (_dotsLayerEl) {
            _dotsLayerEl.querySelectorAll('.free-corner-dot').forEach(dot => {
                const rail = dot.dataset.rail;
                const idx = parseInt(dot.dataset.idx, 10);
                const arr = rail === 'bot' ? _botPts : _topPts;
                const p = arr[idx];
                if (!p) return;
                const drawX = (isFinite(minVisX) && isFinite(maxVisX) && minVisX < maxVisX)
                    ? Math.min(maxVisX, Math.max(minVisX, p.x))
                    : p.x;
                const drawY = (isFinite(minVisY) && isFinite(maxVisY) && minVisY < maxVisY)
                    ? Math.min(maxVisY, Math.max(minVisY, p.y))
                    : p.y;
                dot.style.left = drawX + 'px';
                dot.style.top = drawY + 'px';
                if (!fastTranslate) {
                    const isSel = _selectedPt && _selectedPt.rail === rail && _selectedPt.idx === idx;
                    dot.classList.toggle('is-selected', Boolean(isSel));
                }
            });
        }

        const poly = _overlayEl.querySelector('#freeCornerQuadPoly');
        if (poly && fastTranslate && typeof opts.tx === 'number' && typeof opts.ty === 'number') {
            poly.setAttribute('transform', `translate(${opts.tx.toFixed(1)}, ${opts.ty.toFixed(1)})`);
        } else if (poly && _topPts.length >= 2 && _botPts.length >= 2) {
            if (typeof poly.removeAttribute === 'function') poly.removeAttribute('transform');
            const evalTop = _buildRailEvaluator(_topPts);
            const evalBot = _buildRailEvaluator(_botPts);
            const samples = 24;
            let pts = '';
            for (let i = 0; i <= samples; i++) {
                const p = evalTop(i / samples);
                pts += `${p.x.toFixed(1)},${p.y.toFixed(1)} `;
            }
            for (let i = samples; i >= 0; i--) {
                const p = evalBot(i / samples);
                pts += `${p.x.toFixed(1)},${p.y.toFixed(1)} `;
            }
            poly.setAttribute('points', pts.trim());
        }
    }

    function _reparameterizeAndSortRail(arr, draggedIdx) {
        if (!Array.isArray(arr) || arr.length < 3) return draggedIdx;
        const n = arr.length;
        if (draggedIdx <= 0 || draggedIdx >= n - 1) return draggedIdx;

        const draggedObj = arr[draggedIdx];
        const ax = arr[0].x, ay = arr[0].y;
        const bx = arr[n - 1].x, by = arr[n - 1].y;
        const abx = bx - ax, aby = by - ay;
        const abLen2 = abx * abx + aby * aby;

        if (abLen2 > 1) {
            const mid = arr.slice(1, n - 1).map(p => ({
                p,
                t: ((p.x - ax) * abx + (p.y - ay) * aby) / abLen2
            }));
            mid.sort((a, b) => a.t - b.t);
            for (let i = 0; i < mid.length; i++) {
                arr[i + 1] = mid[i].p;
            }
        }

        const newIdx = arr.indexOf(draggedObj);
        let totalLen = 0;
        const cum = [0];
        for (let i = 1; i < n; i++) {
            totalLen += Math.hypot(arr[i].x - arr[i - 1].x, arr[i].y - arr[i - 1].y);
            cum.push(totalLen);
        }
        arr[0].u = 0;
        arr[n - 1].u = 1;
        if (totalLen > 1e-3) {
            const minGap = 0.015;
            for (let i = 1; i < n - 1; i++) {
                let uVal = cum[i] / totalLen;
                const minAllowed = arr[i - 1].u + minGap;
                const maxAllowed = 1 - (n - 1 - i) * minGap;
                uVal = maxAllowed > minAllowed
                    ? Math.max(minAllowed, Math.min(maxAllowed, uVal))
                    : (i / (n - 1));
                arr[i].u = Number(uVal.toFixed(4));
            }
        }
        return newIdx >= 0 ? newIdx : draggedIdx;
    }

    function _syncRailDotIndices(rail, prevIdx, newIdx, len) {
        if (!_dotsLayerEl || prevIdx === newIdx) return;
        const railDots = Array.from(_dotsLayerEl.querySelectorAll(`.free-corner-dot[data-rail="${rail}"]`))
            .sort((a, b) => parseInt(a.dataset.idx, 10) - parseInt(b.dataset.idx, 10));
        if (railDots.length !== len) return;
        const [movedDot] = railDots.splice(prevIdx, 1);
        railDots.splice(newIdx, 0, movedDot);
        const labelPrefix = rail === 'bot' ? 'Alt' : 'Üst';
        railDots.forEach((d, i) => {
            d.dataset.idx = String(i);
            if (i > 0 && i < len - 1) {
                d.title = `${labelPrefix} Ara Nokta ${i} — Düzlem boyunca kaydırıp istediğiniz yeri esnetin`;
            }
        });
    }

    function _ensureOverlay() {
        const cc = document.getElementById('canvas-container');
        if (!cc) return null;
        const host = cc.closest('.canvas-wrapper') || cc;
        if (_overlayEl && _overlayEl.isConnected) {
            if (_overlayEl.parentElement !== host) host.appendChild(_overlayEl);
            return _overlayEl;
        }

        const ov = document.createElement('div');
        ov.id = 'freeCornerWarpOverlay';
        ov.className = 'free-corner-overlay';
        ov.style.display = 'none';
        ov.innerHTML = `
            <svg class="free-corner-svg"><polygon id="freeCornerQuadPoly" class="free-corner-poly" points=""></polygon></svg>
            <div id="freeCornerDotsLayer"></div>
        `;
        host.appendChild(ov);

        _dotsLayerEl = ov.querySelector('#freeCornerDotsLayer');

        ov.addEventListener('mousedown', (e) => {
            if (e.target.closest('.free-corner-dot') || (_active && _activeEl && e.target.closest('#freeCornerWarpOverlay'))) {
                e.stopPropagation();
            }
        });
        ov.addEventListener('click', (e) => {
            if (e.target.closest('.free-corner-dot') || (_active && _activeEl && e.target.closest('#freeCornerWarpOverlay'))) {
                e.stopPropagation();
            }
        });

        ov.addEventListener('pointerdown', (e) => {
            const dot = e.target.closest('.free-corner-dot');
            if (!dot || !_activeEl) return;
            const rail = dot.dataset.rail === 'bot' ? 'bot' : 'top';
            let idx = parseInt(dot.dataset.idx, 10);
            const arr = rail === 'bot' ? _botPts : _topPts;
            if (!arr[idx]) return;

            _selectedPt = { rail, idx };
            _userPickedRail = rail;
            _renderOverlayDOM();

            let isDown = true;
            window._suppressOutsideDeselectUntil = Date.now() + 60000;
            const startClientX = e.clientX;
            const startClientY = e.clientY;
            const startPx = arr[idx].x;
            const startPy = arr[idx].y;

            const onMove = (mv) => {
                if (!isDown || !_activeEl || !arr[idx]) return;
                window._suppressOutsideDeselectUntil = Date.now() + 60000;
                if (mv.pointerType === 'mouse' && (mv.buttons & 1) === 0) {
                    onUp(mv);
                    return;
                }
                const sf = _getScale();
                const dx = (mv.clientX - startClientX) / sf;
                const dy = (mv.clientY - startClientY) / sf;
                arr[idx].x = Math.round(startPx + dx);
                arr[idx].y = Math.round(startPy + dy);
                if (idx > 0 && idx < arr.length - 1) {
                    const prevIdx = idx;
                    const nextIdx = _reparameterizeAndSortRail(arr, prevIdx);
                    if (nextIdx !== prevIdx) {
                        _syncRailDotIndices(rail, prevIdx, nextIdx, arr.length);
                        idx = nextIdx;
                    }
                    _selectedPt = { rail, idx };
                }
                _renderOverlayDOM();
                if (!_rafPending) {
                    _rafPending = true;
                    requestAnimationFrame(() => {
                        _rafPending = false;
                        if (_activeEl) _renderMeshWarped(_activeEl, true);
                    });
                }
            };

            const onUp = (upEv) => {
                if (!isDown) return;
                isDown = false;
                window._suppressOutsideDeselectUntil = Date.now() + 700;
                if (upEv && upEv.pointerId !== undefined) {
                    try { dot.releasePointerCapture(upEv.pointerId); } catch (ex) {}
                }
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('pointercancel', onUp);
                window.removeEventListener('blur', onUp);
                if (_activeEl) _renderMeshWarped(_activeEl, false);
                if (typeof window.recordHistory === 'function') window.recordHistory('Yazı noktası esnetildi');
                if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
            };

            try { dot.setPointerCapture(e.pointerId); } catch (ex) {}
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
            window.addEventListener('pointercancel', onUp);
            window.addEventListener('blur', onUp);
            e.stopPropagation();
            e.preventDefault();
        });

        _overlayEl = ov;
        return ov;
    }

    function _getElTransform2D(el) {
        let deg = 0;
        let sx = 1;
        let sy = 1;
        if (!el) return { deg, sx, sy };

        const inlineT = (el.style && el.style.transform) ? el.style.transform : '';
        if (el.dataset && nodeHasRotation(el)) {
            const dr = parseFloat(el.dataset.rotation);
            if (isFinite(dr)) deg = dr;
        }
        if (Math.abs(deg) < 0.01 && inlineT) {
            const rotMatch = inlineT.match(/rotate\(\s*([+-]?\d*\.?\d+)\s*(deg|rad|turn)?\s*\)/i);
            if (rotMatch) {
                const v = parseFloat(rotMatch[1]);
                const unit = (rotMatch[2] || 'deg').toLowerCase();
                if (isFinite(v)) {
                    deg = unit === 'rad' ? (v * 180 / Math.PI) : (unit === 'turn' ? v * 360 : v);
                }
            }
        }
        if (el.dataset) {
            const baseS = parseFloat(el.dataset.scale);
            const rawSx = parseFloat(el.dataset.scaleX);
            const rawSy = parseFloat(el.dataset.scaleY);
            if (isFinite(rawSx) && Math.abs(rawSx) > 0.01) sx = rawSx;
            else if (isFinite(baseS) && Math.abs(baseS) > 0.01) sx = baseS;
            if (isFinite(rawSy) && Math.abs(rawSy) > 0.01) sy = rawSy;
            else if (isFinite(baseS) && Math.abs(baseS) > 0.01) sy = baseS;
        }
        if (inlineT) {
            const scMatch = inlineT.match(/scale\(\s*([+-]?\d*\.?\d+)(?:\s*,\s*([+-]?\d*\.?\d+))?\s*\)/i);
            if (scMatch && sx === 1 && sy === 1) {
                const s1 = parseFloat(scMatch[1]);
                const s2 = scMatch[2] !== undefined ? parseFloat(scMatch[2]) : s1;
                if (isFinite(s1) && Math.abs(s1) > 0.01) sx = s1;
                if (isFinite(s2) && Math.abs(s2) > 0.01) sy = s2;
            }
        }
        if (Math.abs(deg) < 0.01 && !nodeHasRotation(el) && typeof window.getComputedStyle === 'function') {
            try {
                const ct = window.getComputedStyle(el).transform;
                if (ct && ct !== 'none') {
                    const mMatch = ct.match(/^matrix\(([^)]+)\)/);
                    if (mMatch) {
                        const parts = mMatch[1].split(',').map(v => parseFloat(v.trim()));
                        if (parts.length >= 4 && parts.every(isFinite)) {
                            deg = Math.atan2(parts[1], parts[0]) * 180 / Math.PI;
                            if (sx === 1 && sy === 1) {
                                const mx = Math.hypot(parts[0], parts[1]);
                                const my = Math.hypot(parts[2], parts[3]);
                                if (mx > 0.01) sx = mx;
                                if (my > 0.01) sy = my;
                            }
                        }
                    }
                }
            } catch (ex) {}
        }
        return { deg, sx, sy };
    }

    function nodeHasRotation(el) {
        return !!(el && el.dataset && el.dataset.rotation !== undefined && el.dataset.rotation !== '');
    }

    function _hasNonTrivialTransform2D(t) {
        return !!(t && (Math.abs(t.deg) > 0.05 || Math.abs(t.sx - 1) > 0.005 || Math.abs(t.sy - 1) > 0.005));
    }

    function _applyTransform2DToPoints(pts, cx, cy, t) {
        if (!_hasNonTrivialTransform2D(t)) return pts;
        const rad = t.deg * Math.PI / 180;
        const cosA = Math.cos(rad);
        const sinA = Math.sin(rad);
        return pts.map(p => {
            const dx = (p.x - cx) * t.sx;
            const dy = (p.y - cy) * t.sy;
            return {
                x: Math.round(cx + dx * cosA - dy * sinA),
                y: Math.round(cy + dx * sinA + dy * cosA),
                u: p.u
            };
        });
    }

    function _initRotatedDefaultCorners(el, left, top, w, h) {
        const rawTop = [
            { x: left, y: top, u: 0 },
            { x: left + w / 2, y: top, u: 0.5 },
            { x: left + w, y: top, u: 1 }
        ];
        const rawBot = [
            { x: left, y: top + h, u: 0 },
            { x: left + w / 2, y: top + h, u: 0.5 },
            { x: left + w, y: top + h, u: 1 }
        ];
        const t = _getElTransform2D(el);
        const cx = left + w / 2;
        const cy = top + h / 2;
        _topPts = _applyTransform2DToPoints(rawTop, cx, cy, t);
        _botPts = _applyTransform2DToPoints(rawBot, cx, cy, t);
    }

    function _initCornersFromElement(el) {
        const left = parseFloat(el.style.left) || el.offsetLeft || 0;
        const top = parseFloat(el.style.top) || el.offsetTop || 0;
        const w = el.offsetWidth || 240;
        const h = el.offsetHeight || 70;
        const t = _getElTransform2D(el);
        const cx = left + w / 2;
        const cy = top + h / 2;

        if (el.dataset.freeMeshRel) {
            try {
                const rel = JSON.parse(el.dataset.freeMeshRel);
                if (rel && Array.isArray(rel.top) && rel.top.length >= 2 && Array.isArray(rel.bot) && rel.bot.length >= 2) {
                    const loadedTop = rel.top.map(p => ({ x: Math.round(left + p.x), y: Math.round(top + p.y), u: Number(p.u) }));
                    const loadedBot = rel.bot.map(p => ({ x: Math.round(left + p.x), y: Math.round(top + p.y), u: Number(p.u) }));
                    _topPts = _applyTransform2DToPoints(loadedTop, cx, cy, t);
                    _botPts = _applyTransform2DToPoints(loadedBot, cx, cy, t);
                    return;
                }
            } catch (e) {}
        }

        if (el.dataset.freeQuadRel) {
            try {
                const rel = JSON.parse(el.dataset.freeQuadRel);
                if (Array.isArray(rel) && rel.length === 4) {
                    const p0 = { x: Math.round(left + rel[0].x), y: Math.round(top + rel[0].y), u: 0 };
                    const p1 = { x: Math.round(left + rel[1].x), y: Math.round(top + rel[1].y), u: 1 };
                    const p2 = { x: Math.round(left + rel[2].x), y: Math.round(top + rel[2].y), u: 1 };
                    const p3 = { x: Math.round(left + rel[3].x), y: Math.round(top + rel[3].y), u: 0 };
                    const loadedTop = [p0, { x: Math.round((p0.x + p1.x) / 2), y: Math.round((p0.y + p1.y) / 2), u: 0.5 }, p1];
                    const loadedBot = [p3, { x: Math.round((p3.x + p2.x) / 2), y: Math.round((p3.y + p2.y) / 2), u: 0.5 }, p2];
                    _topPts = _applyTransform2DToPoints(loadedTop, cx, cy, t);
                    _botPts = _applyTransform2DToPoints(loadedBot, cx, cy, t);
                    return;
                }
            } catch (e) {}
        }

        // Varsayılan 6 nokta: 4 köşe + üst ve alt orta noktalar (CSS dönüş açısı uygulanmış)
        _initRotatedDefaultCorners(el, left, top, w, h);
    }

    const TextFreeCorner = {
        toggle: function() {
            const el = _getActive2DText();
            if (!el) {
                const eng = window.ThreeDEngine;
                const is3DActive = eng && typeof eng.isActive === 'function' && eng.isActive();
                const has3DEl = is3DActive && (
                    (typeof eng.getActiveElement === 'function' && !!eng.getActiveElement()) ||
                    (typeof eng.getElements === 'function' && eng.getElements().length > 0)
                );
                if (has3DEl && typeof eng.toggleCornerPin === 'function') {
                    this.hide();
                    if (typeof eng.isSelected === 'function' && !eng.isSelected() && typeof eng.setSelected === 'function') {
                        eng.setSelected(true, { silent: true, openPanel: false });
                    }
                    eng.toggleCornerPin();
                    return;
                }
                _toast('Önce noktalarından esnetmek istediğiniz yazıyı seçin.', 'warning');
                return;
            }
            if (_active && _activeEl === el) {
                this.hide();
                return;
            }
            this.openForElement(el);
        },

        openForElement: function(el) {
            if (!el) return;
            if (el.classList.contains('locked-el') || el.dataset.locked === 'true') {
                _toast('Öge kilitli. Düzenlemek için önce kilidi açın.', 'info');
                return;
            }
            const ov = _ensureOverlay();
            if (!ov) return;
            document.querySelectorAll('.free-corner-editing').forEach(n => n.classList.remove('free-corner-editing'));
            _activeEl = el;
            _active = true;
            _selectedPt = null;
            _lastAddedPt = null;
            _userPickedRail = null;
            el.classList.add('free-corner-editing');
            if (window.TextProTools && typeof window.TextProTools.renderPlainTextCanvas === 'function') {
                el._freeQuadSrc = window.TextProTools.renderPlainTextCanvas(el);
            }
            const hadStoredMesh = !!(el.dataset.freeMeshRel || el.dataset.freeQuadRel);
            _initCornersFromElement(el);
            if (!hadStoredMesh && el._freeQuadSrc && !el.dataset.freeRefSize) {
                el.dataset.freeRefSize = JSON.stringify({
                    w: el._freeQuadSrc.width || el.offsetWidth || 240,
                    h: el._freeQuadSrc.height || el.offsetHeight || 70,
                    fs: parseFloat(el.style.fontSize) || 64
                });
            }
            ov.style.display = 'block';
            _expectedBox = { w: el.offsetWidth || 240, h: el.offsetHeight || 70 };
            _rebuildDotsDOM();
            _observeActiveEl(el);
            const btn = document.getElementById('btnTextFreeCorner');
            if (btn) btn.classList.add('active');
            const quickPanel = document.getElementById('freeCornerQuickSettings');
            if (quickPanel) quickPanel.style.display = 'flex';
        },

        hide: function() {
            const prevEl = _activeEl;
            _stopObserving();
            _active = false;
            _activeEl = null;
            _selectedPt = null;
            _expectedBox = null;
            document.querySelectorAll('.free-corner-editing').forEach(n => n.classList.remove('free-corner-editing'));
            if (_overlayEl) _overlayEl.style.display = 'none';
            const btn = document.getElementById('btnTextFreeCorner');
            if (btn) btn.classList.remove('active');
            const quickPanel = document.getElementById('freeCornerQuickSettings');
            if (quickPanel) quickPanel.style.display = 'none';
            if (prevEl && prevEl.isConnected && prevEl.classList.contains('el-selected') && typeof window.addTextHandles === 'function') {
                window.addTextHandles(prevEl);
            }
        },

        isActiveFor: function(el) {
            return !!(_active && el && _activeEl === el);
        },

        getActiveElement: function() {
            return (_active && _activeEl && _activeEl.isConnected) ? _activeEl : null;
        },

        syncBoxFromDom: function(el) {
            if (!el || !_active || _activeEl !== el) return;
            if (el.dataset.textWarpActive === 'true') {
                this.refreshFromElement(el);
                return;
            }
            const left = parseFloat(el.style.left) || el.offsetLeft || 0;
            const top = parseFloat(el.style.top) || el.offsetTop || 0;
            const w = el.offsetWidth || 240;
            const h = el.offsetHeight || 70;
            _initRotatedDefaultCorners(el, left, top, w, h);
            _expectedBox = { w, h };
            if (window.TextProTools && typeof window.TextProTools.renderPlainTextCanvas === 'function') {
                el._freeQuadSrc = window.TextProTools.renderPlainTextCanvas(el);
                if (el._freeQuadSrc) {
                    el.dataset.freeRefSize = JSON.stringify({
                        w: el._freeQuadSrc.width || w,
                        h: el._freeQuadSrc.height || h,
                        fs: parseFloat(el.style.fontSize) || 64
                    });
                }
            }
            _renderOverlayDOM();
        },

        addPoint: function() {
            let el = _activeEl;
            if (!el || !el.isConnected) {
                el = _getActive2DText();
                if (!el) {
                    _toast('Önce nokta eklemek istediğiniz yazıyı seçin.', 'warning');
                    return;
                }
                this.openForElement(el);
            } else if (!_active) {
                this.openForElement(el);
            }

            const rail = _userPickedRail
                ? _userPickedRail
                : (_topPts.length <= _botPts.length ? 'top' : 'bot');
            const arr = rail === 'bot' ? _botPts : _topPts;

            if (arr.length >= 12) {
                _toast('Bu kenarda en fazla 12 nokta eklenebilir.', 'warning');
                return;
            }

            // En geniş aralığın tam ortasına mevcut eğri üzerindeki konumu koruyarak nokta ekle
            let bestSeg = 0;
            let bestGap = -1;
            for (let i = 0; i < arr.length - 1; i++) {
                const gap = arr[i + 1].u - arr[i].u;
                if (gap > bestGap + 1e-4) {
                    bestGap = gap;
                    bestSeg = i;
                }
            }
            const newU = (arr[bestSeg].u + arr[bestSeg + 1].u) / 2;
            const evalRail = _buildRailEvaluator(arr);
            const ptOnCurve = evalRail(newU);
            const insertIdx = bestSeg + 1;

            arr.splice(insertIdx, 0, {
                x: Math.round(ptOnCurve.x),
                y: Math.round(ptOnCurve.y),
                u: newU
            });

            _selectedPt = { rail, idx: insertIdx };
            _lastAddedPt = { rail, idx: insertIdx };
            _userPickedRail = null; // Sonraki tıklamada üst/alt kenarı dengeli dağıt

            _rebuildDotsDOM();
            if (_activeEl && _activeEl.dataset.textWarpActive !== 'true' && window.TextProTools && typeof window.TextProTools.renderPlainTextCanvas === 'function') {
                _activeEl._freeQuadSrc = window.TextProTools.renderPlainTextCanvas(_activeEl);
            }
            _renderMeshWarped(_activeEl);
            if (typeof window.recordHistory === 'function') window.recordHistory('Yazıya serbest nokta eklendi');
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        },

        removePoint: function() {
            if (!_active || !_activeEl) {
                const el = _getActive2DText();
                if (!el) {
                    _toast('Önce bir yazı seçip Serbest Köşe modunu açın.', 'warning');
                    return;
                }
                this.openForElement(el);
            }

            let targetRail = null;
            let targetIdx = -1;

            if (_selectedPt) {
                const arr = _selectedPt.rail === 'bot' ? _botPts : _topPts;
                if (_selectedPt.idx > 0 && _selectedPt.idx < arr.length - 1) {
                    targetRail = _selectedPt.rail;
                    targetIdx = _selectedPt.idx;
                }
            }

            if (targetIdx === -1 && _lastAddedPt) {
                const arr = _lastAddedPt.rail === 'bot' ? _botPts : _topPts;
                if (_lastAddedPt.idx > 0 && _lastAddedPt.idx < arr.length - 1) {
                    targetRail = _lastAddedPt.rail;
                    targetIdx = _lastAddedPt.idx;
                }
            }

            if (targetIdx === -1) {
                if (_botPts.length > _topPts.length && _botPts.length > 2) {
                    targetRail = 'bot';
                    targetIdx = _botPts.length - 2;
                } else if (_topPts.length > 2) {
                    targetRail = 'top';
                    targetIdx = _topPts.length - 2;
                } else if (_botPts.length > 2) {
                    targetRail = 'bot';
                    targetIdx = _botPts.length - 2;
                }
            }

            if (targetIdx === -1) {
                _toast('Köşe noktaları kaldırılamaz, en az 4 köşe kalmalıdır.', 'warning');
                return;
            }

            const arr = targetRail === 'bot' ? _botPts : _topPts;
            arr.splice(targetIdx, 1);
            _selectedPt = null;
            _lastAddedPt = null;

            _rebuildDotsDOM();
            if (_activeEl && _activeEl.dataset.textWarpActive !== 'true' && window.TextProTools && typeof window.TextProTools.renderPlainTextCanvas === 'function') {
                _activeEl._freeQuadSrc = window.TextProTools.renderPlainTextCanvas(_activeEl);
            }
            _renderMeshWarped(_activeEl);
            if (typeof window.recordHistory === 'function') window.recordHistory('Yazıdan serbest nokta kaldırıldı');
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        },

        syncScale: function(el, oldW, newW, oldLeft, oldTop, newLeft, newTop, oldH, newH) {
            if (!el || !el.dataset || (!el.dataset.freeMeshRel && !el.dataset.freeQuadRel)) return;
            const ratioX = Math.max(0.05, (parseFloat(newW) || 1) / Math.max(1, parseFloat(oldW) || 1));
            const ratioY = (typeof newH === 'number' && typeof oldH === 'number' && oldH > 1)
                ? Math.max(0.05, newH / oldH)
                : ratioX;
            const nL = (typeof newLeft === 'number' && isFinite(newLeft)) ? newLeft : (parseFloat(el.style.left) || el.offsetLeft || 0);
            const nT = (typeof newTop === 'number' && isFinite(newTop)) ? newTop : (parseFloat(el.style.top) || el.offsetTop || 0);

            if (el.dataset.freeMeshRel) {
                try {
                    const rel = JSON.parse(el.dataset.freeMeshRel);
                    if (rel && Array.isArray(rel.top) && Array.isArray(rel.bot)) {
                        rel.top = rel.top.map(p => ({ x: Number((p.x * ratioX).toFixed(2)), y: Number((p.y * ratioY).toFixed(2)), u: p.u }));
                        rel.bot = rel.bot.map(p => ({ x: Number((p.x * ratioX).toFixed(2)), y: Number((p.y * ratioY).toFixed(2)), u: p.u }));
                        el.dataset.freeMeshRel = JSON.stringify(rel);
                        if (_active && _activeEl === el) {
                            _topPts = rel.top.map(p => ({ x: nL + p.x, y: nT + p.y, u: Number(p.u) }));
                            _botPts = rel.bot.map(p => ({ x: nL + p.x, y: nT + p.y, u: Number(p.u) }));
                        }
                    }
                } catch (e) {}
            }
            if (el.dataset.freeQuadRel) {
                try {
                    const q = JSON.parse(el.dataset.freeQuadRel);
                    if (Array.isArray(q)) {
                        el.dataset.freeQuadRel = JSON.stringify(q.map(p => ({
                            x: Number((p.x * ratioX).toFixed(2)),
                            y: Number((p.y * ratioY).toFixed(2))
                        })));
                    }
                } catch (e) {}
            }
            if (el.dataset.freeRefSize) {
                try {
                    const ref = JSON.parse(el.dataset.freeRefSize);
                    if (ref && ref.w && ref.h) {
                        el.dataset.freeRefSize = JSON.stringify({
                            w: ref.w * ratioX,
                            h: ref.h * ratioY,
                            fs: parseFloat(el.style.fontSize) || (ref.fs ? ref.fs * ratioX : 64)
                        });
                    }
                } catch (e) {}
            }
            if (_active && _activeEl === el) {
                _expectedBox = {
                    w: Math.round(parseFloat(newW) || el.offsetWidth || 40),
                    h: Math.round((typeof newH === 'number' && newH > 0) ? newH : (el.offsetHeight || 40))
                };
                _renderOverlayDOM();
            }
        },

        refreshFromElement: function(el) {
            if (!el) return;
            if (!_active || _activeEl !== el) {
                if (!el.dataset.freeMeshRel && !el.dataset.freeQuadRel) return;
                _initCornersFromElement(el);
            }
            const preserveShape = !!el._preserveFreeMeshShapeOnce;
            if (el._preserveFreeMeshShapeOnce) delete el._preserveFreeMeshShapeOnce;
            let prevRef = null;
            if (el.dataset.freeRefSize) {
                try { prevRef = JSON.parse(el.dataset.freeRefSize); } catch (e) {}
            }
            if (window.TextProTools && typeof window.TextProTools.renderPlainTextCanvas === 'function') {
                el._freeQuadSrc = window.TextProTools.renderPlainTextCanvas(el);
            }
            const src = el._freeQuadSrc;
            if (!preserveShape && src && prevRef && prevRef.w > 1 && prevRef.h > 1 && _topPts.length >= 2 && _botPts.length >= 2) {
                const sx = src.width / prevRef.w;
                const sy = src.height / prevRef.h;
                if (Math.abs(sx - 1) > 0.015 || Math.abs(sy - 1) > 0.015) {
                    let minX = Infinity, minY = Infinity;
                    _topPts.forEach(p => { if (p.x < minX) minX = p.x; if (p.y < minY) minY = p.y; });
                    _botPts.forEach(p => { if (p.x < minX) minX = p.x; if (p.y < minY) minY = p.y; });
                    if (isFinite(minX) && isFinite(minY)) {
                        _topPts = _topPts.map(p => ({
                            x: minX + (p.x - minX) * sx,
                            y: minY + (p.y - minY) * sy,
                            u: p.u
                        }));
                        _botPts = _botPts.map(p => ({
                            x: minX + (p.x - minX) * sx,
                            y: minY + (p.y - minY) * sy,
                            u: p.u
                        }));
                    }
                }
            }
            _renderMeshWarped(el);
            if (_active && _activeEl === el) _renderOverlayDOM();
        },

        clearForElement: function(el) {
            if (el) {
                delete el.dataset.freeMeshRel;
                delete el.dataset.freeQuadRel;
                delete el.dataset.freeRefSize;
                delete el._freeQuadSrc;
            }
            if (_activeEl === el) this.hide();
        },

        _onHostDragTranslate: function(el, dx, dy) {
            if (!_active || !_activeEl || _activeEl !== el || !_overlayEl) return;
            if (_dotsLayerEl) {
                _dotsLayerEl.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
            }
            const poly = _overlayEl.querySelector('#freeCornerQuadPoly');
            if (poly) {
                poly.setAttribute('transform', `translate(${dx.toFixed(2)}, ${dy.toFixed(2)})`);
            }
        },

        _onHostDragCommit: function(el, dx, dy) {
            if (!_active || !_activeEl || _activeEl !== el) return;
            if (_dotsLayerEl) _dotsLayerEl.style.transform = '';
            const poly = _overlayEl ? _overlayEl.querySelector('#freeCornerQuadPoly') : null;
            if (poly && typeof poly.removeAttribute === 'function') poly.removeAttribute('transform');
            if (dx || dy) {
                _topPts = _topPts.map(p => ({ x: p.x + dx, y: p.y + dy, u: p.u }));
                _botPts = _botPts.map(p => ({ x: p.x + dx, y: p.y + dy, u: p.u }));
            }
            _expectedBox = {
                w: parseFloat(el.style.width) || el.offsetWidth || 40,
                h: parseFloat(el.style.height) || el.offsetHeight || 40
            };
            _renderOverlayDOM();
        },

        resetActive: function() {
            const el = _activeEl || _getActive2DText();
            if (!el) {
                _toast('Önce sıfırlanacak bir 2D yazı seçin.', 'warning');
                return;
            }
            if (window.TextProTools && typeof window.TextProTools.resetWarp === 'function') {
                window.TextProTools.resetWarp();
            } else {
                this.clearForElement(el);
            }
            this.openForElement(el);
            if (typeof window.recordHistory === 'function') window.recordHistory('Serbest köşe sıfırlandı');
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        }
    };

    window.TextFreeCorner = TextFreeCorner;

    window.addEventListener('DOMContentLoaded', () => {
        const cc = document.getElementById('canvas-container');
        if (!cc) return;
        cc.addEventListener('pointerdown', (e) => {
            if (!_active) return;
            if (e.target.closest('#freeCornerWarpOverlay, .free-corner-dot')) return;
            const hitEl = e.target.closest('.canvas-el');
            if (hitEl && hitEl === _activeEl) {
                if (_activeEl._gpuTranslateActive || _activeEl.classList.contains('dragging')) return;
                const startL = parseFloat(_activeEl.style.left) || _activeEl.offsetLeft || 0;
                const startT = parseFloat(_activeEl.style.top) || _activeEl.offsetTop || 0;
                const startW = Math.max(1, _activeEl.offsetWidth || 1);
                const startH = Math.max(1, _activeEl.offsetHeight || 1);
                const snapTop = _topPts.map(p => ({ ...p }));
                const snapBot = _botPts.map(p => ({ ...p }));
                let snapRef = null;
                if (_activeEl.dataset.freeRefSize) {
                    try { snapRef = JSON.parse(_activeEl.dataset.freeRefSize); } catch (ex) {}
                }
                const dragVisBounds = _computeVisBounds(cc, parseFloat(cc.style.width) || cc.offsetWidth || 1920);
                _cachedVisBounds = dragVisBounds;
                const isAlreadyWarped = _activeEl.dataset.textWarpActive === 'true';
                let dragSyncRaf = null;

                const applyDragSync = (isFinal) => {
                    if (!_activeEl) return;
                    const curL = parseFloat(_activeEl.style.left) || startL;
                    const curT = parseFloat(_activeEl.style.top) || startT;
                    const curW = isAlreadyWarped ? startW : Math.max(1, _activeEl.offsetWidth || startW);
                    const curH = isAlreadyWarped ? startH : Math.max(1, _activeEl.offsetHeight || startH);
                    const sx = curW / startW;
                    const sy = curH / startH;
                    if (!isAlreadyWarped && (Math.abs(sx - 1) > 0.01 || Math.abs(sy - 1) > 0.01)) {
                        _initRotatedDefaultCorners(_activeEl, curL, curT, curW, curH);
                        _expectedBox = { w: curW, h: curH };
                        _renderOverlayDOM({ visBounds: dragVisBounds });
                        return;
                    }
                    _topPts = snapTop.map(p => ({
                        x: curL + (p.x - startL) * sx,
                        y: curT + (p.y - startT) * sy,
                        u: p.u
                    }));
                    _botPts = snapBot.map(p => ({
                        x: curL + (p.x - startL) * sx,
                        y: curT + (p.y - startT) * sy,
                        u: p.u
                    }));
                    _expectedBox = { w: curW, h: curH };
                    if (isFinal) {
                        _renderOverlayDOM({ visBounds: dragVisBounds });
                    } else {
                        _renderOverlayDOM({
                            fastTranslate: true,
                            visBounds: dragVisBounds,
                            tx: curL - startL,
                            ty: curT - startT
                        });
                    }
                };

                const syncMove = (mv) => {
                    window._suppressOutsideDeselectUntil = Date.now() + 60000;
                    if (mv && mv.type === 'pointermove' && mv.pointerType === 'mouse' && (mv.buttons & 1) === 0) {
                        syncEnd();
                        return;
                    }
                    if (!dragSyncRaf) {
                        dragSyncRaf = requestAnimationFrame(() => {
                            dragSyncRaf = null;
                            applyDragSync(false);
                        });
                    }
                };
                const syncEnd = () => {
                    if (dragSyncRaf) {
                        cancelAnimationFrame(dragSyncRaf);
                        dragSyncRaf = null;
                    }
                    applyDragSync(true);
                    window._suppressOutsideDeselectUntil = Date.now() + 700;
                    if (_activeEl) {
                        const curL = parseFloat(_activeEl.style.left) || startL;
                        const curT = parseFloat(_activeEl.style.top) || startT;
                        const curW = isAlreadyWarped ? startW : Math.max(1, _activeEl.offsetWidth || startW);
                        const curH = isAlreadyWarped ? startH : Math.max(1, _activeEl.offsetHeight || startH);
                        const sx = curW / startW;
                        const sy = curH / startH;
                        if (Math.abs(sx - 1) > 0.01 || Math.abs(sy - 1) > 0.01) {
                            if (_activeEl.dataset.textWarpActive === 'true') {
                                _activeEl.dataset.freeMeshRel = JSON.stringify({
                                    top: _topPts.map(p => ({ x: Number((p.x - curL).toFixed(2)), y: Number((p.y - curT).toFixed(2)), u: p.u })),
                                    bot: _botPts.map(p => ({ x: Number((p.x - curL).toFixed(2)), y: Number((p.y - curT).toFixed(2)), u: p.u }))
                                });
                                if (_topPts.length >= 2 && _botPts.length >= 2) {
                                    const c4 = [_topPts[0], _topPts[_topPts.length - 1], _botPts[_botPts.length - 1], _botPts[0]];
                                    _activeEl.dataset.freeQuadRel = JSON.stringify(c4.map(pt => ({ x: Number((pt.x - curL).toFixed(2)), y: Number((pt.y - curT).toFixed(2)) })));
                                }
                            }
                            if (snapRef && snapRef.w && snapRef.h) {
                                _activeEl.dataset.freeRefSize = JSON.stringify({
                                    w: snapRef.w * sx,
                                    h: snapRef.h * sy,
                                    fs: parseFloat(_activeEl.style.fontSize) || (snapRef.fs ? snapRef.fs * sx : 64)
                                });
                            }
                        }
                    }
                    window.removeEventListener('pointermove', syncMove);
                    window.removeEventListener('pointerup', syncEnd);
                    window.removeEventListener('pointercancel', syncEnd);
                    window.removeEventListener('blur', syncEnd);
                };
                window.addEventListener('pointermove', syncMove);
                window.addEventListener('pointerup', syncEnd);
                window.addEventListener('pointercancel', syncEnd);
                window.addEventListener('blur', syncEnd);
                return;
            }
            const ccRect = cc.getBoundingClientRect();
            const cw = parseFloat(cc.style.width) || cc.offsetWidth || 1920;
            const ch = parseFloat(cc.style.height) || cc.offsetHeight || 1080;
            const lx = (e.clientX - ccRect.left) * (cw / Math.max(1, ccRect.width));
            const ly = (e.clientY - ccRect.top) * (ch / Math.max(1, ccRect.height));
            let nearWarpPoly = false;
            if (_topPts.length > 0 && _botPts.length > 0) {
                let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                _topPts.forEach(p => { if (p.x < minX) minX = p.x; if (p.y < minY) minY = p.y; if (p.x > maxX) maxX = p.x; if (p.y > maxY) maxY = p.y; });
                _botPts.forEach(p => { if (p.x < minX) minX = p.x; if (p.y < minY) minY = p.y; if (p.x > maxX) maxX = p.x; if (p.y > maxY) maxY = p.y; });
                if (lx >= minX - 24 && lx <= maxX + 24 && ly >= minY - 24 && ly <= maxY + 24) {
                    nearWarpPoly = true;
                }
            }
            if (!nearWarpPoly) {
                TextFreeCorner.hide();
            }
        });
        window.addEventListener('keydown', (e) => {
            if (_active && e.key === 'Escape') {
                TextFreeCorner.hide();
            }
        });
        window.addEventListener('resize', () => {
            if (_active) _renderOverlayDOM();
        });
    });
})(window);
