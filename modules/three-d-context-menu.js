/**
 * modules/three-d-context-menu.js
 * 3D ögeler için sağ tık kısayol menüsü (konumlandırma, döndürme, katman, şekil ve hızlı işlemler).
 * modules/three-d-engine.js içinden modüler olarak ayrıştırılmıştır (Paket 3D).
 */
(function (window) {
    'use strict';

    function openContextMenu(targetEl, clientX, clientY) {
        const engine = window.ThreeDEngine;
        if (!engine) return;
        const state = typeof engine.getState === 'function' ? engine.getState() : {};

        if (typeof targetEl === 'number' && typeof clientX === 'number') {
            const tempX = targetEl;
            const tempY = clientX;
            targetEl = clientY;
            clientX = tempX;
            clientY = tempY;
        }

        // Çoklu 3D Seçim Koruma: Eğer 2 veya fazla 3D öge seçiliyse çoklu menüyü aç
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            const multi = window.ThreeDGrouping.getSelected3DElements();
            if (multi.length > 1) {
                window.ThreeDGrouping.openMulti3DContextMenu(clientX, clientY);
                return;
            }
        }

        const el = targetEl || engine.getActiveElement();
        if (!el) return;

        if (el !== engine.getActiveElement()) {
            engine.setActiveElement(el);
            engine.setSelected(true);
        }

        const existing = document.getElementById('app-custom-context-menu');
        if (existing) existing.remove();

        const menu = document.createElement('div');
        menu.id = 'app-custom-context-menu';
        menu.className = 'app-context-menu';
        menu.style.zIndex = '100000';

        const itemName = el.name || '3D Öğe';
        const isElem3D = (el.elementType === 'element_3d' && !el.customGltfModel);
        const activeShape = el.shapeMode || (el.isExactSilhouette ? 'silhouette' : (el.isRound ? 'coin' : 'card'));

        menu.innerHTML = `
            <div class="app-context-header" id="acm-drag-header" title="Sürüklemek için basılı tutun">
                <span style="display:flex; align-items:center; gap:6px; pointer-events:none; font-weight:700;">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
                    <span>${itemName}</span>
                </span>
                <button class="acm-close-btn" id="acm-close-btn" title="Kapat">✕</button>
            </div>

            <button class="app-context-item item-3d" id="acm3d-toggle-gizmo" style="font-weight:700;">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#00d2ff" stroke-width="2.2"><path d="M12 2v20M2 12h20M12 2l3 3M12 2L9 5M22 12l-3-3M22 12l-3 3M12 22l3-3M12 22l-3-3M2 12l3-3M2 12l3 3"/></svg>
                <span>${state.gizmoActive ? '3D Gizmo Kapat' : '3D Gizmo Aç'}</span>
            </button>
            <button class="app-context-item item-3d" id="acm3d-open-studio-panel" style="font-weight:700;">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
                <span>Düzenleme Paneli</span>
            </button>
            ${el.source2DSnapshot ? `
            <button class="app-context-item" id="acm3d-revert-2d">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                <span>2D'ye Dön</span>
            </button>
            ` : ''}
            <div class="acm-divider"></div>

            ${isElem3D ? `
            <div class="acm-section-label">💎 3D ŞEKİL FORMU</div>
            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:4px; margin-bottom:4px;">
                <button class="acm-grid-btn ${activeShape === 'silhouette' ? 'active' : ''}" id="acm3d-shape-sil" title="Katı Silüet"><span style="font-size:10.5px;">Silüet</span></button>
                <button class="acm-grid-btn ${activeShape === 'coin' ? 'active' : ''}" id="acm3d-shape-coin" title="Daire Rozet"><span style="font-size:10.5px;">Rozet</span></button>
                <button class="acm-grid-btn ${activeShape === 'card' ? 'active' : ''}" id="acm3d-shape-card" title="Kart Plaket"><span style="font-size:10.5px;">Plaket</span></button>
            </div>
            ` : ''}

            <div class="acm-section-label">📐 DURUŞ VE AÇI</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; margin-bottom:4px;">
                <button class="acm-grid-btn ${el.orientation === 'flat' ? 'active' : ''}" id="acm3d-orient-flat" title="Zemin ve Duvara Yatık"><span>Yatık</span></button>
                <button class="acm-grid-btn ${el.orientation === 'standing' ? 'active' : ''}" id="acm3d-orient-stand" title="Zemine Dik / Tabela"><span>Dik</span></button>
            </div>
            <button class="app-context-item" id="acm3d-ground">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><line x1="2" y1="20" x2="22" y2="20"/><path d="m7 15 5 5 5-5"/><line x1="12" y1="4" x2="12" y2="20"/></svg>
                <span>Zemine Oturt</span>
            </button>
            <button class="app-context-item" id="acm3d-align-camera">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                <span>Kameraya Çevir</span>
            </button>
            <button class="app-context-item" id="acm3d-flip-face">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2"><path d="m3 12 7-7v4h8v6h-8v4z"/></svg>
                <span>Yüzü Ters Çevir</span>
            </button>

            <div class="acm-section-label">🎯 SAYFADA KONUMLANDIR</div>
            <div class="acm-grid-btns">
                <button class="acm-grid-btn" id="acm3d-pos-top-left" title="Sol Üst"><span>↖ Sol Üst</span></button>
                <button class="acm-grid-btn" id="acm3d-pos-top-center" title="Üst Orta"><span>⬆ Üst Orta</span></button>
                <button class="acm-grid-btn" id="acm3d-pos-top-right" title="Sağ Üst"><span>↗ Sağ Üst</span></button>
                <button class="acm-grid-btn" id="acm3d-pos-middle-left" title="Orta Sol"><span>⬅ Orta Sol</span></button>
                <button class="acm-grid-btn" id="acm3d-pos-center" title="Sayfa Merkezi" style="background:rgba(56,189,248,0.2); border-color:#38bdf8; color:#fff; font-weight:bold;"><span>🎯 Merkez</span></button>
                <button class="acm-grid-btn" id="acm3d-pos-middle-right" title="Orta Sağ"><span>➡ Orta Sağ</span></button>
                <button class="acm-grid-btn" id="acm3d-pos-bottom-left" title="Sol Alt"><span>↙ Sol Alt</span></button>
                <button class="acm-grid-btn" id="acm3d-pos-bottom-center" title="Alt Orta"><span>⬇ Alt Orta</span></button>
                <button class="acm-grid-btn" id="acm3d-pos-bottom-right" title="Sağ Alt"><span>↘ Sağ Alt</span></button>
            </div>

            <div class="acm-section-label">🔄 BOYUT VE DÖNDÜRME</div>
            <button class="app-context-item" id="acm3d-rot-cw">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
                <span>90° Döndür</span>
            </button>
            <button class="app-context-item" id="acm3d-rot-reset">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                <span>Açıları Sıfırla</span>
            </button>
            <button class="app-context-item" id="acm3d-center-model">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/></svg>
                <span>Modeli Merkezle</span>
            </button>
            <button class="app-context-item" id="acm3d-align-base">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><path d="M12 3v13m-4-4 4 4 4-4M3 21h18"/></svg>
                <span>Tabana Oturt</span>
            </button>
            <button class="app-context-item" id="acm3d-scale-up">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
                <span>Büyüt</span>
            </button>
            <button class="app-context-item" id="acm3d-scale-down">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
                <span>Küçült</span>
            </button>

            <div class="acm-section-label">🛠️ HIZLI ARAÇLAR</div>
            <button class="app-context-item item-lock" id="acm3d-lock">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="${el.locked ? '#ef4444' : '#f59e0b'}" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <span>${el.locked ? 'Kilidi Aç' : 'Kilitle'}</span>
            </button>
            ${el.groupId ? `
            <button class="app-context-item" id="acm3d-ungroup-single">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><path d="m10 10 4 4m0-4-4 4"/></svg>
                <span>Grubu Dağıt</span>
            </button>
            ` : ''}

            <div class="acm-section-label">📑 KATMAN SIRALAMASI</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; margin-bottom:4px;">
                <button class="acm-grid-btn" id="acm3d-step-forward" title="1 Katman Öne Al"><span style="font-size:11px;">Öne Al</span></button>
                <button class="acm-grid-btn" id="acm3d-step-backward" title="1 Katman Arkaya Gönder"><span style="font-size:11px;">Geriye At</span></button>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; margin-bottom:4px;">
                <button class="acm-grid-btn" id="acm3d-front" title="En Üst Katmana Getir"><span style="font-size:11px;">En Öne</span></button>
                <button class="acm-grid-btn" id="acm3d-back" title="En Alt Katmana Gönder"><span style="font-size:11px;">En Arkaya</span></button>
            </div>
            <button class="app-context-item" id="acm3d-mirror-opposite">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2.2"><path d="M12 3v18"/><path d="M8 7l-5 5 5 5"/><path d="M16 7l5 5-5 5"/></svg>
                <span>Karşıya Aynala</span>
            </button>
            <button class="app-context-item" id="acm3d-duplicate">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#818cf8" stroke-width="2.2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                <span>Çoğalt</span>
            </button>

            <div class="acm-divider"></div>
            <button class="app-context-item item-delete" id="acm3d-delete">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2.2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                <span>Sil</span>
            </button>
        `;

        document.body.appendChild(menu);

        const menuWidth = 195;
        const menuHeight = menu.offsetHeight || 380;
        let posX = (typeof clientX === 'number' && clientX > 0) ? clientX + 10 : 200;
        let posY = (typeof clientY === 'number' && clientY > 0) ? clientY + 10 : 150;

        if (posX + menuWidth > window.innerWidth - 10) posX = window.innerWidth - menuWidth - 10;
        if (posY + menuHeight > window.innerHeight - 10) posY = window.innerHeight - menuHeight - 10;
        if (posX < 10) posX = 10;
        if (posY < 10) posY = 10;

        menu.style.left = posX + 'px';
        menu.style.top = posY + 'px';

        const closeMenu = () => {
            if (menu.parentElement) menu.remove();
            document.removeEventListener('pointerdown', onDocClick, true);
            document.removeEventListener('keydown', onKeyDown, true);
        };

        const onDocClick = (e) => {
            if (menu._wasDraggedRecently) return;
            if (e.target && (e.target.closest('#app-custom-context-menu') || menu.contains(e.target))) return;
            closeMenu();
        };
        const onKeyDown = (e) => {
            if (e.key === 'Escape') closeMenu();
        };

        setTimeout(() => {
            document.addEventListener('pointerdown', onDocClick, true);
            document.addEventListener('keydown', onKeyDown, true);
        }, 30);

        const header = menu.querySelector('#acm-drag-header');
        if (header && typeof window.makeFloatingPanelDraggable === 'function') {
            window.makeFloatingPanelDraggable(menu, header);
        }

        const closeBtn = menu.querySelector('#acm-close-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                closeMenu();
            });
        }

        const bindItem = (id, fn, autoClose = false) => {
            const btn = menu.querySelector(id);
            if (!btn) return;
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (autoClose) closeMenu();
                setTimeout(() => {
                    try { fn(e); } catch (err) { console.error('3D Context action error:', err); }
                }, 10);
            });
        };

        const syncRender = () => {
            engine.updatePlaneTransform(el);
            engine.updateContentTransform(el);
            engine.updateGizmoPositions();
            engine.syncControlsUI();
            if (typeof engine.notifyExternalUpdates === 'function') engine.notifyExternalUpdates();
            engine.requestRender();
        };

        bindItem('#acm3d-open-studio-panel', () => engine.openStudio(true, false, true), true);

        const refreshShapeBtns = (activeId) => {
            ['#acm3d-shape-sil', '#acm3d-shape-coin', '#acm3d-shape-card'].forEach(sel => {
                const node = menu.querySelector(sel);
                if (node) node.classList.toggle('active', sel === activeId);
            });
        };
        bindItem('#acm3d-shape-sil', () => { engine.setShapeMode('silhouette', el); refreshShapeBtns('#acm3d-shape-sil'); });
        bindItem('#acm3d-shape-coin', () => { engine.setShapeMode('coin', el); refreshShapeBtns('#acm3d-shape-coin'); });
        bindItem('#acm3d-shape-card', () => { engine.setShapeMode('card', el); refreshShapeBtns('#acm3d-shape-card'); });

        const refreshOrientBtns = (mode) => {
            const fBtn = menu.querySelector('#acm3d-orient-flat');
            const sBtn = menu.querySelector('#acm3d-orient-stand');
            if (fBtn) fBtn.classList.toggle('active', mode === 'flat');
            if (sBtn) sBtn.classList.toggle('active', mode === 'standing');
        };
        bindItem('#acm3d-orient-flat', () => {
            if (el === engine.getActiveElement()) state.orientation = 'flat';
            el.orientation = 'flat';
            refreshOrientBtns('flat');
            syncRender();
        });
        bindItem('#acm3d-orient-stand', () => {
            if (el === engine.getActiveElement()) state.orientation = 'standing';
            el.orientation = 'standing';
            refreshOrientBtns('standing');
            syncRender();
        });

        bindItem('#acm3d-ground', () => {
            if (window.ThreeDAlign && typeof window.ThreeDAlign.groundElements === 'function') {
                window.ThreeDAlign.groundElements(el);
            } else {
                el.planeElevation = 0;
                el.posZ = 0;
                if (el === engine.getActiveElement()) {
                    state.planeElevation = 0;
                    state.posZ = 0;
                }
                syncRender();
            }
        });
        bindItem('#acm3d-align-camera', () => {
            if (window.ThreeDAlign && typeof window.ThreeDAlign.alignToCamera === 'function') {
                window.ThreeDAlign.alignToCamera(el);
            } else {
                el.planePitch = 0;
                el.planeYaw = 0;
                el.planeRoll = 0;
                el.planeLocalRot = 0;
                el.itemPitch = 0;
                el.itemRoll = 0;
                if (el === engine.getActiveElement()) engine.syncStateFromActiveElement();
                syncRender();
            }
        });
        bindItem('#acm3d-flip-face', () => {
            const normalizeDeg = (deg) => {
                let d = ((deg % 360) + 360) % 360;
                if (d > 180) d -= 360;
                return Math.round(d);
            };
            const selfPivoted = typeof engine.isSelfPivotedElement === 'function' && engine.isSelfPivotedElement(el);
            if (selfPivoted) {
                const nextRot = normalizeDeg((el.planeLocalRot || 0) + 180);
                el.planeLocalRot = nextRot;
                if (el === engine.getActiveElement()) state.planeLocalRot = nextRot;
                engine.updateContentTransform(el);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function') {
                    window.ThreeDGrouping.propagateRotationDelta(el, 180, 0, 0, 'item');
                }
            } else {
                const nextYaw = normalizeDeg((el.planeYaw || 0) + 180);
                el.planeYaw = nextYaw;
                if (el === engine.getActiveElement()) state.planeYaw = nextYaw;
                engine.updatePlaneTransform(el);
                engine.updateContentTransform(el);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function') {
                    window.ThreeDGrouping.propagateRotationDelta(el, 180, 0, 0, 'plane');
                }
            }
            engine.updateGizmoPositions();
            engine.syncControlsUI();
            if (typeof engine.notifyExternalUpdates === 'function') engine.notifyExternalUpdates();
            engine.requestRender();
        });

        const trigger3DPos = (pk) => {
            if (Array.isArray(window.selectedElements) && window.selectedElements.length > 0 && typeof window.multiSelectPositionOnPage === 'function') {
                window.multiSelectPositionOnPage(pk);
            } else {
                engine.align3DElement(el, pk);
            }
        };
        ['top-left', 'top-center', 'top-right', 'middle-left', 'center', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right'].forEach(pk => {
            bindItem('#acm3d-pos-' + pk, () => trigger3DPos(pk));
        });

        bindItem('#acm3d-rot-cw', () => {
            const cur = el.planeLocalRot || 0;
            let next = Math.round(cur / 90) * 90 + 90;
            while (next > 180) next -= 360;
            while (next < -180) next += 360;
            let deltaYaw = next - cur;
            while (deltaYaw > 180) deltaYaw -= 360;
            while (deltaYaw < -180) deltaYaw += 360;
            el.planeLocalRot = next;
            state.planeLocalRot = next;
            engine.updateContentTransform(el);
            engine.updateGizmoPositions();
            engine.syncControlsUI();
            if (typeof engine.notifyExternalUpdates === 'function') engine.notifyExternalUpdates();
            engine.requestRender();
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && deltaYaw !== 0) {
                window.ThreeDGrouping.propagateRotationDelta(el, deltaYaw, 0, 0, 'item');
            }
        });
        bindItem('#acm3d-rot-reset', () => {
            el.orientation = 'flat';
            el.planePitch = 0;
            el.planeYaw = 0;
            el.planeRoll = 0;
            el.planeLocalRot = 0;
            el.planeElevation = 0;
            el.itemPitch = 0;
            el.itemRoll = 0;
            el.contentQuat = null;
            el._gizmoAngles = null;
            state.orientation = 'flat';
            state.planePitch = 0;
            state.planeYaw = 0;
            state.planeRoll = 0;
            state.planeLocalRot = 0;
            state.planeElevation = 0;
            state.itemPitch = 0;
            state.itemRoll = 0;
            engine.updatePlaneTransform(el);
            engine.updateGizmoPositions();
            engine.syncControlsUI();
            if (typeof engine.notifyExternalUpdates === 'function') engine.notifyExternalUpdates();
            engine.requestRender();
        });
        bindItem('#acm3d-center-model', () => typeof engine.autoCenterActiveElement === 'function' && engine.autoCenterActiveElement('center'));
        bindItem('#acm3d-align-base', () => typeof engine.autoCenterActiveElement === 'function' && engine.autoCenterActiveElement('base'));

        const applyScaleFactor = (mult) => {
            const hasMultiple = (window.selectedElements && window.selectedElements.length > 0) ||
                (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function' && window.ThreeDGrouping.getSelected3DElements().length > 1);
            if (hasMultiple && typeof window.multiSelectScale === 'function') {
                window.multiSelectScale(mult);
            } else {
                const oldSc = el.planeScale || 1.0;
                const sc = Math.max(0.2, Math.min(3.0, parseFloat((oldSc * mult).toFixed(2))));
                el.planeScale = sc;
                state.planeScale = sc;
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateScaleDelta === 'function') {
                    window.ThreeDGrouping.propagateScaleDelta(el, sc, oldSc);
                }
                engine.updatePlaneTransform(el);
                engine.updateGizmoPositions();
                engine.syncControlsUI();
                if (typeof engine.notifyExternalUpdates === 'function') engine.notifyExternalUpdates();
                engine.requestRender();
            }
        };
        bindItem('#acm3d-scale-up', () => applyScaleFactor(1.15));
        bindItem('#acm3d-scale-down', () => applyScaleFactor(0.85));

        bindItem('#acm3d-lock', () => {
            el.locked = !el.locked;
            const lockBtn = menu.querySelector('#acm3d-lock');
            if (lockBtn) {
                const span = lockBtn.querySelector('span');
                const svg = lockBtn.querySelector('svg');
                if (span) span.textContent = el.locked ? 'Kilidi Aç' : 'Kilitle';
                if (svg) svg.setAttribute('stroke', el.locked ? '#ef4444' : '#f59e0b');
            }
            if (typeof window.renderLayers === 'function') window.renderLayers();
            if (typeof engine.notifyExternalUpdates === 'function') engine.notifyExternalUpdates();
            if (typeof window.recordHistory === 'function') {
                window.recordHistory(el.locked ? '3D Öge Kilitlendi' : '3D Öge Kilidi Açıldı', true);
            }
        });
        bindItem('#acm3d-ungroup-single', () => {
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.ungroupElements === 'function') {
                window.ThreeDGrouping.ungroupElements(el.groupId);
            }
        }, true);
        bindItem('#acm3d-toggle-gizmo', () => {
            engine.toggleGizmo(!state.gizmoActive || state.cornerPinActive);
        }, true);

        bindItem('#acm3d-step-forward', () => engine.bringElementForward(el));
        bindItem('#acm3d-step-backward', () => engine.sendElementBackward(el));
        bindItem('#acm3d-front', () => engine.bringElementToFront(el));
        bindItem('#acm3d-back', () => engine.sendElementToBack(el));

        bindItem('#acm3d-mirror-opposite', () => {
            if (window.MirrorAdapter && typeof window.MirrorAdapter.mirrorSelection === 'function') {
                window.MirrorAdapter.mirrorSelection({ axis: 'x' });
            } else {
                engine.mirrorElement(el, { axis: 'x' });
                if (typeof window.recordHistory === 'function') window.recordHistory('Karşıya Aynalandı', true);
            }
        }, true);
        bindItem('#acm3d-duplicate', () => engine.duplicate3DElement(el));
        bindItem('#acm3d-revert-2d', () => engine.revert3DTo2D(el), true);
        bindItem('#acm3d-delete', () => engine.delete3DElement(el.id), true);
    }

    window.ThreeDContextMenu = {
        open: openContextMenu
    };
})(window);
