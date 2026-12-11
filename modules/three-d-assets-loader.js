/**
 * modules/three-d-assets-loader.js
 * 3D Emlak Nesneleri, 2D Çizgiden 3D Çit Dönüştürücü ve Harici GLB/GLTF Yükleyici.
 * modules/three-d-engine.js içinden modüler olarak ayrıştırılmıştır (Paket 1/Adım 1).
 */
(function (window) {
    'use strict';

    function getEngine() {
        return window.ThreeDEngine || null;
    }

    async function addEstateElement(item, customOpts = {}) {
        const engine = getEngine();
        if (!item || !engine) return null;
        await engine.openStudio(true, false, customOpts.showPanel === true);

        const isFenceItem = item.category === 'fences' || (item.tags && item.tags.includes('çit')) || !!customOpts.isFence;

        let itemDepth = item.depth;
        if (!itemDepth) {
            if (isFenceItem) itemDepth = 8;
            else if (item.category === 'buildings') itemDepth = 65;
            else if (item.category === 'landscape') itemDepth = 20;
            else itemDepth = 30;
        }

        const opts = Object.assign({
            name: item.name,
            text: customOpts.text || '',
            badgeSubtext: customOpts.badgeSubtext || customOpts.subtext || '',
            show3DText: customOpts.show3DText !== undefined ? !!customOpts.show3DText : false,
            svg: item.svg,
            elementType: 'element_3d',
            shapeMode: 'silhouette',
            orientation: item.orientation || (isFenceItem ? 'flat' : 'standing'),
            isBaseAligned: true,
            isFence: isFenceItem,
            frontColor: item.frontColor || '#16a34a',
            sideColor: item.sideColor || (isFenceItem ? '#14532d' : (item.category === 'landscape' ? '#166534' : '#475569')),
            depth: itemDepth,
            bevelEnabled: !isFenceItem,
            bevelThickness: isFenceItem ? 0 : 1.2,
            bevelSize: isFenceItem ? 0 : 0.8,
            planePitch: 0,
            planeYaw: 0,
            planeRoll: 0,
            itemPitch: 0,
            itemRoll: 0,
            planeLocalRot: 0,
            estateItemId: item.id
        }, customOpts);

        if (!isFenceItem && item.svg && typeof engine.extractSvgSilhouetteShape === 'function') {
            try {
                const preRes = await engine.extractSvgSilhouetteShape(item.svg, 220, 220, { forceSilhouette: true });
                if (preRes && preRes.shape) {
                    opts.cachedSilhouette = preRes;
                    opts.isExactSilhouette = true;
                }
            } catch (e) {}
        }

        const newEl = await engine.add3DElementFromData(opts);
        if (newEl) {
            newEl.estateItemId = item.id;
            newEl.isBaseAligned = true;
            newEl.isFence = isFenceItem;
            newEl._originalFrontColor = newEl.frontColor;
            newEl._originalSideColor = newEl.sideColor;
            newEl._userHasChangedColor = false;
            newEl.text = opts.text || '';
            newEl.badgeSubtext = opts.badgeSubtext || '';
            newEl.show3DText = !!opts.show3DText;
            if (opts.cachedSilhouette) {
                newEl.cachedSilhouette = opts.cachedSilhouette;
                newEl.isExactSilhouette = true;
            }
            if (opts.orientation) newEl.orientation = opts.orientation;
            if (opts.planeScale !== undefined) newEl.planeScale = opts.planeScale;
            if (opts.scaleX !== undefined) newEl.scaleX = opts.scaleX;
            if (opts.scaleY !== undefined) newEl.scaleY = opts.scaleY;
            if (opts.scaleZ !== undefined) newEl.scaleZ = opts.scaleZ;
            if (opts.planeLocalRot !== undefined) newEl.planeLocalRot = opts.planeLocalRot;
            if (opts.itemPitch !== undefined) newEl.itemPitch = opts.itemPitch;
            if (opts.itemRoll !== undefined) newEl.itemRoll = opts.itemRoll;
            engine.updateContentTransform(newEl);
            engine.syncControlsUI();
            engine.requestRender();
        }
        return newEl;
    }

    async function setEstateStyle(styleIdOrItem) {
        const engine = getEngine();
        if (!engine) return null;

        let item = null;
        if (typeof styleIdOrItem === 'string') {
            if (window.Estate3DLibrary && typeof window.Estate3DLibrary.getItemById === 'function') {
                item = window.Estate3DLibrary.getItemById(styleIdOrItem);
            }
        } else if (styleIdOrItem && typeof styleIdOrItem === 'object') {
            item = styleIdOrItem;
        }
        if (!item) return null;

        const activeEl = engine.getActiveElement();
        let targetEls = [];
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            const sel = window.ThreeDGrouping.getSelected3DElements();
            if (sel && sel.length > 0) targetEls = sel.slice();
        }
        if (targetEls.length === 0 && activeEl) {
            targetEls = [activeEl];
        }

        if (targetEls.length === 0) {
            return await addEstateElement(item);
        }

        const isFenceItem = item.category === 'fences' || (item.tags && item.tags.includes('çit'));
        let preSilhouette = null;
        if (!isFenceItem && item.svg && typeof engine.extractSvgSilhouetteShape === 'function') {
            try {
                preSilhouette = await engine.extractSvgSilhouetteShape(item.svg, 220, 220, { forceSilhouette: true });
            } catch (e) {}
        }

        let itemDepth = item.depth;
        if (!itemDepth) {
            if (isFenceItem) itemDepth = 8;
            else if (item.category === 'buildings') itemDepth = 65;
            else if (item.category === 'landscape') itemDepth = 20;
            else itemDepth = 30;
        }

        for (const el of targetEls) {
            el.estateItemId = item.id;
            el.name = item.name;
            el.sourceItemName = item.name;
            el.sourceSvg = item.svg;
            el.sourceSvgOriginal = item.svg;
            el.elementType = 'element_3d';
            el.shapeMode = 'silhouette';
            el.isExactSilhouette = !!(preSilhouette && preSilhouette.shape);
            el.cachedSilhouette = preSilhouette;
            el.orientation = item.orientation || (isFenceItem ? 'flat' : 'standing');
            if (item.frontColor) el.frontColor = item.frontColor;
            el.sideColor = item.sideColor || (isFenceItem ? '#14532d' : (item.category === 'landscape' ? '#166534' : '#475569'));
            el.depth = itemDepth;
            el.isFence = isFenceItem;
            el.isBaseAligned = true;

            if (item.svg && item.svg.includes('<text')) {
                try {
                    const parser = new DOMParser();
                    const doc = parser.parseFromString(item.svg, 'image/svg+xml');
                    const tNodes = Array.from(doc.querySelectorAll('text'));
                    if (tNodes.length > 0) {
                        tNodes.sort((a, b) => {
                            const fsA = parseFloat(a.getAttribute('font-size')) || 0;
                            const fsB = parseFloat(b.getAttribute('font-size')) || 0;
                            return fsB - fsA;
                        });
                        el.text = tNodes[0].textContent.trim();
                        if (tNodes.length > 1) {
                            el.badgeSubtext = tNodes[1].textContent.trim();
                        }
                    }
                } catch (e) {}
            }

            engine.recreateContentMeshes(el);
            engine.updateContentTransform(el);
        }

        engine.syncActiveElementFromState();
        engine.syncControlsUI();
        engine.requestRender();

        if (typeof window.recordHistory === 'function') window.recordHistory('Emlak Stili Değiştirildi', true);
        if (typeof window.renderLayers === 'function') window.renderLayers();
        return targetEls[0];
    }

    async function convertLineToFence(targetOrPoints, styleId = 'fence_panel_green') {
        const engine = getEngine();
        if (!engine) return null;

        let pts = [];
        let domElement = null;
        let isPolygonType = false;

        if (Array.isArray(targetOrPoints)) {
            pts = targetOrPoints.slice();
            isPolygonType = pts.length >= 3;
        } else if (targetOrPoints) {
            domElement = (targetOrPoints.nodeType === 1) ? targetOrPoints : null;
            if (domElement) {
                const drawEl = domElement.closest ?
                    (domElement.closest('.editable-draw, .cvi-item, [data-path-id], [data-path-index]') || domElement) : domElement;

                if (typeof window.drawPaths !== 'undefined' && Array.isArray(window.drawPaths)) {
                    let pObj = window.drawPaths.find(p =>
                        p.el === drawEl ||
                        p.el === domElement ||
                        (p.el && (p.el.contains(domElement) || domElement.contains(p.el))) ||
                        (p.id && (drawEl.dataset && drawEl.dataset.pathId === p.id || domElement.dataset && domElement.dataset.pathId === p.id))
                    );
                    if (!pObj && drawEl.dataset && drawEl.dataset.pathIndex !== undefined) {
                        const idx = parseInt(drawEl.dataset.pathIndex, 10);
                        if (!isNaN(idx) && window.drawPaths[idx]) pObj = window.drawPaths[idx];
                    }
                    if (pObj) {
                        if (pObj.type === 'polygon' || pObj.closed) isPolygonType = true;
                        const curLeft = parseFloat(drawEl.style ? drawEl.style.left : 0) || 0;
                        const curTop = parseFloat(drawEl.style ? drawEl.style.top : 0) || 0;
                        const baseLeft = parseFloat(drawEl.dataset && drawEl.dataset.baseLeft !== undefined ? drawEl.dataset.baseLeft : curLeft);
                        const baseTop = parseFloat(drawEl.dataset && drawEl.dataset.baseTop !== undefined ? drawEl.dataset.baseTop : curTop);
                        const shiftX = curLeft - baseLeft;
                        const shiftY = curTop - baseTop;

                        if (Array.isArray(pObj.points) && pObj.points.length >= 2) {
                            pts = pObj.points.map(p => ({ x: p.x + shiftX, y: p.y + shiftY }));
                        } else if (pObj.x1 !== undefined && pObj.x2 !== undefined) {
                            pts = [
                                { x: pObj.x1 + shiftX, y: pObj.y1 + shiftY },
                                { x: pObj.x2 + shiftX, y: pObj.y2 + shiftY }
                            ];
                        }
                    }
                }

                if (pts.length < 2 && drawEl.dataset && drawEl.dataset.polygonPoints) {
                    try {
                        const parsed = JSON.parse(drawEl.dataset.polygonPoints);
                        if (Array.isArray(parsed) && parsed.length >= 2) {
                            const baseL = parseFloat(drawEl.dataset.baseLeft || drawEl.style.left) || 0;
                            const baseT = parseFloat(drawEl.dataset.baseTop || drawEl.style.top) || 0;
                            pts = parsed.map(p => ({ x: baseL + p.x, y: baseT + p.y }));
                            isPolygonType = true;
                        }
                    } catch (e) {}
                }

                if (pts.length < 2) {
                    const polygon = drawEl.querySelector ? (drawEl.querySelector('polygon') || (drawEl.tagName && drawEl.tagName.toLowerCase() === 'polygon' ? drawEl : null)) : null;
                    const polyline = drawEl.querySelector ? (drawEl.querySelector('polyline') || (drawEl.tagName && drawEl.tagName.toLowerCase() === 'polyline' ? drawEl : null)) : null;
                    const line = drawEl.querySelector ? (drawEl.querySelector('line') || (drawEl.tagName && drawEl.tagName.toLowerCase() === 'line' ? drawEl : null)) : null;

                    const baseL = parseFloat(drawEl.dataset && drawEl.dataset.baseLeft !== undefined ? drawEl.dataset.baseLeft : (drawEl.style ? drawEl.style.left : 0)) || 0;
                    const baseT = parseFloat(drawEl.dataset && drawEl.dataset.baseTop !== undefined ? drawEl.dataset.baseTop : (drawEl.style ? drawEl.style.top : 0)) || 0;

                    if (polygon || polyline) {
                        const ptsAttr = (polygon || polyline).getAttribute('points');
                        if (ptsAttr) {
                            pts = ptsAttr.trim().split(/\s+/).map(p => {
                                const [x, y] = p.split(',').map(Number);
                                return { x: baseL + (x || 0), y: baseT + (y || 0) };
                            });
                            isPolygonType = !!polygon || pts.length >= 3;
                        }
                    } else if (line) {
                        pts = [
                            { x: baseL + parseFloat(line.getAttribute('x1') || 0), y: baseT + parseFloat(line.getAttribute('y1') || 0) },
                            { x: baseL + parseFloat(line.getAttribute('x2') || 0), y: baseT + parseFloat(line.getAttribute('y2') || 0) }
                        ];
                    }
                }

                if (pts.length < 2 && typeof window.polygonPoints !== 'undefined' && Array.isArray(window.polygonPoints) && window.polygonPoints.length >= 2) {
                    pts = window.polygonPoints.map(p => ({ x: p.x, y: p.y }));
                    isPolygonType = true;
                }

                domElement = drawEl;
            }
        }

        if (!pts || pts.length < 2) {
            const container = document.getElementById('canvas-container');
            const cw = container ? container.offsetWidth : 1200;
            const ch = container ? container.offsetHeight : 800;
            pts = [
                { x: cw / 2 - 150, y: ch / 2 },
                { x: cw / 2 + 150, y: ch / 2 }
            ];
        }

        if (pts.length >= 3) {
            const first = pts[0];
            const last = pts[pts.length - 1];
            if (Math.hypot(first.x - last.x, first.y - last.y) < 12) {
                pts.pop();
            }
            if (isPolygonType || (domElement && (domElement.querySelector('polygon') || (domElement.dataset && domElement.dataset.drawType === 'polygon')))) {
                isPolygonType = true;
            }
        }

        await engine.openStudio(true, false, false);

        let item = null;
        if (window.Estate3DLibrary) {
            item = window.Estate3DLibrary.getItemById(styleId) || window.Estate3DLibrary.getItems()[0];
        }
        if (!item) {
            console.warn('[ThreeDEngine] Emlak stili bulunamadı:', styleId);
            return null;
        }

        const container = document.getElementById('canvas-container') || document.getElementById('preview-area');
        const cRect = container ? container.getBoundingClientRect() : { left: 0, top: 0, width: 1200, height: 800 };
        const cWidth = (container && container.offsetWidth > 0) ? container.offsetWidth : (cRect.width || 1200);
        const cHeight = (container && container.offsetHeight > 0) ? container.offsetHeight : (cRect.height || 800);

        const canvasEl = engine.getCanvas();
        const renderer = engine.getRenderer();
        const camera = engine.getCamera();

        if (canvasEl && (canvasEl.width !== cWidth || canvasEl.height !== cHeight)) {
            canvasEl.width = cWidth;
            canvasEl.height = cHeight;
        }
        if (renderer) renderer.setSize(cWidth, cHeight, false);
        if (camera) {
            camera.aspect = cWidth / cHeight;
            camera.updateProjectionMatrix();
        }

        const fov = (camera && camera.fov) ? camera.fov : 45;
        const camZ = (camera && camera.position && typeof camera.position.z === 'number') ? camera.position.z : 850;
        const visibleHeightAtZ0 = 2 * camZ * Math.tan(THREE.MathUtils.degToRad(fov / 2));
        const unitsPerPixelY = visibleHeightAtZ0 / cHeight;
        const visibleWidthAtZ0 = visibleHeightAtZ0 * camera.aspect;
        const unitsPerPixelX = visibleWidthAtZ0 / cWidth;

        const ground3DPoints = pts.map(pt => ({
            x: (pt.x - cWidth / 2) * unitsPerPixelX,
            y: -(pt.y - cHeight / 2) * unitsPerPixelY
        }));

        if (ground3DPoints.length < 2) return null;

        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        pts.forEach(p => {
            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.y > maxY) maxY = p.y;
        });
        const drawSpanX = Math.max(10, maxX - minX);
        const drawSpanY = Math.max(10, maxY - minY);
        const drawDiagonalPx = Math.hypot(drawSpanX, drawSpanY);

        const targetFenceHeightPx = Math.max(16, Math.min(26, drawDiagonalPx * 0.028));
        const targetHeight3D = targetFenceHeightPx * unitsPerPixelY;

        const baseMeshHeight = 110;
        const baseMeshWidth = 220;
        const desiredScaleY = Math.max(0.04, Math.min(0.35, targetHeight3D / baseMeshHeight));

        const isClosed = isPolygonType && ground3DPoints.length >= 3;
        const numEdges = isClosed ? ground3DPoints.length : (ground3DPoints.length - 1);
        const segments = [];

        for (let i = 0; i < numEdges; i++) {
            let p1 = ground3DPoints[i];
            let p2 = ground3DPoints[(i + 1) % ground3DPoints.length];
            let dx = p2.x - p1.x;
            let dy = p2.y - p1.y;
            const segLen = Math.hypot(dx, dy);
            if (segLen < 4) continue;

            if (dx < 0 || (Math.abs(dx) < 0.001 && dy < 0)) {
                const tmp = p1; p1 = p2; p2 = tmp;
                dx = -dx;
                dy = -dy;
            }

            const angleRad = Math.atan2(dy, dx);
            const angleDeg = THREE.MathUtils.radToDeg(angleRad);

            const naturalPanelWidth3D = baseMeshWidth * desiredScaleY * 2.5;
            const panelCount = Math.min(3, Math.max(1, Math.round(segLen / Math.max(60, naturalPanelWidth3D))));
            const stepX = dx / panelCount;
            const stepY = dy / panelCount;
            const subLen = segLen / panelCount;

            const panelScaleX = subLen / baseMeshWidth;
            const panelScaleY = desiredScaleY;

            for (let k = 0; k < panelCount; k++) {
                const midX = p1.x + stepX * (k + 0.5);
                const midY = p1.y + stepY * (k + 0.5);

                segments.push({
                    posX: Math.round(midX),
                    posY: Math.round(midY),
                    scale: 1.0,
                    scaleX: panelScaleX,
                    scaleY: panelScaleY,
                    rot: Math.round(angleDeg)
                });
            }
        }

        if (segments.length === 0) return null;

        const createdElements = [];
        const fenceGroupId = 'grp_fence_' + Date.now();

        for (const s of segments) {
            const el = await addEstateElement(item, {
                posX: s.posX,
                posY: s.posY,
                posZ: 0,
                planeScale: s.scale,
                scaleX: s.scaleX,
                scaleY: s.scaleY,
                planeLocalRot: s.rot,
                planePitch: 0,
                planeYaw: 0,
                planeRoll: 0,
                itemPitch: 0,
                orientation: 'flat',
                isBaseAligned: true,
                isFence: true,
                depth: 3,
                bevelEnabled: false
            });
            if (el) {
                el.groupId = fenceGroupId;
                el.isFenceGroup = true;
                createdElements.push(el);
            }
        }

        if (domElement) {
            if (domElement.parentNode) domElement.remove();
            if (typeof window.drawPaths !== 'undefined' && Array.isArray(window.drawPaths)) {
                const idx = window.drawPaths.findIndex(p => p.el === domElement || (p.id && domElement.dataset && domElement.dataset.pathId === p.id));
                if (idx > -1) window.drawPaths.splice(idx, 1);
            }
            if (typeof window.redrawAll === 'function') window.redrawAll();
            if (typeof window.renderLayers === 'function') window.renderLayers();
        }

        if (createdElements.length > 0) {
            const state = engine.getState();
            state.groupEditMode = 'all';
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.setSelected3DElements === 'function') {
                window.ThreeDGrouping.setSelected3DElements(createdElements);
            }
            const midIdx = Math.floor(createdElements.length / 2);
            engine.setActiveElement(createdElements[midIdx]);
            engine.syncControlsUI();
            engine.requestRender();
            if (typeof window.showToast === 'function') {
                window.showToast(`${createdElements.length} adet 3D çit paneli birleşik olarak yerleştirildi!`, 'info');
            }
        }

        return createdElements;
    }

    async function loadGLBFile(file) {
        const engine = getEngine();
        if (!file || !engine) return;

        if (window.SecurityGuard && typeof window.SecurityGuard.validate3DFile === 'function') {
            const check = window.SecurityGuard.validate3DFile(file);
            if (!check.valid) {
                if (typeof window.showToast === 'function') window.showToast(check.error, 'error');
                else if (typeof window.showAppToast === 'function') window.showAppToast(check.error, 'error');
                else alert(check.error);
                return;
            }
        }

        await engine.openStudio(true, false, false);

        if (!window.THREE) {
            await engine.loadLibraries();
        }

        if (!THREE.GLTFLoader) {
            try {
                await engine.loadScript('./assets/vendor/GLTFLoader.js');
            } catch (e) {
                try {
                    await engine.loadScript('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js');
                } catch (err2) {
                    console.error('[ThreeDEngine] GLTFLoader yüklenemedi:', err2);
                    if (window.showToast) window.showToast('GLTFLoader yüklenemedi!', 'error');
                    return;
                }
            }
        }

        if (!THREE.DRACOLoader) {
            try {
                await engine.loadScript('./assets/vendor/DRACOLoader.js');
            } catch (err) {
                try {
                    await engine.loadScript('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/DRACOLoader.js');
                } catch (e) {}
            }
        }

        const reader = new FileReader();
        reader.onerror = (err) => {
            console.error('[ThreeDEngine] Dosya okuma hatası:', err);
            if (window.showToast) window.showToast('3D model dosyası okunamadı.', 'error');
        };
        reader.onload = async (e) => {
            let dracoLoader = null;
            const cleanupDraco = () => {
                if (dracoLoader && typeof dracoLoader.dispose === 'function') {
                    try { dracoLoader.dispose(); } catch (de) {}
                    dracoLoader = null;
                }
            };
            try {
                const contents = e.target.result;
                const loader = new THREE.GLTFLoader();
                if (THREE.DRACOLoader) {
                    dracoLoader = new THREE.DRACOLoader();
                    dracoLoader.setDecoderPath('./assets/vendor/draco/');
                    loader.setDRACOLoader(dracoLoader);
                }
                loader.parse(contents, '', (gltf) => {
                    cleanupDraco();
                    const rootModel = gltf.scene || gltf.scenes[0];
                    if (!rootModel) return;

                    rootModel.traverse((child) => {
                        if (child.isMesh) {
                            child.castShadow = true;
                            child.receiveShadow = true;
                            if (child.material) {
                                const mats = Array.isArray(child.material) ? child.material : [child.material];
                                mats.forEach(m => {
                                    m.side = THREE.DoubleSide;
                                    if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
                                        if (m.roughness === undefined || m.roughness < 0.35) m.roughness = 0.55;
                                        if (m.metalness !== undefined && m.metalness > 0.5) m.metalness = 0.25;
                                    }
                                });
                            }
                        }
                    });

                    rootModel.position.set(0, 0, 0);
                    rootModel.rotation.set(0, 0, 0);
                    rootModel.scale.set(1, 1, 1);
                    rootModel.updateMatrixWorld(true);

                    const rawBox = new THREE.Box3();
                    let hasValidMesh = false;
                    rootModel.traverse(node => {
                        if (node.isMesh && node.geometry) {
                            if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
                            const b = node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld);
                            rawBox.union(b);
                            hasValidMesh = true;
                        }
                    });
                    if (!hasValidMesh || rawBox.isEmpty()) {
                        rawBox.setFromObject(rootModel);
                    }

                    const rawSize = new THREE.Vector3();
                    rawBox.getSize(rawSize);

                    const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
                    const targetSize = 220;
                    const autoScale = (maxDim > 0 && isFinite(maxDim)) ? (targetSize / maxDim) : 1.0;
                    rootModel.scale.set(autoScale, autoScale, autoScale);
                    rootModel.updateMatrixWorld(true);

                    const scaledBox = new THREE.Box3();
                    let hasScaledMesh = false;
                    rootModel.traverse(node => {
                        if (node.isMesh && node.geometry) {
                            node.geometry.computeBoundingBox();
                            const b = node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld);
                            scaledBox.union(b);
                            hasScaledMesh = true;
                        }
                    });
                    if (!hasScaledMesh || scaledBox.isEmpty()) {
                        scaledBox.setFromObject(rootModel);
                    }
                    const scaledCenter = new THREE.Vector3();
                    scaledBox.getCenter(scaledCenter);
                    const scaledSize = new THREE.Vector3();
                    scaledBox.getSize(scaledSize);

                    if (isFinite(scaledCenter.x) && isFinite(scaledCenter.y) && isFinite(scaledCenter.z)) {
                        rootModel.position.x = -scaledCenter.x;
                        rootModel.position.y = -scaledCenter.y;
                        rootModel.position.z = -scaledCenter.z;
                    }
                    rootModel.updateMatrixWorld(true);

                    const modelPivot = new THREE.Group();
                    modelPivot.name = 'gltfPivotGroup';
                    modelPivot.add(rootModel);

                    const elements = engine.getElements();
                    if (elements.length > 0 && elements[0].isAutoDefault) {
                        elements[0].isAutoDefault = false;
                    }

                    const cleanName = file.name.replace(/\.[^/.]+$/, '');
                    const newEl = engine.createDefaultElement({
                        name: cleanName,
                        sourceItemName: cleanName,
                        elementType: 'element_3d',
                        orientation: 'standing',
                        posX: 0,
                        posY: 0,
                        posZ: 0,
                        depth: Math.round(scaledSize.z) || 100,
                        planeScale: 1.0,
                        visible: true
                    });

                    engine.initElementThreeObjects(newEl);
                    newEl.customGltfModel = modelPivot;
                    newEl.contentGroup.add(modelPivot);
                    newEl._localBoundingBox = new THREE.Box3().setFromObject(modelPivot);
                    newEl.frontColor = '#ffffff';
                    newEl.sideColor = '#ffffff';
                    newEl.modelExposure = 0;
                    newEl.modelShadows = 25;
                    newEl.modelHighlights = 0;
                    newEl.modelContrast = 8;
                    newEl.modelSaturation = 0;
                    newEl.modelWarmth = 0;
                    newEl.modelRoughness = null;
                    newEl.modelMetalness = null;
                    newEl.modelSelfShadow = false;

                    modelPivot.traverse(node => {
                        if (node.isMesh && node.material) {
                            node.castShadow = true;
                            node.receiveShadow = false;
                            const mats = Array.isArray(node.material) ? node.material : [node.material];
                            mats.forEach(m => {
                                if (!m._origColor && m.color) m._origColor = m.color.clone();
                                m.needsUpdate = true;
                            });
                        }
                    });

                    if (window.ThreeDModelColors && typeof window.ThreeDModelColors.applyAppearance === 'function') {
                        window.ThreeDModelColors.applyAppearance(newEl);
                    }

                    engine.updateShadowPlaneGeometry(newEl);

                    elements.push(newEl);
                    engine.setActiveElement(newEl);
                    engine.updateContentTransform(newEl);
                    engine.syncControlsUI();
                    engine.update3DLayersOrder();
                    engine.requestRender();

                    if (typeof window.recordHistory === 'function') window.recordHistory('3D Model Yüklendi', true);
                    if (typeof window.renderLayers === 'function') window.renderLayers();
                }, (error) => {
                    cleanupDraco();
                    console.warn('[ThreeDEngine] GLTF çözümleme uyarısı:', error);
                    const notifyFn = window.showToast || window.showAppToast;
                    if (typeof notifyFn === 'function') notifyFn('3D Model yüklenemedi: ' + (error && error.message ? error.message : 'Uyumsuz veya eksik dosya'), 'warning');
                });
            } catch (syncErr) {
                cleanupDraco();
                console.warn('[ThreeDEngine] GLTF yükleme uyarısı:', syncErr);
                const notifyFn = window.showToast || window.showAppToast;
                if (typeof notifyFn === 'function') notifyFn('3D model dosyası okunamadı veya desteklenmiyor.', 'warning');
            }
        };
        reader.readAsArrayBuffer(file);
    }

    window.ThreeDAssetsLoader = {
        addEstateElement: addEstateElement,
        setEstateStyle: setEstateStyle,
        convertLineToFence: convertLineToFence,
        loadGLBFile: loadGLBFile
    };
})(window);
