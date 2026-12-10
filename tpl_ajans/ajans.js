/**
 * ============================================================
 * EMLAK STÜDYOM - AJANS SEVİYESİ HARİCİ ŞABLON PAKETİ (v1.0)
 * tpl_ajans/ajans.js
 *
 * Ticari Lisans Uyumu:
 * - Fontlar: Google Fonts (SIL OFL 1.1) — Cormorant Garamond, Plus Jakarta Sans,
 *   Cinzel, Manrope, Bodoni Moda, Inter, Syne, DM Sans
 * - İkonlar: MIT / ISC mimari vektör SVG seti (inline)
 * - Geometrik Dokular: Saf CSS / SVG mimari desenler (MIT pattern.css ilhamlı)
 * - Görseller: Yalnızca yerel proje varlıkları (assets/previews/*) — Pexels yok
 * ============================================================
 */
(function(window) {
    'use strict';

    const GOOGLE_FONTS_HREF = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,600;0,6..96,800;1,6..96,500&family=Cinzel:wght@600;700;800&family=Cormorant+Garamond:ital,wght@0,600;0,700;1,500&family=DM+Sans:wght@400;500;700&family=Inter:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Syne:wght@600;700;800&display=swap';

    function esc(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function iconSvg(name, color, sizePx) {
        const c = color || 'currentColor';
        const s = sizePx || 16;
        const paths = {
            pin: '<path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>',
            area: '<path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M8 8h8v8H8z"/>',
            bed: '<path d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 14h18M7 9V6h4v3"/>',
            compass: '<circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/>',
            phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
            arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
        };
        return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;display:inline-block;vertical-align:middle;">${paths[name] || paths.area}</svg>`;
    }

    function normalizeData(raw) {
        const d = raw || {};
        const featsArr = Array.isArray(d.featsLines)
            ? d.featsLines
            : String(d.feats || '340 m² Net Kullanım\n5+2 Müstakil Villa\nGüney Cephe • Müstakil Havuz\n7/24 Güvenlik & Kapalı Garaj')
                .split('\n')
                .map(s => s.replace(/^[•\-\*✓]\s*/, '').trim())
                .filter(Boolean);
        return {
            title: String(d.title || 'BODRUM TAŞ VİLLA KOLEKSİYONU').trim(),
            price: String(d.price || '42.500.000 TL').trim(),
            sub: String(d.sub || 'Yalıkavak • Özel Marina Manzaralı').trim(),
            contact: String(d.contact || 'EMLAK STÜDYOM • 0532 000 00 00').trim(),
            badge: String(d.badge || 'ÖZEL PORTFÖY').trim(),
            feats: featsArr.slice(0, 4)
        };
    }

    function unitPx(baseW, baseH, px) {
        const refMin = Math.min(baseW || 1920, baseH || 1080);
        return Math.round((px / 1080) * refMin * 10) / 10;
    }

    function fontPx(baseW, baseH, px) {
        const w = baseW || 1920, h = baseH || 1080;
        const aspect = w / h;
        const raw = unitPx(w, h, px);
        let mult = 1.0;
        let floor = 0;
        if (aspect < 0.72) {
            // 9:16 mobil dikey: küçük etiketler ve başlıklar net okunur
            mult = px <= 18 ? 1.85 : (px <= 36 ? 1.35 : 1.12);
            floor = 23;
        } else if (aspect < 0.90) {
            // 4:5 dikey
            mult = px <= 18 ? 1.70 : (px <= 36 ? 1.25 : 1.08);
            floor = 21;
        } else if (w < 1400) {
            // 1:1 kare
            mult = px <= 18 ? 1.55 : (px <= 36 ? 1.15 : 1.04);
            floor = 19;
        } else {
            // 16:9 yatay
            mult = px <= 18 ? 1.50 : (px <= 36 ? 1.20 : 1.08);
            floor = 19;
        }
        const dpiScale = Math.max(1.0, Math.min(w, h) / 1080);
        const scaled = Math.max(raw * mult, px <= 24 ? (floor * dpiScale) : raw);
        return Math.round(scaled * 10) / 10;
    }

    function photoStyle(url, extra) {
        return `background-image:url('${esc(url)}');background-size:cover;background-position:50% 50%;${extra || ''}`;
    }

    // ------------------------------------------------------------
    // SERİ 1: ALACAKARANLIK EDİTORYAL (Twilight Editorial)
    // ------------------------------------------------------------
    const SERIES_ED = [
        {
            id: 'ajans_ed_1',
            series: 'editoryal',
            seriesLabel: 'Alacakaranlık Editoryal',
            name: 'Yalı & Villa Manşeti',
            fontPairing: 'Cormorant Garamond + Plus Jakarta Sans',
            defaultPhotos: ['assets/bodrum_luxury_villa.jpg'],
            render: function(raw, dims) {
                const d = normalizeData(raw);
                const w = dims.w || 1920, h = dims.h || 1080;
                const isTall = h > w;
                const p = Math.round(Math.min(w, h) * 0.042);
                const fs = (n) => unitPx(w, h, n);
                const fnt = (n) => fontPx(w, h, n);
                const img = (raw && raw.photo) || this.defaultPhotos[0];
                return `
<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#080e1a;color:#f8fafc;font-family:'Plus Jakarta Sans',sans-serif;">
  <div class="photo-panel" style="position:absolute;inset:0;${photoStyle(img)}"></div>
  <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(7,12,24,0.84) 0%, rgba(7,12,24,0.12) 40%, rgba(7,12,24,0.18) 58%, rgba(7,12,24,0.92) 100%);pointer-events:none;"></div>
  <div style="position:absolute;inset:${p}px;border:1px solid rgba(212,175,55,0.48);pointer-events:none;"></div>
  <div style="position:relative;z-index:2;width:100%;height:100%;padding:${Math.round(p * 1.45)}px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;">
    <div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:${fs(10)}px;">
      <div style="width:${fs(44)}px;height:${fs(44)}px;border:1px solid rgba(212,175,55,0.75);border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Cormorant Garamond',serif;font-size:${fnt(20)}px;color:#e8c97a;letter-spacing:1px;">E</div>
      <div style="display:flex;align-items:center;gap:${fs(14)}px;width:min(76%, ${fs(520)}px);">
        <span style="flex:1;height:1px;background:linear-gradient(90deg,transparent,rgba(212,175,55,0.75));"></span>
        <span class="editable-text" style="font-size:${fnt(13)}px;font-weight:600;letter-spacing:0.26em;color:#e8c97a;text-transform:uppercase;white-space:nowrap;">${esc(d.badge)}</span>
        <span style="flex:1;height:1px;background:linear-gradient(90deg,rgba(212,175,55,0.75),transparent);"></span>
      </div>
    </div>
    <div style="display:flex;flex-direction:${isTall ? 'column' : 'row'};justify-content:space-between;align-items:${isTall ? 'flex-start' : 'flex-end'};gap:${fs(24)}px;">
      <div style="max-width:${isTall ? '100%' : '62%'};">
        <div class="editable-text" style="font-size:${fnt(15)}px;color:#cbd5e1;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:${fs(10)}px;display:flex;align-items:center;gap:8px;">${iconSvg('pin', '#e8c97a', fnt(15))} ${esc(d.sub)}</div>
        <div class="editable-text" style="font-family:'Cormorant Garamond',serif;font-size:${fnt(isTall ? 58 : 66)}px;font-weight:700;line-height:0.98;letter-spacing:-0.01em;color:#ffffff;">${esc(d.title)}</div>
      </div>
      <div style="text-align:${isTall ? 'left' : 'right'};min-width:${isTall ? '100%' : '28%'};border-top:${isTall ? '1px solid rgba(212,175,55,0.35)' : 'none'};padding-top:${isTall ? fs(14) + 'px' : '0'};">
        <div style="font-size:${fnt(11)}px;letter-spacing:0.2em;color:#e8c97a;text-transform:uppercase;margin-bottom:${fs(4)}px;">İLAN BEDELİ</div>
        <div class="editable-text" style="font-family:'Cormorant Garamond',serif;font-size:${fnt(46)}px;font-weight:700;color:#ffffff;line-height:1;">${esc(d.price)}</div>
        <div class="editable-text" style="margin-top:${fs(10)}px;font-size:${fnt(12.5)}px;color:#cbd5e1;letter-spacing:0.05em;">${esc(d.contact)}</div>
      </div>
    </div>
  </div>
</div>`;
            }
        },
        {
            id: 'ajans_ed_2',
            series: 'editoryal',
            seriesLabel: 'Alacakaranlık Editoryal',
            name: 'Penthouse İmza Vitrini',
            fontPairing: 'Bodoni Moda + Inter',
            defaultPhotos: ['assets/previews/penthouse_living.jpg', 'assets/previews/terrace.jpg'],
            render: function(raw, dims) {
                const d = normalizeData(raw);
                const w = dims.w || 1920, h = dims.h || 1080;
                const isTall = h >= w;
                const isPortraitTall = h > w * 1.15;
                const fs = (n) => unitPx(w, h, n);
                const fnt = (n) => fontPx(w, h, n);
                const img1 = (raw && raw.photo) || this.defaultPhotos[0];
                const img2 = (raw && raw.photo2) || this.defaultPhotos[1];
                const gridBg = "background-image:radial-gradient(rgba(212,175,55,0.16) 1px, transparent 1px);background-size:20px 20px;";
                return `
<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#0b1320;color:#f8fafc;font-family:'Inter',sans-serif;display:flex;flex-direction:${isTall ? 'column' : 'row'};">
  <div style="width:${isTall ? '100%' : '44%'};height:${isTall ? (isPortraitTall ? '48%' : '54%') : '100%'};position:relative;background:#0b1320;${gridBg}padding:${fs(isTall ? 30 : 38)}px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-evenly;border-right:${isTall ? 'none' : '1px solid rgba(212,175,55,0.35)'};border-bottom:${isTall ? '1px solid rgba(212,175,55,0.35)' : 'none'};">
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span class="editable-text" style="font-size:${fnt(12)}px;font-weight:600;letter-spacing:0.22em;color:#d4af37;text-transform:uppercase;">${esc(d.badge)}</span>
      <span style="width:${fs(36)}px;height:1px;background:#d4af37;"></span>
    </div>
    <div style="padding:${fs(10)}px 0;">
      <div class="editable-text" style="font-family:'Bodoni Moda',serif;font-size:${fnt(isTall ? 42 : 48)}px;font-weight:800;line-height:1.06;color:#ffffff;margin-bottom:${fs(10)}px;">${esc(d.title)}</div>
      <div class="editable-text" style="font-size:${fnt(14)}px;color:#94a3b8;margin-bottom:${fs(14)}px;">${esc(d.sub)}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:${fs(10)}px ${fs(14)}px;border-top:1px solid rgba(148,163,184,0.22);border-bottom:1px solid rgba(148,163,184,0.22);padding:${fs(12)}px 0;">
        ${d.feats.slice(0, 4).map((f, idx) => `<div class="editable-text" style="font-size:${fnt(13)}px;color:#e2e8f0;display:flex;align-items:center;gap:7px;">${iconSvg(['area','bed','compass','pin'][idx % 4], '#d4af37', fnt(14))} <span>${esc(f)}</span></div>`).join('')}
      </div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:${fs(12)}px;">
      <div>
        <div style="font-size:${fnt(10)}px;letter-spacing:0.18em;color:#94a3b8;text-transform:uppercase;">SATIŞ FİYATI</div>
        <div class="editable-text" style="font-family:'Bodoni Moda',serif;font-size:${fnt(34)}px;font-weight:800;color:#e8c97a;">${esc(d.price)}</div>
      </div>
      <div class="editable-text" style="font-size:${fnt(12)}px;color:#cbd5e1;text-align:right;">${esc(d.contact)}</div>
    </div>
  </div>
  <div style="flex:1;position:relative;display:grid;grid-template-columns:${isTall && !isPortraitTall ? '1.35fr 1fr' : '1fr'};grid-template-rows:${isTall && !isPortraitTall ? '1fr' : '1.6fr 1fr'};gap:${fs(8)}px;padding:${fs(14)}px;background:#070b14;">
    <div class="photo-panel" style="width:100%;height:100%;border-radius:4px;${photoStyle(img1)}"></div>
    <div class="photo-panel" style="width:100%;height:100%;border-radius:4px;${photoStyle(img2)}"></div>
  </div>
</div>`;
            }
        },
        {
            id: 'ajans_ed_3',
            series: 'editoryal',
            seriesLabel: 'Alacakaranlık Editoryal',
            name: 'Sonsuzluk Havuzu Prestige',
            fontPairing: 'Cormorant Garamond + Manrope',
            defaultPhotos: ['assets/previews/infinity_pool.jpg'],
            render: function(raw, dims) {
                const d = normalizeData(raw);
                const w = dims.w || 1920, h = dims.h || 1080;
                const fs = (n) => unitPx(w, h, n);
                const fnt = (n) => fontPx(w, h, n);
                const pad = Math.round(Math.min(w, h) * 0.04);
                const img = (raw && raw.photo) || this.defaultPhotos[0];
                return `
<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#090d16;color:#ffffff;font-family:'Manrope',sans-serif;">
  <div class="photo-panel" style="position:absolute;inset:0;${photoStyle(img)}"></div>
  <div style="position:absolute;inset:0;background:radial-gradient(circle at 60% 35%, rgba(9,13,22,0.08) 0%, rgba(9,13,22,0.82) 100%);pointer-events:none;"></div>
  <div style="position:absolute;inset:${pad}px;border:1px solid rgba(255,255,255,0.28);pointer-events:none;"></div>
  <div style="position:relative;z-index:2;width:100%;height:100%;padding:${Math.round(pad * 1.45)}px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:${fs(12)}px;flex-wrap:wrap;">
      <span class="editable-text" style="padding:${fs(6)}px ${fs(16)}px;border:1px solid rgba(255,255,255,0.45);background:rgba(9,13,22,0.52);backdrop-filter:blur(8px);font-size:${fnt(11.5)}px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;">${esc(d.badge)}</span>
      <span class="editable-text" style="font-size:${fnt(13)}px;font-weight:600;color:#e2e8f0;letter-spacing:0.06em;">${esc(d.contact)}</span>
    </div>
    <div style="background:rgba(9,13,22,0.74);backdrop-filter:blur(12px);border:1px solid rgba(232,201,122,0.35);padding:${fs(24)}px ${fs(28)}px;display:flex;flex-direction:${h > w ? 'column' : 'row'};justify-content:space-between;align-items:${h > w ? 'flex-start' : 'center'};gap:${fs(18)}px;">
      <div>
        <div class="editable-text" style="font-size:${fnt(13)}px;color:#e8c97a;letter-spacing:0.14em;text-transform:uppercase;margin-bottom:${fs(6)}px;">${esc(d.sub)}</div>
        <div class="editable-text" style="font-family:'Cormorant Garamond',serif;font-size:${fnt(44)}px;font-weight:700;line-height:1.02;color:#ffffff;">${esc(d.title)}</div>
      </div>
      <div style="border-left:${h > w ? 'none' : '1px solid rgba(255,255,255,0.2)'};padding-left:${h > w ? '0' : fs(24) + 'px'};display:flex;flex-direction:column;align-items:${h > w ? 'flex-start' : 'flex-end'};gap:${fs(6)}px;">
        <div class="editable-text" style="font-family:'Cormorant Garamond',serif;font-size:${fnt(38)}px;font-weight:700;color:#e8c97a;white-space:nowrap;">${esc(d.price)}</div>
        <div class="editable-text" style="font-size:${fnt(12.5)}px;color:#cbd5e1;">${esc(d.feats.slice(0, 2).join('  •  '))}</div>
      </div>
    </div>
  </div>
</div>`;
            }
        },
        {
            id: 'ajans_ed_4',
            series: 'editoryal',
            seriesLabel: 'Alacakaranlık Editoryal',
            name: 'Obsidyen Galeri Vitrini',
            fontPairing: 'Bodoni Moda + Plus Jakarta Sans',
            defaultPhotos: ['assets/previews/terrace.jpg'],
            render: function(raw, dims) {
                const d = normalizeData(raw);
                const w = dims.w || 1920, h = dims.h || 1080;
                const fs = (n) => unitPx(w, h, n);
                const fnt = (n) => fontPx(w, h, n);
                const img = (raw && raw.photo) || this.defaultPhotos[0];
                return `
<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#0d0e12;color:#f8fafc;font-family:'Plus Jakarta Sans',sans-serif;padding:${fs(36)}px;box-sizing:border-box;display:flex;flex-direction:column;gap:${fs(20)}px;">
  <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid rgba(255,255,255,0.14);padding-bottom:${fs(14)}px;gap:${fs(12)}px;">
    <div class="editable-text" style="font-size:${fnt(12)}px;letter-spacing:0.22em;color:#d4af37;font-weight:700;text-transform:uppercase;">${esc(d.badge)}</div>
    <div class="editable-text" style="font-size:${fnt(13)}px;color:#94a3b8;">${esc(d.sub)}</div>
  </div>
  <div class="photo-panel" style="flex:1;position:relative;border-radius:2px;${photoStyle(img)}border:1px solid rgba(255,255,255,0.12);">
    <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 45%, rgba(13,14,18,0.88) 100%);pointer-events:none;"></div>
    <div style="position:absolute;left:${fs(28)}px;right:${fs(28)}px;bottom:${fs(24)}px;display:flex;flex-direction:${h > w ? 'column' : 'row'};justify-content:space-between;align-items:${h > w ? 'flex-start' : 'flex-end'};gap:${fs(12)}px;">
      <div class="editable-text" style="font-family:'Bodoni Moda',serif;font-size:${fnt(44)}px;font-weight:800;line-height:1.05;color:#ffffff;max-width:${h > w ? '100%' : '68%'};">${esc(d.title)}</div>
      <div class="editable-text" style="font-family:'Bodoni Moda',serif;font-size:${fnt(34)}px;font-weight:700;color:#e8c97a;white-space:nowrap;">${esc(d.price)}</div>
    </div>
  </div>
  <div style="display:flex;justify-content:space-between;align-items:center;font-size:${fnt(12.5)}px;color:#cbd5e1;gap:${fs(12)}px;flex-wrap:wrap;">
    <div class="editable-text">${esc(d.feats.slice(0, 3).join('  /  '))}</div>
    <div class="editable-text" style="color:#e8c97a;font-weight:600;">${esc(d.contact)}</div>
  </div>
</div>`;
            }
        }
    ];

    // ------------------------------------------------------------
    // SERİ 2: SICAK TRAVERTEN & ORMAN YEŞİLİ (Warm Travertine & Forest Emerald)
    // ------------------------------------------------------------
    const SERIES_TR = [
        {
            id: 'ajans_tr_1',
            series: 'traverten',
            seriesLabel: 'Traverten & Orman Yeşili',
            name: '4 Köşe Dergi Kolajı',
            fontPairing: 'Cinzel + Manrope',
            defaultPhotos: [
                'assets/previews/villa_white.jpg',
                'assets/previews/kitchen.jpg',
                'assets/previews/bedroom.jpg',
                'assets/previews/terrace.jpg'
            ],
            render: function(raw, dims) {
                const d = normalizeData(raw);
                const w = dims.w || 1920, h = dims.h || 1080;
                const fs = (n) => unitPx(w, h, n);
                const fnt = (n) => fontPx(w, h, n);
                const imgs = [
                    (raw && raw.photo) || this.defaultPhotos[0],
                    (raw && raw.photo2) || this.defaultPhotos[1],
                    (raw && raw.photo3) || this.defaultPhotos[2],
                    (raw && raw.photo4) || this.defaultPhotos[3]
                ];
                return `
<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#f5f2ec;color:#132b27;font-family:'Manrope',sans-serif;padding:${fs(28)}px;box-sizing:border-box;">
  <div style="position:absolute;inset:${fs(16)}px;border:1px solid rgba(19,43,39,0.22);pointer-events:none;"></div>
  <div style="position:relative;width:100%;height:100%;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:${fs(18)}px;">
    ${imgs.map(src => `<div class="photo-panel" style="width:100%;height:100%;border-radius:4px;${photoStyle(src)}border:1px solid rgba(19,43,39,0.14);"></div>`).join('')}
  </div>
  <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:${w > h ? '48%' : '82%'};background:#132b27;color:#f5f2ec;padding:${fs(28)}px ${fs(30)}px;box-sizing:border-box;text-align:center;border:1px solid #d6c39f;box-shadow:0 24px 60px rgba(19,43,39,0.34);">
    <div style="font-size:${fnt(11)}px;letter-spacing:0.22em;color:#d6c39f;text-transform:uppercase;margin-bottom:${fs(8)}px;" class="editable-text">${esc(d.badge)}</div>
    <div style="font-family:'Cinzel',serif;font-size:${fnt(32)}px;font-weight:700;line-height:1.15;color:#ffffff;margin-bottom:${fs(10)}px;" class="editable-text">${esc(d.title)}</div>
    <div style="width:${fs(64)}px;height:1px;background:#d6c39f;margin:0 auto ${fs(12)}px auto;"></div>
    <div style="font-size:${fnt(13)}px;color:#d6c39f;margin-bottom:${fs(8)}px;" class="editable-text">${esc(d.sub)}</div>
    <div style="font-family:'Cinzel',serif;font-size:${fnt(28)}px;font-weight:700;color:#ffffff;margin-bottom:${fs(10)}px;" class="editable-text">${esc(d.price)}</div>
    <div style="font-size:${fnt(11.5)}px;color:rgba(245,242,236,0.85);" class="editable-text">${esc(d.contact)}</div>
  </div>
</div>`;
            }
        },
        {
            id: 'ajans_tr_2',
            series: 'traverten',
            seriesLabel: 'Traverten & Orman Yeşili',
            name: 'Kemerli Orman Yeşili',
            fontPairing: 'Cormorant Garamond + Manrope',
            defaultPhotos: ['assets/previews/detached_house.jpg'],
            render: function(raw, dims) {
                const d = normalizeData(raw);
                const w = dims.w || 1920, h = dims.h || 1080;
                const isTall = h >= w;
                const isPortraitTall = h > w * 1.15;
                const fs = (n) => unitPx(w, h, n);
                const fnt = (n) => fontPx(w, h, n);
                const img = (raw && raw.photo) || this.defaultPhotos[0];
                return `
<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#132b27;color:#f5f2ec;font-family:'Manrope',sans-serif;display:flex;flex-direction:${isTall ? 'column' : 'row'};padding:${fs(isTall ? 28 : 34)}px;box-sizing:border-box;gap:${fs(isTall ? 20 : 32)}px;align-items:center;">
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:${fs(12)}px;width:100%;">
    <div class="editable-text" style="font-size:${fnt(11.5)}px;letter-spacing:0.22em;color:#d6c39f;text-transform:uppercase;">${esc(d.badge)}</div>
    <div class="editable-text" style="font-family:'Cormorant Garamond',serif;font-size:${fnt(isTall && !isPortraitTall ? 44 : 52)}px;font-weight:700;line-height:1.02;color:#ffffff;">${esc(d.title)}</div>
    <div class="editable-text" style="font-size:${fnt(14)}px;color:rgba(245,242,236,0.85);">${esc(d.sub)}</div>
    <div style="background:rgba(245,242,236,0.06);border-left:2px solid #d6c39f;padding:${fs(12)}px ${fs(18)}px;display:flex;flex-direction:column;gap:${fs(6)}px;">
      ${d.feats.slice(0, 3).map(f => `<div class="editable-text" style="font-size:${fnt(13)}px;color:#f5f2ec;">• ${esc(f)}</div>`).join('')}
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;padding-top:${fs(8)}px;border-top:1px solid rgba(214,195,159,0.3);gap:${fs(10)}px;flex-wrap:wrap;">
      <span class="editable-text" style="font-family:'Cormorant Garamond',serif;font-size:${fnt(36)}px;font-weight:700;color:#d6c39f;">${esc(d.price)}</span>
      <span class="editable-text" style="font-size:${fnt(12)}px;color:rgba(245,242,236,0.85);">${esc(d.contact)}</span>
    </div>
  </div>
  <div style="width:${isTall ? '100%' : '45%'};height:${isTall ? (isPortraitTall ? '44%' : '46%') : '92%'};background:#f5f2ec;padding:${fs(12)}px;border-radius:999px 999px 8px 8px;box-sizing:border-box;">
    <div class="photo-panel" style="width:100%;height:100%;border-radius:999px 999px 4px 4px;${photoStyle(img)}"></div>
  </div>
</div>`;
            }
        },
        {
            id: 'ajans_tr_3',
            series: 'traverten',
            seriesLabel: 'Traverten & Orman Yeşili',
            name: 'İç Mekan Dergi Sayfası',
            fontPairing: 'Cormorant Garamond + Plus Jakarta Sans',
            defaultPhotos: ['assets/previews/kitchen.jpg', 'assets/previews/dining.jpg'],
            render: function(raw, dims) {
                const d = normalizeData(raw);
                const w = dims.w || 1920, h = dims.h || 1080;
                const isTall = h > w;
                const fs = (n) => unitPx(w, h, n);
                const fnt = (n) => fontPx(w, h, n);
                const img1 = (raw && raw.photo) || this.defaultPhotos[0];
                const img2 = (raw && raw.photo2) || this.defaultPhotos[1];
                return `
<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#f5f2ec;color:#1b2a26;font-family:'Plus Jakarta Sans',sans-serif;padding:${fs(34)}px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;gap:${fs(20)}px;">
  <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1b2a26;padding-bottom:${fs(12)}px;">
    <span class="editable-text" style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:${fnt(26)}px;color:#132b27;">Seçkin İç Mekanlar</span>
    <span class="editable-text" style="font-size:${fnt(12)}px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#6b5b3e;">${esc(d.badge)}</span>
  </div>
  <div style="flex:1;display:grid;grid-template-columns:${isTall ? '1fr' : '1.2fr 1fr'};grid-template-rows:${isTall ? '1fr 1fr' : '1fr'};gap:${fs(20)}px;min-height:0;">
    <div class="photo-panel" style="width:100%;height:100%;${photoStyle(img1)}border:1px solid rgba(27,42,38,0.16);"></div>
    <div style="display:flex;flex-direction:column;gap:${fs(14)}px;min-height:0;">
      <div class="photo-panel" style="flex:1;${photoStyle(img2)}border:1px solid rgba(27,42,38,0.16);"></div>
      <div style="background:#ffffff;border:1px solid rgba(27,42,38,0.15);padding:${fs(18)}px;">
        <div class="editable-text" style="font-family:'Cormorant Garamond',serif;font-size:${fnt(32)}px;font-weight:700;line-height:1.1;color:#132b27;margin-bottom:${fs(6)}px;">${esc(d.title)}</div>
        <div class="editable-text" style="font-size:${fnt(13)}px;color:#475569;margin-bottom:${fs(10)}px;">${esc(d.sub)}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #e2dfd7;padding-top:${fs(8)}px;gap:${fs(10)}px;flex-wrap:wrap;">
          <span class="editable-text" style="font-size:${fnt(24)}px;font-weight:800;color:#132b27;">${esc(d.price)}</span>
          <span class="editable-text" style="font-size:${fnt(11.5)}px;color:#6b5b3e;font-weight:600;">${esc(d.contact)}</span>
        </div>
      </div>
    </div>
  </div>
</div>`;
            }
        },
        {
            id: 'ajans_tr_4',
            series: 'traverten',
            seriesLabel: 'Traverten & Orman Yeşili',
            name: 'Spa & Rezidans Portföyü',
            fontPairing: 'Cinzel + Manrope',
            defaultPhotos: ['assets/previews/bathroom.jpg', 'assets/previews/bedroom.jpg'],
            render: function(raw, dims) {
                const d = normalizeData(raw);
                const w = dims.w || 1920, h = dims.h || 1080;
                const fs = (n) => unitPx(w, h, n);
                const fnt = (n) => fontPx(w, h, n);
                const img1 = (raw && raw.photo) || this.defaultPhotos[0];
                const img2 = (raw && raw.photo2) || this.defaultPhotos[1];
                return `
<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#0f231f;color:#f5f2ec;font-family:'Manrope',sans-serif;padding:${fs(34)}px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;">
  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:${fs(16)}px;">
    <div>
      <div class="editable-text" style="font-size:${fnt(11.5)}px;letter-spacing:0.22em;color:#d6c39f;margin-bottom:${fs(6)}px;">${esc(d.sub)}</div>
      <div class="editable-text" style="font-family:'Cinzel',serif;font-size:${fnt(40)}px;font-weight:700;line-height:1.1;color:#ffffff;">${esc(d.title)}</div>
    </div>
    <div class="editable-text" style="padding:${fs(8)}px ${fs(16)}px;border:1px solid #d6c39f;color:#d6c39f;font-size:${fnt(11.5)}px;letter-spacing:0.16em;white-space:nowrap;">${esc(d.badge)}</div>
  </div>
  <div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:${fs(18)}px;margin:${fs(18)}px 0;min-height:0;">
    <div class="photo-panel" style="width:100%;height:100%;border-radius:6px;${photoStyle(img1)}border:1px solid rgba(214,195,159,0.35);"></div>
    <div class="photo-panel" style="width:100%;height:100%;border-radius:6px;${photoStyle(img2)}border:1px solid rgba(214,195,159,0.35);"></div>
  </div>
  <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(214,195,159,0.32);padding-top:${fs(14)}px;gap:${fs(12)}px;flex-wrap:wrap;">
    <div class="editable-text" style="font-size:${fnt(13)}px;color:#e2e8f0;">${esc(d.feats.slice(0, 3).join('  •  '))}</div>
    <div style="text-align:right;white-space:nowrap;">
      <span class="editable-text" style="font-family:'Cinzel',serif;font-size:${fnt(30)}px;font-weight:700;color:#d6c39f;">${esc(d.price)}</span>
    </div>
  </div>
</div>`;
            }
        }
    ];

    // ------------------------------------------------------------
    // SERİ 3: İSVİÇRE MİMARİ GRİD & SVG PENCERE (Swiss Architectural)
    // ------------------------------------------------------------
    const SERIES_MI = [
        {
            id: 'ajans_mi_1',
            series: 'mimari',
            seriesLabel: 'İsviçre Mimari Grid',
            name: 'Çapraz Mimari Pencere',
            fontPairing: 'Syne + DM Sans',
            defaultPhotos: ['assets/previews/plaza.jpg'],
            render: function(raw, dims) {
                const d = normalizeData(raw);
                const w = dims.w || 1920, h = dims.h || 1080;
                const isTall = h >= w;
                const isPortraitTall = h > w * 1.15;
                const fs = (n) => unitPx(w, h, n);
                const fnt = (n) => fontPx(w, h, n);
                const img = (raw && raw.photo) || this.defaultPhotos[0];
                const stripeBg = "background-image:repeating-linear-gradient(135deg, rgba(15,23,42,0.04) 0px, rgba(15,23,42,0.04) 2px, transparent 2px, transparent 14px);";
                return `
<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#f8fafc;${stripeBg}color:#0f172a;font-family:'DM Sans',sans-serif;">
  <div class="photo-panel" style="position:absolute;right:0;top:0;width:${isTall ? '100%' : '62%'};height:${isTall ? (isPortraitTall ? '54%' : '50%') : '100%'};${photoStyle(img)}clip-path:${isTall ? 'polygon(0 0, 100% 0, 100% 88%, 0 100%)' : 'polygon(18% 0, 100% 0, 100% 100%, 0 100%)'};"></div>
  <div style="position:relative;z-index:2;width:${isTall ? '100%' : '46%'};height:${isTall ? (isPortraitTall ? '52%' : '54%') : '100%'};top:${isTall ? (isPortraitTall ? '48%' : '46%') : '0'};padding:${fs(isTall ? 28 : 38)}px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-evenly;">
    <div style="display:flex;align-items:center;gap:${fs(10)}px;">
      <span style="width:${fs(10)}px;height:${fs(10)}px;border-radius:50%;background:#0284c7;display:inline-block;"></span>
      <span class="editable-text" style="font-size:${fnt(12)}px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#0f172a;">${esc(d.badge)}</span>
    </div>
    <div>
      <div class="editable-text" style="font-family:'Syne',sans-serif;font-size:${fnt(isTall ? 40 : 46)}px;font-weight:800;line-height:0.98;letter-spacing:-0.02em;color:#0f172a;margin-bottom:${fs(10)}px;">${esc(d.title)}</div>
      <div class="editable-text" style="font-size:${fnt(14)}px;color:#475569;margin-bottom:${fs(12)}px;">${esc(d.sub)}</div>
      <div style="display:flex;flex-wrap:wrap;gap:${fs(8)}px;">
        ${d.feats.slice(0, 3).map(f => `<span class="editable-text" style="padding:${fs(6)}px ${fs(12)}px;background:#ffffff;border:1px solid #cbd5e1;border-radius:4px;font-size:${fnt(12)}px;font-weight:600;color:#1e293b;">${esc(f)}</span>`).join('')}
      </div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;border-top:2px solid #0f172a;padding-top:${fs(12)}px;gap:${fs(10)}px;">
      <div>
        <div style="font-size:${fnt(10.5)}px;color:#64748b;letter-spacing:0.14em;text-transform:uppercase;">FİYAT</div>
        <div class="editable-text" style="font-family:'Syne',sans-serif;font-size:${fnt(32)}px;font-weight:800;color:#0f172a;">${esc(d.price)}</div>
      </div>
      <div class="editable-text" style="font-size:${fnt(12)}px;color:#334155;font-weight:600;text-align:right;">${esc(d.contact)}</div>
    </div>
  </div>
</div>`;
            }
        },
        {
            id: 'ajans_mi_2',
            series: 'mimari',
            seriesLabel: 'İsviçre Mimari Grid',
            name: 'Bento Teknik Portföy',
            fontPairing: 'Syne + Inter',
            defaultPhotos: [
                'assets/previews/villa_white.jpg',
                'assets/horizontal_interior.jpg',
                'assets/previews/terrace.jpg'
            ],
            render: function(raw, dims) {
                const d = normalizeData(raw);
                const w = dims.w || 1920, h = dims.h || 1080;
                const isTall = h >= w;
                const fs = (n) => unitPx(w, h, n);
                const fnt = (n) => fontPx(w, h, n);
                const img1 = (raw && raw.photo) || this.defaultPhotos[0];
                const img2 = (raw && raw.photo2) || this.defaultPhotos[1];
                const img3 = (raw && raw.photo3) || this.defaultPhotos[2];
                return `
<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#f1f5f9;color:#0f172a;font-family:'Inter',sans-serif;padding:${fs(24)}px;box-sizing:border-box;display:grid;grid-template-columns:${isTall ? '1fr 1fr' : '1.35fr 1fr 0.9fr'};grid-template-rows:${isTall ? (h > w * 1.15 ? '1.3fr 0.85fr 0.85fr' : '1fr 0.72fr 0.78fr') : '1fr 1fr'};gap:${fs(14)}px;">
  <div class="photo-panel" style="grid-column:${isTall ? '1 / 3' : '1 / 2'};grid-row:${isTall ? '1 / 2' : '1 / 3'};border-radius:14px;${photoStyle(img1)}border:1px solid #cbd5e1;"></div>
  <div class="photo-panel" style="border-radius:14px;${photoStyle(img2)}border:1px solid #cbd5e1;"></div>
  <div class="photo-panel" style="border-radius:14px;${photoStyle(img3)}border:1px solid #cbd5e1;"></div>
  <div style="grid-column:${isTall ? '1 / 3' : '2 / 4'};background:#0f172a;color:#f8fafc;border-radius:14px;padding:${fs(22)}px ${fs(26)}px;display:flex;flex-direction:column;justify-content:space-evenly;">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:${fs(10)}px;flex-wrap:wrap;">
      <span class="editable-text" style="font-size:${fnt(11)}px;font-weight:700;letter-spacing:0.18em;color:#38bdf8;text-transform:uppercase;">${esc(d.badge)}</span>
      <span class="editable-text" style="font-size:${fnt(12)}px;color:#94a3b8;">${esc(d.sub)}</span>
    </div>
    <div class="editable-text" style="font-family:'Syne',sans-serif;font-size:${fnt(30)}px;font-weight:800;line-height:1.1;color:#ffffff;margin:${fs(6)}px 0;">${esc(d.title)}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(255,255,255,0.12);padding-top:${fs(10)}px;gap:${fs(12)}px;flex-wrap:wrap;">
      <span class="editable-text" style="font-size:${fnt(12)}px;color:#cbd5e1;">${esc(d.feats.slice(0, 2).join(' • '))}</span>
      <span class="editable-text" style="font-family:'Syne',sans-serif;font-size:${fnt(26)}px;font-weight:800;color:#fbbf24;white-space:nowrap;">${esc(d.price)}</span>
    </div>
  </div>
</div>`;
            }
        },
        {
            id: 'ajans_mi_3',
            series: 'mimari',
            seriesLabel: 'İsviçre Mimari Grid',
            name: 'Merkezi Perspektif Kadraj',
            fontPairing: 'DM Sans + Syne',
            defaultPhotos: ['assets/horizontal_interior.jpg'],
            render: function(raw, dims) {
                const d = normalizeData(raw);
                const w = dims.w || 1920, h = dims.h || 1080;
                const fs = (n) => unitPx(w, h, n);
                const fnt = (n) => fontPx(w, h, n);
                const img = (raw && raw.photo) || this.defaultPhotos[0];
                const gridCss = "background-image:linear-gradient(to right, rgba(15,23,42,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.06) 1px, transparent 1px);background-size:36px 36px;";
                return `
<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#ffffff;${gridCss}color:#0f172a;font-family:'DM Sans',sans-serif;padding:${fs(32)}px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;gap:${fs(18)}px;">
  <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:${fs(16)}px;flex-wrap:wrap;">
    <div>
      <div class="editable-text" style="font-size:${fnt(11.5)}px;font-weight:700;letter-spacing:0.2em;color:#0284c7;text-transform:uppercase;margin-bottom:${fs(4)}px;">${esc(d.badge)}</div>
      <div class="editable-text" style="font-family:'Syne',sans-serif;font-size:${fnt(38)}px;font-weight:800;line-height:1.05;color:#0f172a;">${esc(d.title)}</div>
    </div>
    <div style="text-align:right;">
      <div class="editable-text" style="font-family:'Syne',sans-serif;font-size:${fnt(32)}px;font-weight:800;color:#0f172a;white-space:nowrap;">${esc(d.price)}</div>
      <div class="editable-text" style="font-size:${fnt(12.5)}px;color:#475569;">${esc(d.sub)}</div>
    </div>
  </div>
  <div class="photo-panel" style="flex:1;width:100%;border-radius:16px;${photoStyle(img)}border:1px solid #cbd5e1;"></div>
  <div style="display:flex;justify-content:space-between;align-items:center;padding:${fs(12)}px ${fs(18)}px;background:#0f172a;color:#ffffff;border-radius:10px;font-size:${fnt(12.5)}px;gap:${fs(12)}px;flex-wrap:wrap;">
    <div style="display:flex;gap:${fs(18)}px;flex-wrap:wrap;">
      ${d.feats.slice(0, 3).map((f, i) => `<span class="editable-text" style="display:inline-flex;align-items:center;gap:6px;">${iconSvg(['area','bed','compass'][i % 3], '#38bdf8', fnt(14))} ${esc(f)}</span>`).join('')}
    </div>
    <span class="editable-text" style="font-weight:700;color:#38bdf8;white-space:nowrap;">${esc(d.contact)}</span>
  </div>
</div>`;
            }
        },
        {
            id: 'ajans_mi_4',
            series: 'mimari',
            seriesLabel: 'İsviçre Mimari Grid',
            name: 'Proje Lansman Vitrini',
            fontPairing: 'Syne + Plus Jakarta Sans',
            defaultPhotos: ['assets/previews/detached_house.jpg'],
            render: function(raw, dims) {
                const d = normalizeData(raw);
                const w = dims.w || 1920, h = dims.h || 1080;
                const fs = (n) => unitPx(w, h, n);
                const fnt = (n) => fontPx(w, h, n);
                const img = (raw && raw.photo) || this.defaultPhotos[0];
                return `
<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#0f172a;color:#ffffff;font-family:'Plus Jakarta Sans',sans-serif;">
  <div class="photo-panel" style="position:absolute;inset:0;${photoStyle(img)}"></div>
  <div style="position:absolute;inset:0;background:linear-gradient(115deg, rgba(15,23,42,0.92) 0%, rgba(15,23,42,0.72) 45%, rgba(15,23,42,0.18) 100%);pointer-events:none;"></div>
  <div style="position:relative;z-index:2;width:${h > w ? '100%' : '62%'};height:100%;padding:${fs(42)}px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;">
    <div style="display:inline-flex;align-items:center;gap:${fs(10)}px;align-self:flex-start;background:#0284c7;padding:${fs(7)}px ${fs(16)}px;border-radius:4px;">
      <span class="editable-text" style="font-size:${fnt(11.5)}px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ffffff;">${esc(d.badge)}</span>
    </div>
    <div>
      <div class="editable-text" style="font-size:${fnt(14)}px;font-weight:600;color:#38bdf8;margin-bottom:${fs(10)}px;">${esc(d.sub)}</div>
      <div class="editable-text" style="font-family:'Syne',sans-serif;font-size:${fnt(48)}px;font-weight:800;line-height:1.02;color:#ffffff;margin-bottom:${fs(18)}px;">${esc(d.title)}</div>
      <div style="display:flex;flex-direction:column;gap:${fs(8)}px;margin-bottom:${fs(22)}px;">
        ${d.feats.slice(0, 3).map(f => `<div class="editable-text" style="font-size:${fnt(14)}px;color:#e2e8f0;display:flex;align-items:center;gap:8px;">${iconSvg('arrow', '#38bdf8', fnt(14))} ${esc(f)}</div>`).join('')}
      </div>
    </div>
    <div style="display:flex;align-items:center;gap:${fs(20)}px;flex-wrap:wrap;">
      <span class="editable-text" style="background:#ffffff;color:#0f172a;padding:${fs(10)}px ${fs(20)}px;border-radius:6px;font-family:'Syne',sans-serif;font-size:${fnt(26)}px;font-weight:800;">${esc(d.price)}</span>
      <span class="editable-text" style="font-size:${fnt(13)}px;color:#cbd5e1;font-weight:600;">${esc(d.contact)}</span>
    </div>
  </div>
</div>`;
            }
        }
    ];

    const TEMPLATES = [].concat(SERIES_ED, SERIES_TR, SERIES_MI);

    window.AjansTemplates = {
        version: '1.0.0',
        googleFontsHref: GOOGLE_FONTS_HREF,
        series: [
            { id: 'all', name: 'Tüm Ajans Serileri', count: TEMPLATES.length },
            { id: 'editoryal', name: 'Alacakaranlık Editoryal', count: SERIES_ED.length },
            { id: 'traverten', name: 'Traverten & Orman Yeşili', count: SERIES_TR.length },
            { id: 'mimari', name: 'İsviçre Mimari Grid', count: SERIES_MI.length }
        ],
        templates: TEMPLATES,
        renderTemplate: function(templateOrId, data, dims) {
            const tpl = typeof templateOrId === 'string'
                ? TEMPLATES.find(t => t.id === templateOrId)
                : templateOrId;
            if (!tpl || typeof tpl.render !== 'function') return '';
            return tpl.render(data || {}, dims || { w: 1920, h: 1080 });
        }
    };
})(window);
