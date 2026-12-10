/**
 * ============================================================================
 * EMLAK STÜDYOM - DIŞA AKTARIM GÖRSEL UYUMLULUK YARDIMCISI (DALGA 2)
 * modules/export-visual-compat.js
 * ============================================================================
 * html2canvas 1.4.1'in desteklemediği modern CSS efektlerini dışa aktarım
 * klonu (clonedDoc) üzerinde piksel kaybı olmadan desteklenen SVG/Canvas
 * karşılıklarına dönüştürür. Canlı editör DOM'unu asla değiştirmez.
 */
(function(window) {
    'use strict';

    function parsePolygonPoints(clipStr, w, h) {
        if (!clipStr) return null;
        const m = clipStr.match(/polygon\(\s*([^)]+)\)/i);
        if (!m) return null;
        const pts = m[1].split(',').map(pair => {
            const tokens = pair.trim().split(/\s+/);
            if (tokens.length < 2) return null;
            const toPx = (tok, dim) => {
                if (tok.endsWith('%')) return (parseFloat(tok) / 100) * dim;
                if (tok.endsWith('px')) return parseFloat(tok);
                const n = parseFloat(tok);
                return isFinite(n) ? n : 0;
            };
            return { x: toPx(tokens[0], w), y: toPx(tokens[1], h) };
        }).filter(Boolean);
        return pts.length >= 3 ? pts : null;
    }

    function getNumericDimension(node, origNode, prop, fallback) {
        const tryParse = (el) => {
            if (!el) return 0;
            const inlineVal = el.style && el.style[prop] ? el.style[prop] : '';
            if (inlineVal && inlineVal.endsWith('px')) {
                const v = parseFloat(inlineVal);
                if (v > 0) return v;
            }
            const off = prop === 'width' ? el.offsetWidth : el.offsetHeight;
            if (off > 0) return off;
            try {
                const view = el.ownerDocument && el.ownerDocument.defaultView;
                if (view && typeof view.getComputedStyle === 'function') {
                    const csVal = view.getComputedStyle(el)[prop];
                    if (csVal && csVal.endsWith('px')) {
                        const cv = parseFloat(csVal);
                        if (cv > 0) return cv;
                    }
                }
            } catch (_) {}
            return 0;
        };
        return tryParse(origNode) || tryParse(node) || fallback;
    }

    function extractLinearGradientContent(bgStr) {
        const idx = bgStr.toLowerCase().indexOf('linear-gradient(');
        if (idx === -1) return null;
        let start = idx + 'linear-gradient('.length;
        let depth = 1;
        let i = start;
        while (i < bgStr.length && depth > 0) {
            if (bgStr[i] === '(') depth++;
            else if (bgStr[i] === ')') depth--;
            i++;
        }
        return depth === 0 ? bgStr.slice(start, i - 1) : null;
    }

    function parseLinearGradientForSvg(bgStr, doc, uid) {
        const inner = extractLinearGradientContent(bgStr);
        if (!inner) return null;
        const parts = inner.split(/,(?![^(]*\))/).map(s => s.trim());
        let x1 = '0%', y1 = '0%', x2 = '100%', y2 = '100%';
        let stopStartIdx = 0;
        if (parts[0] && (/deg$/i.test(parts[0]) || /^to\s+/i.test(parts[0]))) {
            stopStartIdx = 1;
            const dir = parts[0].toLowerCase();
            if (dir.includes('90deg') || dir === 'to right') { x1 = '0%'; y1 = '0%'; x2 = '100%'; y2 = '0%'; }
            else if (dir.includes('180deg') || dir === 'to bottom') { x1 = '0%'; y1 = '0%'; x2 = '0%'; y2 = '100%'; }
            else if (dir.includes('135deg')) { x1 = '0%'; y1 = '0%'; x2 = '100%'; y2 = '100%'; }
        }
        const stops = parts.slice(stopStartIdx).map((st, idx, arr) => {
            const sm = st.match(/^(.*?)(?:\s+([\d.]+%))?$/);
            const color = sm ? sm[1].trim() : st;
            const offset = (sm && sm[2]) ? sm[2] : (arr.length > 1 ? Math.round((idx / (arr.length - 1)) * 100) + '%' : '0%');
            return `<stop offset="${offset}" stop-color="${color}"/>`;
        }).join('');
        return {
            id: uid,
            defsMarkup: `<defs><linearGradient id="${uid}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops}</linearGradient></defs>`
        };
    }

    function resolveMaskCompositeFrames(clonedDoc, origDoc) {
        if (!clonedDoc) return;
        const goldFrames = clonedDoc.querySelectorAll('.cvr-c5 .gold-frame');
        goldFrames.forEach((node, idx) => {
            const origNode = (origDoc && origDoc.querySelectorAll('.cvr-c5 .gold-frame')[idx]) || null;
            const w = getNumericDimension(node, origNode, 'width', 1810);
            const h = getNumericDimension(node, origNode, 'height', 970);
            const gradId = 'evcGoldFrame_' + idx + '_' + Math.random().toString(36).slice(2, 6);
            node.style.setProperty('-webkit-mask', 'none', 'important');
            node.style.setProperty('mask', 'none', 'important');
            node.style.setProperty('-webkit-mask-composite', 'source-over', 'important');
            node.style.setProperty('mask-composite', 'add', 'important');
            node.style.setProperty('background', 'transparent', 'important');
            node.style.setProperty('border', 'none', 'important');
            node.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="display:block;overflow:visible;">` +
                `<defs><linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f59e0b"/><stop offset="35%" stop-color="#fbbf24"/><stop offset="70%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#d97706"/></linearGradient></defs>` +
                `<rect x="2.5" y="2.5" width="${Math.max(10, w - 5)}" height="${Math.max(10, h - 5)}" rx="24" ry="24" fill="none" stroke="url(#${gradId})" stroke-width="5"/></svg>`;
        });
    }

    function resolveMixBlendBorders(clonedDoc) {
        if (!clonedDoc) return;
        clonedDoc.querySelectorAll('.glowing-neon-border, [style*="mix-blend-mode"]').forEach(node => {
            if (node.style) {
                const mix = node.style.mixBlendMode || '';
                if (node.classList.contains('glowing-neon-border') || (mix && mix !== 'normal')) {
                    node.style.setProperty('mix-blend-mode', 'normal', 'important');
                    if (node.classList.contains('glowing-neon-border')) {
                        node.style.setProperty('background', 'transparent', 'important');
                    }
                }
            }
        });
    }

    function resolvePolygonClipPaths(clonedDoc, origDoc) {
        if (!clonedDoc) return;
        const container = clonedDoc.getElementById('canvas-container');
        if (!container) return;
        const origContainer = origDoc ? origDoc.getElementById('canvas-container') : null;
        const cW = getNumericDimension(container, origContainer, 'width', 1920);
        const cH = getNumericDimension(container, origContainer, 'height', 1080);

        const view = clonedDoc.defaultView;
        const all = Array.from(container.querySelectorAll('*'));
        all.forEach((node, idx) => {
            if (!node || !node.style || node.closest('.tb-image-frame')) return;
            let clipStr = node.style.clipPath || node.style.webkitClipPath || '';
            if ((!clipStr || clipStr === 'none') && view && typeof view.getComputedStyle === 'function') {
                try {
                    const cs = view.getComputedStyle(node);
                    clipStr = (cs && (cs.clipPath || cs.webkitClipPath)) || '';
                } catch (e) {}
            }
            if (!clipStr || !clipStr.toLowerCase().includes('polygon(')) return;

            const w = getNumericDimension(node, null, 'width', cW);
            const h = getNumericDimension(node, null, 'height', cH);
            const pts = parsePolygonPoints(clipStr, w, h);
            if (!pts) return;

            // 1) Foto paneli ise fiziksel canvas'a 2D clip uygula
            if (node.classList && node.classList.contains('photo-panel')) {
                const rCvs = node.querySelector('.photo-render-canvas');
                if (rCvs && rCvs.width > 0 && rCvs.height > 0 && typeof rCvs.getContext === 'function') {
                    try {
                        const tmp = clonedDoc.createElement('canvas');
                        tmp.width = rCvs.width;
                        tmp.height = rCvs.height;
                        const tCtx = tmp.getContext('2d');
                        if (tCtx) {
                            const sx = tmp.width / Math.max(1, w);
                            const sy = tmp.height / Math.max(1, h);
                            tCtx.save();
                            tCtx.beginPath();
                            pts.forEach((pt, i) => {
                                if (i === 0) tCtx.moveTo(pt.x * sx, pt.y * sy);
                                else tCtx.lineTo(pt.x * sx, pt.y * sy);
                            });
                            tCtx.closePath();
                            tCtx.clip();
                            tCtx.drawImage(rCvs, 0, 0);
                            tCtx.restore();
                            const rCtx = rCvs.getContext('2d');
                            if (rCtx) {
                                rCtx.clearRect(0, 0, rCvs.width, rCvs.height);
                                rCtx.drawImage(tmp, 0, 0);
                            }
                        }
                    } catch (clipErr) {}
                }
                node.style.setProperty('clip-path', 'none', 'important');
                node.style.setProperty('-webkit-clip-path', 'none', 'important');
                return;
            }

            // 2) Metinsiz dekoratif arka plan / üçgen / köşe paneli -> SVG <polygon> dönüştür
            const hasChildText = (node.textContent || '').trim() !== '';
            const hasBgMedia = Array.from(node.querySelectorAll('*')).some(ch => {
                const bgi = (ch.style && ch.style.backgroundImage) || '';
                return bgi && bgi !== 'none' && bgi.includes('url(');
            });
            const hasMedia = !!node.querySelector('img, canvas, svg, .kolaj-inner-zoom, .photo-render-canvas') ||
                             (node.classList && node.classList.contains('kolaj-foto')) ||
                             hasBgMedia;
            if (!hasChildText && !hasMedia) {
                let bg = node.style.background || node.style.backgroundImage || node.style.backgroundColor || '';
                if (!bg && view && typeof view.getComputedStyle === 'function') {
                    try {
                        const cs = view.getComputedStyle(node);
                        bg = (cs.backgroundImage && cs.backgroundImage !== 'none') ? cs.backgroundImage : (cs.backgroundColor || '');
                    } catch (e) {}
                }
                if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') {
                    const gradUid = 'evcPolyG_' + idx + '_' + Math.random().toString(36).slice(2, 6);
                    const grad = bg.includes('linear-gradient') ? parseLinearGradientForSvg(bg, clonedDoc, gradUid) : null;
                    const fillVal = grad ? `url(#${grad.id})` : bg;
                    const ptStr = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
                    node.style.setProperty('background', 'transparent', 'important');
                    node.style.setProperty('background-image', 'none', 'important');
                    node.style.setProperty('clip-path', 'none', 'important');
                    node.style.setProperty('-webkit-clip-path', 'none', 'important');
                    node.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="display:block;pointer-events:none;">` +
                        `${grad ? grad.defsMarkup : ''}<polygon points="${ptStr}" fill="${fillVal}"/></svg>`;
                }
            }
        });
    }

    function parseDropShadowsToTextShadow(filterStr) {
        if (!filterStr || !filterStr.includes('drop-shadow')) return '';
        const shadows = [];
        const re = /drop-shadow\(\s*([^)]+\([^)]*\)[^)]*|[^)]+)\)/gi;
        let m;
        while ((m = re.exec(filterStr)) !== null) {
            const raw = m[1].trim();
            const colorMatch = raw.match(/(rgba?\([^)]+\)|#[0-9a-fA-F]{3,8}|\b[a-z]+\b)$/i);
            const parts = raw.replace(colorMatch ? colorMatch[0] : '', '').trim().split(/\s+/);
            const ox = parts[0] || '0px';
            const oy = parts[1] || '0px';
            const blur = parts[2] || '6px';
            const col = colorMatch ? colorMatch[0] : 'rgba(0,0,0,0.5)';
            shadows.push(`${ox} ${oy} ${blur} ${col}`);
        }
        return shadows.join(', ');
    }

    function resolveDropShadowFilters(clonedDoc, origDoc) {
        if (!clonedDoc) return;
        const container = clonedDoc.getElementById('canvas-container');
        if (!container) return;
        const view = clonedDoc.defaultView;

        container.querySelectorAll('*').forEach(node => {
            if (!node || !node.style || node.closest('svg')) return;
            let f = node.style.filter || '';
            if ((!f || f === 'none') && view && typeof view.getComputedStyle === 'function') {
                try {
                    const cs = view.getComputedStyle(node);
                    if (cs && cs.filter && cs.filter !== 'none') f = cs.filter;
                } catch (e) {}
            }
            if (!f || !f.includes('drop-shadow(')) return;

            const tag = node.tagName ? node.tagName.toLowerCase() : '';
            const isTextOrIconGlyph = tag === 'i' ||
                node.classList.contains('typo-hollow-white') ||
                node.classList.contains('typo-hollow-gold') ||
                node.classList.contains('added-icon') ||
                node.classList.contains('co-neon-block') ||
                node.classList.contains('royal-crown');

            if (isTextOrIconGlyph && !node.querySelector('svg, img')) {
                const ts = parseDropShadowsToTextShadow(f);
                if (ts) {
                    const existingTs = node.style.textShadow && node.style.textShadow !== 'none' ? node.style.textShadow + ', ' : '';
                    node.style.textShadow = existingTs + ts;
                }
                node.style.filter = f.replace(/drop-shadow\(\s*(?:rgba?\([^)]*\)|[^)])+\)/gi, '').trim() || 'none';
            } else if (tag === 'img' && node.classList.contains('custom-badge-img')) {
                // Özel grafik rozet görselindeki drop-shadow/neon efektini 2D canvas gölgeyle koru
                try {
                    const origImg = origDoc && node.src ? Array.from(origDoc.querySelectorAll('img.custom-badge-img')).find(im => im.src === node.src) : null;
                    const srcImg = origImg || node;
                    const nw = srcImg.naturalWidth || srcImg.width || node.width || 0;
                    const nh = srcImg.naturalHeight || srcImg.height || node.height || 0;
                    if (nw > 0 && nh > 0) {
                        const pad = 48;
                        const cvs = clonedDoc.createElement('canvas');
                        cvs.width = nw + pad * 2;
                        cvs.height = nh + pad * 2;
                        const ctx = cvs.getContext('2d');
                        if (ctx) {
                            const dsParts = [];
                            const re = /drop-shadow\(\s*([^)]+\([^)]*\)[^)]*|[^)]+)\)/gi;
                            let m;
                            while ((m = re.exec(f)) !== null) dsParts.push(m[1].trim());
                            dsParts.forEach(part => {
                                const cm = part.match(/(rgba?\([^)]+\)|#[0-9a-fA-F]{3,8})/i);
                                const nums = part.replace(cm ? cm[0] : '', '').trim().split(/\s+/);
                                ctx.save();
                                ctx.shadowOffsetX = parseFloat(nums[0]) || 0;
                                ctx.shadowOffsetY = parseFloat(nums[1]) || 0;
                                ctx.shadowBlur = parseFloat(nums[2]) || 8;
                                ctx.shadowColor = cm ? cm[0] : 'rgba(0,0,0,0.65)';
                                ctx.drawImage(srcImg, pad, pad, nw, nh);
                                ctx.restore();
                            });
                            ctx.drawImage(srcImg, pad, pad, nw, nh);
                            node.src = cvs.toDataURL('image/png');
                            node.style.filter = 'none';
                            node.style.margin = `-${pad}px`;
                            node.style.width = `calc(100% + ${pad * 2}px)`;
                            node.style.height = `calc(100% + ${pad * 2}px)`;
                        }
                    }
                } catch (imgErr) {}
            }
        });
    }

    window.ExportVisualCompat = {
        parsePolygonPoints,
        resolveMaskCompositeFrames,
        resolveMixBlendBorders,
        resolvePolygonClipPaths,
        resolveDropShadowFilters,
        applyAll: function(clonedDoc, origDoc) {
            try { resolveMaskCompositeFrames(clonedDoc, origDoc); } catch (e) {}
            try { resolveMixBlendBorders(clonedDoc); } catch (e) {}
            try { resolvePolygonClipPaths(clonedDoc, origDoc); } catch (e) {}
            try { resolveDropShadowFilters(clonedDoc, origDoc); } catch (e) {}
        }
    };
})(window);
