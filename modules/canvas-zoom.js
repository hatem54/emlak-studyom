// ========== CANVAS VIEWPORT ZOOM & PAN (Sadece Görsel Yokken Aktif) ==========
window.pinchScale = 1;
window.pinchPanX = 0;
window.pinchPanY = 0;
let isTicking = false;

(function() {
    function hasUploadedPhoto() {
        if (typeof window.hasImageOnCanvas === 'function') return window.hasImageOnCanvas();
        if (typeof uploadedImgUrl !== 'undefined' && uploadedImgUrl) return true;
        if (typeof window.uploadedImgUrl !== 'undefined' && window.uploadedImgUrl) return true;
        const pl = document.getElementById('photo-layer');
        if (pl && pl.style.backgroundImage && pl.style.backgroundImage !== 'none' && pl.style.backgroundImage !== '') return true;
        const panel = document.querySelector('.photo-panel');
        if (panel && ((panel.style.backgroundImage && panel.style.backgroundImage !== 'none') || panel.querySelector('img'))) return true;
        return false;
    }

    function isPhotoFreeMode() {
        if (!hasUploadedPhoto()) return false;
        if (window.isPhotoLocked === false || document.body.classList.contains('photo-unlocked')) return true;
        return false;
    }

    function isBrushOrModalBlocked(target) {
        if (window.CloneStamp && window.CloneStamp.isActive) return true;
        if (window.PhotoMasksManager && window.PhotoMasksManager.isGuidesVisible) return true;
        if (target && target.closest && target.closest('#satelliteMapModal, .sat-modal-overlay, #omniSearchModal, #recentToolsModal, #cropModal, .swal2-container, .modal-overlay')) return true;
        return false;
    }

    function isForegroundMaskEditing() {
        return !!(window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive());
    }

    function isInteractiveTarget(target) {
        if (!target || typeof target.closest !== 'function') return false;
        return !!target.closest(
            '.draggable, .canvas-el, .is-svg-icon, .editable-draw, .callout-wrap, .callout-item, .co-neon-block, ' +
            '.cvi-item, .polygon-vertex, .text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, ' +
            '.text-lock-handle, .callout-controls, .callout-resizer, .callout-rotator, .callout-lock-btn, .callout-select-border, ' +
            '.draw-handle, .vertex-handle, #freeCornerWarpOverlay, .free-corner-dot, .cbtn-del, input, button, select, textarea, .panel, .mobile-panel, .tab-content, .preset-picker, .swal2-container, #canvasBottomDock, #threeDStudioPanel'
        );
    }

    let lastZoomToggleTs = 0;
    let zoomAnimTimer = null;

    function syncAfterZoomChange() {
        if (window.ThreeDEngine) {
            if (typeof window.ThreeDEngine.updateGizmo === 'function') window.ThreeDEngine.updateGizmo();
            if (typeof window.ThreeDEngine.updateGizmoPositions === 'function') window.ThreeDEngine.updateGizmoPositions();
        }
    }

    function applyTransform(animate = false) {
        const wrap = document.querySelector('.canvas-wrapper');
        if (wrap) {
            if (zoomAnimTimer) {
                clearTimeout(zoomAnimTimer);
                zoomAnimTimer = null;
            }
            wrap.style.transition = animate ? 'transform 0.22s cubic-bezier(0.25, 1, 0.5, 1)' : 'none';
            if (window.pinchScale === 1 && window.pinchPanX === 0 && window.pinchPanY === 0) {
                wrap.style.transform = '';
            } else {
                wrap.style.transform = `translate(${window.pinchPanX}px, ${window.pinchPanY}px) scale(${window.pinchScale})`;
                wrap.style.transformOrigin = 'center center';
            }
            if (animate) {
                zoomAnimTimer = setTimeout(() => {
                    wrap.style.transition = 'none';
                    zoomAnimTimer = null;
                    syncAfterZoomChange();
                }, 235);
            }
        }
        syncAfterZoomChange();
    }

    function canDblClickToggleZoom(e) {
        if (!e || !e.target) return false;
        if (isForegroundMaskEditing()) return false;
        if (typeof drawMode !== 'undefined' && drawMode !== 'off' && drawMode !== null && drawMode !== '') return false;
        if (e.target.closest && e.target.closest('input, button, select, textarea, label, [contenteditable="true"], .panel, .mobile-panel, .tab-content, .preset-picker, .swal2-container, #canvasBottomDock, #threeDStudioPanel, #dockFormatPopover, .text-rotate-handle, .callout-rotator, .kolaj-tutamac, .text-handle, .tb-frame-handle, .tb-floating-btn')) {
            return false;
        }
        if (isInteractiveTarget(e.target)) return false;

        // Alt + Çift Tık: Serbest fotoğraf modunda bile çalışma alanındaki herhangi bir noktadan 2x <-> 1x zoom
        if (e.altKey) {
            return Boolean(e.target.closest('.preview-area, .canvas-wrapper, #canvas-container'));
        }

        // Tuval dışı boş çalışma alanı (.preview-area / .canvas-wrapper) -> serbest modda dahi geçerli
        const inCanvas = Boolean(e.target.closest('#canvas-container'));
        if (!inCanvas) {
            return Boolean(e.target.closest('.preview-area, .canvas-wrapper'));
        }

        if (isPhotoFreeMode()) return false;

        // Tuval içi boş/zemin alanları (fotoğraf, metin, çerçeve ve aktif çizim ögeleri hariç)
        if (e.target.closest('.kolaj-foto, .kolaj-yazi, .kolaj-bilgi-item, .tb-image-frame, .editable-text, .draggable, .canvas-el, .callout-wrap, .co-neon-block, .editable-draw, .shape-el, .custom-badge-el, .icon-el')) {
            return false;
        }

        const hasPhoto = hasUploadedPhoto();
        if (hasPhoto && e.target.closest('.photo-panel, #photo-layer')) {
            return false;
        }

        // Kolaj çerçevesi içinde metin/foto olmayan düz kart boşluğu değil, dış çerçeve dışı (#kolaj-wrapper) veya boş tuval zemini
        const cerceve = e.target.closest('.kolaj-cerceve');
        if (cerceve && cerceve.dataset && (cerceve.dataset.tip === 'foto' || cerceve.dataset.tip === 'yazi')) {
            return false;
        }

        return true;
    }

    window.toggleCanvasZoomAtPoint = function(clientX, clientY) {
        const now = Date.now();
        if (now - lastZoomToggleTs < 120) return false;
        lastZoomToggleTs = now;

        const isCanvasZoomed = Math.abs((window.pinchScale || 1) - 1) > 0.02 || Math.abs(window.pinchPanX || 0) > 2 || Math.abs(window.pinchPanY || 0) > 2;
        if (isCanvasZoomed) {
            window.resetCanvasZoom(true);
            return true;
        }

        const previewArea = document.querySelector('.preview-area');
        const oldScale = window.pinchScale || 1;
        const targetScale = 2.0;

        if (previewArea && typeof clientX === 'number' && typeof clientY === 'number') {
            const rect = previewArea.getBoundingClientRect();
            const mouseX = clientX - rect.left - rect.width / 2;
            const mouseY = clientY - rect.top - rect.height / 2;
            window.pinchPanX = (window.pinchPanX || 0) - (mouseX - (window.pinchPanX || 0)) * (targetScale / oldScale - 1);
            window.pinchPanY = (window.pinchPanY || 0) - (mouseY - (window.pinchPanY || 0)) * (targetScale / oldScale - 1);
        }

        window.pinchScale = targetScale;
        applyTransform(true);
        return true;
    };

    window.stepCanvasZoom = function(factor, clientX, clientY) {
        if (typeof factor !== 'number' || !isFinite(factor) || factor <= 0) return;
        const oldScale = window.pinchScale || 1;
        let newScale = Math.min(Math.max(0.4, oldScale * factor), 4.5);

        if (Math.abs(newScale - 1) < 0.05) {
            window.resetCanvasZoom(true);
            return;
        }

        const previewArea = document.querySelector('.preview-area');
        if (previewArea) {
            const rect = previewArea.getBoundingClientRect();
            const px = (typeof clientX === 'number') ? clientX : (rect.left + rect.width / 2);
            const py = (typeof clientY === 'number') ? clientY : (rect.top + rect.height / 2);
            const mouseX = px - rect.left - rect.width / 2;
            const mouseY = py - rect.top - rect.height / 2;
            window.pinchPanX = (window.pinchPanX || 0) - (mouseX - (window.pinchPanX || 0)) * (newScale / oldScale - 1);
            window.pinchPanY = (window.pinchPanY || 0) - (mouseY - (window.pinchPanY || 0)) * (newScale / oldScale - 1);
        }

        window.pinchScale = newScale;
        applyTransform(true);
    };
    
    window.resetCanvasZoom = function(animated = true) {
        window.pinchScale = 1;
        window.pinchPanX = 0;
        window.pinchPanY = 0;
        const wrap = document.querySelector('.canvas-wrapper');
        if (wrap) {
            if (animated) {
                wrap.style.transition = 'transform 0.22s cubic-bezier(0.25, 1, 0.5, 1)';
                wrap.style.transform = '';
                setTimeout(() => {
                    if (wrap) wrap.style.transition = 'none';
                }, 240);
            } else {
                wrap.style.transition = 'none';
                wrap.style.transform = '';
            }
        }
        if (typeof resizeCanvas === 'function') {
            resizeCanvas();
        }
        if (window.ThreeDEngine && typeof window.ThreeDEngine.updateGizmo === 'function') {
            window.ThreeDEngine.updateGizmo();
        }
    };

    function setupZoom() {
        const previewArea = document.querySelector('.preview-area');
        if (!previewArea) return;
        if (previewArea.dataset.zoomReady === '1') return;
        previewArea.dataset.zoomReady = '1';

        // Sayfa açıldığında transform'u sıfırla
        window.resetCanvasZoom(false);

        // --- MASAÜSTÜ FARE TEKERLEĞİ ZOOM (Öge seçili değilken veya Ctrl/Sabit modda tuvali yakınlaştır/uzaklaştır) ---
        previewArea.addEventListener('wheel', function(e) {
            if (window.spaceBarPressed) return;
            const fgEditing = isForegroundMaskEditing();
            if (e.ctrlKey && isPhotoFreeMode() && !fgEditing) return;
            if (!e.ctrlKey && isBrushOrModalBlocked(e.target)) return;
            if (e.ctrlKey && e.target.closest && e.target.closest('#satelliteMapModal, .sat-modal-overlay, #omniSearchModal, #recentToolsModal, #cropModal, .swal2-container, .modal-overlay')) return;

            // Yan paneller, açılır kutular, güneş tutamacı veya dock üzerinde kaydırmaya müdahale etme
            if (e.target.closest && e.target.closest('input, select, textarea, .panel, .mobile-panel, .tab-content, .preset-picker, .font-list, .swal2-container, #canvasBottomDock, #threeDStudioPanel, .three-d-panel, #threeDGizmoSun')) return;

            // Ctrl/Pinch zoom değilse ve maske düzenlenmiyorsa: seçili öge varsa tuval zoom'u yerine öge boyutlandırmaya bırak
            if (!e.ctrlKey && !fgEditing) {
                if (typeof window.handleSelectedElementsWheel === 'function' && window.handleSelectedElementsWheel(e)) {
                    return;
                }
                if (typeof window.hasAnySelectedCanvasElement === 'function' && window.hasAnySelectedCanvasElement()) {
                    return;
                }
            }

            // Serbest fotoğraf modunda Ctrl olmadan boşta tekerlek fotoğraf içi kadraja aittir (photo-zoom.js)
            if (!e.ctrlKey && isPhotoFreeMode()) {
                if (window.pinchScale !== 1 || window.pinchPanX !== 0 || window.pinchPanY !== 0) {
                    window.resetCanvasZoom(false);
                }
                return;
            }
            
            e.preventDefault();
            e.stopPropagation();

            const oldScale = window.pinchScale || 1;
            const delta = e.deltaY < 0 ? 1.15 : 0.87;
            let newScale = oldScale * delta;
            if (newScale < 0.3) newScale = 0.3;
            if (newScale > 8) newScale = 8;

            const rect = previewArea.getBoundingClientRect();
            const mouseX = e.clientX - rect.left - rect.width / 2;
            const mouseY = e.clientY - rect.top - rect.height / 2;

            window.pinchPanX -= (mouseX - window.pinchPanX) * (newScale / oldScale - 1);
            window.pinchPanY -= (mouseY - window.pinchPanY) * (newScale / oldScale - 1);
            window.pinchScale = newScale;

            applyTransform();
            if (window.ThreeDEngine && typeof window.ThreeDEngine.updateGizmo === 'function') {
                window.ThreeDEngine.updateGizmo();
            }
        }, { passive: false });

        // --- MASAÜSTÜ PAN & ÇİFT TIKLAMA İLE SIFIRLAMA ---
        let isPanInitiated = false;
        let isPanMoving = false;
        let pStartX = 0, pStartY = 0;
        let pInitialPanX = 0, pInitialPanY = 0;
        let lastDownTime = 0;
        let lastDownX = 0;
        let lastDownY = 0;

        previewArea.addEventListener('mousedown', function(e) {
            const hasPhoto = hasUploadedPhoto();
            const freeMode = isPhotoFreeMode();
            const fgEditing = isForegroundMaskEditing();
            if (fgEditing && e.button === 0 && !window.spaceBarPressed) return;
            const isCanvasZoomed = Math.abs((window.pinchScale || 1) - 1) > 0.02 || Math.abs(window.pinchPanX || 0) > 2 || Math.abs(window.pinchPanY || 0) > 2;

            // 🎯 HIZLI ÇİFT TIKLAMA YAKALAYICI (Boş alan veya Alt + Çift Tık ile 2x <-> 1x zoom)
            if (e.button === 0 && !fgEditing) {
                const now = Date.now();
                const timeDiff = now - lastDownTime;
                const distDiff = Math.hypot(e.clientX - lastDownX, e.clientY - lastDownY);
                if (timeDiff > 40 && timeDiff < 450 && distDiff < 35 && canDblClickToggleZoom(e)) {
                    lastDownTime = 0;
                    e.preventDefault();
                    e.stopPropagation();
                    window.toggleCanvasZoomAtPoint(e.clientX, e.clientY);
                    return;
                }
                lastDownTime = now;
                lastDownX = e.clientX;
                lastDownY = e.clientY;
            }

            if (freeMode) return;
            if (hasPhoto && e.button !== 1 && !isCanvasZoomed) return;

            const isMiddle = e.button === 1;
            const isSpacePan = (e.button === 0 && window.spaceBarPressed);
            const isInteractive = isInteractiveTarget(e.target);
            const isFreePan = !hasPhoto && (!window.isPhotoLocked || document.body.classList.contains('photo-unlocked'));
            const isCanvasEmpty = e.button === 0 && !fgEditing && !isInteractive && (typeof drawMode === 'undefined' || drawMode === 'off' || drawMode === null);

            if (isMiddle || isSpacePan || ((window.pinchScale > 1.02 || isFreePan) && isCanvasEmpty)) {
                isPanInitiated = true;
                isPanMoving = false;
                pStartX = e.clientX;
                pStartY = e.clientY;
                pInitialPanX = window.pinchPanX;
                pInitialPanY = window.pinchPanY;

                // Space veya orta tuş tıklamasında doğrudan yakala
                if (isSpacePan || isMiddle) {
                    previewArea.style.cursor = 'grabbing';
                    document.body.classList.add('space-pan-dragging');
                    e.preventDefault();
                    e.stopPropagation();
                }

                window.addEventListener('mousemove', onDesktopPanMove, { passive: false });
                window.addEventListener('mouseup', onDesktopPanUp);
            }
        }, { capture: true });

        function onDesktopPanMove(e) {
            if (!isPanInitiated) return;
            if (isPhotoFreeMode()) {
                onDesktopPanUp();
                return;
            }
            const dx = e.clientX - pStartX;
            const dy = e.clientY - pStartY;

            // Micro-drag koruması: 5px hareket etmeden sürükleme başlatma (çift tık ve normal tıklamaları korur)
            if (!isPanMoving) {
                if (Math.hypot(dx, dy) < 5) return;
                isPanMoving = true;
                previewArea.style.cursor = 'grabbing';
                document.body.classList.add('space-pan-dragging');
            }

            e.preventDefault();
            window.pinchPanX = pInitialPanX + dx;
            window.pinchPanY = pInitialPanY + dy;
            applyTransform();
        }

        function onDesktopPanUp() {
            if (isPanInitiated) {
                isPanInitiated = false;
                isPanMoving = false;
                previewArea.style.cursor = '';
                document.body.classList.remove('space-pan-dragging');
                window.removeEventListener('mousemove', onDesktopPanMove);
                window.removeEventListener('mouseup', onDesktopPanUp);
            }
        }

        // Çift tık ile boş alanda veya Alt + Çift Tık ile tuvali yakınlaştır / varsayılana döndür
        function triggerDblClickReset(e) {
            if (!canDblClickToggleZoom(e)) return;
            e.preventDefault();
            e.stopPropagation();
            window.toggleCanvasZoomAtPoint(e.clientX, e.clientY);
        }

        previewArea.addEventListener('dblclick', triggerDblClickReset, { capture: true });
        document.addEventListener('dblclick', function(e) {
            if (e.target.closest && e.target.closest('.preview-area, .canvas-wrapper, #canvas-container, #three-d-layer')) {
                triggerDblClickReset(e);
            }
        });

        // --- MOBİL DOKUNMATİK PINCH ZOOM & PAN (Sadece görsel yokken) ---
        let initialDist = 0;
        let initialScale = 1;
        let isPinching = false;
        let isPanningMobile = false;
        let initialMidX = 0, initialMidY = 0;
        let initialTouchX = 0, initialTouchY = 0;
        let tInitialPanX = 0, tInitialPanY = 0;
        let lastTapTime = 0;

        function getDistance(t) {
            return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
        }
        function getMidpoint(t) {
            return { x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 };
        }

        previewArea.addEventListener('touchstart', function(e) {
            if (hasUploadedPhoto()) return;

            if (e.touches.length === 2) {
                isPinching = true;
                isPanningMobile = false;
                initialDist = getDistance(e.touches);
                if (initialDist < 15) initialDist = 15;
                initialScale = window.pinchScale || 1;
                const mid = getMidpoint(e.touches);
                initialMidX = mid.x;
                initialMidY = mid.y;
                tInitialPanX = window.pinchPanX;
                tInitialPanY = window.pinchPanY;
                e.preventDefault();
            } else if (e.touches.length === 1) {
                const currentTime = Date.now();
                const tapLength = currentTime - lastTapTime;
                lastTapTime = currentTime;

                // Çift dokunma -> Sıfırla
                if (tapLength < 350 && tapLength > 0) {
                    window.resetCanvasZoom();
                    if (e.cancelable) e.preventDefault();
                    return;
                }

                // Yakınlaşılmışsa ve boş alana dokunulduysa 1 parmak pan
                if (window.pinchScale > 1.05 && !isInteractiveTarget(e.target) && (typeof drawMode === 'undefined' || drawMode === 'off' || drawMode === null)) {
                    isPanningMobile = true;
                    initialTouchX = e.touches[0].clientX;
                    initialTouchY = e.touches[0].clientY;
                    tInitialPanX = window.pinchPanX;
                    tInitialPanY = window.pinchPanY;
                }
            }
        }, { passive: false });

        previewArea.addEventListener('touchmove', function(e) {
            if (hasUploadedPhoto()) return;

            if (isPinching && e.touches.length === 2) {
                if (e.cancelable) e.preventDefault();
                const curDist = getDistance(e.touches);
                const scaleFactorChange = curDist / initialDist;
                let newScale = initialScale * scaleFactorChange;
                if (newScale < 0.5) newScale = 0.5;
                if (newScale > 6) newScale = 6;

                window.pinchScale = newScale;

                const curMid = getMidpoint(e.touches);
                const dx = curMid.x - initialMidX;
                const dy = curMid.y - initialMidY;
                window.pinchPanX = tInitialPanX + dx;
                window.pinchPanY = tInitialPanY + dy;

                if (!isTicking) {
                    window.requestAnimationFrame(() => {
                        applyTransform();
                        isTicking = false;
                    });
                    isTicking = true;
                }
            } else if (isPanningMobile && e.touches.length === 1) {
                if (e.cancelable) e.preventDefault();
                const dx = e.touches[0].clientX - initialTouchX;
                const dy = e.touches[0].clientY - initialTouchY;
                window.pinchPanX = tInitialPanX + dx;
                window.pinchPanY = tInitialPanY + dy;
                
                if (!isTicking) {
                    window.requestAnimationFrame(() => {
                        applyTransform();
                        isTicking = false;
                    });
                    isTicking = true;
                }
            }
        }, { passive: false });

        previewArea.addEventListener('touchend', function(e) {
            if (e.touches.length < 2) isPinching = false;
            if (e.touches.length === 0) isPanningMobile = false;
        });

        previewArea.addEventListener('touchcancel', function() {
            isPinching = false;
            isPanningMobile = false;
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupZoom);
    } else {
        setupZoom();
    }
    setTimeout(setupZoom, 500);
})();
