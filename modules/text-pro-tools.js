/**
 * ================================================================
 * EMLAK STÜDYOM - 2D/3D YAZI ŞEKİLLENDİRME, PERSPEKTİF & 3D MATERYAL KİTİ
 * modules/text-pro-tools.js
 *
 * Özellikler:
 * - Yazıyı ortadan yay/kemer şeklinde kıvırma (Canvas 2D 3x yüksek çözünürlük)
 * - İleri ucu ayrı boyutlandırma (Trapez perspektif daraltma) & yatay eğim
 * - 3D hazır materyal presetleri (Altın Külçe, Ayna Krom, Mat Antrasit, Zümrüt, Lazer Neon)
 * - 2D -> 3D stil ve materyal otomatik köprüsü + Gizmo / 4 Köşe hızlı geçişi
 * - Tek tıkla hazır ajans tipografi blokları (SIL OFL 1.1)
 * ================================================================
 */
(function(window) {
    'use strict';

    const MATERIAL_PRESETS_3D = {
        gold3d: {
            label: 'Altın Külçe',
            frontColor: '#eab308',
            sideColor: '#78350f',
            text3DColor: '#eab308',
            useGradient: true,
            metalness: 0.52,
            roughness: 0.24,
            emissiveColor: '#713f12',
            emissiveIntensity: 0.10,
            depth: 18,
            neonFrontIntensity: 0,
            neonEdgeGlow: false,
            neonEdgeIntensity: 0
        },
        chrome3d: {
            label: 'Ayna Krom',
            frontColor: '#94a3b8',
            sideColor: '#334155',
            text3DColor: '#94a3b8',
            useGradient: true,
            metalness: 0.58,
            roughness: 0.20,
            emissiveColor: '#1e293b',
            emissiveIntensity: 0.08,
            depth: 18,
            neonFrontIntensity: 0,
            neonEdgeGlow: false,
            neonEdgeIntensity: 0
        },
        obsidian3d: {
            label: 'Mat Antrasit',
            frontColor: '#1e293b',
            sideColor: '#d4af37',
            text3DColor: '#1e293b',
            useGradient: false,
            metalness: 0.25,
            roughness: 0.72,
            emissiveColor: '#000000',
            emissiveIntensity: 0,
            depth: 20,
            neonFrontIntensity: 0,
            neonEdgeGlow: false,
            neonEdgeIntensity: 0
        },
        emerald3d: {
            label: 'Zümrüt Varak',
            frontColor: '#10b981',
            sideColor: '#064e3b',
            text3DColor: '#10b981',
            useGradient: true,
            metalness: 0.40,
            roughness: 0.26,
            emissiveColor: '#064e3b',
            emissiveIntensity: 0.10,
            depth: 18,
            neonFrontIntensity: 0,
            neonEdgeGlow: false,
            neonEdgeIntensity: 0
        },
        laser3d: {
            label: 'Lazer Neon',
            frontColor: '#38bdf8',
            sideColor: '#0f172a',
            text3DColor: '#ffffff',
            useGradient: false,
            metalness: 0.35,
            roughness: 0.25,
            emissiveColor: '#000000',
            emissiveIntensity: 0,
            depth: 16,
            neonColor: '#00f0ff',
            neonFrontIntensity: 65,
            neonEdgeGlow: true,
            neonEdgeIntensity: 75,
            neonPreset: 'fully-lit'
        },
        rosegold3d: {
            label: 'Gül Altın',
            frontColor: '#fda4af',
            sideColor: '#881337',
            text3DColor: '#fda4af',
            useGradient: true,
            metalness: 0.48,
            roughness: 0.22,
            emissiveColor: '#881337',
            emissiveIntensity: 0.10,
            depth: 18,
            neonFrontIntensity: 0,
            neonEdgeGlow: false,
            neonEdgeIntensity: 0
        },
        sapphire3d: {
            label: '3D Safir',
            frontColor: '#0284c7',
            sideColor: '#1e1b4b',
            text3DColor: '#0284c7',
            useGradient: true,
            metalness: 0.45,
            roughness: 0.20,
            emissiveColor: '#1e3a8a',
            emissiveIntensity: 0.10,
            depth: 18,
            neonFrontIntensity: 0,
            neonEdgeGlow: false,
            neonEdgeIntensity: 0
        },
        ruby3d: {
            label: '3D Yakut',
            frontColor: '#dc2626',
            sideColor: '#450a0a',
            text3DColor: '#dc2626',
            useGradient: true,
            metalness: 0.42,
            roughness: 0.22,
            emissiveColor: '#7f1d1d',
            emissiveIntensity: 0.10,
            depth: 18,
            neonFrontIntensity: 0,
            neonEdgeGlow: false,
            neonEdgeIntensity: 0
        },
        ceramic3d: {
            label: '3D Porselen',
            frontColor: '#f1f5f9',
            sideColor: '#475569',
            text3DColor: '#f1f5f9',
            useGradient: true,
            metalness: 0.08,
            roughness: 0.35,
            emissiveColor: '#000000',
            emissiveIntensity: 0,
            depth: 18,
            neonFrontIntensity: 0,
            neonEdgeGlow: false,
            neonEdgeIntensity: 0
        }
    };

    const BRIDGE_2D_TO_3D = {
        'gold': {
            frontColor: '#f59e0b',
            sideColor: '#92400e',
            text3DColor: '#f59e0b',
            useGradient: true,
            metalness: 0.28,
            roughness: 0.30,
            emissiveColor: '#78350f',
            emissiveIntensity: 0.10,
            depth: 18,
            neonFrontIntensity: 0,
            neonEdgeGlow: false,
            neonEdgeIntensity: 0
        },
        'gold-foil': MATERIAL_PRESETS_3D.gold3d,
        'hollow-gold': {
            frontColor: '#f59e0b',
            sideColor: '#92400e',
            text3DColor: '#f59e0b',
            useGradient: true,
            metalness: 0.34,
            roughness: 0.26,
            emissiveColor: '#78350f',
            emissiveIntensity: 0.10,
            depth: 18
        },
        'split-tone': {
            frontColor: '#eab308',
            sideColor: '#78350f',
            text3DColor: '#eab308',
            useGradient: true,
            metalness: 0.32,
            roughness: 0.28,
            emissiveColor: '#78350f',
            emissiveIntensity: 0.08,
            depth: 18
        },
        'chrome': MATERIAL_PRESETS_3D.chrome3d,
        'chrome-mirror': MATERIAL_PRESETS_3D.chrome3d,
        'emerald': MATERIAL_PRESETS_3D.emerald3d,
        'aqua': { frontColor: '#0ea5e9', sideColor: '#1e3a8a', text3DColor: '#0ea5e9', useGradient: true, metalness: 0.38, roughness: 0.24, depth: 18 },
        'sunset': { frontColor: '#f97316', sideColor: '#9f1239', text3DColor: '#f97316', useGradient: true, metalness: 0.30, roughness: 0.28, depth: 18 },
        'gold-dark': { frontColor: '#d97706', sideColor: '#451a03', text3DColor: '#d97706', useGradient: true, metalness: 0.45, roughness: 0.24, emissiveColor: '#78350f', emissiveIntensity: 0.10, depth: 18 },
        'rose-gold': MATERIAL_PRESETS_3D.rosegold3d,
        'sapphire': MATERIAL_PRESETS_3D.sapphire3d,
        'crimson-fire': MATERIAL_PRESETS_3D.ruby3d,
        'marble': MATERIAL_PRESETS_3D.ceramic3d,
        'double-badge': { frontColor: '#ffffff', sideColor: '#065f46', text3DColor: '#ffffff', useGradient: false, metalness: 0.15, roughness: 0.35, depth: 18 },
        'cyberpunk': {
            frontColor: '#ff2a85', sideColor: '#0f172a', text3DColor: '#ff2a85', metalness: 0.35, roughness: 0.25,
            neonColor: '#00f0ff', neonFrontIntensity: 55, neonEdgeGlow: true, neonEdgeIntensity: 70
        },
        'skew-ribbon': { frontColor: '#dc2626', sideColor: '#7f1d1d', text3DColor: '#dc2626', metalness: 0.2, roughness: 0.45, depth: 16 }
    };

    const TYPO_PAIRS = {
        manset: {
            eyebrow: 'ÖZEL PORTFÖY • BODRUM',
            title: 'YALIKAVAK TAŞ VİLLA',
            meta: '42.500.000 TL • Müstakil Havuzlu',
            titleFont: "'Cormorant Garamond', serif",
            bodyFont: "'Plus Jakarta Sans', sans-serif",
            titleWeight: '700'
        },
        arsa: {
            eyebrow: 'İMARLI KÖŞE PARSEL',
            title: 'YATIRIMLIK ANA YOL CEPHE',
            meta: '1.850 m² • Müstakil Tapu',
            titleFont: "'Syne', sans-serif",
            bodyFont: "'DM Sans', sans-serif",
            titleWeight: '800'
        },
        villa: {
            eyebrow: 'SEÇKİN YAŞAM ALANI',
            title: 'MODERN PENTHOUSE',
            meta: '320 m² • Panoramik Deniz Manzaralı',
            titleFont: "'Cinzel', serif",
            bodyFont: "'Manrope', sans-serif",
            titleWeight: '700'
        }
    };

    function _getActive2DTextEl() {
        const freeActive = (window.TextFreeCorner && typeof window.TextFreeCorner.getActiveElement === 'function')
            ? window.TextFreeCorner.getActiveElement()
            : null;
        const sel = (typeof window.selectedEl !== 'undefined' && window.selectedEl)
            ? window.selectedEl
            : (typeof selectedEl !== 'undefined' ? selectedEl : null);
        const target = freeActive || sel || document.querySelector('#canvas-container .canvas-el.el-selected');
        if (!target || target.id === 'photo-layer') return null;
        if (target.classList.contains('tb-image-frame') || target.classList.contains('callout-wrap')) return null;
        if (target.style && (target.style.visibility === 'hidden' || target.style.display === 'none')) return null;
        if (target.classList.contains('custom-text-el') || target.classList.contains('custom-text-box') || target.classList.contains('neon-text-el') || target.classList.contains('editable-text') || target.id === 'elBadge' || target.id === 'elPrice') {
            return target;
        }
        return null;
    }

    function _extractRawText(el) {
        if (!el) return '';
        if (el.dataset && el.dataset.rawText && el.dataset.textWarpActive === 'true') {
            return el.dataset.rawText;
        }
        const clone = el.cloneNode(true);
        clone.querySelectorAll('.text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, .text-lock-handle, .warped-text-img').forEach(n => n.remove());
        const txt = (clone.innerText || clone.textContent || el.dataset?.rawText || '').trim();
        return txt;
    }

    function _resolveBridgeMeta(el, meta) {
        const safeMeta = Object.assign({}, meta || {});
        const target = el || _getActive2DTextEl();
        if (target && target.dataset) {
            if (target.dataset.textWarpActive === 'true' && target.dataset.rawText && !safeMeta.text) {
                safeMeta.text = target.dataset.rawText;
            }
            const cMode = target.dataset.customFillMode;
            if (cMode && cMode !== 'solid') {
                const c1 = target.dataset.customFillC1 || target.dataset.preWarpColor || '#fde047';
                const c2 = target.dataset.customFillC2 || '#d97706';
                if (!safeMeta.customFill) {
                    safeMeta.customFill = {
                        mode: cMode,
                        c1,
                        c2,
                        angle: parseFloat(target.dataset.customFillAngle) || 135,
                        textureKey: target.dataset.customTextureKey || 'marble',
                        textureImage: target.dataset.customTextureImage || ''
                    };
                }
                if (!safeMeta.frontColor) safeMeta.frontColor = c1;
                if (!safeMeta.text3DColor) safeMeta.text3DColor = c1;
            }
            const tStyle = target.dataset.typographyStyle;
            if (tStyle && BRIDGE_2D_TO_3D[tStyle]) {
                Object.assign(safeMeta, BRIDGE_2D_TO_3D[tStyle], safeMeta);
            }
        }
        return safeMeta;
    }

    function _ensureThreeDBridgeHook() {
        const eng = window.ThreeDEngine;
        if (!eng || typeof eng.convert2DBadgeTo3D !== 'function' || eng._textProBridgeHooked) return !!eng;
        eng._textProBridgeHooked = true;
        const origConvert = eng.convert2DBadgeTo3D.bind(eng);

        eng.convert2DBadgeTo3D = async function(el, meta) {
            const safeMeta = _resolveBridgeMeta(el, meta);
            const res = await origConvert(el, safeMeta);
            const active = eng.getActiveElement ? eng.getActiveElement() : null;
            if (active && safeMeta) {
                let needsMatUpdate = false;
                ['frontColor', 'sideColor', 'text3DColor', 'useGradient', 'metalness', 'roughness', 'emissiveColor', 'emissiveIntensity', 'neonFrontIntensity', 'neonEdgeGlow', 'neonEdgeIntensity', 'neonColor', 'neonPreset'].forEach(k => {
                    if (safeMeta[k] !== undefined) {
                        active[k] = safeMeta[k];
                        if (eng.state) eng.state[k] = safeMeta[k];
                        needsMatUpdate = true;
                    }
                });
                if (needsMatUpdate) {
                    active._userHasChangedColor = true;
                    if (typeof eng.recreateContentMeshes === 'function') eng.recreateContentMeshes(active);
                    if (typeof eng.syncControlsUI === 'function') eng.syncControlsUI();
                    if (typeof eng.requestRender === 'function') eng.requestRender();
                }
            }
            return res;
        };
        return true;
    }

    async function _ensure3DReady() {
        if (window.ThreeDEngine) {
            _ensureThreeDBridgeHook();
            return window.ThreeDEngine;
        }
        if (typeof window.load3DEngineImmediately === 'function') {
            await window.load3DEngineImmediately();
        }
        _ensureThreeDBridgeHook();
        return window.ThreeDEngine || null;
    }

    function _parseCssGradientBox(bgCss, ctx, x, y, w, h) {
        if (!bgCss || typeof bgCss !== 'string' || !bgCss.includes('gradient(')) return null;
        const angleMatch = bgCss.match(/(-?\d+(?:\.\d+)?)deg/i);
        const angleDeg = angleMatch ? parseFloat(angleMatch[1]) : 135;
        const colorMatches = bgCss.match(/(?:#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))/g);
        if (!colorMatches || colorMatches.length === 0) return null;
        if (colorMatches.length === 1) return colorMatches[0];
        const rad = (angleDeg - 90) * Math.PI / 180;
        const rG = Math.hypot(w, h) / 2;
        const cx = x + w / 2;
        const cy = y + h / 2;
        const g = ctx.createLinearGradient(
            cx - Math.cos(rad) * rG, cy - Math.sin(rad) * rG,
            cx + Math.cos(rad) * rG, cy + Math.sin(rad) * rG
        );
        colorMatches.forEach((col, i) => {
            g.addColorStop(i / Math.max(1, colorMatches.length - 1), col);
        });
        return g;
    }

    function _hasVisibleAlphaColor(col) {
        if (!col || col === 'transparent' || col === 'none') return false;
        const rgbaMatch = col.match(/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)/i);
        if (rgbaMatch) return parseFloat(rgbaMatch[1]) > 0.01;
        return true;
    }

    function _applyWarpedImageToElement(el, dataUrl, outW, outH, mode) {
        const handles = Array.from(el.querySelectorAll('.text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, .text-lock-handle'));
        if (el.dataset.textWarpActive !== 'true') {
            const compBefore = window.getComputedStyle(el);
            if (!el.dataset.preWarpColor) {
                const c = (el.style.color && el.style.color !== 'transparent') ? el.style.color : (compBefore.color && compBefore.color !== 'rgba(0, 0, 0, 0)' ? compBefore.color : '');
                if (c) el.dataset.preWarpColor = c;
            }
            if (!el.dataset.preWarpTextShadow) {
                const ts = (el.style.textShadow && el.style.textShadow !== 'none') ? el.style.textShadow : (compBefore.textShadow && compBefore.textShadow !== 'none' ? compBefore.textShadow : '');
                if (ts) el.dataset.preWarpTextShadow = ts;
            }
            if (!el.dataset.preWarpStroke) {
                const ws = el.style.webkitTextStroke || compBefore.webkitTextStroke || '';
                if (ws && !ws.startsWith('0px')) el.dataset.preWarpStroke = ws;
            }
            if (!el.dataset.preWarpFilter) {
                const flt = (el.style.filter && el.style.filter !== 'none') ? el.style.filter : (compBefore.filter && compBefore.filter !== 'none' ? compBefore.filter : '');
                if (flt) el.dataset.preWarpFilter = flt;
            }
            const isClipTextBefore = (el.dataset.typoFill === 'true') || !!el.dataset.customFillMode || (compBefore.webkitBackgroundClip === 'text') || (compBefore.backgroundClip === 'text');
            if (!isClipTextBefore) {
                const bgVal = el.style.background || el.style.backgroundImage || compBefore.backgroundImage || '';
                if (bgVal && bgVal !== 'none' && bgVal !== 'transparent') el.dataset.preWarpBackground = bgVal;
                if (compBefore.backgroundColor && _hasVisibleAlphaColor(compBefore.backgroundColor)) {
                    el.dataset.preWarpBackgroundColor = compBefore.backgroundColor;
                }
                if (el.style.border) el.dataset.preWarpBorder = el.style.border;
                const bw = parseFloat(compBefore.borderTopWidth) || 0;
                if (bw > 0) {
                    el.dataset.preWarpBorderWidth = String(bw);
                    el.dataset.preWarpBorderColor = compBefore.borderTopColor || '#ffffff';
                }
                if (el.style.borderRadius || compBefore.borderRadius) {
                    el.dataset.preWarpBorderRadius = el.style.borderRadius || compBefore.borderRadius || '0px';
                }
                if (el.style.boxShadow && el.style.boxShadow !== 'none') {
                    el.dataset.preWarpBoxShadow = el.style.boxShadow;
                }
            }
            if (el.style.letterSpacing || (compBefore.letterSpacing && compBefore.letterSpacing !== 'normal')) {
                el.dataset.preWarpLetterSpacing = el.style.letterSpacing || compBefore.letterSpacing;
            }
            el.dataset.preWarpWidth = el.style.width || '';
            el.dataset.preWarpHeight = el.style.height || '';
            el.dataset.preWarpPadding = el.style.padding || '';
        }
        el.dataset.textWarpActive = 'true';
        el.dataset.textWarpMode = mode || 'warp';
        const preserveBox = (mode !== 'freequad') && (el.dataset.storedBgModified === 'true' || parseFloat(el.dataset.storedBorderWidth || '0') > 0 || parseFloat(el.dataset.scrimOpacity || '0') > 0);
        el.style.color = 'transparent';
        el.style.webkitTextFillColor = 'initial';
        el.style.webkitBackgroundClip = 'border-box';
        el.style.backgroundClip = 'border-box';
        if (!preserveBox) {
            el.style.backgroundImage = 'none';
            el.style.background = 'transparent';
            el.style.border = 'none';
            el.style.boxShadow = 'none';
            el.style.padding = '0px';
        }
        el.style.textShadow = 'none';
        el.style.webkitTextStroke = '0px transparent';
        el.style.filter = 'none';
        if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image') || !isFinite(outW) || outW <= 0 || !isFinite(outH) || outH <= 0) {
            return;
        }
        el.style.minWidth = '0px';
        el.style.minHeight = '0px';
        el.style.width = Math.max(40, Math.round(outW)) + 'px';
        el.style.height = (mode === 'freequad' && outH > 0) ? (Math.max(10, Math.round(outH)) + 'px') : 'auto';
        el.style.visibility = 'visible';
        el.style.opacity = el.style.opacity || '1';

        let img = el.querySelector('.warped-text-img');
        if (!img) {
            el.textContent = '';
            img = document.createElement('img');
            img.className = 'warped-text-img';
            img.style.display = 'block';
            img.style.visibility = 'visible';
            img.style.pointerEvents = 'none';
            img.style.userSelect = 'none';
            el.appendChild(img);
            handles.forEach(h => el.appendChild(h));
        }
        img.src = dataUrl;
        img.width = Math.max(40, Math.round(outW));
        if (outH > 0) img.height = Math.max(10, Math.round(outH));
        img.style.width = '100%';
        img.style.height = (mode === 'freequad' && outH > 0) ? '100%' : 'auto';
        img.style.maxWidth = 'none';
        if (typeof window.addTextHandles === 'function') window.addTextHandles(el);
    }

    function _restorePlainTextElement(el) {
        if (!el || el.dataset.textWarpActive !== 'true') return;
        const raw = el.dataset.rawText || el.innerText || 'SERBEST YAZI';
        delete el.dataset.textWarpActive;
        delete el.dataset.textWarpMode;
        delete el.dataset.warpPathPoints;
        el.querySelectorAll('.warped-text-img').forEach(n => n.remove());
        const handles = Array.from(el.querySelectorAll('.text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, .text-lock-handle'));
        el.textContent = raw;
        handles.forEach(h => el.appendChild(h));
        el.style.background = el.dataset.preWarpBackground || el.dataset.preWarpBackgroundColor || '';
        el.style.border = el.dataset.preWarpBorder || '';
        el.style.borderRadius = el.dataset.preWarpBorderRadius || '';
        el.style.boxShadow = el.dataset.preWarpBoxShadow || '';
        if (el.dataset.preWarpLetterSpacing !== undefined) {
            el.style.letterSpacing = el.dataset.preWarpLetterSpacing;
            delete el.dataset.preWarpLetterSpacing;
        }
        delete el.dataset.preWarpBackground;
        delete el.dataset.preWarpBackgroundColor;
        delete el.dataset.preWarpBorder;
        delete el.dataset.preWarpBorderWidth;
        delete el.dataset.preWarpBorderColor;
        delete el.dataset.preWarpBorderRadius;
        delete el.dataset.preWarpBoxShadow;
        if (el.dataset.preWarpWidth !== undefined) {
            el.style.width = el.dataset.preWarpWidth;
            delete el.dataset.preWarpWidth;
        }
        if (el.dataset.preWarpHeight !== undefined) {
            el.style.height = el.dataset.preWarpHeight;
            delete el.dataset.preWarpHeight;
        }
        if (el.dataset.preWarpPadding !== undefined) {
            el.style.padding = el.dataset.preWarpPadding;
            delete el.dataset.preWarpPadding;
        }
        if (el.dataset.preWarpColor) {
            el.style.color = el.dataset.preWarpColor;
            delete el.dataset.preWarpColor;
        }
        if (el.dataset.preWarpTextShadow) {
            el.style.textShadow = el.dataset.preWarpTextShadow;
            delete el.dataset.preWarpTextShadow;
        }
        if (el.dataset.preWarpStroke) {
            el.style.webkitTextStroke = el.dataset.preWarpStroke;
            delete el.dataset.preWarpStroke;
        }
        if (el.dataset.preWarpFilter) {
            el.style.filter = el.dataset.preWarpFilter;
            delete el.dataset.preWarpFilter;
        }
        if (el.dataset.preWarpTransformSaved === 'true') {
            el.style.transform = el.dataset.preWarpTransform || '';
            if (el.dataset.preWarpRotation !== undefined) el.dataset.rotation = el.dataset.preWarpRotation;
            if (el.dataset.preWarpScale !== undefined) el.dataset.scale = el.dataset.preWarpScale;
            if (el.dataset.preWarpScaleX !== undefined) {
                el.dataset.scaleX = el.dataset.preWarpScaleX;
                delete el.dataset.preWarpScaleX;
            } else {
                delete el.dataset.scaleX;
            }
            if (el.dataset.preWarpScaleY !== undefined) {
                el.dataset.scaleY = el.dataset.preWarpScaleY;
                delete el.dataset.preWarpScaleY;
            } else {
                delete el.dataset.scaleY;
            }
            delete el.dataset.preWarpTransformSaved;
            delete el.dataset.preWarpTransform;
            delete el.dataset.preWarpRotation;
            delete el.dataset.preWarpScale;
            if (typeof window.syncElementTransform === 'function') window.syncElementTransform(el);
        }
        if (el.dataset.typographyStyle && typeof window.applyTypographyStyle === 'function') {
            window.applyTypographyStyle(el.dataset.typographyStyle, el);
        }
        if (typeof window.addTextHandles === 'function') window.addTextHandles(el);
    }

    function _sampleDrawPathPoints(pathObj) {
        if (!pathObj) return [];
        const rawPts = (pathObj.points && pathObj.points.length >= 2)
            ? pathObj.points
            : (pathObj.x1 !== undefined && pathObj.x2 !== undefined
                ? [{ x: pathObj.x1, y: pathObj.y1 }, { x: pathObj.x2, y: pathObj.y2 }]
                : []);
        if (rawPts.length < 2) return [];

        const sampled = [];
        for (let i = 0; i < rawPts.length - 1; i++) {
            const p0 = rawPts[i];
            const p1 = rawPts[i + 1];
            const hasBezier = !!(p0.cpOut || p1.cpIn);
            if (hasBezier) {
                const c1 = p0.cpOut || p0;
                const c2 = p1.cpIn || p1;
                const steps = 16;
                for (let s = 0; s < steps; s++) {
                    const t = s / steps;
                    const mt = 1 - t;
                    sampled.push({
                        x: mt * mt * mt * p0.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t * t * t * p1.x,
                        y: mt * mt * mt * p0.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t * t * t * p1.y
                    });
                }
            } else {
                sampled.push({ x: p0.x, y: p0.y });
            }
        }
        const last = rawPts[rawPts.length - 1];
        sampled.push({ x: last.x, y: last.y });
        if (sampled.length >= 2 && sampled[sampled.length - 1].x < sampled[0].x - 20) {
            sampled.reverse();
        }
        return sampled;
    }

    function _renderPathTextImage(el, relPoints) {
        if (!el || !Array.isArray(relPoints) || relPoints.length < 2) return;
        const rawText = (el.dataset.rawText || 'ANAYOLA CEPHELİ PARSEL').trim() || 'ANAYOLA CEPHELİ PARSEL';
        const comp = window.getComputedStyle(el);
        const fontSize = Math.max(24, Math.min(96, parseFloat(el.style.fontSize || comp.fontSize) || 44));
        const fontWeight = comp.fontWeight || '800';
        const fontFamily = el.style.fontFamily || comp.fontFamily || "'Plus Jakarta Sans', sans-serif";
        const baseColor = el.dataset.preWarpColor || (comp.color && comp.color !== 'rgba(0, 0, 0, 0)' ? comp.color : '#ffffff');

        let maxX = 10, maxY = 10;
        relPoints.forEach(p => {
            if (p.x > maxX) maxX = p.x;
            if (p.y > maxY) maxY = p.y;
        });
        const pad = Math.round(fontSize * 1.15);
        const outW = Math.ceil(maxX + pad * 2);
        const outH = Math.ceil(maxY + pad * 2);
        const hiDpi = 2.5;

        const cvs = document.createElement('canvas');
        cvs.width = Math.round(outW * hiDpi);
        cvs.height = Math.round(outH * hiDpi);
        const ctx = cvs.getContext('2d');
        ctx.scale(hiDpi, hiDpi);
        ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const cumDist = [0];
        for (let i = 1; i < relPoints.length; i++) {
            const dx = relPoints[i].x - relPoints[i - 1].x;
            const dy = relPoints[i].y - relPoints[i - 1].y;
            cumDist.push(cumDist[i - 1] + Math.hypot(dx, dy));
        }
        const totalLen = cumDist[cumDist.length - 1] || 1;
        const chars = Array.from(rawText);
        const charWidths = chars.map(ch => Math.max(fontSize * 0.28, ctx.measureText(ch).width + 2));
        const textTotalW = charWidths.reduce((a, b) => a + b, 0);
        const startDist = Math.max(0, (totalLen - textTotalW) * 0.5);

        const pointAtDist = (dist) => {
            const d = Math.max(0, Math.min(totalLen, dist));
            let segIdx = 0;
            for (let i = 1; i < cumDist.length; i++) {
                if (cumDist[i] >= d) { segIdx = i - 1; break; }
                segIdx = cumDist.length - 2;
            }
            const segLen = Math.max(0.001, cumDist[segIdx + 1] - cumDist[segIdx]);
            const ratio = (d - cumDist[segIdx]) / segLen;
            const a = relPoints[segIdx];
            const b = relPoints[segIdx + 1];
            return {
                x: pad + a.x + (b.x - a.x) * ratio,
                y: pad + a.y + (b.y - a.y) * ratio,
                angle: Math.atan2(b.y - a.y, b.x - a.x)
            };
        };

        ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
        ctx.shadowBlur = 8 * hiDpi;
        ctx.shadowOffsetY = 2 * hiDpi;
        ctx.fillStyle = baseColor;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.lineWidth = Math.max(1.5, fontSize * 0.055);

        let cursor = startDist;
        chars.forEach((ch, idx) => {
            const cw = charWidths[idx];
            const mid = cursor + cw * 0.5;
            cursor += cw;
            if (mid > totalLen) return;
            const pt = pointAtDist(mid);
            ctx.save();
            ctx.translate(pt.x, pt.y - fontSize * 0.38);
            ctx.rotate(pt.angle);
            ctx.strokeText(ch, 0, 0);
            ctx.fillText(ch, 0, 0);
            ctx.restore();
        });

        _applyWarpedImageToElement(el, cvs.toDataURL('image/png'), outW, outH, 'path');
    }

    function _renderCircleSealImage(el) {
        if (!el) return;
        const rawText = (el.dataset.rawText || 'ONAYLI PORTFÖY • İMARLI MÜSTAKİL PARSEL • ').trim();
        const ringText = rawText.endsWith('•') || rawText.endsWith(' ') ? rawText : (rawText + ' • ');
        const comp = window.getComputedStyle(el);
        const fontSize = Math.max(18, Math.min(48, parseFloat(el.style.fontSize || comp.fontSize) || 26));
        const fontWeight = comp.fontWeight || '800';
        const fontFamily = el.style.fontFamily || comp.fontFamily || "'Cinzel', serif";
        const baseColor = el.dataset.preWarpColor || (comp.color && comp.color !== 'rgba(0, 0, 0, 0)' ? comp.color : '#f5c451');

        const radius = Math.max(95, Math.round(fontSize * 4.4));
        const size = (radius + fontSize * 2) * 2;
        const cx = size / 2, cy = size / 2;
        const hiDpi = 2.5;

        const cvs = document.createElement('canvas');
        cvs.width = Math.round(size * hiDpi);
        cvs.height = Math.round(size * hiDpi);
        const ctx = cvs.getContext('2d');
        ctx.scale(hiDpi, hiDpi);

        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 10 * hiDpi;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.beginPath();
        ctx.arc(cx, cy, radius + fontSize * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = baseColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, radius + fontSize * 1.0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius - fontSize * 0.75, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = baseColor;

        const chars = Array.from(ringText);
        const stepAngle = (Math.PI * 2) / Math.max(12, chars.length);
        chars.forEach((ch, idx) => {
            const ang = -Math.PI / 2 + idx * stepAngle;
            ctx.save();
            ctx.translate(cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius);
            ctx.rotate(ang + Math.PI / 2);
            ctx.fillText(ch, 0, 0);
            ctx.restore();
        });

        // Merkez yıldız arması
        ctx.fillStyle = baseColor;
        ctx.font = `700 ${Math.round(fontSize * 1.35)}px serif`;
        ctx.fillText('★', cx, cy);

        _applyWarpedImageToElement(el, cvs.toDataURL('image/png'), size, size, 'circle');
    }

    function _resolveActiveCanvasPhotoUrl() {
        if (window.uploadedImgUrl && typeof window.uploadedImgUrl === 'string') return window.uploadedImgUrl;
        const pLayer = document.getElementById('photo-layer');
        if (pLayer && pLayer.style && pLayer.style.backgroundImage && pLayer.style.backgroundImage !== 'none') {
            const raw = pLayer.style.backgroundImage.replace(/^url\(['"]?/, '').replace(/['"]?\)$/, '');
            if (raw) return raw;
        }
        return 'assets/bodrum_luxury_villa.jpg';
    }

    function _renderPhotoInTextImage(el) {
        if (!el) return;
        const rawText = (el.dataset.rawText || 'LÜKS YAŞAM').trim() || 'LÜKS YAŞAM';
        const comp = window.getComputedStyle(el);
        const fontSize = Math.max(64, Math.min(180, parseFloat(el.style.fontSize || comp.fontSize) || 110));
        const fontWeight = '900';
        const fontFamily = el.style.fontFamily || comp.fontFamily || "'Archivo Black', sans-serif";
        const photoUrl = _resolveActiveCanvasPhotoUrl();

        const imgObj = new Image();
        if (!photoUrl.startsWith('data:') && !photoUrl.startsWith('blob:')) {
            imgObj.crossOrigin = 'anonymous';
        }
        imgObj.onload = () => {
            const hiDpi = 2.5;
            const probe = document.createElement('canvas').getContext('2d');
            const fontCss = `${fontWeight} ${fontSize}px ${fontFamily}`;
            probe.font = fontCss;
            const lines = rawText.split(/\r?\n/);
            const lineH = fontSize * 1.18;
            let maxW = 0;
            lines.forEach(l => { maxW = Math.max(maxW, probe.measureText(l).width); });

            const pad = Math.round(fontSize * 0.35);
            const outW = Math.max(80, Math.ceil(maxW + pad * 2));
            const outH = Math.max(60, Math.ceil(lines.length * lineH + pad * 2));

            const cvs = document.createElement('canvas');
            cvs.width = Math.round(outW * hiDpi);
            cvs.height = Math.round(outH * hiDpi);
            const ctx = cvs.getContext('2d');
            ctx.scale(hiDpi, hiDpi);
            ctx.font = fontCss;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            ctx.fillStyle = '#000000';
            lines.forEach((l, i) => ctx.fillText(l, outW / 2, pad + (i + 0.5) * lineH));

            ctx.save();
            ctx.globalCompositeOperation = 'source-in';
            const ir = (imgObj.naturalWidth || 1) / (imgObj.naturalHeight || 1);
            const cr = outW / outH;
            const photoZoom = Math.max(50, Math.min(250, parseFloat(el.dataset.photoMaskZoom || '100') || 100)) / 100;
            const photoOffX = (parseFloat(el.dataset.photoMaskX || '0') || 0) / 100;
            const photoOffY = (parseFloat(el.dataset.photoMaskY || '0') || 0) / 100;
            let dw = outW, dh = outH;
            if (ir > cr) {
                dw = outH * ir;
            } else {
                dh = outW / ir;
            }
            dw *= photoZoom;
            dh *= photoZoom;
            const dx = (outW - dw) / 2 + photoOffX * outW;
            const dy = (outH - dh) / 2 + photoOffY * outH;
            ctx.drawImage(imgObj, dx, dy, dw, dh);
            ctx.restore();

            ctx.save();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
            ctx.lineWidth = Math.max(2, fontSize * 0.032);
            lines.forEach((l, i) => ctx.strokeText(l, outW / 2, pad + (i + 0.5) * lineH));
            ctx.globalCompositeOperation = 'destination-over';
            ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
            ctx.shadowBlur = 16 * hiDpi;
            ctx.shadowOffsetY = 6 * hiDpi;
            ctx.fillStyle = '#0f172a';
            lines.forEach((l, i) => ctx.fillText(l, outW / 2, pad + (i + 0.5) * lineH));
            ctx.restore();

            _applyWarpedImageToElement(el, cvs.toDataURL('image/png'), outW, outH, 'photomask');
        };
        imgObj.src = photoUrl;
    }

    function _splitCssShadowList(shadowCss) {
        if (!shadowCss || shadowCss === 'none') return [];
        const parts = [];
        let cur = '';
        let depth = 0;
        for (let i = 0; i < shadowCss.length; i++) {
            const ch = shadowCss[i];
            if (ch === '(') depth++;
            else if (ch === ')' && depth > 0) depth--;
            if (ch === ',' && depth === 0) {
                if (cur.trim()) parts.push(cur.trim());
                cur = '';
            } else {
                cur += ch;
            }
        }
        if (cur.trim()) parts.push(cur.trim());
        return parts;
    }

    function _parseCssTextShadows(shadowCss) {
        const list = _splitCssShadowList(shadowCss);
        const parsed = [];
        list.forEach(item => {
            const colorMatch = item.match(/(rgba?\([^)]+\)|hsla?\([^)]+\)|#[0-9a-fA-F]{3,8})/i);
            const col = colorMatch ? colorMatch[0] : 'rgba(0,0,0,0.65)';
            const rest = colorMatch ? item.replace(colorMatch[0], ' ').trim() : item;
            const nums = rest.match(/-?\d*\.?\d+(?:px)?/g) || [];
            if (nums.length >= 2) {
                parsed.push({
                    ox: parseFloat(nums[0]) || 0,
                    oy: parseFloat(nums[1]) || 0,
                    blur: parseFloat(nums[2]) || 0,
                    color: col
                });
            }
        });
        return parsed;
    }

    function _parseCssStroke(strokeCss) {
        if (!strokeCss || strokeCss === 'none') return null;
        const wMatch = strokeCss.match(/(\d*\.?\d+)\s*px/i);
        const width = wMatch ? parseFloat(wMatch[1]) : 0;
        if (!width || width <= 0) return null;
        const cMatch = strokeCss.match(/(rgba?\([^)]+\)|hsla?\([^)]+\)|#[0-9a-fA-F]{3,8}|[a-zA-Z]+)$/i);
        return { width, color: cMatch ? cMatch[1] : '#000000' };
    }

    function _buildWarpFillPattern(ctx, patternType, c1, c2) {
        const tile = document.createElement('canvas');
        const tCtx = tile.getContext('2d');
        if (!tCtx) return c1 || '#38bdf8';
        if (patternType === 'striped') {
            tile.width = 16; tile.height = 16;
            tCtx.fillStyle = c2 || '#0284c7';
            tCtx.fillRect(0, 0, 16, 16);
            tCtx.strokeStyle = c1 || '#ffffff';
            tCtx.lineWidth = 5;
            tCtx.beginPath();
            tCtx.moveTo(-4, 16); tCtx.lineTo(16, -4);
            tCtx.moveTo(0, 20); tCtx.lineTo(20, 0);
            tCtx.stroke();
        } else if (patternType === 'halftone') {
            tile.width = 10; tile.height = 10;
            const g = tCtx.createLinearGradient(0, 0, 0, 10);
            g.addColorStop(0, c1 || '#fbbf24');
            g.addColorStop(1, c2 || '#dc2626');
            tCtx.fillStyle = g;
            tCtx.fillRect(0, 0, 10, 10);
            tCtx.fillStyle = '#fffbeb';
            tCtx.beginPath();
            tCtx.arc(5, 5, 2.2, 0, Math.PI * 2);
            tCtx.fill();
        } else {
            tile.width = 12; tile.height = 12;
            const bg = tCtx.createLinearGradient(0, 0, 0, 12);
            bg.addColorStop(0, c1 || '#0284c7');
            bg.addColorStop(1, c2 || '#0369a1');
            tCtx.fillStyle = bg;
            tCtx.fillRect(0, 0, 12, 12);
            tCtx.strokeStyle = 'rgba(255,255,255,0.45)';
            tCtx.lineWidth = 1;
            tCtx.strokeRect(0, 0, 12, 12);
        }
        return ctx.createPattern(tile, 'repeat');
    }

    function _renderWarpedCanvasImage(el) {
        if (!el) return;
        const curve = parseFloat(el.dataset.warpCurve || '0') || 0;
        const taper = parseFloat(el.dataset.warpTaper || '0') || 0;
        const skewDeg = parseFloat(el.dataset.warpSkew || '0') || 0;
        const warpShape = el.dataset.warpShape || 'arch';

        if (curve === 0 && taper === 0 && skewDeg === 0) {
            _restorePlainTextElement(el);
            return;
        }

        if (!el.dataset.rawText || el.dataset.textWarpActive !== 'true') {
            const extracted = _extractRawText(el);
            if (extracted) el.dataset.rawText = extracted;
        }
        const rawText = (el.dataset.rawText || 'SERBEST YAZI').trim() || 'SERBEST YAZI';

        const comp = window.getComputedStyle(el);
        if (el.dataset.textWarpActive !== 'true') {
            if (!el.dataset.preWarpColor && el.style.color && el.style.color !== 'transparent') {
                el.dataset.preWarpColor = el.style.color;
            } else if (!el.dataset.preWarpColor && comp.color && comp.color !== 'rgba(0, 0, 0, 0)') {
                el.dataset.preWarpColor = comp.color;
            }
            if (!el.dataset.preWarpTextShadow) {
                const ts = (el.style.textShadow && el.style.textShadow !== 'none') ? el.style.textShadow : (comp.textShadow && comp.textShadow !== 'none' ? comp.textShadow : '');
                if (ts) el.dataset.preWarpTextShadow = ts;
            }
            if (!el.dataset.preWarpStroke) {
                const ws = el.style.webkitTextStroke || comp.webkitTextStroke || '';
                if (ws && !ws.startsWith('0px')) el.dataset.preWarpStroke = ws;
            }
            if (!el.dataset.preWarpFilter) {
                const flt = (el.style.filter && el.style.filter !== 'none') ? el.style.filter : (comp.filter && comp.filter !== 'none' ? comp.filter : '');
                if (flt) el.dataset.preWarpFilter = flt;
            }
        }

        const fontSize = parseFloat(el.style.fontSize || comp.fontSize) || 64;
        const fontStyle = comp.fontStyle || 'normal';
        const fontWeight = comp.fontWeight || '800';
        const fontFamily = el.style.fontFamily || comp.fontFamily || "'Archivo Black', sans-serif";

        const styleKey = el.dataset.typographyStyle;
        const styleDef = (window.TYPO_STYLE_DEFS && styleKey) ? window.TYPO_STYLE_DEFS[styleKey] : null;
        const baseColor = (styleDef && styleDef.color && styleDef.color !== 'transparent')
            ? styleDef.color
            : (el.dataset.preWarpColor || (comp.color && comp.color !== 'rgba(0, 0, 0, 0)' ? comp.color : '#ffffff'));

        const activeShadowCss = (styleDef && styleDef.textShadow) || el.dataset.preWarpTextShadow || '';
        const parsedShadows = _parseCssTextShadows(activeShadowCss);
        const parsedStroke = _parseCssStroke((styleDef && styleDef.webkitTextStroke) || el.dataset.preWarpStroke || '');

        let maxShadowReach = 0;
        parsedShadows.forEach(sh => {
            maxShadowReach = Math.max(maxShadowReach, Math.abs(sh.ox) + sh.blur, Math.abs(sh.oy) + sh.blur);
        });
        const strokeWidthVal = parsedStroke ? parsedStroke.width : ((styleDef && styleDef.strokeWidth) ? styleDef.strokeWidth : 0);

        const hiDpi = 2.5;
        const measCvs = document.createElement('canvas');
        const mCtx = measCvs.getContext('2d');
        const fontCss = `${fontStyle} ${fontWeight} ${fontSize}px ${fontFamily}`;
        mCtx.font = fontCss;

        const lines = rawText.split(/\r?\n/);
        const lineH = fontSize * 1.25;
        let maxW = 0;
        lines.forEach(l => {
            const w = mCtx.measureText(l).width;
            if (w > maxW) maxW = w;
        });

        const padX = Math.max(Math.round(fontSize * 0.55), Math.ceil(maxShadowReach + strokeWidthVal * 2 + 12));
        const padY = Math.max(Math.round(fontSize * 0.55), Math.ceil(maxShadowReach + strokeWidthVal * 2 + 12));
        const srcW = Math.max(40, Math.ceil(maxW + padX * 2));
        const srcH = Math.max(40, Math.ceil(lines.length * lineH + padY * 2));

        const srcCvs = document.createElement('canvas');
        srcCvs.width = Math.round(srcW * hiDpi);
        srcCvs.height = Math.round(srcH * hiDpi);
        const sCtx = srcCvs.getContext('2d');
        sCtx.scale(hiDpi, hiDpi);
        sCtx.font = fontCss;
        sCtx.textBaseline = 'middle';
        sCtx.textAlign = 'center';
        sCtx.lineJoin = 'round';
        sCtx.lineCap = 'round';
        sCtx.miterLimit = 2;

        // Arka şerit / buzlu cam kutusu varsa kanvas içinde çiz ki yazıyla birlikte bükülsün
        if (styleKey === 'skew-ribbon' || styleKey === 'frosted-pill') {
            const boxPadX = Math.round(fontSize * 0.35);
            const boxW = Math.max(40, maxW + boxPadX * 2);
            const boxH = lines.length * lineH + Math.round(fontSize * 0.25);
            const bx = (srcW - boxW) / 2;
            const by = (srcH - boxH) / 2;
            const rad = styleKey === 'frosted-pill' ? boxH / 2 : 6;
            sCtx.save();
            sCtx.beginPath();
            if (typeof sCtx.roundRect === 'function') {
                sCtx.roundRect(bx, by, boxW, boxH, rad);
            } else {
                sCtx.rect(bx, by, boxW, boxH);
            }
            if (styleKey === 'skew-ribbon') {
                const bg = sCtx.createLinearGradient(bx, by, bx + boxW, by + boxH);
                bg.addColorStop(0, '#dc2626');
                bg.addColorStop(1, '#991b1b');
                sCtx.fillStyle = bg;
                sCtx.fill();
                sCtx.strokeStyle = 'rgba(255,255,255,0.85)';
                sCtx.lineWidth = 2;
                sCtx.stroke();
            } else {
                sCtx.fillStyle = 'rgba(15, 23, 42, 0.58)';
                sCtx.fill();
                sCtx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
                sCtx.lineWidth = 1.5;
                sCtx.stroke();
            }
            sCtx.restore();
        }

        const customMode = el.dataset.customFillMode;
        const customC1 = el.dataset.customFillC1 || '#fde047';
        const customC2 = el.dataset.customFillC2 || '#d97706';
        const customAngDeg = parseFloat(el.dataset.customFillAngle);
        const isHollow = !customMode && (styleKey === 'hollow-white' || styleKey === 'hollow-gold' || styleKey === 'offset-outline');

        const customSw = customMode ? (parseFloat(el.dataset.customStrokeWidth) || 0) : 0;
        const customSc = customMode ? (el.dataset.customStrokeColor || '#0f172a') : null;
        const strokeCol = customSw > 0
            ? customSc
            : (parsedStroke
                ? parsedStroke.color
                : (styleDef && styleDef.strokeColor)
                    ? styleDef.strokeColor
                    : (isHollow ? (styleKey === 'hollow-gold' ? '#fbbf24' : '#ffffff') : null));
        const finalStrokeW = customSw > 0
            ? customSw
            : (parsedStroke
                ? parsedStroke.width
                : (styleDef && styleDef.strokeWidth)
                    ? styleDef.strokeWidth
                    : (isHollow ? Math.max(2.5, fontSize * 0.04) : 0));

        const resolveBoxFill = (targetCtx, bx, by, bw, bh) => {
            if (customMode) {
                if (customMode === 'solid') return customC1;
                if (customMode === 'texture' && window.TextFillTextures) {
                    const texRes = window.TextFillTextures.resolveFillSource({
                        textureKey: el.dataset.customTextureKey || 'marble',
                        customImageDataUrl: el.dataset.customTextureImage || '',
                        c1: customC1,
                        c2: customC2
                    }, () => _rerenderByMode(el));
                    if (texRes && texRes.canvas) {
                        if (texRes.isUploadedImage) {
                            const fitCvs = document.createElement('canvas');
                            fitCvs.width = Math.max(40, Math.ceil(bw));
                            fitCvs.height = Math.max(40, Math.ceil(bh));
                            const fCtx = fitCvs.getContext('2d');
                            const ir = (texRes.canvas.width || 1) / (texRes.canvas.height || 1);
                            const cr = fitCvs.width / fitCvs.height;
                            const imgZoom = Math.max(25, Math.min(400, parseFloat(el.dataset.customImgZoom || '100') || 100)) / 100;
                            const imgOffX = (parseFloat(el.dataset.customImgX || '0') || 0) / 100;
                            const imgOffY = (parseFloat(el.dataset.customImgY || '0') || 0) / 100;
                            let dw = fitCvs.width, dh = fitCvs.height;
                            if (ir > cr) dw = fitCvs.height * ir;
                            else dh = fitCvs.width / ir;
                            dw *= imgZoom;
                            dh *= imgZoom;
                            const dx = (fitCvs.width - dw) / 2 + imgOffX * fitCvs.width;
                            const dy = (fitCvs.height - dh) / 2 + imgOffY * fitCvs.height;
                            fCtx.drawImage(texRes.canvas, dx, dy, dw, dh);
                            return targetCtx.createPattern(fitCvs, 'no-repeat') || customC1;
                        }
                        return targetCtx.createPattern(texRes.canvas, 'repeat') || customC1;
                    }
                }
                if (customMode === 'striped' || customMode === 'halftone' || customMode === 'blueprint') {
                    return _buildWarpFillPattern(targetCtx, customMode, customC1, customC2);
                }
                const rad = ((isNaN(customAngDeg) ? 135 : customAngDeg) - 90) * Math.PI / 180;
                const cxG = bx + bw / 2, cyG = by + bh / 2, rG = Math.hypot(bw, bh) / 2;
                const cg = targetCtx.createLinearGradient(
                    cxG - Math.cos(rad) * rG, cyG - Math.sin(rad) * rG,
                    cxG + Math.cos(rad) * rG, cyG + Math.sin(rad) * rG
                );
                cg.addColorStop(0, customC1);
                cg.addColorStop(1, customC2);
                return cg;
            }
            if (styleDef && styleDef.patternType) {
                return _buildWarpFillPattern(targetCtx, styleDef.patternType);
            }
            if (styleDef && styleDef.stops && styleDef.stops.length) {
                const g = styleDef.angle === 90
                    ? targetCtx.createLinearGradient(bx, by, bx + bw, by)
                    : (styleDef.angle === 135 ? targetCtx.createLinearGradient(bx, by, bx + bw, by + bh) : targetCtx.createLinearGradient(bx, by, bx, by + bh));
                styleDef.stops.forEach(([pos, col]) => g.addColorStop(pos, col));
                return g;
            }
            if (styleDef && styleDef.color && styleDef.color !== 'transparent') {
                return styleDef.color;
            }
            return baseColor;
        };

        const taperStrength = (taper / 100) * 1.15;
        const skewRad = (skewDeg * Math.PI) / 180;
        const skewTan = Math.tan(skewRad);
        const evalTaperScale = (tNorm) => Math.exp((tNorm - 0.5) * taperStrength * 1.45);

        // Bulge (Mercek) modu: Dikey genişleme efekte özgü olduğu için yüksek DPI kolon örneklemesiyle çizilir
        if (warpShape === 'bulge') {
            const fillStyle = resolveBoxFill(sCtx, 0, 0, srcW, srcH);
            if (styleKey === 'skew-ribbon' || styleKey === 'frosted-pill') {
                const boxPadX = Math.round(fontSize * 0.35);
                const boxW = Math.max(40, maxW + boxPadX * 2);
                const boxH = lines.length * lineH + Math.round(fontSize * 0.25);
                const bx = (srcW - boxW) / 2;
                const by = (srcH - boxH) / 2;
                const rad = styleKey === 'frosted-pill' ? boxH / 2 : 6;
                sCtx.save();
                sCtx.beginPath();
                if (typeof sCtx.roundRect === 'function') sCtx.roundRect(bx, by, boxW, boxH, rad);
                else sCtx.rect(bx, by, boxW, boxH);
                if (styleKey === 'skew-ribbon') {
                    const bg = sCtx.createLinearGradient(bx, by, bx + boxW, by + boxH);
                    bg.addColorStop(0, '#dc2626');
                    bg.addColorStop(1, '#991b1b');
                    sCtx.fillStyle = bg;
                    sCtx.fill();
                    sCtx.strokeStyle = 'rgba(255,255,255,0.85)';
                    sCtx.lineWidth = 2;
                    sCtx.stroke();
                } else {
                    sCtx.fillStyle = 'rgba(15, 23, 42, 0.58)';
                    sCtx.fill();
                    sCtx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
                    sCtx.lineWidth = 1.5;
                    sCtx.stroke();
                }
                sCtx.restore();
            }

            lines.forEach((line, idx) => {
                const y = padY + (idx + 0.5) * lineH;
                parsedShadows.forEach(sh => {
                    sCtx.save();
                    if (sh.blur > 0) {
                        sCtx.shadowColor = sh.color;
                        sCtx.shadowBlur = sh.blur * hiDpi;
                        sCtx.shadowOffsetX = sh.ox * hiDpi;
                        sCtx.shadowOffsetY = sh.oy * hiDpi;
                        sCtx.fillStyle = sh.color;
                        sCtx.fillText(line, srcW / 2, y);
                    } else {
                        sCtx.shadowColor = 'transparent';
                        sCtx.fillStyle = sh.color;
                        sCtx.fillText(line, srcW / 2 + sh.ox, y + sh.oy);
                        if (styleKey === 'sticker' || styleKey === 'comic-pop') {
                            sCtx.strokeStyle = sh.color;
                            sCtx.lineWidth = Math.max(3, Math.round(Math.hypot(sh.ox, sh.oy) * 1.45));
                            sCtx.strokeText(line, srcW / 2, y);
                        }
                    }
                    sCtx.restore();
                });
                if (strokeCol && finalStrokeW > 0) {
                    sCtx.save();
                    sCtx.strokeStyle = strokeCol;
                    sCtx.lineWidth = isHollow ? finalStrokeW : (finalStrokeW * 2);
                    sCtx.strokeText(line, srcW / 2, y);
                    sCtx.restore();
                }
                if (!isHollow) {
                    sCtx.save();
                    if (!parsedShadows.length && styleDef && styleDef.filterDrop) {
                        sCtx.shadowColor = 'rgba(0, 0, 0, 0.5)';
                        sCtx.shadowBlur = Math.max(4, Math.round(fontSize * 0.1)) * hiDpi;
                        sCtx.shadowOffsetY = Math.max(2, Math.round(fontSize * 0.05)) * hiDpi;
                    }
                    sCtx.fillStyle = fillStyle;
                    sCtx.fillText(line, srcW / 2, y);
                    sCtx.restore();
                }
            });

            const maxScale = 1 + Math.abs(taperStrength) * 1.15 + Math.abs(curve / 100) * 1.25;
            const skewShift = Math.abs(skewTan) * (srcW * 0.5);
            const extraY = Math.round(srcH * (maxScale - 1) * 0.75) + skewShift + 24;
            const outW = Math.ceil(srcW + 32);
            const outH = Math.ceil(srcH + extraY * 2);
            const offsetX = (outW - srcW) * 0.5;

            const outCvs = document.createElement('canvas');
            outCvs.width = Math.round(outW * hiDpi);
            outCvs.height = Math.round(outH * hiDpi);
            const oCtx = outCvs.getContext('2d');
            oCtx.scale(hiDpi, hiDpi);
            oCtx.imageSmoothingEnabled = true;
            oCtx.imageSmoothingQuality = 'high';

            const sliceW = 1.2;
            for (let sx = 0; sx < srcW; sx += sliceW) {
                const sw = Math.min(sliceW, srcW - sx);
                const t = (sx + sw * 0.5) / srcW;
                const bulgeMul = Math.max(0.22, 1 + (curve / 100) * 1.05 * (1 - 4 * Math.pow(t - 0.5, 2)));
                const colScale = Math.max(0.15, evalTaperScale(t) * bulgeMul);
                const shearY = (t - 0.5) * skewTan * srcW;
                const destH = srcH * colScale;
                oCtx.drawImage(
                    srcCvs,
                    sx * hiDpi, 0, sw * hiDpi, srcH * hiDpi,
                    offsetX + sx, outH * 0.5 + shearY - destH * 0.5, sw + 0.4, destH
                );
            }
            _applyWarpedImageToElement(el, outCvs.toDataURL('image/png'), outW, outH, 'warp');
            return;
        }

        // Her satırın uç ölçeklemesi uygulanmış toplam genişliğini hesapla (ne büyük tarafta çakışma ne küçük tarafta dağılma olur)
        const lineMeasures = lines.map(line => {
            const chars = Array.from(line);
            const rawLineW = Math.max(1, mCtx.measureText(line).width);
            const charInfos = [];
            let scaledTotalW = 0;
            for (let ci = 0; ci < chars.length; ci++) {
                const ch = chars[ci];
                const p0 = ci > 0 ? mCtx.measureText(chars.slice(0, ci).join('')).width : 0;
                const p1 = mCtx.measureText(chars.slice(0, ci + 1).join('')).width;
                const advW = Math.max(fontSize * 0.24, p1 - p0);
                const tRaw = (p0 + advW * 0.5) / rawLineW;
                const charScale = evalTaperScale(tRaw);
                const scaledAdv = advW * charScale;
                charInfos.push({ ch, advW, charScale, scaledAdv, scaledPrefix: scaledTotalW });
                scaledTotalW += scaledAdv;
            }
            return { charInfos, scaledTotalW };
        });

        let maxScaledLineW = 40;
        lineMeasures.forEach(m => {
            if (m.scaledTotalW > maxScaledLineW) maxScaledLineW = m.scaledTotalW;
        });

        // Harfleri Sündürmeyen Yay-Uzunluğu & Polar Kavis Yerleşimi (Arch / Wave / Flag)
        const baseWidth = Math.max(40, maxScaledLineW);
        const totalArcAngle = (curve / 180) * Math.PI; // 180 => tam yarım daire (π rad)
        const waveAmp = (curve / 100) * Math.min(fontSize * 1.15, Math.max(36, baseWidth * 0.14));

        const SAMPLES = 240;
        const arcLut = [];
        let totalCurveLen = baseWidth;
        if (warpShape === 'wave' || warpShape === 'flag') {
            const evalWaveRawY = (uNorm) => {
                if (warpShape === 'wave') return -waveAmp * Math.sin(2 * Math.PI * uNorm);
                return -waveAmp * Math.sin(3 * Math.PI * (uNorm - 0.5));
            };
            let accLen = 0;
            let prevX = -baseWidth / 2;
            let prevY = evalWaveRawY(0);
            arcLut.push({ s: 0, x: prevX, y: prevY, u: 0 });
            for (let i = 1; i <= SAMPLES; i++) {
                const u = i / SAMPLES;
                const px = (u - 0.5) * baseWidth;
                const py = evalWaveRawY(u);
                accLen += Math.hypot(px - prevX, py - prevY);
                arcLut.push({ s: accLen, x: px, y: py, u });
                prevX = px;
                prevY = py;
            }
            totalCurveLen = Math.max(1, accLen);
        }

        const evalPointOnCurve = (dxFromCenter, lineOffsetY, charScale) => {
            const tNorm = Math.max(0, Math.min(1, (dxFromCenter / baseWidth) + 0.5));
            const shearY = dxFromCenter * skewTan;

            if (warpShape === 'arch' && Math.abs(totalArcAngle) > 0.004) {
                const signedR = baseWidth / totalArcAngle;
                const phi = dxFromCenter / signedR;
                const radialR = signedR - lineOffsetY;
                const minSign = signedR > 0 ? 1 : -1;
                const safeRadialR = (Math.abs(radialR) < Math.abs(signedR) * 0.22)
                    ? minSign * Math.abs(signedR) * 0.22
                    : radialR;
                return {
                    x: safeRadialR * Math.sin(phi),
                    y: (signedR - safeRadialR * Math.cos(phi)) + shearY,
                    angle: phi,
                    scale: charScale
                };
            }

            if ((warpShape === 'wave' || warpShape === 'flag') && arcLut.length > 2 && Math.abs(waveAmp) > 0.5) {
                const targetS = Math.max(0, Math.min(totalCurveLen, tNorm * totalCurveLen));
                let lo = 0, hi = arcLut.length - 1;
                while (lo < hi - 1) {
                    const mid = (lo + hi) >> 1;
                    if (arcLut[mid].s <= targetS) lo = mid;
                    else hi = mid;
                }
                const a = arcLut[lo];
                const b = arcLut[hi];
                const spanS = Math.max(0.0001, b.s - a.s);
                const frac = Math.max(0, Math.min(1, (targetS - a.s) / spanS));
                const px = a.x + (b.x - a.x) * frac;
                const py = a.y + (b.y - a.y) * frac;
                const ang = Math.atan2(b.y - a.y, b.x - a.x);
                const scalePos = baseWidth / totalCurveLen;
                const cxScaled = px * (1 / Math.max(0.65, scalePos));
                return {
                    x: cxScaled - lineOffsetY * Math.sin(ang),
                    y: py + lineOffsetY * Math.cos(ang) + shearY,
                    angle: ang,
                    scale: charScale
                };
            }

            return {
                x: dxFromCenter,
                y: lineOffsetY + shearY,
                angle: 0,
                scale: charScale
            };
        };

        const glyphs = [];
        let minX = Infinity, minY = Infinity, maxBoundX = -Infinity, maxBoundY = -Infinity;
        const totalLinesH = lines.length * lineH;

        lineMeasures.forEach((lm, lineIdx) => {
            const lineOffsetY = (lineIdx + 0.5) * lineH - totalLinesH * 0.5;
            lm.charInfos.forEach(ci => {
                const dxCenter = (ci.scaledPrefix + ci.scaledAdv * 0.5) - lm.scaledTotalW * 0.5;
                const pt = evalPointOnCurve(dxCenter, lineOffsetY, ci.charScale);
                glyphs.push({ ch: ci.ch, x: pt.x, y: pt.y, angle: pt.angle, scale: pt.scale });

                const rExtent = Math.hypot(ci.advW * 0.55, fontSize * 0.65) * pt.scale;
                minX = Math.min(minX, pt.x - rExtent);
                maxBoundX = Math.max(maxBoundX, pt.x + rExtent);
                minY = Math.min(minY, pt.y - rExtent);
                maxBoundY = Math.max(maxBoundY, pt.y + rExtent);
            });
        });

        if (!Number.isFinite(minX) || glyphs.length === 0) {
            minX = -baseWidth / 2; maxBoundX = baseWidth / 2;
            minY = -lineH / 2; maxBoundY = lineH / 2;
        }

        const safePad = Math.max(18, Math.ceil(maxShadowReach + finalStrokeW * 2 + 14));
        minX -= safePad;
        minY -= safePad;
        maxBoundX += safePad;
        maxBoundY += safePad;

        const outW = Math.max(60, Math.ceil(maxBoundX - minX));
        const outH = Math.max(60, Math.ceil(maxBoundY - minY));
        const shiftX = -minX;
        const shiftY = -minY;

        const outCvs = document.createElement('canvas');
        outCvs.width = Math.round(outW * hiDpi);
        outCvs.height = Math.round(outH * hiDpi);
        const oCtx = outCvs.getContext('2d');
        oCtx.scale(hiDpi, hiDpi);
        oCtx.font = fontCss;
        oCtx.textAlign = 'center';
        oCtx.textBaseline = 'middle';
        oCtx.lineJoin = 'round';
        oCtx.lineCap = 'round';
        oCtx.miterLimit = 2;

        // 1. Varsa çok katmanlı gölgeler / sticker blokları
        glyphs.forEach(g => {
            parsedShadows.forEach(sh => {
                oCtx.save();
                oCtx.translate(shiftX + g.x, shiftY + g.y);
                oCtx.rotate(g.angle);
                oCtx.scale(g.scale, g.scale);
                if (sh.blur > 0) {
                    oCtx.shadowColor = sh.color;
                    oCtx.shadowBlur = sh.blur * hiDpi;
                    oCtx.shadowOffsetX = sh.ox * hiDpi;
                    oCtx.shadowOffsetY = sh.oy * hiDpi;
                    oCtx.fillStyle = sh.color;
                    oCtx.fillText(g.ch, 0, 0);
                } else {
                    oCtx.shadowColor = 'transparent';
                    oCtx.fillStyle = sh.color;
                    oCtx.fillText(g.ch, sh.ox, sh.oy);
                    if (styleKey === 'sticker' || styleKey === 'comic-pop') {
                        oCtx.strokeStyle = sh.color;
                        oCtx.lineWidth = Math.max(3, Math.round(Math.hypot(sh.ox, sh.oy) * 1.45));
                        oCtx.strokeText(g.ch, 0, 0);
                    }
                }
                oCtx.restore();
            });
        });

        // 2. Dış kontur
        if (strokeCol && finalStrokeW > 0) {
            glyphs.forEach(g => {
                oCtx.save();
                oCtx.translate(shiftX + g.x, shiftY + g.y);
                oCtx.rotate(g.angle);
                oCtx.scale(g.scale, g.scale);
                oCtx.strokeStyle = strokeCol;
                oCtx.lineWidth = isHollow ? finalStrokeW : (finalStrokeW * 2);
                oCtx.strokeText(g.ch, 0, 0);
                oCtx.restore();
            });
        }

        // 3. Sürekli gradyan / doku / yüklenen görsel maskeli ana harf dolgusu
        if (!isHollow) {
            const fillMaskCvs = document.createElement('canvas');
            fillMaskCvs.width = outCvs.width;
            fillMaskCvs.height = outCvs.height;
            const fmCtx = fillMaskCvs.getContext('2d');
            fmCtx.scale(hiDpi, hiDpi);
            fmCtx.font = fontCss;
            fmCtx.textAlign = 'center';
            fmCtx.textBaseline = 'middle';
            fmCtx.fillStyle = '#000000';
            glyphs.forEach(g => {
                fmCtx.save();
                fmCtx.translate(shiftX + g.x, shiftY + g.y);
                fmCtx.rotate(g.angle);
                fmCtx.scale(g.scale, g.scale);
                fmCtx.fillText(g.ch, 0, 0);
                fmCtx.restore();
            });

            fmCtx.save();
            fmCtx.globalCompositeOperation = 'source-in';
            fmCtx.fillStyle = resolveBoxFill(fmCtx, 0, 0, outW, outH);
            fmCtx.fillRect(0, 0, outW, outH);
            fmCtx.restore();

            oCtx.save();
            if (!parsedShadows.length && styleDef && styleDef.filterDrop) {
                oCtx.shadowColor = 'rgba(0, 0, 0, 0.5)';
                oCtx.shadowBlur = Math.max(4, Math.round(fontSize * 0.1)) * hiDpi;
                oCtx.shadowOffsetY = Math.max(2, Math.round(fontSize * 0.05)) * hiDpi;
            }
            oCtx.drawImage(fillMaskCvs, 0, 0, outW, outH);
            oCtx.restore();
        }

        _applyWarpedImageToElement(el, outCvs.toDataURL('image/png'), outW, outH, 'warp');
    }

    function _rerenderByMode(el) {
        if (!el || !el.dataset) return;
        const mode = el.dataset.textWarpMode;
        if (mode === 'circle') {
            _renderCircleSealImage(el);
        } else if (mode === 'path' && el.dataset.warpPathPoints) {
            try {
                _renderPathTextImage(el, JSON.parse(el.dataset.warpPathPoints));
            } catch(e) {}
        } else if (mode === 'photomask') {
            _renderPhotoInTextImage(el);
        } else if (mode === 'freequad' && window.TextFreeCorner && typeof window.TextFreeCorner.refreshFromElement === 'function') {
            window.TextFreeCorner.refreshFromElement(el);
        } else {
            _renderWarpedCanvasImage(el);
        }
    }

    function _updateSliderUI(curve, taper, skew, warpShape) {
        const setVal = (id, valId, val, unit) => {
            const s = document.getElementById(id);
            const v = document.getElementById(valId);
            if (s) s.value = String(val);
            if (v) v.textContent = String(val) + (unit || '');
        };
        setVal('txtWarpCurve', 'txtWarpCurveVal', curve, '');
        setVal('txtWarpTaper', 'txtWarpTaperVal', taper, '');
        setVal('txtWarpSkew', 'txtWarpSkewVal', skew, '°');
        const activeShape = warpShape || 'arch';
        const tabs = document.getElementById('txtWarpShapeTabs');
        if (tabs) {
            tabs.querySelectorAll('.typo-cat-btn').forEach(b => {
                b.classList.toggle('active', b.dataset.warpShape === activeShape);
            });
        }
    }

    function _syncCustomFillUI(el) {
        const mode = (el && el.dataset && el.dataset.customFillMode)
            ? el.dataset.customFillMode
            : ((el && el.customFill && el.customFill.mode) || 'gradient');
        const c1 = (el && el.dataset && el.dataset.customFillC1)
            || (el && el.customFill && el.customFill.c1) || '#fde047';
        const c2 = (el && el.dataset && el.dataset.customFillC2)
            || (el && el.customFill && el.customFill.c2) || '#d97706';
        const ang = (el && el.dataset && el.dataset.customFillAngle)
            || (el && el.customFill && el.customFill.angle) || 135;
        const sc = (el && el.dataset && el.dataset.customStrokeColor) || '#0f172a';
        const sw = (el && el.dataset && el.dataset.customStrokeWidth) || 0;

        const tabs = document.getElementById('customTextFillTabs');
        if (tabs) {
            tabs.querySelectorAll('.typo-cat-btn').forEach(b => {
                b.classList.toggle('active', b.dataset.fillMode === mode);
            });
        }
        const texBox = document.getElementById('customFillTextureSection');
        if (texBox) texBox.style.display = (mode === 'texture') ? 'block' : 'none';
        const texKey = (el && el.dataset && el.dataset.customTextureKey)
            || (el && el.customFill && el.customFill.textureKey) || '';
        const texGrid = document.getElementById('customFillTextureGrid');
        if (texGrid) {
            texGrid.querySelectorAll('.btn-action').forEach(b => {
                b.classList.toggle('active', !!texKey && b.dataset.texKey === texKey);
            });
        }
        const setEl = (id, v) => { const n = document.getElementById(id); if (n) n.value = v; };
        setEl('customTextFillC1', c1);
        setEl('customTextFillC2', c2);
        setEl('customTextStrokeC', sc);
        setEl('customTextFillAngle', String(ang));
        setEl('customTextStrokeW', String(sw));
        const av = document.getElementById('customTextFillAngleVal');
        if (av) av.textContent = Math.round(parseFloat(ang) || 135) + '°';
        const sv = document.getElementById('customTextStrokeWVal');
        if (sv) sv.textContent = (parseFloat(sw) || 0) + 'px';
        if (window.TextFillTextures && typeof window.TextFillTextures.syncQuickPanelUI === 'function') {
            window.TextFillTextures.syncQuickPanelUI(el);
        }
    }

    function _getActive3DTextEl() {
        const eng = window.ThreeDEngine;
        if (!eng || typeof eng.isActive !== 'function' || !eng.isActive()) return null;
        if (typeof eng.isSelected === 'function' && !eng.isSelected()) return null;
        const el3d = typeof eng.getActiveElement === 'function' ? eng.getActiveElement() : null;
        if (!el3d) return null;
        if (el3d.elementType && el3d.elementType !== 'text' && el3d.elementType !== 'combo_pin' && el3d.elementType !== 'combo_arrow') return null;
        return el3d;
    }

    let _warp3DRaf = null;
    function _schedule3DWarpRefresh(el3d) {
        if (!el3d) return;
        if (_warp3DRaf) cancelAnimationFrame(_warp3DRaf);
        _warp3DRaf = requestAnimationFrame(() => {
            _warp3DRaf = null;
            const eng = window.ThreeDEngine;
            if (!eng) return;
            if (typeof eng.recreateContentMeshes === 'function') eng.recreateContentMeshes(el3d);
            if (typeof eng.updateContentTransform === 'function') eng.updateContentTransform(el3d);
            if (typeof eng.updateGizmoPositions === 'function') eng.updateGizmoPositions();
            if (typeof eng.requestRender === 'function') eng.requestRender();
        });
    }

    const TextProTools = {
        resolve2DStyleMeta: _resolveBridgeMeta,
        rerenderTextWarp: function(el) {
            if (el) _rerenderByMode(el);
        },
        applyWarpedImage: function(el, dataUrl, outW, outH, mode) {
            _applyWarpedImageToElement(el, dataUrl, outW, outH, mode);
        },
        renderPlainTextCanvas: function(el, dpiHint) {
            if (!el) return null;
            if (!el.dataset.rawText || el.dataset.textWarpActive !== 'true') {
                const extracted = _extractRawText(el);
                if (extracted) el.dataset.rawText = extracted;
            }
            const rawText = (el.dataset.rawText || 'SERBEST YAZI').trim() || 'SERBEST YAZI';
            const comp = window.getComputedStyle(el);
            const fontSize = parseFloat(el.style.fontSize || comp.fontSize) || 64;
            const fontStyle = comp.fontStyle || 'normal';
            const fontWeight = comp.fontWeight || '800';
            const fontFamily = el.style.fontFamily || comp.fontFamily || "'Archivo Black', sans-serif";
            const styleKey = el.dataset.typographyStyle;
            const styleDef = (window.TYPO_STYLE_DEFS && styleKey) ? window.TYPO_STYLE_DEFS[styleKey] : null;
            const baseColor = (styleDef && styleDef.color && styleDef.color !== 'transparent')
                ? styleDef.color
                : (el.dataset.preWarpColor || (comp.color && comp.color !== 'rgba(0, 0, 0, 0)' ? comp.color : '#ffffff'));
            const domShadowCss = (el.dataset.textWarpActive !== 'true')
                ? ((el.style.textShadow && el.style.textShadow !== 'none') ? el.style.textShadow : (comp.textShadow && comp.textShadow !== 'none' ? comp.textShadow : ''))
                : '';
            if (domShadowCss && !el.dataset.preWarpTextShadow) {
                el.dataset.preWarpTextShadow = domShadowCss;
            }
            const parsedShadows = _parseCssTextShadows((styleDef && styleDef.textShadow) || el.dataset.preWarpTextShadow || domShadowCss || '');
            const domStrokeCss = (el.dataset.textWarpActive !== 'true')
                ? (el.style.webkitTextStroke || comp.webkitTextStroke || '')
                : '';
            const cleanDomStroke = (domStrokeCss && domStrokeCss !== 'none' && !domStrokeCss.startsWith('0px')) ? domStrokeCss : '';
            if (cleanDomStroke && !el.dataset.preWarpStroke) {
                el.dataset.preWarpStroke = cleanDomStroke;
            }
            const parsedStroke = _parseCssStroke((styleDef && styleDef.webkitTextStroke) || el.dataset.preWarpStroke || cleanDomStroke || '');

            const meas = document.createElement('canvas').getContext('2d');
            const fontCss = `${fontStyle} ${fontWeight} ${fontSize}px ${fontFamily}`;
            meas.font = fontCss;
            const letterSp = el.dataset.preWarpLetterSpacing || el.style.letterSpacing || (comp.letterSpacing && comp.letterSpacing !== 'normal' ? comp.letterSpacing : '');
            if (letterSp && 'letterSpacing' in meas) {
                try { meas.letterSpacing = letterSp; } catch (e) {}
            }
            const lines = rawText.split(/\r?\n/);
            const lineH = fontSize * 1.25;
            let maxW = 0;
            lines.forEach(l => {
                const m = meas.measureText(l);
                const visualW = (typeof m.actualBoundingBoxLeft === 'number' && typeof m.actualBoundingBoxRight === 'number')
                    ? (Math.abs(m.actualBoundingBoxLeft) + Math.abs(m.actualBoundingBoxRight))
                    : 0;
                maxW = Math.max(maxW, m.width, visualW);
            });

            const isClipText = (el.dataset.typoFill === 'true') || !!el.dataset.customFillMode || !!styleDef || (comp.webkitBackgroundClip === 'text') || (comp.backgroundClip === 'text');
            const boxBgCss = !isClipText ? (el.dataset.preWarpBackground || (el.style.background && el.style.background !== 'transparent' ? el.style.background : (comp.backgroundImage && comp.backgroundImage !== 'none' ? comp.backgroundImage : ''))) : '';
            const boxBgCol = !isClipText ? (el.dataset.preWarpBackgroundColor || comp.backgroundColor || '') : '';
            const boxBorderW = !isClipText ? (el.dataset.preWarpBorderWidth !== undefined ? parseFloat(el.dataset.preWarpBorderWidth) : (parseFloat(comp.borderTopWidth) || 0)) : 0;
            const boxBorderCol = el.dataset.preWarpBorderColor || comp.borderTopColor || '#ffffff';
            const boxBorderRadStr = el.dataset.preWarpBorderRadius || el.style.borderRadius || comp.borderRadius || '0px';
            const hasBoxBg = !isClipText && ((boxBgCss && boxBgCss.includes('gradient(')) || _hasVisibleAlphaColor(boxBgCol));
            const hasBox = hasBoxBg || (!isClipText && boxBorderW > 0);

            let padX = 0;
            let padY = 0;
            if (hasBox) {
                const padStr = (el.dataset.preWarpPadding || el.style.padding || '').trim();
                const padNums = padStr ? padStr.match(/-?\d+(?:\.\d+)?/g) : null;
                if (padNums && padNums.length === 1) {
                    padY = padX = parseFloat(padNums[0]) || 0;
                } else if (padNums && padNums.length >= 2) {
                    padY = parseFloat(padNums[0]) || 0;
                    padX = parseFloat(padNums[1]) || 0;
                } else {
                    padX = parseFloat(comp.paddingLeft) || Math.round(fontSize * 0.45);
                    padY = parseFloat(comp.paddingTop) || Math.round(fontSize * 0.25);
                }
                padX = Math.max(10, padX);
                padY = Math.max(6, padY);
            }

            let maxSh = 0;
            parsedShadows.forEach(sh => { maxSh = Math.max(maxSh, Math.abs(sh.ox) + sh.blur, Math.abs(sh.oy) + sh.blur); });
            const customMode = el.dataset.customFillMode;
            const customSw = customMode ? (parseFloat(el.dataset.customStrokeWidth) || 0) : 0;
            const swVal = customSw > 0 ? customSw : (parsedStroke ? parsedStroke.width : ((styleDef && styleDef.strokeWidth) || 0));
            const pad = hasBox ? Math.max(Math.ceil(padY + boxBorderW + 4), Math.ceil(maxSh + swVal * 2 + 8)) : Math.max(14, Math.ceil(maxSh + swVal * 2 + 12));
            const sidePad = hasBox ? Math.max(Math.ceil(padX + boxBorderW + 4), Math.ceil(maxSh + swVal * 2 + 8)) : pad;
            const w = Math.max(40, Math.ceil(maxW + sidePad * 2));
            const h = Math.max(40, Math.ceil(lines.length * lineH + pad * 2));
            const reqDpi = Math.max(3.0, Math.min(6.0, parseFloat(dpiHint) || 3.0));
            const maxDimDpi = 4096 / Math.max(1, w, h);
            const hiDpi = Math.max(1.5, Math.min(reqDpi, maxDimDpi));

            const cvs = document.createElement('canvas');
            cvs.width = Math.round(w * hiDpi);
            cvs.height = Math.round(h * hiDpi);
            const ctx = cvs.getContext('2d');
            ctx.scale(hiDpi, hiDpi);
            ctx.font = fontCss;
            if (letterSp && 'letterSpacing' in ctx) {
                try { ctx.letterSpacing = letterSp; } catch (e) {}
            }
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';

            // Rozet / Çerçeve / Kapsül arka planını ve kenarlığını doğrudan tuvale çiz (SATILDI vb. beyaz harfli etiketlerin kaybolmasını önler)
            if (hasBox) {
                const inset = Math.max(2, boxBorderW * 0.5 + 1);
                const bx = inset;
                const by = inset;
                const bw = Math.max(10, w - inset * 2);
                const bh = Math.max(10, h - inset * 2);
                const rawRad = boxBorderRadStr.includes('999') ? (bh / 2) : (parseFloat(boxBorderRadStr) || 0);
                const boxRad = Math.max(0, Math.min(bh / 2, rawRad));
                ctx.save();
                ctx.beginPath();
                if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, by, bw, bh, boxRad);
                else ctx.rect(bx, by, bw, bh);
                if (hasBoxBg) {
                    const gradFill = _parseCssGradientBox(boxBgCss, ctx, bx, by, bw, bh);
                    ctx.fillStyle = gradFill || (_hasVisibleAlphaColor(boxBgCol) ? boxBgCol : '#0f172a');
                    ctx.fill();
                }
                if (boxBorderW > 0) {
                    ctx.strokeStyle = boxBorderCol;
                    ctx.lineWidth = boxBorderW;
                    ctx.stroke();
                }
                ctx.restore();
            }

            let fillStyle = baseColor;
            let uploadedTexRes = null;
            if (customMode) {
                const c1 = el.dataset.customFillC1 || '#fde047';
                const c2 = el.dataset.customFillC2 || '#d97706';
                const ang = parseFloat(el.dataset.customFillAngle);
                if (customMode === 'solid') {
                    fillStyle = c1;
                } else if (customMode === 'texture' && window.TextFillTextures) {
                    const tr = window.TextFillTextures.resolveFillSource({
                        textureKey: el.dataset.customTextureKey || 'marble',
                        customImageDataUrl: el.dataset.customTextureImage || '',
                        c1, c2
                    }, () => _rerenderByMode(el));
                    if (tr && tr.canvas) {
                        if (tr.isUploadedImage) {
                            uploadedTexRes = tr;
                        } else {
                            fillStyle = ctx.createPattern(tr.canvas, 'repeat') || c1;
                        }
                    }
                } else if (customMode === 'striped' || customMode === 'halftone' || customMode === 'blueprint') {
                    fillStyle = _buildWarpFillPattern(ctx, customMode, c1, c2);
                } else {
                    const rad = ((isNaN(ang) ? 135 : ang) - 90) * Math.PI / 180;
                    const rG = Math.hypot(w, h) / 2;
                    const g = ctx.createLinearGradient(w / 2 - Math.cos(rad) * rG, h / 2 - Math.sin(rad) * rG, w / 2 + Math.cos(rad) * rG, h / 2 + Math.sin(rad) * rG);
                    g.addColorStop(0, c1);
                    g.addColorStop(1, c2);
                    fillStyle = g;
                }
            } else if (styleDef && styleDef.stops && styleDef.stops.length) {
                const g = ctx.createLinearGradient(0, 0, styleDef.angle === 90 ? w : 0, styleDef.angle === 90 ? 0 : h);
                styleDef.stops.forEach(([pos, col]) => g.addColorStop(pos, col));
                fillStyle = g;
            }

            const strokeCol = customSw > 0 ? (el.dataset.customStrokeColor || '#0f172a') : (parsedStroke ? parsedStroke.color : (styleDef && styleDef.strokeColor));
            lines.forEach((line, i) => {
                const y = pad + (i + 0.5) * lineH;
                parsedShadows.forEach(sh => {
                    ctx.save();
                    ctx.shadowColor = sh.color;
                    ctx.shadowBlur = (sh.blur || 0) * hiDpi;
                    ctx.shadowOffsetX = (sh.ox || 0) * hiDpi;
                    ctx.shadowOffsetY = (sh.oy || 0) * hiDpi;
                    ctx.fillStyle = (baseColor && baseColor !== 'transparent') ? baseColor : (sh.color || '#000000');
                    ctx.fillText(line, w / 2, y);
                    ctx.restore();
                });
                if (strokeCol && swVal > 0) {
                    ctx.save();
                    ctx.strokeStyle = strokeCol;
                    ctx.lineWidth = swVal * 2;
                    ctx.strokeText(line, w / 2, y);
                    ctx.restore();
                }
                if (!uploadedTexRes) {
                    ctx.fillStyle = fillStyle;
                    ctx.fillText(line, w / 2, y);
                }
            });

            if (uploadedTexRes && uploadedTexRes.canvas) {
                const maskCvs = document.createElement('canvas');
                maskCvs.width = cvs.width;
                maskCvs.height = cvs.height;
                const mCtx = maskCvs.getContext('2d');
                mCtx.scale(hiDpi, hiDpi);
                mCtx.font = fontCss;
                mCtx.textAlign = 'center';
                mCtx.textBaseline = 'middle';
                mCtx.fillStyle = '#000000';
                lines.forEach((line, i) => {
                    const y = pad + (i + 0.5) * lineH;
                    mCtx.fillText(line, w / 2, y);
                });
                mCtx.save();
                mCtx.globalCompositeOperation = 'source-in';
                const tw = Math.max(1, uploadedTexRes.canvas.width);
                const th = Math.max(1, uploadedTexRes.canvas.height);
                const imgZoom = Math.max(25, Math.min(400, parseFloat(el.dataset.customImgZoom || '100') || 100)) / 100;
                const imgOffX = (parseFloat(el.dataset.customImgX || '0') || 0) / 100;
                const imgOffY = (parseFloat(el.dataset.customImgY || '0') || 0) / 100;
                const coverScale = Math.max(w / tw, h / th) * imgZoom;
                const dw = tw * coverScale;
                const dh = th * coverScale;
                const dx = (w - dw) / 2 + imgOffX * w;
                const dy = (h - dh) / 2 + imgOffY * h;
                mCtx.drawImage(uploadedTexRes.canvas, dx, dy, dw, dh);
                mCtx.restore();
                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.drawImage(maskCvs, 0, 0);
                ctx.restore();
                if (strokeCol && swVal > 0) {
                    lines.forEach((line, i) => {
                        const y = pad + (i + 0.5) * lineH;
                        ctx.save();
                        ctx.strokeStyle = strokeCol;
                        ctx.lineWidth = swVal * 2;
                        ctx.strokeText(line, w / 2, y);
                        ctx.restore();
                    });
                }
            }
            return { canvas: cvs, width: w, height: h, hiDpi: hiDpi };
        },
        setWarpShape: function(shape) {
            const validShape = ['arch', 'wave', 'flag', 'bulge'].includes(shape) ? shape : 'arch';
            const tabs = document.getElementById('txtWarpShapeTabs');
            if (tabs) {
                tabs.querySelectorAll('.typo-cat-btn').forEach(b => {
                    b.classList.toggle('active', b.dataset.warpShape === validShape);
                });
            }
            const el = _getActive2DTextEl();
            if (!el) {
                const el3d = _getActive3DTextEl();
                if (!el3d) return;
                el3d.warpShape = validShape;
                if (!el3d.warpCurve && !el3d.warpTaper && !el3d.warpSkew) {
                    el3d.warpCurve = 35;
                    _updateSliderUI(35, 0, 0, validShape);
                }
                _schedule3DWarpRefresh(el3d);
                if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                return;
            }
            el.dataset.warpShape = validShape;
            const curCurve = parseInt(el.dataset.warpCurve || '0', 10) || 0;
            const curTaper = parseInt(el.dataset.warpTaper || '0', 10) || 0;
            const curSkew = parseInt(el.dataset.warpSkew || '0', 10) || 0;
            if (curCurve === 0 && curTaper === 0 && curSkew === 0) {
                el.dataset.warpCurve = '35';
                _updateSliderUI(35, 0, 0, validShape);
            }
            _renderWarpedCanvasImage(el);
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        },

        setWarpParam: function(param, rawVal) {
            const el = _getActive2DTextEl();
            const val = parseInt(rawVal, 10) || 0;
            const valMap = { curve: 'txtWarpCurveVal', taper: 'txtWarpTaperVal', skew: 'txtWarpSkewVal' };
            const unitMap = { curve: '', taper: '', skew: '°' };
            const lbl = document.getElementById(valMap[param]);
            if (lbl) lbl.textContent = String(val) + (unitMap[param] || '');

            if (!el) {
                const el3d = _getActive3DTextEl();
                if (!el3d) return;
                if (param === 'curve') el3d.warpCurve = val;
                if (param === 'taper') el3d.warpTaper = val;
                if (param === 'skew') el3d.warpSkew = val;
                _schedule3DWarpRefresh(el3d);
                if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                return;
            }
            if (param === 'curve') el.dataset.warpCurve = String(val);
            if (param === 'taper') el.dataset.warpTaper = String(val);
            if (param === 'skew') el.dataset.warpSkew = String(val);

            _renderWarpedCanvasImage(el);
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        },

        resetWarp: function() {
            const el = _getActive2DTextEl();
            _updateSliderUI(0, 0, 0, 'arch');
            const pmGroup = document.getElementById('photoMaskSlidersGroup');
            if (pmGroup) pmGroup.style.display = 'none';
            if (window.TextFreeCorner && typeof window.TextFreeCorner.clearForElement === 'function') {
                window.TextFreeCorner.clearForElement(el);
            }
            if (!el) {
                const el3d = _getActive3DTextEl();
                if (!el3d) return;
                el3d.warpCurve = 0;
                el3d.warpTaper = 0;
                el3d.warpSkew = 0;
                el3d.warpShape = 'arch';
                el3d.freeMeshWarp = null;
                _schedule3DWarpRefresh(el3d);
                if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                return;
            }
            el.dataset.warpCurve = '0';
            el.dataset.warpTaper = '0';
            el.dataset.warpSkew = '0';
            delete el.dataset.warpShape;
            _restorePlainTextElement(el);
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        },

        refreshElement: function(el) {
            if (!el || !el.dataset) return;
            const hasWarpVals = !!(parseFloat(el.dataset.warpCurve || '0') || parseFloat(el.dataset.warpTaper || '0') || parseFloat(el.dataset.warpSkew || '0'));
            if (el.dataset.textWarpActive !== 'true' && !hasWarpVals) return;
            _rerenderByMode(el);
        },

        fitTextToPath: function() {
            const paths = (typeof window.drawPaths !== 'undefined' && Array.isArray(window.drawPaths))
                ? window.drawPaths
                : (typeof drawPaths !== 'undefined' && Array.isArray(drawPaths) ? drawPaths : []);
            if (!paths.length) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('Önce Çizim sekmesinden bir yol veya sınır çizgisi çizin.', 'warning');
                }
                return;
            }
            const pathObj = paths[paths.length - 1];
            const pts = _sampleDrawPathPoints(pathObj);
            if (pts.length < 2) return;

            let minX = Infinity, minY = Infinity;
            pts.forEach(p => {
                if (p.x < minX) minX = p.x;
                if (p.y < minY) minY = p.y;
            });
            const relPts = pts.map(p => ({ x: Math.round(p.x - minX), y: Math.round(p.y - minY) }));

            let el = _getActive2DTextEl();
            if (!el && typeof window.addCustomTextOnly === 'function') {
                el = window.addCustomTextOnly('ANAYOLA CEPHELİ PARSEL');
            }
            if (!el) return;
            if (!el.dataset.rawText || el.dataset.textWarpActive !== 'true') {
                const txt = _extractRawText(el);
                if (txt) el.dataset.rawText = txt;
            }
            const fontSize = parseFloat(el.style.fontSize) || 44;
            const pad = Math.round(fontSize * 1.15);
            el.style.left = Math.max(0, Math.round(minX - pad)) + 'px';
            el.style.top = Math.max(0, Math.round(minY - pad)) + 'px';
            el.dataset.warpPathPoints = JSON.stringify(relPts);

            _renderPathTextImage(el, relPts);
            if (typeof window.recordHistory === 'function') window.recordHistory('Yazı yola oturtuldu');
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        },

        applyCircularSeal: function() {
            let el = _getActive2DTextEl();
            if (!el && typeof window.addCustomTextOnly === 'function') {
                el = window.addCustomTextOnly('ONAYLI PORTFÖY • İMARLI MÜSTAKİL PARSEL');
            }
            if (!el) return;
            if (!el.dataset.rawText || el.dataset.textWarpActive !== 'true') {
                const txt = _extractRawText(el);
                if (txt) el.dataset.rawText = txt;
            }
            _renderCircleSealImage(el);
            if (typeof window.recordHistory === 'function') window.recordHistory('Dairesel mühür yazı uygulandı');
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        },

        applyPhotoInText: function() {
            let el = _getActive2DTextEl();
            if (!el && typeof window.addCustomTextOnly === 'function') {
                el = window.addCustomTextOnly('LÜKS YAŞAM');
            }
            if (!el) return;
            if (!el.dataset.rawText || el.dataset.textWarpActive !== 'true') {
                const txt = _extractRawText(el);
                if (txt) el.dataset.rawText = txt;
            }
            const pmGroup = document.getElementById('photoMaskSlidersGroup');
            if (pmGroup) pmGroup.style.display = 'block';
            _renderPhotoInTextImage(el);
            if (typeof window.recordHistory === 'function') window.recordHistory('Harf içi fotoğraf maskesi uygulandı');
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        },

        syncFromElement: function(el) {
            const eng = window.ThreeDEngine;
            const sunBtn = document.getElementById('btnText3DSunToggle');
            if (sunBtn && eng && typeof eng.isSunGizmoVisible === 'function') {
                sunBtn.classList.toggle('active', !!eng.isSunGizmoVisible());
            }
            const shadowBtn = document.getElementById('btnText3DShadowToggle');
            if (shadowBtn && eng && eng.state) {
                shadowBtn.classList.toggle('active', (parseFloat(eng.state.shadowOpacity) || 0) > 0.005);
            }
            const pmGroup = document.getElementById('photoMaskSlidersGroup');
            if (pmGroup) {
                pmGroup.style.display = (el && el.dataset && el.dataset.textWarpMode === 'photomask') ? 'block' : 'none';
            }
            _syncCustomFillUI(el);
            if (window.TextShapeWrap && typeof window.TextShapeWrap.syncUI === 'function') {
                window.TextShapeWrap.syncUI(el && el.dataset ? null : el);
            }
            if (!el) {
                _updateSliderUI(0, 0, 0, 'arch');
                return;
            }
            if (el.dataset) {
                _updateSliderUI(
                    parseInt(el.dataset.warpCurve || '0', 10) || 0,
                    parseInt(el.dataset.warpTaper || '0', 10) || 0,
                    parseInt(el.dataset.warpSkew || '0', 10) || 0,
                    el.dataset.warpShape || 'arch'
                );
                return;
            }
            _updateSliderUI(
                parseInt(el.warpCurve || '0', 10) || 0,
                parseInt(el.warpTaper || '0', 10) || 0,
                parseInt(el.warpSkew || '0', 10) || 0,
                el.warpShape || 'arch'
            );
        },

        setCustomFillMode: function(mode) {
            const validMode = ['solid', 'gradient', 'striped', 'halftone', 'blueprint', 'texture'].includes(mode) ? mode : 'gradient';
            const tabs = document.getElementById('customTextFillTabs');
            if (tabs) {
                tabs.querySelectorAll('.typo-cat-btn').forEach(b => {
                    b.classList.toggle('active', b.dataset.fillMode === validMode);
                });
            }
            const texBox = document.getElementById('customFillTextureSection');
            if (texBox) texBox.style.display = (validMode === 'texture') ? 'block' : 'none';
            this.applyCustomFillFromUI();
        },

        applyCustomFillFromUI: function() {
            const tabs = document.getElementById('customTextFillTabs');
            const activeTab = tabs ? tabs.querySelector('.typo-cat-btn.active') : null;
            const mode = (activeTab && activeTab.dataset.fillMode) ? activeTab.dataset.fillMode : 'gradient';
            const c1 = (document.getElementById('customTextFillC1')?.value) || '#fde047';
            const c2 = (document.getElementById('customTextFillC2')?.value) || '#d97706';
            const strokeC = (document.getElementById('customTextStrokeC')?.value) || '#0f172a';
            const angle = parseFloat(document.getElementById('customTextFillAngle')?.value || '135') || 135;
            const strokeW = parseFloat(document.getElementById('customTextStrokeW')?.value || '0') || 0;

            const angleVal = document.getElementById('customTextFillAngleVal');
            if (angleVal) angleVal.textContent = Math.round(angle) + '°';
            const swVal = document.getElementById('customTextStrokeWVal');
            if (swVal) swVal.textContent = strokeW + 'px';

            const el2d = _getActive2DTextEl();
            if (el2d) {
                // Önceki hazır stilin gölge ve dış çizgi efektlerini silmeden devral
                const prevStyleKey = el2d.dataset.typographyStyle;
                const prevDef = (window.TYPO_STYLE_DEFS && prevStyleKey) ? window.TYPO_STYLE_DEFS[prevStyleKey] : null;
                if (prevDef) {
                    if (!el2d.dataset.preWarpTextShadow && prevDef.textShadow) {
                        el2d.dataset.preWarpTextShadow = prevDef.textShadow;
                    }
                    if (!el2d.dataset.preWarpStroke) {
                        if (prevDef.webkitTextStroke) el2d.dataset.preWarpStroke = prevDef.webkitTextStroke;
                        else if (prevDef.strokeWidth > 0 && prevDef.strokeColor) el2d.dataset.preWarpStroke = `${prevDef.strokeWidth}px ${prevDef.strokeColor}`;
                    }
                }
                const keptShadow = el2d.dataset.preWarpTextShadow || (el2d.style.textShadow && el2d.style.textShadow !== 'none' ? el2d.style.textShadow : '');
                if (keptShadow && !el2d.dataset.preWarpTextShadow) el2d.dataset.preWarpTextShadow = keptShadow;
                const keptFilter = el2d.dataset.preWarpFilter || (el2d.style.filter && el2d.style.filter !== 'none' ? el2d.style.filter : '');
                if (keptFilter && !el2d.dataset.preWarpFilter) el2d.dataset.preWarpFilter = keptFilter;

                delete el2d.dataset.typographyStyle;
                // Önceki 2D hazır stil sınıflarını (.typo-gold vb.) ve varsa Saber neonunu temizle
                Array.from(el2d.classList).forEach(cls => {
                    if (cls.startsWith('typo-')) el2d.classList.remove(cls);
                });
                const presetGrid = document.getElementById('tabFontTypoPresets');
                if (presetGrid) presetGrid.querySelectorAll('.btn-action.active').forEach(b => b.classList.remove('active'));
                if (el2d.dataset.saberActive === 'true') {
                    el2d.dataset.saberActive = 'false';
                    el2d.classList.remove('neon-box-active', 'neon-text-active');
                    if (window.SaberEngine && typeof window.SaberEngine.removeTextSaber === 'function') {
                        window.SaberEngine.removeTextSaber(el2d.id || el2d.dataset.saberElId);
                    }
                }

                el2d.dataset.customFillMode = mode;
                el2d.dataset.customFillC1 = c1;
                el2d.dataset.customFillC2 = c2;
                el2d.dataset.customFillAngle = String(angle);
                el2d.dataset.customStrokeColor = strokeC;
                el2d.dataset.customStrokeWidth = String(strokeW);
                el2d.dataset.preWarpColor = c1;
                if (strokeW > 0 || !el2d.dataset.preWarpStroke) {
                    el2d.dataset.preWarpStroke = strokeW > 0 ? `${strokeW}px ${strokeC}` : '';
                }

                if (el2d.dataset.textWarpActive === 'true') {
                    _rerenderByMode(el2d);
                } else {
                    if (keptShadow) {
                        el2d.style.setProperty('text-shadow', keptShadow, 'important');
                    } else {
                        el2d.style.setProperty('text-shadow', 'none', 'important');
                    }
                    if (keptFilter) {
                        el2d.style.setProperty('filter', keptFilter, 'important');
                    } else {
                        el2d.style.setProperty('filter', 'none', 'important');
                    }
                    const effStrokeCss = strokeW > 0 ? `${strokeW}px ${strokeC}` : (el2d.dataset.preWarpStroke || '0px transparent');
                    el2d.style.setProperty('-webkit-text-stroke', effStrokeCss, 'important');
                    if (mode === 'solid') {
                        delete el2d.dataset.typoFill;
                        el2d.style.removeProperty('background-image');
                        el2d.style.removeProperty('background-size');
                        el2d.style.removeProperty('background-repeat');
                        el2d.style.removeProperty('background-position');
                        el2d.style.setProperty('background-color', 'transparent', 'important');
                        el2d.style.setProperty('-webkit-background-clip', 'border-box', 'important');
                        el2d.style.setProperty('background-clip', 'border-box', 'important');
                        el2d.style.setProperty('-webkit-text-fill-color', c1, 'important');
                        el2d.style.setProperty('color', c1, 'important');
                    } else if (mode === 'texture' && window.TextFillTextures) {
                        const texKey = el2d.dataset.customTextureKey || 'marble';
                        const customImg = el2d.dataset.customTextureImage || '';
                        if (!customImg && !el2d.dataset.customTextureKey) el2d.dataset.customTextureKey = texKey;
                        const texRes = window.TextFillTextures.resolveFillSource({
                            textureKey: texKey,
                            customImageDataUrl: customImg,
                            c1,
                            c2
                        }, () => this.applyCustomFillFromUI());
                        if (texRes && texRes.dataUrl) {
                            el2d.dataset.typoFill = 'true';
                            el2d.style.setProperty('background-color', 'transparent', 'important');
                            el2d.style.setProperty('background-image', `url("${texRes.dataUrl}")`, 'important');
                            if (texRes.isUploadedImage && texRes.canvas) {
                                const ew = Math.max(40, el2d.offsetWidth || 240);
                                const eh = Math.max(40, el2d.offsetHeight || 80);
                                const ir = (texRes.canvas.width || 1) / (texRes.canvas.height || 1);
                                const er = ew / eh;
                                const zoomPct = Math.max(25, Math.min(400, parseFloat(el2d.dataset.customImgZoom || '100') || 100));
                                const ox = 50 + (parseFloat(el2d.dataset.customImgX || '0') || 0);
                                const oy = 50 + (parseFloat(el2d.dataset.customImgY || '0') || 0);
                                if (Math.abs(zoomPct - 100) < 1) {
                                    el2d.style.setProperty('background-size', 'cover', 'important');
                                } else {
                                    const sizeVal = (ir > er) ? `auto ${Math.round(zoomPct)}%` : `${Math.round(zoomPct)}% auto`;
                                    el2d.style.setProperty('background-size', sizeVal, 'important');
                                }
                                el2d.style.setProperty('background-position', `${ox}% ${oy}%`, 'important');
                                el2d.style.setProperty('background-repeat', 'no-repeat', 'important');
                            } else {
                                el2d.style.setProperty('background-size', '160px 160px', 'important');
                                el2d.style.setProperty('background-position', 'center', 'important');
                                el2d.style.setProperty('background-repeat', 'repeat', 'important');
                            }
                            el2d.style.setProperty('-webkit-background-clip', 'text', 'important');
                            el2d.style.setProperty('background-clip', 'text', 'important');
                            el2d.style.setProperty('-webkit-text-fill-color', 'transparent', 'important');
                            el2d.style.setProperty('color', 'transparent', 'important');
                        }
                    } else {
                        let bgImg = '';
                        let bgSize = '';
                        if (mode === 'striped') {
                            bgImg = `repeating-linear-gradient(135deg, ${c1} 0px, ${c1} 6px, ${c2} 6px, ${c2} 12px)`;
                        } else if (mode === 'halftone') {
                            bgImg = `radial-gradient(#fffbeb 2.2px, transparent 2.2px), linear-gradient(180deg, ${c1} 0%, ${c2} 100%)`;
                            bgSize = '9px 9px, 100% 100%';
                        } else if (mode === 'blueprint') {
                            bgImg = `linear-gradient(rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(180deg, ${c1} 0%, ${c2} 100%)`;
                            bgSize = '10px 10px, 10px 10px, 100% 100%';
                        } else {
                            bgImg = `linear-gradient(${angle}deg, ${c1} 0%, ${c2} 100%)`;
                        }
                        el2d.dataset.typoFill = 'true';
                        el2d.style.setProperty('background-color', 'transparent', 'important');
                        el2d.style.setProperty('background-image', bgImg, 'important');
                        el2d.style.removeProperty('background-repeat');
                        el2d.style.removeProperty('background-position');
                        if (bgSize) el2d.style.setProperty('background-size', bgSize, 'important');
                        else el2d.style.removeProperty('background-size');
                        el2d.style.setProperty('-webkit-background-clip', 'text', 'important');
                        el2d.style.setProperty('background-clip', 'text', 'important');
                        el2d.style.setProperty('-webkit-text-fill-color', 'transparent', 'important');
                        el2d.style.setProperty('color', 'transparent', 'important');
                    }
                }
                if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                return;
            }

            const el3d = _getActive3DTextEl();
            const eng = window.ThreeDEngine;
            if (el3d && eng) {
                const prevFill = el3d.customFill || {};
                el3d.customFill = (mode === 'solid')
                    ? null
                    : {
                        mode,
                        c1,
                        c2,
                        angle,
                        textureKey: mode === 'texture' ? (prevFill.textureKey || 'marble') : '',
                        imageDataUrl: mode === 'texture' ? (prevFill.imageDataUrl || '') : ''
                    };
                el3d.frontColor = c1;
                el3d.text3DColor = c1;
                if (strokeW > 0) el3d.sideColor = strokeC;
                el3d.useGradient = (mode !== 'solid');
                el3d._userHasChangedColor = true;
                if (eng.state) {
                    eng.state.frontColor = el3d.frontColor;
                    eng.state.text3DColor = el3d.text3DColor;
                    eng.state.sideColor = el3d.sideColor;
                    eng.state.useGradient = el3d.useGradient;
                }
                if (typeof eng.recreateContentMeshes === 'function') eng.recreateContentMeshes(el3d);
                if (typeof eng.syncControlsUI === 'function') eng.syncControlsUI();
                if (typeof eng.requestRender === 'function') eng.requestRender();
                if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
            }
        },

        resetCustomFill: function() {
            const el2d = _getActive2DTextEl();
            if (el2d) {
                if (typeof window.applyTypographyStyle === 'function') {
                    window.applyTypographyStyle('clean', el2d);
                }
                _syncCustomFillUI(el2d);
                return;
            }
            const el3d = _getActive3DTextEl();
            if (el3d) {
                el3d.customFill = null;
                this.apply2DStyleToActive3D('clean');
                _syncCustomFillUI(el3d);
            }
        },

        apply2DStyleToActive3D: function(styleKey, styleDef) {
            const el3d = _getActive3DTextEl();
            const eng = window.ThreeDEngine;
            if (!el3d || !eng) return false;
            el3d.customFill = null;
            if (styleKey === 'clean') {
                Object.assign(el3d, {
                    frontColor: '#ffffff',
                    sideColor: '#334155',
                    text3DColor: '#ffffff',
                    useGradient: false,
                    metalness: 0.35,
                    roughness: 0.35,
                    emissiveColor: '#000000',
                    emissiveIntensity: 0,
                    neonFrontIntensity: 0,
                    neonEdgeGlow: false,
                    neonEdgeIntensity: 0
                });
            } else if (BRIDGE_2D_TO_3D[styleKey]) {
                const bridge = BRIDGE_2D_TO_3D[styleKey];
                Object.assign(el3d, {
                    frontColor: bridge.frontColor || el3d.frontColor,
                    sideColor: bridge.sideColor || el3d.sideColor,
                    text3DColor: bridge.text3DColor || bridge.frontColor || el3d.text3DColor,
                    useGradient: !!bridge.useGradient,
                    metalness: bridge.metalness !== undefined ? bridge.metalness : 0.35,
                    roughness: bridge.roughness !== undefined ? bridge.roughness : 0.30,
                    emissiveColor: bridge.emissiveColor || '#000000',
                    emissiveIntensity: bridge.emissiveIntensity !== undefined ? bridge.emissiveIntensity : 0,
                    neonFrontIntensity: bridge.neonFrontIntensity !== undefined ? bridge.neonFrontIntensity : 0,
                    neonEdgeGlow: !!bridge.neonEdgeGlow,
                    neonEdgeIntensity: bridge.neonEdgeIntensity !== undefined ? bridge.neonEdgeIntensity : 0,
                    neonColor: bridge.neonColor || el3d.neonColor
                });
            } else if (styleDef) {
                const col = (styleDef.color && styleDef.color !== 'transparent')
                    ? styleDef.color
                    : (Array.isArray(styleDef.stops) && styleDef.stops[0] ? styleDef.stops[0][1] : '#ffffff');
                Object.assign(el3d, {
                    frontColor: col,
                    text3DColor: col,
                    useGradient: !!styleDef.isFill,
                    emissiveColor: '#000000',
                    emissiveIntensity: 0,
                    neonFrontIntensity: 0,
                    neonEdgeGlow: false,
                    neonEdgeIntensity: 0
                });
            }
            el3d._userHasChangedColor = true;
            if (eng.state) {
                Object.assign(eng.state, {
                    frontColor: el3d.frontColor,
                    sideColor: el3d.sideColor,
                    text3DColor: el3d.text3DColor,
                    useGradient: el3d.useGradient,
                    metalness: el3d.metalness,
                    roughness: el3d.roughness,
                    emissiveColor: el3d.emissiveColor,
                    emissiveIntensity: el3d.emissiveIntensity,
                    neonFrontIntensity: el3d.neonFrontIntensity,
                    neonEdgeGlow: el3d.neonEdgeGlow,
                    neonEdgeIntensity: el3d.neonEdgeIntensity
                });
            }
            if (typeof eng.recreateContentMeshes === 'function') eng.recreateContentMeshes(el3d);
            if (typeof eng.syncControlsUI === 'function') eng.syncControlsUI();
            if (typeof eng.requestRender === 'function') eng.requestRender();
            return true;
        },

        toggle3DSun: async function() {
            const eng = await _ensure3DReady();
            if (!eng) return;
            const active2D = _getActive2DTextEl();
            const is3DReady = typeof eng.isActive === 'function' && eng.isActive() && eng.getActiveElement && eng.getActiveElement();
            if (!is3DReady && active2D) {
                await eng.convert2DBadgeTo3D(active2D, { flat3D: true, depth: 0, forceGizmo: true, showPanel: false });
            }
            if (typeof eng.toggleSunGizmo === 'function') {
                const nextVis = eng.toggleSunGizmo();
                const sunBtn = document.getElementById('btnText3DSunToggle');
                if (sunBtn) sunBtn.classList.toggle('active', !!nextVis);
            }
        },

        toggle3DShadow: async function() {
            const eng = await _ensure3DReady();
            if (!eng) return;
            const active2D = _getActive2DTextEl();
            const is3DReady = typeof eng.isActive === 'function' && eng.isActive() && eng.getActiveElement && eng.getActiveElement();
            if (!is3DReady && active2D) {
                await eng.convert2DBadgeTo3D(active2D, { flat3D: true, depth: 0, forceGizmo: true, showPanel: false });
            }
            if (typeof eng.toggleGroundShadow === 'function') {
                const nextOn = eng.toggleGroundShadow();
                const shadowBtn = document.getElementById('btnText3DShadowToggle');
                if (shadowBtn) shadowBtn.classList.toggle('active', !!nextOn);
            }
        },

        editWarpedText: async function(el) {
            if (!el) return;
            el.contentEditable = 'false';
            delete el.dataset.editingText;
            el.style.cursor = '';
            const current = el.dataset.rawText || 'SERBEST YAZI';
            let nextText = null;
            if (typeof Swal !== 'undefined') {
                const res = await Swal.fire({
                    title: 'Yazıyı Düzenle',
                    input: 'textarea',
                    inputValue: current,
                    showCancelButton: true,
                    confirmButtonText: 'Uygula',
                    cancelButtonText: 'İptal'
                });
                if (res && res.isConfirmed) nextText = res.value;
            } else {
                nextText = window.prompt('Yazıyı düzenleyin:', current);
            }
            if (nextText !== null && String(nextText).trim() !== '') {
                el.dataset.rawText = String(nextText).trim();
                el._preserveFreeMeshShapeOnce = true;
                delete el._freeQuadSrc;
                _rerenderByMode(el);
                if (typeof window.recordHistory === 'function') window.recordHistory('Kavisli yazı güncellendi');
                if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
            }
        },

        apply3DMaterialPreset: async function(presetKey) {
            const preset = MATERIAL_PRESETS_3D[presetKey];
            if (!preset) return;
            const eng = await _ensure3DReady();
            if (!eng) return;

            const active2D = _getActive2DTextEl();
            const is3DSelected = typeof eng.isSelected === 'function' && eng.isSelected() && typeof eng.getActiveElement === 'function' && !!eng.getActiveElement();

            if (active2D && !is3DSelected) {
                Array.from(active2D.classList).forEach(cls => {
                    if (cls.startsWith('typo-')) active2D.classList.remove(cls);
                });
                await eng.convert2DBadgeTo3D(active2D, Object.assign({
                    flat3D: false,
                    forceGizmo: true,
                    showPanel: false
                }, preset));
                return;
            }

            if (is3DSelected) {
                const el3d = eng.getActiveElement();
                el3d.customFill = null;
                Object.assign(el3d, preset);
                el3d._userHasChangedColor = true;
                if (eng.state) Object.assign(eng.state, preset);
                if (typeof eng.recreateContentMeshes === 'function') eng.recreateContentMeshes();
                if (typeof eng.syncControlsUI === 'function') eng.syncControlsUI();
                if (typeof eng.requestRender === 'function') eng.requestRender();
                return;
            }

            if (typeof eng.add3DText === 'function') {
                await eng.add3DText('LÜKS PORTFÖY', Object.assign({ showPanel: false }, preset));
            }
        },

        toggleGizmo: async function() {
            const eng = await _ensure3DReady();
            if (!eng) return;
            let active2D = _getActive2DTextEl();
            const hasActive3D = typeof eng.getActiveElement === 'function' && !!eng.getActiveElement();
            if (!active2D && !(typeof eng.isActive === 'function' && eng.isActive() && hasActive3D)) {
                const textEls = document.querySelectorAll('#canvas-container .canvas-el.custom-text-el, #canvas-container .canvas-el.custom-text-box, #canvas-container .neon-text-el, #canvas-container .editable-text');
                if (textEls.length > 0) active2D = textEls[textEls.length - 1];
            }
            if (active2D) {
                await eng.convert2DBadgeTo3D(active2D, { flat3D: true, depth: 0, forceGizmo: true, showPanel: false });
                return;
            }
            if (hasActive3D && typeof eng.isSelected === 'function' && !eng.isSelected() && typeof eng.setSelected === 'function') {
                eng.setSelected(true, { silent: true, openPanel: false });
            }
            if (typeof eng.toggleGizmo === 'function') {
                const pinOn = !!(eng.state && eng.state.cornerPinActive);
                const gizOn = typeof eng.isGizmoActive === 'function' ? eng.isGizmoActive() : false;
                eng.toggleGizmo(pinOn || !gizOn ? true : false);
            }
        },

        toggleCornerPin: async function() {
            const eng = await _ensure3DReady();
            if (!eng) return;
            if (window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
                window.CanvasEmptyState.dismiss();
            } else {
                const es = document.getElementById('canvasEmptyState');
                if (es) { es.classList.add('is-hidden'); es.style.display = 'none'; }
            }
            let active2D = _getActive2DTextEl();
            const hasActive3D = typeof eng.isActive === 'function' && eng.isActive() && typeof eng.getActiveElement === 'function' && !!eng.getActiveElement();
            if (!active2D && !hasActive3D) {
                const textEls = document.querySelectorAll('#canvas-container .canvas-el.custom-text-el, #canvas-container .canvas-el.custom-text-box, #canvas-container .neon-text-el, #canvas-container .editable-text');
                if (textEls.length > 0) active2D = textEls[textEls.length - 1];
            }
            if (active2D) {
                await eng.convert2DBadgeTo3D(active2D, { flat3D: true, depth: 0, forceGizmo: false, showPanel: false });
            } else if (!hasActive3D) {
                if (typeof eng.add3DText === 'function') {
                    await eng.add3DText('SERBEST YAZI', { depth: 3, showPanel: false, frontColor: '#0f172a', sideColor: '#334155' });
                } else if (typeof eng.openStudio === 'function') {
                    await eng.openStudio(true, false, false);
                }
            } else if (typeof eng.isSelected === 'function' && !eng.isSelected() && typeof eng.setSelected === 'function') {
                eng.setSelected(true, { silent: true, openPanel: false });
            }
            if (typeof eng.toggleCornerPin === 'function') {
                eng.toggleCornerPin(true);
            }
        },

        addTypoPairBlock: function(pairKey) {
            const pair = TYPO_PAIRS[pairKey] || TYPO_PAIRS.manset;
            if (typeof window.addCustomTextOnly !== 'function') return;

            const cContainer = document.getElementById('canvas-container');
            const cW = (cContainer && parseFloat(cContainer.style.width)) || 1920;
            const cH = (cContainer && parseFloat(cContainer.style.height)) || 1080;
            const centerY = Math.round(cH * 0.42);

            const elEye = window.addCustomTextOnly(pair.eyebrow);
            if (elEye) {
                elEye.style.fontFamily = pair.bodyFont;
                elEye.style.fontSize = Math.max(20, Math.round(cW * 0.014)) + 'px';
                elEye.style.fontWeight = '700';
                elEye.style.letterSpacing = '4px';
                elEye.style.color = '#fbbf24';
                elEye.style.top = Math.max(24, centerY - 58) + 'px';
            }

            const elTitle = window.addCustomTextOnly(pair.title);
            if (elTitle) {
                elTitle.style.fontFamily = pair.titleFont;
                elTitle.style.fontSize = Math.max(52, Math.round(cW * 0.044)) + 'px';
                elTitle.style.fontWeight = pair.titleWeight;
                elTitle.style.top = centerY + 'px';
            }

            const elMeta = window.addCustomTextOnly(pair.meta);
            if (elMeta) {
                const hasBgPhoto = (typeof window.hasImageOnCanvas === 'function') ? window.hasImageOnCanvas() : false;
                elMeta.style.fontFamily = pair.bodyFont;
                elMeta.style.fontSize = Math.max(24, Math.round(cW * 0.017)) + 'px';
                elMeta.style.fontWeight = '600';
                elMeta.style.color = hasBgPhoto ? '#e2e8f0' : '#334155';
                elMeta.style.top = Math.min(cH - 80, centerY + Math.round(cW * 0.056)) + 'px';
            }

            if (typeof window.recordHistory === 'function') window.recordHistory('Tipografi bloğu eklendi');
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        }
    };

    window.TextProTools = TextProTools;

    window.addEventListener('DOMContentLoaded', () => {
        _ensureThreeDBridgeHook();
        const cc = document.getElementById('canvas-container');
        if (cc) {
            cc.addEventListener('click', (e) => {
                const el = e.target.closest('.canvas-el');
                TextProTools.syncFromElement(el);
            });
        }
    });
})(window);
