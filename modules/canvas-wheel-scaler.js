/**
 * Emlak Stüdyom - Birleşik Tekerlek Boyutlandırma ve Seçim Köprüsü
 * modules/canvas-wheel-scaler.js
 *
 * Öncelik Sırası (Çakışmasız):
 * 1. Klonlama Damgası / Maske Fırçası / Güneş Tutamacı / Panel / Modal -> kendi işlevi korunur.
 * 2. Ctrl veya Space + Tekerlek -> fotoğraf yakınlaştırma (photo-zoom.js).
 * 3. Alt + Tekerlek (dolu şablon çerçevesi üzerinde) -> çerçeve içi fotoğraf zoom'u.
 * 4. Tuvalde 2D veya 3D öge seçiliyken normal Tekerlek -> seçili ögeleri orantılı büyütür/küçültür.
 * 5. Öge seçili değilken (boşta) -> Sabit/fotoğrafsız modda tuvali yakınlaştırır, Serbest modda fotoğrafı yakınlaştırır.
 */

(function(window) {
    'use strict';

    let _wheelHistoryTimer = null;

    function isInteractivePanelOrModal(target) {
        if (!target || typeof target.closest !== 'function') return false;
        return !!target.closest(
            'input, select, textarea, .panel, .mobile-panel, .tab-content, .preset-picker, .font-list, ' +
            '.swal2-container, #canvasBottomDock, #threeDStudioPanel, .three-d-panel, ' +
            '#satelliteMapModal, .sat-modal-overlay, #omniSearchModal, #recentToolsModal, #cropModal, .modal-overlay, #threeDGizmoSun'
        );
    }

    function isBrushToolActive() {
        if (window.CloneStamp && window.CloneStamp.isActive) return true;
        if (window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive()) return true;
        if (window.PhotoMasksManager && window.PhotoMasksManager.isGuidesVisible) {
            const mask = typeof window.PhotoMasksManager.getSelectedMask === 'function'
                ? window.PhotoMasksManager.getSelectedMask()
                : null;
            if (mask && (mask.type === 'brush' || (typeof window.PhotoMasksManager.isMaskRasterEditable === 'function' && window.PhotoMasksManager.isMaskRasterEditable(mask)))) return true;
        }
        return false;
    }

    function is3DSelected() {
        if (window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) {
            return true;
        }
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            const multi = window.ThreeDGrouping.getSelected3DElements();
            if (Array.isArray(multi) && multi.length > 0) return true;
        }
        return false;
    }

    function getSelected2DElementsForWheel() {
        const set = new Set();
        const addIfValid = (el) => {
            if (!el || !el.parentNode || !el.classList) return;
            if (el.id === 'photo-layer' || el.id === 'canvas-container' || el.id === 'three-d-layer') return;
            if (el.style.display === 'none') return;
            set.add(el);
        };

        if (Array.isArray(window.selectedElements) && window.selectedElements.length > 0) {
            window.selectedElements.forEach(addIfValid);
        }
        if (window.selectedEl) addIfValid(window.selectedEl);
        if (window.selectedCalloutEl) addIfValid(window.selectedCalloutEl);
        if (window.TemplateBuilder && window.TemplateBuilder.selectedFrame) {
            addIfValid(window.TemplateBuilder.selectedFrame);
        }
        document.querySelectorAll('.el-selected, .callout-wrap.selected, .added-icon.selected, .tb-image-frame.tb-selected, .tb-frame.tb-selected')
            .forEach(addIfValid);

        return Array.from(set);
    }

    function hasAnySelectedCanvasElement() {
        if (is3DSelected()) return true;
        return getSelected2DElementsForWheel().length > 0;
    }

    function scheduleWheelHistory(label) {
        clearTimeout(_wheelHistoryTimer);
        _wheelHistoryTimer = setTimeout(() => {
            if (typeof window.recordHistory === 'function') {
                window.recordHistory(label || 'Öge Boyutlandırıldı', true);
            }
            if (typeof window.requestAutoSave === 'function') {
                window.requestAutoSave();
            }
        }, 350);
    }

    function handleSelectedElementsWheel(e) {
        if (!e || e.ctrlKey || window.spaceBarPressed) return false;
        if (isInteractivePanelOrModal(e.target) || isBrushToolActive()) return false;

        // Dolu şablon çerçevesi üzerinde Alt veya Pan Modu -> fotoğraf içi zoom önceliklidir
        const hitFrame = e.target && e.target.closest ? e.target.closest('.tb-image-frame, .tb-frame') : null;
        if (hitFrame && hitFrame.classList.contains('has-image') && (e.altKey || hitFrame.classList.contains('tb-pan-mode'))) {
            return false;
        }

        const has3D = is3DSelected();
        const sel2D = getSelected2DElementsForWheel();
        if (!has3D && sel2D.length === 0) return false;

        const factor = e.deltaY < 0 ? 1.08 : 0.92;
        let handled = false;

        // 1. 3D Öge(ler) Seçiliyse
        if (has3D && window.ThreeDEngine) {
            const activeEl = typeof window.ThreeDEngine.getActiveElement === 'function'
                ? window.ThreeDEngine.getActiveElement()
                : null;
            if (!activeEl || !activeEl.locked) {
                if (typeof window.multiSelectScale === 'function' && (sel2D.length > 0 || (window.ThreeDGrouping && window.ThreeDGrouping.getSelected3DElements().length > 1))) {
                    window.multiSelectScale(factor, { silentHistory: true });
                    handled = true;
                } else if (activeEl) {
                    const curScale = activeEl.planeScale || (window.ThreeDEngine.state && window.ThreeDEngine.state.planeScale) || 1.0;
                    const nextScale = Math.max(0.2, Math.min(3.5, parseFloat((curScale * factor).toFixed(3))));
                    if (typeof window.ThreeDEngine.setScale === 'function') {
                        window.ThreeDEngine.setScale(Math.round(nextScale * 100));
                    }
                    if (typeof window.ThreeDEngine.syncControlsUI === 'function') {
                        window.ThreeDEngine.syncControlsUI();
                    }
                    if (typeof window.ThreeDEngine.updateGizmoPositions === 'function') {
                        window.ThreeDEngine.updateGizmoPositions();
                    }
                    handled = true;
                }
            }
        }

        // 2. 2D Öge(ler) Seçiliyse (3D seçili değilken veya ayrı liste olarak)
        if (!handled && sel2D.length > 0 && typeof window.multiSelectScale2DElements === 'function') {
            const unlocked = sel2D.filter(el => el.dataset.locked !== 'true');
            if (unlocked.length > 0) {
                window.multiSelectScale2DElements(factor, unlocked, { silentHistory: true });
                handled = true;
            }
        }

        if (handled) {
            e.preventDefault();
            e.stopPropagation();
            scheduleWheelHistory('Öge Boyutlandırıldı');
            return true;
        }
        return false;
    }

    function initCanvasWheelScaler() {
        const previewArea = document.querySelector('.preview-area');
        if (!previewArea || previewArea.dataset.wheelScalerReady === '1') return;
        previewArea.dataset.wheelScalerReady = '1';

        previewArea.addEventListener('wheel', (e) => {
            handleSelectedElementsWheel(e);
        }, { passive: false });
    }

    window.getSelected2DElementsForWheel = getSelected2DElementsForWheel;
    window.hasAnySelectedCanvasElement = hasAnySelectedCanvasElement;
    window.handleSelectedElementsWheel = handleSelectedElementsWheel;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCanvasWheelScaler);
    } else {
        initCanvasWheelScaler();
    }
    setTimeout(initCanvasWheelScaler, 400);
})(window);
