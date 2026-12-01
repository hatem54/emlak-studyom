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
                if (_internalSync || !_active || !_activeEl || !_activeEl.isConnected) return;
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
                    if (Math.abs(rx - 1) > 0.015 || Math.abs(ry - 1) > 0.015) {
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
            : Math.min(4.0, Math.max(2.5, Math.min(3600 / Math.max(1, outW), 3600 / Math.max(1, outH))));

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

        _internalSync = true;
        _expectedBox = { w: Math.max(40, Math.round(outW)), h: Math.max(10, Math.round(outH)) };
        if (typeof window.TextProTools.applyWarpedImage === 'function') {
            window.TextProTools.applyWarpedImage(el, outCvs.toDataURL('image/png'), outW, outH, 'freequad');
        }
        _expectedBox = {
            w: el.offsetWidth || Math.max(40, Math.round(outW)),
            h: el.offsetHeight || Math.max(10, Math.round(outH))
        };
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
                    dot.title = `${labelPrefix} Ara Nokta ${idx} (Sürükleyerek esnetin)`;
                }
                _dotsLayerEl.appendChild(dot);
            });
        };

        makeDots(_topPts, 'top', 'Üst');
        makeDots(_botPts, 'bot', 'Alt');
        _renderOverlayDOM();
    }

    function _renderOverlayDOM() {
        if (!_overlayEl) return;
        const sf = _getScale();
        const dotScale = Math.max(1.0, 0.72 / Math.max(0.25, sf));
        _overlayEl.style.setProperty('--fc-dot-scale', dotScale.toFixed(2));

        if (_dotsLayerEl) {
            _dotsLayerEl.querySelectorAll('.free-corner-dot').forEach(dot => {
                const rail = dot.dataset.rail;
                const idx = parseInt(dot.dataset.idx, 10);
                const arr = rail === 'bot' ? _botPts : _topPts;
                const p = arr[idx];
                if (!p) return;
                dot.style.left = p.x + 'px';
                dot.style.top = p.y + 'px';
                const isSel = _selectedPt && _selectedPt.rail === rail && _selectedPt.idx === idx;
                dot.classList.toggle('is-selected', Boolean(isSel));
            });
        }

        const poly = _overlayEl.querySelector('#freeCornerQuadPoly');
        if (poly && _topPts.length >= 2 && _botPts.length >= 2) {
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

    function _ensureOverlay() {
        const cc = document.getElementById('canvas-container');
        if (!cc) return null;
        if (_overlayEl && _overlayEl.isConnected) return _overlayEl;

        const ov = document.createElement('div');
        ov.id = 'freeCornerWarpOverlay';
        ov.className = 'free-corner-overlay';
        ov.style.display = 'none';
        ov.innerHTML = `
            <svg class="free-corner-svg"><polygon id="freeCornerQuadPoly" class="free-corner-poly" points=""></polygon></svg>
            <div id="freeCornerDotsLayer"></div>
        `;
        cc.appendChild(ov);

        _dotsLayerEl = ov.querySelector('#freeCornerDotsLayer');

        ov.addEventListener('mousedown', (e) => {
            if (e.target.closest('.free-corner-dot') || (_active && _activeEl && e.target.closest('#freeCornerWarpOverlay'))) {
                e.stopPropagation();
            }
        });

        ov.addEventListener('pointerdown', (e) => {
            const dot = e.target.closest('.free-corner-dot');
            if (!dot || !_activeEl) return;
            const rail = dot.dataset.rail === 'bot' ? 'bot' : 'top';
            const idx = parseInt(dot.dataset.idx, 10);
            const arr = rail === 'bot' ? _botPts : _topPts;
            if (!arr[idx]) return;

            _selectedPt = { rail, idx };
            _userPickedRail = rail;
            _renderOverlayDOM();

            let isDown = true;
            const startClientX = e.clientX;
            const startClientY = e.clientY;
            const startPx = arr[idx].x;
            const startPy = arr[idx].y;

            const onMove = (mv) => {
                if (!isDown || !_activeEl || !arr[idx]) return;
                if (mv.pointerType === 'mouse' && (mv.buttons & 1) === 0) {
                    onUp(mv);
                    return;
                }
                const sf = _getScale();
                const dx = (mv.clientX - startClientX) / sf;
                const dy = (mv.clientY - startClientY) / sf;
                arr[idx].x = Math.round(startPx + dx);
                arr[idx].y = Math.round(startPy + dy);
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

    function _initCornersFromElement(el) {
        const left = parseFloat(el.style.left) || el.offsetLeft || 0;
        const top = parseFloat(el.style.top) || el.offsetTop || 0;
        const w = el.offsetWidth || 240;
        const h = el.offsetHeight || 70;

        if (el.dataset.freeMeshRel) {
            try {
                const rel = JSON.parse(el.dataset.freeMeshRel);
                if (rel && Array.isArray(rel.top) && rel.top.length >= 2 && Array.isArray(rel.bot) && rel.bot.length >= 2) {
                    _topPts = rel.top.map(p => ({ x: Math.round(left + p.x), y: Math.round(top + p.y), u: Number(p.u) }));
                    _botPts = rel.bot.map(p => ({ x: Math.round(left + p.x), y: Math.round(top + p.y), u: Number(p.u) }));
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
                    _topPts = [p0, { x: Math.round((p0.x + p1.x) / 2), y: Math.round((p0.y + p1.y) / 2), u: 0.5 }, p1];
                    _botPts = [p3, { x: Math.round((p3.x + p2.x) / 2), y: Math.round((p3.y + p2.y) / 2), u: 0.5 }, p2];
                    return;
                }
            } catch (e) {}
        }

        // Varsayılan 6 nokta: 4 köşe + üst ve alt orta noktalar
        _topPts = [
            { x: Math.round(left), y: Math.round(top), u: 0 },
            { x: Math.round(left + w / 2), y: Math.round(top), u: 0.5 },
            { x: Math.round(left + w), y: Math.round(top), u: 1 }
        ];
        _botPts = [
            { x: Math.round(left), y: Math.round(top + h), u: 0 },
            { x: Math.round(left + w / 2), y: Math.round(top + h), u: 0.5 },
            { x: Math.round(left + w), y: Math.round(top + h), u: 1 }
        ];
    }

    const TextFreeCorner = {
        toggle: function() {
            const el = _getActive2DText();
            if (!el) {
                const is3DActive = window.ThreeDEngine && typeof window.ThreeDEngine.isActive === 'function' && window.ThreeDEngine.isActive();
                _toast(is3DActive
                    ? 'Serbest Köşe 2D yazılar içindir; önce tuvalden bir 2D yazı seçin.'
                    : 'Önce noktalarından esnetmek istediğiniz yazıyı seçin.', 'warning');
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
            _topPts = [
                { x: Math.round(left), y: Math.round(top), u: 0 },
                { x: Math.round(left + w / 2), y: Math.round(top), u: 0.5 },
                { x: Math.round(left + w), y: Math.round(top), u: 1 }
            ];
            _botPts = [
                { x: Math.round(left), y: Math.round(top + h), u: 0 },
                { x: Math.round(left + w / 2), y: Math.round(top + h), u: 0.5 },
                { x: Math.round(left + w), y: Math.round(top + h), u: 1 }
            ];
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
            let prevRef = null;
            if (el.dataset.freeRefSize) {
                try { prevRef = JSON.parse(el.dataset.freeRefSize); } catch (e) {}
            }
            if (window.TextProTools && typeof window.TextProTools.renderPlainTextCanvas === 'function') {
                el._freeQuadSrc = window.TextProTools.renderPlainTextCanvas(el);
            }
            const src = el._freeQuadSrc;
            if (src && prevRef && prevRef.w > 1 && prevRef.h > 1 && _topPts.length >= 2 && _botPts.length >= 2) {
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

                const syncMove = (mv) => {
                    if (mv && mv.type === 'pointermove' && mv.pointerType === 'mouse' && (mv.buttons & 1) === 0) {
                        syncEnd();
                        return;
                    }
                    if (!_activeEl) return;
                    const curL = parseFloat(_activeEl.style.left) || _activeEl.offsetLeft || 0;
                    const curT = parseFloat(_activeEl.style.top) || _activeEl.offsetTop || 0;
                    const curW = Math.max(1, _activeEl.offsetWidth || startW);
                    const curH = Math.max(1, _activeEl.offsetHeight || startH);
                    const sx = curW / startW;
                    const sy = curH / startH;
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
                    _renderOverlayDOM();
                };
                const syncEnd = () => {
                    syncMove();
                    if (_activeEl) {
                        const curL = parseFloat(_activeEl.style.left) || _activeEl.offsetLeft || 0;
                        const curT = parseFloat(_activeEl.style.top) || _activeEl.offsetTop || 0;
                        const curW = Math.max(1, _activeEl.offsetWidth || startW);
                        const curH = Math.max(1, _activeEl.offsetHeight || startH);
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
    });
})(window);
