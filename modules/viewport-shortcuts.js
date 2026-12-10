/**
 * Viewport & Tuval Kısayol Modülü (viewport-shortcuts.js)
 * - Çift tıkla döndürme açısı sıfırlama (2D / 3D / Kolaj / Callout)
 * - Format dock çift tıkla sıfırlama
 * - Klavye kısayolları (Zoom, Tam Ekran, Izgara, Kilitleme, Format, Öncesi/Sonrası, Katman Sırası, Gruplama, Kaydet)
 */
(function() {
    if (window.__viewportShortcutsInitialized) return;
    window.__viewportShortcutsInitialized = true;

    const FORMAT_BY_DIGIT = {
        '1': '16:9 Full HD (YouTube/Banner)',
        '2': '9:16 Instagram/TikTok Story',
        '3': '4:5 Instagram Portrait',
        '4': '1:1 Instagram Post (Kare)'
    };

    function isTypingTarget(target) {
        if (!target || !target.tagName) return false;
        const tag = target.tagName.toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
        if (target.isContentEditable) return true;
        if (target.closest && target.closest('[contenteditable="true"], .CodeMirror, .ql-editor')) return true;
        return false;
    }

    function hasBlockingModal() {
        const ids = [
            'satelliteMapModal',
            'omniSearchModal',
            'recentToolsModal',
            'cropModal',
            'savedProjectsModal',
            'cloudHistoryModal',
            'authModal',
            'aiGenModal'
        ];
        for (let i = 0; i < ids.length; i++) {
            const el = document.getElementById(ids[i]);
            if (el && el.style.display !== 'none' && window.getComputedStyle(el).display !== 'none') {
                return true;
            }
        }
        return Boolean(document.querySelector('.swal2-container, .sat-modal-overlay[style*="flex"], .modal-overlay.active, .modal-overlay[style*="flex"]'));
    }

    function isDrawingOrMaskToolActive() {
        if (typeof drawMode !== 'undefined' && drawMode !== 'off' && drawMode !== null && drawMode !== '') return true;
        if (window.CloneStamp && window.CloneStamp.isActive) return true;
        if (window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive()) return true;
        if (window.PhotoMasksManager && window.PhotoMasksManager.isGuidesVisible) return true;
        return false;
    }

    function hasAnySelection() {
        if (window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) return true;
        if (window.selectedElements && window.selectedElements.length > 0) return true;
        if (window.selectedEl) return true;
        if (window.selectedCalloutEl) return true;
        return Boolean(document.querySelector('.el-selected, .multi-selected'));
    }

    function syncRangeInput(id, val, labelId, suffix) {
        const input = document.getElementById(id);
        if (input) input.value = val;
        if (labelId) {
            const lbl = document.getElementById(labelId);
            if (lbl) lbl.textContent = String(val) + (suffix || '');
        }
    }

    function resetKolajFrameRotation(frameEl) {
        if (!frameEl) return;
        const currentTransform = frameEl.style.transform || '';
        const stripped = currentTransform.replace(/rotate\([^)]*\)/g, '').trim();
        frameEl.style.transform = (stripped + ' rotate(0deg)').trim();
        frameEl.dataset.rotation = '0';
        syncRangeInput('ceRot', 0, 'ceRotLbl', '°');
        if (typeof window.recordHistory === 'function') {
            window.recordHistory('Kolaj Çerçeve Açısı Sıfırlandı');
        }
    }

    function resetHandleRotationOnDblClick(e) {
        const target = e.target;
        if (!target || !target.closest) return;

        // 1. Kolaj çerçevesi döndürme tutamacı
        const kolajRot = target.closest('.kolaj-tutamac[data-corner="rotate"]');
        if (kolajRot) {
            const frame = kolajRot.closest('.kolaj-cerceve') || kolajRot.parentElement;
            if (frame) {
                e.preventDefault();
                e.stopPropagation();
                resetKolajFrameRotation(frame);
            }
            return;
        }

        // 2. 2D / Callout döndürme tutamacı
        const rotHandle = target.closest('.text-rotate-handle, .callout-rotator');
        if (rotHandle) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof window.resetSelectedElementAngles === 'function') {
                window.resetSelectedElementAngles();
            } else {
                const el = rotHandle.closest('.callout-wrap, .canvas-el, .draggable') || window.selectedEl;
                if (el) {
                    el.dataset.rotation = '0';
                    el.setAttribute('data-rotation', '0');
                    const scale = el.dataset.scale || '1';
                    el.style.transform = `rotate(0deg) scale(${scale})`;
                    syncRangeInput('elRotate', 0, 'elRotateVal', '°');
                }
            }
            if (window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
                window.SaberEngine.updateTextSaberPositions();
            }
            return;
        }

        // 3. Dock Format butonuna çift tık -> tuval zoom + aktif format kadrajı sıfırla
        const formatBtn = target.closest('#dockGlobalFormatBtn');
        if (formatBtn) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof window.closeQuickFormatPopover === 'function') window.closeQuickFormatPopover();
            if (typeof window.resetCanvasZoom === 'function') window.resetCanvasZoom(true);
            syncRangeInput('photoZoomCtrl', 100, 'photoZoomVal', '%');
            syncRangeInput('photoXCtrl', 0, 'photoXVal', '');
            syncRangeInput('photoYCtrl', 0, 'photoYVal', '');
            const zoomEl = document.getElementById('photoZoomCtrl');
            if (zoomEl) zoomEl.dispatchEvent(new Event('input', { bubbles: true }));
            const xEl = document.getElementById('photoXCtrl');
            if (xEl) xEl.dispatchEvent(new Event('input', { bubbles: true }));
            const yEl = document.getElementById('photoYCtrl');
            if (yEl) yEl.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }

    function triggerCompareShortcut() {
        if (window.PhotoStagingArchive && typeof window.PhotoStagingArchive.triggerCompareAction === 'function') {
            window.PhotoStagingArchive.triggerCompareAction();
            return true;
        }
        if (typeof window.togglePhotoBeforeAfterInstant === 'function') {
            window.togglePhotoBeforeAfterInstant();
            return true;
        }
        if (typeof window.toggleBeforeAfter === 'function') {
            window.toggleBeforeAfter();
            return true;
        }
        return false;
    }

    function triggerGroupShortcut(ungroup) {
        const is3D = window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected();
        if (is3D && window.ThreeDGrouping) {
            if (ungroup && typeof window.ThreeDGrouping.ungroupSelectedElements === 'function') {
                window.ThreeDGrouping.ungroupSelectedElements();
                return true;
            }
            if (!ungroup && typeof window.ThreeDGrouping.groupSelectedElements === 'function') {
                window.ThreeDGrouping.groupSelectedElements();
                return true;
            }
        }
        if (ungroup && typeof window.ungroupSelected === 'function') {
            window.ungroupSelected();
            return true;
        }
        if (!ungroup && typeof window.groupSelected === 'function') {
            window.groupSelected();
            return true;
        }
        return false;
    }

    function handleViewportKeydown(e) {
        if (e.isComposing) return;
        const hasCmd = e.ctrlKey || e.metaKey;
        const key = (e.key || '').toLowerCase();

        // Ctrl/Cmd + S: Tarayıcı kaydet penceresini engelle ve projeyi kaydet
        if (hasCmd && !e.altKey && key === 's') {
            e.preventDefault();
            e.stopPropagation();
            if (typeof window.performAutoSave === 'function') {
                Promise.resolve(window.performAutoSave()).then(() => {
                    if (typeof window.showAppToast === 'function') {
                        window.showAppToast('Proje kaydedildi.', 'success');
                    }
                }).catch(() => {});
            } else if (typeof performAutoSave === 'function') {
                Promise.resolve(performAutoSave()).then(() => {
                    if (typeof window.showAppToast === 'function') {
                        window.showAppToast('Proje kaydedildi.', 'success');
                    }
                }).catch(() => {});
            }
            return;
        }

        // Ctrl/Cmd + 0: Tuvali ekrana sığdır / zoom sıfırla
        if (hasCmd && !e.altKey && (e.key === '0' || e.code === 'Digit0' || e.code === 'Numpad0')) {
            e.preventDefault();
            if (typeof window.resetCanvasZoom === 'function') window.resetCanvasZoom(true);
            return;
        }

        // Ctrl/Cmd + (+) / (-): Kademeli tuval zoom (tarayıcı sayfa yakınlaştırmasını önle)
        if (hasCmd && !e.altKey) {
            if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') {
                e.preventDefault();
                if (typeof window.stepCanvasZoom === 'function') window.stepCanvasZoom(1.18);
                return;
            }
            if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') {
                e.preventDefault();
                if (typeof window.stepCanvasZoom === 'function') window.stepCanvasZoom(1 / 1.18);
                return;
            }
        }

        if (isTypingTarget(e.target) || hasBlockingModal()) return;

        // Ctrl/Cmd + G / Ctrl/Cmd + Shift + G: Grupla / Grubu Çöz
        if (hasCmd && !e.altKey && key === 'g') {
            if (hasAnySelection()) {
                e.preventDefault();
                triggerGroupShortcut(e.shiftKey);
            }
            return;
        }

        // Ctrl + [ / ]: Katman sırası
        if (hasCmd && !e.altKey && (e.key === '[' || e.key === ']')) {
            if (hasAnySelection()) {
                e.preventDefault();
                if (e.key === ']' && typeof window.bringToFrontSelected === 'function') window.bringToFrontSelected();
                if (e.key === '[' && typeof window.sendToBackSelected === 'function') window.sendToBackSelected();
            }
            return;
        }

        // Bundan sonrası tekil (modifier olmayan) tuş kısayolları
        if (hasCmd || e.altKey || e.shiftKey) return;

        // 0 veya = / -: Zoom sıfırla & adım zoom
        if (e.key === '0' || e.code === 'Numpad0') {
            if (isDrawingOrMaskToolActive()) return;
            e.preventDefault();
            if (typeof window.resetCanvasZoom === 'function') window.resetCanvasZoom(true);
            return;
        }
        if (e.key === '=' || e.code === 'NumpadAdd') {
            if (isDrawingOrMaskToolActive()) return;
            e.preventDefault();
            if (typeof window.stepCanvasZoom === 'function') window.stepCanvasZoom(1.18);
            return;
        }
        if (e.key === '-' || e.code === 'NumpadSubtract') {
            if (isDrawingOrMaskToolActive()) return;
            e.preventDefault();
            if (typeof window.stepCanvasZoom === 'function') window.stepCanvasZoom(1 / 1.18);
            return;
        }

        if (isDrawingOrMaskToolActive()) return;

        // F: Tam Ekran Tuval
        if (key === 'f') {
            e.preventDefault();
            if (typeof window.toggleCanvasFullscreen === 'function') window.toggleCanvasFullscreen();
            return;
        }

        // G: Izgara (Grid) Aç/Kapat
        if (key === 'g') {
            e.preventDefault();
            if (typeof window.toggleCanvasGrid === 'function') window.toggleCanvasGrid();
            return;
        }

        // L: Fotoğraf Sabit / Serbest Kilidi
        if (key === 'l') {
            e.preventDefault();
            if (typeof window.updatePhotoLockState === 'function') {
                window.updatePhotoLockState(!(window.isPhotoLocked !== false));
            }
            return;
        }

        // K: Seçili Ögeyi Kilitle / Kilidi Aç
        if (key === 'k') {
            if (hasAnySelection() && typeof window.toggleLockSelected === 'function') {
                e.preventDefault();
                window.toggleLockSelected();
            }
            return;
        }

        // \ veya O: Öncesi / Sonrası Karşılaştırma
        if (e.key === '\\' || key === 'o') {
            e.preventDefault();
            triggerCompareShortcut();
            return;
        }

        // [ / ]: Seçili Ögeyi Arkaya / Öne Al
        if (e.key === '[') {
            if (hasAnySelection() && typeof window.sendToBackSelected === 'function') {
                e.preventDefault();
                window.sendToBackSelected();
            }
            return;
        }
        if (e.key === ']') {
            if (hasAnySelection() && typeof window.bringToFrontSelected === 'function') {
                e.preventDefault();
                window.bringToFrontSelected();
            }
            return;
        }

        // 1-4: Hızlı Format Geçişi (16:9, 9:16, 4:5, 1:1)
        if (FORMAT_BY_DIGIT[e.key]) {
            e.preventDefault();
            if (typeof window.setFormatFromQuickDock === 'function') {
                window.setFormatFromQuickDock(FORMAT_BY_DIGIT[e.key]);
            } else if (typeof window.quickSetFormat === 'function') {
                window.quickSetFormat(FORMAT_BY_DIGIT[e.key]);
            }
        }
    }

    document.addEventListener('dblclick', resetHandleRotationOnDblClick, { capture: true });
    window.addEventListener('keydown', handleViewportKeydown, { capture: true });
})();
