/**
 * Emlak Stüdyom - 3D Model Çoklu Renk, GLSL Fotoğraf Renk Derecelendirme & PBR Yüzey Yöneticisi
 * modules/three-d-model-colors.js
 *
 * - Yüklenen GLB / GLTF 3D modellerin parça ve materyallerini otomatik analiz eder.
 * - Gerçek GPU GLSL Shader (onBeforeCompile) ile:
 *   • glTF 2.0 sRGB Gamma düzeltmesi (doğrusal kararma sorununu giderir)
 *   • EV Pozlama + Filmic Soft-Clip (highlights yanmasını önler)
 *   • Luminance tabanlı HDR Gölgeler & Açık Alanlar (düz sahte parlama yerine gerçek derinlik)
 *   • S-Eğrisi Kontrast, Doygunluk ve Kelvin Renk Sıcaklığı
 * - Gerçek Three.js PBR Yüzey Matlığı, Metalik Yansıma ve İç Gölgeleme kontrolü.
 */

(function(window) {
    'use strict';

    const DEFAULT_SETTINGS = {
        exposure: 0,
        shadows: 25,
        highlights: 0,
        contrast: 8,
        saturation: 0,
        warmth: 0,
        roughness: null,
        metalness: null,
        selfShadow: false
    };

    const PART_NAME_RULES = [
        { re: /body|paint|car|chassis|kaporta|shell|exterior|hull|kabuk|govde/i, label: 'Gövde' },
        { re: /glass|window|windshield|windscreen|visor|cam/i, label: 'Cam' },
        { re: /tire|tyre|rubber|lastik/i, label: 'Lastik' },
        { re: /wheel|rim|alloy|hub|jant|teker/i, label: 'Jant' },
        { re: /headlight|taillight|light|lamp|far|stop|signal|sinyal/i, label: 'Far' },
        { re: /chrome|krom|steel|metal|silver|alu|exhaust|egzoz/i, label: 'Krom' },
        { re: /interior|seat|cabin|dash|steer|koltuk|direksiyon/i, label: 'İç Mekan' },
        { re: /bumper|grille|grill|tampon|izgara/i, label: 'Tampon' },
        { re: /mirror|ayna/i, label: 'Ayna' },
        { re: /roof|tavan|cati/i, label: 'Çatı' },
        { re: /wall|brick|facade|duvar|cephe/i, label: 'Duvar' },
        { re: /door|kapi/i, label: 'Kapı' },
        { re: /wood|ahsap|timber/i, label: 'Ahşap' },
        { re: /trim|plastic|plastik|frame|cerceve|spoiler/i, label: 'Detay' }
    ];

    const PHOTO_SHADER_PARS = /* glsl */`
uniform float uModelExposure;
uniform float uModelShadows;
uniform float uModelHighlights;
uniform float uModelContrast;
uniform float uModelSaturation;
uniform float uModelWarmth;
uniform float uModelSrgb;

vec3 emlakModelPhotoGrade(vec3 linCol) {
    vec3 rgb = max(linCol, vec3(0.0));

    // 1. Lineer uzayda gerçek EV Pozlama + Filmic Soft-Clip
    if (abs(uModelExposure) > 0.001) {
        float evScale = pow(2.0, uModelExposure);
        rgb *= evScale;
        if (uModelExposure > 0.0) {
            float shoulder = clamp(uModelExposure * 0.22, 0.0, 0.45);
            rgb = rgb / (1.0 + rgb * shoulder);
        }
    }

    // 2. Doğru glTF sRGB Gamma dönüşümü (karanlık lineer sıkışmayı önler)
    if (uModelSrgb > 0.5) {
        rgb = pow(max(rgb, vec3(0.0)), vec3(1.0 / 2.2));
    }
    rgb = clamp(rgb, 0.0, 1.0);

    // 3. Luminance tabanlı HDR Gölgeler & Açık Alanlar
    float lum = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
    if (abs(uModelShadows) > 0.001) {
        float wShad = pow(1.0 - lum, 2.0);
        if (uModelShadows > 0.0) {
            float sExp = 1.0 / (1.0 + uModelShadows * 1.35 * wShad);
            rgb = pow(max(rgb, vec3(0.0001)), vec3(sExp));
        } else {
            float sExp = 1.0 + (-uModelShadows) * 0.9 * wShad;
            rgb = pow(max(rgb, vec3(0.0001)), vec3(sExp));
        }
    }
    if (abs(uModelHighlights) > 0.001) {
        float lumH = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
        float wHigh = pow(lumH, 1.8);
        if (uModelHighlights < 0.0) {
            float hComp = -uModelHighlights;
            rgb = rgb / (1.0 + rgb * hComp * wHigh * 0.85);
        } else {
            rgb = mix(rgb, 1.0 - pow(max(1.0 - rgb, vec3(0.0)), vec3(1.0 + uModelHighlights * 1.2)), wHigh * 0.75);
        }
    }

    // 4. Algısal S-Eğrisi Kontrast
    if (abs(uModelContrast) > 0.001) {
        float cFactor = 1.0 + uModelContrast * 0.85;
        vec3 sCurve = (rgb - 0.5) * cFactor + 0.5;
        rgb = clamp(sCurve, 0.0, 1.0);
    }

    // 5. Renk Sıcaklığı (Kelvin Dengesi)
    if (abs(uModelWarmth) > 0.001) {
        rgb.r = clamp(rgb.r + uModelWarmth * 0.11, 0.0, 1.0);
        rgb.g = clamp(rgb.g + uModelWarmth * 0.02, 0.0, 1.0);
        rgb.b = clamp(rgb.b - uModelWarmth * 0.11, 0.0, 1.0);
    }

    // 6. Parlaklık Koruyucu Doygunluk
    if (abs(uModelSaturation) > 0.001) {
        float luma = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
        rgb = clamp(mix(vec3(luma), rgb, 1.0 + uModelSaturation), 0.0, 1.0);
    }

    return rgb;
}
`;

    function translatePartName(matName, meshName) {
        const candidates = [matName || '', meshName || ''];
        for (let i = 0; i < candidates.length; i++) {
            const raw = String(candidates[i]).trim();
            if (!raw) continue;
            for (let j = 0; j < PART_NAME_RULES.length; j++) {
                if (PART_NAME_RULES[j].re.test(raw)) {
                    return PART_NAME_RULES[j].label;
                }
            }
        }
        return 'Parça';
    }

    function computeMeshSizeScore(node) {
        try {
            if (!node || !node.geometry) return 0;
            if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
            const bb = node.geometry.boundingBox;
            if (!bb) return 0;
            const dx = bb.max.x - bb.min.x;
            const dy = bb.max.y - bb.min.y;
            const dz = bb.max.z - bb.min.z;
            return dx * dx + dy * dy + dz * dz;
        } catch (e) {
            return 0;
        }
    }

    function ensureMaterialOriginals(m) {
        if (!m || m._origSaved) return;
        m._origSaved = true;
        m._origColor = m.color ? m.color.clone() : new window.THREE.Color(0xffffff);
        m._origRoughness = (m.roughness !== undefined) ? m.roughness : 0.55;
        m._origMetalness = (m.metalness !== undefined) ? m.metalness : 0.1;
    }

    function ensureElementUniforms(el) {
        if (!el._photoUniforms) {
            el._photoUniforms = {
                uModelExposure: { value: DEFAULT_SETTINGS.exposure },
                uModelShadows: { value: DEFAULT_SETTINGS.shadows / 100 },
                uModelHighlights: { value: DEFAULT_SETTINGS.highlights / 100 },
                uModelContrast: { value: DEFAULT_SETTINGS.contrast / 100 },
                uModelSaturation: { value: DEFAULT_SETTINGS.saturation / 100 },
                uModelWarmth: { value: DEFAULT_SETTINGS.warmth / 100 },
                uModelSrgb: { value: 1.0 }
            };
        }
        return el._photoUniforms;
    }

    function bindPhotoShaderToMaterial(m, el) {
        if (!m || !el || m._photoShaderBoundForId === el.id) return;
        const uniforms = ensureElementUniforms(el);
        const cacheKey = 'emlak-glb-photograde-v2-' + el.id;

        m._photoShaderBoundForId = el.id;
        m.customProgramCacheKey = () => cacheKey;
        m.onBeforeCompile = (shader) => {
            shader.uniforms.uModelExposure = uniforms.uModelExposure;
            shader.uniforms.uModelShadows = uniforms.uModelShadows;
            shader.uniforms.uModelHighlights = uniforms.uModelHighlights;
            shader.uniforms.uModelContrast = uniforms.uModelContrast;
            shader.uniforms.uModelSaturation = uniforms.uModelSaturation;
            shader.uniforms.uModelWarmth = uniforms.uModelWarmth;
            shader.uniforms.uModelSrgb = uniforms.uModelSrgb;

            if (shader.fragmentShader.indexOf('emlakModelPhotoGrade') === -1) {
                shader.fragmentShader = shader.fragmentShader
                    .replace('#include <common>', '#include <common>\n' + PHOTO_SHADER_PARS)
                    .replace(
                        '#include <encodings_fragment>',
                        '#include <encodings_fragment>\n\tgl_FragColor.rgb = emlakModelPhotoGrade(gl_FragColor.rgb);'
                    );
            }
        };
        m.needsUpdate = true;
    }

    /**
     * Modelin benzersiz materyal slotlarını çıkarır ve okunabilir Türkçe etiketler üretir.
     */
    function extractSlots(el) {
        if (!el || !el.customGltfModel || typeof window.THREE === 'undefined') return [];

        const matMap = new Map();
        const orderedMats = [];

        el.customGltfModel.traverse((node) => {
            if (!node.isMesh || !node.material) return;
            const mats = Array.isArray(node.material) ? node.material : [node.material];
            const sizeScore = computeMeshSizeScore(node);
            mats.forEach((m) => {
                if (!m) return;
                ensureMaterialOriginals(m);
                if (!matMap.has(m)) {
                    const entry = {
                        material: m,
                        matName: m.name || '',
                        meshName: node.name || '',
                        sizeScore: sizeScore
                    };
                    matMap.set(m, entry);
                    orderedMats.push(entry);
                } else {
                    const existing = matMap.get(m);
                    existing.sizeScore += sizeScore;
                    if (!existing.meshName && node.name) existing.meshName = node.name;
                }
            });
        });

        const baseCounts = {};
        const rawLabels = orderedMats.map((entry) => {
            const base = (orderedMats.length === 1) ? 'Model Rengi' : translatePartName(entry.matName, entry.meshName);
            baseCounts[base] = (baseCounts[base] || 0) + 1;
            return base;
        });

        const usedCounts = {};
        const savedColors = (el.modelPartColors && typeof el.modelPartColors === 'object') ? el.modelPartColors : {};
        return orderedMats.map((entry, idx) => {
            const base = rawLabels[idx];
            let finalLabel = base;
            if (baseCounts[base] > 1) {
                usedCounts[base] = (usedCounts[base] || 0) + 1;
                finalLabel = `${base} ${usedCounts[base]}`;
            }
            const slotKey = 'slot_' + idx;
            const origHex = entry.material._origColor
                ? ('#' + entry.material._origColor.getHexString())
                : '#ffffff';
            const displayHex = savedColors[slotKey] || origHex;
            return {
                slotKey: slotKey,
                index: idx,
                label: finalLabel,
                hex: displayHex,
                origHex: origHex,
                sizeScore: entry.sizeScore,
                material: entry.material
            };
        });
    }

    function findPrimarySlot(slots) {
        if (!slots || slots.length === 0) return null;
        const bodySlot = slots.find(s => /^Gövde|^Duvar|^Model Rengi/i.test(s.label));
        if (bodySlot) return bodySlot;
        return slots.slice().sort((a, b) => b.sizeScore - a.sizeScore)[0];
    }

    function getModelSettings(el) {
        if (!el) return { ...DEFAULT_SETTINGS };
        return {
            exposure: (el.modelExposure !== undefined && el.modelExposure !== null) ? el.modelExposure : DEFAULT_SETTINGS.exposure,
            shadows: (el.modelShadows !== undefined && el.modelShadows !== null) ? el.modelShadows : DEFAULT_SETTINGS.shadows,
            highlights: (el.modelHighlights !== undefined && el.modelHighlights !== null) ? el.modelHighlights : DEFAULT_SETTINGS.highlights,
            contrast: (el.modelContrast !== undefined && el.modelContrast !== null) ? el.modelContrast : DEFAULT_SETTINGS.contrast,
            saturation: (el.modelSaturation !== undefined && el.modelSaturation !== null) ? el.modelSaturation : DEFAULT_SETTINGS.saturation,
            warmth: (el.modelWarmth !== undefined && el.modelWarmth !== null) ? el.modelWarmth : DEFAULT_SETTINGS.warmth,
            roughness: (el.modelRoughness !== undefined) ? el.modelRoughness : null,
            metalness: (el.modelMetalness !== undefined) ? el.modelMetalness : null,
            selfShadow: (el.modelSelfShadow !== undefined) ? !!el.modelSelfShadow : false
        };
    }

    /**
     * Modelin GLSL fotoğrafik renk derecelendirme uniform'larını ve gerçek PBR yüzey özelliklerini uygular.
     */
    function applyAppearance(el) {
        if (!el || !el.customGltfModel || typeof window.THREE === 'undefined') return;
        const slots = extractSlots(el);
        const cfg = getModelSettings(el);
        const uniforms = ensureElementUniforms(el);

        uniforms.uModelExposure.value = Math.max(-1.5, Math.min(1.5, cfg.exposure));
        uniforms.uModelShadows.value = Math.max(-1.0, Math.min(1.0, cfg.shadows / 100));
        uniforms.uModelHighlights.value = Math.max(-1.0, Math.min(1.0, cfg.highlights / 100));
        uniforms.uModelContrast.value = Math.max(-1.0, Math.min(1.0, cfg.contrast / 100));
        uniforms.uModelSaturation.value = Math.max(-1.0, Math.min(1.0, cfg.saturation / 100));
        uniforms.uModelWarmth.value = Math.max(-1.0, Math.min(1.0, cfg.warmth / 100));
        uniforms.uModelSrgb.value = 1.0;

        el.customGltfModel.traverse((node) => {
            if (!node.isMesh) return;
            node.castShadow = true;
            node.receiveShadow = !!cfg.selfShadow;
        });

        const saved = (el.modelPartColors && typeof el.modelPartColors === 'object') ? el.modelPartColors : {};
        slots.forEach((slot) => {
            const m = slot.material;
            if (!m) return;
            ensureMaterialOriginals(m);
            bindPhotoShaderToMaterial(m, el);

            if (m.color) {
                if (saved[slot.slotKey]) {
                    m.color.set(saved[slot.slotKey]);
                } else {
                    m.color.copy(m._origColor);
                }
            }
            if (m.roughness !== undefined) {
                m.roughness = (cfg.roughness !== null && cfg.roughness !== undefined) ? cfg.roughness : m._origRoughness;
            }
            if (m.metalness !== undefined) {
                m.metalness = (cfg.metalness !== null && cfg.metalness !== undefined) ? cfg.metalness : m._origMetalness;
            }
        });

        if (window.ThreeDEngine && typeof window.ThreeDEngine.requestRender === 'function') {
            window.ThreeDEngine.requestRender();
        }
    }

    function applySlotColor(el, slotKey, hex) {
        if (!el || !el.customGltfModel || !hex) return false;
        if (!el.modelPartColors || typeof el.modelPartColors !== 'object') {
            el.modelPartColors = {};
        }
        el.modelPartColors[slotKey] = hex;
        el._userHasChangedColor = true;
        applyAppearance(el);
        return true;
    }

    function applyPrimaryColor(el, hex) {
        if (!el || !el.customGltfModel || !hex) return false;
        const slots = extractSlots(el);
        const primary = findPrimarySlot(slots);
        if (!primary) return false;
        const ok = applySlotColor(el, primary.slotKey, hex);
        if (ok) syncUI(el);
        return ok;
    }

    function reapplyColors(el) {
        applyAppearance(el);
    }

    function resetAllColors(el) {
        if (!el || !el.customGltfModel) return;
        el.modelPartColors = {};
        el.frontColor = '#ffffff';
        el.sideColor = '#ffffff';
        el._userHasChangedColor = false;
        applyAppearance(el);
        syncUI(el);
    }

    function resetAdjustments(el) {
        if (!el || !el.customGltfModel) return;
        el.modelExposure = DEFAULT_SETTINGS.exposure;
        el.modelShadows = DEFAULT_SETTINGS.shadows;
        el.modelHighlights = DEFAULT_SETTINGS.highlights;
        el.modelContrast = DEFAULT_SETTINGS.contrast;
        el.modelSaturation = DEFAULT_SETTINGS.saturation;
        el.modelWarmth = DEFAULT_SETTINGS.warmth;
        el.modelRoughness = null;
        el.modelMetalness = null;
        el.modelSelfShadow = false;
        applyAppearance(el);
        syncUI(el);
    }

    function escapeAttr(str) {
        return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function formatSignedPct(val) {
        const n = Math.round(val || 0);
        return (n > 0 ? '+' : '') + n + '%';
    }

    function formatEv(val) {
        const n = Number(val || 0);
        return (n > 0 ? '+' : '') + n.toFixed(2) + ' EV';
    }

    function getDisplaySurfaceDefaults(slots) {
        let sumR = 0, sumM = 0, count = 0;
        slots.forEach(s => {
            if (s.material) {
                sumR += (s.material._origRoughness !== undefined ? s.material._origRoughness : 0.55);
                sumM += (s.material._origMetalness !== undefined ? s.material._origMetalness : 0.1);
                count++;
            }
        });
        return {
            roughnessPct: count > 0 ? Math.round((sumR / count) * 100) : 55,
            metalnessPct: count > 0 ? Math.round((sumM / count) * 100) : 10
        };
    }

    function updateInPlaceValues(host, el, slots) {
        slots.forEach(s => {
            const input = host.querySelector(`input[data-slot-key="${s.slotKey}"]`);
            if (input && document.activeElement !== input && input.value.toLowerCase() !== s.hex.toLowerCase()) {
                input.value = s.hex;
            }
        });
        const cfg = getModelSettings(el);
        const surfDef = getDisplaySurfaceDefaults(slots);
        const rVal = (cfg.roughness !== null && cfg.roughness !== undefined) ? Math.round(cfg.roughness * 100) : surfDef.roughnessPct;
        const mVal = (cfg.metalness !== null && cfg.metalness !== undefined) ? Math.round(cfg.metalness * 100) : surfDef.metalnessPct;

        const bindings = [
            ['#threeDModelExpInput', '#threeDModelExpVal', Math.round(cfg.exposure * 100), formatEv(cfg.exposure)],
            ['#threeDModelShadInput', '#threeDModelShadVal', Math.round(cfg.shadows), formatSignedPct(cfg.shadows)],
            ['#threeDModelHighInput', '#threeDModelHighVal', Math.round(cfg.highlights), formatSignedPct(cfg.highlights)],
            ['#threeDModelContInput', '#threeDModelContVal', Math.round(cfg.contrast), formatSignedPct(cfg.contrast)],
            ['#threeDModelSatInput', '#threeDModelSatVal', Math.round(cfg.saturation), formatSignedPct(cfg.saturation)],
            ['#threeDModelWarmInput', '#threeDModelWarmVal', Math.round(cfg.warmth), formatSignedPct(cfg.warmth)],
            ['#threeDModelRoughInput', '#threeDModelRoughVal', rVal, rVal + '%'],
            ['#threeDModelMetalInput', '#threeDModelMetalVal', mVal, mVal + '%']
        ];
        bindings.forEach(([inSel, valSel, numVal, txtVal]) => {
            const inp = host.querySelector(inSel);
            const lbl = host.querySelector(valSel);
            if (inp && document.activeElement !== inp) inp.value = numVal;
            if (lbl) lbl.textContent = txtVal;
        });

        const sChk = host.querySelector('#threeDModelSelfShadowCheck');
        if (sChk) sChk.checked = !!cfg.selfShadow;
    }

    /**
     * Sol paneldeki 3D RENK AYARLARI bölümünü seçili modele göre senkronize eder.
     */
    function syncUI(targetEl, panelRoot) {
        const panel = panelRoot || document.getElementById('threeDStudioPanel');
        if (!panel) return;

        const el = targetEl || (window.ThreeDEngine && typeof window.ThreeDEngine.getActiveElement === 'function'
            ? window.ThreeDEngine.getActiveElement()
            : null);

        const stdRow = panel.querySelector('#threeDStandardColorRow');
        const gradRow = panel.querySelector('#threeDGradientRow');
        const host = panel.querySelector('#threeDModelColorsHost');
        if (!host) return;

        const isGltf = !!(el && el.customGltfModel);
        if (stdRow) stdRow.style.display = isGltf ? 'none' : 'flex';
        if (gradRow) gradRow.style.display = isGltf ? 'none' : 'block';

        if (!isGltf) {
            host.style.display = 'none';
            host.removeAttribute('data-render-sig');
            return;
        }

        const slots = extractSlots(el);
        if (slots.length === 0) {
            host.style.display = 'none';
            return;
        }

        host.style.display = 'block';
        const sig = `${el.id}:${slots.length}:${slots.map(s => s.label).join('|')}`;
        if (host.getAttribute('data-render-sig') === sig) {
            updateInPlaceValues(host, el, slots);
            return;
        }

        host.setAttribute('data-render-sig', sig);
        const cfg = getModelSettings(el);
        const surfDef = getDisplaySurfaceDefaults(slots);
        const expVal = Math.round(cfg.exposure * 100);
        const shadVal = Math.round(cfg.shadows);
        const highVal = Math.round(cfg.highlights);
        const contVal = Math.round(cfg.contrast);
        const satVal = Math.round(cfg.saturation);
        const warmVal = Math.round(cfg.warmth);
        const rVal = (cfg.roughness !== null && cfg.roughness !== undefined) ? Math.round(cfg.roughness * 100) : surfDef.roughnessPct;
        const mVal = (cfg.metalness !== null && cfg.metalness !== undefined) ? Math.round(cfg.metalness * 100) : surfDef.metalnessPct;

        const itemsHtml = slots.map(s => `
            <div class="three-d-color-item three-d-model-color-item" title="${escapeAttr(s.label)}">
                <span class="three-d-color-lbl three-d-model-color-lbl">${escapeAttr(s.label)}</span>
                <input type="color" class="three-d-color-picker three-d-model-color-picker" data-slot-key="${s.slotKey}" value="${s.hex}">
            </div>
        `).join('');

        host.innerHTML = `
            <div class="three-d-model-colors-grid">${itemsHtml}</div>
            <div class="three-d-slider-group" style="margin-bottom:8px;">
                <div class="three-d-slider-header">
                    <span class="three-d-slider-label"><i class="fa-solid fa-sun" style="color:#f59e0b;"></i> Pozlama:</span>
                    <span id="threeDModelExpVal" class="three-d-slider-val">${formatEv(cfg.exposure)}</span>
                </div>
                <input type="range" id="threeDModelExpInput" class="three-d-slider-range" min="-150" max="150" step="5" value="${expVal}">
            </div>
            <div class="three-d-slider-group" style="margin-bottom:8px;">
                <div class="three-d-slider-header">
                    <span class="three-d-slider-label"><i class="fa-solid fa-circle-half-stroke" style="color:#0ea5e9;"></i> Gölgeler:</span>
                    <span id="threeDModelShadVal" class="three-d-slider-val">${formatSignedPct(shadVal)}</span>
                </div>
                <input type="range" id="threeDModelShadInput" class="three-d-slider-range" min="-100" max="100" step="2" value="${shadVal}">
            </div>
            <div class="three-d-slider-group" style="margin-bottom:8px;">
                <div class="three-d-slider-header">
                    <span class="three-d-slider-label"><i class="fa-solid fa-wand-magic-sparkles" style="color:#0284c7;"></i> Açık Alanlar:</span>
                    <span id="threeDModelHighVal" class="three-d-slider-val">${formatSignedPct(highVal)}</span>
                </div>
                <input type="range" id="threeDModelHighInput" class="three-d-slider-range" min="-100" max="100" step="2" value="${highVal}">
            </div>
            <div class="three-d-slider-group" style="margin-bottom:8px;">
                <div class="three-d-slider-header">
                    <span class="three-d-slider-label"><i class="fa-solid fa-adjust" style="color:#475569;"></i> Kontrast:</span>
                    <span id="threeDModelContVal" class="three-d-slider-val">${formatSignedPct(contVal)}</span>
                </div>
                <input type="range" id="threeDModelContInput" class="three-d-slider-range" min="-100" max="100" step="2" value="${contVal}">
            </div>
            <div class="three-d-slider-group" style="margin-bottom:8px;">
                <div class="three-d-slider-header">
                    <span class="three-d-slider-label"><i class="fa-solid fa-palette" style="color:#10b981;"></i> Doygunluk:</span>
                    <span id="threeDModelSatVal" class="three-d-slider-val">${formatSignedPct(satVal)}</span>
                </div>
                <input type="range" id="threeDModelSatInput" class="three-d-slider-range" min="-100" max="100" step="2" value="${satVal}">
            </div>
            <div class="three-d-slider-group" style="margin-bottom:8px;">
                <div class="three-d-slider-header">
                    <span class="three-d-slider-label"><i class="fa-solid fa-temperature-half" style="color:#f97316;"></i> Sıcaklık:</span>
                    <span id="threeDModelWarmVal" class="three-d-slider-val">${formatSignedPct(warmVal)}</span>
                </div>
                <input type="range" id="threeDModelWarmInput" class="three-d-slider-range" min="-100" max="100" step="2" value="${warmVal}">
            </div>
            <div class="three-d-slider-group" style="margin-bottom:8px;">
                <div class="three-d-slider-header">
                    <span class="three-d-slider-label"><i class="fa-solid fa-droplet" style="color:#64748b;"></i> Yüzey Matlığı:</span>
                    <span id="threeDModelRoughVal" class="three-d-slider-val">${rVal}%</span>
                </div>
                <input type="range" id="threeDModelRoughInput" class="three-d-slider-range" min="0" max="100" step="2" value="${rVal}">
            </div>
            <div class="three-d-slider-group" style="margin-bottom:8px;">
                <div class="three-d-slider-header">
                    <span class="three-d-slider-label"><i class="fa-solid fa-gem" style="color:#0284c7;"></i> Metalik Yansıma:</span>
                    <span id="threeDModelMetalVal" class="three-d-slider-val">${mVal}%</span>
                </div>
                <input type="range" id="threeDModelMetalInput" class="three-d-slider-range" min="0" max="100" step="2" value="${mVal}">
            </div>
            <div style="margin-bottom:8px;">
                <label class="three-d-checkbox-label" title="Model yüzeylerinin kendi üzerine gölge düşürmesini açar veya kapatır">
                    <input type="checkbox" id="threeDModelSelfShadowCheck" ${cfg.selfShadow ? 'checked' : ''}>
                    <span>İç Gölgeleme</span>
                </label>
            </div>
            <div class="three-d-model-colors-actions">
                <button type="button" id="threeDResetModelColorsBtn" class="three-d-preset-btn" title="Modelin tüm parçalarını orijinal renklerine döndür">
                    <i class="fa-solid fa-rotate-left"></i> Orijinal Renkler
                </button>
                <button type="button" id="threeDResetModelAdjustBtn" class="three-d-preset-btn" title="Pozlama, kontrast ve yüzey ayarlarını varsayılana döndür">
                    <i class="fa-solid fa-sliders"></i> Ayarları Sıfırla
                </button>
            </div>
        `;

        const resolveActive = () => (window.ThreeDEngine && typeof window.ThreeDEngine.getActiveElement === 'function'
            ? window.ThreeDEngine.getActiveElement()
            : el);

        host.querySelectorAll('.three-d-model-color-picker').forEach(picker => {
            picker.addEventListener('input', (e) => {
                applySlotColor(resolveActive(), picker.getAttribute('data-slot-key'), e.target.value);
            });
        });

        const bindSlider = (inputId, valId, applyFn) => {
            const inp = host.querySelector(inputId);
            if (!inp) return;
            inp.addEventListener('input', (e) => {
                const active = resolveActive();
                if (!active) return;
                const raw = parseFloat(e.target.value);
                const lbl = host.querySelector(valId);
                applyFn(active, isNaN(raw) ? 0 : raw, lbl);
                applyAppearance(active);
            });
        };

        bindSlider('#threeDModelExpInput', '#threeDModelExpVal', (a, raw, lbl) => {
            a.modelExposure = raw / 100;
            if (lbl) lbl.textContent = formatEv(a.modelExposure);
        });
        bindSlider('#threeDModelShadInput', '#threeDModelShadVal', (a, raw, lbl) => {
            a.modelShadows = raw;
            if (lbl) lbl.textContent = formatSignedPct(raw);
        });
        bindSlider('#threeDModelHighInput', '#threeDModelHighVal', (a, raw, lbl) => {
            a.modelHighlights = raw;
            if (lbl) lbl.textContent = formatSignedPct(raw);
        });
        bindSlider('#threeDModelContInput', '#threeDModelContVal', (a, raw, lbl) => {
            a.modelContrast = raw;
            if (lbl) lbl.textContent = formatSignedPct(raw);
        });
        bindSlider('#threeDModelSatInput', '#threeDModelSatVal', (a, raw, lbl) => {
            a.modelSaturation = raw;
            if (lbl) lbl.textContent = formatSignedPct(raw);
        });
        bindSlider('#threeDModelWarmInput', '#threeDModelWarmVal', (a, raw, lbl) => {
            a.modelWarmth = raw;
            if (lbl) lbl.textContent = formatSignedPct(raw);
        });
        bindSlider('#threeDModelRoughInput', '#threeDModelRoughVal', (a, raw, lbl) => {
            a.modelRoughness = raw / 100;
            if (lbl) lbl.textContent = Math.round(raw) + '%';
        });
        bindSlider('#threeDModelMetalInput', '#threeDModelMetalVal', (a, raw, lbl) => {
            a.modelMetalness = raw / 100;
            if (lbl) lbl.textContent = Math.round(raw) + '%';
        });

        const selfShadowChk = host.querySelector('#threeDModelSelfShadowCheck');
        if (selfShadowChk) {
            selfShadowChk.addEventListener('change', (e) => {
                const active = resolveActive();
                if (!active) return;
                active.modelSelfShadow = !!e.target.checked;
                applyAppearance(active);
            });
        }

        const resetBtn = host.querySelector('#threeDResetModelColorsBtn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => resetAllColors(resolveActive()));
        }

        const resetAdjustBtn = host.querySelector('#threeDResetModelAdjustBtn');
        if (resetAdjustBtn) {
            resetAdjustBtn.addEventListener('click', () => resetAdjustments(resolveActive()));
        }
    }

    window.ThreeDModelColors = {
        extractSlots: extractSlots,
        applyAppearance: applyAppearance,
        applySlotColor: applySlotColor,
        applyPrimaryColor: applyPrimaryColor,
        reapplyColors: reapplyColors,
        resetAllColors: resetAllColors,
        resetAdjustments: resetAdjustments,
        syncUI: syncUI
    };
})(window);
