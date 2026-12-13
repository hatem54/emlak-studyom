/**
 * ============================================================================
 * EMLAK STÜDYOM - YAZIYI 3D ŞEKLE AKTARMA & SARMA MODÜLÜ (v1.0)
 * ----------------------------------------------------------------------------
 * Yazı ve Font sekmesindeki 2D veya 3D yazıları Küre, Silindir, Küp, Üçgen
 * (Piramit) ve Prizma 3D taşıyıcı formlarının etrafına sarar.
 * Taşıyıcı şekil gizlendiğinde dahi sarılı 3D yazı görsel olarak o formda kalır.
 * ============================================================================
 */
(function(window) {
    'use strict';

    const SHAPE_LABELS = {
        none: 'Yok',
        sphere: 'Küre',
        cylinder: 'Silindir',
        cube: 'Küp',
        pyramid: 'Üçgen Piramit',
        prism: 'Prizma',
        mask: 'Maske Alanı'
    };

    const VALID_SHAPES = ['sphere', 'cylinder', 'cube', 'pyramid', 'prism', 'mask'];

    function _getActive2DTextEl() {
        const candidates = [
            window.selectedEl,
            typeof window.getSelectedTextEl === 'function' ? window.getSelectedTextEl() : null
        ];
        if (Array.isArray(window.selectedElements) && window.selectedElements.length > 0) {
            candidates.push(window.selectedElements[0]);
        }
        for (const el of candidates) {
            if (!el || el.nodeType !== 1) continue;
            if (el.id === 'elTitle' || el.classList.contains('editable-text') || el.classList.contains('custom-text-el') || el.classList.contains('custom-text-box') || el.classList.contains('neon-text-el')) {
                return el;
            }
        }
        return null;
    }

    function _getActive3DTextEl() {
        const eng = window.ThreeDEngine;
        if (!eng || typeof eng.isActive !== 'function' || !eng.isActive()) return null;
        if (typeof eng.isSelected === 'function' && !eng.isSelected()) return null;
        const el = typeof eng.getActiveElement === 'function' ? eng.getActiveElement() : null;
        if (!el) return null;
        if (el.elementType && el.elementType !== 'text') return null;
        return el;
    }

    function _measureGlyphMetrics(THREE, font, text, fontSize, depth, bevelEnabled, bevelThickness, bevelSize) {
        const glyphs = (font && font.data && font.data.glyphs) ? font.data.glyphs : {};
        const resolution = (font && font.data && font.data.resolution) ? font.data.resolution : 1000;
        const scaleRes = fontSize / resolution;
        const spaceAdvance = fontSize * 0.34;
        const items = [];
        let cursor = 0;

        // Ortak taban ve dikey merkez ölçüsü için örnek büyük harf yüksekliği hesapla
        let capMinY = 0;
        let capMaxY = fontSize * 0.72;
        try {
            const sampleGeo = new THREE.TextGeometry('H', {
                font: font,
                size: fontSize,
                height: Math.max(1, depth),
                curveSegments: 4,
                bevelEnabled: false
            });
            sampleGeo.computeBoundingBox();
            if (sampleGeo.boundingBox) {
                capMinY = sampleGeo.boundingBox.min.y;
                capMaxY = sampleGeo.boundingBox.max.y;
            }
            sampleGeo.dispose();
        } catch (e) {}
        const baselineCenterY = (capMinY + capMaxY) * 0.5;
        const capHeight = Math.max(10, capMaxY - capMinY);

        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            const glyph = glyphs[ch] || glyphs['?'];
            const ha = (glyph && typeof glyph.ha === 'number') ? glyph.ha * scaleRes : spaceAdvance;

            if (ch === ' ' || ch === '\t' || ch === '\n') {
                items.push({ ch: ' ', geo: null, advance: ha || spaceAdvance, centerOffset: (ha || spaceAdvance) * 0.5, start: cursor });
                cursor += (ha || spaceAdvance);
                continue;
            }

            let geo = null;
            try {
                geo = new THREE.TextGeometry(ch, {
                    font: font,
                    size: fontSize,
                    height: Math.max(1, depth),
                    curveSegments: 6,
                    bevelEnabled: !!bevelEnabled,
                    bevelThickness: bevelThickness,
                    bevelSize: bevelSize,
                    bevelOffset: 0,
                    bevelSegments: 2
                });
                geo.computeBoundingBox();
                if (geo.boundingBox && isFinite(geo.boundingBox.min.x)) {
                    const bb = geo.boundingBox;
                    const cx = (bb.min.x + bb.max.x) * 0.5;
                    const cz = (bb.min.z + bb.max.z) * 0.5;
                    geo.translate(-cx, -baselineCenterY, -cz);
                } else {
                    geo.dispose();
                    geo = null;
                }
            } catch (e) {
                if (geo) geo.dispose();
                geo = null;
            }

            const adv = Math.max(4, ha || fontSize * 0.55);
            items.push({
                ch: ch,
                geo: geo,
                advance: adv,
                centerOffset: adv * 0.5,
                start: cursor
            });
            cursor += adv;
        }

        return {
            items: items,
            totalAdvance: Math.max(1, cursor),
            capHeight: capHeight
        };
    }

    function _createCarrierMaterial(THREE, el) {
        const col = el.wrap3DCarrierColor || '#1e293b';
        return new THREE.MeshStandardMaterial({
            color: new THREE.Color(col),
            metalness: 0.25,
            roughness: 0.42
        });
    }

    function _buildContinuousString(font, textString, repeatCount) {
        const count = Math.max(1, Math.min(8, parseInt(repeatCount, 10) || 1));
        if (count === 1) return textString;
        const glyphs = (font && font.data && font.data.glyphs) ? font.data.glyphs : {};
        const sep = glyphs['\u2022'] ? '  \u2022  ' : '  -  ';
        let out = '';
        for (let i = 0; i < count; i++) {
            out += textString + sep;
        }
        return out;
    }

    function _cloneCharMaterial(matOrArr) {
        if (Array.isArray(matOrArr)) {
            return matOrArr.map(m => (m && typeof m.clone === 'function') ? m.clone() : m);
        }
        return (matOrArr && typeof matOrArr.clone === 'function') ? matOrArr.clone() : matOrArr;
    }

    function _attachCharUserData(mesh, nx, ny, nz, frontMat, sideMat, el) {
        const m0 = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const m1 = Array.isArray(mesh.material) ? mesh.material[1] : null;
        mesh.userData.isWrapCharNode = true;
        mesh.userData.wrapLocalNormal = { x: nx, y: ny, z: nz };
        mesh.userData.baseFrontHex = m0 && m0.color ? ('#' + m0.color.getHexString()) : (el.frontColor || '#ffffff');
        mesh.userData.baseSideHex = m1 && m1.color ? ('#' + m1.color.getHexString()) : (el.sideColor || '#334155');
        mesh.userData.baseNeonInt = m0 && m0.emissiveIntensity ? m0.emissiveIntensity : 0;
    }

    function _placeOnCylinderOrSphere(itemGeo, material, isSphere, R, ringY, offset, angleRad, charScale, depthRatio = 1.0, el = null) {
        const mesh = new THREE.Mesh(itemGeo, _cloneCharMaterial(material));
        mesh.castShadow = true;
        mesh.scale.set(charScale, charScale, Math.min(1.25, Math.max(0.45, charScale)));

        const pivot = new THREE.Group();
        pivot.add(mesh);

        if (isSphere) {
            const clampedY = Math.max(-R * 0.80, Math.min(R * 0.80, ringY));
            const rLat = Math.sqrt(Math.max(64, R * R - clampedY * clampedY));
            const latTilt = Math.atan2(clampedY, rLat);
            const rOut = rLat + offset;

            const holder = new THREE.Group();
            holder.position.set(0, clampedY, 0);
            holder.rotation.y = angleRad;

            const pitchPivot = new THREE.Group();
            pitchPivot.position.set(0, 0, rOut);
            pitchPivot.rotation.x = -latTilt;
            pitchPivot.add(mesh);

            holder.add(pitchPivot);
            _attachCharUserData(mesh, 0, 0, 1, null, null, el || {});
            return holder;
        }

        const rOutX = R + offset;
        const rOutZ = R * depthRatio + offset;
        const px = Math.sin(angleRad) * rOutX;
        const pz = Math.cos(angleRad) * rOutZ;
        pivot.position.set(px, ringY, pz);
        pivot.rotation.y = Math.atan2(rOutZ * Math.sin(angleRad), rOutX * Math.cos(angleRad));
        _attachCharUserData(mesh, 0, 0, 1, null, null, el || {});
        return pivot;
    }

    function _placeOnPolygonPerimeter(THREE, itemGeo, material, facesCount, apothem, faceWidth, ringY, offset, sPos, slopePitch, charScale, el = null) {
        const totalPerim = facesCount * faceWidth;
        const wrappedS = ((sPos % totalPerim) + totalPerim) % totalPerim;
        const faceIdx = Math.floor(wrappedS / faceWidth);
        const localT = wrappedS - faceIdx * faceWidth;
        const localX = localT - faceWidth * 0.5;

        const mesh = new THREE.Mesh(itemGeo, _cloneCharMaterial(material));
        mesh.castShadow = true;
        mesh.scale.set(charScale, charScale, Math.min(1.25, Math.max(0.45, charScale)));

        const faceGroup = new THREE.Group();
        faceGroup.rotation.y = faceIdx * ((Math.PI * 2) / facesCount);

        const localZ = apothem + offset;
        const innerPivot = new THREE.Group();
        innerPivot.position.set(localX, ringY, localZ);
        if (slopePitch !== 0) {
            innerPivot.rotation.x = -slopePitch;
        }
        innerPivot.add(mesh);
        faceGroup.add(innerPivot);
        _attachCharUserData(mesh, 0, 0, 1, null, null, el || {});
        return faceGroup;
    }

    /**
     * ThreeDEngine.recreateContentMeshes() tarafından çağrılır.
     * el.wrap3DShape değerine göre 3D harf grubu (+ opsiyonel taşıyıcı şekil) üretir.
     */
    function buildWrappedGroup(THREE, font, el, textString, frontMat, sideMat, isFlatDepth) {
        if (!THREE || !font || !el) return null;
        const shapeType = el.wrap3DShape;
        if (!VALID_SHAPES.includes(shapeType)) return null;

        const group = new THREE.Group();
        group.name = 'textShapeWrapGroup';

        const R = Math.max(36, Math.min(260, parseFloat(el.wrap3DRadius) || 95));
        const offset = Math.max(0, Math.min(40, el.wrap3DOffset !== undefined ? parseFloat(el.wrap3DOffset) : 4));
        const repeat = Math.max(1, Math.min(6, parseInt(el.wrap3DRepeat, 10) || 2));
        const fontSize = Math.max(12, Math.min(120, parseFloat(el.textSize) || 34));
        const depth = isFlatDepth ? 1.5 : Math.max(2, Math.min(28, parseFloat(el.depth) || 10));
        const bevelOn = !isFlatDepth && !!el.bevelEnabled;
        const bThick = bevelOn ? Math.min(2.5, parseFloat(el.bevelThickness) || 1.5) : 0;
        const bSize = bevelOn ? Math.min(2.0, parseFloat(el.bevelSize) || 1.0) : 0;

        const fullStr = _buildContinuousString(font, textString, repeat);
        const metrics = _measureGlyphMetrics(THREE, font, fullStr, fontSize, depth, bevelOn, bThick, bSize);
        const charMat = isFlatDepth ? frontMat : [frontMat, sideMat];

        let ringY = parseFloat(el.wrap3DRingY) || 0;
        let carrierMesh = null;

        // 1. Taşıyıcı 3D şekli oluştur (açık ise sahneye eklenir)
        if (shapeType === 'sphere') {
            if (el.wrap3DShowCarrier !== false) {
                const geo = new THREE.SphereGeometry(R, 40, 28);
                carrierMesh = new THREE.Mesh(geo, _createCarrierMaterial(THREE, el));
            }
            const clampedY = Math.max(-R * 0.80, Math.min(R * 0.80, ringY));
            const rLat = Math.sqrt(Math.max(64, R * R - clampedY * clampedY));
            const rOut = rLat + offset;
            const perim = Math.PI * 2 * rOut;

            const spanAngle = (repeat === 1 && metrics.totalAdvance < perim * 0.82)
                ? (metrics.totalAdvance / rOut)
                : (Math.PI * 2);
            const targetArcLen = spanAngle * rOut;
            const scale = (repeat === 1 && metrics.totalAdvance < perim * 0.82)
                ? 1.0
                : Math.max(0.28, Math.min(1.65, targetArcLen / metrics.totalAdvance));

            const startTheta = -((metrics.totalAdvance * scale) / rOut) * 0.5;
            for (const item of metrics.items) {
                if (!item.geo) continue;
                const sCenter = (item.start + item.centerOffset) * scale;
                const theta = startTheta + (sCenter / rOut);
                group.add(_placeOnCylinderOrSphere(item.geo, charMat, true, R, ringY, offset, theta, scale, 1.0, el));
            }
        } else if (shapeType === 'cylinder' || shapeType === 'mask') {
            const isMaskWrap = (shapeType === 'mask');
            const defaultRatio = isMaskWrap ? 0.72 : 1.0;
            const depthRatio = Math.max(0.35, Math.min(1.35, parseFloat(el.wrap3DEllipseZ) || defaultRatio));
            const cylH = Math.max(metrics.capHeight * 1.65, R * 1.25);
            if (el.wrap3DShowCarrier !== false) {
                const geo = new THREE.CylinderGeometry(R, R, cylH, 40, 1, false);
                if (isMaskWrap) geo.scale(1, 1, depthRatio);
                const cMat = _createCarrierMaterial(THREE, el);
                if (isMaskWrap) {
                    cMat.transparent = true;
                    cMat.opacity = 0.28;
                }
                carrierMesh = new THREE.Mesh(geo, cMat);
            }
            const rOutAvg = ((R + offset) + (R * depthRatio + offset)) * 0.5;
            const perim = Math.PI * 2 * rOutAvg;
            const singleFit = (repeat === 1 && metrics.totalAdvance < perim * 0.82);
            const scale = singleFit ? 1.0 : Math.max(0.28, Math.min(1.65, perim / metrics.totalAdvance));
            const startTheta = -((metrics.totalAdvance * scale) / rOutAvg) * 0.5;

            for (const item of metrics.items) {
                if (!item.geo) continue;
                const sCenter = (item.start + item.centerOffset) * scale;
                const theta = startTheta + (sCenter / rOutAvg);
                group.add(_placeOnCylinderOrSphere(item.geo, charMat, false, R, ringY, offset, theta, scale, depthRatio, el));
            }
        } else if (shapeType === 'cube') {
            const half = R * 0.82;
            const side = half * 2;
            if (el.wrap3DShowCarrier !== false) {
                const geo = new THREE.BoxGeometry(side, side, side);
                carrierMesh = new THREE.Mesh(geo, _createCarrierMaterial(THREE, el));
            }
            const perim = 4 * side;

            if (repeat === 4) {
                // Her bir yüze ortalı 1 kopya yerleştir
                const singleMetrics = _measureGlyphMetrics(THREE, font, textString, fontSize, depth, bevelOn, bThick, bSize);
                const maxFaceTextW = side * 0.86;
                const faceScale = Math.max(0.25, Math.min(1.3, maxFaceTextW / singleMetrics.totalAdvance));
                const wordW = singleMetrics.totalAdvance * faceScale;
                for (let f = 0; f < 4; f++) {
                    const faceStart = f * side + (side - wordW) * 0.5;
                    for (const item of singleMetrics.items) {
                        if (!item.geo) continue;
                        const clonedGeo = (f === 0) ? item.geo : item.geo.clone();
                        const sCenter = faceStart + (item.start + item.centerOffset) * faceScale;
                        group.add(_placeOnPolygonPerimeter(THREE, clonedGeo, charMat, 4, half, side, ringY, offset, sCenter, 0, faceScale, el));
                    }
                }
            } else {
                const singleFit = (repeat === 1 && metrics.totalAdvance < perim * 0.80);
                const scale = singleFit ? 1.0 : Math.max(0.25, Math.min(1.6, perim / metrics.totalAdvance));
                const totalW = metrics.totalAdvance * scale;
                const startS = (repeat === 1 && singleFit) ? (side * 0.5 - totalW * 0.5) : 0;
                for (const item of metrics.items) {
                    if (!item.geo) continue;
                    const sCenter = startS + (item.start + item.centerOffset) * scale;
                    group.add(_placeOnPolygonPerimeter(THREE, item.geo, charMat, 4, half, side, ringY, offset, sCenter, 0, scale, el));
                }
            }
        } else if (shapeType === 'prism' || shapeType === 'pyramid') {
            const isPyramid = (shapeType === 'pyramid');
            const rTri = R * 1.18;
            const bodyH = isPyramid ? Math.max(metrics.capHeight * 2.2, R * 1.68) : Math.max(metrics.capHeight * 1.65, R * 1.32);

            if (el.wrap3DShowCarrier !== false) {
                const geo = isPyramid
                    ? new THREE.ConeGeometry(rTri, bodyH, 3, 1, false)
                    : new THREE.CylinderGeometry(rTri, rTri, bodyH, 3, 1, false);
                carrierMesh = new THREE.Mesh(geo, _createCarrierMaterial(THREE, el));
                // Ön düzlem doğrudan +Z yönüne baksın
                carrierMesh.rotation.y = Math.PI;
            }

            const apothemBase = rTri * 0.5;
            let effY = ringY;
            let kScale = 1.0;
            let slopePitch = 0;
            let effOffset = offset;

            if (isPyramid) {
                if (!ringY) effY = -bodyH * 0.16;
                effY = Math.max(-bodyH * 0.36, Math.min(bodyH * 0.20, effY));
                kScale = Math.max(0.24, (bodyH * 0.5 - effY) / bodyH);
                slopePitch = Math.atan2(apothemBase, bodyH);
                effOffset = offset / Math.cos(slopePitch);
            }

            const apothem = apothemBase * kScale;
            const side = rTri * Math.sqrt(3) * kScale;
            const perim = 3 * side;

            if (repeat === 3) {
                const singleMetrics = _measureGlyphMetrics(THREE, font, textString, fontSize, depth, bevelOn, bThick, bSize);
                const maxFaceW = side * 0.82;
                const faceScale = Math.max(0.22, Math.min(1.25, maxFaceW / singleMetrics.totalAdvance));
                const wordW = singleMetrics.totalAdvance * faceScale;
                for (let f = 0; f < 3; f++) {
                    const faceStart = f * side + (side - wordW) * 0.5;
                    for (const item of singleMetrics.items) {
                        if (!item.geo) continue;
                        const clonedGeo = (f === 0) ? item.geo : item.geo.clone();
                        const sCenter = faceStart + (item.start + item.centerOffset) * faceScale;
                        group.add(_placeOnPolygonPerimeter(THREE, clonedGeo, charMat, 3, apothem, side, effY, effOffset, sCenter, slopePitch, faceScale, el));
                    }
                }
            } else {
                const singleFit = (repeat === 1 && metrics.totalAdvance < perim * 0.78);
                const scale = singleFit ? 1.0 : Math.max(0.22, Math.min(1.55, perim / metrics.totalAdvance));
                const totalW = metrics.totalAdvance * scale;
                const startS = (repeat === 1 && singleFit) ? (side * 0.5 - totalW * 0.5) : 0;
                for (const item of metrics.items) {
                    if (!item.geo) continue;
                    const sCenter = startS + (item.start + item.centerOffset) * scale;
                    group.add(_placeOnPolygonPerimeter(THREE, item.geo, charMat, 3, apothem, side, effY, effOffset, sCenter, slopePitch, scale, el));
                }
            }
        }

        if (carrierMesh) {
            carrierMesh.name = 'shapeWrapCarrierMesh';
            carrierMesh.castShadow = true;
            carrierMesh.receiveShadow = true;
            carrierMesh.userData.isShapeWrapCarrier = true;
            group.add(carrierMesh);
        }

        return group;
    }

    async function _ensure3DTextTarget(shapeType) {
        let eng = window.ThreeDEngine;
        if (!eng && typeof window.load3DEngineImmediately === 'function') {
            try {
                await window.load3DEngineImmediately();
            } catch (err) {
                console.warn('[TextShapeWrap] 3D motoru yüklenemedi:', err);
            }
            eng = window.ThreeDEngine;
        }
        if (!eng) return null;

        let active3D = _getActive3DTextEl();
        if (active3D) return active3D;

        let active2D = _getActive2DTextEl();
        if (!active2D) {
            const textEls = document.querySelectorAll('#canvas-container .canvas-el.custom-text-el, #canvas-container .canvas-el.custom-text-box, #canvas-container .neon-text-el');
            if (textEls.length > 0) active2D = textEls[textEls.length - 1];
        }

        const rVal = parseFloat(document.getElementById('wrap3DRadiusSlider')?.value || '95') || 95;
        const oVal = parseFloat(document.getElementById('wrap3DOffsetSlider')?.value || '4') || 4;
        const repVal = parseInt(document.getElementById('wrap3DRepeatSlider')?.value || '2', 10) || 2;
        const cCol = document.getElementById('wrap3DCarrierColorInput')?.value || '#1e293b';
        const hasCustomShadow = !!(eng.state && eng.state._shadowCustomized);
        const preservedShadow = hasCustomShadow ? eng.state.shadowOpacity : undefined;

        if (active2D && typeof eng.convert2DBadgeTo3D === 'function') {
            const convMeta = {
                flat3D: false,
                forceGizmo: true,
                showPanel: false,
                depth: 10,
                wrap3DShape: shapeType,
                wrap3DShowCarrier: true,
                wrap3DRadius: rVal,
                wrap3DOffset: oVal,
                wrap3DRepeat: repVal,
                wrap3DCarrierColor: cCol
            };
            if (hasCustomShadow) convMeta.shadowOpacity = preservedShadow;
            await eng.convert2DBadgeTo3D(active2D, convMeta);
            return eng.getActiveElement ? eng.getActiveElement() : null;
        }

        if (typeof eng.add3DText === 'function') {
            const addOpts = {
                showPanel: false,
                depth: 10,
                wrap3DShape: shapeType,
                wrap3DShowCarrier: true,
                wrap3DRadius: rVal,
                wrap3DOffset: oVal,
                wrap3DRepeat: repVal,
                wrap3DCarrierColor: cCol
            };
            if (hasCustomShadow) addOpts.shadowOpacity = preservedShadow;
            await eng.add3DText('LÜKS PORTFÖY', addOpts);
            if (typeof eng.toggleGizmo === 'function') eng.toggleGizmo(true);
            return eng.getActiveElement ? eng.getActiveElement() : null;
        }
        return null;
    }

    let _rebuildTimer = null;
    function _scheduleRebuild(el) {
        if (!el) return;
        if (_rebuildTimer) cancelAnimationFrame(_rebuildTimer);
        _rebuildTimer = requestAnimationFrame(() => {
            _rebuildTimer = null;
            const eng = window.ThreeDEngine;
            if (!eng) return;
            if (typeof eng.recreateContentMeshes === 'function') eng.recreateContentMeshes(el);
            if (typeof eng.updateContentTransform === 'function') eng.updateContentTransform(el);
            if (typeof eng.updateGizmoPositions === 'function') eng.updateGizmoPositions();
            if (typeof eng.requestRender === 'function') eng.requestRender();
        });
    }

    function _exitMaskEditingIfActive() {
        if (window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive()) {
            if (typeof window.ForegroundMask.finishSelection === 'function') {
                window.ForegroundMask.finishSelection();
            }
        }
    }

    const TextShapeWrap = {
        SHAPE_LABELS: SHAPE_LABELS,
        buildWrappedGroup: buildWrappedGroup,

        applyShape: async function(shapeType) {
            if (shapeType === 'mask') {
                return this.wrapAroundMask();
            }
            if (!VALID_SHAPES.includes(shapeType)) return;
            _exitMaskEditingIfActive();

            const existing3D = _getActive3DTextEl();
            if (!existing3D) {
                const created = await _ensure3DTextTarget(shapeType);
                if (created) {
                    created.wrap3DShape = shapeType;
                    created.wrap3DDepthSplit = false;
                    if (created.wrap3DShowCarrier === undefined) created.wrap3DShowCarrier = true;
                    this.syncUI(created);
                    if (typeof window.recordHistory === 'function') {
                        window.recordHistory('Yazı 3D şekle sarıldı: ' + (SHAPE_LABELS[shapeType] || shapeType));
                    }
                    if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                }
                return;
            }

            if (existing3D.wrap3DShape === 'mask') {
                existing3D.wrap3DShowCarrier = true;
                existing3D.wrap3DEllipseZ = 1.0;
            }
            existing3D.wrap3DShape = shapeType;
            existing3D.wrap3DDepthSplit = false;
            if (existing3D.wrap3DShowCarrier === undefined) existing3D.wrap3DShowCarrier = true;
            if (!existing3D.wrap3DRadius) existing3D.wrap3DRadius = parseFloat(document.getElementById('wrap3DRadiusSlider')?.value || '95') || 95;
            if (existing3D.wrap3DOffset === undefined) existing3D.wrap3DOffset = parseFloat(document.getElementById('wrap3DOffsetSlider')?.value || '4') || 4;
            if (!existing3D.wrap3DRepeat) existing3D.wrap3DRepeat = parseInt(document.getElementById('wrap3DRepeatSlider')?.value || '2', 10) || 2;
            if (!existing3D.wrap3DCarrierColor) existing3D.wrap3DCarrierColor = document.getElementById('wrap3DCarrierColorInput')?.value || '#1e293b';

            // Tam 3D derinlik aktif olsun ki harfler yüzeyde hacimli görünsün
            if ((parseFloat(existing3D.depth) || 0) < 2) {
                existing3D.depth = 10;
            }

            const eng = window.ThreeDEngine;
            if (eng && eng.state) {
                eng.state.wrap3DShape = existing3D.wrap3DShape;
                eng.state.wrap3DDepthSplit = false;
                eng.state.wrap3DShowCarrier = existing3D.wrap3DShowCarrier;
                eng.state.wrap3DRadius = existing3D.wrap3DRadius;
                eng.state.wrap3DEllipseZ = existing3D.wrap3DEllipseZ !== undefined ? existing3D.wrap3DEllipseZ : 1.0;
                eng.state.wrap3DOffset = existing3D.wrap3DOffset;
                eng.state.wrap3DRepeat = existing3D.wrap3DRepeat;
                eng.state.wrap3DCarrierColor = existing3D.wrap3DCarrierColor;
                eng.state.depth = existing3D.depth;
            }

            _scheduleRebuild(existing3D);
            this.syncUI(existing3D);
            if (typeof window.recordHistory === 'function') {
                window.recordHistory('Yazı 3D şekle sarıldı: ' + (SHAPE_LABELS[shapeType] || shapeType));
            }
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        },

        wrapAroundMask: async function() {
            const fm = window.ForegroundMask;
            if (!fm || typeof fm.isActive !== 'function' || !fm.isActive()) {
                if (typeof window.showToast === 'function') {
                    window.showToast('Lütfen önce Ön Plan Maskesi bölümünden bir alan veya nesne seçin.', 'warning');
                }
                return;
            }
            _exitMaskEditingIfActive();

            const bounds = (typeof fm.getMaskScreenBounds === 'function') ? fm.getMaskScreenBounds() : null;
            if (!bounds) {
                if (typeof window.showToast === 'function') {
                    window.showToast('Maske alanı tespit edilemedi; lütfen önce maskeyi oluşturun.', 'warning');
                }
                return;
            }

            const target = await _ensure3DTextTarget('mask');
            const eng = window.ThreeDEngine;
            if (!target || !eng) return;

            const cc = document.getElementById('canvas-container');
            const cw = (cc && (parseFloat(cc.style.width) || cc.offsetWidth)) || 1920;
            const ch = (cc && (parseFloat(cc.style.height) || cc.offsetHeight)) || 1080;
            const targetZ = target.posZ || 0;

            let worldCx = 0;
            let worldCy = 0;
            let estimatedR = 95;
            if (typeof eng.unprojectPoint === 'function') {
                const ptC = eng.unprojectPoint(bounds.normCx * cw, bounds.normCy * ch, targetZ, cw, ch);
                const ptL = eng.unprojectPoint((bounds.normCx - bounds.beltWidthNorm * 0.5) * cw, bounds.normCy * ch, targetZ, cw, ch);
                const ptR = eng.unprojectPoint((bounds.normCx + bounds.beltWidthNorm * 0.5) * cw, bounds.normCy * ch, targetZ, cw, ch);
                worldCx = ptC.x;
                worldCy = ptC.y;
                const worldBeltW = Math.abs(ptR.x - ptL.x);
                estimatedR = Math.max(42, Math.min(220, Math.round(worldBeltW * 0.58)));
            } else {
                worldCx = Math.round((bounds.normCx - 0.5) * cw);
                worldCy = Math.round(-(bounds.normCy - 0.5) * ch);
                estimatedR = Math.max(42, Math.min(220, Math.round(bounds.beltWidthNorm * cw * 0.58)));
            }

            target.wrap3DShape = 'mask';
            target.wrap3DDepthSplit = true;
            target.wrap3DShowCarrier = false;
            target.wrap3DRadius = estimatedR;
            target.wrap3DEllipseZ = target.wrap3DEllipseZ || 0.72;
            target.wrap3DOffset = 6;
            target.wrap3DRepeat = target.wrap3DRepeat || 2;
            target.wrap3DDepthShade = target.wrap3DDepthShade !== undefined ? target.wrap3DDepthShade : 75;
            target.posX = Math.round(worldCx);
            target.posY = Math.round(worldCy);
            if ((parseFloat(target.depth) || 0) < 2) target.depth = 10;

            // Gizmo ile dönerken çift eğim/zıplama yapmaması için eğimi yerel itemPitch üzerine uygula
            target.planePitch = 0;
            target.planeYaw = 0;
            target.planeRoll = 0;
            target.contentQuat = null;
            if (Math.abs(target.itemPitch || 0) < 2) {
                target.itemPitch = 12;
            }
            target._gizmoAngles = {
                x: target.itemPitch || 0,
                y: target.planeLocalRot || 0,
                z: target.itemRoll || 0
            };

            if (eng.state) {
                eng.state.wrap3DShape = 'mask';
                eng.state.wrap3DDepthSplit = true;
                eng.state.wrap3DShowCarrier = false;
                eng.state.wrap3DRadius = target.wrap3DRadius;
                eng.state.wrap3DEllipseZ = target.wrap3DEllipseZ;
                eng.state.wrap3DOffset = target.wrap3DOffset;
                eng.state.wrap3DRepeat = target.wrap3DRepeat;
                eng.state.wrap3DDepthShade = target.wrap3DDepthShade;
                eng.state.depth = target.depth;
                if (eng.getActiveElement && eng.getActiveElement() === target) {
                    eng.state.posX = target.posX;
                    eng.state.posY = target.posY;
                    eng.state.planePitch = 0;
                    eng.state.planeYaw = 0;
                    eng.state.planeRoll = 0;
                    eng.state.itemPitch = target.itemPitch;
                }
            }

            if (typeof eng.setElementPosition === 'function') {
                eng.setElementPosition(target, target.posX, target.posY, targetZ);
            }
            if (typeof eng.recreateContentMeshes === 'function') {
                eng.recreateContentMeshes(target);
            }
            if (typeof eng.updatePlaneTransform === 'function') {
                eng.updatePlaneTransform(target);
            }
            if (typeof eng.updateGizmoPositions === 'function') {
                eng.updateGizmoPositions();
            }
            if (typeof eng.requestRender === 'function') {
                eng.requestRender();
            }
            this.syncUI(target);

            if (typeof window.recordHistory === 'function') {
                window.recordHistory('Yazı maskelenen alana 3D olarak sarıldı');
            }
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        },

        toggleCarrier: function() {
            _exitMaskEditingIfActive();
            const el = _getActive3DTextEl();
            if (!el || !el.wrap3DShape || el.wrap3DShape === 'none') return;
            el.wrap3DShowCarrier = (el.wrap3DShowCarrier === false);
            const eng = window.ThreeDEngine;
            if (eng && eng.state) eng.state.wrap3DShowCarrier = el.wrap3DShowCarrier;
            _scheduleRebuild(el);
            this.syncUI(el);
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        },

        setParam: function(key, value) {
            _exitMaskEditingIfActive();
            const el = _getActive3DTextEl();
            const eng = window.ThreeDEngine;

            if (key === 'textSize') {
                const v = Math.max(14, Math.min(80, parseFloat(value) || 36));
                const lbl = document.getElementById('wrap3DTextSizeVal');
                if (lbl) lbl.textContent = Math.round(v) + 'px';
                if (el) {
                    el.textSize = v;
                    if (eng && eng.state) eng.state.textSize = v;
                    _scheduleRebuild(el);
                }
            } else if (key === 'depth') {
                const v = Math.max(2, Math.min(28, parseFloat(value) || 10));
                const lbl = document.getElementById('wrap3DDepthVal');
                if (lbl) lbl.textContent = Math.round(v) + 'px';
                if (el) {
                    el.depth = v;
                    if (eng && eng.state) eng.state.depth = v;
                    _scheduleRebuild(el);
                }
            } else if (key === 'radius') {
                const v = Math.max(40, Math.min(240, parseFloat(value) || 95));
                const lbl = document.getElementById('wrap3DRadiusVal');
                if (lbl) lbl.textContent = Math.round(v) + 'px';
                if (el) {
                    el.wrap3DRadius = v;
                    if (eng && eng.state) eng.state.wrap3DRadius = v;
                    _scheduleRebuild(el);
                }
            } else if (key === 'ellipseZ') {
                const pct = Math.max(35, Math.min(135, parseFloat(value) || 100));
                const lbl = document.getElementById('wrap3DEllipseZVal');
                if (lbl) lbl.textContent = Math.round(pct) + '%';
                if (el) {
                    el.wrap3DEllipseZ = pct / 100;
                    if (eng && eng.state) eng.state.wrap3DEllipseZ = el.wrap3DEllipseZ;
                    _scheduleRebuild(el);
                }
            } else if (key === 'offset') {
                const v = Math.max(0, Math.min(36, parseFloat(value) || 0));
                const lbl = document.getElementById('wrap3DOffsetVal');
                if (lbl) lbl.textContent = Math.round(v) + 'px';
                if (el) {
                    el.wrap3DOffset = v;
                    if (eng && eng.state) eng.state.wrap3DOffset = v;
                    _scheduleRebuild(el);
                }
            } else if (key === 'repeat') {
                const v = Math.max(1, Math.min(6, parseInt(value, 10) || 1));
                const lbl = document.getElementById('wrap3DRepeatVal');
                if (lbl) lbl.textContent = String(v);
                if (el) {
                    el.wrap3DRepeat = v;
                    if (eng && eng.state) eng.state.wrap3DRepeat = v;
                    _scheduleRebuild(el);
                }
            } else if (key === 'depthShade') {
                const pct = Math.max(0, Math.min(100, parseFloat(value) || 0));
                const lbl = document.getElementById('wrap3DDepthShadeVal');
                if (lbl) lbl.textContent = Math.round(pct) + '%';
                if (el) {
                    el.wrap3DDepthShade = pct;
                    if (eng && eng.state) eng.state.wrap3DDepthShade = pct;
                    this.applyLighting(el, eng && eng.state ? { x: eng.state.sunPosX, y: eng.state.sunPosY, z: eng.state.sunPosZ } : null, eng && eng.state ? eng.state.lightIntensity : 1.2);
                    if (eng && typeof eng.requestRender === 'function') eng.requestRender();
                }
            } else if (key === 'sunAngle') {
                const deg = Math.max(0, Math.min(360, parseFloat(value) || 0));
                const lbl = document.getElementById('wrap3DSunAngleVal');
                if (lbl) lbl.textContent = Math.round(deg) + '°';
                if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.markManualOverride === 'function') {
                    window.ThreeDSmartSun.markManualOverride();
                }
                if (eng && typeof eng.setLightAngle === 'function') {
                    eng.setLightAngle(deg);
                }
            } else if (key === 'lightIntensity') {
                const pct = Math.max(20, Math.min(250, parseFloat(value) || 120));
                const lbl = document.getElementById('wrap3DLightIntVal');
                if (lbl) lbl.textContent = Math.round(pct) + '%';
                if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.markManualOverride === 'function') {
                    window.ThreeDSmartSun.markManualOverride();
                }
                if (eng && typeof eng.setLightIntensity === 'function') {
                    eng.setLightIntensity(pct / 100);
                }
            } else if (key === 'shadowOpacity') {
                const pct = Math.max(0, Math.min(100, parseFloat(value) || 0));
                const effPct = pct <= 1 ? 0 : pct;
                const lbl = document.getElementById('wrap3DShadowVal');
                if (lbl) lbl.textContent = Math.round(effPct) + '%';
                if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.markShadowCustomized === 'function') {
                    window.ThreeDSmartSun.markShadowCustomized();
                }
                if (eng && typeof eng.setShadowOpacity === 'function') {
                    eng.setShadowOpacity(effPct);
                }
            } else if (key === 'carrierColor') {
                const col = String(value || '#1e293b');
                if (el) {
                    el.wrap3DCarrierColor = col;
                    if (eng && eng.state) eng.state.wrap3DCarrierColor = col;
                    if (el.textMesh) {
                        el.textMesh.traverse(node => {
                            if (node.isMesh && node.userData && node.userData.isShapeWrapCarrier && node.material) {
                                node.material.color.set(col);
                                node.material.needsUpdate = true;
                            }
                        });
                        if (eng && typeof eng.requestRender === 'function') eng.requestRender();
                    }
                }
            }
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        },

        applyLighting: function(el, sunPos, lightIntensity) {
            if (!window.THREE || !el || !el.textMesh || !el.contentGroup) return;
            const THREE = window.THREE;
            if (el.planeGroup) el.planeGroup.updateMatrixWorld(true);
            else el.contentGroup.updateMatrixWorld(true);

            const centerWorld = new THREE.Vector3();
            el.contentGroup.getWorldPosition(centerWorld);

            const sPos = sunPos || { x: 280, y: 600, z: 450 };
            const sunDir = new THREE.Vector3(
                (parseFloat(sPos.x) || 0) - centerWorld.x,
                (parseFloat(sPos.y) || 0) - centerWorld.y,
                (parseFloat(sPos.z) || 0) - centerWorld.z
            );
            if (sunDir.lengthSq() < 1e-4) sunDir.set(0.3, 0.7, 0.6);
            sunDir.normalize();

            const lInt = Math.max(0.2, Math.min(2.5, parseFloat(lightIntensity) || 1.2));
            const sunPower = lInt / 1.2;
            const shadeStrength = Math.max(0, Math.min(1, (el.wrap3DDepthShade !== undefined ? parseFloat(el.wrap3DDepthShade) : 75) / 100));
            const ratioZ = el.wrap3DEllipseZ !== undefined ? parseFloat(el.wrap3DEllipseZ) : (el.wrap3DShape === 'mask' ? 0.72 : 1.0);
            const scaleZ = Math.max(0.25, el.contentGroup.scale ? el.contentGroup.scale.z : 1.0);
            const maxZSpan = Math.max(36, (parseFloat(el.wrap3DRadius) || 95) * Math.max(0.35, ratioZ) * scaleZ);

            const charPos = new THREE.Vector3();
            const normalWorld = new THREE.Vector3();
            const tmpBaseFront = new THREE.Color();
            const tmpBaseSide = new THREE.Color();

            el.textMesh.traverse(ch => {
                if (!ch || !ch.isMesh || (ch.userData && ch.userData.isShapeWrapCarrier)) return;
                ch.getWorldPosition(charPos);

                const zNorm = Math.max(-1, Math.min(1, (charPos.z - centerWorld.z) / maxZSpan));
                const depthMult = zNorm >= 0
                    ? (1.0 + zNorm * 0.08 * shadeStrength)
                    : (1.0 + zNorm * 0.62 * shadeStrength);

                const ln = (ch.userData && ch.userData.wrapLocalNormal) ? ch.userData.wrapLocalNormal : { x: 0, y: 0, z: 1 };
                normalWorld.set(ln.x, ln.y, ln.z).transformDirection(ch.matrixWorld).normalize();
                const sunDot = Math.max(-1, Math.min(1, normalWorld.dot(sunDir)));
                const sunMult = sunDot >= 0
                    ? (1.0 + sunDot * 0.28 * sunPower)
                    : (1.0 + sunDot * 0.36 * Math.min(1.25, sunPower));

                const totalMult = Math.max(0.24, Math.min(1.38, depthMult * sunMult));
                const m0 = Array.isArray(ch.material) ? ch.material[0] : ch.material;
                const m1 = Array.isArray(ch.material) ? ch.material[1] : null;

                if (m0 && m0.color) {
                    const fHex = (ch.userData && ch.userData.baseFrontHex) || (el.useGradient ? '#ffffff' : (el.text3DColor || el.frontColor || '#ffffff'));
                    tmpBaseFront.set(fHex);
                    m0.color.copy(tmpBaseFront).multiplyScalar(totalMult);
                    if (m0.emissiveIntensity !== undefined && ch.userData && ch.userData.baseNeonInt > 0) {
                        m0.emissiveIntensity = ch.userData.baseNeonInt * Math.max(0.25, Math.min(1.25, depthMult * (0.7 + 0.3 * sunMult)));
                    }
                    m0.needsUpdate = true;
                }
                if (m1 && m1.color) {
                    const sHex = (ch.userData && ch.userData.baseSideHex) || (el.sideColor || '#334155');
                    tmpBaseSide.set(sHex);
                    m1.color.copy(tmpBaseSide).multiplyScalar(totalMult * 0.88);
                    m1.needsUpdate = true;
                }
            });
        },

        resetWrap: function() {
            _exitMaskEditingIfActive();
            const el = _getActive3DTextEl();
            if (!el) return;
            el.wrap3DShape = 'none';
            el.wrap3DDepthSplit = false;
            el.wrap3DShowCarrier = true;
            const eng = window.ThreeDEngine;
            if (eng && eng.state) {
                eng.state.wrap3DShape = 'none';
                eng.state.wrap3DDepthSplit = false;
                eng.state.wrap3DShowCarrier = true;
            }
            _scheduleRebuild(el);
            this.syncUI(el);
            if (typeof window.recordHistory === 'function') window.recordHistory('Yazı şekil sarması kaldırıldı');
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        },

        syncUI: function(el) {
            const target = el || _getActive3DTextEl();
            const shape = (target && target.wrap3DShape && VALID_SHAPES.includes(target.wrap3DShape)) ? target.wrap3DShape : 'none';
            const carrierShown = !target || target.wrap3DShowCarrier !== false;

            const container = document.getElementById('detailsTextShapeWrap');
            if (container) {
                container.querySelectorAll('[data-wrap-shape]').forEach(btn => {
                    btn.classList.toggle('active', btn.dataset.wrapShape === shape);
                });
            }

            const toggleBtn = document.getElementById('btnWrap3DToggleCarrier');
            if (toggleBtn) {
                const isWrapped = shape !== 'none';
                toggleBtn.disabled = !isWrapped;
                toggleBtn.classList.toggle('active', isWrapped && !carrierShown);
                toggleBtn.innerHTML = carrierShown
                    ? '<i class="fa-regular fa-eye-slash"></i> Şekli Gizle'
                    : '<i class="fa-regular fa-eye"></i> Şekli Göster';
                toggleBtn.title = carrierShown
                    ? 'Taşıyıcı 3D şekli gizler; sarılı yazı formda kalır'
                    : 'Taşıyıcı 3D şekli yeniden görünür yapar';
            }

            const resetBtn = document.getElementById('btnWrap3DReset');
            if (resetBtn) {
                resetBtn.disabled = (shape === 'none');
            }

            const controlsBox = document.getElementById('wrap3DControlsGroup');
            if (controlsBox) {
                controlsBox.style.display = (shape !== 'none') ? 'block' : 'none';
            }

            const rVal = target && target.wrap3DRadius ? target.wrap3DRadius : 95;
            const eVal = Math.round((target && target.wrap3DEllipseZ !== undefined ? target.wrap3DEllipseZ : (shape === 'mask' ? 0.72 : 1.0)) * 100);
            const oVal = target && target.wrap3DOffset !== undefined ? target.wrap3DOffset : 4;
            const repVal = target && target.wrap3DRepeat ? target.wrap3DRepeat : 2;
            const tsVal = target && target.textSize ? target.textSize : 36;
            const dVal = target && target.depth !== undefined ? target.depth : 10;
            const dsVal = target && target.wrap3DDepthShade !== undefined ? target.wrap3DDepthShade : 75;
            const colVal = target && target.wrap3DCarrierColor ? target.wrap3DCarrierColor : '#1e293b';

            const eng = window.ThreeDEngine;
            const sunDeg = (eng && eng.state && eng.state.lightAngle !== undefined) ? Math.round(eng.state.lightAngle) : 45;
            const lIntPct = (eng && eng.state && eng.state.lightIntensity !== undefined) ? Math.round(eng.state.lightIntensity * 100) : 120;
            const shOpRaw = (target && target.shadowOpacity !== undefined) ? target.shadowOpacity : ((eng && eng.state && eng.state.shadowOpacity !== undefined) ? eng.state.shadowOpacity : 0);
            const shPct = Math.round((parseFloat(shOpRaw) || 0) * 100);
            const sunShown = !!(eng && typeof eng.isSunGizmoVisible === 'function' && eng.isSunGizmoVisible());

            const setSlider = (id, lblId, val, suffix) => {
                const s = document.getElementById(id);
                const l = document.getElementById(lblId);
                if (s) s.value = val;
                if (l) l.textContent = Math.round(val) + suffix;
            };
            setSlider('wrap3DTextSizeSlider', 'wrap3DTextSizeVal', tsVal, 'px');
            setSlider('wrap3DDepthSlider', 'wrap3DDepthVal', dVal, 'px');
            setSlider('wrap3DRadiusSlider', 'wrap3DRadiusVal', rVal, 'px');
            setSlider('wrap3DEllipseZSlider', 'wrap3DEllipseZVal', eVal, '%');
            setSlider('wrap3DOffsetSlider', 'wrap3DOffsetVal', oVal, 'px');
            setSlider('wrap3DRepeatSlider', 'wrap3DRepeatVal', repVal, '');
            setSlider('wrap3DDepthShadeSlider', 'wrap3DDepthShadeVal', dsVal, '%');
            setSlider('wrap3DSunAngleSlider', 'wrap3DSunAngleVal', sunDeg, '°');
            setSlider('wrap3DLightIntSlider', 'wrap3DLightIntVal', lIntPct, '%');
            setSlider('wrap3DShadowSlider', 'wrap3DShadowVal', shPct, '%');

            const eGroup = document.getElementById('wrap3DEllipseZGroup');
            if (eGroup) {
                eGroup.style.display = (shape === 'mask' || shape === 'cylinder') ? 'block' : 'none';
            }

            const sunBtn = document.getElementById('btnWrap3DSunToggle');
            if (sunBtn) sunBtn.classList.toggle('active', sunShown);

            const colInput = document.getElementById('wrap3DCarrierColorInput');
            if (colInput) colInput.value = colVal;
        }
    };

    window.TextShapeWrap = TextShapeWrap;

    window.addEventListener('DOMContentLoaded', () => {
        const wrapDetails = document.getElementById('detailsTextShapeWrap');
        if (wrapDetails) {
            wrapDetails.addEventListener('toggle', () => {
                if (wrapDetails.open) {
                    _exitMaskEditingIfActive();
                    TextShapeWrap.syncUI();
                }
            });
        }
        const fgDetails = document.getElementById('detailsForegroundMask');
        if (fgDetails) {
            fgDetails.addEventListener('toggle', () => {
                if (!fgDetails.open) {
                    _exitMaskEditingIfActive();
                }
            });
        }
    });
})(window);
