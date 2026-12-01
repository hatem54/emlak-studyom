/**
 * Emlak Stüdyom - 3D Gizmo Kapalıyken Köşe Tutamaçları (Boyutlandırma, Kilit, Silme)
 * modules/three-d-box-handles.js
 *
 * 3D Gizmo kapatıldığında seçili 3D öge çevresinde diğer 2D ögelerde olduğu gibi
 * kesikli seçim çerçevesi ve 3 standart köşe tutamacı gösterir:
 *   - Sağ Alt: Orantılı boyutlandırma (planeScale)
 *   - Sağ Üst: Kilitle / Kilidi Aç
 *   - Sol Alt: Ögeyi Sil
 */
(function(window) {
    'use strict';

    const LOCK_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>';
    const UNLOCK_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>';
    const RESIZE_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none;"><path d="M21 15v6h-6M3 9V3h6M21 21l-7-7M3 3l7 7"></path></svg>';
    const DELETE_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>';

    let overlayEl = null;
    let frameEl = null;
    let resizeEl = null;
    let lockEl = null;
    let deleteEl = null;
    let windowEventsBound = false;

    function notifyUser(msg, type) {
        if (typeof window.showAppToast === 'function') {
            window.showAppToast(msg, type || 'info', 2200);
        } else if (typeof window.showToast === 'function') {
            window.showToast(msg, type || 'info');
        }
    }

    function getActive3DElement() {
        if (!window.ThreeDEngine || typeof window.ThreeDEngine.getActiveElement !== 'function') return null;
        return window.ThreeDEngine.getActiveElement();
    }

    function getSelectionTargets(activeEl) {
        if (!activeEl) return [];
        const isGroupAll = typeof window.ThreeDEngine.getGroupEditMode === 'function'
            ? (window.ThreeDEngine.getGroupEditMode() === 'all')
            : true;
        const multi = (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function')
            ? window.ThreeDGrouping.getSelected3DElements()
            : [];
        if (multi.length > 1) return multi;
        if (isGroupAll && activeEl.groupId && typeof window.ThreeDEngine.getElements === 'function') {
            const members = (window.ThreeDEngine.getElements() || []).filter(e => e && e.groupId === activeEl.groupId && e.visible !== false);
            if (members.length > 1) return members;
        }
        return [activeEl];
    }

    function computeMergedViewportRect(targets) {
        if (!window.ThreeDEngine || typeof window.ThreeDEngine.getElementsScreenBounds !== 'function') return null;
        const boundsList = window.ThreeDEngine.getElementsScreenBounds() || [];
        let minL = Infinity, minT = Infinity, maxR = -Infinity, maxB = -Infinity;
        let found = false;
        targets.forEach(t => {
            if (!t) return;
            const b = boundsList.find(item => item && item.id === t.id);
            if (b && b.rect) {
                found = true;
                if (b.rect.left < minL) minL = b.rect.left;
                if (b.rect.top < minT) minT = b.rect.top;
                if (b.rect.right > maxR) maxR = b.rect.right;
                if (b.rect.bottom > maxB) maxB = b.rect.bottom;
            }
        });
        if (!found || minL === Infinity) return null;
        return {
            left: minL,
            top: minT,
            right: maxR,
            bottom: maxB,
            width: Math.max(10, maxR - minL),
            height: Math.max(10, maxB - minT)
        };
    }

    function syncLockVisual(activeEl) {
        if (!frameEl || !lockEl || !activeEl) return;
        const isLocked = !!activeEl.locked;
        frameEl.classList.toggle('is-locked', isLocked);
        lockEl.classList.toggle('is-locked', isLocked);
        lockEl.innerHTML = isLocked ? LOCK_SVG : UNLOCK_SVG;
        lockEl.title = isLocked ? 'Kilidi Aç' : 'Kilitle';
    }

    function bindResizeEvents(handle) {
        let isResizing = false;
        let startX = 0;
        let startY = 0;
        let startScale = 1.0;
        let startScaleX = 1.0;
        let startScaleY = 1.0;
        let startAxes = null;
        let lastShiftKey = false;
        let startBoxScreenW = 100;
        let startBoxScreenH = 50;
        let rafId = null;
        let hasScaled = false;

        const stopResize = function() {
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            if (!isResizing) return;
            isResizing = false;
            startAxes = null;
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('touchmove', onMove);
            document.removeEventListener('mouseup', stopResize);
            document.removeEventListener('touchend', stopResize);
            document.removeEventListener('touchcancel', stopResize);

            if (hasScaled) {
                if (window.ThreeDEngine && typeof window.ThreeDEngine.syncControlsUI === 'function') {
                    window.ThreeDEngine.syncControlsUI();
                }
                if (typeof window.recordHistory === 'function') {
                    window.recordHistory('3D Öge Boyutlandırıldı', true);
                }
                if (typeof window.requestAutoSave === 'function') {
                    window.requestAutoSave();
                }
            }
            hasScaled = false;
        };

        const onMove = function(e) {
            if (!isResizing) return;
            if (!document.body.contains(handle)) {
                stopResize();
                return;
            }
            e.preventDefault();
            const pt = e.touches ? e.touches[0] : e;
            const clientX = pt.clientX;
            const clientY = pt.clientY;
            lastShiftKey = !!e.shiftKey;
            if (rafId) return;

            rafId = requestAnimationFrame(() => {
                rafId = null;
                if (!isResizing || !window.ThreeDEngine) return;
                const dx = clientX - startX;
                const dy = clientY - startY;

                let appliedFreeXY = false;
                if (!lastShiftKey && startAxes && startAxes.isStretchable && typeof window.ThreeDEngine.setScaleXY === 'function') {
                    const vx = startAxes.vecX;
                    const vy = startAxes.vecY;
                    const lx = Math.hypot(vx.x, vx.y);
                    const ly = Math.hypot(vy.x, vy.y);
                    const det = vx.x * vy.y - vx.y * vy.x;
                    if (lx > 6 && ly > 6 && Math.abs(det) > lx * ly * 0.15) {
                        const a = (dx * vy.y - dy * vy.x) / det;
                        const b = (vx.x * dy - vx.y * dx) / det;
                        const ratioX = Math.max(0.15, 1 + a);
                        const ratioY = Math.max(0.15, 1 + b);
                        const nextSx = Math.max(0.2, Math.min(4.5, +(startScaleX * ratioX).toFixed(3)));
                        const nextSy = Math.max(0.2, Math.min(4.5, +(startScaleY * ratioY).toFixed(3)));
                        window.ThreeDEngine.setScaleXY(nextSx, nextSy);
                        hasScaled = true;
                        appliedFreeXY = true;
                    }
                }

                if (!appliedFreeXY) {
                    const diag = Math.max(40, Math.hypot(startBoxScreenW, startBoxScreenH));
                    const proj = (dx * startBoxScreenW + dy * startBoxScreenH) / diag;
                    const ratio = Math.max(0.15, 1 + proj / diag);
                    const nextScale = Math.max(0.2, Math.min(3.5, startScale * ratio));
                    if (typeof window.ThreeDEngine.setScale === 'function') {
                        window.ThreeDEngine.setScale(+(nextScale * 100).toFixed(1));
                        hasScaled = true;
                    }
                    if (typeof window.ThreeDEngine.syncControlsUI === 'function') {
                        window.ThreeDEngine.syncControlsUI();
                    }
                }
                sync();
            });
        };

        const onDown = function(e) {
            e.preventDefault();
            e.stopPropagation();
            const activeEl = getActive3DElement();
            if (!activeEl) return;
            if (activeEl.locked) {
                notifyUser('3D öge kilitli. Boyutlandırmak için önce kilidi açın.', 'info');
                return;
            }
            const rect = frameEl ? frameEl.getBoundingClientRect() : null;
            startBoxScreenW = rect ? Math.max(40, rect.width) : 120;
            startBoxScreenH = rect ? Math.max(30, rect.height) : 60;
            const pt = e.touches ? e.touches[0] : e;
            startX = pt.clientX;
            startY = pt.clientY;
            startScale = activeEl.planeScale || 1.0;
            startScaleX = activeEl.scaleX !== undefined ? activeEl.scaleX : 1.0;
            startScaleY = activeEl.scaleY !== undefined ? activeEl.scaleY : 1.0;
            startAxes = (window.ThreeDEngine && typeof window.ThreeDEngine.getActiveScreenAxes === 'function')
                ? window.ThreeDEngine.getActiveScreenAxes()
                : null;
            lastShiftKey = !!e.shiftKey;
            hasScaled = false;
            isResizing = true;

            document.addEventListener('mousemove', onMove);
            document.addEventListener('touchmove', onMove, { passive: false });
            document.addEventListener('mouseup', stopResize);
            document.addEventListener('touchend', stopResize);
            document.addEventListener('touchcancel', stopResize);
        };

        handle.addEventListener('mousedown', onDown);
        handle.addEventListener('touchstart', onDown, { passive: false });
        handle.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
        });
    }

    function bindLockEvents(handle) {
        let lastToggle = 0;
        const stopDown = (e) => {
            e.preventDefault();
            e.stopPropagation();
        };
        const onToggle = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (Date.now() - lastToggle < 280) return;
            lastToggle = Date.now();

            const activeEl = getActive3DElement();
            if (!activeEl) return;
            const nextLocked = !activeEl.locked;
            const targets = getSelectionTargets(activeEl);
            targets.forEach(t => {
                if (t) t.locked = nextLocked;
            });

            syncLockVisual(activeEl);
            if (window.ThreeDEngine) {
                if (typeof window.ThreeDEngine.requestRender === 'function') window.ThreeDEngine.requestRender();
                if (typeof window.ThreeDEngine.syncControlsUI === 'function') window.ThreeDEngine.syncControlsUI();
            }
            if (typeof window.renderLayers === 'function') window.renderLayers();
            if (typeof window.recordHistory === 'function') {
                window.recordHistory(nextLocked ? '3D Öge Kilitlendi' : '3D Öge Kilidi Açıldı', true);
            }
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        };

        handle.addEventListener('mousedown', stopDown);
        handle.addEventListener('touchstart', stopDown, { passive: false });
        handle.addEventListener('click', onToggle);
        handle.addEventListener('touchend', onToggle);
    }

    function bindDeleteEvents(handle) {
        let lastDel = 0;
        const stopDown = (e) => {
            e.preventDefault();
            e.stopPropagation();
        };
        const onDelete = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (Date.now() - lastDel < 280) return;
            lastDel = Date.now();

            const activeEl = getActive3DElement();
            if (!activeEl) return;
            if (activeEl.locked) {
                notifyUser('3D öge kilitli. Silmek için önce kilidi açın.', 'info');
                return;
            }
            if (window.ThreeDEngine && typeof window.ThreeDEngine.deleteElement === 'function') {
                window.ThreeDEngine.deleteElement(activeEl.id);
            }
            sync();
        };

        handle.addEventListener('mousedown', stopDown);
        handle.addEventListener('touchstart', stopDown, { passive: false });
        handle.addEventListener('click', onDelete);
        handle.addEventListener('touchend', onDelete);
    }

    function ensureDom() {
        const container = document.getElementById('canvas-container');
        if (!container) return null;

        if (!overlayEl || !overlayEl.isConnected || !frameEl || !frameEl.isConnected || !resizeEl || !resizeEl.isConnected || !lockEl || !lockEl.isConnected || !deleteEl || !deleteEl.isConnected) {
            if (overlayEl && overlayEl.isConnected) overlayEl.remove();
            const existing = document.getElementById('threeDBoxHandlesOverlay');
            if (existing) existing.remove();

            overlayEl = document.createElement('div');
            overlayEl.id = 'threeDBoxHandlesOverlay';
            overlayEl.className = 'three-d-box-handles-overlay';
            overlayEl.style.display = 'none';

            frameEl = document.createElement('div');
            frameEl.id = 'threeDBoxFrame';
            frameEl.className = 'three-d-box-frame el-selected';

            resizeEl = document.createElement('div');
            resizeEl.className = 'text-handle text-resize-handle';
            resizeEl.contentEditable = 'false';
            resizeEl.title = 'Serbest Boyutlandır - Shift ile orantılı';
            resizeEl.innerHTML = RESIZE_SVG;

            lockEl = document.createElement('div');
            lockEl.className = 'text-handle text-lock-handle';
            lockEl.contentEditable = 'false';
            lockEl.title = 'Kilitle';
            lockEl.innerHTML = UNLOCK_SVG;

            deleteEl = document.createElement('div');
            deleteEl.className = 'text-handle text-delete-handle';
            deleteEl.contentEditable = 'false';
            deleteEl.title = 'Sil';
            deleteEl.innerHTML = DELETE_SVG;

            bindResizeEvents(resizeEl);
            bindLockEvents(lockEl);
            bindDeleteEvents(deleteEl);

            frameEl.appendChild(resizeEl);
            frameEl.appendChild(lockEl);
            frameEl.appendChild(deleteEl);
            overlayEl.appendChild(frameEl);
            container.appendChild(overlayEl);
        }

        if (!windowEventsBound) {
            windowEventsBound = true;
            window.addEventListener('resize', () => {
                if (overlayEl && overlayEl.style.display !== 'none') sync();
            });
        }
        return overlayEl;
    }

    function hide() {
        if (overlayEl) {
            overlayEl.style.display = 'none';
        }
    }

    function sync() {
        const eng = window.ThreeDEngine;
        if (!eng || typeof eng.isActive !== 'function' || !eng.isActive()) {
            hide();
            return;
        }
        if (typeof eng.isSelected === 'function' && !eng.isSelected()) {
            hide();
            return;
        }
        if (typeof eng.isGizmoActive === 'function' && eng.isGizmoActive()) {
            hide();
            return;
        }
        if (typeof eng.isCornerPinActive === 'function' && eng.isCornerPinActive()) {
            hide();
            return;
        }

        const activeEl = getActive3DElement();
        if (!activeEl || activeEl.visible === false) {
            hide();
            return;
        }

        const targets = getSelectionTargets(activeEl);
        const vpRect = computeMergedViewportRect(targets);
        const container = document.getElementById('canvas-container');
        if (!vpRect || !container) {
            hide();
            return;
        }

        const cRect = container.getBoundingClientRect();
        if (cRect.width <= 0 || cRect.height <= 0) {
            hide();
            return;
        }

        const overlay = ensureDom();
        if (!overlay || !frameEl) return;

        const cw = parseFloat(container.style.width) || container.offsetWidth || cRect.width;
        const ch = parseFloat(container.style.height) || container.offsetHeight || cRect.height;
        const scaleX = cw / cRect.width;
        const scaleY = ch / cRect.height;

        const pad = 6;
        const left = (vpRect.left - cRect.left) * scaleX - pad;
        const top = (vpRect.top - cRect.top) * scaleY - pad;
        const width = Math.max(28, vpRect.width * scaleX + pad * 2);
        const height = Math.max(24, vpRect.height * scaleY + pad * 2);

        frameEl.classList.add('el-selected');
        frameEl.style.left = left.toFixed(1) + 'px';
        frameEl.style.top = top.toFixed(1) + 'px';
        frameEl.style.width = width.toFixed(1) + 'px';
        frameEl.style.height = height.toFixed(1) + 'px';
        frameEl.style.setProperty('--inv-sx', '1');
        frameEl.style.setProperty('--inv-sy', '1');

        syncLockVisual(activeEl);
        overlay.style.display = 'block';
    }

    window.ThreeDBoxHandles = {
        sync,
        hide
    };
})(window);
