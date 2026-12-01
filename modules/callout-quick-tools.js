/**
 * ============================================
 * ROZET HIZLI ARAÇLARI (VERİDEN DOLDUR & SON KULLANILANLAR)
 * modules/callout-quick-tools.js
 * ============================================
 */
(function (window) {
    'use strict';

    const USAGE_STORAGE_KEY = 'es_callout_usage_v1';
    const MAX_RECENT_ITEMS = 12;

    function loadUsageList() {
        try {
            const raw = localStorage.getItem(USAGE_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }

    function saveUsageList(list) {
        try {
            localStorage.setItem(USAGE_STORAGE_KEY, JSON.stringify((list || []).slice(0, 30)));
        } catch (e) {}
    }

    function findCalloutDefinition(entry) {
        if (!entry) return null;
        if (entry.kind === 'dynamic' && Array.isArray(window.MIXKIT_CALLOUT_TEMPLATES)) {
            const found = window.MIXKIT_CALLOUT_TEMPLATES.find(t => t.id === entry.id || t.name === entry.name);
            return found ? { kind: 'dynamic', item: found } : null;
        }
        if (entry.kind === 'neon' && typeof NEON_CALLOUTS !== 'undefined' && Array.isArray(NEON_CALLOUTS)) {
            const found = NEON_CALLOUTS.find(n => n.text === entry.id || n.text === entry.name);
            return found ? { kind: 'neon', item: found } : null;
        }

        const libs = [];
        if (typeof CALLOUT_LIBRARY !== 'undefined' && CALLOUT_LIBRARY) libs.push(CALLOUT_LIBRARY);
        if (typeof window.PRO_CALLOUT_LIBRARY !== 'undefined' && window.PRO_CALLOUT_LIBRARY) libs.push(window.PRO_CALLOUT_LIBRARY);

        for (const lib of libs) {
            for (const catKey of Object.keys(lib)) {
                const cat = lib[catKey];
                if (!cat || !Array.isArray(cat.items)) continue;
                const found = cat.items.find(it => (entry.id && it.id === entry.id) || (entry.name && it.name === entry.name));
                if (found) {
                    return { kind: 'svg', item: found, category: cat.title || catKey };
                }
            }
        }
        return null;
    }

    function readInputVal(id) {
        const el = document.getElementById(id);
        return el && typeof el.value === 'string' ? el.value.trim() : '';
    }

    function collectListingFacts() {
        const price = readInputVal('priceInput');
        const m2 = readInputVal('f_m2') || readInputVal('f_brut') || readInputVal('f_net') ||
            readInputVal('f_arsa') || readInputVal('f_alan') || readInputVal('c_araziSize') || readInputVal('c_size');
        const ada = readInputVal('f_ada');
        const parsel = readInputVal('f_parsel');
        const adaParselRaw = readInputVal('c_adaParsel');
        const adaParsel = (ada && parsel)
            ? `ADA ${ada} / PARSEL ${parsel}`
            : (ada ? `ADA ${ada}` : (parsel ? `PARSEL ${parsel}` : adaParselRaw));
        const imar = readInputVal('f_imar') || readInputVal('c_imar');
        const taks = readInputVal('f_taks') || readInputVal('c_taks');
        const kaks = readInputVal('f_emsal') || readInputVal('f_kaks') || readInputVal('c_kaks');
        const gabari = readInputVal('f_gabari') || readInputVal('c_gabari');
        const oda = readInputVal('f_oda') || readInputVal('c_rooms');
        const kat = readInputVal('f_kat') || readInputVal('c_floor');
        const konum = readInputVal('f_konum') || readInputVal('f_lokasyon');
        const cephe = readInputVal('f_cephe') || readInputVal('c_cephe');
        const tapu = readInputVal('c_tapu');
        const statusEl = document.getElementById('statusInput');
        let status = statusEl && statusEl.value ? statusEl.value.trim() : '';
        if (!status && typeof currentMode !== 'undefined' && typeof propertyForms !== 'undefined' && propertyForms[currentMode]) {
            status = propertyForms[currentMode].badge || '';
        }

        const imarDetailParts = [];
        if (taks) imarDetailParts.push(`TAKS ${taks}`);
        if (kaks) imarDetailParts.push(`KAKS ${kaks}`);
        if (gabari) imarDetailParts.push(gabari);
        const imarSummary = imarDetailParts.length ? imarDetailParts.join(' • ') : imar;

        return {
            price, m2, adaParsel, imar, taks, kaks, gabari, imarSummary,
            oda, kat, konum, cephe, tapu, status
        };
    }

    function pickBestFactForLine(lineText, facts, usedKeys) {
        const low = String(lineText || '').toLocaleLowerCase('tr-TR');
        const tryUse = (key, value) => {
            if (!value) return null;
            usedKeys.add(key);
            return value;
        };

        if (/₺|\btl\b|fiyat|\bm\b/.test(low) && /\d/.test(low) && facts.price && !usedKeys.has('price')) {
            return tryUse('price', facts.price);
        }
        if (/ada|parsel|pafta/.test(low) && facts.adaParsel && !usedKeys.has('adaParsel')) {
            return tryUse('adaParsel', facts.adaParsel);
        }
        if (/taks|kaks|emsal|hmax|gabari/.test(low)) {
            if (facts.imarSummary && !usedKeys.has('imarSummary')) return tryUse('imarSummary', facts.imarSummary);
            if (facts.imar && !usedKeys.has('imar')) return tryUse('imar', facts.imar);
        }
        if (/imar|konut|ticari|tarla|villa|arsa/.test(low) && facts.imar && !usedKeys.has('imar')) {
            return tryUse('imar', facts.imar);
        }
        if (/m²|m2|alan|dönüm|brüt|net/.test(low) && facts.m2 && !usedKeys.has('m2')) {
            return tryUse('m2', facts.m2);
        }
        if (/\d\+\d|oda|salon/.test(low) && facts.oda && !usedKeys.has('oda')) {
            return tryUse('oda', facts.oda);
        }
        if (/\bkat\b/.test(low) && facts.kat && !usedKeys.has('kat')) {
            return tryUse('kat', facts.kat);
        }
        if (/cephe|yol/.test(low) && facts.cephe && !usedKeys.has('cephe')) {
            return tryUse('cephe', facts.cephe);
        }
        if (/tapu/.test(low) && facts.tapu && !usedKeys.has('tapu')) {
            return tryUse('tapu', facts.tapu);
        }
        if (/konum|mah|aks|merkez|lokasyon/.test(low) && facts.konum && !usedKeys.has('konum')) {
            return tryUse('konum', facts.konum);
        }
        if (/satılık|kiralık|fırsat|acil/.test(low) && facts.status && !usedKeys.has('status')) {
            return tryUse('status', facts.status);
        }

        // Eşleşmeyen kalan satırlar için sıradaki dolu veriyi ver
        const fallbackOrder = [
            ['price', facts.price],
            ['m2', facts.m2],
            ['adaParsel', facts.adaParsel],
            ['imar', facts.imar],
            ['imarSummary', facts.imarSummary],
            ['oda', facts.oda],
            ['konum', facts.konum],
            ['cephe', facts.cephe],
            ['tapu', facts.tapu],
            ['status', facts.status]
        ];
        for (const [k, v] of fallbackOrder) {
            if (v && !usedKeys.has(k)) {
                return tryUse(k, v);
            }
        }
        return null;
    }

    const CalloutQuickTools = {
        recordUsage: function (kind, item) {
            if (!item) return;
            const id = kind === 'neon' ? (item.text || '') : (item.id || item.name || '');
            const name = item.name || item.text || id;
            if (!id) return;

            const list = loadUsageList();
            const existing = list.find(x => x.kind === kind && x.id === id);
            if (existing) {
                existing.count = (existing.count || 1) + 1;
                existing.lastUsed = Date.now();
                existing.name = name;
            } else {
                list.unshift({
                    kind,
                    id,
                    name,
                    count: 1,
                    lastUsed: Date.now(),
                    favorite: false
                });
            }

            list.sort((a, b) => {
                if (Boolean(a.favorite) !== Boolean(b.favorite)) return a.favorite ? -1 : 1;
                return (b.lastUsed || 0) - (a.lastUsed || 0);
            });
            saveUsageList(list);
            this.refreshRecentSection();
        },

        toggleFavorite: function (kind, id, ev) {
            if (ev) {
                ev.stopPropagation();
                ev.preventDefault();
            }
            const list = loadUsageList();
            const entry = list.find(x => x.kind === kind && x.id === id);
            if (!entry) return;
            entry.favorite = !entry.favorite;
            list.sort((a, b) => {
                if (Boolean(a.favorite) !== Boolean(b.favorite)) return a.favorite ? -1 : 1;
                return (b.lastUsed || 0) - (a.lastUsed || 0);
            });
            saveUsageList(list);
            this.refreshRecentSection();
        },

        getSortedEntries: function () {
            const list = loadUsageList();
            const valid = [];
            for (const entry of list) {
                const def = findCalloutDefinition(entry);
                if (def) valid.push({ entry, def });
                if (valid.length >= MAX_RECENT_ITEMS) break;
            }
            return valid;
        },

        createRecentSection: function () {
            const header = document.createElement('div');
            header.className = 'accordion-header';
            header.id = 'recentCalloutsHeader';
            header.dataset.catTitle = 'Son Kullanılanlar';
            header.innerHTML = `<span style="display:flex; align-items:center; gap:7px;"><i class="fa-solid fa-clock-rotate-left" style="color:#0284c7;"></i><span>Son Kullanılanlar</span></span><i class="fa-solid fa-chevron-down arrow" style="font-size:12px;"></i>`;

            const body = document.createElement('div');
            body.className = 'accordion-body callout-svg-grid';
            body.id = 'recentCalloutsBody';
            body.dataset.displayMode = 'grid';
            body.style.display = 'none';

            header.onclick = () => {
                const acc = document.getElementById('calloutAccordion');
                const isOpen = body.style.display === 'grid';
                if (acc) {
                    acc.querySelectorAll('.accordion-body').forEach(b => { b.style.display = 'none'; });
                    acc.querySelectorAll('.accordion-header').forEach(h => h.classList.remove('active'));
                }
                if (!isOpen) {
                    body.style.display = 'grid';
                    header.classList.add('active');
                }
            };

            this.populateRecentBody(header, body);
            return { header, body };
        },

        populateRecentBody: function (header, body) {
            if (!header || !body) return;
            const items = this.getSortedEntries();
            body.innerHTML = '';

            if (items.length === 0) {
                header.style.display = 'none';
                body.style.display = 'none';
                return;
            }
            header.style.display = 'flex';

            items.forEach(({ entry, def }) => {
                const btn = document.createElement('div');
                btn.className = 'callout-svg-btn callout-recent-card';
                const starTitle = entry.favorite ? 'Favorilerden çıkar' : 'Favorilere sabitle';
                const starCls = entry.favorite ? 'fa-solid fa-star is-fav' : 'fa-regular fa-star';

                if (def.kind === 'dynamic') {
                    const tpl = def.item;
                    const previewHtml = (window.DynamicCallout && typeof window.DynamicCallout.renderPreviewCard === 'function')
                        ? window.DynamicCallout.renderPreviewCard(tpl)
                        : `<div style="font-size:10px; font-weight:700;">${tpl.title}</div>`;
                    btn.innerHTML = `
                        <button type="button" class="callout-fav-btn" title="${starTitle}"><i class="${starCls}"></i></button>
                        <div class="callout-svg-preview">${previewHtml}</div>
                        <div class="callout-svg-name">${tpl.name}</div>
                    `;
                    btn.dataset.searchText = ((tpl.name || '') + ' ' + (tpl.title || '') + ' ' + (tpl.subtitle || '')).toLocaleLowerCase('tr-TR');
                    btn.onclick = () => {
                        if (window.DynamicCallout && typeof window.DynamicCallout.createDynamicCallout === 'function') {
                            window.DynamicCallout.createDynamicCallout(tpl);
                        }
                    };
                } else if (def.kind === 'neon') {
                    const n = def.item;
                    const labelText = String(n.text || '').replace(/\n/g, ' ');
                    btn.innerHTML = `
                        <button type="button" class="callout-fav-btn" title="${starTitle}"><i class="${starCls}"></i></button>
                        <div class="callout-svg-preview"><div class="neon-callout-icon-ring"><i class="${n.icon}"></i></div></div>
                        <div class="callout-svg-name">${labelText}</div>
                    `;
                    btn.dataset.searchText = labelText.toLocaleLowerCase('tr-TR');
                    btn.onclick = () => {
                        if (typeof window.addNeonToCanvas === 'function') window.addNeonToCanvas(n);
                    };
                } else {
                    const item = def.item;
                    const svgStr = item.svg || '';
                    const hasLightGlass = /fill-opacity="0\.[0-4]/.test(svgStr) && /<text\b[^>]*fill="#(?:fff|ffffff|e0f2fe|bae6fd)/i.test(svgStr);
                    btn.innerHTML = `
                        <button type="button" class="callout-fav-btn" title="${starTitle}"><i class="${starCls}"></i></button>
                        <div class="callout-svg-preview${hasLightGlass ? ' is-light-glass' : ''}">${svgStr}</div>
                        <div class="callout-svg-name">${item.name}</div>
                    `;
                    const plainSvg = svgStr.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&');
                    btn.dataset.searchText = ((item.name || '') + ' ' + plainSvg).toLocaleLowerCase('tr-TR');
                    btn.onclick = () => {
                        if (typeof window.addSVGCalloutToCanvas === 'function') {
                            window.addSVGCalloutToCanvas(Object.assign({}, item, { category: def.category || '' }));
                        }
                    };
                }

                const favBtn = btn.querySelector('.callout-fav-btn');
                if (favBtn) {
                    favBtn.addEventListener('click', (ev) => this.toggleFavorite(entry.kind, entry.id, ev));
                }

                body.appendChild(btn);
            });
        },

        refreshRecentSection: function () {
            const header = document.getElementById('recentCalloutsHeader');
            const body = document.getElementById('recentCalloutsBody');
            if (!header || !body) return;
            const wasOpen = body.style.display === 'grid';
            this.populateRecentBody(header, body);
            if (wasOpen && body.children.length > 0) {
                body.style.display = 'grid';
                header.classList.add('active');
            }
        },

        fillSelectedFromListingData: function () {
            const target = window.selectedCalloutEl || window.selectedEl ||
                document.querySelector('.callout-wrap.el-selected .callout-item, .callout-wrap.el-selected, .co-neon-block.el-selected');
            if (!target) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('Lütfen önce tuvalde bir rozet seçin.', 'warning');
                }
                return;
            }

            const facts = collectListingFacts();
            const hasAny = Object.values(facts).some(v => typeof v === 'string' && v.trim().length > 0);
            if (!hasAny) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('Giriş sekmesinde aktarılacak ilan verisi bulunamadı.', 'warning');
                }
                return;
            }

            const wrapDyn = target.classList && target.classList.contains('dynamic-callout-wrap')
                ? target
                : (target.closest ? target.closest('.dynamic-callout-wrap') : null);
            const neonBlock = target.classList && target.classList.contains('co-neon-block')
                ? target
                : (target.closest ? target.closest('.co-neon-block') : null);
            const lt = document.getElementById('coLabelText');

            if (wrapDyn && window.DynamicCallout) {
                const usedKeys = new Set();
                const tVal = pickBestFactForLine(wrapDyn.dataset.dcoTitle || '', facts, usedKeys) || facts.price || facts.m2 || facts.adaParsel || facts.konum || wrapDyn.dataset.dcoTitle || '';
                const sVal = pickBestFactForLine(wrapDyn.dataset.dcoSubtitle || '', facts, usedKeys) || facts.imarSummary || facts.m2 || facts.konum || wrapDyn.dataset.dcoSubtitle || '';
                wrapDyn.dataset.dcoTitle = tVal;
                wrapDyn.dataset.dcoSubtitle = sVal;
                window.DynamicCallout.applyCardVisuals(wrapDyn);
                if (lt) lt.value = [wrapDyn.dataset.dcoBadge, tVal, sVal].filter(Boolean).join('\n');
            } else if (neonBlock) {
                const lines = [facts.price, facts.m2, facts.adaParsel || facts.imar, facts.konum].filter(Boolean);
                const nextLabel = lines.slice(0, 2).join('\n') || facts.status || '';
                if (!nextLabel) return;
                neonBlock.dataset.coLabel = nextLabel;
                if (lt) lt.value = nextLabel.replace(/\n/g, ' ');
                if (typeof window.renderCalloutFromDataset === 'function') {
                    window.renderCalloutFromDataset(neonBlock);
                }
            } else {
                const svg = target.querySelector ? (target.querySelector('.callout-item svg') || target.querySelector('svg:not(.dco-leader-svg)')) : null;
                if (!svg) return;
                const textNodes = Array.from(svg.querySelectorAll('text, tspan')).filter(t => t.textContent && t.textContent.trim().length > 0);
                if (textNodes.length === 0) return;

                const usedKeys = new Set();
                textNodes.forEach(tn => {
                    const replacement = pickBestFactForLine(tn.textContent, facts, usedKeys);
                    if (replacement) {
                        tn.textContent = replacement;
                    }
                });

                if (lt) {
                    lt.value = textNodes.map(t => t.textContent.trim()).join('\n');
                }
            }

            if (typeof window.recordHistory === 'function') window.recordHistory('Rozet İlan Verilerinden Dolduruldu');
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
            if (typeof window.showAppToast === 'function') {
                window.showAppToast('İlan verileri rozete aktarıldı.', 'success', 2000);
            }
        }
    };

    window.CalloutQuickTools = CalloutQuickTools;
    window.fillCalloutFromListingData = () => CalloutQuickTools.fillSelectedFromListingData();
})(window);
