// ==================== CANVAS CORE ====================
window.getCurrentPhotoState = function() {
    const pl = typeof getActiveV4Element === 'function' ? getActiveV4Element() : null;
    const sx = parseFloat(document.getElementById('photoXCtrl') ? document.getElementById('photoXCtrl').value : 50);
    const sy = parseFloat(document.getElementById('photoYCtrl') ? document.getElementById('photoYCtrl').value : 50);
    
    const container = document.getElementById('canvas-container');
    const defaultW = container ? (parseInt(container.style.width) || 1920) : 1920;
    const defaultH = container ? (parseInt(container.style.height) || 1080) : 1080;

    const pb = typeof getActivePhotoPanel === 'function' ? getActivePhotoPanel() : null;
    const pW = pb ? pb.w : defaultW;
    const pH = pb ? pb.h : defaultH;
    const pL = pb ? (pb.left !== undefined ? pb.left : (pb.x || 0)) : 0;
    const pT = pb ? (pb.top !== undefined ? pb.top : (pb.y || 0)) : 0;

    const isV4 = (pl && pl.dataset.zpReady === '1') || (typeof isCanvaMode !== 'undefined' && isCanvaMode);

    if (isV4 && pl) {
        return {
            v4: true,
            z: parseFloat(pl.dataset.zpScale) || 1,
            px: parseFloat(pl.dataset.zpX) || 0,
            py: parseFloat(pl.dataset.zpY) || 0,
            panelW: pW,
            panelH: pH,
            panelL: pL,
            panelT: pT,
            sliderX: sx,
            sliderY: sy
        };
    } else {
        const pLayer = document.getElementById('photo-layer');
        return {
            v4: false,
            z: parseInt(document.getElementById('photoZoomCtrl') ? document.getElementById('photoZoomCtrl').value : 100),
            px: sx,
            py: sy,
            panelW: pW,
            panelH: pH,
            panelL: pL,
            panelT: pT,
            sliderX: sx,
            sliderY: sy,
            extraZ: (pLayer && pLayer.dataset.zpReady === '1') ? (parseFloat(pLayer.dataset.zpScale) || 1) : 1,
            extraPx: (pLayer && pLayer.dataset.zpReady === '1') ? (parseFloat(pLayer.dataset.zpX) || 0) : 0,
            extraPy: (pLayer && pLayer.dataset.zpReady === '1') ? (parseFloat(pLayer.dataset.zpY) || 0) : 0
        };
    }
}

function resizeCanvas(){
    const w = document.querySelector('.canvas-wrapper');
    const pa = document.querySelector('.preview-area');
    if (!w || !pa) return;
    
    let canvasW = 1920;
    let canvasH = 1080;
    
    const formatSelect = document.getElementById('previewFormat');
    let hasImage = typeof uploadedImgUrl !== 'undefined' && uploadedImgUrl && typeof uploadedImgW !== 'undefined' && uploadedImgW > 0;
    const isMobile = (typeof window.isMobileDevice === 'function') 
        ? window.isMobileDevice() 
        : ((window.innerWidth <= 768) || /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));

    if (!hasImage && isMobile && !window.userHasManuallyChangedFormat) {
        const isLand = window.innerWidth > window.innerHeight;
        
        // Cihaz yönüne göre varsayılan formatı otomatik seç (Dikey için daha geniş 4:5 Instagram Portrait)
        if (formatSelect) {
            const targetFormat = isLand ? '16:9 Full HD (YouTube/Banner)' : '4:5 Instagram Portrait';
            if (formatSelect.value !== targetFormat) {
                formatSelect.value = targetFormat;
                const exportSelect = document.getElementById('exportFormat');
                if(exportSelect) exportSelect.value = targetFormat;
            }
        }

        canvasW = isLand ? 1920 : 1080;
        canvasH = isLand ? 1080 : 1350;
    } else if (hasImage && isMobile && !window.userHasManuallyChangedFormat) {
        // [MOBİL] Canvas oranı yüklenen görselin orijinal oranını korur
        canvasW = uploadedImgW;
        canvasH = uploadedImgH;
    } else if (formatSelect && typeof EXPORT_FORMATS !== 'undefined' && EXPORT_FORMATS[formatSelect.value]) {
        canvasW = EXPORT_FORMATS[formatSelect.value].w;
        canvasH = EXPORT_FORMATS[formatSelect.value].h;
    } else if (hasImage) {
        canvasW = uploadedImgW;
        canvasH = uploadedImgH;
    }
    
    if (typeof canvasEl !== 'undefined' && canvasEl) {
        canvasEl.style.width = canvasW + 'px';
        canvasEl.style.height = canvasH + 'px';
    }
    const drawLayerEl = document.getElementById('draw-layer');
    if (drawLayerEl && (drawLayerEl.width !== canvasW || drawLayerEl.height !== canvasH)) {
        drawLayerEl.width = canvasW;
        drawLayerEl.height = canvasH;
        drawLayerEl.style.width = canvasW + 'px';
        drawLayerEl.style.height = canvasH + 'px';
        if (typeof redrawAll === 'function') redrawAll();
    }
    if (window.SaberEngine && typeof window.SaberEngine.resize === 'function') {
        window.SaberEngine.resize(canvasW, canvasH);
    }
    if (window.ThreeDEngine && typeof window.ThreeDEngine.resize === 'function') {
        window.ThreeDEngine.resize(canvasW, canvasH);
    }
    
    const isMob = typeof window.isMobileDevice === 'function' ? window.isMobileDevice() : window.innerWidth <= 768;
    const isLand = isMob && window.innerWidth > window.innerHeight;
    
    let availableW = 1000;
    let availableH = 600;

    const isFullscreen = document.body.classList.contains('canvas-fullscreen-mode');

    if (isFullscreen) {
        const dockEl = document.getElementById('canvasBottomDock');
        const dH = dockEl ? (dockEl.offsetHeight || 34) + 26 : 60;
        availableW = Math.max(200, window.innerWidth - 20);
        availableH = Math.max(200, window.innerHeight - dH);
    } else if (isMob) {
        availableW = isLand ? window.innerWidth - 40 : window.innerWidth;
        availableH = isLand ? window.innerHeight - 40 : (window.innerHeight - 135);
    } else {
        // Masaüstü: preview-area içindeki gerçek alanı, alt dock çubuğunu ve ipucu metnini dinamik hesapla
        const dockEl = document.getElementById('canvasBottomDock');
        const hintEl = document.getElementById('canvasHint');
        const dockH = (dockEl && dockEl.offsetParent !== null) ? (dockEl.offsetHeight + 24) : 75;
        const hintH = (hintEl && hintEl.offsetParent !== null) ? (hintEl.offsetHeight + 10) : 25;
        const safetyPadding = 25;

        const pRect = pa.getBoundingClientRect();
        const baseContainerH = pRect.height > 100 ? pRect.height : (window.innerHeight - 80);
        const baseContainerW = pRect.width > 100 ? pRect.width : (window.innerWidth - 320);

        availableW = Math.max(200, baseContainerW - 40);
        availableH = Math.max(200, baseContainerH - dockH - hintH - safetyPadding);
    }
    
    const scaleW = availableW / canvasW;
    const scaleH = availableH / canvasH;
    
    // Mobilde dikey modda yatay/kare görseller için genişliği tam %100 ekrana oturt (yanlardaki boşlukları sıfırla)
    if (isMob && !isLand && canvasW >= canvasH) {
        scaleFactor = scaleW;
    } else {
        scaleFactor = Math.min(scaleW, scaleH);
    }
    
    window.scaleFactor = scaleFactor;
    
    w.style.width = (canvasW * scaleFactor) + 'px';
    w.style.height = (canvasH * scaleFactor) + 'px';
    w.style.aspectRatio = 'auto';
    
    if(typeof canvasEl !== 'undefined' && canvasEl) {
        canvasEl.style.transformOrigin = 'top left';
        canvasEl.style.transform = 'scale(' + scaleFactor + ')';
    }

    // Dinamik Handle Boyutlandırma (Görsel varken ikon/callout butonlarının küçülmesini engeller)
    let hScale = 1;
    if (scaleFactor > 0 && scaleFactor < 1) {
        // Masaüstü için net 1:1 boyut (ekranda 22px sabit kalır, devasa büyümez)
        // Mobil için hafifçe büyütülür (1.2x)
        const baseMultiplier = isMob ? 1.2 : 0.95;
        hScale = Math.min(isMob ? 2.8 : 2.0, (1 / scaleFactor) * baseMultiplier);
    } else if (isMob) {
        hScale = 1.15;
    }
    document.documentElement.style.setProperty('--handle-scale', hScale);
    if (typeof window.updateTextHandleLayout === 'function') {
        document.querySelectorAll('.el-selected, [data-locked="true"], .locked-el').forEach(sel => {
            if (!sel.closest('#threeDBoxHandlesOverlay')) window.updateTextHandleLayout(sel);
        });
    }
    if (window.ThreeDEngine && typeof window.ThreeDEngine.updateGizmo === 'function') {
        window.ThreeDEngine.updateGizmo();
    }
}

function applyStylePos(el,c){
    if(!el || !c) return;
    el.style.top='';
    el.style.bottom='';
    el.style.left='';
    el.style.right='';
    el.style.width='';
    el.style.height='';
    el.style.maxWidth='';
    el.style.transform='';
    
    // Canvas gerçek piksel çözünürlüğü (1920x1080, 3840x2160, 1200x630, 2480x3508 vb.)
    const canvasContainer = document.getElementById('canvas-container');
    const cW = canvasContainer ? (parseInt(canvasContainer.style.width) || canvasContainer.offsetWidth || 1920) : 1920;
    const cH = canvasContainer ? (parseInt(canvasContainer.style.height) || canvasContainer.offsetHeight || 1080) : 1080;
    const baseW = 1920;
    const baseH = 1080;
    const aspect = cW / cH;

    // Gerçek çözünürlük ölçeği (Resolution-based Scaling)
    let resScale = 1.0;
    if (aspect >= 1.6) {
        // Yatay Geniş (16:9, 4K 3840x2160, 1200x630 vb.)
        resScale = cH / baseH;
    } else if (aspect >= 1.2) {
        // Orta Yatay (3:2 1200x800, 4:3 1600x1200, A4 Yatay 3508x2480 vb.)
        resScale = (cW / baseW) * 0.40 + (cH / baseH) * 0.48;
    } else if (aspect >= 0.85) {
        // Kare / Yakın Kare (1:1 1080x1080, 1920x1920, 4:5 1080x1350 vb.)
        resScale = (cW / baseW) * 1.20;
    } else {
        // Dikey / Story / A4 Dikey (9:16 1080x1920, A4 Dikey 2480x3508 vb.)
        resScale = (cW / baseW) * 1.15;
    }

    // Dengeli ve zarif 1.18x baz çarpan
    const finalScale = resScale * 1.18;

    // Standart dış çerçeve aktifse köşe öğelerinin (rozet/fiyat/detay) dar formatlarda çerçeve çizgisine taşmasını önle
    let minFrameMargin = 0;
    const tfEl = document.getElementById('tplOuterFrame');
    const tfCfg = (window.TemplateFrame && window.TemplateFrame.config) ? window.TemplateFrame.config : null;
    if (tfCfg && tfCfg.enabled !== false && (!tfEl || tfEl.style.display !== 'none')) {
        const fScale = Math.max(0.75, Math.sqrt((cW / baseW) * (cH / baseH)));
        const fInset = Math.round(((tfCfg.inset !== undefined) ? parseFloat(tfCfg.inset) : 36) * fScale);
        const fBw = Math.max(1, ((tfCfg.borderWidth !== undefined) ? parseFloat(tfCfg.borderWidth) : 2) * fScale);
        minFrameMargin = Math.ceil(fInset + fBw + Math.round(14 * fScale));
    }

    // Koordinatları formata göre oranla
    if(c.top!==undefined) {
        let val = typeof c.top==='number' ? c.top : parseFloat(c.top);
        if(typeof c.top === 'number') val = Math.round(val * (cH / baseH));
        if(minFrameMargin > 0 && !isNaN(val)) val = Math.max(val, minFrameMargin);
        el.style.top = val + 'px';
    }
    if(c.bottom!==undefined) {
        let val = typeof c.bottom==='number' ? c.bottom : parseFloat(c.bottom);
        if(typeof c.bottom === 'number') val = Math.round(val * (cH / baseH));
        if(minFrameMargin > 0 && !isNaN(val)) val = Math.max(val, minFrameMargin);
        el.style.bottom = val + 'px';
    }
    if(c.left!==undefined) {
        let val = typeof c.left==='number' ? c.left : parseFloat(c.left);
        if(typeof c.left === 'number') val = Math.round(val * (cW / baseW));
        if(minFrameMargin > 0 && !isNaN(val)) val = Math.max(val, minFrameMargin);
        el.style.left = val + 'px';
    }
    if(c.right!==undefined) {
        let val = typeof c.right==='number' ? c.right : parseFloat(c.right);
        if(typeof c.right === 'number') val = Math.round(val * (cW / baseW));
        if(minFrameMargin > 0 && !isNaN(val)) val = Math.max(val, minFrameMargin);
        el.style.right = val + 'px';
    }
    if (el.id === 'elDetails') {
        if (aspect < 0.85) {
            el.style.maxWidth = Math.max(220, Math.round(cW * 0.84)) + 'px';
            el.style.overflowWrap = 'break-word';
            el.style.wordBreak = 'normal';
        } else {
            el.style.maxWidth = Math.max(300, Math.round(cW * 0.72)) + 'px';
        }
    }
    if (el.id === 'elPrice') {
        el.style.whiteSpace = 'nowrap';
        el.style.wordBreak = 'normal';
    }
    
    if(c.transform) el.style.transform = c.transform;
    el.style.background = c.bg || c.background || '';
    el.style.color = c.color || '';
    
    // Kenarlıklar ve köşe yuvarlama (önce eski stilleri sıfırla, sonra sırayla uygula)
    el.style.border = '';
    el.style.borderTop = '';
    el.style.borderBottom = '';
    el.style.borderLeft = '';
    el.style.borderRight = '';
    if (c.border) el.style.border = c.border;
    if (c.borderTop) el.style.borderTop = c.borderTop;
    if (c.borderBottom) el.style.borderBottom = c.borderBottom;
    if (c.borderLeft) el.style.borderLeft = c.borderLeft;
    if (c.borderRight) el.style.borderRight = c.borderRight;
    
    if(c.radius!==undefined) {
        let rVal = typeof c.radius === 'number' ? Math.max(0, Math.round(c.radius * (finalScale / 1.18))) + 'px' : c.radius;
        el.style.borderRadius = rVal;
    } else {
        el.style.borderRadius = '';
    }
    
    // Padding'i format oranına göre ölçekle
    if(c.padding) {
        const scaledPadding = c.padding.replace(/(\d+(\.\d+)?)px/g, (match, num) => {
            return Math.max(0, Math.round(parseFloat(num) * (finalScale / 1.18))) + 'px';
        });
        el.style.padding = scaledPadding;
    } else {
        el.style.padding = '';
    }
    
    // FONT VE TİPOGRAFİ ÖZELLİKLERİ (EKSİKSİZ UYGULA)
    if(c.fontSize) {
        let rawSize = typeof c.fontSize === 'number' ? c.fontSize : parseFloat(c.fontSize);
        let finalFontSize = Math.max(11, Math.round(rawSize * finalScale));
        el.style.fontSize = finalFontSize + 'px';
        el.dataset.defaultFont = finalFontSize.toString();
    }
    el.style.fontFamily = c.fontFamily || '';
    el.style.fontWeight = c.fontWeight || '';
    el.style.fontStyle = c.fontStyle || 'normal';
    el.style.textTransform = c.textTransform || 'none';
    el.style.letterSpacing = c.letterSpacing || '';
    el.style.lineHeight = c.lineHeight || '';
    el.style.boxShadow = c.boxShadow || '';
    el.style.textShadow = c.textShadow || '';
    if(c.backdropFilter) {
        el.style.backdropFilter = c.backdropFilter;
        el.style.webkitBackdropFilter = c.backdropFilter;
    } else {
        el.style.backdropFilter = '';
        el.style.webkitBackdropFilter = '';
    }
    
    el.dataset.storedBgHex='#0f172a';
    el.dataset.storedBgOpacity='85';
    el.dataset.rotation='0';
    el.dataset.shadowVal='0';
    el.dataset.blurVal='0';
    el.dataset.storedBorderColor='#38bdf8';
    el.dataset.storedBorderWidth='0';
}

window.fixStandartLayout = function() {
    try {
        var ctn = document.getElementById('canvas-container');
        if (!ctn) return;
        var cW = parseInt(ctn.style.width, 10) || ctn.offsetWidth || 1920;
        var cH = parseInt(ctn.style.height, 10) || ctn.offsetHeight || 1080;
        var priceEl = document.getElementById('elPrice');
        var detailsEl = document.getElementById('elDetails');
        if (priceEl && typeof window.fitCanvaSingleLine === 'function') {
            priceEl.style.whiteSpace = 'nowrap';
            priceEl.style.wordBreak = 'normal';
            window.fitCanvaSingleLine(priceEl, 'price', cW);
        }
        if (priceEl && detailsEl && priceEl.style.display !== 'none' && detailsEl.style.display !== 'none') {
            var rP = priceEl.getBoundingClientRect();
            var rD = detailsEl.getBoundingClientRect();
            if (rP.width > 0 && rD.width > 0 && !(rD.right < rP.left - 8 || rD.left > rP.right + 8 || rD.bottom < rP.top - 6 || rD.top > rP.bottom + 6)) {
                var zoom = (ctn.offsetWidth > 0 && rP.width > 0) ? (ctn.getBoundingClientRect().width / cW) : 1;
                if (!zoom || zoom <= 0) zoom = 1;
                var priceTopInCanvas = (rP.top - ctn.getBoundingClientRect().top) / zoom;
                var gap = Math.max(14, Math.round(cH * 0.016));
                detailsEl.style.top = '';
                detailsEl.style.bottom = Math.max(16, Math.round(cH - priceTopInCanvas + gap)) + 'px';
                detailsEl.style.maxWidth = Math.round(cW * 0.84) + 'px';
            }
        }
    } catch(e) {}
};

function calculateTransformParams(ref, curr) {
    if(!ref || !curr) return { scale: 1, dx: 0, dy: 0, v4: false };
    
    let imgW = typeof uploadedImgW !== 'undefined' ? uploadedImgW : 1920;
    let imgH = typeof uploadedImgH !== 'undefined' ? uploadedImgH : 1080;
    
    function getMetricsForState(s) {
        let AbsCX, AbsCY, TotalScale;
        let pW = s.panelW || 1920;
        let pH = s.panelH || 1080;
        let pL = s.panelL || 0;
        let pT = s.panelT || 0;
        let sX = s.sliderX !== undefined ? s.sliderX : 50;
        let sY = s.sliderY !== undefined ? s.sliderY : 50;
        
        if (s.v4) {
            let coverScale = Math.max(pW / imgW, pH / imgH);
            TotalScale = coverScale * s.z;
            
            // Calculate base offset due to background-position
            let offsetX = pW / 2 - (imgW * coverScale) / 2;
            let offsetY = pH / 2 - (imgH * coverScale) / 2;
            if (imgW * coverScale > pW) {
                offsetX = (pW - imgW * coverScale) * (sX / 100);
            }
            if (imgH * coverScale > pH) {
                offsetY = (pH - imgH * coverScale) * (sY / 100);
            }
            
            let BaseLocalCX = offsetX + (imgW * coverScale) / 2;
            let BaseLocalCY = offsetY + (imgH * coverScale) / 2;
            
            // Apply scale distance transform
            let DistX = BaseLocalCX - pW / 2;
            let DistY = BaseLocalCY - pH / 2;
            
            let ScaledLocalCX = pW / 2 + DistX * s.z;
            let ScaledLocalCY = pH / 2 + DistY * s.z;
            
            // Apply translation (scaled by z since it's a DOM transform)
            AbsCX = ScaledLocalCX + s.px * s.z + pL;
            AbsCY = ScaledLocalCY + s.py * s.z + pT;
        } else {
            let coverScale = Math.max(pW / imgW, pH / imgH);
            if (s.z != 100) coverScale = (pW * (s.z / 100)) / imgW;
            TotalScale = coverScale * (s.extraZ || 1);
            
            let offsetX = pW / 2 - (imgW * coverScale) / 2;
            let offsetY = pH / 2 - (imgH * coverScale) / 2;
            if (imgW * coverScale > pW) {
                offsetX = (pW - imgW * coverScale) * (s.px / 100);
            }
            if (imgH * coverScale > pH) {
                offsetY = (pH - imgH * coverScale) * (s.py / 100);
            }
            let BaseLocalCX = offsetX + (imgW * coverScale) / 2;
            let BaseLocalCY = offsetY + (imgH * coverScale) / 2;
            
            let DistX = BaseLocalCX - pW / 2;
            let DistY = BaseLocalCY - pH / 2;
            
            let ScaledLocalCX = pW / 2 + DistX * (s.extraZ || 1);
            let ScaledLocalCY = pH / 2 + DistY * (s.extraZ || 1);
            
            AbsCX = ScaledLocalCX + (s.extraPx || 0) * (s.extraZ || 1) + pL;
            AbsCY = ScaledLocalCY + (s.extraPy || 0) * (s.extraZ || 1) + pT;
        }
        return { AbsCX, AbsCY, TotalScale };
    }
    
    let m1 = getMetricsForState(ref);
    let m2 = getMetricsForState(curr);
    
    let relScale = m1.TotalScale === 0 ? 1 : m2.TotalScale / m1.TotalScale;
    let dx = m2.AbsCX - m1.AbsCX * relScale;
    let dy = m2.AbsCY - m1.AbsCY * relScale;
    
    return { scale: relScale, dx: dx, dy: dy, v4: curr.v4 };
}

// ==================== CANVAS BOTTOM DOCK CONTROLLER ====================
window.updateDockLockUI = function(isLocked) {
    const dockBtn = document.getElementById('dockLockBtn');
    const dockIcon = document.getElementById('dockLockIcon');
    const dockText = document.getElementById('dockLockText');
    if (!dockBtn) return;

    if (isLocked) {
        dockBtn.className = 'dock-btn lock-active';
        if (dockIcon) dockIcon.innerHTML = '<i class="fa-solid fa-thumbtack"></i>';
        if (dockText) dockText.innerText = 'Sabit';
        dockBtn.title = 'Görüntü sabitlendi. Tıklayarak serbest bırakın';
    } else {
        dockBtn.className = 'dock-btn lock-unlocked';
        if (dockIcon) dockIcon.innerHTML = '<i class="fa-solid fa-lock-open"></i>';
        if (dockText) dockText.innerText = 'Serbest';
        dockBtn.title = 'Görüntü serbest. Fotoğrafı sürükleyip ölçekleyebilirsiniz';
    }
};

window.updatePhotoLockState = function(isLocked) {
    window.isPhotoLocked = !!isLocked;
    document.body.classList.toggle('photo-unlocked', !isLocked);

    const lockToggle = document.getElementById('photoLockToggle');
    if (lockToggle) lockToggle.checked = !!isLocked;

    const lockBtn = document.getElementById('lockPhotoBtn');
    if (lockBtn) lockBtn.classList.toggle('active', !!isLocked);

    if (window.AppState && window.AppState.photo) {
        window.AppState.photo.isLocked = !!isLocked;
    }

    if (!isLocked) {
        if (typeof setDrawMode === 'function') setDrawMode('off');
        else if (typeof window.setDrawMode === 'function') window.setDrawMode('off');
        document.querySelectorAll('.poly-marquee-box').forEach(el => el.remove());
        if (typeof deselectAll === 'function') deselectAll();
    }

    window.updateDockLockUI(!!isLocked);
    if (window.ThreeDEngine && typeof window.ThreeDEngine.onPhotoLockChanged === 'function') {
        window.ThreeDEngine.onPhotoLockChanged(!!isLocked);
    }
};

window.togglePhotoLockFromDock = function() {
    const newState = !window.isPhotoLocked;
    window.updatePhotoLockState(newState);
};

// ==================== FORMAT BAZLI ÖZEL KADRAJ HAFIZASI ====================
window._formatFramingState = window._formatFramingState || {};

/**
 * Mevcut seçili format için fotoğrafın kadraj ve ölçek değerlerini kaydeder.
 */
window.savePhotoFramingForCurrentFormat = function(targetEl) {
    if (window._isApplyingToCanvas || window.isRestoringState) return;
    const el = targetEl || document.getElementById('photo-layer') || document.querySelector('.photo-panel');
    if (!el) return;
    const formatName = (document.getElementById('exportFormat') || document.getElementById('previewFormat') || {}).value || '16:9 Full HD (YouTube/Banner)';
    
    const zpScale = parseFloat(el.dataset.zpScale) || 1;
    const zpX = parseFloat(el.dataset.zpX) || 0;
    const zpY = parseFloat(el.dataset.zpY) || 0;
    const sX = (el.id === 'photo-layer' && document.getElementById('photoXCtrl')) ? parseFloat(document.getElementById('photoXCtrl').value) : (parseFloat(el.dataset.sX) || 50);
    const sY = (el.id === 'photo-layer' && document.getElementById('photoYCtrl')) ? parseFloat(document.getElementById('photoYCtrl').value) : (parseFloat(el.dataset.sY) || 50);

    const cContainer = document.getElementById('canvas-container');
    const boxW = cContainer ? (parseInt(cContainer.style.width) || cContainer.offsetWidth || 1920) : 1920;
    const boxH = cContainer ? (parseInt(cContainer.style.height) || cContainer.offsetHeight || 1080) : 1080;

    window._formatFramingState[formatName] = {
        zpScale,
        zpX,
        zpY,
        sX,
        sY,
        boxW,
        boxH,
        userAdjusted: true,
        timestamp: Date.now()
    };

    // Staging görsel havuzunda aktif olan görsele de bu kadrajı anında yaz
    if (window.PhotoStagingArchive && window.PhotoStagingArchive.activeItemId && Array.isArray(window.PhotoStagingArchive.items)) {
        const activeStagingItem = window.PhotoStagingArchive.items.find(it => it.id === window.PhotoStagingArchive.activeItemId);
        if (activeStagingItem) {
            activeStagingItem.formatFramingState = activeStagingItem.formatFramingState || {};
            activeStagingItem.formatFramingState[formatName] = Object.assign({}, window._formatFramingState[formatName]);
            if (typeof window.PhotoStagingArchive.updateItemThumbnailDebounced === 'function') {
                window.PhotoStagingArchive.updateItemThumbnailDebounced(activeStagingItem.id);
            }
        }
    }

    if (typeof window.updateQuickFormatBadges === 'function') {
        window.updateQuickFormatBadges();
    }
};

/**
 * Belirtilen format için daha önce kaydedilmiş bir özel kadraj varsa uygular.
 * @returns {boolean} Kayıtlı kadraj bulunduysa true, yoksa false
 */
window.restorePhotoFramingForFormat = function(formatName) {
    if (!formatName || !window._formatFramingState || !window._formatFramingState[formatName]) return false;
    const saved = window._formatFramingState[formatName];
    if (!saved || !saved.userAdjusted) return false;

    const el = document.getElementById('photo-layer') || document.querySelector('.photo-panel');
    if (!el) return false;

    el.dataset.zpScale = saved.zpScale;
    el.dataset.zpX = saved.zpX;
    el.dataset.zpY = saved.zpY;
    el.dataset.sX = saved.sX;
    el.dataset.sY = saved.sY;

    const xCtrl = document.getElementById('photoXCtrl');
    const yCtrl = document.getElementById('photoYCtrl');
    if (xCtrl) {
        xCtrl.value = saved.sX;
        const xVal = document.getElementById('photoXVal');
        if (xVal) xVal.textContent = Math.round(saved.sX || 50) + '%';
    }
    if (yCtrl) {
        yCtrl.value = saved.sY;
        const yVal = document.getElementById('photoYVal');
        if (yVal) yVal.textContent = Math.round(saved.sY || 50) + '%';
    }
    const zCtrl = document.getElementById('photoZoomCtrl');
    if (zCtrl) {
        zCtrl.value = Math.round((saved.zpScale || 1) * 100);
        const zVal = document.getElementById('photoZoomVal');
        if (zVal) zVal.textContent = zCtrl.value + '%';
    }

    if (typeof _applyPhotoTransform === 'function') {
        _applyPhotoTransform(el);
    }
    return true;
};

/**
 * Format Popoverındaki çiplere özel kadraj rozeti ekler
 */
window.updateQuickFormatBadges = function() {
    const pop = document.getElementById('dockFormatPopover');
    if (!pop || !window._formatFramingState) return;

    pop.querySelectorAll('.dock-format-chip').forEach(chip => {
        const fKey = chip.getAttribute('data-format');
        const hasCustom = !!(window._formatFramingState[fKey] && window._formatFramingState[fKey].userAdjusted);
        let dot = chip.querySelector('.format-custom-dot');
        if (hasCustom) {
            if (!dot) {
                dot = document.createElement('span');
                dot.className = 'format-custom-dot';
                dot.style.cssText = 'position:absolute; top:4px; right:4px; width:7px; height:7px; background:#10b981; border-radius:50%; box-shadow:0 0 6px #10b981;';
                dot.title = 'Özel kadraj ayarlandı';
                chip.style.position = 'relative';
                chip.appendChild(dot);
            }
        } else if (dot) {
            dot.remove();
        }
    });
};

window.quickSetFormat = function(formatKey) {
    // Önceki formattaki kadrajı hafızaya al
    if (typeof window.savePhotoFramingForCurrentFormat === 'function') {
        window.savePhotoFramingForCurrentFormat();
    }

    window.userHasManuallyChangedFormat = true;
    const exp = document.getElementById('exportFormat');
    const prv = document.getElementById('previewFormat');
    if (exp) exp.value = formatKey;
    if (prv) prv.value = formatKey;
    if (typeof switchPreviewFormat === 'function') switchPreviewFormat();
    
    // Varsa hedef formatın kayıtlı kadrajını uygula
    if (typeof window.restorePhotoFramingForFormat === 'function') {
        window.restorePhotoFramingForFormat(formatKey);
    }

    if (typeof resizeCanvas === 'function') {
        resizeCanvas();
    }

    // Dock format butonlarının aktiflik durumunu güncelle
    document.querySelectorAll('.dock-pill-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.format === formatKey);
    });

    if (typeof window.updateQuickFormatBadges === 'function') {
        window.updateQuickFormatBadges();
    }
};

let _isNativeFullscreen = false;

window.fitImageToCanvas = function(targetMode) {
    window._suppressFormatLoading = true;
    try {
        // 1. Tuval yakınlaştırma ve kaydırma sıfırla
        if (typeof window.resetCanvasZoom === 'function') {
            window.resetCanvasZoom();
        }

        // 2. Modu belirle (contain <-> cover toggle veya hedef mod: contain/cover/stretch)
        if (typeof targetMode === 'string') {
            window.photoFitMode = targetMode;
        } else {
            window.photoFitMode = (window.photoFitMode === 'contain') ? 'cover' : 'contain';
        }
        const fitSelect = document.getElementById('exportFitMode');
        if (fitSelect && fitSelect.value !== window.photoFitMode) {
            fitSelect.value = window.photoFitMode;
        }
        const isContain = (window.photoFitMode === 'contain');

        // 3. Fotoğraf pozisyon ve yakınlaştırma değerlerini sıfırla
        const xCtrl = document.getElementById('photoXCtrl');
        const yCtrl = document.getElementById('photoYCtrl');
        const zoomCtrl = document.getElementById('photoZoomCtrl');
        if (xCtrl) { xCtrl.value = 50; const el = document.getElementById('photoXVal'); if (el) el.textContent = '50%'; }
        if (yCtrl) { yCtrl.value = 50; const el = document.getElementById('photoYVal'); if (el) el.textContent = '50%'; }
        if (zoomCtrl) { zoomCtrl.value = 100; const el = document.getElementById('photoZoomVal'); if (el) el.textContent = '100%'; }

        document.querySelectorAll('.photo-panel, #photo-layer').forEach(p => {
            p.dataset.zpX = 0;
            p.dataset.zpY = 0;
            p.dataset.zpScale = 1;
            p.dataset.sX = 50;
            p.dataset.sY = 50;
            const inner = p.querySelector('.photo-inner-zoom');
            if (inner) {
                inner.style.transform = 'translate(0px, 0px) scale(1)';
                inner.style.backgroundPosition = 'center center';
            }
        });

        // 4. Tuval altı dock butonunun ikon, durum ve tooltip bilgisini güncelle
        const btn = document.getElementById('dockFitCanvasBtn');
        if (btn) {
            btn.classList.toggle('active', isContain);
            const icon = btn.querySelector('i');
            if (icon) {
                icon.className = isContain ? 'fas fa-compress-arrows-alt' : 'fas fa-expand-arrows-alt';
            }
            btn.title = isContain ? 'Görseli Tuvale Doldur' : 'Görseli Tuvale Sığdır';
        }

        // 5. Tuval boyutlarını ve fotoğraf ölçeğini uygula
        if (typeof resizeCanvas === 'function') resizeCanvas();
        if (typeof applyPhotoPos === 'function') applyPhotoPos();
        document.querySelectorAll('.photo-panel, #photo-layer').forEach(p => {
            if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(p);
        });
        if (typeof redrawAll === 'function') redrawAll();

        // 6. 3D motoru varsa sahnede render güncelle
        if (window.ThreeDEngine && typeof window.ThreeDEngine.requestRender === 'function') {
            window.ThreeDEngine.requestRender();
        }
    } finally {
        setTimeout(() => {
            window._suppressFormatLoading = false;
            if (typeof hideAppLoading === 'function') hideAppLoading();
        }, 50);
    }
};
window.resetCanvasZoomAndPan = window.fitImageToCanvas;

window.toggleCanvasFullscreen = function(forceState) {
    const shouldBeFull = (typeof forceState === 'boolean')
        ? forceState
        : !document.body.classList.contains('canvas-fullscreen-mode');

    if (shouldBeFull) {
        document.body.classList.add('canvas-fullscreen-mode');
    } else {
        document.body.classList.remove('canvas-fullscreen-mode');
    }
    const isFull = document.body.classList.contains('canvas-fullscreen-mode');

    const btn = document.getElementById('dockFullscreenBtn');
    const icon = btn ? btn.querySelector('i') : null;

    if (isFull) {
        if (btn) {
            btn.classList.add('active');
            btn.title = 'Normal Görünüm';
        }
        if (icon) {
            icon.className = 'fas fa-compress';
        }
        try {
            if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
                document.documentElement.requestFullscreen()
                    .then(() => { _isNativeFullscreen = true; })
                    .catch(() => { _isNativeFullscreen = false; });
            }
        } catch(e) {
            _isNativeFullscreen = false;
        }
    } else {
        if (btn) {
            btn.classList.remove('active');
            btn.title = 'Tam Ekran';
        }
        if (icon) {
            icon.className = 'fas fa-expand';
        }
        try {
            if (document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
            }
        } catch(e) {}
        _isNativeFullscreen = false;
    }

    // Tuval ölçeğini derhal ve 50ms sonra tam ekran alanına göre yeniden hesapla
    const syncCanvasSize = () => {
        if (typeof resizeCanvas === 'function') resizeCanvas();
        if (typeof applyPhotoPos === 'function') applyPhotoPos();
        if (typeof redrawAll === 'function') redrawAll();
        if (window.ThreeDEngine && typeof window.ThreeDEngine.resize === 'function') {
            const pa = document.querySelector('.preview-area');
            if (pa) window.ThreeDEngine.resize(pa.clientWidth, pa.clientHeight);
            window.ThreeDEngine.requestRender();
        }
    };

    syncCanvasSize();
    setTimeout(syncCanvasSize, 50);
};

// Escape tuşu ile normale dön
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('canvas-fullscreen-mode')) {
        window.toggleCanvasFullscreen(false);
    }
});

// Sadece gerçekten tarayıcı native fullscreen'den çıkıldığında kapat
document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && _isNativeFullscreen) {
        _isNativeFullscreen = false;
        if (document.body.classList.contains('canvas-fullscreen-mode')) {
            window.toggleCanvasFullscreen(false);
        }
    } else if (document.fullscreenElement) {
        _isNativeFullscreen = true;
    }
});

window.rotateBackgroundPhoto = function(direction = 90) {
    let currentUrl = (typeof uploadedImgUrl !== 'undefined' && uploadedImgUrl) ? uploadedImgUrl : '';
    if (!currentUrl) {
        const pl = document.getElementById('photo-layer');
        if (pl && pl.style.backgroundImage && pl.style.backgroundImage !== 'none') {
            currentUrl = pl.style.backgroundImage.replace(/^url\(["']?/, '').replace(/["']?\)$/, '');
        }
    }
    
    if (!currentUrl || currentUrl === 'none') {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'info',
                title: 'Fotoğraf Yok',
                text: 'Döndürmek için lütfen önce bir fotoğraf yükleyin.',
                timer: 2000,
                showConfirmButton: false,
                background: '#1e293b',
                color: '#fff'
            });
        } else {
            alert('Lütfen önce bir fotoğraf yükleyin!');
        }
        return;
    }

    const img = new Image();
    if (currentUrl.startsWith('http')) img.crossOrigin = 'anonymous';
    img.onload = function() {
        const offCanvas = document.createElement('canvas');
        const ctx = offCanvas.getContext('2d');
        
        const normAngle = ((direction % 360) + 360) % 360;
        const isSwapped = (normAngle === 90 || normAngle === 270);
        
        const srcW = img.naturalWidth || img.width;
        const srcH = img.naturalHeight || img.height;
        
        offCanvas.width = isSwapped ? srcH : srcW;
        offCanvas.height = isSwapped ? srcW : srcH;
        
        ctx.translate(offCanvas.width / 2, offCanvas.height / 2);
        ctx.rotate((normAngle * Math.PI) / 180);
        ctx.drawImage(img, -srcW / 2, -srcH / 2);
        
        const rotatedDataUrl = offCanvas.toDataURL('image/jpeg', 0.95);
        
        uploadedImgUrl = rotatedDataUrl;
        if (typeof masterImg !== 'undefined' && masterImg) {
            masterImg.src = rotatedDataUrl;
        }
        window._globalNativeImgSrc = rotatedDataUrl;
        window._globalNativeImg = null;

        const pl = document.getElementById('photo-layer');
        if (pl) {
            pl.style.backgroundImage = 'url("' + rotatedDataUrl + '")';
            pl._nativeImg = null;
            pl._nativeImgSrc = null;
        }
        document.querySelectorAll('.photo-inner-zoom').forEach(iz => {
            iz.style.backgroundImage = 'url("' + rotatedDataUrl + '")';
        });
        document.querySelectorAll('.photo-panel').forEach(p => {
            p.style.backgroundImage = 'url("' + rotatedDataUrl + '")';
            p._nativeImg = null;
            p._nativeImgSrc = null;
        });

        if (typeof cacheOriginalImageForPixels === 'function') {
            cacheOriginalImageForPixels();
        }
        
        document.querySelectorAll('.photo-panel, #photo-layer').forEach(p => {
            if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(p);
        });
        if (typeof applyPhotoFilters === 'function') applyPhotoFilters();
        if (typeof processPixels === 'function') processPixels(true);
        if (typeof redrawAll === 'function') redrawAll();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    };
    img.src = currentUrl;
};

// ==================== ADVANCED CANVAS GRID SYSTEM ====================
const DEFAULT_GRID_SETTINGS = {
    type: 'all',          // 'all', 'thirds', 'square', 'center', 'golden'
    lineStyle: 'dashed',  // 'solid', 'dashed', 'dotted'
    thickness: 4,         // 1 - 25 px
    opacity: 80,          // 10 - 100 %
    color: '#38bdf8',     // Hex
    cellSize: 80          // 40 - 160 px
};

window.getGridSettings = function() {
    try {
        const saved = localStorage.getItem('emlakstudiom_gridSettings');
        if (saved) {
            return Object.assign({}, DEFAULT_GRID_SETTINGS, JSON.parse(saved));
        }
    } catch (e) {}
    return Object.assign({}, DEFAULT_GRID_SETTINGS);
};

window.saveGridSettings = function(settings) {
    try {
        localStorage.setItem('emlakstudiom_gridSettings', JSON.stringify(settings));
    } catch (e) {}
};

window.renderCanvasGridOverlay = function() {
    const container = document.getElementById('canvas-container');
    if (!container) return;
    
    let grid = document.getElementById('canvasGridOverlay');
    if (!grid) {
        grid = document.createElement('div');
        grid.id = 'canvasGridOverlay';
        grid.className = 'canvas-grid-overlay';
        container.appendChild(grid);
    }
    
    const s = window.getGridSettings();
    const cW = parseInt(container.style.width) || container.offsetWidth || 1920;
    const cH = parseInt(container.style.height) || container.offsetHeight || 1080;

    let strokeDash = 'none';
    if (s.lineStyle === 'dashed') {
        strokeDash = `${s.thickness * 4} ${s.thickness * 3}`;
    } else if (s.lineStyle === 'dotted') {
        strokeDash = `${s.thickness} ${s.thickness * 2}`;
    }

    grid.style.opacity = (s.opacity / 100).toString();
    grid.style.borderColor = s.color;
    grid.style.borderWidth = s.thickness + 'px';
    grid.style.borderStyle = s.lineStyle;

    let svgContent = `<svg width="100%" height="100%" viewBox="0 0 ${cW} ${cH}" xmlns="http://www.w3.org/2000/svg" style="position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;">
        <defs>
            <filter id="gridDropShadow" x="-10%" y="-10%" width="120%" height="120%">
                <feDropShadow dx="0" dy="0" stdDeviation="1" flood-color="#000000" flood-opacity="0.85"/>
            </filter>
            <pattern id="gridPatternCell" width="${s.cellSize}" height="${s.cellSize}" patternUnits="userSpaceOnUse">
                <path d="M ${s.cellSize} 0 L 0 0 0 ${s.cellSize}" fill="none" stroke="${s.color}" stroke-width="${Math.max(1, Math.round(s.thickness * 0.75))}" stroke-dasharray="${strokeDash}" opacity="0.65"/>
            </pattern>
        </defs>`;

    // 1. Square Grid Pattern
    if (s.type === 'square' || s.type === 'all') {
        svgContent += `<rect width="${cW}" height="${cH}" fill="url(#gridPatternCell)" filter="url(#gridDropShadow)"/>`;
    }

    // 2. Rule of Thirds
    if (s.type === 'thirds' || s.type === 'all') {
        const x1 = cW * 0.333333;
        const x2 = cW * 0.666667;
        const y1 = cH * 0.333333;
        const y2 = cH * 0.666667;
        const pointRadius = Math.min(18, Math.max(3, s.thickness * 1.8 + 2));

        svgContent += `
            <g stroke="${s.color}" stroke-width="${s.thickness}" stroke-dasharray="${strokeDash}" filter="url(#gridDropShadow)">
                <line x1="${x1}" y1="0" x2="${x1}" y2="${cH}" />
                <line x1="${x2}" y1="0" x2="${x2}" y2="${cH}" />
                <line x1="0" y1="${y1}" x2="${cW}" y2="${y1}" />
                <line x1="0" y1="${y2}" x2="${cW}" y2="${y2}" />
            </g>
            <g fill="${s.color}" filter="url(#gridDropShadow)">
                <circle cx="${x1}" cy="${y1}" r="${pointRadius}" />
                <circle cx="${x2}" cy="${y1}" r="${pointRadius}" />
                <circle cx="${x1}" cy="${y2}" r="${pointRadius}" />
                <circle cx="${x2}" cy="${y2}" r="${pointRadius}" />
            </g>
        `;
    }

    // 3. Golden Ratio
    if (s.type === 'golden') {
        const gx1 = cW * 0.382;
        const gx2 = cW * 0.618;
        const gy1 = cH * 0.382;
        const gy2 = cH * 0.618;

        svgContent += `
            <g stroke="${s.color}" stroke-width="${s.thickness}" stroke-dasharray="${strokeDash}" filter="url(#gridDropShadow)">
                <line x1="${gx1}" y1="0" x2="${gx1}" y2="${cH}" />
                <line x1="${gx2}" y1="0" x2="${gx2}" y2="${cH}" />
                <line x1="0" y1="${gy1}" x2="${cW}" y2="${gy1}" />
                <line x1="0" y1="${gy2}" x2="${cW}" y2="${gy2}" />
            </g>
        `;
    }

    // 4. Center Crosshair
    if (s.type === 'center' || s.type === 'all') {
        const cx = cW / 2;
        const cy = cH / 2;
        const centerColor = (s.type === 'all') ? '#facc15' : s.color;
        const centerRadius = Math.min(24, Math.max(4, s.thickness * 2.2 + 3));

        svgContent += `
            <g stroke="${centerColor}" stroke-width="${s.thickness}" stroke-dasharray="${s.lineStyle === 'solid' ? 'none' : '4 4'}" filter="url(#gridDropShadow)">
                <line x1="${cx}" y1="0" x2="${cx}" y2="${cH}" />
                <line x1="0" y1="${cy}" x2="${cW}" y2="${cy}" />
            </g>
            <circle cx="${cx}" cy="${cy}" r="${centerRadius}" fill="none" stroke="${centerColor}" stroke-width="${Math.max(1, Math.round(s.thickness * 0.8))}" />
        `;
    }

    svgContent += `</svg>`;
    grid.innerHTML = svgContent;
};

window.toggleCanvasGrid = function() {
    let grid = document.getElementById('canvasGridOverlay');
    const container = document.getElementById('canvas-container');
    if (!container) return;

    if (!grid) {
        window.renderCanvasGridOverlay();
        grid = document.getElementById('canvasGridOverlay');
        grid.style.display = 'block';
    } else {
        const isCurrentlyHidden = (grid.style.display === 'none' || getComputedStyle(grid).display === 'none');
        if (isCurrentlyHidden) {
            window.renderCanvasGridOverlay();
            grid.style.display = 'block';
        } else {
            grid.style.display = 'none';
        }
    }
    
    const isVisible = (grid.style.display !== 'none');
    const btn = document.getElementById('dockGridBtn');
    if (btn) {
        btn.classList.toggle('active', isVisible);
    }
};

window.openGridSettingsPopover = function(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (e && e.stopPropagation) e.stopPropagation();

    let popover = document.getElementById('gridSettingsPopover');
    if (!popover) return;

    // Grid'i otomatik aç
    let grid = document.getElementById('canvasGridOverlay');
    if (!grid || grid.style.display === 'none') {
        window.toggleCanvasGrid();
    }

    // UI Inputlarını Güncel Ayarlarla Senkronize Et
    const s = window.getGridSettings();

    // Type pills
    document.querySelectorAll('#gridTypeGroup .popover-pill-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.gridType === s.type);
    });

    // Style pills
    document.querySelectorAll('#gridStyleGroup .popover-pill-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.gridStyle === s.lineStyle);
    });

    // Sliders & Badges
    const thickInput = document.getElementById('gridThicknessInput');
    if (thickInput) thickInput.value = s.thickness;
    const thickVal = document.getElementById('gridThicknessVal');
    if (thickVal) thickVal.textContent = s.thickness + 'px';

    const opInput = document.getElementById('gridOpacityInput');
    if (opInput) opInput.value = s.opacity;
    const opVal = document.getElementById('gridOpacityVal');
    if (opVal) opVal.textContent = s.opacity + '%';

    const cellInput = document.getElementById('gridCellSizeInput');
    if (cellInput) cellInput.value = s.cellSize;
    const cellVal = document.getElementById('gridCellSizeVal');
    if (cellVal) cellVal.textContent = s.cellSize + 'px';

    // Color dots
    document.querySelectorAll('.grid-color-dot').forEach(dot => {
        dot.classList.toggle('active', dot.dataset.color.toLowerCase() === s.color.toLowerCase());
    });
    const customColor = document.getElementById('gridCustomColorInput');
    if (customColor) customColor.value = s.color;

    // Popover'ı göster ve serbest sürüklenebilir yap
    popover.style.display = 'block';
    const popHeader = popover.querySelector('.popover-header');
    if (popHeader && typeof window.makeFloatingPanelDraggable === 'function') {
        popHeader.title = 'Sürüklemek için basılı tutun';
        window.makeFloatingPanelDraggable(popover, popHeader);
    }
};

window.closeGridSettingsPopover = function() {
    const popover = document.getElementById('gridSettingsPopover');
    if (popover) {
        popover.style.display = 'none';
        ['position', 'left', 'top', 'right', 'bottom', 'transform', 'animation'].forEach(p => {
            popover.style.removeProperty(p);
        });
    }
};

window.setGridType = function(type) {
    const s = window.getGridSettings();
    s.type = type;
    window.saveGridSettings(s);
    document.querySelectorAll('#gridTypeGroup .popover-pill-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.gridType === type);
    });
    window.renderCanvasGridOverlay();
};

window.setGridLineStyle = function(style) {
    const s = window.getGridSettings();
    s.lineStyle = style;
    window.saveGridSettings(s);
    document.querySelectorAll('#gridStyleGroup .popover-pill-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.gridStyle === style);
    });
    window.renderCanvasGridOverlay();
};

window.updateGridThickness = function(val) {
    val = parseInt(val) || 2;
    const s = window.getGridSettings();
    s.thickness = val;
    window.saveGridSettings(s);
    const badge = document.getElementById('gridThicknessVal');
    if (badge) badge.textContent = val + 'px';
    window.renderCanvasGridOverlay();
};

window.updateGridOpacity = function(val) {
    val = parseInt(val) || 75;
    const s = window.getGridSettings();
    s.opacity = val;
    window.saveGridSettings(s);
    const badge = document.getElementById('gridOpacityVal');
    if (badge) badge.textContent = val + '%';
    window.renderCanvasGridOverlay();
};

window.updateGridCellSize = function(val) {
    val = parseInt(val) || 80;
    const s = window.getGridSettings();
    s.cellSize = val;
    window.saveGridSettings(s);
    const badge = document.getElementById('gridCellSizeVal');
    if (badge) badge.textContent = val + 'px';
    window.renderCanvasGridOverlay();
};

window.setGridColor = function(hex) {
    if (!hex) return;
    const s = window.getGridSettings();
    s.color = hex;
    window.saveGridSettings(s);

    document.querySelectorAll('.grid-color-dot').forEach(dot => {
        dot.classList.toggle('active', dot.dataset.color.toLowerCase() === hex.toLowerCase());
    });
    const customColor = document.getElementById('gridCustomColorInput');
    if (customColor) customColor.value = hex;

    window.renderCanvasGridOverlay();
};

// Global dışa tıklamada Popover'ı kapat & Sağ Tık Bağlantısı
document.addEventListener('DOMContentLoaded', () => {
    const gridBtn = document.getElementById('dockGridBtn');
    if (gridBtn) {
        gridBtn.addEventListener('contextmenu', function(e) {
            e.preventDefault();
            e.stopPropagation();
            window.openGridSettingsPopover(e);
        });

        // Mobil uzun basma (Long press) desteği
        let pressTimer = null;
        gridBtn.addEventListener('touchstart', function(e) {
            pressTimer = setTimeout(() => {
                window.openGridSettingsPopover(e);
            }, 450);
        }, { passive: true });
        gridBtn.addEventListener('touchend', function() {
            clearTimeout(pressTimer);
        });
    }

    document.addEventListener('click', function(e) {
        const popover = document.getElementById('gridSettingsPopover');
        const gridBtn = document.getElementById('dockGridBtn');
        if (popover && popover.style.display !== 'none') {
            if (popover._wasDraggedRecently) return;
            if (!popover.contains(e.target) && (!gridBtn || !gridBtn.contains(e.target))) {
                window.closeGridSettingsPopover();
            }
        }
    });
});