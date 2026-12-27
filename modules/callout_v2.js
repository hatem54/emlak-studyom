/**
 * ============================================
 * CALLOUT MODULE
 * modules/callout.js
 * ============================================
 * 
 * --- MOBIL DOKUNMATIK DESTEGI ICIN TOUCH-TO-MOUSE PROXY ---
 * (Otomatik enjekte edildi)
 */
// Touch handling is managed per element and via core/drag.js
/**
 * 

 * Bağımlılıklar:
 * - config.js
 * - core/drag.js
 * 
 * Kullanılan yerler:
 * - main.js
 */

function renderCalloutPanel(){
    const acc = document.getElementById('calloutAccordion');
    if (!acc) return;
    acc.innerHTML = '';

    const resetCalloutAccordions = () => {
        acc.querySelectorAll('.accordion-body').forEach(b => b.style.display = 'none');
        acc.querySelectorAll('.accordion-header').forEach(h => h.classList.remove('active'));
    };

    const stripLeadingEmoji = (str) => String(str || '')
        .replace(/^[\u{1F300}-\u{1FAFF}\u{2300}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F\u200D\s]+/gu, '')
        .trim();

    const catIconMap = {
        fiyat: 'fa-turkish-lira-sign',
        metrekare: 'fa-ruler-combined',
        oda: 'fa-bed',
        konum: 'fa-location-dot',
        arsa: 'fa-tree',
        ozellik: 'fa-star',
        luks: 'fa-gem',
        numarali: 'fa-list-ol',
        ok: 'fa-arrow-right-long',
        kurdele: 'fa-ribbon',
        kat: 'fa-building',
        anahtar: 'fa-key',
        iletisim: 'fa-phone',
        video: 'fa-video',
        randevu: 'fa-calendar-check',
        tarim: 'fa-seedling',
        ticari: 'fa-building',
        acil: 'fa-bolt',
        imza: 'fa-award'
    };

    const sections = [];
    const registerSection = (order, title, header, body, displayMode) => {
        header.dataset.catTitle = title;
        body.dataset.displayMode = displayMode || 'block';
        sections.push({ order, title, header, body });
    };

    const MIXED_SVG_DIRS = ['bl', 'br', 'down', 'right', 'left', 'tr', 'tl', 'up'];
    let svgCardIdx = 0;

    const appendSvgBtnTo = (gridEl, item, catTitle) => {
        const btn = document.createElement('div');
        btn.className = 'callout-svg-btn';
        const svgStr = item.svg || '';
        const dir = item.defaultDir || MIXED_SVG_DIRS[svgCardIdx % MIXED_SVG_DIRS.length];
        svgCardIdx++;
        const previewRaw = (window.DynamicCallout && typeof window.DynamicCallout.renderMixedSvgPreview === 'function')
            ? window.DynamicCallout.renderMixedSvgPreview(svgStr, dir)
            : svgStr;
        const isEnMode = Boolean(window.ES_I18N && window.ES_I18N.isEn());
        const previewSvg = isEnMode ? window.ES_I18N.translateSvgMarkup(previewRaw) : previewRaw;
        const displayName = (isEnMode && typeof window.t === 'function') ? window.t(item.name || '') : (item.name || '');
        btn.innerHTML = `<div class="callout-svg-preview">${previewSvg}</div><div class="callout-svg-name">${displayName}</div>`;
        const plainSvgText = (svgStr + ' ' + previewSvg).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&');
        btn.dataset.searchText = ((item.name || '') + ' ' + displayName + ' ' + plainSvgText).toLocaleLowerCase('tr-TR');
        const itemWithCat = Object.assign({}, item, { category: catTitle || '', defaultDir: dir });
        btn.onclick = () => addSVGCalloutToCanvas(itemWithCat);
        gridEl.appendChild(btn);
    };

    // En üstte Favori / Son Kullanılanlar bölümü
    if (window.CalloutQuickTools && typeof window.CalloutQuickTools.createRecentSection === 'function') {
        const recentSec = window.CalloutQuickTools.createRecentSection();
        if (recentSec && recentSec.header && recentSec.body) {
            acc.appendChild(recentSec.header);
            acc.appendChild(recentSec.body);
        }
    }

    // 1. SADE & DİNAMİK OKLU KARTLAR (54 MİXKİT TARZI ŞABLON)
    if (Array.isArray(window.MIXKIT_CALLOUT_TEMPLATES) && window.MIXKIT_CALLOUT_TEMPLATES.length > 0 && window.DynamicCallout) {
        const dynTitle = 'Sade & Dinamik Oklu Kartlar';
        const dynHeader = document.createElement('div');
        dynHeader.className = 'accordion-header';
        dynHeader.innerHTML = `<span style="display:flex; align-items:center; gap:7px;"><i class="fa-solid fa-location-arrow" style="color:#0284c7;"></i><span>${dynTitle}</span></span><i class="fa-solid fa-chevron-down arrow" style="font-size:12px;"></i>`;

        const dynBody = document.createElement('div');
        dynBody.className = 'accordion-body';
        dynBody.id = 'dynamicMixkitSection';
        dynBody.style.display = 'none';

        const filterGroups = [
            { id: 'all', label: 'Tümü' },
            { id: 'mixkit', label: 'Mixkit Temel' },
            { id: 'konum', label: 'Konum' },
            { id: 'arsa', label: 'Arsa & İmar' },
            { id: 'konut', label: 'Konut' },
            { id: 'fiyat', label: 'Fiyat' },
            { id: 'iletisim', label: 'İletişim' },
            { id: 'sade', label: 'Ultra Sade' }
        ];

        const toolbar = document.createElement('div');
        toolbar.className = 'dco-gallery-toolbar';
        const dynGrid = document.createElement('div');
        dynGrid.className = 'callout-svg-grid';

        const renderFilteredDynamic = (grpId) => {
            dynGrid.querySelectorAll('.callout-svg-btn').forEach(card => {
                card.style.display = (grpId === 'all' || card.dataset.dcoGroup === grpId) ? '' : 'none';
            });
        };

        filterGroups.forEach((fg, idx) => {
            const pill = document.createElement('button');
            pill.type = 'button';
            pill.className = 'dco-filter-pill' + (idx === 0 ? ' active' : '');
            pill.textContent = fg.label;
            pill.onclick = () => {
                toolbar.querySelectorAll('.dco-filter-pill').forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                renderFilteredDynamic(fg.id);
            };
            toolbar.appendChild(pill);
        });

        window.MIXKIT_CALLOUT_TEMPLATES.forEach(tpl => {
            const btn = document.createElement('div');
            btn.className = 'callout-svg-btn';
            btn.dataset.dcoGroup = tpl.group || 'sade';
            btn.dataset.searchText = [tpl.name, tpl.badge, tpl.title, tpl.subtitle, tpl.keywords].filter(Boolean).join(' ').toLocaleLowerCase('tr-TR');
            btn.innerHTML = `<div class="callout-svg-preview">${window.DynamicCallout.renderPreviewCard(tpl)}</div><div class="callout-svg-name">${tpl.name}</div>`;
            btn.onclick = () => window.DynamicCallout.createDynamicCallout(tpl);
            dynGrid.appendChild(btn);
        });

        dynBody.appendChild(toolbar);
        dynBody.appendChild(dynGrid);

        dynHeader.onclick = () => {
            const isOpen = dynBody.style.display === 'block';
            resetCalloutAccordions();
            if (!isOpen) {
                dynBody.style.display = 'block';
                dynHeader.classList.add('active');
            }
        };
        registerSection(1, dynTitle, dynHeader, dynBody, 'block');
    }

    // 2..8. BİRLEŞTİRİLMİŞ VE KULLANIM SIRASINA GÖRE DİZİLMİŞ KATEGORİLER
    const libGroups = [
        {
            order: 2,
            title: 'Konum, Pin & Çevre',
            icon: 'fa-location-dot',
            keys: ['konum', 'bestseller_Bestseller_03_Map_Pin_Price_Markers', 'bestseller_Bestseller_02_Animark_Circular_Inset']
        },
        {
            order: 3,
            title: 'Oklar, Ölçü & Sınır Cetvelleri',
            icon: 'fa-ruler-combined',
            keys: ['ok', 'metrekare', 'bestseller_Bestseller_04_Blueprint_Dimension_CAD', 'bestseller_Bestseller_06_Target_Area_Zone_Brackets']
        },
        {
            order: 4,
            title: 'Arsa, Arazi & Tapu',
            icon: 'fa-tree',
            keys: ['arsa', 'anahtar', 'tarim']
        },
        {
            order: 5,
            title: 'Fiyat, Fırsat & Kurdele',
            icon: 'fa-turkish-lira-sign',
            keys: ['fiyat', 'kurdele', 'acil', 'imza', 'ticari']
        },
        {
            order: 6,
            title: 'Konut, Oda, Kat & Özellikler',
            icon: 'fa-house',
            keys: ['oda', 'kat', 'ozellik', 'luks', 'bestseller_Bestseller_08_MultiRow_Spec_Checklist']
        },
        {
            order: 7,
            title: 'Pro Kartlar & Renk Paletleri',
            icon: 'fa-layer-group',
            keys: [
                'bestseller_Bestseller_01_Clean_Glass_Chevrons',
                'bestseller_Bestseller_05_AutoResize_Minimal_Corp',
                'bestseller_Bestseller_07_Infographic_Radial_Prog',
                'bestseller_Bestseller_10_Cyberpunk_Saber_HUD'
            ],
            includeTekPalets: true,
            catchAll: true
        },
        {
            order: 8,
            title: 'İletişim, Danışman & Video',
            icon: 'fa-phone',
            keys: ['iletisim', 'randevu', 'video', 'bestseller_Bestseller_09_Agent_Social_Notif_UI']
        }
    ];

    const mergedLibraries = [];
    if (typeof CALLOUT_LIBRARY !== 'undefined' && CALLOUT_LIBRARY) mergedLibraries.push(CALLOUT_LIBRARY);
    if (typeof window.PRO_CALLOUT_LIBRARY !== 'undefined' && window.PRO_CALLOUT_LIBRARY) mergedLibraries.push(window.PRO_CALLOUT_LIBRARY);

    const allLibEntries = [];
    mergedLibraries.forEach(libObj => {
        Object.keys(libObj).forEach(catKey => {
            const cat = libObj[catKey];
            if (cat && Array.isArray(cat.items) && cat.items.length > 0) {
                allLibEntries.push({ catKey, cat });
            }
        });
    });

    const consumedKeys = new Set();
    libGroups.forEach(grp => {
        const matchedEntries = [];
        grp.keys.forEach(k => {
            const found = allLibEntries.find(e => e.catKey === k && !consumedKeys.has(e.catKey));
            if (found) {
                consumedKeys.add(found.catKey);
                matchedEntries.push(found);
            }
        });
        if (grp.includeTekPalets) {
            allLibEntries.forEach(e => {
                if (!consumedKeys.has(e.catKey) && e.catKey.startsWith('tek_')) {
                    consumedKeys.add(e.catKey);
                    matchedEntries.push(e);
                }
            });
        }
        if (grp.catchAll) {
            allLibEntries.forEach(e => {
                if (!consumedKeys.has(e.catKey)) {
                    consumedKeys.add(e.catKey);
                    matchedEntries.push(e);
                }
            });
        }

        if (matchedEntries.length === 0) return;

        const header = document.createElement('div');
        header.className = 'accordion-header';
        header.innerHTML = `<span style="display:flex; align-items:center; gap:7px;"><i class="fa-solid ${grp.icon}" style="color:#0284c7;"></i><span>${grp.title}</span></span><i class="fa-solid fa-chevron-down arrow" style="font-size:12px;"></i>`;

        const body = document.createElement('div');
        body.className = 'accordion-body callout-svg-grid';
        body.style.display = 'none';

        const normalizeSvgSignature = (svgText) => String(svgText || '')
            .replace(/<defs>[\s\S]*?<\/defs>/g, '')
            .replace(/url\(#[^)]+\)/g, 'url(#U)')
            .replace(/#[0-9a-fA-F]{3,8}/g, '#C')
            .replace(/>[^<]+</g, '>T<')
            .replace(/\s+/g, ' ')
            .trim();

        const seenSigCounts = new Map();
        matchedEntries.forEach(({ catKey, cat }) => {
            const cleanSub = stripLeadingEmoji(cat.title) || catKey;
            cat.items.forEach(item => {
                const sig = normalizeSvgSignature(item.svg);
                const count = seenSigCounts.get(sig) || 0;
                // Yapısı ve şekli birebir aynı mükerrer kopyaları sadeleştir (en fazla 1 renk örneği tut)
                if (sig && count >= 1) return;
                seenSigCounts.set(sig, count + 1);
                appendSvgBtnTo(body, item, cleanSub);
            });
        });

        header.onclick = () => {
            const isOpen = body.style.display === 'grid';
            resetCalloutAccordions();
            if (!isOpen) {
                body.style.display = 'grid';
                header.classList.add('active');
            }
        };

        registerSection(grp.order, grp.title, header, body, 'grid');
    });

    // 9. NUMARALI İŞARETLEYİCİLER & MAVİ NEON İKONLAR (BİRLEŞİK)
    const numEntry = allLibEntries.find(e => e.catKey === 'numarali');
    const hasNeon = (typeof NEON_CALLOUTS !== 'undefined' && Array.isArray(NEON_CALLOUTS) && NEON_CALLOUTS.length > 0);
    if (numEntry || hasNeon) {
        const numTitle = 'Numaralar & Neon İkonlar';
        const numHeader = document.createElement('div');
        numHeader.className = 'accordion-header';
        numHeader.innerHTML = `<span style="display:flex; align-items:center; gap:7px;"><i class="fa-solid fa-bolt" style="color:#0284c7;"></i><span>${numTitle}</span></span><i class="fa-solid fa-chevron-down arrow" style="font-size:12px;"></i>`;

        const numBody = document.createElement('div');
        numBody.className = 'accordion-body';
        numBody.style.display = 'none';

        if (numEntry) {
            const svgSubGrid = document.createElement('div');
            svgSubGrid.className = 'callout-svg-grid';
            svgSubGrid.style.marginBottom = hasNeon ? '10px' : '0';
            numEntry.cat.items.forEach(item => appendSvgBtnTo(svgSubGrid, item, 'Numaralı İşaretleyiciler'));
            numBody.appendChild(svgSubGrid);
        }

        if (hasNeon) {
            const neonSubGrid = document.createElement('div');
            neonSubGrid.className = 'callout-neon-grid';
            NEON_CALLOUTS.forEach(n => {
                const card = document.createElement('div');
                card.className = 'neon-callout-card';
                card.dataset.searchText = String(n.text || '').toLocaleLowerCase('tr-TR');
                const lines = n.text.split('\n');
                card.innerHTML = `
                    <div class="neon-callout-icon-ring"><i class="${n.icon}"></i></div>
                    <div class="neon-callout-label">${lines.join('<br>')}</div>
                `;
                card.onclick = () => addNeonToCanvas(n);
                neonSubGrid.appendChild(card);
            });
            numBody.appendChild(neonSubGrid);
        }

        numHeader.onclick = () => {
            const isOpen = numBody.style.display === 'block';
            resetCalloutAccordions();
            if (!isOpen) {
                numBody.style.display = 'block';
                numHeader.classList.add('active');
            }
        };
        registerSection(9, numTitle, numHeader, numBody, 'block');
    }

    // 10. ÖGELER & VEKTÖRLER (ALT SIRADA)
    const otherHeader = document.createElement('div');
    otherHeader.className = 'accordion-header';
    otherHeader.innerHTML = `
        <span style="display:flex; align-items:center; gap:7px;">
            <i class="fa-solid fa-shapes" style="color:#0284c7;"></i>
            <span>Ögeler &amp; Vektörler</span>
        </span>
        <i class="fa-solid fa-chevron-down arrow" style="font-size:12px;"></i>
    `;

    const otherBody = document.createElement('div');
    otherBody.className = 'accordion-body';
    otherBody.id = 'otherCalloutsSection';
    otherBody.style.display = 'none';
    otherBody.innerHTML = `
        <p style="font-size:10.5px; color:var(--text-muted, #64748b); margin-bottom:8px; line-height:1.4;">
            Zengin renkli emlak, peyzaj ve mimari illüstrasyonlar. Tıklayarak tuvale ekleyin.
        </p>
        <div id="otherCalloutsPills" class="other-callouts-pills" style="display:flex; gap:4px; overflow-x:auto; padding-bottom:4px; margin-bottom:8px;"></div>
        <div class="other-callout-search-wrap" style="position:relative; margin-bottom:8px;">
            <input type="text" id="otherCalloutsSearch" class="other-callout-search-input" placeholder="Öge veya vektör ara: ev, ağaç, havuz, araba..." autocomplete="off" style="width:100%; padding:5px 8px 5px 26px; font-size:11px; border:1px solid #cbd5e1; border-radius:6px; background:#ffffff; color:#0f172a; box-sizing:border-box;">
            <i class="fa-solid fa-magnifying-glass" style="position:absolute; left:8px; top:8px; font-size:11px; color:#94a3b8; pointer-events:none;"></i>
            <button type="button" id="otherCalloutsClearSearch" class="other-callout-search-clear" title="Temizle" style="position:absolute; right:8px; top:6px; background:none; border:none; color:#94a3b8; cursor:pointer; font-size:14px; line-height:1;">&times;</button>
        </div>
        <div id="otherCalloutsStatus" class="other-callouts-status" style="display:none; font-size:11px; color:#0284c7; margin-bottom:6px;"></div>
        <div id="otherCalloutsGrid" class="other-callouts-grid" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(85px, 1fr)); gap:6px; max-height:260px; overflow-y:auto; padding-right:2px;"></div>
    `;
    otherHeader.onclick = () => {
        const isOpen = otherBody.style.display === 'block';
        resetCalloutAccordions();
        if (!isOpen) {
            otherBody.style.display = 'block';
            otherHeader.classList.add('active');
            if (window.OtherCalloutsManager && typeof window.OtherCalloutsManager.init === 'function') {
                window.OtherCalloutsManager.init();
            }
        }
    };
    registerSection(10, 'Ögeler & Vektörler', otherHeader, otherBody, 'block');

    // 11. 3D EMLAK & ÇİT ÖGELERİ (EN ALTTA)
    const estateHeader = document.createElement('div');
    estateHeader.className = 'accordion-header';
    estateHeader.innerHTML = `
        <span style="display:flex; align-items:center; gap:7px;">
            <i class="fa-solid fa-cube" style="color:#0284c7;"></i>
            <span>3D Emlak &amp; Çit Ögeleri</span>
        </span>
        <i class="fa-solid fa-chevron-down arrow" style="font-size:12px;"></i>
    `;
    const estateBody = document.createElement('div');
    estateBody.className = 'accordion-body';
    estateBody.id = 'estate3DShowcaseSection';
    estateBody.style.display = 'none';
    estateBody.innerHTML = `
        <p style="font-size:10.5px; color:var(--text-muted, #64748b); margin-bottom:8px; line-height:1.4;">
            Tıkladığınız öge doğrudan 3D sahneye ayakta yerleşir; yükseklik, açı ve boyutunu anında ayarlayabilirsiniz.
        </p>
        <div class="estate-3d-cat-tabs" id="estate3DCatTabs" style="display:flex; gap:4px; overflow-x:auto; padding-bottom:4px; margin-bottom:8px;"></div>
        <div style="position:relative; margin-bottom:8px;">
            <input type="text" id="estate3DSearchInput" placeholder="Model ara: çit, bungalov, tabela, havuz..." style="width:100%; padding:5px 8px 5px 26px; font-size:11px; border:1px solid #cbd5e1; border-radius:6px; background:#ffffff; color:#0f172a; box-sizing:border-box;">
            <i class="fa-solid fa-magnifying-glass" style="position:absolute; left:8px; top:8px; font-size:11px; color:#94a3b8; pointer-events:none;"></i>
        </div>
        <div class="estate-3d-grid" id="estate3DGrid" style="display:grid; grid-template-columns:repeat(2, 1fr); gap:6px; max-height:260px; overflow-y:auto; padding-right:2px;"></div>
        <div style="margin-top:8px; padding-top:8px; border-top:1px dashed rgba(148,163,184,0.4); display:flex; gap:6px;">
            <button type="button" class="btn-action" onclick="document.getElementById('callout3DGltfInput').click();" style="flex:1; margin:0; padding:6px 8px; font-size:11px; font-weight:700; justify-content:center; gap:6px; white-space:nowrap;" title="Bilgisayarınızdan .glb veya .gltf 3D modeli yükleyin">
                <i class="fa-solid fa-file-arrow-up"></i> 3D Model
            </button>
            <input type="file" id="callout3DGltfInput" accept=".glb,.gltf" style="display:none;" onchange="if(window.ThreeDEngine && window.ThreeDEngine.loadGLBFile) window.ThreeDEngine.loadGLBFile(this.files[0]); this.value='';">
        </div>
    `;
    estateHeader.onclick = () => {
        const isOpen = estateBody.style.display === 'block';
        resetCalloutAccordions();
        if (!isOpen) {
            estateBody.style.display = 'block';
            estateHeader.classList.add('active');
            if (window.Estate3DLibrary && typeof window.Estate3DLibrary.initShowcase === 'function') {
                window.Estate3DLibrary.initShowcase();
            }
        }
    };
    registerSection(11, '3D Emlak & Çit Ögeleri', estateHeader, estateBody, 'block');

    // Başlıkları kullanım önceliğine göre sırala
    sections.sort((a, b) => a.order - b.order);
    sections.forEach(sec => {
        acc.appendChild(sec.header);
        acc.appendChild(sec.body);
    });

    if (window.Estate3DLibrary && typeof window.Estate3DLibrary.initShowcase === 'function') {
        window.Estate3DLibrary.initShowcase();
    }
    if (window.OtherCalloutsManager && typeof window.OtherCalloutsManager.init === 'function') {
        window.OtherCalloutsManager.init();
    }
}

window.filterCalloutAccordion = function(rawQuery) {
    const acc = document.getElementById('calloutAccordion');
    if (!acc) return;
    const q = String(rawQuery || '').trim().toLocaleLowerCase('tr-TR');

    const oldEmpty = acc.querySelector('.callout-accordion-empty');
    if (oldEmpty) oldEmpty.remove();

    const headers = Array.from(acc.querySelectorAll(':scope > .accordion-header'));
    if (!q) {
        headers.forEach(h => {
            const b = h.nextElementSibling;
            if (h.id === 'recentCalloutsHeader' && b && b.children.length === 0) {
                h.style.display = 'none';
                b.style.display = 'none';
                return;
            }
            h.style.display = 'flex';
            h.classList.remove('active');
            if (b && b.classList.contains('accordion-body')) {
                b.style.display = 'none';
                b.querySelectorAll('.callout-svg-btn, .neon-callout-card').forEach(c => { c.style.display = ''; });
                if (b.id === 'dynamicMixkitSection') {
                    b.querySelectorAll('.dco-filter-pill').forEach((p, idx) => p.classList.toggle('active', idx === 0));
                }
            }
        });
        const estInp = document.getElementById('estate3DSearchInput');
        if (estInp && estInp.value) { estInp.value = ''; estInp.dispatchEvent(new Event('input')); }
        const othInp = document.getElementById('otherCalloutsSearch');
        if (othInp && othInp.value) { othInp.value = ''; othInp.dispatchEvent(new Event('input')); }
        return;
    }

    let visibleCount = 0;
    headers.forEach(h => {
        const b = h.nextElementSibling;
        if (!b || !b.classList.contains('accordion-body')) return;
        const catTitle = (h.dataset.catTitle || h.textContent || '').toLocaleLowerCase('tr-TR');
        const titleMatch = catTitle.includes(q);
        let sectionMatched = false;

        if (b.id === 'estate3DShowcaseSection') {
            const estMatches = (window.Estate3DLibrary && typeof window.Estate3DLibrary.search === 'function')
                ? window.Estate3DLibrary.search(q, 'all') : [];
            if (titleMatch || estMatches.length > 0) {
                sectionMatched = true;
                h.style.display = 'flex';
                h.classList.add('active');
                b.style.display = 'block';
                const estInp = document.getElementById('estate3DSearchInput');
                if (estInp) {
                    estInp.value = estMatches.length > 0 ? rawQuery : '';
                    estInp.dispatchEvent(new Event('input'));
                }
            }
        } else if (b.id === 'otherCalloutsSection') {
            let othMatches = 0;
            if (window.OtherCalloutsManager && Array.isArray(window.OtherCalloutsManager.localItems)) {
                const normFn = window.OtherCalloutsManager.normalizeTr ? (s) => window.OtherCalloutsManager.normalizeTr(s) : (s) => String(s || '').toLowerCase();
                const qN = normFn(q);
                othMatches = window.OtherCalloutsManager.localItems.filter(it => normFn(it.title).includes(qN) || normFn(it.keywords || '').includes(qN)).length;
            }
            if (titleMatch || othMatches > 0) {
                sectionMatched = true;
                h.style.display = 'flex';
                h.classList.add('active');
                b.style.display = 'block';
                const othInp = document.getElementById('otherCalloutsSearch');
                if (othInp) {
                    othInp.value = othMatches > 0 ? rawQuery : '';
                    othInp.dispatchEvent(new Event('input'));
                }
            }
        } else {
            const cards = Array.from(b.querySelectorAll('.callout-svg-btn, .neon-callout-card'));
            let matchedCards = 0;
            cards.forEach(c => {
                const hay = c.dataset.searchText || c.textContent.toLocaleLowerCase('tr-TR');
                const ok = titleMatch || hay.includes(q);
                c.style.display = ok ? '' : 'none';
                if (ok) matchedCards++;
            });
            if (matchedCards > 0) {
                sectionMatched = true;
                h.style.display = 'flex';
                h.classList.add('active');
                b.style.display = b.dataset.displayMode || 'grid';
            }
        }

        if (sectionMatched) {
            visibleCount++;
        } else {
            h.style.display = 'none';
            h.classList.remove('active');
            b.style.display = 'none';
        }
    });

    if (visibleCount === 0) {
        const emptyEl = document.createElement('div');
        emptyEl.className = 'callout-accordion-empty';
        emptyEl.textContent = 'Aramayla eşleşen rozet veya öge bulunamadı.';
        acc.appendChild(emptyEl);
    }
};

function addSVGCalloutToCanvas(item) {
    const workArea = document.getElementById('workArea') || document.getElementById('canvas-container') || document.querySelector('.main-preview');
    if(!workArea) { alert('Canvas alanı bulunamadı!'); return; }
    if (window.CalloutQuickTools && typeof window.CalloutQuickTools.recordUsage === 'function') {
        window.CalloutQuickTools.recordUsage('svg', item);
    }
    
    const wrap = document.createElement('div');
    wrap.className = 'callout-wrap svg-callout draggable';
    wrap.style.cssText = `
        position: absolute;
        z-index: 500;
        cursor: move;
    `;
    
    const el = document.createElement('div');
    el.className = 'callout-item callout-svg-container';
    el.style.cssText = `
        transform-origin: top left;
        user-select: none;
        width: 100%;
        height: 100%;
    `;
    let svgHtml = item.svg;
    if (typeof window.makeSvgIdsUnique === 'function') {
        svgHtml = window.makeSvgIdsUnique(svgHtml, 'co_');
    } else {
        const uniqueSuffix = '_' + Math.random().toString(36).substr(2, 6);
        const idMatches = svgHtml.match(/id=["']([^"']+)["']/g);
        if (idMatches) {
            idMatches.forEach(match => {
                const m = match.match(/id=["']([^"']+)["']/);
                if (!m) return;
                const originalId = m[1];
                const escapedId = originalId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const newId = originalId + uniqueSuffix;
                svgHtml = svgHtml.replace(new RegExp(`id=(["'])${escapedId}\\1`, 'g'), `id="${newId}"`);
                svgHtml = svgHtml.replace(new RegExp(`url\\(#${escapedId}\\)`, 'g'), `url(#${newId})`);
                svgHtml = svgHtml.replace(new RegExp(`href=(["'])#${escapedId}\\1`, 'g'), `href="#${newId}"`);
                svgHtml = svgHtml.replace(new RegExp(`xlink:href=(["'])#${escapedId}\\1`, 'g'), `xlink:href="#${newId}"`);
            });
        }
    }
    
    const wMatch = item.svg ? item.svg.match(/width="([\d.]+)"/) : null;
    const hMatch = item.svg ? item.svg.match(/height="([\d.]+)"/) : null;
    const vbMatch = item.svg ? item.svg.match(/viewBox="([^"]+)"/) : null;
    
    let defaultW = 240;
    let defaultH = 120;
    
    if (wMatch && hMatch) {
        defaultW = parseFloat(wMatch[1]) || 240;
        defaultH = parseFloat(hMatch[1]) || 120;
    } else if (vbMatch) {
        const parts = vbMatch[1].trim().split(/[\s,]+/);
        if (parts.length === 4) {
            defaultW = parseFloat(parts[2]) || 240;
            defaultH = parseFloat(parts[3]) || 120;
        }
    }
    
    if (!svgHtml.includes('viewBox=')) {
        svgHtml = svgHtml.replace(/<svg\b([^>]*)>/i, `<svg viewBox="0 0 ${defaultW} ${defaultH}" $1>`);
    }
    
    // Subpixel & geometric precision for crisp lines
    if (!svgHtml.includes('shape-rendering=')) {
        svgHtml = svgHtml.replace(/<svg\b([^>]*)>/i, `<svg shape-rendering="geometricPrecision" text-rendering="geometricPrecision" $1>`);
    }
    
    if (svgHtml.includes('preserveAspectRatio="none"')) {
        // oklar dışında sünmeyi engelle
    } else if (!svgHtml.includes('preserveAspectRatio=')) {
        svgHtml = svgHtml.replace(/<svg\b([^>]*)>/i, `<svg preserveAspectRatio="xMidYMid meet" $1>`);
    }
    
    svgHtml = svgHtml.replace(/width="[^"]*"/, 'width="100%"').replace(/height="[^"]*"/, 'height="100%"');
    if (window.ES_I18N && window.ES_I18N.isEn()) {
        svgHtml = window.ES_I18N.translateSvgMarkup(svgHtml);
    }
    
    const cContainer = document.getElementById('canvas-container');
    const cW = (cContainer && parseFloat(cContainer.style.width)) || (typeof uploadedImgW !== 'undefined' && uploadedImgW > 0 ? uploadedImgW : 1920);
    const cH = (cContainer && parseFloat(cContainer.style.height)) || (typeof uploadedImgH !== 'undefined' && uploadedImgH > 0 ? uploadedImgH : 1080);
    const formatRatio = Math.max(0.38, Math.min(3.0, cW / 1920));

    const targetW = Math.round(defaultW * 1.5 * formatRatio);
    const targetH = Math.round(defaultH * 1.5 * formatRatio);

    el.style.width = '100%';
    el.style.height = '100%';
    wrap.style.width = targetW + 'px';
    wrap.style.height = targetH + 'px';
    wrap.dataset.customW = targetW;
    wrap.dataset.customH = targetH;
    wrap.dataset.defaultWidth = targetW;
    wrap.dataset.defaultHeight = targetH;
    wrap.dataset.aspectRatio = (targetW / targetH).toFixed(4);

    if (item) {
        if (item.name) {
            wrap.dataset.name = item.name;
            wrap.dataset.itemName = item.name;
            el.dataset.name = item.name;
            el.dataset.itemName = item.name;
        }
        if (item.category) {
            wrap.dataset.category = item.category;
            el.dataset.category = item.category;
        }
        const nameLower = (item.name || '').toLowerCase();
        const catLower = (item.category || '').toLowerCase();
        if (nameLower.includes('ok') || nameLower.includes('arrow') || nameLower.includes('yön') || nameLower.includes('direction') || catLower.includes('ok') || catLower.includes('arrow') || catLower.includes('yön') || catLower.includes('direction')) {
            wrap.classList.add('arrow');
            wrap.dataset.isArrow = 'true';
            el.dataset.isArrow = 'true';
            svgHtml = svgHtml.replace(/preserveAspectRatio="[^"]*"/, 'preserveAspectRatio="none"');
        }
        if (nameLower.includes('pin') || nameLower.includes('konum') || nameLower.includes('location') || nameLower.includes('marker') || catLower.includes('pin') || catLower.includes('konum') || catLower.includes('location')) {
            wrap.classList.add('pin');
            wrap.dataset.isPin = 'true';
            el.dataset.isPin = 'true';
        }
    }

    // Tuvalin tam ortasına yerleştir (varsa mevcut rozetlere göre hafif kademelendir)
    const existingCallouts = document.querySelectorAll('.callout-wrap').length;
    const staggerOffset = (existingCallouts % 6) * 16;
    const posX = Math.max(20, Math.round((cW - targetW) / 2) + (existingCallouts > 0 ? staggerOffset : 0));
    const posY = Math.max(20, Math.round((cH - targetH) / 2) + (existingCallouts > 0 ? staggerOffset : 0));

    wrap.style.left = posX + 'px';
    wrap.style.top = posY + 'px';

    el.innerHTML = svgHtml;
    el.dataset.originalSvg = encodeURIComponent(svgHtml);
    if (window.DynamicCallout && typeof window.DynamicCallout.upgradeSvgCalloutWithMovablePointer === 'function') {
        window.DynamicCallout.upgradeSvgCalloutWithMovablePointer(wrap, el, item && item.defaultDir);
    }
    
    function isLocked() {
        return wrap.dataset.locked === 'true' || el.dataset.locked === 'true' || (typeof drawMode !== 'undefined' && drawMode !== null && drawMode !== 'off');
    }

    const controls = document.createElement('div');
    controls.className = 'callout-controls cbtn-del';
    controls.title = 'Sil';
    controls.style.cssText = 'position:absolute; bottom:-8px; left:-8px; cursor:pointer; z-index:100; display:none;';
    controls.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>';
    
    const resizer = document.createElement('div');
    resizer.className = 'callout-resizer';
    resizer.title = 'Boyutlandır';
    resizer.style.cssText = 'position:absolute; bottom:-8px; right:-8px; cursor:nwse-resize; z-index:10; display:none;';
    resizer.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M21 15v6h-6M3 9V3h6M21 21l-7-7M3 3l7 7"></path></svg>';
    
    const selectBorder = document.createElement('div');
    selectBorder.className = 'callout-select-border';
    selectBorder.style.cssText = `
        position: absolute;
        top: 0; left: 0; right: 0; bottom: 0;
        border: 2px dashed #00d2ff;
        pointer-events: none;
        display: none;
    `;

    const rotator = document.createElement('div');
    rotator.className = 'callout-rotator';
    rotator.style.cssText = 'position:absolute; top:-28px; left:50%; transform:translateX(-50%); cursor:grab; display:none; z-index:100;';
    rotator.title = 'Döndür';
    rotator.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.22-10.27l-5.3 5.3"></path></svg>';

    const lockBtn = document.createElement('div');
    lockBtn.className = 'callout-lock-btn';
    lockBtn.style.cssText = 'position:absolute; top:-8px; right:-8px; cursor:pointer; display:flex; z-index:100;';
    lockBtn.title = 'Kilitle';
    const lockSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>';
    const unlockSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>';
    lockBtn.innerHTML = (wrap.dataset.locked === 'true' || el.dataset.locked === 'true') ? lockSvg : unlockSvg;

    const handleWidth = document.createElement('div');
    handleWidth.className = 'callout-handle-width';
    handleWidth.title = 'Genişlik';
    handleWidth.style.cssText = 'position:absolute; right:-8px; top:50%; transform:translateY(-50%); cursor:ew-resize; z-index:100; display:none;';
    handleWidth.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M21 12H3M7 8l-4 4 4 4M17 8l4 4-4 4"></path></svg>';

    const handleLength = document.createElement('div');
    handleLength.className = 'callout-handle-length';
    handleLength.title = 'Uzunluk';
    handleLength.style.cssText = 'position:absolute; bottom:-8px; left:50%; transform:translateX(-50%); cursor:ns-resize; z-index:100; display:none;';
    handleLength.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"></path></svg>';

    let lastLockToggle = 0;
    const lockAction = function(e) {
        e.stopPropagation();
        e.preventDefault();
        if (Date.now() - lastLockToggle < 300) return;
        lastLockToggle = Date.now();
        if (!wrap.dataset.layerUid) {
            wrap.dataset.layerUid = 'layer_' + Math.random().toString(36).substr(2, 9);
        }
        if (typeof window.layerToggleLock === 'function') {
            window.layerToggleLock(wrap.dataset.layerUid);
        }
        const isNowLocked = (wrap.dataset.locked === 'true' || el.dataset.locked === 'true');
        lockBtn.innerHTML = isNowLocked ? lockSvg : unlockSvg;
        lockBtn.title = isNowLocked ? 'Kilidi Aç' : 'Kilitle';
        lockBtn.classList.toggle('is-locked', isNowLocked);
    };
    const stopLockDown = function(e) { e.stopPropagation(); e.preventDefault(); };
    lockBtn.addEventListener('mousedown', stopLockDown);
    lockBtn.addEventListener('touchstart', stopLockDown, {passive: false});
    lockBtn.addEventListener('click', lockAction);
    lockBtn.addEventListener('touchend', lockAction);

    wrap.appendChild(selectBorder);
    wrap.appendChild(el);
    wrap.appendChild(controls);
    wrap.appendChild(resizer);
    wrap.appendChild(rotator);
    wrap.appendChild(lockBtn);
    wrap.appendChild(handleWidth);
    wrap.appendChild(handleLength);
    
    // Touch Proxy (Mobil için mousedown simülasyonu)
    function localTouchProxy(event) {
        if(isLocked()) return;
        const touch = event.changedTouches[0];
        const simulatedEvent = new MouseEvent({
            touchstart: 'mousedown',
            touchmove: 'mousemove',
            touchend: 'mouseup'
        }[event.type], {
            bubbles: true, cancelable: true, view: window,
            clientX: touch.clientX, clientY: touch.clientY,
            screenX: touch.screenX, screenY: touch.screenY
        });
        wrap.dispatchEvent(simulatedEvent);
        if (event.type === 'touchmove') event.preventDefault();
    }
    wrap.addEventListener('touchstart', localTouchProxy, {passive: false});
    wrap.addEventListener('touchmove', localTouchProxy, {passive: false});
    wrap.addEventListener('touchend', localTouchProxy, {passive: false});
    
    const curCanvasW = (typeof canvasEl !== 'undefined' && canvasEl && parseInt(canvasEl.style.width)) ? parseInt(canvasEl.style.width) : ((typeof uploadedImgW !== 'undefined' && uploadedImgW) ? uploadedImgW : 1920);
    const curCanvasH = (typeof canvasEl !== 'undefined' && canvasEl && parseInt(canvasEl.style.height)) ? parseInt(canvasEl.style.height) : ((typeof uploadedImgH !== 'undefined' && uploadedImgH) ? uploadedImgH : 1080);
    wrap.dataset.origCanvasW = curCanvasW;
    wrap.dataset.origCanvasH = curCanvasH;
    wrap.dataset.userScale = 1;
    wrap.dataset.scale = 1;
    wrap.dataset.rotation = 0;
    el.dataset.scale = 1;

    function applyScale(scale){
        el.dataset.scale = scale;
        wrap.dataset.scale = scale;
        const origW = parseFloat(wrap.dataset.origCanvasW) || 1920;
        const origH = parseFloat(wrap.dataset.origCanvasH) || 1080;
        const curW = (typeof canvasEl !== 'undefined' && canvasEl && parseInt(canvasEl.style.width)) ? parseInt(canvasEl.style.width) : ((typeof uploadedImgW !== 'undefined' && uploadedImgW) ? uploadedImgW : 1920);
        const curH = (typeof canvasEl !== 'undefined' && canvasEl && parseInt(canvasEl.style.height)) ? parseInt(canvasEl.style.height) : ((typeof uploadedImgH !== 'undefined' && uploadedImgH) ? uploadedImgH : 1080);
        const formatRatio = Math.min(curW / origW, curH / origH);
        wrap.dataset.userScale = formatRatio > 0 ? (scale / formatRatio) : scale;
        const rot = wrap.dataset.rotation || 0;
        wrap.style.transform = `rotate(${rot}deg) scale(${scale})`;
        controls.style.transform = '';
        resizer.style.transform = '';
        lockBtn.style.transform = '';
        rotator.style.transform = 'translateX(-50%)';
        handleWidth.style.transform = 'translateY(-50%)';
        handleLength.style.transform = 'translateX(-50%)';
    }
    
    function selectCallout(){
        if(isLocked()) return;
        document.querySelectorAll('.callout-controls').forEach(function(c){ c.style.display = 'none'; });
        document.querySelectorAll('.callout-resizer').forEach(function(c){ c.style.display = 'none'; });
        document.querySelectorAll('.callout-rotator').forEach(function(c){ c.style.display = 'none'; });
        document.querySelectorAll('.callout-lock-btn').forEach(function(c){ c.style.display = 'none'; });
        document.querySelectorAll('.callout-select-border').forEach(function(c){ c.style.display = 'none'; });
        document.querySelectorAll('.callout-handle-width').forEach(function(c){ c.style.display = 'none'; });
        document.querySelectorAll('.callout-handle-length').forEach(function(c){ c.style.display = 'none'; });
        wrap.classList.add('el-selected');
        controls.style.display = 'flex';
        resizer.style.display = 'flex';
        rotator.style.display = 'flex';
        lockBtn.style.display = 'flex';
        selectBorder.style.display = 'block';
        handleWidth.style.display = 'flex';
        handleLength.style.display = 'flex';
        if (typeof selectCalloutEl === 'function') selectCalloutEl(el, true);
    }
    
    function selectWrap(e){
        if(isLocked()) return;
        const alreadySelected = (controls.style.display === 'flex') ||
                                (selectBorder.style.display === 'block') ||
                                wrap.classList.contains('el-selected') ||
                                el.classList.contains('el-selected') ||
                                (typeof selectedCalloutEl !== 'undefined' && selectedCalloutEl === el) ||
                                (window.selectedEl === wrap || window.selectedEl === el);
        wrap._wasSelectedOnDown = alreadySelected;
        wrap._downClientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
        wrap._downClientY = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
        if(!e.target.closest('.callout-controls') && !e.target.closest('.callout-resizer') && !e.target.closest('.callout-rotator') && !e.target.closest('.callout-lock-btn') && !e.target.closest('.callout-handle-width') && !e.target.closest('.callout-handle-length') && !e.target.closest('.dco-tip-handle')){
            selectCallout();
        }
    }
    wrap.addEventListener('mousedown', selectWrap);
    wrap.addEventListener('touchstart', selectWrap, {passive: true});
    
    function handleOutsideClick(e){
        if (!wrap.isConnected) {
            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('touchstart', handleOutsideClick);
            return;
        }
        if(e.target.closest('#tab-callout, #canvasBottomDock, .canvas-bottom-dock, #dockFormatPopover, #app-custom-context-menu')) return;
        if(!wrap.contains(e.target)){
            controls.style.display = 'none';
            resizer.style.display = 'none';
            if(typeof rotator !== 'undefined') rotator.style.display = 'none';
            selectBorder.style.display = 'none';
            handleWidth.style.display = 'none';
            handleLength.style.display = 'none';
            lockBtn.style.display = 'flex';
        }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick, {passive: true});
    
    let delBtnIsDrag = false, delStartX = 0, delStartY = 0;
    controls.addEventListener('touchstart', (e) => {
        delBtnIsDrag = false;
        if (e.touches.length) { delStartX = e.touches[0].clientX; delStartY = e.touches[0].clientY; }
    }, {passive: true});
    controls.addEventListener('touchmove', (e) => {
        if (e.touches.length) {
            if (Math.abs(e.touches[0].clientX - delStartX) > 10 || Math.abs(e.touches[0].clientY - delStartY) > 10) delBtnIsDrag = true;
        }
    }, {passive: true});
    controls.addEventListener('click', function(e){
        e.stopPropagation();
        if(delBtnIsDrag) { delBtnIsDrag = false; return; }
        if (typeof deleteSelectedCallout === 'function') { deleteSelectedCallout(); } else { wrap.remove(); }
    });

    

    if (typeof window.bindSvgCalloutInlineEditing === 'function') {
        window.bindSvgCalloutInlineEditing(wrap, el);
    }
    
    let isInnerDragging = false, innerTarget = null, innerStartX, innerStartY, innerStartTx = 0, innerStartTy = 0;
    let didMoveCallout = false;
    const wrapMove = function(e){
        if (isLocked() || !isInnerDragging || !innerTarget) return;
        const globalScale = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
        const scale = parseFloat(el.dataset.scale) || 1;
        const dx = (e.clientX - innerStartX) / (globalScale * scale);
        const dy = (e.clientY - innerStartY) / (globalScale * scale);
        const newTx = innerStartTx + dx;
        const newTy = innerStartTy + dy;
        const tag = (innerTarget.tagName || '').toLowerCase();
        if ((tag === 'text' || tag === 'tspan') && window.CalloutLineStyles && typeof window.CalloutLineStyles.setSvgNodeOffset === 'function') {
            window.CalloutLineStyles.setSvgNodeOffset(innerTarget, Math.round(newTx * 10) / 10, Math.round(newTy * 10) / 10);
            if (typeof window.CalloutLineStyles.syncPanel === 'function') {
                window.CalloutLineStyles.syncPanel(wrap);
            }
        } else {
            innerTarget.dataset.tx = newTx;
            innerTarget.dataset.ty = newTy;
            innerTarget.style.transform = `translate(${newTx}px, ${newTy}px)`;
        }
        didMoveCallout = true;
    };
    const wrapUp = function(){
        const wasMoving = isInnerDragging;
        if (isInnerDragging) {
            isInnerDragging = false;
            innerTarget = null;
        }
        document.removeEventListener('mousemove', wrapMove);
        document.removeEventListener('mouseup', wrapUp);
        if (wasMoving && didMoveCallout) {
            didMoveCallout = false;
            if (typeof window.recordHistory === 'function') window.recordHistory('Callout Taşındı');
        }
    };
    
    wrap.addEventListener('mousedown', function(e){
        if(e.button !== 0 || isLocked()) return;
        didMoveCallout = false;
        if(e.target.closest('.callout-controls, .callout-resizer, .callout-rotator, .callout-handle-width, .callout-handle-length, .dco-tip-handle')) return;
        
        if (e.altKey && e.target !== wrap && e.target !== el && e.target.tagName !== 'svg' && !e.target.classList.contains('callout-svg-container')) {
            isInnerDragging = true;
            innerTarget = e.target;
            innerStartX = e.clientX;
            innerStartY = e.clientY;
            innerStartTx = parseFloat(innerTarget.dataset.tx) || 0;
            innerStartTy = parseFloat(innerTarget.dataset.ty) || 0;
            e.stopPropagation();
            e.preventDefault();
            document.addEventListener('mousemove', wrapMove);
            document.addEventListener('mouseup', wrapUp);
        }
    });
    
    // BOYUTLANDIRMA (Köşeden çekme)
    let isResizing = false, rsx, rsy, startWidth, startScale;
    function rsDown(e){
        e.stopPropagation();
        e.preventDefault();
        isResizing = true;
        rsx = e.touches ? e.touches[0].clientX : e.clientX;
        rsy = e.touches ? e.touches[0].clientY : e.clientY;
        startWidth = el.getBoundingClientRect().width;
        startScale = parseFloat(el.dataset.scale) || 1;
        document.addEventListener('mousemove', rsMove);
        document.addEventListener('touchmove', rsMove, {passive: false});
        document.addEventListener('mouseup', rsUp);
        document.addEventListener('touchend', rsUp);
    }
    resizer.addEventListener('mousedown', rsDown);
    resizer.addEventListener('touchstart', rsDown, {passive: false});

    function rsMove(e){
        if(!isResizing) return;
        if(e.cancelable) e.preventDefault();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
        const dx = (cx - rsx) / sf;
        const dy = (cy - rsy) / sf;
        const delta = (dx + dy) / 2;
        const newScale = Math.max(0.3, Math.min(4, startScale + (delta / 200)));
        applyScale(newScale);
    }

    function rsUp(){ 
        isResizing = false; 
        document.removeEventListener('mousemove', rsMove);
        document.removeEventListener('touchmove', rsMove);
        document.removeEventListener('mouseup', rsUp);
        document.removeEventListener('touchend', rsUp);
    }
    
    // DÖNDÜRME (Rotator)
    let isRotating = false;
    function rotDown(e){
        e.stopPropagation();
        e.preventDefault();
        isRotating = true;
        rotator.style.cursor = 'grabbing';
        document.addEventListener('mousemove', rotMove);
        document.addEventListener('touchmove', rotMove, {passive: false});
        document.addEventListener('mouseup', rotUp);
        document.addEventListener('touchend', rotUp);
    }
    rotator.addEventListener('mousedown', rotDown);
    rotator.addEventListener('touchstart', rotDown, {passive: false});
    
    function rotMove(e){
        if(!isRotating) return;
        if(e.cancelable) e.preventDefault();
        const rect = wrap.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        const dx = cx - centerX;
        const dy = cy - centerY;
        let angle = Math.atan2(dy, dx) * (180 / Math.PI);
        angle += 90; 
        wrap.dataset.rotation = angle;
        const scale = parseFloat(wrap.dataset.scale) || 1;
        wrap.style.transform = `rotate(${angle}deg) scale(${scale})`;
    }
    
    function rotUp(){ 
        if(isRotating) {
            isRotating = false;
            rotator.style.cursor = 'grab';
        }
        document.removeEventListener('mousemove', rotMove);
        document.removeEventListener('touchmove', rotMove);
        document.removeEventListener('mouseup', rotUp);
        document.removeEventListener('touchend', rotUp);
    }

    // GENİŞLİK TUTAMACI (Sağ orta tutamaç ile genişlik ayarı)
    let isWidthDragging = false, wsx = 0, wsy = 0, startW = 0, startRotW = 0;
    function widthDown(e) {
        if (isLocked()) return;
        e.stopPropagation();
        e.preventDefault();
        isWidthDragging = true;
        wsx = e.touches ? e.touches[0].clientX : e.clientX;
        wsy = e.touches ? e.touches[0].clientY : e.clientY;
        startW = wrap.offsetWidth || parseFloat(wrap.style.width) || 150;
        startRotW = parseFloat(wrap.dataset.rotation) || 0;
        document.addEventListener('mousemove', widthMove);
        document.addEventListener('touchmove', widthMove, {passive: false});
        document.addEventListener('mouseup', widthUp);
        document.addEventListener('touchend', widthUp);
    }
    function widthMove(e) {
        if (!isWidthDragging) return;
        if (e.cancelable) e.preventDefault();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
        const curScale = parseFloat(wrap.dataset.scale) || 1;
        const dx = (cx - wsx) / (sf * curScale);
        const dy = (cy - wsy) / (sf * curScale);
        const rad = (startRotW * Math.PI) / 180;
        const localDx = dx * Math.cos(rad) + dy * Math.sin(rad);
        const newW = Math.max(30, Math.round(startW + localDx));
        wrap.style.width = newW + 'px';
        const innerItem = wrap.querySelector('.callout-item');
        if (innerItem) {
            innerItem.style.width = '100%';
            innerItem.style.height = '100%';
        }
        wrap.dataset.customW = newW;
        const svg = wrap.querySelector('svg:not(.dco-leader-svg)');
        if (svg && wrap.dataset.isArrow === 'true') svg.setAttribute('preserveAspectRatio', 'none');
        if (window.DynamicCallout && (wrap.classList.contains('dco-upgraded-wrap') || wrap.classList.contains('dynamic-callout-wrap'))) {
            window.DynamicCallout.renderLeader(wrap);
        }
        
        const coW = document.getElementById('coWidth');
        const coWV = document.getElementById('coWidthVal');
        if (coW) coW.value = newW;
        if (coWV) coWV.textContent = newW + 'px';
    }
    function widthUp() {
        if (isWidthDragging) {
            isWidthDragging = false;
            if (typeof window.recordHistory === 'function') window.recordHistory('Genişlik Ayarlandı');
            if (typeof updateDrawHistory === 'function') updateDrawHistory();
            if (typeof requestAutoSave === 'function') requestAutoSave();
        }
        document.removeEventListener('mousemove', widthMove);
        document.removeEventListener('touchmove', widthMove);
        document.removeEventListener('mouseup', widthUp);
        document.removeEventListener('touchend', widthUp);
    }
    handleWidth.onmousedown = widthDown;
    handleWidth.ontouchstart = widthDown;

    // UZUNLUK TUTAMACI (Alt orta tutamaç ile uzunluk/yükseklik ayarı)
    let isLengthDragging = false, lsx = 0, lsy = 0, startH = 0, startRotH = 0;
    function lengthDown(e) {
        if (isLocked()) return;
        e.stopPropagation();
        e.preventDefault();
        isLengthDragging = true;
        lsx = e.touches ? e.touches[0].clientX : e.clientX;
        lsy = e.touches ? e.touches[0].clientY : e.clientY;
        startH = wrap.offsetHeight || parseFloat(wrap.style.height) || 150;
        startRotH = parseFloat(wrap.dataset.rotation) || 0;
        document.addEventListener('mousemove', lengthMove);
        document.addEventListener('touchmove', lengthMove, {passive: false});
        document.addEventListener('mouseup', lengthUp);
        document.addEventListener('touchend', lengthUp);
    }
    function lengthMove(e) {
        if (!isLengthDragging) return;
        if (e.cancelable) e.preventDefault();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
        const curScale = parseFloat(wrap.dataset.scale) || 1;
        const dx = (cx - lsx) / (sf * curScale);
        const dy = (cy - lsy) / (sf * curScale);
        const rad = (startRotH * Math.PI) / 180;
        const localDy = -dx * Math.sin(rad) + dy * Math.cos(rad);
        const newH = Math.max(30, Math.round(startH + localDy));
        wrap.style.height = newH + 'px';
        const innerItem = wrap.querySelector('.callout-item');
        if (innerItem) {
            innerItem.style.width = '100%';
            innerItem.style.height = '100%';
        }
        wrap.dataset.customH = newH;
        const svg = wrap.querySelector('svg:not(.dco-leader-svg)');
        if (svg && wrap.dataset.isArrow === 'true') svg.setAttribute('preserveAspectRatio', 'none');
        if (window.DynamicCallout && (wrap.classList.contains('dco-upgraded-wrap') || wrap.classList.contains('dynamic-callout-wrap'))) {
            window.DynamicCallout.renderLeader(wrap);
        }
        
        const coH = document.getElementById('coHeight');
        const coHV = document.getElementById('coHeightVal');
        if (coH) coH.value = newH;
        if (coHV) coHV.textContent = newH + 'px';
    }
    function lengthUp() {
        if (isLengthDragging) {
            isLengthDragging = false;
            if (typeof window.recordHistory === 'function') window.recordHistory('Uzunluk Ayarlandı');
            if (typeof updateDrawHistory === 'function') updateDrawHistory();
        }
        document.removeEventListener('mousemove', lengthMove);
        document.removeEventListener('touchmove', lengthMove);
        document.removeEventListener('mouseup', lengthUp);
        document.removeEventListener('touchend', lengthUp);
    }
    handleLength.addEventListener('mousedown', lengthDown);
    handleLength.addEventListener('touchstart', lengthDown, {passive: false});
    
    if (typeof makeDraggable === 'function') makeDraggable(wrap);
    workArea.appendChild(wrap);
    if (typeof window.recordHistory === 'function') window.recordHistory('Rozet eklendi');
    if (typeof window.renderLayers === 'function') window.renderLayers();
    
    if (typeof selectElement === 'function') {
        selectElement(wrap);
    } else if (typeof selectCalloutEl === 'function') {
        selectCalloutEl(el, true);
    }
    const cp = document.getElementById('calloutSettingsPanel');
    if (cp) {
        cp.style.display = 'block';
        cp.open = true;
        const b = document.getElementById('calloutSettingsBody');
        if (b) b.style.display = 'block';
    }
    
    console.log('✅ Rozet eklendi:', item.name);
    return wrap;
}
window.addSVGCalloutToCanvas = addSVGCalloutToCanvas;

window.addParcelBadgeToCanvas = function(parcelData, options = {}) {
    if (!parcelData) return null;
    const workArea = document.getElementById('workArea') || document.getElementById('canvas-container') || document.querySelector('.main-preview');
    if (!workArea) return null;

    // Önceki parsel rozetlerini temizle (tekrarlı eklemeyi önle)
    document.querySelectorAll('.parcel-badge-callout').forEach(e => e.remove());

    const ada = parcelData.ada || '';
    const parsel = parcelData.parsel || '';
    const locStr = [parcelData.il, parcelData.ilce, parcelData.mahalle].filter(Boolean).join(' / ');
    const apText = (ada && parsel) ? `Ada ${ada} • Parsel ${parsel}` : (parcelData.name || 'TKGM Parsel');
    const subText = locStr || parcelData.alan || '';

    const theme = options.theme || 'gold';
    const userScale = typeof options.scale === 'number' ? options.scale : 1.0;

    const presetThemes = {
        cyan: {
            bg1: '#0f172a',
            bg2: '#1e293b',
            border: '#38bdf8',
            borderWidth: 1.5,
            title: '#ffffff',
            sub: '#38bdf8',
            icon: '#38bdf8'
        },
        gold: {
            bg1: '#1c1917',
            bg2: '#292524',
            border: '#f59e0b',
            borderWidth: 1.5,
            title: '#fef3c7',
            sub: '#fbbf24',
            icon: '#fbbf24'
        },
        emerald: {
            bg1: '#062e24',
            bg2: '#064e3b',
            border: '#10b981',
            borderWidth: 1.5,
            title: '#ecfdf5',
            sub: '#34d399',
            icon: '#34d399'
        },
        dark: {
            bg1: '#18181b',
            bg2: '#27272a',
            border: 'rgba(255,255,255,0.4)',
            borderWidth: 1.5,
            title: '#ffffff',
            sub: '#cbd5e1',
            icon: '#cbd5e1'
        },
        sapphire: {
            bg1: '#172554',
            bg2: '#1e3a8a',
            border: '#3b82f6',
            borderWidth: 1.5,
            title: '#ffffff',
            sub: '#93c5fd',
            icon: '#60a5fa'
        },
        ruby: {
            bg1: '#450a0a',
            bg2: '#7f1d1d',
            border: '#ef4444',
            borderWidth: 1.5,
            title: '#fef2f2',
            sub: '#fca5a5',
            icon: '#f87171'
        }
    };

    let themeConfig = presetThemes[theme] || presetThemes['gold'];
    if (options.customColors) {
        const bg = options.customColors.bg || options.customColors.bgHex || themeConfig.bg1;
        const op = options.customColors.bgOpacity !== undefined ? options.customColors.bgOpacity : 0.94;
        themeConfig = {
            bg1: bg,
            bg2: options.customColors.bg2 || bg,
            bgOp: op,
            border: options.customColors.borderColor || themeConfig.border,
            borderWidth: options.customColors.borderWidth !== undefined ? options.customColors.borderWidth : themeConfig.borderWidth,
            title: options.customColors.titleColor || themeConfig.title,
            sub: options.customColors.subColor || themeConfig.sub,
            icon: options.customColors.borderColor || options.customColors.subColor || themeConfig.icon
        };
    }

    // Aktif şablon veya genel tasarım fontunu belirle
    const activeFont = options.fontFamily || (typeof currentFont !== 'undefined' && currentFont) || (typeof activeLayout !== 'undefined' && typeof TPL !== 'undefined' && TPL[activeLayout] && TPL[activeLayout].badge && TPL[activeLayout].badge.fontFamily) || "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Montserrat', sans-serif";

    // Harita ekranındaki rozetle 1:1 orantılı geometrik ölçüler (Kompakt ve şık yatay hap formu)
    const badgeH = subText ? 48 : 38;
    const titleW = Math.round(apText.length * 8.6);
    const subW = subText ? Math.round(subText.length * 6.6) : 0;
    const maxTextW = Math.max(titleW, subW);
    const badgeW = Math.max(180, Math.round(maxTextW + 42 + 16));

    const gradId = 'pGrad_' + Math.random().toString(36).substr(2, 6);
    const shadowId = 'pShad_' + Math.random().toString(36).substr(2, 6);

    const svgHtml = `
<svg width="${badgeW}" height="${badgeH}" viewBox="0 0 ${badgeW} ${badgeH}" xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision">
  <defs>
    <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${themeConfig.bg1}" stop-opacity="${themeConfig.bgOp !== undefined ? themeConfig.bgOp : 0.94}"/>
      <stop offset="100%" stop-color="${themeConfig.bg2}" stop-opacity="${themeConfig.bgOp !== undefined ? Math.max(0, themeConfig.bgOp - 0.04) : 0.90}"/>
    </linearGradient>
    <filter id="${shadowId}" x="-10%" y="-15%" width="120%" height="135%">
      <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity="0.5"/>
    </filter>
  </defs>
  <rect x="2" y="2" width="${badgeW - 4}" height="${badgeH - 4}" rx="10" fill="url(#${gradId})" stroke="${themeConfig.border}" stroke-width="${themeConfig.borderWidth || 1.5}" filter="url(#${shadowId})"/>
  <!-- Konum Pini İkonu (Dikeyde Tam Merkezli) -->
  <g transform="translate(13, ${subText ? 14 : 9})">
    <path d="M10 2C6.13 2 3 5.13 3 9c0 4.8 7 13 7 13s7-8.2 7-13c0-3.87-3.13-7-7-7z" fill="${themeConfig.icon}" opacity="0.95"/>
    <circle cx="10" cy="8.5" r="2.8" fill="#ffffff"/>
  </g>
  <!-- Başlık (Ada / Parsel) -->
  <text x="38" y="${subText ? 21 : 23}" font-family="${activeFont}" font-weight="800" font-size="13.5" fill="${themeConfig.title}" letter-spacing="0.2px">${apText}</text>
  ${subText ? `
  <!-- Alt Bilgi (Konum / Alan) -->
  <text x="38" y="36" font-family="${activeFont}" font-weight="500" font-size="11" fill="${themeConfig.sub}" letter-spacing="0.2px">${subText}</text>` : ''}
</svg>`.trim();

    if (typeof addSVGCalloutToCanvas === 'function') {
        const wrap = addSVGCalloutToCanvas({
            name: apText,
            svg: svgHtml
        });
        if (wrap) {
            wrap.classList.add('parcel-badge-callout');
            wrap.dataset.parcelBadge = 'true';
            wrap.dataset.isParcelBadge = 'true';
            wrap.dataset.fontFamily = activeFont;
            wrap.dataset.titleText = apText;
            wrap.dataset.subText = subText;
            wrap.dataset.theme = theme;

            const cContainer = document.getElementById('canvas-container');
            const cW = (cContainer && parseFloat(cContainer.style.width)) || 1920;
            const cH = (cContainer && parseFloat(cContainer.style.height)) || 1080;

            const formatRatio = Math.max(0.38, Math.min(3.0, cW / 1920));
            const targetW = Math.round(badgeW * 1.5 * formatRatio);
            const targetH = Math.round(badgeH * 1.5 * formatRatio);

            wrap.style.width = targetW + 'px';
            wrap.style.height = targetH + 'px';
            const el = wrap.querySelector('.callout-item');
            if (el) {
                el.style.width = targetW + 'px';
                el.style.height = targetH + 'px';
            }

            const currentScale = userScale && userScale !== 1.0 ? userScale : 1.0;
            wrap.style.transformOrigin = 'top left';
            if (currentScale !== 1.0) {
                wrap.dataset.scale = currentScale;
                if (el) el.dataset.scale = currentScale;
                wrap.style.transform = `scale(${currentScale})`;
            }

            const scaledW = targetW * currentScale;
            const scaledH = targetH * currentScale;

            let posX = (options.relX !== undefined) ? Math.round(options.relX * cW) : 60;
            let posY = (options.relY !== undefined) ? Math.round(options.relY * cH) : 60;

            // Sınır kontrolleri
            posX = Math.max(16, Math.min(cW - scaledW - 16, posX));
            posY = Math.max(16, Math.min(cH - scaledH - 16, posY));

            wrap.style.left = posX + 'px';
            wrap.style.top = posY + 'px';

            if (typeof window.recordHistory === 'function') window.recordHistory('Parsel Rozeti Eklendi');
            return wrap;
        }
    }
    return null;
};

// 📐 Canlı Metre Bandı (Tuval Sağ Üst Köşesinde Açılıp Kapanabilir & Taşınabilir Bant)
window.addMeasureRibbonToCanvas = function(measureData, options = {}) {
    const workArea = document.getElementById('workArea') || document.getElementById('canvas-container') || document.querySelector('.main-preview');
    if (!workArea) return null;

    // Önceki bant varsa konumunu hatırla ve temizle
    const existing = document.querySelector('.sat-measure-ribbon-callout');
    let prevLeft = null;
    let prevTop = null;
    if (existing) {
        prevLeft = existing.style.left;
        prevTop = existing.style.top;
        existing.remove();
    }

    // Veri çözümleme
    let distStr = '14.2 m';
    let labelStr = 'Ölçüm';
    let areaStr = '';
    let theme = options.theme || 'dark';
    let color = options.color || '#38bdf8';

    if (typeof measureData === 'string') {
        distStr = measureData;
    } else if (measureData && typeof measureData === 'object') {
        distStr = measureData.distance || measureData.dist || measureData.meters || distStr;
        labelStr = measureData.label || measureData.title || labelStr;
        areaStr = measureData.area || '';
        if (measureData.color) color = measureData.color;
        if (measureData.theme) theme = measureData.theme;
    } else if (window.SatelliteMapModule) {
        const sat = window.SatelliteMapModule;
        if (sat.measureDistanceMeters > 0) {
            distStr = sat.getFormattedMeasureText ? sat.getFormattedMeasureText(sat.measureDistanceMeters, false, 'distance_only') : (sat.measureDistanceMeters.toFixed(1) + ' m');
        }
        if (sat.measureAreaM2 > 0 && sat.measureIsClosed) {
            areaStr = sat.getFormattedAreaText ? sat.getFormattedAreaText(sat.measureAreaM2, 'm2_only') : (Math.round(sat.measureAreaM2) + ' m²');
        }
    }

    window._lastMeasureRibbonData = {
        distance: distStr,
        label: labelStr,
        area: areaStr,
        theme: theme,
        color: color
    };

    let displayText = distStr;
    if (areaStr) {
        displayText = `${distStr} • ${areaStr}`;
    }

    const presetThemes = {
        dark: {
            bg1: '#0f172a',
            bg2: '#1e293b',
            border: '#38bdf8',
            borderWidth: 1.5,
            title: '#ffffff',
            sub: '#38bdf8',
            icon: '#38bdf8'
        },
        gold: {
            bg1: '#1c1917',
            bg2: '#292524',
            border: '#f59e0b',
            borderWidth: 1.5,
            title: '#fef3c7',
            sub: '#fbbf24',
            icon: '#fbbf24'
        },
        cyan: {
            bg1: '#082f49',
            bg2: '#0c4a6e',
            border: '#38bdf8',
            borderWidth: 1.5,
            title: '#ffffff',
            sub: '#7dd3fc',
            icon: '#38bdf8'
        },
        emerald: {
            bg1: '#062e24',
            bg2: '#064e3b',
            border: '#10b981',
            borderWidth: 1.5,
            title: '#ecfdf5',
            sub: '#34d399',
            icon: '#34d399'
        }
    };

    const themeConfig = presetThemes[theme] || presetThemes['dark'];
    const activeFont = options.fontFamily || (typeof currentFont !== 'undefined' && currentFont) || "'Montserrat', 'Inter', -apple-system, sans-serif";

    const badgeH = 46;
    const textLen = displayText.length;
    const badgeW = Math.max(190, Math.round(textLen * 10.5 + 74));

    const gradId = 'mRibGrad_' + Math.random().toString(36).substr(2, 6);
    const shadowId = 'mRibShad_' + Math.random().toString(36).substr(2, 6);

    const svgHtml = `
<svg width="${badgeW}" height="${badgeH}" viewBox="0 0 ${badgeW} ${badgeH}" xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision">
  <defs>
    <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${themeConfig.bg1}" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="${themeConfig.bg2}" stop-opacity="0.92"/>
    </linearGradient>
    <filter id="${shadowId}" x="-15%" y="-20%" width="130%" height="145%">
      <feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#000000" flood-opacity="0.65"/>
    </filter>
  </defs>
  <rect x="2" y="2" width="${badgeW - 4}" height="${badgeH - 4}" rx="10" fill="url(#${gradId})" stroke="${themeConfig.border}" stroke-width="${themeConfig.borderWidth}" filter="url(#${shadowId})"/>
  <g transform="translate(14, 13)">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${themeConfig.icon}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M21.3 15.3l-6.6 6.6c-.6.6-1.5.6-2.1 0l-9.9-9.9c-.6-.6-.6-1.5 0-2.1l6.6-6.6c.6-.6 1.5-.6 2.1 0l9.9 9.9c.6.6.6 1.5 0 2.1z"/>
      <path d="M14.5 5.5l1.5 1.5"/>
      <path d="M11.5 8.5l1.5 1.5"/>
      <path d="M8.5 11.5l1.5 1.5"/>
      <path d="M5.5 14.5l1.5 1.5"/>
    </svg>
  </g>
  <text x="44" y="28" font-family="${activeFont}" font-weight="800" font-size="15" fill="${themeConfig.title}" letter-spacing="0.4px">${displayText}</text>
</svg>`.trim();

    if (typeof addSVGCalloutToCanvas === 'function') {
        const wrap = addSVGCalloutToCanvas({
            name: `Metre Bandı: ${displayText}`,
            svg: svgHtml
        });
        if (wrap) {
            wrap.classList.add('sat-measure-ribbon-callout');
            wrap.dataset.isMeasureRibbon = 'true';
            wrap.dataset.measureDistance = distStr;
            wrap.dataset.fontFamily = activeFont;
            wrap.dataset.theme = theme;

            // Kapatma butonu (✕)
            const closeBtn = document.createElement('button');
            closeBtn.type = 'button';
            closeBtn.className = 'sat-ribbon-close-btn';
            closeBtn.title = 'Metre Bandını Kapat';
            closeBtn.innerHTML = '✕';
            closeBtn.style.cssText = `
                position: absolute;
                top: -7px;
                right: -7px;
                width: 20px;
                height: 20px;
                border-radius: 50%;
                background: #0f172a;
                border: 1px solid #475569;
                color: #94a3b8;
                font-size: 11px;
                font-weight: 700;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                z-index: 1000;
                box-shadow: 0 2px 6px rgba(0,0,0,0.5);
                padding: 0;
                line-height: 1;
                transition: all 0.15s ease;
            `;
            closeBtn.onmouseenter = () => { closeBtn.style.background = '#ef4444'; closeBtn.style.color = '#fff'; closeBtn.style.borderColor = '#ef4444'; };
            closeBtn.onmouseleave = () => { closeBtn.style.background = '#0f172a'; closeBtn.style.color = '#94a3b8'; closeBtn.style.borderColor = '#475569'; };
            closeBtn.onclick = (e) => {
                e.stopPropagation();
                e.preventDefault();
                window.toggleMeasureRibbon(false);
            };
            wrap.appendChild(closeBtn);

            const cContainer = document.getElementById('canvas-container');
            const cW = (cContainer && parseFloat(cContainer.style.width)) || 1920;
            const cH = (cContainer && parseFloat(cContainer.style.height)) || 1080;

            const formatRatio = Math.max(0.38, Math.min(3.0, cW / 1920));
            const targetW = Math.round(badgeW * 1.35 * formatRatio);
            const targetH = Math.round(badgeH * 1.35 * formatRatio);

            wrap.style.width = targetW + 'px';
            wrap.style.height = targetH + 'px';
            const el = wrap.querySelector('.callout-item');
            if (el) {
                el.style.width = targetW + 'px';
                el.style.height = targetH + 'px';
            }

            // Sağ üst köşe varsayılan konumu (Eğer önceden taşınmışsa eski konumunu koru)
            if (prevLeft !== null && prevTop !== null) {
                wrap.style.left = prevLeft;
                wrap.style.top = prevTop;
            } else {
                const posX = (options.relX !== undefined) ? Math.round(options.relX * cW) : Math.max(20, cW - targetW - Math.round(60 * formatRatio));
                const posY = (options.relY !== undefined) ? Math.round(options.relY * cH) : Math.round(50 * formatRatio);
                wrap.style.left = posX + 'px';
                wrap.style.top = posY + 'px';
            }

            // Varsayılan görünürlük: seçeneklerde açıkça belirtilmedikçe varsayılan kapalı (display: none)
            const isVisible = (options.visible !== undefined) ? !!options.visible : (options.defaultVisible !== undefined ? !!options.defaultVisible : false);
            wrap.style.display = isVisible ? 'block' : 'none';
            document.querySelectorAll('#dockMeasureRibbonBtn, .dock-measure-ribbon-btn').forEach(btn => btn.classList.toggle('active', isVisible));

            if (typeof window.recordHistory === 'function') window.recordHistory('Metre Bandı Eklendi');
            return wrap;
        }
    }
    return null;
};

// 🔲 Metre Bandını Aç / Kapat Fonksiyonu
window.toggleMeasureRibbon = function(forceState, event) {
    if (event && event.stopPropagation) event.stopPropagation();
    const existing = document.querySelector('.sat-measure-ribbon-callout');
    if (existing) {
        const isVis = existing.style.display !== 'none';
        const nextVis = (forceState !== undefined) ? !!forceState : !isVis;
        existing.style.display = nextVis ? 'block' : 'none';
        document.querySelectorAll('#dockMeasureRibbonBtn, .dock-measure-ribbon-btn').forEach(btn => btn.classList.toggle('active', nextVis));
        return nextVis;
    } else {
        const sat = window.SatelliteMapModule;
        const fallbackDist = (sat && sat.measureDistanceMeters > 0)
            ? (sat.getFormattedMeasureText ? sat.getFormattedMeasureText(sat.measureDistanceMeters, false, 'distance_only') : (sat.measureDistanceMeters.toFixed(1) + ' m'))
            : '14.2 m';
        const data = window._lastMeasureRibbonData || { distance: fallbackDist };
        window.addMeasureRibbonToCanvas(data, { visible: true });
        document.querySelectorAll('#dockMeasureRibbonBtn, .dock-measure-ribbon-btn').forEach(btn => btn.classList.add('active'));
        return true;
    }
};

// 🔠 Haritadan gelen ada/parsel rozetinin yazı tipini güncelleyen fonksiyon
window.updateParcelBadgeFont = function(targetBadgeOrAll, fontOpts = {}) {
    try {
        let targets = [];
        if (targetBadgeOrAll) {
            if (typeof targetBadgeOrAll === 'string') {
                targets = Array.from(document.querySelectorAll(targetBadgeOrAll));
            } else if (targetBadgeOrAll instanceof Element) {
                const wrap = targetBadgeOrAll.closest('.parcel-badge-callout') || 
                             (targetBadgeOrAll.classList.contains('parcel-badge-callout') ? targetBadgeOrAll : targetBadgeOrAll.closest('.callout-wrapper') || targetBadgeOrAll);
                targets = [wrap];
            } else if (Array.isArray(targetBadgeOrAll)) {
                targets = targetBadgeOrAll;
            }
        } else {
            targets = Array.from(document.querySelectorAll('.parcel-badge-callout, [data-parcel-badge="true"]'));
        }

        if (!targets || targets.length === 0) {
            document.querySelectorAll('.callout-wrapper, .callout-item').forEach(w => {
                const tc = w.textContent || '';
                if (w.dataset.parcelBadge === 'true' || w.dataset.isParcelBadge === 'true' || ((tc.includes('Ada') || tc.includes('Block')) && (tc.includes('Parsel') || tc.includes('Parcel') || tc.includes('Lot')))) {
                    const topWrap = w.closest('.callout-wrapper') || w;
                    if (!targets.includes(topWrap)) targets.push(topWrap);
                }
            });
        }

        const ff = fontOpts.fontFamily || (typeof currentFont !== 'undefined' && currentFont) || '';
        const fw = fontOpts.fontWeight;
        const fs = fontOpts.fontStyle;
        const ls = fontOpts.letterSpacing;

        targets.forEach(wrap => {
            if (!wrap) return;
            const svg = wrap.querySelector('svg');
            if (!svg) return;
            const textEls = svg.querySelectorAll('text');
            if (!textEls || textEls.length === 0) return;

            textEls.forEach(t => {
                if (ff) {
                    t.setAttribute('font-family', ff);
                    t.style.fontFamily = ff;
                }
                if (fw) {
                    t.setAttribute('font-weight', fw);
                    t.style.fontWeight = fw;
                }
                if (fs) {
                    t.setAttribute('font-style', fs);
                    t.style.fontStyle = fs;
                }
                if (ls !== undefined) {
                    const lsStr = ls + (String(ls).includes('px') ? '' : 'px');
                    t.setAttribute('letter-spacing', lsStr);
                    t.style.letterSpacing = lsStr;
                }
            });

            if (ff) wrap.dataset.fontFamily = ff;

            // Metin uzadıysa veya kısaldıysa rozet genişliğini otomatik güncelle (yazı asla kesilmez)
            let maxTextW = 0;
            textEls.forEach(t => {
                let len = 0;
                try {
                    len = t.getComputedTextLength ? t.getComputedTextLength() : 0;
                } catch(e) {}
                if (!len) {
                    len = (t.textContent || '').length * 9;
                }
                if (len > maxTextW) maxTextW = len;
            });

            if (maxTextW > 0) {
                const vb = svg.getAttribute('viewBox');
                let curH = 48;
                if (vb) {
                    const parts = vb.split(' ');
                    if (parts.length === 4) curH = parseFloat(parts[3]) || 48;
                }
                const newBadgeW = Math.max(180, Math.round(maxTextW + 42 + 20));
                svg.setAttribute('viewBox', `0 0 ${newBadgeW} ${curH}`);
                svg.setAttribute('width', newBadgeW);
                const rect = svg.querySelector('rect');
                if (rect) rect.setAttribute('width', newBadgeW - 4);

                const cContainer = document.getElementById('canvas-container');
                const cW = (cContainer && parseFloat(cContainer.style.width)) || 1920;
                const formatRatio = Math.max(0.38, Math.min(3.0, cW / 1920));
                const targetW = Math.round(newBadgeW * 1.5 * formatRatio);
                wrap.style.width = targetW + 'px';
                const el = wrap.querySelector('.callout-item');
                if (el) el.style.width = targetW + 'px';
            }
        });
    } catch(err) {
        console.warn('updateParcelBadgeFont error:', err);
    }
};

function _toSvgHexColor(col) {
    if (!col || typeof col !== 'string') return null;
    const s = col.trim().toLowerCase();
    if (!s || s === 'none' || s.includes('url(#')) return null;
    if (/^#[0-9a-f]{6}$/i.test(s)) return s;
    if (/^#[0-9a-f]{3}$/i.test(s)) return '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
    if (/^#[0-9a-f]{8}$/i.test(s)) return s.substring(0, 7);
    const rgb = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (rgb) {
        return '#' + [rgb[1], rgb[2], rgb[3]].map(v => Math.max(0, Math.min(255, parseInt(v, 10) || 0)).toString(16).padStart(2, '0')).join('');
    }
    const named = {
        white: '#ffffff', black: '#000000', red: '#ff0000', green: '#008000',
        blue: '#0000ff', yellow: '#ffff00', gold: '#ffd700', silver: '#c0c0c0',
        gray: '#808080', grey: '#808080', orange: '#ffa500', cyan: '#00ffff',
        navy: '#000080', purple: '#800080', pink: '#ffc0cb', teal: '#008080'
    };
    return named[s] || null;
}

function getEditableSvgTextNodes(svg) {
    if (!svg) return [];
    const nodes = [];
    const textEls = Array.from(svg.querySelectorAll('text')).filter(t =>
        !t.closest('.callout-controls, .callout-resizer, .callout-rotator, .callout-lock-btn, .callout-handle-width, .callout-handle-length')
    );
    textEls.forEach(t => {
        const tspans = Array.from(t.querySelectorAll('tspan')).filter(ts => ts.dataset.coControlIgnore !== '1');
        if (tspans.length > 0) {
            nodes.push(...tspans);
        } else {
            nodes.push(t);
        }
    });
    return nodes;
}

function _ensureSvgTextOriginalMetrics(svg) {
    const nodes = getEditableSvgTextNodes(svg);
    let origBaseFs = parseFloat(svg && svg.dataset ? svg.dataset.coOrigBaseFs : '');
    if (!origBaseFs || isNaN(origBaseFs)) origBaseFs = 0;
    nodes.forEach(n => {
        if (!n.dataset.origFs) {
            const fs = parseFloat(n.getAttribute('font-size') || (n.style && n.style.fontSize)) || 14;
            n.dataset.origFs = String(fs);
        }
        if (n.dataset.origY === undefined) {
            const yAttr = n.getAttribute('y');
            if (yAttr !== null && yAttr !== '') n.dataset.origY = String(yAttr);
        }
        if (n.dataset.origLs === undefined) {
            const lsAttr = n.getAttribute('letter-spacing');
            if (lsAttr !== null && lsAttr !== '') {
                const lsNum = parseFloat(lsAttr);
                if (!isNaN(lsNum)) n.dataset.origLs = String(lsNum);
            }
        }
        const nfs = parseFloat(n.dataset.origFs) || 14;
        if (nfs > origBaseFs) origBaseFs = nfs;
    });
    if (!origBaseFs) origBaseFs = 14;
    if (svg && svg.dataset && !svg.dataset.coOrigBaseFs) {
        svg.dataset.coOrigBaseFs = String(origBaseFs);
    }
    return { nodes, origBaseFs };
}

function _applySvgTextScale(svg, targetBaseFs, forceAll = false) {
    if (!svg || isNaN(targetBaseFs) || targetBaseFs <= 0) return;
    const { nodes, origBaseFs } = _ensureSvgTextOriginalMetrics(svg);
    if (!nodes.length) return;
    const ratio = Math.max(0.25, Math.min(6, targetBaseFs / Math.max(1, origBaseFs)));
    svg.dataset.coTextScale = ratio.toFixed(4);
    svg.style.overflow = 'visible';

    const yNodes = nodes.filter(n => n.tagName && n.tagName.toLowerCase() === 'text' && n.dataset.origY !== undefined);
    const ys = yNodes.map(n => parseFloat(n.dataset.origY)).filter(v => !isNaN(v));
    const distinctStacked = ys.length > 1 && (Math.max(...ys) - Math.min(...ys)) >= 4;
    const centerY = distinctStacked ? ((Math.min(...ys) + Math.max(...ys)) / 2) : 0;
    const spreadRatio = ratio > 1 ? (1 + (ratio - 1) * 0.65) : 1;

    nodes.forEach(n => {
        if (!forceAll && n.dataset && n.dataset.lineCustomFs) return;
        if (forceAll && n.dataset && n.dataset.lineCustomFs) delete n.dataset.lineCustomFs;
        const origFs = parseFloat(n.dataset.origFs) || 14;
        const nextFs = Math.max(4, origFs * ratio);
        n.setAttribute('font-size', nextFs.toFixed(2).replace(/\.00$/, ''));
        if (n.style && n.style.fontSize) n.style.fontSize = '';
        if (n.dataset.origLs !== undefined) {
            const origLs = parseFloat(n.dataset.origLs);
            if (!isNaN(origLs)) {
                n.setAttribute('letter-spacing', (origLs * ratio).toFixed(2).replace(/\.00$/, ''));
            }
        }
        if (distinctStacked && n.tagName && n.tagName.toLowerCase() === 'text' && n.dataset.origY !== undefined) {
            const origY = parseFloat(n.dataset.origY);
            if (!isNaN(origY)) {
                const nextY = centerY + (origY - centerY) * spreadRatio;
                n.setAttribute('y', nextY.toFixed(2).replace(/\.00$/, ''));
            }
        }
    });
}

function findClickedSvgTextNode(nodes, event) {
    if (!nodes || nodes.length === 0) return null;
    if (event && event.target && event.target.closest) {
        const directTspan = event.target.closest('tspan');
        if (directTspan && nodes.includes(directTspan)) return directTspan;
        const directText = event.target.closest('text');
        if (directText) {
            if (nodes.includes(directText)) return directText;
            const childTspans = nodes.filter(n => directText.contains(n));
            if (childTspans.length === 1) return childTspans[0];
            if (childTspans.length > 1) nodes = childTspans;
        }
    }
    if (event && typeof event.clientX === 'number' && typeof event.clientY === 'number') {
        let bestNode = nodes[0];
        let bestDist = Infinity;
        for (const n of nodes) {
            const r = n.getBoundingClientRect();
            const inside = event.clientX >= r.left - 4 && event.clientX <= r.right + 4 &&
                           event.clientY >= r.top - 4 && event.clientY <= r.bottom + 4;
            if (inside) return n;
            const cx = r.left + r.width / 2;
            const cy = r.top + r.height / 2;
            const dist = Math.hypot(event.clientX - cx, event.clientY - cy);
            if (dist < bestDist) {
                bestDist = dist;
                bestNode = n;
            }
        }
        return bestNode;
    }
    return nodes[0];
}

function syncSvgTextToCalloutPanel(svg, targetEl) {
    const lt = document.getElementById('coLabelText');
    const isTargetSelected = !lt || !svg ? false : (
        (typeof selectedCalloutEl !== 'undefined' && (selectedCalloutEl === targetEl || (targetEl && targetEl.contains(selectedCalloutEl)))) ||
        window.selectedCalloutEl === targetEl ||
        (window.selectedEl && (window.selectedEl === targetEl || (targetEl && targetEl.contains(window.selectedEl))))
    );
    if (!lt || !svg || !isTargetSelected) return;
    const textNodes = getEditableSvgTextNodes(svg);
    lt.value = textNodes.map(t => (t.textContent || '').trim()).join('\n');
    const hostWrap = targetEl && targetEl.closest ? (targetEl.closest('.callout-wrap') || targetEl) : targetEl;
    if (hostWrap && hostWrap.dataset) {
        hostWrap.dataset.loadedLabelText = lt.value;
    }
    if (window.CalloutLineStyles && typeof window.CalloutLineStyles.syncPanel === 'function') {
        window.CalloutLineStyles.syncPanel(hostWrap);
    }
}

window.openSvgCalloutTextEditor = function(wrapOrEl, event) {
    const wrap = (wrapOrEl && wrapOrEl.closest) ? (wrapOrEl.closest('.callout-wrap') || wrapOrEl) : wrapOrEl;
    if (!wrap) return false;
    if (wrap.dataset.locked === 'true') return false;
    const el = wrap.querySelector('.callout-item') || wrap;
    const svg = wrap.querySelector('svg:not(.dco-leader-svg)');
    if (!svg) return false;

    const nodes = getEditableSvgTextNodes(svg);
    if (!nodes.length) return false;
    const targetNode = findClickedSvgTextNode(nodes, event);
    if (!targetNode) return false;

    const prevEditor = document.getElementById('svgInlineTextEditor');
    if (prevEditor && prevEditor.parentNode) {
        if (typeof prevEditor._commitAndClose === 'function') {
            prevEditor._commitAndClose(false);
        } else {
            prevEditor.remove();
        }
    }

    const origValue = targetNode.textContent || '';
    const rect = targetNode.getBoundingClientRect();
    const cs = window.getComputedStyle(targetNode);
    const parsedFs = parseFloat(cs.fontSize) || 14;
    const editorFontSize = Math.max(12, Math.min(20, Math.round(parsedFs)));
    const editorW = Math.max(170, Math.min(420, Math.round(rect.width + 36)));
    const editorH = Math.max(30, Math.min(48, Math.round(rect.height + 10)));
    const left = Math.max(10, Math.min(window.innerWidth - editorW - 10, Math.round(rect.left + (rect.width - editorW) / 2)));
    const top = Math.max(10, Math.min(window.innerHeight - editorH - 10, Math.round(rect.top + (rect.height - editorH) / 2)));

    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'svgInlineTextEditor';
    input.className = 'svg-inline-text-editor';
    input.value = origValue.trim();
    input.style.left = left + 'px';
    input.style.top = top + 'px';
    input.style.width = editorW + 'px';
    input.style.height = editorH + 'px';
    input.style.fontSize = editorFontSize + 'px';

    let closed = false;
    const onOutsideDown = (ev) => {
        if (ev.target === input || input.contains(ev.target)) return;
        commitAndClose(true);
    };

    const cleanup = () => {
        if (closed) return;
        closed = true;
        document.removeEventListener('mousedown', onOutsideDown, true);
        if (input.parentNode) input.remove();
    };

    const commitAndClose = (record) => {
        if (closed) return;
        const changed = (targetNode.textContent || '') !== origValue;
        cleanup();
        if (record && changed) {
            if (typeof window.recordHistory === 'function') window.recordHistory('Rozet Metni Düzenlendi');
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        }
    };
    input._commitAndClose = commitAndClose;

    input.addEventListener('mousedown', (ev) => ev.stopPropagation());
    input.addEventListener('click', (ev) => ev.stopPropagation());
    input.addEventListener('dblclick', (ev) => ev.stopPropagation());

    input.addEventListener('input', () => {
        targetNode.textContent = input.value;
        syncSvgTextToCalloutPanel(svg, el);
    });

    input.addEventListener('keydown', (ev) => {
        ev.stopPropagation();
        if (ev.key === 'Enter') {
            ev.preventDefault();
            commitAndClose(true);
        } else if (ev.key === 'Escape') {
            ev.preventDefault();
            targetNode.textContent = origValue;
            syncSvgTextToCalloutPanel(svg, el);
            cleanup();
        } else if (ev.key === 'Tab' && nodes.length > 1) {
            ev.preventDefault();
            const curIdx = nodes.indexOf(targetNode);
            const nextIdx = (curIdx + (ev.shiftKey ? -1 : 1) + nodes.length) % nodes.length;
            const nextNode = nodes[nextIdx];
            commitAndClose(true);
            if (nextNode) {
                window.openSvgCalloutTextEditor(wrap, { target: nextNode });
            }
        }
    });

    input.addEventListener('blur', () => {
        setTimeout(() => {
            if (!closed && document.activeElement !== input) {
                commitAndClose(true);
            }
        }, 10);
    });

    document.body.appendChild(input);
    document.addEventListener('mousedown', onOutsideDown, true);
    if (window.CalloutLineStyles && typeof window.CalloutLineStyles.selectNode === 'function') {
        window.CalloutLineStyles.selectNode(targetNode);
    }
    input.focus();
    input.select();
    return true;
};

window.bindSvgCalloutInlineEditing = function(wrap, el) {
    if (!wrap || wrap.dataset.svgTextEditBound === '1') return;
    wrap.dataset.svgTextEditBound = '1';
    const targetEl = el || wrap.querySelector('.callout-item') || wrap;

    const handleDblClick = (e) => {
        if (wrap.dataset.locked === 'true' || targetEl.dataset.locked === 'true') return;
        e.stopPropagation();
        const htmlTextEl = (e.target && e.target.closest && e.target.closest('.editable-text, [contenteditable="true"], .callout-text, .co-title, .co-sub, .co-val, .co-label')) ||
                           targetEl.querySelector('.editable-text, [contenteditable="true"], .callout-text, .co-title, .co-sub, .co-val, .co-label');
        if (htmlTextEl) {
            htmlTextEl.contentEditable = 'true';
            htmlTextEl.dataset.editingText = '1';
            htmlTextEl.focus();
            if (typeof window.getSelection === 'function' && document.createRange) {
                const range = document.createRange();
                range.selectNodeContents(htmlTextEl);
                const sel = window.getSelection();
                sel.removeAllRanges();
                sel.addRange(range);
            }
            const onBlur = () => {
                delete htmlTextEl.dataset.editingText;
                if (wrap.classList && wrap.classList.contains('co-neon-block') && htmlTextEl.classList && htmlTextEl.classList.contains('co-label')) {
                    const plain = (htmlTextEl.innerText || htmlTextEl.textContent || '').trim();
                    wrap.dataset.coLabel = plain;
                    const lt = document.getElementById('coLabelText');
                    if (lt) lt.value = plain;
                }
                htmlTextEl.removeEventListener('blur', onBlur);
                if (typeof window.recordHistory === 'function') window.recordHistory('Rozet Metni Düzenlendi');
            };
            htmlTextEl.addEventListener('blur', onBlur);
            return;
        }
        if (window.openSvgCalloutTextEditor(wrap, e)) {
            return;
        }
        if (typeof window.openSelectedElementSettings === 'function') {
            window.openSelectedElementSettings(wrap || targetEl);
        } else if (typeof selectCalloutEl === 'function') {
            selectCalloutEl(targetEl, true);
        }
    };

    const handleDirectTextClick = (e) => {
        if (e.button !== 0 || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (wrap._justDragged) return;
        if (wrap.dataset.locked === 'true' || targetEl.dataset.locked === 'true') return;
        if (!wrap._wasSelectedOnDown) return;
        const downX = typeof wrap._downClientX === 'number' ? wrap._downClientX : e.clientX;
        const downY = typeof wrap._downClientY === 'number' ? wrap._downClientY : e.clientY;
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 4) return;
        const hitText = e.target && e.target.closest && e.target.closest('svg text, svg tspan');
        if (hitText) {
            e.stopPropagation();
            window.openSvgCalloutTextEditor(wrap, e);
        }
    };

    wrap.addEventListener('dblclick', handleDblClick);
    wrap.addEventListener('click', handleDirectTextClick);
};

window.rebindSVGCallout = function(wrap) {
    if (!wrap) return;
    if (wrap.classList.contains('dynamic-callout-wrap') && window.DynamicCallout) {
        delete wrap.dataset.dcoInteractionsBound;
        const tipH = wrap.querySelector(':scope > .dco-tip-handle');
        if (tipH) delete tipH.dataset.dcoTipBound;
        window.DynamicCallout.rehydrateAll();
        return;
    }
    if (wrap.classList.contains('dco-upgraded-wrap') && window.DynamicCallout) {
        const tipH = wrap.querySelector(':scope > .dco-tip-handle');
        if (tipH) delete tipH.dataset.dcoTipBound;
        window.DynamicCallout.rehydrateAll();
    }
    delete wrap.dataset.dragBound;
    delete wrap.dataset.bound;
    delete wrap.dataset.svgTextEditBound;
    const el = wrap.querySelector('.callout-item') || wrap;
    if (el) {
        el.style.width = '100%';
        el.style.height = '100%';
    }
    const svg = wrap.querySelector('svg:not(.dco-leader-svg)');
    if (svg && wrap.dataset.isArrow === 'true') {
        svg.setAttribute('preserveAspectRatio', 'none');
    }
    const controls = wrap.querySelector('.callout-controls.cbtn-del');
    const resizer = wrap.querySelector('.callout-resizer');
    const rotator = wrap.querySelector('.callout-rotator');
    const lockBtn = wrap.querySelector('.callout-lock-btn');
    const selectBorder = wrap.querySelector('.callout-select-border');
    let handleWidth = wrap.querySelector('.callout-handle-width');
    let handleLength = wrap.querySelector('.callout-handle-length');

    if (!handleWidth) {
        handleWidth = document.createElement('div');
        handleWidth.className = 'callout-handle-width';
        handleWidth.title = 'Genişlik';
        handleWidth.style.cssText = 'position:absolute; right:-8px; top:50%; transform:translateY(-50%); cursor:ew-resize; z-index:100; display:none;';
        handleWidth.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M21 12H3M7 8l-4 4 4 4M17 8l4 4-4 4"></path></svg>';
        wrap.appendChild(handleWidth);
    }
    if (!handleLength) {
        handleLength = document.createElement('div');
        handleLength.className = 'callout-handle-length';
        handleLength.title = 'Uzunluk';
        handleLength.style.cssText = 'position:absolute; bottom:-8px; left:50%; transform:translateX(-50%); cursor:ns-resize; z-index:100; display:none;';
        handleLength.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"></path></svg>';
        wrap.appendChild(handleLength);
    }

    function isLocked() {
        return wrap.dataset.locked === 'true' || el.dataset.locked === 'true' || (typeof drawMode !== 'undefined' && drawMode !== null && drawMode !== 'off');
    }

    function applyScale(scale) {
        el.dataset.scale = scale;
        wrap.dataset.scale = scale;
        const origW = parseFloat(wrap.dataset.origCanvasW) || 1920;
        const origH = parseFloat(wrap.dataset.origCanvasH) || 1080;
        const curW = (typeof canvasEl !== 'undefined' && canvasEl && parseInt(canvasEl.style.width)) ? parseInt(canvasEl.style.width) : ((typeof uploadedImgW !== 'undefined' && uploadedImgW) ? uploadedImgW : 1920);
        const curH = (typeof canvasEl !== 'undefined' && canvasEl && parseInt(canvasEl.style.height)) ? parseInt(canvasEl.style.height) : ((typeof uploadedImgH !== 'undefined' && uploadedImgH) ? uploadedImgH : 1080);
        const formatRatio = Math.min(curW / origW, curH / origH);
        wrap.dataset.userScale = formatRatio > 0 ? (scale / formatRatio) : scale;
        const rot = wrap.dataset.rotation || 0;
        wrap.style.transform = `rotate(${rot}deg) scale(${scale})`;
        if (handleWidth) handleWidth.style.transform = 'translateY(-50%)';
        if (handleLength) handleLength.style.transform = 'translateX(-50%)';
    }

    function selectCallout() {
        if(isLocked()) return;
        document.querySelectorAll('.callout-controls').forEach(c => c.style.display = 'none');
        document.querySelectorAll('.callout-resizer').forEach(c => c.style.display = 'none');
        document.querySelectorAll('.callout-rotator').forEach(c => c.style.display = 'none');
        document.querySelectorAll('.callout-lock-btn').forEach(c => c.style.display = 'none');
        document.querySelectorAll('.callout-select-border').forEach(c => c.style.display = 'none');
        document.querySelectorAll('.callout-handle-width').forEach(c => c.style.display = 'none');
        document.querySelectorAll('.callout-handle-length').forEach(c => c.style.display = 'none');
        if (controls) controls.style.display = 'flex';
        if (resizer) resizer.style.display = 'flex';
        if (rotator) rotator.style.display = 'flex';
        if (lockBtn) lockBtn.style.display = 'flex';
        if (selectBorder) selectBorder.style.display = 'block';
        if (handleWidth) handleWidth.style.display = 'flex';
        if (handleLength) handleLength.style.display = 'flex';
        if (typeof selectCalloutEl === 'function') selectCalloutEl(el, true);
    }

    function selectWrap(e) {
        if (isLocked()) return;
        const alreadySelected = (controls && controls.style.display === 'flex') ||
                                (selectBorder && selectBorder.style.display === 'block') ||
                                wrap.classList.contains('el-selected') ||
                                (el && el.classList.contains('el-selected')) ||
                                (typeof selectedCalloutEl !== 'undefined' && selectedCalloutEl === el) ||
                                (window.selectedEl === wrap || window.selectedEl === el);
        wrap._wasSelectedOnDown = alreadySelected;
        wrap._downClientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
        wrap._downClientY = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
        if (!e.target.closest('.callout-controls') && !e.target.closest('.callout-resizer') && !e.target.closest('.callout-rotator') && !e.target.closest('.callout-lock-btn') && !e.target.closest('.callout-handle-width') && !e.target.closest('.callout-handle-length') && !e.target.closest('.dco-tip-handle')) {
            selectCallout();
        }
    }
    wrap.onmousedown = selectWrap;
    wrap.ontouchstart = selectWrap;
    wrap.onclick = function(e) {
        if (isLocked()) return;
        selectCallout();
    };
    if (typeof window.bindSvgCalloutInlineEditing === 'function') {
        window.bindSvgCalloutInlineEditing(wrap, el);
    }

    if (controls) {
        controls.onclick = function(e) {
            e.stopPropagation();
            wrap.remove();
            if (typeof window.recordHistory === 'function') window.recordHistory('Callout silindi');
            if (typeof window.renderLayers === 'function') window.renderLayers();
            if (typeof requestAutoSave === 'function') requestAutoSave();
        };
    }

    if (lockBtn) {
        lockBtn.onclick = function(e) {
            e.stopPropagation();
            const isCurrentlyLocked = wrap.dataset.locked === 'true';
            wrap.dataset.locked = isCurrentlyLocked ? 'false' : 'true';
            const iconSvg = lockBtn.querySelector('svg');
            if (iconSvg) {
                iconSvg.innerHTML = wrap.dataset.locked === 'true' 
                    ? '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>'
                    : '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path>';
            }
            if (typeof requestAutoSave === 'function') requestAutoSave();
        };
    }

    if (resizer) {
        let isResizing = false, rsx, rsy, startScale;
        function rsDown(e) {
            e.stopPropagation();
            e.preventDefault();
            isResizing = true;
            rsx = e.touches ? e.touches[0].clientX : e.clientX;
            rsy = e.touches ? e.touches[0].clientY : e.clientY;
            startScale = parseFloat(wrap.dataset.scale || el.dataset.scale) || 1;
            document.addEventListener('mousemove', rsMove);
            document.addEventListener('touchmove', rsMove, {passive: false});
            document.addEventListener('mouseup', rsUp);
            document.addEventListener('touchend', rsUp);
        }
        function rsMove(e) {
            if(!isResizing) return;
            if(e.cancelable) e.preventDefault();
            const cx = e.touches ? e.touches[0].clientX : e.clientX;
            const cy = e.touches ? e.touches[0].clientY : e.clientY;
            const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
            const dx = (cx - rsx) / sf;
            const dy = (cy - rsy) / sf;
            const delta = (dx + dy) / 2;
            const newScale = Math.max(0.3, Math.min(4, startScale + (delta / 200)));
            applyScale(newScale);
        }
        function rsUp() {
            isResizing = false;
            document.removeEventListener('mousemove', rsMove);
            document.removeEventListener('touchmove', rsMove);
            document.removeEventListener('mouseup', rsUp);
            document.removeEventListener('touchend', rsUp);
            if (typeof requestAutoSave === 'function') requestAutoSave();
        }
        resizer.onmousedown = rsDown;
        resizer.ontouchstart = rsDown;
    }

    if (rotator) {
        let isRotating = false;
        function rotDown(e) {
            e.stopPropagation();
            e.preventDefault();
            isRotating = true;
            rotator.style.cursor = 'grabbing';
            document.addEventListener('mousemove', rotMove);
            document.addEventListener('touchmove', rotMove, {passive: false});
            document.addEventListener('mouseup', rotUp);
            document.addEventListener('touchend', rotUp);
        }
        function rotMove(e) {
            if(!isRotating) return;
            if(e.cancelable) e.preventDefault();
            const rect = wrap.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            const cx = e.touches ? e.touches[0].clientX : e.clientX;
            const cy = e.touches ? e.touches[0].clientY : e.clientY;
            const dx = cx - centerX;
            const dy = cy - centerY;
            let angle = Math.atan2(dy, dx) * (180 / Math.PI);
            angle += 90;
            wrap.dataset.rotation = angle;
            const scale = parseFloat(wrap.dataset.scale) || 1;
            wrap.style.transform = `rotate(${angle}deg) scale(${scale})`;
        }
        function rotUp() {
            if(isRotating) {
                isRotating = false;
                rotator.style.cursor = 'grab';
            }
            document.removeEventListener('mousemove', rotMove);
            document.removeEventListener('touchmove', rotMove);
            document.removeEventListener('mouseup', rotUp);
            document.removeEventListener('touchend', rotUp);
            if (typeof requestAutoSave === 'function') requestAutoSave();
        }
        rotator.onmousedown = rotDown;
        rotator.ontouchstart = rotDown;
    }

    if (handleWidth) {
        let isWidthDragging = false, wsx = 0, wsy = 0, startW = 0, startRotW = 0;
        function widthDown(e) {
            if (isLocked()) return;
            e.stopPropagation();
            e.preventDefault();
            isWidthDragging = true;
            wsx = e.touches ? e.touches[0].clientX : e.clientX;
            wsy = e.touches ? e.touches[0].clientY : e.clientY;
            startW = wrap.offsetWidth || parseFloat(wrap.style.width) || 150;
            startRotW = parseFloat(wrap.dataset.rotation) || 0;
            document.addEventListener('mousemove', widthMove);
            document.addEventListener('touchmove', widthMove, {passive: false});
            document.addEventListener('mouseup', widthUp);
            document.addEventListener('touchend', widthUp);
        }
        function widthMove(e) {
            if (!isWidthDragging) return;
            if (e.cancelable) e.preventDefault();
            const cx = e.touches ? e.touches[0].clientX : e.clientX;
            const cy = e.touches ? e.touches[0].clientY : e.clientY;
            const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
            const curScale = parseFloat(wrap.dataset.scale) || 1;
            const dx = (cx - wsx) / (sf * curScale);
            const dy = (cy - wsy) / (sf * curScale);
            const rad = (startRotW * Math.PI) / 180;
            const localDx = dx * Math.cos(rad) + dy * Math.sin(rad);
            const newW = Math.max(30, Math.round(startW + localDx));
            wrap.style.width = newW + 'px';
            const innerItem = wrap.querySelector('.callout-item');
            if (innerItem) {
                innerItem.style.width = '100%';
                innerItem.style.height = '100%';
            }
            wrap.dataset.customW = newW;
            const svg = wrap.querySelector('svg:not(.dco-leader-svg)');
            if (svg && wrap.dataset.isArrow === 'true') svg.setAttribute('preserveAspectRatio', 'none');
            if (window.DynamicCallout && (wrap.classList.contains('dco-upgraded-wrap') || wrap.classList.contains('dynamic-callout-wrap'))) {
                window.DynamicCallout.renderLeader(wrap);
            }
            
            const coW = document.getElementById('coWidth');
            const coWV = document.getElementById('coWidthVal');
            if (coW) coW.value = newW;
            if (coWV) coWV.textContent = newW + 'px';
        }
        function widthUp() {
            if (isWidthDragging) {
                isWidthDragging = false;
                if (typeof window.recordHistory === 'function') window.recordHistory('Genişlik Ayarlandı');
                if (typeof updateDrawHistory === 'function') updateDrawHistory();
                if (typeof requestAutoSave === 'function') requestAutoSave();
            }
            document.removeEventListener('mousemove', widthMove);
            document.removeEventListener('touchmove', widthMove);
            document.removeEventListener('mouseup', widthUp);
            document.removeEventListener('touchend', widthUp);
        }
        handleWidth.onmousedown = widthDown;
        handleWidth.ontouchstart = widthDown;
    }

    if (handleLength) {
        let isLengthDragging = false, lsx = 0, lsy = 0, startH = 0, startRotH = 0;
        function lengthDown(e) {
            if (isLocked()) return;
            e.stopPropagation();
            e.preventDefault();
            isLengthDragging = true;
            lsx = e.touches ? e.touches[0].clientX : e.clientX;
            lsy = e.touches ? e.touches[0].clientY : e.clientY;
            startH = wrap.offsetHeight || parseFloat(wrap.style.height) || 150;
            startRotH = parseFloat(wrap.dataset.rotation) || 0;
            document.addEventListener('mousemove', lengthMove);
            document.addEventListener('touchmove', lengthMove, {passive: false});
            document.addEventListener('mouseup', lengthUp);
            document.addEventListener('touchend', lengthUp);
        }
        function lengthMove(e) {
            if (!isLengthDragging) return;
            if (e.cancelable) e.preventDefault();
            const cx = e.touches ? e.touches[0].clientX : e.clientX;
            const cy = e.touches ? e.touches[0].clientY : e.clientY;
            const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
            const curScale = parseFloat(wrap.dataset.scale) || 1;
            const dx = (cx - lsx) / (sf * curScale);
            const dy = (cy - lsy) / (sf * curScale);
            const rad = (startRotH * Math.PI) / 180;
            const localDy = -dx * Math.sin(rad) + dy * Math.cos(rad);
            const newH = Math.max(30, Math.round(startH + localDy));
            wrap.style.height = newH + 'px';
            const innerItem = wrap.querySelector('.callout-item');
            if (innerItem) {
                innerItem.style.width = '100%';
                innerItem.style.height = '100%';
            }
            wrap.dataset.customH = newH;
            const svg = wrap.querySelector('svg:not(.dco-leader-svg)');
            if (svg && wrap.dataset.isArrow === 'true') svg.setAttribute('preserveAspectRatio', 'none');
            if (window.DynamicCallout && (wrap.classList.contains('dco-upgraded-wrap') || wrap.classList.contains('dynamic-callout-wrap'))) {
                window.DynamicCallout.renderLeader(wrap);
            }
            
            const coH = document.getElementById('coHeight');
            const coHV = document.getElementById('coHeightVal');
            if (coH) coH.value = newH;
            if (coHV) coHV.textContent = newH + 'px';
        }
        function lengthUp() {
            if (isLengthDragging) {
                isLengthDragging = false;
                if (typeof window.recordHistory === 'function') window.recordHistory('Uzunluk Ayarlandı');
                if (typeof updateDrawHistory === 'function') updateDrawHistory();
                if (typeof requestAutoSave === 'function') requestAutoSave();
            }
            document.removeEventListener('mousemove', lengthMove);
            document.removeEventListener('touchmove', lengthMove);
            document.removeEventListener('mouseup', lengthUp);
            document.removeEventListener('touchend', lengthUp);
        }
        handleLength.onmousedown = lengthDown;
        handleLength.ontouchstart = lengthDown;
    }

    if (typeof makeDraggable === 'function') makeDraggable(wrap);
};

window.rebindNeonCallout = function(el) {
    if (!el) return;
    delete el.dataset.dragBound;
    delete el.dataset.bound;
    const controls = el.querySelector('.callout-controls.cbtn-del');
    const resizer = el.querySelector('.callout-resizer');
    const rotator = el.querySelector('.callout-rotator');
    const lockBtn = el.querySelector('.callout-lock-btn');
    const selectBorder = el.querySelector('.callout-select-border');
    let handleWidth = el.querySelector('.callout-handle-width');
    let handleLength = el.querySelector('.callout-handle-length');

    if (!handleWidth) {
        handleWidth = document.createElement('div');
        handleWidth.className = 'callout-handle-width';
        handleWidth.title = 'Genişlik';
        handleWidth.style.cssText = 'position:absolute; right:-8px; top:50%; transform:translateY(-50%); cursor:ew-resize; z-index:100; display:none;';
        handleWidth.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M21 12H3M7 8l-4 4 4 4M17 8l4 4-4 4"></path></svg>';
        el.appendChild(handleWidth);
    }
    if (!handleLength) {
        handleLength = document.createElement('div');
        handleLength.className = 'callout-handle-length';
        handleLength.title = 'Uzunluk';
        handleLength.style.cssText = 'position:absolute; bottom:-8px; left:50%; transform:translateX(-50%); cursor:ns-resize; z-index:100; display:none;';
        handleLength.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"></path></svg>';
        el.appendChild(handleLength);
    }

    function isLocked() {
        return el.dataset.locked === 'true' || (typeof drawMode !== 'undefined' && drawMode !== null && drawMode !== 'off');
    }

    function applyScale(scale) {
        el.dataset.scale = scale;
        const rot = el.dataset.rotation || 0;
        el.style.transform = `rotate(${rot}deg) scale(${scale})`;
        if (handleWidth) handleWidth.style.transform = 'translateY(-50%)';
        if (handleLength) handleLength.style.transform = 'translateX(-50%)';
    }

    if (controls) {
        controls.onclick = function(e) {
            e.stopPropagation();
            el.remove();
            if (typeof deleteSelectedCallout === 'function') deleteSelectedCallout();
            else if (window.selectedCalloutEl === el && typeof closeCalloutPanel === 'function') closeCalloutPanel();
            if (typeof window.recordHistory === 'function') window.recordHistory('Neon Callout silindi');
            if (typeof window.renderLayers === 'function') window.renderLayers();
        };
    }

    if (lockBtn) {
        lockBtn.onclick = function(e) {
            e.stopPropagation();
            const isCurrentlyLocked = el.dataset.locked === 'true';
            el.dataset.locked = isCurrentlyLocked ? 'false' : 'true';
            const iconSvg = lockBtn.querySelector('svg');
            if (iconSvg) {
                iconSvg.innerHTML = el.dataset.locked === 'true'
                    ? '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>'
                    : '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path>';
            }
        };
    }

    if (resizer) {
        let isResizing = false, rsx = 0, rsy = 0, startScale = 1;
        function rsDown(e) {
            e.stopPropagation();
            e.preventDefault();
            isResizing = true;
            rsx = e.touches ? e.touches[0].clientX : e.clientX;
            rsy = e.touches ? e.touches[0].clientY : e.clientY;
            startScale = parseFloat(el.dataset.scale) || 1;
            document.addEventListener('mousemove', rsMove);
            document.addEventListener('touchmove', rsMove, {passive: false});
            document.addEventListener('mouseup', rsUp);
            document.addEventListener('touchend', rsUp);
        }
        function rsMove(e) {
            if(!isResizing) return;
            if(e.cancelable) e.preventDefault();
            const cx = e.touches ? e.touches[0].clientX : e.clientX;
            const cy = e.touches ? e.touches[0].clientY : e.clientY;
            const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
            const dx = (cx - rsx) / sf;
            const dy = (cy - rsy) / sf;
            const delta = (dx + dy) / 2;
            const newScale = Math.max(0.3, Math.min(4, startScale + (delta / 200)));
            applyScale(newScale);
        }
        function rsUp() {
            isResizing = false;
            document.removeEventListener('mousemove', rsMove);
            document.removeEventListener('touchmove', rsMove);
            document.removeEventListener('mouseup', rsUp);
            document.removeEventListener('touchend', rsUp);
        }
        resizer.onmousedown = rsDown;
        resizer.ontouchstart = rsDown;
    }

    if (rotator) {
        let isRotating = false;
        function rotDown(e) {
            e.stopPropagation();
            e.preventDefault();
            isRotating = true;
            rotator.style.cursor = 'grabbing';
            document.addEventListener('mousemove', rotMove);
            document.addEventListener('touchmove', rotMove, {passive: false});
            document.addEventListener('mouseup', rotUp);
            document.addEventListener('touchend', rotUp);
        }
        function rotMove(e) {
            if(!isRotating) return;
            if(e.cancelable) e.preventDefault();
            const rect = el.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            const cx = e.touches ? e.touches[0].clientX : e.clientX;
            const cy = e.touches ? e.touches[0].clientY : e.clientY;
            const dx = cx - centerX;
            const dy = cy - centerY;
            let angle = Math.atan2(dy, dx) * (180 / Math.PI);
            angle += 90;
            el.dataset.rotation = angle;
            const scale = parseFloat(el.dataset.scale) || 1;
            el.style.transform = `rotate(${angle}deg) scale(${scale})`;
        }
        function rotUp() {
            if(isRotating) {
                isRotating = false;
                rotator.style.cursor = 'grab';
            }
            document.removeEventListener('mousemove', rotMove);
            document.removeEventListener('touchmove', rotMove);
            document.removeEventListener('mouseup', rotUp);
            document.removeEventListener('touchend', rotUp);
        }
        rotator.onmousedown = rotDown;
        rotator.ontouchstart = rotDown;
    }

    if (handleWidth) {
        let isWidthDragging = false, wsx = 0, wsy = 0, startW = 0, startRotW = 0;
        function widthDown(e) {
            if (isLocked()) return;
            e.stopPropagation();
            e.preventDefault();
            isWidthDragging = true;
            wsx = e.touches ? e.touches[0].clientX : e.clientX;
            wsy = e.touches ? e.touches[0].clientY : e.clientY;
            startW = el.offsetWidth || parseFloat(el.style.width) || 150;
            startRotW = parseFloat(el.dataset.rotation) || 0;
            document.addEventListener('mousemove', widthMove);
            document.addEventListener('touchmove', widthMove, {passive: false});
            document.addEventListener('mouseup', widthUp);
            document.addEventListener('touchend', widthUp);
        }
        function widthMove(e) {
            if (!isWidthDragging) return;
            if (e.cancelable) e.preventDefault();
            const cx = e.touches ? e.touches[0].clientX : e.clientX;
            const cy = e.touches ? e.touches[0].clientY : e.clientY;
            const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
            const curScale = parseFloat(el.dataset.scale) || 1;
            const dx = (cx - wsx) / (sf * curScale);
            const dy = (cy - wsy) / (sf * curScale);
            const rad = (startRotW * Math.PI) / 180;
            const localDx = dx * Math.cos(rad) + dy * Math.sin(rad);
            const newW = Math.max(50, Math.round(startW + localDx));
            el.style.width = newW + 'px';
            el.dataset.customW = newW;
            
            const coW = document.getElementById('coWidth');
            const coWV = document.getElementById('coWidthVal');
            if (coW) coW.value = newW;
            if (coWV) coWV.textContent = newW + 'px';
        }
        function widthUp() {
            if (isWidthDragging) {
                isWidthDragging = false;
                if (typeof window.recordHistory === 'function') window.recordHistory('Genişlik Ayarlandı');
                if (typeof updateDrawHistory === 'function') updateDrawHistory();
                if (typeof requestAutoSave === 'function') requestAutoSave();
            }
            document.removeEventListener('mousemove', widthMove);
            document.removeEventListener('touchmove', widthMove);
            document.removeEventListener('mouseup', widthUp);
            document.removeEventListener('touchend', widthUp);
        }
        handleWidth.onmousedown = widthDown;
        handleWidth.ontouchstart = widthDown;
    }

    if (handleLength) {
        let isLengthDragging = false, lsx = 0, lsy = 0, startH = 0, startRotH = 0;
        function lengthDown(e) {
            if (isLocked()) return;
            e.stopPropagation();
            e.preventDefault();
            isLengthDragging = true;
            lsx = e.touches ? e.touches[0].clientX : e.clientX;
            lsy = e.touches ? e.touches[0].clientY : e.clientY;
            startH = el.offsetHeight || parseFloat(el.style.height) || 150;
            startRotH = parseFloat(el.dataset.rotation) || 0;
            document.addEventListener('mousemove', lengthMove);
            document.addEventListener('touchmove', lengthMove, {passive: false});
            document.addEventListener('mouseup', lengthUp);
            document.addEventListener('touchend', lengthUp);
        }
        function lengthMove(e) {
            if (!isLengthDragging) return;
            if (e.cancelable) e.preventDefault();
            const cx = e.touches ? e.touches[0].clientX : e.clientX;
            const cy = e.touches ? e.touches[0].clientY : e.clientY;
            const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
            const curScale = parseFloat(el.dataset.scale) || 1;
            const dx = (cx - lsx) / (sf * curScale);
            const dy = (cy - lsy) / (sf * curScale);
            const rad = (startRotH * Math.PI) / 180;
            const localDy = -dx * Math.sin(rad) + dy * Math.cos(rad);
            const newH = Math.max(50, Math.round(startH + localDy));
            el.style.height = newH + 'px';
            el.dataset.customH = newH;
            
            const coH = document.getElementById('coHeight');
            const coHV = document.getElementById('coHeightVal');
            if (coH) coH.value = newH;
            if (coHV) coHV.textContent = newH + 'px';
        }
        function lengthUp() {
            if (isLengthDragging) {
                isLengthDragging = false;
                if (typeof window.recordHistory === 'function') window.recordHistory('Uzunluk Ayarlandı');
                if (typeof updateDrawHistory === 'function') updateDrawHistory();
                if (typeof requestAutoSave === 'function') requestAutoSave();
            }
            document.removeEventListener('mousemove', lengthMove);
            document.removeEventListener('touchmove', lengthMove);
            document.removeEventListener('mouseup', lengthUp);
            document.removeEventListener('touchend', lengthUp);
        }
        handleLength.onmousedown = lengthDown;
        handleLength.ontouchstart = lengthDown;
    }

    function selectNeon(e) {
        if (isLocked()) return;
        if (!e.target.closest('.callout-controls') && !e.target.closest('.callout-resizer') && !e.target.closest('.callout-rotator') && !e.target.closest('.callout-lock-btn') && !e.target.closest('.callout-handle-width') && !e.target.closest('.callout-handle-length') && !e.target.closest('.dco-tip-handle')) {
            if (typeof selectElement === 'function') selectElement(el);
            else if (typeof selectCalloutEl === 'function') selectCalloutEl(el, true);
        }
    }
    el.onmousedown = selectNeon;
    el.ontouchstart = selectNeon;

    if (typeof makeDraggable === 'function') makeDraggable(el);
    if (typeof enableInlineEdit === 'function') enableInlineEdit(el);
    if (typeof allIcons !== 'undefined' && !allIcons.includes(el)) allIcons.push(el);
};

function renderNeonCallouts() {
    const pool = document.getElementById('neonCalloutPool');
    if (!pool) return;
    pool.innerHTML = '';

    NEON_CALLOUTS.forEach((n, idx) => {
        const card = document.createElement('div');
        card.style.cssText = `
            background: linear-gradient(145deg, #0d1b2e, #1a2744);
            border: 1px solid rgba(96,165,250,0.25);
            border-radius: 10px;
            padding: 14px 8px 10px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
            cursor: pointer;
            transition: all 0.2s ease;
            position: relative;
            overflow: hidden;
        `;

        const isEnMode = Boolean(window.ES_I18N && window.ES_I18N.isEn());
        const lines = n.text.split('\n').map(ln => (isEnMode && typeof window.t === 'function') ? window.t(ln) : ln);
        card.innerHTML = `
            <div style="width:44px; height:44px; display:flex; align-items:center; justify-content:center;
                background: rgba(96,165,250,0.08); border: 1.5px solid rgba(96,165,250,0.4);
                border-radius:50%; position:relative;">
                <i class="${n.icon}" style="font-size:20px; color:#93c5fd;
                    filter: drop-shadow(0 0 6px rgba(147,197,253,0.8));"></i>
            </div>
            <div style="text-align:center; font-size:9px; font-weight:800; color:#e2e8f0;
                letter-spacing:0.5px; line-height:1.3; text-transform:uppercase;">
                ${lines.join('<br>')}
            </div>
        `;

        card.addEventListener('mouseenter', () => {
            card.style.background = 'linear-gradient(145deg, #162035, #1e3160)';
            card.style.borderColor = 'rgba(96,165,250,0.6)';
            card.style.transform = 'translateY(-2px)';
            card.style.boxShadow = '0 6px 20px rgba(96,165,250,0.2)';
        });
        card.addEventListener('mouseleave', () => {
            card.style.background = 'linear-gradient(145deg, #0d1b2e, #1a2744)';
            card.style.borderColor = 'rgba(96,165,250,0.25)';
            card.style.transform = '';
            card.style.boxShadow = '';
        });

        card.onclick = () => addNeonToCanvas(n);
        pool.appendChild(card);
    });
}

function getNeonIconSvg(iconClass, strokeColor = '#93c5fd') {
    if (!iconClass) return null;
    const NEON_MAP = {
        'fa-home': 'Home',
        'fa-key': 'Key',
        'fa-map-marker-alt': 'MapPin',
        'fa-building': 'Building',
        'fa-search': 'Search',
        'fa-file-signature': 'FileSignature',
        'fa-star': 'Star',
        'fa-tag': 'Tag',
        'fa-calendar-check': 'CalendarCheck',
        'fa-crown': 'Crown',
        'fa-tree': 'TreePine',
        'fa-swimming-pool': 'Waves',
        'fa-parking': 'CircleParking',
        'fa-shield-alt': 'Shield',
        'fa-ruler-combined': 'Ruler',
        'fa-fire': 'Flame',
        'fa-elevator': 'ChevronsUpDown',
        'fa-wifi': 'Wifi',
        'fa-lira-sign': 'Coins',
        'fa-percent': 'Percent',
        'fa-handshake': 'Handshake',
        'fa-video': 'Video',
        'fa-vr-cardboard': 'Glasses',
        'fa-phone-alt': 'Phone',
        'fa-clock': 'Clock',
        'fa-award': 'Award',
        'fa-bolt': 'Zap'
    };
    let lucideName = null;
    for (const k in NEON_MAP) {
        if (iconClass.includes(k)) {
            lucideName = NEON_MAP[k];
            break;
        }
    }
    if (lucideName && window.lucide && window.lucide.icons && window.lucide.icons[lucideName]) {
        try {
            const node = window.lucide.createElement(window.lucide.icons[lucideName]);
            node.setAttribute('stroke', strokeColor);
            node.setAttribute('stroke-width', '2.2');
            node.setAttribute('width', '48');
            node.setAttribute('height', '48');
            return node.outerHTML;
        } catch(e) {}
    }
    return null;
}
window.getNeonIconSvg = getNeonIconSvg;

function addNeonToCanvas(n) {
    const workArea = document.getElementById('workArea') || document.getElementById('canvas-container') || document.querySelector('.main-preview');
    if (!workArea) { alert('Canvas alanı bulunamadı!'); return; }
    if (window.CalloutQuickTools && typeof window.CalloutQuickTools.recordUsage === 'function') {
        window.CalloutQuickTools.recordUsage('neon', n);
    }

    const cContainer = document.getElementById('canvas-container');
    const cW = (cContainer && parseFloat(cContainer.style.width)) || (typeof uploadedImgW !== 'undefined' && uploadedImgW > 0 ? uploadedImgW : 1920);
    const cH = (cContainer && parseFloat(cContainer.style.height)) || (typeof uploadedImgH !== 'undefined' && uploadedImgH > 0 ? uploadedImgH : 1080);
    const formatRatio = Math.max(0.38, Math.min(3.0, cW / 1920));

    const iconColor = '#93c5fd';
    const textColor = '#ffffff';
    const bgColor = '#0d1b2e';
    const bgOpacity = 0; // Default transparent
    const iconSize = Math.round(76 * formatRatio);
    const textSize = Math.round(16 * formatRatio);
    const glowPct = 45;
    const radius = Math.round(14 * formatRatio);
    const padding = Math.round(12 * formatRatio);
    const boxSize = Math.round(180 * formatRatio); // Uniform box size for all icons
    
    const isEnMode = Boolean(window.ES_I18N && window.ES_I18N.isEn());
    const lines = n.text.split('\n').map(ln => (isEnMode && typeof window.t === 'function') ? window.t(ln) : ln);

    const existingNeons = document.querySelectorAll('.co-neon-block').length;
    const staggerOffset = (existingNeons % 6) * 16;
    const posX = Math.max(20, Math.round((cW - boxSize) / 2) + (existingNeons > 0 ? staggerOffset : 0));
    const posY = Math.max(20, Math.round((cH - boxSize) / 2) + (existingNeons > 0 ? staggerOffset : 0));

    const el = document.createElement('div');
    el.className = 'callout-item co-neon-block';
    el.dataset.coIcon = n.icon;
    el.dataset.coIconColor = iconColor;
    el.dataset.coTextColor = textColor;
    el.dataset.coBgColor = bgColor;
    el.dataset.coBgOpacity = bgOpacity;
    el.dataset.coIconSize = iconSize;
    el.dataset.coTextSize = textSize;
    el.dataset.coGlow = glowPct;
    el.dataset.coRadius = radius;
    el.dataset.coPadding = padding;
    el.dataset.coBoxSize = boxSize;
    el.dataset.coLabel = lines.join('\n');
    el.dataset.defaultWidth = boxSize;
    el.dataset.defaultHeight = boxSize;
    el.dataset.aspectRatio = '1.0000';

    el.style.cssText = `
        position: absolute;
        left: ${posX}px;
        top: ${posY}px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        gap: ${Math.round(12 * formatRatio)}px;
        cursor: move;
        z-index: 500;
        user-select: none;
        padding: ${padding}px;
        border-radius: ${radius}px;
        background: transparent;
        border: none;
        width: ${boxSize}px;
        height: ${boxSize}px;
    `;

    // Parlaklık değerine göre dengeli neon drop-shadow
    const glowPx1 = Math.max(2, Math.round(glowPct * 0.06)); // Örn: 3-5px
    const glowPx2 = Math.max(4, Math.round(glowPct * 0.12)); // Örn: 6-10px

    el.innerHTML = `
        <div class="co-icon-wrap" style="display:flex; align-items:center; justify-content:center;">
            <i class="${n.icon}" style="font-size:${iconSize}px; color:${iconColor};
                filter: drop-shadow(0 0 ${glowPx1}px ${iconColor}) drop-shadow(0 0 ${glowPx2}px ${iconColor});"></i>
        </div>
        <div class="co-label" style="text-align:center; font-size:${textSize}px; font-weight:800;
            color:${textColor}; letter-spacing:1.5px; line-height:1.4; text-transform:uppercase;
            font-family:'Montserrat',sans-serif;
            text-shadow: 0 2px 4px rgba(0,0,0,0.8);">${lines.join('<br>')}</div>
    `;

    function isLocked() {
        return el.dataset.locked === 'true' || (typeof drawMode !== 'undefined' && drawMode !== null && drawMode !== 'off');
    }

    // KONTROLLER
    const controls = document.createElement('div');
    controls.className = 'callout-controls cbtn-del';
    controls.title = 'Sil';
    controls.style.cssText = 'position:absolute; bottom:-8px; left:-8px; cursor:pointer; z-index:100; display:none;';
    controls.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>';
    
    const resizer = document.createElement('div');
    resizer.className = 'callout-resizer';
    resizer.title = 'Boyutlandır';
    resizer.style.cssText = 'position:absolute; bottom:-8px; right:-8px; cursor:nwse-resize; z-index:10; display:none;';
    resizer.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M21 15v6h-6M3 9V3h6M21 21l-7-7M3 3l7 7"></path></svg>';
    
    const selectBorder = document.createElement('div');
    selectBorder.className = 'callout-select-border';
    selectBorder.style.cssText = `
        position: absolute;
        top: 0; left: 0; right: 0; bottom: 0;
        border: 2px dashed #3b82f6;
        pointer-events: none;
        display: none;
    `;

    const rotator = document.createElement('div');
    rotator.className = 'callout-rotator';
    rotator.style.cssText = 'position:absolute; top:-28px; left:50%; transform:translateX(-50%); cursor:grab; display:none; z-index:100;';
    rotator.title = 'Döndür';
    rotator.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.22-10.27l-5.3 5.3"></path></svg>';

    const lockBtn = document.createElement('div');
    lockBtn.className = 'callout-lock-btn';
    lockBtn.style.cssText = 'position:absolute; top:-8px; right:-8px; cursor:pointer; display:flex; z-index:100;';
    lockBtn.title = 'Kilitle';
    const lockSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>';
    const unlockSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>';
    lockBtn.innerHTML = (el.dataset.locked === 'true') ? lockSvg : unlockSvg;

    let lastLockToggle = 0;
    const lockAction = function(e) {
        e.stopPropagation();
        e.preventDefault();
        if (Date.now() - lastLockToggle < 300) return;
        lastLockToggle = Date.now();
        if (!el.dataset.layerUid) {
            el.dataset.layerUid = 'layer_' + Math.random().toString(36).substr(2, 9);
        }
        if (typeof window.layerToggleLock === 'function') {
            window.layerToggleLock(el.dataset.layerUid);
        }
        const isNowLocked = (el.dataset.locked === 'true');
        lockBtn.innerHTML = isNowLocked ? lockSvg : unlockSvg;
        lockBtn.title = isNowLocked ? 'Kilidi Aç' : 'Kilitle';
        lockBtn.classList.toggle('is-locked', isNowLocked);
    };
    const stopLockDown = function(e) { e.stopPropagation(); e.preventDefault(); };
    lockBtn.addEventListener('mousedown', stopLockDown);
    lockBtn.addEventListener('touchstart', stopLockDown, {passive: false});
    lockBtn.addEventListener('click', lockAction);
    lockBtn.addEventListener('touchend', lockAction);

    const handleWidth = document.createElement('div');
    handleWidth.className = 'callout-handle-width';
    handleWidth.title = 'Genişlik';
    handleWidth.style.cssText = 'position:absolute; right:-8px; top:50%; transform:translateY(-50%); cursor:ew-resize; z-index:100; display:none;';
    handleWidth.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M21 12H3M7 8l-4 4 4 4M17 8l4 4-4 4"></path></svg>';

    const handleLength = document.createElement('div');
    handleLength.className = 'callout-handle-length';
    handleLength.title = 'Uzunluk';
    handleLength.style.cssText = 'position:absolute; bottom:-8px; left:50%; transform:translateX(-50%); cursor:ns-resize; z-index:100; display:none;';
    handleLength.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"></path></svg>';

    el.appendChild(selectBorder);
    el.appendChild(controls);
    el.appendChild(resizer);
    el.appendChild(rotator);
    el.appendChild(lockBtn);
    el.appendChild(handleWidth);
    el.appendChild(handleLength);
    
    el.dataset.scale = 1;
    el.dataset.rotation = 0;
    
    function applyScale(scale){
        el.dataset.scale = scale;
        const rot = el.dataset.rotation || 0;
        el.style.transform = `rotate(${rot}deg) scale(${scale})`;
        controls.style.transform = '';
        resizer.style.transform = '';
        lockBtn.style.transform = '';
        rotator.style.transform = 'translateX(-50%)';
        if (handleWidth) handleWidth.style.transform = 'translateY(-50%)';
        if (handleLength) handleLength.style.transform = 'translateX(-50%)';
    }
    
    controls.onclick = (e) => {
        e.stopPropagation();
        if (typeof deleteSelectedCallout === 'function') {
            deleteSelectedCallout();
        } else {
            el.remove();
            if(window.selectedCalloutEl === el) closeCalloutPanel();
        }
    };

    // BOYUTLANDIRMA (Resizer)
    let isResizing = false, rsx = 0, rsy = 0, startScale = 1;
    function rsDown(e){
        e.stopPropagation();
        e.preventDefault();
        isResizing = true;
        rsx = e.touches ? e.touches[0].clientX : e.clientX;
        rsy = e.touches ? e.touches[0].clientY : e.clientY;
        startScale = parseFloat(el.dataset.scale) || 1;
        document.addEventListener('mousemove', rsMove);
        document.addEventListener('touchmove', rsMove, {passive: false});
        document.addEventListener('mouseup', rsUp);
        document.addEventListener('touchend', rsUp);
    }
    resizer.addEventListener('mousedown', rsDown);
    resizer.addEventListener('touchstart', rsDown, {passive: false});

    function rsMove(e){
        if(!isResizing) return;
        if(e.cancelable) e.preventDefault();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
        const dx = (cx - rsx) / sf;
        const dy = (cy - rsy) / sf;
        const delta = (dx + dy) / 2;
        const newScale = Math.max(0.3, Math.min(4, startScale + (delta / 200)));
        applyScale(newScale);
    }

    function rsUp(){ 
        isResizing = false; 
        document.removeEventListener('mousemove', rsMove);
        document.removeEventListener('touchmove', rsMove);
        document.removeEventListener('mouseup', rsUp);
        document.removeEventListener('touchend', rsUp);
    }
    
    // DÖNDÜRME (Rotator)
    let isRotating = false;
    function rotDown(e){
        e.stopPropagation();
        e.preventDefault();
        isRotating = true;
        rotator.style.cursor = 'grabbing';
        document.addEventListener('mousemove', rotMove);
        document.addEventListener('touchmove', rotMove, {passive: false});
        document.addEventListener('mouseup', rotUp);
        document.addEventListener('touchend', rotUp);
    }
    rotator.addEventListener('mousedown', rotDown);
    rotator.addEventListener('touchstart', rotDown, {passive: false});
    
    function rotMove(e){
        if(!isRotating) return;
        if(e.cancelable) e.preventDefault();
        const rect = el.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        const dx = cx - centerX;
        const dy = cy - centerY;
        let angle = Math.atan2(dy, dx) * (180 / Math.PI);
        angle += 90; 
        el.dataset.rotation = angle;
        const scale = parseFloat(el.dataset.scale) || 1;
        el.style.transform = `rotate(${angle}deg) scale(${scale})`;
    }
    
    function rotUp(){ 
        if(isRotating) {
            isRotating = false;
            rotator.style.cursor = 'grab';
        }
        document.removeEventListener('mousemove', rotMove);
        document.removeEventListener('touchmove', rotMove);
        document.removeEventListener('mouseup', rotUp);
        document.removeEventListener('touchend', rotUp);
    }

    // GENİŞLİK TUTAMACI (Neon genişlik ayarı)
    let isWidthDragging = false, wsx = 0, wsy = 0, startW = 0, startRotW = 0;
    function widthDown(e) {
        if (isLocked()) return;
        e.stopPropagation();
        e.preventDefault();
        isWidthDragging = true;
        wsx = e.touches ? e.touches[0].clientX : e.clientX;
        wsy = e.touches ? e.touches[0].clientY : e.clientY;
        startW = el.offsetWidth || parseFloat(el.style.width) || 150;
        startRotW = parseFloat(el.dataset.rotation) || 0;
        document.addEventListener('mousemove', widthMove);
        document.addEventListener('touchmove', widthMove, {passive: false});
        document.addEventListener('mouseup', widthUp);
        document.addEventListener('touchend', widthUp);
    }
    function widthMove(e) {
        if (!isWidthDragging) return;
        if (e.cancelable) e.preventDefault();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
        const curScale = parseFloat(el.dataset.scale) || 1;
        const dx = (cx - wsx) / (sf * curScale);
        const dy = (cy - wsy) / (sf * curScale);
        const rad = (startRotW * Math.PI) / 180;
        const localDx = dx * Math.cos(rad) + dy * Math.sin(rad);
        const newW = Math.max(50, Math.round(startW + localDx));
        el.style.width = newW + 'px';
        el.dataset.customW = newW;
        
        const coW = document.getElementById('coWidth');
        const coWV = document.getElementById('coWidthVal');
        if (coW) coW.value = newW;
        if (coWV) coWV.textContent = newW + 'px';
    }
    function widthUp() {
        if (isWidthDragging) {
            isWidthDragging = false;
            if (typeof window.recordHistory === 'function') window.recordHistory('Genişlik Ayarlandı');
            if (typeof updateDrawHistory === 'function') updateDrawHistory();
        }
        document.removeEventListener('mousemove', widthMove);
        document.removeEventListener('touchmove', widthMove);
        document.removeEventListener('mouseup', widthUp);
        document.removeEventListener('touchend', widthUp);
    }
    handleWidth.addEventListener('mousedown', widthDown);
    handleWidth.addEventListener('touchstart', widthDown, {passive: false});

    // UZUNLUK TUTAMACI (Neon uzunluk/yükseklik ayarı)
    let isLengthDragging = false, lsx = 0, lsy = 0, startH = 0, startRotH = 0;
    function lengthDown(e) {
        if (isLocked()) return;
        e.stopPropagation();
        e.preventDefault();
        isLengthDragging = true;
        lsx = e.touches ? e.touches[0].clientX : e.clientX;
        lsy = e.touches ? e.touches[0].clientY : e.clientY;
        startH = el.offsetHeight || parseFloat(el.style.height) || 150;
        startRotH = parseFloat(el.dataset.rotation) || 0;
        document.addEventListener('mousemove', lengthMove);
        document.addEventListener('touchmove', lengthMove, {passive: false});
        document.addEventListener('mouseup', lengthUp);
        document.addEventListener('touchend', lengthUp);
    }
    function lengthMove(e) {
        if (!isLengthDragging) return;
        if (e.cancelable) e.preventDefault();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : ((typeof scaleFactor !== 'undefined' ? scaleFactor : 1) * (window.pinchScale || 1));
        const curScale = parseFloat(el.dataset.scale) || 1;
        const dx = (cx - lsx) / (sf * curScale);
        const dy = (cy - lsy) / (sf * curScale);
        const rad = (startRotH * Math.PI) / 180;
        const localDy = -dx * Math.sin(rad) + dy * Math.cos(rad);
        const newH = Math.max(50, Math.round(startH + localDy));
        el.style.height = newH + 'px';
        el.dataset.customH = newH;
        
        const coH = document.getElementById('coHeight');
        const coHV = document.getElementById('coHeightVal');
        if (coH) coH.value = newH;
        if (coHV) coHV.textContent = newH + 'px';
    }
    function lengthUp() {
        if (isLengthDragging) {
            isLengthDragging = false;
            if (typeof window.recordHistory === 'function') window.recordHistory('Uzunluk Ayarlandı');
            if (typeof updateDrawHistory === 'function') updateDrawHistory();
        }
        document.removeEventListener('mousemove', lengthMove);
        document.removeEventListener('touchmove', lengthMove);
        document.removeEventListener('mouseup', lengthUp);
        document.removeEventListener('touchend', lengthUp);
    }
    handleLength.addEventListener('mousedown', lengthDown);
    handleLength.addEventListener('touchstart', lengthDown, {passive: false});

    function selectNeon(e) {
        if (isLocked()) return;
        if (!e.target.closest('.callout-controls') && !e.target.closest('.callout-resizer') && !e.target.closest('.callout-rotator') && !e.target.closest('.callout-lock-btn') && !e.target.closest('.callout-handle-width') && !e.target.closest('.callout-handle-length') && !e.target.closest('.dco-tip-handle')) {
            if (typeof selectElement === 'function') selectElement(el);
            else selectCalloutEl(el, true);
        }
    }
    el.addEventListener('mousedown', selectNeon);
    el.addEventListener('touchstart', selectNeon, {passive: true});

    function handleNeonOutside(e) {
        if (!el.isConnected) {
            document.removeEventListener('mousedown', handleNeonOutside);
            document.removeEventListener('touchstart', handleNeonOutside);
            return;
        }
        if (e.target.closest('#tab-callout')) return;
        if (!el.contains(e.target)) {
            controls.style.display = 'none';
            resizer.style.display = 'none';
            rotator.style.display = 'none';
            selectBorder.style.display = 'none';
            handleWidth.style.display = 'none';
            handleLength.style.display = 'none';
            el.style.outline = 'none';
            lockBtn.style.display = 'flex';
        }
    }
    document.addEventListener('mousedown', handleNeonOutside);
    document.addEventListener('touchstart', handleNeonOutside, {passive: true});

    // allIcons'a kaydet
    if (typeof allIcons !== 'undefined') allIcons.push(el);

    if (typeof makeDraggable === 'function') makeDraggable(el);
    if (typeof enableInlineEdit === 'function') enableInlineEdit(el);
    workArea.appendChild(el);
    if (typeof window.recordHistory === 'function') window.recordHistory('Neon Callout eklendi');
    if (typeof window.renderLayers === 'function') window.renderLayers();

    if (typeof selectElement === 'function') {
        selectElement(el);
    } else if (typeof selectCalloutEl === 'function') {
        selectCalloutEl(el, true);
    }
    const cp = document.getElementById('calloutSettingsPanel');
    if (cp) {
        cp.style.display = 'block';
        cp.open = true;
        const b = document.getElementById('calloutSettingsBody');
        if (b) b.style.display = 'block';
    }
}

function selectCalloutEl(el, isUserClick = false) {
  try {
    if (el && (el.classList?.contains('custom-graphic-badge') || el.closest?.('.custom-graphic-badge'))) {
        return; // Özel grafik rozetler hazır şablon motorundan muaftır
    }
    if (!el) {
        // Eğer seçili olan eleman bir özel rozet ise hazır rozet seçimi yapma
        const curSel = (typeof selectedEl !== 'undefined' ? selectedEl : null) || window.selectedEl;
        if (curSel && (curSel.classList?.contains('custom-graphic-badge') || curSel.closest?.('.custom-graphic-badge'))) {
            return;
        }
        el = (typeof selectedCalloutEl !== 'undefined' ? selectedCalloutEl : null) ||
             (typeof selectedEl !== 'undefined' ? selectedEl : null) ||
             document.querySelector('.callout-wrap.el-selected, .callout-item.el-selected, .svg-callout.el-selected, .co-neon-block.el-selected');
    }
    if (!el || el.classList?.contains('custom-graphic-badge') || el.closest?.('.custom-graphic-badge')) {
        return;
    }

    if (typeof selectedCalloutEl !== 'undefined' && selectedCalloutEl && selectedCalloutEl !== el && selectedCalloutEl.style) {
        selectedCalloutEl.style.outline = 'none';
    }
    
    // Switch to callout tab if requested or user click
    const tab = document.getElementById('tab-callout');
    if (tab && !tab.classList.contains('show') && isUserClick) {
        if (!(typeof window.isMobileDevice === 'function' && window.isMobileDevice())) {
            if (typeof switchTab === 'function') switchTab('callout');
        }
    }
    
    // Özel rozet panelini ve seçimini gizle
    const cbgPanel = document.getElementById('customBadgeSettingsPanel');
    if (cbgPanel) cbgPanel.style.display = 'none';
    if (window.CustomBadges) {
        window.CustomBadges.selectedBadgeEl = null;
        document.querySelectorAll('.custom-graphic-badge').forEach(b => b.classList.remove('el-selected'));
    }

    document.querySelectorAll('.co-neon-block').forEach(e => {
        if (!window.selectedElements || !window.selectedElements.includes(e)) {
            e.style.outline = 'none';
            // Hide neon controls
            const ctrls = e.querySelector('.callout-controls');
            if (ctrls) {
                ctrls.style.display = 'none';
                e.querySelector('.callout-resizer').style.display = 'none';
                e.querySelector('.callout-rotator').style.display = 'none';
            }
        }
    });
    if (el.style) el.style.outline = '1px dashed rgba(255,255,255,0.4)';
    selectedCalloutEl = el;
    window.selectedCalloutEl = el;
    window.selectedEl = el;
    const coDetails = document.getElementById('calloutSettingsPanel') || document.querySelector('#tab-callout details');
    if (coDetails) {
        coDetails.style.display = 'block';
        coDetails.open = true;
        const b = document.getElementById('calloutSettingsBody');
        if (b) b.style.display = 'block';
    }
    
    // Show controls for neon block
    if (el.classList.contains('co-neon-block')) {
        const ctrls = el.querySelector('.callout-controls');
        const res = el.querySelector('.callout-resizer');
        const rot = el.querySelector('.callout-rotator');
        const lk = el.querySelector('.callout-lock-btn');
        const brd = el.querySelector('.callout-select-border');
        if (ctrls) ctrls.style.display = 'flex';
        if (res) res.style.display = 'flex';
        if (rot) rot.style.display = 'flex';
        if (lk) lk.style.display = 'flex';
        if (brd) brd.style.display = 'block';
    }

    const wrapEl = el.closest('.callout-wrap') || el;
    wrapEl.classList.add('el-selected');
    const isWrapLocked = wrapEl.dataset.locked === 'true' || el.dataset.locked === 'true';
    const ctrlsWrap = wrapEl.querySelector('.callout-controls');
    const resWrap = wrapEl.querySelector('.callout-resizer');
    const rotWrap = wrapEl.querySelector('.callout-rotator');
    const lkWrap = wrapEl.querySelector('.callout-lock-btn');
    const brdWrap = wrapEl.querySelector('.callout-select-border');
    if (ctrlsWrap && !isWrapLocked) ctrlsWrap.style.display = 'flex';
    if (resWrap && !isWrapLocked) resWrap.style.display = 'flex';
    if (rotWrap && !isWrapLocked) rotWrap.style.display = 'flex';
    if (lkWrap) lkWrap.style.display = 'flex';
    if (brdWrap && !isWrapLocked) brdWrap.style.display = 'block';
    const hw = wrapEl.querySelector('.callout-handle-width');
    const hl = wrapEl.querySelector('.callout-handle-length');
    const tipH = wrapEl.querySelector('.dco-tip-handle');
    if (hw && !isWrapLocked) hw.style.display = 'flex';
    if (hl && !isWrapLocked) hl.style.display = 'flex';
    if (tipH && !isWrapLocked && wrapEl.dataset.dcoLeaderStyle !== 'none') tipH.style.display = 'flex';

    if (typeof window.syncNeonTextUI === 'function') {
        window.syncNeonTextUI(wrapEl);
    }
    if (typeof window.syncCalloutNeonUI === 'function') {
        window.syncCalloutNeonUI(wrapEl);
    }

    const panel = document.getElementById('calloutSettingsPanel');
    if (!panel) return;

    panel.style.display = 'block';
    panel.open = true;
    const body = document.getElementById('calloutSettingsBody') || panel.querySelector('div');
    if (body) body.style.display = 'block';

    // Remove warning div if exists
    const wDiv = document.getElementById('svgCalloutWarning');
    if (wDiv) wDiv.remove();

    const isNeon = el.classList.contains('co-neon-block');
    const d = el.dataset;
    const ic = document.getElementById('coIconColor');
    const tc = document.getElementById('coTextColor');
    const bc = document.getElementById('coBgColor');
    
    // Genişlik ve Uzunluk (Width & Height) slider değerlerini yükle
    const wrap = el.closest('.callout-wrap') || el;
    const curW = Math.round(parseFloat(wrap.style.width) || wrap.offsetWidth || 150);
    const curH = Math.round(parseFloat(wrap.style.height) || wrap.offsetHeight || 150);
    const coWSlider = document.getElementById('coWidth');
    const coWVal = document.getElementById('coWidthVal');
    const coHSlider = document.getElementById('coHeight');
    const coHVal = document.getElementById('coHeightVal');

    if (coWSlider) {
        coWSlider.value = curW;
        if (coWVal) coWVal.textContent = curW + 'px';
        const wCont = document.getElementById('coWidthContainer') || coWSlider.closest('.slider-group');
        if (wCont) wCont.style.display = 'flex';
    }
    if (coHSlider) {
        coHSlider.value = curH;
        if (coHVal) coHVal.textContent = curH + 'px';
        const hCont = document.getElementById('coHeightContainer') || coHSlider.closest('.slider-group');
        if (hCont) hCont.style.display = 'flex';
    }
    
    const isDynamicCard = wrap.classList.contains('dynamic-callout-wrap');
    const hasMovablePointer = isDynamicCard || wrap.classList.contains('dco-upgraded-wrap');
    const ptrGrp = document.getElementById('dcoPointerSettingsGroup');
    if (ptrGrp) {
        ptrGrp.style.display = hasMovablePointer ? 'block' : 'none';
        if (hasMovablePointer) {
            const lsSel = document.getElementById('coLeaderStyle');
            const tsSel = document.getElementById('coTipStyle');
            if (lsSel) lsSel.value = wrap.dataset.dcoLeaderStyle || 'elbow';
            if (tsSel) tsSel.value = wrap.dataset.dcoTipStyle || 'ring';
        }
    }

    if (isDynamicCard) {
        if (ic) ic.value = wrap.dataset.dcoAccentColor || '#38bdf8';
        if (tc) tc.value = wrap.dataset.dcoTextColor || '#ffffff';
        if (bc) bc.value = wrap.dataset.dcoBgColor || '#0f172a';

        const bop = document.getElementById('coBgOpacity');
        const is = document.getElementById('coIconSize');
        const ts = document.getElementById('coTextSize');
        const rd = document.getElementById('coRadius');
        const pd = document.getElementById('coPadding');
        const lt = document.getElementById('coLabelText');

        if (bop) { const c = bop.closest('.slider-group'); if (c) c.style.display = 'flex'; bop.value = wrap.dataset.dcoBgOpacity ?? 90; const v = document.getElementById('coBgOpacityVal'); if (v) v.textContent = bop.value + '%'; }
        if (is) { const c = is.closest('.slider-group'); if (c) c.style.display = 'none'; }
        if (ts) { const c = ts.closest('.slider-group'); if (c) c.style.display = 'flex'; ts.value = wrap.dataset.dcoFontSize || 15; const v = document.getElementById('coTextSizeVal'); if (v) v.textContent = ts.value + 'px'; }
        if (rd) { const c = rd.closest('.slider-group'); if (c) c.style.display = 'flex'; rd.value = wrap.dataset.dcoRadius ?? 8; const v = document.getElementById('coRadiusVal'); if (v) v.textContent = rd.value + 'px'; }
        if (pd) { const c = pd.closest('.slider-group'); if (c) c.style.display = 'flex'; pd.value = wrap.dataset.dcoPadding ?? 12; const v = document.getElementById('coPaddingVal'); if (v) v.textContent = pd.value + 'px'; }
        if (lt) {
            const c = lt.closest('.input-group') || lt.parentElement;
            if (c) c.style.display = 'block';
            lt.value = [wrap.dataset.dcoBadge, wrap.dataset.dcoTitle, wrap.dataset.dcoSubtitle].filter(Boolean).join('\n');
        }
    } else if (isNeon) {
        if (ic) ic.value = d.coIconColor || '#93c5fd';
        if (tc) tc.value = d.coTextColor || '#ffffff';
        if (bc) bc.value = d.coBgColor || '#0d1b2e';
        
        const bop = document.getElementById('coBgOpacity');
        const is = document.getElementById('coIconSize');
        const ts = document.getElementById('coTextSize');
        const rd = document.getElementById('coRadius');
        const pd = document.getElementById('coPadding');
        const lt = document.getElementById('coLabelText');

        if (bop) { const c = bop.closest('.slider-group'); if (c) c.style.display = 'flex'; bop.value = d.coBgOpacity || 0; document.getElementById('coBgOpacityVal').textContent = bop.value + '%'; }
        if (is) { const c = is.closest('.slider-group'); if (c) c.style.display = 'flex'; is.value = d.coIconSize || 64; document.getElementById('coIconSizeVal').textContent = is.value + 'px'; }
        if (ts) { const c = ts.closest('.slider-group'); if (c) c.style.display = 'flex'; ts.value = d.coTextSize || 14; document.getElementById('coTextSizeVal').textContent = ts.value + 'px'; }
        if (rd) { const c = rd.closest('.slider-group'); if (c) c.style.display = 'flex'; rd.value = d.coRadius || 12; document.getElementById('coRadiusVal').textContent = rd.value + 'px'; }
        if (pd) { const c = pd.closest('.slider-group'); if (c) c.style.display = 'flex'; pd.value = d.coPadding || 10; document.getElementById('coPaddingVal').textContent = pd.value + 'px'; }
        if (lt) { const c = lt.closest('.input-group') || lt.parentElement; if (c) c.style.display = 'block'; lt.value = d.coLabel || ''; }
    } else {
        // SVG callout: Yalnızca SVG'ye özel olmayan alt sliderları gizle, metin boyutlandırma ve renk/metin kontrolleri açık kalır
        const bop = document.getElementById('coBgOpacity');
        const is = document.getElementById('coIconSize');
        const ts = document.getElementById('coTextSize');
        const tsVal = document.getElementById('coTextSizeVal');
        const rd = document.getElementById('coRadius');
        const pd = document.getElementById('coPadding');
        const lt = document.getElementById('coLabelText');
        
        if (bop) { const c = bop.closest('.slider-group'); if (c) c.style.display = 'none'; }
        if (is) { const c = is.closest('.slider-group'); if (c) c.style.display = 'none'; }
        if (rd) { const c = rd.closest('.slider-group'); if (c) c.style.display = 'none'; }
        if (pd) { const c = pd.closest('.slider-group'); if (c) c.style.display = 'none'; }
        
        // SVG renklerini, metin içeriğini ve metin boyutunu oku
        const svg = el.querySelector('svg:not(.dco-leader-svg)');
        if (svg) {
            const { nodes: textNodes, origBaseFs } = _ensureSvgTextOriginalMetrics(svg);
            if (ts) {
                const c = ts.closest('.slider-group');
                if (textNodes.length > 0) {
                    if (c) c.style.display = 'flex';
                    const curScale = parseFloat(svg.dataset.coTextScale) || 1;
                    const displayFs = Math.max(6, Math.min(96, Math.round(origBaseFs * curScale)));
                    ts.value = displayFs;
                    if (tsVal) tsVal.textContent = displayFs + 'px';
                } else {
                    if (c) c.style.display = 'none';
                }
            }
            if (lt) {
                const c = lt.closest('.input-group') || lt.parentElement;
                if (c) c.style.display = textNodes.length > 0 ? 'block' : 'none';
                lt.value = textNodes.map(t => (t.textContent || '').trim()).join('\n');
            }
            let loadedTcHex = '';
            if (tc && textNodes.length > 0) {
                const fill = textNodes[0].getAttribute('fill') || textNodes[0].style.fill;
                const hex = _toSvgHexColor(fill);
                if (hex) {
                    tc.value = hex;
                    loadedTcHex = hex;
                }
            }
            // BG color (first rect/circle/polygon/path with non-none/non-url fill)
            const shapeEls = Array.from(svg.querySelectorAll('rect, circle, polygon, path')).filter(n => !n.closest('defs'));
            shapeEls.forEach(n => {
                if (n.dataset.origSvgFill === undefined) {
                    const f = n.getAttribute('fill') || (n.style && n.style.fill) || '';
                    n.dataset.origSvgFill = _toSvgHexColor(f) || f;
                }
            });
            const bgEl = shapeEls.find(n => {
                const f = n.getAttribute('fill') || n.style.fill;
                return f && f !== 'none' && !f.includes('url(#');
            });
            let loadedBcHex = '';
            if (bgEl && bc) {
                const hex = _toSvgHexColor(bgEl.getAttribute('fill') || bgEl.style.fill);
                if (hex) {
                    bc.value = hex;
                    loadedBcHex = hex;
                }
            }
            // Border/line color (first element with non-none/non-url stroke)
            const borderEl = Array.from(svg.querySelectorAll('[stroke]')).find(n => {
                const s = n.getAttribute('stroke') || n.style.stroke;
                return s && s !== 'none' && !s.includes('url(#');
            });
            let loadedIcHex = '';
            if (borderEl && ic) {
                const hex = _toSvgHexColor(borderEl.getAttribute('stroke') || borderEl.style.stroke);
                if (hex) {
                    ic.value = hex;
                    loadedIcHex = hex;
                }
            }
            if (wrap) {
                wrap.dataset.loadedTextColor = loadedTcHex;
                wrap.dataset.loadedBgColor = loadedBcHex;
                wrap.dataset.loadedIconColor = loadedIcHex;
                wrap.dataset.loadedTextSize = ts ? String(ts.value || '') : '';
                wrap.dataset.loadedLabelText = lt ? String(lt.value || '') : '';
            }
        } else {
            if (ts) { const c = ts.closest('.slider-group'); if (c) c.style.display = 'none'; }
            if (lt) {
                const c = lt.closest('.input-group') || lt.parentElement;
                if (c) c.style.display = 'none';
            }
        }
    }
    if (window.CalloutLineStyles && typeof window.CalloutLineStyles.syncPanel === 'function') {
        window.CalloutLineStyles.syncPanel(wrap || el);
    }
  } catch(err) {
    console.error("SELECT CALLOUT ERROR:", err);
  }
}

function closeCalloutPanel() {
    selectedCalloutEl = null;
    document.querySelectorAll('.co-neon-block').forEach(e => {
        if (!window.selectedElements || !window.selectedElements.includes(e)) {
            e.style.outline = 'none';
            // Hide neon controls
            const ctrls = e.querySelector('.callout-controls');
            if (ctrls) {
                ctrls.style.display = 'none';
                e.querySelector('.callout-resizer').style.display = 'none';
                e.querySelector('.callout-rotator').style.display = 'none';
            }
        }
    });
    const panel = document.getElementById('calloutSettingsPanel');
    if (panel) panel.style.display = 'none';
}

function renderCalloutFromDataset(el) {
    const iconColor = el.dataset.coIconColor || '#93c5fd';
    const textColor = el.dataset.coTextColor || '#ffffff';
    const bgColor = el.dataset.coBgColor || '#0d1b2e';
    const bgOpacity = (parseInt(el.dataset.coBgOpacity || 0) / 100).toFixed(2);
    const iconSize = parseInt(el.dataset.coIconSize || 64);
    const textSize = parseInt(el.dataset.coTextSize || 14);
    const glowPct = parseInt(el.dataset.coGlow || 80);
    const radius = parseInt(el.dataset.coRadius || 12);
    const padding = parseInt(el.dataset.coPadding || 10);
    const boxSize = parseInt(el.dataset.coBoxSize || 140);
    const labelRaw = el.dataset.coLabel || '';

    // Stil güncelle
    el.style.padding = padding + 'px';
    el.style.borderRadius = radius + 'px';
    el.style.width = boxSize + 'px';
    el.style.height = boxSize + 'px';
    el.style.justifyContent = 'center';
    el.style.alignItems = 'center';
    el.style.textAlign = 'center';

    // Hex → rgb for rgba
    const hex2rgb = h => {
        const r = parseInt(h.slice(1,3),16);
        const g = parseInt(h.slice(3,5),16);
        const b = parseInt(h.slice(5,7),16);
        return `${r},${g},${b}`;
    };
    el.style.background = `rgba(${hex2rgb(bgColor)},${bgOpacity})`;

    // Parlaklık
    const glowPx1 = Math.max(2, Math.round(glowPct * 0.06));
    const glowPx2 = Math.max(4, Math.round(glowPct * 0.12));

    // İkon güncelle
    const iconEl = el.querySelector('i');
    if (iconEl) {
        iconEl.style.fontSize = iconSize + 'px';
        iconEl.style.color = iconColor;
        iconEl.style.textShadow = 'none';
        iconEl.style.filter = (glowPct > 0) ? `drop-shadow(0 0 ${glowPx1}px ${iconColor}) drop-shadow(0 0 ${glowPx2}px ${iconColor})` : 'none';
    }

    // Metin güncelle
    const labelEl = el.querySelector('.co-label');
    if (labelEl) {
        labelEl.style.fontSize = textSize + 'px';
        labelEl.style.color = textColor;
        let lineStyles = [];
        try {
            if (el.dataset.coLineStylesJson) lineStyles = JSON.parse(el.dataset.coLineStylesJson) || [];
        } catch (e) {}
        const rawLines = (labelRaw || '').split('\n');
        if (lineStyles.length > 0 && rawLines.length >= 1) {
            labelEl.innerHTML = rawLines.map((ln, idx) => {
                const st = lineStyles[idx] || {};
                const fsCss = st.size ? `font-size:${st.size}px;` : '';
                const fwCss = st.weight ? `font-weight:${st.weight};` : '';
                const colCss = st.color ? `color:${st.color};` : '';
                const lTx = parseFloat(st.tx) || 0;
                const lTy = parseFloat(st.ty) || 0;
                const tfCss = (lTx || lTy) ? `transform:translate(${lTx}px,${lTy}px);` : '';
                const safeLn = ln.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                return `<span class="co-line-span" style="display:block;${fsCss}${fwCss}${colCss}${tfCss}">${safeLn}</span>`;
            }).join('');
        } else if (labelRaw !== undefined) {
            labelEl.innerHTML = labelRaw.replace(/\n/g, '<br>');
        }
    }
}

function _getTargetCallouts() {
    const isCallout = (e) => e && e.classList && (
        e.classList.contains('callout-wrap') ||
        e.classList.contains('callout-item') ||
        e.classList.contains('svg-callout') ||
        e.classList.contains('co-neon-block')
    );
    const fallback = (typeof selectedCalloutEl !== 'undefined' && selectedCalloutEl) ? selectedCalloutEl : (window.selectedEl || null);
    if (typeof window.getMultiSelectTargets === 'function') {
        const list = window.getMultiSelectTargets(isCallout, isCallout(fallback) ? fallback : null);
        if (list.length) return list;
    }
    return fallback ? [fallback] : [];
}

function applyCalloutSettings(triggerProp) {
    const targets = _getTargetCallouts();
    if (!targets.length) return;

    const iconColor = document.getElementById('coIconColor')?.value || '#93c5fd';
    const textColor = document.getElementById('coTextColor')?.value || '#ffffff';
    const bgColor = document.getElementById('coBgColor')?.value || '#0d1b2e';
    const coW = parseInt(document.getElementById('coWidth')?.value);
    const coH = parseInt(document.getElementById('coHeight')?.value);
    const labelRaw = document.getElementById('coLabelText')?.value;

    targets.forEach(el => {
        const wrap = el.closest('.callout-wrap') || (el.classList.contains('callout-wrap') ? el : null);
        const neonBlock = el.classList.contains('co-neon-block') ? el : (el.querySelector ? el.querySelector('.co-neon-block') : null);

        // Genişlik ve Uzunluk Güncellemesi
        if (!isNaN(coW) && coW > 0 && !isNaN(coH) && coH > 0) {
            if (wrap) {
                const oldW = wrap.offsetWidth || parseFloat(wrap.style.width) || coW;
                const oldH = wrap.offsetHeight || parseFloat(wrap.style.height) || coH;
                wrap.style.width = coW + 'px';
                wrap.style.height = coH + 'px';
                wrap.dataset.customW = coW;
                wrap.dataset.customH = coH;
                if ((wrap.classList.contains('dynamic-callout-wrap') || wrap.classList.contains('dco-upgraded-wrap')) &&
                    window.DynamicCallout && typeof window.DynamicCallout.scaleTipForResize === 'function' &&
                    (Math.abs(coW - oldW) >= 1 || Math.abs(coH - oldH) >= 1)) {
                    window.DynamicCallout.scaleTipForResize(wrap, oldW, oldH, coW, coH, 'both');
                }
                const innerItem = wrap.querySelector('.callout-item');
                if (innerItem) {
                    innerItem.style.width = '100%';
                    innerItem.style.height = '100%';
                }
                const svg = wrap.querySelector('svg:not(.dco-leader-svg)');
                if (svg && wrap.dataset.isArrow === 'true') {
                    svg.setAttribute('preserveAspectRatio', 'none');
                }
            } else if (el.classList.contains('co-neon-block')) {
                el.style.width = coW + 'px';
                el.style.height = coH + 'px';
                el.dataset.customW = coW;
                el.dataset.customH = coH;
            }
        }

        const dynWrap = (el.classList.contains('dynamic-callout-wrap') ? el : (el.closest ? el.closest('.dynamic-callout-wrap') : null));
        if (dynWrap && window.DynamicCallout) {
            const bgOpacity = parseInt(document.getElementById('coBgOpacity')?.value ?? 90);
            const textSize = parseInt(document.getElementById('coTextSize')?.value || 15);
            const radius = parseInt(document.getElementById('coRadius')?.value ?? 8);
            const padding = parseInt(document.getElementById('coPadding')?.value ?? 12);
            const leaderStyle = document.getElementById('coLeaderStyle')?.value || dynWrap.dataset.dcoLeaderStyle || 'elbow';
            const tipStyle = document.getElementById('coTipStyle')?.value || dynWrap.dataset.dcoTipStyle || 'ring';

            dynWrap.dataset.dcoAccentColor = iconColor;
            dynWrap.dataset.dcoBorderColor = iconColor;
            dynWrap.dataset.dcoTextColor = textColor;
            dynWrap.dataset.dcoBgColor = bgColor;
            dynWrap.dataset.dcoBgOpacity = String(bgOpacity);
            dynWrap.dataset.dcoFontSize = String(textSize);
            dynWrap.dataset.dcoRadius = String(radius);
            dynWrap.dataset.dcoPadding = String(padding);
            dynWrap.dataset.dcoLeaderStyle = leaderStyle;
            dynWrap.dataset.dcoTipStyle = tipStyle;

            if ((targets.length === 1 || el === selectedCalloutEl) && labelRaw !== undefined && labelRaw !== null) {
                const lines = String(labelRaw).split('\n').map(l => l.trim()).filter(Boolean);
                if (lines.length >= 3) {
                    dynWrap.dataset.dcoBadge = lines[0];
                    dynWrap.dataset.dcoTitle = lines[1];
                    dynWrap.dataset.dcoSubtitle = lines.slice(2).join(' ');
                } else if (lines.length === 2) {
                    dynWrap.dataset.dcoTitle = lines[0];
                    dynWrap.dataset.dcoSubtitle = lines[1];
                } else if (lines.length === 1) {
                    dynWrap.dataset.dcoTitle = lines[0];
                    dynWrap.dataset.dcoSubtitle = '';
                } else {
                    dynWrap.dataset.dcoTitle = '';
                    dynWrap.dataset.dcoSubtitle = '';
                }
            }

            const tipH = dynWrap.querySelector(':scope > .dco-tip-handle');
            if (tipH) tipH.style.display = leaderStyle === 'none' ? 'none' : 'flex';
            window.DynamicCallout.applyCardVisuals(dynWrap);
        } else if (neonBlock) {
            const bgOpacity = parseInt(document.getElementById('coBgOpacity')?.value || 0);
            const iconSize = parseInt(document.getElementById('coIconSize')?.value || 64);
            const textSize = parseInt(document.getElementById('coTextSize')?.value || 14);
            const glowPct = parseInt(document.getElementById('coGlow')?.value || 80);
            const radius = parseInt(document.getElementById('coRadius')?.value || 12);
            const padding = parseInt(document.getElementById('coPadding')?.value || 10);

            neonBlock.dataset.coIconColor = iconColor;
            neonBlock.dataset.coTextColor = textColor;
            neonBlock.dataset.coBgColor = bgColor;
            neonBlock.dataset.coBgOpacity = bgOpacity;
            neonBlock.dataset.coIconSize = iconSize;
            neonBlock.dataset.coTextSize = textSize;
            neonBlock.dataset.coGlow = glowPct;
            neonBlock.dataset.coRadius = radius;
            neonBlock.dataset.coPadding = padding;
            if (targets.length === 1 || el === selectedCalloutEl) {
                neonBlock.dataset.coLabel = labelRaw || '';
            }

            renderCalloutFromDataset(neonBlock);
        } else {
            const svg = el.querySelector('svg:not(.dco-leader-svg)');
            if (wrap && wrap.classList.contains('dco-upgraded-wrap') && window.DynamicCallout) {
                const leaderStyle = document.getElementById('coLeaderStyle')?.value || wrap.dataset.dcoLeaderStyle || 'elbow';
                const tipStyle = document.getElementById('coTipStyle')?.value || wrap.dataset.dcoTipStyle || 'ring';
                wrap.dataset.dcoLeaderStyle = leaderStyle;
                wrap.dataset.dcoTipStyle = tipStyle;
                wrap.dataset.dcoAccentColor = iconColor;
                const tipH = wrap.querySelector(':scope > .dco-tip-handle');
                if (tipH) tipH.style.display = leaderStyle === 'none' ? 'none' : 'flex';
                window.DynamicCallout.renderLeader(wrap);
            }
            if (svg) {
                const hostWrap = wrap || el;
                const textNodes = getEditableSvgTextNodes(svg);
                const loadedLabelText = hostWrap && hostWrap.dataset ? hostWrap.dataset.loadedLabelText : undefined;
                const shouldApplyText = (triggerProp === 'text') || (triggerProp === undefined && loadedLabelText !== undefined && String(labelRaw ?? '') !== loadedLabelText);

                // Çoklu seçimde ve metin dışı kontrollerde her rozetin mevcut yazısını koru
                if (shouldApplyText && targets.length === 1 && labelRaw !== undefined && labelRaw !== null && textNodes.length > 0) {
                    const trimmed = String(labelRaw).trim();
                    if (trimmed === '') {
                        textNodes.forEach(tn => { tn.textContent = ''; });
                    } else if (!String(labelRaw).includes('\n') && textNodes.length > 1) {
                        let primaryIdx = textNodes.length - 1;
                        let maxFs = -1;
                        textNodes.forEach((tn, idx) => {
                            const fs = parseFloat(tn.dataset.origFs || tn.getAttribute('font-size')) || 0;
                            if (fs >= maxFs) {
                                maxFs = fs;
                                primaryIdx = idx;
                            }
                        });
                        textNodes.forEach((tn, idx) => {
                            tn.textContent = (idx === primaryIdx) ? trimmed : '';
                        });
                    } else {
                        const rawLines = String(labelRaw).split('\n').map(l => l.trim());
                        textNodes.forEach((tn, idx) => {
                            tn.textContent = idx < rawLines.length ? rawLines[idx] : '';
                        });
                    }
                    if (hostWrap && hostWrap.dataset) hostWrap.dataset.loadedLabelText = String(labelRaw);
                }

                // Bağımsız SVG metin boyutlandırma (yalnızca Metin Boyutu değiştiğinde veya açıkça tetiklendiğinde uygula)
                const tsEl = document.getElementById('coTextSize');
                const tsGroup = tsEl ? tsEl.closest('.slider-group') : null;
                const globalTextWrap = document.getElementById('coGlobalTextControls');
                const tsVisible = !!(tsEl && (!tsGroup || tsGroup.style.display !== 'none') && (!globalTextWrap || globalTextWrap.style.display !== 'none'));
                const loadedTextSize = hostWrap && hostWrap.dataset ? hostWrap.dataset.loadedTextSize : undefined;
                const shouldApplyTextSize = (triggerProp === 'textSize') || (triggerProp === undefined && tsVisible && loadedTextSize !== undefined && tsEl && String(tsEl.value) !== String(loadedTextSize));
                if (shouldApplyTextSize && textNodes.length > 0) {
                    const targetTextSize = parseFloat(tsEl.value);
                    if (!isNaN(targetTextSize) && targetTextSize > 0) {
                        _applySvgTextScale(svg, targetTextSize, triggerProp === 'textSize');
                        if (hostWrap && hostWrap.dataset) hostWrap.dataset.loadedTextSize = String(tsEl.value);
                    }
                }

                // Renkleri yalnızca kullanıcı ilgili renk seçiciyi değiştirdiğinde uygula — çok renkli rozetlerin metin/dolgu kontrastını koru
                const loadedTextColor = hostWrap && hostWrap.dataset ? hostWrap.dataset.loadedTextColor : undefined;
                const loadedBgColor = hostWrap && hostWrap.dataset ? hostWrap.dataset.loadedBgColor : undefined;
                const loadedIconColor = hostWrap && hostWrap.dataset ? hostWrap.dataset.loadedIconColor : undefined;

                const shouldApplyTextColor = (triggerProp === 'textColor') || (triggerProp === undefined && loadedTextColor && textColor !== loadedTextColor);
                if (shouldApplyTextColor) {
                    textNodes.forEach(t => {
                        if (triggerProp === 'textColor' && t.dataset && t.dataset.lineCustomFill) {
                            delete t.dataset.lineCustomFill;
                        } else if (t.dataset && t.dataset.lineCustomFill) {
                            return;
                        }
                        if (t.getAttribute('fill') && t.getAttribute('fill') !== 'none') t.setAttribute('fill', textColor);
                    });
                    if (hostWrap && hostWrap.dataset) hostWrap.dataset.loadedTextColor = textColor;
                }

                const shouldApplyBgColor = (triggerProp === 'bgColor') || (triggerProp === undefined && loadedBgColor && bgColor !== loadedBgColor);
                if (shouldApplyBgColor) {
                    const bgCandidates = Array.from(svg.querySelectorAll('rect, circle, polygon, path')).filter(n => !n.closest('defs'));
                    const matchTargetFill = loadedBgColor ? loadedBgColor.toLowerCase() : '';
                    const matchingShapes = matchTargetFill
                        ? bgCandidates.filter(bg => {
                            const origF = (bg.dataset.origSvgFill || '').toLowerCase();
                            const curF = (_toSvgHexColor(bg.getAttribute('fill')) || bg.getAttribute('fill') || '').toLowerCase();
                            return (origF && origF === matchTargetFill) || (curF && curF === matchTargetFill);
                        })
                        : [];
                    const shapesToRecolor = matchingShapes.length > 0
                        ? matchingShapes
                        : bgCandidates.filter(bg => {
                            const fill = bg.getAttribute('fill');
                            return fill && fill !== 'none' && !fill.includes('url(#');
                        }).slice(0, 1);

                    shapesToRecolor.forEach(bg => {
                        const fill = bg.getAttribute('fill');
                        if (fill && fill !== 'none' && !fill.includes('url(#')) {
                            bg.setAttribute('fill', bgColor);
                            bg.dataset.origSvgFill = bgColor;
                        }
                    });
                    if (hostWrap && hostWrap.dataset) hostWrap.dataset.loadedBgColor = bgColor;
                }

                const shouldApplyIconColor = (triggerProp === 'iconColor') || (triggerProp === undefined && loadedIconColor && iconColor !== loadedIconColor);
                if (shouldApplyIconColor) {
                    svg.querySelectorAll('[stroke]').forEach(s => {
                        const stroke = s.getAttribute('stroke');
                        if (stroke && stroke !== 'none' && !stroke.includes('url(#')) s.setAttribute('stroke', iconColor);
                    });
                    if (hostWrap && hostWrap.dataset) hostWrap.dataset.loadedIconColor = iconColor;
                }

                // Rozette neon aktifse metin veya renk değişiminde neonu canlı tazele
                const wrapForNeon = el.closest('.callout-wrap') || el;
                if (wrapForNeon && (wrapForNeon.dataset.neonActive === 'true' || wrapForNeon.classList.contains('neon-badge-active'))) {
                    const glowCol = wrapForNeon.dataset.neonGlowColor || (document.getElementById('coNeonGlowColor') ? document.getElementById('coNeonGlowColor').value : '#00f0ff');
                    const glowSize = (wrapForNeon.dataset.neonTextGlow !== undefined && wrapForNeon.dataset.neonTextGlow !== null) ? parseInt(wrapForNeon.dataset.neonTextGlow) : 35;
                    const intensity = wrapForNeon.dataset.neonIntensity ? parseFloat(wrapForNeon.dataset.neonIntensity) : 3.0;
                    if (typeof window.applyNeonToBadge === 'function') {
                        window.applyNeonToBadge(wrapForNeon, glowSize, intensity, glowCol, textColor);
                    }
                }
            }
        }
    });
    if (window.CalloutLineStyles && typeof window.CalloutLineStyles.syncPanel === 'function' && targets[0]) {
        window.CalloutLineStyles.syncPanel(targets[0]);
    }
    if (typeof requestAutoSave === 'function') requestAutoSave();
}

function resetCalloutSetting(type) {
    if (type === 'width') {
        const wSlider = document.getElementById('coWidth');
        const wVal = document.getElementById('coWidthVal');
        const wrap = selectedCalloutEl ? (selectedCalloutEl.closest('.callout-wrap') || selectedCalloutEl) : null;
        const defW = wrap && wrap.dataset.origW ? parseInt(wrap.dataset.origW) : 150;
        if (wSlider) {
            wSlider.value = defW;
            if (wVal) wVal.textContent = defW + 'px';
        }
        applyCalloutSettings();
        return;
    }
    if (type === 'height') {
        const hSlider = document.getElementById('coHeight');
        const hVal = document.getElementById('coHeightVal');
        const wrap = selectedCalloutEl ? (selectedCalloutEl.closest('.callout-wrap') || selectedCalloutEl) : null;
        const defH = wrap && wrap.dataset.origH ? parseInt(wrap.dataset.origH) : 150;
        if (hSlider) {
            hSlider.value = defH;
            if (hVal) hVal.textContent = defH + 'px';
        }
        applyCalloutSettings();
        return;
    }
    if (type === 'textSize' && selectedCalloutEl) {
        const wrap = selectedCalloutEl.closest ? (selectedCalloutEl.closest('.callout-wrap') || selectedCalloutEl) : selectedCalloutEl;
        const svg = wrap && wrap.querySelector ? wrap.querySelector('svg:not(.dco-leader-svg)') : null;
        if (svg && !wrap.classList.contains('co-neon-block') && !wrap.classList.contains('dynamic-callout-wrap')) {
            const { origBaseFs } = _ensureSvgTextOriginalMetrics(svg);
            const defFs = Math.max(6, Math.min(96, Math.round(origBaseFs)));
            const tsSlider = document.getElementById('coTextSize');
            const tsVal = document.getElementById('coTextSizeVal');
            if (tsSlider) tsSlider.value = defFs;
            if (tsVal) tsVal.textContent = defFs + 'px';
            applyCalloutSettings('textSize');
            if (typeof window.recordHistory === 'function') window.recordHistory('Rozet ayarı sıfırlandı: textSize');
            return;
        }
    }

    const defaults = {
        'iconColor': '#93c5fd',
        'textColor': '#ffffff',
        'bgColor': '#0d1b2e',
        'bgOpacity': 0,
        'iconSize': 64,
        'textSize': 14,
        'glow': 45,
        'radius': 12,
        'padding': 10,
        'neonBoxGlow': 35,
        'neonGlowSize': 35,
        'neonIntensity': 3.0
    };
    
    if (defaults[type] !== undefined) {
        const idMap = {
            'iconColor': 'coIconColor', 'textColor': 'coTextColor', 'bgColor': 'coBgColor',
            'bgOpacity': 'coBgOpacity', 'iconSize': 'coIconSize', 'textSize': 'coTextSize',
            'glow': 'coGlow', 'radius': 'coRadius', 'padding': 'coPadding',
            'neonBoxGlow': 'coNeonBoxGlow', 'neonGlowSize': 'coNeonGlowSize', 'neonIntensity': 'coNeonIntensity'
        };
        const el = document.getElementById(idMap[type]);
        if (el) {
            el.value = defaults[type];
            // Update display values if it's a slider
            const valEl = document.getElementById(idMap[type] + 'Val');
            if (valEl) {
                let unit = '';
                if (['iconSize', 'textSize', 'radius', 'padding', 'neonBoxGlow', 'neonGlowSize'].includes(type)) unit = 'px';
                if (['bgOpacity', 'glow'].includes(type)) unit = '%';
                valEl.textContent = defaults[type] + unit;
            }
            if (type === 'neonBoxGlow' || type === 'neonGlowSize' || type === 'neonIntensity') {
                if (typeof window.applyCalloutNeonSettings === 'function') {
                    window.applyCalloutNeonSettings();
                }
            } else if (selectedCalloutEl) {
                applyCalloutSettings();
                if (typeof window.recordHistory === 'function') window.recordHistory('Rozet ayarı sıfırlandı: ' + type);
            }
        }
    }
}
window.resetCalloutSetting = resetCalloutSetting;

function deleteSelectedCallout() {
    const targets = _getTargetCallouts();
    if (!targets.length) return;

    targets.forEach(t => {
        const idx = typeof allIcons !== 'undefined' ? allIcons.indexOf(t) : -1;
        if (idx > -1) allIcons.splice(idx, 1);

        const wrap = t.closest ? t.closest('.callout-wrap') : null;
        const elToRemove = wrap || t;
        if (typeof allIcons !== 'undefined') {
            const wIdx = allIcons.indexOf(elToRemove);
            if (wIdx > -1) allIcons.splice(wIdx, 1);
        }

        // Ghost clickleri absürbe etmek için DOM'dan silinmeyi kısa bir süre geciktiriyoruz.
        elToRemove.style.opacity = '0';
        elToRemove.style.pointerEvents = 'none';
        setTimeout(() => elToRemove.remove(), 150);
    });

    if (window.selectedElements) window.selectedElements = [];
    selectedCalloutEl = null;
    closeCalloutPanel();
    if (typeof window.updateMultiSelectUI === 'function') window.updateMultiSelectUI();
    if (typeof window.recordHistory === 'function') window.recordHistory('Callout silindi');
    if (typeof window.renderLayers === 'function') window.renderLayers();
}


function resetCalloutToDefault() {
    const targets = _getTargetCallouts();
    if (!targets.length) return;

    const primary = targets[0];
    const hasNeon = targets.some(t => t.classList.contains('co-neon-block') || (t.querySelector && t.querySelector('.co-neon-block')));
    if (hasNeon) {
        if (document.getElementById('coIconColor')) document.getElementById('coIconColor').value = '#93c5fd';
        if (document.getElementById('coTextColor')) document.getElementById('coTextColor').value = '#ffffff';
        if (document.getElementById('coBgColor')) document.getElementById('coBgColor').value = '#0d1b2e';
        if (document.getElementById('coBgOpacity')) document.getElementById('coBgOpacity').value = '0';
        if (document.getElementById('coIconSize')) document.getElementById('coIconSize').value = '64';
        if (document.getElementById('coTextSize')) document.getElementById('coTextSize').value = '14';
        if (document.getElementById('coGlow')) document.getElementById('coGlow').value = '45';
        if (document.getElementById('coRadius')) document.getElementById('coRadius').value = '12';
        if (document.getElementById('coPadding')) document.getElementById('coPadding').value = '10';
        applyCalloutSettings();
    }

    targets.forEach(t => {
        if (t.classList.contains('co-neon-block')) {
            delete t.dataset.coLineStylesJson;
            return;
        }
        ['dcoBadgeSize', 'dcoBadgeWeight', 'dcoBadgeColor', 'dcoBadgeTx', 'dcoBadgeTy', 'dcoTitleSize', 'dcoTitleWeight', 'dcoTitleColor', 'dcoTitleTx', 'dcoTitleTy', 'dcoSubSize', 'dcoSubWeight', 'dcoSubColor', 'dcoSubTx', 'dcoSubTy'].forEach(k => {
            if (t.dataset && t.dataset[k] !== undefined) delete t.dataset[k];
        });
        const svgHost = t.dataset.originalSvg ? t : (t.querySelector ? t.querySelector('[data-original-svg]') : null);
        if (svgHost && svgHost.dataset.originalSvg) {
            const rawSvg = decodeURIComponent(svgHost.dataset.originalSvg);
            svgHost.innerHTML = (window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') ? window.DOMPurify.sanitize(rawSvg) : rawSvg;
        }
    });

    const primarySvgHost = primary.dataset.originalSvg ? primary : (primary.querySelector ? primary.querySelector('[data-original-svg]') : primary);
    if (primarySvgHost && !primary.classList.contains('co-neon-block')) {
        const tc = document.getElementById('coTextColor');
        const bc = document.getElementById('coBgColor');
        const ic = document.getElementById('coIconColor');
        const svg = primarySvgHost.querySelector('svg:not(.dco-leader-svg)');
        if (svg) {
            const textEl = svg.querySelector('text, tspan');
            if (textEl && tc) {
                const fill = textEl.getAttribute('fill') || textEl.style.fill;
                if (fill && fill.startsWith('#')) tc.value = fill.substring(0,7);
            }
            const bgEl = svg.querySelector('rect, circle, polygon, path');
            if (bgEl && bc) {
                const fill = bgEl.getAttribute('fill') || bgEl.style.fill;
                if (fill && fill.startsWith('#')) bc.value = fill.substring(0,7);
            }
            const borderEl = svg.querySelector('[stroke]');
            if (borderEl && ic) {
                const stroke = borderEl.getAttribute('stroke') || borderEl.style.stroke;
                if (stroke && stroke.startsWith('#')) ic.value = stroke.substring(0,7);
            }
        }
    }
}
window.resetCalloutToDefault = resetCalloutToDefault;

// Slider ve ayar kontrollerine çift tıklama ile varsayılana sıfırlama dinleyicilerini bağla
function initCalloutSliderResetListeners() {
    const mapping = [
        { id: 'coWidth', type: 'width' },
        { id: 'coHeight', type: 'height' },
        { id: 'coIconColor', type: 'iconColor' },
        { id: 'coTextColor', type: 'textColor' },
        { id: 'coBgColor', type: 'bgColor' },
        { id: 'coBgOpacity', type: 'bgOpacity' },
        { id: 'coIconSize', type: 'iconSize' },
        { id: 'coTextSize', type: 'textSize' },
        { id: 'coGlow', type: 'glow' },
        { id: 'coRadius', type: 'radius' },
        { id: 'coPadding', type: 'padding' },
        { id: 'coNeonBoxGlow', type: 'neonBoxGlow' },
        { id: 'coNeonGlowSize', type: 'neonGlowSize' },
        { id: 'coNeonIntensity', type: 'neonIntensity' }
    ];

    mapping.forEach(m => {
        const inputEl = document.getElementById(m.id);
        if (inputEl) {
            inputEl.title = 'Varsayılana dönmek için çift tıklayın';
            inputEl.addEventListener('dblclick', function(e) {
                e.stopPropagation();
                resetCalloutSetting(m.type);
            });
            const parentGroup = inputEl.closest('.slider-group, .color-row');
            if (parentGroup) {
                parentGroup.title = 'Varsayılana dönmek için çift tıklayın';
                parentGroup.addEventListener('dblclick', function(e) {
                    if (e.target.tagName !== 'INPUT') {
                        resetCalloutSetting(m.type);
                    }
                });
            }
        }
    });
}

// ==================== ROZET NEON ENTEGRASYONU ====================
window.toggleCalloutNeon = function() {
    const targets = _getTargetCallouts();
    if (!targets.length) return;

    const getWrap = (el) => (typeof getBadgeWrapper === 'function' ? getBadgeWrapper(el) : null) || (el.closest && el.closest('.callout-wrap')) || el;
    const primaryWrap = getWrap(targets[0]);

    const isCurrentlyNeon = primaryWrap.dataset.neonActive === 'true' || (primaryWrap.dataset.neonTextGlow && parseInt(primaryWrap.dataset.neonTextGlow) > 0) || (primaryWrap.dataset.neonBoxGlow && parseInt(primaryWrap.dataset.neonBoxGlow) > 0) || primaryWrap.classList.contains('neon-badge-active');
    const newNeonState = !isCurrentlyNeon;

    const glowCol = document.getElementById('coNeonGlowColor')?.value || '#00f0ff';
    const boxGlow = parseInt(document.getElementById('coNeonBoxGlow')?.value || 35);
    const glowSize = parseInt(document.getElementById('coNeonGlowSize')?.value || 35);
    const intensity = parseFloat(document.getElementById('coNeonIntensity')?.value || 3.0);
    const coreCol = document.getElementById('coTextColor')?.value || '#ffffff';

    targets.forEach(el => {
        const wrap = getWrap(el);
        wrap.dataset.neonActive = newNeonState ? 'true' : 'false';
        if (newNeonState) {
            if (typeof window.applyNeonToBadge === 'function') {
                window.applyNeonToBadge(wrap, glowSize, intensity, glowCol, coreCol, 'fully-lit', boxGlow);
            }
        } else {
            if (typeof window.applyNeonToBadge === 'function') {
                window.applyNeonToBadge(wrap, 0, 0, '#000000', null, 'off', 0);
            }
        }
    });

    if (typeof window.syncCalloutNeonUI === 'function') {
        window.syncCalloutNeonUI(primaryWrap);
    }
    if (typeof window.syncNeonTextUI === 'function') {
        window.syncNeonTextUI(primaryWrap);
    }
    if (typeof requestAutoSave === 'function') requestAutoSave();
};

let _calloutNeonRaf = null;
window.applyCalloutNeonSettings = function() {
    const targets = _getTargetCallouts();
    if (!targets.length) return;

    const getWrap = (el) => (typeof getBadgeWrapper === 'function' ? getBadgeWrapper(el) : null) || (el.closest && el.closest('.callout-wrap')) || el;

    const glowCol = document.getElementById('coNeonGlowColor')?.value || '#00f0ff';
    const boxGlow = parseInt(document.getElementById('coNeonBoxGlow')?.value || 0);
    const glowSize = parseInt(document.getElementById('coNeonGlowSize')?.value || 0);
    const intensity = parseFloat(document.getElementById('coNeonIntensity')?.value || 3.0);
    const coreCol = document.getElementById('coTextColor')?.value || '#ffffff';

    const wraps = targets.map(el => {
        const wrap = getWrap(el);
        wrap.dataset.neonActive = (glowSize > 0 || boxGlow > 0) ? 'true' : 'false';
        wrap.dataset.neonGlowColor = glowCol;
        wrap.dataset.neonBoxGlow = boxGlow;
        wrap.dataset.neonGlowSize = glowSize;
        wrap.dataset.neonTextGlow = glowSize;
        wrap.dataset.neonIntensity = intensity;
        return wrap;
    });

    if (_calloutNeonRaf) cancelAnimationFrame(_calloutNeonRaf);
    _calloutNeonRaf = requestAnimationFrame(() => {
        if (typeof window.applyNeonToBadge === 'function') {
            wraps.forEach(wrap => {
                window.applyNeonToBadge(wrap, glowSize, intensity, glowCol, coreCol, 'fully-lit', boxGlow);
            });
        }
        _calloutNeonRaf = null;
    });

    // Yazı & Font sekmesindeki neon kontrollerini senkronize et
    const mainGlowSlider = document.getElementById('neonTextGlowSize');
    const mainIntensitySlider = document.getElementById('neonTextIntensity');
    const mainGlowColor = document.getElementById('neonTextGlowColor');
    if (mainGlowSlider) { mainGlowSlider.value = glowSize; const v = document.getElementById('neonTextGlowSizeVal'); if (v) v.textContent = glowSize; }
    if (mainIntensitySlider) { mainIntensitySlider.value = intensity; const v = document.getElementById('neonTextIntensityVal'); if (v) v.textContent = intensity; }
    if (mainGlowColor) { mainGlowColor.value = glowCol; }

    if (typeof requestAutoSave === 'function') requestAutoSave();
};

window.syncCalloutNeonUI = function(wrap) {
    if (!wrap) return;
    const isNeon = wrap.dataset.neonActive === 'true' || (parseInt(wrap.dataset.neonTextGlow || wrap.dataset.neonGlowSize || 0) > 0) || (parseInt(wrap.dataset.neonBoxGlow || 0) > 0) || wrap.classList.contains('neon-badge-active') || wrap.classList.contains('co-neon-block');
    const btn = document.getElementById('btnToggleCalloutNeon');
    const btnText = document.getElementById('btnToggleCalloutNeonText');
    const controls = document.getElementById('calloutNeonControls');

    if (btn) {
        if (isNeon) {
            btn.classList.add('active');
            if (btnText) btnText.textContent = 'Neon Kapat';
        } else {
            btn.classList.remove('active');
            if (btnText) btnText.textContent = 'Neon Aç';
        }
    }
    if (controls) {
        controls.style.display = isNeon ? 'flex' : 'none';
    }

    if (isNeon) {
        const glowCol = wrap.dataset.neonGlowColor || wrap.dataset.glowColor || '#00f0ff';
        const boxGlow = (wrap.dataset.neonBoxGlow !== undefined && wrap.dataset.neonBoxGlow !== null) ? parseInt(wrap.dataset.neonBoxGlow) : 35;
        const glowSize = (wrap.dataset.neonTextGlow !== undefined && wrap.dataset.neonTextGlow !== null) ? parseInt(wrap.dataset.neonTextGlow) : (wrap.dataset.neonGlowSize ? parseInt(wrap.dataset.neonGlowSize) : 35);
        const intensity = wrap.dataset.neonIntensity ? parseFloat(wrap.dataset.neonIntensity) : 3.0;

        const gc = document.getElementById('coNeonGlowColor');
        const gb = document.getElementById('coNeonBoxGlow');
        const gbv = document.getElementById('coNeonBoxGlowVal');
        const gs = document.getElementById('coNeonGlowSize');
        const gsv = document.getElementById('coNeonGlowSizeVal');
        const gi = document.getElementById('coNeonIntensity');
        const giv = document.getElementById('coNeonIntensityVal');

        if (gc) gc.value = glowCol;
        if (gb) { gb.value = boxGlow; if (gbv) gbv.textContent = boxGlow + 'px'; }
        if (gs) { gs.value = glowSize; if (gsv) gsv.textContent = glowSize + 'px'; }
        if (gi) { gi.value = intensity; if (giv) giv.textContent = intensity.toFixed(1); }
    }
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initCalloutSliderResetListeners();
        if (typeof renderCalloutPanel === 'function') renderCalloutPanel();
    });
} else {
    initCalloutSliderResetListeners();
    if (typeof renderCalloutPanel === 'function') renderCalloutPanel();
}

// Dil değiştiğinde 641 SVG + 54 Mixkit + 27 Neon rozet galerisini anında yenile
(function bindCalloutLangRefresh() {
    if (window._calloutLangRefreshBound) return;
    window._calloutLangRefreshBound = true;
    const refresh = () => {
        try {
            if (typeof renderCalloutPanel === 'function') renderCalloutPanel();
            if (typeof renderNeonCallouts === 'function') renderNeonCallouts();
        } catch (_) {}
    };
    if (window.AppBus && typeof window.AppBus.on === 'function') {
        window.AppBus.on('lang:changed', refresh);
    }
    window.addEventListener('es:langchange', refresh);
})();

