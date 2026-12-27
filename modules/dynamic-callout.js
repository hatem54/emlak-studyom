/**
 * Ajans Seviye Dinamik & 360° Taşınabilir Oklu Callout Motoru
 * - 17 farklı piksel hassasiyetinde mimari kart geometrisi (dışa aktarmada sıfır kayıp)
 * - 8 karışık ok yönü (sol-alt, aşağı, sağ-alt, sola, sağa, sol-üst, sağ-üst, yukarı)
 * - Gövde kenarıyla uyumlu çizgi kalınlıkları + panel ve tuvalde %100 birebir eşleşme
 * modules/dynamic-callout.js
 */
(function (window) {
    'use strict';

    const HEX_RE = /^#[0-9a-f]{6}$/i;

    function hexToRgba(hex, opacityPct) {
        const clean = HEX_RE.test(String(hex || '').trim()) ? String(hex).trim() : '#0f172a';
        const r = parseInt(clean.slice(1, 3), 16);
        const g = parseInt(clean.slice(3, 5), 16);
        const b = parseInt(clean.slice(5, 7), 16);
        const a = Math.max(0, Math.min(1, (parseFloat(opacityPct) || 0) / 100));
        return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
    }

    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function _dcoIsEn() {
        return !!(window.ES_I18N && typeof window.ES_I18N.isEn === 'function' && window.ES_I18N.isEn());
    }

    function _dcoT(str) {
        if (str === null || str === undefined || str === '') return str || '';
        return (typeof window.t === 'function') ? window.t(str) : str;
    }

    function isLightHex(hex) {
        const clean = HEX_RE.test(String(hex || '').trim()) ? String(hex).trim() : '#0f172a';
        const r = parseInt(clean.slice(1, 3), 16);
        const g = parseInt(clean.slice(3, 5), 16);
        const b = parseInt(clean.slice(5, 7), 16);
        return (r * 0.299 + g * 0.587 + b * 0.114) > 165;
    }

    function getIconSvg(iconName, color) {
        const paths = (window.MIXKIT_ICON_PATHS && window.MIXKIT_ICON_PATHS[iconName]) || '';
        if (!paths) return '';
        return `<svg viewBox="0 0 24 24" width="16" height="16" fill="${color || 'currentColor'}" style="color:${color || 'currentColor'}; display:block;">${paths}</svg>`;
    }

    /**
     * Yön adına göre tuval üzerindeki başlangıç ok ucu koordinatını hesaplar.
     */
    function computeInitialTipOffset(dir, w, h, ratio) {
        const s = Math.max(0.38, parseFloat(ratio) || 1);
        switch (dir) {
            case 'down':  return { x: Math.round(w / 2), y: Math.round(h + 70 * s) };
            case 'up':    return { x: Math.round(w / 2), y: -Math.round(66 * s) };
            case 'left':  return { x: -Math.round(84 * s), y: Math.round(h / 2) };
            case 'right': return { x: Math.round(w + 84 * s), y: Math.round(h / 2) };
            case 'br':    return { x: Math.round(w + 72 * s), y: Math.round(h + 52 * s) };
            case 'tl':    return { x: -Math.round(72 * s), y: -Math.round(48 * s) };
            case 'tr':    return { x: Math.round(w + 72 * s), y: -Math.round(48 * s) };
            case 'bl':
            default:      return { x: -Math.round(72 * s), y: Math.round(h + 52 * s) };
        }
    }

    function computeAnchorPoint(w, h, tipX, tipY, isBottomRuleStyle, shape, box) {
        const bx = box ? box.l : 0;
        const by = box ? box.t : 0;
        const bw = box ? Math.max(20, w - box.l - box.r) : w;
        const bh = box ? Math.max(16, h - box.t - box.b) : h;
        const br = bx + bw;
        const bb = by + bh;
        const cx = bx + bw / 2;
        const cy = by + bh / 2;
        const dx = tipX - cx;
        const dy = tipY - cy;

        if (isBottomRuleStyle) {
            if (dy > 0 && Math.abs(dx) < bw * 0.28) {
                return { x: cx, y: bb - 2, dirX: 0, dirY: 1 };
            }
            const onLeft = dx < 0;
            return { x: onLeft ? bx : br, y: bb - 2, dirX: onLeft ? -1 : 1, dirY: 0 };
        }
        if (shape === 'vertical-stem') {
            if (dx >= 0 && Math.abs(dx) > bw * 0.45) {
                return { x: br, y: Math.max(by + 10, Math.min(bb - 10, tipY)), dirX: 1, dirY: 0 };
            }
            if (Math.abs(dx) < bw * 0.25) {
                return { x: bx + 4, y: dy < 0 ? by + 2 : bb - 2, dirX: 0, dirY: dy < 0 ? -1 : 1 };
            }
            return { x: bx + 4, y: Math.max(by + 8, Math.min(bb - 8, tipY)), dirX: -1, dirY: 0 };
        }

        const normX = Math.abs(dx) / Math.max(1, bw / 2);
        const normY = Math.abs(dy) / Math.max(1, bh / 2);

        if (normX >= normY) {
            const onLeft = dx < 0;
            let x = onLeft ? bx : br;
            const y = Math.max(by + 12, Math.min(bb - 12, tipY));
            if (onLeft && shape === 'floating-halo-pill') x = bx - 10;
            if (!onLeft && shape === 'ribbon-tail') x = br - Math.round(12 * (1 - Math.abs(y - cy) / (bh / 2)));
            if (!onLeft && shape === 'chevron-step') x = br - Math.round(9 * (1 - Math.abs(y - cy) / (bh / 2)));
            return { x, y, dirX: onLeft ? -1 : 1, dirY: 0 };
        }
        const onTop = dy < 0;
        const y = onTop ? by : bb;
        const x = Math.max(bx + 16, Math.min(br - 16, tipX));
        return { x, y, dirX: 0, dirY: onTop ? -1 : 1 };
    }

    function renderTipSvg(tx, ty, sx, sy, tipStyle, accent, strokeW, uiScale) {
        const sc = Math.max(0.65, Math.min(3.8, uiScale || 1));
        const ang = Math.atan2(ty - sy, tx - sx);
        if (tipStyle === 'ring') {
            return `
                <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="${(8.5 * sc).toFixed(1)}" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-width="${Math.max(1.2, strokeW * 0.85).toFixed(2)}" stroke-opacity="0.72"/>
                <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="${(3.6 * sc).toFixed(1)}" fill="#ffffff" stroke="${accent}" stroke-width="${strokeW.toFixed(2)}"/>
            `;
        }
        if (tipStyle === 'dot') {
            return `
                <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="${(4.8 * sc).toFixed(1)}" fill="${accent}" stroke="#ffffff" stroke-width="${(1.3 * sc).toFixed(2)}"/>
                <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="${(1.7 * sc).toFixed(1)}" fill="#0f172a"/>
            `;
        }
        if (tipStyle === 'arrow') {
            const len = 11 * sc, wid = 5.2 * sc;
            const bx = tx - Math.cos(ang) * len;
            const by = ty - Math.sin(ang) * len;
            const p1x = bx + Math.sin(ang) * wid, p1y = by - Math.cos(ang) * wid;
            const p2x = bx - Math.sin(ang) * wid, p2y = by + Math.cos(ang) * wid;
            return `<polygon points="${tx.toFixed(1)},${ty.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}" fill="${accent}" stroke="#ffffff" stroke-width="${(0.8 * sc).toFixed(2)}" stroke-linejoin="round"/>`;
        }
        if (tipStyle === 'chevron') {
            const len = 8.5 * sc, wid = 5.6 * sc;
            const bx = tx - Math.cos(ang) * len;
            const by = ty - Math.sin(ang) * len;
            const p1x = bx + Math.sin(ang) * wid, p1y = by - Math.cos(ang) * wid;
            const p2x = bx - Math.sin(ang) * wid, p2y = by + Math.cos(ang) * wid;
            return `<polyline points="${p1x.toFixed(1)},${p1y.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}" fill="none" stroke="${accent}" stroke-width="${Math.max(1.8, strokeW * 1.25).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
        }
        if (tipStyle === 'diamond') {
            const d = 5.5 * sc;
            return `<polygon points="${tx.toFixed(1)},${(ty - d).toFixed(1)} ${(tx + d).toFixed(1)},${ty.toFixed(1)} ${tx.toFixed(1)},${(ty + d).toFixed(1)} ${(tx - d).toFixed(1)},${ty.toFixed(1)}" fill="${accent}" stroke="#ffffff" stroke-width="${(1.2 * sc).toFixed(2)}"/>`;
        }
        if (tipStyle === 'square') {
            const side = 8.4 * sc, half = 4.2 * sc;
            return `<rect x="${(tx - half).toFixed(1)}" y="${(ty - half).toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}" rx="${(1.4 * sc).toFixed(1)}" fill="${accent}" stroke="#ffffff" stroke-width="${(1.3 * sc).toFixed(2)}"/>`;
        }
        if (tipStyle === 'pin') {
            return `
                <g transform="translate(${tx.toFixed(1)}, ${ty.toFixed(1)}) scale(${sc.toFixed(3)})">
                    <ellipse cx="0" cy="1" rx="8" ry="3" fill="#000000" fill-opacity="0.28"/>
                    <path d="M0,0 C-11,-12 -12,-26 0,-26 C12,-26 11,-12 0,0 Z" fill="${accent}" stroke="#ffffff" stroke-width="1.5"/>
                    <circle cx="0" cy="-17" r="4.2" fill="#ffffff"/>
                </g>
            `;
        }
        return '';
    }

    function buildLeaderGeometry(w, h, tipX, tipY, leaderStyle, tipStyle, accentColor, isBottomRuleStyle, shape, borderW, insetBox, uiScale) {
        const sc = Math.max(0.40, Math.min(4.0, uiScale || 1));
        const col = accentColor || '#38bdf8';
        const baseBW = Math.max(0.8, Math.min(2.6, (parseFloat(borderW) || 1.5)));
        const strokeW = Math.max(0.8, Math.min(8.0, baseBW * sc));

        let baseRuleMarkup = '';
        if (isBottomRuleStyle) {
            baseRuleMarkup = `<line x1="0" y1="${(h - 2).toFixed(1)}" x2="${w.toFixed(1)}" y2="${(h - 2).toFixed(1)}" stroke="${col}" stroke-width="${(strokeW + 0.3 * sc).toFixed(2)}" stroke-linecap="round"/>`;
            if (leaderStyle === 'double') {
                baseRuleMarkup += `<line x1="0" y1="${(h - 2 + 3.6 * sc).toFixed(1)}" x2="${w.toFixed(1)}" y2="${(h - 2 + 3.6 * sc).toFixed(1)}" stroke="${col}" stroke-width="${(1.05 * sc).toFixed(2)}" stroke-opacity="0.7" stroke-linecap="round"/>`;
            }
        }

        if (leaderStyle === 'none') {
            return { html: baseRuleMarkup, minX: 0, minY: 0, width: w, height: h + Math.ceil(8 * sc) };
        }

        const anchor = computeAnchorPoint(w, h, tipX, tipY, isBottomRuleStyle, shape, insetBox);
        const ax = anchor.x;
        const ay = anchor.y;
        const dist = Math.hypot(tipX - ax, tipY - ay);

        let pathD = '';
        let pathD2 = '';
        let kneeX = ax;
        let kneeY = ay;
        let dashAttr = '';

        if (dist < 4 || leaderStyle === 'straight') {
            pathD = `M ${ax.toFixed(1)},${ay.toFixed(1)} L ${tipX.toFixed(1)},${tipY.toFixed(1)}`;
        } else if (leaderStyle === 'curve') {
            const pull = Math.min(50 * sc, Math.max(20 * sc, dist * 0.36));
            const c1x = ax + anchor.dirX * pull;
            const c1y = ay + anchor.dirY * pull;
            pathD = `M ${ax.toFixed(1)},${ay.toFixed(1)} Q ${c1x.toFixed(1)},${c1y.toFixed(1)} ${tipX.toFixed(1)},${tipY.toFixed(1)}`;
            kneeX = c1x;
            kneeY = c1y;
        } else if (leaderStyle === 'step-z') {
            if (anchor.dirX !== 0) {
                const mx = ax + (tipX - ax) * 0.45;
                kneeX = mx;
                kneeY = tipY;
                pathD = `M ${ax.toFixed(1)},${ay.toFixed(1)} L ${mx.toFixed(1)},${ay.toFixed(1)} L ${mx.toFixed(1)},${tipY.toFixed(1)} L ${tipX.toFixed(1)},${tipY.toFixed(1)}`;
            } else {
                const my = ay + (tipY - ay) * 0.45;
                kneeX = tipX;
                kneeY = my;
                pathD = `M ${ax.toFixed(1)},${ay.toFixed(1)} L ${ax.toFixed(1)},${my.toFixed(1)} L ${tipX.toFixed(1)},${my.toFixed(1)} L ${tipX.toFixed(1)},${tipY.toFixed(1)}`;
            }
        } else if (leaderStyle === 'double') {
            const shelf = Math.min(26 * sc, Math.max(12 * sc, dist * 0.22));
            kneeX = ax + anchor.dirX * shelf;
            kneeY = ay + anchor.dirY * shelf;
            pathD = `M ${ax.toFixed(1)},${ay.toFixed(1)} L ${kneeX.toFixed(1)},${kneeY.toFixed(1)} L ${tipX.toFixed(1)},${tipY.toFixed(1)}`;

            const off = 3.6 * sc;
            const sx2 = ax + (anchor.dirX === 0 ? off : 0);
            const sy2 = ay + (anchor.dirY === 0 ? off : 0);
            const kx2 = kneeX + (anchor.dirX === 0 ? off : 0);
            const ky2 = kneeY + (anchor.dirY === 0 ? off : 0);
            const tx2 = tipX + (anchor.dirX === 0 ? off : 0);
            const ty2 = tipY + (anchor.dirY === 0 ? off : 0);
            pathD2 = `M ${sx2.toFixed(1)},${sy2.toFixed(1)} L ${kx2.toFixed(1)},${ky2.toFixed(1)} L ${tx2.toFixed(1)},${ty2.toFixed(1)}`;
        } else {
            if (leaderStyle === 'dashed-tech') dashAttr = ` stroke-dasharray="${(5 * sc).toFixed(1)} ${(3.5 * sc).toFixed(1)}"`;
            const shelf = Math.min(26 * sc, Math.max(12 * sc, dist * 0.22));
            kneeX = ax + anchor.dirX * shelf;
            kneeY = ay + anchor.dirY * shelf;
            pathD = `M ${ax.toFixed(1)},${ay.toFixed(1)} L ${kneeX.toFixed(1)},${kneeY.toFixed(1)} L ${tipX.toFixed(1)},${tipY.toFixed(1)}`;
        }

        const tipMarkup = renderTipSvg(tipX, tipY, kneeX, kneeY, tipStyle, col, strokeW, sc);

        const pad = Math.ceil(26 * sc);
        const minX = Math.floor(Math.min(0, tipX, ax, kneeX) - pad);
        const minY = Math.floor(Math.min(0, tipY, ay, kneeY) - pad);
        const maxX = Math.ceil(Math.max(w, tipX, ax, kneeX) + pad);
        const maxY = Math.ceil(Math.max(h + 8 * sc, tipY, ay, kneeY) + pad);
        const svgW = Math.max(40, maxX - minX);
        const svgH = Math.max(40, maxY - minY);

        const html = `
            ${baseRuleMarkup}
            <path d="${pathD}" fill="none" stroke="${col}" stroke-width="${strokeW.toFixed(2)}"${dashAttr} stroke-linecap="round" stroke-linejoin="round"/>
            ${pathD2 ? `<path d="${pathD2}" fill="none" stroke="${col}" stroke-width="${(1.05 * sc).toFixed(2)}" stroke-opacity="0.7" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
            ${tipMarkup}
        `;

        return { html, minX, minY, width: svgW, height: svgH };
    }

    function computeScaledTip(tipX, tipY, oldW, oldH, newW, newH, mode) {
        const ow = Math.max(1, parseFloat(oldW) || newW || 1);
        const oh = Math.max(1, parseFloat(oldH) || newH || 1);
        let nx = parseFloat(tipX) || 0;
        let ny = parseFloat(tipY) || 0;
        if (mode === 'both') {
            nx = nx * (newW / ow);
            ny = ny * (newH / oh);
        } else {
            if (mode === 'w') {
                if (nx >= ow - 2) nx = nx + (newW - ow);
                else if (nx > 0) nx = nx * (newW / ow);
            }
            if (mode === 'h') {
                if (ny >= oh - 2) ny = ny + (newH - oh);
                else if (ny > 0) ny = ny * (newH / oh);
            }
        }
        return { x: Math.round(nx), y: Math.round(ny) };
    }

    function scaleTipForResize(wrap, oldW, oldH, newW, newH, mode) {
        if (!wrap) return;
        const curTx = parseFloat(wrap.dataset.dcoTipX ?? -68);
        const curTy = parseFloat(wrap.dataset.dcoTipY ?? ((parseFloat(oldH) || 58) + 44));
        const nextTip = computeScaledTip(curTx, curTy, oldW, oldH, newW, newH, mode || 'both');
        wrap.dataset.dcoTipX = String(nextTip.x);
        wrap.dataset.dcoTipY = String(nextTip.y);
        if (wrap.dataset.dcoDefaultTipX !== undefined && wrap.dataset.dcoDefaultTipY !== undefined) {
            const nextDef = computeScaledTip(wrap.dataset.dcoDefaultTipX, wrap.dataset.dcoDefaultTipY, oldW, oldH, newW, newH, mode || 'both');
            wrap.dataset.dcoDefaultTipX = String(nextDef.x);
            wrap.dataset.dcoDefaultTipY = String(nextDef.y);
        }
    }

    function renderShapeOrnaments(wrap, w, h, uiScale) {
        const card = wrap.querySelector(':scope > .dco-card');
        if (!card) return;
        const ornSvg = card.querySelector(':scope > .dco-ornaments');
        if (!ornSvg) return;

        const sc = Math.max(0.40, Math.min(4.0, uiScale || 1));
        const shape = wrap.dataset.dcoShape || 'matte';
        const bgColor = wrap.dataset.dcoBgColor || '#ffffff';
        const bgOpacity = wrap.dataset.dcoBgOpacity !== undefined ? parseFloat(wrap.dataset.dcoBgOpacity) : 92;
        const accent = wrap.dataset.dcoAccentColor || '#0284c7';
        const borderCol = wrap.dataset.dcoBorderColor || accent;
        const baseBw = Math.max(0.8, Math.min(2.6, parseFloat(wrap.dataset.dcoBorderWidth ?? 1.4)));
        const bw = Math.max(0.8, Math.min(8.0, baseBw * sc));
        const fillStr = hexToRgba(bgColor, bgOpacity);

        ornSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
        ornSvg.setAttribute('width', String(w));
        ornSvg.setAttribute('height', String(h));

        let markup = '';
        if (shape === 'chamfer-tag') {
            const c = Math.min(18, Math.round(h * 0.28));
            const pts = `1,1 ${w - c},1 ${w - 1},${c} ${w - 1},${h - 1} 1,${h - 1}`;
            markup = `
                <polygon points="${pts}" fill="${fillStr}" stroke="${borderCol}" stroke-width="${bw}" stroke-linejoin="round"/>
                <polyline points="${w - c - 10},1 ${w - c},1 ${w - 1},${c} ${w - 1},${c + 10}" fill="none" stroke="${accent}" stroke-width="${(bw + 0.6).toFixed(1)}" stroke-linecap="round"/>
                <rect x="4" y="8" width="3.5" height="${Math.max(12, h - 16)}" rx="1.8" fill="${accent}"/>
            `;
        } else if (shape === 'ribbon-tail') {
            const cut = 14;
            const pts = `1,1 ${w - 1},1 ${w - cut},${h / 2} ${w - 1},${h - 1} 1,${h - 1}`;
            markup = `
                <polygon points="${pts}" fill="${fillStr}" stroke="${borderCol}" stroke-width="${bw}" stroke-linejoin="round"/>
                <rect x="1" y="1" width="4.5" height="${h - 2}" fill="${accent}"/>
            `;
        } else if (shape === 'chevron-step') {
            const c = 11;
            const pts = `${c},1 ${w - 1},1 ${w - c},${h / 2} ${w - 1},${h - 1} ${c},${h - 1} 1,${h / 2}`;
            markup = `
                <polygon points="${pts}" fill="${fillStr}" stroke="${borderCol}" stroke-width="${bw}" stroke-linejoin="round"/>
                <polyline points="${c + 5},8 7,${h / 2} ${c + 5},${h - 8}" fill="none" stroke="${accent}" stroke-width="${bw}" stroke-linecap="round" stroke-linejoin="round"/>
            `;
        } else if (shape === 'corner-notch-ticket') {
            const n = 10;
            const pts = `${n},1 ${w - n},1 ${w - 1},${n} ${w - 1},${h - n} ${w - n},${h - 1} ${n},${h - 1} 1,${h - n} 1,${n}`;
            markup = `
                <polygon points="${pts}" fill="${fillStr}" stroke="${borderCol}" stroke-width="${bw}" stroke-linejoin="round"/>
                <rect x="8" y="6" width="${Math.max(20, w - 16)}" height="${Math.max(16, h - 12)}" rx="3" fill="none" stroke="${accent}" stroke-opacity="0.4" stroke-width="1" stroke-dasharray="4 3"/>
            `;
        } else if (shape === 'hud-brackets') {
            const b = Math.min(16, Math.round(h * 0.28));
            markup = `
                <rect x="2" y="2" width="${w - 4}" height="${h - 4}" fill="${fillStr}"/>
                <polyline points="2,${b + 2} 2,2 ${b + 2},2" fill="none" stroke="${accent}" stroke-width="${(bw + 0.4).toFixed(1)}" stroke-linecap="square"/>
                <polyline points="${w - b - 2},2 ${w - 2},2 ${w - 2},${b + 2}" fill="none" stroke="${accent}" stroke-width="${(bw + 0.4).toFixed(1)}" stroke-linecap="square"/>
                <polyline points="2,${h - b - 2} 2,${h - 2} ${b + 2},${h - 2}" fill="none" stroke="${accent}" stroke-width="${(bw + 0.4).toFixed(1)}" stroke-linecap="square"/>
                <polyline points="${w - b - 2},${h - 2} ${w - 2},${h - 2} ${w - 2},${h - b - 2}" fill="none" stroke="${accent}" stroke-width="${(bw + 0.4).toFixed(1)}" stroke-linecap="square"/>
            `;
        } else if (shape === 'cad-caliper') {
            markup = `
                <rect x="1" y="4" width="${w - 2}" height="${h - 8}" rx="3" fill="${fillStr}" stroke="${borderCol}" stroke-width="${bw}"/>
                <line x1="1" y1="0" x2="1" y2="${h}" stroke="${accent}" stroke-width="${(bw + 0.4).toFixed(1)}"/>
                <line x1="${w - 1}" y1="0" x2="${w - 1}" y2="${h}" stroke="${accent}" stroke-width="${(bw + 0.4).toFixed(1)}"/>
                <line x1="12" y1="0" x2="28" y2="0" stroke="${accent}" stroke-width="${bw}"/>
                <line x1="${w - 28}" y1="${h}" x2="${w - 12}" y2="${h}" stroke="${accent}" stroke-width="${bw}"/>
            `;
        } else if (shape === 'vertical-stem') {
            markup = `
                <rect x="4" y="2" width="${w - 6}" height="${h - 4}" rx="4" fill="${fillStr}"/>
                <line x1="4" y1="0" x2="4" y2="${h}" stroke="${accent}" stroke-width="${(bw + 1.1).toFixed(1)}" stroke-linecap="round"/>
                <circle cx="4" cy="4" r="2.8" fill="${accent}"/>
            `;
        } else if (shape === 'dual-bar-swiss') {
            markup = `
                <rect x="0" y="3" width="${w}" height="${h - 5}" fill="${fillStr}"/>
                <rect x="0" y="0" width="${w}" height="3.2" rx="1" fill="${accent}"/>
            `;
        } else if (shape === 'diamond-node') {
            const rad = parseFloat(wrap.dataset.dcoRadius ?? 8);
            markup = `
                <rect x="14" y="1" width="${Math.max(40, w - 15)}" height="${h - 2}" rx="${rad}" fill="${fillStr}" stroke="${borderCol}" stroke-width="${bw}"/>
                <polygon points="14,${h / 2 - 11} 25,${h / 2} 14,${h / 2 + 11} 3,${h / 2}" fill="${accent}" stroke="#ffffff" stroke-width="1.4"/>
            `;
        } else if (shape === 'gradient-aurora') {
            const rad = parseFloat(wrap.dataset.dcoRadius ?? 12);
            if (!wrap.dataset.dcoGradUid) {
                wrap.dataset.dcoGradUid = Math.random().toString(36).slice(2, 8);
            }
            const gid = 'gAurora_' + wrap.dataset.dcoGradUid;
            markup = `
                <defs>
                    <linearGradient id="${gid}" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="${bgColor}" stop-opacity="${(bgOpacity / 100).toFixed(2)}"/>
                        <stop offset="100%" stop-color="${accent}" stop-opacity="0.34"/>
                    </linearGradient>
                </defs>
                <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${rad}" fill="url(#${gid})" stroke="${borderCol}" stroke-width="${bw}"/>
            `;
        }
        ornSvg.innerHTML = markup;
    }

    function renderLeader(wrap) {
        if (!wrap) return;
        const svg = wrap.querySelector(':scope > .dco-leader-svg');
        if (!svg) return;

        const w = wrap.offsetWidth || parseFloat(wrap.style.width) || 210;
        const h = wrap.offsetHeight || parseFloat(wrap.style.height) || 58;
        const tipX = parseFloat(wrap.dataset.dcoTipX ?? -68);
        const tipY = parseFloat(wrap.dataset.dcoTipY ?? (h + 44));
        const leaderStyle = wrap.dataset.dcoLeaderStyle || 'elbow';
        const tipStyle = wrap.dataset.dcoTipStyle || 'ring';
        const accentColor = wrap.dataset.dcoAccentColor || '#38bdf8';
        const isBottomRule = wrap.dataset.dcoBottomRule === 'true';
        const shape = wrap.dataset.dcoShape || '';
        const borderW = wrap.dataset.dcoBorderWidth ?? 1.5;
        let insetBox = null;
        if (wrap.dataset.dcoInsetL !== undefined) {
            insetBox = {
                l: Math.round(w * (parseFloat(wrap.dataset.dcoInsetL) || 0)),
                t: Math.round(h * (parseFloat(wrap.dataset.dcoInsetT) || 0)),
                r: Math.round(w * (parseFloat(wrap.dataset.dcoInsetR) || 0)),
                b: Math.round(h * (parseFloat(wrap.dataset.dcoInsetB) || 0))
            };
        }

        const origW = parseFloat(wrap.dataset.origW || wrap.dataset.defaultWidth) || 294;
        const baseFmtRatio = parseFloat(wrap.dataset.dcoFormatRatio) || 1;
        const uiScale = Math.max(0.40, Math.min(4.0, (w / Math.max(60, origW)) * baseFmtRatio));

        if (wrap.classList.contains('dynamic-callout-wrap')) {
            renderShapeOrnaments(wrap, w, h, uiScale);
        }

        const geom = buildLeaderGeometry(w, h, tipX, tipY, leaderStyle, tipStyle, accentColor, isBottomRule, shape, borderW, insetBox, uiScale);
        svg.style.left = geom.minX + 'px';
        svg.style.top = geom.minY + 'px';
        svg.style.width = geom.width + 'px';
        svg.style.height = geom.height + 'px';
        svg.setAttribute('width', String(geom.width));
        svg.setAttribute('height', String(geom.height));
        svg.setAttribute('viewBox', `${geom.minX} ${geom.minY} ${geom.width} ${geom.height}`);
        svg.innerHTML = geom.html;

        const handle = wrap.querySelector(':scope > .dco-tip-handle');
        if (handle) {
            handle.style.left = tipX + 'px';
            handle.style.top = tipY + 'px';
            if (leaderStyle === 'none') {
                handle.style.display = 'none';
            }
        }
    }

    const VECTOR_SHAPES = new Set([
        'chamfer-tag', 'ribbon-tail', 'chevron-step', 'corner-notch-ticket',
        'hud-brackets', 'cad-caliper', 'vertical-stem', 'dual-bar-swiss',
        'diamond-node', 'gradient-aurora'
    ]);

    function applyCardVisuals(wrap) {
        if (!wrap) return;
        const card = wrap.querySelector(':scope > .dco-card');
        if (!card) return;

        const shape = wrap.dataset.dcoShape || 'matte';
        const iconName = wrap.dataset.dcoIcon || '';
        const bgColor = wrap.dataset.dcoBgColor || '#ffffff';
        const bgOpacity = wrap.dataset.dcoBgOpacity !== undefined ? parseFloat(wrap.dataset.dcoBgOpacity) : 92;
        const accentColor = wrap.dataset.dcoAccentColor || '#0284c7';
        const textColor = wrap.dataset.dcoTextColor || '#0f172a';
        const borderColor = wrap.dataset.dcoBorderColor || accentColor;
        const borderW = parseFloat(wrap.dataset.dcoBorderWidth ?? 1.4);
        const radius = parseFloat(wrap.dataset.dcoRadius ?? 8);
        const fontSize = parseFloat(wrap.dataset.dcoFontSize ?? 14);
        const padding = parseFloat(wrap.dataset.dcoPadding ?? 12);
        const isBottomRule = wrap.dataset.dcoBottomRule === 'true';

        card.dataset.shape = shape;
        card.dataset.bottomRule = isBottomRule ? 'true' : 'false';
        card.dataset.hasIcon = iconName ? 'true' : 'false';
        card.style.color = textColor;

        const fScale = Math.max(0.38, fontSize / 14);
        card.style.gap = Math.max(4, Math.round(10 * fScale)) + 'px';

        const usesSvgBg = VECTOR_SHAPES.has(shape);
        const isBorderless = (shape === 'editorial-underline' || shape === 'double-parallel' || shape === 'minimal-dot-line') && bgOpacity === 0;

        if (usesSvgBg || isBorderless) {
            card.style.background = 'transparent';
            card.style.border = 'none';
            card.style.boxShadow = 'none';
            card.style.borderRadius = '0px';
            card.style.backdropFilter = 'none';
            if (isBorderless) {
                card.style.textShadow = isLightHex(textColor)
                    ? '0 1px 6px rgba(15, 23, 42, 0.88), 0 0 2px rgba(15, 23, 42, 0.95)'
                    : '0 1px 6px rgba(255, 255, 255, 0.92), 0 0 2px rgba(255, 255, 255, 0.95)';
            } else {
                card.style.textShadow = 'none';
            }
        } else {
            const effBorderW = borderW > 0 ? Math.max(0.8, Math.min(8, +(borderW * fScale).toFixed(2))) : 0;
            card.style.background = hexToRgba(bgColor, bgOpacity);
            card.style.border = effBorderW > 0 ? `${effBorderW}px solid ${borderColor}` : 'none';
            card.style.borderRadius = (shape === 'pill-capsule' ? 999 : radius) + 'px';
            card.style.boxShadow = '0 8px 22px rgba(15, 23, 42, 0.14)';
            card.style.backdropFilter = (shape === 'floating-halo-pill' && bgOpacity < 85) ? 'blur(10px)' : 'none';
            card.style.textShadow = 'none';
        }

        if (shape === 'split-badge') {
            card.style.padding = `0 ${Math.max(4, Math.round(12 * fScale))}px 0 0`;
        } else if (shape === 'pill-capsule') {
            card.style.padding = `${Math.max(2, Math.round(6 * fScale))}px ${Math.max(6, Math.round(16 * fScale))}px ${Math.max(2, Math.round(6 * fScale))}px ${Math.max(3, Math.round(8 * fScale))}px`;
        } else if (isBottomRule) {
            card.style.padding = `${Math.max(1, Math.round(4 * fScale))}px ${Math.max(3, Math.round(10 * fScale))}px ${Math.max(3, Math.round(7 * fScale))}px ${Math.max(3, Math.round(10 * fScale))}px`;
        } else {
            const leftPad = shape === 'diamond-node' ? Math.max(14, Math.round(26 * fScale)) : (shape === 'chamfer-tag' ? Math.max(8, Math.round(padding + 4 * fScale)) : padding);
            card.style.padding = `${Math.max(2, Math.round(padding * 0.65))}px ${padding}px ${Math.max(2, Math.round(padding * 0.65))}px ${leftPad}px`;
        }
        const contentEl = card.querySelector(':scope > .dco-card-content');
        if (contentEl) contentEl.style.gap = Math.max(1, Math.round(2 * fScale)) + 'px';

        const iconSlot = card.querySelector(':scope > .dco-icon-slot');
        if (iconSlot) {
            if (iconName) {
                const iconInk = (shape === 'split-badge' || shape === 'floating-halo-pill' || shape === 'pill-capsule') ? '#ffffff' : accentColor;
                const iconBg = (shape === 'split-badge' || shape === 'floating-halo-pill' || shape === 'pill-capsule')
                    ? accentColor
                    : hexToRgba(accentColor, 18);
                iconSlot.style.background = iconBg;
                iconSlot.style.border = (shape === 'floating-halo-pill') ? `${Math.max(1, Math.round(2 * fScale))}px solid #ffffff` : 'none';
                const baseSlotPx = shape === 'pill-capsule' ? 34 : (shape === 'floating-halo-pill' ? 38 : (shape === 'split-badge' ? 44 : 30));
                const scaledSlotPx = Math.max(14, Math.round(baseSlotPx * fScale));
                iconSlot.style.width = scaledSlotPx + 'px';
                if (shape !== 'split-badge') iconSlot.style.height = scaledSlotPx + 'px';
                else iconSlot.style.height = '100%';
                iconSlot.style.marginLeft = (shape === 'floating-halo-pill') ? `-${Math.round(26 * fScale)}px` : '';
                iconSlot.innerHTML = getIconSvg(iconName, iconInk);
                const iconSvg = iconSlot.querySelector('svg');
                if (iconSvg) {
                    const svgSize = Math.max(8, Math.round(16 * fScale));
                    iconSvg.setAttribute('width', String(svgSize));
                    iconSvg.setAttribute('height', String(svgSize));
                }
                if (shape === 'diamond-node') iconSlot.style.display = 'none';
            } else {
                iconSlot.innerHTML = '';
            }
        }

        const badge = card.querySelector('.dco-badge');
        if (badge) {
            const bText = (wrap.dataset.dcoBadge || '').trim();
            const customBadgeFs = parseFloat(wrap.dataset.dcoBadgeSize);
            const customBadgeFw = wrap.dataset.dcoBadgeWeight || '';
            const customBadgeCol = wrap.dataset.dcoBadgeColor || '';
            const bTx = parseFloat(wrap.dataset.dcoBadgeTx) || 0;
            const bTy = parseFloat(wrap.dataset.dcoBadgeTy) || 0;
            badge.textContent = bText;
            badge.style.display = bText ? 'inline-flex' : 'none';
            badge.style.fontSize = (customBadgeFs > 0 ? customBadgeFs : Math.max(5.5, Math.round(9 * fScale * 10) / 10)) + 'px';
            badge.style.fontWeight = customBadgeFw || '';
            badge.style.transform = (bTx || bTy) ? `translate(${bTx}px, ${bTy}px)` : '';
            badge.style.padding = `${Math.max(1, Math.round(1.5 * fScale))}px ${Math.max(3, Math.round(7 * fScale))}px`;
            if (shape === 'floating-tab') {
                badge.style.top = `-${Math.max(5, Math.round(12 * fScale))}px`;
                badge.style.left = `${Math.max(4, Math.round(10 * fScale))}px`;
                badge.style.background = accentColor;
                badge.style.color = customBadgeCol || (isLightHex(accentColor) ? '#0f172a' : '#ffffff');
                badge.style.border = 'none';
            } else {
                badge.style.top = '';
                badge.style.left = '';
                badge.style.background = hexToRgba(accentColor, 16);
                badge.style.color = customBadgeCol || accentColor;
                badge.style.border = `1px solid ${hexToRgba(accentColor, 42)}`;
            }
            badge.style.textShadow = 'none';
        }

        const titleEl = card.querySelector('.dco-title');
        if (titleEl) {
            const customTitleFs = parseFloat(wrap.dataset.dcoTitleSize);
            const customTitleFw = wrap.dataset.dcoTitleWeight || '';
            const customTitleCol = wrap.dataset.dcoTitleColor || '';
            const tTx = parseFloat(wrap.dataset.dcoTitleTx) || 0;
            const tTy = parseFloat(wrap.dataset.dcoTitleTy) || 0;
            titleEl.textContent = wrap.dataset.dcoTitle || '';
            titleEl.style.fontSize = (customTitleFs > 0 ? customTitleFs : fontSize) + 'px';
            titleEl.style.fontWeight = customTitleFw || '';
            titleEl.style.color = customTitleCol || textColor;
            titleEl.style.transform = (tTx || tTy) ? `translate(${tTx}px, ${tTy}px)` : '';
            titleEl.style.fontFamily = (shape === 'cad-caliper' || shape === 'hud-brackets')
                ? "'Consolas', 'Inter', monospace"
                : '';
        }

        const subEl = card.querySelector('.dco-sub');
        if (subEl) {
            const sText = (wrap.dataset.dcoSubtitle || '').trim();
            const customSubFs = parseFloat(wrap.dataset.dcoSubSize);
            const customSubFw = wrap.dataset.dcoSubWeight || '';
            const customSubCol = wrap.dataset.dcoSubColor || '';
            const sTx = parseFloat(wrap.dataset.dcoSubTx) || 0;
            const sTy = parseFloat(wrap.dataset.dcoSubTy) || 0;
            subEl.textContent = sText;
            subEl.style.display = sText ? 'block' : 'none';
            subEl.style.fontSize = (customSubFs > 0 ? customSubFs : Math.max(5.5, Math.round(fontSize * 0.78 * 10) / 10)) + 'px';
            subEl.style.fontWeight = customSubFw || '';
            subEl.style.color = customSubCol || textColor;
            subEl.style.transform = (sTx || sTy) ? `translate(${sTx}px, ${sTy}px)` : '';
        }

        renderLeader(wrap);
    }

    function bindTipHandle(wrap, handle) {
        if (!wrap || !handle || handle.dataset.dcoTipBound === 'true') return;
        handle.dataset.dcoTipBound = 'true';

        let dragging = false;
        let sx = 0, sy = 0, stx = 0, sty = 0, rotDeg = 0;

        const onMove = (e) => {
            if (!dragging) return;
            if (e.cancelable) e.preventDefault();
            const cx = e.touches ? e.touches[0].clientX : e.clientX;
            const cy = e.touches ? e.touches[0].clientY : e.clientY;
            const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
            const curScale = parseFloat(wrap.dataset.scale) || 1;
            const dx = (cx - sx) / (sf * curScale);
            const dy = (cy - sy) / (sf * curScale);
            const rad = (rotDeg * Math.PI) / 180;
            const localDx = dx * Math.cos(rad) + dy * Math.sin(rad);
            const localDy = -dx * Math.sin(rad) + dy * Math.cos(rad);

            wrap.dataset.dcoTipX = String(Math.round(stx + localDx));
            wrap.dataset.dcoTipY = String(Math.round(sty + localDy));
            renderLeader(wrap);
        };

        const onUp = () => {
            if (dragging) {
                dragging = false;
                handle.classList.remove('is-dragging');
                if (typeof window.recordHistory === 'function') window.recordHistory('Ok Ucu Taşındı');
                if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
            }
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('touchmove', onMove);
            document.removeEventListener('mouseup', onUp);
            document.removeEventListener('touchend', onUp);
        };

        const onDown = (e) => {
            if (wrap.dataset.locked === 'true') return;
            if (e.button !== undefined && e.button !== 0) return;
            e.stopPropagation();
            e.preventDefault();
            dragging = true;
            handle.classList.add('is-dragging');
            sx = e.touches ? e.touches[0].clientX : e.clientX;
            sy = e.touches ? e.touches[0].clientY : e.clientY;
            stx = parseFloat(wrap.dataset.dcoTipX ?? -68);
            sty = parseFloat(wrap.dataset.dcoTipY ?? 96);
            rotDeg = parseFloat(wrap.dataset.rotation) || 0;
            document.addEventListener('mousemove', onMove);
            document.addEventListener('touchmove', onMove, { passive: false });
            document.addEventListener('mouseup', onUp);
            document.addEventListener('touchend', onUp);
        };

        handle.addEventListener('mousedown', onDown);
        handle.addEventListener('touchstart', onDown, { passive: false });
    }

    function bindBoxInteractions(wrap, cardEl) {
        if (!wrap || wrap.dataset.dcoInteractionsBound === 'true') return;
        wrap.dataset.dcoInteractionsBound = 'true';

        const isLocked = () => wrap.dataset.locked === 'true' || (typeof drawMode !== 'undefined' && drawMode !== null && drawMode !== 'off');

        wrap.addEventListener('dblclick', (e) => {
            if (isLocked() || e.target.closest('.dco-tip-handle, .callout-resizer, .callout-rotator, .callout-handle-width, .callout-handle-length, .callout-controls')) return;
            e.stopPropagation();
            if (typeof window.selectElement === 'function') window.selectElement(wrap);
            const lt = document.getElementById('coLabelText');
            if (lt) {
                lt.focus();
                lt.select();
            }
        });

        let isDragging = false, dsx = 0, dsy = 0, dix = 0, diy = 0, didMove = false;
        const wrapMove = (e) => {
            if (!isDragging || isLocked()) return;
            const cx = e.touches ? e.touches[0].clientX : e.clientX;
            const cy = e.touches ? e.touches[0].clientY : e.clientY;
            const gs = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
            wrap.style.left = (dix + (cx - dsx) / gs) + 'px';
            wrap.style.top = (diy + (cy - dsy) / gs) + 'px';
            didMove = true;
        };
        const wrapUp = () => {
            if (isDragging) {
                isDragging = false;
                if (didMove) {
                    didMove = false;
                    if (typeof window.recordHistory === 'function') window.recordHistory('Callout Taşındı');
                    if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                }
            }
            document.removeEventListener('mousemove', wrapMove);
            document.removeEventListener('touchmove', wrapMove);
            document.removeEventListener('mouseup', wrapUp);
            document.removeEventListener('touchend', wrapUp);
        };
        wrap.addEventListener('mousedown', (e) => {
            if (e.button !== 0 || isLocked()) return;
            if (e.target.closest('.dco-tip-handle, .callout-controls, .callout-resizer, .callout-rotator, .callout-handle-width, .callout-handle-length, .callout-lock-btn')) return;
            isDragging = true;
            didMove = false;
            dsx = e.clientX;
            dsy = e.clientY;
            dix = parseFloat(wrap.style.left) || 0;
            diy = parseFloat(wrap.style.top) || 0;
            e.stopPropagation();
            if (typeof window.selectElement === 'function') {
                window.selectElement(wrap, e.shiftKey || e.ctrlKey || e.metaKey);
            }
            document.addEventListener('mousemove', wrapMove);
            document.addEventListener('mouseup', wrapUp);
        });

        const resizer = wrap.querySelector(':scope > .callout-resizer');
        const hw = wrap.querySelector(':scope > .callout-handle-width');
        const hl = wrap.querySelector(':scope > .callout-handle-length');
        const rotator = wrap.querySelector(':scope > .callout-rotator');
        const delBtn = wrap.querySelector(':scope > .callout-controls');
        const lockBtn = wrap.querySelector(':scope > .callout-lock-btn');

        const bindDimensionDrag = (handleEl, mode) => {
            if (!handleEl) return;
            let active = false, sx = 0, sy = 0, sw = 0, sh = 0, rot = 0, startFs = 14, startPad = 12;
            let startTipX = 0, startTipY = 0, startDefTipX = null, startDefTipY = null;
            const onM = (e) => {
                if (!active) return;
                if (e.cancelable) e.preventDefault();
                const cx = e.touches ? e.touches[0].clientX : e.clientX;
                const cy = e.touches ? e.touches[0].clientY : e.clientY;
                const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
                const curScale = parseFloat(wrap.dataset.scale) || 1;
                const dx = (cx - sx) / (sf * curScale);
                const dy = (cy - sy) / (sf * curScale);
                const rad = (rot * Math.PI) / 180;
                const localDx = dx * Math.cos(rad) + dy * Math.sin(rad);
                const localDy = -dx * Math.sin(rad) + dy * Math.cos(rad);

                let newW = sw;
                let newH = sh;
                if (mode === 'both') {
                    const ratio = Math.max(0.45, Math.min(4.0, 1 + ((localDx / Math.max(40, sw)) + (localDy / Math.max(24, sh))) / 2));
                    newW = Math.max(65, Math.round(sw * ratio));
                    newH = Math.max(24, Math.round(sh * ratio));
                    const nextFs = Math.max(6, Math.min(120, Math.round(startFs * ratio)));
                    const nextPad = Math.max(3, Math.min(60, Math.round(startPad * ratio)));
                    wrap.dataset.dcoFontSize = String(nextFs);
                    wrap.dataset.dcoPadding = String(nextPad);
                    wrap.style.width = newW + 'px';
                    wrap.style.height = newH + 'px';
                    wrap.dataset.customW = String(newW);
                    wrap.dataset.customH = String(newH);
                    const nextTip = computeScaledTip(startTipX, startTipY, sw, sh, newW, newH, 'both');
                    wrap.dataset.dcoTipX = String(nextTip.x);
                    wrap.dataset.dcoTipY = String(nextTip.y);
                    if (startDefTipX !== null && startDefTipY !== null) {
                        const nextDef = computeScaledTip(startDefTipX, startDefTipY, sw, sh, newW, newH, 'both');
                        wrap.dataset.dcoDefaultTipX = String(nextDef.x);
                        wrap.dataset.dcoDefaultTipY = String(nextDef.y);
                    }
                    if (cardEl) {
                        cardEl.style.width = '100%';
                        cardEl.style.height = '100%';
                    }
                    applyCardVisuals(wrap);
                    const coTs = document.getElementById('coTextSize');
                    const coTsV = document.getElementById('coTextSizeVal');
                    if (coTs) coTs.value = nextFs;
                    if (coTsV) coTsV.textContent = nextFs + 'px';
                    const coPad = document.getElementById('coPadding');
                    const coPadV = document.getElementById('coPaddingVal');
                    if (coPad) coPad.value = nextPad;
                    if (coPadV) coPadV.textContent = nextPad + 'px';
                } else {
                    if (mode === 'w') newW = Math.max(95, Math.round(sw + localDx));
                    if (mode === 'h') newH = Math.max(38, Math.round(sh + localDy));
                    wrap.style.width = newW + 'px';
                    wrap.style.height = newH + 'px';
                    wrap.dataset.customW = String(newW);
                    wrap.dataset.customH = String(newH);
                    const nextTip = computeScaledTip(startTipX, startTipY, sw, sh, newW, newH, mode);
                    wrap.dataset.dcoTipX = String(nextTip.x);
                    wrap.dataset.dcoTipY = String(nextTip.y);
                    if (cardEl) {
                        cardEl.style.width = '100%';
                        cardEl.style.height = '100%';
                    }
                    renderLeader(wrap);
                }

                const coW = document.getElementById('coWidth');
                const coWV = document.getElementById('coWidthVal');
                const coH = document.getElementById('coHeight');
                const coHV = document.getElementById('coHeightVal');
                if (coW) coW.value = newW;
                if (coWV) coWV.textContent = newW + 'px';
                if (coH) coH.value = newH;
                if (coHV) coHV.textContent = newH + 'px';
            };
            const onU = () => {
                if (active) {
                    active = false;
                    if (typeof window.recordHistory === 'function') window.recordHistory('Kutu Boyutlandırıldı');
                    if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                }
                document.removeEventListener('mousemove', onM);
                document.removeEventListener('touchmove', onM);
                document.removeEventListener('mouseup', onU);
                document.removeEventListener('touchend', onU);
            };
            const onD = (e) => {
                if (isLocked()) return;
                e.stopPropagation();
                e.preventDefault();
                active = true;
                sx = e.touches ? e.touches[0].clientX : e.clientX;
                sy = e.touches ? e.touches[0].clientY : e.clientY;
                sw = wrap.offsetWidth || parseFloat(wrap.style.width) || 220;
                sh = wrap.offsetHeight || parseFloat(wrap.style.height) || 58;
                rot = parseFloat(wrap.dataset.rotation) || 0;
                startFs = parseFloat(wrap.dataset.dcoFontSize ?? 14) || 14;
                startPad = parseFloat(wrap.dataset.dcoPadding ?? 12) || 12;
                startTipX = parseFloat(wrap.dataset.dcoTipX ?? -68);
                startTipY = parseFloat(wrap.dataset.dcoTipY ?? (sh + 44));
                startDefTipX = wrap.dataset.dcoDefaultTipX !== undefined ? parseFloat(wrap.dataset.dcoDefaultTipX) : null;
                startDefTipY = wrap.dataset.dcoDefaultTipY !== undefined ? parseFloat(wrap.dataset.dcoDefaultTipY) : null;
                document.addEventListener('mousemove', onM);
                document.addEventListener('touchmove', onM, { passive: false });
                document.addEventListener('mouseup', onU);
                document.addEventListener('touchend', onU);
            };
            handleEl.addEventListener('mousedown', onD);
            handleEl.addEventListener('touchstart', onD, { passive: false });
        };

        bindDimensionDrag(resizer, 'both');
        bindDimensionDrag(hw, 'w');
        bindDimensionDrag(hl, 'h');

        if (rotator) {
            let rotating = false;
            const rMove = (e) => {
                if (!rotating) return;
                if (e.cancelable) e.preventDefault();
                const rect = wrap.getBoundingClientRect();
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                const px = e.touches ? e.touches[0].clientX : e.clientX;
                const py = e.touches ? e.touches[0].clientY : e.clientY;
                let angle = Math.atan2(py - cy, px - cx) * (180 / Math.PI) + 90;
                wrap.dataset.rotation = String(Math.round(angle));
                const sc = parseFloat(wrap.dataset.scale) || 1;
                wrap.style.transform = `rotate(${angle}deg) scale(${sc})`;
            };
            const rUp = () => {
                if (rotating) {
                    rotating = false;
                    rotator.style.cursor = 'grab';
                    if (typeof window.recordHistory === 'function') window.recordHistory('Callout Döndürüldü');
                }
                document.removeEventListener('mousemove', rMove);
                document.removeEventListener('touchmove', rMove);
                document.removeEventListener('mouseup', rUp);
                document.removeEventListener('touchend', rUp);
            };
            const rDown = (e) => {
                if (isLocked()) return;
                e.stopPropagation();
                e.preventDefault();
                rotating = true;
                rotator.style.cursor = 'grabbing';
                document.addEventListener('mousemove', rMove);
                document.addEventListener('touchmove', rMove, { passive: false });
                document.addEventListener('mouseup', rUp);
                document.addEventListener('touchend', rUp);
            };
            rotator.addEventListener('mousedown', rDown);
            rotator.addEventListener('touchstart', rDown, { passive: false });
        }

        if (delBtn) {
            delBtn.onclick = (e) => {
                e.stopPropagation();
                if (isLocked()) return;
                wrap.remove();
                if (typeof window.closeCalloutPanel === 'function') window.closeCalloutPanel();
                if (typeof window.recordHistory === 'function') window.recordHistory('Rozet Silindi');
                if (typeof window.renderLayers === 'function') window.renderLayers();
            };
        }

        if (lockBtn) {
            lockBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                e.preventDefault();
                if (!wrap.dataset.layerUid) wrap.dataset.layerUid = 'layer_' + Math.random().toString(36).slice(2, 11);
                if (typeof window.layerToggleLock === 'function') {
                    window.layerToggleLock(wrap.dataset.layerUid);
                } else {
                    wrap.dataset.locked = wrap.dataset.locked === 'true' ? 'false' : 'true';
                }
            });
        }
    }

    function createDynamicCallout(tpl) {
        if (!tpl) return null;
        const workArea = document.getElementById('workArea') || document.getElementById('canvas-container') || document.querySelector('.main-preview');
        if (!workArea) return null;

        if (window.CalloutQuickTools && typeof window.CalloutQuickTools.recordUsage === 'function') {
            window.CalloutQuickTools.recordUsage('dynamic', tpl);
        }

        const cContainer = document.getElementById('canvas-container');
        const cW = (cContainer && parseFloat(cContainer.style.width)) || (typeof uploadedImgW !== 'undefined' && uploadedImgW > 0 ? uploadedImgW : 1920);
        const cH = (cContainer && parseFloat(cContainer.style.height)) || (typeof uploadedImgH !== 'undefined' && uploadedImgH > 0 ? uploadedImgH : 1080);
        const formatRatio = Math.max(0.38, Math.min(3.0, cW / 1920));

        const targetW = Math.round((tpl.defaultW || 220) * 1.4 * formatRatio);
        const targetH = Math.round((tpl.defaultH || 58) * 1.4 * formatRatio);
        const tipInit = computeInitialTipOffset(tpl.dir || 'bl', targetW, targetH, formatRatio);

        const wrap = document.createElement('div');
        wrap.className = 'callout-wrap dynamic-callout-wrap draggable';
        wrap.style.cssText = 'position:absolute; z-index:500; cursor:move;';
        wrap.style.width = targetW + 'px';
        wrap.style.height = targetH + 'px';

        const existingCallouts = document.querySelectorAll('.callout-wrap').length;
        const stagger = (existingCallouts % 6) * 18;
        wrap.style.left = Math.max(90, Math.round((cW - targetW) / 2) + (existingCallouts > 0 ? stagger : 0)) + 'px';
        wrap.style.top = Math.max(80, Math.round((cH - targetH) / 2) + (existingCallouts > 0 ? stagger : 0)) + 'px';

        const origTrName = tpl.name || 'Sade Callout';
        const origTrBadge = tpl.badge || '';
        const origTrTitle = tpl.title || 'BAŞLIK';
        const origTrSub = tpl.subtitle || '';
        const useEn = _dcoIsEn();

        const initName = useEn ? _dcoT(origTrName) : origTrName;
        const initBadge = useEn ? _dcoT(origTrBadge) : origTrBadge;
        const initTitle = useEn ? _dcoT(origTrTitle) : origTrTitle;
        const initSub = useEn ? _dcoT(origTrSub) : origTrSub;

        wrap.dataset.dynamicId = tpl.id || '';
        wrap.dataset.origTrName = origTrName;
        wrap.dataset.origTrBadge = origTrBadge;
        wrap.dataset.origTrTitle = origTrTitle;
        wrap.dataset.origTrSub = origTrSub;
        wrap.dataset.name = initName;
        wrap.dataset.itemName = initName;
        wrap.dataset.category = useEn ? _dcoT('Mixkit Sade Callout') : 'Mixkit Sade Callout';
        wrap.dataset.customW = String(targetW);
        wrap.dataset.customH = String(targetH);
        wrap.dataset.defaultWidth = String(targetW);
        wrap.dataset.defaultHeight = String(targetH);
        wrap.dataset.origW = String(targetW);
        wrap.dataset.origH = String(targetH);
        wrap.dataset.dcoShape = tpl.shape || 'matte';
        wrap.dataset.dcoIcon = tpl.icon || '';
        wrap.dataset.dcoTipX = String(tipInit.x);
        wrap.dataset.dcoTipY = String(tipInit.y);
        wrap.dataset.dcoDefaultTipX = String(tipInit.x);
        wrap.dataset.dcoDefaultTipY = String(tipInit.y);
        wrap.dataset.dcoLeaderStyle = tpl.leaderStyle || 'elbow';
        wrap.dataset.dcoTipStyle = tpl.tipStyle || 'ring';
        wrap.dataset.dcoBgColor = tpl.bgColor || '#ffffff';
        wrap.dataset.dcoBgOpacity = String(tpl.bgOpacity !== undefined ? tpl.bgOpacity : 92);
        wrap.dataset.dcoAccentColor = tpl.accentColor || '#0284c7';
        wrap.dataset.dcoTextColor = tpl.textColor || '#0f172a';
        wrap.dataset.dcoBorderColor = tpl.borderColor || tpl.accentColor || '#0284c7';
        wrap.dataset.dcoFormatRatio = String(formatRatio);
        wrap.dataset.dcoBorderWidth = String(tpl.borderWidth !== undefined ? tpl.borderWidth : 1.4);
        wrap.dataset.dcoRadius = String(tpl.radius === 999 ? 999 : Math.max(0, Math.round((tpl.radius !== undefined ? tpl.radius : 8) * formatRatio)));
        wrap.dataset.dcoFontSize = String(Math.max(6, Math.round((tpl.fontSize || 14) * formatRatio * 10) / 10));
        wrap.dataset.dcoPadding = String(Math.max(4, Math.round(12 * formatRatio)));
        wrap.dataset.dcoBottomRule = tpl.bottomRule ? 'true' : 'false';
        wrap.dataset.dcoBadge = initBadge;
        wrap.dataset.dcoTitle = initTitle;
        wrap.dataset.dcoSubtitle = initSub;

        const svgNS = 'http://www.w3.org/2000/svg';
        const leaderSvg = document.createElementNS(svgNS, 'svg');
        leaderSvg.setAttribute('class', 'dco-leader-svg');
        leaderSvg.setAttribute('shape-rendering', 'geometricPrecision');

        const card = document.createElement('div');
        card.className = 'callout-item dco-card';
        card.innerHTML = `
            <svg class="dco-ornaments" shape-rendering="geometricPrecision"></svg>
            <div class="dco-icon-slot"></div>
            <div class="dco-card-content">
                <div class="dco-badge"></div>
                <div class="dco-title"></div>
                <div class="dco-sub"></div>
            </div>
        `;

        const tipHandle = document.createElement('div');
        tipHandle.className = 'dco-tip-handle';
        tipHandle.title = _dcoT('Ok ucunu istediğiniz yöne sürükleyin');

        const controls = document.createElement('div');
        controls.className = 'callout-controls cbtn-del';
        controls.title = _dcoT('Sil');
        controls.style.cssText = 'position:absolute; bottom:-8px; left:-8px; cursor:pointer; z-index:100; display:none;';
        controls.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none;"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>';

        const resizer = document.createElement('div');
        resizer.className = 'callout-resizer';
        resizer.title = _dcoT('Kutu Boyutlandır');
        resizer.style.cssText = 'position:absolute; bottom:-8px; right:-8px; cursor:nwse-resize; z-index:100; display:none;';
        resizer.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none;"><path d="M21 15v6h-6M3 9V3h6M21 21l-7-7M3 3l7 7"></path></svg>';

        const rotator = document.createElement('div');
        rotator.className = 'callout-rotator';
        rotator.title = _dcoT('Döndür');
        rotator.style.cssText = 'position:absolute; top:-28px; left:50%; transform:translateX(-50%); cursor:grab; display:none; z-index:100;';
        rotator.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none;"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.22-10.27l-5.3 5.3"></path></svg>';

        const lockBtn = document.createElement('div');
        lockBtn.className = 'callout-lock-btn';
        lockBtn.title = _dcoT('Kilitle');
        lockBtn.style.cssText = 'position:absolute; top:-8px; right:-8px; cursor:pointer; display:flex; z-index:100;';
        lockBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none;"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>';

        const hw = document.createElement('div');
        hw.className = 'callout-handle-width';
        hw.title = _dcoT('Genişlik');
        hw.style.cssText = 'position:absolute; right:-8px; top:50%; transform:translateY(-50%); cursor:ew-resize; z-index:100; display:none;';
        hw.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none;"><path d="M21 12H3M7 8l-4 4 4 4M17 8l4 4-4 4"></path></svg>';

        const hl = document.createElement('div');
        hl.className = 'callout-handle-length';
        hl.title = _dcoT('Yükseklik');
        hl.style.cssText = 'position:absolute; bottom:-8px; left:50%; transform:translateX(-50%); cursor:ns-resize; z-index:100; display:none;';
        hl.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none;"><path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"></path></svg>';

        const selectBorder = document.createElement('div');
        selectBorder.className = 'callout-select-border';
        selectBorder.style.cssText = 'position:absolute; inset:0; border:2px dashed #38bdf8; pointer-events:none; display:none; z-index:90;';

        wrap.appendChild(leaderSvg);
        wrap.appendChild(card);
        wrap.appendChild(selectBorder);
        wrap.appendChild(tipHandle);
        wrap.appendChild(controls);
        wrap.appendChild(resizer);
        wrap.appendChild(rotator);
        wrap.appendChild(lockBtn);
        wrap.appendChild(hw);
        wrap.appendChild(hl);

        workArea.appendChild(wrap);
        applyCardVisuals(wrap);
        bindTipHandle(wrap, tipHandle);
        bindBoxInteractions(wrap, card);

        if (typeof window.recordHistory === 'function') window.recordHistory('Dinamik Rozet Eklendi');
        if (typeof window.renderLayers === 'function') window.renderLayers();
        if (typeof window.selectElement === 'function') {
            window.selectElement(wrap);
        } else if (typeof window.selectCalloutEl === 'function') {
            window.selectCalloutEl(wrap, true);
        }
        return wrap;
    }

    function extractSvgCardAndPointer(svg) {
        if (!svg) return null;
        const vbStr = svg.getAttribute('viewBox');
        if (!vbStr) return null;
        const vb = vbStr.trim().split(/[\s,]+/).map(Number);
        if (vb.length !== 4 || vb.some(isNaN)) return null;
        const [vbX, vbY, vbW, vbH] = vb;

        const children = Array.from(svg.children).filter(n => n.tagName.toLowerCase() !== 'defs');
        let cardBounds = null;
        let hasWideCard = false;
        let cardStrokeW = 1.6;

        const expandBounds = (x, y, w, h) => {
            if (!cardBounds) {
                cardBounds = { l: x, t: y, r: x + w, b: y + h };
            } else {
                cardBounds.l = Math.min(cardBounds.l, x);
                cardBounds.t = Math.min(cardBounds.t, y);
                cardBounds.r = Math.max(cardBounds.r, x + w);
                cardBounds.b = Math.max(cardBounds.b, y + h);
            }
        };

        for (const ch of children) {
            const tag = ch.tagName.toLowerCase();
            if (tag === 'rect') {
                const rw = parseFloat(ch.getAttribute('width') || 0);
                const rh = parseFloat(ch.getAttribute('height') || 0);
                const rx = parseFloat(ch.getAttribute('x') || 0);
                const ry = parseFloat(ch.getAttribute('y') || 0);
                if (rw >= 110 && rh >= 32 && rx >= 90) {
                    if (rw >= 180) hasWideCard = true;
                    expandBounds(rx, ry, rw, rh);
                    const sw = parseFloat(ch.getAttribute('stroke-width'));
                    if (!isNaN(sw) && sw > 0) cardStrokeW = Math.max(1.3, Math.min(2.0, sw));
                }
            } else if (tag === 'polygon') {
                const pts = (ch.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number).filter(n => !isNaN(n));
                if (pts.length >= 6) {
                    const xs = pts.filter((_, idx) => idx % 2 === 0);
                    const ys = pts.filter((_, idx) => idx % 2 === 1);
                    const minX = Math.min(...xs), maxX = Math.max(...xs);
                    const minY = Math.min(...ys), maxY = Math.max(...ys);
                    if (maxX - minX >= 140 && maxY - minY >= 36 && minX >= 90) {
                        hasWideCard = true;
                        expandBounds(minX, minY, maxX - minX, maxY - minY);
                        const sw = parseFloat(ch.getAttribute('stroke-width'));
                        if (!isNaN(sw) && sw > 0) cardStrokeW = Math.max(1.3, Math.min(2.0, sw));
                    }
                }
            } else if (tag === 'circle') {
                const r = parseFloat(ch.getAttribute('r') || 0);
                const cx = parseFloat(ch.getAttribute('cx') || 0);
                const cy = parseFloat(ch.getAttribute('cy') || 0);
                // Mercekli yakınlaşma dairesi (Bestseller_02 vb.) kartın parçasıdır
                if (r >= 45 && cx >= 110) {
                    expandBounds(cx - r, cy - r, r * 2, r * 2);
                }
            } else if (tag === 'line') {
                const x1 = parseFloat(ch.getAttribute('x1') || 0);
                const y1 = parseFloat(ch.getAttribute('y1') || 0);
                const x2 = parseFloat(ch.getAttribute('x2') || 0);
                const y2 = parseFloat(ch.getAttribute('y2') || 0);
                // Minimal kurumsal alt çizgi kartı (Bestseller_05)
                if (Math.abs(y1 - y2) < 4 && (x2 - x1) >= 180 && x1 >= 90 && !hasWideCard) {
                    hasWideCard = true;
                    expandBounds(x1, y1 - 46, x2 - x1, 86);
                    const sw = parseFloat(ch.getAttribute('stroke-width'));
                    if (!isNaN(sw) && sw > 0) cardStrokeW = Math.max(1.3, Math.min(2.0, sw));
                }
            }
        }
        if (!cardBounds || !hasWideCard) return null;
        const cardBox = {
            x: cardBounds.l,
            y: cardBounds.t,
            w: cardBounds.r - cardBounds.l,
            h: cardBounds.b - cardBounds.t
        };

        const tipNodes = [];
        let tipCx = null, tipCy = null, accentCol = null, isDropPin = false, tipShape = null, isDashedLeader = false;

        for (const ch of children) {
            const tag = ch.tagName.toLowerCase();
            if (tag === 'ellipse') {
                const cx = parseFloat(ch.getAttribute('cx'));
                const cy = parseFloat(ch.getAttribute('cy'));
                const rx = parseFloat(ch.getAttribute('rx') || 0);
                if (!isNaN(cx) && !isNaN(cy) && rx <= 48 && cx < cardBox.x - 10) {
                    tipNodes.push(ch);
                    if (tipCx === null) { tipCx = cx; tipCy = cy; }
                    const st = ch.getAttribute('stroke');
                    if (!accentCol && st && st.startsWith('#')) accentCol = st;
                }
            } else if (tag === 'circle') {
                const cx = parseFloat(ch.getAttribute('cx'));
                const cy = parseFloat(ch.getAttribute('cy'));
                const r = parseFloat(ch.getAttribute('r') || 0);
                if (!isNaN(cx) && !isNaN(cy) && r < 40 && cx < cardBox.x - 10 && cy > cardBox.y + 30) {
                    tipNodes.push(ch);
                    if (tipCx === null) { tipCx = cx; tipCy = cy; }
                    const st = ch.getAttribute('stroke') || ch.getAttribute('fill');
                    if (st && st.startsWith('#') && st.toLowerCase() !== '#ffffff') accentCol = st;
                }
            } else if (tag === 'polygon') {
                const pts = (ch.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number).filter(n => !isNaN(n));
                if (pts.length >= 6) {
                    const xs = pts.filter((_, idx) => idx % 2 === 0);
                    const ys = pts.filter((_, idx) => idx % 2 === 1);
                    const minX = Math.min(...xs), maxX = Math.max(...xs);
                    const minY = Math.min(...ys), maxY = Math.max(...ys);
                    if (maxX < cardBox.x - 10 && (maxX - minX) < 85) {
                        tipNodes.push(ch);
                        if (tipCx === null) {
                            tipCx = (minX + maxX) / 2;
                            tipCy = (minY + maxY) / 2;
                        }
                        const fillC = ch.getAttribute('fill');
                        const st = ch.getAttribute('stroke');
                        if (fillC && fillC.startsWith('#') && fillC !== 'none') accentCol = fillC;
                        else if (!accentCol && st && st.startsWith('#')) accentCol = st;
                        if (pts.length === 8) tipShape = 'diamond';
                        else { isDropPin = true; tipShape = 'pin'; }
                    }
                }
            } else if (tag === 'polyline' || tag === 'path' || tag === 'line') {
                const raw = tag === 'line'
                    ? `${ch.getAttribute('x1')},${ch.getAttribute('y1')} ${ch.getAttribute('x2')},${ch.getAttribute('y2')}`
                    : (ch.getAttribute('points') || ch.getAttribute('d') || '');
                const nums = (raw.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
                if (tag === 'line' && nums.length >= 4 && nums[0] < cardBox.x - 10 && nums[2] > cardBox.x + cardBox.w) {
                    return null; // Yatay CAD ölçü cetvellerini (P031..P039) ok olarak parçalama
                }
                if (nums.length >= 2 && nums[0] < cardBox.x - 10) {
                    tipNodes.push(ch);
                    if (tag === 'line' && nums.length >= 4 && Math.abs(nums[2] - nums[0]) <= 32 && Math.abs(nums[3] - nums[1]) <= 32) {
                        // CAD nişangah artı işareti (P032..P040)
                        if (tipCx === null) {
                            tipCx = (nums[0] + nums[2]) / 2;
                            tipCy = (nums[1] + nums[3]) / 2;
                        }
                        if (!tipShape) tipShape = 'square';
                    }
                    if (ch.getAttribute('stroke-dasharray')) isDashedLeader = true;
                    const fillC = ch.getAttribute('fill');
                    const st = ch.getAttribute('stroke');
                    if (tag === 'path' && fillC && fillC.startsWith('#') && fillC !== 'none') {
                        isDropPin = true;
                        tipShape = 'pin';
                        accentCol = fillC;
                    } else if (!accentCol && st && st.startsWith('#')) {
                        accentCol = st;
                    }
                }
            }
        }

        if (tipCx === null || tipNodes.length < 2) return null;

        const padX = 6;
        const padTop = 18;
        const padBottom = 6;
        const newVbX = Math.max(vbX, cardBox.x - padX);
        const newVbY = Math.max(vbY, cardBox.y - padTop);
        const newVbW = Math.min(vbW - (newVbX - vbX), cardBox.w + padX * 2);
        const newVbH = Math.min(vbH - (newVbY - vbY), cardBox.h + padTop + padBottom);

        return {
            vbX, vbY, vbW, vbH,
            newVbX, newVbY, newVbW, newVbH,
            cardBox, tipNodes, tipCx, tipCy,
            accentCol: accentCol || '#38bdf8',
            cardStrokeW, isDropPin, isDashedLeader,
            tipShape: tipShape || (isDropPin ? 'pin' : 'ring')
        };
    }

    function renderMixedSvgPreview(svgStr, dir) {
        if (!svgStr || !dir || typeof DOMParser === 'undefined') return svgStr;
        try {
            const doc = new DOMParser().parseFromString(svgStr, 'image/svg+xml');
            const svg = doc && doc.documentElement;
            if (!svg || svg.tagName.toLowerCase() !== 'svg') return svgStr;
            const info = extractSvgCardAndPointer(svg);
            if (!info) return svgStr;

            info.tipNodes.forEach(n => n.remove());
            const defs = svg.querySelector('defs');
            const defsHtml = defs ? defs.outerHTML : '';
            const cardInner = Array.from(svg.children)
                .filter(n => n.tagName.toLowerCase() !== 'defs')
                .map(n => n.outerHTML)
                .join('');

            const W = 560, H = 250;
            const maxCardW = (dir === 'down' || dir === 'up') ? 400 : 370;
            const maxCardH = (dir === 'down' || dir === 'up') ? 128 : 160;
            const sc = Math.min(maxCardW / info.newVbW, maxCardH / info.newVbH);
            const cW = Math.round(info.newVbW * sc);
            const cH = Math.round(info.newVbH * sc);

            let dstX = 160, dstY = 26;
            if (dir === 'bl') { dstX = W - cW - 20; dstY = 20; }
            else if (dir === 'br') { dstX = 20; dstY = 20; }
            else if (dir === 'down') { dstX = Math.round((W - cW) / 2); dstY = 12; }
            else if (dir === 'up') { dstX = Math.round((W - cW) / 2); dstY = H - cH - 12; }
            else if (dir === 'left') { dstX = W - cW - 20; dstY = Math.round((H - cH) / 2); }
            else if (dir === 'right') { dstX = 20; dstY = Math.round((H - cH) / 2); }
            else if (dir === 'tl') { dstX = W - cW - 20; dstY = H - cH - 18; }
            else if (dir === 'tr') { dstX = 20; dstY = H - cH - 18; }

            // Gerçek kart kutusunun ekrandaki iç sınırları (sıfır kopukluk!)
            const innerBox = {
                l: (info.cardBox.x - info.newVbX) * sc,
                t: (info.cardBox.y - info.newVbY) * sc,
                r: ((info.newVbX + info.newVbW) - (info.cardBox.x + info.cardBox.w)) * sc,
                b: ((info.newVbY + info.newVbH) - (info.cardBox.y + info.cardBox.h)) * sc
            };

            let tipX = dstX - 75, tipY = dstY + cH + 38;
            if (dir === 'bl') { tipX = Math.max(40, dstX - 76); tipY = H - 30; }
            else if (dir === 'br') { tipX = Math.min(W - 40, dstX + cW + 76); tipY = H - 30; }
            else if (dir === 'down') { tipX = Math.round(W / 2); tipY = H - 18; }
            else if (dir === 'up') { tipX = Math.round(W / 2); tipY = info.isDropPin ? 38 : 22; }
            else if (dir === 'left') { tipX = Math.max(36, dstX - 86); tipY = Math.round(dstY + innerBox.t + (info.cardBox.h * sc) / 2); }
            else if (dir === 'right') { tipX = Math.min(W - 36, dstX + cW + 86); tipY = Math.round(dstY + innerBox.t + (info.cardBox.h * sc) / 2); }
            else if (dir === 'tl') { tipX = Math.max(40, dstX - 76); tipY = info.isDropPin ? 38 : 26; }
            else if (dir === 'tr') { tipX = Math.min(W - 40, dstX + cW + 76); tipY = info.isDropPin ? 38 : 26; }

            const anchor = computeAnchorPoint(cW, cH, tipX - dstX, tipY - dstY, false, '', innerBox);
            const ax = dstX + anchor.x, ay = dstY + anchor.y;
            let leaderPath = '';
            let sxA = ax, syA = ay;
            if (dir === 'left' || dir === 'right' || dir === 'down' || dir === 'up') {
                leaderPath = `M ${ax.toFixed(1)},${ay.toFixed(1)} L ${tipX.toFixed(1)},${tipY.toFixed(1)}`;
            } else {
                const kx = ax + anchor.dirX * 34;
                sxA = kx; syA = ay;
                leaderPath = `M ${ax.toFixed(1)},${ay.toFixed(1)} L ${kx.toFixed(1)},${ay.toFixed(1)} L ${tipX.toFixed(1)},${tipY.toFixed(1)}`;
            }

            const tipMarkup = renderTipSvg(tipX, tipY, sxA, syA, info.tipShape, info.accentCol, info.cardStrokeW * 1.15);
            const dashStr = info.isDashedLeader ? ' stroke-dasharray="5 3.5"' : '';

            return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${defsHtml}<path d="${leaderPath}" fill="none" stroke="${info.accentCol}" stroke-width="${(info.cardStrokeW * 1.2).toFixed(2)}"${dashStr} stroke-linecap="round" stroke-linejoin="round"/>${tipMarkup}<g transform="translate(${dstX}, ${dstY}) scale(${sc.toFixed(4)}) translate(${-info.newVbX}, ${-info.newVbY})">${cardInner}</g></svg>`;
        } catch (e) {
            return svgStr;
        }
    }

    function upgradeSvgCalloutWithMovablePointer(wrap, el, preferredDir) {
        if (!wrap || !el || wrap.classList.contains('dynamic-callout-wrap')) return false;
        const svg = el.querySelector('svg');
        if (!svg) return false;

        const info = extractSvgCardAndPointer(svg);
        if (!info) return false;

        info.tipNodes.forEach(n => n.remove());

        const { vbX, vbY, vbW, newVbX, newVbY, newVbW, newVbH, cardBox, tipCx, tipCy, accentCol, cardStrokeW, tipShape } = info;
        const curWrapW = parseFloat(wrap.style.width) || 320;
        const curWrapH = parseFloat(wrap.style.height) || 160;
        const scaleX = curWrapW / vbW;
        const scaleY = curWrapH / (info.vbH || 250);

        const nextW = Math.max(120, Math.round(newVbW * scaleX));
        const nextH = Math.max(54, Math.round(newVbH * scaleY));
        const oldLeft = parseFloat(wrap.style.left) || 0;
        const oldTop = parseFloat(wrap.style.top) || 0;
        const shiftX = (newVbX - vbX) * scaleX;
        const shiftY = (newVbY - vbY) * scaleY;

        svg.setAttribute('viewBox', `${newVbX.toFixed(1)} ${newVbY.toFixed(1)} ${newVbW.toFixed(1)} ${newVbH.toFixed(1)}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

        wrap.style.left = Math.max(90, Math.round(oldLeft + shiftX)) + 'px';
        wrap.style.top = Math.max(70, Math.round(oldTop + shiftY)) + 'px';
        wrap.style.width = nextW + 'px';
        wrap.style.height = nextH + 'px';
        wrap.dataset.customW = String(nextW);
        wrap.dataset.customH = String(nextH);
        wrap.dataset.defaultWidth = String(nextW);
        wrap.dataset.defaultHeight = String(nextH);
        wrap.dataset.origW = String(nextW);
        wrap.dataset.origH = String(nextH);
        wrap.dataset.dcoInsetL = ((cardBox.x - newVbX) / newVbW).toFixed(4);
        wrap.dataset.dcoInsetT = ((cardBox.y - newVbY) / newVbH).toFixed(4);
        wrap.dataset.dcoInsetR = (((newVbX + newVbW) - (cardBox.x + cardBox.w)) / newVbW).toFixed(4);
        wrap.dataset.dcoInsetB = (((newVbY + newVbH) - (cardBox.y + cardBox.h)) / newVbH).toFixed(4);
        wrap.classList.add('dco-upgraded-wrap');

        let relTipX, relTipY;
        if (preferredDir) {
            const off = computeInitialTipOffset(preferredDir, nextW, nextH);
            relTipX = off.x;
            relTipY = off.y;
        } else {
            relTipX = Math.round((tipCx - newVbX) * scaleX);
            relTipY = Math.round((tipCy - newVbY) * scaleY);
        }

        wrap.dataset.dcoTipX = String(relTipX);
        wrap.dataset.dcoTipY = String(relTipY);
        wrap.dataset.dcoDefaultTipX = String(relTipX);
        wrap.dataset.dcoDefaultTipY = String(relTipY);
        wrap.dataset.dcoLeaderStyle = info.isDashedLeader
            ? 'dashed-tech'
            : ((preferredDir === 'left' || preferredDir === 'right' || preferredDir === 'down' || preferredDir === 'up') ? 'straight' : 'elbow');
        wrap.dataset.dcoTipStyle = tipShape || 'ring';
        wrap.dataset.dcoAccentColor = accentCol || '#38bdf8';
        wrap.dataset.dcoBorderWidth = String(cardStrokeW);

        const svgNS = 'http://www.w3.org/2000/svg';
        const leaderSvg = document.createElementNS(svgNS, 'svg');
        leaderSvg.setAttribute('class', 'dco-leader-svg');
        leaderSvg.setAttribute('shape-rendering', 'geometricPrecision');

        const tipHandle = document.createElement('div');
        tipHandle.className = 'dco-tip-handle';
        tipHandle.title = _dcoT('Ok ucunu istediğiniz yöne sürükleyin');

        wrap.insertBefore(leaderSvg, wrap.firstChild);
        wrap.appendChild(tipHandle);
        renderLeader(wrap);
        bindTipHandle(wrap, tipHandle);
        el.dataset.originalSvg = encodeURIComponent(svg.outerHTML);
        return true;
    }

    /**
     * Yan panelde 8 yönü (sol-alt, aşağı, sağ-alt, sola, sağa, sol-üst, sağ-üst, yukarı),
     * 17 gövde şeklini, uyumlu kalınlıkları ve doğru açılı ok uçlarını %100 birebir çizer.
     */
    function renderPreviewCard(tpl) {
        const shape = tpl.shape || 'matte';
        const dir = tpl.dir || 'bl';
        const accent = tpl.accentColor || '#0284c7';
        const hasIcon = !!(tpl.icon && window.MIXKIT_ICON_PATHS && window.MIXKIT_ICON_PATHS[tpl.icon]);
        const isBorderless = (shape === 'editorial-underline' || shape === 'double-parallel' || shape === 'minimal-dot-line') && (tpl.bgOpacity === 0);
        const strokeW = Math.max(1.3, Math.min(1.8, (parseFloat(tpl.borderWidth) || 1.5)));
        const fillTint = isBorderless ? 'none' : hexToRgba(accent, 10);
        const strokeCol = isBorderless ? 'none' : (tpl.borderColor || accent);
        const inkCol = '#0f172a';

        // Yöne göre preview yerleşimi (260x72 viewBox)
        let boxX = 62, boxY = 8, boxW = 180, boxH = 42;
        if (shape === 'floating-tab') { boxY = 14; boxH = 38; }
        let tx = 16, ty = 58;

        if (dir === 'bl') { boxX = 66; boxY = shape === 'floating-tab' ? 14 : 6; tx = 16; ty = 60; }
        else if (dir === 'br') { boxX = 12; boxY = shape === 'floating-tab' ? 14 : 6; tx = 244; ty = 60; }
        else if (dir === 'down') { boxX = 38; boxY = shape === 'floating-tab' ? 12 : 4; boxW = 184; boxH = 38; tx = 130; ty = 64; }
        else if (dir === 'left') { boxX = 68; boxY = shape === 'floating-tab' ? 18 : 14; tx = 16; ty = boxY + boxH / 2; }
        else if (dir === 'right') { boxX = 10; boxY = shape === 'floating-tab' ? 18 : 14; tx = 244; ty = boxY + boxH / 2; }
        else if (dir === 'tl') { boxX = 66; boxY = 24; tx = 16; ty = 12; }
        else if (dir === 'tr') { boxX = 12; boxY = 24; tx = 244; ty = 12; }
        else if (dir === 'up') { boxX = 38; boxY = 28; boxW = 184; boxH = 38; tx = 130; ty = 7; }

        // Karta değen doğru başlangıç noktası (ax, ay) ve çıkış yönü (dirX, dirY)
        let ax = boxX, ay = boxY + boxH / 2, dirX = -1, dirY = 0;
        const isVert = (dir === 'down' || dir === 'up');
        const isRightSide = (dir === 'br' || dir === 'right' || dir === 'tr');

        if (isVert) {
            ax = boxX + boxW / 2;
            ay = (dir === 'down') ? (boxY + boxH) : boxY;
            dirX = 0;
            dirY = (dir === 'down') ? 1 : -1;
            if (isBorderless || shape === 'dual-bar-swiss') ay = boxY + boxH - 4;
            if (shape === 'vertical-stem' && dir === 'up') { ax = boxX + 3; ay = boxY; }
            if (shape === 'vertical-stem' && dir === 'down') { ax = boxX + 3; ay = boxY + boxH; }
        } else {
            ax = isRightSide ? (boxX + boxW) : boxX;
            ay = (dir === 'tl' || dir === 'tr') ? (boxY + 14) : (dir === 'left' || dir === 'right' ? boxY + boxH / 2 : boxY + boxH - 10);
            dirX = isRightSide ? 1 : -1;
            dirY = 0;
            if (isBorderless || shape === 'dual-bar-swiss') ay = boxY + boxH - 4;
            if (!isRightSide && shape === 'floating-halo-pill') ax = boxX - 2;
            if (!isRightSide && shape === 'vertical-stem') ax = boxX + 3;
            if (isRightSide && shape === 'ribbon-tail') ax = boxX + boxW - 10;
            if (isRightSide && shape === 'chevron-step') ax = boxX + boxW - 8;
        }

        // Lider çizgisi geometrisi
        let pathStr = '';
        let pathStr2 = '';
        let sxAngle = ax, syAngle = ay;
        const dashAttr = tpl.leaderStyle === 'dashed-tech' ? ' stroke-dasharray="4 3"' : '';

        if (tpl.leaderStyle === 'straight' || dir === 'left' || dir === 'right' || dir === 'down' || dir === 'up') {
            if (tpl.leaderStyle === 'double' && (isVert || dir === 'left' || dir === 'right')) {
                pathStr = `M ${ax},${ay} L ${tx},${ty}`;
                const off = 3.2;
                pathStr2 = `M ${ax + (isVert ? off : 0)},${ay + (isVert ? 0 : off)} L ${tx + (isVert ? off : 0)},${ty + (isVert ? 0 : off)}`;
            } else {
                pathStr = `M ${ax},${ay} L ${tx},${ty}`;
            }
        } else if (tpl.leaderStyle === 'curve') {
            const c1x = ax + dirX * 22;
            const c1y = ay + dirY * 14;
            pathStr = `M ${ax},${ay} Q ${c1x},${c1y} ${tx},${ty}`;
            sxAngle = c1x; syAngle = c1y;
        } else if (tpl.leaderStyle === 'step-z') {
            const mx = Math.round((ax + tx) / 2);
            pathStr = `M ${ax},${ay} L ${mx},${ay} L ${mx},${ty} L ${tx},${ty}`;
            sxAngle = mx; syAngle = ty;
        } else if (tpl.leaderStyle === 'double') {
            const kx = ax + dirX * 18;
            pathStr = `M ${ax},${ay} L ${kx},${ay} L ${tx},${ty}`;
            pathStr2 = `M ${ax},${ay + 3.4} L ${kx},${ay + 3.4} L ${tx},${ty + 3.4}`;
            sxAngle = kx; syAngle = ay;
        } else {
            const kx = ax + dirX * 18;
            pathStr = `M ${ax},${ay} L ${kx},${ay} L ${tx},${ty}`;
            sxAngle = kx; syAngle = ay;
        }

        // Doğru açılı ok ucu
        const tipPrev = renderTipSvg(tx, ty, sxAngle, syAngle, tpl.tipStyle || 'ring', accent, strokeW);

        // Kart gövde şekli (17 geometri)
        let shapeSvg = '';
        let textLeftX = boxX + 10;
        const ruleY = boxY + boxH - 4;
        if (shape === 'chamfer-tag') {
            shapeSvg = `
                <polygon points="${boxX},${boxY} ${boxX + boxW - 14},${boxY} ${boxX + boxW},${boxY + 14} ${boxX + boxW},${boxY + boxH} ${boxX},${boxY + boxH}" fill="${fillTint}" stroke="${strokeCol}" stroke-width="${strokeW}"/>
                <polyline points="${boxX + boxW - 22},${boxY} ${boxX + boxW - 14},${boxY} ${boxX + boxW},${boxY + 14} ${boxX + boxW},${boxY + 22}" fill="none" stroke="${accent}" stroke-width="${(strokeW + 0.5).toFixed(1)}"/>
                <rect x="${boxX + 3}" y="${boxY + 6}" width="3.2" height="${boxH - 12}" rx="1.5" fill="${accent}"/>
            `;
            textLeftX = boxX + 12;
        } else if (shape === 'ribbon-tail') {
            shapeSvg = `
                <polygon points="${boxX},${boxY} ${boxX + boxW},${boxY} ${boxX + boxW - 11},${boxY + boxH / 2} ${boxX + boxW},${boxY + boxH} ${boxX},${boxY + boxH}" fill="${fillTint}" stroke="${strokeCol}" stroke-width="${strokeW}"/>
                <rect x="${boxX}" y="${boxY}" width="4" height="${boxH}" fill="${accent}"/>
            `;
            textLeftX = boxX + 11;
        } else if (shape === 'chevron-step') {
            shapeSvg = `
                <polygon points="${boxX + 9},${boxY} ${boxX + boxW},${boxY} ${boxX + boxW - 9},${boxY + boxH / 2} ${boxX + boxW},${boxY + boxH} ${boxX + 9},${boxY + boxH} ${boxX},${boxY + boxH / 2}" fill="${fillTint}" stroke="${strokeCol}" stroke-width="${strokeW}"/>
            `;
            textLeftX = boxX + 15;
        } else if (shape === 'corner-notch-ticket') {
            const n = 8;
            shapeSvg = `
                <polygon points="${boxX + n},${boxY} ${boxX + boxW - n},${boxY} ${boxX + boxW},${boxY + n} ${boxX + boxW},${boxY + boxH - n} ${boxX + boxW - n},${boxY + boxH} ${boxX + n},${boxY + boxH} ${boxX},${boxY + boxH - n} ${boxX},${boxY + n}" fill="${fillTint}" stroke="${strokeCol}" stroke-width="${strokeW}"/>
                <rect x="${boxX + 6}" y="${boxY + 5}" width="${boxW - 12}" height="${boxH - 10}" rx="2" fill="none" stroke="${accent}" stroke-opacity="0.4" stroke-dasharray="3 2.5"/>
            `;
            textLeftX = boxX + 12;
        } else if (shape === 'hud-brackets') {
            shapeSvg = `
                <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" fill="${fillTint}"/>
                <polyline points="${boxX},${boxY + 11} ${boxX},${boxY} ${boxX + 13},${boxY}" fill="none" stroke="${accent}" stroke-width="${(strokeW + 0.4).toFixed(1)}"/>
                <polyline points="${boxX + boxW - 13},${boxY} ${boxX + boxW},${boxY} ${boxX + boxW},${boxY + 11}" fill="none" stroke="${accent}" stroke-width="${(strokeW + 0.4).toFixed(1)}"/>
                <polyline points="${boxX},${boxY + boxH - 11} ${boxX},${boxY + boxH} ${boxX + 13},${boxY + boxH}" fill="none" stroke="${accent}" stroke-width="${(strokeW + 0.4).toFixed(1)}"/>
                <polyline points="${boxX + boxW - 13},${boxY + boxH} ${boxX + boxW},${boxY + boxH} ${boxX + boxW},${boxY + boxH - 11}" fill="none" stroke="${accent}" stroke-width="${(strokeW + 0.4).toFixed(1)}"/>
            `;
        } else if (shape === 'cad-caliper') {
            shapeSvg = `
                <rect x="${boxX}" y="${boxY + 3}" width="${boxW}" height="${boxH - 6}" rx="2" fill="${fillTint}" stroke="${strokeCol}" stroke-width="${strokeW}"/>
                <line x1="${boxX}" y1="${boxY - 2}" x2="${boxX}" y2="${boxY + boxH + 2}" stroke="${accent}" stroke-width="${(strokeW + 0.3).toFixed(1)}"/>
                <line x1="${boxX + boxW}" y1="${boxY - 2}" x2="${boxX + boxW}" y2="${boxY + boxH + 2}" stroke="${accent}" stroke-width="${(strokeW + 0.3).toFixed(1)}"/>
            `;
        } else if (shape === 'pill-capsule') {
            shapeSvg = `<rect x="${boxX}" y="${boxY + 1}" width="${boxW}" height="${boxH - 2}" rx="20" fill="${fillTint}" stroke="${strokeCol}" stroke-width="${strokeW}"/>`;
        } else if (shape === 'split-badge') {
            shapeSvg = `
                <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="6" fill="#ffffff" stroke="${strokeCol}" stroke-width="${strokeW}"/>
                <path d="M ${boxX + 6},${boxY} L ${boxX + 34},${boxY} L ${boxX + 34},${boxY + boxH} L ${boxX + 6},${boxY + boxH} Q ${boxX},${boxY + boxH} ${boxX},${boxY + boxH - 6} L ${boxX},${boxY + 6} Q ${boxX},${boxY} ${boxX + 6},${boxY} Z" fill="${accent}"/>
            `;
            textLeftX = boxX + 42;
        } else if (shape === 'floating-tab') {
            const rawTab = tpl.badge || 'BİLGİ';
            const tabText = escapeHtml(_dcoIsEn() ? _dcoT(rawTab) : rawTab);
            shapeSvg = `
                <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="6" fill="#ffffff" stroke="${strokeCol}" stroke-width="${strokeW}"/>
                <rect x="${boxX + 8}" y="${boxY - 9}" width="72" height="12" rx="3" fill="${accent}"/>
                <text x="${boxX + 14}" y="${boxY}" fill="#ffffff" font-family="Inter,Segoe UI,sans-serif" font-size="7" font-weight="800" letter-spacing="0.4">${tabText}</text>
            `;
        } else if (shape === 'floating-halo-pill') {
            shapeSvg = `
                <rect x="${boxX + 10}" y="${boxY + 1}" width="${boxW - 10}" height="${boxH - 2}" rx="9" fill="${fillTint}" stroke="${strokeCol}" stroke-width="${strokeW}"/>
                <circle cx="${boxX + 10}" cy="${boxY + boxH / 2}" r="13" fill="${accent}" stroke="#ffffff" stroke-width="1.8"/>
            `;
            textLeftX = boxX + 30;
        } else if (shape === 'diamond-node') {
            shapeSvg = `
                <rect x="${boxX + 9}" y="${boxY + 1}" width="${boxW - 9}" height="${boxH - 2}" rx="6" fill="#ffffff" stroke="${strokeCol}" stroke-width="${strokeW}"/>
                <polygon points="${boxX + 9},${boxY + boxH / 2 - 8} ${boxX + 17},${boxY + boxH / 2} ${boxX + 9},${boxY + boxH / 2 + 8} ${boxX + 1},${boxY + boxH / 2}" fill="${accent}" stroke="#fff" stroke-width="1.4"/>
            `;
            textLeftX = boxX + 24;
        } else if (shape === 'vertical-stem') {
            shapeSvg = `
                <rect x="${boxX + 4}" y="${boxY + 1}" width="${boxW - 4}" height="${boxH - 2}" rx="4" fill="${fillTint}"/>
                <line x1="${boxX + 3}" y1="${boxY}" x2="${boxX + 3}" y2="${boxY + boxH}" stroke="${accent}" stroke-width="${(strokeW + 1.1).toFixed(1)}" stroke-linecap="round"/>
                <circle cx="${boxX + 3}" cy="${boxY + 3}" r="2.4" fill="${accent}"/>
            `;
            textLeftX = boxX + 12;
        } else if (shape === 'dual-bar-swiss') {
            shapeSvg = `
                <rect x="${boxX}" y="${boxY + 3}" width="${boxW}" height="${boxH - 7}" fill="${fillTint}"/>
                <rect x="${boxX}" y="${boxY}" width="${boxW}" height="3" rx="1" fill="${accent}"/>
                <line x1="${boxX}" y1="${ruleY}" x2="${boxX + boxW}" y2="${ruleY}" stroke="${accent}" stroke-width="${(strokeW + 0.3).toFixed(1)}" stroke-linecap="round"/>
            `;
        } else if (shape === 'gradient-aurora') {
            shapeSvg = `<rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="9" fill="${hexToRgba(accent, 14)}" stroke="${strokeCol}" stroke-width="${strokeW}"/>`;
        } else {
            shapeSvg = `
                <line x1="${boxX}" y1="${ruleY}" x2="${boxX + boxW}" y2="${ruleY}" stroke="${accent}" stroke-width="${(strokeW + 0.3).toFixed(1)}" stroke-linecap="round"/>
                ${tpl.leaderStyle === 'double' ? `<line x1="${boxX}" y1="${ruleY + 3.4}" x2="${boxX + boxW}" y2="${ruleY + 3.4}" stroke="${accent}" stroke-width="1.05" opacity="0.7" stroke-linecap="round"/>` : ''}
            `;
        }

        let iconSvgMarkup = '';
        if (hasIcon && shape !== 'diamond-node') {
            const p = window.MIXKIT_ICON_PATHS[tpl.icon];
            const iy = boxY + Math.round((boxH - 16) / 2);
            if (shape === 'split-badge') {
                iconSvgMarkup = `<g transform="translate(${boxX + 9}, ${iy}) scale(0.68)" style="color:#ffffff" fill="#ffffff">${p}</g>`;
            } else if (shape === 'floating-halo-pill') {
                iconSvgMarkup = `<g transform="translate(${boxX + 2}, ${iy}) scale(0.66)" style="color:#ffffff" fill="#ffffff">${p}</g>`;
            } else if (shape === 'pill-capsule') {
                iconSvgMarkup = `
                    <circle cx="${boxX + 19}" cy="${boxY + boxH / 2}" r="11.5" fill="${accent}"/>
                    <g transform="translate(${boxX + 11}, ${iy}) scale(0.64)" style="color:#ffffff" fill="#ffffff">${p}</g>
                `;
                textLeftX = boxX + 36;
            } else if (!isBorderless) {
                iconSvgMarkup = `
                    <rect x="${textLeftX}" y="${boxY + Math.round((boxH - 20) / 2)}" width="20" height="20" rx="5" fill="${hexToRgba(accent, 15)}"/>
                    <g transform="translate(${textLeftX + 2.5}, ${boxY + Math.round((boxH - 20) / 2) + 2.5}) scale(0.6)" style="color:${accent}" fill="${accent}">${p}</g>
                `;
                textLeftX += 25;
            }
        }

        const titleY = isBorderless ? (boxY + boxH - 18) : (boxY + Math.round(boxH * 0.44));
        const subY = isBorderless ? (boxY + boxH - 7) : (boxY + Math.round(boxH * 0.75));
        const prevTitle = _dcoIsEn() ? _dcoT(tpl.title || '') : (tpl.title || '');
        const prevSub = tpl.subtitle ? (_dcoIsEn() ? _dcoT(tpl.subtitle) : tpl.subtitle) : '';

        return `
            <svg data-dco-preview="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 72" width="260" height="72">
                <path d="${pathStr}" fill="none" stroke="${accent}" stroke-width="${strokeW}"${dashAttr} stroke-linecap="round" stroke-linejoin="round"/>
                ${pathStr2 ? `<path d="${pathStr2}" fill="none" stroke="${accent}" stroke-width="1.05" opacity="0.7" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
                ${tipPrev}
                ${shapeSvg}
                ${iconSvgMarkup}
                <text x="${textLeftX}" y="${titleY}" fill="${inkCol}" font-family="Inter,Segoe UI,sans-serif" font-size="11.5" font-weight="800">${escapeHtml(prevTitle)}</text>
                ${prevSub ? `<text x="${textLeftX}" y="${subY}" fill="${inkCol}" opacity="0.72" font-family="Inter,Segoe UI,sans-serif" font-size="9" font-weight="600">${escapeHtml(prevSub)}</text>` : ''}
            </svg>
        `;
    }

    let _lastDcoSyncedLang = null;
    function syncLanguage(langOverride) {
        const lang = langOverride || ((window.ES_I18N && typeof window.ES_I18N.getLang === 'function') ? window.ES_I18N.getLang() : 'tr');
        if (_lastDcoSyncedLang === lang) return;
        _lastDcoSyncedLang = lang;
        const toEn = (lang === 'en');

        // 1. Update unedited dynamic callouts on canvas
        let updatedAny = false;
        document.querySelectorAll('.callout-wrap.dynamic-callout-wrap').forEach(wrap => {
            const trBadge = wrap.dataset.origTrBadge;
            const trTitle = wrap.dataset.origTrTitle;
            const trSub = wrap.dataset.origTrSub;
            const trName = wrap.dataset.origTrName;
            if (trTitle === undefined && trBadge === undefined && trSub === undefined) return;

            const enBadge = trBadge ? _dcoT(trBadge) : '';
            const enTitle = trTitle ? _dcoT(trTitle) : '';
            const enSub = trSub ? _dcoT(trSub) : '';
            const enName = trName ? _dcoT(trName) : '';

            const curBadge = wrap.dataset.dcoBadge || '';
            const curTitle = wrap.dataset.dcoTitle || '';
            const curSub = wrap.dataset.dcoSubtitle || '';

            const badgeUnedited = (trBadge !== undefined) && (curBadge === trBadge || curBadge === enBadge);
            const titleUnedited = (trTitle !== undefined) && (curTitle === trTitle || curTitle === enTitle);
            const subUnedited = (trSub !== undefined) && (curSub === trSub || curSub === enSub);

            if (badgeUnedited && titleUnedited && subUnedited) {
                wrap.dataset.dcoBadge = toEn ? enBadge : (trBadge || '');
                wrap.dataset.dcoTitle = toEn ? enTitle : (trTitle || '');
                wrap.dataset.dcoSubtitle = toEn ? enSub : (trSub || '');
                if (trName) {
                    const nextName = toEn ? enName : trName;
                    wrap.dataset.name = nextName;
                    wrap.dataset.itemName = nextName;
                }
                wrap.dataset.category = toEn ? _dcoT('Mixkit Sade Callout') : 'Mixkit Sade Callout';
                applyCardVisuals(wrap);
                updatedAny = true;

                const card = wrap.querySelector(':scope > .dco-card');
                const isSel = wrap.classList.contains('el-selected') || window.selectedEl === wrap || window.selectedEl === card || window.selectedCalloutEl === wrap || window.selectedCalloutEl === card;
                if (isSel) {
                    const lt = document.getElementById('coLabelText');
                    if (lt) {
                        lt.value = [wrap.dataset.dcoBadge, wrap.dataset.dcoTitle, wrap.dataset.dcoSubtitle].filter(Boolean).join('\n');
                    }
                }
            }
        });

        // 2. Refresh Mixkit gallery preview SVGs & card titles if section exists
        const mixkitSec = document.getElementById('dynamicMixkitSection');
        if (mixkitSec && Array.isArray(window.MIXKIT_CALLOUT_TEMPLATES)) {
            const tplMap = new Map(window.MIXKIT_CALLOUT_TEMPLATES.map(t => [t.id, t]));
            mixkitSec.querySelectorAll('.callout-svg-btn[data-dco-id]').forEach(cardEl => {
                const tpl = tplMap.get(cardEl.dataset.dcoId);
                if (!tpl) return;
                const prevBox = cardEl.querySelector('.callout-svg-preview');
                const nameBox = cardEl.querySelector('.callout-svg-name');
                if (prevBox) prevBox.innerHTML = renderPreviewCard(tpl);
                if (nameBox) nameBox.textContent = toEn ? _dcoT(tpl.name) : tpl.name;
            });
        }

        if (updatedAny && typeof window.renderLayers === 'function') {
            window.renderLayers();
        }
    }

    if (window.AppBus && typeof window.AppBus.on === 'function') {
        window.AppBus.on('lang:changed', (payload) => syncLanguage(payload && payload.lang));
    }
    window.addEventListener('es:langchange', (ev) => syncLanguage(ev && ev.detail && ev.detail.lang));

    function rehydrateAll() {
        document.querySelectorAll('.callout-wrap.dynamic-callout-wrap, .callout-wrap.dco-upgraded-wrap').forEach(wrap => {
            const handle = wrap.querySelector(':scope > .dco-tip-handle');
            if (handle) bindTipHandle(wrap, handle);
            if (wrap.classList.contains('dynamic-callout-wrap')) {
                const card = wrap.querySelector(':scope > .dco-card');
                bindBoxInteractions(wrap, card);
                applyCardVisuals(wrap);
            } else {
                renderLeader(wrap);
            }
        });
    }

    window.DynamicCallout = {
        renderLeader,
        applyCardVisuals,
        createDynamicCallout,
        scaleTipForResize,
        upgradeSvgCalloutWithMovablePointer,
        renderMixedSvgPreview,
        renderPreviewCard,
        rehydrateAll,
        syncLanguage,
        resetPointerDirection(wrap) {
            if (!wrap) return;
            wrap.dataset.dcoTipX = wrap.dataset.dcoDefaultTipX || '-68';
            wrap.dataset.dcoTipY = wrap.dataset.dcoDefaultTipY || String((wrap.offsetHeight || 58) + 46);
            renderLeader(wrap);
        }
    };
})(window);
