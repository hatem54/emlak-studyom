/**
 * ============================================================================
 * EMLAK STÜDYOM - ÖN PLAN MASKESİ MOTORU (Foreground Cutout / Text-Behind-Object)
 * modules/foreground-mask.js
 * ============================================================================
 * - 2D Yazılar, Çerçeveli Yazılar, Neon Yazılar, Rozetler, İkonlar, Callout'lar
 *   ve Çoklu 3D Nesneleri bağımsız olarak seçili ön plan nesnesinin ARKASINA veya ÖNÜNE alır.
 * - Fırça, Silgi, Çokgen, Kement, Akıllı Seçim, Ters Çevir, Yumuşatma, Daralt/Genişlet.
 * - Canlı tuval ve 4K dışa aktarma (export.js) ile %100 piksel senkronizasyonu.
 */
(function (window) {
    'use strict';

    const FOREGROUND_Z_INDEX = 18;
    const BACK_Z_MIN = 10;
    const BACK_Z_MAX = 16;
    const SVG_NS = 'http://www.w3.org/2000/svg';

    const state = {
        activeTool: null, // null | 'smart_object' | 'smart_brush' | 'brush' | 'eraser' | 'freehand' | 'edge_push' | 'polygon' | 'lasso' | 'edit_vertices'
        smartMode: 'add', // 'add' | 'sub'
        brushSize: 40,
        brushHardness: 100,
        smartSensitivity: 28,
        feather: 0,
        choke: 0,
        opacity: 100,
        invert: false,
        showPreview: false,
        _userHidPreview: false,
        previewStyle: 'red', // 'red' | 'blue' | 'bw'
        hasMask: false,
        rawMaskCanvas: null,
        baseRasterCanvas: null,
        processedMaskCanvas: null,
        cutoutCanvas: null,
        previewCanvas: null,
        overlaySvg: null,
        undoStack: [],
        redoStack: [],
        maskShapes: [],
        editingShapeId: null,
        selectedVertexIdx: -1,
        polygonPoints: [],
        lassoPoints: [],
        smartStrokePoints: [],
        boxStart: null,
        boxCurrent: null,
        lastHoverPos: null,
        isPainting: false,
        isPushingEdge: false,
        isDraggingVertex: false,
        draggingDraftPolyIdx: -1,
        draftPolyMoved: false,
        dragStartPos: null,
        isDrawingLasso: false,
        isDrawingBox: false,
        isSmartBrushing: false,
        _smartPalette: [],
        isAiBusy: false,
        _aiStatusMsg: '',
        lastBrushPt: null,
        _analysisCache: null,
        _photoHooked: false,
        _syncRaf: null,
        _brushRaf: null,
        _lastPolyClickTime: 0
    };

    function _getContainer() {
        return document.getElementById('canvas-container');
    }

    function _getCanvasLogicalSize() {
        const cc = _getContainer();
        const w = cc ? (parseInt(cc.style.width, 10) || cc.offsetWidth || 1920) : 1920;
        const h = cc ? (parseInt(cc.style.height, 10) || cc.offsetHeight || 1080) : 1080;
        return { w: Math.max(100, w), h: Math.max(100, h) };
    }

    function _getNativePhotoElement() {
        const photoLayer = document.getElementById('photo-layer');
        if (!photoLayer || photoLayer.dataset.hiddenLayer === 'true' || photoLayer.style.display === 'none') {
            return null;
        }
        const img = window._globalNativeImg || photoLayer._nativeImg || (window.WebGLPhotoEngine && window.WebGLPhotoEngine.currentImage);
        if (img && (img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0) {
            return img;
        }
        return null;
    }

    function _getPhotoTransformInfo(overrideBoxW = 0, overrideBoxH = 0) {
        const { w: baseCW, h: baseCH } = _getCanvasLogicalSize();
        const useOverride = (overrideBoxW > 0 && overrideBoxH > 0);
        const cW = useOverride ? overrideBoxW : baseCW;
        const cH = useOverride ? overrideBoxH : baseCH;
        const pl = document.getElementById('photo-layer');
        const img = _getNativePhotoElement();
        if (!pl || !img) {
            return {
                hasPhoto: false,
                cW, cH,
                natW: cW, natH: cH,
                drawW: cW, drawH: cH,
                baseX: 0, baseY: 0,
                cx: cW * 0.5, cy: cH * 0.5,
                scale: 1, panX: 0, panY: 0
            };
        }

        const natW = (pl.dataset.naturalW ? parseFloat(pl.dataset.naturalW) : 0) || img.naturalWidth || img.width || cW;
        const natH = (pl.dataset.naturalH ? parseFloat(pl.dataset.naturalH) : 0) || img.naturalHeight || img.height || cH;

        const sliderX = document.getElementById('photoXCtrl') ? (parseFloat(document.getElementById('photoXCtrl').value) || 0) : (parseFloat(pl.dataset.sX) || 50);
        const sliderY = document.getElementById('photoYCtrl') ? (parseFloat(document.getElementById('photoYCtrl').value) || 0) : (parseFloat(pl.dataset.sY) || 50);
        const scale = parseFloat(pl.dataset.zpScale) || 1;
        const panScale = useOverride ? Math.min(cW / Math.max(1, baseCW), cH / Math.max(1, baseCH)) : 1;
        const panX = (parseFloat(pl.dataset.zpX) || 0) * panScale;
        const panY = (parseFloat(pl.dataset.zpY) || 0) * panScale;

        const imgRatio = natW / natH;
        const boxRatio = cW / cH;
        const isContain = (window.photoFitMode === 'contain');

        let drawW, drawH;
        if (isContain) {
            if (imgRatio > boxRatio) {
                drawW = cW;
                drawH = cW / imgRatio;
            } else {
                drawH = cH;
                drawW = cH * imgRatio;
            }
        } else {
            if (imgRatio > boxRatio) {
                drawH = cH;
                drawW = natW * (cH / natH);
            } else {
                drawW = cW;
                drawH = natH * (cW / natW);
            }
        }

        const baseX = (cW - drawW) * (sliderX / 100);
        const baseY = (cH - drawH) * (sliderY / 100);
        return {
            hasPhoto: true,
            cW, cH, natW, natH,
            drawW, drawH,
            baseX, baseY,
            cx: cW * 0.5, cy: cH * 0.5,
            scale, panX, panY
        };
    }

    function _containerNormToPhotoNorm(nx, ny, clamp01 = true) {
        const t = _getPhotoTransformInfo();
        if (!t.hasPhoto) {
            return clamp01
                ? { x: Math.max(0, Math.min(1, nx)), y: Math.max(0, Math.min(1, ny)) }
                : { x: nx, y: ny };
        }
        const px = nx * t.cW;
        const py = ny * t.cH;
        const px0 = (px - t.cx) / t.scale + t.cx - t.panX;
        const py0 = (py - t.cy) / t.scale + t.cy - t.panY;
        const u = (px0 - t.baseX) / Math.max(1, t.drawW);
        const v = (py0 - t.baseY) / Math.max(1, t.drawH);
        return clamp01
            ? { x: Math.max(0, Math.min(1, u)), y: Math.max(0, Math.min(1, v)) }
            : { x: u, y: v };
    }

    function _photoNormToContainerNorm(u, v) {
        const t = _getPhotoTransformInfo();
        if (!t.hasPhoto) return { x: u, y: v };
        const px0 = t.baseX + u * t.drawW;
        const py0 = t.baseY + v * t.drawH;
        const px = t.cx + (px0 - t.cx + t.panX) * t.scale;
        const py = t.cy + (py0 - t.cy + t.panY) * t.scale;
        return { x: px / t.cW, y: py / t.cH };
    }

    function _getBrushRadiusOnRawMask(cw) {
        const cc = _getContainer();
        const rect = cc ? cc.getBoundingClientRect() : null;
        const rw = (rect && rect.width > 0) ? rect.width : 800;
        const t = _getPhotoTransformInfo();
        if (!t.hasPhoto) {
            return Math.max(2, (state.brushSize / rw) * cw * 0.5);
        }
        const rLogical = (state.brushSize / rw) * t.cW * 0.5;
        return Math.max(1.5, rLogical * (cw / Math.max(1, t.drawW * t.scale)));
    }

    function _drawMaskMappedToTarget(ctx, maskCanvas, targetW, targetH) {
        if (!ctx || !maskCanvas) return;
        const liveInfo = _getPhotoTransformInfo();
        const aspectDiff = Math.abs((targetW / Math.max(1, targetH)) - (liveInfo.cW / Math.max(1, liveInfo.cH)));
        const t = (aspectDiff > 0.015) ? _getPhotoTransformInfo(targetW, targetH) : liveInfo;
        if (!t.hasPhoto) {
            if (aspectDiff > 0.015) {
                const isoScale = Math.max(targetW / Math.max(1, liveInfo.cW), targetH / Math.max(1, liveInfo.cH));
                const dw = liveInfo.cW * isoScale;
                const dh = liveInfo.cH * isoScale;
                ctx.drawImage(maskCanvas, (targetW - dw) * 0.5, (targetH - dh) * 0.5, dw, dh);
            } else {
                ctx.drawImage(maskCanvas, 0, 0, targetW, targetH);
            }
            return;
        }
        const effX = targetW / t.cW;
        const effY = targetH / t.cH;
        ctx.save();
        ctx.translate(t.cx * effX, t.cy * effY);
        ctx.scale(t.scale, t.scale);
        ctx.translate(t.panX * effX, t.panY * effY);
        ctx.translate(-t.cx * effX, -t.cy * effY);
        ctx.drawImage(
            maskCanvas,
            t.baseX * effX,
            t.baseY * effY,
            t.drawW * effX,
            t.drawH * effY
        );
        ctx.restore();
    }

    function _getWorkingMaskSize() {
        const t = _getPhotoTransformInfo();
        const w = t.hasPhoto ? t.natW : t.cW;
        const h = t.hasPhoto ? t.natH : t.cH;
        const maxSide = 1280;
        if (w <= maxSide && h <= maxSide) return { w: Math.round(w), h: Math.round(h) };
        const ratio = Math.min(maxSide / w, maxSide / h);
        return {
            w: Math.max(160, Math.round(w * ratio)),
            h: Math.max(160, Math.round(h * ratio))
        };
    }

    function _ensureMaskCanvases() {
        const size = _getWorkingMaskSize();
        if (!state.rawMaskCanvas) {
            state.rawMaskCanvas = document.createElement('canvas');
            state.rawMaskCanvas.width = size.w;
            state.rawMaskCanvas.height = size.h;
        } else if (state.rawMaskCanvas.width !== size.w || state.rawMaskCanvas.height !== size.h) {
            const tmp = document.createElement('canvas');
            tmp.width = size.w;
            tmp.height = size.h;
            tmp.getContext('2d').drawImage(state.rawMaskCanvas, 0, 0, size.w, size.h);
            state.rawMaskCanvas = tmp;
        }

        if (!state.baseRasterCanvas) {
            state.baseRasterCanvas = document.createElement('canvas');
            state.baseRasterCanvas.width = size.w;
            state.baseRasterCanvas.height = size.h;
        } else if (state.baseRasterCanvas.width !== size.w || state.baseRasterCanvas.height !== size.h) {
            const bTmp = document.createElement('canvas');
            bTmp.width = size.w;
            bTmp.height = size.h;
            bTmp.getContext('2d').drawImage(state.baseRasterCanvas, 0, 0, size.w, size.h);
            state.baseRasterCanvas = bTmp;
        }

        if (!state.processedMaskCanvas) {
            state.processedMaskCanvas = document.createElement('canvas');
        }
        if (state.processedMaskCanvas.width !== size.w || state.processedMaskCanvas.height !== size.h) {
            state.processedMaskCanvas.width = size.w;
            state.processedMaskCanvas.height = size.h;
        }
    }

    function _syncBaseFromRawIfNoShapes() {
        _ensureMaskCanvases();
        if (state.maskShapes.length === 0 && state.baseRasterCanvas && state.rawMaskCanvas) {
            const bCtx = state.baseRasterCanvas.getContext('2d');
            bCtx.clearRect(0, 0, state.baseRasterCanvas.width, state.baseRasterCanvas.height);
            bCtx.drawImage(state.rawMaskCanvas, 0, 0);
        }
    }

    function _bakeShapesToBase() {
        if (state.maskShapes.length === 0) return;
        _ensureMaskCanvases();
        if (state.baseRasterCanvas && state.rawMaskCanvas) {
            const bCtx = state.baseRasterCanvas.getContext('2d');
            bCtx.clearRect(0, 0, state.baseRasterCanvas.width, state.baseRasterCanvas.height);
            bCtx.drawImage(state.rawMaskCanvas, 0, 0);
        }
        state.maskShapes = [];
        state.editingShapeId = null;
        state.selectedVertexIdx = -1;
    }

    function _recompositeFromShapes() {
        _ensureMaskCanvases();
        if (window.ForegroundMaskEditor && typeof window.ForegroundMaskEditor.recompositeMask === 'function') {
            window.ForegroundMaskEditor.recompositeMask(state.rawMaskCanvas, state.baseRasterCanvas, state.maskShapes);
        }
        state.hasMask = _detectHasPixels(state.rawMaskCanvas);
    }

    function _ensureDomLayers() {
        const cc = _getContainer();
        if (!cc) return null;

        if (!state.cutoutCanvas || !state.cutoutCanvas.isConnected) {
            let el = document.getElementById('foreground-cutout-canvas');
            if (!el) {
                el = document.createElement('canvas');
                el.id = 'foreground-cutout-canvas';
                el.style.zIndex = String(FOREGROUND_Z_INDEX);
                el.style.pointerEvents = 'none';
                cc.appendChild(el);
            }
            state.cutoutCanvas = el;
        }

        if (!state.previewCanvas || !state.previewCanvas.isConnected) {
            let pEl = document.getElementById('foregroundMaskPreviewCanvas');
            if (!pEl) {
                pEl = document.createElement('canvas');
                pEl.id = 'foregroundMaskPreviewCanvas';
                pEl.style.pointerEvents = 'none';
                cc.appendChild(pEl);
            }
            state.previewCanvas = pEl;
        }

        if (!state.overlaySvg || !state.overlaySvg.isConnected) {
            let sEl = document.getElementById('foregroundMaskOverlaySvg');
            if (!sEl) {
                sEl = document.createElementNS(SVG_NS, 'svg');
                sEl.id = 'foregroundMaskOverlaySvg';
                sEl.setAttribute('viewBox', '0 0 1000 1000');
                sEl.setAttribute('preserveAspectRatio', 'none');
                cc.appendChild(sEl);
            }
            state.overlaySvg = sEl;
            _bindOverlayEvents(sEl);
        }

        return cc;
    }

    function _captureMaskSnapshot() {
        _ensureMaskCanvases();
        const c = state.rawMaskCanvas;
        if (!c) return null;
        const snap = document.createElement('canvas');
        snap.width = c.width;
        snap.height = c.height;
        snap.getContext('2d').drawImage(c, 0, 0);

        let baseSnap = null;
        if (state.baseRasterCanvas && state.maskShapes.length > 0) {
            baseSnap = document.createElement('canvas');
            baseSnap.width = state.baseRasterCanvas.width;
            baseSnap.height = state.baseRasterCanvas.height;
            baseSnap.getContext('2d').drawImage(state.baseRasterCanvas, 0, 0);
        }
        const shapesCopy = (window.ForegroundMaskEditor && typeof window.ForegroundMaskEditor.cloneShapes === 'function')
            ? window.ForegroundMaskEditor.cloneShapes(state.maskShapes)
            : [];

        return {
            canvas: snap,
            baseCanvas: baseSnap,
            shapes: shapesCopy,
            editingShapeId: state.editingShapeId,
            hasMask: state.hasMask
        };
    }

    function _restoreMaskSnapshot(snap) {
        if (!snap || !snap.canvas) return false;
        _ensureMaskCanvases();
        const ctx = state.rawMaskCanvas.getContext('2d');
        ctx.clearRect(0, 0, state.rawMaskCanvas.width, state.rawMaskCanvas.height);
        ctx.drawImage(snap.canvas, 0, 0, state.rawMaskCanvas.width, state.rawMaskCanvas.height);

        if (state.baseRasterCanvas) {
            const bCtx = state.baseRasterCanvas.getContext('2d');
            bCtx.clearRect(0, 0, state.baseRasterCanvas.width, state.baseRasterCanvas.height);
            if (snap.baseCanvas) {
                bCtx.drawImage(snap.baseCanvas, 0, 0, state.baseRasterCanvas.width, state.baseRasterCanvas.height);
            } else {
                bCtx.drawImage(state.rawMaskCanvas, 0, 0);
            }
        }
        state.maskShapes = (window.ForegroundMaskEditor && Array.isArray(snap.shapes))
            ? window.ForegroundMaskEditor.cloneShapes(snap.shapes)
            : [];
        state.editingShapeId = snap.editingShapeId || (state.maskShapes.length ? state.maskShapes[state.maskShapes.length - 1].id : null);
        state.selectedVertexIdx = -1;

        state.hasMask = _detectHasPixels(state.rawMaskCanvas);
        rebuildCutout();
        _renderOverlaySvg();
        _refreshEnginesAfterMaskChange();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        return true;
    }

    function _pushUndoSnapshot() {
        const snap = _captureMaskSnapshot();
        if (!snap) return;
        state.undoStack.push(snap);
        if (state.undoStack.length > 15) state.undoStack.shift();
        state.redoStack = [];
    }

    function undoLastStroke() {
        if (state.undoStack.length === 0) return false;
        const cur = _captureMaskSnapshot();
        if (cur) {
            state.redoStack.push(cur);
            if (state.redoStack.length > 15) state.redoStack.shift();
        }
        const prev = state.undoStack.pop();
        return _restoreMaskSnapshot(prev);
    }

    function redoLastStroke() {
        if (state.redoStack.length === 0) return false;
        const cur = _captureMaskSnapshot();
        if (cur) {
            state.undoStack.push(cur);
            if (state.undoStack.length > 15) state.undoStack.shift();
        }
        const next = state.redoStack.pop();
        return _restoreMaskSnapshot(next);
    }

    function _detectHasPixels(canvas) {
        if (!canvas || !canvas.width || !canvas.height) return false;
        const sw = 120;
        const sh = Math.max(40, Math.round(120 * (canvas.height / canvas.width)));
        const tmp = document.createElement('canvas');
        tmp.width = sw;
        tmp.height = sh;
        const ctx = tmp.getContext('2d');
        ctx.drawImage(canvas, 0, 0, sw, sh);
        const data = ctx.getImageData(0, 0, sw, sh).data;
        for (let i = 3; i < data.length; i += 4) {
            if (data[i] > 4) return true;
        }
        return false;
    }

    // Separable 1D morfolojik daraltma/genişletme (Photoshop Choke/Expand)
    function _applyChokeToMask(srcCanvas, dstCanvas, chokeRadius) {
        const w = srcCanvas.width;
        const h = srcCanvas.height;
        const sCtx = srcCanvas.getContext('2d');
        const img = sCtx.getImageData(0, 0, w, h);
        const src = img.data;
        const isExpand = chokeRadius > 0;
        const r = Math.min(20, Math.max(1, Math.round(Math.abs(chokeRadius) * (w / 1000))));

        const horiz = new Uint8Array(w * h);
        for (let y = 0; y < h; y++) {
            const rowOff = y * w;
            for (let x = 0; x < w; x++) {
                let best = isExpand ? 0 : 255;
                const xStart = Math.max(0, x - r);
                const xEnd = Math.min(w - 1, x + r);
                for (let k = xStart; k <= xEnd; k++) {
                    const a = src[(rowOff + k) * 4 + 3];
                    if (isExpand) {
                        if (a > best) {
                            best = a;
                            if (best === 255) break;
                        }
                    } else {
                        if (a < best) {
                            best = a;
                            if (best === 0) break;
                        }
                    }
                }
                horiz[rowOff + x] = best;
            }
        }

        const out = sCtx.createImageData(w, h);
        const dst = out.data;
        for (let y = 0; y < h; y++) {
            const yStart = Math.max(0, y - r);
            const yEnd = Math.min(h - 1, y + r);
            for (let x = 0; x < w; x++) {
                let best = isExpand ? 0 : 255;
                for (let k = yStart; k <= yEnd; k++) {
                    const a = horiz[k * w + x];
                    if (isExpand) {
                        if (a > best) {
                            best = a;
                            if (best === 255) break;
                        }
                    } else {
                        if (a < best) {
                            best = a;
                            if (best === 0) break;
                        }
                    }
                }
                const idx = (y * w + x) * 4;
                dst[idx] = 255;
                dst[idx + 1] = 255;
                dst[idx + 2] = 255;
                dst[idx + 3] = best;
            }
        }
        dstCanvas.getContext('2d').putImageData(out, 0, 0);
    }

    function _buildProcessedMask() {
        _ensureMaskCanvases();
        const raw = state.rawMaskCanvas;
        const out = state.processedMaskCanvas;
        const w = out.width;
        const h = out.height;
        const oCtx = out.getContext('2d');
        oCtx.clearRect(0, 0, w, h);

        if (!state.hasMask && !state.invert) return;

        // Adım 1: Ters Çevirme (Invert) gerekiyorsa uygula
        let baseCanvas = raw;
        if (state.invert) {
            const inv = document.createElement('canvas');
            inv.width = w;
            inv.height = h;
            const iCtx = inv.getContext('2d');
            iCtx.fillStyle = '#ffffff';
            iCtx.fillRect(0, 0, w, h);
            iCtx.globalCompositeOperation = 'destination-out';
            iCtx.drawImage(raw, 0, 0, w, h);
            baseCanvas = inv;
        }

        // Adım 2: Kenar Daralt / Genişlet (Choke)
        let chokedCanvas = baseCanvas;
        if (state.choke !== 0) {
            const cTmp = document.createElement('canvas');
            cTmp.width = w;
            cTmp.height = h;
            _applyChokeToMask(baseCanvas, cTmp, state.choke);
            chokedCanvas = cTmp;
        }

        // Adım 3: Kenar Yumuşatma (Feather)
        oCtx.save();
        if (state.feather > 0) {
            const blurPx = Math.max(0.5, state.feather * (w / 1000) * 1.2);
            oCtx.filter = `blur(${blurPx.toFixed(1)}px)`;
        } else {
            oCtx.filter = 'none';
        }
        oCtx.drawImage(chokedCanvas, 0, 0, w, h);
        oCtx.restore();
    }

    function _getLivePhotoSourceCanvas() {
        const photoLayer = document.getElementById('photo-layer');
        if (!photoLayer || photoLayer.dataset.hiddenLayer === 'true' || photoLayer.style.display === 'none') {
            return null;
        }
        const renderCvs = photoLayer.querySelector('.photo-render-canvas');
        if (renderCvs && renderCvs.width > 0 && renderCvs.height > 0) {
            return renderCvs;
        }
        const nativeImg = window._globalNativeImg || photoLayer._nativeImg;
        if (nativeImg && (nativeImg.naturalWidth || nativeImg.width)) {
            return nativeImg;
        }
        return null;
    }

    function _drawImageCover(ctx, src, targetW, targetH) {
        if (!src) return;
        const sw = src.naturalWidth || src.width || targetW;
        const sh = src.naturalHeight || src.height || targetH;
        if (!sw || !sh) return;
        // Eğer kaynak zaten photo-render-canvas / snapshot ise ve hedef en-boy oranı eşleşiyorsa birebir çiz; farklı oranda cover kırpması uygula
        if (src.tagName === 'CANVAS' && Math.abs((sw / sh) - (targetW / Math.max(1, targetH))) <= 0.015) {
            ctx.drawImage(src, 0, 0, targetW, targetH);
            return;
        }
        const scale = Math.max(targetW / sw, targetH / sh);
        const dw = sw * scale;
        const dh = sh * scale;
        const dx = (targetW - dw) * 0.5;
        const dy = (targetH - dh) * 0.5;
        ctx.drawImage(src, dx, dy, dw, dh);
    }

    function isActive() {
        return !!(state.hasMask || state.invert);
    }

    function rebuildCutout() {
        _ensureDomLayers();
        _buildProcessedMask();

        const cutout = state.cutoutCanvas;
        const preview = state.previewCanvas;
        const active = isActive();

        const { w: logW, h: logH } = _getCanvasLogicalSize();
        const photoSrc = _getLivePhotoSourceCanvas();
        const targetW = (photoSrc && photoSrc.tagName === 'CANVAS' && photoSrc.width > 0) ? photoSrc.width : logW;
        const targetH = (photoSrc && photoSrc.tagName === 'CANVAS' && photoSrc.height > 0) ? photoSrc.height : logH;

        if (cutout) {
            if (cutout.width !== targetW || cutout.height !== targetH) {
                cutout.width = targetW;
                cutout.height = targetH;
            }
            const ctx = cutout.getContext('2d');
            ctx.clearRect(0, 0, targetW, targetH);

            if (active && photoSrc && state.opacity > 0) {
                ctx.save();
                ctx.globalAlpha = Math.max(0, Math.min(1, state.opacity / 100));
                _drawImageCover(ctx, photoSrc, targetW, targetH);
                ctx.globalCompositeOperation = 'destination-in';
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                _drawMaskMappedToTarget(ctx, state.processedMaskCanvas, targetW, targetH);
                ctx.restore();
                cutout.style.display = 'block';
            } else {
                cutout.style.display = 'none';
            }
        }

        if (preview) {
            const pScale = Math.min(1, 1280 / Math.max(logW, logH));
            const pw = Math.max(160, Math.round(logW * pScale));
            const ph = Math.max(160, Math.round(logH * pScale));
            if (preview.width !== pw || preview.height !== ph) {
                preview.width = pw;
                preview.height = ph;
            }
            const pCtx = preview.getContext('2d');
            pCtx.clearRect(0, 0, pw, ph);

            const shouldShowTint = active && state.showPreview;
            if (shouldShowTint && state.processedMaskCanvas) {
                pCtx.save();
                pCtx.imageSmoothingEnabled = true;
                pCtx.imageSmoothingQuality = 'high';
                if (state.previewStyle === 'bw') {
                    pCtx.fillStyle = 'rgba(0, 0, 0, 0.88)';
                    pCtx.fillRect(0, 0, pw, ph);
                    _drawMaskMappedToTarget(pCtx, state.processedMaskCanvas, pw, ph);
                } else {
                    _drawMaskMappedToTarget(pCtx, state.processedMaskCanvas, pw, ph);
                    pCtx.globalCompositeOperation = 'source-in';
                    pCtx.fillStyle = (state.previewStyle === 'blue') ? 'rgba(56, 189, 248, 0.42)' : 'rgba(239, 68, 68, 0.36)';
                    pCtx.fillRect(0, 0, pw, ph);
                }
                pCtx.restore();
                preview.style.display = 'block';
            } else {
                preview.style.display = 'none';
            }
        }
    }

    function scheduleSyncFromPhoto() {
        const currentSrc = _getNativePhotoElement() || _getLivePhotoSourceCanvas();
        if (state._analysisCache && state._analysisCache.src !== currentSrc) {
            _invalidateAnalysisCache();
        }
        if (!isActive()) return;
        if (state._syncRaf) return;
        state._syncRaf = requestAnimationFrame(() => {
            state._syncRaf = null;
            rebuildCutout();
        });
    }

    function _hookPhotoUpdates() {
        if (state._photoHooked) return;
        state._photoHooked = true;
        if (typeof window.drawPhotoToTargetCanvas === 'function') {
            const origDraw = window.drawPhotoToTargetCanvas;
            window.drawPhotoToTargetCanvas = function () {
                const res = origDraw.apply(this, arguments);
                scheduleSyncFromPhoto();
                return res;
            };
        }
        if (typeof window.redrawAll === 'function') {
            const origRedraw = window.redrawAll;
            window.redrawAll = function () {
                const res = origRedraw.apply(this, arguments);
                scheduleSyncFromPhoto();
                return res;
            };
        }
    }

    function _refreshEnginesAfterMaskChange() {
        if (window.ThreeDEngine && typeof window.ThreeDEngine.requestRender === 'function') {
            try { window.ThreeDEngine.requestRender(); } catch (e) {}
        }
        if (window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
            try { window.SaberEngine.updateTextSaberPositions(); } catch (e) {}
        }
        if (typeof window.renderLayers === 'function') {
            try { window.renderLayers(); } catch (e) {}
        }
        syncUI();
    }

    // =========================================================================
    // ÇİZİM ARAÇLARI & TUVAL ETKİLEŞİMİ (Fırça, Silgi, Çokgen, Kement)
    // =========================================================================
    function _getNormPos(e) {
        const cc = _getContainer();
        const rect = cc ? cc.getBoundingClientRect() : null;
        const rw = (rect && rect.width > 0) ? rect.width : 800;
        const rh = (rect && rect.height > 0) ? rect.height : 600;
        const rLeft = rect ? rect.left : 0;
        const rTop = rect ? rect.top : 0;
        const pt = (e.touches && e.touches[0]) ? e.touches[0] : ((e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0] : e);
        return {
            x: Math.max(0, Math.min(1, ((pt.clientX || 0) - rLeft) / rw)),
            y: Math.max(0, Math.min(1, ((pt.clientY || 0) - rTop) / rh))
        };
    }

    function _drawBrushSegment(u0, v0, u1, v1, isErase) {
        _ensureMaskCanvases();
        _bakeShapesToBase();
        const raw = state.rawMaskCanvas;
        const ctx = raw.getContext('2d');
        const cw = raw.width;
        const ch = raw.height;
        const radius = _getBrushRadiusOnRawMask(cw);

        ctx.save();
        ctx.globalCompositeOperation = isErase ? 'destination-out' : 'source-over';

        const px0 = u0 * cw;
        const py0 = v0 * ch;
        const px1 = u1 * cw;
        const py1 = v1 * ch;
        const hardness = Math.max(0, Math.min(100, state.brushHardness));

        if (hardness >= 98) {
            ctx.strokeStyle = '#ffffff';
            ctx.fillStyle = '#ffffff';
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = radius * 2;
            if (Math.hypot(px1 - px0, py1 - py0) < 0.5) {
                ctx.beginPath();
                ctx.arc(px0, py0, radius, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.moveTo(px0, py0);
                ctx.lineTo(px1, py1);
                ctx.stroke();
            }
        } else {
            const innerR = radius * (hardness / 100) * 0.94;
            const dist = Math.hypot(px1 - px0, py1 - py0);
            const stepPx = Math.max(1.2, radius * 0.25);
            const steps = Math.max(1, Math.min(80, Math.ceil(dist / stepPx)));
            for (let s = 0; s <= steps; s++) {
                const t = steps === 0 ? 1 : s / steps;
                const cx = px0 + (px1 - px0) * t;
                const cy = py0 + (py1 - py0) * t;
                const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, radius);
                grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
                grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(cx, cy, radius, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();

        if (!isErase) {
            state.hasMask = true;
        }
    }

    function _hasMaskPixelsInNormBox(u0, v0, u1, v1) {
        const raw = state.rawMaskCanvas;
        if (!raw || !raw.width || !raw.height) return false;
        const w = raw.width;
        const h = raw.height;
        const x0 = Math.max(0, Math.floor(Math.min(u0, u1) * w));
        const x1 = Math.min(w - 1, Math.ceil(Math.max(u0, u1) * w));
        const y0 = Math.max(0, Math.floor(Math.min(v0, v1) * h));
        const y1 = Math.min(h - 1, Math.ceil(Math.max(v0, v1) * h));
        if (x1 < x0 || y1 < y0) return false;
        const data = raw.getContext('2d').getImageData(x0, y0, x1 - x0 + 1, y1 - y0 + 1).data;
        for (let i = 3; i < data.length; i += 4) {
            if (data[i] > 4) return true;
        }
        return false;
    }

    function _warnEmptySubModeIfNeeded() {
        if (state.smartMode === 'sub' && typeof window.showToast === 'function') {
            window.showToast('Çıkar modu aktif olduğu için boş alana seçim eklenmedi. Yeni nesne seçmek için + Ekle moduna geçin.', 'warning');
        }
    }

    function _fillNormalizedPath(points, isErase, shapeType) {
        if (!points || points.length < 3) return;
        if (isErase) {
            let minU = 1, maxU = 0, minV = 1, maxV = 0;
            for (let i = 0; i < points.length; i++) {
                if (points[i].x < minU) minU = points[i].x;
                if (points[i].x > maxU) maxU = points[i].x;
                if (points[i].y < minV) minV = points[i].y;
                if (points[i].y > maxV) maxV = points[i].y;
            }
            if (!_hasMaskPixelsInNormBox(minU, minV, maxU, maxV)) {
                _warnEmptySubModeIfNeeded();
                return;
            }
        }
        _syncBaseFromRawIfNoShapes();
        _pushUndoSnapshot();
        _ensureMaskCanvases();

        if (window.ForegroundMaskEditor && typeof window.ForegroundMaskEditor.recompositeMask === 'function') {
            const storedPts = (shapeType === 'lasso' && typeof window.ForegroundMaskEditor.simplifyClosedPath === 'function')
                ? window.ForegroundMaskEditor.simplifyClosedPath(points, 0.0012)
                : points.map(p => ({ x: p.x, y: p.y }));
            const shapeId = 'fgshape_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
            state.maskShapes.push({
                id: shapeId,
                type: shapeType || 'polygon',
                isErase: !!isErase,
                points: storedPts
            });
            state.editingShapeId = shapeId;
            state.selectedVertexIdx = -1;
            _recompositeFromShapes();
        } else {
            const raw = state.rawMaskCanvas;
            const ctx = raw.getContext('2d');
            const cw = raw.width;
            const ch = raw.height;

            ctx.save();
            ctx.globalCompositeOperation = isErase ? 'destination-out' : 'source-over';
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(points[0].x * cw, points[0].y * ch);
            for (let i = 1; i < points.length; i++) {
                ctx.lineTo(points[i].x * cw, points[i].y * ch);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
            state.hasMask = _detectHasPixels(raw);
        }

        rebuildCutout();
        _refreshEnginesAfterMaskChange();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    }

    function _completePolygon() {
        if (state.polygonPoints.length >= 3) {
            const pts = state.polygonPoints.slice();
            state.polygonPoints = [];
            _fillNormalizedPath(pts, state.smartMode === 'sub', 'polygon');
        } else if (state.polygonPoints.length === 2) {
            const pts = state.polygonPoints.slice();
            state.polygonPoints = [];
            const isErase = state.smartMode === 'sub';
            _pushUndoSnapshot();
            _bakeShapesToBase();
            _drawBrushSegment(pts[0].x, pts[0].y, pts[1].x, pts[1].y, isErase);
            state.hasMask = _detectHasPixels(state.rawMaskCanvas);
            rebuildCutout();
            _refreshEnginesAfterMaskChange();
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        } else {
            state.polygonPoints = [];
        }
        _renderOverlaySvg();
    }

    function _invalidateAnalysisCache() {
        state._analysisCache = null;
    }

    function _getPhotoAnalysisData() {
        const nativeImg = _getNativePhotoElement();
        const photoSrc = nativeImg || _getLivePhotoSourceCanvas();
        if (!photoSrc) return null;
        if (state._analysisCache && state._analysisCache.src === photoSrc) {
            return state._analysisCache;
        }
        const { w: logW, h: logH } = _getCanvasLogicalSize();
        const srcW = nativeImg ? (nativeImg.naturalWidth || nativeImg.width || logW) : logW;
        const srcH = nativeImg ? (nativeImg.naturalHeight || nativeImg.height || logH) : logH;
        const maxSide = 960;
        const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
        const aw = Math.max(120, Math.round(srcW * scale));
        const ah = Math.max(90, Math.round(srcH * scale));

        const cvs = document.createElement('canvas');
        cvs.width = aw;
        cvs.height = ah;
        const ctx = cvs.getContext('2d');
        if (nativeImg) {
            ctx.drawImage(nativeImg, 0, 0, aw, ah);
        } else {
            _drawImageCover(ctx, photoSrc, aw, ah);
        }
        const rgba = ctx.getImageData(0, 0, aw, ah).data;
        const n = aw * ah;
        const lum = new Float32Array(n);
        const grad = new Float32Array(n);

        for (let i = 0; i < n; i++) {
            const p = i * 4;
            lum[i] = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
        }
        for (let y = 1; y < ah - 1; y++) {
            const row = y * aw;
            for (let x = 1; x < aw - 1; x++) {
                const idx = row + x;
                const gx = (lum[idx + 1] - lum[idx - 1]) * 0.5;
                const gy = (lum[idx + aw] - lum[idx - aw]) * 0.5;
                const lumGrad = Math.hypot(gx, gy);

                const pL = (idx - 1) * 4;
                const pR = (idx + 1) * 4;
                const pU = (idx - aw) * 4;
                const pD = (idx + aw) * 4;
                const rgbX = Math.max(
                    Math.abs(rgba[pR] - rgba[pL]),
                    Math.abs(rgba[pR + 1] - rgba[pL + 1]),
                    Math.abs(rgba[pR + 2] - rgba[pL + 2])
                ) * 0.5;
                const rgbY = Math.max(
                    Math.abs(rgba[pD] - rgba[pU]),
                    Math.abs(rgba[pD + 1] - rgba[pU + 1]),
                    Math.abs(rgba[pD + 2] - rgba[pU + 2])
                ) * 0.5;
                const rgbGrad = Math.hypot(rgbX, rgbY);

                grad[idx] = Math.max(lumGrad, rgbGrad * 0.88);
            }
        }

        state._analysisCache = { src: photoSrc, w: aw, h: ah, rgba, lum, grad, canvas: cvs };
        return state._analysisCache;
    }

    function _colorDistSq(r1, g1, b1, r2, g2, b2) {
        const dr = r1 - r2;
        const dg = g1 - g2;
        const db = b1 - b2;
        return 0.30 * dr * dr + 0.59 * dg * dg + 0.11 * db * db;
    }

    function _commitBinaryBufferToRawMask(buf, bw, bh, isErase) {
        const tmp = document.createElement('canvas');
        tmp.width = bw;
        tmp.height = bh;
        const tCtx = tmp.getContext('2d');
        const img = tCtx.createImageData(bw, bh);
        const d = img.data;
        for (let i = 0; i < bw * bh; i++) {
            const a = buf[i];
            if (a > 0) {
                const p = i * 4;
                d[p] = 255;
                d[p + 1] = 255;
                d[p + 2] = 255;
                d[p + 3] = a;
            }
        }
        tCtx.putImageData(img, 0, 0);

        _ensureMaskCanvases();
        _bakeShapesToBase();
        const raw = state.rawMaskCanvas;
        const rCtx = raw.getContext('2d');
        rCtx.save();
        rCtx.globalCompositeOperation = isErase ? 'destination-out' : 'source-over';
        rCtx.imageSmoothingEnabled = true;
        rCtx.imageSmoothingQuality = 'high';
        rCtx.drawImage(tmp, 0, 0, raw.width, raw.height);
        rCtx.restore();
        state.hasMask = _detectHasPixels(raw);
    }

    // Akıllı Tıklama ile Maskeden Çıkarma (Yalnızca mevcut maske içinde renk+kenar takibi yapar, seçili özneye taşmaz)
    function _applySmartSubtractAtPoint(nx, ny) {
        _ensureMaskCanvases();
        const ad = _getPhotoAnalysisData();
        if (!ad || !state.rawMaskCanvas) return false;
        const { w, h, rgba, grad } = ad;

        const mCvs = document.createElement('canvas');
        mCvs.width = w;
        mCvs.height = h;
        const mCtx = mCvs.getContext('2d');
        mCtx.drawImage(state.rawMaskCanvas, 0, 0, w, h);
        const curData = mCtx.getImageData(0, 0, w, h).data;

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
            if (!found) {
                _warnEmptySubModeIfNeeded();
                return false;
            }
        }

        const seeds = [];
        for (let dy = -2; dy <= 2; dy += 2) {
            for (let dx = -2; dx <= 2; dx += 2) {
                const px = Math.max(0, Math.min(w - 1, sx + dx));
                const py = Math.max(0, Math.min(h - 1, sy + dy));
                const idx = py * w + px;
                if (curData[idx * 4 + 3] > 8) {
                    const p = idx * 4;
                    seeds.push([rgba[p], rgba[p + 1], rgba[p + 2]]);
                }
            }
        }
        if (seeds.length === 0) {
            const p = (sy * w + sx) * 4;
            seeds.push([rgba[p], rgba[p + 1], rgba[p + 2]]);
        }

        const tol = Math.max(12, (state.smartSensitivity || 28) * 1.15);
        const maxDistSq = tol * tol * 2.35;
        const edgeBarrier = Math.max(16, tol * 1.35);

        const outMask = new Uint8Array(w * h);
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0, tail = 0;

        const seedIdx = sy * w + sx;
        visited[seedIdx] = 1;
        outMask[seedIdx] = 255;
        queue[tail++] = seedIdx;

        while (head < tail) {
            const curr = queue[head++];
            const cx = curr % w;
            const cy = (curr - cx) / w;
            const cp = curr * 4;
            const cr = rgba[cp], cg = rgba[cp + 1], cb = rgba[cp + 2];

            const nbrs = [
                cx > 0 ? curr - 1 : -1,
                cx < w - 1 ? curr + 1 : -1,
                cy > 0 ? curr - w : -1,
                cy < h - 1 ? curr + w : -1
            ];

            for (let k = 0; k < 4; k++) {
                const ni = nbrs[k];
                if (ni < 0 || visited[ni]) continue;
                visited[ni] = 1;
                if (curData[ni * 4 + 3] <= 8) continue;

                const np = ni * 4;
                const nr = rgba[np], ng = rgba[np + 1], nb = rgba[np + 2];
                const stepDistSq = _colorDistSq(cr, cg, cb, nr, ng, nb);
                if (grad[ni] > edgeBarrier && stepDistSq > maxDistSq * 0.30) continue;

                let minSeedSq = 1e9;
                for (let s = 0; s < seeds.length; s++) {
                    const d = _colorDistSq(seeds[s][0], seeds[s][1], seeds[s][2], nr, ng, nb);
                    if (d < minSeedSq) minSeedSq = d;
                }
                if (minSeedSq <= maxDistSq || stepDistSq <= maxDistSq * 0.12) {
                    outMask[ni] = 255;
                    queue[tail++] = ni;
                }
            }
        }

        _pushUndoSnapshot();
        _commitBinaryBufferToRawMask(outMask, w, h, true);
        rebuildCutout();
        _refreshEnginesAfterMaskChange();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        return true;
    }

    // Akıllı Tıklama (Önce Arka Plan AI Nesne Dekupe, Yedekte RGB Kenar Yakalama)
    async function _applySmartPointSnap(nx, ny, isErase) {
        _ensureMaskCanvases();
        if (isErase) {
            _applySmartSubtractAtPoint(nx, ny);
            return;
        }
        const srcPhoto = _getNativePhotoElement() || _getLivePhotoSourceCanvas();
        if (srcPhoto && window.ForegroundAiSegmenter && typeof window.ForegroundAiSegmenter.segmentPointAI === 'function') {
            state.isAiBusy = true;
            syncUI();
            try {
                const rawW = state.rawMaskCanvas ? state.rawMaskCanvas.width : 960;
                const rawH = state.rawMaskCanvas ? state.rawMaskCanvas.height : 540;
                const aiRes = await window.ForegroundAiSegmenter.segmentPointAI(srcPhoto, nx, ny, rawW, rawH, state.smartSensitivity);
                if (aiRes && aiRes.mask && aiRes.width && aiRes.height) {
                    _pushUndoSnapshot();
                    _commitBinaryBufferToRawMask(aiRes.mask, aiRes.width, aiRes.height, isErase);
                    rebuildCutout();
                    _refreshEnginesAfterMaskChange();
                    if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                    return;
                }
            } catch (_) {
                // Çevrimdışı veya arka plan alanı tıklandıysa yerel kenar yakalamaya geç
            } finally {
                state.isAiBusy = false;
                syncUI();
            }
        }

        const ad = _getPhotoAnalysisData();
        if (!ad) return;

        if (window.ForegroundAiSegmenter && typeof window.ForegroundAiSegmenter.segmentPoint === 'function') {
            const localRes = window.ForegroundAiSegmenter.segmentPoint(ad, nx, ny, state.smartSensitivity);
            if (localRes && localRes.mask && localRes.width && localRes.height) {
                _pushUndoSnapshot();
                _commitBinaryBufferToRawMask(localRes.mask, localRes.width, localRes.height, isErase);
                rebuildCutout();
                _refreshEnginesAfterMaskChange();
                if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                return;
            }
        }

        const { w, h, rgba, grad } = ad;
        const sx = Math.max(0, Math.min(w - 1, Math.round(nx * (w - 1))));
        const sy = Math.max(0, Math.min(h - 1, Math.round(ny * (h - 1))));

        // Tohum bölgesindeki 3x3 ortalama + lokal renk örnekleri
        const seeds = [];
        for (let dy = -2; dy <= 2; dy += 2) {
            for (let dx = -2; dx <= 2; dx += 2) {
                const px = Math.max(0, Math.min(w - 1, sx + dx));
                const py = Math.max(0, Math.min(h - 1, sy + dy));
                const p = (py * w + px) * 4;
                seeds.push([rgba[p], rgba[p + 1], rgba[p + 2]]);
            }
        }

        const tol = Math.max(10, state.smartSensitivity || 28);
        const maxDistSq = tol * tol * 2.1;
        const edgeBarrier = Math.max(18, tol * 1.45);

        const mask = new Uint8Array(w * h);
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const seedIdx = sy * w + sx;
        visited[seedIdx] = 1;
        mask[seedIdx] = 255;
        queue[tail++] = seedIdx;

        while (head < tail) {
            const curr = queue[head++];
            const cx = curr % w;
            const cy = (curr - cx) / w;
            const cp = curr * 4;
            const cr = rgba[cp], cg = rgba[cp + 1], cb = rgba[cp + 2];

            const nbrs = [
                cx > 0 ? curr - 1 : -1,
                cx < w - 1 ? curr + 1 : -1,
                cy > 0 ? curr - w : -1,
                cy < h - 1 ? curr + w : -1
            ];

            for (let k = 0; k < 4; k++) {
                const ni = nbrs[k];
                if (ni < 0 || visited[ni]) continue;
                visited[ni] = 1;

                const np = ni * 4;
                const nr = rgba[np], ng = rgba[np + 1], nb = rgba[np + 2];

                // Komşudan komşuya ani renk zıplaması + Sobel duvarı kontrolü
                const stepDistSq = _colorDistSq(cr, cg, cb, nr, ng, nb);
                if (grad[ni] > edgeBarrier && stepDistSq > maxDistSq * 0.35) continue;

                let minSeedSq = 1e9;
                for (let s = 0; s < seeds.length; s++) {
                    const d = _colorDistSq(seeds[s][0], seeds[s][1], seeds[s][2], nr, ng, nb);
                    if (d < minSeedSq) minSeedSq = d;
                }
                if (minSeedSq <= maxDistSq || stepDistSq <= maxDistSq * 0.14) {
                    mask[ni] = 255;
                    queue[tail++] = ni;
                }
            }
        }

        _pushUndoSnapshot();
        _commitBinaryBufferToRawMask(mask, w, h, isErase);
        rebuildCutout();
        _refreshEnginesAfterMaskChange();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    }

    // Nesne Kutusu Yakalama (Arka Plan Web Worker RMBG-1.4 AI Dekupe + Yüksek Çözünürlüklü Yerel Yedek)
    function _getBoxLocalAnalysisData(b0, b1) {
        const nativeImg = _getNativePhotoElement();
        if (!nativeImg) return null;
        const natW = nativeImg.naturalWidth || nativeImg.width || 0;
        const natH = nativeImg.naturalHeight || nativeImg.height || 0;
        if (!natW || !natH) return null;

        const minU = Math.max(0, Math.min(1, Math.min(b0.x, b1.x)));
        const maxU = Math.max(0, Math.min(1, Math.max(b0.x, b1.x)));
        const minV = Math.max(0, Math.min(1, Math.min(b0.y, b1.y)));
        const maxV = Math.max(0, Math.min(1, Math.max(b0.y, b1.y)));
        const bw = maxU - minU;
        const bh = maxV - minV;
        if (bw < 0.005 || bh < 0.005 || (bw > 0.85 && bh > 0.85)) return null;

        const padU = Math.max(0.03, bw * 0.25);
        const padV = Math.max(0.03, bh * 0.25);
        const cU0 = Math.max(0, minU - padU);
        const cU1 = Math.min(1, maxU + padU);
        const cV0 = Math.max(0, minV - padV);
        const cV1 = Math.min(1, maxV + padV);

        const sx = Math.max(0, Math.floor(cU0 * natW));
        const sy = Math.max(0, Math.floor(cV0 * natH));
        const sw = Math.max(8, Math.min(natW - sx, Math.ceil((cU1 - cU0) * natW)));
        const sh = Math.max(8, Math.min(natH - sy, Math.ceil((cV1 - cV0) * natH)));

        const maxCrop = 520;
        const sc = Math.min(1, maxCrop / Math.max(sw, sh));
        const cw = Math.max(64, Math.round(sw * sc));
        const ch = Math.max(64, Math.round(sh * sc));

        const cvs = document.createElement('canvas');
        cvs.width = cw;
        cvs.height = ch;
        const ctx = cvs.getContext('2d');
        ctx.drawImage(nativeImg, sx, sy, sw, sh, 0, 0, cw, ch);
        const rgba = ctx.getImageData(0, 0, cw, ch).data;
        const n = cw * ch;
        const grad = new Float32Array(n);
        for (let y = 1; y < ch - 1; y++) {
            const row = y * cw;
            for (let x = 1; x < cw - 1; x++) {
                const idx = row + x;
                const pL = (idx - 1) * 4, pR = (idx + 1) * 4, pU = (idx - cw) * 4, pD = (idx + cw) * 4;
                const rx = Math.max(Math.abs(rgba[pR] - rgba[pL]), Math.abs(rgba[pR + 1] - rgba[pL + 1]), Math.abs(rgba[pR + 2] - rgba[pL + 2])) * 0.5;
                const ry = Math.max(Math.abs(rgba[pD] - rgba[pU]), Math.abs(rgba[pD + 1] - rgba[pU + 1]), Math.abs(rgba[pD + 2] - rgba[pU + 2])) * 0.5;
                grad[idx] = Math.hypot(rx, ry);
            }
        }
        return { w: cw, h: ch, rgba, grad, cU0, cV0, cU1, cV1, minU, maxU, minV, maxV };
    }

    function _applySmartSubtractAtBox(b0, b1) {
        const localCrop = _getBoxLocalAnalysisData(b0, b1);
        const ad = localCrop || _getPhotoAnalysisData();
        if (!ad || !state.rawMaskCanvas) return false;
        const { w, h, rgba, grad } = ad;

        const cU0 = localCrop ? localCrop.cU0 : 0;
        const cV0 = localCrop ? localCrop.cV0 : 0;
        const cW = localCrop ? Math.max(1e-4, localCrop.cU1 - localCrop.cU0) : 1;
        const cH = localCrop ? Math.max(1e-4, localCrop.cV1 - localCrop.cV0) : 1;
        const minU = Math.min(b0.x, b1.x);
        const maxU = Math.max(b0.x, b1.x);
        const minV = Math.min(b0.y, b1.y);
        const maxV = Math.max(b0.y, b1.y);

        const minX = Math.max(1, Math.min(w - 2, Math.floor(((minU - cU0) / cW) * w)));
        const maxX = Math.max(minX + 2, Math.min(w - 2, Math.ceil(((maxU - cU0) / cW) * w)));
        const minY = Math.max(1, Math.min(h - 2, Math.floor(((minV - cV0) / cH) * h)));
        const maxY = Math.max(minY + 2, Math.min(h - 2, Math.ceil(((maxV - cV0) / cH) * h)));

        // Mevcut maskeyi aynı koordinat çerçevesine örnekle
        const mCvs = document.createElement('canvas');
        mCvs.width = w;
        mCvs.height = h;
        const mCtx = mCvs.getContext('2d');
        const rawW = state.rawMaskCanvas.width;
        const rawH = state.rawMaskCanvas.height;
        mCtx.drawImage(
            state.rawMaskCanvas,
            cU0 * rawW, cV0 * rawH, cW * rawW, cH * rawH,
            0, 0, w, h
        );
        const curData = mCtx.getImageData(0, 0, w, h).data;

        // Kutu dış sınırına temas eden korunan maske piksellerinden içeri doğru kenar/renk koruması yay
        const protectedPx = new Uint8Array(w * h);
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0, tail = 0;

        const pad = 8;
        const rMinX = Math.max(0, minX - pad);
        const rMaxX = Math.min(w - 1, maxX + pad);
        const rMinY = Math.max(0, minY - pad);
        const rMaxY = Math.min(h - 1, maxY + pad);

        for (let y = rMinY; y <= rMaxY; y++) {
            for (let x = rMinX; x <= rMaxX; x++) {
                const insideBox = (x >= minX && x <= maxX && y >= minY && y <= maxY);
                if (insideBox) continue;
                const idx = y * w + x;
                if (curData[idx * 4 + 3] > 16) {
                    visited[idx] = 1;
                    protectedPx[idx] = 1;
                    // Sadece kutunun hemen dış sınırındaki pikselleri tohumla
                    if (x >= minX - 2 && x <= maxX + 2 && y >= minY - 2 && y <= maxY + 2) {
                        queue[tail++] = idx;
                    }
                }
            }
        }

        const tol = Math.max(12, (state.smartSensitivity || 28) * 1.1);
        const maxBleedDistSq = tol * tol * 1.85;
        const edgeBarrier = Math.max(16, tol * 1.25);
        const maxInwardDepth = Math.max(8, Math.min(28, Math.round(Math.min(maxX - minX, maxY - minY) * 0.22)));

        while (head < tail) {
            const curr = queue[head++];
            const cx = curr % w;
            const cy = (curr - cx) / w;
            const cp = curr * 4;
            const cr = rgba[cp], cg = rgba[cp + 1], cb = rgba[cp + 2];

            const nbrs = [
                cx > rMinX ? curr - 1 : -1,
                cx < rMaxX ? curr + 1 : -1,
                cy > rMinY ? curr - w : -1,
                cy < rMaxY ? curr + w : -1
            ];
            for (let k = 0; k < 4; k++) {
                const ni = nbrs[k];
                if (ni < 0 || visited[ni]) continue;
                visited[ni] = 1;
                const nx = ni % w;
                const ny = (ni - nx) / w;
                if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;
                if (curData[ni * 4 + 3] <= 8) continue;

                const dEdge = Math.min(nx - minX, maxX - nx, ny - minY, maxY - ny);
                if (dEdge > maxInwardDepth) continue;

                const np = ni * 4;
                const stepDistSq = _colorDistSq(cr, cg, cb, rgba[np], rgba[np + 1], rgba[np + 2]);
                if (grad[ni] > edgeBarrier && stepDistSq > maxBleedDistSq * 0.30) continue;
                if (stepDistSq <= maxBleedDistSq) {
                    protectedPx[ni] = 1;
                    queue[tail++] = ni;
                }
            }
        }

        const eraseBuf = new Uint8Array(w * h);
        let erasedCount = 0;
        for (let y = minY; y <= maxY; y++) {
            const row = y * w;
            for (let x = minX; x <= maxX; x++) {
                const idx = row + x;
                if (curData[idx * 4 + 3] > 8 && !protectedPx[idx]) {
                    eraseBuf[idx] = 255;
                    erasedCount++;
                }
            }
        }
        if (erasedCount === 0) {
            _warnEmptySubModeIfNeeded();
            return false;
        }

        _pushUndoSnapshot();
        if (localCrop) {
            const cropBin = document.createElement('canvas');
            cropBin.width = w;
            cropBin.height = h;
            const cCtx = cropBin.getContext('2d');
            const cImg = cCtx.createImageData(w, h);
            const cd = cImg.data;
            for (let i = 0; i < w * h; i++) {
                if (eraseBuf[i] > 0) {
                    const p = i * 4;
                    cd[p] = 255; cd[p + 1] = 255; cd[p + 2] = 255; cd[p + 3] = 255;
                }
            }
            cCtx.putImageData(cImg, 0, 0);
            _bakeShapesToBase();
            const rCtx = state.rawMaskCanvas.getContext('2d');
            rCtx.save();
            rCtx.globalCompositeOperation = 'destination-out';
            rCtx.imageSmoothingEnabled = true;
            rCtx.imageSmoothingQuality = 'high';
            rCtx.drawImage(cropBin, localCrop.cU0 * rawW, localCrop.cV0 * rawH, cW * rawW, cH * rawH);
            rCtx.restore();
            state.hasMask = _detectHasPixels(state.rawMaskCanvas);
        } else {
            _commitBinaryBufferToRawMask(eraseBuf, w, h, true);
        }
        rebuildCutout();
        _refreshEnginesAfterMaskChange();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        return true;
    }

    async function _applySmartBoxSnap(b0, b1, isErase) {
        _ensureMaskCanvases();
        if (isErase) {
            if (!_hasMaskPixelsInNormBox(b0.x, b0.y, b1.x, b1.y)) {
                _warnEmptySubModeIfNeeded();
                return;
            }
            _applySmartSubtractAtBox(b0, b1);
            return;
        }
        const srcPhoto = _getNativePhotoElement() || _getLivePhotoSourceCanvas();
        if (srcPhoto && window.ForegroundAiSegmenter && typeof window.ForegroundAiSegmenter.segmentBoxAI === 'function') {
            state.isAiBusy = true;
            syncUI();
            try {
                const rawW = state.rawMaskCanvas ? state.rawMaskCanvas.width : 960;
                const rawH = state.rawMaskCanvas ? state.rawMaskCanvas.height : 540;
                const aiRes = await window.ForegroundAiSegmenter.segmentBoxAI(srcPhoto, b0, b1, rawW, rawH, state.smartSensitivity);
                if (aiRes && aiRes.mask && aiRes.width && aiRes.height) {
                    _pushUndoSnapshot();
                    _commitBinaryBufferToRawMask(aiRes.mask, aiRes.width, aiRes.height, isErase);
                    rebuildCutout();
                    _refreshEnginesAfterMaskChange();
                    if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                    return;
                }
            } catch (_) {
                // Çevrimdışı durumda yerel yedek çalışır
            } finally {
                state.isAiBusy = false;
                syncUI();
            }
        }

        const localCrop = _getBoxLocalAnalysisData(b0, b1);
        const ad = localCrop || _getPhotoAnalysisData();
        if (!ad) return;
        const { w, h, rgba, grad } = ad;

        const cU0 = localCrop ? localCrop.cU0 : 0;
        const cV0 = localCrop ? localCrop.cV0 : 0;
        const cW = localCrop ? Math.max(1e-4, localCrop.cU1 - localCrop.cU0) : 1;
        const cH = localCrop ? Math.max(1e-4, localCrop.cV1 - localCrop.cV0) : 1;
        const minU = Math.min(b0.x, b1.x);
        const maxU = Math.max(b0.x, b1.x);
        const minV = Math.min(b0.y, b1.y);
        const maxV = Math.max(b0.y, b1.y);

        const minX = Math.max(1, Math.min(w - 2, Math.floor(((minU - cU0) / cW) * w)));
        const maxX = Math.max(minX + 2, Math.min(w - 2, Math.ceil(((maxU - cU0) / cW) * w)));
        const minY = Math.max(1, Math.min(h - 2, Math.floor(((minV - cV0) / cH) * h)));
        const maxY = Math.max(minY + 2, Math.min(h - 2, Math.ceil(((maxV - cV0) / cH) * h)));

        // Dış halka (arka plan renk imzası) ve iç çekirdek (ön plan renk imzası) örnekleri
        const bgSamples = [];
        const fgSamples = [];
        const pad = 10;
        const ringMinX = Math.max(0, minX - pad);
        const ringMaxX = Math.min(w - 1, maxX + pad);
        const ringMinY = Math.max(0, minY - pad);
        const ringMaxY = Math.min(h - 1, maxY + pad);

        const stepX = Math.max(1, Math.floor((ringMaxX - ringMinX) / 22));
        const stepY = Math.max(1, Math.floor((ringMaxY - ringMinY) / 22));

        const addUniqueSample = (arr, r, g, b, limit) => {
            if (arr.length >= limit) return;
            for (let i = 0; i < arr.length; i++) {
                if (_colorDistSq(arr[i][0], arr[i][1], arr[i][2], r, g, b) < 140) return;
            }
            arr.push([r, g, b]);
        };

        for (let y = ringMinY; y <= ringMaxY; y += stepY) {
            for (let x = ringMinX; x <= ringMaxX; x += stepX) {
                const insideBox = (x >= minX && x <= maxX && y >= minY && y <= maxY);
                if (!insideBox) {
                    const p = (y * w + x) * 4;
                    addUniqueSample(bgSamples, rgba[p], rgba[p + 1], rgba[p + 2], 42);
                }
            }
        }

        const coreMinX = Math.round(minX + (maxX - minX) * 0.25);
        const coreMaxX = Math.round(minX + (maxX - minX) * 0.75);
        const coreMinY = Math.round(minY + (maxY - minY) * 0.20);
        const coreMaxY = Math.round(minY + (maxY - minY) * 0.80);
        const cStepX = Math.max(1, Math.floor((coreMaxX - coreMinX) / 14));
        const cStepY = Math.max(1, Math.floor((coreMaxY - coreMinY) / 14));

        for (let y = coreMinY; y <= coreMaxY; y += cStepY) {
            for (let x = coreMinX; x <= coreMaxX; x += cStepX) {
                const p = (y * w + x) * 4;
                const r = rgba[p], g = rgba[p + 1], b = rgba[p + 2];
                let minBg = 1e9;
                for (let k = 0; k < bgSamples.length; k++) {
                    const d = _colorDistSq(bgSamples[k][0], bgSamples[k][1], bgSamples[k][2], r, g, b);
                    if (d < minBg) minBg = d;
                }
                if (minBg > 320 || bgSamples.length === 0) {
                    addUniqueSample(fgSamples, r, g, b, 36);
                }
            }
        }

        if (fgSamples.length === 0) {
            // Yedek: çekirdeğin tam ortasından örnek al
            const cx = Math.round((minX + maxX) * 0.5);
            const cy = Math.round((minY + maxY) * 0.5);
            const cp = (cy * w + cx) * 4;
            fgSamples.push([rgba[cp], rgba[cp + 1], rgba[cp + 2]]);
        }

        const sens = (state.smartSensitivity || 28) / 28; // ~1.0 normal
        const fgWeight = 1.08 / Math.max(0.45, Math.min(2.0, sens));

        const mask = new Uint8Array(w * h);
        for (let y = minY; y <= maxY; y++) {
            const row = y * w;
            for (let x = minX; x <= maxX; x++) {
                const idx = row + x;
                const p = idx * 4;
                const r = rgba[p], g = rgba[p + 1], b = rgba[p + 2];

                let minBg = 1e9;
                for (let k = 0; k < bgSamples.length; k++) {
                    const d = _colorDistSq(bgSamples[k][0], bgSamples[k][1], bgSamples[k][2], r, g, b);
                    if (d < minBg) minBg = d;
                }
                let minFg = 1e9;
                for (let k = 0; k < fgSamples.length; k++) {
                    const d = _colorDistSq(fgSamples[k][0], fgSamples[k][1], fgSamples[k][2], r, g, b);
                    if (d < minFg) minFg = d;
                }

                // Kutu sınırına çok yakın (en dış %6) pikseller için arka plan önyargısı ekle
                const edgeBias = (x <= minX + 3 || x >= maxX - 3 || y <= minY + 3 || y >= maxY - 3) ? 0.65 : 1.0;
                if ((minFg * fgWeight) < (minBg * edgeBias) && minBg > 180 / Math.max(0.5, sens)) {
                    mask[idx] = 255;
                }
            }
        }

        // İzole tekil arka plan gürültülerini temizle (basit 8-komşu çoğunluk filtresi)
        const cleaned = new Uint8Array(w * h);
        for (let y = minY; y <= maxY; y++) {
            const row = y * w;
            for (let x = minX; x <= maxX; x++) {
                const idx = row + x;
                let count = 0;
                for (let oy = -1; oy <= 1; oy++) {
                    const ny = y + oy;
                    if (ny < minY || ny > maxY) continue;
                    for (let ox = -1; ox <= 1; ox++) {
                        const nx = x + ox;
                        if (nx < minX || nx > maxX) continue;
                        if (mask[ny * w + nx] > 0) count++;
                    }
                }
                if (mask[idx] > 0) {
                    cleaned[idx] = (count >= 3 || grad[idx] > 28) ? 255 : 0;
                } else {
                    cleaned[idx] = (count >= 7) ? 255 : 0;
                }
            }
        }

        _pushUndoSnapshot();
        if (localCrop) {
            const rawW = state.rawMaskCanvas ? state.rawMaskCanvas.width : 960;
            const rawH = state.rawMaskCanvas ? state.rawMaskCanvas.height : 540;
            const cropBin = document.createElement('canvas');
            cropBin.width = w;
            cropBin.height = h;
            const cCtx = cropBin.getContext('2d');
            const cImg = cCtx.createImageData(w, h);
            const cd = cImg.data;
            for (let i = 0; i < w * h; i++) {
                if (cleaned[i] > 0) {
                    const p = i * 4;
                    cd[p] = 255; cd[p + 1] = 255; cd[p + 2] = 255; cd[p + 3] = cleaned[i];
                }
            }
            cCtx.putImageData(cImg, 0, 0);
            _bakeShapesToBase();
            const rCtx = state.rawMaskCanvas.getContext('2d');
            rCtx.save();
            rCtx.globalCompositeOperation = isErase ? 'destination-out' : 'source-over';
            rCtx.imageSmoothingEnabled = true;
            rCtx.imageSmoothingQuality = 'high';
            rCtx.drawImage(cropBin, localCrop.cU0 * rawW, localCrop.cV0 * rawH, cW * rawW, cH * rawH);
            rCtx.restore();
            state.hasMask = _detectHasPixels(state.rawMaskCanvas);
        } else {
            _commitBinaryBufferToRawMask(cleaned, w, h, isErase);
        }
        rebuildCutout();
        _refreshEnginesAfterMaskChange();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    }

    // Canlı 60fps Kenar-Duyarlı Akıllı Fırça Segmenti (Photo UV uzayında çalışır)
    function _paintSmartStrokeSegment(u0, u1, isErase) {
        _ensureMaskCanvases();
        _bakeShapesToBase();
        const raw = state.rawMaskCanvas;
        if (!raw) return false;

        const ad = _getPhotoAnalysisData();
        if (!ad) return false;

        const cw = raw.width;
        const ch = raw.height;
        const brushPx = Math.max(4, Math.round(_getBrushRadiusOnRawMask(cw) * 2));

        if (!window.ForegroundAiSegmenter || typeof window.ForegroundAiSegmenter.paintSmartBrushStep !== 'function') {
            _drawBrushSegment(u0.x, u0.y, u1.x, u1.y, isErase);
            return true;
        }

        const dx = (u1.x - u0.x) * cw;
        const dy = (u1.y - u0.y) * ch;
        const dist = Math.hypot(dx, dy);
        const stepSize = Math.max(2, Math.round(brushPx * 0.25));
        const steps = Math.max(1, Math.min(24, Math.ceil(dist / stepSize)));

        let anyChanged = false;
        for (let s = 0; s <= steps; s++) {
            const t = steps === 0 ? 1 : s / steps;
            const nx = Math.max(0, Math.min(1, u0.x + (u1.x - u0.x) * t));
            const ny = Math.max(0, Math.min(1, u0.y + (u1.y - u0.y) * t));
            const chg = window.ForegroundAiSegmenter.paintSmartBrushStep(
                ad,
                raw,
                nx,
                ny,
                brushPx,
                cw,
                ch,
                state.smartSensitivity,
                isErase,
                state._smartPalette
            );
            if (chg) anyChanged = true;
        }
        if (anyChanged && !isErase) {
            state.hasMask = true;
        }
        return anyChanged;
    }

    // Kenar Arındırma (Ağaç yaprakları ve ince sınırlar içindeki gökyüzü/arka plan boşluklarını temizler)
    function refineTreeEdges() {
        if (!state.hasMask || !state.rawMaskCanvas) {
            if (typeof window.showToast === 'function') {
                window.showToast('Önce nesne yakala veya fırça ile bir alan seçin.', 'warning');
            }
            return;
        }
        const ad = _getPhotoAnalysisData();
        if (!ad) return;
        const { w, h, rgba } = ad;

        const mCvs = document.createElement('canvas');
        mCvs.width = w;
        mCvs.height = h;
        const mCtx = mCvs.getContext('2d');
        mCtx.drawImage(state.rawMaskCanvas, 0, 0, w, h);
        const mData = mCtx.getImageData(0, 0, w, h).data;

        const bin = new Uint8Array(w * h);
        for (let i = 0; i < w * h; i++) {
            bin[i] = mData[i * 4 + 3] > 120 ? 1 : 0;
        }

        const out = new Uint8Array(w * h);
        for (let i = 0; i < w * h; i++) out[i] = bin[i] ? 255 : 0;

        const searchR = 7;
        for (let y = 1; y < h - 1; y++) {
            const row = y * w;
            for (let x = 1; x < w - 1; x++) {
                const idx = row + x;
                if (!bin[idx]) continue;

                // Sadece sınır bandındaki veya ince dallar içindeki pikselleri incele
                const nearZero = !bin[idx - 1] || !bin[idx + 1] || !bin[idx - w] || !bin[idx + w];
                if (!nearZero) {
                    // 4px çapta 0 varsa yine sınır bandında say
                    let hasNearOut = false;
                    for (let oy = -3; oy <= 3 && !hasNearOut; oy += 3) {
                        const yy = y + oy;
                        if (yy < 0 || yy >= h) continue;
                        for (let ox = -3; ox <= 3; ox += 3) {
                            const xx = x + ox;
                            if (xx >= 0 && xx < w && !bin[yy * w + xx]) {
                                hasNearOut = true;
                                break;
                            }
                        }
                    }
                    if (!hasNearOut) continue;
                }

                // Yakındaki arka plan (bin===0) ve iç çekirdek (bin===1) örneklerini karşılaştır
                let outSumR = 0, outSumG = 0, outSumB = 0, outCnt = 0;
                let inSumR = 0, inSumG = 0, inSumB = 0, inCnt = 0;

                for (let oy = -searchR; oy <= searchR; oy += 2) {
                    const yy = y + oy;
                    if (yy < 0 || yy >= h) continue;
                    for (let ox = -searchR; ox <= searchR; ox += 2) {
                        const xx = x + ox;
                        if (xx < 0 || xx >= w) continue;
                        const ni = yy * w + xx;
                        const np = ni * 4;
                        if (!bin[ni]) {
                            outSumR += rgba[np]; outSumG += rgba[np + 1]; outSumB += rgba[np + 2]; outCnt++;
                        } else if (Math.abs(ox) >= 3 || Math.abs(oy) >= 3) {
                            inSumR += rgba[np]; inSumG += rgba[np + 1]; inSumB += rgba[np + 2]; inCnt++;
                        }
                    }
                }

                if (outCnt >= 3 && inCnt >= 2) {
                    const or = outSumR / outCnt, og = outSumG / outCnt, ob = outSumB / outCnt;
                    const ir = inSumR / inCnt, ig = inSumG / inCnt, ib = inSumB / inCnt;
                    const p = idx * 4;
                    const dOut = _colorDistSq(rgba[p], rgba[p + 1], rgba[p + 2], or, og, ob);
                    const dIn = _colorDistSq(rgba[p], rgba[p + 1], rgba[p + 2], ir, ig, ib);
                    if (dOut < dIn * 0.72) {
                        out[idx] = 0;
                    }
                }
            }
        }

        _pushUndoSnapshot();
        _bakeShapesToBase();
        const rCtx = state.rawMaskCanvas.getContext('2d');
        rCtx.clearRect(0, 0, state.rawMaskCanvas.width, state.rawMaskCanvas.height);
        _commitBinaryBufferToRawMask(out, w, h, false);
        rebuildCutout();
        _refreshEnginesAfterMaskChange();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    }

    function setSmartMode(mode) {
        state.smartMode = (mode === 'sub') ? 'sub' : 'add';
        if (!state.activeTool || state.activeTool === 'edit_vertices') {
            setTool(state.smartMode === 'sub' ? 'eraser' : 'brush');
            return;
        }
        if (state.activeTool === 'smart_object' && state.smartMode === 'sub') {
            setTool('eraser');
            return;
        }
        if (state.activeTool === 'eraser' && state.smartMode === 'add') {
            state.activeTool = 'brush';
            state._lastEditTool = 'brush';
        } else if (state.activeTool === 'brush' && state.smartMode === 'sub') {
            state.activeTool = 'eraser';
            state._lastEditTool = 'eraser';
        }
        _renderOverlaySvg();
        syncUI();
    }

    function _renderOverlaySvg() {
        const svg = state.overlaySvg;
        if (!svg) {
            document.body.classList.remove('fg-mask-editing');
            return;
        }
        svg.innerHTML = '';

        const editing = state.activeTool !== null;
        document.body.classList.toggle('fg-mask-editing', editing);
        svg.classList.toggle('is-editing', editing);
        svg.classList.toggle('is-brush-cursor', state.activeTool === 'brush' || state.activeTool === 'eraser' || state.activeTool === 'smart_brush' || state.activeTool === 'edge_push');
        if (!editing) return;

        // Nesne Yakala sürüklenen kutusu (Photo UV -> Container Norm)
        if (state.activeTool === 'smart_object' && state.isDrawingBox && state.boxStart && state.boxCurrent) {
            const c0 = _photoNormToContainerNorm(state.boxStart.x, state.boxStart.y);
            const c1 = _photoNormToContainerNorm(state.boxCurrent.x, state.boxCurrent.y);
            const x = Math.min(c0.x, c1.x) * 1000;
            const y = Math.min(c0.y, c1.y) * 1000;
            const w = Math.abs(c1.x - c0.x) * 1000;
            const h = Math.abs(c1.y - c0.y) * 1000;
            const rectEl = document.createElementNS(SVG_NS, 'rect');
            rectEl.setAttribute('x', x.toFixed(1));
            rectEl.setAttribute('y', y.toFixed(1));
            rectEl.setAttribute('width', w.toFixed(1));
            rectEl.setAttribute('height', h.toFixed(1));
            rectEl.setAttribute('fill', state.smartMode === 'sub' ? 'rgba(245, 158, 11, 0.16)' : 'rgba(14, 165, 233, 0.16)');
            rectEl.setAttribute('stroke', state.smartMode === 'sub' ? '#f59e0b' : '#38bdf8');
            rectEl.setAttribute('stroke-width', '2');
            rectEl.setAttribute('stroke-dasharray', '6 4');
            rectEl.setAttribute('vector-effect', 'non-scaling-stroke');
            svg.appendChild(rectEl);
        }

        // Kement çizgisi
        if (state.activeTool === 'lasso' && state.lassoPoints.length > 1) {
            const isSubMode = state.smartMode === 'sub';
            const poly = document.createElementNS(SVG_NS, 'polygon');
            poly.setAttribute('points', state.lassoPoints.map(p => {
                const cp = _photoNormToContainerNorm(p.x, p.y);
                return `${(cp.x * 1000).toFixed(1)},${(cp.y * 1000).toFixed(1)}`;
            }).join(' '));
            poly.setAttribute('fill', isSubMode ? 'rgba(245, 158, 11, 0.20)' : 'rgba(239, 68, 68, 0.22)');
            poly.setAttribute('stroke', isSubMode ? '#f59e0b' : '#ffffff');
            poly.setAttribute('stroke-width', '2');
            if (isSubMode) poly.setAttribute('stroke-dasharray', '5 3');
            poly.setAttribute('vector-effect', 'non-scaling-stroke');
            svg.appendChild(poly);
        }

        // Köşe Düzenle modu (kapatılmış çokgen/kement tutamaçları)
        if (state.activeTool === 'edit_vertices' && window.ForegroundMaskEditor && typeof window.ForegroundMaskEditor.renderShapesOverlay === 'function') {
            const cc = _getContainer();
            const rect = cc ? cc.getBoundingClientRect() : null;
            const rw = (rect && rect.width > 0) ? rect.width : 800;
            const rh = (rect && rect.height > 0) ? rect.height : 600;
            window.ForegroundMaskEditor.renderShapesOverlay(
                svg,
                state.maskShapes,
                state.editingShapeId,
                state.selectedVertexIdx,
                _photoNormToContainerNorm,
                rw,
                rh
            );
        }

        // Çokgen köşeleri ve canlı bağlantı çizgisi
        if (state.activeTool === 'polygon' && state.polygonPoints.length > 0) {
            const isSubMode = state.smartMode === 'sub';
            const cPts = state.polygonPoints.map(p => _photoNormToContainerNorm(p.x, p.y));
            const pts = cPts.map(cp => `${(cp.x * 1000).toFixed(1)},${(cp.y * 1000).toFixed(1)}`);
            if (state.lastHoverPos && state.draggingDraftPolyIdx < 0) {
                pts.push(`${(state.lastHoverPos.x * 1000).toFixed(1)},${(state.lastHoverPos.y * 1000).toFixed(1)}`);
            }
            const polyline = document.createElementNS(SVG_NS, 'polyline');
            polyline.setAttribute('points', pts.join(' '));
            polyline.setAttribute('fill', isSubMode ? 'rgba(245, 158, 11, 0.16)' : 'rgba(239, 68, 68, 0.16)');
            polyline.setAttribute('stroke', isSubMode ? '#f59e0b' : '#38bdf8');
            polyline.setAttribute('stroke-width', '2');
            if (isSubMode) polyline.setAttribute('stroke-dasharray', '5 3');
            polyline.setAttribute('vector-effect', 'non-scaling-stroke');
            svg.appendChild(polyline);

            if (cPts.length >= 3) {
                const closeLine = document.createElementNS(SVG_NS, 'line');
                closeLine.setAttribute('x1', (cPts[cPts.length - 1].x * 1000).toFixed(1));
                closeLine.setAttribute('y1', (cPts[cPts.length - 1].y * 1000).toFixed(1));
                closeLine.setAttribute('x2', (cPts[0].x * 1000).toFixed(1));
                closeLine.setAttribute('y2', (cPts[0].y * 1000).toFixed(1));
                closeLine.setAttribute('stroke', 'rgba(245, 158, 11, 0.7)');
                closeLine.setAttribute('stroke-width', '1.5');
                closeLine.setAttribute('stroke-dasharray', '4 4');
                closeLine.setAttribute('vector-effect', 'non-scaling-stroke');
                svg.appendChild(closeLine);
            }

            cPts.forEach((cp, idx) => {
                const isDraggingThis = (idx === state.draggingDraftPolyIdx);
                const circle = document.createElementNS(SVG_NS, 'circle');
                circle.setAttribute('cx', (cp.x * 1000).toFixed(1));
                circle.setAttribute('cy', (cp.y * 1000).toFixed(1));
                circle.setAttribute('r', (idx === 0 || isDraggingThis) ? '6' : '4.8');
                circle.setAttribute('fill', idx === 0 ? '#f59e0b' : (isDraggingThis ? '#38bdf8' : '#ffffff'));
                circle.setAttribute('stroke', '#0f172a');
                circle.setAttribute('stroke-width', '1.6');
                circle.setAttribute('vector-effect', 'non-scaling-stroke');
                svg.appendChild(circle);
            });
        }

        // Yalnızca fırça araçlarında fırça çemberi imleci göster (Çokgen, Serbest Çizim, Kement doğal fare oku kullanır)
        if ((state.activeTool === 'brush' || state.activeTool === 'eraser' || state.activeTool === 'edge_push' || state.activeTool === 'smart_brush') && state.lastHoverPos) {
            const cc = _getContainer();
            const rect = cc ? cc.getBoundingClientRect() : null;
            const rw = (rect && rect.width > 0) ? rect.width : 800;
            const rh = (rect && rect.height > 0) ? rect.height : 600;
            const isSub = (state.activeTool === 'eraser') || (state.smartMode === 'sub');
            const isSmart = state.activeTool === 'smart_brush';
            const isPush = state.activeTool === 'edge_push';

            const rx = ((state.brushSize * 0.5) / rw) * 1000;
            const ry = ((state.brushSize * 0.5) / rh) * 1000;
            const ell = document.createElementNS(SVG_NS, 'ellipse');
            ell.setAttribute('cx', (state.lastHoverPos.x * 1000).toFixed(1));
            ell.setAttribute('cy', (state.lastHoverPos.y * 1000).toFixed(1));
            ell.setAttribute('rx', rx.toFixed(2));
            ell.setAttribute('ry', ry.toFixed(2));
            ell.setAttribute('fill', isPush ? 'rgba(16,185,129,0.14)' : (isSmart ? (isSub ? 'rgba(245,158,11,0.12)' : 'rgba(56,189,248,0.14)') : (isSub ? 'rgba(245,158,11,0.18)' : 'rgba(239,68,68,0.2)')));
            ell.setAttribute('stroke', isPush ? '#10b981' : (isSmart ? (isSub ? '#f59e0b' : '#38bdf8') : (isSub ? '#f59e0b' : '#ffffff')));
            ell.setAttribute('stroke-width', '1.8');
            if (isSmart || isPush) ell.setAttribute('stroke-dasharray', '4 3');
            ell.setAttribute('vector-effect', 'non-scaling-stroke');
            svg.appendChild(ell);

            if (isSmart || isPush) {
                const dot = document.createElementNS(SVG_NS, 'circle');
                dot.setAttribute('cx', (state.lastHoverPos.x * 1000).toFixed(1));
                dot.setAttribute('cy', (state.lastHoverPos.y * 1000).toFixed(1));
                dot.setAttribute('r', '3.5');
                dot.setAttribute('fill', isPush ? '#10b981' : (isSub ? '#f59e0b' : '#38bdf8'));
                dot.setAttribute('stroke', '#ffffff');
                dot.setAttribute('stroke-width', '1.5');
                dot.setAttribute('vector-effect', 'non-scaling-stroke');
                svg.appendChild(dot);
            }
        }
    }

    function _onPointerMove(e) {
        if (!state.activeTool) return;
        const pos = _getNormPos(e);
        state.lastHoverPos = pos;

        if (state.draggingDraftPolyIdx >= 0 && state.polygonPoints[state.draggingDraftPolyIdx]) {
            if (e.cancelable) e.preventDefault();
            if (state.dragStartPos) {
                const cc = _getContainer();
                const rect = cc ? cc.getBoundingClientRect() : null;
                const rw = (rect && rect.width > 0) ? rect.width : 800;
                const rh = (rect && rect.height > 0) ? rect.height : 600;
                if (Math.hypot((pos.x - state.dragStartPos.x) * rw, (pos.y - state.dragStartPos.y) * rh) > 4) {
                    state.draftPolyMoved = true;
                }
            }
            state.polygonPoints[state.draggingDraftPolyIdx] = _containerNormToPhotoNorm(pos.x, pos.y, false);
            _renderOverlaySvg();
            return;
        }

        if (state.isDraggingVertex && state.editingShapeId && state.selectedVertexIdx >= 0) {
            if (e.cancelable) e.preventDefault();
            const shape = state.maskShapes.find(s => s && s.id === state.editingShapeId);
            if (shape && shape.points[state.selectedVertexIdx]) {
                shape.points[state.selectedVertexIdx] = _containerNormToPhotoNorm(pos.x, pos.y, false);
                if (!state._brushRaf) {
                    state._brushRaf = requestAnimationFrame(() => {
                        state._brushRaf = null;
                        _recompositeFromShapes();
                        rebuildCutout();
                        _renderOverlaySvg();
                    });
                }
            }
            return;
        }

        if (state.isPushingEdge) {
            if (e.cancelable) e.preventDefault();
            const uv = _containerNormToPhotoNorm(pos.x, pos.y, false);
            const u0 = state.lastBrushPt || uv;
            if (window.ForegroundMaskEditor && typeof window.ForegroundMaskEditor.pushEdgeSegment === 'function' && state.rawMaskCanvas) {
                const radiusMask = _getBrushRadiusOnRawMask(state.rawMaskCanvas.width);
                window.ForegroundMaskEditor.pushEdgeSegment(state.rawMaskCanvas, u0.x, u0.y, uv.x, uv.y, radiusMask);
            }
            state.lastBrushPt = uv;
            if (!state._brushRaf) {
                state._brushRaf = requestAnimationFrame(() => {
                    state._brushRaf = null;
                    rebuildCutout();
                    _renderOverlaySvg();
                });
            }
            return;
        }

        if (state.isDrawingBox) {
            if (e.cancelable) e.preventDefault();
            state.boxCurrent = _containerNormToPhotoNorm(pos.x, pos.y);
            _renderOverlaySvg();
            return;
        }

        if (state.isSmartBrushing) {
            if (e.cancelable) e.preventDefault();
            const isErase = (state.smartMode === 'sub') || !!e.altKey;
            const uv = _containerNormToPhotoNorm(pos.x, pos.y);
            const u0 = state.lastBrushPt || uv;
            _paintSmartStrokeSegment(u0, uv, isErase);
            state.lastBrushPt = uv;
            if (!state._brushRaf) {
                state._brushRaf = requestAnimationFrame(() => {
                    state._brushRaf = null;
                    rebuildCutout();
                    _renderOverlaySvg();
                });
            }
            return;
        }

        if (state.isPainting) {
            if (e.cancelable) e.preventDefault();
            const isErase = (state.activeTool === 'eraser') || (state.smartMode === 'sub') || !!e.altKey;
            const uv = _containerNormToPhotoNorm(pos.x, pos.y, false);
            const u0 = state.lastBrushPt || uv;
            _drawBrushSegment(u0.x, u0.y, uv.x, uv.y, isErase);
            state.lastBrushPt = uv;
            if (!state._brushRaf) {
                state._brushRaf = requestAnimationFrame(() => {
                    state._brushRaf = null;
                    rebuildCutout();
                    _renderOverlaySvg();
                });
            }
            return;
        }

        if (state.isDrawingLasso) {
            if (e.cancelable) e.preventDefault();
            state.lassoPoints.push(_containerNormToPhotoNorm(pos.x, pos.y, false));
            _renderOverlaySvg();
        }
    }

    function _onPointerUp(e) {
        window.removeEventListener('mousemove', _onPointerMove);
        window.removeEventListener('mouseup', _onPointerUp);
        window.removeEventListener('touchmove', _onPointerMove);
        window.removeEventListener('touchend', _onPointerUp);

        if (state.draggingDraftPolyIdx >= 0) {
            const idx = state.draggingDraftPolyIdx;
            const moved = state.draftPolyMoved;
            state.draggingDraftPolyIdx = -1;
            state.draftPolyMoved = false;
            state.dragStartPos = null;
            if (!moved && idx === 0 && state.polygonPoints.length >= 3) {
                _completePolygon();
            } else {
                _renderOverlaySvg();
            }
            return;
        }

        if (state.isDraggingVertex) {
            state.isDraggingVertex = false;
            _recompositeFromShapes();
            rebuildCutout();
            _refreshEnginesAfterMaskChange();
            _renderOverlaySvg();
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
            return;
        }

        if (state.isPushingEdge) {
            state.isPushingEdge = false;
            state.lastBrushPt = null;
            state.hasMask = _detectHasPixels(state.rawMaskCanvas);
            rebuildCutout();
            _refreshEnginesAfterMaskChange();
            _renderOverlaySvg();
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
            return;
        }

        if (state.isSmartBrushing) {
            state.isSmartBrushing = false;
            state.lastBrushPt = null;
            state._smartPalette = [];
            state.smartStrokePoints = [];
            state.hasMask = _detectHasPixels(state.rawMaskCanvas);
            rebuildCutout();
            _refreshEnginesAfterMaskChange();
            _renderOverlaySvg();
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
            return;
        }

        if (state.isDrawingBox) {
            state.isDrawingBox = false;
            const b0 = state.boxStart;
            const b1 = state.boxCurrent || b0;
            state.boxStart = null;
            state.boxCurrent = null;
            const isErase = (state.smartMode === 'sub') || !!e.altKey;
            if (b0 && b1) {
                const cc = _getContainer();
                const rect = cc ? cc.getBoundingClientRect() : null;
                const rw = (rect && rect.width > 0) ? rect.width : 800;
                const rh = (rect && rect.height > 0) ? rect.height : 600;
                const c0 = _photoNormToContainerNorm(b0.x, b0.y);
                const c1 = _photoNormToContainerNorm(b1.x, b1.y);
                const pxDist = Math.hypot((c1.x - c0.x) * rw, (c1.y - c0.y) * rh);
                if (pxDist < 8) {
                    _applySmartPointSnap(b0.x, b0.y, isErase);
                } else {
                    _applySmartBoxSnap(b0, b1, isErase);
                }
            }
            _renderOverlaySvg();
            return;
        }

        if (state.isPainting) {
            state.isPainting = false;
            state.lastBrushPt = null;
            state.hasMask = _detectHasPixels(state.rawMaskCanvas);
            rebuildCutout();
            _refreshEnginesAfterMaskChange();
            _renderOverlaySvg();
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
            return;
        }

        if (state.isDrawingLasso) {
            state.isDrawingLasso = false;
            const pts = state.lassoPoints.slice();
            state.lassoPoints = [];
            const isErase = (state.smartMode === 'sub') || !!e.altKey;
            if (pts.length >= 3) {
                _fillNormalizedPath(pts, isErase, 'lasso');
            } else if (pts.length === 2) {
                _pushUndoSnapshot();
                _bakeShapesToBase();
                _drawBrushSegment(pts[0].x, pts[0].y, pts[1].x, pts[1].y, isErase);
                state.hasMask = _detectHasPixels(state.rawMaskCanvas);
                rebuildCutout();
                _refreshEnginesAfterMaskChange();
                _renderOverlaySvg();
                if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
            } else {
                _renderOverlaySvg();
            }
        }
    }

    function _onPointerDown(e) {
        if (!state.activeTool) return;
        if (e.button !== undefined && e.button !== 0) return;

        e.stopPropagation();
        if (e.cancelable) e.preventDefault();

        const pos = _getNormPos(e);
        state.lastHoverPos = pos;

        if (state.activeTool === 'smart_object') {
            const uv = _containerNormToPhotoNorm(pos.x, pos.y);
            state.isDrawingBox = true;
            state.boxStart = uv;
            state.boxCurrent = uv;
            _renderOverlaySvg();
            window.addEventListener('mousemove', _onPointerMove);
            window.addEventListener('mouseup', _onPointerUp);
            window.addEventListener('touchmove', _onPointerMove, { passive: false });
            window.addEventListener('touchend', _onPointerUp);
            return;
        }

        if (state.activeTool === 'smart_brush') {
            _pushUndoSnapshot();
            _bakeShapesToBase();
            const uv = _containerNormToPhotoNorm(pos.x, pos.y);
            state.isSmartBrushing = true;
            state._smartPalette = [];
            state.lastBrushPt = uv;
            const isErase = (state.smartMode === 'sub') || !!e.altKey;
            _paintSmartStrokeSegment(uv, uv, isErase);
            state.hasMask = _detectHasPixels(state.rawMaskCanvas);
            rebuildCutout();
            _renderOverlaySvg();
            window.addEventListener('mousemove', _onPointerMove);
            window.addEventListener('mouseup', _onPointerUp);
            window.addEventListener('touchmove', _onPointerMove, { passive: false });
            window.addEventListener('touchend', _onPointerUp);
            return;
        }

        if (state.activeTool === 'edge_push') {
            _pushUndoSnapshot();
            _bakeShapesToBase();
            const uv = _containerNormToPhotoNorm(pos.x, pos.y, false);
            state.isPushingEdge = true;
            state.lastBrushPt = uv;
            _renderOverlaySvg();
            window.addEventListener('mousemove', _onPointerMove);
            window.addEventListener('mouseup', _onPointerUp);
            window.addEventListener('touchmove', _onPointerMove, { passive: false });
            window.addEventListener('touchend', _onPointerUp);
            return;
        }

        if (state.activeTool === 'brush' || state.activeTool === 'eraser' || state.activeTool === 'freehand') {
            _pushUndoSnapshot();
            _bakeShapesToBase();
            const uv = _containerNormToPhotoNorm(pos.x, pos.y, false);
            state.isPainting = true;
            state.lastBrushPt = uv;
            const isErase = (state.activeTool === 'eraser') || (state.smartMode === 'sub') || !!e.altKey;
            _drawBrushSegment(uv.x, uv.y, uv.x, uv.y, isErase);
            rebuildCutout();
            _renderOverlaySvg();
            window.addEventListener('mousemove', _onPointerMove);
            window.addEventListener('mouseup', _onPointerUp);
            window.addEventListener('touchmove', _onPointerMove, { passive: false });
            window.addEventListener('touchend', _onPointerUp);
            return;
        }

        if (state.activeTool === 'lasso') {
            state.isDrawingLasso = true;
            state.lassoPoints = [_containerNormToPhotoNorm(pos.x, pos.y, false)];
            _renderOverlaySvg();
            window.addEventListener('mousemove', _onPointerMove);
            window.addEventListener('mouseup', _onPointerUp);
            window.addEventListener('touchmove', _onPointerMove, { passive: false });
            window.addEventListener('touchend', _onPointerUp);
            return;
        }

        if (state.activeTool === 'edit_vertices' && window.ForegroundMaskEditor) {
            const cc = _getContainer();
            const rect = cc ? cc.getBoundingClientRect() : null;
            const rw = (rect && rect.width > 0) ? rect.width : 800;
            const rh = (rect && rect.height > 0) ? rect.height : 600;
            const hit = window.ForegroundMaskEditor.hitTestShapes(pos, state.maskShapes, state.editingShapeId, _photoNormToContainerNorm, rw, rh);
            if (!hit) return;

            if (hit.kind === 'select_shape') {
                state.editingShapeId = hit.shapeId;
                state.selectedVertexIdx = -1;
                _renderOverlaySvg();
                return;
            }

            const shape = state.maskShapes.find(s => s && s.id === hit.shapeId);
            if (!shape) return;
            state.editingShapeId = hit.shapeId;

            if (hit.kind === 'vertex') {
                if (e.altKey && shape.points.length > 3) {
                    _pushUndoSnapshot();
                    shape.points.splice(hit.index, 1);
                    state.selectedVertexIdx = -1;
                    _recompositeFromShapes();
                    rebuildCutout();
                    _refreshEnginesAfterMaskChange();
                    _renderOverlaySvg();
                    if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                    return;
                }
                _pushUndoSnapshot();
                state.isDraggingVertex = true;
                state.selectedVertexIdx = hit.index;
                _renderOverlaySvg();
                window.addEventListener('mousemove', _onPointerMove);
                window.addEventListener('mouseup', _onPointerUp);
                window.addEventListener('touchmove', _onPointerMove, { passive: false });
                window.addEventListener('touchend', _onPointerUp);
                return;
            }

            if (hit.kind === 'midpoint') {
                _pushUndoSnapshot();
                const uv = _containerNormToPhotoNorm(pos.x, pos.y, false);
                shape.points.splice(hit.insertIndex, 0, uv);
                state.isDraggingVertex = true;
                state.selectedVertexIdx = hit.insertIndex;
                _recompositeFromShapes();
                rebuildCutout();
                _renderOverlaySvg();
                window.addEventListener('mousemove', _onPointerMove);
                window.addEventListener('mouseup', _onPointerUp);
                window.addEventListener('touchmove', _onPointerMove, { passive: false });
                window.addEventListener('touchend', _onPointerUp);
                return;
            }
            return;
        }

        if (state.activeTool === 'polygon') {
            const now = Date.now();
            const isDbl = (now - state._lastPolyClickTime) < 350;
            state._lastPolyClickTime = now;

            if (isDbl && state.polygonPoints.length >= 2) {
                _completePolygon();
                return;
            }

            const cc = _getContainer();
            const rect = cc ? cc.getBoundingClientRect() : null;
            const rw = (rect && rect.width > 0) ? rect.width : 800;
            const rh = (rect && rect.height > 0) ? rect.height : 600;
            const draftHit = (window.ForegroundMaskEditor && typeof window.ForegroundMaskEditor.hitTestDraftPolygon === 'function')
                ? window.ForegroundMaskEditor.hitTestDraftPolygon(pos, state.polygonPoints, _photoNormToContainerNorm, rw, rh)
                : -1;

            if (draftHit >= 0) {
                if (e.altKey) {
                    state.polygonPoints.splice(draftHit, 1);
                    _renderOverlaySvg();
                    return;
                }
                state.draggingDraftPolyIdx = draftHit;
                state.draftPolyMoved = false;
                state.dragStartPos = pos;
                _renderOverlaySvg();
                window.addEventListener('mousemove', _onPointerMove);
                window.addEventListener('mouseup', _onPointerUp);
                window.addEventListener('touchmove', _onPointerMove, { passive: false });
                window.addEventListener('touchend', _onPointerUp);
                return;
            }

            state.polygonPoints.push(_containerNormToPhotoNorm(pos.x, pos.y, false));
            _renderOverlaySvg();
        }
    }

    function _bindOverlayEvents(svgEl) {
        svgEl.addEventListener('pointerdown', (e) => {
            if (state.activeTool && (e.button === undefined || e.button === 0)) {
                e.stopPropagation();
            }
        });
        svgEl.addEventListener('mousedown', _onPointerDown);
        svgEl.addEventListener('touchstart', _onPointerDown, { passive: false });
        svgEl.addEventListener('mousemove', (e) => {
            if (!state.activeTool || state.isPainting || state.isPushingEdge || state.isDraggingVertex || state.draggingDraftPolyIdx >= 0 || state.isDrawingLasso) return;
            state.lastHoverPos = _getNormPos(e);
            _renderOverlaySvg();
        });
        svgEl.addEventListener('mouseleave', () => {
            if (!state.isPainting && !state.isPushingEdge && !state.isDraggingVertex && state.draggingDraftPolyIdx < 0 && !state.isDrawingLasso) {
                state.lastHoverPos = null;
                _renderOverlaySvg();
            }
        });
        svgEl.addEventListener('dblclick', (e) => {
            if (state.activeTool === 'polygon' && state.polygonPoints.length >= 2) {
                e.preventDefault();
                e.stopPropagation();
                _completePolygon();
            }
        });
        svgEl.addEventListener('wheel', (e) => {
            if (state.activeTool === 'brush' || state.activeTool === 'eraser' || state.activeTool === 'freehand' || state.activeTool === 'edge_push' || state.activeTool === 'smart_brush') {
                if (e.ctrlKey) return;
                e.preventDefault();
                e.stopPropagation();
                const next = Math.max(10, Math.min(150, state.brushSize + (e.deltaY < 0 ? 5 : -5)));
                setParam('brushSize', next);
            }
        }, { passive: false });
    }

    // =========================================================================
    // KONTROL METODLARI
    // =========================================================================
    function setTool(tool) {
        _ensureDomLayers();
        _hookPhotoUpdates();

        if (tool && state.activeTool === tool) {
            return finishSelection();
        }

        // PhotoMasks araçları açıksa çakışmaması için kapat
        if (window.PhotoMasksManager && typeof window.PhotoMasksManager.hideGuides === 'function') {
            try { window.PhotoMasksManager.hideGuides(); } catch (e) {}
        }

        if (tool === 'edit_vertices') {
            if (state.activeTool === 'polygon' && state.polygonPoints.length >= 3) {
                _completePolygon();
            }
            if (!Array.isArray(state.maskShapes) || state.maskShapes.length === 0) {
                if (state.hasMask && state.rawMaskCanvas && window.ForegroundMaskEditor && typeof window.ForegroundMaskEditor.traceMaskContours === 'function') {
                    const traced = window.ForegroundMaskEditor.traceMaskContours(state.rawMaskCanvas);
                    if (traced && traced.length > 0) {
                        _pushUndoSnapshot();
                        if (state.baseRasterCanvas) {
                            state.baseRasterCanvas.getContext('2d').clearRect(0, 0, state.baseRasterCanvas.width, state.baseRasterCanvas.height);
                        }
                        state.maskShapes = traced;
                        state.editingShapeId = traced[0].id;
                        _recompositeFromShapes();
                    }
                }
            }
            if (!Array.isArray(state.maskShapes) || state.maskShapes.length === 0) {
                if (typeof window.showToast === 'function') {
                    window.showToast('Önce nesne yakalayın veya çokgen/fırça ile bir alan seçin.', 'warning');
                }
                return;
            }
            if (!state.editingShapeId || !state.maskShapes.some(s => s.id === state.editingShapeId)) {
                state.editingShapeId = state.maskShapes[state.maskShapes.length - 1].id;
            }
        }
        if (tool === 'edge_push' && !state.hasMask && !state.invert) {
            if (typeof window.showToast === 'function') {
                window.showToast('Kenar itmek için önce nesne yakalayın veya bir alan seçin.', 'warning');
            }
            return;
        }

        const prevTool = state.activeTool;
        if (tool === 'brush') {
            state.smartMode = 'add';
        } else if (tool === 'eraser') {
            state.smartMode = 'sub';
        } else if (
            (prevTool === 'eraser' || (!state.hasMask && !state.invert)) &&
            (tool === 'smart_object' || tool === 'smart_brush' || tool === 'freehand' || tool === 'polygon' || tool === 'lasso')
        ) {
            state.smartMode = 'add';
        }
        if (tool && tool !== 'edit_vertices') {
            state._lastEditTool = tool;
        }

        state.polygonPoints = [];
        state.lassoPoints = [];
        state.smartStrokePoints = [];
        state.boxStart = null;
        state.boxCurrent = null;
        state.isDrawingBox = false;
        state.isSmartBrushing = false;
        state.isPushingEdge = false;
        state.isDraggingVertex = false;
        state.draggingDraftPolyIdx = -1;
        state.draftPolyMoved = false;
        state.dragStartPos = null;
        state.selectedVertexIdx = -1;
        state.activeTool = tool || null;
        if (state.activeTool && !state._userHidPreview) {
            state.showPreview = true;
        }
        if ((state.activeTool === 'smart_brush' || state.activeTool === 'smart_object') && window.ForegroundAiSegmenter) {
            if (!state._aiHooked && typeof window.ForegroundAiSegmenter.onStatusChange === 'function') {
                state._aiHooked = true;
                window.ForegroundAiSegmenter.onStatusChange((_, msg) => {
                    state._aiStatusMsg = msg || '';
                    syncUI();
                });
            }
            if (typeof window.ForegroundAiSegmenter.warmup === 'function') {
                window.ForegroundAiSegmenter.warmup();
            }
        }
        rebuildCutout();
        _renderOverlaySvg();
        syncUI();
    }

    function finishSelection() {
        if (state.activeTool === 'polygon' && state.polygonPoints.length >= 2) {
            _completePolygon();
        }
        state.activeTool = null;
        state.polygonPoints = [];
        state.lassoPoints = [];
        state.smartStrokePoints = [];
        state.boxStart = null;
        state.boxCurrent = null;
        state.isDrawingBox = false;
        state.isSmartBrushing = false;
        state.isPushingEdge = false;
        state.isDraggingVertex = false;
        state.draggingDraftPolyIdx = -1;
        state.draftPolyMoved = false;
        state.dragStartPos = null;
        state.selectedVertexIdx = -1;
        state.lastHoverPos = null;
        state.showPreview = false;
        rebuildCutout();
        _renderOverlaySvg();
        syncUI();
    }

    async function runSmartSubject() {
        _ensureDomLayers();
        _ensureMaskCanvases();
        _hookPhotoUpdates();

        const sourceImg = window._globalNativeImg ||
            (document.getElementById('photo-layer') && document.getElementById('photo-layer')._nativeImg) ||
            (window.WebGLPhotoEngine && window.WebGLPhotoEngine.currentImage);

        if (!sourceImg || (!sourceImg.naturalWidth && !sourceImg.width)) {
            if (typeof window.showToast === 'function') {
                window.showToast('Akıllı seçim için önce bir fotoğraf yükleyin.', 'warning');
            }
            return;
        }

        if (window.ForegroundAiSegmenter && typeof window.ForegroundAiSegmenter.segmentFullAI === 'function') {
            state.isAiBusy = true;
            syncUI();
            try {
                const rawW = state.rawMaskCanvas ? state.rawMaskCanvas.width : 960;
                const rawH = state.rawMaskCanvas ? state.rawMaskCanvas.height : 540;
                const aiRes = await window.ForegroundAiSegmenter.segmentFullAI(sourceImg, rawW, rawH, state.smartSensitivity);
                if (aiRes && aiRes.mask && aiRes.width && aiRes.height) {
                    _pushUndoSnapshot();
                    const isErase = state.smartMode === 'sub';
                    _commitBinaryBufferToRawMask(aiRes.mask, aiRes.width, aiRes.height, isErase);
                    if (!state._userHidPreview) state.showPreview = true;
                    rebuildCutout();
                    _refreshEnginesAfterMaskChange();
                    _renderOverlaySvg();
                    if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                    return;
                }
            } catch (_) {
                // Yedek dedektöre düş
            } finally {
                state.isAiBusy = false;
                syncUI();
            }
        }

        let detected = null;
        if (window.PhotoMasksManager && typeof window.PhotoMasksManager.detectSubjectMask === 'function') {
            try {
                detected = window.PhotoMasksManager.detectSubjectMask(sourceImg);
            } catch (e) {}
        }
        if (!detected) {
            if (typeof window.showToast === 'function') {
                window.showToast('Nesne algılanamadı, lütfen fırça veya çokgen ile seçin.', 'warning');
            }
            return;
        }

        _pushUndoSnapshot();
        _bakeShapesToBase();
        const rCtx = state.rawMaskCanvas.getContext('2d');
        rCtx.clearRect(0, 0, state.rawMaskCanvas.width, state.rawMaskCanvas.height);
        _drawImageCover(rCtx, detected, state.rawMaskCanvas.width, state.rawMaskCanvas.height);

        state.hasMask = _detectHasPixels(state.rawMaskCanvas);
        state.activeTool = null;
        state.showPreview = false;
        rebuildCutout();
        _refreshEnginesAfterMaskChange();
        _renderOverlaySvg();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    }

    function toggleInvert() {
        _ensureDomLayers();
        _ensureMaskCanvases();
        const raw = state.rawMaskCanvas;
        const w = raw.width;
        const h = raw.height;
        const rCtx = raw.getContext('2d');

        _pushUndoSnapshot();
        _bakeShapesToBase();

        // Eski kayıtlardan sanal invert bayrağı varsa doğrudan piksel düzeyine dönüştür
        const hadLegacyInvert = !!state.invert;
        state.invert = false;

        if (!hadLegacyInvert) {
            const img = rCtx.getImageData(0, 0, w, h);
            const d = img.data;
            for (let i = 0; i < d.length; i += 4) {
                d[i] = 255;
                d[i + 1] = 255;
                d[i + 2] = 255;
                d[i + 3] = 255 - d[i + 3];
            }
            rCtx.putImageData(img, 0, 0);
        }

        state.hasMask = _detectHasPixels(raw);
        if (state.hasMask && !state._userHidPreview) {
            state.showPreview = true;
        }
        rebuildCutout();
        _refreshEnginesAfterMaskChange();
        syncUI();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    }

    function togglePreview() {
        state.showPreview = !state.showPreview;
        state._userHidPreview = !state.showPreview;
        rebuildCutout();
        syncUI();
    }

    function cyclePreviewStyle() {
        const order = ['red', 'blue', 'bw'];
        const idx = order.indexOf(state.previewStyle);
        state.previewStyle = order[(idx + 1) % order.length];
        state.showPreview = true;
        state._userHidPreview = false;
        rebuildCutout();
        syncUI();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    }

    function fillMaskHoles() {
        if (!state.hasMask || !state.rawMaskCanvas) {
            if (typeof window.showToast === 'function') {
                window.showToast('Önce nesne yakala veya fırça ile bir alan seçin.', 'warning');
            }
            return;
        }
        _ensureMaskCanvases();
        const raw = state.rawMaskCanvas;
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
        if (totalFg === 0) return;

        // 1) Dış sınırlardan erişilebilen gerçek arka plan piksellerini işaretle
        const outside = new Uint8Array(n);
        const q = new Int32Array(n);
        let head = 0, tail = 0;
        const tryPush = (idx) => {
            if (!fg[idx] && !outside[idx]) {
                outside[idx] = 1;
                q[tail++] = idx;
            }
        };
        for (let x = 0; x < w; x++) {
            tryPush(x);
            tryPush((h - 1) * w + x);
        }
        for (let y = 1; y < h - 1; y++) {
            tryPush(y * w);
            tryPush(y * w + w - 1);
        }
        while (head < tail) {
            const cur = q[head++];
            const cx = cur % w;
            const cy = (cur / w) | 0;
            if (cx > 0) tryPush(cur - 1);
            if (cx < w - 1) tryPush(cur + 1);
            if (cy > 0) tryPush(cur - w);
            if (cy < h - 1) tryPush(cur + w);
        }

        // 2) Kapalı iç delikleri (büyük kemer/pencere hariç) doldur
        const visHole = new Uint8Array(n);
        const maxHoleArea = Math.max(2500, Math.round(totalFg * 0.22));
        let filledCount = 0;
        for (let i = 0; i < n; i++) {
            if (fg[i] || outside[i] || visHole[i]) continue;
            let h0 = 0, t0 = 0;
            visHole[i] = 1;
            q[t0++] = i;
            while (h0 < t0) {
                const c = q[h0++];
                const cx = c % w;
                const cy = (c / w) | 0;
                if (cx > 0 && !fg[c - 1] && !outside[c - 1] && !visHole[c - 1]) { visHole[c - 1] = 1; q[t0++] = c - 1; }
                if (cx < w - 1 && !fg[c + 1] && !outside[c + 1] && !visHole[c + 1]) { visHole[c + 1] = 1; q[t0++] = c + 1; }
                if (cy > 0 && !fg[c - w] && !outside[c - w] && !visHole[c - w]) { visHole[c - w] = 1; q[t0++] = c - w; }
                if (cy < h - 1 && !fg[c + w] && !outside[c + w] && !visHole[c + w]) { visHole[c + w] = 1; q[t0++] = c + w; }
            }
            if (t0 <= maxHoleArea) {
                for (let k = 0; k < t0; k++) {
                    const p = q[k] * 4;
                    d[p] = 255;
                    d[p + 1] = 255;
                    d[p + 2] = 255;
                    d[p + 3] = 255;
                    filledCount++;
                }
            }
        }

        if (filledCount > 0) {
            _pushUndoSnapshot();
            _bakeShapesToBase();
            rCtx.putImageData(img, 0, 0);
            rebuildCutout();
            _refreshEnginesAfterMaskChange();
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        }
    }

    function clearMask() {
        finishSelection();
        if (state.rawMaskCanvas) {
            state.rawMaskCanvas.getContext('2d').clearRect(0, 0, state.rawMaskCanvas.width, state.rawMaskCanvas.height);
        }
        if (state.baseRasterCanvas) {
            state.baseRasterCanvas.getContext('2d').clearRect(0, 0, state.baseRasterCanvas.width, state.baseRasterCanvas.height);
        }
        if (state.processedMaskCanvas) {
            state.processedMaskCanvas.getContext('2d').clearRect(0, 0, state.processedMaskCanvas.width, state.processedMaskCanvas.height);
        }
        state.maskShapes = [];
        state.editingShapeId = null;
        state.selectedVertexIdx = -1;
        state.hasMask = false;
        state.invert = false;
        state.smartMode = 'add';
        state._userHidPreview = false;
        state.undoStack = [];
        state.redoStack = [];
        rebuildCutout();
        _refreshEnginesAfterMaskChange();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    }

    function setParam(key, rawVal) {
        const val = parseFloat(rawVal);
        if (isNaN(val)) return;
        if (key === 'brushSize') {
            state.brushSize = Math.max(10, Math.min(150, val));
            _renderOverlaySvg();
        } else if (key === 'brushHardness') {
            state.brushHardness = Math.max(0, Math.min(100, val));
        } else if (key === 'sensitivity') {
            state.smartSensitivity = Math.max(5, Math.min(80, val));
        } else if (key === 'feather') {
            state.feather = Math.max(0, Math.min(25, val));
            rebuildCutout();
        } else if (key === 'choke') {
            state.choke = Math.max(-15, Math.min(15, val));
            rebuildCutout();
        } else if (key === 'opacity') {
            state.opacity = Math.max(0, Math.min(100, val));
            rebuildCutout();
        }
        syncUI();
    }

    // =========================================================================
    // EVRENSEL ÖGE KONUMU YÖNETİMİ (2D, Neon, Rozet, İkon, Callout, Logo, 3D)
    // =========================================================================
    function _getActiveTargets() {
        const domTargets = [];
        const addDom = (el) => {
            if (!el || !el.isConnected || !el.classList) return;
            if (el.id === 'photo-layer' || el.id === 'foreground-cutout-canvas' || el.id === 'three-d-layer' || el.id === 'saber-layer') return;
            if (!domTargets.includes(el)) domTargets.push(el);
        };

        if (Array.isArray(window.selectedElements)) {
            window.selectedElements.forEach(addDom);
        }
        if (window.selectedEl) addDom(window.selectedEl);
        if (window.TemplateBuilder && window.TemplateBuilder.selectedFrame) {
            addDom(window.TemplateBuilder.selectedFrame);
        }
        document.querySelectorAll('#canvas-container .el-selected, #canvas-container .selected').forEach(addDom);

        const threeDTargets = [];
        const eng = window.ThreeDEngine;
        if (eng && typeof eng.isActive === 'function' && eng.isActive()) {
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
                const grp = window.ThreeDGrouping.getSelected3DElements() || [];
                grp.forEach(t => { if (t && !threeDTargets.includes(t)) threeDTargets.push(t); });
            }
            const isEngSel = typeof eng.isSelected === 'function' ? eng.isSelected() : false;
            if (threeDTargets.length === 0 && isEngSel && typeof eng.getActiveElement === 'function') {
                const act = eng.getActiveElement();
                if (act) threeDTargets.push(act);
            }
        }

        return { domTargets, threeDTargets };
    }

    function _assignBackBandZ(el) {
        const currentBackEls = Array.from(document.querySelectorAll('#canvas-container [data-behind-mask="true"]'));
        let nextBack = 12;
        if (currentBackEls.length > 0) {
            const zs = currentBackEls
                .filter(item => item !== el)
                .map(item => parseInt(item.style.zIndex || '12', 10) || 12);
            if (zs.length > 0) {
                nextBack = Math.min(BACK_Z_MAX, Math.max(BACK_Z_MIN, Math.max(...zs) + 1));
            }
        }
        return nextBack;
    }

    function setSelectionDepth(mode) {
        const goBehind = mode === 'behind';
        const { domTargets, threeDTargets } = _getActiveTargets();

        if (domTargets.length === 0 && threeDTargets.length === 0) {
            if (typeof window.showToast === 'function') {
                window.showToast('Lütfen önce arkaya veya öne alınacak bir yazı, rozet, ikon ya da 3D öge seçin.', 'warning');
            }
            return;
        }

        _ensureDomLayers();
        _hookPhotoUpdates();

        domTargets.forEach((el) => {
            if (goBehind) {
                if (el.dataset.behindMask !== 'true') {
                    const curZ = el.dataset.layerZIndex || el.style.zIndex || window.getComputedStyle(el).zIndex || '35';
                    const parsedCur = parseInt(curZ, 10);
                    el.dataset.frontZIndex = (!isNaN(parsedCur) && parsedCur >= 20) ? String(parsedCur) : (el.id === 'elLogo' ? '9999' : '35');
                }
                const backZ = _assignBackBandZ(el);
                el.dataset.behindMask = 'true';
                el.dataset.layerZIndex = String(backZ);
                el.style.setProperty('z-index', String(backZ), 'important');
            } else {
                const restoreZ = el.dataset.frontZIndex || (el.id === 'elLogo' ? '9999' : '35');
                delete el.dataset.behindMask;
                delete el.dataset.frontZIndex;
                el.dataset.layerZIndex = String(restoreZ);
                el.style.setProperty('z-index', String(restoreZ), 'important');
            }
        });

        threeDTargets.forEach((thEl) => {
            thEl.behindMask = goBehind;
        });

        _refreshEnginesAfterMaskChange();
        if (state.activeTool && (state.hasMask || state.invert)) {
            finishSelection();
        }
        if (typeof window.recordHistory === 'function') {
            window.recordHistory(goBehind ? 'Öge Maske Arkasına Alındı' : 'Öge Maske Önüne Getirildi');
        }
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    }

    function syncUI() {
        const setActive = (id, cond) => {
            const btn = document.getElementById(id);
            if (btn) btn.classList.toggle('active', !!cond);
        };

        setActive('btnFgModeAdd', state.smartMode === 'add');
        setActive('btnFgModeSub', state.smartMode === 'sub');
        setActive('btnFgSmartObject', state.activeTool === 'smart_object');
        setActive('btnFgSmartBrush', state.activeTool === 'smart_brush');
        setActive('btnFgBrush', state.activeTool === 'brush');
        setActive('btnFgEraser', state.activeTool === 'eraser');
        setActive('btnFgFreehand', state.activeTool === 'freehand');
        setActive('btnFgEdgePush', state.activeTool === 'edge_push');
        setActive('btnFgPolygon', state.activeTool === 'polygon');
        setActive('btnFgLasso', state.activeTool === 'lasso');
        setActive('btnFgEditVertices', state.activeTool === 'edit_vertices');
        setActive('btnFgInvert', state.invert);
        setActive('btnFgPreviewToggle', !!state.showPreview);

        const prevBtn = document.getElementById('btnFgPreviewToggle');
        if (prevBtn) {
            const pIcon = state.showPreview ? 'fa-eye' : 'fa-eye-slash';
            const pLabel = state.previewStyle === 'blue' ? 'Mavi Seçim' : (state.previewStyle === 'bw' ? 'Maske Seçim' : 'Kırmızı Seçim');
            prevBtn.innerHTML = `<i class="fa-solid ${pIcon}"></i> ${pLabel}`;
        }

        const styleBtn = document.getElementById('btnFgPreviewStyle');
        if (styleBtn) {
            const labelMap = { red: 'Kırmızı Ton', blue: 'Mavi Ton', bw: 'Siyah Beyaz' };
            const text = labelMap[state.previewStyle] || 'Kırmızı Ton';
            styleBtn.innerHTML = `<i class="fa-solid fa-palette"></i> ${text}`;
        }

        const doneBtn = document.getElementById('btnFgDone');
        if (doneBtn) doneBtn.style.display = state.activeTool ? 'inline-flex' : 'none';

        const undoBtn = document.getElementById('btnFgUndo');
        if (undoBtn) undoBtn.disabled = state.undoStack.length === 0;
        const redoBtn = document.getElementById('btnFgRedo');
        if (redoBtn) redoBtn.disabled = state.redoStack.length === 0;

        const bindVal = (slId, lblId, val, unit) => {
            const sl = document.getElementById(slId);
            const lbl = document.getElementById(lblId);
            if (sl) sl.value = val;
            if (lbl) lbl.textContent = (val > 0 && unit === 'px+' ? '+' : '') + val + (unit === 'px+' ? 'px' : unit);
        };

        bindVal('fgMaskBrushSize', 'fgMaskBrushSizeVal', Math.round(state.brushSize), 'px');
        bindVal('fgMaskBrushHardness', 'fgMaskBrushHardnessVal', Math.round(state.brushHardness), '%');
        bindVal('fgMaskSensitivity', 'fgMaskSensitivityVal', Math.round(state.smartSensitivity), '');
        bindVal('fgMaskFeather', 'fgMaskFeatherVal', Math.round(state.feather), 'px');
        bindVal('fgMaskChoke', 'fgMaskChokeVal', Math.round(state.choke), 'px+');
        bindVal('fgMaskOpacity', 'fgMaskOpacityVal', Math.round(state.opacity), '%');

        const { domTargets, threeDTargets } = _getActiveTargets();
        const total = domTargets.length + threeDTargets.length;
        const behindCount = domTargets.filter(el => el.dataset.behindMask === 'true').length +
            threeDTargets.filter(el => el.behindMask === true).length;

        setActive('btnFgSendBehind', total > 0 && behindCount === total);
        setActive('btnFgBringFront', total > 0 && behindCount === 0);

        const statusEl = document.getElementById('fgMaskSelectionStatus');
        if (statusEl) {
            if (state.isAiBusy) {
                statusEl.textContent = 'Yapay Zeka nesneyi ayrıştırıyor...';
            } else if (state.activeTool === 'smart_object') {
                statusEl.textContent = state.smartMode === 'sub'
                    ? 'Akıllı Çıkar · Silinecek alana tıklayın veya kutu çizin'
                    : (state._aiStatusMsg || 'Akıllı Seçim Hazır · Nesneye tıklayın veya kutu çizin');
            } else if (state.activeTool === 'smart_brush') {
                statusEl.textContent = state.smartMode === 'sub'
                    ? 'Akıllı Çıkar Fırçası · Silinecek sınırda sürükleyin'
                    : (state._aiStatusMsg || 'Akıllı Fırça Hazır · Nesne kenarlarında sürükleyin');
            } else if (state.activeTool === 'freehand') {
                statusEl.textContent = 'Serbest Çizim Hazır · Kapatmadan dilediğiniz gibi çizin';
            } else if (state.activeTool === 'polygon') {
                statusEl.textContent = 'Çokgen · Tıklayarak çizin, köşeleri tutarak kaydırın';
            } else if (state.activeTool === 'edit_vertices') {
                statusEl.textContent = 'Köşe Düzenle · Sürükle, (+) nokta ekle, Alt+Tık sil';
            } else if (state.activeTool === 'edge_push') {
                statusEl.textContent = 'Kenar İtme · Maske sınırını tutup içeri veya dışarı itin';
            } else if (total === 0) {
                const totalBehindDom = document.querySelectorAll('[data-behind-mask="true"]').length;
                const totalBehind3D = (window.ThreeDEngine && typeof window.ThreeDEngine.getElements === 'function')
                    ? (window.ThreeDEngine.getElements() || []).filter(el3d => el3d && el3d.behindMask === true).length
                    : 0;
                const allBehind = totalBehindDom + totalBehind3D;
                statusEl.textContent = allBehind > 0 ? `Seçili öge yok · ${allBehind} öge maske arkasında` : 'Seçili öge yok';
            } else if (total === 1) {
                const label = domTargets[0]
                    ? (domTargets[0].dataset.label || domTargets[0].innerText?.trim()?.slice(0, 22) || '2D Öge')
                    : (threeDTargets[0].name || threeDTargets[0].text?.slice(0, 22) || '3D Öge');
                statusEl.textContent = `${label} · ${behindCount === 1 ? 'Maske Arkası' : 'Maske Önü'}`;
            } else {
                statusEl.textContent = `${total} öge seçili · ${behindCount} arka / ${total - behindCount} ön`;
            }
        }
    }

    // =========================================================================
    // DIŞA AKTARMA (4K EXPORT) DESTEĞİ
    // =========================================================================
    function drawCutoutToContext(targetCtx, targetW, targetH, bgSnapshotCanvas) {
        if (!targetCtx || !isActive() || state.opacity <= 0) return false;
        _buildProcessedMask();
        if (!state.processedMaskCanvas) return false;

        const srcPhoto = bgSnapshotCanvas || _getLivePhotoSourceCanvas();
        if (!srcPhoto) return false;

        const off = document.createElement('canvas');
        off.width = targetW;
        off.height = targetH;
        const oCtx = off.getContext('2d');

        _drawImageCover(oCtx, srcPhoto, targetW, targetH);
        oCtx.globalCompositeOperation = 'destination-in';
        oCtx.imageSmoothingEnabled = true;
        oCtx.imageSmoothingQuality = 'high';
        _drawMaskMappedToTarget(oCtx, state.processedMaskCanvas, targetW, targetH);

        targetCtx.save();
        targetCtx.globalAlpha = Math.max(0, Math.min(1, state.opacity / 100));
        targetCtx.drawImage(off, 0, 0, targetW, targetH);
        targetCtx.restore();
        return true;
    }

    function getDataToSave() {
        if (!isActive() && !state.hasMask && (!state.maskShapes || state.maskShapes.length === 0)) return null;
        const hasShapes = Array.isArray(state.maskShapes) && state.maskShapes.length > 0;
        return {
            hasMask: !!state.hasMask,
            invert: !!state.invert,
            brushSize: state.brushSize,
            brushHardness: state.brushHardness,
            previewStyle: state.previewStyle,
            smartSensitivity: state.smartSensitivity,
            feather: state.feather,
            choke: state.choke,
            opacity: state.opacity,
            maskShapes: hasShapes && window.ForegroundMaskEditor ? window.ForegroundMaskEditor.cloneShapes(state.maskShapes) : null,
            baseMaskDataUrl: (hasShapes && state.baseRasterCanvas) ? state.baseRasterCanvas.toDataURL('image/png') : null,
            maskDataUrl: (state.rawMaskCanvas && state.hasMask) ? state.rawMaskCanvas.toDataURL('image/png') : null
        };
    }

    function restoreData(data) {
        if (!data) {
            clearMask();
            return;
        }
        _ensureDomLayers();
        _ensureMaskCanvases();
        _hookPhotoUpdates();
        state.invert = !!data.invert;
        if (data.brushSize !== undefined) state.brushSize = data.brushSize;
        if (data.brushHardness !== undefined) state.brushHardness = data.brushHardness;
        if (data.previewStyle !== undefined) state.previewStyle = data.previewStyle;
        if (data.smartSensitivity !== undefined) state.smartSensitivity = data.smartSensitivity;
        if (data.feather !== undefined) state.feather = data.feather;
        if (data.choke !== undefined) state.choke = data.choke;
        if (data.opacity !== undefined) state.opacity = data.opacity;

        state.maskShapes = (Array.isArray(data.maskShapes) && window.ForegroundMaskEditor)
            ? window.ForegroundMaskEditor.cloneShapes(data.maskShapes)
            : [];
        state.editingShapeId = state.maskShapes.length > 0 ? state.maskShapes[state.maskShapes.length - 1].id : null;
        state.selectedVertexIdx = -1;

        if (state.baseRasterCanvas) {
            state.baseRasterCanvas.getContext('2d').clearRect(0, 0, state.baseRasterCanvas.width, state.baseRasterCanvas.height);
        }
        if (data.baseMaskDataUrl && state.maskShapes.length > 0) {
            const bImg = new Image();
            bImg.onload = () => {
                _ensureMaskCanvases();
                const bCtx = state.baseRasterCanvas.getContext('2d');
                bCtx.clearRect(0, 0, state.baseRasterCanvas.width, state.baseRasterCanvas.height);
                bCtx.drawImage(bImg, 0, 0, state.baseRasterCanvas.width, state.baseRasterCanvas.height);
                _recompositeFromShapes();
                rebuildCutout();
                _refreshEnginesAfterMaskChange();
            };
            bImg.src = data.baseMaskDataUrl;
        }

        if (data.maskDataUrl) {
            const img = new Image();
            img.onload = () => {
                _ensureMaskCanvases();
                const ctx = state.rawMaskCanvas.getContext('2d');
                ctx.clearRect(0, 0, state.rawMaskCanvas.width, state.rawMaskCanvas.height);
                ctx.drawImage(img, 0, 0, state.rawMaskCanvas.width, state.rawMaskCanvas.height);
                if (state.maskShapes.length === 0 && state.baseRasterCanvas) {
                    const bCtx = state.baseRasterCanvas.getContext('2d');
                    bCtx.clearRect(0, 0, state.baseRasterCanvas.width, state.baseRasterCanvas.height);
                    bCtx.drawImage(state.rawMaskCanvas, 0, 0);
                }
                state.hasMask = true;
                rebuildCutout();
                _refreshEnginesAfterMaskChange();
            };
            img.src = data.maskDataUrl;
        } else {
            state.hasMask = false;
            rebuildCutout();
            _refreshEnginesAfterMaskChange();
        }
    }

    // Tuval seçimi veya klavye olaylarıyla otomatik senkronizasyon
    window.addEventListener('DOMContentLoaded', () => {
        _ensureDomLayers();
        _hookPhotoUpdates();
        syncUI();

        // Yeni yazı/rozet/ikon eklenirse aktif boyama modunu otomatik bitir ki yeni öge hemen taşınabilsin
        const uiLayer = document.getElementById('ui-layer');
        if (uiLayer && typeof MutationObserver === 'function') {
            const addObs = new MutationObserver((mutations) => {
                if (!state.activeTool) return;
                const addedEl = mutations.some(m => Array.from(m.addedNodes || []).some(n => n.nodeType === 1));
                if (addedEl) {
                    finishSelection();
                }
            });
            addObs.observe(uiLayer, { childList: true });
        }

        document.addEventListener('mouseup', () => {
            requestAnimationFrame(syncUI);
        });
        document.addEventListener('keydown', (e) => {
            const detailsEl = document.getElementById('detailsForegroundMask');
            const isPanelOpen = Boolean(detailsEl && detailsEl.open);
            if (!state.activeTool && !isPanelOpen) return;
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;

            if (state.activeTool && e.key === 'Escape') {
                e.preventDefault();
                state.polygonPoints = [];
                finishSelection();
            } else if (e.key === 'Enter' && state.activeTool === 'polygon') {
                e.preventDefault();
                _completePolygon();
            } else if (e.key === 'Enter' && state.activeTool === 'edit_vertices') {
                e.preventDefault();
                finishSelection();
            } else if ((e.key === 'Backspace' || e.key === 'Delete') && state.activeTool === 'edit_vertices' && state.editingShapeId && state.selectedVertexIdx >= 0) {
                const shape = state.maskShapes.find(s => s && s.id === state.editingShapeId);
                if (shape && shape.points.length > 3) {
                    e.preventDefault();
                    _pushUndoSnapshot();
                    shape.points.splice(state.selectedVertexIdx, 1);
                    state.selectedVertexIdx = -1;
                    _recompositeFromShapes();
                    rebuildCutout();
                    _refreshEnginesAfterMaskChange();
                    _renderOverlaySvg();
                    if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                }
            } else if ((e.key === 'Backspace' || e.key === 'Delete') && state.activeTool === 'polygon' && state.polygonPoints.length > 0) {
                e.preventDefault();
                state.polygonPoints.pop();
                _renderOverlaySvg();
            } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
                if (handleRedoRequest()) {
                    e.preventDefault();
                    e.stopPropagation();
                }
            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
                if (handleUndoRequest()) {
                    e.preventDefault();
                    e.stopPropagation();
                }
            } else if (state.activeTool && e.key.toLowerCase() === 'q' && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.preventDefault();
                togglePreview();
            } else if (state.activeTool && e.key === '[') {
                setParam('brushSize', state.brushSize - 5);
            } else if (state.activeTool && e.key === ']') {
                setParam('brushSize', state.brushSize + 5);
            }
        });

        const _cancelStuckDrag = () => {
            if (!state.isDrawingLasso && !state.isDrawingBox && !state.isPainting && !state.isSmartBrushing && !state.isPushingEdge && !state.isDraggingVertex && state.draggingDraftPolyIdx < 0) return;
            window.removeEventListener('mousemove', _onPointerMove);
            window.removeEventListener('mouseup', _onPointerUp);
            window.removeEventListener('touchmove', _onPointerMove);
            window.removeEventListener('touchend', _onPointerUp);
            state.isDrawingLasso = false;
            state.lassoPoints = [];
            state.isDrawingBox = false;
            state.boxStart = null;
            state.boxCurrent = null;
            state.isPainting = false;
            state.isSmartBrushing = false;
            state.isPushingEdge = false;
            state.isDraggingVertex = false;
            state.draggingDraftPolyIdx = -1;
            state.lastBrushPt = null;
            _renderOverlaySvg();
        };
        window.addEventListener('blur', _cancelStuckDrag);
        window.addEventListener('pointercancel', _cancelStuckDrag);
    });

    function getMaskForContainer(targetW, targetH) {
        if (!isActive()) return null;
        _buildProcessedMask();
        const src = state.processedMaskCanvas || state.rawMaskCanvas;
        if (!src || !src.width || !src.height) return null;
        const w = Math.max(16, Math.round(targetW || 1920));
        const h = Math.max(16, Math.round(targetH || 1080));
        const out = document.createElement('canvas');
        out.width = w;
        out.height = h;
        const oCtx = out.getContext('2d');
        _drawMaskMappedToTarget(oCtx, src, w, h);

        // Kırmızı kanalı dolu RGBA masksına çevir (PhotoMasksManager fast-path ile tam uyumlu)
        const img = oCtx.getImageData(0, 0, w, h);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] > 0) {
                d[i] = 255;
                d[i + 1] = 0;
                d[i + 2] = 0;
            }
        }
        oCtx.putImageData(img, 0, 0);
        return out;
    }

    function _smoothstep(edge0, edge1, x) {
        const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
        return t * t * (3 - 2 * t);
    }

    function _getTransferablePhotoMasks() {
        const mgr = window.PhotoMasksManager;
        if (!mgr || !Array.isArray(mgr.masks)) return [];
        return mgr.masks.filter((m) => {
            if (!m) return false;
            if (m.type === 'radial' || m.type === 'linear') {
                return !!m.active;
            }
            if (m.type === 'brush' || (m.type && m.type.startsWith('ai_'))) {
                const cvs = m.aiMaskCanvas || m.rawMaskCanvas;
                return !!(cvs && cvs.width > 0 && cvs.height > 0 && _detectHasPixels(cvs));
            }
            return false;
        });
    }

    function _getPhotoMaskTypeLabel(mask) {
        if (!mask) return '';
        if (mask.type === 'radial') return 'Radyal';
        if (mask.type === 'linear') return 'Doğrusal';
        if (mask.isSmartObject) return 'Akıllı Nesne';
        if (mask.type === 'ai_sky') return 'Gökyüzü';
        if (mask.type === 'ai_ground') return 'Zemin';
        if (mask.type === 'ai_subject') return 'Ana Öge';
        if (mask.type === 'ai_person') return 'Kişi';
        return 'Fırça';
    }

    function _renderPhotoMaskToWhiteAlpha(mask, targetW, targetH) {
        const out = document.createElement('canvas');
        out.width = targetW;
        out.height = targetH;
        const ctx = out.getContext('2d');
        const s = (mask && mask.settings) ? mask.settings : {};

        if (mask.type === 'radial') {
            const img = ctx.createImageData(targetW, targetH);
            const d = img.data;
            const cx = s.cx !== undefined ? s.cx : 0.5;
            const cy = s.cy !== undefined ? s.cy : 0.5;
            const rx = Math.max(0.001, s.rx !== undefined ? s.rx : 0.25);
            const ry = Math.max(0.001, s.ry !== undefined ? s.ry : 0.20);
            const radAngle = (s.angle || 0) * (Math.PI / 180);
            const cA = Math.cos(radAngle);
            const sA = Math.sin(radAngle);
            const spread = Math.max(0, Math.min(1, s.spread !== undefined ? s.spread : (s.feather !== undefined ? s.feather : 0.5)));
            const invert = !!s.invert;
            const inner = Math.max(0, 1 - spread * 0.9);
            const outer = 1 + spread * 0.85;

            for (let y = 0; y < targetH; y++) {
                const v = (y + 0.5) / targetH;
                const dy = v - cy;
                for (let x = 0; x < targetW; x++) {
                    const u = (x + 0.5) / targetW;
                    const dx = u - cx;
                    const rxCoord = Math.abs(radAngle) > 0.001 ? (dx * cA + dy * sA) : dx;
                    const ryCoord = Math.abs(radAngle) > 0.001 ? (-dx * sA + dy * cA) : dy;
                    const dist = Math.hypot(rxCoord / rx, ryCoord / ry);
                    let w = 0;
                    if (spread < 0.008) {
                        w = dist <= 1 ? 1 : 0;
                    } else {
                        w = 1 - _smoothstep(inner, outer, dist);
                        w = _smoothstep(0, 1, w);
                    }
                    if (invert) w = 1 - w;
                    const a = Math.max(0, Math.min(255, Math.round(w * 255)));
                    if (a > 0) {
                        const p = (y * targetW + x) * 4;
                        d[p] = 255; d[p + 1] = 255; d[p + 2] = 255; d[p + 3] = a;
                    }
                }
            }
            ctx.putImageData(img, 0, 0);
            return out;
        }

        if (mask.type === 'linear') {
            const x1 = s.x1 !== undefined ? s.x1 : 0.5;
            const y1 = s.y1 !== undefined ? s.y1 : 0.12;
            const x2 = s.x2 !== undefined ? s.x2 : 0.5;
            const y2 = s.y2 !== undefined ? s.y2 : 0.5;
            const dx = x2 - x1;
            const dy = y2 - y1;
            const len = Math.hypot(dx, dy);
            if (len <= 0.001) return out;
            const nx = dx / len;
            const ny = dy / len;
            const spread = Math.max(0, Math.min(1, s.spread !== undefined ? s.spread : (s.feather !== undefined ? s.feather : 0.5)));
            const halfBand = 0.01 + spread * 0.49;
            const invert = !!s.invert;
            const img = ctx.createImageData(targetW, targetH);
            const d = img.data;

            for (let y = 0; y < targetH; y++) {
                const v = (y + 0.5) / targetH;
                for (let x = 0; x < targetW; x++) {
                    const u = (x + 0.5) / targetW;
                    const proj = ((u - x1) * nx + (v - y1) * ny) / len;
                    let w = 0;
                    if (spread < 0.008) {
                        w = proj <= 0.5 ? 1 : 0;
                    } else {
                        w = 1 - _smoothstep(0.5 - halfBand, 0.5 + halfBand, proj);
                        w = _smoothstep(0, 1, w);
                    }
                    if (invert) w = 1 - w;
                    const a = Math.max(0, Math.min(255, Math.round(w * 255)));
                    if (a > 0) {
                        const p = (y * targetW + x) * 4;
                        d[p] = 255; d[p + 1] = 255; d[p + 2] = 255; d[p + 3] = a;
                    }
                }
            }
            ctx.putImageData(img, 0, 0);
            return out;
        }

        const srcCvs = mask.aiMaskCanvas || mask.rawMaskCanvas;
        if (!srcCvs) return out;
        ctx.drawImage(srcCvs, 0, 0, targetW, targetH);
        const img = ctx.getImageData(0, 0, targetW, targetH);
        const d = img.data;
        const invert = !!s.invert;
        for (let i = 0; i < d.length; i += 4) {
            let a = d[i + 3];
            if (a === 0 && d[i] > 0) a = d[i];
            if (invert) a = 255 - a;
            if (a > 0) {
                d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = a;
            } else {
                d[i] = 0; d[i + 1] = 0; d[i + 2] = 0; d[i + 3] = 0;
            }
        }
        ctx.putImageData(img, 0, 0);
        return out;
    }

    function closeImportMaskPicker() {
        const picker = document.getElementById('fgMaskImportPicker');
        if (picker) {
            picker.style.display = 'none';
            picker.innerHTML = '';
        }
        const btn = document.getElementById('btnFgImportMask');
        if (btn) btn.classList.remove('active');
    }

    function importFromPhotoMasks(maskIds) {
        const transferable = _getTransferablePhotoMasks();
        const idSet = Array.isArray(maskIds) ? new Set(maskIds) : null;
        const chosen = idSet ? transferable.filter(m => idSet.has(m.id)) : transferable;

        if (chosen.length === 0) {
            if (typeof window.showToast === 'function') {
                window.showToast('Lütfen aktarılacak en az bir maske seçin.', 'warning');
            }
            return false;
        }

        if (window.PhotoMasksManager && typeof window.PhotoMasksManager.hideGuides === 'function') {
            try { window.PhotoMasksManager.hideGuides(); } catch (_) {}
        }

        _ensureDomLayers();
        _ensureMaskCanvases();
        _hookPhotoUpdates();

        const { w: logW, h: logH } = _getCanvasLogicalSize();
        const scale = Math.min(1, 1280 / Math.max(logW, logH));
        const cw = Math.max(160, Math.round(logW * scale));
        const ch = Math.max(160, Math.round(logH * scale));

        const merged = document.createElement('canvas');
        merged.width = cw;
        merged.height = ch;
        const mCtx = merged.getContext('2d');

        chosen.forEach((m) => {
            const layerCvs = _renderPhotoMaskToWhiteAlpha(m, cw, ch);
            mCtx.drawImage(layerCvs, 0, 0, cw, ch);
        });

        _pushUndoSnapshot();
        _bakeShapesToBase();

        const raw = state.rawMaskCanvas;
        const rawW = raw.width;
        const rawH = raw.height;
        const rCtx = raw.getContext('2d');
        const isErase = (state.smartMode === 'sub') && state.hasMask;
        const t = _getPhotoTransformInfo();

        rCtx.save();
        rCtx.globalCompositeOperation = isErase ? 'destination-out' : 'source-over';
        rCtx.imageSmoothingEnabled = true;
        rCtx.imageSmoothingQuality = 'high';
        if (!t.hasPhoto) {
            rCtx.drawImage(merged, 0, 0, rawW, rawH);
        } else {
            rCtx.scale(rawW / Math.max(1, t.drawW), rawH / Math.max(1, t.drawH));
            rCtx.translate(-t.baseX, -t.baseY);
            rCtx.translate(t.cx - t.panX, t.cy - t.panY);
            rCtx.scale(1 / t.scale, 1 / t.scale);
            rCtx.translate(-t.cx, -t.cy);
            rCtx.drawImage(merged, 0, 0, t.cW, t.cH);
        }
        rCtx.restore();

        state.hasMask = _detectHasPixels(raw);
        if (!isErase && state.hasMask && !state._userHidPreview) {
            state.showPreview = true;
        }
        closeImportMaskPicker();
        rebuildCutout();
        _renderOverlaySvg();
        _refreshEnginesAfterMaskChange();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();

        if (typeof window.showToast === 'function') {
            const msg = chosen.length === 1
                ? `"${chosen[0].name}" maskesi Ön Plan Maskesine aktarıldı.`
                : `${chosen.length} maske katmanı Ön Plan Maskesine aktarıldı.`;
            window.showToast(msg, 'success');
        }
        return true;
    }

    function toggleImportMaskPicker() {
        const picker = document.getElementById('fgMaskImportPicker');
        const btn = document.getElementById('btnFgImportMask');
        if (picker && picker.style.display !== 'none') {
            closeImportMaskPicker();
            return;
        }

        const masks = _getTransferablePhotoMasks();
        if (masks.length === 0) {
            if (typeof window.showToast === 'function') {
                window.showToast('Fotoğraf sekmesinde aktarılacak aktif veya boyalı maske bulunamadı.', 'warning');
            }
            return;
        }

        if (masks.length === 1) {
            importFromPhotoMasks([masks[0].id]);
            return;
        }

        if (!picker) {
            importFromPhotoMasks([masks[0].id]);
            return;
        }

        const selectedId = window.PhotoMasksManager ? window.PhotoMasksManager.selectedMaskId : null;
        const hasSelectedMatch = masks.some(m => m.id === selectedId);
        const listHtml = masks.map((m, idx) => {
            const checked = hasSelectedMatch ? (m.id === selectedId) : (idx === 0);
            const typeLbl = _getPhotoMaskTypeLabel(m);
            return `
                <label class="fg-mask-import-item">
                    <input type="checkbox" class="fg-import-mask-cb" value="${String(m.id).replace(/"/g, '&quot;')}" ${checked ? 'checked' : ''}>
                    <span class="fg-mask-import-item-name">${String(m.name || 'Maske').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>
                    <span class="fg-mask-import-item-type">${typeLbl}</span>
                </label>
            `;
        }).join('');

        picker.innerHTML = `
            <div class="fg-mask-import-title">Aktarılacak Maskeleri Seçin</div>
            <div class="fg-mask-import-list">${listHtml}</div>
            <div class="fg-mask-btn-row" style="margin-bottom:0;">
                <button type="button" id="btnFgImportConfirm" class="btn-action" title="İşaretli maskeleri aktarır"><i class="fa-solid fa-check"></i> Aktar</button>
                <button type="button" id="btnFgImportAll" class="btn-action" title="Listelenen tüm maskeleri birleştirip aktarır"><i class="fa-solid fa-layer-group"></i> Tümünü Aktar</button>
                <button type="button" id="btnFgImportCancel" class="btn-action" title="Seçim listesini kapatır"><i class="fa-solid fa-xmark"></i> İptal</button>
            </div>
        `;
        picker.style.display = 'block';
        if (btn) btn.classList.add('active');

        const confirmBtn = document.getElementById('btnFgImportConfirm');
        const allBtn = document.getElementById('btnFgImportAll');
        const cancelBtn = document.getElementById('btnFgImportCancel');
        if (confirmBtn) {
            confirmBtn.onclick = () => {
                const checkedIds = Array.from(picker.querySelectorAll('.fg-import-mask-cb:checked')).map(cb => cb.value);
                importFromPhotoMasks(checkedIds);
            };
        }
        if (allBtn) {
            allBtn.onclick = () => {
                importFromPhotoMasks(masks.map(m => m.id));
            };
        }
        if (cancelBtn) {
            cancelBtn.onclick = closeImportMaskPicker;
        }
    }

    /**
     * Seçili maskenin tuval (container) üzerindeki baskın nesne sınırlarını (0..1) döndürür.
     * "Seçili Alanı Sar" (Seçenek A) özelliği için merkez ve bel/gövde genişliği hesaplar.
     */
    function getMaskScreenBounds() {
        if (!isActive()) return null;
        _buildProcessedMask();
        const src = state.processedMaskCanvas || state.rawMaskCanvas;
        if (!src || !src.width || !src.height) return null;

        const { w: cw, h: ch } = _getCanvasLogicalSize();
        const scale = Math.min(1, 240 / Math.max(cw, ch));
        const sw = Math.max(32, Math.round(cw * scale));
        const sh = Math.max(32, Math.round(ch * scale));

        const scanCvs = document.createElement('canvas');
        scanCvs.width = sw;
        scanCvs.height = sh;
        const sCtx = scanCvs.getContext('2d', { willReadFrequently: true });
        _drawMaskMappedToTarget(sCtx, src, sw, sh);

        const data = sCtx.getImageData(0, 0, sw, sh).data;
        const total = sw * sh;
        const fg = new Uint8Array(total);
        let fgCount = 0;
        for (let i = 0; i < total; i++) {
            if (data[i * 4 + 3] > 40) {
                fg[i] = 1;
                fgCount++;
            }
        }
        if (fgCount === 0) return null;

        // Baskın (en büyük) bağlı bileşeni bul (küçük lekeler merkezi kaydırmasın)
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let bestPixels = null;
        let bestMinX = sw, bestMaxX = 0, bestMinY = sh, bestMaxY = 0;
        let bestCount = 0;

        for (let start = 0; start < total; start++) {
            if (!fg[start] || visited[start]) continue;
            let head = 0, tail = 0;
            queue[tail++] = start;
            visited[start] = 1;
            let minX = sw, maxX = 0, minY = sh, maxY = 0;
            while (head < tail) {
                const idx = queue[head++];
                const x = idx % sw;
                const y = (idx - x) / sw;
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
                if (x > 0) { const n = idx - 1; if (fg[n] && !visited[n]) { visited[n] = 1; queue[tail++] = n; } }
                if (x + 1 < sw) { const n = idx + 1; if (fg[n] && !visited[n]) { visited[n] = 1; queue[tail++] = n; } }
                if (y > 0) { const n = idx - sw; if (fg[n] && !visited[n]) { visited[n] = 1; queue[tail++] = n; } }
                if (y + 1 < sh) { const n = idx + sw; if (fg[n] && !visited[n]) { visited[n] = 1; queue[tail++] = n; } }
            }
            if (tail > bestCount) {
                bestCount = tail;
                bestMinX = minX;
                bestMaxX = maxX;
                bestMinY = minY;
                bestMaxY = maxY;
                bestPixels = queue.slice(0, tail);
            }
        }

        if (!bestPixels || bestCount === 0) return null;

        // Seçili nesnenin gövde/bel bandındaki genişlik ve yatay merkezini örnekle
        const boxH = Math.max(1, bestMaxY - bestMinY + 1);
        const bandTop = Math.floor(bestMinY + boxH * 0.28);
        const bandBot = Math.ceil(bestMinY + boxH * 0.65);
        let sumX = 0, sumY = 0;
        let bandMinX = sw, bandMaxX = 0, bandCount = 0;
        for (let i = 0; i < bestCount; i++) {
            const idx = bestPixels[i];
            const x = idx % sw;
            const y = (idx - x) / sw;
            sumX += x;
            sumY += y;
            if (y >= bandTop && y <= bandBot) {
                if (x < bandMinX) bandMinX = x;
                if (x > bandMaxX) bandMaxX = x;
                bandCount++;
            }
        }

        const cx = (sumX / bestCount) / sw;
        const cy = (sumY / bestCount) / sh;
        const normW = Math.max(0.04, (bestMaxX - bestMinX + 1) / sw);
        const normH = Math.max(0.04, boxH / sh);
        const beltWidthNorm = bandCount > 4
            ? Math.max(0.05, Math.min(normW, (bandMaxX - bandMinX + 1) / sw))
            : normW;

        return {
            normCx: Math.max(0.02, Math.min(0.98, cx)),
            normCy: Math.max(0.02, Math.min(0.98, cy)),
            normLeft: bestMinX / sw,
            normRight: (bestMaxX + 1) / sw,
            normTop: bestMinY / sh,
            normBottom: (bestMaxY + 1) / sh,
            normW: normW,
            normH: normH,
            beltWidthNorm: beltWidthNorm
        };
    }

    function _isMaskEditingContext() {
        const detailsEl = document.getElementById('detailsForegroundMask');
        return state.activeTool !== null || Boolean(detailsEl && detailsEl.open);
    }

    function handleUndoRequest() {
        if (state.activeTool === 'polygon' && state.polygonPoints.length > 0) {
            state.polygonPoints.pop();
            _renderOverlaySvg();
            syncUI();
            return true;
        }
        if (state.activeTool !== null) {
            if (state.undoStack.length > 0) {
                undoLastStroke();
                syncUI();
            }
            return true;
        }
        if (_isMaskEditingContext() && state.undoStack.length > 0) {
            const ok = undoLastStroke();
            if (ok) syncUI();
            return ok;
        }
        return false;
    }

    function handleRedoRequest() {
        if (state.activeTool !== null) {
            if (state.redoStack.length > 0) {
                redoLastStroke();
                syncUI();
            }
            return true;
        }
        if (_isMaskEditingContext() && state.redoStack.length > 0) {
            const ok = redoLastStroke();
            if (ok) syncUI();
            return ok;
        }
        return false;
    }

    window.ForegroundMask = {
        FOREGROUND_Z_INDEX,
        isActive,
        isToolActive: () => state.activeTool !== null,
        handleUndoRequest,
        handleRedoRequest,
        getMaskForContainer,
        getMaskScreenBounds,
        toggleImportMaskPicker,
        importFromPhotoMasks,
        closeImportMaskPicker,
        setTool,
        setSmartMode,
        finishSelection,
        runSmartSubject,
        refineTreeEdges,
        fillMaskHoles,
        toggleInvert,
        togglePreview,
        cyclePreviewStyle,
        clearMask,
        undoLastStroke,
        redoLastStroke,
        setParam,
        setSelectionDepth,
        rebuildCutout,
        scheduleSyncFromPhoto,
        syncUI,
        drawCutoutToContext,
        getDataToSave,
        restoreData
    };
})(window);
