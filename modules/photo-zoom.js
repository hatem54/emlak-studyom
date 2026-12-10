// ==================== PHOTO ZOOM & PAN ====================
// ========== FOTOĞRAF ZOOM & PAN v4 - TRANSFORM ==========
console.log('🎬 Zoom modülü v4 başlıyor...');

// Photo panel'i transform'a hazırla


// Transform uygula (SADECE iç div'e)


// ========== YARDIMCI: Zoom yapılabilir eleman bul ==========
function _isStrictUIOrHandle(target) {
    if (!target || !target.closest) return false;
    // 1. Arayüz kontrolleri, butonlar, paneller ve dock
    if (target.closest('button, input, select, textarea, .ui-panel, .panel, .mobile-panel, .color-picker, .swal2-container, #canvasBottomDock, #threeDStudioPanel, .dock-format-popover')) {
        return true;
    }
    // 2. Etkileşimli tutamaçlar, sil butonları, boyutlandırıcılar
    if (target.closest('.vertex-handle, .text-handle, .text-rotate-handle, .text-resize-handle, .callout-controls, .callout-resizer, .callout-rotator, .callout-lock-btn, .cbtn-del, .arrow-heads-group, .draw-handle')) {
        return true;
    }
    // 3. O anda SEÇİLİ olan veya sürüklenebilir/düzenlenebilir öge (Kullanıcı ögeyi seçmek/taşımak istiyor olabilir)
    if (target.closest('.el-selected, [data-selected="true"], .draggable, .canvas-el, .canva-panel, .canva-generated, .editable-draw, .callout-wrap, .added-icon, .tb-image-frame')) {
        return true;
    }
    return false;
}

function _isTemplateSlotPanel(el) {
    if (!el || !el.classList || !el.classList.contains('photo-panel')) return false;
    if (!el.closest || !el.closest('#canva-render-layer')) return false;
    if (el.dataset && el.dataset.hasCustomPhoto === '1') return true;
    const panels = document.querySelectorAll('#canva-render-layer .photo-panel');
    if (panels.length > 1) return true;
    const cc = document.getElementById('canvas-container');
    const cW = cc ? (parseInt(cc.style.width, 10) || cc.offsetWidth || 1920) : 1920;
    const cH = cc ? (parseInt(cc.style.height, 10) || cc.offsetHeight || 1080) : 1080;
    const w = el.offsetWidth || cW;
    const h = el.offsetHeight || cH;
    return (w < cW * 0.92 || h < cH * 0.92);
}
window._isInteractiveTemplateSlot = _isTemplateSlotPanel;

function _getZoomTarget(target) {
    if (!target) return null;

    var pl = document.getElementById('photo-layer') || document.querySelector('.photo-panel');

    // 1. Öncelikli Kontrol: Tıklanan öge doğrudan veya kapsayıcı olarak bir .photo-panel ise O SPESİFİK PANELİ HEDEFLE
    if (target.closest) {
        var clickedPanel = target.closest('.photo-panel');
        if (clickedPanel) {
            // Space tuşuna basılıyken doğrudan bu spesifik paneli döndür
            if (window.spaceBarPressed) return clickedPanel;

            // Fotoğraf kilidi serbest bırakıldığında ("Serbest" modu) veya etkileşimli şablon penceresi ise pan/zoom yapsın
            if (!window.isPhotoLocked || document.body.classList.contains('photo-unlocked') || _isTemplateSlotPanel(clickedPanel)) {
                if (!_isStrictUIOrHandle(target)) {
                    return clickedPanel;
                }
            }

            // Doğrudan panelin kendisine, canvasına veya inner zoom div'ine tıklandıysa
            if (target === clickedPanel || (target.classList && (target.classList.contains('photo-render-canvas') || target.classList.contains('photo-inner-zoom')))) {
                return clickedPanel;
            }
        }
    }
    
    // Space tuşuna basılıyken tuval alanı üzerindeki herhangi bir tıklama doğrudan fotoğrafı pan yapsın
    if (window.spaceBarPressed) {
        if (target === pl || (target.closest && target.closest('#canvas-container, .preview-area, .canvas-wrapper, #maskInteractiveSvg, #draw-layer, #photo-layer, .photo-panel, #three-d-layer, #saber-layer'))) {
            return pl;
        }
    }

    // Fotoğraf kilidi serbest bırakıldığında ("Serbest" modu):
    // Tuval üzerinde çizimler, dolgular veya seçili olmayan ögeler olsa dahi fotoğrafı rahatça pan yap
    if (!window.isPhotoLocked || document.body.classList.contains('photo-unlocked')) {
        if (!_isStrictUIOrHandle(target)) {
            if (target === pl || (target.closest && target.closest('#canvas-container, .preview-area, .canvas-wrapper, #maskInteractiveSvg, #draw-layer, #photo-layer, .photo-panel, #three-d-layer, #saber-layer, .editable-draw'))) {
                return pl;
            }
        }
    }

    if (target.closest && target.closest('.editable-draw, .draggable, .canvas-el, .cvi-item, .added-icon, .callout-wrap, .svg-callout, .co-neon-block, .vertex-handle, .text-handle, .text-rotate-handle, .text-resize-handle, .callout-controls, .callout-resizer, .callout-rotator, .arrow-heads-group, .color-picker, .ui-panel, button, input, select, textarea')) {
        return null;
    }
    var el = target;
    if (el && el.classList && el.classList.contains('photo-inner-zoom')) el = el.parentElement;
    if (!el || !el.classList) return null;
    if (el.classList.contains('photo-panel') || el.id === 'photo-layer') return el;
    var photoLayer = el.closest && el.closest('#photo-layer');
    if (photoLayer) return photoLayer;
    if (el.id === 'canvas-container' || (el.classList && el.classList.contains('canvas-wrapper')) || (el.closest && el.closest('#canvas-container'))) {
        if (pl) return pl;
    }
    return null;
}
window._getZoomTarget = _getZoomTarget;

function _isPhotoLocked(ignoreSpace = false) {
    // Space pan aktifken araç kilitlerini (çizim modu, maske kılavuzları vb.) geçersiz kıl
    if (!ignoreSpace && window.spaceBarPressed) return false;

    // "Serbest" modunda kilit doğrudan açık (false) kabul edilir
    if (window.isPhotoLocked === false || document.body.classList.contains('photo-unlocked')) return false;

    if (window.AppState && window.AppState.photo && window.AppState.photo.isLocked) return true;
    if (window.isPhotoLocked === true) return true;
    const lockToggle = document.getElementById('photoLockToggle');
    if (lockToggle && lockToggle.checked) return true;
    const lockBtn = document.getElementById('lockPhotoBtn');
    if (lockBtn && lockBtn.classList.contains('active')) return true;
    const dockBtn = document.getElementById('dockLockBtn');
    if (dockBtn && dockBtn.classList.contains('lock-active')) return true;
    if (typeof drawMode !== 'undefined' && drawMode !== null && drawMode !== 'off') return true;
    if (typeof polyMarqueeBox !== 'undefined' && polyMarqueeBox) return true;
    if (document.querySelector('.poly-marquee-box')) return true;
    if (window.PhotoMasksManager && window.PhotoMasksManager.isGuidesVisible) return true;
    if (window.CloneStamp && window.CloneStamp.isActive) return true;
    if (window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive()) return true;
    return false;
}

function _isPhotoLockedForTarget(targetEl, ignoreSpace = false) {
    if (typeof drawMode !== 'undefined' && drawMode !== null && drawMode !== 'off') return true;
    if (typeof polyMarqueeBox !== 'undefined' && polyMarqueeBox) return true;
    if (document.querySelector('.poly-marquee-box')) return true;
    if (window.PhotoMasksManager && window.PhotoMasksManager.isGuidesVisible) return true;
    if (window.CloneStamp && window.CloneStamp.isActive) return true;
    if (window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive()) return true;
    if (_isTemplateSlotPanel(targetEl)) return false;
    return _isPhotoLocked(ignoreSpace);
}

// ========== SPACE TUŞU & İMLEÇ YÖNETİMİ ==========
window.spaceBarPressed = false;

function updateSpacePanCursor(active, dragging = false) {
    if (active) {
        document.body.classList.add('space-pan-active');
        if (dragging) {
            document.body.classList.add('space-pan-dragging');
        } else {
            document.body.classList.remove('space-pan-dragging');
        }
    } else {
        document.body.classList.remove('space-pan-active', 'space-pan-dragging');
    }
}
window.updateSpacePanCursor = updateSpacePanCursor;

window.addEventListener('keydown', e => { 
    if (e.code === 'Space') { 
        const ae = document.activeElement;
        if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) {
            return; 
        }
        if (e.target && e.target.closest && e.target.closest('#satelliteMapModal, .sat-modal-overlay, #omniSearchModal, #recentToolsModal, #cropModal, .swal2-container, .modal-overlay')) {
            return;
        }
        const satModal = document.getElementById('satelliteMapModal');
        if (satModal && (satModal.style.display !== 'none' || satModal.classList.contains('active'))) {
            return;
        }
        e.preventDefault(); 
        if (!window.spaceBarPressed) {
            window.spaceBarPressed = true;
            updateSpacePanCursor(true, false);
            if (window.CloneStamp && window.CloneStamp.isActive) window.CloneStamp.renderSvg();
            if (window.PhotoMasksManager && window.PhotoMasksManager.isGuidesVisible) window.PhotoMasksManager.renderSvg();
        }
    } 
}, { capture: true });

window.addEventListener('keyup', e => { 
    if (e.code === 'Space') { 
        window.spaceBarPressed = false;
        updateSpacePanCursor(false, false);
        if (window.CloneStamp && window.CloneStamp.isActive) window.CloneStamp.renderSvg();
        if (window.PhotoMasksManager && window.PhotoMasksManager.isGuidesVisible) window.PhotoMasksManager.renderSvg();
    } 
}, { capture: true });

window.addEventListener('blur', () => {
    if (window.spaceBarPressed) {
        window.spaceBarPressed = false;
        updateSpacePanCursor(false, false);
    }
});

var _photoWheelRAF = null;
var _photoWheelTarget = null;
var _photoWheelDebounceTimer = null;

// ========== TEKERLEK - ZOOM (Ctrl veya Space ile veya Boşta) ==========
document.addEventListener('wheel', function(e){
    // Modallar, uydu haritası veya harici paneller üzerinde ana görsel zoom'unu kesinlikle engelle
    if (e.target && e.target.closest && e.target.closest('#satelliteMapModal, .sat-modal-overlay, #omniSearchModal, #recentToolsModal, #cropModal, .swal2-container, .modal-overlay, #satelliteLeafletMap, .leaflet-container')) {
        return;
    }
    const satModal = document.getElementById('satelliteMapModal');
    if (satModal && (satModal.style.display !== 'none' || satModal.classList.contains('active'))) {
        return;
    }
    if (typeof window.hasImageOnCanvas === 'function' && !window.hasImageOnCanvas()) {
        return; // Tuvalde görsel yokken canvas viewport zoom (canvas-zoom.js) devrededir
    }
    const isPhotoFree = !window.isPhotoLocked || document.body.classList.contains('photo-unlocked');
    const isFgMaskEditing = !!(window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive());
    const isZoomOverride = window.spaceBarPressed || (e.ctrlKey && isPhotoFree && !isFgMaskEditing);
    if (!isZoomOverride && typeof window.hasAnySelectedCanvasElement === 'function' && window.hasAnySelectedCanvasElement()) {
        return; // Öge seçiliyken tekerlek ögeyi boyutlandırır
    }
    var el = _getZoomTarget(e.target);
    if (!el && isZoomOverride) {
        el = document.getElementById('photo-layer') || document.querySelector('.photo-panel');
    }
    if (!el) return;
    if (!isZoomOverride && _isPhotoLockedForTarget(el)) return;
    
    e.preventDefault();
    e.stopPropagation();
    _preparePhoto(el);
    
    window._isPhotoZooming = true;
    _photoWheelTarget = el;
    
    var s = parseFloat(el.dataset.zpScale) || 1;
    var step = (s > 2) ? 0.2 : 0.1;
    s = e.deltaY < 0 ? s + step : s - step;
    if(s < 0.3) s = 0.3;
    if(s > 8.0) s = 8.0;
    
    el.dataset.zpScale = Math.round(s * 100) / 100;
    
    if (!_photoWheelRAF) {
        _photoWheelRAF = requestAnimationFrame(function(){
            _photoWheelRAF = null;
            if (_photoWheelTarget) {
                _applyPhotoTransform(_photoWheelTarget, { isInteractiveZoom: true });
                if (window.CloneStamp && window.CloneStamp.isActive) window.CloneStamp.renderSvg();
                if (window.PhotoMasksManager && window.PhotoMasksManager.isGuidesVisible) window.PhotoMasksManager.renderSvg();
                if (window.ForegroundMask && typeof window.ForegroundMask.scheduleSyncFromPhoto === 'function') window.ForegroundMask.scheduleSyncFromPhoto();
            }
        });
    }

    clearTimeout(_photoWheelDebounceTimer);
    _photoWheelDebounceTimer = setTimeout(function(){
        window._isPhotoZooming = false;
        if (_photoWheelTarget) {
            _applyPhotoTransform(_photoWheelTarget);
            if (typeof window.savePhotoFramingForCurrentFormat === 'function') {
                window.savePhotoFramingForCurrentFormat(_photoWheelTarget);
            }
        } else if (typeof window.requestPhotoRepaint === 'function') {
            window.requestPhotoRepaint();
        }
    }, 140);
}, { passive: false, capture: true });

// ========== SÜRÜKLEME (PAN) & ÇİFT TIK SIFIRLAMA ==========
var _dragEl = null, _dsx, _dsy, _dix, _diy;
var _panMoved = false;
var _lastMouseDownTime = 0;
var _lastMouseDownX = 0;
var _lastMouseDownY = 0;
var _lastCanvasClickTime = 0;
var _lastCanvasClickX = 0;
var _lastCanvasClickY = 0;
var _lastTouchStartTime = 0;
var _lastTouchStartX = 0;
var _lastTouchStartY = 0;
var _lastTouchEndTime = 0;
var _lastTouchEndX = 0;
var _lastTouchEndY = 0;

function _triggerPhotoReset() {
    _lastMouseDownTime = 0;
    _lastCanvasClickTime = 0;
    _lastTouchStartTime = 0;
    _lastTouchEndTime = 0;
    _dragEl = null;
    _panMoved = false;
    window._isPhotoDragging = false;
    if (_photoMoveRAF) {
        cancelAnimationFrame(_photoMoveRAF);
        _photoMoveRAF = null;
    }
    document.querySelectorAll('.grabbing').forEach(function(el) { el.classList.remove('grabbing'); });

    // Aktif format için saklı zoom/pan kadrajını da temizle ki tekrar geri atlamasın
    const fmtName = (document.getElementById('exportFormat') || document.getElementById('previewFormat') || {}).value;
    if (fmtName && window._formatFramingState && window._formatFramingState[fmtName]) {
        delete window._formatFramingState[fmtName];
    }
    if (window.PhotoStagingArchive && window.PhotoStagingArchive.activeItemId && Array.isArray(window.PhotoStagingArchive.items)) {
        const activeIt = window.PhotoStagingArchive.items.find(it => it && it.id === window.PhotoStagingArchive.activeItemId);
        if (activeIt && activeIt.formatFramingState && fmtName && activeIt.formatFramingState[fmtName]) {
            delete activeIt.formatFramingState[fmtName];
        }
    }

    if (typeof window.resetPhotoPos === 'function') {
        window.resetPhotoPos();
    } else if (typeof window.fitImageToCanvas === 'function') {
        window.fitImageToCanvas(window.photoFitMode || 'cover');
    }
    if (typeof window.resetCanvasZoom === 'function' && (Math.abs((window.pinchScale || 1) - 1) > 0.001 || Math.abs(window.pinchPanX || 0) > 0.5 || Math.abs(window.pinchPanY || 0) > 0.5)) {
        window.resetCanvasZoom(true);
    }
    if (typeof window.updateQuickFormatBadges === 'function') {
        window.updateQuickFormatBadges();
    }
}

function _isPhotoOrCanvasZoomed(el) {
    const sc = el ? (parseFloat(el.dataset.zpScale) || 1) : 1;
    const px = el ? (parseFloat(el.dataset.zpX) || 0) : 0;
    const py = el ? (parseFloat(el.dataset.zpY) || 0) : 0;
    const zSlider = document.getElementById('photoZoomCtrl') ? parseFloat(document.getElementById('photoZoomCtrl').value) : 100;
    const canvasZoomed = Math.abs((window.pinchScale || 1) - 1) > 0.01 || Math.abs(window.pinchPanX || 0) > 2 || Math.abs(window.pinchPanY || 0) > 2;
    return Math.abs(sc - 1) > 0.01 || Math.abs(px) > 1 || Math.abs(py) > 1 || Math.abs(zSlider - 100) > 0.5 || canvasZoomed;
}

function startPhotoPan(el, e) {
    _preparePhoto(el);
    _panMoved = false;
    _dragEl = el;
    _dsx = e.clientX;
    _dsy = e.clientY;
    _dix = parseFloat(el.dataset.zpX) || 0;
    _diy = parseFloat(el.dataset.zpY) || 0;
    
    document.addEventListener('mousemove', _onPhotoPointerMove);
    document.addEventListener('mouseup', _onPhotoPointerUp);
}

// 1. Capture Phase: Space + Sol Tık ile Anında Pan (Araçların çizim yapmasını engeller)
document.addEventListener('mousedown', function(e){
    if (window.spaceBarPressed && e.button === 0) {
        if (typeof window.hasImageOnCanvas === 'function' && !window.hasImageOnCanvas()) {
            return; // Tuvalde görsel yokken canvas viewport pan (canvas-zoom.js) devrededir
        }
        var el = _getZoomTarget(e.target);
        if (el) {
            e.preventDefault();
            e.stopPropagation();
            startPhotoPan(el, e);
            return;
        }
    }
}, { capture: true });

// 2. Normal Phase: Standart Sol Tık Pan & Sabit Modda Çift Tık Sıfırlama
document.addEventListener('mousedown', function(e){
    const isEditingToolActive = (typeof drawMode !== 'undefined' && drawMode !== 'off' && drawMode !== null && drawMode !== '') ||
        (window.CloneStamp && window.CloneStamp.isActive) ||
        (window.PhotoMasksManager && window.PhotoMasksManager.isGuidesVisible) ||
        (window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive());
    if (isEditingToolActive) return;

    var el = _getZoomTarget(e.target);
    if (!el && e.target && e.target.closest && e.target.closest('#canvas-container, .preview-area, .canvas-wrapper, #photo-layer') && !_isStrictUIOrHandle(e.target)) {
        el = document.getElementById('photo-layer') || document.querySelector('.photo-panel');
    }
    if (!el) return;

    const hasPhoto = el && (
        (el.style.backgroundImage && el.style.backgroundImage !== 'none') || 
        el.querySelector('.photo-inner-zoom') || 
        el.querySelector('.photo-render-canvas') ||
        (el._nativeImg && el._nativeImgSrc) ||
        el.dataset.savedBg ||
        (typeof uploadedImgUrl !== 'undefined' && uploadedImgUrl) ||
        el.tagName.toLowerCase() === 'img'
    );

    // 🎯 HIZLI ÇİFT TIKLAMA YAKALAYICI (Sabit veya Serbest modda zoom varsa kesin sıfırla)
    if (e.button === 0 && hasPhoto && !_isStrictUIOrHandle(e.target)) {
        var now = Date.now();
        var timeSinceDown = now - _lastMouseDownTime;
        var distSinceDown = Math.hypot(e.clientX - _lastMouseDownX, e.clientY - _lastMouseDownY);
        
        if (timeSinceDown > 40 && timeSinceDown < 550 && distSinceDown < 40) {
            if (el && el.classList && el.classList.contains('photo-panel')) {
                if (el._slotClickTimer) {
                    clearTimeout(el._slotClickTimer);
                    el._slotClickTimer = null;
                }
                e.preventDefault();
                e.stopPropagation();
                el.dataset.zpScale = '1';
                el.dataset.zpX = '0';
                el.dataset.zpY = '0';
                el.dataset.sX = '50';
                el.dataset.sY = '50';
                if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(el);
                if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                return;
            }
            if (!_isPhotoLocked() || _isPhotoOrCanvasZoomed(el)) {
                e.preventDefault();
                e.stopPropagation();
                _triggerPhotoReset();
                return;
            }
        }
        _lastMouseDownTime = now;
        _lastMouseDownX = e.clientX;
        _lastMouseDownY = e.clientY;
    }

    if(_isPhotoLockedForTarget(el)) return;
    
    const isModifierPressed = e.ctrlKey || e.altKey || e.metaKey;
    const isPhotoUnlocked = (!window.isPhotoLocked || document.body.classList.contains('photo-unlocked'));
    const canPanWithLeftClick = (isPhotoUnlocked || typeof drawMode === 'undefined' || drawMode === 'off' || drawMode === null) && !isModifierPressed;
    
    if(e.button === 0 && !window.spaceBarPressed && !canPanWithLeftClick) return;
    if(e.button !== 0 && e.button !== 1) return;
    if (!hasPhoto) return;
    
    e.preventDefault();
    startPhotoPan(el, e);
});

var _photoMoveRAF = null;
var _lastMoveEvt = null;

function _onPhotoPointerMove(e) {
    if (!_dragEl) {
        _onPhotoPointerUp(e);
        return;
    }
    if (!window.spaceBarPressed && _isPhotoLockedForTarget(_dragEl, true)) {
        _onPhotoPointerUp(e);
        return;
    }
    
    _lastMoveEvt = { clientX: e.clientX, clientY: e.clientY };

    // Sürükleme eşiği (Micro-drag engelleyici): 8 pikselden az titreşimlerde sürükleme başlatma
    if (!_panMoved) {
        var dist = Math.hypot(e.clientX - _dsx, e.clientY - _dsy);
        if (dist < 8) return;
        _panMoved = true;
        window._isPhotoDragging = true;
        if (_dragEl && _dragEl.classList) _dragEl.classList.add('grabbing');
        updateSpacePanCursor(true, true);
    }
    
    if (_photoMoveRAF) return;
    
    _photoMoveRAF = requestAnimationFrame(function(){
        _photoMoveRAF = null;
        if (!_dragEl || (!window.spaceBarPressed && _isPhotoLockedForTarget(_dragEl, true)) || !_lastMoveEvt) {
            _onPhotoPointerUp();
            return;
        }
        
        var sf = (typeof window.scaleFactor !== 'undefined' && window.scaleFactor > 0) ? window.scaleFactor : ((typeof scaleFactor !== 'undefined' && scaleFactor > 0) ? scaleFactor : 1);
        if (sf <= 0) sf = 1;
        var s = parseFloat(_dragEl.dataset.zpScale) || 1;
        var x = _dix + (_lastMoveEvt.clientX - _dsx) / (sf * s);
        var y = _diy + (_lastMoveEvt.clientY - _dsy) / (sf * s);
        
        x = Math.max(-5000, Math.min(5000, x));
        y = Math.max(-5000, Math.min(5000, y));

        _dragEl.dataset.zpX = x;
        _dragEl.dataset.zpY = y;
        _applyPhotoTransform(_dragEl, { isInteractiveZoom: true });

        if (window.CloneStamp && window.CloneStamp.isActive) {
            window.CloneStamp.renderSvg();
        }
        if (window.PhotoMasksManager && window.PhotoMasksManager.isGuidesVisible) {
            window.PhotoMasksManager.renderSvg();
        }
        if (window.ForegroundMask && typeof window.ForegroundMask.scheduleSyncFromPhoto === 'function') {
            window.ForegroundMask.scheduleSyncFromPhoto();
        }
    });
}

function _onPhotoPointerUp(e) {
    document.removeEventListener('mousemove', _onPhotoPointerMove);
    document.removeEventListener('mouseup', _onPhotoPointerUp);

    if (_photoMoveRAF) {
        cancelAnimationFrame(_photoMoveRAF);
        _photoMoveRAF = null;
    }
    window._isPhotoDragging = false;
    window._cachedPhotoPanelMetrics = null;
    updateSpacePanCursor(window.spaceBarPressed, false);

    var elToBake = _dragEl;
    var wasMoved = _panMoved;
    _dragEl = null;
    _panMoved = false;

    if (elToBake && elToBake.classList) elToBake.classList.remove('grabbing');
    var pl = document.getElementById('photo-layer');
    if (pl && pl.classList) pl.classList.remove('grabbing');

    if (wasMoved && elToBake) {
        window._photoPanRecentlyMoved = true;
        setTimeout(function() { window._photoPanRecentlyMoved = false; }, 180);
        _applyPhotoTransform(elToBake);
        if (typeof window.savePhotoFramingForCurrentFormat === 'function') {
            window.savePhotoFramingForCurrentFormat(elToBake);
        }
        if (window.CloneStamp && window.CloneStamp.isActive) {
            window.CloneStamp.renderSvg();
        }
        if (window.PhotoMasksManager && window.PhotoMasksManager.isGuidesVisible) {
            window.PhotoMasksManager.renderSvg();
        }
    } else if (!wasMoved && e) {
        // Sabit tıklama (Micro-drag olmadı) -> Çift Tıklama Takibi (Mouseup Yedek)
        var cx = (typeof e.clientX !== 'undefined') ? e.clientX : 0;
        var cy = (typeof e.clientY !== 'undefined') ? e.clientY : 0;
        var now = Date.now();
        var timeDiff = now - _lastCanvasClickTime;
        var distDiff = Math.hypot(cx - _lastCanvasClickX, cy - _lastCanvasClickY);

        if (timeDiff > 40 && timeDiff < 550 && distDiff < 40) {
            _triggerPhotoReset();
            return;
        }
        _lastCanvasClickTime = now;
        _lastCanvasClickX = cx;
        _lastCanvasClickY = cy;
    }
}

// ========== TOUCH: PINCH TO ZOOM & PAN ==========
var _initialPinchDist = null;
var _initialPinchScale = null;

document.addEventListener('touchstart', function(e){
    if (typeof window.hasImageOnCanvas === 'function' && !window.hasImageOnCanvas()) return;
    var el = _getZoomTarget(e.target);
    if(!el) return;
    if(_isPhotoLockedForTarget(el)) return;

    if(e.touches.length === 2) {
        // Pinch to zoom başladı
        e.preventDefault();
        _initialPinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        _preparePhoto(el);
        _initialPinchScale = parseFloat(el.dataset.zpScale) || 1;
        _dragEl = null; // Pinch yaparken pan iptal
    } else if(e.touches.length === 1) {
        const canPanWithLeftClick = (typeof drawMode === 'undefined' || drawMode === 'off' || drawMode === null);
        if(!canPanWithLeftClick) return;
        
        // 🎯 Dokunmatik Çift Tıklama (Double-Tap) Yakalayıcı
        var now = Date.now();
        var timeDiff = now - _lastTouchStartTime;
        var distDiff = Math.hypot(e.touches[0].clientX - _lastTouchStartX, e.touches[0].clientY - _lastTouchStartY);
        if (timeDiff > 50 && timeDiff < 500 && distDiff < 50) {
            if (e.cancelable) e.preventDefault();
            _triggerPhotoReset();
            return;
        }
        _lastTouchStartTime = now;
        _lastTouchStartX = e.touches[0].clientX;
        _lastTouchStartY = e.touches[0].clientY;

        _preparePhoto(el);
        _dragEl = el;
        _panMoved = false;
        _dsx = e.touches[0].clientX;
        _dsy = e.touches[0].clientY;
        _dix = parseFloat(el.dataset.zpX) || 0;
        _diy = parseFloat(el.dataset.zpY) || 0;
    }
}, {passive: false});

document.addEventListener('touchmove', function(e){
    if(_isPhotoLockedForTarget(_dragEl || _getZoomTarget(e.target))) {
        _initialPinchDist = null;
        _dragEl = null;
        _panMoved = false;
        window._isPhotoDragging = false;
        window._cachedPhotoPanelMetrics = null;
        return;
    }
    if(e.touches.length === 2 && _initialPinchDist !== null) {
        e.preventDefault();
        var el = _getZoomTarget(e.target);
        if(!el) return;
        
        window._isPhotoDragging = true;
        var currentDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        var ratio = currentDist / _initialPinchDist;
        var s = _initialPinchScale * ratio;
        
        if(s < 0.3) s = 0.3;
        if(s > 5) s = 5;
        
        window._isPhotoZooming = true;
        el.dataset.zpScale = Math.round(s * 100) / 100;
        _applyPhotoTransform(el, { isInteractiveZoom: true });
    } else if(e.touches.length === 1 && _dragEl) {
        if (!_panMoved) {
            var dist = Math.hypot(e.touches[0].clientX - _dsx, e.touches[0].clientY - _dsy);
            if (dist < 8) return;
            _panMoved = true;
            window._isPhotoDragging = true;
            if (_dragEl && _dragEl.classList) _dragEl.classList.add('grabbing');
        }
        if (e.cancelable) e.preventDefault();
        window._isPhotoDragging = true;
        var sf = (typeof window.scaleFactor !== 'undefined' && window.scaleFactor > 0) ? window.scaleFactor : ((typeof scaleFactor !== 'undefined' && scaleFactor > 0) ? scaleFactor : 1);
        if (sf <= 0) sf = 1;
        var s = parseFloat(_dragEl.dataset.zpScale) || 1;
        var x = _dix + (e.touches[0].clientX - _dsx) / (sf * s);
        var y = _diy + (e.touches[0].clientY - _dsy) / (sf * s);
        
        // Sınırlandırma (Clamp) eklenerek fotoğrafın sonsuza kayması engellenir
        x = Math.max(-5000, Math.min(5000, x));
        y = Math.max(-5000, Math.min(5000, y));

        _dragEl.dataset.zpX = x;
        _dragEl.dataset.zpY = y;
        _applyPhotoTransform(_dragEl, { isInteractiveZoom: true });
    }
}, {passive: false});

document.addEventListener('touchend', function(e){
    window._isPhotoZooming = false;
    if(e.touches.length < 2) {
        _initialPinchDist = null;
        _initialPinchScale = null;
    }
    if(e.touches.length === 0) {
        window._isPhotoDragging = false;
        window._cachedPhotoPanelMetrics = null;
        var elToBake = _dragEl;
        var wasMoved = _panMoved;
        _dragEl = null;
        _panMoved = false;

        if (elToBake && elToBake.classList) elToBake.classList.remove('grabbing');
        var pl = document.getElementById('photo-layer');
        if (pl && pl.classList) pl.classList.remove('grabbing');

        if (wasMoved && elToBake) {
            _applyPhotoTransform(elToBake);
            if (typeof window.savePhotoFramingForCurrentFormat === 'function') {
                window.savePhotoFramingForCurrentFormat(elToBake);
            }
        } else if (!wasMoved && e.changedTouches && e.changedTouches[0]) {
            if (_isPhotoLockedForTarget(elToBake)) return;
            var ct = e.changedTouches[0];
            var now = Date.now();
            var timeDiff = now - _lastTouchEndTime;
            var distDiff = Math.hypot(ct.clientX - _lastTouchEndX, ct.clientY - _lastTouchEndY);
            if (timeDiff > 50 && timeDiff < 500 && distDiff < 50) {
                _triggerPhotoReset();
                return;
            }
            _lastTouchEndTime = now;
            _lastTouchEndX = ct.clientX;
            _lastTouchEndY = ct.clientY;
        }
    }
});

// ========== ÇİFT TIK - SIFIRLA ==========
document.addEventListener('dblclick', function(e){
    // Sürgülere (Slider) çift tıklanınca varsayılan değere dönme mantığı
    if (e.target.tagName.toLowerCase() === 'input' && e.target.type === 'range') {
        const input = e.target;
        let defaultVal = null;
        const id = input.id;
        
        if (input.classList.contains('hsl-slider')) {
            defaultVal = 0;
        } else if (typeof FILTER_DEFAULTS !== 'undefined' && FILTER_DEFAULTS[id] !== undefined) {
            defaultVal = FILTER_DEFAULTS[id];
        } else if (id === 'zoomCtrl') {
            defaultVal = 100;
        } else if (id === 'photoZoomCtrl') {
            defaultVal = 100;
        } else if (id === 'photoXCtrl' || id === 'photoYCtrl') {
            defaultVal = 50;
        } else if (id === 'panX' || id === 'panY') {
            defaultVal = 50;
        } else if (id === 'deOpacity') {
            defaultVal = 100;
        } else if (id === 'deFillOp') {
            defaultVal = 0;
        }
        
        if (defaultVal !== null) {
            input.value = defaultVal;
            input.dispatchEvent(new Event('input'));
            if (input.classList.contains('hsl-slider') && typeof processHSL === 'function') {
                processHSL();
            }
        }
        return; // İşlemi burada kes, foto zoom sıfırlamasına gitme
    }

    // Çizim/maske/klonlama modundaysa çift tık fotoğrafı sıfırlamasın
    if (typeof drawMode !== 'undefined' && drawMode !== 'off' && drawMode !== null && drawMode !== '') return;
    if (window.CloneStamp && window.CloneStamp.isActive) return;
    if (window.PhotoMasksManager && window.PhotoMasksManager.isGuidesVisible) return;
    if (window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive()) return;

    const dblSlot = e.target.closest && e.target.closest('.photo-panel');
    const plTarget = dblSlot || document.getElementById('photo-layer') || document.querySelector('.photo-panel');
    if (_isPhotoLockedForTarget(plTarget, true) && !_isPhotoOrCanvasZoomed(plTarget)) return;

    // Etkileşimli kontrol elemanları üzerinde çift tıklandıysa fotoğrafı sıfırlama
    if (e.target.closest && e.target.closest('.canvas-el, .cvi-item, .added-icon, .vertex-handle, .text-handle, .callout-resizer, .callout-rotator, .callout-controls, .draggable, .editable-draw, .editable-text, .tb-frame-handle, .tb-floating-btn, button, input, select, textarea, .panel, .modal-overlay, .app-context-menu')) {
        return;
    }

    // Eğer kolaj fotoğraf penceresi ise kolaj sıfırlamasını çalıştır
    const kolajSlot = e.target.closest && e.target.closest('.kolaj-foto');
    if (kolajSlot) {
        if (typeof window._kolajFotoSifirla === 'function') {
            e.stopPropagation();
            e.preventDefault();
            window._kolajFotoSifirla(kolajSlot);
        }
        return;
    }

    // Tuval veya görsel alanı üzerinde çift tıklandıysa varsayılana dön
    const isCanvasClick = (e.target.closest && e.target.closest('#canvas-container, .main-preview, .preview-area, .canvas-wrapper, .workspace, #photo-layer, .photo-panel')) ||
                          e.target.id === 'canvas-container' ||
                          e.target.id === 'photo-layer' ||
                          e.target.id === 'draw-layer' ||
                          (e.target.classList && e.target.classList.contains('photo-render-canvas'));
    if (!isCanvasClick) return;

    e.preventDefault();
    _triggerPhotoReset();
});

console.log('🎬 Zoom v6 (photo-panel + photo-layer) yüklendi');
