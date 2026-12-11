/* ============================================================
   canva.js "” v14.3
   ✅ Çoklu format desteği
   ✅ Fotoğraflar tuval dışına taşmaz (cover mode)
   ✅ Beyaz/renkli paneller fotoğrafı kesin gizler (z-index düzeltmesi)
============================================================ */

// ========== YARDIMCI: Mevcut canvas boyutunu al ==========
function getCanvasSize(){
    return {
        w: parseInt(canvasEl.style.width) || 1920,
        h: parseInt(canvasEl.style.height) || 1080
    };
}

// ========== YARDIMCI: Referans boyuta göre koordinat ölçekle ==========
let _customTplBaseW = 1920;
let _customTplBaseH = 1080;
function scaleX(v){ return (v / (_customTplBaseW || 1920)) * getCanvasSize().w; }
function scaleY(v){ return (v / (_customTplBaseH || 1080)) * getCanvasSize().h; }
function scaleSize(v){
    const size = getCanvasSize();
    const baseW = _customTplBaseW || 1920;
    const baseH = _customTplBaseH || 1080;
    if (typeof window.canvaScaleFont === 'function') {
        let res = window.canvaScaleFont(v, size.w, size.h, baseW, baseH);
        const isMob = window.innerWidth <= 768 || (typeof window.isMobileDevice === 'function' && window.isMobileDevice());
        if (isMob && v <= 32) res = Math.max(res, 18);
        return res;
    }
    const geom = Math.sqrt((size.w / baseW) * (size.h / baseH));
    const scale = Math.max(0.72, Math.min(1.05, geom));
    return v * scale;
}

// ========== CANVA PANEL EKLEYİCİ (Ölçekli) ==========
function addCanvaPanel(left, top, width, height, bg, radius, border, shadow, extraStyle){
    const el = document.createElement('div');
    el.className = 'draggable canvas-el canva-panel';
    el.dataset.label = 'Canva Panel/Çerçeve';
    el.dataset.defaultFont = '0';
    el.dataset.rotation = '0';
    el.dataset.shadowVal = '0';
    el.dataset.blurVal = '0';
    el.dataset.storedBgHex = '#0f172a';
    el.dataset.storedBgOpacity = '85';
    el.dataset.storedBorderColor = '#38bdf8';
    el.dataset.storedBorderWidth = '0';
    el.style.position = 'absolute';
    el.style.left = scaleX(left) + 'px';
    el.style.top = scaleY(top) + 'px';
    el.style.width = scaleX(width) + 'px';
    el.style.height = scaleY(height) + 'px';
    const size = getCanvasSize();
    const uiScale = Math.max(1.0, Math.sqrt((size.w / 1920) * (size.h / 1080)));
    el.style.background = bg;
    el.style.borderRadius = Math.round((radius || 0) * uiScale) + 'px';
    if(border) el.style.border = border;
    if(shadow) el.style.boxShadow = shadow;
    if(extraStyle) Object.keys(extraStyle).forEach(k => el.style[k] = extraStyle[k]);
    if (el.style.pointerEvents === 'none') {
        el.dataset.decorative = '1';
    } else {
        el.style.pointerEvents = 'auto';
    }
    el.style.zIndex = '7';
    const cvrBase = document.querySelector('.cvr-base');
    if (cvrBase) cvrBase.appendChild(el);
    else uiLayer.appendChild(el);
    bindDrag(el);
    canvaOverlays.push(el);
    return el;
}

// ========== CANVA METİN EKLEYİCİ (Ölçekli) ==========
function addCanvaItem(content, left, top, fontSize, color, bg, radius, padding, width, align){
    const el = document.createElement('div');
    el.className = 'draggable canvas-el canva-generated';
    el.dataset.label = 'Canva Ögesi';
    el.dataset.defaultFont = String(fontSize);
    el.dataset.rotation = '0';
    el.dataset.shadowVal = '0';
    el.dataset.blurVal = '0';
    el.dataset.storedBgHex = bg.startsWith('#') ? bg : '#0f172a';
    el.dataset.storedBgOpacity = bg === 'transparent' ? '0' : '85';
    el.dataset.storedBorderColor = '#38bdf8';
    el.dataset.storedBorderWidth = '0';
    el.style.position = 'absolute';
    el.style.left = scaleX(left) + 'px';
    el.style.top = scaleY(top) + 'px';
    el.style.fontSize = scaleSize(fontSize) + 'px';
    el.style.color = color;
    if (bg === 'transparent' || bg === 'none' || bg === '') {
        // HACK: html2canvas has a nasty bug where 100% transparent elements placed over a 
        // semi-transparent parent will cause the parent background to render twice inside the child bounds!
        // We use an invisible 1% opacity color to trick html2canvas into NOT doing this punch-through.
        el.style.background = 'transparent';
    } else {
        el.style.background = bg;
    }
    const size = getCanvasSize();
    const uiScale = Math.max(1.0, Math.sqrt((size.w / 1920) * (size.h / 1080)));
    el.style.borderRadius = Math.round((radius || 0) * uiScale) + 'px';
    const padPx = Math.round((padding || 0) * uiScale);
    el.style.padding = padPx + 'px ' + Math.round(padPx * 1.4) + 'px';
    if(width) el.style.width = scaleX(width) + 'px';
    if(align) el.style.textAlign = align;
    el.style.zIndex = '25';
    el.style.pointerEvents = 'auto';
    el.style.fontFamily = currentFont;
    el.style.fontWeight = '700';
    el.style.lineHeight = '1.4';
    if(content.includes('<div')) el.innerHTML = content;
    else el.textContent = content;
    const cvrBase = document.querySelector('.cvr-base');
    if (cvrBase) cvrBase.appendChild(el);
    else uiLayer.appendChild(el);
    bindDrag(el);
    enableInlineEdit(el);
    canvaOverlays.push(el);
    return el;
}

function _elitInit(){
    const container = document.getElementById('tpl-content-elit');
    if(!container) {
        setTimeout(_elitInit, 500);
        return;
    }
    
    container.innerHTML = '<div class="canva-tpl-grid" id="canvaTplGrid"></div>';
    buildCanvaCards();
}

// ========== CANVA KART OLUŞTUR ==========
function buildCanvaCards(){
    const grid = $('canvaTplGrid');
    if(!grid) return;
    grid.innerHTML = '';
    CANVA_CARDS.forEach((c, idx) => {
        const card = window.createTemplateCard ? window.createTemplateCard(c, idx, 'Elit', (id) => {
            activeCanvaId = id;
            window.activeCanvaId = id;
            buildCanvaRender();
        }) : null;
        if(card) grid.appendChild(card);
    });
}

// ========== DİNAMİK ÖZEL ŞABLON MOTORU (CUSTOM TEMPLATE ENGINE) ==========
window.activeCustomTemplateData = null;
window.customSlotImages = window.customSlotImages || {};

function _applyCustomSlotImage(slotIdx, dataUrl) {
    if (!dataUrl) return;
    if (!window.customSlotImages) window.customSlotImages = {};
    window.customSlotImages[slotIdx] = dataUrl;

    if (slotIdx === 0 && !uploadedImgUrl) {
        uploadedImgUrl = dataUrl;
        window.uploadedImgUrl = dataUrl;
    }

    const panel = document.querySelector(`.photo-panel[data-slot-idx="${slotIdx}"]`);
    if (panel) {
        const x = $('photoXCtrl') ? $('photoXCtrl').value : 50;
        const y = $('photoYCtrl') ? $('photoYCtrl').value : 50;
        panel._nativeImg = null;
        panel._nativeImgSrc = null;
        panel.dataset.savedBg = `url('${dataUrl}')`;
        panel.dataset.hasSlotImage = '1';
        const innerZoom = panel.querySelector('.photo-inner-zoom');
        if (innerZoom) {
            innerZoom.style.backgroundImage = `url('${dataUrl}')`;
            panel.style.backgroundImage = 'none';
        } else {
            panel.style.backgroundImage = `url('${dataUrl}')`;
            panel.style.backgroundSize = 'cover';
            panel.style.backgroundPosition = `${x}% ${y}%`;
        }
        if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(panel);
        if (typeof applyPhotoFilters === 'function') applyPhotoFilters();
        if (typeof requestPhotoRepaint === 'function') requestPhotoRepaint();
    }

    if (typeof window.saveState === 'function') window.saveState();
}

function _bindCustomPhotoPanel(panel) {
    if (!panel) return;
    if (typeof _preparePhoto === 'function') _preparePhoto(panel);
    if (typeof enablePhotoDrag === 'function') enablePhotoDrag(panel);
    if (panel.dataset.customSlotBound === '1') return;
    panel.dataset.customSlotBound = '1';

    panel.addEventListener('dblclick', (e) => {
        if (e.target && e.target.closest && e.target.closest('.draggable, .canva-generated, .canva-panel, .editable-text')) return;
        e.preventDefault();
        e.stopPropagation();
        panel.dataset.zpScale = '1';
        panel.dataset.zpX = '0';
        panel.dataset.zpY = '0';
        delete panel.dataset.sX;
        delete panel.dataset.sY;
        if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(panel);
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    });

    panel.addEventListener('dragover', (e) => {
        if (e.dataTransfer && e.dataTransfer.types && Array.from(e.dataTransfer.types).includes('Files')) {
            e.preventDefault();
            e.stopPropagation();
        }
    });

    panel.addEventListener('drop', (e) => {
        const files = e.dataTransfer && e.dataTransfer.files;
        if (!files || !files.length) return;
        const file = files[0];
        if (!file.type || !file.type.startsWith('image/')) return;
        e.preventDefault();
        e.stopPropagation();
        const slotIdx = parseInt(panel.dataset.slotIdx, 10) || 0;
        const reader = new FileReader();
        reader.onload = (evt) => _applyCustomSlotImage(slotIdx, evt.target.result);
        reader.readAsDataURL(file);
    });
}

window.changeCustomSlotPhoto = function(slotIdx, forceOpen) {
    if (!forceOpen && (window._isPhotoDragging || window._photoPanRecentlyMoved)) return;
    let picker = document.getElementById('customSlotPhotoPicker');
    if (!picker) {
        picker = document.createElement('input');
        picker.type = 'file';
        picker.id = 'customSlotPhotoPicker';
        picker.accept = 'image/*';
        picker.style.display = 'none';
        document.body.appendChild(picker);
    }
    
    picker.onchange = function(e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            alert('Lütfen geçerli bir görsel dosyası seçin.');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(evt) {
            _applyCustomSlotImage(slotIdx, evt.target.result);
        };
        reader.readAsDataURL(file);
        picker.value = '';
    };
    
    picker.click();
};

function formatRadiusCss(r) {
    if (r === undefined || r === null || r === '') return '0px';
    if (typeof r === 'number' || /^-?\d+(\.\d+)?$/.test(String(r).trim())) {
        return Math.round(scaleSize(Number(r))) + 'px';
    }
    return String(r);
}

function renderCustomDynamicTemplate(tplData) {
    if (!tplData) return;
    window.activeCustomTemplateData = tplData;
    _customTplBaseW = Number(tplData.uploadedImgW) || 1920;
    _customTplBaseH = Number(tplData.uploadedImgH) || 1080;

    if (window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
        window.CanvasEmptyState.dismiss();
    } else {
        const es = document.getElementById('canvasEmptyState');
        if (es) { es.classList.add('is-hidden'); es.style.display = 'none'; }
    }

    try {
        if(typeof _kolajTemizle === 'function') _kolajTemizle();
        
        // Sadece şablonun oluşturduğu eski elementleri sil
        document.querySelectorAll('.canva-generated, .canva-panel').forEach(el => {
            if(el.parentNode) el.remove();
            if(typeof canvaOverlays !== 'undefined') {
                const idx = canvaOverlays.indexOf(el);
                if(idx > -1) canvaOverlays.splice(idx, 1);
            }
        });

        document.querySelectorAll('.normal-el').forEach(el => el.style.display = 'none');
        document.querySelectorAll('.template-btn').forEach(b => b.classList.remove('active'));
        isCanvaMode = true;
        activeCanvaId = 'custom';

        const pLayerEl = (typeof photoLayer !== 'undefined' && photoLayer) ? photoLayer : document.getElementById('photo-layer');
        const crLayerEl = (typeof canvaRenderLayer !== 'undefined' && canvaRenderLayer) ? canvaRenderLayer : document.getElementById('canva-render-layer');
        if (pLayerEl) pLayerEl.style.display = 'none';
        if (crLayerEl) crLayerEl.style.display = 'block';
        else return;

        const canvasSize = getCanvasSize();
        const x = $('photoXCtrl') ? $('photoXCtrl').value : 50;
        const y = $('photoYCtrl') ? $('photoYCtrl').value : 50;

        const canvasBg = (tplData.canvas && tplData.canvas.background) ? tplData.canvas.background : '#0b0f19';

        let baseHtml = `<div class="cvr-base cvr-custom" style="width:100%;height:100%;position:relative;overflow:hidden;background:${canvasBg}">`;

        // 1. Fotoğraf Bölgeleri (photoSlots[] veya photoSlot)
        if (Array.isArray(tplData.photoSlots) && tplData.photoSlots.length > 0) {
            tplData.photoSlots.forEach((ps, idx) => {
                const pLeft = scaleX(ps.left || 0);
                const pTop = scaleY(ps.top || 0);
                const pWidth = scaleX(ps.width || _customTplBaseW);
                const pHeight = scaleY(ps.height || _customTplBaseH);
                const pRadius = formatRadiusCss(ps.radius);
                const pBorder = ps.border || 'none';
                const pShadow = ps.shadow || 'none';
                const pZIndex = ps.zIndex ? `z-index:${ps.zIndex};` : '';

                let slotImg = '';
                if (window.customSlotImages && window.customSlotImages[idx]) {
                    slotImg = window.customSlotImages[idx];
                } else if (ps.photoUrl) {
                    slotImg = ps.photoUrl;
                } else if (uploadedImgUrl) {
                    slotImg = uploadedImgUrl;
                } else {
                    const fallbackList = ['assets/luxury_villa.jpg', 'assets/horizontal_interior.jpg', 'assets/bodrum_luxury_villa.jpg'];
                    slotImg = fallbackList[idx % fallbackList.length];
                }

                const slotBg = `background-image:url('${slotImg}');background-size:cover;background-position:${x}% ${y}%;background-repeat:no-repeat;`;
                const slotTitle = ps.title || `Fotoğraf Yuvası #${idx+1} (Sağ tıkla değiştir)`;

                baseHtml += `
                    <div class="photo-panel" data-slot-idx="${idx}" data-has-slot-image="1" title="${slotTitle}" style="width:${pWidth}px;height:${pHeight}px;position:absolute;left:${pLeft}px;top:${pTop}px;border-radius:${pRadius};border:${pBorder};box-shadow:${pShadow};overflow:hidden;${slotBg}${pZIndex}"></div>
                `;
            });
        } else if (tplData.photoSlot) {
            const ps = tplData.photoSlot;
            const pLeft = scaleX(ps.left || 0);
            const pTop = scaleY(ps.top || 0);
            const pWidth = scaleX(ps.width || _customTplBaseW);
            const pHeight = scaleY(ps.height || _customTplBaseH);
            const pRadius = formatRadiusCss(ps.radius);
            const pBorder = ps.border || 'none';
            const pShadow = ps.shadow || 'none';
            const pZIndex = ps.zIndex ? `z-index:${ps.zIndex};` : '';

            let slotImg = (window.customSlotImages && window.customSlotImages[0]) ? window.customSlotImages[0] : (ps.photoUrl || uploadedImgUrl || 'assets/luxury_villa.jpg');
            const slotBg = `background-image:url('${slotImg}');background-size:cover;background-position:${x}% ${y}%;background-repeat:no-repeat;`;

            baseHtml += `
                <div class="photo-panel" data-slot-idx="0" data-has-slot-image="1" title="Fotoğrafı Değiştirmek İçin Sağ Tıklayın" style="width:${pWidth}px;height:${pHeight}px;position:absolute;left:${pLeft}px;top:${pTop}px;border-radius:${pRadius};border:${pBorder};box-shadow:${pShadow};overflow:hidden;${slotBg}${pZIndex}"></div>
            `;
        } else {
            let slotImg = (window.customSlotImages && window.customSlotImages[0]) ? window.customSlotImages[0] : (uploadedImgUrl || 'assets/luxury_villa.jpg');
            const slotBg = `background-image:url('${slotImg}');background-size:cover;background-position:${x}% ${y}%;background-repeat:no-repeat;`;
            baseHtml += `
                <div class="photo-panel" data-slot-idx="0" data-has-slot-image="1" title="Fotoğrafı Değiştirmek İçin Sağ Tıklayın" style="width:100%;height:100%;position:absolute;left:0;top:0;${slotBg}"></div>
            `;
        }

        baseHtml += `</div>`;
        canvaRenderLayer.innerHTML = baseHtml;

        // 2. Paneller, Çerçeveler ve Arka Plan Kartları (panels)
        if (Array.isArray(tplData.panels)) {
            tplData.panels.forEach(p => {
                const extraStyle = {};
                if (p.backdropFilter) {
                    extraStyle.backdropFilter = p.backdropFilter;
                    extraStyle.webkitBackdropFilter = p.backdropFilter;
                }
                if (p.opacity !== undefined) extraStyle.opacity = p.opacity;
                if (p.zIndex !== undefined) extraStyle.zIndex = String(p.zIndex);
                if (p.transform) extraStyle.transform = p.transform;
                if (p.radius !== undefined) extraStyle.borderRadius = formatRadiusCss(p.radius);

                addCanvaPanel(p.left || 0, p.top || 0, p.width || 200, p.height || 200, p.bg || '#0f172a', 0, p.border || '', p.shadow || '', extraStyle);
            });
        }

        // 3. Başlıklar, Fiyat, Rozetler ve Metinler (items)
        if (Array.isArray(tplData.items)) {
            tplData.items.forEach(item => {
                let content = item.content || '';
                if (item.field && document.getElementById(item.field)) {
                    const inputVal = document.getElementById(item.field).value;
                    if (inputVal && inputVal.trim()) {
                        content = inputVal;
                    }
                }
                if (!content && item.defaultContent) {
                    content = item.defaultContent;
                }

                if (typeof content === 'string') {
                    // Ampersand (&) işaretinin serif fontlarda garip glif olarak çizilmesini önle
                    content = content.replace(/\s*&\s*/g, ' ve ');
                }

                if (item.type === 'features' || (content && content.includes('\n'))) {
                    content = content.split('\n').map(l => `<div style="margin-bottom:4px">${l}</div>`).join('');
                } else if (item.type === 'contact') {
                    let contactInput = (typeof content === 'string' ? content.trim() : '');
                    if (contactInput === '' || contactInput.includes('emlakstudyomtr@gmail.com')) {
                        content = `<div style="display:inline-flex; align-items:center; gap:8px; line-height:1; vertical-align:middle;"><img src="assets/logo/logo-icon.png" style="height:1.25em; width:auto; max-width:1.6em; object-fit:contain; flex-shrink:0; pointer-events:none; margin:0; vertical-align:middle;"> <span style="vertical-align:middle;">emlakstudyomtr@gmail.com</span></div>`;
                    }
                }

                const el = addCanvaItem(
                    content,
                    item.left || 0,
                    item.top || 0,
                    item.fontSize || 32,
                    item.color || '#ffffff',
                    item.bg || 'transparent',
                    item.radius || 0,
                    item.padding || 0,
                    item.width,
                    item.align || 'left'
                );

                if (item.fontWeight) el.style.fontWeight = String(item.fontWeight);
                if (item.fontStyle) el.style.fontStyle = item.fontStyle;
                if (item.fontFamily) el.style.fontFamily = item.fontFamily;
                if (item.letterSpacing) el.style.letterSpacing = item.letterSpacing;
                if (item.lineHeight) el.style.lineHeight = String(item.lineHeight);
                if (item.textTransform) el.style.textTransform = item.textTransform;
                if (item.border) el.style.border = item.border;
                if (item.shadow || item.boxShadow) el.style.boxShadow = item.shadow || item.boxShadow;
                if (item.textShadow) el.style.textShadow = item.textShadow;
                if (item.zIndex !== undefined) el.style.zIndex = String(item.zIndex);
            });
        }

        // 4. Tutamaçları ve sürükleme olaylarını bağla
        document.querySelectorAll('.photo-panel').forEach(p => {
            _bindCustomPhotoPanel(p);
        });
        document.querySelectorAll('.canva-generated, .canva-panel').forEach(el => {
            if (typeof window.addTextHandles === 'function') {
                window.addTextHandles(el);
            }
        });
        if (typeof redrawAll === 'function') redrawAll();

    } catch(err) {
        console.error("renderCustomDynamicTemplate HATA:", err);
    } finally {
        _customTplBaseW = 1920;
        _customTplBaseH = 1080;
    }
}

window.renderCustomDynamicTemplate = renderCustomDynamicTemplate;

// ========== CANVA RENDER (Tüm şablonlar — cover mode) ==========
function buildCanvaRender(){
    _customTplBaseW = 1920;
    _customTplBaseH = 1080;
    try {
        if(activeCanvaId === 'custom' && window.activeCustomTemplateData) {
            renderCustomDynamicTemplate(window.activeCustomTemplateData);
            return;
        }
        if(!activeCanvaId){alert('Önce bir Canva Şablonu seçin!');return}
        if (window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
            window.CanvasEmptyState.dismiss();
        } else {
            const es = document.getElementById('canvasEmptyState');
            if (es) { es.classList.add('is-hidden'); es.style.display = 'none'; }
        }
        window.isCanvaMode = true;
        isCanvaMode = true;
        if(typeof _kolajTemizle === 'function') _kolajTemizle();
        
        // Sadece şablonun oluşturduğu eski elementleri sil (Yazı Ekle ile eklenenlere dokunma)
        document.querySelectorAll('.canva-generated, .canva-panel').forEach(el => {
            if(el.parentNode) el.remove();
            if(typeof canvaOverlays !== 'undefined') {
                const idx = canvaOverlays.indexOf(el);
                if(idx > -1) canvaOverlays.splice(idx, 1);
            }
        });
    
        document.querySelectorAll('.normal-el').forEach(el => el.style.display = 'none');
        document.querySelectorAll('.template-btn').forEach(b => b.classList.remove('active'));
    
        const pLayerEl = (typeof photoLayer !== 'undefined' && photoLayer) ? photoLayer : document.getElementById('photo-layer');
        const crLayerEl = (typeof canvaRenderLayer !== 'undefined' && canvaRenderLayer) ? canvaRenderLayer : document.getElementById('canva-render-layer');
        if (pLayerEl) pLayerEl.style.display = 'none';
        if (crLayerEl) crLayerEl.style.display = 'block';
        else return;
        const tData = (typeof window.getUnifiedTemplateData === 'function')
            ? window.getUnifiedTemplateData()
            : { title: 'SATILIK MÜSTAKİL EV', price: '12.500.000 TL', contact: 'EMLAK STÜDYOM | 0532 000 00 00', featsLines: ['Geniş & Ferah Kullanım Alanı', 'Lüks Donanım & Modern Mimari'] };

        const title = tData.title;
        const sub = tData.sub || 'MERKEZİ KONUM';
        const price = tData.price || 'FİYAT İÇİN BİZE ULAŞIN';
        let contactInput = (tData.contact || '').trim();
        let contact = '';
        if (contactInput === '' || contactInput.includes('emlakstudyomtr@gmail.com')) {
            contact = `<div style="display:inline-flex; align-items:center; gap:8px; line-height:1; vertical-align:middle;"><img src="assets/logo/logo-icon.png" style="height:1.25em; width:auto; max-width:1.6em; object-fit:contain; flex-shrink:0; pointer-events:none; margin:0; vertical-align:middle;"> <span style="vertical-align:middle;">emlakstudyomtr@gmail.com</span></div>`;
        } else {
            contact = contactInput;
        }
        const feats = (tData.featsLines || []).map(l => `<div style="margin-bottom:4px">${l}</div>`).join('');
        const bgImg = (typeof window.getTemplateActiveBg === 'function') ? window.getTemplateActiveBg('Elit') : (uploadedImgUrl ? `background-image:url('${uploadedImgUrl}')` : "background-image:url('assets/luxury_villa.jpg')");
        const x = $('photoXCtrl').value, y = $('photoYCtrl').value;
        const canvasSize = getCanvasSize();
        const isPortrait = (canvasSize.w / canvasSize.h) < 0.85;
    
        // 🔴 COVER MODE 👉 fotoğraf panele tam sığar, taşmaz
        const bgPos = `${bgImg};background-size:cover;background-position:${x}% ${y}%;background-repeat:no-repeat`;
    
    // ==== ŞABLONLAR ====

    if(activeCanvaId === 'canva1'){
        const fullW = canvasSize.w, fullH = canvasSize.h;
        if (isPortrait) {
            const photoH = Math.round(fullH * 0.50);
            canvaRenderLayer.innerHTML = `
                <div class="cvr-base cvr-c1" style="width:100%;height:100%;position:relative;overflow:hidden">
                    <div class="photo-panel" style="width:${fullW}px;height:${photoH}px;position:absolute;left:0;top:0;${bgPos}"></div>
                    <div class="left-panel" style="width:${fullW}px;height:${fullH - photoH}px;position:absolute;left:0;bottom:0;background:linear-gradient(180deg,#f0ebe3 0%,#e6dfd5 100%);z-index:5"></div>
                </div>`;
            addCanvaItem(sub, 90, 562, 23, '#6b5344', 'transparent', 0, 0, 1740);
            addCanvaItem(title, 90, 604, 48, '#2c1e15', 'transparent', 0, 0, 1740);
            addCanvaItem(price, 90, 694, 48, '#b45309', 'transparent', 0, 0, 1740);
            addCanvaItem(feats, 90, 774, 25, '#4a3b32', 'transparent', 16, 0, 1740);
            addCanvaItem(contact, 90, 1005, 22, '#2c1e15', 'transparent', 0, 0, 1740);
        } else {
            const leftW = scaleX(800), photoW = scaleX(1120);
            canvaRenderLayer.innerHTML = `
                <div class="cvr-base cvr-c1" style="width:100%;height:100%;position:relative;overflow:hidden">
                    <div class="photo-panel" style="width:${photoW}px;height:${fullH}px;position:absolute;right:0;top:0;${bgPos}"></div>
                    <div class="left-panel" style="width:${leftW}px;height:${fullH}px;position:absolute;left:0;top:0;background:linear-gradient(180deg,#f0ebe3 0%,#e6dfd5 100%);z-index:5"></div>
                </div>`;
            addCanvaItem(sub, 65, 55, 24, '#6b5344', 'transparent', 0, 0, 670);
            addCanvaItem(title, 65, 105, 50, '#2c1e15', 'transparent', 0, 0, 670);
            addCanvaItem(feats, 65, 340, 28, '#4a3b32', 'transparent', 16, 0, 670);
            addCanvaItem(price, 65, 810, 52, '#b45309', 'transparent', 0, 0, 680);
            addCanvaItem(contact, 65, 955, 23, '#2c1e15', 'transparent', 0, 0, 680);
        }
    }
    else if(activeCanvaId === 'canva2'){
        if (isPortrait) {
            const photoW = scaleX(1800), photoH = scaleY(520);
            canvaRenderLayer.innerHTML = `
                <div class="cvr-base cvr-c2" style="width:100%;height:100%;position:relative;overflow:hidden;background:#f4f4f5">
                    <div class="photo-panel" style="width:${photoW}px;height:${photoH}px;position:absolute;left:${scaleX(60)}px;top:${scaleY(112)}px;border-radius:16px;box-shadow:0 20px 40px rgba(0,0,0,.15);${bgPos}"></div>
                </div>`;
            addCanvaItem(title, 60, 30, 50, '#18181b', 'transparent', 0, 0, 1800, 'center');
            addCanvaItem(price, 460, 598, 44, '#ffffff', '#f59e0b', 50, 12, 1000, 'center');
            addCanvaItem(sub, 90, 688, 22, '#b45309', 'transparent', 0, 0, 1740, 'center');
            addCanvaItem(feats, 90, 730, 24, '#3f3f46', 'transparent', 0, 0, 1740, 'center');
            addCanvaItem(`<div style="font-weight:900;margin-bottom:6px;font-size:${scaleSize(21)}px;">DAHA FAZLA BİLGİ İÇİN</div><div class="editable-text" style="display:inline-block;">${contact}</div>`, 160, 938, 22, '#18181b', 'rgba(245,158,11,0.16)', 16, 14, 1600, 'center');
        } else {
            const photoW = scaleX(1800), photoH = scaleY(535);
            canvaRenderLayer.innerHTML = `
                <div class="cvr-base cvr-c2" style="width:100%;height:100%;position:relative;overflow:hidden;background:#f4f4f5">
                    <div class="photo-panel" style="width:${photoW}px;height:${photoH}px;position:absolute;left:${scaleX(60)}px;top:${scaleY(122)}px;border-radius:16px;box-shadow:0 20px 40px rgba(0,0,0,.15);${bgPos}"></div>
                </div>`;
            addCanvaItem(title, 60, 34, 54, '#18181b', 'transparent', 0, 0, 1800, 'center');
            addCanvaItem(price, 560, 622, 44, '#ffffff', '#f59e0b', 50, 12, 800, 'center');
            addCanvaItem(sub, 80, 718, 24, '#f59e0b', 'transparent', 0, 0, 940);
            addCanvaItem(feats, 80, 762, 24, '#3f3f46', 'transparent', 0, 0, 940);
            addCanvaItem(`<div style="font-weight:900;margin-bottom:6px;font-size:${scaleSize(20)}px;">DAHA FAZLA BİLGİ İÇİN</div><div class="editable-text" style="display:inline-block;">${contact}</div>`, 1060, 785, 22, '#18181b', 'rgba(245,158,11,0.15)', 16, 16, 780, 'right');
        }
    }
    else if(activeCanvaId === 'canva3'){
        const fullW = canvasSize.w, fullH = canvasSize.h;
        if (isPortrait) {
            const photoH = Math.round(fullH * 0.52);
            const cutTop = Math.round(fullH * 0.48);
            const cutBottom = Math.round(fullH * 0.52);
            const lineH = Math.max(8, Math.round(fullH * 0.007));
            canvaRenderLayer.innerHTML = `
                <div class="cvr-base cvr-c3" style="width:100%;height:100%;position:relative;overflow:hidden;background:#0f172a">
                    <div class="photo-panel" style="width:${fullW}px;height:${photoH}px;position:absolute;left:0;top:0;${bgPos}"></div>
                    <svg style="position:absolute;left:0;top:0;width:${fullW}px;height:${fullH}px;z-index:5;pointer-events:none" viewBox="0 0 ${fullW} ${fullH}" preserveAspectRatio="none">
                        <defs><linearGradient id="panelGrad3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs>
                        <polygon points="0,${cutTop} ${fullW},${cutBottom} ${fullW},${fullH} 0,${fullH}" fill="url(#panelGrad3)"/>
                        <polygon points="0,${cutTop} ${fullW},${cutBottom} ${fullW},${cutBottom + lineH} 0,${cutTop + lineH}" fill="#38bdf8"/>
                    </svg>
                </div>`;
            addCanvaItem(sub, 90, 558, 22, '#38bdf8', 'transparent', 0, 0, 1740);
            addCanvaItem(title, 90, 598, 48, '#ffffff', 'transparent', 0, 0, 1740);
            addCanvaItem(price, 90, 686, 44, '#38bdf8', 'rgba(56,189,248,0.14)', 12, 10, 1740, 'center');
            addCanvaItem(feats, 90, 774, 24, '#f1f5f9', 'transparent', 0, 0, 1740);
            addCanvaItem(contact, 90, 1005, 22, '#cbd5e1', 'transparent', 0, 0, 1740, 'center');
        } else {
            const bluePanelW = scaleX(760);
            const stripeOffset = scaleX(30);
            const lineWidth = scaleX(14);
            const topX1 = bluePanelW - stripeOffset;
            const topX2 = topX1 + lineWidth;
            const bottomX1 = (bluePanelW * 0.84) - stripeOffset;
            const bottomX2 = bottomX1 + lineWidth;

            canvaRenderLayer.innerHTML = `
                <div class="cvr-base cvr-c3" style="width:100%;height:100%;position:relative;overflow:hidden">
                    <div class="photo-panel" style="width:100%;height:${fullH}px;position:absolute;right:0;top:0;${bgPos}"></div>
                    <svg style="position:absolute;left:0;top:0;width:100%;height:${fullH}px;z-index:5;overflow:visible;pointer-events:none" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                          <linearGradient id="panelGrad3" x1="0" y1="0" x2="${bluePanelW}" y2="0" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stop-color="#0f172a"/>
                            <stop offset="100%" stop-color="#1e293b"/>
                          </linearGradient>
                        </defs>
                        <polygon points="0,0 ${bluePanelW},0 ${bluePanelW*0.84},${fullH} 0,${fullH}" fill="url(#panelGrad3)"/>
                    </svg>
                    <svg style="position:absolute;left:0;top:0;width:100%;height:100%;z-index:6;overflow:visible;pointer-events:none" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                          <linearGradient id="lineGrad3" x1="0" y1="0" x2="0" y2="${fullH}" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stop-color="#38bdf8"/>
                            <stop offset="100%" stop-color="#0ea5e9"/>
                          </linearGradient>
                        </defs>
                        <polygon points="${topX1},0 ${topX2},0 ${bottomX2},${fullH} ${bottomX1},${fullH}" fill="url(#lineGrad3)"/>
                        <polygon points="${topX1},0 ${topX2},0 ${bottomX2},${fullH} ${bottomX1},${fullH}" fill="rgba(56,189,248,0.35)" filter="blur(8px)"/>
                    </svg>
                </div>`;
            addCanvaItem(sub, 55, 55, 22, '#38bdf8', 'transparent', 0, 0, 580);
            addCanvaItem(title, 55, 100, 48, '#ffffff', 'transparent', 0, 0, 580);
            addCanvaItem(feats, 55, 320, 25, '#f1f5f9', 'transparent', 0, 0, 540);
            addCanvaItem(price, 55, 810, 44, '#38bdf8', 'rgba(56,189,248,0.12)', 12, 14, 540, 'left');
            addCanvaItem(contact, 55, 955, 21, '#cbd5e1', 'transparent', 0, 0, 540, 'left');
        }
    }
    else if(activeCanvaId === 'canva4'){
    const fullW = canvasSize.w, fullH = canvasSize.h;
    
    // ═══ PANEL BOYUTLARI ═══
    const panelX = scaleX(1220);
    if (isPortrait) {
        const photoH = Math.round(fullH * 0.47);
        canvaRenderLayer.innerHTML = `
            <div class="cvr-base cvr-c4" style="width:100%;height:100%;position:relative;overflow:hidden;background:#052e16">
                <div class="photo-panel" style="width:${fullW}px;height:${photoH}px;position:absolute;left:0;top:0;${bgPos}"></div>
                <div style="position:absolute;left:0;top:0;width:${fullW}px;height:${photoH}px;background:linear-gradient(180deg, transparent 55%, rgba(5,46,22,0.45) 100%);pointer-events:none;z-index:1;"></div>
            </div>`;
        addCanvaPanel(60, 495, 1800, 545, 'rgba(6,78,59,0.94)', 24, '1px solid rgba(16,185,129,0.35)', '0 30px 60px rgba(0,0,0,0.5)');
        addCanvaPanel(84, 511, 1752, 513, 'transparent', 18, '1px solid rgba(251,191,36,0.25)', null, { pointerEvents: 'none' });
        addCanvaPanel(860, 530, 200, 3, 'linear-gradient(90deg,#fbbf24,#f59e0b)', 2, null, null, { pointerEvents: 'none' });
        addCanvaItem(sub, 110, 546, 22, '#fbbf24', 'transparent', 0, 0, 1700, 'center');
        addCanvaItem(title, 110, 586, 48, '#ffffff', 'transparent', 0, 0, 1700, 'center');
        addCanvaPanel(620, 672, 680, 1, 'rgba(251,191,36,0.4)', 0, null, null, { pointerEvents: 'none' });
        addCanvaItem(price, 110, 690, 48, '#fbbf24', 'transparent', 0, 0, 1700, 'center');
        addCanvaItem('▸ ÖZELLİKLER', 110, 764, 19, '#a7f3d0', 'transparent', 0, 0, 1700, 'center');
        addCanvaItem(feats, 140, 796, 24, '#d1fae5', 'transparent', 0, 0, 1640, 'center');
        addCanvaPanel(620, 962, 680, 1, 'rgba(251,191,36,0.4)', 0, null, null, { pointerEvents: 'none' });
        addCanvaItem(contact, 110, 980, 22, '#a7f3d0', 'transparent', 0, 0, 1700, 'center');
    } else {
    const panelY = scaleY(90);
    const panelW = scaleX(620);
    const panelH = scaleY(900);
    const panelPad = scaleX(50);
    const textX = panelX + panelPad;
    const textW = panelW - (panelPad * 2);

    canvaRenderLayer.innerHTML = `
        <div class="cvr-base cvr-c4" style="width:100%;height:100%;position:relative;overflow:hidden">
            <!-- Arka fotoğraf (tam ekran) -->
            <div class="photo-panel" style="width:${fullW}px;height:${fullH}px;position:absolute;left:0;top:0;${bgPos}"></div>
            
            <!-- Fotoğraf üstü hafif karartma (sol taraf okunabilirlik için) -->
            <div style="position:absolute;left:0;top:0;width:${fullW}px;height:${fullH}px;
                background:linear-gradient(90deg, rgba(0,0,0,.2) 0%, transparent 40%, transparent 60%, rgba(6,78,59,.3) 100%);
                pointer-events:none;z-index:1;"></div>
        </div>`;
    
    // ═ ═ ═  ANA CAM PANEL (Glassmorphism) ═ ═ ═ 
    addCanvaPanel(1200, 65, 650, 950, 'rgba(6,78,59,0.9)', 24, '1px solid rgba(16,185,129,0.35)', '0 30px 60px rgba(0,0,0,0.5)');
    
    // ═ ═ ═  İÇ İNCE ÇERÇEVE (Süsleme) ═ ═ ═ 
    addCanvaPanel(1220, 85, 610, 910, 'transparent', 18, '1px solid rgba(251,191,36,0.25)', null, { pointerEvents: 'none' });
    
    // ═ ═ ═  ÜST DEKORATİF ÇİZGİ (Panel ortasında) ═ ═ ═ 
    addCanvaPanel(1200 + 325 - 40, 120, 80, 3, 'linear-gradient(90deg,#fbbf24,#f59e0b)', 2, null, null, { pointerEvents: 'none' });
    
    // ═ ═ ═  YAZILAR - HEPSİ ORTALI ═ ═ ═ 
    addCanvaItem(sub, 1235, 145, 20, '#fbbf24', 'transparent', 0, 0, 580, 'center');
    addCanvaItem(title, 1235, 195, 48, '#ffffff', 'transparent', 0, 0, 580, 'center');
    
    // Başlık altı ince ayırıcı
    addCanvaPanel(1200 + 325 - 100, 415, 200, 1, 'rgba(251,191,36,0.4)', 0, null, null, { pointerEvents: 'none' });
    
    // Fiyat (altın vurgulu, ortada)
    addCanvaItem(price, 1235, 440, 48, '#fbbf24', 'transparent', 0, 0, 580, 'center');
    
    // Özellikler etiketi
    addCanvaItem('▸ ÖZELLİKLER', 1235, 550, 18, '#a7f3d0', 'transparent', 0, 0, 580, 'center');
    
    // Özellikler listesi
    addCanvaItem(feats, 1235, 590, 23, '#d1fae5', 'transparent', 0, 0, 580, 'center');
    
    // Alt ayırıcı
    addCanvaPanel(1200 + 325 - 100, 895, 200, 1, 'rgba(251,191,36,0.4)', 0, null, null, { pointerEvents: 'none' });
    
    addCanvaItem(contact, 1235, 915, 20, '#a7f3d0', 'transparent', 0, 0, 580, 'center');
    }
}
    else if(activeCanvaId === 'canva5'){
    const fullW = canvasSize.w, fullH = canvasSize.h;
    
    canvaRenderLayer.innerHTML = `
        <div class="cvr-base cvr-c5" style="width:100%;height:100%;position:relative;overflow:hidden;background:#0a0a0a">
            <!-- Arka fotoğraf tam ekran (vinyet YOK) -->
            <div class="photo-panel" style="width:${fullW}px;height:${fullH}px;position:absolute;left:0;top:0;${bgPos}"></div>
        </div>`;
    
    // ═ ═ ═  VIP ROZET (Sağ üst) ═ ═ ═ 
    // addCanvaPanel/Item internalize scaleX/Y, so we pass 1920/1080 based values
    if (isPortrait) {
        const vipX = 1920 - 290;
        const vipY = 52;
        addCanvaPanel(vipX, vipY, 220, 48, 'linear-gradient(135deg,#fbbf24,#f59e0b)', 24, '1px solid rgba(255,255,255,.4)', '0 8px 20px rgba(251,191,36,.5)');
        addCanvaItem('★ VIP', vipX, vipY + 12, 22, '#000000', 'transparent', 0, 0, 220, 'center');

        const infoY = 530, infoX = 70;
        addCanvaPanel(infoX, infoY, 1780, 500, 'rgba(15,15,15,0.92)', 20, '1px solid rgba(251,191,36,0.45)', '0 20px 40px rgba(0,0,0,.55)');
        addCanvaItem(sub, infoX + 45, infoY + 22, 22, '#fde047', 'transparent', 0, 0, 1690);
        addCanvaItem(title, infoX + 45, infoY + 58, 46, '#ffffff', 'transparent', 0, 0, 1690);
        addCanvaItem(price, infoX + 45, infoY + 144, 46, '#fbbf24', 'transparent', 0, 0, 1690);
        addCanvaItem(feats, infoX + 45, infoY + 224, 24, '#e5e5e5', 'transparent', 0, 0, 1690);
        addCanvaPanel(infoX + 45, infoY + 422, 1690, 1, 'rgba(251,191,36,0.35)', 0, null, null, { pointerEvents: 'none' });
        addCanvaItem(contact, infoX + 45, infoY + 438, 22, '#fbbf24', 'transparent', 0, 0, 1690, 'center');
    } else {
    const vipX = 1920 - 180;
    const vipY = 60;
    addCanvaPanel(vipX, vipY, 130, 60, 
        'linear-gradient(135deg,#fbbf24,#f59e0b)', 30, 
        '1px solid rgba(255,255,255,.4)', '0 8px 20px rgba(251,191,36,.5)');
    addCanvaItem('★ VIP', vipX, vipY + 18, 24, '#000000', 'transparent', 0, 0, 130, 'center');
    
    // ═ ═ ═  ALT BİLGİ PANELİ (Aşağıda, altın çerçeveye yakın) ═ ═ ═ 
    const infoY = 740;
    const infoX = 70;
    addCanvaPanel(infoX, infoY, 1780, 285, 'rgba(15,15,15,0.9)', 20, '1px solid rgba(251,191,36,0.4)', '0 20px 40px rgba(0,0,0,.5)');
    addCanvaItem(sub, infoX + 45, infoY + 18, 20, '#fde047', 'transparent', 0, 0, 780);
    addCanvaItem(title, infoX + 45, infoY + 52, 42, '#ffffff', 'transparent', 0, 0, 780);
    addCanvaItem(price, infoX + 45, infoY + 168, 42, '#fbbf24', 'transparent', 0, 0, 780);
    addCanvaPanel(infoX + 860, infoY + 25, 1, 185, 'rgba(251,191,36,0.3)', 0, null, null, { pointerEvents: 'none' });
    addCanvaItem(feats, infoX + 895, infoY + 18, 21, '#e5e5e5', 'transparent', 0, 0, 840);
    addCanvaPanel(infoX + 45, infoY + 230, 1690, 1, 'rgba(251,191,36,0.3)', 0, null, null, { pointerEvents: 'none' });
    addCanvaItem(contact, infoX + 45, infoY + 242, 20, '#fbbf24', 'transparent', 0, 0, 1690, 'right');
    }
}
    else if(activeCanvaId === 'canva6'){
    if (isPortrait) {
        canvaRenderLayer.innerHTML = `
            <div class="cvr-base cvr-c6" style="width:100%;height:100%;position:relative;overflow:hidden;background:#ffffff;background-image:linear-gradient(rgba(0,0,0,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,.03) 1px,transparent 1px);background-size:60px 60px">
                <div class="photo-panel" style="width:${scaleX(1740)}px;height:${scaleY(540)}px;position:absolute;left:${scaleX(90)}px;top:${scaleY(44)}px;border-radius:24px;box-shadow:0 30px 60px rgba(0,0,0,.18);${bgPos}"></div>
                <div style="position:absolute;left:${scaleX(90)}px;top:${scaleY(608)}px;width:${scaleX(12)}px;height:${scaleY(370)}px;background:linear-gradient(180deg,#0f172a,#334155);z-index:5;"></div>
            </div>`;
        addCanvaItem(sub, 140, 608, 22, '#475569', 'transparent', 0, 0, 1660);
        addCanvaItem(title, 140, 646, 46, '#0f172a', 'transparent', 0, 0, 1660);
        addCanvaItem(price, 140, 728, 42, '#ffffff', 'linear-gradient(135deg,#0f172a 0%,#334155 100%)', 10, 12, 1660, 'center');
        addCanvaItem(feats, 140, 812, 23, '#334155', 'transparent', 0, 0, 1660);
        addCanvaItem(contact, 140, 1006, 22, '#0f172a', 'transparent', 0, 0, 1660);
    } else {
        const photoW = scaleX(1050), photoH = scaleY(880);
        const photoStartX = canvasSize.w - photoW - scaleX(80);
        const textMaxW = photoStartX - scaleX(110) - scaleX(40);
        canvaRenderLayer.innerHTML = `
            <div class="cvr-base cvr-c6" style="width:100%;height:100%;position:relative;overflow:hidden;background:#ffffff;background-image:linear-gradient(rgba(0,0,0,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,.03) 1px,transparent 1px);background-size:60px 60px">
                <div class="photo-panel" style="width:${photoW}px;height:${photoH}px;position:absolute;right:${scaleX(110)}px;top:${scaleY(90)}px;border-radius:30px;box-shadow:0 40px 80px rgba(0,0,0,.2);${bgPos}"></div>      
                <div class="accent-line" style="width:${scaleX(6)}px;height:${scaleY(600)}px;background:linear-gradient(180deg,#0f172a,#334155);position:absolute;left:${scaleX(50)}px;top:${scaleY(200)}px;z-index:5"></div>
                <div class="black-dot" style="width:${scaleX(24)}px;height:${scaleX(24)}px;background:#0f172a;border-radius:50%;position:absolute;left:${scaleX(41)}px;top:${scaleY(180)}px;z-index:6"></div>
                <div style="width:${scaleX(16)}px;height:${scaleX(16)}px;background:#0f172a;position:absolute;left:${scaleX(45)}px;top:${scaleY(795)}px;z-index:6;transform:rotate(45deg)"></div>
                <div style="position:absolute;top:${scaleY(50)}px;right:${scaleX(50)}px;width:${scaleX(60)}px;height:${scaleY(60)}px;border-top:2px solid #0f172a;border-right:2px solid #0f172a;z-index:3;pointer-events:none"></div>
                <div style="position:absolute;bottom:${scaleY(50)}px;left:${scaleX(50)}px;width:${scaleX(60)}px;height:${scaleY(60)}px;border-bottom:2px solid #0f172a;border-left:2px solid #0f172a;z-index:3;pointer-events:none"></div>
                <div style="position:absolute;left:${scaleX(110)}px;bottom:${scaleY(140)}px;width:${scaleX(300)}px;height:2px;background:linear-gradient(90deg,#0f172a 0%,transparent 100%);z-index:3"></div>
            </div>`;
        const safeColW = Math.max(540, Math.min(720, Math.round(textMaxW / Math.max(0.4, (canvasSize.w / 1920)))));
        addCanvaItem(sub, 110, 120, 22, '#475569', 'transparent', 0, 0, safeColW);
        addCanvaItem(title, 110, 168, 50, '#0f172a', 'transparent', 0, 0, safeColW);
        addCanvaItem('▸ ÖZELLİKLER', 110, 390, 18, '#64748b', 'transparent', 0, 0, safeColW);
        addCanvaItem(feats, 110, 425, 26, '#334155', 'transparent', 0, 0, safeColW);
        addCanvaItem(price, 110, 770, 44, '#ffffff', 'linear-gradient(135deg,#0f172a 0%,#334155 100%)', 10, 14, safeColW);
        addCanvaItem(contact, 110, 955, 22, '#0f172a', 'transparent', 0, 0, safeColW);
    }
}
    else if(activeCanvaId === 'canva7'){
        const fullW = canvasSize.w, fullH = canvasSize.h;
        if (isPortrait) {
            const photoH = Math.round(fullH * 0.49);
            canvaRenderLayer.innerHTML = `
                <div class="cvr-base cvr-c7" style="width:100%;height:100%;position:relative;overflow:hidden">
                    <div class="photo-panel" style="width:${fullW}px;height:${photoH}px;position:absolute;left:0;top:0;${bgPos}"></div>
                    <div class="bordo-panel" style="width:${fullW}px;height:${fullH - photoH}px;background:linear-gradient(135deg,#450a0a 0%,#7f1d1d 100%);position:absolute;left:0;bottom:0;z-index:5"></div>
                    <div class="gold-strip" style="width:${fullW}px;height:${scaleY(8)}px;background:linear-gradient(90deg,#fbbf24,#f59e0b,#fbbf24);position:absolute;left:0;top:${photoH}px;z-index:6;box-shadow:0 0 20px rgba(251,191,36,.5)"></div>
                    <div class="royal-crown" style="position:absolute;top:${scaleY(36)}px;left:${scaleX(60)}px;font-size:${scaleSize(52)}px;z-index:6;filter:drop-shadow(0 5px 15px rgba(251,191,36,.5))">👑</div>
                </div>`;
            addCanvaItem(sub, 90, 556, 22, '#fbbf24', 'transparent', 0, 0, 1740);
            addCanvaItem(title, 90, 594, 48, '#ffffff', 'transparent', 0, 0, 1740);
            addCanvaItem(price, 90, 682, 46, '#fef08a', 'rgba(0,0,0,0.42)', 10, 12, 1740, 'center');
            addCanvaItem(feats, 90, 772, 24, '#fecaca', 'transparent', 0, 0, 1740);
            addCanvaItem(contact, 90, 1002, 22, '#fbbf24', 'transparent', 0, 0, 1740, 'center');
        } else {
            const bordoW = scaleX(780), photoW = scaleX(1140);
            canvaRenderLayer.innerHTML = `
                <div class="cvr-base cvr-c7" style="width:100%;height:100%;position:relative;overflow:hidden">
                    <div class="photo-panel" style="width:${photoW}px;height:${fullH}px;position:absolute;right:0;top:0;${bgPos}"></div>
                    <div class="bordo-panel" style="width:${bordoW}px;height:${fullH}px;background:linear-gradient(135deg,#450a0a 0%,#7f1d1d 100%);position:absolute;left:0;top:0;z-index:5"></div>
                    <div class="gold-strip" style="width:${scaleX(8)}px;height:${fullH}px;background:linear-gradient(180deg,#fbbf24,#f59e0b,#fbbf24);position:absolute;left:${scaleX(776)}px;top:0;z-index:6;box-shadow:0 0 20px rgba(251,191,36,.5)"></div>
                    <div class="royal-crown" style="position:absolute;top:${scaleY(42)}px;left:${scaleX(60)}px;font-size:${scaleSize(64)}px;z-index:6;filter:drop-shadow(0 5px 15px rgba(251,191,36,.5))">👑</div>
                </div>`;
            addCanvaItem(sub, 70, 130, 20, '#fbbf24', 'transparent', 0, 0, 660);
            addCanvaItem(title, 70, 175, 48, '#ffffff', 'transparent', 0, 0, 660);
            addCanvaItem('▸ ÖZELLİKLER', 70, 390, 18, '#fbbf24', 'transparent', 0, 0, 660);
            addCanvaItem(feats, 70, 425, 25, '#fecaca', 'transparent', 0, 0, 660);
            addCanvaItem(price, 70, 770, 44, '#fef08a', 'rgba(0,0,0,0.4)', 10, 14, 650);
            addCanvaItem(contact, 70, 955, 22, '#fbbf24', 'transparent', 0, 0, 660);
        }
    }
    else if(activeCanvaId === 'canva8'){
    const fullW = canvasSize.w, fullH = canvasSize.h;
    canvaRenderLayer.innerHTML = `
        <div class="cvr-base cvr-c8" style="width:100%;height:100%;position:relative;overflow:hidden">
            <div class="photo-panel" style="width:${fullW}px;height:${fullH}px;position:absolute;left:0;top:0;${bgPos}"></div>
        </div>`;
    if (isPortrait) {
        addCanvaPanel(70, 48, 1780, 165, 'rgba(15,23,42,0.78)', 20, '1px solid rgba(255,255,255,0.28)', '0 20px 50px rgba(0,0,0,0.35)');
        addCanvaPanel(70, 228, 980, 82, 'rgba(15,23,42,0.84)', 18, '1px solid rgba(56,189,248,0.45)', '0 16px 40px rgba(0,0,0,0.35)');
        addCanvaPanel(70, 695, 1780, 242, 'rgba(15,23,42,0.82)', 22, '1px solid rgba(255,255,255,0.25)', '0 20px 50px rgba(0,0,0,0.45)');
        addCanvaPanel(90, 954, 1420, 64, 'rgba(56,189,248,0.92)', 14, '1px solid rgba(125,211,252,0.6)', '0 10px 30px rgba(0,0,0,0.3)');

        addCanvaItem(sub, 105, 64, 21, '#38bdf8', 'transparent', 0, 0, 1710);
        addCanvaItem(title, 105, 102, 46, '#ffffff', 'transparent', 0, 0, 1710);
        addCanvaItem(price, 95, 242, 42, '#38bdf8', 'transparent', 0, 0, 930, 'center');
        addCanvaItem(feats, 110, 718, 24, '#f1f5f9', 'transparent', 0, 0, 1700);
        addCanvaItem(contact, 105, 968, 22, '#0f172a', 'transparent', 0, 0, 1390, 'center');
    } else {
        addCanvaPanel(70, 50, 960, 190, 'rgba(15,23,42,0.72)', 20, '1px solid rgba(255,255,255,0.28)', '0 20px 50px rgba(0,0,0,0.35)');
        addCanvaPanel(1100, 60, 750, 130, 'rgba(15,23,42,0.78)', 20, '1px solid rgba(56,189,248,0.4)', '0 20px 50px rgba(0,0,0,0.35)');
        addCanvaPanel(70, 740, 1780, 290, 'rgba(15,23,42,0.78)', 24, '1px solid rgba(255,255,255,0.25)', '0 20px 50px rgba(0,0,0,0.45)');
        addCanvaPanel(840, 935, 740, 64, 'rgba(56,189,248,0.9)', 14, '1px solid rgba(125,211,252,0.6)', '0 10px 30px rgba(0,0,0,0.3)');
        
        addCanvaItem(sub, 100, 68, 20, '#38bdf8', 'transparent', 0, 0, 900);
        addCanvaItem(title, 100, 105, 48, '#ffffff', 'transparent', 0, 0, 900);
        addCanvaItem(price, 1120, 92, 48, '#38bdf8', 'transparent', 0, 0, 710, 'center');
        addCanvaItem(feats, 110, 770, 25, '#f1f5f9', 'transparent', 0, 0, 680);
        addCanvaItem(contact, 855, 950, 22, '#0f172a', 'transparent', 0, 0, 710, 'center');
    }
}
    else if(activeCanvaId === 'canva9'){
        if (isPortrait) {
            const photoW = canvasSize.w, photoH = scaleY(550);
            const slateW = canvasSize.w, slateH = scaleY(530);
            canvaRenderLayer.innerHTML = `
                <div class="cvr-base cvr-c9" style="width:100%;height:100%;position:relative;overflow:hidden">
                    <div class="photo-panel" style="width:${photoW}px;height:${photoH}px;position:absolute;top:0;left:0;${bgPos}"></div>
                    <div class="slate-panel" style="width:${slateW}px;height:${slateH}px;background:linear-gradient(135deg,#18181b 0%,#27272a 100%);position:absolute;bottom:0;left:0;border-top:6px solid #06b6d4;z-index:5"></div>
                    <div class="cyan-corner" style="width:${scaleX(200)}px;height:${scaleX(6)}px;background:#06b6d4;position:absolute;top:0;right:0;z-index:6;box-shadow:0 0 20px rgba(6,182,212,.6)"></div>
                    <div class="cyan-badge" style="position:absolute;top:${scaleY(48)}px;left:${scaleX(80)}px;background:#06b6d4;color:#0f172a;padding:${scaleY(8)}px ${scaleX(20)}px;font-weight:900;font-size:${scaleSize(20)}px;letter-spacing:3px;border-radius:4px;z-index:15">◆ <span class="editable-text" style="display:inline-block;">${sub}</span></div>
                </div>`;
            addCanvaItem(title, 90, 582, 48, '#ffffff', 'transparent', 0, 0, 1740);
            addCanvaItem(price, 90, 668, 48, '#22d3ee', 'transparent', 0, 0, 1740);
            addCanvaItem(feats, 90, 756, 24, '#d1d5db', 'transparent', 0, 0, 1740);
            addCanvaItem(contact, 90, 1002, 22, '#06b6d4', 'transparent', 0, 0, 1740);
        } else {
            const photoW = canvasSize.w, photoH = scaleY(680);
            const slateW = canvasSize.w, slateH = scaleY(410);
            canvaRenderLayer.innerHTML = `
                <div class="cvr-base cvr-c9" style="width:100%;height:100%;position:relative;overflow:hidden">
                    <div class="photo-panel" style="width:${photoW}px;height:${photoH}px;position:absolute;top:0;left:0;${bgPos}"></div>
                    <div class="slate-panel" style="width:${slateW}px;height:${slateH}px;background:linear-gradient(135deg,#18181b 0%,#27272a 100%);position:absolute;bottom:0;left:0;border-top:6px solid #06b6d4;z-index:5"></div>
                    <div class="cyan-corner" style="width:${scaleX(200)}px;height:${scaleX(6)}px;background:#06b6d4;position:absolute;top:0;right:0;z-index:6;box-shadow:0 0 20px rgba(6,182,212,.6)"></div>
                    <div class="cyan-badge" style="position:absolute;top:${scaleY(55)}px;left:${scaleX(80)}px;background:#06b6d4;color:#0f172a;padding:${scaleY(8)}px ${scaleX(20)}px;font-weight:900;font-size:${scaleSize(18)}px;letter-spacing:3px;border-radius:4px;z-index:15">◆ <span class="editable-text" style="display:inline-block;">${sub}</span></div>
                </div>`;
            addCanvaItem(title, 80, 700, 48, '#ffffff', 'transparent', 0, 0, 920);
            addCanvaItem(price, 80, 865, 48, '#22d3ee', 'transparent', 0, 0, 920);
            addCanvaItem(feats, 1020, 705, 26, '#d1d5db', 'transparent', 0, 0, 820, 'left');
            addCanvaItem(contact, 80, 985, 22, '#06b6d4', 'transparent', 0, 0, 960);
        }
    }
    else if(activeCanvaId === 'canva10'){
    // ═══════════════════════════════════════════
    // 🎨 RENK PALETİ SEÇ (Birini aktif bırak)
    // ═══════════════════════════════════════════
    
    // ✅ PALET 1: LACİVERT + ALTIN (Klasik Lüks)
    const C = {
        bg1:'#f8fafc', bg2:'#e2e8f0', bg3:'#cbd5e1',
        primary:'#1e293b',      // Ana koyu renk (lacivert)
        accent:'#c9a961',       // Altın vurgu
        accentDark:'#a67c3f',   // Koyu altın
        text:'#0f172a',         // Ana yazı
        textSoft:'#475569',     // Soft yazı
        dotColor:'#1e293b'      // Pattern rengi
    };
    
    /* ✅ PALET 2: ZÜMRÜT + KREM (Doğal Prestij)
    const C = {
        bg1:'#fefce8', bg2:'#fef3c7', bg3:'#fde68a',
        primary:'#064e3b',
        accent:'#059669',
        accentDark:'#047857',
        text:'#022c22',
        textSoft:'#065f46',
        dotColor:'#064e3b'
    }; */
    
    /* ✅ PALET 3: ANTRASİT + BAKIR (Modern Endüstriyel)
    const C = {
        bg1:'#fafaf9', bg2:'#e7e5e4', bg3:'#d6d3d1',
        primary:'#292524',
        accent:'#b45309',
        accentDark:'#92400e',
        text:'#1c1917',
        textSoft:'#57534e',
        dotColor:'#292524'
    }; */
    
    /* ✅ PALET 4: BORDO + KREM (Zarif Klasik)
    const C = {
        bg1:'#fdf4f5', bg2:'#fce7e9', bg3:'#fbcfd4',
        primary:'#7f1d1d',
        accent:'#991b1b',
        accentDark:'#7f1d1d',
        text:'#450a0a',
        textSoft:'#7f1d1d',
        dotColor:'#7f1d1d'
    }; */

    const photoW = isPortrait ? scaleX(1780) : scaleX(1080);
    const photoH = isPortrait ? scaleY(505) : scaleY(920);
    const photoX = isPortrait ? scaleX(70) : scaleX(90), photoY = isPortrait ? scaleY(40) : scaleY(90);

    canvaRenderLayer.innerHTML = `
        <div class="cvr-base cvr-c10" style="width:100%;height:100%;position:relative;overflow:hidden;
            background: linear-gradient(135deg, ${C.bg1} 0%, ${C.bg2} 60%, ${C.bg3} 100%);">
            
            <div style="position:absolute;inset:0;opacity:.12;
                background-image:radial-gradient(${C.dotColor} 1px, transparent 1px);
                background-size:${scaleX(24)}px ${scaleX(24)}px;pointer-events:none;"></div>

            <div class="photo-panel" style="
                width:${photoW}px !important;
                height:${photoH}px !important;
                position:absolute;
                left:${photoX}px;top:${photoY}px;
                border-radius:18px !important;
                box-shadow:0 30px 60px ${C.primary}55, 0 10px 20px ${C.primary}33;
                ${bgPos}"></div>

            <div style="
                width:${photoW + scaleX(24)}px;
                height:${photoH + scaleY(24)}px;
                position:absolute;
                left:${photoX - scaleX(12)}px;
                top:${photoY - scaleY(12)}px;
                border:3px solid ${C.accent};
                border-radius:22px;
                z-index:5;pointer-events:none;
                box-shadow:0 0 0 1px ${C.accent}33;"></div>

            <div style="
                width:${photoW + scaleX(48)}px;
                height:${photoH + scaleY(48)}px;
                position:absolute;
                left:${photoX - scaleX(24)}px;
                top:${photoY - scaleY(24)}px;
                border:1px solid ${C.primary};
                border-radius:28px;
                z-index:4;pointer-events:none;opacity:.5;"></div>

            <div style="position:absolute;top:${photoY + scaleY(26)}px;left:${photoX + scaleX(26)}px;
                background:linear-gradient(135deg, ${C.accent}, ${C.accentDark});
                color:#fff;padding:${scaleY(8)}px ${scaleX(18)}px;
                border-radius:4px;font-size:${scaleSize(16)}px;font-weight:800;
                letter-spacing:2px;z-index:7;
                box-shadow:0 6px 15px ${C.accent}80;
                border:1px solid rgba(255,255,255,.4);">
                <span class="editable-text">★ PREMIUM</span>
            </div>

            ${isPortrait ? `
            <div style="position:absolute;top:${scaleY(564)}px;left:${scaleX(70)}px;
                width:${scaleX(1780)}px;height:2px;
                background:linear-gradient(90deg, ${C.accent} 0%, transparent 100%);
                z-index:6;"></div>
            ` : `
            <div style="position:absolute;top:${scaleY(180)}px;left:${scaleX(1220)}px;
                width:4px;height:${scaleY(180)}px;
                background:linear-gradient(180deg, ${C.accent}, transparent);
                border-radius:2px;z-index:6;"></div>

            <div style="position:absolute;top:${scaleY(240)}px;left:${scaleX(1245)}px;
                width:${scaleX(60)}px;height:2px;
                background:${C.accent};z-index:6;"></div>

            <div style="position:absolute;top:${scaleY(560)}px;left:${scaleX(1245)}px;
                width:${scaleX(600)}px;height:1px;
                background:linear-gradient(90deg, ${C.accent} 0%, transparent 100%);
                z-index:6;"></div>

            <div style="position:absolute;bottom:${scaleY(60)}px;left:${scaleX(1245)}px;
                width:${scaleX(600)}px;height:${scaleY(60)}px;
                background:linear-gradient(90deg, ${C.accent}20 0%, transparent 100%);
                border-left:4px solid ${C.accent};
                border-radius:0 8px 8px 0;z-index:4;"></div>
            `}
        </div>`;

    // METİN YERLEŞİMİ - Renk değişkenli (Sağ alt köşe logo için temiz bırakıldı)
    if (isPortrait) {
        addCanvaItem(sub, 70, 578, 21, C.accentDark, 'transparent', 0, 0, 1780);
        addCanvaItem(title, 70, 610, 44, C.text, 'transparent', 0, 0, 1780);
        addCanvaItem(price, 70, 682, 42, '#ffffff', C.primary, 20, 10, 1780, 'center');
        addCanvaItem('▸ ÖZELLİKLER', 70, 758, 18, C.accentDark, 'transparent', 0, 0, 1780);
        addCanvaItem(feats, 70, 788, 21, C.text, 'transparent', 0, 0, 1780);
        addCanvaItem(contact, 70, 1018, 22, C.textSoft, 'transparent', 0, 0, 1380);
    } else {
        addCanvaItem(sub, 1245, 82, 20, C.accentDark, 'transparent', 0, 0, 600);
        addCanvaItem(title, 1245, 122, 42, C.text, 'transparent', 0, 0, 600);
        addCanvaItem('▸ ÖZELLİKLER', 1245, 392, 18, C.accentDark, 'transparent', 0, 0, 600);
        addCanvaItem(feats, 1245, 432, 24, C.text, 'transparent', 0, 0, 600);
        addCanvaItem(price, 1245, 775, 42, '#ffffff', C.primary, 36, 14, 600, 'center');
        addCanvaItem(contact, 1245, 965, 22, C.textSoft, 'transparent', 0, 0, 420);
    }
}

    document.querySelectorAll('.photo-panel').forEach(p => enablePhotoDrag(p));
    if (typeof window.autoFitCanvaTemplate === 'function') {
        window.autoFitCanvaTemplate(canvaRenderLayer, canvasSize.w, canvasSize.h);
    }
        requestAnimationFrame(() => {
            if(typeof redrawAll === 'function') redrawAll();
            if(window.TemplateFrame && typeof window.TemplateFrame.onTemplateChanged === 'function') {
                window.TemplateFrame.onTemplateChanged(activeCanvaId || 'canva1', 'canva');
            }
        });
    } catch (err) {
        console.error("buildCanvaRender ERROR:", err);
        const errDiv = document.createElement('div');
        errDiv.style.position = 'fixed';
        errDiv.style.top = '10px';
        errDiv.style.left = '10px';
        errDiv.style.background = 'black';
        errDiv.style.color = 'lime';
        errDiv.style.zIndex = '999999';
        errDiv.style.padding = '10px';
        errDiv.style.fontSize = '14px';
        errDiv.innerText = "buildCanvaRender HATA: " + err.message + "\n\n" + err.stack;
        document.body.appendChild(errDiv);
    }
}

function clearCanvaTemplate(skipSetTemplate){
    // Sadece şablon elementlerini temizle (özel yazılara dokunma)
    document.querySelectorAll('.canva-generated, .canva-panel').forEach(el => {
        if(el.parentNode) el.remove();
        const idx = canvaOverlays.indexOf(el);
        if(idx > -1) canvaOverlays.splice(idx, 1);
    });
    canvaRenderLayer.innerHTML = '';
    canvaRenderLayer.style.display = 'none';
    document.querySelectorAll('.canva-tpl-card').forEach(c => c.classList.remove('active'));
    photoLayer.style.display = '';
    isCanvaMode = false;
    activeCanvaId = '';
    if(!skipSetTemplate && typeof activeLayout !== 'undefined' && activeLayout && activeLayout !== 'none' && activeLayout !== 'empty') {
        document.querySelectorAll('.normal-el').forEach(el => { el.style.display = ''; el.style.visibility = ''; });
        if(typeof setTemplate === 'function') setTemplate(activeLayout);
    } else {
        document.querySelectorAll('.normal-el').forEach(el => { el.style.visibility = 'hidden'; });
    }
}

// Yüklenince akordiyon içine inject et
_elitInit();


