/**
 * Emlak Stüdyom - 3D Düzlem & Metin Yerleştirici Motoru (ThreeDEngine)
 * Faz 3: Katmanlar Paneli Entegrasyonu, Otomatik Kayıt (AutoSave / State Persistence),
 * İnteraktif Güneş Pusulası ve 4K Ultra-HD Fırınlama.
 * 
 * Lisans: MIT (Three.js r128 tabanlı, %100 ticari kullanıma uygun)
 */

(function(window) {
    'use strict';

    // 🌟 MOTOR DURUMU VE AYARLARI (FAZ 3)
    const state = {
        loaded: false,
        active: false,
        visible: true,          // 👁️ 3D Öge görünürlüğü (üstteki gizle butonu aktifse false olur, tuval ve çıktıdan gizlenir)
        elementType: 'text',   // 'text' | 'pin' | 'arrow' | 'combo_pin' | 'combo_arrow'
        text: 'SATILIK 1.250 m²',
        textSize: 36,
        depth: 16,             // Kalınlık (3D Extrusion derinliği)
        bevelEnabled: true,
        bevelThickness: 2,
        bevelSize: 1.5,
        frontColor: '#f59e0b', // Ön yüz rengi (Altın Sarısı)
        sideColor: '#92400e',  // Yan kalınlık / gölge rengi
        useGradient: false,    // Ön yüz rengi için uyumlu yumuşak stüdyo gradyanı
        neonFrontIntensity: 0, // 🌟 Ön yüz neon parlama şiddeti (0 = kapalı, 1 - 100%)
        neonEdgeGlow: false,   // 🌟 Harf köşe hatları neon kontur parlaması açık mı?
        neonEdgeIntensity: 0,  // 🌟 Köşe hatları parlama şiddeti (0 = kapalı, 1 - 100%)
        neonColor: '#00f0ff',  // 🌟 Neon ışık rengi (varsayılan elektrik cyan)
        neonPreset: 'fully-lit', // 🌟 Hazır neon efekti ('fully-lit' | 'fire' | 'vortex' | 'electric' | 'sparks' | 'rainbow')
        roughness: 0.35,       // Pürüzlülük
        metalness: 0.40,       // Metalik yansıma
        orientation: 'flat',   // 'flat' (zemine/duvara yatık) | 'standing' (zemine dik totem)
        groupEditMode: 'all',  // 'all' (birlikte düzenle) | 'base' (sadece zemin) | 'child' (sadece ön yüz)
        planePitch: 0,         // Eğim (-90° yatay zemin, 0° dikey duvar - varsayılan düz 0°)
        planeYaw: 0,           // Yatay dönüş (varsayılan düz 0°)
        planeRoll: 0,          // Yan yatırma
        planeElevation: 0,     // Düzlemden yukarı yükseklik (havada süzülme offseti)
        planeLocalRot: 0,      // Düzlem yüzeyinde kendi etrafında dönüş / Yatay Yaw (0° - 360°)
        itemPitch: 0,          // 3D Ögenin kendi öne/arkaya eğimi (-75° ile 75°)
        itemRoll: 0,           // 3D Ögenin kendi sağa/sola yatırma açısı (-180° ile 180°)
        planeScale: 1.0,
        scaleX: 1.0,
        heightScale: 1.0,
        showPlaneGrid: false,
        gridColor: '#00d2ff',
        sunPosX: 280,          // 3D Güneş X Konumu (Doğal Sağ-Ön stüdyo açısı: +280)
        sunPosY: 600,          // 3D Güneş Y Konumu (Üst Aydınlatma: +600)
        sunPosZ: 450,          // 3D Güneş Z Konumu (Ön Derinlik: +450)
        lightAngle: 45,        // Güneş ışığı açısı (0° - 360°)
        lightIntensity: 1.2,
        frontFillIntensity: 0.45, // Ön yüz dolgu ışığı (arka güneş/ters ışıkta yazıyı aydınlatır, gölge atmaz)
        shadowOpacity: 0.20,   // Zemin gölgesi koyuluğu (Varsayılan %20 - açık, zarif ve şık)
        shadowSoftness: 2.5,   // Gölge yumuşaklığı (Doğal yumuşak geçiş blur radius)
        shadowLength: 1.0,     // Gölge boyu ölçeği (0.3x kısa - 2.5x uzun akşam gölgesi)
        shadowSurfaceMode: 'auto', // 'auto' | 'floor' (Arazi/Zemin) | 'wall' (Dikey Duvar)
        posX: 0,               // Düzlem üzerinde X konumu
        posY: 0,               // Düzlem üzerinde Y konumu
        posZ: 0,               // Düzlem üzerinde Z derinlik konumu (Grid ile birlikte hareket eder)
        cornerPinActive: false,// 4 Köşe Tutamaç modu aktif mi?
        gizmoActive: true,     // 🌟 Varsayılan 3D Gizmo Aktif (Öge seçilince/eklenince gizmo gelir, serbest taşıma için alttan kapatılabilir)
        gizmoScale: 1.0,       // Tutamaç boyutu ölçeği (0.6 - 2.0) -> Varsayılan %100 (zarif, estetik ve kompakt)
        gizmoAutoFit: true,    // Nesne ve metin boyutuna göre akıllı orantılama
        gizmoDistance: 75,     // Eksen açılma mesafesi (40px - 200px) -> Varsayılan 75px (ögeye yakın ve dengeli)
        gizmoShowLabels: false,// Eksen rozet metinleri (false: şık dairesel X,Y,Z,⟳ rozetleri | true: metinli mikro-kapsül)
        gizmoShowHud: true,    // Canlı derece HUD bildirimini göster
        gizmoOpacity: 1.0,     // Gizmo opaklığı (0.3 - 1.0)
        gizmoSettingsOpen: false, // Sol panel ayar kutusu açık mı?
        selected: true,        // 3D öge tuvalde seçili mi? (Görsel serbestken false olur)
        dockTarget: 'item',    // 'item' (3D Öge) | 'sun' (3D Güneş)
        sunGizmoVisible: false,// Tuval üstü güneş yönlendirme tutamacı varsayılan kapalı
        hasBaked: false,
        // 🌟 3D ROZET & İKON DURUMU
        badgeBgColor: '#0f172a',      // Rozet taban zemin rengi
        badgeSubtext: '',             // Rozet alt başlık (Slogan)
        selectedIconId: 'ev-14',      // Seçili ikon ID'si (window.ICON_LIBRARY)
        customIconSvg: null,          // Tuvalden aktarılan özel SVG içeriği
        sourceSvg: null,              // 🌟 Birebir 3D'ye aktarılan orijinal SVG içeriği
        sourceItemName: '',           // Orijinal ögenin adı (örn. Klasik Kırmızı)
        // 🌟 3D ALT METİN / YAZI AYARLARI
        show3DText: false,            // İkon veya rozet altında 3D metin oluşturulsun mu?
        text3DOffset: -25,            // İkon ile yazı arasındaki dikey aralık (px)
        text3DXOffset: 0,             // 3D yazı sağa / sola kaydırma (px)
        text3DSize: 22,               // 3D yazı boyutu
        text3DDepth: 8,               // 3D yazı kalınlığı (derinlik)
        text3DColor: '#ffffff',       // 3D yazı rengi
        text3DMode: 'together',       // 'together' (birlikte yönlendir) | 'separate' (ayrı yönlendir)
        text3DPitch: 0,               // Ayrı yazı eğimi (-90° ile 90°)
        text3DYaw: 0,                 // Ayrı yazı açısı (-180° ile 180°)
        text3DRoll: 0,                // Ayrı yazı yatırma (-180° ile 180°)
        // 🌟 3D ROZET ÖGE VE KABARTMA AYARLARI
        badgeElementMode: 'emboss',   // 'emboss' (3D Kabartma Heykelcik) | 'flat' (Yassı Resim Baskı)
        embossDepth: 12,              // Kabartma derinliği (2 - 40px)
        embossScale: 85,              // Öge boyutu / ölçeği (30% - 150%)
        embossOffsetY: 0,             // Dikey konum kaydırma (-100px - +100px)
        embossOffsetX: 0,             // Yatay konum kaydırma (-120px - +120px)
        badgeSideColor: '#cbd5e1',    // Rozet yan/kenarlık rengi (platin varsayılan)
        _userHasChangedText: false    // Kullanıcı metni manuel değiştirdi mi? (false ise SVG'nin orijinal metni korunur)
    };

    // 🌟 ÇOKLU 3D ÖGE KOLEKSİYONU (Unlimited Multi-Element System)
    const elements = [];
    let activeElementId = null;
    let isBatchRestoring = false;

    function createDefaultElement(overrides = {}) {
        const id = overrides.id || ('elem_3d_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6));
        const name = overrides.name || overrides.sourceItemName || ('3D Öge ' + (elements.length + 1));
        const elemType = overrides.elementType || 'text';
        let defaultText = '';
        if (elemType === 'text') {
            defaultText = (overrides.isShape || overrides.shapeType) ? '' : '3D METİN';
        }
        return {
            id: id,
            name: name,
            layerIndex: overrides.layerIndex !== undefined ? overrides.layerIndex : elements.length,
            visible: overrides.visible !== undefined ? !!overrides.visible : true,
            behindMask: !!overrides.behindMask,
            locked: overrides.locked !== undefined ? !!overrides.locked : false,
            elementType: elemType,
            text: overrides.text !== undefined ? overrides.text : defaultText,
            textSize: overrides.textSize || 36,
            depth: overrides.depth !== undefined ? overrides.depth : 16,
            bevelEnabled: overrides.bevelEnabled !== undefined ? !!overrides.bevelEnabled : true,
            bevelThickness: overrides.bevelThickness !== undefined ? overrides.bevelThickness : 2,
            bevelSize: overrides.bevelSize !== undefined ? overrides.bevelSize : 1.5,
            frontColor: overrides.frontColor || '#f59e0b',
            sideColor: overrides.sideColor || '#92400e',
            useGradient: overrides.useGradient !== undefined ? !!overrides.useGradient : false,
            customFill: overrides.customFill || null,
            emissiveColor: overrides.emissiveColor || '#000000',
            emissiveIntensity: overrides.emissiveIntensity !== undefined ? (parseFloat(overrides.emissiveIntensity) || 0) : 0,
            neonFrontIntensity: overrides.neonFrontIntensity !== undefined ? overrides.neonFrontIntensity : 0,
            neonEdgeGlow: overrides.neonEdgeGlow !== undefined ? !!overrides.neonEdgeGlow : false,
            neonEdgeIntensity: overrides.neonEdgeIntensity !== undefined ? overrides.neonEdgeIntensity : 0,
            neonColor: overrides.neonColor || '#00f0ff',
            neonPreset: overrides.neonPreset || 'fully-lit',
            roughness: overrides.roughness !== undefined ? overrides.roughness : 0.35,
            metalness: overrides.metalness !== undefined ? overrides.metalness : 0.40,
            orientation: overrides.orientation || 'flat',
            planePitch: overrides.planePitch !== undefined ? overrides.planePitch : 0,
            planeYaw: overrides.planeYaw !== undefined ? overrides.planeYaw : 0,
            planeRoll: overrides.planeRoll !== undefined ? overrides.planeRoll : 0,
            planeElevation: overrides.planeElevation !== undefined ? overrides.planeElevation : 0,
            planeLocalRot: overrides.planeLocalRot !== undefined ? overrides.planeLocalRot : 0,
            itemPitch: overrides.itemPitch !== undefined ? overrides.itemPitch : 0,
            itemRoll: overrides.itemRoll !== undefined ? overrides.itemRoll : 0,
            warpCurve: overrides.warpCurve !== undefined ? (parseFloat(overrides.warpCurve) || 0) : 0,
            warpTaper: overrides.warpTaper !== undefined ? (parseFloat(overrides.warpTaper) || 0) : 0,
            warpSkew: overrides.warpSkew !== undefined ? (parseFloat(overrides.warpSkew) || 0) : 0,
            warpShape: overrides.warpShape || 'arch',
            freeMeshWarp: overrides.freeMeshWarp || null,
            wrap3DShape: overrides.wrap3DShape || 'none',
            wrap3DDepthSplit: !!overrides.wrap3DDepthSplit,
            wrap3DShowCarrier: overrides.wrap3DShowCarrier !== undefined ? !!overrides.wrap3DShowCarrier : true,
            wrap3DRadius: overrides.wrap3DRadius !== undefined ? (parseFloat(overrides.wrap3DRadius) || 95) : 95,
            wrap3DEllipseZ: overrides.wrap3DEllipseZ !== undefined ? (parseFloat(overrides.wrap3DEllipseZ) || 1.0) : (overrides.wrap3DShape === 'mask' ? 0.72 : 1.0),
            wrap3DOffset: overrides.wrap3DOffset !== undefined ? (parseFloat(overrides.wrap3DOffset) || 0) : 4,
            wrap3DRepeat: overrides.wrap3DRepeat !== undefined ? (parseInt(overrides.wrap3DRepeat, 10) || 2) : 2,
            wrap3DRingY: overrides.wrap3DRingY !== undefined ? (parseFloat(overrides.wrap3DRingY) || 0) : 0,
            wrap3DDepthShade: overrides.wrap3DDepthShade !== undefined ? (parseFloat(overrides.wrap3DDepthShade) || 0) : 75,
            wrap3DCarrierColor: overrides.wrap3DCarrierColor || '#1e293b',
            contentQuat: Array.isArray(overrides.contentQuat) ? overrides.contentQuat.slice(0, 4) : null,
            planeScale: overrides.planeScale !== undefined ? overrides.planeScale : 1.0,
            scaleX: overrides.scaleX !== undefined ? overrides.scaleX : 1.0,
            scaleY: overrides.scaleY !== undefined ? overrides.scaleY : 1.0,
            scaleZ: overrides.scaleZ !== undefined ? overrides.scaleZ : 1.0,
            heightScale: overrides.heightScale !== undefined ? overrides.heightScale : 1.0,
            shadowOpacity: overrides.shadowOpacity !== undefined ? overrides.shadowOpacity : 0.20,
            shadowSoftness: overrides.shadowSoftness !== undefined ? overrides.shadowSoftness : 2.5,
            posX: overrides.posX !== undefined ? overrides.posX : 0,
            posY: overrides.posY !== undefined ? overrides.posY : 0,
            posZ: overrides.posZ !== undefined ? overrides.posZ : 0,
            badgeBgColor: overrides.badgeBgColor || '#0f172a',
            badgeSubtext: overrides.badgeSubtext || '',
            selectedIconId: overrides.selectedIconId || 'ev-14',
            customIconSvg: overrides.customIconSvg || null,
            sourceSvg: overrides.sourceSvg || null,
            sourceSvgOriginal: overrides.sourceSvgOriginal || overrides.sourceSvg || null,
            sourceItemName: overrides.sourceItemName || name,
            source2DSnapshot: overrides.source2DSnapshot || null,
            shapeMode: overrides.shapeMode || 'auto',
            cachedSilhouette: overrides.cachedSilhouette || null,
            isExactSilhouette: overrides.isExactSilhouette !== undefined ? !!overrides.isExactSilhouette : false,
            isMultiColorSvg: overrides.isMultiColorSvg !== undefined ? !!overrides.isMultiColorSvg : false,
            isRound: overrides.isRound !== undefined ? !!overrides.isRound : false,
            isShape: overrides.isShape !== undefined ? !!overrides.isShape : false,
            shapeType: overrides.shapeType || null,
            shapeBorderWidth: overrides.shapeBorderWidth !== undefined ? overrides.shapeBorderWidth : 0,
            isAutoDefault: !!overrides.isAutoDefault,
            _userHasChangedText: !!overrides._userHasChangedText,
            // 🌟 3D Alt Metin Özellikleri
            show3DText: overrides.show3DText !== undefined ? !!overrides.show3DText : false,
            text3DOffset: overrides.text3DOffset !== undefined ? overrides.text3DOffset : -25,
            text3DXOffset: overrides.text3DXOffset !== undefined ? overrides.text3DXOffset : 0,
            text3DSize: overrides.text3DSize !== undefined ? overrides.text3DSize : 22,
            text3DDepth: overrides.text3DDepth !== undefined ? overrides.text3DDepth : 8,
            text3DColor: overrides.text3DColor || overrides.frontColor || '#ffffff',
            text3DMode: overrides.text3DMode || 'together',
            text3DPitch: overrides.text3DPitch !== undefined ? overrides.text3DPitch : 0,
            text3DYaw: overrides.text3DYaw !== undefined ? overrides.text3DYaw : 0,
            text3DRoll: overrides.text3DRoll !== undefined ? overrides.text3DRoll : 0,
            estateItemId: overrides.estateItemId || null,
            isBaseAligned: overrides.isBaseAligned !== undefined ? !!overrides.isBaseAligned : false,
            isFence: overrides.isFence !== undefined ? !!overrides.isFence : false,
            // 🌟 3D Rozet Öge ve Kabartma Özellikleri
            badgeElementMode: overrides.badgeElementMode || 'emboss',
            embossDepth: overrides.embossDepth !== undefined ? overrides.embossDepth : 12,
            embossScale: overrides.embossScale !== undefined ? overrides.embossScale : 85,
            embossOffsetY: overrides.embossOffsetY !== undefined ? overrides.embossOffsetY : 0,
            embossOffsetX: overrides.embossOffsetX !== undefined ? overrides.embossOffsetX : 0,
            badgeSideColor: overrides.badgeSideColor || '#cbd5e1',
            // Three.js groups & meshes
            planeGroup: null,
            contentGroup: null,
            shadowPlane: null,
            textMesh: null,
            iconMesh: null,
            badgeMesh: null,
            reliefMesh: null
        };
    }

    function getActiveElement() {
        if (activeElementId) {
            const found = elements.find(e => e.id === activeElementId);
            if (found) return found;
        }
        if (elements.length > 0) {
            activeElementId = elements[elements.length - 1].id;
            return elements[elements.length - 1];
        }
        return null;
    }

    function syncStateFromActiveElement() {
        const el = getActiveElement();
        if (!el) return;
        state.active = elements.length > 0;
        state.visible = el.visible !== false;
        state.elementType = el.elementType;
        state.text = el.text;
        state.textSize = el.textSize;
        state.depth = el.depth;
        state.bevelEnabled = el.bevelEnabled;
        state.bevelThickness = el.bevelThickness;
        state.bevelSize = el.bevelSize;
        state.frontColor = el.frontColor;
        state.sideColor = el.sideColor;
        state.useGradient = !!el.useGradient;
        state.emissiveColor = el.emissiveColor || '#000000';
        state.emissiveIntensity = el.emissiveIntensity !== undefined ? (parseFloat(el.emissiveIntensity) || 0) : 0;
        state.neonFrontIntensity = el.neonFrontIntensity !== undefined ? el.neonFrontIntensity : 0;
        state.neonEdgeGlow = el.neonEdgeGlow !== undefined ? !!el.neonEdgeGlow : false;
        state.neonEdgeIntensity = el.neonEdgeIntensity !== undefined ? el.neonEdgeIntensity : 0;
        state.neonColor = el.neonColor || '#00f0ff';
        state.neonPreset = el.neonPreset || 'fully-lit';
        state.roughness = el.roughness;
        state.metalness = el.metalness;
        state.orientation = el.orientation;
        // Eski kayıtlarda kendi eksenli öge sadece planePitch ile kaydedildiyse itemPitch'e taşı
        if (isSelfPivotedElement(el) && !el.itemPitch && el.planePitch) {
            el.itemPitch = el.planePitch;
            el.planePitch = 0;
        }
        state.planePitch = el.planePitch;
        state.planeYaw = el.planeYaw;
        state.planeRoll = el.planeRoll;
        state.planeElevation = el.planeElevation;
        state.planeLocalRot = el.planeLocalRot || 0;
        state.itemPitch = el.itemPitch || 0;
        state.itemRoll = el.itemRoll || 0;
        state.planeScale = el.planeScale;
        state.scaleX = el.scaleX !== undefined ? el.scaleX : 1.0;
        state.heightScale = el.heightScale !== undefined ? el.heightScale : 1.0;
        state.shadowOpacity = el.shadowOpacity;
        state.shadowSoftness = el.shadowSoftness;
        state.posX = el.posX;
        state.posY = el.posY;
        state.posZ = el.posZ;
        state.badgeBgColor = el.badgeBgColor;
        state.badgeSubtext = el.badgeSubtext;
        state.selectedIconId = el.selectedIconId;
        state.customIconSvg = el.customIconSvg;
        state.sourceSvg = el.sourceSvg;
        state.sourceItemName = el.sourceItemName;
        state.shapeMode = el.shapeMode || 'auto';
        state.cachedSilhouette = el.cachedSilhouette || null;
        state.isExactSilhouette = !!el.isExactSilhouette;
        state.isShape = !!el.isShape;
        state.shapeType = el.shapeType || null;
        state.shapeBorderWidth = el.shapeBorderWidth !== undefined ? el.shapeBorderWidth : 0;
        state._userHasChangedText = !!el._userHasChangedText;
        // 🌟 3D Alt Metin / Yazı Senkronizasyonu
        state.show3DText = el.show3DText !== undefined ? !!el.show3DText : false;
        state.text3DOffset = el.text3DOffset !== undefined ? el.text3DOffset : -25;
        state.text3DXOffset = el.text3DXOffset !== undefined ? el.text3DXOffset : 0;
        state.text3DSize = el.text3DSize !== undefined ? el.text3DSize : 22;
        state.text3DDepth = el.text3DDepth !== undefined ? el.text3DDepth : 8;
        state.text3DColor = el.text3DColor || el.frontColor || '#ffffff';
        state.text3DMode = el.text3DMode || 'together';
        state.text3DPitch = el.text3DPitch !== undefined ? el.text3DPitch : 0;
        state.text3DYaw = el.text3DYaw !== undefined ? el.text3DYaw : 0;
        state.text3DRoll = el.text3DRoll !== undefined ? el.text3DRoll : 0;
        // 🌟 3D Rozet Öge ve Kabartma Senkronizasyonu
        state.badgeElementMode = el.badgeElementMode || 'emboss';
        state.embossDepth = el.embossDepth !== undefined ? el.embossDepth : 12;
        state.embossScale = el.embossScale !== undefined ? el.embossScale : 85;
        state.embossOffsetY = el.embossOffsetY !== undefined ? el.embossOffsetY : 0;
        state.embossOffsetX = el.embossOffsetX !== undefined ? el.embossOffsetX : 0;
        state.badgeSideColor = el.badgeSideColor || '#cbd5e1';
        state.wrap3DShape = el.wrap3DShape || 'none';
        state.wrap3DDepthSplit = !!el.wrap3DDepthSplit;
        state.wrap3DShowCarrier = el.wrap3DShowCarrier !== undefined ? !!el.wrap3DShowCarrier : true;
        state.wrap3DRadius = el.wrap3DRadius !== undefined ? el.wrap3DRadius : 95;
        state.wrap3DEllipseZ = el.wrap3DEllipseZ !== undefined ? el.wrap3DEllipseZ : (el.wrap3DShape === 'mask' ? 0.72 : 1.0);
        state.wrap3DOffset = el.wrap3DOffset !== undefined ? el.wrap3DOffset : 4;
        state.wrap3DRepeat = el.wrap3DRepeat !== undefined ? el.wrap3DRepeat : 2;
        state.wrap3DRingY = el.wrap3DRingY !== undefined ? el.wrap3DRingY : 0;
        state.wrap3DDepthShade = el.wrap3DDepthShade !== undefined ? el.wrap3DDepthShade : 75;
        state.wrap3DCarrierColor = el.wrap3DCarrierColor || '#1e293b';

        planeGroup = el.planeGroup;
        contentGroup = el.contentGroup;
        shadowPlane = el.shadowPlane;
        textMesh = el.textMesh;
        iconMesh = el.iconMesh;
        badgeMesh = el.badgeMesh;
    }

    function syncActiveElementFromState() {
        if (isBatchRestoring) return;
        const el = getActiveElement();
        if (!el) return;
        el.visible = state.visible !== false;
        el.elementType = state.elementType;
        el.text = state.text;
        el.textSize = state.textSize;
        el.depth = state.depth;
        el.bevelEnabled = state.bevelEnabled;
        el.bevelThickness = state.bevelThickness;
        el.bevelSize = state.bevelSize;
        el.frontColor = state.frontColor;
        el.sideColor = state.sideColor;
        el.useGradient = !!state.useGradient;
        el.emissiveColor = state.emissiveColor || '#000000';
        el.emissiveIntensity = state.emissiveIntensity !== undefined ? (parseFloat(state.emissiveIntensity) || 0) : 0;
        el.neonFrontIntensity = state.neonFrontIntensity !== undefined ? state.neonFrontIntensity : 0;
        el.neonEdgeGlow = state.neonEdgeGlow !== undefined ? !!state.neonEdgeGlow : false;
        el.neonEdgeIntensity = state.neonEdgeIntensity !== undefined ? state.neonEdgeIntensity : 0;
        el.neonColor = state.neonColor || '#00f0ff';
        el.neonPreset = state.neonPreset || 'fully-lit';
        el.roughness = state.roughness;
        el.metalness = state.metalness;
        el.orientation = state.orientation;
        el.planePitch = state.planePitch;
        el.planeYaw = state.planeYaw;
        el.planeRoll = state.planeRoll;
        el.planeElevation = state.planeElevation;
        el.planeLocalRot = state.planeLocalRot || 0;
        el.itemPitch = state.itemPitch || 0;
        el.itemRoll = state.itemRoll || 0;
        el.planeScale = state.planeScale;
        el.heightScale = state.heightScale !== undefined ? state.heightScale : 1.0;
        el.shadowOpacity = state.shadowOpacity;
        el.shadowSoftness = state.shadowSoftness;
        if (state.posX !== undefined && !isNaN(state.posX)) el.posX = state.posX;
        if (state.posY !== undefined && !isNaN(state.posY)) el.posY = state.posY;
        if (state.posZ !== undefined && !isNaN(state.posZ)) el.posZ = state.posZ;
        el.badgeBgColor = state.badgeBgColor;
        el.badgeSubtext = state.badgeSubtext;
        el.selectedIconId = state.selectedIconId;
        el.customIconSvg = state.customIconSvg;
        el.sourceSvg = state.sourceSvg;
        el.sourceItemName = state.sourceItemName;
        if (state.shapeMode !== undefined) el.shapeMode = state.shapeMode;
        if (state.cachedSilhouette !== undefined) el.cachedSilhouette = state.cachedSilhouette;
        if (state.isExactSilhouette !== undefined) el.isExactSilhouette = state.isExactSilhouette;
        if (state.isShape !== undefined) el.isShape = !!state.isShape;
        if (state.shapeType !== undefined) el.shapeType = state.shapeType;
        if (state.shapeBorderWidth !== undefined) el.shapeBorderWidth = state.shapeBorderWidth;
        if (state._userHasChangedText !== undefined) el._userHasChangedText = !!state._userHasChangedText;
        // 🌟 3D Alt Metin / Yazı
        el.show3DText = state.show3DText !== undefined ? !!state.show3DText : false;
        el.text3DOffset = state.text3DOffset !== undefined ? state.text3DOffset : -25;
        el.text3DXOffset = state.text3DXOffset !== undefined ? state.text3DXOffset : 0;
        el.text3DSize = state.text3DSize !== undefined ? state.text3DSize : 22;
        el.text3DDepth = state.text3DDepth !== undefined ? state.text3DDepth : 8;
        el.text3DColor = state.text3DColor || state.frontColor || '#ffffff';
        el.text3DMode = state.text3DMode || 'together';
        el.text3DPitch = state.text3DPitch !== undefined ? state.text3DPitch : 0;
        el.text3DYaw = state.text3DYaw !== undefined ? state.text3DYaw : 0;
        if (state.wrap3DShape !== undefined) el.wrap3DShape = state.wrap3DShape || 'none';
        if (state.wrap3DDepthSplit !== undefined) el.wrap3DDepthSplit = !!state.wrap3DDepthSplit;
        if (state.wrap3DShowCarrier !== undefined) el.wrap3DShowCarrier = !!state.wrap3DShowCarrier;
        if (state.wrap3DRadius !== undefined) el.wrap3DRadius = parseFloat(state.wrap3DRadius) || 95;
        if (state.wrap3DEllipseZ !== undefined) el.wrap3DEllipseZ = parseFloat(state.wrap3DEllipseZ) || 1.0;
        if (state.wrap3DOffset !== undefined) el.wrap3DOffset = parseFloat(state.wrap3DOffset) || 0;
        if (state.wrap3DRepeat !== undefined) el.wrap3DRepeat = parseInt(state.wrap3DRepeat, 10) || 2;
        if (state.wrap3DRingY !== undefined) el.wrap3DRingY = parseFloat(state.wrap3DRingY) || 0;
        if (state.wrap3DDepthShade !== undefined) el.wrap3DDepthShade = parseFloat(state.wrap3DDepthShade) || 0;
        if (state.wrap3DCarrierColor !== undefined) el.wrap3DCarrierColor = state.wrap3DCarrierColor || '#1e293b';
        el.text3DRoll = state.text3DRoll !== undefined ? state.text3DRoll : 0;
        // 🌟 3D Rozet Öge ve Kabartma
        el.badgeElementMode = state.badgeElementMode || 'emboss';
        el.embossDepth = state.embossDepth !== undefined ? state.embossDepth : 12;
        el.embossScale = state.embossScale !== undefined ? state.embossScale : 85;
        el.embossOffsetY = state.embossOffsetY !== undefined ? state.embossOffsetY : 0;
        el.embossOffsetX = state.embossOffsetX !== undefined ? state.embossOffsetX : 0;
        el.badgeSideColor = state.badgeSideColor || '#cbd5e1';
    }

    function getElementLocalBoundingBox(el) {
        if (!el) return new THREE.Box3();
        if (el._localBoundingBox && !el._localBoundingBox.isEmpty()) {
            return el._localBoundingBox;
        }
        const box = new THREE.Box3();
        if (el.contentGroup) {
            el.contentGroup.updateMatrixWorld(true);
            el.contentGroup.traverse(ch => {
                if (ch.isMesh && ch.geometry && ch !== el.shadowPlane && ch.type !== 'GridHelper') {
                    if (!ch.geometry.boundingBox) ch.geometry.computeBoundingBox();
                    if (ch.geometry.boundingBox) {
                        const b = ch.geometry.boundingBox.clone();
                        let cur = ch;
                        const m = new THREE.Matrix4();
                        while (cur && cur !== el.contentGroup) {
                            m.premultiply(cur.matrix);
                            cur = cur.parent;
                        }
                        b.applyMatrix4(m);
                        box.union(b);
                    }
                }
            });
        }
        if (box.isEmpty()) {
            const m = el.badgeMesh || el.iconMesh || el.textMesh || el.neonPlaneMesh;
            if (m && m.geometry) {
                if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
                if (m.geometry.boundingBox) box.copy(m.geometry.boundingBox);
            }
        }
        if (box.isEmpty()) {
            box.min.set(-50, -50, -10);
            box.max.set(50, 50, 10);
        }
        el._localBoundingBox = box;
        return box;
    }

    function getElementEstimatedDimensions(el) {
        if (!el) return { w: 200, h: 80 };
        try {
            const lBox = getElementLocalBoundingBox(el);
            if (lBox && !lBox.isEmpty()) {
                const scale = (el.planeScale || 1.0);
                const w = Math.max(40, (lBox.max.x - lBox.min.x) * scale);
                const h = Math.max(30, (lBox.max.y - lBox.min.y) * scale);
                return { w: Math.round(w), h: Math.round(h) };
            }
        } catch(e){}
        return { w: 200, h: 80 };
    }

    function getGlobalShadowPlane() {
        if (!scene || !window.THREE) return null;
        if (!globalShadowPlane) {
            const shadowGeo = new THREE.PlaneGeometry(25000, 25000);
            const shadowMat = new THREE.ShadowMaterial({
                opacity: (state && state.shadowOpacity !== undefined) ? state.shadowOpacity : 0.20,
                side: THREE.FrontSide,
                transparent: true,
                depthWrite: false,
                polygonOffset: true,
                polygonOffsetFactor: 1,
                polygonOffsetUnits: 1
            });
            globalShadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
            globalShadowPlane.name = 'globalGroundShadowPlane';
            globalShadowPlane.receiveShadow = true;
            globalShadowPlane.position.set(0, 0, -1);
            globalShadowPlane.rotation.set(0, 0, 0);
            globalShadowPlane.renderOrder = 0;
            scene.add(globalShadowPlane);
        }
        return globalShadowPlane;
    }

    function resolveEffectiveShadowSurface(refEl) {
        if (state && state.shadowSurfaceMode === 'floor') return 'floor';
        if (state && state.shadowSurfaceMode === 'wall') return 'wall';
        if (refEl && (refEl.isBaseAligned || refEl.estateItemId)) return 'floor';
        if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.isAutoActive === 'function' && window.ThreeDSmartSun.isAutoActive()) {
            return 'floor';
        }
        return 'wall';
    }

    function updateGlobalShadowPlaneZ() {
        if (!globalShadowPlane || !window.THREE) return;
        const visibleEls = elements.filter(e => e && e.visible !== false);
        const shadowOpVal = (state && state.shadowOpacity !== undefined) ? (parseFloat(state.shadowOpacity) || 0) : 0;
        globalShadowPlane.visible = (shadowOpVal > 0.005) && visibleEls.length > 0;
        if (!globalShadowPlane.visible) return;

        const activeEl = getActiveElement();
        const refEl = (activeEl && activeEl.visible !== false) ? activeEl : visibleEls[0];

        // 1. Önce Yatık Mod / 4 Köşe / Düzlem eğimi (>18°) varsa zemin düzlemini o perspektife hizala
        const hasPlaneTilt = refEl && refEl.planeGroup && !isSelfPivotedElement(refEl) &&
            (refEl.orientation === 'flat' && (Math.abs(refEl.planePitch || 0) > 0.5 || Math.abs(refEl.planeYaw || 0) > 0.5 || Math.abs(refEl.planeRoll || 0) > 0.5));

        let targetQuat = null;
        let anchorWorldPos = null;

        if (hasPlaneTilt) {
            refEl.planeGroup.updateMatrixWorld(true);
            targetQuat = refEl.planeGroup.quaternion.clone();
            anchorWorldPos = refEl.planeGroup.position.clone();
        } else if (refEl && refEl.contentGroup && !isSelfPivotedElement(refEl)) {
            refEl.contentGroup.updateMatrixWorld(true);
            const cQuat = new THREE.Quaternion();
            const cPos = new THREE.Vector3();
            refEl.contentGroup.getWorldQuaternion(cQuat);
            refEl.contentGroup.getWorldPosition(cPos);
            const contentNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(cQuat).normalize();
            if (contentNormal.y > 0.40) {
                targetQuat = cQuat;
                anchorWorldPos = cPos;
            }
        }

        if (targetQuat && anchorWorldPos) {
            const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(targetQuat).normalize();
            let minProj = 0;
            visibleEls.forEach(e => {
                if (!e.contentGroup) return;
                try {
                    e.contentGroup.updateMatrixWorld(true);
                    const box = new THREE.Box3().setFromObject(e.contentGroup);
                    if (!box.isEmpty()) {
                        const corners = [
                            new THREE.Vector3(box.min.x, box.min.y, box.min.z),
                            new THREE.Vector3(box.min.x, box.min.y, box.max.z),
                            new THREE.Vector3(box.min.x, box.max.y, box.min.z),
                            new THREE.Vector3(box.min.x, box.max.y, box.max.z),
                            new THREE.Vector3(box.max.x, box.min.y, box.min.z),
                            new THREE.Vector3(box.max.x, box.min.y, box.max.z),
                            new THREE.Vector3(box.max.x, box.max.y, box.min.z),
                            new THREE.Vector3(box.max.x, box.max.y, box.max.z)
                        ];
                        for (let i = 0; i < corners.length; i++) {
                            const proj = corners[i].sub(anchorWorldPos).dot(normal);
                            if (proj < minProj) minProj = proj;
                        }
                    }
                } catch (ex) {}
            });
            globalShadowPlane.quaternion.copy(targetQuat);
            globalShadowPlane.position.copy(anchorWorldPos).addScaledVector(normal, minProj - 0.8);
            globalShadowPlane.updateMatrixWorld(true);
            return;
        }

        // 2. Dik Tabela / 3D Model için Zemin Gölgesi: harflerin/modelin tam alt taban çizgisine yatırılmış arazi düzlemi
        const surfaceMode = resolveEffectiveShadowSurface(refEl);
        if (surfaceMode === 'floor' && refEl && refEl.contentGroup) {
            refEl.contentGroup.updateMatrixWorld(true);
            const cQuat = new THREE.Quaternion();
            refEl.contentGroup.getWorldQuaternion(cQuat);

            const lBox = getElementLocalBoundingBox(refEl);
            const localBottomY = lBox ? lBox.min.y : -20;
            const bottomAnchor = new THREE.Vector3(0, localBottomY, 0).applyMatrix4(refEl.contentGroup.matrixWorld);

            const xAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(cQuat).normalize();
            const floorTiltRad = THREE.MathUtils.degToRad(72);
            const prefN = new THREE.Vector3(0, Math.sin(floorTiltRad), Math.cos(floorTiltRad));
            let floorNormal = prefN.clone().addScaledVector(xAxis, -prefN.dot(xAxis));
            if (floorNormal.lengthSq() < 1e-4) {
                floorNormal = new THREE.Vector3(0, 1, 0);
            } else {
                floorNormal.normalize();
            }
            const yAxis = new THREE.Vector3().crossVectors(floorNormal, xAxis).normalize();
            const floorBasis = new THREE.Matrix4().makeBasis(xAxis, yAxis, floorNormal);
            const floorQuat = new THREE.Quaternion().setFromRotationMatrix(floorBasis);

            const elevOffset = (refEl.planeElevation !== undefined) ? (parseFloat(refEl.planeElevation) || 0) : ((state && state.planeElevation) || 0);
            globalShadowPlane.quaternion.copy(floorQuat);
            globalShadowPlane.position.copy(bottomAnchor).addScaledVector(floorNormal, -(elevOffset + 0.5));
            globalShadowPlane.updateMatrixWorld(true);
            return;
        }

        // 3. Dikey Duvar / Arka Plan: tüm görünür ögelerin gerçek min worldZ değerinin hemen gerisinde konumlan
        let minZ = 0;
        visibleEls.forEach(e => {
            if (typeof e.posZ === 'number' && e.posZ < minZ) minZ = e.posZ;
            if (e.contentGroup) {
                try {
                    e.contentGroup.updateMatrixWorld(true);
                    const box = new THREE.Box3().setFromObject(e.contentGroup);
                    if (!box.isEmpty() && box.min.z < minZ) minZ = box.min.z;
                } catch (ex) {}
            }
        });
        globalShadowPlane.quaternion.set(0, 0, 0, 1);
        globalShadowPlane.position.set(0, 0, minZ - 0.8);
        globalShadowPlane.updateMatrixWorld(true);
    }

    function updateShadowPlaneGeometry(el) {
        if (!el || !window.THREE) return;
        if (el.shadowPlane) el.shadowPlane.visible = false;
        updateGlobalShadowPlaneZ();
    }

    function initElementThreeObjects(el) {
        if (!scene || !window.THREE) return;
        if (!el.planeGroup) {
            el.planeGroup = new THREE.Group();
            scene.add(el.planeGroup);

            // 🛡️ Bıçak kesiği ve çakışan koyu kutu hatasını önlemek için tek parça birleşik zemin düzlemi kullanılır
            getGlobalShadowPlane();

            // Eski bağımlılıkları korumak için el.shadowPlane varlığı sürdürülür ancak gizli tutulur
            const shadowPlaneGeo = new THREE.PlaneGeometry(10, 10);
            const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0, transparent: true });
            el.shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
            el.shadowPlane.visible = false;
            el.planeGroup.add(el.shadowPlane);

            el.contentGroup = new THREE.Group();
            el.contentGroup.renderOrder = 1;
            el.planeGroup.add(el.contentGroup);
        }
    }

    function setActiveElement(elementOrId, options = {}) {
        const target = (typeof elementOrId === 'string')
            ? elements.find(e => e.id === elementOrId)
            : elementOrId;
        
        if (!target) {
            activeElementId = null;
            state.selected = false;
            if (gridHelper && gridHelper.parent) {
                gridHelper.parent.remove(gridHelper);
            }
            if (gizmoOverlayEl) gizmoOverlayEl.style.display = 'none';
            if (cornerPinOverlayEl) cornerPinOverlayEl.style.display = 'none';
            const sideBtn = document.getElementById('btnTextFreeCorner');
            if (sideBtn) sideBtn.classList.remove('active');
            if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.hide === 'function') {
                window.ThreeDBoxHandles.hide();
            }
            return;
        }

        const prevActiveId = activeElementId;
        activeElementId = target.id;
        if (prevActiveId !== activeElementId) {
            cornerPins[0] = { x: 0, y: 0 };
        }
        initElementThreeObjects(target);

        // Attach gridHelper to target element's planeGroup
        if (gridHelper) {
            if (gridHelper.parent) gridHelper.parent.remove(gridHelper);
            target.planeGroup.add(gridHelper);
            gridHelper.position.set(0, 0, 0);
            gridHelper.visible = !!(state.selected && state.showPlaneGrid && target.visible !== false);
        }

        syncStateFromActiveElement();

        if (options.select !== false) {
            state.selected = true;
        }

        updatePlaneTransform(target);
        updateContentTransform(target);
        if (state.cornerPinActive && prevActiveId !== activeElementId) {
            updateCornerPinHandlesFromScene();
        }
        syncControlsUI();
        updateElementSelectorUI();

        const visBtn = document.getElementById('threeDVisHeaderBtn');
        if (visBtn) {
            const isVis = target.visible !== false;
            visBtn.innerHTML = isVis ? '<i class="fas fa-eye"></i>' : '<i class="fas fa-eye-slash" style="color:#ef4444;"></i>';
            visBtn.title = isVis ? '3D Ögeyi Gizle (Tuval ve Çıktıdan Gizlenir)' : '3D Ögeyi Göster (Tuval ve Çıktıya Dahil)';
        }

        if (window.TextProTools && typeof window.TextProTools.syncFromElement === 'function') {
            window.TextProTools.syncFromElement(target);
        }
        if (window.TextShapeWrap && typeof window.TextShapeWrap.syncUI === 'function') {
            window.TextShapeWrap.syncUI(target);
        }

        requestRender();
    }

    // 🌟 THREE.JS SAHNE NESNELERİ
    let scene = null;
    let camera = null;
    let renderer = null;
    let canvasEl = null;       // #three-d-layer canvas
    let canvasBadgeEl = null;  // Tuval üstü yüzen 3D/Görsel durum rozeti
    let animFrameId = null;

    let planeGroup = null;     // Açı ve pozisyon alan ana düzlem grubu
    let gridHelper = null;     // Görsel 3D ızgara
    let shadowPlane = null;    // Gerçekçi zemin gölgesi alan şeffaf düzlem
    let globalShadowPlane = null; // 🌟 Sahne geneli kesintisiz birleşik zemin gölge düzlemi (bıçak kesiği ve çakışma önleyici)
    let contentGroup = null;   // Metin ve ögeleri taşıyan grup
    let textMesh = null;       // 3D kabartma harf mesh'i
    let iconMesh = null;       // 3D ikon mesh'i (İğne veya Ok)
    let badgeMesh = null;      // 🌟 3D Rozet / Kalkan / Plaket / Madalyon gövdesi
    let dirLight = null;       // Güneş ışığı
    let ambLight = null;       // Çevre ışığı
    let frontFillLight = null; // Kamera yönü ön yüz dolgu ışığı (gölge atmaz)
    let sunGroup = null;       // 3D Güneş Grubu (Sphere + Halo)
    let sunRayLine = null;     // 3D Işık Hüzmesi Çizgisi

    let loadedFont = null;
    let isDragging = false;
    let dragStart = { x: 0, y: 0 };
    let rawDragPos = { x: 0, y: 0 };
    let dragMode = 'move';     // 'move' | 'rotate'

    // 🎯 4 KÖŞE TUTAMAÇ VERİLERİ (Corner Pin Coordinates)
    const cornerPins = [
        { x: 0, y: 0 }, // P0: Sol-Üst
        { x: 0, y: 0 }, // P1: Sağ-Üst
        { x: 0, y: 0 }, // P2: Sağ-Alt
        { x: 0, y: 0 }  // P3: Sol-Alt
    ];
    let cornerPinOverlayEl = null;
    let gizmoOverlayEl = null;      // 🎯 After Effects 3D Transform Gizmo Overlay
    let axisScreenDirs = {
        x: { x: 1, y: 0 },
        y: { x: 0, y: -1 },
        z: { x: 1, y: 0 }
    };
    let axisPixelsPerUnit = {
        x: 1.0,
        y: 1.0,
        z: 1.0
    };
    let arcScreenTangents = {
        yz: { x: 0, y: 1 },
        xy: { x: 1, y: 0 }
    };
    let gizmoArcPaths = {
        x: [],
        y: [],
        z: []
    };
    let gizmoRingData = {
        x: null,
        y: null,
        z: null
    };
    let lastOriginScreen = { x: 0, y: 0 };

    /**
     * 1. Dinamik Kütüphane Yükleyici
     * Three.js ve Font dosyasını yalnızca ihtiyaç duyulduğunda yükler.
     */
    async function loadThreeLibraries(onProgress) {
        if (state.loaded && window.THREE && loadedFont) {
            return true;
        }

        if (typeof onProgress === 'function') onProgress('3D WebGL Motoru Hazırlanıyor...');

        // 1. Three.js Core yükle (Önce yerel, sonra CDN)
        if (!window.THREE) {
            try {
                await loadScript('./assets/vendor/three.min.js');
            } catch (err) {
                console.warn('[ThreeDEngine] Yerel three.min.js yüklenemedi, CDN deneniyor...', err);
                await loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js');
            }
        }

        if (!window.THREE) {
            throw new Error('Three.js kütüphanesi yüklenemedi.');
        }

        // 1.5. GLTF Loader yükle (Önce yerel assets/vendor, sonra CDN fallback)
        if (!THREE.GLTFLoader) {
            try {
                await loadScript('./assets/vendor/GLTFLoader.js');
            } catch (err) {
                try {
                    await loadScript('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js');
                } catch (e) {}
            }
        }

        // 2. 3D Font yükle
        if (typeof onProgress === 'function') onProgress('3D Font Hazırlanıyor...');
        
        // 🌟 2.1. Önceden yüklenmiş / gömülü font kontrolü (0ms, Sıfır CORS, Çevrimdışı Garantili)
        if (!loadedFont && window.THREE_FONT_HELVETIKER_BOLD) {
            try {
                loadedFont = new THREE.FontLoader().parse(window.THREE_FONT_HELVETIKER_BOLD);
            } catch (e) {
                console.warn('[ThreeDEngine] Önceden yüklenmiş font çözümlenemedi:', e);
            }
        }

        // 🌟 2.2. Yerel script üzerinden yükleme (file:/// protokolünde CORS hatası vermez)
        if (!loadedFont) {
            try {
                await loadScript('./assets/fonts/helvetiker_bold.js');
                if (window.THREE_FONT_HELVETIKER_BOLD) {
                    loadedFont = new THREE.FontLoader().parse(window.THREE_FONT_HELVETIKER_BOLD);
                }
            } catch (e) {
                console.warn('[ThreeDEngine] helvetiker_bold.js yüklenemedi, json deneniyor...', e);
            }
        }

        // 🌟 2.3. Doğrudan JSON / CDN yükleyici (Fallback)
        if (!loadedFont) {
            await new Promise((resolve, reject) => {
                const fontLoader = new THREE.FontLoader();
                const fontUrl = './assets/fonts/helvetiker_bold.typeface.json';

                fontLoader.load(
                    fontUrl,
                    (font) => {
                        loadedFont = font;
                        resolve();
                    },
                    undefined,
                    (err) => {
                        console.warn('[ThreeDEngine] Yerel font yüklenemedi, CDN deneniyor...', err);
                        fontLoader.load(
                            'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/fonts/helvetiker_bold.typeface.json',
                            (font) => {
                                loadedFont = font;
                                resolve();
                            },
                            undefined,
                            (finalErr) => reject(new Error('3D Font yüklenemedi: ' + finalErr))
                        );
                    }
                );
            });
        }

        state.loaded = true;
        return true;
    }

    /**
     * 3D Font için Türkçe ve Özel Karakter Temizleyici / Güvenli Harf Eşleyici
     */
    function sanitizeTextForFont(text, font) {
        if (!text || typeof text !== 'string') return '';
        const map = {
            'İ': 'I', 'ı': 'i',
            'Ş': 'S', 'ş': 's',
            'Ğ': 'G', 'ğ': 'g',
            'Ü': 'U', 'ü': 'u',
            'Ö': 'O', 'ö': 'o',
            'Ç': 'C', 'ç': 'c',
            '₺': 'TL'
        };
        let out = '';
        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            // Önce fontun kendisinde gerçek glif (Türkçe harfler dahil) varsa doğrudan kullan; yoksa güvenli eşlemeye düş
            const hasNativeGlyph = !!(font && font.data && font.data.glyphs && font.data.glyphs[ch]);
            const rep = hasNativeGlyph ? ch : ((map[ch] !== undefined) ? map[ch] : ch);
            if (font && font.data && font.data.glyphs) {
                if (rep.length > 1) {
                    // Çok karakterli karşılık (örn. ₺ -> TL): her harfi ayrı kontrol et
                    for (let k = 0; k < rep.length; k++) {
                        const rc = rep[k];
                        out += font.data.glyphs[rc] ? rc : (font.data.glyphs[rc.toUpperCase()] ? rc.toUpperCase() : ' ');
                    }
                } else if (font.data.glyphs[rep]) {
                    out += rep;
                } else if (font.data.glyphs[rep.toUpperCase()]) {
                    out += rep.toUpperCase();
                } else {
                    out += ' ';
                }
            } else {
                out += rep;
            }
        }
        return out.trim();
    }

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            const existing = document.querySelector(`script[src="${src}"]`);
            if (existing) {
                resolve();
                return;
            }
            const script = document.createElement('script');
            script.src = src;
            script.async = true;
            script.onload = () => resolve();
            script.onerror = (e) => reject(e);
            document.head.appendChild(script);
        });
    }

    /**
     * 2. WebGL Tuvalini ve 3D Sahneyi Başlatma
     */
    function initScene(options = {}) {
        const container = document.getElementById('canvas-container');
        if (!container) return false;

        const w = parseFloat(container.style.width) || container.offsetWidth || 1920;
        const h = parseFloat(container.style.height) || container.offsetHeight || 1080;

        // Mevcut canvas varsa güncelle
        if (!canvasEl) {
            canvasEl = document.createElement('canvas');
            canvasEl.id = 'three-d-layer';
            canvasEl.style.position = 'absolute';
            canvasEl.style.top = '0';
            canvasEl.style.left = '0';
            canvasEl.style.width = '100%';
            canvasEl.style.height = '100%';
            canvasEl.style.zIndex = '54'; // Çizimlerin üstünde, UI tutamaçlarının altında
            canvasEl.style.pointerEvents = 'none'; // Varsayılan: 2D tuval tıklamalarını engellemez
            container.appendChild(canvasEl);
            attachCanvasEvents(canvasEl);
        }

        const targetW = Math.max(1, Math.round(w));
        const targetH = Math.max(1, Math.round(h));
        const sizeChanged = (canvasEl.width !== targetW || canvasEl.height !== targetH);
        if (sizeChanged) {
            canvasEl.width = targetW;
            canvasEl.height = targetH;
        }

        if (!renderer) {
            renderer = new THREE.WebGLRenderer({
                canvas: canvasEl,
                alpha: true,
                antialias: true,
                preserveDrawingBuffer: true
            });
            renderer.setSize(targetW, targetH, false);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        } else if (sizeChanged) {
            renderer.setSize(targetW, targetH, false);
        }

        // Sahne & Kamera (Yalnızca ilk kez oluştur)
        if (!scene) {
            scene = new THREE.Scene();
            const fov = 45;
            const aspect = w / h;
            camera = new THREE.PerspectiveCamera(fov, aspect, 1, 10000);
            camera.position.set(0, 0, 850);
            camera.lookAt(0, 0, 0);

            // Işıklandırma & Dengeli Stüdyo Yansıma Ortamı (Altın/Krom materyalleri beyazlatmadan parlatır)
            try {
                const envCanvas = document.createElement('canvas');
                envCanvas.width = 256;
                envCanvas.height = 128;
                const eCtx = envCanvas.getContext('2d');
                const envGrad = eCtx.createLinearGradient(0, 0, 0, 128);
                envGrad.addColorStop(0.00, '#e2e8f0');
                envGrad.addColorStop(0.22, '#94a3b8');
                envGrad.addColorStop(0.46, '#334155');
                envGrad.addColorStop(0.54, '#475569');
                envGrad.addColorStop(0.75, '#78350f');
                envGrad.addColorStop(1.00, '#1e293b');
                eCtx.fillStyle = envGrad;
                eCtx.fillRect(0, 0, 256, 128);
                // Kontrastlı stüdyo ışık panelleri (Gerçek metalik parıltı için, düz ön yüzde merkez patlaması yapmaz)
                const keyGrad = eCtx.createRadialGradient(56, 22, 2, 56, 22, 34);
                keyGrad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
                keyGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
                eCtx.fillStyle = keyGrad;
                eCtx.fillRect(0, 0, 256, 128);
                const warmGrad = eCtx.createRadialGradient(148, 36, 2, 148, 36, 32);
                warmGrad.addColorStop(0, 'rgba(245, 158, 11, 0.55)');
                warmGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
                eCtx.fillStyle = warmGrad;
                eCtx.fillRect(0, 0, 256, 128);

                const eqTex = new THREE.CanvasTexture(envCanvas);
                eqTex.mapping = THREE.EquirectangularReflectionMapping;
                if (typeof THREE.PMREMGenerator === 'function' && renderer) {
                    const pmrem = new THREE.PMREMGenerator(renderer);
                    pmrem.compileEquirectangularShader();
                    scene.environment = pmrem.fromEquirectangular(eqTex).texture;
                    eqTex.dispose();
                    pmrem.dispose();
                } else {
                    scene.environment = eqTex;
                }
            } catch (envErr) {}

            ambLight = new THREE.AmbientLight(0xffffff, 0.55 + ((state.frontFillIntensity !== undefined ? state.frontFillIntensity : 0.45) * 0.30));
            scene.add(ambLight);

            frontFillLight = new THREE.DirectionalLight(0xffffff, (state.frontFillIntensity !== undefined ? state.frontFillIntensity : 0.45) * 1.25);
            frontFillLight.position.set(-180, 220, 850);
            frontFillLight.castShadow = false;
            scene.add(frontFillLight);

            dirLight = new THREE.DirectionalLight(0xffffff, state.lightIntensity);
            dirLight.position.set(state.sunPosX, state.sunPosY, state.sunPosZ);
            dirLight.castShadow = (parseFloat(state.shadowOpacity) || 0) > 0.005;
            dirLight.shadow.mapSize.width = 2048;
            dirLight.shadow.mapSize.height = 2048;
            dirLight.shadow.camera.near = 50;
            dirLight.shadow.camera.far = 4500;
            const d = 900;
            dirLight.shadow.camera.left = -d;
            dirLight.shadow.camera.right = d;
            dirLight.shadow.camera.top = d;
            dirLight.shadow.camera.bottom = -d;
            dirLight.shadow.bias = -0.00002;
            dirLight.shadow.normalBias = 0.05;
            dirLight.shadow.radius = state.shadowSoftness || 2.5;
            scene.add(dirLight);
            scene.add(dirLight.target);

            // ☀️ 3D Güneş Nesnesi (Gerçek 3D Sahne Ögesi — Varsayılan gizli)
            sunGroup = new THREE.Group();
            sunGroup.position.set(state.sunPosX, state.sunPosY, state.sunPosZ);
            sunGroup.visible = !!state.sunGizmoVisible;
            const sunSphereGeo = new THREE.SphereGeometry(18, 20, 20);
            const sunSphereMat = new THREE.MeshBasicMaterial({ color: 0xffd000 });
            const sunSphere = new THREE.Mesh(sunSphereGeo, sunSphereMat);
            sunSphere.name = 'sunSphere';
            sunGroup.add(sunSphere);

            const sunRingGeo = new THREE.RingGeometry(20, 26, 32);
            const sunRingMat = new THREE.MeshBasicMaterial({
                color: 0xffaa00,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.8
            });
            const sunRing = new THREE.Mesh(sunRingGeo, sunRingMat);
            sunGroup.add(sunRing);
            scene.add(sunGroup);

            const rayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
            const rayMat = new THREE.LineDashedMaterial({
                color: 0xf59e0b,
                dashSize: 12,
                gapSize: 8,
                transparent: true,
                opacity: 0.65
            });
            sunRayLine = new THREE.Line(rayGeo, rayMat);
            sunRayLine.visible = false;
            scene.add(sunRayLine);

            // Ortak 3D Izgara (Grid Helper)
            createOrUpdateGridHelper();
        } else if (camera) {
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        }

        // Sahnedeki tüm kayıtlı ögelerin Three.js nesnelerini hazırla
        elements.forEach(el => initElementThreeObjects(el));

        if (elements.length === 0 && options.createDefault !== false) {
            const defEl = createDefaultElement({ isAutoDefault: true });
            initElementThreeObjects(defEl);
            elements.push(defEl);
            setActiveElement(defEl);
            recreateContentMeshes(defEl);
        } else if (elements.length > 0) {
            const activeEl = getActiveElement();
            if (activeEl) {
                setActiveElement(activeEl);
            }
        }

        // Render döngüsü
        startRenderLoop();
        return true;
    }

    /**
     * 2.05 3D Referans Izgara Boyutlandırma (Ekrana Rahat Sığma & Taşmayı Önleme)
     */
    function createOrUpdateGridHelper() {
        if (typeof THREE === 'undefined' || !scene) return null;
        const container = document.getElementById('canvas-container');
        const w = container ? (parseFloat(container.style.width) || container.offsetWidth || 1920) : 1920;
        const h = container ? (parseFloat(container.style.height) || container.offsetHeight || 1080) : 1080;
        const aspect = (w > 0 && h > 0) ? (w / h) : (16 / 9);
        const visibleH = 704;
        const visibleW = visibleH * aspect;
        const minDim = Math.min(visibleH, visibleW);

        // 🌟 3D Referans Izgarasının Ekrana Rahat Sığması ve Üst/Alt Taşmaları Önlemek İçin:
        // Standart görünür yükseklik 704 birimdir. 500 birim boyut ve 10 bölme (50px hücreler),
        // ızgaranın tuvalin üst ve alt sınırları içinde ~102 birim nefes payıyla rahatça kalmasını sağlar.
        let targetSize = 500;
        if (minDim < 550) {
            targetSize = Math.max(300, Math.floor((minDim * 0.72) / 50) * 50);
        }
        let subdivisions = Math.round(targetSize / 50);
        if (subdivisions % 2 !== 0) subdivisions += 1;

        if (gridHelper && gridHelper.geometry) {
            if (gridHelper.userData && gridHelper.userData.gridSize === targetSize) {
                return gridHelper;
            }
        }

        const wasVisible = gridHelper ? gridHelper.visible : false;
        const parent = gridHelper ? gridHelper.parent : null;
        const pos = gridHelper ? gridHelper.position.clone() : new THREE.Vector3(0, 0, 0);

        if (gridHelper) {
            if (gridHelper.parent) gridHelper.parent.remove(gridHelper);
            if (gridHelper.geometry) gridHelper.geometry.dispose();
            if (gridHelper.material) {
                if (Array.isArray(gridHelper.material)) gridHelper.material.forEach(m => m.dispose());
                else gridHelper.material.dispose();
            }
        }

        gridHelper = new THREE.GridHelper(targetSize, subdivisions, 0x00d2ff, 0x334155);
        gridHelper.rotation.x = Math.PI / 2; // XY düzlemine yatır
        gridHelper.position.copy(pos);
        gridHelper.visible = wasVisible;
        gridHelper.userData = { gridSize: targetSize, subdivisions: subdivisions };

        if (parent) {
            parent.add(gridHelper);
        }
        return gridHelper;
    }

    /**
     * 2.1 Tuval Yeniden Boyutlandırma ve Kamera Adaptasyonu (Görsel Yüklendiğinde / Format Değiştiğinde)
     */
    function resize(w, h) {
        const container = document.getElementById('canvas-container');
        if (!container) return;

        const newW = w || parseFloat(container.style.width) || container.offsetWidth || 1920;
        const newH = h || parseFloat(container.style.height) || container.offsetHeight || 1080;

        if (canvasEl) {
            canvasEl.width = newW;
            canvasEl.height = newH;
            canvasEl.style.width = '100%';
            canvasEl.style.height = '100%';
        }

        if (renderer) {
            renderer.setSize(newW, newH, false);
        }

        if (camera) {
            camera.aspect = newW / newH;
            camera.updateProjectionMatrix();
        }

        if (camera && scene && typeof THREE !== 'undefined') {
            createOrUpdateGridHelper();
        }
        updatePlaneTransform();
        updateContentTransform();
        if (gizmoOverlayEl && state.gizmoActive) updateGizmoPositions();
        if (cornerPinOverlayEl && state.cornerPinActive) updateCornerPinOverlay();
        requestRender();
    }

    /**
     * 3. 3D Vektörel Şekil ve İkon Geometrileri (Procedural THREE.Shape)
     */
    function createPillShape(width = 220, height = 70) {
        const s = new THREE.Shape();
        const r = height / 2;
        const straightW = (width / 2) - r;
        s.moveTo(-straightW, -r);
        s.lineTo(straightW, -r);
        s.absarc(straightW, 0, r, -Math.PI / 2, Math.PI / 2, false);
        s.lineTo(-straightW, r);
        s.absarc(-straightW, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);
        s.closePath();
        return s;
    }

    function createShieldShape(width = 160, height = 180) {
        const s = new THREE.Shape();
        const halfW = width / 2;
        const top = height * 0.45;
        const bottom = -height * 0.55;
        const midY = -height * 0.05;
        s.moveTo(0, top + 10);
        s.quadraticCurveTo(halfW * 0.5, top + 14, halfW, top);
        s.lineTo(halfW, midY);
        s.bezierCurveTo(halfW, bottom * 0.5, halfW * 0.4, bottom * 0.85, 0, bottom);
        s.bezierCurveTo(-halfW * 0.4, bottom * 0.85, -halfW, bottom * 0.5, -halfW, midY);
        s.lineTo(-halfW, top);
        s.quadraticCurveTo(-halfW * 0.5, top + 14, 0, top + 10);
        s.closePath();
        return s;
    }

    function createCardShape(width = 220, height = 120, radius = 16) {
        const s = new THREE.Shape();
        const halfW = width / 2;
        const halfH = height / 2;
        const r = Math.min(radius, halfW, halfH);
        s.moveTo(-halfW + r, -halfH);
        s.lineTo(halfW - r, -halfH);
        s.absarc(halfW - r, -halfH + r, r, -Math.PI / 2, 0, false);
        s.lineTo(halfW, halfH - r);
        s.absarc(halfW - r, halfH - r, r, 0, Math.PI / 2, false);
        s.lineTo(-halfW + r, halfH);
        s.absarc(-halfW + r, halfH - r, r, Math.PI / 2, Math.PI, false);
        s.lineTo(-halfW, -halfH + r);
        s.absarc(-halfW + r, -halfH + r, r, Math.PI, (3 * Math.PI) / 2, false);
        s.closePath();
        return s;
    }

    function createCoinShape(radius = 75) {
        const s = new THREE.Shape();
        s.absarc(0, 0, radius, 0, Math.PI * 2, false);
        return s;
    }

    function createHeartShape(width = 200, height = 200) {
        const s = new THREE.Shape();
        const sx = width / 100;
        const sy = height / 100;
        // SVG path: M50,90 C50,90 5,60 5,30 C5,10 30,10 50,30 C70,10 95,10 95,30 C95,60 50,90 50,90 Z
        // Three.js koordinat sisteminde Y yukarı doğru olduğu için Y ters çevrilir ve (0, 0) merkezlenir
        s.moveTo(0, -40 * sy);
        s.bezierCurveTo(0, -40 * sy, -45 * sx, -10 * sy, -45 * sx, 20 * sy);
        s.bezierCurveTo(-45 * sx, 40 * sy, -20 * sx, 40 * sy, 0, 20 * sy);
        s.bezierCurveTo(20 * sx, 40 * sy, 45 * sx, 40 * sy, 45 * sx, 20 * sy);
        s.bezierCurveTo(45 * sx, -10 * sy, 0, -40 * sy, 0, -40 * sy);
        s.closePath();
        return s;
    }

    function getShapeBounds(shape) {
        if (!shape) {
            return { minX: -100, maxX: 100, minY: -50, maxY: 50, width: 200, height: 100 };
        }
        const shapes = Array.isArray(shape) ? shape : [shape];
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        shapes.forEach(s => {
            if (s && typeof s.extractPoints === 'function') {
                const points = s.extractPoints(12).shape || [];
                points.forEach(p => {
                    if (p.x < minX) minX = p.x;
                    if (p.x > maxX) maxX = p.x;
                    if (p.y < minY) minY = p.y;
                    if (p.y > maxY) maxY = p.y;
                });
            }
        });
        if (minX === Infinity) {
            minX = -100; maxX = 100; minY = -50; maxY = 50;
        }
        return { minX, maxX, minY, maxY, width: maxX - minX || 1, height: maxY - minY || 1 };
    }


    function getNormalizedUVGenerator(minX, maxX, minY, maxY) {
        const w = maxX - minX || 1;
        const h = maxY - minY || 1;
        return {
            generateTopUV: function(geometry, vertices, indexA, indexB, indexC) {
                const ax = (vertices[indexA * 3] - minX) / w;
                const ay = (vertices[indexA * 3 + 1] - minY) / h;
                const bx = (vertices[indexB * 3] - minX) / w;
                const by = (vertices[indexB * 3 + 1] - minY) / h;
                const cx = (vertices[indexC * 3] - minX) / w;
                const cy = (vertices[indexC * 3 + 1] - minY) / h;
                return [
                    new THREE.Vector2(ax, ay),
                    new THREE.Vector2(bx, by),
                    new THREE.Vector2(cx, cy)
                ];
            },
            generateSideWallUV: function() {
                return [
                    new THREE.Vector2(0, 0),
                    new THREE.Vector2(1, 0),
                    new THREE.Vector2(1, 1),
                    new THREE.Vector2(0, 1)
                ];
            }
        };
    }

    function normalizeShapeGeometryUVs(geo, bounds) {
        if (!geo || !geo.attributes || !geo.attributes.position || !bounds) return;
        const pos = geo.attributes.position;
        const w = (bounds.maxX - bounds.minX) || 1;
        const h = (bounds.maxY - bounds.minY) || 1;
        const uvArr = new Float32Array(pos.count * 2);
        for (let i = 0; i < pos.count; i++) {
            uvArr[i * 2] = (pos.getX(i) - bounds.minX) / w;
            uvArr[i * 2 + 1] = (pos.getY(i) - bounds.minY) / h;
        }
        geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    }

    function getIconSvgById(iconId) {
        if (!iconId || iconId === 'none') return null;
        if (typeof iconId === 'string' && iconId.trim().startsWith('<svg')) {
            return iconId;
        }
        if (window.ICON_LIBRARY) {
            for (const catKey of Object.keys(window.ICON_LIBRARY)) {
                const cat = window.ICON_LIBRARY[catKey];
                if (cat && Array.isArray(cat.items)) {
                    const found = cat.items.find(it => it.id === iconId);
                    if (found && found.svg) return found.svg;
                }
            }
        }
        return null;
    }

    function ensureSvgXmlns(svgStr) {
        if (!svgStr) return '';
        if (!svgStr.includes('xmlns=')) {
            return svgStr.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
        }
        return svgStr;
    }

    const svgImageCache = new Map();

    function getSvgImage(iconId, callback) {
        if (!iconId || iconId === 'none') {
            if (typeof callback === 'function') callback(null);
            return;
        }
        if (svgImageCache.has(iconId)) {
            const cached = svgImageCache.get(iconId);
            if (cached && cached.complete) {
                if (typeof callback === 'function') callback(cached);
                return;
            }
        }
        const rawSvg = getIconSvgById(iconId);
        if (!rawSvg) {
            if (typeof callback === 'function') callback(null);
            return;
        }
        try {
            const safeSvg = ensureSvgXmlns(rawSvg);
            const blob = new Blob([safeSvg], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const img = new Image();
            img.onload = () => {
                URL.revokeObjectURL(url);
                svgImageCache.set(iconId, img);
                if (typeof callback === 'function') callback(img);
            };
            img.onerror = () => {
                URL.revokeObjectURL(url);
                if (typeof callback === 'function') callback(null);
            };
            img.src = url;
        } catch(e) {
            if (typeof callback === 'function') callback(null);
        }
    }

    function drawRoundRect(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    function drawShieldPath(ctx, x, y, w, h) {
        const halfW = w / 2;
        const topY = y + 10;
        const midY = y + h * 0.45;
        const botY = y + h;
        ctx.beginPath();
        ctx.moveTo(x + halfW, y);
        ctx.quadraticCurveTo(x + w * 0.75, topY, x + w, topY + 20);
        ctx.lineTo(x + w, midY);
        ctx.bezierCurveTo(x + w, botY * 0.8, x + halfW * 1.3, botY - 10, x + halfW, botY);
        ctx.bezierCurveTo(x + halfW * 0.7, botY - 10, x, botY * 0.8, x, midY);
        ctx.lineTo(x, topY + 20);
        ctx.quadraticCurveTo(x + w * 0.25, topY, x + halfW, y);
        ctx.closePath();
    }

    function drawBadgeText(ctx, mainText, subText, x, y, maxW, textColor, accentColor, align = 'center') {
        ctx.save();
        ctx.textAlign = align;
        ctx.textBaseline = 'middle';

        ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 4;

        const hasSub = !!subText;

        if (hasSub) {
            ctx.fillStyle = textColor || '#ffffff';
            ctx.font = '900 76px "ClassicAmpersand", "Space Grotesk", "Inter", sans-serif';
            let fontSize = 76;
            while (ctx.measureText(mainText).width > maxW && fontSize > 32) {
                fontSize -= 4;
                ctx.font = '900 ' + fontSize + 'px "ClassicAmpersand", "Space Grotesk", "Inter", sans-serif';
            }
            ctx.fillText(mainText, x, y - 32);

            ctx.fillStyle = accentColor || '#f59e0b';
            let subFontSize = Math.round(fontSize * 0.52);
            ctx.font = '700 ' + subFontSize + 'px "ClassicAmpersand", "Space Grotesk", "Inter", sans-serif';
            while (ctx.measureText(subText).width > maxW && subFontSize > 20) {
                subFontSize -= 2;
                ctx.font = '700 ' + subFontSize + 'px "ClassicAmpersand", "Space Grotesk", "Inter", sans-serif';
            }
            ctx.fillText(subText, x, y + 42);
        } else {
            ctx.fillStyle = textColor || '#ffffff';
            let fontSize = 86;
            ctx.font = '900 ' + fontSize + 'px "ClassicAmpersand", "Space Grotesk", "Inter", sans-serif';
            while (ctx.measureText(mainText).width > maxW && fontSize > 32) {
                fontSize -= 4;
                ctx.font = '900 ' + fontSize + 'px "ClassicAmpersand", "Space Grotesk", "Inter", sans-serif';
            }
            ctx.fillText(mainText, x, y);
        }
        ctx.restore();
    }

    
    function getSvgImageFromRaw(rawSvg, callback) {
        if (!rawSvg) { if (typeof callback === 'function') callback(null); return; }
        try {
            const safeSvg = ensureSvgXmlns(rawSvg);
            const blob = new Blob([safeSvg], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const img = new Image();
            img.onload = () => {
                URL.revokeObjectURL(url);
                if (typeof callback === 'function') callback(img);
            };
            img.onerror = () => {
                URL.revokeObjectURL(url);
                if (typeof callback === 'function') callback(null);
            };
            img.src = url;
        } catch(e) {
            if (typeof callback === 'function') callback(null);
        }
    }

    /**
     * 🌟 Birebir 3D Öge: SVG Metnini Güncelleme (Ana Başlık & Alt Başlık)
     */
    function applySvgTextFit(node, str) {
        if (!node || typeof str !== 'string') return;
        const prevStr = (node.textContent || '').trim();
        const prevLen = Math.max(1, prevStr.length);
        const nextLen = str.trim().length;
        const curFs = parseFloat(node.getAttribute('font-size')) || 12;
        if (nextLen > prevLen && nextLen > 0) {
            const ratio = Math.max(0.55, Math.min(1.0, prevLen / nextLen));
            node.setAttribute('font-size', (curFs * ratio).toFixed(1));
            if (node.hasAttribute('letter-spacing')) {
                const origLs = parseFloat(node.getAttribute('letter-spacing')) || 0;
                node.setAttribute('letter-spacing', (origLs * ratio).toFixed(1));
            }
        }
        node.textContent = str;
    }

    function updateSvgText(svgStr, newText, newSubtext) {
        if (!svgStr) return svgStr;
        try {
            const safeSvg = ensureSvgXmlns(svgStr);
            const parser = new DOMParser();
            const doc = parser.parseFromString(safeSvg, 'image/svg+xml');
            if (doc.querySelector('parsererror')) return svgStr;
            const textNodes = Array.from(doc.querySelectorAll('text'));
            if (textNodes.length > 0) {
                // Metinleri dikey (y) ve yatay (x) konum sırasına göre diz (Başlık üstte, değer/alt metin altta)
                textNodes.sort((a, b) => {
                    const yA = parseFloat(a.getAttribute('y')) || 0;
                    const yB = parseFloat(b.getAttribute('y')) || 0;
                    if (Math.abs(yA - yB) > 2) return yA - yB;
                    const xA = parseFloat(a.getAttribute('x')) || 0;
                    const xB = parseFloat(b.getAttribute('x')) || 0;
                    return xA - xB;
                });
                const singleTspans = textNodes.length === 1 ? Array.from(textNodes[0].querySelectorAll('tspan')) : [];
                if (singleTspans.length >= 2) {
                    if (typeof newText === 'string') applySvgTextFit(singleTspans[0], newText);
                    if (typeof newSubtext === 'string') applySvgTextFit(singleTspans[1], newSubtext);
                } else {
                    if (typeof newText === 'string') {
                        applySvgTextFit(textNodes[0], newText);
                    }
                    if (typeof newSubtext === 'string' && textNodes.length > 1) {
                        applySvgTextFit(textNodes[1], newSubtext);
                    }
                }
                return new XMLSerializer().serializeToString(doc.documentElement);
            }
        } catch(e){}
        return svgStr;
    }

    /**
     * 🌟 Birebir 3D Öge: Ramer-Douglas-Peucker (RDP) Poligon Basitleştirici
     */
    function douglasPeucker(points, epsilon) {
        if (!points || points.length <= 2) return points || [];
        let dmax = 0;
        let index = 0;
        const end = points.length - 1;

        for (let i = 1; i < end; i++) {
            const d = perpendicularDistance(points[i], points[0], points[end]);
            if (d > dmax) {
                index = i;
                dmax = d;
            }
        }

        if (dmax > epsilon) {
            const rec1 = douglasPeucker(points.slice(0, index + 1), epsilon);
            const rec2 = douglasPeucker(points.slice(index), epsilon);
            return rec1.slice(0, rec1.length - 1).concat(rec2);
        } else {
            return [points[0], points[end]];
        }
    }

    function perpendicularDistance(p, p1, p2) {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        if (dx === 0 && dy === 0) return Math.hypot(p.x - p1.x, p.y - p1.y);
        const num = Math.abs(dy * p.x - dx * p.y + p2.x * p1.y - p2.y * p1.x);
        const den = Math.hypot(dx, dy);
        return num / den;
    }

    /**
     * 🌟 Birebir 3D Öge: Moore-Neighbor 8-Yönlü Dış Sınır İzleyici
     */
    function traceMooreNeighborContour(grid, width, height, startX = -1, startY = -1) {
        const dx = [0, 1, 1, 1, 0, -1, -1, -1];
        const dy = [-1, -1, 0, 1, 1, 1, 0, -1];

        let sx = startX, sy = startY;
        if (sx < 0 || sy < 0 || !grid[sy * width + sx]) {
            sx = -1; sy = -1;
            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    if (grid[y * width + x]) {
                        sx = x;
                        sy = y;
                        break;
                    }
                }
                if (sx !== -1) break;
            }
        }

        if (sx === -1) return [];

        const contour = [];
        let cx = sx;
        let cy = sy;
        let enterDir = 6;

        contour.push({ x: cx, y: cy });

        const maxSteps = width * height;
        let steps = 0;

        while (steps++ < maxSteps) {
            let foundNext = false;
            let nextX = -1, nextY = -1;
            let nextDir = -1;

            for (let i = 0; i < 8; i++) {
                const dir = (enterDir + i) % 8;
                const nx = cx + dx[dir];
                const ny = cy + dy[dir];

                if (nx >= 0 && nx < width && ny >= 0 && ny < height && grid[ny * width + nx]) {
                    nextX = nx;
                    nextY = ny;
                    nextDir = dir;
                    foundNext = true;
                    break;
                }
            }

            if (!foundNext) break;

            enterDir = (nextDir + 5) % 8;
            cx = nextX;
            cy = nextY;

            if (cx === sx && cy === sy) break;

            contour.push({ x: cx, y: cy });
        }

        return contour;
    }

    const svgSilhouetteCache = new Map();

    /**
     * SVG ViewBox ve Doğal Boyut Çözümleyici
     * SVG'nin en-boy oranını ve hedef 3D boyutlarını kesin olarak hesaplar.
     */
    function parseSvgDimensions(rawSvg) {
        let vbW = 200, vbH = 200;
        if (!rawSvg) return { vbW, vbH, maxDim: 200, scaleFactor: 1, targetW: 220, targetH: 220 };
        const safeSvg = ensureSvgXmlns(rawSvg);
        const vbMatch = safeSvg.match(/viewBox\s*=\s*["']\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s*["']/i);
        if (vbMatch) {
            vbW = Math.abs(parseFloat(vbMatch[3])) || 200;
            vbH = Math.abs(parseFloat(vbMatch[4])) || 200;
        } else {
            const wMatch = safeSvg.match(/\bwidth\s*=\s*["']\s*([\d.]+)/i);
            const hMatch = safeSvg.match(/\bheight\s*=\s*["']\s*([\d.]+)/i);
            if (wMatch && hMatch) {
                vbW = Math.abs(parseFloat(wMatch[1])) || 200;
                vbH = Math.abs(parseFloat(hMatch[1])) || 200;
            }
        }
        if (vbW <= 0) vbW = 200;
        if (vbH <= 0) vbH = 200;
        const maxDim = Math.max(vbW, vbH) || 200;
        const scaleFactor = 220 / maxDim;
        const targetW = vbW * scaleFactor;
        const targetH = vbH * scaleFactor;
        return { vbW, vbH, maxDim, scaleFactor, targetW, targetH };
    }

    /**
     * 🌟 Birebir 3D Öge: SVG'den Otomatik Katı 3D Silüet (THREE.Shape) Çıkarıcı
     * Gökdelen, ağaç, bina, ev, araba gibi katı kütleli ikonları ve hazır rozetleri algılar ve konturlarından 3D model üretir.
     * En-boy oranını SVG viewBox'a 1:1 kilitler; suni letterbox ve kırpılmaları tamamen engeller.
     */
    async function extractSvgSilhouetteShape(rawSvg, targetW = 220, targetH = 220, options = {}) {
        if (!rawSvg || typeof window.THREE === 'undefined') return null;

        const dims = parseSvgDimensions(rawSvg);
        const svgVbW = dims.vbW;
        const svgVbH = dims.vbH;
        const maxVbDim = dims.maxDim;

        // Hedeflenen 3D boyutları SVG'nin doğal en-boy oranına kilitler (asla kareye zorlanmaz)
        let actualTargetW = targetW;
        let actualTargetH = targetH;
        if (!actualTargetW || !actualTargetH || Math.abs(actualTargetW - actualTargetH) < 1) {
            const baseDim = Math.max(actualTargetW || 0, actualTargetH || 0) || 220;
            actualTargetW = (svgVbW / maxVbDim) * baseDim;
            actualTargetH = (svgVbH / maxVbDim) * baseDim;
        }

        const cacheKey = rawSvg.length + '_' + rawSvg.slice(0, 120) + '_' + Math.round(actualTargetW) + '_' + Math.round(actualTargetH);
        if (!options.forceSilhouette && svgSilhouetteCache.has(cacheKey)) {
            return svgSilhouetteCache.get(cacheKey);
        }

        // SVG'nin orijinal en-boy oranına göre dinamik analiz tuvali boyutu (Maksimum 320px - ince detay koruması)
        const maxCanvasDim = 320;
        const W = Math.max(40, Math.round(maxCanvasDim * (svgVbW / maxVbDim)));
        const H = Math.max(40, Math.round(maxCanvasDim * (svgVbH / maxVbDim)));

        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');

        let cleanSvg = ensureSvgXmlns(rawSvg);
        cleanSvg = cleanSvg.replace(/(<svg\b[^>]*?)\s+width="[^"]*"/i, '$1');
        cleanSvg = cleanSvg.replace(/(<svg\b[^>]*?)\s+height="[^"]*"/i, '$1');
        cleanSvg = cleanSvg.replace(/currentColor/g, '#000000');
        cleanSvg = cleanSvg.replace(/preserveAspectRatio="[^"]*"/gi, '');
        // Çizgisel ikonlarda ince çizgileri viewBox oranına göre koru (24x24 Lucide'de şişme yapıp iç boşlukları kapatmaz)
        if (cleanSvg.includes('stroke=') || cleanSvg.includes('stroke-width=') || cleanSvg.includes('fill="none"')) {
            const minVbStroke = Math.max(1.2, maxVbDim * 0.032);
            cleanSvg = cleanSvg.replace(/stroke-width="([^"]*)"/gi, (m, val) => {
                const num = parseFloat(val) || minVbStroke;
                return `stroke-width="${Math.max(minVbStroke, num)}"`;
            });
            if (!cleanSvg.includes('stroke-linecap=')) {
                cleanSvg = cleanSvg.replace('<svg', '<svg stroke-linecap="round" stroke-linejoin="round"');
            }
        }
        cleanSvg = cleanSvg.replace('<svg', `<svg width="${W}" height="${H}" preserveAspectRatio="none"`);

        const blob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const img = new Image();

        try {
            await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
                img.src = url;
            });
        } catch (e) {
            URL.revokeObjectURL(url);
            return null;
        }
        URL.revokeObjectURL(url);

        ctx.drawImage(img, 0, 0, W, H);
        const imgData = ctx.getImageData(0, 0, W, H).data;

        const grid = new Uint8Array(W * H);
        let solidCount = 0;
        let minX = W, maxX = 0, minY = H, maxY = 0;

        for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
                const alpha = imgData[(y * W + x) * 4 + 3];
                if (alpha > 28) {
                    grid[y * W + x] = 1;
                    solidCount++;
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }

        const bboxW = (maxX >= minX) ? (maxX - minX + 1) : 0;
        const bboxH = (maxY >= minY) ? (maxY - minY + 1) : 0;
        const bboxArea = bboxW * bboxH;
        const fillDensity = bboxArea > 0 ? (solidCount / bboxArea) : 0;

        // Katı nesne kontrolü (Sadece saf metin içeren plaketler silüet yapılmaz)
        const totalPixels = W * H;
        if (!options.forceSilhouette) {
            if (/<text\b/i.test(rawSvg)) return null;
            if (solidCount < totalPixels * 0.008) return null; // Çok boş tuval
            if (bboxW < 12 || bboxH < 12) return null;
        } else {
            if (solidCount < totalPixels * 0.005) return null;
        }

        // 🌟 Morfolojik Kapatma (Morphological Closing):
        // 1px'lik antialiasing boşluklarını birbirine bağlar, ince ok uçlarını ve keskin detayları asla koparmaz.
        function morphologicalCloseGrid(srcGrid, width, height, radius = 1) {
            const dilated = new Uint8Array(width * height);
            for (let y = 0; y < height; y++) {
                const minY = Math.max(0, y - radius);
                const maxY = Math.min(height - 1, y + radius);
                for (let x = 0; x < width; x++) {
                    if (!srcGrid[y * width + x]) continue;
                    const minX = Math.max(0, x - radius);
                    const maxX = Math.min(width - 1, x + radius);
                    for (let ny = minY; ny <= maxY; ny++) {
                        for (let nx = minX; nx <= maxX; nx++) {
                            dilated[ny * width + nx] = 1;
                        }
                    }
                }
            }

            const closed = new Uint8Array(width * height);
            for (let y = 0; y < height; y++) {
                const minY = Math.max(0, y - radius);
                const maxY = Math.min(height - 1, y + radius);
                for (let x = 0; x < width; x++) {
                    if (!dilated[y * width + x]) continue;
                    let keep = true;
                    const minX = Math.max(0, x - radius);
                    const maxX = Math.min(width - 1, x + radius);
                    for (let ny = minY; ny <= maxY; ny++) {
                        for (let nx = minX; nx <= maxX; nx++) {
                            if (!dilated[ny * width + nx]) {
                                keep = false;
                                break;
                            }
                        }
                        if (!keep) break;
                    }
                    if (keep) closed[y * width + x] = 1;
                }
            }
            return closed;
        }

        // 🌟 Çoklu Bağlantılı Bileşen Analizi (Multi-Component CCA):
        // İkonlardaki bağımsız veya çatallı tüm önemli parçaları (ok uçları, noktalar, saat ibreleri, ana gövde vb.)
        // tek tek keşfeder ve hepsini 3D silüete dahil eder.
        function findAllComponents(gridData, width, height) {
            const visited = new Uint8Array(width * height);
            const queue = new Int32Array(width * height);
            const comps = [];

            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    const startIdx = y * width + x;
                    if (!gridData[startIdx] || visited[startIdx]) continue;

                    let head = 0, tail = 0;
                    queue[tail++] = startIdx;
                    visited[startIdx] = 1;

                    let count = 0;
                    let cMinX = x, cMaxX = x, cMinY = y, cMaxY = y;
                    let topX = x, topY = y;
                    const indices = [];

                    while (head < tail) {
                        const cur = queue[head++];
                        indices.push(cur);
                        const cx = cur % width;
                        const cy = (cur / width) | 0;
                        count++;

                        if (cx < cMinX) cMinX = cx;
                        if (cx > cMaxX) cMaxX = cx;
                        if (cy < cMinY) {
                            cMinY = cy;
                            topX = cx;
                            topY = cy;
                        } else if (cy === cMinY && cx < topX) {
                            topX = cx;
                        }
                        if (cy > cMaxY) cMaxY = cy;

                        for (let dy = -1; dy <= 1; dy++) {
                            const ny = cy + dy;
                            if (ny < 0 || ny >= height) continue;
                            for (let dx = -1; dx <= 1; dx++) {
                                if (dx === 0 && dy === 0) continue;
                                const nx = cx + dx;
                                if (nx < 0 || nx >= width) continue;
                                const nidx = ny * width + nx;
                                if (gridData[nidx] && !visited[nidx]) {
                                    visited[nidx] = 1;
                                    queue[tail++] = nidx;
                                }
                            }
                        }
                    }

                    // En az 8 piksellik tüm belirgin parçaları al
                    if (count >= 8) {
                        comps.push({
                            size: count,
                            topX: topX,
                            topY: topY,
                            indices: indices,
                            bbox: { minX: cMinX, maxX: cMaxX, minY: cMinY, maxY: cMaxY }
                        });
                    }
                }
            }

            comps.sort((a, b) => b.size - a.size);
            return comps;
        }

        // Doğrudan temiz ızgara üzerinde parça analizi (iç boşlukları eritmemek için kapatma yalnızca parça yoksa fallback olarak uygulanır)
        let components = findAllComponents(grid, W, H);
        if (!components || components.length === 0) {
            const closedFallback = morphologicalCloseGrid(grid, W, H, 1);
            components = findAllComponents(closedFallback, W, H);
        }
        if (!components || components.length === 0) return null;

        // Bir bileşenin kapalı iç boşluklarını (pencereler, anahtar deliği, halka ortası vb.) THREE.Path deliği olarak çıkar
        function extractInteriorHolePaths(compGrid, width, height) {
            const pW = width + 2;
            const pH = height + 2;
            const extVisited = new Uint8Array(pW * pH);
            const q = new Int32Array(pW * pH);
            let qHead = 0, qTail = 0;
            q[qTail++] = 0;
            extVisited[0] = 1;
            const dir4 = [[1,0],[-1,0],[0,1],[0,-1]];
            while (qHead < qTail) {
                const cur = q[qHead++];
                const px = cur % pW;
                const py = (cur / pW) | 0;
                for (let k = 0; k < 4; k++) {
                    const nx = px + dir4[k][0];
                    const ny = py + dir4[k][1];
                    if (nx < 0 || nx >= pW || ny < 0 || ny >= pH) continue;
                    const pIdx = ny * pW + nx;
                    if (extVisited[pIdx]) continue;
                    const gx = nx - 1, gy = ny - 1;
                    const isSolid = (gx >= 0 && gx < width && gy >= 0 && gy < height) ? compGrid[gy * width + gx] : 0;
                    if (!isSolid) {
                        extVisited[pIdx] = 1;
                        q[qTail++] = pIdx;
                    }
                }
            }

            const holeVisited = new Uint8Array(width * height);
            const holePaths = [];
            const hQueue = new Int32Array(width * height);

            for (let hy = 1; hy < height - 1; hy++) {
                for (let hx = 1; hx < width - 1; hx++) {
                    const gIdx = hy * width + hx;
                    if (compGrid[gIdx] || holeVisited[gIdx]) continue;
                    if (extVisited[(hy + 1) * pW + (hx + 1)]) continue;

                    let hHead = 0, hTail = 0;
                    hQueue[hTail++] = gIdx;
                    holeVisited[gIdx] = 1;
                    const hIndices = [];
                    let topX = hx, topY = hy;

                    while (hHead < hTail) {
                        const c = hQueue[hHead++];
                        hIndices.push(c);
                        const cx = c % width;
                        const cy = (c / width) | 0;
                        if (cy < topY || (cy === topY && cx < topX)) { topX = cx; topY = cy; }
                        for (let k = 0; k < 4; k++) {
                            const nx = cx + dir4[k][0];
                            const ny = cy + dir4[k][1];
                            if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
                            const nIdx = ny * width + nx;
                            if (!compGrid[nIdx] && !holeVisited[nIdx] && !extVisited[(ny + 1) * pW + (nx + 1)]) {
                                holeVisited[nIdx] = 1;
                                hQueue[hTail++] = nIdx;
                            }
                        }
                    }

                    if (hIndices.length < 10) continue;
                    const singleHoleGrid = new Uint8Array(width * height);
                    for (let i = 0; i < hIndices.length; i++) singleHoleGrid[hIndices[i]] = 1;
                    const rawHole = traceMooreNeighborContour(singleHoleGrid, width, height, topX, topY);
                    if (!rawHole || rawHole.length < 8) continue;
                    const simpHole = douglasPeucker(rawHole, 0.85);
                    if (!simpHole || simpHole.length < 3) continue;

                    const holePts = simpHole.map(p => ({
                        x: (p.x / width - 0.5) * actualTargetW,
                        y: -(p.y / height - 0.5) * actualTargetH
                    }));
                    // Delikler Saat Yönü (CW / signedArea < 0) olmalıdır
                    let holeArea = 0;
                    for (let i = 0; i < holePts.length; i++) {
                        const j = (i + 1) % holePts.length;
                        holeArea += holePts[i].x * holePts[j].y - holePts[j].x * holePts[i].y;
                    }
                    if (holeArea > 0) holePts.reverse();

                    const hPath = new THREE.Path();
                    hPath.moveTo(holePts[0].x, holePts[0].y);
                    for (let i = 1; i < holePts.length; i++) hPath.lineTo(holePts[i].x, holePts[i].y);
                    hPath.closePath();
                    holePaths.push(hPath);
                }
            }
            return holePaths;
        }

        const shapes = [];
        let totalCompPixels = 0;
        let totalHolesCount = 0;
        const maxComponents = Math.min(96, components.length);
        const largestCompSize = components[0].size;

        for (let cIdx = 0; cIdx < maxComponents; cIdx++) {
            const comp = components[cIdx];
            // En büyük parçaya kıyasla anlamsız mikro toz parçaları (< %0.2) atla
            if (cIdx > 0 && comp.size < Math.max(8, largestCompSize * 0.002)) continue;

            const compGrid = new Uint8Array(W * H);
            for (let i = 0; i < comp.indices.length; i++) {
                compGrid[comp.indices[i]] = 1;
            }

            const rawContour = traceMooreNeighborContour(compGrid, W, H, comp.topX, comp.topY);
            if (!rawContour || rawContour.length < 8) continue;

            const simplified = douglasPeucker(rawContour, 0.85);
            if (!simplified || simplified.length < 3) continue;

            const points3D = simplified.map(p => ({
                x: (p.x / W - 0.5) * actualTargetW,
                y: -(p.y / H - 0.5) * actualTargetH
            }));

            // Counter-Clockwise (CCW) yön kontrolü
            let signedArea = 0;
            for (let i = 0; i < points3D.length; i++) {
                const j = (i + 1) % points3D.length;
                signedArea += points3D[i].x * points3D[j].y - points3D[j].x * points3D[i].y;
            }
            if (signedArea < 0) {
                points3D.reverse();
            }

            const subShape = new THREE.Shape();
            subShape.moveTo(points3D[0].x, points3D[0].y);
            for (let i = 1; i < points3D.length; i++) {
                subShape.lineTo(points3D[i].x, points3D[i].y);
            }
            subShape.closePath();

            const holes = extractInteriorHolePaths(compGrid, W, H);
            if (holes.length > 0) {
                subShape.holes.push(...holes);
                totalHolesCount += holes.length;
            }
            shapes.push(subShape);
            totalCompPixels += comp.size;
        }

        if (shapes.length === 0) return null;

        const finalShape = (shapes.length === 1) ? shapes[0] : shapes;

        // 🌟 Bounding Box: Tüm bileşenlerin ortak kapsayıcı sınırlarını hesapla
        let cMinX = W, cMaxX = 0, cMinY = H, cMaxY = 0;
        for (let i = 0; i < maxComponents; i++) {
            const b = components[i].bbox;
            if (b.minX < cMinX) cMinX = b.minX;
            if (b.maxX > cMaxX) cMaxX = b.maxX;
            if (b.minY < cMinY) cMinY = b.minY;
            if (b.maxY > cMaxY) cMaxY = b.maxY;
        }

        const result = {
            shape: finalShape,
            bounds: {
                minX: -actualTargetW / 2,
                maxX: actualTargetW / 2,
                minY: -actualTargetH / 2,
                maxY: actualTargetH / 2,
                width: actualTargetW,
                height: actualTargetH,
                vbW: actualTargetW,
                vbH: actualTargetH,
                isCircle: false
            },
            pixelBBox: {
                minX: Math.max(0, Math.floor(cMinX - 1)),
                maxX: Math.min(W - 1, Math.ceil(cMaxX + 1)),
                minY: Math.max(0, Math.floor(cMinY - 1)),
                maxY: Math.min(H - 1, Math.ceil(cMaxY + 1)),
                W: W,
                H: H
            },
            isExactSilhouette: true,
            shapesCount: shapes.length,
            holesCount: totalHolesCount,
            solidCount: totalCompPixels || solidCount,
            fillDensity: fillDensity
        };

        svgSilhouetteCache.set(cacheKey, result);
        return result;
    }


    /**
     * Kontrast Renk Hesaplayıcı (Açık renklere koyu, koyu renklere beyaz)
     */
    function getContrastingColor(hex) {
        try {
            if (typeof THREE !== 'undefined' && THREE.Color) {
                const c = new THREE.Color(hex || '#38bdf8');
                const lum = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
                return lum > 0.65 ? '#0f172a' : '#ffffff';
            }
        } catch(e) {}
        return '#ffffff';
    }

    /**
     * 🎨 SVG Akıllı Renklendirici (İkon Renk Değişimi & Katı Silüet / Rozet Uyumu)
     * - Çizgisel ve tek renkli ikonları (Lucide vb.) 100% hedef renge dönüştürür.
     * - Çok renkli zengin ikonlarda (havuz, villa, bina vb.) beyaz yansımaları ve detayları koruyarak
     *   tüm parçaları hedef rengin zengin ton paletine (monochromatic harmony) uyarlar.
     */
    function recolorSvg(rawSvg, targetHexColor, options = {}) {
        if (!rawSvg || !targetHexColor || typeof THREE === 'undefined') return rawSvg;
        try {
            const normalizedInput = ensureSvgXmlns(rawSvg);
            const parser = new DOMParser();
            const doc = parser.parseFromString(normalizedInput, 'image/svg+xml');
            if (doc.querySelector('parsererror')) return rawSvg;
            const svgEl = doc.querySelector('svg');
            if (!svgEl) return rawSvg;

            const targetColor = new THREE.Color(targetHexColor);
            const targetHsl = {};
            targetColor.getHSL(targetHsl);
            const targetIsGrayscale = (targetHsl.s < 0.08);

            // Renk çeşitliliği tespiti
            const allNodes = Array.from(doc.querySelectorAll('*'));
            const uniqueColors = new Set();
            allNodes.forEach(node => {
                const f = (node.getAttribute('fill') || '').trim().toLowerCase();
                const s = (node.getAttribute('stroke') || '').trim().toLowerCase();
                if (f && f !== 'none' && f !== 'transparent' && f !== '#fff' && f !== '#ffffff' && f !== 'white' && !f.startsWith('url(')) {
                    uniqueColors.add(f);
                }
                if (s && s !== 'none' && s !== 'transparent' && s !== '#fff' && s !== '#ffffff' && s !== 'white' && !s.startsWith('url(')) {
                    uniqueColors.add(s);
                }
            });
            const isMultiColor = uniqueColors.size >= 2;

            if (isMultiColor && !options.forceRecolor) {
                // Çok renkli zengin illüstrasyonların (ağaçlar, evler, peyzaj, renkli vektörler)
                // orijinal zengin doğal renklerini koru; parçaları tek bir monokrom renge boğma!
                return rawSvg;
            }

            let svgGradId = null;
            if (options.useGradient) {
                try {
                    let defs = svgEl.querySelector('defs');
                    if (!defs) {
                        defs = doc.createElementNS('http://www.w3.org/2000/svg', 'defs');
                        svgEl.insertBefore(defs, svgEl.firstChild);
                    }
                    const topCol = '#' + new THREE.Color().setHSL(targetHsl.h, Math.min(1.0, targetHsl.s * 1.05), Math.min(0.96, targetHsl.l + 0.16)).getHexString();
                    const botCol = '#' + new THREE.Color().setHSL(targetHsl.h, Math.min(1.0, targetHsl.s * 1.05), Math.max(0.08, targetHsl.l - 0.16)).getHexString();
                    svgGradId = 'threeDGrad_' + Math.round(Math.random() * 100000);
                    defs.innerHTML += `<linearGradient id="${svgGradId}" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stop-color="${topCol}"/>
                        <stop offset="50%" stop-color="${targetHexColor}"/>
                        <stop offset="100%" stop-color="${botCol}"/>
                    </linearGradient>`;
                } catch(e) {}
            }
            const gradFillVal = svgGradId ? ('url(#' + svgGradId + ')') : targetHexColor;

            const rootFill = (svgEl.getAttribute('fill') || '').trim().toLowerCase();
            const rootStroke = (svgEl.getAttribute('stroke') || '').trim().toLowerCase();
            const isRootFillNone = rootFill === 'none';
            const isStrokeIcon = isRootFillNone || rawSvg.includes('stroke="currentColor"') || /stroke-width/i.test(rawSvg);

            allNodes.forEach(node => {
                const tag = node.tagName.toLowerCase();

                // 1. <stop stop-color="...">
                if (tag === 'stop') {
                    const sc = node.getAttribute('stop-color');
                    if (sc && sc !== 'none' && sc !== 'transparent') {
                        try {
                            const c = new THREE.Color(sc);
                            const hsl = {};
                            c.getHSL(hsl);
                            const stopS = targetIsGrayscale ? 0 : Math.max(0.4, targetHsl.s);
                            const newC = new THREE.Color().setHSL(targetHsl.h, stopS, Math.max(0.15, Math.min(0.92, hsl.l)));
                            node.setAttribute('stop-color', '#' + newC.getHexString());
                        } catch(e) {
                            node.setAttribute('stop-color', targetHexColor);
                        }
                    }
                }

                // 2. fill
                const fill = node.getAttribute('fill');
                const hasExplicitFill = (fill !== null && fill !== undefined);
                const isFillNone = hasExplicitFill && (fill.trim().toLowerCase() === 'none' || fill.trim().toLowerCase() === 'transparent');
                const inheritsFillNone = !hasExplicitFill && isRootFillNone;

                if (!hasExplicitFill) {
                    // Sadece fill="none" miras almayan ve stroke ikonu olmayan katı silüet parçalarına fill uygula
                    if (!inheritsFillNone && !isStrokeIcon && (tag === 'polygon' || tag === 'path' || tag === 'circle' || tag === 'rect' || tag === 'ellipse')) {
                        node.setAttribute('fill', gradFillVal);
                    }
                } else if (!isFillNone && !fill.startsWith('url(')) {
                    const lower = fill.toLowerCase().trim();
                    if (lower === 'currentcolor') {
                        node.setAttribute('fill', gradFillVal);
                    } else if (lower === 'white' || lower === '#fff' || lower === '#ffffff') {
                        // Beyaz vurguları/merdivenleri/yansımaları koru
                    } else if (!isMultiColor) {
                        node.setAttribute('fill', gradFillVal);
                    } else {
                        try {
                            const c = new THREE.Color(fill);
                            const hsl = {};
                            c.getHSL(hsl);
                            if (hsl.l > 0.95 && hsl.s < 0.12) {
                                // Beyaz aksan koru
                            } else if (hsl.l < 0.05) {
                                // Siyah kontur koru
                            } else {
                                const newS = targetIsGrayscale ? 0 : Math.max(0.35, targetHsl.s);
                                const newL = targetIsGrayscale ? Math.max(0.18, Math.min(0.96, hsl.l)) : Math.max(0.15, Math.min(0.90, hsl.l));
                                const newC = new THREE.Color().setHSL(targetHsl.h, newS, newL);
                                node.setAttribute('fill', '#' + newC.getHexString());
                            }
                        } catch(e) {
                            node.setAttribute('fill', targetHexColor);
                        }
                    }
                }

                // 3. stroke
                const stroke = node.getAttribute('stroke');
                if (stroke && stroke !== 'none' && stroke !== 'transparent' && !stroke.startsWith('url(')) {
                    const lower = stroke.toLowerCase().trim();
                    if (lower === 'currentcolor') {
                        node.setAttribute('stroke', targetHexColor);
                    } else if (lower === 'white' || lower === '#fff' || lower === '#ffffff') {
                        // Beyaz çizgi vurgularını koru
                    } else if (!isMultiColor) {
                        node.setAttribute('stroke', targetHexColor);
                    } else {
                        try {
                            const c = new THREE.Color(stroke);
                            const hsl = {};
                            c.getHSL(hsl);
                            if (hsl.l > 0.95 && hsl.s < 0.12) {
                                // Beyaz çizgi
                            } else if (hsl.l < 0.05) {
                                // Siyah çizgi
                            } else {
                                const strokeS = targetIsGrayscale ? 0 : Math.max(0.35, targetHsl.s);
                                const strokeL = targetIsGrayscale ? Math.max(0.10, Math.min(0.85, hsl.l)) : Math.max(0.18, Math.min(0.90, hsl.l));
                                const newC = new THREE.Color().setHSL(targetHsl.h, strokeS, strokeL);
                                node.setAttribute('stroke', '#' + newC.getHexString());
                            }
                        } catch(e) {
                            node.setAttribute('stroke', targetHexColor);
                        }
                    }
                } else if (!stroke && isStrokeIcon && (tag === 'polygon' || tag === 'path' || tag === 'circle' || tag === 'rect' || tag === 'ellipse' || tag === 'line' || tag === 'polyline')) {
                    if (!isMultiColor && !hasExplicitFill) {
                        node.setAttribute('stroke', targetHexColor);
                    }
                }
            });

            if (svgEl) {
                if (svgEl.style) {
                    svgEl.style.color = targetHexColor;
                } else if (typeof svgEl.setAttribute === 'function') {
                    svgEl.setAttribute('color', targetHexColor);
                }
            }
            const s = new XMLSerializer();
            return s.serializeToString(doc);
        } catch (ex) {
            console.warn('[ThreeDEngine] recolorSvg hatası:', ex);
            return rawSvg;
        }
    }

    /**
     * 🌟 Birebir 3D Öge: SVG'den Yüksek Çözünürlüklü Vektör Dokusu Oluşturucu
     */
    function createExactSvgTexture(rawSvg, vbW, vbH, onUpdate, iconColor, bgColor, isRound = false, isExactSilhouette = false, options = {}) {
        const dims = parseSvgDimensions(rawSvg);
        const resolvedVbW = vbW || dims.vbW || 200;
        const resolvedVbH = vbH || dims.vbH || 200;

        const maxTexDim = 1024;
        let cw = maxTexDim;
        let ch = Math.round(maxTexDim * ((resolvedVbH || 1) / (resolvedVbW || 1)));
        if ((resolvedVbH || 1) > (resolvedVbW || 1)) {
            ch = maxTexDim;
            cw = Math.round(maxTexDim * ((resolvedVbW || 1) / (resolvedVbH || 1)));
        }
        cw = Math.max(256, Math.min(2048, cw));
        ch = Math.max(256, Math.min(2048, ch));

        let canvas;
        let texture;
        const existingTex = options && options.existingTexture;
        if (existingTex && existingTex.image && existingTex.image.getContext && existingTex.image.width === cw && existingTex.image.height === ch) {
            texture = existingTex;
            canvas = existingTex.image;
        } else {
            canvas = document.createElement('canvas');
            canvas.width = cw;
            canvas.height = ch;
            texture = new THREE.CanvasTexture(canvas);
            texture.minFilter = THREE.LinearFilter;
            texture.magFilter = THREE.LinearFilter;
            if (renderer && renderer.capabilities) {
                texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
            }
        }
        const ctx = canvas.getContext('2d');

        const isShape = !!(options && options.isShape);
        const useGradient = !!(options && options.useGradient);
        const isEstate = !!(options && options.isEstate);
        const hasTransparentBg = (bgColor === 'transparent' || bgColor === 'none' || !!(options && options.transparentBg));

        // 🌟 1. Anında Senkron Taban Rengi: Katı silüet veya şekillerde ilk karede bile boş/transparan kapak görünmesin!
        const baseColor = isExactSilhouette
            ? (iconColor || '#38bdf8')
            : (isShape ? (iconColor || '#38bdf8') : (hasTransparentBg ? 'transparent' : (bgColor || '#ffffff')));

        if (!existingTex && isExactSilhouette && !options.isPurePlane && !isEstate) {
            ctx.fillStyle = baseColor || '#38bdf8';
            ctx.fillRect(0, 0, cw, ch);
        }

        function getFillStyle() {
            if (useGradient && baseColor && baseColor !== 'transparent') {
                try {
                    const c = new THREE.Color(baseColor);
                    const hsl = {};
                    c.getHSL(hsl);
                    const topCol = new THREE.Color().setHSL(hsl.h, Math.min(1.0, hsl.s * 1.05), Math.min(0.96, hsl.l + 0.16));
                    const botCol = new THREE.Color().setHSL(hsl.h, Math.min(1.0, hsl.s * 1.05), Math.max(0.08, hsl.l - 0.16));
                    const grad = ctx.createLinearGradient(0, 0, 0, ch);
                    grad.addColorStop(0, '#' + topCol.getHexString());
                    grad.addColorStop(0.5, '#' + c.getHexString());
                    grad.addColorStop(1, '#' + botCol.getHexString());
                    return grad;
                } catch(e) {}
            }
            return baseColor;
        }

        // 🌟 Rozet ve kartlarda zemin çizilir; silüet, şeffaf zeminli düzlem ve emlak/çit ögelerinde arka plan daima şeffaf kalır!
        // Eğer var olan doku yeniden kullanılıyorsa, önceki görseli img.onload anına kadar temizleme!
        if (!existingTex && !isEstate && !isExactSilhouette && !hasTransparentBg) {
            ctx.save();
            ctx.fillStyle = getFillStyle();
            if (isRound) {
                ctx.beginPath();
                ctx.arc(cw / 2, ch / 2, (cw / 2) - 2, 0, Math.PI * 2);
                ctx.fill();
            } else {
                const r = Math.min(32, cw * 0.12, ch * 0.12);
                drawRoundRect(ctx, 0, 0, cw, ch, r);
                ctx.fill();
            }
            ctx.restore();
        }

        // 2. SVG Akıllı Renklendirme ve Çözünürlük Büyütme
        const skipRecolorForThis = options && (options.skipRecolor || (options.isEstate && !options.forceRecolor));
        let recolored = skipRecolorForThis ? rawSvg : ((iconColor && iconColor !== 'none') ? recolorSvg(rawSvg, iconColor, { isExactSilhouette, bgColor, useGradient, isShape, forceRecolor: !!options.forceRecolor }) : rawSvg);
        let safeSvg = ensureSvgXmlns(recolored);

        // Var olan '1em', '100%' veya küçük piksel boyutlarını temizle ve yüksek çözünürlüğe ölçekle
        safeSvg = safeSvg.replace(/(<svg\b[^>]*?)\s+width="[^"]*"/i, '$1');
        safeSvg = safeSvg.replace(/(<svg\b[^>]*?)\s+height="[^"]*"/i, '$1');

        if (!safeSvg.includes('viewBox=') && resolvedVbW && resolvedVbH) {
            safeSvg = safeSvg.replace('<svg', `<svg viewBox="0 0 ${resolvedVbW} ${resolvedVbH}"`);
        }
        safeSvg = safeSvg.replace(/preserveAspectRatio="[^"]*"/gi, '');
        safeSvg = safeSvg.replace('<svg', `<svg width="${cw}" height="${ch}" preserveAspectRatio="none"`);

        // 3. İkon Tipine Göre Akıllı Renk Analizi:
        // İkon sadece çizgisel/kontur mu (Lucide, stroke="currentColor", fill="none") yoksa dolgulu/metinli mi?
        const hasExplicitFilledContent = /<(rect|polygon|circle|path|ellipse|polyline|text)\b[^>]*\bfill\s*=\s*["'](?!none["']|transparent["'])[^"']+/i.test(safeSvg) || /<image\b/i.test(safeSvg);
        const isStrokeOnly = (/stroke\s*=\s*["']currentColor["']/i.test(safeSvg) || /stroke-width/i.test(safeSvg)) &&
                             !hasExplicitFilledContent;

        if (isStrokeOnly) {
            // Çizgisel ikonlarda zemin rozet/plaket rengi, çizgiler seçili ikon rengi olsun
            // Katı silüette çizgi rengi daima doğrudan seçili ikon rengidir (asla ters kontrast rengi verilmez!)
            const strokeColor = iconColor || (isExactSilhouette ? '#ffffff' : getContrastingColor(baseColor));
            safeSvg = safeSvg.replace(/currentColor/g, strokeColor);
            safeSvg = safeSvg.replace(/stroke="[^"]*"/g, `stroke="${strokeColor}"`);
            const styleTag = `<style>:root, svg { color: ${strokeColor}; stroke: ${strokeColor}; }</style>`;
            safeSvg = safeSvg.replace(/(<svg[^>]*>)/, `$1${styleTag}`);
        } else {
            // Çok renkli / metinli rozetlerde mevcut renkleri ve text fill değerlerini koru
            const resolvedColor = iconColor || '#ffffff';
            safeSvg = safeSvg.replace(/currentColor/g, resolvedColor);
            const hasFillNone = /fill\s*=\s*["']none["']/i.test(safeSvg);
            const shouldInjectFillStyle = !isStrokeOnly && !hasFillNone && (isShape || isExactSilhouette);
            const styleTag = shouldInjectFillStyle
                ? `<style>:root, svg { color: ${resolvedColor}; } polygon:not([fill]), path:not([fill]), rect:not([fill]), circle:not([fill]) { fill: ${resolvedColor}; }</style>`
                : `<style>:root, svg { color: ${resolvedColor}; }</style>`;
            safeSvg = safeSvg.replace(/(<svg[^>]*>)/, `$1${styleTag}`);
        }

        const blob = new Blob([safeSvg], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const img = new Image();
        let triedDataFallback = false;

        texture._svgLoadId = (texture._svgLoadId || 0) + 1;
        const currentLoadId = texture._svgLoadId;
        let resolveReady = null;
        texture._readyPromise = new Promise(res => { resolveReady = res; });

        img.onload = () => {
            if (texture._svgLoadId !== currentLoadId) {
                URL.revokeObjectURL(url);
                if (resolveReady) resolveReady(false);
                return;
            }
            // 4. Yeniden Çizim ve Vektör Bindirme
            ctx.clearRect(0, 0, cw, ch);
            if (isExactSilhouette && !options.isPurePlane && !isEstate) {
                ctx.fillStyle = (options.fallbackFill || iconColor || '#334155');
                ctx.fillRect(0, 0, cw, ch);
            }

            // Zemin Doldurma: Emlak/çit ögeleri hariç rozet/kart zemininde içi asla boş/şeffaf kalmaz.
            // Katı silüetlerde ise arka plan şeffaf bırakılır (kutu/kare gölge ve kare zemin oluşması önlenir),
            // ancak daire rozet ise daima dairesel zemin doldurulur.
            if (!isEstate && !hasTransparentBg) {
                ctx.save();
                ctx.fillStyle = getFillStyle();
                const isCircleShape = isRound || (options && (options.isRound || options.isCircle));
                if (isCircleShape) {
                    ctx.beginPath();
                    ctx.arc(cw / 2, ch / 2, (cw / 2) - 2, 0, Math.PI * 2);
                    ctx.fill();
                } else if (!isExactSilhouette) {
                    const r = Math.min(32, cw * 0.12, ch * 0.12);
                    drawRoundRect(ctx, 0, 0, cw, ch, r);
                    ctx.fill();
                }
                ctx.restore();
            }

            // 5. Vektör Çizimi
            if (isExactSilhouette || isEstate) {
                ctx.drawImage(img, 0, 0, cw, ch);
            } else {
                // Rozet ve Kart Plaket modunda: Rozetler kendi zeminine veya metne sahipse tam boy çizilir
                const hasOwnPlate = isShape || /<rect|<polygon|<circle|<ellipse|<path/i.test(safeSvg) || /<text/i.test(safeSvg);
                if (hasOwnPlate) {
                    ctx.drawImage(img, 0, 0, cw, ch);
                } else {
                    const imgW = img.naturalWidth || img.width || cw;
                    const imgH = img.naturalHeight || img.height || ch;
                    const imgAspect = imgW / imgH;
                    let dw = cw * 0.88;
                    let dh = ch * 0.88;
                    if (imgAspect > (cw / ch)) {
                        dh = dw / imgAspect;
                    } else {
                        dw = dh * imgAspect;
                    }
                    const dx = (cw - dw) / 2;
                    const dy = (ch - dh) / 2;
                    ctx.drawImage(img, dx, dy, dw, dh);
                }
            }

            // 🌟 6. 3D Stüdyo Işık & Gölge Gradyanı Bindirme (Source-Atop ile Şeffaflığı Koruyarak)
            if (useGradient) {
                ctx.save();
                ctx.globalCompositeOperation = 'source-atop';
                const grad = ctx.createLinearGradient(0, 0, 0, ch);
                grad.addColorStop(0, 'rgba(255, 255, 255, 0.40)');
                grad.addColorStop(0.48, 'rgba(255, 255, 255, 0.0)');
                grad.addColorStop(0.52, 'rgba(0, 0, 0, 0.0)');
                grad.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, cw, ch);
                ctx.restore();
            }

            URL.revokeObjectURL(url);
            texture.needsUpdate = true;
            if (resolveReady) resolveReady(true);
            if (typeof onUpdate === 'function') onUpdate(texture);
        };
        img.onerror = (e) => {
            URL.revokeObjectURL(url);
            if (!triedDataFallback && texture._svgLoadId === currentLoadId) {
                triedDataFallback = true;
                try {
                    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(safeSvg);
                    return;
                } catch (fbErr) {}
            }
            if (resolveReady) resolveReady(false);
            console.warn('[ThreeDEngine] SVG doku rasterize edilemedi:', e);
        };
        img.src = url;

        return texture;
    }

    /**
     * 🌟 Birebir 3D Öge: SVG İçeriğini Analiz Edip Otomatik 3D Kontur Silüeti (THREE.Shape) Çıkarıcı
     */
    function createShapeAndBoundsFromSvg(rawSvg, options = {}) {
        if (!rawSvg) return null;

        const dims = parseSvgDimensions(rawSvg);
        const safeSvg = ensureSvgXmlns(rawSvg);
        const parser = new DOMParser();
        const doc = parser.parseFromString(safeSvg, 'image/svg+xml');
        const svgEl = doc.querySelector('svg');
        if (!svgEl) return null;

        const vbW = dims.vbW;
        const vbH = dims.vbH;
        let ox = 0, oy = 0;
        let vb = svgEl.getAttribute('viewBox');
        if (vb) {
            const parts = vb.trim().split(/[\s,]+/).map(parseFloat);
            if (parts.length === 4 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                ox = parts[0]; oy = parts[1];
            }
        }

        const scaleFactor = dims.scaleFactor;
        let targetW = dims.targetW;
        let targetH = dims.targetH;

        let shape = null;
        const shapeMode = options.shapeMode || 'auto';
        let isCircle = (shapeMode === 'coin') || (!options.shapeMode && !!options.isRound);
        let isExactSilhouette = false;

        // 🌟 2D Şekiller İçin Doğrudan Matematiksel Geometri Üretimi (0ms Senkron Çıkarım)
        const isShapeElement = !!(options.isShape || (options.el && options.el.isShape) || options.shapeType || (options.el && options.el.shapeType));
        const detectedShapeType = options.shapeType || (options.el && options.el.shapeType) || '';

        if (isShapeElement) {
            if (detectedShapeType === 'heart' || svgEl.querySelector('path[d*="M50,90"]')) {
                shape = createHeartShape(targetW, targetH);
                isExactSilhouette = true;
            } else if (detectedShapeType === 'circle' || shapeMode === 'coin') {
                const radius = Math.min(targetW, targetH) / 2;
                shape = createCoinShape(radius);
                isCircle = true;
                isExactSilhouette = true;
            } else if (detectedShapeType === 'rectangle') {
                const rx = Math.min(16, targetW / 8, targetH / 8);
                shape = createCardShape(targetW, targetH, rx);
                isExactSilhouette = true;
            } else if (detectedShapeType.includes('line')) {
                const thickness = Math.max(4, (options.el && options.el.shapeBorderWidth) || 4);
                shape = createCardShape(targetW, thickness, Math.min(thickness / 2, 4));
                targetH = thickness;
                isExactSilhouette = true;
            } else {
                const polyNode = svgEl.querySelector('polygon');
                if (polyNode) {
                    const rawPts = (polyNode.getAttribute('points') || '').trim().split(/[\s,]+/).map(parseFloat).filter(n => !isNaN(n));
                    if (rawPts.length >= 6) {
                        shape = new THREE.Shape();
                        for (let i = 0; i < rawPts.length; i += 2) {
                            const tx = (rawPts[i] - ox - vbW / 2) * scaleFactor;
                            const ty = -(rawPts[i + 1] - oy - vbH / 2) * scaleFactor;
                            if (i === 0) shape.moveTo(tx, ty);
                            else shape.lineTo(tx, ty);
                        }
                        shape.closePath();
                        isExactSilhouette = true;
                    }
                }
            }
        }

        const isEstateItem = !!(options.el && options.el.estateItemId);
        const isFenceEl = !!(options.el && (options.el.isFence || (options.el.tags && options.el.tags.includes('çit'))));

        // 🌟 Kontur Önceliği 0: Katı Silüet (Silhouette) Kontrolü (Serbest ikonlar, binalar, evler, ağaçlar vb.)
        // Eğer silüet modu istendiyse, hazır silüet varsa veya emlak mimari ögesiyse, daima gerçek silüeti kullan!
        // (Binaların ve evlerin geniş cephe/duvar rect'leri asla rozet/kart dikdörtgenine dönüştürülmez!)
        const isValidShapeVal = (s) => !!(s && (typeof s.extractPoints === 'function' || (Array.isArray(s) && s.length > 0 && typeof s[0].extractPoints === 'function')));
        if (!shape && !isFenceEl && (shapeMode === 'silhouette' || isEstateItem || (options.cachedSilhouette && isValidShapeVal(options.cachedSilhouette.shape)))) {
            if (options.cachedSilhouette && isValidShapeVal(options.cachedSilhouette.shape)) {
                shape = options.cachedSilhouette.shape;
                isExactSilhouette = true;
            } else {
                const cacheKey = rawSvg.length + '_' + rawSvg.slice(0, 120) + '_' + Math.round(targetW) + '_' + Math.round(targetH);
                if (svgSilhouetteCache.has(cacheKey)) {
                    const cached = svgSilhouetteCache.get(cacheKey);
                    if (cached && isValidShapeVal(cached.shape)) {
                        shape = cached.shape;
                        isExactSilhouette = true;
                    }
                }
            }
        }

        // Eğer kullanıcı silüet modunu seçtiyse / emlak ögesiyse ve henüz önbellekte yoksa arka planda çıkar
        if (!shape && (shapeMode === 'silhouette' || isEstateItem) && options.el) {
            if (isFenceEl) {
                // Tel çit panelleri şeffaf alfa dokusu ile çalıştığı için hafif kart geometrisi kullanır
                shape = createCardShape(targetW, targetH, 2);
            } else {
                extractSvgSilhouetteShape(rawSvg, targetW, targetH, { forceSilhouette: true }).then(res => {
                    if (res && res.shape && options.el) {
                        options.el.cachedSilhouette = res;
                        options.el.isExactSilhouette = true;
                        recreateContentMeshes(options.el);
                        requestRender();
                    }
                });
            }
        }

        // 🌟 Rozet, damga veya kart SVG'lerinde belirgin dış çember / dikdörtgen kontrolü
        // (Sadece serbest silüet veya emlak ögesi DEĞİLSE çalışır)
        if (!shape && shapeMode !== 'silhouette' && !isEstateItem) {
            const circleNodes = Array.from(svgEl.querySelectorAll('circle')).filter(c => !c.closest('defs'));
            let maxR = 0;
            for (const c of circleNodes) {
                const r = parseFloat(c.getAttribute('r')) || 0;
                if (r > maxR) maxR = r;
            }
            const hasEnclosingCircle = maxR >= Math.min(vbW, vbH) * 0.35;
            const isCircleBadge = isCircle || (hasEnclosingCircle && Math.abs(targetW - targetH) <= Math.max(targetW, targetH) * 0.25);

            if (!shape && (shapeMode === 'coin' || (isCircleBadge && shapeMode !== 'card'))) {
                const radius = (Math.min(targetW, targetH) / 2) * 0.98;
                shape = createCoinShape(radius);
                isCircle = true;
            }

            const rectNodes = Array.from(svgEl.querySelectorAll('rect')).filter(r => !r.closest('defs'));
            let bestRect = null;
            let maxArea = 0;
            for (const r of rectNodes) {
                const rw = parseFloat(r.getAttribute('width')) || 0;
                const rh = parseFloat(r.getAttribute('height')) || 0;
                const area = rw * rh;
                if (area > maxArea) {
                    maxArea = area;
                    bestRect = r;
                }
            }
            const hasEnclosingRect = bestRect && maxArea >= (vbW * vbH) * 0.35;

            if (!shape && (shapeMode === 'card' || (hasEnclosingRect && shapeMode !== 'coin'))) {
                const hasExplicitRadius = bestRect && (bestRect.hasAttribute('rx') || bestRect.hasAttribute('ry'));
                const rxRaw = parseFloat(bestRect ? (bestRect.getAttribute('rx') || bestRect.getAttribute('ry') || '16') : '16');
                const rxVal = Math.min(rxRaw * scaleFactor, targetW / 4, targetH / 4);
                const minCorner = hasExplicitRadius ? 1.5 : 8;
                shape = createCardShape(targetW, targetH, Math.max(minCorner, rxVal));
            }
        }

        // Kontur Önceliği 3: SVG içinde belirgin bir <polygon> (bayrak, ribbon, altıgen) var mı?
        // Sadece polygon tüm SVG alanının en az %35'ini kaplıyorsa (arka plan gövdesi ise) kullanılır.
        // Ok uçları (< %35) asla rozet geometrisini gasp edemez!
        const allowEnclosingPoly = (shapeMode !== 'silhouette' && shapeMode !== 'coin' && !(options.el && options.el.userForcedShapeMode));
        if (!shape && allowEnclosingPoly) {
            const polyNodes = Array.from(svgEl.querySelectorAll('polygon')).filter(p => !p.closest('defs'));
            if (polyNodes.length > 0) {
                let bestPoly = null;
                let maxPolyArea = 0;
                for (const poly of polyNodes) {
                    const rawPts = (poly.getAttribute('points') || '').trim().split(/[\s,]+/).map(parseFloat).filter(n => !isNaN(n));
                    if (rawPts.length >= 6) {
                        let pMinX = Infinity, pMaxX = -Infinity, pMinY = Infinity, pMaxY = -Infinity;
                        for (let i = 0; i < rawPts.length; i += 2) {
                            if (rawPts[i] < pMinX) pMinX = rawPts[i];
                            if (rawPts[i] > pMaxX) pMaxX = rawPts[i];
                            if (rawPts[i + 1] < pMinY) pMinY = rawPts[i + 1];
                            if (rawPts[i + 1] > pMaxY) pMaxY = rawPts[i + 1];
                        }
                        const pArea = Math.max(0, pMaxX - pMinX) * Math.max(0, pMaxY - pMinY);
                        if (pArea > maxPolyArea) {
                            maxPolyArea = pArea;
                            bestPoly = { poly, rawPts };
                        }
                    }
                }
                if (bestPoly && maxPolyArea >= (vbW * vbH) * 0.35) {
                    const rawPts = bestPoly.rawPts;
                    shape = new THREE.Shape();
                    for (let i = 0; i < rawPts.length; i += 2) {
                        const tx = (rawPts[i] - ox - vbW / 2) * scaleFactor;
                        const ty = -(rawPts[i + 1] - oy - vbH / 2) * scaleFactor;
                        if (i === 0) shape.moveTo(tx, ty);
                        else shape.lineTo(tx, ty);
                    }
                    shape.closePath();
                }
            }
        }

        // Kontur Önceliği 4: Standart Yüksek Kaliteli 3D Rozet / Plaket (İkonlar ve Genel Ögeler İçin)
        if (!shape) {
            if (shapeMode === 'coin' || (Math.abs(targetW - targetH) <= 6 && options.isRound)) {
                shape = createCoinShape((targetW / 2) * 0.98);
                isCircle = true;
            } else {
                let cardW = targetW;
                let cardH = targetH;
                // Doğal olarak dikdörtgen olan SVG'lerde (örn. 140x200 veya 300x80) SVG'nin kendi en-boy oranını (targetW x targetH) koru!
                const isSvgNaturalRect = Math.abs(vbW - vbH) > 8;
                if (!isSvgNaturalRect && options.cachedSilhouette && options.cachedSilhouette.pixelBBox) {
                    const pbox = options.cachedSilhouette.pixelBBox;
                    const bw = pbox.maxX - pbox.minX + 1;
                    const bh = pbox.maxY - pbox.minY + 1;
                    const aspect = bw / bh;
                    if (aspect < 0.65) {
                        // Dikey/uzun ikonlar (örn. gökdelen) için şık orantılı dikey plaket
                        cardW = Math.max(140, Math.round(targetH * 0.70));
                        cardH = targetH;
                    } else if (aspect > 1.5) {
                        // Yatay ikonlar için şık orantılı yatay plaket
                        cardW = targetW;
                        cardH = Math.max(130, Math.round(targetW * 0.65));
                    }
                }
                const rx = Math.min(22, cardW * 0.16, cardH * 0.16);
                shape = createCardShape(cardW, cardH, Math.max(8, rx));
                targetW = cardW;
                targetH = cardH;
            }
        }

        const bounds = {
            minX: -targetW / 2,
            maxX: targetW / 2,
            minY: -targetH / 2,
            maxY: targetH / 2,
            width: targetW,
            height: targetH,
            vbW: targetW,
            vbH: targetH,
            isCircle
        };

        return { shape, bounds, isExactSilhouette: isExactSilhouette };
    }

    function createBadgeTexture(type, text, subtext, iconId, bgColor, textColor, accentColor, onUpdate, options = {}) {
        let cw = 1024;
        let ch = 512;
        if (type === 'badge_pill') {
            cw = 1024; ch = 326;
        } else if (type === 'badge_shield') {
            cw = 896; ch = 1024;
        } else if (type === 'badge_card') {
            cw = 1024; ch = 560;
        } else if (type === 'badge_coin' || type === 'icon_3d') {
            cw = 1024; ch = 1024;
        }

        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');

        const texture = new THREE.CanvasTexture(canvas);
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        if (renderer && renderer.capabilities) {
            texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        }

        function renderPass(iconImg) {
            ctx.clearRect(0, 0, cw, ch);

            // 1. Zemin Dolgusu
            if (options && options.useGradient && bgColor && bgColor !== 'transparent') {
                try {
                    const c = new THREE.Color(bgColor);
                    const hsl = {};
                    c.getHSL(hsl);
                    const topCol = new THREE.Color().setHSL(hsl.h, Math.min(1.0, hsl.s * 1.05), Math.min(0.96, hsl.l + 0.16));
                    const botCol = new THREE.Color().setHSL(hsl.h, Math.min(1.0, hsl.s * 1.05), Math.max(0.08, hsl.l - 0.16));
                    const bGrad = ctx.createLinearGradient(0, 0, 0, ch);
                    bGrad.addColorStop(0, '#' + topCol.getHexString());
                    bGrad.addColorStop(0.5, '#' + c.getHexString());
                    bGrad.addColorStop(1, '#' + botCol.getHexString());
                    ctx.fillStyle = bGrad;
                } catch(e) {
                    ctx.fillStyle = bgColor || '#0f172a';
                }
            } else {
                ctx.fillStyle = bgColor || '#0f172a';
            }
            ctx.fillRect(0, 0, cw, ch);

            // 2. Yüzey Lüks Sheen Gradyanı
            const sheen = ctx.createLinearGradient(0, 0, cw, ch);
            sheen.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
            sheen.addColorStop(0.35, 'rgba(255, 255, 255, 0.03)');
            sheen.addColorStop(0.7, 'rgba(0, 0, 0, 0.10)');
            sheen.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
            ctx.fillStyle = sheen;
            ctx.fillRect(0, 0, cw, ch);

            // 3. İç Rozet Çerçevesi
            ctx.save();
            ctx.strokeStyle = accentColor || textColor || '#f59e0b';
            ctx.lineWidth = 10;
            ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
            ctx.shadowBlur = 8;

            if (type === 'badge_pill') {
                const r = (ch - 32) / 2;
                drawRoundRect(ctx, 16, 16, cw - 32, ch - 32, r);
                ctx.stroke();
            } else if (type === 'badge_card') {
                drawRoundRect(ctx, 20, 20, cw - 40, ch - 40, 36);
                ctx.stroke();
            } else if (type === 'badge_coin' || type === 'icon_3d') {
                ctx.beginPath();
                ctx.arc(cw / 2, ch / 2, (cw / 2) - 24, 0, Math.PI * 2);
                ctx.stroke();
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(cw / 2, ch / 2, (cw / 2) - 44, 0, Math.PI * 2);
                ctx.stroke();
            } else if (type === 'badge_shield') {
                drawShieldPath(ctx, 24, 24, cw - 48, ch - 48);
                ctx.stroke();
            }
            ctx.restore();

            // 4. İkon ve Metin Yerleşimi
            const hasIcon = !!iconImg;
            const mainStr = (text || '').trim();
            const subStr = (subtext || '').trim();
            const hasRelief = !!options.hasRelief;
            const hasText = !!options.hasText || (!hasRelief && !!(mainStr || subStr));
            const userScale = (options.embossScale !== undefined ? options.embossScale : 85) / 85;
            const offX = (options.embossOffsetX || 0) * 3;
            const offY = -(options.embossOffsetY || 0) * 3;

            function drawFittedImage(img, cx, cy, maxW, maxH) {
                if (!img) return;
                const targetW = maxW;
                const targetH = maxH || maxW;
                const imgW = img.naturalWidth || img.width || 1;
                const imgH = img.naturalHeight || img.height || 1;
                const aspect = imgW / imgH;
                let dw = targetW;
                let dh = targetH;
                if (aspect > (targetW / targetH)) {
                    dh = targetW / aspect;
                } else {
                    dw = targetH * aspect;
                }
                ctx.save();
                ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
                ctx.restore();
            }

            if (type === 'badge_pill') {
                if (hasText) {
                    const iconCenterX = 163;
                    const iconCenterY = ch / 2;
                    const iconBoxSize = 190;

                    ctx.save();
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
                    ctx.beginPath();
                    ctx.arc(iconCenterX, iconCenterY, 95, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = accentColor || textColor || '#f59e0b';
                    ctx.lineWidth = 5;
                    ctx.stroke();
                    ctx.restore();

                    if (!hasRelief && hasIcon) {
                        drawFittedImage(iconImg, iconCenterX + offX, iconCenterY + offY, iconBoxSize * userScale, iconBoxSize * userScale);
                    }

                    const textLeft = 295;
                    const textMaxW = cw - textLeft - 60;
                    drawBadgeText(ctx, mainStr, subStr, textLeft, ch / 2, textMaxW, textColor, accentColor, 'left');
                } else {
                    if (!hasRelief && hasIcon) {
                        const iconBoxSize = (ch - 36) * userScale;
                        drawFittedImage(iconImg, (cw / 2) + offX, (ch / 2) + offY, cw * 0.75, iconBoxSize);
                    }
                }
            } else if (type === 'badge_shield') {
                if (hasText) {
                    if (!hasRelief && hasIcon) {
                        const iconSize = 340 * userScale;
                        const iconY = 320;
                        drawFittedImage(iconImg, (cw / 2) + offX, iconY + offY, iconSize, iconSize);
                    }
                    const textY = 660;
                    drawBadgeText(ctx, mainStr, subStr, cw / 2, textY, cw - 160, textColor, accentColor, 'center');
                } else {
                    if (!hasRelief && hasIcon) {
                        const iconSize = Math.min(cw * 0.75, ch * 0.70) * userScale;
                        drawFittedImage(iconImg, (cw / 2) + offX, (ch / 2) + offY, iconSize, iconSize);
                    }
                }
            } else if (type === 'badge_card') {
                if (hasText) {
                    const iconCenterX = 180;
                    const iconCenterY = ch / 2;
                    const iconBoxSize = 200;

                    ctx.save();
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
                    drawRoundRect(ctx, iconCenterX - 100, iconCenterY - 100, 200, 200, 26);
                    ctx.fill();
                    ctx.strokeStyle = accentColor || textColor || '#f59e0b';
                    ctx.lineWidth = 4;
                    ctx.stroke();
                    ctx.restore();

                    if (!hasRelief && hasIcon) {
                        drawFittedImage(iconImg, iconCenterX + offX, iconCenterY + offY, 170 * userScale, 170 * userScale);
                    }

                    const textLeft = 330;
                    const textMaxW = cw - textLeft - 50;
                    drawBadgeText(ctx, mainStr, subStr, textLeft, ch / 2, textMaxW, textColor, accentColor, 'left');
                } else {
                    if (!hasRelief && hasIcon) {
                        drawFittedImage(iconImg, (cw / 2) + offX, (ch / 2) + offY, cw * 0.8, (ch - 60) * userScale);
                    }
                }
            } else if (type === 'badge_coin' || type === 'icon_3d') {
                if (hasText) {
                    if (!hasRelief && hasIcon) {
                        const iconSize = 400 * userScale;
                        const iconY = 410;
                        drawFittedImage(iconImg, (cw / 2) + offX, iconY + offY, iconSize, iconSize);
                    }
                    drawBadgeText(ctx, mainStr, subStr, cw / 2, 770, cw - 200, textColor, accentColor, 'center');
                } else {
                    if (!hasRelief && hasIcon) {
                        const iconSize = (cw - 120) * userScale;
                        drawFittedImage(iconImg, (cw / 2) + offX, (ch / 2) + offY, iconSize, iconSize);
                    }
                }
            }

            texture.needsUpdate = true;
            if (typeof onUpdate === 'function') onUpdate();
        }

        // Pass 1: Senkron çizim
        let initialImg = null;
        const rawSvgToRender = options.sourceSvg || state.customIconSvg;
        const iconKey = rawSvgToRender ? ('raw_' + rawSvgToRender.length + '_' + rawSvgToRender.slice(0, 40)) : iconId;

        if (iconKey && iconKey !== 'none' && svgImageCache.has(iconKey)) {
            const cached = svgImageCache.get(iconKey);
            if (cached && cached.complete) initialImg = cached;
        }
        renderPass(initialImg);

        // Pass 2: Asenkron (eğer önbellekte yoksa)
        if (!initialImg) {
            if (rawSvgToRender) {
                getSvgImageFromRaw(rawSvgToRender, (loadedImg) => {
                    if (loadedImg) {
                        svgImageCache.set(iconKey, loadedImg);
                        renderPass(loadedImg);
                    }
                });
            } else if (iconId && iconId !== 'none') {
                getSvgImage(iconId, (loadedImg) => {
                    if (loadedImg) {
                        renderPass(loadedImg);
                    }
                });
            }
        }

        return texture;
    }

    /**
     * 🌟 3D Rozet Kabartma Heykelcik Üretici (3D Relief / Emboss Mesh)
     * - Emlak ögeleri, mimari yapılar veya ikonları rozet yüzeyinden öne çıkan gerçek 3D kabartma gövde olarak üretir.
     */
    function createBadgeReliefMesh(el, badgeType, badgeDepth, cGroup, badgeW, badgeH, hasText) {
        if (!el || !cGroup) return null;
        if (el.reliefMesh) {
            cGroup.remove(el.reliefMesh);
            if (el.reliefMesh.geometry) el.reliefMesh.geometry.dispose();
            if (el.reliefMesh.material) {
                if (Array.isArray(el.reliefMesh.material)) el.reliefMesh.material.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
                else { if (el.reliefMesh.material.map) el.reliefMesh.material.map.dispose(); el.reliefMesh.material.dispose(); }
            }
            el.reliefMesh = null;
        }

        const elementSvg = el.sourceSvg || (el.selectedIconId && el.selectedIconId !== 'none' ? getIconSvgById(el.selectedIconId) : null) || el.customIconSvg;
        if (!elementSvg) return null;

        const shapeRes = createShapeAndBoundsFromSvg(elementSvg, {
            shapeMode: 'silhouette',
            cachedSilhouette: el.cachedSilhouette,
            el: el
        });
        if (!shapeRes || !shapeRes.shape) return null;

        let targetCenterX = 0;
        let targetCenterY = 0;
        let targetAreaW = 100;
        let targetAreaH = 80;

        if (badgeType === 'badge_pill') {
            if (hasText) {
                targetCenterX = -65;
                targetCenterY = 0;
                targetAreaW = 65;
                targetAreaH = 55;
            } else {
                targetCenterX = 0;
                targetCenterY = 0;
                targetAreaW = 175;
                targetAreaH = 55;
            }
        } else if (badgeType === 'badge_card') {
            if (hasText) {
                targetCenterX = -55;
                targetCenterY = 0;
                targetAreaW = 85;
                targetAreaH = 85;
            } else {
                targetCenterX = 0;
                targetCenterY = 0;
                targetAreaW = 180;
                targetAreaH = 95;
            }
        } else if (badgeType === 'badge_shield') {
            if (hasText) {
                targetCenterX = 0;
                targetCenterY = 25;
                targetAreaW = 110;
                targetAreaH = 85;
            } else {
                targetCenterX = 0;
                targetCenterY = 5;
                targetAreaW = 125;
                targetAreaH = 125;
            }
        } else {
            // coin / icon_3d
            if (hasText) {
                targetCenterX = 0;
                targetCenterY = 15;
                targetAreaW = 95;
                targetAreaH = 80;
            } else {
                targetCenterX = 0;
                targetCenterY = 0;
                targetAreaW = 120;
                targetAreaH = 120;
            }
        }

        const userScale = (el.embossScale !== undefined ? el.embossScale : 85) / 100;
        const offsetX = el.embossOffsetX || 0;
        const offsetY = el.embossOffsetY || 0;
        const reliefDepth = Math.max(2, Math.min(60, el.embossDepth !== undefined ? el.embossDepth : 12));

        const bW = shapeRes.bounds.width || 1;
        const bH = shapeRes.bounds.height || 1;
        const fitScale = Math.min(targetAreaW / bW, targetAreaH / bH) * userScale;

        const uvGen = getNormalizedUVGenerator(shapeRes.bounds.minX, shapeRes.bounds.maxX, shapeRes.bounds.minY, shapeRes.bounds.maxY);
        const reliefExtrudeOpts = {
            depth: reliefDepth,
            bevelEnabled: !!el.bevelEnabled,
            bevelThickness: Math.min(0.8, el.bevelThickness || 1.0),
            bevelSize: Math.min(0.6, el.bevelSize || 0.8),
            bevelSegments: 2,
            curveSegments: 16,
            UVGenerator: uvGen
        };

        const reliefGeo = new THREE.ExtrudeGeometry(shapeRes.shape, reliefExtrudeOpts);
        reliefGeo.center();

        const reliefTex = createExactSvgTexture(
            elementSvg,
            shapeRes.bounds.vbW,
            shapeRes.bounds.vbH,
            () => requestRender(),
            el.frontColor,
            'transparent',
            false,
            true,
            {
                useGradient: !!el.useGradient,
                isEstate: !!el.estateItemId,
                forceRecolor: !!el._userHasChangedColor
            }
        );

        const reliefFrontMat = new THREE.MeshStandardMaterial({
            map: reliefTex,
            roughness: el.roughness !== undefined ? el.roughness : 0.55,
            metalness: el.metalness !== undefined ? el.metalness : 0.08,
            transparent: true,
            alphaTest: 0.04,
            depthWrite: true,
            side: THREE.DoubleSide
        });

        const reliefSideColor = el.sideColor || (el.estateItemId ? '#52361b' : '#334155');
        const reliefSideMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(reliefSideColor),
            roughness: 0.6,
            metalness: 0.1,
            side: THREE.DoubleSide
        });

        if (reliefGeo.groups && reliefGeo.groups.length >= 2) {
            const lidGroup = reliefGeo.groups[0];
            const halfLid = Math.floor(lidGroup.count / 2);
            // lidGroup.start = Back cap -> reliefSideMat (index 1)
            reliefGeo.groups[0] = { start: lidGroup.start, count: halfLid, materialIndex: 1 };
            // lidGroup.start + halfLid = Front cap -> reliefFrontMat (index 0)
            reliefGeo.groups.splice(1, 0, { start: lidGroup.start + halfLid, count: lidGroup.count - halfLid, materialIndex: 0 });
        }

        const reliefMesh = new THREE.Mesh(reliefGeo, [reliefFrontMat, reliefSideMat]);
        reliefMesh.scale.set(fitScale, fitScale, 1.0);
        reliefMesh.position.x = targetCenterX + offsetX;
        reliefMesh.position.y = targetCenterY + offsetY;
        reliefMesh.position.z = (badgeDepth / 2) + (reliefDepth / 2) + 0.3;
        reliefMesh.castShadow = true;
        reliefMesh.receiveShadow = true;
        cGroup.add(reliefMesh);
        el.reliefMesh = reliefMesh;
        return reliefMesh;
    }

    function createPinShape() {
        const s = new THREE.Shape();
        s.moveTo(0, 0);
        s.bezierCurveTo(-14, 22, -24, 42, -24, 60);
        // Dış hat saat yönünde (clockwise) çizilmeli (üzerinden geçmesi için true)
        s.absarc(0, 60, 24, Math.PI, 0, true);
        s.bezierCurveTo(24, 42, 14, 22, 0, 0);

        const hole = new THREE.Path();
        // Delik (hole) dış hattın tersi yönünde (counter-clockwise) olmalı
        hole.absarc(0, 60, 9, 0, Math.PI * 2, false);
        s.holes.push(hole);
        return s;
    }

    function createArrowShape() {
        const s = new THREE.Shape();
        // ExtrudeGeometry'nin düzgün çalışması için dış hattı saat yönünün tersine (CCW) çiziyoruz
        s.moveTo(0, 50);
        s.lineTo(-24, 18);
        s.lineTo(-10, 18);
        s.lineTo(-10, -35);
        s.lineTo(10, -35);
        s.lineTo(10, 18);
        s.lineTo(24, 18);
        s.lineTo(0, 50);
        return s;
    }

    /**
     * 3.5. Hızlı Renk & Doku Güncelleyici (0ms Gecikme, Sıfır Geometri Yeniden Üretimi)
     */
    let colorUpdateRaf = null;
    let pendingColorEl = null;

    function updateBadgeTextureOnly(el) {
        if (!el || !el.badgeMesh) return;
        const type = el.elementType;
        let newTex = null;

        if (type === 'element_3d' && el.sourceSvg) {
            if (!el.sourceSvgOriginal) el.sourceSvgOriginal = el.sourceSvg;
            const rawSource = el.sourceSvgOriginal || el.sourceSvg;
            const shouldRecolor = !!(el._userHasChangedColor && el.frontColor);
            const recoloredSvg = shouldRecolor ? recolorSvg(rawSource, el.frontColor, { forceRecolor: true }) : rawSource;
            const shouldUpdateText = !!el._userHasChangedText;
            const svgToRender = shouldUpdateText ? updateSvgText(recoloredSvg, el.text, el.badgeSubtext) : recoloredSvg;
            const shapeMode = el.shapeMode || (el.isExactSilhouette ? 'silhouette' : (el.isRound ? 'coin' : 'card'));
            const isPurePlaneUpd = (el.shapeMode === 'plane') || (el.depth !== undefined && el.depth <= 0);
            const solidUpd = (!isPurePlaneUpd && window.ThreeDBadgeSolid && typeof window.ThreeDBadgeSolid.analyzeAndTightenSvg === 'function')
                ? window.ThreeDBadgeSolid.analyzeAndTightenSvg(svgToRender, {
                    shapeMode: shapeMode,
                    isEstate: !!el.estateItemId,
                    isFence: !!(el.isFence || (el.tags && el.tags.includes('çit'))),
                    isShape: !!(el.isShape || el.shapeType),
                    isPurePlane: isPurePlaneUpd
                })
                : null;
            const effectiveSvgUpd = (solidUpd && solidUpd.svg) ? solidUpd.svg : svgToRender;
            const isRound = (shapeMode === 'coin');
            const res = createShapeAndBoundsFromSvg(effectiveSvgUpd, {
                isRound: isRound,
                shapeMode: shapeMode,
                cachedSilhouette: el.cachedSilhouette,
                el: el,
                isShape: !!(el.isShape || el.shapeType),
                shapeType: el.shapeType
            });
            if (res && res.bounds) {
                const bounds = res.bounds;
                const isExactSilhouette = !!res.isExactSilhouette;
                const isSolidBadgeUpd = !!(solidUpd && solidUpd.isSolidPlate && !isExactSilhouette);
                const mat = Array.isArray(el.badgeMesh.material) ? el.badgeMesh.material[0] : el.badgeMesh.material;
                if (mat && !mat.map && isExactSilhouette && !el.useGradient && !el.isMultiColorSvg && !(/<text\b/i.test(effectiveSvgUpd))) {
                    mat.color.set(el.frontColor || '#ffffff');
                    mat.needsUpdate = true;
                    requestRender();
                    return;
                }
                const existingTex = (mat && mat.map) ? mat.map : null;

                createExactSvgTexture(
                    effectiveSvgUpd,
                    bounds.vbW,
                    bounds.vbH,
                    (readyTex) => {
                        if (!el || !el.badgeMesh) return;
                        const curMat = Array.isArray(el.badgeMesh.material) ? el.badgeMesh.material[0] : el.badgeMesh.material;
                        if (curMat) {
                            if (curMat.map && curMat.map !== readyTex) {
                                try { curMat.map.dispose(); } catch(e) {}
                            }
                            curMat.map = readyTex;
                            curMat.needsUpdate = true;
                            requestRender();
                        }
                    },
                    el.frontColor,
                    isSolidBadgeUpd ? (solidUpd.plateFillColor || el.badgeBgColor) : el.badgeBgColor,
                    bounds.isCircle,
                    isExactSilhouette,
                    { 
                        useGradient: !!el.useGradient, 
                        isShape: !!(el.isShape || el.isSurfaceBase),
                        isEstate: !!el.estateItemId,
                        fallbackFill: isSolidBadgeUpd ? (solidUpd.plateFillColor || el.frontColor || '#334155') : undefined,
                        forceRecolor: !!el._userHasChangedColor,
                        skipRecolor: shouldRecolor,
                        transparentBg: isSolidBadgeUpd ? false : (el.badgeBgColor === 'transparent'),
                        existingTexture: existingTex
                    }
                );
            }
        } else if (type && (type.startsWith('badge_') || type === 'icon_3d')) {
            const elementSvg = el.sourceSvg || (el.selectedIconId && el.selectedIconId !== 'none' ? getIconSvgById(el.selectedIconId) : null) || el.customIconSvg;
            const hasElement = !!elementSvg;
            const elementMode = el.badgeElementMode || 'emboss';
            const hasText = !el.show3DText && !!((el.text || '').trim() || (el.badgeSubtext || '').trim());
            newTex = createBadgeTexture(
                type,
                el.show3DText ? '' : el.text,
                el.show3DText ? '' : el.badgeSubtext,
                el.selectedIconId,
                el.badgeBgColor || '#ffffff',
                el.frontColor,
                el.frontColor,
                () => requestRender(),
                {
                    useGradient: !!el.useGradient,
                    sourceSvg: (elementMode === 'flat') ? elementSvg : null,
                    elementMode: elementMode,
                    embossScale: el.embossScale !== undefined ? el.embossScale : 85,
                    embossOffsetX: el.embossOffsetX || 0,
                    embossOffsetY: el.embossOffsetY || 0,
                    hasRelief: (elementMode === 'emboss') && hasElement,
                    hasText: hasText
                }
            );
            if (newTex) {
                const mat = Array.isArray(el.badgeMesh.material) ? el.badgeMesh.material[0] : el.badgeMesh.material;
                if (mat) {
                    if (mat.map && mat.map !== newTex) {
                        try { mat.map.dispose(); } catch(e) {}
                    }
                    mat.map = newTex;
                    mat.needsUpdate = true;
                    requestRender();
                }
            }
        }

        if (el.reliefMesh) {
            const elementSvg = el.sourceSvg || (el.selectedIconId && el.selectedIconId !== 'none' ? getIconSvgById(el.selectedIconId) : null) || el.customIconSvg;
            if (elementSvg) {
                const reliefShapeRes = createShapeAndBoundsFromSvg(elementSvg, { forceSilhouette: true });
                if (reliefShapeRes && reliefShapeRes.bounds) {
                    const rTex = createExactSvgTexture(
                        elementSvg,
                        reliefShapeRes.bounds.vbW,
                        reliefShapeRes.bounds.vbH,
                        () => requestRender(),
                        el.frontColor,
                        'transparent',
                        false,
                        true,
                        {
                            useGradient: !!el.useGradient,
                            isEstate: !!el.estateItemId,
                            forceRecolor: !!el._userHasChangedColor
                        }
                    );
                    const rMat = Array.isArray(el.reliefMesh.material) ? el.reliefMesh.material[0] : el.reliefMesh.material;
                    if (rMat) {
                        if (rMat.map && rMat.map !== rTex) {
                            try { rMat.map.dispose(); } catch(e) {}
                        }
                        rMat.map = rTex;
                        rMat.needsUpdate = true;
                        requestRender();
                    }
                }
            }
        }
    }

    function applySvgOrMeshTextUpdate(el) {
        if (el && el.elementType === 'element_3d' && el.sourceSvg && !el.show3DText && el.badgeMesh) {
            const mat = Array.isArray(el.badgeMesh.material) ? el.badgeMesh.material[0] : el.badgeMesh.material;
            if (mat && mat.map) {
                updateBadgeTextureOnly(el);
                return;
            }
        }
        recreateContentMeshes();
    }

    function queueBadgeTextureUpdate(el) {
        pendingColorEl = el;
        if (!colorUpdateRaf) {
            colorUpdateRaf = requestAnimationFrame(() => {
                colorUpdateRaf = null;
                if (pendingColorEl) {
                    const target = pendingColorEl;
                    pendingColorEl = null;
                    updateBadgeTextureOnly(target);
                }
            });
        }
    }

    /**
     * 🌟 3D Metin Ön Yüz UV Koordinatlarını Bounding Box ile [0, 1] Aralığına Normalize Etme
     * (Böylece gradyanlar, akrilik neon dokuları ve desenler harflerin ön yüzeyine kusursuz oturur)
     */
    function normalizeTextMeshUVs(geometry) {
        if (!geometry || !geometry.attributes || !geometry.attributes.position || !geometry.attributes.uv) return;
        try {
            geometry.computeBoundingBox();
            const bb = geometry.boundingBox;
            if (!bb) return;
            const w = (bb.max.x - bb.min.x) || 1;
            const h = (bb.max.y - bb.min.y) || 1;
            const posAttr = geometry.attributes.position;
            const uvAttr = geometry.attributes.uv;
            const frontZ = bb.max.z - 0.25;

            for (let i = 0; i < posAttr.count; i++) {
                const z = posAttr.getZ(i);
                if (z >= frontZ) {
                    const x = posAttr.getX(i);
                    const y = posAttr.getY(i);
                    const u = Math.max(0.001, Math.min(0.999, (x - bb.min.x) / w));
                    const v = Math.max(0.001, Math.min(0.999, (y - bb.min.y) / h));
                    uvAttr.setXY(i, u, v);
                }
            }
            uvAttr.needsUpdate = true;
        } catch (e) {
            console.warn('[ThreeD] normalizeTextMeshUVs hatası:', e);
        }
    }

    /**
     * 🌟 Göz Alıcı Lazer & Akrilik Neon Ön Yüz Dokusu (Hot Core + Vibrant Edge Glow)
     */
    function createNeonFaceTexture(neonColorHex, baseColorHex, intensity) {
        if (typeof document === 'undefined' || typeof THREE === 'undefined') return null;
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 512;
            canvas.height = 512;
            const ctx = canvas.getContext('2d');

            const nCol = new THREE.Color(neonColorHex || '#00f0ff');
            const hsl = {};
            nCol.getHSL(hsl);

            const intProgress = Math.max(0.1, Math.min(1.0, (intensity !== undefined ? intensity : 80) / 100));

            // 1. Akkor Parlak Beyaz-Neon Lazer Çekirdek (Hot Core)
            const coreCol = new THREE.Color().setHSL(hsl.h, Math.max(0.05, 0.20 - intProgress * 0.15), 0.98);
            // 2. Canlı, Ultra-Doygun Elektrik Neon Tonu
            const vibrantCol = new THREE.Color().setHSL(hsl.h, 1.0, 0.55);
            // 3. Derin, Yoğun Neon Gövde Tonu
            const deepCol = new THREE.Color().setHSL(hsl.h, 1.0, Math.max(0.20, 0.45 - intProgress * 0.15));

            // Zemin: Derin ve canlı neon rengi
            ctx.fillStyle = '#' + deepCol.getHexString();
            ctx.fillRect(0, 0, 512, 512);

            // Dikey degrade (üst ve alt koyu, ortada akkor lazer/ışık bandı)
            const grad = ctx.createLinearGradient(0, 0, 0, 512);
            grad.addColorStop(0, '#' + deepCol.getHexString());
            grad.addColorStop(0.15, '#' + vibrantCol.getHexString());
            grad.addColorStop(0.40, '#' + coreCol.getHexString());
            grad.addColorStop(0.50, '#ffffff'); // Tam ortada akkor beyaz lazer çekirdeği
            grad.addColorStop(0.60, '#' + coreCol.getHexString());
            grad.addColorStop(0.85, '#' + vibrantCol.getHexString());
            grad.addColorStop(1, '#' + deepCol.getHexString());

            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 512, 512);

            // Merkez radyal akrilik parlama (pleksi kutu harf hissi)
            const radGrad = ctx.createRadialGradient(256, 256, 8, 256, 256, 255);
            const coreAlpha = Math.min(0.98, 0.40 + intProgress * 0.58);
            radGrad.addColorStop(0, `rgba(255, 255, 255, ${coreAlpha})`);
            radGrad.addColorStop(0.25, '#' + vibrantCol.getHexString());
            radGrad.addColorStop(0.70, '#' + deepCol.getHexString());
            radGrad.addColorStop(1, 'rgba(0, 0, 0, 0.30)');
            ctx.fillStyle = radGrad;
            ctx.fillRect(0, 0, 512, 512);

            const tex = new THREE.CanvasTexture(canvas);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            return tex;
        } catch(e) {
            return null;
        }
    }

    /**
     * 🌟 2D Yüksek Çözünürlüklü Saber Neon Dokusu Üretici
     * (Saf Neon, Alev, Dönme, Elektrik, Kıvılcım, Gökkuşağı efektleri ile çok katmanlı akkor ışıma)
     */
    function createSaberTextTexture(text, options) {
        if (typeof document === 'undefined' || typeof THREE === 'undefined') return null;
        try {
            const rawText = (text || '').trim() || 'METİN';
            const lines = rawText.split('\n');
            const preset = (options && options.preset) || 'fully-lit';
            const neonColorHex = (options && options.neonColor) || '#00f0ff';
            const intensity = (options && options.intensity !== undefined) ? options.intensity : 80;
            const spread = (options && options.spread !== undefined) ? options.spread : 50;

            const intProg = Math.max(0.1, Math.min(1.0, intensity / 100));
            const spreadProg = Math.max(0.2, Math.min(1.5, (spread > 0 ? spread : 50) / 50));

            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            const fontSize = 160;
            const fontFamily = '"Space Grotesk", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
            ctx.font = `900 ${fontSize}px ${fontFamily}`;

            let maxLineWidth = 0;
            lines.forEach(l => {
                const w = ctx.measureText(l).width;
                if (w > maxLineWidth) maxLineWidth = w;
            });
            maxLineWidth = Math.ceil(maxLineWidth);

            const lineSpacing = fontSize * 1.15;
            const totalTextH = lines.length * lineSpacing;

            const paddingX = Math.ceil(100 * spreadProg);
            const paddingY = Math.ceil(90 * spreadProg);

            const canvasW = Math.max(256, maxLineWidth + paddingX * 2);
            const canvasH = Math.max(128, Math.ceil(totalTextH + paddingY * 2));

            canvas.width = canvasW;
            canvas.height = canvasH;

            ctx.font = `900 ${fontSize}px ${fontFamily}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            const cx = canvasW / 2;
            const startY = (canvasH / 2) - ((lines.length - 1) * lineSpacing) / 2;

            ctx.save();

            if (preset === 'fire') {
                // 🔥 FIRE (Alev): Altın sarı tepe, turuncu-kırmızı gövde, akkor merkez filament
                const grad = ctx.createLinearGradient(0, startY - fontSize * 0.5, 0, startY + totalTextH);
                grad.addColorStop(0, '#fff3b0');
                grad.addColorStop(0.25, '#ffb703');
                grad.addColorStop(0.65, '#fb8500');
                grad.addColorStop(1, '#d90429');

                // 1. Duman ve ısı halesi (Geniş yayılım)
                ctx.shadowColor = '#d90429';
                ctx.shadowBlur = Math.round(70 * spreadProg * intProg);
                ctx.strokeStyle = '#d90429';
                ctx.lineWidth = 26;
                ctx.globalAlpha = 0.35 * intProg;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

                // 2. Parlak alev korası
                ctx.shadowColor = '#ff6600';
                ctx.shadowBlur = Math.round(35 * spreadProg * intProg);
                ctx.strokeStyle = '#ff9900';
                ctx.lineWidth = 14;
                ctx.globalAlpha = 0.70 * intProg;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

                // 3. Alev gövdesi dolgusu
                ctx.shadowColor = '#ffaa00';
                ctx.shadowBlur = Math.round(15 * intProg);
                ctx.fillStyle = grad;
                ctx.globalAlpha = 0.95;
                lines.forEach((l, i) => ctx.fillText(l, cx, startY + i * lineSpacing));

                // 4. Akkor beyaz-sarı iç çekirdek
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = 4;
                ctx.strokeStyle = '#fff9db';
                ctx.lineWidth = 4;
                ctx.globalAlpha = 1.0;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

            } else if (preset === 'vortex') {
                // 🌪️ VORTEX (Dönme): Kozmik mor, eflatun ve neon camgöbeği
                const grad = ctx.createLinearGradient(cx - maxLineWidth / 2, startY, cx + maxLineWidth / 2, startY + totalTextH);
                grad.addColorStop(0, '#4cc9f0');
                grad.addColorStop(0.5, '#f72585');
                grad.addColorStop(1, '#7209b7');

                // 1. Kozmik dış aura
                ctx.shadowColor = '#b5179e';
                ctx.shadowBlur = Math.round(65 * spreadProg * intProg);
                ctx.strokeStyle = '#7209b7';
                ctx.lineWidth = 24;
                ctx.globalAlpha = 0.38 * intProg;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

                // 2. Canlı eflatun korona
                ctx.shadowColor = '#f72585';
                ctx.shadowBlur = Math.round(30 * spreadProg * intProg);
                ctx.strokeStyle = '#f72585';
                ctx.lineWidth = 12;
                ctx.globalAlpha = 0.75 * intProg;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

                // 3. Işıltılı gövde dolgusu
                ctx.shadowColor = '#4cc9f0';
                ctx.shadowBlur = Math.round(14 * intProg);
                ctx.fillStyle = grad;
                ctx.globalAlpha = 0.95;
                lines.forEach((l, i) => ctx.fillText(l, cx, startY + i * lineSpacing));

                // 4. Lazer çekirdek
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = 4;
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 4;
                ctx.globalAlpha = 1.0;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

            } else if (preset === 'electric') {
                // ⚡ ELECTRIC (Elektrik): Yüksek voltaj buz mavisi ve elektrik arkı
                const cyan = '#00f0ff';
                const deepBlue = '#0066ff';

                // 1. Yüksek voltaj difüz aura
                ctx.shadowColor = deepBlue;
                ctx.shadowBlur = Math.round(60 * spreadProg * intProg);
                ctx.strokeStyle = deepBlue;
                ctx.lineWidth = 24;
                ctx.globalAlpha = 0.40 * intProg;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

                // 2. Yoğun elektrik korona
                ctx.shadowColor = cyan;
                ctx.shadowBlur = Math.round(28 * spreadProg * intProg);
                ctx.strokeStyle = cyan;
                ctx.lineWidth = 12;
                ctx.globalAlpha = 0.85 * intProg;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

                // 3. Neon tüp dolgusu
                ctx.shadowColor = cyan;
                ctx.shadowBlur = Math.round(12 * intProg);
                ctx.fillStyle = cyan;
                ctx.globalAlpha = 0.90;
                lines.forEach((l, i) => ctx.fillText(l, cx, startY + i * lineSpacing));

                // 4. Beyaz akkor deşarj teli
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = 5;
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 4.5;
                ctx.globalAlpha = 1.0;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

            } else if (preset === 'sparks') {
                // 💫 SPARKS (Kıvılcım): Sıcak kehribar ve akkor altın filamenti
                const amber = '#f59e0b';
                const gold = '#fbbf24';
                const grad = ctx.createLinearGradient(0, startY - fontSize * 0.5, 0, startY + totalTextH);
                grad.addColorStop(0, '#fffbeb');
                grad.addColorStop(0.5, gold);
                grad.addColorStop(1, '#d97706');

                // 1. Akkor altın halesi
                ctx.shadowColor = amber;
                ctx.shadowBlur = Math.round(65 * spreadProg * intProg);
                ctx.strokeStyle = amber;
                ctx.lineWidth = 25;
                ctx.globalAlpha = 0.38 * intProg;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

                // 2. Kıvılcım korona
                ctx.shadowColor = gold;
                ctx.shadowBlur = Math.round(30 * spreadProg * intProg);
                ctx.strokeStyle = gold;
                ctx.lineWidth = 13;
                ctx.globalAlpha = 0.75 * intProg;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

                // 3. Altın tüp dolgusu
                ctx.shadowColor = gold;
                ctx.shadowBlur = Math.round(14 * intProg);
                ctx.fillStyle = grad;
                ctx.globalAlpha = 0.95;
                lines.forEach((l, i) => ctx.fillText(l, cx, startY + i * lineSpacing));

                // 4. Kıvılcım beyaz çekirdeği
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = 4;
                ctx.strokeStyle = '#fffbeb';
                ctx.lineWidth = 4;
                ctx.globalAlpha = 1.0;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

            } else if (preset === 'rainbow') {
                // 🌈 RAINBOW (Gökkuşağı): Spektrum boydan boya renk gradyanı
                const grad = ctx.createLinearGradient(cx - maxLineWidth / 2, 0, cx + maxLineWidth / 2, 0);
                grad.addColorStop(0.00, '#ff0055');
                grad.addColorStop(0.18, '#ff7700');
                grad.addColorStop(0.36, '#ffdd00');
                grad.addColorStop(0.54, '#00e676');
                grad.addColorStop(0.72, '#00d2ff');
                grad.addColorStop(0.88, '#2979ff');
                grad.addColorStop(1.00, '#aa00ff');

                // 1. Spektrum dış aura
                ctx.shadowColor = '#00d2ff';
                ctx.shadowBlur = Math.round(65 * spreadProg * intProg);
                ctx.strokeStyle = grad;
                ctx.lineWidth = 24;
                ctx.globalAlpha = 0.45 * intProg;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

                // 2. Sıcak taraf ikinci aura
                ctx.shadowColor = '#ff0055';
                ctx.shadowBlur = Math.round(35 * spreadProg * intProg);
                ctx.strokeStyle = grad;
                ctx.lineWidth = 14;
                ctx.globalAlpha = 0.75 * intProg;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

                // 3. Gökkuşağı gövde dolgusu
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = Math.round(12 * intProg);
                ctx.fillStyle = grad;
                ctx.globalAlpha = 0.95;
                lines.forEach((l, i) => ctx.fillText(l, cx, startY + i * lineSpacing));

                // 4. Akkor beyaz çekirdek
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = 4;
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 3.5;
                ctx.globalAlpha = 0.95;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

            } else {
                // ✨ FULLY-LIT (Saf Neon - Kullanıcı rengi ile)
                const nCol = neonColorHex || '#00f0ff';

                // 1. Geniş atmosferik neon aura
                ctx.shadowColor = nCol;
                ctx.shadowBlur = Math.round(60 * spreadProg * intProg);
                ctx.strokeStyle = nCol;
                ctx.lineWidth = 24;
                ctx.globalAlpha = 0.40 * intProg;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

                // 2. Canlı iç korona
                ctx.shadowColor = nCol;
                ctx.shadowBlur = Math.round(28 * spreadProg * intProg);
                ctx.strokeStyle = nCol;
                ctx.lineWidth = 12;
                ctx.globalAlpha = 0.80 * intProg;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));

                // 3. Neon tüp gövdesi
                ctx.shadowColor = nCol;
                ctx.shadowBlur = Math.round(12 * intProg);
                ctx.fillStyle = nCol;
                ctx.globalAlpha = 0.92;
                lines.forEach((l, i) => ctx.fillText(l, cx, startY + i * lineSpacing));

                // 4. Akkor beyaz merkez tüpü
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = 4;
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 4;
                ctx.globalAlpha = 1.0;
                lines.forEach((l, i) => ctx.strokeText(l, cx, startY + i * lineSpacing));
            }

            ctx.restore();

            const tex = new THREE.CanvasTexture(canvas);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.generateMipmaps = false;
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.needsUpdate = true;

            return {
                texture: tex,
                canvasW: canvasW,
                canvasH: canvasH,
                fontSize: fontSize
            };
        } catch (e) {
            console.warn('[ThreeD] createSaberTextTexture hatası:', e);
            return null;
        }
    }

    /**
     * 🌟 3D Sahnede Metin Neon Düzlemini Güncelleme (Yöntem A: 2D Saber Düzlem Tabelası)
     */
    function updateNeonPlane(targetEl) {
        const el = targetEl || getActiveElement();
        if (!el || !el.contentGroup) return;

        // 3D metin her zaman saf 3D extrusion/kabartma olarak kalır. 2D düzlem varsa temizle
        if (el.neonPlaneMesh) {
            el.contentGroup.remove(el.neonPlaneMesh);
            if (el.neonPlaneMesh.geometry) el.neonPlaneMesh.geometry.dispose();
            if (el.neonPlaneMesh.material) {
                if (el.neonPlaneMesh.material.map) el.neonPlaneMesh.material.map.dispose();
                el.neonPlaneMesh.material.dispose();
            }
            el.neonPlaneMesh = null;
        }
        if (el.textMesh) {
            el.textMesh.visible = true;
        }
    }

    /**
     * 🌟 Eski 3D Metin Tel Kafes Çizgilerini Temizleme (Eski Yöntemi Kaldırma)
     */
    function applyNeonEdgesToTextMesh(targetEl) {
        const el = targetEl || getActiveElement();
        if (!el || !el.textMesh) return;

        const oldGroup = el.textMesh.getObjectByName('neonEdgeGroup');
        if (oldGroup) {
            el.textMesh.remove(oldGroup);
            oldGroup.traverse(ch => {
                if (ch.geometry) ch.geometry.dispose();
                if (ch.material) ch.material.dispose();
            });
        }
        const oldFrontOverlay = el.textMesh.getObjectByName('neonFrontGlowMesh');
        if (oldFrontOverlay) {
            el.textMesh.remove(oldFrontOverlay);
            if (oldFrontOverlay.geometry) oldFrontOverlay.geometry.dispose();
            if (oldFrontOverlay.material) oldFrontOverlay.material.dispose();
        }
    }

    /**
     * 🌟 Neon Efektini Anlık Güncelleme (2D Saber Düzlemi, İkon Emissive Işıması)
     */
    function updateNeonEffect(targetEl) {
        const el = targetEl || getActiveElement();
        if (!el || !el.contentGroup) return;

        const neonColHex = el.neonColor || state.neonColor || '#00f0ff';
        const neonFrontInt = (el.neonFrontIntensity !== undefined) ? el.neonFrontIntensity : (state.neonFrontIntensity || 0);

        // 1. Eski tel kafes çizgilerini temizle
        applyNeonEdgesToTextMesh(el);

        // 2. 2D Saber Neon Düzlemini Güncelle (Yöntem A)
        updateNeonPlane(el);

        // 3. İğne / Ok gibi ek 3D ikonlar varsa onların da neon renginde parlamasını sağla
        if (el.iconMesh && Array.isArray(el.iconMesh.material) && el.iconMesh.material[0]) {
            const m0 = el.iconMesh.material[0];
            if (neonFrontInt > 0) {
                const frontProg = Math.max(0, Math.min(1.0, neonFrontInt / 100));
                m0.emissive.set(neonColHex);
                m0.emissiveIntensity = frontProg * 3.5;
                m0.toneMapped = false;
            } else {
                m0.emissive.set(0x000000);
                m0.emissiveIntensity = 0;
                m0.toneMapped = true;
            }
            m0.needsUpdate = true;
        }

        // 4. Alt metin grubu varsa
        const subGroup = el.contentGroup.getObjectByName('threeDSubtextGroup');
        if (subGroup) {
            subGroup.traverse(node => {
                if (node.isMesh && Array.isArray(node.material) && node.material[0]) {
                    if (neonFrontInt > 0) {
                        const frontProg = Math.max(0, Math.min(1.0, neonFrontInt / 100));
                        node.material[0].emissive.set(neonColHex);
                        node.material[0].emissiveIntensity = frontProg * 3.5;
                        node.material[0].toneMapped = false;
                    } else {
                        node.material[0].emissive.set(0x000000);
                        node.material[0].emissiveIntensity = 0;
                        node.material[0].toneMapped = true;
                    }
                    node.material[0].needsUpdate = true;
                }
            });
        }

        requestRender();
    }

    function updateElementColorsFast(targetEl, options = {}) {
        const el = targetEl || getActiveElement();
        if (!el || !el.contentGroup) return;

        const onlySide = !!options.onlySide;
        const onlyFront = !!options.onlyFront;

        if (el === getActiveElement()) {
            if (!onlySide && state.frontColor) {
                el.frontColor = state.frontColor;
            }
            if (!onlyFront && state.sideColor) {
                el.sideColor = state.sideColor;
                if (!el.badgeSideColor) el.badgeSideColor = state.sideColor;
            }
            if (!onlySide && !onlyFront && state.badgeBgColor) el.badgeBgColor = state.badgeBgColor;
            if (!onlySide) {
                if (state.text3DMode !== 'separate') {
                    el.text3DColor = el.frontColor || state.frontColor || el.text3DColor;
                    state.text3DColor = el.text3DColor;
                } else if (state.text3DColor) {
                    el.text3DColor = state.text3DColor;
                }
            }
        }

        const sideColorHex = el.sideColor || '#cbd5e1';
        const effectiveSide = el.badgeSideColor || sideColorHex;

        // 🌟 1. YAN KALINLIK RENK GÜNCELLEMESİ (onlyFront DEĞİLSE ÇALIŞIR)
        if (!onlyFront) {
            // Düz renk seçildiğinde yan kalınlık doku kaydını temizle (varsa all dokusunu ön yüze aktar)
            if (el._textureConfigs) {
                if (el._textureConfigs.all) {
                    const prevAll = el._textureConfigs.all;
                    el._textureConfigs.face = Object.assign({}, prevAll);
                    delete el._textureConfigs.all;
                }
                delete el._textureConfigs.frame;
            }

            // Yan yüz renkleri (material[1] ve el.sideMesh) - Doku map'ini temizleyip düz renge dön
            const seenSideMats = new Set();
            el.contentGroup.traverse((node) => {
                if (node.isMesh) {
                    if (node.userData && node.userData.isShapeWrapCarrier) return;
                    if (Array.isArray(node.material) && node.material[1]) {
                        const m1 = node.material[1];
                        if (seenSideMats.has(m1)) return;
                        seenSideMats.add(m1);
                        if (m1.map) {
                            m1.map.dispose();
                            m1.map = null;
                        }
                        m1.color.set(effectiveSide);
                        m1.roughness = (el.roughness !== undefined && el.roughness !== null) ? Math.min(1.0, el.roughness + 0.15) : 0.65;
                        m1.metalness = (el.metalness !== undefined && el.metalness !== null) ? Math.max(0.05, el.metalness - 0.05) : 0.08;
                        m1.needsUpdate = true;
                        if (node.userData) node.userData.baseSideHex = effectiveSide;
                    }
                    if (node === el.sideMesh && node.material && !Array.isArray(node.material)) {
                        const sm = node.material;
                        if (sm.map) {
                            sm.map.dispose();
                            sm.map = null;
                        }
                        sm.color.set(effectiveSide);
                        sm.roughness = (el.roughness !== undefined && el.roughness !== null) ? Math.min(1.0, el.roughness + 0.15) : 0.65;
                        sm.metalness = (el.metalness !== undefined && el.metalness !== null) ? Math.max(0.05, el.metalness - 0.05) : 0.08;
                        sm.needsUpdate = true;
                    }
                }
            });

            if (onlySide) {
                if (window.ThreeDTextures && typeof window.ThreeDTextures.syncUI === 'function') {
                    window.ThreeDTextures.syncUI();
                }
                requestRender();
                return;
            }
        }

        // 🌟 2. ÖN YÜZ RENK GÜNCELLEMESİ (onlySide DEĞİLSE ÇALIŞIR)
        if (el._textureConfigs) {
            if (el._textureConfigs.all) {
                const prevAll = el._textureConfigs.all;
                el._textureConfigs.frame = Object.assign({}, prevAll);
                delete el._textureConfigs.all;
            }
            delete el._textureConfigs.face;
        }

        const frontColorHex = el.frontColor || '#ffffff';
        const text3DColorHex = el.text3DColor || frontColorHex;

        // Pin / Ok gibi standart geometriler
        if (el.iconMesh && Array.isArray(el.iconMesh.material) && el.iconMesh.material[0]) {
            const m0 = el.iconMesh.material[0];
            if (el.useGradient) {
                if (m0.map) m0.map.dispose();
                m0.map = createColorGradientTexture(frontColorHex);
                m0.color.set(0xffffff);
            } else {
                if (m0.map) {
                    m0.map.dispose();
                    m0.map = null;
                }
                m0.color.set(frontColorHex);
                m0.roughness = (el.roughness !== undefined && el.roughness !== null) ? el.roughness : 0.5;
                m0.metalness = (el.metalness !== undefined && el.metalness !== null) ? el.metalness : 0.1;
            }
            m0.needsUpdate = true;
        }

        // 3D Metin Mesh'leri
        if (el.textMesh) {
            const seenFrontMats = new Set();
            const sharedGradTex = el.useGradient ? createColorGradientTexture(text3DColorHex) : null;
            el.textMesh.traverse(node => {
                if (node.isMesh && node.material) {
                    if (node.userData && node.userData.isShapeWrapCarrier) return;
                    const m0 = Array.isArray(node.material) ? node.material[0] : node.material;
                    if (!m0 || seenFrontMats.has(m0)) return;
                    seenFrontMats.add(m0);
                    if (el.useGradient) {
                        if (m0.map && m0.map !== sharedGradTex) m0.map.dispose();
                        m0.map = sharedGradTex;
                        m0.color.set(0xffffff);
                        if (node.userData) node.userData.baseFrontHex = '#ffffff';
                    } else {
                        if (m0.map) {
                            m0.map.dispose();
                            m0.map = null;
                        }
                        m0.color.set(text3DColorHex);
                        m0.roughness = (el.roughness !== undefined && el.roughness !== null) ? el.roughness : 0.5;
                        m0.metalness = (el.metalness !== undefined && el.metalness !== null) ? el.metalness : 0.1;
                        if (node.userData) node.userData.baseFrontHex = text3DColorHex;
                    }
                    m0.needsUpdate = true;
                }
            });
            if ((el.neonFrontIntensity || 0) > 0) {
                updateNeonEffect(el);
            }
            if (el.wrap3DShape && el.wrap3DShape !== 'none' && window.TextShapeWrap && typeof window.TextShapeWrap.applyLighting === 'function') {
                window.TextShapeWrap.applyLighting(el, { x: state.sunPosX, y: state.sunPosY, z: state.sunPosZ }, state.lightIntensity);
            }
        }

        // 3D Alt Metin Grubu
        const subGroup = el.contentGroup.getObjectByName('threeDSubtextGroup');
        if (subGroup) {
            subGroup.traverse(node => {
                if (node.isMesh && Array.isArray(node.material) && node.material[0]) {
                    if (el.useGradient) {
                        if (node.material[0].map) node.material[0].map.dispose();
                        node.material[0].map = createColorGradientTexture(text3DColorHex);
                        node.material[0].color.set(0xffffff);
                    } else {
                        if (node.material[0].map) {
                            node.material[0].map.dispose();
                            node.material[0].map = null;
                        }
                        node.material[0].color.set(text3DColorHex);
                    }
                    node.material[0].needsUpdate = true;
                }
            });
        }

        // Rozet / SVG dokulu ön yüzler (Geometriyi yıkmadan rAF ile dokuyu güncelle)
        if (el.badgeMesh && (el.elementType === 'element_3d' || (el.elementType && el.elementType.startsWith('badge_')) || el.elementType === 'icon_3d')) {
            const m0 = Array.isArray(el.badgeMesh.material) ? el.badgeMesh.material[0] : el.badgeMesh.material;
            if (m0 && !m0.map && el.isExactSilhouette && !el.useGradient) {
                m0.color.set(frontColorHex);
                m0.needsUpdate = true;
                requestRender();
            } else {
                queueBadgeTextureUpdate(el);
            }
        }

        // 🌟 GLB / GLTF 3D Modelleri İçin Çoklu Parça Rengi, Parlaklık ve Yüzey Ayarları
        if (el.customGltfModel) {
            if (window.ThreeDModelColors && typeof window.ThreeDModelColors.applyAppearance === 'function') {
                window.ThreeDModelColors.applyAppearance(el);
                window.ThreeDModelColors.syncUI(el);
            } else {
                const frontCol = (el.frontColor || state.frontColor || '').toLowerCase();
                const sideCol = (el.sideColor || state.sideColor || '').toLowerCase();
                const tintCol = (frontCol && frontCol !== '#ffffff') ? new THREE.Color(frontCol) : null;
                const sideTintCol = (sideCol && sideCol !== '#ffffff') ? new THREE.Color(sideCol) : tintCol;

                el.customGltfModel.traverse(node => {
                    if (node.isMesh && node.material) {
                        const mats = Array.isArray(node.material) ? node.material : [node.material];
                        mats.forEach((m, idx) => {
                            if (!m._origColor) {
                                m._origColor = m.color ? m.color.clone() : new THREE.Color(0xffffff);
                            }
                            const activeTint = (idx > 0 && sideTintCol) ? sideTintCol : tintCol;
                            if (activeTint) {
                                m.color.copy(m._origColor).multiply(activeTint);
                            } else if (m._origColor) {
                                m.color.copy(m._origColor);
                            }
                            m.needsUpdate = true;
                        });
                    }
                });
            }
        }

        if (window.ThreeDTextures && typeof window.ThreeDTextures.syncUI === 'function') {
            window.ThreeDTextures.syncUI();
        }

        updateNeonEffect(el);
        requestRender();
    }

    /**
     * 4. 3D Geometrileri ve Mesh'leri Yeniden Oluşturma
     */
    function computePchipTangents3D(vals, us) {
        const n = vals.length;
        const m = new Array(n).fill(0);
        if (n < 2) return m;
        if (n === 2) {
            const slope = (vals[1] - vals[0]) / Math.max(1e-4, us[1] - us[0]);
            m[0] = slope;
            m[1] = slope;
            return m;
        }
        const h = [];
        const d = [];
        for (let i = 0; i < n - 1; i++) {
            const hi = Math.max(1e-4, us[i + 1] - us[i]);
            h.push(hi);
            d.push((vals[i + 1] - vals[i]) / hi);
        }
        for (let i = 1; i < n - 1; i++) {
            if (d[i - 1] * d[i] <= 0) {
                m[i] = 0;
            } else {
                const w1 = 2 * h[i] + h[i - 1];
                const w2 = h[i] + 2 * h[i - 1];
                m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
            }
        }
        const edgeSlope = (d0, d1, h0, h1) => {
            let s = ((2 * h0 + h1) * d0 - h0 * d1) / Math.max(1e-4, h0 + h1);
            if (s * d0 <= 0) s = 0;
            else if (d0 * d1 <= 0 && Math.abs(s) > Math.abs(3 * d0)) s = 3 * d0;
            return s;
        };
        m[0] = edgeSlope(d[0], d[1], h[0], h[1]);
        m[n - 1] = edgeSlope(d[n - 2], d[n - 3], h[n - 2], h[n - 3]);
        return m;
    }

    function buildFreeMeshRailEvaluator3D(pts) {
        if (!pts || pts.length === 0) return () => ({ x: 0, y: 0 });
        if (pts.length === 1) return () => ({ x: pts[0].x, y: pts[0].y });
        const us = pts.map(p => Number(p.u) || 0);
        const xs = pts.map(p => Number(p.x) || 0);
        const ys = pts.map(p => Number(p.y) || 0);
        const tx = computePchipTangents3D(xs, us);
        const ty = computePchipTangents3D(ys, us);

        return (u) => {
            const uc = Math.max(0, Math.min(1, u));
            let seg = 0;
            for (let i = 0; i < us.length - 1; i++) {
                seg = i;
                if (uc <= us[i + 1] || i === us.length - 2) break;
            }
            const h = Math.max(1e-4, us[seg + 1] - us[seg]);
            const s = Math.max(0, Math.min(1, (uc - us[seg]) / h));
            const s2 = s * s;
            const s3 = s2 * s;
            const h00 = 2 * s3 - 3 * s2 + 1;
            const h10 = s3 - 2 * s2 + s;
            const h01 = -2 * s3 + 3 * s2;
            const h11 = s3 - s2;
            return {
                x: h00 * xs[seg] + h10 * h * tx[seg] + h01 * xs[seg + 1] + h11 * h * tx[seg + 1],
                y: h00 * ys[seg] + h10 * h * ty[seg] + h01 * ys[seg + 1] + h11 * h * ty[seg + 1]
            };
        };
    }

    function applyTextWarpToGeometry(geometry, el) {
        if (!geometry || !el) return;
        const fmw = el.freeMeshWarp;
        const hasFreeMesh = !!(fmw && Array.isArray(fmw.top) && fmw.top.length >= 2 && Array.isArray(fmw.bot) && fmw.bot.length >= 2);
        const curve = parseFloat(el.warpCurve || 0) || 0;
        const taper = parseFloat(el.warpTaper || 0) || 0;
        const skewDeg = parseFloat(el.warpSkew || 0) || 0;
        const shape = el.warpShape || 'arch';
        if (!hasFreeMesh && curve === 0 && taper === 0 && skewDeg === 0) return;

        const pos = geometry.attributes && geometry.attributes.position;
        if (!pos || !pos.count) return;

        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
        }
        const spanX = Math.max(1, maxX - minX);
        const spanY = Math.max(1, maxY - minY);
        const midX = (minX + maxX) * 0.5;

        if (hasFreeMesh) {
            const evalTop = buildFreeMeshRailEvaluator3D(fmw.top);
            const evalBot = buildFreeMeshRailEvaluator3D(fmw.bot);
            if (fmw.coordSpace === 'local3d') {
                for (let i = 0; i < pos.count; i++) {
                    const vx = pos.getX(i);
                    const vy = pos.getY(i);
                    const u = Math.max(0, Math.min(1, (vx - minX) / spanX));
                    const v = Math.max(0, Math.min(1, (maxY - vy) / spanY));
                    const tp = evalTop(u);
                    const bp = evalBot(u);
                    pos.setX(i, (1 - v) * tp.x + v * bp.x);
                    pos.setY(i, (1 - v) * tp.y + v * bp.y);
                }
                pos.needsUpdate = true;
                geometry.computeBoundingBox();
                geometry.computeBoundingSphere();
                try { geometry.computeVertexNormals(); } catch (e) {}
                return;
            }
            let wMinX = Infinity, wMaxX = -Infinity, wMinY = Infinity, wMaxY = -Infinity;
            const checkPt = (p) => {
                if (p.x < wMinX) wMinX = p.x;
                if (p.x > wMaxX) wMaxX = p.x;
                if (p.y < wMinY) wMinY = p.y;
                if (p.y > wMaxY) wMaxY = p.y;
            };
            fmw.top.forEach(checkPt);
            fmw.bot.forEach(checkPt);
            for (let k = 0; k <= 24; k++) {
                const uk = k / 24;
                checkPt(evalTop(uk));
                checkPt(evalBot(uk));
            }
            const warpSpanX = Math.max(1, wMaxX - wMinX);
            const warpSpanY = Math.max(1, wMaxY - wMinY);
            const warpMidX = (wMinX + wMaxX) * 0.5;
            const warpMidY = (wMinY + wMaxY) * 0.5;
            const refW = (fmw.refW && fmw.refW > 5) ? fmw.refW : warpSpanX;
            const refH = (fmw.refH && fmw.refH > 5) ? fmw.refH : warpSpanY;
            const sx = spanX / refW;
            const sy = spanY / refH;

            for (let i = 0; i < pos.count; i++) {
                const vx = pos.getX(i);
                const vy = pos.getY(i);
                const u = Math.max(0, Math.min(1, (vx - minX) / spanX));
                const v = Math.max(0, Math.min(1, (maxY - vy) / spanY));
                const tp = evalTop(u);
                const bp = evalBot(u);
                const px = (1 - v) * tp.x + v * bp.x;
                const py = (1 - v) * tp.y + v * bp.y;
                pos.setX(i, (px - warpMidX) * sx);
                pos.setY(i, -(py - warpMidY) * sy);
            }
            pos.needsUpdate = true;
            geometry.computeBoundingBox();
            geometry.computeBoundingSphere();
            try { geometry.computeVertexNormals(); } catch (e) {}
            return;
        }
        const textH = (el.textSize || 36);
        const taperStrength = (taper / 100) * 1.15;
        const evalTaperScale3D = (tVal) => Math.exp((tVal - 0.5) * taperStrength * 1.45);
        const LUT_N = 64;
        const uLut = [0];
        let uAcc = 0;
        for (let k = 1; k <= LUT_N; k++) {
            const tm = (k - 0.5) / LUT_N;
            uAcc += evalTaperScale3D(tm);
            uLut.push(uAcc);
        }
        const uTotal = Math.max(1e-5, uAcc);
        for (let k = 0; k <= LUT_N; k++) uLut[k] /= uTotal;
        const mapScaledT = (tVal) => {
            const f = Math.max(0, Math.min(1, tVal)) * LUT_N;
            const i0 = Math.floor(f);
            const i1 = Math.min(LUT_N, i0 + 1);
            return uLut[i0] + (uLut[i1] - uLut[i0]) * (f - i0);
        };
        const uMid = mapScaledT(0.5);
        const skewTan = Math.tan(THREE.MathUtils.degToRad(-skewDeg));
        const totalArcRad = THREE.MathUtils.degToRad(Math.max(-180, Math.min(180, curve)));
        const waveAmp = (curve / 100) * Math.min(textH * 1.15, Math.max(24, spanX * 0.14));

        // Arch (Yay) modunda polar daire yayı ile harfleri sündürmeden ve çakıştırmadan kıvır
        if (shape === 'arch' && Math.abs(totalArcRad) > 0.004) {
            const signedR = spanX / totalArcRad;
            const centerSagY = signedR * (1 - Math.cos(totalArcRad * 0.5)) * 0.5;
            for (let i = 0; i < pos.count; i++) {
                const vx = pos.getX(i);
                const vy = pos.getY(i);
                const t = (vx - minX) / spanX;
                const dxScaled = (mapScaledT(t) - uMid) * spanX;
                const taperScale = evalTaperScale3D(t);
                const scaledY = vy * taperScale;
                const phi = dxScaled / signedR;
                const rVert = signedR + scaledY;
                const shearY = dxScaled * skewTan;
                pos.setX(i, midX + rVert * Math.sin(phi));
                pos.setY(i, (rVert * Math.cos(phi) - signedR) + centerSagY + shearY);
            }
        } else {
            const evalBendY = (tVal) => {
                if (shape === 'wave') return waveAmp * Math.sin(2 * Math.PI * tVal);
                if (shape === 'flag') return waveAmp * Math.sin(3 * Math.PI * (tVal - 0.5));
                return 0;
            };

            for (let i = 0; i < pos.count; i++) {
                const vx = pos.getX(i);
                const vy = pos.getY(i);
                const t = (vx - minX) / spanX;
                const uScaled = mapScaledT(t);
                const dxScaled = (uScaled - uMid) * spanX;
                const u = (uScaled - 0.5) * 2;

                let bulgeMul = 1;
                if (shape === 'bulge') {
                    bulgeMul = Math.max(0.22, 1 + (curve / 100) * 1.05 * (1 - u * u));
                }
                const bendY = evalBendY(uScaled);
                const dt = 0.004;
                const dyDx = (evalBendY(Math.min(1, uScaled + dt)) - evalBendY(Math.max(0, uScaled - dt))) / (spanX * 2 * dt);
                const theta = (shape === 'bulge' || curve === 0) ? 0 : Math.atan(dyDx);

                const taperScale = evalTaperScale3D(t);
                const scaledY = vy * taperScale * bulgeMul;
                const shearY = dxScaled * skewTan;

                pos.setX(i, (midX + dxScaled) - scaledY * Math.sin(theta));
                pos.setY(i, bendY + scaledY * Math.cos(theta) + shearY);
            }
        }
        pos.needsUpdate = true;
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
        try { geometry.computeVertexNormals(); } catch (e) {}
    }

    function recreateContentMeshes(targetEl) {
        const el = targetEl || getActiveElement();
        if (!el || !el.contentGroup) return;

        // 🌟 3D Font Hazırlık Koruması: Font henüz çözümlenmediyse önceden yüklenmiş fonttan anında üret
        if (!loadedFont && typeof THREE !== 'undefined' && THREE.FontLoader && window.THREE_FONT_HELVETIKER_BOLD) {
            try {
                loadedFont = new THREE.FontLoader().parse(window.THREE_FONT_HELVETIKER_BOLD);
            } catch (e) {}
        }

        if (el.customGltfModel) {
            updateContentTransform(el);
            return;
        }

        el._localBoundingBox = null;

        // Hedef aktif ögeyse state'ten en güncel değerleri aktar
        if (el === getActiveElement()) {
            syncActiveElementFromState();
        }

        const cGroup = el.contentGroup;

        if (el.textMesh) {
            cGroup.remove(el.textMesh);
            if (el.textMesh.geometry) el.textMesh.geometry.dispose();
            if (el.textMesh.children && el.textMesh.children.length > 0) {
                el.textMesh.traverse(ch => {
                    if (ch !== el.textMesh) {
                        if (ch.geometry) ch.geometry.dispose();
                        if (ch.material) {
                            if (Array.isArray(ch.material)) ch.material.forEach(m => m && m.dispose && m.dispose());
                            else if (ch.material.dispose) ch.material.dispose();
                        }
                    }
                });
            }
            el.textMesh = null;
        }
        if (el.neonPlaneMesh) {
            cGroup.remove(el.neonPlaneMesh);
            if (el.neonPlaneMesh.geometry) el.neonPlaneMesh.geometry.dispose();
            if (el.neonPlaneMesh.material) {
                if (el.neonPlaneMesh.material.map) el.neonPlaneMesh.material.map.dispose();
                el.neonPlaneMesh.material.dispose();
            }
            el.neonPlaneMesh = null;
        }
        if (el.iconMesh) {
            cGroup.remove(el.iconMesh);
            if (el.iconMesh.geometry) el.iconMesh.geometry.dispose();
            el.iconMesh = null;
        }
        if (el.badgeMesh) {
            cGroup.remove(el.badgeMesh);
            if (el.badgeMesh.geometry) el.badgeMesh.geometry.dispose();
            if (el.badgeMesh.material) {
                if (Array.isArray(el.badgeMesh.material)) {
                    el.badgeMesh.material.forEach(m => {
                        if (m && m.map) m.map.dispose();
                        if (m) m.dispose();
                    });
                } else {
                    if (el.badgeMesh.material.map) el.badgeMesh.material.map.dispose();
                    el.badgeMesh.material.dispose();
                }
            }
            el.badgeMesh = null;
        }
        if (el.reliefMesh) {
            cGroup.remove(el.reliefMesh);
            if (el.reliefMesh.geometry) el.reliefMesh.geometry.dispose();
            if (el.reliefMesh.material) {
                if (Array.isArray(el.reliefMesh.material)) {
                    el.reliefMesh.material.forEach(m => {
                        if (m && m.map) m.map.dispose();
                        if (m) m.dispose();
                    });
                } else {
                    if (el.reliefMesh.material.map) el.reliefMesh.material.map.dispose();
                    el.reliefMesh.material.dispose();
                }
            }
            el.reliefMesh = null;
        }

        const neonFrontInt = (el.neonFrontIntensity !== undefined) ? el.neonFrontIntensity : (state.neonFrontIntensity || 0);
        const neonColHex = el.neonColor || state.neonColor || '#00f0ff';
        const frontProg = Math.max(0, Math.min(1.0, neonFrontInt / 100));

        let frontGradTex = null;
        const hasCustomFill = !!(el.customFill && el.customFill.mode && el.customFill.mode !== 'solid');
        if (neonFrontInt > 0) {
            frontGradTex = createNeonFaceTexture(neonColHex, el.frontColor, neonFrontInt);
        } else if (hasCustomFill) {
            frontGradTex = createCustomFillTexture(el.customFill);
        } else if (el.useGradient) {
            frontGradTex = createColorGradientTexture(el.frontColor);
        }

        const baseFrontColor = new THREE.Color(el.frontColor || '#ffffff');
        const targetNeonColor = new THREE.Color(neonColHex);
        const effectiveFrontColor = (neonFrontInt > 0)
            ? baseFrontColor.clone().lerp(targetNeonColor, Math.min(1.0, frontProg * 1.2))
            : ((el.useGradient || hasCustomFill) ? new THREE.Color(0xffffff) : baseFrontColor);

        const hasEnv = !!(scene && scene.environment);
        const safeMetalness = (neonFrontInt > 0)
            ? Math.min(0.95, 0.30 + frontProg * 0.62)
            : (hasEnv ? el.metalness : Math.min(0.45, el.metalness || 0));
        const frontEnvIntensity = hasEnv
            ? (safeMetalness <= 0.08 ? 0.12 : (safeMetalness < 0.25 ? 0.38 : 0.85))
            : 1.0;
        const frontMat = new THREE.MeshStandardMaterial({
            color: effectiveFrontColor,
            map: frontGradTex,
            roughness: (neonFrontInt > 0) ? Math.max(0.02, 0.35 - frontProg * 0.32) : el.roughness,
            metalness: safeMetalness,
            envMapIntensity: frontEnvIntensity
        });

        // 🌟 3D Ön Yüz Neon Parlaması veya Sıcak Altın Işıma
        if (neonFrontInt > 0) {
            const emissiveCol = targetNeonColor.clone();
            if (frontProg > 0.65) {
                emissiveCol.lerp(new THREE.Color(0xffffff), (frontProg - 0.65) * 0.45);
            }
            frontMat.emissive = emissiveCol;
            frontMat.emissiveIntensity = frontProg * 4.2;
            frontMat.toneMapped = false;
            frontMat._isNeonTex = true;
            frontMat._lastNeonColor = neonColHex;
            frontMat._lastFrontInt = neonFrontInt;
        } else if (el.emissiveIntensity > 0 && el.emissiveColor && el.emissiveColor !== '#000000') {
            try {
                frontMat.emissive = new THREE.Color(el.emissiveColor);
                frontMat.emissiveIntensity = parseFloat(el.emissiveIntensity) || 0;
            } catch (e) {}
        }

        const sideMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(el.sideColor),
            roughness: Math.min(1.0, el.roughness + 0.15),
            metalness: hasEnv ? Math.max(0.1, el.metalness - 0.1) : Math.min(0.4, Math.max(0.1, (el.metalness || 0) - 0.1)),
            envMapIntensity: hasEnv ? 1.15 : 1.0
        });

        const parsedDepth = (el && el.depth !== undefined && el.depth !== null) ? parseFloat(el.depth) : 16;
        const isFlatDepth = Number.isFinite(parsedDepth) && parsedDepth <= 0;
        if (isFlatDepth) {
            frontMat.side = THREE.DoubleSide;
        }

        const extrudeOpts = {
            depth: Math.max(1, el.depth),
            bevelEnabled: !!el.bevelEnabled,
            bevelThickness: el.bevelThickness,
            bevelSize: el.bevelSize,
            bevelSegments: 3,
            curveSegments: 8
        };

        const type = (el && el.elementType) ? String(el.elementType) : 'text';

        if (type === 'pin' || type === 'combo_pin') {
            const pinGeo = isFlatDepth
                ? new THREE.ShapeGeometry(createPinShape(), 24)
                : new THREE.ExtrudeGeometry(createPinShape(), extrudeOpts);
            pinGeo.center();
            el.iconMesh = new THREE.Mesh(pinGeo, isFlatDepth ? frontMat : [frontMat, sideMat]);
            el.iconMesh.castShadow = true;
            cGroup.add(el.iconMesh);
        } else if (type === 'arrow' || type === 'combo_arrow') {
            const arrowGeo = isFlatDepth
                ? new THREE.ShapeGeometry(createArrowShape(), 16)
                : new THREE.ExtrudeGeometry(createArrowShape(), extrudeOpts);
            arrowGeo.center();
            el.iconMesh = new THREE.Mesh(arrowGeo, isFlatDepth ? frontMat : [frontMat, sideMat]);
            el.iconMesh.castShadow = true;
            cGroup.add(el.iconMesh);
        }

        if ((type === 'text' || type === 'combo_pin' || type === 'combo_arrow') && loadedFont) {
            const rawText = (el.text || '').trim() || 'METİN';
            const textString = sanitizeTextForFont(rawText, loadedFont) || 'METIN';
            const wrappedGroup = (type === 'text' && el.wrap3DShape && el.wrap3DShape !== 'none' && window.TextShapeWrap && typeof window.TextShapeWrap.buildWrappedGroup === 'function')
                ? window.TextShapeWrap.buildWrappedGroup(THREE, loadedFont, el, textString, frontMat, sideMat, isFlatDepth)
                : null;
            if (wrappedGroup) {
                wrappedGroup.traverse(ch => {
                    if (ch.isMesh) ch.castShadow = true;
                });
                el.textMesh = wrappedGroup;
                cGroup.add(el.textMesh);
            } else {
                let textGeo = null;
                if (isFlatDepth && typeof loadedFont.generateShapes === 'function') {
                    const flatShapes = loadedFont.generateShapes(textString, el.textSize);
                    if (flatShapes && flatShapes.length > 0) {
                        textGeo = new THREE.ShapeGeometry(flatShapes, 8);
                    }
                }
                if (!textGeo) {
                    textGeo = new THREE.TextGeometry(textString, {
                        font: loadedFont,
                        size: el.textSize,
                        height: isFlatDepth ? 0.01 : Math.max(1, el.depth),
                        curveSegments: 8,
                        bevelEnabled: isFlatDepth ? false : !!el.bevelEnabled,
                        bevelThickness: el.bevelThickness,
                        bevelSize: el.bevelSize,
                        bevelOffset: 0,
                        bevelSegments: 3
                    });
                }
                textGeo.center();
                normalizeTextMeshUVs(textGeo);
                textGeo.computeBoundingBox();
                el._unwarpedTextGeomData = {
                    pos: new Float32Array(textGeo.attributes.position.array),
                    bb: textGeo.boundingBox.clone()
                };
                applyTextWarpToGeometry(textGeo, el);

                el.textMesh = new THREE.Mesh(textGeo, isFlatDepth ? frontMat : [frontMat, sideMat]);
                el.textMesh.castShadow = true;
                cGroup.add(el.textMesh);
            }

            // 🌟 3D Metin Neon Düzlemi (Yöntem A: 2D Saber Düzlem Tabelası)
            updateNeonPlane(el);
        } else if (type === 'element_3d' && el.sourceSvg) {
            if (!el.sourceSvgOriginal) el.sourceSvgOriginal = el.sourceSvg;
            const rawSource = el.sourceSvgOriginal || el.sourceSvg;
            const shouldRecolor = !!(el._userHasChangedColor && el.frontColor);
            const recoloredSvg = shouldRecolor ? recolorSvg(rawSource, el.frontColor, { forceRecolor: true }) : rawSource;
            const shouldUpdateText = !!el._userHasChangedText;
            const svgToRender = shouldUpdateText ? updateSvgText(recoloredSvg, el.text, el.badgeSubtext) : recoloredSvg;
            const shapeMode = el.shapeMode || (el.isExactSilhouette ? 'silhouette' : (el.isRound ? 'coin' : 'card'));
            const isRound = (shapeMode === 'coin');
            const isEstateItemPre = !!el.estateItemId;
            const isFenceItemPre = !!(el.isFence || (el.tags && el.tags.includes('çit')));
            const isPurePlanePre = (el.shapeMode === 'plane') || (el.depth !== undefined && el.depth <= 0);
            const solidInfo = (!isPurePlanePre && window.ThreeDBadgeSolid && typeof window.ThreeDBadgeSolid.analyzeAndTightenSvg === 'function')
                ? window.ThreeDBadgeSolid.analyzeAndTightenSvg(svgToRender, {
                    shapeMode: shapeMode,
                    isEstate: isEstateItemPre,
                    isFence: isFenceItemPre,
                    isShape: !!(el.isShape || el.shapeType),
                    isPurePlane: isPurePlanePre
                })
                : null;
            const effectiveSvg = (solidInfo && solidInfo.svg) ? solidInfo.svg : svgToRender;
            const res = createShapeAndBoundsFromSvg(effectiveSvg, {
                isRound: isRound,
                shapeMode: shapeMode,
                cachedSilhouette: el.cachedSilhouette,
                el: el,
                isShape: !!(el.isShape || el.shapeType),
                shapeType: el.shapeType
            });
            if (res && res.shape) {
                const shape = res.shape;
                const bounds = res.bounds;
                const isExactSilhouette = !!res.isExactSilhouette;
                el.isExactSilhouette = isExactSilhouette;
                const uvGen = getNormalizedUVGenerator(bounds.minX, bounds.maxX, bounds.minY, bounds.maxY);

                const isEstateItem = isEstateItemPre;
                const isFenceItem = isFenceItemPre;
                // Sadece açıkça düzlem istenen veya kalınlığı 0 olan nesneler tek parça PlaneGeometry kalır:
                const isPurePlane = isPurePlanePre;
                const isSolidPlateBadge = !!(solidInfo && solidInfo.isSolidPlate && !isExactSilhouette && !isPurePlane);
                const isTranslucentBadge = !!(solidInfo && solidInfo.isTranslucentOrOutline && !isExactSilhouette && !isPurePlane && (!el.badgeBgColor || el.badgeBgColor === 'transparent'));

                const badgeTex = createExactSvgTexture(
                    effectiveSvg,
                    bounds.vbW,
                    bounds.vbH,
                    () => requestRender(),
                    el.frontColor,
                    isSolidPlateBadge ? (solidInfo.plateFillColor || el.badgeBgColor) : el.badgeBgColor,
                    bounds.isCircle,
                    isExactSilhouette,
                    { 
                        useGradient: !!el.useGradient, 
                        isShape: !!(el.isShape || el.isSurfaceBase),
                        isEstate: isEstateItem,
                        isPurePlane: isPurePlane,
                        fallbackFill: isSolidPlateBadge ? (solidInfo.plateFillColor || el.frontColor || '#334155') : (el.frontColor || el.sideColor || '#334155'),
                        forceRecolor: !!el._userHasChangedColor,
                        transparentBg: isSolidPlateBadge ? false : (el.badgeBgColor === 'transparent')
                    }
                );
                el._pendingTextureReady = badgeTex._readyPromise || null;

                const isSingleBlankPath = !(/<(path|rect|circle|ellipse|polygon|polyline|line)\b[\s\S]*<(path|rect|circle|ellipse|polygon|polyline|line)\b/i.test(effectiveSvg)) && !(el.cachedSilhouette && el.cachedSilhouette.holesCount > 0);
                const isSolidMonochromeSilhouette = !isPurePlane && isExactSilhouette && isSingleBlankPath && !isEstateItem && !isFenceItem && !el.isMultiColorSvg && !el.useGradient && !el.text && !el.badgeSubtext && !(/<text\b|<linearGradient\b/i.test(effectiveSvg));
                const badgeFrontMat = isSolidMonochromeSilhouette
                    ? new THREE.MeshStandardMaterial({
                        color: new THREE.Color(el.frontColor || '#ffffff'),
                        roughness: el.roughness !== undefined ? el.roughness : 0.55,
                        metalness: el.metalness !== undefined ? el.metalness : 0.08,
                        depthWrite: true,
                        side: THREE.DoubleSide
                    })
                    : new THREE.MeshStandardMaterial({
                        map: badgeTex,
                        roughness: el.roughness !== undefined ? el.roughness : 0.42,
                        metalness: el.metalness !== undefined ? el.metalness : 0.12,
                        envMapIntensity: isPurePlane ? ((el.metalness || 0) <= 0.08 ? 0.1 : 0.75) : 0.9,
                        transparent: isPurePlane || isFenceItem || (!isExactSilhouette && !isSolidPlateBadge && (!el.badgeBgColor || el.badgeBgColor === 'transparent')),
                        alphaTest: isPurePlane ? 0.005 : (isExactSilhouette || isSolidPlateBadge ? 0 : 0.02),
                        depthWrite: true,
                        side: THREE.DoubleSide
                    });

                let badgeGeo;

                if (isPurePlane) {
                    // 🌟 TEK PARÇA 3D DÜZLEM: SVG'nin doğal en-boy oranını (bounds.width x bounds.height) birebir koru
                    const geoW = bounds.targetW || bounds.width || bounds.vbW || 220;
                    const geoH = bounds.targetH || bounds.height || bounds.vbH || 220;
                    badgeGeo = new THREE.PlaneGeometry(geoW, geoH);
                    badgeGeo.computeBoundingBox();

                    // Taban Hizalama (Base Alignment): Alt kenarı tam Y = 0 çizgi/zemin hizasına oturt
                    if (el.isBaseAligned || isFenceItem) {
                        el.isBaseAligned = true;
                        badgeGeo.translate(0, geoH / 2, 0);
                        badgeGeo.computeBoundingBox();
                    }

                    el.badgeMesh = new THREE.Mesh(badgeGeo, badgeFrontMat);
                } else {
                    // 🌟 GERÇEK 3D KATI GÖVDE (Extruded Solid 3D Geometry):
                    // Evler, villalar, binalar, ağaçlar ve 3D rozetler için gerçek mimari kalınlık,
                    // masif yan duvarlar ve arka kapak!
                    const isSilhouette = (shapeMode === 'silhouette');
                    const safeBevelSize = isSilhouette ? Math.min(0.8, el.bevelSize || 1.5) : el.bevelSize;
                    const safeBevelThickness = isSilhouette ? Math.min(1.2, el.bevelThickness || 2) : el.bevelThickness;
                    const effectiveDepth = (el.depth !== undefined && el.depth !== null && !isNaN(el.depth))
                        ? Math.max(1, parseFloat(el.depth))
                        : (isEstateItem ? (isFenceItem ? 8 : 60) : 20);

                    const badgeExtrudeOpts = {
                        depth: effectiveDepth,
                        bevelEnabled: !!el.bevelEnabled,
                        bevelThickness: safeBevelThickness,
                        bevelSize: safeBevelSize,
                        bevelSegments: (isSolidPlateBadge || !isExactSilhouette) ? 4 : 3,
                        curveSegments: 24,
                        UVGenerator: uvGen
                    };

                    badgeGeo = new THREE.ExtrudeGeometry(shape, badgeExtrudeOpts);
                    badgeGeo.center();
                    badgeGeo.computeBoundingBox();

                    // Taban Hizalama (Base Alignment): Alt kenarı zemin hizasına oturt (pivot tam tabanda)
                    const isBaseAligned = !!(el.isBaseAligned || el.isFence || el.estateItemId);
                    if (isBaseAligned) {
                        el.isBaseAligned = true;
                        const minY = badgeGeo.boundingBox.min.y;
                        badgeGeo.translate(0, -minY, 0);
                        badgeGeo.computeBoundingBox();
                    }

                    // 🌟 Silüet için Sub-Pixel Hassasiyetinde UV Düzeltmesi (1:1 Vektör Hizalama)
                    if (isExactSilhouette && el.cachedSilhouette && el.cachedSilhouette.pixelBBox) {
                        const pBox = el.cachedSilhouette.pixelBBox;
                        const W = pBox.W, H = pBox.H;
                        const bb = badgeGeo.boundingBox;
                        const geoW = bb.max.x - bb.min.x || 1;
                        const geoH = bb.max.y - bb.min.y || 1;
                        const uvAttr = badgeGeo.attributes.uv;
                        const posAttr = badgeGeo.attributes.position;
                        const frontZThreshold = (effectiveDepth / 2) - 0.5;

                        for (let i = 0; i < posAttr.count; i++) {
                            const z = posAttr.getZ(i);
                            if (z >= frontZThreshold) {
                                // 🌟 Ön yüz UV hizalaması (Kameraya bakan mimari ön cephe)
                                const x = posAttr.getX(i);
                                const y = posAttr.getY(i);
                                const nx = Math.max(0, Math.min(1, (x - bb.min.x) / geoW));
                                const ny = Math.max(0, Math.min(1, (y - bb.min.y) / geoH));
                                const u = (pBox.minX / W) + nx * ((pBox.maxX - pBox.minX) / W);
                                const v = (1 - pBox.maxY / H) + ny * ((pBox.maxY - pBox.minY) / H);
                                uvAttr.setXY(i, Math.max(0.0001, Math.min(0.9999, u)), Math.max(0.0001, Math.min(0.9999, v)));
                            } else if (isEstateItem && z <= -frontZThreshold) {
                                // 🌟 Arka yüz UV hizalaması (Aynalanmış mimari arka cephe - ev arkadan da pencereli ve tam görünür)
                                const x = posAttr.getX(i);
                                const y = posAttr.getY(i);
                                const nx = Math.max(0, Math.min(1, (bb.max.x - x) / geoW));
                                const ny = Math.max(0, Math.min(1, (y - bb.min.y) / geoH));
                                const u = (pBox.minX / W) + nx * ((pBox.maxX - pBox.minX) / W);
                                const v = (1 - pBox.maxY / H) + ny * ((pBox.maxY - pBox.minY) / H);
                                uvAttr.setXY(i, Math.max(0.0001, Math.min(0.9999, u)), Math.max(0.0001, Math.min(0.9999, v)));
                            }
                        }
                        uvAttr.needsUpdate = true;
                    }

                    // 🌟 Katı 3D Ön Pah & Kapak Malzeme İndeksleri:
                    // Rozetlerde ön pahı ön kapak dokusuyla kesintisiz kaplayarak "gri tepsi kenarı" görünümünü engeller
                    let groupsHandled = false;
                    if (!isEstateItem && !isFenceItem && !isExactSilhouette && window.ThreeDBadgeSolid && typeof window.ThreeDBadgeSolid.applySolidBevelAndGroups === 'function') {
                        groupsHandled = window.ThreeDBadgeSolid.applySolidBevelAndGroups(badgeGeo, bounds, {
                            depth: effectiveDepth,
                            wrapFrontBevel: true
                        });
                    }
                    if (!groupsHandled && badgeGeo.groups && badgeGeo.groups.length >= 2) {
                        const newGroups = [];
                        badgeGeo.groups.forEach(grp => {
                            if (grp.materialIndex === 0) {
                                const halfLid = Math.floor(grp.count / 2);
                                if (!isEstateItem && !isFenceItem) {
                                    newGroups.push({ start: grp.start, count: halfLid, materialIndex: 1 });
                                    newGroups.push({ start: grp.start + halfLid, count: grp.count - halfLid, materialIndex: 0 });
                                } else {
                                    newGroups.push({ start: grp.start, count: halfLid, materialIndex: 0 });
                                    newGroups.push({ start: grp.start + halfLid, count: grp.count - halfLid, materialIndex: 0 });
                                }
                            } else {
                                newGroups.push(grp);
                            }
                        });
                        badgeGeo.groups = newGroups;
                    }

                    // 🌟 Masif ve Gerçekçi 3D Mimari Gövde Malzemesi:
                    // Yan duvarlar rozet paletiyle uyumlu katı renk alır; cam/kontur rozetlerde ise şeffaf akrilik gövde verilir.
                    const resolvedSideHex = (isSolidPlateBadge && solidInfo && solidInfo.dominantSideColor && !el._userHasChangedColor)
                        ? solidInfo.dominantSideColor
                        : (el.sideColor || (isEstateItem ? (el.isFence ? '#14532d' : (el.category === 'landscape' ? '#166534' : '#475569')) : ((solidInfo && solidInfo.dominantSideColor) || '#334155')));
                    const effectiveSideMat = isTranslucentBadge
                        ? new THREE.MeshStandardMaterial({
                            color: new THREE.Color((solidInfo && solidInfo.strokeColor) || '#cbd5e1'),
                            roughness: 0.25,
                            metalness: 0.08,
                            transparent: true,
                            opacity: 0.24,
                            depthWrite: false,
                            side: THREE.DoubleSide
                        })
                        : new THREE.MeshStandardMaterial({
                            color: new THREE.Color(resolvedSideHex),
                            roughness: el.roughness !== undefined ? el.roughness : 0.48,
                            metalness: el.metalness !== undefined ? el.metalness : 0.10,
                            transparent: false,
                            opacity: 1.0,
                            depthWrite: true,
                            side: THREE.DoubleSide
                        });

                    el.badgeMesh = new THREE.Mesh(badgeGeo, [badgeFrontMat, effectiveSideMat]);
                }

                el.badgeMesh.castShadow = true;
                const hasAttached = elements.some(e => e && e.attachedTo === el.id);
                el.badgeMesh.receiveShadow = hasAttached;
                cGroup.add(el.badgeMesh);
            }
        } else if (type && (type.startsWith('badge_') || type === 'icon_3d')) {
            let shape = null;
            let badgeW = 220, badgeH = 70;
            if (type === 'badge_pill') {
                shape = createPillShape(220, 70);
                badgeW = 220; badgeH = 70;
            } else if (type === 'badge_shield') {
                shape = createShieldShape(160, 180);
                badgeW = 160; badgeH = 180;
            } else if (type === 'badge_card') {
                shape = createCardShape(220, 120, 16);
                badgeW = 220; badgeH = 120;
            } else if (type === 'badge_coin' || type === 'icon_3d') {
                shape = createCoinShape(75);
                badgeW = 150; badgeH = 150;
            } else {
                shape = createPillShape(220, 70);
                badgeW = 220; badgeH = 70;
            }

            const bounds = getShapeBounds(shape);
            const uvGen = getNormalizedUVGenerator(bounds.minX, bounds.maxX, bounds.minY, bounds.maxY);

            const badgeDepth = isFlatDepth ? 0 : Math.max(1, el.depth || 16);
            let badgeGeo;
            if (isFlatDepth) {
                badgeGeo = new THREE.ShapeGeometry(shape, 24);
                normalizeShapeGeometryUVs(badgeGeo, bounds);
                badgeGeo.center();
            } else {
                const badgeExtrudeOpts = {
                    depth: badgeDepth,
                    bevelEnabled: !!el.bevelEnabled,
                    bevelThickness: el.bevelThickness,
                    bevelSize: el.bevelSize,
                    bevelSegments: 3,
                    curveSegments: 16,
                    UVGenerator: uvGen
                };

                badgeGeo = new THREE.ExtrudeGeometry(shape, badgeExtrudeOpts);
                badgeGeo.center();

                let procHandled = false;
                if (window.ThreeDBadgeSolid && typeof window.ThreeDBadgeSolid.applySolidBevelAndGroups === 'function') {
                    procHandled = window.ThreeDBadgeSolid.applySolidBevelAndGroups(badgeGeo, bounds, {
                        depth: badgeDepth,
                        wrapFrontBevel: true
                    });
                }
                if (!procHandled && badgeGeo.groups && badgeGeo.groups.length >= 2) {
                    const lidGroup = badgeGeo.groups[0];
                    const halfLid = Math.floor(lidGroup.count / 2);
                    badgeGeo.groups[0] = { start: lidGroup.start, count: halfLid, materialIndex: 1 };
                    badgeGeo.groups.splice(1, 0, { start: lidGroup.start + halfLid, count: lidGroup.count - halfLid, materialIndex: 0 });
                }
            }

            const elementSvg = el.sourceSvg || (el.selectedIconId && el.selectedIconId !== 'none' ? getIconSvgById(el.selectedIconId) : null) || el.customIconSvg;
            const hasElement = !!elementSvg;
            const elementMode = isFlatDepth ? 'flat' : (el.badgeElementMode || 'emboss');
            const hasText = !el.show3DText && !!((el.text || '').trim() || (el.badgeSubtext || '').trim());

            const badgeTex = createBadgeTexture(
                type,
                el.show3DText ? '' : el.text,
                el.show3DText ? '' : el.badgeSubtext,
                el.selectedIconId,
                el.badgeBgColor || '#ffffff',
                el.frontColor,
                el.frontColor,
                () => requestRender(),
                {
                    useGradient: !!el.useGradient,
                    sourceSvg: (elementMode === 'flat') ? elementSvg : null,
                    elementMode: elementMode,
                    embossScale: el.embossScale !== undefined ? el.embossScale : 85,
                    embossOffsetX: el.embossOffsetX || 0,
                    embossOffsetY: el.embossOffsetY || 0,
                    hasRelief: (elementMode === 'emboss') && hasElement,
                    hasText: hasText
                }
            );

            const badgeFrontMat = new THREE.MeshStandardMaterial({
                map: badgeTex,
                roughness: el.roughness !== undefined ? el.roughness : 0.45,
                metalness: el.metalness !== undefined ? el.metalness : 0.15,
                side: isFlatDepth ? THREE.DoubleSide : THREE.FrontSide
            });

            const badgeSideColorHex = el.badgeSideColor || '#cbd5e1';
            const badgeSideMat = new THREE.MeshStandardMaterial({
                color: new THREE.Color(badgeSideColorHex),
                roughness: el.roughness !== undefined ? el.roughness : 0.45,
                metalness: el.metalness !== undefined ? el.metalness : 0.15,
                side: THREE.DoubleSide
            });

            el.badgeMesh = new THREE.Mesh(badgeGeo, isFlatDepth ? badgeFrontMat : [badgeFrontMat, badgeSideMat]);
            el.badgeMesh.castShadow = true;
            const hasAttCard = elements.some(e => e && e.attachedTo === el.id);
            el.badgeMesh.receiveShadow = hasAttCard || (elementMode === 'emboss');
            cGroup.add(el.badgeMesh);

            // 🌟 3D Kabartma / Emboss Mesh
            if (!isFlatDepth && elementMode === 'emboss' && hasElement) {
                createBadgeReliefMesh(el, type, badgeDepth, cGroup, badgeW, badgeH, hasText);
            }
        }

        // 🌟 3D Alt Metin / Yazı Oluşturucu (İkonlar, Rozetler, Silüetler ve Pinler İçin)
        const canHaveSubtext = (type === 'element_3d' || type === 'pin' || type === 'arrow' || (type && type.startsWith('badge_')));
        if (canHaveSubtext && el.show3DText && loadedFont) {
            const mainClean = sanitizeTextForFont(el.text || '', loadedFont);
            const subClean = sanitizeTextForFont(el.badgeSubtext || '', loadedFont);

            if (mainClean || subClean) {
                const textGroup = new THREE.Group();
                textGroup.name = 'threeDSubtextGroup';

                const subSize = el.text3DSize || 22;
                const subDepth = isFlatDepth ? 0.5 : (el.text3DDepth || Math.max(4, Math.round(el.depth * 0.5)));
                const textExtrudeOpts = {
                    font: loadedFont,
                    size: subSize,
                    height: subDepth,
                    curveSegments: 6,
                    bevelEnabled: !!el.bevelEnabled,
                    bevelThickness: Math.min(1.0, el.bevelThickness || 1.5),
                    bevelSize: Math.min(0.8, el.bevelSize || 1),
                    bevelSegments: 2
                };

                const textFrontColor = el.text3DColor || el.frontColor || '#ffffff';
                const textGradTex = el.useGradient ? createColorGradientTexture(textFrontColor) : null;
                const textFrontMat = new THREE.MeshStandardMaterial({
                    color: el.useGradient ? new THREE.Color(0xffffff) : new THREE.Color(textFrontColor),
                    map: textGradTex,
                    roughness: el.roughness,
                    metalness: el.metalness
                });
                const textSideMat = new THREE.MeshStandardMaterial({
                    color: new THREE.Color(autoGenerateSideColor(textFrontColor)),
                    roughness: Math.min(1.0, el.roughness + 0.15),
                    metalness: Math.max(0.1, el.metalness - 0.1)
                });

                let line1Mesh = null;
                let line2Mesh = null;

                if (mainClean) {
                    const g1 = new THREE.TextGeometry(mainClean, textExtrudeOpts);
                    g1.center();
                    line1Mesh = new THREE.Mesh(g1, [textFrontMat, textSideMat]);
                    line1Mesh.castShadow = true;
                    textGroup.add(line1Mesh);
                }

                if (subClean) {
                    const subExtrudeOpts = Object.assign({}, textExtrudeOpts, {
                        size: Math.max(10, Math.round(subSize * 0.65)),
                        height: Math.max(2, Math.round(subDepth * 0.8))
                    });
                    const g2 = new THREE.TextGeometry(subClean, subExtrudeOpts);
                    g2.center();
                    line2Mesh = new THREE.Mesh(g2, [textFrontMat, textSideMat]);
                    line2Mesh.castShadow = true;
                    if (line1Mesh) {
                        const lineGap = subSize * 0.95;
                        line1Mesh.position.y = (lineGap / 2);
                        line2Mesh.position.y = -(lineGap / 2);
                    }
                    textGroup.add(line2Mesh);
                }

                // Y Pozisyonu: İkon veya rozetin üst/alt sınırını tespit et
                const isStanding = !!(el.isBaseAligned || el.isFence || el.estateItemId);
                let anchorY = -50;
                if (el.badgeMesh && el.badgeMesh.geometry) {
                    if (!el.badgeMesh.geometry.boundingBox) el.badgeMesh.geometry.computeBoundingBox();
                    const bb = el.badgeMesh.geometry.boundingBox;
                    anchorY = isStanding ? (bb.max.y + 12) : bb.min.y;
                } else if (el.iconMesh && el.iconMesh.geometry) {
                    if (!el.iconMesh.geometry.boundingBox) el.iconMesh.geometry.computeBoundingBox();
                    const bb = el.iconMesh.geometry.boundingBox;
                    anchorY = isStanding ? (bb.max.y + 12) : bb.min.y;
                }

                const userXOffset = (el.text3DXOffset !== undefined) ? el.text3DXOffset : 0;
                const defaultOffset = isStanding ? 0 : -25;
                const userOffset = (el.text3DOffset !== undefined) ? el.text3DOffset : defaultOffset;
                const totalY = anchorY + (isStanding ? (userOffset === -25 ? 0 : userOffset) : userOffset);

                textGroup.position.set(userXOffset, totalY, 0);

                // Yönlendirme Modu: "together" (birlikte) vs "separate" (ayrı açı/eğim)
                if (el.text3DMode === 'separate') {
                    const pRad = THREE.MathUtils.degToRad(el.text3DPitch || 0);
                    const yRad = THREE.MathUtils.degToRad(el.text3DYaw || 0);
                    const rRad = THREE.MathUtils.degToRad(el.text3DRoll || 0);
                    textGroup.rotation.set(pRad, yRad, rRad);
                } else {
                    textGroup.rotation.set(0, 0, 0);
                }

                el.textMesh = textGroup;
                cGroup.add(textGroup);
            }
        }

        if (type === 'combo_pin' && el.iconMesh && el.textMesh) {
            const iconWidth = 55;
            el.textMesh.position.set(iconWidth / 2 + 10, 0, 0);
            el.iconMesh.position.set(-100, 0, 0);
        } else if (type === 'combo_arrow' && el.iconMesh && el.textMesh) {
            el.iconMesh.rotation.set(0, 0, -Math.PI / 2);
            el.iconMesh.position.set(-110, 0, 0);
            el.textMesh.position.set(30, 0, 0);
        } else {
            if (el.iconMesh) el.iconMesh.position.set(0, 0, 0);
            if (type === 'text' && el.textMesh) el.textMesh.position.set(0, 0, 0);
            if (el.badgeMesh) el.badgeMesh.position.set(0, 0, 0);
        }

        if (el.neonPlaneMesh) {
            if (el.textMesh) {
                el.neonPlaneMesh.position.set(el.textMesh.position.x, el.textMesh.position.y, 0.5);
            } else {
                el.neonPlaneMesh.position.set(0, 0, 0.5);
            }
        }

        // Aktif öge ise modül referanslarını güncelle
        if (el === getActiveElement()) {
            textMesh = el.textMesh;
            iconMesh = el.iconMesh;
            badgeMesh = el.badgeMesh;
        }

        updateContentTransform(el);

        // 🌟 Eğer bu öge başka bir ögeye yapıştırılmışsa veya buna bağlı ögeler varsa yüzey temasını ve ofsetlerini anında güncelle
        if (el.attachedTo) {
            const baseEl = elements.find(item => item.id === el.attachedTo);
            if (baseEl && window.ThreeDAlign && typeof window.ThreeDAlign.snapToSurface === 'function') {
                window.ThreeDAlign.snapToSurface(el, baseEl, { silent: true });
            }
        }
        const attachedChildren = elements.filter(item => item.attachedTo === el.id);
        if (attachedChildren.length > 0 && window.ThreeDAlign && typeof window.ThreeDAlign.snapToSurface === 'function') {
            attachedChildren.forEach(child => {
                window.ThreeDAlign.snapToSurface(child, el, { silent: true });
            });
        }

        // 🌟 Özel Doku / Malzemeleri Yeniden Giydir
        if (window.ThreeDTextures && typeof window.ThreeDTextures.reapplyElementTextures === 'function') {
            window.ThreeDTextures.reapplyElementTextures(el);
        }

        notifyExternalUpdates();
        requestRender();
    }

    function getSurfacePair(specificEl) {
        const activeEl = specificEl || getActiveElement();
        if (!activeEl) return null;
        let baseEl = null;
        let childEl = null;
        if (activeEl.attachedTo) {
            childEl = activeEl;
            baseEl = elements.find(e => e.id === activeEl.attachedTo);
        } else {
            const child = elements.find(e => e.attachedTo === activeEl.id);
            if (child) {
                baseEl = activeEl;
                childEl = child;
            } else if (activeEl.groupId) {
                const groupMembers = elements.filter(e => e.groupId === activeEl.groupId);
                if (groupMembers.length >= 2) {
                    baseEl = groupMembers.find(e => e.isSurfaceBase || e.elementType !== 'text') || groupMembers[0];
                    childEl = groupMembers.find(e => e !== baseEl) || groupMembers[1];
                }
            }
        }
        if (baseEl && childEl && baseEl !== childEl) {
            return { baseEl, childEl };
        }
        return null;
    }

    /**
     * 5. Düzlem ve İçerik Dönüşüm Güncellemeleri
     */
    function isSelfPivotedElement(el) {
        return !!(el && (el.isBaseAligned || el.isFence || el.estateItemId || el.customGltfModel));
    }

    function isContentAngleControlled(el) {
        if (!el) return false;
        if (isSelfPivotedElement(el)) return true;
        const hasPlaneRot = Math.abs(el.planePitch || 0) > 0.01 || Math.abs(el.planeYaw || 0) > 0.01 || Math.abs(el.planeRoll || 0) > 0.01;
        if (hasPlaneRot) return false;
        return !!(el.contentQuat || el._gizmoAngles || Math.abs(el.itemPitch || 0) > 0.01 || Math.abs(el.itemRoll || 0) > 0.01);
    }

    function updatePlaneTransform(targetEl) {
        const el = targetEl || getActiveElement();
        if (!el || !el.planeGroup) return;

        if (el === getActiveElement()) {
            syncActiveElementFromState();
        }

        const isBaseAligned = isSelfPivotedElement(el);
        const zPos = (el.posZ || 0);

        // 🎯 planeGroup nesnenin gerçek dünya koordinatında (el.posX, el.posY, zPos) durur; dönüşler kendi eksenindedir
        el.planeGroup.position.set(el.posX || 0, el.posY || 0, zPos);

        if (isBaseAligned) {
            // 🛡️ Taban hizalı ögelerde planeGroup dünya merkezinde savrulmaz; yerinde durur
            el.planeGroup.rotation.set(0, 0, 0);
            el.planeGroup.scale.set(1, 1, 1);
        } else {
            const pitchRad = THREE.MathUtils.degToRad(el.planePitch);
            const yawRad = THREE.MathUtils.degToRad(el.planeYaw);
            const rollRad = THREE.MathUtils.degToRad(el.planeRoll);

            el.planeGroup.rotation.order = 'ZYX';
            el.planeGroup.rotation.set(pitchRad, yawRad, rollRad);
            el.planeGroup.scale.set(1, 1, 1);
        }

        if (el.shadowPlane) {
            el.shadowPlane.visible = false;
        }
        const gPlane = getGlobalShadowPlane();
        if (gPlane && gPlane.material) {
            const nextOp = (state && state.shadowOpacity !== undefined) ? state.shadowOpacity : 0.20;
            if (Math.abs((gPlane.material.opacity || 0) - nextOp) > 0.001) {
                gPlane.material.opacity = nextOp;
            }
            updateGlobalShadowPlaneZ();
        }

        updateContentTransform(el);

        if (el === getActiveElement()) {
            if (gridHelper) {
                gridHelper.visible = !!state.selected && !!state.showPlaneGrid && el.visible !== false;
            }
            updateGizmoPositions();
        }
    }

    function setElementPosition(targetEl, posX, posY, posZ) {
        const el = targetEl || getActiveElement();
        if (!el) return;
        el.posX = Math.round(posX);
        el.posY = Math.round(posY);
        if (posZ !== undefined) el.posZ = Math.round(posZ);
        if (el === getActiveElement()) {
            state.posX = el.posX;
            state.posY = el.posY;
            if (posZ !== undefined) state.posZ = el.posZ;
        }
        if (el.planeGroup) {
            const z = (el.posZ || 0);
            el.planeGroup.position.set(el.posX, el.posY, z);
        }
        updatePlaneTransform(el);
        updateContentTransform(el);
        if (typeof updateGizmoPositions === 'function') {
            updateGizmoPositions();
        }
        requestRender();
    }

    function updateContentTransform(targetEl) {
        const el = targetEl || getActiveElement();
        if (!el || !el.contentGroup) return;

        if (el === getActiveElement()) {
            syncActiveElementFromState();
        }

        // 🌟 Eğer bu öge bir tabana yapışık (child) ise: tabanın contentGroup'u içine ekle ve yerel yüzey koordinatlarında konumlandır!
        if (el.attachedTo) {
            const baseEl = elements.find(b => b && b.id === el.attachedTo);
            if (baseEl && baseEl.id !== el.id && baseEl.contentGroup) {
                // Döngüsel sahne ağacı koruması (Circular reference guard)
                if (baseEl.attachedTo === el.id) {
                    delete baseEl.attachedTo;
                }
                if (el.contentGroup.parent !== baseEl.contentGroup) {
                    if (el.contentGroup.parent) el.contentGroup.parent.remove(el.contentGroup);
                    baseEl.contentGroup.add(el.contentGroup);
                }
                if (el.planeGroup) el.planeGroup.visible = false;
                if (el.shadowPlane) el.shadowPlane.visible = false;

                // 🌟 Zemin ögesinin (baseEl) yüzeyinin ön yüz ögelerinden temiz ve doğal gölge almasını sağla
                baseEl.contentGroup.traverse(ch => {
                    if (ch.isMesh && ch !== baseEl.shadowPlane) {
                        ch.receiveShadow = true;
                    }
                });
                const baseScale = baseEl.planeScale || 1.0;
                const childScale = (el.planeScale || 1.0) / (baseScale || 1.0);
                const baseD = Math.max(1, baseEl.depth || 16) + (baseEl.bevelEnabled ? (baseEl.bevelThickness || 2) * 2 : 0);
                const childD = Math.max(1, el.depth || 8) + (el.bevelEnabled ? (el.bevelThickness || 2) * 2 : 0);
                const offset = (el.surfaceOffset !== undefined) ? el.surfaceOffset : 2.5;
                const totalD = (baseD / 2) + (childD / 2) * childScale + (offset / (baseScale || 1.0));
                const locX = (el.surfaceLocalX !== undefined) ? el.surfaceLocalX : 0;
                const locY = (el.surfaceLocalZ !== undefined) ? el.surfaceLocalZ : 0;
                const angleDeg = (el.surfaceAngle !== undefined) ? el.surfaceAngle : 0;
                const angleRad = THREE.MathUtils.degToRad(angleDeg);

                el.contentGroup.position.set(locX, locY, totalD);
                el.contentGroup.rotation.order = 'ZYX';
                el.contentGroup.rotation.set(0, 0, -angleRad);
                el.contentGroup.scale.set(childScale, childScale, childScale);
                const isBehind = totalD < -(baseD / 2);
                const rOrder = (baseEl.contentGroup.renderOrder || 10) + (isBehind ? -5 : 5);
                el.contentGroup.renderOrder = rOrder;
                el.contentGroup.traverse(ch => {
                    if (ch.isMesh) {
                        ch.renderOrder = rOrder;
                        ch.castShadow = true;
                        ch.receiveShadow = isBehind ? true : false;
                    }
                });
                if (el === getActiveElement()) updateGizmoPositions();
                return;
            }
        }

        const camZ = (camera && camera.position && typeof camera.position.z === 'number') ? camera.position.z : 850;
        const maxSafeZ = Math.min(600, camZ - 250);
        const minSafeZ = -2000;
        if (typeof el.posZ === 'number') {
            el.posZ = Math.max(minSafeZ, Math.min(maxSafeZ, el.posZ));
        }

        const zPos = (el.posZ || 0);
        const elev = (el.planeElevation || 0);
        const isStanding = (el.orientation === 'standing');

        // 🧠 Bounding box tespiti ile ögenin gerçek yarı genişliğini, yarı yüksekliğini ve yarı kalınlığını hesapla
        let halfWidth = 60;
        let halfHeight = 85;
        try {
            const m = el.badgeMesh || el.iconMesh || el.textMesh;
            if (m && m.geometry) {
                if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
                const bb = m.geometry.boundingBox;
                halfWidth = Math.max(20, (bb.max.x - bb.min.x) / 2);
                halfHeight = Math.max(20, (bb.max.y - bb.min.y) / 2);
            } else if (el.customGltfModel) {
                const lBox = getElementLocalBoundingBox(el);
                if (lBox && !lBox.isEmpty()) {
                    halfWidth = Math.max(20, (lBox.max.x - lBox.min.x) / 2);
                    halfHeight = Math.max(20, (lBox.max.y - lBox.min.y) / 2);
                }
            }
        } catch (e) {}

        const scale = (el.planeScale !== undefined && el.planeScale !== null) ? el.planeScale : (state.planeScale || 1.0);
        const effD = Math.max(0, parseFloat(el.depth !== undefined ? el.depth : 16) || 0);
        const halfDepth = (effD / 2 + ((el.bevelEnabled && effD > 0) ? (el.bevelThickness || 2) : 0)) * scale;
        const isBaseAligned = !!(el.isBaseAligned || el.isFence || el.estateItemId);

        // 🎯 3D Ögenin Düzlem Üzerinde Kendi Ekseni Etrafında Dönüşünü Önce Hesapla
        if (Array.isArray(el.contentQuat) && el.contentQuat.length === 4) {
            el.contentGroup.quaternion.set(el.contentQuat[0], el.contentQuat[1], el.contentQuat[2], el.contentQuat[3]).normalize();
        } else {
            el.contentGroup.rotation.order = 'ZYX';
            const pitchRad = THREE.MathUtils.degToRad(el.itemPitch || 0);
            const yawRad = THREE.MathUtils.degToRad(el.planeLocalRot || 0);
            const rollRad = THREE.MathUtils.degToRad(el.itemRoll || 0);
            el.contentGroup.rotation.set(pitchRad, yawRad, -rollRad);
        }

        // Gerçek yerel dönüş açısına göre Z derinlik izdüşümü (Dik modda boşuna havaya fırlatmaz)
        let zExtent = halfDepth;
        if (!isBaseAligned && isStanding && window.THREE) {
            const fmwLocal = el.freeMeshWarp;
            const refHalfW = (fmwLocal && fmwLocal.coordSpace === 'local3d' && fmwLocal.baseHalfW > 0) ? fmwLocal.baseHalfW : halfWidth;
            const refHalfH = (fmwLocal && fmwLocal.coordSpace === 'local3d' && fmwLocal.baseHalfH > 0) ? fmwLocal.baseHalfH : halfHeight;
            const rotMat = new THREE.Matrix4().makeRotationFromQuaternion(el.contentGroup.quaternion).elements;
            const sy = (el.scaleY !== undefined ? el.scaleY : 1.0) * (el.heightScale !== undefined ? el.heightScale : 1.0);
            const sx = (el.scaleX !== undefined ? el.scaleX : 1.0);
            zExtent = Math.max(
                halfDepth,
                (Math.abs(rotMat[2]) * refHalfW * sx + Math.abs(rotMat[6]) * refHalfH * sy) * scale + Math.abs(rotMat[10]) * halfDepth
            );
        }
        const groundLift = isBaseAligned ? halfDepth : (isStanding ? zExtent : halfDepth);

        // 🌟 3D Katman Yüksekliği (Öne Al / Geriye At Derinliği)
        const layerIdx = (typeof el.layerIndex === 'number') ? el.layerIndex : elements.indexOf(el);
        const layerLift = Math.max(0, layerIdx) * 6.0;

        const scaleX = scale * (el.scaleX !== undefined ? el.scaleX : 1.0);
        const scaleY = scale * (el.scaleY !== undefined ? el.scaleY : 1.0) * (el.heightScale !== undefined ? el.heightScale : 1.0);
        const scaleZ = scale * (el.scaleZ !== undefined ? el.scaleZ : 1.0);
        if (el.planeGroup) {
            el.planeGroup.position.set(el.posX || 0, el.posY || 0, zPos);
        }
        const useFloorElev = (isStanding && resolveEffectiveShadowSurface(el) === 'floor');
        el.contentGroup.position.set(0, 0, (useFloorElev ? 0 : elev) + groundLift + layerLift);
        el.contentGroup.scale.set(scaleX, scaleY, scaleZ);

        // 🌟 Three.js Render Sıralaması (Üstteki katman her zaman önde çizilir)
        const rOrder = 10 + Math.max(0, layerIdx) * 10;
        el.contentGroup.renderOrder = rOrder;
        el.contentGroup.traverse(ch => {
            if (ch.isMesh) {
                ch.renderOrder = (ch === el.shadowPlane) ? 1 : rOrder;
            }
        });

        if (el.shadowPlane) {
            el.shadowPlane.visible = false;
        }
        updateGlobalShadowPlaneZ();

        if (el === getActiveElement()) {
            if (gridHelper) {
                gridHelper.position.set(0, 0, 0);
                gridHelper.visible = !!state.selected && !!state.showPlaneGrid && el.visible !== false;
            }
            updateLighting();
            updateGizmoPositions();
        }
        if (el.wrap3DShape && el.wrap3DShape !== 'none' && window.TextShapeWrap && typeof window.TextShapeWrap.applyLighting === 'function') {
            window.TextShapeWrap.applyLighting(el, { x: state.sunPosX, y: state.sunPosY, z: state.sunPosZ }, state.lightIntensity);
        }

        // 🌟 Bu ögeye bağlı yüzey çocukları varsa onların da transformunu güncelle
        const attachedChildren = elements.filter(c => c && c.attachedTo === el.id);
        if (attachedChildren.length > 0) {
            attachedChildren.forEach(child => updateContentTransform(child));
        }
    }

    function updateLighting() {
        if (!dirLight) return;

        if (sunGroup) {
            sunGroup.position.set(state.sunPosX, state.sunPosY, state.sunPosZ);
            if (camera) {
                sunGroup.quaternion.copy(camera.quaternion);
            }
        }

        // ☀️ Işık Hedefi: Sahnedeki tüm ögelerin gerçek 3D dünya sınırlarına odaklanır (yüksek gölge çözünürlüğü için)
        const sceneCenter = new THREE.Vector3(0, 0, 0);
        let boxRadius = 240;
        let boxHeightSpan = 80;
        if (elements && elements.length > 0 && window.THREE) {
            const worldBox = new THREE.Box3();
            let hasBounds = false;
            elements.forEach(e => {
                if (e && e.visible !== false && e.contentGroup) {
                    try {
                        e.contentGroup.updateMatrixWorld(true);
                        const eb = new THREE.Box3().setFromObject(e.contentGroup);
                        if (!eb.isEmpty()) {
                            worldBox.union(eb);
                            hasBounds = true;
                        }
                    } catch (ex) {}
                }
            });
            if (hasBounds && !worldBox.isEmpty()) {
                worldBox.getCenter(sceneCenter);
                const bSize = new THREE.Vector3();
                worldBox.getSize(bSize);
                boxRadius = Math.max(120, bSize.length() * 0.52);
                boxHeightSpan = Math.max(45, bSize.y, bSize.z);
            }
        }

        const shadowOpVal = (state && state.shadowOpacity !== undefined) ? (parseFloat(state.shadowOpacity) || 0) : 0;
        const shadowOn = shadowOpVal > 0.005;

        const gPlane = getGlobalShadowPlane();
        if (gPlane && gPlane.material) {
            if (Math.abs((gPlane.material.opacity || 0) - shadowOpVal) > 0.001) {
                gPlane.material.opacity = shadowOpVal;
            }
            updateGlobalShadowPlaneZ();
        }

        // Gölge Boyu (shadowLength) ve güneş konumuna göre dirLight yönünü hesapla
        const sLenScale = Math.max(0.25, Math.min(3.0, parseFloat(state.shadowLength) || 1.0));
        let sunOffset = new THREE.Vector3(state.sunPosX, state.sunPosY, state.sunPosZ).sub(sceneCenter);
        if (sunOffset.lengthSq() < 1) sunOffset.set(280, 600, 450);

        let tanSlope = 1.0;
        if (gPlane && window.THREE) {
            const gNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(gPlane.quaternion).normalize();
            const perpLen = sunOffset.dot(gNormal);
            if (perpLen > 10) {
                const tangVec = sunOffset.clone().addScaledVector(gNormal, -perpLen);
                if (Math.abs(sLenScale - 1.0) > 0.01) {
                    const minPerp = Math.max(45, sunOffset.length() * 0.14);
                    const scaledPerp = Math.max(minPerp, perpLen / sLenScale);
                    const scaledTang = (sLenScale < 1.0) ? tangVec.clone().multiplyScalar(Math.max(0.25, sLenScale)) : tangVec;
                    sunOffset = gNormal.clone().multiplyScalar(scaledPerp).add(scaledTang);
                }
                const effPerp = Math.max(30, sunOffset.dot(gNormal));
                const effTang = sunOffset.clone().addScaledVector(gNormal, -effPerp).length();
                tanSlope = Math.min(3.2, effTang / effPerp);
            }
        }

        const lightDist = Math.max(900, sunOffset.length());
        const effSunDir = sunOffset.clone().normalize();
        dirLight.position.copy(sceneCenter).addScaledVector(effSunDir, lightDist);
        if (dirLight.target) {
            dirLight.target.position.copy(sceneCenter);
            dirLight.target.updateMatrixWorld(true);
        }
        dirLight.updateMatrixWorld(true);
        dirLight.intensity = state.lightIntensity;

        const fillVal = (state && state.frontFillIntensity !== undefined) ? Math.max(0, Math.min(1.8, parseFloat(state.frontFillIntensity) || 0)) : 0.45;
        if (frontFillLight) {
            frontFillLight.position.set(-180, 220, 850);
            frontFillLight.intensity = fillVal * 1.25;
        }
        if (ambLight) {
            ambLight.intensity = 0.55 + fillVal * 0.30;
        }

        dirLight.castShadow = shadowOn;
        if (renderer && renderer.shadowMap) {
            renderer.shadowMap.enabled = shadowOn;
        }

        if (renderer && renderer.shadowMap && renderer.shadowMap.type !== THREE.PCFSoftShadowMap) {
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        }

        if (dirLight.shadow) {
            // Harf aralarından ışık sızmasını boğmamak için yumuşaklık yarıçapını sıkı tut
            dirLight.shadow.radius = Math.max(0.5, (state.shadowSoftness || 2.0) * 0.65);
            dirLight.shadow.needsUpdate = true;
            // Sıkı gölge kamerası: 2048x2048 çözünürlüğü doğrudan ögeler ve gölge izi üzerinde yoğunlaştırır
            const shadowReach = Math.max(160, (boxHeightSpan * tanSlope + 90) * Math.max(1, sLenScale));
            const d = Math.max(260, Math.min(2600, boxRadius + shadowReach));
            dirLight.shadow.camera.left = -d;
            dirLight.shadow.camera.right = d;
            dirLight.shadow.camera.top = d;
            dirLight.shadow.camera.bottom = -d;
            dirLight.shadow.camera.near = Math.max(50, lightDist - d * 1.6);
            dirLight.shadow.camera.far = lightDist + d * 2.2;
            dirLight.shadow.bias = -0.0002;
            dirLight.shadow.normalBias = 0.025;
            dirLight.shadow.camera.updateProjectionMatrix();
        }

        // Dekoratif Güneş Işını Çizgisi: Seçili ögeye veya merkeze rehberlik eder
        if (sunRayLine && sunRayLine.geometry && sunGroup) {
            const rayTarget = new THREE.Vector3(0, 0, 0);
            const activeEl = getActiveElement();
            if (activeEl && activeEl.contentGroup) {
                activeEl.contentGroup.getWorldPosition(rayTarget);
            }
            const pts = [sunGroup.position.clone(), rayTarget];
            sunRayLine.geometry.setFromPoints(pts);
            sunRayLine.computeLineDistances();
        }

        if (elements && elements.length > 0 && window.TextShapeWrap && typeof window.TextShapeWrap.applyLighting === 'function') {
            const sunP = { x: state.sunPosX, y: state.sunPosY, z: state.sunPosZ };
            elements.forEach(elem => {
                if (elem && elem.visible !== false && elem.wrap3DShape && elem.wrap3DShape !== 'none') {
                    window.TextShapeWrap.applyLighting(elem, sunP, state.lightIntensity);
                }
            });
        }
    }

    /**
     * 6. Akıllı On-Demand Render Yöneticisi (GPU & Batarya Dostu)
     */
    let renderScheduled = false;

    function startRenderLoop() {
        if (animFrameId) {
            cancelAnimationFrame(animFrameId);
            animFrameId = null;
        }
        renderScheduled = false; // 🌟 İptal edilen animasyon karesinin kilidini mutlaka aç
        requestRender();
    }

    function getOrCreateBackCanvas() {
        if (!canvasEl || !canvasEl.parentNode) return null;
        let backCvs = document.getElementById('three-d-layer-back');
        if (!backCvs) {
            backCvs = document.createElement('canvas');
            backCvs.id = 'three-d-layer-back';
            backCvs.style.position = 'absolute';
            backCvs.style.top = '0';
            backCvs.style.left = '0';
            backCvs.style.width = '100%';
            backCvs.style.height = '100%';
            backCvs.style.zIndex = '15';
            backCvs.style.pointerEvents = 'none';
            backCvs.style.display = 'none';
            canvasEl.parentNode.appendChild(backCvs);
        }
        if (backCvs.width !== canvasEl.width || backCvs.height !== canvasEl.height) {
            backCvs.width = canvasEl.width;
            backCvs.height = canvasEl.height;
        }
        return backCvs;
    }

    const _splitCenterVec = (typeof THREE !== 'undefined') ? new THREE.Vector3() : null;
    const _splitNodeVec = (typeof THREE !== 'undefined') ? new THREE.Vector3() : null;

    function applyDepthSplitPass(el, layerFilter) {
        if (!el || !el.wrap3DDepthSplit || !el.textMesh || !el.contentGroup) return;
        const centerV = _splitCenterVec || new THREE.Vector3();
        const nodeV = _splitNodeVec || new THREE.Vector3();
        if (el.planeGroup) el.planeGroup.updateMatrixWorld(true);
        el.contentGroup.getWorldPosition(centerV);
        const pivotZ = centerV.z;
        const showBack = (layerFilter === 'back');

        el.textMesh.traverse(ch => {
            if (!ch || ch === el.textMesh || !ch.isMesh) return;
            if (ch.userData && ch.userData.isShapeWrapCarrier) {
                ch.visible = (layerFilter === 'back') ? (el.behindMask === true) : (el.behindMask !== true);
                return;
            }
            ch.getWorldPosition(nodeV);
            const isBehindCenter = (nodeV.z < pivotZ - 0.5);
            ch.visible = showBack ? isBehindCenter : !isBehindCenter;
        });
    }

    function restoreDepthSplitPass(el) {
        if (!el || !el.textMesh) return;
        el.textMesh.traverse(ch => {
            if (ch && ch !== el.textMesh && ch.isMesh) {
                ch.visible = true;
            }
        });
    }

    function renderSceneToCanvases() {
        if (!state.active || !renderer || !scene || !camera) return;
        const fgActive = !!(window.ForegroundMask && typeof window.ForegroundMask.isActive === 'function' && window.ForegroundMask.isActive());
        const hasBehind = fgActive && elements.some(e => e.visible !== false && (e.behindMask === true || e.wrap3DDepthSplit === true));
        const existingBack = document.getElementById('three-d-layer-back');

        if (!hasBehind) {
            if (existingBack) existingBack.style.display = 'none';
            elements.forEach(e => {
                if (e.wrap3DDepthSplit) restoreDepthSplitPass(e);
                if (e.planeGroup) e.planeGroup.visible = (e.visible !== false);
            });
            renderer.render(scene, camera);
            return;
        }

        const backCvs = getOrCreateBackCanvas();
        if (!backCvs) {
            renderer.render(scene, camera);
            return;
        }

        const prevGrid = gridHelper ? gridHelper.visible : false;
        const prevSun = sunGroup ? sunGroup.visible : false;
        const prevRay = sunRayLine ? sunRayLine.visible : false;

        // 1. Ön plan maskesi arkasındaki 3D ögeleri ve arka yay harflerini çiz (#three-d-layer-back, z: 15)
        if (gridHelper) gridHelper.visible = false;
        if (sunGroup) sunGroup.visible = false;
        if (sunRayLine) sunRayLine.visible = false;
        elements.forEach(e => {
            if (e.planeGroup) e.planeGroup.visible = (e.visible !== false && (e.behindMask === true || e.wrap3DDepthSplit === true));
            if (e.visible !== false && e.wrap3DDepthSplit === true) applyDepthSplitPass(e, 'back');
        });
        renderer.render(scene, camera);
        const bCtx = backCvs.getContext('2d');
        bCtx.clearRect(0, 0, backCvs.width, backCvs.height);
        bCtx.drawImage(canvasEl, 0, 0, backCvs.width, backCvs.height);
        backCvs.style.display = (canvasEl.style.display !== 'none') ? 'block' : 'none';

        // 2. Ön plan maskesi önündeki 3D ögeleri, ön yay harflerini ve kılavuzları çiz (#three-d-layer)
        if (gridHelper) gridHelper.visible = prevGrid;
        if (sunGroup) sunGroup.visible = prevSun;
        if (sunRayLine) sunRayLine.visible = prevRay;
        elements.forEach(e => {
            if (e.planeGroup) e.planeGroup.visible = (e.visible !== false && (e.behindMask !== true || e.wrap3DDepthSplit === true));
            if (e.visible !== false && e.wrap3DDepthSplit === true) applyDepthSplitPass(e, 'front');
        });
        renderer.render(scene, camera);

        // 3. Raycast ve etkileşim için görünürlüğü geri yükle
        elements.forEach(e => {
            if (e.wrap3DDepthSplit === true) restoreDepthSplitPass(e);
            if (e.planeGroup) e.planeGroup.visible = (e.visible !== false);
        });
    }

    function requestRender() {
        if (!renderScheduled) {
            renderScheduled = true;
            animFrameId = requestAnimationFrame(() => {
                renderScheduled = false;
                animFrameId = null;
                if (state.active && renderer && scene && camera) {
                    try {
                        renderSceneToCanvases();
                    } catch (renderErr) {
                        console.error('[ThreeDEngine] Render hatası:', renderErr);
                    }
                }
            });
        }
    }

    /**
     * 7. 🎯 4 KÖŞE TUTAMAÇ KALİBRATÖRÜ (Corner Pin Plane Controller)
     */
    function initCornerPinOverlay() {
        const container = document.getElementById('canvas-container');
        if (!container) return;

        if (cornerPinOverlayEl) {
            updateCornerPinHandlesFromScene();
            return;
        }

        const overlay = document.createElement('div');
        overlay.id = 'threeDCornerPinOverlay';
        overlay.className = 'three-d-corner-pin-overlay';
        overlay.style.display = 'none';

        overlay.innerHTML = `
            <svg id="threeDCornerPinSvg" class="three-d-corner-pin-svg">
                <polygon id="threeDCornerPinPoly" class="three-d-corner-pin-poly" points="0,0 0,0 0,0 0,0"></polygon>
            </svg>
            <div class="three-d-pin-node" data-idx="0" title="Sol-Üst Köşe"><span class="pin-tag">1</span></div>
            <div class="three-d-pin-node" data-idx="1" title="Sağ-Üst Köşe"><span class="pin-tag">2</span></div>
            <div class="three-d-pin-node" data-idx="2" title="Sağ-Alt Köşe"><span class="pin-tag">3</span></div>
            <div class="three-d-pin-node" data-idx="3" title="Sol-Alt Köşe"><span class="pin-tag">4</span></div>
        `;

        container.appendChild(overlay);
        cornerPinOverlayEl = overlay;
        attachCornerPinEvents(overlay);
        updateCornerPinHandlesFromScene();
    }

    function syncCornerPinButtonUI() {
        const btn = document.getElementById('threeDCornerPinToggleBtn');
        if (btn) {
            btn.classList.toggle('active', !!state.cornerPinActive);
            btn.innerHTML = state.cornerPinActive
                ? '<i class="fas fa-bullseye"></i> 4 Köşe'
                : '<i class="fas fa-crosshairs"></i> 4 Köşe Oturtma';
        }
        const sideBtn = document.getElementById('btnTextFreeCorner');
        if (sideBtn && state.active) {
            sideBtn.classList.toggle('active', !!state.cornerPinActive);
        }
    }

    async function toggleCornerPinMode(forceState) {
        state.cornerPinActive = (forceState !== undefined) ? !!forceState : !state.cornerPinActive;
        if (state.cornerPinActive) {
            if (window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
                window.CanvasEmptyState.dismiss();
            } else {
                const es = document.getElementById('canvasEmptyState');
                if (es) { es.classList.add('is-hidden'); es.style.display = 'none'; }
            }
            if (!state.active || !state.loaded || !scene || !renderer || elements.length === 0) {
                await openStudio(true, false, false);
            }
            if (canvasEl) canvasEl.style.display = 'block';
            if (!state.selected) {
                setSelected(true, { silent: true, openPanel: false });
            }
            cornerPins[0] = { x: 0, y: 0 };
        }
        initCornerPinOverlay();
        if (cornerPinOverlayEl) {
            cornerPinOverlayEl.style.display = state.cornerPinActive ? 'block' : 'none';
        }
        // Corner Pin aktifken Gizmo'yu gizle, kapatılınca Gizmo aktifse geri getir
        if (state.cornerPinActive) {
            if (gizmoOverlayEl) gizmoOverlayEl.style.display = 'none';
        } else if (state.gizmoActive) {
            if (gizmoOverlayEl) {
                gizmoOverlayEl.style.display = 'block';
                updateGizmoPositions();
            }
        }
        syncCornerPinButtonUI();
    }

    function getEffectiveCanvasScale() {
        if (typeof window.getGlobalScale === 'function') {
            const gs = window.getGlobalScale();
            if (typeof gs === 'number' && isFinite(gs) && gs > 0) return gs;
        }
        return (typeof window.scaleFactor === 'number' && window.scaleFactor > 0) ? window.scaleFactor : 1.0;
    }

    function unprojectCanvasPointToWorldZ(canvasX, canvasY, targetWorldZ, cw, ch) {
        if (!camera || typeof THREE === 'undefined') {
            return { x: canvasX - cw / 2, y: -(canvasY - ch / 2) };
        }
        camera.updateMatrixWorld();
        const ndcX = (canvasX / Math.max(1, cw)) * 2 - 1;
        const ndcY = -(canvasY / Math.max(1, ch)) * 2 + 1;
        const nearPt = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(camera);
        const dir = nearPt.sub(camera.position);
        if (Math.abs(dir.z) < 1e-6) {
            return { x: canvasX - cw / 2, y: -(canvasY - ch / 2) };
        }
        const t = (targetWorldZ - camera.position.z) / dir.z;
        return {
            x: camera.position.x + dir.x * t,
            y: camera.position.y + dir.y * t
        };
    }

    function getCornerPinBaseHalfSize(el) {
        let localHalfW = 140;
        let localHalfH = 55;
        if (el && el.contentGroup) {
            try {
                const m = (el.badgeMesh || el.iconMesh || el.textMesh) || (el.contentGroup.children && el.contentGroup.children.find(c => c.isMesh));
                if (m && m.geometry) {
                    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
                    const bb = m.geometry.boundingBox;
                    if (bb) {
                        localHalfW = Math.max(40, Math.abs(bb.max.x - bb.min.x) / 2);
                        localHalfH = Math.max(24, Math.abs(bb.max.y - bb.min.y) / 2);
                    }
                }
            } catch (e) {}
        }
        return { localHalfW, localHalfH };
    }

    function getPixelsPerWorldUnitAtZ(worldZ, cw) {
        if (!camera || typeof THREE === 'undefined') return 1.0;
        try {
            camera.updateMatrixWorld();
            const p0 = new THREE.Vector3(0, 0, worldZ).project(camera);
            const p1 = new THREE.Vector3(1, 0, worldZ).project(camera);
            const px = Math.abs((p1.x - p0.x) * cw / 2);
            return px > 0.001 ? px : 1.0;
        } catch (e) {
            return 1.0;
        }
    }

    function updateCornerPinHandlesFromScene() {
        const container = document.getElementById('canvas-container');
        if (!container || !cornerPinOverlayEl) return;

        const cw = parseFloat(container.style.width) || container.offsetWidth || 1920;
        const ch = parseFloat(container.style.height) || container.offsetHeight || 1080;
        let cx = cw / 2;
        let cy = ch / 2;
        let worldZ = (state.posZ || 0);
        const act = getActiveElement();
        if (camera && act && act.contentGroup) {
            try {
                const wp = new THREE.Vector3();
                act.contentGroup.getWorldPosition(wp);
                worldZ = wp.z;
                wp.project(camera);
                cx = (wp.x + 1) * cw / 2;
                cy = (-wp.y + 1) * ch / 2;
            } catch (e) {}
        }

        const ppu = getPixelsPerWorldUnitAtZ(worldZ, cw);
        const { localHalfW, localHalfH } = getCornerPinBaseHalfSize(act);
        const curScale = (act && act.planeScale !== undefined && act.planeScale !== null) ? act.planeScale : (state.planeScale || 1.0);
        const halfW = localHalfW * curScale * ppu;
        const halfH = localHalfH * curScale * ppu;

        if (cornerPins[0].x === 0 && cornerPins[0].y === 0) {
            let initializedFromMesh = false;
            if (camera && act && act.contentGroup && act.planeGroup && typeof THREE !== 'undefined') {
                try {
                    act.planeGroup.updateMatrixWorld(true);
                    let localCorners = [
                        new THREE.Vector3(-localHalfW, localHalfH, 0),
                        new THREE.Vector3(localHalfW, localHalfH, 0),
                        new THREE.Vector3(localHalfW, -localHalfH, 0),
                        new THREE.Vector3(-localHalfW, -localHalfH, 0)
                    ];
                    if (canUseFreeCornerVertexWarp(act)) {
                        const fmwInit = (act.freeMeshWarp && act.freeMeshWarp.coordSpace === 'local3d')
                            ? act.freeMeshWarp
                            : (act.freeMeshWarp ? ensureLocal3DFreeMeshWarp(act) : null);
                        if (fmwInit && fmwInit.top && fmwInit.top.length >= 2 && fmwInit.bot && fmwInit.bot.length >= 2) {
                            const t0 = fmwInit.top[0];
                            const t1 = fmwInit.top[fmwInit.top.length - 1];
                            const b1 = fmwInit.bot[fmwInit.bot.length - 1];
                            const b0 = fmwInit.bot[0];
                            localCorners = [
                                new THREE.Vector3(t0.x, t0.y, 0),
                                new THREE.Vector3(t1.x, t1.y, 0),
                                new THREE.Vector3(b1.x, b1.y, 0),
                                new THREE.Vector3(b0.x, b0.y, 0)
                            ];
                        }
                    }
                    const projected = localCorners.map(v => {
                        v.applyMatrix4(act.contentGroup.matrixWorld);
                        v.project(camera);
                        return {
                            x: Math.round((v.x + 1) * cw / 2),
                            y: Math.round((-v.y + 1) * ch / 2)
                        };
                    });
                    if (projected.every(p => isFinite(p.x) && isFinite(p.y))) {
                        cornerPins[0] = projected[0];
                        cornerPins[1] = projected[1];
                        cornerPins[2] = projected[2];
                        cornerPins[3] = projected[3];
                        initializedFromMesh = true;
                    }
                } catch (e) {}
            }
            if (!initializedFromMesh) {
                cornerPins[0] = { x: Math.round(cx - halfW), y: Math.round(cy - halfH) };
                cornerPins[1] = { x: Math.round(cx + halfW), y: Math.round(cy - halfH) };
                cornerPins[2] = { x: Math.round(cx + halfW), y: Math.round(cy + halfH) };
                cornerPins[3] = { x: Math.round(cx - halfW), y: Math.round(cy + halfH) };
            }
        }

        renderCornerPinDOM();
    }

    function updateCornerPinOverlay() {
        updateCornerPinHandlesFromScene();
    }
    const updateCornerPinVisuals = updateCornerPinOverlay;

    function renderCornerPinDOM() {
        if (!cornerPinOverlayEl) return;
        const container = document.getElementById('canvas-container');
        const cw = container ? (parseFloat(container.style.width) || container.offsetWidth || 1920) : 1920;
        let sf = getEffectiveCanvasScale();
        if (!sf) {
            const previewArea = document.getElementById('preview-area');
            const availW = previewArea ? (previewArea.offsetWidth - 40) : 1200;
            sf = cw > 0 ? (availW / cw) : 0.62;
        }
        const referenceSf = 0.62;
        const zoomComp = Math.max(1.0, referenceSf / sf);
        const effectiveGizmoScale = (state.gizmoScale || 1.0) * zoomComp;
        cornerPinOverlayEl.style.setProperty('--gizmo-scale', effectiveGizmoScale.toFixed(3));

        const nodes = cornerPinOverlayEl.querySelectorAll('.three-d-pin-node');
        const poly = cornerPinOverlayEl.querySelector('#threeDCornerPinPoly');

        let pointsStr = '';
        nodes.forEach((node, idx) => {
            const p = cornerPins[idx];
            node.style.left = p.x + 'px';
            node.style.top = p.y + 'px';
            pointsStr += `${p.x},${p.y} `;
        });

        if (poly) poly.setAttribute('points', pointsStr.trim());
    }

    function canUseFreeCornerVertexWarp(el) {
        if (!el || !el.textMesh || !el.textMesh.geometry) return false;
        if (isSelfPivotedElement(el)) return false;
        if (el.wrap3DShape && el.wrap3DShape !== 'none') return false;
        const type = String(el.elementType || 'text');
        return type === 'text' || type === 'combo_pin' || type === 'combo_arrow';
    }

    function ensureLocal3DFreeMeshWarp(el) {
        if (!el) return null;
        if (el.freeMeshWarp && el.freeMeshWarp.coordSpace === 'local3d' && Array.isArray(el.freeMeshWarp.top) && el.freeMeshWarp.top.length >= 2 && Array.isArray(el.freeMeshWarp.bot) && el.freeMeshWarp.bot.length >= 2) {
            return el.freeMeshWarp;
        }
        let baseHalfW = 140;
        let baseHalfH = 36;
        if (el._unwarpedTextGeomData && el._unwarpedTextGeomData.bb) {
            const bb = el._unwarpedTextGeomData.bb;
            baseHalfW = Math.max(20, (bb.max.x - bb.min.x) * 0.5);
            baseHalfH = Math.max(12, (bb.max.y - bb.min.y) * 0.5);
        } else if (el.textMesh && el.textMesh.geometry) {
            if (!el.textMesh.geometry.boundingBox) el.textMesh.geometry.computeBoundingBox();
            const bb = el.textMesh.geometry.boundingBox;
            if (bb) {
                baseHalfW = Math.max(20, (bb.max.x - bb.min.x) * 0.5);
                baseHalfH = Math.max(12, (bb.max.y - bb.min.y) * 0.5);
            }
        }

        const existing = el.freeMeshWarp;
        if (existing && Array.isArray(existing.top) && existing.top.length >= 2 && Array.isArray(existing.bot) && existing.bot.length >= 2) {
            const evalTop = buildFreeMeshRailEvaluator3D(existing.top);
            const evalBot = buildFreeMeshRailEvaluator3D(existing.bot);
            let wMinX = Infinity, wMaxX = -Infinity, wMinY = Infinity, wMaxY = -Infinity;
            const chk = (p) => {
                if (p.x < wMinX) wMinX = p.x;
                if (p.x > wMaxX) wMaxX = p.x;
                if (p.y < wMinY) wMinY = p.y;
                if (p.y > wMaxY) wMaxY = p.y;
            };
            existing.top.forEach(chk);
            existing.bot.forEach(chk);
            for (let k = 0; k <= 24; k++) {
                chk(evalTop(k / 24));
                chk(evalBot(k / 24));
            }
            const warpMidX = (wMinX + wMaxX) * 0.5;
            const warpMidY = (wMinY + wMaxY) * 0.5;
            const refW = (existing.refW && existing.refW > 5) ? existing.refW : Math.max(1, wMaxX - wMinX);
            const refH = (existing.refH && existing.refH > 5) ? existing.refH : Math.max(1, wMaxY - wMinY);
            const sx = (baseHalfW * 2) / refW;
            const sy = (baseHalfH * 2) / refH;
            const convertArr = (arr) => arr.map(p => ({
                x: Number(((p.x - warpMidX) * sx).toFixed(2)),
                y: Number((-(p.y - warpMidY) * sy).toFixed(2)),
                u: Number(p.u) || 0
            }));
            el.freeMeshWarp = {
                coordSpace: 'local3d',
                baseHalfW,
                baseHalfH,
                top: convertArr(existing.top),
                bot: convertArr(existing.bot)
            };
            return el.freeMeshWarp;
        }

        el.freeMeshWarp = {
            coordSpace: 'local3d',
            baseHalfW,
            baseHalfH,
            top: [
                { x: Number((-baseHalfW).toFixed(2)), y: Number(baseHalfH.toFixed(2)), u: 0 },
                { x: Number(baseHalfW.toFixed(2)), y: Number(baseHalfH.toFixed(2)), u: 1 }
            ],
            bot: [
                { x: Number((-baseHalfW).toFixed(2)), y: Number((-baseHalfH).toFixed(2)), u: 0 },
                { x: Number(baseHalfW.toFixed(2)), y: Number((-baseHalfH).toFixed(2)), u: 1 }
            ]
        };
        return el.freeMeshWarp;
    }

    function unprojectCanvasPointToLocalContentPlane(act, canvasX, canvasY, cw, ch) {
        if (!act || !act.contentGroup || !act.planeGroup || !camera || typeof THREE === 'undefined') return null;
        try {
            act.planeGroup.updateMatrixWorld(true);
            camera.updateMatrixWorld();
            const ndcX = (canvasX / Math.max(1, cw)) * 2 - 1;
            const ndcY = -(canvasY / Math.max(1, ch)) * 2 + 1;
            const rayNear = new THREE.Vector3(ndcX, ndcY, -1).unproject(camera);
            const rayFar = new THREE.Vector3(ndcX, ndcY, 1).unproject(camera);
            const inv = new THREE.Matrix4().copy(act.contentGroup.matrixWorld).invert();
            rayNear.applyMatrix4(inv);
            rayFar.applyMatrix4(inv);
            const dir = rayFar.sub(rayNear);
            if (Math.abs(dir.z) < 1e-4) return null;
            const t = -rayNear.z / dir.z;
            return {
                x: Number((rayNear.x + t * dir.x).toFixed(2)),
                y: Number((rayNear.y + t * dir.y).toFixed(2))
            };
        } catch (e) {
            return null;
        }
    }

    function applyFastCornerWarpToTextMesh(act) {
        if (!act || !act.textMesh || !act.textMesh.geometry) return false;
        const geo = act.textMesh.geometry;
        const pos = geo.attributes && geo.attributes.position;
        if (!pos) return false;
        if (!act._unwarpedTextGeomData || !act._unwarpedTextGeomData.pos || act._unwarpedTextGeomData.pos.length !== pos.array.length) {
            recreateContentMeshes(act);
            requestRender();
            return true;
        }
        pos.array.set(act._unwarpedTextGeomData.pos);
        applyTextWarpToGeometry(geo, act);
        act._localBoundingBox = null;
        updateNeonPlane(act);
        requestRender();
        return true;
    }

    function applyFreeVertexCornerPinDrag(act, idx, canvasX, canvasY) {
        const container = document.getElementById('canvas-container');
        if (!container || !act) return false;
        const cw = parseFloat(container.style.width) || container.offsetWidth || 1920;
        const ch = parseFloat(container.style.height) || container.offsetHeight || 1080;
        const localPt = unprojectCanvasPointToLocalContentPlane(act, canvasX, canvasY, cw, ch);
        if (!localPt || !isFinite(localPt.x) || !isFinite(localPt.y)) return false;

        const fmw = ensureLocal3DFreeMeshWarp(act);
        if (!fmw) return false;

        const applyCornerShift = (arr, targetIndex, nx, ny, fromStart) => {
            const oldX = arr[targetIndex].x;
            const oldY = arr[targetIndex].y;
            const dx = nx - oldX;
            const dy = ny - oldY;
            arr[targetIndex].x = nx;
            arr[targetIndex].y = ny;
            for (let i = 1; i < arr.length - 1; i++) {
                const w = fromStart ? (1 - (Number(arr[i].u) || 0)) : (Number(arr[i].u) || 0);
                arr[i].x = Number((arr[i].x + dx * w).toFixed(2));
                arr[i].y = Number((arr[i].y + dy * w).toFixed(2));
            }
        };

        if (idx === 0) applyCornerShift(fmw.top, 0, localPt.x, localPt.y, true);
        else if (idx === 1) applyCornerShift(fmw.top, fmw.top.length - 1, localPt.x, localPt.y, false);
        else if (idx === 2) applyCornerShift(fmw.bot, fmw.bot.length - 1, localPt.x, localPt.y, false);
        else if (idx === 3) applyCornerShift(fmw.bot, 0, localPt.x, localPt.y, true);

        return applyFastCornerWarpToTextMesh(act);
    }

    function attachCornerPinEvents(overlay) {
        const stopPinBubble = (ev) => {
            if (ev.target && ev.target.closest && ev.target.closest('.three-d-pin-node')) {
                ev.stopPropagation();
            }
        };
        overlay.addEventListener('mousedown', stopPinBubble);
        overlay.addEventListener('click', stopPinBubble);
        const nodes = overlay.querySelectorAll('.three-d-pin-node');
        nodes.forEach(node => {
            const idx = parseInt(node.getAttribute('data-idx'));
            let isDown = false;
            let hasDraggedPin = false;
            let startClientX, startClientY, startPinX, startPinY;

            node.addEventListener('pointerdown', (e) => {
                isDown = true;
                hasDraggedPin = false;
                window._suppressOutsideDeselectUntil = Date.now() + 60000;
                startClientX = e.clientX;
                startClientY = e.clientY;
                startPinX = cornerPins[idx].x;
                startPinY = cornerPins[idx].y;
                node.setPointerCapture(e.pointerId);
                e.stopPropagation();
                e.preventDefault();
            });

            node.addEventListener('pointermove', (e) => {
                if (!isDown) return;
                window._suppressOutsideDeselectUntil = Date.now() + 60000;
                const sf = getEffectiveCanvasScale();
                const dx = (e.clientX - startClientX) / sf;
                const dy = (e.clientY - startClientY) / sf;
                if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) hasDraggedPin = true;
                cornerPins[idx].x = Math.round(startPinX + dx);
                cornerPins[idx].y = Math.round(startPinY + dy);

                renderCornerPinDOM();
                const act = getActiveElement();
                if (canUseFreeCornerVertexWarp(act)) {
                    applyFreeVertexCornerPinDrag(act, idx, cornerPins[idx].x, cornerPins[idx].y);
                } else {
                    solvePerspectiveFromCornerPins();
                }
            });

            const onUp = (e) => {
                if (!isDown) return;
                isDown = false;
                window._suppressOutsideDeselectUntil = Date.now() + 700;
                try { node.releasePointerCapture(e.pointerId); } catch(ex){}
                if (hasDraggedPin) {
                    const act = getActiveElement();
                    if (canUseFreeCornerVertexWarp(act)) {
                        applyFastCornerWarpToTextMesh(act);
                        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                        if (typeof window.recordHistory === 'function') {
                            window.recordHistory('3D Serbest Köşe Güncellendi', true);
                        }
                    } else {
                        syncControlsUI();
                        notifyExternalUpdates(true);
                        if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.recalibrateDepthForPlane === 'function') {
                            window.ThreeDSmartSun.recalibrateDepthForPlane();
                        }
                        if (typeof window.recordHistory === 'function') {
                            window.recordHistory('4 Köşe Perspektifi Güncellendi', true);
                        }
                    }
                }
            };

            node.addEventListener('pointerup', onUp);
            node.addEventListener('pointercancel', onUp);
        });
    }

    function solvePerspectiveFromCornerPins() {
        const container = document.getElementById('canvas-container');
        if (!container) return;
        const cw = parseFloat(container.style.width) || container.offsetWidth || 1920;
        const ch = parseFloat(container.style.height) || container.offsetHeight || 1080;

        const p0 = cornerPins[0];
        const p1 = cornerPins[1];
        const p2 = cornerPins[2];
        const p3 = cornerPins[3];

        const cx = (p0.x + p1.x + p2.x + p3.x) / 4;
        const cy = (p0.y + p1.y + p2.y + p3.y) / 4;

        const topW = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        const botW = Math.hypot(p2.x - p3.x, p2.y - p3.y);
        const leftH = Math.hypot(p3.x - p0.x, p3.y - p0.y);
        const rightH = Math.hypot(p2.x - p1.x, p2.y - p1.y);

        const widthRatio = topW / Math.max(1, botW);
        let solvedPitch = 0;
        if (widthRatio < 1) {
            solvedPitch = -Math.round((1 - widthRatio) * 115);
        } else {
            solvedPitch = Math.round((widthRatio - 1) * 115);
        }
        solvedPitch = Math.max(-85, Math.min(85, solvedPitch));

        const heightRatio = leftH / Math.max(1, rightH);
        let solvedYaw = 0;
        if (heightRatio > 1) {
            solvedYaw = Math.round((heightRatio - 1) * 85);
        } else {
            solvedYaw = -Math.round((1 / heightRatio - 1) * 85);
        }
        solvedYaw = Math.max(-80, Math.min(80, solvedYaw));

        const rollRad = Math.atan2(p2.y - p3.y, p2.x - p3.x);
        const solvedCssRoll = Math.round(rollRad * (180 / Math.PI));

        const act = getActiveElement();
        let targetWorldZ = (state.posZ || 0);
        if (act && act.contentGroup) {
            try {
                const wp0 = new THREE.Vector3();
                act.contentGroup.getWorldPosition(wp0);
                targetWorldZ = wp0.z;
            } catch (e) {}
        }

        const ppu = getPixelsPerWorldUnitAtZ(targetWorldZ, cw);
        const { localHalfW } = getCornerPinBaseHalfSize(act);
        const avgW = (topW + botW) / 2;
        const avgWorldW = avgW / Math.max(0.01, ppu);
        const oldScale = state.planeScale || 1.0;
        state.planeScale = Math.max(0.25, Math.min(3.0, parseFloat((avgWorldW / Math.max(40, localHalfW * 2)).toFixed(2))));

        if (act && isSelfPivotedElement(act)) {
            state.itemPitch = solvedPitch;
            state.planeLocalRot = solvedYaw;
            state.itemRoll = solvedCssRoll;
            state.planePitch = 0;
            state.planeYaw = 0;
            state.planeRoll = 0;
            act.itemPitch = solvedPitch;
            act.planeLocalRot = solvedYaw;
            act.itemRoll = solvedCssRoll;
            act.contentQuat = null;
            act._gizmoAngles = { x: solvedPitch, y: solvedYaw, z: solvedCssRoll };
            act.planePitch = 0;
            act.planeYaw = 0;
            act.planeRoll = 0;
            act.planeScale = state.planeScale;
        } else {
            const solvedPlaneRoll = -solvedCssRoll;
            state.planePitch = solvedPitch;
            state.planeYaw = solvedYaw;
            state.planeRoll = solvedPlaneRoll;
            if (act) {
                act.planePitch = solvedPitch;
                act.planeYaw = solvedYaw;
                act.planeRoll = solvedPlaneRoll;
                act.planeScale = state.planeScale;
            }
        }

        if (Math.abs(state.planeScale - oldScale) > 0.001 && window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateScaleDelta === 'function') {
            window.ThreeDGrouping.propagateScaleDelta(act, state.planeScale, oldScale);
        }

        updatePlaneTransform(act);
        updateContentTransform(act);

        let worldShiftX = 0;
        let worldShiftY = 0;
        if (act && act.contentGroup) {
            try {
                act.planeGroup.updateMatrixWorld(true);
                const wpAfter = new THREE.Vector3();
                act.contentGroup.getWorldPosition(wpAfter);
                targetWorldZ = wpAfter.z;
                worldShiftX = wpAfter.x - (act.posX || 0);
                worldShiftY = wpAfter.y - (act.posY || 0);
            } catch (e) {}
        }

        const worldTarget = unprojectCanvasPointToWorldZ(cx, cy, targetWorldZ, cw, ch);
        state.posX = Math.round(worldTarget.x - worldShiftX);
        state.posY = Math.round(worldTarget.y - worldShiftY);
        if (act) {
            act.posX = state.posX;
            act.posY = state.posY;
        }

        updatePlaneTransform(act);
        updateContentTransform(act);
        syncControlsUI();
        notifyExternalUpdates();
        requestRender();
    }

    /**
     * 7.1 🎯 3D EKSEN GİZMO (3D Transform Gimbal with Arcs, Beads & Axis Tips)
     */
    function showGizmoHud(text, clientX, clientY) {
        if (!gizmoOverlayEl || state.gizmoShowHud === false) return;
        const hud = gizmoOverlayEl.querySelector('#threeDGizmoHud');
        if (!hud) return;
        hud.textContent = text;
        const container = document.getElementById('canvas-container');
        if (container) {
            const rect = container.getBoundingClientRect();
            const sf = getEffectiveCanvasScale();
            const localX = (clientX - rect.left) / sf;
            const localY = (clientY - rect.top) / sf;
            hud.style.left = (localX + 16) + 'px';
            hud.style.top = (localY - 24) + 'px';
        } else {
            hud.style.left = (clientX + 14) + 'px';
            hud.style.top = (clientY - 32) + 'px';
        }
        hud.style.display = 'block';
    }

    function hideGizmoHud() {
        if (!gizmoOverlayEl) return;
        const hud = gizmoOverlayEl.querySelector('#threeDGizmoHud');
        if (hud) hud.style.display = 'none';
    }

    function initGizmoOverlay() {
        const container = document.getElementById('canvas-container');
        if (!container) return;

        if (gizmoOverlayEl) {
            updateGizmoPositions();
            return;
        }

        const overlay = document.createElement('div');
        overlay.id = 'threeDGizmoOverlay';
        overlay.className = 'three-d-gizmo-overlay';
        overlay.style.display = (state.gizmoActive && !state.cornerPinActive) ? 'block' : 'none';

        overlay.innerHTML = `
            <svg id="threeDGizmoSvg" class="three-d-gizmo-svg">
                <defs>
                    <marker id="gizmoArrowX" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
                        <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#ef4444"/>
                    </marker>
                    <marker id="gizmoArrowY" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
                        <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#10b981"/>
                    </marker>
                    <marker id="gizmoArrowZ" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
                        <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#00d2ff"/>
                    </marker>
                </defs>
                <!-- Şeffaf Geniş Tutma Çizgileri (Ok çizgisi ve ucu boyunca doğrudan sürüklenebilir) -->
                <line id="threeDGizmoHitX" class="three-d-gizmo-hit-line" x1="0" y1="0" x2="0" y2="0"></line>
                <line id="threeDGizmoHitY" class="three-d-gizmo-hit-line" x1="0" y1="0" x2="0" y2="0"></line>
                <line id="threeDGizmoHitZ" class="three-d-gizmo-hit-line" x1="0" y1="0" x2="0" y2="0"></line>
                <!-- 3D Döndürme Yayları (Quadrant Arcs) -->
                <path id="threeDGizmoArcX" class="three-d-gizmo-arc three-d-gizmo-arc-x"></path>
                <path id="threeDGizmoArcY" class="three-d-gizmo-arc three-d-gizmo-arc-y"></path>
                <path id="threeDGizmoArcZ" class="three-d-gizmo-arc three-d-gizmo-arc-z"></path>
                <!-- 3D Eksen Çizgileri ve Ok Uçları -->
                <line id="threeDGizmoLineX" class="three-d-gizmo-axis-x" x1="0" y1="0" x2="0" y2="0" marker-end="url(#gizmoArrowX)"></line>
                <line id="threeDGizmoLineY" class="three-d-gizmo-axis-y" x1="0" y1="0" x2="0" y2="0" marker-end="url(#gizmoArrowY)"></line>
                <line id="threeDGizmoLineZ" class="three-d-gizmo-axis-z" x1="0" y1="0" x2="0" y2="0" marker-end="url(#gizmoArrowZ)"></line>
                <!-- Güneş Işık Çizgisi -->
                <line id="threeDGizmoSunLine" class="three-d-gizmo-sun-line" x1="0" y1="0" x2="0" y2="0"></line>
                <!-- Merkez Pivot Referans Noktası (Kaba buton yerine estetik pivot) -->
                <circle id="threeDGizmoOriginDot" class="three-d-gizmo-origin-dot" cx="0" cy="0" r="3.5"></circle>
                <!-- Merkez Serbest Taşıma Tutamacı (Gizmo açıkken bile merkezden tutup serbest taşıma sağlar) -->
                <circle id="threeDGizmoCenterMove" class="three-d-gizmo-center-move" cx="0" cy="0" r="16" title="Serbest Taşı"></circle>
            </svg>
            <!-- Eksen Ucu Tutamaçları (Kaydırma / Eksen Boyunca Taşıma) -->
            <div id="threeDGizmoTipX" class="three-d-gizmo-tip three-d-gizmo-tip-x" title="X Ekseni: Sol / Sağ (Çift tık: Sıfırla)">X</div>
            <div id="threeDGizmoTipY" class="three-d-gizmo-tip three-d-gizmo-tip-y" title="Y Ekseni: Aşağı / Yukarı (Çift tık: Sıfırla)">Y</div>
            <div id="threeDGizmoTipZ" class="three-d-gizmo-tip three-d-gizmo-tip-z" title="Z Ekseni: İleri / Geri Derinlik (Çift tık: Sıfırla)">Z</div>
            <!-- Yay Üzerindeki Renkli Döndürme Noktaları (Beads / Dots) -->
            <div id="threeDGizmoDotX" class="three-d-gizmo-dot three-d-gizmo-dot-x" title="Öge Eğimi: Öne / Arkaya (Çift tık: Sıfırla)"><span class="three-d-gizmo-dot-lbl">Eğim</span></div>
            <div id="threeDGizmoDotY" class="three-d-gizmo-dot three-d-gizmo-dot-y" title="Öge Yatay Dönüşü: 360° (Çift tık: Sıfırla)"><span class="three-d-gizmo-dot-lbl">Yatay</span></div>
            <div id="threeDGizmoDotZ" class="three-d-gizmo-dot three-d-gizmo-dot-z" title="Öge Yatırma: Sağa / Sola (Çift tık: Sıfırla)"><span class="three-d-gizmo-dot-lbl">Yatır</span></div>
            <!-- Tuval Üstü 360° Güneş Işık Tutamacı -->
            <div id="threeDGizmoSun" class="three-d-gizmo-sun" title="Güneş Işık Yönü: 360°"><i class="fas fa-sun"></i></div>
            <div id="threeDGizmoHud" class="three-d-gizmo-hud"></div>
        `;

        container.appendChild(overlay);
        gizmoOverlayEl = overlay;
        attachGizmoEvents(overlay);
        if (!state.selected || elements.length === 0) {
            gizmoOverlayEl.style.display = 'none';
        }
        overlay.addEventListener('dblclick', (e) => {
            if (e.button !== 0) return;
            if (e.target.closest && e.target.closest('.three-d-gizmo-tip, .three-d-gizmo-dot, .three-d-gizmo-arc, .three-d-gizmo-hit-line, .three-d-gizmo-sun')) {
                e.stopPropagation();
                e.preventDefault();
                return;
            }
            showStudioPanel();
            e.stopPropagation();
            e.preventDefault();
        });
        overlay.addEventListener('contextmenu', (e) => {
            if (!state.active) return;
            if (e.target.closest && e.target.closest('.callout-wrap, .callout-item, .co-neon-block, .canvas-icon, .draggable, .added-icon, .cvi-item, .editable-draw, .canvas-el, .cvi-badge-box, [data-layer-uid]')) {
                return;
            }

            // 🎯 Çoklu 3D seçim varsa doğrudan çoklu 3D menüsünü aç
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
                const multi = window.ThreeDGrouping.getSelected3DElements();
                if (multi.length > 1) {
                    const hitEl = check3DHit(e.clientX, e.clientY);
                    if (!hitEl || multi.some(m => m.id === hitEl.id)) {
                        e.preventDefault();
                        e.stopPropagation();
                        window.ThreeDGrouping.openMulti3DContextMenu(e.clientX, e.clientY);
                        return;
                    } else {
                        window.ThreeDGrouping.clearSelection();
                    }
                }
            }

            const hitEl = check3DHit(e.clientX, e.clientY);
            const isGizmo = e.target.closest && e.target.closest('.three-d-gizmo-tip, .three-d-gizmo-dot, .three-d-gizmo-sun, .three-d-gizmo-hit-line, .three-d-gizmo-arc, .three-d-pin-node');
            if (hitEl || isGizmo) {
                e.preventDefault();
                e.stopPropagation();
                const targetEl = hitEl || getActiveElement();
                if (targetEl) {
                    if (targetEl !== getActiveElement()) {
                        setActiveElement(targetEl);
                        setSelected(true);
                    }
                    open3DElementContextMenu(targetEl, e.clientX, e.clientY);
                }
            }
        });
        overlay.addEventListener('wheel', (e) => {
            if (!state.active || !state.selected) return;
            if (window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive()) return;
            if (e.target && e.target.closest && e.target.closest('#threeDGizmoSun')) return;
            if (e.ctrlKey || window.spaceBarPressed) return;
            if (typeof window.handleSelectedElementsWheel === 'function') {
                window.handleSelectedElementsWheel(e);
            }
        }, { passive: false });
        updateGizmoPositions();
    }

    function toggleGizmoMode(forceState) {
        state.gizmoActive = (forceState !== undefined) ? !!forceState : !state.gizmoActive;
        if (state.gizmoActive) {
            if (window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive()) {
                if (typeof window.ForegroundMask.finishSelection === 'function') {
                    window.ForegroundMask.finishSelection();
                }
            }
            if (state.cornerPinActive) {
                state.cornerPinActive = false;
                if (cornerPinOverlayEl) cornerPinOverlayEl.style.display = 'none';
                syncCornerPinButtonUI();
            }
            if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.hide === 'function') {
                window.ThreeDBoxHandles.hide();
            }
            initGizmoOverlay();
            if (gizmoOverlayEl) {
                gizmoOverlayEl.style.display = !state.selected ? 'none' : 'block';
            }
            updateGizmoPositions();
        } else {
            if (gizmoOverlayEl) gizmoOverlayEl.style.display = 'none';
            if (state.selected && !state.cornerPinActive && window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.sync === 'function') {
                window.ThreeDBoxHandles.sync();
            } else if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.hide === 'function') {
                window.ThreeDBoxHandles.hide();
            }
        }

        const btn = document.getElementById('threeDGizmoToggleBtn');
        if (btn) {
            btn.classList.toggle('active', state.gizmoActive);
            btn.innerHTML = '<i class="fas fa-arrows-spin"></i> 3D Eksen Gizmo';
        }

        // Alt Dock butonlarını senkronize et
        const btnFree = document.getElementById('dock3DBtnFree');
        const btnGizmo = document.getElementById('dock3DBtnGizmo');
        const btnDockGizmoToggle = document.getElementById('dock3DGizmoToggleBtn');
        if (btnFree) btnFree.classList.toggle('active', !state.gizmoActive);
        if (btnGizmo) btnGizmo.classList.toggle('active', !!state.gizmoActive);
        if (btnDockGizmoToggle) {
            btnDockGizmoToggle.classList.toggle('active', !!state.gizmoActive);
            btnDockGizmoToggle.classList.toggle('btn-accent', !!state.gizmoActive);
            btnDockGizmoToggle.title = state.gizmoActive ? '3D Gizmo Kapat' : '3D Gizmo Aç';
        }
        const revertDockBtn = document.getElementById('dock3DRevert2DBtn');
        if (revertDockBtn) {
            const active3DEl = getActiveElement();
            revertDockBtn.style.display = (state.active && state.selected && active3DEl && active3DEl.source2DSnapshot) ? 'inline-flex' : 'none';
        }

        notifyExternalUpdates();
    }

    function updateGizmoPositions() {
        if (!state.selected || !state.active) {
            if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.hide === 'function') {
                window.ThreeDBoxHandles.hide();
            }
            return;
        }
        if (!state.gizmoActive && !state.cornerPinActive) {
            if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.sync === 'function') {
                window.ThreeDBoxHandles.sync();
            }
        } else if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.hide === 'function') {
            window.ThreeDBoxHandles.hide();
        }
        if (!gizmoOverlayEl || !state.gizmoActive || !contentGroup || !camera) return;

        const container = document.getElementById('canvas-container');
        if (!container) return;

        const cw = parseFloat(container.style.width) || container.offsetWidth || 1920;
        const ch = parseFloat(container.style.height) || container.offsetHeight || 1080;

        const svgEl = gizmoOverlayEl.querySelector('#threeDGizmoSvg');
        if (svgEl) {
            const vbStr = `0 0 ${cw} ${ch}`;
            if (svgEl.getAttribute('viewBox') !== vbStr) {
                svgEl.setAttribute('viewBox', vbStr);
            }
            svgEl.setAttribute('width', String(cw));
            svgEl.setAttribute('height', String(ch));
        }

        // 🔍 Çözünürlük ve Zoom Adaptasyonu:
        // canvas-container'ın scaleFactor ölçeklemesi nedeniyle yüksek çözünürlüklü fotoğraflarda
        // tutamaçların ekranda minicik kalmasını engeller, ekran boyutunu korur.
        let sf = getEffectiveCanvasScale();
        if (!sf) {
            const previewArea = document.getElementById('preview-area');
            const availW = previewArea ? (previewArea.offsetWidth - 40) : 1200;
            sf = cw > 0 ? (availW / cw) : 0.62;
        }
        const referenceSf = 0.62; // 1920x1080 tuvalde (~1200px preview alanı) tipik scaleFactor
        const zoomComp = Math.max(1.0, referenceSf / sf);
        const effectiveGizmoScale = (state.gizmoScale || 1.0) * zoomComp;
        const currentOpacity = (state.gizmoOpacity !== undefined) ? state.gizmoOpacity : 1.0;

        gizmoOverlayEl.style.setProperty('--gizmo-scale', effectiveGizmoScale.toFixed(3));
        gizmoOverlayEl.style.setProperty('--gizmo-opacity', currentOpacity);
        gizmoOverlayEl.classList.toggle('show-labels', !!state.gizmoShowLabels);

        if (cornerPinOverlayEl) {
            cornerPinOverlayEl.style.setProperty('--gizmo-scale', effectiveGizmoScale.toFixed(3));
        }

        const el = getActiveElement();
        if (!el || !el.contentGroup || !el.planeGroup) return;

        el.planeGroup.updateMatrixWorld(true);
        el.contentGroup.updateMatrixWorld(true);

        // Taban hizalı ögelerde (isBaseAligned) mesh merkezi alt kenarda değil bounding-box merkezindedir
        let localAnchorVec = new THREE.Vector3(0, 0, 0);
        if (isSelfPivotedElement(el)) {
            const mCenter = (el.badgeMesh || el.iconMesh || el.textMesh);
            if (mCenter && mCenter.geometry) {
                if (!mCenter.geometry.boundingBox) mCenter.geometry.computeBoundingBox();
                const bbC = mCenter.geometry.boundingBox;
                if (bbC && !bbC.isEmpty()) {
                    localAnchorVec.set(
                        (bbC.max.x + bbC.min.x) / 2,
                        (bbC.max.y + bbC.min.y) / 2,
                        (bbC.max.z + bbC.min.z) / 2
                    );
                }
            }
        }

        // 🌟 Yalnızca gerçek birleşik gruplarda (groupId) ortak grup merkezi kullan;
        // gruplanmamış geçici çoklu seçimlerde gizmo her zaman aktif ögenin (el) üzerinde kalır (boşlukta yüzmez).
        let groupCenter = null;
        let groupMembers = [];
        const isGroupAll = (state.groupEditMode === 'all');
        if (isGroupAll && el.groupId) {
            groupMembers = elements.filter(m => m && m.groupId === el.groupId && !m.attachedTo);
        }
        if (groupMembers.length > 1) {
            let sumX = 0, sumY = 0, sumZ = 0;
            groupMembers.forEach(m => {
                sumX += (m.posX || 0);
                sumY += (m.posY || 0);
                sumZ += (m.posZ || 0);
            });
            groupCenter = new THREE.Vector3(
                sumX / groupMembers.length,
                sumY / groupMembers.length,
                sumZ / groupMembers.length
            );
        }

        function getElementGizmoQuaternion(targetEl) {
            if (!targetEl || typeof THREE === 'undefined') return new THREE.Quaternion();
            let qLocal;
            if (Array.isArray(targetEl.contentQuat) && targetEl.contentQuat.length === 4) {
                qLocal = new THREE.Quaternion(
                    targetEl.contentQuat[0],
                    targetEl.contentQuat[1],
                    targetEl.contentQuat[2],
                    targetEl.contentQuat[3]
                ).normalize();
            } else {
                const eLocal = new THREE.Euler(
                    THREE.MathUtils.degToRad(targetEl.itemPitch || 0),
                    THREE.MathUtils.degToRad(targetEl.planeLocalRot || 0),
                    THREE.MathUtils.degToRad(-(targetEl.itemRoll || 0)),
                    'ZYX'
                );
                qLocal = new THREE.Quaternion().setFromEuler(eLocal).normalize();
            }
            if (!isSelfPivotedElement(targetEl) && targetEl.planeGroup) {
                return targetEl.planeGroup.quaternion.clone().multiply(qLocal).normalize();
            }
            return qLocal;
        }

        const qObj = getElementGizmoQuaternion(el);

        // 3D Dünya koordinatlarını (posX, posY, posZ taşımaları için) tuval ekranına yansıtan fonksiyon
        function projectWorldOffset(offset) {
            let pWorld;
            if (groupCenter) {
                pWorld = new THREE.Vector3(groupCenter.x, groupCenter.y, groupCenter.z + (el.contentGroup ? el.contentGroup.position.z : 0));
            } else {
                pWorld = localAnchorVec.clone();
                if (el.contentGroup) {
                    el.contentGroup.updateWorldMatrix(true, false);
                    pWorld.applyMatrix4(el.contentGroup.matrixWorld);
                } else if (el.planeGroup) {
                    el.planeGroup.updateWorldMatrix(true, false);
                    el.planeGroup.getWorldPosition(pWorld);
                }
            }
            if (offset) {
                pWorld.x += (offset.x || 0);
                pWorld.y += (offset.y || 0);
                pWorld.z += (offset.z || 0);
            }
            const pCam = pWorld.clone().applyMatrix4(camera.matrixWorldInverse);
            if (pCam.z > -10) {
                pCam.z = -10;
            }
            pCam.applyMatrix4(camera.projectionMatrix);
            return {
                x: (pCam.x + 1) * cw / 2,
                y: (-pCam.y + 1) * ch / 2,
                z: pCam.z
            };
        }

        // 3D Düzlem yerel koordinatlarını (ögeye kilitli yerel döndürme halkaları için) tuval ekranına yansıtan fonksiyon
        function projectLocalVecOffset(localVec, useIsoFlag, isoVec, scalePxPerUnit) {
            const vWorld = localVec.clone().applyQuaternion(qObj);
            if (useIsoFlag) {
                const pXY = projectWorldOffset(new THREE.Vector3(vWorld.x, vWorld.y, 0));
                return {
                    x: pXY.x + isoVec.x * vWorld.z * 0.85 * scalePxPerUnit,
                    y: pXY.y + isoVec.y * vWorld.z * 0.85 * scalePxPerUnit
                };
            }
            return projectWorldOffset(vWorld);
        }

        // Merkez (Origin)
        const pOrigin = projectWorldOffset(new THREE.Vector3(0, 0, 0));
        const cx = pOrigin.x;
        const cy = pOrigin.y;
        if (!Number.isFinite(cx) || !Number.isFinite(cy)) return;

        // 🎯 Eksenlerin 1 dünya birimi başına tuvalde ürettiği gerçek 2D piksel vektörleri
        const pUnitX = projectWorldOffset(new THREE.Vector3(1, 0, 0));
        const pUnitY = projectWorldOffset(new THREE.Vector3(0, 1, 0));
        const pUnitZReal = projectWorldOffset(new THREE.Vector3(0, 0, 1));

        const dVx = { x: pUnitX.x - cx, y: pUnitX.y - cy };
        const dVy = { x: pUnitY.x - cx, y: pUnitY.y - cy };
        const dVzReal = { x: pUnitZReal.x - cx, y: pUnitZReal.y - cy };

        const lenX = Math.hypot(dVx.x, dVx.y);
        const lenY = Math.hypot(dVy.x, dVy.y);
        const lenZReal = Math.hypot(dVzReal.x, dVzReal.y);

        // 1 yerel 3D birimi (state.posX/Y/Z) başına düşen tuval pikseli
        axisPixelsPerUnit.x = lenX > 0.0001 ? lenX : 1.0;
        axisPixelsPerUnit.y = lenY > 0.0001 ? lenY : 1.0;

        // Ekrana yansıyan yön birim vektörleri
        axisScreenDirs.x = { x: dVx.x / axisPixelsPerUnit.x, y: dVx.y / axisPixelsPerUnit.x };
        axisScreenDirs.y = { x: dVy.x / axisPixelsPerUnit.y, y: dVy.y / axisPixelsPerUnit.y };

        const avgPixelsPerUnit = (axisPixelsPerUnit.x + axisPixelsPerUnit.y) / 2;
        const userDistMultiplier = (state.gizmoDistance || 75) / 75;

        // 🧠 Akıllı ve Nesneyle Birebir Orantılı Yerel Boyutlandırma:
        const curScale = (contentGroup && contentGroup.scale && contentGroup.scale.x > 0.001) ? contentGroup.scale.x : 1.0;
        let localRadius = 60;
        if (state.gizmoAutoFit && contentGroup) {
            try {
                const m = (el && (el.badgeMesh || el.iconMesh || el.textMesh)) || (contentGroup.children && contentGroup.children.find(c => c.isMesh));
                if (m && m.geometry) {
                    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
                    const bb = m.geometry.boundingBox;
                    const hX = Math.abs(bb.max.x - bb.min.x) / 2;
                    const hY = Math.abs(bb.max.y - bb.min.y) / 2;
                    const hZ = Math.abs(bb.max.z - bb.min.z) / 2;
                    const maxDim = Math.max(hX, hY, hZ);
                    localRadius = Math.max(30, Math.min(maxDim, Math.max(hY, hZ) * 2.4 + 35));
                } else {
                    const bbox = new THREE.Box3().setFromObject(contentGroup);
                    if (!bbox.isEmpty()) {
                        const sz = new THREE.Vector3();
                        bbox.getSize(sz);
                        const hX = sz.x / (curScale * 2);
                        const hY = sz.y / (curScale * 2);
                        const hZ = sz.z / (curScale * 2);
                        localRadius = Math.max(30, Math.min(Math.max(hX, hY, hZ), Math.max(hY, hZ) * 2.4 + 35));
                    }
                }
            } catch (ex) {
                localRadius = 60;
            }
        }

        let arcR = localRadius * 1.14 * userDistMultiplier;
        let baseLen = localRadius * 1.38 * userDistMultiplier;

        const minScreenArmPx = 82 * effectiveGizmoScale;
        const maxScreenArmPx = 155 * effectiveGizmoScale * userDistMultiplier;
        const currentScreenArmPx = baseLen * curScale * avgPixelsPerUnit;
        if (currentScreenArmPx < minScreenArmPx) {
            const boost = minScreenArmPx / Math.max(0.001, currentScreenArmPx);
            baseLen *= boost;
            arcR = baseLen * 0.82;
        } else if (currentScreenArmPx > maxScreenArmPx) {
            const shrink = maxScreenArmPx / Math.max(0.001, currentScreenArmPx);
            baseLen *= shrink;
            arcR = baseLen * 0.82;
        }

        // Eksen yönü tespiti (Dünya X, Y ve perspektif/izometrik Z)
        const pDirX = projectWorldOffset(new THREE.Vector3(baseLen, 0, 0));
        const pDirY = projectWorldOffset(new THREE.Vector3(0, baseLen, 0));

        const dVxArm = { x: pDirX.x - cx, y: pDirX.y - cy };
        const dVyArm = { x: pDirY.x - cx, y: pDirY.y - cy };
        const lenXArm = Math.hypot(dVxArm.x, dVxArm.y);
        const lenYArm = Math.hypot(dVyArm.x, dVyArm.y);
        const uXArm = lenXArm > 0.001 ? { x: dVxArm.x / lenXArm, y: dVxArm.y / lenXArm } : { x: 1, y: 0 };
        const uYArm = lenYArm > 0.001 ? { x: dVyArm.x / lenYArm, y: dVyArm.y / lenYArm } : { x: 0, y: -1 };

        // X ve Y eksenlerinin tam karşı açıortayı (aksonometrik Z yönü — halkaların çakışmasını engeller)
        const isoSumX = -(uXArm.x + uYArm.x);
        const isoSumY = -(uXArm.y + uYArm.y);
        const isoLen = Math.hypot(isoSumX, isoSumY);
        const isoDir = isoLen > 0.001
            ? { x: isoSumX / isoLen, y: isoSumY / isoLen }
            : { x: -0.7071, y: 0.7071 };

        // Z derinlik oku: Tuvalin kenarlarında/üstünde Z perspektifi X veya Y ekseninin üstüne biner veya
        // iki eksen arasına girip yayları ezerse temiz izometrik projeksiyona geç.
        const pLineZReal = projectWorldOffset(new THREE.Vector3(0, 0, baseLen));
        const dVzRealArm = { x: pLineZReal.x - cx, y: pLineZReal.y - cy };
        const lenZArm = Math.hypot(dVzRealArm.x, dVzRealArm.y);
        const uZReal = lenZArm > 0.001 ? { x: dVzRealArm.x / lenZArm, y: dVzRealArm.y / lenZArm } : { x: 0, y: 0 };
        const dotZX = uZReal.x * uXArm.x + uZReal.y * uXArm.y;
        const dotZY = uZReal.x * uYArm.x + uZReal.y * uYArm.y;
        const tooCloseToXYAxis = (Math.abs(dotZX) > 0.86 || Math.abs(dotZY) > 0.86);
        const insideXYWedge = (dotZX > 0.08 && dotZY > 0.08);
        const useIsoZ = (lenZArm < 38 || tooCloseToXYAxis || insideXYWedge);

        axisPixelsPerUnit.z = Math.max(0.1, avgPixelsPerUnit); // 🎯 1:1 tutarlı ve pürüzsüz sürükleme hassasiyeti
        axisScreenDirs.z = useIsoZ ? isoDir : uZReal;
        const uZArm = axisScreenDirs.z;

        const ringR = arcR * 0.76;
        function build3DRing(axisKey, vStartDir, vEndDir, vAxisDir, activeDeg, steps = 72) {
            const pts = [];
            for (let i = 0; i <= steps; i++) {
                const angle = (i / steps) * (Math.PI * 2);
                const vLoc = new THREE.Vector3(
                    (vStartDir.x * Math.cos(angle) + vEndDir.x * Math.sin(angle)) * ringR,
                    (vStartDir.y * Math.cos(angle) + vEndDir.y * Math.sin(angle)) * ringR,
                    (vStartDir.z * Math.cos(angle) + vEndDir.z * Math.sin(angle)) * ringR
                );
                const pt = projectLocalVecOffset(vLoc, useIsoZ, isoDir, avgPixelsPerUnit);
                if (Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
                    pts.push(pt);
                }
            }
            const d = pts.length > 1
                ? ('M ' + pts.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ') + ' Z')
                : '';
            const pU = projectLocalVecOffset(vStartDir.clone().multiplyScalar(ringR), useIsoZ, isoDir, avgPixelsPerUnit);
            const pV = projectLocalVecOffset(vEndDir.clone().multiplyScalar(ringR), useIsoZ, isoDir, avgPixelsPerUnit);
            const pAx = projectLocalVecOffset(vAxisDir.clone().multiplyScalar(ringR), useIsoZ, isoDir, avgPixelsPerUnit);
            const uScr = { x: pU.x - cx, y: pU.y - cy };
            const vScr = { x: pV.x - cx, y: pV.y - cy };
            const axisScr = { x: pAx.x - cx, y: pAx.y - cy };
            const arcScreenR = Math.max(24, (Math.hypot(uScr.x, uScr.y) + Math.hypot(vScr.x, vScr.y)) * 0.5);
            const beadThetaRad = THREE.MathUtils.degToRad(45 + (Number(activeDeg) || 0));
            const vDotLoc = new THREE.Vector3(
                (vStartDir.x * Math.cos(beadThetaRad) + vEndDir.x * Math.sin(beadThetaRad)) * ringR,
                (vStartDir.y * Math.cos(beadThetaRad) + vEndDir.y * Math.sin(beadThetaRad)) * ringR,
                (vStartDir.z * Math.cos(beadThetaRad) + vEndDir.z * Math.sin(beadThetaRad)) * ringR
            );
            const dotPt = projectLocalVecOffset(vDotLoc, useIsoZ, isoDir, avgPixelsPerUnit);
            gizmoRingData[axisKey] = {
                cx,
                cy,
                uScr,
                vScr,
                axisScr,
                arcScreenR,
                beadThetaRad
            };
            return { d, dotPt, pts };
        }

        const activePitchDeg = (el._gizmoAngles && el._gizmoAngles.x !== undefined)
            ? el._gizmoAngles.x
            : (isSelfPivotedElement(el) ? (el.itemPitch || 0) : (el.itemPitch || el.planePitch || 0));
        const activeYawDeg = (el._gizmoAngles && el._gizmoAngles.y !== undefined)
            ? el._gizmoAngles.y
            : (isSelfPivotedElement(el) ? (el.planeLocalRot || 0) : (el.planeLocalRot || el.planeYaw || 0));
        const activeRollDeg = (el._gizmoAngles && el._gizmoAngles.z !== undefined)
            ? el._gizmoAngles.z
            : (isSelfPivotedElement(el) ? (el.itemRoll || 0) : (el.itemRoll || el.planeRoll || 0));

        // 1. Kırmızı Halka YZ (Yerel Eğim X: Yerel Y'den Yerel Z'ye tam 360° halka)
        const arcYZ = build3DRing('x', new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), activePitchDeg, 72);
        // 2. Yeşil Halka XZ (Yerel Yatay Y: Yerel Z'den Yerel X'e tam 360° halka)
        const arcXZ = build3DRing('y', new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), activeYawDeg, 72);
        // 3. Mavi Halka XY (Yerel Yatır Z: Yerel Y'den Yerel X'e tam 360° halka)
        const arcXY = build3DRing('z', new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), activeRollDeg, 72);

        gizmoArcPaths.x = arcYZ.pts || [];
        gizmoArcPaths.y = arcXZ.pts || [];
        gizmoArcPaths.z = arcXY.pts || [];

        // X, Y, Z taşıma kollarını halkaların en dış noktasının belirgin biçimde dışında tut (çakışmayı önle)
        let maxRingScreenPx = 72 * effectiveGizmoScale;
        [arcYZ.pts, arcXZ.pts, arcXY.pts].forEach(pts => {
            if (!pts) return;
            for (let i = 0; i < pts.length; i++) {
                const dist = Math.hypot(pts[i].x - cx, pts[i].y - cy);
                if (dist > maxRingScreenPx) maxRingScreenPx = dist;
            }
        });
        const tipArmScreenPx = Math.max(
            maxRingScreenPx + 44 * effectiveGizmoScale,
            132 * effectiveGizmoScale * userDistMultiplier
        );
        const pLineX = { x: cx + uXArm.x * tipArmScreenPx, y: cy + uXArm.y * tipArmScreenPx };
        const pLineY = { x: cx + uYArm.x * tipArmScreenPx, y: cy + uYArm.y * tipArmScreenPx };
        const pLineZ = { x: cx + uZArm.x * tipArmScreenPx, y: cy + uZArm.y * tipArmScreenPx };
        const pTipX = pLineX;
        const pTipY = pLineY;
        const pTipZ = pLineZ;

        // SVG Güncelle
        const lineX = gizmoOverlayEl.querySelector('#threeDGizmoLineX');
        const lineY = gizmoOverlayEl.querySelector('#threeDGizmoLineY');
        const lineZ = gizmoOverlayEl.querySelector('#threeDGizmoLineZ');
        const arcXEl = gizmoOverlayEl.querySelector('#threeDGizmoArcX');
        const arcYEl = gizmoOverlayEl.querySelector('#threeDGizmoArcY');
        const arcZEl = gizmoOverlayEl.querySelector('#threeDGizmoArcZ');
        const originDot = gizmoOverlayEl.querySelector('#threeDGizmoOriginDot');

        if (lineX) { lineX.setAttribute('x1', cx); lineX.setAttribute('y1', cy); lineX.setAttribute('x2', pLineX.x); lineX.setAttribute('y2', pLineX.y); }
        if (lineY) { lineY.setAttribute('x1', cx); lineY.setAttribute('y1', cy); lineY.setAttribute('x2', pLineY.x); lineY.setAttribute('y2', pLineY.y); }
        if (lineZ) { lineZ.setAttribute('x1', cx); lineZ.setAttribute('y1', cy); lineZ.setAttribute('x2', pLineZ.x); lineZ.setAttribute('y2', pLineZ.y); }

        const hitX = gizmoOverlayEl.querySelector('#threeDGizmoHitX');
        const hitY = gizmoOverlayEl.querySelector('#threeDGizmoHitY');
        const hitZ = gizmoOverlayEl.querySelector('#threeDGizmoHitZ');
        if (hitX) { hitX.setAttribute('x1', cx); hitX.setAttribute('y1', cy); hitX.setAttribute('x2', pLineX.x); hitX.setAttribute('y2', pLineX.y); }
        if (hitY) { hitY.setAttribute('x1', cx); hitY.setAttribute('y1', cy); hitY.setAttribute('x2', pLineY.x); hitY.setAttribute('y2', pLineY.y); }
        if (hitZ) { hitZ.setAttribute('x1', cx); hitZ.setAttribute('y1', cy); hitZ.setAttribute('x2', pLineZ.x); hitZ.setAttribute('y2', pLineZ.y); }

        if (arcXEl) arcXEl.setAttribute('d', arcYZ.d);
        if (arcYEl) arcYEl.setAttribute('d', arcXZ.d);
        if (arcZEl) arcZEl.setAttribute('d', arcXY.d);

        if (originDot) {
            originDot.setAttribute('cx', cx);
            originDot.setAttribute('cy', cy);
            originDot.setAttribute('r', (3.5 * effectiveGizmoScale).toFixed(1));
        }

        const centerMove = gizmoOverlayEl.querySelector('#threeDGizmoCenterMove');
        if (centerMove) {
            centerMove.setAttribute('cx', cx);
            centerMove.setAttribute('cy', cy);
            centerMove.setAttribute('r', (16 * effectiveGizmoScale).toFixed(1));
        }

        // HTML Tutamaçları ve Noktaları Konumlandır
        const tipXEl = gizmoOverlayEl.querySelector('#threeDGizmoTipX');
        const tipYEl = gizmoOverlayEl.querySelector('#threeDGizmoTipY');
        const tipZEl = gizmoOverlayEl.querySelector('#threeDGizmoTipZ');

        const dotXEl = gizmoOverlayEl.querySelector('#threeDGizmoDotX');
        const dotYEl = gizmoOverlayEl.querySelector('#threeDGizmoDotY');
        const dotZEl = gizmoOverlayEl.querySelector('#threeDGizmoDotZ');

        if (tipXEl) { tipXEl.style.left = pTipX.x + 'px'; tipXEl.style.top = pTipX.y + 'px'; }
        if (tipYEl) { tipYEl.style.left = pTipY.x + 'px'; tipYEl.style.top = pTipY.y + 'px'; }
        if (tipZEl) { tipZEl.style.left = pTipZ.x + 'px'; tipZEl.style.top = pTipZ.y + 'px'; }

        const pDotX = arcYZ.dotPt;
        const pDotY = arcXZ.dotPt;
        const pDotZ = arcXY.dotPt;

        if (dotXEl && pDotX) { dotXEl.style.left = pDotX.x + 'px'; dotXEl.style.top = pDotX.y + 'px'; }
        if (dotYEl && pDotY) { dotYEl.style.left = pDotY.x + 'px'; dotYEl.style.top = pDotY.y + 'px'; }
        if (dotZEl && pDotZ) { dotZEl.style.left = pDotZ.x + 'px'; dotZEl.style.top = pDotZ.y + 'px'; }

        lastOriginScreen = { x: cx, y: cy };

        // 4. Tuval Üstü 3D Güneş Işık Tutamacı (Yalnızca kullanıcı açtığında görünür; varsayılan kapalı)
        const showSun = !!state.sunGizmoVisible;
        const sunLineEl = gizmoOverlayEl.querySelector('#threeDGizmoSunLine');
        const sunEl = gizmoOverlayEl.querySelector('#threeDGizmoSun');
        if (showSun) {
            const sunWorldVec = new THREE.Vector3(state.sunPosX, state.sunPosY, state.sunPosZ);
            sunWorldVec.project(camera);
            const rawSunX = (sunWorldVec.x + 1) * cw / 2;
            const rawSunY = (-sunWorldVec.y + 1) * ch / 2;
            const sunMargin = 28;
            const sunScreenX = Math.max(sunMargin, Math.min(cw - sunMargin, rawSunX));
            const sunScreenY = Math.max(sunMargin, Math.min(ch - sunMargin, rawSunY));

            if (sunLineEl) {
                sunLineEl.style.display = '';
                sunLineEl.setAttribute('x1', cx);
                sunLineEl.setAttribute('y1', cy);
                sunLineEl.setAttribute('x2', sunScreenX);
                sunLineEl.setAttribute('y2', sunScreenY);
            }
            if (sunEl) {
                sunEl.style.display = 'flex';
                sunEl.style.left = sunScreenX + 'px';
                sunEl.style.top = sunScreenY + 'px';
            }
        } else {
            if (sunLineEl) sunLineEl.style.display = 'none';
            if (sunEl) sunEl.style.display = 'none';
        }
        if (sunGroup) sunGroup.visible = showSun && !!state.selected && el.visible !== false;
    }

    /**
     * 🌟 Karma Çoklu Seçim: 3D öge sürüklenirken seçili 2D ögelerin (Çizim, Saber Neon, Görsel vb.)
     * başlangıç koordinatlarını ve Saber dokusunu önbelleğe al.
     */
    function initHybrid2DDragStart() {
        if (!Array.isArray(window.selectedElements) || window.selectedElements.length === 0) return;
        window.selectedElements.forEach(sEl => {
            if (!sEl) return;
            const cs = window.getComputedStyle(sEl);
            const parsedL = parseFloat(sEl.style.left);
            const parsedT = parseFloat(sEl.style.top);
            const curL = (sEl.style.left && !String(sEl.style.left).includes('%') && !isNaN(parsedL))
                ? parsedL
                : (parseFloat(cs.left) || sEl.offsetLeft || 0);
            const curT = (sEl.style.top && !String(sEl.style.top).includes('%') && !isNaN(parsedT))
                ? parsedT
                : (parseFloat(cs.top) || sEl.offsetTop || 0);
            if (sEl.style.right && sEl.style.right !== 'auto') {
                sEl.style.left = curL + 'px';
                sEl.style.right = 'auto';
            }
            if (sEl.style.bottom && sEl.style.bottom !== 'auto') {
                sEl.style.top = curT + 'px';
                sEl.style.bottom = 'auto';
            }
            sEl.dataset.dragStartX = curL;
            sEl.dataset.dragStartY = curT;
            sEl._hybridTotalDx = 0;
            sEl._hybridTotalDy = 0;

            if (sEl.classList.contains('editable-draw')) {
                const pObj = (typeof window.findDrawPathForElement === 'function')
                    ? window.findDrawPathForElement(sEl)
                    : ((typeof drawPaths !== 'undefined' && Array.isArray(drawPaths))
                        ? drawPaths.find(p => p.el === sEl || (sEl.dataset && p.id === sEl.dataset.pathId) || (sEl.dataset && sEl.dataset.pathIndex !== undefined && drawPaths[parseInt(sEl.dataset.pathIndex)] === p))
                        : null);
                sEl._dragPObj = pObj;
                if (pObj && pObj.hasSaber) {
                    if (!pObj.saberRef && typeof window.applySaberToPath === 'function') {
                        const pIdx = (typeof drawPaths !== 'undefined') ? drawPaths.indexOf(pObj) : -1;
                        if (pIdx >= 0) pObj.saberRef = window.applySaberToPath(pIdx, pObj.saberOptions || window.saberState);
                    }
                    if (pObj.saberRef) {
                        sEl._dragStartSaberX = (pObj.saberRef.dx !== undefined) ? pObj.saberRef.dx : ((pObj.saberRef.graphics && pObj.saberRef.graphics.x !== undefined) ? pObj.saberRef.graphics.x : 0);
                        sEl._dragStartSaberY = (pObj.saberRef.dy !== undefined) ? pObj.saberRef.dy : ((pObj.saberRef.graphics && pObj.saberRef.graphics.y !== undefined) ? pObj.saberRef.graphics.y : 0);
                        sEl._dragStartSaberScale = (pObj.saberRef.scale !== undefined) ? pObj.saberRef.scale : ((pObj.saberRef.graphics && pObj.saberRef.graphics.scale) ? pObj.saberRef.graphics.scale.x : 1);
                    }
                }
            }
        });
    }

    /**
     * 🌟 Karma Çoklu Seçim: 3D öge sürüklenirken seçili 2D ögeleri ve Saber Neon çizgilerini
     * anlık olarak tam senkronize taşı (Sıfır gecikme - 120 FPS GPU render).
     */
    function moveHybrid2DElements(dx2d, dy2d) {
        if (!Array.isArray(window.selectedElements) || window.selectedElements.length === 0) return;
        let hasSaberMoved = false;

        window.selectedElements.forEach(sEl => {
            if (!sEl || (sEl.dataset && sEl.dataset.locked === 'true')) return;
            const startL = parseFloat(sEl.dataset.dragStartX);
            const startT = parseFloat(sEl.dataset.dragStartY);
            const baseL = !isNaN(startL) ? startL : (parseFloat(window.getComputedStyle(sEl).left) || sEl.offsetLeft || 0);
            const baseT = !isNaN(startT) ? startT : (parseFloat(window.getComputedStyle(sEl).top) || sEl.offsetTop || 0);
            sEl._hybridTotalDx = (sEl._hybridTotalDx || 0) + dx2d;
            sEl._hybridTotalDy = (sEl._hybridTotalDy || 0) + dy2d;
            const newL = baseL + sEl._hybridTotalDx;
            const newT = baseT + sEl._hybridTotalDy;
            sEl.style.left = newL + 'px';
            sEl.style.top = newT + 'px';
            sEl.style.bottom = 'auto';
            sEl.style.right = 'auto';

            if (sEl.classList.contains('editable-draw')) {
                sEl.dataset.baseLeft = newL;
                sEl.dataset.baseTop = newT;
                const pObj = sEl._dragPObj || ((typeof window.findDrawPathForElement === 'function')
                    ? window.findDrawPathForElement(sEl)
                    : ((typeof drawPaths !== 'undefined' && Array.isArray(drawPaths))
                        ? drawPaths.find(p => p.el === sEl || (sEl.dataset && p.id === sEl.dataset.pathId) || (sEl.dataset && sEl.dataset.pathIndex !== undefined && drawPaths[parseInt(sEl.dataset.pathIndex)] === p))
                        : null));

                if (pObj && pObj.hasSaber) {
                    if (!pObj.saberRef && typeof window.applySaberToPath === 'function') {
                        const pIdx = (typeof drawPaths !== 'undefined') ? drawPaths.indexOf(pObj) : -1;
                        if (pIdx >= 0) pObj.saberRef = window.applySaberToPath(pIdx, pObj.saberOptions || window.saberState);
                    }
                    if (pObj.saberRef && window.SaberEngine && typeof window.SaberEngine.setSaberTransform === 'function') {
                        const startX = (sEl.dataset.dragStartX !== undefined && !isNaN(parseFloat(sEl.dataset.dragStartX)))
                            ? parseFloat(sEl.dataset.dragStartX)
                            : (parseFloat(sEl.dataset.baseLeft) || 0);
                        const startY = (sEl.dataset.dragStartY !== undefined && !isNaN(parseFloat(sEl.dataset.dragStartY)))
                            ? parseFloat(sEl.dataset.dragStartY)
                            : (parseFloat(sEl.dataset.baseTop) || 0);

                        const totalDx = newL - startX;
                        const totalDy = newT - startY;

                        const rot = (pObj.rotation !== undefined) ? pObj.rotation : (parseFloat(sEl.dataset.rotation) || 0);
                        const baseW = parseFloat(sEl.dataset.baseWidth) || sEl.offsetWidth || 0;
                        const baseH = parseFloat(sEl.dataset.baseHeight) || sEl.offsetHeight || 0;
                        const origCx = startX + baseW / 2;
                        const origCy = startY + baseH / 2;

                        const startSaberScale = (sEl._dragStartSaberScale !== undefined) ? sEl._dragStartSaberScale : (pObj.saberRef.scale || 1);
                        const startSaberX = (sEl._dragStartSaberX !== undefined) ? sEl._dragStartSaberX : ((pObj.saberRef.dx !== undefined) ? pObj.saberRef.dx : 0);
                        const startSaberY = (sEl._dragStartSaberY !== undefined) ? sEl._dragStartSaberY : ((pObj.saberRef.dy !== undefined) ? pObj.saberRef.dy : 0);

                        window.SaberEngine.setSaberTransform(
                            pObj.saberRef,
                            startSaberScale,
                            startSaberX + totalDx,
                            startSaberY + totalDy,
                            false,
                            rot,
                            origCx,
                            origCy
                        );
                        hasSaberMoved = true;
                    }
                }
            } else if (sEl.classList.contains('tb-image-frame')) {
                if (window.Template3DFrame && typeof window.Template3DFrame.applyTransform === 'function') {
                    window.Template3DFrame.applyTransform(sEl);
                    if (typeof window.Template3DFrame.updateGizmoPosition === 'function') {
                        window.Template3DFrame.updateGizmoPosition(sEl);
                    }
                }
            }
        });

        if (window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
            window.SaberEngine.updateTextSaberPositions();
        }
        if (hasSaberMoved && window.SaberEngine && typeof window.SaberEngine.getApp === 'function') {
            const sApp = window.SaberEngine.getApp();
            if (sApp && sApp.renderer && sApp.stage && (!sApp.ticker || !sApp.ticker.started)) {
                try { sApp.renderer.render(sApp.stage); } catch(e) {}
            }
        }
    }

    /**
     * 🌟 Karma Çoklu Seçim: Sürükleme bittiğinde çizim geometrisi noktalarını (points) kalıcı güncelle
     * ve Saber / Canvas katmanlarını kusursuz şekilde mühürle.
     */
    function finishHybrid2DDrag() {
        if (!Array.isArray(window.selectedElements) || window.selectedElements.length === 0) return;
        let redrawNeeded = false;
        let photoRefUpdated = false;
        const currentRef = typeof window.getCurrentPhotoState === 'function' ? window.getCurrentPhotoState() : null;

        window.selectedElements.forEach(sEl => {
            if (!sEl) return;

            if (sEl.classList.contains('editable-draw')) {
                const pObj = (typeof window.findDrawPathForElement === 'function')
                    ? window.findDrawPathForElement(sEl)
                    : ((typeof drawPaths !== 'undefined' && Array.isArray(drawPaths))
                        ? drawPaths.find(p => p.el === sEl || (sEl.dataset && p.id === sEl.dataset.pathId) || (sEl.dataset && sEl.dataset.pathIndex !== undefined && drawPaths[parseInt(sEl.dataset.pathIndex)] === p))
                        : null);

                const startDragX = (sEl.dataset.dragStartX !== undefined && !isNaN(parseFloat(sEl.dataset.dragStartX)))
                    ? parseFloat(sEl.dataset.dragStartX)
                    : (parseFloat(sEl.dataset.baseLeft) || 0);
                const startDragY = (sEl.dataset.dragStartY !== undefined && !isNaN(parseFloat(sEl.dataset.dragStartY)))
                    ? parseFloat(sEl.dataset.dragStartY)
                    : (parseFloat(sEl.dataset.baseTop) || 0);
                const curL = parseFloat(sEl.style.left) || 0;
                const curT = parseFloat(sEl.style.top) || 0;
                const screenDeltaL = curL - startDragX;
                const screenDeltaT = curT - startDragY;

                if (pObj && (screenDeltaL !== 0 || screenDeltaT !== 0)) {
                    if (pObj.points && Array.isArray(pObj.points)) {
                        pObj.points.forEach(pt => {
                            pt.x += screenDeltaL;
                            pt.y += screenDeltaT;
                            if (pt.cpIn) { pt.cpIn.x += screenDeltaL; pt.cpIn.y += screenDeltaT; }
                            if (pt.cpOut) { pt.cpOut.x += screenDeltaL; pt.cpOut.y += screenDeltaT; }
                        });
                    }
                    if (typeof pObj.x1 !== 'undefined') {
                        pObj.x1 += screenDeltaL;
                        pObj.y1 += screenDeltaT;
                        pObj.x2 += screenDeltaL;
                        pObj.y2 += screenDeltaT;
                    }
                    if (currentRef) {
                        pObj.photoRef = currentRef;
                        photoRefUpdated = true;
                    }
                    sEl.dataset.baseLeft = curL;
                    sEl.dataset.baseTop = curT;
                    sEl.dataset.dragStartX = curL;
                    sEl.dataset.dragStartY = curT;

                    const pIdx = (typeof drawPaths !== 'undefined') ? drawPaths.indexOf(pObj) : -1;
                    if (pObj.hasSaber && typeof window.applySaberToPath === 'function' && pIdx >= 0) {
                        window.applySaberToPath(pIdx, pObj.saberOptions || window.saberState);
                    }
                    redrawNeeded = true;
                }

                if (typeof window.showVertexHandles === 'function' && (document.querySelector('.draw-vertex-handle') || sEl.classList.contains('el-selected') || window.selectedEl === sEl)) {
                    window.showVertexHandles(sEl);
                }

                delete sEl._dragStartSaberX;
                delete sEl._dragStartSaberY;
                delete sEl._dragStartSaberScale;
                delete sEl._dragPObj;
                delete sEl._hybridTotalDx;
                delete sEl._hybridTotalDy;
            }
        });

        if (photoRefUpdated && typeof updateDrawHistory === 'function') {
            updateDrawHistory();
        }
        if (redrawNeeded && typeof redrawAll === 'function') {
            redrawAll();
        }
        if (window.SaberEngine && typeof window.SaberEngine.getApp === 'function') {
            const sApp = window.SaberEngine.getApp();
            if (sApp && sApp.renderer && sApp.stage) {
                try { sApp.renderer.render(sApp.stage); } catch(e) {}
            }
        }
    }

    function attachGizmoEvents(overlay) {
        const clientToLogicalCanvas = (clientX, clientY) => {
            const container = document.getElementById('canvas-container');
            if (!container) return { x: 0, y: 0 };
            const rect = container.getBoundingClientRect();
            const cw = parseFloat(container.style.width) || container.offsetWidth || 1920;
            const ch = parseFloat(container.style.height) || container.offsetHeight || 1080;
            return {
                x: (clientX - rect.left) * (cw / Math.max(1, rect.width)),
                y: (clientY - rect.top) * (ch / Math.max(1, rect.height))
            };
        };

        // 0. Merkez Serbest Taşıma Tutamacı (Gizmo açıkken bile merkezden tutup 2D serbest taşıma sağlar)
        const centerMove = overlay.querySelector('#threeDGizmoCenterMove');
        if (centerMove) {
            let isDragging = false;
            let lastClientX = 0, lastClientY = 0;
            let rawPosX = 0, rawPosY = 0;
            let centerMoveRaf = null;
            let accScreenDx = 0, accScreenDy = 0;
            let lastMoveClientX = 0, lastMoveClientY = 0;

            const flushCenterMove = () => {
                centerMoveRaf = null;
                if (!isDragging) return;
                const screenDx = accScreenDx;
                const screenDy = accScreenDy;
                accScreenDx = 0;
                accScreenDy = 0;
                if (screenDx === 0 && screenDy === 0) return;

                const sf = (typeof window.getGlobalScale === 'function') ? window.getGlobalScale() : ((typeof window.scaleFactor === 'number' && window.scaleFactor > 0) ? window.scaleFactor : 1.0);
                const dx = screenDx / sf;
                const dy = screenDy / sf;
                const projX = dx * axisScreenDirs.x.x + dy * axisScreenDirs.x.y;
                const projY = dx * axisScreenDirs.y.x + dy * axisScreenDirs.y.y;
                const deltaPosX = projX / Math.max(0.001, axisPixelsPerUnit.x);
                const deltaPosY = projY / Math.max(0.001, axisPixelsPerUnit.y);
                rawPosX += deltaPosX;
                rawPosY += deltaPosY;

                // 🧲 Akıllı Manyetik Hizalama (Smart Guides)
                if (window.isSmartGuidesEnabled && window.SmartGuides && typeof window.SmartGuides.snap === 'function') {
                    const { w: cw, h: ch } = window.SmartGuides.getCanvasDimensions();
                    const dims = getElementEstimatedDimensions(getActiveElement());
                    const curW = dims.w;
                    const curH = dims.h;
                    const unSnappedLeft = (cw / 2 + rawPosX) - curW / 2;
                    const unSnappedTop = (ch / 2 - rawPosY) - curH / 2;
                    const snapped = window.SmartGuides.snap({ is3D: true, activeElementId }, unSnappedLeft, unSnappedTop, curW, curH);
                    state.posX = Math.round((snapped.left + curW / 2) - cw / 2);
                    state.posY = Math.round(-((snapped.top + curH / 2) - ch / 2));
                } else {
                    state.posX = Math.round(rawPosX);
                    state.posY = Math.round(rawPosY);
                    if (window.SmartGuides) window.SmartGuides.clear();
                }

                const actEl = getActiveElement();
                if (actEl) {
                    actEl.posX = state.posX;
                    actEl.posY = state.posY;
                }
                updatePlaneTransform(actEl);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateDragDelta === 'function') {
                    window.ThreeDGrouping.propagateDragDelta(getActiveElement(), deltaPosX, deltaPosY);
                } else if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }

                // 🌟 Karma Seçim: Gizmo merkezinden taşınırken seçili 2D ögeleri de birlikte taşı
                if (Array.isArray(window.selectedElements) && window.selectedElements.length > 0) {
                    const dx2d = screenDx / sf;
                    const dy2d = screenDy / sf;
                    moveHybrid2DElements(dx2d, dy2d);
                }

                notifyExternalUpdates(false);
                requestRender();
                showGizmoHud(`📍 Konum: X: ${Math.round(state.posX)}, Y: ${Math.round(state.posY)}`, lastMoveClientX, lastMoveClientY);
            };

            const onCenterMove = (e) => {
                if (!isDragging) return;
                e.stopPropagation();
                accScreenDx += (e.clientX - lastClientX);
                accScreenDy += (e.clientY - lastClientY);
                lastClientX = e.clientX;
                lastClientY = e.clientY;
                lastMoveClientX = e.clientX;
                lastMoveClientY = e.clientY;
                if (!centerMoveRaf) {
                    centerMoveRaf = requestAnimationFrame(flushCenterMove);
                }
            };

            const onCenterUp = (e) => {
                if (centerMoveRaf) {
                    cancelAnimationFrame(centerMoveRaf);
                    centerMoveRaf = null;
                    if (isDragging) flushCenterMove();
                }
                if (!isDragging) return;
                isDragging = false;
                e.stopPropagation();
                window.removeEventListener('pointermove', onCenterMove);
                window.removeEventListener('pointerup', onCenterUp);
                window.removeEventListener('pointercancel', onCenterUp);
                try { centerMove.releasePointerCapture(e.pointerId); } catch(ex){}
                if (window.SmartGuides && typeof window.SmartGuides.clear === 'function') {
                    window.SmartGuides.clear();
                }
                finishHybrid2DDrag();
                hideGizmoHud();
                syncControlsUI();
                notifyExternalUpdates(true);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
                if (typeof window.recordHistory === 'function') {
                    window.recordHistory('3D Öge Taşındı', true);
                }
            };

            const startCenterDrag = (e) => {
                isDragging = true;
                lastClientX = e.clientX;
                lastClientY = e.clientY;
                rawPosX = (state.posX || 0);
                rawPosY = (state.posY || 0);
                initHybrid2DDragStart();
                window.addEventListener('pointermove', onCenterMove);
                window.addEventListener('pointerup', onCenterUp);
                window.addEventListener('pointercancel', onCenterUp);
                try { centerMove.setPointerCapture(e.pointerId); } catch(ex){}
                e.stopPropagation();
                e.preventDefault();
            };
            centerMove.addEventListener('pointerdown', startCenterDrag);
            centerMove.addEventListener('pointermove', onCenterMove);
            centerMove.addEventListener('pointerup', onCenterUp);
            centerMove.addEventListener('pointercancel', onCenterUp);
        }

        const createDoubleTapChecker = () => {
            let lastT = 0, lastX = 0, lastY = 0;
            return (e) => {
                const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
                const isHit = (now - lastT < 360) && (Math.hypot((e.clientX || 0) - lastX, (e.clientY || 0) - lastY) < 12);
                if (isHit) {
                    lastT = 0;
                    return true;
                }
                lastT = now;
                lastX = e.clientX || 0;
                lastY = e.clientY || 0;
                return false;
            };
        };

        // 1. Tip X & Ok Ucu / Çizgisi (X Ekseni Kaydırma - Ok Yönünde İzdüşüm)
        const tipX = overlay.querySelector('#threeDGizmoTipX');
        const lineX = overlay.querySelector('#threeDGizmoLineX');
        const hitX = overlay.querySelector('#threeDGizmoHitX');
        if (tipX) {
            let isDragging = false;
            let startClientX, startClientY, origPosX;
            let dragDirX = { x: 1, y: 0 };
            let dragPpuX = 1.0;
            const isDblTapX = createDoubleTapChecker();
            const resetPosX = (e) => {
                e.stopPropagation();
                e.preventDefault();
                const actEl = getActiveElement();
                const deltaX = 0 - (state.posX || 0);
                state.posX = 0;
                if (actEl) actEl.posX = 0;
                updatePlaneTransform(actEl);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateDragDelta === 'function' && deltaX !== 0) {
                    window.ThreeDGrouping.propagateDragDelta(actEl, deltaX, 0);
                }
                syncControlsUI();
                notifyExternalUpdates(true);
                requestRender();
                if (typeof window.recordHistory === 'function') window.recordHistory('X Konumu Sıfırlandı', true);
            };
            const onMove = (e) => {
                if (!isDragging) return;
                e.stopPropagation();
                const sf = getEffectiveCanvasScale();
                const dx = (e.clientX - startClientX) / sf;
                const dy = (e.clientY - startClientY) / sf;
                const proj = dx * dragDirX.x + dy * dragDirX.y;
                const newPosX = Math.round(origPosX + proj / dragPpuX);
                const deltaX = newPosX - (state.posX || 0);
                if (deltaX === 0) return;
                state.posX = newPosX;
                const actElX = getActiveElement();
                if (actElX) {
                    actElX.posX = state.posX;
                }
                updatePlaneTransform(actElX);
                notifyExternalUpdates(false);
                requestRender();
                showGizmoHud(`📐 X Konumu: ${Math.round(state.posX)}px`, e.clientX, e.clientY);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateDragDelta === 'function' && deltaX !== 0) {
                    window.ThreeDGrouping.propagateDragDelta(getActiveElement(), deltaX, 0);
                } else if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
                moveHybrid2DElements(deltaX * dragPpuX, 0);
            };
            const onUp = (e) => {
                if (!isDragging) return;
                isDragging = false;
                e.stopPropagation();
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('pointercancel', onUp);
                finishHybrid2DDrag();
                hideGizmoHud();
                syncControlsUI();
                notifyExternalUpdates(true);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
                try { tipX.releasePointerCapture(e.pointerId); } catch(ex){}
            };
            const startDragX = (e) => {
                if (isDblTapX(e)) {
                    resetPosX(e);
                    return;
                }
                isDragging = true;
                startClientX = e.clientX;
                startClientY = e.clientY;
                origPosX = (state.posX || 0);
                dragDirX = { ...axisScreenDirs.x };
                dragPpuX = Math.max(0.1, axisPixelsPerUnit.x);
                initHybrid2DDragStart();
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
                window.addEventListener('pointercancel', onUp);
                try { tipX.setPointerCapture(e.pointerId); } catch(ex){}
                e.stopPropagation();
                e.preventDefault();
            };
            tipX.addEventListener('pointerdown', startDragX);
            if (lineX) lineX.addEventListener('pointerdown', startDragX);
            if (hitX) hitX.addEventListener('pointerdown', startDragX);
            tipX.addEventListener('pointermove', onMove);
            tipX.addEventListener('pointerup', onUp);
            tipX.addEventListener('pointercancel', onUp);
            tipX.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                e.preventDefault();
                const actEl = getActiveElement();
                const deltaX = 0 - (state.posX || 0);
                state.posX = 0;
                if (actEl) actEl.posX = 0;
                updatePlaneTransform(actEl);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateDragDelta === 'function' && deltaX !== 0) {
                    window.ThreeDGrouping.propagateDragDelta(actEl, deltaX, 0);
                }
                syncControlsUI();
                notifyExternalUpdates(true);
                requestRender();
                if (typeof window.recordHistory === 'function') window.recordHistory('X Konumu Sıfırlandı', true);
            });
        }

        // 2. Tip Y & Ok Ucu / Çizgisi (Yeşil Ok: Y Ekseni - Düzlem Boyu Aşağı / Yukarı)
        const tipY = overlay.querySelector('#threeDGizmoTipY');
        const lineY = overlay.querySelector('#threeDGizmoLineY');
        const hitY = overlay.querySelector('#threeDGizmoHitY');
        if (tipY) {
            let isDragging = false;
            let startClientX, startClientY, origPosY;
            let dragDirY = { x: 0, y: -1 };
            let dragPpuY = 1.0;
            const isDblTapY = createDoubleTapChecker();
            const resetPosY = (e) => {
                e.stopPropagation();
                e.preventDefault();
                const actEl = getActiveElement();
                const deltaY = 0 - (state.posY || 0);
                state.posY = 0;
                if (actEl) actEl.posY = 0;
                updatePlaneTransform(actEl);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateDragDelta === 'function' && deltaY !== 0) {
                    window.ThreeDGrouping.propagateDragDelta(actEl, 0, deltaY);
                }
                syncControlsUI();
                notifyExternalUpdates(true);
                requestRender();
                if (typeof window.recordHistory === 'function') window.recordHistory('Y Konumu Sıfırlandı', true);
            };
            const onMove = (e) => {
                if (!isDragging) return;
                e.stopPropagation();
                const sf = getEffectiveCanvasScale();
                const dx = (e.clientX - startClientX) / sf;
                const dy = (e.clientY - startClientY) / sf;
                const proj = dx * dragDirY.x + dy * dragDirY.y;
                const newPosY = Math.round(origPosY + proj / dragPpuY);
                const deltaY = newPosY - (state.posY || 0);
                if (deltaY === 0) return;
                state.posY = newPosY;
                const actElY = getActiveElement();
                if (actElY) {
                    actElY.posY = state.posY;
                }
                updatePlaneTransform(actElY);
                notifyExternalUpdates(false);
                requestRender();
                showGizmoHud(`📐 Y Konumu: ${Math.round(state.posY)}px`, e.clientX, e.clientY);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateDragDelta === 'function' && deltaY !== 0) {
                    window.ThreeDGrouping.propagateDragDelta(getActiveElement(), 0, deltaY);
                } else if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
                moveHybrid2DElements(0, -deltaY * dragPpuY);
            };
            const onUp = (e) => {
                if (!isDragging) return;
                isDragging = false;
                e.stopPropagation();
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('pointercancel', onUp);
                finishHybrid2DDrag();
                hideGizmoHud();
                syncControlsUI();
                notifyExternalUpdates(true);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
                try { tipY.releasePointerCapture(e.pointerId); } catch(ex){}
            };
            const startDragY = (e) => {
                if (isDblTapY(e)) {
                    resetPosY(e);
                    return;
                }
                isDragging = true;
                startClientX = e.clientX;
                startClientY = e.clientY;
                origPosY = (state.posY || 0);
                dragDirY = { ...axisScreenDirs.y };
                dragPpuY = Math.max(0.1, axisPixelsPerUnit.y);
                initHybrid2DDragStart();
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
                window.addEventListener('pointercancel', onUp);
                try { tipY.setPointerCapture(e.pointerId); } catch(ex){}
                e.stopPropagation();
                e.preventDefault();
            };
            tipY.addEventListener('pointerdown', startDragY);
            if (lineY) lineY.addEventListener('pointerdown', startDragY);
            if (hitY) hitY.addEventListener('pointerdown', startDragY);
            tipY.addEventListener('pointermove', onMove);
            tipY.addEventListener('pointerup', onUp);
            tipY.addEventListener('pointercancel', onUp);
            tipY.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                e.preventDefault();
                const actEl = getActiveElement();
                const deltaY = 0 - (state.posY || 0);
                state.posY = 0;
                if (actEl) actEl.posY = 0;
                updatePlaneTransform(actEl);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateDragDelta === 'function' && deltaY !== 0) {
                    window.ThreeDGrouping.propagateDragDelta(actEl, 0, deltaY);
                }
                syncControlsUI();
                notifyExternalUpdates(true);
                requestRender();
                if (typeof window.recordHistory === 'function') window.recordHistory('Y Konumu Sıfırlandı', true);
            });
        }

        // 3. Tip Z & Ok Ucu / Çizgisi (Cyan Ok: Z Ekseni - İleri / Geri Derinlik)
        const tipZ = overlay.querySelector('#threeDGizmoTipZ');
        const lineZ = overlay.querySelector('#threeDGizmoLineZ');
        const hitZ = overlay.querySelector('#threeDGizmoHitZ');
        if (tipZ) {
            let isDragging = false;
            let startClientX, startClientY, origPosZ;
            let dragDirZ = { x: -0.7071, y: 0.7071 };
            let dragPpuZ = 1.0;
            const isDblTapZ = createDoubleTapChecker();
            const resetPosZ = (e) => {
                e.stopPropagation();
                e.preventDefault();
                const actEl = getActiveElement();
                const deltaZ = 0 - (state.posZ || 0);
                state.posZ = 0;
                if (actEl) actEl.posZ = 0;
                updateContentTransform(actEl);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateDragDelta === 'function' && deltaZ !== 0) {
                    window.ThreeDGrouping.propagateDragDelta(actEl, 0, 0, deltaZ);
                }
                syncControlsUI();
                notifyExternalUpdates(true);
                requestRender();
                if (typeof window.recordHistory === 'function') window.recordHistory('Z Konumu Sıfırlandı', true);
            };
            const onMove = (e) => {
                if (!isDragging) return;
                e.stopPropagation();
                const sf = getEffectiveCanvasScale();
                const dx = (e.clientX - startClientX) / sf;
                const dy = (e.clientY - startClientY) / sf;
                const proj = dx * dragDirZ.x + dy * dragDirZ.y;
                const rawPosZ = Math.round(origPosZ + proj / dragPpuZ);

                // 🛡️ Kamera mesafesi güvenli sınırları (Flaşör / Runaway Z patlama koruması):
                const camZ = (camera && camera.position && typeof camera.position.z === 'number') ? camera.position.z : 850;
                const maxSafeZ = Math.min(600, camZ - 250);
                const minSafeZ = -2000;
                const newPosZ = Math.max(minSafeZ, Math.min(maxSafeZ, rawPosZ));

                const deltaZ = newPosZ - (state.posZ || 0);
                if (deltaZ === 0) return;

                state.posZ = newPosZ;
                const actElZ = getActiveElement();
                if (actElZ) {
                    actElZ.posZ = state.posZ;
                }
                updatePlaneTransform(actElZ);
                notifyExternalUpdates(false);
                requestRender();
                showGizmoHud(`📐 Z Derinlik: ${Math.round(state.posZ)}px`, e.clientX, e.clientY);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateDragDelta === 'function' && deltaZ !== 0) {
                    window.ThreeDGrouping.propagateDragDelta(getActiveElement(), 0, 0, deltaZ);
                } else if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
            };
            const onUp = (e) => {
                if (!isDragging) return;
                isDragging = false;
                e.stopPropagation();
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('pointercancel', onUp);
                hideGizmoHud();
                syncControlsUI();
                notifyExternalUpdates(true);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
                try { tipZ.releasePointerCapture(e.pointerId); } catch(ex){}
            };
            const startDragZ = (e) => {
                if (isDblTapZ(e)) {
                    resetPosZ(e);
                    return;
                }
                isDragging = true;
                startClientX = e.clientX;
                startClientY = e.clientY;
                origPosZ = (state.posZ || 0);
                dragDirZ = { ...axisScreenDirs.z };
                dragPpuZ = Math.max(0.1, axisPixelsPerUnit.z);
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
                window.addEventListener('pointercancel', onUp);
                try { tipZ.setPointerCapture(e.pointerId); } catch(ex){}
                e.stopPropagation();
                e.preventDefault();
            };
            tipZ.addEventListener('pointerdown', startDragZ);
            if (lineZ) lineZ.addEventListener('pointerdown', startDragZ);
            if (hitZ) hitZ.addEventListener('pointerdown', startDragZ);
            tipZ.addEventListener('pointermove', onMove);
            tipZ.addEventListener('pointerup', onUp);
            tipZ.addEventListener('pointercancel', onUp);
            tipZ.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                e.preventDefault();
                const actEl = getActiveElement();
                const deltaZ = 0 - (state.posZ || 0);
                state.posZ = 0;
                if (actEl) actEl.posZ = 0;
                updateContentTransform(actEl);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateDragDelta === 'function' && deltaZ !== 0) {
                    window.ThreeDGrouping.propagateDragDelta(actEl, 0, 0, deltaZ);
                }
                syncControlsUI();
                notifyExternalUpdates(true);
                requestRender();
                if (typeof window.recordHistory === 'function') window.recordHistory('Z Konumu Sıfırlandı', true);
            });
        }

        const applyGizmoAxisRotationDelta = (el, axis, deltaDeg) => {
            if (!el || !deltaDeg || typeof THREE === 'undefined') return;
            let qPrev;
            if (Array.isArray(el.contentQuat) && el.contentQuat.length === 4) {
                qPrev = new THREE.Quaternion(el.contentQuat[0], el.contentQuat[1], el.contentQuat[2], el.contentQuat[3]).normalize();
            } else {
                const e0 = new THREE.Euler(
                    THREE.MathUtils.degToRad(el.itemPitch || 0),
                    THREE.MathUtils.degToRad(el.planeLocalRot || 0),
                    THREE.MathUtils.degToRad(-(el.itemRoll || 0)),
                    'ZYX'
                );
                qPrev = new THREE.Quaternion().setFromEuler(e0);
            }
            if (!isSelfPivotedElement(el) && ((el.planePitch || 0) !== 0 || (el.planeYaw || 0) !== 0 || (el.planeRoll || 0) !== 0)) {
                const ePlane = new THREE.Euler(
                    THREE.MathUtils.degToRad(el.planePitch || 0),
                    THREE.MathUtils.degToRad(el.planeYaw || 0),
                    THREE.MathUtils.degToRad(el.planeRoll || 0),
                    'ZYX'
                );
                qPrev = new THREE.Quaternion().setFromEuler(ePlane).multiply(qPrev).normalize();
                el.planePitch = 0;
                el.planeYaw = 0;
                el.planeRoll = 0;
                if (el === getActiveElement()) {
                    state.planePitch = 0;
                    state.planeYaw = 0;
                    state.planeRoll = 0;
                }
            }
            const axisVec = axis === 'x'
                ? new THREE.Vector3(1, 0, 0)
                : (axis === 'y' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, -1));
            const qDelta = new THREE.Quaternion().setFromAxisAngle(axisVec, THREE.MathUtils.degToRad(deltaDeg));
            // Nesnenin kendi yerel ekseninde döndürme (ilk yatırmadan sonra çapraz kaymayı önler)
            const qNext = qPrev.clone().multiply(qDelta).normalize();
            el.contentQuat = [qNext.x, qNext.y, qNext.z, qNext.w];
            const eulerSync = new THREE.Euler().setFromQuaternion(qNext, 'ZYX');
            el.itemPitch = Math.round(THREE.MathUtils.radToDeg(eulerSync.x));
            el.planeLocalRot = Math.round(THREE.MathUtils.radToDeg(eulerSync.y));
            el.itemRoll = Math.round(-THREE.MathUtils.radToDeg(eulerSync.z));
            if (el === getActiveElement()) {
                state.itemPitch = el.itemPitch;
                state.planeLocalRot = el.planeLocalRot;
                state.itemRoll = el.itemRoll;
                if (isSelfPivotedElement(el)) {
                    state.planePitch = 0;
                    state.planeYaw = 0;
                    state.planeRoll = 0;
                }
            }
        };

        const wrapAngle180 = (deg) => {
            let d = ((Number(deg) || 0) + 180) % 360;
            if (d < 0) d += 360;
            return d - 180;
        };

        const bindRotationHandle = ({ dotEl, arcEl, axisKey, inputId, valId, allowWidenRange, hudLabel, resetHistoryMsg, recordLabel }) => {
            if (!dotEl) return;
            let isDragging = false;
            let hasRotated = false;
            let dragModeType = 'ellipse'; // 'ellipse' | 'tangent'
            let frozenRing = null;
            let startLx = 0, startLy = 0;
            let tangentDir = { x: 0, y: 1 };
            let pxPerDeg = 1.4;
            let prevCursorDeg = 0;
            let accumDeg = 0;
            let lastAppliedInt = 0;
            let startAxisAngle = 0;
            const isDblTap = createDoubleTapChecker();

            const syncSliderUI = (angleDeg) => {
                const activeEl = getActiveElement();
                const wrapped = Math.round(wrapAngle180(angleDeg));
                if (isContentAngleControlled(activeEl)) {
                    const inp = document.getElementById(inputId);
                    const lbl = document.getElementById(valId);
                    if (inp) {
                        if (allowWidenRange && Math.abs(wrapped) > 90) { inp.min = '-180'; inp.max = '180'; }
                        inp.value = wrapped;
                    }
                    if (lbl) lbl.textContent = wrapped + '°';
                }
                if (axisKey === 'y') {
                    const lrIn = document.getElementById('threeDLocalRotInput');
                    const lrVl = document.getElementById('threeDLocalRotVal');
                    if (lrIn) lrIn.value = wrapped;
                    if (lrVl) lrVl.textContent = (wrapped > 0 ? '+' : '') + wrapped + '°';
                }
                return wrapped;
            };

            const propagateDelta = (targetEl, deltaDeg) => {
                if (!window.ThreeDGrouping || typeof window.ThreeDGrouping.propagateRotationDelta !== 'function') {
                    if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                        window.ThreeDGrouping.updateSelectionVisuals();
                    }
                    return;
                }
                if (axisKey === 'x') window.ThreeDGrouping.propagateRotationDelta(targetEl, 0, deltaDeg, 0, 'item');
                else if (axisKey === 'y') window.ThreeDGrouping.propagateRotationDelta(targetEl, deltaDeg, 0, 0, 'item');
                else window.ThreeDGrouping.propagateRotationDelta(targetEl, 0, 0, deltaDeg, 'item');
            };

            const resetAxis = (e) => {
                e.stopPropagation();
                e.preventDefault();
                const activeEl = getActiveElement();
                const fallbackState = axisKey === 'x' ? state.itemPitch : (axisKey === 'y' ? state.planeLocalRot : state.itemRoll);
                const curVal = (activeEl && activeEl._gizmoAngles && activeEl._gizmoAngles[axisKey] !== undefined)
                    ? activeEl._gizmoAngles[axisKey]
                    : (fallbackState || 0);
                let deltaBack = -curVal;
                while (deltaBack > 180) deltaBack -= 360;
                while (deltaBack < -180) deltaBack += 360;

                const applyResetTo = (targetEl) => {
                    if (!targetEl) return;
                    if (!targetEl._gizmoAngles) {
                        targetEl._gizmoAngles = { x: targetEl.itemPitch || 0, y: targetEl.planeLocalRot || 0, z: targetEl.itemRoll || 0 };
                    }
                    if (deltaBack !== 0) applyGizmoAxisRotationDelta(targetEl, axisKey, deltaBack);
                    targetEl._gizmoAngles[axisKey] = 0;
                    if (Math.abs(targetEl._gizmoAngles.x || 0) < 0.5 && Math.abs(targetEl._gizmoAngles.y || 0) < 0.5 && Math.abs(targetEl._gizmoAngles.z || 0) < 0.5) {
                        targetEl.contentQuat = null;
                        targetEl.itemPitch = 0;
                        targetEl.planeLocalRot = 0;
                        targetEl.itemRoll = 0;
                        targetEl._gizmoAngles = { x: 0, y: 0, z: 0 };
                        if (targetEl === getActiveElement()) {
                            state.itemPitch = 0;
                            state.planeLocalRot = 0;
                            state.itemRoll = 0;
                        }
                    }
                };

                applyResetTo(activeEl);
                const isGroupAll = (state.groupEditMode === 'all');
                const baseEl = (isGroupAll && activeEl && activeEl.attachedTo) ? elements.find(b => b.id === activeEl.attachedTo) : null;
                if (baseEl) {
                    applyResetTo(baseEl);
                    updateContentTransform(baseEl);
                }
                updateContentTransform();
                if (deltaBack !== 0) propagateDelta(activeEl, deltaBack);
                syncControlsUI();
                notifyExternalUpdates(true);
                updateGizmoPositions();
                requestRender();
                if (typeof window.recordHistory === 'function') window.recordHistory(resetHistoryMsg, true);
            };

            const computeEllipseAngleDeg = (ring, lx, ly) => {
                const dxC = lx - ring.cx;
                const dyC = ly - ring.cy;
                if (Math.hypot(dxC, dyC) < 10) return null;
                const det = ring.uScr.x * ring.vScr.y - ring.uScr.y * ring.vScr.x;
                if (Math.abs(det) < 0.001) return null;
                const a = (dxC * ring.vScr.y - dyC * ring.vScr.x) / det;
                const b = (ring.uScr.x * dyC - ring.uScr.y * dxC) / det;
                return Math.atan2(b, a) * 180 / Math.PI;
            };

            const onMove = (e) => {
                if (!isDragging || !frozenRing) return;
                e.stopPropagation();
                const pt = clientToLogicalCanvas(e.clientX, e.clientY);

                let targetTotalDeg = accumDeg;
                if (dragModeType === 'ellipse') {
                    const ang = computeEllipseAngleDeg(frozenRing, pt.x, pt.y);
                    if (ang === null) return;
                    let step = ang - prevCursorDeg;
                    while (step > 180) step -= 360;
                    while (step < -180) step += 360;
                    prevCursorDeg = ang;
                    accumDeg += step;
                    targetTotalDeg = accumDeg;
                } else {
                    const proj = (pt.x - startLx) * tangentDir.x + (pt.y - startLy) * tangentDir.y;
                    targetTotalDeg = proj / pxPerDeg;
                }

                const curInt = Math.round(targetTotalDeg);
                const deltaDeg = curInt - lastAppliedInt;
                if (deltaDeg === 0) return;
                lastAppliedInt = curInt;
                hasRotated = true;

                const newAngle = wrapAngle180(startAxisAngle + curInt);
                const activeEl = getActiveElement();
                if (activeEl) {
                    if (!activeEl._gizmoAngles) {
                        activeEl._gizmoAngles = { x: activeEl.itemPitch || 0, y: activeEl.planeLocalRot || 0, z: activeEl.itemRoll || 0 };
                    }
                    activeEl._gizmoAngles[axisKey] = newAngle;
                    applyGizmoAxisRotationDelta(activeEl, axisKey, deltaDeg);
                    if (isSelfPivotedElement(activeEl)) {
                        if (axisKey === 'x') { activeEl.planePitch = 0; state.planePitch = 0; }
                        else if (axisKey === 'y') { activeEl.planeYaw = 0; state.planeYaw = 0; }
                        else { activeEl.planeRoll = 0; state.planeRoll = 0; }
                    } else {
                        activeEl.planePitch = 0;
                        activeEl.planeYaw = 0;
                        activeEl.planeRoll = 0;
                        state.planePitch = 0;
                        state.planeYaw = 0;
                        state.planeRoll = 0;
                    }
                }
                const isGroupAll = (state.groupEditMode === 'all');
                const baseEl = (isGroupAll && activeEl && activeEl.attachedTo) ? elements.find(b => b.id === activeEl.attachedTo) : null;
                if (baseEl) {
                    if (!baseEl._gizmoAngles) {
                        baseEl._gizmoAngles = { x: baseEl.itemPitch || 0, y: baseEl.planeLocalRot || 0, z: baseEl.itemRoll || 0 };
                    }
                    baseEl._gizmoAngles[axisKey] = newAngle;
                    applyGizmoAxisRotationDelta(baseEl, axisKey, deltaDeg);
                    updateContentTransform(baseEl);
                }

                updateContentTransform();
                updateGizmoPositions();
                const displayVal = syncSliderUI(newAngle);
                notifyExternalUpdates(false);
                requestRender();
                showGizmoHud(`${hudLabel}: ${displayVal}°`, e.clientX, e.clientY);
                propagateDelta(getActiveElement(), deltaDeg);
            };

            const onUp = (e) => {
                if (!isDragging) return;
                isDragging = false;
                e.stopPropagation();
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('pointercancel', onUp);
                hideGizmoHud();
                syncControlsUI();
                notifyExternalUpdates(true);
                updateGizmoPositions();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
                try { dotEl.releasePointerCapture(e.pointerId); } catch(ex){}
                if (hasRotated && window.ThreeDSmartSun && typeof window.ThreeDSmartSun.recalibrateDepthForPlane === 'function') {
                    window.ThreeDSmartSun.recalibrateDepthForPlane();
                }
                if (hasRotated && typeof window.recordHistory === 'function') {
                    window.recordHistory(recordLabel, true);
                }
            };

            const startDrag = (e) => {
                if (isDblTap(e)) {
                    resetAxis(e);
                    return;
                }
                const activeEl = getActiveElement();
                const isGroupAll = (state.groupEditMode === 'all');
                const baseEl = (isGroupAll && activeEl && activeEl.attachedTo) ? elements.find(b => b.id === activeEl.attachedTo) : null;
                const refEl = baseEl || activeEl;
                const fallbackVal = axisKey === 'x' ? (refEl ? refEl.itemPitch : state.itemPitch) : (axisKey === 'y' ? (refEl ? refEl.planeLocalRot : state.planeLocalRot) : (refEl ? refEl.itemRoll : state.itemRoll));
                startAxisAngle = (refEl && refEl._gizmoAngles && refEl._gizmoAngles[axisKey] !== undefined) ? refEl._gizmoAngles[axisKey] : (fallbackVal || 0);
                if (refEl && !refEl._gizmoAngles) {
                    refEl._gizmoAngles = { x: refEl.itemPitch || 0, y: refEl.planeLocalRot || 0, z: refEl.itemRoll || 0 };
                }

                const ring = gizmoRingData[axisKey];
                if (!ring) return;
                frozenRing = {
                    cx: ring.cx,
                    cy: ring.cy,
                    uScr: { ...ring.uScr },
                    vScr: { ...ring.vScr },
                    axisScr: { ...ring.axisScr },
                    arcScreenR: ring.arcScreenR,
                    beadThetaRad: ring.beadThetaRad
                };

                const pt = clientToLogicalCanvas(e.clientX, e.clientY);
                startLx = pt.x;
                startLy = pt.y;
                accumDeg = 0;
                lastAppliedInt = 0;
                hasRotated = false;

                const det = frozenRing.uScr.x * frozenRing.vScr.y - frozenRing.uScr.y * frozenRing.vScr.x;
                const openness = Math.abs(det) / Math.max(1, frozenRing.arcScreenR * frozenRing.arcScreenR);
                const startEllipseAng = (openness > 0.25) ? computeEllipseAngleDeg(frozenRing, pt.x, pt.y) : null;

                if (startEllipseAng !== null) {
                    dragModeType = 'ellipse';
                    prevCursorDeg = startEllipseAng;
                } else {
                    dragModeType = 'tangent';
                    const sinT = Math.sin(frozenRing.beadThetaRad);
                    const cosT = Math.cos(frozenRing.beadThetaRad);
                    let tx = -sinT * frozenRing.uScr.x + cosT * frozenRing.vScr.x;
                    let ty = -sinT * frozenRing.uScr.y + cosT * frozenRing.vScr.y;
                    let tLen = Math.hypot(tx, ty);
                    if (tLen < 2) {
                        tx = -frozenRing.axisScr.y;
                        ty = frozenRing.axisScr.x;
                        tLen = Math.hypot(tx, ty);
                    }
                    tangentDir = tLen > 0.001 ? { x: tx / tLen, y: ty / tLen } : { x: 0, y: 1 };
                    pxPerDeg = Math.max(1.0, Math.min(2.2, frozenRing.arcScreenR * 0.018));
                }

                isDragging = true;
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
                window.addEventListener('pointercancel', onUp);
                try { dotEl.setPointerCapture(e.pointerId); } catch(ex){}
                e.stopPropagation();
                e.preventDefault();
            };

            dotEl.addEventListener('pointerdown', startDrag);
            if (arcEl) arcEl.addEventListener('pointerdown', startDrag);
            dotEl.addEventListener('pointermove', onMove);
            dotEl.addEventListener('pointerup', onUp);
            dotEl.addEventListener('pointercancel', onUp);
        };

        // 4. Dot X & Kırmızı Halka (Yerel Eğim X)
        bindRotationHandle({
            dotEl: overlay.querySelector('#threeDGizmoDotX'),
            arcEl: overlay.querySelector('#threeDGizmoArcX'),
            axisKey: 'x',
            inputId: 'threeDPitchInput',
            valId: 'threeDPitchVal',
            allowWidenRange: true,
            hudLabel: '📐 Dikey Eğim (X)',
            resetHistoryMsg: 'Eğim Açısı Sıfırlandı',
            recordLabel: '3D Eğim Güncellendi'
        });

        // 5. Dot Y & Yeşil Halka (Yerel Yatay Dönüş Y)
        bindRotationHandle({
            dotEl: overlay.querySelector('#threeDGizmoDotY'),
            arcEl: overlay.querySelector('#threeDGizmoArcY'),
            axisKey: 'y',
            inputId: 'threeDYawInput',
            valId: 'threeDYawVal',
            allowWidenRange: false,
            hudLabel: '🔄 Yatay Dönüş (Y)',
            resetHistoryMsg: 'Yatay Dönüş Sıfırlandı',
            recordLabel: '3D Yatay Dönüş Güncellendi'
        });

        // 6. Dot Z & Mavi Halka (Yerel Yatırma / Roll Z)
        bindRotationHandle({
            dotEl: overlay.querySelector('#threeDGizmoDotZ'),
            arcEl: overlay.querySelector('#threeDGizmoArcZ'),
            axisKey: 'z',
            inputId: 'threeDRollInput',
            valId: 'threeDRollVal',
            allowWidenRange: false,
            hudLabel: '📐 Yatırma (Z)',
            resetHistoryMsg: 'Yatırma Açısı Sıfırlandı',
            recordLabel: '3D Yatırma Açısı Güncellendi'
        });

        // 7. Tuval Üstü 3D Güneş Işık Tutamacı (Canvas 3D Sun Controller)
        const sunEl = overlay.querySelector('#threeDGizmoSun');
        if (sunEl) {
            let isDraggingSun = false;
            let startClientX = 0;
            let startClientY = 0;
            let startSunX = 0;
            let startSunY = 0;
            let startSunZ = 0;

            sunEl.addEventListener('pointerdown', (e) => {
                if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.markManualOverride === 'function') {
                    window.ThreeDSmartSun.markManualOverride();
                }
                isDraggingSun = true;
                state.dockTarget = 'sun';
                updateDock3DControlsState();
                refreshDockStepperPopoverUI();
                startClientX = e.clientX;
                startClientY = e.clientY;
                startSunX = state.sunPosX;
                startSunY = state.sunPosY;
                startSunZ = state.sunPosZ;
                sunEl.setPointerCapture(e.pointerId);
                e.stopPropagation();
                e.preventDefault();
                showGizmoHud(`☀️ 3D Güneş: X: ${state.sunPosX}, Y: ${state.sunPosY}, Z: ${state.sunPosZ} (Shift: Derinlik)`, e.clientX, e.clientY);
            });

            sunEl.addEventListener('pointermove', (e) => {
                if (!isDraggingSun) return;
                const sf = getEffectiveCanvasScale();
                const dx = (e.clientX - startClientX) / sf;
                const dy = (e.clientY - startClientY) / sf;

                if (e.shiftKey) {
                    // Shift basılıyken: Derinlik (Z ekseni - Odanın içine/dışına)
                    state.sunPosZ = Math.round(startSunZ - dy * 2.0);
                } else {
                    // Normal sürükleme: X (Sol/Sağ - Pencereye doğru) ve Y (Aşağı/Yukarı)
                    const container = document.getElementById('canvas-container');
                    const ch = container ? (container.offsetHeight || 1080) : 1080;
                    const sunWorldScale = 704 / Math.max(1, ch);
                    state.sunPosX = Math.round(startSunX + dx * sunWorldScale);
                    state.sunPosY = Math.round(startSunY - dy * sunWorldScale);
                }

                updateLighting();
                updateGizmoPositions();
                notifyExternalUpdates(false);
                requestRender();
                showGizmoHud(`☀️ 3D Güneş: X: ${state.sunPosX}, Y: ${state.sunPosY}, Z: ${state.sunPosZ}px`, e.clientX, e.clientY);
                refreshDockStepperPopoverUI();
            });

            // Tekerlek ile Güneş Derinliği (Z)
            sunEl.addEventListener('wheel', (e) => {
                if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.markManualOverride === 'function') {
                    window.ThreeDSmartSun.markManualOverride();
                }
                e.preventDefault();
                e.stopPropagation();
                const delta = e.deltaY > 0 ? -30 : 30;
                state.sunPosZ = Math.max(-1200, Math.min(1200, state.sunPosZ + delta));
                updateLighting();
                updateGizmoPositions();
                notifyExternalUpdates(false);
                requestRender();
                showGizmoHud(`☀️ 3D Güneş Derinlik (Z): ${state.sunPosZ}px`, e.clientX, e.clientY);
                refreshDockStepperPopoverUI();
            }, { passive: false });

            const onSunUp = (e) => {
                if (!isDraggingSun) return;
                isDraggingSun = false;
                hideGizmoHud();
                syncControlsUI();
                notifyExternalUpdates(true);
                try { sunEl.releasePointerCapture(e.pointerId); } catch(ex){}
            };
            sunEl.addEventListener('pointerup', onSunUp);
            sunEl.addEventListener('pointercancel', onSunUp);
        }
    }

    /**
     * 8.1. 3D Nesne Tıklama Algılama (Raycasting)
     * Tuvalde doğrudan 3D yazı/nesne üzerine tıklanıp tıklanmadığını tespit eder.
     */
    function check3DHit(clientX, clientY) {
        if (!camera || elements.length === 0 || !canvasEl) return null;
        const container = document.getElementById('canvas-container');
        if (!container) return null;
        const rect = container.getBoundingClientRect();
        if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;

        if (camera) camera.updateMatrixWorld(true);
        if (scene) scene.updateMatrixWorld(true);

        const mouseVec = new THREE.Vector2(
            ((clientX - rect.left) / rect.width) * 2 - 1,
            -((clientY - rect.top) / rect.height) * 2 + 1
        );
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouseVec, camera);

        // En üstteki (son eklenen) nesneden başlayarak tara
        for (let i = elements.length - 1; i >= 0; i--) {
            const el = elements[i];
            if (el.visible === false || !el.contentGroup) continue;

            const targetObjects = [];
            if (el.textMesh) targetObjects.push(el.textMesh);
            if (el.neonPlaneMesh) targetObjects.push(el.neonPlaneMesh);
            if (el.iconMesh) targetObjects.push(el.iconMesh);
            if (el.badgeMesh) targetObjects.push(el.badgeMesh);
            if (targetObjects.length === 0) {
                el.contentGroup.traverse((child) => {
                    if (child.isMesh && child !== el.shadowPlane) targetObjects.push(child);
                });
            }
            const intersects = raycaster.intersectObjects(targetObjects, true);
            if (intersects && intersects.length > 0) {
                return el;
            }

            // Harfler arası küçük boşluklar için sıkı yönlendirilmiş yerel kutu testi (boş tuvalde taşma yapmaz)
            try {
                el.contentGroup.updateMatrixWorld(true);
                const lBox = getElementLocalBoundingBox(el);
                if (lBox && !lBox.isEmpty()) {
                    const invMat = new THREE.Matrix4().copy(el.contentGroup.matrixWorld).invert();
                    const localRay = raycaster.ray.clone().applyMatrix4(invMat);
                    const tightBox = lBox.clone().expandByScalar(3);
                    if (localRay.intersectsBox(tightBox)) return el;
                }
            } catch (ex) {}
        }
        return null;
    }

    /**
     * 🎯 Ekrandaki tüm 3D ögelerin 2D piksel sınırlarını (Bounding Box) döner.
     * Mavi seçim penceresi (Marquee) ve çoklu seçim hizalaması için kullanılır.
     */
    function getElementsScreenBounds() {
        if (!camera || elements.length === 0) return [];
        const container = document.getElementById('canvas-container');
        if (!container) return [];
        const rect = container.getBoundingClientRect();
        const results = [];

        // 🌟 Sahne ve kamera matrislerini hiyerarşik olarak anında güncelle
        if (camera) {
            camera.updateMatrixWorld(true);
        }
        if (scene) {
            scene.updateMatrixWorld(true);
        }

        for (let i = 0; i < elements.length; i++) {
            const el = elements[i];
            if (el.visible === false || !el.contentGroup) continue;
            try {
                el.contentGroup.updateMatrixWorld(true);

                // 1. Önce yerel kutunun 8 köşesini dünya matrisiyle çevir (eğik/döndürülmüş nesnelerde AABB şişmesini önler)
                let corners = [];
                try {
                    const lBox = getElementLocalBoundingBox(el);
                    if (lBox && !lBox.isEmpty()) {
                        corners = [
                            new THREE.Vector3(lBox.min.x, lBox.min.y, lBox.min.z),
                            new THREE.Vector3(lBox.min.x, lBox.min.y, lBox.max.z),
                            new THREE.Vector3(lBox.min.x, lBox.max.y, lBox.min.z),
                            new THREE.Vector3(lBox.min.x, lBox.max.y, lBox.max.z),
                            new THREE.Vector3(lBox.max.x, lBox.min.y, lBox.min.z),
                            new THREE.Vector3(lBox.max.x, lBox.min.y, lBox.max.z),
                            new THREE.Vector3(lBox.max.x, lBox.max.y, lBox.min.z),
                            new THREE.Vector3(lBox.max.x, lBox.max.y, lBox.max.z)
                        ];
                        corners.forEach(c => c.applyMatrix4(el.contentGroup.matrixWorld));
                    }
                } catch (e) {}

                // 2. Yedek: Eğer yerel kutu boşsa Three.js dünya sınırlayıcı kutusunu kullan
                if (corners.length === 0) {
                    const wBox = new THREE.Box3().setFromObject(el.contentGroup);
                    if (!wBox || wBox.isEmpty() || !isFinite(wBox.min.x) || !isFinite(wBox.max.x)) continue;
                    corners = [
                        new THREE.Vector3(wBox.min.x, wBox.min.y, wBox.min.z),
                        new THREE.Vector3(wBox.min.x, wBox.min.y, wBox.max.z),
                        new THREE.Vector3(wBox.min.x, wBox.max.y, wBox.min.z),
                        new THREE.Vector3(wBox.min.x, wBox.max.y, wBox.max.z),
                        new THREE.Vector3(wBox.max.x, wBox.min.y, wBox.min.z),
                        new THREE.Vector3(wBox.max.x, wBox.min.y, wBox.max.z),
                        new THREE.Vector3(wBox.max.x, wBox.max.y, wBox.min.z),
                        new THREE.Vector3(wBox.max.x, wBox.max.y, wBox.max.z)
                    ];
                }

                let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                corners.forEach(c => {
                    // 🛡️ Kamera yakın düzlem patlaması koruması:
                    const cCam = c.clone().applyMatrix4(camera.matrixWorldInverse);
                    if (cCam.z > -10) cCam.z = -10;
                    cCam.applyMatrix4(camera.projectionMatrix);
                    const sx = (cCam.x * 0.5 + 0.5) * rect.width + rect.left;
                    const sy = (-cCam.y * 0.5 + 0.5) * rect.height + rect.top;
                    if (sx < minX) minX = sx;
                    if (sx > maxX) maxX = sx;
                    if (sy < minY) minY = sy;
                    if (sy > maxY) maxY = sy;
                });

                if (isFinite(minX) && isFinite(minY) && isFinite(maxX) && isFinite(maxY)) {
                    results.push({
                        id: el.id,
                        el: el,
                        name: el.name || '3D Öge',
                        rect: {
                            left: minX,
                            top: minY,
                            right: maxX,
                            bottom: maxY,
                            width: Math.max(1, maxX - minX),
                            height: Math.max(1, maxY - minY)
                        }
                    });
                }
            } catch (ex) {}
        }
        return results;
    }

    /**
     * 🎯 3D Stüdyo Panelini Varsayılan Olarak Sol Panelin (.panel) Üzerine Hizalar
     * Alt kısmın ekran dışına taşmasını kesin olarak engeller, ilk açılışta da panelin tamamını ekranda tutar.
     */
    function positionStudioPanelOverLeftPanel(panel) {
        if (!panel) return;
        if (panel._hasBeenManuallyDragged) return;

        const leftPanel = document.querySelector('.container > .panel') || document.querySelector('.panel');
        const minTop = 10;
        const bottomMargin = 14;

        let targetLeft = 15;
        let preferredTop = 65;

        if (leftPanel) {
            const rect = leftPanel.getBoundingClientRect();
            targetLeft = Math.max(8, Math.min(window.innerWidth - 340, Math.round(rect.left)));
            preferredTop = Math.max(minTop, Math.round(rect.top));
            if (rect.width > 300) {
                panel.style.width = Math.min(520, Math.round(rect.width)) + 'px';
            }
        }

        panel.style.left = targetLeft + 'px';
        panel.style.right = 'auto';
        panel.style.bottom = 'auto';

        // Panel yüksekliğini tam ve doğru ölçmek için gizliyse geçici olarak flex yap
        let measuredHeight = panel.offsetHeight;
        if (!measuredHeight || measuredHeight === 0) {
            const prevDisp = panel.style.display;
            const prevVis = panel.style.visibility;
            panel.style.visibility = 'hidden';
            panel.style.display = 'flex';
            measuredHeight = panel.offsetHeight;
            panel.style.display = prevDisp;
            panel.style.visibility = prevVis;
        }

        const panelH = measuredHeight > 100 ? measuredHeight : 680;

        // Ekranın altına taşmayı önleyen en yüksek izin verilen top değeri
        const maxAllowedTop = Math.max(minTop, window.innerHeight - panelH - bottomMargin);

        // Tercih edilen konumu (rect.top) ekran alt sınırıyla sınırla:
        // Eğer panel alt kısma taşıyorsa, otomatik olarak yukarı çekilir ve asla ekran altına girmez!
        const finalTop = Math.max(minTop, Math.min(preferredTop, maxAllowedTop));
        panel.style.top = finalTop + 'px';

        // Panel boyunun ekran altına taşmaması için max-height tanımla
        const maxAvailableHeight = Math.max(200, window.innerHeight - finalTop - bottomMargin);
        panel.style.maxHeight = maxAvailableHeight + 'px';

        // 🛡️ 3D Studio paneli sol panel üzerindeyken arkadaki sekmelerin taşmasını önle (sadece panel flex/açıkken)
        if (!panel._hasBeenManuallyDragged && panel.style.display === 'flex') {
            document.body.classList.add('three-d-panel-open');
        } else if (panel.style.display === 'none' || !panel.style.display) {
            document.body.classList.remove('three-d-panel-open');
        }

        // DOM reflow ve display:flex sonrası gerçek sınırları tekrar doğrula (çift emniyet)
        requestAnimationFrame(() => {
            if (!panel || panel._hasBeenManuallyDragged) return;
            const curRect = panel.getBoundingClientRect();
            if (curRect.height > 0 && curRect.bottom > window.innerHeight - bottomMargin) {
                const overflow = curRect.bottom - (window.innerHeight - bottomMargin);
                const adjustedTop = Math.max(minTop, Math.round(curRect.top - overflow));
                panel.style.top = adjustedTop + 'px';
                panel.style.maxHeight = Math.max(200, window.innerHeight - adjustedTop - bottomMargin) + 'px';
            }
        });
    }

    /**
     * 8.2. 3D Öge Seçim Yönetimi
     * Görsel serbestken seçimi düşürür, tuşla/tıklamayla yeniden seçildiğinde fotoğrafı kilitler.
     * Boşa tıklandığında 3D panel ve tutamaçlar birlikte kapanır; ögeye tıklandığında panel sol panelde açılır.
     */
    function setSelected(selected, options = {}) {
        if (!state.active && selected) return;
        state.selected = !!selected;

        if (state.selected) {
            state.dockTarget = 'item';
            const keep2D = !!(options.keep2DSelection || options.keep2D);
            if (!keep2D) {
                // 🎯 2D seçimleri tamamen kaldır ki sadece tıklanan 3D öge aktif kalsın
                if (typeof window.deselect2DElements === 'function') {
                    window.deselect2DElements();
                } else if (typeof deselectAll === 'function') {
                    deselectAll('3d');
                } else {
                    document.querySelectorAll('.el-selected, .multi-selected').forEach(e => {
                        if (!e.closest('#threeDBoxHandlesOverlay')) e.classList.remove('el-selected', 'multi-selected');
                    });
                    document.querySelectorAll('.text-handle, .text-rotate-handle, .text-resize-handle, .callout-controls, .callout-resizer, .callout-rotator, .callout-select-border, .vertex-handle').forEach(h => {
                        if (h.closest('#threeDBoxHandlesOverlay')) return;
                        if (h.classList.contains('text-handle')) h.remove();
                        else h.style.display = 'none';
                    });
                    document.querySelectorAll('.vertex-handles-container').forEach(c => {
                        if (c.parentElement) c.parentElement.dataset.hasHandles = 'false';
                        c.remove();
                    });
                    if (typeof window.hideVertexHandles === 'function') window.hideVertexHandles();
                    window.selectedEl = null;
                    window.selectedElements = [];
                }

                // 🎯 Tuval altındaki ana dock'a 3D ögenin seçildiğini bildir (Çoğalt, Kilit, En Öne, Sil)
                if (window.DockContextManager && typeof window.DockContextManager.on3DElementSelected === 'function') {
                    window.DockContextManager.on3DElementSelected(getActiveElement());
                }
            }

            // 3D öge seçildiğinde görseli kilitle ki tekerlek/sürükleme çakışmasın
            if (options.autoLockPhoto !== false && window.isPhotoLocked === false) {
                if (typeof window.updatePhotoLockState === 'function') {
                    window.updatePhotoLockState(true);
                }
            }
            if (canvasEl) {
                canvasEl.style.pointerEvents = 'auto';
                canvasEl.classList.add('three-d-interactive');
            }
            if (gridHelper) {
                gridHelper.visible = !!state.showPlaneGrid;
            }
            if (sunGroup) sunGroup.visible = !!state.sunGizmoVisible;
            if (sunRayLine) sunRayLine.visible = false;
            if (state.gizmoActive && !state.cornerPinActive) {
                if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.hide === 'function') {
                    window.ThreeDBoxHandles.hide();
                }
                initGizmoOverlay();
                if (gizmoOverlayEl) {
                    gizmoOverlayEl.style.display = 'block';
                    updateGizmoPositions();
                }
            } else {
                if (gizmoOverlayEl) gizmoOverlayEl.style.display = 'none';
                if (!state.cornerPinActive && window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.sync === 'function') {
                    window.ThreeDBoxHandles.sync();
                } else if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.hide === 'function') {
                    window.ThreeDBoxHandles.hide();
                }
            }
            if (state.cornerPinActive) {
                initCornerPinOverlay();
                if (cornerPinOverlayEl) {
                    cornerPinOverlayEl.style.display = 'block';
                    updateCornerPinVisuals();
                }
            }
            syncCornerPinButtonUI();

            // 🎯 Panel sadece kullanıcı açıkça çift tıkladığında veya panel zaten açıkken güncellensin
            const panel = document.getElementById('threeDStudioPanel');
            if (options && options.openPanel === true) {
                const p = ensureStudioPanel();
                if (p) {
                    p.style.display = 'flex';
                    positionStudioPanelOverLeftPanel(p);
                    document.body.classList.add('three-d-panel-open');
                }
            } else if (panel && panel.style.display === 'flex') {
                positionStudioPanelOverLeftPanel(panel);
                document.body.classList.add('three-d-panel-open');
            } else {
                document.body.classList.remove('three-d-panel-open');
            }

            // 🌟 Seçili 3D nesnelerin çoklu seçim ve grup kutularını güncelle
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                window.ThreeDGrouping.updateSelectionVisuals();
            }

            if (!options.silent && window.showToast) {
                window.showToast('🎯 3D Öge Seçildi — Tutamaçlar & Panel Aktif (Kısayol: 3 | Bırakmak: Boşa Tıkla/ESC)', 'info');
            }
        } else {
            // 3D öge seçimi bırakıldı
            if (canvasEl) {
                canvasEl.style.pointerEvents = 'none';
                canvasEl.classList.remove('three-d-interactive');
            }
            if (gridHelper) {
                gridHelper.visible = false;
            }
            if (sunGroup) sunGroup.visible = false;
            if (sunRayLine) sunRayLine.visible = false;
            if (gizmoOverlayEl) gizmoOverlayEl.style.display = 'none';
            if (cornerPinOverlayEl) cornerPinOverlayEl.style.display = 'none';
            const sideBtn = document.getElementById('btnTextFreeCorner');
            if (sideBtn) sideBtn.classList.remove('active');
            if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.hide === 'function') {
                window.ThreeDBoxHandles.hide();
            }

            // 🎯 3D öge seçimi bırakıldığında paneli otomatik kapat (boşa veya başka bir ögeye tıklandığında)
            if (!options || !options.keepPanel) {
                const panel = document.getElementById('threeDStudioPanel');
                if (panel) {
                    panel.style.display = 'none';
                    document.body.classList.remove('three-d-panel-open');
                }
            }

            // 🌟 Çoklu 3D seçim çerçevelerini de temizle
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.clearSelection === 'function') {
                window.ThreeDGrouping.clearSelection();
            }

            // 🎯 Seçim bırakıldığında 2D öge de seçili değilse ana dock'u varsayılan sekmeye döndür
            if (window.DockContextManager && typeof window.DockContextManager.onElementDeselected === 'function') {
                if (!window.selectedEl && (!window.selectedElements || window.selectedElements.length === 0)) {
                    window.DockContextManager.onElementDeselected();
                }
            }
        }

        updateSelectionUI();
        updateDock3DControlsState();
        notifyExternalUpdates();
        if (window.TextShapeWrap && typeof window.TextShapeWrap.syncUI === 'function') {
            window.TextShapeWrap.syncUI(state.selected ? getActiveElement() : null);
        }
        requestRender();
    }

    function toggleSelection(options = {}) {
        if (!state.active) return;
        setSelected(!state.selected, options);
    }

    function onPhotoLockChanged(isLocked) {
        if (!state.active) return;
        if (!isLocked) {
            // Görsel serbest bırakıldıysa 3D ögenin seçimi otomatik düşsün
            if (state.selected) {
                setSelected(false, { silent: false, autoUnlockPhoto: false });
            }
        }
    }

    /**
     * 8.3. Tuval Üstü Durum Rozeti & Arayüz Senkronizasyonu
     */
    function initCanvasBadge() {
        const container = document.getElementById('canvas-container');
        if (!container) return;
        if (canvasBadgeEl && canvasBadgeEl.parentElement) return;

        const badge = document.createElement('div');
        badge.id = 'threeDCanvasBadge';
        badge.className = 'three-d-canvas-badge';
        badge.innerHTML = `
            <div class="three-d-badge-pill">
                <span class="three-d-badge-dot"></span>
                <span class="three-d-badge-text">3D Öge Seçili</span>
                <kbd class="three-d-badge-kbd">3</kbd>
            </div>
        `;
        badge.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            toggleSelection();
        });
        badge.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            e.preventDefault();
            showStudioPanel();
        });
        container.appendChild(badge);
        canvasBadgeEl = badge;
        updateSelectionUI();
    }

    function updateSelectionUI() {
        // 1. Sol Panel Bölüm 3 Güncellemesi
        const bar = document.getElementById('threeDSelectionBar');
        const title = document.getElementById('threeDSelTitle');
        const sub = document.getElementById('threeDSelSub');
        const btnText = document.getElementById('threeDSelBtnText');
        const selBtn = document.getElementById('threeDSelectionToggleBtn');

        if (bar) {
            bar.classList.toggle('is-selected', !!state.selected);
            bar.classList.toggle('is-free', !state.selected);
        }
        if (title) {
            title.textContent = state.selected ? '🎯 3D Öge Seçili' : '⚪ 3D Öge Boşta (Görsel Serbest)';
        }
        if (sub) {
            sub.textContent = state.selected
                ? 'Tekerlek ile 3D büyütme & sürükleme aktif'
                : 'Fotoğraf zoom & kaydırma serbest (Seçmek için [3])';
        }
        if (btnText) {
            btnText.textContent = state.selected ? 'Seçimi Bırak' : '3D Seç & Kilitle';
        }
        if (selBtn) {
            selBtn.classList.toggle('btn-deselect', !!state.selected);
            selBtn.classList.toggle('btn-select', !state.selected);
            selBtn.title = state.selected ? '3D Seçimini Bırak (Görseli Serbest Yap)' : '3D Ögeyi Seç ve Görseli Kilitle';
        }

        // 2. Tuval Üstü Yüzen Rozet (Canvas Badge) Güncellemesi
        if (!canvasBadgeEl && state.active) {
            initCanvasBadge();
        }
        if (canvasBadgeEl) {
            canvasBadgeEl.style.display = state.active ? 'flex' : 'none';
            canvasBadgeEl.classList.toggle('is-selected', !!state.selected);
            canvasBadgeEl.classList.toggle('is-free', !state.selected);
            const txt = canvasBadgeEl.querySelector('.three-d-badge-text');
            if (txt) {
                txt.textContent = state.selected ? '3D Öge Seçili' : 'Görsel Serbest';
            }
            const pill = canvasBadgeEl.querySelector('.three-d-badge-pill');
            if (pill) {
                pill.title = state.selected
                    ? '3D Öge Seçili. Tekerlekle boyutlandırabilir veya sürükleyebilirsiniz. Bırakmak için tıklayın veya [3] tuşuna basın.'
                    : 'Görsel Serbest. Zoom ve kaydırma aktif. 3D ögeyi seçmek için tıklayın veya [3] tuşuna basın.';
            }
        }
    }

    /**
     * 8. Tuval Etkileşim Dinleyicileri (Sürükleme, Döndürme, Tıklama & Tekerlek)
     */
    function attachCanvasEvents(cvs) {
        let isPointerDown = false;
        let hasMoved = false;
        let lastCvsDownTime = 0;
        let lastCvsDownX = 0;
        let lastCvsDownY = 0;

        cvs.addEventListener('touchstart', (e) => {
            if (state.active && !state.cornerPinActive) e.stopPropagation();
        }, { passive: false });

        cvs.addEventListener('pointerdown', (e) => {
            if (!state.active || state.cornerPinActive) return;
            if (window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive()) return;

            // 🎯 Sağ tık (e.button === 2) contextmenu olayını tetiklesin, pointer yakalama veya preventDefault yapma!
            if (e.button === 2) {
                return;
            }

            // 🎯 Tuval veya 3D öge üzerine Çift Tıklama Yakalayıcı (3D metne çift tıklandığında paneli açar)
            if (e.button === 0) {
                const now = Date.now();
                const timeDiff = now - lastCvsDownTime;
                const distDiff = Math.hypot(e.clientX - lastCvsDownX, e.clientY - lastCvsDownY);
                if (timeDiff > 40 && timeDiff < 450 && distDiff < 30) {
                    const hit3DEl = check3DHit(e.clientX, e.clientY);
                    if (hit3DEl) {
                        setActiveElement(hit3DEl);
                        setSelected(true, { silent: true, openPanel: true });
                        showStudioPanel();
                        lastCvsDownTime = 0;
                        isPointerDown = false;
                        e.stopPropagation();
                        e.preventDefault();
                        return;
                    }
                    const isCanvasZoomed = typeof window.pinchScale !== 'undefined' && 
                        (window.pinchScale !== 1 || window.pinchPanX !== 0 || window.pinchPanY !== 0);
                    if (isCanvasZoomed && typeof window.resetCanvasZoom === 'function') {
                        lastCvsDownTime = 0;
                        isPointerDown = false;
                        window.resetCanvasZoom(true);
                        e.stopPropagation();
                        e.preventDefault();
                        return;
                    }
                }
                lastCvsDownTime = now;
                lastCvsDownX = e.clientX;
                lastCvsDownY = e.clientY;
            }

            if (window.spaceBarPressed || (e.type === 'pointerdown' && e.button === 1)) return; // Space veya orta tık tuval pan'e aittir
            const exactHitEl = check3DHit(e.clientX, e.clientY);
            const under2DPre = exactHitEl ? null : findVisible2DAtPoint(e.clientX, e.clientY);
            const hitEl = exactHitEl;
            const isRotateModifier = (e.altKey || e.shiftKey);
            if (!hitEl && !isRotateModifier) {
                // 🎯 3D hit yoksa arkadaki görünür 2D ögeyi kontrol et (ör. .tb-image-frame, .custom-text-el)
                const target2D = under2DPre || findVisible2DAtPoint(e.clientX, e.clientY);
                if (target2D) {
                    const has3D = state.selected || (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function' && window.ThreeDGrouping.getSelected3DElements().length > 0);
                    if (is2DElementAlreadySelected(target2D) && has3D) {
                        // 🌟 Karma çoklu seçim korunarak sürüklemeyi başlat
                        const sel3D = (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') ? window.ThreeDGrouping.getSelected3DElements() : [];
                        const act = getActiveElement();
                        if ((!act || act.locked) && sel3D.length > 0) {
                            const unlocked = sel3D.find(m => m && !m.locked);
                            if (unlocked) setActiveElement(unlocked);
                        }
                        beginHybridCanvasDrag(e);
                        e.stopPropagation();
                        e.preventDefault();
                        return;
                    }
                    handoffPointerTo2D(e, target2D);
                    return;
                }
                // Boş alana tıklandı: 3D seçimini, çoklu seçimi ve tutamaçları bırak, görsel serbest kalsın!
                setSelected(false, { silent: true });
                if (gridHelper) gridHelper.visible = false;
                requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.clearSelection === 'function') {
                    window.ThreeDGrouping.clearSelection();
                }
                if (typeof deselectAll === 'function') deselectAll();
                return;
            }

            if (hitEl) {
                const isMultiKey = !!(e && (e.ctrlKey || e.shiftKey || e.metaKey));
                const currentMulti = (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function')
                    ? window.ThreeDGrouping.getSelected3DElements()
                    : [];
                const has2DSelection = Array.isArray(window.selectedElements) && window.selectedElements.length > 0;
                const isHitInMulti = currentMulti.some(m => m && String(m.id) === String(hitEl.id));
                const keep2D = isMultiKey || (isHitInMulti && (currentMulti.length > 1 || has2DSelection)) || (state.selected && getActiveElement() === hitEl && has2DSelection);

                const prevActiveEl = state.selected ? getActiveElement() : null;
                let toggledOffHit = false;
                if (isMultiKey) {
                    if (window.ThreeDGrouping) {
                        if (currentMulti.length === 0 && prevActiveEl && String(prevActiveEl.id) !== String(hitEl.id) && typeof window.ThreeDGrouping.setSelected3DElements === 'function') {
                            window.ThreeDGrouping.setSelected3DElements([prevActiveEl, hitEl], { keep2DSelection: keep2D });
                        } else if (typeof window.ThreeDGrouping.toggleSelect3DElement === 'function') {
                            window.ThreeDGrouping.toggleSelect3DElement(hitEl, { keep2DSelection: keep2D });
                            const afterMulti = window.ThreeDGrouping.getSelected3DElements();
                            toggledOffHit = !afterMulti.some(m => m && String(m.id) === String(hitEl.id));
                        }
                    }
                } else if (!hitEl.groupId && !isHitInMulti) {
                    if (window.ThreeDGrouping && typeof window.ThreeDGrouping.clearSelection === 'function') {
                        window.ThreeDGrouping.clearSelection();
                    }
                }
                if (hitEl.groupId && !isMultiKey) {
                    const groupMembers = elements.filter(e => e.groupId === hitEl.groupId);
                    if (groupMembers.length > 1 && window.ThreeDGrouping && typeof window.ThreeDGrouping.setSelected3DElements === 'function') {
                        window.ThreeDGrouping.setSelected3DElements(groupMembers);
                    }
                }
                if (toggledOffHit) {
                    const remaining = (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function')
                        ? window.ThreeDGrouping.getSelected3DElements() : [];
                    if (remaining.length > 0) {
                        setActiveElement(remaining[remaining.length - 1]);
                        setSelected(true, { silent: true, keep2DSelection: keep2D });
                    } else {
                        setSelected(false, { silent: true });
                    }
                    updateDock3DControlsState();
                    e.stopPropagation();
                    e.preventDefault();
                    return;
                }
                const isGroupAll = (state.groupEditMode === 'all');
                const targetEl = (isGroupAll && hitEl.attachedTo ? elements.find(e => e.id === hitEl.attachedTo) : null) || hitEl;
                if (targetEl.id !== activeElementId) {
                    setActiveElement(targetEl);
                }
                // Mevcut Gizmo açık/kapalı tercihini koruyarak seçimi tazele
                setSelected(true, { silent: true, keep2DSelection: keep2D });
                updateDock3DControlsState();
            }

            if (hitEl && hitEl.locked && !isRotateModifier) {
                showGizmoHud('🔒 3D Öge Kilitli', e.clientX, e.clientY);
                e.stopPropagation();
                e.preventDefault();
                return;
            }

            isPointerDown = true;
            hasMoved = false;
            dragStart.x = e.clientX;
            dragStart.y = e.clientY;
            rawDragPos.x = (state.posX || 0);
            rawDragPos.y = (state.posY || 0);
            dragMode = isRotateModifier ? 'rotate' : 'move';
            cvs.style.cursor = 'default';
            cvs.setPointerCapture(e.pointerId);
            if (dragMode === 'move') {
                initHybrid2DDragStart();
                showGizmoHud(`📍 Konum: X: ${Math.round(state.posX)}, Y: ${Math.round(state.posY)}`, e.clientX, e.clientY);
            }
            e.stopPropagation();
            e.preventDefault();
        });

        cvs.addEventListener('pointermove', (e) => {
            if (!state.active || !state.selected || state.cornerPinActive) return;

            if (!isPointerDown) {
                // Boşta gezinirken ağır raycasting hesaplamasını atla (120 FPS akıcı tuval)
                cvs.style.cursor = 'default';
                return;
            }

            const screenDx = e.clientX - dragStart.x;
            const screenDy = e.clientY - dragStart.y;
            if (screenDx !== 0 || screenDy !== 0) hasMoved = true;
            dragStart.x = e.clientX;
            dragStart.y = e.clientY;

            if (dragMode === 'rotate') {
                const deltaYaw = Math.round(screenDx * 0.5);
                const deltaPitch = Math.round(-screenDy * 0.5);
                state.planeYaw = Math.round((state.planeYaw + deltaYaw) % 360);
                state.planePitch = Math.max(-90, Math.min(90, Math.round(state.planePitch + deltaPitch)));
                updatePlaneTransform();
                showGizmoHud(`🔄 Yatay: ${state.planeYaw}°, Eğim: ${state.planePitch}°`, e.clientX, e.clientY);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function') {
                    window.ThreeDGrouping.propagateRotationDelta(getActiveElement(), deltaYaw, deltaPitch, 0, 'plane');
                } else if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
            } else {
                // 🎯 3D Perspektif Eksen İzdüşümleriyle Doğal Taşıma
                const sf = (typeof window.getGlobalScale === 'function') ? window.getGlobalScale() : ((typeof window.scaleFactor === 'number' && window.scaleFactor > 0) ? window.scaleFactor : 1.0);
                const dx = screenDx / sf;
                const dy = screenDy / sf;
                const projX = dx * axisScreenDirs.x.x + dy * axisScreenDirs.x.y;
                const projY = dx * axisScreenDirs.y.x + dy * axisScreenDirs.y.y;
                const deltaPosX = projX / Math.max(0.001, axisPixelsPerUnit.x);
                const deltaPosY = projY / Math.max(0.001, axisPixelsPerUnit.y);
                rawDragPos.x += deltaPosX;
                rawDragPos.y += deltaPosY;

                // 🧲 Akıllı Manyetik Hizalama (Smart Guides)
                if (window.isSmartGuidesEnabled && window.SmartGuides && typeof window.SmartGuides.snap === 'function') {
                    const { w: cw, h: ch } = window.SmartGuides.getCanvasDimensions();
                    const dims = getElementEstimatedDimensions(getActiveElement());
                    const curW = dims.w;
                    const curH = dims.h;
                    const unSnappedLeft = (cw / 2 + rawDragPos.x) - curW / 2;
                    const unSnappedTop = (ch / 2 - rawDragPos.y) - curH / 2;
                    const snapped = window.SmartGuides.snap({ is3D: true, activeElementId }, unSnappedLeft, unSnappedTop, curW, curH);
                    state.posX = Math.round((snapped.left + curW / 2) - cw / 2);
                    state.posY = Math.round(-((snapped.top + curH / 2) - ch / 2));
                } else {
                    state.posX = Math.round(rawDragPos.x);
                    state.posY = Math.round(rawDragPos.y);
                    if (window.SmartGuides) window.SmartGuides.clear();
                }

                const actElCanvas = getActiveElement();
                if (actElCanvas) {
                    actElCanvas.posX = state.posX;
                    actElCanvas.posY = state.posY;
                }
                updatePlaneTransform(actElCanvas);
                showGizmoHud(`📍 Konum: X: ${Math.round(state.posX)}, Y: ${Math.round(state.posY)}`, e.clientX, e.clientY);

                // 🌟 Çoklu seçim veya Grup içindeki kardeşlere delta aktarımı (Birlikte Hareket)
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateDragDelta === 'function') {
                    window.ThreeDGrouping.propagateDragDelta(getActiveElement(), deltaPosX, deltaPosY);
                } else if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }

                // 🌟 Karma Seçim: 3D taşınırken seçili 2D ögeleri de birlikte taşı
                if (Array.isArray(window.selectedElements) && window.selectedElements.length > 0) {
                    const sf = (typeof window.getGlobalScale === 'function') ? window.getGlobalScale() : 1.0;
                    const dx2d = screenDx / sf;
                    const dy2d = screenDy / sf;
                    moveHybrid2DElements(dx2d, dy2d);
                }
            }
            notifyExternalUpdates(false);
            requestRender();
        });

        const onPointerUp = (e) => {
            if (!isPointerDown) return;
            isPointerDown = false;
            if (window.SmartGuides && typeof window.SmartGuides.clear === 'function') {
                window.SmartGuides.clear();
            }
            if (dragMode === 'move') {
                finishHybrid2DDrag();
            }
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
                const multi = window.ThreeDGrouping.getSelected3DElements();
                if (multi && multi.length > 1) {
                    multi.forEach(m => {
                        if (m) {
                            if (typeof m.posX === 'number') m.posX = Math.round(m.posX);
                            if (typeof m.posY === 'number') m.posY = Math.round(m.posY);
                        }
                    });
                }
            }
            hideGizmoHud();
            try { cvs.releasePointerCapture(e.pointerId); } catch(ex){}
            cvs.style.cursor = 'default';
            syncControlsUI();
            notifyExternalUpdates(true);
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                window.ThreeDGrouping.updateSelectionVisuals();
            }
            if (Array.isArray(window.selectedElements) && window.selectedElements.length > 0 && typeof window.saveState === 'function') {
                window.saveState();
            }
            if (hasMoved && typeof window.recordHistory === 'function') {
                window.recordHistory(dragMode === 'rotate' ? '3D Öge Döndürüldü' : '3D Öge Taşındı', true);
            }
            hasMoved = false;
        };

        cvs.addEventListener('pointerup', onPointerUp);
        cvs.addEventListener('pointercancel', onPointerUp);

        cvs.addEventListener('contextmenu', (e) => {
            if (!state.active) return;
            if (e.target.closest && e.target.closest('.callout-wrap, .callout-item, .co-neon-block, .canvas-icon, .draggable, .added-icon, .cvi-item, .editable-draw, .canvas-el, .cvi-badge-box, [data-layer-uid]')) {
                return;
            }

            // 🎯 Çoklu 3D seçim varsa doğrudan çoklu 3D menüsünü aç
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
                const multi = window.ThreeDGrouping.getSelected3DElements();
                if (multi.length > 1) {
                    const hitEl = check3DHit(e.clientX, e.clientY);
                    if (!hitEl || multi.some(m => m.id === hitEl.id)) {
                        e.preventDefault();
                        e.stopPropagation();
                        window.ThreeDGrouping.openMulti3DContextMenu(e.clientX, e.clientY);
                        return;
                    } else {
                        window.ThreeDGrouping.clearSelection();
                    }
                }
            }

            const hitEl = check3DHit(e.clientX, e.clientY);
            if (hitEl) {
                e.preventDefault();
                e.stopPropagation();
                if (hitEl !== getActiveElement()) {
                    setActiveElement(hitEl);
                    setSelected(true);
                }
                open3DElementContextMenu(hitEl, e.clientX, e.clientY);
            }
        });

        cvs.addEventListener('wheel', (e) => {
            if (!state.active || !state.selected) return;
            if (e.ctrlKey || window.spaceBarPressed) return;
            if (window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive()) return;
            if (window.CloneStamp && window.CloneStamp.isActive) return;
            if (window.PhotoMasksManager && window.PhotoMasksManager.isGuidesVisible) return;
            if (typeof window.handleSelectedElementsWheel === 'function') {
                if (window.handleSelectedElementsWheel(e)) return;
            }
            const activeEl = getActiveElement();
            if (activeEl && activeEl.locked) return;
            e.preventDefault();
            e.stopPropagation();
            const delta = e.deltaY > 0 ? -0.05 : 0.05;
            const oldScale = state.planeScale || 1.0;
            state.planeScale = Math.max(0.2, Math.min(3.5, parseFloat((state.planeScale + delta).toFixed(2))));
            if (Math.abs(state.planeScale - oldScale) > 0.001 && window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateScaleDelta === 'function') {
                window.ThreeDGrouping.propagateScaleDelta(getActiveElement(), state.planeScale, oldScale);
            }
            updatePlaneTransform();
            syncControlsUI();
            notifyExternalUpdates();
            requestRender();
        }, { passive: false });

        cvs.addEventListener('dblclick', (e) => {
            if (e.button !== 0) return;
            const hitEl = check3DHit(e.clientX, e.clientY);
            if (hitEl) {
                setActiveElement(hitEl);
                setSelected(true, { silent: true, openPanel: true });
                showStudioPanel();
                e.stopPropagation();
                e.preventDefault();
                return;
            }
            const under2D = findVisible2DAtPoint(e.clientX, e.clientY);
            if (under2D) {
                setSelected(false, { silent: true });
                if (gridHelper) gridHelper.visible = false;
                requestRender();
                try {
                    const realTarget = document.elementFromPoint(e.clientX, e.clientY) || under2D;
                    if (realTarget && realTarget !== cvs && typeof realTarget.dispatchEvent === 'function') {
                        realTarget.dispatchEvent(new MouseEvent('dblclick', {
                            bubbles: true,
                            cancelable: true,
                            clientX: e.clientX,
                            clientY: e.clientY,
                            button: 0
                        }));
                    }
                } catch (err) {}
                e.stopPropagation();
                e.preventDefault();
            }
        });

        // 🎯 Seçili 3D/2D Karma Hit ve Ortak Sürükleme Yardımcıları
        function getSelected3DHitInBounds(clientX, clientY) {
            const multiSel = (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function')
                ? window.ThreeDGrouping.getSelected3DElements()
                : [];
            const active3D = getActiveElement();
            if (!state.selected && multiSel.length === 0) return null;

            const selectedIds = new Set();
            multiSel.forEach(m => { if (m && m.id !== undefined) selectedIds.add(String(m.id)); });
            if (state.selected && active3D && active3D.id !== undefined) selectedIds.add(String(active3D.id));
            if (selectedIds.size === 0) return null;

            const boundsList = getElementsScreenBounds();
            let bestEl = null;
            let bestArea = Infinity;
            boundsList.forEach(item => {
                if (!item || !item.el || item.el.visible === false || !selectedIds.has(String(item.el.id))) return;
                const r = item.rect;
                if (!r) return;
                if (clientX >= r.left - 4 && clientX <= r.right + 4 && clientY >= r.top - 4 && clientY <= r.bottom + 4) {
                    const area = Math.max(1, (r.right - r.left) * (r.bottom - r.top));
                    if (area < bestArea) {
                        bestArea = area;
                        bestEl = item.el;
                    }
                }
            });
            return bestEl;
        }

        function findVisible2DAtPoint(clientX, clientY) {
            try {
                const elementsAtPoint = document.elementsFromPoint(clientX, clientY);
                if (!elementsAtPoint) return null;
                for (const node of elementsAtPoint) {
                    if (!node || node === cvs || (node.closest && node.closest('#three-d-layer, #threeDCanvas'))) continue;
                    const c = node.closest && node.closest('.callout-wrap, .callout-item, .co-neon-block, .neon-text-el, .canvas-icon, .draggable, .added-icon, .svg-icon, .icon-wrapper, .cvi-item, .editable-draw, .canvas-el, .cvi-badge-box, .tb-image-frame, [data-layer-uid]');
                    if (c) {
                        const style = window.getComputedStyle(c);
                        if (style && style.display !== 'none' && style.visibility !== 'hidden') {
                            return c;
                        }
                    }
                }
            } catch (ex) {}
            return null;
        }

        function is2DElementAlreadySelected(el2d) {
            if (!el2d) return false;
            if (el2d.classList && el2d.classList.contains('el-selected')) return true;
            return Array.isArray(window.selectedElements) && window.selectedElements.some(s =>
                s === el2d || (s && s.contains && (s.contains(el2d) || el2d.contains(s)))
            );
        }

        function beginHybridCanvasDrag(e, hudText) {
            const actEl = getActiveElement();
            if (!state.selected && actEl) {
                setSelected(true, { silent: true, keep2DSelection: true });
            }
            isPointerDown = true;
            hasMoved = false;
            dragStart.x = e.clientX;
            dragStart.y = e.clientY;
            rawDragPos.x = (actEl && typeof actEl.posX === 'number') ? actEl.posX : (state.posX || 0);
            rawDragPos.y = (actEl && typeof actEl.posY === 'number') ? actEl.posY : (state.posY || 0);
            state.posX = rawDragPos.x;
            state.posY = rawDragPos.y;
            dragMode = 'move';
            window._isThreeDDragging = true;
            initHybrid2DDragStart();
            cvs.style.cursor = 'default';
            try { cvs.setPointerCapture(e.pointerId); } catch (ex) {}
            if (hudText) {
                showGizmoHud(hudText, e.clientX, e.clientY);
            }
        }

        function handoffPointerTo2D(e, target2D) {
            if (!target2D) return;
            if (state.selected) {
                setSelected(false, { silent: true });
                if (gridHelper) gridHelper.visible = false;
                requestRender();
            }
            if (!e.ctrlKey && !e.shiftKey && window.ThreeDGrouping && typeof window.ThreeDGrouping.clearSelection === 'function') {
                window.ThreeDGrouping.clearSelection();
            }
            if (typeof selectElement === 'function') {
                selectElement(target2D, !!(e.ctrlKey || e.shiftKey));
            }
            if (window.TextProTools && typeof window.TextProTools.syncFromElement === 'function') {
                window.TextProTools.syncFromElement(target2D);
            }
            e.stopPropagation();
            e.preventDefault();
            try {
                const realTarget = document.elementFromPoint(e.clientX, e.clientY) || target2D;
                if (realTarget && realTarget !== cvs && typeof realTarget.dispatchEvent === 'function') {
                    realTarget.dispatchEvent(new MouseEvent('mousedown', {
                        bubbles: true,
                        cancelable: true,
                        clientX: e.clientX,
                        clientY: e.clientY,
                        button: e.button || 0,
                        buttons: 1,
                        ctrlKey: !!e.ctrlKey,
                        shiftKey: !!e.shiftKey,
                        altKey: !!e.altKey
                    }));
                }
            } catch (err) {}
        }

        // 🎯 Tuval Konteyneri Dinleyicileri (Seçim kapalıyken tıklamayla doğrudan seçme & Hover cursor)
        const container = document.getElementById('canvas-container');
        if (container && !container._threeDContainerEventsAttached) {
            container._threeDContainerEventsAttached = true;

            // 🎯 Sağ tık: 2D ögelere öncelik ver, 3D ögeye veya gizmoya tıklandıysa 3D menüyü aç
            container.addEventListener('contextmenu', (e) => {
                if (!state.active) return;
                // Form alanları hariç
                if (e.target.closest && e.target.closest('input:not([type="button"]):not([type="submit"]):not([type="range"]), textarea, [contenteditable="true"]')) {
                    return;
                }
                // 2D Elemana tıklandıysa (Callout, İkon, Yazı, Çizim vb.) capture'da engelleme, 2D menünün açılmasına izin ver!
                if (e.target.closest && e.target.closest('.callout-wrap, .callout-item, .co-neon-block, .canvas-icon, .draggable, .added-icon, .cvi-item, .editable-draw, .canvas-el, .cvi-badge-box, .tb-image-frame, [data-layer-uid]')) {
                    return;
                }
                const hit3DCtx = check3DHit(e.clientX, e.clientY);

                // 🌟 ÇOKLU SEÇİM KONTROLÜ: 2+ 3D öge seçiliyse ve tıklama seçili öge üzerindeyse veya boş tuvaldeyse çoklu menüyü aç
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
                    const multi = window.ThreeDGrouping.getSelected3DElements();
                    if (multi.length > 1) {
                        if (!hit3DCtx || multi.some(m => m && m.id === hit3DCtx.id)) {
                            e.preventDefault();
                            e.stopPropagation();
                            window.ThreeDGrouping.openMulti3DContextMenu(e.clientX, e.clientY);
                            return;
                        } else {
                            window.ThreeDGrouping.clearSelection();
                        }
                    }
                }

                if (!hit3DCtx) {
                    const under2D = findVisible2DAtPoint(e.clientX, e.clientY);
                    if (under2D && typeof window.openObjectContextMenu === 'function') {
                        e.preventDefault();
                        e.stopPropagation();
                        const isFrame = under2D.classList && under2D.classList.contains('tb-image-frame');
                        if (isFrame && window.TemplateBuilder) {
                            window.TemplateBuilder.selectedFrame = under2D;
                            if (typeof window.TemplateBuilder.syncSettingsPanelWithFrame === 'function') {
                                window.TemplateBuilder.syncSettingsPanelWithFrame(under2D);
                            }
                        }
                        window.openObjectContextMenu(under2D, !isFrame, e.clientX, e.clientY);
                        return;
                    }
                }

                const hitEl = check3DHit(e.clientX, e.clientY);
                const isGizmo = e.target.closest && e.target.closest('.three-d-gizmo-tip, .three-d-gizmo-dot, .three-d-gizmo-sun, .three-d-gizmo-hit-line, .three-d-gizmo-arc, .three-d-pin-node');
                if (hitEl || isGizmo) {
                    e.preventDefault();
                    e.stopPropagation();
                    const targetEl = hitEl || getActiveElement() || (elements.length > 0 ? elements[elements.length - 1] : null);
                    if (targetEl) {
                        if (targetEl !== getActiveElement()) {
                            setActiveElement(targetEl);
                            setSelected(true);
                        }
                        open3DElementContextMenu(targetEl, e.clientX, e.clientY);
                    }
                }
            }, true);

            // Capture phase: 3D öge seçili değilken tıklanırsa seç ve hemen taşımaya başla;
            // 3D öge seçiliyken de boş alana tıklanırsa seçimi ve ızgarayı (grid) hemen kapat!
            container.addEventListener('pointerdown', (e) => {
                if (!state.active) return;
                if (e.button !== 0) return; // Yalnızca sol tık
                if (window.spaceBarPressed) return;

                // Panel, gizmo, serbest köşe, dock kontrolleri veya popover tıklamalarına dokunma
                if (e.target && e.target.closest && e.target.closest('#threeDStudioPanel, .three-d-panel, #threeDGizmoOverlay, #threeDCornerPinOverlay, .three-d-pin-node, #freeCornerWarpOverlay, .free-corner-overlay, .free-corner-dot, #threeDCanvasBadge, #threeDDockControls, .dock-3d-controls, #canvasBottomDock, .canvas-bottom-dock, #dockFormatPopover, .dock-btn, .three-d-context-menu, #dock3DStepperPopover')) {
                    return;
                }

                // 2D öğeye doğrudan tıklandıysa (ör. #three-d-layer üstündeki 2D katman)
                const is2DTarget = e.target && e.target.closest && e.target.closest('.callout-wrap, .callout-item, .co-neon-block, .neon-text-el, .canvas-icon, .draggable, .added-icon, .svg-icon, .icon-wrapper, .cvi-item, .editable-draw, .canvas-el, .cvi-badge-box, .tb-image-frame, [data-layer-uid]');
                if (is2DTarget) {
                    const has3D = state.selected || (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function' && window.ThreeDGrouping.getSelected3DElements().length > 0);
                    const isMultiKey = e.ctrlKey || e.shiftKey;
                    if ((is2DElementAlreadySelected(is2DTarget) || isMultiKey) && has3D) {
                        return;
                    }

                    if (state.selected) {
                        setSelected(false, { silent: true });
                        if (gridHelper) gridHelper.visible = false;
                        requestRender();
                    }
                    if (!isMultiKey && window.ThreeDGrouping && typeof window.ThreeDGrouping.clearSelection === 'function') {
                        window.ThreeDGrouping.clearSelection();
                    }
                    return;
                }

                const exactHitEl = check3DHit(e.clientX, e.clientY);
                const under2DPre = exactHitEl ? null : findVisible2DAtPoint(e.clientX, e.clientY);
                const hitEl = exactHitEl;
                if (hitEl) {
                    const isMultiKey = !!(e && (e.ctrlKey || e.shiftKey || e.metaKey));
                    const currentMulti = (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function')
                        ? window.ThreeDGrouping.getSelected3DElements()
                        : [];
                    const has2DSelection = Array.isArray(window.selectedElements) && window.selectedElements.length > 0;
                    const isHitInMulti = currentMulti.some(m => m && String(m.id) === String(hitEl.id));
                    const keep2D = isMultiKey || (isHitInMulti && (currentMulti.length > 1 || has2DSelection)) || (state.selected && getActiveElement() === hitEl && has2DSelection);

                    if (isMultiKey || !state.selected || getActiveElement() !== hitEl || isHitInMulti) {
                        e.stopPropagation();
                        e.preventDefault();
                        const prevActiveEl = state.selected ? getActiveElement() : null;
                        let toggledOffHit = false;
                        if (isMultiKey) {
                            if (window.ThreeDGrouping) {
                                if (currentMulti.length === 0 && prevActiveEl && String(prevActiveEl.id) !== String(hitEl.id) && typeof window.ThreeDGrouping.setSelected3DElements === 'function') {
                                    window.ThreeDGrouping.setSelected3DElements([prevActiveEl, hitEl], { keep2DSelection: keep2D });
                                } else if (typeof window.ThreeDGrouping.toggleSelect3DElement === 'function') {
                                    window.ThreeDGrouping.toggleSelect3DElement(hitEl, { keep2DSelection: keep2D });
                                    const afterMulti = window.ThreeDGrouping.getSelected3DElements();
                                    toggledOffHit = !afterMulti.some(m => m && String(m.id) === String(hitEl.id));
                                }
                            }
                        } else if (!hitEl.groupId && !isHitInMulti) {
                            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.clearSelection === 'function') {
                                window.ThreeDGrouping.clearSelection();
                            }
                        }
                        if (hitEl.groupId && !isMultiKey) {
                            const groupMembers = elements.filter(e => e.groupId === hitEl.groupId);
                            if (groupMembers.length > 1 && window.ThreeDGrouping && typeof window.ThreeDGrouping.setSelected3DElements === 'function') {
                                window.ThreeDGrouping.setSelected3DElements(groupMembers);
                            }
                        }
                        if (toggledOffHit) {
                            const remaining = (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function')
                                ? window.ThreeDGrouping.getSelected3DElements() : [];
                            if (remaining.length > 0) {
                                setActiveElement(remaining[remaining.length - 1]);
                                setSelected(true, { autoLockPhoto: true, keep2DSelection: keep2D });
                            } else {
                                setSelected(false, { silent: true });
                            }
                            return;
                        }
                        setActiveElement(hitEl);
                        setSelected(true, { autoLockPhoto: true, keep2DSelection: keep2D });
                        if (!hitEl.locked && !isMultiKey) {
                            beginHybridCanvasDrag(e, `📍 Konum: X: ${Math.round(state.posX)}, Y: ${Math.round(state.posY)}`);
                        } else if (hitEl.locked) {
                            showGizmoHud('🔒 3D Öge Kilitli', e.clientX, e.clientY);
                        }
                    } else if (!hitEl.locked) {
                        window._isThreeDDragging = true;
                    }
                    return;
                }

                // 🎯 3D hit yoksa, #threeDCanvas altındaki 2D ögeyi kontrol et (ör. .tb-image-frame z-index: 50 < 54)
                const target2D = under2DPre || findVisible2DAtPoint(e.clientX, e.clientY);
                if (target2D) {
                    const currentMulti = (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function')
                        ? window.ThreeDGrouping.getSelected3DElements()
                        : [];
                    const has3D = state.selected || currentMulti.length > 0;
                    if (is2DElementAlreadySelected(target2D) && has3D) {
                        const act = getActiveElement();
                        if ((!act || act.locked) && currentMulti.length > 0) {
                            const unlocked = currentMulti.find(m => m && !m.locked);
                            if (unlocked) setActiveElement(unlocked);
                        }
                        beginHybridCanvasDrag(e);
                        e.stopPropagation();
                        e.preventDefault();
                        return;
                    }
                    handoffPointerTo2D(e, target2D);
                    return;
                }

                if ((state.selected || (window.ThreeDGrouping && window.ThreeDGrouping.getSelected3DElements && window.ThreeDGrouping.getSelected3DElements().length > 0)) && !e.altKey && !e.shiftKey && !e.ctrlKey) {
                    // 🎯 Boş alana tıklandı: 3D seçimini ve referans ızgarasını (grid) hemen kapat!
                    setSelected(false, { silent: true });
                    if (gridHelper) gridHelper.visible = false;
                    requestRender();
                    if (window.ThreeDGrouping && typeof window.ThreeDGrouping.clearSelection === 'function') {
                        window.ThreeDGrouping.clearSelection();
                    }
                    if (typeof deselectAll === 'function') deselectAll();
                }
            }, true);

            if (!window._threeDGlobalPointerUpGuardAttached) {
                window._threeDGlobalPointerUpGuardAttached = true;
                window.addEventListener('pointerup', () => {
                    if (window._isThreeDDragging) {
                        window._isThreeDDragging = false;
                        window._justFinishedThreeDDragUntil = Date.now() + 300;
                    }
                }, true);
            }

            // 🎯 Tuval konteynerinde 3D ögeye çift tıklandığında paneli aç
            container.addEventListener('dblclick', (e) => {
                if (e.button !== 0) return;
                const hitEl = check3DHit(e.clientX, e.clientY);
                if (hitEl) {
                    setActiveElement(hitEl);
                    setSelected(true, { silent: true, openPanel: true });
                    showStudioPanel();
                    e.stopPropagation();
                    e.preventDefault();
                }
            });

            // Hover imleci (Üzerine gelindiğinde standart Windows oku)
            let lastCheckTime = 0;
            container.addEventListener('pointermove', (e) => {
                if (!state.active || state.selected) return;
                const now = Date.now();
                if (now - lastCheckTime < 60) return;
                lastCheckTime = now;

                if (check3DHit(e.clientX, e.clientY)) {
                    container.style.cursor = 'default';
                } else if (container.style.cursor === 'pointer' || container.style.cursor === 'grab') {
                    container.style.cursor = '';
                }
            });
        }

        // ⌨️ Klavye Kısayolları (3 ve ESC)
        if (!window._threeDKeyEventsAttached) {
            window._threeDKeyEventsAttached = true;
            window.addEventListener('keydown', (e) => {
                // Metin kutusu veya form elemanındayken kısayolları engelle
                const tag = (document.activeElement && document.activeElement.tagName) ? document.activeElement.tagName.toUpperCase() : '';
                if (tag === 'INPUT' || tag === 'TEXTAREA' || (document.activeElement && document.activeElement.isContentEditable)) {
                    return;
                }

                if (e.key === '3' || e.code === 'Digit3' || e.code === 'Numpad3') {
                    if (state.active) {
                        e.preventDefault();
                        toggleSelection();
                    }
                } else if (e.key === 'Escape') {
                    if (state.active && state.selected) {
                        setSelected(false);
                    }
                } else if ((e.key === 'Delete' || e.key === 'Backspace') && state.active && state.selected) {
                    const tag = (document.activeElement && document.activeElement.tagName) ? document.activeElement.tagName.toUpperCase() : '';
                    if (tag === 'INPUT' || tag === 'TEXTAREA' || (document.activeElement && document.activeElement.isContentEditable)) {
                        return;
                    }
                    if (document.querySelector('.swal2-container, #cropModal[style*="flex"], #satelliteMapModal.active, #satelliteMapModal[style*="flex"], #omniSearchModal.active, #recentToolsModal.active, .sat-modal-overlay[style*="flex"]')) {
                        return;
                    }
                    e.preventDefault();
                    if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function' && window.ThreeDGrouping.getSelected3DElements().length > 1) {
                        window.ThreeDGrouping.deleteSelectedElements();
                    } else if (typeof window.deleteSelected === 'function') {
                        window.deleteSelected();
                    } else {
                        delete3DElement();
                    }
                }
            });
        }

        // 🎯 Tuval dışı boş alana (preview-area veya workArea) tıklandığında seçimi ve paneli kapat
        const previewArea = document.getElementById('preview-area') || document.getElementById('workArea');
        if (previewArea && !previewArea._threeDPreviewAreaEventsAttached) {
            previewArea._threeDPreviewAreaEventsAttached = true;
            previewArea.addEventListener('pointerdown', (e) => {
                if (!state.active || !state.selected) return;
                if (e.button !== 0) return;
                // Panel, gizmo, dock kontrolleri, tuval içi veya popover tıklamalarını koru
                if (e.target.closest('#canvas-container, #threeDStudioPanel, .three-d-panel, #threeDGizmoOverlay, #threeDCornerPinOverlay, #threeDCanvasBadge, #threeDDockControls, .dock-3d-controls, #canvasBottomDock, .canvas-bottom-dock, #dockFormatPopover, .dock-btn, #dock3DStepperPopover, .three-d-context-menu')) {
                    return;
                }
                const hitEl = check3DHit(e.clientX, e.clientY);
                if (!hitEl) {
                    setSelected(false, { silent: true });
                    if (gridHelper) gridHelper.visible = false;
                    requestRender();
                }
            });
        }

        // 🎯 Sol menüde farklı bir sekmeye tıklandığında seçimi ve 3D paneli kapat
        const mainTabs = document.getElementById('mainTabs');
        if (mainTabs && !mainTabs._threeDTabsEventsAttached) {
            mainTabs._threeDTabsEventsAttached = true;
            mainTabs.addEventListener('click', (e) => {
                const btn = e.target.closest('.tab-btn');
                if (btn && !btn.classList.contains('active') && state.active && state.selected) {
                    setSelected(false);
                }
            });
        }

        // 🎯 Pencere yeniden boyutlandırıldığında paneli sol panel üzerinde tut
        if (!window._threeDResizePositionAttached) {
            window._threeDResizePositionAttached = true;
            window.addEventListener('resize', () => {
                const p = document.getElementById('threeDStudioPanel');
                if (p && p.style.display !== 'none') {
                    if (!p._hasBeenManuallyDragged) {
                        positionStudioPanelOverLeftPanel(p);
                    } else {
                        const rect = p.getBoundingClientRect();
                        const maxLeft = Math.max(10, window.innerWidth - p.offsetWidth - 10);
                        const maxTop = Math.max(10, window.innerHeight - p.offsetHeight - 14);
                        p.style.left = Math.min(Math.max(10, rect.left), maxLeft) + 'px';
                        p.style.top = Math.min(Math.max(10, rect.top), maxTop) + 'px';
                        p.style.maxHeight = Math.max(200, window.innerHeight - parseInt(p.style.top, 10) - 14) + 'px';
                    }
                }
            });
        }
    }

    /**
     * 9. Hazır Perspektif Şablonları (Presets)
     */
    function applyPreset(presetKey) {
        const activeEl = getActiveElement();
        const isSelfRot = isSelfPivotedElement(activeEl);
        switch (presetKey) {
            case 'ground':
                if (isSelfRot) {
                    state.planePitch = 0;
                    state.planeYaw = 0;
                    state.planeRoll = 0;
                    state.itemPitch = -65;
                    state.planeLocalRot = 15;
                    state.itemRoll = 0;
                } else {
                    state.planePitch = -65;
                    state.planeYaw = 15;
                    state.planeRoll = 0;
                    state.planeLocalRot = 0;
                    state.itemPitch = 0;
                    state.itemRoll = 0;
                    state.orientation = 'flat';
                }
                break;
            case 'straight':
            default:
                state.planePitch = 0;
                state.planeYaw = 0;
                state.planeRoll = 0;
                state.planeLocalRot = 0;
                state.itemPitch = 0;
                state.itemRoll = 0;
                break;
        }

        const targets = expandWithGroupTargets(getMultiSelected3DTargets());
        if (activeEl && !targets.includes(activeEl)) targets.push(activeEl);
        if (state.groupEditMode === 'all' && activeEl && activeEl.attachedTo) {
            const baseEl = elements.find(b => b.id === activeEl.attachedTo);
            if (baseEl && !targets.includes(baseEl)) targets.push(baseEl);
        }

        targets.forEach(t => {
            if (!t) return;
            const selfRotT = isSelfPivotedElement(t);
            if (presetKey === 'ground' && selfRotT) {
                t.planePitch = 0;
                t.planeYaw = 0;
                t.planeRoll = 0;
                t.itemPitch = -65;
                t.planeLocalRot = 15;
                t.itemRoll = 0;
            } else {
                t.planePitch = state.planePitch;
                t.planeYaw = state.planeYaw;
                t.planeRoll = state.planeRoll;
                t.planeLocalRot = state.planeLocalRot;
                t.itemPitch = state.itemPitch;
                t.itemRoll = state.itemRoll;
                if (presetKey === 'ground') t.orientation = 'flat';
            }
            // Gizmo kuaterniyonunu sıfırla ki preset/sıfırlama hemen sahneye yansısın
            t.contentQuat = null;
            t._gizmoAngles = null;
            updatePlaneTransform(t);
            updateContentTransform(t);
        });

        updateGizmoPositions();
        syncControlsUI();
        if (state.cornerPinActive) updateCornerPinHandlesFromScene();
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
            window.ThreeDGrouping.updateSelectionVisuals();
        }
        notifyExternalUpdates();
        requestRender();
        if (typeof window.recordHistory === 'function') {
            window.recordHistory(presetKey === 'ground' ? 'Arsa ve Zemin Açısı Uygulandı' : '3D Açılar Sıfırlandı', true);
        }
    }

    /**
     * 10. Dışa Aktarma & Tuvale Aktarma (modules/three-d-export.js üzerinden yönetilir)
     */
    function getExportContext() {
        return {
            state: state,
            renderer: renderer,
            canvasEl: canvasEl,
            scene: scene,
            camera: camera,
            elements: elements,
            gridHelper: gridHelper,
            sunGroup: sunGroup,
            sunRayLine: sunRayLine,
            cornerPinOverlayEl: cornerPinOverlayEl,
            gizmoOverlayEl: gizmoOverlayEl,
            requestRender: requestRender,
            notifyExternalUpdates: notifyExternalUpdates,
            closeStudio: closeStudio,
            applyDepthSplitPass: applyDepthSplitPass,
            restoreDepthSplitPass: restoreDepthSplitPass
        };
    }

    function bakeToCanvas() {
        if (window.ThreeDExport && typeof window.ThreeDExport.bakeToCanvas === 'function') {
            return window.ThreeDExport.bakeToCanvas();
        }
        return false;
    }

    function prepareForExport(targetW, targetH) {
        if (window.ThreeDExport && typeof window.ThreeDExport.prepareForExport === 'function') {
            return window.ThreeDExport.prepareForExport(targetW, targetH);
        }
        return null;
    }

    /**
     * 10.2. 3D Ögeyi Tuvalden Silme / Temizleme (Tekil ve Çoklu)
     */
    function delete3DElement(elementId, isSilent = false) {
        let elToDelete = null;
        if (elementId) {
            if (typeof elementId === 'object' && elementId !== null) {
                elToDelete = elementId.id ? elements.find(e => e.id === elementId.id) : elementId;
            } else {
                elToDelete = elements.find(e => e.id === elementId);
            }
        } else {
            elToDelete = getActiveElement();
        }
        if (!elToDelete) return;

        // 🌟 Çoklu seçim listesinden ve mavi çerçeve overlay'inden bu ögeyi anında düşür
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.removeElementFromSelection === 'function') {
            window.ThreeDGrouping.removeElementFromSelection(elToDelete);
        }

        // 🌟 Grup / Birlikte Silme: Eğer öge bir gruptaysa ve 'all' modundaysa tüm grup üyelerini birlikte sil
        if (elToDelete.groupId && state.groupEditMode === 'all') {
            const targetGroupId = elToDelete.groupId;
            elToDelete.groupId = null;
            const groupMembers = elements.filter(e => e.groupId === targetGroupId);
            groupMembers.forEach(mem => {
                if (mem !== elToDelete) {
                    mem.groupId = null;
                    delete3DElement(mem.id, true);
                }
            });
        }

        // Ebeveyne bağlı bir çocuksa, ebeveyn hiyerarşisinden temizle
        if (elToDelete.contentGroup && elToDelete.contentGroup.parent) {
            elToDelete.contentGroup.parent.remove(elToDelete.contentGroup);
        }

        // Bu ögeye bağlı yüzey çocukları varsa onları güvenle serbest bırak
        const attachedChildren = elements.filter(e => e && e.attachedTo === elToDelete.id);
        attachedChildren.forEach(child => {
            delete child.attachedTo;
            delete child.isSurfaceBase;
            if (child.contentGroup && elToDelete.contentGroup) {
                elToDelete.contentGroup.remove(child.contentGroup);
            }
            if (child.planeGroup) {
                child.planeGroup.add(child.contentGroup);
                child.planeGroup.visible = true;
                if (scene && !child.planeGroup.parent) {
                    scene.add(child.planeGroup);
                }
            }
            updatePlaneTransform(child);
            updateContentTransform(child);
        });

        // Sahneden temizle
        if (elToDelete.planeGroup && scene) {
            if (gridHelper && gridHelper.parent === elToDelete.planeGroup) {
                elToDelete.planeGroup.remove(gridHelper);
            }
            scene.remove(elToDelete.planeGroup);
        }

        // Paylaşılan geometri ve doku haritalarını başka bir öge kullanıyorsa GPU'dan silme
        const sharedGeos = new Set();
        const sharedMaps = new Set();
        elements.forEach(other => {
            if (!other || other === elToDelete || !other.planeGroup) return;
            other.planeGroup.traverse(ch => {
                if (ch && ch.isMesh) {
                    if (ch.geometry) sharedGeos.add(ch.geometry);
                    const ms = Array.isArray(ch.material) ? ch.material : [ch.material];
                    ms.forEach(mm => {
                        if (mm && mm.map) sharedMaps.add(mm.map);
                    });
                }
            });
        });

        const disposeMesh = (m) => {
            if (!m) return;
            if (m.geometry && !sharedGeos.has(m.geometry)) m.geometry.dispose();
            if (m.material) {
                if (Array.isArray(m.material)) {
                    m.material.forEach(mat => {
                        if (mat && mat.map && !sharedMaps.has(mat.map)) mat.map.dispose();
                        if (mat) mat.dispose();
                    });
                } else {
                    if (m.material.map && !sharedMaps.has(m.material.map)) m.material.map.dispose();
                    m.material.dispose();
                }
            }
        };
        disposeMesh(elToDelete.textMesh);
        disposeMesh(elToDelete.neonPlaneMesh);
        disposeMesh(elToDelete.iconMesh);
        disposeMesh(elToDelete.badgeMesh);
        disposeMesh(elToDelete.reliefMesh);
        disposeMesh(elToDelete.shadowPlane);
        if (elToDelete.planeGroup) {
            elToDelete.planeGroup.traverse(child => {
                if (child && child.isMesh) disposeMesh(child);
            });
        }

        const idx = elements.indexOf(elToDelete);
        if (idx !== -1) {
            elements.splice(idx, 1);
        }

        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
            window.ThreeDGrouping.updateSelectionVisuals();
        }

        if (elements.length > 0) {
            const nextEl = elements[Math.max(0, idx - 1)] || elements[0];
            setActiveElement(nextEl);
            if (!isSilent && window.showToast) {
                window.showToast(`🗑️ "${elToDelete.name}" silindi. Kalan 3D öge: ${elements.length}`, 'info');
            }
        } else {
            activeElementId = null;
            state.active = false;
            state.selected = false;
            if (canvasEl) canvasEl.style.display = 'none';
        const back3DCvs = document.getElementById('three-d-layer-back');
        if (back3DCvs) back3DCvs.style.display = 'none';
            if (gridHelper) gridHelper.visible = false;
            if (sunGroup) sunGroup.visible = false;
            if (sunRayLine) sunRayLine.visible = false;
            if (gizmoOverlayEl) gizmoOverlayEl.style.display = 'none';
            if (cornerPinOverlayEl) cornerPinOverlayEl.style.display = 'none';
            const sideBtn = document.getElementById('btnTextFreeCorner');
            if (sideBtn) sideBtn.classList.remove('active');
            if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.hide === 'function') {
                window.ThreeDBoxHandles.hide();
            }
            if (canvasBadgeEl) canvasBadgeEl.style.display = 'none';
            const panel = document.getElementById('threeDStudioPanel');
            if (panel) panel.style.display = 'none';
            document.body.classList.remove('three-d-panel-open');
            if (!isSilent && window.showToast) {
                window.showToast('🗑️ Tüm 3D ögeler tuvalden silindi.', 'info');
            }
        }

        if (elements.length > 0) {
            update3DLayersOrder();
        } else {
            updateElementSelectorUI();
            if (typeof window.renderLayers === 'function') window.renderLayers();
            requestRender();
        }
        updateDock3DControlsState();
        notifyExternalUpdates();
        if (!isSilent) {
            if (typeof window.recordHistory === 'function') window.recordHistory('3D Öge Silindi', true);
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        }
    }

    /**
     * 3D Modeli Merkezle / Pivotu Merkeze Al (Center Model Pivot)
     */
    function autoCenterActiveElement(pivotMode = 'center') {
        const el = getActiveElement();
        if (!el || !el.contentGroup) return;

        if (el.customGltfModel) {
            const modelPivot = el.customGltfModel;
            const root = (modelPivot.children && modelPivot.children.length > 0) ? modelPivot.children[0] : modelPivot;

            modelPivot.updateMatrixWorld(true);
            root.updateMatrixWorld(true);

            // 🎯 Modelin modelPivot yerel koordinat sistemindeki gerçek geometrik sınırlarını hesapla
            const localBox = new THREE.Box3();
            const invPivot = new THREE.Matrix4().copy(modelPivot.matrixWorld).invert();
            root.traverse(c => {
                if (c.isMesh && c.geometry) {
                    if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
                    const b = c.geometry.boundingBox.clone();
                    c.updateWorldMatrix(true, false);
                    const m = invPivot.clone().multiply(c.matrixWorld);
                    b.applyMatrix4(m);
                    localBox.union(b);
                }
            });

            if (!localBox.isEmpty()) {
                const localCenter = new THREE.Vector3();
                localBox.getCenter(localCenter);

                if (pivotMode === 'base') {
                    // Tabanı tam pivot seviyesine (Y=0) oturt, X ve Z merkezde kalsın
                    root.position.x -= localCenter.x;
                    root.position.y -= localBox.min.y;
                    root.position.z -= localCenter.z;
                } else {
                    // Geometrik ağırlık merkezini tam (0,0,0) pivot noktasına oturt
                    root.position.x -= localCenter.x;
                    root.position.y -= localCenter.y;
                    root.position.z -= localCenter.z;
                }
                root.updateMatrixWorld(true);
            }

            el._localBoundingBox = new THREE.Box3().setFromObject(modelPivot);
            updateShadowPlaneGeometry(el);
        } else {
            if (pivotMode === 'center') {
                el.posX = 0;
                el.posY = 0;
                state.posX = 0;
                state.posY = 0;
            }
            if (pivotMode === 'base') {
                el.planeElevation = 0;
                state.planeElevation = 0;
            }
        }

        syncActiveElementFromState();
        updatePlaneTransform(el);
        updateContentTransform(el);
        updateGizmoPositions();
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
            window.ThreeDGrouping.updateSelectionVisuals();
        }
        syncControlsUI();
        requestRender();
        if (typeof window.recordHistory === 'function') {
            window.recordHistory(pivotMode === 'base' ? '3D Model Tabana Oturtuldu' : '3D Model Merkezlendi', true);
        }
    }

    function clearAll3D(isSilent = false) {
        const disposeMesh = (m) => {
            if (!m) return;
            if (m.geometry) m.geometry.dispose();
            if (m.material) {
                if (Array.isArray(m.material)) {
                    m.material.forEach(mat => {
                        if (mat && mat.map) mat.map.dispose();
                        if (mat) mat.dispose();
                    });
                } else {
                    if (m.material.map) m.material.map.dispose();
                    m.material.dispose();
                }
            }
        };

        // Sahnedeki tüm 3D öge gruplarını ve mesh'lerini tamamen temizle
        elements.forEach(el => {
            if (el && el.planeGroup && scene) {
                if (gridHelper && gridHelper.parent === el.planeGroup) {
                    el.planeGroup.remove(gridHelper);
                }
                scene.remove(el.planeGroup);
            }
            if (el) {
                disposeMesh(el.textMesh);
                disposeMesh(el.neonPlaneMesh);
                disposeMesh(el.iconMesh);
                disposeMesh(el.badgeMesh);
                disposeMesh(el.shadowPlane);
                if (el.planeGroup) {
                    el.planeGroup.traverse(child => {
                        if (child && child.isMesh) disposeMesh(child);
                    });
                }
            }
        });

        elements.length = 0;
        activeElementId = null;
        state.active = false;
        state.selected = false;

        if (canvasEl) canvasEl.style.display = 'none';
        const back3DCvs = document.getElementById('three-d-layer-back');
        if (back3DCvs) back3DCvs.style.display = 'none';
        if (gridHelper) gridHelper.visible = false;
        if (sunGroup) sunGroup.visible = false;
        if (sunRayLine) sunRayLine.visible = false;
        if (gizmoOverlayEl) gizmoOverlayEl.style.display = 'none';
        if (cornerPinOverlayEl) cornerPinOverlayEl.style.display = 'none';
        if (canvasBadgeEl) canvasBadgeEl.style.display = 'none';
        const panel = document.getElementById('threeDStudioPanel');
        if (panel) panel.style.display = 'none';
        document.body.classList.remove('three-d-panel-open');

        updateElementSelectorUI();
        if (typeof window.renderLayers === 'function') window.renderLayers();
        updateDock3DControlsState();
        notifyExternalUpdates();
        requestRender();

        if (!isSilent) {
            if (window.showToast) window.showToast('🗑️ Tüm 3D ögeler tuvalden silindi.', 'info');
            if (typeof window.recordHistory === 'function') window.recordHistory('Tüm 3D Ögeler Silindi', true);
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        }
    }

    /**
     * 10.3. 3D Ögeyi Çoğaltma (Kopyalama)
     */
    function cloneCustomGltfIntoElement(src, dest) {
        if (!src || !src.customGltfModel || !dest || !dest.contentGroup) return false;
        const clonedPivot = src.customGltfModel.clone(true);
        const matCloneMap = new Map();

        clonedPivot.traverse((node) => {
            if (node.isMesh && node.material) {
                const cloneMat = (m) => {
                    if (!m) return m;
                    if (!matCloneMap.has(m)) {
                        const mc = m.clone();
                        if (m._origColor) mc._origColor = m._origColor.clone();
                        if (m._origRoughness !== undefined) mc._origRoughness = m._origRoughness;
                        if (m._origMetalness !== undefined) mc._origMetalness = m._origMetalness;
                        mc._origSaved = !!m._origSaved;
                        mc._photoShaderBoundForId = null;
                        matCloneMap.set(m, mc);
                    }
                    return matCloneMap.get(m);
                };
                node.material = Array.isArray(node.material)
                    ? node.material.map(cloneMat)
                    : cloneMat(node.material);
                node.castShadow = true;
                node.receiveShadow = !!src.modelSelfShadow;
            }
        });

        dest.customGltfModel = clonedPivot;
        dest.contentGroup.add(clonedPivot);
        dest._localBoundingBox = new THREE.Box3().setFromObject(clonedPivot);
        dest.modelPartColors = src.modelPartColors ? Object.assign({}, src.modelPartColors) : {};
        dest.modelExposure = src.modelExposure !== undefined ? src.modelExposure : 0;
        dest.modelShadows = src.modelShadows !== undefined ? src.modelShadows : 25;
        dest.modelHighlights = src.modelHighlights !== undefined ? src.modelHighlights : 0;
        dest.modelContrast = src.modelContrast !== undefined ? src.modelContrast : 8;
        dest.modelSaturation = src.modelSaturation !== undefined ? src.modelSaturation : 0;
        dest.modelWarmth = src.modelWarmth !== undefined ? src.modelWarmth : 0;
        dest.modelRoughness = src.modelRoughness !== undefined ? src.modelRoughness : null;
        dest.modelMetalness = src.modelMetalness !== undefined ? src.modelMetalness : null;
        dest.modelSelfShadow = !!src.modelSelfShadow;

        if (window.ThreeDModelColors && typeof window.ThreeDModelColors.applyAppearance === 'function') {
            window.ThreeDModelColors.applyAppearance(dest);
        }
        updateShadowPlaneGeometry(dest);
        return true;
    }

    function duplicate3DElement(targetEl, opts = {}) {
        const src = targetEl || getActiveElement();
        if (!src) return null;
        const skipHistory = !!(opts && opts.skipHistory);
        const silent = !!(opts && opts.silent);

        // 🌟 Grup / Birlikte Çoğaltma: Eğer öge bir gruptaysa tüm grup üyelerini birlikte çoğalt
        if (src.groupId && state.groupEditMode === 'all') {
            const groupMembers = elements.filter(e => e.groupId === src.groupId);
            if (groupMembers.length > 1) {
                const newGroupId = 'grp_3d_' + Date.now();
                const duplicatedGroup = [];
                groupMembers.forEach(mem => {
                    const cloned = createDefaultElement(Object.assign({}, mem, {
                        id: 'el_3d_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
                        name: (mem.name || '3D Öge') + ' Kopya',
                        posX: (mem.posX || 0) + 50,
                        posY: (mem.posY || 0) + 40,
                        groupId: newGroupId,
                        locked: false,
                        planeGroup: null,
                        contentGroup: null,
                        shadowPlane: null,
                        textMesh: null,
                        iconMesh: null,
                        badgeMesh: null,
                        reliefMesh: null,
                        customGltfModel: null
                    }));
                    initElementThreeObjects(cloned);
                    elements.push(cloned);
                    if (mem.customGltfModel) {
                        cloneCustomGltfIntoElement(mem, cloned);
                        updateContentTransform(cloned);
                    } else {
                        recreateContentMeshes(cloned);
                    }
                    duplicatedGroup.push(cloned);
                });
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.setSelected3DElements === 'function') {
                    window.ThreeDGrouping.setSelected3DElements(duplicatedGroup);
                }
                setActiveElement(duplicatedGroup[0]);
                syncControlsUI();
                update3DLayersOrder();
                requestRender();
                if (!skipHistory && typeof window.recordHistory === 'function') window.recordHistory('3D Grup Çoğaltıldı', true);
                return duplicatedGroup[0];
            }
        }

        // 🌟 Tekil 3D Ögeyi Birebir ve Eksiksiz Kopyala (GLB modeli, şekil tipi, geometri ve tüm doku ayarları korunur)
        const newElProps = Object.assign({}, src, {
            id: 'el_3d_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
            name: (src.name || '3D Öge') + ' Kopya',
            posX: (src.posX || 0) + 50,
            posY: (src.posY || 0) + 40,
            locked: false,
            planeGroup: null,
            contentGroup: null,
            shadowPlane: null,
            textMesh: null,
            iconMesh: null,
            badgeMesh: null,
            reliefMesh: null,
            customGltfModel: null
        });
        const newEl = createDefaultElement(newElProps);

        elements.push(newEl);
        activeElementId = newEl.id;
        initElementThreeObjects(newEl);
        if (src.customGltfModel) {
            cloneCustomGltfIntoElement(src, newEl);
            setActiveElement(newEl);
            updateContentTransform(newEl);
        } else {
            setActiveElement(newEl);
            recreateContentMeshes(newEl);
        }
        setSelected(true);
        syncControlsUI();
        update3DLayersOrder();
        requestRender();
        if (!skipHistory && typeof window.recordHistory === 'function') window.recordHistory('3D Öge Çoğaltıldı', true);
        if (!silent && typeof window.showToast === 'function') window.showToast(`📋 "${newEl.name}" çoğaltıldı`, 'info');
        return newEl;
    }

    /**
     * 10.3B. 3D Ögeyi Silmeden Tam Karşısına Simetrik Aynalama
     */
    function mirror3DElement(targetEl, opts = {}) {
        const src = targetEl || getActiveElement();
        if (!src) return null;
        const axis = (opts && opts.axis === 'y') ? 'y' : 'x';

        let nextPosX = src.posX || 0;
        let nextPosY = src.posY || 0;
        let nextYaw = src.planeYaw || 0;
        let nextLocalRot = src.planeLocalRot || 0;
        let nextRoll = src.itemRoll || 0;
        let nextPitch = src.planePitch || 0;
        let nextItemPitch = src.itemPitch || 0;

        if (axis === 'y') {
            nextPosY = -nextPosY;
            if (Math.abs(nextPosY - (src.posY || 0)) < 15) nextPosY += 40;
            nextPitch = -nextPitch;
            nextItemPitch = -nextItemPitch;
            nextRoll = -nextRoll;
        } else {
            nextPosX = -nextPosX;
            if (Math.abs(nextPosX - (src.posX || 0)) < 15) nextPosX += 40;
            nextYaw = -nextYaw;
            nextLocalRot = -nextLocalRot;
            nextRoll = -nextRoll;
        }

        const newElProps = Object.assign({}, src, {
            id: 'el_3d_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
            name: (src.name || '3D Öge') + ' Karşı',
            posX: nextPosX,
            posY: nextPosY,
            planeYaw: nextYaw,
            planeLocalRot: nextLocalRot,
            itemRoll: nextRoll,
            planePitch: nextPitch,
            itemPitch: nextItemPitch,
            contentQuat: null,
            _gizmoAngles: null,
            groupId: null,
            locked: false,
            planeGroup: null,
            contentGroup: null,
            shadowPlane: null,
            textMesh: null,
            iconMesh: null,
            badgeMesh: null,
            reliefMesh: null,
            customGltfModel: null
        });
        const newEl = createDefaultElement(newElProps);
        elements.push(newEl);
        activeElementId = newEl.id;
        initElementThreeObjects(newEl);
        if (src.customGltfModel) {
            cloneCustomGltfIntoElement(src, newEl);
            setActiveElement(newEl);
            updateContentTransform(newEl);
        } else {
            setActiveElement(newEl);
            recreateContentMeshes(newEl);
        }
        setSelected(true, { silent: true, openPanel: false });
        syncControlsUI();
        update3DLayersOrder();
        requestRender();
        return newEl;
    }

    /**
     * 10.4. 3D Ögeyi Sayfada 9 Yöne Konumlandırma / Hizalama
     */
    function align3DElement(targetEl, posKey) {
        const el = targetEl || getActiveElement();
        if (!el) return;

        // 🌟 Eğer birden fazla 3D öge seçiliyse grup halinde sayfada konumlandır
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            const groupList = window.ThreeDGrouping.getSelected3DElements();
            if (groupList.length > 1 && groupList.includes(el) && window.ThreeDAlign && typeof window.ThreeDAlign.positionElementsOnPage === 'function') {
                return window.ThreeDAlign.positionElementsOnPage(groupList, posKey);
            }
        }

        // 🧠 Kamera Frustum ve Görünür Alan Hesabı (Three.js Dünya Koordinatları)
        const fov = (camera && camera.fov) ? camera.fov : 45;
        const aspect = (camera && camera.aspect) ? camera.aspect : (16 / 9);
        const camZ = (camera && camera.position && typeof camera.position.z === 'number') ? camera.position.z : 850;
        const dist = Math.max(300, camZ - (el.posZ || 0));
        const halfFrustumH = dist * Math.tan(THREE.MathUtils.degToRad(fov / 2));
        const halfFrustumW = halfFrustumH * aspect;

        // 🧠 Ögenin Gerçek Yarı Genişlik ve Yarı Yüksekliğini Hesapla
        let elHalfW = 90;
        let elHalfH = 50;
        try {
            const curScale = (el.planeScale !== undefined && el.planeScale !== null) ? el.planeScale : (state.planeScale || 1.0);
            const scaleX = curScale * (el.scaleX !== undefined ? el.scaleX : 1.0);
            const scaleY = curScale * (el.scaleY !== undefined ? el.scaleY : 1.0) * (el.heightScale !== undefined ? el.heightScale : 1.0);
            const m = el.badgeMesh || el.iconMesh || el.textMesh;
            if (m && m.geometry) {
                if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
                const bb = m.geometry.boundingBox;
                elHalfW = Math.max(25, ((bb.max.x - bb.min.x) / 2) * scaleX);
                elHalfH = Math.max(20, ((bb.max.y - bb.min.y) / 2) * scaleY);
            } else if (el.customGltfModel) {
                const lBox = getElementLocalBoundingBox(el);
                if (lBox && !lBox.isEmpty()) {
                    elHalfW = Math.max(25, ((lBox.max.x - lBox.min.x) / 2) * scaleX);
                    elHalfH = Math.max(20, ((lBox.max.y - lBox.min.y) / 2) * scaleY);
                }
            }
        } catch (e) {}

        // Güvenli kenar boşluğu (viewport dışına taşmayı kesinlikle önler)
        const marginX = 35;
        const marginY = 30;
        const xSpan = Math.max(80, Math.round(halfFrustumW - elHalfW - marginX));
        const ySpan = Math.max(60, Math.round(halfFrustumH - elHalfH - marginY));

        let px = 0, py = 0;
        if (posKey.includes('left')) px = -xSpan;
        else if (posKey.includes('right')) px = xSpan;

        // Three.js koordinat sisteminde +Y yukarı, -Y aşağıdır!
        if (posKey.includes('top')) py = ySpan;
        else if (posKey.includes('bottom')) py = -ySpan;

        const oldX = el.posX || 0;
        const oldY = el.posY || 0;
        const deltaX = px - oldX;
        const deltaY = py - oldY;

        el.posX = px;
        el.posY = py;
        if (el === getActiveElement()) {
            state.posX = px;
            state.posY = py;
        }

        // 🌟 Eğer çoklu seçim veya grup varsa diğer kardeşleri de aynı oranda taşı
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            const groupList = window.ThreeDGrouping.getSelected3DElements();
            if (groupList.length > 1 && groupList.includes(el)) {
                groupList.forEach(sib => {
                    if (sib !== el) {
                        sib.posX = (sib.posX || 0) + deltaX;
                        sib.posY = (sib.posY || 0) + deltaY;
                        updatePlaneTransform(sib);
                        updateContentTransform(sib);
                    }
                });
            }
        }

        updatePlaneTransform(el);
        updateContentTransform(el);
        updateGizmoPositions();
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
            window.ThreeDGrouping.updateSelectionVisuals();
        }
        syncControlsUI();
        notifyExternalUpdates();
        requestRender();
    }

    /**
     * 10.4B. 🌟 3D KATMAN SIRALAMASI (Öne Al / Geriye At)
     * Her ögenin zemin derinliği (layerLift) ve Three.js renderOrder değeri katman sırasına göre güncellenir.
     */
    function update3DLayersOrder() {
        elements.forEach((elem, i) => {
            elem.layerIndex = i;
            if (elem.planeGroup && scene) {
                scene.add(elem.planeGroup);
            }
            if (elem.contentGroup) {
                const rOrder = 10 + i * 10;
                elem.contentGroup.renderOrder = rOrder;
                elem.contentGroup.traverse(ch => {
                    if (ch.isMesh) {
                        ch.renderOrder = (ch === elem.shadowPlane) ? 1 : rOrder;
                    }
                });
            }
            updateContentTransform(elem);
        });
        updateElementSelectorUI();
        if (typeof window.renderLayers === 'function') window.renderLayers();
        notifyExternalUpdates();
        requestRender();
    }

    function getMultiSelected3DTargets(explicitEl) {
        if (explicitEl) return [explicitEl];
        if (typeof window.getSelected3DTargets === 'function') {
            const list = window.getSelected3DTargets();
            if (list && list.length > 0) return list;
        }
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            const sel = window.ThreeDGrouping.getSelected3DElements();
            if (sel && sel.length > 0) return sel;
        }
        const active = getActiveElement();
        return active ? [active] : [];
    }

    function expandWithGroupTargets(baseTargets) {
        const out = [];
        const addUnique = (item) => {
            if (item && !out.includes(item)) out.push(item);
        };
        baseTargets.forEach(addUnique);
        if (state.groupEditMode === 'all') {
            baseTargets.forEach(el => {
                if (el.groupId) {
                    elements.forEach(m => { if (m && m.groupId === el.groupId) addUnique(m); });
                }
                const pair = getSurfacePair(el);
                if (pair) {
                    addUnique(pair.baseEl);
                    addUnique(pair.childEl);
                }
            });
        }
        return out;
    }

    function bring3DElementForward(targetEl) {
        const targets = getMultiSelected3DTargets(targetEl);
        if (!targets.length) return;
        const set = new Set(targets);
        let moved = false;
        for (let i = elements.length - 2; i >= 0; i--) {
            if (set.has(elements[i]) && !set.has(elements[i + 1])) {
                const tmp = elements[i];
                elements[i] = elements[i + 1];
                elements[i + 1] = tmp;
                moved = true;
            }
        }
        if (moved) update3DLayersOrder();
    }

    function send3DElementBackward(targetEl) {
        const targets = getMultiSelected3DTargets(targetEl);
        if (!targets.length) return;
        const set = new Set(targets);
        let moved = false;
        for (let i = 1; i < elements.length; i++) {
            if (set.has(elements[i]) && !set.has(elements[i - 1])) {
                const tmp = elements[i];
                elements[i] = elements[i - 1];
                elements[i - 1] = tmp;
                moved = true;
            }
        }
        if (moved) update3DLayersOrder();
    }

    function bring3DElementToFront(targetEl) {
        const targets = getMultiSelected3DTargets(targetEl);
        if (!targets.length) return;
        const set = new Set(targets);
        const stay = [];
        const move = [];
        elements.forEach(item => (set.has(item) ? move : stay).push(item));
        if (move.length > 0 && stay.length > 0) {
            elements.length = 0;
            elements.push(...stay, ...move);
            update3DLayersOrder();
        }
    }

    function send3DElementToBack(targetEl) {
        const targets = getMultiSelected3DTargets(targetEl);
        if (!targets.length) return;
        const set = new Set(targets);
        const stay = [];
        const move = [];
        elements.forEach(item => (set.has(item) ? move : stay).push(item));
        if (move.length > 0 && stay.length > 0) {
            elements.length = 0;
            elements.push(...move, ...stay);
            update3DLayersOrder();
        }
    }

    /**
     * 10.5. 🎯 3D ÖGE ZENGİN SAĞ TIK KISAYOL MENÜSÜ (Context Menu)
     * Normal ögelerdeki gibi hizalama (9 yön), kopyalama, silme, katman ve açı kısayolları.
     */
    function open3DElementContextMenu(targetEl, clientX, clientY) {
        if (typeof targetEl === 'number' && typeof clientX === 'number') {
            const tempX = targetEl;
            const tempY = clientX;
            targetEl = clientY;
            clientX = tempX;
            clientY = tempY;
        }

        // 🌟 Çoklu 3D Seçim Koruma: Eğer 2 veya daha fazla 3D öge seçiliyse çoklu menüyü aç
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            const multi = window.ThreeDGrouping.getSelected3DElements();
            if (multi.length > 1) {
                window.ThreeDGrouping.openMulti3DContextMenu(clientX, clientY);
                return;
            }
        }

        const el = targetEl || getActiveElement();
        if (!el) return;

        if (el !== getActiveElement()) {
            setActiveElement(el);
            setSelected(true);
        }

        // Varsa açık menüyü kapat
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

        // Akıllı Yüzer Konumlandırma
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

        // Header Sürükleme (Serbest)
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
            if (btn) {
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (autoClose) {
                        closeMenu();
                    }
                    setTimeout(() => {
                        try { fn(e); } catch(err) { console.error('3D Context action error:', err); }
                    }, 10);
                });
            }
        };

        // Düzenleme Paneli
        bindItem('#acm3d-open-studio-panel', () => {
            openStudio(true, false, true);
        }, true);

        // Şekil Formları
        const refreshShapeBtns = (activeId) => {
            ['#acm3d-shape-sil', '#acm3d-shape-coin', '#acm3d-shape-card'].forEach(sel => {
                const node = menu.querySelector(sel);
                if (node) node.classList.toggle('active', sel === activeId);
            });
        };
        bindItem('#acm3d-shape-sil', () => { setElementShapeMode('silhouette', el); refreshShapeBtns('#acm3d-shape-sil'); });
        bindItem('#acm3d-shape-coin', () => { setElementShapeMode('coin', el); refreshShapeBtns('#acm3d-shape-coin'); });
        bindItem('#acm3d-shape-card', () => { setElementShapeMode('card', el); refreshShapeBtns('#acm3d-shape-card'); });

        // Duruş
        const refreshOrientBtns = (mode) => {
            const fBtn = menu.querySelector('#acm3d-orient-flat');
            const sBtn = menu.querySelector('#acm3d-orient-stand');
            if (fBtn) fBtn.classList.toggle('active', mode === 'flat');
            if (sBtn) sBtn.classList.toggle('active', mode === 'standing');
        };
        bindItem('#acm3d-orient-flat', () => {
            if (el === getActiveElement()) state.orientation = 'flat';
            el.orientation = 'flat';
            refreshOrientBtns('flat');
            updatePlaneTransform(el);
            updateContentTransform(el);
            updateGizmoPositions();
            syncControlsUI();
            notifyExternalUpdates();
            requestRender();
        });
        bindItem('#acm3d-orient-stand', () => {
            if (el === getActiveElement()) state.orientation = 'standing';
            el.orientation = 'standing';
            refreshOrientBtns('standing');
            updatePlaneTransform(el);
            updateContentTransform(el);
            updateGizmoPositions();
            syncControlsUI();
            notifyExternalUpdates();
            requestRender();
        });
        bindItem('#acm3d-ground', () => {
            if (window.ThreeDAlign && typeof window.ThreeDAlign.groundElements === 'function') {
                window.ThreeDAlign.groundElements(el);
            } else {
                el.planeElevation = 0;
                el.posZ = 0;
                if (el === getActiveElement()) {
                    state.planeElevation = 0;
                    state.posZ = 0;
                }
                updatePlaneTransform(el);
                updateContentTransform(el);
                updateGizmoPositions();
                syncControlsUI();
                notifyExternalUpdates();
                requestRender();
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
                if (el === getActiveElement()) syncStateFromActiveElement();
                updatePlaneTransform(el);
                updateContentTransform(el);
                updateGizmoPositions();
                syncControlsUI();
                notifyExternalUpdates();
                requestRender();
            }
        });
        bindItem('#acm3d-flip-face', () => {
            const normalizeDeg = (deg) => {
                let d = ((deg % 360) + 360) % 360;
                if (d > 180) d -= 360;
                return Math.round(d);
            };
            if (isSelfPivotedElement(el)) {
                const nextRot = normalizeDeg((el.planeLocalRot || 0) + 180);
                el.planeLocalRot = nextRot;
                if (el === getActiveElement()) state.planeLocalRot = nextRot;
                updateContentTransform(el);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function') {
                    window.ThreeDGrouping.propagateRotationDelta(el, 180, 0, 0, 'item');
                }
            } else {
                const nextYaw = normalizeDeg((el.planeYaw || 0) + 180);
                el.planeYaw = nextYaw;
                if (el === getActiveElement()) state.planeYaw = nextYaw;
                updatePlaneTransform(el);
                updateContentTransform(el);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function') {
                    window.ThreeDGrouping.propagateRotationDelta(el, 180, 0, 0, 'plane');
                }
            }
            updateGizmoPositions();
            syncControlsUI();
            notifyExternalUpdates();
            requestRender();
        });

        // 9 Yön Konumlandırma
        const trigger3DPos = (pk) => {
            if (Array.isArray(window.selectedElements) && window.selectedElements.length > 0 && typeof window.multiSelectPositionOnPage === 'function') {
                window.multiSelectPositionOnPage(pk);
            } else {
                align3DElement(el, pk);
            }
        };
        bindItem('#acm3d-pos-top-left', () => trigger3DPos('top-left'));
        bindItem('#acm3d-pos-top-center', () => trigger3DPos('top-center'));
        bindItem('#acm3d-pos-top-right', () => trigger3DPos('top-right'));
        bindItem('#acm3d-pos-middle-left', () => trigger3DPos('middle-left'));
        bindItem('#acm3d-pos-center', () => trigger3DPos('center'));
        bindItem('#acm3d-pos-middle-right', () => trigger3DPos('middle-right'));
        bindItem('#acm3d-pos-bottom-left', () => trigger3DPos('bottom-left'));
        bindItem('#acm3d-pos-bottom-center', () => trigger3DPos('bottom-center'));
        bindItem('#acm3d-pos-bottom-right', () => trigger3DPos('bottom-right'));

        // Boyut & Döndürme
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
            updateContentTransform(el);
            updateGizmoPositions();
            syncControlsUI();
            notifyExternalUpdates();
            requestRender();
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
            updatePlaneTransform(el);
            updateGizmoPositions();
            syncControlsUI();
            notifyExternalUpdates();
            requestRender();
        });
        bindItem('#acm3d-center-model', () => {
            autoCenterActiveElement('center');
        });
        bindItem('#acm3d-align-base', () => {
            autoCenterActiveElement('base');
        });
        bindItem('#acm3d-scale-up', () => {
            const hasMultiple = (window.selectedElements && window.selectedElements.length > 0) ||
                                (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function' && window.ThreeDGrouping.getSelected3DElements().length > 1);
            if (hasMultiple && typeof window.multiSelectScale === 'function') {
                window.multiSelectScale(1.15);
            } else {
                const oldSc = el.planeScale || 1.0;
                const sc = Math.min(3.0, parseFloat((oldSc * 1.15).toFixed(2)));
                el.planeScale = sc;
                state.planeScale = sc;
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateScaleDelta === 'function') {
                    window.ThreeDGrouping.propagateScaleDelta(el, sc, oldSc);
                }
                updatePlaneTransform(el);
                updateGizmoPositions();
                syncControlsUI();
                notifyExternalUpdates();
                requestRender();
            }
        });
        bindItem('#acm3d-scale-down', () => {
            const hasMultiple = (window.selectedElements && window.selectedElements.length > 0) ||
                                (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function' && window.ThreeDGrouping.getSelected3DElements().length > 1);
            if (hasMultiple && typeof window.multiSelectScale === 'function') {
                window.multiSelectScale(0.85);
            } else {
                const oldSc = el.planeScale || 1.0;
                const sc = Math.max(0.2, parseFloat((oldSc * 0.85).toFixed(2)));
                el.planeScale = sc;
                state.planeScale = sc;
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateScaleDelta === 'function') {
                    window.ThreeDGrouping.propagateScaleDelta(el, sc, oldSc);
                }
                updatePlaneTransform(el);
                updateGizmoPositions();
                syncControlsUI();
                notifyExternalUpdates();
                requestRender();
            }
        });

        // Hızlı Araçlar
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
            notifyExternalUpdates();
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
            if (!state.gizmoActive || state.cornerPinActive) {
                toggleGizmoMode(true);
            } else {
                toggleGizmoMode(false);
            }
        }, true);

        // Katmanlar
        bindItem('#acm3d-step-forward', () => bring3DElementForward(el));
        bindItem('#acm3d-step-backward', () => send3DElementBackward(el));
        bindItem('#acm3d-front', () => bring3DElementToFront(el));
        bindItem('#acm3d-back', () => send3DElementToBack(el));

        // Çoğalt, Aynala & Sil
        bindItem('#acm3d-mirror-opposite', () => {
            if (window.MirrorAdapter && typeof window.MirrorAdapter.mirrorSelection === 'function') {
                window.MirrorAdapter.mirrorSelection({ axis: 'x' });
            } else {
                mirror3DElement(el, { axis: 'x' });
                if (typeof window.recordHistory === 'function') window.recordHistory('Karşıya Aynalandı', true);
            }
        }, true);
        bindItem('#acm3d-duplicate', () => duplicate3DElement(el));
        bindItem('#acm3d-revert-2d', () => revert3DTo2D(el), true);
        bindItem('#acm3d-delete', () => delete3DElement(el.id), true);
    }

    /**
     * 11. Arayüz ve Kontrol Paneli Eşitlemesi
     */
    function syncControlsUI() {
        const panel = document.getElementById('threeDStudioPanel');
        if (!panel) return;

        const headerTextInput = panel.querySelector('#threeDHeaderTextInput');
        if (headerTextInput && document.activeElement !== headerTextInput) {
            headerTextInput.value = state.text || '';
        }
        const textInput = panel.querySelector('#threeDTextInput');
        const sizeInput = panel.querySelector('#threeDSizeInput');
        const depthInput = panel.querySelector('#threeDDepthInput');
        const pitchInput = panel.querySelector('#threeDPitchInput');
        const yawInput = panel.querySelector('#threeDYawInput');
        const rollInput = panel.querySelector('#threeDRollInput');
        const scaleInput = panel.querySelector('#threeDScaleInput');
        const bevelCheck = panel.querySelector('#threeDBevelCheck');
        const frontColor = panel.querySelector('#threeDFrontColor');
        const sideColor = panel.querySelector('#threeDSideColor');
        const sunPosXInput = panel.querySelector('#threeDSunPosX');
        const sunPosYInput = panel.querySelector('#threeDSunPosY');
        const sunPosZInput = panel.querySelector('#threeDSunPosZ');
        const lightIntInput = panel.querySelector('#threeDLightIntensity');
        const frontFillInput = panel.querySelector('#threeDFrontFillInput');
        const shadowOp = panel.querySelector('#threeDShadowOpacity');
        const shadowSoft = panel.querySelector('#threeDShadowSoftness');
        const shadowLenInput = panel.querySelector('#threeDShadowLengthInput');
        const elevInput = panel.querySelector('#threeDElevationInput');
        const localRotInput = panel.querySelector('#threeDLocalRotInput');

        if (textInput && textInput.value !== state.text) textInput.value = state.text;
        if (sizeInput) {
            sizeInput.value = state.textSize;
            panel.querySelector('#threeDSizeVal').textContent = state.textSize + 'px';
        }
        if (depthInput) {
            depthInput.value = state.depth;
            const dv = panel.querySelector('#threeDDepthVal');
            if (dv) dv.textContent = state.depth + 'px';
            panel.querySelectorAll('.three-d-depth-chip').forEach(chip => {
                chip.classList.toggle('active', parseInt(chip.getAttribute('data-depth'), 10) === parseInt(state.depth, 10));
            });
        }
        const activeElRot = getActiveElement();
        const useSelfAngles = isContentAngleControlled(activeElRot);
        const uiPitchVal = useSelfAngles
            ? ((activeElRot && activeElRot._gizmoAngles && activeElRot._gizmoAngles.x !== undefined) ? activeElRot._gizmoAngles.x : (state.itemPitch || 0))
            : (state.planePitch || 0);
        const uiYawVal = useSelfAngles
            ? ((activeElRot && activeElRot._gizmoAngles && activeElRot._gizmoAngles.y !== undefined) ? activeElRot._gizmoAngles.y : (state.planeLocalRot || 0))
            : (state.planeYaw || 0);
        const uiRollVal = useSelfAngles
            ? ((activeElRot && activeElRot._gizmoAngles && activeElRot._gizmoAngles.z !== undefined) ? activeElRot._gizmoAngles.z : (state.itemRoll || 0))
            : (state.planeRoll || 0);
        if (pitchInput) {
            const allowFullPitch = !!(activeElRot && (activeElRot.customGltfModel || Math.abs(uiPitchVal) > 90));
            pitchInput.min = allowFullPitch ? '-180' : '-90';
            pitchInput.max = allowFullPitch ? '180' : '90';
            pitchInput.value = uiPitchVal;
            panel.querySelector('#threeDPitchVal').textContent = Math.round(uiPitchVal) + '°';
        }
        if (yawInput) {
            yawInput.value = uiYawVal;
            panel.querySelector('#threeDYawVal').textContent = Math.round(uiYawVal) + '°';
        }
        if (rollInput) {
            rollInput.value = uiRollVal;
            panel.querySelector('#threeDRollVal').textContent = Math.round(uiRollVal) + '°';
        }
        if (scaleInput) {
            const sc = Math.round(state.planeScale * 100);
            scaleInput.value = sc;
            const sv = panel.querySelector('#threeDScaleVal');
            if (sv) sv.textContent = sc + '%';
            panel.querySelectorAll('.three-d-size-chip:not(.three-d-height-chip)').forEach(chip => {
                chip.classList.toggle('active', parseInt(chip.getAttribute('data-scale'), 10) === sc);
            });
        }
        const heightScaleInput = panel.querySelector('#threeDHeightScaleInput');
        if (heightScaleInput) {
            const hVal = Math.round((state.heightScale || 1.0) * 100);
            heightScaleInput.value = hVal;
            const hv = panel.querySelector('#threeDHeightScaleVal');
            if (hv) hv.textContent = hVal + '%';
            panel.querySelectorAll('.three-d-height-chip').forEach(chip => {
                chip.classList.toggle('active', parseInt(chip.getAttribute('data-hscale'), 10) === hVal);
            });
        }
        if (elevInput) {
            elevInput.value = state.planeElevation;
            panel.querySelector('#threeDElevationVal').textContent = state.planeElevation + 'px';
        }
        if (localRotInput) {
            localRotInput.value = state.planeLocalRot;
            panel.querySelector('#threeDLocalRotVal').textContent = (state.planeLocalRot > 0 ? '+' : '') + state.planeLocalRot + '°';
        }
        if (bevelCheck) bevelCheck.checked = !!state.bevelEnabled;
        const gridCheck = panel.querySelector('#threeDGridCheck');
        if (gridCheck) gridCheck.checked = !!state.showPlaneGrid;
        if (frontColor) frontColor.value = safeHexColor(state.frontColor, '#38bdf8');
        if (sideColor) sideColor.value = safeHexColor(state.sideColor, '#94a3b8');
        const gradCheck = panel.querySelector('#threeDGradientCheck');
        if (gradCheck) gradCheck.checked = !!state.useGradient;

        const neonColorInput = panel.querySelector('#threeDNeonColor');
        const neonFrontInput = panel.querySelector('#threeDNeonFrontInput');
        const neonEdgeInput = panel.querySelector('#threeDNeonEdgeInput');
        if (neonColorInput) neonColorInput.value = safeHexColor(state.neonColor, '#00f0ff');
        if (neonFrontInput) {
            const fVal = state.neonFrontIntensity || 0;
            neonFrontInput.value = fVal;
            const fValEl = panel.querySelector('#threeDNeonFrontVal');
            if (fValEl) fValEl.textContent = fVal + '%';
        }
        if (neonEdgeInput) {
            const eVal = (state.neonEdgeIntensity !== undefined ? state.neonEdgeIntensity : 50);
            neonEdgeInput.value = eVal;
            const eValEl = panel.querySelector('#threeDNeonEdgeVal');
            if (eValEl) eValEl.textContent = eVal + '%';
        }
        const activePreset = state.neonPreset || 'fully-lit';
        panel.querySelectorAll('.neon-preset-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-preset') === activePreset);
        });

        const plaketBg = panel.querySelector('#threeDPlaketBgColor');
        const plaketBgCol = panel.querySelector('#threeDPlaketBgColorCol');
        const activeShapeMode = state.shapeMode || (state.isExactSilhouette ? 'silhouette' : (state.isRound ? 'coin' : 'card'));
        if (plaketBgCol) {
            plaketBgCol.style.display = (state.elementType === 'element_3d' && (activeShapeMode === 'coin' || activeShapeMode === 'card')) ? 'block' : 'none';
        }
        if (plaketBg && state.badgeBgColor) {
            plaketBg.value = safeHexColor(state.badgeBgColor, '#ffffff');
        }

        if (sunPosXInput) {
            sunPosXInput.value = state.sunPosX;
            panel.querySelector('#threeDSunPosXVal').textContent = state.sunPosX + 'px';
        }
        if (sunPosYInput) {
            sunPosYInput.value = state.sunPosY;
            panel.querySelector('#threeDSunPosYVal').textContent = state.sunPosY + 'px';
        }
        if (sunPosZInput) {
            sunPosZInput.value = state.sunPosZ;
            panel.querySelector('#threeDSunPosZVal').textContent = state.sunPosZ + 'px';
        }
        if (lightIntInput) {
            lightIntInput.value = state.lightIntensity;
            panel.querySelector('#threeDLightIntensityVal').textContent = state.lightIntensity + 'x';
        }
        if (frontFillInput) {
            const fillPct = Math.round((state.frontFillIntensity !== undefined ? state.frontFillIntensity : 0.45) * 100);
            frontFillInput.value = fillPct;
            const fv = panel.querySelector('#threeDFrontFillVal');
            if (fv) fv.textContent = fillPct + '%';
        }
        if (shadowOp) {
            shadowOp.value = Math.round(state.shadowOpacity * 100);
            panel.querySelector('#threeDShadowVal').textContent = Math.round(state.shadowOpacity * 100) + '%';
        }
        if (shadowSoft) {
            shadowSoft.value = state.shadowSoftness;
            panel.querySelector('#threeDShadowSoftVal').textContent = state.shadowSoftness + 'x';
        }
        if (shadowLenInput) {
            const sl = parseFloat(state.shadowLength) || 1.0;
            shadowLenInput.value = sl;
            const slv = panel.querySelector('#threeDShadowLengthVal');
            if (slv) slv.textContent = sl.toFixed(1) + 'x';
        }
        const sunToggleBtn = panel.querySelector('#threeDSunGizmoToggleBtn');
        if (sunToggleBtn) {
            sunToggleBtn.classList.toggle('active', !!state.sunGizmoVisible);
        }
        const shadowFloorBtn = panel.querySelector('#threeDShadowFloorBtn');
        const shadowWallBtn = panel.querySelector('#threeDShadowWallBtn');
        if (shadowFloorBtn || shadowWallBtn) {
            const effSurface = resolveEffectiveShadowSurface(getActiveElement());
            if (shadowFloorBtn) shadowFloorBtn.classList.toggle('active', effSurface === 'floor');
            if (shadowWallBtn) shadowWallBtn.classList.toggle('active', effSurface === 'wall');
        }

        panel.querySelectorAll('.three-d-elem-btn[data-type]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-type') === state.elementType);
        });

        // 🏡 3D Emlak & Çit Stili Butonları Senkronizasyonu
        const curActiveEl = getActiveElement();
        panel.querySelectorAll('.three-d-estate-btn').forEach(btn => {
            const eId = btn.getAttribute('data-estate-id');
            btn.classList.toggle('active', !!(curActiveEl && curActiveEl.estateItemId === eId));
        });

        // 🌟 Birebir 3D Öge UI Senkronizasyonu
        const exactBtn = panel.querySelector('#threeDElemExactBtn');
        const exactSection = panel.querySelector('#threeDExactSection');
        const revert2DBtn = panel.querySelector('#threeDRevertTo2DBtn');
        if (revert2DBtn) {
            revert2DBtn.style.display = (curActiveEl && curActiveEl.source2DSnapshot) ? 'flex' : 'none';
        }
        const isExact = state.elementType === 'element_3d' && !!state.sourceSvg;

        if (exactBtn) {
            exactBtn.style.display = state.sourceSvg ? 'inline-flex' : 'none';
            exactBtn.classList.toggle('active', isExact);
            if (state.sourceItemName) {
                const lbl = panel.querySelector('#threeDElemExactBtnLabel');
                if (lbl) lbl.textContent = '✨ 3D: ' + state.sourceItemName;
            }
        }
        if (exactSection) {
            exactSection.style.display = isExact ? 'block' : 'none';
            if (isExact && state.sourceItemName) {
                const tit = panel.querySelector('#threeDExactItemTitle');
                if (tit) tit.textContent = '✨ ' + state.sourceItemName;

                const activeMode = state.shapeMode || (state.isExactSilhouette ? 'silhouette' : (state.isRound ? 'coin' : 'card'));
                panel.querySelectorAll('.three-d-shape-mode-btn').forEach(b => {
                    b.classList.toggle('active', b.getAttribute('data-mode') === activeMode);
                });
                const shapeBadge = panel.querySelector('#threeDExactShapeBadge');
                if (shapeBadge) {
                    if (activeMode === 'silhouette') {
                        shapeBadge.textContent = '💎 3D Katı Silüet';
                        shapeBadge.style.color = '#38bdf8';
                        shapeBadge.style.background = 'rgba(56,189,248,0.2)';
                    } else if (activeMode === 'coin') {
                        shapeBadge.textContent = '🟡 Dairesel Rozet';
                        shapeBadge.style.color = '#f59e0b';
                        shapeBadge.style.background = 'rgba(245,158,11,0.2)';
                    } else {
                        shapeBadge.textContent = '💳 Kart Plaket';
                        shapeBadge.style.color = '#a78bfa';
                        shapeBadge.style.background = 'rgba(167,139,250,0.2)';
                    }
                }

                const plaqueColorRow = panel.querySelector('#threeDExactPlaqueColorRow');
                if (plaqueColorRow) {
                    const showPlaqueColors = (activeMode === 'coin' || activeMode === 'card');
                    plaqueColorRow.style.display = showPlaqueColors ? 'block' : 'none';
                    if (showPlaqueColors) {
                        const exBg = panel.querySelector('#threeDExactBadgeBgColor');
                        if (exBg && state.badgeBgColor) exBg.value = safeHexColor(state.badgeBgColor, '#ffffff');
                        const exSide = panel.querySelector('#threeDExactSideColor');
                        if (exSide && state.sideColor) exSide.value = safeHexColor(state.sideColor, '#94a3b8');
                    }
                }
            }
        }

        // 🌟 Rozet & İkon Paneli Senkronizasyonu
        const badgeSection = panel.querySelector('#threeDBadgeSection');
        const textRow = panel.querySelector('#threeDTextRow');
        const sizeRow = panel.querySelector('#threeDSizeRow');
        const textSecTitle = panel.querySelector('#threeDTextSectionTitle');

        const isBadge = state.elementType && (state.elementType.startsWith('badge_') || state.elementType === 'icon_3d');
        const isIconOnly = state.elementType === 'pin' || state.elementType === 'arrow' || state.elementType === 'element_3d';
        if (badgeSection) badgeSection.style.display = isBadge ? 'block' : 'none';
        const colorSec = panel.querySelector('#threeDColorSection');
        if (colorSec) colorSec.style.display = isBadge ? 'none' : 'block';
        if (window.ThreeDModelColors && typeof window.ThreeDModelColors.syncUI === 'function') {
            window.ThreeDModelColors.syncUI(curActiveEl, panel);
        }
        if (textRow) textRow.style.display = (isBadge || isExact || isIconOnly) ? 'none' : 'block';
        if (sizeRow) sizeRow.style.display = (isBadge || isExact || isIconOnly) ? 'none' : 'flex';
        if (textSecTitle) textSecTitle.innerHTML = '<i class="fa-solid fa-ruler-combined" style="color:#0284c7; margin-right:6px;"></i>3D BOYUT, AÇI &amp; KONUM';

        if (isBadge) {
            const bMainText = panel.querySelector('#threeDBadgeMainText');
            if (bMainText && bMainText.value !== state.text) bMainText.value = state.text;

            const bSubText = panel.querySelector('#threeDBadgeSubText');
            if (bSubText && bSubText.value !== (state.badgeSubtext || '')) bSubText.value = state.badgeSubtext || '';

            const bBgColor = panel.querySelector('#threeDBadgeBgColor');
            if (bBgColor) bBgColor.value = safeHexColor(state.badgeBgColor || '#ffffff', '#ffffff');

            const bTextColor = panel.querySelector('#threeDBadgeTextColor');
            if (bTextColor) bTextColor.value = safeHexColor(state.frontColor, '#f59e0b');

            const bSideColor = panel.querySelector('#threeDBadgeSideColor');
            if (bSideColor) bSideColor.value = safeHexColor(state.badgeSideColor || '#cbd5e1', '#cbd5e1');

            // 🌟 Görünüm Modu Senkronizasyonu (3D Kabartma vs Yassı Resim)
            const activeElemMode = state.badgeElementMode || 'emboss';
            const embossBtn = panel.querySelector('#threeDBadgeModeEmboss');
            const flatBtn = panel.querySelector('#threeDBadgeModeFlat');
            if (embossBtn) embossBtn.classList.toggle('active', activeElemMode === 'emboss');
            if (flatBtn) flatBtn.classList.toggle('active', activeElemMode === 'flat');

            // Kabartma Yüksekliği Satırı (Sadece 3D Kabartma Modunda görünür)
            const depthRow = panel.querySelector('#threeDBadgeEmbossDepthRow');
            if (depthRow) depthRow.style.display = (activeElemMode === 'emboss') ? 'flex' : 'none';

            const depthInput = panel.querySelector('#threeDBadgeEmbossDepthInput');
            const depthVal = panel.querySelector('#threeDBadgeEmbossDepthVal');
            const curDepth = state.embossDepth !== undefined ? state.embossDepth : 12;
            if (depthInput) depthInput.value = curDepth;
            if (depthVal) depthVal.textContent = curDepth + 'px';

            const scaleInput = panel.querySelector('#threeDBadgeEmbossScaleInput');
            const scaleVal = panel.querySelector('#threeDBadgeEmbossScaleVal');
            const curScale = state.embossScale !== undefined ? state.embossScale : 85;
            if (scaleInput) scaleInput.value = curScale;
            if (scaleVal) scaleVal.textContent = curScale + '%';

            const offYInput = panel.querySelector('#threeDBadgeEmbossOffsetYInput');
            const offYVal = panel.querySelector('#threeDBadgeEmbossOffsetYVal');
            const curOffY = state.embossOffsetY !== undefined ? state.embossOffsetY : 0;
            if (offYInput) offYInput.value = curOffY;
            if (offYVal) offYVal.textContent = (curOffY > 0 ? '+' : '') + curOffY + 'px';

            const offXInput = panel.querySelector('#threeDBadgeEmbossOffsetXInput');
            const offXVal = panel.querySelector('#threeDBadgeEmbossOffsetXVal');
            const curOffX = state.embossOffsetX !== undefined ? state.embossOffsetX : 0;
            if (offXInput) offXInput.value = curOffX;
            if (offXVal) offXVal.textContent = (curOffX > 0 ? '+' : '') + curOffX + 'px';

            // İkon & Öge Önizleme
            const iconPreview = panel.querySelector('#threeDSelectedIconPreview');
            if (iconPreview) {
                if (state.sourceSvg) {
                    iconPreview.innerHTML = `<div style="width:100%; height:100%; display:flex; align-items:center; justify-content:center; padding:2px; overflow:hidden;">${state.sourceSvg}</div>`;
                } else if (state.selectedIconId && state.selectedIconId !== 'none') {
                    const svgStr = getIconSvgById(state.selectedIconId);
                    iconPreview.innerHTML = svgStr || '<span style="font-size:11px; color:#64748b;">İkonsuz</span>';
                } else {
                    iconPreview.innerHTML = '<span style="font-size:11px; color:#64748b;">İkonsuz</span>';
                }
            }
        }

        // 🌟 3D Alt Metin / Yazı Paneli Senkronizasyonu
        const subtextSec = panel.querySelector('#threeDSubtextSection');
        const canHaveSubtext = state.elementType === 'element_3d' || 
                               state.elementType === 'pin' || 
                               state.elementType === 'arrow' || 
                               (state.elementType && state.elementType.startsWith('badge_'));

        if (subtextSec) {
            subtextSec.style.display = canHaveSubtext ? 'block' : 'none';
            if (canHaveSubtext) {
                const togBtn = panel.querySelector('#threeDToggle3DTextBtn');
                const subContent = panel.querySelector('#threeDSubtextContent');
                if (togBtn) {
                    if (state.show3DText) {
                        togBtn.innerHTML = '<i class="fas fa-toggle-on"></i> 3D Yazı: Açık';
                        togBtn.style.color = '#38bdf8';
                        togBtn.style.background = 'rgba(56,189,248,0.2)';
                        togBtn.style.borderColor = 'rgba(56,189,248,0.5)';
                    } else {
                        togBtn.innerHTML = '<i class="fas fa-toggle-off"></i> 3D Yazı: Kapalı';
                        togBtn.style.color = '#94a3b8';
                        togBtn.style.background = 'rgba(255,255,255,0.06)';
                        togBtn.style.borderColor = 'rgba(255,255,255,0.15)';
                    }
                }
                if (subContent) {
                    const activeEl = getActiveElement();
                    const svgTextMatches = (activeEl && activeEl.sourceSvg) ? activeEl.sourceSvg.match(/<text\b/gi) : null;
                    const hasTwoSvgTexts = !!(svgTextMatches && svgTextMatches.length >= 2);
                    const hasSub = !!(state.show3DText || state.badgeSubtext || (activeEl && activeEl.badgeSubtext) || hasTwoSvgTexts);
                    subContent.style.display = hasSub ? 'block' : 'none';
                }

                const subMainIn = panel.querySelector('#threeDSubtextMainInput');
                if (subMainIn && subMainIn.value !== (state.text || '')) {
                    subMainIn.value = state.text || '';
                }

                const subSubIn = panel.querySelector('#threeDSubtextSubInput');
                if (subSubIn && subSubIn.value !== (state.badgeSubtext || '')) {
                    subSubIn.value = state.badgeSubtext || '';
                }

                const togTogether = panel.querySelector('#threeDTextModeTogether');
                const togSeparate = panel.querySelector('#threeDTextModeSeparate');
                const sepControls = panel.querySelector('#threeDSeparateControls');
                const isSep = (state.text3DMode === 'separate');

                if (togTogether) {
                    togTogether.style.background = !isSep ? '#0284c7' : 'rgba(255,255,255,0.05)';
                    togTogether.style.color = !isSep ? '#ffffff' : '#94a3b8';
                    togTogether.style.borderColor = !isSep ? '#0284c7' : 'rgba(255,255,255,0.15)';
                }
                if (togSeparate) {
                    togSeparate.style.background = isSep ? '#0284c7' : 'rgba(255,255,255,0.05)';
                    togSeparate.style.color = isSep ? '#ffffff' : '#94a3b8';
                    togSeparate.style.borderColor = isSep ? '#0284c7' : 'rgba(255,255,255,0.15)';
                }
                if (sepControls) {
                    sepControls.style.display = isSep ? 'block' : 'none';
                }

                const offSlider = panel.querySelector('#threeDTextOffsetSlider');
                const offVal = panel.querySelector('#threeDTextOffsetVal');
                const curOff = (state.text3DOffset !== undefined) ? state.text3DOffset : -25;
                if (offSlider) offSlider.value = curOff;
                if (offVal) offVal.textContent = curOff + 'px';

                const xOffSlider = panel.querySelector('#threeDTextXOffsetSlider');
                const xOffVal = panel.querySelector('#threeDTextXOffsetVal');
                const curXOff = (state.text3DXOffset !== undefined) ? state.text3DXOffset : 0;
                if (xOffSlider) xOffSlider.value = curXOff;
                if (xOffVal) xOffVal.textContent = curXOff + 'px';

                const szSlider = panel.querySelector('#threeDTextSizeSlider');
                const szVal = panel.querySelector('#threeDTextSizeVal');
                const curSz = state.text3DSize || 22;
                if (szSlider) szSlider.value = curSz;
                if (szVal) szVal.textContent = curSz + 'px';

                const dpSlider = panel.querySelector('#threeDTextDepthSlider');
                const dpVal = panel.querySelector('#threeDTextDepthVal');
                const curDp = state.text3DDepth || 8;
                if (dpSlider) dpSlider.value = curDp;
                if (dpVal) dpVal.textContent = curDp + 'px';

                const colPicker = panel.querySelector('#threeDTextColorPicker');
                if (colPicker) colPicker.value = safeHexColor(state.text3DColor || '#ffffff', '#ffffff');

                const pitchSlider = panel.querySelector('#threeDTextPitchSlider');
                const pitchVal = panel.querySelector('#threeDTextPitchVal');
                if (pitchSlider) pitchSlider.value = state.text3DPitch || 0;
                if (pitchVal) pitchVal.textContent = (state.text3DPitch || 0) + '°';

                const yawSlider = panel.querySelector('#threeDTextYawSlider');
                const yawVal = panel.querySelector('#threeDTextYawVal');
                if (yawSlider) yawSlider.value = state.text3DYaw || 0;
                if (yawVal) yawVal.textContent = (state.text3DYaw || 0) + '°';
            }
        }

        const flatBtn = panel.querySelector('#threeDOrientFlatBtn');
        const standBtn = panel.querySelector('#threeDOrientStandBtn');
        if (flatBtn) flatBtn.classList.toggle('active', state.orientation === 'flat');
        if (standBtn) standBtn.classList.toggle('active', state.orientation === 'standing');

        const localRotGroup = panel.querySelector('#threeDLocalRotGroup');
        if (localRotGroup) {
            const showLocalRot = (state.orientation === 'flat') && !isSelfPivotedElement(curActiveEl);
            localRotGroup.style.display = showLocalRot ? 'block' : 'none';
        }

        syncCornerPinButtonUI();

        const gizmoBtn = panel.querySelector('#threeDGizmoToggleBtn');
        if (gizmoBtn) {
            gizmoBtn.classList.toggle('active', !!state.gizmoActive);
            gizmoBtn.innerHTML = state.gizmoActive
                ? '<i class="fas fa-arrows-spin"></i> 3D Gizmo Açık'
                : '<i class="fas fa-arrows-spin"></i> 3D Gizmo Kapalı';
        }

        const gizmoSettingsBox = panel.querySelector('#threeDGizmoSettingsBox');
        if (gizmoSettingsBox) {
            gizmoSettingsBox.style.display = state.gizmoSettingsOpen ? 'block' : 'none';
        }
        const gizmoSettingsBtn = panel.querySelector('#threeDGizmoSettingsToggleBtn');
        if (gizmoSettingsBtn) {
            gizmoSettingsBtn.classList.toggle('active', !!state.gizmoSettingsOpen);
        }
        const autoFitCheck = panel.querySelector('#threeDGizmoAutoFitCheck');
        if (autoFitCheck) autoFitCheck.checked = !!state.gizmoAutoFit;

        const scaleVal = Math.round((state.gizmoScale || 1.0) * 100);
        const gizmoScaleInput = panel.querySelector('#threeDGizmoScaleInput');
        if (gizmoScaleInput) {
            gizmoScaleInput.value = scaleVal;
            const scaleLbl = panel.querySelector('#threeDGizmoScaleVal');
            if (scaleLbl) scaleLbl.textContent = scaleVal + '%';
        }

        const currentDist = state.gizmoDistance || 75;
        const distInput = panel.querySelector('#threeDGizmoDistanceInput');
        if (distInput) {
            distInput.value = currentDist;
            const distLbl = panel.querySelector('#threeDGizmoDistanceVal');
            if (distLbl) distLbl.textContent = currentDist + 'px';
        }

        const opInput = panel.querySelector('#threeDGizmoOpacityInput');
        if (opInput) {
            const opVal = Math.round((state.gizmoOpacity !== undefined ? state.gizmoOpacity : 1.0) * 100);
            opInput.value = opVal;
            const opLbl = panel.querySelector('#threeDGizmoOpacityVal');
            if (opLbl) opLbl.textContent = opVal + '%';
        }

        const labelsCheck = panel.querySelector('#threeDGizmoShowLabelsCheck');
        if (labelsCheck) labelsCheck.checked = !!state.gizmoShowLabels;

        const hudCheck = panel.querySelector('#threeDGizmoShowHudCheck');
        if (hudCheck) hudCheck.checked = state.gizmoShowHud !== false;

        updateSelectionUI();
        updateDock3DControlsState();
        updateElementSelectorUI();
        if (window.ThreeDTextures && typeof window.ThreeDTextures.syncUI === 'function') {
            window.ThreeDTextures.syncUI();
        }
    }

    /**
     * 🎯 Tuval Altı Hızlı 3D Eksen & Tutamaç Kontrol Çubuğu (Dock 3D Controls)
     */
    let currentStepperProp = null;
    let currentStepMode = 'small'; // 'small' | 'large'

    function applyDepthChange(newDepth, targetEl) {
        state.depth = newDepth;
        const panel = document.getElementById('threeDStudioPanel');
        if (panel) {
            const dv = panel.querySelector('#threeDDepthVal');
            if (dv) dv.textContent = state.depth + 'px';
            const depthInput = panel.querySelector('#threeDDepthInput');
            if (depthInput) depthInput.value = state.depth;
        }
        const isGroupAll = (state.groupEditMode === 'all');
        const baseTargets = getMultiSelected3DTargets(targetEl);
        if (baseTargets.length > 1) {
            const allTargets = expandWithGroupTargets(baseTargets);
            allTargets.forEach(mem => {
                mem.depth = state.depth;
                recreateContentMeshes(mem);
            });
        } else {
            const activeEl = targetEl || getActiveElement();
            if (activeEl) activeEl.depth = newDepth;

            const groupMembers = (isGroupAll && activeEl && activeEl.groupId) ? elements.filter(e => e.groupId === activeEl.groupId) : null;
            if (groupMembers && groupMembers.length > 1) {
                groupMembers.forEach(mem => {
                    mem.depth = state.depth;
                    recreateContentMeshes(mem);
                });
            } else {
                const pair = getSurfacePair();
                if (isGroupAll && pair) {
                    pair.baseEl.depth = state.depth;
                    pair.childEl.depth = Math.max(1, Math.round(state.depth * 0.6));
                    recreateContentMeshes(pair.baseEl);
                    recreateContentMeshes(pair.childEl);
                } else {
                    recreateContentMeshes(activeEl);
                }
            }
        }
        syncControlsUI();
        notifyExternalUpdates();
        requestRender();
    }

    const STEPPER_CONFIGS = {
        pitch: {
            title: () => (state.dockTarget === 'sun' ? 'Güneş Eğimi' : 'X Eğim'),
            unit: '°',
            smallStep: 1,
            largeStep: 5,
            min: () => (state.dockTarget === 'sun' ? 5 : -360),
            max: () => (state.dockTarget === 'sun' ? 85 : 360),
            get: () => {
                if (state.dockTarget === 'sun') {
                    const rXZ = Math.sqrt(state.sunPosX * state.sunPosX + state.sunPosZ * state.sunPosZ);
                    const elev = Math.round(Math.atan2(state.sunPosY, Math.max(1, rXZ)) * 180 / Math.PI);
                    return Math.max(5, Math.min(85, elev));
                }
                return Math.round(state.itemPitch || 0);
            },
            set: (val) => {
                if (state.dockTarget === 'sun') {
                    val = Math.max(5, Math.min(85, val));
                    const R = Math.sqrt(state.sunPosX * state.sunPosX + state.sunPosY * state.sunPosY + state.sunPosZ * state.sunPosZ) || 800;
                    const azRad = Math.atan2(state.sunPosX, state.sunPosZ);
                    const elevRad = val * Math.PI / 180;
                    state.sunPosY = Math.round(R * Math.sin(elevRad));
                    const newRXZ = R * Math.cos(elevRad);
                    state.sunPosX = Math.round(newRXZ * Math.sin(azRad));
                    state.sunPosZ = Math.round(newRXZ * Math.cos(azRad));
                    updateLighting();
                    updateGizmoPositions();
                    notifyExternalUpdates();
                    requestRender();
                    return;
                }
                val = Math.max(-360, Math.min(360, val));
                const oldVal = state.itemPitch || 0;
                const deltaPitch = val - oldVal;
                state.itemPitch = val;
                const el = getActiveElement();
                if (el) {
                    el.itemPitch = val;
                    if (el.isFence || el.isBaseAligned) el.planePitch = val;
                }
                updateContentTransform();
                syncControlsUI();
                notifyExternalUpdates();
                requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && deltaPitch !== 0) {
                    window.ThreeDGrouping.propagateRotationDelta(getActiveElement(), 0, deltaPitch, 0, 'item');
                } else if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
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
            title: () => (state.dockTarget === 'sun' ? 'Güneş Açısı' : 'Y Yatay'),
            unit: '°',
            smallStep: 1,
            largeStep: 5,
            min: -360,
            max: 360,
            get: () => {
                if (state.dockTarget === 'sun') {
                    let az = Math.round(Math.atan2(state.sunPosX, state.sunPosZ) * 180 / Math.PI);
                    while (az > 180) az -= 360;
                    while (az < -180) az += 360;
                    return az;
                }
                return Math.round(state.planeLocalRot || 0);
            },
            set: (val) => {
                if (state.dockTarget === 'sun') {
                    while (val > 180) val -= 360;
                    while (val < -180) val += 360;
                    const rXZ = Math.max(50, Math.sqrt(state.sunPosX * state.sunPosX + state.sunPosZ * state.sunPosZ));
                    const rad = val * Math.PI / 180;
                    state.sunPosX = Math.round(rXZ * Math.sin(rad));
                    state.sunPosZ = Math.round(rXZ * Math.cos(rad));
                    state.lightAngle = (val + 360) % 360;
                    updateLighting();
                    updateGizmoPositions();
                    notifyExternalUpdates();
                    requestRender();
                    return;
                }
                val = Math.max(-360, Math.min(360, val));
                const oldVal = state.planeLocalRot || 0;
                let deltaYaw = val - oldVal;
                while (deltaYaw > 180) deltaYaw -= 360;
                while (deltaYaw < -180) deltaYaw += 360;
                state.planeLocalRot = val;
                const el = getActiveElement();
                if (el) el.planeLocalRot = val;
                updateContentTransform();
                syncControlsUI();
                notifyExternalUpdates();
                requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && deltaYaw !== 0) {
                    window.ThreeDGrouping.propagateRotationDelta(getActiveElement(), deltaYaw, 0, 0, 'item');
                } else if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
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
            title: () => (state.dockTarget === 'sun' ? 'Güneş Yatırma' : 'Z Yatır'),
            unit: '°',
            smallStep: 1,
            largeStep: 5,
            min: () => (state.dockTarget === 'sun' ? -90 : -360),
            max: () => (state.dockTarget === 'sun' ? 90 : 360),
            get: () => {
                if (state.dockTarget === 'sun') {
                    let tilt = Math.round(Math.atan2(state.sunPosX, Math.max(1, state.sunPosY)) * 180 / Math.PI);
                    return Math.max(-90, Math.min(90, tilt));
                }
                return Math.round(state.itemRoll || 0);
            },
            set: (val) => {
                val = state.dockTarget === 'sun' ? Math.max(-90, Math.min(90, val)) : Math.max(-360, Math.min(360, val));
                if (state.dockTarget === 'sun') {
                    const rXY = Math.max(50, Math.sqrt(state.sunPosX * state.sunPosX + state.sunPosY * state.sunPosY));
                    const rad = val * Math.PI / 180;
                    state.sunPosX = Math.round(rXY * Math.sin(rad));
                    state.sunPosY = Math.round(rXY * Math.cos(rad));
                    updateLighting();
                    updateGizmoPositions();
                    notifyExternalUpdates();
                    requestRender();
                    return;
                }
                const oldVal = state.itemRoll || 0;
                let deltaRoll = val - oldVal;
                while (deltaRoll > 180) deltaRoll -= 360;
                while (deltaRoll < -180) deltaRoll += 360;
                state.itemRoll = val;
                const el = getActiveElement();
                if (el) el.itemRoll = val;
                updateContentTransform();
                syncControlsUI();
                notifyExternalUpdates();
                requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && deltaRoll !== 0) {
                    window.ThreeDGrouping.propagateRotationDelta(getActiveElement(), 0, 0, deltaRoll, 'item');
                } else if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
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
            title: () => (state.dockTarget === 'sun' ? 'Güneş Derinliği' : 'Derinlik'),
            unit: 'px',
            smallStep: () => (state.dockTarget === 'sun' ? 20 : 1),
            largeStep: () => (state.dockTarget === 'sun' ? 100 : 5),
            min: () => (state.dockTarget === 'sun' ? -1200 : 0),
            max: () => (state.dockTarget === 'sun' ? 1200 : 500),
            get: () => {
                if (state.dockTarget === 'sun') {
                    return Math.round(state.sunPosZ || 450);
                }
                return Math.round(state.depth !== undefined ? state.depth : 16);
            },
            set: (val) => {
                if (state.dockTarget === 'sun') {
                    val = Math.max(-1200, Math.min(1200, val));
                    state.sunPosZ = val;
                    updateLighting();
                    updateGizmoPositions();
                    notifyExternalUpdates();
                    requestRender();
                    return;
                }
                val = Math.max(0, Math.min(500, val));
                const el = getActiveElement();
                applyDepthChange(val, el);
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
            }
        },
        width: {
            title: () => (state.dockTarget === 'sun' ? 'Güneş Konumu X' : 'Genişlik'),
            unit: () => (state.dockTarget === 'sun' ? 'px' : '%'),
            smallStep: () => (state.dockTarget === 'sun' ? 20 : 5),
            largeStep: () => (state.dockTarget === 'sun' ? 100 : 25),
            min: () => (state.dockTarget === 'sun' ? -1000 : 30),
            max: () => (state.dockTarget === 'sun' ? 1000 : 400),
            get: () => {
                if (state.dockTarget === 'sun') {
                    return Math.round(state.sunPosX || 280);
                }
                const el = getActiveElement();
                const sX = (el && el.scaleX !== undefined) ? el.scaleX : (state.scaleX !== undefined ? state.scaleX : 1.0);
                return Math.round(sX * 100);
            },
            set: (val) => {
                if (state.dockTarget === 'sun') {
                    val = Math.max(-1000, Math.min(1000, val));
                    state.sunPosX = val;
                    updateLighting();
                    updateGizmoPositions();
                    notifyExternalUpdates();
                    requestRender();
                    return;
                }
                val = Math.max(30, Math.min(400, val));
                const scaleVal = val / 100;
                state.scaleX = scaleVal;
                const el = getActiveElement();
                if (el) {
                    el.scaleX = scaleVal;
                    updateContentTransform(el);
                    if (state.groupEditMode === 'all' && el.groupId) {
                        elements.filter(m => m.groupId === el.groupId).forEach(m => {
                            m.scaleX = scaleVal;
                            updateContentTransform(m);
                        });
                    }
                }
                syncControlsUI();
                notifyExternalUpdates();
                requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
            }
        },
        elevation: {
            title: () => (state.dockTarget === 'sun' ? 'Güneş Yüksekliği' : 'Yükseklik'),
            unit: 'px',
            smallStep: () => (state.dockTarget === 'sun' ? 20 : 2),
            largeStep: () => (state.dockTarget === 'sun' ? 100 : 10),
            min: () => (state.dockTarget === 'sun' ? -600 : -100),
            max: () => (state.dockTarget === 'sun' ? 1200 : 300),
            get: () => {
                if (state.dockTarget === 'sun') {
                    return Math.round(state.sunPosY || 600);
                }
                return Math.round(state.planeElevation || 0);
            },
            set: (val) => {
                if (state.dockTarget === 'sun') {
                    val = Math.max(-600, Math.min(1200, val));
                    state.sunPosY = val;
                    updateLighting();
                    updateGizmoPositions();
                    notifyExternalUpdates();
                    requestRender();
                    return;
                }
                val = Math.max(-100, Math.min(300, val));
                const oldVal = state.planeElevation || 0;
                const deltaElev = val - oldVal;
                state.planeElevation = val;
                const el = getActiveElement();
                if (el) el.planeElevation = val;
                updateContentTransform();
                syncControlsUI();
                notifyExternalUpdates();
                requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateDragDelta === 'function' && deltaElev !== 0) {
                    window.ThreeDGrouping.propagateDragDelta(getActiveElement(), 0, 0, deltaElev);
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
            get: () => Math.round((state.heightScale || 1.0) * 100),
            set: (val) => {
                val = Math.max(30, Math.min(400, val));
                state.heightScale = val / 100;
                const el = getActiveElement();
                if (el) {
                    el.heightScale = state.heightScale;
                    updateContentTransform(el);
                    if (state.groupEditMode === 'all' && el.groupId) {
                        elements.filter(m => m.groupId === el.groupId).forEach(m => {
                            m.heightScale = state.heightScale;
                            updateContentTransform(m);
                        });
                    }
                }
                syncControlsUI();
                notifyExternalUpdates();
                requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
            }
        }
    };

    function getStepperConfig(propKey) {
        let key = propKey;
        const curEl = getActiveElement();
        if (state.dockTarget !== 'sun' && key === 'elevation' && curEl && (curEl.isBaseAligned || curEl.isFence)) {
            key = 'height';
        }
        const raw = STEPPER_CONFIGS[key];
        if (!raw) return null;
        return {
            key: key,
            title: typeof raw.title === 'function' ? raw.title() : raw.title,
            unit: typeof raw.unit === 'function' ? raw.unit() : raw.unit,
            smallStep: typeof raw.smallStep === 'function' ? raw.smallStep() : raw.smallStep,
            largeStep: typeof raw.largeStep === 'function' ? raw.largeStep() : raw.largeStep,
            min: typeof raw.min === 'function' ? raw.min() : raw.min,
            max: typeof raw.max === 'function' ? raw.max() : raw.max,
            get: raw.get,
            set: raw.set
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

    function openDockStepperPopover(propKey, targetBtn) {
        const popover = document.getElementById('dock3DStepperPopover');
        const cfg = getStepperConfig(propKey);
        if (!popover || !cfg) return;

        // Aynı butona tekrar tıklandıysa popover'ı kapat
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

    let holdTimer = null;
    let repeatInterval = null;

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

    function bindHoldStepper(btn, direction) {
        if (!btn) return;

        function start(e) {
            if (e.button !== undefined && e.button !== 0) return; // Sadece sol tık
            e.stopPropagation();

            // İlk adımı hemen işlet
            stepCurrentProp(direction);

            stopHoldRepeat();

            // 320ms basılı tutulursa sürekli hızlı akış başlat (her 50ms)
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

        // Mousedown ile tetiklendiği için click olayında mükerrer adımı engelle
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
        });

        // Klavye ile erişim için Space/Enter tuşları
        btn.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                stepCurrentProp(direction);
            }
        });
    }

    let isCommittingDirectInput = false;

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

    function cancelDirectInput() {
        const badgeEl = document.getElementById('stepperBadge');
        const directInput = document.getElementById('stepperDirectInput');
        if (!directInput || directInput.style.display === 'none') return;
        directInput.style.display = 'none';
        if (badgeEl) badgeEl.style.display = '';
    }

    function closeDockStepperPopover() {
        stopHoldRepeat();
        cancelDirectInput();
        const popover = document.getElementById('dock3DStepperPopover');
        if (popover) popover.style.display = 'none';
        document.querySelectorAll('.dock-3d-btn[data-prop]').forEach(b => b.classList.remove('popover-open'));
        currentStepperProp = null;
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

    function updateStepPillUI() {
        const smallBtn = document.getElementById('stepSmallBtn');
        const largeBtn = document.getElementById('stepLargeBtn');
        if (smallBtn) smallBtn.classList.toggle('active', currentStepMode === 'small');
        if (largeBtn) largeBtn.classList.toggle('active', currentStepMode === 'large');
    }

    function updateDock3DControlsState() {
        if (window.DockContextManager) {
            if (state.active && state.selected) {
                window.DockContextManager.on3DElementSelected(getActiveElement());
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
        const panelOpenNow = isStudioPanelOpen();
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
            const active3DEl = getActiveElement();
            revertDockBtn.style.display = (state.active && state.selected && active3DEl && active3DEl.source2DSnapshot) ? 'inline-flex' : 'none';
        }

        const dock3D = document.getElementById('dock3DControls');
        const divider = document.getElementById('dock3DDivider');
        if (!dock3D) return;

        // 🌟 3D stüdyo açık olduğu sürece alt dock kontrolleri DAİMA görünür olmalıdır
        if (!state.active) {
            dock3D.style.display = 'none';
            if (divider) divider.style.display = 'none';
            closeDockStepperPopover();
            return;
        }

        dock3D.style.display = 'inline-flex';
        if (divider) divider.style.display = 'none';

        // 2D element kontrollerini gizle ki 3D kontrolleriyle çakışmasın
        const dock2D = document.getElementById('dock2DControls');
        const dock2DDiv = document.getElementById('dock2DDivider');
        if (dock2D) dock2D.style.display = 'none';
        if (dock2DDiv) dock2DDiv.style.display = 'none';

        if (window.DockContextManager) {
            if (state.selected) {
                window.DockContextManager.on3DElementSelected(getActiveElement());
            }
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

        if (btnX) btnX.title = isSun ? "Güneş Dikey Eğim Açısı" : "X Eğim Açısı";
        if (btnY) btnY.title = isSun ? "Güneş Yatay Dönüş Açısı" : "Y Yatay Açısı";
        if (btnZ) btnZ.title = isSun ? "Güneş Yanal Yatırma Açısı" : "Z Yatırma Açısı";
        if (btnDepth) btnDepth.title = isSun ? "Güneş Derinlik Konumu (Z)" : "3D Kalınlık ve Derinlik";
        if (btnWidth) btnWidth.title = isSun ? "Güneş Yatay Konumu (X)" : "Öge Genişliği";
        if (btnElev) btnElev.title = isSun ? "Güneş Yükseklik Konumu (Y)" : "Yerden Yükseklik";

        // Canlı stepper açık ise değer rozetini ve başlığını güncelle
        if (currentStepperProp) {
            const cfg = getStepperConfig(currentStepperProp);
            if (cfg) {
                const titleEl = document.getElementById('stepperTitle');
                const badgeEl = document.getElementById('stepperBadge');
                const directInput = document.getElementById('stepperDirectInput');
                if (titleEl) titleEl.textContent = cfg.title;
                if (badgeEl && (!directInput || directInput.style.display === 'none')) {
                    badgeEl.textContent = cfg.get() + cfg.unit;
                }
            }
        }
    }

    function initDock3DControls() {
        const btnFree = document.getElementById('dock3DBtnFree');
        if (btnFree && btnFree.dataset.bound !== 'true') {
            btnFree.dataset.bound = 'true';
            btnFree.onclick = () => {
                toggleGizmoMode(false);
                updateDock3DControlsState();
            };
        }

        const btnGizmo = document.getElementById('dock3DBtnGizmo');
        if (btnGizmo && btnGizmo.dataset.bound !== 'true') {
            btnGizmo.dataset.bound = 'true';
            btnGizmo.onclick = () => {
                toggleGizmoMode(true);
                updateDock3DControlsState();
            };
        }

        const dock3D = document.getElementById('dock3DControls');
        if (!dock3D || dock3D.dataset.bound === 'true') return;
        dock3D.dataset.bound = 'true';

        const targetItemBtn = dock3D.querySelector('#dock3DTargetItemBtn');
        if (targetItemBtn) {
            targetItemBtn.onclick = () => {
                state.dockTarget = 'item';
                state.sunGizmoVisible = false;
                setSelected(true);
                updateDock3DControlsState();
                refreshDockStepperPopoverUI();
            };
        }

        const targetSunBtn = dock3D.querySelector('#dock3DTargetSunBtn');
        if (targetSunBtn) {
            targetSunBtn.onclick = () => {
                const nextVis = !(state.dockTarget === 'sun' && state.sunGizmoVisible);
                toggleSunGizmo(nextVis);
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

        // 🌟 Stepper Tetikleyici Butonlar (X Eğim, Y Yatay, Z Yatır, Derinlik, Yükseklik)
        dock3D.querySelectorAll('.dock-3d-btn[data-prop]').forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                const prop = btn.getAttribute('data-prop');
                openDockStepperPopover(prop, btn);
            };
        });

        // 🌟 Stepper Popover Olay Dinleyicileri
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

            if (btnDown) {
                bindHoldStepper(btnDown, -1);
            }
            if (btnUp) {
                bindHoldStepper(btnUp, 1);
            }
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
                    if (e.key === 'Enter') {
                        commitDirectInput();
                    } else if (e.key === 'Escape') {
                        cancelDirectInput();
                    }
                };
                directInput.onblur = () => {
                    commitDirectInput();
                };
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
        if (centerBtn) {
            centerBtn.onclick = () => {
                centerOnScreen();
            };
        }

        const resetBtn = dock3D.querySelector('#dock3DResetBtn');
        if (resetBtn) {
            resetBtn.onclick = () => {
                resetToDefaults();
            };
        }
    }

    /**
     * 12. Kayan Pro Kontrol Panelini Dinamik Oluşturma (Faz 3)
     */
    function ensureStudioPanel() {
        let panel = document.getElementById('threeDStudioPanel');
        if (panel) return panel;

        panel = document.createElement('div');
        panel.id = 'threeDStudioPanel';
        panel.className = 'three-d-panel';
        panel.style.display = 'none';

        panel.innerHTML = `
            <div id="threeDPanelHeader" class="three-d-header">
                <div class="three-d-title">
                    <i class="fas fa-cube" style="color:#0ea5e9;"></i>
                    <span>3D Düzlem & Metin</span>
                </div>
                <div class="three-d-header-actions">
                    <button id="threeDResetBtn" title="Varsayılana Sıfırla" class="three-d-icon-btn"><i class="fas fa-rotate-left"></i></button>
                    <button id="threeDVisHeaderBtn" title="Görünürlüğü Aç/Kapat" class="three-d-icon-btn"><i class="fas fa-eye"></i></button>
                    <button id="threeDCloseBtn" title="Kapat" class="three-d-icon-btn"><i class="fas fa-times"></i></button>
                </div>
            </div>

            <!-- 🌟 ÇOKLU ÖGE SEÇİCİ VE DOĞRUDAN METİN DÜZENLEME ÇUBUĞU -->
            <div id="threeDMultiElementBar" class="three-d-multi-bar" style="display:flex; flex-direction:column; gap:6px; align-items:stretch;">
                <div style="display:flex; align-items:center; gap:6px; width:100%;">
                    <span style="font-size:11px; font-weight:700; color:#64748b; text-transform:uppercase; white-space:nowrap;">Öge:</span>
                    <select id="threeDElementSelector" class="three-d-multi-select" style="flex:1; min-width:0;">
                    </select>
                    <button type="button" id="threeDAddNewElementBtn" class="three-d-add-btn" title="Tuvale Yeni Bir 3D Öge Ekle">
                        <i class="fas fa-plus"></i> Yeni 3D
                    </button>
                    <button type="button" id="threeDDuplicateElementBtn" class="three-d-add-btn" title="Seçili 3D Ögeyi Çoğalt" style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); color:#38bdf8;">
                        <i class="fas fa-clone"></i> Çoğalt
                    </button>
                    <button type="button" id="threeDLayerUpBtn" class="three-d-icon-btn" title="Seçili Ögeyi 1 Katman Öne Al" style="width:26px; height:26px; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); color:#38bdf8; border-radius:6px; cursor:pointer; display:flex; align-items:center; justify-content:center; font-size:11px;">
                        <i class="fas fa-chevron-up"></i>
                    </button>
                    <button type="button" id="threeDLayerDownBtn" class="three-d-icon-btn" title="Seçili Ögeyi 1 Katman Geriye At" style="width:26px; height:26px; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); color:#94a3b8; border-radius:6px; cursor:pointer; display:flex; align-items:center; justify-content:center; font-size:11px;">
                        <i class="fas fa-chevron-down"></i>
                    </button>
                </div>
                <!-- 🌟 Başlıkta Belirtilen 3D Öge İsmi / Metni Doğrudan Düzenleme -->
                <div class="three-d-header-title-box">
                    <i class="fas fa-pen" style="font-size:11px; color:#0ea5e9;"></i>
                    <input type="text" id="threeDHeaderTextInput" class="three-d-header-title-input" placeholder="3D Öge Metni / Başlığı Girin..." value="${state.text || ''}" title="3D metni buradan doğrudan düzenleyin">
                </div>
            </div>

            <div id="threeDLoadingStatus" class="three-d-loading" style="display:none;">
                <i class="fas fa-circle-notch fa-spin"></i> 3D Motoru Hazırlanıyor...
            </div>

            <div class="three-d-body custom-scrollbar">
                <!-- 🌟 0. GRUP & YÜZEY BİRLEŞİMİ AYARLARI (Seçili öge bir gruba dahilse görünür) -->
                <div class="three-d-section" id="threeDGroupControlsSection" style="display:none; margin-bottom:12px;">
                    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
                        <div class="three-d-section-title" style="margin-bottom:0; display:flex; align-items:center; gap:6px;">
                            <i class="fas fa-layer-group"></i> GRUP VE YÜZEY AYARLARI
                        </div>
                        <button type="button" id="threeDUngroupBtn" class="three-d-btn-group-action" style="padding:3px 8px; font-size:10px; width:auto; border-radius:4px;" title="Grubu ayır ve ögeleri bağımsız yap">
                            <i class="fas fa-unlink"></i> Grubu Ayır
                        </button>
                    </div>

                    <!-- Düzenleme Modu ve Öge Seçimi -->
                    <div style="font-size:10.5px; font-weight:700; color:#475569; margin-bottom:6px; display:flex; align-items:center; justify-content:space-between;">
                        <span>Düzenleme Modu:</span>
                        <span id="threeDActiveMemberBadge" style="font-size:10px; font-weight:600; color:#0284c7;">Tüm Grup Seçili</span>
                    </div>

                    <!-- Birlikte Düzenle Butonu (İki alt butonun genişliğinde tam boy) -->
                    <div style="margin-bottom:6px;">
                        <button type="button" id="threeDGroupEditAllBtn" class="three-d-btn-group-action active" style="width:100%; justify-content:center; gap:6px; padding:6px 10px; font-size:11px;" title="Tüm grubu birlikte yönetir (boyut, renk, kalınlık, konum)">
                            <i class="fa-solid fa-link"></i> Birlikte Düzenle
                        </button>
                    </div>

                    <!-- Zemin ve Ön Yüz Ayrı Seçim Butonları -->
                    <div id="threeDGroupMembersList" style="display:flex; gap:6px; margin-bottom:8px;">
                    </div>

                    <!-- Yüzey Rolünü Değiştir Butonu -->
                    <div style="margin-bottom:10px;">
                        <button type="button" id="threeDQuickSwapBtn" class="three-d-btn-group-action" style="width:100%; justify-content:center; gap:6px; padding:5px 10px; font-size:10.5px;" title="Zemin ve ön yüz rollerini birbirleriyle değiştirir">
                            <i class="fa-solid fa-right-left"></i> Rol Değiştir
                        </button>
                    </div>

                    <!-- Yüzey Üzerinde Konumlandırma (Dikey, Yatay, İçeri / Dışarı ve Açı) -->
                    <div id="threeDSurfacePositionControls" style="display:flex; flex-direction:column; gap:8px; padding-top:8px; border-top:1px solid rgba(226,232,240,0.6);">
                        <div class="three-d-row" style="flex-direction:column; align-items:stretch; gap:4px;">
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <span class="three-d-label" style="width:auto;">Dikey Konum:</span>
                                <span id="threeDSurfaceVertOffsetVal" class="three-d-val" style="color:#0ea5e9; font-weight:700;">0px</span>
                            </div>
                            <input type="range" id="threeDSurfaceVertOffsetInput" min="-500" max="500" step="1" value="0" class="three-d-slider-range" style="width:100%;" title="Ön yüzün zemin üzerinde serbest dikey konumu">
                        </div>

                        <div class="three-d-row" style="flex-direction:column; align-items:stretch; gap:4px;">
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <span class="three-d-label" style="width:auto;">Yatay Konum:</span>
                                <span id="threeDSurfaceHorizOffsetVal" class="three-d-val" style="color:#0ea5e9; font-weight:700;">0px</span>
                            </div>
                            <input type="range" id="threeDSurfaceHorizOffsetInput" min="-500" max="500" step="1" value="0" class="three-d-slider-range" style="width:100%;" title="Ön yüzün zemin üzerinde serbest yatay konumu">
                        </div>

                        <div class="three-d-row" style="flex-direction:column; align-items:stretch; gap:4px;">
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <span class="three-d-label" style="width:auto;">İçeri / Dışarı:</span>
                                <span id="threeDSurfaceOffsetVal" class="three-d-val" style="color:#0ea5e9; font-weight:700;">+2.5px</span>
                            </div>
                            <input type="range" id="threeDSurfaceOffsetInput" min="-200" max="200" step="0.5" value="2.5" class="three-d-slider-range" style="width:100%;" title="Ön yüzün zeminin önüne, içine veya arkasına derinlik mesafesi">
                        </div>

                        <!-- Hızlı Derinlik Ayarları: Dışarıda, Yüzeyde, İçeride, Arkasında -->
                        <div style="display:grid; grid-template-columns:1fr 1fr 1fr 1fr; gap:4px; margin-bottom:2px;">
                            <button type="button" id="threeDQuickOutBtn" class="three-d-btn-group-action" style="padding:4px 2px; font-size:10px; justify-content:center;" title="Ön yüzü zeminden dışarı çıkarır">
                                Dışarıda
                            </button>
                            <button type="button" id="threeDQuickFlushBtn" class="three-d-btn-group-action" style="padding:4px 2px; font-size:10px; justify-content:center;" title="Ön yüzü zemin yüzeyine tam oturtur">
                                Yüzeyde
                            </button>
                            <button type="button" id="threeDQuickInBtn" class="three-d-btn-group-action" style="padding:4px 2px; font-size:10px; justify-content:center;" title="Ön yüzü zemin içine gömer">
                                İçeride
                            </button>
                            <button type="button" id="threeDQuickBackBtn" class="three-d-btn-group-action" style="padding:4px 2px; font-size:10px; justify-content:center;" title="Ön yüzü zeminin arkasına geçirir">
                                Arkasında
                            </button>
                        </div>

                        <div class="three-d-row" style="flex-direction:column; align-items:stretch; gap:4px;">
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <span class="three-d-label" style="width:auto;">Yüzey Açısı:</span>
                                <span id="threeDSurfaceAngleVal" class="three-d-val" style="color:#0ea5e9; font-weight:700;">0°</span>
                            </div>
                            <input type="range" id="threeDSurfaceAngleInput" min="-180" max="180" step="1" value="0" class="three-d-slider-range" style="width:100%;" title="Ön yüzün zemin üzerindeki dönüş açısı">
                        </div>

                        <div>
                            <button type="button" id="threeDSurfaceCenterBtn" class="three-d-btn-group-action" style="width:100%; justify-content:center; gap:6px; padding:4px 10px; font-size:10.5px;" title="Ön yüz ögesini zemin üzerinde tam merkeze hizalar">
                                <i class="fa-solid fa-arrows-to-dot"></i> Yüzeyde Ortala
                            </button>
                        </div>
                    </div>
                </div>

                <!-- 1. ÖGE TÜRÜ SEÇİMİ -->
                <div class="three-d-section" id="threeDTypeSection">
                    <div class="three-d-section-title" id="threeDTypeSectionToggle" style="cursor:pointer; display:flex; align-items:center; justify-content:space-between; user-select:none;" title="Öge Türleri Menüsünü Aç veya Kapat">
                        <span><i class="fas fa-cube" style="color:#0ea5e9;"></i> 3D ÖGE TÜRÜ</span>
                        <i class="fas fa-chevron-down" id="threeDTypeChevron" style="font-size:10px; transition:transform 0.2s;"></i>
                    </div>
                    <!-- 🌟 Birebir 3D Öge Butonu -->
                    <div style="margin-bottom:8px;" id="threeDExactBtnWrap">
                        <button class="three-d-elem-btn active" data-type="element_3d" id="threeDElemExactBtn" style="width:100%; display:none; padding:8px 12px; justify-content:center; gap:8px;" title="Kütüphaneden veya tuvalden seçilen orijinal 2D ögenin birebir 3D hali">
                            <i class="fas fa-cube" style="color:#0ea5e9; font-size:14px;"></i> <span id="threeDElemExactBtnLabel">Birebir 3D Öge</span>
                        </button>
                    </div>
                    <div id="threeDElemTypesContainer" style="display:none;">
                        <div class="three-d-elem-subhead">Standart 3D Kalıplar</div>
                        <div class="three-d-elem-grid">
                            <button class="three-d-elem-btn" data-type="text"><i class="fas fa-font"></i> Metin</button>
                            <button class="three-d-elem-btn" data-type="pin"><i class="fas fa-map-marker-alt"></i> 3D İğne</button>
                            <button class="three-d-elem-btn" data-type="arrow"><i class="fas fa-arrow-up"></i> 3D Yön Oku</button>
                            <button class="three-d-elem-btn" data-type="combo_pin"><i class="fas fa-map-pin"></i> İğne & Metin</button>
                            <button class="three-d-elem-btn" data-type="combo_arrow"><i class="fas fa-location-arrow"></i> Ok & Metin</button>
                        </div>
                        <div class="three-d-elem-subhead" style="margin-top:8px;">Rozetler & İkon</div>
                        <div class="three-d-elem-grid">
                            <button class="three-d-elem-btn" data-type="badge_pill" title="Kapsül Rozet"><i class="fas fa-capsules"></i> Kapsül Rozet</button>
                            <button class="three-d-elem-btn" data-type="badge_shield" title="Güvenlik Kalkanı"><i class="fas fa-shield-halved"></i> Kalkan Rozet</button>
                            <button class="three-d-elem-btn" data-type="badge_card" title="Bilgi Kartı / Plaket"><i class="fas fa-id-card"></i> Plaket Kart</button>
                            <button class="three-d-elem-btn" data-type="badge_coin" title="Dairesel Madalyon"><i class="fas fa-coins"></i> Madalyon</button>
                            <button class="three-d-elem-btn" data-type="icon_3d" title="3D Bağımsız İkon"><i class="fas fa-gem"></i> 3D İkon</button>
                        </div>
                        <div class="three-d-elem-subhead" style="margin-top:8px;">Emlak & Çit Stili</div>
                        <div class="three-d-elem-grid" id="threeDEstateStylesGrid">
                            <button type="button" class="three-d-elem-btn three-d-estate-btn" data-estate-id="fence_panel_green" title="Yeşil Panel Çit"><i class="fas fa-border-all"></i> Panel Çit</button>
                            <button type="button" class="three-d-elem-btn three-d-estate-btn" data-estate-id="fence_wire_mesh" title="Galvaniz Tel Örgü"><i class="fas fa-bars"></i> Tel Örgü</button>
                            <button type="button" class="three-d-elem-btn three-d-estate-btn" data-estate-id="fence_stone_wall" title="Doğal Taş Duvar"><i class="fas fa-cubes-stacked"></i> Taş Duvar</button>
                            <button type="button" class="three-d-elem-btn three-d-estate-btn" data-estate-id="fence_grass_modern" title="Modern Çim Çit"><i class="fas fa-seedling"></i> Çim Çit</button>
                            <button type="button" class="three-d-elem-btn three-d-estate-btn" data-estate-id="fence_wood_picket" title="Beyaz Ahşap Çit"><i class="fas fa-grip-lines-vertical"></i> Ahşap Çit</button>
                            <button type="button" class="three-d-elem-btn three-d-estate-btn" data-estate-id="bld_bungalow_wood" title="Ahşap Bungalov"><i class="fas fa-campground"></i> Bungalov</button>
                            <button type="button" class="three-d-elem-btn three-d-estate-btn" data-estate-id="sign_for_sale_luxury" title="Lüks Satılık Tabela"><i class="fas fa-sign-hanging"></i> Tabela</button>
                            <button type="button" class="three-d-elem-btn three-d-estate-btn" data-estate-id="bld_modern_villa" title="Modern Villa"><i class="fas fa-house-chimney"></i> Villa</button>
                        </div>
                    </div>
                </div>

                <!-- 🌟 2D'YE GERİ DÖNÜŞ -->
                <button type="button" class="btn-action" id="threeDRevertTo2DBtn" style="display:none; width:100%; margin-bottom:10px; justify-content:center;" title="Seçili 3D ögeyi 2D haline geri döndür">
                    <i class="fa-solid fa-layer-group"></i> 2D'ye Dön
                </button>

                <!-- 🌟 1A. BİREBİR 3D ÖGE BİLGİ KARTI & ŞEKİL SEÇİCİ -->
                <div class="three-d-section" id="threeDExactSection" style="display:none; margin-bottom:12px;">
                    <span id="threeDExactItemTitle" style="display:none;"></span>
                    <span id="threeDExactShapeBadge" style="display:none;"></span>

                    <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:6px;">
                        <button type="button" class="three-d-shape-mode-btn active" id="threeDShapeModeSilhouette" data-mode="silhouette" title="İkonun kendi dış konturlarıyla katı 3D nesne">Katı Silüet</button>
                        <button type="button" class="three-d-shape-mode-btn" id="threeDShapeModeCoin" data-mode="coin" title="Dairesel rozet madalyon zemininde">Daire Rozet</button>
                        <button type="button" class="three-d-shape-mode-btn" id="threeDShapeModeCard" data-mode="card" title="Köşeleri yuvarlatılmış kart plaketi zemininde">Kart Plaket</button>
                    </div>

                    <div id="threeDExactPlaqueColorRow" style="display:none; margin-top:10px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.08);">
                        <div style="font-size:11px; font-weight:700; color:#64748b; margin-bottom:6px;">🎨 PLAKET / ZEMİN RENGİ</div>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <div class="three-d-color-item" style="flex:1;">
                                <span class="three-d-color-lbl">Zemin:</span>
                                <input type="color" id="threeDExactBadgeBgColor" value="${state.badgeBgColor || '#ffffff'}" class="three-d-color-picker">
                            </div>
                            <div class="three-d-color-item" style="flex:1;">
                                <span class="three-d-color-lbl">Yan Kalınlık:</span>
                                <input type="color" id="threeDExactSideColor" value="${state.sideColor || '#94a3b8'}" class="three-d-color-picker">
                            </div>
                        </div>
                        <div style="display:flex; gap:4px; margin-top:6px;">
                            <button type="button" class="three-d-plaque-chip" data-bg="#ffffff" data-side="#94a3b8" style="flex:1; padding:3px 2px; font-size:10px; background:#f8fafc; color:#0f172a; border-radius:4px; border:1px solid #cbd5e1; cursor:pointer; font-weight:600;">⚪ Beyaz</button>
                            <button type="button" class="three-d-plaque-chip" data-bg="#fef08a" data-side="#ca8a04" style="flex:1; padding:3px 2px; font-size:10px; background:#fef08a; color:#713f12; border-radius:4px; border:1px solid #eab308; cursor:pointer; font-weight:600;">🟡 Altın</button>
                            <button type="button" class="three-d-plaque-chip" data-bg="#0284c7" data-side="#0369a1" style="flex:1; padding:3px 2px; font-size:10px; background:#0284c7; color:#ffffff; border-radius:4px; border:1px solid #0369a1; cursor:pointer; font-weight:600;">🔵 Mavi</button>
                            <button type="button" class="three-d-plaque-chip" data-bg="#dc2626" data-side="#991b1b" style="flex:1; padding:3px 2px; font-size:10px; background:#dc2626; color:#ffffff; border-radius:4px; border:1px solid #991b1b; cursor:pointer; font-weight:600;">🔴 Kırmızı</button>
                            <button type="button" class="three-d-plaque-chip" data-bg="#0f172a" data-side="#334155" style="flex:1; padding:3px 2px; font-size:10px; background:#0f172a; color:#f8fafc; border-radius:4px; border:1px solid #334155; cursor:pointer; font-weight:600;">⚫ Koyu</button>
                        </div>
                    </div>
                </div>

                <!-- 🌟 1B. 3D ROZET & İKON AYARLARI -->
                <div class="three-d-section" id="threeDBadgeSection" style="display:none;">
                    <div class="three-d-section-title"><i class="fa-solid fa-tag" style="color:#0284c7; margin-right:6px;"></i>3D ROZET & İKON AYARLARI</div>
                    
                    <!-- İkon Seçimi & Önizleme -->
                    <div class="three-d-badge-icon-row">
                        <div class="three-d-selected-icon-preview" id="threeDSelectedIconPreview" title="Seçili İkon Önizleme">
                        </div>
                        <div style="flex:1; display:flex; gap:6px;">
                            <button type="button" id="threeDOpenIconPickerBtn" class="three-d-icon-picker-btn">
                                <i class="fas fa-icons"></i> İkon Seç
                            </button>
                            <button type="button" id="threeDRemoveIconBtn" class="three-d-icon-clear-btn" title="İkonsuz Kullan">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    </div>

                    <!-- Öge Görünüm Modu: 3D Kabartma vs Yassı Resim -->
                    <div id="threeDBadgeElementModeRow" style="margin-top:8px; margin-bottom:8px;">
                        <div style="font-size:10px; font-weight:700; color:#64748b; margin-bottom:4px;">ÖGE GÖRÜNÜMÜ:</div>
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                            <button type="button" class="three-d-badge-mode-btn active" id="threeDBadgeModeEmboss" data-mode="emboss" title="Ögeyi 3D kabartma heykelcik olarak rozet üzerine yerleştirir">
                                <i class="fas fa-layer-group"></i> 3D Kabartma
                            </button>
                            <button type="button" class="three-d-badge-mode-btn" id="threeDBadgeModeFlat" data-mode="flat" title="Ögeyi rozet yüzeyine düz baskı resim olarak basar">
                                <i class="fas fa-image"></i> Yassı Resim
                            </button>
                        </div>
                    </div>

                    <!-- 🌟 3D Kabartma & Öge Konum/Boyut Sliderları -->
                    <div id="threeDBadgeSliderControls" style="display:flex; flex-direction:column; gap:8px; margin-top:8px; margin-bottom:8px; padding-top:6px; border-top:1px solid rgba(226,232,240,0.6);">
                        <!-- Kabartma Yüksekliği (Sadece 3D Kabartma Modunda) -->
                        <div class="three-d-row" id="threeDBadgeEmbossDepthRow" style="flex-direction:column; align-items:stretch; gap:4px;">
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <span class="three-d-label" style="width:auto;">Kabartma Yüksekliği:</span>
                                <span id="threeDBadgeEmbossDepthVal" class="three-d-val" style="color:#0ea5e9; font-weight:700;">${state.embossDepth || 12}px</span>
                            </div>
                            <input type="range" id="threeDBadgeEmbossDepthInput" min="2" max="150" step="1" value="${state.embossDepth || 12}" class="three-d-slider-range" style="width:100%;" title="3D kabartmanın rozet yüzeyinden öne çıkma mesafesi">
                        </div>

                        <!-- Öge Boyutu -->
                        <div class="three-d-row" style="flex-direction:column; align-items:stretch; gap:4px;">
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <span class="three-d-label" style="width:auto;">Öge Boyutu:</span>
                                <span id="threeDBadgeEmbossScaleVal" class="three-d-val" style="color:#0ea5e9; font-weight:700;">${state.embossScale || 85}%</span>
                            </div>
                            <input type="range" id="threeDBadgeEmbossScaleInput" min="30" max="150" step="1" value="${state.embossScale || 85}" class="three-d-slider-range" style="width:100%;" title="Ögenin rozet üzerindeki boyut ölçeği">
                        </div>

                        <!-- Dikey Konum -->
                        <div class="three-d-row" style="flex-direction:column; align-items:stretch; gap:4px;">
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <span class="three-d-label" style="width:auto;">Dikey Konum:</span>
                                <span id="threeDBadgeEmbossOffsetYVal" class="three-d-val" style="color:#0ea5e9; font-weight:700;">${state.embossOffsetY || 0}px</span>
                            </div>
                            <input type="range" id="threeDBadgeEmbossOffsetYInput" min="-100" max="100" step="1" value="${state.embossOffsetY || 0}" class="three-d-slider-range" style="width:100%;" title="Ögenin rozet üzerindeki yukarı/aşağı konumu">
                        </div>

                        <!-- Yatay Konum -->
                        <div class="three-d-row" style="flex-direction:column; align-items:stretch; gap:4px;">
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <span class="three-d-label" style="width:auto;">Yatay Konum:</span>
                                <span id="threeDBadgeEmbossOffsetXVal" class="three-d-val" style="color:#0ea5e9; font-weight:700;">${state.embossOffsetX || 0}px</span>
                            </div>
                            <input type="range" id="threeDBadgeEmbossOffsetXInput" min="-120" max="120" step="1" value="${state.embossOffsetX || 0}" class="three-d-slider-range" style="width:100%;" title="Ögenin rozet üzerindeki sağa/sola konumu">
                        </div>
                    </div>

                    <!-- Hidden Main Text (managed from header bar) -->
                    <input type="hidden" id="threeDBadgeMainText" value="${state.text || ''}">

                    <!-- Rozet Alt Başlık -->
                    <div class="three-d-row" style="margin-top:8px; margin-bottom:8px;">
                        <input type="text" id="threeDBadgeSubText" class="three-d-input" placeholder="Alt Başlık / Slogan (örn: MÜSTAKİL TAPU)..." value="${state.badgeSubtext || ''}">
                    </div>

                    <!-- Rozet Zemin & Kenarlık Renkleri -->
                    <div class="three-d-color-row" style="margin-bottom:8px;">
                        <div class="three-d-color-item">
                            <span class="three-d-color-lbl">Rozet Gövde</span>
                            <input type="color" id="threeDBadgeBgColor" value="${state.badgeBgColor || '#ffffff'}" class="three-d-color-picker">
                        </div>
                        <div class="three-d-color-item">
                            <span class="three-d-color-lbl">Yazı / Vurgu</span>
                            <input type="color" id="threeDBadgeTextColor" value="${state.frontColor}" class="three-d-color-picker">
                        </div>
                        <div class="three-d-color-item">
                            <span class="three-d-color-lbl">3D Yan Kalınlık</span>
                            <input type="color" id="threeDBadgeSideColor" value="${state.badgeSideColor || '#cbd5e1'}" class="three-d-color-picker">
                        </div>
                    </div>

                    <!-- Hızlı Emlak Rozet Temaları (Clean Single Dot!) -->
                    <div class="three-d-badge-themes-title">Hızlı Emlak Rozet Temaları:</div>
                    <div class="three-d-badge-themes-row">
                        <button type="button" class="three-d-badge-theme-chip" data-bg="#b91c1c" data-front="#ffffff" data-side="#7f1d1d" title="Emlak Kırmızı">🔴 Kırmızı</button>
                        <button type="button" class="three-d-badge-theme-chip" data-bg="#0f172a" data-front="#f59e0b" data-side="#92400e" title="Altın Lüks">🟡 Altın</button>
                        <button type="button" class="three-d-badge-theme-chip" data-bg="#1e3a8a" data-front="#ffffff" data-side="#172554" title="Kurumsal Mavi">🔵 Kurumsal</button>
                        <button type="button" class="three-d-badge-theme-chip" data-bg="#047857" data-front="#ffffff" data-side="#064e3b" title="Fırsat Zümrüt">🟢 Fırsat</button>
                        <button type="button" class="three-d-badge-theme-chip" data-bg="#ffffff" data-front="#0f172a" data-side="#94a3b8" title="Mat Beyaz">⚪ Beyaz</button>
                        <button type="button" class="three-d-badge-theme-chip" data-bg="#581c87" data-front="#facc15" data-side="#3b0764" title="VIP Mor">🟣 VIP Mor</button>
                        <button type="button" class="three-d-badge-theme-chip" data-bg="#c2410c" data-front="#ffffff" data-side="#7c2d12" title="Canlı Turuncu">🟠 Turuncu</button>
                        <button type="button" class="three-d-badge-theme-chip" data-bg="#1e293b" data-front="#38bdf8" data-side="#0284c7" title="Neon Cyan">💎 Neon</button>
                    </div>
                </div>

                <!-- 🌟 1C. 3D YAZI & ALT METİN PANELİ -->
                <div class="three-d-section" id="threeDSubtextSection" style="display:none; margin-bottom:12px;">
                    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
                        <div style="font-size:11px; font-weight:800; color:#0284c7; display:flex; align-items:center; gap:5px;">
                            <i class="fas fa-font"></i> 3D YAZI & ALT METİN
                        </div>
                        <button type="button" id="threeDToggle3DTextBtn" class="three-d-mode-toggle-btn" style="padding:4px 9px; font-size:10px; font-weight:700; border-radius:5px; border:1px solid rgba(14,165,233,0.3); background:#f0f9ff; color:#0284c7; cursor:pointer; display:flex; align-items:center; gap:4px; transition:all 0.2s;">
                            <i class="fas fa-toggle-on"></i> 3D Yazı: Açık
                        </button>
                    </div>

                    <div id="threeDSubtextContent" style="display:block;">
                        <!-- Hidden Main Input (handled from header bar) -->
                        <input type="hidden" id="threeDSubtextMainInput" value="${state.text || ''}">
                        <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:8px;">
                            <input type="text" id="threeDSubtextSubInput" class="three-d-input" placeholder="3D Alt Başlık (örn: LÜKS DAİRE)..." value="${state.badgeSubtext || ''}" style="font-size:11px;">
                        </div>

                        <!-- Yönlendirme Modu: Birlikte vs Ayrı Yönlendir Butonları -->
                        <div style="margin-bottom:8px;">
                            <div style="font-size:10px; font-weight:700; color:#64748b; margin-bottom:4px;">YÖNLENDİRME KONTROLÜ:</div>
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                                <button type="button" class="three-d-text-mode-btn active" id="threeDTextModeTogether" data-mode="together" style="padding:6px 4px; font-size:10px; font-weight:700; border-radius:5px; border:1px solid #0284c7; background:#0284c7; color:#ffffff; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:5px; transition:all 0.2s;">
                                    <i class="fas fa-link"></i> Birlikte Yönlendir
                                </button>
                                <button type="button" class="three-d-text-mode-btn" id="threeDTextModeSeparate" data-mode="separate" style="padding:6px 4px; font-size:10px; font-weight:700; border-radius:5px; border:1px solid rgba(0,0,0,0.12); background:#f8fafc; color:#64748b; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:5px; transition:all 0.2s;">
                                    <i class="fas fa-unlink"></i> Ayrı Yönlendir
                                </button>
                            </div>
                        </div>

                        <!-- Mesafe (Dikey Aralık) & Sağa / Sola Kaydırma -->
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
                            <div>
                                <div style="display:flex; justify-content:space-between; font-size:10px; color:#475569; font-weight:600; margin-bottom:3px;">
                                    <span>Dikey Mesafe:</span>
                                    <span id="threeDTextOffsetVal">${state.text3DOffset !== undefined ? state.text3DOffset : -25}px</span>
                                </div>
                                <input type="range" id="threeDTextOffsetSlider" min="-400" max="400" step="2" value="${state.text3DOffset !== undefined ? state.text3DOffset : -25}" class="three-d-slider-range" style="width:100%;">
                            </div>
                            <div>
                                <div style="display:flex; justify-content:space-between; font-size:10px; color:#475569; font-weight:600; margin-bottom:3px;">
                                    <span>Sağa / Sola:</span>
                                    <span id="threeDTextXOffsetVal" title="Sıfırlamak için tıklayın" style="cursor:pointer; color:#0284c7; font-weight:700;">${state.text3DXOffset !== undefined ? state.text3DXOffset : 0}px</span>
                                </div>
                                <input type="range" id="threeDTextXOffsetSlider" min="-400" max="400" step="1" value="${state.text3DXOffset !== undefined ? state.text3DXOffset : 0}" class="three-d-slider-range" style="width:100%;" title="Yazıyı sağa veya sola kaydır">
                            </div>
                        </div>

                        <!-- Boyut & Kalınlık Seçimi -->
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
                            <div>
                                <div style="display:flex; justify-content:space-between; font-size:10px; color:#475569; font-weight:600; margin-bottom:3px;">
                                    <span>Yazı Boyutu:</span>
                                    <span id="threeDTextSizeVal">${state.text3DSize || 22}px</span>
                                </div>
                                <input type="range" id="threeDTextSizeSlider" min="12" max="60" step="1" value="${state.text3DSize || 22}" class="three-d-slider-range" style="width:100%;">
                            </div>
                            <div>
                                <div style="display:flex; justify-content:space-between; font-size:10px; color:#475569; font-weight:600; margin-bottom:3px;">
                                    <span>Yazı Kalınlığı:</span>
                                    <span id="threeDTextDepthVal">${state.text3DDepth || 8}px</span>
                                </div>
                                <input type="range" id="threeDTextDepthSlider" min="2" max="100" step="1" value="${state.text3DDepth || 8}" class="three-d-slider-range" style="width:100%;">
                            </div>
                        </div>

                        <!-- Yazı Rengi Seçimi -->
                        <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
                            <div class="three-d-color-item" style="flex:1;">
                                <span class="three-d-color-lbl">Yazı Rengi:</span>
                                <input type="color" id="threeDTextColorPicker" value="${safeHexColor(state.text3DColor || state.frontColor || '#ffffff', '#ffffff')}" class="three-d-color-picker">
                            </div>
                        </div>

                        <!-- Ayrı Yönlendirme Kontrolleri -->
                        <div id="threeDSeparateControls" style="display:${state.text3DMode === 'separate' ? 'block' : 'none'}; padding-top:8px; border-top:1px dashed rgba(0,0,0,0.12);">
                            <div style="font-size:10px; font-weight:700; color:#0284c7; margin-bottom:6px;">
                                <i class="fas fa-compass"></i> AYRI AÇI & EĞİM (SADECE YAZI)
                            </div>
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                                <div>
                                    <div style="display:flex; justify-content:space-between; font-size:10px; color:#475569; margin-bottom:3px;">
                                        <span>Yazı Eğimi:</span>
                                        <span id="threeDTextPitchVal">${state.text3DPitch || 0}°</span>
                                    </div>
                                    <input type="range" id="threeDTextPitchSlider" min="-90" max="90" step="2" value="${state.text3DPitch || 0}" class="three-d-slider-range" style="width:100%;">
                                </div>
                                <div>
                                    <div style="display:flex; justify-content:space-between; font-size:10px; color:#475569; margin-bottom:3px;">
                                        <span>Yazı Açısı:</span>
                                        <span id="threeDTextYawVal">${state.text3DYaw || 0}°</span>
                                    </div>
                                    <input type="range" id="threeDTextYawSlider" min="-180" max="180" step="5" value="${state.text3DYaw || 0}" class="three-d-slider-range" style="width:100%;">
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 🌟 2. 3D BOYUT, AÇI & KONUM AYARLARI (GÜNEŞ HARİÇ TÜM SLIDERLAR ALT ALTA) -->
                <div class="three-d-section" id="threeDTextSection">
                    <div class="three-d-section-title" id="threeDTextSectionTitle"><i class="fa-solid fa-ruler-combined" style="color:#0284c7; margin-right:6px;"></i>3D BOYUT, AÇI & KONUM</div>
                    

                    <!-- Duruş Modu: Yatık Mod / Dik Tabela -->
                    <div class="three-d-btn-group" style="margin-bottom:8px;">
                        <button type="button" id="threeDOrientFlatBtn" class="three-d-tab-btn active"><i class="fas fa-layer-group"></i> Yatık Mod</button>
                        <button type="button" id="threeDOrientStandBtn" class="three-d-tab-btn"><i class="fas fa-monument"></i> Dik Tabela</button>
                    </div>

                    <!-- Araçlar: Tutamaç Ayarları -->
                    <div style="margin-bottom:10px;">
                        <button type="button" id="threeDGizmoSettingsToggleBtn" class="three-d-action-subbtn ${state.gizmoSettingsOpen ? 'active' : ''}" title="Tutamaç & Eksen Ayarları" style="width:100%; display:flex; align-items:center; justify-content:center; gap:6px; padding:7px 10px; font-size:11.5px; border-radius:6px; cursor:pointer;">
                            <i class="fas fa-sliders"></i> Tutamaç Ayarları
                        </button>
                    </div>

                    <!-- TUTAMAÇ & GİZMO AYARLARI ALT PANELİ -->
                    <div id="threeDGizmoSettingsBox" class="three-d-gizmo-settings-box" style="display:${state.gizmoSettingsOpen ? 'block' : 'none'}; margin-bottom:10px;">
                        <div class="three-d-settings-box-header">
                            <div class="three-d-settings-box-title">
                                <i class="fas fa-sliders" style="color:#0284c7;"></i> Tutamaç & Eksen Ayarları
                            </div>
                            <button id="threeDGizmoSettingsCloseBtn" class="three-d-box-close-btn" title="Kapat">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                        <div class="three-d-setting-item">
                            <label class="three-d-checkbox-label">
                                <input type="checkbox" id="threeDGizmoAutoFitCheck" ${state.gizmoAutoFit ? 'checked' : ''}>
                                <span class="three-d-setting-name">Nesneye Göre Akıllı Orantıla</span>
                            </label>
                        </div>
                        <div class="three-d-slider-group">
                            <div class="three-d-slider-header">
                                <span class="three-d-slider-label">Tutamaç Boyutu:</span>
                                <span id="threeDGizmoScaleVal" class="three-d-slider-val">${Math.round((state.gizmoScale || 1.0) * 100)}%</span>
                            </div>
                            <input type="range" id="threeDGizmoScaleInput" class="three-d-slider-range" min="60" max="200" step="5" value="${Math.round((state.gizmoScale || 1.0) * 100)}">
                        </div>
                        <div class="three-d-slider-group" style="margin-top:6px;">
                            <div class="three-d-slider-header">
                                <span class="three-d-slider-label">Eksen Mesafesi:</span>
                                <span id="threeDGizmoDistanceVal" class="three-d-slider-val">${state.gizmoDistance || 75}px</span>
                            </div>
                            <input type="range" id="threeDGizmoDistanceInput" class="three-d-slider-range" min="40" max="200" step="5" value="${state.gizmoDistance || 75}">
                        </div>
                        <div class="three-d-slider-group" style="margin-top:6px;">
                            <div class="three-d-slider-header">
                                <span class="three-d-slider-label">Gizmo Opaklığı:</span>
                                <span id="threeDGizmoOpacityVal" class="three-d-slider-val">${Math.round((state.gizmoOpacity || 1.0) * 100)}%</span>
                            </div>
                            <input type="range" id="threeDGizmoOpacityInput" class="three-d-slider-range" min="30" max="100" step="5" value="${Math.round((state.gizmoOpacity || 1.0) * 100)}">
                        </div>
                        <div class="three-d-setting-toggles" style="margin-top:6px; padding-top:6px;">
                            <label class="three-d-checkbox-label">
                                <input type="checkbox" id="threeDGizmoShowLabelsCheck" ${state.gizmoShowLabels ? 'checked' : ''}>
                                <span>Eksen Rozet Metinleri</span>
                            </label>
                            <label class="three-d-checkbox-label">
                                <input type="checkbox" id="threeDGizmoShowHudCheck" ${state.gizmoShowHud !== false ? 'checked' : ''}>
                                <span>Canlı Derece Bildirimi</span>
                            </label>
                        </div>
                    </div>

                    <!-- Hızlı Açı Presetleri -->
                    <div style="display:flex; gap:6px; margin-bottom:8px;">
                        <button type="button" class="three-d-preset-btn" data-preset="ground" style="flex:1;" title="Arsa ve Zemin Kuşbakışı Açısı"><i class="fas fa-mountain"></i> Arsa & Zemin</button>
                        <button type="button" class="three-d-preset-btn" data-preset="straight" style="flex:1;" title="Açıları Sıfırla"><i class="fas fa-rotate-left"></i> Açıları Sıfırla</button>
                    </div>

                    <!-- Model Hizalama & Pivot Butonları -->
                    <div style="display:flex; gap:6px; margin-bottom:12px;">
                        <button type="button" id="threeDAutoCenterBtn" class="three-d-preset-btn" style="flex:1;" title="Modelin geometrik merkezini pivot noktasına hizalar"><i class="fas fa-crosshairs"></i> Modeli Merkezle</button>
                        <button type="button" id="threeDAlignBaseBtn" class="three-d-preset-btn" style="flex:1;" title="Modelin tabanını zemin düzlemine oturtur"><i class="fas fa-arrows-down-to-line"></i> Tabana Oturt</button>
                        <button type="button" id="threeDMirrorOppositeBtn" class="three-d-preset-btn" style="flex:1;" title="Silmeden tam karşısına içeri bakacak şekilde aynalar"><i class="fa-solid fa-arrows-left-right"></i> Karşıya Aynala</button>
                    </div>

                    <!-- 🌟 1. 3D Öge Boyutu -->
                    <div class="three-d-slider-group" style="margin-bottom:8px;">
                        <div class="three-d-slider-header">
                            <span class="three-d-slider-label"><i class="fas fa-expand-arrows-alt" style="color:#0ea5e9;"></i> 3D Öge Boyutu:</span>
                            <div style="display:flex; align-items:center; gap:5px;">
                                <button type="button" class="three-d-step-btn" id="threeDScaleDecBtn" title="Boyutu Azalt">−</button>
                                <span id="threeDScaleVal" class="three-d-slider-val">${Math.round(state.planeScale * 100)}%</span>
                                <button type="button" class="three-d-step-btn" id="threeDScaleIncBtn" title="Boyutu Artır">+</button>
                            </div>
                        </div>
                        <input type="range" id="threeDScaleInput" class="three-d-slider-range" min="20" max="300" step="5" value="${Math.round(state.planeScale * 100)}">
                    </div>

                    <!-- 🌟 2. 3D Kalınlık -->
                    <div class="three-d-slider-group" style="margin-bottom:8px;">
                        <div class="three-d-slider-header">
                            <span class="three-d-slider-label"><i class="fas fa-layer-group" style="color:#38bdf8;"></i> 3D Kalınlık:</span>
                            <div style="display:flex; align-items:center; gap:5px;">
                                <button type="button" class="three-d-step-btn" id="threeDDepthDecBtn" title="Kalınlığı Azalt">−</button>
                                <span id="threeDDepthVal" class="three-d-slider-val">${state.depth}px</span>
                                <button type="button" class="three-d-step-btn" id="threeDDepthIncBtn" title="Kalınlığı Artır">+</button>
                            </div>
                        </div>
                        <input type="range" id="threeDDepthInput" class="three-d-slider-range" min="0" max="400" value="${state.depth}">
                    </div>

                    <!-- 🌟 2.5 Dikey Yükseklik (Taban Çizgisinden Yukarı Uzatma) -->
                    <div class="three-d-slider-group" id="threeDHeightScaleRow" style="margin-bottom:8px;">
                        <div class="three-d-slider-header">
                            <span class="three-d-slider-label"><i class="fas fa-arrows-up-down" style="color:#0ea5e9;"></i> Dikey Yükseklik:</span>
                            <div style="display:flex; align-items:center; gap:5px;">
                                <button type="button" class="three-d-step-btn" id="threeDHeightScaleDecBtn" title="Yüksekliği Azalt">−</button>
                                <span id="threeDHeightScaleVal" class="three-d-slider-val">${Math.round((state.heightScale || 1.0) * 100)}%</span>
                                <button type="button" class="three-d-step-btn" id="threeDHeightScaleIncBtn" title="Yüksekliği Artır">+</button>
                            </div>
                        </div>
                        <input type="range" id="threeDHeightScaleInput" class="three-d-slider-range" min="30" max="400" step="5" value="${Math.round((state.heightScale || 1.0) * 100)}">
                    </div>

                    <!-- 🌟 3. Eğim X -->
                    <div class="three-d-slider-group" style="margin-bottom:8px;">
                        <div class="three-d-slider-header">
                            <span class="three-d-slider-label"><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#ef4444; margin-right:4px;"></span> Eğim X:</span>
                            <span id="threeDPitchVal" class="three-d-slider-val">${state.planePitch}°</span>
                        </div>
                        <input type="range" id="threeDPitchInput" class="three-d-slider-range" min="-90" max="90" value="${state.planePitch}">
                    </div>

                    <!-- 🌟 4. Yatay Y -->
                    <div class="three-d-slider-group" style="margin-bottom:8px;">
                        <div class="three-d-slider-header">
                            <span class="three-d-slider-label"><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#10b981; margin-right:4px;"></span> Yatay Y:</span>
                            <span id="threeDYawVal" class="three-d-slider-val">${state.planeYaw}°</span>
                        </div>
                        <input type="range" id="threeDYawInput" class="three-d-slider-range" min="-180" max="180" value="${state.planeYaw}">
                    </div>

                    <!-- 🌟 5. Yatırma Z -->
                    <div class="three-d-slider-group" style="margin-bottom:8px;">
                        <div class="three-d-slider-header">
                            <span class="three-d-slider-label"><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#00d2ff; margin-right:4px;"></span> Yatırma Z:</span>
                            <span id="threeDRollVal" class="three-d-slider-val">${state.planeRoll}°</span>
                        </div>
                        <input type="range" id="threeDRollInput" class="three-d-slider-range" min="-180" max="180" value="${state.planeRoll}">
                    </div>

                    <!-- 🌟 6. Düzlem İçi Dönüş (Sadece Yatık Mod için zemin açısı) -->
                    <div class="three-d-slider-group" id="threeDLocalRotGroup" style="margin-bottom:8px; display:${state.orientation === 'flat' ? 'block' : 'none'};">
                        <div class="three-d-slider-header">
                            <span class="three-d-slider-label"><i class="fas fa-arrows-spin" style="color:#a855f7;"></i> Düzlem İçi Dönüş:</span>
                            <span id="threeDLocalRotVal" class="three-d-slider-val">${state.planeLocalRot > 0 ? '+' : ''}${state.planeLocalRot}°</span>
                        </div>
                        <input type="range" id="threeDLocalRotInput" class="three-d-slider-range" min="-180" max="180" value="${state.planeLocalRot}">
                    </div>

                    <!-- 🌟 7. Yerden Yükseklik -->
                    <div class="three-d-slider-group" style="margin-bottom:8px;">
                        <div class="three-d-slider-header">
                            <span class="three-d-slider-label"><i class="fas fa-arrow-up-from-bracket" style="color:#0ea5e9;"></i> Yerden Yükseklik:</span>
                            <span id="threeDElevationVal" class="three-d-slider-val">${state.planeElevation}px</span>
                        </div>
                        <input type="range" id="threeDElevationInput" class="three-d-slider-range" min="-120" max="500" value="${state.planeElevation}">
                    </div>

                    <!-- 🌟 8. Yazı Font Boyutu (Sadece Metin Ögeleri İçin) -->
                    <div class="three-d-slider-group" id="threeDSizeRow" style="margin-bottom:8px;">
                        <div class="three-d-slider-header">
                            <span class="three-d-slider-label"><i class="fas fa-text-height" style="color:#94a3b8;"></i> Yazı Font Boyutu:</span>
                            <span id="threeDSizeVal" class="three-d-slider-val">${state.textSize}px</span>
                        </div>
                        <input type="range" id="threeDSizeInput" class="three-d-slider-range" min="14" max="110" value="${state.textSize}">
                    </div>

                    <!-- Gizli Metin Fallback -->
                    <div id="threeDTextRow" style="display:none;">
                        <input type="hidden" id="threeDTextInput" value="${state.text || ''}">
                    </div>

                    <!-- Seçenekler: Işık Pahı & 3D Izgara -->
                    <div style="display:flex; flex-direction:column; gap:6px; margin-top:10px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.08);">
                        <label style="font-size:11.5px; display:flex; align-items:center; gap:6px; cursor:pointer; font-weight:600;">
                            <input type="checkbox" id="threeDBevelCheck" checked> Kenarlarda Işık Pahı
                        </label>
                        <label style="font-size:11.5px; display:flex; align-items:center; gap:6px; cursor:pointer; font-weight:600;">
                            <input type="checkbox" id="threeDGridCheck"${state.showPlaneGrid ? ' checked' : ''}> 3D Referans Izgarası
                        </label>
                    </div>
                </div>

                <!-- 5. 3D RENK AYARLARI (METİN / İĞNE / OK İÇİN) -->
                <div class="three-d-section" id="threeDColorSection">
                    <div class="three-d-section-title"><i class="fa-solid fa-palette" style="color:#0284c7; margin-right:6px;"></i>3D RENK AYARLARI</div>

                    <div class="three-d-color-row" id="threeDStandardColorRow">
                        <div class="three-d-color-item" id="threeDFrontColorCol">
                            <span class="three-d-color-lbl" id="threeDFrontColorLbl">Ön Yüz Rengi</span>
                            <input type="color" id="threeDFrontColor" value="${state.frontColor}" class="three-d-color-picker">
                        </div>
                        <div class="three-d-color-item" id="threeDPlaketBgColorCol" style="display:${(state.shapeMode === 'coin' || state.shapeMode === 'card') ? 'block' : 'none'};">
                            <span class="three-d-color-lbl">Plaket Zemin</span>
                            <input type="color" id="threeDPlaketBgColor" value="${safeHexColor(state.badgeBgColor, '#ffffff')}" class="three-d-color-picker">
                        </div>
                        <div class="three-d-color-item">
                            <span class="three-d-color-lbl">Yan Kalınlık Rengi</span>
                            <input type="color" id="threeDSideColor" value="${state.sideColor}" class="three-d-color-picker">
                        </div>
                    </div>

                    <div id="threeDModelColorsHost" style="display:none;"></div>

                    <div id="threeDGradientRow" style="margin-top:6px; margin-bottom:8px;">
                        <label style="font-size:11.5px; display:inline-flex; align-items:center; gap:6px; cursor:pointer; font-weight:600; color:#334155;">
                            <input type="checkbox" id="threeDGradientCheck" ${state.useGradient ? 'checked' : ''}> Renk Gradyanı
                        </label>
                    </div>

                    <div class="three-d-chips-row">
                        <button type="button" class="three-d-chip" style="background:linear-gradient(135deg, #ef4444, #f59e0b, #10b981, #00d2ff, #6366f1);" data-reset="true" title="Orijinal Renk" aria-label="Orijinal Renk"></button>
                        <button type="button" class="three-d-chip" style="background:#f59e0b;" data-front="#f59e0b" data-side="#92400e" title="Altın Sarısı" aria-label="Altın Sarısı"></button>
                        <button type="button" class="three-d-chip" style="background:#ffffff; border:1px solid #cbd5e1;" data-front="#ffffff" data-side="#64748b" title="Mat Beyaz" aria-label="Mat Beyaz"></button>
                        <button type="button" class="three-d-chip" style="background:#00d2ff;" data-front="#00d2ff" data-side="#0284c7" title="Neon Cyan" aria-label="Neon Cyan"></button>
                        <button type="button" class="three-d-chip" style="background:#ef4444;" data-front="#ef4444" data-side="#991b1b" title="Emlak Kırmızısı" aria-label="Emlak Kırmızısı"></button>
                        <button type="button" class="three-d-chip" style="background:#10b981;" data-front="#10b981" data-side="#065f46" title="Zümrüt Yeşili" aria-label="Zümrüt Yeşili"></button>
                    </div>
                </div>

                <!-- 🌟 5B. EMLAK MALZEME & DOKU BÖLÜMÜ (modules/three-d-textures.js) -->
                <div id="threeDTextureSectionHost"></div>

                <!-- 6. 3D GÜNEŞ & ODA IŞIK KAYNAĞI -->
                <div class="three-d-section" id="threeDSunSection">
                    <div class="three-d-section-title">
                        <span><i class="fa-solid fa-sun" style="color:#f59e0b; margin-right:6px;"></i>3D GÜNEŞ & ODA IŞIK KAYNAĞI</span>
                    </div>

                    <div style="display:flex; gap:6px; margin-bottom:8px;">
                        <button type="button" id="threeDSmartSunBtn" class="three-d-preset-btn" style="flex:1 1 0; min-width:0; height:32px; margin:0; white-space:nowrap;" title="Fotoğraftaki gerçek güneş ve ışık açısına göre güneşi ve gölgeyi otomatik hizalar"><i class="fa-solid fa-wand-magic-sparkles"></i> Akıllı Güneş</button>
                        <button type="button" id="threeDSunGizmoToggleBtn" class="three-d-preset-btn ${state.sunGizmoVisible ? 'active' : ''}" style="flex:1 1 0; min-width:0; height:32px; margin:0; white-space:nowrap;" title="Tuvaldeki güneş yönlendirme tutamacını açar veya kapatır"><i class="fa-solid fa-sun"></i> Tuval Güneşi</button>
                    </div>
                    
                    <!-- Hızlı Oda Işığı Presetleri -->
                    <div class="three-d-presets-grid" style="grid-template-columns:repeat(2, 1fr); margin-bottom:10px;">
                        <button class="three-d-preset-btn" id="threeDSunPresetRight" type="button" title="Sağ Pencere"><i class="fas fa-sun"></i> Sağ Pencere</button>
                        <button class="three-d-preset-btn" id="threeDSunPresetLeft" type="button" title="Sol Pencere"><i class="fas fa-sun"></i> Sol Pencere</button>
                        <button class="three-d-preset-btn" id="threeDSunPresetTop" type="button" title="Tavan / Tepe Işığı"><i class="fas fa-lightbulb"></i> Tavan</button>
                        <button class="three-d-preset-btn" id="threeDSunPresetFront" type="button" title="Karşı / Flaş Işık"><i class="fas fa-camera"></i> Karşı</button>
                    </div>

                    <!-- Gölge Yüzey Modu -->
                    <div style="display:flex; gap:6px; margin-bottom:8px;">
                        <button type="button" id="threeDShadowFloorBtn" class="three-d-preset-btn" style="flex:1 1 0; min-width:0; height:32px; margin:0; white-space:nowrap;" title="Gölgeyi harflerin veya modelin alt tabanına yatırılmış arazi üzerine düşürür"><i class="fa-solid fa-mountain"></i> Zemin Gölgesi</button>
                        <button type="button" id="threeDShadowWallBtn" class="three-d-preset-btn" style="flex:1 1 0; min-width:0; height:32px; margin:0; white-space:nowrap;" title="Gölgeyi yazının veya rozetin hemen arkasındaki dikey duvara düşürür"><i class="fa-solid fa-square"></i> Duvar Gölgesi</button>
                    </div>

                    <!-- Gölge ve Işık Ayarları (Alt Alta) -->
                    <div class="three-d-slider-group">
                        <div class="three-d-slider-header">
                            <span class="three-d-slider-label"><i class="fas fa-circle-half-stroke" style="color:#64748b;"></i> Gölge Tonu:</span>
                            <span id="threeDShadowVal" class="three-d-slider-val">${Math.round(state.shadowOpacity * 100)}%</span>
                        </div>
                        <input type="range" id="threeDShadowOpacity" class="three-d-slider-range" min="0" max="100" value="${Math.round(state.shadowOpacity * 100)}">
                    </div>

                    <div class="three-d-slider-group">
                        <div class="three-d-slider-header">
                            <span class="three-d-slider-label"><i class="fas fa-feather" style="color:#64748b;"></i> Gölge Yumuşaklığı:</span>
                            <span id="threeDShadowSoftVal" class="three-d-slider-val">${state.shadowSoftness || 2.5}x</span>
                        </div>
                        <input type="range" id="threeDShadowSoftness" class="three-d-slider-range" min="1" max="10" step="0.5" value="${state.shadowSoftness || 2.5}">
                    </div>

                    <div class="three-d-slider-group">
                        <div class="three-d-slider-header">
                            <span class="three-d-slider-label"><i class="fas fa-ruler-horizontal" style="color:#64748b;"></i> Gölge Boyu:</span>
                            <span id="threeDShadowLengthVal" class="three-d-slider-val">${(parseFloat(state.shadowLength) || 1.0).toFixed(1)}x</span>
                        </div>
                        <input type="range" id="threeDShadowLengthInput" class="three-d-slider-range" min="0.3" max="2.5" step="0.1" value="${parseFloat(state.shadowLength) || 1.0}">
                    </div>

                    <div class="three-d-slider-group">
                        <div class="three-d-slider-header">
                            <span class="three-d-slider-label"><i class="fas fa-bolt" style="color:#f59e0b;"></i> Işık Gücü:</span>
                            <span id="threeDLightIntensityVal" class="three-d-slider-val">${state.lightIntensity}x</span>
                        </div>
                        <input type="range" id="threeDLightIntensity" class="three-d-slider-range" min="0.5" max="3.0" step="0.1" value="${state.lightIntensity}">
                    </div>

                    <div class="three-d-slider-group">
                        <div class="three-d-slider-header">
                            <span class="three-d-slider-label"><i class="fas fa-lightbulb" style="color:#38bdf8;"></i> Ön Yüz Işığı:</span>
                            <span id="threeDFrontFillVal" class="three-d-slider-val">${Math.round((state.frontFillIntensity !== undefined ? state.frontFillIntensity : 0.45) * 100)}%</span>
                        </div>
                        <input type="range" id="threeDFrontFillInput" class="three-d-slider-range" min="0" max="150" step="5" value="${Math.round((state.frontFillIntensity !== undefined ? state.frontFillIntensity : 0.45) * 100)}">
                    </div>

                    <!-- Gelişmiş Işık Konum Koordinatları (Akordeon) -->
                    <div style="margin-top:10px; padding-top:6px; border-top:1px solid rgba(255,255,255,0.08);">
                        <button type="button" id="threeDToggleAdvSunBtn" class="three-d-action-subbtn" style="width:100%; display:flex; align-items:center; justify-content:center; gap:6px; padding:6px 10px; font-size:11px; border-radius:6px; cursor:pointer;" title="Gelişmiş ışık konum koordinatları">
                            <i class="fas fa-sliders"></i> Işık Konumu
                        </button>
                        <div id="threeDAdvSunBox" style="display:none; margin-top:8px;">
                            <div class="three-d-slider-group">
                                <div class="three-d-slider-header">
                                    <span class="three-d-slider-label"><i class="fas fa-arrows-alt-h" style="color:#f59e0b;"></i> X (Yatay Konum):</span>
                                    <span id="threeDSunPosXVal" class="three-d-slider-val">${state.sunPosX}px</span>
                                </div>
                                <input type="range" id="threeDSunPosX" class="three-d-slider-range" min="-1000" max="1000" value="${state.sunPosX}">
                            </div>
                            <div class="three-d-slider-group" style="margin-top:6px;">
                                <div class="three-d-slider-header">
                                    <span class="three-d-slider-label"><i class="fas fa-arrows-alt-v" style="color:#10b981;"></i> Y (Işık Yüksekliği):</span>
                                    <span id="threeDSunPosYVal" class="three-d-slider-val">${state.sunPosY}px</span>
                                </div>
                                <input type="range" id="threeDSunPosY" class="three-d-slider-range" min="-600" max="1000" value="${state.sunPosY}">
                            </div>
                            <div class="three-d-slider-group" style="margin-top:6px;">
                                <div class="three-d-slider-header">
                                    <span class="three-d-slider-label"><i class="fas fa-cube" style="color:#00d2ff;"></i> Z (Oda Derinliği):</span>
                                    <span id="threeDSunPosZVal" class="three-d-slider-val">${state.sunPosZ}px</span>
                                </div>
                                <input type="range" id="threeDSunPosZ" class="three-d-slider-range" min="-1200" max="1200" value="${state.sunPosZ}">
                            </div>
                        </div>
                    </div>
                </div>
            </div>
`;

        document.body.appendChild(panel);
        positionStudioPanelOverLeftPanel(panel);

        // 🛡️ Panel içi tıklamaların tuvale veya sayfa dışına sızmasını engelle (kabarcık aşamasında durdur)
        ['pointerdown', 'mousedown', 'mouseup', 'pointerup', 'click'].forEach(evt => {
            panel.addEventListener(evt, (e) => e.stopPropagation());
        });

        bindPanelEvents(panel);
        if (window.ThreeDTextures && typeof window.ThreeDTextures.init === 'function') {
            window.ThreeDTextures.init(panel);
        }
        makeDraggable(panel, document.getElementById('threeDPanelHeader'));
        return panel;
    }

    /**
     * 🌟 Birebir 3D Öge: Şekil Modunu Değiştirme (Katı Silüet ↔ Yuvarlak Rozet ↔ Kart Plaket)
     */
    function setElementShapeMode(mode, targetEl) {
        const el = targetEl || getActiveElement();
        if (!el || el.elementType !== 'element_3d' || el.customGltfModel) return;
        el.shapeMode = mode;
        el.userForcedShapeMode = true;
        state.shapeMode = mode;

        if (mode === 'silhouette') {
            el.isRound = false;
            state.isRound = false;
            const isFenceEl = !!(el.isFence || (el.tags && el.tags.includes('çit')));
            if (!el.sideColor || !el._userHasChangedColor) {
                el.sideColor = isFenceEl ? (el.sideColor || '#14532d') : autoGenerateSideColor(el.frontColor);
            }
            state.sideColor = el.sideColor;

            // Tel çit panelleri silüet modunda şeffaf alfa dokusu ile panel kart geometrisi kullanır
            if (isFenceEl) {
                el.isExactSilhouette = false;
                state.isExactSilhouette = false;
                recreateContentMeshes(el);
                syncControlsUI();
                requestRender();
                return;
            }

            // Eğer silüet konturu önceden çıkarılmışsa beklemeden anında uygula
            if (el.cachedSilhouette && el.cachedSilhouette.shape && typeof el.cachedSilhouette.shape.extractPoints === 'function') {
                el.isExactSilhouette = true;
                state.isExactSilhouette = true;
                recreateContentMeshes(el);
                syncControlsUI();
                requestRender();
                return;
            }

            if (el.sourceSvg) {
                const svgDims = parseSvgDimensions(el.sourceSvg);
                extractSvgSilhouetteShape(el.sourceSvg, svgDims.targetW, svgDims.targetH, { forceSilhouette: true }).then(res => {
                    if (res && res.shape) {
                        el.cachedSilhouette = res;
                        el.isExactSilhouette = true;
                        state.isExactSilhouette = true;
                    } else {
                        // Fallback: Silüet konturu yoksa rozet/kart dış sınırlarını koru, asla boş bırakma
                        el.isExactSilhouette = false;
                        state.isExactSilhouette = false;
                    }
                    recreateContentMeshes(el);
                    syncControlsUI();
                    requestRender();
                }).catch(err => {
                    console.warn('[3D] Silüet kontur çıkarımında hata:', err);
                    el.isExactSilhouette = false;
                    state.isExactSilhouette = false;
                    recreateContentMeshes(el);
                    syncControlsUI();
                    requestRender();
                });
                return;
            }
            el.isExactSilhouette = !!(el.cachedSilhouette && el.cachedSilhouette.shape);
            state.isExactSilhouette = el.isExactSilhouette;
        } else if (mode === 'coin' || mode === 'card') {
            el.isRound = (mode === 'coin');
            state.isRound = (mode === 'coin');
            el.isExactSilhouette = false;
            state.isExactSilhouette = false;

            // Koyu renkli ikonlarda rozet/plaket zeminini beyaz yaparak maksimum kontrast sağla
            let isDark = false;
            try {
                const c = new THREE.Color(el.frontColor);
                if ((0.299 * c.r + 0.587 * c.g + 0.114 * c.b) < 0.45) isDark = true;
            } catch(e){}
            if (!el.badgeBgColor || el.badgeBgColor === 'transparent' || (isDark && (el.badgeBgColor === '#0f172a' || el.badgeBgColor === '#001d3d' || el.badgeBgColor === '#0d1b2e' || el.badgeBgColor === '#0a0e27'))) {
                el.badgeBgColor = '#ffffff';
                state.badgeBgColor = '#ffffff';
                el.sideColor = '#94a3b8';
                state.sideColor = '#94a3b8';
            }
        }

        recreateContentMeshes(el);
        syncControlsUI();
        requestRender();
    }

    /**
     * 13. Panel Kontrol Olay Dinleyicileri
     */
    function bindPanelEvents(panel) {
        // Öge Türü Menüsü Aç/Kapat (Akordeon)
        const typeToggle = panel.querySelector('#threeDTypeSectionToggle');
        const typeContainer = panel.querySelector('#threeDElemTypesContainer');
        const typeChevron = panel.querySelector('#threeDTypeChevron');
        if (typeToggle && typeContainer) {
            typeToggle.addEventListener('click', () => {
                const isOpen = typeContainer.style.display !== 'none';
                typeContainer.style.display = isOpen ? 'none' : 'block';
                if (typeChevron) {
                    typeChevron.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(180deg)';
                }
            });
        }

        // Öge Türü
        panel.querySelectorAll('.three-d-elem-btn[data-type]').forEach(btn => {
            btn.addEventListener('click', () => {
                const dType = btn.getAttribute('data-type');
                if (!dType) return;
                panel.querySelectorAll('.three-d-elem-btn[data-type]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.elementType = dType;
                const el = getActiveElement();
                if (el) {
                    el.elementType = dType;
                    if (dType.startsWith('badge_') || dType === 'icon_3d') {
                        // Rozet moduna geçerken plaket zeminini temiz beyaz akrilik ve kenarları platin yap
                        if (!el.badgeBgColor || el.badgeBgColor === 'transparent') {
                            el.badgeBgColor = '#ffffff';
                            state.badgeBgColor = '#ffffff';
                        }
                        if (!el.badgeSideColor) {
                            el.badgeSideColor = '#cbd5e1';
                            state.badgeSideColor = '#cbd5e1';
                        }
                        if (!el.badgeElementMode) {
                            el.badgeElementMode = 'emboss';
                            state.badgeElementMode = 'emboss';
                        }
                    }
                }
                recreateContentMeshes();
                syncControlsUI();
                requestRender();
            });
        });

        // 🏡 3D Emlak & Çit Stili Hızlı Butonları
        panel.querySelectorAll('.three-d-estate-btn[data-estate-id]').forEach(btn => {
            btn.addEventListener('click', () => {
                const estateId = btn.getAttribute('data-estate-id');
                if (estateId) {
                    setElementEstateStyle(estateId);
                }
            });
        });

        // 🌟 Birebir 3D Öge Şekil Modu Butonları (Katı Silüet ↔ Yuvarlak Rozet ↔ Kart Plaket)
        panel.querySelectorAll('#threeDExactSection .three-d-shape-mode-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.getAttribute('data-mode');
                setElementShapeMode(mode);
            });
        });

        const revertTo2DBtn = panel.querySelector('#threeDRevertTo2DBtn');
        if (revertTo2DBtn) {
            revertTo2DBtn.addEventListener('click', () => {
                revert3DTo2D();
            });
        }

        // 🌟 Birebir 3D Öge: Plaket / Zemin Renkleri ve Hızlı Temalar
        const exBadgeBgColor = panel.querySelector('#threeDExactBadgeBgColor');
        if (exBadgeBgColor) {
            exBadgeBgColor.addEventListener('input', (e) => {
                state.badgeBgColor = e.target.value;
                const origBg = panel.querySelector('#threeDBadgeBgColor');
                if (origBg) origBg.value = state.badgeBgColor;
                const el = getActiveElement();
                if (el) el.badgeBgColor = state.badgeBgColor;
                updateElementColorsFast(el);
            });
        }

        const exSideColor = panel.querySelector('#threeDExactSideColor');
        if (exSideColor) {
            exSideColor.addEventListener('input', (e) => {
                state.sideColor = e.target.value;
                const origSide = panel.querySelector('#threeDSideColor');
                if (origSide) origSide.value = state.sideColor;
                const el = getActiveElement();
                if (el) el.sideColor = state.sideColor;
                updateElementColorsFast(el, { onlySide: true });
            });
        }

        panel.querySelectorAll('.three-d-plaque-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const bg = chip.getAttribute('data-bg');
                const side = chip.getAttribute('data-side');
                const el = getActiveElement();
                if (bg) {
                    state.badgeBgColor = bg;
                    if (el) {
                        el.badgeBgColor = bg;
                        el._userHasChangedColor = true;
                    }
                    const exBg = panel.querySelector('#threeDExactBadgeBgColor');
                    if (exBg) exBg.value = bg;
                    const origBg = panel.querySelector('#threeDBadgeBgColor');
                    if (origBg) origBg.value = bg;
                }
                if (side) {
                    state.sideColor = side;
                    if (el) {
                        el.sideColor = side;
                        el.badgeSideColor = side;
                    }
                    const exSide = panel.querySelector('#threeDExactSideColor');
                    if (exSide) exSide.value = side;
                    const origSide = panel.querySelector('#threeDSideColor');
                    if (origSide) origSide.value = side;
                }
                updateElementColorsFast(el);
            });
        });

        // 🌟 Rozet & İkon Girişleri ve Butonları
        const bMainText = panel.querySelector('#threeDBadgeMainText');
        if (bMainText) {
            bMainText.addEventListener('input', (e) => {
                state.text = e.target.value;
                state._userHasChangedText = true;
                const el = getActiveElement();
                if (el) {
                    el.text = state.text;
                    el._userHasChangedText = true;
                }
                const origText = panel.querySelector('#threeDTextInput');
                if (origText) origText.value = state.text;
                applySvgOrMeshTextUpdate(el);
            });
        }

        const bSubText = panel.querySelector('#threeDBadgeSubText');
        if (bSubText) {
            bSubText.addEventListener('input', (e) => {
                state.badgeSubtext = e.target.value;
                state._userHasChangedText = true;
                const el = getActiveElement();
                if (el) {
                    el.badgeSubtext = state.badgeSubtext;
                    el._userHasChangedText = true;
                }
                applySvgOrMeshTextUpdate(el);
            });
        }

        const bBgColor = panel.querySelector('#threeDBadgeBgColor');
        if (bBgColor) {
            bBgColor.addEventListener('input', (e) => {
                state.badgeBgColor = e.target.value;
                const el = getActiveElement();
                if (el) {
                    el.badgeBgColor = state.badgeBgColor;
                    el._userHasChangedColor = true;
                }
                updateElementColorsFast(el);
            });
        }

        const bTextColor = panel.querySelector('#threeDBadgeTextColor');
        if (bTextColor) {
            bTextColor.addEventListener('input', (e) => {
                const val = e.target.value;
                state.frontColor = val;
                const el = getActiveElement();
                if (el) {
                    el.frontColor = val;
                    el._userHasChangedColor = true;
                }
                const origFront = panel.querySelector('#threeDFrontColor');
                if (origFront) origFront.value = val;
                // Eğer yazı ve ikon ayrı değilse 3D yazı rengini de güncelle
                if (state.text3DMode !== 'separate') {
                    state.text3DColor = val;
                    if (el) el.text3DColor = val;
                    const tc = panel.querySelector('#threeDTextColorPicker');
                    if (tc) tc.value = val;
                }
                updateElementColorsFast(el);
            });
        }

        const bSideColor = panel.querySelector('#threeDBadgeSideColor');
        if (bSideColor) {
            bSideColor.addEventListener('input', (e) => {
                const val = e.target.value;
                state.badgeSideColor = val;
                state.sideColor = val;
                const el = getActiveElement();
                if (el) {
                    el.badgeSideColor = state.badgeSideColor;
                    el.sideColor = state.badgeSideColor;
                }
                updateElementColorsFast(el, { onlySide: true });
            });
        }

        // 🌟 Rozet Öge Görünüm Modu: 3D Kabartma vs Yassı Resim
        panel.querySelectorAll('#threeDBadgeModeEmboss, #threeDBadgeModeFlat').forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.getAttribute('data-mode') || 'emboss';
                state.badgeElementMode = mode;
                const el = getActiveElement();
                if (el) el.badgeElementMode = mode;
                panel.querySelectorAll('#threeDBadgeModeEmboss, #threeDBadgeModeFlat').forEach(b => b.classList.toggle('active', b === btn));
                const depthRow = panel.querySelector('#threeDBadgeEmbossDepthRow');
                if (depthRow) depthRow.style.display = (mode === 'emboss') ? 'flex' : 'none';
                recreateContentMeshes();
                syncControlsUI();
                requestRender();
            });
        });

        // 🌟 Rozet 3D Kabartma & Öge Konum/Boyut Slider Dinleyicileri
        const bEmbossDepth = panel.querySelector('#threeDBadgeEmbossDepthInput');
        if (bEmbossDepth) {
            bEmbossDepth.addEventListener('input', (e) => {
                const val = parseInt(e.target.value, 10) || 12;
                state.embossDepth = val;
                const el = getActiveElement();
                if (el) el.embossDepth = val;
                const lbl = panel.querySelector('#threeDBadgeEmbossDepthVal');
                if (lbl) lbl.textContent = val + 'px';
                recreateContentMeshes();
                requestRender();
            });
        }

        const bEmbossScale = panel.querySelector('#threeDBadgeEmbossScaleInput');
        if (bEmbossScale) {
            bEmbossScale.addEventListener('input', (e) => {
                const val = parseInt(e.target.value, 10) || 85;
                state.embossScale = val;
                const el = getActiveElement();
                if (el) el.embossScale = val;
                const lbl = panel.querySelector('#threeDBadgeEmbossScaleVal');
                if (lbl) lbl.textContent = val + '%';
                recreateContentMeshes();
                requestRender();
            });
        }

        const bEmbossOffsetY = panel.querySelector('#threeDBadgeEmbossOffsetYInput');
        if (bEmbossOffsetY) {
            bEmbossOffsetY.addEventListener('input', (e) => {
                const val = parseInt(e.target.value, 10) || 0;
                state.embossOffsetY = val;
                const el = getActiveElement();
                if (el) el.embossOffsetY = val;
                const lbl = panel.querySelector('#threeDBadgeEmbossOffsetYVal');
                if (lbl) lbl.textContent = (val > 0 ? '+' : '') + val + 'px';
                recreateContentMeshes();
                requestRender();
            });
        }

        const bEmbossOffsetX = panel.querySelector('#threeDBadgeEmbossOffsetXInput');
        if (bEmbossOffsetX) {
            bEmbossOffsetX.addEventListener('input', (e) => {
                const val = parseInt(e.target.value, 10) || 0;
                state.embossOffsetX = val;
                const el = getActiveElement();
                if (el) el.embossOffsetX = val;
                const lbl = panel.querySelector('#threeDBadgeEmbossOffsetXVal');
                if (lbl) lbl.textContent = (val > 0 ? '+' : '') + val + 'px';
                recreateContentMeshes();
                requestRender();
            });
        }

        // Hızlı Rozet Temaları
        panel.querySelectorAll('.three-d-badge-theme-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const bg = chip.getAttribute('data-bg');
                const front = chip.getAttribute('data-front');
                const side = chip.getAttribute('data-side');
                const el = getActiveElement();
                if (bg) { state.badgeBgColor = bg; if (el) el.badgeBgColor = bg; }
                if (front) {
                    state.frontColor = front;
                    if (el) el.frontColor = front;
                    if (state.text3DMode !== 'separate') {
                        state.text3DColor = front;
                        if (el) el.text3DColor = front;
                        const tc = panel.querySelector('#threeDTextColorPicker');
                        if (tc) tc.value = front;
                    }
                }
                if (side) { state.badgeSideColor = side; if (el) el.badgeSideColor = side; }
                updateElementColorsFast(el);
                syncControlsUI();
            });
        });

        // İkon Seç & Kaldır Butonları
        const openIconBtn = panel.querySelector('#threeDOpenIconPickerBtn');
        if (openIconBtn) {
            openIconBtn.addEventListener('click', () => {
                openIconPicker();
            });
        }

        const removeIconBtn = panel.querySelector('#threeDRemoveIconBtn');
        if (removeIconBtn) {
            removeIconBtn.addEventListener('click', () => {
                state.selectedIconId = 'none';
                state.sourceSvg = null;
                state.customIconSvg = null;
                const el = getActiveElement();
                if (el) {
                    el.selectedIconId = 'none';
                    el.sourceSvg = null;
                    el.customIconSvg = null;
                    if (el.reliefMesh && el.contentGroup) {
                        el.contentGroup.remove(el.reliefMesh);
                        if (el.reliefMesh.geometry) el.reliefMesh.geometry.dispose();
                        el.reliefMesh = null;
                    }
                }
                recreateContentMeshes();
                syncControlsUI();
                requestRender();
            });
        }

        // 🌟 3D Alt Metin / Yazı Kontrol Dinleyicileri
        const tog3DTextBtn = panel.querySelector('#threeDToggle3DTextBtn');
        if (tog3DTextBtn) {
            tog3DTextBtn.addEventListener('click', () => {
                state.show3DText = !state.show3DText;
                const el = getActiveElement();
                if (el) {
                    el.show3DText = state.show3DText;
                    if (el.show3DText && !el.text && !el.badgeSubtext) {
                        el.text = el.sourceItemName || '3D METİN';
                        state.text = el.text;
                    }
                }
                recreateContentMeshes();
                syncControlsUI();
                requestRender();
            });
        }

        const togTogether = panel.querySelector('#threeDTextModeTogether');
        const togSeparate = panel.querySelector('#threeDTextModeSeparate');
        if (togTogether) {
            togTogether.addEventListener('click', () => {
                state.text3DMode = 'together';
                const el = getActiveElement();
                if (el) {
                    el.text3DMode = 'together';
                    el.text3DPitch = 0;
                    el.text3DYaw = 0;
                    el.text3DRoll = 0;
                    // Birlikte yönlendir seçildiğinde yazı rengini ikon rengiyle eşitle
                    state.text3DColor = state.frontColor;
                    el.text3DColor = state.frontColor;
                }
                recreateContentMeshes();
                syncControlsUI();
                requestRender();
                if (window.showToast) window.showToast('🔗 3D Yazı ve İkon Birlikte Yönlendiriliyor', 'info');
            });
        }
        if (togSeparate) {
            togSeparate.addEventListener('click', () => {
                state.text3DMode = 'separate';
                const el = getActiveElement();
                if (el) el.text3DMode = 'separate';
                recreateContentMeshes();
                syncControlsUI();
                requestRender();
                if (window.showToast) window.showToast('🔓 3D Yazı Ayrı Yönlendirme Modu Açıldı', 'info');
            });
        }

        const subMainIn = panel.querySelector('#threeDSubtextMainInput');
        if (subMainIn) {
            subMainIn.addEventListener('input', (e) => {
                state.text = e.target.value;
                state._userHasChangedText = true;
                const el = getActiveElement();
                if (el) {
                    el.text = state.text;
                    el._userHasChangedText = true;
                }
                const origText = panel.querySelector('#threeDTextInput');
                if (origText) origText.value = state.text;
                const bMain = panel.querySelector('#threeDBadgeMainText');
                if (bMain) bMain.value = state.text;
                applySvgOrMeshTextUpdate(el);
                requestRender();
            });
        }

        const subSubIn = panel.querySelector('#threeDSubtextSubInput');
        if (subSubIn) {
            subSubIn.addEventListener('input', (e) => {
                state.badgeSubtext = e.target.value;
                state._userHasChangedText = true;
                const el = getActiveElement();
                if (el) {
                    el.badgeSubtext = state.badgeSubtext;
                    el._userHasChangedText = true;
                    const hasSvgText = !!(el.sourceSvg && el.sourceSvg.includes('<text'));
                    if (!hasSvgText && !el.text && state.badgeSubtext.trim() && el.elementType === 'element_3d') {
                        el.show3DText = true;
                        state.show3DText = true;
                    }
                }
                const bSub = panel.querySelector('#threeDBadgeSubText');
                if (bSub) bSub.value = state.badgeSubtext;
                applySvgOrMeshTextUpdate(el);
                requestRender();
            });
        }

        const textOffSlider = panel.querySelector('#threeDTextOffsetSlider');
        if (textOffSlider) {
            textOffSlider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                state.text3DOffset = val;
                const el = getActiveElement();
                if (el) el.text3DOffset = val;
                const lbl = panel.querySelector('#threeDTextOffsetVal');
                if (lbl) lbl.textContent = val + 'px';
                recreateContentMeshes();
                requestRender();
            });
        }

        const textXOffSlider = panel.querySelector('#threeDTextXOffsetSlider');
        if (textXOffSlider) {
            textXOffSlider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                state.text3DXOffset = val;
                const el = getActiveElement();
                if (el) el.text3DXOffset = val;
                const lbl = panel.querySelector('#threeDTextXOffsetVal');
                if (lbl) lbl.textContent = val + 'px';
                recreateContentMeshes();
                requestRender();
            });
        }
        const textXOffVal = panel.querySelector('#threeDTextXOffsetVal');
        if (textXOffVal) {
            textXOffVal.addEventListener('click', () => {
                state.text3DXOffset = 0;
                const el = getActiveElement();
                if (el) el.text3DXOffset = 0;
                if (textXOffSlider) textXOffSlider.value = 0;
                textXOffVal.textContent = '0px';
                recreateContentMeshes();
                requestRender();
            });
        }

        const textSzSlider = panel.querySelector('#threeDTextSizeSlider');
        if (textSzSlider) {
            textSzSlider.addEventListener('input', (e) => {
                const val = parseInt(e.target.value);
                state.text3DSize = val;
                const el = getActiveElement();
                if (el) el.text3DSize = val;
                const lbl = panel.querySelector('#threeDTextSizeVal');
                if (lbl) lbl.textContent = val + 'px';
                recreateContentMeshes();
                requestRender();
            });
        }

        const textDpSlider = panel.querySelector('#threeDTextDepthSlider');
        if (textDpSlider) {
            textDpSlider.addEventListener('input', (e) => {
                const val = parseInt(e.target.value);
                state.text3DDepth = val;
                const el = getActiveElement();
                if (el) el.text3DDepth = val;
                const lbl = panel.querySelector('#threeDTextDepthVal');
                if (lbl) lbl.textContent = val + 'px';
                recreateContentMeshes();
                requestRender();
            });
        }

        const textColPicker = panel.querySelector('#threeDTextColorPicker');
        if (textColPicker) {
            textColPicker.addEventListener('input', (e) => {
                const val = e.target.value;
                state.text3DColor = val;
                const el = getActiveElement();
                if (el) el.text3DColor = val;
                // Eğer yazı ve ikon ayrı değilse (birlikte modundaysa), ikon/rozet rengi de güncellensin
                if (state.text3DMode !== 'separate') {
                    state.frontColor = val;
                    if (el) el.frontColor = val;
                    const fc = panel.querySelector('#threeDFrontColor');
                    if (fc) fc.value = val;
                    const btc = panel.querySelector('#threeDBadgeTextColor');
                    if (btc) btc.value = val;
                }
                updateElementColorsFast(el);
            });
        }

        const textPitchSlider = panel.querySelector('#threeDTextPitchSlider');
        if (textPitchSlider) {
            textPitchSlider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                state.text3DPitch = val;
                const el = getActiveElement();
                if (el) el.text3DPitch = val;
                const lbl = panel.querySelector('#threeDTextPitchVal');
                if (lbl) lbl.textContent = val + '°';
                recreateContentMeshes();
                requestRender();
            });
        }

        const textYawSlider = panel.querySelector('#threeDTextYawSlider');
        if (textYawSlider) {
            textYawSlider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                state.text3DYaw = val;
                const el = getActiveElement();
                if (el) el.text3DYaw = val;
                const lbl = panel.querySelector('#threeDTextYawVal');
                if (lbl) lbl.textContent = val + '°';
                recreateContentMeshes();
                requestRender();
            });
        }

        // 🎯 3D Seçim Aç/Kapa Butonu
        const selToggleBtn = panel.querySelector('#threeDSelectionToggleBtn');
        if (selToggleBtn) {
            selToggleBtn.addEventListener('click', () => {
                toggleSelection();
            });
        }

        // 3D Eksen Gizmo Butonu
        const gizmoToggleBtn = panel.querySelector('#threeDGizmoToggleBtn');
        if (gizmoToggleBtn) {
            gizmoToggleBtn.addEventListener('click', () => {
                toggleGizmoMode();
            });
        }

        // Tutamaç & Gizmo Ayarları Aç/Kapat
        const gizmoSettingsToggleBtn = panel.querySelector('#threeDGizmoSettingsToggleBtn');
        const gizmoSettingsBox = panel.querySelector('#threeDGizmoSettingsBox');
        const gizmoSettingsCloseBtn = panel.querySelector('#threeDGizmoSettingsCloseBtn');

        function toggleGizmoSettings(open) {
            state.gizmoSettingsOpen = (open !== undefined) ? !!open : !state.gizmoSettingsOpen;
            if (gizmoSettingsBox) {
                gizmoSettingsBox.style.display = state.gizmoSettingsOpen ? 'block' : 'none';
            }
            if (gizmoSettingsToggleBtn) {
                gizmoSettingsToggleBtn.classList.toggle('active', !!state.gizmoSettingsOpen);
            }
            notifyExternalUpdates();
        }

        if (gizmoSettingsToggleBtn) {
            gizmoSettingsToggleBtn.addEventListener('click', () => toggleGizmoSettings());
        }
        if (gizmoSettingsCloseBtn) {
            gizmoSettingsCloseBtn.addEventListener('click', () => toggleGizmoSettings(false));
        }

        // Akıllı Orantılama Checkbox
        const autoFitCheck = panel.querySelector('#threeDGizmoAutoFitCheck');
        if (autoFitCheck) {
            autoFitCheck.addEventListener('change', (e) => {
                state.gizmoAutoFit = e.target.checked;
                updateGizmoPositions();
                notifyExternalUpdates();
            });
        }

        // Tutamaç Boyutu Slider
        const gizmoScaleInput = panel.querySelector('#threeDGizmoScaleInput');
        if (gizmoScaleInput) {
            gizmoScaleInput.addEventListener('input', (e) => {
                const val = parseInt(e.target.value) || 100;
                state.gizmoScale = val / 100;
                panel.querySelector('#threeDGizmoScaleVal').textContent = val + '%';
                updateGizmoPositions();
                notifyExternalUpdates();
                syncControlsUI();
            });
        }

        // Eksen Mesafesi Slider
        const distanceInput = panel.querySelector('#threeDGizmoDistanceInput');
        if (distanceInput) {
            distanceInput.addEventListener('input', (e) => {
                state.gizmoDistance = parseInt(e.target.value) || 75;
                panel.querySelector('#threeDGizmoDistanceVal').textContent = state.gizmoDistance + 'px';
                updateGizmoPositions();
                notifyExternalUpdates();
                syncControlsUI();
            });
        }

        // Opaklık Slider
        const opacityInput = panel.querySelector('#threeDGizmoOpacityInput');
        if (opacityInput) {
            opacityInput.addEventListener('input', (e) => {
                const val = parseInt(e.target.value) || 100;
                state.gizmoOpacity = val / 100;
                panel.querySelector('#threeDGizmoOpacityVal').textContent = val + '%';
                updateGizmoPositions();
                notifyExternalUpdates();
            });
        }

        // Eksen Rozetleri Checkbox
        const showLabelsCheck = panel.querySelector('#threeDGizmoShowLabelsCheck');
        if (showLabelsCheck) {
            showLabelsCheck.addEventListener('change', (e) => {
                state.gizmoShowLabels = e.target.checked;
                updateGizmoPositions();
                notifyExternalUpdates();
            });
        }

        // Canlı HUD Checkbox
        const showHudCheck = panel.querySelector('#threeDGizmoShowHudCheck');
        if (showHudCheck) {
            showHudCheck.addEventListener('change', (e) => {
                state.gizmoShowHud = e.target.checked;
                notifyExternalUpdates();
            });
        }

        // Corner Pin Butonu (kaldırıldı, geriye dönük güvenli kontrol)
        const pinToggleBtn = panel.querySelector('#threeDCornerPinToggleBtn');
        if (pinToggleBtn) {
            pinToggleBtn.addEventListener('click', () => {
                toggleCornerPinMode();
            });
        }

        // 🌟 Ekrana Ortala ve Varsayılana Döndür Butonları
        const panelCenterBtn = panel.querySelector('#threeDPanelCenterBtn');
        if (panelCenterBtn) {
            panelCenterBtn.addEventListener('click', centerOnScreen);
        }
        const panelResetBtn = panel.querySelector('#threeDPanelResetBtn');
        if (panelResetBtn) {
            panelResetBtn.addEventListener('click', resetToDefaults);
        }

        // 🌟 Başlıkta Belirtilen 3D Öge İsmi / Metni Doğrudan Düzenleme Dinleyicisi
        const headerTextInput = panel.querySelector('#threeDHeaderTextInput');
        if (headerTextInput) {
            headerTextInput.addEventListener('input', (e) => {
                const val = e.target.value;
                state.text = val;
                state._userHasChangedText = true;
                const el = getActiveElement();
                if (el) {
                    el.text = val;
                    el._userHasChangedText = true;
                    if (val.trim()) el.name = val;
                    // Eğer ögenin SVG içeriğinde <text> yoksa (villa, bina, çit, ağaç vb.)
                    // metin girildiğinde 3D metin modunu otomatik aç, silindiğinde kapat:
                    const hasSvgText = !!(el.sourceSvg && el.sourceSvg.includes('<text'));
                    if (!hasSvgText && el.elementType === 'element_3d') {
                        el.show3DText = !!val.trim();
                        state.show3DText = el.show3DText;
                    }
                }
                const origText = panel.querySelector('#threeDTextInput');
                if (origText) origText.value = val;
                const bMain = panel.querySelector('#threeDBadgeMainText');
                if (bMain) bMain.value = val;
                const subMain = panel.querySelector('#threeDSubtextMainInput');
                if (subMain) subMain.value = val;

                applySvgOrMeshTextUpdate(el);
                updateElementSelectorUI();
                requestRender();
            });
        }

        // Metin ve Kalınlık
        const textInput = panel.querySelector('#threeDTextInput');
        textInput.addEventListener('input', (e) => {
            state.text = e.target.value;
            state._userHasChangedText = true;
            const el = getActiveElement();
            if (el) {
                el.text = state.text;
                el._userHasChangedText = true;
            }
            recreateContentMeshes();
        });

        const sizeInput = panel.querySelector('#threeDSizeInput');
        sizeInput.addEventListener('input', (e) => {
            state.textSize = parseInt(e.target.value) || 36;
            panel.querySelector('#threeDSizeVal').textContent = state.textSize + 'px';
            recreateContentMeshes();
        });

        const depthInput = panel.querySelector('#threeDDepthInput');
        if (depthInput) {
            depthInput.addEventListener('input', (e) => {
                const parsedDepth = parseInt(e.target.value, 10);
                applyDepthChange(isNaN(parsedDepth) ? 16 : Math.max(0, parsedDepth));
            });
        }

        const depthDecBtn = panel.querySelector('#threeDDepthDecBtn');
        if (depthDecBtn) {
            depthDecBtn.addEventListener('click', () => {
                const curDepth = parseInt(state.depth, 10);
                applyDepthChange(Math.max(0, (isNaN(curDepth) ? 15 : curDepth) - 1));
            });
        }

        const depthIncBtn = panel.querySelector('#threeDDepthIncBtn');
        if (depthIncBtn) {
            depthIncBtn.addEventListener('click', () => {
                const curDepth = parseInt(state.depth, 10);
                applyDepthChange(Math.min(400, (isNaN(curDepth) ? 15 : curDepth) + 1));
            });
        }

        const depthValBadge = panel.querySelector('#threeDDepthVal');
        if (depthValBadge && depthValBadge.dataset.boundClick !== 'true') {
            depthValBadge.dataset.boundClick = 'true';
            depthValBadge.style.cursor = 'pointer';
            depthValBadge.title = 'Özel 3D kalınlık girmek için tıklayın';
            depthValBadge.addEventListener('click', (e) => {
                if (depthValBadge.querySelector('input')) return;
                e.stopPropagation();

                const cur = parseInt(state.depth, 10);
                const curSafe = isNaN(cur) ? 16 : cur;
                const origText = depthValBadge.textContent;
                const isDark = document.documentElement.getAttribute('data-theme') === 'dark' || 
                               (document.body && document.body.getAttribute('data-theme') === 'dark');

                const input = document.createElement('input');
                input.type = 'number';
                input.min = '0';
                input.max = '2000';
                input.value = curSafe;
                input.style.cssText = `
                    width: 48px;
                    height: 18px;
                    padding: 0 2px;
                    font-family: inherit;
                    font-size: 11px;
                    font-weight: 700;
                    text-align: center;
                    border: 1px solid #0284c7;
                    border-radius: 4px;
                    background: ${isDark ? '#1e293b' : '#ffffff'};
                    color: ${isDark ? '#f8fafc' : '#0f172a'};
                    outline: none;
                    box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.25);
                    box-sizing: border-box;
                `;

                depthValBadge.innerHTML = '';
                depthValBadge.appendChild(input);
                input.focus();
                input.select();

                let committed = false;
                const commit = () => {
                    if (committed) return;
                    committed = true;
                    const val = parseInt(input.value, 10);
                    if (!isNaN(val)) {
                        const num = Math.max(0, val);
                        if (depthInput && num > parseInt(depthInput.max, 10)) {
                            depthInput.max = Math.max(num, 400);
                        }
                        applyDepthChange(num);
                        depthValBadge.textContent = num + 'px';
                    } else {
                        depthValBadge.textContent = origText;
                    }
                };

                const cancel = () => {
                    if (committed) return;
                    committed = true;
                    depthValBadge.textContent = origText;
                };

                input.addEventListener('keydown', (ke) => {
                    if (ke.key === 'Enter') {
                        ke.preventDefault();
                        commit();
                    } else if (ke.key === 'Escape') {
                        ke.preventDefault();
                        cancel();
                    }
                });

                input.addEventListener('blur', commit);
            });
        }

        const bevelCheck = panel.querySelector('#threeDBevelCheck');
        if (bevelCheck) {
            bevelCheck.addEventListener('change', (e) => {
                state.bevelEnabled = e.target.checked;
                const isGroupAll = (state.groupEditMode === 'all');
                const pair = getSurfacePair();
                if (isGroupAll && pair) {
                    pair.baseEl.bevelEnabled = state.bevelEnabled;
                    pair.childEl.bevelEnabled = state.bevelEnabled;
                    recreateContentMeshes(pair.baseEl);
                    recreateContentMeshes(pair.childEl);
                } else {
                    recreateContentMeshes();
                }
            });
        }

        // Düzlem / Öge Ekseni Açısı (Eğim X, Yatay Y, Yatırma Z)
        const pitchInput = panel.querySelector('#threeDPitchInput');
        if (pitchInput) {
            pitchInput.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value) || 0;
                const pValEl = panel.querySelector('#threeDPitchVal');
                if (pValEl) pValEl.textContent = Math.round(val) + '°';
                const el = getActiveElement();
                if (isContentAngleControlled(el)) {
                    const deltaPitch = val - (state.itemPitch || 0);
                    state.itemPitch = val;
                    state.planePitch = 0;
                    if (el) {
                        el.itemPitch = val;
                        el.planePitch = 0;
                        el.contentQuat = null;
                        el._gizmoAngles = null;
                    }
                    updateContentTransform(el);
                    if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && deltaPitch !== 0) {
                        window.ThreeDGrouping.propagateRotationDelta(el, 0, deltaPitch, 0, 'item');
                    }
                } else {
                    const deltaPitch = val - (state.planePitch || 0);
                    state.planePitch = val;
                    if (el) {
                        el.planePitch = val;
                    }
                    updatePlaneTransform();
                    if (state.cornerPinActive) updateCornerPinHandlesFromScene();
                    if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && deltaPitch !== 0) {
                        window.ThreeDGrouping.propagateRotationDelta(getActiveElement(), 0, deltaPitch, 0, 'plane');
                    }
                }
                notifyExternalUpdates();
                requestRender();
            });
            pitchInput.addEventListener('change', () => {
                if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.recalibrateDepthForPlane === 'function') {
                    window.ThreeDSmartSun.recalibrateDepthForPlane();
                }
            });
        }

        const yawInput = panel.querySelector('#threeDYawInput');
        if (yawInput) {
            yawInput.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value) || 0;
                const yValEl = panel.querySelector('#threeDYawVal');
                if (yValEl) yValEl.textContent = Math.round(val) + '°';
                const el = getActiveElement();
                if (isContentAngleControlled(el)) {
                    let deltaYaw = val - (state.planeLocalRot || 0);
                    while (deltaYaw > 180) deltaYaw -= 360;
                    while (deltaYaw < -180) deltaYaw += 360;
                    state.planeLocalRot = val;
                    state.planeYaw = 0;
                    if (el) {
                        el.planeLocalRot = val;
                        el.planeYaw = 0;
                        el.contentQuat = null;
                        el._gizmoAngles = null;
                    }
                    updateContentTransform(el);
                    if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && deltaYaw !== 0) {
                        window.ThreeDGrouping.propagateRotationDelta(el, deltaYaw, 0, 0, 'item');
                    }
                } else {
                    const deltaYaw = val - (state.planeYaw || 0);
                    state.planeYaw = val;
                    if (el) {
                        el.planeYaw = val;
                    }
                    updatePlaneTransform();
                    if (state.cornerPinActive) updateCornerPinHandlesFromScene();
                    if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && deltaYaw !== 0) {
                        window.ThreeDGrouping.propagateRotationDelta(getActiveElement(), deltaYaw, 0, 0, 'plane');
                    }
                }
                notifyExternalUpdates();
                requestRender();
            });
        }

        const rollInput = panel.querySelector('#threeDRollInput');
        if (rollInput) {
            rollInput.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value) || 0;
                const rValEl = panel.querySelector('#threeDRollVal');
                if (rValEl) rValEl.textContent = Math.round(val) + '°';
                const el = getActiveElement();
                if (isContentAngleControlled(el)) {
                    let deltaRoll = val - (state.itemRoll || 0);
                    while (deltaRoll > 180) deltaRoll -= 360;
                    while (deltaRoll < -180) deltaRoll += 360;
                    state.itemRoll = val;
                    state.planeRoll = 0;
                    if (el) {
                        el.itemRoll = val;
                        el.planeRoll = 0;
                        el.contentQuat = null;
                        el._gizmoAngles = null;
                    }
                    updateContentTransform(el);
                    if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && deltaRoll !== 0) {
                        window.ThreeDGrouping.propagateRotationDelta(el, 0, 0, deltaRoll, 'item');
                    }
                } else {
                    const deltaRoll = val - (state.planeRoll || 0);
                    state.planeRoll = val;
                    if (el) {
                        el.planeRoll = val;
                    }
                    updatePlaneTransform();
                    if (state.cornerPinActive) updateCornerPinHandlesFromScene();
                    if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && deltaRoll !== 0) {
                        window.ThreeDGrouping.propagateRotationDelta(getActiveElement(), 0, 0, deltaRoll, 'plane');
                    }
                }
                notifyExternalUpdates();
                requestRender();
            });
        }

        const scaleInput = panel.querySelector('#threeDScaleInput');
        if (scaleInput) {
            scaleInput.addEventListener('input', (e) => {
                const oldScale = state.planeScale || 1.0;
                state.planeScale = (parseFloat(e.target.value) || 100) / 100;
                const sc = Math.round(state.planeScale * 100);
                const sv = panel.querySelector('#threeDScaleVal');
                if (sv) sv.textContent = sc + '%';
                panel.querySelectorAll('.three-d-size-chip').forEach(c => {
                    c.classList.toggle('active', parseInt(c.getAttribute('data-scale'), 10) === sc);
                });
                updatePlaneTransform();
                if (state.cornerPinActive) updateCornerPinHandlesFromScene();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateScaleDelta === 'function') {
                    window.ThreeDGrouping.propagateScaleDelta(getActiveElement(), state.planeScale, oldScale);
                }
                notifyExternalUpdates();
                requestRender();
            });
        }

        const scaleDecBtn = panel.querySelector('#threeDScaleDecBtn');
        if (scaleDecBtn) {
            scaleDecBtn.addEventListener('click', () => {
                const oldScale = state.planeScale || 1.0;
                let cur = Math.round(state.planeScale * 100);
                cur = Math.max(20, cur - 5);
                state.planeScale = cur / 100;
                if (scaleInput) scaleInput.value = cur;
                const sv = panel.querySelector('#threeDScaleVal');
                if (sv) sv.textContent = cur + '%';
                panel.querySelectorAll('.three-d-size-chip').forEach(c => {
                    c.classList.toggle('active', parseInt(c.getAttribute('data-scale'), 10) === cur);
                });
                updatePlaneTransform();
                if (state.cornerPinActive) updateCornerPinHandlesFromScene();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateScaleDelta === 'function') {
                    window.ThreeDGrouping.propagateScaleDelta(getActiveElement(), state.planeScale, oldScale);
                }
                notifyExternalUpdates();
                requestRender();
            });
        }

        const scaleIncBtn = panel.querySelector('#threeDScaleIncBtn');
        if (scaleIncBtn) {
            scaleIncBtn.addEventListener('click', () => {
                const oldScale = state.planeScale || 1.0;
                let cur = Math.round(state.planeScale * 100);
                cur = Math.min(300, cur + 5);
                state.planeScale = cur / 100;
                if (scaleInput) scaleInput.value = cur;
                const sv = panel.querySelector('#threeDScaleVal');
                if (sv) sv.textContent = cur + '%';
                panel.querySelectorAll('.three-d-size-chip').forEach(c => {
                    c.classList.toggle('active', parseInt(c.getAttribute('data-scale'), 10) === cur);
                });
                updatePlaneTransform();
                if (state.cornerPinActive) updateCornerPinHandlesFromScene();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateScaleDelta === 'function') {
                    window.ThreeDGrouping.propagateScaleDelta(getActiveElement(), state.planeScale, oldScale);
                }
                notifyExternalUpdates();
                requestRender();
            });
        }

        panel.querySelectorAll('.three-d-size-chip:not(.three-d-height-chip)').forEach(chip => {
            chip.addEventListener('click', () => {
                const oldScale = state.planeScale || 1.0;
                const sc = parseInt(chip.getAttribute('data-scale'), 10) || 100;
                state.planeScale = sc / 100;
                if (scaleInput) scaleInput.value = sc;
                const sv = panel.querySelector('#threeDScaleVal');
                if (sv) sv.textContent = sc + '%';
                panel.querySelectorAll('.three-d-size-chip:not(.three-d-height-chip)').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                updatePlaneTransform();
                if (state.cornerPinActive) updateCornerPinHandlesFromScene();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateScaleDelta === 'function') {
                    window.ThreeDGrouping.propagateScaleDelta(getActiveElement(), state.planeScale, oldScale);
                }
                notifyExternalUpdates();
                requestRender();
            });
        });

        // Dikey Boy / Yükseklik (Tabandan Yukarı Uzatma)
        const applyHeightScaleChange = (val) => {
            const hVal = Math.max(30, Math.min(400, val));
            state.heightScale = hVal / 100;
            const hInput = panel.querySelector('#threeDHeightScaleInput');
            if (hInput) hInput.value = hVal;
            const hSpan = panel.querySelector('#threeDHeightScaleVal');
            if (hSpan) hSpan.textContent = hVal + '%';
            const el = getActiveElement();
            if (el) {
                el.heightScale = state.heightScale;
                updateContentTransform(el);
                if (state.groupEditMode === 'all') {
                    let sibs = [];
                    if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
                        const sel = window.ThreeDGrouping.getSelected3DElements();
                        if (sel.length > 1 && sel.some(m => m && m.id === el.id)) {
                            sibs = sel.filter(m => m && m.id !== el.id);
                        }
                    }
                    if (sibs.length === 0 && el.groupId) {
                        sibs = elements.filter(m => m && m.groupId === el.groupId && m.id !== el.id);
                    }
                    sibs.forEach(m => {
                        m.heightScale = state.heightScale;
                        updateContentTransform(m);
                    });
                }
            }
            notifyExternalUpdates();
            requestRender();
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                window.ThreeDGrouping.updateSelectionVisuals();
            }
        };

        const heightScaleInput = panel.querySelector('#threeDHeightScaleInput');
        if (heightScaleInput) {
            heightScaleInput.addEventListener('input', (e) => {
                applyHeightScaleChange(parseInt(e.target.value, 10) || 100);
            });
        }

        const heightScaleDecBtn = panel.querySelector('#threeDHeightScaleDecBtn');
        if (heightScaleDecBtn) {
            heightScaleDecBtn.addEventListener('click', () => {
                const cur = Math.round((state.heightScale || 1.0) * 100);
                applyHeightScaleChange(cur - 10);
            });
        }

        const heightScaleIncBtn = panel.querySelector('#threeDHeightScaleIncBtn');
        if (heightScaleIncBtn) {
            heightScaleIncBtn.addEventListener('click', () => {
                const cur = Math.round((state.heightScale || 1.0) * 100);
                applyHeightScaleChange(cur + 10);
            });
        }

        const gridCheck = panel.querySelector('#threeDGridCheck');
        if (gridCheck) {
            gridCheck.addEventListener('change', (e) => {
                state.showPlaneGrid = e.target.checked;
                if (gridHelper) gridHelper.visible = !!state.selected && state.showPlaneGrid;
                requestRender();
            });
        }

        // İnce Ayarlar: Düzlem İçi Dönüş & Yükseklik
        const localRotInput = panel.querySelector('#threeDLocalRotInput');
        if (localRotInput) {
            localRotInput.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value) || 0;
                let deltaYaw = val - (state.planeLocalRot || 0);
                while (deltaYaw > 180) deltaYaw -= 360;
                while (deltaYaw < -180) deltaYaw += 360;
                state.planeLocalRot = val;
                const lValEl = panel.querySelector('#threeDLocalRotVal');
                if (lValEl) lValEl.textContent = (state.planeLocalRot > 0 ? '+' : '') + state.planeLocalRot + '°';
                const el = getActiveElement();
                if (el) {
                    el.planeLocalRot = val;
                    el.contentQuat = null;
                    el._gizmoAngles = null;
                }
                syncActiveElementFromState();
                updateContentTransform();
                updateGizmoPositions();
                notifyExternalUpdates();
                requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateRotationDelta === 'function' && deltaYaw !== 0) {
                    window.ThreeDGrouping.propagateRotationDelta(getActiveElement(), deltaYaw, 0, 0, 'item');
                }
            });
        }

        const elevInput = panel.querySelector('#threeDElevationInput');
        if (elevInput) {
            elevInput.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value) || 0;
                const deltaElev = val - (state.planeElevation || 0);
                state.planeElevation = val;
                const eValEl = panel.querySelector('#threeDElevationVal');
                if (eValEl) eValEl.textContent = state.planeElevation + 'px';
                const el = getActiveElement();
                if (el) {
                    el.planeElevation = val;
                }
                syncActiveElementFromState();
                updateContentTransform();
                updateGizmoPositions();
                notifyExternalUpdates();
                requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateDragDelta === 'function' && deltaElev !== 0) {
                    window.ThreeDGrouping.propagateDragDelta(getActiveElement(), 0, 0, deltaElev);
                }
            });
        }

        // Presets
        panel.querySelectorAll('.three-d-preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const p = btn.getAttribute('data-preset');
                if (p) applyPreset(p);
            });
        });

        // Modeli Merkezle & Tabana Oturt
        const autoCenterBtn = panel.querySelector('#threeDAutoCenterBtn');
        if (autoCenterBtn) {
            autoCenterBtn.addEventListener('click', () => {
                autoCenterActiveElement('center');
            });
        }
        const alignBaseBtn = panel.querySelector('#threeDAlignBaseBtn');
        if (alignBaseBtn) {
            alignBaseBtn.addEventListener('click', () => {
                autoCenterActiveElement('base');
            });
        }
        const mirrorOppositeBtn = panel.querySelector('#threeDMirrorOppositeBtn');
        if (mirrorOppositeBtn) {
            mirrorOppositeBtn.addEventListener('click', () => {
                if (window.MirrorAdapter && typeof window.MirrorAdapter.mirrorSelection === 'function') {
                    window.MirrorAdapter.mirrorSelection({ axis: 'x' });
                } else {
                    mirror3DElement(getActiveElement(), { axis: 'x' });
                    if (typeof window.recordHistory === 'function') window.recordHistory('Karşıya Aynalandı', true);
                }
            });
        }

        // Duruş Modu
        const flatBtn = panel.querySelector('#threeDOrientFlatBtn');
        const standBtn = panel.querySelector('#threeDOrientStandBtn');
        flatBtn.addEventListener('click', () => {
            state.orientation = 'flat';
            expandWithGroupTargets(getMultiSelected3DTargets()).forEach(t => {
                t.orientation = 'flat';
                updatePlaneTransform(t);
                updateContentTransform(t);
            });
            if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.recalibrateDepthForPlane === 'function') {
                window.ThreeDSmartSun.recalibrateDepthForPlane();
            }
            syncControlsUI();
            updateGizmoPositions();
            notifyExternalUpdates();
            requestRender();
        });
        standBtn.addEventListener('click', () => {
            state.orientation = 'standing';
            expandWithGroupTargets(getMultiSelected3DTargets()).forEach(t => {
                t.orientation = 'standing';
                updatePlaneTransform(t);
                updateContentTransform(t);
            });
            if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.recalibrateDepthForPlane === 'function') {
                window.ThreeDSmartSun.recalibrateDepthForPlane();
            }
            syncControlsUI();
            updateGizmoPositions();
            notifyExternalUpdates();
            requestRender();
        });

        // Renkler
        const frontColor = panel.querySelector('#threeDFrontColor');
        if (frontColor) {
            frontColor.addEventListener('input', (e) => {
                const val = e.target.value;
                state.frontColor = val;
                if (state.text3DMode !== 'separate') {
                    state.text3DColor = val;
                    const tc = panel.querySelector('#threeDTextColorPicker');
                    if (tc) tc.value = val;
                }
                const targets = expandWithGroupTargets(getMultiSelected3DTargets());
                targets.forEach(t => {
                    t.frontColor = val;
                    t.customFill = null;
                    t._userHasChangedColor = true;
                    if (state.text3DMode !== 'separate') {
                        t.text3DColor = val;
                    }
                    updateElementColorsFast(t, { onlyFront: true });
                });
            });
        }

        const plaketBgColor = panel.querySelector('#threeDPlaketBgColor');
        if (plaketBgColor) {
            plaketBgColor.addEventListener('input', (e) => {
                const val = e.target.value;
                state.badgeBgColor = val;
                const multiSel = getMultiSelected3DTargets();
                const targets = (multiSel.length > 1)
                    ? multiSel
                    : ((state.groupEditMode === 'all' && getSurfacePair()) ? [getSurfacePair().baseEl] : multiSel);
                targets.forEach(target => {
                    target.badgeBgColor = val;
                    target._userHasChangedColor = true;
                    updateElementColorsFast(target);
                });
                if (targets.length) {
                    const exBg = panel.querySelector('#threeDExactBadgeBgColor');
                    if (exBg) exBg.value = val;
                }
            });
        }

        const sideColor = panel.querySelector('#threeDSideColor');
        if (sideColor) {
            sideColor.addEventListener('input', (e) => {
                const val = e.target.value;
                state.sideColor = val;
                const targets = expandWithGroupTargets(getMultiSelected3DTargets());
                targets.forEach(t => {
                    t.sideColor = val;
                    t.badgeSideColor = val;
                    updateElementColorsFast(t, { onlySide: true });
                });
            });
        }

        panel.querySelectorAll('.three-d-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                if (chip.hasAttribute('data-neon')) return;
                const isReset = (chip.getAttribute('data-reset') === 'true');
                const targets = expandWithGroupTargets(getMultiSelected3DTargets());
                if (!targets.length) return;

                if (isReset) {
                    const activeFirst = getActiveElement() || targets[0];
                    if (activeFirst) {
                        state.frontColor = activeFirst._originalFrontColor || '#ffffff';
                        state.sideColor = activeFirst._originalSideColor || '#334155';
                        if (state.text3DMode !== 'separate') {
                            state.text3DColor = state.frontColor;
                        }
                    }
                    targets.forEach(t => {
                        if (t.customGltfModel && window.ThreeDModelColors) {
                            window.ThreeDModelColors.resetAllColors(t);
                            return;
                        }
                        t._userHasChangedColor = false;
                        t.frontColor = t._originalFrontColor || '#ffffff';
                        t.sideColor = t._originalSideColor || '#334155';
                        t.badgeSideColor = t.sideColor;
                        if (state.text3DMode !== 'separate') {
                            t.text3DColor = t.frontColor;
                        }
                        updateElementColorsFast(t);
                    });
                    const activeEl = getActiveElement() || targets[0];
                    state.frontColor = activeEl.frontColor;
                    state.sideColor = activeEl.sideColor;
                    state.text3DColor = activeEl.text3DColor || activeEl.frontColor;
                    if (frontColor) frontColor.value = safeHexColor(state.frontColor, '#ffffff');
                    if (sideColor) sideColor.value = safeHexColor(state.sideColor, '#334155');
                    const tc = panel.querySelector('#threeDTextColorPicker');
                    if (tc && state.text3DMode !== 'separate') tc.value = safeHexColor(state.text3DColor, '#ffffff');
                    return;
                }

                const chipFront = chip.getAttribute('data-front');
                const chipSide = chip.getAttribute('data-side');
                const gltfTargets = targets.filter(t => t && t.customGltfModel);
                if (gltfTargets.length > 0 && window.ThreeDModelColors) {
                    gltfTargets.forEach(t => window.ThreeDModelColors.applyPrimaryColor(t, chipFront));
                }
                const stdTargets = targets.filter(t => !t || !t.customGltfModel);
                if (stdTargets.length === 0) return;

                state.frontColor = chipFront;
                state.sideColor = chipSide;
                if (state.text3DMode !== 'separate') {
                    state.text3DColor = chipFront;
                    const tc = panel.querySelector('#threeDTextColorPicker');
                    if (tc) tc.value = chipFront;
                }
                if (frontColor) frontColor.value = state.frontColor;
                if (sideColor) sideColor.value = state.sideColor;
                stdTargets.forEach(t => {
                    t.frontColor = state.frontColor;
                    t.sideColor = state.sideColor;
                    t.badgeSideColor = state.sideColor;
                    t.customFill = null;
                    t._userHasChangedColor = true;
                    if (state.text3DMode !== 'separate') {
                        t.text3DColor = state.frontColor;
                    }
                    updateElementColorsFast(t);
                });
            });
        });

        // 🌟 3D Neon ve Parlama Olay Dinleyicileri
        const neonColorInput = panel.querySelector('#threeDNeonColor');
        if (neonColorInput) {
            neonColorInput.addEventListener('input', (e) => {
                const val = e.target.value;
                state.neonColor = val;
                expandWithGroupTargets(getMultiSelected3DTargets()).forEach(el => {
                    el.neonColor = val;
                    updateNeonEffect(el);
                });
            });
        }

        panel.querySelectorAll('.three-d-chip[data-neon]').forEach(chip => {
            chip.addEventListener('click', () => {
                const nColor = chip.getAttribute('data-neon');
                if (!nColor) return;
                state.neonColor = nColor;
                const ncInput = panel.querySelector('#threeDNeonColor');
                if (ncInput) ncInput.value = nColor;
                expandWithGroupTargets(getMultiSelected3DTargets()).forEach(el => {
                    el.neonColor = nColor;
                    updateNeonEffect(el);
                });
            });
        });

        // 🌟 Hazır Neon Efekti Preset Butonları
        panel.querySelectorAll('.neon-preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const presetKey = btn.getAttribute('data-preset');
                if (!presetKey) return;
                state.neonPreset = presetKey;
                const targets = expandWithGroupTargets(getMultiSelected3DTargets());
                let autoOpenedFront = false;
                targets.forEach(el => {
                    el.neonPreset = presetKey;
                    const curInt = el.neonFrontIntensity !== undefined ? el.neonFrontIntensity : (state.neonFrontIntensity || 0);
                    if (curInt === 0) {
                        el.neonFrontIntensity = 80;
                        autoOpenedFront = true;
                    }
                    updateNeonEffect(el);
                });
                if (autoOpenedFront) {
                    state.neonFrontIntensity = 80;
                    const frontIn = panel.querySelector('#threeDNeonFrontInput');
                    if (frontIn) frontIn.value = 80;
                    const frontValEl = panel.querySelector('#threeDNeonFrontVal');
                    if (frontValEl) frontValEl.textContent = '80%';
                }
                panel.querySelectorAll('.neon-preset-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                requestRender();
            });
        });

        const neonFrontInput = panel.querySelector('#threeDNeonFrontInput');
        if (neonFrontInput) {
            neonFrontInput.addEventListener('input', (e) => {
                const val = parseInt(e.target.value, 10) || 0;
                state.neonFrontIntensity = val;
                const valEl = panel.querySelector('#threeDNeonFrontVal');
                if (valEl) valEl.textContent = val + '%';
                expandWithGroupTargets(getMultiSelected3DTargets()).forEach(el => {
                    el.neonFrontIntensity = val;
                    updateNeonEffect(el);
                });
            });
        }

        const neonEdgeInput = panel.querySelector('#threeDNeonEdgeInput');
        if (neonEdgeInput) {
            neonEdgeInput.addEventListener('input', (e) => {
                const val = parseInt(e.target.value, 10) || 0;
                state.neonEdgeIntensity = val;
                state.neonEdgeGlow = (val > 0);
                const valEl = panel.querySelector('#threeDNeonEdgeVal');
                if (valEl) valEl.textContent = val + '%';
                expandWithGroupTargets(getMultiSelected3DTargets()).forEach(el => {
                    el.neonEdgeIntensity = val;
                    el.neonEdgeGlow = (val > 0);
                    updateNeonEffect(el);
                });
            });
        }

        const gradCheck = panel.querySelector('#threeDGradientCheck');
        if (gradCheck) {
            gradCheck.addEventListener('change', (e) => {
                const val = !!e.target.checked;
                state.useGradient = val;
                expandWithGroupTargets(getMultiSelected3DTargets()).forEach(el => {
                    el.useGradient = val;
                    updateElementColorsFast(el);
                });
                requestRender();
            });
        }

        // ☀️ 3D Güneş & Oda Işığı Dinleyicileri
        const smartSunBtn = panel.querySelector('#threeDSmartSunBtn');
        if (smartSunBtn) {
            smartSunBtn.addEventListener('click', () => {
                if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.autoAlign === 'function') {
                    window.ThreeDSmartSun.autoAlign({ force: true, showToast: true });
                }
            });
        }

        const shadowFloorBtn = panel.querySelector('#threeDShadowFloorBtn');
        if (shadowFloorBtn) {
            shadowFloorBtn.addEventListener('click', () => {
                setShadowSurfaceMode('floor');
            });
        }
        const shadowWallBtn = panel.querySelector('#threeDShadowWallBtn');
        if (shadowWallBtn) {
            shadowWallBtn.addEventListener('click', () => {
                setShadowSurfaceMode('wall');
            });
        }

        const presetRight = panel.querySelector('#threeDSunPresetRight');
        if (presetRight) {
            presetRight.addEventListener('click', () => {
                if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.markManualOverride === 'function') {
                    window.ThreeDSmartSun.markManualOverride();
                }
                state.sunPosX = 350;
                state.sunPosY = 600;
                state.sunPosZ = 450;
                updateLighting();
                syncControlsUI();
                updateGizmoPositions();
                notifyExternalUpdates();
                requestRender();
            });
        }

        const presetLeft = panel.querySelector('#threeDSunPresetLeft');
        if (presetLeft) {
            presetLeft.addEventListener('click', () => {
                if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.markManualOverride === 'function') {
                    window.ThreeDSmartSun.markManualOverride();
                }
                state.sunPosX = -350;
                state.sunPosY = 600;
                state.sunPosZ = 450;
                updateLighting();
                syncControlsUI();
                updateGizmoPositions();
                notifyExternalUpdates();
                requestRender();
            });
        }

        const presetTop = panel.querySelector('#threeDSunPresetTop');
        if (presetTop) {
            presetTop.addEventListener('click', () => {
                if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.markManualOverride === 'function') {
                    window.ThreeDSmartSun.markManualOverride();
                }
                state.sunPosX = 0;
                state.sunPosY = 750;
                state.sunPosZ = 450;
                updateLighting();
                syncControlsUI();
                updateGizmoPositions();
                notifyExternalUpdates();
                requestRender();
            });
        }

        const presetFront = panel.querySelector('#threeDSunPresetFront');
        if (presetFront) {
            presetFront.addEventListener('click', () => {
                if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.markManualOverride === 'function') {
                    window.ThreeDSmartSun.markManualOverride();
                }
                state.sunPosX = 0;
                state.sunPosY = 450;
                state.sunPosZ = 650;
                updateLighting();
                syncControlsUI();
                updateGizmoPositions();
                notifyExternalUpdates();
                requestRender();
            });
        }

        const sunPosXInput = panel.querySelector('#threeDSunPosX');
        if (sunPosXInput) {
            sunPosXInput.addEventListener('input', (e) => {
                if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.markManualOverride === 'function') {
                    window.ThreeDSmartSun.markManualOverride();
                }
                state.sunPosX = parseInt(e.target.value) || 0;
                panel.querySelector('#threeDSunPosXVal').textContent = state.sunPosX + 'px';
                updateLighting();
                updateGizmoPositions();
                notifyExternalUpdates();
                requestRender();
            });
        }

        const sunPosYInput = panel.querySelector('#threeDSunPosY');
        if (sunPosYInput) {
            sunPosYInput.addEventListener('input', (e) => {
                if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.markManualOverride === 'function') {
                    window.ThreeDSmartSun.markManualOverride();
                }
                state.sunPosY = parseInt(e.target.value) || 0;
                panel.querySelector('#threeDSunPosYVal').textContent = state.sunPosY + 'px';
                updateLighting();
                updateGizmoPositions();
                notifyExternalUpdates();
                requestRender();
            });
        }

        const sunPosZInput = panel.querySelector('#threeDSunPosZ');
        if (sunPosZInput) {
            sunPosZInput.addEventListener('input', (e) => {
                if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.markManualOverride === 'function') {
                    window.ThreeDSmartSun.markManualOverride();
                }
                state.sunPosZ = parseInt(e.target.value) || 0;
                panel.querySelector('#threeDSunPosZVal').textContent = state.sunPosZ + 'px';
                updateLighting();
                updateGizmoPositions();
                notifyExternalUpdates();
                requestRender();
            });
        }

        const toggleAdvSunBtn = panel.querySelector('#threeDToggleAdvSunBtn');
        const advSunBox = panel.querySelector('#threeDAdvSunBox');
        if (toggleAdvSunBtn && advSunBox) {
            toggleAdvSunBtn.addEventListener('click', () => {
                const isOpen = advSunBox.style.display !== 'none';
                advSunBox.style.display = isOpen ? 'none' : 'block';
                toggleAdvSunBtn.classList.toggle('active', !isOpen);
            });
        }

        const lightIntensityInput = panel.querySelector('#threeDLightIntensity');
        if (lightIntensityInput) {
            lightIntensityInput.addEventListener('input', (e) => {
                state.lightIntensity = parseFloat(e.target.value) || 1.3;
                panel.querySelector('#threeDLightIntensityVal').textContent = state.lightIntensity + 'x';
                updateLighting();
                notifyExternalUpdates();
                requestRender();
            });
        }

        const frontFillInput = panel.querySelector('#threeDFrontFillInput');
        if (frontFillInput) {
            frontFillInput.addEventListener('input', (e) => {
                const rawVal = parseFloat(e.target.value);
                const pct = isNaN(rawVal) ? 45 : Math.max(0, Math.min(150, rawVal));
                state.frontFillIntensity = pct / 100;
                const fv = panel.querySelector('#threeDFrontFillVal');
                if (fv) fv.textContent = Math.round(pct) + '%';
                updateLighting();
                notifyExternalUpdates();
                requestRender();
            });
        }

        const shadowLenInput = panel.querySelector('#threeDShadowLengthInput');
        if (shadowLenInput) {
            shadowLenInput.addEventListener('input', (e) => {
                const val = Math.max(0.3, Math.min(2.5, parseFloat(e.target.value) || 1.0));
                state.shadowLength = val;
                const slv = panel.querySelector('#threeDShadowLengthVal');
                if (slv) slv.textContent = val.toFixed(1) + 'x';
                updateLighting();
                notifyExternalUpdates();
                requestRender();
            });
        }

        const sunGizmoToggleBtn = panel.querySelector('#threeDSunGizmoToggleBtn');
        if (sunGizmoToggleBtn) {
            sunGizmoToggleBtn.addEventListener('click', () => {
                toggleSunGizmo();
            });
        }

        const shadowOp = panel.querySelector('#threeDShadowOpacity');
        if (shadowOp) {
            shadowOp.addEventListener('input', (e) => {
                const rawVal = parseFloat(e.target.value);
                state.shadowOpacity = (isNaN(rawVal) ? 0 : rawVal) / 100;
                const act = getActiveElement();
                if (act) act.shadowOpacity = state.shadowOpacity;
                panel.querySelector('#threeDShadowVal').textContent = Math.round(state.shadowOpacity * 100) + '%';
                updateLighting();
                updatePlaneTransform();
                notifyExternalUpdates();
                requestRender();
            });
        }

        const shadowSoft = panel.querySelector('#threeDShadowSoftness');
        if (shadowSoft) {
            shadowSoft.addEventListener('input', (e) => {
                state.shadowSoftness = parseFloat(e.target.value) || 2.5;
                panel.querySelector('#threeDShadowSoftVal').textContent = state.shadowSoftness + 'x';
                syncActiveElementFromState();
                updateLighting();
                notifyExternalUpdates();
                requestRender();
            });
        }

        // Çoklu Öge Çubuğu Dinleyicileri
        const elemSelector = panel.querySelector('#threeDElementSelector');
        if (elemSelector) {
            elemSelector.addEventListener('change', (e) => {
                setActiveElement(e.target.value);
            });
        }
        const addBtn = panel.querySelector('#threeDAddNewElementBtn');
        if (addBtn) {
            addBtn.addEventListener('click', () => {
                const count = elements.length + 1;
                const newEl = createDefaultElement({
                    name: '3D Metin ' + count,
                    text: '3D ÖGE ' + count,
                    posX: (elements.length % 5) * 35,
                    posY: (elements.length % 5) * -35
                });
                initElementThreeObjects(newEl);
                elements.push(newEl);
                setActiveElement(newEl);
                recreateContentMeshes(newEl);
                update3DLayersOrder();
                if (window.showToast) window.showToast('Yeni 3D öge tuvale eklendi', 'success');
            });
        }
        const dupBtn = panel.querySelector('#threeDDuplicateElementBtn');
        if (dupBtn) {
            dupBtn.addEventListener('click', () => {
                const act = getActiveElement();
                if (act) {
                    duplicate3DElement(act);
                }
            });
        }
        const delBtn = panel.querySelector('#threeDDeleteElementBtn');
        if (delBtn) {
            delBtn.addEventListener('click', () => {
                delete3DElement();
            });
        }
        const layerUpBtn = panel.querySelector('#threeDLayerUpBtn');
        if (layerUpBtn) {
            layerUpBtn.addEventListener('click', () => {
                bring3DElementForward();
            });
        }
        const layerDownBtn = panel.querySelector('#threeDLayerDownBtn');
        if (layerDownBtn) {
            layerDownBtn.addEventListener('click', () => {
                send3DElementBackward();
            });
        }

        // 🌟 Grup & Yüzey Kontrolleri Dinleyicileri
        const ungroupBtn = panel.querySelector('#threeDUngroupBtn');
        if (ungroupBtn) {
            ungroupBtn.addEventListener('click', () => {
                const activeEl = getActiveElement();
                if (activeEl && activeEl.groupId && window.ThreeDGrouping) {
                    window.ThreeDGrouping.ungroupElements(activeEl.groupId);
                    updateElementSelectorUI();
                    requestRender();
                }
            });
        }

        const editAllBtn = panel.querySelector('#threeDGroupEditAllBtn');
        if (editAllBtn) {
            editAllBtn.addEventListener('click', () => {
                state.groupEditMode = 'all';
                const pair = getSurfacePair();
                if (pair) {
                    setActiveElement(pair.baseEl.id);
                }
                syncControlsUI();
                updateElementSelectorUI();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
                requestRender();
            });
        }


        const swapBtn = panel.querySelector('#threeDQuickSwapBtn');
        if (swapBtn) {
            swapBtn.addEventListener('click', () => {
                const pair = getSurfacePair();
                if (pair && window.ThreeDAlign) {
                    window.ThreeDAlign.swapSurfaceRoles(pair.baseEl, pair.childEl);
                    syncControlsUI();
                    updateElementSelectorUI();
                    requestRender();
                }
            });
        }

        const offsetInput = panel.querySelector('#threeDSurfaceOffsetInput');
        const offsetValLbl = panel.querySelector('#threeDSurfaceOffsetVal');
        if (offsetInput) {
            offsetInput.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                if (offsetValLbl) {
                    offsetValLbl.textContent = (val > 0 ? '+' : '') + val + 'px';
                }
                const pair = getSurfacePair();
                if (pair && window.ThreeDAlign) {
                    window.ThreeDAlign.setSurfaceOffset(pair.childEl, pair.baseEl, val);
                    requestRender();
                }
            });
        }

        const applyQuickOffset = (val) => {
            if (offsetInput) offsetInput.value = val;
            if (offsetValLbl) offsetValLbl.textContent = (val > 0 ? '+' : '') + val + 'px';
            const pair = getSurfacePair();
            if (pair && window.ThreeDAlign) {
                window.ThreeDAlign.setSurfaceOffset(pair.childEl, pair.baseEl, val);
                requestRender();
            }
        };

        const quickOutBtn = panel.querySelector('#threeDQuickOutBtn');
        if (quickOutBtn) quickOutBtn.addEventListener('click', () => applyQuickOffset(15));

        const quickFlushBtn = panel.querySelector('#threeDQuickFlushBtn');
        if (quickFlushBtn) quickFlushBtn.addEventListener('click', () => applyQuickOffset(0));

        const quickInBtn = panel.querySelector('#threeDQuickInBtn');
        if (quickInBtn) quickInBtn.addEventListener('click', () => applyQuickOffset(-15));

        const quickBackBtn = panel.querySelector('#threeDQuickBackBtn');
        if (quickBackBtn) quickBackBtn.addEventListener('click', () => applyQuickOffset(-50));

        // Yüzey Üzerinde Dikey & Yatay Konumlandırma Dinleyicileri
        const vertInput = panel.querySelector('#threeDSurfaceVertOffsetInput');
        const vertValLbl = panel.querySelector('#threeDSurfaceVertOffsetVal');
        if (vertInput) {
            vertInput.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value) || 0;
                if (vertValLbl) vertValLbl.textContent = (val > 0 ? '+' : '') + val + 'px';
                const pair = getSurfacePair();
                if (pair && window.ThreeDAlign) {
                    window.ThreeDAlign.setSurfaceLocalOffsets(pair.childEl, pair.baseEl, pair.childEl.surfaceLocalX, val);
                    requestRender();
                }
            });
        }

        const horizInput = panel.querySelector('#threeDSurfaceHorizOffsetInput');
        const horizValLbl = panel.querySelector('#threeDSurfaceHorizOffsetVal');
        if (horizInput) {
            horizInput.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value) || 0;
                if (horizValLbl) horizValLbl.textContent = (val > 0 ? '+' : '') + val + 'px';
                const pair = getSurfacePair();
                if (pair && window.ThreeDAlign) {
                    window.ThreeDAlign.setSurfaceLocalOffsets(pair.childEl, pair.baseEl, val, pair.childEl.surfaceLocalZ);
                    requestRender();
                }
            });
        }

        const angleInput = panel.querySelector('#threeDSurfaceAngleInput');
        const angleValLbl = panel.querySelector('#threeDSurfaceAngleVal');
        if (angleInput) {
            angleInput.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value) || 0;
                if (angleValLbl) angleValLbl.textContent = (val > 0 ? '+' : '') + val + '°';
                const pair = getSurfacePair();
                if (pair && pair.childEl) {
                    if (window.ThreeDAlign && typeof window.ThreeDAlign.setSurfaceAngle === 'function') {
                        window.ThreeDAlign.setSurfaceAngle(pair.childEl, pair.baseEl, val);
                    } else {
                        pair.childEl.surfaceAngle = val;
                        updateContentTransform(pair.childEl);
                        requestRender();
                    }
                }
            });
        }

        const centerBtn = panel.querySelector('#threeDSurfaceCenterBtn');
        if (centerBtn) {
            centerBtn.addEventListener('click', () => {
                if (vertInput) vertInput.value = 0;
                if (vertValLbl) vertValLbl.textContent = '0px';
                if (horizInput) horizInput.value = 0;
                if (horizValLbl) horizValLbl.textContent = '0px';
                if (offsetInput) offsetInput.value = 2.5;
                if (offsetValLbl) offsetValLbl.textContent = '+2.5px';
                if (angleInput) angleInput.value = 0;
                if (angleValLbl) angleValLbl.textContent = '0°';
                const pair = getSurfacePair();
                if (pair) {
                    if (window.ThreeDAlign) {
                        window.ThreeDAlign.setSurfaceLocalOffsets(pair.childEl, pair.baseEl, 0, 0);
                        window.ThreeDAlign.setSurfaceOffset(pair.childEl, pair.baseEl, 2.5);
                        if (typeof window.ThreeDAlign.setSurfaceAngle === 'function') {
                            window.ThreeDAlign.setSurfaceAngle(pair.childEl, pair.baseEl, 0);
                        }
                    }
                    if (pair.childEl) {
                        pair.childEl.surfaceAngle = 0;
                        pair.childEl.surfaceOffset = 2.5;
                        updateContentTransform(pair.childEl);
                    }
                    requestRender();
                }
            });
        }

        updateElementSelectorUI();

        // Header Actions
        panel.querySelector('#threeDResetBtn').addEventListener('click', resetToDefaults);
        panel.querySelector('#threeDVisHeaderBtn').addEventListener('click', () => toggleVisibility());
        panel.querySelector('#threeDCloseBtn').addEventListener('click', closeStudio);
    }

    function updateElementSelectorUI() {
        const sel = document.getElementById('threeDElementSelector');
        if (sel) {
            sel.innerHTML = '';
            elements.forEach((el, idx) => {
                const opt = document.createElement('option');
                opt.value = el.id;
                opt.textContent = (idx + 1) + '. ' + (el.text || el.sourceItemName || el.name || '3D Öge') + (el.visible === false ? ' (Gizli)' : '');
                if (el.id === activeElementId) {
                    opt.selected = true;
                }
                sel.appendChild(opt);
            });
        }

        const headerTextInput = document.getElementById('threeDHeaderTextInput');
        if (headerTextInput && document.activeElement !== headerTextInput) {
            const el = getActiveElement();
            if (el) {
                const displayName = el.sourceItemName || el.name || '3D Öge';
                headerTextInput.placeholder = (el.elementType === 'element_3d' && !el.text) ? ('Metin Ekle: ' + displayName) : '3D Öge Metni Girin...';
                headerTextInput.value = el.text || (el.elementType === 'text' ? displayName : '');
            }
        }

        // 🌟 Grup & Yüzey Kontrolleri Paneli Güncelleme
        const groupSec = document.getElementById('threeDGroupControlsSection');
        if (groupSec) {
            const activeEl = getActiveElement();
            const hasGroupOrAttach = activeEl && (activeEl.groupId || activeEl.attachedTo || elements.some(e => e.attachedTo === activeEl.id));
            if (hasGroupOrAttach) {
                let groupMembers = [];
                if (activeEl.groupId) {
                    groupMembers = elements.filter(e => e.groupId === activeEl.groupId);
                }
                if (groupMembers.length <= 1) {
                    if (activeEl.attachedTo) {
                        const base = elements.find(e => e.id === activeEl.attachedTo);
                        groupMembers = base ? [base, activeEl] : [activeEl];
                    } else {
                        const children = elements.filter(e => e.attachedTo === activeEl.id);
                        groupMembers = [activeEl, ...children];
                    }
                }
                if (groupMembers.length > 1) {
                    groupSec.style.display = 'block';

                    // Zemin ve Ön Yüz alt butonları
                    const listEl = document.getElementById('threeDGroupMembersList');
                    const badgeEl = document.getElementById('threeDActiveMemberBadge');
                    const editAllBtn = document.getElementById('threeDGroupEditAllBtn');
                    const isAllMode = (state.groupEditMode === 'all');

                    if (editAllBtn) {
                        editAllBtn.classList.toggle('active', isAllMode);
                    }

                    if (listEl) {
                        listEl.innerHTML = '';
                        let baseEl = groupMembers.find(e => e.isSurfaceBase || e.elementType !== 'text');
                        if (!baseEl) baseEl = groupMembers[0];
                        let childEl = groupMembers.find(e => e !== baseEl) || groupMembers[1];

                        if (badgeEl) {
                            if (isAllMode) {
                                badgeEl.textContent = 'Tüm Grup Seçili';
                            } else {
                                const isActBase = (activeElementId === baseEl.id);
                                badgeEl.textContent = isActBase ? 'Zemin Seçili' : 'Ön Yüz Seçili';
                            }
                        }

                        groupMembers.forEach(mem => {
                            const isBase = (mem === baseEl);
                            const isActive = !isAllMode && (mem.id === activeElementId);
                            const btn = document.createElement('button');
                            btn.type = 'button';
                            btn.className = 'three-d-btn-group-action' + (isActive ? ' active' : '');
                            btn.style.flex = '1';
                            btn.style.fontSize = '10.5px';
                            btn.style.padding = '5px 6px';
                            btn.style.justifyContent = 'center';
                            btn.style.alignItems = 'center';
                            btn.style.gap = '5px';
                            btn.style.textOverflow = 'ellipsis';
                            btn.style.overflow = 'hidden';
                            btn.style.whiteSpace = 'nowrap';
                            const iconHtml = isBase 
                                ? '<i class="fa-solid fa-layer-group"></i> ' 
                                : ((mem.elementType === 'text') ? '<i class="fa-solid fa-font"></i> ' : '<i class="fa-solid fa-shapes"></i> ');
                            const roleTag = isBase ? 'Zemin: ' : 'Ön Yüz: ';
                            const nameText = mem.text || mem.sourceItemName || mem.name || (isBase ? 'Şekil' : 'Metin');
                            btn.innerHTML = iconHtml + roleTag + nameText;
                            btn.title = (isBase ? 'Zemin Ögesi' : 'Ön Yüz Ögesi') + ' - Sadece bu ögeyi düzenlemek için seçin';
                            btn.addEventListener('click', (e) => {
                                e.stopPropagation();
                                state.groupEditMode = isBase ? 'base' : 'child';
                                setActiveElement(mem.id);
                                syncControlsUI();
                                updateElementSelectorUI();
                                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                                    window.ThreeDGrouping.updateSelectionVisuals();
                                }
                                requestRender();
                            });
                            listEl.appendChild(btn);
                        });
                    }

                    // Yüzey mesafesi (derinlik) slider ve etiketi
                    let childEl = groupMembers.find(e => !e.isSurfaceBase) || groupMembers[1] || activeEl;
                    const offsetVal = (typeof childEl.surfaceOffset === 'number') ? childEl.surfaceOffset : 2.5;
                    const slider = document.getElementById('threeDSurfaceOffsetInput');
                    const valLbl = document.getElementById('threeDSurfaceOffsetVal');
                    if (slider && document.activeElement !== slider) {
                        slider.value = offsetVal;
                    }
                    if (valLbl) {
                        valLbl.textContent = (offsetVal > 0 ? '+' : '') + offsetVal + 'px';
                    }

                    // Yüzey dikey, yatay ve açı slider ve etiketleri
                    const vertInput = document.getElementById('threeDSurfaceVertOffsetInput');
                    const vertValLbl = document.getElementById('threeDSurfaceVertOffsetVal');
                    const horizInput = document.getElementById('threeDSurfaceHorizOffsetInput');
                    const horizValLbl = document.getElementById('threeDSurfaceHorizOffsetVal');
                    const angleInput = document.getElementById('threeDSurfaceAngleInput');
                    const angleValLbl = document.getElementById('threeDSurfaceAngleVal');
                    const curVert = (typeof childEl.surfaceLocalZ === 'number') ? childEl.surfaceLocalZ : 0;
                    const curHoriz = (typeof childEl.surfaceLocalX === 'number') ? childEl.surfaceLocalX : 0;
                    const curAngle = (typeof childEl.surfaceAngle === 'number') ? childEl.surfaceAngle : 0;
                    if (vertInput && document.activeElement !== vertInput) vertInput.value = curVert;
                    if (vertValLbl) vertValLbl.textContent = (curVert > 0 ? '+' : '') + curVert + 'px';
                    if (horizInput && document.activeElement !== horizInput) horizInput.value = curHoriz;
                    if (horizValLbl) horizValLbl.textContent = (curHoriz > 0 ? '+' : '') + curHoriz + 'px';
                    if (angleInput && document.activeElement !== angleInput) angleInput.value = curAngle;
                    if (angleValLbl) angleValLbl.textContent = (curAngle > 0 ? '+' : '') + curAngle + '°';
                } else {
                    groupSec.style.display = 'none';
                }
            } else {
                groupSec.style.display = 'none';
            }
        }
    }

    /**
     * 14. Masaüstü Taşıma (Draggable Header)
     */
    function makeDraggable(el, handle) {
        if (typeof window.makeFloatingPanelDraggable === 'function') {
            window.makeFloatingPanelDraggable(el, handle, {
                minVisibleX: 90,
                minTopMargin: 6,
                minBottomHeader: 48,
                onDragMove: (panelEl, dx, dy, didDrag) => {
                    if (didDrag) {
                        panelEl._hasBeenManuallyDragged = true;
                        document.body.classList.remove('three-d-panel-open');
                    }
                }
            });
            return;
        }
        let isDown = false;
        let startX, startY, initialLeft, initialTop;

        handle.addEventListener('pointerdown', (e) => {
            if (e.target.closest('button')) return;
            isDown = true;
            startX = e.clientX;
            startY = e.clientY;
            const rect = el.getBoundingClientRect();
            initialLeft = rect.left;
            initialTop = rect.top;
            handle.setPointerCapture(e.pointerId);
            e.preventDefault();
            e.stopPropagation();
        });

        handle.addEventListener('pointermove', (e) => {
            if (!isDown) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            if (Math.hypot(dx, dy) > 2) {
                el._hasBeenManuallyDragged = true;
                document.body.classList.remove('three-d-panel-open');
            }
            const currentTop = Math.max(6, Math.min(window.innerHeight - 48, initialTop + dy));
            el.style.left = Math.max(-(el.offsetWidth - 90), Math.min(window.innerWidth - 90, initialLeft + dx)) + 'px';
            el.style.top = currentTop + 'px';
            el.style.right = 'auto';
            el.style.bottom = 'auto';
            e.stopPropagation();
        });

        const onUp = (e) => {
            if (!isDown) return;
            isDown = false;
            try { handle.releasePointerCapture(e.pointerId); } catch(ex){}
            e.stopPropagation();
        };

        handle.addEventListener('pointerup', onUp);
        handle.addEventListener('pointercancel', onUp);
    }

    /**
     * 15. Modalı Aç / Kapat
     */
    async function openStudio(skipAutoConvert = false, createDefaultIfEmpty = true, showPanel = true) {
        if (window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
            window.CanvasEmptyState.dismiss();
        }
        const panel = ensureStudioPanel();
        if (showPanel) {
            panel.style.display = 'flex';
            positionStudioPanelOverLeftPanel(panel);
            document.body.classList.add('three-d-panel-open');
        } else {
            panel.style.display = 'none';
            document.body.classList.remove('three-d-panel-open');
        }
        const dockBtn = document.getElementById('dock3DPanelBtn');
        if (dockBtn) {
            dockBtn.classList.toggle('active', !!showPanel);
            dockBtn.classList.toggle('btn-accent', !!showPanel);
            dockBtn.title = showPanel ? '3D Düzenleme Panelini Kapat' : '3D Düzenleme Panelini Aç';
        }
        state.active = true;
        state.hasBaked = false;
        if (typeof window.selectedCalloutEl !== 'undefined') window.selectedCalloutEl = null;
        if (typeof window.selectedEl !== 'undefined') window.selectedEl = null;
        if (Array.isArray(window.selectedElements)) window.selectedElements = [];

        if (!state.loaded) {
            const statusEl = panel.querySelector('#threeDLoadingStatus');
            if (statusEl && showPanel) statusEl.style.display = 'block';

            try {
                await loadThreeLibraries((msg) => {
                    if (statusEl && showPanel) statusEl.textContent = msg;
                });
                if (statusEl) statusEl.style.display = 'none';
            } catch (err) {
                if (statusEl && showPanel) statusEl.textContent = 'Hata: ' + err.message;
                console.error(err);
                return;
            }
        }

        initScene({ createDefault: createDefaultIfEmpty });
        setSelected(true, { silent: true, autoLockPhoto: false, openPanel: showPanel });
        syncControlsUI();
        initCanvasBadge();
        initDock3DControls();
        updateDock3DControlsState();
        if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.autoAlignIfNeeded === 'function') {
            window.ThreeDSmartSun.autoAlignIfNeeded();
        }
        if (canvasEl) canvasEl.style.display = 'block';
        if (state.gizmoActive && !state.cornerPinActive) {
            initGizmoOverlay();
            if (gizmoOverlayEl) gizmoOverlayEl.style.display = 'block';
            updateGizmoPositions();
        }
        notifyExternalUpdates();
    }

    function showStudioPanel() {
        const panel = ensureStudioPanel();
        if (panel) {
            panel.style.display = 'flex';
            positionStudioPanelOverLeftPanel(panel);
            syncControlsUI();
            notifyExternalUpdates();
        }
    }

    function isStudioPanelOpen() {
        const panel = document.getElementById('threeDStudioPanel');
        return !!(panel && panel.style.display === 'flex');
    }

    function toggleStudioPanel() {
        const panel = document.getElementById('threeDStudioPanel');
        const isOpen = panel && panel.style.display === 'flex';

        if (isOpen) {
            panel.style.display = 'none';
            document.body.classList.remove('three-d-panel-open');
            const dockBtn = document.getElementById('dock3DPanelBtn');
            if (dockBtn) {
                dockBtn.classList.remove('active', 'btn-accent');
                dockBtn.title = '3D Düzenleme Panelini Aç';
            }
            notifyExternalUpdates();
        } else {
            if (!state.active) {
                openStudio(true, false, true);
            } else {
                const p = ensureStudioPanel();
                if (p) {
                    p.style.display = 'flex';
                    positionStudioPanelOverLeftPanel(p);
                    document.body.classList.add('three-d-panel-open');
                    syncControlsUI();
                    notifyExternalUpdates();
                }
            }
            const dockBtn = document.getElementById('dock3DPanelBtn');
            if (dockBtn) {
                dockBtn.classList.add('active', 'btn-accent');
                dockBtn.title = '3D Düzenleme Panelini Kapat';
            }
        }
    }

    function closeStudio() {
        const panel = document.getElementById('threeDStudioPanel');
        if (panel) panel.style.display = 'none';
        document.body.classList.remove('three-d-panel-open');

        const dockBtn = document.getElementById('dock3DPanelBtn');
        if (dockBtn) {
            dockBtn.classList.remove('active', 'btn-accent');
            dockBtn.title = '3D Düzenleme Panelini Aç';
        }

        // 🎯 Seçimi bırak (tutamaçlar ve eksenler gizlenir), 3D öge tuvalde aktif ve görünür kalmaya devam eder!
        setSelected(false, { silent: true });
        updateDock3DControlsState();
        notifyExternalUpdates();
        requestRender();
    }

    function toggleElementVisibility(elementId, forceVisible) {
        const targetId = elementId || activeElementId;
        const target = elements.find(e => e.id === targetId) || getActiveElement();
        if (!target) return;
        const newVisible = (forceVisible !== undefined) ? !!forceVisible : (target.visible === false);
        target.visible = newVisible;
        if (target.state) target.state.visible = newVisible;
        if (target.planeGroup) target.planeGroup.visible = newVisible;

        if (target.id === activeElementId) {
            state.visible = newVisible;
            if (cornerPinOverlayEl) cornerPinOverlayEl.style.display = (newVisible && state.cornerPinActive && state.selected) ? 'block' : 'none';
            if (gizmoOverlayEl) gizmoOverlayEl.style.display = (newVisible && state.gizmoActive && !state.cornerPinActive && state.selected) ? 'block' : 'none';
            if (canvasBadgeEl) canvasBadgeEl.style.display = (newVisible && state.active && state.selected) ? 'flex' : 'none';
            if (gridHelper) gridHelper.visible = newVisible && !!state.selected && state.showPlaneGrid;
            if (sunGroup) sunGroup.visible = newVisible && !!state.selected && !!state.sunGizmoVisible;
            if (sunRayLine) sunRayLine.visible = false;

            const btn = document.getElementById('threeDVisHeaderBtn');
            if (btn) {
                btn.innerHTML = newVisible ? '<i class="fas fa-eye"></i>' : '<i class="fas fa-eye-slash" style="color:#ef4444;"></i>';
                btn.title = newVisible ? '3D Ögeyi Gizle (Tuval ve Çıktıdan Gizlenir)' : '3D Ögeyi Göster (Tuval ve Çıktıya Dahil)';
            }
        }

        const anyVisible = elements.some(e => e.visible !== false);
        if (typeof window.syncDockHiddenElementsButton === 'function') {
            window.syncDockHiddenElementsButton();
        }
        if (canvasEl) {
            canvasEl.style.display = anyVisible ? 'block' : 'none';
        }

        if (window.showToast) {
            const name = target.sourceItemName || target.name || '3D Öge';
            window.showToast(newVisible ? `👁️ "${name}" Görünür (Tuval ve Çıktıya Dahil)` : `🚫 "${name}" Gizlendi (Tuval ve Çıktıda Görünmez)`, 'info');
        }

        if (typeof window.renderLayers === 'function') window.renderLayers();
        notifyExternalUpdates();
        requestRender();
    }

    function toggleVisibility(forceVisible) {
        toggleElementVisibility(activeElementId, forceVisible);
    }

    function setShadowSurfaceMode(mode, opts = {}) {
        const nextMode = (mode === 'floor' || mode === 'wall') ? mode : 'auto';
        state.shadowSurfaceMode = nextMode;
        if (!opts.skipSunRecalib && (parseFloat(state.shadowOpacity) || 0) <= 0.02) {
            state.shadowOpacity = 0.35;
            const act = getActiveElement();
            if (act) act.shadowOpacity = 0.35;
        }
        updatePlaneTransform();
        updateContentTransform();
        if (!opts.skipSunRecalib) {
            if (window.ThreeDSmartSun && typeof window.ThreeDSmartSun.isAutoActive === 'function' && window.ThreeDSmartSun.isAutoActive()) {
                window.ThreeDSmartSun.recalibrateDepthForPlane();
            } else if (nextMode === 'wall' && (parseFloat(state.sunPosZ) || 0) < 80) {
                state.sunPosZ = 280;
            }
        }
        updateLighting();
        updateGlobalShadowPlaneZ();
        if (!opts.silent) {
            syncControlsUI();
            updateGizmoPositions();
            notifyExternalUpdates();
        }
        requestRender();
        return nextMode;
    }

    function toggleSunGizmo(forceState) {
        const nextVis = (forceState !== undefined) ? !!forceState : !state.sunGizmoVisible;
        state.sunGizmoVisible = nextVis;
        state.dockTarget = nextVis ? 'sun' : 'item';
        if (nextVis && !state.selected && elements.length > 0) {
            setSelected(true, { silent: true, openPanel: false });
        }
        if (nextVis && !state.gizmoActive) {
            toggleGizmoMode(true);
        }
        if (sunGroup) sunGroup.visible = nextVis && !!state.selected && state.visible !== false;
        if (sunRayLine) sunRayLine.visible = false;
        updateGizmoPositions();
        updateDock3DControlsState();
        syncControlsUI();
        if (window.TextProTools && typeof window.TextProTools.syncFromElement === 'function') {
            window.TextProTools.syncFromElement(getActiveElement());
        }
        if (window.TextShapeWrap && typeof window.TextShapeWrap.syncUI === 'function') {
            window.TextShapeWrap.syncUI(getActiveElement());
        }
        requestRender();
        return nextVis;
    }

    function toggleGroundShadow(forceState) {
        const curOp = (state && state.shadowOpacity !== undefined) ? (parseFloat(state.shadowOpacity) || 0) : 0;
        const nextOn = (forceState !== undefined) ? !!forceState : (curOp <= 0.005);
        const nextVal = nextOn ? 0.22 : 0;
        state.shadowOpacity = nextVal;
        const act = getActiveElement();
        if (act) act.shadowOpacity = nextVal;
        updateLighting();
        updatePlaneTransform();
        syncControlsUI();
        if (window.TextProTools && typeof window.TextProTools.syncFromElement === 'function') {
            window.TextProTools.syncFromElement(act);
        }
        requestRender();
        return nextOn;
    }

    /**
     * 🎯 3D Ögelerin Görünür Tuval Alanı Dışına Kaçmasını Önle (Viewport Bounds Clamp)
     */
    function clampElementsToViewport(targetList, opts = {}) {
        const list = (Array.isArray(targetList) && targetList.length > 0)
            ? targetList
            : (elements || []);
        if (!list.length) return;
        const container = document.getElementById('canvas-container');
        const cRect = container ? container.getBoundingClientRect() : null;
        const fov = (camera && camera.fov) ? camera.fov : 45;
        const camZ = (camera && camera.position && typeof camera.position.z === 'number') ? camera.position.z : 850;
        const aspect = (cRect && cRect.width > 0 && cRect.height > 0)
            ? (cRect.width / cRect.height)
            : ((camera && camera.aspect) ? camera.aspect : 16 / 9);
        let changed = false;
        list.forEach(el => {
            if (!el) return;
            const dist = Math.max(300, camZ - (el.posZ || 0));
            const halfH = dist * Math.tan((fov * Math.PI / 180) / 2);
            const halfW = halfH * aspect;
            let halfElW = 45, halfElH = 25;
            try {
                const lBox = getElementLocalBoundingBox(el);
                if (lBox && !lBox.isEmpty()) {
                    const sc = el.planeScale || 1.0;
                    halfElW = Math.min(halfW * 0.85, ((lBox.max.x - lBox.min.x) * sc) / 2);
                    halfElH = Math.min(halfH * 0.85, ((lBox.max.y - lBox.min.y) * sc) / 2);
                }
            } catch (e) {}
            const maxSafeX = Math.max(0, halfW - halfElW - 12);
            const maxSafeY = Math.max(0, halfH - halfElH - 12);
            const clampedX = Math.round(Math.max(-maxSafeX, Math.min(maxSafeX, el.posX || 0)));
            const clampedY = Math.round(Math.max(-maxSafeY, Math.min(maxSafeY, el.posY || 0)));
            if (clampedX !== el.posX || clampedY !== el.posY) {
                el.posX = clampedX;
                el.posY = clampedY;
                if (el === getActiveElement()) {
                    state.posX = clampedX;
                    state.posY = clampedY;
                }
                updatePlaneTransform(el);
                updateContentTransform(el);
                changed = true;
            }
        });
        if (changed && !opts.silent) {
            if (gizmoOverlayEl) updateGizmoPositions();
            if (cornerPinOverlayEl && state.cornerPinActive) updateCornerPinOverlay();
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                window.ThreeDGrouping.updateSelectionVisuals();
            }
            syncControlsUI();
            requestRender();
        }
    }

    /**
     * 🎯 3D Ögeyi Tuvalin Tam Ortasına Hizala
     */
    function centerOnScreen() {
        const targets = getMultiSelected3DTargets();
        state.posX = 0;
        state.posY = 0;
        state.posZ = 0;
        state.planeElevation = 0;
        state.planeLocalRot = 0;

        targets.forEach(el => {
            el.posX = 0;
            el.posY = 0;
            el.posZ = 0;
            el.planeElevation = 0;
            el.planeLocalRot = 0;
            updatePlaneTransform(el);
            updateContentTransform(el);
        });
        if (!targets.length) {
            updatePlaneTransform();
            updateContentTransform();
        }
        if (cornerPinOverlayEl && state.cornerPinActive) updateCornerPinOverlay();
        if (gizmoOverlayEl) updateGizmoPositions();
        syncControlsUI();
        requestRender();
        notifyExternalUpdates();
    }

    /**
     * 🔄 Öge Üzerindeki Düzenlemeleri Sıfırlayıp Varsayılan Açı ve Konuma Döndür
     */
    function resetToDefaults() {
        // 1. Konum, derinlik ve dönüşleri sıfırla (Ekranın tam ortası)
        state.posX = 0;
        state.posY = 0;
        state.posZ = 0;
        state.planeElevation = 0;
        state.planeLocalRot = 0;
        state.itemPitch = 0;
        state.itemRoll = 0;
        state.planeScale = 1.0;

        // 2. Açıları varsayılan olarak kullanıcıya karşı tam düz getir
        state.orientation = 'flat';
        state.planePitch = 0;
        state.planeYaw = 0;
        state.planeRoll = 0;

        // 3. Geometri kalınlık ve pahı sıfırla
        state.depth = 16;
        state.bevelEnabled = true;
        state.bevelThickness = 2;
        state.bevelSize = 1.5;

        // 4. Işıklandırmayı varsayılana getir
        state.sunPosX = 280;
        state.sunPosY = 600;
        state.sunPosZ = 450;
        state.lightIntensity = 1.2;
        state.shadowOpacity = 0.20;
        state.shadowSoftness = 2.5;

        // 5. Tutamaçları ve modları güncelle (Varsayılan: Serbest Taşıma)
        state.cornerPinActive = false;
        state.gizmoActive = false;
        state.selected = true;

        cornerPins[0] = { x: 0, y: 0 };
        if (cornerPinOverlayEl) cornerPinOverlayEl.style.display = 'none';
        if (gizmoOverlayEl) {
            gizmoOverlayEl.style.display = 'none';
        }

        const p = document.getElementById('threeDStudioPanel');
        if (p) {
            p._hasBeenManuallyDragged = false;
            positionStudioPanelOverLeftPanel(p);
        }

        setSelected(true, { silent: true, autoLockPhoto: false });
        const targets = getMultiSelected3DTargets();
        if (targets.length > 1) {
            targets.forEach(el => {
                el.posX = 0; el.posY = 0; el.posZ = 0;
                el.planeElevation = 0; el.planeLocalRot = 0;
                el.itemPitch = 0; el.itemRoll = 0;
                el.contentQuat = null; el._gizmoAngles = null;
                el.planeScale = 1.0;
                el.orientation = 'flat';
                el.planePitch = 0; el.planeYaw = 0; el.planeRoll = 0;
                el.depth = 16;
                el.bevelEnabled = true;
                el.bevelThickness = 2;
                el.bevelSize = 1.5;
                updatePlaneTransform(el);
                updateContentTransform(el);
                recreateContentMeshes(el);
            });
            updateLighting();
        } else {
            updatePlaneTransform();
            updateContentTransform();
            updateLighting();
            recreateContentMeshes();
        }
        syncControlsUI();
        requestRender();
        notifyExternalUpdates();

        if (typeof window.showToast === 'function') {
            window.showToast('🔄 3D öge düzenlemeleri varsayılan ayarlara sıfırlandı.', 'info');
        }
    }

    /**
     * 16. Dış Sistemleri Tetikleme (Katmanlar Paneli & AutoSave)
     * Sürükleme ve akıcı hareket anında 300ms gecikmeli, bırakma (pointerup) veya doğrudan çağrılarda anında çalışır.
     */
    let notifyExternalDebounceTimer = null;
    function notifyExternalUpdates(immediate = false) {
        if (immediate) {
            if (notifyExternalDebounceTimer) {
                clearTimeout(notifyExternalDebounceTimer);
                notifyExternalDebounceTimer = null;
            }
            if (typeof window.renderLayers === 'function') {
                window.renderLayers();
            }
            if (typeof window.triggerAutoSave === 'function') {
                window.triggerAutoSave();
            }
            return;
        }
        if (notifyExternalDebounceTimer) return;
        notifyExternalDebounceTimer = setTimeout(() => {
            notifyExternalDebounceTimer = null;
            if (typeof window.renderLayers === 'function') {
                window.renderLayers();
            }
            if (typeof window.triggerAutoSave === 'function') {
                window.triggerAutoSave();
            }
        }, 300);
    }

    /**
     * 17. 💾 Proje Kaydetme & Geri Yükleme API'si (Faz 3)
     */
    function getDataToSave() {
        if (elements.length === 0) {
            return {
                active: false,
                studioOpen: false,
                elementsData: []
            };
        }
        if (activeElementId) {
            syncActiveElementFromState();
        }
        const studioPanel = document.getElementById('threeDStudioPanel');
        const studioOpen = !!(studioPanel && studioPanel.style.display !== 'none');

        const serializeElement = (el) => ({
            id: el.id,
            name: el.name,
            locked: !!el.locked,
            visible: el.visible !== false,
            behindMask: !!el.behindMask,
            elementType: el.elementType,
            isMultiColorSvg: !!el.isMultiColorSvg,
            useGradient: !!el.useGradient,
            shapeType: el.shapeType || '',
            text: el.text,
            textSize: el.textSize,
            depth: el.depth,
            bevelEnabled: el.bevelEnabled,
            bevelThickness: el.bevelThickness,
            bevelSize: el.bevelSize,
            frontColor: el.frontColor,
            sideColor: el.sideColor,
            neonFrontIntensity: el.neonFrontIntensity,
            neonEdgeGlow: el.neonEdgeGlow,
            neonEdgeIntensity: el.neonEdgeIntensity,
            neonColor: el.neonColor,
            neonPreset: el.neonPreset || 'fully-lit',
            roughness: el.roughness,
            metalness: el.metalness,
            orientation: el.orientation,
            planePitch: el.planePitch,
            planeYaw: el.planeYaw,
            planeRoll: el.planeRoll,
            planeElevation: el.planeElevation,
            planeLocalRot: el.planeLocalRot || 0,
            itemPitch: el.itemPitch || 0,
            itemRoll: el.itemRoll || 0,
            warpCurve: el.warpCurve || 0,
            warpTaper: el.warpTaper || 0,
            warpSkew: el.warpSkew || 0,
            warpShape: el.warpShape || 'arch',
            freeMeshWarp: el.freeMeshWarp || null,
            wrap3DShape: el.wrap3DShape || 'none',
            wrap3DDepthSplit: !!el.wrap3DDepthSplit,
            wrap3DShowCarrier: el.wrap3DShowCarrier !== undefined ? !!el.wrap3DShowCarrier : true,
            wrap3DRadius: el.wrap3DRadius !== undefined ? el.wrap3DRadius : 95,
            wrap3DEllipseZ: el.wrap3DEllipseZ !== undefined ? el.wrap3DEllipseZ : (el.wrap3DShape === 'mask' ? 0.72 : 1.0),
            wrap3DOffset: el.wrap3DOffset !== undefined ? el.wrap3DOffset : 4,
            wrap3DRepeat: el.wrap3DRepeat !== undefined ? el.wrap3DRepeat : 2,
            wrap3DRingY: el.wrap3DRingY !== undefined ? el.wrap3DRingY : 0,
            wrap3DDepthShade: el.wrap3DDepthShade !== undefined ? el.wrap3DDepthShade : 75,
            wrap3DCarrierColor: el.wrap3DCarrierColor || '#1e293b',
            customFill: el.customFill || null,
            contentQuat: Array.isArray(el.contentQuat) ? el.contentQuat.slice(0, 4) : null,
            planeScale: el.planeScale,
            scaleX: el.scaleX !== undefined ? el.scaleX : 1.0,
            scaleY: el.scaleY !== undefined ? el.scaleY : 1.0,
            scaleZ: el.scaleZ !== undefined ? el.scaleZ : 1.0,
            shadowOpacity: el.shadowOpacity,
            shadowSoftness: el.shadowSoftness,
            posX: el.posX,
            posY: el.posY,
            posZ: el.posZ,
            badgeBgColor: el.badgeBgColor,
            badgeSubtext: el.badgeSubtext,
            selectedIconId: el.selectedIconId,
            customIconSvg: el.customIconSvg,
            sourceSvg: el.sourceSvg,
            sourceSvgOriginal: el.sourceSvgOriginal || el.sourceSvg || null,
            sourceItemName: el.sourceItemName,
            source2DSnapshot: el.source2DSnapshot || null,
            shapeMode: el.shapeMode,
            cachedSilhouette: null, // THREE.Shape metotları JSON'da kaybolur; geri yüklemede taze çıkarılır
            isExactSilhouette: el.isExactSilhouette,
            isRound: !!el.isRound,
            isFence: !!el.isFence,
            isBaseAligned: !!el.isBaseAligned,
            estateItemId: el.estateItemId || null,
            tags: Array.isArray(el.tags) ? el.tags.slice() : null,
            isAutoDefault: !!el.isAutoDefault,
            layerIndex: (typeof el.layerIndex === 'number') ? el.layerIndex : elements.indexOf(el),
            show3DText: el.show3DText,
            text3DOffset: el.text3DOffset,
            text3DXOffset: el.text3DXOffset,
            text3DSize: el.text3DSize,
            text3DDepth: el.text3DDepth,
            text3DColor: el.text3DColor,
            text3DMode: el.text3DMode,
            text3DPitch: el.text3DPitch,
            text3DYaw: el.text3DYaw,
            text3DRoll: el.text3DRoll,
            groupId: el.groupId || null,
            surfaceOffset: (typeof el.surfaceOffset === 'number') ? el.surfaceOffset : 2.5,
            attachedTo: el.attachedTo || null,
            isSurfaceBase: !!el.isSurfaceBase,
            badgeElementMode: el.badgeElementMode,
            embossDepth: el.embossDepth,
            embossScale: el.embossScale,
            embossOffsetY: el.embossOffsetY,
            embossOffsetX: el.embossOffsetX,
            badgeSideColor: el.badgeSideColor
        });

        return {
            active: !!state.active,
            studioOpen: studioOpen,
            elementType: state.elementType,
            text: state.text,
            textSize: state.textSize,
            depth: state.depth,
            bevelEnabled: state.bevelEnabled,
            bevelThickness: state.bevelThickness,
            bevelSize: state.bevelSize,
            frontColor: state.frontColor,
            sideColor: state.sideColor,
            roughness: state.roughness,
            metalness: state.metalness,
            orientation: state.orientation,
            planePitch: state.planePitch,
            planeYaw: state.planeYaw,
            planeRoll: state.planeRoll,
            planeElevation: state.planeElevation,
            planeLocalRot: state.planeLocalRot || 0,
            itemPitch: state.itemPitch || 0,
            itemRoll: state.itemRoll || 0,
            planeScale: state.planeScale,
            showPlaneGrid: state.showPlaneGrid,
            lightAngle: state.lightAngle,
            lightIntensity: state.lightIntensity,
            shadowOpacity: state.shadowOpacity,
            shadowSoftness: state.shadowSoftness,
            sunPosX: state.sunPosX !== undefined ? state.sunPosX : 280,
            sunPosY: state.sunPosY !== undefined ? state.sunPosY : 600,
            sunPosZ: state.sunPosZ !== undefined ? state.sunPosZ : 450,
            posX: state.posX,
            posY: state.posY,
            posZ: state.posZ || 0,
            cornerPinActive: state.cornerPinActive,
            gizmoActive: state.gizmoActive,
            gizmoScale: state.gizmoScale,
            gizmoAutoFit: !!state.gizmoAutoFit,
            gizmoDistance: state.gizmoDistance,
            gizmoShowLabels: state.gizmoShowLabels !== false,
            gizmoShowHud: state.gizmoShowHud !== false,
            gizmoOpacity: state.gizmoOpacity,
            gizmoSettingsOpen: !!state.gizmoSettingsOpen,
            selected: state.selected !== false,
            cornerPins: cornerPins.map(p => ({ x: p.x, y: p.y })),
            visible: canvasEl ? (canvasEl.style.display !== 'none') : true,
            hasBaked: !!state.hasBaked,
            badgeBgColor: state.badgeBgColor,
            badgeSideColor: state.badgeSideColor,
            badgeElementMode: state.badgeElementMode,
            embossDepth: state.embossDepth,
            embossScale: state.embossScale,
            embossOffsetY: state.embossOffsetY,
            embossOffsetX: state.embossOffsetX,
            badgeSubtext: state.badgeSubtext,
            selectedIconId: state.selectedIconId,
            customIconSvg: state.customIconSvg,
            sourceSvg: state.sourceSvg,
            sourceItemName: state.sourceItemName,
            shapeMode: state.shapeMode,
            cachedSilhouette: state.cachedSilhouette,
            isExactSilhouette: state.isExactSilhouette,
            show3DText: state.show3DText,
            text3DOffset: state.text3DOffset,
            text3DXOffset: state.text3DXOffset,
            text3DSize: state.text3DSize,
            text3DDepth: state.text3DDepth,
            text3DColor: state.text3DColor,
            text3DMode: state.text3DMode,
            text3DPitch: state.text3DPitch,
            text3DYaw: state.text3DYaw,
            text3DRoll: state.text3DRoll,
            activeElementId: activeElementId,
            elementsData: elements.map(el => serializeElement(el))
        };
    }

    async function restoreData(data) {
        if (!data || !data.elementsData || !Array.isArray(data.elementsData) || data.elementsData.length === 0) {
            // Sahnede 3D öge bulunmamalı (Geri alındığında tüm 3D ögeler temizlenmeli)
            if (elements && elements.length > 0) {
                elements.forEach(el => {
                    if (el.planeGroup && scene) scene.remove(el.planeGroup);
                });
                elements.length = 0;
            }
            activeElementId = null;
            state.active = false;
            state.selected = false;
            setSelected(false, { silent: true });
            if (canvasEl) {
                canvasEl.style.display = 'none';
                canvasEl.style.pointerEvents = 'none';
            }
            const back3DEmptyCvs = document.getElementById('three-d-layer-back');
            if (back3DEmptyCvs) back3DEmptyCvs.style.display = 'none';
            if (canvasBadgeEl) canvasBadgeEl.style.display = 'none';
            if (gizmoOverlayEl) gizmoOverlayEl.style.display = 'none';
            if (cornerPinOverlayEl) cornerPinOverlayEl.style.display = 'none';
            const sideBtn = document.getElementById('btnTextFreeCorner');
            if (sideBtn) sideBtn.classList.remove('active');
            if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.hide === 'function') {
                window.ThreeDBoxHandles.hide();
            }
            if (gridHelper) gridHelper.visible = false;
            if (sunGroup) sunGroup.visible = false;
            if (sunRayLine) sunRayLine.visible = false;
            const panel = document.getElementById('threeDStudioPanel');
            if (panel) panel.style.display = 'none';
            document.body.classList.remove('three-d-panel-open');
            const dockBtn = document.getElementById('dock3DPanelBtn');
            if (dockBtn) {
                dockBtn.classList.remove('active', 'btn-accent');
                dockBtn.title = '3D Düzenleme Panelini Aç';
            }
            if (typeof updateDock3DControlsState === 'function') updateDock3DControlsState();
            requestRender();
            return;
        }

        Object.assign(state, data);
        if (data.itemPitch !== undefined) state.itemPitch = data.itemPitch;
        if (data.itemRoll !== undefined) state.itemRoll = data.itemRoll;
        if (data.planeLocalRot !== undefined) state.planeLocalRot = data.planeLocalRot;
        if (data.badgeBgColor) state.badgeBgColor = data.badgeBgColor;
        if (data.badgeSideColor !== undefined) state.badgeSideColor = data.badgeSideColor;
        if (data.badgeElementMode !== undefined) state.badgeElementMode = data.badgeElementMode;
        if (data.embossDepth !== undefined) state.embossDepth = data.embossDepth;
        if (data.embossScale !== undefined) state.embossScale = data.embossScale;
        if (data.embossOffsetY !== undefined) state.embossOffsetY = data.embossOffsetY;
        if (data.embossOffsetX !== undefined) state.embossOffsetX = data.embossOffsetX;
        if (data.badgeSubtext !== undefined) state.badgeSubtext = data.badgeSubtext;
        if (data.selectedIconId) state.selectedIconId = data.selectedIconId;

        if (data.selected !== undefined) {
            state.selected = !!data.selected;
        }
        if (data.gizmoActive !== undefined) {
            state.gizmoActive = !!data.gizmoActive;
        }
        if (data.gizmoScale !== undefined) state.gizmoScale = data.gizmoScale;
        if (data.gizmoAutoFit !== undefined) state.gizmoAutoFit = !!data.gizmoAutoFit;
        if (data.gizmoDistance !== undefined) state.gizmoDistance = data.gizmoDistance;
        if (data.gizmoShowLabels !== undefined) state.gizmoShowLabels = data.gizmoShowLabels !== false;
        if (data.gizmoShowHud !== undefined) state.gizmoShowHud = data.gizmoShowHud !== false;
        if (data.gizmoOpacity !== undefined) state.gizmoOpacity = data.gizmoOpacity;
        if (data.gizmoSettingsOpen !== undefined) state.gizmoSettingsOpen = !!data.gizmoSettingsOpen;

        if (data.cornerPins && Array.isArray(data.cornerPins)) {
            data.cornerPins.forEach((p, i) => {
                if (cornerPins[i]) {
                    cornerPins[i].x = p.x;
                    cornerPins[i].y = p.y;
                }
            });
        }

        await openStudio(true, false, false);

        isBatchRestoring = true;
        // Sahnedeki eski ögeleri GPU belleğiyle birlikte temizle
        const disposeRestoredMesh = (m) => {
            if (!m) return;
            if (m.geometry) m.geometry.dispose();
            if (m.material) {
                const mats = Array.isArray(m.material) ? m.material : [m.material];
                mats.forEach(mat => {
                    if (mat && mat.map) mat.map.dispose();
                    if (mat) mat.dispose();
                });
            }
        };
        elements.forEach(el => {
            if (el.planeGroup) {
                el.planeGroup.traverse(ch => { if (ch && ch.isMesh) disposeRestoredMesh(ch); });
                if (scene) scene.remove(el.planeGroup);
            }
        });
        elements.length = 0;
        activeElementId = null;

        // Tüm kayıtlı 3D ögeleri sırayla oluştur ve dönüştür (bozuk kayıt tüm geri yüklemeyi çökertmesin)
        data.elementsData.forEach(elData => {
            try {
                const safeData = Object.assign({}, elData);
                if (safeData.cachedSilhouette) {
                    const sh = safeData.cachedSilhouette.shape;
                    const validSh = !!(sh && (typeof sh.extractPoints === 'function' || (Array.isArray(sh) && sh.length > 0 && typeof sh[0].extractPoints === 'function')));
                    if (!validSh) safeData.cachedSilhouette = null;
                }
                const restoredEl = createDefaultElement(safeData);
                Object.assign(restoredEl, safeData);
                initElementThreeObjects(restoredEl);
                elements.push(restoredEl);
                recreateContentMeshes(restoredEl);
                updatePlaneTransform(restoredEl);
                updateContentTransform(restoredEl);
            } catch (elRestoreErr) {
                console.warn('[3D] Tekil öge geri yükleme atlandı:', elRestoreErr);
            }
        });

        isBatchRestoring = false;

        const actId = data.activeElementId || (elements[elements.length - 1] && elements[elements.length - 1].id);
        if (actId) {
            setActiveElement(actId);
        }

        state.active = true;
        if (canvasEl) {
            canvasEl.style.display = 'block';
            canvasEl.style.pointerEvents = 'auto';
        }

        updateLighting();
        updatePlaneTransform();
        update3DLayersOrder();
        updateElementSelectorUI();
        syncControlsUI();

        if (camera) camera.updateMatrixWorld(true);
        if (scene) scene.updateMatrixWorld(true);

        requestRender();

        if (data.visible === false) {
            toggleVisibility(false);
        }

        // Panel ve Seçim durumunu doğru yönet:
        const panel = document.getElementById('threeDStudioPanel');
        const dockBtn = document.getElementById('dock3DPanelBtn');
        if (data.studioOpen) {
            if (panel) {
                panel.style.display = 'flex';
                positionStudioPanelOverLeftPanel(panel);
                document.body.classList.add('three-d-panel-open');
            }
            if (dockBtn) {
                dockBtn.classList.add('active', 'btn-accent');
                dockBtn.title = '3D Düzenleme Panelini Kapat';
            }
        } else {
            if (panel) panel.style.display = 'none';
            document.body.classList.remove('three-d-panel-open');
            if (dockBtn) {
                dockBtn.classList.remove('active', 'btn-accent');
                dockBtn.title = '3D Düzenleme Panelini Aç';
            }
        }

        if (data.selected !== false) {
            setSelected(true, { silent: true, autoLockPhoto: false, openPanel: !!data.studioOpen });
            if (state.gizmoActive && !state.cornerPinActive) {
                if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.hide === 'function') {
                    window.ThreeDBoxHandles.hide();
                }
                initGizmoOverlay();
                if (gizmoOverlayEl) {
                    gizmoOverlayEl.style.display = 'block';
                    updateGizmoPositions();
                }
            } else {
                if (gizmoOverlayEl) gizmoOverlayEl.style.display = 'none';
                if (!state.cornerPinActive && window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.sync === 'function') {
                    window.ThreeDBoxHandles.sync();
                } else if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.hide === 'function') {
                    window.ThreeDBoxHandles.hide();
                }
            }
        } else {
            setSelected(false, { silent: true });
        }
        updateDock3DControlsState();
        requestRender();
    }

    /**
     * 14. 3D İkon Seçici Modal & Popover Motoru
     */
    let iconPickerModalEl = null;
    let activeIconCategory = 'all';

    function ensureIconPickerModal() {
        if (iconPickerModalEl && document.body.contains(iconPickerModalEl)) return iconPickerModalEl;

        iconPickerModalEl = document.createElement('div');
        iconPickerModalEl.id = 'threeDIconPickerModal';
        iconPickerModalEl.className = 'three-d-modal-backdrop';
        iconPickerModalEl.style.display = 'none';

        iconPickerModalEl.innerHTML = `
            <div class="three-d-modal-content">
                <div class="three-d-modal-header">
                    <div class="three-d-modal-title">
                        <i class="fas fa-icons" style="color:#38bdf8;"></i> 3D İkon Kütüphanesi
                        <span class="three-d-modal-badge">200+ İkon</span>
                    </div>
                    <button type="button" class="three-d-modal-close" id="threeDIconPickerCloseBtn">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                
                <div class="three-d-icon-search-wrap">
                    <i class="fas fa-search three-d-icon-search-icon"></i>
                    <input type="text" id="threeDIconSearchInput" class="three-d-icon-search-input" placeholder="🔍 İkon ara... (örn: villa, havuz, araba, tapu, bahçe, anahtar)" autocomplete="off">
                </div>

                <div class="three-d-category-chips-scroll custom-scrollbar" id="threeDIconCategoryChips"></div>

                <div class="three-d-icon-cards-grid custom-scrollbar" id="threeDIconCardsGrid"></div>
            </div>
        `;

        document.body.appendChild(iconPickerModalEl);

        // Kapatma butonu & Arka plan tıklaması
        const closeBtn = iconPickerModalEl.querySelector('#threeDIconPickerCloseBtn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => closeIconPicker());
        }
        iconPickerModalEl.addEventListener('click', (e) => {
            if (e.target === iconPickerModalEl) closeIconPicker();
        });

        // Arama kutusu dinleyicisi
        const searchInput = iconPickerModalEl.querySelector('#threeDIconSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                filterIconGrid(e.target.value);
            });
        }

        renderIconCategories();
        renderIconGrid();
        return iconPickerModalEl;
    }

    function renderIconCategories() {
        if (!iconPickerModalEl) return;
        const container = iconPickerModalEl.querySelector('#threeDIconCategoryChips');
        if (!container || !window.ICON_LIBRARY) return;

        let html = `<button type="button" class="three-d-cat-chip ${activeIconCategory === 'all' ? 'active' : ''}" data-cat="all" title="Tüm İkonlar">Tümü</button>`;

        Object.keys(window.ICON_LIBRARY).forEach(key => {
            const cat = window.ICON_LIBRARY[key];
            const title = cat.title || key;
            const count = (cat.items && cat.items.length) || 0;
            html += `<button type="button" class="three-d-cat-chip ${activeIconCategory === key ? 'active' : ''}" data-cat="${key}" title="${count} İkon">${title}</button>`;
        });

        container.innerHTML = html;

        container.querySelectorAll('.three-d-cat-chip').forEach(btn => {
            btn.addEventListener('click', () => {
                container.querySelectorAll('.three-d-cat-chip').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                activeIconCategory = btn.getAttribute('data-cat') || 'all';
                renderIconGrid();
            });
        });
    }

    function renderIconGrid() {
        if (!iconPickerModalEl) return;
        const grid = iconPickerModalEl.querySelector('#threeDIconCardsGrid');
        if (!grid || !window.ICON_LIBRARY) return;

        grid.innerHTML = '';
        const searchInput = iconPickerModalEl.querySelector('#threeDIconSearchInput');
        const query = (searchInput ? searchInput.value : '').toLowerCase().trim();

        Object.keys(window.ICON_LIBRARY).forEach(key => {
            if (activeIconCategory !== 'all' && activeIconCategory !== key) return;

            const cat = window.ICON_LIBRARY[key];
            if (!cat || !Array.isArray(cat.items)) return;

            cat.items.forEach(item => {
                const name = (item.name || '').toLowerCase();
                const id = (item.id || '').toLowerCase();
                if (query && !name.includes(query) && !id.includes(query)) return;

                const card = document.createElement('div');
                card.className = 'three-d-icon-card' + (state.selectedIconId === item.id ? ' selected' : '');
                card.setAttribute('data-id', item.id);
                card.title = item.name;

                card.innerHTML = `
                    <div class="three-d-icon-card-svg">${item.svg}</div>
                    <div class="three-d-icon-card-title">${item.name}</div>
                `;

                card.addEventListener('click', () => {
                    state.selectedIconId = item.id;
                    state.sourceSvg = item.svg || null;
                    const el = getActiveElement();
                    if (el) {
                        el.selectedIconId = item.id;
                        el.sourceSvg = item.svg || null;
                        el.cachedSilhouette = null;
                    }
                    recreateContentMeshes();
                    syncControlsUI();
                    closeIconPicker();
                    requestRender();
                });

                grid.appendChild(card);
            });
        });
    }

    function filterIconGrid(query) {
        if (!iconPickerModalEl) return;
        const grid = iconPickerModalEl.querySelector('#threeDIconCardsGrid');
        if (!grid) return;
        const q = (query || '').toLowerCase().trim();
        const cards = grid.querySelectorAll('.three-d-icon-card');
        cards.forEach(card => {
            const title = (card.querySelector('.three-d-icon-card-title')?.textContent || '').toLowerCase();
            const id = (card.getAttribute('data-id') || '').toLowerCase();
            const matches = !q || title.includes(q) || id.includes(q);
            card.style.display = matches ? 'flex' : 'none';
        });
    }

    function openIconPicker() {
        ensureIconPickerModal();
        if (!iconPickerModalEl) return;
        renderIconGrid();
        iconPickerModalEl.style.display = 'flex';
        const searchInput = iconPickerModalEl.querySelector('#threeDIconSearchInput');
        if (searchInput) {
            searchInput.value = '';
            setTimeout(() => searchInput.focus(), 100);
        }
    }

    function closeIconPicker() {
        if (iconPickerModalEl) {
            iconPickerModalEl.style.display = 'none';
        }
    }

    /**
     * Güvenli Hex Renk Çözücü (#rrggbb)
     */
    function safeHexColor(colorStr, fallback = '#ffffff') {
        if (!colorStr || colorStr === 'none' || colorStr === 'currentColor' || colorStr === 'inherit' || colorStr === 'transparent') return fallback;
        try {
            if (typeof THREE !== 'undefined' && THREE.Color) {
                const c = new THREE.Color(colorStr);
                return '#' + c.getHexString();
            }
        } catch(e) {}
        if (typeof colorStr === 'string' && colorStr.startsWith('#')) return colorStr;
        return fallback;
    }

    /**
     * Otomatik 3D Yan Kalınlık / Gölge Rengi Oluşturucu
     */
    function autoGenerateSideColor(colorStr) {
        if (!colorStr || colorStr === 'none' || colorStr === 'currentColor' || colorStr === 'transparent') return '#1e293b';
        try {
            if (typeof THREE !== 'undefined' && THREE.Color) {
                const c = new THREE.Color(colorStr);
                const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
                if (lum < 0.14) {
                    return '#334155'; // Slate Steel - çok koyu tonlarda zifiri karanlık yerine net 3D hacim
                }
                c.multiplyScalar(0.62); // %38 daha koyu zengin 3D yan kalınlık gölgesi
                return '#' + c.getHexString();
            }
        } catch(e){}

        if (typeof colorStr === 'string' && colorStr.startsWith('#')) {
            let hex = colorStr.replace('#', '');
            if (hex.length === 3) hex = hex.split('').map(x => x + x).join('');
            if (hex.length === 6) {
                const r0 = parseInt(hex.substr(0, 2), 16);
                const g0 = parseInt(hex.substr(2, 2), 16);
                const b0 = parseInt(hex.substr(4, 2), 16);
                const lum = (0.2126 * r0 + 0.7152 * g0 + 0.0722 * b0) / 255;
                if (lum < 0.14) {
                    return '#334155';
                }
                const r = Math.max(0, Math.floor(r0 * 0.62));
                const g = Math.max(0, Math.floor(g0 * 0.62));
                const b = Math.max(0, Math.floor(b0 * 0.62));
                return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
            }
        }
        return '#0f172a';
    }

    /**
     * Seçilen Renk Tabanlı Uyumlu 3D Stüdyo Gradyan Dokusu Üretici
     */
    function createCustomFillTexture(cfg) {
        if (typeof document === 'undefined' || typeof THREE === 'undefined' || !cfg) return null;
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 256;
            const ctx = canvas.getContext('2d');
            const c1 = cfg.c1 || '#fde047';
            const c2 = cfg.c2 || '#d97706';
            const mode = cfg.mode || 'gradient';
            const ang = parseFloat(cfg.angle);
            const rad = ((isNaN(ang) ? 135 : ang) - 90) * Math.PI / 180;

            let isImageTexture = false;
            if (mode === 'texture' && window.TextFillTextures) {
                let threeTexRef = null;
                const drawTexCanvas = (srcCanvas) => {
                    if (!srcCanvas) return;
                    ctx.clearRect(0, 0, 256, 256);
                    if (cfg.imageDataUrl) {
                        const ir = (srcCanvas.width || 1) / (srcCanvas.height || 1);
                        let dw = 256, dh = 256, dx = 0, dy = 0;
                        if (ir > 1) { dw = 256 * ir; dx = (256 - dw) / 2; }
                        else { dh = 256 / ir; dy = (256 - dh) / 2; }
                        ctx.drawImage(srcCanvas, dx, dy, dw, dh);
                        isImageTexture = true;
                    } else {
                        ctx.drawImage(srcCanvas, 0, 0, 256, 256);
                    }
                };
                const resolvedTex = window.TextFillTextures.resolveFillSource({
                    textureKey: cfg.textureKey || 'marble',
                    customImageDataUrl: cfg.imageDataUrl || '',
                    c1,
                    c2
                }, (asyncEntry) => {
                    if (asyncEntry && asyncEntry.canvas && threeTexRef) {
                        drawTexCanvas(asyncEntry.canvas);
                        threeTexRef.needsUpdate = true;
                        requestRender();
                    }
                });
                if (resolvedTex && resolvedTex.canvas) {
                    drawTexCanvas(resolvedTex.canvas);
                }
                const tex = new THREE.CanvasTexture(canvas);
                threeTexRef = tex;
                tex.colorSpace = THREE.SRGBColorSpace;
                tex.wrapS = isImageTexture ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
                tex.wrapT = isImageTexture ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
                return tex;
            }
            if (mode === 'striped') {
                ctx.fillStyle = c2;
                ctx.fillRect(0, 0, 256, 256);
                ctx.strokeStyle = c1;
                ctx.lineWidth = 14;
                for (let d = -256; d < 512; d += 32) {
                    ctx.beginPath();
                    ctx.moveTo(d, 0);
                    ctx.lineTo(d + 256, 256);
                    ctx.stroke();
                }
            } else if (mode === 'halftone') {
                const g = ctx.createLinearGradient(0, 0, 0, 256);
                g.addColorStop(0, c1);
                g.addColorStop(1, c2);
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, 256, 256);
                ctx.fillStyle = 'rgba(255,255,255,0.75)';
                for (let y = 8; y < 256; y += 18) {
                    for (let x = 8; x < 256; x += 18) {
                        ctx.beginPath();
                        ctx.arc(x, y, 4, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            } else if (mode === 'blueprint') {
                const g = ctx.createLinearGradient(0, 0, 0, 256);
                g.addColorStop(0, c1);
                g.addColorStop(1, c2);
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, 256, 256);
                ctx.strokeStyle = 'rgba(255,255,255,0.45)';
                ctx.lineWidth = 2;
                for (let pos = 0; pos <= 256; pos += 24) {
                    ctx.beginPath();
                    ctx.moveTo(0, pos); ctx.lineTo(256, pos);
                    ctx.moveTo(pos, 0); ctx.lineTo(pos, 256);
                    ctx.stroke();
                }
            } else {
                const grad = ctx.createLinearGradient(
                    128 - Math.cos(rad) * 140, 128 - Math.sin(rad) * 140,
                    128 + Math.cos(rad) * 140, 128 + Math.sin(rad) * 140
                );
                grad.addColorStop(0, c1);
                grad.addColorStop(1, c2);
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, 256, 256);
            }

            const tex = new THREE.CanvasTexture(canvas);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            return tex;
        } catch (e) {
            return null;
        }
    }

    function createColorGradientTexture(colorStr) {
        if (typeof document === 'undefined' || typeof THREE === 'undefined') return null;
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 128;
            canvas.height = 256;
            const ctx = canvas.getContext('2d');
            const grad = ctx.createLinearGradient(0, 0, 0, 256);
            const c = new THREE.Color(colorStr || '#38bdf8');
            const hsl = {};
            c.getHSL(hsl);
            const topLight = (hsl.l > 0.55) ? Math.min(0.76, hsl.l + 0.08) : Math.min(0.84, hsl.l + 0.14);
            const botLight = Math.max(0.14, hsl.l - 0.18);
            const topCol = new THREE.Color().setHSL(hsl.h, Math.min(1.0, hsl.s * 1.05), topLight);
            const botCol = new THREE.Color().setHSL(hsl.h, Math.min(1.0, hsl.s * 1.05), botLight);
            grad.addColorStop(0, '#' + topCol.getHexString());
            grad.addColorStop(0.5, '#' + c.getHexString());
            grad.addColorStop(1, '#' + botCol.getHexString());

            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 128, 256);

            const tex = new THREE.CanvasTexture(canvas);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            return tex;
        } catch(e) {
            return null;
        }
    }

    function _applyFrame3DActivation(frames, meta = {}) {
        const list = (Array.isArray(frames) ? frames : [frames]).filter(Boolean);
        if (!list.length) return false;
        const primaryFrame = list[0];
        const isFlat = !!(meta && meta.flat3D);

        if (list.length === 1 && window.TemplateBuilder && typeof window.TemplateBuilder.selectFrame === 'function') {
            window.TemplateBuilder.selectFrame(primaryFrame, { skipGizmoAutoOpen: true, skipScroll: true });
        } else if (window.TemplateBuilder) {
            window.TemplateBuilder.selectedFrame = primaryFrame;
        }
        if (typeof switchTab === 'function') switchTab('create-template');

        if (!isFlat) {
            list.forEach(frameEl => {
                const curDepth = parseFloat(frameEl.dataset.depth) || 0;
                const curPitch = parseFloat(frameEl.dataset.pitch) || 0;
                const curYaw = parseFloat(frameEl.dataset.yaw) || 0;
                if (curDepth <= 0) {
                    frameEl.dataset.depth = 25;
                }
                if (curPitch === 0 && curYaw === 0) {
                    frameEl.dataset.pitch = -12;
                    frameEl.dataset.yaw = 20;
                    frameEl.dataset.perspective = 1200;
                }
                frameEl.dataset.has3D = 'true';
                if (window.Template3DFrame) {
                    window.Template3DFrame.applyTransform(frameEl);
                }
            });
        }

        if (window.Template3DFrame) {
            window.Template3DFrame.showGizmo(primaryFrame);
            window.Template3DFrame.syncPanel(primaryFrame);
        }
        const sec = document.getElementById('tbFrameSettingsSection');
        if (sec) {
            sec.style.display = 'block';
            const p3d = document.getElementById('tbFrameDepth');
            if (p3d && typeof p3d.scrollIntoView === 'function') {
                p3d.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else if (typeof sec.scrollIntoView === 'function') {
                sec.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }
        if (typeof window.recordHistory === 'function') {
            window.recordHistory(list.length > 1 ? `${list.length} Çerçeve 3D Düzleme Dönüştürüldü` : 'Çerçeve 3D Düzleme Dönüştürüldü');
        }
        return true;
    }

    /**
     * 15. 2D Rozet / İğne / İkonu 3D'ye Dönüştürme Köprüsü (2D-to-3D Bridge)
     */
    async function convert2DBadgeTo3D(badgeEl, meta = {}) {
        // Eğer doğrudan veri objesi verilmişse doğrudan add3DElementFromData'ya aktar
        if (badgeEl && typeof badgeEl === 'object' && !Array.isArray(badgeEl) && !badgeEl.nodeType && (badgeEl.svg || badgeEl.rawSvg || badgeEl.name || badgeEl.itemName)) {
            return add3DElementFromData(Object.assign({}, badgeEl, meta));
        }

        // Çoklu seçim tespiti (Dizi verilmişse veya window.selectedElements birden fazla öge içeriyorsa)
        if (!meta._singleBatchItem) {
            let batchTargets = null;
            if (Array.isArray(badgeEl)) {
                batchTargets = badgeEl.filter(t => t && t.nodeType && document.body.contains(t));
            } else if (Array.isArray(window.selectedElements) && window.selectedElements.length > 1) {
                const matchesSelection = !badgeEl || window.selectedElements.some(s =>
                    s === badgeEl ||
                    (s && s.contains && badgeEl.nodeType && s.contains(badgeEl)) ||
                    (badgeEl && badgeEl.contains && s.nodeType && badgeEl.contains(s))
                );
                if (matchesSelection) {
                    batchTargets = window.selectedElements.filter(t => t && t.nodeType && document.body.contains(t));
                }
            }

            if (batchTargets && batchTargets.length > 1) {
                const uniqueTargets = Array.from(new Set(batchTargets));
                const frameTargets = uniqueTargets.filter(t => (t.classList && t.classList.contains('tb-image-frame')) || (t.closest && t.closest('.tb-image-frame')));
                const otherTargets = uniqueTargets.filter(t => !frameTargets.includes(t));

                let resolvedFrames = [];
                if (frameTargets.length > 0) {
                    resolvedFrames = Array.from(new Set(frameTargets.map(t => (t.classList && t.classList.contains('tb-image-frame')) ? t : t.closest('.tb-image-frame')).filter(Boolean)));
                    _applyFrame3DActivation(resolvedFrames, meta);
                }

                if (otherTargets.length > 0) {
                    const created3DEls = [];
                    try {
                        if (!state.active || !state.loaded || !scene || !renderer) {
                            await openStudio(true, false, false);
                        }
                        for (const item of otherTargets) {
                            const itemMeta = Object.assign({}, meta, {
                                _singleBatchItem: true,
                                _batchMode: true,
                                _createdCollector: created3DEls
                            });
                            await convert2DBadgeTo3D(item, itemMeta);
                        }
                    } catch (batchErr) {
                        console.error('[ThreeDEngine] Toplu 3D dönüşüm hatası:', batchErr);
                    }

                    document.querySelectorAll('.el-selected, .multi-selected').forEach(n => n.classList.remove('el-selected', 'multi-selected', 'selected'));
                    if (Array.isArray(window.selectedElements)) {
                        window.selectedElements = resolvedFrames.length > 0 ? resolvedFrames.slice() : [];
                    }
                    if (resolvedFrames.length > 0) {
                        resolvedFrames.forEach(f => f.classList.add('selected', 'el-selected'));
                        if (window.TemplateBuilder) {
                            window.TemplateBuilder.selectedFrame = resolvedFrames[0];
                        }
                    } else {
                        if (typeof window.removeCalloutControls === 'function') window.removeCalloutControls();
                        document.querySelectorAll('.callout-select-border, .text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, .vertex-handle').forEach(h => h.remove());
                    }
                    if (created3DEls.length >= 1 && window.ThreeDGrouping && typeof window.ThreeDGrouping.setSelected3DElements === 'function') {
                        window.ThreeDGrouping.setSelected3DElements(created3DEls, { keep2DSelection: resolvedFrames.length > 0 });
                    }
                    if (created3DEls.length === 1) {
                        setActiveElement(created3DEls[0], { select: true });
                    }
                    if (meta && (meta.forceGizmo || meta.flat3D)) {
                        state.gizmoActive = true;
                    }
                    setSelected(true, { silent: true, openPanel: false, keep2DSelection: resolvedFrames.length > 0 });
                    if (meta && (meta.forceGizmo || meta.flat3D)) {
                        toggleGizmoMode(true);
                    }
                    const p2d = document.getElementById('threeDStudioPanel');
                    if (p2d) {
                        p2d.style.display = 'none';
                        document.body.classList.remove('three-d-panel-open');
                    }
                    syncControlsUI();
                    updateDock3DControlsState();
                    if (window.DockContextManager && typeof window.DockContextManager.on3DElementSelected === 'function') {
                        window.DockContextManager.on3DElementSelected(getActiveElement());
                    }
                    if (typeof window.updateMultiSelectUI === 'function') {
                        window.updateMultiSelectUI();
                    }

                    if (created3DEls.some(it => it && it._pendingTextureReady)) {
                        await Promise.race([
                            Promise.all(created3DEls.map(it => it && it._pendingTextureReady).filter(Boolean)),
                            new Promise(res => setTimeout(res, 400))
                        ]).catch(() => {});
                    }
                    update3DLayersOrder();
                    if (renderer && scene && camera) {
                        try { renderer.render(scene, camera); } catch (e) {}
                    }
                    if (state.gizmoActive) updateGizmoPositions();
                    else if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.sync === 'function') window.ThreeDBoxHandles.sync();
                    requestRender();
                    if (typeof window.renderLayers === 'function') window.renderLayers();
                    if (typeof window.recordHistory === 'function') window.recordHistory(`${created3DEls.length} Öge 3D Yapıldı`, true);
                    if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
                    if (typeof window.showToast === 'function' && created3DEls.length > 0) {
                        window.showToast(`✨ ${created3DEls.length} öge 3D olarak dönüştürüldü! (Tuvalde toplam ${elements.length} adet 3D öge)`, 'success');
                    }
                } else if (typeof window.updateMultiSelectUI === 'function') {
                    window.updateMultiSelectUI();
                }
                return true;
            }
            if (batchTargets && batchTargets.length === 1) {
                badgeEl = batchTargets[0];
            }
        }

        const el = badgeEl || (typeof window.selectedCalloutEl !== 'undefined' ? window.selectedCalloutEl : (typeof selectedCalloutEl !== 'undefined' ? selectedCalloutEl : (typeof window.selectedEl !== 'undefined' ? window.selectedEl : null)));
        if (!el || typeof el.closest !== 'function' || (el.style && (el.style.visibility === 'hidden' || el.style.display === 'none'))) {
            if (typeof window.showToast === 'function') {
                window.showToast('⚠️ Lütfen önce tuvalde dönüştürmek istediğiniz rozet veya ikonu seçin.', 'warning');
            }
            return false;
        }
        if (window.TextProTools && typeof window.TextProTools.resolve2DStyleMeta === 'function') {
            meta = window.TextProTools.resolve2DStyleMeta(el, meta);
        }

        const root = el.closest('.shape-el, .callout-wrap, .callout-wrapper, .draggable, .added-icon, .canvas-el, .tb-image-frame') || el;
        const frameEl = (el && el.closest && el.closest('.tb-image-frame')) || (root && root.closest && root.closest('.tb-image-frame')) || (el && el.classList && el.classList.contains('tb-image-frame') ? el : null);
        if (frameEl) {
            return _applyFrame3DActivation([frameEl], meta);
        }

        const classList = ((el.className || '') + ' ' + (root.className || '')).toLowerCase();
        const isFlatMode = !!(meta && (meta.flat3D || (meta.depth !== undefined && parseFloat(meta.depth) <= 0)));
        const badgeBridge = (typeof window !== 'undefined' && window.ThreeDBadgeBridge) ? window.ThreeDBadgeBridge : null;

        // 🌟 2D Şekil Tespiti (Ekstra Araçlar -> Şekiller: Dikdörtgen, Daire, Yıldız, Üçgen, Çizgi, Kalp, Ok vb.)
        const isShape = classList.includes('shape-el') || !!(el.dataset && el.dataset.shapeType) || !!(root.dataset && root.dataset.shapeType);
        let shapeType = '';
        let shapeGeneratedSvg = '';
        let shapeAspectScaleX = 1.0;
        let shapeAspectScaleY = 1.0;
        if (isShape) {
            shapeType = el.dataset?.shapeType || root.dataset?.shapeType || 'rectangle';
            const sBg = el.dataset?.bgColor || root.dataset?.bgColor || '#3b82f6';
            const sBorder = el.dataset?.borderColor || root.dataset?.borderColor || '#ffffff';
            const sBw = parseFloat(el.dataset?.borderWidth || root.dataset?.borderWidth || '0') || 0;
            const sRad = parseFloat(el.dataset?.radius || root.dataset?.radius || '0') || 0;
            const w = Math.max(30, (el || root).offsetWidth || 120);
            const h = Math.max(10, (el || root).offsetHeight || 80);

            if (shapeType === 'rectangle') {
                const rx = sRad > 0 ? sRad : 8;
                shapeGeneratedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect x="${sBw/2}" y="${sBw/2}" width="${w - sBw}" height="${h - sBw}" rx="${rx}" ry="${rx}" fill="${sBg}" stroke="${sBorder}" stroke-width="${sBw}"/></svg>`;
            } else if (shapeType === 'circle') {
                const r = Math.min(w, h) / 2;
                shapeGeneratedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><circle cx="${w/2}" cy="${h/2}" r="${r - sBw/2}" fill="${sBg}" stroke="${sBorder}" stroke-width="${sBw}"/></svg>`;
            } else if (shapeType.includes('line')) {
                const lineThick = Math.max(4, sBw || 4);
                shapeGeneratedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${lineThick}" width="${w}" height="${lineThick}"><rect x="0" y="0" width="${w}" height="${lineThick}" rx="${Math.min(lineThick/2, 4)}" ry="${Math.min(lineThick/2, 4)}" fill="${sBorder}"/></svg>`;
            } else {
                const innerSvg = (el || root).querySelector('svg');
                if (innerSvg) {
                    if (badgeBridge && typeof badgeBridge.sanitizeShapeSvg === 'function') {
                        shapeGeneratedSvg = badgeBridge.sanitizeShapeSvg(innerSvg, w, h, sBg, sBorder, sBw);
                    } else {
                        let sHtml = innerSvg.outerHTML;
                        sHtml = sHtml.replace(/var\(--shape-bg\)/g, sBg);
                        sHtml = sHtml.replace(/var\(--shape-border\)/g, sBorder);
                        sHtml = sHtml.replace(/var\(--shape-border-width\)/g, sBw + 'px');
                        sHtml = sHtml.replace(/style="[^"]*"/g, '');
                        if (!sHtml.includes('xmlns=')) {
                            sHtml = sHtml.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
                        }
                        sHtml = sHtml.replace(/<svg\b([^>]*)>/i, (m, attrs) => `<svg${attrs.replace(/\s+(fill|stroke|stroke-width)="[^"]*"/gi, '')} fill="${sBg}" stroke="${sBorder}" stroke-width="${sBw}">`);
                        sHtml = sHtml.replace(/<(polygon|path)\b([^>]*?)(\/?>)/gi, (m, tag, attrs, end) => {
                            let a = attrs;
                            if (!/\bfill=["']/.test(a)) a += ` fill="${sBg}"`;
                            if (sBw > 0 && !/\bstroke=["']/.test(a)) a += ` stroke="${sBorder}" stroke-width="${sBw}"`;
                            return `<${tag}${a}${end}`;
                        });
                        shapeGeneratedSvg = sHtml;
                    }
                    if (Math.abs(w - h) > 2) {
                        const gmS = Math.sqrt(w * h);
                        shapeAspectScaleX = Number(Math.max(0.25, Math.min(4.0, w / gmS)).toFixed(3));
                        shapeAspectScaleY = Number(Math.max(0.25, Math.min(4.0, h / gmS)).toFixed(3));
                    }
                }
            }
        }

        // SVG Node ve ham SVG metni (Tutamaç, ok ucu, sil/boyutlandır kontrol butonlarının SVG'lerini ASLA alma!)
        const allCandidateSvgs = Array.from((el || root).querySelectorAll('svg')).filter(s => {
            return !s.classList.contains('dco-leader-svg') &&
                   !s.classList.contains('dco-ornaments') &&
                   !s.closest('.callout-controls, .callout-resizer, .callout-rotator, .callout-lock-btn, .callout-select-border, .cbtn-del, .callout-handle-width, .callout-handle-length, .dco-tip-handle, .text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, .text-lock-handle, .tb-frame-placeholder, .tb-floating-tools, .tb-frame-actions');
        });
        const svgNode = allCandidateSvgs.length > 0 ? allCandidateSvgs[0] : null;
        let bridgeComposite = null;
        let bridgeImageBadge = null;
        if (!shapeGeneratedSvg && !(meta && (meta.rawSvg || meta.svg)) && badgeBridge) {
            if (root.classList.contains('dynamic-callout-wrap') && typeof badgeBridge.buildDynamicCalloutSvg === 'function') {
                bridgeComposite = badgeBridge.buildDynamicCalloutSvg(root);
            } else if (root.classList.contains('dco-upgraded-wrap') && svgNode && typeof badgeBridge.buildUpgradedCalloutSvg === 'function') {
                bridgeComposite = badgeBridge.buildUpgradedCalloutSvg(root, svgNode);
            } else if (!svgNode && (classList.includes('custom-graphic-badge') || (el || root).querySelector('img.custom-badge-img, img')) && typeof badgeBridge.buildImageBadgeSvg === 'function') {
                bridgeImageBadge = badgeBridge.buildImageBadgeSvg(el, root);
            }
        }
        let rawSvg = shapeGeneratedSvg ||
            (meta && (meta.rawSvg || meta.svg)) ||
            (bridgeComposite && bridgeComposite.svg) ||
            (bridgeImageBadge && bridgeImageBadge.svg) ||
            (svgNode ? svgNode.outerHTML : '');

        // 1. Pozisyon, Dönüş Açısı ve Orijinal Boyut Tespiti: 2D elemanın tuvaldeki merkez, açı ve oranını Three.js kamera düzlemine 1:1 aktar
        const extract2DRotationDeg = (node) => {
            if (!node) return 0;
            if (node.dataset && node.dataset.rotation !== undefined && node.dataset.rotation !== '') {
                const dr = parseFloat(node.dataset.rotation);
                if (isFinite(dr)) return dr;
            }
            const inlineT = (node.style && node.style.transform) ? node.style.transform : '';
            if (inlineT) {
                const rm = inlineT.match(/rotate\(\s*([+-]?\d*\.?\d+)\s*(deg|rad|turn)?\s*\)/i);
                if (rm) {
                    const v = parseFloat(rm[1]);
                    const u = (rm[2] || 'deg').toLowerCase();
                    if (isFinite(v)) return u === 'rad' ? (v * 180 / Math.PI) : (u === 'turn' ? v * 360 : v);
                }
            }
            if (typeof window.getComputedStyle === 'function') {
                try {
                    const ct = window.getComputedStyle(node).transform;
                    if (ct && ct !== 'none') {
                        const mm = ct.match(/^matrix\(([^)]+)\)/);
                        if (mm) {
                            const p = mm[1].split(',').map(v => parseFloat(v.trim()));
                            if (p.length >= 4 && p.every(isFinite)) return Math.atan2(p[1], p[0]) * 180 / Math.PI;
                        }
                    }
                } catch (ex) {}
            }
            return 0;
        };
        let cssRotDeg = extract2DRotationDeg(root);
        if (Math.abs(cssRotDeg) < 0.05 && el !== root) {
            cssRotDeg = extract2DRotationDeg(el);
        }
        let initPlaneRoll = (meta && meta.planeRoll !== undefined)
            ? (parseFloat(meta.planeRoll) || 0)
            : -Math.round(cssRotDeg);
        while (initPlaneRoll > 180) initPlaneRoll -= 360;
        while (initPlaneRoll < -180) initPlaneRoll += 360;

        const container = document.getElementById('canvas-container');
        let initX = 0, initY = 0;
        let sourceNormW = 0, sourceNormH = 0;
        let viewHalfW = 352, viewHalfH = 352;
        if (container) {
            const cRect = container.getBoundingClientRect();
            const fov = (camera && camera.fov) ? camera.fov : 45;
            const camZ = (camera && camera.position && typeof camera.position.z === 'number') ? camera.position.z : 850;
            viewHalfH = camZ * Math.tan((fov * Math.PI / 180) / 2);
            const aspect = (cRect.width > 0 && cRect.height > 0)
                ? (cRect.width / cRect.height)
                : ((camera && camera.aspect) ? camera.aspect : 16 / 9);
            viewHalfW = viewHalfH * aspect;

            if (root) {
                const rRect = root.getBoundingClientRect();
                if (rRect.width > 0 && rRect.height > 0 && cRect.width > 0 && cRect.height > 0) {
                    const rCenterX = rRect.left + rRect.width / 2;
                    const rCenterY = rRect.top + rRect.height / 2;
                    const cCenterX = cRect.left + cRect.width / 2;
                    const cCenterY = cRect.top + cRect.height / 2;
                    const normX = (rCenterX - cCenterX) / (cRect.width / 2);
                    const normY = -(rCenterY - cCenterY) / (cRect.height / 2);
                    const cwLogical = parseFloat(container.style.width) || container.offsetWidth || cRect.width;
                    const chLogical = parseFloat(container.style.height) || container.offsetHeight || cRect.height;
                    const rawCssSx = Math.abs(parseFloat(el.dataset?.scaleX || root.dataset?.scaleX || el.dataset?.scale || root.dataset?.scale || '1') || 1);
                    const rawCssSy = Math.abs(parseFloat(el.dataset?.scaleY || root.dataset?.scaleY || el.dataset?.scale || root.dataset?.scale || '1') || 1);
                    const unrotW = (root.offsetWidth || 0) * rawCssSx;
                    const unrotH = (root.offsetHeight || 0) * rawCssSy;
                    if (Math.abs(cssRotDeg) > 0.5 && unrotW > 0 && unrotH > 0 && cwLogical > 0 && chLogical > 0) {
                        sourceNormW = unrotW / cwLogical;
                        sourceNormH = unrotH / chLogical;
                    } else {
                        sourceNormW = rRect.width / cRect.width;
                        sourceNormH = rRect.height / cRect.height;
                    }
                    initX = Math.round(Math.max(-viewHalfW * 0.90, Math.min(viewHalfW * 0.90, normX * viewHalfW)));
                    initY = Math.round(Math.max(-viewHalfH * 0.90, Math.min(viewHalfH * 0.90, normY * viewHalfH)));
                }
            }
        }
        if (initX === 0 && initY === 0 && elements.length > 0) {
            initX = (elements.length % 5) * 35;
            initY = (elements.length % 5) * -35;
        }
        if (bridgeComposite && bridgeComposite.baseCardW > 0 && bridgeComposite.baseCardH > 0) {
            const baseWorldW = sourceNormW * (viewHalfW * 2);
            const baseWorldH = sourceNormH * (viewHalfH * 2);
            const sxRatio = bridgeComposite.boundsW / bridgeComposite.baseCardW;
            const syRatio = bridgeComposite.boundsH / bridgeComposite.baseCardH;
            if (baseWorldW > 0 && baseWorldH > 0) {
                initX = Math.round(initX + (bridgeComposite.centerShiftNormX / bridgeComposite.baseCardW) * baseWorldW);
                initY = Math.round(initY - (bridgeComposite.centerShiftNormY / bridgeComposite.baseCardH) * baseWorldH);
            }
            sourceNormW = sourceNormW * sxRatio;
            sourceNormH = sourceNormH * syRatio;
        }

        // 2. Renk Çıkarımı (Öğe DOM'dayken doğru computed değerleri oku)
        let primaryColor = el.dataset?.coIconColor || el.dataset?.coTextColor || root.dataset?.coIconColor || root.dataset?.coTextColor || '';
        let bgCol = '#ffffff';

        // Çok renkli zengin illüstrasyon / vektör tespiti
        let isMultiColorSvg = !!(bridgeComposite?.isMultiColor || bridgeImageBadge?.isMultiColor);
        if (svgNode) {
            const distinctFills = new Set();
            svgNode.querySelectorAll('*').forEach(n => {
                const f = (n.getAttribute('fill') || '').trim().toLowerCase();
                const s = (n.getAttribute('stroke') || '').trim().toLowerCase();
                if (f && f !== 'none' && f !== 'transparent' && f !== '#fff' && f !== '#ffffff' && f !== 'white' && f !== 'currentcolor' && !f.startsWith('url(')) {
                    distinctFills.add(f);
                }
                if (s && s !== 'none' && s !== 'transparent' && s !== '#fff' && s !== '#ffffff' && s !== 'white' && s !== 'currentcolor' && !s.startsWith('url(')) {
                    distinctFills.add(s);
                }
            });
            if (distinctFills.size >= 2) isMultiColorSvg = true;
        }

        if (!primaryColor && svgNode) {
            const stop = svgNode.querySelector('stop');
            if (stop && stop.getAttribute('stop-color')) {
                primaryColor = stop.getAttribute('stop-color');
            } else if (!isMultiColorSvg) {
                const fillEl = svgNode.querySelector('[fill]:not([fill="none"]):not([fill^="url"]):not([fill="white"]):not([fill="#fff"]):not([fill="#ffffff"]):not([fill="currentColor"])');
                if (fillEl) primaryColor = fillEl.getAttribute('fill');
            } else {
                primaryColor = '#38bdf8';
            }
        }
        const isIgnoredCssColor = (val) => {
            if (!val) return true;
            const v = String(val).trim().toLowerCase();
            return !v || v === 'none' || v === 'currentcolor' || v === 'inherit' || v === 'transparent' || v === 'initial' || v === 'rgba(0, 0, 0, 0)';
        };

        if (isIgnoredCssColor(primaryColor)) {
            const typoStyleKey = el.dataset?.typographyStyle || root.dataset?.typographyStyle || '';
            const typoDef = (typoStyleKey && window.TYPO_STYLE_DEFS) ? window.TYPO_STYLE_DEFS[typoStyleKey] : null;
            let inlineSpanColor = '';
            try {
                const styledSpan = (el || root).querySelector && (el || root).querySelector('[style*="color"], font[color]');
                if (styledSpan) {
                    inlineSpanColor = styledSpan.style?.color || styledSpan.getAttribute('color') || '';
                }
            } catch (e) {}
            const inlineOrDatasetCol = [
                el.dataset?.customFillC1,
                root.dataset?.customFillC1,
                el.dataset?.preWarpColor,
                root.dataset?.preWarpColor,
                el.dataset?.storedTextColor,
                root.dataset?.storedTextColor,
                (typoDef && !isIgnoredCssColor(typoDef.color) ? typoDef.color : ''),
                (typoDef && Array.isArray(typoDef.stops) && typoDef.stops[0] ? typoDef.stops[0][1] : ''),
                inlineSpanColor,
                el.style?.color,
                root.style?.color
            ].find(c => !isIgnoredCssColor(c));

            if (inlineOrDatasetCol) {
                primaryColor = inlineOrDatasetCol;
            }
            if (isIgnoredCssColor(primaryColor) && el.dataset?.saberOpts) {
                try {
                    const sOpts = JSON.parse(el.dataset.saberOpts);
                    if (sOpts && !isIgnoredCssColor(sOpts.glowColor)) primaryColor = sOpts.glowColor;
                } catch(e) {}
            }
            if (isIgnoredCssColor(primaryColor) && typeof window !== 'undefined' && window.getComputedStyle) {
                try {
                    const csCol = window.getComputedStyle(el).color;
                    if (!isIgnoredCssColor(csCol)) {
                        primaryColor = csCol;
                    }
                } catch(e) {}
            }
            if (isIgnoredCssColor(primaryColor)) {
                const borderCol = el.dataset?.storedBorderColor || root.dataset?.storedBorderColor;
                if (!isIgnoredCssColor(borderCol)) {
                    primaryColor = borderCol;
                } else {
                    const hasCanvasBg = (typeof window.hasImageOnCanvas === 'function') ? window.hasImageOnCanvas() : false;
                    primaryColor = (rawSvg || isShape) ? '#38bdf8' : (hasCanvasBg ? '#ffffff' : '#0f172a');
                }
            }
        }
        const rawCustomFillMode = el.dataset?.customFillMode || root.dataset?.customFillMode || '';
        const extractedCustomFill = (rawCustomFillMode && rawCustomFillMode !== 'solid') ? {
            mode: rawCustomFillMode,
            c1: safeHexColor(el.dataset?.customFillC1 || root.dataset?.customFillC1 || primaryColor, '#fde047'),
            c2: safeHexColor(el.dataset?.customFillC2 || root.dataset?.customFillC2, '#d97706'),
            angle: parseFloat(el.dataset?.customFillAngle || root.dataset?.customFillAngle || '135') || 135,
            textureKey: el.dataset?.customTextureKey || root.dataset?.customTextureKey || 'marble',
            textureImage: el.dataset?.customTextureImage || root.dataset?.customTextureImage || ''
        } : null;
        if (isShape) {
            const sBg = el.dataset?.bgColor || root.dataset?.bgColor || '#3b82f6';
            const sBorder = el.dataset?.borderColor || root.dataset?.borderColor || '#ffffff';
            const sBw = parseFloat(el.dataset?.borderWidth || root.dataset?.borderWidth || '0') || 0;
            if (shapeType.includes('line')) {
                primaryColor = safeHexColor(sBorder, '#ffffff');
                bgCol = primaryColor;
            } else {
                primaryColor = safeHexColor(sBg, '#3b82f6');
                bgCol = (sBw > 0) ? safeHexColor(sBorder, '#ffffff') : primaryColor;
            }
        } else {
            const hasCanvasBgFinal = (typeof window.hasImageOnCanvas === 'function') ? window.hasImageOnCanvas() : false;
            const fallbackTextCol = (rawSvg && !isShape) ? '#38bdf8' : (hasCanvasBgFinal ? '#ffffff' : '#0f172a');
            primaryColor = safeHexColor(primaryColor, fallbackTextCol);
            const hasExplicitUserColor = !!(el.dataset?.storedTextColor || root.dataset?.storedTextColor || el.dataset?.preWarpColor || root.dataset?.preWarpColor || !isIgnoredCssColor(el.style?.color) || !isIgnoredCssColor(root.style?.color));
            // Beyaz / boş tuvalde yalnızca varsayılan saf beyaz metin görünmez kalmasın; kullanıcının seçtiği renklere dokunma
            if (!hasCanvasBgFinal && !rawSvg && !hasExplicitUserColor && meta && (meta.flat3D || parseFloat(meta.depth) <= 0)) {
                try {
                    const tcVis = new THREE.Color(primaryColor);
                    const lumVis = 0.2126 * tcVis.r + 0.7152 * tcVis.g + 0.0722 * tcVis.b;
                    if (lumVis > 0.94) {
                        const tStyleVis = (el.dataset?.typographyStyle || root.dataset?.typographyStyle || '').toLowerCase();
                        primaryColor = (tStyleVis === 'gold') ? '#d97706' : ((tStyleVis === 'chrome' || tStyleVis === 'emboss') ? '#475569' : '#1e293b');
                    }
                } catch (e) {}
            }
            let bgColCandidate = el.dataset?.storedBgHex || root.dataset?.storedBgHex || el.dataset?.coBgColor || root.dataset?.coBgColor || '';
            let domBgCol = '';
            try {
                const csBg = window.getComputedStyle ? window.getComputedStyle(root).backgroundColor : '';
                if (csBg && csBg !== 'rgba(0, 0, 0, 0)' && csBg !== 'transparent') {
                    domBgCol = csBg;
                }
            } catch(e) {}
            const isDefaultBg = !bgColCandidate || bgColCandidate === '#0f172a' || bgColCandidate === '#0d1b2e' || bgColCandidate === '#0a0e27' || bgColCandidate === '#162035' || bgColCandidate === '#1a2744';
            const coBgOpacityRaw = el.dataset?.coBgOpacity ?? root.dataset?.coBgOpacity;
            const isNeonTransparentBg = coBgOpacityRaw !== undefined && parseFloat(coBgOpacityRaw) <= 0;
            const storedBgOpacityRaw = el.dataset?.storedBgOpacity ?? root.dataset?.storedBgOpacity;
            const isStoredTransparentBg = storedBgOpacityRaw !== undefined && parseFloat(storedBgOpacityRaw) <= 0;
            const isTransparentSvgCheck = !!(rawSvg && rawSvg.includes('<svg') && ((!bgColCandidate && !domBgCol) || isStoredTransparentBg));
            if ((bridgeComposite && !isNeonTransparentBg) || bridgeImageBadge?.bgTransparent || isNeonTransparentBg || isStoredTransparentBg || (meta && meta.flat3D && rawSvg && rawSvg.includes('<svg') && !bgColCandidate && !domBgCol) || isTransparentSvgCheck) {
                bgCol = 'transparent';
            } else if (isDefaultBg) {
                let isDarkIcon = false;
                try {
                    const c = new THREE.Color(primaryColor);
                    if ((0.299 * c.r + 0.587 * c.g + 0.114 * c.b) < 0.45) isDarkIcon = true;
                } catch(e){}
                bgCol = isDarkIcon ? '#ffffff' : '#0f172a';
            } else {
                bgCol = safeHexColor(bgColCandidate, '#ffffff');
            }
        }

        // 3. Metin Çıkarımı
        let label = (meta && meta.text) || el.dataset?.coLabel || root.dataset?.coLabel || '';
        if (!label && (el.dataset?.textWarpActive === 'true' || root.dataset?.textWarpActive === 'true')) {
            label = el.dataset?.rawText || root.dataset?.rawText || '';
        }
        let hasRealText = false;
        if (!label) {
            const isDirectTextEl = classList.includes('custom-text-el') || classList.includes('custom-text-box') || classList.includes('neon-text-el') || classList.includes('editable-text');
            if (isDirectTextEl) {
                let directText = '';
                try {
                    const clone = (el || root).cloneNode(true);
                    clone.querySelectorAll('.text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, .text-lock-handle, .callout-controls, .callout-resizer, .callout-rotator, .callout-lock-btn, .cbtn-del, .tb-frame-placeholder, .tb-floating-tools, .tb-frame-actions, .warped-text-img, [class*="handle"]').forEach(h => h.remove());
                    directText = (clone.innerText || clone.textContent || '').trim();
                } catch(e) {
                    directText = (el.innerText || el.textContent || root.innerText || root.textContent || '').trim();
                }
                if (directText && directText.length > 0) {
                    label = directText;
                    hasRealText = true;
                }
            } else {
                const textNodes = (el.querySelectorAll ? el : root).querySelectorAll('text, span, .co-text, p, h1, h2, h3, h4');
                const texts = [];
                textNodes.forEach(t => {
                    if (t.closest && t.closest('.tb-frame-placeholder, .tb-floating-tools, .tb-frame-actions, .text-handle, .callout-controls')) return;
                    const s = t.textContent.trim();
                    if (s && s.length > 0) texts.push(s);
                });
                if (texts.length > 0) {
                    const joined = texts.join(' ').trim();
                    if (texts.length === 1 && joined.length <= 2 && (/^\d+$/.test(joined) || joined === '📍')) {
                        hasRealText = false;
                    } else {
                        label = texts.join('\n');
                        hasRealText = true;
                    }
                } else {
                    let directText = '';
                    try {
                        const clone = (el || root).cloneNode(true);
                        clone.querySelectorAll('.text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, .text-lock-handle, .callout-controls, .callout-resizer, .callout-rotator, .callout-lock-btn, .cbtn-del, .tb-frame-placeholder, .tb-floating-tools, .tb-frame-actions, [class*="handle"]').forEach(h => h.remove());
                        directText = (clone.innerText || clone.textContent || '').trim();
                    } catch(e) {
                        directText = (el.innerText || el.textContent || root.innerText || root.textContent || '').trim();
                    }

                    if (directText && directText.length > 0) {
                        if (directText.length <= 2 && (/^\d+$/.test(directText) || directText === '📍')) {
                            hasRealText = false;
                        } else {
                            label = directText;
                            hasRealText = true;
                        }
                    }
                }
            }
        } else {
            hasRealText = true;
        }

        // 5. Tip Tespiti
        const itemName = (meta && meta.itemName ? meta.itemName : (el.dataset.name || el.dataset.itemName || root.dataset.name || root.dataset.itemName || '')).toLowerCase();
        const itemCategory = (meta && meta.catTitle ? meta.catTitle : (el.dataset.category || root.dataset.category || '')).toLowerCase();

        const isSvgCalloutCard = !!(
            bridgeComposite ||
            bridgeImageBadge ||
            classList.includes('callout-wrap') ||
            classList.includes('svg-callout') ||
            classList.includes('dynamic-callout-wrap') ||
            classList.includes('dco-upgraded-wrap') ||
            classList.includes('custom-graphic-badge') ||
            (rawSvg && /<text\b/i.test(rawSvg))
        );

        const isPureIcon = classList.includes('added-icon') || classList.includes('is-svg-icon') || classList.includes('canvas-icon');
        if (isPureIcon) {
            hasRealText = false;
            label = '';
        }
        const hasRealSvgArtwork = !!(rawSvg && rawSvg.includes('<svg'));
        const pinWordRx = /(^|[^a-zçğıöşü])(pin|konum|marker)([^a-zçğıöşü]|$)/i;
        const arrowWordRx = /(^|[^a-zçğıöşü])(ok|oku|arrow|yön|yon)([^a-zçğıöşü]|$)/i;

        // Kütüphanedeki gerçek SVG ikonlarının (il-7 Facebook, aj-18, map-pin vb.) doğal silüet şeklini asla hazır ok/iğne ile ezme
        const isPin = !isSvgCalloutCard && !(isPureIcon && hasRealSvgArtwork && !(meta && meta.forceProcedural)) && (
                      (meta && meta.isPin) || 
                      el.dataset?.isPin === 'true' || root.dataset?.isPin === 'true' ||
                      pinWordRx.test(classList) || pinWordRx.test(itemName) || pinWordRx.test(itemCategory) ||
                      (!hasRealSvgArtwork && rawSvg && (
                          (rawSvg.includes('190') && rawSvg.includes('80')) ||
                          /M\s*80\s*15\s*C/i.test(rawSvg) ||
                          /M\s*60\s*10\s*C/i.test(rawSvg) ||
                          /M\s*90\s*15\s*C/i.test(rawSvg) ||
                          /M\s*60\s*20\s*C/i.test(rawSvg)
                      )));

        const isArrow = !isSvgCalloutCard && !(isPureIcon && hasRealSvgArtwork && !(meta && meta.forceProcedural)) && (
                        (meta && meta.isArrow) ||
                        el.dataset?.isArrow === 'true' || root.dataset?.isArrow === 'true' ||
                        arrowWordRx.test(classList) || arrowWordRx.test(itemName) || arrowWordRx.test(itemCategory) ||
                        (!hasRealSvgArtwork && rawSvg && (
                            /arrSh|neonArr/i.test(rawSvg) ||
                            /M\s*0\s*50|L\s*50\s*256|L\s*60\s*274|points=["'][^"']*276/i.test(rawSvg) ||
                            /M\s*32\s*0|M\s*38\s*0|M\s*35\s*10/i.test(rawSvg)
                        )));

        const isPlainTextItem = !rawSvg && (
            classList.includes('tb-layout-text') ||
            classList.includes('editable-text') ||
            classList.includes('custom-text-el') ||
            ['elBadge', 'elPrice', 'elDetails'].includes(el.id) ||
            ['elBadge', 'elPrice', 'elDetails'].includes(root.id)
        );
        const isFramedBox = !isPlainTextItem && (
            (meta && (meta.isFramed || meta.isBox || meta.elementType === 'badge_card')) ||
            (el.dataset && (el.dataset.label === 'Özel Kutu' || el.dataset.label === 'Çerçeveli Metin' || el.dataset.label === 'Çerçeveli Yazı')) ||
            (root.dataset && (root.dataset.label === 'Özel Kutu' || root.dataset.label === 'Çerçeveli Metin' || root.dataset.label === 'Çerçeveli Yazı')) ||
            (parseFloat(el.dataset?.storedBorderWidth || root.dataset?.storedBorderWidth || '0') > 0) ||
            (el.style && el.style.border && el.style.border !== 'none' && !el.style.border.startsWith('0px') && !el.style.border.startsWith('none'))
        );

        // İkonlar artık asla yapay daire plaket (coin) yapılmaz; daima katı silüet olarak açılır
        const isRound = !isPureIcon && (root.style.borderRadius === '50%' || el.style.borderRadius === '50%');

        const isNeon = classList.includes('co-neon-block') || !!(el.dataset && el.dataset.coIcon) || !!(root.dataset && root.dataset.coIcon);
        const neonIconClass = isNeon ? (el.dataset.coIcon || root.dataset.coIcon || (el.querySelector('i')?.className || '')) : '';
        let neonSvg = null;
        if (isNeon && typeof window.getNeonIconSvg === 'function') {
            neonSvg = window.getNeonIconSvg(neonIconClass, primaryColor || '#93c5fd');
        }
        let isNeonFlatComposite = false;
        if (isNeon && neonSvg && isFlatMode && badgeBridge && typeof badgeBridge.buildNeonBadgeCompositeSvg === 'function') {
            const neonTextCol = el.dataset?.coTextColor || root.dataset?.coTextColor || '#ffffff';
            const neonComp = badgeBridge.buildNeonBadgeCompositeSvg(root.classList.contains('co-neon-block') ? root : el, neonSvg, primaryColor || '#93c5fd', neonTextCol);
            if (neonComp && neonComp.svg) {
                rawSvg = neonComp.svg;
                isNeonFlatComposite = true;
                isMultiColorSvg = true;
                if (neonComp.bgTransparent) bgCol = 'transparent';
            }
        }

        let elemType = 'text';
        if (isShape) {
            elemType = 'element_3d';
        } else if (isNeon && isNeonFlatComposite) {
            elemType = 'element_3d';
        } else if (isNeon && neonSvg) {
            rawSvg = neonSvg;
            elemType = 'element_3d';
        } else if (isNeon) {
            elemType = 'badge_card';
        } else if (rawSvg && rawSvg.includes('<svg') && !isPin && !isArrow) {
            elemType = 'element_3d';
        } else if (isPin) {
            elemType = 'pin';
        } else if (isArrow) {
            elemType = 'arrow';
        } else if (isFramedBox) {
            elemType = 'badge_card';
        }

        const isGraphicOnly = (elemType === 'element_3d' || elemType === 'pin' || elemType === 'arrow');
        const finalMainText = isShape ? '' : (hasRealText ? (label.split(/\r?\n/)[0] || '') : (isGraphicOnly && !isNeon ? '' : (label || '')));
        const finalSubText = isShape ? '' : (hasRealText ? (label.split(/\r?\n/).slice(1).join(' ') || '') : '');
        
        const shapeNames = {
            'rectangle': 'Dikdörtgen Tabela',
            'circle': 'Daire Plaket',
            'triangle': 'Üçgen Tabela',
            'star': 'Yıldız Rozet',
            'heart': 'Kalp Plaket',
            'hexagon': 'Altıgen Tabela',
            'arrow-right': 'Sağ Ok',
            'arrow-left': 'Sol Ok',
            'arrow-up': 'Üst Ok',
            'line': '3D Çizgi',
            'dashed-line': '3D Kesikli Çizgi',
            'dotted-line': '3D Noktalı Çizgi'
        };
        const shapeDisplayName = isShape ? (shapeNames[shapeType] || '3D Şekil') : '';
        const displayName = itemName || shapeDisplayName || (isPin ? 'Konum Pini' : (isArrow ? 'Yön Oku' : (isFramedBox ? (finalMainText ? finalMainText : 'Çerçeveli Metin') : (elemType === 'element_3d' ? (finalMainText ? finalMainText : '3D İkon') : (finalMainText || '3D Öge')))));

        let planePitch = (meta && meta.planePitch !== undefined) ? meta.planePitch : 0;
        let planeYaw = (meta && meta.planeYaw !== undefined) ? meta.planeYaw : 0;
        let orientation = (meta && meta.orientation) ? meta.orientation : ((meta && meta.flat3D) ? 'flat' : 'standing');

        // Sahnede önceden eklenmiş varsayılan öge varsa durumunu normal ögeye çevir (asla silme)
        const autoDefIdx = elements.findIndex(e => e.isAutoDefault);
        if (autoDefIdx !== -1) {
            elements[autoDefIdx].isAutoDefault = false;
        }

        const isCalloutBadge = classList.includes('callout-wrap') || 
                               classList.includes('svg-callout') || 
                               classList.includes('callout-item') || 
                               classList.includes('custom-graphic-badge') ||
                               classList.includes('dynamic-callout-wrap') ||
                               classList.includes('dco-upgraded-wrap') ||
                               classList.includes('badge') ||
                               classList.includes('rozet');
        const hasSvgText = !!(rawSvg && /<text\b/i.test(rawSvg));
        const hasTranslucentOrDashedSvg = !!(rawSvg && (/stroke-dasharray/i.test(rawSvg) || /fill-opacity\s*=\s*["']0?\.[0-4]/i.test(rawSvg) || /<image\b/i.test(rawSvg)));
        const svgDims = parseSvgDimensions(rawSvg || '');
        const hasSvgCircle = !!(rawSvg && (/<circle\b/i.test(rawSvg) || /r="[\d.]+"/i.test(rawSvg)));
        const isCircleBadge = isRound || (hasSvgCircle && Math.abs(svgDims.vbW - svgDims.vbH) <= 25);

        let cachedSilhouette = null;
        let isSilhouette = false;
        let shapeMode = (meta && meta.shapeMode);

        if (!shapeMode) {
            const isSvgGraphic = !!(rawSvg && rawSvg.includes('<svg'));
            if (isShape) {
                shapeMode = (shapeType === 'circle') ? 'coin' : ((shapeType === 'rectangle') ? 'card' : 'silhouette');
                isSilhouette = (shapeType !== 'circle' && shapeType !== 'rectangle');
            } else if (bridgeComposite || bridgeImageBadge || isNeonFlatComposite) {
                shapeMode = isFlatMode ? 'plane' : (isCircleBadge ? 'coin' : 'card');
                isSilhouette = false;
            } else if (isFlatMode && isCalloutBadge && !isPureIcon && !isArrow && !isPin) {
                // 3D Gizmo (kalınlıksız düzlem): Tüm rozet ve callout'ları şeffaf PlaneGeometry olarak 1:1 koru
                shapeMode = isCircleBadge ? 'coin' : 'card';
                isSilhouette = false;
            } else if (isFlatMode && (isPureIcon || isArrow || isPin) && isSvgGraphic) {
                shapeMode = 'plane';
                isSilhouette = false;
            } else if (isPureIcon || isArrow || isPin) {
                // Ok, pin, ikon ve yalın grafikler her zaman katı silüet (yalın 3D) açılır (asla plaket/karta hapsedilmez)
                shapeMode = 'silhouette';
                isSilhouette = true;
            } else if (isSvgGraphic && !isNeon && !isFramedBox) {
                // Metinli rozet veya kesikli/yarı saydam konturlu plan rozetleri (örn. Ölçülü Sınır) kesilip dağılmaz
                if (hasSvgText || hasTranslucentOrDashedSvg) {
                    shapeMode = isCircleBadge ? 'coin' : 'card';
                    isSilhouette = false;
                } else {
                    shapeMode = isCircleBadge ? 'coin' : 'silhouette';
                    isSilhouette = (shapeMode === 'silhouette');
                }
            } else if ((hasSvgText || hasRealText) && isCalloutBadge) {
                shapeMode = isCircleBadge ? 'coin' : 'card';
                isSilhouette = false;
            } else if (isNeon || isFramedBox) {
                shapeMode = 'card';
                isSilhouette = false;
            } else if (!hasSvgText && !hasRealText) {
                // Metinsiz tüm grafik, ok, ikon ve semboller yalın katı silüet açılır
                shapeMode = 'silhouette';
                isSilhouette = true;
            } else {
                shapeMode = isCircleBadge ? 'coin' : 'card';
                isSilhouette = false;
            }
        } else {
            isSilhouette = (shapeMode === 'silhouette');
        }

        if (elemType === 'element_3d' && rawSvg && isSilhouette && !isFlatMode) {
            try {
                cachedSilhouette = await extractSvgSilhouetteShape(rawSvg, svgDims.targetW, svgDims.targetH, {
                    forceSilhouette: true
                });
            } catch(e) {}
        }

        // 🌟 Yan Renk / Kalınlık Kontrastı:
        // Eğer zemin beyazsa veya yazı rengi siyah/koyu ise, 3D yazının siyah bir leke gibi dolu/kapalı görünmemesi için
        // yan pah rengi lüks gümüş metalik (#94a3b8) olarak üretilir.
        let isDarkPrimary = false;
        try {
            const tc = new THREE.Color(primaryColor);
            if ((0.299 * tc.r + 0.587 * tc.g + 0.114 * tc.b) < 0.35) isDarkPrimary = true;
        } catch(e){}

        const solidConvInfo = (elemType === 'element_3d' && rawSvg && !isFlatMode && window.ThreeDBadgeSolid && typeof window.ThreeDBadgeSolid.analyzeAndTightenSvg === 'function')
            ? window.ThreeDBadgeSolid.analyzeAndTightenSvg(rawSvg, {
                shapeMode: shapeMode,
                isShape: isShape,
                isPurePlane: isFlatMode
            })
            : null;

        let initialSideColor = null;
        if (isShape) {
            const sBw = parseFloat(el?.dataset?.borderWidth || root?.dataset?.borderWidth || '0') || 0;
            initialSideColor = sBw > 0 ? (bgCol || '#94a3b8') : autoGenerateSideColor(primaryColor);
        } else if (solidConvInfo && solidConvInfo.dominantSideColor) {
            initialSideColor = solidConvInfo.dominantSideColor;
        } else if (isMultiColorSvg) {
            initialSideColor = '#1e293b'; // Çok renkli ögeler için koyu dengeli yan kalınlık
        } else if (isSilhouette) {
            initialSideColor = (primaryColor === '#ffffff' || primaryColor === '#f8fafc') ? '#0284c7' : autoGenerateSideColor(primaryColor);
        } else if (bgCol === '#ffffff' || primaryColor === '#000000' || isDarkPrimary) {
            initialSideColor = '#cbd5e1';
        } else {
            initialSideColor = autoGenerateSideColor(bgCol || primaryColor);
        }

        // 🌟 3D Sahnede Standart ve Dengeli Metin Boyutu:
        // 2D tuvaldeki yüksek çözünürlüklü piksel font boyutu (72px - 140px) 3D dünya koordinatlarına
        // doğrudan aktarılmamalıdır; 3D sahnede devasa olmaması için standart boyuta (36) sabitlenir.
        const normal3DTextSize = 36;

        // 0 kalınlıklı düzlem (ShapeGeometry) 90° dik çevrildiğinde 0px incelikte görünmez olur; metinlerde minimum 3px kenar derinliği ver
        const resolvedDepth = isFlatMode
            ? (elemType === 'text' ? 3 : 0)
            : ((meta && meta.depth !== undefined) ? Math.max(0, parseFloat(meta.depth) || 0) : (isShape ? 16 : 20));

        let extractedFreeMeshWarp = null;
        if (el.dataset?.textWarpActive === 'true' || root.dataset?.textWarpActive === 'true') {
            try {
                let refW = 0, refH = 0;
                const rawRefStr = el.dataset?.freeRefSize || root.dataset?.freeRefSize || '';
                if (rawRefStr) {
                    const parsedRef = JSON.parse(rawRefStr);
                    refW = parseFloat(parsedRef?.w) || 0;
                    refH = parseFloat(parsedRef?.h) || 0;
                }
                const rawMeshStr = el.dataset?.freeMeshRel || root.dataset?.freeMeshRel || '';
                if (rawMeshStr) {
                    const parsedMesh = JSON.parse(rawMeshStr);
                    if (parsedMesh && Array.isArray(parsedMesh.top) && parsedMesh.top.length >= 2 && Array.isArray(parsedMesh.bot) && parsedMesh.bot.length >= 2) {
                        extractedFreeMeshWarp = {
                            top: parsedMesh.top.map(p => ({ x: Number(p.x) || 0, y: Number(p.y) || 0, u: Number(p.u) || 0 })),
                            bot: parsedMesh.bot.map(p => ({ x: Number(p.x) || 0, y: Number(p.y) || 0, u: Number(p.u) || 0 })),
                            refW,
                            refH
                        };
                    }
                }
                if (!extractedFreeMeshWarp) {
                    const rawQuadStr = el.dataset?.freeQuadRel || root.dataset?.freeQuadRel || '';
                    if (rawQuadStr) {
                        const q = JSON.parse(rawQuadStr);
                        if (Array.isArray(q) && q.length === 4) {
                            const p0 = { x: Number(q[0].x) || 0, y: Number(q[0].y) || 0, u: 0 };
                            const p1 = { x: Number(q[1].x) || 0, y: Number(q[1].y) || 0, u: 1 };
                            const p2 = { x: Number(q[2].x) || 0, y: Number(q[2].y) || 0, u: 1 };
                            const p3 = { x: Number(q[3].x) || 0, y: Number(q[3].y) || 0, u: 0 };
                            extractedFreeMeshWarp = {
                                top: [p0, { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2, u: 0.5 }, p1],
                                bot: [p3, { x: (p3.x + p2.x) / 2, y: (p3.y + p2.y) / 2, u: 0.5 }, p2],
                                refW,
                                refH
                            };
                        }
                    }
                }
            } catch (warpParseErr) {}
        }

        let initScaleX = 1.0;
        let initScaleY = 1.0;
        if (isShape && (Math.abs(shapeAspectScaleX - 1.0) > 0.01 || Math.abs(shapeAspectScaleY - 1.0) > 0.01)) {
            initScaleX = shapeAspectScaleX;
            initScaleY = shapeAspectScaleY;
        } else if (!extractedFreeMeshWarp && !isShape) {
            const rawSx = parseFloat(el.dataset?.scaleX || root.dataset?.scaleX || el.dataset?.scale || root.dataset?.scale || '1') || 1;
            const rawSy = parseFloat(el.dataset?.scaleY || root.dataset?.scaleY || el.dataset?.scale || root.dataset?.scale || '1') || 1;
            if (Math.abs(Math.abs(rawSx) - Math.abs(rawSy)) > 0.01 && Math.abs(rawSx) > 0.05 && Math.abs(rawSy) > 0.05) {
                const gm = Math.sqrt(Math.abs(rawSx * rawSy));
                initScaleX = Number(Math.max(0.25, Math.min(4.0, Math.abs(rawSx) / gm)).toFixed(3));
                initScaleY = Number(Math.max(0.25, Math.min(4.0, Math.abs(rawSy) / gm)).toFixed(3));
            }
        }

        let source2DSnapshot = null;
        try {
            const targetDom = root || el;
            if (targetDom && targetDom.tagName) {
                const cloneDom = targetDom.cloneNode(true);
                cloneDom.querySelectorAll('.callout-controls, .callout-resizer, .callout-rotator, .callout-select-border, .callout-lock-btn, .callout-handle-width, .callout-handle-length, .text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, .text-lock-handle, .vertex-handle, .selection-box').forEach(h => h.remove());
                if (cloneDom.dataset && cloneDom.dataset.rawText && cloneDom.dataset.textWarpActive === 'true') {
                    cloneDom.querySelectorAll('.warped-text-img').forEach(h => h.remove());
                    if (!(cloneDom.textContent || '').trim()) {
                        cloneDom.textContent = cloneDom.dataset.rawText;
                    }
                }
                source2DSnapshot = {
                    parentId: (targetDom.parentElement && targetDom.parentElement.id) ? targetDom.parentElement.id : 'ui-layer',
                    tagName: targetDom.tagName,
                    id: targetDom.id || '',
                    className: (targetDom.className && typeof targetDom.className === 'string')
                        ? targetDom.className.replace(/\b(selected|active|dragging|el-selected|multi-selected)\b/g, '').trim()
                        : '',
                    src: (targetDom.tagName === 'IMG') ? (targetDom.getAttribute('src') || targetDom.src || '') : '',
                    innerHTML: (targetDom.tagName === 'IMG') ? '' : cloneDom.innerHTML,
                    style: targetDom.getAttribute('style') || '',
                    origWidth: targetDom.style.width || (targetDom.offsetWidth > 0 ? targetDom.offsetWidth + 'px' : ''),
                    origHeight: targetDom.style.height || (targetDom.offsetHeight > 0 ? targetDom.offsetHeight + 'px' : ''),
                    dataset: Object.assign({}, targetDom.dataset || {}),
                    origPosX: initX,
                    origPosY: initY,
                    origScaleX: initScaleX,
                    origScaleY: initScaleY
                };
            }
        } catch (snapErr) {}

        const newEl = createDefaultElement({
            name: displayName,
            sourceItemName: displayName,
            source2DSnapshot: source2DSnapshot,
            sourceSvg: (elemType === 'element_3d') ? rawSvg : null,
            sourceSvgOriginal: (elemType === 'element_3d') ? rawSvg : null,
            isMultiColorSvg: isMultiColorSvg,
            selectedIconId: isShape ? 'none' : ((isNeon && neonSvg) ? neonSvg : (isFramedBox || elemType === 'badge_card' ? 'none' : (meta && meta.selectedIconId ? meta.selectedIconId : 'ev-14'))),
            elementType: elemType,
            shapeMode: shapeMode,
            cachedSilhouette: cachedSilhouette,
            isExactSilhouette: isSilhouette,
            isSurfaceBase: isShape || !!(meta && meta.isSurfaceBase),
            isShape: isShape,
            shapeType: shapeType,
            shapeBorderWidth: isShape ? (parseFloat(el?.dataset?.borderWidth || root?.dataset?.borderWidth || '0') || 0) : 0,
            text: finalMainText,
            textSize: normal3DTextSize,
            badgeSubtext: finalSubText,
            _userHasChangedText: false,
            show3DText: isShape ? false : (isNeonFlatComposite ? false : (isNeon ? !!(finalMainText || finalSubText) : false)),
            text3DColor: (meta && meta.text3DColor) || primaryColor || (isNeon ? '#93c5fd' : '#ffffff'),
            text3DXOffset: 0,
            frontColor: (meta && meta.frontColor) || primaryColor || (isNeon ? '#93c5fd' : '#ffffff'),
            badgeBgColor: isShape ? primaryColor : (isNeon && bgCol !== 'transparent' ? (bgCol || '#0d1b2e') : bgCol),
            sideColor: (meta && meta.sideColor) || (isNeon ? '#1e3a8a' : initialSideColor),
            useGradient: !!(meta && meta.useGradient),
            customFill: (meta && meta.customFill) ? meta.customFill : extractedCustomFill,
            roughness: (meta && meta.roughness !== undefined) ? parseFloat(meta.roughness) : (isFlatMode ? 0.88 : (elemType === 'element_3d' ? 0.42 : 0.35)),
            metalness: (meta && meta.metalness !== undefined) ? parseFloat(meta.metalness) : (isFlatMode ? 0.0 : (elemType === 'element_3d' ? 0.12 : 0.40)),
            emissiveColor: (meta && meta.emissiveColor) || '#000000',
            emissiveIntensity: (meta && meta.emissiveIntensity !== undefined) ? (parseFloat(meta.emissiveIntensity) || 0) : 0,
            isRound: isShape ? (shapeType === 'circle') : (shapeMode === 'coin'),
            depth: resolvedDepth,
            bevelEnabled: !isFlatMode && resolvedDepth > 0,
            bevelThickness: (!isFlatMode && resolvedDepth > 0) ? 2 : 0,
            bevelSize: (!isFlatMode && resolvedDepth > 0) ? 1.5 : 0,
            shadowOpacity: (meta && meta.shadowOpacity !== undefined) ? meta.shadowOpacity : (isFlatMode ? 0 : (elemType === 'text' ? 0.35 : 0.20)),
            orientation: orientation,
            planePitch: planePitch,
            planeYaw: planeYaw,
            planeRoll: initPlaneRoll,
            posX: initX,
            posY: initY,
            posZ: 0,
            planeScale: 1.0,
            scaleX: initScaleX,
            scaleY: initScaleY,
            warpCurve: parseFloat(el.dataset?.warpCurve || root.dataset?.warpCurve || '0') || 0,
            warpTaper: parseFloat(el.dataset?.warpTaper || root.dataset?.warpTaper || '0') || 0,
            warpSkew: parseFloat(el.dataset?.warpSkew || root.dataset?.warpSkew || '0') || 0,
            warpShape: el.dataset?.warpShape || root.dataset?.warpShape || 'arch',
            freeMeshWarp: extractedFreeMeshWarp,
            wrap3DShape: (meta && meta.wrap3DShape) || 'none',
            wrap3DDepthSplit: !!(meta && meta.wrap3DDepthSplit),
            wrap3DShowCarrier: (meta && meta.wrap3DShowCarrier !== undefined) ? !!meta.wrap3DShowCarrier : true,
            wrap3DRadius: (meta && meta.wrap3DRadius !== undefined) ? meta.wrap3DRadius : 95,
            wrap3DEllipseZ: (meta && meta.wrap3DEllipseZ !== undefined) ? meta.wrap3DEllipseZ : (meta && meta.wrap3DShape === 'mask' ? 0.72 : 1.0),
            wrap3DOffset: (meta && meta.wrap3DOffset !== undefined) ? meta.wrap3DOffset : 4,
            wrap3DRepeat: (meta && meta.wrap3DRepeat !== undefined) ? meta.wrap3DRepeat : 2,
            wrap3DRingY: (meta && meta.wrap3DRingY !== undefined) ? meta.wrap3DRingY : 0,
            wrap3DDepthShade: (meta && meta.wrap3DDepthShade !== undefined) ? meta.wrap3DDepthShade : 75,
            wrap3DCarrierColor: (meta && meta.wrap3DCarrierColor) || '#1e293b',
            visible: true
        });

        // 🌟 2D Elemanı Tuvalden Kalıcı Olarak Temizle (Artık 3D olarak sahnede yaşar)
        if (window.TextFreeCorner && typeof window.TextFreeCorner.isActiveFor === 'function' && (window.TextFreeCorner.isActiveFor(el) || window.TextFreeCorner.isActiveFor(root))) {
            window.TextFreeCorner.hide();
        }
        if (root && root.parentNode) {
            root.remove();
        }
        if (root !== el && el && el.parentNode) {
            el.remove();
        }
        if (typeof window.removeCalloutControls === 'function') {
            window.removeCalloutControls();
        }
        document.querySelectorAll('.callout-select-border, .text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, .vertex-handle').forEach(h => h.remove());
        const shapeSettingsPanelEl = document.getElementById('shapeSettingsPanel');
        if (shapeSettingsPanelEl) shapeSettingsPanelEl.style.display = 'none';
        if (typeof window.selectedCalloutEl !== 'undefined') window.selectedCalloutEl = null;
        if (typeof window.selectedEl !== 'undefined') window.selectedEl = null;
        if (!meta._batchMode && Array.isArray(window.selectedElements)) {
            window.selectedElements = [];
            document.querySelectorAll('.el-selected, .multi-selected').forEach(n => n.classList.remove('el-selected', 'multi-selected', 'selected'));
            if (typeof window.updateMultiSelectUI === 'function') window.updateMultiSelectUI();
        }

        // 🌟 Önce yeni ögeyi koleksiyona ekle ve state'i yeni ögeyle eşitle ki varsayılan 'SATILIK...' metni sızmasın!
        elements.push(newEl);
        activeElementId = newEl.id;
        syncStateFromActiveElement();
        if (Array.isArray(meta._createdCollector)) {
            meta._createdCollector.push(newEl);
        }

        if (isShape) {
            state.elementType = 'element_3d';
            state.text = '';
            state.badgeSubtext = '';
            state.show3DText = false;
        }

        if (!meta._batchMode || !state.active || !state.loaded || !scene || !renderer) {
            await openStudio(true, false, false);
        }
        initElementThreeObjects(newEl);
        setActiveElement(newEl, { select: !meta._batchMode });
        if (isShape) {
            newEl.elementType = 'element_3d';
            newEl.text = '';
            newEl.badgeSubtext = '';
            newEl.show3DText = false;
            state.elementType = 'element_3d';
            state.text = '';
            state.badgeSubtext = '';
            state.show3DText = false;
        }
        recreateContentMeshes(newEl);
        try {
            const cNow = container ? container.getBoundingClientRect() : null;
            const fovNow = (camera && camera.fov) ? camera.fov : 45;
            const camZNow = (camera && camera.position && typeof camera.position.z === 'number') ? camera.position.z : 850;
            viewHalfH = camZNow * Math.tan((fovNow * Math.PI / 180) / 2);
            const aspectNow = (cNow && cNow.width > 0 && cNow.height > 0)
                ? (cNow.width / cNow.height)
                : ((camera && camera.aspect) ? camera.aspect : 16 / 9);
            viewHalfW = viewHalfH * aspectNow;

            const lBox = getElementLocalBoundingBox(newEl);
            if (lBox && !lBox.isEmpty()) {
                const meshW = Math.max(1, lBox.max.x - lBox.min.x);
                const meshH = Math.max(1, lBox.max.y - lBox.min.y);
                const effMeshW = meshW * (newEl.scaleX || 1);
                const effMeshH = meshH * (newEl.scaleY || 1);
                const rollAbsRad = Math.abs((newEl.planeRoll || 0) * Math.PI / 180);
                const cosR = Math.abs(Math.cos(rollAbsRad));
                const sinR = Math.abs(Math.sin(rollAbsRad));
                const rotMeshW = effMeshW * cosR + effMeshH * sinR;
                const rotMeshH = effMeshW * sinR + effMeshH * cosR;
                const maxFitScale = Math.min((viewHalfW * 1.85) / Math.max(1, rotMeshW), (viewHalfH * 1.85) / Math.max(1, rotMeshH));
                const maxAllowedScale = (newEl.elementType === 'text') ? 2.8 : (isFlatMode ? Math.max(1.45, Math.min(4.0, maxFitScale)) : 1.45);
                const minAllowedScale = isFlatMode ? 0.08 : 0.28;
                let nextScale = newEl.planeScale || 1.0;
                if (sourceNormW > 0 && sourceNormH > 0) {
                    const targetWorldW = sourceNormW * (viewHalfW * 2);
                    const targetWorldH = sourceNormH * (viewHalfH * 2);
                    const exactScale = Math.min(targetWorldW / effMeshW, targetWorldH / effMeshH);
                    nextScale = Math.max(minAllowedScale, Math.min(maxAllowedScale, exactScale, maxFitScale));
                } else {
                    nextScale = Math.max(minAllowedScale, Math.min(maxAllowedScale, maxFitScale));
                }
                newEl.planeScale = Number(nextScale.toFixed(3));
                state.planeScale = newEl.planeScale;
                state.scaleX = newEl.scaleX !== undefined ? newEl.scaleX : 1.0;
                state.scaleY = newEl.scaleY !== undefined ? newEl.scaleY : 1.0;
                updatePlaneTransform(newEl);
                updateContentTransform(newEl);
            }
        } catch (e) {}
        clampElementsToViewport([newEl], { silent: !!meta._batchMode });
        if (!meta._batchMode) {
            syncControlsUI();
            update3DLayersOrder();
            if (canvasEl) canvasEl.style.display = 'block';
            if (meta && (meta.forceGizmo || meta.flat3D)) {
                state.gizmoActive = true;
            }
            setSelected(true, { silent: true, openPanel: false });
            if (meta && (meta.forceGizmo || meta.flat3D)) {
                toggleGizmoMode(true);
            }
            const p2d = document.getElementById('threeDStudioPanel');
            if (p2d) {
                p2d.style.display = 'none';
                document.body.classList.remove('three-d-panel-open');
            }
            updateDock3DControlsState();
            if (window.DockContextManager && typeof window.DockContextManager.on3DElementSelected === 'function') {
                window.DockContextManager.on3DElementSelected(getActiveElement());
            }

            // 🌟 İlk kareyi anında senkron olarak tuvale boya (SVG doku yüklemesi varsa önce tamamla)
            if (newEl && newEl._pendingTextureReady) {
                await Promise.race([
                    newEl._pendingTextureReady,
                    new Promise(res => setTimeout(res, 400))
                ]).catch(() => {});
            }
            if (renderer && scene && camera) {
                try {
                    renderer.render(scene, camera);
                } catch (e) {}
            }
            if (state.gizmoActive) updateGizmoPositions();
            else if (window.ThreeDBoxHandles && typeof window.ThreeDBoxHandles.sync === 'function') window.ThreeDBoxHandles.sync();
            requestRender();

            if (typeof window.renderLayers === 'function') window.renderLayers();
            if (typeof window.recordHistory === 'function') window.recordHistory('Yeni 3D Öge Eklendi', true);
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();

            if (typeof window.showToast === 'function') {
                const toastIcon = isPin ? '📍' : (isArrow ? '🏹' : '✨');
                window.showToast(`${toastIcon} "${newEl.sourceItemName}" 3D olarak eklendi! (Tuvalde toplam ${elements.length} adet 3D öge)`, 'success');
            }
        }
        return true;
    }

    /**
     * 🔄 2D -> 3D Dönüştürülen Ögeyi Orijinal 2D Haline Geri Döndürür
     */
    function revert3DTo2D(targetEl) {
        const el = targetEl || getActiveElement();
        if (!el || !el.source2DSnapshot) {
            if (typeof window.showToast === 'function') {
                window.showToast('Bu 3D ögenin geri dönülecek 2D kaynağı bulunamadı.', 'warning');
            }
            return false;
        }

        const snap = el.source2DSnapshot;
        let parent = snap.parentId ? document.getElementById(snap.parentId) : null;
        if (!parent || !parent.isConnected) {
            parent = document.getElementById('ui-layer') || document.getElementById('canvas-container');
        }
        if (!parent) return false;

        const tag = (snap.tagName && snap.tagName.toLowerCase() === 'img') ? 'img' : 'div';
        const restoredEl = document.createElement(tag);
        if (snap.id) restoredEl.id = snap.id;
        restoredEl.className = (snap.className || '').replace(/\b(selected|active|dragging|el-selected|multi-selected)\b/g, '').trim();

        if (tag === 'img') {
            if (snap.src) restoredEl.src = snap.src;
        } else {
            if (window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') {
                restoredEl.innerHTML = window.DOMPurify.sanitize(snap.innerHTML || '', {
                    USE_PROFILES: { html: true, svg: true, svgFilters: true },
                    ADD_TAGS: ['svg', 'g', 'defs', 'linearGradient', 'radialGradient', 'stop', 'filter', 'feDropShadow', 'feGaussianBlur', 'feOffset', 'feFlood', 'feComposite', 'feMerge', 'feMergeNode', 'path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'line', 'text', 'tspan', 'clipPath', 'mask', 'pattern', 'image'],
                    ADD_ATTR: ['id', 'class', 'style', 'width', 'height', 'shape-rendering', 'viewBox', 'preserveAspectRatio', 'xmlns', 'gradientUnits', 'offset', 'stop-color', 'stop-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'dominant-baseline', 'text-anchor', 'font-family', 'font-size', 'font-weight', 'letter-spacing', 'rx', 'ry', 'cx', 'cy', 'r', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'dx', 'dy', 'd', 'points', 'transform', 'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'opacity', 'filter', 'clip-path', 'href', 'xlink:href', 'stdDeviation', 'flood-color', 'flood-opacity', 'in', 'result']
                });
            } else {
                restoredEl.innerHTML = snap.innerHTML || '';
            }
        }

        restoredEl.querySelectorAll('.callout-controls, .callout-resizer, .callout-rotator, .callout-select-border, .callout-lock-btn, .callout-handle-width, .callout-handle-length, .text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, .text-lock-handle, .vertex-handle, .selection-box').forEach(h => h.remove());
        if (snap.style) restoredEl.setAttribute('style', snap.style);
        if (snap.dataset) {
            Object.keys(snap.dataset).forEach(k => { restoredEl.dataset[k] = snap.dataset[k]; });
        }
        if (restoredEl.classList.contains('dynamic-callout-wrap')) {
            const curW = parseFloat(restoredEl.style.width);
            const curH = parseFloat(restoredEl.style.height);
            const fbW = parseFloat(snap.origWidth) || parseFloat(snap.dataset?.customW) || parseFloat(snap.dataset?.origW) || 210;
            const fbH = parseFloat(snap.origHeight) || parseFloat(snap.dataset?.customH) || parseFloat(snap.dataset?.origH) || 56;
            if ((!curW || curW < 45) && fbW >= 45) restoredEl.style.width = Math.round(fbW) + 'px';
            if ((!curH || curH < 24) && fbH >= 24) restoredEl.style.height = Math.round(fbH) + 'px';
        }
        delete restoredEl.dataset.dragBound;
        delete restoredEl.dataset.bound;
        delete restoredEl.dataset.svgTextEditBound;

        // 3D sahnede taşındıysa yeni konum farkını 2D konuma aktar
        const container = document.getElementById('canvas-container');
        if (container && typeof snap.origPosX === 'number' && typeof snap.origPosY === 'number') {
            try {
                const cRect = container.getBoundingClientRect();
                const fov = (camera && camera.fov) ? camera.fov : 45;
                const camZ = (camera && camera.position && typeof camera.position.z === 'number') ? camera.position.z : 850;
                const vHalfH = camZ * Math.tan((fov * Math.PI / 180) / 2);
                const aspect = (cRect.width > 0 && cRect.height > 0) ? (cRect.width / cRect.height) : 16 / 9;
                const vHalfW = vHalfH * aspect;
                const gScale = (typeof window.getGlobalScale === 'function') ? (window.getGlobalScale() || 1) : 1;
                const dx3d = (el.posX || 0) - snap.origPosX;
                const dy3d = (el.posY || 0) - snap.origPosY;
                if ((Math.abs(dx3d) > 0.5 || Math.abs(dy3d) > 0.5) && cRect.width > 0 && cRect.height > 0 && vHalfW > 0 && vHalfH > 0) {
                    const dxPx = (dx3d * (cRect.width / 2) / vHalfW) / gScale;
                    const dyPx = (-dy3d * (cRect.height / 2) / vHalfH) / gScale;
                    const baseLeft = parseFloat(restoredEl.style.left);
                    const baseTop = parseFloat(restoredEl.style.top);
                    if (!isNaN(baseLeft)) restoredEl.style.left = Math.round(baseLeft + dxPx) + 'px';
                    if (!isNaN(baseTop)) restoredEl.style.top = Math.round(baseTop + dyPx) + 'px';
                }
            } catch (posErr) {}
        }

        parent.appendChild(restoredEl);

        if (typeof window.makeDraggable === 'function') window.makeDraggable(restoredEl);
        else if (typeof makeDraggable === 'function') makeDraggable(restoredEl);
        if (typeof window.bindDrag === 'function') window.bindDrag(restoredEl);
        else if (typeof bindDrag === 'function') bindDrag(restoredEl);

        if (restoredEl.classList.contains('callout-wrap')) {
            const innerEl = restoredEl.querySelector('.callout-item') || restoredEl;
            const mkBtn = (cls, title, css, svg) => {
                const d = document.createElement('div');
                d.className = cls;
                d.title = title;
                d.style.cssText = css;
                d.innerHTML = svg;
                return d;
            };
            if (!restoredEl.querySelector('.callout-select-border')) {
                const sb = document.createElement('div');
                sb.className = 'callout-select-border';
                sb.style.cssText = 'position:absolute; top:0; left:0; right:0; bottom:0; border:2px dashed #00d2ff; pointer-events:none; display:none;';
                restoredEl.insertBefore(sb, innerEl);
            }
            if (!restoredEl.querySelector('.callout-controls.cbtn-del')) {
                restoredEl.appendChild(mkBtn('callout-controls cbtn-del', 'Sil', 'position:absolute; bottom:-8px; left:-8px; cursor:pointer; z-index:100; display:none;', '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>'));
            }
            if (!restoredEl.querySelector('.callout-resizer')) {
                restoredEl.appendChild(mkBtn('callout-resizer', 'Boyutlandır', 'position:absolute; bottom:-8px; right:-8px; cursor:nwse-resize; z-index:10; display:none;', '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M21 15v6h-6M3 9V3h6M21 21l-7-7M3 3l7 7"></path></svg>'));
            }
            if (!restoredEl.querySelector('.callout-rotator')) {
                restoredEl.appendChild(mkBtn('callout-rotator', 'Döndür', 'position:absolute; top:-28px; left:50%; transform:translateX(-50%); cursor:grab; display:none; z-index:100;', '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.22-10.27l-5.3 5.3"></path></svg>'));
            }
            if (!restoredEl.querySelector('.callout-lock-btn')) {
                restoredEl.appendChild(mkBtn('callout-lock-btn', 'Kilitle', 'position:absolute; top:-8px; right:-8px; cursor:pointer; display:flex; z-index:100;', '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:block; pointer-events:none; flex-shrink:0;"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>'));
            }
            if (typeof window.rebindSVGCallout === 'function') window.rebindSVGCallout(restoredEl);
            if (restoredEl.classList.contains('dynamic-callout-wrap') && window.DynamicCallout) {
                if (typeof window.DynamicCallout.applyCardVisuals === 'function') window.DynamicCallout.applyCardVisuals(restoredEl);
                if (typeof window.DynamicCallout.renderLeader === 'function') window.DynamicCallout.renderLeader(restoredEl);
            }
        } else if (restoredEl.classList.contains('co-neon-block') && typeof window.rebindNeonCallout === 'function') {
            window.rebindNeonCallout(restoredEl);
        }

        const isText2D = restoredEl.classList.contains('custom-text-el') || restoredEl.classList.contains('custom-text-box') ||
                         restoredEl.classList.contains('neon-text-el') || restoredEl.classList.contains('editable-text') ||
                         restoredEl.classList.contains('added-text');
        if (isText2D) {
            if (el.warpCurve || el.warpTaper || el.warpSkew) {
                restoredEl.dataset.warpCurve = String(el.warpCurve || 0);
                restoredEl.dataset.warpTaper = String(el.warpTaper || 0);
                restoredEl.dataset.warpSkew = String(el.warpSkew || 0);
                restoredEl.dataset.warpShape = el.warpShape || 'arch';
            }
            const rScaleX = (el.scaleX !== undefined ? el.scaleX : 1.0) / (snap.origScaleX || 1.0);
            const rScaleY = (el.scaleY !== undefined ? el.scaleY : 1.0) / (snap.origScaleY || 1.0);
            if ((Math.abs(rScaleX - 1) > 0.02 || Math.abs(rScaleY - 1) > 0.02) &&
                typeof window.isStretchableFreeText === 'function' && window.isStretchableFreeText(restoredEl)) {
                const baseSx = parseFloat(restoredEl.dataset.scaleX || restoredEl.dataset.scale || '1') || 1;
                const baseSy = parseFloat(restoredEl.dataset.scaleY || restoredEl.dataset.scale || '1') || 1;
                restoredEl.dataset.scaleX = String(+(baseSx * rScaleX).toFixed(4));
                restoredEl.dataset.scaleY = String(+(baseSy * rScaleY).toFixed(4));
                if (typeof window.syncElementTransform === 'function') window.syncElementTransform(restoredEl);
            }
            if (typeof window.enableInlineEdit === 'function') window.enableInlineEdit(restoredEl);
            if (typeof window.addTextHandles === 'function') window.addTextHandles(restoredEl);
            if ((restoredEl.dataset.freeMeshRel || restoredEl.dataset.freeQuadRel) && restoredEl.dataset.textWarpActive === 'true' && window.TextFreeCorner && typeof window.TextFreeCorner.refreshFromElement === 'function') {
                window.TextFreeCorner.refreshFromElement(restoredEl);
            } else if ((restoredEl.dataset.textWarpActive === 'true' || el.warpCurve || el.warpTaper || el.warpSkew) && window.TextProTools && typeof window.TextProTools.refreshElement === 'function') {
                window.TextProTools.refreshElement(restoredEl);
            }
        }

        delete3DElement(el.id, true);
        if (elements.length === 0) {
            closeStudio();
        } else {
            setSelected(false, { silent: true });
            const panel = document.getElementById('threeDStudioPanel');
            if (panel) panel.style.display = 'none';
            document.body.classList.remove('three-d-panel-open');
        }

        // Geri yüklenen 2D ögeyi tuvalde aktif seçili yap
        if (restoredEl.classList.contains('callout-wrap')) {
            const innerCallout = restoredEl.querySelector('.callout-item') || restoredEl;
            if (typeof window.selectCalloutEl === 'function') window.selectCalloutEl(innerCallout, false);
            restoredEl.classList.add('el-selected');
            ['.callout-controls', '.callout-resizer', '.callout-rotator', '.callout-lock-btn', '.callout-handle-width', '.callout-handle-length'].forEach(sel => {
                const n = restoredEl.querySelector(sel);
                if (n) n.style.display = 'flex';
            });
            const sb = restoredEl.querySelector('.callout-select-border');
            if (sb) sb.style.display = 'block';
        } else if (typeof window.selectElement === 'function') {
            window.selectElement(restoredEl, false, true, false);
        }
        window.selectedEl = restoredEl;
        if (window.DockContextManager && typeof window.DockContextManager.onElementSelected === 'function') {
            window.DockContextManager.onElementSelected(restoredEl);
        }

        if (typeof window.renderLayers === 'function') window.renderLayers();
        if (typeof window.recordHistory === 'function') window.recordHistory("3D Öge 2D'ye Döndürüldü", true);
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        if (typeof window.showToast === 'function') {
            window.showToast("Öge 2D haline geri döndürüldü.", 'success');
        }
        return restoredEl;
    }

    /**
     * 15.0 Tuvale Yeni 3D Metin Ekleme
     */
    async function add3DText(text = '3D METİN', options = {}) {
        const count = elements.length + 1;
        const textVal = (text && text !== '3D METİN') ? text : (elements.length > 0 ? ('3D METİN ' + count) : '3D METİN');
        const nameVal = options.name || ('3D Metin ' + count);
        return await add3DElementFromData(Object.assign({
            elementType: 'text',
            name: nameVal,
            text: textVal,
            textSize: 36,
            depth: 16,
            shadowOpacity: options.shadowOpacity !== undefined ? options.shadowOpacity : 0.35,
            showPanel: options.showPanel !== undefined ? options.showPanel : false
        }, options));
    }

    /**
     * 15.1 Doğrudan Veri / Vektörden Yeni 3D Öge Ekleme (Data-driven 3D Addition)
     * İkon kütüphanesinden veya rozetlerden tıklandığında anında 3D sahneye yeni bir öge ekler.
     */
    async function add3DElementFromData(options = {}) {
        const existingPanel = document.getElementById('threeDStudioPanel');
        const isPanelCurrentlyOpen = !!(existingPanel && existingPanel.style.display !== 'none');
        const shouldShowPanel = (options.showPanel !== undefined) ? !!options.showPanel : false;
        await openStudio(true, false, shouldShowPanel);

        const count = elements.length + 1;
        const rawSvg = options.svg || options.rawSvg || null;
        const itemName = options.name || options.title || options.itemName || ('3D Öge ' + count);
        const isPin = !!options.isPin;
        const isArrow = !!options.isArrow;
        const isPureIcon = !!(options.isIcon || (options.catTitle && options.catTitle.includes('ikon')) || (options.name && options.name.includes('İkon')));
        let elemType = options.elementType;
        if (!elemType) {
            if (rawSvg && rawSvg.includes('<svg') && !isPin && (!isArrow || options.isCallout)) elemType = 'element_3d';
            else if (isPin) elemType = 'pin';
            else if (isArrow) elemType = 'arrow';
            else elemType = 'text';
        }

        // Çok renkli zengin illüstrasyon / vektör tespiti
        let isMultiColorSvg = false;
        if (rawSvg) {
            try {
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = rawSvg;
                const distinctFills = new Set();
                tempDiv.querySelectorAll('*').forEach(n => {
                    const f = (n.getAttribute('fill') || '').trim().toLowerCase();
                    const s = (n.getAttribute('stroke') || '').trim().toLowerCase();
                    if (f && f !== 'none' && f !== 'transparent' && f !== '#fff' && f !== '#ffffff' && f !== 'white' && f !== 'currentcolor' && !f.startsWith('url(')) {
                        distinctFills.add(f);
                    }
                    if (s && s !== 'none' && s !== 'transparent' && s !== '#fff' && s !== '#ffffff' && s !== 'white' && s !== 'currentcolor' && !s.startsWith('url(')) {
                        distinctFills.add(s);
                    }
                });
                if (distinctFills.size >= 2) isMultiColorSvg = true;
            } catch(e){}
        }

        // Renk Çıkarımı
        let primaryColor = options.frontColor || options.color || '';
        let bgCol = options.badgeBgColor || options.bgColor || '';

        if (!primaryColor && rawSvg) {
            try {
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = rawSvg;
                const stop = tempDiv.querySelector('stop');
                if (stop && stop.getAttribute('stop-color')) {
                    primaryColor = stop.getAttribute('stop-color');
                } else if (!isMultiColorSvg) {
                    const fillEl = tempDiv.querySelector('[fill]:not([fill="none"]):not([fill^="url"]):not([fill="white"]):not([fill="#fff"]):not([fill="#ffffff"]):not([fill="currentColor"])');
                    if (fillEl) primaryColor = fillEl.getAttribute('fill');
                } else {
                    primaryColor = '#38bdf8';
                }
            } catch(e){}
        }
        if (!primaryColor && isPureIcon) {
            primaryColor = '#f8fafc';
        } else {
            primaryColor = safeHexColor(primaryColor, '#38bdf8');
        }

        const isDefaultBg = !bgCol || bgCol === '#0f172a' || bgCol === '#0d1b2e' || bgCol === '#0a0e27' || bgCol === '#162035' || bgCol === '#1a2744';
        if (isDefaultBg) {
            let isDarkIcon = false;
            try {
                const c = new THREE.Color(primaryColor);
                if ((0.299 * c.r + 0.587 * c.g + 0.114 * c.b) < 0.45) isDarkIcon = true;
            } catch(e){}
            bgCol = isDarkIcon ? '#ffffff' : '#0f172a';
        } else {
            bgCol = safeHexColor(bgCol, '#ffffff');
        }

        // Metin Çıkarımı
        const text = (options.text !== undefined) ? options.text : (elemType === 'text' ? itemName : '');
        const subtext = (options.subtext !== undefined) ? options.subtext : (options.badgeSubtext || '');

        // Staggered konumlandırma (yeni ögeler önceki ögelerin tam üzerine binmez)
        const offsets = [
            { x: 0, y: 0 },
            { x: 75, y: -50 },
            { x: -75, y: 50 },
            { x: 130, y: 30 },
            { x: -120, y: -60 },
            { x: 50, y: 90 },
            { x: -60, y: -80 }
        ];
        const step = elements.length % offsets.length;
        let initX = options.posX;
        let initY = options.posY;
        if (initX === undefined || initY === undefined) {
            const currentActive = getActiveElement();
            if (currentActive && elements.length > 0) {
                const offsetX = (elements.length % 2 === 1) ? 140 : -140;
                initX = (currentActive.posX || 0) + offsetX;
                initY = (currentActive.posY || 0);
            } else if (elements.length > 0) {
                initX = offsets[step].x;
                initY = offsets[step].y;
            } else {
                initX = 0;
                initY = 0;
            }
        }

        let orientation = options.orientation || 'standing';
        let planePitch = options.planePitch !== undefined ? options.planePitch : (state && typeof state.planePitch === 'number' ? state.planePitch : 0);
        let planeYaw = options.planeYaw !== undefined ? options.planeYaw : (state && typeof state.planeYaw === 'number' ? state.planeYaw : 0);
        let planeRoll = options.planeRoll !== undefined ? options.planeRoll : (state && typeof state.planeRoll === 'number' ? state.planeRoll : 0);
        let planeScale = (options.planeScale !== undefined && options.planeScale !== null) ? options.planeScale : 1.0;
        let planeLocalRot = options.planeLocalRot !== undefined ? options.planeLocalRot : 0;

        // Sahnede önceden eklenmiş varsayılan öge varsa durumunu normal ögeye çevir (asla silme!)
        const autoDefIdx = elements.findIndex(e => e.isAutoDefault);
        if (autoDefIdx !== -1) {
            elements[autoDefIdx].isAutoDefault = false;
        }

        let cachedSilhouette = options.cachedSilhouette || null;
        let isSilhouette = !!(options.isExactSilhouette || (cachedSilhouette && cachedSilhouette.shape));
        let shapeMode = options.shapeMode || (elemType === 'badge_card' ? 'card' : (isPureIcon ? 'silhouette' : 'auto'));
        const hasSvgText = !!(rawSvg && /<text\b/i.test(rawSvg));

        if (elemType === 'element_3d' && rawSvg) {
            if (hasSvgText && !options.shapeMode) {
                if (shapeMode === 'auto') {
                    const svgDims = parseSvgDimensions(rawSvg);
                    const hasSvgCircle = !!(rawSvg && (/<circle\b/i.test(rawSvg) || /r="[\d.]+"/i.test(rawSvg)));
                    const isCircleBadge = options.isRound || (hasSvgCircle && Math.abs(svgDims.vbW - svgDims.vbH) <= 25);
                    shapeMode = isCircleBadge ? 'coin' : 'card';
                }
            } else if (shapeMode !== 'coin' && shapeMode !== 'card') {
                if (cachedSilhouette && cachedSilhouette.shape && typeof cachedSilhouette.shape.extractPoints === 'function') {
                    isSilhouette = true;
                    shapeMode = 'silhouette';
                } else {
                    try {
                        const svgDims = parseSvgDimensions(rawSvg);
                        cachedSilhouette = await extractSvgSilhouetteShape(rawSvg, svgDims.targetW, svgDims.targetH, {
                            forceSilhouette: true
                        });
                        if (cachedSilhouette && cachedSilhouette.shape && typeof cachedSilhouette.shape.extractPoints === 'function') {
                            isSilhouette = true;
                            shapeMode = 'silhouette';
                        } else if (isPureIcon || options.shapeMode === 'silhouette') {
                            isSilhouette = true;
                            shapeMode = 'silhouette';
                        } else if (shapeMode === 'auto') {
                            const hasSvgCircle = !!(rawSvg && (/<circle\b/i.test(rawSvg) || /r="[\d.]+"/i.test(rawSvg)));
                            const isCircleBadge = options.isRound || (hasSvgCircle && Math.abs(svgDims.vbW - svgDims.vbH) <= 25);
                            shapeMode = (Math.abs(svgDims.targetW - svgDims.targetH) > 10) ? 'card' : (isCircleBadge ? 'coin' : 'card');
                        }
                    } catch(e) {
                        console.warn('[ThreeDEngine] Silüet analizi hatası:', e);
                        if (isPureIcon || options.shapeMode === 'silhouette') {
                            isSilhouette = true;
                            shapeMode = 'silhouette';
                        }
                    }
                }
            }
        }

        let isDarkPrimary = false;
        try {
            const tc = new THREE.Color(primaryColor);
            if ((0.299 * tc.r + 0.587 * tc.g + 0.114 * tc.b) < 0.35) isDarkPrimary = true;
        } catch(e){}

        const solidAddInfo = (elemType === 'element_3d' && rawSvg && window.ThreeDBadgeSolid && typeof window.ThreeDBadgeSolid.analyzeAndTightenSvg === 'function')
            ? window.ThreeDBadgeSolid.analyzeAndTightenSvg(rawSvg, {
                shapeMode: shapeMode,
                isEstate: !!options.estateItemId,
                isFence: !!options.isFence,
                isShape: !!options.isShape
            })
            : null;

        let initialSideColor = options.sideColor;
        if (!initialSideColor) {
            if (options.isShape) {
                initialSideColor = autoGenerateSideColor(primaryColor);
            } else if (solidAddInfo && solidAddInfo.dominantSideColor) {
                initialSideColor = solidAddInfo.dominantSideColor;
            } else if (isMultiColorSvg) {
                initialSideColor = '#1e293b';
            } else if (isSilhouette) {
                initialSideColor = (primaryColor === '#ffffff' || primaryColor === '#f8fafc') ? '#0284c7' : autoGenerateSideColor(primaryColor);
            } else if (bgCol === '#ffffff' || primaryColor === '#000000' || isDarkPrimary) {
                initialSideColor = '#cbd5e1';
            } else {
                initialSideColor = autoGenerateSideColor(bgCol || primaryColor);
            }
        }

        const newEl = createDefaultElement({
            name: itemName,
            sourceItemName: itemName,
            sourceSvg: (elemType === 'element_3d' && rawSvg) ? rawSvg : (options.sourceSvg || null),
            sourceSvgOriginal: (elemType === 'element_3d' && rawSvg) ? rawSvg : (options.sourceSvgOriginal || options.sourceSvg || null),
            isMultiColorSvg: isMultiColorSvg,
            selectedIconId: options.selectedIconId !== undefined ? options.selectedIconId : (elemType === 'badge_card' ? 'none' : 'ev-14'),
            elementType: elemType,
            shapeMode: shapeMode,
            cachedSilhouette: cachedSilhouette,
            isExactSilhouette: isSilhouette,
            text: text,
            badgeSubtext: subtext,
            _userHasChangedText: false,
            show3DText: (options.show3DText !== undefined) ? !!options.show3DText : (elemType === 'badge_card' || elemType === 'text' ? false : (!!(text || subtext))),
            text3DOffset: options.text3DOffset !== undefined ? options.text3DOffset : -25,
            text3DXOffset: options.text3DXOffset !== undefined ? options.text3DXOffset : 0,
            text3DSize: options.text3DSize !== undefined ? options.text3DSize : 22,
            text3DDepth: options.text3DDepth !== undefined ? options.text3DDepth : 8,
            text3DColor: options.text3DColor || primaryColor || '#ffffff',
            text3DMode: options.text3DMode || 'together',
            text3DPitch: options.text3DPitch !== undefined ? options.text3DPitch : 0,
            text3DYaw: options.text3DYaw !== undefined ? options.text3DYaw : 0,
            text3DRoll: options.text3DRoll !== undefined ? options.text3DRoll : 0,
            frontColor: primaryColor,
            badgeBgColor: bgCol,
            sideColor: initialSideColor,
            isRound: (shapeMode === 'coin'),
            depth: options.depth !== undefined ? options.depth : 20,
            bevelEnabled: options.bevelEnabled !== undefined ? !!options.bevelEnabled : true,
            bevelThickness: options.bevelThickness !== undefined ? options.bevelThickness : 2,
            bevelSize: options.bevelSize !== undefined ? options.bevelSize : 1.5,
            roughness: options.roughness !== undefined ? options.roughness : (elemType === 'element_3d' ? 0.42 : 0.35),
            metalness: options.metalness !== undefined ? options.metalness : (elemType === 'element_3d' ? 0.12 : 0.40),
            shadowOpacity: options.shadowOpacity !== undefined ? options.shadowOpacity : (elemType === 'text' ? 0.35 : 0.20),
            orientation: orientation,
            planePitch: planePitch,
            planeYaw: planeYaw,
            planeRoll: planeRoll,
            planeLocalRot: planeLocalRot,
            itemPitch: options.itemPitch !== undefined ? options.itemPitch : 0,
            itemRoll: options.itemRoll !== undefined ? options.itemRoll : 0,
            posX: initX,
            posY: initY,
            posZ: options.posZ !== undefined ? options.posZ : 0,
            planeScale: planeScale,
            scaleX: options.scaleX !== undefined ? options.scaleX : 1.0,
            scaleY: options.scaleY !== undefined ? options.scaleY : 1.0,
            scaleZ: options.scaleZ !== undefined ? options.scaleZ : 1.0,
            estateItemId: options.estateItemId || null,
            isBaseAligned: options.isBaseAligned !== undefined ? !!options.isBaseAligned : false,
            isFence: options.isFence !== undefined ? !!options.isFence : false,
            wrap3DShape: options.wrap3DShape || 'none',
            wrap3DDepthSplit: !!options.wrap3DDepthSplit,
            wrap3DShowCarrier: options.wrap3DShowCarrier !== undefined ? !!options.wrap3DShowCarrier : true,
            wrap3DRadius: options.wrap3DRadius !== undefined ? options.wrap3DRadius : 95,
            wrap3DEllipseZ: options.wrap3DEllipseZ !== undefined ? options.wrap3DEllipseZ : (options.wrap3DShape === 'mask' ? 0.72 : 1.0),
            wrap3DOffset: options.wrap3DOffset !== undefined ? options.wrap3DOffset : 4,
            wrap3DRepeat: options.wrap3DRepeat !== undefined ? options.wrap3DRepeat : 2,
            wrap3DRingY: options.wrap3DRingY !== undefined ? options.wrap3DRingY : 0,
            wrap3DDepthShade: options.wrap3DDepthShade !== undefined ? options.wrap3DDepthShade : 75,
            wrap3DCarrierColor: options.wrap3DCarrierColor || '#1e293b',
            visible: true
        });

        initElementThreeObjects(newEl);
        elements.push(newEl);
        setActiveElement(newEl);
        recreateContentMeshes(newEl);
        clampElementsToViewport([newEl], { silent: true });
        syncControlsUI();
        update3DLayersOrder();
        state.gizmoActive = true;
        if (window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive()) {
            if (typeof window.ForegroundMask.finishSelection === 'function') {
                window.ForegroundMask.finishSelection();
            }
        }
        setSelected(true, { silent: true, openPanel: shouldShowPanel });
        if (!shouldShowPanel) {
            const p = document.getElementById('threeDStudioPanel');
            if (p) {
                p.style.display = 'none';
                document.body.classList.remove('three-d-panel-open');
            }
        }
        updateDock3DControlsState();

        // 🌟 İlk kareyi anında senkron olarak tuvale boya (0ms gecikme garantisi)
        if (renderer && scene && camera) {
            try {
                renderSceneToCanvases();
            } catch (e) {}
        }
        requestRender();

        if (typeof window.renderLayers === 'function') window.renderLayers();
        if (typeof window.recordHistory === 'function') window.recordHistory('Yeni 3D Öge Eklendi', true);
        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();

        if (typeof window.showToast === 'function') {
            const toastIcon = isPin ? '📍' : (isArrow ? '🏹' : (elemType === 'element_3d' ? '✨' : '🧊'));
            window.showToast(`${toastIcon} "${itemName}" 3D sahneye eklendi! (Tuvalde toplam ${elements.length} adet 3D öge)`, 'success');
        }
        return newEl;
    }

    /**
     * 15.2 Emlak ve Mimari 3D Öge Ekleme (Estate 3D Addition)
     */
    async function add3DEstateElement(item, customOpts = {}) {
        if (!item) return null;
        await openStudio(true, false, customOpts.showPanel === true);

        const isFenceItem = item.category === 'fences' || (item.tags && item.tags.includes('çit')) || !!customOpts.isFence;

        // Binalar, evler ve peyzaj ögeleri için gerçekçi mimari 3D derinlik:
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

        // Binalar ve evler için silüeti önceden çıkar (ilk anda bile masif 3D kütle olarak render edilir)
        if (!isFenceItem && item.svg && typeof extractSvgSilhouetteShape === 'function') {
            try {
                const preRes = await extractSvgSilhouetteShape(item.svg, 220, 220, { forceSilhouette: true });
                if (preRes && preRes.shape) {
                    opts.cachedSilhouette = preRes;
                    opts.isExactSilhouette = true;
                }
            } catch(e) {}
        }

        const newEl = await add3DElementFromData(opts);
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
            updateContentTransform(newEl);
            syncControlsUI();
            requestRender();
        }
        return newEl;
    }

    /**
     * 15.3 Seçili 3D Ögeye Emlak / Çit Stili Uygulama
     */
    async function setElementEstateStyle(styleIdOrItem) {
        let item = null;
        if (typeof styleIdOrItem === 'string') {
            if (window.Estate3DLibrary && typeof window.Estate3DLibrary.getItemById === 'function') {
                item = window.Estate3DLibrary.getItemById(styleIdOrItem);
            }
        } else if (styleIdOrItem && typeof styleIdOrItem === 'object') {
            item = styleIdOrItem;
        }
        if (!item) return null;

        const activeEl = getActiveElement();
        let targetEls = [];
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            const sel = window.ThreeDGrouping.getSelected3DElements();
            if (sel && sel.length > 0) targetEls = sel.slice();
        }
        if (targetEls.length === 0 && activeEl) {
            targetEls = [activeEl];
        }

        if (targetEls.length === 0) {
            return await add3DEstateElement(item);
        }

        const isFenceItem = item.category === 'fences' || (item.tags && item.tags.includes('çit'));
        let preSilhouette = null;
        if (!isFenceItem && item.svg && typeof extractSvgSilhouetteShape === 'function') {
            try {
                preSilhouette = await extractSvgSilhouetteShape(item.svg, 220, 220, { forceSilhouette: true });
            } catch(e) {}
        }

        let itemDepth = item.depth;
        if (!itemDepth) {
            if (isFenceItem) itemDepth = 8;
            else if (item.category === 'buildings') itemDepth = 65;
            else if (item.category === 'landscape') itemDepth = 20;
            else itemDepth = 30;
        }

        for (let el of targetEls) {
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
                } catch(e) {}
            }

            recreateContentMeshes(el);
            updateContentTransform(el);
        }

        syncActiveElementFromState();
        syncControlsUI();
        requestRender();

        if (typeof window.recordHistory === 'function') window.recordHistory('Emlak Stili Değiştirildi', true);
        if (typeof window.renderLayers === 'function') window.renderLayers();
        return targetEls[0];
    }

    /**
     * 15.4 Çizilen 2D Çizgi / Çokgen Sınırını Tabanı Çizgiye Oturan 3D Çit / Duvara Dönüştürme
     */
    async function convertLineTo3DFence(targetOrPoints, styleId = 'fence_panel_green') {
        let pts = [];
        let domElement = null;
        let isPolygonType = false;

        // 1. Hedef nesneden veya parametreden 2D noktaları ayıkla
        if (Array.isArray(targetOrPoints)) {
            pts = targetOrPoints.slice();
            isPolygonType = pts.length >= 3;
        } else if (targetOrPoints) {
            domElement = (targetOrPoints.nodeType === 1) ? targetOrPoints : null;
            if (domElement) {
                // Wrapper elemente ulaş
                const drawEl = domElement.closest ? 
                    (domElement.closest('.editable-draw, .cvi-item, [data-path-id], [data-path-index]') || domElement) : domElement;

                // A) drawPaths üzerinden orijinal çizim koordinatlarını ara
                if (typeof drawPaths !== 'undefined' && Array.isArray(drawPaths)) {
                    let pObj = drawPaths.find(p => 
                        p.el === drawEl || 
                        p.el === domElement || 
                        (p.el && (p.el.contains(domElement) || domElement.contains(p.el))) ||
                        (p.id && (drawEl.dataset && drawEl.dataset.pathId === p.id || domElement.dataset && domElement.dataset.pathId === p.id))
                    );
                    if (!pObj && drawEl.dataset && drawEl.dataset.pathIndex !== undefined) {
                        const idx = parseInt(drawEl.dataset.pathIndex, 10);
                        if (!isNaN(idx) && drawPaths[idx]) pObj = drawPaths[idx];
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

                // B) dataset.polygonPoints kontrolü
                if (pts.length < 2 && drawEl.dataset && drawEl.dataset.polygonPoints) {
                    try {
                        const parsed = JSON.parse(drawEl.dataset.polygonPoints);
                        if (Array.isArray(parsed) && parsed.length >= 2) {
                            const baseL = parseFloat(drawEl.dataset.baseLeft || drawEl.style.left) || 0;
                            const baseT = parseFloat(drawEl.dataset.baseTop || drawEl.style.top) || 0;
                            pts = parsed.map(p => ({ x: baseL + p.x, y: baseT + p.y }));
                            isPolygonType = true;
                        }
                    } catch(e) {}
                }

                // C) SVG içindeki etiketlerden koordinat çıkarımı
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

                // D) Global polygonPoints kontrolü
                if (pts.length < 2 && typeof polygonPoints !== 'undefined' && Array.isArray(polygonPoints) && polygonPoints.length >= 2) {
                    pts = polygonPoints.map(p => ({ x: p.x, y: p.y }));
                    isPolygonType = true;
                }

                domElement = drawEl;
            }
        }

        // 2. Güvenlik ve Varsayılan Noktalar
        if (!pts || pts.length < 2) {
            const container = document.getElementById('canvas-container');
            const cw = container ? container.offsetWidth : 1200;
            const ch = container ? container.offsetHeight : 800;
            pts = [
                { x: cw / 2 - 150, y: ch / 2 },
                { x: cw / 2 + 150, y: ch / 2 }
            ];
        }

        // Çokgen kapalı mı kontrolü: Eğer ilk ve son nokta çakışıyorsa son noktayı ayıkla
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

        await openStudio(true, false, false);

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

        // 🌟 1. WebGL Tuval ve Kamera En-Boy Oranını Container ile Kesin Olarak Senkronize Et (Açı Bozulmasını Önler)
        if (canvasEl && (canvasEl.width !== cWidth || canvasEl.height !== cHeight)) {
            canvasEl.width = cWidth;
            canvasEl.height = cHeight;
        }
        if (renderer) {
            renderer.setSize(cWidth, cHeight, false);
        }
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

        // 3. 2D Çizim Koordinatlarını Doğrudan 3D Z=0 Kamera İzdüşüm Düzlemine 1:1 Aktarma
        const ground3DPoints = pts.map(pt => ({
            x: (pt.x - cWidth / 2) * unitsPerPixelX,
            y: -(pt.y - cHeight / 2) * unitsPerPixelY
        }));

        if (ground3DPoints.length < 2) return null;

        // 4. Çizimin / Parselin Boyutunu ve Orantılı Çit Ölçeğini Hesaplama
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

        // 🌟 GERÇEKÇİ ÇİT ÖLÇEĞİ:
        // Dron fotoğraflarında parsel uzaktan görünür. Çit yüksekliği parsel boyutunun yaklaşık %2.5 - %3'ü olmalıdır.
        // Asgari 16px, azami 26px sınırıyla devasa duvar etkisi kesinlikle önlenir.
        const targetFenceHeightPx = Math.max(16, Math.min(26, drawDiagonalPx * 0.028));
        const targetHeight3D = targetFenceHeightPx * unitsPerPixelY;

        const baseMeshHeight = 110; // 3D silüet taban yüksekliği
        const baseMeshWidth = 220;  // 3D silüet taban genişliği (2:1 en-boy oranı)
        const desiredScaleY = Math.max(0.04, Math.min(0.35, targetHeight3D / baseMeshHeight));

        // 5. Kenarlar ve Modüler Çit Panelleri Hesaplama
        const isClosed = isPolygonType && ground3DPoints.length >= 3;
        const numEdges = isClosed ? ground3DPoints.length : (ground3DPoints.length - 1);
        const segments = [];

        for (let i = 0; i < numEdges; i++) {
            let p1 = ground3DPoints[i];
            let p2 = ground3DPoints[(i + 1) % ground3DPoints.length];
            let dx = p2.x - p1.x;
            let dy = p2.y - p1.y;
            let segLen = Math.hypot(dx, dy);
            if (segLen < 4) continue;

            // 🎯 YÖN HİZALAMA: Çit daima gökyüzüne / yukarıya doğru yükselsin (asla toprağın içine ters bakmasın)
            // Three.js koordinatında +Y yukarıdır. Segment soldan sağa akarsa (+X) normal yukarı bakar.
            if (dx < 0 || (Math.abs(dx) < 0.001 && dy < 0)) {
                const tmp = p1; p1 = p2; p2 = tmp;
                dx = -dx;
                dy = -dy;
            }

            const angleRad = Math.atan2(dy, dx);
            const angleDeg = THREE.MathUtils.radToDeg(angleRad);

            // 🌟 KULLANICI KURALI: "bir parça için max 3 parça olsun"
            // Çizilen kenar uzunluğuna göre 1, 2 veya azami 3 panel oluşturulur.
            const naturalPanelWidth3D = baseMeshWidth * desiredScaleY * 2.5;
            const panelCount = Math.min(3, Math.max(1, Math.round(segLen / Math.max(60, naturalPanelWidth3D))));
            const stepX = dx / panelCount;
            const stepY = dy / panelCount;
            const subLen = segLen / panelCount;

            // X ölçeği subLen uzunluğunu uç uca tam kaplayacak şekilde hesaplanır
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

        // 6. 3D Sahneye Çit Ögelerini Ekle
        const createdElements = [];
        const fenceGroupId = 'grp_fence_' + Date.now();

        for (let s of segments) {
            const el = await add3DEstateElement(item, {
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
                depth: 3,             // Gerçekçi ince tel çit kalınlığı
                bevelEnabled: false   // Tel çitlerde pah olmaz, düz ve net şeffaf kalır
            });
            if (el) {
                el.groupId = fenceGroupId;
                el.isFenceGroup = true;
                createdElements.push(el);
            }
        }

        // 6. Eski 2D Çizimi Kaldır
        if (domElement) {
            if (domElement.parentNode) domElement.remove();
            if (typeof drawPaths !== 'undefined' && Array.isArray(drawPaths)) {
                const idx = drawPaths.findIndex(p => p.el === domElement || (p.id && domElement.dataset && domElement.dataset.pathId === p.id));
                if (idx > -1) drawPaths.splice(idx, 1);
            }
            if (typeof redrawAll === 'function') redrawAll();
            if (typeof renderLayers === 'function') renderLayers();
        }

        // 7. Oluşturulan Çitleri Seç ve Grupla
        if (createdElements.length > 0) {
            state.groupEditMode = 'all'; // Birlikte düzenle modu varsayılan aktif
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.setSelected3DElements === 'function') {
                window.ThreeDGrouping.setSelected3DElements(createdElements);
            }
            const midIdx = Math.floor(createdElements.length / 2);
            setActiveElement(createdElements[midIdx]);
            syncControlsUI();
            requestRender();
            if (typeof window.showToast === 'function') {
                window.showToast(`${createdElements.length} adet 3D çit paneli birleşik olarak yerleştirildi!`, 'info');
            }
        }

        return createdElements;
    }

    /**
     * 15.5 Harici 3D GLB / GLTF Dosyası İçe Aktarma
     */
    async function loadGLBFile(file) {
        if (!file) return;

        if (window.SecurityGuard && typeof window.SecurityGuard.validate3DFile === 'function') {
            const check = window.SecurityGuard.validate3DFile(file);
            if (!check.valid) {
                if (typeof window.showToast === 'function') window.showToast(check.error, 'error');
                else if (typeof window.showAppToast === 'function') window.showAppToast(check.error, 'error');
                else alert(check.error);
                return;
            }
        }

        await openStudio(true, false, false);

        if (!window.THREE) {
            await loadThreeLibraries();
        }

        if (!THREE.GLTFLoader) {
            try {
                await loadScript('./assets/vendor/GLTFLoader.js');
            } catch(e) {
                try {
                    await loadScript('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js');
                } catch(err2) {
                    console.error('[ThreeDEngine] GLTFLoader yüklenemedi:', err2);
                    if (window.showToast) window.showToast('GLTFLoader yüklenemedi!', 'error');
                    return;
                }
            }
        }

        if (!THREE.DRACOLoader) {
            try {
                await loadScript('./assets/vendor/DRACOLoader.js');
            } catch (err) {
                try {
                    await loadScript('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/DRACOLoader.js');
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

                // 1. Model içindeki tüm mesh'lerde gölge ve PBR materyal ayarlarını optimize et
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

                // 2. Ham model matrislerini sıfırla ve sınırları yalnızca gerçek mesh'ler üzerinden ölç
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

                // 3. Orantılı 3D hedef boyutlandırma (sahneye ideal 220px uyum)
                const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
                const targetSize = 220;
                const autoScale = (maxDim > 0 && isFinite(maxDim)) ? (targetSize / maxDim) : 1.0;
                rootModel.scale.set(autoScale, autoScale, autoScale);
                rootModel.updateMatrixWorld(true);

                // 4. Ölçeklendirilmiş modelin gerçek mesh merkezini (centroid) hesapla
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

                // 5. 🎯 KUSURSUZ GEOMETRİK MERKEZLEME (Centroid Centering):
                if (isFinite(scaledCenter.x) && isFinite(scaledCenter.y) && isFinite(scaledCenter.z)) {
                    rootModel.position.x = -scaledCenter.x;
                    rootModel.position.y = -scaledCenter.y;
                    rootModel.position.z = -scaledCenter.z;
                }
                rootModel.updateMatrixWorld(true);

                // 6. Özel Pivot Grubu ile sar (hiyerarşik koruma)
                const modelPivot = new THREE.Group();
                modelPivot.name = 'gltfPivotGroup';
                modelPivot.add(rootModel);

                // Otomatik oluşturulmuş varsayılan öge varsa durumunu normal ögeye çevir (asla silme)
                if (elements.length > 0 && elements[0].isAutoDefault) {
                    elements[0].isAutoDefault = false;
                }

                const cleanName = file.name.replace(/\.[^/.]+$/, "");
                const newEl = createDefaultElement({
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

                initElementThreeObjects(newEl);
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

                updateShadowPlaneGeometry(newEl);

                elements.push(newEl);
                setActiveElement(newEl);
                updateContentTransform(newEl);
                syncControlsUI();
                update3DLayersOrder();
                requestRender();

                if (typeof window.recordHistory === 'function') window.recordHistory('3D Model Yüklendi', true);
                if (typeof window.renderLayers === 'function') window.renderLayers();
            }, (error) => {
                cleanupDraco();
                console.warn('[ThreeDEngine] GLTF çözümleme uyarısı:', error);
                const notifyFn = window.showToast || window.showAppToast;
                if (typeof notifyFn === 'function') notifyFn('3D Model yüklenemedi: ' + (error && error.message ? error.message : 'Uyumsuz veya eksik dosya'), 'warning');
            });
            } catch(syncErr) {
                cleanupDraco();
                console.warn('[ThreeDEngine] GLTF yükleme uyarısı:', syncErr);
                const notifyFn = window.showToast || window.showAppToast;
                if (typeof notifyFn === 'function') notifyFn('3D model dosyası okunamadı veya desteklenmiyor.', 'warning');
            }
        };
        reader.readAsArrayBuffer(file);
    }

    // 🌟 DIŞA AÇILAN API (Public API)
    window.ThreeDEngine = {
        state: state,
        requestRender: requestRender,
        loadLibraries: loadThreeLibraries,
        openStudio: openStudio,
        closeStudio: closeStudio,
        showStudioPanel: showStudioPanel,
        openStudioPanel: showStudioPanel,
        toggleStudioPanel: toggleStudioPanel,
        toggleStudio: toggleStudioPanel,
        isStudioPanelOpen: isStudioPanelOpen,
        applyPreset: applyPreset,
        autoCenter: autoCenterActiveElement,
        getExportContext: getExportContext,
        bakeToCanvas: bakeToCanvas,
        prepareForExport: prepareForExport,
        capture3DScreenshot: (fn) => (window.ThreeDExport ? window.ThreeDExport.capture3DScreenshot(fn) : null),
        delete3DElement: delete3DElement,
        clearAll3D: clearAll3D,
        clearScene: clearAll3D,
        getElements: () => elements,
        hasElements: () => (Array.isArray(elements) && elements.length > 0),
        getCamera: () => camera,
        unprojectPoint: unprojectCanvasPointToWorldZ,
        getElementsScreenBounds: getElementsScreenBounds,
        getActiveElementId: () => activeElementId,
        getActiveElement: getActiveElement,
        setActiveElement: setActiveElement,
        getElementDimensions: getElementEstimatedDimensions,
        selectElement: (id, options = {}) => {
            setActiveElement(id);
            setSelected(true, options);
            updateDock3DControlsState();
        },
        toggleElementLock: (id) => {
            const el = elements.find(e => e && String(e.id) === String(id));
            if (!el) return false;
            el.locked = !el.locked;
            if (el === getActiveElement()) syncStateFromActiveElement();
            if (typeof window.recordHistory === 'function') {
                window.recordHistory(el.locked ? '3D Öge Kilitlendi' : '3D Öge Kilidi Açıldı');
            }
            requestRender();
            return el.locked;
        },
        updatePlaneTransform: updatePlaneTransform,
        updateContentTransform: updateContentTransform,
        setElementPosition: setElementPosition,
        recreateContentMeshes: recreateContentMeshes,
        syncControlsUI: syncControlsUI,
        update3DLayersOrder: update3DLayersOrder,
        resize: resize,
        toggleVisibility: toggleVisibility,
        toggleElementVisibility: toggleElementVisibility,
        resetToDefaults: resetToDefaults,
        centerOnScreen: centerOnScreen,
        clampElementsToViewport: clampElementsToViewport,
        setSelected: setSelected,
        toggleSelection: toggleSelection,
        isSelected: () => !!state.selected,
        getSelected: () => !!state.selected,
        isActive: () => !!state.active,
        onPhotoLockChanged: onPhotoLockChanged,
        updateDockControls: updateDock3DControlsState,
        toggleCornerPin: toggleCornerPinMode,
        toggleGizmo: toggleGizmoMode,
        isGizmoActive: () => !!state.gizmoActive,
        isCornerPinActive: () => !!state.cornerPinActive,
        updateGizmo: updateGizmoPositions,
        updateGizmoPositions: updateGizmoPositions,
        setGizmoScale: (s) => { state.gizmoScale = parseFloat(s) || 1.0; updateGizmoPositions(); syncControlsUI(); },
        setGizmoAutoFit: (af) => { state.gizmoAutoFit = !!af; updateGizmoPositions(); syncControlsUI(); },
        setGizmoDistance: (d) => { state.gizmoDistance = parseInt(d) || 75; updateGizmoPositions(); syncControlsUI(); },
        setGizmoOpacity: (op) => { state.gizmoOpacity = parseFloat(op) || 1.0; updateGizmoPositions(); syncControlsUI(); },
        getCanvas: () => canvasEl,
        isLayerActive: () => (canvasEl && canvasEl.style.display !== 'none'),
        getDataToSave: getDataToSave,
        restoreData: restoreData,
        convert2DBadgeTo3D: convert2DBadgeTo3D,
        revert3DTo2D: revert3DTo2D,
        add3DText: add3DText,
        add3DElementFromData: add3DElementFromData,
        add3DEstateElement: add3DEstateElement,
        setElementEstateStyle: setElementEstateStyle,
        convertLineTo3DFence: convertLineTo3DFence,
        loadGLBFile: loadGLBFile,
        add3DIcon: (svg, name, opts) => add3DElementFromData(Object.assign({ svg: svg, name: name, elementType: 'element_3d' }, opts)),
        openIconPicker: openIconPicker,
        getActiveElement: getActiveElement,
        syncStateFromActiveElement: syncStateFromActiveElement,
        syncActiveElementFromState: syncActiveElementFromState,
        updateElementSelectorUI: updateElementSelectorUI,
        setShapeMode: setElementShapeMode,
        setBadgeBgColor: (c) => {
            state.badgeBgColor = c;
            expandWithGroupTargets(getMultiSelected3DTargets()).forEach(el => {
                el.badgeBgColor = c;
                updateElementColorsFast(el);
            });
            syncControlsUI();
        },
        setBadgeSubtext: (s) => { state.badgeSubtext = s; recreateContentMeshes(); syncControlsUI(); },
        setSelectedIcon: (id) => { state.selectedIconId = id; recreateContentMeshes(); syncControlsUI(); },
        openContextMenu: open3DElementContextMenu,
        checkHit: check3DHit,
        bringElementForward: bring3DElementForward,
        sendElementBackward: send3DElementBackward,
        bringElementToFront: bring3DElementToFront,
        sendElementToBack: send3DElementToBack,
        duplicateElement: duplicate3DElement,
        duplicate3DElement: duplicate3DElement,
        mirrorElement: mirror3DElement,
        deleteElement: delete3DElement,
        delete3DElement: delete3DElement,
        alignElement: align3DElement,
        align3DElement: align3DElement,

        // Canlı Parametre Güncelleyiciler
        setElementType: (t) => { state.elementType = t; recreateContentMeshes(); syncControlsUI(); },
        setText: (t) => { state.text = t; recreateContentMeshes(); },
        setSize: (s) => { state.textSize = parseInt(s) || 36; recreateContentMeshes(); },
        setDepth: (d) => { applyDepthChange(parseInt(d) || 16); },
        setBevel: (b) => { state.bevelEnabled = !!b; recreateContentMeshes(); },
        setFrontColor: (c) => {
            state.frontColor = c;
            if (state.text3DMode !== 'separate') {
                state.text3DColor = c;
            }
            expandWithGroupTargets(getMultiSelected3DTargets()).forEach(el => {
                el.frontColor = c;
                el.customFill = null;
                el._userHasChangedColor = true;
                if (state.text3DMode !== 'separate') {
                    el.text3DColor = c;
                }
                updateElementColorsFast(el, { onlyFront: true });
            });
        },
        setSideColor: (c) => {
            state.sideColor = c;
            expandWithGroupTargets(getMultiSelected3DTargets()).forEach(el => {
                el.sideColor = c;
                el.badgeSideColor = c;
                updateElementColorsFast(el, { onlySide: true });
            });
        },
        setUseGradient: (val) => {
            const b = !!val;
            state.useGradient = b;
            expandWithGroupTargets(getMultiSelected3DTargets()).forEach(el => {
                el.useGradient = b;
                updateElementColorsFast(el);
            });
            syncControlsUI();
            requestRender();
        },
        setPitch: (p) => {
            const v = parseFloat(p) || 0;
            const el = getActiveElement();
            if (isSelfPivotedElement(el)) {
                state.itemPitch = v;
                if (el) el.itemPitch = v;
                updateContentTransform(el);
            } else {
                state.planePitch = v;
                updatePlaneTransform();
            }
            syncControlsUI();
            requestRender();
        },
        setYaw: (y) => {
            const v = parseFloat(y) || 0;
            const el = getActiveElement();
            if (isSelfPivotedElement(el)) {
                state.planeLocalRot = v;
                if (el) el.planeLocalRot = v;
                updateContentTransform(el);
            } else {
                state.planeYaw = v;
                updatePlaneTransform();
            }
            syncControlsUI();
            requestRender();
        },
        setRoll: (r) => {
            const v = parseFloat(r) || 0;
            const el = getActiveElement();
            if (isSelfPivotedElement(el)) {
                state.itemRoll = v;
                if (el) el.itemRoll = v;
                updateContentTransform(el);
            } else {
                state.planeRoll = v;
                updatePlaneTransform();
            }
            syncControlsUI();
            requestRender();
        },
        setScale: (s) => {
            const oldScale = state.planeScale || 1.0;
            state.planeScale = (parseFloat(s) || 100) / 100;
            if (Math.abs(state.planeScale - oldScale) > 0.001 && window.ThreeDGrouping && typeof window.ThreeDGrouping.propagateScaleDelta === 'function') {
                window.ThreeDGrouping.propagateScaleDelta(getActiveElement(), state.planeScale, oldScale);
            }
            updatePlaneTransform();
            if (window.TextStudioExtras && typeof window.TextStudioExtras.syncFrom3D === 'function') {
                window.TextStudioExtras.syncFrom3D(getActiveElement());
            }
            requestRender();
        },
        setScaleXY: (sx, sy) => {
            const nextSx = Math.max(0.2, Math.min(4.5, parseFloat(sx) || 1.0));
            const nextSy = Math.max(0.2, Math.min(4.5, parseFloat(sy) || 1.0));
            const act = getActiveElement();
            state.scaleX = nextSx;
            state.scaleY = nextSy;
            if (act) {
                const oldSx = act.scaleX !== undefined ? act.scaleX : 1.0;
                const oldSy = act.scaleY !== undefined ? act.scaleY : 1.0;
                const rX = oldSx > 0.001 ? nextSx / oldSx : 1.0;
                const rY = oldSy > 0.001 ? nextSy / oldSy : 1.0;
                act.scaleX = nextSx;
                act.scaleY = nextSy;
                updateContentTransform(act);
                if (state.groupEditMode === 'all' && act.groupId) {
                    elements.filter(m => m && m.id !== act.id && m.groupId === act.groupId).forEach(m => {
                        m.scaleX = Math.max(0.2, Math.min(4.5, (m.scaleX !== undefined ? m.scaleX : 1.0) * rX));
                        m.scaleY = Math.max(0.2, Math.min(4.5, (m.scaleY !== undefined ? m.scaleY : 1.0) * rY));
                        updateContentTransform(m);
                    });
                }
            }
            syncControlsUI();
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                window.ThreeDGrouping.updateSelectionVisuals();
            }
            if (window.TextStudioExtras && typeof window.TextStudioExtras.syncFrom3D === 'function') {
                window.TextStudioExtras.syncFrom3D(getActiveElement());
            }
            requestRender();
        },
        getActiveScreenAxes: () => {
            const act = getActiveElement();
            if (!act || !act.contentGroup || !container || !camera || typeof THREE === 'undefined') return null;
            const cRect = container.getBoundingClientRect();
            if (cRect.width <= 0 || cRect.height <= 0) return null;
            const bb = getElementLocalBoundingBox(act);
            const halfW = bb ? Math.max(10, (bb.max.x - bb.min.x) / 2) : 60;
            const halfH = bb ? Math.max(8, (bb.max.y - bb.min.y) / 2) : 25;
            act.contentGroup.updateMatrixWorld(true);
            camera.updateMatrixWorld();
            const mat = act.contentGroup.matrixWorld;
            const p0 = new THREE.Vector3(0, 0, 0).applyMatrix4(mat).project(camera);
            const px = new THREE.Vector3(halfW, 0, 0).applyMatrix4(mat).project(camera);
            const py = new THREE.Vector3(0, -halfH, 0).applyMatrix4(mat).project(camera);
            return {
                vecX: {
                    x: (px.x - p0.x) * (cRect.width / 2),
                    y: -(px.y - p0.y) * (cRect.height / 2)
                },
                vecY: {
                    x: (py.x - p0.x) * (cRect.width / 2),
                    y: -(py.y - p0.y) * (cRect.height / 2)
                },
                isStretchable: !act.customGltfModel && !act.estateItemId
            };
        },
        setElevation: (e) => { state.planeElevation = parseFloat(e) || 0; updateContentTransform(); requestRender(); },
        setLocalRot: (r) => { state.planeLocalRot = parseFloat(r) || 0; updateContentTransform(); requestRender(); },
        setOrientation: (o) => { state.orientation = o; updateContentTransform(); requestRender(); },
        setLightAngle: (a) => {
            let deg = parseFloat(a);
            if (isNaN(deg)) deg = 45;
            const rXZ = Math.max(120, Math.sqrt((state.sunPosX || 0) * (state.sunPosX || 0) + (state.sunPosZ || 0) * (state.sunPosZ || 0)));
            const rad = deg * Math.PI / 180;
            state.sunPosX = Math.round(rXZ * Math.sin(rad));
            state.sunPosZ = Math.round(rXZ * Math.cos(rad));
            state.lightAngle = ((deg % 360) + 360) % 360;
            updateLighting();
            updateGizmoPositions();
            syncControlsUI();
            requestRender();
        },
        getShadowPlaneNormal: () => {
            if (globalShadowPlane && typeof THREE !== 'undefined') {
                const n = new THREE.Vector3(0, 0, 1).applyQuaternion(globalShadowPlane.quaternion).normalize();
                return { x: n.x, y: n.y, z: n.z };
            }
            return { x: 0, y: 0, z: 1 };
        },
        setSunPosition: (x, y, z) => {
            if (x !== undefined) state.sunPosX = parseFloat(x) || 0;
            if (y !== undefined) state.sunPosY = parseFloat(y) || 0;
            if (z !== undefined) state.sunPosZ = parseFloat(z) || 0;
            updateLighting();
            updateGizmoPositions();
            syncControlsUI();
            requestRender();
        },
        setLightIntensity: (i) => {
            state.lightIntensity = parseFloat(i) || 1.2;
            updateLighting();
            syncControlsUI();
            requestRender();
        },
        setFrontFillIntensity: (pctOrRatio) => {
            const parsed = parseFloat(pctOrRatio);
            if (!isNaN(parsed)) {
                state.frontFillIntensity = parsed > 2.5 ? Math.max(0, Math.min(1.5, parsed / 100)) : Math.max(0, Math.min(1.5, parsed));
            }
            updateLighting();
            syncControlsUI();
            requestRender();
        },
        setShadowLength: (len) => {
            const parsed = parseFloat(len);
            state.shadowLength = isNaN(parsed) ? 1.0 : Math.max(0.3, Math.min(2.5, parsed));
            updateLighting();
            syncControlsUI();
            requestRender();
        },
        setShadowOpacity: (o) => {
            const parsed = parseFloat(o);
            const safeVal = isNaN(parsed) ? 0 : Math.max(0, Math.min(100, parsed));
            state.shadowOpacity = safeVal <= 0.5 ? 0 : (safeVal / 100);
            const act = getActiveElement();
            if (act) act.shadowOpacity = state.shadowOpacity;
            updateLighting();
            updatePlaneTransform();
            syncControlsUI();
            if (window.TextShapeWrap && typeof window.TextShapeWrap.syncUI === 'function') {
                window.TextShapeWrap.syncUI(act);
            }
            requestRender();
        },
        setShadowSoftness: (s) => { state.shadowSoftness = parseFloat(s) || 2.5; syncActiveElementFromState(); updateLighting(); syncControlsUI(); requestRender(); },
        toggleSunGizmo: toggleSunGizmo,
        isSunGizmoVisible: () => !!state.sunGizmoVisible,
        toggleGroundShadow: toggleGroundShadow,
        setShadowSurfaceMode: setShadowSurfaceMode,
        getShadowSurfaceMode: () => state.shadowSurfaceMode || 'auto',
        toggleGrid: (show) => { 
            state.showPlaneGrid = (show !== undefined) ? !!show : !state.showPlaneGrid;
            if (gridHelper) gridHelper.visible = !!state.selected && state.showPlaneGrid;
            requestRender();
        },
        getGroupEditMode: () => state.groupEditMode || 'all',
        setGroupEditMode: (m) => {
            state.groupEditMode = m || 'all';
            syncControlsUI();
            updateElementSelectorUI();
            requestRender();
        },
        setNeonColor: (c) => {
            state.neonColor = c;
            expandWithGroupTargets(getMultiSelected3DTargets()).forEach(el => {
                el.neonColor = c;
                updateNeonEffect(el);
            });
            syncControlsUI();
        },
        setNeonFrontIntensity: (val) => {
            const num = parseInt(val, 10) || 0;
            state.neonFrontIntensity = num;
            expandWithGroupTargets(getMultiSelected3DTargets()).forEach(el => {
                el.neonFrontIntensity = num;
                updateNeonEffect(el);
            });
            syncControlsUI();
        },
        setNeonEdgeIntensity: (val) => {
            const num = parseInt(val, 10) || 0;
            state.neonEdgeIntensity = num;
            state.neonEdgeGlow = (num > 0);
            expandWithGroupTargets(getMultiSelected3DTargets()).forEach(el => {
                el.neonEdgeIntensity = num;
                el.neonEdgeGlow = (num > 0);
                updateNeonEffect(el);
            });
            syncControlsUI();
        },
        setNeonPreset: (p) => {
            state.neonPreset = p || 'fully-lit';
            expandWithGroupTargets(getMultiSelected3DTargets()).forEach(el => {
                el.neonPreset = state.neonPreset;
                updateNeonEffect(el);
            });
            syncControlsUI();
        }
    };

})(window);
