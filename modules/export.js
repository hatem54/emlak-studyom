/**
 * ============================================================
 * V8 EXPORT ENGINE - Native Canvas API Migration
 * ============================================================
 * 
 * MIMARI: html2canvas artÄ±k SADECE text/UI iÃ§in kullanÄ±lÄ±r.
 * FotoÄŸraflar native Canvas API ile Ã§izilir.
 * Koordinat hesabÄ± offsetLeft/offsetTop Ã¼zerinden yapÄ±lÄ±r.
 * 
 * Migration Phase: 0 (Cleanup)
 * Next Phase: 1 (Export Engine Rewrite)
 * ============================================================
 */
/**
 * ============================================
 * EXPORT & IMPORT MODULE
 * modules/export.js
 * ============================================
 * 
 * BaÃ„Å¸Ã„Â±mlÃ„Â±lÃ„Â±klar:
 * - config.js
 * - core/drag.js
 * 
 * KullanÃ„Â±lan yerler:
 * - main.js
 */

function isExportIgnoredElement(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName ? el.tagName.toUpperCase() : '';
    if (tag === 'HTML' || tag === 'HEAD' || tag === 'BODY' || tag === 'STYLE' || tag === 'LINK' || tag === 'META' || tag === 'TITLE' || tag === 'BASE') {
        return false;
    }
    if (el.closest && el.closest('head')) return false;
    if (el.id === 'photo-layer') return true;
    if (el.id === 'saber-layer' || el.id === 'saber-layer-back') return true;
    if (el.id === 'three-d-layer' || el.id === 'three-d-layer-back') return true;
    if (el.id === 'foreground-cutout-canvas' || el.id === 'foregroundMaskPreviewCanvas' || el.id === 'foregroundMaskOverlaySvg') return true;
    if (el.id === 'threeDGizmoOverlay' || el.id === 'tb3DGizmoOverlay' || el.id === 'tbPolygonDrawOverlay' || el.id === 'tbPolygonHud' || el.id === 'threeDCornerPinOverlay' || el.id === 'threeDCanvasBadge') return true;
    if (el.id === 'originalViewBadge' || el.id === 'canvasMaskHudBadge' || el.id === 'canvasCarouselBadge' || el.id === 'smart-guides-layer' || el.id === 'canvasGridOverlay' || el.id === 'freeCornerWarpOverlay') return true;
    if (el.classList && (el.classList.contains('tb-3d-gizmo') || el.classList.contains('tb-polygon-draw-overlay') || el.classList.contains('canvas-mask-hud') || el.classList.contains('canvas-carousel-badge') || el.classList.contains('free-corner-overlay') || el.classList.contains('free-corner-dot') || el.classList.contains('smart-guide-line') || el.classList.contains('smart-guide-badge') || el.classList.contains('snap-guide-line') || el.classList.contains('snap-guide-point'))) return true;
    if ((el.dataset && el.dataset.hiddenLayer === 'true') || (el.getAttribute && (el.getAttribute('data-hidden-layer') === 'true' || el.getAttribute('data-converted-to-3d') === 'true'))) return true;
    if (window.isExportingVideo && (el.id === 'draw-layer' || el.id === 'drawCanvas')) return true;
    if (el.id === 'export-loading-overlay') return true;
    if (el.id === 'tplOuterFrame' || (el.classList && el.classList.contains('tpl-outer-frame'))) return true;
    if (el.id === 'app-custom-context-menu' || el.id === 'native-context-menu' || el.id === 'native-context-overlay') return true;

    // 🚫 Maske interaktif SVG katmanı ve tüm maske tutamaç/kılavuz elemanları (LIGHTROOM MASK GİZLEME)
    if (el.id === 'maskInteractiveSvg') return true;
    if (el.closest && el.closest('#maskInteractiveSvg')) return true;
    if (el.getAttribute && el.getAttribute('data-mask-action')) return true;
    if (el.hasAttribute && el.hasAttribute('data-mask-action')) return true;

    // Şeffaf PNG dışa aktarma modunda fotoğraf ve arka plan overlaylerini yoksay (#canva-render-layer şablon metin/grafikleri korunur)
    if (window.isExportingTransparent) {
        if (el.id === 'photo-layer' || (el.classList && el.classList.contains('photo-panel')) || (el.classList && el.classList.contains('cvr-bg-wrap')) || (el.classList && el.classList.contains('cvr-bg-img')) || (el.classList && el.classList.contains('kolaj-cell-img')) || (el.classList && el.classList.contains('kolaj-foto'))) return true;
        if (el.id === 'shadow-overlay' || el.id === 'highlight-overlay' || el.id === 'vignette-layer') return true;
    }

    // 🚫 Gizli overlay katmanları (html2canvas'ın siyah gölge kutusu basmasını önler)
    if (el.id === 'shadow-overlay' || el.id === 'highlight-overlay' || el.id === 'vignette-layer' || el.id === 'mask-layer' || el.id === 'canva-render-layer') {
        if (el.style && (el.style.display === 'none' || el.style.visibility === 'hidden' || el.style.opacity === '0')) return true;
        if (typeof window.getComputedStyle === 'function') {
            try {
                const comp = window.getComputedStyle(el);
                if (comp.display === 'none' || comp.visibility === 'hidden' || comp.opacity === '0') return true;
            } catch(e){}
        }
    }

    // 🚫 Gizli şablon elemanları (elBadge, elPrice, elDetails, elLogo)
    if (el.id === 'elBadge' || el.id === 'elPrice' || el.id === 'elDetails' || el.id === 'elLogo') {
        if (el.style && (el.style.visibility === 'hidden' || el.style.display === 'none')) return true;
        if (typeof window.getComputedStyle === 'function') {
            try {
                const comp = window.getComputedStyle(el);
                if (comp.visibility === 'hidden' || comp.display === 'none') return true;
            } catch(e){}
        }
    }

    // 🚫 Genel gizli eleman kontrolü (inline + computed display/visibility/opacity)
    if (el.style) {
        if (el.style.display === 'none' || el.style.visibility === 'hidden') return true;
        if (el.style.opacity !== '' && parseFloat(el.style.opacity) <= 0.01) return true;
    }
    if (typeof window.getComputedStyle === 'function' && el.nodeType === 1) {
        try {
            const comp = window.getComputedStyle(el);
            if (comp && (comp.display === 'none' || comp.visibility === 'hidden' || (comp.opacity !== '' && parseFloat(comp.opacity) <= 0.01))) {
                return true;
            }
        } catch (e) {}
    }

    // 🚫 Boş / hayalet rozet ve şablon metin sarmalayıcıları (boş SVG veya görünmez kutu gölgesi sızmasını önle)
    if (el.classList && (el.classList.contains('callout-wrap') || el.classList.contains('normal-el') || el.id === 'elBadge' || el.id === 'elPrice' || el.id === 'elDetails' || el.id === 'elTitle')) {
        const hasImg = !!el.querySelector('img');
        const svgs = Array.from(el.querySelectorAll('svg')).filter(s => !s.classList.contains('dco-leader-svg') && !s.closest('.callout-controls, .callout-resizer, .callout-rotator, .callout-lock-btn, .cbtn-del, .text-handle'));
        const hasSvgGeom = svgs.some(s => !!s.querySelector('path, rect, circle, ellipse, polygon, polyline, line, text, image, use'));
        const txt = (el.textContent || '').trim();
        if (!hasImg && !hasSvgGeom && txt === '') return true;
    }

    if (el.id === 'threeDBoxHandlesOverlay' || (el.classList && el.classList.contains('three-d-box-handles-overlay'))) return true;

    if (el.classList) {
        if (el.classList.contains('editable-draw')) return true;
        if (el.classList.contains('photo-inner-zoom')) return true;
        if (el.classList.contains('text-handle') ||
            el.classList.contains('text-lock-handle') ||
            el.classList.contains('text-resize-handle') ||
            el.classList.contains('text-rotate-handle') ||
            el.classList.contains('text-delete-handle') ||
            el.classList.contains('callout-lock-btn') ||
            el.classList.contains('callout-controls') ||
            el.classList.contains('callout-resizer') ||
            el.classList.contains('callout-rotator') ||
            el.classList.contains('callout-select-border') ||
            el.classList.contains('callout-handle-width') ||
            el.classList.contains('callout-handle-length') ||
            el.classList.contains('dco-tip-handle') ||
            el.classList.contains('cbtn-del') ||
            el.classList.contains('draw-handle') ||
            el.classList.contains('vertex-handle') ||
            el.classList.contains('polygon-vertex') ||
            el.classList.contains('app-context-menu') ||
            el.classList.contains('draw-selection-box') ||
            el.classList.contains('cerceve-handle') ||
            el.classList.contains('kolaj-handle') ||
            el.classList.contains('kolaj-tutamac') ||
            el.classList.contains('tb-frame-handle') ||
            el.classList.contains('tb-frame-floating-tools') ||
            el.classList.contains('tb-floating-btn') ||
            el.classList.contains('tb-frame-file-input') ||
            el.classList.contains('tb-ic-close-btn') ||
            el.classList.contains('tb-pan-indicator') ||
            el.classList.contains('slot-photo-change-btn') ||
            el.classList.contains('sat-ribbon-close-btn') ||
            el.classList.contains('dock-contextual-bar')) {
            return true;
        }
    }
    return false;
}

function sanitizeExportClone(clonedDoc, opts = {}) {
    if (!clonedDoc) return;
    try {
        // 0. Tuval arka planını ve ölçek dönüşümünü klonda tamamen sıfırla (Beyaz kutu veya kayık ölçeklenmeyi kesinlikle önler)
        const clonedContainer = clonedDoc.getElementById('canvas-container');
        if (clonedContainer) {
            const origContainer = document.getElementById('canvas-container');
            const origW = origContainer ? (parseInt(origContainer.style.width) || origContainer.offsetWidth || 1920) : 1920;
            const origH = origContainer ? (parseInt(origContainer.style.height) || origContainer.offsetHeight || 1080) : 1080;
            const origBgImg = origContainer ? (origContainer.style.backgroundImage || '') : '';
            const origBgColor = origContainer ? (origContainer.style.backgroundColor || '') : '';
            const origBgSize = origContainer ? (origContainer.style.backgroundSize || '') : '';
            const origBgPos = origContainer ? (origContainer.style.backgroundPosition || '') : '';
            if (!opts.hideCanvasBg && !window.isExportingTransparent && origBgImg && origBgImg !== 'none' && origBgImg.includes('gradient')) {
                clonedContainer.style.setProperty('background-image', origBgImg, 'important');
                clonedContainer.style.setProperty('background-color', origBgColor || 'transparent', 'important');
                if (origBgSize) clonedContainer.style.setProperty('background-size', origBgSize, 'important');
                if (origBgPos) clonedContainer.style.setProperty('background-position', origBgPos, 'important');
                if (origBgSize) clonedContainer.style.setProperty('background-repeat', 'repeat', 'important');
            } else {
                clonedContainer.style.setProperty('background-image', 'none', 'important');
                clonedContainer.style.setProperty('background-color', 'transparent', 'important');
                clonedContainer.style.backgroundColor = 'transparent';
                clonedContainer.style.background = 'transparent';
            }
            clonedContainer.style.transform = 'none';
            clonedContainer.style.webkitTransform = 'none';
            clonedContainer.style.position = 'relative';
            clonedContainer.style.left = '0px';
            clonedContainer.style.top = '0px';
            clonedContainer.style.width = origW + 'px';
            clonedContainer.style.height = origH + 'px';
            clonedContainer.style.margin = '0px';
            clonedContainer.style.padding = '0px';
            clonedContainer.style.overflow = 'hidden';
            clonedContainer.style.setProperty('box-shadow', 'none', 'important');

            // html2canvas percentage height collapse (0px / content-height) koruması
            const clonedCanvaLayerFull = clonedDoc.getElementById('canva-render-layer');
            if (clonedCanvaLayerFull) {
                clonedCanvaLayerFull.style.setProperty('width', origW + 'px', 'important');
                clonedCanvaLayerFull.style.setProperty('height', origH + 'px', 'important');
                clonedCanvaLayerFull.querySelectorAll(':scope > .cvr-base').forEach(cvr => {
                    cvr.style.setProperty('width', origW + 'px', 'important');
                    cvr.style.setProperty('height', origH + 'px', 'important');
                });
            }
            const clonedKolajWrapper = clonedDoc.getElementById('kolaj-wrapper');
            if (clonedKolajWrapper) {
                clonedKolajWrapper.style.setProperty('width', origW + 'px', 'important');
                clonedKolajWrapper.style.setProperty('height', origH + 'px', 'important');
            }
            const clonedDrawLayer = clonedDoc.getElementById('draw-layer');
            if (clonedDrawLayer) {
                clonedDrawLayer.style.setProperty('width', origW + 'px', 'important');
                clonedDrawLayer.style.setProperty('height', origH + 'px', 'important');
            }

            const clonedPhotoLayer = clonedDoc.getElementById('photo-layer');
            if (clonedPhotoLayer && (!window.uploadedImgUrl || clonedPhotoLayer.style.backgroundImage === 'none')) {
                clonedPhotoLayer.style.setProperty('background-color', 'transparent', 'important');
            }
        }
        const clonedUi = clonedDoc.getElementById('ui-layer');
        if (clonedUi) {
            clonedUi.style.position = 'absolute';
            clonedUi.style.left = '0px';
            clonedUi.style.top = '0px';
            clonedUi.style.width = '100%';
            clonedUi.style.height = '100%';
            clonedUi.style.pointerEvents = 'none';
        }
        const clonedSaber = clonedDoc.getElementById('saber-layer');
        if (clonedSaber) clonedSaber.remove();
        ['saber-layer-back', 'three-d-layer-back', 'foreground-cutout-canvas', 'foregroundMaskPreviewCanvas', 'foregroundMaskOverlaySvg', 'originalViewBadge', 'canvasMaskHudBadge', 'canvasCarouselBadge', 'smart-guides-layer', 'canvasGridOverlay', 'freeCornerWarpOverlay'].forEach(fid => {
            const fn = clonedDoc.getElementById(fid);
            if (fn) fn.remove();
        });
        clonedDoc.querySelectorAll('.editable-draw, .smart-guide-line, .smart-guide-badge, .snap-guide-line, .snap-guide-point, .free-corner-overlay, .free-corner-dot, [data-hidden-layer="true"], [data-converted-to-3d="true"]').forEach(el => el.remove());

        // 🚫 Maske interaktif SVG katmanı ve tüm maske tutamaç/kılavuz elemanlarını klondan koşulsuz ve kesin olarak temizle
        const clonedMaskSvg = clonedDoc.getElementById('maskInteractiveSvg');
        if (clonedMaskSvg) clonedMaskSvg.remove();
        clonedDoc.querySelectorAll('#maskInteractiveSvg, [data-mask-action]').forEach(el => el.remove());

        if (window.isExportingVideo) {
            const clonedDraw = clonedDoc.getElementById('draw-layer') || clonedDoc.getElementById('drawCanvas');
            if (clonedDraw) clonedDraw.remove();
            const clonedPhoto = clonedDoc.getElementById('photo-layer');
            if (clonedPhoto) clonedPhoto.remove();
        }

        if (window.isExportingTransparent) {
            const clonedPhoto = clonedDoc.getElementById('photo-layer');
            if (clonedPhoto) clonedPhoto.remove();
            clonedDoc.querySelectorAll('.photo-panel, .photo-render-canvas, .cvr-bg-wrap, .cvr-bg-img, .kolaj-cell-img, .kolaj-foto, #shadow-overlay, #highlight-overlay, #vignette-layer').forEach(el => el.remove());
            const clonedCanvaLayer = clonedDoc.getElementById('canva-render-layer');
            if (clonedCanvaLayer) clonedCanvaLayer.style.setProperty('background', 'transparent', 'important');
            clonedDoc.querySelectorAll('.cvr-base').forEach(cb => cb.style.setProperty('background', 'transparent', 'important'));
        }

        // 🚫 Şablon çerçeve tutamaçları, yüzen araçlar, bilgi kartı kapat butonu ve tuval altı dock'u klondan temizle (#tplOuterFrame Canvas 2D'de vektörel çizilir)
        clonedDoc.querySelectorAll('#tplOuterFrame, .tpl-outer-frame, .tb-frame-handle, .tb-frame-floating-tools, .tb-floating-btn, .tb-frame-file-input, .tb-ic-close-btn, .tb-pan-indicator, #canvasBottomDock, .dock-contextual-bar, .slot-photo-change-btn, .sat-ribbon-close-btn, .dco-tip-handle, .callout-handle-width, .callout-handle-length').forEach(el => el.remove());
        clonedDoc.querySelectorAll('.tb-frame-selected, .el-selected, .selected').forEach(el => {
            el.classList.remove('tb-frame-selected', 'el-selected', 'selected');
            if (el.style) {
                el.style.outline = 'none';
                const sh = el.dataset?.shadowVal;
                if (!sh || +sh === 0) {
                    el.style.boxShadow = 'none';
                }
            }
        });
        clonedDoc.querySelectorAll('.tb-frame-placeholder').forEach(el => {
            const parentFrame = el.closest('.tb-frame-item') || el.closest('.tb-image-frame');
            if (parentFrame && (parentFrame.classList.contains('has-image') || parentFrame.querySelector('.tb-frame-img') || parentFrame.querySelector('.tb-frame-export-canvas'))) {
                el.remove();
            }
        });

        // 1. Dışa aktarma maskesi ve loading pencerelerini klondan derhal temizle
        const globalMask = clonedDoc.getElementById('download-overlay-mask');
        if (globalMask) globalMask.remove();
        const exportLoader = clonedDoc.getElementById('export-loading-overlay');
        if (exportLoader) exportLoader.remove();

        // 2. Gizli veya kapalı tüm şablon, overlay ve arayüz kontrol elemanlarını klondan tamamen kaldır
        const hiddenSelectors = [
            '#download-overlay-mask', '#export-loading-overlay', '#canvasBottomDock',
            '#threeDGizmoOverlay', '#threeDBoxHandlesOverlay', '#tb3DGizmoOverlay', '.tb-3d-gizmo', '#tbPolygonDrawOverlay', '#tbPolygonHud', '#threeDCornerPinOverlay', '#threeDCanvasBadge',
            '#shadow-overlay', '#highlight-overlay', '#vignette-layer', '#mask-layer', '#maskInteractiveSvg',
            '#canva-render-layer', '#app-custom-context-menu', '#native-context-menu', '#native-context-overlay',
            '#elBadge', '#elPrice', '#elDetails', '#elLogo',
            '.text-handle', '.text-lock-handle', '.text-resize-handle', '.text-rotate-handle', '.text-delete-handle',
            '.callout-lock-btn', '.callout-controls', '.callout-resizer', '.callout-rotator', '.callout-select-border', '.callout-handle-width', '.callout-handle-length',
            '.cbtn-del', '.draw-handle', '.vertex-handle', '.polygon-vertex', '.app-context-menu', '.draw-selection-box',
            '.cerceve-handle', '.kolaj-handle', '.kolaj-tutamac', '#cerceveEditor',
            '.photo-inner-zoom',
            '.tb-frame-handle', '.tb-frame-floating-tools', '.tb-floating-btn', '.tb-frame-file-input', '.tb-ic-close-btn', '.tb-pan-indicator', '.tb-swap-badge', '.dock-contextual-bar', '.slot-photo-change-btn', '.sat-ribbon-close-btn'
        ];
        
        hiddenSelectors.forEach(sel => {
            clonedDoc.querySelectorAll(sel).forEach(node => {
                const isControlOrHandle = (node.id === 'maskInteractiveSvg') || (node.getAttribute && node.getAttribute('data-mask-action')) || (node.classList && (
                    node.classList.contains('text-handle') || node.classList.contains('callout-controls') ||
                    node.classList.contains('callout-resizer') || node.classList.contains('callout-rotator') ||
                    node.classList.contains('callout-select-border') || node.classList.contains('callout-lock-btn') ||
                    node.classList.contains('callout-handle-width') || node.classList.contains('callout-handle-length') ||
                    node.classList.contains('cbtn-del') || node.classList.contains('draw-handle') ||
                    node.classList.contains('vertex-handle') || node.classList.contains('polygon-vertex') ||
                    node.classList.contains('cerceve-handle') || node.classList.contains('kolaj-handle') ||
                    node.classList.contains('kolaj-tutamac') ||
                    node.classList.contains('photo-inner-zoom')
                ));

                // Orijinal DOM'daki gerçek duruma ve klondaki duruma bak
                let isHidden = false;
                if (node.style && (node.style.display === 'none' || node.style.visibility === 'hidden' || node.style.opacity === '0')) {
                    isHidden = true;
                }
                const orig = node.id ? document.getElementById(node.id) : null;
                if (!isHidden && orig && typeof window.getComputedStyle === 'function') {
                    try {
                        const comp = window.getComputedStyle(orig);
                        if (comp.display === 'none' || comp.visibility === 'hidden' || comp.opacity === '0') {
                            isHidden = true;
                        }
                    } catch(e) {}
                }
                if (!isHidden && clonedDoc.defaultView && typeof clonedDoc.defaultView.getComputedStyle === 'function') {
                    try {
                        const comp = clonedDoc.defaultView.getComputedStyle(node);
                        if (comp && (comp.display === 'none' || comp.visibility === 'hidden' || comp.opacity === '0')) {
                            isHidden = true;
                        }
                    } catch(e) {}
                }

                if (node.id === 'mask-layer' && !node.style.backgroundImage && (!orig || !orig.style.backgroundImage)) {
                    isHidden = true;
                }
                if (node.id === 'cerceveEditor' || node.id === 'export-loading-overlay' || node.id === 'download-overlay-mask') {
                    isHidden = true;
                }

                if (isControlOrHandle || isHidden) {
                    node.remove();
                }
            });
        });

        // Kolaj çerçevelerindeki aktif seçim mavi/cyan kesikli çizgisini ve dolu fotoğraf slotlarının placeholder kesikli kenarlığını temizle
        clonedDoc.querySelectorAll('.kolaj-cerceve').forEach(node => {
            if (node.style) {
                node.style.outline = 'none';
            }
        });
        clonedDoc.querySelectorAll('.kolaj-foto').forEach(slot => {
            if (slot.querySelector('.kolaj-inner-zoom[style*="url"]') || (slot.style && slot.style.backgroundImage && slot.style.backgroundImage !== 'none')) {
                if (slot.style && /dashed/i.test(slot.style.border || '')) {
                    slot.style.border = 'none';
                }
            }
        });

        // 3. html2canvas UYUMLULUK TEMİZLİĞİ (Gölge, Çerçeve, Buzlu Cam ve Blur Sanitizasyonu):
        // a) html2canvas 'backdrop-filter' desteklemez ve doğrudan bırakıldığında leke/siyah kutu basar.
        //    Buzlu cam (frosted glass) elemanlarında backdrop-filter temizlendiğinde, elemanın opak/yarı saydam
        //    beyaz zemini fotoğraf üzerinde sisli, süt gibi mat bir leke oluşturur.
        //    Bunu önlemek için: Buzlu cam elemanları algılanır, sisli mat zemin kristal cam berraklığına
        //    (zarif gradyan, 1px net cam kenarlığı ve hafif derinlik gölgesi) dönüştürülür.
        // b) Standart metin ve rozet elemanlarında html2canvas'ın kirli koyu leke/hale basmasını önlemek
        //    için aşırı yayılmalı gölgeler (inline ve CSS sınıfından gelenler dahil) temizlenir,
        //    spread gölgeler ise net kenarlığa (border) çevrilir.
        // c) Tuval içinde gizli (opacity:0 / hidden) veya içi boş hayalet kutuların dışa aktarım
        //    çıktısında hayalet gölge dikdörtgeni basmaması için klondan kaldırılır.
        if (clonedContainer) {
            const containerNodes = Array.from(clonedContainer.querySelectorAll('*'));
            containerNodes.forEach(node => {
                if (!node || !node.parentNode || node.id === 'ui-layer') return;
                let hideInExport = false;
                if ((node.dataset && node.dataset.hiddenLayer === 'true') || (node.getAttribute && (node.getAttribute('data-hidden-layer') === 'true' || node.getAttribute('data-converted-to-3d') === 'true'))) {
                    hideInExport = true;
                }
                if (!hideInExport && node.style) {
                    if (node.style.display === 'none' || node.style.visibility === 'hidden') hideInExport = true;
                    else if (node.style.opacity !== '' && parseFloat(node.style.opacity) <= 0.01) hideInExport = true;
                }
                if (!hideInExport && clonedDoc.defaultView && typeof clonedDoc.defaultView.getComputedStyle === 'function') {
                    try {
                        const cComp = clonedDoc.defaultView.getComputedStyle(node);
                        if (cComp && (cComp.display === 'none' || cComp.visibility === 'hidden' || (cComp.opacity !== '' && parseFloat(cComp.opacity) <= 0.01))) {
                            hideInExport = true;
                        }
                    } catch (e) {}
                }
                if (!hideInExport && node.classList && (node.classList.contains('callout-wrap') || node.classList.contains('normal-el') || node.classList.contains('custom-text-box') || node.classList.contains('custom-text-el') || node.classList.contains('custom-badge-el') || node.classList.contains('sh-box') || node.classList.contains('sh-badge') || node.id === 'elBadge' || node.id === 'elPrice' || node.id === 'elDetails' || node.id === 'elTitle')) {
                    const hasImg = !!node.querySelector('img');
                    const svgs = Array.from(node.querySelectorAll('svg')).filter(s => !s.classList.contains('dco-leader-svg') && !s.closest('.callout-controls, .callout-resizer, .callout-rotator, .callout-lock-btn, .cbtn-del, .text-handle'));
                    const hasSvgGeom = svgs.some(s => !!s.querySelector('path, rect, circle, ellipse, polygon, polyline, line, text, image, use'));
                    const txt = (node.textContent || '').trim();
                    if (!hasImg && !hasSvgGeom && txt === '') hideInExport = true;
                }
                if (hideInExport) {
                    node.remove();
                }
            });
        }

        const allNodes = clonedDoc.querySelectorAll('*');
        allNodes.forEach(node => {
            if (node.style) {
                const origNode = node.id ? document.getElementById(node.id) : null;
                let compNode = null;
                if (clonedDoc.defaultView && typeof clonedDoc.defaultView.getComputedStyle === 'function') {
                    try { compNode = clonedDoc.defaultView.getComputedStyle(node); } catch (e) {}
                }
                const rawBackdrop = (node.style.backdropFilter || node.style.webkitBackdropFilter || '') ||
                                    (origNode && origNode.style ? (origNode.style.backdropFilter || origNode.style.webkitBackdropFilter || '') : '') ||
                                    (compNode ? (compNode.backdropFilter || compNode.webkitBackdropFilter || '') : '');
                const blurVal = parseFloat(node.dataset ? node.dataset.blurVal : 0) || (origNode && origNode.dataset ? parseFloat(origNode.dataset.blurVal) : 0);
                const hasGlassClass = node.className && typeof node.className === 'string' && (node.className.includes('glass') || node.className.includes('cvr-glass'));
                const isFrostedGlass = (rawBackdrop && rawBackdrop !== 'none' && rawBackdrop.includes('blur')) || blurVal > 0 || hasGlassClass;

                node.style.setProperty('backdrop-filter', 'none', 'important');
                node.style.setProperty('-webkit-backdrop-filter', 'none', 'important');

                if (isFrostedGlass) {
                    // Buzlu cam sisli/mat görünümünü engelleme (sınıf tabanlı zeminleri de oku, çok duraklı gradyanları ezme):
                    const bg = node.style.background || node.style.backgroundImage || node.style.backgroundColor ||
                               (origNode && origNode.style ? (origNode.style.background || origNode.style.backgroundImage || origNode.style.backgroundColor) : '') ||
                               (compNode ? ((compNode.backgroundImage && compNode.backgroundImage !== 'none' ? compNode.backgroundImage : '') || compNode.backgroundColor || '') : '');
                    const isGradientBg = bg.includes('gradient(');
                    if (!isGradientBg) {
                        const rgbaMatch = bg.match(/rgba\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/i);
                        if (rgbaMatch) {
                            const r = parseInt(rgbaMatch[1]), g = parseInt(rgbaMatch[2]), b = parseInt(rgbaMatch[3]);
                            const a = parseFloat(rgbaMatch[4]);
                            if (r > 150 && g > 150 && b > 150) {
                                // Açık tonlu / beyaz buzlu cam: Mat sis lekesini kaldırıp arkadaki fotoğrafı berrak gösteren zarif kristal cam ışıltısı ver
                                node.style.background = `linear-gradient(135deg, rgba(${r}, ${g}, ${b}, 0.16) 0%, rgba(${r}, ${g}, ${b}, 0.06) 100%)`;
                                node.style.backgroundColor = 'transparent';
                            } else if (a > 0.6) {
                                // Koyu cam: Transparanlığını koru
                                node.style.background = `rgba(${r}, ${g}, ${b}, 0.82)`;
                            } else {
                                node.style.background = `rgba(${r}, ${g}, ${b}, ${a})`;
                            }
                        } else if (bg.includes('255, 255, 255') || bg.includes('255,255,255') || bg === '#ffffff' || bg === 'white') {
                            node.style.background = 'linear-gradient(135deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.06) 100%)';
                            node.style.backgroundColor = 'transparent';
                        }
                    }

                    // Cam kenarını jilet gibi berraklaştır
                    const hasBorder = (node.style.border && node.style.border !== 'none') || (compNode && compNode.borderWidth && parseFloat(compNode.borderWidth) > 0);
                    if (!hasBorder) {
                        node.style.border = '1px solid rgba(255, 255, 255, 0.35)';
                    }

                    // Mevcut kart / neon cam gölgesi varsa koru, yoksa doğal cam derinliği ver
                    const existingShadow = node.style.boxShadow || (compNode ? compNode.boxShadow : '');
                    if (!existingShadow || existingShadow === 'none') {
                        node.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.14)';
                    }
                } else {
                    // Normal elemanlarda box-shadow sanitizasyonu (html2canvas şeffaf tuval uyumluluğu)
                    const rawShadow = node.style.boxShadow || (compNode ? compNode.boxShadow : '');
                    if (rawShadow && rawShadow !== 'none' && rawShadow !== '') {
                        // Spread-border kontrolü: Örn "0 0 0 1px rgba(245,158,11,.3)" gibi gölgeler gerçekte kenarlıktır
                        const shadowParts = rawShadow.split(/,(?![^(]*\))/).map(s => s.trim());
                        shadowParts.forEach(part => {
                            const spreadMatch = part.match(/0(?:px)?\s+0(?:px)?\s+0(?:px)?\s+([\d.]+)px\s+(.+)/);
                            if (spreadMatch && (!node.style.border || node.style.border === 'none' || node.style.border === '')) {
                                node.style.border = `${spreadMatch[1]}px solid ${spreadMatch[2]}`;
                            }
                        });

                        // Tasarımsal gölgesi korunacak sınıflar (şablon oluşturucu çerçeveleri, aktif neon kutular,
                        // ofset/eğik şerit rozetler ve şablon dekoratif panelleri) dışındaki gölgeleri temizle
                        const isRoundedPillBadge = node.classList && (
                            node.classList.contains('tb-ic-price') ||
                            (node.classList.contains('tb-layout-text') && parseFloat((compNode && compNode.borderRadius) || node.style.borderRadius || '0') >= 16)
                        );
                        if (isRoundedPillBadge) {
                            // html2canvas, yüksek border-radius'lu fiyat rozetlerinde box-shadow'u içe yayarak gri hale ve beyaz yatay çizgi üretir
                            node.style.setProperty('box-shadow', 'none', 'important');
                            node.style.setProperty('text-shadow', 'none', 'important');
                        }
                        const isTbShadowKept = !isRoundedPillBadge && ((node.id === 'tplOuterFrame') || (node.classList && (
                            node.classList.contains('tb-image-frame') ||
                            node.classList.contains('tb-depth-back') ||
                            node.classList.contains('tb-layout-text') ||
                            node.classList.contains('neon-box-active') ||
                            node.classList.contains('tpl-outer-frame') ||
                            node.classList.contains('co-shape-offset') ||
                            node.classList.contains('co-shape-offset-tr') ||
                            node.classList.contains('co-shape-box-line') ||
                            node.classList.contains('typo-skew-ribbon') ||
                            node.classList.contains('typo-frosted-pill') ||
                            node.classList.contains('dco-card') ||
                            node.classList.contains('vip-badge') ||
                            node.classList.contains('gold-strip') ||
                            node.classList.contains('cyan-corner') ||
                            node.classList.contains('glowing-neon-border') ||
                            (node.classList.contains('photo-panel') && !!node.closest('.cvr-base'))
                        )));
                        const isNeonFrameBox = node.dataset && node.dataset.neonFrame === 'true';
                        const explicitShadowVal = node.dataset && node.dataset.shadowVal ? parseFloat(node.dataset.shadowVal) : 0;
                        if (!isTbShadowKept && !isNeonFrameBox && !(explicitShadowVal > 0)) {
                            node.style.setProperty('box-shadow', 'none', 'important');
                        }
                    }
                }
            }
        });

        // 3b. .shape-el içindeki CSS değişkenlerini (--shape-bg, --shape-border, --shape-border-width)
        //     html2canvas'ın izole SVG serileştirmesinde siyah dolgu vermemesi için somut değerlere çöz
        clonedDoc.querySelectorAll('.shape-el').forEach(shapeNode => {
            const origShape = shapeNode.id
                ? document.getElementById(shapeNode.id)
                : (shapeNode.dataset && shapeNode.dataset.layerUid
                    ? document.querySelector(`.shape-el[data-layer-uid="${shapeNode.dataset.layerUid}"]`)
                    : null);
            const srcNode = origShape || shapeNode;
            const toRgba = (hex, opPct, fallback) => {
                if (!hex || hex === 'transparent') return 'transparent';
                if (typeof window.hexToRgba === 'function') return window.hexToRgba(hex, opPct !== undefined ? opPct : 100);
                return hex;
            };
            const bgVar = (shapeNode.style && shapeNode.style.getPropertyValue('--shape-bg').trim())
                || (srcNode.style && srcNode.style.getPropertyValue('--shape-bg').trim())
                || toRgba(srcNode.dataset?.bgColor || '#3b82f6', srcNode.dataset?.bgOpacity ?? 100);
            const borderVar = (shapeNode.style && shapeNode.style.getPropertyValue('--shape-border').trim())
                || (srcNode.style && srcNode.style.getPropertyValue('--shape-border').trim())
                || toRgba(srcNode.dataset?.borderColor || '#ffffff', srcNode.dataset?.borderOpacity ?? 100);
            const bwRaw = (shapeNode.style && shapeNode.style.getPropertyValue('--shape-border-width').trim())
                || (srcNode.style && srcNode.style.getPropertyValue('--shape-border-width').trim())
                || ((srcNode.dataset?.borderWidth ?? '0') + 'px');
            const bwNum = parseFloat(bwRaw) || 0;

            shapeNode.querySelectorAll('svg, polygon, path, circle, rect, ellipse, polyline, line').forEach(svgItem => {
                const rawStyle = svgItem.getAttribute('style') || '';
                if (rawStyle.includes('var(--shape-')) {
                    const resolved = rawStyle
                        .replace(/var\(\s*--shape-bg\s*\)/g, bgVar)
                        .replace(/var\(\s*--shape-border-width\s*\)/g, bwRaw)
                        .replace(/var\(\s*--shape-border\s*\)/g, borderVar);
                    svgItem.setAttribute('style', resolved);
                }
                if (svgItem.tagName && svgItem.tagName.toLowerCase() !== 'svg') {
                    const curFill = svgItem.style?.fill || svgItem.getAttribute('fill') || '';
                    if (!curFill || curFill.includes('var(--shape-bg)')) {
                        svgItem.setAttribute('fill', bgVar);
                        if (svgItem.style) svgItem.style.fill = bgVar;
                    }
                    const curStroke = svgItem.style?.stroke || svgItem.getAttribute('stroke') || '';
                    if (!curStroke || curStroke.includes('var(--shape-border)')) {
                        const effStroke = bwNum > 0 ? borderVar : 'none';
                        svgItem.setAttribute('stroke', effStroke);
                        if (svgItem.style) svgItem.style.stroke = effStroke;
                    }
                    const curSw = svgItem.style?.strokeWidth || svgItem.getAttribute('stroke-width') || '';
                    if (!curSw || curSw.includes('var(--shape-border-width)')) {
                        svgItem.setAttribute('stroke-width', String(bwNum));
                        if (svgItem.style) svgItem.style.strokeWidth = bwNum + 'px';
                    }
                }
            });
        });

        // 3c. Modern CSS clip-path, mask-composite, mix-blend-mode ve drop-shadow efektlerini SVG/Canvas karşılıklarına dönüştür
        if (window.ExportVisualCompat && typeof window.ExportVisualCompat.applyAll === 'function') {
            window.ExportVisualCompat.applyAll(clonedDoc, document);
        }

        // Harf içi gradyan/desen dolgulu metin stillerini 4K export klonunda Canvas PNG ile güvenceye al
        if (typeof window.rasterizeClippedTextForExport === 'function') {
            const origFillEls = document.querySelectorAll('#canvas-container .canvas-el[data-typo-fill="true"]');
            origFillEls.forEach(origEl => {
                const clonedEl = origEl.id
                    ? clonedDoc.getElementById(origEl.id)
                    : (origEl.dataset && origEl.dataset.layerUid
                        ? clonedDoc.querySelector(`[data-layer-uid="${origEl.dataset.layerUid}"]`)
                        : null);
                if (clonedEl) window.rasterizeClippedTextForExport(origEl, clonedEl);
            });
        }
    } catch (e) {
        console.warn("Clone sanitization error:", e);
    }
}


let _appLoadingTimeout = null;
function showAppLoading(title = 'İşlem Yapılıyor...', subtitle = 'Lütfen bekleyin...', timeoutMs = 8000) {
    if (_appLoadingTimeout) clearTimeout(_appLoadingTimeout);
    let overlay = document.getElementById('export-loading-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'export-loading-overlay';
        overlay.innerHTML = `
            <div class="export-loader-card">
                <div class="export-loader-spinner"></div>
                <div class="export-content-wrapper">
                    <div class="export-loader-title">${title}</div>
                    <div class="export-loader-sub">${subtitle}</div>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
    } else {
        const titleEl = overlay.querySelector('.export-loader-title');
        const subEl = overlay.querySelector('.export-loader-sub');
        if (titleEl) titleEl.textContent = title;
        if (subEl) subEl.textContent = subtitle;
        overlay.style.display = 'flex';
    }
    void overlay.offsetWidth;
    overlay.classList.add('active');

    // Güvenlik zaman aşımı (loading sonsuza kadar kalmasın)
    _appLoadingTimeout = setTimeout(() => {
        hideAppLoading(0, true);
    }, timeoutMs);
}

function showExportLoading(title = 'Görsel Hazırlanıyor...', subtitle = 'Yüksek çözünürlüklü grafikler ve fontlar işleniyor...') {
    // Export işlemi 4K veya detaylı olabileceğinden 60 saniye süre verilir
    showAppLoading(title, subtitle, 60000);
}

function hideAppLoading(delay = 0, force = false) {
    // Export veya çoklu format işlemi sürerken ara fonksiyonların loader'ı kapatmasını engelle
    if (!force && (window._isMultiFormatExporting || (document.body && document.body.classList.contains('is-exporting')))) {
        return;
    }
    if (_appLoadingTimeout) {
        clearTimeout(_appLoadingTimeout);
        _appLoadingTimeout = null;
    }
    const doHide = () => {
        const overlay = document.getElementById('export-loading-overlay');
        if (overlay) {
            overlay.classList.remove('active');
            overlay.style.display = 'none';
            if (delay === 0 && force) {
                if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
            } else {
                setTimeout(() => {
                    if (overlay && !overlay.classList.contains('active') && overlay.parentNode) {
                        overlay.parentNode.removeChild(overlay);
                    }
                }, 240);
            }
        }
    };
    if (delay > 0) {
        setTimeout(doHide, delay);
    } else {
        doHide();
    }
}

window.showAppLoading = showAppLoading;
window.hideAppLoading = hideAppLoading;
window.showExportLoading = showExportLoading;
window.hideExportLoading = (delay = 0, force = false) => hideAppLoading(delay, force);

/**
 * 3D WebGL Katmanını (#three-d-layer) hedef canvas contextine çizer.
 * ThreeDEngine aktifse yüksek çözünürlüklü native render alır ve gizmolardan arındırır.
 */
function draw3DLayerToContext(targetCtx, targetW, targetH, layerFilter = 'all') {
    if (!targetCtx) return;
    if (window.ThreeDEngine && window.ThreeDEngine.state && window.ThreeDEngine.state.visible === false) return;
    const threeDCanvas = document.getElementById('three-d-layer');
    if (!threeDCanvas || threeDCanvas.style.display === 'none' || !threeDCanvas.width) return;

    if (window.ThreeDEngine && typeof window.ThreeDEngine.prepareForExport === 'function') {
        try {
            const exp = window.ThreeDEngine.prepareForExport(targetW, targetH, layerFilter);
            if (exp && exp.canvas) {
                targetCtx.drawImage(exp.canvas, 0, 0, targetW, targetH);
                exp.restore();
                return;
            }
            if (layerFilter === 'back' || layerFilter === 'front') return;
        } catch (err) {
            console.warn('[Export] ThreeDEngine.prepareForExport hatası, doğrudan çizime dönülüyor:', err);
        }
    }

    if (layerFilter === 'back') return;
    try {
        targetCtx.drawImage(threeDCanvas, 0, 0, targetW, targetH);
    } catch(e) {
        console.warn('[Export] 3D katman aktarılırken hata:', e);
    }
}

/**
 * PixiJS Saber Katmanını (#saber-layer) hedef canvas contextine çizer.
 * SaberEngine aktifse yüksek çözünürlüklü native render alır.
 */
function drawSaberLayerToContext(targetCtx, targetW, targetH, outputScale, currentW, currentH, maskFilter = 'all') {
    if (!targetCtx) return;
    if (window.SaberEngine && typeof window.SaberEngine.getApp === 'function') {
        const saberApp = window.SaberEngine.getApp();
        if (saberApp && saberApp.view) {
            let filterToken = null;
            if ((maskFilter === 'back' || maskFilter === 'front') && typeof window.SaberEngine.setExportMaskFilter === 'function') {
                filterToken = window.SaberEngine.setExportMaskFilter(maskFilter);
                if (filterToken && filterToken.matchCount === 0) {
                    if (typeof window.SaberEngine.restoreExportMaskFilter === 'function') {
                        window.SaberEngine.restoreExportMaskFilter(filterToken);
                    }
                    return;
                }
            }
            const savedGlowDistances = [];
            const scaleAmt = Math.max(0.5, outputScale || 1);
            try {
                if (saberApp.renderer && saberApp.stage) {
                    if (Math.abs(scaleAmt - 1) > 0.05 && typeof window.SaberEngine.getAllItems === 'function') {
                        window.SaberEngine.getAllItems().forEach(it => {
                            if (it && it.filter && typeof it.filter.distance === 'number') {
                                savedGlowDistances.push({ filter: it.filter, distance: it.filter.distance });
                                it.filter.distance = Math.min(240, it.filter.distance * scaleAmt);
                            }
                            if (it && it.spillFilter && typeof it.spillFilter.distance === 'number') {
                                savedGlowDistances.push({ filter: it.spillFilter, distance: it.spillFilter.distance });
                                it.spillFilter.distance = Math.min(300, it.spillFilter.distance * scaleAmt);
                            }
                        });
                    }
                    saberApp.renderer.resize(targetW, targetH);
                    saberApp.stage.scale.set(outputScale || 1);
                    saberApp.renderer.render(saberApp.stage);
                    targetCtx.save();
                    targetCtx.drawImage(saberApp.view, 0, 0, targetW, targetH);
                    targetCtx.restore();
                    saberApp.renderer.resize(currentW || targetW, currentH || targetH);
                    saberApp.stage.scale.set(1);
                    saberApp.view.style.width = '100%';
                    saberApp.view.style.height = '100%';
                } else {
                    targetCtx.drawImage(saberApp.view, 0, 0, targetW, targetH);
                }
            } catch (e) {
                console.warn('[Export] Saber render hatası:', e);
            } finally {
                savedGlowDistances.forEach(entry => {
                    try { entry.filter.distance = entry.distance; } catch (_) {}
                });
                if (filterToken && typeof window.SaberEngine.restoreExportMaskFilter === 'function') {
                    window.SaberEngine.restoreExportMaskFilter(filterToken);
                }
                if (typeof window.SaberEngine.renderSplitStage === 'function') {
                    window.SaberEngine.renderSplitStage();
                } else if (saberApp.renderer && saberApp.stage) {
                    try { saberApp.renderer.render(saberApp.stage); } catch (_) {}
                }
            }
        }
    }
}

/**
 * 3D (#three-d-layer) ve Saber (#saber-layer) katmanlarını aralarındaki gerçek z-index derinlik sırasına göre basar.
 */
function drawTemplateOuterFrameToContext(targetCtx, targetW, targetH, outputScale, currentW, currentH) {
    try {
        const el = document.getElementById('tplOuterFrame');
        if (!el || !targetCtx) return;
        const comp = window.getComputedStyle ? window.getComputedStyle(el) : null;
        if (el.style.display === 'none' || el.style.visibility === 'hidden' || (comp && (comp.display === 'none' || comp.visibility === 'hidden' || parseFloat(comp.opacity || '1') <= 0.01))) {
            return;
        }
        const cfg = (window.TemplateFrame && window.TemplateFrame.config) ? window.TemplateFrame.config : {};
        const sx = targetW / (currentW || targetW || 1);
        const sy = targetH / (currentH || targetH || 1);
        const sMin = Math.min(sx, sy);

        const insetPx = (cfg.inset !== undefined ? parseFloat(cfg.inset) : parseFloat(el.style.left || 36)) || 36;
        const borderWidthPx = ((cfg.borderWidth !== undefined ? parseFloat(cfg.borderWidth) : parseFloat(el.style.borderWidth || 2)) || 2) * sMin;
        const radiusPx = Math.max(0, ((cfg.borderRadius !== undefined ? parseFloat(cfg.borderRadius) : parseFloat(el.style.borderRadius || 20)) || 0) * sMin);
        const glowSizePx = Math.max(0, ((cfg.glowSize !== undefined ? parseFloat(cfg.glowSize) : 20) || 0) * sMin);
        const glowDir = cfg.glowDirection || 'both';
        const color = cfg.color || el.style.borderColor || '#38bdf8';

        const x = insetPx * sx;
        const y = insetPx * sy;
        const w = Math.max(2, targetW - (insetPx * 2 * sx));
        const h = Math.max(2, targetH - (insetPx * 2 * sy));
        const r = Math.min(radiusPx, w / 2, h / 2);

        const buildRectPath = (ctx2d, px, py, pw, ph, pr) => {
            ctx2d.beginPath();
            if (pr <= 0) {
                ctx2d.rect(px, py, pw, ph);
            } else {
                ctx2d.moveTo(px + pr, py);
                ctx2d.lineTo(px + pw - pr, py);
                ctx2d.quadraticCurveTo(px + pw, py, px + pw, py + pr);
                ctx2d.lineTo(px + pw, py + ph - pr);
                ctx2d.quadraticCurveTo(px + pw, py + ph, px + pw - pr, py + ph);
                ctx2d.lineTo(px + pr, py + ph);
                ctx2d.quadraticCurveTo(px, py + ph, px, py + ph - pr);
                ctx2d.lineTo(px, py + pr);
                ctx2d.quadraticCurveTo(px, py, px + pr, py);
                ctx2d.closePath();
            }
        };

        targetCtx.save();
        if (glowSizePx > 0) {
            targetCtx.strokeStyle = color;
            targetCtx.lineWidth = Math.max(1, borderWidthPx);
            targetCtx.shadowColor = color;

            if (glowDir === 'both' || glowDir === 'outer') {
                targetCtx.save();
                targetCtx.shadowBlur = glowSizePx;
                buildRectPath(targetCtx, x, y, w, h, r);
                targetCtx.stroke();
                targetCtx.restore();
            }
            if (glowDir === 'both' || glowDir === 'inner') {
                targetCtx.save();
                buildRectPath(targetCtx, x, y, w, h, r);
                targetCtx.clip();
                targetCtx.shadowBlur = glowSizePx * 0.85;
                buildRectPath(targetCtx, x, y, w, h, r);
                targetCtx.stroke();
                targetCtx.restore();
            }
        }

        // Keskin dış çerçeve ana çizgisi
        targetCtx.shadowBlur = 0;
        targetCtx.shadowColor = 'transparent';
        targetCtx.strokeStyle = color;
        targetCtx.lineWidth = Math.max(1, borderWidthPx);
        buildRectPath(targetCtx, x, y, w, h, r);
        targetCtx.stroke();
        targetCtx.restore();
    } catch (frameDrawErr) {
        console.warn('drawTemplateOuterFrameToContext uyarısı:', frameDrawErr);
    }
}
window.drawTemplateOuterFrameToContext = drawTemplateOuterFrameToContext;

function draw3DAndSaberToContext(targetCtx, targetW, targetH, outputScale, currentW, currentH) {
    const cvs3D = document.getElementById('three-d-layer') || (window.ThreeDEngine && window.ThreeDEngine.getCanvas ? window.ThreeDEngine.getCanvas() : null);
    const cvsSaber = document.getElementById('saber-layer');

    const getZ = (el, fallback) => {
        if (!el) return fallback;
        const raw = el.dataset?.layerZIndex || el.style?.getPropertyValue?.('z-index') || el.style?.zIndex;
        const parsed = parseInt(raw, 10);
        if (!isNaN(parsed)) return parsed;
        return fallback;
    };

    const z3D = getZ(cvs3D, 54);
    const zSaber = getZ(cvsSaber, 55);

    if (z3D > zSaber) {
        drawSaberLayerToContext(targetCtx, targetW, targetH, outputScale, currentW, currentH);
        draw3DLayerToContext(targetCtx, targetW, targetH);
    } else {
        draw3DLayerToContext(targetCtx, targetW, targetH);
        drawSaberLayerToContext(targetCtx, targetW, targetH, outputScale, currentW, currentH);
    }
}

/**
 * Tuvaldeki 2D DOM ögelerini (html2canvas), 3D WebGL katmanını ve PixiJS Saber katmanını
 * Katmanlar panelindeki ve ekrandaki gerçek z-index derinlik sırasına göre hedef context'e çizer.
 */
async function compositeContentLayersInZOrder({
    targetCtx,
    canvasEl,
    targetW,
    targetH,
    outputScale,
    currentW,
    currentH,
    supersamplingScale,
    isTransparent = false,
    bgColor = null,
    isTemplateMode = false,
    fgBgSnapshot = null
}) {
    const cvs3D = document.getElementById('three-d-layer') || (window.ThreeDEngine && window.ThreeDEngine.getCanvas ? window.ThreeDEngine.getCanvas() : null);
    const cvsSaber = document.getElementById('saber-layer');

    const getZ = (el, fallback) => {
        if (!el) return fallback;
        const raw = el.dataset?.layerZIndex || el.style?.getPropertyValue?.('z-index') || el.style?.zIndex;
        const parsed = parseInt(raw, 10);
        if (el.id === 'elLogo') {
            return Math.max(99999, !isNaN(parsed) ? parsed : 99999);
        }
        if (!isNaN(parsed)) return parsed;
        return fallback;
    };

    const fgActive = !!(window.ForegroundMask && typeof window.ForegroundMask.isActive === 'function' && window.ForegroundMask.isActive());
    const cutoutZ = (window.ForegroundMask && window.ForegroundMask.FOREGROUND_Z_INDEX) || 18;
    const isBehindDom = (el) => !!(el && ((el.dataset && el.dataset.behindMask === 'true') || getZ(el, 20) < cutoutZ));

    const threeElements = (window.ThreeDEngine && typeof window.ThreeDEngine.getElements === 'function') ? window.ThreeDEngine.getElements() : [];
    const baseHas3D = !!(cvs3D && cvs3D.style.display !== 'none' && (!window.ThreeDEngine || (window.ThreeDEngine.state && window.ThreeDEngine.state.visible !== false)));
    const hasBack3D = fgActive && baseHas3D && threeElements.some(e => e.visible !== false && (e.behindMask === true || e.wrap3DDepthSplit === true));
    const has3D = fgActive ? (baseHas3D && (threeElements.length === 0 || threeElements.some(e => e.visible !== false && (e.behindMask !== true || e.wrap3DDepthSplit === true)))) : baseHas3D;

    const baseHasSaber = !!(cvsSaber && cvsSaber.style.display !== 'none' && window.SaberEngine && typeof window.SaberEngine.getApp === 'function');
    const hasBackSaber = fgActive && baseHasSaber && typeof window.SaberEngine.hasBehindMaskItems === 'function' && window.SaberEngine.hasBehindMaskItems();
    const hasSaber = baseHasSaber;

    const z3D = has3D ? getZ(cvs3D, 54) : -999;
    const zSaber = hasSaber ? getZ(cvsSaber, 55) : -999;

    const draw3D = () => {
        if (has3D) draw3DLayerToContext(targetCtx, targetW, targetH, fgActive ? 'front' : 'all');
    };

    const drawSaber = () => {
        if (hasSaber) drawSaberLayerToContext(targetCtx, targetW, targetH, outputScale, currentW, currentH, fgActive ? 'front' : 'all');
    };

    // 2D DOM elemanlarını topla (Görünür olanlar)
    const raw2DEls = Array.from(canvasEl.querySelectorAll('.canvas-el, .draggable, .callout-wrap, .co-neon-block, .tb-image-frame, [data-layer-uid]'))
        .filter(el => {
            if (el.id === 'photo-layer' || el.id === 'saber-layer' || el.id === 'three-d-layer' || el.id === 'foreground-cutout-canvas') return false;
            if (isExportIgnoredElement(el)) return false;
            if (el.dataset?.hiddenLayer === 'true') return false;
            if (el.style.display === 'none' || el.style.visibility === 'hidden') return false;
            if (el.classList.contains('normal-el') || el.id === 'elBadge' || el.id === 'elPrice' || el.id === 'elDetails' || el.id === 'elTitle') {
                if (!el.querySelector('img') && !el.querySelector('svg') && el.innerText.trim() === '') return false;
            }
            return true;
        });

    const hasTemplateFrame = isTemplateMode || !!canvasEl.querySelector('.cvr-base, .kolaj-wrapper, .photo-panel, .tb-image-frame, #tb-active-info-card');

    // Görsel DOM içeriği olan 2D elemanlar (PixiJS Saber metinleri hariç; DOM/SVG rozet-neon ve .co-neon-block korunur)
    const allVisual2DEls = raw2DEls.filter(el => {
        if (el.classList.contains('neon-text-el')) return false;
        if (el.dataset?.saberActive !== 'true') return true;
        return el.id === 'elDetails' ||
            el.classList.contains('sh-box') ||
            el.classList.contains('callout-wrap') ||
            el.classList.contains('co-neon-block') ||
            el.classList.contains('neon-badge-active');
    });

    // html2canvas render yardımcı fonksiyonu (hideCanvasBg=true: ara/üst katmanlarda tuval arka plan gradyanının alttaki 2D/3D/Saber katmanlarını örtmesini engeller)
    const renderHtml2CanvasPass = async (filterFn = null, hideCanvasBg = false) => {
        return await html2canvas(canvasEl, {
            width: currentW,
            height: currentH,
            x: 0,
            y: 0,
            scrollX: 0,
            scrollY: 0,
            scale: supersamplingScale,
            useCORS: true,
            allowTaint: false,
            imageTimeout: 0,
            logging: false,
            backgroundColor: (!hideCanvasBg && !isTransparent && bgColor && bgColor !== 'transparent' && hasTemplateFrame) ? bgColor : null,
            ignoreElements: (el) => {
                if (isExportIgnoredElement(el)) return true;
                if (filterFn) return filterFn(el);
                return false;
            },
            onclone: (clonedDoc) => sanitizeExportClone(clonedDoc, { hideCanvasBg })
        });
    };

    const matchContentEl = (el) => (el.classList?.contains('canvas-el') || el.classList?.contains('draggable') || el.classList?.contains('callout-wrap') || el.classList?.contains('co-neon-block') || el.classList?.contains('tb-image-frame') || el.hasAttribute?.('data-layer-uid'))
        ? el
        : el.closest?.('.canvas-el, .draggable, .callout-wrap, .co-neon-block, .tb-image-frame, [data-layer-uid]');

    // Ön plan maskesi aktifse: Önce maske arkasındaki 2D/3D/Saber ögelerini çiz, sonra kesik görseli bas
    let visual2DEls = allVisual2DEls;
    const renderFrontHtml2CanvasPass = (filterFn = null, hideCanvasBg = false) => {
        if (!fgActive) return renderHtml2CanvasPass(filterFn, hideCanvasBg);
        return renderHtml2CanvasPass((el) => {
            if (el.id === 'canvas-container' || el.id === 'ui-layer' || el.id === 'workArea' || el.classList?.contains('main-canvas')) return false;
            const cEl = matchContentEl(el);
            if (cEl && isBehindDom(cEl)) return true;
            if (filterFn) return filterFn(el);
            return false;
        }, hideCanvasBg);
    };

    if (fgActive) {
        const back2DEls = allVisual2DEls.filter(isBehindDom);
        if (back2DEls.length > 0) {
            const h2cMaskBack = await renderHtml2CanvasPass((el) => {
                if (el.id === 'canvas-container' || el.id === 'ui-layer' || el.id === 'workArea' || el.classList?.contains('main-canvas')) return false;
                const cEl = matchContentEl(el);
                if (cEl) return !isBehindDom(cEl);
                return false;
            });
            targetCtx.drawImage(h2cMaskBack, 0, 0, targetW, targetH);
        }
        if (typeof window.redrawAllToContext === 'function') {
            const hasSaberActive = !!(window.SaberEngine && typeof window.SaberEngine.getApp === 'function');
            window.redrawAllToContext(targetCtx, outputScale, { skipNeonStrokes: hasSaberActive, depthFilter: 'back' });
        }
        if (hasBack3D) {
            draw3DLayerToContext(targetCtx, targetW, targetH, 'back');
        }
        if (hasBackSaber) {
            drawSaberLayerToContext(targetCtx, targetW, targetH, outputScale, currentW, currentH, 'back');
        }
        if (!isTransparent) {
            window.ForegroundMask.drawCutoutToContext(targetCtx, targetW, targetH, fgBgSnapshot);
        }
        if (typeof window.redrawAllToContext === 'function') {
            const hasSaberActive = !!(window.SaberEngine && typeof window.SaberEngine.getApp === 'function');
            window.redrawAllToContext(targetCtx, outputScale, { skipNeonStrokes: hasSaberActive, depthFilter: 'front' });
        }
        visual2DEls = allVisual2DEls.filter(el => !isBehindDom(el));
    }

    // Eğer 3D de Saber da yoksa: Doğrudan tek geçiş html2canvas çiz
    if (!has3D && !hasSaber) {
        if (visual2DEls.length === 0 && !hasTemplateFrame && fgActive) return;
        const h2c = await renderFrontHtml2CanvasPass();
        targetCtx.drawImage(h2c, 0, 0, targetW, targetH);
        return;
    }

    // Harici katmanları hazırla ve z-index değerine göre artan sırada (alttan üste) sırala
    const externalLayers = [];
    if (hasSaber) externalLayers.push({ type: 'saber', zIndex: zSaber, draw: drawSaber });
    if (has3D) externalLayers.push({ type: 'threeD', zIndex: z3D, draw: draw3D });
    externalLayers.sort((a, b) => a.zIndex - b.zIndex);

    // Eğer hiç 2D eleman yoksa: Sadece harici katmanları sırayla çiz
    if (visual2DEls.length === 0 && !hasTemplateFrame) {
        externalLayers.forEach(l => l.draw());
        return;
    }

    // 2D elemanların z-index değerleri
    const z2DValues = visual2DEls.map(el => getZ(el, 20));
    const min2DZ = z2DValues.length > 0 ? Math.min(...z2DValues) : 20;
    const max2DZ = z2DValues.length > 0 ? Math.max(...z2DValues) : 20;

    const minExtZ = externalLayers[0].zIndex;
    const maxExtZ = externalLayers[externalLayers.length - 1].zIndex;

    // DURUM 1: Tüm 2D elemanlar harici katmanların ÜZERİNDE (Örn: Özel Kutu z=40 > 3D z=35 > Saber z=30)
    if (min2DZ >= maxExtZ && !hasTemplateFrame) {
        externalLayers.forEach(l => l.draw());
        const h2c = await renderFrontHtml2CanvasPass(null, true);
        targetCtx.drawImage(h2c, 0, 0, targetW, targetH);
        return;
    }

    // DURUM 2: Tüm 2D elemanlar harici katmanların ALTINDA (Örn: Özel Kutu z=20 < 3D z=35 < Saber z=40)
    if (max2DZ <= minExtZ) {
        const h2c = await renderFrontHtml2CanvasPass();
        targetCtx.drawImage(h2c, 0, 0, targetW, targetH);
        externalLayers.forEach(l => l.draw());
        return;
    }

    // DURUM 3: 2D elemanlar iki harici katmanın ARASINDA (Örn: Saber z=30 < Özel Kutu z=35 < 3D z=40)
    if (externalLayers.length === 2 && min2DZ >= minExtZ && max2DZ <= maxExtZ && !hasTemplateFrame) {
        externalLayers[0].draw();
        const h2c = await renderFrontHtml2CanvasPass(null, true);
        targetCtx.drawImage(h2c, 0, 0, targetW, targetH);
        externalLayers[1].draw();
        return;
    }

    // DURUM 4: Elemanlar harici katmanlarla sandviç / iç içe (Bazı 2D ögeler altta, bazıları aralarda veya üstte)
    if (externalLayers.length === 1) {
        const splitZ = externalLayers[0].zIndex;
        
        // Alt katman 2D elemanlar (splitZ altındakiler)
        const h2cBottom = await renderFrontHtml2CanvasPass((el) => {
            if (el.id === 'canvas-container' || el.id === 'ui-layer' || el.id === 'workArea' || el.classList?.contains('main-canvas')) return false;
            const contentEl = matchContentEl(el);
            if (contentEl) {
                const z = getZ(contentEl, 20);
                if (z >= splitZ) return true;
            }
            return false;
        }, false);
        targetCtx.drawImage(h2cBottom, 0, 0, targetW, targetH);

        // Harici katmanı çiz
        externalLayers[0].draw();

        // Üst katman 2D elemanlar (splitZ ve üstündekiler — arka plan gradyanı gizli, şeffaf bindirme)
        const h2cTop = await renderFrontHtml2CanvasPass((el) => {
            if (el.id === 'canvas-container' || el.id === 'ui-layer' || el.id === 'workArea' || el.classList?.contains('main-canvas')) return false;
            const contentEl = matchContentEl(el);
            if (contentEl) {
                const z = getZ(contentEl, 20);
                if (z < splitZ) return true;
            }
            return false;
        }, true);
        targetCtx.drawImage(h2cTop, 0, 0, targetW, targetH);
    } else {
        // İki harici katman var (Örn: Saber ve 3D)
        const z0 = externalLayers[0].zIndex;
        const z1 = externalLayers[1].zIndex;

        // 1. z0 altındaki 2D elemanlar
        const h2cBottom = await renderFrontHtml2CanvasPass((el) => {
            if (el.id === 'canvas-container' || el.id === 'ui-layer' || el.id === 'workArea' || el.classList?.contains('main-canvas')) return false;
            const contentEl = matchContentEl(el);
            if (contentEl) {
                const z = getZ(contentEl, 20);
                if (z >= z0) return true;
            }
            return false;
        }, false);
        targetCtx.drawImage(h2cBottom, 0, 0, targetW, targetH);

        // 2. İlk harici katman
        externalLayers[0].draw();

        // 3. z0 ile z1 arasındaki 2D elemanlar (varsa — şeffaf bindirme)
        const hasBetween = visual2DEls.some(el => {
            const z = getZ(el, 20);
            return z >= z0 && z < z1;
        });
        if (hasBetween) {
            const h2cMid = await renderFrontHtml2CanvasPass((el) => {
                if (el.id === 'canvas-container' || el.id === 'ui-layer' || el.id === 'workArea' || el.classList?.contains('main-canvas')) return false;
                const contentEl = matchContentEl(el);
                if (contentEl) {
                    const z = getZ(contentEl, 20);
                    if (z < z0 || z >= z1) return true;
                }
                return false;
            }, true);
            targetCtx.drawImage(h2cMid, 0, 0, targetW, targetH);
        }

        // 4. İkinci harici katman
        externalLayers[1].draw();

        // 5. z1 ve üstündeki 2D elemanlar (varsa — şeffaf bindirme)
        const hasTop = visual2DEls.some(el => getZ(el, 20) >= z1);
        if (hasTop) {
            const h2cTop = await renderFrontHtml2CanvasPass((el) => {
                if (el.id === 'canvas-container' || el.id === 'ui-layer' || el.id === 'workArea' || el.classList?.contains('main-canvas')) return false;
                const contentEl = matchContentEl(el);
                if (contentEl) {
                    const z = getZ(contentEl, 20);
                    if (z < z1) return true;
                }
                return false;
            }, true);
            targetCtx.drawImage(h2cTop, 0, 0, targetW, targetH);
        }
    }
}

function switchPreviewFormat(){
    const formatName=$('previewFormat').value;
    const format=EXPORT_FORMATS[formatName];
    if(!format) {
        hideAppLoading();
        return;
    }

    document.querySelectorAll('.dock-pill-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.format === formatName);
    });

    const oldW = parseInt(canvasEl.style.width) || 1920;
    const oldH = parseInt(canvasEl.style.height) || 1080;
    const newW = format.w;
    const newH = format.h;

    // Şık yükleme ekranı göster (sessiz modda açma)
    if (!window.isInitialLoad && !window._suppressFormatLoading) {
        showAppLoading('Format Ayarlanıyor...', 'Tuval ve katmanlar yeni boyuta uyarlanıyor...');
    }

    const oldPhotoState = window.getCurrentPhotoState ? window.getCurrentPhotoState() : null;

    canvasEl.style.width=format.w+'px';
    canvasEl.style.height=format.h+'px';
    drawCanvas.width=format.w;
    drawCanvas.height=format.h;
    drawCanvas.style.width=format.w+'px';
    drawCanvas.style.height=format.h+'px';

    // Saber canvas resize
    if (window.SaberEngine && typeof SaberEngine.resize === 'function') {
        SaberEngine.resize(format.w, format.h);
    }

    if (window.isRestoringState === true) {
        hideAppLoading();
        return;
    }
    
    // Scale and adapt custom draggable items immediately
    if (oldW && oldH && newW && newH && (oldW !== newW || oldH !== newH)) {
        try {
            const isTemplateMode = (typeof isCanvaMode !== 'undefined' && isCanvaMode) || !!document.getElementById('kolaj-wrapper');

            // 1. Canva Şablonu Aktifse, şablonu yeni formata göre TAM BOYUTTA yeniden oluştur
            if (isTemplateMode && typeof refreshActiveCanvaTemplate === 'function') {
                refreshActiveCanvaTemplate();
            } else if (!isTemplateMode && typeof activeLayout !== 'undefined' && activeLayout && typeof TPL !== 'undefined' && TPL[activeLayout]) {
                // Standart Şablon (Giriş sekmesi) aktifse yeni format boyutlarına göre tam oranla
                const t = TPL[activeLayout];
                const photoL = document.getElementById('photo-layer');
                if (photoL) {
                    photoL.style.setProperty('display', 'block', 'important');
                    photoL.style.visibility = 'visible';
                    photoL.style.opacity = '1';
                }
                if (typeof elBadge !== 'undefined' && elBadge && t.badge) applyStylePos(elBadge, t.badge);
                if (typeof elPrice !== 'undefined' && elPrice && t.price) applyStylePos(elPrice, t.price);
                if (typeof elDetails !== 'undefined' && elDetails && t.details) applyStylePos(elDetails, t.details);
                if (typeof elLogo !== 'undefined' && elLogo && t.logo) applyStylePos(elLogo, t.logo);
                if (typeof window.fixStandartLayout === 'function') window.fixStandartLayout();
                if (window.TemplateFrame && window.TemplateFrame.config && window.TemplateFrame.config.enabled && typeof window.TemplateFrame.apply === 'function') {
                    window.TemplateFrame.apply();
                }
                if (typeof window.applyAdaptiveLogoStyle === 'function') window.applyAdaptiveLogoStyle(document.getElementById('canvas-container'), newW, newH);
            }

            // 2. Fotoğraf panellerini güncelle ve native canvas'a çiz (redrawAll tetiklenir)
            let hasRestoredFraming = false;
            if (typeof window.restorePhotoFramingForFormat === 'function') {
                hasRestoredFraming = window.restorePhotoFramingForFormat(formatName);
            }
            if (!hasRestoredFraming) {
                document.querySelectorAll('.photo-panel, #photo-layer').forEach(p => { 
                    if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(p); 
                });
            }
            
            const newPhotoState = window.getCurrentPhotoState ? window.getCurrentPhotoState() : null;
            
            // Select only user-added UI text items (Callouts, Neon Blocks, Free Texts, Icons)
            const customItems = document.querySelectorAll('#canvas-container .draggable, #canvas-container .callout-wrap, #canvas-container .co-neon-block');
            
            let tParams = null;
            if (oldPhotoState && newPhotoState && typeof calculateTransformParams === 'function') {
                tParams = calculateTransformParams(oldPhotoState, newPhotoState);
            }
            
            if (window.isRestoringState !== true) {
                if (!isTemplateMode && window.FormatLayoutAdapter && typeof window.FormatLayoutAdapter.adaptForFormat === 'function') {
                    window.FormatLayoutAdapter.adaptForFormat(oldW, oldH, newW, newH);
                } else {
                    customItems.forEach(el => {
                        // Skip standard template elements and canva panels
                        if (el.id === 'elBadge' || el.id === 'elPrice' || el.id === 'elDetails' || el.id === 'elLogo' || 
                            el.classList.contains('normal-el') || el.classList.contains('canva-generated') || el.classList.contains('canva-panel')) return;

                        const isWrap = el.classList.contains('callout-wrap') || el.classList.contains('co-neon-block') || el.classList.contains('svg-callout');
                        
                        el.style.maxWidth = 'none';
                        if (isWrap) {
                            el.style.whiteSpace = 'nowrap';
                        }
                        
                        void el.offsetHeight;
                        
                        if (isTemplateMode) {
                            if (tParams) {
                                const oldLeft = parseFloat(el.style.left || 0);
                                const oldTop = parseFloat(el.style.top || 0);
                                
                                if (isWrap) {
                                    const W = parseFloat(el.style.width) || el.offsetWidth || 0;
                                    const H = parseFloat(el.style.height) || el.offsetHeight || 0;
                                    
                                    const cx_old = oldLeft + W / 2;
                                    const cy_old = oldTop + H / 2;
                                    
                                    const cx_new = cx_old * tParams.scale + tParams.dx;
                                    const cy_new = cy_old * tParams.scale + tParams.dy;
                                    
                                    el.style.left = (cx_new - W / 2) + 'px';
                                    el.style.top = (cy_new - H / 2) + 'px';
                                    
                                    const currentScale = parseFloat(el.dataset.scale) || 1;
                                    const newScale = currentScale * tParams.scale;
                                    el.dataset.scale = newScale;
                                    const rot = el.dataset.rotation || 0;
                                    el.style.transform = `rotate(${rot}deg) scale(${newScale})`;
                                } else {
                                    el.style.left = (oldLeft * tParams.scale + tParams.dx) + 'px';
                                    el.style.top = (oldTop * tParams.scale + tParams.dy) + 'px';
                                    
                                    if (el.style.width) el.style.width = (parseFloat(el.style.width) * tParams.scale) + 'px';
                                    if (el.style.height) el.style.height = (parseFloat(el.style.height) * tParams.scale) + 'px';
                                    if (el.style.fontSize) el.style.fontSize = (parseFloat(el.style.fontSize) * tParams.scale) + 'px';
                                    if (el.style.padding) el.style.padding = (parseFloat(el.style.padding) * tParams.scale) + 'px';
                                }
                            }
                        } else {
                            const oldLeft = parseFloat(el.style.left || 0);
                            const oldTop = parseFloat(el.style.top || 0);
                            const W = parseFloat(el.style.width) || el.offsetWidth || 0;
                            const H = parseFloat(el.style.height) || el.offsetHeight || 0;
                            
                            if (isWrap) {
                                const cx_old = oldLeft + W / 2;
                                const cy_old = oldTop + H / 2;
                                const percX = cx_old / oldW;
                                const percY = cy_old / oldH;
                                el.style.left = (percX * newW - W / 2) + 'px';
                                el.style.top = (percY * newH - H / 2) + 'px';
                            } else {
                                el.style.left = ((oldLeft / oldW) * newW) + 'px';
                                el.style.top = ((oldTop / oldH) * newH) + 'px';
                            }
                            if (!el.dataset.origCanvasW) {
                                el.dataset.origCanvasW = oldW;
                                el.dataset.origCanvasH = oldH;
                            }
                            const origW = parseFloat(el.dataset.origCanvasW) || 1920;
                            const origH = parseFloat(el.dataset.origCanvasH) || 1080;
                            const oldFormatScale = Math.min(oldW / origW, oldH / origH);
                            const newFormatScale = Math.min(newW / origW, newH / origH);
                            const incrementalScale = oldFormatScale > 0 ? (newFormatScale / oldFormatScale) : 1;
                            if (isWrap) {
                                let userScale = parseFloat(el.dataset.userScale);
                                if (isNaN(userScale) || userScale <= 0) {
                                    userScale = 1;
                                    el.dataset.userScale = 1;
                                }
                                const newScale = userScale * newFormatScale;
                                el.dataset.scale = newScale;
                                const rot = el.dataset.rotation || 0;
                                el.style.transform = `rotate(${rot}deg) scale(${newScale})`;
                            } else {
                                if (el.style.width) el.style.width = (parseFloat(el.style.width) * incrementalScale) + 'px';
                                if (el.style.height) el.style.height = (parseFloat(el.style.height) * incrementalScale) + 'px';
                                if (el.style.fontSize) el.style.fontSize = (parseFloat(el.style.fontSize) * incrementalScale) + 'px';
                                if (el.style.padding) el.style.padding = (parseFloat(el.style.padding) * incrementalScale) + 'px';
                            }
                        }
                    });
                }
            }
        } catch (err) {
            console.error("Format transform error:", err);
        }
    }

    resizeCanvas();
    redrawAll();
    if (window.SaberEngine) {
        if (typeof window.SaberEngine.resize === 'function') window.SaberEngine.resize(format.w, format.h);
        if (typeof window.SaberEngine.updateTextSaberPositions === 'function') {
            try { window.SaberEngine.updateTextSaberPositions(); } catch (_) {}
        }
    }
    if (window.ThreeDEngine && typeof window.ThreeDEngine.getElements === 'function') {
        try {
            const tEls = window.ThreeDEngine.getElements();
            if (Array.isArray(tEls) && tEls.length > 0) {
                tEls.forEach(el => {
                    if (!el) return;
                    if (!el._formatBasePos) {
                        el._formatBasePos = { w: oldW, h: oldH, posX: el.posX || 0, posY: el.posY || 0 };
                    }
                    const b = el._formatBasePos;
                    const sx = b.w > 0 ? (format.w / b.w) : 1;
                    const sy = b.h > 0 ? (format.h / b.h) : 1;
                    const s = Math.min(sx, sy);
                    el.posX = b.posX * s;
                    el.posY = b.posY * s;
                    if (typeof window.ThreeDEngine.setElementPosition === 'function') {
                        window.ThreeDEngine.setElementPosition(el, el.posX, el.posY, true);
                    }
                });
                if (typeof window.ThreeDEngine.clampElementsToViewport === 'function') {
                    window.ThreeDEngine.clampElementsToViewport(tEls, { silent: true });
                }
                if (typeof window.ThreeDEngine.requestRender === 'function') {
                    window.ThreeDEngine.requestRender();
                }
            }
        } catch (_) {}
    }

    // Standart rozet/fiyat/detay katmanları yalnızca standart şablon modunda görünür;
    // kullanıcı tarafından yüklenmiş Firma Logosu (#elLogo) tüm modlarda korunur!
    var hasStandardTemplate = (typeof activeLayout !== 'undefined' && activeLayout !== '');
    var isKolajOrCanva = (typeof isCanvaMode !== 'undefined' && isCanvaMode) || !!document.getElementById('kolaj-wrapper');
    var vis = (hasStandardTemplate && !isKolajOrCanva) ? '' : 'hidden';
    if(typeof elBadge !== 'undefined' && elBadge) elBadge.style.visibility = vis;
    if(typeof elPrice !== 'undefined' && elPrice) elPrice.style.visibility = vis;
    if(typeof elDetails !== 'undefined' && elDetails) elDetails.style.visibility = vis;
    var _logoEl = document.getElementById('elLogo');
    if (_logoEl) {
        var _logoImg = _logoEl.querySelector('img');
        var _hasUserLogo = !!(_logoImg && _logoImg.getAttribute('src'));
        if (_hasUserLogo && _logoEl.style.display !== 'none' && _logoEl.dataset?.hiddenLayer !== 'true') {
            _logoEl.style.visibility = 'visible';
        } else if (!_hasUserLogo) {
            _logoEl.style.visibility = vis;
        }
    }
    var _iL = document.getElementById('infoLineText');
    if(_iL) _iL.style.visibility = vis;

    // Format değiştiğinde ölçek çözünürlüklerini dinamik güncelle
    updateExportScaleDisplay();

    // Yükleme ekranını kapat (çoklu format modunda loader açık tutulur)
    if (!window._isMultiFormatExporting && !window._suppressFormatLoading) {
        setTimeout(() => {
            hideAppLoading(80);
        }, 200);
    }
}

function updateExportScaleDisplay() {
    const scaleSelect = document.getElementById('exportScale');
    if (!scaleSelect) return;

    const formatSelect = document.getElementById('exportFormat') || document.getElementById('previewFormat');
    const formatName = formatSelect ? formatSelect.value : '16:9 Full HD';
    const format = (typeof EXPORT_FORMATS !== 'undefined' && EXPORT_FORMATS[formatName]) 
        ? EXPORT_FORMATS[formatName] 
        : { w: 1920, h: 1080 };

    const baseW = format.w || 1920;
    const baseH = format.h || 1080;

    const scaleConfig = [
        { val: '0.5', scale: 0.5, label: '0.5x' },
        { val: '0.75', scale: 0.75, label: '0.75x' },
        { val: '1', scale: 1.0, label: '1x' },
        { val: '1.5', scale: 1.5, label: '1.5x' },
        { val: '2', scale: 2.0, label: '2x' }
    ];

    const currentVal = scaleSelect.value || '1';
    const isProUser = (typeof APP_MODE !== 'undefined' && APP_MODE === 'pro');

    scaleSelect.innerHTML = '';
    scaleConfig.forEach(item => {
        const targetW = Math.round(baseW * item.scale);
        const targetH = Math.round(baseH * item.scale);
        const opt = document.createElement('option');
        opt.value = item.val;
        
        const isLocked = (!isProUser && item.scale > 1.0);
        opt.textContent = `${item.label} — ${targetW} × ${targetH} px${isLocked ? ' 🔒 Pro' : ''}`;
        if (isLocked) {
            opt.disabled = true;
        }
        if (item.val === currentVal) {
            opt.selected = true;
        }
        scaleSelect.appendChild(opt);
    });

    if (!isProUser && parseFloat(scaleSelect.value) > 1.0) {
        scaleSelect.value = '1';
    }

    const existingBadge = document.getElementById('exportResolutionBadge');
    if (existingBadge) existingBadge.remove();
    syncSubExportDefaults();
}

function syncSubExportDefaults(force) {
    if (window._isSubExportRunning) return;
    const expFmt = document.getElementById('exportFormat');
    const expType = document.getElementById('exportFileType');
    const expScale = document.getElementById('exportScale');

    const origFmtSpec = (typeof EXPORT_FORMATS !== 'undefined') ? EXPORT_FORMATS['Orijinal Görsel Boyutu'] : null;
    if (origFmtSpec) {
        const origLabel = 'Orijinal Görsel Boyutu — ' + origFmtSpec.w + 'x' + origFmtSpec.h;
        ['batchExportFormat', 'carouselExportFormat'].forEach(id => {
            const sel = document.getElementById(id);
            if (!sel) return;
            const opt = Array.from(sel.options).find(o => o.value === 'Orijinal Görsel Boyutu');
            if (opt) opt.textContent = origLabel;
        });
    }

    if (expFmt && expFmt.value) {
        ['batchExportFormat', 'carouselExportFormat'].forEach(id => {
            const sel = document.getElementById(id);
            if (!sel) return;
            if (force || sel.dataset.manualOverride !== 'true') {
                if (Array.from(sel.options).some(o => o.value === expFmt.value)) {
                    sel.value = expFmt.value;
                }
            }
        });
    }

    if (expType && expType.value) {
        const safeType = (expType.value === 'mp4' || expType.value === 'video') ? 'jpg' : expType.value;
        ['batchExportFileType', 'carouselExportFileType'].forEach(id => {
            const sel = document.getElementById(id);
            if (!sel) return;
            if (force || sel.dataset.manualOverride !== 'true') {
                if (Array.from(sel.options).some(o => o.value === safeType)) {
                    sel.value = safeType;
                }
            }
        });
    }

    if (expScale && expScale.value) {
        ['batchExportScale', 'carouselExportScale'].forEach(id => {
            const sel = document.getElementById(id);
            if (!sel) return;
            if (force || sel.dataset.manualOverride !== 'true') {
                if (Array.from(sel.options).some(o => o.value === expScale.value)) {
                    sel.value = expScale.value;
                }
            }
        });
    }

    if (window.StagingExportTrays && typeof window.StagingExportTrays.syncFromGlobal === 'function') {
        window.StagingExportTrays.syncFromGlobal(force);
    }
}

window.syncSubExportDefaults = syncSubExportDefaults;
window.updateExportScaleDisplay = updateExportScaleDisplay;

function buildExportFormats(){
    const sel1=$('exportFormat'),sel2=$('previewFormat');
    if(!sel1||!sel2)return;
    sel1.innerHTML='';
    sel2.innerHTML='';
    const batchFmtSel = document.getElementById('batchExportFormat');
    const carouselFmtSel = document.getElementById('carouselExportFormat');
    if (batchFmtSel) batchFmtSel.innerHTML = '';
    if (carouselFmtSel) carouselFmtSel.innerHTML = '';

    Object.keys(EXPORT_FORMATS).forEach(name=>{
        const f=EXPORT_FORMATS[name];
        const cleanName = name.replace(/\s*\([^)]*\)/g, '').trim();
        const label = cleanName + ' — ' + f.w + 'x' + f.h;
        const opt1=document.createElement('option');
        opt1.value=name;
        opt1.textContent=label;
        sel1.appendChild(opt1);
        const opt2=document.createElement('option');
        opt2.value=name;
        opt2.textContent=label;
        sel2.appendChild(opt2);

        const subLabel = cleanName + ' — ' + f.w + 'x' + f.h;
        if (batchFmtSel) {
            const oB = document.createElement('option');
            oB.value = name;
            oB.textContent = subLabel;
            batchFmtSel.appendChild(oB);
        }
        if (carouselFmtSel) {
            const oC = document.createElement('option');
            oC.value = name;
            oC.textContent = subLabel;
            carouselFmtSel.appendChild(oC);
        }
    });
    updateExportScaleDisplay();
    syncSubExportDefaults(true);
}


function drawMasterPhotoManually(ctx, el, masterImg, outputScale, canvasRect, actualElement = null) {
    if(!actualElement) actualElement = el; // Fallback
    const rect = actualElement.getBoundingClientRect();
    const x = (rect.left - canvasRect.left) * outputScale;
    const y = (rect.top - canvasRect.top) * outputScale;
    const w = rect.width * outputScale;
    const h = rect.height * outputScale;

    // Parse border-radius
    const style = window.getComputedStyle(actualElement);
    let br = style.borderRadius;
    let radius = 0;
    if (br && br.indexOf('px') !== -1) {
        radius = parseFloat(br) * outputScale;
    }

    ctx.save();
    ctx.beginPath();
    if (radius > 0) {
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        ctx.lineTo(x + radius, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
    } else {
        ctx.rect(x, y, w, h);
    }
    ctx.closePath();
    ctx.clip();

    let drawW, drawH, drawX, drawY;

    if (el.classList.contains('photo-inner-zoom')) {
        // Handle photo-zoom.js math
        const parent = actualElement;
        const s = parseFloat(parent.dataset.zpScale) || 1;
        const pX = parseFloat(parent.dataset.zpX) || 0;
        const pY = parseFloat(parent.dataset.zpY) || 0;
        
        let sX = 50, sY = 50;
        const xCtrl = document.getElementById('photoXCtrl');
        const yCtrl = document.getElementById('photoYCtrl');
        if (xCtrl) sX = parseFloat(xCtrl.value) || 50;
        if (yCtrl) sY = parseFloat(yCtrl.value) || 50;

        const natW = (parent && parent.dataset.naturalW) ? parseFloat(parent.dataset.naturalW) : (window.uploadedImgW || masterImg.naturalWidth || masterImg.width || 1920);
        const natH = (parent && parent.dataset.naturalH) ? parseFloat(parent.dataset.naturalH) : (window.uploadedImgH || masterImg.naturalHeight || masterImg.height || 1080);

        const imgRatio = natW / natH;
        const boxRatio = w / h;
        
        let coverW, coverH;
        if (imgRatio > boxRatio) {
            coverH = h;
            coverW = natW * (h / natH);
        } else {
            coverW = w;
            coverH = natH * (w / natW);
        }

        const offsetX_percent = (w - coverW) * (sX / 100);
        const offsetY_percent = (h - coverH) * (sY / 100);
        
        const unscaledX = x + offsetX_percent + (pX * outputScale);
        const unscaledY = y + offsetY_percent + (pY * outputScale);

        const cx = x + w/2;
        const cy = y + h/2;

        drawW = coverW * s;
        drawH = coverH * s;
        drawX = cx + (unscaledX - cx) * s;
        drawY = cy + (unscaledY - cy) * s;

    } else {
        let bgSize = el.style.backgroundSize;
        let bgPos = el.style.backgroundPosition;
        
        if (bgSize && bgSize.indexOf('px') !== -1 && bgPos && bgPos.indexOf('px') !== -1 && bgSize.indexOf('cover') === -1) {
            // Pixel based positioning (user dragged or zoomed)
            const sizeParts = bgSize.split(' ');
            const posParts = bgPos.split(' ');
            
            const cssW = parseFloat(sizeParts[0]);
            const cssH = parseFloat(sizeParts[1] || sizeParts[0]);
            const cssX = parseFloat(posParts[0]);
            const cssY = parseFloat(posParts[1] || posParts[0]);
            
            drawW = cssW * outputScale;
            drawH = cssH * outputScale;
            drawX = x + (cssX * outputScale);
            drawY = y + (cssY * outputScale);
        } else {
            // Fallback to "cover" but respect background-position percentages
            let sX = 50, sY = 50;
            let bgPosStr = el.style.backgroundPosition || '';
            let m = bgPosStr.match(/([\d.]+)%\s+([\d.]+)%/);
            if (m) {
                sX = parseFloat(m[1]);
                sY = parseFloat(m[2]);
            }

            const natW = (el && el.dataset.naturalW) ? parseFloat(el.dataset.naturalW) : (window.uploadedImgW || masterImg.naturalWidth || masterImg.width || 1920);
            const natH = (el && el.dataset.naturalH) ? parseFloat(el.dataset.naturalH) : (window.uploadedImgH || masterImg.naturalHeight || masterImg.height || 1080);

            const imgRatio = natW / natH;
            const boxRatio = w / h;
            
            if (imgRatio > boxRatio) {
                drawH = h;
                drawW = natW * (h / natH);
                drawX = x + (w - drawW) * (sX / 100);
                drawY = y;
            } else {
                drawW = w;
                drawH = natH * (w / natW);
                drawX = x;
                drawY = y + (h - drawH) * (sY / 100);
            }
        }
    }
    
        ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    let imageToDraw = masterImg;
    let isWebGLProcessed = false;

    // WebGL Donanım Hızlandırmalı Lightroom Motoru (Tam Çözünürlüklü 4K/8K GPU Çıktısı)
    if (window.WebGLPhotoEngine && window.WebGLPhotoEngine.initialized && typeof window.getWebGLPhotoOptions === 'function' && masterImg.width > 0) {
        try {
            const photoOpts = window.getWebGLPhotoOptions();
            // Export dosyasında kırmızı kılavuz maskesini kapat
            photoOpts.showMaskOverlay = false;
            imageToDraw = window.WebGLPhotoEngine.getProcessedCanvas(masterImg, photoOpts);
            isWebGLProcessed = true;
        } catch(e) {
            console.error('WebGL export fotoğraf işleme hatası: ', e);
            imageToDraw = masterImg;
            isWebGLProcessed = false;
        }
    } else if (window.applyPixelAdjustmentsToImageData && masterImg.width > 0) {
        const tmpCanvas = document.createElement('canvas');
        tmpCanvas.width = masterImg.width;
        tmpCanvas.height = masterImg.height;
        const tCtx = tmpCanvas.getContext('2d', {willReadFrequently:true});
        tCtx.drawImage(masterImg, 0, 0);
        
        try {
            const imgData = tCtx.getImageData(0, 0, tmpCanvas.width, tmpCanvas.height);
            const newImgData = tCtx.createImageData(tmpCanvas.width, tmpCanvas.height);
            if (window.applyPixelAdjustmentsToImageData(imgData.data, newImgData.data, tmpCanvas.width, tmpCanvas.height)) {
                tCtx.putImageData(newImgData, 0, 0);
                imageToDraw = tmpCanvas;
            }
        } catch(e) {
            console.error('Error applying high-res pixel adjustments: ', e);
        }
    }

    if (!isWebGLProcessed) {
        let computedFilter = window.getComputedStyle(actualElement).filter;
        if (computedFilter && computedFilter !== 'none') {
            computedFilter = computedFilter.replace(/drop-shadow\([^)]+\)/g, '').trim();
            if (computedFilter.length > 0) {
                ctx.filter = computedFilter;
            } else {
                ctx.filter = 'none';
            }
        }
    } else {
        ctx.filter = 'none';
    }
    
    ctx.drawImage(imageToDraw, drawX, drawY, drawW, drawH);
    ctx.filter = 'none'; // reset
    ctx.restore();
}

// ==========================================
// FONT VE VARLIK DOĞRULAMA (FONT READY SYNC)
// ==========================================
async function ensureFontsLoaded() {
    try {
        if (document.fonts && typeof document.fonts.ready !== 'undefined') {
            await document.fonts.ready;
        }
        // Tuvaldeki tüm yazı tiplerinin belleğe ve DOM'a oturması için kısa bir layout döngüsü
        await new Promise(r => requestAnimationFrame(() => setTimeout(r, 60)));
    } catch (err) {
        console.warn('Font loading wait warning:', err);
    }
}

// ==========================================
// ŞABLON ÇERÇEVELERİ SVG MASKE VE DEGRADE DIŞA AKTARMA KÖPRÜSÜ
// ==========================================
async function prepareTemplateFramesForExport() {
    const frames = document.querySelectorAll('.tb-frame-item, .tb-image-frame');
    const cleanups = [];
    for (const frame of frames) {
        const img = frame.querySelector('.tb-frame-img');
        if (!img || !img.complete || !img.naturalWidth) continue;

        const shape = frame.dataset.shape || 'none';
        const blend = frame.dataset.blendMode || 'none';
        const hasShape = (shape && shape !== 'none');
        const hasBlend = (blend && blend !== 'none');
        const isPolygon = (frame.dataset.isPolygon === 'true');
        const pitch = parseFloat(frame.dataset.pitch) || 0;
        const yaw = parseFloat(frame.dataset.yaw) || 0;
        const depth = parseFloat(frame.dataset.depth) || 0;
        const elevation = parseFloat(frame.dataset.elevation) || 0;
        const is3D = (pitch !== 0 || yaw !== 0 || depth > 0 || elevation !== 0);
        const hasPhotoFilters = !!(frame.dataset.photoFilters && frame.dataset.photoFilters.trim());
        const hasImgFlip = (frame.dataset.imgFlipX === 'true');

        if (!hasShape && !hasBlend && !isPolygon && !is3D && !hasPhotoFilters && !hasImgFlip) continue;

        const frameW = frame.offsetWidth || 300;
        const frameH = frame.offsetHeight || 300;
        const supersample = 2;

        const exportCanvas = document.createElement('canvas');
        exportCanvas.className = 'tb-frame-export-canvas';
        exportCanvas.width = Math.round(frameW * supersample);
        exportCanvas.height = Math.round(frameH * supersample);
        exportCanvas.style.position = 'absolute';
        exportCanvas.style.left = '0';
        exportCanvas.style.top = '0';
        exportCanvas.style.width = '100%';
        exportCanvas.style.height = '100%';
        exportCanvas.style.pointerEvents = 'none';
        exportCanvas.style.zIndex = '2';

        const cCtx = exportCanvas.getContext('2d');
        if (!cCtx) continue;

        const zoom = parseFloat(frame.dataset.imgZoom) || 1.0;
        const panX = (parseFloat(frame.dataset.imgPanX) || 0) * supersample;
        const panY = (parseFloat(frame.dataset.imgPanY) || 0) * supersample;

        const natW = img.naturalWidth || frameW;
        const natH = img.naturalHeight || frameH;
        const coverScale = Math.max((frameW * supersample) / natW, (frameH * supersample) / natH) * zoom;
        const drawW = natW * coverScale;
        const drawH = natH * coverScale;
        const drawX = ((frameW * supersample) - drawW) / 2 + panX;
        const drawY = ((frameH * supersample) - drawH) / 2 + panY;

        let drawSource = img;
        if (hasPhotoFilters && window.FramePhotoFilters && typeof window.renderPhotoWithAdjustments === 'function') {
            try {
                const frameFilters = window.FramePhotoFilters.getFrameFilters(frame);
                const processed = window.renderPhotoWithAdjustments(img, { filters: frameFilters });
                if (processed) drawSource = processed;
            } catch (fltErr) {
                console.warn('[Export] Çerçeve fotoğraf filtresi uygulanamadı:', fltErr);
            }
        }

        if (hasImgFlip) {
            cCtx.save();
            cCtx.translate(drawX + drawW / 2, drawY + drawH / 2);
            cCtx.scale(-1, 1);
            cCtx.drawImage(drawSource, -drawW / 2, -drawH / 2, drawW, drawH);
            cCtx.restore();
        } else {
            cCtx.drawImage(drawSource, drawX, drawY, drawW, drawH);
        }

        // Köşe yuvarlama / tam daire kırpması ve kenarlık (özellikle 3D eğimli çerçeve dokusu için)
        const isCircleFrame = (frame.dataset.isCircle === 'true');
        const frameRadius = (parseFloat(frame.dataset.radius) || 0) * supersample;
        const frameBorderW = (parseFloat(frame.dataset.borderWidth) || 0) * supersample;
        const frameBorderCol = frame.dataset.borderColor || '#ffffff';
        if (!isPolygon && !hasShape && (isCircleFrame || frameRadius > 0 || frameBorderW > 0)) {
            const w = exportCanvas.width;
            const h = exportCanvas.height;
            cCtx.save();
            cCtx.globalCompositeOperation = 'destination-in';
            cCtx.beginPath();
            if (isCircleFrame) {
                cCtx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
            } else {
                const r = Math.min(frameRadius, w / 2, h / 2);
                cCtx.moveTo(r, 0);
                cCtx.lineTo(w - r, 0);
                cCtx.quadraticCurveTo(w, 0, w, r);
                cCtx.lineTo(w, h - r);
                cCtx.quadraticCurveTo(w, h, w - r, h);
                cCtx.lineTo(r, h);
                cCtx.quadraticCurveTo(0, h, 0, h - r);
                cCtx.lineTo(0, r);
                cCtx.quadraticCurveTo(0, 0, r, 0);
            }
            cCtx.closePath();
            cCtx.fillStyle = '#000000';
            cCtx.fill();
            cCtx.restore();

            if (is3D && frameBorderW > 0 && !hasBlend) {
                cCtx.save();
                cCtx.beginPath();
                if (isCircleFrame) {
                    cCtx.arc(w / 2, h / 2, Math.min(w, h) / 2 - frameBorderW / 2, 0, Math.PI * 2);
                } else {
                    const r = Math.max(0, Math.min(frameRadius, w / 2, h / 2) - frameBorderW / 2);
                    const ins = frameBorderW / 2;
                    cCtx.moveTo(ins + r, ins);
                    cCtx.lineTo(w - ins - r, ins);
                    cCtx.quadraticCurveTo(w - ins, ins, w - ins, ins + r);
                    cCtx.lineTo(w - ins, h - ins - r);
                    cCtx.quadraticCurveTo(w - ins, h - ins, w - ins - r, h - ins);
                    cCtx.lineTo(ins + r, h - ins);
                    cCtx.quadraticCurveTo(ins, h - ins, ins, h - ins - r);
                    cCtx.lineTo(ins, ins + r);
                    cCtx.quadraticCurveTo(ins, ins, ins + r, ins);
                }
                cCtx.closePath();
                cCtx.lineWidth = frameBorderW;
                cCtx.strokeStyle = frameBorderCol;
                cCtx.stroke();
                cCtx.restore();
            }
        }

        // Serbest Çokgen Kırpması
        if (isPolygon && frame.dataset.polygonPoints) {
            try {
                const pts = JSON.parse(frame.dataset.polygonPoints);
                cCtx.save();
                cCtx.globalCompositeOperation = 'destination-in';
                cCtx.beginPath();
                pts.forEach((pt, idx) => {
                    const px = (parseFloat(pt.x) / 100) * exportCanvas.width;
                    const py = (parseFloat(pt.y) / 100) * exportCanvas.height;
                    if (idx === 0) cCtx.moveTo(px, py);
                    else cCtx.lineTo(px, py);
                });
                cCtx.closePath();
                cCtx.fillStyle = '#000000';
                cCtx.fill();
                cCtx.restore();
            } catch(e) {}
        }

        if (hasShape) {
            const clip = frame.querySelector('.tb-frame-clip') || frame;
            const comp = window.getComputedStyle(clip);
            const maskVal = comp.webkitMaskImage || comp.maskImage || '';
            const urlMatch = maskVal.match(/url\(["']?(data:image\/svg\+xml[^"']+)["']?\)/i);
            if (urlMatch && urlMatch[1]) {
                try {
                    const maskImg = new Image();
                    await new Promise((resolve) => {
                        maskImg.onload = resolve;
                        maskImg.onerror = resolve;
                        maskImg.src = urlMatch[1];
                    });
                    if (maskImg.complete && maskImg.naturalWidth > 0) {
                        cCtx.globalCompositeOperation = 'destination-in';
                        cCtx.drawImage(maskImg, 0, 0, exportCanvas.width, exportCanvas.height);
                        cCtx.globalCompositeOperation = 'source-over';
                    }
                } catch(e) {}
            }
        }

        if (hasBlend) {
            cCtx.globalCompositeOperation = 'destination-in';
            const blendPct = Math.max(10, Math.min(95, parseFloat(frame.dataset.blendAmount) || 55)) / 100;
            const solidStop = Math.max(0.0, Math.min(0.85, 1.0 - blendPct));
            let grad = null;
            if (blend === 'bottom' || blend === 'fade-bottom') {
                grad = cCtx.createLinearGradient(0, 0, 0, exportCanvas.height);
                grad.addColorStop(0, 'rgba(0,0,0,1)');
                grad.addColorStop(solidStop, 'rgba(0,0,0,0.92)');
                grad.addColorStop(1, 'rgba(0,0,0,0)');
            } else if (blend === 'top' || blend === 'fade-top') {
                grad = cCtx.createLinearGradient(0, exportCanvas.height, 0, 0);
                grad.addColorStop(0, 'rgba(0,0,0,1)');
                grad.addColorStop(solidStop, 'rgba(0,0,0,0.92)');
                grad.addColorStop(1, 'rgba(0,0,0,0)');
            } else if (blend === 'right' || blend === 'fade-right') {
                grad = cCtx.createLinearGradient(0, 0, exportCanvas.width, 0);
                grad.addColorStop(0, 'rgba(0,0,0,1)');
                grad.addColorStop(solidStop, 'rgba(0,0,0,0.92)');
                grad.addColorStop(1, 'rgba(0,0,0,0)');
            } else if (blend === 'left' || blend === 'fade-left') {
                grad = cCtx.createLinearGradient(exportCanvas.width, 0, 0, 0);
                grad.addColorStop(0, 'rgba(0,0,0,1)');
                grad.addColorStop(solidStop, 'rgba(0,0,0,0.92)');
                grad.addColorStop(1, 'rgba(0,0,0,0)');
            } else if (blend === 'radial' || blend === 'fade-radial') {
                const w = exportCanvas.width;
                const h = exportCanvas.height;
                const maxDim = Math.max(w, h) || 1;
                const rx = w / 2;
                const ry = h / 2;
                cCtx.save();
                cCtx.translate(rx, ry);
                cCtx.scale(w / maxDim, h / maxDim);
                const rGrad = cCtx.createRadialGradient(0, 0, (maxDim / 2) * solidStop, 0, 0, maxDim / 2);
                rGrad.addColorStop(0, 'rgba(0,0,0,1)');
                rGrad.addColorStop(1, 'rgba(0,0,0,0)');
                cCtx.fillStyle = rGrad;
                cCtx.fillRect(-maxDim, -maxDim, maxDim * 2, maxDim * 2);
                cCtx.restore();
                grad = null;
            }
            if (grad) {
                cCtx.fillStyle = grad;
                cCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
            }
            cCtx.globalCompositeOperation = 'source-over';
        }

        const clip = frame.querySelector('.tb-frame-clip') || frame;
        const inner = clip.querySelector('.tb-frame-inner') || clip;
        inner.appendChild(exportCanvas);
        const renderCanvasEl = frame.querySelector('.tb-frame-render-canvas');
        const prevRenderDisplay = renderCanvasEl ? renderCanvasEl.style.display : '';
        if (renderCanvasEl) renderCanvasEl.style.display = 'none';
        const prevDisplay = img.style.display;
        img.style.display = 'none';

        cleanups.push(() => {
            exportCanvas.remove();
            img.style.display = prevDisplay;
            if (renderCanvasEl) renderCanvasEl.style.display = prevRenderDisplay;
        });

        // 3D Çerçeve Export Fırınlama (Three.js WebGL Offscreen)
        if (is3D && window.Template3DFrame && typeof window.Template3DFrame.render3DPlaneToCanvas === 'function') {
            try {
                const canvas3D = await window.Template3DFrame.render3DPlaneToCanvas(frame, supersample);
                if (canvas3D) {
                    canvas3D.className = 'tb-frame-export-3d-canvas';
                    canvas3D.style.position = 'absolute';
                    canvas3D.style.left = '50%';
                    canvas3D.style.top = '50%';
                    canvas3D.style.transform = 'translate(-50%, -50%)';
                    canvas3D.style.width = '150%';
                    canvas3D.style.height = '150%';
                    canvas3D.style.pointerEvents = 'none';
                    canvas3D.style.zIndex = '5';
                    const origTransform = frame.style.transform;
                    const origBoxShadow = frame.style.boxShadow;
                    const origBorder = frame.style.border;
                    const origOutline = frame.style.outline;
                    const extEl = frame.querySelector('.tb-frame-extrusion');
                    const contourEl = frame.querySelector('.tb-shape-contour-svg');
                    const prevExtDisp = extEl ? extEl.style.display : '';
                    const prevContourDisp = contourEl ? contourEl.style.display : '';
                    const prevClipVis = clip ? clip.style.visibility : '';
                    if (extEl) extEl.style.display = 'none';
                    if (contourEl) contourEl.style.display = 'none';
                    if (clip) clip.style.visibility = 'hidden';
                    frame.style.transform = 'none';
                    frame.style.boxShadow = 'none';
                    frame.style.border = 'none';
                    frame.style.outline = 'none';
                    frame.appendChild(canvas3D);
                    exportCanvas.style.display = 'none';

                    cleanups.push(() => {
                        canvas3D.remove();
                        frame.style.transform = origTransform;
                        frame.style.boxShadow = origBoxShadow;
                        frame.style.border = origBorder;
                        frame.style.outline = origOutline;
                        if (clip) clip.style.visibility = prevClipVis;
                        if (extEl) extEl.style.display = prevExtDisp;
                        if (contourEl) contourEl.style.display = prevContourDisp;
                        exportCanvas.style.display = '';
                    });
                }
            } catch(e) {}
        }
    }

    // Kolaj poligon kırpımlı fotoğraf pencereleri (örn. _kolaj5 çapraz kesim) — html2canvas clip-path desteğini 2D Canvas ile fırınla
    if (!window.isExportingTransparent) {
        const kolajSlots = document.querySelectorAll('#kolaj-wrapper .kolaj-foto');
        for (const slot of kolajSlots) {
            const inner = slot.querySelector('.kolaj-inner-zoom');
            const src = (slot.dataset && slot.dataset.kolajSrc) || '';
            if (!inner || !src) continue;

            let clipStr = (slot.style && (slot.style.clipPath || slot.style.webkitClipPath)) || '';
            if ((!clipStr || clipStr === 'none') && typeof window.getComputedStyle === 'function') {
                try {
                    const cs = window.getComputedStyle(slot);
                    clipStr = (cs && (cs.clipPath || cs.webkitClipPath)) || '';
                } catch (e) {}
            }
            if (!clipStr || !clipStr.toLowerCase().includes('polygon(')) continue;

            const polyMatch = clipStr.match(/polygon\(\s*([^)]+)\)/i);
            if (!polyMatch) continue;
            const boxW = slot.offsetWidth || 400;
            const boxH = slot.offsetHeight || 300;
            const pts = polyMatch[1].split(',').map(pair => {
                const tokens = pair.trim().split(/\s+/);
                if (tokens.length < 2) return null;
                const toPx = (tok, dim) => {
                    if (tok.endsWith('%')) return (parseFloat(tok) / 100) * dim;
                    if (tok.endsWith('px')) return parseFloat(tok);
                    const n = parseFloat(tok);
                    return isFinite(n) ? n : 0;
                };
                return { x: toPx(tokens[0], boxW), y: toPx(tokens[1], boxH) };
            }).filter(Boolean);
            if (pts.length < 3) continue;

            const slotImg = new Image();
            if (/^https?:\/\//i.test(src) && !src.startsWith(window.location.origin)) {
                slotImg.crossOrigin = 'anonymous';
            }
            await new Promise((resolve) => {
                slotImg.onload = resolve;
                slotImg.onerror = resolve;
                slotImg.src = src;
            });
            if (!slotImg.complete || !slotImg.naturalWidth) continue;

            const supersample = 2;
            const exportCvs = document.createElement('canvas');
            exportCvs.className = 'kolaj-export-polygon-canvas';
            exportCvs.width = Math.max(1, Math.round(boxW * supersample));
            exportCvs.height = Math.max(1, Math.round(boxH * supersample));
            exportCvs.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:1;';
            const sCtx = exportCvs.getContext('2d');
            if (!sCtx) continue;

            sCtx.save();
            sCtx.beginPath();
            pts.forEach((pt, idx) => {
                const px = pt.x * supersample;
                const py = pt.y * supersample;
                if (idx === 0) sCtx.moveTo(px, py);
                else sCtx.lineTo(px, py);
            });
            sCtx.closePath();
            sCtx.clip();

            const fotoW = parseFloat(slot.dataset.kzFotoW) || slotImg.naturalWidth;
            const fotoH = parseFloat(slot.dataset.kzFotoH) || slotImg.naturalHeight;
            const kzScale = parseFloat(slot.dataset.kzScale) || Math.max(boxW / fotoW, boxH / fotoH);
            const rawKzX = parseFloat(slot.dataset.kzX);
            const rawKzY = parseFloat(slot.dataset.kzY);
            const kzX = isFinite(rawKzX) ? rawKzX : (boxW - fotoW * kzScale) / 2;
            const kzY = isFinite(rawKzY) ? rawKzY : (boxH - fotoH * kzScale) / 2;

            sCtx.drawImage(
                slotImg,
                kzX * supersample,
                kzY * supersample,
                fotoW * kzScale * supersample,
                fotoH * kzScale * supersample
            );

            try {
                const compSlot = window.getComputedStyle(slot);
                const bStyle = compSlot.borderTopStyle;
                const bWidth = parseFloat(compSlot.borderTopWidth) || 0;
                const bColor = compSlot.borderTopColor || '#ffffff';
                if (bStyle && bStyle !== 'none' && bWidth > 0) {
                    sCtx.strokeStyle = bColor;
                    sCtx.lineWidth = bWidth * supersample * 2;
                    if (bStyle === 'dashed') sCtx.setLineDash([6 * supersample, 4 * supersample]);
                    else if (bStyle === 'dotted') sCtx.setLineDash([2 * supersample, 3 * supersample]);
                    sCtx.strokeRect(0, 0, exportCvs.width, exportCvs.height);
                }
            } catch (bErr) {}
            sCtx.restore();

            const prevInnerDisp = inner.style.display;
            const prevClip = slot.style.clipPath;
            const prevWebkitClip = slot.style.webkitClipPath;
            const prevBorder = slot.style.border;
            inner.style.display = 'none';
            slot.style.clipPath = 'none';
            slot.style.webkitClipPath = 'none';
            slot.style.border = 'none';
            slot.appendChild(exportCvs);

            cleanups.push(() => {
                exportCvs.remove();
                inner.style.display = prevInnerDisp;
                slot.style.clipPath = prevClip;
                slot.style.webkitClipPath = prevWebkitClip;
                slot.style.border = prevBorder;
            });
        }
    }

    return () => cleanups.forEach(fn => fn());
}

async function saveImage(customBaseName, options = {}){
    if (window.isExportingNow) {
        console.warn('Dışa aktarma işlemi zaten devam ediyor...');
        if (typeof window.showAppToast === 'function') {
            window.showAppToast('Dışa aktarma hazırlanıyor, lütfen bekleyin...', 'info');
        }
        return;
    }
    window.isExportingNow = true;

    const rawFileType = options.fileType || (document.getElementById('exportFileType') ? document.getElementById('exportFileType').value : 'jpg');
    if (rawFileType === 'mp4' || rawFileType === 'video') {
        window.isExportingNow = false;
        if (typeof window.exportAnimatedVideo === 'function') return window.exportAnimatedVideo(options);
        console.warn('Video export modülü henüz yüklenmedi.');
        return;
    }
    const isTransparent = (rawFileType === 'png_transparent');
    if (isTransparent) {
        window.isExportingTransparent = true;
    }
    if (!options.silentLoading) {
        showExportLoading('Tasarım İndiriliyor...', 'Tasarımınız yüksek çözünürlüklü olarak indirmeye hazırlanıyor...');
    }
    
    // 1. Yazı tiplerinin (Google Fonts) belleğe tam oturmasını ve render edilmesini bekle
    await ensureFontsLoaded();
    // Pro / Demo Yetki ve Kilit Kontrolü
    if (typeof window.validateExportAllowed === 'function') {
        const check = window.validateExportAllowed();
        if (!check.allowed) {
            window.isExportingNow = false;
            window.isExportingTransparent = false;
            hideExportLoading();
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    icon: 'warning',
                    title: check.title || '🔒 Pro Özellik Kullanımı',
                    html: `<div style="font-size:14px; line-height:1.6; color:#cbd5e1; text-align:left; margin-top:8px;">${check.message}</div>`,
                    background: '#1e293b',
                    color: '#fff',
                    confirmButtonText: 'Tamam, Anladım',
                    confirmButtonColor: '#6366f1'
                });
            } else if (typeof showProUpgradeToast === 'function') {
                showProUpgradeToast(check.message);
            } else {
                alert('🔒 ' + check.message);
            }
            return;
        }
    }

    let cleanupTemplateFrames = null;
    try {
        if (typeof prepareTemplateFramesForExport === 'function') {
            cleanupTemplateFrames = await prepareTemplateFramesForExport();
        }

        document.body.classList.add('is-exporting');
        
        // Şablon geçici gizlenmişse dışa aktarmada tam görünmesini sağla
        var _wasTplHidden = window.isTemplateHidden;
        if (_wasTplHidden && typeof window.toggleTemplateVisibility === 'function') {
            window.toggleTemplateVisibility(false);
        }

        if(typeof deselectAll === 'function') deselectAll();
        if(typeof _cerceveSecimKaldir === 'function') _cerceveSecimKaldir();
        if(typeof window._cerceveSecimKaldir === 'function') window._cerceveSecimKaldir();
        document.querySelectorAll('.el-selected').forEach(e=>e.classList.remove('el-selected'));
        document.querySelectorAll('.text-handle').forEach(h=>h.remove());
        document.querySelectorAll('.callout-controls, .callout-resizer, .callout-rotator, .callout-select-border, .callout-lock-btn, .cbtn-del, .callout-handle-width, .callout-handle-length, .sat-ribbon-close-btn, .draw-handle, .vertex-handle, .cerceve-handle, .kolaj-handle').forEach(c => c.style.display = 'none');
        const existingCtxMenu = document.getElementById('app-custom-context-menu');
        if (existingCtxMenu) existingCtxMenu.remove();
    
    // ZORUNLU PREPARE (SABLON VEYA LAYER ICIN)
    let needsPrep = false;
    document.querySelectorAll('.photo-panel, #photo-layer').forEach(p => {
        if (!p.querySelector('.photo-render-canvas') && p.style.backgroundImage && p.style.backgroundImage !== 'none') {
            if (typeof _preparePhoto === 'function') {
                _preparePhoto(p);
                needsPrep = true;
            }
        }
    });
        document.querySelectorAll('.photo-panel, #photo-layer').forEach(p => {
        if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(p);
    });

    if (needsPrep) {
        // _applyPhotoTransform async calistigi icin image yuklenmesini biraz bekliyoruz.
        await new Promise(r => setTimeout(r, 150));
    }

    const wz = (typeof drawCanvas !== 'undefined' && drawCanvas) ? drawCanvas.style.zIndex : '5';
    const wp = (typeof drawCanvas !== 'undefined' && drawCanvas) ? drawCanvas.style.pointerEvents : 'none';
    if (typeof drawCanvas !== 'undefined' && drawCanvas) {
        drawCanvas.style.zIndex='50';
        drawCanvas.style.pointerEvents='none';
    }
    
    const isForceOriginal = !!(options && options.forceOriginal);
    const formatName = isForceOriginal ? 'Orijinal Görsel Boyutu' : ((options && options.format && options.format !== 'inherit') ? options.format : (exportFormat ? exportFormat.value : '16:9 Full HD'));
    const isOriginal = isForceOriginal || (formatName === 'Orijinal Görsel Boyutu');
    const format = EXPORT_FORMATS[formatName] || {w:1920,h:1080};
    const fitMode = (options && options.fitMode) ? options.fitMode : (exportFitMode ? exportFitMode.value : 'cover');
    const bgColor = exportBgColor ? exportBgColor.value : '#ffffff';
    let outputScale = 1.5;
    const scaleVal1 = (options && options.scale !== undefined && options.scale !== null && options.scale !== 'inherit') ? String(options.scale) : (exportScale ? exportScale.value : '1.5');

    let safeMasterImage = (typeof uploadedImgUrl !== 'undefined' ? uploadedImgUrl : null) || (typeof masterImageBase64 !== 'undefined' ? masterImageBase64 : null);
    if (!safeMasterImage) {
        const pLayer = document.getElementById('photo-layer');
        if (pLayer && pLayer.style.backgroundImage && pLayer.style.backgroundImage !== 'none') {
            safeMasterImage = pLayer.style.backgroundImage.replace(/^url\(['"]?/, '').replace(/['"]?\)$/, '');
        } else {
            const innerZoom = document.querySelector('.photo-inner-zoom');
            if (innerZoom && innerZoom.style.backgroundImage && innerZoom.style.backgroundImage !== 'none') {
                safeMasterImage = innerZoom.style.backgroundImage.replace(/^url\(['"]?/, '').replace(/['"]?\)$/, '');
            }
        }
    }

    let masterImgObj = null;
    if (safeMasterImage) {
        masterImgObj = new Image();
        if (!safeMasterImage.startsWith('data:') && !safeMasterImage.startsWith('blob:')) { masterImgObj.crossOrigin = 'anonymous'; }
        await new Promise(r => { masterImgObj.onload = r; masterImgObj.onerror = r; masterImgObj.src = safeMasterImage; });
    }

    const currentW = parseInt(canvasEl.style.width) || 1920;
    const currentH = parseInt(canvasEl.style.height) || 1080;
    const canvasRatio = currentW / currentH;

    let targetW, targetH;

    if (isOriginal) {
        const natW = (typeof uploadedImgW !== 'undefined' && uploadedImgW > 0) ? uploadedImgW : (masterImgObj ? (masterImgObj.naturalWidth || masterImgObj.width) : currentW);
        const natH = (typeof uploadedImgH !== 'undefined' && uploadedImgH > 0) ? uploadedImgH : (masterImgObj ? (masterImgObj.naturalHeight || masterImgObj.height) : currentH);
        const natRatio = (natW && natH) ? (natW / natH) : canvasRatio;
        const explicitScale = (options && options.scale !== undefined && options.scale !== null && options.scale !== 'inherit') ? options.scale : null;

        if (natW && natH && Math.abs(canvasRatio - natRatio) < 0.05 && natW >= currentW && natH >= currentH) {
            if (explicitScale && explicitScale !== 'original' && !isNaN(parseFloat(explicitScale))) {
                const sMult = Math.max(0.25, parseFloat(explicitScale));
                targetW = Math.round(natW * sMult);
                targetH = Math.round(natH * sMult);
            } else {
                // Tuval ve fotoğraf aynı orandaysa tam fotoğraf çözünürlüğünde dışa aktar!
                targetW = Math.round(natW);
                targetH = Math.round(natH);
            }
            outputScale = targetW / currentW;
        } else {
            // Tuval en-boy oranını %100 koruyarak seçili ölçekte aktar
            const baseScale = (scaleVal1 === 'original') ? 1 : (parseFloat(scaleVal1) || 1.5);
            outputScale = explicitScale ? Math.max(0.25, baseScale) : Math.max(1, baseScale);
            targetW = Math.round(currentW * outputScale);
            targetH = Math.round(currentH * outputScale);
        }
    } else {
        if (scaleVal1 === 'original' && safeMasterImage) {
            outputScale = 1; 
        } else {
            outputScale = parseFloat(scaleVal1) || 1.5;
        }
        if (scaleVal1 === 'original' && masterImgObj && masterImgObj.width > 0) {
            outputScale = Math.min(masterImgObj.width / currentW, masterImgObj.height / currentH);
        }
        targetW = Math.round(format.w * outputScale);
        targetH = Math.round(format.h * outputScale);
    }
    
    const isMobile = (typeof window.isMobileDevice === 'function' && window.isMobileDevice()) ||
                     (typeof window !== 'undefined' && (window.innerWidth <= 768 || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)));

    if (isMobile) {
        const maxMobileScale = 2.0;
        if (outputScale > maxMobileScale) {
            outputScale = maxMobileScale;
            targetW = Math.round((isOriginal ? (currentW || 1920) : format.w) * outputScale);
            targetH = Math.round((isOriginal ? (currentH || 1080) : format.h) * outputScale);
        }
        // iOS Safari 16.7MP donanım bellek sınırı koruması (14 Megapiksel tavanı)
        const maxMobilePixels = 14000000;
        const totalPixels = targetW * targetH;
        if (totalPixels > maxMobilePixels) {
            const downFactor = Math.sqrt(maxMobilePixels / totalPixels);
            targetW = Math.round(targetW * downFactor);
            targetH = Math.round(targetH * downFactor);
            console.warn(`[Mobile Memory Guard] Çıktı boyutu mobil donanım sınırına (${targetW}x${targetH}) dengelendi.`);
        }
    }

    const targetWFinal = targetW;
    const targetHFinal = targetH;
    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = targetW;
    finalCanvas.height = targetH;
    const ctx = finalCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Sablonlu Mod kontrolu (Canva, Kolaj veya Klasik Şablonlar)
    const cvrBase = document.querySelector('.cvr-base');
    const hasKolaj = !!document.getElementById('kolaj-wrapper');
    const isTemplateMode = !!cvrBase || !!document.querySelector('.photo-panel') || hasKolaj;

    if (isTemplateMode) {
        // ==========================================
        // SABLONLU MOD
        // ==========================================
        
        // ==========================================
        // SABLONLU MOD - 3 KATMANLI (SANDWICH) RENDER
        // ==========================================
        
        canvasEl.style.transition='none';
        canvasEl.style.transform='none';
        
        const overlay = document.createElement('div');
        overlay.id = 'download-overlay-mask';
        overlay.style.position = 'fixed';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100vw';
        overlay.style.height = '100vh';
        overlay.style.backgroundColor = 'transparent';
        overlay.style.zIndex = '9999990';
        overlay.style.pointerEvents = 'none';
        document.body.appendChild(overlay);

        const oldPosition = canvasEl.style.position;
        const oldLeft = canvasEl.style.left;
        const oldTop = canvasEl.style.top;
        const oldMargin = canvasEl.style.margin;
        const oldZIndex = canvasEl.style.zIndex;

        canvasEl.style.position = 'fixed';
        canvasEl.style.left = '0px';
        canvasEl.style.top = '0px';
        canvasEl.style.margin = '0px';
        canvasEl.style.zIndex = '9999998';

        try {
            // 1. Çizimlerin kaymasını ve bulanık çıkmasını önlemek için PixiJS motorunu Yüksek Çözünürlüğe hazırla
            if (window.SaberEngine && typeof window.SaberEngine.getApp === 'function') {
                const saberApp = window.SaberEngine.getApp();
                if (saberApp && saberApp.view && saberApp.renderer && saberApp.stage) {
                    saberApp.renderer.resize(targetW, targetH);
                    saberApp.stage.scale.set(outputScale);
                    saberApp.renderer.render(saberApp.stage);
                    // html2canvas'ın doğru yakalaması için CSS boyutlarını ana ekranla aynı tutuyoruz (iç çözünürlük 4K kalıyor)
                    saberApp.view.style.width = currentW + 'px';
                    saberApp.view.style.height = currentH + 'px';
                }
            }

            // 2. --- SINGLE PASS RENDER V2 ---
            // ÇİFT FİLTRE (DOUBLE-FILTER) ÖNLEMİ:
            // Sadece export işlemi sırasında filtrenin fiziksel canvasa çizilmesi için bayrak:
            window.isExportingNow = true;
            window.exportingScale = outputScale;

            // Sistem '.photo-render-canvas' içine zaten donanım seviyesinde filtreleri bastığı için,
            // HTML2Canvas'ın '.photo-panel' üzerindeki CSS filtrelerini tekrar uygulamasını engelliyoruz.
            const filterPanels = document.querySelectorAll('.photo-panel, #photo-layer');
            const savedFilters = new Map();
            filterPanels.forEach(p => {
                savedFilters.set(p, p.style.filter);
                if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(p); // Filtreyi fiziksel canvasa bas (okuyabilmesi için ÖNCE çalışmalı)
                p.style.filter = 'none'; // HTML2Canvas çift göstermesin diye SONRA sıfırla
            });

            let reqScaleX = targetW / currentW;
            let reqScaleY = targetH / currentH;
            let supersamplingScale = Math.max(outputScale, (window.devicePixelRatio || 3), reqScaleX, reqScaleY);
            const MAX_DIM = 5000;
            if (currentW * supersamplingScale > MAX_DIM) supersamplingScale = MAX_DIM / currentW;
            if (currentH * supersamplingScale > MAX_DIM) supersamplingScale = MAX_DIM / currentH;
            if ((currentW * currentH * supersamplingScale * supersamplingScale) > 16000000) supersamplingScale = Math.sqrt(16000000 / (currentW * currentH));
            supersamplingScale = Math.floor(supersamplingScale * 10) / 10;
            const finalHtml2Canvas = await html2canvas(canvasEl, {
                width: currentW,
                height: currentH,
                x: 0,
                y: 0,
                scrollX: 0,
                scrollY: 0,
                scale: supersamplingScale,
                useCORS: true,
                allowTaint: false,
                imageTimeout: 0,
                
                logging: false,
                backgroundColor: (!isTransparent && bgColor && bgColor !== 'transparent') ? bgColor : null,
                ignoreElements: (el) => isExportIgnoredElement(el),
                onclone: (clonedDoc) => sanitizeExportClone(clonedDoc)
            });
            ctx.drawImage(finalHtml2Canvas, 0, 0, targetW, targetH);

            // Çizimleri ve dolguları export canvasına bas
            if (typeof window.redrawAllToContext === 'function') {
                const hasSaberActive = !!(window.SaberEngine && typeof window.SaberEngine.getApp === 'function');
                window.redrawAllToContext(ctx, outputScale, { skipNeonStrokes: hasSaberActive });
            }

            // 3D WebGL Katmanını ve PixiJS Saber katmanını gerçek z-index derinlik sırasına göre bas
            draw3DAndSaberToContext(ctx, targetW, targetH, outputScale, currentW, currentH);
            if (typeof drawTemplateOuterFrameToContext === 'function') {
                drawTemplateOuterFrameToContext(ctx, targetW, targetH, outputScale, currentW, currentH);
            }
            
            // Filtreleri eski haline döndür
            window.isExportingNow = false;
            window.exportingScale = null;
            filterPanels.forEach(p => {
                p.style.filter = savedFilters.get(p) || '';
                if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(p); // Tekrar preview çözünürlüğünde ve filtresiz fiziksel canvas olarak geri yükle
            });

        } catch (e) {
            console.error("Single Pass V2 Render Error:", e);
        }
        
        window.isExportingNow = false;

        canvasEl.style.position = oldPosition;
        canvasEl.style.left = oldLeft;
        canvasEl.style.top = oldTop;
        canvasEl.style.margin = oldMargin;
        canvasEl.style.zIndex = oldZIndex;
        if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
        if (typeof resizeCanvas === 'function') { resizeCanvas(); if (typeof window.healSvgElementIds === 'function') window.healSvgElementIds(); }

        // --- UI RESTORE ---
        document.querySelectorAll('.photo-panel, #photo-layer').forEach(p => { if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(p); });
        
    } else {
        // ==========================================
        // SABLONSUZ MOD
        // ==========================================
        
        // Fill the background color of the canvas first (so it's exported)
        let customBg = window.getComputedStyle(canvasEl).backgroundColor;
        if (!isTransparent && customBg && customBg !== 'rgba(0, 0, 0, 0)' && customBg !== 'transparent') {
            ctx.fillStyle = customBg;
            ctx.fillRect(0, 0, targetW, targetH);
        }
        
        // 1. Fallback fotograf ciz (şeffaf modda atla)
        if (!isTransparent && masterImgObj && masterImgObj.width > 0) {
            const panel = document.getElementById('photo-layer');
            if (panel) {
            const w = targetW;
            const h = targetH;
            
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, w, h);
            ctx.clip();
            const style = window.getComputedStyle(panel);
            let filter = style.filter;
            if (filter && filter !== 'none') {
                filter = filter.replace(/drop-shadow\([^)]+\)/g, '').trim();
                if (filter !== '') ctx.filter = filter;
            }
            
            const renderCanvas = panel.querySelector('.photo-render-canvas');
            const pl = document.getElementById('photo-layer');
            const plInner = pl ? (pl.querySelector('.photo-inner-zoom') || pl.querySelector('.photo-inner')) : null;
            if (renderCanvas && renderCanvas.width > 0 && pl && plInner && typeof window.drawPhotoToTargetCanvas === 'function') {
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = w;
                tempCanvas.height = h;
                const pScale = parseFloat(pl.dataset.zpScale || pl.dataset.scale || 1);
                const pPanX = parseFloat(pl.dataset.zpX || pl.dataset.panX || 0);
                const pPanY = parseFloat(pl.dataset.zpY || pl.dataset.panY || 0);
                const pSlX = parseFloat(pl.dataset.sliderX || 50);
                const pSlY = parseFloat(pl.dataset.sliderY || 50);
                const prevExpScale = window.exportingScale;
                window.exportingScale = outputScale;
                try {
                    window.drawPhotoToTargetCanvas(pl, plInner, tempCanvas, pScale, pPanX, pPanY, pSlX, pSlY);
                } finally {
                    window.exportingScale = prevExpScale;
                }
                ctx.drawImage(tempCanvas, 0, 0, w, h);
            } else if (renderCanvas && renderCanvas.width > 0) {
                ctx.drawImage(renderCanvas, 0, 0, w, h);
            } else {
                const natW = (panel && panel.dataset.naturalW) ? parseFloat(panel.dataset.naturalW) : (window.uploadedImgW || masterImgObj.naturalWidth || masterImgObj.width || 1920);
                const natH = (panel && panel.dataset.naturalH) ? parseFloat(panel.dataset.naturalH) : (window.uploadedImgH || masterImgObj.naturalHeight || masterImgObj.height || 1080);
                const fitMode = (options && options.fitMode) ? options.fitMode : (window.photoFitMode || 'cover');
                if (fitMode === 'stretch') {
                    ctx.drawImage(masterImgObj, 0, 0, w, h);
                } else if (fitMode === 'contain') {
                    const ratio = Math.min(w / natW, h / natH);
                    const dw = natW * ratio;
                    const dh = natH * ratio;
                    const dx = (w - dw) / 2;
                    const dy = (h - dh) / 2;
                    ctx.drawImage(masterImgObj, dx, dy, dw, dh);
                } else {
                    const imgRatio = natW / natH;
                    const panelRatio = w / h;
                    let dw = w;
                    let dh = h;
                    let dx = 0;
                    let dy = 0;
                    if (imgRatio > panelRatio) {
                        dw = h * imgRatio;
                        dx = (w - dw) / 2;
                    } else {
                        dh = w / imgRatio;
                        dy = (h - dh) / 2;
                    }
                    ctx.drawImage(masterImgObj, dx, dy, dw, dh);
                }
            }
            ctx.filter = 'none';
            ctx.restore();
        }
        } // Close the masterImgObj condition

        // Çizimleri ve dolguları export canvasına bas (html2canvas öncesi z-index uyumu)
        const hasFgMask = !!(window.ForegroundMask && typeof window.ForegroundMask.isActive === 'function' && window.ForegroundMask.isActive());
        let fgBgSnapshot = null;
        if (!isTransparent && hasFgMask) {
            try {
                fgBgSnapshot = document.createElement('canvas');
                fgBgSnapshot.width = targetW;
                fgBgSnapshot.height = targetH;
                fgBgSnapshot.getContext('2d').drawImage(ctx.canvas, 0, 0);
            } catch (fgSnapErr) {}
        }

        if (!hasFgMask && typeof window.redrawAllToContext === 'function') {
            const hasSaberActive = !!(window.SaberEngine && typeof window.SaberEngine.getApp === 'function');
            window.redrawAllToContext(ctx, outputScale, { skipNeonStrokes: hasSaberActive });
        }

        // 2. İçerik Katmanlarını (2D DOM, 3D WebGL ve PixiJS Saber) gerçek z-index derinlik sırasına göre bas
        const overlay = document.createElement('div');
        overlay.id = 'download-overlay-mask';
        overlay.style.position = 'fixed';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100vw';
        overlay.style.height = '100vh';
        overlay.style.backgroundColor = 'transparent';
        overlay.style.zIndex = '9999990';
        overlay.style.pointerEvents = 'none';
        document.body.appendChild(overlay);

        const oldPosition = canvasEl.style.position;
        const oldLeft = canvasEl.style.left;
        const oldTop = canvasEl.style.top;
        const oldMargin = canvasEl.style.margin;
        const oldZIndex = canvasEl.style.zIndex;
        const oldBg = canvasEl.style.backgroundColor;
        const oldTransform = canvasEl.style.transform;
        const oldTransition = canvasEl.style.transition;

        canvasEl.style.position = 'fixed';
        canvasEl.style.left = '0px';
        canvasEl.style.top = '0px';
        canvasEl.style.margin = '0px';
        canvasEl.style.zIndex = '9999998';
        canvasEl.style.setProperty('background-color', 'transparent', 'important');
        canvasEl.style.transform = 'none';
        canvasEl.style.transition = 'none';

        try {
            let reqScaleX = targetW / currentW;
            let reqScaleY = targetH / currentH;
            let supersamplingScale = Math.max(outputScale, (window.devicePixelRatio || 3), reqScaleX, reqScaleY);
            const MAX_DIM = 5000;
            if (currentW * supersamplingScale > MAX_DIM) supersamplingScale = MAX_DIM / currentW;
            if (currentH * supersamplingScale > MAX_DIM) supersamplingScale = MAX_DIM / currentH;
            if ((currentW * currentH * supersamplingScale * supersamplingScale) > 16000000) supersamplingScale = Math.sqrt(16000000 / (currentW * currentH));
            supersamplingScale = Math.floor(supersamplingScale * 10) / 10;

            await compositeContentLayersInZOrder({
                targetCtx: ctx,
                canvasEl,
                targetW,
                targetH,
                outputScale,
                currentW,
                currentH,
                supersamplingScale,
                isTransparent: !!isTransparent,
                bgColor: null,
                isTemplateMode: false,
                fgBgSnapshot
            });
        } catch (e) {
            console.error("Non-template Composite Render Error:", e);
        }

        canvasEl.style.position = oldPosition;
        canvasEl.style.left = oldLeft;
        canvasEl.style.top = oldTop;
        canvasEl.style.margin = oldMargin;
        canvasEl.style.zIndex = oldZIndex;
        if(oldBg) { canvasEl.style.setProperty('background-color', oldBg, 'important'); } else { canvasEl.style.removeProperty('background-color'); }
        canvasEl.style.transform = oldTransform;
        canvasEl.style.transition = oldTransition;
        if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
        if (typeof drawTemplateOuterFrameToContext === 'function') {
            drawTemplateOuterFrameToContext(ctx, targetW, targetH, outputScale, currentW, currentH);
        }
        resizeCanvas();

        // --- UI RESTORE ---
        document.querySelectorAll('.photo-panel, #photo-layer').forEach(p => { if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(p); });
    }

        if (typeof drawCanvas !== 'undefined' && drawCanvas) {
            drawCanvas.style.zIndex=wz;
            drawCanvas.style.pointerEvents=wp;
        }

        // DEMO FILIGRAN / WATERMARK
        if (typeof window.addWatermark === 'function') {
            await window.addWatermark(finalCanvas);
        }

        // DOM'un güncellenmesine ve UI'ın nefes almasına izin ver (Thread kilidini geçici olarak çöz)
        await new Promise(r => setTimeout(r, 100));

        const customJpgQ = (options && typeof options.jpgQuality === 'number' && !isNaN(options.jpgQuality))
            ? Math.min(1, Math.max(0.1, options.jpgQuality))
            : null;

        if (options && options.returnBlob) {
            const mime = (rawFileType === 'jpg') ? 'image/jpeg' : (rawFileType === 'webp' ? 'image/webp' : 'image/png');
            const q = (rawFileType === 'jpg' || rawFileType === 'webp') ? (customJpgQ !== null ? customJpgQ : 0.95) : undefined;
            let blob = await new Promise(resolve => {
                try {
                    finalCanvas.toBlob(b => resolve(b), mime, q);
                } catch(e) {
                    resolve(null);
                }
            });
            if (!blob) {
                try {
                    const dataUrl = finalCanvas.toDataURL(mime, q);
                    if (dataUrl && dataUrl.includes(',')) {
                        const bin = atob(dataUrl.split(',')[1]);
                        const u8 = new Uint8Array(bin.length);
                        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
                        blob = new Blob([u8], { type: mime });
                    }
                } catch(e) {
                    console.error("Canvas to blob conversion fallback failed:", e);
                }
            }
            if (!blob && (finalCanvas.width > 3840 || finalCanvas.height > 3840)) {
                try {
                    const ratio = Math.min(3840 / finalCanvas.width, 3840 / finalCanvas.height);
                    const safeCvs = document.createElement('canvas');
                    safeCvs.width = Math.max(1, Math.round(finalCanvas.width * ratio));
                    safeCvs.height = Math.max(1, Math.round(finalCanvas.height * ratio));
                    const sCtx = safeCvs.getContext('2d');
                    if (sCtx) {
                        sCtx.imageSmoothingEnabled = true;
                        sCtx.imageSmoothingQuality = 'high';
                        sCtx.drawImage(finalCanvas, 0, 0, safeCvs.width, safeCvs.height);
                        blob = await new Promise(res => safeCvs.toBlob(res, mime, q));
                        if (blob) return { blob, width: safeCvs.width, height: safeCvs.height, mime };
                    }
                } catch(safeErr) {
                    console.error("Safe downscale blob fallback failed:", safeErr);
                }
            }
            return { blob, width: targetW, height: targetH, mime };
        }

        // INDIRME
        const a = document.createElement('a');
        const fmtSafe = formatName.replace(/[^a-z0-9]/gi, '-').toLowerCase();
        const basePrefix = (customBaseName && typeof customBaseName === 'string') ? customBaseName : 'emlak-studiom';
        
        let downloadMime = 'image/png';
        let downloadQuality = undefined;

        if (rawFileType === 'jpg') {
            downloadMime = 'image/jpeg';
            downloadQuality = (customJpgQ !== null) ? customJpgQ : 0.98;
            a.download = basePrefix + '-' + fmtSafe + '-' + targetW + 'x' + targetH + '.jpg';
        } else if (rawFileType === 'webp') {
            downloadMime = 'image/webp';
            downloadQuality = (customJpgQ !== null) ? customJpgQ : 0.95;
            a.download = basePrefix + '-' + fmtSafe + '-' + targetW + 'x' + targetH + '.webp';
        } else if (rawFileType === 'png_transparent') {
            downloadMime = 'image/png';
            a.download = basePrefix + '-' + fmtSafe + '-' + targetW + 'x' + targetH + '-seffaf.png';
        } else {
            downloadMime = 'image/png';
            a.download = basePrefix + '-' + fmtSafe + '-' + targetW + 'x' + targetH + '.png';
        }

        if (typeof finalCanvas.toBlob === 'function') {
            const blob = await new Promise(resolve => finalCanvas.toBlob(resolve, downloadMime, downloadQuality));
            if (blob) {
                const blobUrl = URL.createObjectURL(blob);
                a.href = blobUrl;
                document.body.appendChild(a);
                a.click();
                setTimeout(() => {
                    URL.revokeObjectURL(blobUrl);
                    if (a.parentNode) a.parentNode.removeChild(a);
                }, 1200);
            }
        } else {
            a.href = finalCanvas.toDataURL(downloadMime, downloadQuality);
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }
    } catch(err) {
        console.error("SaveImage Error:", err);
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'error',
                title: 'Dışa Aktarma Hatası',
                text: 'İşlem sırasında bir hata oluştu: ' + (err.message || err),
                confirmButtonText: 'Tamam',
                confirmButtonColor: '#0284c7'
            });
        } else {
            alert("Dışa aktarma sırasında bir hata oluştu: " + (err.message || err));
        }
    } finally {
        if (typeof cleanupTemplateFrames === 'function') {
            try { cleanupTemplateFrames(); } catch(e){}
        }
        window.isExportingTransparent = false;
        if (typeof _wasTplHidden !== 'undefined' && _wasTplHidden && typeof window.toggleTemplateVisibility === 'function') {
            window.toggleTemplateVisibility(true);
        }
        if (typeof resizeCanvas === 'function') { resizeCanvas(); if (typeof window.healSvgElementIds === 'function') window.healSvgElementIds(); }
        window.isExportingNow = false;
        document.body.classList.remove('is-exporting');
        // Tuvalin yerine tam oturup ekranın boyanması için yükleme ekranını tuval hazır olunca kapatıyoruz
        if (!options.silentLoading) {
            setTimeout(() => {
                hideAppLoading(0, true);
            }, 350);
        }
    }
}

window.exportTransparentPNG = function(customBaseName) {
    return saveImage(customBaseName, { fileType: 'png_transparent' });
};

// ══════════════════════════════════════════════
// 📦 ÇOKLU FORMAT OTOMATİK DAĞITIM (1-Click Multi-Format Export)
// 1:1 Kare Post, 9:16 Hikaye/Reels ve 16:9 Web/Sahibinden formatlarını tek tıkla üretir ve ZIP olarak paketler.
// ══════════════════════════════════════════════
window.exportMultiFormat = async function(mode = 'zip') {
    // 1. Pro / Yetki kontrolü
    if (typeof window.validateExportAllowed === 'function') {
        const check = window.validateExportAllowed();
        if (!check.allowed) {
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    icon: 'warning',
                    title: check.title || '🔒 Pro Özellik',
                    text: check.message,
                    background: '#1e293b',
                    color: '#fff'
                });
            } else {
                alert(check.message);
            }
            return;
        }
    }

    window._isMultiFormatExporting = true;
    window._suppressFormatLoading = true;

    // 2. JSZip kütüphanesini hazırla (Önce yerel js/jszip.min.js, ardından CDN fallback)
    if (mode === 'zip' && typeof window.JSZip === 'undefined') {
        showExportLoading('Modül Yükleniyor...', 'Sıkıştırma motoru hazırlanıyor...');
        
        // Yerel dosyadan yüklemeyi dene
        await new Promise((resolve) => {
            const s = document.createElement('script');
            s.src = 'js/jszip.min.js';
            s.onload = resolve;
            s.onerror = () => {
                // CDN Fallback
                const cdnScript = document.createElement('script');
                cdnScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
                cdnScript.onload = resolve;
                cdnScript.onerror = resolve;
                document.head.appendChild(cdnScript);
            };
            document.head.appendChild(s);
        }).catch(e => console.warn('JSZip load error:', e));
    }

    // JSZip hala yüklenemediyse işlemi durdurmak yerine dosyaları tek tek indirme moduna otomatik geç
    let zip = null;
    if (mode === 'zip') {
        if (typeof window.JSZip !== 'undefined') {
            zip = new window.JSZip();
        } else {
            console.warn('[MultiFormat] JSZip yüklenemedi, tek tek doğrudan indirme moduna geçiliyor.');
            mode = 'files';
        }
    }

    // 3. Kullanıcının mevcut formatını kaydet
    const originalExportFormat = (document.getElementById('exportFormat') ? document.getElementById('exportFormat').value : '16:9 Full HD (YouTube/Banner)');
    const originalPreviewFormat = (document.getElementById('previewFormat') ? document.getElementById('previewFormat').value : originalExportFormat);

    const formats = [
        { key: '1:1 Instagram Post (Kare)', fileName: '01_Instagram_Kare_Post_1x1', title: '1:1 Kare Post' },
        { key: '4:5 Instagram Portrait', fileName: '02_Instagram_Dikey_4x5', title: '4:5 Dikey Post' },
        { key: '9:16 Instagram/TikTok Story', fileName: '03_Hikaye_Reels_9x16', title: '9:16 Hikaye ve Reels' },
        { key: '16:9 Full HD (YouTube/Banner)', fileName: '04_Sahibinden_Web_16x9', title: '16:9 Sahibinden ve Web' }
    ];

    const rawFileType = document.getElementById('exportFileType') ? document.getElementById('exportFileType').value : 'jpg';
    const ext = (rawFileType === 'png' || rawFileType === 'png_transparent') ? 'png' : (rawFileType === 'webp' ? 'webp' : 'jpg');

    showExportLoading('Çoklu Format Dağıtımı...', 'Tasarımınız 1:1, 4:5, 9:16 ve 16:9 boyutlarına otomatik uyarlanıyor...');

    const generatedFiles = [];
    const multiFormatSnapshot = (window.FormatLayoutAdapter && typeof window.FormatLayoutAdapter.captureWorkspaceLayout === 'function')
        ? window.FormatLayoutAdapter.captureWorkspaceLayout()
        : null;

    try {
        for (let i = 0; i < formats.length; i++) {
            const fmt = formats[i];
            
            // Olası kilit durumlarını sıfırla
            window.isExportingNow = false;

            // Her format dönüşümünü kümülatif kayma olmadan temiz başlangıç düzeninden hesapla
            if (multiFormatSnapshot && i > 0 && window.FormatLayoutAdapter && typeof window.FormatLayoutAdapter.restoreWorkspaceLayout === 'function') {
                window.FormatLayoutAdapter.restoreWorkspaceLayout(multiFormatSnapshot);
            }

            const hasCustomFraming = !!(window._formatFramingState && window._formatFramingState[fmt.key] && window._formatFramingState[fmt.key].userAdjusted);

            showExportLoading(
                `Format ${i + 1} / ${formats.length} Hazırlanıyor...`,
                hasCustomFraming
                    ? `${fmt.title} özel kadrajınızla işleniyor...`
                    : `${fmt.title} uyarlanıyor ve yüksek kalitede işleniyor...`
            );

            // Formatı uygula
            if (document.getElementById('exportFormat')) document.getElementById('exportFormat').value = fmt.key;
            if (document.getElementById('previewFormat')) document.getElementById('previewFormat').value = fmt.key;

            if (typeof switchPreviewFormat === 'function') {
                switchPreviewFormat();
            }

            if (hasCustomFraming && typeof window.restorePhotoFramingForFormat === 'function') {
                window.restorePhotoFramingForFormat(fmt.key);
            }

            // Canvas & DOM yerleşiminin tam oturması için yeterli süre tanı
            await new Promise(r => setTimeout(r, 300));

            // saveImage ile render al
            const res = await saveImage(fmt.fileName, {
                format: fmt.key,
                returnBlob: true,
                skipDownload: true,
                silentLoading: true,
                fileType: (rawFileType === 'png_transparent' ? 'png_transparent' : ext)
            });

            if (res && res.blob) {
                const targetFileName = `${fmt.fileName}.${ext}`;
                generatedFiles.push({
                    name: targetFileName,
                    blob: res.blob,
                    title: fmt.title
                });

                if (zip) {
                    zip.file(targetFileName, res.blob);
                }
            } else {
                console.warn(`[MultiFormat] ${fmt.title} formatı için görsel verisi üretilemedi.`);
            }

            // Arayüzün nefes alması için kısa bekleme
            await new Promise(r => setTimeout(r, 150));
        }

        if (generatedFiles.length === 0) {
            throw new Error('Formatlar işlenirken görsel verisi alınamadı. Lütfen tuvalde geçerli bir görsel veya çizim olduğundan emin olun.');
        }

        // ZIP arşivi oluştur ve indir
        if (mode === 'zip' && zip) {
            showExportLoading('Arşiv Paketleniyor...', `${generatedFiles.length} format tek bir ZIP paketine sıkıştırılıyor...`);
            
            const zipBlob = await zip.generateAsync({
                type: 'blob',
                compression: 'DEFLATE',
                compressionOptions: { level: 6 }
            });

            const now = new Date();
            const dateStr = now.toISOString().slice(0, 10);
            const timeStr = [
                String(now.getHours()).padStart(2, '0'),
                String(now.getMinutes()).padStart(2, '0'),
                String(now.getSeconds()).padStart(2, '0')
            ].join('');
            const rawTplId = (window.activeCanvaId || window._kolajAktif || window.activeLayout || 'tasarim').toString();
            const tplSlug = rawTplId.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'tasarim';
            const zipFileName = `Emlak_Studyom_${tplSlug}_${dateStr}_${timeStr}.zip`;
            const zipUrl = URL.createObjectURL(zipBlob);

            // Otomatik indirmeyi tetikle
            const a = document.createElement('a');
            a.style.display = 'none';
            a.download = zipFileName;
            a.href = zipUrl;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { if (a.parentNode) a.parentNode.removeChild(a); }, 2000);
            
            // Tarayıcının dosyayı rahatça indirmesi için URL hemen silinmez (120 saniye saklanır)
            setTimeout(() => {
                try { URL.revokeObjectURL(zipUrl); } catch(e){}
            }, 120000);
        } else {
            // ZIP oluşturulamadıysa dosyaları sırayla doğrudan indir
            showExportLoading('Dosyalar İndiriliyor...', 'Formatlar sırayla kaydediliyor...');
            for (let f of generatedFiles) {
                const a = document.createElement('a');
                a.download = f.name;
                const fileUrl = URL.createObjectURL(f.blob);
                a.href = fileUrl;
                document.body.appendChild(a);
                a.click();
                setTimeout(() => {
                    try { URL.revokeObjectURL(fileUrl); } catch(e){}
                    if (a.parentNode) a.parentNode.removeChild(a);
                }, 60000);
                await new Promise(r => setTimeout(r, 400));
            }

            if (typeof window.showAppToast === 'function') {
                window.showAppToast(`${generatedFiles.length} format başarıyla indirildi.`, 'success', 3000);
            }
        }
    } catch (err) {
        console.error('Multi-Format Export Error:', err);
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'error',
                title: 'Dışa Aktarma Hatası',
                text: 'Çoklu format dışa aktarımında bir hata oluştu: ' + (err.message || err),
                background: '#1e293b',
                color: '#fff',
                confirmButtonText: 'Tamam'
            });
        } else {
            alert('Çoklu format dışa aktarımında bir hata oluştu: ' + (err.message || err));
        }
    } finally {
        // Kullanıcının orijinal formatını loading fırlatmadan sessizce geri yükle
        window._suppressFormatLoading = true;
        window.isExportingNow = false;

        try {
            if (document.getElementById('exportFormat')) document.getElementById('exportFormat').value = originalExportFormat;
            if (document.getElementById('previewFormat')) document.getElementById('previewFormat').value = originalPreviewFormat;
            if (typeof switchPreviewFormat === 'function') {
                switchPreviewFormat();
            }
            if (multiFormatSnapshot && window.FormatLayoutAdapter && typeof window.FormatLayoutAdapter.restoreWorkspaceLayout === 'function') {
                window.FormatLayoutAdapter.restoreWorkspaceLayout(multiFormatSnapshot);
                if (typeof resizeCanvas === 'function') resizeCanvas();
                if (typeof redrawAll === 'function') redrawAll();
            }
            if (typeof window.restorePhotoFramingForFormat === 'function') {
                window.restorePhotoFramingForFormat(originalExportFormat);
            }
        } catch (restoreErr) {
            console.warn('[MultiFormat] Format geri yükleme uyarısı:', restoreErr);
        }

        window._isMultiFormatExporting = false;
        hideAppLoading(0, true);
        setTimeout(() => {
            window._suppressFormatLoading = false;
            hideAppLoading(0, true);
        }, 180);
    }
};

// ══════════════════════════════════════════════
// 🎬 CANLI ANİMASYONLU VİDEO MOTORU
// Bu bölüm bağımsız modül mimarisi gereğince modules/export-video.js dosyasına taşınmıştır.
// ══════════════════════════════════════════════

function renderBatchList(){
    const l=$('batchFileList');
    if (!l) return;
    l.innerHTML='';

    // Eğer PhotoStagingArchive havuzunda görseller varsa öncelikli olarak onları listele
    let files = [];
    if (window.PhotoStagingArchive && window.PhotoStagingArchive.items && window.PhotoStagingArchive.items.length > 0) {
        files = window.PhotoStagingArchive.items.map((it, i) => {
            const rawUrl = it.rawOriginalDataUrl || it.originalDataUrl || it.dataUrl || it.src || '';
            return {
                name: (it.title || ('foto_' + (i + 1))) + '.png',
                size: rawUrl ? Math.round(rawUrl.length * 0.75) : 102400,
                thumbUrl: it.thumbUrl || it.rawOriginalThumbUrl || rawUrl
            };
        });
    } else if (typeof batchFiles !== 'undefined' && batchFiles && batchFiles.length) {
        files = batchFiles;
    }

    if (!files || !files.length) {
        l.style.display = 'none';
        return;
    }
    l.style.display = 'block';
    files.forEach((f,i)=>{
        const d=document.createElement('div');
        d.className='batch-file-item';
        const thumbHtml = f.thumbUrl ? `<img src="${f.thumbUrl}" style="width:24px; height:24px; object-fit:cover; border-radius:4px; margin-right:8px; vertical-align:middle; border:1px solid #cbd5e1;">` : '';
        d.innerHTML='<span style="display:flex; align-items:center; min-width:0; overflow:hidden; text-overflow:ellipsis;">'+thumbHtml+(i+1)+'. '+f.name+'</span><span style="flex-shrink:0; font-size:10px; color:#94a3b8;">'+(f.size/1024).toFixed(0)+'KB</span>';
        l.appendChild(d);
    });
}

function clearBatchFiles(){
    if (window.PhotoStagingArchive && window.PhotoStagingArchive.items && window.PhotoStagingArchive.items.length > 0) {
        window.PhotoStagingArchive.clearAllPool();
    } else {
        batchFiles=[];
        const inp = $('batchInput');
        if (inp) inp.value='';
        const l = $('batchFileList');
        if (l) { l.innerHTML=''; l.style.display='none'; }
        const p = $('batchProgress');
        if (p) p.style.display='none';
    }
}

async function startBatchExport(options){
    let activeBatchFiles = (options && options.files && options.files.length) ? options.files : null;
    if (!activeBatchFiles || !activeBatchFiles.length) {
        if (typeof batchFiles !== 'undefined' && batchFiles && batchFiles.length) {
            activeBatchFiles = batchFiles;
        } else if (window.PhotoStagingArchive && window.PhotoStagingArchive.items && window.PhotoStagingArchive.items.length > 0) {
            if (typeof window.PhotoStagingArchive.syncActiveItemAdjustments === 'function') {
                window.PhotoStagingArchive.syncActiveItemAdjustments();
            }
            const selectedPool = (typeof window.PhotoStagingArchive.getSelectedItems === 'function')
                ? window.PhotoStagingArchive.getSelectedItems()
                : [];
            const sourcePool = (selectedPool && selectedPool.length > 0) ? selectedPool : window.PhotoStagingArchive.items;
            activeBatchFiles = sourcePool.map((it, i) => ({
                name: (it.title || ('foto_' + (i + 1))) + '.png',
                dataUrl: it.rawOriginalDataUrl || it.originalDataUrl || it.dataUrl || it.src,
                photoAdjustments: it.photoAdjustments || null,
                aiIntensity: it.aiIntensity !== undefined ? it.aiIntensity : 0,
                item: it
            }));
        } else {
            activeBatchFiles = window.batchFiles || [];
        }
    }
    if (!activeBatchFiles || !activeBatchFiles.length) {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'info',
                title: 'Fotoğraf Bulunamadı',
                text: 'Lütfen önce Görseller veya Giriş sekmesinden indirmek istediğiniz fotoğrafları ekleyin.',
                background: '#1e293b',
                color: '#fff'
            });
        } else {
            alert('Lütfen önce fotoğraf ekleyin!');
        }
        return;
    }

    // Pro / Demo Yetki ve Kilit Kontrolü
    if (typeof window.validateExportAllowed === 'function') {
        const check = window.validateExportAllowed();
        if (!check.allowed) {
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    icon: 'warning',
                    title: check.title || 'Pro Özellik Kullanımı',
                    html: `<div style="font-size:14px; line-height:1.6; color:#cbd5e1; text-align:left; margin-top:8px;">${check.message}</div>`,
                    background: '#1e293b',
                    color: '#fff',
                    confirmButtonText: 'Tamam, Anladım',
                    confirmButtonColor: '#6366f1'
                });
            } else if (typeof showProUpgradeToast === 'function') {
                showProUpgradeToast(check.message);
            } else {
                alert(check.message);
            }
            return;
        }
    }

    await ensureFontsLoaded();

    let mode = (options && options.mode) ? options.mode : 'files';
    let dirHandle = null;
    if (mode === 'folder') {
        if ('showDirectoryPicker' in window) {
            try {
                dirHandle = await window.showDirectoryPicker({ mode: 'readwrite', startIn: 'pictures' });
            } catch (err) {
                if (err && err.name === 'AbortError') return;
                console.warn('showDirectoryPicker error:', err);
            }
        }
        if (!dirHandle) mode = 'files';
    }
    let zip = null;
    if (mode === 'zip') {
        if (typeof window.JSZip === 'undefined' && window.LazyLoader && typeof window.LazyLoader.load === 'function') {
            try { await window.LazyLoader.load('zip', { label: 'ZIP Kütüphanesi' }); } catch(_) {}
        }
        if (typeof window.JSZip === 'undefined') {
            await new Promise((resolve) => {
                const s = document.createElement('script');
                s.src = 'js/jszip.min.js';
                s.onload = resolve;
                s.onerror = () => {
                    const cdnScript = document.createElement('script');
                    cdnScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
                    cdnScript.onload = resolve;
                    cdnScript.onerror = resolve;
                    document.head.appendChild(cdnScript);
                };
                document.head.appendChild(s);
            }).catch(() => {});
        }
        if (typeof window.JSZip !== 'undefined') {
            zip = new window.JSZip();
        } else {
            mode = 'files';
            if (typeof window.showAppToast === 'function') {
                window.showAppToast('ZIP motoru yüklenemedi, görseller ayrı ayrı indiriliyor.', 'warning', 3000);
            }
        }
    }

    const batchProgressEl = document.getElementById('batchProgress');
    const batchStatusEl = document.getElementById('batchStatus');
    const batchPercentEl = document.getElementById('batchPercent');
    const batchBarEl = document.getElementById('batchBar');

    var _wasTplHiddenBatch = window.isTemplateHidden;
    if (_wasTplHiddenBatch && typeof window.toggleTemplateVisibility === 'function') {
        window.toggleTemplateVisibility(false);
    }

    if (batchProgressEl) batchProgressEl.style.display = 'block';
    if (typeof drawMode !== 'undefined' && drawMode !== 'off' && typeof setDrawMode === 'function') {
        setDrawMode('off');
    }

    const wz = (typeof drawCanvas !== 'undefined' && drawCanvas) ? drawCanvas.style.zIndex : '5';
    const wp = (typeof drawCanvas !== 'undefined' && drawCanvas) ? drawCanvas.style.pointerEvents : 'none';
    const prevSuppressLoading = !!window._suppressFormatLoading;
    window._suppressFormatLoading = true;
    window._isSubExportRunning = true;

    const expFmtEl = document.getElementById('exportFormat');
    const prevFmtEl = document.getElementById('previewFormat');
    const expFitEl = document.getElementById('exportFitMode');
    const expTypeEl = document.getElementById('exportFileType');
    const expScaleEl = document.getElementById('exportScale');

    const batchFmtEl = document.getElementById('batchExportFormat');
    const batchTypeEl = document.getElementById('batchExportFileType');
    const batchScaleEl = document.getElementById('batchExportScale');
    const batchJpgEl = document.getElementById('batchJpgQualitySlider');

    const originalExportFormat = expFmtEl ? expFmtEl.value : '16:9 Full HD (YouTube/Banner)';
    const originalPreviewFormat = prevFmtEl ? prevFmtEl.value : originalExportFormat;
    const origOriginalFormatSpec = (typeof EXPORT_FORMATS !== 'undefined' && EXPORT_FORMATS['Orijinal Görsel Boyutu'])
        ? { ...EXPORT_FORMATS['Orijinal Görsel Boyutu'] }
        : null;
    const layoutSnapshot = (window.FormatLayoutAdapter && typeof window.FormatLayoutAdapter.captureWorkspaceLayout === 'function')
        ? window.FormatLayoutAdapter.captureWorkspaceLayout()
        : null;

    const origUploadedImgUrl = (typeof uploadedImgUrl !== 'undefined' && uploadedImgUrl) ? uploadedImgUrl : (window.uploadedImgUrl || null);
    const origUploadedImgW = (typeof uploadedImgW !== 'undefined') ? uploadedImgW : (window.uploadedImgW || 1920);
    const origUploadedImgH = (typeof uploadedImgH !== 'undefined') ? uploadedImgH : (window.uploadedImgH || 1080);
    const origGlobalNativeImg = window._globalNativeImg || null;
    let preBatchAdjustments = null;
    if (typeof window.capturePhotoAdjustments === 'function') {
        preBatchAdjustments = window.capturePhotoAdjustments();
    }

    let exportedCount = 0;

    try {
        document.body.classList.add('is-exporting');
        if (typeof deselectAll === 'function') deselectAll();
        document.querySelectorAll('.el-selected').forEach(e => e.classList.remove('el-selected'));
        document.querySelectorAll('.text-handle').forEach(h => h.remove());
        document.querySelectorAll('.callout-controls, .callout-resizer, .callout-rotator, .callout-select-border, .callout-lock-btn, .cbtn-del, .callout-handle-width, .callout-handle-length, .sat-ribbon-close-btn, .draw-handle, .vertex-handle').forEach(c => c.style.display = 'none');
        const existingBatchCtx = document.getElementById('app-custom-context-menu');
        if (existingBatchCtx) existingBatchCtx.remove();

        const trayState = (window.StagingExportTrays && window.StagingExportTrays.state) ? window.StagingExportTrays.state : null;
        const formatName = (batchFmtEl && batchFmtEl.value && batchFmtEl.value !== 'inherit')
            ? batchFmtEl.value
            : ((trayState && trayState.batchFormat) ? trayState.batchFormat : originalExportFormat);
        const fitMode = expFitEl ? expFitEl.value : 'cover';
        const scaleVal1 = (batchScaleEl && batchScaleEl.value && batchScaleEl.value !== 'inherit')
            ? batchScaleEl.value
            : ((trayState && trayState.batchScale) ? trayState.batchScale : (expScaleEl ? expScaleEl.value : '1.5'));
        let rawBatchFileType = (batchTypeEl && batchTypeEl.value && batchTypeEl.value !== 'inherit')
            ? batchTypeEl.value
            : ((trayState && trayState.batchFileType) ? trayState.batchFileType : (expTypeEl ? expTypeEl.value : 'jpg'));
        if (rawBatchFileType === 'mp4' || rawBatchFileType === 'video') {
            rawBatchFileType = 'jpg';
            if (typeof window.showAppToast === 'function') {
                window.showAppToast('Toplu görsel çıktısı için dosya tipi JPG olarak kullanıldı.', 'info', 2500);
            }
        }
        const jpgQuality = batchJpgEl
            ? (Math.min(100, Math.max(60, parseInt(batchJpgEl.value, 10) || 95)) / 100)
            : ((trayState && trayState.batchJpgQuality) ? (trayState.batchJpgQuality / 100) : 0.95);

        const startIndex = (options && typeof options.startIndex === 'number') ? options.startIndex : 0;
        const selectedPresetId = (options && options.presetId)
            ? options.presetId
            : (document.getElementById('batchPresetSelect') ? document.getElementById('batchPresetSelect').value : ((trayState && trayState.batchPreset) || 'current'));
        const prefixInput = document.getElementById('batchPrefixInput')
            ? document.getElementById('batchPrefixInput').value.trim()
            : ((trayState && trayState.batchPrefix) ? trayState.batchPrefix.trim() : '');

        if (selectedPresetId && selectedPresetId !== 'current') {
            if (window.CustomPresetsManager && typeof window.CustomPresetsManager.applyPreset === 'function') {
                window.CustomPresetsManager.applyPreset(selectedPresetId);
            } else if (typeof applyPreset === 'function') {
                applyPreset(selectedPresetId);
            }
        }

        const totalPhotos = Math.max(1, activeBatchFiles.length - startIndex);
        const batchTargetFormats = (formatName === 'all_formats')
            ? [
                { key: '1:1 Instagram Post (Kare)', suffix: '1x1' },
                { key: '4:5 Instagram Portrait', suffix: '4x5' },
                { key: '9:16 Instagram/TikTok Story', suffix: '9x16' },
                { key: '16:9 Full HD (YouTube/Banner)', suffix: '16x9' }
            ]
            : [{ key: formatName, suffix: null }];
        const totalToProcess = Math.max(1, totalPhotos * batchTargetFormats.length);
        let processedOps = 0;
        const zipFolder = zip ? zip.folder('EmlakStudyom_Toplu_Cikti') : null;

        for (let i = startIndex; i < activeBatchFiles.length; i++) {
            const batchFile = activeBatchFiles[i] || {};
            const displayFileName = batchFile.name || ('foto_' + (i + 1) + '.png');
            const rawBaseName = displayFileName.replace(/\.[^/.]+$/, '').replace(/[\\/:*?"<>|]/g, '_') || ('foto_' + (i + 1));
            const batchName = (prefixInput ? prefixInput.replace(/[\\/:*?"<>|]/g, '_') : '') + rawBaseName;

            const url = await readFileUrl(batchFile);
            const masterImgObj = new Image();
            if (!url.startsWith('data:') && !url.startsWith('blob:')) {
                masterImgObj.crossOrigin = 'anonymous';
            }
            const imgLoaded = await new Promise((resolve) => {
                masterImgObj.onload = () => resolve(true);
                masterImgObj.onerror = () => resolve(false);
                masterImgObj.src = url;
            });
            if (!imgLoaded || !(masterImgObj.naturalWidth || masterImgObj.width)) {
                throw new Error(`"${displayFileName}" görseli yüklenemedi.`);
            }

            const natW = masterImgObj.naturalWidth || masterImgObj.width || 1920;
            const natH = masterImgObj.naturalHeight || masterImgObj.height || 1080;

            for (let fIdx = 0; fIdx < batchTargetFormats.length; fIdx++) {
                const targetFmtSpec = batchTargetFormats[fIdx];
                const curFormatName = targetFmtSpec.key;
                processedOps++;
                const pct = Math.round((processedOps / totalToProcess) * 100);
                if (batchStatusEl) batchStatusEl.textContent = targetFmtSpec.suffix ? `${displayFileName} (${targetFmtSpec.suffix})` : displayFileName;
                if (batchPercentEl) batchPercentEl.textContent = pct + '%';
                if (batchBarEl) batchBarEl.style.width = pct + '%';

                if (typeof uploadedImgUrl !== 'undefined') uploadedImgUrl = url;
                window.uploadedImgUrl = url;
                if (typeof uploadedImgW !== 'undefined') uploadedImgW = natW;
                window.uploadedImgW = natW;
                if (typeof uploadedImgH !== 'undefined') uploadedImgH = natH;
                window.uploadedImgH = natH;
                window._globalNativeImg = masterImgObj;
                window._globalNativeImgSrc = url;
                window._photoFilterDirty = true;

                if (layoutSnapshot && (i > startIndex || fIdx > 0) && window.FormatLayoutAdapter && typeof window.FormatLayoutAdapter.restoreWorkspaceLayout === 'function') {
                    window.FormatLayoutAdapter.restoreWorkspaceLayout(layoutSnapshot);
                }

                if (curFormatName === 'Orijinal Görsel Boyutu' && typeof autoAdjustFormat === 'function') {
                    autoAdjustFormat(natW, natH);
                } else if (curFormatName && prevFmtEl && prevFmtEl.value !== curFormatName) {
                    if (expFmtEl) expFmtEl.value = curFormatName;
                    prevFmtEl.value = curFormatName;
                    if (typeof switchPreviewFormat === 'function') switchPreviewFormat();
                }

                const pLayer = document.getElementById('photo-layer');
                if (pLayer) {
                    pLayer.dataset.naturalW = natW;
                    pLayer.dataset.naturalH = natH;
                }

                document.querySelectorAll('.photo-panel, #photo-layer').forEach(p => {
                    p._nativeImg = masterImgObj;
                    p._nativeImgSrc = url;
                    p.dataset.savedBg = "url('" + url + "')";
                    delete p._cachedGlCanvas;
                    delete p.dataset.zpScale;
                    delete p.dataset.zpX;
                    delete p.dataset.zpY;

                    let inner = p.querySelector('.photo-inner-zoom');
                    if (!inner && typeof _preparePhoto === 'function') {
                        _preparePhoto(p);
                        inner = p.querySelector('.photo-inner-zoom');
                    }
                    if (inner) {
                        inner.style.backgroundImage = "url('" + url + "')";
                    }
                    p.style.backgroundImage = 'none';
                });

                if (typeof isCanvaMode !== 'undefined' && isCanvaMode) {
                    if (typeof refreshActiveCanvaTemplate === 'function') refreshActiveCanvaTemplate();
                    else if (typeof buildCanvaRender === 'function') buildCanvaRender();
                }

                if (batchFile.photoAdjustments && typeof window.restorePhotoAdjustments === 'function') {
                    window.restorePhotoAdjustments(batchFile.photoAdjustments);
                } else if (typeof window.resetPhotoAdjustmentsToDefault === 'function') {
                    window.resetPhotoAdjustmentsToDefault(batchFile.item || null);
                }
                if (batchFile.aiIntensity !== undefined && batchFile.aiIntensity > 0.05 && window.PhotoStagingArchive) {
                    if (typeof window.PhotoStagingArchive.setAiIntensity === 'function') {
                        window.PhotoStagingArchive.setAiIntensity(Math.round(batchFile.aiIntensity * 100));
                    }
                } else if (window.PhotoStagingArchive && !batchFile.photoAdjustments) {
                    window.PhotoStagingArchive.aiIntensity = 0;
                }
                if (selectedPresetId && selectedPresetId !== 'current') {
                    if (window.CustomPresetsManager && typeof window.CustomPresetsManager.applyPreset === 'function') {
                        window.CustomPresetsManager.applyPreset(selectedPresetId);
                    } else if (typeof applyPreset === 'function') {
                        applyPreset(selectedPresetId);
                    }
                }
                if (typeof applyPhotoFilters === 'function') applyPhotoFilters();

                document.querySelectorAll('.photo-panel, #photo-layer').forEach(p => {
                    if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(p);
                });

                await new Promise(r => setTimeout(r, 160));

                window.isExportingNow = false;
                const res = await saveImage(batchName, {
                    returnBlob: true,
                    skipDownload: true,
                    silentLoading: true,
                    format: curFormatName,
                    scale: scaleVal1,
                    fileType: rawBatchFileType,
                    jpgQuality: jpgQuality,
                    fitMode: fitMode
                });

                if (!res || !res.blob) {
                    throw new Error(`"${displayFileName}" dışa aktarılamadı.`);
                }

                const fmtSafe = targetFmtSpec.suffix || curFormatName.replace(/[^a-z0-9]/gi, '-').toLowerCase();
                const ext = (rawBatchFileType === 'jpg') ? 'jpg' : 'png';
                const suffix = (rawBatchFileType === 'png_transparent') ? '-seffaf' : '';
                const outFileName = `${String(i + 1).padStart(2, '0')}_${batchName}-${fmtSafe}-${res.width}x${res.height}${suffix}.${ext}`;

                if (mode === 'folder' && dirHandle) {
                    const fh = await dirHandle.getFileHandle(outFileName, { create: true });
                    const wr = await fh.createWritable();
                    await wr.write(res.blob);
                    await wr.close();
                } else if (mode === 'zip' && zipFolder) {
                    const ab = await res.blob.arrayBuffer();
                    zipFolder.file(outFileName, ab);
                } else {
                    const a = document.createElement('a');
                    const bUrl = URL.createObjectURL(res.blob);
                    a.download = outFileName;
                    a.href = bUrl;
                    document.body.appendChild(a);
                    a.click();
                    setTimeout(() => {
                        try { URL.revokeObjectURL(bUrl); } catch(_) {}
                        if (a.parentNode) a.parentNode.removeChild(a);
                    }, 4000);
                    await new Promise(r => setTimeout(r, 380));
                }
                exportedCount++;
            }
        }

        if (mode === 'zip' && zip && exportedCount > 0) {
            if (batchStatusEl) batchStatusEl.textContent = 'ZIP arşivi hazırlanıyor...';
            const content = await zip.generateAsync({
                type: 'blob',
                compression: 'DEFLATE',
                compressionOptions: { level: 6 }
            });
            const a = document.createElement('a');
            const zipUrl = URL.createObjectURL(content);
            a.href = zipUrl;
            a.download = `EmlakStudyom_Toplu_Cikti_${Date.now()}.zip`;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => {
                try { URL.revokeObjectURL(zipUrl); } catch(_) {}
                if (a.parentNode) a.parentNode.removeChild(a);
            }, 60000);
        }

        if (batchStatusEl) batchStatusEl.textContent = 'Tamamlandı';
        if (batchPercentEl) batchPercentEl.textContent = '100%';
        if (batchBarEl) batchBarEl.style.width = '100%';

        if (typeof window.showAppToast === 'function' && exportedCount > 0) {
            const msg = (mode === 'folder')
                ? `${exportedCount} adet görsel seçilen klasöre kaydedildi.`
                : ((mode === 'zip')
                    ? `${exportedCount} adet görsel ZIP arşivi olarak indirildi.`
                    : `${exportedCount} adet görsel başarıyla indirildi.`);
            window.showAppToast(msg, 'success', 3000);
        }
    } catch (err) {
        console.error('Toplu Çıktı Hatası:', err);
        if (batchStatusEl) batchStatusEl.textContent = 'Hata oluştu';
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'error',
                title: 'Toplu Çıktı Hatası',
                text: 'İşlem sırasında bir hata oluştu: ' + (err && err.message ? err.message : err),
                confirmButtonText: 'Tamam',
                confirmButtonColor: '#0284c7'
            });
        } else if (typeof window.showAppToast === 'function') {
            window.showAppToast('Toplu çıktı hatası: ' + (err && err.message ? err.message : err), 'error', 4000);
        } else {
            alert('Toplu çıktı hatası: ' + (err && err.message ? err.message : err));
        }
    } finally {
        if (origOriginalFormatSpec && typeof EXPORT_FORMATS !== 'undefined' && EXPORT_FORMATS['Orijinal Görsel Boyutu']) {
            EXPORT_FORMATS['Orijinal Görsel Boyutu'].w = origOriginalFormatSpec.w;
            EXPORT_FORMATS['Orijinal Görsel Boyutu'].h = origOriginalFormatSpec.h;
        }
        if (layoutSnapshot && window.FormatLayoutAdapter && typeof window.FormatLayoutAdapter.restoreWorkspaceLayout === 'function') {
            try { window.FormatLayoutAdapter.restoreWorkspaceLayout(layoutSnapshot); } catch(_) {}
        }
        if (expFmtEl && expFmtEl.value !== originalExportFormat) expFmtEl.value = originalExportFormat;
        if (prevFmtEl && prevFmtEl.value !== originalPreviewFormat) {
            prevFmtEl.value = originalPreviewFormat;
            if (typeof switchPreviewFormat === 'function') {
                try { switchPreviewFormat(); } catch(_) {}
            }
        }
        if (origUploadedImgUrl) {
            if (typeof uploadedImgUrl !== 'undefined') uploadedImgUrl = origUploadedImgUrl;
            window.uploadedImgUrl = origUploadedImgUrl;
            if (typeof uploadedImgW !== 'undefined') uploadedImgW = origUploadedImgW;
            window.uploadedImgW = origUploadedImgW;
            if (typeof uploadedImgH !== 'undefined') uploadedImgH = origUploadedImgH;
            window.uploadedImgH = origUploadedImgH;
            window._globalNativeImg = origGlobalNativeImg;
            window._globalNativeImgSrc = origUploadedImgUrl;
            window._photoFilterDirty = true;

            const pLayer = document.getElementById('photo-layer');
            if (pLayer) {
                pLayer.dataset.naturalW = origUploadedImgW;
                pLayer.dataset.naturalH = origUploadedImgH;
            }
            document.querySelectorAll('.photo-panel, #photo-layer').forEach(p => {
                if (origGlobalNativeImg) p._nativeImg = origGlobalNativeImg;
                p._nativeImgSrc = origUploadedImgUrl;
                p.dataset.savedBg = "url('" + origUploadedImgUrl + "')";
                delete p._cachedGlCanvas;
                const inner = p.querySelector('.photo-inner-zoom');
                if (inner) inner.style.backgroundImage = "url('" + origUploadedImgUrl + "')";
                p.style.backgroundImage = 'none';
                if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(p);
            });
            if (typeof trackImageSize === 'function') trackImageSize(origUploadedImgUrl);
        }
        if (preBatchAdjustments && typeof window.restorePhotoAdjustments === 'function') {
            window.restorePhotoAdjustments(preBatchAdjustments);
            if (typeof applyPhotoFilters === 'function') applyPhotoFilters();
        }
        if (typeof isCanvaMode !== 'undefined' && isCanvaMode && typeof refreshActiveCanvaTemplate === 'function') {
            try { refreshActiveCanvaTemplate(); } catch(_) {}
        }

        window._isSubExportRunning = false;
        window._suppressFormatLoading = prevSuppressLoading;
        window.isExportingNow = false;
        window.isExportingTransparent = false;
        if (typeof drawCanvas !== 'undefined' && drawCanvas) {
            drawCanvas.style.zIndex = wz;
            drawCanvas.style.pointerEvents = wp;
        }
        document.body.classList.remove('is-exporting');
        if (typeof _wasTplHiddenBatch !== 'undefined' && _wasTplHiddenBatch && typeof window.toggleTemplateVisibility === 'function') {
            window.toggleTemplateVisibility(true);
        }
        if (batchProgressEl) batchProgressEl.style.display = 'none';
    }
}

function readFileUrl(f){
    if (typeof f === 'string') return Promise.resolve(f);
    const directUrl = f && (
        f.dataUrl || f.rawOriginalDataUrl || f.originalDataUrl || f.src ||
        (f.item && (f.item.rawOriginalDataUrl || f.item.originalDataUrl || f.item.dataUrl || f.item.src))
    );
    if (directUrl) return Promise.resolve(directUrl);
    if (typeof Blob !== 'undefined' && f instanceof Blob) {
        return new Promise((resolve, reject) => {
            const fr = new FileReader();
            fr.onload = e => resolve(e.target.result);
            fr.onerror = () => reject(new Error('Görsel dosyası okunamadı.'));
            fr.readAsDataURL(f);
        });
    }
    return Promise.reject(new Error('Görsel verisi bulunamadı.'));
}

// ====================================================================
// HER FOTOĞRAF İÇİN SOR (İNTERAKTİF ADIM ADIM TOPLU DÜZENLEME & İNDİRME)
// ====================================================================

window.interactiveBatchState = {
    active: false,
    files: [],
    currentIndex: 0,
    selectedPresetId: 'current',
    prefix: '',
    originalUploadedImgUrl: null,
    isProcessing: false
};

async function startInteractiveBatchExport() {
    let allFiles = (typeof batchFiles !== 'undefined' && batchFiles && batchFiles.length) ? batchFiles : (window.batchFiles || []);
    if ((!allFiles || !allFiles.length) && window.PhotoStagingArchive && window.PhotoStagingArchive.items && window.PhotoStagingArchive.items.length > 0) {
        const selectedPool = (typeof window.PhotoStagingArchive.getSelectedItems === 'function')
            ? window.PhotoStagingArchive.getSelectedItems()
            : [];
        const sourcePool = (selectedPool && selectedPool.length > 0) ? selectedPool : window.PhotoStagingArchive.items;
        allFiles = sourcePool.map((it, idx) => ({
            name: (it.title || ('foto_' + (idx + 1))) + '.png',
            dataUrl: it.rawOriginalDataUrl || it.originalDataUrl || it.dataUrl || it.src,
            photoAdjustments: it.photoAdjustments || null,
            aiIntensity: it.aiIntensity !== undefined ? it.aiIntensity : 0,
            item: it
        }));
    } else if ((!allFiles || !allFiles.length) && document.getElementById('batchInput') && document.getElementById('batchInput').files.length > 0) {
        allFiles = Array.from(document.getElementById('batchInput').files).filter(f => !window.validateImageUpload || window.validateImageUpload(f));
        if (typeof batchFiles !== 'undefined') batchFiles = allFiles;
        window.batchFiles = allFiles;
    }

    if (!allFiles || !allFiles.length) {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'info',
                title: 'Fotoğraf Ekleyin',
                text: 'Lütfen önce Görseller veya Giriş sekmesinden düzenlemek istediğiniz fotoğrafları ekleyin.',
                background: '#1e293b',
                color: '#fff'
            });
        } else {
            alert('Lütfen önce dosya ekleyin!');
        }
        return;
    }

    // Pro / Demo Yetki ve Kilit Kontrolü
    if (typeof window.validateExportAllowed === 'function') {
        const check = window.validateExportAllowed();
        if (!check.allowed) {
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    icon: 'warning',
                    title: check.title || '🔒 Pro Özellik Kullanımı',
                    html: `<div style="font-size:14px; line-height:1.6; color:#cbd5e1; text-align:left; margin-top:8px;">${check.message}</div>`,
                    background: '#1e293b',
                    color: '#fff',
                    confirmButtonText: 'Tamam, Anladım',
                    confirmButtonColor: '#6366f1'
                });
            } else {
                alert('🔒 ' + check.message);
            }
            return;
        }
    }

    const selectedPresetId = document.getElementById('batchPresetSelect') ? document.getElementById('batchPresetSelect').value : 'current';
    const prefixInput = document.getElementById('batchPrefixInput') ? document.getElementById('batchPrefixInput').value.trim() : '';

    window.interactiveBatchState = {
        active: true,
        files: [...allFiles],
        currentIndex: 0,
        selectedPresetId: selectedPresetId,
        prefix: prefixInput,
        originalUploadedImgUrl: typeof uploadedImgUrl !== 'undefined' ? uploadedImgUrl : null,
        isProcessing: false
    };

    // HUD'ı oluştur veya mevcutsa göster
    renderInteractiveBatchHud();
    
    // Fotoğraf sekmesine geç ki kullanıcı tuvali ve filtreleri hemen görsün
    if (typeof window.switchTab === 'function') {
        window.switchTab('photo');
    }

    // 1. Fotoğrafı tuvale yükle
    await loadInteractiveBatchStep(0);
}

function renderInteractiveBatchHud() {
    let hud = document.getElementById('interactiveBatchHud');
    if (!hud) {
        hud = document.createElement('div');
        hud.id = 'interactiveBatchHud';
        hud.className = 'interactive-batch-hud';
        hud.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 9999999;
            background: rgba(15, 23, 42, 0.95);
            backdrop-filter: blur(14px);
            -webkit-backdrop-filter: blur(14px);
            border: 1px solid rgba(99, 102, 241, 0.45);
            box-shadow: 0 10px 35px rgba(0, 0, 0, 0.65), 0 0 20px rgba(99, 102, 241, 0.25);
            border-radius: 12px;
            padding: 10px 18px;
            display: flex;
            align-items: center;
            gap: 14px;
            color: #fff;
            max-width: 95vw;
            box-sizing: border-box;
        `;
        document.body.appendChild(hud);
    }
    updateInteractiveBatchHudContent();
}

function updateInteractiveBatchHudContent() {
    const hud = document.getElementById('interactiveBatchHud');
    if (!hud) return;

    const state = window.interactiveBatchState;
    if (!state || !state.files.length) return;

    const currentFile = state.files[state.currentIndex];
    const total = state.files.length;
    const currentNum = state.currentIndex + 1;
    const fileName = currentFile ? currentFile.name : '';
    const fileSizeKb = currentFile ? (currentFile.size / 1024).toFixed(0) + ' KB' : '';

    hud.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <div style="background: linear-gradient(135deg, #0284c7 0%, #38bdf8 100%); color: white; font-weight: 800; font-size: 13px; padding: 4px 10px; border-radius: 20px; display: flex; align-items: center; gap: 6px; white-space: nowrap;">
                <i class="fa-solid fa-layer-group"></i> <span>${currentNum} / ${total}</span>
            </div>
            <div style="max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                <span style="font-weight: 600; font-size: 13px; color: #f8fafc;" title="${fileName}">${fileName}</span>
                <span style="font-size: 11px; color: #94a3b8; margin-left: 4px;">• ${fileSizeKb}</span>
            </div>
        </div>
        <div style="height: 24px; width: 1px; background: rgba(255,255,255,0.15);"></div>
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <button type="button" class="hud-btn-next" onclick="interactiveBatchNext(true)" style="background: linear-gradient(135deg, #10b981, #059669); color: white; border: none; font-weight: 700; font-size: 13px; padding: 7px 14px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 6px; box-shadow: 0 2px 8px rgba(16,185,129,0.35);">
                <i class="fa-solid fa-download"></i> İndir ve İlerle
            </button>
            <button type="button" class="hud-btn-skip" onclick="interactiveBatchNext(false)" style="background: #334155; color: #cbd5e1; border: 1px solid #475569; font-weight: 600; font-size: 12px; padding: 7px 11px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                <i class="fa-solid fa-forward-step"></i> Resmi Atla
            </button>
            <button type="button" class="hud-btn-auto" onclick="interactiveBatchAutoRemaining()" style="background: linear-gradient(135deg, #0284c7 0%, #38bdf8 100%); color: white; border: none; font-weight: 600; font-size: 12px; padding: 7px 12px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                <i class="fa-solid fa-bolt"></i> Kalanları İndir
            </button>
            <button type="button" class="hud-btn-cancel" onclick="cancelInteractiveBatch(true)" style="background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3); font-size: 12px; padding: 7px 10px; border-radius: 6px; cursor: pointer;" title="İptal Et">
                <i class="fa-solid fa-xmark"></i> İptal
            </button>
        </div>
    `;
}

function updateInteractiveBatchHudButtons(disabled) {
    const hud = document.getElementById('interactiveBatchHud');
    if (!hud) return;
    const btns = hud.querySelectorAll('button');
    btns.forEach(b => {
        b.disabled = disabled;
        b.style.opacity = disabled ? '0.5' : '1';
        b.style.pointerEvents = disabled ? 'none' : 'auto';
    });
    const nextBtn = hud.querySelector('.hud-btn-next');
    if (nextBtn) {
        if (disabled) {
            nextBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> İndiriliyor...';
        } else {
            nextBtn.innerHTML = '<i class="fa-solid fa-download"></i> İndir ve İlerle';
        }
    }
}

async function loadInteractiveBatchStep(index) {
    const state = window.interactiveBatchState;
    if (!state || !state.active) return;

    if (index >= state.files.length) {
        if (typeof window.showAppToast === 'function') {
            window.showAppToast(`${state.files.length} adet fotoğraf işlendi.`, 'success', 2800);
        }
        await cancelInteractiveBatch(false);
        return;
    }

    state.currentIndex = index;
    updateInteractiveBatchHudContent();

    const file = state.files[index];
    const url = await readFileUrl(file);

    // 1. Yeni görseli Image nesnesi olarak yükle
    const img = new Image();
    await new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
        img.src = url;
    });

    const natW = img.naturalWidth || img.width || 1920;
    const natH = img.naturalHeight || img.height || 1080;

    // 2. Global değişkenleri ve önbellekleri güncelle
    uploadedImgUrl = url;
    window.uploadedImgUrl = url;
    uploadedImgW = natW;
    window.uploadedImgW = natW;
    uploadedImgH = natH;
    window.uploadedImgH = natH;
    window._globalNativeImg = img;
    window._globalNativeImgSrc = url;

    // WebGL ve filtre önbelleklerini temizle
    window._photoFilterDirty = true;

    // 3. Format ayarı: 'Orijinal Görsel Boyutu' ise tuvali uyarla
    const activeFormat = document.getElementById('exportFormat') ? document.getElementById('exportFormat').value : '16:9 Full HD';
    if (activeFormat === 'Orijinal Görsel Boyutu' && typeof autoAdjustFormat === 'function') {
        autoAdjustFormat(natW, natH);
    }

    // 4. Tuvaldeki tüm fotoğraf katmanlarını ve panellerini güncelle
    const pLayer = document.getElementById('photo-layer');
    if (pLayer) {
        pLayer.dataset.naturalW = natW;
        pLayer.dataset.naturalH = natH;
    }

    document.querySelectorAll('.photo-panel, #photo-layer').forEach(p => {
        p._nativeImg = img;
        p._nativeImgSrc = url;
        p.dataset.savedBg = "url('" + url + "')";
        delete p._cachedGlCanvas; // Eski fotoğraftan kalan WebGL render önbelleğini sil
        delete p.dataset.zpScale;
        delete p.dataset.zpX;
        delete p.dataset.zpY;

        let inner = p.querySelector('.photo-inner-zoom');
        if (!inner) {
            if (typeof _preparePhoto === 'function') _preparePhoto(p);
            inner = p.querySelector('.photo-inner-zoom');
        }
        if (inner) {
            inner.style.backgroundImage = "url('" + url + "')";
        }
        p.style.backgroundImage = 'none';

        if (typeof _applyPhotoTransform === 'function') {
            _applyPhotoTransform(p);
        }
    });

    // 5. Şablon / Canva modu varsa yeniden render et
    if (typeof isCanvaMode !== 'undefined' && isCanvaMode) {
        if (typeof refreshActiveCanvaTemplate === 'function') {
            refreshActiveCanvaTemplate();
        } else if (typeof buildCanvaRender === 'function') {
            buildCanvaRender();
        }
    }

    // 6. Hazır ayar varsa (seçili preset) uygula
    if (state.selectedPresetId && state.selectedPresetId !== 'current') {
        if (window.CustomPresetsManager) {
            window.CustomPresetsManager.applyPreset(state.selectedPresetId);
        } else if (typeof applyPreset === 'function') {
            applyPreset(state.selectedPresetId);
        }
    }

    // 7. Tuval ölçülerini ve çizimleri yeniden çiz
    if (typeof resizeCanvas === 'function') resizeCanvas();
    if (typeof redrawAll === 'function') redrawAll();

    // 8. Toast bildirimi
    if (typeof Swal !== 'undefined') {
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'info',
            title: `Fotoğraf ${index + 1} / ${state.files.length}`,
            text: file.name,
            showConfirmButton: false,
            timer: 1400,
            background: '#1e293b',
            color: '#fff'
        });
    }
}

async function interactiveBatchNext(shouldDownload) {
    const state = window.interactiveBatchState;
    if (!state || !state.active || state.isProcessing) return;

    state.isProcessing = true;
    updateInteractiveBatchHudButtons(true);

    try {
        if (shouldDownload) {
            const file = state.files[state.currentIndex];
            const rawBaseName = file ? file.name.replace(/\.[^/.]+$/, "") : `foto-${state.currentIndex + 1}`;
            const batchName = (state.prefix ? state.prefix : '') + rawBaseName;

            try {
                await saveImage(batchName);
            } catch (err) {
                console.error('İnteraktif indirme hatası:', err);
            }
        }

        // Sıradaki fotoğrafa geç
        const nextIndex = state.currentIndex + 1;
        await loadInteractiveBatchStep(nextIndex);
    } catch(e) {
        console.error('interactiveBatchNext hatası:', e);
    } finally {
        if (window.interactiveBatchState) {
            window.interactiveBatchState.isProcessing = false;
            updateInteractiveBatchHudButtons(false);
        }
    }
}

async function interactiveBatchAutoRemaining() {
    const state = window.interactiveBatchState;
    if (!state || !state.active || state.isProcessing) return;

    const remainingCount = state.files.length - state.currentIndex;
    if (remainingCount <= 0) return;

    const startIndex = state.currentIndex;
    const presetId = state.selectedPresetId;
    const files = state.files;

    // HUD'ı kapat
    const hud = document.getElementById('interactiveBatchHud');
    if (hud) hud.remove();
    state.active = false;

    // Otomatik toplu indirmeyi startIndex'ten başlat
    startBatchExport({ startIndex, presetId, files });
}

async function cancelInteractiveBatch(restoreOriginal = true) {
    const state = window.interactiveBatchState;
    const hud = document.getElementById('interactiveBatchHud');
    if (hud) hud.remove();

    if (state) {
        state.active = false;
        state.isProcessing = false;
        if (restoreOriginal && state.originalUploadedImgUrl) {
            const origUrl = state.originalUploadedImgUrl;
            try {
                const img = new Image();
                await new Promise((resolve) => {
                    img.onload = resolve;
                    img.onerror = resolve;
                    img.src = origUrl;
                });

                const natW = img.naturalWidth || img.width || 1920;
                const natH = img.naturalHeight || img.height || 1080;

                uploadedImgUrl = origUrl;
                window.uploadedImgUrl = origUrl;
                uploadedImgW = natW;
                window.uploadedImgW = natW;
                uploadedImgH = natH;
                window.uploadedImgH = natH;
                window._globalNativeImg = img;
                window._globalNativeImgSrc = origUrl;

                window._photoFilterDirty = true;

                const pLayer = document.getElementById('photo-layer');
                if (pLayer) {
                    pLayer.dataset.naturalW = natW;
                    pLayer.dataset.naturalH = natH;
                }

                document.querySelectorAll('.photo-panel, #photo-layer').forEach(p => {
                    p._nativeImg = img;
                    p._nativeImgSrc = origUrl;
                    p.dataset.savedBg = "url('" + origUrl + "')";
                    delete p._cachedGlCanvas;
                    delete p.dataset.zpScale;
                    delete p.dataset.zpX;
                    delete p.dataset.zpY;

                    const inner = p.querySelector('.photo-inner-zoom');
                    if (inner) {
                        inner.style.backgroundImage = "url('" + origUrl + "')";
                    }
                    p.style.backgroundImage = 'none';

                    if (typeof _applyPhotoTransform === 'function') {
                        _applyPhotoTransform(p);
                    }
                });

                if (typeof isCanvaMode !== 'undefined' && isCanvaMode) {
                    if (typeof refreshActiveCanvaTemplate === 'function') {
                        refreshActiveCanvaTemplate();
                    } else if (typeof buildCanvaRender === 'function') {
                        buildCanvaRender();
                    }
                }

                if (typeof resizeCanvas === 'function') { resizeCanvas(); if (typeof window.healSvgElementIds === 'function') window.healSvgElementIds(); }
                if (typeof redrawAll === 'function') redrawAll();
            } catch(e) {
                console.error('Orijinal görsel geri yüklenirken hata:', e);
            }
        }
    }

    if (restoreOriginal && typeof Swal !== 'undefined') {
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'info',
            title: 'Toplu düzenleme modu kapatıldı',
            showConfirmButton: false,
            timer: 1500,
            background: '#1e293b',
            color: '#fff'
        });
    }
}

window.startInteractiveBatchExport = startInteractiveBatchExport;
window.interactiveBatchNext = interactiveBatchNext;
window.interactiveBatchAutoRemaining = interactiveBatchAutoRemaining;
window.cancelInteractiveBatch = cancelInteractiveBatch;

async function shareImage(platform) {
    // 1. Tercih edilen yol: Tam dışa aktarma hattı (fotoğraf, 3D, neon, şablon çerçeveleri ve demo filigranı dahil).
    //    Eski yöntem fotoğraf katmanını dışarıda bıraktığı için siyah/fotoğrafsız görsel paylaşılıyordu.
    try {
        if (typeof saveImage === 'function') {
            const res = await saveImage('emlak_tasarimi', { returnBlob: true, fileType: 'jpg' });
            if (res && res.blob) {
                const isJpg = (res.mime === 'image/jpeg');
                const file = new File([res.blob], 'emlak_tasarimi.' + (isJpg ? 'jpg' : 'png'), { type: res.mime || 'image/png' });
                if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                        await navigator.share({ title: 'Emlak Tasarımı', text: 'Yeni emlak tasarımına göz atın!', files: [file] });
                    } catch (err) { console.log('Share API iptal veya hata:', err); }
                } else {
                    // Doğrudan paylaşım desteklenmiyorsa görseli indir ve kullanıcıyı bilgilendir
                    const url = URL.createObjectURL(res.blob);
                    const a = document.createElement('a');
                    a.href = url; a.download = file.name;
                    document.body.appendChild(a); a.click(); a.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 4000);
                    const platformLabels = { whatsapp: 'WhatsApp', facebook: 'Facebook', instagram: 'Instagram', twitter: 'X', sahibinden: 'Sahibinden.com' };
                    const pLabel = platformLabels[String(platform || '').toLowerCase()] || platform;
                    const msg = 'Tarayıcınız doğrudan paylaşımı desteklemiyor. Görsel indirildi, ' + pLabel + ' üzerinden manuel paylaşabilirsiniz.';
                    if (typeof window.showAppToast === 'function') window.showAppToast(msg, 'info', 4500); else alert(msg);
                }
                return;
            }
            // Dışa aktarma meşgul veya yetki kontrolüne takıldıysa (demo kilidi vb.) yedek yola geçme
            return;
        }
    } catch (e) {
        console.warn('Paylaşım için tam dışa aktarma başarısız, yedek yönteme geçiliyor:', e);
    }

    // 2. Yedek yol (eski yöntem)
    if(!window.html2canvas) return alert('html2canvas yüklenmedi!');
    await ensureFontsLoaded();
    try {
        const c = await html2canvas(canvasEl, {
            useCORS: true,
            allowTaint: false,
            scale: 1, // just standard scale for sharing to be fast
            backgroundColor: null,
            ignoreElements: (el) => isExportIgnoredElement(el),
            onclone: (clonedDoc) => sanitizeExportClone(clonedDoc)
        });
        
        c.toBlob(async (blob) => {
            if (!blob) {
                return alert('Resim oluşturulamadı!');
            }
            const file = new File([blob], 'emlak_tasarimi.jpg', { type: 'image/jpeg' });
            
            // Web Share API support check
            if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                try {
                    await navigator.share({
                        title: 'Emlak Tasarımı',
                        text: 'Yeni emlak tasarımına göz atın!',
                        files: [file]
                    });
                } catch (err) {
                    console.log('Share API iptal veya hata:', err);
                }
            } else {
                alert(platform.charAt(0).toUpperCase() + platform.slice(1) + ' için doğrudan paylaşma tarayıcınızda desteklenmiyor. Lütfen resmi indirip manuel paylaşın.');
            }
        }, 'image/jpeg', 0.9);
    } catch(err) {
        console.error(err);
        alert('Paylaşma hatası: ' + err.message);
    }
}

async function getBase64FromBlobUrl(blobUrl, maxWidth = null) {
    if(!blobUrl || !blobUrl.startsWith('blob:')) return blobUrl;
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.onload = () => {
            let targetW = img.width;
            let targetH = img.height;
            
            if (maxWidth && img.width > maxWidth) {
                targetW = maxWidth;
                targetH = (img.height / img.width) * maxWidth;
            }
            
            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, targetW, targetH);
            
            // Eğer küçültme yapıldıysa (taslak), kaliteyi de 0.6 yap. Aksi halde orijinal kalite.
            const quality = maxWidth ? 0.6 : 0.8;
            resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => resolve('');
        img.src = blobUrl;
    });
}

async function getBase64FromCSSUrl(cssUrl) {
    if(!cssUrl || cssUrl === 'none') return '';
    const match = cssUrl.match(/url\(['"]?(.*?)['"]?\)/);
    if(match && match[1]) {
        return await getBase64FromBlobUrl(match[1]);
    }
    return '';
}

function _sanitizeExportImportHtml(html) {
    if (!html) return '';
    if (window.SecurityGuard && typeof window.SecurityGuard.sanitizeHtml === 'function') {
        return window.SecurityGuard.sanitizeHtml(html);
    }
    if (window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') {
        return window.DOMPurify.sanitize(html);
    }
    return html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
               .replace(/\bon\w+\s*=/gi, 'data-blocked=');
}

async function saveProject() {
    try {
        const state = {
            version: 1,
            currentMode, activeLayout, isCanvaMode, activeCanvaId,
            uploadedImgW: typeof uploadedImgW !== 'undefined' ? uploadedImgW : 1920,
            uploadedImgH: typeof uploadedImgH !== 'undefined' ? uploadedImgH : 1080,
            drawMode,
            drawPaths: (typeof drawPaths !== 'undefined' && Array.isArray(drawPaths)) ? drawPaths.map(p => {
                const clone = Object.assign({}, p);
                delete clone.el;
                delete clone.saberRef;
                return clone;
            }) : [],
            extraFieldCounter, extraFieldsData,
            inputs: {},
            customElements: [],
            customItems: []
        };

        // Resimleri Base64'e çevir ki kalıcı olsun
        const activeUploadedImgUrl = typeof uploadedImgUrl !== 'undefined' ? uploadedImgUrl : window.uploadedImgUrl;
        if (activeUploadedImgUrl) {
            if (activeUploadedImgUrl.startsWith('blob:') && typeof getBase64FromBlobUrl === 'function') {
                state.uploadedImgUrl = await getBase64FromBlobUrl(activeUploadedImgUrl);
            } else {
                state.uploadedImgUrl = activeUploadedImgUrl;
            }
        }

        const elLogo = document.getElementById('elLogo') || document.getElementById('logo_overlay');
        const logoUrlRaw = elLogo ? (elLogo.src || (elLogo.querySelector('img') ? elLogo.querySelector('img').src : '') || (elLogo.style.backgroundImage !== 'none' ? elLogo.style.backgroundImage : '')) : '';
        if (typeof getBase64FromCSSUrl === 'function' && logoUrlRaw) {
            state.logoImgUrl = await getBase64FromCSSUrl(logoUrlRaw);
        }

        state.customSlotImages = window.customSlotImages || {};
        if (window.activeCustomTemplateData) {
            state.customTemplate = window.activeCustomTemplateData;
        }

        // Tüm inputları tara
        document.querySelectorAll('input, select, textarea').forEach(el => {
            if(el.id && el.type !== 'file') {
                state.inputs[el.id] = (el.type === 'checkbox' || el.type === 'radio') ? el.checked : el.value;
            }
        });

        // 🌟 Şablon Öğelerinin Tam Durumu (Konum, Metin, HTML, Stil ve Görünürlük)
        const curBadge = document.getElementById('elBadge');
        const curPrice = document.getElementById('elPrice');
        const curDetails = document.getElementById('elDetails');
        const curInfoLine = document.getElementById('infoLineText');

        state.templateElements = {
            badge: curBadge ? {
                text: curBadge.innerText,
                html: curBadge.innerHTML,
                style: curBadge.getAttribute('style'),
                className: curBadge.className,
                dataset: Object.assign({}, curBadge.dataset),
                visible: (curBadge.style.visibility !== 'hidden' && curBadge.style.display !== 'none')
            } : null,
            price: curPrice ? {
                text: curPrice.innerText,
                html: curPrice.innerHTML,
                style: curPrice.getAttribute('style'),
                className: curPrice.className,
                dataset: Object.assign({}, curPrice.dataset),
                visible: (curPrice.style.visibility !== 'hidden' && curPrice.style.display !== 'none')
            } : null,
            details: curDetails ? {
                html: curDetails.innerHTML,
                style: curDetails.getAttribute('style'),
                className: curDetails.className,
                dataset: Object.assign({}, curDetails.dataset),
                visible: (curDetails.style.visibility !== 'hidden' && curDetails.style.display !== 'none')
            } : null,
            infoLineHtml: curInfoLine ? curInfoLine.innerHTML : null,
            logo: elLogo ? {
                style: elLogo.getAttribute('style'),
                visible: (elLogo.style.display !== 'none' && elLogo.style.visibility !== 'hidden')
            } : null
        };

        // 🌟 Özel Tasarım Elemanlarını Saf Veri Olarak Kaydet (İkonlar, Yazılar, Callout'lar, Şekiller)
        const customItems = [];
        const canvasW = (typeof canvasEl !== 'undefined' && canvasEl && parseInt(canvasEl.style.width)) ? parseInt(canvasEl.style.width) : 1920;
        const canvasH = (typeof canvasEl !== 'undefined' && canvasEl && parseInt(canvasEl.style.height)) ? parseInt(canvasEl.style.height) : 1080;
        state.canvasW = canvasW;
        state.canvasH = canvasH;

        // A. İkonlar
        document.querySelectorAll('#ui-layer .added-icon, #photo-layer .added-icon, #canvas-container .added-icon, #ui-layer .is-svg-icon').forEach(icon => {
            if (icon.closest('.callout-wrap') || icon.closest('.co-neon-block')) return;
            if (icon.classList.contains('editable-draw')) return;
            const isSvg = icon.classList.contains('is-svg-icon') || !!icon.querySelector('svg');
            const clone = icon.cloneNode(true);
            clone.querySelectorAll('.text-handle').forEach(h => h.remove());
            const char = isSvg ? clone.innerHTML : (clone.textContent || '');
            const left = parseFloat(icon.style.left) || 0;
            const top = parseFloat(icon.style.top) || 0;
            customItems.push({
                kind: 'icon',
                char: char,
                isSvg: isSvg,
                left: left,
                top: top,
                xPercent: canvasW > 0 ? (left / canvasW) : 0,
                yPercent: canvasH > 0 ? (top / canvasH) : 0,
                fontSize: parseFloat(icon.style.fontSize) || 60,
                background: icon.style.background || icon.style.backgroundColor || 'rgba(15,23,42,0.6)',
                color: icon.style.color || '#ffffff',
                borderRadius: icon.style.borderRadius || '50%',
                padding: icon.style.padding || '0.28em',
                label: icon.dataset.label || '',
                dataset: Object.assign({}, icon.dataset)
            });
        });

        // B. Metinler, Rozetler & Çerçeveli Kartlar
        document.querySelectorAll('#ui-layer .canvas-el.draggable, #photo-layer .canvas-el.draggable, #canvas-container .canvas-el.draggable').forEach(el => {
            if (['elBadge', 'elPrice', 'elDetails', 'elLogo', 'badge', 'price', 'details', 'logo_overlay'].includes(el.id)) return;
            if (el.classList.contains('added-icon') || el.classList.contains('is-svg-icon')) return;
            if (el.classList.contains('custom-graphic-badge') || (el.closest && el.closest('.custom-graphic-badge'))) return;
            if (el.closest('.callout-wrap') || el.closest('.co-neon-block') || el.closest('.callout-wrapper')) return;
            if (el.classList.contains('normal-el') || el.classList.contains('canva-generated') || el.classList.contains('canva-panel')) return;
            if (el.classList.contains('editable-draw')) return;

            if (el.classList.contains('extra-logo-el')) {
                const im = el.querySelector('img');
                const src = (im && (im.getAttribute('src') || im.src)) || el.dataset.logoSrc || '';
                if (src) {
                    const left = parseFloat(el.style.left) || 0;
                    const top = parseFloat(el.style.top) || 0;
                    customItems.push({
                        kind: 'extra-logo',
                        src: src,
                        label: el.dataset.label || 'Stüdyo Logosu',
                        left: left,
                        top: top,
                        xPercent: canvasW > 0 ? (left / canvasW) : 0,
                        yPercent: canvasH > 0 ? (top / canvasH) : 0,
                        width: el.style.width || '180px',
                        zIndex: el.style.zIndex || '99990',
                        rotation: parseFloat(el.dataset.rotation) || 0,
                        dataset: Object.assign({}, el.dataset)
                    });
                }
                return;
            }

            if (el.tagName && el.tagName.toLowerCase() === 'img') {
                const left = parseFloat(el.style.left) || 0;
                const top = parseFloat(el.style.top) || 0;
                customItems.push({
                    kind: 'qr',
                    src: el.src,
                    left: left,
                    top: top,
                    xPercent: canvasW > 0 ? (left / canvasW) : 0,
                    yPercent: canvasH > 0 ? (top / canvasH) : 0,
                    width: el.style.width || '150px',
                    height: el.style.height || 'auto',
                    zIndex: el.style.zIndex || '50',
                    rotation: parseFloat(el.dataset.rotation) || 0,
                    dataset: Object.assign({}, el.dataset)
                });
                return;
            }
            
            const isBadge = el.dataset.label && (el.dataset.label.startsWith('Rozet:') || el.dataset.label.includes('Çerçeveli'));
            const isBox = (el.dataset.label === 'Özel Kutu');
            const text = el.innerText || el.textContent || '';
            const left = parseFloat(el.style.left) || 0;
            const top = parseFloat(el.style.top) || 0;

            customItems.push({
                kind: 'text',
                text: text,
                isBox: isBox,
                isBadge: isBadge,
                label: el.dataset.label || (isBox ? 'Özel Kutu' : 'Serbest Yazı'),
                left: left,
                top: top,
                xPercent: canvasW > 0 ? (left / canvasW) : 0,
                yPercent: canvasH > 0 ? (top / canvasH) : 0,
                fontSize: parseFloat(el.style.fontSize) || 36,
                width: el.style.width || '',
                minWidth: el.style.minWidth || '',
                maxWidth: el.style.maxWidth || '',
                minHeight: el.style.minHeight || '',
                height: el.style.height || '',
                color: el.style.color || '#ffffff',
                background: el.style.background || el.style.backgroundColor || (isBox ? 'rgba(255,255,255,0.9)' : 'transparent'),
                border: el.style.border || (isBox ? '2px solid #000000' : 'none'),
                borderRadius: el.style.borderRadius || (isBox ? '12px' : '0px'),
                padding: el.style.padding || (isBox ? '20px 30px' : '10px'),
                boxShadow: el.style.boxShadow || 'none',
                textShadow: el.style.textShadow || 'none',
                backdropFilter: el.style.backdropFilter || el.style.webkitBackdropFilter || '',
                webkitBackdropFilter: el.style.webkitBackdropFilter || '',
                fontFamily: el.style.fontFamily || '',
                fontWeight: el.style.fontWeight || '',
                textAlign: el.style.textAlign || '',
                whiteSpace: el.style.whiteSpace || '',
                lineHeight: el.style.lineHeight || '',
                letterSpacing: el.style.letterSpacing || '',
                rotation: parseFloat(el.dataset.rotation) || 0,
                dataset: Object.assign({}, el.dataset)
            });
        });

        // C. Callout'lar (SVG ve Neon)
        document.querySelectorAll('#canvas-container .callout-wrap, #workArea .callout-wrap, #canvas-container .co-neon-block').forEach(wrap => {
            const left = parseFloat(wrap.style.left) || 0;
            const top = parseFloat(wrap.style.top) || 0;
            const width = parseFloat(wrap.style.width) || (wrap.offsetWidth || 240);
            const height = parseFloat(wrap.style.height) || (wrap.offsetHeight || 120);
            const scale = parseFloat(wrap.dataset.scale) || 1.0;
            const userScale = parseFloat(wrap.dataset.userScale) || scale;
            const rotation = parseFloat(wrap.dataset.rotation) || 0;
            const isNeon = wrap.classList.contains('co-neon-block');
            const isDynamic = wrap.classList.contains('dynamic-callout-wrap');
            const cleanCls = (wrap.className || '').replace(/\b(selected|active|dragging|el-selected|multi-selected)\b/g, '').trim();

            customItems.push({
                kind: 'callout',
                isNeon: isNeon,
                isDynamic: isDynamic,
                className: cleanCls,
                html: wrap.innerHTML,
                left: left,
                top: top,
                xPercent: canvasW > 0 ? (left / canvasW) : 0,
                yPercent: canvasH > 0 ? (top / canvasH) : 0,
                width: width,
                height: height,
                scale: scale,
                userScale: userScale,
                rotation: rotation,
                dataset: Object.assign({}, wrap.dataset)
            });
        });

        // D. Şekiller (Shapes)
        document.querySelectorAll('#canvas-container .shape-el, #workArea .shape-el').forEach(wrap => {
            const left = parseFloat(wrap.style.left) || 0;
            const top = parseFloat(wrap.style.top) || 0;
            const width = parseFloat(wrap.style.width) || wrap.offsetWidth;
            const height = parseFloat(wrap.style.height) || wrap.offsetHeight;
            const scale = parseFloat(wrap.dataset.scale) || 1.0;
            const userScale = parseFloat(wrap.dataset.userScale) || scale;
            const rotation = parseFloat(wrap.dataset.rotation) || 0;
            
            const clone = wrap.cloneNode(true);
            clone.querySelectorAll('.text-handle, .callout-resizer, .callout-rotator, .callout-controls, .callout-lock-btn, .callout-select-border, .callout-handle-width, .callout-handle-length').forEach(h => h.remove());
            
            customItems.push({
                kind: 'shape',
                html: clone.innerHTML,
                left: left,
                top: top,
                xPercent: canvasW > 0 ? (left / canvasW) : 0,
                yPercent: canvasH > 0 ? (top / canvasH) : 0,
                width: width,
                height: height,
                scale: scale,
                userScale: userScale,
                rotation: rotation,
                dataset: Object.assign({}, wrap.dataset)
            });
        });

        // E. Özel Rozetler & Logolar (Custom Graphic Badges)
        document.querySelectorAll('#canvas-container .custom-graphic-badge, #workArea .custom-graphic-badge').forEach(wrap => {
            const left = parseFloat(wrap.style.left) || 0;
            const top = parseFloat(wrap.style.top) || 0;
            const width = parseFloat(wrap.style.width) || wrap.offsetWidth;
            const height = parseFloat(wrap.style.height) || wrap.offsetHeight;
            const scale = parseFloat(wrap.dataset.scale) || 1.0;
            const rotation = parseFloat(wrap.dataset.rotation) || 0;

            customItems.push({
                kind: 'custom-badge',
                badgeDataUrl: wrap.dataset.badgeDataUrl,
                label: wrap.dataset.label || 'Özel Rozet',
                left: left,
                top: top,
                xPercent: canvasW > 0 ? (left / canvasW) : 0,
                yPercent: canvasH > 0 ? (top / canvasH) : 0,
                width: width,
                height: height,
                scale: scale,
                rotation: rotation,
                opacity: wrap.dataset.opacity || '100',
                shadow: wrap.dataset.shadow || '0',
                margin: wrap.dataset.margin || '24',
                neon: wrap.dataset.neon === 'true',
                neonColor: wrap.dataset.neonColor || '#00f0ff',
                neonSize: wrap.dataset.neonSize || 25,
                neonIntensity: wrap.dataset.neonIntensity || 2.5,
                flippedH: wrap.dataset.flippedH === 'true',
                naturalW: wrap.dataset.naturalW,
                naturalH: wrap.dataset.naturalH,
                aspectRatio: wrap.dataset.aspectRatio,
                dataset: Object.assign({}, wrap.dataset)
            });
        });

        state.customItems = customItems;

        // Geriye dönük uyumluluk için customElements'i de doldur
        document.querySelectorAll('#photo-layer .draggable, #ui-layer .draggable').forEach(el => {
            if(['badge', 'price', 'details', 'logo_overlay', 'elBadge', 'elPrice', 'elDetails', 'elLogo'].includes(el.id)) return;
            state.customElements.push({
                id: el.id,
                className: el.className,
                innerHTML: el.innerHTML,
                style: el.getAttribute('style'),
                dataset: Object.assign({}, el.dataset)
            });
        });

        // 🌟 3D Düzlem & Metin Katmanı Verileri
        if (window.ThreeDEngine && typeof window.ThreeDEngine.getDataToSave === 'function') {
            state.threeDData = window.ThreeDEngine.getDataToSave();
        }

        // Ekstra Arayüz & Görünüm Ayarları
        state.currentFont = typeof currentFont !== 'undefined' ? currentFont : (window.currentFont || localStorage.getItem('emlakstudiom_currentFont') || '');
        state.lastAppliedPalette = window.lastAppliedPalette ? Object.assign({}, window.lastAppliedPalette) : null;
        const formatSelect = document.getElementById('previewFormat');
        state.previewFormat = formatSelect ? formatSelect.value : '16:9 Full HD (YouTube/Banner)';
        state.photoFitMode = window.photoFitMode || 'cover';
        state.lastParsedData = window.lastParsedData || null;
        state.smartBadges = window.smartBadges || [];
        state.smartMatchedCallouts = window.smartMatchedCallouts || [];
        state.photoCurves = (window.PhotoCurvesManager && typeof window.PhotoCurvesManager.getState === 'function') ? window.PhotoCurvesManager.getState() : null;
        state.photoMasks = (window.PhotoMasksManager && typeof window.PhotoMasksManager.getState === 'function') ? window.PhotoMasksManager.getState() : null;
        const ccSave = document.getElementById('canvas-container');
        state.canvasBgColor = ccSave ? ccSave.style.backgroundColor : '';
        state.canvasBgImage = ccSave ? ccSave.style.backgroundImage : '';
        if (window.TemplateBuilder && typeof window.TemplateBuilder.captureFrames === 'function') {
            state.templateFrames = window.TemplateBuilder.captureFrames();
        } else {
            const tbArr = [];
            document.querySelectorAll('.tb-image-frame').forEach(f => {
                const img = f.querySelector('.tb-frame-img');
                tbArr.push({
                    id: f.id || '',
                    frameId: f.dataset.frameId || '',
                    dataset: Object.assign({}, f.dataset),
                    style: {
                        width: f.style.width || (f.offsetWidth + 'px'),
                        height: f.style.height || (f.offsetHeight + 'px'),
                        left: f.style.left || (f.offsetLeft + 'px'),
                        top: f.style.top || (f.offsetTop + 'px'),
                        zIndex: f.style.zIndex || '50'
                    },
                    imgSrc: f.dataset.imgSrc || (img && img.src ? img.src : null)
                });
            });
            state.templateFrames = tbArr;
        }

        // JSON olarak indir
        const jsonString = JSON.stringify(state);
        const blob = new Blob([jsonString], {type: "application/json"});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'emlak_proje.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch(err) {
        console.error("Save error:", err);
        alert("Proje kaydedilirken bir hata oluştu: " + err.message);
    }
}

window.loadProjectFromFile = function(file) {
    if(!file) return;
    if (file.size === 0) {
        if (typeof window.showAppToast === 'function') window.showAppToast('Dosya boş (0 bayt).', 'warning');
        else alert('Dosya boş (0 bayt).');
        return;
    }
    if (file.size > 50 * 1024 * 1024) {
        if (typeof window.showAppToast === 'function') window.showAppToast('Proje dosyası çok büyük (maksimum 50 MB).', 'warning');
        else alert('Proje dosyası çok büyük (maksimum 50 MB).');
        return;
    }
    if (typeof window.showAppLoading === 'function') {
        window.showAppLoading('Şablon Yüklendi...', 'Tasarım ve katmanlar tuvale yerleştiriliyor...', 8000);
    }
    const reader = new FileReader();
    reader.onerror = () => {
        if (typeof window.hideAppLoading === 'function') window.hideAppLoading();
        alert('Dosya okunamadı veya erişim engellendi.');
    };
    reader.onload = async (event) => {
        const prevRestoringState = window.isRestoringState;
        window.isRestoringState = true;
        try {
            const state = JSON.parse(event.target.result);
            const isExternalCustomTpl = !!(state && typeof state === 'object' && !Array.isArray(state) && (
                state.isCustomTemplate ||
                state.customTemplate ||
                ((state.templateName || state.canvas || state.format || state.aspectRatio) && (state.photoSlot || state.photoSlots || state.panels || state.items))
            ));
            const hasProjectFields = !!(state && typeof state === 'object' && !Array.isArray(state) && (
                state.version || state.inputs || state.customItems || state.customElements || state.threeDData || state.templateFrames
            ));
            if (!isExternalCustomTpl && !hasProjectFields) {
                throw new Error("Geçersiz proje veya şablon dosyası");
            }
            if (isExternalCustomTpl && !state.customTemplate) {
                state.isCustomTemplate = true;
                if (!state.version) state.version = 1;
            }

            if (window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
                window.CanvasEmptyState.dismiss();
            }

            const rawMode = String(state.currentMode || 'konut').toLowerCase();
            currentMode = (rawMode === 'arazi' || rawMode === 'arsa' || rawMode === 'tarla') ? 'arazi' : 'konut';
            activeLayout = typeof state.activeLayout !== 'undefined' ? state.activeLayout : '';
            isCanvaMode = !!state.isCanvaMode;
            activeCanvaId = state.activeCanvaId || '';
            if(isCanvaMode && !activeCanvaId) isCanvaMode = false;
            uploadedImgW = state.uploadedImgW || 1920;
            uploadedImgH = state.uploadedImgH || 1080;
            drawPaths = (state.drawPaths || []).map(p => {
                p.el = null;
                p.saberRef = null;
                return p;
            });
            window.drawPaths = drawPaths;
            extraFieldCounter = state.extraFieldCounter || 0;
            
            // extraFieldsData is a const, we must mutate its properties
            const newExtra = state.extraFieldsData || {konut:[],arazi:[]};
            extraFieldsData.konut = newExtra.konut || [];
            extraFieldsData.arazi = newExtra.arazi || [];

            // Eski tuval elemanlarını temizle
            document.querySelectorAll('#photo-layer .draggable, #ui-layer .draggable, #canvas-container .draggable, #canvas-container .editable-draw, #photo-layer .editable-draw, #ui-layer .editable-draw, #canvas-container .callout-wrap, #canvas-container .shape-el, #canvas-container .co-neon-block').forEach(el => {
                if(['badge', 'price', 'details', 'logo_overlay', 'elBadge', 'elPrice', 'elDetails', 'elLogo'].includes(el.id)) return;
                el.remove();
            });
            allIcons = [];

            // 1. Önce modu değiştir ki mod değişiminin varsayılan metinleri sonraki input atamasıyla doğru şekilde ezilsin
            if(typeof switchMode === 'function') switchMode(currentMode);

            // 2. Şimdi kullanıcının kaydettiği gerçek input değerlerini yükle
            if(state.inputs) {
                Object.keys(state.inputs).forEach(id => {
                    const el = document.getElementById(id);
                    if(el && el.type !== 'file') {
                        if(el.type === 'checkbox' || el.type === 'radio') el.checked = state.inputs[id];
                        else el.value = state.inputs[id];
                    }
                });
            }
            const previewFmtSel = document.getElementById('previewFormat');
            const exportFmtSel = document.getElementById('exportFormat');
            const targetFmtName = state.previewFormat || (state.inputs && (state.inputs.previewFormat || state.inputs.exportFormat)) || 'Orijinal Görsel Boyutu';
            if (previewFmtSel && Array.from(previewFmtSel.options).some(o => o.value === targetFmtName)) {
                previewFmtSel.value = targetFmtName;
            }
            if (exportFmtSel && Array.from(exportFmtSel.options).some(o => o.value === targetFmtName)) {
                exportFmtSel.value = targetFmtName;
            }
            window.userHasManuallyChangedFormat = !!(targetFmtName && targetFmtName !== 'Orijinal Görsel Boyutu');
            if (state.photoFitMode) {
                window.photoFitMode = state.photoFitMode;
                const fitSel = document.getElementById('exportFitMode');
                if (fitSel) fitSel.value = state.photoFitMode;
            } else {
                window.photoFitMode = 'cover';
            }
            const restoredCanvasW = Number(state.canvasW) || Number(uploadedImgW) || 1920;
            const restoredCanvasH = Number(state.canvasH) || Number(uploadedImgH) || 1080;
            if (typeof EXPORT_FORMATS !== 'undefined' && EXPORT_FORMATS['Orijinal Görsel Boyutu']) {
                EXPORT_FORMATS['Orijinal Görsel Boyutu'].w = uploadedImgW || restoredCanvasW;
                EXPORT_FORMATS['Orijinal Görsel Boyutu'].h = uploadedImgH || restoredCanvasH;
                const origTxt = (EXPORT_FORMATS['Orijinal Görsel Boyutu'].icon || '') + ' Orijinal Görsel Boyutu ⇾ ' + EXPORT_FORMATS['Orijinal Görsel Boyutu'].w + 'x' + EXPORT_FORMATS['Orijinal Görsel Boyutu'].h;
                [previewFmtSel, exportFmtSel].forEach(sel => {
                    const origOpt = sel ? Array.from(sel.options).find(o => o.value === 'Orijinal Görsel Boyutu') : null;
                    if (origOpt) origOpt.textContent = origTxt;
                });
            }

            Object.keys(extraFieldsData).forEach(mode => {
                const cleanMode = (window.SecurityGuard && window.SecurityGuard.sanitizeId) ? window.SecurityGuard.sanitizeId(mode) : String(mode).replace(/[^a-zA-Z0-9_\-]/g, '');
                const c = document.getElementById(cleanMode+'ExtraFields');
                if(c) {
                    c.innerHTML = '';
                    extraFieldsData[mode].forEach(id => {
                        const cleanId = (window.SecurityGuard && window.SecurityGuard.sanitizeId) ? window.SecurityGuard.sanitizeId(id) : String(id).replace(/[^a-zA-Z0-9_\-]/g, '');
                        if (!cleanId) return;
                        const row = document.createElement('div');
                        row.className = 'extra-field-row';
                        row.id = 'row_'+cleanId;
                        row.innerHTML = '<input type="text" id="lbl_'+cleanId+'" placeholder="Başlık"><input type="text" id="val_'+cleanId+'" placeholder="Değer"><button type="button" class="remove-field" title="Bilgiyi Sil"><i class="fa-solid fa-xmark"></i></button>';
                        const btn = row.querySelector('.remove-field');
                        if (btn) {
                            btn.addEventListener('click', () => {
                                if (typeof removeExtraField === 'function') removeExtraField(cleanId, cleanMode);
                            });
                        }
                        c.appendChild(row);
                        const lblInput = document.getElementById('lbl_'+cleanId);
                        const valInput = document.getElementById('val_'+cleanId);
                        if (lblInput) lblInput.addEventListener('input', renderData);
                        if (valInput) valInput.addEventListener('input', renderData);
                        
                        if(state.inputs && state.inputs['lbl_'+id] && lblInput) lblInput.value = state.inputs['lbl_'+id];
                        if(state.inputs && state.inputs['val_'+id] && valInput) valInput.value = state.inputs['val_'+id];
                    });
                }
            });

            if (state.uploadedImgUrl) {
                uploadedImgUrl = state.uploadedImgUrl;
                const pl = document.getElementById('photo-layer');
                if(pl) pl.style.backgroundImage = "url('" + uploadedImgUrl + "')";
                if(typeof trackImageSize === 'function') {
                    await new Promise(resolve => {
                        let settled = false;
                        const done = () => { if (!settled) { settled = true; resolve(); } };
                        setTimeout(done, 1500);
                        try { trackImageSize(uploadedImgUrl, done); } catch (_) { done(); }
                    });
                }
            }
            if (typeof resizeCanvas === 'function') resizeCanvas();
            if (typeof canvasEl !== 'undefined' && canvasEl && (!previewFmtSel || previewFmtSel.value === 'Orijinal Görsel Boyutu') && state.canvasW && state.canvasH) {
                canvasEl.style.width = restoredCanvasW + 'px';
                canvasEl.style.height = restoredCanvasH + 'px';
                if (typeof drawCanvas !== 'undefined' && drawCanvas) {
                    drawCanvas.width = restoredCanvasW;
                    drawCanvas.height = restoredCanvasH;
                    drawCanvas.style.width = restoredCanvasW + 'px';
                    drawCanvas.style.height = restoredCanvasH + 'px';
                }
                if (window.ThreeDEngine && typeof window.ThreeDEngine.resize === 'function') {
                    window.ThreeDEngine.resize(restoredCanvasW, restoredCanvasH);
                }
                if (window.SaberEngine && typeof window.SaberEngine.resize === 'function') {
                    window.SaberEngine.resize(restoredCanvasW, restoredCanvasH);
                }
            }
            if (typeof _applyPhotoTransform === 'function') {
                const plRestore = document.getElementById('photo-layer');
                if (plRestore) _applyPhotoTransform(plRestore);
            }

            const elLogo = document.getElementById('elLogo') || document.getElementById('logo_overlay');
            if(state.logoImgUrl && elLogo) {
                const img = elLogo.querySelector('img');
                if (img) {
                    img.src = state.logoImgUrl;
                    img.style.display = 'block';
                }
                elLogo.src = state.logoImgUrl; 
                elLogo.style.display = 'block';
                elLogo.style.visibility = 'visible';
            }
            
            if (state.customSlotImages) {
                window.customSlotImages = state.customSlotImages;
            } else {
                window.customSlotImages = {};
            }

            // Şablon yerleşimi
            if (state.customTemplate || state.isCustomTemplate) {
                const tpl = state.customTemplate || state;
                const tplW = Number(tpl.uploadedImgW) || Number(state.uploadedImgW) || 1920;
                const tplH = Number(tpl.uploadedImgH) || Number(state.uploadedImgH) || 1080;
                if (typeof EXPORT_FORMATS !== 'undefined') {
                    const matchedFormat = Object.keys(EXPORT_FORMATS).find(k => {
                        const f = EXPORT_FORMATS[k];
                        return f && Number(f.w) === tplW && Number(f.h) === tplH;
                    });
                    if (matchedFormat) {
                        const pFmt = document.getElementById('previewFormat');
                        const eFmt = document.getElementById('exportFormat');
                        if (pFmt) pFmt.value = matchedFormat;
                        if (eFmt) eFmt.value = matchedFormat;
                        window.userHasManuallyChangedFormat = true;
                    }
                }
                if (typeof resizeCanvas === 'function') resizeCanvas();
                if (typeof canvasEl !== 'undefined' && canvasEl && (!canvasEl.style.width || parseInt(canvasEl.style.width, 10) !== tplW || parseInt(canvasEl.style.height, 10) !== tplH)) {
                    canvasEl.style.width = tplW + 'px';
                    canvasEl.style.height = tplH + 'px';
                }
                window.activeCustomTemplateData = tpl;
                isCanvaMode = true;
                activeCanvaId = 'custom';
                if (typeof window.renderCustomDynamicTemplate === 'function') {
                    window.renderCustomDynamicTemplate(tpl);
                }
            } else if(isCanvaMode) {
                if(typeof refreshActiveCanvaTemplate === 'function') refreshActiveCanvaTemplate();
            } else {
                if(typeof clearCanvaTemplate === 'function') clearCanvaTemplate(true);
                const canvaLayer = document.getElementById('canva-render-layer');
                if (canvaLayer) { canvaLayer.innerHTML = ''; canvaLayer.style.display = 'none'; }
                const photoL = document.getElementById('photo-layer');
                if (photoL) photoL.style.display = 'block';

                document.querySelectorAll('.normal-el').forEach(el => {
                    el.style.display = 'block';
                    el.style.visibility = 'visible';
                });

                if(activeLayout) {
                    if(typeof setTemplate === 'function') setTemplate(activeLayout);
                } else {
                    if(typeof clearAllTemplates === 'function') clearAllTemplates();
                    const b = document.getElementById('elBadge');
                    const p = document.getElementById('elPrice');
                    const d = document.getElementById('elDetails');
                    if(b) b.style.visibility='hidden';
                    if(p) p.style.visibility='hidden';
                    if(d) d.style.visibility='hidden';
                }
            }

            // Temel verileri bas
            if(typeof renderData === 'function') renderData();

            // 🌟 KRİTİK: Kullanıcının kaydettiği şablon öğelerinin son halini (Özel konum, stiller ve metin) geri yükle!
            if (state.templateElements) {
                const te = state.templateElements;
                const curBadge = document.getElementById('elBadge');
                const curPrice = document.getElementById('elPrice');
                const curDetails = document.getElementById('elDetails');
                const curInfoLine = document.getElementById('infoLineText');
                const curLogo = document.getElementById('elLogo') || document.getElementById('logo_overlay');

                if (te.badge && curBadge) {
                    if (te.badge.style) curBadge.setAttribute('style', te.badge.style);
                    if (te.badge.html) curBadge.innerHTML = (window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') ? window.DOMPurify.sanitize(te.badge.html) : te.badge.html;
                    else if (te.badge.text) curBadge.innerText = te.badge.text;
                    curBadge.style.visibility = (te.badge.visible !== false) ? 'visible' : 'hidden';
                    curBadge.style.display = (te.badge.visible !== false) ? 'block' : 'none';
                    if (typeof bindDrag === 'function') bindDrag(curBadge);
                }
                if (te.price && curPrice) {
                    if (te.price.style) curPrice.setAttribute('style', te.price.style);
                    if (te.price.html) curPrice.innerHTML = (window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') ? window.DOMPurify.sanitize(te.price.html) : te.price.html;
                    else if (te.price.text) curPrice.innerText = te.price.text;
                    curPrice.style.visibility = (te.price.visible !== false) ? 'visible' : 'hidden';
                    curPrice.style.display = (te.price.visible !== false) ? 'block' : 'none';
                    if (typeof bindDrag === 'function') bindDrag(curPrice);
                }
                if (te.details && curDetails) {
                    if (te.details.style) curDetails.setAttribute('style', te.details.style);
                    if (te.details.html) curDetails.innerHTML = (window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') ? window.DOMPurify.sanitize(te.details.html) : te.details.html;
                    curDetails.style.visibility = (te.details.visible !== false) ? 'visible' : 'hidden';
                    curDetails.style.display = (te.details.visible !== false) ? 'block' : 'none';
                    if (typeof bindDrag === 'function') bindDrag(curDetails);
                }
                if (te.infoLineHtml && curInfoLine) {
                    curInfoLine.innerHTML = (window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') ? window.DOMPurify.sanitize(te.infoLineHtml) : te.infoLineHtml;
                    curInfoLine.style.visibility = 'visible';
                    curInfoLine.style.display = 'block';
                }
                if (te.logo && curLogo) {
                    if (te.logo.style) curLogo.setAttribute('style', te.logo.style);
                    curLogo.style.display = (te.logo.visible !== false) ? 'block' : 'none';
                    curLogo.style.visibility = (te.logo.visible !== false) ? 'visible' : 'hidden';
                    if (typeof bindDrag === 'function') bindDrag(curLogo);
                }
            }

            // 🌟 Özel Tasarım Elemanlarını Geri Yükle (İkonlar, Yazılar, Callout'lar, Şekiller)
            const targetCanvasW = (typeof canvasEl !== 'undefined' && canvasEl && parseInt(canvasEl.style.width)) ? parseInt(canvasEl.style.width) : 1920;
            const targetCanvasH = (typeof canvasEl !== 'undefined' && canvasEl && parseInt(canvasEl.style.height)) ? parseInt(canvasEl.style.height) : 1080;
            const uiLayer = document.getElementById('ui-layer') || document.getElementById('canvas-container');

            if (state.customItems && Array.isArray(state.customItems) && state.customItems.length > 0) {
                state.customItems.forEach(item => {
                    if (!item || !item.kind) return;
                    
                    if (item.kind === 'icon') {
                        const icon = document.createElement('div');
                        icon.className = 'draggable added-icon canvas-el' + (item.isSvg ? ' is-svg-icon' : '');
                        if (item.isSvg) {
                            icon.innerHTML = (window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') ? window.DOMPurify.sanitize(item.char) : item.char;
                        } else {
                            icon.textContent = item.char;
                        }
                        icon.dataset.label = item.label || ('İkon: ' + (item.isSvg ? 'SVG' : item.char));
                        if (item.dataset) {
                            Object.keys(item.dataset).forEach(k => { icon.dataset[k] = item.dataset[k]; });
                        }
                        const posX = typeof item.left !== 'undefined' ? item.left : Math.round(item.xPercent * targetCanvasW);
                        const posY = typeof item.top !== 'undefined' ? item.top : Math.round(item.yPercent * targetCanvasH);
                        icon.style.position = 'absolute';
                        icon.style.left = posX + 'px';
                        icon.style.top = posY + 'px';
                        icon.style.fontSize = (item.fontSize || 60) + 'px';
                        icon.style.padding = item.padding || '0.28em';
                        icon.style.borderRadius = item.borderRadius || '50%';
                        icon.style.background = item.background || 'rgba(15,23,42,0.6)';
                        icon.style.color = item.color || '#ffffff';
                        icon.style.zIndex = '9999';
                        icon.style.display = 'flex';
                        icon.style.alignItems = 'center';
                        icon.style.justifyContent = 'center';
                        icon.style.visibility = 'visible';
                        
                        if (uiLayer) uiLayer.appendChild(icon);
                        if (typeof bindDrag === 'function') bindDrag(icon);
                        if (typeof allIcons !== 'undefined' && !allIcons.includes(icon)) {
                            allIcons.push(icon);
                        }
                    } else if (item.kind === 'text') {
                        const el = document.createElement('div');
                        const isBox = !!item.isBox;
                        const isBadge = !!item.isBadge;
                        el.className = 'draggable canvas-el' + (isBadge ? ' sh-badge' : (isBox ? ' sh-box custom-text-box' : ''));
                        el.innerText = item.text || '';
                        el.dataset.label = item.label || (isBox ? 'Özel Kutu' : 'Serbest Yazı');
                        if (isBox) el.dataset.isCustomBox = 'true';
                        if (item.dataset) {
                            Object.keys(item.dataset).forEach(k => { el.dataset[k] = item.dataset[k]; });
                        }
                        const posX = typeof item.left !== 'undefined' ? item.left : Math.round(item.xPercent * targetCanvasW);
                        const posY = typeof item.top !== 'undefined' ? item.top : Math.round(item.yPercent * targetCanvasH);
                        el.style.position = 'absolute';
                        el.style.left = posX + 'px';
                        el.style.top = posY + 'px';
                        el.style.fontSize = (item.fontSize || 36) + 'px';
                        if (item.width) el.style.width = item.width;
                        if (item.minWidth) el.style.minWidth = item.minWidth;
                        if (item.maxWidth) el.style.maxWidth = item.maxWidth;
                        if (item.minHeight) el.style.minHeight = item.minHeight;
                        if (item.height) el.style.height = item.height;
                        el.style.color = item.color || '#ffffff';
                        el.style.background = item.background || (isBox ? 'rgba(255,255,255,0.9)' : 'transparent');
                        el.style.border = item.border || (isBox ? '2px solid #000000' : 'none');
                        el.style.borderRadius = item.borderRadius || (isBox ? '12px' : '0px');
                        el.style.padding = item.padding || (isBox ? '20px 30px' : '10px');
                        if (item.boxShadow) el.style.boxShadow = item.boxShadow;
                        if (item.textShadow) el.style.textShadow = item.textShadow;
                        if (item.backdropFilter) el.style.backdropFilter = item.backdropFilter;
                        if (item.webkitBackdropFilter) el.style.webkitBackdropFilter = item.webkitBackdropFilter;
                        if (item.fontFamily) el.style.fontFamily = item.fontFamily;
                        if (item.fontWeight) el.style.fontWeight = item.fontWeight;
                        if (item.textAlign) el.style.textAlign = item.textAlign;
                        if (item.whiteSpace) el.style.whiteSpace = item.whiteSpace;
                        if (item.lineHeight) el.style.lineHeight = item.lineHeight;
                        if (item.letterSpacing) el.style.letterSpacing = item.letterSpacing;
                        if (item.rotation) {
                            el.dataset.rotation = item.rotation;
                            el.style.transform = `rotate(${item.rotation}deg)`;
                        }
                        el.style.zIndex = '9999';
                        el.style.display = 'block';
                        el.style.boxSizing = 'border-box';
                        el.style.overflow = 'visible';
                        el.style.visibility = 'visible';
                        
                        if (uiLayer) uiLayer.appendChild(el);
                        if (typeof bindDrag === 'function') bindDrag(el);
                        if (typeof enableInlineEdit === 'function') enableInlineEdit(el);
                        if (typeof window.addTextHandles === 'function') window.addTextHandles(el);
                    } else if (item.kind === 'extra-logo' && item.src) {
                        const wrap = document.createElement('div');
                        wrap.className = 'draggable canvas-el extra-logo-el';
                        wrap.dataset.label = item.label || 'Stüdyo Logosu';
                        wrap.dataset.logoSrc = item.src;
                        if (item.dataset) {
                            Object.keys(item.dataset).forEach(k => { wrap.dataset[k] = item.dataset[k]; });
                        }
                        const posX = typeof item.left !== 'undefined' ? item.left : Math.round((item.xPercent || 0) * targetCanvasW);
                        const posY = typeof item.top !== 'undefined' ? item.top : Math.round((item.yPercent || 0) * targetCanvasH);
                        wrap.style.position = 'absolute';
                        wrap.style.left = posX + 'px';
                        wrap.style.top = posY + 'px';
                        wrap.style.width = item.width || '180px';
                        wrap.style.height = 'auto';
                        wrap.style.lineHeight = '0';
                        wrap.style.userSelect = 'none';
                        wrap.style.cursor = 'move';
                        wrap.style.zIndex = item.zIndex || '99990';
                        wrap.style.pointerEvents = 'auto';
                        if (item.rotation) {
                            wrap.dataset.rotation = item.rotation;
                            wrap.style.transform = `rotate(${item.rotation}deg)`;
                        }
                        const im = document.createElement('img');
                        im.src = item.src;
                        im.alt = '';
                        im.style.width = '100%';
                        im.style.height = 'auto';
                        im.style.display = 'block';
                        im.style.pointerEvents = 'none';
                        im.style.borderRadius = 'inherit';
                        im.style.objectFit = 'contain';
                        wrap.appendChild(im);
                        if (uiLayer) uiLayer.appendChild(wrap);
                        if (typeof bindDrag === 'function') bindDrag(wrap);
                    } else if (item.kind === 'callout' || item.kind === 'shape') {
                        const workArea = document.getElementById('canvas-container') || document.getElementById('workArea');
                        if (workArea && item.html) {
                            const wrap = document.createElement('div');
                            if (item.kind === 'shape') {
                                wrap.className = 'canvas-el draggable shape-el';
                            } else if (item.isNeon) {
                                wrap.className = 'co-neon-block draggable';
                            } else if (item.isDynamic || (item.className && item.className.includes('dynamic-callout-wrap')) || (item.html && item.html.includes('dco-card'))) {
                                wrap.className = 'callout-wrap dynamic-callout-wrap draggable';
                            } else {
                                wrap.className = 'callout-wrap svg-callout draggable';
                            }
                            wrap.innerHTML = _sanitizeExportImportHtml(item.html);
                            if (item.kind === 'shape') {
                                wrap.querySelectorAll('.text-handle, .callout-resizer, .callout-rotator, .callout-controls, .callout-lock-btn, .callout-select-border, .callout-handle-width, .callout-handle-length').forEach(h => h.remove());
                            }
                            const posX = typeof item.left !== 'undefined' ? item.left : Math.round(item.xPercent * targetCanvasW);
                            const posY = typeof item.top !== 'undefined' ? item.top : Math.round(item.yPercent * targetCanvasH);
                            wrap.style.position = 'absolute';
                            wrap.style.left = posX + 'px';
                            wrap.style.top = posY + 'px';
                            wrap.style.width = (item.width || 240) + 'px';
                            wrap.style.height = (item.height || 120) + 'px';
                            wrap.style.transform = `rotate(${item.rotation || 0}deg) scale(${item.scale || 1.0})`;
                            wrap.style.zIndex = '500';
                            wrap.style.cursor = 'move';
                            wrap.style.display = 'block';
                            wrap.style.visibility = 'visible';

                            wrap.dataset.origCanvasW = targetCanvasW;
                            wrap.dataset.origCanvasH = targetCanvasH;
                            wrap.dataset.userScale = item.userScale || item.scale || 1.0;
                            wrap.dataset.scale = item.scale || 1.0;
                            wrap.dataset.rotation = item.rotation || 0;
                            if (item.dataset) {
                                Object.keys(item.dataset).forEach(k => { wrap.dataset[k] = item.dataset[k]; });
                                if (item.kind === 'shape') {
                                    const bgRgba = (typeof window.hexToRgba === 'function') ? window.hexToRgba(wrap.dataset.bgColor, wrap.dataset.bgOpacity || '100') : wrap.dataset.bgColor;
                                    const bcRgba = (typeof window.hexToRgba === 'function') ? window.hexToRgba(wrap.dataset.borderColor, wrap.dataset.borderOpacity || '100') : wrap.dataset.borderColor;
                                    wrap.style.setProperty('--shape-bg', bgRgba);
                                    wrap.style.setProperty('--shape-border', bcRgba);
                                    wrap.style.setProperty('--shape-border-width', (wrap.dataset.borderWidth || '0') + 'px');
                                    wrap.style.opacity = (wrap.dataset.opacity || '100') / 100;
                                }
                            }

                            workArea.appendChild(wrap);
                            if (!item.isNeon && typeof window.rebindSVGCallout === 'function') {
                                window.rebindSVGCallout(wrap);
                            } else if (item.isNeon && typeof window.rebindNeonCallout === 'function') {
                                window.rebindNeonCallout(wrap);
                            }
                        }
                    } else if (item.kind === 'qr' && item.src) {
                        const renderLayer = document.getElementById('canvas-container') || uiLayer;
                        if (renderLayer) {
                            const qrImg = document.createElement('img');
                            qrImg.src = item.src;
                            qrImg.className = 'draggable canvas-el';
                            qrImg.style.position = 'absolute';
                            qrImg.style.left = (typeof item.left !== 'undefined' ? item.left : Math.round(item.xPercent * targetCanvasW)) + 'px';
                            qrImg.style.top = (typeof item.top !== 'undefined' ? item.top : Math.round(item.yPercent * targetCanvasH)) + 'px';
                            qrImg.style.width = item.width || '150px';
                            qrImg.style.height = item.height || 'auto';
                            qrImg.style.aspectRatio = '1 / 1';
                            qrImg.style.zIndex = item.zIndex || '50';
                            qrImg.style.cursor = 'grab';
                            qrImg.style.objectFit = 'contain';
                            if (item.rotation) qrImg.style.transform = `rotate(${item.rotation}deg)`;
                            if (item.dataset) Object.keys(item.dataset).forEach(k => { qrImg.dataset[k] = item.dataset[k]; });
                            if (!qrImg.dataset.type) qrImg.dataset.type = 'qr';
                            renderLayer.appendChild(qrImg);
                            if (typeof makeDraggable === 'function') makeDraggable(qrImg);
                            else if (typeof bindDrag === 'function') bindDrag(qrImg);
                        }
                    } else if (item.kind === 'custom-badge' && window.CustomBadges && typeof window.CustomBadges.addToCanvas === 'function') {
                            const posX = typeof item.left !== 'undefined' ? item.left : Math.round(item.xPercent * targetCanvasW);
                            const posY = typeof item.top !== 'undefined' ? item.top : Math.round(item.yPercent * targetCanvasH);
                            window.CustomBadges.addToCanvas({
                                id: item.dataset?.id || ('cbg_' + Date.now()),
                                name: item.label || 'Özel Rozet',
                                dataUrl: item.badgeDataUrl,
                                naturalW: item.naturalW,
                                naturalH: item.naturalH,
                                aspect: item.aspectRatio
                            }, {
                                left: posX,
                                top: posY,
                                width: item.width,
                                scale: item.scale,
                                rotation: item.rotation,
                                opacity: item.opacity,
                                shadow: item.shadow,
                                margin: item.margin,
                                neon: item.neon,
                                neonColor: item.neonColor,
                                neonSize: item.neonSize,
                                neonIntensity: item.neonIntensity,
                                flippedH: item.flippedH
                            });
                    }
                });
            } else if (state.customElements && Array.isArray(state.customElements)) {
                // Eski şablon dosyaları için geriye dönük uyumluluk
                state.customElements.forEach(data => {
                    const el = document.createElement('div');
                    if(data.id) el.id = data.id;
                    el.className = data.className;
                    el.innerHTML = _sanitizeExportImportHtml(data.innerHTML);
                    if(data.style) el.setAttribute('style', data.style);
                    if(data.dataset) {
                        Object.keys(data.dataset).forEach(k => el.dataset[k] = data.dataset[k]);
                    }
                    el.querySelectorAll('.text-handle, .cbtn-del, .callout-resizer, .callout-rotator, .callout-lock-btn').forEach(h => h.remove());

                    const targetParent = document.getElementById('ui-layer') || document.getElementById('photo-layer');
                    if (targetParent) targetParent.appendChild(el);
                    if (typeof bindDrag === 'function') bindDrag(el);
                    else makeDraggable(el);
                    if(el.classList.contains('icon-el') || el.classList.contains('icon-wrap')) {
                        allIcons.push(el);
                    }
                    if(typeof window.addTextHandles === 'function') {
                        window.addTextHandles(el);
                    }
                });
            }

            // Çizim yollarının SVG DOM elemanlarını yeniden oluştur
            if (drawPaths && drawPaths.length > 0) {
                document.querySelectorAll('#canvas-container .editable-draw, #ui-layer .editable-draw').forEach(el => el.remove());
                drawPaths.forEach((p, idx) => {
                    const createFn = (typeof createSVGFromPath === 'function') ? createSVGFromPath : window.createSVGFromPath;
                    if (typeof createFn === 'function') {
                        const el = createFn(p);
                        if (el) {
                            p.el = el;
                            el.dataset.pathIndex = idx;
                            if (p.elId) el.id = p.elId;
                            if (typeof allIcons !== 'undefined' && !allIcons.includes(el)) {
                                allIcons.push(el);
                            }
                        }
                    }
                });
            }

            // 🌟 3D Düzlem & Metin Katmanını Geri Yükle (yeni projede 3D yoksa eski sahneyi sıfırla)
            if (window.ThreeDEngine && typeof window.ThreeDEngine.restoreData === 'function') {
                await window.ThreeDEngine.restoreData(state.threeDData || null);
            }

            // Tuval arka planı, Eğriler, Maskeler ve Şablon Çerçeveleri
            const ccLoad = document.getElementById('canvas-container');
            if (ccLoad) {
                if (state.canvasBgColor) ccLoad.style.setProperty('background-color', state.canvasBgColor, 'important');
                if (state.canvasBgImage && state.canvasBgImage !== 'none') ccLoad.style.setProperty('background-image', state.canvasBgImage, 'important');
            }
            if (state.photoCurves && window.PhotoCurvesManager && typeof window.PhotoCurvesManager.setState === 'function') {
                window.PhotoCurvesManager.setState(state.photoCurves);
            }
            if (state.photoMasks && window.PhotoMasksManager && typeof window.PhotoMasksManager.setState === 'function') {
                window.PhotoMasksManager.setState(state.photoMasks);
            }
            if (state.templateFrames && Array.isArray(state.templateFrames) && state.templateFrames.length > 0 && window.TemplateBuilder && typeof window.TemplateBuilder.restoreFrames === 'function') {
                window.TemplateBuilder.restoreFrames(state.templateFrames);
            }

            // Renk paleti ve font ayarları
            if (state.lastAppliedPalette && typeof applyTemplateTheme === 'function' && state.lastAppliedPalette.bg) {
                window.lastAppliedPalette = state.lastAppliedPalette;
                applyTemplateTheme(
                    state.lastAppliedPalette.bg,
                    state.lastAppliedPalette.accent,
                    state.lastAppliedPalette.titleText || state.lastAppliedPalette.accent || '#ffffff',
                    state.lastAppliedPalette.text,
                    state.lastAppliedPalette.applyBg !== false,
                    state.lastAppliedPalette.glow,
                    state.lastAppliedPalette.name
                );
            }

            const fontToRestore = state.currentFont || '';
            if (fontToRestore) {
                if (typeof currentFont !== 'undefined') currentFont = fontToRestore;
                window.currentFont = fontToRestore;
                const sel = document.getElementById('fontQuickSelect');
                if (sel) sel.value = fontToRestore;
                if (typeof applyFontSettings === 'function') applyFontSettings();
            }

            if(typeof resizeCanvas === 'function') resizeCanvas();
            if(typeof redrawAll === 'function') redrawAll();
            if(typeof updateDrawHistory === 'function') updateDrawHistory();
            if(typeof renderLayers === 'function') renderLayers();
            if(typeof window.saveState === 'function') window.saveState();

            // Tuval ve font yerleşimlerinin %100 oturmasını garantile:
            setTimeout(() => { if(typeof resizeCanvas === 'function') resizeCanvas(); }, 150);
            setTimeout(() => { if(typeof resizeCanvas === 'function') resizeCanvas(); }, 400);

            // Bekleme ekranını tüm yerleşimler kesin olarak tamamlandıktan sonra pürüzsüz kapat:
            setTimeout(() => {
                if (typeof window.hideAppLoading === 'function') {
                    window.hideAppLoading(250);
                }
            }, 800);
        } catch(e) {
            if (typeof window.hideAppLoading === 'function') window.hideAppLoading();
            const isInvalidFileErr = e && (e instanceof SyntaxError || (e.message && e.message.includes('Geçersiz proje veya şablon dosyası')));
            if (isInvalidFileErr) {
                console.warn("Proje dosyası uyarısı:", e.message);
                const msg = 'Seçilen dosya geçerli bir Emlak Stüdyom proje veya şablon dosyası değil.';
                if (typeof window.showAppToast === 'function') window.showAppToast(msg, 'warning', 4200);
                else if (typeof window.showToast === 'function') window.showToast(msg, 'warning');
            } else {
                console.error("Load error:", e);
                const msg = 'Proje yüklenemedi: ' + ((e && e.message) ? e.message : 'Bilinmeyen hata');
                if (typeof window.showAppToast === 'function') window.showAppToast(msg, 'warning', 4200);
                else alert(msg);
            }
        } finally {
            window.isRestoringState = prevRestoringState;
        }
    };
    reader.readAsText(file);
};

function loadProject() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if(!file) return;
        window.loadProjectFromFile(file);
    };
    input.click();
}

window.saveProject = saveProject;
window.loadProject = loadProject;
window.saveImage = saveImage;
window.isExportIgnoredElement = isExportIgnoredElement;
window.sanitizeExportClone = sanitizeExportClone;
window.ensureFontsLoaded = ensureFontsLoaded;
window.downloadOriginalFromDock = function() {
    if (typeof saveImage === 'function') {
        saveImage(null, { forceOriginal: true });
    }
};







