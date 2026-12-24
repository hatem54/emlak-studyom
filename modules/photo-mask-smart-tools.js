/**
 * ============================================================================
 * EMLAK STÜDYOM - FOTOĞRAF YEREL MASKE AKILLI AI & KENAR ARAÇLARI
 * modules/photo-mask-smart-tools.js
 * ============================================================================
 * Yazı & Font sekmesindeki RMBG-1.4 Nesne Yakala, Akıllı Fırça, Kenar İtme,
 * Boşluk Doldur ve Ön Plan Maskesinden Aktar yeteneklerini Fotoğraf sekmesindeki
 * bölgesel düzenleme katmanlarına taşır.
 */
(function (window) {
    'use strict';

    let _cachedAnalysis = null;
    let _busyCount = 0;

    function _getLivePhotoSource() {
        return window._globalNativeImg ||
            (document.getElementById('photo-layer') && document.getElementById('photo-layer')._nativeImg) ||
            (window.WebGLPhotoEngine && window.WebGLPhotoEngine.currentImage) ||
            null;
    }

    function _getContainerSize() {
        const cc = document.getElementById('canvas-container');
        const cw = cc ? (parseInt(cc.style.width, 10) || cc.offsetWidth || 1920) : 1920;
        const ch = cc ? (parseInt(cc.style.height, 10) || cc.offsetHeight || 1080) : 1080;
        return { cw: Math.max(16, cw), ch: Math.max(16, ch) };
    }

    /**
     * Tuvaldeki görünür fotoğraf kadrajını (cover + zoom/pan dahil) 1:1 kapsayan anlık tuval üretir.
     */
    function buildContainerSnapshotCanvas(maxSide = 1024) {
        const src = _getLivePhotoSource();
        if (!src) return null;
        const sw = src.naturalWidth || src.videoWidth || src.width || 0;
        const sh = src.naturalHeight || src.videoHeight || src.height || 0;
        if (sw <= 0 || sh <= 0) return null;

        const { cw, ch } = _getContainerSize();
        const scale = Math.min(1, maxSide / Math.max(cw, ch));
        const outW = Math.max(16, Math.round(cw * scale));
        const outH = Math.max(16, Math.round(ch * scale));

        const cvs = document.createElement('canvas');
        cvs.width = outW;
        cvs.height = outH;
        const ctx = cvs.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        const pl = document.getElementById('photo-layer') || document.querySelector('.photo-panel');
        const zpScale = pl ? (parseFloat(pl.dataset.zpScale) || 1) : 1;
        const zpX = pl ? (parseFloat(pl.dataset.zpX) || 0) : 0;
        const zpY = pl ? (parseFloat(pl.dataset.zpY) || 0) : 0;

        const coverRatio = Math.max(outW / sw, outH / sh);
        const drawW = sw * coverRatio * zpScale;
        const drawH = sh * coverRatio * zpScale;
        const dx = (outW - drawW) / 2 + zpX * (outW / cw);
        const dy = (outH - drawH) / 2 + zpY * (outH / ch);

        ctx.drawImage(src, dx, dy, drawW, drawH);
        return cvs;
    }

    function _getAnalysisData() {
        const src = _getLivePhotoSource();
        if (!src) return null;
        const { cw, ch } = _getContainerSize();
        const pl = document.getElementById('photo-layer') || document.querySelector('.photo-panel');
        const zpKey = pl ? `${pl.dataset.zpScale || 1}_${pl.dataset.zpX || 0}_${pl.dataset.zpY || 0}` : '1_0_0';
        const key = `${src.src || 'img'}_${src.naturalWidth || src.width}x${src.naturalHeight || src.height}_${cw}x${ch}_${zpKey}`;

        if (_cachedAnalysis && _cachedAnalysis.key === key) {
            return _cachedAnalysis;
        }

        const snap = buildContainerSnapshotCanvas(960);
        if (!snap) return null;

        const w = snap.width;
        const h = snap.height;
        const rgba = snap.getContext('2d').getImageData(0, 0, w, h).data;
        const lum = new Float32Array(w * h);
        const grad = new Float32Array(w * h);

        for (let i = 0; i < w * h; i++) {
            const p = i * 4;
            lum[i] = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
        }
        for (let y = 1; y < h - 1; y++) {
            const row = y * w;
            for (let x = 1; x < w - 1; x++) {
                const idx = row + x;
                const gx = -lum[idx - w - 1] - 2 * lum[idx - 1] - lum[idx + w - 1] + lum[idx - w + 1] + 2 * lum[idx + 1] + lum[idx + w + 1];
                const gy = -lum[idx - w - 1] - 2 * lum[idx - w] - lum[idx - w + 1] + lum[idx + w - 1] + 2 * lum[idx + w] + lum[idx + w + 1];
                grad[idx] = Math.min(255, Math.hypot(gx, gy) * 0.25);
            }
        }

        _cachedAnalysis = { key, w, h, rgba, grad };
        return _cachedAnalysis;
    }

    function _binaryBufferToRedCanvas(buf, w, h) {
        const tmp = document.createElement('canvas');
        tmp.width = w;
        tmp.height = h;
        const tCtx = tmp.getContext('2d');
        const imgData = tCtx.createImageData(w, h);
        const d = imgData.data;
        for (let i = 0; i < w * h; i++) {
            const v = buf[i];
            if (v > 0) {
                const p = i * 4;
                d[p] = 255;
                d[p + 1] = 0;
                d[p + 2] = 0;
                d[p + 3] = v;
            }
        }
        tCtx.putImageData(imgData, 0, 0);
        return tmp;
    }

    function _syncAiFromRaw(manager, mask) {
        if (!manager || !mask) return;
        manager.ensureMaskCanvases(mask);
        if (mask.brushFeather && mask.brushFeather > 0.02) {
            manager.applyFeatherToMask(mask);
        } else if (mask.aiMaskCanvas && mask.rawMaskCanvas) {
            const aCtx = mask.aiMaskCanvas.getContext('2d');
            aCtx.clearRect(0, 0, mask.aiMaskCanvas.width, mask.aiMaskCanvas.height);
            aCtx.drawImage(mask.rawMaskCanvas, 0, 0);
        }
        mask._pixelRev = (mask._pixelRev || 0) + 1;
    }

    function _applyMaskBuffer(manager, mask, buf, bw, bh, mode) {
        if (!manager || !mask || !buf) return false;
        manager.ensureMaskCanvases(mask);
        const raw = mask.rawMaskCanvas;
        const rCtx = raw.getContext('2d');
        const srcCvs = _binaryBufferToRedCanvas(buf, bw, bh);

        rCtx.save();
        if (mode === 'replace') {
            rCtx.clearRect(0, 0, raw.width, raw.height);
            rCtx.globalCompositeOperation = 'source-over';
        } else if (mode === 'erase') {
            rCtx.globalCompositeOperation = 'destination-out';
        } else {
            rCtx.globalCompositeOperation = 'source-over';
        }
        rCtx.imageSmoothingEnabled = true;
        rCtx.imageSmoothingQuality = 'high';
        rCtx.drawImage(srcCvs, 0, 0, raw.width, raw.height);
        rCtx.restore();

        _syncAiFromRaw(manager, mask);
        manager.notifyChange();
        manager.renderSvg();
        return true;
    }

    function _setBusy(isBusy, labelText) {
        _busyCount = Math.max(0, _busyCount + (isBusy ? 1 : -1));
        const active = _busyCount > 0;
        const statusBox = document.getElementById('maskActiveStatusBox');
        const statusText = document.getElementById('maskActiveStatusText');
        if (active && statusBox && statusText && labelText) {
            statusBox.style.display = 'flex';
            statusText.textContent = labelText;
        }
        ['maskToolSmartObjectBtn', 'maskToolSubjectBtn', 'maskToolPersonBtn'].forEach(id => {
            const btn = document.getElementById(id);
            if (btn) btn.classList.toggle('is-ai-busy', active);
        });
    }

    /**
     * Ana Öge & Kişi Yakala için RMBG-1.4 yapay zeka segmentasyonu çalıştırır.
     */
    async function runAiAutoMask(manager, mask, aiType) {
        if (!manager || !mask) return false;
        const snap = buildContainerSnapshotCanvas(1024);
        if (!snap) return false;

        if (!window.ForegroundAiSegmenter || typeof window.ForegroundAiSegmenter.segmentFullAI !== 'function') {
            return false;
        }

        _setBusy(true, aiType === 'person' ? 'Yapay zeka özneyi tarıyor...' : 'Yapay zeka ana ögeyi ayrıştırıyor...');
        try {
            if (typeof window.ForegroundAiSegmenter.warmup === 'function') {
                window.ForegroundAiSegmenter.warmup();
            }
            const res = await window.ForegroundAiSegmenter.segmentFullAI(snap, snap.width, snap.height, 28);
            if (res && res.mask && manager.masks.includes(mask)) {
                _applyMaskBuffer(manager, mask, res.mask, res.width, res.height, 'replace');
                if (aiType === 'person' && typeof window.showToast === 'function') {
                    window.showToast('Belirli bir kişiyi tek başına seçmek için Nesne Yakala ile üzerine tıklayabilirsiniz.', 'info');
                }
                return true;
            }
        } catch (_) {
            return false;
        } finally {
            _setBusy(false);
            manager.updateToolButtons();
        }
        return false;
    }

    /**
     * Nesne Yakala: Tek tık (segmentPointAI) veya kutu seçimi (segmentBoxAI) ile
     * fotoğraftaki herhangi bir kişi/nesneyi bölgesel maske olarak çıkarır.
     */
    function _smartSubtractPointInMask(manager, mask, nx, ny) {
        const ad = _getAnalysisData();
        if (!ad || !mask || !mask.rawMaskCanvas) return false;
        const { w, h, rgba, grad } = ad;
        const mCvs = document.createElement('canvas');
        mCvs.width = w;
        mCvs.height = h;
        mCvs.getContext('2d').drawImage(mask.rawMaskCanvas, 0, 0, w, h);
        const curData = mCvs.getImageData(0, 0, w, h).data;

        let sx = Math.max(0, Math.min(w - 1, Math.round(nx * (w - 1))));
        let sy = Math.max(0, Math.min(h - 1, Math.round(ny * (h - 1))));
        if (curData[(sy * w + sx) * 4 + 3] <= 8) {
            let found = false;
            for (let r = 1; r <= 7 && !found; r++) {
                for (let oy = -r; oy <= r && !found; oy++) {
                    for (let ox = -r; ox <= r && !found; ox++) {
                        const tx = sx + ox, ty = sy + oy;
                        if (tx >= 0 && tx < w && ty >= 0 && ty < h && curData[(ty * w + tx) * 4 + 3] > 8) {
                            sx = tx; sy = ty; found = true;
                        }
                    }
                }
            }
            if (!found) return false;
        }

        const cIdx = (sy * w + sx) * 4;
        const sr = rgba[cIdx], sg = rgba[cIdx + 1], sb = rgba[cIdx + 2];
        const maxDistSq = 34 * 34 * 2.2;
        const edgeBarrier = 24;
        const outMask = new Uint8Array(w * h);
        const visited = new Uint8Array(w * h);
        const q = new Int32Array(w * h);
        let head = 0, tail = 0;
        const startIdx = sy * w + sx;
        visited[startIdx] = 1;
        outMask[startIdx] = 255;
        q[tail++] = startIdx;

        while (head < tail) {
            const cur = q[head++];
            const cx = cur % w;
            const cy = (cur / w) | 0;
            const cp = cur * 4;
            const cr = rgba[cp], cg = rgba[cp + 1], cb = rgba[cp + 2];
            const nbrs = [cx > 0 ? cur - 1 : -1, cx < w - 1 ? cur + 1 : -1, cy > 0 ? cur - w : -1, cy < h - 1 ? cur + w : -1];
            for (let k = 0; k < 4; k++) {
                const ni = nbrs[k];
                if (ni < 0 || visited[ni]) continue;
                visited[ni] = 1;
                if (curData[ni * 4 + 3] <= 8) continue;
                const np = ni * 4;
                const nr = rgba[np], ng = rgba[np + 1], nb = rgba[np + 2];
                const dStep = (cr - nr) * (cr - nr) + (cg - ng) * (cg - ng) + (cb - nb) * (cb - nb);
                if (grad[ni] > edgeBarrier && dStep > maxDistSq * 0.30) continue;
                const dSeed = (sr - nr) * (sr - nr) + (sg - ng) * (sg - ng) + (sb - nb) * (sb - nb);
                if (dSeed <= maxDistSq || dStep <= maxDistSq * 0.12) {
                    outMask[ni] = 255;
                    q[tail++] = ni;
                }
            }
        }
        _applyMaskBuffer(manager, mask, outMask, w, h, 'erase');
        return true;
    }

    async function runSmartObjectAtBox(manager, mask, b0, b1, rw, rh) {
        if (!manager || !mask || !b0 || !b1) return false;
        const snap = buildContainerSnapshotCanvas(1024);
        if (!snap) return false;

        const pxDist = Math.hypot((b1.x - b0.x) * rw, (b1.y - b0.y) * rh);
        const opMode = mask.brushMode === 'erase' ? 'erase' : 'paint';
        if (opMode === 'erase' && pxDist < 8) {
            if (_smartSubtractPointInMask(manager, mask, b1.x, b1.y)) {
                mask._isPendingSmartMask = false;
                if (typeof manager.finishSmartObjectCapture === 'function') {
                    manager.finishSmartObjectCapture(mask);
                }
                return true;
            }
        }
        let res = null;

        _setBusy(true, 'Nesne yapay zeka ile ayrıştırılıyor...');
        try {
            if (window.ForegroundAiSegmenter) {
                if (typeof window.ForegroundAiSegmenter.warmup === 'function') {
                    window.ForegroundAiSegmenter.warmup();
                }
                try {
                    if (pxDist < 8 && typeof window.ForegroundAiSegmenter.segmentPointAI === 'function') {
                        res = await window.ForegroundAiSegmenter.segmentPointAI(snap, b1.x, b1.y, snap.width, snap.height, 28);
                    } else if (typeof window.ForegroundAiSegmenter.segmentBoxAI === 'function') {
                        res = await window.ForegroundAiSegmenter.segmentBoxAI(snap, b0, b1, snap.width, snap.height, 28);
                    }
                } catch (_) {
                    res = null;
                }

                if (!res && typeof window.ForegroundAiSegmenter.segmentPoint === 'function') {
                    const ad = _getAnalysisData();
                    if (ad) {
                        const cx = pxDist < 8 ? b1.x : (b0.x + b1.x) * 0.5;
                        const cy = pxDist < 8 ? b1.y : (b0.y + b1.y) * 0.5;
                        res = window.ForegroundAiSegmenter.segmentPoint(ad, cx, cy, 28);
                    }
                }
            }

            if (res && res.mask && manager.masks.includes(mask)) {
                _applyMaskBuffer(manager, mask, res.mask, res.width, res.height, opMode);
                mask._isPendingSmartMask = false;
                if (typeof manager.finishSmartObjectCapture === 'function') {
                    manager.finishSmartObjectCapture(mask);
                }
                return true;
            }
            if (typeof window.showToast === 'function') {
                window.showToast('Bu noktada belirgin bir nesne ayrıştırılamadı. Etrafına kutu çizmeyi deneyin.', 'warning');
            }
        } finally {
            _setBusy(false);
            manager.updateToolButtons();
        }
        return false;
    }

    /**
     * 60fps RGB-Kenar Uyumlu Akıllı Fırça adımı.
     */
    function paintSmartBrush(manager, mask, nx, ny, rw, rh, strokePalette) {
        if (!manager || !mask || !window.ForegroundAiSegmenter || typeof window.ForegroundAiSegmenter.paintSmartBrushStep !== 'function') {
            return false;
        }
        const ad = _getAnalysisData();
        if (!ad) return false;
        manager.ensureMaskCanvases(mask);
        const raw = mask.rawMaskCanvas;
        if (!raw || !raw.width || !raw.height) return false;
        const rawW = raw.width;
        const rawH = raw.height;
        const screenW = Math.max(1, rw || rawW);
        // Ekran (CSS) pikselindeki fırça yarıçapını rawMaskCanvas piksel çapına birebir dönüştür
        const rawBrushDiameter = Math.max(10, Math.round(((mask.brushSize || 40) / screenW) * rawW * 2));
        const isErase = mask.brushMode === 'erase';
        const changed = window.ForegroundAiSegmenter.paintSmartBrushStep(
            ad,
            raw,
            nx,
            ny,
            rawBrushDiameter,
            rawW,
            rawH,
            28,
            isErase,
            strokePalette
        );
        if (changed) {
            _syncAiFromRaw(manager, mask);
        }
        return changed;
    }

    /**
     * Kenar İtme: Maske sınırını fare hareketiyle içeri veya dışarı kaydırır.
     */
    function pushMaskEdge(manager, mask, u0, v0, u1, v1, rw) {
        if (!manager || !mask || !window.ForegroundMaskEditor || typeof window.ForegroundMaskEditor.pushEdgeSegment !== 'function') {
            return false;
        }
        manager.ensureMaskCanvases(mask);
        const raw = mask.rawMaskCanvas;
        const radiusPx = Math.max(8, Math.round(((mask.brushSize || 40) / Math.max(1, rw)) * raw.width * 0.65));
        const changed = window.ForegroundMaskEditor.pushEdgeSegment(raw, u0, v0, u1, v1, radiusPx);
        if (changed) {
            _syncAiFromRaw(manager, mask);
        }
        return changed;
    }

    /**
     * Boşluk Doldur: Maske içindeki kapalı delikleri dıştan flood-fill ile temizce kapatır.
     */
    function fillMaskHoles(manager, mask) {
        if (!manager || !mask) return false;
        manager.ensureMaskCanvases(mask);
        const raw = mask.rawMaskCanvas;
        const w = raw.width;
        const h = raw.height;
        const rCtx = raw.getContext('2d');
        const img = rCtx.getImageData(0, 0, w, h);
        const d = img.data;
        const n = w * h;

        const fg = new Uint8Array(n);
        let totalFg = 0;
        for (let i = 0; i < n; i++) {
            if (d[i * 4 + 3] > 120) {
                fg[i] = 1;
                totalFg++;
            }
        }
        if (totalFg === 0) return false;

        const outside = new Uint8Array(n);
        const q = new Int32Array(n);
        let head = 0, tail = 0;
        const pushIdx = (idx) => {
            if (!fg[idx] && !outside[idx]) {
                outside[idx] = 1;
                q[tail++] = idx;
            }
        };

        for (let x = 0; x < w; x++) {
            pushIdx(x);
            pushIdx((h - 1) * w + x);
        }
        for (let y = 0; y < h; y++) {
            pushIdx(y * w);
            pushIdx(y * w + (w - 1));
        }

        while (head < tail) {
            const cur = q[head++];
            const cx = cur % w;
            const cy = (cur / w) | 0;
            if (cx > 0) pushIdx(cur - 1);
            if (cx < w - 1) pushIdx(cur + 1);
            if (cy > 0) pushIdx(cur - w);
            if (cy < h - 1) pushIdx(cur + w);
        }

        let filled = 0;
        for (let i = 0; i < n; i++) {
            if (!fg[i] && !outside[i]) {
                const p = i * 4;
                d[p] = 255;
                d[p + 1] = 0;
                d[p + 2] = 0;
                d[p + 3] = 255;
                filled++;
            }
        }

        if (filled > 0) {
            rCtx.putImageData(img, 0, 0);
            _syncAiFromRaw(manager, mask);
            manager.notifyChange();
            manager.renderSvg();
        }
        return filled > 0;
    }

    /**
     * Yazı & Font -> Ön Plan Maskesi seçimini Fotoğraf Yerel Maskeleme'ye katman olarak aktarır.
     */
    function importFromForegroundMask(manager) {
        if (!manager) return false;
        const fg = window.ForegroundMask;
        if (!fg || typeof fg.isActive !== 'function' || !fg.isActive() || typeof fg.getMaskForContainer !== 'function') {
            if (typeof window.showToast === 'function') {
                window.showToast('Ön Plan Maskesinde henüz aktarılacak aktif bir seçim yok.', 'warning');
            }
            return false;
        }

        const { cw, ch } = _getContainerSize();
        const srcCvs = fg.getMaskForContainer(cw, ch);
        if (!srcCvs) {
            if (typeof window.showToast === 'function') {
                window.showToast('Ön Plan Maskesi verisi alınamadı.', 'warning');
            }
            return false;
        }

        if (typeof fg.finishSelection === 'function') {
            fg.finishSelection();
        }
        if (window.CloneStamp && window.CloneStamp.isActive) {
            window.CloneStamp.deactivate();
        }

        const rawCvs = document.createElement('canvas');
        rawCvs.width = cw;
        rawCvs.height = ch;
        rawCvs.getContext('2d').drawImage(srcCvs, 0, 0, cw, ch);

        const aiCvs = document.createElement('canvas');
        aiCvs.width = cw;
        aiCvs.height = ch;
        aiCvs.getContext('2d').drawImage(rawCvs, 0, 0, cw, ch);

        const id = 'brush_' + Date.now();
        const count = manager.masks.filter(m => m.type === 'brush').length + 1;
        const newMask = {
            id,
            type: 'brush',
            name: 'Ön Plan Maskesi ' + count,
            active: true,
            showOverlay: true,
            aiMaskCanvas: aiCvs,
            rawMaskCanvas: rawCvs,
            brushMode: 'paint',
            brushSubTool: 'brush',
            brushSize: 40,
            brushFeather: 0,
            settings: {
                exposure: 0,
                temp: 0,
                highlights: 0,
                shadows: 0,
                saturate: 1.0,
                amount: 1.0,
                sharpness: 0,
                dehaze: 0,
                invert: false
            }
        };

        manager.panelsCollapsed = false;
        manager.masks.push(newMask);
        manager.selectMask(newMask.id);
        if (typeof window.showToast === 'function') {
            window.showToast('Ön Plan Maskesi bölgesel düzenleme katmanı olarak aktarıldı.', 'success');
        }
        return true;
    }

    window.PhotoMaskSmartTools = {
        buildContainerSnapshotCanvas,
        runAiAutoMask,
        runSmartObjectAtBox,
        paintSmartBrush,
        pushMaskEdge,
        fillMaskHoles,
        importFromForegroundMask
    };
})(window);
