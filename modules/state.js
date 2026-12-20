// ==================== UNIFIED APPLICATION STATE (AppState / AppStore) ====================
// Tekil Durum Yöneticisi: Global değişken kirliliğini önler, şablon/sekme geçişlerinde
// tuval durumunu temizler ve tüm modüllerin tek kaynaktan veri okumasını sağlar.

window.AppState = {
    // 1. Viewport & Canvas Ölçeği
    viewport: {
        get scaleFactor() { return window.scaleFactor || 1; },
        set scaleFactor(v) { window.scaleFactor = v; }
    },
    // 2. Fotoğraf ve Tuval Konumlandırma Durumu
    photo: {
        get isLocked() { return window.isPhotoLocked !== false; },
        set isLocked(v) { window.isPhotoLocked = v; },
        get zoom() { return parseInt(document.getElementById('photoZoomCtrl') ? document.getElementById('photoZoomCtrl').value : 100); },
        get x() { return parseFloat(document.getElementById('photoXCtrl') ? document.getElementById('photoXCtrl').value : 50); },
        get y() { return parseFloat(document.getElementById('photoYCtrl') ? document.getElementById('photoYCtrl').value : 50); }
    },
    // 3. Çizim Durumu
    draw: {
        get mode() { return typeof drawMode !== 'undefined' ? drawMode : 'off'; },
        set mode(v) { if (typeof setDrawMode === 'function') setDrawMode(v); else window.drawMode = v; },
        get editingIndex() { return typeof editingDrawIndex !== 'undefined' ? editingDrawIndex : -1; }
    },
    // 4. Seçili Nesneler
    selection: {
        get selectedEl() { return typeof selectedEl !== 'undefined' ? selectedEl : window.selectedEl; },
        get selectedElements() { return window.selectedElements || []; }
    },
    // 5. Şablon ve Mod Durumu
    template: {
        get currentMode() { return typeof currentMode !== 'undefined' ? currentMode : 'klasik'; },
        get activeLayout() { return (typeof activeLayout !== 'undefined' && activeLayout) ? activeLayout : ''; },
        get isCanvaMode() { return typeof isCanvaMode !== 'undefined' ? isCanvaMode : false; }
    },
    // 6. Şablon veya Mod Geçişlerinde Güvenli Sıfırlama (State Cleanup)
    resetOnTemplateChange: function(newLayoutKey) {
        if (typeof deselectAll === 'function') deselectAll();
        if (typeof saveDrawEdit === 'function' && typeof editingDrawIndex !== 'undefined' && editingDrawIndex >= 0) {
            saveDrawEdit();
        } else if (typeof cancelDrawEdit === 'function') {
            cancelDrawEdit();
        }
        if (typeof hideVertexHandles === 'function') hideVertexHandles();
        
        // Çizim modunu kapat
        if (typeof setDrawMode === 'function') setDrawMode('off');
        
        // Seçimleri temizle
        window.selectedEl = null;
        window.selectedElements = [];
        
        // Çift seçim tutamaçlarını kaldır
        document.querySelectorAll('.text-handle, .text-resize-handle, .text-rotate-handle').forEach(h => {
            if (!h.classList.contains('text-lock-handle') && !h.closest('#threeDBoxHandlesOverlay')) h.remove();
        });

        // Detay çerçevesi ve metin saber koruması: şablon değişiminde eski kalıntıları temizle
        if (window.SaberEngine && typeof window.SaberEngine.removeTextSaber === 'function') {
            window.SaberEngine.removeTextSaber('elDetails');
        }
        const elDet = document.getElementById('elDetails');
        if (elDet) {
            elDet.dataset.saberActive = 'false';
            const infoLine = document.getElementById('infoLineText');
            if (infoLine) {
                infoLine.style.color = '';
                infoLine.style.textShadow = '';
            }
        }
    }
};

window.AppStore = window.AppState; // Alias for AppStore

// ==================== UNIFIED GLOBAL HISTORY MANAGER ====================
// Çizim, Metin, Callout, İkon ve Şablon eylemlerini birleştiren tekil State Stack

window.undoStack = [];
window.redoStack = [];
window.isHistoryRestoring = false;

window.clearHistory = function() {
    window.undoStack = [];
    window.redoStack = [];
    if (historyRecordTimeout) {
        clearTimeout(historyRecordTimeout);
        historyRecordTimeout = null;
    }
};

const MAX_HISTORY_STEPS = 40;
const MIN_HISTORY_STEPS = 8;
const MAX_HISTORY_BYTES = 96 * 1024 * 1024; // ~96 MB bellek tavanı (uzun oturumlarda tarayıcı donmasını önler)
let historyRecordTimeout = null;

function _estimateHistoryStackBytes(stack, seenPhotoRefs) {
    let total = 0;
    for (let i = 0; i < stack.length; i++) {
        const s = stack[i];
        if (!s) continue;
        // Aynı photoImgUrl referansı bellekte tek kez sayılır (JS string paylaşımı)
        if (typeof s.photoImgUrl === 'string' && !seenPhotoRefs.has(s.photoImgUrl)) {
            seenPhotoRefs.add(s.photoImgUrl);
            total += s.photoImgUrl.length * 2;
        }
        if (typeof s.canvaHtml === 'string') total += s.canvaHtml.length * 2;
        if (s.kolajState && typeof s.kolajState.html === 'string') total += s.kolajState.html.length * 2;
        if (typeof s.canvasBgImage === 'string' && s.canvasBgImage.length > 256) total += s.canvasBgImage.length * 2;
        if (Array.isArray(s.templateFrames)) {
            for (let j = 0; j < s.templateFrames.length; j++) {
                const fr = s.templateFrames[j];
                if (fr && typeof fr.imgSrc === 'string' && !seenPhotoRefs.has(fr.imgSrc)) {
                    seenPhotoRefs.add(fr.imgSrc);
                    total += fr.imgSrc.length * 2;
                }
            }
        }
        total += 4096; // Yapısal JSON yükü için taban tahmin
    }
    return total;
}

function _pruneHistoryMemory() {
    while (window.undoStack.length > MAX_HISTORY_STEPS) {
        window.undoStack.shift();
    }
    while (window.redoStack.length > MAX_HISTORY_STEPS) {
        window.redoStack.shift();
    }
    if (window.undoStack.length <= MIN_HISTORY_STEPS) return;
    while (window.undoStack.length > MIN_HISTORY_STEPS) {
        const seen = new Set();
        const usedBytes = _estimateHistoryStackBytes(window.undoStack, seen) + _estimateHistoryStackBytes(window.redoStack, seen);
        if (usedBytes <= MAX_HISTORY_BYTES) break;
        window.undoStack.shift();
    }
}

// Çizim yollarını Saber ve DOM referanslarından arındırarak kopyalar
function cloneDrawPaths(paths) {
    if (!paths || !Array.isArray(paths)) return [];
    return paths.map(p => {
        const copy = Object.assign({}, p);
        delete copy.el;
        delete copy.saberRef;
        if (copy.points && Array.isArray(copy.points)) {
            copy.points = copy.points.map(pt => Object.assign({}, pt));
        }
        return copy;
    });
}

// Tuval üzerindeki tüm özel nesnelerin (Callout, Metin, İkon, Neon Blok vb.) temiz durumunu yakalar
function captureCustomElements() {
    const elements = [];
    const builtInIds = new Set([
        'photo-layer', 'draw-layer', 'ui-layer', 'mask-layer', 'canva-render-layer',
        'shadow-overlay', 'highlight-overlay', 'vignette-layer',
        'elBadge', 'elPrice', 'elDetails', 'elLogo', 'infoLineText'
    ]);

    const selector = '#canvas-container > .callout-wrap, #canvas-container > .co-neon-block, #canvas-container > .draggable, ' +
                     '#ui-layer > .draggable, #ui-layer > .canvas-el, #ui-layer > .callout-wrap, #ui-layer > .co-neon-block, #ui-layer > .cvi-item, #ui-layer > .svg-icon, #ui-layer > .dynamic-box, ' +
                     '#canva-render-layer > .draggable, #canva-render-layer > .canvas-el';

    const seen = new Set();
    document.querySelectorAll(selector).forEach(el => {
        if (builtInIds.has(el.id)) return;
        if (el.classList.contains('editable-draw')) return; // Çizimler drawPaths ile bağımsız yönetilir
        if (el.classList.contains('tb-image-frame')) return; // Şablon çerçeveleri captureTemplateFrames ile bağımsız ve tam yönetilir
        if (seen.has(el)) return;
        seen.add(el);

        const parent = el.parentElement;
        const parentId = parent ? parent.id : 'ui-layer';

        // Temiz HTML kopyası al (tutamaçlar ve geçici seçim borderları hariç)
        const clone = el.cloneNode(true);
        clone.classList.remove('selected', 'active', 'dragging', 'el-selected', 'multi-selected');
        clone.querySelectorAll(
            '.callout-controls, .callout-resizer, .callout-rotator, .callout-select-border, .callout-lock-btn, ' +
            '.callout-handle-width, .callout-handle-length, .text-handle, .text-resize-handle, .text-rotate-handle, ' +
            '.text-delete-handle, .text-lock-handle, .vertex-handle, .selection-box'
        ).forEach(h => h.remove());

        const rawText = el.dataset.rawText || (el.classList.contains('neon-text-el') ? clone.textContent.trim() : '');
        const datasetObj = Object.assign({}, el.dataset);
        if (rawText) datasetObj.rawText = rawText;

        elements.push({
            id: el.id || ('el_' + Math.random().toString(36).substr(2, 9)),
            tagName: el.tagName ? el.tagName.toLowerCase() : 'div',
            src: (el.tagName && el.tagName.toLowerCase() === 'img') ? (el.getAttribute('src') || el.src || '') : undefined,
            parentId: parentId,
            className: (typeof el.className === 'string' ? el.className : (el.getAttribute('class') || '')).replace(/\b(selected|active|dragging|el-selected|multi-selected)\b/g, '').trim(),
            style: el.getAttribute('style') || '',
            dataset: datasetObj,
            innerHTML: (el.tagName && el.tagName.toLowerCase() === 'img') ? '' : clone.innerHTML
        });
    });

    return elements;
}

// Şablon çerçevelerinin (TemplateBuilder Image Frames) tüm özelliklerini ve görsel durumunu eksiksiz yakalar
function captureTemplateFrames() {
    const frames = [];
    document.querySelectorAll('.tb-image-frame').forEach(f => {
        const img = f.querySelector('.tb-frame-img');
        const imgSrc = f.dataset.imgSrc || (img && img.src ? img.src : null);
        frames.push({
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
            imgSrc: imgSrc,
            isSelected: f.classList.contains('selected') || f.classList.contains('el-selected')
        });
    });
    return frames;
}

// Sabit şablon metinlerinin durumunu yakalar
function captureStandardElements() {
    const std = {};
    ['elBadge', 'elPrice', 'elDetails', 'elLogo'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            std[id] = {
                visibility: el.style.visibility,
                display: el.style.display,
                innerText: el.innerText,
                innerHTML: id === 'elDetails' ? el.innerHTML : undefined,
                style: el.getAttribute('style') || '',
                dataset: Object.assign({}, el.dataset),
                logoSrc: (id === 'elLogo') ? (el.src || (el.querySelector('img') ? el.querySelector('img').src : '')) : undefined
            };
        }
    });
    return std;
}

// Tüm tuvalin eksiksiz JSON snapshot'ını oluşturur
function captureFullState() {
    const activeDrawPaths = (typeof drawPaths !== 'undefined' && Array.isArray(drawPaths)) ? drawPaths : (window.drawPaths || []);
    const canvaLayer = document.getElementById('canva-render-layer');
    const kolajWrap = document.getElementById('kolaj-wrapper');
    const canvasContainer = document.getElementById('canvas-container');

    // 📸 Görsel Havuzu Durumu (PhotoStagingArchive) - Hafif Bellek Korumalı Snapshot
    let stagingState = null;
    if (window.PhotoStagingArchive && Array.isArray(window.PhotoStagingArchive.items)) {
        stagingState = {
            items: window.PhotoStagingArchive.items.map(it => ({
                id: it.id,
                key: it.key,
                title: it.title,
                subTitle: it.subTitle,
                icon: it.icon,
                thumbUrl: it.thumbUrl,
                timestamp: it.timestamp,
                photoAdjustments: it.photoAdjustments ? JSON.parse(JSON.stringify(it.photoAdjustments)) : null,
                aiIntensity: it.aiIntensity,
                formatFramingState: it.formatFramingState ? JSON.parse(JSON.stringify(it.formatFramingState)) : null
            })),
            activeItemId: window.PhotoStagingArchive.activeItemId
        };
    }

    // 🎨 Aktif Fotoğraf Ayarları (Exposure, Contrast, Saturation, Temp, Tint, AI Intensity, Curves, Masks vb.)
    let currentPhotoAdjustments = null;
    if (typeof window.capturePhotoAdjustments === 'function') {
        currentPhotoAdjustments = window.capturePhotoAdjustments();
    }

    return {
        timestamp: Date.now(),
        photoImgUrl: (typeof window.uploadedImgUrl !== 'undefined' && window.uploadedImgUrl) ? window.uploadedImgUrl : (typeof uploadedImgUrl !== 'undefined' ? uploadedImgUrl : null),
        stagingState: stagingState,
        photoAdjustments: currentPhotoAdjustments,
        formatFramingState: window._formatFramingState ? JSON.parse(JSON.stringify(window._formatFramingState)) : null,
        drawPaths: cloneDrawPaths(activeDrawPaths),
        customElements: captureCustomElements(),
        templateFrames: captureTemplateFrames(),
        standardElements: captureStandardElements(),
        canvaHtml: (canvaLayer && canvaLayer.style.display !== 'none' && canvaLayer.children.length > 0) ? canvaLayer.innerHTML : null,
        canvaTemplateId: (canvaLayer && canvaLayer.dataset && canvaLayer.dataset.activeTemplateId) ? canvaLayer.dataset.activeTemplateId : (window.activeCanvaId || ''),
        isCanvaMode: !!(typeof isCanvaMode !== 'undefined' ? isCanvaMode : window.isCanvaMode),
        kolajState: kolajWrap ? {
            html: kolajWrap.innerHTML,
            bg: kolajWrap.style.background || kolajWrap.style.backgroundColor || ''
        } : null,
        canvasBgColor: canvasContainer ? canvasContainer.style.backgroundColor : '',
        canvasBgImage: canvasContainer ? canvasContainer.style.backgroundImage : '',
        lastAppliedPalette: window.lastAppliedPalette ? Object.assign({}, window.lastAppliedPalette) : null,
        currentMode: typeof currentMode !== 'undefined' ? currentMode : window.currentMode,
        activeLayout: typeof activeLayout !== 'undefined' ? activeLayout : window.activeLayout,
        threeDData: (window.ThreeDEngine && typeof window.ThreeDEngine.getDataToSave === 'function') ? window.ThreeDEngine.getDataToSave() : null
    };
}

let _historyRestoreTimer = null;

// Snapshot'ı tuvale eksiksiz ve güvenli şekilde geri yükler
async function applySnapshot(state) {
    if (!state) return;
    window._isApplyingHistory = true;
    window.isHistoryRestoring = true;
    if (_historyRestoreTimer) {
        clearTimeout(_historyRestoreTimer);
        _historyRestoreTimer = null;
    }

    try {
        if (window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
            window.CanvasEmptyState.dismiss();
        }

        // 0. Fotoğraf Durumunu Geri Yükle (Eğer değişmişse)
        if (state.photoImgUrl && state.photoImgUrl !== window.uploadedImgUrl) {
            if (typeof window.updateProjectPhotoPixels === 'function') {
                window.updateProjectPhotoPixels(state.photoImgUrl);
            } else {
                window.uploadedImgUrl = state.photoImgUrl;
                const pl = document.getElementById('photo-layer');
                if (pl) {
                    pl.style.backgroundImage = `url("${state.photoImgUrl}")`;
                    pl.dataset.savedBg = `url("${state.photoImgUrl}")`;
                    pl._cachedGlCanvas = null;
                }
                const img = new Image();
                img.onload = () => {
                    window._globalNativeImg = img;
                    window._globalNativeImgSrc = state.photoImgUrl;
                    if (typeof requestPhotoRepaint === 'function') requestPhotoRepaint();
                };
                img.src = state.photoImgUrl;
            }
        }

        // 0.5. Görsel Havuzunu (PhotoStagingArchive) Geri Yükle
        if (state.stagingState && window.PhotoStagingArchive && Array.isArray(state.stagingState.items)) {
            const masterMap = new Map();
            if (Array.isArray(window.PhotoStagingArchive.items)) {
                window.PhotoStagingArchive.items.forEach(it => { if(it && it.id) masterMap.set(it.id, it); });
            }
            window.PhotoStagingArchive.items = state.stagingState.items.map(it => {
                const existing = masterMap.get(it.id);
                if (existing) {
                    if (it.photoAdjustments !== undefined) existing.photoAdjustments = it.photoAdjustments ? JSON.parse(JSON.stringify(it.photoAdjustments)) : null;
                    if (it.aiIntensity !== undefined) existing.aiIntensity = it.aiIntensity;
                    if (it.formatFramingState !== undefined) existing.formatFramingState = it.formatFramingState ? JSON.parse(JSON.stringify(it.formatFramingState)) : null;
                    return existing;
                }
                return Object.assign({}, it);
            });
            window.PhotoStagingArchive.activeItemId = state.stagingState.activeItemId;
            window.PhotoStagingArchive.selectedIds = new Set(window.PhotoStagingArchive.items.map(it => it.id));
            window.PhotoStagingArchive.renderPanel();
            window.PhotoStagingArchive.updateBadgeCount();
            window.PhotoStagingArchive.syncExternalTabs();
        } else if (state.photoImgUrl && window.PhotoStagingArchive && Array.isArray(window.PhotoStagingArchive.items)) {
            // Eğer snapshot'ta stagingState yoksa ama tuvaldeki görsel havuzda bulunmuyorsa, havuza geri ekle
            const match = window.PhotoStagingArchive.items.find(it => it.dataUrl === state.photoImgUrl);
            if (match) {
                window.PhotoStagingArchive.activeItemId = match.id;
                window.PhotoStagingArchive.renderPanel();
                window.PhotoStagingArchive.syncExternalTabs();
            } else if (typeof window.PhotoStagingArchive.createThumbnailAsync === 'function') {
                window.PhotoStagingArchive.createThumbnailAsync(state.photoImgUrl, 480).then(thumb => {
                    const restoredItem = {
                        id: 'photo_' + Date.now(),
                        key: 'local_file',
                        title: 'Geri Yüklenen Görsel',
                        subTitle: 'Geri Alındı',
                        icon: 'fa-rotate-left',
                        dataUrl: state.photoImgUrl,
                        thumbUrl: thumb,
                        timestamp: Date.now()
                    };
                    window.PhotoStagingArchive.items.unshift(restoredItem);
                    window.PhotoStagingArchive.activeItemId = restoredItem.id;
                    window.PhotoStagingArchive.selectedIds.add(restoredItem.id);
                    window.PhotoStagingArchive.renderPanel();
                    window.PhotoStagingArchive.updateBadgeCount();
                    window.PhotoStagingArchive.syncExternalTabs();
                }).catch(() => {});
            }
        }

        // 0.6. Aktif Fotoğraf Ayarlarını ve Format Kadraj Hafızasını Geri Yükle
        if (state.photoAdjustments && typeof window.restorePhotoAdjustments === 'function') {
            window.restorePhotoAdjustments(state.photoAdjustments);
        } else if (state.photoAdjustments === null && typeof window.resetPhotoAdjustmentsToDefault === 'function') {
            window.resetPhotoAdjustmentsToDefault();
        } else if (typeof applyPhotoFilters === 'function') {
            applyPhotoFilters();
        }

        if (state.formatFramingState) {
            window._formatFramingState = JSON.parse(JSON.stringify(state.formatFramingState));
            if (typeof window.updateQuickFormatBadges === 'function') window.updateQuickFormatBadges();
            const curFormat = (document.getElementById('exportFormat') || document.getElementById('previewFormat') || {}).value;
            if (curFormat && typeof window.restorePhotoFramingForFormat === 'function' && window._formatFramingState[curFormat]) {
                window.restorePhotoFramingForFormat(curFormat);
            }
        }

        // 1. Seçimleri kapat
        if (typeof deselectAll === 'function') deselectAll();
        if (typeof cancelDrawEdit === 'function') cancelDrawEdit();

        // 2. Çizimleri Geri Yükle
        if (typeof drawPaths !== 'undefined') {
            drawPaths.length = 0;
            if (state.drawPaths && Array.isArray(state.drawPaths)) {
                cloneDrawPaths(state.drawPaths).forEach(p => drawPaths.push(p));
            }
            window.drawPaths = drawPaths;
        }

        // Saber (Neon) motorunu temizle - eski / artık neon hayaletleri Pixi tuvalinde kalmasın
        if (window.SaberEngine && typeof window.SaberEngine.clear === 'function') {
            try { window.SaberEngine.clear(); } catch(e) {}
        }

        // Eski çizim SVG elemanlarını temizle ve drawPaths dizisinden eksiksiz yeniden inşa et
        document.querySelectorAll('.editable-draw, .draw-svg-item').forEach(el => el.remove());
        if (typeof drawPaths !== 'undefined' && Array.isArray(drawPaths) && typeof window.createSVGFromPath === 'function') {
            const drawContainer = (typeof getDrawContainer === 'function')
                ? getDrawContainer()
                : (document.getElementById('ui-layer') || document.getElementById('canvas-container'));
            drawPaths.forEach((p, idx) => {
                if (!p) return;
                const svgEl = window.createSVGFromPath(p);
                if (!svgEl) return;
                p.el = svgEl;
                svgEl.dataset.pathIndex = idx;
                if (p.id) svgEl.dataset.pathId = p.id;
                if (drawContainer && !svgEl.parentElement) drawContainer.appendChild(svgEl);
                if (typeof bindDrag === 'function') bindDrag(svgEl);
                if (typeof window.updateSinglePathSvg === 'function') window.updateSinglePathSvg(p);
                if ((p.hasSaber || p.saber) && typeof window.applySaberToPath === 'function') {
                    window.applySaberToPath(idx, p.saberOptions || window.saberState);
                }
            });
            window.lastActiveDrawPath = drawPaths.length > 0 ? drawPaths[drawPaths.length - 1] : null;
        } else {
            window.lastActiveDrawPath = null;
        }
        if (typeof redrawAll === 'function') redrawAll();
        if (typeof updateDrawHistory === 'function') updateDrawHistory();

        // 3. Canva ve Kolaj Şablon Durumlarını Geri Yükle
        const canvaLayer = document.getElementById('canva-render-layer');
        const photoLayerEl = document.getElementById('photo-layer');
        if (state.canvaHtml) {
            window.isCanvaMode = true;
            if (typeof isCanvaMode !== 'undefined') isCanvaMode = true;
            if (state.canvaTemplateId) {
                window.activeCanvaId = state.canvaTemplateId;
                if (typeof activeCanvaId !== 'undefined') activeCanvaId = state.canvaTemplateId;
                window.lastActiveTemplateId = state.canvaTemplateId;
                if (canvaLayer) canvaLayer.dataset.activeTemplateId = state.canvaTemplateId;
                document.querySelectorAll('.canva-tpl-card').forEach(x => {
                    x.classList.toggle('active', x.dataset && x.dataset.id === state.canvaTemplateId);
                });
            }
            if (photoLayerEl) {
                photoLayerEl.style.display = 'none';
            }
            if (canvaLayer) {
                // Güvenlik (XSS)
                if (window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') {
                    canvaLayer.innerHTML = window.DOMPurify.sanitize(state.canvaHtml);
                } else {
                    canvaLayer.innerHTML = state.canvaHtml;
                }
                canvaLayer.style.display = 'block';
                // Eski tutamaç ve bağlama bayraklarını temizle ki tüm elemanlar yeniden tıklanabilir/sürüklenebilir olsun
                canvaLayer.querySelectorAll('.text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, .text-lock-handle').forEach(h => h.remove());
                canvaLayer.querySelectorAll('.el-selected, .multi-selected').forEach(selEl => selEl.classList.remove('el-selected', 'multi-selected'));
                canvaLayer.querySelectorAll('.photo-panel').forEach(p => {
                    delete p.dataset.dragBound;
                    if (typeof _preparePhoto === 'function') _preparePhoto(p);
                    if (typeof enablePhotoDrag === 'function') enablePhotoDrag(p);
                    if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(p);
                });
                canvaLayer.querySelectorAll('.canva-generated, .canva-panel, .draggable, .canvas-el').forEach(el => {
                    delete el.dataset.dragBound;
                    if (typeof bindDrag === 'function') bindDrag(el);
                });
                canvaLayer.querySelectorAll('.editable-text').forEach(el => {
                    delete el.dataset.inlineEditEnabled;
                    delete el.dataset.dragBound;
                    if (typeof enableInlineEdit === 'function') enableInlineEdit(el);
                });
                if (typeof window.arrangeLayers === 'function') {
                    window.arrangeLayers(canvaLayer.querySelector('.cvr-base') || canvaLayer);
                }
            }
        } else if (canvaLayer) {
            canvaLayer.innerHTML = '';
            canvaLayer.style.display = 'none';
            if (canvaLayer.dataset) delete canvaLayer.dataset.activeTemplateId;
            if (!state.kolajState) {
                window.isCanvaMode = false;
                if (typeof isCanvaMode !== 'undefined') isCanvaMode = false;
                window.activeCanvaId = '';
                if (typeof activeCanvaId !== 'undefined') activeCanvaId = '';
                document.querySelectorAll('.canva-tpl-card').forEach(x => x.classList.remove('active'));
                if (photoLayerEl) {
                    const hasPhotoUrl = Boolean(state.photoImgUrl || window.uploadedImgUrl || (photoLayerEl.style.backgroundImage && photoLayerEl.style.backgroundImage !== 'none'));
                    photoLayerEl.style.removeProperty('display');
                    if (hasPhotoUrl) photoLayerEl.style.setProperty('display', 'block', 'important');
                    photoLayerEl.style.opacity = '1';
                    photoLayerEl.style.visibility = 'visible';
                }
            }
        }

        let kolajWrap = document.getElementById('kolaj-wrapper');
        if (state.kolajState) {
            const containerEl = document.getElementById('canvas-container');
            if (!kolajWrap && containerEl) {
                kolajWrap = document.createElement('div');
                kolajWrap.id = 'kolaj-wrapper';
                kolajWrap.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;z-index:3;box-sizing:border-box;overflow:hidden;';
                containerEl.appendChild(kolajWrap);
            }
            if (kolajWrap) {
                // Güvenlik (XSS)
                if (window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') {
                    kolajWrap.innerHTML = window.DOMPurify.sanitize(state.kolajState.html);
                } else {
                    kolajWrap.innerHTML = state.kolajState.html;
                }
                kolajWrap.style.background = state.kolajState.bg;
                kolajWrap.style.zIndex = '3';
                window._kolajAktif = true;
                if (typeof _kolajFormatGuncelle === 'function') _kolajFormatGuncelle();
            }
        } else if (kolajWrap) {
            kolajWrap.remove();
            window._kolajAktif = false;
        }

        const canvasContainer = document.getElementById('canvas-container');
        if (canvasContainer) {
            if (state.canvasBgColor) {
                canvasContainer.style.setProperty('background-color', state.canvasBgColor, 'important');
            } else {
                canvasContainer.style.removeProperty('background-color');
            }
            if (state.canvasBgImage && state.canvasBgImage !== 'none') {
                canvasContainer.style.setProperty('background-image', state.canvasBgImage, 'important');
            } else {
                canvasContainer.style.removeProperty('background-image');
            }
        }

        if (state.lastAppliedPalette) {
            window.lastAppliedPalette = state.lastAppliedPalette;
        }

        // 4. Mevcut Özel Elemanları Temizle
        const builtInIds = new Set([
            'photo-layer', 'draw-layer', 'ui-layer', 'mask-layer', 'canva-render-layer',
            'shadow-overlay', 'highlight-overlay', 'vignette-layer',
            'elBadge', 'elPrice', 'elDetails', 'elLogo', 'infoLineText'
        ]);

        const selector = '#canvas-container > .callout-wrap, #canvas-container > .co-neon-block, #canvas-container > .draggable, ' +
                         '#ui-layer > .draggable, #ui-layer > .canvas-el, #ui-layer > .callout-wrap, #ui-layer > .co-neon-block, #ui-layer > .cvi-item, #ui-layer > .svg-icon, #ui-layer > .dynamic-box, ' +
                         '#canva-render-layer > .draggable, #canva-render-layer > .canvas-el';

        document.querySelectorAll(selector).forEach(el => {
            if (!builtInIds.has(el.id) && !el.classList.contains('editable-draw')) {
                if (window.SaberEngine && typeof window.SaberEngine.removeTextSaber === 'function') {
                    if (el.classList.contains('neon-text-el') || el.dataset?.saberActive === 'true') {
                        window.SaberEngine.removeTextSaber(el);
                    }
                }
                el.remove();
            }
        });

        // 5. Özel Elemanları (Callout, Metin, İkon) Yeniden Yarat
        if (state.customElements && Array.isArray(state.customElements)) {
            state.customElements.forEach(data => {
                let parent = document.getElementById(data.parentId);
                if (!parent) parent = document.getElementById('ui-layer') || document.getElementById('canvas-container');
                if (!parent) return;

                const tag = (data.tagName && data.tagName.toLowerCase() === 'img') ? 'img' : 'div';
                const el = document.createElement(tag);
                if (data.id) el.id = data.id;
                // Seçim sınıflarından arındırılmış temiz sınıf listesi
                el.className = (data.className || '').replace(/\b(selected|active|dragging|el-selected|multi-selected)\b/g, '').trim();

                if (tag === 'img') {
                    if (data.src) el.src = data.src;
                } else {
                    // Güvenlik (XSS): Geri yüklenen HTML içeriğini temizle
                    if (window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') {
                        el.innerHTML = window.DOMPurify.sanitize(data.innerHTML || '');
                    } else {
                        el.innerHTML = data.innerHTML || '';
                    }
                }

                // Varsa snapshot içindeki artık tutamaçları temizle ki yeni tutamaçlar taze dinleyicilerle eklenebilsin
                el.querySelectorAll('.callout-controls, .callout-resizer, .callout-rotator, .callout-select-border, .callout-lock-btn, .callout-handle-width, .callout-handle-length, .text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, .text-lock-handle, .vertex-handle, .selection-box').forEach(h => h.remove());
                
                if (data.style) el.setAttribute('style', data.style);
                if (data.dataset) {
                    Object.keys(data.dataset).forEach(k => el.dataset[k] = data.dataset[k]);
                }

                // ⚡ KRİTİK: Eski dragBound bayrağını temizle ki bindDrag yeni DOM elemanına dinleyicileri bağlayabilsin!
                delete el.dataset.dragBound;

                parent.appendChild(el);

                if (typeof makeDraggable === 'function') makeDraggable(el);
                else if (typeof bindDrag === 'function') bindDrag(el);

                if (el.classList.contains('callout-wrap') && typeof window.rebindSVGCallout === 'function') {
                    window.rebindSVGCallout(el);
                }
                if (el.classList.contains('co-neon-block') && typeof window.rebindNeonCallout === 'function') {
                    window.rebindNeonCallout(el);
                }

                // ⚡ Metin elemanları için tutamaç ve satır içi düzenleme bağla
                const isTextEl = el.classList.contains('custom-text-el') || el.classList.contains('custom-text-box') || 
                                 el.classList.contains('neon-text-el') || el.classList.contains('editable-text') || 
                                 el.classList.contains('added-text');
                if (isTextEl) {
                    if (typeof enableInlineEdit === 'function') enableInlineEdit(el);
                    if (typeof window.addTextHandles === 'function') window.addTextHandles(el);
                }

                // ⚡ Neon Metin için PixiJS Saber motorunu yeniden bağla
                if (el.dataset.saberActive === 'true' || el.classList.contains('neon-text-el')) {
                    let opts = null;
                    try {
                        opts = el.dataset.saberOpts ? JSON.parse(el.dataset.saberOpts) : null;
                    } catch(e) {}
                    if (!opts) {
                        const preset = el.dataset.neonPreset || 'fully-lit';
                        opts = {
                            preset: preset,
                            glowColor: '#00f0ff',
                            coreColor: (preset === 'full-neon' ? '#00f0ff' : '#ffffff'),
                            coreSize: 0,
                            glowSize: 35,
                            intensity: 3.0,
                            flickerAmount: 0.05
                        };
                    }
                    const saberLayer = document.getElementById('saber-layer');
                    if (saberLayer) {
                        const elZ = parseInt(el.style.zIndex, 10) || 55;
                        const sZ = Math.max(1, elZ - 1);
                        saberLayer.style.setProperty('z-index', String(sZ), 'important');
                    }
                    if (window.SaberEngine && typeof window.SaberEngine.addTextSaber === 'function') {
                        window.SaberEngine.addTextSaber(el.id, el, opts);
                    }
                }
            });

            if (window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
                window.SaberEngine.updateTextSaberPositions();
            }
        }
        if (typeof window.syncIconRegistry === 'function') {
            window.syncIconRegistry();
        }

        // 5.5. Şablon Çerçevelerini Geri Yükle (TemplateBuilder Image Frames)
        document.querySelectorAll('.tb-image-frame').forEach(f => f.remove());

        if (state.templateFrames && Array.isArray(state.templateFrames)) {
            state.templateFrames.forEach(fData => {
                if (window.TemplateBuilder && typeof window.TemplateBuilder.restoreFrameFromSnapshot === 'function') {
                    window.TemplateBuilder.restoreFrameFromSnapshot(fData);
                } else {
                    const cContainer = document.getElementById('canvas-container');
                    const uiLayer = document.getElementById('ui-layer') || cContainer;
                    if (!uiLayer) return;

                    const frame = document.createElement('div');
                    frame.className = 'draggable canvas-el tb-image-frame';
                    if (fData.id) frame.id = fData.id;
                    if (fData.dataset) {
                        Object.keys(fData.dataset).forEach(k => frame.dataset[k] = fData.dataset[k]);
                    }
                    if (fData.style) {
                        if (fData.style.width) frame.style.width = fData.style.width;
                        if (fData.style.height) frame.style.height = fData.style.height;
                        if (fData.style.left) frame.style.left = fData.style.left;
                        if (fData.style.top) frame.style.top = fData.style.top;
                        if (fData.style.zIndex) frame.style.zIndex = fData.style.zIndex;
                    }
                    uiLayer.appendChild(frame);
                    if (window.TemplateBuilder && typeof window.TemplateBuilder.bindFrameEvents === 'function') {
                        window.TemplateBuilder.bindFrameEvents(frame);
                    }
                    if (window.TemplateBuilder && typeof window.TemplateBuilder.applyFrameStyling === 'function') {
                        window.TemplateBuilder.applyFrameStyling(frame);
                    }
                    if (typeof window.bindDrag === 'function') {
                        window.bindDrag(frame);
                    }
                    if (fData.imgSrc && window.TemplateBuilder && typeof window.TemplateBuilder.loadPhotoIntoFrame === 'function') {
                        window.TemplateBuilder.loadPhotoIntoFrame(frame, fData.imgSrc);
                    }
                    if (fData.isSelected && window.TemplateBuilder && typeof window.TemplateBuilder.selectFrame === 'function') {
                        window.TemplateBuilder.selectFrame(frame);
                    }
                }
            });
        }

        // 6. Standart Elemanları Geri Yükle
        if (state.standardElements) {
            Object.keys(state.standardElements).forEach(id => {
                const el = document.getElementById(id);
                const data = state.standardElements[id];
                if (el && data) {
                    if (data.innerText !== undefined && id !== 'elDetails' && id !== 'elLogo') {
                        el.innerText = data.innerText;
                    }
                    if (data.innerHTML !== undefined && id === 'elDetails') {
                        if (window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') {
                            el.innerHTML = window.DOMPurify.sanitize(data.innerHTML);
                        } else {
                            el.innerHTML = data.innerHTML;
                        }
                    }
                    if (data.style) el.setAttribute('style', data.style);
                    if (data.visibility) el.style.visibility = data.visibility;
                    if (data.display) el.style.display = data.display;
                    if (data.dataset && typeof data.dataset === 'object') {
                        Object.keys(data.dataset).forEach(k => {
                            if (data.dataset[k] !== undefined) el.dataset[k] = data.dataset[k];
                        });
                    }
                    if (id === 'elLogo' && data.logoSrc !== undefined) {
                        let img = el.querySelector('img');
                        if (!img) {
                            img = document.createElement('img');
                            img.id = 'elLogoImg';
                            img.alt = '';
                            img.style.cssText = 'width:100%; height:auto; display:block; pointer-events:none; border-radius:inherit; object-fit:contain;';
                            el.appendChild(img);
                        }
                        if (img) {
                            if (data.logoSrc) img.src = data.logoSrc;
                            else img.removeAttribute('src');
                        }
                    }
                }
            });
        }

        // 7. 3D Durumunu Geri Yükle
        if (window.ThreeDEngine && typeof window.ThreeDEngine.restoreData === 'function') {
            try {
                await window.ThreeDEngine.restoreData(state.threeDData || null);
            } catch (e) {
                console.error("3D restore error:", e);
            }
        }

        // 8. Katmanlar Panelini ve Boş Tuval Durumunu Güncelle
        if (typeof window.renderLayers === 'function') window.renderLayers();
        if (window.CanvasEmptyState && typeof window.CanvasEmptyState.updateState === 'function') {
            window.CanvasEmptyState.updateState();
        }

    } catch (err) {
        console.error("History restore error:", err);
    } finally {
        window._isApplyingHistory = false;
        _historyRestoreTimer = setTimeout(() => {
            window.isHistoryRestoring = false;
            _historyRestoreTimer = null;
        }, 120);
    }
}

// 🧠 Performans: Geçmiş karşılaştırmasında çok büyük metinleri (base64 fotoğraflar, dev HTML) tamamen
// seri hale getirmek yerine kısa bir parmak izine indirger. Her işlemde onlarca MB'lık JSON.stringify yapılmasını önler.
function _historySigReplacer(key, value) {
    if (typeof value === 'string' && value.length > 4096) {
        const mid = Math.floor(value.length / 2);
        return '#sig:' + value.length + ':' + value.slice(64, 96) + ':' + value.slice(mid, mid + 32) + ':' + value.slice(-64);
    }
    return value;
}
function _historySig(obj) {
    try {
        return JSON.stringify(obj === undefined ? null : obj, _historySigReplacer);
    } catch (e) {
        return String(Math.random()); // Seri hale getirilemeyen durumda farklı say (güvenli taraf: adım kaydedilir)
    }
}

// Global Geçmiş Kaydetme Fonksiyonu (Debounced / Immediate & Duplicate Korumalı)
window.recordHistory = function(desc = '', immediate = false) {
    if (window._isApplyingHistory) return;

    const doRecord = () => {
        if (window._isApplyingHistory) return;
        const snap = captureFullState();
        snap.desc = desc || 'Aksiyon';
        
        // Önceki durumla aynıysa gereksiz adım ekleme (Tüm sekmeler ve motorlar için tam kontrol)
        const lastSnap = window.undoStack[window.undoStack.length - 1];
        if (lastSnap) {
            const sameDraw = _historySig(lastSnap.drawPaths) === _historySig(snap.drawPaths);
            const sameCustom = _historySig(lastSnap.customElements) === _historySig(snap.customElements);
            const sameFrames = _historySig(lastSnap.templateFrames || []) === _historySig(snap.templateFrames || []);
            const sameStd = _historySig(lastSnap.standardElements) === _historySig(snap.standardElements);
            const samePhoto = (lastSnap.photoImgUrl === snap.photoImgUrl);
            const sameStaging = _historySig(lastSnap.stagingState || null) === _historySig(snap.stagingState || null);
            const sameThreeD = _historySig(lastSnap.threeDData || null) === _historySig(snap.threeDData || null);
            const sameCanva = (lastSnap.canvaHtml === snap.canvaHtml);
            const sameKolaj = _historySig(lastSnap.kolajState || null) === _historySig(snap.kolajState || null);
            const sameBgColor = ((lastSnap.canvasBgColor || '') === (snap.canvasBgColor || ''));
            const sameBgImage = ((lastSnap.canvasBgImage || '') === (snap.canvasBgImage || ''));
            const samePalette = _historySig(lastSnap.lastAppliedPalette || null) === _historySig(snap.lastAppliedPalette || null);
            const samePhotoAdj = _historySig(lastSnap.photoAdjustments || null) === _historySig(snap.photoAdjustments || null);
            const sameFraming = _historySig(lastSnap.formatFramingState || null) === _historySig(snap.formatFramingState || null);

            if (sameDraw && sameCustom && sameFrames && sameStd && samePhoto && sameStaging && sameThreeD && sameCanva && sameKolaj && sameBgColor && sameBgImage && samePalette && samePhotoAdj && sameFraming) {
                return;
            }
        }

        window.undoStack.push(snap);
        window.redoStack = []; // Yeni bir aksiyon yapıldığında redo temizlenir
        _pruneHistoryMemory();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    };

    if (immediate) {
        if (historyRecordTimeout) {
            clearTimeout(historyRecordTimeout);
            historyRecordTimeout = null;
        }
        doRecord();
    } else {
        clearTimeout(historyRecordTimeout);
        historyRecordTimeout = setTimeout(() => {
            historyRecordTimeout = null;
            doRecord();
        }, 100);
    }
};

window.recordHistoryImmediate = function(desc = '') {
    window.recordHistory(desc, true);
};

// Evrensel Geri Al (Global Undo) - Alt araçlar (Ön Plan Maskesi, Çokgen, Klonlama, Fotoğraf Maskesi) dahil
window.undoGlobal = async function() {
    if (window.ForegroundMask && typeof window.ForegroundMask.handleUndoRequest === 'function' && window.ForegroundMask.handleUndoRequest()) {
        return;
    }
    if (typeof window.isPolygonDrawingActive === 'function' && window.isPolygonDrawingActive() && typeof window.undoPolygonPoint === 'function') {
        window.undoPolygonPoint();
        return;
    }
    if (window.CloneStamp && typeof window.CloneStamp.undoPending === 'function' && window.CloneStamp.undoPending()) {
        return;
    }
    if (window.PhotoMasksManager && typeof window.PhotoMasksManager.handleUndoRequest === 'function' && window.PhotoMasksManager.handleUndoRequest()) {
        return;
    }
    if (historyRecordTimeout) {
        clearTimeout(historyRecordTimeout);
        historyRecordTimeout = null;
    }
    if (window._isApplyingHistory) return;
    if (window.undoStack.length <= 1) {
        return;
    }

    const currentState = window.undoStack.pop();
    window.redoStack.push(currentState);

    const previousState = window.undoStack[window.undoStack.length - 1];
    if (previousState) {
        await applySnapshot(previousState);
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    }
};

// Evrensel İleri Al (Global Redo)
window.redoGlobal = async function() {
    if (window.ForegroundMask && typeof window.ForegroundMask.handleRedoRequest === 'function' && window.ForegroundMask.handleRedoRequest()) {
        return;
    }
    if (window.PhotoMasksManager && typeof window.PhotoMasksManager.handleRedoRequest === 'function' && window.PhotoMasksManager.handleRedoRequest()) {
        return;
    }
    if (historyRecordTimeout) {
        clearTimeout(historyRecordTimeout);
        historyRecordTimeout = null;
    }
    if (window._isApplyingHistory) return;
    if (window.redoStack.length === 0) {
        return;
    }

    const nextState = window.redoStack.pop();
    window.undoStack.push(nextState);
    _pruneHistoryMemory();
    await applySnapshot(nextState);
    if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
};

window.applySnapshot = applySnapshot;

// Geriye Dönük Uyumluluk (Legacy Alias)
window.undoLastDraw = function() {
    window.undoGlobal();
};
window.redoLastDraw = function() {
    window.redoGlobal();
};
window.initUndoSystem = function() {
    if (typeof window.recordHistory === 'function') {
        window.recordHistory('Başlangıç Durumu');
    }
};

// Başlangıç ilk durumunu kaydet
window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        window.recordHistory('Başlangıç Durumu');
    }, 800);
});
