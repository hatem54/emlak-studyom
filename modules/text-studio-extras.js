/**
 * ============================================
 * EMLAK STÜDYOM - YAZI & FONT EK ARAÇLARI
 * modules/text-studio-extras.js
 * ============================================
 * - Hızlı Font & Boyut Seçici + Kategori Filtresi
 * - Stil Fırçası (Kopyala / Yapıştır) & Favori Stil Kaydetme
 * - Hazır Emlak İlan Etiketleri
 * - Tek Kelime / Fiyat Vurgusu & İkonlu Satır
 * - Okunabilirlik Perdesi (Scrim), Katman Sırası & Hizalama
 * - Fotoğraf İçi Maske Konum / Yakınlaştırma Kontrolü
 */
(function(window) {
    'use strict';

    const SAVED_STYLES_KEY = 'emlakstudiom_saved_text_styles_v1';
    const FONT_CAT_LABELS = {
        all: 'Tüm Fontlar',
        'Klasik & Lüks': 'Lüks Serif',
        'Modern Sans-Serif': 'Modern Sans',
        'Bold & Dikkat Çekici': 'Kalın Başlık',
        'Kıvrımlı & Zarif': 'El Yazısı',
        'Dekoratif': 'Dekoratif'
    };

    let _copiedStyle = null;
    let _scrimMode = 'dark';
    let _size3DCommitTimer = null;

    function _get3DBaseFontSize(el3d) {
        if (!el3d) return 64;
        const snap = el3d.source2DSnapshot;
        if (snap) {
            const df = snap.dataset && parseFloat(snap.dataset.defaultFont);
            if (df && isFinite(df) && df > 0) return df;
            if (snap.style) {
                const m = String(snap.style).match(/font-size:\s*([\d.]+)px/i);
                if (m && parseFloat(m[1]) > 0) return parseFloat(m[1]);
            }
        }
        if (el3d.textSize && parseFloat(el3d.textSize) > 0) {
            return parseFloat(el3d.textSize);
        }
        return 64;
    }

    function _syncQuickControlsFrom3D(el3d) {
        if (!el3d) return;
        const sizeSlider = document.getElementById('quickTextSizeSlider');
        const sizeVal = document.getElementById('quickTextSizeVal');
        const baseSize = _get3DBaseFontSize(el3d);
        const effPx = Math.max(14, Math.min(500, Math.round(baseSize * (el3d.planeScale || 1.0))));
        if (sizeSlider) sizeSlider.value = effPx;
        if (sizeVal) sizeVal.textContent = effPx + 'px';
    }

    function _getCanvasBox() {
        const cc = document.getElementById('canvas-container');
        const w = (cc && (parseFloat(cc.style.width) || cc.offsetWidth)) || (typeof window.uploadedImgW !== 'undefined' && window.uploadedImgW > 0 ? window.uploadedImgW : 1920);
        const h = (cc && (parseFloat(cc.style.height) || cc.offsetHeight)) || (typeof window.uploadedImgH !== 'undefined' && window.uploadedImgH > 0 ? window.uploadedImgH : 1080);
        return { cc, w, h };
    }

    function _getActiveTextEl() {
        if (window.selectedEl && window.selectedEl.isConnected && window.selectedEl.classList &&
            (window.selectedEl.classList.contains('custom-text-el') || window.selectedEl.classList.contains('custom-text-box') || window.selectedEl.classList.contains('neon-text-el') || window.selectedEl.classList.contains('editable-text'))) {
            return window.selectedEl;
        }
        if (Array.isArray(window.selectedElements)) {
            const found = window.selectedElements.find(el => el && el.isConnected && el.classList &&
                (el.classList.contains('custom-text-el') || el.classList.contains('custom-text-box') || el.classList.contains('neon-text-el') || el.classList.contains('editable-text')));
            if (found) return found;
        }
        return document.querySelector('#canvas-container .canvas-el.el-selected');
    }

    function _toast(msg, type) {
        if (typeof window.showToast === 'function') {
            window.showToast(msg, type || 'info');
        }
    }

    function _commit(msg) {
        if (typeof window.recordHistory === 'function') window.recordHistory(msg || 'Yazı güncellendi');
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    }

    function _refreshHandlesAndRender(el) {
        if (el && typeof window.addTextHandles === 'function') {
            try { window.addTextHandles(el); } catch (e) {}
        }
        if (el && el.dataset && el.dataset.textWarpActive === 'true' && window.TextProTools && typeof window.TextProTools.rerenderTextWarp === 'function') {
            window.TextProTools.rerenderTextWarp(el);
        } else if (el && window.TextFreeCorner && typeof window.TextFreeCorner.isActiveFor === 'function' && window.TextFreeCorner.isActiveFor(el)) {
            window.TextFreeCorner.syncBoxFromDom(el);
        }
        if (window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
            try { window.SaberEngine.updateTextSaberPositions(); } catch (e) {}
        }
        if (typeof window.renderLayers === 'function') {
            try { window.renderLayers(); } catch (e) {}
        }
    }

    function _loadSavedStyles() {
        try {
            const raw = localStorage.getItem(SAVED_STYLES_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (e) {
            return [];
        }
    }

    function _persistSavedStyles(list) {
        try {
            localStorage.setItem(SAVED_STYLES_KEY, JSON.stringify(list));
        } catch (e) {}
    }

    function _extractElementStyleSnapshot(el) {
        if (!el) return null;
        const cs = window.getComputedStyle(el);
        const typoClasses = Array.from(el.classList || []).filter(c => c.startsWith('typo-'));
        return {
            fontFamily: el.style.fontFamily || cs.fontFamily || "'Archivo Black', sans-serif",
            fontWeight: el.style.fontWeight || cs.fontWeight || '700',
            fontStyle: el.style.fontStyle || cs.fontStyle || 'normal',
            fontSize: parseFloat(el.style.fontSize || cs.fontSize) || 64,
            letterSpacing: el.style.letterSpacing || cs.letterSpacing || '0px',
            lineHeight: el.style.lineHeight || cs.lineHeight || '1.3',
            color: el.style.color || cs.color || '#ffffff',
            textShadow: el.style.textShadow || 'none',
            webkitTextStroke: el.style.webkitTextStroke || '',
            background: el.style.background || '',
            backdropFilter: el.style.backdropFilter || '',
            borderRadius: el.style.borderRadius || '',
            padding: el.style.padding || '',
            boxShadow: el.style.boxShadow || '',
            typoStyle: el.dataset.typographyStyle || '',
            typoClasses: typoClasses,
            customFillMode: el.dataset.customFillMode || '',
            customTextureKey: el.dataset.customTextureKey || '',
            customTextureImage: el.dataset.customTextureImage || '',
            customFillC1: el.dataset.customFillC1 || '',
            customFillC2: el.dataset.customFillC2 || '',
            customFillAngle: el.dataset.customFillAngle || '',
            customStrokeColor: el.dataset.customStrokeColor || '',
            customStrokeWidth: el.dataset.customStrokeWidth || '',
            warpCurve: el.dataset.warpCurve || '0',
            warpTaper: el.dataset.warpTaper || '0',
            warpSkew: el.dataset.warpSkew || '0',
            warpShape: el.dataset.warpShape || 'arch',
            scrimMode: el.dataset.scrimMode || '',
            scrimOpacity: el.dataset.scrimOpacity || '0'
        };
    }

    function _applyStyleSnapshotToElement(el, snap) {
        if (!el || !snap) return;

        Array.from(el.classList || []).forEach(c => {
            if (c.startsWith('typo-')) el.classList.remove(c);
        });
        delete el.dataset.typographyStyle;
        delete el.dataset.customFillMode;
        delete el.dataset.customTextureKey;
        delete el.dataset.customTextureImage;
        delete el.dataset.customFillC1;
        delete el.dataset.customFillC2;
        delete el.dataset.customFillAngle;
        delete el.dataset.customStrokeColor;
        delete el.dataset.customStrokeWidth;
        delete el.dataset.typoFill;

        el.dataset.customFont = '1';
        el.style.fontFamily = snap.fontFamily;
        el.style.fontWeight = snap.fontWeight;
        el.style.fontStyle = snap.fontStyle;
        if (snap.fontSize) el.style.fontSize = snap.fontSize + 'px';
        el.style.letterSpacing = snap.letterSpacing;
        el.style.lineHeight = snap.lineHeight;
        el.style.color = snap.color;
        el.style.textShadow = snap.textShadow || 'none';
        el.style.webkitTextStroke = snap.webkitTextStroke || '';
        el.style.background = snap.background || 'transparent';
        el.style.backdropFilter = snap.backdropFilter || '';
        el.style.webkitBackdropFilter = snap.backdropFilter || '';
        el.style.borderRadius = snap.borderRadius || '';
        if (snap.padding) el.style.padding = snap.padding;
        el.style.boxShadow = snap.boxShadow || '';

        if (snap.scrimMode && parseFloat(snap.scrimOpacity) > 0) {
            el.dataset.scrimMode = snap.scrimMode;
            el.dataset.scrimOpacity = snap.scrimOpacity;
        } else {
            delete el.dataset.scrimMode;
            delete el.dataset.scrimOpacity;
        }

        if (snap.typoStyle && typeof window.applyTypographyStyle === 'function') {
            window.applyTypographyStyle(snap.typoStyle, el);
        } else if (snap.customFillMode && window.TextProTools) {
            el.dataset.customFillMode = snap.customFillMode;
            if (snap.customTextureKey) el.dataset.customTextureKey = snap.customTextureKey;
            if (snap.customTextureImage) el.dataset.customTextureImage = snap.customTextureImage;
            el.dataset.customFillC1 = snap.customFillC1;
            el.dataset.customFillC2 = snap.customFillC2;
            el.dataset.customFillAngle = snap.customFillAngle;
            el.dataset.customStrokeColor = snap.customStrokeColor;
            el.dataset.customStrokeWidth = snap.customStrokeWidth;
            window.TextProTools.syncFromElement(el);
            if (typeof window.TextProTools.applyCustomFillFromUI === 'function') {
                window.TextProTools.applyCustomFillFromUI();
            }
        }

        el.dataset.warpCurve = snap.warpCurve || '0';
        el.dataset.warpTaper = snap.warpTaper || '0';
        el.dataset.warpSkew = snap.warpSkew || '0';
        el.dataset.warpShape = snap.warpShape || 'arch';

        _refreshHandlesAndRender(el);
        syncQuickControlsFromElement(el);
    }

    function _getFontsList() {
        if (typeof window.FONTS !== 'undefined' && Array.isArray(window.FONTS)) return window.FONTS;
        if (typeof FONTS !== 'undefined' && Array.isArray(FONTS)) return FONTS;
        return [];
    }

    function populateQuickFontSelect(catFilter) {
        const sel = document.getElementById('fontQuickSelect');
        const fontsList = _getFontsList();
        if (!sel || fontsList.length === 0) return;
        const activeCat = catFilter || (document.getElementById('fontCategoryFilter')?.value) || 'all';
        const prevVal = sel.value || window.currentFont || "'Archivo Black',sans-serif";
        sel.innerHTML = '<option value="">Font Seçin</option>';

        const filtered = activeCat === 'all'
            ? fontsList
            : fontsList.filter(f => f.cat === activeCat);

        filtered.forEach(f => {
            const opt = document.createElement('option');
            opt.value = f.family;
            opt.textContent = f.name;
            sel.appendChild(opt);
        });

        const normPrev = String(prevVal || '').replace(/["'\s]/g, '').toLowerCase();
        const matched = Array.from(sel.options).find(o => o.value && String(o.value).replace(/["'\s]/g, '').toLowerCase() === normPrev);
        if (matched) {
            sel.value = matched.value;
        } else if (activeCat === 'all') {
            const arch = Array.from(sel.options).find(o => o.value && o.value.includes('Archivo Black'));
            if (arch) sel.value = arch.value;
            else sel.selectedIndex = 0;
        } else {
            sel.selectedIndex = 0;
        }
    }

    function populateCategoryFilter() {
        const catSel = document.getElementById('fontCategoryFilter');
        const fontsList = _getFontsList();
        if (!catSel || fontsList.length === 0) return;
        const cats = ['all'];
        fontsList.forEach(f => {
            if (f.cat && !cats.includes(f.cat)) cats.push(f.cat);
        });
        catSel.innerHTML = '';
        cats.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat;
            opt.textContent = FONT_CAT_LABELS[cat] || cat;
            catSel.appendChild(opt);
        });
    }

    function syncQuickControlsFromElement(el) {
        const target = el || _getActiveTextEl();
        const sizeSlider = document.getElementById('quickTextSizeSlider');
        const sizeVal = document.getElementById('quickTextSizeVal');
        const fontSel = document.getElementById('fontQuickSelect');
        const scrimSlider = document.getElementById('textScrimOpacity');
        const scrimVal = document.getElementById('textScrimOpacityVal');

        if (!target) return;
        const cs = window.getComputedStyle(target);
        const fs = Math.round(parseFloat(target.style.fontSize || cs.fontSize) || 64);
        if (sizeSlider) sizeSlider.value = Math.max(14, Math.min(500, fs));
        if (sizeVal) sizeVal.textContent = fs + 'px';

        if (fontSel && target.style.fontFamily) {
            const normTarget = target.style.fontFamily.replace(/["']/g, '').split(',')[0].trim().toLowerCase();
            const matched = Array.from(fontSel.options).find(o => o.value.replace(/["']/g, '').split(',')[0].trim().toLowerCase() === normTarget);
            if (matched) fontSel.value = matched.value;
        }

        const scOp = parseInt(target.dataset.scrimOpacity || '0', 10) || 0;
        if (scrimSlider) scrimSlider.value = scOp;
        if (scrimVal) scrimVal.textContent = scOp + '%';
        if (target.dataset.scrimMode) {
            _scrimMode = target.dataset.scrimMode;
            const scrimTabs = document.getElementById('textScrimTabs');
            if (scrimTabs) {
                scrimTabs.querySelectorAll('.typo-cat-btn').forEach(b => {
                    b.classList.toggle('active', b.dataset.scrimMode === _scrimMode);
                });
            }
        }

        const pZoom = document.getElementById('photoMaskZoom');
        const pZoomVal = document.getElementById('photoMaskZoomVal');
        const pX = document.getElementById('photoMaskOffsetX');
        const pXVal = document.getElementById('photoMaskOffsetXVal');
        const pY = document.getElementById('photoMaskOffsetY');
        const pYVal = document.getElementById('photoMaskOffsetYVal');
        const zVal = parseInt(target.dataset.photoMaskZoom || '100', 10) || 100;
        const xVal = parseInt(target.dataset.photoMaskX || '0', 10) || 0;
        const yVal = parseInt(target.dataset.photoMaskY || '0', 10) || 0;
        if (pZoom) pZoom.value = zVal;
        if (pZoomVal) pZoomVal.textContent = zVal + '%';
        if (pX) pX.value = xVal;
        if (pXVal) pXVal.textContent = xVal + '%';
        if (pY) pY.value = yVal;
        if (pYVal) pYVal.textContent = yVal + '%';
    }

    const ESTATE_TEXT_BADGES = {
        sold: {
            text: 'SATILDI',
            bg: 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)',
            color: '#ffffff',
            border: '2px solid rgba(255,255,255,0.85)',
            radius: '8px',
            pad: '10px 26px',
            weight: '900',
            tracking: '3px',
            sizeRatio: 0.036,
            shadow: '0 8px 22px rgba(153, 27, 27, 0.45)',
            topRatio: 0.08
        },
        rented: {
            text: 'KİRALANDI',
            bg: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
            color: '#fde047',
            border: '2px solid #f59e0b',
            radius: '8px',
            pad: '10px 26px',
            weight: '900',
            tracking: '3px',
            sizeRatio: 0.034,
            shadow: '0 8px 22px rgba(15, 23, 42, 0.45)',
            topRatio: 0.08
        },
        urgent: {
            text: 'ACİL SATILIK',
            bg: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
            color: '#ffffff',
            border: '2px solid #fef08a',
            radius: '999px',
            pad: '10px 28px',
            weight: '900',
            tracking: '2px',
            sizeRatio: 0.030,
            shadow: '0 8px 20px rgba(220, 38, 38, 0.42)',
            topRatio: 0.14
        },
        opportunity: {
            text: 'FIRSAT PORTFÖY',
            bg: 'linear-gradient(135deg, #111827 0%, #374151 100%)',
            color: '#fbbf24',
            border: '1.5px solid #f59e0b',
            radius: '999px',
            pad: '10px 28px',
            weight: '800',
            tracking: '2px',
            sizeRatio: 0.028,
            shadow: '0 8px 20px rgba(0, 0, 0, 0.45)',
            topRatio: 0.14
        },
        credit: {
            text: 'KREDİYE UYGUN',
            bg: 'linear-gradient(135deg, #059669 0%, #065f46 100%)',
            color: '#ffffff',
            border: '1.5px solid rgba(255,255,255,0.6)',
            radius: '999px',
            pad: '9px 24px',
            weight: '800',
            tracking: '1.5px',
            sizeRatio: 0.024,
            shadow: '0 6px 18px rgba(5, 150, 105, 0.35)',
            topRatio: 0.78
        },
        seaview: {
            text: 'DENİZ MANZARALI',
            bg: 'linear-gradient(135deg, #0284c7 0%, #0f766e 100%)',
            color: '#ffffff',
            border: '1.5px solid rgba(255,255,255,0.65)',
            radius: '999px',
            pad: '9px 24px',
            weight: '800',
            tracking: '1.5px',
            sizeRatio: 0.024,
            shadow: '0 6px 18px rgba(2, 132, 199, 0.35)',
            topRatio: 0.78
        },
        price: {
            text: '12.500.000 TL',
            bg: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
            color: '#0f172a',
            border: '2px solid #fef3c7',
            radius: '12px',
            pad: '12px 30px',
            weight: '900',
            tracking: '1px',
            sizeRatio: 0.036,
            shadow: '0 10px 24px rgba(217, 119, 6, 0.4)',
            topRatio: 0.72
        },
        features: {
            text: '✓ Müstakil   ✓ Havuzlu   ✓ İmarlı',
            bg: 'rgba(15, 23, 42, 0.78)',
            color: '#f8fafc',
            border: '1px solid rgba(255,255,255,0.32)',
            radius: '999px',
            pad: '10px 26px',
            weight: '700',
            tracking: '1px',
            sizeRatio: 0.021,
            shadow: '0 6px 20px rgba(15, 23, 42, 0.4)',
            topRatio: 0.84
        }
    };

    const TextStudioExtras = {
        onCategoryChange: function(cat) {
            populateQuickFontSelect(cat);
        },

        onQuickFontChange: function(family) {
            if (!family) return;
            window.currentFont = family;
            try { localStorage.setItem('emlakstudiom_currentFont', family); } catch (e) {}
            document.querySelectorAll('.font-preview').forEach(x => x.classList.toggle('active', x.dataset.family === family));

            const el = _getActiveTextEl();
            if (el) {
                el.dataset.customFont = '1';
                el.style.fontFamily = family;
                const elFontSel = document.getElementById('elFontFamily');
                if (elFontSel) elFontSel.value = family;
                _refreshHandlesAndRender(el);
                _commit('Font değiştirildi');
            } else if (typeof window.applyFontFromSelect === 'function') {
                window.applyFontFromSelect();
            }
        },

        onQuickSizeChange: function(val) {
            const num = Math.max(14, Math.min(500, parseInt(val, 10) || 64));
            const lbl = document.getElementById('quickTextSizeVal');
            if (lbl) lbl.textContent = num + 'px';

            const el = _getActiveTextEl();
            if (!el) {
                if (window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) {
                    const active3D = typeof window.ThreeDEngine.getActiveElement === 'function'
                        ? window.ThreeDEngine.getActiveElement()
                        : null;
                    if (!active3D) return;
                    if (active3D.locked) {
                        _toast('3D öge kilitli.', 'info');
                        return;
                    }
                    const baseSize = _get3DBaseFontSize(active3D);
                    const nextScale = Math.max(0.2, Math.min(3.5, num / Math.max(14, baseSize)));
                    if (typeof window.ThreeDEngine.setScale === 'function') {
                        window.ThreeDEngine.setScale(+(nextScale * 100).toFixed(1));
                    }
                    if (typeof window.ThreeDEngine.syncControlsUI === 'function') {
                        window.ThreeDEngine.syncControlsUI();
                    }
                    clearTimeout(_size3DCommitTimer);
                    _size3DCommitTimer = setTimeout(() => {
                        _commit('3D Öge Boyutlandırıldı');
                    }, 300);
                }
                return;
            }
            el.style.fontSize = num + 'px';
            el.dataset.defaultFont = String(num);
            if (document.getElementById('elFontSize')) document.getElementById('elFontSize').value = num;
            if (document.getElementById('elFontSizeVal')) document.getElementById('elFontSizeVal').textContent = String(num);
            _refreshHandlesAndRender(el);
        },

        copyActiveStyle: function() {
            const el = _getActiveTextEl();
            if (!el) {
                _toast('Önce stili kopyalanacak bir yazı seçin.', 'warning');
                return;
            }
            _copiedStyle = _extractElementStyleSnapshot(el);
            const pasteBtn = document.getElementById('btnPasteTextStyle');
            if (pasteBtn) pasteBtn.classList.add('active');
            _toast('Yazı stili kopyalandı.', 'success');
        },

        pasteStyleToActive: function() {
            if (!_copiedStyle) {
                _toast('Önce bir yazıdan stil kopyalayın.', 'warning');
                return;
            }
            const targets = (Array.isArray(window.selectedElements) && window.selectedElements.length > 0)
                ? window.selectedElements.filter(Boolean)
                : [_getActiveTextEl()].filter(Boolean);
            if (targets.length === 0) {
                _toast('Stili yapıştırmak için hedef yazı seçin.', 'warning');
                return;
            }
            targets.forEach(t => _applyStyleSnapshotToElement(t, _copiedStyle));
            _commit('Stil yapıştırıldı');
            _toast('Stil uygulandı.', 'success');
        },

        saveCurrentStylePreset: async function() {
            const el = _getActiveTextEl();
            if (!el) {
                _toast('Önce kaydedilecek bir yazı seçin.', 'warning');
                return;
            }
            const snap = _extractElementStyleSnapshot(el);
            const list = _loadSavedStyles();
            let styleName = 'Stilim ' + (list.length + 1);
            if (typeof window.Swal !== 'undefined') {
                const res = await window.Swal.fire({
                    title: 'Stili Kaydet',
                    input: 'text',
                    inputValue: styleName,
                    showCancelButton: true,
                    confirmButtonText: 'Kaydet',
                    cancelButtonText: 'İptal'
                });
                if (!res || !res.isConfirmed) return;
                if (res.value && String(res.value).trim()) styleName = String(res.value).trim();
            }
            list.push({ id: 'st_' + Date.now(), name: styleName, snap: snap });
            _persistSavedStyles(list);
            this.renderSavedStyles();
            _toast('Stil kaydedildi.', 'success');
        },

        applySavedStyle: function(id) {
            const list = _loadSavedStyles();
            const found = list.find(s => s.id === id);
            if (!found || !found.snap) return;
            let el = _getActiveTextEl();
            if (!el && typeof window.addCustomTextOnly === 'function') {
                el = window.addCustomTextOnly('SERBEST YAZI');
            }
            if (!el) return;
            _applyStyleSnapshotToElement(el, found.snap);
            _commit('Kayıtlı stil uygulandı');
        },

        deleteSavedStyle: function(id) {
            const list = _loadSavedStyles().filter(s => s.id !== id);
            _persistSavedStyles(list);
            this.renderSavedStyles();
        },

        renderSavedStyles: function() {
            const host = document.getElementById('savedTextStylesGrid');
            if (!host) return;
            const list = _loadSavedStyles();
            host.innerHTML = '';
            if (list.length === 0) {
                host.style.display = 'none';
                return;
            }
            host.style.display = 'grid';
            list.forEach(item => {
                const wrap = document.createElement('div');
                wrap.className = 'saved-style-chip';

                const applyBtn = document.createElement('button');
                applyBtn.type = 'button';
                applyBtn.className = 'btn-action saved-style-apply';
                applyBtn.title = item.name + ' stilini uygular';
                applyBtn.innerHTML = '<i class="fa-solid fa-bookmark"></i> ' + String(item.name || 'Stil').replace(/[<>&"]/g, '');
                applyBtn.onclick = () => TextStudioExtras.applySavedStyle(item.id);

                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'btn-action saved-style-del';
                delBtn.title = 'Kayıtlı stili siler';
                delBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
                delBtn.onclick = () => TextStudioExtras.deleteSavedStyle(item.id);

                wrap.appendChild(applyBtn);
                wrap.appendChild(delBtn);
                host.appendChild(wrap);
            });
        },

        spawnEstateTextBadge: function(key) {
            const spec = ESTATE_TEXT_BADGES[key];
            if (!spec || typeof window.addCustomTextOnly !== 'function') return;
            const { w, h } = _getCanvasBox();
            const el = window.addCustomTextOnly(spec.text);
            if (!el) return;

            const fs = Math.max(22, Math.round(w * spec.sizeRatio));
            el.dataset.customFont = '1';
            el.style.fontSize = fs + 'px';
            el.style.fontWeight = spec.weight;
            el.style.letterSpacing = spec.tracking;
            el.style.color = spec.color;
            el.style.background = spec.bg;
            el.style.border = spec.border;
            el.style.borderRadius = spec.radius;
            el.style.padding = spec.pad;
            el.style.boxShadow = spec.shadow;
            el.style.textShadow = 'none';

            requestAnimationFrame(() => {
                const ew = el.offsetWidth || Math.round(fs * 6);
                el.style.left = Math.max(20, Math.round((w - ew) / 2)) + 'px';
                el.style.top = Math.max(20, Math.round(h * spec.topRatio)) + 'px';
                _refreshHandlesAndRender(el);
            });

            _commit('İlan etiketi eklendi');
        },

        highlightWord: function() {
            const el = _getActiveTextEl();
            if (!el) {
                _toast('Önce vurgulamak istediğiniz yazıyı seçin.', 'warning');
                return;
            }
            if (el.dataset && el.dataset.textWarpActive === 'true') {
                _toast('Kelime vurgusu düz 2D yazılarda uygulanır.', 'info');
                return;
            }
            const termInput = document.getElementById('textHighlightTerm');
            const colorInput = document.getElementById('textHighlightColor');
            const color = (colorInput && colorInput.value) ? colorInput.value : '#fde047';
            let term = (termInput && termInput.value) ? termInput.value.trim() : '';

            const plainText = (el.innerText || el.textContent || '').trim();
            if (!plainText) return;

            if (!term) {
                const numMatch = plainText.match(/[\d.,]+\s*(?:TL|₺|€|\$|M²|m²|%|\+\d)?/i);
                if (numMatch) {
                    term = numMatch[0].trim();
                } else {
                    const words = plainText.split(/\s+/);
                    term = words[words.length - 1] || '';
                }
                if (termInput && term) termInput.value = term;
            }
            if (!term) return;

            const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const re = new RegExp('(' + escaped + ')', 'gi');
            const safeHtml = plainText
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(re, `<span class="es-inline-highlight" style="color:${color};font-weight:900;">$1</span>`);

            el.innerHTML = safeHtml;
            _refreshHandlesAndRender(el);
            _commit('Metin içi vurgu uygulandı');
        },

        clearWordHighlight: function() {
            const el = _getActiveTextEl();
            if (!el || (el.dataset && el.dataset.textWarpActive === 'true')) return;
            const plain = (el.innerText || el.textContent || '').trim();
            el.textContent = plain;
            _refreshHandlesAndRender(el);
            _commit('Metin vurgusu kaldırıldı');
        },

        setScrimMode: function(mode) {
            _scrimMode = ['dark', 'frost', 'gold'].includes(mode) ? mode : 'dark';
            const tabs = document.getElementById('textScrimTabs');
            if (tabs) {
                tabs.querySelectorAll('.typo-cat-btn').forEach(b => {
                    b.classList.toggle('active', b.dataset.scrimMode === _scrimMode);
                });
            }
            const slider = document.getElementById('textScrimOpacity');
            if (slider && parseInt(slider.value || '0', 10) === 0) {
                slider.value = 65;
            }
            this.applyScrimFromUI();
        },

        applyScrimFromUI: function() {
            const slider = document.getElementById('textScrimOpacity');
            const valLbl = document.getElementById('textScrimOpacityVal');
            const op = slider ? (parseInt(slider.value || '0', 10) || 0) : 0;
            if (valLbl) valLbl.textContent = op + '%';

            const el = _getActiveTextEl();
            if (!el) return;

            if (op <= 0) {
                delete el.dataset.scrimMode;
                delete el.dataset.scrimOpacity;
                el.style.background = 'transparent';
                el.style.backdropFilter = '';
                el.style.webkitBackdropFilter = '';
                el.style.border = 'none';
                el.style.boxShadow = 'none';
                el.style.padding = el.dataset.preScrimPadding || '10px 16px';
                delete el.dataset.preScrimPadding;
                _refreshHandlesAndRender(el);
                return;
            }

            if (el.dataset.preScrimPadding === undefined) {
                el.dataset.preScrimPadding = el.style.padding || '10px 16px';
            }
            const cs = window.getComputedStyle(el);
            const fs = Math.max(20, parseFloat(el.style.fontSize || cs.fontSize) || 64);
            const padV = Math.max(16, Math.round(fs * 0.25));
            const padH = Math.max(36, Math.round(fs * 0.62));
            if (!el.classList.contains('custom-text-box') && el.dataset.textWarpActive !== 'true') {
                el.style.width = 'max-content';
                el.style.height = 'auto';
                el.style.maxWidth = 'none';
                el.style.boxSizing = 'content-box';
                el.style.textAlign = 'center';
            }

            const a = (op / 100).toFixed(2);
            el.dataset.scrimMode = _scrimMode;
            el.dataset.scrimOpacity = String(op);

            if (_scrimMode === 'frost') {
                el.style.background = `rgba(15, 23, 42, ${(op * 0.0055).toFixed(2)})`;
                el.style.backdropFilter = 'blur(10px)';
                el.style.webkitBackdropFilter = 'blur(10px)';
                el.style.border = '1px solid rgba(255, 255, 255, 0.28)';
                el.style.borderRadius = '12px';
                el.style.padding = `${padV}px ${padH}px`;
                el.style.boxShadow = '0 10px 26px rgba(0, 0, 0, 0.28)';
            } else if (_scrimMode === 'gold') {
                el.style.background = `rgba(15, 23, 42, ${a})`;
                el.style.backdropFilter = '';
                el.style.webkitBackdropFilter = '';
                el.style.border = '1.5px solid #f59e0b';
                el.style.borderRadius = '10px';
                el.style.padding = `${padV}px ${padH}px`;
                el.style.boxShadow = '0 10px 24px rgba(0, 0, 0, 0.35)';
            } else {
                el.style.background = `linear-gradient(180deg, rgba(2, 6, 23, ${a}) 0%, rgba(15, 23, 42, ${a}) 100%)`;
                el.style.backdropFilter = '';
                el.style.webkitBackdropFilter = '';
                el.style.border = 'none';
                el.style.borderRadius = '10px';
                el.style.padding = `${padV}px ${padH}px`;
                el.style.boxShadow = '0 10px 28px rgba(0, 0, 0, 0.36)';
            }
            _refreshHandlesAndRender(el);
            requestAnimationFrame(() => {
                if (window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
                    try { window.SaberEngine.updateTextSaberPositions(); } catch (e) {}
                }
            });
        },

        setLayerOrder: function(dir) {
            const el = _getActiveTextEl();
            if (!el) {
                _toast('Önce bir yazı ögesi seçin.', 'warning');
                return;
            }
            if (dir === 'front') {
                const nextZ = (typeof window.getNextCanvasElementZIndex === 'function')
                    ? window.getNextCanvasElementZIndex()
                    : ((parseInt(el.style.zIndex || '50', 10) || 50) + 10);
                el.dataset.layerZIndex = String(nextZ);
                el.style.setProperty('z-index', String(nextZ), 'important');
            } else {
                const lowZ = 12;
                el.dataset.layerZIndex = String(lowZ);
                el.style.setProperty('z-index', String(lowZ), 'important');
            }
            if (typeof window.renderLayers === 'function') window.renderLayers();
            _commit('Katman sırası değiştirildi');
        },

        alignActiveTextOnCanvas: function(pos) {
            const el = _getActiveTextEl();
            if (!el) {
                const eng = window.ThreeDEngine;
                if (eng && typeof eng.isActive === 'function' && eng.isActive() && typeof eng.alignElement === 'function') {
                    const posMap = { top: 'top-center', center: 'middle-center', bottom: 'bottom-center' };
                    eng.alignElement(null, posMap[pos] || 'middle-center');
                    return;
                }
                _toast('Hizalamak için bir yazı seçin.', 'warning');
                return;
            }
            const { w, h } = _getCanvasBox();
            const ew = el.offsetWidth || 240;
            const eh = el.offsetHeight || 70;
            const left = Math.max(16, Math.round((w - ew) / 2));
            let top = Math.round((h - eh) / 2);
            if (pos === 'top') top = Math.round(h * 0.07);
            else if (pos === 'bottom') top = Math.max(20, Math.round(h * 0.88 - eh));
            el.style.left = left + 'px';
            el.style.top = top + 'px';
            _refreshHandlesAndRender(el);
            _commit('Yazı hizalandı');
        },

        setStyleHubTab: function(tab) {
            const validTab = ['2d', '3d', 'fill'].includes(tab) ? tab : '2d';
            const tabs = document.getElementById('styleHubTabs');
            if (tabs) {
                tabs.querySelectorAll('.typo-cat-btn').forEach(b => {
                    b.classList.toggle('active', b.dataset.styleHub === validTab);
                });
            }
            const p2 = document.getElementById('styleHubPanel2d');
            const p3 = document.getElementById('styleHubPanel3d');
            const pf = document.getElementById('styleHubPanelFill');
            if (p2) {
                p2.style.display = validTab === '2d' ? 'block' : 'none';
                const sec = document.getElementById('sectionTypoPresets');
                if (sec && validTab === '2d') sec.style.display = 'block';
            }
            if (p3) p3.style.display = validTab === '3d' ? 'block' : 'none';
            if (pf) pf.style.display = validTab === 'fill' ? 'block' : 'none';
        },

        setPhotoMaskParam: function(axis, val) {
            const el = _getActiveTextEl();
            const num = parseInt(val, 10) || (axis === 'zoom' ? 100 : 0);
            if (axis === 'zoom') {
                const lbl = document.getElementById('photoMaskZoomVal');
                if (lbl) lbl.textContent = num + '%';
                if (el) el.dataset.photoMaskZoom = String(num);
            } else if (axis === 'x') {
                const lbl = document.getElementById('photoMaskOffsetXVal');
                if (lbl) lbl.textContent = num + '%';
                if (el) el.dataset.photoMaskX = String(num);
            } else if (axis === 'y') {
                const lbl = document.getElementById('photoMaskOffsetYVal');
                if (lbl) lbl.textContent = num + '%';
                if (el) el.dataset.photoMaskY = String(num);
            }
            if (el && el.dataset.textWarpMode === 'photomask' && window.TextProTools && typeof window.TextProTools.rerenderTextWarp === 'function') {
                window.TextProTools.rerenderTextWarp(el);
            }
        },

        syncFrom3D: function(el3d) {
            _syncQuickControlsFrom3D(el3d);
        }
    };

    window.TextStudioExtras = TextStudioExtras;

    window.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => {
            populateCategoryFilter();
            populateQuickFontSelect('all');
            TextStudioExtras.renderSavedStyles();
        }, 120);

        const cc = document.getElementById('canvas-container');
        if (cc) {
            cc.addEventListener('click', (e) => {
                const el = e.target.closest('.canvas-el');
                if (el) syncQuickControlsFromElement(el);
            });
        }

        // Tek aktif akordeon kuralı: Bir akordeon açılınca sekmedeki diğer açık akordeonları kapat
        const tabFont = document.getElementById('tab-font');
        if (tabFont) {
            tabFont.addEventListener('toggle', (e) => {
                const opened = e.target;
                if (!opened || opened.tagName !== 'DETAILS' || !opened.open) return;
                if (opened.id === 'accordionDetailsEdit') return;
                tabFont.querySelectorAll('details.advanced-font-details, details#elSettings').forEach(det => {
                    if (det !== opened && det.open) det.open = false;
                });
            }, true);
        }
    });
})(window);
