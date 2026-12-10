/**
 * Emlak Stüdyom - 2D Rozet / Callout -> 3D SVG Köprüsü (modules/three-d-badge-bridge.js)
 * Tüm rozet tiplerinin (SVG Callout, Dynamic Callout, Yükseltilmiş Callout,
 * Neon İkon Blokları, Özel Görsel Rozetleri ve 2D Şekiller) 3D Gizmo / 3D Sahneye
 * birebir görünüm, oran, metin ve ok ucu ile aktarılmasını sağlar.
 */
(function (global) {
    'use strict';

    function escapeXml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }

    function hexToRgbaSafe(hex, opacityPct) {
        const op = Math.max(0, Math.min(1, (parseFloat(opacityPct) || 0) / 100));
        if (!hex || typeof hex !== 'string') return `rgba(255,255,255,${op})`;
        let clean = hex.trim().replace('#', '');
        if (clean.length === 3) clean = clean.split('').map(c => c + c).join('');
        if (clean.length !== 6) return hex;
        const r = parseInt(clean.slice(0, 2), 16) || 0;
        const g = parseInt(clean.slice(2, 4), 16) || 0;
        const b = parseInt(clean.slice(4, 6), 16) || 0;
        return `rgba(${r},${g},${b},${op.toFixed(3)})`;
    }

    function parseViewBox(svgEl, fallbackW, fallbackH) {
        if (!svgEl) return { x: 0, y: 0, w: fallbackW || 200, h: fallbackH || 200 };
        const vb = svgEl.getAttribute('viewBox');
        if (vb) {
            const p = vb.trim().split(/[\s,]+/).map(parseFloat);
            if (p.length === 4 && p.every(n => Number.isFinite(n)) && p[2] > 0 && p[3] > 0) {
                return { x: p[0], y: p[1], w: p[2], h: p[3] };
            }
        }
        const w = Math.abs(parseFloat(svgEl.getAttribute('width'))) || fallbackW || 200;
        const h = Math.abs(parseFloat(svgEl.getAttribute('height'))) || fallbackH || 200;
        return { x: 0, y: 0, w: w, h: h };
    }

    function extractDefsAndInner(svgEl) {
        if (!svgEl) return { defs: '', body: '' };
        let defs = '';
        let body = '';
        Array.from(svgEl.childNodes).forEach(ch => {
            if (!ch || ch.nodeType !== 1) return;
            const tag = ch.tagName ? ch.tagName.toLowerCase() : '';
            if (tag === 'defs') defs += ch.innerHTML || '';
            else body += ch.outerHTML || '';
        });
        return { defs, body };
    }

    /**
     * Mixkit / DynamicCallout (.dco-leader-svg) konum ve iç grafiklerini okur.
     */
    function readLeaderBox(root) {
        const leaderSvg = root ? root.querySelector(':scope > .dco-leader-svg') : null;
        if (!leaderSvg) return null;
        if (leaderSvg.style && leaderSvg.style.display === 'none') return null;
        const inner = extractDefsAndInner(leaderSvg);
        if (!inner.body.trim()) return null;

        const left = parseFloat(leaderSvg.style?.left) || 0;
        const top = parseFloat(leaderSvg.style?.top) || 0;
        const w = parseFloat(leaderSvg.style?.width) || parseFloat(leaderSvg.getAttribute('width')) || 0;
        const h = parseFloat(leaderSvg.style?.height) || parseFloat(leaderSvg.getAttribute('height')) || 0;
        if (w <= 0 || h <= 0) return null;

        const vb = parseViewBox(leaderSvg, w, h);
        return { left, top, w, h, vb, defs: inner.defs, body: inner.body };
    }

    /**
     * Mixkit Sade Callout (.dynamic-callout-wrap) kart + süsleme + ikon + metin + ok ucunu
     * tek bir birebir vektör SVG olarak sentezler.
     */
    function buildDynamicCalloutSvg(root) {
        if (!root || !root.classList || !root.classList.contains('dynamic-callout-wrap')) return null;
        const d = root.dataset || {};
        const cardW = Math.max(80, Math.round(root.offsetWidth || parseFloat(root.style.width) || parseFloat(d.origW) || 210));
        const cardH = Math.max(36, Math.round(root.offsetHeight || parseFloat(root.style.height) || parseFloat(d.origH) || 58));

        const shape = d.dcoShape || 'matte';
        const bgColor = d.dcoBgColor || '#ffffff';
        const bgOpacity = d.dcoBgOpacity !== undefined ? parseFloat(d.dcoBgOpacity) : 92;
        const accentColor = d.dcoAccentColor || '#0284c7';
        const textColor = d.dcoTextColor || '#0f172a';
        const borderColor = d.dcoBorderColor || accentColor;
        const borderW = parseFloat(d.dcoBorderWidth ?? 1.4);
        const radius = shape === 'pill-capsule' ? Math.round(cardH / 2) : Math.min(cardH / 2, parseFloat(d.dcoRadius ?? 8));
        const fontSize = Math.max(9, parseFloat(d.dcoFontSize ?? 14));
        const padding = Math.max(6, parseFloat(d.dcoPadding ?? 12));
        const isBottomRule = d.dcoBottomRule === 'true';
        const badgeText = (d.dcoBadge || '').trim();
        const titleText = (d.dcoTitle || '').trim();
        const subText = (d.dcoSubtitle || '').trim();

        const leader = readLeaderBox(root);
        let minX = 0, minY = 0, maxX = cardW, maxY = cardH;
        if (leader) {
            minX = Math.min(minX, leader.left);
            minY = Math.min(minY, leader.top);
            maxX = Math.max(maxX, leader.left + leader.w);
            maxY = Math.max(maxY, leader.top + leader.h);
        }
        const totalW = Math.max(cardW, Math.round(maxX - minX));
        const totalH = Math.max(cardH, Math.round(maxY - minY));

        let defsHtml = '';
        let leaderGroup = '';
        if (leader) {
            if (leader.defs) defsHtml += leader.defs;
            const sx = leader.w / (leader.vb.w || 1);
            const sy = leader.h / (leader.vb.h || 1);
            leaderGroup = `<g transform="translate(${leader.left.toFixed(1)},${leader.top.toFixed(1)}) scale(${sx.toFixed(4)},${sy.toFixed(4)}) translate(${(-leader.vb.x).toFixed(1)},${(-leader.vb.y).toFixed(1)})">${leader.body}</g>`;
        }

        // Kart arka planı veya .dco-ornaments vektörü
        const ornSvg = root.querySelector('.dco-ornaments');
        const ornParts = ornSvg ? extractDefsAndInner(ornSvg) : { defs: '', body: '' };
        let cardBgMarkup = '';
        if (ornParts.body.trim()) {
            if (ornParts.defs) defsHtml += ornParts.defs;
            const ovb = parseViewBox(ornSvg, cardW, cardH);
            const osx = cardW / (ovb.w || 1);
            const osy = cardH / (ovb.h || 1);
            cardBgMarkup = `<g transform="scale(${osx.toFixed(4)},${osy.toFixed(4)}) translate(${(-ovb.x).toFixed(1)},${(-ovb.y).toFixed(1)})">${ornParts.body}</g>`;
        } else {
            const isBorderless = (shape === 'editorial-underline' || shape === 'double-parallel' || shape === 'minimal-dot-line') && bgOpacity === 0;
            if (!isBorderless && bgOpacity > 0) {
                const fillRgba = hexToRgbaSafe(bgColor, bgOpacity);
                const strokeAttr = borderW > 0 ? ` stroke="${escapeXml(borderColor)}" stroke-width="${borderW}"` : '';
                const inset = borderW > 0 ? borderW / 2 : 0;
                cardBgMarkup = `<rect x="${inset}" y="${inset}" width="${Math.max(1, cardW - inset * 2)}" height="${Math.max(1, cardH - inset * 2)}" rx="${Math.max(0, radius)}" ry="${Math.max(0, radius)}" fill="${fillRgba}"${strokeAttr}/>`;
            }
            if (isBottomRule) {
                cardBgMarkup += `<line x1="0" y1="${cardH - 1}" x2="${cardW}" y2="${cardH - 1}" stroke="${escapeXml(accentColor)}" stroke-width="${Math.max(2, borderW)}"/>`;
            }
        }

        // İkon slotu
        let iconMarkup = '';
        let contentStartX = shape === 'diamond-node' ? Math.max(24, padding + 14) : padding;
        const iconSlot = root.querySelector('.dco-icon-slot');
        const iconSvgEl = iconSlot ? iconSlot.querySelector('svg') : null;
        if (iconSvgEl && iconSlot.style.display !== 'none' && d.dcoIcon) {
            const slotSize = Math.round(parseFloat(iconSlot.style.width) || Math.round(30 * Math.max(0.65, fontSize / 14)));
            const slotR = shape === 'split-badge' ? 0 : (shape === 'pill-capsule' || shape === 'floating-halo-pill' ? slotSize / 2 : Math.min(8, Math.round(slotSize * 0.25)));
            const slotY = Math.round((cardH - slotSize) / 2);
            const iconBg = (shape === 'split-badge' || shape === 'floating-halo-pill' || shape === 'pill-capsule')
                ? accentColor
                : hexToRgbaSafe(accentColor, 20);
            const iconVb = parseViewBox(iconSvgEl, 24, 24);
            const innerIconSize = Math.max(12, Math.round(slotSize * 0.54));
            const ix = contentStartX + (slotSize - innerIconSize) / 2;
            const iy = slotY + (slotSize - innerIconSize) / 2;
            const isc = innerIconSize / (iconVb.w || 24);
            const iconInner = extractDefsAndInner(iconSvgEl);
            if (iconInner.defs) defsHtml += iconInner.defs;
            iconMarkup = `<rect x="${contentStartX}" y="${slotY}" width="${slotSize}" height="${slotSize}" rx="${slotR}" fill="${escapeXml(iconBg)}"/>` +
                `<g transform="translate(${ix.toFixed(1)},${iy.toFixed(1)}) scale(${isc.toFixed(4)}) translate(${(-iconVb.x).toFixed(1)},${(-iconVb.y).toFixed(1)})">${iconInner.body}</g>`;
            contentStartX += slotSize + Math.max(8, Math.round(padding * 0.7));
        }

        // Rozet etiketi, ana başlık ve alt metin (satır bazlı özel boyut/kalınlık/renk destekli)
        const lines = [];
        const fScale = Math.max(0.65, fontSize / 14);
        if (badgeText) {
            lines.push({
                text: badgeText,
                size: parseFloat(d.dcoBadgeSize) || Math.max(8, Math.round(9 * fScale)),
                weight: parseInt(d.dcoBadgeWeight || '700', 10) || 700,
                color: d.dcoBadgeColor || accentColor,
                tx: parseFloat(d.dcoBadgeTx) || 0,
                ty: parseFloat(d.dcoBadgeTy) || 0,
                isBadge: true
            });
        }
        if (titleText) {
            lines.push({
                text: titleText,
                size: parseFloat(d.dcoTitleSize) || Math.round(fontSize),
                weight: parseInt(d.dcoTitleWeight || '800', 10) || 800,
                color: d.dcoTitleColor || textColor,
                tx: parseFloat(d.dcoTitleTx) || 0,
                ty: parseFloat(d.dcoTitleTy) || 0
            });
        }
        if (subText) {
            lines.push({
                text: subText,
                size: parseFloat(d.dcoSubSize) || Math.max(9, Math.round(fontSize * 0.76)),
                weight: parseInt(d.dcoSubWeight || '600', 10) || 600,
                color: d.dcoSubColor || textColor,
                tx: parseFloat(d.dcoSubTx) || 0,
                ty: parseFloat(d.dcoSubTy) || 0,
                opacity: d.dcoSubColor ? 1 : 0.78
            });
        }

        let textMarkup = '';
        if (lines.length > 0) {
            const totalTextH = lines.reduce((acc, l) => acc + l.size * 1.28, 0);
            let curY = (cardH - totalTextH) / 2;
            lines.forEach(line => {
                curY += line.size * 0.92;
                const lTx = line.tx || 0;
                const lTy = line.ty || 0;
                if (line.isBadge) {
                    const estW = Math.min(cardW - contentStartX - 10, Math.max(38, line.text.length * line.size * 0.68 + 14));
                    const bh = Math.round(line.size * 1.55);
                    textMarkup += `<rect x="${(contentStartX + lTx).toFixed(1)}" y="${(curY - line.size * 0.9 + lTy).toFixed(1)}" width="${estW.toFixed(0)}" height="${bh}" rx="${Math.round(bh / 2)}" fill="${hexToRgbaSafe(accentColor, 18)}" stroke="${hexToRgbaSafe(accentColor, 42)}" stroke-width="1"/>`;
                    textMarkup += `<text x="${(contentStartX + 7 + lTx).toFixed(1)}" y="${(curY + 1 + lTy).toFixed(1)}" font-family="Inter,sans-serif" font-size="${line.size}" font-weight="${line.weight}" fill="${escapeXml(line.color)}">${escapeXml(line.text)}</text>`;
                } else {
                    const opAttr = (line.opacity && line.opacity < 1) ? ` fill-opacity="${line.opacity}"` : '';
                    textMarkup += `<text x="${(contentStartX + lTx).toFixed(1)}" y="${(curY + lTy).toFixed(1)}" font-family="Inter,sans-serif" font-size="${line.size}" font-weight="${line.weight}" fill="${escapeXml(line.color)}"${opAttr}>${escapeXml(line.text)}</text>`;
                }
                curY += line.size * 0.36;
            });
        }

        const defsTag = defsHtml ? `<defs>${defsHtml}</defs>` : '';
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX.toFixed(1)} ${minY.toFixed(1)} ${totalW} ${totalH}" width="${totalW}" height="${totalH}">${defsTag}${leaderGroup}${cardBgMarkup}${iconMarkup}${textMarkup}</svg>`;
        return {
            svg,
            isMultiColor: true,
            centerShiftNormX: ((minX + totalW / 2) - cardW / 2),
            centerShiftNormY: ((minY + totalH / 2) - cardH / 2),
            boundsW: totalW,
            boundsH: totalH,
            baseCardW: cardW,
            baseCardH: cardH
        };
    }

    /**
     * Yükseltilmiş SVG callout (.dco-upgraded-wrap): ana SVG ile ayrı DOM katmanındaki
     * hareketli ok ucu (.dco-leader-svg) tek bir unified SVG içinde birleştirilir.
     */
    function buildUpgradedCalloutSvg(root, mainSvgNode) {
        if (!root || !mainSvgNode) return null;
        const leader = readLeaderBox(root);
        if (!leader) return null;

        const cardW = Math.max(40, Math.round(root.offsetWidth || parseFloat(root.style.width) || 240));
        const cardH = Math.max(24, Math.round(root.offsetHeight || parseFloat(root.style.height) || 120));
        const mainVb = parseViewBox(mainSvgNode, cardW, cardH);
        const mainParts = extractDefsAndInner(mainSvgNode);

        const minX = Math.min(0, leader.left);
        const minY = Math.min(0, leader.top);
        const maxX = Math.max(cardW, leader.left + leader.w);
        const maxY = Math.max(cardH, leader.top + leader.h);
        const totalW = Math.max(cardW, Math.round(maxX - minX));
        const totalH = Math.max(cardH, Math.round(maxY - minY));

        const lsx = leader.w / (leader.vb.w || 1);
        const lsy = leader.h / (leader.vb.h || 1);
        const leaderGroup = `<g transform="translate(${leader.left.toFixed(1)},${leader.top.toFixed(1)}) scale(${lsx.toFixed(4)},${lsy.toFixed(4)}) translate(${(-leader.vb.x).toFixed(1)},${(-leader.vb.y).toFixed(1)})">${leader.body}</g>`;

        const csx = cardW / (mainVb.w || 1);
        const csy = cardH / (mainVb.h || 1);
        const cardGroup = `<g transform="scale(${csx.toFixed(4)},${csy.toFixed(4)}) translate(${(-mainVb.x).toFixed(1)},${(-mainVb.y).toFixed(1)})">${mainParts.body}</g>`;

        const defs = (leader.defs || mainParts.defs) ? `<defs>${leader.defs}${mainParts.defs}</defs>` : '';
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX.toFixed(1)} ${minY.toFixed(1)} ${totalW} ${totalH}" width="${totalW}" height="${totalH}">${defs}${leaderGroup}${cardGroup}</svg>`;
        return {
            svg,
            centerShiftNormX: ((minX + totalW / 2) - cardW / 2),
            centerShiftNormY: ((minY + totalH / 2) - cardH / 2),
            boundsW: totalW,
            boundsH: totalH,
            baseCardW: cardW,
            baseCardH: cardH
        };
    }

    /**
     * Numaralar & Neon İkonlar (.co-neon-block): İkon + alt yazı + opsiyonel zemin
     * bilgisini tek bir keskin SVG'ye çevirir.
     */
    function buildNeonBadgeCompositeSvg(el, neonSvg, iconColor, textColor) {
        if (!el || !neonSvg) return null;
        const d = el.dataset || {};
        const boxW = Math.max(120, Math.round(el.offsetWidth || parseFloat(el.style?.width) || parseFloat(d.coBoxSize) || 180));
        const boxH = Math.max(120, Math.round(el.offsetHeight || parseFloat(el.style?.height) || parseFloat(d.coBoxSize) || 180));
        const bgOpacity = parseFloat(d.coBgOpacity || '0') || 0;
        const bgCol = d.coBgColor || '#0d1b2e';
        const radius = Math.min(boxW / 2, parseFloat(d.coRadius || '14') || 14);
        const iconSize = Math.max(28, Math.min(boxW * 0.55, parseFloat(d.coIconSize || '48') || 48));
        const textSize = Math.max(11, Math.min(36, parseFloat(d.coTextSize || '14') || 14));
        const labelStr = (d.coLabel || '').trim();
        const lines = labelStr ? labelStr.split(/\r?\n/).map(s => s.trim()).filter(Boolean) : [];

        const doc = new DOMParser().parseFromString(
            neonSvg.includes('xmlns=') ? neonSvg : neonSvg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'),
            'image/svg+xml'
        );
        const iconSvgEl = doc.querySelector('svg');
        if (!iconSvgEl) return null;
        const ivb = parseViewBox(iconSvgEl, 24, 24);
        const iparts = extractDefsAndInner(iconSvgEl);

        let lineStyles = [];
        try {
            if (d.coLineStylesJson) lineStyles = JSON.parse(d.coLineStylesJson) || [];
        } catch (e) {}

        const lineSizes = lines.map((_, idx) => parseFloat(lineStyles[idx]?.size) || textSize);
        const totalTextH = lineSizes.reduce((acc, sz) => acc + sz * 1.35, 0);
        const gap = lines.length > 0 ? 12 : 0;
        const totalBlockH = iconSize + gap + totalTextH;
        const iconTop = Math.max(10, (boxH - totalBlockH) / 2);
        const iconLeft = (boxW - iconSize) / 2;
        const isc = iconSize / (ivb.w || 24);

        let bgMarkup = '';
        if (bgOpacity > 0) {
            bgMarkup = `<rect x="2" y="2" width="${boxW - 4}" height="${boxH - 4}" rx="${radius}" fill="${hexToRgbaSafe(bgCol, bgOpacity)}" stroke="${escapeXml(iconColor || '#93c5fd')}" stroke-width="2" stroke-opacity="0.45"/>`;
        }

        const iconGroup = `<g transform="translate(${iconLeft.toFixed(1)},${iconTop.toFixed(1)}) scale(${isc.toFixed(4)}) translate(${(-ivb.x).toFixed(1)},${(-ivb.y).toFixed(1)})" stroke="${escapeXml(iconColor || '#93c5fd')}" stroke-width="2.2" fill="none">${iparts.body}</g>`;

        let textMarkup = '';
        if (lines.length > 0) {
            let ty = iconTop + iconSize + gap;
            lines.forEach((line, idx) => {
                const st = lineStyles[idx] || {};
                const lSize = lineSizes[idx];
                const lWeight = parseInt(st.weight || '800', 10) || 800;
                const lColor = st.color || textColor || '#ffffff';
                const lTx = parseFloat(st.tx) || 0;
                const lTy = parseFloat(st.ty) || 0;
                ty += lSize * 0.85;
                textMarkup += `<text x="${((boxW / 2) + lTx).toFixed(1)}" y="${(ty + lTy).toFixed(1)}" text-anchor="middle" font-family="Montserrat,Inter,sans-serif" font-size="${lSize}" font-weight="${lWeight}" letter-spacing="1" fill="${escapeXml(lColor)}">${escapeXml(line)}</text>`;
                ty += lSize * 0.50;
            });
        }

        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${boxW} ${boxH}" width="${boxW}" height="${boxH}">${bgMarkup}${iconGroup}${textMarkup}</svg>`;
        return { svg, bgTransparent: bgOpacity <= 0, isMultiColor: true };
    }

    /**
     * Özel Görsel Rozetleri (.custom-graphic-badge) ve <img> tabanlı rozetleri
     * güvenli SVG vektör/raster zarfına dönüştürür.
     */
    function buildImageBadgeSvg(el, root) {
        const host = el || root;
        if (!host) return null;
        const img = (host.tagName === 'IMG' ? host : null) || host.querySelector('img.custom-badge-img, img');
        const src = (img && (img.getAttribute('src') || img.src)) || host.dataset?.badgeDataUrl || root?.dataset?.badgeDataUrl || '';
        if (!src) return null;

        // Data URI SVG ise doğrudan içindeki vektör XML'ini çıkar
        if (/^data:image\/svg\+xml/i.test(src)) {
            try {
                const commaIdx = src.indexOf(',');
                if (commaIdx !== -1) {
                    const header = src.slice(0, commaIdx).toLowerCase();
                    const payload = src.slice(commaIdx + 1);
                    const decoded = header.includes(';base64')
                        ? (typeof atob === 'function' ? atob(payload) : '')
                        : decodeURIComponent(payload);
                    if (decoded && decoded.includes('<svg')) {
                        return { svg: decoded, isMultiColor: true, bgTransparent: true };
                    }
                }
            } catch (e) {}
        }

        let safeHref = src;
        if (!/^data:/i.test(safeHref) && img && img.complete && (img.naturalWidth || img.width) > 0) {
            try {
                const c = document.createElement('canvas');
                c.width = img.naturalWidth || img.width;
                c.height = img.naturalHeight || img.height;
                const ctx = c.getContext('2d');
                if (ctx) {
                    ctx.drawImage(img, 0, 0, c.width, c.height);
                    safeHref = c.toDataURL('image/png');
                }
            } catch (e) {}
        }

        const natW = Math.max(32, parseInt(host.dataset?.naturalW || root?.dataset?.naturalW || (img && (img.naturalWidth || img.width)) || host.offsetWidth || 200, 10) || 200);
        const natH = Math.max(32, parseInt(host.dataset?.naturalH || root?.dataset?.naturalH || (img && (img.naturalHeight || img.height)) || host.offsetHeight || 200, 10) || 200);
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${natW} ${natH}" width="${natW}" height="${natH}"><image href="${escapeXml(safeHref)}" x="0" y="0" width="${natW}" height="${natH}" preserveAspectRatio="none"/></svg>`;
        return { svg, isMultiColor: true, bgTransparent: true };
    }

    /**
     * 2D Şekillerde CSS değişkenlerini temiz şekilde çözer ve yinelenen attribute bırakmaz.
     */
    function sanitizeShapeSvg(innerSvg, w, h, sBg, sBorder, sBw) {
        if (!innerSvg) return '';
        let sHtml = innerSvg.outerHTML || '';
        sHtml = sHtml.replace(/var\(--shape-bg\)/g, sBg);
        sHtml = sHtml.replace(/var\(--shape-border\)/g, sBorder);
        sHtml = sHtml.replace(/var\(--shape-border-width\)/g, sBw + 'px');
        sHtml = sHtml.replace(/style="[^"]*"/g, '');
        if (!sHtml.includes('xmlns=')) {
            sHtml = sHtml.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
        }
        sHtml = sHtml.replace(/<svg\b([^>]*)>/i, (m, attrs) => {
            let cleaned = attrs
                .replace(/\s+(fill|stroke|stroke-width|width|height)="[^"]*"/gi, '');
            return `<svg${cleaned} width="${w}" height="${h}" fill="${escapeXml(sBg)}" stroke="${escapeXml(sBorder)}" stroke-width="${sBw}">`;
        });
        sHtml = sHtml.replace(/<(polygon|path|circle|rect|ellipse)\b([^>]*?)(\/?>)/gi, (m, tag, attrs, end) => {
            let a = attrs;
            if (!/\bfill=["']/.test(a)) a += ` fill="${escapeXml(sBg)}"`;
            if (sBw > 0 && !/\bstroke=["']/.test(a)) a += ` stroke="${escapeXml(sBorder)}" stroke-width="${sBw}"`;
            return `<${tag}${a}${end}`;
        });
        return sHtml;
    }

    global.ThreeDBadgeBridge = {
        buildDynamicCalloutSvg,
        buildUpgradedCalloutSvg,
        buildNeonBadgeCompositeSvg,
        buildImageBadgeSvg,
        sanitizeShapeSvg
    };
})(typeof window !== 'undefined' ? window : this);
