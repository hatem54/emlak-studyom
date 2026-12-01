/**
 * ============================================
 * EMLAK STÜDYOM - GÜVENLİ HARF İÇİ DOKU & GÖRSEL MOTORU
 * modules/text-fill-textures.js
 * ============================================
 * - Yalnızca güvenli raster görsel formatlarını (PNG, JPEG, WebP, GIF) kabul eder
 * - Boyut / bellek sınırı ile güvenli küçültme (max 960px) uygular
 * - 6 adet yerleşik yüksek çözünürlüklü yüzey deseni (Mermer, Ahşap, Fırçalı, Beton, Karbon, Mozaik) üretir
 */
(function(window) {
    'use strict';

    const SAFE_MIME_SET = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/pjpeg', 'image/webp', 'image/gif']);
    const SAFE_EXT_RE = /\.(png|jpe?g|webp|gif)$/i;
    const SAFE_DATAURL_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i;
    const MAX_FILE_BYTES = 12 * 1024 * 1024;
    const MAX_DATAURL_CHARS = 18000000;
    const MAX_IMAGE_DIM = 960;

    const _procCache = new Map();
    const _imgCache = new Map();

    function _boundCacheSet(map, key, val, limit) {
        if (map.size >= limit) {
            const firstKey = map.keys().next().value;
            if (firstKey !== undefined) map.delete(firstKey);
        }
        map.set(key, val);
    }

    function _mulberry32(seed) {
        let a = seed >>> 0;
        return function() {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function isSafeRasterDataUrl(url) {
        if (!url || typeof url !== 'string') return false;
        const trimmed = url.trim();
        return trimmed.length < MAX_DATAURL_CHARS && SAFE_DATAURL_RE.test(trimmed);
    }

    function _buildProceduralCanvas(key, c1, c2) {
        const size = 256;
        const cvs = document.createElement('canvas');
        cvs.width = size;
        cvs.height = size;
        const ctx = cvs.getContext('2d');
        const col1 = c1 || '#fde047';
        const col2 = c2 || '#d97706';
        const rnd = _mulberry32(key.split('').reduce((s, ch) => s + ch.charCodeAt(0) * 31, 1337));

        if (key === 'wood') {
            const g = ctx.createLinearGradient(0, 0, size, 0);
            g.addColorStop(0, '#92400e');
            g.addColorStop(0.35, '#b45309');
            g.addColorStop(0.7, '#78350f');
            g.addColorStop(1, '#92400e');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, size, size);
            for (let i = 0; i < 42; i++) {
                const y = (i / 42) * size;
                ctx.strokeStyle = i % 3 === 0 ? 'rgba(69, 26, 3, 0.42)' : 'rgba(254, 243, 199, 0.14)';
                ctx.lineWidth = 1 + rnd() * 2.2;
                ctx.beginPath();
                ctx.moveTo(0, y);
                for (let x = 0; x <= size; x += 32) {
                    ctx.lineTo(x, y + Math.sin(x * 0.04 + i) * 4);
                }
                ctx.stroke();
            }
        } else if (key === 'brushed') {
            const g = ctx.createLinearGradient(0, 0, size, size);
            g.addColorStop(0, '#cbd5e1');
            g.addColorStop(0.28, '#f8fafc');
            g.addColorStop(0.52, '#94a3b8');
            g.addColorStop(0.78, '#e2e8f0');
            g.addColorStop(1, '#64748b');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, size, size);
            for (let i = 0; i < 160; i++) {
                const y = rnd() * size;
                ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.34)' : 'rgba(15,23,42,0.12)';
                ctx.lineWidth = 0.8 + rnd() * 1.1;
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(size, y + (rnd() - 0.5) * 2);
                ctx.stroke();
            }
        } else if (key === 'concrete') {
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(0, 0, size, size);
            const g = ctx.createRadialGradient(size * 0.4, size * 0.35, 16, size * 0.5, size * 0.5, size * 0.8);
            g.addColorStop(0, 'rgba(226, 232, 240, 0.55)');
            g.addColorStop(1, 'rgba(51, 65, 85, 0.45)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, size, size);
            for (let i = 0; i < 550; i++) {
                const x = rnd() * size;
                const y = rnd() * size;
                const r = 0.8 + rnd() * 2.1;
                ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)';
                ctx.fillRect(x, y, r, r);
            }
        } else if (key === 'carbon') {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, size, size);
            const step = 16;
            for (let y = 0; y < size; y += step) {
                for (let x = 0; x < size; x += step) {
                    const odd = ((x / step + y / step) % 2) === 0;
                    const cg = ctx.createLinearGradient(x, y, x + step, y + step);
                    cg.addColorStop(0, odd ? '#334155' : '#1e293b');
                    cg.addColorStop(0.5, odd ? '#475569' : '#0f172a');
                    cg.addColorStop(1, odd ? '#1e293b' : '#334155');
                    ctx.fillStyle = cg;
                    ctx.fillRect(x, y, step - 1, step - 1);
                }
            }
        } else if (key === 'mosaic') {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(0, 0, size, size);
            const cell = 32;
            const palette = [col1, col2, '#0ea5e9', '#1e293b', '#e2e8f0'];
            for (let y = 0; y < size; y += cell) {
                for (let x = 0; x < size; x += cell) {
                    ctx.fillStyle = palette[Math.floor(rnd() * palette.length)];
                    ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
                    ctx.fillStyle = 'rgba(255,255,255,0.18)';
                    ctx.beginPath();
                    ctx.moveTo(x + 1, y + 1);
                    ctx.lineTo(x + cell - 1, y + 1);
                    ctx.lineTo(x + 1, y + cell - 1);
                    ctx.closePath();
                    ctx.fill();
                }
            }
        } else {
            // marble (varsayılan: lüks beyaz & altın damarlı mermer)
            const g = ctx.createLinearGradient(0, 0, size, size);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.5, '#f1f5f9');
            g.addColorStop(1, '#e2e8f0');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, size, size);
            for (let v = 0; v < 9; v++) {
                ctx.beginPath();
                let vx = rnd() * size;
                let vy = 0;
                ctx.moveTo(vx, vy);
                while (vy < size) {
                    vy += 18;
                    vx += (rnd() - 0.42) * 34;
                    ctx.lineTo(vx, vy);
                }
                ctx.strokeStyle = v % 3 === 0 ? 'rgba(217, 119, 6, 0.55)' : 'rgba(100, 116, 139, 0.35)';
                ctx.lineWidth = v % 3 === 0 ? 2.2 : 1.2;
                ctx.stroke();
            }
        }

        return { canvas: cvs, dataUrl: cvs.toDataURL('image/png'), isUploadedImage: false };
    }

    function resolveFillSource(opts, onAsyncReady) {
        const cfg = opts || {};
        const customUrl = cfg.customImageDataUrl || cfg.imageDataUrl || '';
        if (customUrl && isSafeRasterDataUrl(customUrl)) {
            if (_imgCache.has(customUrl)) {
                return _imgCache.get(customUrl);
            }
            const img = new Image();
            img.onload = () => {
                const iw = img.naturalWidth || 256;
                const ih = img.naturalHeight || 256;
                const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(iw, ih));
                const cw = Math.max(16, Math.round(iw * scale));
                const ch = Math.max(16, Math.round(ih * scale));
                const cvs = document.createElement('canvas');
                cvs.width = cw;
                cvs.height = ch;
                cvs.getContext('2d').drawImage(img, 0, 0, cw, ch);
                const entry = { canvas: cvs, dataUrl: customUrl, isUploadedImage: true };
                _boundCacheSet(_imgCache, customUrl, entry, 12);
                if (typeof onAsyncReady === 'function') onAsyncReady(entry);
            };
            img.src = customUrl;
            return null;
        }

        const key = cfg.textureKey || 'marble';
        const c1 = cfg.c1 || '#fde047';
        const c2 = cfg.c2 || '#d97706';
        const cacheKey = key === 'mosaic' ? `${key}_${c1}_${c2}` : key;
        if (_procCache.has(cacheKey)) {
            return _procCache.get(cacheKey);
        }
        const entry = _buildProceduralCanvas(key, c1, c2);
        _boundCacheSet(_procCache, cacheKey, entry, 32);
        return entry;
    }

    function _getTarget2DText() {
        const sel = (typeof window.selectedEl !== 'undefined' && window.selectedEl && window.selectedEl.isConnected)
            ? window.selectedEl
            : null;
        const target = sel || document.querySelector('#canvas-container .canvas-el.el-selected, #canvas-container .canvas-el.selected');
        if (!target || target.id === 'photo-layer') return null;
        if (target.classList && (target.classList.contains('tb-image-frame') || target.classList.contains('callout-wrap'))) return null;
        if (
            (target.classList && (
                target.classList.contains('custom-text-el') ||
                target.classList.contains('custom-text-box') ||
                target.classList.contains('neon-text-el') ||
                target.classList.contains('editable-text')
            )) ||
            target.id === 'elBadge' ||
            target.id === 'elPrice'
        ) {
            return target;
        }
        return null;
    }

    function _notifyError(msg) {
        if (typeof window.showAppToast === 'function') window.showAppToast(msg, 'warning', 3000);
        else if (typeof window.showToast === 'function') window.showToast(msg, 'warning');
    }

    function _applyUploadedDataUrl(safeDataUrl, cvs) {
        _boundCacheSet(_imgCache, safeDataUrl, { canvas: cvs, dataUrl: safeDataUrl, isUploadedImage: true }, 12);
        const el2d = _getTarget2DText();
        const eng = window.ThreeDEngine;
        const is3DSelected = !!(eng && typeof eng.isActive === 'function' && eng.isActive() &&
            typeof eng.isSelected === 'function' && eng.isSelected() &&
            typeof eng.getActiveElement === 'function');
        const el3d = (!el2d && is3DSelected) ? eng.getActiveElement() : null;

        if (!el2d && !el3d) {
            _notifyError('Önce tuvalden bir yazı seçin.');
            return;
        }

        if (el2d) {
            el2d.dataset.customTextureImage = safeDataUrl;
            delete el2d.dataset.customTextureKey;
            el2d.dataset.customFillMode = 'texture';
            if (!el2d.dataset.customImgZoom) el2d.dataset.customImgZoom = '100';
            if (!el2d.dataset.customImgX) el2d.dataset.customImgX = '0';
            if (!el2d.dataset.customImgY) el2d.dataset.customImgY = '0';
            // Açık renkli fotoğraflarda harf çerçevesinin kaybolmaması için varsayılan net ince kontur ver
            if (!el2d.dataset.customStrokeWidth || parseFloat(el2d.dataset.customStrokeWidth) === 0) {
                el2d.dataset.customStrokeWidth = '2';
                if (!el2d.dataset.customStrokeColor) el2d.dataset.customStrokeColor = '#0f172a';
                const swIn = document.getElementById('customTextStrokeW');
                const swVal = document.getElementById('customTextStrokeWVal');
                if (swIn) swIn.value = '2';
                if (swVal) swVal.textContent = '2px';
            }
        }
        if (el3d) {
            el3d.customFill = Object.assign({}, el3d.customFill || {}, { mode: 'texture', imageDataUrl: safeDataUrl, textureKey: '' });
        }
        if (window.TextProTools && typeof window.TextProTools.setCustomFillMode === 'function') {
            window.TextProTools.setCustomFillMode('texture');
        }
        TextFillTextures.syncQuickPanelUI(el2d || null);
        TextFillTextures.toggleImagePanel(true);
        if (typeof window.saveState === 'function') window.saveState();
        if (typeof window.recordHistory === 'function') window.recordHistory('Yazı içi görsel uygulandı');
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    }

    const TextFillTextures = {
        isSafeRasterDataUrl: isSafeRasterDataUrl,
        resolveFillSource: resolveFillSource,

        toggleImagePanel: function(forceOpen) {
            const panel = document.getElementById('textImageFillQuickPanel');
            const btn = document.getElementById('btnTextImageFill');
            if (!panel) return;
            const nextOpen = (typeof forceOpen === 'boolean') ? forceOpen : (panel.style.display === 'none' || !panel.style.display);
            panel.style.display = nextOpen ? 'block' : 'none';
            if (btn) btn.classList.toggle('active', nextOpen);
            if (nextOpen) {
                this.syncQuickPanelUI(_getTarget2DText());
            }
        },

        syncQuickPanelUI: function(el) {
            let target = el || _getTarget2DText();
            let hasImg = !!(target && target.dataset && target.dataset.customTextureImage);
            if (!target) {
                const eng = window.ThreeDEngine;
                if (eng && typeof eng.isActive === 'function' && eng.isActive() && typeof eng.getActiveElement === 'function') {
                    const el3d = eng.getActiveElement();
                    if (el3d && el3d.customFill && el3d.customFill.imageDataUrl) {
                        hasImg = true;
                    }
                }
            }
            const pickBtn = document.getElementById('btnTextImgPick');
            const pickLbl = document.getElementById('btnTextImgPickLabel');
            const pickIcon = pickBtn ? pickBtn.querySelector('i') : null;
            const delBtn = document.getElementById('btnTextImgDelete');
            if (pickLbl) pickLbl.textContent = hasImg ? 'Değiştir' : 'Görsel Seç';
            if (pickIcon) pickIcon.className = hasImg ? 'fa-solid fa-arrows-rotate' : 'fa-solid fa-upload';
            if (delBtn) delBtn.style.display = hasImg ? 'inline-flex' : 'none';

            const zoom = (target && target.dataset && target.dataset.customImgZoom) ? parseInt(target.dataset.customImgZoom, 10) : 100;
            const ox = (target && target.dataset && target.dataset.customImgX) ? parseInt(target.dataset.customImgX, 10) : 0;
            const oy = (target && target.dataset && target.dataset.customImgY) ? parseInt(target.dataset.customImgY, 10) : 0;
            const sw = (target && target.dataset && target.dataset.customStrokeWidth !== undefined) ? parseFloat(target.dataset.customStrokeWidth) : 2;
            const sc = (target && target.dataset && target.dataset.customStrokeColor) || '#0f172a';

            const setSlider = (id, lblId, val, suffix) => {
                const inp = document.getElementById(id);
                const lbl = document.getElementById(lblId);
                if (inp) inp.value = String(val);
                if (lbl) lbl.textContent = val + suffix;
            };
            setSlider('txtFillImgZoom', 'txtFillImgZoomVal', zoom, '%');
            setSlider('txtFillImgX', 'txtFillImgXVal', ox, '%');
            setSlider('txtFillImgY', 'txtFillImgYVal', oy, '%');
            setSlider('txtFillImgStroke', 'txtFillImgStrokeVal', sw, 'px');
            const scInp = document.getElementById('txtFillImgStrokeColor');
            if (scInp) scInp.value = sc;
        },

        setImageParam: function(axis, val) {
            const el2d = _getTarget2DText();
            if (!el2d) return;
            if (axis === 'zoom') {
                const v = Math.max(25, Math.min(400, parseInt(val, 10) || 100));
                el2d.dataset.customImgZoom = String(v);
                const lbl = document.getElementById('txtFillImgZoomVal');
                if (lbl) lbl.textContent = v + '%';
            } else if (axis === 'x') {
                const v = Math.max(-50, Math.min(50, parseInt(val, 10) || 0));
                el2d.dataset.customImgX = String(v);
                const lbl = document.getElementById('txtFillImgXVal');
                if (lbl) lbl.textContent = v + '%';
            } else if (axis === 'y') {
                const v = Math.max(-50, Math.min(50, parseInt(val, 10) || 0));
                el2d.dataset.customImgY = String(v);
                const lbl = document.getElementById('txtFillImgYVal');
                if (lbl) lbl.textContent = v + '%';
            } else if (axis === 'strokeWidth') {
                const v = Math.max(0, Math.min(12, parseFloat(val) || 0));
                el2d.dataset.customStrokeWidth = String(v);
                const lbl = document.getElementById('txtFillImgStrokeVal');
                if (lbl) lbl.textContent = v + 'px';
                const swMain = document.getElementById('customTextStrokeW');
                const swMainLbl = document.getElementById('customTextStrokeWVal');
                if (swMain) swMain.value = String(v);
                if (swMainLbl) swMainLbl.textContent = v + 'px';
            } else if (axis === 'strokeColor') {
                el2d.dataset.customStrokeColor = val || '#0f172a';
                const scMain = document.getElementById('customTextStrokeC');
                if (scMain) scMain.value = el2d.dataset.customStrokeColor;
            }
            if (el2d.dataset.textWarpActive === 'true' && window.TextProTools && typeof window.TextProTools.rerenderTextWarp === 'function') {
                window.TextProTools.rerenderTextWarp(el2d);
            } else if (window.TextProTools && typeof window.TextProTools.applyCustomFillFromUI === 'function') {
                window.TextProTools.applyCustomFillFromUI();
            }
        },

        clearImageOnly: function() {
            const el2d = _getTarget2DText();
            if (el2d) {
                delete el2d.dataset.customTextureImage;
                delete el2d.dataset.customImgZoom;
                delete el2d.dataset.customImgX;
                delete el2d.dataset.customImgY;
                if (el2d.dataset.customTextureKey) {
                    if (el2d.dataset.textWarpActive === 'true' && window.TextProTools) window.TextProTools.rerenderTextWarp(el2d);
                    else if (window.TextProTools) window.TextProTools.applyCustomFillFromUI();
                } else {
                    delete el2d.dataset.customFillMode;
                    delete el2d.dataset.customStrokeWidth;
                    delete el2d.dataset.customStrokeColor;
                    delete el2d.dataset.preWarpStroke;
                    if (el2d.dataset.textWarpActive === 'true' && window.TextProTools) {
                        el2d.dataset.preWarpColor = '#0f172a';
                        window.TextProTools.rerenderTextWarp(el2d);
                    } else if (typeof window.applyTypographyStyle === 'function') {
                        window.applyTypographyStyle('clean', el2d);
                    }
                }
            }
            const eng = window.ThreeDEngine;
            if (eng && typeof eng.isActive === 'function' && eng.isActive() && typeof eng.getActiveElement === 'function') {
                const el3d = eng.getActiveElement();
                if (el3d && el3d.customFill) {
                    el3d.customFill = null;
                    if (typeof eng.recreateContentMeshes === 'function') eng.recreateContentMeshes(el3d);
                    if (typeof eng.requestRender === 'function') eng.requestRender();
                }
            }
            this.syncQuickPanelUI(el2d || null);
            if (typeof window.recordHistory === 'function') window.recordHistory('Yazı içi görsel silindi');
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        },

        applyTexturePreset: function(key) {
            const validKey = ['marble', 'wood', 'brushed', 'concrete', 'carbon', 'mosaic'].includes(key) ? key : 'marble';
            const grid = document.getElementById('customFillTextureGrid');
            if (grid) {
                grid.querySelectorAll('.btn-action').forEach(btn => {
                    btn.classList.toggle('active', btn.dataset.texKey === validKey);
                });
            }
            const el2d = _getTarget2DText();
            if (el2d) {
                delete el2d.dataset.customTextureImage;
                el2d.dataset.customTextureKey = validKey;
                el2d.dataset.customFillMode = 'texture';
            }
            const eng = window.ThreeDEngine;
            if (eng && typeof eng.isActive === 'function' && eng.isActive() && typeof eng.getActiveElement === 'function') {
                const el3d = eng.getActiveElement();
                if (el3d) {
                    el3d.customFill = Object.assign({}, el3d.customFill || {}, { mode: 'texture', textureKey: validKey, imageDataUrl: '' });
                }
            }
            if (window.TextProTools && typeof window.TextProTools.setCustomFillMode === 'function') {
                window.TextProTools.setCustomFillMode('texture');
            }
            if (typeof window.recordHistory === 'function') window.recordHistory('Yazı içi doku uygulandı');
        },

        triggerUpload: function() {
            const input = document.getElementById('customTextTextureUploadInput');
            if (input) {
                input.value = '';
                input.click();
            }
        },

        handleFileSelected: function(fileList) {
            const file = fileList && fileList[0];
            if (!file) return;
            const mime = (file.type || '').toLowerCase();
            const hasValidMime = SAFE_MIME_SET.has(mime) || (!mime && SAFE_EXT_RE.test(file.name || ''));
            if (!hasValidMime) {
                _notifyError('Yalnızca PNG, JPG, WebP veya GIF görselleri desteklenir.');
                return;
            }
            if (file.size > MAX_FILE_BYTES) {
                _notifyError('Görsel boyutu en fazla 12 MB olabilir.');
                return;
            }

            const processLoadedImage = (img, cleanupUrl) => {
                if (cleanupUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
                    try { URL.revokeObjectURL(cleanupUrl); } catch (e) {}
                }
                const iw = img.naturalWidth || img.width || 0;
                const ih = img.naturalHeight || img.height || 0;
                if (!iw || !ih) {
                    _notifyError('Görsel boyutları okunamadı.');
                    return;
                }
                const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(iw, ih));
                const cw = Math.max(16, Math.round(iw * scale));
                const ch = Math.max(16, Math.round(ih * scale));
                const cvs = document.createElement('canvas');
                cvs.width = cw;
                cvs.height = ch;
                cvs.getContext('2d').drawImage(img, 0, 0, cw, ch);

                const isOpaqueType = (mime === 'image/jpeg' || mime === 'image/jpg' || mime === 'image/pjpeg' || /\.jpe?g$/i.test(file.name || ''));
                let normalizedUrl = isOpaqueType ? cvs.toDataURL('image/jpeg', 0.92) : cvs.toDataURL('image/webp', 0.90);
                if (!isSafeRasterDataUrl(normalizedUrl)) {
                    normalizedUrl = cvs.toDataURL('image/png');
                }
                if (!isSafeRasterDataUrl(normalizedUrl)) {
                    normalizedUrl = cvs.toDataURL('image/jpeg', 0.85);
                }
                if (!isSafeRasterDataUrl(normalizedUrl)) {
                    _notifyError('Görsel işlenemedi. Lütfen daha küçük bir dosya deneyin.');
                    return;
                }
                _applyUploadedDataUrl(normalizedUrl, cvs);
            };

            if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
                const objUrl = URL.createObjectURL(file);
                const img = new Image();
                img.onload = () => processLoadedImage(img, objUrl);
                img.onerror = () => {
                    try { URL.revokeObjectURL(objUrl); } catch (e) {}
                    _notifyError('Görsel okunamadı.');
                };
                img.src = objUrl;
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                const rawUrl = String(reader.result || '');
                if (!isSafeRasterDataUrl(rawUrl)) {
                    _notifyError('Geçersiz görsel formatı.');
                    return;
                }
                const img = new Image();
                img.onload = () => processLoadedImage(img, null);
                img.onerror = () => _notifyError('Görsel okunamadı.');
                img.src = rawUrl;
            };
            reader.onerror = () => _notifyError('Dosya okunamadı.');
            reader.readAsDataURL(file);
        },

        clearTexture: function() {
            const el2d = _getTarget2DText();
            if (el2d) {
                delete el2d.dataset.customTextureImage;
                delete el2d.dataset.customTextureKey;
                delete el2d.dataset.customImgZoom;
                delete el2d.dataset.customImgX;
                delete el2d.dataset.customImgY;
            }
            const eng = window.ThreeDEngine;
            if (eng && typeof eng.isActive === 'function' && eng.isActive() && typeof eng.getActiveElement === 'function') {
                const el3d = eng.getActiveElement();
                if (el3d) el3d.customFill = null;
            }
            if (window.TextProTools && typeof window.TextProTools.resetCustomFill === 'function') {
                window.TextProTools.resetCustomFill();
            }
            this.syncQuickPanelUI(el2d || null);
        }
    };

    window.TextFillTextures = TextFillTextures;
})(window);
