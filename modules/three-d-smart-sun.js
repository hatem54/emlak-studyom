/**
 * modules/three-d-smart-sun.js
 * Görseldeki gerçek güneş / ana ışık kaynağını ve gölge yönünü client-side piksel analiziyle tespit ederek
 * Three.js 3D sahne ışığını ve zemin gölge açısını gerçek fotoğrafla otomatik hizalar.
 */
(function (window) {
    'use strict';

    let lastAutoAlignedPhotoKey = '';
    let userManuallyCustomizedSun = false;
    let userCustomizedShadow = false;
    let isSmartModeActive = false;
    let pendingAlignPromise = null;

    function clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    /**
     * Tuvaldeki aktif fotoğraf kaynağını çözer (#photo-layer, uploadedImgUrl veya diğer foto kapsayıcıları).
     */
    function resolveActivePhotoSource() {
        if (window.uploadedImgUrl && typeof window.uploadedImgUrl === 'string') {
            return { url: window.uploadedImgUrl, key: window.uploadedImgUrl.slice(0, 128) };
        }
        const photoLayer = document.getElementById('photo-layer');
        if (photoLayer) {
            const renderCvs = photoLayer.querySelector('canvas');
            if (renderCvs && renderCvs.width > 0 && renderCvs.height > 0) {
                return { element: renderCvs, key: 'canvas:' + renderCvs.width + 'x' + renderCvs.height };
            }
            const childImg = photoLayer.querySelector('img');
            if (childImg && childImg.src) {
                return { url: childImg.src, key: childImg.src.slice(0, 128) };
            }
            const rawBg = (photoLayer.style && photoLayer.style.backgroundImage && photoLayer.style.backgroundImage !== 'none')
                ? photoLayer.style.backgroundImage
                : (photoLayer.dataset && photoLayer.dataset.savedBg ? photoLayer.dataset.savedBg : '');
            if (rawBg && rawBg !== 'none') {
                const cleanUrl = rawBg.replace(/^url\(['"]?/, '').replace(/['"]?\)$/, '');
                if (cleanUrl) return { url: cleanUrl, key: cleanUrl.slice(0, 128) };
            }
        }
        const webglCvs = document.getElementById('webgl-photo-canvas');
        if (webglCvs && webglCvs.width > 0 && webglCvs.height > 0) {
            return { element: webglCvs, key: 'webgl:' + webglCvs.width + 'x' + webglCvs.height };
        }
        const container = document.getElementById('canvas-container');
        if (container && container.style && container.style.backgroundImage && container.style.backgroundImage !== 'none') {
            const cleanUrl = container.style.backgroundImage.replace(/^url\(['"]?/, '').replace(/['"]?\)$/, '');
            if (cleanUrl) return { url: cleanUrl, key: cleanUrl.slice(0, 128) };
        }
        return null;
    }

    function loadDrawableFromSource(srcInfo) {
        return new Promise((resolve) => {
            if (!srcInfo) return resolve(null);
            if (srcInfo.element) return resolve(srcInfo.element);
            if (!srcInfo.url) return resolve(null);

            const img = new Image();
            if (!srcInfo.url.startsWith('data:') && !srcInfo.url.startsWith('blob:')) {
                img.crossOrigin = 'anonymous';
            }
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = srcInfo.url;
        });
    }

    /**
     * Fotoğraf piksellerinden güneş/parlama odağını, sol-sağ aydınlanma dengesini ve keskinliğini çıkarır.
     */
    function analyzeDrawablePixels(drawable) {
        const W = 120;
        const H = 72;
        const cvs = document.createElement('canvas');
        cvs.width = W;
        cvs.height = H;
        const ctx = cvs.getContext('2d', { willReadFrequently: true });
        if (!ctx) return null;

        try {
            ctx.drawImage(drawable, 0, 0, W, H);
            const data = ctx.getImageData(0, 0, W, H).data;

            let maxScore = 0;
            const scores = new Float32Array(W * H);
            const lums = new Float32Array(W * H);

            let topLeftSum = 0, topRightSum = 0, topLeftCount = 0, topRightCount = 0;
            let midLeftSum = 0, midRightSum = 0, midLeftCount = 0, midRightCount = 0;
            let totalLum = 0;

            for (let y = 0; y < H; y++) {
                const ny = y / (H - 1);
                // Güneş/pencere genellikle üst %62 alanda yer alır; alt kısımdaki beyaz araç/zemin parlaması baskılanır
                const heightWeight = ny < 0.42 ? 1.45 : (ny < 0.65 ? 1.05 : 0.35);

                for (let x = 0; x < W; x++) {
                    const idx = y * W + x;
                    const p = idx * 4;
                    const r = data[p];
                    const g = data[p + 1];
                    const b = data[p + 2];

                    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                    lums[idx] = lum;
                    totalLum += lum;

                    // Güneş/sıcak parlama skoru: yüksek parlaklık + güneş/su parıltısı doygunluk sıcaklığı
                    const warmBonus = Math.max(0, (r - b) * 0.45 + (r + g * 0.5 - b * 1.5) * 0.2);
                    const coreBoost = lum > 220 ? Math.pow((lum - 210) / 45, 2) * 55 : 0;
                    const s = (lum + warmBonus + coreBoost) * heightWeight;
                    scores[idx] = s;
                    if (s > maxScore) maxScore = s;

                    const isRight = x >= W * 0.5;
                    if (ny < 0.55) {
                        if (isRight) { topRightSum += lum; topRightCount++; }
                        else { topLeftSum += lum; topLeftCount++; }
                    } else {
                        if (isRight) { midRightSum += lum; midRightCount++; }
                        else { midLeftSum += lum; midLeftCount++; }
                    }
                }
            }

            const meanLum = totalLum / (W * H);

            // En parlak kümelenmenin ağırlıklı merkezini hesapla (tek piksel gürültüsüne dirençli)
            const threshold = maxScore * 0.78;
            let sumW = 0, sumX = 0, sumY = 0, clusterCount = 0;
            for (let y = 0; y < H; y++) {
                for (let x = 0; x < W; x++) {
                    const idx = y * W + x;
                    const sc = scores[idx];
                    if (sc >= threshold && lums[idx] >= 165) {
                        const w = Math.pow((sc - threshold) + 1, 1.3);
                        sumW += w;
                        sumX += x * w;
                        sumY += y * w;
                        clusterCount++;
                    }
                }
            }

            const avgTopL = topLeftSum / Math.max(1, topLeftCount);
            const avgTopR = topRightSum / Math.max(1, topRightCount);
            const avgMidL = midLeftSum / Math.max(1, midLeftCount);
            const avgMidR = midRightSum / Math.max(1, midRightCount);

            // Yatay parlaklık eğimi (sağ - sol farkı)
            const lrBias = clamp(((avgTopR - avgTopL) * 0.7 + (avgMidR - avgMidL) * 0.3) / 48, -0.85, 0.85);
            const avgTop = (avgTopL + avgTopR) * 0.5;
            const avgMid = (avgMidL + avgMidR) * 0.5;

            let nx = 0.5 + lrBias * 0.42;
            let ny = 0.18;
            let directness = clamp(Math.abs(lrBias) * 0.75 + 0.25, 0.2, 1.0);

            if (sumW > 0 && clusterCount >= 2) {
                const peakNx = (sumX / sumW) / (W - 1);
                const peakNy = (sumY / sumW) / (H - 1);
                // Eğer parıltı kümesi çok yaygın ve düz gökyüzü gibiyse (küme oranı > %22), yatay eğimle harmanla
                const spreadRatio = clusterCount / (W * H);
                const blendPeak = spreadRatio > 0.22 ? 0.55 : 0.85;
                nx = peakNx * blendPeak + (0.5 + lrBias * 0.42) * (1 - blendPeak);
                ny = Math.min(0.48, peakNy);
                const contrastBoost = clamp((maxScore - meanLum) / 180, 0.25, 1.0);
                directness = clamp(contrastBoost * 0.7 + (1 - spreadRatio) * 0.3, 0.25, 1.0);
            }

            const isOutdoorHorizon = (avgTop - avgMid) > 10 || ny < 0.38;

            return {
                nx: clamp(nx, 0.04, 0.96),
                ny: clamp(ny, 0.04, 0.48),
                lrBias,
                directness,
                meanLum,
                isOutdoorHorizon
            };
        } catch (err) {
            return null;
        }
    }

    /**
     * Algılanan fotoğraf ışığını 3D sahne dünya koordinatlarına (sunPosX, sunPosY, sunPosZ) dönüştürür.
     */
    function mapSampleToSunState(sample, groundNormal) {
        const container = document.getElementById('canvas-container');
        const cw = container ? (parseFloat(container.style.width) || container.offsetWidth || 1920) : 1920;
        const ch = container ? (parseFloat(container.style.height) || container.offsetHeight || 1080) : 1080;
        const aspect = cw / Math.max(1, ch);

        const halfH = 352; // PerspectiveCamera(45deg) @ z=850 yarı görüş yüksekliği
        const halfW = halfH * aspect;

        const u = (sample.nx - 0.5) * 2; // -1 (sol) .. +1 (sağ)
        const v = (0.5 - sample.ny) * 2; // +1 (üst) .. -1 (alt)

        // Yatay açıyı dengeli tutarak yan yana harflerin gölgelerinin birbirini kapatmasını engelle
        const sunPosX = Math.round(clamp(u * halfW * 0.74, -850, 850));
        const sunPosY = Math.round(clamp(Math.max(280, v * halfH * 1.32 + 220), 260, 940));

        const n = groundNormal || { x: 0, y: 0, z: 1 };
        const isTiltedTerrain = Math.abs(n.y) > 0.22 || Math.abs(n.x) > 0.22;

        let sunPosZ;
        if (isTiltedTerrain) {
            // Perspektif zemin düzlemlerinde gerçek ufuk güneşi ögelerin gerisinde (-Z) konumlanır;
            // böylece gölge ön-yan tarafa (fotoğraftaki gerçek yöne) doğru uzar.
            sunPosZ = -Math.round(clamp(160 + (1 - sample.ny) * 180, 140, 340));
            // Güneşin daima gölge düzleminin üst/ön yarımküresinde (FrontSide) kalmasını garanti et
            const rXY = Math.hypot(sunPosX, sunPosY);
            const dotXY = sunPosX * n.x + sunPosY * n.y;
            const nz = Math.abs(n.z) > 0.05 ? n.z : 0.35;
            if (dotXY + sunPosZ * nz < 0.28 * Math.hypot(rXY, sunPosZ)) {
                const minAllowedZ = Math.ceil((0.32 * rXY - dotXY) / nz);
                sunPosZ = Math.round(clamp(Math.max(sunPosZ, minAllowedZ), -320, 460));
            }
        } else {
            // Düz/dikey sahnede ShadowMaterial FrontSide (+Z) baktığı için güneşin ön üst yarımkürede kalması şarttır
            sunPosZ = Math.round(clamp(320 - (0.5 - sample.ny) * 120, 220, 480));
        }

        const shadowOpacity = Math.round(clamp(0.28 + sample.directness * 0.16, 0.28, 0.44) * 100) / 100;
        const shadowSoftness = Math.round(clamp(3.5 - sample.directness * 2.0, 1.5, 3.5) * 2) / 2;
        const lightIntensity = Math.round(clamp(1.25 + sample.directness * 0.35, 1.2, 1.65) * 10) / 10;

        return {
            sunPosX,
            sunPosY,
            sunPosZ,
            shadowOpacity,
            shadowSoftness,
            lightIntensity
        };
    }

    function applySunStateToEngine(sunCfg, opts = {}) {
        const eng = window.ThreeDEngine;
        if (!eng || !eng.state) return false;

        if (typeof eng.setSunPosition === 'function') {
            eng.setSunPosition(sunCfg.sunPosX, sunCfg.sunPosY, sunCfg.sunPosZ);
        } else {
            eng.state.sunPosX = sunCfg.sunPosX;
            eng.state.sunPosY = sunCfg.sunPosY;
            eng.state.sunPosZ = sunCfg.sunPosZ;
        }

        const curShadowOp = parseFloat(eng.state.shadowOpacity) || 0;
        const shadowLockedByUser = !!(userCustomizedShadow || eng.state._shadowCustomized);
        // Kullanıcı gölgeyi elle kapattıysa (0%) veya ayarladıysa otomatik senkronizasyon gölgeyi tekrar açmasın
        if (opts.forceShadow || (!shadowLockedByUser && curShadowOp > 0.02)) {
            if (typeof eng.setShadowOpacity === 'function') {
                eng.setShadowOpacity(Math.round(sunCfg.shadowOpacity * 100), { fromSmartSun: true });
            }
        }
        if (typeof eng.setShadowSoftness === 'function') {
            eng.setShadowSoftness(sunCfg.shadowSoftness);
        }
        if (opts.forceIntensity && typeof eng.setLightIntensity === 'function') {
            eng.setLightIntensity(sunCfg.lightIntensity);
        }
        // Güneş arkadan geliyorsa (sunPosZ < 0) ön yüzün karanlıkta kalmasını önle
        if (sunCfg.sunPosZ < 0 && typeof eng.setFrontFillIntensity === 'function') {
            const curFill = parseFloat(eng.state.frontFillIntensity);
            if (isNaN(curFill) || curFill <= 0.45) {
                eng.setFrontFillIntensity(58);
            }
        }
        return true;
    }

    async function autoAlign(opts = {}) {
        if (pendingAlignPromise) return pendingAlignPromise;

        pendingAlignPromise = (async () => {
            const eng = window.ThreeDEngine;
            if (!eng || !eng.state) return null;

            const srcInfo = resolveActivePhotoSource();
            if (!srcInfo) {
                if (opts.showToast && window.showToast) {
                    window.showToast('Akıllı güneş için önce arka plan fotoğrafı yükleyin', 'info');
                }
                return null;
            }

            const drawable = await loadDrawableFromSource(srcInfo);
            if (!drawable) {
                if (opts.showToast && window.showToast) {
                    window.showToast('Fotoğraf ışık analizi okunamadı', 'warning');
                }
                return null;
            }

            const sample = analyzeDrawablePixels(drawable);
            if (!sample) return null;

            // Dış mekan / arazi fotoğrafı algılandığında zemin gölge düzlemini yatay araziye oturt
            if (typeof eng.setShadowSurfaceMode === 'function') {
                const curMode = eng.state.shadowSurfaceMode || 'auto';
                if (curMode === 'auto' || (opts.force && curMode !== 'wall')) {
                    eng.setShadowSurfaceMode(sample.isOutdoorHorizon ? 'floor' : 'wall', { silent: true, skipSunRecalib: true });
                }
            }

            const groundNormal = (typeof eng.getShadowPlaneNormal === 'function')
                ? eng.getShadowPlaneNormal()
                : { x: 0, y: 0, z: 1 };

            const sunCfg = mapSampleToSunState(sample, groundNormal);
            // Arka plan fotoğrafı yüklenirken kullanıcı manuel güneş/gölge ayarı yaptıysa üzerine yazma
            if (!opts.force && userManuallyCustomizedSun) {
                return null;
            }
            if (opts.force) {
                userCustomizedShadow = false;
                if (eng.state) eng.state._shadowCustomized = false;
            }
            applySunStateToEngine(sunCfg, {
                forceShadow: !!opts.force,
                forceIntensity: !!opts.force
            });

            lastAutoAlignedPhotoKey = srcInfo.key;
            isSmartModeActive = true;
            if (opts.force) userManuallyCustomizedSun = false;

            if (opts.showToast && window.showToast) {
                const dirLabel = sunCfg.sunPosX > 90 ? 'Sağ Üst' : (sunCfg.sunPosX < -90 ? 'Sol Üst' : 'Tepe');
                window.showToast(`Güneş ve gölge fotoğrafa göre (${dirLabel}) hizalandı`, 'success');
            }
            return sunCfg;
        })();

        try {
            return await pendingAlignPromise;
        } finally {
            pendingAlignPromise = null;
        }
    }

    /**
     * 3D sahne açıldığında fotoğraf değiştiyse veya henüz kullanıcı müdahalesi yoksa otomatik hizalar.
     */
    async function autoAlignIfNeeded() {
        const srcInfo = resolveActivePhotoSource();
        if (!srcInfo) return null;
        if (userManuallyCustomizedSun && lastAutoAlignedPhotoKey === srcInfo.key) return null;
        if (lastAutoAlignedPhotoKey === srcInfo.key && isSmartModeActive) return null;

        userManuallyCustomizedSun = false;
        return await autoAlign({ showToast: false, force: false });
    }

    /**
     * 4 Köşe perspektifi veya zemin eğimi güncellendiğinde akıllı güneş aktifse derinliği (Z) günceller.
     */
    async function recalibrateDepthForPlane() {
        if (!isSmartModeActive || userManuallyCustomizedSun) return null;
        return await autoAlign({ showToast: false, force: false });
    }

    function markManualOverride() {
        userManuallyCustomizedSun = true;
        isSmartModeActive = false;
    }

    function markShadowCustomized() {
        userCustomizedShadow = true;
    }

    function resetShadowOverride() {
        userCustomizedShadow = false;
    }

    function resetAutoTrack() {
        lastAutoAlignedPhotoKey = '';
        userManuallyCustomizedSun = false;
        isSmartModeActive = false;
    }

    window.ThreeDSmartSun = {
        autoAlign,
        autoAlignIfNeeded,
        recalibrateDepthForPlane,
        markManualOverride,
        markShadowCustomized,
        resetShadowOverride,
        resetAutoTrack,
        isAutoActive: () => isSmartModeActive && !userManuallyCustomizedSun
    };
})(window);
