// searchManager.js
// Handles Bilingual (TR / EN) OmniSearch and Recent Tools functionality

window.OmniSearch = {
    searchIndex: [],
    recentTools: [],

    _initialized: false,
    _lastQuery: '',

    _t: function(str) {
        if (!str) return '';
        if (typeof window.t === 'function') return window.t(str);
        return str;
    },

    _isEn: function() {
        return Boolean(window.ES_I18N && typeof window.ES_I18N.isEn === 'function' && window.ES_I18N.isEn());
    },

    _normSearch: function(s) {
        const raw = String(s || '');
        return (raw.toLocaleLowerCase('tr-TR') + ' ' + raw.toLowerCase()).trim();
    },

    _formatDisplayName: function(item) {
        if (!item) return '';
        if (this._isEn()) {
            if (item.enName) return item.enName;
            // Icon entries formatted as "Ev İkonu (ev)" -> "Home Icon (ev)"
            if (item.lucideKey && item.trKeyword) {
                const prettyEn = String(item.lucideKey).split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
                return prettyEn + ' Icon (' + item.lucideKey + ')';
            }
            return this._t(item.name);
        }
        return item.name || '';
    },

    _formatDisplayType: function(rawType) {
        if (!rawType) return '';
        return this._isEn() ? this._t(rawType) : rawType;
    },

    init: function() {
        if (this._initialized) return;
        this._initialized = true;

        this.loadRecent();
        this.buildIndex();

        // Re-index after dynamic templates and assets finish loading
        setTimeout(() => this.buildIndex(), 1500);
        setTimeout(() => this.buildIndex(), 4000);

        const searchInput = document.getElementById('omniSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.performSearch(e.target.value));
        }

        // Global ESC key listener to close modals
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeSearch();
                this.closeRecent();
            }
        });

        // Live language switch support when OmniSearch or Recent Tools modal is open
        const onLangChanged = () => {
            this.buildIndex();
            const searchModal = document.getElementById('omniSearchModal');
            if (searchModal && searchModal.classList.contains('active')) {
                const inp = document.getElementById('omniSearchInput');
                this.performSearch(inp ? inp.value : this._lastQuery);
            }
            const recentModal = document.getElementById('recentToolsModal');
            if (recentModal && recentModal.classList.contains('active')) {
                this.renderRecent();
            }
        };

        window.addEventListener('es:langchange', onLangChanged);
        if (window.AppBus && typeof window.AppBus.on === 'function') {
            window.AppBus.on('lang:changed', onLangChanged);
        }
    },

    buildIndex: function() {
        const newIndex = [];
        const seenIds = new Set();

        const addEntry = (id, name, type, action, extra) => {
            if (!id || seenIds.has(id)) return;
            seenIds.add(id);
            const meta = extra || {};
            const enName = meta.enName || (typeof window.t === 'function' ? window.t(name) : name);
            const enType = meta.enType || (typeof window.t === 'function' ? window.t(type) : type);
            const aliases = meta.aliases || '';
            const combinedTerms = this._normSearch([name, type, enName, enType, aliases].filter(Boolean).join(' '));

            newIndex.push({
                id: id,
                name: name,
                rawType: type,
                type: type,
                enName: enName !== name ? enName : (meta.enName || ''),
                enType: enType,
                lucideKey: meta.lucideKey || '',
                trKeyword: meta.trKeyword || '',
                searchTerms: combinedTerms,
                action: action
            });
        };

        // 1. Standart Şablonlar
        document.querySelectorAll('#templateGrid .template-btn').forEach(btn => {
            const origTitleEl = btn.querySelector('.m-std-mini-title');
            const rawText = (origTitleEl ? origTitleEl.textContent : btn.textContent).trim().replace(/[★☆]/g, '').trim();
            if (rawText && btn.id) {
                addEntry(
                    btn.id,
                    rawText,
                    'Standart Şablon',
                    () => {
                        btn.click();
                        this.addRecent(btn.id, rawText, 'Standart Şablon');
                    },
                    { enType: 'Standard Template', aliases: 'template layout standard standart şablon' }
                );
            }
        });

        // 2. Canva / Kolaj / Gelişmiş Şablonlar
        document.querySelectorAll('.canva-tpl-card').forEach(card => {
            const titleEl = card.querySelector('.tpl-name');
            const tagEl = card.querySelector('.tpl-tag');
            const title = titleEl ? titleEl.textContent.trim() : 'Şablon';
            const tag = tagEl ? tagEl.textContent.trim() : '';
            const fullName = title + (tag ? ' (' + tag + ')' : '');

            let type = 'Gelişmiş Şablon';
            let enType = 'Pro Template';
            let catAliases = 'template layout';
            const parentId = card.closest('.accordion-container, .accordion-content')?.id || '';
            if (parentId.includes('elit')) { type = 'Elit Şablon'; enType = 'Elite Template'; catAliases += ' elite elit'; }
            else if (parentId.includes('kolaj')) { type = 'Kolaj'; enType = 'Collage'; catAliases += ' collage grid multi photo kolaj'; }
            else if (parentId.includes('minimal')) { type = 'Minimal'; enType = 'Minimal'; catAliases += ' minimal clean'; }
            else if (parentId.includes('luks')) { type = 'Lüks'; enType = 'Luxury'; catAliases += ' luxury luks premium'; }
            else if (parentId.includes('kurumsal')) { type = 'Kurumsal'; enType = 'Corporate'; catAliases += ' corporate agency kurumsal'; }
            else if (parentId.includes('dinamik')) { type = 'Dinamik'; enType = 'Dynamic'; catAliases += ' dynamic modern dinamik'; }
            else if (parentId.includes('klasik')) { type = 'Klasik'; enType = 'Classic'; catAliases += ' classic klasik'; }
            else if (parentId.includes('sosyal')) { type = 'Sosyal Medya'; enType = 'Social Media'; catAliases += ' social media instagram story post reels'; }
            else if (parentId.includes('portfoy')) { type = 'Portföy'; enType = 'Portfolio'; catAliases += ' portfolio listing portfoy'; }
            else if (parentId.includes('ozel')) { type = 'Özel'; enType = 'Custom'; catAliases += ' custom special ozel'; }

            const cardId = card.dataset.id || card.id;
            if (cardId) {
                const actionFn = () => {
                    const details = card.closest('details');
                    if (details && !details.open) details.open = true;
                    if (typeof switchTab === 'function') switchTab('canva');
                    card.click();
                    this.addRecent('canva_' + cardId, fullName, type);
                };

                addEntry('canva_' + cardId, fullName, type, actionFn, { enType: enType, aliases: catAliases });
            }
        });

        // 3. İkonlar (trToEnMap ve kütüphane)
        const iconMap = window.trToEnMap || (typeof trToEnMap !== 'undefined' ? trToEnMap : null);
        if (iconMap && typeof iconMap === 'object') {
            Object.entries(iconMap).forEach(([trName, lucideKey]) => {
                const displayName = trName.charAt(0).toUpperCase() + trName.slice(1) + ' İkonu (' + trName + ')';
                const prettyEn = String(lucideKey).split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
                const enDisplayName = prettyEn + ' Icon (' + lucideKey + ')';
                addEntry(
                    'icon_' + lucideKey + '_' + trName,
                    displayName,
                    'İkon',
                    () => {
                        if (typeof switchTab === 'function') switchTab('icons');
                        if (typeof addIcon === 'function') addIcon(lucideKey);
                        this.addRecent('icon_' + lucideKey, displayName, 'İkon', '', enDisplayName);
                    },
                    {
                        enName: enDisplayName,
                        enType: 'Icon',
                        lucideKey: lucideKey,
                        trKeyword: trName,
                        aliases: lucideKey + ' ' + lucideKey.replace(/-/g, ' ') + ' icon ikon ' + trName
                    }
                );
            });
        }

        // 4. Sistem Araçları & Modülleri
        const tools = [
            {
                id: 'tool_callout',
                name: 'Vurgu Rozeti Ekle',
                enName: 'Add Callout Badge',
                type: 'Araç',
                aliases: 'callout badge stamp label sticker rozet etiket damga',
                action: () => { if (typeof switchTab === 'function') switchTab('callout'); if (typeof window.addCallout === 'function') window.addCallout(); }
            },
            {
                id: 'tool_neon',
                name: 'Neon Rozet Ekle',
                enName: 'Add Neon Text & Glow',
                type: 'Araç',
                aliases: 'neon saber glow light parlak ışık',
                action: () => { if (typeof switchTab === 'function') switchTab('font'); if (typeof window.addNeonText === 'function') window.addNeonText('fully-lit', '#00f0ff', this._isEn() ? 'NEON HIGHLIGHT' : 'NEON VURGU'); }
            },
            {
                id: 'tool_text',
                name: 'Özel Çerçeveli Metin & Başlık Kutusu',
                enName: 'Add Framed Text & Title Box',
                type: 'Araç',
                aliases: 'framed text box title heading çerçeveli metin başlık kutu',
                action: () => { if (typeof window.addCustomTextBox === 'function') window.addCustomTextBox(this._isEn() ? 'CUSTOM TITLE OR TEXT' : undefined); }
            },
            {
                id: 'tool_free_text',
                name: 'Serbest Yazı Ekle',
                enName: 'Add Free Text',
                type: 'Araç',
                aliases: 'free text typography label serbest yazı metin',
                action: () => { if (typeof window.addCustomTextOnly === 'function') window.addCustomTextOnly(this._isEn() ? 'FREE TEXT' : undefined); }
            },
            {
                id: 'tool_draw_free',
                name: 'Serbest Çizim (Kalem Modu)',
                enName: 'Freehand Drawing Tool',
                type: 'Araç',
                aliases: 'draw pen brush sketch polygon border serbest çizim kalem sınır',
                action: () => { if (typeof switchTab === 'function') switchTab('draw'); if (typeof setDrawMode === 'function') setDrawMode('free'); }
            },
            {
                id: 'tool_draw_line',
                name: 'Ölçü & Düz Çizgi Çek',
                enName: 'Measure & Straight Line Tool',
                type: 'Araç',
                aliases: 'measure ruler straight line distance dimension ölçü düz çizgi metre mesafe',
                action: () => { if (typeof switchTab === 'function') switchTab('draw'); if (typeof setDrawMode === 'function') setDrawMode('line'); }
            },
            {
                id: 'tool_sat_map',
                name: 'Uydu Harita & Parsel Görseli Çek',
                enName: 'Satellite Map & Parcel Capture',
                type: 'Araç',
                aliases: 'satellite map parcel cadastre kml geojson drone 3d earth uydu harita parsel tkgm',
                action: () => { if (typeof window.openSatelliteMapModal === 'function') window.openSatelliteMapModal(); }
            },
            {
                id: 'tool_voiceover',
                name: 'Yapay Zeka Seslendirme Stüdyosu (AI Voiceover)',
                enName: 'AI Voiceover & Video Studio',
                type: 'Araç',
                aliases: 'ai voiceover tts audio speech video narration seslendirme ses video',
                action: () => { if (typeof window.openVoiceoverStudio === 'function') window.openVoiceoverStudio(); }
            },
            {
                id: 'tool_ai_enhance',
                name: 'Yapay Zeka Fotoğraf İyileştirme & Filtreler',
                enName: 'AI Photo Enhance, Masks & Filters',
                type: 'Araç',
                aliases: 'ai photo enhance sharpen filter mask magic eraser clone hdr fotoğraf netleştirme silgi maske filtre',
                action: () => { if (typeof switchTab === 'function') switchTab('photo'); }
            },
            {
                id: 'tool_color_matcher',
                name: 'PRO Renk Paleti & Şablon Renk Eşleştirici',
                enName: 'PRO Color Palette & Matcher',
                type: 'Araç',
                aliases: 'color palette theme matcher recolor renk paleti eşleştirici',
                action: () => { if (typeof showTemplateColorModal === 'function') showTemplateColorModal(); }
            },
            {
                id: 'tool_3d_engine',
                name: '3D Düzlem & Kalınlıklı Metin Yerleştirici (PRO)',
                enName: '3D Studio & Extruded Text',
                type: 'Araç',
                aliases: '3d studio extrude solid silhouette text gizmo model glb üç boyut katı silüet',
                action: () => { if (window.ThreeDEngine) { if (typeof window.ThreeDEngine.add3DText === 'function') window.ThreeDEngine.add3DText(); else window.ThreeDEngine.openStudio(); } }
            },
            {
                id: 'tool_layers',
                name: 'Katmanlar Paneli (Tüm Nesneleri Yönet)',
                enName: 'Layers Panel & Object Order',
                type: 'Araç',
                aliases: 'layers order lock hide group align katmanlar sıralama kilitle gizle',
                action: () => { if (typeof switchTab === 'function') switchTab('layers'); }
            },
            {
                id: 'tool_qr',
                name: 'QR Kod Oluşturucu',
                enName: 'QR Code Generator',
                type: 'Araç',
                aliases: 'qr code link url whatsapp karekod',
                action: () => { if (typeof switchTab === 'function') switchTab('qr'); }
            },
            {
                id: 'tool_font',
                name: 'Tipografi & Font Seçimi',
                enName: 'Typography & Font Picker',
                type: 'Araç',
                aliases: 'font typography text style curve warp yazı tipi fontlar',
                action: () => { if (typeof switchTab === 'function') switchTab('font'); }
            },
            {
                id: 'tool_brand',
                name: 'Marka & Kurumsal Bilgiler',
                enName: 'Brand Profiles & Company Info',
                type: 'Araç',
                aliases: 'brand company logo agency profile marka kurumsal firma logo',
                action: () => { if (typeof switchTab === 'function') switchTab('brand'); }
            },
            {
                id: 'tool_batch',
                name: 'Çıktı & Yüksek Çözünürlüklü İndirme',
                enName: 'Export & High-Resolution Download',
                type: 'Araç',
                aliases: 'export download save hd 4k png jpg pdf zip batch çıktı indir kaydet',
                action: () => { if (typeof switchTab === 'function') switchTab('batch'); }
            }
        ];

        tools.forEach(tool => {
            addEntry(
                tool.id,
                tool.name,
                tool.type,
                () => {
                    try { tool.action(); } catch (e) { console.error(e); }
                    this.addRecent(tool.id, tool.name, tool.type, '', tool.enName);
                },
                {
                    enName: tool.enName,
                    enType: 'Tool',
                    aliases: tool.aliases
                }
            );
        });

        this.searchIndex = newIndex;
        console.log('🔍 OmniSearch Index Güncellendi:', this.searchIndex.length, 'öğe');
    },

    positionBox: function(box) {
        if (!box) return;
        const btnContainer = document.getElementById('searchButtonsContainer');
        const isMobile = window.innerWidth <= 768;

        if (isMobile) {
            box.style.top = '65px';
            box.style.left = '50%';
            box.style.transform = 'translateX(-50%)';
            box.style.width = 'calc(100% - 24px)';
            box.style.maxWidth = '420px';
            return;
        }

        if (btnContainer) {
            const rect = btnContainer.getBoundingClientRect();
            const width = Math.max(rect.width, 360);
            let left = rect.left;
            let top = rect.bottom + 6;

            if (left + width > window.innerWidth - 15) {
                left = Math.max(15, window.innerWidth - width - 15);
            }
            if (left < 15) left = 15;

            if (top + 400 > window.innerHeight) {
                if (rect.top - 410 > 10) {
                    top = rect.top - 406;
                } else {
                    top = Math.max(15, window.innerHeight - 415);
                }
            }

            box.style.top = top + 'px';
            box.style.left = left + 'px';
            box.style.transform = 'none';
            box.style.width = width + 'px';
            box.style.maxWidth = '460px';
        } else {
            box.style.top = '80px';
            box.style.left = '50%';
            box.style.transform = 'translateX(-50%)';
            box.style.width = '380px';
        }
    },

    openSearch: function() {
        if (this.searchIndex.length === 0) {
            this.buildIndex();
        }

        const modal = document.getElementById('omniSearchModal');
        const box = document.getElementById('omniSearchBox');
        if (!modal || !box) return;

        modal.classList.add('active');
        modal.style.display = 'flex';
        this.positionBox(box);

        const input = document.getElementById('omniSearchInput');
        if (input) {
            input.value = '';
            this.performSearch('');
            setTimeout(() => input.focus(), 80);
        }
    },

    closeSearch: function() {
        const modal = document.getElementById('omniSearchModal');
        if (modal) {
            modal.classList.remove('active');
            modal.style.display = 'none';
        }
    },

    performSearch: function(query) {
        this._lastQuery = query || '';
        const resultsContainer = document.getElementById('omniSearchResults');
        if (!resultsContainer) return;
        resultsContainer.innerHTML = '';

        const rawQ = String(query || '').trim();
        const qTr = rawQ.toLocaleLowerCase('tr-TR');
        const qEn = rawQ.toLowerCase();

        if (!qTr) {
            const emptyPrompt = this._t('Aramak istediğiniz şablon, araç veya ikon adını yazın.');
            resultsContainer.innerHTML = `<div style="color:#94a3b8; font-size:12px; text-align:center; padding:20px;">${emptyPrompt}</div>`;
            return;
        }

        const results = this.searchIndex.filter(item => {
            const hay = item.searchTerms || this._normSearch(item.name + ' ' + item.type);
            return hay.includes(qTr) || hay.includes(qEn);
        });

        if (results.length === 0) {
            const noResMsg = this._t('Sonuç bulunamadı. Farklı bir kelime deneyebilirsiniz.');
            resultsContainer.innerHTML = `<div style="color:#ef4444; font-size:12px; text-align:center; padding:20px;"><i class="fas fa-circle-exclamation" style="font-size:20px; display:block; margin-bottom:8px;"></i>${noResMsg}</div>`;
            return;
        }

        const escapedQ = rawQ.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const hlRegex = escapedQ ? new RegExp(escapedQ, 'gi') : null;

        results.slice(0, 30).forEach(item => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn-action';
            btn.dataset.i18nSkip = 'true';
            btn.style.cssText = 'background:#0f172a; border:1px solid #334155; color:#fff; text-align:left; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; border-radius:8px; cursor:pointer; transition:all 0.15s ease; width:100%;';

            btn.onmouseenter = () => {
                btn.style.background = '#1e293b';
                btn.style.borderColor = '#8b5cf6';
            };
            btn.onmouseleave = () => {
                btn.style.background = '#0f172a';
                btn.style.borderColor = '#334155';
            };

            const rType = item.rawType || item.type || '';
            let typeIcon = 'fa-wrench';
            let iconColor = '#8b5cf6';
            if (rType.includes('Şablon') || rType.includes('Kolaj') || rType === 'Minimal' || rType === 'Lüks' || rType === 'Kurumsal' || rType === 'Dinamik' || rType === 'Klasik' || rType === 'Sosyal Medya' || rType === 'Portföy' || rType === 'Özel') {
                typeIcon = 'fa-layer-group';
                iconColor = '#3b82f6';
            } else if (rType === 'İkon') {
                typeIcon = 'fa-star';
                iconColor = '#f59e0b';
            } else if (rType === 'Araç') {
                typeIcon = 'fa-wand-magic-sparkles';
                iconColor = '#10b981';
            }

            const dispName = this._formatDisplayName(item);
            const dispType = this._isEn() ? (item.enType || this._formatDisplayType(rType)) : rType;
            const safeName = dispName.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const highlightedName = hlRegex
                ? safeName.replace(hlRegex, match => "<span style='color:#38bdf8; font-weight:bold;'>" + match + "</span>")
                : safeName;

            btn.innerHTML = `
                <div style="display:flex; align-items:center; gap:10px;">
                    <i class="fas ${typeIcon}" style="color:${iconColor}; font-size:14px; width:16px; text-align:center;"></i>
                    <div style="display:flex; flex-direction:column; gap:2px;">
                        <span style="font-size:13px; font-weight:600; color:#f8fafc;">${highlightedName}</span>
                        <span style="font-size:10px; color:#94a3b8;">${dispType}</span>
                    </div>
                </div>
                <i class="fas fa-arrow-right" style="color:#64748b; font-size:11px;"></i>
            `;

            btn.onclick = (e) => {
                e.stopPropagation();
                this.closeSearch();
                try {
                    item.action();
                } catch (err) {
                    console.error('OmniSearch item action error:', err);
                }
            };
            resultsContainer.appendChild(btn);
        });
    },

    // --- RECENT TOOLS ---
    loadRecent: function() {
        try {
            this.recentTools = JSON.parse(localStorage.getItem('emlakstudiom_recent')) || [];
            if (!Array.isArray(this.recentTools)) this.recentTools = [];
        } catch (e) {
            this.recentTools = [];
        }
    },

    saveRecent: function() {
        try {
            localStorage.setItem('emlakstudiom_recent', JSON.stringify(this.recentTools));
        } catch (e) {}
    },

    addRecent: function(id, name, type, evalStr, enName) {
        if (!id || !name) return;
        this.recentTools = this.recentTools.filter(t => t.id !== id);
        this.recentTools.unshift({
            id: id,
            name: name,
            enName: enName || '',
            type: type || 'Araç',
            evalStr: evalStr || '',
            timestamp: Date.now()
        });

        if (this.recentTools.length > 12) {
            this.recentTools = this.recentTools.slice(0, 12);
        }
        this.saveRecent();
    },

    openRecent: function() {
        this.loadRecent();

        const modal = document.getElementById('recentToolsModal');
        const box = document.getElementById('recentToolsBox');
        if (!modal || !box) return;

        modal.classList.add('active');
        modal.style.display = 'flex';
        this.positionBox(box);

        this.renderRecent();
    },

    closeRecent: function() {
        const modal = document.getElementById('recentToolsModal');
        if (modal) {
            modal.classList.remove('active');
            modal.style.display = 'none';
        }
    },

    renderRecent: function() {
        const list = document.getElementById('recentToolsList');
        if (!list) return;
        list.innerHTML = '';

        if (this.recentTools.length === 0) {
            const emptyRecentMsg = this._t('Henüz son kullanılan araç veya şablon kaydı yok. Kullandığınız araçlar otomatik buraya eklenecektir.');
            list.innerHTML = `<div style="color:#94a3b8; font-size:12px; text-align:center; padding:25px 15px;"><i class="fas fa-clock-rotate-left" style="font-size:22px; color:#475569; display:block; margin-bottom:8px;"></i>${emptyRecentMsg}</div>`;
            return;
        }

        const isEn = this._isEn();

        this.recentTools.forEach(t => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn-action';
            btn.dataset.i18nSkip = 'true';
            btn.style.cssText = 'background:#0f172a; border:1px solid #334155; color:#fff; text-align:left; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; border-radius:8px; cursor:pointer; transition:all 0.15s ease; width:100%;';

            btn.onmouseenter = () => {
                btn.style.background = '#1e293b';
                btn.style.borderColor = '#a855f7';
            };
            btn.onmouseleave = () => {
                btn.style.background = '#0f172a';
                btn.style.borderColor = '#334155';
            };

            let icon = 'fa-wand-magic-sparkles';
            let iconColor = '#8b5cf6';
            if (t.type && (t.type.includes('Şablon') || t.type.includes('Kolaj'))) {
                icon = 'fa-layer-group';
                iconColor = '#3b82f6';
            } else if (t.type === 'İkon') {
                icon = 'fa-star';
                iconColor = '#f59e0b';
            }

            const id = String(t.id || '');
            const matched = this.searchIndex.find(item => item.id === id || item.id.startsWith(id + '_'));
            const dispName = isEn
                ? (t.enName || (matched ? this._formatDisplayName(matched) : this._t(t.name || '')))
                : (t.name || '');
            const dispType = isEn
                ? ((matched && matched.enType) || this._t(t.type || ''))
                : (t.type || '');

            const leftWrap = document.createElement('div');
            leftWrap.style.cssText = 'display:flex; align-items:center; gap:10px;';
            const iconEl = document.createElement('i');
            iconEl.className = `fas ${icon}`;
            iconEl.style.cssText = `color:${iconColor}; font-size:14px; width:16px; text-align:center;`;
            const textWrap = document.createElement('div');
            textWrap.style.cssText = 'display:flex; flex-direction:column; gap:2px;';
            const nameSpan = document.createElement('span');
            nameSpan.style.cssText = 'font-size:13px; font-weight:600; color:#f8fafc;';
            nameSpan.textContent = dispName;
            const typeSpan = document.createElement('span');
            typeSpan.style.cssText = 'font-size:10px; color:#94a3b8;';
            typeSpan.textContent = dispType;
            textWrap.appendChild(nameSpan);
            textWrap.appendChild(typeSpan);
            leftWrap.appendChild(iconEl);
            leftWrap.appendChild(textWrap);
            const playIcon = document.createElement('i');
            playIcon.className = 'fas fa-play';
            playIcon.style.cssText = 'color:#64748b; font-size:10px;';
            btn.appendChild(leftWrap);
            btn.appendChild(playIcon);

            btn.onclick = (e) => {
                e.stopPropagation();
                this.closeRecent();
                const found = this.searchIndex.find(item => item.id === id || item.id.startsWith(id + '_'));
                if (found && typeof found.action === 'function') {
                    try {
                        found.action();
                    } catch (err) {
                        console.error('Recent tool action error:', err);
                    }
                } else if (id.startsWith('canva_')) {
                    const rawCardId = id.slice('canva_'.length);
                    const c = Array.from(document.querySelectorAll('.canva-tpl-card')).find(el => el.dataset.id === rawCardId || el.id === rawCardId);
                    if (c) {
                        const d = c.closest('details');
                        if (d) d.open = true;
                        if (typeof switchTab === 'function') switchTab('canva');
                        c.click();
                    }
                } else if (id.startsWith('icon_') && typeof addIcon === 'function') {
                    if (typeof switchTab === 'function') switchTab('icons');
                    addIcon(id.slice('icon_'.length));
                } else if (id) {
                    const el = document.getElementById(id);
                    if (el && typeof el.click === 'function') el.click();
                    else console.warn('Recent tool action not found in index:', id);
                }
            };
            list.appendChild(btn);
        });
    }
};

// Lifecycle initialization
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        if (window.OmniSearch) window.OmniSearch.init();
    });
} else {
    if (window.OmniSearch) window.OmniSearch.init();
}

window.addEventListener('load', () => {
    if (window.OmniSearch) window.OmniSearch.init();
});
