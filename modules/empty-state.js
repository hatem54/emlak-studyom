/**
 * ==========================================================================
 * CANVAS EMPTY STATE CONTROLLER (TUVAL BAŞLANGIÇ KARTLARI MODÜLÜ)
 * Emlak Stüdyom v7.0
 * ==========================================================================
 */

(function() {
    'use strict';

    const CanvasEmptyState = {
        initialized: false,
        el: null,
        isDismissed: false,

        init() {
            if (this.initialized) return;
            this.el = document.getElementById('canvasEmptyState');
            if (!this.el) return;

            this.bindCardEvents();
            this.bindDragAndDrop();
            this.hookAppLifecycle();
            this.observeCanvas();
            this.bindGlobalInteractions();

            // İlk açılışta tuval durumuna göre göster veya gizle
            this.updateState();
            this.initialized = true;
            setTimeout(() => this.updateState(), 250);
        },

        bindCardEvents() {
            // 1. Kart: Fotoğraf Yükle
            const uploadCard = document.getElementById('emptyCardUpload');
            if (uploadCard) {
                uploadCard.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const input = document.getElementById('imageInput');
                    if (input) input.click();
                });
            }

            // 2. Kart: 3B Uydu Görseli Çek
            const satCard = document.getElementById('emptyCardSatellite');
            if (satCard) {
                satCard.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (typeof window.openSatelliteMapModal === 'function') {
                        window.openSatelliteMapModal();
                    } else {
                        const satBtn = document.getElementById('openSatelliteMapBtn');
                        if (satBtn) satBtn.click();
                    }
                });
            }

            // 3. Kart: Hazır Şablon Seç
            const tplCard = document.getElementById('emptyCardTemplate');
            if (tplCard) {
                tplCard.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (typeof window.switchTab === 'function') {
                        window.switchTab('canva');
                    } else if (typeof switchTab === 'function') {
                        switchTab('canva');
                    }
                });
            }

            // 4. Kart: Bilgisayardan JSON Şablon Aç
            const openJsonCard = document.getElementById('emptyCardOpenJson');
            if (openJsonCard) {
                openJsonCard.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (typeof window.loadProject === 'function') {
                        window.loadProject();
                    } else if (typeof loadProject === 'function') {
                        loadProject();
                    }
                });
            }
        },

        bindDragAndDrop() {
            if (!this.el) return;

            ['dragenter', 'dragover'].forEach(name => {
                this.el.addEventListener(name, (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    this.el.classList.add('drag-over');
                    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
                }, false);
            });

            ['dragleave', 'drop'].forEach(name => {
                this.el.addEventListener(name, (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    this.el.classList.remove('drag-over');
                }, false);
            });

            this.el.addEventListener('drop', (e) => {
                if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    const f = e.dataTransfer.files[0];
                    if (f.name.toLowerCase().endsWith('.json') || f.type === 'application/json') {
                        if (typeof window.loadProjectFromFile === 'function') window.loadProjectFromFile(f);
                        else if (typeof loadProjectFile === 'function') loadProjectFile(f);
                    } else if ((f.type && f.type.startsWith('image/')) || /\.(heic|heif|jpg|jpeg|png|webp|gif|bmp|avif)$/i.test(f.name)) {
                        const allImages = Array.from(e.dataTransfer.files).filter(fl => (fl.type && fl.type.startsWith('image/')) || /\.(heic|heif|jpg|jpeg|png|webp|gif|bmp|avif)$/i.test(fl.name));
                        if (allImages.length > 1 && window.PhotoStagingArchive && typeof window.PhotoStagingArchive.processUploadedFiles === 'function') {
                            window.PhotoStagingArchive.processUploadedFiles(allImages, false);
                        } else if (typeof window.loadPhotoFile === 'function') {
                            window.loadPhotoFile(f);
                        }
                    } else if (f.name.toLowerCase().endsWith('.kml') || f.name.toLowerCase().endsWith('.kmz') || f.name.toLowerCase().endsWith('.geojson')) {
                        const readyPromise = (typeof window.ensureSatelliteMapLoaded === 'function')
                            ? window.ensureSatelliteMapLoaded()
                            : Promise.resolve(true);
                        readyPromise.then(() => {
                            if (typeof window.openSatelliteMapModal === 'function') {
                                return Promise.resolve(window.openSatelliteMapModal());
                            }
                        }).then(() => {
                            setTimeout(() => {
                                if (window.SatelliteMapModule && typeof window.SatelliteMapModule.handleKmlFile === 'function') {
                                    window.SatelliteMapModule.handleKmlFile(f);
                                }
                            }, 300);
                        });
                    }
                }
            }, false);
        },

        bindGlobalInteractions() {
            // Şablon seçildiğinde, çizim aracına tıklandığında veya tuvale öge eklendiğinde anında kaldır (Capture phase)
            document.addEventListener('click', (e) => {
                const target = e.target;
                if (!target) return;

                // Çizim modu kapama (#dmOff) veya Boş Sayfa (#tpl-empty) hariç tut
                if (target.closest('#dmOff') || target.closest('#tpl-empty')) return;

                // 1. Çizim araçları (Kare, Serbest Çizim, Düz Çizgi, Ok, Daire, Çokgen vb.)
                const isDrawToolClick = target.closest(
                    '#dmFree, #dmLine, #dmArrow, #dmRect, #dmCircle, #dmPoly, ' +
                    '.draw-mode-btn, .draw-tool-btn, .tool-btn, [onclick*="setDrawMode"]'
                );

                // 2. Gerçek şablon kartı veya butonu tıklandı mı?
                const isRealTemplateClick = target.closest(
                    '.canva-tpl-card, .tb-layout-card, .pro-tpl-card, .kolaj-btn, .fav-card, ' +
                    '.template-btn:not(#tpl-empty), ' +
                    '[data-id^="canva"], [data-id^="kolaj"], ' +
                    '[onclick*="renderKTemplate"], [onclick*="renderKurumsalTemplate"], [onclick*="renderCanvaTemplate"], ' +
                    '[onclick*="_kolaj"], [onclick*="applyPreset"], [onclick*="applyLayout"]'
                );

                // 3. Tuvale öge ekleyen eylem butonları (Metin, Rozet, Şekil, İkon, Damga, 3D)
                const isElementAddClick = target.closest(
                    '.btn-add-badge, .btn-add-text, .btn-add-shape, .callout-chip, .badge-preset-btn, ' +
                    '.stamp-item, .icon-item, .canva-badge-item, .shape-btn, .shape-card, .callout-card, .callout-item, ' +
                    '[onclick*="addCustomText"], [onclick*="addBadge"], [onclick*="addCustomShape"], ' +
                    '[onclick*="addShape"], [onclick*="addCallout"], [onclick*="addSVGCallout"], ' +
                    '[onclick*="addSmartBadge"], [onclick*="addIcon"], [onclick*="addNeon"], [onclick*="addStamp"], ' +
                    '[onclick*="ThreeDEngine"], [onclick*="threeD"], [onclick*="logoInput"], ' +
                    '#threeDAddNewElementBtn, .three-d-add-btn, .estate-3d-card'
                );

                // 4. Şablon Oluşturucu (Template Builder) tuval müdahaleleri (Renk, Boyut, Çerçeve, Şekil, Kart vb.)
                const isTemplateBuilderClick = target.closest(
                    '#tab-create-template button, #tab-create-template .btn-action, #tab-create-template .tb-ratio-btn, ' +
                    '#tab-create-template .tb-palette-chip, #tab-create-template .tb-card-bg-chip, #tab-create-template .tb-shape-card, ' +
                    '#tab-create-template .tb-layout-card, #tab-create-template .tb-blend-btn, #tab-create-template .tb-bg-cat-btn, ' +
                    '#tab-create-template .tb-shapes-cat-btn, #tab-create-template .tb-layout-cat-btn, ' +
                    '#tab-create-template input, #tab-create-template select, ' +
                    '[onclick*="TemplateBuilder"], [onclick*="TemplatePolygonFrame"]'
                );

                // 5. Arka plan rengi veya gradyan doku müdahaleleri (Tuval rengi, dışa aktarma rengi vb.)
                const isCanvasBgAction = target.closest(
                    '#canvasBgColor, #exportBgColor, #tbCanvasBgColor, #tbInfoCardBgColor, ' +
                    '.tb-palette-chip, .tb-card-bg-chip, [onclick*="setCanvasBackground"], [onclick*="resetUserBg"], [onclick*="setInfoCardBg"]'
                );

                // 6. Tuval alanına doğrudan tıklama (Boş durum kartları dışındaki tuval gövdesi)
                const isDirectCanvasClick = target.closest('#canvas-container') && !target.closest('#canvasEmptyState');

                if (isDrawToolClick || isRealTemplateClick || isElementAddClick || isTemplateBuilderClick || isCanvasBgAction || isDirectCanvasClick) {
                    this.dismiss();
                }
            }, true);

            // Renk ve tuval boyutu seçimlerinde input ve change anında boş durumu kaldır
            ['input', 'change'].forEach(eventType => {
                document.addEventListener(eventType, (e) => {
                    const target = e.target;
                    if (!target) return;
                    if (target.matches(
                        '#tbCanvasBgColor, #canvasBgColor, #exportBgColor, #tbInfoCardBgColor, ' +
                        '#tbCustomW, #tbCustomH, #globalTextBg, #elBgColor, #previewFormat, #exportFormat, #tbInfoCardTheme'
                    ) || target.closest('#tab-create-template')) {
                        this.dismiss();
                    }
                }, true);
            });
        },

        dismiss() {
            this.isDismissed = true;
            this.hide();
            this.ensureWhiteCanvas();
        },

        resetDismiss() {
            this.isDismissed = false;
        },

        ensureWhiteCanvas() {
            // Eğer TemplateBuilder veya kullanıcı özel bir arka plan seçtiyse beyaz ile ezme
            if (window.TemplateBuilder && window.TemplateBuilder.userChosenBg) {
                return;
            }
            const container = document.getElementById('canvas-container');
            if (container) {
                const curBg = container.style.backgroundColor;
                const curImg = container.style.backgroundImage;
                // Yalnızca arka plan atanmamışsa veya boşsa beyaz ata
                if ((!curBg || curBg === '' || curBg === 'transparent' || curBg === 'rgba(0, 0, 0, 0)') &&
                    (!curImg || curImg === 'none' || curImg === '')) {
                    container.style.backgroundColor = '#ffffff';
                }
            }
            const pLayer = document.getElementById('photo-layer');
            if (pLayer) {
                // photo-layer daima şeffaf kalmalı ki canvas-container'ın rengi görünsün
                pLayer.style.setProperty('background-color', 'transparent', 'important');
            }
        },

        observeCanvas() {
            const container = document.getElementById('canvas-container');
            if (!container) return;

            let debounceTimer = null;
            const observer = new MutationObserver(() => {
                if (debounceTimer) clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    this.updateState();
                }, 50);
            });

            // Hem container'ın kendisini hem canva-render-layer, ui-layer vb. tüm alt ağacı izle
            observer.observe(container, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['style', 'class', 'src']
            });
        },

        hookAppLifecycle() {
            // clearBgImage çağrıldığında tuval durumunu güncelle
            const origClearBg = window.clearBgImage;
            if (typeof origClearBg === 'function') {
                window.clearBgImage = function(...args) {
                    const res = origClearBg.apply(window, args);
                    setTimeout(() => CanvasEmptyState.updateState(), 60);
                    return res;
                };
            }

            // applyFinalProjectImage veya applyProjectImageFromDataUrl çağrıldığında kartları gizle
            const origApplyFinal = window.applyFinalProjectImage;
            if (typeof origApplyFinal === 'function') {
                window.applyFinalProjectImage = function(...args) {
                    CanvasEmptyState.dismiss();
                    const res = origApplyFinal.apply(window, args);
                    CanvasEmptyState.hide();
                    return res;
                };
            }

            // setDrawMode çağrıldığında (kare, serbest, çizgi vb. açıldığında) kartları anında gizle
            const origSetDrawMode = window.setDrawMode;
            if (typeof origSetDrawMode === 'function') {
                window.setDrawMode = function(mode, ...args) {
                    if (mode && mode !== 'off') {
                        CanvasEmptyState.dismiss();
                    }
                    return origSetDrawMode.apply(this, [mode, ...args]);
                };
            }

            // resetEntireWorkspace çağrıldığında boş tuval bilgilendirme ekranını yeniden getir
            const origReset = window.resetEntireWorkspace;
            if (typeof origReset === 'function') {
                window.resetEntireWorkspace = function(...args) {
                    const res = origReset.apply(window, args);
                    setTimeout(() => {
                        CanvasEmptyState.resetDismiss();
                        CanvasEmptyState.show();
                    }, 120);
                    return res;
                };
            }

            // Öge ekleme ve şablon seçme fonksiyonları çağrıldığında kartları gizle
            const wrapDismissAction = (fnName) => {
                const orig = window[fnName];
                if (typeof orig === 'function') {
                    window[fnName] = (...args) => {
                        this.dismiss();
                        return orig.apply(window, args);
                    };
                }
            };

            [
                'addCustomTextOnly', 'addCustomTextBox', 'addBadgeElement', 'addCustomShape',
                'addShape', 'addIcon', 'addIconElement', 'addLogoToCanvas', 'addNeonText', 'addNeonCallout', 'addCallout', 'addParcelBadge', 'generateQRCode',
                'renderCanvaTemplate', 'renderKTemplate', 'renderKurumsalTemplate', 'loadPhotoFile', 'loadProjectFromFile', 'applySatelliteImage',
                '_kolaj1', '_kolaj2', '_kolaj3', '_kolaj4', '_kolaj5', '_kolaj6', '_kolaj7', '_kolaj8', '_kolaj9', '_kolaj10', '_kolajWrapper'
            ].forEach(wrapDismissAction);

            // ThreeDEngine eylemlerini bağla
            const hookThreeD = () => {
                if (window.ThreeDEngine) {
                    ['openStudio', 'showStudioPanel', 'addNewElement', 'add3DText', 'add3DElementFromData', 'addEstate3DElement', 'loadGLBFile', 'convert2DBadgeTo3D'].forEach(fn => {
                        const orig = window.ThreeDEngine[fn];
                        if (typeof orig === 'function' && !orig._emptyHooked) {
                            window.ThreeDEngine[fn] = (...args) => {
                                CanvasEmptyState.dismiss();
                                return orig.apply(window.ThreeDEngine, args);
                            };
                            window.ThreeDEngine[fn]._emptyHooked = true;
                        }
                    });
                }
            };
            hookThreeD();
            setTimeout(hookThreeD, 300);
            setTimeout(hookThreeD, 1000);

            // TemplateBuilder (Şablon Oluşturucu) eylemlerini bağla
            const hookTemplateBuilder = () => {
                if (window.TemplateBuilder) {
                    [
                        'setCanvasBackground', 'setCanvasRatio', 'resetUserBg',
                        'createImageFrame', 'createCircleFrame', 'applyShapeOrNew',
                        'applyPrebuiltLayout', 'createTextFrame', 'addInfoCard',
                        'setInfoCardBg', 'resetInfoCardBg', 'uploadMultiplePhotos',
                        'makeSelectedFrameCircle', 'setFrameShape', 'setFrameBlend'
                    ].forEach(fn => {
                        const orig = window.TemplateBuilder[fn];
                        if (typeof orig === 'function' && !orig._emptyHooked) {
                            window.TemplateBuilder[fn] = (...args) => {
                                CanvasEmptyState.dismiss();
                                return orig.apply(window.TemplateBuilder, args);
                            };
                            window.TemplateBuilder[fn]._emptyHooked = true;
                        }
                    });
                }
                if (window.TemplatePolygonFrame) {
                    const origPoly = window.TemplatePolygonFrame.startDrawing;
                    if (typeof origPoly === 'function' && !origPoly._emptyHooked) {
                        window.TemplatePolygonFrame.startDrawing = (...args) => {
                            CanvasEmptyState.dismiss();
                            return origPoly.apply(window.TemplatePolygonFrame, args);
                        };
                        window.TemplatePolygonFrame.startDrawing._emptyHooked = true;
                    }
                }
            };
            hookTemplateBuilder();
            setTimeout(hookTemplateBuilder, 300);
            setTimeout(hookTemplateBuilder, 1000);
        },

        hasActiveCanvasContent() {
            // 0. 3D Sahnesi veya 3D ögeler aktif mi?
            if (window.ThreeDEngine) {
                if (typeof window.ThreeDEngine.hasElements === 'function' && window.ThreeDEngine.hasElements()) {
                    return true;
                }
                if (typeof window.ThreeDEngine.getElements === 'function') {
                    const t3Els = window.ThreeDEngine.getElements();
                    if (t3Els && t3Els.length > 0) return true;
                }
                if (typeof window.ThreeDEngine.isActive === 'function' && window.ThreeDEngine.isActive()) {
                    return true;
                }
            }
            const studioPanel = document.getElementById('threeDStudioPanel');
            if (studioPanel && studioPanel.style.display !== 'none') {
                return true;
            }

            // 1. Arka plan fotoğrafı veya özel arka plan rengi/gradyan dokusu var mı?
            const hasUploadUrl = !!(typeof window.uploadedImgUrl !== 'undefined' && window.uploadedImgUrl && typeof window.uploadedImgUrl === 'string' && window.uploadedImgUrl.trim() !== '');
            const hasMasterBase64 = !!(typeof window.masterImageBase64 !== 'undefined' && window.masterImageBase64 && typeof window.masterImageBase64 === 'string' && window.masterImageBase64.trim() !== '');

            const pLayer = document.getElementById('photo-layer');
            const hasLayerBg = !!(pLayer && (
                (pLayer.dataset && pLayer.dataset.savedBg && pLayer.dataset.savedBg !== 'none' && pLayer.dataset.savedBg !== '') ||
                (pLayer._nativeImgSrc && pLayer._nativeImgSrc !== '') ||
                (pLayer.style && pLayer.style.backgroundImage && pLayer.style.backgroundImage !== 'none' && pLayer.style.backgroundImage !== '' && pLayer.style.backgroundImage !== 'url("")' && pLayer.style.backgroundImage !== 'url("none")')
            ));

            if (hasUploadUrl || hasMasterBase64 || hasLayerBg) return true;

            // 1.1. Tuval konteynerinde özel bir arka plan rengi veya gradyan dokusu var mı?
            const container = document.getElementById('canvas-container');
            if (container) {
                const bgImg = container.style.backgroundImage;
                if (bgImg && bgImg !== 'none' && bgImg !== '' && bgImg !== 'url("")' && bgImg !== 'url("none")') {
                    return true;
                }
                const bgCol = container.style.backgroundColor;
                if (bgCol && bgCol !== '' && bgCol !== 'transparent' && bgCol !== 'rgba(0, 0, 0, 0)' &&
                    bgCol !== 'rgb(255, 255, 255)' && bgCol !== '#ffffff') {
                    return true;
                }
            }
            if (window.TemplateBuilder && window.TemplateBuilder.userChosenBg) {
                return true;
            }

            // 2. Canva / Kolaj katmanı dolu mu?
            const canvaLayer = document.getElementById('canva-render-layer');
            if (canvaLayer && canvaLayer.children && canvaLayer.children.length > 0 && canvaLayer.style.display !== 'none' && canvaLayer.innerHTML.trim().length > 10) {
                return true;
            }

            const kolajWrapper = document.getElementById('kolaj-wrapper');
            if (kolajWrapper) {
                return true;
            }
            if (window._kolajAktif || (typeof _kolajAktif !== 'undefined' && _kolajAktif)) {
                return true;
            }
            if (document.querySelectorAll('.kolaj-cerceve, .kolaj-foto').length > 0) {
                return true;
            }

            // 3. Tuvalde aktif çizimler var mı?
            if (typeof window.drawPaths !== 'undefined' && window.drawPaths && window.drawPaths.length > 0) {
                return true;
            }

            // 4. Tuvalde eklenmiş herhangi bir kullanıcı ögesi var mı? (Metin, rozet, şekil, ikon, callout, kolaj, logo, şablon çerçevesi vb.)
            const editableElements = document.querySelectorAll(
                '#canvas-container .editable-item, #canvas-container .callout-wrap, #canvas-container .custom-shape, ' +
                '#canvas-container .editable-draw, #canvas-container .svg-callout-el, #canvas-container [data-element-type], ' +
                '#canvas-container .kolaj-cerceve, #canvas-container #kolaj-wrapper, ' +
                '#canvas-container .shape-el, #canvas-container [data-shape-type], #canvas-container .added-icon, #canvas-container .canvas-icon, ' +
                '#canvas-container .added-text, #canvas-container .custom-text-box, #canvas-container .co-neon-block, ' +
                '#canvas-container .cvi-item, #canvas-container .tb-image-frame, #canvas-container .tb-layout-text, ' +
                '#canvas-container .tb-info-card, #canvas-container #tb-active-info-card, #canvas-container .tb-polygon-canvas, ' +
                '#canvas-container .draggable:not(#elBadge):not(#elPrice):not(#elDetails):not(#elLogo), ' +
                '#canvas-container .canvas-el:not(#elBadge):not(#elPrice):not(#elDetails):not(#elLogo)'
            );
            if (editableElements && editableElements.length > 0) {
                return true;
            }

            // 5. Firma Logosu aktif mi?
            const logoEl = document.getElementById('elLogo');
            if (logoEl && logoEl.style.display !== 'none' && logoEl.style.visibility !== 'hidden' && logoEl.style.opacity !== '0') {
                return true;
            }

            // 6. Standart Rozetler aktif/görünür mü?
            const elBadge = document.getElementById('elBadge');
            const elPrice = document.getElementById('elPrice');
            const elDetails = document.getElementById('elDetails');
            if ((elBadge && elBadge.style.visibility !== 'hidden' && elBadge.style.display !== 'none') ||
                (elPrice && elPrice.style.visibility !== 'hidden' && elPrice.style.display !== 'none') ||
                (elDetails && elDetails.style.visibility !== 'hidden' && elDetails.style.display !== 'none')) {
                return true;
            }

            // 7. Çizim modu aktif mi? (Kullanıcı çizim aracına bastıysa boş tuvalde çizim yapacak)
            if (typeof window.drawMode !== 'undefined' && window.drawMode && window.drawMode !== 'off') {
                return true;
            }

            return false;
        },

        show() {
            this.isDismissed = false;
            if (!this.el) this.el = document.getElementById('canvasEmptyState');
            if (this.el) {
                this.el.classList.remove('is-hidden');
                this.el.style.removeProperty('display');
                this.el.style.removeProperty('visibility');
                this.el.style.removeProperty('opacity');
                this.el.style.removeProperty('pointer-events');
                this.el.style.setProperty('display', 'flex', 'important');
                this.el.style.setProperty('opacity', '1', 'important');
                this.el.style.setProperty('visibility', 'visible', 'important');
                this.el.style.setProperty('pointer-events', 'auto', 'important');
            }
        },

        hide() {
            if (!this.el) this.el = document.getElementById('canvasEmptyState');
            if (this.el) {
                this.el.classList.add('is-hidden');
                this.el.style.display = 'none';
                this.el.style.setProperty('display', 'none', 'important');
                this.el.style.setProperty('visibility', 'hidden', 'important');
                this.el.style.setProperty('opacity', '0', 'important');
                this.el.style.setProperty('pointer-events', 'none', 'important');
            }
        },

        updateState() {
            // Kullanıcı açıkça kartları kapattıysa (dismissed) veya tuvalde herhangi bir içerik/çizim/öge varsa gizle
            if (this.isDismissed || this.hasActiveCanvasContent()) {
                this.hide();
                this.ensureWhiteCanvas();
            } else {
                this.show();
            }
        }
    };

    window.CanvasEmptyState = CanvasEmptyState;
    window.updateCanvasEmptyStateUI = function() {
        CanvasEmptyState.updateState();
    };

    // DOM Hazır olduğunda başlat
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => CanvasEmptyState.init());
    } else {
        setTimeout(() => CanvasEmptyState.init(), 60);
    }
})();
