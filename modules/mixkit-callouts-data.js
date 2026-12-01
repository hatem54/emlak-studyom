/**
 * Ajans Seviye Dinamik Emlak Callout Şablon Kütüphanesi (54 Özgün Tasarım)
 * 17 Farklı Mimari Geometri + 8 Karışık Ok Yönü (bl, br, down, left, right, tl, tr, up)
 * + 6 Çizgi Biçimi + 6 Ok Ucu — Panel ve Tuval %100 Birebir Uyumlu
 * modules/mixkit-callouts-data.js
 */
(function (window) {
    'use strict';

    const ICONS = {
        pin: '<path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/>',
        ruler: '<path d="M3 7h18v10H3V7zm3 2v4m3-4v2m3-2v4m3-4v2m3-2v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
        home: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
        tag: '<path d="M12 2L20 10l-8 8-8-8V2h8z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="7.5" cy="6.5" r="1.3"/>',
        compass: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><polygon points="15,9 13,13 9,15 11,11"/>',
        layers: '<polygon points="12,3 21,8 12,13 3,8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 12.5l9 5 9-5M3 16.5l9 5 9-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
        key: '<circle cx="8" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 12h9m-3 0v3m-3-3v2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
        camera: '<rect x="3" y="6" width="13" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><polygon points="16,10 21,7 21,17 16,14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
        phone: '<path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24c1.12.37 2.33.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.6 21 3 13.4 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.27.2 2.48.57 3.6a1 1 0 0 1-.25 1l-2.22 2.2z" fill="none" stroke="currentColor" stroke-width="1.8"/>',
        shield: '<path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
        star: '<polygon points="12,3 14.9,8.8 21.3,9.7 16.6,14.2 17.7,20.6 12,17.5 6.3,20.6 7.4,14.2 2.7,9.7 9.1,8.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
        arrowUpRight: '<path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
    };

    // Yön presetleri: bl (sol-alt), down (aşağı), br (sağ-alt), left (sola), right (sağa), tl (sol-üst), tr (sağ-üst), up (yukarı)
    const TEMPLATES = [
        // ============================================================
        // 1) MİXKİT TEMEL AJANS ARKETİPLERİ (4 ÖZGÜN MİMARİ)
        // ============================================================
        {
            id: 'MK01', group: 'mixkit', dir: 'bl', name: 'Mixkit 622 · Kesik Pahlı Mat Kart',
            shape: 'chamfer-tag', icon: 'pin',
            badge: 'KONUM', title: 'SAPANCA GÖLÜ', subtitle: 'Yürüme mesafesi',
            bgColor: '#0f172a', bgOpacity: 92, accentColor: '#38bdf8', textColor: '#f8fafc',
            borderColor: '#38bdf8', borderWidth: 1.5, leaderStyle: 'elbow', tipStyle: 'ring',
            radius: 4, fontSize: 15, defaultW: 225, defaultH: 64,
            keywords: 'mixkit 622 pahli kesik kose mat gol konum'
        },
        {
            id: 'MK02', group: 'mixkit', dir: 'down', name: 'Mixkit 623 · Saf Çizgi & Nokta',
            shape: 'editorial-underline', icon: '',
            badge: '', title: 'TREN YOLU', subtitle: 'İstasyona 350 m',
            bgColor: '#ffffff', bgOpacity: 0, accentColor: '#0284c7', textColor: '#0f172a',
            borderColor: '#0284c7', borderWidth: 1.5, leaderStyle: 'straight', tipStyle: 'dot', bottomRule: true,
            radius: 0, fontSize: 15, defaultW: 190, defaultH: 46,
            keywords: 'mixkit 623 tek nokta sade alt cizgi tren asagi'
        },
        {
            id: 'MK03', group: 'mixkit', dir: 'br', name: 'Mixkit 624 · Çift Paralel Teknik',
            shape: 'double-parallel', icon: '',
            badge: 'ANA ARTER', title: 'ANAYOLA CEPHE', subtitle: '45 m Yola Cepheli',
            bgColor: '#ffffff', bgOpacity: 0, accentColor: '#d97706', textColor: '#0f172a',
            borderColor: '#d97706', borderWidth: 1.5, leaderStyle: 'double', tipStyle: 'ring', bottomRule: true,
            radius: 0, fontSize: 15, defaultW: 210, defaultH: 54,
            keywords: 'mixkit 624 cift paralel cizgi double line sag'
        },
        {
            id: 'MK04', group: 'mixkit', dir: 'right', name: 'Mixkit 835 · Sol Bloklu Kurumsal',
            shape: 'split-badge', icon: 'compass',
            badge: '', title: 'MERKEZİ LOKASYON', subtitle: 'Ana Cadde Üzeri',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#0284c7', textColor: '#0f172a',
            borderColor: '#0284c7', borderWidth: 1.5, leaderStyle: 'step-z', tipStyle: 'arrow',
            radius: 8, fontSize: 14, defaultW: 230, defaultH: 58,
            keywords: 'mixkit 835 kurumsal mavi split blok saga'
        },

        // ============================================================
        // 2) KONUM & ÇEVRE ULAŞIM (10 FARKLI TASARIM & KARIŞIK YÖNLER)
        // ============================================================
        {
            id: 'MK05', group: 'konum', dir: 'left', name: 'Madalyon İkonlu Kapsül',
            shape: 'pill-capsule', icon: 'pin',
            badge: '', title: 'SAPANCA GÖLÜ', subtitle: '2 Dakika Yürüyüş',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#0ea5e9', textColor: '#0f172a',
            borderColor: '#0ea5e9', borderWidth: 1.4, leaderStyle: 'straight', tipStyle: 'ring',
            radius: 999, fontSize: 14, defaultW: 225, defaultH: 52,
            keywords: 'kapsul pill yuvarlak gol sahil konum sola'
        },
        {
            id: 'MK06', group: 'konum', dir: 'down', name: 'HUD Köşe Parantezli Hedef',
            shape: 'hud-brackets', icon: 'compass',
            badge: 'HEDEF NOKTA', title: 'ANAYOLA CEPHE', subtitle: 'Çift Yönlü Giriş',
            bgColor: '#0f172a', bgOpacity: 78, accentColor: '#f59e0b', textColor: '#ffffff',
            borderColor: '#f59e0b', borderWidth: 1.6, leaderStyle: 'dashed-tech', tipStyle: 'diamond',
            radius: 2, fontSize: 14, defaultW: 220, defaultH: 62,
            keywords: 'hud kose parantez anayol hedef asagi'
        },
        {
            id: 'MK07', group: 'konum', dir: 'tr', name: 'Kırlangıç Bayrak Şerit',
            shape: 'ribbon-tail', icon: 'arrowUpRight',
            badge: '', title: 'METRO İSTASYONU', subtitle: '400 Metre Mesafe',
            bgColor: '#1e3a8a', bgOpacity: 94, accentColor: '#3b82f6', textColor: '#ffffff',
            borderColor: '#3b82f6', borderWidth: 1.4, leaderStyle: 'elbow', tipStyle: 'arrow',
            radius: 4, fontSize: 14, defaultW: 225, defaultH: 54,
            keywords: 'kurdele bayrak kirlangic serit metro sag ust'
        },
        {
            id: 'MK08', group: 'konum', dir: 'bl', name: 'Dış Taşan İkonlu Cam Kart',
            shape: 'floating-halo-pill', icon: 'pin',
            badge: 'SAHİL', title: 'DENİZE SIFIR', subtitle: 'Özel İskele & Plaj',
            bgColor: '#0f172a', bgOpacity: 82, accentColor: '#38bdf8', textColor: '#ffffff',
            borderColor: '#38bdf8', borderWidth: 1.4, leaderStyle: 'curve', tipStyle: 'chevron',
            radius: 12, fontSize: 14, defaultW: 220, defaultH: 58,
            keywords: 'floating madalyon cam buzlu deniz sahil'
        },
        {
            id: 'MK09', group: 'konum', dir: 'right', name: 'Üstten Sekmeli Klasör Etiketi',
            shape: 'floating-tab', icon: '',
            badge: 'MERKEZ', title: 'ŞEHİR MERKEZİ', subtitle: '5 Dk Sürüş Mesafesi',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#0f172a', textColor: '#0f172a',
            borderColor: '#0f172a', borderWidth: 1.4, leaderStyle: 'elbow', tipStyle: 'square',
            radius: 8, fontSize: 14, defaultW: 215, defaultH: 58,
            keywords: 'sekme tab ust etiket sehir merkez saga'
        },
        {
            id: 'MK10', group: 'konum', dir: 'tl', name: 'Dikey Direkli Bayrak Notu',
            shape: 'vertical-stem', icon: '',
            badge: 'ÇEVRE', title: 'AVM & MARKETLER', subtitle: '300 m Yürüyüş',
            bgColor: '#ffffff', bgOpacity: 90, accentColor: '#0ea5e9', textColor: '#0f172a',
            borderColor: '#0ea5e9', borderWidth: 1.5, leaderStyle: 'straight', tipStyle: 'dot',
            radius: 6, fontSize: 14, defaultW: 205, defaultH: 54,
            keywords: 'dikey direk bayrak sade avm sol ust'
        },
        {
            id: 'MK11', group: 'konum', dir: 'br', name: 'İsviçre Tipografi Çift Ray',
            shape: 'dual-bar-swiss', icon: '',
            badge: '', title: 'EĞİTİM & SAĞLIK', subtitle: 'Okul & Hastane 4 Dk',
            bgColor: '#ffffff', bgOpacity: 92, accentColor: '#059669', textColor: '#0f172a',
            borderColor: '#059669', borderWidth: 1.5, leaderStyle: 'double', tipStyle: 'dot', bottomRule: true,
            radius: 2, fontSize: 14, defaultW: 210, defaultH: 52,
            keywords: 'swiss dual bar cift ray okul hastane sag alt'
        },
        {
            id: 'MK12', group: 'konum', dir: 'up', name: 'Dinamik Chevron Şerit',
            shape: 'chevron-step', icon: 'arrowUpRight',
            badge: '', title: 'TEM GİŞELERİ', subtitle: '3 Dakika Bağlantı',
            bgColor: '#18181b', bgOpacity: 94, accentColor: '#d97706', textColor: '#ffffff',
            borderColor: '#d97706', borderWidth: 1.5, leaderStyle: 'straight', tipStyle: 'chevron',
            radius: 0, fontSize: 14, defaultW: 225, defaultH: 54,
            keywords: 'chevron kademe ok otoyol tem yukari'
        },
        {
            id: 'MK13', group: 'konum', dir: 'right', name: 'Elmas Düğümlü Çevre Kartı',
            shape: 'diamond-node', icon: 'compass',
            badge: 'LOJİSTİK', title: 'HAVALİMANI', subtitle: '20 Dk Direkt Ulaşım',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#2563eb', textColor: '#0f172a',
            borderColor: '#2563eb', borderWidth: 1.4, leaderStyle: 'straight', tipStyle: 'diamond',
            radius: 8, fontSize: 14, defaultW: 220, defaultH: 56,
            keywords: 'elmas diamond havalimani ulasim saga'
        },
        {
            id: 'MK14', group: 'konum', dir: 'down', name: 'Zümrüt Aurora Doğa Yönü',
            shape: 'gradient-aurora', icon: 'star',
            badge: 'DOĞA', title: 'ORMAN MANZARASI', subtitle: 'Kesintisiz Yeşil Alan',
            bgColor: '#064e3b', bgOpacity: 90, accentColor: '#10b981', textColor: '#ecfdf5',
            borderColor: '#10b981', borderWidth: 1.4, leaderStyle: 'straight', tipStyle: 'arrow',
            radius: 12, fontSize: 14, defaultW: 225, defaultH: 58,
            keywords: 'aurora orman doga yesil manzara asagi'
        },

        // ============================================================
        // 3) ARSA, PARSEL & İMAR BİLGİSİ (10 FARKLI TASARIM)
        // ============================================================
        {
            id: 'MK15', group: 'arsa', dir: 'down', name: 'Altın Köşe Pahlı İmar',
            shape: 'chamfer-tag', icon: 'layers',
            badge: 'İMARLI ARSA', title: '1.250 m² ARSA', subtitle: 'Müstakil Tapulu',
            bgColor: '#0f172a', bgOpacity: 94, accentColor: '#d97706', textColor: '#ffffff',
            borderColor: '#d97706', borderWidth: 1.5, leaderStyle: 'elbow', tipStyle: 'diamond',
            radius: 2, fontSize: 15, defaultW: 230, defaultH: 62,
            keywords: 'imarli arsa m2 altin pahli asagi'
        },
        {
            id: 'MK16', group: 'arsa', dir: 'left', name: 'CAD Ölçü Kumpas Çerçevesi',
            shape: 'cad-caliper', icon: 'ruler',
            badge: 'KADASTRO', title: 'ADA 120 / PARSEL 7', subtitle: 'Resmî Sınır Çizgisi',
            bgColor: '#082f49', bgOpacity: 92, accentColor: '#0284c7', textColor: '#f0f9ff',
            borderColor: '#0284c7', borderWidth: 1.4, leaderStyle: 'dashed-tech', tipStyle: 'square',
            radius: 2, fontSize: 14, defaultW: 235, defaultH: 60,
            keywords: 'cad kumpas olcu ada parsel sola'
        },
        {
            id: 'MK17', group: 'arsa', dir: 'br', name: 'Çentikli Mimari Bilet',
            shape: 'corner-notch-ticket', icon: 'layers',
            badge: 'EMSAL', title: 'TAKS 0.30 • KAKS 0.90', subtitle: '3 Kat Konut İmarlı',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#0f172a', textColor: '#0f172a',
            borderColor: '#0f172a', borderWidth: 1.4, leaderStyle: 'step-z', tipStyle: 'square',
            radius: 0, fontSize: 14, defaultW: 235, defaultH: 60,
            keywords: 'centikli bilet taks kaks emsal sag alt'
        },
        {
            id: 'MK18', group: 'arsa', dir: 'right', name: 'Sol İkon Bloklu Köşe Parsel',
            shape: 'split-badge', icon: 'arrowUpRight',
            badge: '', title: 'KÖŞE PARSEL', subtitle: 'İki Yola Cepheli',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#ea580c', textColor: '#0f172a',
            borderColor: '#ea580c', borderWidth: 1.5, leaderStyle: 'straight', tipStyle: 'arrow',
            radius: 8, fontSize: 15, defaultW: 225, defaultH: 58,
            keywords: 'kose parsel split blok saga'
        },
        {
            id: 'MK19', group: 'arsa', dir: 'bl', name: 'Çift Hatlı Cephe Cetveli',
            shape: 'double-parallel', icon: 'ruler',
            badge: '', title: '34.50 m CEPHE', subtitle: 'Asfalt Yol Genişliği',
            bgColor: '#ffffff', bgOpacity: 0, accentColor: '#0284c7', textColor: '#0f172a',
            borderColor: '#0284c7', borderWidth: 1.5, leaderStyle: 'double', tipStyle: 'arrow', bottomRule: true,
            radius: 0, fontSize: 15, defaultW: 215, defaultH: 48,
            keywords: 'cephe metre olcu cetvel cift hat'
        },
        {
            id: 'MK20', group: 'arsa', dir: 'tr', name: 'Zeytin & Toprak Arazi Bayrağı',
            shape: 'ribbon-tail', icon: 'compass',
            badge: '', title: '5.400 m² TARLA', subtitle: 'Yolu & Suyu Hazır',
            bgColor: '#14532d', bgOpacity: 94, accentColor: '#16a34a', textColor: '#f7fee7',
            borderColor: '#16a34a', borderWidth: 1.4, leaderStyle: 'elbow', tipStyle: 'dot',
            radius: 4, fontSize: 14, defaultW: 225, defaultH: 54,
            keywords: 'tarla arazi bayrak yesil sag ust'
        },
        {
            id: 'MK21', group: 'arsa', dir: 'down', name: 'Sekmeli Tapu Kartı',
            shape: 'floating-tab', icon: 'key',
            badge: 'RESMİ TAPU', title: 'TEK TAPU / HAZIR', subtitle: 'Satışa Engel Yok',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#059669', textColor: '#0f172a',
            borderColor: '#059669', borderWidth: 1.4, leaderStyle: 'straight', tipStyle: 'chevron',
            radius: 8, fontSize: 14, defaultW: 225, defaultH: 58,
            keywords: 'tapu sekme mustakil anahtar asagi'
        },
        {
            id: 'MK22', group: 'arsa', dir: 'up', name: 'L-Parantez Yatırım Radarı',
            shape: 'hud-brackets', icon: 'star',
            badge: 'YATIRIM', title: 'KAT KARŞILIĞI', subtitle: 'Yüksek Emsal Avantajı',
            bgColor: '#1c1917', bgOpacity: 82, accentColor: '#ca8a04', textColor: '#fefce8',
            borderColor: '#ca8a04', borderWidth: 1.5, leaderStyle: 'straight', tipStyle: 'diamond',
            radius: 2, fontSize: 14, defaultW: 225, defaultH: 60,
            keywords: 'kat karsiligi parantez yukari'
        },
        {
            id: 'MK23', group: 'arsa', dir: 'left', name: 'Kapsül Ticari İmar',
            shape: 'pill-capsule', icon: 'layers',
            badge: '', title: 'TİCARİ İMARLI', subtitle: 'Ana Cadde Üzeri',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#4f46e5', textColor: '#0f172a',
            borderColor: '#4f46e5', borderWidth: 1.4, leaderStyle: 'curve', tipStyle: 'dot',
            radius: 999, fontSize: 14, defaultW: 225, defaultH: 52,
            keywords: 'ticari imar kapsul mor sola'
        },
        {
            id: 'MK24', group: 'arsa', dir: 'br', name: 'Minimal Nokta & Çizgi Sınır',
            shape: 'minimal-dot-line', icon: '',
            badge: '', title: 'PARSEL SINIRI', subtitle: 'Köşe Kazık Noktası',
            bgColor: '#ffffff', bgOpacity: 0, accentColor: '#ea580c', textColor: '#0f172a',
            borderColor: '#ea580c', borderWidth: 1.5, leaderStyle: 'dashed-tech', tipStyle: 'square', bottomRule: true,
            radius: 0, fontSize: 14, defaultW: 195, defaultH: 46,
            keywords: 'sinir kazik parsel kesik sag alt'
        },

        // ============================================================
        // 4) KONUT & PROJE ÖZELLİKLERİ (10 FARKLI TASARIM)
        // ============================================================
        {
            id: 'MK25', group: 'konut', dir: 'bl', name: 'İkon Bloklu Konut Kartı',
            shape: 'split-badge', icon: 'home',
            badge: '', title: '3+1 GENİŞ DAİRE', subtitle: '145 m² Net Kullanım',
            bgColor: '#0f172a', bgOpacity: 94, accentColor: '#0284c7', textColor: '#ffffff',
            borderColor: '#0284c7', borderWidth: 1.4, leaderStyle: 'elbow', tipStyle: 'dot',
            radius: 8, fontSize: 15, defaultW: 230, defaultH: 58,
            keywords: '3+1 daire konut ev split blok'
        },
        {
            id: 'MK26', group: 'konut', dir: 'down', name: 'Kumpas Metrekare Planı',
            shape: 'cad-caliper', icon: 'ruler',
            badge: 'ALAN PLANI', title: '165 m² BRÜT', subtitle: '140 m² Net Ferah Plan',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#0284c7', textColor: '#0f172a',
            borderColor: '#0284c7', borderWidth: 1.4, leaderStyle: 'straight', tipStyle: 'square',
            radius: 4, fontSize: 14, defaultW: 230, defaultH: 58,
            keywords: 'metrekare net brut kumpas asagi'
        },
        {
            id: 'MK27', group: 'konut', dir: 'right', name: 'Buzlu Cam Yüzen İkon',
            shape: 'floating-halo-pill', icon: 'home',
            badge: 'DIŞ ALAN', title: 'GENİŞ TERAS', subtitle: '35 m² Açık Yaşam Alanı',
            bgColor: '#0f172a', bgOpacity: 74, accentColor: '#0ea5e9', textColor: '#ffffff',
            borderColor: '#0ea5e9', borderWidth: 1.4, leaderStyle: 'curve', tipStyle: 'ring',
            radius: 12, fontSize: 14, defaultW: 225, defaultH: 58,
            keywords: 'teras balkon buzlu cam saga'
        },
        {
            id: 'MK28', group: 'konut', dir: 'tl', name: 'Elmas Düğümlü İç Mekan',
            shape: 'diamond-node', icon: 'star',
            badge: '', title: 'EBEVEYN SÜİTİ', subtitle: 'Özel Banyo & Giyinme',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#7c3aed', textColor: '#0f172a',
            borderColor: '#7c3aed', borderWidth: 1.4, leaderStyle: 'elbow', tipStyle: 'diamond',
            radius: 10, fontSize: 14, defaultW: 225, defaultH: 56,
            keywords: 'ebeveyn banyo giyinme sol ust'
        },
        {
            id: 'MK29', group: 'konut', dir: 'br', name: 'Pahlı Akıllı Ev HUD',
            shape: 'chamfer-tag', icon: 'shield',
            badge: 'AKILLI EV', title: 'OTOMASYON SİSTEMİ', subtitle: 'Uzaktan Kontrol Paneli',
            bgColor: '#09090b', bgOpacity: 94, accentColor: '#0891b2', textColor: '#ecfeff',
            borderColor: '#0891b2', borderWidth: 1.5, leaderStyle: 'dashed-tech', tipStyle: 'arrow',
            radius: 2, fontSize: 14, defaultW: 230, defaultH: 60,
            keywords: 'akilli ev otomasyon sag alt'
        },
        {
            id: 'MK30', group: 'konut', dir: 'down', name: 'Dikey Çubuk Konfor Notu',
            shape: 'vertical-stem', icon: '',
            badge: 'KONFOR', title: 'YERDEN ISITMA', subtitle: 'Bireysel Kombi Sistem',
            bgColor: '#ffffff', bgOpacity: 90, accentColor: '#ea580c', textColor: '#0f172a',
            borderColor: '#ea580c', borderWidth: 1.5, leaderStyle: 'straight', tipStyle: 'dot',
            radius: 4, fontSize: 14, defaultW: 205, defaultH: 52,
            keywords: 'yerden isitma dikey cubuk asagi'
        },
        {
            id: 'MK31', group: 'konut', dir: 'left', name: 'Çentikli Bilet Otopark',
            shape: 'corner-notch-ticket', icon: 'shield',
            badge: '', title: '2 ARAÇLIK OTOPARK', subtitle: 'Asansörlü Kapalı Alan',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#334155', textColor: '#0f172a',
            borderColor: '#334155', borderWidth: 1.4, leaderStyle: 'step-z', tipStyle: 'arrow',
            radius: 0, fontSize: 14, defaultW: 225, defaultH: 58,
            keywords: 'otopark garaj bilet sola'
        },
        {
            id: 'MK32', group: 'konut', dir: 'right', name: 'Kalkan İkonlu Site Kapsülü',
            shape: 'pill-capsule', icon: 'shield',
            badge: '', title: '7/24 GÜVENLİK', subtitle: 'Kamera & Kontrollü Giriş',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#0f766e', textColor: '#0f172a',
            borderColor: '#0f766e', borderWidth: 1.4, leaderStyle: 'straight', tipStyle: 'dot',
            radius: 999, fontSize: 14, defaultW: 225, defaultH: 52,
            keywords: 'guvenlik site kapsul saga'
        },
        {
            id: 'MK33', group: 'konut', dir: 'tr', name: 'Mavi Aurora Havuz Kartı',
            shape: 'gradient-aurora', icon: 'star',
            badge: 'SOSYAL ALAN', title: 'AÇIK HAVUZ', subtitle: 'Özel Peyzaj & Dinlenme',
            bgColor: '#0c4a6e', bgOpacity: 88, accentColor: '#0284c7', textColor: '#ffffff',
            borderColor: '#0284c7', borderWidth: 1.4, leaderStyle: 'curve', tipStyle: 'ring',
            radius: 12, fontSize: 14, defaultW: 220, defaultH: 58,
            keywords: 'havuz peyzaj aurora sag ust'
        },
        {
            id: 'MK34', group: 'konut', dir: 'bl', name: 'Chevron Yeni Proje Etiketi',
            shape: 'chevron-step', icon: 'key',
            badge: '', title: 'İSKANLI SIFIR BİNA', subtitle: 'Hemen Teslim Oturum',
            bgColor: '#064e3b', bgOpacity: 94, accentColor: '#059669', textColor: '#ffffff',
            borderColor: '#059669', borderWidth: 1.4, leaderStyle: 'straight', tipStyle: 'chevron',
            radius: 0, fontSize: 14, defaultW: 230, defaultH: 54,
            keywords: 'sifir bina iskan chevron'
        },

        // ============================================================
        // 5) FİYAT, FIRSAT & İLETİŞİM (10 FARKLI TASARIM - KARIŞIK YÖN)
        // ============================================================
        {
            id: 'MK35', group: 'fiyat', dir: 'br', name: 'Altın Fiyat Etiketi',
            shape: 'chamfer-tag', icon: 'tag',
            badge: 'SATILIK', title: '8.750.000 ₺', subtitle: 'Pazarlık Payı Mevcut',
            bgColor: '#09090b', bgOpacity: 95, accentColor: '#d97706', textColor: '#ffffff',
            borderColor: '#d97706', borderWidth: 1.5, leaderStyle: 'elbow', tipStyle: 'ring',
            radius: 4, fontSize: 16, defaultW: 230, defaultH: 62,
            keywords: 'fiyat satilik tl altin sag alt'
        },
        {
            id: 'MK36', group: 'fiyat', dir: 'left', name: 'Kırlangıç Fırsat Bayrağı',
            shape: 'ribbon-tail', icon: 'tag',
            badge: '', title: 'ACİL SATILIK', subtitle: 'Bölge Fiyatının Altında',
            bgColor: '#991b1b', bgOpacity: 94, accentColor: '#dc2626', textColor: '#ffffff',
            borderColor: '#dc2626', borderWidth: 1.4, leaderStyle: 'straight', tipStyle: 'arrow',
            radius: 4, fontSize: 15, defaultW: 225, defaultH: 54,
            keywords: 'firsat acil bayrak kirmizi sola'
        },
        {
            id: 'MK37', group: 'fiyat', dir: 'down', name: 'Sol Blok Kredi Onay',
            shape: 'split-badge', icon: 'shield',
            badge: '', title: 'KREDİYE UYGUN', subtitle: 'Tamamı Resmi Değer',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#059669', textColor: '#0f172a',
            borderColor: '#059669', borderWidth: 1.4, leaderStyle: 'straight', tipStyle: 'dot',
            radius: 8, fontSize: 14, defaultW: 225, defaultH: 58,
            keywords: 'kredi banka finansman yesil asagi'
        },
        {
            id: 'MK38', group: 'fiyat', dir: 'up', name: 'Sekmeli Kira Getirisi',
            shape: 'floating-tab', icon: 'arrowUpRight',
            badge: 'YÜKSEK GETİRİ', title: '42.000 ₺ / AY', subtitle: 'Düzenli Kira Potansiyeli',
            bgColor: '#064e3b', bgOpacity: 94, accentColor: '#10b981', textColor: '#ecfdf5',
            borderColor: '#10b981', borderWidth: 1.4, leaderStyle: 'straight', tipStyle: 'chevron',
            radius: 8, fontSize: 15, defaultW: 225, defaultH: 58,
            keywords: 'kira getiri yatirim sekme yukari'
        },
        {
            id: 'MK39', group: 'fiyat', dir: 'right', name: 'Çift Ray Esnek Ödeme',
            shape: 'dual-bar-swiss', icon: '',
            badge: '', title: '%50 PEŞİN', subtitle: 'Kalanı 12 Ay Vade',
            bgColor: '#ffffff', bgOpacity: 92, accentColor: '#b45309', textColor: '#0f172a',
            borderColor: '#b45309', borderWidth: 1.5, leaderStyle: 'double', tipStyle: 'dot', bottomRule: true,
            radius: 2, fontSize: 15, defaultW: 205, defaultH: 52,
            keywords: 'pesin taksit vade odeme saga'
        },
        {
            id: 'MK40', group: 'iletisim', dir: 'bl', name: 'Yüzen Madalyon Danışman',
            shape: 'floating-halo-pill', icon: 'phone',
            badge: 'YETKİLİ PORTFÖY', title: 'EMRE YILMAZ', subtitle: '0532 000 00 00',
            bgColor: '#0f172a', bgOpacity: 94, accentColor: '#0284c7', textColor: '#ffffff',
            borderColor: '#0284c7', borderWidth: 1.4, leaderStyle: 'elbow', tipStyle: 'dot',
            radius: 10, fontSize: 14, defaultW: 225, defaultH: 58,
            keywords: 'danisman yetkili telefon ok'
        },
        {
            id: 'MK41', group: 'iletisim', dir: 'right', name: 'Kapsül Hızlı Arama',
            shape: 'pill-capsule', icon: 'phone',
            badge: '', title: 'BİLGİ İÇİN ARAYIN', subtitle: '0 (532) 000 00 00',
            bgColor: '#064e3b', bgOpacity: 94, accentColor: '#16a34a', textColor: '#ffffff',
            borderColor: '#16a34a', borderWidth: 1.4, leaderStyle: 'curve', tipStyle: 'ring',
            radius: 999, fontSize: 14, defaultW: 230, defaultH: 52,
            keywords: 'iletisim telefon whatsapp kapsul saga'
        },
        {
            id: 'MK42', group: 'iletisim', dir: 'down', name: 'Kamera Bloklu Drone Tur',
            shape: 'split-badge', icon: 'camera',
            badge: '', title: 'DRONE ÇEKİMİ VAR', subtitle: 'Detaylı Video Sunum',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#e11d48', textColor: '#0f172a',
            borderColor: '#e11d48', borderWidth: 1.4, leaderStyle: 'straight', tipStyle: 'arrow',
            radius: 8, fontSize: 14, defaultW: 225, defaultH: 58,
            keywords: 'video drone sanal tur kamera asagi'
        },
        {
            id: 'MK43', group: 'iletisim', dir: 'tl', name: 'Elmas Uçlu Yer Gösterimi',
            shape: 'diamond-node', icon: 'key',
            badge: 'RANDEVU', title: 'YER GÖSTERİMİ', subtitle: 'Haftanın 7 Günü Açık',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#1d4ed8', textColor: '#0f172a',
            borderColor: '#1d4ed8', borderWidth: 1.4, leaderStyle: 'elbow', tipStyle: 'diamond',
            radius: 8, fontSize: 14, defaultW: 225, defaultH: 56,
            keywords: 'randevu yer gosterim elmas sol ust'
        },
        {
            id: 'MK44', group: 'iletisim', dir: 'tr', name: 'CAD Teknik Proje Dosyası',
            shape: 'cad-caliper', icon: 'layers',
            badge: 'PLAN', title: 'DETAYLI BİLGİ', subtitle: 'Ölçülü Proje Dosyası',
            bgColor: '#0f172a', bgOpacity: 90, accentColor: '#3b82f6', textColor: '#f8fafc',
            borderColor: '#3b82f6', borderWidth: 1.4, leaderStyle: 'dashed-tech', tipStyle: 'square',
            radius: 4, fontSize: 14, defaultW: 225, defaultH: 58,
            keywords: 'kat plani teknik cad sag ust'
        },

        // ============================================================
        // 6) ULTRA SADE & EDİTORYAL TİPOGRAFİK (10 FARKLI TASARIM)
        // ============================================================
        {
            id: 'MK45', group: 'sade', dir: 'left', name: 'Beyaz İnce Köşe Parantez',
            shape: 'hud-brackets', icon: '',
            badge: '', title: 'ANA CADDE', subtitle: '200 m Mesafe',
            bgColor: '#ffffff', bgOpacity: 90, accentColor: '#0f172a', textColor: '#0f172a',
            borderColor: '#0f172a', borderWidth: 1.5, leaderStyle: 'elbow', tipStyle: 'dot',
            radius: 2, fontSize: 15, defaultW: 205, defaultH: 54,
            keywords: 'parantez beyaz ince sade sola'
        },
        {
            id: 'MK46', group: 'sade', dir: 'br', name: 'Pahlı Koyu Antrasit',
            shape: 'chamfer-tag', icon: '',
            badge: '', title: 'GİRİŞ KAPISI', subtitle: '24 Saat Güvenlik',
            bgColor: '#111827', bgOpacity: 94, accentColor: '#0284c7', textColor: '#ffffff',
            borderColor: '#0284c7', borderWidth: 1.4, leaderStyle: 'step-z', tipStyle: 'ring',
            radius: 2, fontSize: 15, defaultW: 210, defaultH: 56,
            keywords: 'pahli koyu antrasit sade sag alt'
        },
        {
            id: 'MK47', group: 'sade', dir: 'down', name: 'Şeffaf Aurora Buzlu Cam',
            shape: 'gradient-aurora', icon: '',
            badge: '', title: 'ÖZEL BAHÇE', subtitle: '180 m² Kullanım',
            bgColor: '#0f172a', bgOpacity: 72, accentColor: '#0ea5e9', textColor: '#ffffff',
            borderColor: '#0ea5e9', borderWidth: 1.4, leaderStyle: 'straight', tipStyle: 'ring',
            radius: 12, fontSize: 15, defaultW: 210, defaultH: 56,
            keywords: 'seffaf buzlu cam aurora bahce asagi'
        },
        {
            id: 'MK48', group: 'sade', dir: 'bl', name: 'Saf Alt Çizgi Antrasit',
            shape: 'editorial-underline', icon: '',
            badge: '', title: 'VİLLA BÖLGESİ', subtitle: 'Sessiz Sokak',
            bgColor: '#ffffff', bgOpacity: 0, accentColor: '#0f172a', textColor: '#0f172a',
            borderColor: '#0f172a', borderWidth: 1.5, leaderStyle: 'straight', tipStyle: 'dot', bottomRule: true,
            radius: 0, fontSize: 15, defaultW: 190, defaultH: 46,
            keywords: 'saf alt cizgi antrasit minimal'
        },
        {
            id: 'MK49', group: 'sade', dir: 'br', name: 'Saf Alt Çizgi Altın',
            shape: 'editorial-underline', icon: '',
            badge: '', title: 'LÜKS PORTFÖY', subtitle: 'Özel Tasarım',
            bgColor: '#ffffff', bgOpacity: 0, accentColor: '#d97706', textColor: '#0f172a',
            borderColor: '#d97706', borderWidth: 1.5, leaderStyle: 'curve', tipStyle: 'diamond', bottomRule: true,
            radius: 0, fontSize: 15, defaultW: 190, defaultH: 46,
            keywords: 'saf alt cizgi altin elmas sag alt'
        },
        {
            id: 'MK50', group: 'sade', dir: 'down', name: 'Çift Hatlı Mavi Sahil',
            shape: 'double-parallel', icon: '',
            badge: '', title: 'SAHİL YOLU', subtitle: '150 Metre',
            bgColor: '#ffffff', bgOpacity: 0, accentColor: '#0284c7', textColor: '#0f172a',
            borderColor: '#0284c7', borderWidth: 1.5, leaderStyle: 'double', tipStyle: 'chevron', bottomRule: true,
            radius: 0, fontSize: 15, defaultW: 195, defaultH: 46,
            keywords: 'cift hatli mavi lider mixkit asagi'
        },
        {
            id: 'MK51', group: 'sade', dir: 'up', name: 'Dikey Çubuk Minimal Nokta',
            shape: 'vertical-stem', icon: '',
            badge: 'NOKTA', title: 'PARSEL ÖNÜ', subtitle: 'Kaldırım & Aydınlatma',
            bgColor: '#ffffff', bgOpacity: 88, accentColor: '#0284c7', textColor: '#0f172a',
            borderColor: '#0284c7', borderWidth: 1.5, leaderStyle: 'straight', tipStyle: 'ring',
            radius: 4, fontSize: 14, defaultW: 205, defaultH: 52,
            keywords: 'dikey cubuk nokta minimal yukari'
        },
        {
            id: 'MK52', group: 'sade', dir: 'right', name: 'Chevron Ok Yön Notu',
            shape: 'chevron-step', icon: 'arrowUpRight',
            badge: '', title: 'GİRİŞ YÖNÜ', subtitle: 'Güney Cephe',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#d97706', textColor: '#0f172a',
            borderColor: '#d97706', borderWidth: 1.4, leaderStyle: 'straight', tipStyle: 'arrow',
            radius: 0, fontSize: 14, defaultW: 210, defaultH: 52,
            keywords: 'chevron ok yon giris saga'
        },
        {
            id: 'MK53', group: 'sade', dir: 'tr', name: 'Çentikli Altın Lüks Bilet',
            shape: 'corner-notch-ticket', icon: 'star',
            badge: 'PREMİUM', title: 'MÜSTAKİL VİLLA', subtitle: 'Özel Havuzlu',
            bgColor: '#18181b', bgOpacity: 95, accentColor: '#ca8a04', textColor: '#fafaf9',
            borderColor: '#ca8a04', borderWidth: 1.5, leaderStyle: 'elbow', tipStyle: 'diamond',
            radius: 0, fontSize: 14, defaultW: 225, defaultH: 58,
            keywords: 'centikli bilet altin luks sag ust'
        },
        {
            id: 'MK54', group: 'sade', dir: 'br', name: 'Yüzen Zümrüt Bahçe Kartı',
            shape: 'floating-halo-pill', icon: 'home',
            badge: 'YEŞİL ALAN', title: 'BOTANİK BAHÇE', subtitle: 'Doğa ile İç İçe',
            bgColor: '#ffffff', bgOpacity: 96, accentColor: '#059669', textColor: '#0f172a',
            borderColor: '#059669', borderWidth: 1.4, leaderStyle: 'curve', tipStyle: 'dot',
            radius: 12, fontSize: 14, defaultW: 225, defaultH: 56,
            keywords: 'zumrut yesil yuzen ikon sag alt'
        }
    ];

    window.MIXKIT_ICON_PATHS = ICONS;
    window.MIXKIT_CALLOUT_TEMPLATES = TEMPLATES;
})(window);
