/**
 * modules/draw-arrows.js
 * 20 Profesyonel Ok Ucu Stili Tanımları, Canvas/SVG Çizim Motoru ve Ok Seçici Popover.
 * modules/draw.js içinden modüler olarak ayrıştırılmıştır (Paket 3C).
 */

// ==================== 🏹 20 PROFESYONEL OK STİLİ TANIMI ====================
window.ARROW_STYLES = [
    { id: 1, name: 'Klasik Keskin Ok', desc: 'Modern keskin üçgen ok ucu (Varsayılan)', iconSvg: '<path d="M4 12 L14 12 M11 7 L19 12 L11 17 Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>' },
    { id: 2, name: 'Stealth / Çentikli Kanat', desc: 'Aerodinamik içe kıvrık modern askeri ok', iconSvg: '<path d="M4 12 L13 12 M10 7 L19 12 L10 17 L13 12 Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>' },
    { id: 3, name: 'Zarif Açık V', desc: 'İçi boş, minimalist ve ince çift kanatlı çizgi', iconSvg: '<path d="M4 12 L18 12 M12 6 L19 12 L12 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
    { id: 4, name: 'Kalın Dolu Chevron', desc: 'Geniş açılı ve dolgulu modern yönlendirici', iconSvg: '<path d="M4 12 L12 12 M11 6 L18 12 L11 18 L8 18 L14 12 L8 6 Z" fill="currentColor"/>' },
    { id: 5, name: 'Dolu Elmas (Baklava)', desc: 'Lüks odaklama ve mülk işaretleme baklavası', iconSvg: '<path d="M4 12 L12 12 M12 12 L15 7 L19 12 L15 17 Z" fill="currentColor" stroke="currentColor" stroke-width="1"/>' },
    { id: 6, name: 'İçi Boş Elmas', desc: 'Zarif ve şeffaf merkezli elmas gösterge', iconSvg: '<path d="M4 12 L11 12 M11 12 L15 7 L19 12 L15 17 Z" fill="none" stroke="currentColor" stroke-width="1.8"/>' },
    { id: 7, name: 'Dairesel Dolu Nokta', desc: 'Yuvarlak dolu nokta ile kesin konum belirtici', iconSvg: '<path d="M4 12 L13 12" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="12" r="3.5" fill="currentColor"/>' },
    { id: 8, name: 'Hedef / Halka', desc: 'İçi boş halka odaklama göstergesi', iconSvg: '<path d="M4 12 L13 12" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="12" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/>' },
    { id: 9, name: 'Kare / Teknik Blok', desc: 'Plan ve mimari ölçü için dolu kare blok', iconSvg: '<path d="M4 12 L13 12" stroke="currentColor" stroke-width="2"/><rect x="13" y="8.5" width="6.5" height="7" fill="currentColor"/>' },
    { id: 10, name: 'İçi Boş Kare', desc: 'Teknik mimari çerçeve blok', iconSvg: '<path d="M4 12 L13 12" stroke="currentColor" stroke-width="2"/><rect x="13" y="8.5" width="6.5" height="7" fill="none" stroke="currentColor" stroke-width="1.8"/>' },
    { id: 11, name: 'T-Çizgi / Stoper', desc: 'Mimari sınır, limit ve cephe çizgisi', iconSvg: '<path d="M4 12 L17 12 M17 6 L17 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
    { id: 12, name: '45° Çapraz Kesit', desc: 'AutoCAD / Mimari ölçülendirme çentiği', iconSvg: '<path d="M4 12 L16 12 M12 17 L18 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
    { id: 13, name: 'Çift Katman Ok', desc: 'Arka arkaya çift kademeli vurgulayıcı ok', iconSvg: '<path d="M3 12 L12 12 M8 7 L14 12 L8 17 Z M13 7 L19 12 L13 17 Z" fill="currentColor"/>' },
    { id: 14, name: 'Üç Katman Akış', desc: 'Yön ve akış belirten 3 kademeli ok', iconSvg: '<path d="M6 7 L11 12 L6 17 M10 7 L15 12 L10 17 M14 7 L19 12 L14 17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' },
    { id: 15, name: 'Kavisli Bıçak', desc: 'Dışa bombeli kavisli dinamik uç', iconSvg: '<path d="M4 12 L13 12 M11 7 Q16 10 19 12 Q16 14 11 17 Q13 12 11 7 Z" fill="currentColor"/>' },
    { id: 16, name: 'Yumuşak Yuvarlak Üçgen', desc: 'Köşeleri yuvarlatılmış estetik üçgen uç', iconSvg: '<path d="M4 12 L13 12 M11 7 L18 12 L11 17 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' },
    { id: 17, name: 'İğne Roket Dart', desc: 'Uzun ve çok keskin fırlatma oku', iconSvg: '<path d="M4 12 L11 12 M8 9 L20 12 L8 15 L10 12 Z" fill="currentColor"/>' },
    { id: 18, name: 'Harita Pini (Nokta-Ok)', desc: 'Başlangıçta nokta, bitişte keskin ok ucu', iconSvg: '<circle cx="5" cy="12" r="2.5" fill="currentColor"/><path d="M7 12 L14 12 M11 7 L19 12 L11 17 Z" fill="currentColor" stroke="currentColor" stroke-width="1.2"/>' },
    { id: 19, name: 'Çift Yönlü Mimari Ok', desc: 'İki ucunda da keskin üçgen olan ölçü oku', iconSvg: '<path d="M8 12 L16 12 M9 7 L4 12 L9 17 Z M15 7 L20 12 L15 17 Z" fill="currentColor"/>' },
    { id: 20, name: 'T-Bar ve Ok Kombosu', desc: 'Başlangıçta T stoper, bitişte keskin ok', iconSvg: '<path d="M5 6 L5 18 M5 12 L14 12 M11 7 L19 12 L11 17 Z" fill="currentColor" stroke="currentColor" stroke-width="1.5"/>' }
];

window.currentSelectedArrowStyle = 1;

function arrowHead(ctx, x1, y1, x2, y2, w, color, op, style, dir = 'outward') {
    const a = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.setLineDash([]);
    ctx.globalAlpha = op || 1;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = w;

    function drawHeadAt(tipX, tipY, angle, isStart = false) {
        ctx.beginPath();
        const s = parseInt(style, 10) || 1;
        const baseH = Math.max(w * 4.5, 14);
        const baseW = Math.max(w * 2.2, 7);

        switch (s) {
            case 1: {
                const h = baseH;
                ctx.moveTo(tipX, tipY);
                ctx.lineTo(tipX - h * Math.cos(angle - 0.42), tipY - h * Math.sin(angle - 0.42));
                ctx.lineTo(tipX - h * Math.cos(angle + 0.42), tipY - h * Math.sin(angle + 0.42));
                ctx.closePath();
                ctx.fill();
                break;
            }
            case 2: {
                const h = baseH * 1.1;
                ctx.moveTo(tipX, tipY);
                ctx.lineTo(tipX - h * Math.cos(angle - 0.45), tipY - h * Math.sin(angle - 0.45));
                ctx.lineTo(tipX - (h * 0.5) * Math.cos(angle), tipY - (h * 0.5) * Math.sin(angle));
                ctx.lineTo(tipX - h * Math.cos(angle + 0.45), tipY - h * Math.sin(angle + 0.45));
                ctx.closePath();
                ctx.fill();
                break;
            }
            case 3: {
                const h = baseH * 1.1;
                ctx.lineWidth = Math.max(w * 1.1, 2.5);
                ctx.moveTo(tipX - h * Math.cos(angle - 0.5), tipY - h * Math.sin(angle - 0.5));
                ctx.lineTo(tipX, tipY);
                ctx.lineTo(tipX - h * Math.cos(angle + 0.5), tipY - h * Math.sin(angle + 0.5));
                ctx.stroke();
                break;
            }
            case 4: {
                const h = baseH;
                const thick = Math.max(w * 1.5, 5);
                ctx.moveTo(tipX, tipY);
                ctx.lineTo(tipX - h * Math.cos(angle - 0.5), tipY - h * Math.sin(angle - 0.5));
                ctx.lineTo(tipX - (h - thick) * Math.cos(angle - 0.5) - thick * Math.cos(angle), tipY - (h - thick) * Math.sin(angle - 0.5) - thick * Math.sin(angle));
                ctx.lineTo(tipX - thick * 1.2 * Math.cos(angle), tipY - thick * 1.2 * Math.sin(angle));
                ctx.lineTo(tipX - (h - thick) * Math.cos(angle + 0.5) - thick * Math.cos(angle), tipY - (h - thick) * Math.sin(angle + 0.5) - thick * Math.sin(angle));
                ctx.lineTo(tipX - h * Math.cos(angle + 0.5), tipY - h * Math.sin(angle + 0.5));
                ctx.closePath();
                ctx.fill();
                break;
            }
            case 5: {
                const h = baseH * 0.7;
                ctx.moveTo(tipX, tipY);
                ctx.lineTo(tipX - h * Math.cos(angle - 0.5), tipY - h * Math.sin(angle - 0.5));
                ctx.lineTo(tipX - (h * 2) * Math.cos(angle), tipY - (h * 2) * Math.sin(angle));
                ctx.lineTo(tipX - h * Math.cos(angle + 0.5), tipY - h * Math.sin(angle + 0.5));
                ctx.closePath();
                ctx.fill();
                break;
            }
            case 6: {
                const h = baseH * 0.7;
                ctx.lineWidth = Math.max(w, 2);
                ctx.moveTo(tipX, tipY);
                ctx.lineTo(tipX - h * Math.cos(angle - 0.5), tipY - h * Math.sin(angle - 0.5));
                ctx.lineTo(tipX - (h * 2) * Math.cos(angle), tipY - (h * 2) * Math.sin(angle));
                ctx.lineTo(tipX - h * Math.cos(angle + 0.5), tipY - h * Math.sin(angle + 0.5));
                ctx.closePath();
                ctx.stroke();
                break;
            }
            case 7: {
                ctx.arc(tipX, tipY, baseW, 0, Math.PI * 2);
                ctx.fill();
                break;
            }
            case 8: {
                ctx.lineWidth = Math.max(w, 2.5);
                ctx.arc(tipX, tipY, baseW, 0, Math.PI * 2);
                ctx.stroke();
                break;
            }
            case 9: {
                const side = baseW * 1.6;
                ctx.save();
                ctx.translate(tipX, tipY);
                ctx.rotate(angle);
                ctx.fillRect(-side / 2, -side / 2, side, side);
                ctx.restore();
                break;
            }
            case 10: {
                const side = baseW * 1.6;
                ctx.lineWidth = Math.max(w, 2);
                ctx.save();
                ctx.translate(tipX, tipY);
                ctx.rotate(angle);
                ctx.strokeRect(-side / 2, -side / 2, side, side);
                ctx.restore();
                break;
            }
            case 11: {
                const barLen = Math.max(w * 5, 16);
                ctx.lineWidth = Math.max(w * 1.1, 2.5);
                ctx.moveTo(tipX - (barLen / 2) * Math.cos(angle + Math.PI / 2), tipY - (barLen / 2) * Math.sin(angle + Math.PI / 2));
                ctx.lineTo(tipX + (barLen / 2) * Math.cos(angle + Math.PI / 2), tipY + (barLen / 2) * Math.sin(angle + Math.PI / 2));
                ctx.stroke();
                break;
            }
            case 12: {
                const slashLen = Math.max(w * 5, 16);
                ctx.lineWidth = Math.max(w * 1.1, 2.5);
                ctx.moveTo(tipX - (slashLen / 2) * Math.cos(angle + Math.PI / 4), tipY - (slashLen / 2) * Math.sin(angle + Math.PI / 4));
                ctx.lineTo(tipX + (slashLen / 2) * Math.cos(angle + Math.PI / 4), tipY + (slashLen / 2) * Math.sin(angle + Math.PI / 4));
                ctx.stroke();
                break;
            }
            case 13: {
                const h = baseH * 0.85;
                ctx.moveTo(tipX, tipY);
                ctx.lineTo(tipX - h * Math.cos(angle - 0.45), tipY - h * Math.sin(angle - 0.45));
                ctx.lineTo(tipX - h * Math.cos(angle + 0.45), tipY - h * Math.sin(angle + 0.45));
                ctx.closePath();
                ctx.fill();

                ctx.beginPath();
                const offset = h * 0.8;
                ctx.moveTo(tipX - offset * Math.cos(angle), tipY - offset * Math.sin(angle));
                ctx.lineTo(tipX - (offset + h) * Math.cos(angle - 0.45), tipY - (offset + h) * Math.sin(angle - 0.45));
                ctx.lineTo(tipX - (offset + h) * Math.cos(angle + 0.45), tipY - (offset + h) * Math.sin(angle + 0.45));
                ctx.closePath();
                ctx.fill();
                break;
            }
            case 14: {
                const h = baseH * 0.7;
                ctx.lineWidth = Math.max(w, 2);
                for (let i = 0; i < 3; i++) {
                    const off = i * (h * 0.65);
                    const tx = tipX - off * Math.cos(angle);
                    const ty = tipY - off * Math.sin(angle);
                    ctx.beginPath();
                    ctx.moveTo(tx - h * Math.cos(angle - 0.5), ty - h * Math.sin(angle - 0.5));
                    ctx.lineTo(tx, ty);
                    ctx.lineTo(tx - h * Math.cos(angle + 0.5), ty - h * Math.sin(angle + 0.5));
                    ctx.stroke();
                }
                break;
            }
            case 15: {
                const h = baseH * 1.1;
                ctx.moveTo(tipX, tipY);
                const cp1x = tipX - h * 0.4 * Math.cos(angle) - h * 0.6 * Math.sin(angle);
                const cp1y = tipY - h * 0.4 * Math.sin(angle) + h * 0.6 * Math.cos(angle);
                const p1x = tipX - h * Math.cos(angle - 0.5);
                const p1y = tipY - h * Math.sin(angle - 0.5);
                ctx.quadraticCurveTo(cp1x, cp1y, p1x, p1y);
                ctx.lineTo(tipX - (h * 0.4) * Math.cos(angle), tipY - (h * 0.4) * Math.sin(angle));
                const p2x = tipX - h * Math.cos(angle + 0.5);
                const p2y = tipY - h * Math.sin(angle + 0.5);
                ctx.lineTo(p2x, p2y);
                const cp2x = tipX - h * 0.4 * Math.cos(angle) + h * 0.6 * Math.sin(angle);
                const cp2y = tipY - h * 0.4 * Math.sin(angle) - h * 0.6 * Math.cos(angle);
                ctx.quadraticCurveTo(cp2x, cp2y, tipX, tipY);
                ctx.closePath();
                ctx.fill();
                break;
            }
            case 16: {
                const h = baseH;
                ctx.lineWidth = Math.max(w, 2);
                ctx.lineJoin = 'round';
                ctx.moveTo(tipX, tipY);
                ctx.lineTo(tipX - h * Math.cos(angle - 0.45), tipY - h * Math.sin(angle - 0.45));
                ctx.lineTo(tipX - h * Math.cos(angle + 0.45), tipY - h * Math.sin(angle + 0.45));
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                break;
            }
            case 17: {
                const h = baseH * 1.5;
                ctx.moveTo(tipX, tipY);
                ctx.lineTo(tipX - h * Math.cos(angle - 0.28), tipY - h * Math.sin(angle - 0.28));
                ctx.lineTo(tipX - (h * 0.65) * Math.cos(angle), tipY - (h * 0.65) * Math.sin(angle));
                ctx.lineTo(tipX - h * Math.cos(angle + 0.28), tipY - h * Math.sin(angle + 0.28));
                ctx.closePath();
                ctx.fill();
                break;
            }
            case 18: {
                if (isStart) {
                    ctx.arc(tipX, tipY, baseW, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    const h = baseH;
                    ctx.moveTo(tipX, tipY);
                    ctx.lineTo(tipX - h * Math.cos(angle - 0.42), tipY - h * Math.sin(angle - 0.42));
                    ctx.lineTo(tipX - h * Math.cos(angle + 0.42), tipY - h * Math.sin(angle + 0.42));
                    ctx.closePath();
                    ctx.fill();
                }
                break;
            }
            case 19: {
                const h = baseH;
                ctx.moveTo(tipX, tipY);
                ctx.lineTo(tipX - h * Math.cos(angle - 0.42), tipY - h * Math.sin(angle - 0.42));
                ctx.lineTo(tipX - h * Math.cos(angle + 0.42), tipY - h * Math.sin(angle + 0.42));
                ctx.closePath();
                ctx.fill();
                break;
            }
            case 20: {
                if (isStart) {
                    const barLen = Math.max(w * 5, 16);
                    ctx.lineWidth = Math.max(w * 1.1, 2.5);
                    ctx.moveTo(tipX - (barLen / 2) * Math.cos(angle + Math.PI / 2), tipY - (barLen / 2) * Math.sin(angle + Math.PI / 2));
                    ctx.lineTo(tipX + (barLen / 2) * Math.cos(angle + Math.PI / 2), tipY + (barLen / 2) * Math.sin(angle + Math.PI / 2));
                    ctx.stroke();
                } else {
                    const h = baseH;
                    ctx.moveTo(tipX, tipY);
                    ctx.lineTo(tipX - h * Math.cos(angle - 0.42), tipY - h * Math.sin(angle - 0.42));
                    ctx.lineTo(tipX - h * Math.cos(angle + 0.42), tipY - h * Math.sin(angle + 0.42));
                    ctx.closePath();
                    ctx.fill();
                }
                break;
            }
            default: {
                const h = baseH;
                ctx.moveTo(tipX, tipY);
                ctx.lineTo(tipX - h * Math.cos(angle - 0.42), tipY - h * Math.sin(angle - 0.42));
                ctx.lineTo(tipX - h * Math.cos(angle + 0.42), tipY - h * Math.sin(angle + 0.42));
                ctx.closePath();
                ctx.fill();
                break;
            }
        }
    }

    const sId = parseInt(style, 10) || 1;
    if (sId === 18 || sId === 19 || sId === 20) {
        drawHeadAt(x2, y2, a, false);
        drawHeadAt(x1, y1, a + Math.PI, true);
    } else {
        if (dir === 'outward' || dir === 'both') {
            drawHeadAt(x2, y2, a, false);
        }
        if (dir === 'inward' || dir === 'both') {
            drawHeadAt(x1, y1, a + Math.PI, true);
        }
    }
    ctx.restore();
}
window.arrowHead = arrowHead;

// ==================== 🏹 20 OK STİLİ SVG RENDER YARDIMCISI ====================
window.renderSvgArrowHeadsGroup = function(x1, y1, x2, y2, angle, width, color, fillStr, filterAttr, styleId, dir) {
    const s = parseInt(styleId, 10) || 1;
    const baseH = Math.max(width * 4.5, 14);
    const baseW = Math.max(width * 2.2, 7);

    function renderSingleHead(tipX, tipY, headAngle, isStart = false) {
        const cos = (rad) => Math.cos(headAngle + rad);
        const sin = (rad) => Math.sin(headAngle + rad);
        let headSvg = '';

        switch (s) {
            case 1: {
                const h = baseH;
                headSvg = `<polygon points="${tipX},${tipY} ${tipX - h * cos(-0.42)},${tipY - h * sin(-0.42)} ${tipX - h * cos(0.42)},${tipY - h * sin(0.42)}" ${fillStr} ${filterAttr} />`;
                break;
            }
            case 2: {
                const h = baseH * 1.1;
                headSvg = `<polygon points="${tipX},${tipY} ${tipX - h * cos(-0.45)},${tipY - h * sin(-0.45)} ${tipX - (h * 0.5) * cos(0)},${tipY - (h * 0.5) * sin(0)} ${tipX - h * cos(0.45)},${tipY - h * sin(0.45)}" ${fillStr} ${filterAttr} />`;
                break;
            }
            case 3: {
                const h = baseH * 1.1;
                const strokeW = Math.max(width * 1.1, 2.5);
                headSvg = `<polyline points="${tipX - h * cos(-0.5)},${tipY - h * sin(-0.5)} ${tipX},${tipY} ${tipX - h * cos(0.5)},${tipY - h * sin(0.5)}" stroke="${color}" stroke-width="${strokeW}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${filterAttr} />`;
                break;
            }
            case 4: {
                const h = baseH;
                const thick = Math.max(width * 1.5, 5);
                const p1x = tipX - h * cos(-0.5), p1y = tipY - h * sin(-0.5);
                const p2x = tipX - (h - thick) * cos(-0.5) - thick * cos(0), p2y = tipY - (h - thick) * sin(-0.5) - thick * sin(0);
                const p3x = tipX - thick * 1.2 * cos(0), p3y = tipY - thick * 1.2 * sin(0);
                const p4x = tipX - (h - thick) * cos(0.5) - thick * cos(0), p4y = tipY - (h - thick) * sin(0.5) - thick * sin(0);
                const p5x = tipX - h * cos(0.5), p5y = tipY - h * sin(0.5);
                headSvg = `<polygon points="${tipX},${tipY} ${p1x},${p1y} ${p2x},${p2y} ${p3x},${p3y} ${p4x},${p4y} ${p5x},${p5y}" ${fillStr} ${filterAttr} />`;
                break;
            }
            case 5: {
                const h = baseH * 0.7;
                headSvg = `<polygon points="${tipX},${tipY} ${tipX - h * cos(-0.5)},${tipY - h * sin(-0.5)} ${tipX - h * 2 * cos(0)},${tipY - h * 2 * sin(0)} ${tipX - h * cos(0.5)},${tipY - h * sin(0.5)}" ${fillStr} ${filterAttr} />`;
                break;
            }
            case 6: {
                const h = baseH * 0.7;
                const strokeW = Math.max(width, 2);
                headSvg = `<polygon points="${tipX},${tipY} ${tipX - h * cos(-0.5)},${tipY - h * sin(-0.5)} ${tipX - h * 2 * cos(0)},${tipY - h * 2 * sin(0)} ${tipX - h * cos(0.5)},${tipY - h * sin(0.5)}" stroke="${color}" stroke-width="${strokeW}" fill="none" ${filterAttr} />`;
                break;
            }
            case 7: {
                headSvg = `<circle cx="${tipX}" cy="${tipY}" r="${baseW}" ${fillStr} ${filterAttr} />`;
                break;
            }
            case 8: {
                const strokeW = Math.max(width, 2.5);
                headSvg = `<circle cx="${tipX}" cy="${tipY}" r="${baseW}" stroke="${color}" stroke-width="${strokeW}" fill="none" ${filterAttr} />`;
                break;
            }
            case 9: {
                const sSize = baseW * 1.6;
                headSvg = `<g transform="translate(${tipX},${tipY}) rotate(${headAngle * 180 / Math.PI})" ${filterAttr}><rect x="${-sSize / 2}" y="${-sSize / 2}" width="${sSize}" height="${sSize}" ${fillStr} /></g>`;
                break;
            }
            case 10: {
                const sSize = baseW * 1.6;
                const strokeW = Math.max(width, 2);
                headSvg = `<g transform="translate(${tipX},${tipY}) rotate(${headAngle * 180 / Math.PI})" ${filterAttr}><rect x="${-sSize / 2}" y="${-sSize / 2}" width="${sSize}" height="${sSize}" stroke="${color}" stroke-width="${strokeW}" fill="none" /></g>`;
                break;
            }
            case 11: {
                const barLen = Math.max(width * 5, 16);
                const strokeW = Math.max(width * 1.1, 2.5);
                headSvg = `<line x1="${tipX - (barLen / 2) * cos(Math.PI / 2)}" y1="${tipY - (barLen / 2) * sin(Math.PI / 2)}" x2="${tipX + (barLen / 2) * cos(Math.PI / 2)}" y2="${tipY + (barLen / 2) * sin(Math.PI / 2)}" stroke="${color}" stroke-width="${strokeW}" stroke-linecap="round" ${filterAttr} />`;
                break;
            }
            case 12: {
                const slashLen = Math.max(width * 5, 16);
                const strokeW = Math.max(width * 1.1, 2.5);
                headSvg = `<line x1="${tipX - (slashLen / 2) * cos(Math.PI / 4)}" y1="${tipY - (slashLen / 2) * sin(Math.PI / 4)}" x2="${tipX + (slashLen / 2) * cos(Math.PI / 4)}" y2="${tipY + (slashLen / 2) * sin(Math.PI / 4)}" stroke="${color}" stroke-width="${strokeW}" stroke-linecap="round" ${filterAttr} />`;
                break;
            }
            case 13: {
                const h = baseH * 0.85;
                const off = h * 0.8;
                headSvg = `<polygon points="${tipX},${tipY} ${tipX - h * cos(-0.45)},${tipY - h * sin(-0.45)} ${tipX - h * cos(0.45)},${tipY - h * sin(0.45)}" ${fillStr} ${filterAttr} />`;
                headSvg += `<polygon points="${tipX - off * cos(0)},${tipY - off * sin(0)} ${tipX - (off + h) * cos(-0.45)},${tipY - (off + h) * sin(-0.45)} ${tipX - (off + h) * cos(0.45)},${tipY - (off + h) * sin(0.45)}" ${fillStr} ${filterAttr} />`;
                break;
            }
            case 14: {
                const h = baseH * 0.7;
                const strokeW = Math.max(width, 2);
                for (let i = 0; i < 3; i++) {
                    const off = i * (h * 0.65);
                    const tx = tipX - off * cos(0);
                    const ty = tipY - off * sin(0);
                    headSvg += `<polyline points="${tx - h * cos(-0.5)},${ty - h * sin(-0.5)} ${tx},${ty} ${tx - h * cos(0.5)},${ty - h * sin(0.5)}" stroke="${color}" stroke-width="${strokeW}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${filterAttr} />`;
                }
                break;
            }
            case 15: {
                const h = baseH * 1.1;
                headSvg = `<polygon points="${tipX},${tipY} ${tipX - h * cos(-0.5)},${tipY - h * sin(-0.5)} ${tipX - (h * 0.4) * cos(0)},${tipY - (h * 0.4) * sin(0)} ${tipX - h * cos(0.5)},${tipY - h * sin(0.5)}" ${fillStr} ${filterAttr} />`;
                break;
            }
            case 16: {
                const h = baseH;
                headSvg = `<polygon points="${tipX},${tipY} ${tipX - h * cos(-0.45)},${tipY - h * sin(-0.45)} ${tipX - h * cos(0.45)},${tipY - h * sin(0.45)}" ${fillStr} stroke="${color}" stroke-width="${Math.max(width, 2)}" stroke-linejoin="round" ${filterAttr} />`;
                break;
            }
            case 17: {
                const h = baseH * 1.5;
                headSvg = `<polygon points="${tipX},${tipY} ${tipX - h * cos(-0.28)},${tipY - h * sin(-0.28)} ${tipX - (h * 0.65) * cos(0)},${tipY - (h * 0.65) * sin(0)} ${tipX - h * cos(0.28)},${tipY - h * sin(0.28)}" ${fillStr} ${filterAttr} />`;
                break;
            }
            case 18: {
                if (isStart) {
                    headSvg = `<circle cx="${tipX}" cy="${tipY}" r="${baseW}" ${fillStr} ${filterAttr} />`;
                } else {
                    const h = baseH;
                    headSvg = `<polygon points="${tipX},${tipY} ${tipX - h * cos(-0.42)},${tipY - h * sin(-0.42)} ${tipX - h * cos(0.42)},${tipY - h * sin(0.42)}" ${fillStr} ${filterAttr} />`;
                }
                break;
            }
            case 19: {
                const h = baseH;
                headSvg = `<polygon points="${tipX},${tipY} ${tipX - h * cos(-0.42)},${tipY - h * sin(-0.42)} ${tipX - h * cos(0.42)},${tipY - h * sin(0.42)}" ${fillStr} ${filterAttr} />`;
                break;
            }
            case 20: {
                if (isStart) {
                    const barLen = Math.max(width * 5, 16);
                    const strokeW = Math.max(width * 1.1, 2.5);
                    headSvg = `<line x1="${tipX - (barLen / 2) * cos(Math.PI / 2)}" y1="${tipY - (barLen / 2) * sin(Math.PI / 2)}" x2="${tipX + (barLen / 2) * cos(Math.PI / 2)}" y2="${tipY + (barLen / 2) * sin(Math.PI / 2)}" stroke="${color}" stroke-width="${strokeW}" stroke-linecap="round" ${filterAttr} />`;
                } else {
                    const h = baseH;
                    headSvg = `<polygon points="${tipX},${tipY} ${tipX - h * cos(-0.42)},${tipY - h * sin(-0.42)} ${tipX - h * cos(0.42)},${tipY - h * sin(0.42)}" ${fillStr} ${filterAttr} />`;
                }
                break;
            }
            default: {
                const h = baseH;
                headSvg = `<polygon points="${tipX},${tipY} ${tipX - h * cos(-0.42)},${tipY - h * sin(-0.42)} ${tipX - h * cos(0.42)},${tipY - h * sin(0.42)}" ${fillStr} ${filterAttr} />`;
                break;
            }
        }
        return headSvg;
    }

    let result = '';
    const sId = parseInt(s, 10) || 1;
    if (sId === 18 || sId === 19 || sId === 20) {
        result += renderSingleHead(x2, y2, angle, false);
        result += renderSingleHead(x1, y1, angle + Math.PI, true);
    } else {
        if (dir === 'outward' || dir === 'both') {
            result += renderSingleHead(x2, y2, angle, false);
        }
        if (dir === 'inward' || dir === 'both') {
            result += renderSingleHead(x1, y1, angle + Math.PI, true);
        }
    }
    return result;
};

// ==================== 🎯 OK STİLİ SEÇİCİ POPOVER ====================
window.toggleArrowPicker = function(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    let popover = document.getElementById('arrowPickerPopover');
    if (!popover) {
        window.createArrowPickerPopover();
        popover = document.getElementById('arrowPickerPopover');
    }
    if (!popover) return;

    const isVisible = popover.style.display === 'block';
    if (isVisible) {
        window.closeArrowPicker();
    } else {
        window.openArrowPicker(e);
    }
};

window.arrowPickerDocClick = function(e) {
    const popover = document.getElementById('arrowPickerPopover');
    if (popover && popover._wasDraggedRecently) return;
    if (!e.target.closest('#arrowPickerPopover') && !e.target.closest('#dmArrow')) {
        window.closeArrowPicker();
    }
};

window.openArrowPicker = function(e) {
    let popover = document.getElementById('arrowPickerPopover');
    if (!popover) {
        window.createArrowPickerPopover();
        popover = document.getElementById('arrowPickerPopover');
    }
    if (!popover) return;

    const sel = document.getElementById('arrowStyleSelect');
    const currId = window.currentSelectedArrowStyle || (sel ? parseInt(sel.value, 10) : 1);
    popover.querySelectorAll('.arrow-style-card').forEach(card => {
        const id = parseInt(card.dataset.styleId, 10);
        card.classList.toggle('active', id === currId);
    });

    const btn = document.getElementById('dmArrow');
    if (btn) {
        const rect = btn.getBoundingClientRect();
        let top = rect.bottom + 6;
        let left = rect.left;

        if (left + 320 > window.innerWidth - 10) {
            left = window.innerWidth - 330;
        }
        if (left < 10) left = 10;
        if (top + 320 > window.innerHeight - 10) {
            top = Math.max(10, rect.top - 320);
        }

        popover.style.removeProperty('bottom');
        popover.style.removeProperty('right');
        popover.style.removeProperty('transform');
        popover.style.removeProperty('animation');
        popover.style.top = top + 'px';
        popover.style.left = left + 'px';
    }
    popover.style.display = 'block';

    const arrowHeader = popover.querySelector('.arrow-picker-header');
    if (arrowHeader && typeof window.makeFloatingPanelDraggable === 'function') {
        arrowHeader.title = 'Sürüklemek için basılı tutun';
        window.makeFloatingPanelDraggable(popover, arrowHeader);
    }

    document.removeEventListener('click', window.arrowPickerDocClick);
    setTimeout(() => {
        document.addEventListener('click', window.arrowPickerDocClick);
    }, 10);
};

window.closeArrowPicker = function() {
    const popover = document.getElementById('arrowPickerPopover');
    if (popover) popover.style.display = 'none';
    if (typeof window.arrowPickerDocClick === 'function') {
        document.removeEventListener('click', window.arrowPickerDocClick);
    }
};

window.selectArrowStyle = function(styleId) {
    styleId = parseInt(styleId, 10) || 1;
    window.currentSelectedArrowStyle = styleId;

    const s1 = document.getElementById('arrowStyleSelect');
    const s2 = document.getElementById('deArrowStyle');
    if (s1) s1.value = styleId;
    if (s2) s2.value = styleId;

    if (typeof window.setDrawMode === 'function') window.setDrawMode('arrow');
    if (typeof window.liveUpdateDrawEdit === 'function') window.liveUpdateDrawEdit();

    window.closeArrowPicker();
};

window.createArrowPickerPopover = function() {
    if (document.getElementById('arrowPickerPopover')) return;

    const popover = document.createElement('div');
    popover.id = 'arrowPickerPopover';
    popover.className = 'arrow-picker-popover';
    popover.style.display = 'none';

    let cardsHtml = '';
    window.ARROW_STYLES.forEach(st => {
        cardsHtml += `
            <div class="arrow-style-card" data-style-id="${st.id}" onclick="window.selectArrowStyle(${st.id})" title="${st.name}: ${st.desc}">
                <div class="arrow-style-svg">
                    <svg viewBox="0 0 24 24" width="24" height="24" style="overflow:visible;">${st.iconSvg}</svg>
                </div>
                <div class="arrow-style-num">#${st.id}</div>
            </div>
        `;
    });

    popover.innerHTML = `
        <div class="arrow-picker-header">
            <div class="arrow-picker-title">
                <i class="fa-solid fa-crosshairs"></i>
                <span>20 Profesyonel Ok Ucu</span>
            </div>
            <button type="button" class="arrow-picker-close" onclick="window.closeArrowPicker()">✕</button>
        </div>
        <div class="arrow-style-grid">
            ${cardsHtml}
        </div>
    `;

    document.body.appendChild(popover);
};
