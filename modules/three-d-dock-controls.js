/**
 * modules/three-d-dock-controls.js
 * Tuval Altı Hızlı 3D Eksen & Stepper Kontrol Çubuğu (Dock 3D Controls).
 * modules/three-d-engine.js içinden modüler olarak ayrıştırılmıştır (Paket 1/Adım 1).
 */
(function (window) {
    'use strict';

    let currentStepperProp = null;
    let currentStepMode = 'small'; // 'small' | 'large'
    let holdTimer = null;
    let repeatInterval = null;
    let isCommittingDirectInput = false;

    function getEngine() {
        return window.ThreeDEngine || null;
    }

    const STEPPER_CONFIGS = {
        pitch: {
            title: (s) => (s.dockTarget === 'sun' ? 'Güneş Eğimi' : 'X Eğim'),
            unit: '°',
            smallStep: 1,
            largeStep: 5,
            min: (s) => (s.dockTarget === 'sun' ? 5 : -360),
            max: (s) => (s.dockTarget === 'sun' ? 85 : 360),
            get: (s) => {
                if (s.dockTarget === 'sun') {
                    const rXZ = Math.sqrt(s.sunPosX * s.sunPosX + s.sunPosZ * s.sunPosZ);
                    const elev = Math.round(Math.atan2(s.sunPosY, Math.max(1, rXZ)) * 180 / Math.PI);
                    return Math.max(5, Math.min(85, elev));
                }
                return Math.round(s.itemPitch || 0);
            },
            set: (val, engine, s) => {
                if (s.dockTarget === 'sun') {
                    val = Math.max(5, Math.min(85, val));
                    const R = Math.sqrt(s.sunPosX * s.sunPosX + s.sunPosY * s.sunPosY + s.sunPosZ * s.sunPosZ) || 800;
                    const azRad = Math.atan2(s.sunPosX, s.sunPosZ);
                    const elevRad = val * Math.PI / 180;
                    s.sunPosY = Math.round(R * Math.sin(elevRad));
                    const newRXZ = R * Math.cos(elevRad);
                    s.sunPosX = Math.round(newRXZ * Math.sin(azRad));
                    s.sunPosZ = Math.round(newRXZ * Math.cos(azRad));
                    engine.updateLighting();
                    engine.updateGizmoPositions();
                    engine.notifyExternalUpdates();
                    engine.requestRender();
                    return;
                }
                val = Math.max(-360, Math.min(360, val));
                const oldVal = s.itemPitch || 0;
                const deltaPitch = val - oldVal;
                s.itemPitch = val;
                const el = engine.getActiveElement();
                if (el) {
                    el.itemPitch = val;
                    if (el.isFence || el.isBaseAligned) el.planePitch = val;
                }
                engine.updateContentTransform();
                engine.syncControlsUI();
                engine.notifyExternalUpdates();
                engine.requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && deltaPitch !== 0) {
                    window.ThreeDGrouping.propagateRotationDelta(engine.getActiveElement(), 0, deltaPitch, 0, 'item');
                } else if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
                const gizmoOverlayEl = engine.getGizmoOverlayEl();
                if (gizmoOverlayEl) {
                    const dotX = gizmoOverlayEl.querySelector('#threeDGizmoDotX');
                    if (dotX) {
                        dotX.style.transform = 'scale(1.3)';
                        setTimeout(() => { if (dotX) dotX.style.transform = 'scale(1)'; }, 200);
                    }
                }
            }
        },
        yaw: {
            title: (s) => (s.dockTarget === 'sun' ? 'Güneş Açısı' : 'Y Yatay'),
            unit: '°',
            smallStep: 1,
            largeStep: 5,
            min: -360,
            max: 360,
            get: (s) => {
                if (s.dockTarget === 'sun') {
                    let az = Math.round(Math.atan2(s.sunPosX, s.sunPosZ) * 180 / Math.PI);
                    while (az > 180) az -= 360;
                    while (az < -180) az += 360;
                    return az;
                }
                return Math.round(s.planeLocalRot || 0);
            },
            set: (val, engine, s) => {
                if (s.dockTarget === 'sun') {
                    while (val > 180) val -= 360;
                    while (val < -180) val += 360;
                    const rXZ = Math.max(50, Math.sqrt(s.sunPosX * s.sunPosX + s.sunPosZ * s.sunPosZ));
                    const rad = val * Math.PI / 180;
                    s.sunPosX = Math.round(rXZ * Math.sin(rad));
                    s.sunPosZ = Math.round(rXZ * Math.cos(rad));
                    s.lightAngle = (val + 360) % 360;
                    engine.updateLighting();
                    engine.updateGizmoPositions();
                    engine.notifyExternalUpdates();
                    engine.requestRender();
                    return;
                }
                val = Math.max(-360, Math.min(360, val));
                const oldVal = s.planeLocalRot || 0;
                let deltaYaw = val - oldVal;
                while (deltaYaw > 180) deltaYaw -= 360;
                while (deltaYaw < -180) deltaYaw += 360;
                s.planeLocalRot = val;
                const el = engine.getActiveElement();
                if (el) el.planeLocalRot = val;
                engine.updateContentTransform();
                engine.syncControlsUI();
                engine.notifyExternalUpdates();
                engine.requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && deltaYaw !== 0) {
                    window.ThreeDGrouping.propagateRotationDelta(engine.getActiveElement(), deltaYaw, 0, 0, 'item');
                } else if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
                const gizmoOverlayEl = engine.getGizmoOverlayEl();
                if (gizmoOverlayEl) {
                    const dotY = gizmoOverlayEl.querySelector('#threeDGizmoDotY');
                    if (dotY) {
                        dotY.style.transform = 'scale(1.3)';
                        setTimeout(() => { if (dotY) dotY.style.transform = 'scale(1)'; }, 200);
                    }
                }
            }
        },
        roll: {
            title: (s) => (s.dockTarget === 'sun' ? 'Güneş Yatırma' : 'Z Yatır'),
            unit: '°',
            smallStep: 1,
            largeStep: 5,
            min: (s) => (s.dockTarget === 'sun' ? -90 : -360),
            max: (s) => (s.dockTarget === 'sun' ? 90 : 360),
            get: (s) => {
                if (s.dockTarget === 'sun') {
                    const tilt = Math.round(Math.atan2(s.sunPosX, Math.max(1, s.sunPosY)) * 180 / Math.PI);
                    return Math.max(-90, Math.min(90, tilt));
                }
                return Math.round(s.itemRoll || 0);
            },
            set: (val, engine, s) => {
                val = s.dockTarget === 'sun' ? Math.max(-90, Math.min(90, val)) : Math.max(-360, Math.min(360, val));
                if (s.dockTarget === 'sun') {
                    const rXY = Math.max(50, Math.sqrt(s.sunPosX * s.sunPosX + s.sunPosY * s.sunPosY));
                    const rad = val * Math.PI / 180;
                    s.sunPosX = Math.round(rXY * Math.sin(rad));
                    s.sunPosY = Math.round(rXY * Math.cos(rad));
                    engine.updateLighting();
                    engine.updateGizmoPositions();
                    engine.notifyExternalUpdates();
                    engine.requestRender();
                    return;
                }
                const oldVal = s.itemRoll || 0;
                let deltaRoll = val - oldVal;
                while (deltaRoll > 180) deltaRoll -= 360;
                while (deltaRoll < -180) deltaRoll += 360;
                s.itemRoll = val;
                const el = engine.getActiveElement();
                if (el) el.itemRoll = val;
                engine.updateContentTransform();
                engine.syncControlsUI();
                engine.notifyExternalUpdates();
                engine.requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && deltaRoll !== 0) {
                    window.ThreeDGrouping.propagateRotationDelta(engine.getActiveElement(), 0, 0, deltaRoll, 'item');
                } else if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
                const gizmoOverlayEl = engine.getGizmoOverlayEl();
                if (gizmoOverlayEl) {
                    const dotZ = gizmoOverlayEl.querySelector('#threeDGizmoDotZ');
                    if (dotZ) {
                        dotZ.style.transform = 'scale(1.3)';
                        setTimeout(() => { if (dotZ) dotZ.style.transform = 'scale(1)'; }, 200);
                    }
                }
            }
        },
        depth: {
            title: (s) => (s.dockTarget === 'sun' ? 'Güneş Derinliği' : 'Derinlik'),
            unit: 'px',
            smallStep: (s) => (s.dockTarget === 'sun' ? 20 : 1),
            largeStep: (s) => (s.dockTarget === 'sun' ? 100 : 5),
            min: (s) => (s.dockTarget === 'sun' ? -1200 : 0),
            max: (s) => (s.dockTarget === 'sun' ? 1200 : 500),
            get: (s) => {
                if (s.dockTarget === 'sun') return Math.round(s.sunPosZ || 450);
                return Math.round(s.depth !== undefined ? s.depth : 16);
            },
            set: (val, engine, s) => {
                if (s.dockTarget === 'sun') {
                    val = Math.max(-1200, Math.min(1200, val));
                    s.sunPosZ = val;
                    engine.updateLighting();
                    engine.updateGizmoPositions();
                    engine.notifyExternalUpdates();
                    engine.requestRender();
                    return;
                }
                val = Math.max(0, Math.min(500, val));
                const el = engine.getActiveElement();
                engine.applyDepthChange(val, el);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
            }
        },
        width: {
            title: (s) => (s.dockTarget === 'sun' ? 'Güneş Konumu X' : 'Genişlik'),
            unit: (s) => (s.dockTarget === 'sun' ? 'px' : '%'),
            smallStep: (s) => (s.dockTarget === 'sun' ? 20 : 5),
            largeStep: (s) => (s.dockTarget === 'sun' ? 100 : 25),
            min: (s) => (s.dockTarget === 'sun' ? -1000 : 30),
            max: (s) => (s.dockTarget === 'sun' ? 1000 : 400),
            get: (s, engine) => {
                if (s.dockTarget === 'sun') return Math.round(s.sunPosX || 280);
                const el = engine.getActiveElement();
                const sX = (el && el.scaleX !== undefined) ? el.scaleX : (s.scaleX !== undefined ? s.scaleX : 1.0);
                return Math.round(sX * 100);
            },
            set: (val, engine, s) => {
                if (s.dockTarget === 'sun') {
                    val = Math.max(-1000, Math.min(1000, val));
                    s.sunPosX = val;
                    engine.updateLighting();
                    engine.updateGizmoPositions();
                    engine.notifyExternalUpdates();
                    engine.requestRender();
                    return;
                }
                val = Math.max(30, Math.min(400, val));
                const scaleVal = val / 100;
                s.scaleX = scaleVal;
                const el = engine.getActiveElement();
                const elements = engine.getElements();
                if (el) {
                    el.scaleX = scaleVal;
                    engine.updateContentTransform(el);
                    if (s.groupEditMode === 'all' && el.groupId) {
                        elements.filter(m => m.groupId === el.groupId).forEach(m => {
                            m.scaleX = scaleVal;
                            engine.updateContentTransform(m);
                        });
                    }
                }
                engine.syncControlsUI();
                engine.notifyExternalUpdates();
                engine.requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
            }
        },
        elevation: {
            title: (s) => (s.dockTarget === 'sun' ? 'Güneş Yüksekliği' : 'Yükseklik'),
            unit: 'px',
            smallStep: (s) => (s.dockTarget === 'sun' ? 20 : 2),
            largeStep: (s) => (s.dockTarget === 'sun' ? 100 : 10),
            min: (s) => (s.dockTarget === 'sun' ? -600 : -100),
            max: (s) => (s.dockTarget === 'sun' ? 1200 : 300),
            get: (s) => {
                if (s.dockTarget === 'sun') return Math.round(s.sunPosY || 600);
                return Math.round(s.planeElevation || 0);
            },
            set: (val, engine, s) => {
                if (s.dockTarget === 'sun') {
                    val = Math.max(-600, Math.min(1200, val));
                    s.sunPosY = val;
                    engine.updateLighting();
                    engine.updateGizmoPositions();
                    engine.notifyExternalUpdates();
                    engine.requestRender();
                    return;
                }
                val = Math.max(-100, Math.min(300, val));
                const oldVal = s.planeElevation || 0;
                const deltaElev = val - oldVal;
                s.planeElevation = val;
                const el = engine.getActiveElement();
                if (el) el.planeElevation = val;
                engine.updateContentTransform();
                engine.syncControlsUI();
                engine.notifyExternalUpdates();
                engine.requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateDragDelta === 'function' && deltaElev !== 0) {
                    window.ThreeDGrouping.propagateDragDelta(engine.getActiveElement(), 0, 0, deltaElev);
                } else if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
            }
        },
        height: {
            title: 'Dikey Boy',
            unit: '%',
            smallStep: 5,
            largeStep: 25,
            min: 30,
            max: 400,
            get: (s) => Math.round((s.heightScale || 1.0) * 100),
            set: (val, engine, s) => {
                val = Math.max(30, Math.min(400, val));
                s.heightScale = val / 100;
                const el = engine.getActiveElement();
                const elements = engine.getElements();
                if (el) {
                    el.heightScale = s.heightScale;
                    engine.updateContentTransform(el);
                    if (s.groupEditMode === 'all' && el.groupId) {
                        elements.filter(m => m.groupId === el.groupId).forEach(m => {
                            m.heightScale = s.heightScale;
                            engine.updateContentTransform(m);
                        });
                    }
                }
                engine.syncControlsUI();
                engine.notifyExternalUpdates();
                engine.requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
            }
        }
    };

    function getStepperConfig(propKey) {
        const engine = getEngine();
        if (!engine) return null;
        const state = engine.getState();
        let key = propKey;
        const curEl = engine.getActiveElement();
        if (state.dockTarget !== 'sun' && key === 'elevation' && curEl && (curEl.isBaseAligned || curEl.isFence)) {
            key = 'height';
        }
        const raw = STEPPER_CONFIGS[key];
        if (!raw) return null;
        const resolve = (v) => (typeof v === 'function' ? v(state, engine) : v);
        return {
            key: key,
            title: resolve(raw.title),
            unit: resolve(raw.unit),
            smallStep: resolve(raw.smallStep),
            largeStep: resolve(raw.largeStep),
            min: resolve(raw.min),
            max: resolve(raw.max),
            get: () => raw.get(state, engine),
            set: (v) => raw.set(v, engine, state)
        };
    }

    function refreshDockStepperPopoverUI() {
        const popover = document.getElementById('dock3DStepperPopover');
        if (!popover || popover.style.display === 'none' || !currentStepperProp) return;
        const cfg = getStepperConfig(currentStepperProp);
        if (!cfg) return;

        const titleEl = document.getElementById('stepperTitle');
        const badgeEl = document.getElementById('stepperBadge');
        const directInput = document.getElementById('stepperDirectInput');

        if (titleEl) titleEl.textContent = cfg.title;
        if (badgeEl && (!directInput || directInput.style.display === 'none')) {
            badgeEl.textContent = cfg.get() + cfg.unit;
        }
    }

    function stopHoldRepeat() {
        if (holdTimer) {
            clearTimeout(holdTimer);
            holdTimer = null;
        }
        if (repeatInterval) {
            clearInterval(repeatInterval);
            repeatInterval = null;
        }
    }

    function cancelDirectInput() {
        const badgeEl = document.getElementById('stepperBadge');
        const directInput = document.getElementById('stepperDirectInput');
        if (!directInput || directInput.style.display === 'none') return;
        directInput.style.display = 'none';
        if (badgeEl) badgeEl.style.display = '';
    }

    function startDirectInput() {
        if (!currentStepperProp) return;
        const cfg = getStepperConfig(currentStepperProp);
        if (!cfg) return;
        const badgeEl = document.getElementById('stepperBadge');
        const directInput = document.getElementById('stepperDirectInput');
        if (!badgeEl || !directInput) return;

        stopHoldRepeat();
        directInput.value = cfg.get();
        if (cfg.min !== undefined) directInput.min = cfg.min;
        if (cfg.max !== undefined) directInput.max = cfg.max;
        directInput.step = cfg.smallStep || 1;

        badgeEl.style.display = 'none';
        directInput.style.display = 'inline-block';
        directInput.focus();
        directInput.select();
    }

    function commitDirectInput() {
        if (isCommittingDirectInput) return;
        isCommittingDirectInput = true;

        const badgeEl = document.getElementById('stepperBadge');
        const directInput = document.getElementById('stepperDirectInput');
        if (!directInput || directInput.style.display === 'none') {
            isCommittingDirectInput = false;
            return;
        }

        if (currentStepperProp) {
            const cfg = getStepperConfig(currentStepperProp);
            if (cfg) {
                const raw = directInput.value.trim();
                let val = parseFloat(raw);
                if (!isNaN(val)) {
                    if (cfg.min !== undefined) val = Math.max(cfg.min, val);
                    if (cfg.max !== undefined) val = Math.min(cfg.max, val);
                    cfg.set(Math.round(val));
                }
                if (badgeEl) badgeEl.textContent = cfg.get() + cfg.unit;
            }
        }

        directInput.style.display = 'none';
        if (badgeEl) badgeEl.style.display = '';

        isCommittingDirectInput = false;
    }

    function updateStepPillUI() {
        const smallBtn = document.getElementById('stepSmallBtn');
        const largeBtn = document.getElementById('stepLargeBtn');
        if (smallBtn) smallBtn.classList.toggle('active', currentStepMode === 'small');
        if (largeBtn) largeBtn.classList.toggle('active', currentStepMode === 'large');
    }

    function stepCurrentProp(direction) {
        if (!currentStepperProp) return;
        const cfg = getStepperConfig(currentStepperProp);
        if (!cfg) return;
        cancelDirectInput();
        const step = currentStepMode === 'large' ? cfg.largeStep : cfg.smallStep;
        const cur = cfg.get();
        let next = cur + (direction > 0 ? step : -step);
        if (cfg.min !== undefined) next = Math.max(cfg.min, next);
        if (cfg.max !== undefined) next = Math.min(cfg.max, next);
        cfg.set(next);

        const badgeEl = document.getElementById('stepperBadge');
        if (badgeEl) badgeEl.textContent = cfg.get() + cfg.unit;
    }

    function closeDockStepperPopover() {
        stopHoldRepeat();
        cancelDirectInput();
        const popover = document.getElementById('dock3DStepperPopover');
        if (popover) popover.style.display = 'none';
        document.querySelectorAll('.dock-3d-btn[data-prop]').forEach(b => b.classList.remove('popover-open'));
        currentStepperProp = null;
    }

    function openDockStepperPopover(propKey, targetBtn) {
        const popover = document.getElementById('dock3DStepperPopover');
        const cfg = getStepperConfig(propKey);
        if (!popover || !cfg) return;

        if (currentStepperProp === propKey && popover.style.display !== 'none') {
            closeDockStepperPopover();
            return;
        }

        stopHoldRepeat();
        cancelDirectInput();

        currentStepperProp = propKey;

        const titleEl = document.getElementById('stepperTitle');
        const badgeEl = document.getElementById('stepperBadge');
        if (titleEl) titleEl.textContent = cfg.title;
        if (badgeEl) badgeEl.textContent = cfg.get() + cfg.unit;

        updateStepPillUI();

        document.querySelectorAll('.dock-3d-btn[data-prop]').forEach(b => b.classList.remove('popover-open'));
        if (targetBtn) targetBtn.classList.add('popover-open');

        popover.style.removeProperty('transform');
        popover.style.removeProperty('animation');
        popover.style.removeProperty('right');
        popover.style.display = 'block';
        if (targetBtn) {
            const bRect = targetBtn.getBoundingClientRect();
            const popW = popover.offsetWidth || 200;
            const popH = popover.offsetHeight || 72;
            let left = bRect.left + (bRect.width / 2) - (popW / 2);
            left = Math.max(8, Math.min(window.innerWidth - popW - 8, left));
            popover.style.left = left + 'px';

            const spaceBelow = window.innerHeight - bRect.bottom;
            if (spaceBelow >= popH + 10) {
                popover.style.top = (bRect.bottom + 6) + 'px';
                popover.style.bottom = 'auto';
            } else {
                popover.style.bottom = (window.innerHeight - bRect.top + 8) + 'px';
                popover.style.top = 'auto';
            }
        }
        const stepperHeader = popover.querySelector('.stepper-popover-header');
        if (stepperHeader && typeof window.makeFloatingPanelDraggable === 'function') {
            window.makeFloatingPanelDraggable(popover, stepperHeader);
        }
    }

    function bindHoldStepper(btn, direction) {
        if (!btn) return;

        function start(e) {
            if (e.button !== undefined && e.button !== 0) return;
            e.stopPropagation();

            stepCurrentProp(direction);
            stopHoldRepeat();

            holdTimer = setTimeout(() => {
                repeatInterval = setInterval(() => {
                    stepCurrentProp(direction);
                }, 50);
            }, 320);

            const onRelease = () => {
                stopHoldRepeat();
                window.removeEventListener('mouseup', onRelease, true);
                window.removeEventListener('touchend', onRelease, true);
                window.removeEventListener('touchcancel', onRelease, true);
            };

            window.addEventListener('mouseup', onRelease, true);
            window.addEventListener('touchend', onRelease, true);
            window.addEventListener('touchcancel', onRelease, true);
        }

        btn.addEventListener('mousedown', start);
        btn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            start(e);
        }, { passive: false });

        btn.addEventListener('mouseleave', () => stopHoldRepeat());
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
        });
        btn.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                stepCurrentProp(direction);
            }
        });
    }

    function updateDock3DControlsState() {
        const engine = getEngine();
        if (!engine) return;
        const state = engine.getState();

        if (window.DockContextManager) {
            if (state.active && state.selected) {
                window.DockContextManager.on3DElementSelected(engine.getActiveElement());
            } else if (!state.selected) {
                const has2D = Array.isArray(window.selectedElements) && window.selectedElements.length > 0;
                if (has2D) {
                    window.DockContextManager.onElementSelected(window.selectedElements[0]);
                } else {
                    window.DockContextManager.onElementDeselected();
                }
            }
        }

        const btnFree = document.getElementById('dock3DBtnFree');
        const btnGizmo = document.getElementById('dock3DBtnGizmo');
        const btnDockGizmoToggle = document.getElementById('dock3DGizmoToggleBtn');
        const dockPanelBtn = document.getElementById('dock3DPanelBtn');
        const panelOpenNow = engine.isStudioPanelOpen();
        if (btnFree) btnFree.classList.toggle('active', !state.gizmoActive);
        if (btnGizmo) btnGizmo.classList.toggle('active', !!state.gizmoActive);
        if (btnDockGizmoToggle) {
            btnDockGizmoToggle.classList.toggle('active', !!state.gizmoActive);
            btnDockGizmoToggle.classList.toggle('btn-accent', !!state.gizmoActive);
            btnDockGizmoToggle.title = state.gizmoActive ? '3D Gizmo Kapat' : '3D Gizmo Aç';
        }
        if (dockPanelBtn) {
            dockPanelBtn.classList.toggle('active', panelOpenNow);
            dockPanelBtn.classList.toggle('btn-accent', panelOpenNow);
        }
        const revertDockBtn = document.getElementById('dock3DRevert2DBtn');
        if (revertDockBtn) {
            const active3DEl = engine.getActiveElement();
            revertDockBtn.style.display = (state.active && state.selected && active3DEl && active3DEl.source2DSnapshot) ? 'inline-flex' : 'none';
        }

        const dock3D = document.getElementById('dock3DControls');
        const divider = document.getElementById('dock3DDivider');
        if (!dock3D) return;

        if (!state.active) {
            dock3D.style.display = 'none';
            if (divider) divider.style.display = 'none';
            closeDockStepperPopover();
            return;
        }

        dock3D.style.display = 'inline-flex';
        if (divider) divider.style.display = 'none';

        const dock2D = document.getElementById('dock2DControls');
        const dock2DDiv = document.getElementById('dock2DDivider');
        if (dock2D) dock2D.style.display = 'none';
        if (dock2DDiv) dock2DDiv.style.display = 'none';

        if (window.DockContextManager && state.selected) {
            window.DockContextManager.on3DElementSelected(engine.getActiveElement());
        }

        if (!state.dockTarget) state.dockTarget = 'item';
        const isSun = (state.dockTarget === 'sun');

        const targetItemBtn = dock3D.querySelector('#dock3DTargetItemBtn');
        const targetSunBtn = dock3D.querySelector('#dock3DTargetSunBtn');

        if (targetItemBtn) targetItemBtn.classList.toggle('active', !isSun && !!state.selected);
        if (targetSunBtn) targetSunBtn.classList.toggle('active', isSun);

        const btnX = dock3D.querySelector('#dock3DBtnX');
        const btnY = dock3D.querySelector('#dock3DBtnY');
        const btnZ = dock3D.querySelector('#dock3DBtnZ');
        const btnDepth = dock3D.querySelector('#dock3DBtnDepth');
        const btnWidth = dock3D.querySelector('#dock3DBtnWidth');
        const btnElev = dock3D.querySelector('#dock3DBtnElev');

        if (btnX) btnX.title = isSun ? 'Güneş Dikey Eğim Açısı' : 'X Eğim Açısı';
        if (btnY) btnY.title = isSun ? 'Güneş Yatay Dönüş Açısı' : 'Y Yatay Açısı';
        if (btnZ) btnZ.title = isSun ? 'Güneş Yanal Yatırma Açısı' : 'Z Yatırma Açısı';
        if (btnDepth) btnDepth.title = isSun ? 'Güneş Derinlik Konumu (Z)' : '3D Kalınlık ve Derinlik';
        if (btnWidth) btnWidth.title = isSun ? 'Güneş Yatay Konumu (X)' : 'Öge Genişliği';
        if (btnElev) btnElev.title = isSun ? 'Güneş Yükseklik Konumu (Y)' : 'Yerden Yükseklik';

        refreshDockStepperPopoverUI();
    }

    function initDock3DControls() {
        const engine = getEngine();
        if (!engine) return;

        const btnFree = document.getElementById('dock3DBtnFree');
        if (btnFree && btnFree.dataset.bound !== 'true') {
            btnFree.dataset.bound = 'true';
            btnFree.onclick = () => {
                engine.toggleGizmo(false);
                updateDock3DControlsState();
            };
        }

        const btnGizmo = document.getElementById('dock3DBtnGizmo');
        if (btnGizmo && btnGizmo.dataset.bound !== 'true') {
            btnGizmo.dataset.bound = 'true';
            btnGizmo.onclick = () => {
                engine.toggleGizmo(true);
                updateDock3DControlsState();
            };
        }

        const dock3D = document.getElementById('dock3DControls');
        if (!dock3D || dock3D.dataset.bound === 'true') return;
        dock3D.dataset.bound = 'true';

        const targetItemBtn = dock3D.querySelector('#dock3DTargetItemBtn');
        if (targetItemBtn) {
            targetItemBtn.onclick = () => {
                const state = engine.getState();
                state.dockTarget = 'item';
                state.sunGizmoVisible = false;
                engine.setSelected(true);
                updateDock3DControlsState();
                refreshDockStepperPopoverUI();
            };
        }

        const targetSunBtn = dock3D.querySelector('#dock3DTargetSunBtn');
        if (targetSunBtn) {
            targetSunBtn.onclick = () => {
                const state = engine.getState();
                const nextVis = !(state.dockTarget === 'sun' && state.sunGizmoVisible);
                engine.toggleSunGizmo(nextVis);
                const gizmoOverlayEl = engine.getGizmoOverlayEl();
                if (nextVis && gizmoOverlayEl) {
                    const sunEl = gizmoOverlayEl.querySelector('#threeDGizmoSun');
                    if (sunEl) {
                        sunEl.style.transform = 'translate(-50%, -50%) scale(1.35)';
                        sunEl.style.boxShadow = '0 0 24px rgba(245, 158, 11, 1)';
                        setTimeout(() => {
                            if (sunEl) {
                                sunEl.style.transform = 'translate(-50%, -50%) scale(1)';
                                sunEl.style.boxShadow = '';
                            }
                        }, 360);
                    }
                }
                refreshDockStepperPopoverUI();
            };
        }

        dock3D.querySelectorAll('.dock-3d-btn[data-prop]').forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                openDockStepperPopover(btn.getAttribute('data-prop'), btn);
            };
        });

        const popover = document.getElementById('dock3DStepperPopover');
        if (popover && popover.dataset.bound !== 'true') {
            popover.dataset.bound = 'true';

            const btnDown = document.getElementById('stepperBtnDown');
            const btnUp = document.getElementById('stepperBtnUp');
            const closeBtn = document.getElementById('stepperCloseBtn');
            const smallBtn = document.getElementById('stepSmallBtn');
            const largeBtn = document.getElementById('stepLargeBtn');
            const badgeEl = document.getElementById('stepperBadge');
            const directInput = document.getElementById('stepperDirectInput');

            if (btnDown) bindHoldStepper(btnDown, -1);
            if (btnUp) bindHoldStepper(btnUp, 1);
            if (badgeEl) {
                badgeEl.onclick = (e) => {
                    e.stopPropagation();
                    startDirectInput();
                };
            }
            if (directInput) {
                directInput.onclick = (e) => e.stopPropagation();
                directInput.onkeydown = (e) => {
                    e.stopPropagation();
                    if (e.key === 'Enter') commitDirectInput();
                    else if (e.key === 'Escape') cancelDirectInput();
                };
                directInput.onblur = () => commitDirectInput();
            }
            if (closeBtn) {
                closeBtn.onclick = (e) => {
                    e.stopPropagation();
                    closeDockStepperPopover();
                };
            }
            if (smallBtn) {
                smallBtn.onclick = (e) => {
                    e.stopPropagation();
                    currentStepMode = 'small';
                    updateStepPillUI();
                };
            }
            if (largeBtn) {
                largeBtn.onclick = (e) => {
                    e.stopPropagation();
                    currentStepMode = 'large';
                    updateStepPillUI();
                };
            }

            document.addEventListener('mousedown', (e) => {
                if (popover.style.display !== 'none' && !popover.contains(e.target) && !e.target.closest('.dock-3d-btn[data-prop]')) {
                    closeDockStepperPopover();
                }
            });
        }

        const centerBtn = dock3D.querySelector('#dock3DCenterBtn');
        if (centerBtn) centerBtn.onclick = () => engine.centerOnScreen();

        const resetBtn = dock3D.querySelector('#dock3DResetBtn');
        if (resetBtn) resetBtn.onclick = () => engine.resetToDefaults();
    }

    window.ThreeDDockControls = {
        init: initDock3DControls,
        updateState: updateDock3DControlsState,
        refreshStepper: refreshDockStepperPopoverUI,
        closeStepper: closeDockStepperPopover
    };
})(window);
