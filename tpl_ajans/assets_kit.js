/**
 * ============================================================
 * EMLAK STÜDYOM - AJANS FONT, İKON & VEKTÖR DOKU KİTİ (v1.0)
 * tpl_ajans/assets_kit.js
 *
 * Lisanslar:
 * - Font Çiftleri: Google Fonts SIL OFL 1.1
 * - Vektör İkonlar: MIT / ISC uyumlu minimal 24x24 çizgi SVG seti
 * - Geometrik Dokular & Pencere Maskeleri: MIT (pure CSS / SVG)
 * ============================================================
 */
(function(window) {
    'use strict';

    const FONT_PAIRINGS = [
        {
            id: 'pair_cormorant',
            name: 'Editoryal Prestij',
            headlineFont: 'Cormorant Garamond',
            bodyFont: 'Plus Jakarta Sans',
            license: 'SIL OFL 1.1',
            usage: 'Lüks Villa, Yalı, Boğaz & Sahil Portföyleri',
            headlineWeight: 700,
            sampleTag: 'ÖZEL KOLEKSİYON',
            sampleBody: '340 m² net kullanım alanı, müstakil yüzme havuzu ve kesintisiz koy manzaralı taş mimari.'
        },
        {
            id: 'pair_cinzel',
            name: 'Klasik Müstakil',
            headlineFont: 'Cinzel',
            bodyFont: 'Manrope',
            license: 'SIL OFL 1.1',
            usage: 'Traverten, Konak, Bahçeli Ev & Rezidans İlanları',
            headlineWeight: 700,
            sampleTag: 'SEÇKİN PORTFÖY',
            sampleBody: 'Doğal taş cephe, yüksek tavanlı galeri boşluğu ve dört mevsim güneş alan güney terası.'
        },
        {
            id: 'pair_bodoni',
            name: 'Dergi & Penthouse',
            headlineFont: 'Bodoni Moda',
            bodyFont: 'Inter',
            license: 'SIL OFL 1.1',
            usage: 'Penthouse, Lüks İç Mekan & Karanlık Tema Vitrinleri',
            headlineWeight: 800,
            sampleTag: 'MİMARİ SERİ',
            sampleBody: 'Panoramik cam cephe, akıllı ev otomasyonu ve özel teras lounge alanı ile eksiksiz konfor.'
        },
        {
            id: 'pair_syne',
            name: 'İsviçre Modern Proje',
            headlineFont: 'Syne',
            bodyFont: 'DM Sans',
            license: 'SIL OFL 1.1',
            usage: 'Yeni Proje Lansmanı, Ticari Plaza & Arsa İlanları',
            headlineWeight: 800,
            sampleTag: 'PROJE LANSMANI',
            sampleBody: 'İmarlı köşe parsel, yüksek emsal avantajı ve ana arterlere doğrudan cephe konum.'
        }
    ];

    const VECTOR_ICONS = [
        { id: 'villa', name: 'Müstakil Villa', category: 'Yapı', body: '<path d="M3 10.5L12 4l9 6.5"/><path d="M5 9.5V20h14V9.5"/><path d="M9.5 20v-5.5h5V20"/><path d="M9 11h2M13 11h2"/>' },
        { id: 'apartment', name: 'Rezidans', category: 'Yapı', body: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10 21v-3h4v3"/>' },
        { id: 'parcel', name: 'Arsa & Parsel', category: 'Arazi', body: '<polygon points="4 7 15 4 20 14 7 20 4 7"/><circle cx="4" cy="7" r="1.2"/><circle cx="15" cy="4" r="1.2"/><circle cx="20" cy="14" r="1.2"/><circle cx="7" cy="20" r="1.2"/>' },
        { id: 'pin', name: 'Konum Pini', category: 'Konum', body: '<path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>' },
        { id: 'compass', name: 'Cephe & Yön', category: 'Konum', body: '<circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/>' },
        { id: 'sun', name: 'Güneşlenme', category: 'Konum', body: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>' },
        { id: 'sea', name: 'Deniz Manzarası', category: 'Çevre', body: '<path d="M2 15c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><path d="M2 19c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><circle cx="12" cy="8" r="3"/><path d="M4 11h16"/>' },
        { id: 'pool', name: 'Yüzme Havuzu', category: 'Olanak', body: '<path d="M2 18c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><path d="M7 15V6a2 2 0 0 1 4 0"/><path d="M14 15V6a2 2 0 0 1 4 0"/><path d="M7 10h7M7 13h7"/>' },
        { id: 'garden', name: 'Bahçe & Peyzaj', category: 'Çevre', body: '<path d="M12 21v-8"/><path d="M12 13c-3.5 0-6-2.5-6-5.5C6 4.5 9 3 12 3s6 1.5 6 4.5c0 3-2.5 5.5-6 5.5z"/><path d="M5 21h14"/>' },
        { id: 'area', name: 'Metrekare', category: 'Ölçü', body: '<path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4"/><rect x="8" y="8" width="8" height="8"/>' },
        { id: 'ruler', name: 'Cephe Ölçüsü', category: 'Ölçü', body: '<path d="M3 15L15 3l6 6-12 12H3v-6z"/><path d="M8 10l2 2M11 7l2 2"/>' },
        { id: 'floorplan', name: 'Kat Planı', category: 'Ölçü', body: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 10h9v11M12 6h9M16 10v5h5"/>' },
        { id: 'bed', name: 'Yatak Odası', category: 'İç Mekan', body: '<path d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 14h18M7 9V6h4v3"/>' },
        { id: 'bath', name: 'Banyo & Spa', category: 'İç Mekan', body: '<path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3z"/><path d="M6 12V6a2 2 0 0 1 4 0"/><path d="M7 19l-1 2M17 19l1 2"/>' },
        { id: 'kitchen', name: 'Ada Mutfak', category: 'İç Mekan', body: '<rect x="3" y="10" width="18" height="10" rx="1"/><path d="M3 14h18M7 10V5h10v5M9 17h6"/>' },
        { id: 'terrace', name: 'Teras & Balkon', category: 'İç Mekan', body: '<path d="M4 20h16M5 20v-7h14v7M9 13v7M15 13v7"/><path d="M7 9l5-5 5 5"/>' },
        { id: 'parking', name: 'Kapalı Otopark', category: 'Olanak', body: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 16V8h3.5a2.5 2.5 0 0 1 0 5H9"/>' },
        { id: 'elevator', name: 'Asansör', category: 'Olanak', body: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M10 9l2-2 2 2M10 15l2 2 2-2"/>' },
        { id: 'security', name: 'Güvenlik 7/24', category: 'Olanak', body: '<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z"/><path d="M9.5 12l1.8 1.8 3.5-3.8"/>' },
        { id: 'thermo', name: 'Yerden Isıtma', category: 'Olanak', body: '<path d="M14 14.76V5a2 2 0 1 0-4 0v9.76a4 4 0 1 0 4 0z"/><circle cx="12" cy="17" r="1.2"/>' },
        { id: 'solar', name: 'Güneş Enerjisi', category: 'Olanak', body: '<polygon points="4 16 7 8 17 8 20 16 4 16"/><path d="M12 8v8M8.5 12h7M12 16v4M8 20h8"/>' },
        { id: 'deed', name: 'Kat Mülkiyeti', category: 'Resmi', body: '<path d="M7 3h7l5 5v13H7V3z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>' },
        { id: 'key', name: 'Hemen Teslim', category: 'Resmi', body: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M18 5l2 2"/>' },
        { id: 'price', name: 'Yatırım Değeri', category: 'Resmi', body: '<path d="M4 17l6-6 4 4 6-8"/><path d="M15 7h5v5"/>' },
        { id: 'transit', name: 'Metro & Ulaşım', category: 'Konum', body: '<rect x="6" y="4" width="12" height="13" rx="3"/><path d="M6 11h12M9 17l-2 4M15 17l2 4"/><circle cx="9" cy="14" r="0.8"/><circle cx="15" cy="14" r="0.8"/>' },
        { id: 'highway', name: 'Ana Yol Cephe', category: 'Konum', body: '<path d="M6 20L9 4M18 20L15 4M12 7v2M12 12v2M12 17v2"/>' },
        { id: 'phone', name: 'Danışman Tel', category: 'İletişim', body: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>' },
        { id: 'video360', name: 'Drone & Video', category: 'Medya', body: '<rect x="3" y="7" width="13" height="10" rx="2"/><polygon points="16 10 21 7 21 17 16 14 16 10"/>' },
        { id: 'camera', name: 'Fotoğraf Çekimi', category: 'Medya', body: '<path d="M4 8h3l2-3h6l2 3h3v11H4V8z"/><circle cx="12" cy="13" r="3"/>' },
        { id: 'star', name: 'Lüks Seri', category: 'Vurgu', body: '<polygon points="12 3 14.8 8.8 21 9.7 16.5 14 17.6 20.2 12 17.2 6.4 20.2 7.5 14 3 9.7 9.2 8.8 12 3"/>' },
        { id: 'layers', name: 'Kat Sayısı', category: 'Yapı', body: '<polygon points="12 4 3 9 12 14 21 9 12 4"/><path d="M3 13.5l9 5 9-5M3 18l9 5 9-5"/>' },
        { id: 'arrow', name: 'Detay Oku', category: 'Vurgu', body: '<path d="M5 12h14M13 6l6 6-6 6"/>' }
    ];

    const VECTOR_PATTERNS = [
        {
            id: 'pat_arch_grid',
            name: 'Mimari Teknik Izgara',
            theme: 'light',
            license: 'MIT CSS Vektör',
            cssBg: 'background-color:#ffffff;background-image:linear-gradient(to right, rgba(15,23,42,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.08) 1px, transparent 1px);background-size:28px 28px;'
        },
        {
            id: 'pat_gold_dots',
            name: 'Şampanya Altın Nokta Matrisi',
            theme: 'dark',
            license: 'MIT CSS Vektör',
            cssBg: 'background-color:#0b1320;background-image:radial-gradient(rgba(212,175,55,0.34) 1.25px, transparent 1.25px);background-size:20px 20px;'
        },
        {
            id: 'pat_emerald_lines',
            name: 'Orman Yeşili Dikey Şerit',
            theme: 'dark',
            license: 'MIT CSS Vektör',
            cssBg: 'background-color:#132b27;background-image:repeating-linear-gradient(90deg, rgba(214,195,159,0.12) 0px, rgba(214,195,159,0.12) 1px, transparent 1px, transparent 26px);'
        },
        {
            id: 'pat_swiss_diag',
            name: 'İsviçre Diyagonal Çizgi',
            theme: 'light',
            license: 'MIT CSS Vektör',
            cssBg: 'background-color:#f8fafc;background-image:repeating-linear-gradient(135deg, rgba(15,23,42,0.08) 0px, rgba(15,23,42,0.08) 1.5px, transparent 1.5px, transparent 14px);'
        },
        {
            id: 'pat_blueprint',
            name: 'İmar Planı Blueprint',
            theme: 'dark',
            license: 'MIT CSS Vektör',
            cssBg: 'background-color:#0f2942;background-image:linear-gradient(rgba(56,189,248,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.18) 1px, transparent 1px), linear-gradient(rgba(56,189,248,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.07) 1px, transparent 1px);background-size:48px 48px, 48px 48px, 12px 12px, 12px 12px;'
        },
        {
            id: 'pat_travertine',
            name: 'Traverten Çapraz Doku',
            theme: 'light',
            license: 'MIT CSS Vektör',
            cssBg: 'background-color:#f5f2ec;background-image:linear-gradient(30deg, rgba(107,91,62,0.07) 12%, transparent 12.5%, transparent 87%, rgba(107,91,62,0.07) 87.5%), linear-gradient(150deg, rgba(107,91,62,0.07) 12%, transparent 12.5%, transparent 87%, rgba(107,91,62,0.07) 87.5%);background-size:28px 48px;'
        },
        {
            id: 'mask_arch',
            name: 'Mimari Kemer Pencere Maskesi',
            theme: 'light',
            license: 'MIT SVG / Clip-Path',
            maskClip: 'inset(0 round 999px 999px 10px 10px)',
            photo: 'assets/previews/detached_house.jpg'
        },
        {
            id: 'mask_diag',
            name: 'Çapraz Poligon Pencere Maskesi',
            theme: 'light',
            license: 'MIT SVG / Clip-Path',
            maskClip: 'polygon(18% 0, 100% 0, 82% 100%, 0 100%)',
            photo: 'assets/previews/plaza.jpg'
        },
        {
            id: 'mask_stepped',
            name: 'Basamaklı Köşe Pencere Maskesi',
            theme: 'light',
            license: 'MIT SVG / Clip-Path',
            maskClip: 'polygon(0 0, 85% 0, 100% 18%, 100% 100%, 15% 100%, 0 82%)',
            photo: 'assets/previews/villa_white.jpg'
        },
        {
            id: 'mask_pentagon',
            name: 'Beşgen Çatı Kadraj Maskesi',
            theme: 'light',
            license: 'MIT SVG / Clip-Path',
            maskClip: 'polygon(50% 4%, 96% 36%, 82% 96%, 18% 96%, 4% 36%)',
            photo: 'assets/bodrum_luxury_villa.jpg'
        }
    ];

    window.AjansAssetsKit = {
        fontPairings: FONT_PAIRINGS,
        vectorIcons: VECTOR_ICONS,
        vectorPatterns: VECTOR_PATTERNS,
        buildIconSvg: function(iconObj, color, sizePx) {
            const c = color || 'currentColor';
            const s = sizePx || 24;
            return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${iconObj.body}</svg>`;
        }
    };
})(window);
