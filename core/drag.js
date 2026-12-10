/**
 * ============================================
 * DRAG & SELECT MODULE
 * core/drag.js
 * ============================================
 * 
 * Bağımlılıklar:
 * - core/utils.js
 */

window.updatePhotoLockState = function(isLocked) {
    window.isPhotoLocked = isLocked;
    const lockToggle = document.getElementById('photoLockToggle');
    if (lockToggle && lockToggle.checked !== isLocked) lockToggle.checked = isLocked;
    if (isLocked) {
        document.body.classList.remove('photo-unlocked');
    } else {
        document.body.classList.add('photo-unlocked');
        if (typeof deselectAll === 'function') deselectAll();
        // ⚡ Görüntü serbest bırakıldığında çizim modunu kapat ki tuvalde sürükleme yapıldığında kopya çizim oluşmasın!
        if (typeof setDrawMode === 'function') {
            setDrawMode('off');
        } else if (typeof window.setDrawMode === 'function') {
            window.setDrawMode('off');
        } else {
            window.drawMode = 'off';
            const dc = document.getElementById('draw-layer');
            if (dc) {
                dc.style.pointerEvents = 'none';
                dc.style.zIndex = '5';
            }
            document.body.classList.remove('draw-mode-active');
        }
    }
    if (typeof window.updateDockLockUI === 'function') {
        window.updateDockLockUI(isLocked);
    }
    // ⚡ 3D Motoru için görsel kilidi değişim hook'u (Görsel serbest olunca 3D seçimi düşer)
    if (window.ThreeDEngine && typeof window.ThreeDEngine.onPhotoLockChanged === 'function') {
        window.ThreeDEngine.onPhotoLockChanged(isLocked);
    }
};

function getActiveV4Element() {
    if (typeof isCanvaMode !== 'undefined' && isCanvaMode) {
        let p = document.querySelector('.photo-panel');
        if (p) return p;
    }
    return document.getElementById('photo-layer');
}
window.getActiveV4Element = getActiveV4Element;

function getActivePhotoPanel() {
    if (window._isPhotoDragging && window._cachedPhotoPanelMetrics) {
        return window._cachedPhotoPanelMetrics;
    }
    if (typeof isCanvaMode !== 'undefined' && isCanvaMode) {
        let p = document.querySelector('.photo-panel');
        let renderLayer = document.getElementById('canva-render-layer');
        if (p && renderLayer) {
            let r1 = p.getBoundingClientRect();
            let r2 = renderLayer.getBoundingClientRect();
            if (r2.width > 0 && r2.height > 0) {
                let scaleX = r2.width / renderLayer.offsetWidth;
                let scaleY = r2.height / renderLayer.offsetHeight;
                
                let comp = window.getComputedStyle(p);
                let bL = parseFloat(comp.borderLeftWidth) || 0;
                let bT = parseFloat(comp.borderTopWidth) || 0;
                let bR = parseFloat(comp.borderRightWidth) || 0;
                let bB = parseFloat(comp.borderBottomWidth) || 0;
                
                let left = (r1.left - r2.left) / scaleX + bL;
                let top = (r1.top - r2.top) / scaleY + bT;
                let w = r1.width / scaleX - (bL + bR);
                let h = r1.height / scaleY - (bT + bB);
                
                const res = { w, h, left, top };
                if (window._isPhotoDragging) window._cachedPhotoPanelMetrics = res;
                return res;
            }
        }
    }
    if (typeof getActiveV4Element === 'function') {
        const pl = getActiveV4Element();
        if(pl && pl.dataset.zpReady === '1') {
            const res = { w: pl.offsetWidth, h: pl.offsetHeight, left: pl.offsetLeft, top: pl.offsetTop };
            if (window._isPhotoDragging) window._cachedPhotoPanelMetrics = res;
            return res;
        }
    }
    const photoEl = document.getElementById('photo-1');
    if(photoEl) {
        const res = { w: photoEl.offsetWidth, h: photoEl.offsetHeight, left: photoEl.offsetLeft, top: photoEl.offsetTop };
        if (window._isPhotoDragging) window._cachedPhotoPanelMetrics = res;
        return res;
    }
    const photoLayer = document.getElementById('photo-layer');
    if(photoLayer && photoLayer.offsetWidth > 0) {
        const res = { w: photoLayer.offsetWidth, h: photoLayer.offsetHeight, left: photoLayer.offsetLeft, top: photoLayer.offsetTop };
        if (window._isPhotoDragging) window._cachedPhotoPanelMetrics = res;
        return res;
    }
    return { w: 1920, h: 1080, left: 0, top: 0 };
}

function _getZoomTarget(target){
    if (!target) return null;
    if (target.closest && target.closest('.editable-draw, .draggable, .canvas-el, .cvi-item, .added-icon, .callout-wrap, .svg-callout, .co-neon-block, .vertex-handle, .text-handle, .text-rotate-handle, .text-resize-handle, .callout-controls, .callout-resizer, .callout-rotator, .callout-handle-width, .callout-handle-length, .dco-tip-handle, .dco-card, .arrow-heads-group, .color-picker, .ui-panel, button, input, select, textarea')) {
        return null;
    }
    var el = target;
    // İç eleman ise parent'a çık
    if(el && el.classList && el.classList.contains('photo-inner-zoom')) {
        el = el.parentElement;
    }
    if(!el || !el.classList) return null;
    
    // photo-panel VEYA photo-layer üzerinde çalışsın
    if(el.classList.contains('photo-panel') || el.id === 'photo-layer') {
        return el;
    }
    // Eğer tıklanan #photo-layer'ın içindeyse, onu döndür
    var photoLayer = el.closest && el.closest('#photo-layer');
    if(photoLayer) return photoLayer;
    
    return null;
}
window._getZoomTarget = _getZoomTarget;

function bindDrag(el){
    if (!el || el.dataset.dragBound === 'true') return;
    el.dataset.dragBound = 'true';
    let dragging=false, resizing=false, sx, sy, il, it, iw, ih, moved=false, downTime=0, multiSelectKey=false, moveRAF=null, lastClientX=0, lastClientY=0;
    let cached3DTargets = [];
    let gpuTranslateMode = false, rawBaseTransform = '', dragBaseTransform = '', lastGpuDx = 0, lastGpuDy = 0, hasSaberInDrag = false, hasAnyNeonTextInDrag = false, relOriginX = 0, relOriginY = 0;
    
    el.addEventListener('mousemove', e => {
        if (dragging || resizing) return;
        const rect = el.getBoundingClientRect();
        const isSelectedNow = el.classList.contains('el-selected');
        const isCalloutLike = el.classList.contains('callout-wrap') || el.classList.contains('svg-callout') || el.classList.contains('co-neon-block') || el.classList.contains('editable-draw') || el.classList.contains('tb-image-frame');
        const allowCornerCursor = isSelectedNow && !isCalloutLike && rect.width >= 44 && rect.height >= 28;
        if (allowCornerCursor && e.clientX >= rect.right - 10 && e.clientY >= rect.bottom - 10) {
            el.style.cursor = 'se-resize';
        } else {
            el.style.cursor = el.dataset.editingText ? 'text' : (isSelectedNow ? 'grab' : 'default');
        }
    });

    function down(e){
        if (window.spaceBarPressed || (e.type === 'mousedown' && e.button === 1)) return; // Space veya orta tık tuval pan'e aittir
        if (e.touches && e.touches.length > 1) return;
        if (e.type === 'mousedown' && e.button !== 0) return; // Sağ tık sürüklemeyi ve seçimi bozmasın
        if(typeof window._rotUp === 'function') window._rotUp();
        window.isLongPressOpen = false;
        if (typeof drawMode !== 'undefined' && drawMode !== null && drawMode !== 'off') return;
        
        multiSelectKey = e.ctrlKey || e.shiftKey;
        if (e.touches && typeof longPressTimer !== 'undefined') { /* mobile long press logic handled separately */ }
          
          if(el.dataset.locked === 'true') {
                if (el.classList.contains('editable-draw')) {
                    return; // Kilitli çizim arkadaki ögelerin tıklanmasını veya sürüklenmesini engellemesin
                }
                if (typeof selectElement === 'function') selectElement(el, multiSelectKey, true);
                e.preventDefault();
                return;
            }
          if(el.dataset.editingText) return;
          if(el.contentEditable === 'true') {
              el.contentEditable = 'false';
              delete el.dataset.editingText;
          }
        if (el.classList.contains('tb-image-frame') && (el.classList.contains('tb-pan-mode') || e.altKey)) {
            return;
        }
        if (e.target.closest('#freeCornerWarpOverlay, .free-corner-dot, .vertex-handle, .text-rotate-handle, .text-resize-handle, .text-delete-handle, .callout-controls, .callout-resizer, .callout-rotator, .callout-handle-width, .callout-handle-length, .dco-tip-handle, .tb-frame-handle, .tb-frame-floating-tools, .tb-floating-btn')) {
            return;
        }
        if (el.classList.contains('free-corner-editing')) {
            const cTest = e.touches ? e.touches[0] : e;
            const dots = document.querySelectorAll('#freeCornerWarpOverlay .free-corner-dot');
            for (const d of dots) {
                const dr = d.getBoundingClientRect();
                if (cTest.clientX >= dr.left - 8 && cTest.clientX <= dr.right + 8 && cTest.clientY >= dr.top - 8 && cTest.clientY <= dr.bottom + 8) {
                    return;
                }
            }
        }
          
        let wasSelected = true;
        const isAlreadySelected = window.selectedElements && (
            window.selectedElements.includes(el) ||
            window.selectedElements.some(s => s === el || (s && (s.contains(el) || el.contains(s))))
        );

        if (!isAlreadySelected) {
            wasSelected = false;
            if (typeof selectElement === 'function') {
                try {
                    selectElement(el, multiSelectKey, true, 'auto', true);
                } catch (selErr) {
                    console.warn('[Drag] selectElement hatası:', selErr);
                }
            }
        }
          
        e.preventDefault();
        e.stopPropagation();
        moved=false;
        downTime=Date.now();
        
        const rect = el.getBoundingClientRect();
        const c = e.touches ? e.touches[0] : e;
        
        const isCallout = el.classList.contains('callout-wrap') || el.classList.contains('svg-callout') || el.classList.contains('co-neon-block') || el.classList.contains('editable-draw') || el.classList.contains('tb-image-frame');
        
        const isFreeCornerEditing = el.classList.contains('free-corner-editing');
        const isCornerHit = (wasSelected && !isCallout && !isFreeCornerEditing && rect.width >= 44 && rect.height >= 28 && (c.clientX >= rect.right - 10 && c.clientY >= rect.bottom - 10));
        if (isCornerHit && !multiSelectKey && window.selectedElements && window.selectedElements.length > 1 && el.closest && el.closest('#canva-render-layer, .cvr-base')) {
            if (typeof selectElement === 'function') {
                selectElement(el, false, true, 'auto', true);
            }
        }
        if (isCornerHit) {
            resizing = true;
            if (typeof window.isStretchableFreeText === 'function' && window.isStretchableFreeText(el) && typeof window.captureStretchStartState === 'function') {
                el._dragStretchState = window.captureStretchStartState(el);
            } else {
                el._dragStretchState = null;
            }
            iw = el.offsetWidth;
            ih = el.offsetHeight;
            el.dataset.startFontSize = parseFloat(window.getComputedStyle(el).fontSize) || 16;
            el.dataset.dragHadFixedWidth = (el.style.width && el.style.width !== 'auto') ? 'true' : 'false';
        } else {
            dragging = true;
            el.classList.add('dragging');
        }

        document.addEventListener('mousemove', move);
        document.addEventListener('touchmove', move, {passive:false});
        document.addEventListener('mouseup', up);
        document.addEventListener('touchend', up);
        document.addEventListener('touchcancel', up);
        
        sx=c.clientX;
        sy=c.clientY;
        const cs=getComputedStyle(el);
        const isRelPos = (cs.position === 'relative' || cs.position === 'sticky');
        const parsedCsL = parseFloat(cs.left);
        const parsedCsT = parseFloat(cs.top);
        const parsedL = parseFloat(el.style.left);
        il = !isNaN(parsedL) ? parsedL : (!isNaN(parsedCsL) ? parsedCsL : (isRelPos ? 0 : (el.offsetLeft || 0)));
        const parsedT = parseFloat(el.style.top);
        it = !isNaN(parsedT) ? parsedT : (!isNaN(parsedCsT) ? parsedCsT : (isRelPos ? 0 : (el.offsetTop || 0)));
        relOriginX = 0;
        relOriginY = 0;
        if (isRelPos) {
            const cc = document.getElementById('canvas-container');
            if (cc) {
                const cRect = cc.getBoundingClientRect();
                const gScale = (typeof window.getGlobalScale === 'function' ? window.getGlobalScale() : 1) || 1;
                relOriginX = (rect.left - cRect.left) / gScale - il;
                relOriginY = (rect.top - cRect.top) / gScale - it;
            }
        }
        el.dataset.dragStartX = il;
        el.dataset.dragStartY = it;
        
        // Sağ/alt konumlu elemanların (özellikle Fiyat Etiketi) sürükleme koordinatlarını anında left/top'a dönüştür
        if (el.style.right && el.style.right !== 'auto') {
            el.style.left = il + 'px';
            el.style.right = 'auto';
        }
        if (el.style.bottom && el.style.bottom !== 'auto') {
            el.style.top = it + 'px';
            el.style.bottom = 'auto';
        }
        
        if (window.selectedElements && window.selectedElements.length > 0) {
            window.selectedElements.forEach(selEl => {
                const s_cs = getComputedStyle(selEl);
                const s_isRel = (s_cs.position === 'relative' || s_cs.position === 'sticky');
                const s_parsedCsL = parseFloat(s_cs.left);
                const s_parsedCsT = parseFloat(s_cs.top);
                const s_parsedL = parseFloat(selEl.style.left);
                selEl.dataset.dragStartX = !isNaN(s_parsedL) ? s_parsedL : (!isNaN(s_parsedCsL) ? s_parsedCsL : (s_isRel ? 0 : (selEl.offsetLeft || 0)));
                const s_parsedT = parseFloat(selEl.style.top);
                selEl.dataset.dragStartY = !isNaN(s_parsedT) ? s_parsedT : (!isNaN(s_parsedCsT) ? s_parsedCsT : (s_isRel ? 0 : (selEl.offsetTop || 0)));
                selEl.dataset.dragStartWidth = selEl.offsetWidth;
                selEl.dataset.dragStartHeight = selEl.offsetHeight;
                selEl.dataset.dragStartFontSize = parseFloat(window.getComputedStyle(selEl).fontSize) || 16;
                if (selEl.style.right && selEl.style.right !== 'auto') {
                    selEl.style.left = selEl.dataset.dragStartX + 'px';
                    selEl.style.right = 'auto';
                }
                if (selEl.style.bottom && selEl.style.bottom !== 'auto') {
                    selEl.style.top = selEl.dataset.dragStartY + 'px';
                    selEl.style.bottom = 'auto';
                }
            });
        }

        // 🌟 Seçili 3D ögelerin başlangıç pozisyonlarını ve boyutlarını önbelleğe al
        cached3DTargets = [];
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            cached3DTargets = (window.ThreeDGrouping.getSelected3DElements() || []).slice();
        }
        if (cached3DTargets.length === 0 && window.ThreeDEngine && (
            (typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) ||
            (typeof window.ThreeDEngine.getSelected === 'function' && window.ThreeDEngine.getSelected())
        )) {
            const active3D = (typeof window.ThreeDEngine.getActiveElement === 'function') ? window.ThreeDEngine.getActiveElement() : null;
            if (active3D) cached3DTargets = [active3D];
        }
        if (cached3DTargets && cached3DTargets.length > 0) {
            cached3DTargets.forEach(item => {
                item._dragStartPosX = (item.posX !== undefined ? item.posX : 0);
                item._dragStartPosY = (item.posY !== undefined ? item.posY : 0);
                item._dragStartScaleX = (item.scaleX !== undefined ? item.scaleX : 1.0);
                item._dragStartScaleY = (item.scaleY !== undefined ? item.scaleY : 1.0);
                item._dragStartScaleZ = (item.scaleZ !== undefined ? item.scaleZ : 1.0);
            });
        }
        
        // ⚡ Saber Neon ve sürükleme başlangıç koordinatlarını/boyutlarını önbelleğe al
        const startTargets = (window.selectedElements && window.selectedElements.length > 0 && window.selectedElements.includes(el))
            ? window.selectedElements
            : [el];
        hasSaberInDrag = false;
        hasAnyNeonTextInDrag = false;
        startTargets.forEach(tEl => {
            tEl._cachedDragW = tEl.offsetWidth;
            tEl._cachedDragH = tEl.offsetHeight;
            if (tEl.dataset && (tEl.dataset.saberActive === 'true' || (tEl.classList && tEl.classList.contains('neon-text-el')))) {
                hasAnyNeonTextInDrag = true;
            }
            if (tEl.classList.contains('editable-draw')) {
                const pObj = (typeof drawPaths !== 'undefined')
                    ? drawPaths.find(p => p.el === tEl || (p.id && p.id === tEl.dataset.pathId) || (tEl.dataset.pathIndex !== undefined && drawPaths[parseInt(tEl.dataset.pathIndex)] === p))
                    : null;
                tEl._dragPObj = pObj;
                if (pObj && pObj.hasSaber) {
                    if (!pObj.saberRef && typeof window.applySaberToPath === 'function') {
                        const pIdx = (typeof drawPaths !== 'undefined') ? drawPaths.indexOf(pObj) : -1;
                        if (pIdx >= 0) pObj.saberRef = window.applySaberToPath(pIdx, pObj.saberOptions || window.saberState);
                    }
                    if (pObj.saberRef) {
                        hasSaberInDrag = true;
                        tEl._dragStartSaberX = (pObj.saberRef.dx !== undefined) ? pObj.saberRef.dx : ((pObj.saberRef.graphics && pObj.saberRef.graphics.x !== undefined) ? pObj.saberRef.graphics.x : 0);
                        tEl._dragStartSaberY = (pObj.saberRef.dy !== undefined) ? pObj.saberRef.dy : ((pObj.saberRef.graphics && pObj.saberRef.graphics.y !== undefined) ? pObj.saberRef.graphics.y : 0);
                        tEl._dragStartSaberScale = (pObj.saberRef.scale !== undefined) ? pObj.saberRef.scale : ((pObj.saberRef.graphics && pObj.saberRef.graphics.scale) ? pObj.saberRef.graphics.scale.x : 1);
                    }
                }
            }
        });
        gpuTranslateMode = !!(dragging && !resizing &&
            !el.classList.contains('tb-image-frame') &&
            !el.classList.contains('editable-draw') &&
            startTargets.length <= 1 &&
            (!cached3DTargets || cached3DTargets.length === 0) &&
            !hasAnyNeonTextInDrag);
        if (gpuTranslateMode) {
            rawBaseTransform = el.style.transform || '';
            dragBaseTransform = (rawBaseTransform && rawBaseTransform !== 'none') ? rawBaseTransform : '';
            lastGpuDx = 0;
            lastGpuDy = 0;
            el._gpuTranslateActive = true;
            el.style.willChange = 'transform';
            el.style.cursor = 'grabbing';
        } else {
            delete el._gpuTranslateActive;
        }
    }
    function move(e){
        if(!dragging && !resizing)return;
        if (e.type === 'mousemove' && e.buttons === 0) {
            up();
            return;
        }
        if(el.dataset.editingText){up();return;}
        
        if(e.touches && e.touches.length > 1) {
            dragging = false;
            resizing = false;
            return;
        }
        
        const tc = e.touches ? e.touches[0] : e;
        if (!resizing && !moved && Math.hypot(tc.clientX - sx, tc.clientY - sy) < 4) {
            return;
        }
        e.preventDefault();
        moved=true;
        
        lastClientX = tc.clientX;
        lastClientY = tc.clientY;
        
        if (moveRAF) return;
        
        moveRAF = requestAnimationFrame(() => {
            moveRAF = null;
            if(!dragging && !resizing) return;
            const c = { clientX: lastClientX, clientY: lastClientY };
            
            if (resizing) {
            const rawDx = (c.clientX - sx) / window.getGlobalScale();
            const rawDy = (c.clientY - sy) / window.getGlobalScale();
            let dx = rawDx;
            let dy = rawDy;
            const rotDeg = parseFloat(el.dataset.rotation) || 0;
            if (rotDeg !== 0) {
                const rotRad = rotDeg * Math.PI / 180;
                const cos = Math.cos(rotRad);
                const sin = Math.sin(rotRad);
                dx = rawDx * cos + rawDy * sin;
                dy = -rawDx * sin + rawDy * cos;
            }
            let newW = Math.max(20, iw + dx);
            let newH = Math.max(20, ih + dy);
            
            if (el.classList.contains('co-neon-block')) {
                const ratio = Math.min(newW / iw, newH / ih);
                const newIconSize = Math.max(10, Math.round(parseFloat(el.dataset.startIconSize) * ratio));
                const newTextSize = Math.max(5, Math.round(parseFloat(el.dataset.startTextSize) * ratio));
                const newPadding = Math.round(parseFloat(el.dataset.startPadding) * ratio);
                const newRadius = Math.round(parseFloat(el.dataset.startRadius) * ratio);
                const newBoxSize = Math.max(50, Math.round(parseFloat(el.dataset.startBoxSize) * ratio));

                el.dataset.coIconSize = newIconSize;
                el.dataset.coTextSize = newTextSize;
                el.dataset.coPadding = newPadding;
                el.dataset.coRadius = newRadius;
                el.dataset.coBoxSize = newBoxSize;
                
                if (typeof renderCalloutFromDataset === 'function') {
                    renderCalloutFromDataset(el);
                }
                
                if (typeof selectedCalloutEl !== 'undefined' && selectedCalloutEl === el) {
                    const is = document.getElementById('coIconSize');
                    if (is) { is.value = newIconSize; document.getElementById('coIconSizeVal').textContent = newIconSize + 'px'; }
                    const ts = document.getElementById('coTextSize');
                    if (ts) { ts.value = newTextSize; document.getElementById('coTextSizeVal').textContent = newTextSize + 'px'; }
                    const rd = document.getElementById('coRadius');
                    if (rd) { rd.value = newRadius; document.getElementById('coRadiusVal').textContent = newRadius + 'px'; }
                    const pd = document.getElementById('coPadding');
                    if (pd) { pd.value = newPadding; document.getElementById('coPaddingVal').textContent = newPadding + 'px'; }
                }
            } else if (el.classList.contains('custom-graphic-badge')) {
                let aspect = parseFloat(el.dataset.aspectRatio);
                if (!aspect || isNaN(aspect) || aspect <= 0) {
                    aspect = (iw > 0 && ih > 0) ? (iw / ih) : 1.0;
                }
                const ratio = (iw > 0) ? (newW / iw) : 1;
                const calcW = Math.max(20, Math.min(1920, Math.round(iw * ratio)));
                const calcH = Math.max(10, Math.round(calcW / aspect));
                el.style.width = calcW + 'px';
                el.style.height = calcH + 'px';
                if (window.CustomBadges && typeof window.CustomBadges._setSliderVal === 'function') {
                    window.CustomBadges._setSliderVal('cbgSizeSlider', 'cbgSizeVal', calcW, 'px');
                }
            } else {
                const isPureImage = (
                    el.id === 'elLogo' ||
                    el.classList.contains('sh-logo') ||
                    el.tagName === 'IMG' ||
                    el.dataset.type === 'qr' ||
                    (!!el.querySelector('img') && !el.classList.contains('canva-generated') && !el.classList.contains('editable-text') && !(el.innerText || '').trim())
                );
                if (isPureImage) {
                    el.style.width = newW + 'px';
                    el.style.height = 'auto';
                } else if (el.classList.contains('canva-panel')) {
                    el.style.width = newW + 'px';
                    el.style.height = newH + 'px';
                } else if (el.classList.contains('editable-text') || el.classList.contains('canvas-el') || el.classList.contains('cvi-item')) {
                    if (el.dataset.label === 'Özel Kutu') {
                        // Kutu serbest boyutlandırılır, yazı boyutu değişmez (Ratcheting / küçülme bug'ını çözer)
                        el.style.width = newW + 'px';
                        el.style.minHeight = newH + 'px';
                        el.style.height = 'auto';
                    } else if (el._dragStretchState && typeof window.applyStretchResizeFrame === 'function') {
                        window.applyStretchResizeFrame(el, el._dragStretchState, dx, dy, rotDeg, !!c.shiftKey);
                    } else {
                        // Köşegen projeksiyonu ile yazı + inline ikon orantılı büyür/küçülür
                        const diagLen = Math.hypot(iw, ih);
                        const proj = diagLen > 0.001 ? (dx * iw + dy * ih) / diagLen : 0;
                        const ratio = (diagLen > 0.001 && isFinite(proj)) ? Math.max(0.15, 1 + proj / diagLen) : ((iw > 0) ? (newW / iw) : 1);
                        newW = Math.max(20, Math.round(iw * ratio));
                        newH = Math.max(12, Math.round(ih * ratio));

                        const startFs = parseFloat(el.dataset.startFontSize) || 24;
                        const calcFs = startFs * ratio;
                        const newFontSize = Math.max(8, isFinite(calcFs) ? calcFs : startFs);
                        el.style.fontSize = newFontSize + 'px';

                        const prevW = Math.max(1, el.offsetWidth || parseFloat(el.style.width) || iw);
                        if (el.dataset.textWarpActive === 'true') {
                            el.style.width = newW + 'px';
                            const wImg = el.querySelector('.warped-text-img');
                            if (wImg) {
                                wImg.style.width = '100%';
                                wImg.style.height = 'auto';
                            }
                        } else if (el.dataset.dragHadFixedWidth === 'true') {
                            el.style.width = newW + 'px';
                        } else {
                            el.style.width = 'auto';
                        }
                        el.style.minHeight = '0px';
                        el.style.height = 'auto';
                        if (window.TextFreeCorner) {
                            if (el.dataset.textWarpActive === 'true' && typeof window.TextFreeCorner.syncScale === 'function') {
                                const cL = parseFloat(el.style.left) || el.offsetLeft || 0;
                                const cT = parseFloat(el.style.top) || el.offsetTop || 0;
                                window.TextFreeCorner.syncScale(el, prevW, newW, cL, cT, cL, cT);
                            } else if (typeof window.TextFreeCorner.syncBoxFromDom === 'function') {
                                window.TextFreeCorner.syncBoxFromDom(el);
                            }
                        }

                        if (typeof selectedEl !== 'undefined' && selectedEl === el) {
                            const fsInput = document.getElementById('elFontSize');
                            const fsVal = document.getElementById('elFontSizeVal');
                            if(fsInput) { fsInput.value = newFontSize; if(fsVal) fsVal.textContent = Math.round(newFontSize); }
                            const qSlider = document.getElementById('quickTextSizeSlider');
                            const qVal = document.getElementById('quickTextSizeVal');
                            if(qSlider) { qSlider.value = Math.round(newFontSize); if(qVal) qVal.textContent = Math.round(newFontSize) + 'px'; }
                        }
                    }
                } else {
                    el.style.width = newW + 'px';
                    el.style.height = newH + 'px';
                }
                if (typeof window.updateTextHandleLayout === 'function') {
                    window.updateTextHandleLayout(el);
                }
                
                if (typeof selectedEl !== 'undefined' && selectedEl === el) {
                    const wInput = document.getElementById('elWidth');
                    const wVal = document.getElementById('elWidthVal');
                    const hInput = document.getElementById('elHeight');
                    const hVal = document.getElementById('elHeightVal');
                    if(el._dragStretchState) {
                        // Serbest esnetmede yükseklik/genişlik slider'ları applyStretchResizeFrame tarafından zaten güncellendi
                    } else {
                        if(wInput) { wInput.value = newW; if(wVal) wVal.textContent = Math.round(newW) + 'px'; }
                        if(hInput && el.tagName !== 'IMG') { hInput.value = newH; if(hVal) hVal.textContent = Math.round(newH) + 'px'; }
                    }
                }
            }
            
            if (window.selectedElements && window.selectedElements.length > 1) {
                const ratio = Math.max(0.1, newW / (iw || 1));
                window.selectedElements.forEach(selEl => {
                    if (selEl !== el) {
                        const s_w = parseFloat(selEl.dataset.dragStartWidth) || selEl.offsetWidth;
                        const s_h = parseFloat(selEl.dataset.dragStartHeight) || selEl.offsetHeight;
                        selEl.style.width = Math.max(20, Math.round(s_w * ratio)) + 'px';
                        selEl.style.height = Math.max(20, Math.round(s_h * ratio)) + 'px';
                        
                        if (selEl.classList.contains('editable-text') || selEl.classList.contains('canvas-el')) {
                            const s_fs = parseFloat(selEl.dataset.dragStartFontSize) || 16;
                            selEl.style.fontSize = Math.max(8, Math.round(s_fs * ratio)) + 'px';
                        }
                    }
                });
            }

            // 🌟 Seçili 3D Ögeleri Orantılı Boyutlandır (Karma Çoklu Boyutlandırma)
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
                const sel3D = window.ThreeDGrouping.getSelected3DElements();
                if (sel3D && sel3D.length > 0) {
                    const ratio = Math.max(0.1, newW / (iw || 1));
                    sel3D.forEach(item => {
                        const startSx = item._dragStartScaleX !== undefined ? item._dragStartScaleX : 1.0;
                        const startSy = item._dragStartScaleY !== undefined ? item._dragStartScaleY : 1.0;
                        const startSz = item._dragStartScaleZ !== undefined ? item._dragStartScaleZ : 1.0;
                        item.scaleX = +(startSx * ratio).toFixed(3);
                        item.scaleY = +(startSy * ratio).toFixed(3);
                        item.scaleZ = +(startSz * ratio).toFixed(3);
                        if (window.ThreeDEngine && typeof window.ThreeDEngine.updateContentTransform === 'function') {
                            window.ThreeDEngine.updateContentTransform(item);
                        }
                    });
                    if (window.ThreeDEngine && typeof window.ThreeDEngine.requestRender === 'function') {
                        window.ThreeDEngine.requestRender();
                    }
                    if (typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                        window.ThreeDGrouping.updateSelectionVisuals();
                    }
                }
            }

            if (window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
                window.SaberEngine.updateTextSaberPositions();
            }
        } else {
            const deltaX = (c.clientX - sx) / window.getGlobalScale();
            const deltaY = (c.clientY - sy) / window.getGlobalScale();
            
            let newL = il + deltaX;
            let newT = it + deltaY;
            
            const curW = el._cachedDragW || el.offsetWidth;
            const curH = el._cachedDragH || el.offsetHeight;
            if (window.getSnapGuides && !multiSelectKey && !resizing) {
                const snap = window.getSnapGuides(newL + relOriginX + curW / 2, newT + relOriginY + curH / 2, el, false);
                newL = (snap.x - curW / 2) - relOriginX;
                newT = (snap.y - curH / 2) - relOriginY;
                if (window.drawSnapGuides) window.drawSnapGuides(snap.guides);
            }

            if (gpuTranslateMode) {
                lastGpuDx = newL - il;
                lastGpuDy = newT - it;
                const tStr = `translate3d(${lastGpuDx.toFixed(2)}px, ${lastGpuDy.toFixed(2)}px, 0)`;
                el.style.transform = dragBaseTransform ? `${tStr} ${dragBaseTransform}` : tStr;
                if (window.TextFreeCorner && typeof window.TextFreeCorner._onHostDragTranslate === 'function') {
                    window.TextFreeCorner._onHostDragTranslate(el, lastGpuDx, lastGpuDy);
                }
            } else {
                el.style.left = newL + 'px';
                el.style.top = newT + 'px';
                el.style.bottom = 'auto';
                el.style.right = 'auto';
                if (el.classList.contains('editable-draw')) {
                    el.dataset.baseLeft = newL;
                    el.dataset.baseTop = newT;
                }
                if (el.classList.contains('tb-image-frame')) {
                    el.classList.toggle('tools-below', (parseFloat(el.style.top) || el.offsetTop || 0) < 42);
                    if (window.Template3DFrame && typeof window.Template3DFrame.applyTransform === 'function') {
                        window.Template3DFrame.applyTransform(el);
                        if (typeof window.Template3DFrame.updateGizmoPosition === 'function') {
                            window.Template3DFrame.updateGizmoPosition(el);
                        }
                    }
                } else if (resizing) {
                    if (typeof window.syncElementTransform === 'function') {
                        window.syncElementTransform(el);
                    } else {
                        const rot = el.dataset.rotation || 0;
                        const scale = el.dataset.scale || 1;
                        el.style.transform = `rotate(${rot}deg) scale(${scale})`;
                    }
                }
            }
            
            const selectedOtherTargets = (window.selectedElements && window.selectedElements.length > 1 && window.selectedElements.includes(el))
                ? window.selectedElements
                : null;

            if (selectedOtherTargets) {
                selectedOtherTargets.forEach(selEl => {
                    if (selEl !== el) {
                        const s_il = parseFloat(selEl.dataset.dragStartX) || 0;
                        const s_it = parseFloat(selEl.dataset.dragStartY) || 0;
                        const s_newL = s_il + deltaX;
                        const s_newT = s_it + deltaY;
                        selEl.style.left = s_newL + 'px';
                        selEl.style.top = s_newT + 'px';
                        selEl.style.bottom = 'auto';
                        selEl.style.right = 'auto';
                        if (selEl.classList.contains('editable-draw')) {
                            selEl.dataset.baseLeft = s_newL;
                            selEl.dataset.baseTop = s_newT;
                        }
                        if (selEl.classList.contains('tb-image-frame')) {
                            if (window.Template3DFrame && typeof window.Template3DFrame.applyTransform === 'function') {
                                window.Template3DFrame.applyTransform(selEl);
                                if (typeof window.Template3DFrame.updateGizmoPosition === 'function') {
                                    window.Template3DFrame.updateGizmoPosition(selEl);
                                }
                            }
                        }
                    }
                });
            }

            // 🌟 3D Ögeleri 2D Sürükleme ile Eşzamanlı Taşı (Karma Çoklu Taşıma)
            const sel3DList = (cached3DTargets && cached3DTargets.length > 0) ? cached3DTargets : null;
            if (sel3DList && sel3DList.length > 0) {
                sel3DList.forEach(item => {
                    if (item._dragStartPosX !== undefined) {
                        const targetX = Math.round(item._dragStartPosX + deltaX);
                        const targetY = Math.round(item._dragStartPosY - deltaY);
                        if (window.ThreeDEngine && typeof window.ThreeDEngine.setElementPosition === 'function') {
                            window.ThreeDEngine.setElementPosition(item, targetX, targetY);
                        } else {
                            item.posX = targetX;
                            item.posY = targetY;
                            if (window.ThreeDEngine) {
                                if (typeof window.ThreeDEngine.updatePlaneTransform === 'function') window.ThreeDEngine.updatePlaneTransform(item);
                                if (typeof window.ThreeDEngine.updateContentTransform === 'function') window.ThreeDEngine.updateContentTransform(item);
                            }
                        }
                    }
                });
                if (window.ThreeDEngine && typeof window.ThreeDEngine.updateGizmoPositions === 'function') {
                    window.ThreeDEngine.updateGizmoPositions();
                }
                if (window.ThreeDEngine && typeof window.ThreeDEngine.requestRender === 'function') {
                    window.ThreeDEngine.requestRender();
                }
                if (typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
            }

            // ⚡ SABER NEON ANLIK SÜRÜKLEME SENKRONİZASYONU (Sıfır Gecikme - GPU Ticker Destekli)
            // Sürükleme anında DOM reflow yapmadan ve ana thread'i kilitlemeden (autoRender=false)
            // Pixi container koordinatları güncellenir; sıfır mikro-takılma ile 120 FPS akıcı render!
            if (window.SaberEngine && typeof window.SaberEngine.setSaberTransform === 'function') {
                const dragTargets = selectedOtherTargets || [el];
                
                dragTargets.forEach(tEl => {
                    if (tEl.classList.contains('editable-draw')) {
                        const pObj = tEl._dragPObj || ((typeof drawPaths !== 'undefined')
                            ? drawPaths.find(p => p.el === tEl || (p.id && p.id === tEl.dataset.pathId) || (tEl.dataset.pathIndex !== undefined && drawPaths[parseInt(tEl.dataset.pathIndex)] === p))
                            : null);
                        
                        if (pObj && pObj.hasSaber) {
                            if (!pObj.saberRef && typeof window.applySaberToPath === 'function') {
                                const pIdx = (typeof drawPaths !== 'undefined') ? drawPaths.indexOf(pObj) : -1;
                                if (pIdx >= 0) pObj.saberRef = window.applySaberToPath(pIdx, pObj.saberOptions || window.saberState);
                            }
                            if (pObj.saberRef) {
                                const startX = (tEl.dataset.dragStartX !== undefined && !isNaN(parseFloat(tEl.dataset.dragStartX)))
                                    ? parseFloat(tEl.dataset.dragStartX)
                                    : (tEl === el ? il : (parseFloat(tEl.dataset.baseLeft) || 0));
                                const startY = (tEl.dataset.dragStartY !== undefined && !isNaN(parseFloat(tEl.dataset.dragStartY)))
                                    ? parseFloat(tEl.dataset.dragStartY)
                                    : (tEl === el ? it : (parseFloat(tEl.dataset.baseTop) || 0));
                                
                                const curL = (tEl === el ? newL : (parseFloat(tEl.dataset.dragStartX || 0) + deltaX));
                                const curT = (tEl === el ? newT : (parseFloat(tEl.dataset.dragStartY || 0) + deltaY));
                                const dX = curL - startX;
                                const dY = curT - startY;

                                const rot = (pObj.rotation !== undefined) ? pObj.rotation : (parseFloat(tEl.dataset.rotation) || 0);
                                const baseW = parseFloat(tEl.dataset.baseWidth) || tEl.offsetWidth || 0;
                                const baseH = parseFloat(tEl.dataset.baseHeight) || tEl.offsetHeight || 0;
                                const origCx = startX + baseW / 2;
                                const origCy = startY + baseH / 2;

                                const startSaberScale = (tEl._dragStartSaberScale !== undefined) ? tEl._dragStartSaberScale : (pObj.saberRef.scale || 1);
                                const startSaberX = (tEl._dragStartSaberX !== undefined) ? tEl._dragStartSaberX : ((pObj.saberRef.dx !== undefined) ? pObj.saberRef.dx : 0);
                                const startSaberY = (tEl._dragStartSaberY !== undefined) ? tEl._dragStartSaberY : ((pObj.saberRef.dy !== undefined) ? pObj.saberRef.dy : 0);

                                window.SaberEngine.setSaberTransform(
                                    pObj.saberRef,
                                    startSaberScale,
                                    startSaberX + dX,
                                    startSaberY + dY,
                                    false,
                                    rot,
                                    origCx,
                                    origCy
                                );
                            }
                        }
                    }
                });
                
                if (hasAnyNeonTextInDrag && window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
                    window.SaberEngine.updateTextSaberPositions();
                }
                if (hasSaberInDrag || hasAnyNeonTextInDrag) {
                    const sApp = typeof window.SaberEngine.getApp === 'function' ? window.SaberEngine.getApp() : null;
                    if (sApp && sApp.renderer && sApp.stage && (!sApp.ticker || !sApp.ticker.started)) {
                        try { sApp.renderer.render(sApp.stage); } catch(e) {}
                    }
                }
            }
        }
        });
    }
    function up(){
        if (window.clearSnapGuides) window.clearSnapGuides();
        if(!dragging && !resizing)return;

        if (gpuTranslateMode) {
            el.style.transform = rawBaseTransform;
            el.style.willChange = '';
            el.style.cursor = '';
            delete el._gpuTranslateActive;
            if (moved) {
                const finalDx = lastGpuDx;
                const finalDy = lastGpuDy;
                if (moveRAF) {
                    cancelAnimationFrame(moveRAF);
                    moveRAF = null;
                    const c = { clientX: lastClientX, clientY: lastClientY };
                    const deltaX = (c.clientX - sx) / window.getGlobalScale();
                    const deltaY = (c.clientY - sy) / window.getGlobalScale();
                    let newL = il + deltaX;
                    let newT = it + deltaY;
                    if (window.getSnapGuides && !multiSelectKey && !resizing) {
                        const snap = window.getSnapGuides(newL + relOriginX + (el._cachedDragW || el.offsetWidth)/2, newT + relOriginY + (el._cachedDragH || el.offsetHeight)/2, el, false);
                        newL = (snap.x - (el._cachedDragW || el.offsetWidth)/2) - relOriginX;
                        newT = (snap.y - (el._cachedDragH || el.offsetHeight)/2) - relOriginY;
                    }
                    el.style.left = newL + 'px';
                    el.style.top = newT + 'px';
                    el.style.bottom = 'auto';
                    el.style.right = 'auto';
                    if (window.TextFreeCorner && typeof window.TextFreeCorner._onHostDragCommit === 'function') {
                        window.TextFreeCorner._onHostDragCommit(el, newL - il, newT - it);
                    }
                } else {
                    el.style.left = (il + finalDx) + 'px';
                    el.style.top = (it + finalDy) + 'px';
                    el.style.bottom = 'auto';
                    el.style.right = 'auto';
                    if (window.TextFreeCorner && typeof window.TextFreeCorner._onHostDragCommit === 'function') {
                        window.TextFreeCorner._onHostDragCommit(el, finalDx, finalDy);
                    }
                }
            } else if (moveRAF) {
                cancelAnimationFrame(moveRAF);
                moveRAF = null;
            }
            gpuTranslateMode = false;
        }

        if (moveRAF) {
            cancelAnimationFrame(moveRAF);
            moveRAF = null;
            if (dragging && !resizing) {
                const c = { clientX: lastClientX, clientY: lastClientY };
                const deltaX = (c.clientX - sx) / window.getGlobalScale();
                const deltaY = (c.clientY - sy) / window.getGlobalScale();
                let newL = il + deltaX;
                let newT = it + deltaY;
                if (window.getSnapGuides && !multiSelectKey && !resizing) {
                    const snap = window.getSnapGuides(newL + relOriginX + (el.offsetWidth)/2, newT + relOriginY + (el.offsetHeight)/2, el, false);
                    newL = (snap.x - (el.offsetWidth)/2) - relOriginX;
                    newT = (snap.y - (el.offsetHeight)/2) - relOriginY;
                }
                el.style.left = newL + 'px';
                el.style.top = newT + 'px';
                el.style.bottom = 'auto';
                el.style.right = 'auto';
                if (el.classList.contains('tb-image-frame')) {
                    el.classList.toggle('tools-below', (parseFloat(el.style.top) || el.offsetTop || 0) < 42);
                    if (window.Template3DFrame && typeof window.Template3DFrame.applyTransform === 'function') {
                        window.Template3DFrame.applyTransform(el);
                        if (typeof window.Template3DFrame.updateGizmoPosition === 'function') {
                            window.Template3DFrame.updateGizmoPosition(el);
                        }
                    }
                }
                if (el.classList.contains('editable-draw')) {
                    el.dataset.baseLeft = newL;
                    el.dataset.baseTop = newT;
                }
                if (window.selectedElements && window.selectedElements.length > 1 && window.selectedElements.includes(el)) {
                    window.selectedElements.forEach(selEl => {
                        if (selEl !== el) {
                            const s_il = parseFloat(selEl.dataset.dragStartX) || 0;
                            const s_it = parseFloat(selEl.dataset.dragStartY) || 0;
                            const s_newL = s_il + deltaX;
                            const s_newT = s_it + deltaY;
                            selEl.style.left = s_newL + 'px';
                            selEl.style.top = s_newT + 'px';
                            selEl.style.bottom = 'auto';
                            selEl.style.right = 'auto';
                            if (selEl.classList.contains('editable-draw')) {
                                selEl.dataset.baseLeft = s_newL;
                                selEl.dataset.baseTop = s_newT;
                            }
                            if (selEl.classList.contains('tb-image-frame')) {
                                if (window.Template3DFrame && typeof window.Template3DFrame.applyTransform === 'function') {
                                    window.Template3DFrame.applyTransform(selEl);
                                    if (typeof window.Template3DFrame.updateGizmoPosition === 'function') {
                                        window.Template3DFrame.updateGizmoPosition(selEl);
                                    }
                                }
                            }
                        }
                    });
                }
            }
        }

        const wasResizingDrag = resizing;
        dragging=false;
        resizing=false;
        if (el) el._dragStretchState = null;
        if (wasResizingDrag && el && el.dataset && el.dataset.textWarpActive === 'true' && window.TextProTools && typeof window.TextProTools.rerenderTextWarp === 'function') {
            window.TextProTools.rerenderTextWarp(el);
        }
        el.classList.remove('dragging');
        if ((hasAnyNeonTextInDrag || wasResizingDrag) && window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
            window.SaberEngine.updateTextSaberPositions();
        }
        const clickDuration=Date.now()-downTime;
        if (moved) {
            el._justDragged = true;
            setTimeout(() => { delete el._justDragged; }, 150);

            // Sürükleme (drag) bir tıklama eylemi değildir; drag sonrasında browser'ın üretebileceği
            // yapay 'click' olayını yakalayıp yutalım ki alt bileşenler (input, placeholder vb.) yanlışlıkla tetiklenmesin
            const blockResidualClick = (ev) => {
                ev.stopPropagation();
                ev.stopImmediatePropagation();
                ev.preventDefault();
            };
            window.addEventListener('click', blockResidualClick, { capture: true, once: true });
            setTimeout(() => {
                window.removeEventListener('click', blockResidualClick, { capture: true });
            }, 100);
        }
        if(!moved && (typeof drawMode === 'undefined' || drawMode==='off' || drawMode === null)) {
            try {
                if (multiSelectKey && wasSelected) {
                    // Shift/Ctrl+Click ile zaten seçili ögeye tıklandı -> seçimden çıkar (toggle)
                    if (window.selectedElements && window.selectedElements.includes(el)) {
                        const idx = window.selectedElements.indexOf(el);
                        if (idx > -1) window.selectedElements.splice(idx, 1);
                        el.classList.remove('el-selected');
                        if (el.classList.contains('editable-draw')) {
                            el.style.outline = 'none';
                            el.style.outlineOffset = '0px';
                        }
                        if (window.selectedElements.length === 0) {
                            if (typeof deselectAll === 'function') deselectAll();
                        } else {
                            window.selectedEl = window.selectedElements[window.selectedElements.length - 1];
                            if (typeof updateGroupUI === 'function') updateGroupUI();
                            if (typeof window.updateMultiSelectUI === 'function') window.updateMultiSelectUI();
                        }
                    }
                } else if (!multiSelectKey && window.selectedElements && window.selectedElements.length > 1) {
                    // Çoklu seçim varken tek bir ögeye düz tıklandı -> yalnızca o ögeyi seç
                    if (typeof selectElement === 'function') {
                        selectElement(el, false, true);
                    }
                } else if (!multiSelectKey && (!window.selectedElements || window.selectedElements.length <= 1)) {
                    if (typeof selectElement === 'function') {
                        selectElement(el, false, true);
                    }
                }
            } catch (upSelErr) {
                console.warn('[Drag] up selection hatası:', upSelErr);
            }
        }
            
            // --- ADDED LOGIC FOR DRAWING STICKINESS AFTER DRAG ---
            const targets = (window.selectedElements && window.selectedElements.length > 0 && window.selectedElements.includes(el))
                ? window.selectedElements
                : [el];

            if (moved) {
                let photoRefUpdated = false;
                let currentRef = typeof window.getCurrentPhotoState === 'function' ? window.getCurrentPhotoState() : null;
                
                targets.forEach(selEl => {
                    if (selEl.classList.contains('editable-draw')) {
                        const pathObj = (typeof drawPaths !== 'undefined') ? drawPaths.find(p => p.el === selEl || (p.id && p.id === selEl.dataset.pathId) || (selEl.dataset.pathIndex !== undefined && drawPaths[parseInt(selEl.dataset.pathIndex)] === p)) : null;
                        if (pathObj && pathObj.el !== selEl) {
                            pathObj.el = selEl;
                        }
                        
                        const startDragX = (selEl.dataset.dragStartX !== undefined && !isNaN(parseFloat(selEl.dataset.dragStartX))) ? parseFloat(selEl.dataset.dragStartX) : (parseFloat(selEl.dataset.baseLeft) || 0);
                        const startDragY = (selEl.dataset.dragStartY !== undefined && !isNaN(parseFloat(selEl.dataset.dragStartY))) ? parseFloat(selEl.dataset.dragStartY) : (parseFloat(selEl.dataset.baseTop) || 0);
                        const newScreenL = parseFloat(selEl.style.left) || 0;
                        const newScreenT = parseFloat(selEl.style.top) || 0;
                        const screenDeltaL = newScreenL - startDragX;
                        const screenDeltaT = newScreenT - startDragY;

                        let tParams = null;
                        if (pathObj && pathObj.photoRef && typeof window.calculateTransformParams === 'function') {
                            const currObj = currentRef || (typeof window.getCurrentPhotoState === 'function' ? window.getCurrentPhotoState() : null);
                            if (currObj) {
                                tParams = window.calculateTransformParams(pathObj.photoRef, currObj);
                            }
                        }
                        const tScale = (tParams && tParams.scale) ? tParams.scale : 1;
                        const tDx = (tParams && tParams.dx !== undefined) ? tParams.dx : 0;
                        const tDy = (tParams && tParams.dy !== undefined) ? tParams.dy : 0;

                        selEl.dataset.baseLeft = newScreenL;
                        selEl.dataset.baseTop = newScreenT;
                        selEl.dataset.dragStartX = newScreenL;
                        selEl.dataset.dragStartY = newScreenT;
                        selEl.dataset.baseWidth = parseFloat(selEl.style.width) || selEl.offsetWidth;
                        selEl.dataset.baseHeight = parseFloat(selEl.style.height) || selEl.offsetHeight;

                        if (pathObj && (screenDeltaL !== 0 || screenDeltaT !== 0 || (tParams && (tDx !== 0 || tDy !== 0 || tScale !== 1)))) {
                            if (pathObj.points && Array.isArray(pathObj.points)) {
                                pathObj.points.forEach(pt => {
                                    pt.x = (pt.x * tScale + tDx) + screenDeltaL;
                                    pt.y = (pt.y * tScale + tDy) + screenDeltaT;
                                    if (pt.cpIn) {
                                        pt.cpIn.x = (pt.cpIn.x * tScale + tDx) + screenDeltaL;
                                        pt.cpIn.y = (pt.cpIn.y * tScale + tDy) + screenDeltaT;
                                    }
                                    if (pt.cpOut) {
                                        pt.cpOut.x = (pt.cpOut.x * tScale + tDx) + screenDeltaL;
                                        pt.cpOut.y = (pt.cpOut.y * tScale + tDy) + screenDeltaT;
                                    }
                                });
                            }
                            if (typeof pathObj.x1 !== 'undefined') {
                                pathObj.x1 = (pathObj.x1 * tScale + tDx) + screenDeltaL;
                                pathObj.y1 = (pathObj.y1 * tScale + tDy) + screenDeltaT;
                                pathObj.x2 = (pathObj.x2 * tScale + tDx) + screenDeltaL;
                                pathObj.y2 = (pathObj.y2 * tScale + tDy) + screenDeltaT;
                            }
                        }

                        if (pathObj && currentRef) {
                            pathObj.photoRef = currentRef;
                            photoRefUpdated = true;
                        }

                        // Sync originalDrawState to prevent any subsequent cancelDrawEdit from snapping back
                        if (pathObj && typeof originalDrawState !== 'undefined' && originalDrawState && typeof editingDrawIndex !== 'undefined' && editingDrawIndex >= 0) {
                            if (drawPaths[editingDrawIndex] === pathObj) {
                                const backup = { ...pathObj };
                                delete backup.saberRef;
                                delete backup.el;
                                delete backup.photoRef;
                                try {
                                    originalDrawState = JSON.parse(JSON.stringify(backup));
                                    originalDrawState.photoRef = pathObj.photoRef;
                                } catch(e) {
                                    originalDrawState = backup;
                                }
                                originalDrawState.hasSaber = pathObj.hasSaber;
                                if (pathObj.saberOptions) {
                                    try {
                                        originalDrawState.saberOptions = JSON.parse(JSON.stringify(pathObj.saberOptions, (k, v) => (k === 'el' || k === 'saberRef' || k === 'graphics' || k === 'parent') ? undefined : v));
                                    } catch(e) {
                                        originalDrawState.saberOptions = Object.assign({}, pathObj.saberOptions);
                                    }
                                }
                                originalDrawState.el = pathObj.el;
                                originalDrawState.saberRef = pathObj.saberRef;
                            }
                        }
                    }
                });
                if (photoRefUpdated && typeof updateDrawHistory === 'function') {
                    updateDrawHistory();
                }
            }
            if (moved && typeof window.recordHistory === 'function') {
                window.recordHistory('Nesne taşındı/boyutlandırıldı');
            }
            if (moved && typeof drawPaths !== 'undefined' && window.applySaberToPath) {
                targets.forEach(selEl => {
                    const pIdx = drawPaths.findIndex(p => p.el === selEl);
                    if (pIdx > -1 && drawPaths[pIdx].hasSaber) {
                        window.applySaberToPath(pIdx, drawPaths[pIdx].saberOptions || window.saberState);
                    }
                });
            }
            if (moved && typeof redrawAll === 'function') {
                redrawAll();
            }

            // ⚡ Drag sırasında açılan geçici Pixi Ticker'ı durdur ve temizle
            const sApp = window.SaberEngine && typeof window.SaberEngine.getApp === 'function' ? window.SaberEngine.getApp() : null;
            if (sApp && sApp._dragStartedTicker) {
                sApp._dragStartedTicker = false;
                const isAnimActive = (typeof window.isSaberAnimationActive === 'function')
                    ? window.isSaberAnimationActive()
                    : document.body.classList.contains('saber-animation-active');
                if (!isAnimActive && sApp.ticker && sApp.ticker.started) {
                    sApp.ticker.stop();
                    if (sApp.renderer && sApp.stage) {
                        try { sApp.renderer.render(sApp.stage); } catch(e) {}
                    }
                }
            }
            targets.forEach(selEl => {
                delete selEl._dragStartSaberX;
                delete selEl._dragStartSaberY;
                delete selEl._dragStartSaberScale;
                delete selEl._cachedDragW;
                delete selEl._cachedDragH;
                delete selEl._dragPObj;
            });

            // 🏷️ Firma logosu tuvalde taşındığında veya boyutlandırıldığında filigran konumunu 'custom' (Tuvaldeki Konum) yap
            if (moved) {
                const targetLogo = (el && el.id === 'elLogo') ? el : (targets && targets.find(t => t && t.id === 'elLogo')) || (el && el.closest ? el.closest('#elLogo') : null);
                if (targetLogo && window.PhotoStagingArchive) {
                    if (typeof window.PhotoStagingArchive.onCanvasLogoMoved === 'function') {
                        window.PhotoStagingArchive.onCanvasLogoMoved(targetLogo);
                    } else {
                        window.PhotoStagingArchive.watermarkOptions.position = 'custom';
                        const posSel = document.getElementById('watermarkPosSelect');
                        if (posSel) posSel.value = 'custom';

                        const cc = document.getElementById('canvas-container');
                        const ccW = cc ? (parseInt(cc.style.width) || cc.offsetWidth || 1920) : 1920;
                        if (targetLogo.offsetWidth && ccW > 0) {
                            const calculatedScale = Math.round((targetLogo.offsetWidth / ccW) * 100);
                            if (calculatedScale >= 5 && calculatedScale <= 50) {
                                window.PhotoStagingArchive.watermarkOptions.scale = calculatedScale;
                                const scaleSlider = document.getElementById('wmScaleSlider');
                                const scaleVal = document.getElementById('wmScaleVal');
                                if (scaleSlider) scaleSlider.value = calculatedScale;
                                if (scaleVal) scaleVal.textContent = calculatedScale + '%';
                            }
                        }
                    }
                }
            }

            if (moved && el && el.classList && el.classList.contains('custom-graphic-badge')) {
                let aspect = parseFloat(el.dataset.aspectRatio) || 1.0;
                const curW = parseInt(el.style.width) || el.offsetWidth || 180;
                const curH = Math.max(10, Math.round(curW / aspect));
                el.style.width = curW + 'px';
                el.style.height = curH + 'px';
            }

            // 🌟 3D Ögelerin sürükleme geçici değerlerini temizle ve senkronize et
            let sel3DUp = (cached3DTargets && cached3DTargets.length > 0) ? cached3DTargets : [];
            if (sel3DUp.length === 0 && window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
                sel3DUp = window.ThreeDGrouping.getSelected3DElements() || [];
            }
            if (sel3DUp.length === 0 && window.ThreeDEngine && (
                (typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) ||
                (typeof window.ThreeDEngine.getSelected === 'function' && window.ThreeDEngine.getSelected())
            )) {
                const active3D = (typeof window.ThreeDEngine.getActiveElement === 'function') ? window.ThreeDEngine.getActiveElement() : null;
                if (active3D) sel3DUp = [active3D];
            }
            if (sel3DUp && sel3DUp.length > 0) {
                sel3DUp.forEach(item => {
                    delete item._dragStartPosX;
                    delete item._dragStartPosY;
                    delete item._dragStartScaleX;
                    delete item._dragStartScaleY;
                    delete item._dragStartScaleZ;
                });
                if (moved) {
                    if (window.ThreeDEngine && typeof window.ThreeDEngine.syncControlsUI === 'function') {
                        window.ThreeDEngine.syncControlsUI();
                    }
                    if (window.ThreeDEngine && typeof window.ThreeDEngine.notifyExternalUpdates === 'function') {
                        window.ThreeDEngine.notifyExternalUpdates(true);
                    }
                }
                cached3DTargets = [];
            }

            if (moved) {
                window._suppressOutsideDeselectUntil = Date.now() + 700;
            }
            document.removeEventListener('mousemove', move);
            document.removeEventListener('touchmove', move);
            document.removeEventListener('mouseup', up);
            document.removeEventListener('touchend', up);
            document.removeEventListener('touchcancel', up);
    }
    el.addEventListener('mousedown', down);
    el.addEventListener('touchstart', down, {passive:false});
}

window.selectedElements = window.selectedElements || [];
var selectedEl = null;
window.selectedEl = null;
function selectElement(el, isMulti = false, noTabSwitch = false, openSettings = 'auto', skipScroll = false){
    if (!el) return;
    // ⚡ 2D bir öge tekil seçildiğinde 3D seçimini ve panelini hemen kapat
    if (!isMulti && window.ThreeDEngine && typeof window.ThreeDEngine.setSelected === 'function') {
        window.ThreeDEngine.setSelected(false, { silent: true, autoUnlockPhoto: false });
    }
    if (el.classList && !el.classList.contains('custom-text-el') && !el.classList.contains('custom-text-box') && !el.classList.contains('editable-draw') && el.closest && el.closest('.editable-draw')) {
        el = el.closest('.editable-draw');
    }
    /* dedicated handling for template image frames */
    if (el && el.classList && el.classList.contains('tb-image-frame')) {
        if (!isMulti) {
            deselectAll(el);
            window.selectedElements = [el];
            selectedEl = el;
            window.selectedEl = el;
            el.classList.add('selected', 'el-selected');
            if (!noTabSwitch && (openSettings === true || window.isLongPressOpen) && typeof switchTab === 'function') switchTab('create-template');
            if (window.TemplateBuilder && typeof window.TemplateBuilder.selectFrame === 'function') {
                window.TemplateBuilder.selectFrame(el, skipScroll ? { skipScroll: true } : undefined);
            }
            if (document.getElementById('noSelMsg')) document.getElementById('noSelMsg').style.display = 'none';
            if (document.getElementById('elSettings')) document.getElementById('elSettings').style.display = 'none';
            if (typeof window.updateDockContextUI === 'function') window.updateDockContextUI(el);
            if (typeof window.updateMultiSelectUI === 'function') window.updateMultiSelectUI();
            return;
        } else {
            const isAlready = window.selectedElements.includes(el);
            if (isAlready) {
                const idx = window.selectedElements.indexOf(el);
                if (idx > -1) window.selectedElements.splice(idx, 1);
                el.classList.remove('selected', 'el-selected');
            } else {
                window.selectedElements.push(el);
                el.classList.add('selected', 'el-selected');
            }
            selectedEl = window.selectedElements.length > 0 ? window.selectedElements[window.selectedElements.length - 1] : null;
            window.selectedEl = selectedEl;
            if (window.selectedElements.length === 0) {
                deselectAll();
            } else {
                if (window.TemplateBuilder) {
                    const lastFrame = (selectedEl && selectedEl.classList && selectedEl.classList.contains('tb-image-frame'))
                        ? selectedEl
                        : [...window.selectedElements].reverse().find(f => f && f.classList && f.classList.contains('tb-image-frame')) || null;
                    window.TemplateBuilder.selectedFrame = lastFrame;
                    if (lastFrame && typeof window.TemplateBuilder.syncSettingsPanelWithFrame === 'function') {
                        window.TemplateBuilder.syncSettingsPanelWithFrame(lastFrame);
                    }
                    if (typeof window.TemplateBuilder.updateDockControls === 'function') {
                        window.TemplateBuilder.updateDockControls(!!lastFrame);
                    }
                }
                if (typeof updateGroupUI === 'function') updateGroupUI();
                if (typeof window.updateMultiSelectUI === 'function') window.updateMultiSelectUI();
                if (typeof window.updateDockContextUI === 'function') window.updateDockContextUI(selectedEl);
            }
            return;
        }
    }

    
    const groupId = el.dataset.groupId;
    if(groupId && !isMulti) {
        deselectAll();
        window.selectedElements = Array.from(document.querySelectorAll(`[data-group-id="${groupId}"]`));
        window.selectedElements.forEach(e => e.classList.add('el-selected'));
        selectedEl = el;
        window.selectedEl = el;
    } else if (groupId && isMulti) {
        const groupEls = Array.from(document.querySelectorAll(`[data-group-id="${groupId}"]`));
        const adding = !window.selectedElements.includes(el);
        groupEls.forEach(e => {
            if (adding) {
                if(!window.selectedElements.includes(e)) {
                    window.selectedElements.push(e);
                    e.classList.add('el-selected');
                }
            } else {
                const idx = window.selectedElements.indexOf(e);
                if(idx > -1) window.selectedElements.splice(idx, 1);
                e.classList.remove('el-selected');
            }
        });
        selectedEl = window.selectedElements.length > 0 ? window.selectedElements[window.selectedElements.length - 1] : null;
        window.selectedEl = selectedEl;
        if(window.selectedElements.length === 0) deselectAll();
    } else if(isMulti) {
        if(!window.selectedElements.includes(el)) {
            window.selectedElements.push(el);
            el.classList.add('el-selected');
        }
        selectedEl = window.selectedElements[window.selectedElements.length - 1]; // last one selected is primary
        window.selectedEl = selectedEl;
    } else {
        window._suppressDockDeselect = true;
        try { deselectAll(); } finally { window._suppressDockDeselect = false; }
        window.selectedElements = [el];
        selectedEl=el;
        window.selectedEl = el;
        el.classList.add('el-selected');
    }
    
    // Restore visuals for all selected callouts
    if (window.selectedElements && window.selectedElements.length > 0) {
        window.selectedElements.forEach(selEl => {
            const isCallout = selEl.classList.contains('co-neon-block') || selEl.classList.contains('callout-wrap') || selEl.classList.contains('svg-callout') || selEl.classList.contains('shape-el') || selEl.classList.contains('editable-text') || selEl.classList.contains('brand-element');
            if (isCallout && selEl.dataset.locked !== 'true') {
                if(selEl.classList.contains('co-neon-block') || selEl.classList.contains('shape-el') || selEl.classList.contains('editable-text') || selEl.classList.contains('brand-element')) {
                    selEl.style.outline = '1px dashed rgba(255,255,255,0.4)';
                } 
                
                const ctl = selEl.querySelector('.callout-controls');
                const res = selEl.querySelector('.callout-resizer');
                const rot = selEl.querySelector('.callout-rotator');
                const lk = selEl.querySelector('.callout-lock-btn');
                const brd = selEl.querySelector('.callout-select-border');
                const hw = selEl.querySelector('.callout-handle-width');
                const hl = selEl.querySelector('.callout-handle-length');
                const tipH = selEl.querySelector('.dco-tip-handle');
                const isSingleCallout = (window.selectedElements && window.selectedElements.length === 1);
                if(ctl && !selEl.classList.contains('shape-el')) ctl.style.display = isSingleCallout ? 'flex' : 'none';
                if(res && !selEl.classList.contains('shape-el')) res.style.display = isSingleCallout ? 'flex' : 'none';
                if(rot && !selEl.classList.contains('shape-el')) rot.style.display = isSingleCallout ? 'flex' : 'none';
                if(lk && !selEl.classList.contains('shape-el')) lk.style.display = isSingleCallout ? 'flex' : 'none';
                if(brd) brd.style.display = 'block';
                if(hw && !selEl.classList.contains('shape-el')) hw.style.display = isSingleCallout ? 'flex' : 'none';
                if(hl && !selEl.classList.contains('shape-el')) hl.style.display = isSingleCallout ? 'flex' : 'none';
                if(tipH) tipH.style.display = (isSingleCallout && selEl.dataset.dcoLeaderStyle !== 'none') ? 'flex' : 'none';
            }
            if (selEl.classList.contains('editable-draw') && selEl.dataset.locked !== 'true') {
                const isNeon = selEl.classList.contains('neon-active') || selEl.dataset.saberActive === 'true';
                selEl.style.outline = isNeon ? '2px dashed #38bdf8' : '2px dashed #0284c7';
                selEl.style.outlineOffset = isNeon ? '6px' : '4px';
                selEl.style.borderRadius = '4px';
            }
        });
    }

    // Check if grouping is active or can be activated
    if(typeof updateGroupUI === 'function') updateGroupUI();
    if(typeof window.updateMultiSelectUI === 'function') window.updateMultiSelectUI();
    
    if(el.classList.contains('shape-el')) {
        const isMobile = typeof window.isMobileDevice === 'function' ? window.isMobileDevice() : window.innerWidth <= 768;
        if (!noTabSwitch && (openSettings === true || window.isLongPressOpen)) {
            if(typeof switchTab === 'function') switchTab('shapes');
        }
        if(!isMulti && typeof window.loadShapeSettings === 'function') window.loadShapeSettings(el);
    }

    
    const isDrawEl = el && el.classList && (
        el.classList.contains('editable-draw') ||
        (el.closest && el.closest('.editable-draw'))
    );

    if(isDrawEl && !el.classList.contains('custom-text-el') && !el.classList.contains('custom-text-box')) {
        const drawEl = el.classList.contains('editable-draw') ? el : el.closest('.editable-draw');
        el = drawEl;
        const isMobile = typeof window.isMobileDevice === 'function' ? window.isMobileDevice() : window.innerWidth <= 768;
        // noTabSwitch true ise (örn. Katmanlar panelinden tıklanmışsa) sekme değiştirme
        if (!noTabSwitch && (openSettings === true || window.isLongPressOpen)) {
            if(typeof switchTab === 'function') switchTab('draw');
        }
        if(!isMulti && typeof loadDrawSettings === 'function') {
            try { loadDrawSettings(el); } catch(e) {}
        }
        if(!isMulti && (!window.selectedElements || window.selectedElements.length <= 1)) {
            if(typeof showVertexHandles === 'function') {
                try { showVertexHandles(el); } catch(e) {}
            }
        } else {
            if(typeof hideVertexHandles === 'function') {
                try { hideVertexHandles(); } catch(e) {}
            }
            if (typeof window.saveDrawEdit === 'function' && typeof editingDrawIndex !== 'undefined' && editingDrawIndex >= 0) {
                try { window.saveDrawEdit(); } catch(e) {}
            } else if (typeof saveDrawEdit === 'function' && typeof editingDrawIndex !== 'undefined' && editingDrawIndex >= 0) {
                try { saveDrawEdit(); } catch(e) {}
            }
        }
        
        // Çizim sekmesinde o çizimi aktif et (yalnızca tekli seçimdeyken; çoklu seçimde multiSelectUI koordine eder)
        if (typeof drawPaths !== 'undefined' && !isMulti) {
            const idx = drawPaths.findIndex(p => p.el === el || (p.id && el.dataset && p.id === el.dataset.pathId) || (p.el && el && (p.el === el || p.el.contains(el) || el.contains(p.el))));
            if (idx > -1) {
                try {
                    if (typeof window.startDrawEdit === 'function') {
                        window.startDrawEdit(idx, true, false);
                    } else if (typeof startDrawEdit === 'function') {
                        startDrawEdit(idx, true, false);
                    }
                } catch(e) { console.warn('startDrawEdit hatası:', e); }
            }
        }
        if (!isMulti) {
            if (typeof updateDrawHistory === 'function') {
                try { updateDrawHistory(); } catch(e) {}
            }
            if (typeof renderLayers === 'function') {
                try { renderLayers(); } catch(e) {}
            }
        }
    }
    const elSettings = document.getElementById('elSettings');
    const accDetails = document.getElementById('accordionDetailsEdit');

    const isCustomBadge = el && (
        (el.classList && el.classList.contains('custom-graphic-badge')) ||
        (el.closest && el.closest('.custom-graphic-badge'))
    );
    const isCalloutEl = !isCustomBadge && (
        (typeof isCalloutOrBadgeElement === 'function' && isCalloutOrBadgeElement(el)) ||
        (typeof window.isCalloutOrBadgeElement === 'function' && window.isCalloutOrBadgeElement(el)) ||
        (el.closest && (el.closest('.callout-wrap') || el.closest('.callout-item') || el.closest('.svg-callout') || el.closest('.co-neon-block'))) ||
        (el.classList && (el.classList.contains('callout-wrap') || el.classList.contains('callout-item') || el.classList.contains('co-neon-block') || el.classList.contains('svg-callout')))
    );
    const isIconEl = !isDrawEl && !isCalloutEl && !isCustomBadge && el && el.classList && (
        el.classList.contains('added-icon') ||
        el.classList.contains('is-svg-icon') ||
        el.classList.contains('canvas-icon')
    );

    const isMultiSelectionNow = Array.isArray(window.selectedElements) && window.selectedElements.length > 1;
    if(document.getElementById('noSelMsg')) document.getElementById('noSelMsg').style.display='none';
    if(accDetails) {
        accDetails.style.display = (isMultiSelectionNow || isCalloutEl || isIconEl || isCustomBadge) ? 'none' : 'block';
        accDetails.open = !isMultiSelectionNow && (openSettings === 'details');
    }
    if(elSettings) {
        elSettings.style.display = (isMultiSelectionNow || isCalloutEl || isIconEl || isCustomBadge) ? 'none' : 'block';
        elSettings.open = !isMultiSelectionNow && (openSettings === true);
    }
    if(isIconEl && typeof window.loadIconSettings === 'function') {
        window.loadIconSettings(el);
    }
    if (isCustomBadge && !isMulti) {
        if (!noTabSwitch && (openSettings === true || window.isLongPressOpen)) {
            if (typeof switchTab === 'function') switchTab('callout');
        }
        const bWrap = el.classList.contains('custom-graphic-badge') ? el : el.closest('.custom-graphic-badge');
        if (window.CustomBadges && typeof window.CustomBadges.selectBadge === 'function') {
            window.CustomBadges.selectBadge(bWrap);
        }
        // Hazır rozet (callout) ayarlarını kesinlikle gizle/kapat
        const cp = document.getElementById('calloutSettingsPanel');
        if (cp) {
            cp.style.display = 'none';
            cp.open = false;
        }
    }
    if (isCalloutEl && !isMulti) {
        if (!noTabSwitch && (openSettings === true || window.isLongPressOpen)) {
            if (typeof switchTab === 'function') switchTab('callout');
        }
        // Özel rozet panelini gizle (çakışma ve kirliliği önler)
        const cbgPanel = document.getElementById('customBadgeSettingsPanel');
        if (cbgPanel) {
            cbgPanel.style.display = 'none';
        }
        if (window.CustomBadges) {
            window.CustomBadges.selectedBadgeEl = null;
            document.querySelectorAll('.custom-graphic-badge').forEach(b => b.classList.remove('el-selected'));
        }

        const wrap = (typeof getBadgeWrapper === 'function' ? getBadgeWrapper(el) : null) || (el.closest && el.closest('.callout-wrap')) || el;
        const inner = (wrap.querySelector && wrap.querySelector('.callout-item')) || wrap;
        if (typeof selectCalloutEl === 'function') selectCalloutEl(inner, true);
        const cp = document.getElementById('calloutSettingsPanel');
        if (cp) {
            cp.style.display = 'block';
            cp.open = true;
            const b = document.getElementById('calloutSettingsBody');
            if (b) b.style.display = 'block';
        }
    }
    if(document.getElementById('elLabel')) document.getElementById('elLabel').textContent=el.dataset.label||'Eleman';
    if(!isCalloutEl && !isIconEl && !isCustomBadge) {
        if(typeof loadElSettings === 'function') loadElSettings(el);
        if(typeof loadElFont === 'function') loadElFont(el);
    }
    const handleTargets = (window.selectedElements && window.selectedElements.length > 0) ? window.selectedElements : [el];
    if (isMultiSelectionNow) {
        document.querySelectorAll('.text-handle:not(.text-lock-handle)').forEach(h => {
            if (!h.closest('#threeDBoxHandlesOverlay')) h.remove();
        });
    } else {
        handleTargets.forEach(tEl => {
            if (tEl && tEl.classList && (tEl.classList.contains('canvas-el') || tEl.classList.contains('editable-text') || tEl.classList.contains('canva-generated')) && !tEl.classList.contains('tb-image-frame') && !tEl.classList.contains('photo-panel') && !tEl.classList.contains('cvr-base') && !tEl.classList.contains('canva-panel') && typeof window.addTextHandles === 'function') {
                window.addTextHandles(tEl);
            }
            if (tEl && tEl.classList && (tEl.classList.contains('shape-el') || tEl.classList.contains('custom-graphic-badge'))) {
                tEl.querySelectorAll('.callout-controls, .callout-resizer, .callout-rotator, .callout-lock-btn, .callout-select-border, .callout-handle-width, .callout-handle-length').forEach(c => c.remove());
            }
        });
    }
    if (el.classList.contains('tb-image-frame') && window.TemplateBuilder) { window.TemplateBuilder.selectFrame(el, skipScroll ? { skipScroll: true } : undefined); }
    if (!isMulti && window.ThreeDEngine && typeof window.ThreeDEngine.setSelected === 'function') { window.ThreeDEngine.setSelected(false, { silent: true, autoUnlockPhoto: false }); }
    if (typeof window.updateDockContextUI === 'function') window.updateDockContextUI(el);
}

window.updateDockContextUI = function(el) {
    if (!el && window._suppressDockDeselect) return;
    if (window.DockContextManager) {
        if (el) {
            window.DockContextManager.onElementSelected(el);
        } else {
            window.DockContextManager.onElementDeselected();
        }
    }
};

function deselect2DElements() {
    document.body.classList.remove('multi-select-active');
    if (window.TextFreeCorner && typeof window.TextFreeCorner.hide === 'function') {
        window.TextFreeCorner.hide();
    }
    document.querySelectorAll('.el-selected, .multi-selected, .marquee-candidate').forEach(e => {
        if (!e.closest('#threeDBoxHandlesOverlay')) {
            e.classList.remove('el-selected', 'multi-selected', 'marquee-candidate');
        }
    });
    document.querySelectorAll('.text-handle:not(.text-lock-handle)').forEach(h => {
        if (!h.closest('#threeDBoxHandlesOverlay')) h.remove();
    });
    document.querySelectorAll('.callout-controls, .callout-resizer, .callout-rotator, .callout-select-border, .callout-handle-width, .callout-handle-length, .dco-tip-handle').forEach(c => c.style.display = 'none');
    document.querySelectorAll('.callout-lock-btn').forEach(c => c.style.display = 'flex');
    document.querySelectorAll('.co-neon-block, .shape-el, .editable-draw, .editable-text, .brand-element').forEach(n => {
        n.style.outline = 'none';
        n.style.outlineOffset = '0px';
    });
    document.querySelectorAll('.vertex-handles-container').forEach(c => {
        if (c.parentElement) c.parentElement.dataset.hasHandles = 'false';
        c.remove();
    });
    if (typeof hideVertexHandles === 'function') hideVertexHandles();
    if (typeof window.hideVertexHandles === 'function') window.hideVertexHandles();
    selectedEl = null;
    window.selectedEl = null;
    window.selectedElements = [];
    if (typeof selectedCalloutEl !== 'undefined') selectedCalloutEl = null;
    if (typeof window.selectedCalloutEl !== 'undefined') window.selectedCalloutEl = null;
    if (window.TemplateBuilder && !(window.Template3DFrame && window.Template3DFrame.isInteracting)) window.TemplateBuilder.deselectFrame();
    if (document.getElementById('noSelMsg')) document.getElementById('noSelMsg').style.display = 'block';
    const elSettings = document.getElementById('elSettings');
    if (elSettings) { elSettings.style.display = 'none'; elSettings.open = false; }
    const accDetails = document.getElementById('accordionDetailsEdit');
    if (accDetails) { accDetails.style.display = 'none'; accDetails.open = false; }
    if (document.getElementById('shapeSettingsPanel')) document.getElementById('shapeSettingsPanel').style.display = 'none';
    if (document.getElementById('calloutSettingsPanel')) {
        const cp = document.getElementById('calloutSettingsPanel');
        cp.style.display = 'none';
        cp.open = false;
    }
    const cbgPanel = document.getElementById('customBadgeSettingsPanel');
    if (cbgPanel) cbgPanel.style.display = 'none';
    if (window.CustomBadges) window.CustomBadges.selectedBadgeEl = null;
    if (document.getElementById('iconSettingsPanel')) document.getElementById('iconSettingsPanel').style.display = 'none';
    const drawEditPanel = document.getElementById('drawEditPanel');
    if (drawEditPanel) {
        drawEditPanel.style.display = 'none';
        if (drawEditPanel.tagName === 'DETAILS') drawEditPanel.open = false;
    }
    if (typeof saveDrawEdit === 'function' && typeof editingDrawIndex !== 'undefined' && editingDrawIndex >= 0) {
        saveDrawEdit();
    } else if (typeof window.saveDrawEdit === 'function' && typeof editingDrawIndex !== 'undefined' && editingDrawIndex >= 0) {
        window.saveDrawEdit();
    }
    if (typeof editingDrawIndex !== 'undefined') editingDrawIndex = -1;
    if (typeof originalDrawState !== 'undefined') originalDrawState = null;
    if (typeof window.updateMultiSelectUI === 'function') window.updateMultiSelectUI();
    if (typeof window.updateDockContextUI === 'function') window.updateDockContextUI(null);
}
window.deselect2DElements = deselect2DElements;

function deselectAll(preserveEl){
    if (preserveEl === '3d' || (preserveEl && preserveEl.keep3D)) {
        deselect2DElements();
        return;
    }
    if (window.TextFreeCorner && typeof window.TextFreeCorner.hide === 'function') {
        if (!preserveEl || !window.TextFreeCorner.isActiveFor || !window.TextFreeCorner.isActiveFor(preserveEl)) {
            window.TextFreeCorner.hide();
        }
    }
    document.querySelectorAll('.el-selected, .multi-selected').forEach(e => {
        if ((!preserveEl || e !== preserveEl) && !e.closest('#threeDBoxHandlesOverlay')) {
            e.classList.remove('el-selected', 'multi-selected');
        }
    });
    document.querySelectorAll('.text-handle:not(.text-lock-handle)').forEach(h => {
        if (!h.closest('#threeDBoxHandlesOverlay')) h.remove();
    });
    document.querySelectorAll('.callout-controls, .callout-resizer, .callout-rotator, .callout-select-border, .callout-handle-width, .callout-handle-length, .dco-tip-handle').forEach(c => c.style.display = 'none');
    document.querySelectorAll('.callout-lock-btn').forEach(c => c.style.display = 'flex');
    document.querySelectorAll('.co-neon-block, .shape-el, .editable-draw').forEach(n => {
        n.style.outline = 'none';
        n.style.outlineOffset = '0px';
    });
    if (!preserveEl) {
        selectedEl=null;
        window.selectedEl=null;
        window.selectedElements = [];
        if (typeof selectedCalloutEl !== 'undefined') selectedCalloutEl = null;
        if (typeof window.selectedCalloutEl !== 'undefined') window.selectedCalloutEl = null;
        if(window.TemplateBuilder && !(window.Template3DFrame && window.Template3DFrame.isInteracting)) window.TemplateBuilder.deselectFrame();
        if(document.getElementById('noSelMsg')) document.getElementById('noSelMsg').style.display='block';
        const elSettings = document.getElementById('elSettings');
        if(elSettings) { elSettings.style.display = 'none'; elSettings.open = false; }
        const accDetails = document.getElementById('accordionDetailsEdit');
        if(accDetails) { accDetails.style.display = 'none'; accDetails.open = false; }
        if(document.getElementById('shapeSettingsPanel')) document.getElementById('shapeSettingsPanel').style.display='none';
        if(document.getElementById('calloutSettingsPanel')) {
            const cp = document.getElementById('calloutSettingsPanel');
            cp.style.display = 'none';
            cp.open = false;
        }
        const cbgPanel = document.getElementById('customBadgeSettingsPanel');
        if(cbgPanel) cbgPanel.style.display = 'none';
        if(window.CustomBadges) window.CustomBadges.selectedBadgeEl = null;
        if(document.getElementById('iconSettingsPanel')) document.getElementById('iconSettingsPanel').style.display='none';
        const drawEditPanel = document.getElementById('drawEditPanel');
        if (drawEditPanel) {
            drawEditPanel.style.display = 'none';
            if (drawEditPanel.tagName === 'DETAILS') drawEditPanel.open = false;
        }
        if(typeof hideVertexHandles === 'function') hideVertexHandles();
        if(typeof window.updateMultiSelectUI === 'function') window.updateMultiSelectUI();
        if(typeof saveDrawEdit === 'function' && typeof editingDrawIndex !== 'undefined' && editingDrawIndex >= 0) {
            saveDrawEdit();
        } else if(typeof window.saveDrawEdit === 'function' && typeof editingDrawIndex !== 'undefined' && editingDrawIndex >= 0) {
            window.saveDrawEdit();
        }
        // ⚡ 3D Öge seçimi hook'u
        if (window.ThreeDEngine && typeof window.ThreeDEngine.setSelected === 'function') {
            window.ThreeDEngine.setSelected(false, { silent: true, autoUnlockPhoto: false });
        }
        // 🌟 Çoklu 3D seçim çerçeveleri hook'u
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.clearSelection === 'function') {
            window.ThreeDGrouping.clearSelection();
        }
        if (typeof window.updateDockContextUI === 'function') window.updateDockContextUI(null);
    } else if (preserveEl && !preserveEl.classList.contains('tb-image-frame')) {
        if(window.TemplateBuilder) window.TemplateBuilder.deselectFrame();
    }
}

function makeDraggable(el){
    // Use the exact same advanced logic for makeDraggable!
    bindDrag(el);
}


window.groupSelected = function() {
    if(!window.selectedElements || window.selectedElements.length < 2) return;
    const groupId = 'group_' + Date.now();
    window.selectedElements.forEach(el => {
        el.dataset.groupId = groupId;
        el.setAttribute('data-group-id', groupId);
    });
    if(typeof renderLayers === 'function') renderLayers();
    updateGroupUI();
    if(typeof window.recordHistory === 'function') window.recordHistory('Ögeler Gruplandı');
};

window.ungroupSelected = function() {
    if(!window.selectedElements || window.selectedElements.length === 0) return;
    
    // Gruptan çıkar (data-group-id kaldır)
    window.selectedElements.forEach(el => {
        delete el.dataset.groupId;
        el.removeAttribute('data-group-id');
    });
    
    if(typeof renderLayers === 'function') renderLayers();
    
    // Seçilmişlikleri düşür (artık tek tek seçilip ayrı hareket ettirilebilirler)
    if(typeof deselectAll === 'function') {
        deselectAll();
    } else {
        window.selectedElements.forEach(e => e.classList.remove('el-selected'));
        window.selectedElements = [];
        selectedEl = null;
        window.selectedEl = null;
        if(typeof window.updateMultiSelectUI === 'function') window.updateMultiSelectUI();
    }
    
    updateGroupUI();
    if(typeof window.recordHistory === 'function') window.recordHistory('Grup Çözüldü');
};

window.updateGroupUI = function() {
    if (typeof checkConvertPolygonButton === "function") {
        try { checkConvertPolygonButton(); } catch(e) {}
    }

    const firstEl = (window.selectedElements && window.selectedElements.length > 0) ? window.selectedElements[0] : null;
    const isLocked = firstEl && (
        (firstEl.dataset && firstEl.dataset.locked === 'true') ||
        (firstEl.classList && firstEl.classList.contains('locked-el'))
    );
    const lockText = isLocked ? '🔓 Kilidi Aç' : '🔒 Kilitle';
    const lockBtns = ['btnLock', 'coBtnLock', 'lpBtnLock', 'drawBtnLock'];
    lockBtns.forEach(id => {
        const b = document.getElementById(id);
        if(b) b.innerHTML = lockText;
    });

    if (firstEl) {
        if (window.DockContextManager && typeof window.DockContextManager.syncStateValues === 'function') {
            try { window.DockContextManager.syncStateValues('element', firstEl); } catch(e) {}
        }
    }
    const btnGroup = document.getElementById('btnGroup');
    const btnUngroup = document.getElementById('btnUngroup');
    const lpBtnGroup = document.getElementById('lpBtnGroup');
    const lpBtnUngroup = document.getElementById('lpBtnUngroup');
    const lpGroupActions = document.getElementById('lpGroupActions');
    const coBtnGroup = document.getElementById('coBtnGroup');
    const coBtnUngroup = document.getElementById('coBtnUngroup');
    const drawBtnGroup = document.getElementById('drawBtnGroup');
    const drawBtnUngroup = document.getElementById('drawBtnUngroup');
    const msBtnGroup = document.getElementById('msBtnGroup');
    const msBtnUngroup = document.getElementById('msBtnUngroup');
    
    if(window.selectedElements && window.selectedElements.length > 1) {
        const firstGroup = (firstEl && firstEl.dataset) ? firstEl.dataset.groupId : null;
        let allSameGroup = firstGroup ? true : false;
        if(firstGroup) {
            for(let i=1; i<window.selectedElements.length; i++) {
                if(window.selectedElements[i].dataset.groupId !== firstGroup) {
                    allSameGroup = false; break;
                }
            }
        }
        if(allSameGroup) {
            if(btnGroup) btnGroup.style.display = 'none';
            if(btnUngroup) btnUngroup.style.display = 'inline-block';
            if(lpBtnGroup) lpBtnGroup.style.display = 'none';
            if(lpBtnUngroup) lpBtnUngroup.style.display = 'inline-block';
            if(lpGroupActions) lpGroupActions.style.display = 'flex';
            if(coBtnGroup) coBtnGroup.style.display = 'none';
            if(coBtnUngroup) coBtnUngroup.style.display = 'inline-block';
            if(drawBtnGroup) drawBtnGroup.style.display = 'none';
            if(drawBtnUngroup) drawBtnUngroup.style.display = 'inline-block';
            
            if(msBtnGroup) {
                msBtnGroup.style.background = 'rgba(59, 130, 246, 0.15)';
                msBtnGroup.style.borderColor = '#3b82f6';
                msBtnGroup.style.color = '#93c5fd';
                msBtnGroup.title = 'Zaten Gruplu';
            }
            if(msBtnUngroup) {
                msBtnUngroup.style.background = 'rgba(234, 179, 8, 0.25)';
                msBtnUngroup.style.borderColor = '#eab308';
                msBtnUngroup.style.color = '#fde047';
                msBtnUngroup.title = 'Grubu Boz (Ayır ve Seçimi Kaldır)';
            }
        } else {
            if(btnGroup) btnGroup.style.display = 'inline-block';
            if(btnUngroup) btnUngroup.style.display = 'none';
            if(lpBtnGroup) lpBtnGroup.style.display = 'inline-block';
            if(lpBtnUngroup) lpBtnUngroup.style.display = 'none';
            if(coBtnGroup) coBtnGroup.style.display = 'inline-block';
            if(coBtnUngroup) coBtnUngroup.style.display = 'none';
            if(drawBtnGroup) drawBtnGroup.style.display = 'inline-block';
            if(drawBtnUngroup) drawBtnUngroup.style.display = 'none';
            if(lpGroupActions) lpGroupActions.style.display = 'flex';
            
            if(msBtnGroup) {
                msBtnGroup.style.background = 'rgba(59, 130, 246, 0.3)';
                msBtnGroup.style.borderColor = '#38bdf8';
                msBtnGroup.style.color = '#ffffff';
                msBtnGroup.title = 'Grup Yap (Birlikte Tut)';
            }
            if(msBtnUngroup) {
                msBtnUngroup.style.background = '';
                msBtnUngroup.style.borderColor = '';
                msBtnUngroup.style.color = '';
                msBtnUngroup.title = 'Seçimi Kaldır / Ayır';
            }
        }
    } else if (window.selectedElements && window.selectedElements.length === 1) {
        if(btnGroup) btnGroup.style.display = 'none';
        const showUngroup = window.selectedElements[0].dataset.groupId ? 'inline-block' : 'none';
        if(btnUngroup) btnUngroup.style.display = showUngroup;
        if(lpBtnGroup) lpBtnGroup.style.display = 'none';
        if(lpBtnUngroup) lpBtnUngroup.style.display = showUngroup;
        if(coBtnGroup) coBtnGroup.style.display = 'none';
        if(coBtnUngroup) coBtnUngroup.style.display = showUngroup;
        if(drawBtnGroup) drawBtnGroup.style.display = 'none';
        if(drawBtnUngroup) drawBtnUngroup.style.display = showUngroup;
        if(lpGroupActions) lpGroupActions.style.display = showUngroup === 'inline-block' ? 'flex' : 'none';
        
        if(msBtnGroup) { msBtnGroup.style.background = ''; msBtnGroup.style.borderColor = ''; msBtnGroup.style.color = ''; }
        if(msBtnUngroup) { msBtnUngroup.style.background = ''; msBtnUngroup.style.borderColor = ''; msBtnUngroup.style.color = ''; }
    } else {
        if(btnGroup) btnGroup.style.display = 'none';
        if(btnUngroup) btnUngroup.style.display = 'none';
        if(lpGroupActions) lpGroupActions.style.display = 'none';
        if(coBtnGroup) coBtnGroup.style.display = 'none';
        if(coBtnUngroup) coBtnUngroup.style.display = 'none';
        if(drawBtnGroup) drawBtnGroup.style.display = 'none';
        if(drawBtnUngroup) drawBtnUngroup.style.display = 'none';
        
        if(msBtnGroup) { msBtnGroup.style.background = ''; msBtnGroup.style.borderColor = ''; msBtnGroup.style.color = ''; }
        if(msBtnUngroup) { msBtnUngroup.style.background = ''; msBtnUngroup.style.borderColor = ''; msBtnUngroup.style.color = ''; }
    }
};

window.toggleLockSelected = function() {
    // 🌟 1. 3D Öge Seçiliyse: 3D ögeyi kilitle / kilidini aç
    if (window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) {
        const el3d = window.ThreeDEngine.getActiveElement ? window.ThreeDEngine.getActiveElement() : null;
        if (el3d) {
            el3d.locked = !el3d.locked;
            if (window.DockContextManager && typeof window.DockContextManager.syncStateValues === 'function') {
                window.DockContextManager.syncStateValues('element', el3d);
            }
            if (typeof window.recordHistory === 'function') window.recordHistory(el3d.locked ? '3D Öge Kilitlendi' : '3D Öge Kilidi Açıldı');
            return;
        }
    }

    // 🌟 2. 2D Ögeler:
    let targets = (window.selectedElements && window.selectedElements.length > 0)
        ? window.selectedElements
        : (window.selectedEl ? [window.selectedEl] : (typeof selectedEl !== 'undefined' && selectedEl ? [selectedEl] : []));
    if (targets.length === 0 && window.DockContextManager && window.DockContextManager.selectedElement) {
        targets = [window.DockContextManager.selectedElement];
    }
    if (targets.length === 0) {
        const fallbackEl = document.querySelector('.el-selected');
        if (fallbackEl) targets = [fallbackEl];
    }
    if (targets.length === 0) return;

    const isLocked = targets[0].dataset.locked === 'true' || targets[0].classList.contains('locked-el');
    const newState = !isLocked;
    const newStateStr = newState ? 'true' : 'false';

    targets.forEach(el => {
        el.dataset.locked = newStateStr;
        el.classList.toggle('locked-el', newState);

        const inner = el.querySelector('.callout-item, .callout-svg-container, .co-neon-block');
        if (inner) {
            inner.dataset.locked = newStateStr;
        }

        // Text lock handle sync
        const textLock = el.querySelector('.text-lock-handle');
        if (textLock) {
            textLock.title = newState ? 'Kilidi Aç' : 'Kilitle';
            textLock.classList.toggle('is-locked', newState);
            const lockSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none;"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>';
            const unlockSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none;"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>';
            textLock.innerHTML = newState ? lockSvg : unlockSvg;
        }

        // Callout lock handle sync
        const calloutLock = el.querySelector('.callout-lock-btn');
        if (calloutLock) {
            calloutLock.title = newState ? 'Kilidi Aç' : 'Kilitle';
            calloutLock.classList.toggle('is-locked', newState);
            const coLockSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none;"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>';
            const coUnlockSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none;"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>';
            calloutLock.innerHTML = newState ? coLockSvg : coUnlockSvg;
        }

        // Visual handles visibility
        if (newState) {
            el.querySelectorAll('.callout-controls, .callout-resizer, .callout-rotator, .callout-select-border, .callout-handle-width, .callout-handle-length, .text-resize-handle, .text-delete-handle, .text-rotate-handle, .vertex-handle').forEach(c => c.style.display = 'none');
        } else {
            el.querySelectorAll('.callout-controls, .callout-resizer, .callout-rotator, .callout-select-border, .callout-handle-width, .callout-handle-length, .text-resize-handle, .text-delete-handle, .text-rotate-handle, .vertex-handle').forEach(c => c.style.display = '');
        }
    });

    // ⚡ Direct Dock UI updates
    const dockElLockIcon = document.getElementById('dockElLockIcon');
    const dockElLockLabel = document.getElementById('dockElLockLabel');
    if (dockElLockIcon) {
        dockElLockIcon.className = newState ? 'fa-solid fa-lock' : 'fa-solid fa-lock-open';
    }
    if (dockElLockLabel) {
        dockElLockLabel.textContent = newState ? 'Kilitli' : 'Serbest';
    }
    const dockElLockBtn = dockElLockIcon ? dockElLockIcon.closest('.dock-btn') : null;
    if (dockElLockBtn) {
        dockElLockBtn.classList.toggle('lock-active', newState);
        dockElLockBtn.title = newState ? 'Kilidi Aç' : 'Kilitle';
    }

    const dock2DLockIcon = document.getElementById('dock2DLockIcon');
    const dock2DLockLabel = document.getElementById('dock2DLockLabel');
    if (dock2DLockIcon) dock2DLockIcon.textContent = newState ? '🔒' : '🔓';
    if (dock2DLockLabel) dock2DLockLabel.textContent = newState ? 'Kilitli' : 'Serbest';
    const dock2DLockBtn = document.getElementById('dock2DLockBtn');
    if (dock2DLockBtn) {
        dock2DLockBtn.classList.toggle('lock-active', newState);
        dock2DLockBtn.title = newState ? 'Kilidi Aç' : 'Kilitle';
    }

    if (window.DockContextManager && typeof window.DockContextManager.syncStateValues === 'function') {
        window.DockContextManager.syncStateValues('element', targets[0]);
    }

    // Do NOT deselect, so user can see it's selected and unlocked!
    if (typeof updateGroupUI === 'function') updateGroupUI();
    if (typeof renderLayers === 'function') renderLayers();
    if (window.LayerPanelV2 && window.LayerPanelV2.refresh) window.LayerPanelV2.refresh();
    if (typeof saveState === 'function') saveState();
    if (typeof window.recordHistory === 'function') {
        window.recordHistory(newState ? 'Öge Kilitlendi' : 'Öge Kilidi Açıldı');
    }
};



// --- CONVERT TO POLYGON ---
function createPolygonFromSelectedLines() {
    if (!window.selectedElements || window.selectedElements.length < 2) return;
    
    // Sadece line (Düz Çizgi) olanları filtrele
    const lines = window.selectedElements.filter(el => {
        if (!el.classList.contains('editable-draw')) return false;
        const pObj = drawPaths.find(p => p.el === el);
        return pObj && pObj.type === 'line';
    });
    
    if (lines.length < 2) {
        alert('Çokgene çevirmek için en az 2 düz çizgi seçili olmalıdır.');
        return;
    }
    
    // Çizgilerin noktalarını topla
    let points = [];
    lines.forEach((el, index) => {
        const pObj = drawPaths.find(p => p.el === el);
        if (pObj) {
            if (pObj.points && pObj.points.length >= 2) {
                points.push({x: pObj.points[0].x, y: pObj.points[0].y});
                points.push({x: pObj.points[pObj.points.length-1].x, y: pObj.points[pObj.points.length-1].y});
            } else if (pObj.x1 !== undefined && pObj.x2 !== undefined) {
                points.push({x: pObj.x1, y: pObj.y1});
                points.push({x: pObj.x2, y: pObj.y2});
            }
        }
    });
    
    // Çizgileri kaldır
    lines.forEach(el => {
        const idx = drawPaths.findIndex(p => p.el === el);
        if (idx > -1) drawPaths.splice(idx, 1);
        if (el.parentNode) el.parentNode.removeChild(el);
    });
    
    // Noktaları birleştirme algoritması
    let orderedPoints = [points[0], points[1]];
    points.splice(0, 2);
    
    while(points.length > 0) {
        let lastPt = orderedPoints[orderedPoints.length - 1];
        let closestIdx = -1;
        let closestDist = Infinity;
        let p1_or_p2 = 0; // 0 for p1, 1 for p2
        
        for(let i=0; i<points.length; i+=2) {
            let d1 = Math.hypot(points[i].x - lastPt.x, points[i].y - lastPt.y);
            let d2 = Math.hypot(points[i+1].x - lastPt.x, points[i+1].y - lastPt.y);
            
            if (d1 < closestDist) { closestDist = d1; closestIdx = i; p1_or_p2 = 0; }
            if (d2 < closestDist) { closestDist = d2; closestIdx = i; p1_or_p2 = 1; }
        }
        
        if (closestIdx !== -1) {
            if (p1_or_p2 === 0) {
                orderedPoints.push(points[closestIdx], points[closestIdx+1]);
            } else {
                orderedPoints.push(points[closestIdx+1], points[closestIdx]);
            }
            points.splice(closestIdx, 2);
        } else {
            break;
        }
    }
    
    // Yeni bir çokgen (polygon) oluştur
    const firstLineObj = drawPaths.find(p => p.el === lines[0]) || { color: '#ef4444', size: 4, opacity: 1 };
    
    const pObj = {
        type: 'polygon',
        closed: true,
        points: orderedPoints,
        color: firstLineObj.color || '#ef4444',
        size: firstLineObj.size || 4,
        opacity: firstLineObj.opacity || 1,
        fillColor: 'transparent',
        fillOpacity: 0
    };
    
    pObj.photoRef = typeof window.getCurrentPhotoState === 'function' ? window.getCurrentPhotoState() : null;
    
    drawPaths.push(pObj);
    if(typeof drawSinglePath === 'function') drawSinglePath(pObj);
    if(typeof createSVGFromPath === 'function') {
        const svgEl = createSVGFromPath(pObj);
        if(svgEl) {
            pObj.el = svgEl;
            const container = (typeof getDrawContainer === 'function') ? getDrawContainer() : (document.getElementById('ui-layer') || document.getElementById('canvas-container'));
            if(container) container.appendChild(svgEl);
        }
    }
    
    if(typeof updateDrawHistory === 'function') updateDrawHistory();
    deselectAll();
    if(pObj.el && typeof selectElement === 'function') selectElement(pObj.el);
}








