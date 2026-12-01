/**
 * Ön Plan Maskesi — Sessiz Arka Plan AI (RMBG-1.4 Web Worker) + 60fps Akıllı Fırça Motoru
 * - Uygulama açıldıktan sonra rölantide sessizce Web Worker içinde RMBG-1.4 modelini hazırlar.
 * - Nesne Yakala (Kutu / Tıklama) ve Akıllı Bina işlemlerinde gerçek derin öğrenme dekupesi yapar.
 * - Akıllı Fırça'da 60fps sıfır gecikmeli RGB-kenar boyaması sunar.
 * @module foreground-ai-segmenter
 */
(function () {
    'use strict';

    const MODEL_INPUT_SIZE = 1024;
    const statusListeners = new Set();

    let worker = null;
    let workerState = 'idle'; // 'idle' | 'loading' | 'ready' | 'error'
    let statusMessage = 'Akıllı Seçim Hazır · Nesneye tıklayın, fırçalayın veya kutu çizin';
    let reqCounter = 0;
    const pendingReqs = new Map();

    function _emitStatus(st, msg) {
        workerState = st;
        statusMessage = msg;
        statusListeners.forEach((cb) => {
            try { cb(st, msg); } catch (_) { }
        });
    }

    function _ensureWorker() {
        if (worker) return worker;
        if (workerState === 'error') return null;
        try {
            worker = new Worker('modules/foreground-ai-worker.js?v=440', { type: 'module' });
            workerState = 'loading';

            worker.addEventListener('message', (e) => {
                const msg = e.data || {};
                if (msg.type === 'PROGRESS') {
                    const pct = msg.percent || 0;
                    _emitStatus('loading', `Yapay Zeka arka planda hazırlanıyor %${pct}`);
                } else if (msg.type === 'READY') {
                    _emitStatus('ready', 'Yapay Zeka Hazır · Nesneyi kutu içine alın veya tıklayın');
                } else if (msg.type === 'INIT_ERROR') {
                    _emitStatus('error', 'Akıllı Seçim Hazır · Nesneye tıklayın veya kutu çizin');
                } else if (msg.type === 'RESULT') {
                    const entry = pendingReqs.get(msg.reqId);
                    if (entry) {
                        pendingReqs.delete(msg.reqId);
                        entry.resolve({
                            alpha: new Uint8Array(msg.alphaBuffer),
                            size: msg.size || MODEL_INPUT_SIZE
                        });
                    }
                } else if (msg.type === 'RUN_ERROR') {
                    const entry = pendingReqs.get(msg.reqId);
                    if (entry) {
                        pendingReqs.delete(msg.reqId);
                        entry.reject(new Error(msg.message || 'AI hatası'));
                    }
                }
            });

            worker.addEventListener('error', () => {
                _emitStatus('error', 'Akıllı Seçim Hazır · Nesneye tıklayın veya kutu çizin');
                pendingReqs.forEach((entry) => entry.reject(new Error('Worker başlatılamadı')));
                pendingReqs.clear();
            });

            worker.postMessage({ type: 'INIT' });
            return worker;
        } catch (_) {
            workerState = 'error';
            return null;
        }
    }

    function _runWorkerOnCrop(sourceEl, cU0, cV0, cU1, cV1) {
        const w = _ensureWorker();
        if (!w) return Promise.reject(new Error('Worker yok'));

        const srcW = sourceEl.naturalWidth || sourceEl.width || MODEL_INPUT_SIZE;
        const srcH = sourceEl.naturalHeight || sourceEl.height || MODEL_INPUT_SIZE;
        const sx = Math.max(0, Math.round(cU0 * srcW));
        const sy = Math.max(0, Math.round(cV0 * srcH));
        const sw = Math.max(4, Math.min(srcW - sx, Math.round((cU1 - cU0) * srcW)));
        const sh = Math.max(4, Math.min(srcH - sy, Math.round((cV1 - cV0) * srcH)));

        const cvs = document.createElement('canvas');
        cvs.width = MODEL_INPUT_SIZE;
        cvs.height = MODEL_INPUT_SIZE;
        const ctx = cvs.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(sourceEl, sx, sy, sw, sh, 0, 0, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE);
        const rgba = ctx.getImageData(0, 0, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE).data;
        const copyBuf = rgba.buffer.slice(0);

        return new Promise((resolve, reject) => {
            const reqId = ++reqCounter;
            pendingReqs.set(reqId, { resolve, reject });
            w.postMessage({ type: 'RUN', reqId, rgbaBuffer: copyBuf }, [copyBuf]);
        });
    }

    function _applySensitivityCurve(val, sensitivity) {
        const sensNorm = Math.max(0.05, Math.min(1, (sensitivity || 28) / 80));
        // Keskin geçiş eğrisi: yalnızca 1-2px antialias bırakır, yarı saydam haleyi yok eder
        const mid = Math.round(166 - sensNorm * 92);
        const low = Math.max(2, mid - 7);
        const high = Math.min(253, mid + 7);
        if (val <= low) return 0;
        if (val >= high) return 255;
        return Math.round(((val - low) / (high - low)) * 255);
    }

    /**
     * Kutu İçi Gerçek AI Dekupe (RMBG-1.4 Worker)
     */
    async function segmentBoxAI(sourceEl, b0, b1, outW, outH, sensitivity) {
        if (!sourceEl) return null;
        const minU = Math.max(0, Math.min(1, Math.min(b0.x, b1.x)));
        const maxU = Math.max(0, Math.min(1, Math.max(b0.x, b1.x)));
        const minV = Math.max(0, Math.min(1, Math.min(b0.y, b1.y)));
        const maxV = Math.max(0, Math.min(1, Math.max(b0.y, b1.y)));
        const bw = maxU - minU;
        const bh = maxV - minV;
        if (bw < 0.01 || bh < 0.01) return null;

        // Modelin nesneyi bağlamıyla net tanıması için küçük kutularda daha geniş dış çevre payı ver
        const padU = Math.max(0.06, bw * 0.35);
        const padV = Math.max(0.06, bh * 0.35);
        const cU0 = Math.max(0, minU - padU);
        const cU1 = Math.min(1, maxU + padU);
        const cV0 = Math.max(0, minV - padV);
        const cV1 = Math.min(1, maxV + padV);
        const cW = Math.max(1e-4, cU1 - cU0);
        const cH = Math.max(1e-4, cV1 - cV0);

        const { alpha, size } = await _runWorkerOnCrop(sourceEl, cU0, cV0, cU1, cV1);

        // Kullanıcının çizdiği kutunun dışındaki komşu nesneleri yumuşak sınırla dışla
        const clipMarginU = bw * 0.04;
        const clipMarginV = bh * 0.04;
        const x0 = Math.max(0, Math.floor((minU - clipMarginU) * (outW - 1)));
        const x1 = Math.min(outW - 1, Math.ceil((maxU + clipMarginU) * (outW - 1)));
        const y0 = Math.max(0, Math.floor((minV - clipMarginV) * (outH - 1)));
        const y1 = Math.min(outH - 1, Math.ceil((maxV + clipMarginV) * (outH - 1)));

        const runThresholdPass = (softBoost) => {
            const outMask = new Uint8Array(outW * outH);
            let fgPixels = 0;
            const effSens = softBoost ? Math.min(80, (sensitivity || 28) + 42) : sensitivity;

            for (let y = y0; y <= y1; y++) {
                const v = y / Math.max(1, outH - 1);
                const my = Math.max(0, Math.min(size - 1, Math.round(((v - cV0) / cH) * (size - 1))));
                const mRow = my * size;
                const outRow = y * outW;
                for (let x = x0; x <= x1; x++) {
                    const u = x / Math.max(1, outW - 1);
                    const mx = Math.max(0, Math.min(size - 1, Math.round(((u - cU0) / cW) * (size - 1))));
                    const rawA = alpha[mRow + mx];
                    const mapped = softBoost
                        ? (rawA >= 42 ? Math.min(255, Math.round(((rawA - 36) / 140) * 255)) : 0)
                        : _applySensitivityCurve(rawA, effSens);
                    if (mapped > 0) {
                        outMask[outRow + x] = mapped;
                        if (mapped > 64) fgPixels++;
                    }
                }
            }
            return { outMask, fgPixels };
        };

        let pass = runThresholdPass(false);
        if (pass.fgPixels < 24) {
            pass = runThresholdPass(true);
        }

        if (pass.fgPixels < 12) return null;
        return { mask: pass.outMask, width: outW, height: outH };
    }

    async function _extractPointWindow(sourceEl, u, v, win, outW, outH, sensitivity) {
        let cU0 = Math.max(0, Math.min(1 - win, u - win * 0.5));
        let cV0 = Math.max(0, Math.min(1 - win, v - win * 0.5));
        let cU1 = Math.min(1, cU0 + win);
        let cV1 = Math.min(1, cV0 + win);
        const cW = Math.max(1e-4, cU1 - cU0);
        const cH = Math.max(1e-4, cV1 - cV0);

        const { alpha, size } = await _runWorkerOnCrop(sourceEl, cU0, cV0, cU1, cV1);

        const clickMx = Math.max(0, Math.min(size - 1, Math.round(((u - cU0) / cW) * (size - 1))));
        const clickMy = Math.max(0, Math.min(size - 1, Math.round(((v - cV0) / cH) * (size - 1))));

        const gSize = 256;
        const grid = new Uint8Array(gSize * gSize);
        const scaleG = size / gSize;
        const seedGate = win <= 0.25 ? 42 : 60;
        for (let gy = 0; gy < gSize; gy++) {
            const sy = Math.min(size - 1, Math.round(gy * scaleG));
            for (let gx = 0; gx < gSize; gx++) {
                const sx = Math.min(size - 1, Math.round(gx * scaleG));
                if (alpha[sy * size + sx] > seedGate) {
                    grid[gy * gSize + gx] = 1;
                }
            }
        }

        const bridged = new Uint8Array(gSize * gSize);
        for (let gy = 0; gy < gSize; gy++) {
            for (let gx = 0; gx < gSize; gx++) {
                if (!grid[gy * gSize + gx]) continue;
                for (let oy = -2; oy <= 2; oy++) {
                    const ny = gy + oy;
                    if (ny < 0 || ny >= gSize) continue;
                    for (let ox = -2; ox <= 2; ox++) {
                        const nx = gx + ox;
                        if (nx >= 0 && nx < gSize) bridged[ny * gSize + nx] = 1;
                    }
                }
            }
        }

        let seedGx = Math.max(0, Math.min(gSize - 1, Math.round((clickMx / size) * (gSize - 1))));
        let seedGy = Math.max(0, Math.min(gSize - 1, Math.round((clickMy / size) * (gSize - 1))));
        if (!bridged[seedGy * gSize + seedGx]) {
            let found = false;
            for (let r = 1; r <= 7 && !found; r++) {
                for (let oy = -r; oy <= r && !found; oy++) {
                    for (let ox = -r; ox <= r && !found; ox++) {
                        const nx = seedGx + ox, ny = seedGy + oy;
                        if (nx >= 0 && nx < gSize && ny >= 0 && ny < gSize && bridged[ny * gSize + nx]) {
                            seedGx = nx;
                            seedGy = ny;
                            found = true;
                        }
                    }
                }
            }
            if (!found) return null;
        }

        const keepComp = new Uint8Array(gSize * gSize);
        const q = new Int32Array(gSize * gSize);
        let head = 0, tail = 0;
        const startIdx = seedGy * gSize + seedGx;
        keepComp[startIdx] = 1;
        q[tail++] = startIdx;

        let touchL = false, touchR = false, touchT = false, touchB = false;
        while (head < tail) {
            const cur = q[head++];
            const cx = cur % gSize;
            const cy = (cur / gSize) | 0;
            if (cx <= 2 && cU0 > 0.01) touchL = true;
            if (cx >= gSize - 3 && cU1 < 0.99) touchR = true;
            if (cy <= 2 && cV0 > 0.01) touchT = true;
            if (cy >= gSize - 3 && cV1 < 0.99) touchB = true;

            if (cx > 0 && bridged[cur - 1] && !keepComp[cur - 1]) { keepComp[cur - 1] = 1; q[tail++] = cur - 1; }
            if (cx < gSize - 1 && bridged[cur + 1] && !keepComp[cur + 1]) { keepComp[cur + 1] = 1; q[tail++] = cur + 1; }
            if (cy > 0 && bridged[cur - gSize] && !keepComp[cur - gSize]) { keepComp[cur - gSize] = 1; q[tail++] = cur - gSize; }
            if (cy < gSize - 1 && bridged[cur + gSize] && !keepComp[cur + gSize]) { keepComp[cur + gSize] = 1; q[tail++] = cur + gSize; }
        }

        const outMask = new Uint8Array(outW * outH);
        const x0 = Math.max(0, Math.floor(cU0 * (outW - 1)));
        const x1 = Math.min(outW - 1, Math.ceil(cU1 * (outW - 1)));
        const y0 = Math.max(0, Math.floor(cV0 * (outH - 1)));
        const y1 = Math.min(outH - 1, Math.ceil(cV1 * (outH - 1)));
        let fgCount = 0;

        for (let y = y0; y <= y1; y++) {
            const vNorm = y / Math.max(1, outH - 1);
            const relV = (vNorm - cV0) / cH;
            const gy = Math.max(0, Math.min(gSize - 1, Math.round(relV * (gSize - 1))));
            const my = Math.max(0, Math.min(size - 1, Math.round(relV * (size - 1))));
            const outRow = y * outW;
            const mRow = my * size;
            const gRow = gy * gSize;

            for (let x = x0; x <= x1; x++) {
                const uNorm = x / Math.max(1, outW - 1);
                const relU = (uNorm - cU0) / cW;
                const gx = Math.max(0, Math.min(gSize - 1, Math.round(relU * (gSize - 1))));
                if (!keepComp[gRow + gx]) continue;

                const mx = Math.max(0, Math.min(size - 1, Math.round(relU * (size - 1))));
                const mapped = _applySensitivityCurve(alpha[mRow + mx], sensitivity);
                if (mapped > 0) {
                    outMask[outRow + x] = mapped;
                    if (mapped > 80) fgCount++;
                }
            }
        }

        if (fgCount < 16) return null;
        return {
            mask: outMask,
            width: outW,
            height: outH,
            clipped: (touchL && touchR) || (touchT && touchB)
        };
    }

    /**
     * Tek Tıklamayla Çoklu Nesne Yakalama:
     * Önce tıklanan nesneye dar (%38) odaklanır (böylece 2., 3. yan nesneler büyük nesnenin gölgesinde kalmaz);
     * nesne pencereden taşacak kadar büyükse otomatik geniş (%76) pencereye geçer.
     */
    async function segmentPointAI(sourceEl, u, v, outW, outH, sensitivity) {
        if (!sourceEl) return null;
        const tight = await _extractPointWindow(sourceEl, u, v, 0.38, outW, outH, sensitivity);
        if (tight && !tight.clipped) {
            return { mask: tight.mask, width: outW, height: outH };
        }
        const micro = await _extractPointWindow(sourceEl, u, v, 0.20, outW, outH, Math.min(80, (sensitivity || 28) + 28));
        if (micro && !micro.clipped) {
            return { mask: micro.mask, width: outW, height: outH };
        }
        const wide = await _extractPointWindow(sourceEl, u, v, 0.76, outW, outH, sensitivity);
        if (wide) {
            return { mask: wide.mask, width: outW, height: outH };
        }
        return (tight || micro) ? { mask: (tight || micro).mask, width: outW, height: outH } : null;
    }

    /**
     * Tam Sahne Ana Nesne / Bina Dekupesi (RMBG-1.4 Worker)
     */
    async function segmentFullAI(sourceEl, outW, outH, sensitivity) {
        if (!sourceEl) return null;
        const { alpha, size } = await _runWorkerOnCrop(sourceEl, 0, 0, 1, 1);
        const outMask = new Uint8Array(outW * outH);
        let fgCount = 0;
        for (let y = 0; y < outH; y++) {
            const my = Math.min(size - 1, Math.round((y / Math.max(1, outH - 1)) * (size - 1)));
            const mRow = my * size;
            const outRow = y * outW;
            for (let x = 0; x < outW; x++) {
                const mx = Math.min(size - 1, Math.round((x / Math.max(1, outW - 1)) * (size - 1)));
                const mapped = _applySensitivityCurve(alpha[mRow + mx], sensitivity);
                if (mapped > 0) {
                    outMask[outRow + x] = mapped;
                    if (mapped > 80) fgCount++;
                }
            }
        }
        if (fgCount < 20) return null;
        return { mask: outMask, width: outW, height: outH };
    }

    // =========================================================================
    // YEREL ANLIK YEDEK & 60FPS CANLI AKILLI FIRÇA MOTORU
    // =========================================================================
    function _colorDistSq(r1, g1, b1, r2, g2, b2) {
        const dr = r1 - r2;
        const dg = g1 - g2;
        const db = b1 - b2;
        return dr * dr + dg * dg + db * db;
    }

    function segmentPoint(ad, nx, ny, sensitivity) {
        if (!ad || !ad.rgba || !ad.grad) return null;
        const { w, h, rgba, grad } = ad;
        const n = w * h;
        const sx = Math.max(1, Math.min(w - 2, Math.round(nx * (w - 1))));
        const sy = Math.max(1, Math.min(h - 2, Math.round(ny * (h - 1))));

        const scIdx = (sy * w + sx) * 4;
        const seedR = rgba[scIdx], seedG = rgba[scIdx + 1], seedB = rgba[scIdx + 2];
        const sensNorm = Math.max(0.05, Math.min(1, (sensitivity || 28) / 100));
        const maxDistSq = Math.pow(20 + sensNorm * 82, 2);
        const stepDistSq = Math.pow(13 + sensNorm * 34, 2);
        const edgeBarrier = 15 + (1 - sensNorm) * 28;
        const maxRadiusSq = Math.pow(Math.round(Math.max(w, h) * (0.28 + sensNorm * 0.42)), 2);

        const visited = new Uint8Array(n);
        const outMask = new Uint8Array(n);
        const queue = new Int32Array(n);
        let head = 0, tail = 0;

        const startIdx = sy * w + sx;
        visited[startIdx] = 1;
        outMask[startIdx] = 255;
        queue[tail++] = startIdx;

        while (head < tail) {
            const cur = queue[head++];
            const cx = cur % w;
            const cy = (cur / w) | 0;
            const cp = cur * 4;
            const cr = rgba[cp], cg = rgba[cp + 1], cb = rgba[cp + 2];
            const neighbors = [cx > 0 ? cur - 1 : -1, cx < w - 1 ? cur + 1 : -1, cy > 0 ? cur - w : -1, cy < h - 1 ? cur + w : -1];

            for (let k = 0; k < 4; k++) {
                const ni = neighbors[k];
                if (ni < 0 || visited[ni]) continue;
                visited[ni] = 1;
                const dx0 = (ni % w) - sx;
                const dy0 = ((ni / w) | 0) - sy;
                if (dx0 * dx0 + dy0 * dy0 > maxRadiusSq) continue;
                if (grad[ni] > edgeBarrier) continue;
                const np = ni * 4;
                const nr = rgba[np], ng = rgba[np + 1], nb = rgba[np + 2];
                if (_colorDistSq(cr, cg, cb, nr, ng, nb) > stepDistSq) continue;
                if (_colorDistSq(seedR, seedG, seedB, nr, ng, nb) > maxDistSq) continue;
                outMask[ni] = 255;
                queue[tail++] = ni;
            }
        }
        return { mask: outMask, width: w, height: h };
    }

    function paintSmartBrushStep(ad, rawCanvas, nx, ny, brushSizePx, rw, rh, sensitivity, isErase, strokePalette) {
        if (!ad || !ad.rgba || !ad.grad || !rawCanvas) return false;
        const rawCtx = rawCanvas.getContext('2d');
        if (!rawCtx) return false;

        const { w: aw, h: ah, rgba, grad } = ad;
        const ax = Math.max(0, Math.min(aw - 1, Math.round(nx * (aw - 1))));
        const ay = Math.max(0, Math.min(ah - 1, Math.round(ny * (ah - 1))));

        const rRadRaw = Math.max(5, Math.round(brushSizePx * 0.5));
        const rRadAd = Math.max(3, Math.round(rRadRaw * Math.max(aw / rw, ah / rh) * 1.15));
        const rRadAdSq = rRadAd * rRadAd;
        const directCoreSq = Math.max(2.2, Math.pow(Math.max(1.5, rRadAd * 0.24), 2));

        const cIdx = (ay * aw + ax) * 4;
        const tipR = rgba[cIdx], tipG = rgba[cIdx + 1], tipB = rgba[cIdx + 2];

        const palette = Array.isArray(strokePalette) ? strokePalette : [];
        if (palette.length === 0) {
            palette.push({ r: tipR, g: tipG, b: tipB });
        } else if (grad[ay * aw + ax] < 38) {
            let hasClose = false;
            for (let i = 0; i < palette.length; i++) {
                if (_colorDistSq(tipR, tipG, tipB, palette[i].r, palette[i].g, palette[i].b) < 260) {
                    hasClose = true;
                    break;
                }
            }
            if (!hasClose) {
                if (palette.length >= 4) palette.shift();
                palette.push({ r: tipR, g: tipG, b: tipB });
            }
        }

        const sensNorm = Math.max(0.05, Math.min(1, (sensitivity || 28) / 100));
        const maxTipDistSq = Math.pow(20 + sensNorm * 68, 2);
        const stepDistSq = Math.pow(14 + sensNorm * 32, 2);
        const edgeBarrier = 15 + (1 - sensNorm) * 28;

        const bx0 = Math.max(0, ax - rRadAd);
        const bx1 = Math.min(aw - 1, ax + rRadAd);
        const by0 = Math.max(0, ay - rRadAd);
        const by1 = Math.min(ah - 1, ay + rRadAd);
        const lw = bx1 - bx0 + 1;
        const lh = by1 - by0 + 1;

        const visited = new Uint8Array(lw * lh);
        const selected = new Uint8Array(lw * lh);
        const q = new Int32Array(lw * lh);
        let head = 0, tail = 0;

        const startLx = ax - bx0;
        const startLy = ay - by0;
        const startLIdx = startLy * lw + startLx;
        visited[startLIdx] = 1;
        selected[startLIdx] = 1;
        q[tail++] = startLIdx;

        while (head < tail) {
            const cur = q[head++];
            const lx = cur % lw;
            const ly = (cur / lw) | 0;
            const cp = ((by0 + ly) * aw + (bx0 + lx)) * 4;
            const cr = rgba[cp], cg = rgba[cp + 1], cb = rgba[cp + 2];
            const dirs = [lx > 0 ? cur - 1 : -1, lx < lw - 1 ? cur + 1 : -1, ly > 0 ? cur - lw : -1, ly < lh - 1 ? cur + lw : -1];

            for (let k = 0; k < 4; k++) {
                const nLIdx = dirs[k];
                if (nLIdx < 0 || visited[nLIdx]) continue;
                visited[nLIdx] = 1;

                const nlx = nLIdx % lw;
                const nly = (nLIdx / lw) | 0;
                const dx = nlx - startLx;
                const dy = nly - startLy;
                const rSq = dx * dx + dy * dy;
                if (rSq > rRadAdSq) continue;

                const nIdx = (by0 + nly) * aw + (bx0 + nlx);
                const np = nIdx * 4;
                const nr = rgba[np], ng = rgba[np + 1], nb = rgba[np + 2];
                const isDirectCore = rSq <= directCoreSq;

                if (!isDirectCore && grad[nIdx] > edgeBarrier) continue;
                if (!isDirectCore && _colorDistSq(cr, cg, cb, nr, ng, nb) > stepDistSq) continue;

                let minPalD = _colorDistSq(tipR, tipG, tipB, nr, ng, nb);
                for (let pi = 0; pi < palette.length; pi++) {
                    const dp = _colorDistSq(palette[pi].r, palette[pi].g, palette[pi].b, nr, ng, nb);
                    if (dp < minPalD) minPalD = dp;
                }
                if (!isDirectCore && minPalD > maxTipDistSq) continue;

                selected[nLIdx] = 1;
                q[tail++] = nLIdx;
            }
        }

        const rxCenter = Math.round(nx * (rw - 1));
        const ryCenter = Math.round(ny * (rh - 1));
        const rx0 = Math.max(0, rxCenter - rRadRaw - 1);
        const rx1 = Math.min(rw - 1, rxCenter + rRadRaw + 1);
        const ry0 = Math.max(0, ryCenter - rRadRaw - 1);
        const ry1 = Math.min(rh - 1, ryCenter + rRadRaw + 1);
        const pw = rx1 - rx0 + 1;
        const ph = ry1 - ry0 + 1;
        if (pw <= 0 || ph <= 0) return false;

        const imgData = rawCtx.getImageData(rx0, ry0, pw, ph);
        const data = imgData.data;
        let changed = false;

        for (let py = 0; py < ph; py++) {
            const ry = ry0 + py;
            const gy = Math.max(by0, Math.min(by1, Math.round((ry / Math.max(1, rh - 1)) * (ah - 1))));
            const ly = gy - by0;
            for (let px = 0; px < pw; px++) {
                const rx = rx0 + px;
                const dxr = rx - rxCenter;
                const dyr = ry - ryCenter;
                if (dxr * dxr + dyr * dyr > rRadRaw * rRadRaw) continue;

                const gx = Math.max(bx0, Math.min(bx1, Math.round((rx / Math.max(1, rw - 1)) * (aw - 1))));
                if (!selected[ly * lw + (gx - bx0)]) continue;

                const dp = (py * pw + px) * 4;
                if (isErase) {
                    if (data[dp + 3] !== 0) {
                        data[dp] = 0; data[dp + 1] = 0; data[dp + 2] = 0; data[dp + 3] = 0;
                        changed = true;
                    }
                } else if (data[dp + 3] !== 255) {
                    data[dp] = 255; data[dp + 1] = 255; data[dp + 2] = 255; data[dp + 3] = 255;
                    changed = true;
                }
            }
        }

        if (changed) rawCtx.putImageData(imgData, rx0, ry0);
        return changed;
    }

    // =========================================================================
    // UYGULAMA AÇILDIKTAN SONRA KULLANICI HİSSETMEDEN SESSİZ ÖN YÜKLEME
    // =========================================================================
    function _scheduleSilentBackgroundBoot() {
        const trigger = () => {
            setTimeout(() => {
                if (typeof window.requestIdleCallback === 'function') {
                    window.requestIdleCallback(() => _ensureWorker(), { timeout: 4000 });
                } else {
                    _ensureWorker();
                }
            }, 3500);
        };
        if (document.readyState === 'complete') {
            trigger();
        } else {
            window.addEventListener('load', trigger, { once: true });
        }
    }

    _scheduleSilentBackgroundBoot();

    window.ForegroundAiSegmenter = {
        warmup: () => { _ensureWorker(); return true; },
        isReady: () => workerState === 'ready',
        segmentBoxAI,
        segmentPointAI,
        segmentFullAI,
        segmentPoint,
        paintSmartBrushStep,
        onStatusChange: (cb) => {
            if (typeof cb === 'function') {
                statusListeners.add(cb);
                try { cb(workerState, statusMessage); } catch (_) { }
            }
            return () => statusListeners.delete(cb);
        }
    };
})();
