/**
 * Emlak Stüdyom - Rozet Satır Bazlı Metin Ayarları (modules/callout-line-styles.js)
 * Birden fazla metin satırına sahip tüm rozet ve callout tiplerinde (SVG Rozetler,
 * Mixkit Sade Callout kartları ve Neon İkon Blokları) her satırın boyutunu, kalınlığını
 * (Kalın / İnce) ve rengini birbirinden bağımsız yönetir.
 */
(function (global) {
    'use strict';

    let _activeLineIdx = 0;
    let _lastTargetHost = null;

    function _toHex(color) {
        if (!color) return '#ffffff';
        if (typeof global._toSvgHexColor === 'function') {
            return global._toSvgHexColor(color) || '#ffffff';
        }
        const c = String(color).trim().toLowerCase();
        if (c === 'white' || c === '#fff') return '#ffffff';
        if (c === 'black' || c === '#000') return '#000000';
        if (/^#[0-9a-f]{6}$/i.test(c)) return c;
        const m = c.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
        if (m) {
            const hex = [m[1], m[2], m[3]].map(v => Math.max(0, Math.min(255, parseInt(v, 10) || 0)).toString(16).padStart(2, '0')).join('');
            return '#' + hex;
        }
        return '#ffffff';
    }

    function _resolveTarget() {
        const el = (typeof global.selectedCalloutEl !== 'undefined' && global.selectedCalloutEl)
            ? global.selectedCalloutEl
            : (global.selectedEl || null);
        if (!el || !el.isConnected) return null;
        return el.closest ? (el.closest('.callout-wrap') || el) : el;
    }

    function _getSvgNodes(host) {
        if (!host) return [];
        const svg = host.querySelector ? host.querySelector('svg:not(.dco-leader-svg)') : null;
        if (!svg) return [];
        if (typeof global.getEditableSvgTextNodes === 'function') {
            return global.getEditableSvgTextNodes(svg);
        }
        return Array.from(svg.querySelectorAll('text')).filter(t => !t.closest('defs'));
    }

    function _parseNeonLineStyles(neonEl) {
        try {
            const raw = neonEl && neonEl.dataset ? neonEl.dataset.coLineStylesJson : '';
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) return parsed;
            }
        } catch (e) {}
        return [];
    }

    function _readSvgNodeOffset(node) {
        if (!node || !node.dataset) return { tx: 0, ty: 0 };
        return {
            tx: parseFloat(node.dataset.tx) || 0,
            ty: parseFloat(node.dataset.ty) || 0
        };
    }

    function setSvgNodeOffset(node, rawTx, rawTy) {
        if (!node || !node.dataset) return;
        const tx = Math.round((parseFloat(rawTx) || 0) * 10) / 10;
        const ty = Math.round((parseFloat(rawTy) || 0) * 10) / 10;
        if (tx === 0) delete node.dataset.tx; else node.dataset.tx = String(tx);
        if (ty === 0) delete node.dataset.ty; else node.dataset.ty = String(ty);

        const tag = (node.tagName || '').toLowerCase();
        if (tag === 'tspan') {
            if (node.dataset.origAttrSaved !== '1') {
                node.dataset.origAttrSaved = '1';
                node.dataset.origHasX = node.hasAttribute('x') ? '1' : '0';
                node.dataset.origHasY = node.hasAttribute('y') ? '1' : '0';
                node.dataset.origAttrX = node.getAttribute('x') || '';
                node.dataset.origAttrY = node.getAttribute('y') || '';
                node.dataset.origAttrDx = node.getAttribute('dx') || '';
                node.dataset.origAttrDy = node.getAttribute('dy') || '';
            }
            if (node.dataset.origHasX === '1') {
                const bx = parseFloat(node.dataset.origAttrX) || 0;
                node.setAttribute('x', tx === 0 ? node.dataset.origAttrX : String(bx + tx));
            } else {
                const bdx = parseFloat(node.dataset.origAttrDx) || 0;
                if (tx === 0) {
                    if (node.dataset.origAttrDx) node.setAttribute('dx', node.dataset.origAttrDx);
                    else node.removeAttribute('dx');
                } else {
                    node.setAttribute('dx', String(bdx + tx));
                }
            }
            if (node.dataset.origHasY === '1') {
                const by = parseFloat(node.dataset.origAttrY) || 0;
                node.setAttribute('y', ty === 0 ? node.dataset.origAttrY : String(by + ty));
            } else {
                const bdy = parseFloat(node.dataset.origAttrDy) || 0;
                if (ty === 0) {
                    if (node.dataset.origAttrDy) node.setAttribute('dy', node.dataset.origAttrDy);
                    else node.removeAttribute('dy');
                } else {
                    node.setAttribute('dy', String(bdy + ty));
                }
            }
        } else {
            if (node.dataset.origTransformSaved !== '1') {
                node.dataset.origTransformSaved = '1';
                node.dataset.origTransform = node.getAttribute('transform') || '';
            }
            const baseTf = (node.dataset.origTransform || '').trim();
            const tr = (tx !== 0 || ty !== 0) ? `translate(${tx}, ${ty})` : '';
            const combined = [tr, baseTf].filter(Boolean).join(' ');
            if (combined) node.setAttribute('transform', combined);
            else node.removeAttribute('transform');
            const svg = node.closest ? node.closest('svg') : null;
            if (svg && (tx !== 0 || ty !== 0)) svg.style.overflow = 'visible';
        }
        if (node.style && node.style.transform) node.style.transform = '';
    }

    function _getDynamicLineDescriptors(dynWrap) {
        const d = dynWrap.dataset || {};
        const baseFs = parseFloat(d.dcoFontSize || '14') || 14;
        const baseColor = _toHex(d.dcoTextColor || '#0f172a');
        const accentColor = _toHex(d.dcoAccentColor || '#0284c7');
        const out = [];
        if ((d.dcoBadge || '').trim()) {
            out.push({
                kind: 'dco-badge',
                label: 'Etiket',
                fontSize: parseFloat(d.dcoBadgeSize) || Math.max(8, Math.round(9 * Math.max(0.65, baseFs / 14))),
                isBold: (parseInt(d.dcoBadgeWeight || '700', 10) || 700) >= 600,
                color: _toHex(d.dcoBadgeColor || accentColor),
                tx: parseFloat(d.dcoBadgeTx) || 0,
                ty: parseFloat(d.dcoBadgeTy) || 0
            });
        }
        out.push({
            kind: 'dco-title',
            label: out.length === 0 ? '1. Satır' : 'Başlık',
            fontSize: parseFloat(d.dcoTitleSize) || baseFs,
            isBold: (parseInt(d.dcoTitleWeight || '800', 10) || 800) >= 600,
            color: _toHex(d.dcoTitleColor || baseColor),
            tx: parseFloat(d.dcoTitleTx) || 0,
            ty: parseFloat(d.dcoTitleTy) || 0
        });
        if ((d.dcoSubtitle || '').trim()) {
            out.push({
                kind: 'dco-sub',
                label: out.length === 1 ? '2. Satır' : 'Alt Yazı',
                fontSize: parseFloat(d.dcoSubSize) || Math.max(10, Math.round(baseFs * 0.78)),
                isBold: (parseInt(d.dcoSubWeight || '500', 10) || 500) >= 600,
                color: _toHex(d.dcoSubColor || baseColor),
                tx: parseFloat(d.dcoSubTx) || 0,
                ty: parseFloat(d.dcoSubTy) || 0
            });
        }
        return out;
    }

    function _inspectLines(target) {
        if (!target || !target.classList) return { mode: 'none', lines: [] };

        if (target.classList.contains('dynamic-callout-wrap')) {
            return { mode: 'dynamic', host: target, lines: _getDynamicLineDescriptors(target) };
        }

        const neonEl = target.classList.contains('co-neon-block')
            ? target
            : (target.querySelector ? target.querySelector('.co-neon-block') : null);
        if (neonEl) {
            const labelLines = String(neonEl.dataset?.coLabel || '').split('\n').filter(s => s.trim() !== '');
            const baseFs = parseFloat(neonEl.dataset?.coTextSize || '14') || 14;
            const baseCol = _toHex(neonEl.dataset?.coTextColor || '#ffffff');
            const saved = _parseNeonLineStyles(neonEl);
            const lines = labelLines.map((txt, idx) => {
                const st = saved[idx] || {};
                return {
                    kind: 'neon-line',
                    idx,
                    label: `${idx + 1}. Satır`,
                    fontSize: parseFloat(st.size) || baseFs,
                    isBold: (parseInt(st.weight || '800', 10) || 800) >= 600,
                    color: _toHex(st.color || baseCol),
                    tx: parseFloat(st.tx) || 0,
                    ty: parseFloat(st.ty) || 0
                };
            });
            return { mode: 'neon', host: neonEl, lines };
        }

        const svg = target.querySelector ? target.querySelector('svg:not(.dco-leader-svg)') : null;
        if (svg) {
            if (typeof global._ensureSvgTextOriginalMetrics === 'function') {
                global._ensureSvgTextOriginalMetrics(svg);
            }
            const nodes = _getSvgNodes(target);
            const lines = nodes.map((n, idx) => {
                if (!n.dataset.origFw) {
                    const fwAttr = (n.getAttribute('font-weight') || (n.style && n.style.fontWeight) || '400').trim().toLowerCase();
                    n.dataset.origFw = (fwAttr === 'bold') ? '700' : (String(parseInt(fwAttr, 10) || 400));
                }
                if (!n.dataset.origFill) {
                    n.dataset.origFill = n.getAttribute('fill') || (n.style && n.style.fill) || '#ffffff';
                }
                const fs = parseFloat(n.getAttribute('font-size') || (n.style && n.style.fontSize) || n.dataset.origFs) || 14;
                const fwRaw = (n.getAttribute('font-weight') || (n.style && n.style.fontWeight) || n.dataset.origFw || '400').trim().toLowerCase();
                const fwNum = (fwRaw === 'bold') ? 700 : (parseInt(fwRaw, 10) || 400);
                const col = _toHex(n.getAttribute('fill') || (n.style && n.style.fill) || '#ffffff');
                const off = _readSvgNodeOffset(n);
                return {
                    kind: 'svg-node',
                    node: n,
                    svg,
                    idx,
                    label: `${idx + 1}. Satır`,
                    fontSize: fs,
                    isBold: fwNum >= 600,
                    color: col,
                    tx: off.tx,
                    ty: off.ty
                };
            });
            return { mode: 'svg', host: target, svg, lines };
        }

        return { mode: 'none', lines: [] };
    }

    function _renderControls(info) {
        const container = document.getElementById('coPerLineControls');
        if (!container) return;

        if (!info || !info.lines || info.lines.length < 1) {
            container.style.display = 'none';
            if (global.CalloutPanelUI && typeof global.CalloutPanelUI.syncVisibility === 'function') {
                global.CalloutPanelUI.syncVisibility(false);
            }
            return;
        }

        container.style.display = 'block';
        if (_activeLineIdx >= info.lines.length || _activeLineIdx < 0) {
            _activeLineIdx = 0;
        }

        const tabsRow = document.getElementById('coLineSelectorRow');
        if (tabsRow) {
            tabsRow.innerHTML = '';
            tabsRow.style.display = info.lines.length >= 2 ? 'flex' : 'none';
            if (info.lines.length >= 2) {
                info.lines.forEach((line, idx) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'btn-action' + (idx === _activeLineIdx ? ' active' : '');
                    btn.style.cssText = 'flex:1 1 0; min-width:0; height:28px; margin:0 !important; padding:0 6px; font-size:11px; white-space:nowrap;';
                    btn.textContent = line.label;
                    btn.title = `${line.label} ayarlarını düzenle`;
                    btn.onclick = () => selectLine(idx);
                    tabsRow.appendChild(btn);
                });
            }
        }

        const cur = info.lines[_activeLineIdx] || info.lines[0];
        const sizeInput = document.getElementById('coLineFontSize');
        const sizeVal = document.getElementById('coLineFontSizeVal');
        if (sizeInput && cur) {
            const clamped = Math.max(6, Math.min(96, Math.round(cur.fontSize * 2) / 2));
            sizeInput.value = String(clamped);
            if (sizeVal) sizeVal.textContent = (Number.isInteger(clamped) ? clamped : clamped.toFixed(1)) + 'px';
        }

        const btnBold = document.getElementById('coLineWeightBold');
        const btnNormal = document.getElementById('coLineWeightNormal');
        if (btnBold) btnBold.classList.toggle('active', !!cur.isBold);
        if (btnNormal) btnNormal.classList.toggle('active', !cur.isBold);

        const colorInput = document.getElementById('coLineColor');
        if (colorInput && cur) {
            colorInput.value = cur.color || '#ffffff';
        }

        const offsetVal = document.getElementById('coLineOffsetVal');
        if (offsetVal && cur) {
            const tx = Math.round(cur.tx || 0);
            const ty = Math.round(cur.ty || 0);
            const fx = tx > 0 ? `+${tx}` : String(tx);
            const fy = ty > 0 ? `+${ty}` : String(ty);
            offsetVal.textContent = `${fx}, ${fy}px`;
        }
        if (global.CalloutPanelUI && typeof global.CalloutPanelUI.syncVisibility === 'function') {
            global.CalloutPanelUI.syncVisibility(true);
        }
    }

    function syncPanel(targetEl) {
        const target = targetEl
            ? (targetEl.closest ? (targetEl.closest('.callout-wrap') || targetEl) : targetEl)
            : _resolveTarget();
        if (target !== _lastTargetHost) {
            _lastTargetHost = target;
            _activeLineIdx = 0;
        }
        const info = _inspectLines(target);
        _renderControls(info);
    }

    function selectLine(idx) {
        _activeLineIdx = Math.max(0, parseInt(idx, 10) || 0);
        syncPanel();
    }

    function selectNode(node) {
        const target = _resolveTarget();
        if (!target || !node) return;
        const info = _inspectLines(target);
        if (info.mode === 'svg') {
            const foundIdx = info.lines.findIndex(l => l.node === node || (l.node && l.node.contains && l.node.contains(node)));
            if (foundIdx !== -1) {
                _activeLineIdx = foundIdx;
                _renderControls(info);
            }
        }
    }

    function _commit(recordLabel) {
        if (recordLabel && typeof global.recordHistory === 'function') {
            global.recordHistory(recordLabel);
        }
        if (typeof global.requestAutoSave === 'function') {
            global.requestAutoSave();
        }
    }

    function applyLineSize(rawVal) {
        const target = _resolveTarget();
        if (!target) return;
        const val = parseFloat(rawVal);
        if (isNaN(val) || val <= 0) return;

        const sizeVal = document.getElementById('coLineFontSizeVal');
        if (sizeVal) sizeVal.textContent = (Number.isInteger(val) ? val : val.toFixed(1)) + 'px';

        const info = _inspectLines(target);
        const line = info.lines[_activeLineIdx];
        if (!line) return;

        if (info.mode === 'svg' && line.node) {
            line.node.setAttribute('font-size', String(val));
            if (line.node.style && line.node.style.fontSize) line.node.style.fontSize = '';
            const curScale = parseFloat(info.svg?.dataset?.coTextScale || '1') || 1;
            line.node.dataset.origFs = (val / curScale).toFixed(2);
            line.node.dataset.lineCustomFs = String(val);
            if (info.svg) info.svg.style.overflow = 'visible';
        } else if (info.mode === 'dynamic') {
            if (line.kind === 'dco-badge') info.host.dataset.dcoBadgeSize = String(val);
            else if (line.kind === 'dco-title') info.host.dataset.dcoTitleSize = String(val);
            else if (line.kind === 'dco-sub') info.host.dataset.dcoSubSize = String(val);
            if (global.DynamicCallout && typeof global.DynamicCallout.applyCardVisuals === 'function') {
                global.DynamicCallout.applyCardVisuals(info.host);
            }
        } else if (info.mode === 'neon') {
            const arr = _parseNeonLineStyles(info.host);
            arr[_activeLineIdx] = Object.assign({}, arr[_activeLineIdx], { size: val });
            info.host.dataset.coLineStylesJson = JSON.stringify(arr);
            if (typeof global.renderCalloutFromDataset === 'function') {
                global.renderCalloutFromDataset(info.host);
            }
        }
        _commit();
    }

    function applyLineWeight(weightVal) {
        const target = _resolveTarget();
        if (!target) return;
        const isBold = (String(weightVal) === 'bold' || parseInt(weightVal, 10) >= 600);
        const fwStr = isBold ? '700' : '400';

        const info = _inspectLines(target);
        const line = info.lines[_activeLineIdx];
        if (!line) return;

        if (info.mode === 'svg' && line.node) {
            line.node.setAttribute('font-weight', fwStr);
            if (line.node.style) line.node.style.fontWeight = fwStr;
        } else if (info.mode === 'dynamic') {
            if (line.kind === 'dco-badge') info.host.dataset.dcoBadgeWeight = fwStr;
            else if (line.kind === 'dco-title') info.host.dataset.dcoTitleWeight = isBold ? '800' : '400';
            else if (line.kind === 'dco-sub') info.host.dataset.dcoSubWeight = fwStr;
            if (global.DynamicCallout && typeof global.DynamicCallout.applyCardVisuals === 'function') {
                global.DynamicCallout.applyCardVisuals(info.host);
            }
        } else if (info.mode === 'neon') {
            const arr = _parseNeonLineStyles(info.host);
            arr[_activeLineIdx] = Object.assign({}, arr[_activeLineIdx], { weight: isBold ? '800' : '400' });
            info.host.dataset.coLineStylesJson = JSON.stringify(arr);
            if (typeof global.renderCalloutFromDataset === 'function') {
                global.renderCalloutFromDataset(info.host);
            }
        }

        _renderControls(_inspectLines(target));
        _commit('Satır Kalınlığı Değiştirildi');
    }

    function applyLineColor(hexColor) {
        const target = _resolveTarget();
        if (!target || !hexColor) return;
        const info = _inspectLines(target);
        const line = info.lines[_activeLineIdx];
        if (!line) return;

        if (info.mode === 'svg' && line.node) {
            line.node.setAttribute('fill', hexColor);
            if (line.node.style && line.node.style.fill) line.node.style.fill = '';
            line.node.dataset.lineCustomFill = hexColor;
        } else if (info.mode === 'dynamic') {
            if (line.kind === 'dco-badge') info.host.dataset.dcoBadgeColor = hexColor;
            else if (line.kind === 'dco-title') info.host.dataset.dcoTitleColor = hexColor;
            else if (line.kind === 'dco-sub') info.host.dataset.dcoSubColor = hexColor;
            if (global.DynamicCallout && typeof global.DynamicCallout.applyCardVisuals === 'function') {
                global.DynamicCallout.applyCardVisuals(info.host);
            }
        } else if (info.mode === 'neon') {
            const arr = _parseNeonLineStyles(info.host);
            arr[_activeLineIdx] = Object.assign({}, arr[_activeLineIdx], { color: hexColor });
            info.host.dataset.coLineStylesJson = JSON.stringify(arr);
            if (typeof global.renderCalloutFromDataset === 'function') {
                global.renderCalloutFromDataset(info.host);
            }
        }
        _commit();
    }

    function resetLineSize() {
        const target = _resolveTarget();
        if (!target) return;
        const info = _inspectLines(target);
        const line = info.lines[_activeLineIdx];
        if (!line) return;

        if (info.mode === 'svg' && line.node) {
            delete line.node.dataset.lineCustomFs;
            const origFs = parseFloat(line.node.dataset.origFs) || 14;
            const curScale = parseFloat(info.svg?.dataset?.coTextScale || '1') || 1;
            const nextFs = Math.max(4, origFs * curScale);
            line.node.setAttribute('font-size', nextFs.toFixed(2).replace(/\.00$/, ''));
        } else if (info.mode === 'dynamic') {
            if (line.kind === 'dco-badge') delete info.host.dataset.dcoBadgeSize;
            else if (line.kind === 'dco-title') delete info.host.dataset.dcoTitleSize;
            else if (line.kind === 'dco-sub') delete info.host.dataset.dcoSubSize;
            if (global.DynamicCallout && typeof global.DynamicCallout.applyCardVisuals === 'function') {
                global.DynamicCallout.applyCardVisuals(info.host);
            }
        } else if (info.mode === 'neon') {
            const arr = _parseNeonLineStyles(info.host);
            if (arr[_activeLineIdx]) delete arr[_activeLineIdx].size;
            info.host.dataset.coLineStylesJson = JSON.stringify(arr);
            if (typeof global.renderCalloutFromDataset === 'function') {
                global.renderCalloutFromDataset(info.host);
            }
        }
        _renderControls(_inspectLines(target));
        _commit('Satır Boyutu Sıfırlandı');
    }

    function _applyOffsetForLine(info, line, nextTx, nextTy) {
        if (info.mode === 'svg' && line.node) {
            setSvgNodeOffset(line.node, nextTx, nextTy);
        } else if (info.mode === 'dynamic') {
            if (line.kind === 'dco-badge') {
                if (nextTx === 0) delete info.host.dataset.dcoBadgeTx; else info.host.dataset.dcoBadgeTx = String(nextTx);
                if (nextTy === 0) delete info.host.dataset.dcoBadgeTy; else info.host.dataset.dcoBadgeTy = String(nextTy);
            } else if (line.kind === 'dco-title') {
                if (nextTx === 0) delete info.host.dataset.dcoTitleTx; else info.host.dataset.dcoTitleTx = String(nextTx);
                if (nextTy === 0) delete info.host.dataset.dcoTitleTy; else info.host.dataset.dcoTitleTy = String(nextTy);
            } else if (line.kind === 'dco-sub') {
                if (nextTx === 0) delete info.host.dataset.dcoSubTx; else info.host.dataset.dcoSubTx = String(nextTx);
                if (nextTy === 0) delete info.host.dataset.dcoSubTy; else info.host.dataset.dcoSubTy = String(nextTy);
            }
            if (global.DynamicCallout && typeof global.DynamicCallout.applyCardVisuals === 'function') {
                global.DynamicCallout.applyCardVisuals(info.host);
            }
        } else if (info.mode === 'neon') {
            const arr = _parseNeonLineStyles(info.host);
            const entry = Object.assign({}, arr[_activeLineIdx]);
            if (nextTx === 0) delete entry.tx; else entry.tx = nextTx;
            if (nextTy === 0) delete entry.ty; else entry.ty = nextTy;
            arr[_activeLineIdx] = entry;
            info.host.dataset.coLineStylesJson = JSON.stringify(arr);
            if (typeof global.renderCalloutFromDataset === 'function') {
                global.renderCalloutFromDataset(info.host);
            }
        }
    }

    function moveLine(dx, dy) {
        const target = _resolveTarget();
        if (!target) return;
        const info = _inspectLines(target);
        const line = info.lines[_activeLineIdx];
        if (!line) return;

        const nextTx = Math.round(((line.tx || 0) + (parseFloat(dx) || 0)) * 10) / 10;
        const nextTy = Math.round(((line.ty || 0) + (parseFloat(dy) || 0)) * 10) / 10;
        _applyOffsetForLine(info, line, nextTx, nextTy);
        _renderControls(_inspectLines(target));
        _commit('Yazı Konumu Taşındı');
    }

    function resetLinePosition() {
        const target = _resolveTarget();
        if (!target) return;
        const info = _inspectLines(target);
        const line = info.lines[_activeLineIdx];
        if (!line) return;

        _applyOffsetForLine(info, line, 0, 0);
        _renderControls(_inspectLines(target));
        _commit('Yazı Konumu Sıfırlandı');
    }

    global.CalloutLineStyles = {
        syncPanel,
        selectLine,
        selectNode,
        applyLineSize,
        applyLineWeight,
        applyLineColor,
        resetLineSize,
        moveLine,
        resetLinePosition,
        setSvgNodeOffset
    };
})(typeof window !== 'undefined' ? window : this);
