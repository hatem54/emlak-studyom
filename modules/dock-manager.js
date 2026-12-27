/**
 * ============================================================================
 * ⚡ Emlak Stüdyom - Dinamik Tuval Altı Kısayol Yöneticisi (Dock Context Manager)
 * modules/dock-manager.js
 * ============================================================================
 *
 * - Kullanıcının seçtiği buton, sekme veya araca göre tuval altına anlık kısayollar yükler
 * - Tuval altının ASLA alt sıraya taşmamasını ve dikeyde şişmemesini sağlar
 * - Sadece aktif duruma ait en fazla 3-4 hayati mikro butonu gösterir
 */

(function(window) {
    'use strict';

    const DockContextManager = {
        currentContext: 'data',
        selectedElement: null,
        selected3DElement: null,
        _initialized: false,

        /**
         * Modül Başlatıcı
         */
        init: function() {
            if (this._initialized) return;
            this._initialized = true;

            // Aktif sekmenin kısayollarını yükle
            const activeTabBtn = document.querySelector('#mainTabs .tab-btn.active');
            const initialTab = activeTabBtn ? activeTabBtn.dataset.tab : 'data';
            this.setContext(initialTab || 'data');

            this.bindTabButtons();
            this.hookCoreFunctions();

            // Tuval altı dock yatay kaydırma koruması (asla taşmama ve her butona her zaman erişim garantisi)
            const dock = document.getElementById('canvasBottomDock');
            if (dock) {
                dock.addEventListener('wheel', (e) => {
                    if (dock.scrollWidth > dock.clientWidth) {
                        e.preventDefault();
                        dock.scrollLeft += (e.deltaY || e.deltaX) * 0.8;
                    }
                }, { passive: false });
            }
        },

        /**
         * Sol Panel Ana Sekme Butonlarını Dinle
         */
        bindTabButtons: function() {
            const tabs = document.querySelectorAll('#mainTabs .tab-btn');
            tabs.forEach(btn => {
                btn.addEventListener('click', () => {
                    const hasSelected2D = !!(this.selectedElement || document.querySelector('.el-selected'));
                    const hasSelected3D = !!(window.ThreeDEngine && window.ThreeDEngine.isSelected && window.ThreeDEngine.isSelected());
                    if (hasSelected2D || hasSelected3D) return;
                    const tab = btn.dataset.tab;
                    if (tab) {
                        this.setContext(tab);
                    } else {
                        const txt = (btn.textContent || '').toLowerCase();
                        if (txt.includes('yazı') || txt.includes('metin') || txt.includes('text') || txt.includes('font')) {
                            this.setContext('element');
                        }
                    }
                });
            });
        },

        /**
         * Çekirdek Fonksiyonları Otonom Kancalarla (Hook) Bağla
         */
        hookCoreFunctions: function() {
            // 1. switchTab Kancası
            if (typeof window.switchTab === 'function' && !window._dockSwitchTabHooked) {
                window._dockSwitchTabHooked = true;
                const origSwitchTab = window.switchTab;
                window.switchTab = (name) => {
                    const prevContext = this.currentContext;
                    origSwitchTab(name);
                    if (prevContext === 'create-template' && name !== 'create-template') {
                        document.querySelectorAll('.tb-image-frame.selected, .tb-image-frame.el-selected, .tb-layout-text.selected, .tb-layout-text.el-selected').forEach(el => {
                            el.classList.remove('selected', 'el-selected');
                        });
                        if (window.TemplateBuilder) {
                            if (typeof window.TemplateBuilder.deselectAll === 'function') window.TemplateBuilder.deselectAll();
                            window.TemplateBuilder.selectedFrame = null;
                        }
                        if (this.selectedElement && this.selectedElement.closest && this.selectedElement.closest('.tb-image-frame, .tb-layout-text')) {
                            this.selectedElement = null;
                        }
                        this.setContext(name);
                        return;
                    }
                    const hasSelected2D = !!(this.selectedElement || document.querySelector('.el-selected'));
                    const hasSelected3D = !!(this.selected3DElement || (window.ThreeDEngine && window.ThreeDEngine.isSelected && window.ThreeDEngine.isSelected()));
                    if (!hasSelected2D && !hasSelected3D) {
                        this.setContext(name);
                    }
                };
            }

            // 2. setDrawMode Kancası
            if (typeof window.setDrawMode === 'function' && !window._dockDrawModeHooked) {
                window._dockDrawModeHooked = true;
                const origSetDrawMode = window.setDrawMode;
                window.setDrawMode = (mode) => {
                    origSetDrawMode(mode);
                    if (mode === 'polygon') {
                        this.setContext('draw_poly');
                    } else if (mode && mode !== 'off') {
                        this.setContext('draw');
                    } else {
                        const activeTabBtn = document.querySelector('#mainTabs .tab-btn.active');
                        const tab = activeTabBtn ? activeTabBtn.dataset.tab : 'data';
                        this.setContext(tab || 'data');
                    }
                };
            }

            // 3. ThreeDEngine 3D Stüdyo Kancaları
            if (window.ThreeDEngine) {
                this._hookThreeD();
            } else {
                window.addEventListener('DOMContentLoaded', () => {
                    if (window.ThreeDEngine) this._hookThreeD();
                });
            }

            // 4. PhotoMasksManager Kancaları
            if (window.PhotoMasksManager) {
                this._hookPhotoMasks();
            } else {
                window.addEventListener('DOMContentLoaded', () => {
                    if (window.PhotoMasksManager) this._hookPhotoMasks();
                });
            }
        },

        _hookThreeD: function() {
            if (window._dockThreeDHooked) return;
            window._dockThreeDHooked = true;
            const engine = window.ThreeDEngine;

            if (typeof engine.openStudio === 'function') {
                const origOpen = engine.openStudio.bind(engine);
                engine.openStudio = async (...args) => {
                    const res = await origOpen(...args);
                    this.setContext('3d');
                    return res;
                };
            }

            if (typeof engine.closeStudio === 'function') {
                const origClose = engine.closeStudio.bind(engine);
                engine.closeStudio = (...args) => {
                    const res = origClose(...args);
                    const activeTabBtn = document.querySelector('#mainTabs .tab-btn.active');
                    const tab = activeTabBtn ? activeTabBtn.dataset.tab : 'settings';
                    this.setContext(tab || 'settings');
                    return res;
                };
            }
        },

        _hookPhotoMasks: function() {
            if (window._dockMasksHooked) return;
            window._dockMasksHooked = true;
            const mgr = window.PhotoMasksManager;

            if (typeof mgr.clickMaskButton === 'function') {
                const origClickMask = mgr.clickMaskButton.bind(mgr);
                mgr.clickMaskButton = (type) => {
                    origClickMask(type);
                    if (type === 'eraser') {
                        this.setContext('eraser');
                    } else if (type === 'clone') {
                        this.setContext('clone');
                    } else if (type === 'radial' || type === 'linear' || type === 'brush') {
                        this.setContext('mask');
                    } else {
                        this.setContext('photo');
                    }
                };
            }
        },

        /**
         * Aktif Konteksti Değiştir
         * @param {string} contextName - 'data', 'photo', 'eraser', 'clone', 'mask', 'draw', 'draw_poly', 'canva', 'callout', 'icons', 'element', 'layers', 'batch', '3d'
         * @param {any} payload - Ekstra bağlam verisi (örn. seçili element)
         */
        setContext: function(contextName, payload) {
            if (!contextName) return;

            const is3DActive = window.ThreeDEngine && typeof window.ThreeDEngine.isActive === 'function' && window.ThreeDEngine.isActive();

            // Eğer 3D stüdyo açıksa veya contextName === '3d' ise:
            if (contextName === '3d' || (is3DActive && !payload && (this.selected3DElement || (window.ThreeDEngine && window.ThreeDEngine.getActiveElement())))) {
                const el3d = (payload && payload.id) ? payload : (window.ThreeDEngine.getActiveElement ? window.ThreeDEngine.getActiveElement() : this.selected3DElement);
                if (el3d) {
                    this.selected3DElement = el3d;
                    this.selectedElement = null;
                    contextName = '3d';
                    payload = el3d;
                }
            }

            // Eğer bir 2D veya 3D öge seçiliyse kontekste geç
            if (contextName === 'element' || contextName === '3d') {
                if (payload) {
                    if (payload.id && (typeof payload.depth !== 'undefined' || payload.isBaseAligned || payload.estateItemId || (payload.type && String(payload.type).startsWith('3d')))) {
                        this.selected3DElement = payload;
                        this.selectedElement = null;
                        contextName = '3d';
                    } else {
                        this.selectedElement = payload;
                        this.selected3DElement = null;
                        contextName = 'element';
                    }
                }
            }

            this.currentContext = contextName;

            // Hedef grubu bul ve aktif yap (gereksiz sınıf sök/tak animasyonunu önle)
            let targetGroup = document.getElementById(`dockGroup_${contextName}`);
            if (!targetGroup) {
                if (contextName === '3d' || contextName === 'shapes') {
                    targetGroup = document.getElementById('dockGroup_element');
                } else if (contextName === 'brand') {
                    targetGroup = document.getElementById('dockGroup_data');
                } else if (contextName === 'qr') {
                    targetGroup = document.getElementById('dockGroup_font');
                } else {
                    targetGroup = document.getElementById('dockGroup_element') || document.getElementById('dockGroup_data');
                }
            }
            const groups = document.querySelectorAll('.dock-context-group');
            groups.forEach(g => {
                if (g !== targetGroup && g.classList.contains('active')) {
                    g.classList.remove('active');
                }
            });
            if (targetGroup && !targetGroup.classList.contains('active')) {
                targetGroup.classList.add('active');
            }

            // 3D stüdyo açıkken 3D alt kontrolleri (eksenler, gizmo) görünür kalır
            const dock3D = document.getElementById('dock3DControls');
            if (dock3D) {
                dock3D.style.display = is3DActive ? 'inline-flex' : 'none';
            }
            const dockDiv = document.getElementById('dockContextDivider');
            if (dockDiv) {
                dockDiv.style.display = is3DActive ? 'block' : 'none';
            }

            // Durum Değerlerini Senkronize Et
            this.syncStateValues(contextName, payload);
        },

        /**
         * Kısayol Butonlarının İkon ve Etiketlerini Senkronize Et
         */
        syncStateValues: function(contextName, payload) {
            // 1. Element Kilit Durumu (2D & 3D Birleşik)
            if (contextName === 'element' || contextName === '3d') {
                let isLocked = false;
                if (window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) {
                    const el3d = (payload && payload.id) ? payload : (window.ThreeDEngine.getActiveElement ? window.ThreeDEngine.getActiveElement() : null);
                    if (el3d) isLocked = !!el3d.locked;
                } else {
                    const el = payload || this.selectedElement || (window.selectedElements && window.selectedElements[0]) || document.querySelector('.el-selected');
                    if (el) {
                        isLocked = (el.dataset ? el.dataset.locked === 'true' : !!el.locked) || (el.classList && el.classList.contains('locked-el'));
                    }
                }

                ['dockElLockIcon', 'dock3DElLockIcon'].forEach(id => {
                    const icon = document.getElementById(id);
                    if (icon) icon.className = isLocked ? 'fa-solid fa-lock' : 'fa-solid fa-lock-open';
                });
                ['dockElLockLabel', 'dock3DElLockLabel'].forEach(id => {
                    const lbl = document.getElementById(id);
                    if (lbl) lbl.textContent = isLocked ? 'Kilitli' : 'Serbest';
                });
                ['dockElLockIcon', 'dock3DElLockIcon'].forEach(id => {
                    const icon = document.getElementById(id);
                    const dockElLockBtn = icon ? icon.closest('.dock-btn') : null;
                    if (dockElLockBtn) {
                        dockElLockBtn.classList.toggle('lock-active', isLocked);
                        dockElLockBtn.title = isLocked ? 'Kilidi Aç' : 'Kilitle';
                    }
                });
            }

            // 2. Klonlama Modu (Kaynak Seçimi vs Boyama)
            if (contextName === 'clone' && window.CloneStamp) {
                const pickBtn = document.getElementById('dockClonePickBtn');
                const drawBtn = document.getElementById('dockCloneDrawBtn');
                const isPicking = !!window.CloneStamp.isPickingSource;
                if (pickBtn) pickBtn.classList.toggle('btn-accent', isPicking);
                if (drawBtn) drawBtn.classList.toggle('btn-accent', !isPicking);
            }

            // 3. Akıllı Hizalama Buton Senkronizasyonu
            document.querySelectorAll('.dock-snap-btn').forEach(btn => {
                btn.classList.toggle('lock-active', !!window.isSmartGuidesEnabled);
                btn.title = window.isSmartGuidesEnabled ? 'Akıllı Manyetik Hizalamayı Kapat' : 'Akıllı Manyetik Hizalamayı Aç';
            });

            // 4. 3D Eksen Gizmo / Serbest Taşıma ve 2D'ye Dön Buton Senkronizasyonu
            if (contextName === '3d' && window.ThreeDEngine) {
                const isGizmo = (typeof window.ThreeDEngine.isGizmoActive === 'function')
                    ? window.ThreeDEngine.isGizmoActive()
                    : (window.ThreeDEngine.state ? !!window.ThreeDEngine.state.gizmoActive : false);
                const btnFree = document.getElementById('dock3DBtnFree');
                const btnGizmo = document.getElementById('dock3DBtnGizmo');
                const btnDockGizmoToggle = document.getElementById('dock3DGizmoToggleBtn');
                if (btnFree) btnFree.classList.toggle('active', !isGizmo);
                if (btnGizmo) btnGizmo.classList.toggle('active', !!isGizmo);
                if (btnDockGizmoToggle) {
                    btnDockGizmoToggle.classList.toggle('active', !!isGizmo);
                    btnDockGizmoToggle.classList.toggle('btn-accent', !!isGizmo);
                    btnDockGizmoToggle.title = isGizmo ? '3D Gizmo Kapat' : '3D Gizmo Aç';
                }
                const dockPanelBtn = document.getElementById('dock3DPanelBtn');
                if (dockPanelBtn) {
                    const isPanelOpen = (typeof window.ThreeDEngine.isStudioPanelOpen === 'function') ? window.ThreeDEngine.isStudioPanelOpen() : false;
                    dockPanelBtn.classList.toggle('active', !!isPanelOpen);
                    dockPanelBtn.classList.toggle('btn-accent', !!isPanelOpen);
                }
                const revertBtn = document.getElementById('dock3DRevert2DBtn');
                if (revertBtn) {
                    const active3D = payload || (typeof window.ThreeDEngine.getActiveElement === 'function' ? window.ThreeDEngine.getActiveElement() : null);
                    revertBtn.style.display = (active3D && active3D.source2DSnapshot) ? 'inline-flex' : 'none';
                }
            }

            if (typeof window.syncDockHiddenElementsButton === 'function') {
                window.syncDockHiddenElementsButton();
            }
        },

        /**
         * 3D öge seçildiğinde çağrılır
         */
        on3DElementSelected: function(el) {
            this.selected3DElement = el || (window.ThreeDEngine && window.ThreeDEngine.getActiveElement && window.ThreeDEngine.getActiveElement());
            this.selectedElement = null;
            this.setContext('3d', this.selected3DElement);
            if (window.TextStudioExtras && typeof window.TextStudioExtras.syncFrom3D === 'function') {
                window.TextStudioExtras.syncFrom3D(this.selected3DElement);
            }
        },

        /**
         * 2D Tuvalde bir öge seçildiğinde çağrılır
         */
        onElementSelected: function(el) {
            this.selectedElement = el;
            this.selected3DElement = null;
            if (el && el.classList && el.classList.contains('tb-image-frame')) {
                this.setContext('create-template', el);
                if (window.TemplateBuilder) window.TemplateBuilder.updateDockControls(true);
                return;
            }
            this.setContext('element', el);
        },

        /**
         * Öge seçimi kalktığında çağrılır
         */
        onElementDeselected: function() {
            this.selectedElement = null;
            this.selected3DElement = null;
            // Aktif sekmenin kontekstine geri dön
            const activeTabBtn = document.querySelector('#mainTabs .tab-btn.active');
            const tab = activeTabBtn ? activeTabBtn.dataset.tab : 'data';
            this.setContext(tab || 'data');
            if (tab === 'create-template' && window.TemplateBuilder) {
                window.TemplateBuilder.updateDockControls(false);
            }
        }
    };

    window.DockContextManager = DockContextManager;
    window.DockManager = DockContextManager;
    window.syncDockElementLock = function(el) {
        DockContextManager.syncStateValues('element', el);
    };

    window.updateDockContextUI = function(el) {
        if (!el && window._suppressDockDeselect) return;
        if (el) {
            DockContextManager.onElementSelected(el);
        } else {
            DockContextManager.onElementDeselected();
        }
    };

    // =========================================================================
    // ⚡ DOCK KISAYOL EYLEM YARDIMCILARI (Standalone & Reliable Actions)
    // =========================================================================

    /**
     * Çokgen Çizimini Kapat ve Tamamla
     */
    window.finishPolygon = function() {
        if (typeof window.closePolygon === 'function') {
            window.closePolygon();
        } else if (typeof closePolygon === 'function') {
            closePolygon();
        }
    };

    /**
     * Çokgen Çizimini Açık Hat Olarak Bitir (Kapatmadan)
     */
    if (typeof window.finishOpenPolygon !== 'function') {
        window.finishOpenPolygon = function() {
            if (typeof window.finishPolygonPath === 'function') {
                window.finishPolygonPath(false);
            }
        };
    }

    /**
     * Çokgen Çizimini İptal Et ve Temizle
     */
    if (typeof window.cancelPolygon !== 'function') {
        window.cancelPolygon = function() {
            if (typeof window.removeTempPolygonSaber === 'function') window.removeTempPolygonSaber();
            if (typeof window.polygonPoints !== 'undefined') window.polygonPoints = [];
            if (typeof window.polygonBuilding !== 'undefined') window.polygonBuilding = false;
            if (typeof window.redrawAll === 'function') window.redrawAll();
            if (typeof window.setDrawMode === 'function') window.setDrawMode('off');
        };
    }

    /**
     * Çokgenin Son Eklenen Noktasını Geri Al
     */
    if (typeof window.undoPolygonPoint !== 'function') {
        window.undoPolygonPoint = function() {
            if (typeof window.polygonPoints !== 'undefined' && Array.isArray(window.polygonPoints) && window.polygonPoints.length > 0) {
                window.polygonPoints.pop();
                if (typeof window.updateTempPolygonSaber === 'function') window.updateTempPolygonSaber();
                if (typeof window.drawTempPolygon === 'function') window.drawTempPolygon();
            }
        };
    }

    /**
     * Rozet Hazır Şablonu Ekle
     */
    window.addCalloutPreset = function(type) {
        if (typeof window.addSVGCalloutToCanvas !== 'function' || typeof window.CALLOUT_LIBRARY === 'undefined') return;
        const lib = window.CALLOUT_LIBRARY;
        let targetItem = null;
        if (type === 'circle' && lib['arsa'] && lib['arsa'].items) {
            targetItem = lib['arsa'].items[0]; // İmarlı Damga (Daire)
        } else if (type === 'ribbon' && lib['arsa'] && lib['arsa'].items) {
            targetItem = lib['arsa'].items[4] || lib['arsa'].items[0]; // Yatırım Şerit
        } else if (type === 'badge' && lib['fiyat'] && lib['fiyat'].items) {
            targetItem = lib['fiyat'].items[2] || lib['fiyat'].items[0]; // Fırsat İndirimi
        }
        if (targetItem) {
            window.addSVGCalloutToCanvas(targetItem);
        }
    };

    /**
     * Hızlı İkon Ekle (Gerçek SVG / Lucide İkonu üretir, asla ham metne düşmez)
     */
    window.addQuickIcon = function(type) {
        if (typeof window.addIcon !== 'function') return;
        const quickMap = {
            location: {
                lucide: 'MapPin',
                name: 'Konum İkonu',
                fallback: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'
            },
            area: {
                lucide: 'Ruler',
                name: 'Alan Ölçüsü İkonu',
                fallback: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/></svg>'
            },
            price: {
                lucide: 'Coins',
                name: 'Fiyat İkonu',
                fallback: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/></svg>'
            }
        };
        const entry = quickMap[type];
        if (entry) {
            let svgStr = entry.fallback;
            if (window.lucide && window.lucide.icons && window.lucide.icons[entry.lucide]) {
                try {
                    const node = window.lucide.createElement(window.lucide.icons[entry.lucide]);
                    node.setAttribute('stroke', 'currentColor');
                    node.setAttribute('stroke-width', '2.2');
                    svgStr = node.outerHTML;
                } catch (_) {}
            }
            window.addIcon({ name: entry.name, svg: svgStr });
            return;
        }
        window.addIcon(type);
    };

    /**
     * Katmanları Toplu Kilitle / Aç / Göster
     */
    window.lockAllLayers = function() {
        document.querySelectorAll('.canvas-element, .editable-draw').forEach(el => {
            el.dataset.locked = 'true';
        });
        if (typeof window.renderLayersList === 'function') window.renderLayersList();
    };

    window.unlockAllLayers = function() {
        document.querySelectorAll('.canvas-element, .editable-draw').forEach(el => {
            el.dataset.locked = 'false';
        });
        if (typeof window.renderLayersList === 'function') window.renderLayersList();
    };

    window.syncDockHiddenElementsButton = function() {
        const btn = document.getElementById('dockRestoreHiddenBtn');
        if (!btn) return;
        let hiddenCount = 0;
        document.querySelectorAll('#canvas-container [data-hidden-layer="true"]').forEach(n => {
            if (n.id !== 'photo-layer' && n.id !== 'canva-render-layer') hiddenCount++;
        });
        const paths = (typeof drawPaths !== 'undefined' && Array.isArray(drawPaths))
            ? drawPaths
            : (Array.isArray(window.drawPaths) ? window.drawPaths : []);
        hiddenCount += paths.filter(p => p && p.hidden && (!p.el || p.el.dataset.hiddenLayer !== 'true')).length;
        if (window.ThreeDEngine && typeof window.ThreeDEngine.getElements === 'function') {
            hiddenCount += window.ThreeDEngine.getElements().filter(e => e && e.visible === false).length;
        }
        btn.style.display = hiddenCount > 0 ? 'inline-flex' : 'none';
        btn.title = hiddenCount > 0
            ? `Gizlenen ${hiddenCount} ögeyi yeniden görünür yap`
            : 'Gizlenen ögeleri yeniden görünür yap';
    };

    window.showAllLayers = function() {
        document.querySelectorAll('#canvas-container [data-hidden-layer="true"]').forEach(el => {
            if (el.id === 'photo-layer' || el.id === 'canva-render-layer') return;
            if (el.classList && el.classList.contains('editable-draw')) {
                el.dataset.hiddenLayer = 'false';
                delete el.dataset.hiddenLayer;
                el.style.display = (el.dataset.oldDisplay && el.dataset.oldDisplay !== 'none') ? el.dataset.oldDisplay : '';
                return;
            }
            if (el.dataset.layerUid && typeof window.layerToggleVisibility === 'function') {
                window.layerToggleVisibility(el.dataset.layerUid);
            } else {
                el.dataset.hiddenLayer = 'false';
                el.style.display = el.dataset.oldDisplay || '';
                if (el.style.display === 'none') el.style.display = 'block';
            }
        });
        document.querySelectorAll('.canvas-element, .editable-draw').forEach(el => {
            if (el.style.display === 'none' && el.dataset.hiddenLayer !== 'true') {
                el.style.display = '';
            }
        });
        const paths = (typeof drawPaths !== 'undefined' && Array.isArray(drawPaths))
            ? drawPaths
            : (Array.isArray(window.drawPaths) ? window.drawPaths : []);
        if (paths.length > 0) {
            paths.forEach((p, idx) => {
                if (!p) return;
                const isPathHidden = !!(p.hidden || (p.el && (p.el.style.display === 'none' || p.el.dataset.hiddenLayer === 'true')));
                if (isPathHidden) {
                    p.hidden = false;
                    if (p.el) {
                        delete p.el.dataset.hiddenLayer;
                        p.el.style.display = '';
                    }
                    if (p.saberRef && window.SaberEngine && typeof window.SaberEngine.setSaberVisibility === 'function') {
                        window.SaberEngine.setSaberVisibility(p.saberRef, true);
                    } else if (p.hasSaber && !p.saberRef && typeof window.applySaberToPath === 'function') {
                        window.applySaberToPath(idx, p.saberOptions || window.saberState);
                    }
                }
            });
            if (typeof window.redrawAll === 'function') window.redrawAll();
            else if (typeof redrawAll === 'function') redrawAll();
        }
        if (window.ThreeDEngine && typeof window.ThreeDEngine.getElements === 'function' && typeof window.ThreeDEngine.toggleElementVisibility === 'function') {
            const hidden3D = window.ThreeDEngine.getElements().filter(e => e && e.visible === false);
            hidden3D.forEach(e => window.ThreeDEngine.toggleElementVisibility(e.id, true));
        }
        if (typeof window.renderLayers === 'function') window.renderLayers();
        if (typeof window.renderLayersList === 'function') window.renderLayersList();
        window.syncDockHiddenElementsButton();
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    };

    /**
     * Seçili Ögeyi En Öne Getir
     */
    window.bringToFrontSelected = function() {
        const hasMulti2D = window.selectedElements && window.selectedElements.length > 1;
        const is3DSel = window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected();
        if (hasMulti2D && typeof window.multiSelectBringToFront === 'function') {
            window.multiSelectBringToFront();
            return;
        }
        // 🌟 3D Öge Seçiliyse: 3D ögeyi en öne getir
        if (is3DSel && typeof window.ThreeDEngine.bringElementToFront === 'function') {
            window.ThreeDEngine.bringElementToFront();
            return;
        }
        // 2D Eleman Seçiliyse: 2D ögeyi en öne getir
        const el = DockContextManager.selectedElement || document.querySelector('.el-selected') || window.selectedEl || (window.selectedElements && window.selectedElements[0]);
        if (!el) return;
        const container = document.getElementById('canvas-container');
        if (container) {
            let maxZ = 10;
            container.querySelectorAll('.canvas-element, .editable-draw, .draggable, .callout-wrap, .added-icon, [data-layer-uid]').forEach(child => {
                const z = parseInt(window.getComputedStyle(child).zIndex, 10) || 1;
                if (z > maxZ) maxZ = z;
            });
            el.style.zIndex = (maxZ + 1).toString();
        }
    };

    /**
     * Seçili Ögeyi En Arkaya Gönder
     */
    window.sendToBackSelected = function() {
        const hasMulti2D = window.selectedElements && window.selectedElements.length > 1;
        if (hasMulti2D && typeof window.multiSelectSendToBack === 'function') {
            window.multiSelectSendToBack();
            return;
        }
        if (window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) {
            if (typeof window.ThreeDEngine.sendElementToBack === 'function') {
                window.ThreeDEngine.sendElementToBack();
                return;
            }
        }
        const el = DockContextManager.selectedElement || document.querySelector('.el-selected') || window.selectedEl || (window.selectedElements && window.selectedElements[0]);
        if (!el) return;
        el.style.zIndex = '1';
    };

    /**
     * Seçili Ögeyi Çoğalt (2D & 3D Birleşik)
     */
    window.duplicateSelected = function() {
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            const multi3D = window.ThreeDGrouping.getSelected3DElements();
            if (multi3D && multi3D.length > 1) {
                window.ThreeDGrouping.duplicateSelectedElements();
                return;
            }
        }
        if (window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) {
            if (typeof window.ThreeDEngine.duplicateElement === 'function') {
                const el = window.ThreeDEngine.getActiveElement ? window.ThreeDEngine.getActiveElement() : null;
                window.ThreeDEngine.duplicateElement(el);
                return;
            }
        }
        if (typeof window.multiSelectDuplicate === 'function') {
            const calloutNode = (window.selectedCalloutEl && window.selectedCalloutEl.closest) ? (window.selectedCalloutEl.closest('.callout-wrap') || window.selectedCalloutEl) : null;
            const el = DockContextManager.selectedElement || calloutNode || (window.CustomBadges && window.CustomBadges.selectedBadgeEl) || document.querySelector('.el-selected') || window.selectedEl;
            if ((!window.selectedElements || window.selectedElements.length === 0) && el) {
                window.selectedElements = [el];
            }
            window.multiSelectDuplicate();
            return;
        }
    };

    /**
     * Seçili Ögeyi Sil (2D & 3D Birleşik)
     */
    window.deleteSelected = function() {
        let deletedAny = false;

        // 1. 🌟 3D Çoklu Seçim: Çoklu 3D ögeleri sil
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            const multi3D = window.ThreeDGrouping.getSelected3DElements();
            if (multi3D && multi3D.length > 0) {
                window.ThreeDGrouping.deleteSelectedElements();
                deletedAny = true;
            }
        }

        // 2. 🌟 Tekil 3D Öge Seçiliyse (veya 3D dock konteksti aktifse) Sil
        const canDeleteActive3D = !!(
            window.ThreeDEngine &&
            typeof window.ThreeDEngine.getActiveElement === 'function' &&
            window.ThreeDEngine.getActiveElement() &&
            ((typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) ||
             (DockContextManager.currentContext === '3d' && typeof window.ThreeDEngine.isActive === 'function' && window.ThreeDEngine.isActive()))
        );
        if (!deletedAny && canDeleteActive3D) {
            const activeEl = window.ThreeDEngine.getActiveElement();
            if (activeEl && activeEl.locked) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('Seçili 3D öge kilitli olduğu için silinemedi. Önce kilidi açın.', 'warning');
                }
                return;
            }
            if (activeEl) {
                if (typeof window.ThreeDEngine.deleteElement === 'function') {
                    window.ThreeDEngine.deleteElement(activeEl.id);
                    deletedAny = true;
                } else if (typeof window.ThreeDEngine.delete3DElement === 'function') {
                    window.ThreeDEngine.delete3DElement(activeEl.id);
                    deletedAny = true;
                }
            }
        }

        // 3. 🌟 2D Çoklu Seçim: Seçili tüm 2D ögeleri (metin, çizim, şekil, rozet, resim) sil
        if (typeof window.multiSelectDelete === 'function' && Array.isArray(window.selectedElements) && window.selectedElements.length > 0) {
            window.multiSelectDelete();
            deletedAny = true;
        }

        // 4. 🌟 2D Callout Seçiliyse Sil
        const activeCallout = window.selectedCalloutEl || (typeof selectedCalloutEl !== 'undefined' ? selectedCalloutEl : null);
        if (activeCallout && typeof window.deleteSelectedCallout === 'function') {
            window.deleteSelectedCallout();
            deletedAny = true;
        } else if (activeCallout && typeof deleteSelectedCallout === 'function') {
            deleteSelectedCallout();
            deletedAny = true;
        }

        // 5. 🌟 Tekil 2D Seçili Öge (.el-selected / selectedEl / CustomBadge) Silme
        const targets = (Array.isArray(window.selectedElements) && window.selectedElements.length > 0)
            ? [...window.selectedElements]
            : (window.selectedEl
                ? [window.selectedEl]
                : (DockContextManager.selectedElement
                    ? [DockContextManager.selectedElement]
                    : ((window.CustomBadges && window.CustomBadges.selectedBadgeEl)
                        ? [window.CustomBadges.selectedBadgeEl]
                        : Array.from(document.querySelectorAll('.el-selected')))));

        if (targets.length > 0) {
            targets.forEach(sel => {
                if (!sel) return;
                const rootNode = (sel.closest && sel.closest('.callout-wrap')) || sel;
                if ((sel.dataset && sel.dataset.locked === 'true') || (rootNode.dataset && rootNode.dataset.locked === 'true')) return;
                if (window.SaberEngine && typeof window.SaberEngine.removeTextSaber === 'function') {
                    window.SaberEngine.removeTextSaber(rootNode);
                }
                if (typeof drawPaths !== 'undefined' && rootNode.classList && rootNode.classList.contains('editable-draw')) {
                    const idx = drawPaths.findIndex(p => p.el === rootNode || (p.id && rootNode.dataset && p.id === rootNode.dataset.pathId));
                    if (idx > -1) {
                        if (typeof window.deleteDrawItem === 'function') window.deleteDrawItem(idx);
                        else drawPaths.splice(idx, 1);
                    }
                }
                if (typeof rootNode.remove === 'function' && rootNode.isConnected) {
                    rootNode.remove();
                    deletedAny = true;
                }
            });
        }

        // 6. 🌟 Temizlik ve Arayüz Senkronizasyonu
        if (deletedAny) {
            if (window.CustomBadges) window.CustomBadges.selectedBadgeEl = null;
            const cbgPanel = document.getElementById('customBadgeSettingsPanel');
            if (cbgPanel) cbgPanel.style.display = 'none';
            window.selectedCalloutEl = null;
            window.selectedEl = null;
            DockContextManager.selectedElement = null;
            if (typeof editingDrawIndex !== 'undefined') editingDrawIndex = -1;
            if (typeof originalDrawState !== 'undefined') originalDrawState = null;
            if (typeof window.redrawAll === 'function') window.redrawAll();
            if (typeof window.syncIconRegistry === 'function') window.syncIconRegistry();
            if (typeof window.renderLayers === 'function') window.renderLayers();

            const hasRemaining3D = !!(
                window.ThreeDEngine &&
                typeof window.ThreeDEngine.isSelected === 'function' &&
                window.ThreeDEngine.isSelected() &&
                typeof window.ThreeDEngine.getActiveElement === 'function' &&
                window.ThreeDEngine.getActiveElement()
            );
            if (typeof window.deselectAll === 'function') {
                window.deselectAll(hasRemaining3D ? '3d' : undefined);
            }
            if (hasRemaining3D) {
                DockContextManager.on3DElementSelected(window.ThreeDEngine.getActiveElement());
            } else {
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.clearSelection === 'function') {
                    window.ThreeDGrouping.clearSelection();
                }
                if (window.ThreeDEngine && typeof window.ThreeDEngine.setSelected === 'function') {
                    window.ThreeDEngine.setSelected(false, { silent: true });
                }
                DockContextManager.onElementDeselected();
            }
            if (typeof window.recordHistory === 'function') window.recordHistory('Öge Silindi', true);
        } else {
            // Eğer silinecek hiçbir şey silinemediyse ama hala seçili 2D ögeler varsa dock'u düşürme
            if (Array.isArray(window.selectedElements) && window.selectedElements.length > 0) {
                DockContextManager.onElementSelected(window.selectedElements[0]);
            }
        }
    };

    /**
     * Seçili Ögeyi Kilitle / Kilidi Aç (2D & 3D Birleşik)
     */
    window.toggleLockSelected = function() {
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            const multi3D = window.ThreeDGrouping.getSelected3DElements();
            if (multi3D && multi3D.length > 1) {
                window.ThreeDGrouping.toggleLockSelectedElements();
                return;
            }
        }
        if (window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) {
            const activeEl = window.ThreeDEngine.getActiveElement ? window.ThreeDEngine.getActiveElement() : null;
            if (activeEl) {
                const newLocked = !activeEl.locked;
                activeEl.locked = newLocked;
                if (activeEl.groupId && typeof window.ThreeDEngine.getElements === 'function') {
                    const groupMembers = window.ThreeDEngine.getElements().filter(e => e.groupId === activeEl.groupId);
                    groupMembers.forEach(mem => { mem.locked = newLocked; });
                }
                DockContextManager.syncStateValues('element', activeEl);
                if (typeof window.ThreeDEngine.requestRender === 'function') window.ThreeDEngine.requestRender();
                return;
            }
        }
        if (typeof window.multiSelectToggleLock === 'function' && window.selectedElements && window.selectedElements.length > 1) {
            window.multiSelectToggleLock();
            return;
        }
        const rawEl = DockContextManager.selectedElement || document.querySelector('.el-selected') || window.selectedEl || window.selectedCalloutEl;
        const el = (rawEl && rawEl.closest && rawEl.closest('.callout-wrap')) || rawEl;
        if (el) {
            const isLocked = el.dataset.locked === 'true' || el.classList.contains('locked-el');
            const nextLocked = !isLocked;
            el.dataset.locked = nextLocked.toString();
            el.classList.toggle('locked-el', nextLocked);
            const innerCallout = el.querySelector && el.querySelector('.callout-item');
            if (innerCallout) innerCallout.dataset.locked = nextLocked.toString();
            const calloutLockBtn = el.querySelector && el.querySelector('.callout-lock-btn');
            if (calloutLockBtn) {
                calloutLockBtn.classList.toggle('is-locked', nextLocked);
                calloutLockBtn.title = nextLocked ? 'Kilidi Aç' : 'Kilitle';
            }
            if (el.classList.contains('editable-draw')) {
                if (typeof drawPaths !== 'undefined') {
                    const p = drawPaths.find(dp => dp.el === el || (dp.id && dp.id === el.dataset.pathId));
                    if (p) p.locked = nextLocked;
                }
                if (nextLocked) {
                    if (typeof window.hideVertexHandles === 'function') window.hideVertexHandles();
                    if (typeof hideVertexHandles === 'function') hideVertexHandles();
                    if (typeof window.deselectAll === 'function') window.deselectAll();
                }
            }
            DockContextManager.syncStateValues('element', el);
            if (typeof window.renderLayers === 'function') window.renderLayers();
        }
    };

    window.toggleVisibilitySelected = function() {
        let didHide = false;
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            const multi3D = window.ThreeDGrouping.getSelected3DElements();
            if (multi3D && multi3D.length > 1 && window.ThreeDEngine && typeof window.ThreeDEngine.toggleElementVisibility === 'function') {
                multi3D.forEach(e3d => {
                    if (e3d && e3d.id) window.ThreeDEngine.toggleElementVisibility(e3d.id, false);
                });
                if (typeof window.ThreeDGrouping.clearSelection === 'function') window.ThreeDGrouping.clearSelection();
                if (typeof window.ThreeDEngine.setSelected === 'function') {
                    window.ThreeDEngine.setSelected(false, { silent: true, autoUnlockPhoto: false });
                }
                didHide = true;
            }
        }

        if (!didHide && window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) {
            const activeEl = window.ThreeDEngine.getActiveElement ? window.ThreeDEngine.getActiveElement() : null;
            if (activeEl && typeof window.ThreeDEngine.toggleElementVisibility === 'function') {
                window.ThreeDEngine.toggleElementVisibility(activeEl.id, false);
                if (typeof window.ThreeDEngine.setSelected === 'function') {
                    window.ThreeDEngine.setSelected(false, { silent: true, autoUnlockPhoto: false });
                }
                didHide = true;
            }
        }

        const hideSingle2DTarget = (rawTarget) => {
            if (!rawTarget) return false;
            const drawEl = (rawTarget.closest && rawTarget.closest('.editable-draw')) || null;
            const target = drawEl || (rawTarget.closest && rawTarget.closest('.callout-wrap')) || rawTarget;
            const paths = (typeof drawPaths !== 'undefined' && Array.isArray(drawPaths))
                ? drawPaths
                : (Array.isArray(window.drawPaths) ? window.drawPaths : []);
            if (target.classList && target.classList.contains('editable-draw') && paths.length > 0) {
                let idx = paths.findIndex(p => p && (p.el === target || (p.id && target.dataset && p.id === target.dataset.pathId)));
                if (idx === -1 && target.dataset && target.dataset.pathIndex !== undefined) {
                    const parsed = parseInt(target.dataset.pathIndex, 10);
                    if (!isNaN(parsed) && paths[parsed]) idx = parsed;
                }
                if (idx !== -1 && typeof window.layerToggleVisibility === 'function') {
                    if (!paths[idx].hidden) window.layerToggleVisibility(null, true, idx);
                    if (typeof window.deselectAll === 'function') window.deselectAll();
                    return true;
                }
            }
            if (!target.dataset.layerUid) {
                target.dataset.layerUid = 'layer_' + Math.random().toString(36).slice(2, 11);
            }
            if (typeof window.layerToggleVisibility === 'function') {
                if (target.dataset.hiddenLayer !== 'true') {
                    window.layerToggleVisibility(target.dataset.layerUid);
                }
                return true;
            }
            return false;
        };

        if (!didHide && Array.isArray(window.selectedElements) && window.selectedElements.length > 1) {
            const items = window.selectedElements.slice();
            items.forEach(item => {
                if (hideSingle2DTarget(item)) didHide = true;
            });
        } else if (!didHide) {
            const rawEl = DockContextManager.selectedElement || document.querySelector('.el-selected') || window.selectedEl || window.selectedCalloutEl;
            if (hideSingle2DTarget(rawEl)) didHide = true;
        }

        if (didHide) {
            window.syncDockHiddenElementsButton();
            if (typeof window.renderLayers === 'function') window.renderLayers();
            if (typeof window.recordHistory === 'function') window.recordHistory('Öge Gizlendi');
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        }
    };

    window.quickDownloadCurrent = function() {
        if (typeof window.downloadOriginalFromDock === 'function') {
            window.downloadOriginalFromDock();
        } else {
            const btn = document.getElementById('dockDownloadOriginalBtn');
            if (btn) btn.click();
        }
    };

    /**
     * Toplu İndir Başlat
     */
    window.startBatchDownloadProcess = function() {
        const btn = document.getElementById('batchDownloadBtn') || document.getElementById('btnStartBatch');
        if (btn) btn.click();
        else if (typeof window.startBatchDownload === 'function') window.startBatchDownload();
    };

    /**
     * Tasarımı Şablon Olarak Kaydet
     */
    window.saveCustomTemplate = function() {
        const btn = document.getElementById('btnSaveCustomTemplate') || document.getElementById('saveTemplateBtn');
        if (btn) btn.click();
        else if (typeof window.saveTemplateAsCustom === 'function') window.saveTemplateAsCustom();
    };

    /**
     * Toplu Çıktı Bölümünü Aç ve Odakla (Görseller sekmesindeki birleşik Toplu Çıktı panelini açar)
     */
    window.openBatchExportSection = function() {
        if (window.PhotoStagingArchive) {
            window.PhotoStagingArchive.switchToStagingTab();
            if (typeof window.PhotoStagingArchive.openBatchExportTray === 'function') {
                window.PhotoStagingArchive.openBatchExportTray();
            }
            const tray = document.getElementById('stagingBatchExportTray');
            if (tray) {
                tray.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
            return;
        }
        if (typeof window.switchTab === 'function') {
            window.switchTab('staging');
        }
    };

    /**
     * Tuval Altı Hızlı Format Popoverını Aç / Kapat
     */
    window.openQuickFormatFromDock = function() {
        const pop = document.getElementById('dockFormatPopover');
        const btn = document.getElementById('dockGlobalFormatBtn');
        if (!pop || !btn) return;

        if (pop.style.display !== 'none') {
            window.closeQuickFormatPopover();
            return;
        }

        const rect = btn.getBoundingClientRect();
        pop.style.removeProperty('top');
        pop.style.removeProperty('right');
        pop.style.removeProperty('transform');
        pop.style.removeProperty('animation');
        pop.style.bottom = `${Math.round(window.innerHeight - rect.top + 8)}px`;
        const popW = 270;
        let leftPos = Math.round(rect.left + (rect.width / 2) - (popW / 2));
        if (leftPos < 10) leftPos = 10;
        if (leftPos + popW > window.innerWidth - 10) leftPos = window.innerWidth - popW - 10;
        pop.style.left = `${leftPos}px`;
        pop.style.display = 'block';

        const formatHeader = pop.querySelector('.dock-format-header');
        if (formatHeader && typeof window.makeFloatingPanelDraggable === 'function') {
            formatHeader.title = 'Sürüklemek için basılı tutun';
            window.makeFloatingPanelDraggable(pop, formatHeader);
        }

        // Aktif formatı işaretle
        const curFormat = (document.getElementById('exportFormat') || {}).value || '';
        pop.querySelectorAll('.dock-format-chip').forEach(chip => {
            const fKey = chip.getAttribute('data-format');
            chip.classList.toggle('active', fKey === curFormat);
        });

        // Varsa özel kadraj rozetlerini güncelle
        if (typeof window.updateQuickFormatBadges === 'function') {
            window.updateQuickFormatBadges();
        }

        // Dışına tıklandığında kapat
        setTimeout(() => {
            const onOutside = (e) => {
                if (pop._wasDraggedRecently) return;
                if (!pop.contains(e.target) && e.target !== btn && !btn.contains(e.target)) {
                    window.closeQuickFormatPopover();
                    document.removeEventListener('click', onOutside);
                }
            };
            document.addEventListener('click', onOutside);
        }, 20);
    };

    window.closeQuickFormatPopover = function() {
        const pop = document.getElementById('dockFormatPopover');
        if (pop) pop.style.display = 'none';
    };

    window.setFormatFromQuickDock = function(formatKey) {
        if (!formatKey) return;
        if (typeof window.quickSetFormat === 'function') {
            window.quickSetFormat(formatKey);
        } else {
            const exp = document.getElementById('exportFormat');
            const prv = document.getElementById('previewFormat');
            if (exp) exp.value = formatKey;
            if (prv) prv.value = formatKey;
            if (typeof switchPreviewFormat === 'function') switchPreviewFormat();
        }

        // Staging arşivi açıksa oranı senkronize et
        const ratioMap = {
            '16:9 Full HD (YouTube/Banner)': '16:9',
            '1:1 Instagram Post (Kare)': '1:1',
            '9:16 Instagram/TikTok Story': '9:16',
            '4:3 Klasik': '4:3',
            'Orijinal Görsel Boyutu': 'original'
        };
        if (window.PhotoStagingArchive && ratioMap[formatKey]) {
            PhotoStagingArchive.formatOptions.ratio = ratioMap[formatKey];
            const sel = document.getElementById('formatRatioSelect');
            if (sel) sel.value = ratioMap[formatKey];
        }

        window.closeQuickFormatPopover();
    };

    /**
     * Seçili Ögenin Açılarını ve Eğimini Sıfırla (2D & 3D Uyumlu)
     */
    window.resetSelectedElementAngles = function() {
        // 1. 3D Öge Seçiliyse:
        if (window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) {
            const targets3D = (typeof window.getSelected3DTargets === 'function')
                ? window.getSelected3DTargets()
                : (window.ThreeDEngine.getActiveElement && window.ThreeDEngine.getActiveElement() ? [window.ThreeDEngine.getActiveElement()] : []);
            if (targets3D.length > 0) {
                targets3D.forEach(el => {
                    el.orientation = 'flat';
                    el.planePitch = 0;
                    el.planeYaw = 0;
                    el.planeRoll = 0;
                    el.planeLocalRot = 0;
                    el.planeElevation = 0;
                    el.itemPitch = 0;
                    el.itemRoll = 0;
                    if (typeof window.ThreeDEngine.updatePlaneTransform === 'function') window.ThreeDEngine.updatePlaneTransform(el);
                    if (typeof window.ThreeDEngine.updateContentTransform === 'function') window.ThreeDEngine.updateContentTransform(el);
                });
                if (window.ThreeDEngine.state) {
                    window.ThreeDEngine.state.orientation = 'flat';
                    window.ThreeDEngine.state.planePitch = 0;
                    window.ThreeDEngine.state.planeYaw = 0;
                    window.ThreeDEngine.state.planeRoll = 0;
                    window.ThreeDEngine.state.planeLocalRot = 0;
                    window.ThreeDEngine.state.planeElevation = 0;
                    window.ThreeDEngine.state.itemPitch = 0;
                    window.ThreeDEngine.state.itemRoll = 0;
                }
                if (typeof window.ThreeDEngine.updateGizmoPositions === 'function') window.ThreeDEngine.updateGizmoPositions();
                if (typeof window.ThreeDEngine.syncControlsUI === 'function') window.ThreeDEngine.syncControlsUI();
                if (typeof window.ThreeDEngine.requestRender === 'function') window.ThreeDEngine.requestRender();
                if (typeof window.ThreeDEngine.notifyExternalUpdates === 'function') window.ThreeDEngine.notifyExternalUpdates();
                if (typeof window.recordHistory === 'function') window.recordHistory('3D Açıları Sıfırlandı');
                return;
            }
        }

        // 2. 2D Öge Seçiliyse:
        const fallback = DockContextManager.selectedElement || document.querySelector('.el-selected') || window.selectedEl;
        const targets = (window.selectedElements && window.selectedElements.length > 1)
            ? window.selectedElements.filter(Boolean)
            : (fallback ? [fallback] : []);
        if (targets.length > 0) {
            targets.forEach(el => {
                el.setAttribute('data-rotation', '0');
                el.dataset.rotation = '0';
                if (typeof window.syncElementTransform === 'function') {
                    window.syncElementTransform(el);
                } else {
                    const currentScale = el.dataset.scale || 1;
                    el.style.transform = `rotate(0deg) scale(${currentScale})`;
                }
            });
            const rotSlider = document.getElementById('elRotate');
            const rotVal = document.getElementById('elRotateVal');
            if (rotSlider) rotSlider.value = 0;
            if (rotVal) rotVal.textContent = '0°';
            if (typeof window.recordHistory === 'function') window.recordHistory('Öge Açısı Sıfırlandı');
        }
    };

    /**
     * Seçili Ögeyi Döndür (2D & 3D Birleşik)
     */
    window.rotateSelectedElement = function(deg = 90) {
        if (deg === 0) {
            window.resetSelectedElementAngles();
            return;
        }

        // 1. 3D Öge Seçiliyse:
        if (window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) {
            const targets3D = (typeof window.getSelected3DTargets === 'function')
                ? window.getSelected3DTargets()
                : (window.ThreeDEngine.getActiveElement && window.ThreeDEngine.getActiveElement() ? [window.ThreeDEngine.getActiveElement()] : []);
            if (targets3D.length > 0) {
                const activeEl = (window.ThreeDEngine.getActiveElement ? window.ThreeDEngine.getActiveElement() : null) || targets3D[0];
                let primaryNext = 0;
                let primaryDelta = 0;

                targets3D.forEach(el => {
                    const cur = el.planeLocalRot || 0;
                    let next = Math.round(cur / deg) * deg + deg;
                    while (next > 180) next -= 360;
                    while (next < -180) next += 360;
                    let deltaYaw = next - cur;
                    while (deltaYaw > 180) deltaYaw -= 360;
                    while (deltaYaw < -180) deltaYaw += 360;

                    el.planeLocalRot = next;
                    if (el === activeEl) {
                        primaryNext = next;
                        primaryDelta = deltaYaw;
                    }
                    if (typeof window.ThreeDEngine.updateContentTransform === 'function') {
                        window.ThreeDEngine.updateContentTransform(el);
                    }
                });

                if (window.ThreeDEngine.state) {
                    window.ThreeDEngine.state.planeLocalRot = primaryNext;
                }
                if (typeof window.ThreeDEngine.updateGizmoPositions === 'function') {
                    window.ThreeDEngine.updateGizmoPositions();
                }
                if (typeof window.ThreeDEngine.syncControlsUI === 'function') {
                    window.ThreeDEngine.syncControlsUI();
                }
                if (typeof window.ThreeDEngine.notifyExternalUpdates === 'function') {
                    window.ThreeDEngine.notifyExternalUpdates();
                }
                if (typeof window.ThreeDEngine.requestRender === 'function') {
                    window.ThreeDEngine.requestRender();
                }
                if (targets3D.length === 1 && window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && primaryDelta !== 0) {
                    window.ThreeDGrouping.propagateRotationDelta(activeEl, primaryDelta, 0, 0, 'item');
                }
                return;
            }
        }

        // 2. 2D Öge veya Callout Seçiliyse:
        const fallback = DockContextManager.selectedElement || document.querySelector('.el-selected') || window.selectedEl;
        const targets = (window.selectedElements && window.selectedElements.length > 1)
            ? window.selectedElements.filter(Boolean)
            : (fallback ? [fallback] : []);
        if (targets.length > 0) {
            let lastAngle = 0;
            targets.forEach((el, idx) => {
                let curAngle = parseFloat(el.getAttribute('data-rotation') || el.dataset.rotation || '0') || 0;
                let nextAngle = (deg === 0) ? 0 : ((curAngle + deg) % 360);
                if (nextAngle < 0) nextAngle += 360;
                el.setAttribute('data-rotation', nextAngle);
                el.dataset.rotation = nextAngle;
                if (typeof window.syncElementTransform === 'function') {
                    window.syncElementTransform(el);
                } else {
                    const currentScale = el.dataset.scale || 1;
                    el.style.transform = `rotate(${nextAngle}deg) scale(${currentScale})`;
                }
                if (idx === 0) lastAngle = nextAngle;
            });
            const rotSlider = document.getElementById('elRotate');
            const rotVal = document.getElementById('elRotateVal');
            if (rotSlider) rotSlider.value = lastAngle;
            if (rotVal) rotVal.textContent = lastAngle + '°';
            if (typeof window.recordHistory === 'function') window.recordHistory('Öge Döndürüldü');
        }
    };

    /**
     * Seçili Ögeyi Yatay Çevir / Aynala (2D & 3D Birleşik)
     */
    window.flipSelectedElementHorizontal = function() {
        // 1. 3D Öge Seçiliyse:
        if (window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) {
            const targets3D = (typeof window.getSelected3DTargets === 'function')
                ? window.getSelected3DTargets()
                : (window.ThreeDEngine.getActiveElement && window.ThreeDEngine.getActiveElement() ? [window.ThreeDEngine.getActiveElement()] : []);
            if (targets3D.length > 0) {
                const activeEl = (window.ThreeDEngine.getActiveElement ? window.ThreeDEngine.getActiveElement() : null) || targets3D[0];
                targets3D.forEach(el => {
                    el.planeYaw = ((el.planeYaw || 0) + 180) % 360;
                    if (typeof window.ThreeDEngine.updatePlaneTransform === 'function') {
                        window.ThreeDEngine.updatePlaneTransform(el);
                    }
                });
                if (window.ThreeDEngine.state) {
                    window.ThreeDEngine.state.planeYaw = activeEl.planeYaw;
                }
                if (typeof window.ThreeDEngine.syncControlsUI === 'function') {
                    window.ThreeDEngine.syncControlsUI();
                }
                if (typeof window.ThreeDEngine.requestRender === 'function') {
                    window.ThreeDEngine.requestRender();
                }
                return;
            }
        }

        // 2. 2D Öge Seçiliyse:
        const fallback = DockContextManager.selectedElement || document.querySelector('.el-selected') || window.selectedEl;
        const targets = (window.selectedElements && window.selectedElements.length > 1)
            ? window.selectedElements.filter(Boolean)
            : (fallback ? [fallback] : []);
        if (targets.length > 0) {
            const primaryFlipped = targets[0].getAttribute('data-flipped-h') === 'true';
            const nextVal = !primaryFlipped;
            const curScaleX = nextVal ? -1 : 1;
            targets.forEach(el => {
                el.setAttribute('data-flipped-h', nextVal ? 'true' : 'false');
                el.style.transform = (el.style.transform || '').replace(/scaleX\([^)]*\)/g, '').trim() + ` scaleX(${curScaleX})`;
            });
            if (typeof window.recordHistory === 'function') window.recordHistory('Öge Yatay Çevrildi');
        }
    };

    /**
     * Seçili Ögeyi Varsayılan Açı, Boyut ve Duruşa Sıfırla (2D & 3D Evrensel)
     */
    window.resetSelectedElementToDefault = function() {
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            const multi3D = window.ThreeDGrouping.getSelected3DElements();
            if (multi3D && multi3D.length > 1) {
                window.ThreeDGrouping.resetSelectedElements();
                return;
            }
        }
        // 1. 3D Öge Seçiliyse:
        if (window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) {
            const el = window.ThreeDEngine.getActiveElement ? window.ThreeDEngine.getActiveElement() : null;
            if (el) {
                // Açıları ve eğimleri sıfırla (Kullanıcıya tam düz baksın)
                el.orientation = el.estateItemId ? (el.orientation || 'standing') : 'flat';
                el.planePitch = 0;
                el.planeYaw = 0;
                el.planeRoll = 0;
                el.planeLocalRot = 0;
                el.planeElevation = 0;
                el.itemPitch = 0;
                el.itemRoll = 0;
                el.contentQuat = null;
                el._gizmoAngles = null;
                
                // Ölçeği varsayılana getir
                el.planeScale = 1.0;
                el.scaleX = 1.0;
                el.scaleY = 1.0;
                el.scaleZ = 1.0;

                if (window.ThreeDEngine.state) {
                    window.ThreeDEngine.state.orientation = el.orientation;
                    window.ThreeDEngine.state.planePitch = 0;
                    window.ThreeDEngine.state.planeYaw = 0;
                    window.ThreeDEngine.state.planeRoll = 0;
                    window.ThreeDEngine.state.planeLocalRot = 0;
                    window.ThreeDEngine.state.planeElevation = 0;
                    window.ThreeDEngine.state.itemPitch = 0;
                    window.ThreeDEngine.state.itemRoll = 0;
                    window.ThreeDEngine.state.planeScale = 1.0;
                }

                if (typeof window.ThreeDEngine.updatePlaneTransform === 'function') window.ThreeDEngine.updatePlaneTransform(el);
                if (typeof window.ThreeDEngine.updateContentTransform === 'function') window.ThreeDEngine.updateContentTransform(el);
                if (typeof window.ThreeDEngine.updateGizmoPositions === 'function') window.ThreeDEngine.updateGizmoPositions();
                if (typeof window.ThreeDEngine.syncControlsUI === 'function') window.ThreeDEngine.syncControlsUI();
                if (typeof window.ThreeDEngine.requestRender === 'function') window.ThreeDEngine.requestRender();
                if (typeof window.ThreeDEngine.notifyExternalUpdates === 'function') window.ThreeDEngine.notifyExternalUpdates();
                if (typeof window.recordHistory === 'function') window.recordHistory('3D Öge Sıfırlandı');
                if (typeof window.showToast === 'function') {
                    window.showToast('3D öge varsayılan açı ve boyutuna sıfırlandı.', 'info');
                }
                return;
            }
        }

        // 2. 2D Öge veya Callout Seçiliyse:
        const fallback = DockContextManager.selectedElement || document.querySelector('.el-selected') || window.selectedEl;
        const targets = (window.selectedElements && window.selectedElements.length > 1)
            ? window.selectedElements.filter(Boolean)
            : (fallback ? [fallback] : []);
        if (targets.length > 0) {
            targets.forEach(el => {
                el.setAttribute('data-rotation', '0');
                el.dataset.rotation = '0';
                el.setAttribute('data-scale', '1');
                el.dataset.scale = '1';
                delete el.dataset.scaleX;
                delete el.dataset.scaleY;
                el.setAttribute('data-flipped-h', 'false');
                if (typeof window.syncElementTransform === 'function') {
                    window.syncElementTransform(el);
                } else {
                    el.style.transform = 'rotate(0deg) scale(1)';
                }

                if (el.dataset.defaultFont) {
                    el.style.fontSize = el.dataset.defaultFont + 'px';
                }
            });

            const rotSlider = document.getElementById('elRotate');
            const rotVal = document.getElementById('elRotateVal');
            if (rotSlider) rotSlider.value = 0;
            if (rotVal) rotVal.textContent = '0°';

            const scaleSlider = document.getElementById('elScale');
            const scaleVal = document.getElementById('elScaleVal');
            if (scaleSlider) scaleSlider.value = 100;
            if (scaleVal) scaleVal.textContent = '100%';

            if (typeof window.recordHistory === 'function') window.recordHistory('Öge Sıfırlandı');
            if (typeof window.showToast === 'function') {
                window.showToast('Öge varsayılan açı ve boyutuna sıfırlandı.', 'info');
            }
        }
    };

    /**
     * Seçili Ögeleri (veya Seçim Yoksa Tüm Tuvali) Ekrana Ortala ve Taşanları İçeri Al
     */
    window.centerSelectedOnCanvas = function() {
        const engine = window.ThreeDEngine;
        const grouping = window.ThreeDGrouping;
        const has3D = !!(engine && typeof engine.getElements === 'function' && engine.getElements().length > 0);
        const sel3D = (grouping && typeof grouping.getSelected3DElements === 'function')
            ? grouping.getSelected3DElements().slice()
            : [];
        const sel2D = Array.isArray(window.selectedElements) ? window.selectedElements.filter(Boolean) : [];
        const active3DEl = (engine && typeof engine.isSelected === 'function' && engine.isSelected() && typeof engine.getActiveElement === 'function')
            ? engine.getActiveElement()
            : null;

        let acted = false;

        if (has3D) {
            const targets3D = sel3D.length > 0
                ? sel3D
                : (active3DEl ? [active3DEl] : (sel2D.length === 0 ? engine.getElements().filter(e => e && e.visible !== false) : []));
            if (targets3D.length > 0) {
                if (typeof engine.clampElementsToViewport === 'function') {
                    engine.clampElementsToViewport(targets3D);
                }
                if (targets3D.length === 1 && typeof engine.centerOnScreen === 'function') {
                    engine.centerOnScreen();
                } else if (window.ThreeDAlign && typeof window.ThreeDAlign.centerInPage === 'function') {
                    window.ThreeDAlign.centerInPage(targets3D, 'both');
                }
                if (typeof engine.clampElementsToViewport === 'function') {
                    engine.clampElementsToViewport(targets3D);
                }
                acted = true;
            }
        }

        if (sel2D.length > 0) {
            if (typeof window.multiSelectPositionOnPage === 'function') {
                window.multiSelectPositionOnPage('center');
                acted = true;
            }
        } else if (!acted && typeof window.multiSelectCenterOnPage === 'function') {
            window.multiSelectCenterOnPage('both');
            acted = true;
        }

        if (window.TemplateBuilder && window.TemplateBuilder.selectedFrame && window.Template3DFrame) {
            if (typeof window.Template3DFrame.updateGizmoPosition === 'function') {
                window.Template3DFrame.updateGizmoPosition(window.TemplateBuilder.selectedFrame);
            }
        }
        if (grouping && typeof grouping.updateSelectionVisuals === 'function') {
            grouping.updateSelectionVisuals();
        }
        if (acted && typeof window.recordHistory === 'function') {
            window.recordHistory('Ekrana Ortalandı');
        }
    };

    /**
     * Seçili Ögenin Ayarlarını Akıllıca Aç (2D, 3D, Şekil, Çizim Uyumlu)
     * Sağ tık menüsünden veya dock butonundan çağrıldığında hedef ögeye özel akıllı akordiyon yönetimi yapar.
     */
    window.openSelectedElementSettings = function(targetEl) {
        let el = targetEl || DockContextManager.selectedElement || document.querySelector('.el-selected') || window.selectedEl || window.selectedCalloutEl;
        if (el && el.closest) {
            const wrapper = el.closest('.shape-el, .callout-wrap, .callout-item, .added-icon, .editable-draw, .canvas-el, .editable-text, .custom-text-el, .custom-text-box, .tb-image-frame, [data-layer-uid]');
            if (wrapper) el = wrapper;
        }

        // Toplu seçim kontrolü: Çoklu öge seçiliyse doğrudan Toplu İşlemler akordiyonunu aç
        if (window.selectedElements && window.selectedElements.length > 1) {
            const multiPanel = document.getElementById('multi-select-panel');
            if (multiPanel) {
                multiPanel.style.display = 'block';
                if (multiPanel.tagName === 'DETAILS') multiPanel.open = true;
                if (typeof multiPanel.scrollIntoView === 'function') {
                    multiPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            }
            const drawCount = window.selectedElements.filter(e => e && e.classList && e.classList.contains('editable-draw')).length;
            if (drawCount > 0) {
                const drawPanel = document.getElementById('drawEditPanel');
                if (drawPanel) {
                    drawPanel.style.display = 'block';
                    if (drawPanel.tagName === 'DETAILS') drawPanel.open = false;
                }
            }
            return;
        }

        // 3D Öge Kontrolü: 3D nesne seçiliyse veya 3D Stüdyo aktifse
        const is3DTarget = el && (el.dataset ? (el.dataset.threeD === 'true' || el.dataset.is3d === 'true') : false);
        const is3DActive = is3DTarget ||
            (window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected()) ||
            (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function' && window.ThreeDGrouping.getSelected3DElements().length > 0);

        if (is3DActive) {
            if (window.ThreeDEngine && typeof window.ThreeDEngine.openStudio === 'function') {
                window.ThreeDEngine.openStudio(true, false, true);
                if (typeof window.ThreeDEngine.syncControlsUI === 'function') {
                    window.ThreeDEngine.syncControlsUI();
                }
            }
            return;
        }

        if (el) {
            const isCustomBadge = el && (
                (el.classList && el.classList.contains('custom-graphic-badge')) ||
                (el.closest && el.closest('.custom-graphic-badge'))
            );
            if (isCustomBadge) {
                if (typeof switchTab === 'function') switchTab('callout');
                const bWrap = el.classList.contains('custom-graphic-badge') ? el : el.closest('.custom-graphic-badge');
                if (window.CustomBadges && typeof window.CustomBadges.selectBadge === 'function') {
                    window.CustomBadges.selectBadge(bWrap);
                }
                const p = document.getElementById('calloutSettingsPanel');
                if (p) { p.style.display = 'none'; p.open = false; }
                return;
            }

            const isCallout = (typeof isCalloutOrBadgeElement === 'function' && isCalloutOrBadgeElement(el)) ||
                (typeof window.isCalloutOrBadgeElement === 'function' && window.isCalloutOrBadgeElement(el)) ||
                (el.closest && (el.closest('.callout-wrap') || el.closest('.callout-item') || el.closest('.svg-callout') || el.closest('.co-neon-block'))) ||
                (el.classList && (el.classList.contains('callout-wrap') || el.classList.contains('callout-item') || el.classList.contains('co-neon-block') || el.classList.contains('svg-callout')));

            if (isCallout) {
                if (typeof switchTab === 'function') switchTab('callout');
                const wrap = (typeof getBadgeWrapper === 'function' ? getBadgeWrapper(el) : null) || (el.closest && el.closest('.callout-wrap')) || el;
                const inner = (wrap.querySelector && wrap.querySelector('.callout-item')) || wrap;
                if (typeof selectCalloutEl === 'function') selectCalloutEl(inner, true);
                const p = document.getElementById('calloutSettingsPanel');
                if (p) {
                    p.style.display = 'block';
                    p.open = true;
                    const body = document.getElementById('calloutSettingsBody');
                    if (body) body.style.display = 'block';
                    if (typeof p.scrollIntoView === 'function') {
                        p.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }
                }
                return;
            }

            // 🌟 2D Çizim Elemanları (is-svg-icon sınıfına sahip oldukları için ikon kontrolünden önce gelmelidir!)
            if (el.classList && (el.classList.contains('editable-draw') || (el.closest && el.closest('.editable-draw')))) {
                const drawEl = el.classList.contains('editable-draw') ? el : el.closest('.editable-draw');
                if (typeof switchTab === 'function') switchTab('draw');
                if (typeof loadDrawSettings === 'function') loadDrawSettings(drawEl);
                if (typeof drawPaths !== 'undefined') {
                    const idx = drawPaths.findIndex(p => p.el === drawEl || (p.id && drawEl.dataset && p.id === drawEl.dataset.pathId));
                    if (idx > -1 && typeof startDrawEdit === 'function') startDrawEdit(idx, true);
                }
                const drawPanel = document.getElementById('drawEditPanel');
                if (drawPanel) {
                    drawPanel.style.display = 'block';
                    if (drawPanel.tagName === 'DETAILS') {
                        drawPanel.open = true;
                    }
                    if (typeof drawPanel.scrollIntoView === 'function') {
                        drawPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }
                }
                return;
            }

            const isIcon = el && el.classList && (
                el.classList.contains('added-icon') ||
                el.classList.contains('is-svg-icon') ||
                el.classList.contains('canvas-icon')
            );
            if (isIcon) {
                if (typeof switchTab === 'function') switchTab('icons');
                if (typeof window.loadIconSettings === 'function') window.loadIconSettings(el);
                const p = document.getElementById('iconSettingsPanel');
                if (p) {
                    p.style.display = 'block';
                    p.open = true;
                    if (typeof p.scrollIntoView === 'function') {
                        p.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }
                }
                return;
            }

            if (el.classList.contains('shape-el')) {
                if (typeof switchTab === 'function') switchTab('shapes');
                if (typeof window.loadShapeSettings === 'function') window.loadShapeSettings(el);
                const p = document.getElementById('shapeSettingsPanel');
                if (p) p.style.display = 'block';
                return;
            } else if (el.classList.contains('tb-image-frame')) {
                if (typeof switchTab === 'function') switchTab('create-template');
                if (window.TemplateBuilder && typeof window.TemplateBuilder.selectFrame === 'function') {
                    window.TemplateBuilder.selectFrame(el);
                }
                const sec = document.getElementById('tbFrameSettingsSection');
                if (sec) {
                    sec.style.display = 'block';
                    if (typeof sec.scrollIntoView === 'function') {
                        sec.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }
                }
                return;
            } else {
                // 2D Metin / Yazı / Kutu Ögesi: Akıllı Akordiyon Yönetimi
                if (typeof switchTab === 'function') switchTab('font');

                // 1. Bilgileri Düzenle akordiyonu: Sadece şablon ilan/detay kutusu ise açık, normal metinde kapalı
                const isTemplateInfo = el.id === 'elDetails' || !!el.querySelector('#infoLineText') || !!el.dataset.bilgi;
                const acc = document.getElementById('accordionDetailsEdit');
                if (acc) {
                    acc.style.display = isTemplateInfo ? 'block' : 'none';
                    acc.open = isTemplateInfo;
                }

                // 2. Kutu Ayarları akordiyonu: Seçili yazının ayarları için varsayılan AÇIK
                const elSettings = document.getElementById('elSettings');
                if (elSettings) {
                    elSettings.style.display = 'block';
                    elSettings.open = true;
                }

                // 3. Gelişmiş Yazı Ayarları akordiyonu: Ekranı şişirmemesi için varsayılan KAPALI
                const advText = document.getElementById('detailsAdvancedTextSettings');
                if (advText) {
                    advText.open = false;
                }

                // 4. Neon Paneli: Akordeon içinde kontrollerin görünür kalmasını sağla
                const neonPanel = document.getElementById('neonTextControlPanel');
                if (neonPanel) {
                    neonPanel.style.display = 'block';
                }

                // 5. Ayarları ve fontu yükle
                if (typeof loadElSettings === 'function') loadElSettings(el);
                if (typeof loadElFont === 'function') loadElFont(el);

                // 6. Görünür alana yumuşak kaydır
                const targetScroll = isTemplateInfo && acc ? acc : elSettings;
                if (targetScroll && typeof targetScroll.scrollIntoView === 'function') {
                    targetScroll.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }
        } else {
            if (typeof switchTab === 'function') switchTab('font');
            const acc = document.getElementById('accordionDetailsEdit');
            if (acc) {
                acc.style.display = 'none';
                acc.open = false;
            }
            const elSettings = document.getElementById('elSettings');
            if (elSettings) {
                elSettings.style.display = 'block';
                elSettings.open = false;
            }
            const advText = document.getElementById('detailsAdvancedTextSettings');
            if (advText) {
                advText.open = false;
            }
        }
    };

    // DOM hazır olduğunda başlat
    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => DockContextManager.init());
        } else {
            setTimeout(() => DockContextManager.init(), 100);
        }
    }
})(window);
