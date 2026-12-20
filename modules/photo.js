/**
 * ============================================
 * PHOTO MODULE
 * modules/photo.js
 * ============================================
 * 
 * Bağımlılıklar:
 * - core/utils.js
 * - core/drag.js
 * 
 * Kullanılan yerler:
 * - main.js
 * - ui/element.js vb.
 */

if (typeof window.$ === 'undefined') {
    window.$ = id => document.getElementById(id);
}

function enablePhotoDrag(el){
    let dragging=false,startX,startY,startPX,startPY;
    let lastTap = 0;

    function resetPhotoPos() {
        if (typeof window.resetPhotoPos === "function") {
            window.resetPhotoPos();
            return;
        }
        if (typeof window.fitImageToCanvas === "function") {
            window.fitImageToCanvas(window.photoFitMode || "cover");
            return;
        }
    }

    function down(e){
        if (typeof uploadedImgUrl === 'undefined' || !uploadedImgUrl) return;
        const photoLock = document.getElementById('photoLockToggle');
        if(photoLock && photoLock.checked) return;
        
        // Prevent legacy drag if V4 zoom is active to avoid double-panning
        if(el && (el.dataset.zpReady === '1' || el.querySelector('.photo-inner-zoom'))) return;
        
        if(e.target.closest('.canvas-el, .canva-el, .editable-draw, .draggable, .cvi-item, .added-icon, .callout-wrap, .co-neon-block, .vertex-handle, .text-handle')) return;
        if(typeof drawMode !== 'undefined' && drawMode!=='off')return;
        
        if(e.type === 'touchstart') {
            lastTap = new Date().getTime();
        }

        e.preventDefault();
        dragging=true;
        el.classList.add('grabbing');
        const c=e.touches?e.touches[0]:e;
        startX=c.clientX;
        startY=c.clientY;
        startPX=parseFloat($('photoXCtrl').value);
        startPY=parseFloat($('photoYCtrl').value);
        document.addEventListener('mousemove',move);
        document.addEventListener('touchmove',move,{passive:false});
        document.addEventListener('mouseup',up);
        document.addEventListener('touchend',up);
    }
    function move(e){
        if(!dragging)return;
        e.preventDefault();
        const c=e.touches?e.touches[0]:e;
        const zoom=parseFloat($('photoZoomCtrl').value);
        const sensitivity=100/Math.max(zoom-50,50);
        const sf = typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : 1;
        const dx=(c.clientX-startX)/sf*sensitivity/19.2;
        const dy=(c.clientY-startY)/sf*sensitivity/10.8;
        $('photoXCtrl').value=Math.max(0,Math.min(100,startPX-dx));
        $('photoYCtrl').value=Math.max(0,Math.min(100,startPY-dy));
        applyPhotoPos();
    }
    function up(){
        if(!dragging)return;
        dragging=false;
        el.classList.remove('grabbing');
        document.removeEventListener('mousemove',move);
        document.removeEventListener('touchmove',move);
        document.removeEventListener('mouseup',up);
        document.removeEventListener('touchend',up);
    }
    el.addEventListener('mousedown',down);
    el.addEventListener('touchstart',down,{passive:false});
    el.addEventListener('dblclick', (e) => {
        if(e.target.closest('.canvas-el')||e.target.closest('.draggable'))return;
        if(typeof drawMode !== 'undefined' && drawMode!=='off')return;
        e.preventDefault();
        if (typeof window.resetPhotoPos === 'function') {
            window.resetPhotoPos();
        } else if (typeof window.fitImageToCanvas === 'function') {
            window.fitImageToCanvas(window.photoFitMode || 'cover');
        }
    });
}

function applyPhotoPos(){
    const plEl = (typeof photoLayer !== 'undefined' && photoLayer) ? photoLayer : document.getElementById('photo-layer');
    if (!plEl) return;
    const zEl = document.getElementById('photoZoomCtrl');
    const xEl = document.getElementById('photoXCtrl');
    const yEl = document.getElementById('photoYCtrl');
    const zoom = zEl ? (parseFloat(zEl.value) || 100) : 100;
    const x = xEl ? (parseFloat(xEl.value) || 50) : 50;
    const y = yEl ? (parseFloat(yEl.value) || 50) : 50;
    
    const zVal = document.getElementById('photoZoomVal');
    const xVal = document.getElementById('photoXVal');
    const yVal = document.getElementById('photoYVal');
    if (zVal) zVal.textContent = zoom + '%';
    if (xVal) xVal.textContent = x + '%';
    if (yVal) yVal.textContent = y + '%';
    
    // YENİ: Çizim kaymasını önlemek için matematiksel olarak birebir aynı piksel hesabı
    let pW = plEl.offsetWidth;
    let pH = plEl.offsetHeight;
    if (typeof canvasEl !== 'undefined' && canvasEl) {
        pW = parseFloat(canvasEl.style.width) || pW || 1920;
        pH = parseFloat(canvasEl.style.height) || pH || 1080;
    } else {
        pW = pW || 1920;
        pH = pH || 1080;
    }

    let imgW = typeof uploadedImgW !== 'undefined' ? uploadedImgW : 1920;
    let imgH = typeof uploadedImgH !== 'undefined' ? uploadedImgH : 1080;
    
    if (photoLayer.dataset.naturalW) {
        imgW = parseFloat(photoLayer.dataset.naturalW) || imgW;
        imgH = parseFloat(photoLayer.dataset.naturalH) || imgH;
    }
    
    const fitMode = window.photoFitMode || 'cover';
    const isContain = (fitMode === 'contain');
    const isStretch = (fitMode === 'stretch');
    let renderedW, renderedH, offsetX, offsetY;
    if (isStretch) {
        renderedW = pW * (zoom / 100);
        renderedH = pH * (zoom / 100);
        offsetX = (pW - renderedW) * (x / 100);
        offsetY = (pH - renderedH) * (y / 100);
    } else {
        const baseScale = isContain ? Math.min(pW / imgW, pH / imgH) : Math.max(pW / imgW, pH / imgH);
        let coverScale = (zoom !== 100) ? (baseScale * (zoom / 100)) : baseScale;
        renderedW = imgW * coverScale;
        renderedH = imgH * coverScale;
        offsetX = (pW - renderedW) * (x / 100);
        offsetY = (pH - renderedH) * (y / 100);
    }
    
    const sizeStr = renderedW + 'px ' + renderedH + 'px';
    const posStr = offsetX + 'px ' + offsetY + 'px';
    
    photoLayer.style.backgroundSize=sizeStr;
    photoLayer.style.backgroundPosition=posStr;
    photoLayer.style.backgroundRepeat='no-repeat';
    photoLayer.style.backgroundColor='transparent';
    
    // Kesin çözüm: Canva modundaysa orijinal fotoğraf katmanını zorla gizle
    const isCanva = !!(window.isCanvaMode || (typeof isCanvaMode !== 'undefined' && isCanvaMode));
    if (isCanva) {
        photoLayer.style.setProperty('display', 'none', 'important');
        photoLayer.style.opacity = '0';
    } else {
        photoLayer.style.setProperty('display', 'block', 'important');
        photoLayer.style.visibility = 'visible';
        photoLayer.style.opacity = '1';
    }

    document.querySelectorAll('.photo-panel').forEach(p=>{
        if (p.closest('#canva-render-layer') || isCanva) {
            const x = document.getElementById('photoXCtrl') ? document.getElementById('photoXCtrl').value : 50;
            const y = document.getElementById('photoYCtrl') ? document.getElementById('photoYCtrl').value : 50;
            p.style.backgroundSize = isStretch ? '100% 100%' : (isContain ? 'contain' : 'cover');
            p.style.backgroundPosition = x + '% ' + y + '%';
            p.style.backgroundRepeat = 'no-repeat';
            p.style.backgroundColor = 'transparent';
        } else {
            p.style.backgroundSize=sizeStr;
            p.style.backgroundPosition=posStr;
            p.style.backgroundRepeat='no-repeat';
            p.style.backgroundColor='transparent';
        }
    });
    if(typeof redrawAll === 'function') redrawAll();
}

function resetPhotoPos(){
    window._isPhotoDragging = false;
    if (typeof _dragEl !== "undefined") _dragEl = null;
    document.querySelectorAll(".grabbing").forEach(el => el.classList.remove("grabbing"));

    if (typeof window.fitImageToCanvas === "function") {
        const mode = window.photoFitMode || "cover";
        window.fitImageToCanvas(mode);
        return;
    }

    if (typeof window.resetCanvasZoom === "function") {
        window.resetCanvasZoom();
    }

    const mode = window.photoFitMode || "cover";
    window.photoFitMode = mode;
    const isContain = (mode === "contain");

    const zCtrl = document.getElementById("photoZoomCtrl");
    const xCtrl = document.getElementById("photoXCtrl");
    const yCtrl = document.getElementById("photoYCtrl");
    if (zCtrl) { zCtrl.value = 100; const valEl = document.getElementById("photoZoomVal"); if (valEl) valEl.textContent = "100%"; }
    if (xCtrl) { xCtrl.value = 50; const valEl = document.getElementById("photoXVal"); if (valEl) valEl.textContent = "50%"; }
    if (yCtrl) { yCtrl.value = 50; const valEl = document.getElementById("photoYVal"); if (valEl) valEl.textContent = "50%"; }

    document.querySelectorAll(".photo-panel, #photo-layer").forEach(p => {
        p.dataset.zpX = 0;
        p.dataset.zpY = 0;
        p.dataset.zpScale = 1;
    });

    const fitBtn = document.getElementById("dockFitCanvasBtn");
    if (fitBtn) {
        fitBtn.classList.toggle("active", isContain);
        const icon = fitBtn.querySelector("i");
        if (icon) icon.className = isContain ? "fas fa-compress-arrows-alt" : "fas fa-expand-arrows-alt";
        fitBtn.title = isContain ? "Görseli Tuvale Doldur" : "Görseli Tuvale Sığdır";
    }

    if (typeof applyPhotoPos === "function") applyPhotoPos();
    document.querySelectorAll(".photo-panel, #photo-layer").forEach(p => {
        if (typeof _applyPhotoTransform === "function") _applyPhotoTransform(p);
    });
    if (typeof resizeCanvas === "function") resizeCanvas();
    if (typeof redrawAll === "function") redrawAll();
}
window.resetPhotoPos = resetPhotoPos;

window.getWebGLPhotoOptions = function(targetAdj) {
    if (!targetAdj && window.PhotoLayerManager) window.PhotoLayerManager.saveActiveState(true);
    
    const getVal = (id, def = 0) => {
        if (targetAdj) {
            if (targetAdj.filters && targetAdj.filters[id] !== undefined) {
                return parseFloat(targetAdj.filters[id]);
            }
            if (targetAdj.geometry && targetAdj.geometry[id] !== undefined) {
                return parseFloat(targetAdj.geometry[id]);
            }
            return def;
        }

        if (!window.PhotoLayerManager) {
            const el = document.getElementById(id);
            return el ? parseFloat(el.value) : def;
        }
        
        let total = 0;
        window.PhotoLayerManager.layers.forEach(l => {
            const val = l.state[id] !== undefined ? parseFloat(l.state[id]) : (document.getElementById(id) ? parseFloat(document.getElementById(id).value) : def);
            if (id === 'exposure' || id === 'contrast' || id === 'saturate') {
                total += (val - 100);
            } else {
                total += val;
            }
        });
        
        if (id === 'exposure' || id === 'contrast' || id === 'saturate') {
            return 100 + total;
        }
        return total;
    };

    // 1. Temel Işık (Pozlama, Kontrast, HDR Highlights & Shadows, Whites, Blacks)
    const expRaw = getVal('exposure', 100);
    // 100% -> 0 EV, 0% -> -2 EV, 200% -> +1.5 EV, 300% -> +3 EV
    const exposure = (expRaw - 100) / 100.0 * 1.5;
    
    const conRaw = getVal('contrast', 100);
    // 100% -> 0.0, 0% -> -0.8, 200% -> +0.8, 300% -> +1.5
    let contrast = (conRaw - 100) / 100.0 * 0.8;
    
    const highlights = getVal('highlightsCtrl', 0) / 100.0;
    const shadows = getVal('shadowsCtrl', 0) / 100.0;
    const blacks = getVal('blacksCtrl', 0) / 100.0;
    const whites = getVal('whitesCtrl', 0) / 100.0;

    // 2. Renk ve Beyaz Dengesi
    const temp = getVal('tempCtrl', 0) / 100.0;
    const tint = getVal('tintCtrl', 0) / 100.0;
    const satRaw = getVal('saturate', 100);
    let saturate = satRaw / 100.0;
    const vibrance = getVal('vibranceCtrl', 0) / 100.0;

    // 3. Detay & Efektler
    let sharpness = getVal('sharpnessCtrl', 0) / 100.0;
    let aiSharpenRaw = 0;

    if (targetAdj) {
        if (targetAdj.aiIntensity !== undefined && targetAdj.aiIntensity > 0) {
            aiSharpenRaw = Math.round(targetAdj.aiIntensity * 100);
        } else if (targetAdj.filters && targetAdj.filters.aiPhotoEnhanceSlider !== undefined) {
            aiSharpenRaw = parseFloat(targetAdj.filters.aiPhotoEnhanceSlider) || 0;
        }
    } else {
        aiSharpenRaw = getVal('aiPhotoEnhanceSlider', 0);
        // Staging AI Netleştirme sliderı entegrasyonu
        const stagingSlider = document.getElementById('stagingAiIntensitySlider');
        if (stagingSlider && window.PhotoStagingArchive && window.PhotoStagingArchive.aiTrayOpen) {
            aiSharpenRaw = parseFloat(stagingSlider.value) || 0;
        } else if (window.PhotoStagingArchive && window.PhotoStagingArchive.activeItemId) {
            const activeItem = window.PhotoStagingArchive.items && window.PhotoStagingArchive.items.find(it => it.id === window.PhotoStagingArchive.activeItemId);
            if (activeItem && activeItem.aiIntensity !== undefined && activeItem.aiIntensity > 0) {
                aiSharpenRaw = Math.round(activeItem.aiIntensity * 100);
            }
        }
    }

    const aiSharpen = aiSharpenRaw / 100.0;
    const isAiEnhanceEnabled = aiSharpen > 0;
    let clarity = getVal('clarityCtrl', 0) / 100.0;

    if (aiSharpen > 0) {
        clarity += aiSharpen * 0.45;
        sharpness += aiSharpen * 0.50;
        contrast += aiSharpen * 0.16;
        saturate += aiSharpen * 0.18;
    }
    const dehaze = getVal('dehazeCtrl', 0) / 100.0;
    const sepia = getVal('sepia', 0) / 100.0;
    const grayscale = getVal('grayscale', 0) / 100.0;
    const invert = getVal('invertCtrl', 0) / 100.0;
    const vignette = getVal('vignette', 0) / 100.0;
    const hueRaw = getVal('hueRotate', 0); // -180 .. +180
    const hueRotate = hueRaw / 360.0; // -0.5 .. +0.5
    const blur = getVal('fblur', 0); // 0 .. 50 px

    // 4. 8-Kanal Emlak HSL
    // Renk sırası: Red(0), Orange(1), Yellow(2), Green(3), Aqua(4), Blue(5), Purple(6), Magenta(7)
    const hslColors = ['red', 'orange', 'yellow', 'green', 'aqua', 'blue', 'purple', 'magenta'];
    const hslHue = new Float32Array(8);
    const hslSat = new Float32Array(8);
    const hslLum = new Float32Array(8);

    hslColors.forEach((color, idx) => {
        if (targetAdj && targetAdj.hsl && targetAdj.hsl[color]) {
            hslHue[idx] = (parseFloat(targetAdj.hsl[color].h) || 0.0) / 100.0;
            hslSat[idx] = (parseFloat(targetAdj.hsl[color].s) || 0.0) / 100.0;
            hslLum[idx] = (parseFloat(targetAdj.hsl[color].l) || 0.0) / 100.0;
        } else {
            const hEl = document.querySelector('.hsl-slider[data-color="' + color + '"][data-type="h"]');
            const sEl = document.querySelector('.hsl-slider[data-color="' + color + '"][data-type="s"]');
            const lEl = document.querySelector('.hsl-slider[data-color="' + color + '"][data-type="l"]');
            hslHue[idx] = hEl ? (parseFloat(hEl.value) / 100.0) : 0.0;
            hslSat[idx] = sEl ? (parseFloat(sEl.value) / 100.0) : 0.0;
            hslLum[idx] = lEl ? (parseFloat(lEl.value) / 100.0) : 0.0;
        }
    });

    // 4.1 Damlalıkla Seçilen Özel Renk (Targeted Color)
    const customCol = targetAdj ? targetAdj.targetColor : (window.customColorState && window.customColorState.active ? window.customColorState : null);
    const targetColor = (customCol && (customCol.active || customCol.hex)) ? {
        active: 1,
        hex: customCol.hex || '#ffffff',
        h: customCol.h || 0.0,
        s: customCol.s || 0.0,
        l: customCol.l || 0.0,
        shiftH: (customCol.shiftH || 0.0) / 100.0,
        shiftS: (customCol.shiftS || 0.0) / 100.0,
        shiftL: (customCol.shiftL || 0.0) / 100.0,
        range: customCol.range !== undefined ? customCol.range : 0.20
    } : {
        active: 0,
        hex: '#ffffff',
        h: 0.0, s: 0.0, l: 0.0,
        shiftH: 0.0, shiftS: 0.0, shiftL: 0.0,
        range: 0.20
    };

    // 5. Mimari Keystone & Geometri
    const vKeystone = getVal('keystoneV', 0) / 100.0;
    const hKeystone = getVal('keystoneH', 0) / 100.0;
    const rotate = getVal('keystoneRotate', 0);
    const aspect = getVal('keystoneAspect', 0) / 100.0;
    const zoom = getVal('keystoneZoom', 100) / 100.0;

    // 6. Yerel Maskeler
    const pmm = targetAdj ? (targetAdj.masks || null) : window.PhotoMasksManager;
    const radialMask = pmm ? (pmm.radial || {}) : {};
    const linearMask = pmm ? (pmm.linear || {}) : {};
    let radialMasks = pmm && typeof pmm.getActiveRadialMasks === 'function' ? pmm.getActiveRadialMasks() : (radialMask.active ? [radialMask] : (Array.isArray(pmm?.radialMasks) ? pmm.radialMasks : []));
    let linearMasks = pmm && typeof pmm.getActiveLinearMasks === 'function' ? pmm.getActiveLinearMasks() : (linearMask.active ? [linearMask] : (Array.isArray(pmm?.linearMasks) ? pmm.linearMasks : []));
    let aiMasks = pmm && typeof pmm.getActiveAiMasks === 'function' ? pmm.getActiveAiMasks() : (Array.isArray(pmm?.aiMasks) ? pmm.aiMasks : []);

    const aiMaskCanvas = pmm && typeof pmm.getCompositeAiCanvas === 'function' ? pmm.getCompositeAiCanvas() : (pmm?.aiMaskCanvas || null);
    const aiMaskBuffer = pmm && typeof pmm.getCompositeAiBuffer === 'function' ? pmm.getCompositeAiBuffer() : (pmm?.aiMaskBuffer || null);

    const _isExportingOverlayHide = !!(window.isExportingNow || window.isExportingVideo);
    const showMaskOverlay = (targetAdj || _isExportingOverlayHide) ? false : (pmm ? (pmm.showOverlay !== undefined ? pmm.showOverlay : true) : true);
    const showRadialOverlay = (targetAdj || _isExportingOverlayHide) ? false : (pmm ? (radialMask.showOverlay !== undefined ? radialMask.showOverlay : (!!showMaskOverlay && pmm.activeMaskType === 'radial')) : true);
    const showLinearOverlay = (targetAdj || _isExportingOverlayHide) ? false : (pmm ? (linearMask.showOverlay !== undefined ? linearMask.showOverlay : (!!showMaskOverlay && pmm.activeMaskType === 'linear')) : true);
    const activeMaskType = targetAdj ? null : (pmm ? (pmm.activeTool || pmm.activeMaskType) : null);

    return {
        exposure,
        contrast,
        highlights,
        shadows,
        blacks,
        whites,
        temp,
        tint,
        saturate,
        vibrance,
        sharpness,
        aiSharpen,
        isAiEnhanceEnabled,
        clarity,
        dehaze,
        sepia,
        grayscale,
        invert,
        vignette,
        hueRotate,
        blur,
        hslHue,
        hslSat,
        hslLum,
        targetColor,
        vKeystone,
        hKeystone,
        rotate,
        aspect,
        zoom,
        radialMask,
        linearMask,
        radialMasks,
        linearMasks,
        aiMasks,
        aiMaskCanvas,
        aiMaskBuffer,
        showMaskOverlay,
        showRadialOverlay,
        showLinearOverlay,
        activeMaskType
    };
};

window.getPhotoFilterOptions = window.getWebGLPhotoOptions;

let _photoRenderRaf = null;
function requestPhotoRepaint() {
    if (_photoRenderRaf) return;
    _photoRenderRaf = requestAnimationFrame(() => {
        _photoRenderRaf = null;
        const pl = document.getElementById('photo-layer');
        if (pl && typeof _applyPhotoTransform === 'function') _applyPhotoTransform(pl);
        document.querySelectorAll('.photo-panel').forEach(p => {
            if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(p);
        });
    });
}

function applyPhotoFilters(){
    window._photoFilterDirty = true;
    if(typeof isShowingBefore !== 'undefined' && isShowingBefore) { 
        if(typeof setOriginalView === 'function') setOriginalView(false); 
    }
    const exp=+$('exposure').value,con=+$('contrast').value,sat=+$('saturate').value;
    const blur=+$('fblur').value,sep=+$('sepia').value,hue=+$('hueRotate').value;
    const gray=+$('grayscale').value,inv=+$('invertCtrl').value,temp=+$('tempCtrl').value;
    const tint=+$('tintCtrl').value,vib=+$('vibranceCtrl').value;
    const sharp=+$('sharpnessCtrl').value,clarity=+$('clarityCtrl').value,dehaze=+$('dehazeCtrl').value;
    const hl = $('highlightsCtrl') ? +$('highlightsCtrl').value : 0;
    const sh = $('shadowsCtrl') ? +$('shadowsCtrl').value : 0;
    const wh = $('whitesCtrl') ? +$('whitesCtrl').value : 0;
    const bl = $('blacksCtrl') ? +$('blacksCtrl').value : 0;
    
    // UI Label güncellemeleri
    if($('exposureVal')) $('exposureVal').textContent=exp+'%';
    if($('contrastVal')) $('contrastVal').textContent=con+'%';
    if($('highlightsVal')) $('highlightsVal').textContent=hl;
    if($('shadowsVal')) $('shadowsVal').textContent=sh;
    if($('whitesVal')) $('whitesVal').textContent=wh;
    if($('blacksVal')) $('blacksVal').textContent=bl;
    if($('saturateVal')) $('saturateVal').textContent=sat+'%';
    if($('fblurVal')) $('fblurVal').textContent=blur+'px';
    if($('sepiaVal')) $('sepiaVal').textContent=sep+'%';
    if($('hueRotateVal')) $('hueRotateVal').textContent=hue+'°';
    if($('grayscaleVal')) $('grayscaleVal').textContent=gray+'%';
    if($('invertVal')) $('invertVal').textContent=inv+'%';
    if($('tempVal')) $('tempVal').textContent=temp;
    if($('tintVal')) $('tintVal').textContent=tint;
    if($('vibranceVal')) $('vibranceVal').textContent=vib;
    if($('sharpnessVal')) $('sharpnessVal').textContent=sharp;
    if($('clarityVal')) $('clarityVal').textContent=clarity;
    if($('dehazeVal')) $('dehazeVal').textContent=dehaze;
    let aiEnh = $('aiPhotoEnhanceSlider') ? +$('aiPhotoEnhanceSlider').value : 0;
    const stgSlider = document.getElementById('stagingAiIntensitySlider');
    if (stgSlider && window.PhotoStagingArchive && window.PhotoStagingArchive.aiTrayOpen) {
        aiEnh = parseFloat(stgSlider.value) || 0;
    } else if (window.PhotoStagingArchive && window.PhotoStagingArchive.activeItemId) {
        const activeItem = window.PhotoStagingArchive.items && window.PhotoStagingArchive.items.find(it => it.id === window.PhotoStagingArchive.activeItemId);
        if (activeItem && activeItem.aiIntensity !== undefined && activeItem.aiIntensity > 0) {
            aiEnh = Math.round(activeItem.aiIntensity * 100);
        }
    }
    if($('aiPhotoEnhanceLevelVal')) $('aiPhotoEnhanceLevelVal').textContent = aiEnh + '%';
    if($('aiPhotoEnhanceVal')) $('aiPhotoEnhanceVal').textContent = aiEnh + '%';

    
    const v=$('vignette').value;
    if(typeof vignetteLayer !== 'undefined' && vignetteLayer) vignetteLayer.style.opacity=v/100;
    if($('vignetteVal')) $('vignetteVal').textContent=v+'%';
    
    // Keystone etiketleri (varsa)
    if($('keystoneVVal')) $('keystoneVVal').textContent = ($('keystoneV') ? $('keystoneV').value : 0) + '°';
    if($('keystoneHVal')) $('keystoneHVal').textContent = ($('keystoneH') ? $('keystoneH').value : 0) + '°';
    if($('keystoneRotateVal')) $('keystoneRotateVal').textContent = ($('keystoneRotate') ? $('keystoneRotate').value : 0) + '°';
    if($('keystoneAspectVal')) $('keystoneAspectVal').textContent = ($('keystoneAspect') ? $('keystoneAspect').value : 0);
    if($('keystoneZoomVal')) $('keystoneZoomVal').textContent = ($('keystoneZoom') ? $('keystoneZoom').value : 100) + '%';
    
    if (window.WebGLPhotoEngine && window.WebGLPhotoEngine.initialized) {
        // WebGL devredeyken DOM filter'ı temizle (çift filtreleme ve bulanıklığı önle)
        if (typeof photoLayer !== 'undefined' && photoLayer) photoLayer.style.filter = 'none';
        document.querySelectorAll('.photo-panel').forEach(p => p.style.filter = 'none');
        
        // Canvas'ı GPU motoru ile yeniden çiz
        requestPhotoRepaint();
    } else {
        // WebGL desteklenmiyorsa eski CSS filtresi yedeği
        let effectiveSat=sat+vib*0.5 + (aiEnh * 0.18);
        let effectiveContrast=con+clarity*0.4+dehaze*0.3 + (aiEnh * 0.22);
        let effectiveBrightness=exp+dehaze*0.15 + (aiEnh * 0.02);
        let effectiveHue=hue+temp*0.3-tint*0.3;
        let filter='brightness('+effectiveBrightness+'%) contrast('+effectiveContrast+'%) saturate('+effectiveSat+'%) blur('+blur+'px) sepia('+sep+'%) hue-rotate('+effectiveHue+'deg) grayscale('+gray+'%) invert('+inv+'%)';
        if(sharp>0 || aiEnh > 0)filter+=' drop-shadow(0 0 0.5px rgba(0,0,0,'+((sharp*2 + aiEnh*0.8)/200)+'))';
        if (typeof photoLayer !== 'undefined' && photoLayer) photoLayer.style.filter=filter;
        document.querySelectorAll('.photo-panel').forEach(p=>p.style.filter=filter);
    }
}

function resetFilters(){
    Object.keys(FILTER_DEFAULTS).forEach(id=>{if($(id))$(id).value=FILTER_DEFAULTS[id]});
    document.querySelectorAll('.hsl-slider').forEach(s => {
        s.value = 0;
        const valSpan = document.getElementById('hsl_'+s.dataset.type+'_'+s.dataset.color+'Val');
        if(valSpan) valSpan.textContent = '0';
    });
    
    // Ton Eğrisini Sıfırla
    if (window.PhotoCurvesManager && typeof window.PhotoCurvesManager.resetAllChannels === 'function') {
        window.PhotoCurvesManager.resetAllChannels();
    }
    
    // Maskeleri Sıfırla
    if (window.PhotoMasksManager) {
        if (typeof window.PhotoMasksManager.resetAll === 'function') {
            window.PhotoMasksManager.resetAll();
        } else {
            window.PhotoMasksManager.toggleRadial(false);
            window.PhotoMasksManager.toggleLinear(false);
            window.PhotoMasksManager.toggleOverlay(false);
        }
    }

    // AI Netleştirmeyi Sıfırla
    if ($('aiPhotoEnhanceSlider')) $('aiPhotoEnhanceSlider').value = 0;
    if ($('aiPhotoEnhanceLevelVal')) $('aiPhotoEnhanceLevelVal').textContent = '0%';
    window._photoAiEnabled = false;
    if (typeof window.togglePhotoAiEnhance === 'function' && window._photoAiEnabled) {
        window.togglePhotoAiEnhance(false);
    }

    // Katmanları Sıfırla
    if (window.PhotoLayerManager && typeof window.PhotoLayerManager.reset === 'function') {
        window.PhotoLayerManager.reset();
    }

    // Aktif havuz görseli varsa onun kayıtlı ayarını da temizle
    if (window.PhotoStagingArchive && window.PhotoStagingArchive.activeItemId) {
        const activeItem = window.PhotoStagingArchive.items && window.PhotoStagingArchive.items.find(it => it.id === window.PhotoStagingArchive.activeItemId);
        if (activeItem) {
            activeItem.photoAdjustments = null;
        }
    }

    if(typeof processHSL === 'function') processHSL();
    applyPhotoFilters();
    if(typeof applyShadowHighlight === 'function') applyShadowHighlight();

    if (typeof window.recordHistoryImmediate === 'function' && !window.isHistoryRestoring) {
        window.recordHistoryImmediate('Filtreler Sıfırlandı');
    }
}

function autoFitPerspective() {
    const vKey = (document.getElementById('keystoneV') ? parseFloat(document.getElementById('keystoneV').value) : 0) / 100.0;
    const hKey = (document.getElementById('keystoneH') ? parseFloat(document.getElementById('keystoneH').value) : 0) / 100.0;
    const rotate = document.getElementById('keystoneRotate') ? parseFloat(document.getElementById('keystoneRotate').value) : 0;
    const aspect = (document.getElementById('keystoneAspect') ? parseFloat(document.getElementById('keystoneAspect').value) : 0) / 100.0;

    // Eğer hiçbir perspektif dönüşümü uygulanmamışsa %100'e getir
    if (Math.abs(vKey) < 0.001 && Math.abs(hKey) < 0.001 && Math.abs(rotate) < 0.001 && Math.abs(aspect) < 0.001) {
        const zoomEl = document.getElementById('keystoneZoom');
        if (zoomEl) zoomEl.value = 100;
        if (document.getElementById('keystoneZoomVal')) document.getElementById('keystoneZoomVal').textContent = '100%';
        applyPhotoFilters();
        return;
    }

    // Tepe noktası gölgelendiricisindeki projektif dönüşüm fonksiyonu
    function transform(x, y) {
        let px = x, py = y;
        const kY = vKey * 0.45;
        const kX = hKey * 0.45;
        let w = Math.max(1.0 - (py * kY + px * kX), 0.15);
        px /= w;
        py /= w;
        if (aspect > 0) py *= (1.0 + aspect * 0.5);
        else if (aspect < 0) px *= (1.0 - aspect * 0.5);
        if (Math.abs(rotate) > 0.0001) {
            const rad = (rotate * Math.PI) / 180.0;
            const c = Math.cos(rad), s = Math.sin(rad);
            const rx = px * c - py * s;
            const ry = px * s + py * c;
            px = rx; py = ry;
        }
        return { x: px, y: py };
    }

    // Deforme olmuş görselin 4 dış köşe noktası
    const corners = [
        transform(-1,  1), // Üst-Sol
        transform( 1,  1), // Üst-Sağ
        transform( 1, -1), // Alt-Sağ
        transform(-1, -1)  // Alt-Sol
    ];

    // Tuvalin 4 köşesinin ([-1, 1] x [-1, 1]) hiçbir boşluk bırakmadan
    // görselin içine tam girmesi için gereken minimum ölçeklendirme (zoom) faktörü
    let maxZoom = 1.0;
    for (let i = 0; i < 4; i++) {
        const p1 = corners[i];
        const p2 = corners[(i + 1) % 4];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        let nx = -dy;
        let ny = dx;
        let c = -(nx * p1.x + ny * p1.y);
        if (c < 0) {
            nx = -nx;
            ny = -ny;
            c = -c;
        }
        const requiredZoom = (Math.abs(nx) + Math.abs(ny)) / Math.max(c, 0.0001);
        if (requiredZoom > maxZoom) maxZoom = requiredZoom;
    }

    // % cinsinden tamsayı ve en az 100
    let zoomPercent = Math.max(100, Math.ceil(maxZoom * 100));
    const zoomEl = document.getElementById('keystoneZoom');
    if (zoomEl) {
        if (zoomPercent > parseInt(zoomEl.max || '200')) {
            zoomEl.max = zoomPercent + 20;
        }
        zoomEl.value = zoomPercent;
    }
    if (document.getElementById('keystoneZoomVal')) {
        document.getElementById('keystoneZoomVal').textContent = zoomPercent + '%';
    }
    applyPhotoFilters();
}

function resetPerspective() {
    ['keystoneV', 'keystoneH', 'keystoneRotate', 'keystoneAspect'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = 0;
    });
    const zoomEl = document.getElementById('keystoneZoom');
    if (zoomEl) zoomEl.value = 100;
    applyPhotoFilters();
}

window.autoFitPerspective = autoFitPerspective;
window.resetPerspective = resetPerspective;

function applyPreset(name){
    if (window.CustomPresetsManager && typeof name === 'string' && name.startsWith('preset_')) {
        return window.CustomPresetsManager.applyPreset(name);
    }
    const p = PRESETS[name];
    if(!p) {
        if (window.CustomPresetsManager) return window.CustomPresetsManager.applyPreset(name);
        return;
    }
    
    Object.keys(FILTER_DEFAULTS).forEach(id=>{if(document.getElementById(id))document.getElementById(id).value=FILTER_DEFAULTS[id]});
    Object.keys(p).forEach(k=>{if(document.getElementById(k))document.getElementById(k).value=p[k]});
    
    // CSS filtreleri / WebGL anında uygula
    if(typeof applyPhotoFilters === 'function') applyPhotoFilters();
    // Piksel motoru senkron çalıştır
    if(typeof processPixels === 'function') processPixels(true);
    if (window.PhotoStagingArchive && typeof window.PhotoStagingArchive.syncActiveItemAdjustments === 'function') {
        window.PhotoStagingArchive.syncActiveItemAdjustments();
    }
    if (typeof window.recordHistoryImmediate === 'function' && !window.isHistoryRestoring) {
        window.recordHistoryImmediate('Hazır Ayar: ' + name);
    }
}

function _preparePhoto(el){
    if(!el) return;
    el.dataset.zpReady = '1';
    if (!el.dataset.zpScale) el.dataset.zpScale = 1;
    if (!el.dataset.zpX) el.dataset.zpX = 0;
    if (!el.dataset.zpY) el.dataset.zpY = 0;
    
    el.style.overflow = 'hidden';
    el.style.isolation = 'isolate';
    if (el.classList && el.classList.contains('photo-panel') && !el.style.zIndex) {
        el.style.zIndex = '0';
    }
    
    let renderCanvas = el.querySelector('.photo-render-canvas');
    if (!renderCanvas) {
        renderCanvas = document.createElement('canvas');
        renderCanvas.className = 'photo-render-canvas';
        renderCanvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:1;';
        el.appendChild(renderCanvas);
    }
    
    let inner = el.querySelector('.photo-inner-zoom');
    if (!inner) {
        inner = document.createElement('div');
        inner.className = 'photo-inner-zoom';
        inner.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;background-size:cover;background-position:center;background-repeat:no-repeat;transform-origin:center center;transition:none;pointer-events:none;opacity:1;z-index:0;';
        el.appendChild(inner);
    }
    
    var bg = el.style.backgroundImage;
    if(bg && bg !== 'none') {
        inner.style.backgroundImage = bg;
        el.dataset.savedBg = bg;
        el.style.backgroundImage = 'none';
    } else if (el.dataset.savedBg && el.dataset.savedBg !== 'none') {
        inner.style.backgroundImage = el.dataset.savedBg;
        el.style.backgroundImage = 'none';
    } else if (inner.style.backgroundImage && inner.style.backgroundImage !== 'none') {
        el.dataset.savedBg = inner.style.backgroundImage;
    } else if (typeof uploadedImgUrl !== 'undefined' && uploadedImgUrl) {
        inner.style.backgroundImage = "url('" + uploadedImgUrl + "')";
        el.dataset.savedBg = "url('" + uploadedImgUrl + "')";
        el.style.backgroundImage = 'none';
    }
    
    _applyPhotoTransform(el);
}

function _applyPhotoTransform(el, options = {}){
    if(!el) return;
    var inner = el.querySelector('.photo-inner-zoom');
    var canvas = el.querySelector('.photo-render-canvas');
    if(!inner) {
        _preparePhoto(el);
        inner = el.querySelector('.photo-inner-zoom');
        canvas = el.querySelector('.photo-render-canvas');
        if(!inner) return;
    }

    // Dışarıdan yeni backgroundImage atanmışsa (şablon veya format değişiminde) inner + savedBg ile eşitle
    if (el.style.backgroundImage && el.style.backgroundImage !== 'none' && !el.style.backgroundImage.includes('url("")')) {
        inner.style.backgroundImage = el.style.backgroundImage;
        el.dataset.savedBg = el.style.backgroundImage;
        el.style.backgroundImage = 'none';
    } else if ((!inner.style.backgroundImage || inner.style.backgroundImage === 'none') && el.dataset.savedBg && el.dataset.savedBg !== 'none') {
        inner.style.backgroundImage = el.dataset.savedBg;
    } else if ((!inner.style.backgroundImage || inner.style.backgroundImage === 'none') && el.dataset.defaultTplBg && !(typeof isCanvaMode !== 'undefined' && isCanvaMode)) {
        inner.style.backgroundImage = "url('" + el.dataset.defaultTplBg + "')";
        el.dataset.savedBg = inner.style.backgroundImage;
    }
    
    var s = parseFloat(el.dataset.zpScale) || 1;
    var x = parseFloat(el.dataset.zpX) || 0;
    var y = parseFloat(el.dataset.zpY) || 0;
    
    var sX = (el.id === 'photo-layer' && document.getElementById('photoXCtrl')) ? document.getElementById('photoXCtrl').value : (parseFloat(el.dataset.sX) || 50);
    var sY = (el.id === 'photo-layer' && document.getElementById('photoYCtrl')) ? document.getElementById('photoYCtrl').value : (parseFloat(el.dataset.sY) || 50);
    
    inner.style.backgroundPosition = 'calc(' + sX + '% + ' + x + 'px) calc(' + sY + '% + ' + y + 'px)';
    inner.style.transform = 'translate(' + x + 'px, ' + y + 'px) scale(' + s + ')';
    inner.style.transformOrigin = 'center center';
    
    if (canvas) {
        _drawToNativeCanvas(el, inner, canvas, s, x, y, sX, sY);
    }
    
    if(typeof redrawAll === 'function') redrawAll(options);
}

function hasActiveWebGLFilters(opts) {
    if (!opts) return false;
    if (Math.abs(opts.exposure || 0) > 0.001) return true;
    if (Math.abs(opts.contrast || 0) > 0.001) return true;
    if (Math.abs(opts.highlights || 0) > 0.001) return true;
    if (Math.abs(opts.shadows || 0) > 0.001) return true;
    if (Math.abs(opts.whites || 0) > 0.001) return true;
    if (Math.abs(opts.blacks || 0) > 0.001) return true;
    if (Math.abs(opts.temp || 0) > 0.001) return true;
    if (Math.abs(opts.tint || 0) > 0.001) return true;
    if (Math.abs((opts.saturate !== undefined ? opts.saturate : 1.0) - 1.0) > 0.01) return true;
    if (Math.abs(opts.vibrance || 0) > 0.001) return true;
    if ((opts.sharpness || 0) > 0.001 || (opts.aiSharpen || 0) > 0.001) return true;
    if ((opts.clarity || 0) > 0.001 || (opts.dehaze || 0) > 0.001) return true;
    if ((opts.sepia || 0) > 0.001 || (opts.grayscale || 0) > 0.001 || (opts.invert || 0) > 0.001 || (opts.vignette || 0) > 0.001) return true;
    if (Math.abs(opts.hueRotate || 0) > 0.001 || (opts.blur || 0) > 0.001) return true;
    if (Math.abs(opts.vKeystone || 0) > 0.001 || Math.abs(opts.hKeystone || 0) > 0.001 || Math.abs(opts.rotate || 0) > 0.001 || Math.abs((opts.aspect || 0)) > 0.001) return true;
    if (opts.zoom !== undefined && Math.abs(opts.zoom - 1.0) > 0.001) return true;
    if (opts.hslHue && Array.from(opts.hslHue).some(v => Math.abs(v) > 0.001)) return true;
    if (opts.hslSat && Array.from(opts.hslSat).some(v => Math.abs(v) > 0.001)) return true;
    if (opts.hslLum && Array.from(opts.hslLum).some(v => Math.abs(v) > 0.001)) return true;
    if (opts.targetColor && opts.targetColor.active === 1 &&
        (Math.abs(opts.targetColor.shiftH) > 0.001 || Math.abs(opts.targetColor.shiftS) > 0.001 || Math.abs(opts.targetColor.shiftL) > 0.001)) return true;
    if (opts.radialMasks && opts.radialMasks.some(m => m.active)) return true;
    if (opts.linearMasks && opts.linearMasks.some(m => m.active)) return true;
    if (opts.aiMasks && opts.aiMasks.some(m => m.active)) return true;
    // Ton Eğrisi: eğri düz çizgi (varsayılan) değilse WebGL yolu zorunludur (LUT yalnızca GPU'da uygulanır)
    try {
        const pcm = window.PhotoCurvesManager;
        const cs = pcm ? (pcm.curves || (typeof pcm.getState === 'function' ? pcm.getState() : null)) : null;
        if (cs) {
            for (const ch of ['rgb', 'r', 'g', 'b']) {
                const pts = cs[ch];
                if (!Array.isArray(pts)) continue;
                if (pts.length !== 2) return true;
                const endMax = (pts[1][0] > 1.5) ? 255 : 1;
                if (pts[0][0] !== 0 || pts[0][1] !== 0 || pts[1][0] !== endMax || pts[1][1] !== endMax) return true;
            }
        }
    } catch (e) {}
    return false;
}
window.hasActiveWebGLFilters = hasActiveWebGLFilters;

window.drawPhotoToTargetCanvas = _drawToNativeCanvas;
function _drawToNativeCanvas(el, inner, canvas, scale, panX, panY, sliderX, sliderY) {
    let rawBg = inner.style.backgroundImage || el.dataset.savedBg || el.style.backgroundImage || '';
    if ((!rawBg || rawBg === 'none') && typeof uploadedImgUrl !== 'undefined' && uploadedImgUrl) {
        rawBg = "url('" + uploadedImgUrl + "')";
        inner.style.backgroundImage = rawBg;
    } else if ((!rawBg || rawBg === 'none') && el.id === 'photo-layer' && el.dataset.defaultTplBg) {
        rawBg = "url('" + el.dataset.defaultTplBg + "')";
        inner.style.backgroundImage = rawBg;
        el.dataset.savedBg = rawBg;
    }
    
    let imgUrl = rawBg.replace(/^url\(["']?/, '').replace(/["']?\)$/, '');
    if (!imgUrl || imgUrl === 'none') {
        let ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
    }
    
    window._nativeImgMap = window._nativeImgMap || new Map();
    if (!el._nativeImg || el._nativeImgSrc !== imgUrl) {
        const mappedImg = window._nativeImgMap.get(imgUrl);
        if (mappedImg && mappedImg.complete && mappedImg.naturalWidth > 0) {
            el._nativeImg = mappedImg;
            el._nativeImgSrc = imgUrl;
        } else if (window._globalNativeImgSrc === imgUrl && window._globalNativeImg && window._globalNativeImg.complete && window._globalNativeImg.naturalWidth > 0) {
            el._nativeImg = window._globalNativeImg;
            el._nativeImgSrc = imgUrl;
        } else {
            // Görsel yüklenirken CSS arka planını görünür tut ki 9:16 geçişlerinde tuval boş kalmasın
            inner.style.opacity = '1';
            let img = new Image();
            if (imgUrl.startsWith('http')) img.crossOrigin = 'anonymous';
            img.onload = () => {
                window._nativeImgMap.set(imgUrl, img);
                window._globalNativeImg = img;
                window._globalNativeImgSrc = imgUrl;
                el._nativeImg = img;
                el._nativeImgSrc = imgUrl;
                if (el.isConnected) {
                    _drawToNativeCanvas(el, inner, canvas, scale, panX, panY, sliderX, sliderY);
                }
            };
            img.src = imgUrl;
            if (img.complete && img.naturalWidth > 0) {
                window._nativeImgMap.set(imgUrl, img);
                window._globalNativeImg = img;
                window._globalNativeImgSrc = imgUrl;
                el._nativeImg = img;
                el._nativeImgSrc = imgUrl;
            } else {
                return;
            }
        }
    }
    
    let img = el._nativeImg;
    if (!img) return;
    if (img.tagName === 'IMG' && (!img.complete || (img.naturalWidth || 0) <= 0)) return;
    if ((img.naturalWidth || img.width || 0) <= 0 || (img.naturalHeight || img.height || 0) <= 0) return;
    
    let cContainer = document.getElementById('canvas-container');
    let cW = cContainer ? (parseInt(cContainer.style.width) || cContainer.offsetWidth || 1920) : 1920;
    let cH = cContainer ? (parseInt(cContainer.style.height) || cContainer.offsetHeight || 1080) : 1080;
    
    let boxW = (el.id === 'photo-layer') ? cW : (el.offsetWidth || cW);
    let boxH = (el.id === 'photo-layer') ? cH : (el.offsetHeight || cH);
    if (boxW <= 0) boxW = 1920;
    if (boxH <= 0) boxH = 1080;
    
    let activeScale = parseFloat(scale) || 1;
    let baseResMul = window.exportingScale ? window.exportingScale : 1.5;
    
    const isMainPhotoLayer = (el && el.id === 'photo-layer');
    let natW = (el && el.dataset.naturalW) ? parseFloat(el.dataset.naturalW) : (isMainPhotoLayer ? (window.uploadedImgW || img.naturalWidth || img.width || 1920) : (img.naturalWidth || img.width || window.uploadedImgW || 1920));
    let natH = (el && el.dataset.naturalH) ? parseFloat(el.dataset.naturalH) : (isMainPhotoLayer ? (window.uploadedImgH || img.naturalHeight || img.height || 1080) : (img.naturalHeight || img.height || window.uploadedImgH || 1080));
    if (!natW || natW <= 0) natW = 1920;
    if (!natH || natH <= 0) natH = 1080;

    if (!window.exportingScale) {
        let nativeScaleX = natW / boxW;
        let nativeScaleY = natH / boxH;
        let maxNativeScale = Math.max(nativeScaleX, nativeScaleY);
        // Canlı stüdyo düzenleme modunda tuval boyutu ekran ve doğal görsel oranına sabitlenir (1.0x - 2.0x).
        // Yakınlaştırma (zoom) ve kaydırma (pan) 2D canvas GPU matris dönüşümüyle (ctx.scale, ctx.translate)
        // donanım hızlandırmalı yapılır. Böylece fare tekerleğiyle yakınlaştıkça (zoom derinleştikçe)
        // 12 Megapiksel bellek tahsisi ve kasma yaşanmaz, 60-120 FPS akıcılık korunur.
        baseResMul = Math.min(2.0, Math.max(1.0, maxNativeScale));
    } else {
        baseResMul = window.exportingScale;
    }
    
    const HIGH_RES_MUL = baseResMul;
    
    let finalW = Math.max(1, Math.round(boxW * HIGH_RES_MUL));
    let finalH = Math.max(1, Math.round(boxH * HIGH_RES_MUL));
    
    // Güvenlik: Mobil tarayıcılarda (özellikle iOS Safari) canvas alan limiti 16.7 Milyon pikseldir.
    // Ancak RAM yetersizliğinde 6MP-12MP bile yarıda kesilebiliyor (GPU silent truncation).
    // Mobilde kesilme olmaması için stabil ve tam sığan 3 Megapiksele çekiyoruz.
    const isMob = typeof window.isMobileDevice === 'function' ? window.isMobileDevice() : window.innerWidth <= 768;
    const MAX_AREA = isMob ? 3000000 : 12000000;
    
    if ((finalW * finalH) > MAX_AREA) {
        const reductionRatio = Math.sqrt(MAX_AREA / (finalW * finalH));
        finalW = Math.max(1, Math.round(finalW * reductionRatio));
        finalH = Math.max(1, Math.round(finalH * reductionRatio));
    }
    
    if (canvas.width !== finalW || canvas.height !== finalH) {
        canvas.width = finalW;
        canvas.height = finalH;
        canvas.style.width = '100%';
        canvas.style.height = '100%';
    }
    
    let ctx = canvas.getContext('2d');
    if (!ctx || canvas.width <= 0 || canvas.height <= 0) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    let imgRatio = natW / natH;
    let boxRatio = canvas.width / canvas.height;
    const fitMode = window.photoFitMode || 'cover';
    const isContain = (fitMode === 'contain');
    const isStretch = (fitMode === 'stretch');
    
    let drawW, drawH;
    if (isStretch) {
        drawW = canvas.width;
        drawH = canvas.height;
    } else if (isContain) {
        if (imgRatio > boxRatio) {
            drawW = canvas.width;
            drawH = Math.round(canvas.width / imgRatio);
        } else {
            drawH = canvas.height;
            drawW = Math.round(canvas.height * imgRatio);
        }
    } else {
        if (imgRatio > boxRatio) {
            drawH = canvas.height;
            drawW = Math.round(natW * (canvas.height / natH));
        } else {
            drawW = canvas.width;
            drawH = Math.round(natH * (canvas.width / natW));
        }
    }
    
    let baseX = Math.round((canvas.width - drawW) * (sliderX / 100));
    let baseY = Math.round((canvas.height - drawH) * (sliderY / 100));
    
    let cx = Math.round(canvas.width / 2);
    let cy = Math.round(canvas.height / 2);
    
    const effectiveScaleX = canvas.width / boxW;
    const effectiveScaleY = canvas.height / boxH;
    let trX = Math.round(panX * effectiveScaleX);
    let trY = Math.round(panY * effectiveScaleY);
    
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(trX, trY);
    ctx.translate(-cx, -cy);
    
    ctx.imageSmoothingEnabled = true;
    const isFastInteracting = window._isPhotoDragging || window._isPhotoZooming;
    ctx.imageSmoothingQuality = isFastInteracting ? 'low' : 'high';
    
    let imageDrawn = false;
    if (window.isShowingBefore) {
        // Öncesi / Sonrası Orijinal Görünümü: Ham, filtrelenmemiş saf görseli çiz
        ctx.filter = 'none';
        let drawSourceImg = img;
        if (window.PhotoStagingArchive && Array.isArray(window.PhotoStagingArchive.items)) {
            const active = window.PhotoStagingArchive.items.find(it => it && it.id === window.PhotoStagingArchive.activeItemId);
            const origUrl = active ? (active.rawOriginalDataUrl || active.originalDataUrl) : null;
            if (origUrl && origUrl !== img.src) {
                if (!window._stagingOrigImgCache || window._stagingOrigImgCache._srcUrl !== origUrl) {
                    window._stagingOrigImgCache = new Image();
                    window._stagingOrigImgCache._srcUrl = origUrl;
                    window._stagingOrigImgCache.onload = function() {
                        if (window.isShowingBefore && typeof window.requestPhotoRepaint === 'function') {
                            window.requestPhotoRepaint();
                        }
                    };
                    window._stagingOrigImgCache.src = origUrl;
                }
                if (window._stagingOrigImgCache.complete && window._stagingOrigImgCache.naturalWidth > 0) {
                    drawSourceImg = window._stagingOrigImgCache;
                }
            }
        }
        try {
            if (drawSourceImg && (drawSourceImg.naturalWidth || drawSourceImg.width || 0) > 0 && drawW > 0 && drawH > 0) {
                ctx.drawImage(drawSourceImg, baseX, baseY, drawW, drawH);
                imageDrawn = true;
            }
        } catch (drawErr) {
            console.warn('Öncesi/Sonrası görsel çizim uyarısı:', drawErr);
        }
    } else if (window.WebGLPhotoEngine && !window.WebGLPhotoEngine.initialized && !window._warnedWebGLUninit) {
        window._warnedWebGLUninit = true;
        console.error('WebGLPhotoEngine aktif değil (initialized=false), fotoğraf/maske filtreleri 2D yedekte uygulanmıyor.');
    }

    if (window.WebGLPhotoEngine && window.WebGLPhotoEngine.initialized && typeof window.getWebGLPhotoOptions === 'function' && !imageDrawn) {
        const opts = window.getWebGLPhotoOptions();
        const hasFilters = hasActiveWebGLFilters(opts);
        
        if (!hasFilters) {
            // ⚡ SIFIR GECİKME: Hiçbir filtre aktif değilken doğrudan donanım hızlandırmalı GPU blit (0.2ms, 120 FPS akıcı!)
            ctx.filter = 'none';
            try {
                if (drawW > 0 && drawH > 0) {
                    ctx.drawImage(img, baseX, baseY, drawW, drawH);
                    imageDrawn = true;
                }
            } catch (drawErr) {
                console.warn('Doğrudan görsel çizim uyarısı:', drawErr);
            }
        } else {
            // ⚡ FİLTRELER AKTİFKEN: Sadece filtreler değiştiğinde WebGL render et;
            // Fotoğrafı taşırken (pan/zoom) her karede WebGL render çalıştırma, önbellekten çiz (0.2ms)!
            try {
                const imgKey = (img && img.src) ? img.src : '';
                if (window._photoFilterDirty || !el._cachedGlCanvas || el._cachedGlSrc !== imgKey || el._cachedGlCanvas.width !== drawW || el._cachedGlCanvas.height !== drawH) {
                    window.WebGLPhotoEngine.uploadImage(img);
                    const glCanvas = (drawW > 0 && drawH > 0) ? window.WebGLPhotoEngine.render(drawW, drawH, opts) : null;
                    if (glCanvas && glCanvas.width > 0 && glCanvas.height > 0) {
                        if (!el._cachedGlCanvas) {
                            el._cachedGlCanvas = document.createElement('canvas');
                        }
                        if (el._cachedGlCanvas.width !== drawW || el._cachedGlCanvas.height !== drawH) {
                            el._cachedGlCanvas.width = drawW;
                            el._cachedGlCanvas.height = drawH;
                        }
                        const cCtx = el._cachedGlCanvas.getContext('2d');
                        cCtx.clearRect(0, 0, drawW, drawH);
                        if (opts.blur && opts.blur > 0) {
                            cCtx.filter = 'blur(' + opts.blur + 'px)';
                        } else {
                            cCtx.filter = 'none';
                        }
                        cCtx.drawImage(glCanvas, 0, 0, drawW, drawH);
                        cCtx.filter = 'none';
                        el._cachedGlSrc = imgKey;
                        window._photoFilterDirty = false;
                    }
                }
                if (el._cachedGlCanvas && el._cachedGlCanvas.width > 0 && el._cachedGlCanvas.height > 0 && drawW > 0 && drawH > 0) {
                    ctx.drawImage(el._cachedGlCanvas, baseX, baseY, drawW, drawH);
                    imageDrawn = true;
                }
            } catch(err) {
                console.warn('WebGL render hatası, 2D fallback yapılıyor:', err);
                imageDrawn = false;
            }
        }
    }
    
    if (!imageDrawn) {
        let filter = inner.style.filter || el.style.filter;
        if (filter && filter !== 'none' && window.isExportingNow) {
            ctx.filter = filter;
        }
        try {
            if ((img.naturalWidth || img.width || 0) > 0 && drawW > 0 && drawH > 0) {
                ctx.drawImage(img, baseX, baseY, drawW, drawH);
                imageDrawn = true;
            }
        } catch (fallbackDrawErr) {
            console.warn('2D fallback drawImage uyarısı:', fallbackDrawErr);
        }
    }
    if (imageDrawn) {
        inner.style.opacity = '0';
    }
    ctx.restore();
}

// Şablon Değişimlerinde Filtrelerin Korunması İçin Observer
// Gelişmiş şablonlar (Dinamik, Elit vs.) DOM'u manuel olarak değiştirdiğinde
// filtrelerin kaybolmaması için canva-render-layer değişikliklerini dinliyoruz.
document.addEventListener('DOMContentLoaded', () => {
    const layer = document.getElementById('canva-render-layer');
    if (layer) {
        new MutationObserver((mutations) => {
            let shouldUpdate = false;
            mutations.forEach(m => {
                if (m.addedNodes.length > 0) {
                    const hasNonHandle = Array.from(m.addedNodes).some(n => !(n && n.classList && n.classList.contains('text-handle')));
                    if (hasNonHandle) shouldUpdate = true;
                }
            });
            if (shouldUpdate) {
                // Microtask seviyesinde anında çalıştır, böylece tarayıcı henüz ekranı çizmeden filtre uygulanır (sıfır gecikme/flicker)
                if (typeof applyPhotoFilters === 'function') applyPhotoFilters();
            }
        }).observe(layer, { childList: true, subtree: true });
    }
});



// end of file
window.PhotoLayerManager = {
    layers: [
        { id: 1, name: 'Katman 1', state: {} }
    ],
    activeIndex: 0,
    nextId: 2,
    
    saveActiveState: function(fastMode = false) {
        if (!this.layers[this.activeIndex]) return;
        const state = this.layers[this.activeIndex].state;
        
        const getV = (id) => document.getElementById(id) ? parseFloat(document.getElementById(id).value) : undefined;
        
        state.exposure = getV('exposure');
        state.contrast = getV('contrast');
        state.saturate = getV('saturate');
        state.highlightsCtrl = getV('highlightsCtrl');
        state.shadowsCtrl = getV('shadowsCtrl');
        state.whitesCtrl = getV('whitesCtrl');
        state.blacksCtrl = getV('blacksCtrl');
        state.tempCtrl = getV('tempCtrl');
        state.tintCtrl = getV('tintCtrl');
        state.vibranceCtrl = getV('vibranceCtrl');
        state.sharpnessCtrl = getV('sharpnessCtrl');
        state.clarityCtrl = getV('clarityCtrl');
        state.dehazeCtrl = getV('dehazeCtrl');
        state.aiPhotoEnhanceSlider = getV('aiPhotoEnhanceSlider');
        
        if (window.PhotoMasksManager && typeof window.PhotoMasksManager.getState === 'function') {
            state.masks = window.PhotoMasksManager.getState({ skipCanvasDataUrl: !!fastMode });
        }
    },
    
    loadActiveState: function() {
        if (!this.layers[this.activeIndex]) return;
        const state = this.layers[this.activeIndex].state;
        
        const setVal = (id, val, suffix = '') => {
            const el = document.getElementById(id);
            if (el && val !== undefined) {
                el.value = val;
                const valEl = document.getElementById(id + 'Val');
                if (valEl) valEl.textContent = val + suffix;
            }
        };
        
        setVal('exposure', state.exposure !== undefined ? state.exposure : 100, '%');
        setVal('contrast', state.contrast !== undefined ? state.contrast : 100, '%');
        setVal('saturate', state.saturate !== undefined ? state.saturate : 100, '%');
        setVal('highlightsCtrl', state.highlightsCtrl !== undefined ? state.highlightsCtrl : 0);
        setVal('shadowsCtrl', state.shadowsCtrl !== undefined ? state.shadowsCtrl : 0);
        setVal('whitesCtrl', state.whitesCtrl !== undefined ? state.whitesCtrl : 0);
        setVal('blacksCtrl', state.blacksCtrl !== undefined ? state.blacksCtrl : 0);
        setVal('tempCtrl', state.tempCtrl !== undefined ? state.tempCtrl : 0);
        setVal('tintCtrl', state.tintCtrl !== undefined ? state.tintCtrl : 0);
        setVal('vibranceCtrl', state.vibranceCtrl !== undefined ? state.vibranceCtrl : 0);
        setVal('sharpnessCtrl', state.sharpnessCtrl !== undefined ? state.sharpnessCtrl : 0);
        setVal('clarityCtrl', state.clarityCtrl !== undefined ? state.clarityCtrl : 0);
        setVal('dehazeCtrl', state.dehazeCtrl !== undefined ? state.dehazeCtrl : 0);
        setVal('aiPhotoEnhanceSlider', state.aiPhotoEnhanceSlider !== undefined ? state.aiPhotoEnhanceSlider : 0);
        
        if (document.getElementById('aiPhotoEnhanceLevelVal')) {
            const aiVal = state.aiPhotoEnhanceSlider !== undefined ? state.aiPhotoEnhanceSlider : 0;
            document.getElementById('aiPhotoEnhanceLevelVal').textContent = aiVal;
            window._photoAiEnabled = aiVal > 0;
        }
        
        if (window.PhotoMasksManager && typeof window.PhotoMasksManager.setState === 'function') {
            if (state.masks) {
                window.PhotoMasksManager.setState(state.masks);
            }
        }
        
        this.renderUI();
        if (typeof applyPhotoFilters === 'function') applyPhotoFilters();
    },
    
    addLayer: function() {
        this.saveActiveState();
        const layerId = this.nextId++;
        this.layers.push({
            id: layerId,
            name: 'Katman ' + layerId,
            state: {}
        });
        this.activeIndex = this.layers.length - 1;
        this.loadActiveState();
    },
    
    selectLayer: function(index) {
        if (this.activeIndex === index) return;
        this.saveActiveState();
        this.activeIndex = index;
        this.loadActiveState();
    },
    
    deleteLayer: function(index) {
        if (this.layers.length <= 1) return;
        if (this.activeIndex === index) {
            this.activeIndex = Math.max(0, index - 1);
        } else if (this.activeIndex > index) {
            this.activeIndex--;
        }
        this.layers.splice(index, 1);
        this.loadActiveState();
    },
    
    getState: function() {
        this.saveActiveState();
        return {
            layers: JSON.parse(JSON.stringify(this.layers)),
            activeIndex: this.activeIndex,
            nextId: this.nextId
        };
    },
    
    setState: function(saved) {
        if (saved && Array.isArray(saved.layers) && saved.layers.length > 0) {
            this.layers = JSON.parse(JSON.stringify(saved.layers));
            this.activeIndex = Math.max(0, Math.min(saved.activeIndex || 0, this.layers.length - 1));
            this.nextId = saved.nextId || (this.layers.length + 1);
        } else {
            this.reset();
            return;
        }
        this.renderUI();
        this.loadActiveState();
    },
    
    reset: function() {
        this.layers = [
            { id: 1, name: 'Katman 1', state: {} }
        ];
        this.activeIndex = 0;
        this.nextId = 2;
        this.renderUI();
    },
    
    renderUI: function() {
        const container = document.getElementById('photoLayerTabsContainer');
        if (!container) return;
        
        let html = '';
        this.layers.forEach((l, i) => {
            const isActive = i === this.activeIndex;
            const htmlClose = (this.layers.length > 1 && isActive) ? '<i class="fa-solid fa-times tab-close" onclick="event.stopPropagation(); window.PhotoLayerManager.deleteLayer(' + i + ')" title="Katmanı Sil"></i>' : '';
            html += '<div class="photo-layer-tab' + (isActive ? ' active' : '') + '" onclick="window.PhotoLayerManager.selectLayer(' + i + ')">' +
                    '<span>' + l.name + '</span>' +
                    htmlClose +
                    '</div>';
        });
        container.innerHTML = html;
    }
};

if (typeof document !== 'undefined') {
    const initPhotoLayers = () => {
        if (window.PhotoLayerManager) {
            window.PhotoLayerManager.renderUI();
        }
    };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initPhotoLayers);
    } else {
        setTimeout(initPhotoLayers, 50);
    }
}

// =========================================================================
// 🌟 BAĞIMSIZ FOTOĞRAF AYARLARI YÖNETİMİ (ISOLATED PHOTO ADJUSTMENTS)
// =========================================================================
window.capturePhotoAdjustments = function() {
    const filters = {};
    const filterIds = [
        'exposure', 'contrast', 'saturate', 'fblur', 'sepia', 'hueRotate',
        'grayscale', 'invertCtrl', 'vignette', 'shadowsCtrl', 'highlightsCtrl',
        'blacksCtrl', 'whitesCtrl', 'tempCtrl', 'tintCtrl', 'vibranceCtrl',
        'sharpnessCtrl', 'clarityCtrl', 'dehazeCtrl', 'aiPhotoEnhanceSlider'
    ];
    filterIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            filters[id] = parseFloat(el.value);
        } else if (typeof FILTER_DEFAULTS !== 'undefined' && FILTER_DEFAULTS[id] !== undefined) {
            filters[id] = FILTER_DEFAULTS[id];
        }
    });

    const geometry = {};
    ['keystoneV', 'keystoneH', 'keystoneRotate', 'keystoneAspect', 'keystoneZoom'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            geometry[id] = parseFloat(el.value);
        } else {
            geometry[id] = (id === 'keystoneZoom') ? 100 : 0;
        }
    });

    const hsl = {};
    const hslColors = ['red', 'orange', 'yellow', 'green', 'aqua', 'blue', 'purple', 'magenta'];
    hslColors.forEach(color => {
        hsl[color] = { h: 0, s: 0, l: 0 };
        ['h', 's', 'l'].forEach(type => {
            const slider = document.querySelector(`.hsl-slider[data-color="${color}"][data-type="${type}"]`);
            if (slider) hsl[color][type] = parseFloat(slider.value) || 0;
        });
    });

    let curves = null;
    if (window.PhotoCurvesManager && typeof window.PhotoCurvesManager.getState === 'function') {
        curves = window.PhotoCurvesManager.getState();
    }

    let masks = null;
    if (window.PhotoMasksManager && typeof window.PhotoMasksManager.getState === 'function') {
        masks = window.PhotoMasksManager.getState();
    }

    let layers = null;
    if (window.PhotoLayerManager && typeof window.PhotoLayerManager.getState === 'function') {
        layers = window.PhotoLayerManager.getState();
    }

    const targetColor = (window.customColorState && window.customColorState.active) ? {
        active: true,
        hex: window.customColorState.hex,
        h: window.customColorState.h,
        s: window.customColorState.s,
        l: window.customColorState.l,
        shiftH: window.customColorState.shiftH || 0,
        shiftS: window.customColorState.shiftS || 0,
        shiftL: window.customColorState.shiftL || 0,
        range: window.customColorState.range !== undefined ? window.customColorState.range : 0.20
    } : null;

    return {
        filters,
        geometry,
        hsl,
        targetColor,
        curves,
        masks,
        layers
    };
};

window.isPhotoAdjustmentsModified = function(adj) {
    if (!adj) return false;
    if (adj.aiIntensity !== undefined && adj.aiIntensity > 0.001) return true;
    const f = adj.filters || {};
    if (f.exposure !== undefined && Math.abs(f.exposure - 100) > 0.001) return true;
    if (f.contrast !== undefined && Math.abs(f.contrast - 100) > 0.001) return true;
    if (f.saturate !== undefined && Math.abs(f.saturate - 100) > 0.001) return true;

    const zeroIds = [
        'fblur', 'sepia', 'hueRotate', 'grayscale', 'invertCtrl', 'vignette',
        'shadowsCtrl', 'highlightsCtrl', 'blacksCtrl', 'whitesCtrl', 'tempCtrl',
        'tintCtrl', 'vibranceCtrl', 'sharpnessCtrl', 'clarityCtrl', 'dehazeCtrl',
        'aiPhotoEnhanceSlider'
    ];
    for (let i = 0; i < zeroIds.length; i++) {
        const val = f[zeroIds[i]];
        if (val !== undefined && Math.abs(val) > 0.001) return true;
    }

    const g = adj.geometry || {};
    if (g.keystoneZoom !== undefined && Math.abs(g.keystoneZoom - 100) > 0.001) return true;
    if (g.keystoneV !== undefined && Math.abs(g.keystoneV) > 0.001) return true;
    if (g.keystoneH !== undefined && Math.abs(g.keystoneH) > 0.001) return true;
    if (g.keystoneRotate !== undefined && Math.abs(g.keystoneRotate) > 0.001) return true;
    if (g.keystoneAspect !== undefined && Math.abs(g.keystoneAspect) > 0.001) return true;

    if (adj.hsl) {
        for (const c of Object.keys(adj.hsl)) {
            const hVal = adj.hsl[c];
            if (hVal && (Math.abs(hVal.h) > 0.001 || Math.abs(hVal.s) > 0.001 || Math.abs(hVal.l) > 0.001)) return true;
        }
    }

    if (adj.targetColor && adj.targetColor.active) {
        if (Math.abs(adj.targetColor.shiftH || 0) > 0.001 ||
            Math.abs(adj.targetColor.shiftS || 0) > 0.001 ||
            Math.abs(adj.targetColor.shiftL || 0) > 0.001) return true;
    }

    if (adj.layers && Array.isArray(adj.layers.layers)) {
        if (adj.layers.layers.length > 1) return true;
        const l0 = adj.layers.layers[0];
        if (l0 && l0.state && typeof l0.state === 'object') {
            for (const k of Object.keys(l0.state)) {
                const val = l0.state[k];
                if (k === 'exposure' || k === 'contrast' || k === 'saturate') {
                    if (val !== undefined && Math.abs(val - 100) > 0.001) return true;
                } else if (val !== undefined && Math.abs(val) > 0.001) {
                    return true;
                }
            }
        }
    }

    if (adj.curves) {
        for (const ch of ['rgb', 'r', 'g', 'b']) {
            const pts = adj.curves[ch];
            if (Array.isArray(pts)) {
                if (pts.length !== 2) return true;
                // Eğri noktaları 0..1 aralığında saklanır (eski kayıtlar 0..255 olabilir)
                const endMax = (pts[1][0] > 1.5) ? 255 : 1;
                if (pts[0][0] !== 0 || pts[0][1] !== 0 || pts[1][0] !== endMax || pts[1][1] !== endMax) return true;
            }
        }
    }

    if (adj.masks) {
        if (adj.masks.radial && adj.masks.radial.active) return true;
        if (adj.masks.linear && adj.masks.linear.active) return true;
        if (Array.isArray(adj.masks.radialMasks) && adj.masks.radialMasks.length > 0) return true;
        if (Array.isArray(adj.masks.linearMasks) && adj.masks.linearMasks.length > 0) return true;
        if (Array.isArray(adj.masks.aiMasks) && adj.masks.aiMasks.length > 0) return true;
    }

    return false;
};

window.restorePhotoAdjustments = function(adj) {
    if (!adj) return;

    if (adj.filters) {
        Object.keys(adj.filters).forEach(id => {
            const el = document.getElementById(id);
            if (el && adj.filters[id] !== undefined) {
                el.value = adj.filters[id];
            }
        });
    }


    if (adj.geometry) {
        Object.keys(adj.geometry).forEach(id => {
            const el = document.getElementById(id);
            if (el && adj.geometry[id] !== undefined) {
                el.value = adj.geometry[id];
            }
        });
    }


    if (adj.hsl) {
        Object.keys(adj.hsl).forEach(color => {
            ['h', 's', 'l'].forEach(type => {
                const val = (adj.hsl[color] && adj.hsl[color][type] !== undefined) ? adj.hsl[color][type] : 0;
                const slider = document.querySelector(`.hsl-slider[data-color="${color}"][data-type="${type}"]`);
                if (slider) slider.value = val;
                const valSpan = document.getElementById(`hsl_${type}_${color}Val`);
                if (valSpan) valSpan.textContent = val;
            });
        });
    }

    if (adj.targetColor && adj.targetColor.active) {
        window.customColorState = { ...adj.targetColor };
    } else {
        window.customColorState = null;
    }
    if (typeof window.syncCustomColorUI === 'function') {
        window.syncCustomColorUI();
    }


    if (window.PhotoLayerManager) {
        if (adj.layers) {
            window.PhotoLayerManager.setState(adj.layers);
        } else {
            window.PhotoLayerManager.reset();
        }
    }

    if (window.PhotoCurvesManager && typeof window.PhotoCurvesManager.setState === 'function') {
        if (adj.curves) {
            window.PhotoCurvesManager.setState(adj.curves);
        } else if (typeof window.PhotoCurvesManager.resetAllChannels === 'function') {
            window.PhotoCurvesManager.resetAllChannels();
        }
    }

    if (window.PhotoMasksManager) {
        if (adj.masks && typeof window.PhotoMasksManager.setState === 'function') {
            window.PhotoMasksManager.setState(adj.masks);
        } else if (typeof window.PhotoMasksManager.resetAll === 'function') {
            window.PhotoMasksManager.resetAll();
        }
    }

    if (typeof applyPhotoFilters === 'function') {
        applyPhotoFilters();
    }
    if (typeof processHSL === 'function') {
        processHSL();
    }
    if (typeof requestPhotoRepaint === 'function') {
        requestPhotoRepaint();
    }
};

/**
 * Belirli bir görseli verilen fotoğraf ayarlarına göre (WebGL veya 2D Canvas Fallback ile)
 * tam çözünürlüklü ve filtrelenmiş bir canvas olarak işleyip döndürür.
 */
window.renderPhotoWithAdjustments = function(sourceImg, adj) {
    if (!sourceImg) return null;
    const isModified = (adj && window.isPhotoAdjustmentsModified && window.isPhotoAdjustmentsModified(adj)) ||
                       (adj && adj.aiIntensity !== undefined && adj.aiIntensity > 0);
    if (!adj || !isModified) {
        return sourceImg;
    }

    if (window.WebGLPhotoEngine && window.WebGLPhotoEngine.initialized && typeof window.getWebGLPhotoOptions === 'function') {
        try {
            let prevCurvesState = null;
            if (adj.curves && window.PhotoCurvesManager) {
                prevCurvesState = window.PhotoCurvesManager.getState();
                window.PhotoCurvesManager.setState(adj.curves);
            }

            const photoOpts = window.getWebGLPhotoOptions(adj);
            photoOpts.showMaskOverlay = false;
            photoOpts.showRadialOverlay = false;
            photoOpts.showLinearOverlay = false;

            const processedCanvas = window.WebGLPhotoEngine.getProcessedCanvas(sourceImg, photoOpts);

            if (prevCurvesState && window.PhotoCurvesManager) {
                window.PhotoCurvesManager.setState(prevCurvesState);
            }

            if (processedCanvas) return processedCanvas;
        } catch(e) {
            console.error('WebGL renderPhotoWithAdjustments hatası: ', e);
        }
    }

    // Canvas 2D Fallback
    if (adj.filters) {
        const f = adj.filters;
        const tmpCanvas = document.createElement('canvas');
        const natW = sourceImg.naturalWidth || sourceImg.width || 1920;
        const natH = sourceImg.naturalHeight || sourceImg.height || 1080;
        tmpCanvas.width = natW;
        tmpCanvas.height = natH;
        const ctx = tmpCanvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        let filterParts = [];
        if (f.exposure !== undefined && Math.abs(f.exposure - 100) > 0.001) filterParts.push(`brightness(${f.exposure}%)`);
        if (f.contrast !== undefined && Math.abs(f.contrast - 100) > 0.001) filterParts.push(`contrast(${f.contrast}%)`);
        if (f.saturate !== undefined && Math.abs(f.saturate - 100) > 0.001) filterParts.push(`saturate(${f.saturate}%)`);
        if (f.grayscale !== undefined && f.grayscale > 0) filterParts.push(`grayscale(${f.grayscale}%)`);
        if (f.sepia !== undefined && f.sepia > 0) filterParts.push(`sepia(${f.sepia}%)`);
        if (f.hueRotate !== undefined && f.hueRotate !== 0) filterParts.push(`hue-rotate(${f.hueRotate}deg)`);
        if (f.fblur !== undefined && f.fblur > 0) filterParts.push(`blur(${f.fblur}px)`);
        if (f.invertCtrl !== undefined && f.invertCtrl > 0) filterParts.push(`invert(${f.invertCtrl}%)`);

        ctx.filter = filterParts.length > 0 ? filterParts.join(' ') : 'none';
        ctx.drawImage(sourceImg, 0, 0, natW, natH);
        ctx.filter = 'none';
        return tmpCanvas;
    }

    return sourceImg;
};

window.resetPhotoAdjustmentsToDefault = function(item) {
    if (typeof FILTER_DEFAULTS !== 'undefined') {
        Object.keys(FILTER_DEFAULTS).forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = FILTER_DEFAULTS[id];
        });
    } else {
        ['exposure', 'contrast', 'saturate'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = 100;
        });
    }


    ['keystoneV', 'keystoneH', 'keystoneRotate', 'keystoneAspect'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = 0;
    });
    const zoomEl = document.getElementById('keystoneZoom');
    if (zoomEl) zoomEl.value = 100;

    document.querySelectorAll('.hsl-slider').forEach(s => {
        s.value = 0;
        const valSpan = document.getElementById('hsl_' + s.dataset.type + '_' + s.dataset.color + 'Val');
        if (valSpan) valSpan.textContent = '0';
    });

    window.customColorState = null;
    if (typeof window.syncCustomColorUI === 'function') {
        window.syncCustomColorUI();
    }

    if (window.PhotoLayerManager && typeof window.PhotoLayerManager.reset === 'function') {
        window.PhotoLayerManager.reset();
    }

    if (window.PhotoCurvesManager && typeof window.PhotoCurvesManager.resetAllChannels === 'function') {
        window.PhotoCurvesManager.resetAllChannels();
    }

    if (window.PhotoMasksManager && typeof window.PhotoMasksManager.resetAll === 'function') {
        window.PhotoMasksManager.resetAll();
    }

    let aiEnhVal = 0;
    if (item && item.aiIntensity !== undefined && item.aiIntensity > 0) {
        aiEnhVal = Math.round(item.aiIntensity * 100);
    }
    const aiSlider = document.getElementById('aiPhotoEnhanceSlider');
    if (aiSlider) aiSlider.value = aiEnhVal;
    const aiLevelSpan = document.getElementById('aiPhotoEnhanceLevelVal');
    if (aiLevelSpan) aiLevelSpan.textContent = aiEnhVal + '%';
    window._photoAiEnabled = (aiEnhVal > 0);

    if (typeof applyPhotoFilters === 'function') {
        applyPhotoFilters();
    }
    if (typeof processHSL === 'function') {
        processHSL();
    }
    if (typeof requestPhotoRepaint === 'function') {
        requestPhotoRepaint();
    }
};

