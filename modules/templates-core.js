// ==================== TEMPLATES CORE ====================

// ==================== UNIFIED TEMPLATE DATA HELPER ====================
window.getUnifiedTemplateData = function() {
    // 1. Başlık
    let title = '';
    const titleCandidates = ['canvaTitle', 'statusInput', 'canvaKTitle', 'canvaKurumsalTitle', 'canvaMTitle'];
    for (let id of titleCandidates) {
        const el = document.getElementById(id);
        if (el && el.value && el.value.trim() && el.value.trim() !== 'SATILIK MÜSTAKİL EV') {
            title = el.value.trim();
            break;
        }
    }
    if (!title && window.lastParsedData && window.lastParsedData.title) {
        title = window.lastParsedData.title;
    }
    if (!title) {
        const el = document.getElementById('canvaTitle') || document.getElementById('statusInput');
        title = el && el.value ? el.value.trim() : 'SATILIK MÜSTAKİL EV';
    }

    // 2. Fiyat
    let price = '';
    const priceCandidates = ['canvaPrice', 'canvaKPrice', 'canvaKurumsalPrice', 'priceInput'];
    for (let id of priceCandidates) {
        const el = document.getElementById(id);
        if (el && el.value && el.value.trim()) {
            price = el.value.trim();
            break;
        }
    }
    if (!price && window.lastParsedData && window.lastParsedData.price) {
        price = window.lastParsedData.price;
    }
    if (!price) price = '12.500.000 TL';

    // 3. Bölge ve Alt Başlık
    let sub = '';
    const locCandidates = ['canvaSub', 'locationInput', 'canvaKSub'];
    for (let id of locCandidates) {
        const el = document.getElementById(id);
        if (el && el.value && el.value.trim()) {
            sub = el.value.trim();
            break;
        }
    }
    if (!sub && window.lastParsedData && window.lastParsedData.location) {
        sub = window.lastParsedData.location;
    }
    if (!sub) sub = 'Merkezi Konum • Prestij Yaşam Alanı';

    // 4. İletişim / Danışman
    let contact = '';
    const phoneCandidates = ['canvaContact', 'brandEmailInput', 'phoneInput', 'contactInput', 'canvaKContact', 'brandPhoneInput'];
    for (let id of phoneCandidates) {
        const el = document.getElementById(id);
        if (el && el.value && el.value.trim()) {
            contact = el.value.trim();
            break;
        }
    }
    if (contact && !contact.toUpperCase().includes('EMLAK')) {
        contact = 'EMLAK STÜDYOM | ' + contact;
    }
    if (!contact) contact = 'EMLAK STÜDYOM | emlakstudyomtr@gmail.com';

    // 5. Özellikler
    let featsLines = [];
    const featsCandidates = ['canvaFeatures', 'descInput', 'canvaKFeats', 'canvaKurumsalFeats'];
    for (let id of featsCandidates) {
        const el = document.getElementById(id);
        if (el && el.value && el.value.trim()) {
            featsLines = el.value.split('\n').map(x => x.trim()).filter(x => x.length > 0);
            if (featsLines.length > 0) break;
        }
    }
    if (featsLines.length === 0) {
        featsLines = [
            'BRÜT M²: 145 m²',
            'ODA SAYISI: 3+1',
            'BULUNDUĞU KAT: 4. KAT',
            'ISITMA: DOĞALGAZ KOMBİ',
            'BİNA YAŞI: SIFIR (0)'
        ];
    }

    // 6. Rozet / Vurgu
    let badge = '★★★ FIRSAT PORTFÖY ★★★';
    const badgeCandidates = ['canvaBadge', 'canvaKBadge', 'badgeInput'];
    for (let id of badgeCandidates) {
        const el = document.getElementById(id);
        if (el && el.value && el.value.trim()) {
            badge = el.value.trim();
            break;
        }
    }

    return {
        title: title.toUpperCase(),
        price: price,
        sub: sub,
        contact: contact,
        featsLines: featsLines,
        feats: featsLines.map(l => '<div style="margin-bottom:8px;">• ' + l.replace(/^[•\-\*]\s*/, '') + '</div>').join(''),
        badge: badge
    };
};

// ==================== CANVA RESPONSIVE FONT & LAYOUT GUARD ====================
window.canvaScaleFont = function(v, fullW, fullH, baseW = 1920, baseH = 1080) {
    const w = Number(fullW) || 1920;
    const h = Number(fullH) || 1080;
    const geom = Math.sqrt((w / baseW) * (h / baseH));
    // 1080x1080 -> 0.75, 1080x1350 -> 0.84, 1080x1920 -> 1.00, 1920x1080 -> 1.00
    const factor = Math.max(0.72, Math.min(1.05, geom));
    let res = v * factor;
    // Küçük etiketlerin 1080px tuvallerde okunmaz boyuta (6-12px) düşmesini engelle
    if (w >= 800 && v >= 14 && v <= 26) {
        res = Math.max(res, 15);
    }
    return Math.round(res * 10) / 10;
};

window.autoFitCanvaTemplate = function(rootEl, fullW, fullH) {
    try {
        const container = rootEl || document.getElementById('canva-render-layer');
        if (!container) return;
        const base = container.querySelector('.cvr-base') || container;
        const cRect = base.getBoundingClientRect();
        if (!cRect || cRect.width < 50 || cRect.height < 50) return;

        const scaleXRatio = cRect.width / (fullW || cRect.width);
        const scaleYRatio = cRect.height / (fullH || cRect.height);
        const padX = Math.max(4, 14 * scaleXRatio);
        const padY = Math.max(4, 14 * scaleYRatio);
        const safeLeft = cRect.left + padX;
        const safeRight = cRect.right - padX;
        const safeTop = cRect.top + padY;
        const safeBottom = cRect.bottom - padY;

        // 1. Kelime içi bölünmeyi önle & minimum okunabilir yazı boyutu sağla
        base.querySelectorAll('.editable-text').forEach(sp => {
            if (!sp || !sp.closest) return;
            sp.style.wordBreak = 'normal';
            sp.style.overflowWrap = 'break-word';
            if (sp.closest('[data-watermark="true"]') || sp.style.pointerEvents === 'none') return;
            const cs = window.getComputedStyle(sp);
            const fs = parseFloat(cs.fontSize);
            if (fs > 0 && fs < 14 * scaleXRatio && (fullW || 1920) >= 800) {
                sp.style.fontSize = Math.round(14 * scaleXRatio) + 'px';
            }
        });

        // 2. Doğrudan pozisyonlu (.canva-generated veya position:absolute metin kutuları) için sınır ve çakışma koruması
        const candidates = [];
        const seen = new Set();
        base.querySelectorAll('.canva-generated, .editable-text').forEach(node => {
            const box = node.classList && node.classList.contains('canva-generated')
                ? node
                : (node.closest('div') || node);
            if (!box || seen.has(box)) return;
            if (box.classList && (box.classList.contains('photo-panel') || box.classList.contains('cvr-base') || box.classList.contains('canva-panel'))) return;
            if (box.style && box.style.pointerEvents === 'none') return;
            const txt = (box.textContent || '').trim();
            if (!txt) return;
            const rect = box.getBoundingClientRect();
            if (rect.width < 4 || rect.height < 4) return;
            // Tam ekran arka plan / büyük konteyner kutularını atla
            if (rect.width > cRect.width * 0.96 && rect.height > cRect.height * 0.55) return;
            seen.add(box);
            candidates.push(box);
        });

        // Yatay & dikey tuval dışına taşan blokları sığdır (max 6 adım yumuşak küçültme + konum düzeltme)
        candidates.forEach(box => {
            const parent = box.parentElement;
            const pCS = parent ? window.getComputedStyle(parent) : null;
            const boxCS = window.getComputedStyle(box);
            const isAbs = boxCS.position === 'absolute';

            for (let step = 0; step < 6; step++) {
                const r = box.getBoundingClientRect();
                const overflowR = r.right - safeRight;
                const overflowL = safeLeft - r.left;
                const overflowB = r.bottom - safeBottom;
                const overflowT = safeTop - r.top;

                if (overflowR <= 1 && overflowL <= 1 && overflowB <= 1 && overflowT <= 1) break;

                if (isAbs) {
                    const rawWStr = (box.style.width || '').trim();
                    const isFullWidthBar = (rawWStr === '100%' || (r.width >= cRect.width * 0.96 && !box.style.right));
                    if (isFullWidthBar) {
                        box.style.left = Math.round(padX) + 'px';
                        box.style.right = Math.round(padX) + 'px';
                        box.style.width = 'auto';
                        box.style.boxSizing = 'border-box';
                        continue;
                    }
                    if (overflowL > 1) {
                        const curL = parseFloat(box.style.left);
                        if (!isNaN(curL)) box.style.left = Math.round(curL + overflowL) + 'px';
                    }
                    if (overflowT > 1) {
                        const curT = parseFloat(box.style.top);
                        if (!isNaN(curT)) box.style.top = Math.round(curT + overflowT) + 'px';
                    }
                    if (overflowR > 1 && box.style.width && box.style.width.endsWith('px')) {
                        const curW = parseFloat(box.style.width);
                        if (curW > overflowR + 60) box.style.width = Math.round(curW - overflowR) + 'px';
                    }
                    if (overflowB > 1 && box.style.top && box.style.top.endsWith('px')) {
                        const curT = parseFloat(box.style.top);
                        if (!isNaN(curT) && curT - overflowB >= padY) {
                            box.style.top = Math.round(curT - overflowB) + 'px';
                            continue;
                        }
                    }
                }

                // Yazı boyutunu hafifçe küçült
                let shrunk = false;
                const targets = box.querySelectorAll('.editable-text');
                if (targets.length > 0) {
                    targets.forEach(t => {
                        const tFs = parseFloat(window.getComputedStyle(t).fontSize);
                        if (tFs > 13 * scaleXRatio) {
                            t.style.fontSize = Math.max(12, Math.round(tFs * 0.88)) + 'px';
                            shrunk = true;
                        }
                    });
                }
                const bFs = parseFloat(window.getComputedStyle(box).fontSize);
                if (!shrunk && bFs > 13 * scaleXRatio) {
                    box.style.fontSize = Math.max(12, Math.round(bFs * 0.88)) + 'px';
                    shrunk = true;
                }
                if (!shrunk) break;
            }
        });

        // 3. Yalnızca doğrudan sibling absolute metin blokları arasındaki üst üste binmeleri çöz (.canva-generated dahil)
        const absBoxes = candidates.filter(b => window.getComputedStyle(b).position === 'absolute');
        if (absBoxes.length > 1) {
            absBoxes.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
            for (let i = 0; i < absBoxes.length; i++) {
                const a = absBoxes[i];
                for (let j = i + 1; j < absBoxes.length; j++) {
                    const b = absBoxes[j];
                    if (a.contains(b) || b.contains(a)) continue;
                    const ra = a.getBoundingClientRect();
                    const rb = b.getBoundingClientRect();
                    const xOverlap = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
                    const minW = Math.min(ra.width, rb.width);
                    const yOverlap = ra.bottom - rb.top;
                    if (minW > 0 && xOverlap > 8 && yOverlap > -4 * scaleYRatio) {
                        // A büyük başlıksa fontu önce küçült
                        const aText = a.querySelector('.editable-text') || a;
                        const aFs = parseFloat(window.getComputedStyle(aText).fontSize);
                        if (aFs > 32 * scaleYRatio && yOverlap > 4) {
                            aText.style.fontSize = Math.round(aFs * 0.84) + 'px';
                        }
                        const ra2 = a.getBoundingClientRect();
                        const rb2 = b.getBoundingClientRect();
                        const neededShift = (ra2.bottom + Math.max(6, 10 * scaleYRatio)) - rb2.top;
                        if (neededShift > 0 && b.style.top && b.style.top.endsWith('px')) {
                            const curTop = parseFloat(b.style.top);
                            const maxBottomShift = safeBottom - rb2.bottom;
                            if (neededShift <= maxBottomShift) {
                                b.style.top = Math.round(curTop + neededShift) + 'px';
                            } else {
                                // B alta sığmıyorsa hem A'yı hem B'yi küçült
                                const bText = b.querySelector('.editable-text') || b;
                                const bFs = parseFloat(window.getComputedStyle(bText).fontSize);
                                if (aFs > 20 * scaleYRatio) aText.style.fontSize = Math.round(aFs * 0.78) + 'px';
                                if (bFs > 16 * scaleYRatio) bText.style.fontSize = Math.round(bFs * 0.84) + 'px';
                            }
                        }
                    }
                }
            }
        }
    } catch (fitErr) {
        console.warn('autoFitCanvaTemplate uyarısı:', fitErr);
    }
};

// ==================== UNIFIED TEMPLATE CARD CREATOR & DIVERSE PREVIEW PHOTOS ====================
window.PREVIEW_PHOTO_POOL = [
    'assets/previews/penthouse_living.jpg',   // 0: Dubleks penthouse salon
    'assets/previews/villa_white.jpg',        // 1: Modern beyaz villa & sonsuzluk havuzu
    'assets/previews/kitchen.jpg',            // 2: Lüks mermer ada mutfak
    'assets/bodrum_luxury_villa.jpg',         // 3: Bodrum taş villa & marina gün batımı
    'assets/previews/bedroom.jpg',            // 4: Penthouse cam cepheli yatak odası
    'assets/previews/terrace.jpg',            // 5: Çatı terası lounge & ateş çukuru
    'assets/horizontal_interior.jpg',         // 6: Deniz manzaralı ferah salon
    'assets/previews/infinity_pool.jpg',      // 7: Uçurum kıyısı sonsuzluk havuzu
    'assets/previews/detached_house.jpg',     // 8: Müstakil bahçeli iki katlı aile evi
    'assets/previews/dining.jpg',             // 9: İskandinav açık yemek odası
    'assets/previews/plaza.jpg',              // 10: Kurumsal cam iş merkezi / plaza
    'assets/previews/bathroom.jpg'            // 11: Spa konseptli ebeveyn banyosu
];

window.CATEGORY_PHOTO_PRESETS = {
    'özel': [
        'assets/previews/penthouse_living.jpg',
        'assets/previews/villa_white.jpg',
        'assets/previews/kitchen.jpg',
        'assets/previews/terrace.jpg',
        'assets/previews/bedroom.jpg',
        'assets/horizontal_interior.jpg',
        'assets/previews/infinity_pool.jpg',
        'assets/previews/detached_house.jpg',
        'assets/previews/bathroom.jpg',
        'assets/previews/dining.jpg'
    ],
    'elit': [
        'assets/previews/villa_white.jpg',
        'assets/previews/penthouse_living.jpg',
        'assets/bodrum_luxury_villa.jpg',
        'assets/previews/terrace.jpg',
        'assets/horizontal_interior.jpg',
        'assets/previews/kitchen.jpg',
        'assets/previews/infinity_pool.jpg',
        'assets/previews/bedroom.jpg',
        'assets/previews/detached_house.jpg',
        'assets/previews/dining.jpg'
    ],
    'lüks': [
        'assets/bodrum_luxury_villa.jpg',
        'assets/previews/infinity_pool.jpg',
        'assets/previews/penthouse_living.jpg',
        'assets/previews/villa_white.jpg',
        'assets/previews/terrace.jpg',
        'assets/previews/bedroom.jpg',
        'assets/horizontal_interior.jpg',
        'assets/previews/bathroom.jpg',
        'assets/previews/kitchen.jpg',
        'assets/previews/detached_house.jpg'
    ],
    'kurumsal': [
        'assets/previews/plaza.jpg',
        'assets/previews/detached_house.jpg',
        'assets/previews/villa_white.jpg',
        'assets/horizontal_interior.jpg',
        'assets/previews/penthouse_living.jpg',
        'assets/previews/kitchen.jpg',
        'assets/previews/terrace.jpg',
        'assets/previews/dining.jpg',
        'assets/previews/bedroom.jpg',
        'assets/previews/plaza.jpg'
    ],
    'minimal': [
        'assets/previews/dining.jpg',
        'assets/previews/kitchen.jpg',
        'assets/horizontal_interior.jpg',
        'assets/previews/bedroom.jpg',
        'assets/previews/villa_white.jpg',
        'assets/previews/detached_house.jpg',
        'assets/previews/penthouse_living.jpg',
        'assets/previews/bathroom.jpg',
        'assets/previews/terrace.jpg',
        'assets/previews/infinity_pool.jpg'
    ],
    'portföy': [
        'assets/previews/detached_house.jpg',
        'assets/bodrum_luxury_villa.jpg',
        'assets/previews/villa_white.jpg',
        'assets/previews/penthouse_living.jpg',
        'assets/previews/terrace.jpg',
        'assets/previews/kitchen.jpg',
        'assets/horizontal_interior.jpg',
        'assets/previews/infinity_pool.jpg',
        'assets/previews/bedroom.jpg',
        'assets/previews/dining.jpg'
    ],
    'dinamik': [
        'assets/previews/terrace.jpg',
        'assets/previews/villa_white.jpg',
        'assets/previews/infinity_pool.jpg',
        'assets/previews/penthouse_living.jpg',
        'assets/previews/kitchen.jpg',
        'assets/horizontal_interior.jpg',
        'assets/previews/bedroom.jpg',
        'assets/previews/detached_house.jpg',
        'assets/previews/dining.jpg',
        'assets/bodrum_luxury_villa.jpg'
    ],
    'klasik': [
        'assets/previews/detached_house.jpg',
        'assets/bodrum_luxury_villa.jpg',
        'assets/previews/dining.jpg',
        'assets/previews/kitchen.jpg',
        'assets/horizontal_interior.jpg',
        'assets/previews/villa_white.jpg',
        'assets/previews/penthouse_living.jpg',
        'assets/previews/terrace.jpg',
        'assets/previews/bedroom.jpg',
        'assets/previews/bathroom.jpg'
    ],
    'sosyal': [
        'assets/previews/infinity_pool.jpg',
        'assets/previews/terrace.jpg',
        'assets/previews/penthouse_living.jpg',
        'assets/previews/villa_white.jpg',
        'assets/horizontal_interior.jpg',
        'assets/previews/kitchen.jpg',
        'assets/previews/bedroom.jpg',
        'assets/bodrum_luxury_villa.jpg',
        'assets/previews/detached_house.jpg',
        'assets/previews/dining.jpg'
    ],
    'afiş': [
        'assets/previews/villa_white.jpg',
        'assets/previews/detached_house.jpg',
        'assets/bodrum_luxury_villa.jpg',
        'assets/previews/plaza.jpg',
        'assets/previews/penthouse_living.jpg',
        'assets/previews/terrace.jpg',
        'assets/previews/infinity_pool.jpg',
        'assets/horizontal_interior.jpg',
        'assets/previews/kitchen.jpg',
        'assets/previews/bedroom.jpg'
    ],
    'standart': [
        'assets/previews/penthouse_living.jpg',
        'assets/bodrum_luxury_villa.jpg',
        'assets/previews/infinity_pool.jpg',
        'assets/previews/dining.jpg',
        'assets/previews/villa_white.jpg',
        'assets/previews/detached_house.jpg',
        'assets/previews/terrace.jpg',
        'assets/previews/bedroom.jpg',
        'assets/previews/kitchen.jpg',
        'assets/horizontal_interior.jpg'
    ],
    'kolaj': [
        'assets/previews/villa_white.jpg',
        'assets/previews/penthouse_living.jpg',
        'assets/bodrum_luxury_villa.jpg',
        'assets/previews/kitchen.jpg',
        'assets/previews/terrace.jpg',
        'assets/previews/infinity_pool.jpg',
        'assets/previews/detached_house.jpg',
        'assets/horizontal_interior.jpg',
        'assets/previews/bedroom.jpg',
        'assets/previews/dining.jpg'
    ]
};

window.getTemplateDefaultPhoto = function(catOrTag, name, idx) {
    const s = ((catOrTag || '') + ' ' + (name || '')).toLowerCase();
    for (const k in window.CATEGORY_PHOTO_PRESETS) {
        if (s.includes(k)) {
            const list = window.CATEGORY_PHOTO_PRESETS[k];
            let i = typeof idx === 'number' ? idx : 0;
            return list[Math.abs(i) % list.length];
        }
    }
    if (typeof idx === 'number' && !isNaN(idx) && window.PREVIEW_PHOTO_POOL.length > 0) {
        return window.PREVIEW_PHOTO_POOL[Math.abs(idx) % window.PREVIEW_PHOTO_POOL.length];
    }
    return 'assets/previews/villa_white.jpg';
};

window.getTemplateActiveBg = function(cardOrCat, cardId) {
    if (typeof window.uploadedImgUrl !== 'undefined' && window.uploadedImgUrl && window.uploadedImgUrl.length > 50 && !window.uploadedImgUrl.includes('empty')) {
        return "background-image:url('" + window.uploadedImgUrl + "')";
    }
    if (typeof window.masterImageBase64 !== 'undefined' && window.masterImageBase64 && window.masterImageBase64.length > 50 && !window.masterImageBase64.includes('empty')) {
        return "background-image:url('" + window.masterImageBase64 + "')";
    }
    const targetId = cardId || (cardOrCat && typeof cardOrCat === 'object' && cardOrCat.id) || window.activeCanvaId;
    if (targetId) {
        const cardEl = document.querySelector(`.canva-tpl-card[data-id="${targetId}"]`);
        if (cardEl) {
            const cardIdx = cardEl.dataset.idx ? parseInt(cardEl.dataset.idx) : 0;
            const cat = cardEl.dataset.cat || (typeof cardOrCat === 'string' ? cardOrCat : '');
            return "background-image:url('" + window.getTemplateCardBg({ id: targetId }, cardIdx, cat) + "')";
        }
    }
    let defaultImg = 'assets/previews/villa_white.jpg';
    if (typeof cardOrCat === 'string') {
        defaultImg = window.getTemplateDefaultPhoto(cardOrCat, '', 0);
    } else if (cardOrCat && typeof cardOrCat === 'object') {
        defaultImg = window.getTemplateDefaultPhoto(cardOrCat.tag || cardOrCat.cat, cardOrCat.name, cardOrCat.idx || 0);
    }
    return "background-image:url('" + defaultImg + "')";
};

window.getTemplateCardBg = function(c, idx, catName) {
    if (c && c.previewImg) return c.previewImg;
    const cat = ((catName || (c ? (c.tag || c.cat) : '')) || '').toLowerCase().trim();
    for (const k in window.CATEGORY_PHOTO_PRESETS) {
        if (cat.includes(k)) {
            const list = window.CATEGORY_PHOTO_PRESETS[k];
            let i = typeof idx === 'number' ? idx : 0;
            return list[Math.abs(i) % list.length];
        }
    }
    if (typeof idx === 'number' && !isNaN(idx) && window.PREVIEW_PHOTO_POOL.length > 0) {
        return window.PREVIEW_PHOTO_POOL[Math.abs(idx) % window.PREVIEW_PHOTO_POOL.length];
    }
    return window.getTemplateDefaultPhoto(c ? (c.tag || c.cat) : '', c ? c.name : '', idx);
};

function getTemplateMockupHtml(c, catName, accent, bg1, bg2, cardImg) {
    if (c.layout && c.layout.startsWith('kolaj-')) {
        return getKolajMockupHtml(c.layout, accent, bg1, bg2);
    }
    
    let lType = c.layout;
    if (!lType) {
        const id = c.id || '';
        const name = (c.name || '').toLowerCase();
        if (id.includes('Kurumsal1') || id.includes('canva1') || id.includes('canva2') || id.includes('canvaK5') || id.includes('canvaP9') || name.includes('alt bant') || name.includes('alt panel') || name.includes('şerit')) {
            lType = 'bottom-banner';
        } else if (id.includes('Kurumsal2') || id.includes('Kurumsal9') || id.includes('canvaP2') || id.includes('canvaP3') || id.includes('canvaC3') || id.includes('canvaM7') || name.includes('sol')) {
            lType = 'left-panel';
        } else if (id.includes('Kurumsal10') || id.includes('Kurumsal5') || id.includes('canvaS4') || name.includes('sağ')) {
            lType = 'right-panel';
        } else if (id.includes('canvaL') || id.includes('canva5') || id.includes('canvaC1') || id.includes('canvaC4') || id.includes('Kurumsal3') || id.includes('Kurumsal8') || name.includes('altın') || name.includes('çerçeve') || name.includes('vip')) {
            lType = 'gold-frame';
        } else if (id.includes('canvaD') || id.includes('canvaK6') || name.includes('çapraz') || name.includes('açılı') || name.includes('geometrik')) {
            lType = 'diagonal-cut';
        } else if (id.includes('canvaC2') || id.includes('canvaD4') || id.includes('canvaM4') || name.includes('dairesel') || name.includes('madalyon')) {
            lType = 'circle-frame';
        } else if (id.includes('canvaK') || id.includes('Kurumsal4') || id.includes('Kurumsal6') || id.includes('canvaS7') || name.includes('vitrin') || name.includes('afiş')) {
            lType = 'afis-overlay';
        } else if (id.includes('canvaS6') || id.includes('canvaP4') || id.includes('canva8') || id.includes('canvaK3') || id.includes('canvaM6') || name.includes('cam') || name.includes('odak') || name.includes('kart')) {
            lType = 'frosted-card';
        } else {
            lType = 'bottom-banner';
        }
    }

    if (!cardImg) {
        cardImg = window.getTemplateCardBg(c, 0, catName);
    }

    const secondaryImg = (cardImg && cardImg.includes('horizontal_interior'))
        ? 'assets/bodrum_luxury_villa.jpg'
        : 'assets/horizontal_interior.jpg';
    const isLightHex = (hex) => {
        if (!hex || typeof hex !== 'string') return false;
        const clean = hex.trim().replace('#', '');
        if (!/^[0-9a-fA-F]{3,6}$/.test(clean)) return false;
        const full = clean.length === 3 ? clean.split('').map(ch => ch + ch).join('') : clean;
        const r = parseInt(full.slice(0, 2), 16);
        const g = parseInt(full.slice(2, 4), 16);
        const b = parseInt(full.slice(4, 6), 16);
        return (r * 299 + g * 587 + b * 114) / 1000 >= 165;
    };
    const lightBg1 = isLightHex(bg1);
    const panelBg = lightBg1 ? `${bg1}f2` : `${bg1}e6`;
    const textCol = lightBg1 ? '#0f172a' : '#ffffff';
    const mutedCol = lightBg1 ? '#475569' : 'rgba(255,255,255,0.72)';
    const badgeTextCol = isLightHex(accent) ? '#0f172a' : '#ffffff';
    const outerBgStyle = `background:${bg1};`;

    switch(lType) {
        case 'arch-frame':
            return `
                <div class="m-arch-frame" style="background:${bg1};">
                    <div class="m-arch-top">
                        <div style="font-size:4px; color:${accent}; font-weight:800; letter-spacing:1px; line-height:1;">PENTHOUSE SUITE</div>
                        <div class="mk-bar" style="background:${accent}; width:40%; height:1px; margin:1.5px auto 0;"></div>
                    </div>
                    <div class="m-arch-window">
                        <div class="m-arch-photo m-arch-slot" style="border-color:${accent}; background-image:url('${cardImg}');"></div>
                        <div class="m-arch-circle m-arch-slot" style="border-color:${accent}; background-image:url('${secondaryImg}');"></div>
                    </div>
                    <div class="m-arch-metrics">
                        <div><span style="font-size:3.5px; color:${accent}; font-weight:800;">360°</span></div>
                        <div><span style="font-size:3.5px; color:${accent}; font-weight:800;">A+</span></div>
                        <div><span style="font-size:3.5px; color:${accent}; font-weight:800;">SPA</span></div>
                    </div>
                    <div class="m-arch-footer">
                        <span style="font-size:5.5px; font-weight:800; color:${accent};">₺ 28.5M</span>
                        <span style="font-size:3.5px; font-weight:700; color:#000; background:${accent}; padding:0.5px 3px; border-radius:3px;">REZİDANS</span>
                    </div>
                </div>
            `;
        case 'bottom-banner':
            return `
                <div class="m-bottom-banner" style="background:${panelBg}; border-top:1.5px solid ${accent};">
                    <span class="m-top-badge" style="background:${accent}; color:${badgeTextCol};">FIRSAT</span>
                    <div class="m-price-row">
                        <span class="m-price-pill" style="color:${lightBg1 ? textCol : accent};">₺ 12.5M</span>
                        <span style="font-size:6px; color:${mutedCol}; font-weight:600;">Merkez</span>
                    </div>
                    <div class="m-spec-row">
                        <span class="m-spec-dot" style="width:26px; background:${mutedCol};"></span>
                        <span class="m-spec-dot" style="width:20px; background:${mutedCol};"></span>
                        <span class="m-spec-dot" style="width:16px; background:${mutedCol};"></span>
                    </div>
                </div>
            `;
        case 'left-panel':
            return `
                <div class="m-left-panel" style="background:${panelBg}; border-right:2px solid ${accent};">
                    <div class="m-pill" style="background:${accent};"></div>
                    <div class="m-line" style="width:85%; background:${mutedCol};"></div>
                    <div class="m-line" style="width:60%; background:${mutedCol};"></div>
                    <div style="font-size:6.5px; font-weight:800; color:${lightBg1 ? accent : accent};">₺ 12.5M</div>
                </div>
            `;
        case 'right-panel':
            return `
                <div class="m-right-panel" style="background:${panelBg}; border-left:2px solid ${accent};">
                    <div class="m-pill" style="background:${accent};"></div>
                    <div class="m-line" style="width:85%; background:${mutedCol};"></div>
                    <div class="m-line" style="width:60%; background:${mutedCol};"></div>
                    <div style="font-size:6.5px; font-weight:800; color:${accent};">₺ 12.5M</div>
                </div>
            `;
        case 'gold-frame':
            return `
                <div class="m-gold-frame" style="border-color:${accent}; outline-color:${accent}66; background:rgba(15,23,42,0.12);">
                    <div class="m-gold-badge" style="background:${accent}; color:${badgeTextCol};">PRESTİJ</div>
                    <div class="m-gold-price" style="background:${panelBg}; border-color:${accent}; color:${lightBg1 ? textCol : accent};">₺ 12.5M</div>
                </div>
            `;
        case 'frosted-card':
            return `
                <div class="m-frosted-card" style="background:${panelBg}; border-color:${accent};">
                    <div style="width:34px; height:3.5px; border-radius:2px; background:${accent};"></div>
                    <div style="font-size:7.5px; font-weight:800; color:${textCol};">₺ 12.5M</div>
                    <div style="display:flex; gap:3px; margin-top:1px;">
                        <span style="width:14px; height:2.5px; border-radius:1px; background:${mutedCol};"></span>
                        <span style="width:14px; height:2.5px; border-radius:1px; background:${mutedCol};"></span>
                    </div>
                </div>
            `;
        case 'diagonal-cut':
            return `
                <div class="m-diagonal-cut" style="background: linear-gradient(135deg, ${bg1}f0, ${bg2}e6);">
                    <div style="width:32px; height:3.5px; border-radius:2px; background:${accent};"></div>
                    <div style="font-size:7.5px; font-weight:800; color:${textCol};">₺ 12.5M</div>
                </div>
            `;
        case 'circle-frame':
            return `
                <div class="m-circle-frame" style="border-color:${accent}; background:${panelBg};">
                    <span style="font-size:6.5px; font-weight:900; color:${textCol};">FIRSAT</span>
                </div>
                <div class="m-bottom-banner" style="height:28%; background:${panelBg}; border-top:1px solid ${accent};">
                    <div class="m-price-row">
                        <span class="m-price-pill" style="color:${accent};">₺ 12.5M</span>
                    </div>
                </div>
            `;
        case 'afis-overlay':
            return `
                <div class="m-afis-overlay">
                    <div class="m-afis-top" style="background:${bg2}; color:${isLightHex(bg2) ? '#0f172a' : '#fff'};">SATILIK VİLLA</div>
                    <div class="m-afis-thumbs">
                        <div class="m-afis-thumb" style="background-image:url('${cardImg}'); background-size:cover; background-position:center;"></div>
                        <div class="m-afis-thumb" style="background-image:url('${secondaryImg}'); background-size:cover; background-position:center;"></div>
                        <div class="m-afis-thumb" style="background-image:url('assets/previews/kitchen.jpg'); background-size:cover; background-position:center;"></div>
                    </div>
                    <div class="m-afis-bottom" style="background:${panelBg}; border-top:1px solid ${accent};">
                        <span style="font-size:6.5px; font-weight:800; color:${lightBg1 ? bg2 : accent};">₺ 12.5M</span>
                        <span style="font-size:5.5px; color:${mutedCol};">4+1 240m²</span>
                    </div>
                </div>
            `;
        case 'split-left-photo':
            return `
                <div style="position:absolute; inset:0; ${outerBgStyle} display:flex; gap:4px; padding:5px;">
                    <div style="flex:1.05; border:1.5px solid ${accent}; border-radius:4px; background:url('${cardImg}') center/cover no-repeat; box-shadow:2px 2px 0 ${bg2};"></div>
                    <div style="flex:0.95; display:flex; flex-direction:column; justify-content:center; gap:3px; padding:2px;">
                        <div style="width:75%; height:3px; background:${accent}; border-radius:2px;"></div>
                        <div style="width:90%; height:2.5px; background:${mutedCol}; border-radius:1px;"></div>
                        <div style="width:65%; height:2.5px; background:${mutedCol}; border-radius:1px;"></div>
                        <div style="font-size:6px; font-weight:800; color:${lightBg1 ? textCol : accent};">₺ 14.2M</div>
                    </div>
                </div>
            `;
        case 'center-showcase':
        case 'center-showcase-light':
        case 'center-showcase-pink':
        case 'center-showcase-card': {
            const bandBg = lType === 'center-showcase' ? bg1 : bg2;
            const frameCol = lType === 'center-showcase-pink' ? bg2 : accent;
            return `
                <div style="position:absolute; inset:0; background:${bg1}; display:flex; flex-direction:column; padding:4px; gap:3px;">
                    <div style="height:8px; border-radius:2px; background:${bandBg}; display:flex; align-items:center; justify-content:center;">
                        <span style="font-size:4.5px; font-weight:800; color:${isLightHex(bandBg) ? '#0f172a' : '#fff'}; letter-spacing:0.6px;">VİTRİN İLANI</span>
                    </div>
                    <div style="flex:1; border-radius:3px; border:1.5px solid ${frameCol}; background:url('${cardImg}') center/cover no-repeat;"></div>
                    <div style="height:12px; border-radius:3px; background:${lType === 'center-showcase-card' ? '#ffffff' : panelBg}; border:1px solid ${frameCol}55; display:flex; align-items:center; justify-content:space-between; padding:0 5px;">
                        <span style="font-size:5px; font-weight:800; color:${lType === 'center-showcase-card' ? '#0f172a' : textCol};">₺ 12.5M</span>
                        <span style="width:18px; height:2.5px; background:${frameCol}; border-radius:1px;"></span>
                    </div>
                </div>
            `;
        }
        case 'corner-cards':
            return `
                <div style="position:absolute; top:5px; left:5px; right:26px; padding:3px 5px; border-radius:4px; background:${panelBg}; border-left:2.5px solid ${accent};">
                    <div style="font-size:5px; font-weight:800; color:${textCol};">MİMARİ KONUT</div>
                </div>
                <div style="position:absolute; bottom:5px; left:18px; right:5px; padding:4px 6px; border-radius:4px; background:${panelBg}; border:1px solid ${accent}; display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:5px; color:${mutedCol};">4+1 • 220m²</span>
                    <span style="font-size:6px; font-weight:800; color:${accent};">₺ 12.5M</span>
                </div>
            `;
        case 'top-diagonal':
            return `
                <div style="position:absolute; inset:0; background:linear-gradient(145deg, ${bg1}f2 0%, ${bg1}f2 48%, transparent 49%); padding:6px; display:flex; flex-direction:column; gap:2.5px;">
                    <span style="width:28px; height:3px; background:${accent}; border-radius:2px;"></span>
                    <span style="font-size:6.5px; font-weight:800; color:${textCol};">₺ 24.0M</span>
                    <span style="font-size:4.5px; color:${mutedCol};">LÜKS VİLLA</span>
                </div>
            `;
        case 'top-header':
            return `
                <div style="position:absolute; inset:0; background:${bg2}; display:flex; flex-direction:column;">
                    <div style="height:13px; background:${bg1}; border-bottom:1.5px solid ${accent}; display:flex; align-items:center; justify-content:space-between; padding:0 6px;">
                        <span style="font-size:5px; font-weight:800; color:#fff;">KURUMSAL PORTFÖY</span>
                        <span style="font-size:5px; font-weight:800; color:${accent};">₺ 12.5M</span>
                    </div>
                    <div style="flex:1; display:flex; gap:4px; padding:4px;">
                        <div style="width:36%; display:flex; flex-direction:column; justify-content:center; gap:3px;">
                            <div style="width:90%; height:2.5px; background:${bg1}; border-radius:1px;"></div>
                            <div style="width:70%; height:2.5px; background:${accent}; border-radius:1px;"></div>
                            <div style="width:80%; height:2.5px; background:${bg1}; opacity:0.6; border-radius:1px;"></div>
                        </div>
                        <div style="flex:1; border-radius:3px; border:1px solid ${bg1}33; background:url('${cardImg}') center/cover no-repeat;"></div>
                    </div>
                </div>
            `;
        case 'corner-bl':
            return `
                <div style="position:absolute; bottom:5px; left:5px; width:58%; padding:4px 6px; border-radius:4px; background:${panelBg}; border-top:2px solid ${accent}; box-shadow:0 2px 6px rgba(0,0,0,0.28);">
                    <div style="font-size:5.5px; font-weight:800; color:${textCol};">₺ 12.5M</div>
                    <div style="width:75%; height:2px; background:${accent}; margin-top:2px; border-radius:1px;"></div>
                </div>
            `;
        case 'corner-tr':
            return `
                <div style="position:absolute; top:5px; right:5px; width:52%; padding:3.5px 5px; border-radius:4px; background:${panelBg}; border:1px solid ${accent};">
                    <div style="font-size:5px; font-weight:800; color:${accent};">₺ 16.8M</div>
                    <div style="width:70%; height:2px; background:${mutedCol}; margin-top:2px;"></div>
                </div>
                <div style="position:absolute; bottom:0; left:0; right:0; height:10px; background:${bg2}; border-top:1px solid ${accent};"></div>
            `;
        case 'circle-right':
            return `
                <div style="position:absolute; inset:0; background:linear-gradient(90deg, ${bg1}f2 0%, ${bg1}d9 52%, transparent 52%); padding:6px; display:flex; align-items:center; justify-content:space-between;">
                    <div style="width:45%; display:flex; flex-direction:column; gap:3px;">
                        <div style="width:85%; height:3px; background:${accent}; border-radius:2px;"></div>
                        <div style="font-size:6.5px; font-weight:800; color:${textCol};">₺ 15.0M</div>
                    </div>
                    <div style="width:42px; height:42px; border-radius:50%; border:2px solid ${accent}; background:url('${cardImg}') center/cover no-repeat; box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>
                </div>
            `;
        case 'offset-pop':
            return `
                <div style="position:absolute; inset:0; background:${bg1}; padding:7px; display:flex; align-items:center; justify-content:center;">
                    <div style="width:78%; height:100%; border-radius:4px; border:1.5px solid ${bg2}; background:url('${cardImg}') center/cover no-repeat; box-shadow:4px 4px 0 ${accent}, 7px 7px 0 ${bg2}; position:relative;">
                        <span style="position:absolute; bottom:3px; left:3px; background:${bg2}; color:${accent}; font-size:5px; font-weight:800; padding:1px 4px; border-radius:2px;">₺ 12.5M</span>
                    </div>
                </div>
            `;
        case 'sticker-corner':
            return `
                <div style="position:absolute; top:6px; left:6px; background:${accent}; color:${badgeTextCol}; font-size:5px; font-weight:900; padding:2px 6px; border-radius:3px; transform:rotate(-5deg); box-shadow:0 2px 4px rgba(0,0,0,0.35);">YENİ İLAN</div>
                <div style="position:absolute; bottom:6px; right:6px; background:${bg1}; border:1.5px solid ${accent}; padding:3px 6px; border-radius:4px; transform:rotate(2deg);">
                    <span style="font-size:6px; font-weight:800; color:${textCol};">₺ 12.5M</span>
                </div>
            `;
        case 'mid-band':
            return `
                <div style="position:absolute; top:50%; left:6px; right:6px; transform:translateY(-50%); background:${panelBg}; border-top:1.5px solid ${accent}; border-bottom:1.5px solid ${accent}; padding:4px 6px; display:flex; align-items:center; justify-content:space-between;">
                    <span style="font-size:5.5px; font-weight:800; color:${textCol};">KLASİK PORTFÖY</span>
                    <span style="font-size:6px; font-weight:900; color:${accent};">₺ 18.5M</span>
                </div>
            `;
        case 'full-bleed-tilted':
            return `
                <div style="position:absolute; inset:0; background:linear-gradient(90deg, ${bg1}cc 0%, transparent 65%); padding:6px; display:flex; flex-direction:column; justify-content:space-between;">
                    <div style="width:45%; display:flex; flex-direction:column; gap:2.5px;">
                        <div style="width:90%; height:3px; background:#fff; border-radius:1px;"></div>
                        <div style="width:60%; height:2.5px; background:rgba(255,255,255,0.7); border-radius:1px;"></div>
                    </div>
                    <div style="align-self:flex-start; background:${bg1}; color:#fff; border:1px solid ${accent}; font-size:6px; font-weight:900; padding:2px 6px; border-radius:3px; transform:rotate(-4deg);">₺ 12.5M</div>
                </div>
            `;
        case 'polaroid-right':
            return `
                <div style="position:absolute; inset:0; background:${bg1}; padding:5px; display:flex; align-items:center; gap:5px;">
                    <div style="flex:0.85; display:flex; flex-direction:column; gap:3px;">
                        <div style="width:80%; height:3px; background:${accent}; border-radius:2px;"></div>
                        <div style="width:65%; height:2.5px; background:${mutedCol}; border-radius:1px;"></div>
                        <div style="font-size:6px; font-weight:800; color:${textCol};">₺ 12.5M</div>
                    </div>
                    <div style="flex:1; height:86%; background:#fff; padding:2.5px 2.5px 7px 2.5px; border-radius:2px; box-shadow:0 2px 6px rgba(0,0,0,0.22); transform:rotate(3deg);">
                        <div style="width:100%; height:100%; background:url('${cardImg}') center/cover no-repeat;"></div>
                    </div>
                </div>
            `;
        case 'corner-split':
            return `
                <div style="position:absolute; top:6px; left:0; background:${bg2}; color:#fff; font-size:5px; font-weight:800; padding:2px 7px; border-radius:0 3px 3px 0;">FIRSAT</div>
                <div style="position:absolute; bottom:5px; right:5px; width:54%; background:${panelBg}; border-left:2.5px solid ${bg2}; padding:4px 6px; border-radius:3px; box-shadow:0 2px 5px rgba(0,0,0,0.2);">
                    <div style="font-size:6px; font-weight:800; color:${textCol};">₺ 12.5M</div>
                    <div style="width:75%; height:2px; background:${bg2}; margin-top:2px;"></div>
                </div>
            `;
        case 'right-photo-infographic':
            return `
                <div style="position:absolute; inset:0; background:${bg1}; padding:5px; display:flex; gap:5px;">
                    <div style="flex:1; display:flex; flex-direction:column; justify-content:center; gap:3px;">
                        <div style="display:flex; align-items:center; gap:3px;"><span style="width:4px;height:4px;border-radius:50%;background:${bg2};"></span><span style="width:75%;height:2.5px;background:${bg2};"></span></div>
                        <div style="display:flex; align-items:center; gap:3px;"><span style="width:4px;height:4px;border-radius:50%;background:${accent};"></span><span style="width:60%;height:2.5px;background:#64748b;"></span></div>
                        <div style="font-size:5.5px; font-weight:800; color:${bg2};">₺ 12.5M</div>
                    </div>
                    <div style="width:48%; border:1.5px solid ${bg2}; border-radius:4px; background:url('${cardImg}') center/cover no-repeat;"></div>
                </div>
            `;
        case 'left-photo-list':
            return `
                <div style="position:absolute; inset:0; background:${bg1}; padding:5px; display:flex; gap:5px;">
                    <div style="width:48%; border:1.5px solid ${accent}; border-radius:4px; background:url('${cardImg}') center/cover no-repeat;"></div>
                    <div style="flex:1; display:flex; flex-direction:column; justify-content:center; gap:3px;">
                        <div style="width:85%; height:3px; background:${accent}; border-radius:1px;"></div>
                        <div style="width:75%; height:2px; background:#64748b; border-radius:1px;"></div>
                        <div style="width:65%; height:2px; background:#64748b; border-radius:1px;"></div>
                        <div style="font-size:5.5px; font-weight:800; color:${accent};">₺ 19.5M</div>
                    </div>
                </div>
            `;
        case 'hero-launch':
            return `
                <div style="position:absolute; inset:0; background:${bg1}; display:flex; flex-direction:column;">
                    <div style="flex:1.1; background:url('${cardImg}') center/cover no-repeat; position:relative;">
                        <span style="position:absolute; top:4px; left:4px; background:${bg2}; color:#fff; font-size:4.5px; font-weight:800; padding:1px 4px; border-radius:2px;">LANSMAN</span>
                    </div>
                    <div style="height:22px; background:${bg1}; border-top:2px solid ${bg2}; padding:2px 6px; display:flex; align-items:center; justify-content:space-between;">
                        <span style="font-size:6px; font-weight:900; color:${bg2};">%50 PEŞİNAT</span>
                        <span style="font-size:5.5px; font-weight:800; color:#0f172a;">₺ 12.5M</span>
                    </div>
                </div>
            `;
        case 'diamond-frame':
            return `
                <div style="position:absolute; inset:0; background:radial-gradient(circle, transparent 45%, rgba(0,0,0,0.65) 100%);">
                    <div style="position:absolute; top:50%; left:50%; width:38px; height:38px; transform:translate(-50%,-50%) rotate(45deg); border:1.5px solid ${accent}; box-shadow:0 0 8px ${accent}; background:rgba(0,0,0,0.35);"></div>
                    <div style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); text-align:center;">
                        <div style="font-size:6px; font-weight:900; color:#fff;">ELMAS</div>
                        <div style="font-size:5px; font-weight:800; color:${accent};">₺ 12.5M</div>
                    </div>
                </div>
            `;
        case 'corner-brackets':
            return `
                <div style="position:absolute; inset:5px; pointer-events:none;">
                    <span style="position:absolute; top:0; left:0; width:10px; height:10px; border-top:2px solid ${accent}; border-left:2px solid ${accent};"></span>
                    <span style="position:absolute; top:0; right:0; width:10px; height:10px; border-top:2px solid ${accent}; border-right:2px solid ${accent};"></span>
                    <span style="position:absolute; bottom:0; left:0; width:10px; height:10px; border-bottom:2px solid ${accent}; border-left:2px solid ${accent};"></span>
                    <span style="position:absolute; bottom:0; right:0; width:10px; height:10px; border-bottom:2px solid ${accent}; border-right:2px solid ${accent};"></span>
                </div>
                <div style="position:absolute; bottom:7px; left:10px; right:10px; background:rgba(0,0,0,0.7); border:1px solid ${accent}; padding:2px 5px; display:flex; justify-content:space-between;">
                    <span style="font-size:5px; font-weight:800; color:#fff;">VIP</span>
                    <span style="font-size:5.5px; font-weight:800; color:${accent};">₺ 12.5M</span>
                </div>
            `;
        case 'top-inset-bottom-bar':
            return `
                <div style="position:absolute; inset:0; background:${bg1}; padding:4px; display:flex; flex-direction:column; gap:3px;">
                    <div style="flex:1; border-radius:3px; border:1px solid ${accent}; background:url('${cardImg}') center/cover no-repeat;"></div>
                    <div style="height:14px; border-radius:3px; background:linear-gradient(90deg, ${bg1}, ${bg2}); border:1px solid ${accent}; display:flex; align-items:center; justify-content:space-between; padding:0 5px;">
                        <span style="font-size:5px; font-weight:800; color:${accent};">NEON</span>
                        <span style="font-size:5.5px; font-weight:800; color:#fff;">₺ 12.5M</span>
                    </div>
                </div>
            `;
        default:
            return `
                <div class="m-bottom-banner" style="background:${panelBg}; border-top:1.5px solid ${accent};">
                    <div class="m-price-row">
                        <span class="m-price-pill" style="color:${accent};">₺ 12.5M</span>
                    </div>
                </div>
            `;
    }
}

function getKolajMockupHtml(layout, accent, bg1, bg2) {
    const P_USER = (typeof window.uploadedImgUrl !== 'undefined' && window.uploadedImgUrl && window.uploadedImgUrl.length > 50 && !window.uploadedImgUrl.includes('empty'))
        ? window.uploadedImgUrl
        : ((typeof window.masterImageBase64 !== 'undefined' && window.masterImageBase64 && window.masterImageBase64.length > 50 && !window.masterImageBase64.includes('empty'))
            ? window.masterImageBase64
            : 'assets/luxury_villa.jpg');
            
    const P1 = P_USER;                                      // Ana Dış Cephe & Havuz
    const P2 = 'assets/horizontal_interior.jpg';             // Modern Salon & Yaşam Alanı
    const P3 = 'assets/bodrum_luxury_villa.jpg';             // Deniz Manzaralı Teras
    const P4 = 'assets/previews/kitchen.jpg';                // Lüks Ada Mutfak
    const P5 = 'assets/previews/bedroom.jpg';                // Penthouse Yatak Odası
    const P6 = 'assets/previews/terrace.jpg';                // Çatı Terası Lounge
    const P7 = 'assets/previews/detached_house.jpg';         // Müstakil Villa
    const P8 = 'assets/previews/dining.jpg';                 // İskandinav Yemek Odası
    const P9 = 'assets/previews/infinity_pool.jpg';          // Sonsuzluk Havuzu
    const P10 = 'assets/previews/penthouse_living.jpg';      // Dubleks Penthouse Salon

    switch(layout) {
        case 'kolaj-1':
            return `
                <div class="mockup-kolaj" style="background: linear-gradient(135deg, ${bg1}, ${bg2});">
                    <div class="mk-k1-left">
                        <div class="mk-bar" style="background:${accent}; width:70%;"></div>
                        <div class="mk-bar" style="width:90%;"></div>
                        <div class="mk-bar" style="width:50%;"></div>
                    </div>
                    <div class="mk-k1-right">
                        <div class="mk-k1-hero mk-k-hero-slot" style="background-image:url('${P1}');"></div>
                        <div class="mk-k1-thumbs">
                            <div class="mk-k-thumb" style="background-image:url('${P2}');"></div>
                            <div class="mk-k-thumb" style="background-image:url('${P3}');"></div>
                            <div class="mk-k-thumb" style="background-image:url('${P4}');"></div>
                        </div>
                    </div>
                </div>
            `;
        case 'kolaj-2':
            return `
                <div class="mockup-kolaj" style="background: linear-gradient(135deg, ${bg1}, ${bg2});">
                    <div class="mk-k2-hero mk-k-hero-slot" style="background-image:url('${P1}');"></div>
                    <div class="mk-k2-thumbs">
                        <div class="mk-k-thumb" style="background-image:url('${P2}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P3}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P5}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P4}');"></div>
                    </div>
                    <div class="mk-k2-bar" style="background:${accent};"></div>
                </div>
            `;
        case 'kolaj-3':
            return `
                <div class="mockup-kolaj" style="background: linear-gradient(135deg, ${bg1}, ${bg2});">
                    <div class="mk-k3-hero mk-k-hero-slot" style="background-image:url('${P1}');"></div>
                    <div class="mk-k3-thumbs">
                        <div class="mk-k-thumb" style="background-image:url('${P2}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P3}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P4}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P5}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P6}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P7}');"></div>
                    </div>
                </div>
            `;
        case 'kolaj-4':
            return `
                <div class="mockup-kolaj" style="background: linear-gradient(135deg, ${bg1}, ${bg2});">
                    <div class="mk-k4-grid">
                        <div class="mk-k-quad mk-k-hero-slot" style="background-image:url('${P1}');"></div>
                        <div class="mk-k-quad" style="background-image:url('${P2}');"></div>
                        <div class="mk-k-quad" style="background-image:url('${P3}');"></div>
                        <div class="mk-k-quad" style="background-image:url('${P5}');"></div>
                    </div>
                    <div class="mk-k4-center" style="border-color:${accent};">
                        <span style="font-size:6px; font-weight:800; color:${accent};">VİLLA</span>
                    </div>
                </div>
            `;
        case 'kolaj-5':
            return `
                <div class="mockup-kolaj" style="background: linear-gradient(135deg, ${bg1}, ${bg2});">
                    <div class="mk-k5-diag mk-k-hero-slot" style="background-image:url('${P1}');"></div>
                    <div class="mk-k5-right">
                        <div class="mk-k-thumb" style="height:26px; background-image:url('${P2}');"></div>
                        <div class="mk-k5-grid4">
                            <div class="mk-k-thumb" style="background-image:url('${P3}');"></div>
                            <div class="mk-k-thumb" style="background-image:url('${P4}');"></div>
                            <div class="mk-k-thumb" style="background-image:url('${P5}');"></div>
                            <div class="mk-k-thumb" style="background-image:url('${P6}');"></div>
                        </div>
                    </div>
                </div>
            `;
        case 'kolaj-6':
            return `
                <div class="mockup-kolaj" style="background: linear-gradient(135deg, ${bg1}, ${bg2});">
                    <div class="mk-k6-left mk-k-hero-slot" style="background-image:url('${P1}');"></div>
                    <div class="mk-k6-right">
                        <div class="mk-k-thumb" style="background-image:url('${P2}');"></div>
                        <div class="mk-k-thumb" style="border-radius:50% !important; background-image:url('${P3}');"></div>
                        <div class="mk-k-thumb" style="border-radius:50% !important; background-image:url('${P5}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P4}');"></div>
                    </div>
                    <div class="mk-k6-bottom" style="display:flex;align-items:center;justify-content:space-between;padding:0 6px;">
                        <div class="mk-bar" style="background:#2c5f7f;width:35%;height:2px;border-radius:1px;"></div>
                        <div style="font-size:5.5px;font-weight:800;color:#0f2540;">8.500.000 TL</div>
                    </div>
                </div>
            `;
        case 'kolaj-7':
            return `
                <div class="mockup-kolaj" style="background: linear-gradient(135deg, ${bg1}, ${bg2});">
                    <div class="mk-k7-strips">
                        <div class="mk-k7-strip mk-k-hero-slot" style="background-image:url('${P1}');"></div>
                        <div class="mk-k7-strip" style="background-image:url('${P2}');"></div>
                        <div class="mk-k7-strip" style="background-image:url('${P3}');"></div>
                        <div class="mk-k7-strip" style="background-image:url('${P4}');"></div>
                    </div>
                    <div class="mk-k7-footer" style="display:flex;align-items:center;justify-content:space-between;padding:0 6px;">
                        <span style="font-size:5.5px;color:#d4af78;font-weight:700;letter-spacing:1px;">EXCLUSIVE</span>
                        <span style="font-size:5.5px;color:#fff;font-weight:700;">PORTFÖY</span>
                    </div>
                </div>
            `;
        case 'kolaj-8':
            return `
                <div class="mockup-kolaj" style="background: linear-gradient(135deg, ${bg1}, ${bg2});">
                    <div class="mk-k8-top">
                        <div class="mk-k8-side mk-k-hero-slot" style="background-image:url('${P1}');"></div>
                        <div class="mk-k8-mid" style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2px;gap:2px;">
                            <div style="font-size:6px;letter-spacing:1px;color:#d4af78;font-weight:700;line-height:1;">BOTANICA</div>
                            <div class="mk-bar" style="background:#d4af78;width:50%;height:1px;margin:1px 0;"></div>
                            <div style="font-size:5px;color:#f5f0e0;opacity:0.8;line-height:1;">VİLLA PORTFÖY</div>
                        </div>
                        <div class="mk-k8-side" style="background-image:url('${P3}');"></div>
                    </div>
                    <div class="mk-k8-bottom">
                        <div class="mk-k-thumb" style="background-image:url('${P2}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P4}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P5}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P6}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P7}');"></div>
                    </div>
                </div>
            `;
        case 'kolaj-9':
            return `
                <div class="mockup-kolaj" style="background: linear-gradient(135deg, ${bg1}, ${bg2});">
                    <div class="mk-k9-hero mk-k-hero-slot" style="border-color:${accent}; background-image:url('${P1}');"></div>
                    <div class="mk-k9-right">
                        <div class="mk-k-thumb" style="background-image:url('${P2}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P3}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P4}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P5}');"></div>
                    </div>
                </div>
            `;
        case 'kolaj-10':
            return `
                <div class="mockup-kolaj mk-k-hero-slot" style="background-image: url('${P1}'); background-size:cover; background-position:center;">
                    <div class="mk-k10-overlay"></div>
                    <div class="mk-k10-right">
                        <div class="mk-k-thumb" style="background-image:url('${P2}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P3}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P4}');"></div>
                    </div>
                    <div class="mk-k10-leftgrid">
                        <div class="mk-k-thumb" style="background-image:url('${P5}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P6}');"></div>
                        <div class="mk-k-thumb" style="background-image:url('${P7}');"></div>
                    </div>
                    <div class="mk-k10-bottom" style="display:flex;align-items:center;justify-content:space-between;padding:0 6px;background:rgba(0,0,0,0.65);border:1px solid rgba(255,255,255,0.2);">
                        <div style="font-size:6px;font-weight:800;color:#fff;letter-spacing:0.5px;">ELMAS REZİDANS</div>
                        <div style="font-size:5.5px;font-weight:700;color:#c0c0c0;">55.000.000 TL</div>
                    </div>
                </div>
            `;
        default:
            return `<div class="mockup-kolaj"></div>`;
    }
}

window.generateCardPreviewThumb = function(sourceUrl, callback) {
    if (!sourceUrl) return;
    if (typeof sourceUrl === 'string' && !sourceUrl.startsWith('data:') && sourceUrl.length < 500) {
        window.activePreviewThumbUrl = sourceUrl;
        if (callback) callback(sourceUrl);
        return;
    }
    if (window.PhotoStagingArchive && window.PhotoStagingArchive.activeItemId && Array.isArray(window.PhotoStagingArchive.items)) {
        const item = window.PhotoStagingArchive.items.find(it => it.id === window.PhotoStagingArchive.activeItemId);
        if (item && item.thumbUrl) {
            window.activePreviewThumbUrl = item.thumbUrl;
            if (callback) callback(item.thumbUrl);
            return;
        }
    }
    const img = new Image();
    img.onload = () => {
        try {
            const maxDim = 320;
            const aspect = (img.naturalHeight || 1080) / (img.naturalWidth || 1920);
            const w = Math.min(maxDim, img.naturalWidth || maxDim);
            const h = Math.round(w * aspect);
            const c = document.createElement('canvas');
            c.width = w; c.height = h;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            window.activePreviewThumbUrl = c.toDataURL('image/jpeg', 0.65);
            if (callback) callback(window.activePreviewThumbUrl);
        } catch(e) {
            window.activePreviewThumbUrl = sourceUrl;
            if (callback) callback(sourceUrl);
        }
    };
    img.onerror = () => {
        window.activePreviewThumbUrl = sourceUrl;
        if (callback) callback(sourceUrl);
    };
    img.src = sourceUrl;
};

window.updateTemplateCardPreviews = function() {
    // Sol paneldeki şablon kart önizlemelerinin tuvaldeki kullanıcı görselinden etkilenmesini engelle.
    // Şablon kartları her zaman kendi standart/profesyonel örnek görselini (villa, salon vb.) gösterir.
    document.querySelectorAll('.canva-tpl-card').forEach((card, domIdx) => {
        const id = card.dataset.id;
        if (!id) return;
        let cObj = null;
        if (typeof ALL_CANVA_CARDS !== 'undefined') cObj = ALL_CANVA_CARDS.find(x => x.id === id);
        if (!cObj && typeof KALIP_CARDS !== 'undefined') cObj = KALIP_CARDS.find(x => x.id === id);
        if (!cObj && typeof CANVA_CARDS !== 'undefined') cObj = CANVA_CARDS.find(x => x.id === id);
        if (!cObj && typeof MINIMAL_CARDS !== 'undefined') cObj = MINIMAL_CARDS.find(x => x.id === id);
        if (!cObj && typeof LUKS_CARDS !== 'undefined') cObj = LUKS_CARDS.find(x => x.id === id);
        if (!cObj && typeof KURUMSAL_CARDS !== 'undefined') cObj = KURUMSAL_CARDS.find(x => x.id === id);
        if (!cObj && typeof DINAMIK_CARDS !== 'undefined') cObj = DINAMIK_CARDS.find(x => x.id === id);
        if (!cObj && typeof KLASIK_CARDS !== 'undefined') cObj = KLASIK_CARDS.find(x => x.id === id);
        if (!cObj && typeof SOSYAL_CARDS !== 'undefined') cObj = SOSYAL_CARDS.find(x => x.id === id);
        if (!cObj && typeof PORTFOY_CARDS !== 'undefined') cObj = PORTFOY_CARDS.find(x => x.id === id);
        if (!cObj && typeof OZEL_CARDS !== 'undefined') cObj = OZEL_CARDS.find(x => x.id === id);
        
        const cardIdx = (card.dataset.idx !== undefined) ? parseInt(card.dataset.idx) : domIdx;
        const cat = card.dataset.cat || card.querySelector('.tpl-card-tag')?.textContent || '';
        const defBg = window.getTemplateCardBg(cObj || { id: id }, cardIdx, cat);
        const prevEl = card.querySelector('.tpl-card-preview');
        if (prevEl) prevEl.style.backgroundImage = "url('" + defBg + "')";
        const slotEl = card.querySelector('.mockup-kolaj .mk-k-hero-slot, .m-arch-slot');
        if (slotEl) slotEl.style.backgroundImage = "url('" + defBg + "')";
    });
};

window.createTemplateCard = function(c, idx, catName, onClick) {
    const card = document.createElement('div');
    card.className = 'canva-tpl-card';
    card.dataset.id = c.id;
    card.dataset.idx = idx;
    if (catName) card.dataset.cat = catName;
    
    const cleanName = (c.name || (catName + ' ' + (idx + 1))).replace(/^[A-Za-z0-9]+\.\s*/, '');
    const tag = c.tag || catName;
    const accent = c.accent || '#0284c7';
    const bg1 = c.bg1 || '#1e293b';
    const bg2 = c.bg2 || '#334155';
    
    const bgImg = window.getTemplateCardBg(c, idx, catName);
    const mockupHtml = getTemplateMockupHtml(c, catName, accent, bg1, bg2, bgImg);

    card.innerHTML = `
        <div class="tpl-card-top">
            <span class="tpl-card-tag">${tag}</span>
            <span class="tpl-card-index">#${idx + 1}</span>
        </div>
        <div class="tpl-card-preview" style="background-image: url('${bgImg}');">
            <div class="tpl-preview-bg"></div>
            ${mockupHtml}
        </div>
        <div class="tpl-card-info">
            <div class="tpl-card-title" title="${cleanName}">${cleanName}</div>
            ${c.desc ? `<div class="tpl-card-desc" title="${c.desc}">${c.desc}</div>` : ''}
        </div>
    `;

    card.onclick = (e) => {
        const canvaL = document.getElementById('canva-render-layer');
        const isRenderedOnCanvas = !!(
            (window.isCanvaMode || (typeof isCanvaMode !== 'undefined' && isCanvaMode)) &&
            canvaL &&
            canvaL.style.display !== 'none' &&
            canvaL.children.length > 0 &&
            (canvaL.dataset.activeTemplateId === c.id || window.activeCanvaId === c.id)
        );
        if (card.classList.contains('active') && isRenderedOnCanvas && !window.isSilentTemplateRefresh && !window.isForceTemplateReload && e && e.isTrusted) return;
        document.querySelectorAll('.canva-tpl-card').forEach(x => x.classList.remove('active'));
        card.classList.add('active');
        window.activeCanvaId = c.id;
        if (typeof activeCanvaId !== 'undefined') activeCanvaId = c.id;
        window.lastActiveTemplateId = c.id;
        if (canvaL) canvaL.dataset.activeTemplateId = c.id;

        window.isCanvaMode = true;
        if (typeof isCanvaMode !== 'undefined') isCanvaMode = true;
        if (window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
            window.CanvasEmptyState.dismiss();
        } else {
            const es = document.getElementById('canvasEmptyState');
            if (es) { es.classList.add('is-hidden'); es.style.display = 'none'; }
        }
        if (typeof onClick === 'function') onClick(c.id, card);
        if (window.TemplateFrame && typeof window.TemplateFrame.onTemplateChanged === 'function') {
            window.TemplateFrame.onTemplateChanged(c.id, 'canva');
        }
        if (typeof redrawAll === 'function') {
            setTimeout(redrawAll, 50);
        }
        if (!window.isSilentTemplateRefresh && !window.isHistoryRestoring && typeof window.recordHistory === 'function') {
            setTimeout(() => {
                if (!window.isHistoryRestoring) window.recordHistory('Şablon Uygulandı', true);
            }, 60);
        }
    };

    return card;
};

function refreshActiveCanvaTemplate(retryCount = 0){
    if(document.getElementById('kolaj-wrapper')){
        if(typeof _kolajFormatGuncelle === 'function') _kolajFormatGuncelle();
        if(typeof window.syncKolajFromForm === 'function') window.syncKolajFromForm();
        return;
    }

    const isCanva = !!(window.isCanvaMode || (typeof isCanvaMode !== 'undefined' && isCanvaMode));
    if(!isCanva) {
        if(typeof window.fixStandartLayout === 'function') window.fixStandartLayout();
        if(typeof window.applyAdaptiveLogoStyle === 'function') window.applyAdaptiveLogoStyle(document.getElementById('canvas-container'));
        return;
    }

    const canvaL = document.getElementById('canva-render-layer');
    const curCanvaId = window.activeCanvaId || 
                       (typeof activeCanvaId !== 'undefined' ? activeCanvaId : '') ||
                       (canvaL ? canvaL.dataset.activeTemplateId : '') ||
                       window.lastActiveTemplateId ||
                       '';
    if (!curCanvaId) return;

    const pl = document.getElementById('photo-layer');
    if (pl) {
        pl.style.setProperty('display', 'none', 'important');
        pl.style.opacity = '0';
    }
    if (canvaL) {
        canvaL.style.display = 'block';
    }

    if (curCanvaId === 'custom' && window.activeCustomTemplateData && typeof window.renderCustomDynamicTemplate === 'function') {
        window.renderCustomDynamicTemplate(window.activeCustomTemplateData);
        return;
    }

    // Format değişiminden önce kullanıcının Canva üzerindeki manuel metin/kadraj düzenlemelerini yakala
    const preservedCanvaEdits = canvaL ? {
        texts: Array.from(canvaL.querySelectorAll('.editable-text')).map(el => ({
            text: el.textContent,
            color: el.style.color || '',
            fontFamily: el.style.fontFamily || '',
            fontWeight: el.style.fontWeight || '',
            userEdited: el.dataset.userEdited || ''
        })),
        panels: Array.from(canvaL.querySelectorAll('.photo-panel')).map(p => ({
            zpScale: p.dataset.zpScale,
            zpX: p.dataset.zpX,
            zpY: p.dataset.zpY,
            sX: p.dataset.sX,
            sY: p.dataset.sY,
            customImgSrc: p.dataset.customImgSrc || ''
        }))
    } : null;

    const restoreManualCanvaOverrides = () => {
        if (!canvaL || !preservedCanvaEdits) return;
        const newTexts = canvaL.querySelectorAll('.editable-text');
        preservedCanvaEdits.texts.forEach((t, idx) => {
            const el = newTexts[idx];
            if (!el) return;
            if (t.userEdited === '1' && t.text !== undefined && t.text !== null && el.textContent !== t.text) {
                el.textContent = t.text;
            }
            if (t.color) el.style.color = t.color;
            if (t.fontFamily) el.style.fontFamily = t.fontFamily;
            if (t.fontWeight) el.style.fontWeight = t.fontWeight;
            if (t.userEdited) el.dataset.userEdited = t.userEdited;
        });
        const newPanels = canvaL.querySelectorAll('.photo-panel');
        preservedCanvaEdits.panels.forEach((pData, idx) => {
            const p = newPanels[idx];
            if (!p) return;
            let touched = false;
            if (pData.zpScale !== undefined && pData.zpScale !== '1') { p.dataset.zpScale = pData.zpScale; touched = true; }
            if (pData.zpX !== undefined && pData.zpX !== '0') { p.dataset.zpX = pData.zpX; touched = true; }
            if (pData.zpY !== undefined && pData.zpY !== '0') { p.dataset.zpY = pData.zpY; touched = true; }
            if (pData.sX !== undefined) { p.dataset.sX = pData.sX; touched = true; }
            if (pData.sY !== undefined) { p.dataset.sY = pData.sY; touched = true; }
            if (pData.customImgSrc) { p.dataset.customImgSrc = pData.customImgSrc; touched = true; }
            if (touched && typeof window._applyPhotoTransform === 'function') {
                window._applyPhotoTransform(p);
            }
        });
    };

    window.isSilentTemplateRefresh = true;
    try {
        if (curCanvaId) {
            // Direct renderer lookup for instant live update without re-triggering click events
            if (curCanvaId.startsWith('canvaKurumsal') && (typeof renderKurumsalTemplate === 'function' || typeof window.renderKurumsalTemplate === 'function')) {
                const fn = typeof renderKurumsalTemplate === 'function' ? renderKurumsalTemplate : window.renderKurumsalTemplate;
                fn(curCanvaId);
                return;
            }
            if (curCanvaId.startsWith('canvaD') && (typeof renderDTemplate === 'function' || typeof window.renderDTemplate === 'function')) {
                const fn = typeof renderDTemplate === 'function' ? renderDTemplate : window.renderDTemplate;
                fn(curCanvaId);
                return;
            }
            if (curCanvaId.startsWith('canvaC') && (typeof renderCTemplate === 'function' || typeof window.renderCTemplate === 'function')) {
                const fn = typeof renderCTemplate === 'function' ? renderCTemplate : window.renderCTemplate;
                fn(curCanvaId);
                return;
            }
            if (curCanvaId.startsWith('canvaS') && (typeof renderSTemplate === 'function' || typeof window.renderSTemplate === 'function')) {
                const fn = typeof renderSTemplate === 'function' ? renderSTemplate : window.renderSTemplate;
                fn(curCanvaId);
                return;
            }
            if (curCanvaId.startsWith('canvaP') && (typeof renderPTemplate === 'function' || typeof window.renderPTemplate === 'function')) {
                const fn = typeof renderPTemplate === 'function' ? renderPTemplate : window.renderPTemplate;
                fn(curCanvaId);
                return;
            }
            if (curCanvaId.startsWith('canvaO') && (typeof renderOTemplate === 'function' || typeof window.renderOTemplate === 'function')) {
                const fn = typeof renderOTemplate === 'function' ? renderOTemplate : window.renderOTemplate;
                fn(curCanvaId);
                return;
            }
            if (curCanvaId.startsWith('canvaK') && (typeof renderKTemplate === 'function' || typeof window.renderKTemplate === 'function')) {
                const fn = typeof renderKTemplate === 'function' ? renderKTemplate : window.renderKTemplate;
                fn(curCanvaId);
                return;
            }
            if (curCanvaId.startsWith('canvaM') && (typeof renderMTemplate === 'function' || typeof window.renderMTemplate === 'function')) {
                const fn = typeof renderMTemplate === 'function' ? renderMTemplate : window.renderMTemplate;
                fn(curCanvaId);
                return;
            }
            if (curCanvaId.startsWith('canvaL') && (typeof renderLTemplate === 'function' || typeof window.renderLTemplate === 'function')) {
                const fn = typeof renderLTemplate === 'function' ? renderLTemplate : window.renderLTemplate;
                fn(curCanvaId);
                return;
            }
            if (/^canva\d+$/.test(curCanvaId) && typeof buildCanvaRender === 'function') {
                buildCanvaRender();
                return;
            }

            const exactCard = document.querySelector('.canva-tpl-card[data-id="' + curCanvaId + '"]');
            if (exactCard) {
                document.querySelectorAll('.canva-tpl-card').forEach(x => x.classList.remove('active'));
                exactCard.classList.add('active');
                exactCard.click();
                return;
            } else if (retryCount < 20) {
                setTimeout(() => refreshActiveCanvaTemplate(retryCount + 1), 300);
                return;
            }
            console.warn('refreshActiveCanvaTemplate: ' + curCanvaId + ' bulunamadi.');
            return;
        }

        const activeCard = document.querySelector('.canva-tpl-card.active');
        if (activeCard && activeCard.dataset.id) {
            window.activeCanvaId = activeCard.dataset.id;
            if (typeof activeCanvaId !== 'undefined') activeCanvaId = activeCard.dataset.id;
            refreshActiveCanvaTemplate();
            return;
        }
    } finally {
        restoreManualCanvaOverrides();
        setTimeout(() => {
            window.isSilentTemplateRefresh = false;
            if (!window.isHistoryRestoring && typeof window.recordHistory === 'function') {
                window.recordHistory('Format Güncellendi', true);
            }
        }, 60);
    }
}

// Global click listener to track active template ID for auto-save and re-renders
document.addEventListener('click', function(e) {
    const card = e.target.closest('.canva-tpl-card');
    if (card && card.dataset.id) {
        if (!window.isSilentTemplateRefresh && typeof window.showGlobalLoadingOverlay === 'function') {
            window.showGlobalLoadingOverlay(1200, 'Şablon Yükleniyor...', 'Tasarım ve renkler hazırlanıyor...');
        }
        document.querySelectorAll('.canva-tpl-card').forEach(x => x.classList.remove('active'));
        card.classList.add('active');
        window.activeCanvaId = card.dataset.id;
        if (typeof activeCanvaId !== 'undefined') activeCanvaId = card.dataset.id;
        window.lastActiveTemplateId = card.dataset.id;
        const canvaL = document.getElementById('canva-render-layer');
        if (canvaL) canvaL.dataset.activeTemplateId = card.dataset.id;
        
        if (typeof isCanvaMode !== 'undefined') isCanvaMode = true;
        window.isCanvaMode = true;
        
        // Force an immediate auto-save so we don't lose the selection if they refresh instantly
        if (typeof performAutoSave === 'function') {
            performAutoSave();
        }
        if (typeof redrawAll === 'function') {
            setTimeout(redrawAll, 80);
        }
    }
});

window.showGlobalLoadingOverlay = function(durationMs, text, subtext) {
    if (window.isRestoringState || window.isSilentTemplateRefresh) return;
    if (typeof window.showAppLoading === 'function') {
        window.showAppLoading(text || 'Şablon Yükleniyor...', subtext || 'Tasarım ve renkler hazırlanıyor...', 8000);
        setTimeout(() => {
            if (!window.isRestoringState && typeof window.hideAppLoading === 'function') {
                window.hideAppLoading(250);
            }
        }, durationMs || 1200);
    }
};

function setTemplate(k){
    try {
        if (k && k !== 'empty') {
            if (window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
                window.CanvasEmptyState.dismiss();
            } else {
                const es = document.getElementById('canvasEmptyState');
                if (es) { es.classList.add('is-hidden'); es.style.display = 'none'; }
            }
        }
        if(typeof setOriginalView === 'function') setOriginalView(false);
        if(window.AppState && typeof window.AppState.resetOnTemplateChange === 'function') {
            window.AppState.resetOnTemplateChange(k);
        }
        if(!window.isRestoringState && window.showGlobalLoadingOverlay) window.showGlobalLoadingOverlay(1200, "Şablon Yükleniyor...", "Tasarım ve renkler hazırlanıyor...");
        
        isCanvaMode = false;
        if(typeof clearCanvaTemplate === 'function') clearCanvaTemplate(true);
        const canvaLayer = document.getElementById('canva-render-layer');
        if (canvaLayer) { canvaLayer.innerHTML = ''; canvaLayer.style.display = 'none'; }
        const photoL = document.getElementById('photo-layer');
        if (photoL) {
            photoL.style.setProperty('display', 'block', 'important');
            photoL.style.opacity = '1';
            photoL.style.visibility = 'visible';
            const stdNum = parseInt(String(k || '').replace(/\D/g, ''), 10);
            const stdIdx = (!isNaN(stdNum) && stdNum > 0) ? (stdNum - 1) : 0;
            const stdPreset = (typeof window.getTemplateCardBg === 'function')
                ? window.getTemplateCardBg({ id: k }, stdIdx, 'standart')
                : 'assets/bodrum_luxury_villa.jpg';
            const userPhoto = (typeof uploadedImgUrl !== 'undefined' && uploadedImgUrl && uploadedImgUrl.length > 50 && !uploadedImgUrl.includes('empty'))
                ? uploadedImgUrl
                : ((typeof masterImageBase64 !== 'undefined' && masterImageBase64 && masterImageBase64.length > 50 && !masterImageBase64.includes('empty'))
                    ? masterImageBase64
                    : stdPreset);
            photoL.dataset.defaultTplBg = stdPreset;
            photoL.dataset.savedBg = "url('" + userPhoto + "')";
            photoL.style.backgroundImage = "url('" + userPhoto + "')";
            photoL.style.backgroundSize = 'cover';
            photoL.style.backgroundPosition = 'center';
            if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(photoL);
        }

        activeLayout=k;
        document.querySelectorAll('.template-btn').forEach(b=>b.classList.toggle('active',b.id==='tpl-'+k));
        const t=TPL[k];
        if(!t) return; // Güvenlik kontrolü, eğer boş şablon veya geçersiz bir k geldiyse dur.
        
        document.querySelectorAll('.normal-el').forEach(el => {
            el.style.display = 'block';
            el.style.visibility = 'visible';
        });

        // Dış çerçeve neon çizgisini standart şablon için uygula (konumlandırmadan önce aktif sınırlar bilinsin)
        if (window.TemplateFrame && typeof window.TemplateFrame.applyStandard === 'function') {
            window.TemplateFrame.applyStandard(k);
        }

        applyStylePos(elBadge,t.badge);
        applyStylePos(elPrice,t.price);
        applyStylePos(elDetails,t.details);
        if(typeof elBadge !== 'undefined' && elBadge) { elBadge.style.display = 'block'; elBadge.style.visibility = 'visible'; }
        if(typeof elPrice !== 'undefined' && elPrice) { elPrice.style.display = 'block'; elPrice.style.visibility = 'visible'; }
        if(typeof elDetails !== 'undefined' && elDetails) { elDetails.style.display = 'block'; elDetails.style.visibility = 'visible'; }
        const il = document.getElementById('infoLineText');
        if(il) il.style.visibility = 'visible';
        if(typeof elLogo !== 'undefined' && elLogo && t.logo) {
            applyStylePos(elLogo, t.logo);
        }

        // Haritadan gelen ada/parsel rozetinin yazı tipini standart şablon fontuyla senkronize et (özel kilitli değilse)
        if (t && t.badge && t.badge.fontFamily && typeof window.updateParcelBadgeFont === 'function') {
            const badges = document.querySelectorAll('.parcel-badge-callout, [data-parcel-badge="true"]');
            badges.forEach(b => {
                if (!b.dataset.customFont) {
                    window.updateParcelBadgeFont(b, { fontFamily: t.badge.fontFamily });
                }
            });
        }

        deselectAll();
        renderData();
        if(typeof resizeCanvas === 'function') resizeCanvas();
        if(typeof applyPhotoFilters === 'function') applyPhotoFilters();
        if(typeof redrawAll === 'function') redrawAll();
        if(typeof window.fixStandartLayout === 'function') window.fixStandartLayout();
        if(typeof window.applyAdaptiveLogoStyle === 'function') window.applyAdaptiveLogoStyle(document.getElementById('canvas-container'));
        
        if(typeof requestAutoSave === 'function') requestAutoSave();
    } catch(err) {
        console.error("setTemplate HATA:", err);
        const errDiv = document.createElement('div');
        errDiv.style.position = 'fixed'; errDiv.style.top = '50px'; errDiv.style.left = '10px';
        errDiv.style.background = 'red'; errDiv.style.color = 'white'; errDiv.style.zIndex = '999999';
        errDiv.style.padding = '10px'; errDiv.style.fontSize = '14px';
        errDiv.innerText = "setTemplate HATA: " + err.message + "\n\n" + err.stack;
        document.body.appendChild(errDiv);
    }
}
// ========== UNIFIED TEMPLATE ENGINE ==========
window.renderCanvaTemplate = function(htmlString) {
    if (window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
        window.CanvasEmptyState.dismiss();
    } else {
        const es = document.getElementById('canvasEmptyState');
        if (es) { es.classList.add('is-hidden'); es.style.display = 'none'; }
    }
    if(window.AppState && typeof window.AppState.resetOnTemplateChange === 'function') {
        window.AppState.resetOnTemplateChange('canva');
    }
    if(typeof _kolajTemizle === 'function') _kolajTemizle();
    
    document.querySelectorAll('.normal-el').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.canva-generated, .canva-panel').forEach(e => e.remove());
    
    const photoLayer = document.getElementById('photo-layer');
    const canvaRenderLayer = document.getElementById('canva-render-layer');
    if(!canvaRenderLayer) return;
        // IMPORTANT: Keep photo-layer visible for background!
      if(photoLayer) {
          photoLayer.style.setProperty('display', 'block', 'important');
          photoLayer.style.opacity = '1';
          photoLayer.style.visibility = 'visible';
          
          // Apply background settings globally
          const xCtrl = document.getElementById('photoXCtrl');
          const yCtrl = document.getElementById('photoYCtrl');
          const zoomCtrl = document.getElementById('photoZoomCtrl');
          
          // YENİ: Şablon değiştiğinde zoom ve pan'i zorla sıfırla ki görsel patlamasın/zoomlu gelmesin!
          if (xCtrl) xCtrl.value = 50;
          if (yCtrl) yCtrl.value = 50;
          if (zoomCtrl) zoomCtrl.value = 100;
          
          const x = 50;
          const y = 50;
          const zoom = 100;
          const sizeStr = 'cover';
          
          if(typeof applyPhotoPos === 'function') applyPhotoPos();
          
          const userPhoto = (typeof uploadedImgUrl !== 'undefined' && uploadedImgUrl && uploadedImgUrl.length > 50 && !uploadedImgUrl.includes('empty'))
              ? uploadedImgUrl
              : ((typeof masterImageBase64 !== 'undefined' && masterImageBase64 && masterImageBase64.length > 50 && !masterImageBase64.includes('empty'))
                  ? masterImageBase64
                  : 'assets/luxury_villa.jpg');
          photoLayer.style.backgroundImage = "url('" + userPhoto + "')";
          
          photoLayer.style.backgroundPosition = x + "% " + y + "%";
          photoLayer.style.backgroundSize = sizeStr;
      }
    canvaRenderLayer.style.display = 'block';
    if(typeof isCanvaMode !== 'undefined') isCanvaMode = true;
    else window.isCanvaMode = true;
    
    // 1920x1080 referansina gore gercek cozunurluk hesaplamalari
    const canvasEl = document.getElementById('canvas-container');
    const fullW = parseInt(canvasEl.style.width) || 1920;
    const fullH = parseInt(canvasEl.style.height) || 1080;
    const scaleXFn = (val) => (val / 1920) * fullW;
    const scaleYFn = (val) => (val / 1080) * fullH;
    
    const isMob = window.innerWidth <= 768 || (typeof window.isMobileDevice === 'function' && window.isMobileDevice());
    const scaleMin = (val, isFont = false) => {
        let scaled = val * Math.min(fullW/1920, fullH/1080);
        if (isFont && isMob) {
            // Akıllı Mobil Okunabilirlik Ölçekleme:
            // 16-24px arası küçük detay/özellik yazılarını %38 artırarak taban 26px yapar
            if (val <= 24) scaled = Math.max(scaled * 1.38, 26 * Math.min(fullW/1920, fullH/1080));
            else if (val <= 32) scaled = Math.max(scaled * 1.25, 34 * Math.min(fullW/1920, fullH/1080));
            else if (val <= 44) scaled = Math.max(scaled * 1.12, 46 * Math.min(fullW/1920, fullH/1080));
        }
        return scaled;
    };
    
    let fHtml = htmlString;
    // Scale inline CSS
    fHtml = fHtml.replace(/font-size:\$\{scaleY\((\d+)\)\}/g, (m, p1) => 'font-size:' + Math.round(scaleMin(parseInt(p1, 10), true)));
    fHtml = fHtml.replace(/font-size:\$\{scaleX\((\d+)\)\}/g, (m, p1) => 'font-size:' + Math.round(scaleMin(parseInt(p1, 10), true)));
    fHtml = fHtml.replace(/font-size:\$\{scaleMin\((\d+)\)\}/g, (m, p1) => 'font-size:' + Math.round(scaleMin(parseInt(p1, 10), true)));
    fHtml = fHtml.replace(/padding:\$\{scaleMin\((\d+)\)\}/g, (m, p1) => 'padding:' + Math.round(scaleMin(parseInt(p1, 10), false)));
    fHtml = fHtml.replace(/\$\{scaleMin\((\d+)\)\}/g, (m, p1) => Math.round(scaleMin(parseInt(p1, 10), false)));
    fHtml = fHtml.replace(/\$\{scaleX\((\d+)\)\}/g, (m, p1) => Math.round(scaleXFn(parseInt(p1, 10))));
    fHtml = fHtml.replace(/\$\{scaleY\((\d+)\)\}/g, (m, p1) => Math.round(scaleYFn(parseInt(p1, 10))));
    fHtml = fHtml.replace(/\$\{fullH\}/g, fullH);
    
    canvaRenderLayer.innerHTML = fHtml;
    
    // Bind interaction logic
    canvaRenderLayer.querySelectorAll('.photo-panel').forEach(el => {
        if(typeof _preparePhoto === 'function') _preparePhoto(el);
        if(typeof bindPhotoPanel === 'function') enablePhotoDrag(el);
        el.addEventListener('dblclick', (e) => {
            e.preventDefault();
            e.stopPropagation();
            el.dataset.zpScale = '1';
            el.dataset.zpX = '0';
            el.dataset.zpY = '0';
            delete el.dataset.sX;
            delete el.dataset.sY;
            if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(el);
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        });
    });
    canvaRenderLayer.querySelectorAll('.editable-text').forEach(el => {
        if(typeof enableInlineEdit === 'function') enableInlineEdit(el);
    });
    
    requestAnimationFrame(() => {
        if(typeof applyPhotoFilters === 'function') applyPhotoFilters();
        if(typeof redrawAll === 'function') redrawAll();
        if(window.TemplateFrame && typeof window.TemplateFrame.onTemplateChanged === 'function') {
            window.TemplateFrame.onTemplateChanged(window.activeCanvaId || 'canva', 'canva');
        }
    });
};

/**
 * Tuvale Serbest / Yalın Metin Ekle (ui/element.js köprüsü)
 */
window.addCustomTextOnly = function(initialText) {
    if (typeof window.createCustomTextOnly === 'function') {
        return window.createCustomTextOnly(initialText);
    } else if (typeof addCustomTextOnly === 'function' && addCustomTextOnly !== window.addCustomTextOnly) {
        return addCustomTextOnly(initialText);
    }
};

/**
 * Tuvale Çerçeveli Kutu Başlık / Metin Ekle (ui/element.js köprüsü)
 */
window.addCustomTextBox = function(initialText) {
    if (typeof window.createCustomTextBox === 'function') {
        return window.createCustomTextBox(initialText);
    } else if (typeof addCustomTextBox === 'function' && addCustomTextBox !== window.addCustomTextBox) {
        return addCustomTextBox(initialText);
    }
};

/**
 * Rozet ve Vurgu Kısayolları (OmniSearch Uyumlu)
 */
window.addCallout = function() {
    if (typeof window.addCalloutPreset === 'function') {
        window.addCalloutPreset('gold');
    } else if (typeof window.addSVGCalloutToCanvas === 'function') {
        window.addSVGCalloutToCanvas({ name: 'Fırsat', svg: '<svg width="200" height="50" viewBox="0 0 200 50"><rect width="200" height="50" rx="8" fill="rgba(15,23,42,0.9)" stroke="#f59e0b" stroke-width="2"/><text x="100" y="30" text-anchor="middle" fill="#fff" font-size="16" font-weight="700">FIRSAT PORTFÖY</text></svg>' });
    }
};

window.addNeonCallout = function() {
    if (typeof window.addNeonText === 'function') {
        window.addNeonText('fully-lit', '#00f0ff', 'NEON VURGU');
    }
};

/**
 * Giriş Sekmesi Örnek Veri Doldurucu
 */
window.fillSampleData = function() {
    const sampleText = "📍 İzmir / Urla / İskele Mah.\n📐 450 m² İmarlı Arsa\n🏗️ %40 - 2 Kat Konut İmarlı\n🛣️ Yola 22m Cepheli\n⚡ Elektrik, Su ve Doğalgaz Hazır\n🏖️ Denize 600m Mesafede\n💰 Fiyat: 2.850.000 TL";
    const aiText = document.getElementById('aiText');
    if (aiText) {
        aiText.value = sampleText;
    }
    const desc = document.getElementById('descInput');
    if (desc) {
        desc.value = sampleText;
        if (typeof window.onDescInputChanged === 'function') window.onDescInputChanged();
        if (typeof smartParse === 'function') smartParse();
        if (typeof showToast === 'function') showToast('Örnek ilan yüklendi ve süzüldü.', 'success');
    }
};

/**
 * Fotoğraf Ayarlarını Sıfırlama
 */
window.resetAllPhotoAdjustments = function() {
    if (typeof resetFilters === 'function') resetFilters();
    if (typeof resetPhotoPos === 'function') resetPhotoPos();
    if (typeof showToast === 'function') showToast('Tüm fotoğraf ayarları sıfırlandı.', 'info');
};

/**
 * Pano Metnini Ayarlama ve Süzme
 */
window.setRawText = function(text) {
    const aiText = document.getElementById('aiText');
    if (aiText) aiText.value = text || '';
    const desc = document.getElementById('descInput');
    if (desc) {
        desc.value = text || '';
        if (typeof window.onDescInputChanged === 'function') window.onDescInputChanged();
    }
};

window.parseText = function() {
    if (typeof smartParse === 'function') {
        smartParse();
    }
};

/**
 * Seslendirme Stüdyosunu Açma
 */
window.openVoiceoverStudio = function() {
    if (typeof switchTab === 'function') switchTab('data');
    if (typeof window.switchAiMainTab === 'function') {
        window.switchAiMainTab('voiceover');
    }
};


