/**
 * ============================================================
 * EMLAK STÜDYOM - CANLI ANİMASYONLU VİDEO KAYIT MOTORU
 * modules/export-video.js
 * ============================================================
 *
 * Bağımsız video kayıt motoru:
 * - HTML5 Canvas animasyonlu kare yakalama (CaptureStream / MediaRecorder)
 * - Yüzen durum ve ilerleme bildirim widgetı (Video Toast HUD)
 * - MP4 / WebM formatında yüksek kaliteli video render ve indirme
 */
// ══════════════════════════════════════════════
// 🎬 YÜZEN MİNİ VİDEO BİLDİRİMİ / ARKA PLAN WİDGETI
// ══════════════════════════════════════════════
let _videoToastTimeout = null;
let _videoToastBlobUrl = null; // Bellek sızıntısını önlemek için blob URL referansı


function createOrGetVideoToast() {
    let toast = document.getElementById('emlak-video-export-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'emlak-video-export-toast';
        toast.style.cssText = `
            position: fixed;
            bottom: 24px;
            right: 24px;
            z-index: 9999999;
            background: rgba(15, 23, 42, 0.96);
            border: 1px solid rgba(99, 102, 241, 0.4);
            box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6), 0 0 24px rgba(99, 102, 241, 0.25);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border-radius: 12px;
            padding: 14px 18px;
            display: flex;
            align-items: center;
            gap: 14px;
            min-width: 320px;
            max-width: 420px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #ffffff;
            transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
            pointer-events: auto;
        `;
        document.body.appendChild(toast);
    }
    return toast;
}

function updateVideoToastProgress(pct, remainingSec) {
    const toast = createOrGetVideoToast();
    toast.style.borderColor = 'rgba(99, 102, 241, 0.4)';
    toast.style.boxShadow = '0 16px 40px rgba(0, 0, 0, 0.6), 0 0 24px rgba(99, 102, 241, 0.25)';
    toast.innerHTML = `
        <div style="width: 38px; height: 38px; border-radius: 50%; background: linear-gradient(135deg, #f59e0b, #ec4899); display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 0 12px rgba(245, 158, 11, 0.5);">
            <i class="fa-solid fa-video" style="color: #fff; font-size: 16px;"></i>
        </div>
        <div style="flex: 1; min-width: 0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                <span style="font-size: 13px; font-weight: 700; color: #f1f5f9;">Canlı Video Kaydediliyor</span>
                <span style="font-size: 12px; font-weight: 800; color: #f59e0b;">%${pct}</span>
            </div>
            <div style="font-size: 11px; color: #94a3b8; margin-bottom: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                Arka planda işleniyor, çalışmaya devam edebilirsiniz
            </div>
            <div style="width: 100%; height: 5px; background: rgba(255,255,255,0.12); border-radius: 99px; overflow: hidden;">
                <div style="width: ${pct}%; height: 100%; background: linear-gradient(90deg, #f59e0b, #ec4899, #6366f1); border-radius: 99px; transition: width 0.08s linear;"></div>
            </div>
        </div>
        <button type="button" onclick="closeVideoToast()" style="background: none; border: none; color: #64748b; font-size: 18px; cursor: pointer; padding: 0 4px; line-height: 1;" title="Kapat">&times;</button>
    `;
    toast.style.display = 'flex';
}

function finishVideoToastSuccess(filename, sizeMb, url) {
    if (_videoToastTimeout) clearTimeout(_videoToastTimeout);
    closeVideoToast();
    if (url) {
        setTimeout(() => {
            try { URL.revokeObjectURL(url); } catch(_) {}
        }, 15000);
    }
    if (typeof window.showAppToast === 'function') {
        window.showAppToast(`Video kaydedildi ve indirildi (${sizeMb} MB).`, 'success', 3000);
    }
}

function finishVideoToastError(message) {
    const toast = createOrGetVideoToast();
    toast.style.borderColor = 'rgba(239, 68, 68, 0.6)';
    toast.style.boxShadow = '0 16px 40px rgba(0, 0, 0, 0.6), 0 0 24px rgba(239, 68, 68, 0.3)';
    toast.innerHTML = `
        <div style="width: 38px; height: 38px; border-radius: 50%; background: #ef4444; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
            <i class="fa-solid fa-triangle-exclamation" style="color: #fff; font-size: 18px;"></i>
        </div>
        <div style="flex: 1; min-width: 0;">
            <div style="font-size: 13px; font-weight: 700; color: #ef4444; margin-bottom: 2px;">Video Kaydedilemedi</div>
            <div style="font-size: 11px; color: #cbd5e1;">${message}</div>
        </div>
        <button type="button" onclick="closeVideoToast()" style="background: none; border: none; color: #64748b; font-size: 18px; cursor: pointer; padding: 0 4px; line-height: 1;">&times;</button>
    `;
    if (_videoToastTimeout) clearTimeout(_videoToastTimeout);
    _videoToastTimeout = setTimeout(closeVideoToast, 6000);
}

function closeVideoToast() {
    const toast = document.getElementById('emlak-video-export-toast');
    if (toast) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(12px)';
        setTimeout(() => { 
            if (toast.parentNode) toast.parentNode.removeChild(toast); 
            if (_videoToastBlobUrl) {
                URL.revokeObjectURL(_videoToastBlobUrl);
                _videoToastBlobUrl = null;
            }
        }, 250);
    }
}
window.closeVideoToast = closeVideoToast;

function getBestSupportedVideoMime() {
    const candidates = [
        'video/mp4;codecs=avc1',
        'video/mp4',
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm'
    ];
    const testCanvas = document.createElement('canvas');
    testCanvas.width = 16; testCanvas.height = 16;
    const testStream = testCanvas.captureStream ? testCanvas.captureStream(10) : null;
    try {
        if (testStream && typeof MediaRecorder !== 'undefined') {
            for (const type of candidates) {
                try {
                    if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(type)) {
                        const testRec = new MediaRecorder(testStream, { mimeType: type });
                        if (testRec && testRec.state === 'inactive') {
                            return type;
                        }
                    }
                } catch(e) {}
            }
        }
    } finally {
        if (testStream) {
            try { testStream.getTracks().forEach(t => t.stop()); } catch(_) {}
        }
    }
    return null;
}

// ══════════════════════════════════════════════
// 🎬 CANLI ANİMASYONLU VİDEO KAYIT MOTORU (ARKA PLANDA ÇALIŞIR)
// ══════════════════════════════════════════════
async function exportAnimatedVideo(options = {}) {
    // 1. Zaten arka planda kayıt varsa uyar
    if (window.isExportingVideo) {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'info',
                title: 'Video Zaten Hazırlanıyor',
                text: 'Şu anda arka planda bir video kaydediliyor. Lütfen bitmesini bekleyin.',
                background: '#1e293b',
                color: '#fff',
                confirmButtonColor: '#6366f1'
            });
        }
        return;
    }

    // 2. Pro / Demo Yetki ve Kilit Kontrolü
    if (typeof window.validateExportAllowed === 'function') {
        const check = window.validateExportAllowed();
        if (!check.allowed) {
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

    // 3. Tarayıcı Video Desteği Kontrolü
    if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'error',
                title: 'Tarayıcı Desteği Gerekli',
                text: 'Tarayıcınız video kaydetme özelliğini (MediaRecorder) desteklemiyor. Lütfen güncel Chrome, Edge veya Safari kullanın.',
                background: '#1e293b',
                color: '#fff'
            });
        } else {
            alert('Tarayıcınız video kaydetmeyi desteklemiyor. Lütfen güncel bir tarayıcı kullanın.');
        }
        return;
    }

    if (typeof Swal !== 'undefined') {
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'info',
            title: 'Bilgi',
            text: 'Sadece 3D alanlar ve neon partikülleri hareketli kaydedilir. HTML/CSS (yazı, rozet) animasyonları videoda sabit kalır.',
            showConfirmButton: false,
            timer: 5000,
            background: '#1e293b',
            color: '#fff'
        });
    }
    const chosenMime = (options && options.forceMime) ? options.forceMime : getBestSupportedVideoMime();
    const durationSeconds = (options && options.duration) ? options.duration : 3;
    const durationMs = durationSeconds * 1000;

    // 🚀 Video dışa aktarma bayrağını en baştan aktifleştir (Saber motorunu uyarır ve clonelama temizliğini tetikler)
    window.isExportingVideo = true;

    // 🚀 Tam ekran engelleyici loader'ı kesinlikle açma, açıksa derhal kapat
    hideAppLoading(0, true);

    // Sağ altta yüzen mini bildirim kartını başlat
    updateVideoToastProgress(5, durationSeconds.toFixed(1));

    let saberApp = null;
    let saberView = null;
    let frameCleanups = [];
    let origSaberW = 0, origSaberH = 0, origSaberScaleX = 1, origSaberScaleY = 1;
    const savedSaberGlowDistances = [];
    let formatName = '16:9 Full HD';
    let targetW = 1920;
    let targetH = 1080;
    let wasTickerStarted = false;
    let recCtx = null;
    let drawVideoFrameComposite = null;
    let stream = null;
    let _vTrack = null;
    let recorder = null;
    const chunks = [];

    const restoreVideoExportResources = () => {
        if (savedSaberGlowDistances.length > 0) {
            savedSaberGlowDistances.forEach(item => {
                try { item.filter.distance = item.distance; } catch (_) {}
            });
            savedSaberGlowDistances.length = 0;
        }
        if (saberApp && saberApp.renderer && origSaberW > 0 && origSaberH > 0) {
            try {
                saberApp.renderer.resize(origSaberW, origSaberH);
                if (saberApp.stage && saberApp.stage.scale) {
                    saberApp.stage.scale.set(origSaberScaleX, origSaberScaleY);
                }
                if (saberApp.stage) saberApp.renderer.render(saberApp.stage);
            } catch (_) {}
        }
        if (frameCleanups.length > 0) {
            frameCleanups.forEach(fn => { try { if (typeof fn === 'function') fn(); } catch (_) {} });
            frameCleanups = [];
        }
    };

    try {
        await ensureFontsLoaded();
    await new Promise(r => setTimeout(r, 40));

    // Deselect UI
    if (typeof deselectAll === 'function') deselectAll();
    if (typeof _cerceveSecimKaldir === 'function') _cerceveSecimKaldir();
    if (typeof window._cerceveSecimKaldir === 'function') window._cerceveSecimKaldir();
    document.querySelectorAll('.el-selected').forEach(e => e.classList.remove('el-selected'));
    document.querySelectorAll('.text-handle').forEach(h => h.remove());
    document.querySelectorAll('.callout-controls, .callout-resizer, .callout-rotator, .callout-select-border, .callout-lock-btn, .cbtn-del, .callout-handle-width, .callout-handle-length, .sat-ribbon-close-btn, .draw-handle, .vertex-handle, .cerceve-handle, .kolaj-handle').forEach(c => c.style.display = 'none');
    const existingCtxMenu = document.getElementById('app-custom-context-menu');
    if (existingCtxMenu) existingCtxMenu.remove();

    // Şablon çerçevelerini (şekil, maske, 3D eğim, filtre) video için hazırla
    if (typeof prepareTemplateFramesForExport === 'function') {
        try {
            const fc = await prepareTemplateFramesForExport();
            if (Array.isArray(fc)) frameCleanups = fc;
        } catch (fcErr) {
            console.warn('[VideoExport] prepareTemplateFramesForExport uyarısı:', fcErr);
        }
    }

    // Prepare photos (varsa)
    document.querySelectorAll('.photo-panel, #photo-layer').forEach(p => {
        if (!p.querySelector('.photo-render-canvas') && p.style.backgroundImage && p.style.backgroundImage !== 'none') {
            if (typeof _preparePhoto === 'function') _preparePhoto(p);
        }
        if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(p);
    });

    // Calculate dimensions
    formatName = exportFormat ? exportFormat.value : '16:9 Full HD';
    const format = (typeof EXPORT_FORMATS !== 'undefined' && EXPORT_FORMATS[formatName]) || { w: 1920, h: 1080 };
    const currentW = parseInt(canvasEl.style.width) || 1920;
    const currentH = parseInt(canvasEl.style.height) || 1080;

    targetW = Math.round(format.w);
    targetH = Math.round(format.h);

    // Video donanım hızlandırma ve yüksek kalite standardı için maksimum 4K UHD (3840x2160) sınırla
    const MAX_VID_W = 3840;
    const MAX_VID_H = 2160;
    if (targetW > MAX_VID_W || targetH > MAX_VID_H) {
        const fitRatio = Math.min(MAX_VID_W / targetW, MAX_VID_H / targetH);
        targetW = Math.round(targetW * fitRatio);
        targetH = Math.round(targetH * fitRatio);
    }
    // Video codec'leri (H.264 / VP8 / VP9) için kesinlikle çift sayı (even) olmalıdır
    if (targetW % 2 !== 0) targetW += 1;
    if (targetH % 2 !== 0) targetH += 1;

    const outputScale = targetW / (currentW || 1920);

    saberApp = (window.SaberEngine && typeof window.SaberEngine.getApp === 'function') ? window.SaberEngine.getApp() : null;
    saberView = saberApp ? saberApp.view : document.getElementById('saber-layer');
    if (saberView) saberView.style.visibility = 'hidden';

    // ══════════════════════════════════════════════════
    // STATİK KATMANLARI HIZLI VE Z-INDEX UYUMLU OLUŞTUR
    // ══════════════════════════════════════════════════
    const baseCanvas = document.createElement('canvas');
    baseCanvas.width = targetW;
    baseCanvas.height = targetH;
    const baseCtx = baseCanvas.getContext('2d');
    baseCtx.imageSmoothingEnabled = true;
    baseCtx.imageSmoothingQuality = 'high';

    // 1. Arka plan rengi
    let customBg = window.getComputedStyle(canvasEl).backgroundColor;
    if (customBg && customBg !== 'rgba(0, 0, 0, 0)' && customBg !== 'transparent') {
        baseCtx.fillStyle = customBg;
        baseCtx.fillRect(0, 0, targetW, targetH);
    } else {
        baseCtx.fillStyle = '#1e293b';
        baseCtx.fillRect(0, 0, targetW, targetH);
    }

    const drawCoverSource = (ctx, src) => {
        const sw = src.naturalWidth || src.width || targetW;
        const sh = src.naturalHeight || src.height || targetH;
        if (!sw || !sh) return;
        const fitMode = window.photoFitMode || 'cover';
        if (fitMode === 'stretch') {
            ctx.drawImage(src, 0, 0, targetW, targetH);
        } else if (fitMode === 'contain') {
            const r = Math.min(targetW / sw, targetH / sh);
            const dw = sw * r, dh = sh * r;
            ctx.drawImage(src, (targetW - dw) * 0.5, (targetH - dh) * 0.5, dw, dh);
        } else {
            const sc = Math.max(targetW / sw, targetH / sh);
            const dw = sw * sc, dh = sh * sc;
            ctx.drawImage(src, (targetW - dw) * 0.5, (targetH - dh) * 0.5, dw, dh);
        }
    };

    // 2. Fotoğraf katmanı: Hedef boyuta esnetmeden cover/drawPhotoToTargetCanvas ile çiz
    const photoLayerEl = document.getElementById('photo-layer');
    const plInner = photoLayerEl ? (photoLayerEl.querySelector('.photo-inner-zoom') || photoLayerEl.querySelector('.photo-inner')) : null;
    const renderCanvas = (photoLayerEl && photoLayerEl.querySelector('.photo-render-canvas')) || document.querySelector('.photo-render-canvas');
    if (renderCanvas && renderCanvas.width > 0 && photoLayerEl && photoLayerEl.style.display !== 'none' && photoLayerEl.dataset.hiddenLayer !== 'true') {
        if (plInner && typeof window.drawPhotoToTargetCanvas === 'function') {
            const tempPhotoCvs = document.createElement('canvas');
            tempPhotoCvs.width = targetW;
            tempPhotoCvs.height = targetH;
            const pScale = parseFloat(photoLayerEl.dataset.zpScale || photoLayerEl.dataset.scale || 1);
            const pPanX = parseFloat(photoLayerEl.dataset.zpX || photoLayerEl.dataset.panX || 0);
            const pPanY = parseFloat(photoLayerEl.dataset.zpY || photoLayerEl.dataset.panY || 0);
            const pSlX = parseFloat(photoLayerEl.dataset.sliderX || 50);
            const pSlY = parseFloat(photoLayerEl.dataset.sliderY || 50);
            const prevExpScale = window.exportingScale;
            window.exportingScale = outputScale;
            try {
                window.drawPhotoToTargetCanvas(photoLayerEl, plInner, tempPhotoCvs, pScale, pPanX, pPanY, pSlX, pSlY);
                baseCtx.drawImage(tempPhotoCvs, 0, 0, targetW, targetH);
            } catch (e) {
                drawCoverSource(baseCtx, renderCanvas);
            } finally {
                window.exportingScale = prevExpScale;
            }
        } else {
            try { drawCoverSource(baseCtx, renderCanvas); } catch (e) {}
        }
    } else if (!photoLayerEl || (photoLayerEl.style.display !== 'none' && photoLayerEl.dataset.hiddenLayer !== 'true')) {
        let safeMasterImage = (typeof uploadedImgUrl !== 'undefined' ? uploadedImgUrl : null) || (typeof masterImageBase64 !== 'undefined' ? masterImageBase64 : null);
        if (safeMasterImage) {
            await new Promise(resolve => {
                const img = new Image();
                if (!safeMasterImage.startsWith('data:') && !safeMasterImage.startsWith('blob:')) img.crossOrigin = 'anonymous';
                const timer = setTimeout(resolve, 1500);
                img.onload = () => { clearTimeout(timer); try { drawCoverSource(baseCtx, img); } catch (e) {} resolve(); };
                img.onerror = () => { clearTimeout(timer); resolve(); };
                img.src = safeMasterImage;
            });
        }
    }

    const hasFgMask = !!(window.ForegroundMask && typeof window.ForegroundMask.isActive === 'function' && window.ForegroundMask.isActive());
    let fgBgSnapshot = null;
    if (hasFgMask) {
        try {
            fgBgSnapshot = document.createElement('canvas');
            fgBgSnapshot.width = targetW;
            fgBgSnapshot.height = targetH;
            fgBgSnapshot.getContext('2d').drawImage(baseCanvas, 0, 0);
        } catch (_) {}
    }

    const getVideoElZ = (el, fallback) => {
        if (!el) return fallback;
        const raw = el.dataset?.layerZIndex || el.style?.getPropertyValue?.('z-index') || el.style?.zIndex;
        const parsed = parseInt(raw, 10);
        if (el.id === 'elLogo') return Math.max(99999, !isNaN(parsed) ? parsed : 99999);
        return !isNaN(parsed) ? parsed : fallback;
    };

    const hasTemplates = !!canvasEl.querySelector('#canva-render-layer > *') || !!canvasEl.querySelector('.tb-image-frame');
    const hasBadges = Array.from(canvasEl.querySelectorAll('#ui-layer .canvas-el, #ui-layer .draggable, #canvas-container .custom-graphic-badge, #canvas-container .shape-el, #canvas-container .added-icon, #canvas-container .dco-wrap, #canvas-container .sat-measure-ribbon-callout, #canvas-container .other-callout-item, #tplOuterFrame')).some(el => {
        return el.style.display !== 'none' && el.style.visibility !== 'hidden' && el.style.opacity !== '0';
    });
    const hasCallouts = Array.from(canvasEl.querySelectorAll('.callout-wrap, .co-neon-block, .svg-callout')).some(el => {
        return el.style.display !== 'none' && el.style.visibility !== 'hidden';
    });
    const hasLogo = (() => {
        const l = canvasEl.querySelector('#elLogo');
        return !!(l && l.style.display !== 'none' && l.style.visibility !== 'hidden');
    })();
    const needsHtml2Canvas = hasTemplates || hasBadges || hasCallouts || hasLogo;
    const h2cScale = Math.min(2, Math.max(1, outputScale));

    const captureVideoH2CPass = async (filterFn = null) => {
        if (!needsHtml2Canvas || typeof html2canvas !== 'function') return null;
        const savedBg = canvasEl.style.backgroundColor;
        try {
            if (typeof window.healSvgElementIds === 'function') window.healSvgElementIds();
            canvasEl.style.setProperty('background-color', 'transparent', 'important');
            const h2cPromise = html2canvas(canvasEl, {
                width: currentW,
                height: currentH,
                scale: h2cScale,
                useCORS: true,
                allowTaint: false,
                imageTimeout: 4000,
                logging: false,
                backgroundColor: null,
                ignoreElements: (el) => {
                    if (isExportIgnoredElement(el)) return true;
                    return filterFn ? filterFn(el) : false;
                },
                onclone: (clonedDoc) => sanitizeExportClone(clonedDoc)
            });
            const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('html2canvas-timeout')), 6000));
            return await Promise.race([h2cPromise, timeoutPromise]);
        } catch (h2cErr) {
            console.warn("Hızlı sahne yakalama fallback:", h2cErr.message || h2cErr);
            return null;
        } finally {
            if (savedBg) canvasEl.style.setProperty('background-color', savedBg, 'important');
            else canvasEl.style.removeProperty('background-color');
        }
    };

    const hasLiveSaber = !!(saberApp && saberApp.view && saberApp.stage && (!saberView || saberView.style.display !== 'none'));
    const hasBackSaber = hasFgMask && hasLiveSaber && window.SaberEngine && typeof window.SaberEngine.hasBehindMaskItems === 'function' && window.SaberEngine.hasBehindMaskItems();

    let fgCutoutCanvas = null;
    let midVideoCanvas = null;
    let aboveSaberCanvas = null;

    if (!hasLiveSaber && typeof window.compositeContentLayersInZOrder === 'function') {
        try {
            await window.compositeContentLayersInZOrder({
                targetCtx: baseCtx,
                canvasEl,
                targetW,
                targetH,
                outputScale,
                currentW,
                currentH,
                supersamplingScale: h2cScale,
                isTransparent: false,
                bgColor: null,
                isTemplateMode: hasTemplates,
                fgBgSnapshot
            });
        } catch (compErr) {
            console.warn('[VideoExport] Z-order kompozit fallback:', compErr);
        }
    } else {
        // Saber canlı animasyonu varsa kare içi donma olmaması için Saber altı / kesik / Saber üstü katmanlarını önbelleğe al
        const cvsSaber = document.getElementById('saber-layer');
        const cvs3D = document.getElementById('three-d-layer');
        const zSaber = getVideoElZ(cvsSaber, 55);
        const z3D = getVideoElZ(cvs3D, 54);
        const cutoutZ = (window.ForegroundMask && window.ForegroundMask.FOREGROUND_Z_INDEX) || 18;
        const matchVidContentEl = (el) => (el.classList?.contains('canvas-el') || el.classList?.contains('draggable') || el.classList?.contains('callout-wrap') || el.classList?.contains('co-neon-block') || el.classList?.contains('tb-image-frame') || el.hasAttribute?.('data-layer-uid'))
            ? el
            : el.closest?.('.canvas-el, .draggable, .callout-wrap, .co-neon-block, .tb-image-frame, [data-layer-uid]');
        const isBehindVidDom = (el) => !!(el && ((el.dataset && el.dataset.behindMask === 'true') || getVideoElZ(el, 20) < cutoutZ));

        // 3a. Maske aktifse: maske arkasındaki 2D/3D/çizim ögelerini baseCanvas'a çiz, kesiti fgCutoutCanvas'a hazırla
        if (hasFgMask) {
            const h2cMaskBack = await captureVideoH2CPass((el) => {
                if (el.id === 'canvas-container' || el.id === 'ui-layer' || el.id === 'workArea' || el.classList?.contains('main-canvas')) return false;
                const cEl = matchVidContentEl(el);
                if (cEl) return !isBehindVidDom(cEl);
                return false;
            });
            if (h2cMaskBack) baseCtx.drawImage(h2cMaskBack, 0, 0, targetW, targetH);
            if (typeof window.redrawAllToContext === 'function') {
                window.redrawAllToContext(baseCtx, outputScale, { skipNeonStrokes: hasLiveSaber, depthFilter: 'back' });
            }
            if (typeof draw3DLayerToContext === 'function') draw3DLayerToContext(baseCtx, targetW, targetH, 'back');

            fgCutoutCanvas = document.createElement('canvas');
            fgCutoutCanvas.width = targetW;
            fgCutoutCanvas.height = targetH;
            const fgCtx = fgCutoutCanvas.getContext('2d');
            window.ForegroundMask.drawCutoutToContext(fgCtx, targetW, targetH, fgBgSnapshot);
        }

        // 3b. Saber altında kalan ön katmanlar (midVideoCanvas) + Saber üstünde kalanlar (aboveSaberCanvas)
        midVideoCanvas = document.createElement('canvas');
        midVideoCanvas.width = targetW;
        midVideoCanvas.height = targetH;
        const midCtx = midVideoCanvas.getContext('2d');

        if (typeof window.redrawAllToContext === 'function') {
            window.redrawAllToContext(midCtx, outputScale, hasFgMask ? { skipNeonStrokes: hasLiveSaber, depthFilter: 'front' } : { skipNeonStrokes: hasLiveSaber });
        } else {
            const drawCanvas = document.getElementById('draw-layer') || document.getElementById('drawCanvas');
            if (drawCanvas && drawCanvas.width > 0) {
                try { midCtx.drawImage(drawCanvas, 0, 0, targetW, targetH); } catch (e) {}
            }
        }
        if (z3D < zSaber && typeof draw3DLayerToContext === 'function') {
            draw3DLayerToContext(midCtx, targetW, targetH, hasFgMask ? 'front' : 'all');
        }
        const h2cBelow = await captureVideoH2CPass((el) => {
            if (el.id === 'canvas-container' || el.id === 'ui-layer' || el.id === 'workArea' || el.classList?.contains('main-canvas')) return false;
            const cEl = matchVidContentEl(el);
            if (cEl) {
                if (hasFgMask && isBehindVidDom(cEl)) return true;
                if (getVideoElZ(cEl, 20) >= zSaber) return true;
            }
            return false;
        });
        if (h2cBelow) midCtx.drawImage(h2cBelow, 0, 0, targetW, targetH);

        // Saber üzerindeki katmanlar (ör. z>=55 olan 3D, .callout-wrap z=500, #elLogo z=99999)
        const hasAboveDom = Array.from(canvasEl.querySelectorAll('.canvas-el, .draggable, .callout-wrap, .co-neon-block, .tb-image-frame, [data-layer-uid]'))
            .some(el => el.style.display !== 'none' && el.style.visibility !== 'hidden' && (!hasFgMask || !isBehindVidDom(el)) && getVideoElZ(el, 20) >= zSaber);
        if (hasAboveDom || z3D >= zSaber) {
            aboveSaberCanvas = document.createElement('canvas');
            aboveSaberCanvas.width = targetW;
            aboveSaberCanvas.height = targetH;
            const abvCtx = aboveSaberCanvas.getContext('2d');
            if (z3D >= zSaber && typeof draw3DLayerToContext === 'function') {
                draw3DLayerToContext(abvCtx, targetW, targetH, hasFgMask ? 'front' : 'all');
            }
            if (hasAboveDom) {
                const h2cAbove = await captureVideoH2CPass((el) => {
                    if (el.id === 'canvas-container' || el.id === 'ui-layer' || el.id === 'workArea' || el.classList?.contains('main-canvas')) return false;
                    const cEl = matchVidContentEl(el);
                    if (cEl) {
                        if (hasFgMask && isBehindVidDom(cEl)) return true;
                        if (getVideoElZ(cEl, 20) < zSaber) return true;
                    }
                    return false;
                });
                if (h2cAbove) abvCtx.drawImage(h2cAbove, 0, 0, targetW, targetH);
            }
        }

        // Saber PixiJS renderer'ını hedef video çözünürlüğüne ve parlama ölçeğine ayarla
        if (saberApp.renderer && saberApp.stage) {
            origSaberW = saberApp.renderer.width;
            origSaberH = saberApp.renderer.height;
            origSaberScaleX = saberApp.stage.scale ? saberApp.stage.scale.x : 1;
            origSaberScaleY = saberApp.stage.scale ? saberApp.stage.scale.y : 1;
            if (Math.abs(outputScale - 1) > 0.05 && window.SaberEngine && typeof window.SaberEngine.getAllItems === 'function') {
                window.SaberEngine.getAllItems().forEach(it => {
                    if (it && it.filter && typeof it.filter.distance === 'number') {
                        savedSaberGlowDistances.push({ filter: it.filter, distance: it.filter.distance });
                        it.filter.distance = Math.min(240, it.filter.distance * outputScale);
                    }
                    if (it && it.spillFilter && typeof it.spillFilter.distance === 'number') {
                        savedSaberGlowDistances.push({ filter: it.spillFilter, distance: it.spillFilter.distance });
                        it.spillFilter.distance = Math.min(300, it.spillFilter.distance * outputScale);
                    }
                });
            }
            try {
                saberApp.renderer.resize(targetW, targetH);
                if (saberApp.stage.scale) saberApp.stage.scale.set(outputScale || 1);
            } catch (_) {}
        }
    }

    // 5. Filigran / Watermark ekle
    if (typeof window.addWatermark === 'function') {
        const wmTarget = aboveSaberCanvas || baseCanvas;
        try { await window.addWatermark(wmTarget); } catch(e) {}
    }

    // Neon katmanını yeniden görünür yap (Tuval anında eski haline döner)
    if (saberView) saberView.style.visibility = 'visible';

    drawVideoFrameComposite = (targetCtx) => {
        targetCtx.imageSmoothingEnabled = true;
        targetCtx.imageSmoothingQuality = 'high';
        targetCtx.drawImage(baseCanvas, 0, 0, targetW, targetH);

        if (hasBackSaber && window.SaberEngine && typeof window.SaberEngine.setExportMaskFilter === 'function') {
            const backTok = window.SaberEngine.setExportMaskFilter('back');
            try {
                if (!backTok || backTok.matchCount > 0) {
                    saberApp.renderer.render(saberApp.stage);
                    targetCtx.drawImage(saberApp.view, 0, 0, targetW, targetH);
                }
            } finally {
                window.SaberEngine.restoreExportMaskFilter(backTok);
            }
        }

        if (fgCutoutCanvas) {
            targetCtx.drawImage(fgCutoutCanvas, 0, 0, targetW, targetH);
        }
        if (midVideoCanvas) {
            targetCtx.drawImage(midVideoCanvas, 0, 0, targetW, targetH);
        }

        if (hasLiveSaber) {
            if (hasBackSaber && window.SaberEngine && typeof window.SaberEngine.setExportMaskFilter === 'function') {
                const frontTok = window.SaberEngine.setExportMaskFilter('front');
                try {
                    saberApp.renderer.render(saberApp.stage);
                    targetCtx.drawImage(saberApp.view, 0, 0, targetW, targetH);
                } finally {
                    window.SaberEngine.restoreExportMaskFilter(frontTok);
                }
            } else {
                try {
                    saberApp.renderer.render(saberApp.stage);
                    targetCtx.drawImage(saberApp.view, 0, 0, targetW, targetH);
                } catch (_) {}
            }
        }

        if (aboveSaberCanvas) {
            targetCtx.drawImage(aboveSaberCanvas, 0, 0, targetW, targetH);
        }
    };

    // ══════════════════════════════════════════════════
    // 4. ARKA PLANDA VİDEO KAYIT DÖNGÜSÜ BAŞLATILIYOR
    // ══════════════════════════════════════════════════
    // Yüzen progress widget'ını göster
    updateVideoToastProgress(0, durationSeconds.toFixed(1));

    // Animasyon ticker'ı açık tut
    wasTickerStarted = saberApp && saberApp.ticker && saberApp.ticker.started;
    if (saberApp && saberApp.ticker && !saberApp.ticker.started) {
        saberApp.ticker.start();
    }

    // 5. KAYIT CANVAS'I VE MEDIARECORDER KURULUMU
    const recCanvas = document.createElement('canvas');
    recCanvas.width = targetW;
    recCanvas.height = targetH;
    recCtx = recCanvas.getContext('2d', { alpha: false });
    recCtx.imageSmoothingEnabled = true;
    recCtx.imageSmoothingQuality = 'high';

    // İlk kareyi hemen çiz (CaptureStream'in canlı video track başlatması için)
    drawVideoFrameComposite(recCtx);

    // Yüksek Kalite / Bitrate Hesaplama:
    // 1080p: ~15 Mbps, 2K: ~24 Mbps, 4K UHD: ~35-40 Mbps
    const totalPixels = targetW * targetH;
    const videoBitrate = Math.round(Math.min(40000000, Math.max(14000000, totalPixels * 4.5)));

    // captureStream(0): Manuel kare itme modu (W3C standardı) — requestFrame() ile birleştiğinde
    // Chromium/Edge ve düşük GPU'lu cihazlarda 0-byte video sorununu önler.
    stream = recCanvas.captureStream(0);
    _vTrack = stream.getVideoTracks ? stream.getVideoTracks()[0] : null;
    if (!_vTrack || typeof _vTrack.requestFrame !== 'function') {
        try { stream.getTracks().forEach(t => t.stop()); } catch (_) {}
        stream = recCanvas.captureStream(30);
        _vTrack = stream.getVideoTracks ? stream.getVideoTracks()[0] : null;
    }
    try {
        const recOpts = chosenMime ? { mimeType: chosenMime, videoBitsPerSecond: videoBitrate } : { videoBitsPerSecond: videoBitrate };
        recorder = new MediaRecorder(stream, recOpts);
    } catch(recInitErr) {
        console.warn("Seçilen yüksek bitrate ile başlatılamadı, alternatif deneniyor:", recInitErr);
        try {
            const fallbackOpts = chosenMime ? { mimeType: chosenMime, videoBitsPerSecond: 12000000 } : { videoBitsPerSecond: 12000000 };
            recorder = new MediaRecorder(stream, fallbackOpts);
        } catch(e2) {
            recorder = new MediaRecorder(stream);
        }
    }

    recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    // 6. ANİMASYON DÖNGÜSÜ VE KAYIT
    recorder.start();
    drawVideoFrameComposite(recCtx);
    if (_vTrack && typeof _vTrack.requestFrame === 'function') {
        try { _vTrack.requestFrame(); } catch (_) {}
    }
    } catch (prepareErr) {
        console.error("Video hazırlama hatası:", prepareErr);
        restoreVideoExportResources();
        window.isExportingVideo = false;
        if (saberView) saberView.style.visibility = 'visible';
        else {
            const sEl = document.getElementById('saber-layer');
            if (sEl) sEl.style.visibility = 'visible';
        }
        finishVideoToastError("Video hazırlığı sırasında hata oluştu: " + (prepareErr.message || prepareErr));
        return;
    }
    const startTs = performance.now();
    let animId = null;
    let timerId = null;

    return new Promise((resolve) => {
        const cleanup = () => {
            restoreVideoExportResources();
            window.isExportingVideo = false;
            if (saberView) saberView.style.visibility = 'visible';
            if (animId) cancelAnimationFrame(animId);
            if (timerId) clearTimeout(timerId);
            if (saberApp && saberApp.ticker && !wasTickerStarted) {
                saberApp.ticker.stop();
            }
            if (stream) {
                try { stream.getTracks().forEach(t => t.stop()); } catch(_) {}
            }
        };

        recorder.onerror = (e) => {
            console.error("MediaRecorder hata verdi:", e);
            cleanup();
            finishVideoToastError("Video kaydı sırasında bir hata oluştu.");
            resolve();
        };

        recorder.onstop = () => {
            cleanup();

            try {
                const actualMime = recorder.mimeType || chosenMime || 'video/webm';
                const blob = new Blob(chunks, { type: actualMime });
                console.log(`🎬 Video kaydı tamamlandı! Boyut: ${(blob.size / 1024).toFixed(1)} KB, MIME: ${actualMime}, Parça: ${chunks.length}`);

                if (!blob || blob.size < 1024) {
                    if (!options._retriedWebm && (!chosenMime || chosenMime !== 'video/webm;codecs=vp8')) {
                        console.warn('[VideoExport] İlk video akışı boş/geçersiz döndü (' + (blob ? blob.size : 0) + ' B), WebM (VP8) formatı ile yeniden deneniyor...');
                        resolve(exportAnimatedVideo(Object.assign({}, options, { forceMime: 'video/webm;codecs=vp8', _retriedWebm: true })));
                        return;
                    }
                    console.error("Video blob boyutu 0! (" + (blob ? blob.size : 0) + " B)");
                    finishVideoToastError("Video verisi oluşturulamadı. Lütfen tekrar deneyin.");
                    resolve();
                    return;
                }

                const isMp4 = actualMime.toLowerCase().includes('mp4');
                const ext = isMp4 ? 'mp4' : 'webm';
                const fmtSafe = formatName.replace(/[^a-z0-9]/gi, '-').toLowerCase();
                const filename = `emlak-studiom-animasyon-${fmtSafe}-${targetW}x${targetH}.${ext}`;
                const sizeMb = (blob.size / (1024 * 1024)).toFixed(1);

                const url = URL.createObjectURL(blob);

                // 1. Otomatik indirmeyi tetikle
                const a = document.createElement('a');
                a.href = url;
                a.download = filename;
                a.style.display = 'none';
                document.body.appendChild(a);
                a.click();
                setTimeout(() => {
                    if (a.parentNode) a.parentNode.removeChild(a);
                }, 2000);

                // 2. Yüzen widget'ı başarı durumuna geçir (Kullanıcı dilerse 'Hemen İndir' butonuna da basabilir)
                finishVideoToastSuccess(filename, sizeMb, url);
            } catch(err) {
                console.error("Video dosya oluşturma hatası:", err);
                finishVideoToastError("Video oluşturulurken hata: " + (err.message || err));
            }
            resolve();
        };

        let frameTick = 0;
        let stopping = false;
        const minFramesForValidVideo = Math.max(8, Math.round(Math.min(20, (durationMs / 1000) * 6)));
        function renderFrame(now) {
            const elapsed = now - startTs;
            if (elapsed >= durationMs && frameTick >= minFramesForValidVideo) {
                if (!stopping && recorder.state === 'recording') {
                    stopping = true;
                    // Son kareyi it ve requestData() çağırmadan doğrudan stop() ile tamponu temiz kapat
                    // (Chromium captureStream(0) üzerinde requestData() çağrısı 5-byte boş başlık üretebiliyor)
                    if (_vTrack && typeof _vTrack.requestFrame === 'function') {
                        try { _vTrack.requestFrame(); } catch (_) {}
                    }
                    setTimeout(() => {
                        try {
                            if (recorder && recorder.state === 'recording') recorder.stop();
                        } catch (_) {}
                    }, 120);
                }
                return;
            }
            if (elapsed >= durationMs + 6000) {
                if (!stopping && recorder.state === 'recording') {
                    stopping = true;
                    setTimeout(() => {
                        try {
                            if (recorder && recorder.state === 'recording') recorder.stop();
                        } catch (_) {}
                    }, 120);
                }
                return;
            }

            // 1. Z-index uyumlu statik ve canlı Saber kompozitini çiz
            drawVideoFrameComposite(recCtx);
            // Statik sahnelerde Chromium encoder'ı canlı tutmak için görünmez köşe mikro piksel güncellemesi
            recCtx.fillStyle = (frameTick++ % 2 === 0) ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.03)';
            recCtx.fillRect(0, 0, 2, 2);
            if (_vTrack && typeof _vTrack.requestFrame === 'function') {
                try { _vTrack.requestFrame(); } catch (_) {}
            }

            // 3. Yüzen toast ilerleme durumunu güncelle
            const pct = Math.min(99, Math.round((elapsed / durationMs) * 100));
            const remainingSec = Math.max(0, ((durationMs - elapsed) / 1000)).toFixed(1);
            updateVideoToastProgress(pct, remainingSec);

            // 4. Sonraki kare (arka planda sekme gizliyse setTimeout fallback ile devam eder)
            if (document.hidden) {
                timerId = setTimeout(() => renderFrame(performance.now()), 33);
            } else {
                animId = requestAnimationFrame(renderFrame);
            }
        }

        if (document.hidden) {
            timerId = setTimeout(() => renderFrame(performance.now()), 33);
        } else {
            animId = requestAnimationFrame(renderFrame);
        }
    });
}
// Global erişim için window üzerine bağlama
window.exportAnimatedVideo = exportAnimatedVideo;
window.closeVideoToast = closeVideoToast;
