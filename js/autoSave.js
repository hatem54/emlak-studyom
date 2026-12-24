// autoSave.js
// Handles background Auto-Save using IndexedDB to prevent localStorage limits

const DB_NAME = 'CanvaAutoSaveDB';
const DB_VERSION = 1;
const STORE_NAME = 'autosave_store';

let dbInstance = null;
let dbInitPromise = null;
let autoSaveInterval = null;

// Track unsaved changes
window.autoSaveTimeout = null;

window.requestAutoSave = function() {
    if (window.isRestoringState) return;
    if (window.autoSaveTimeout) clearTimeout(window.autoSaveTimeout);
    window.autoSaveTimeout = setTimeout(() => {
        if(typeof performAutoSave === 'function') {
            if (typeof window.requestIdleCallback === 'function') {
                window.requestIdleCallback(() => performAutoSave(), { timeout: 2000 });
            } else {
                setTimeout(performAutoSave, 0);
            }
        }
    }, 1200);
};

function sanitizeRestoredHtml(html) {
    if (!html) return '';
    return html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
               .replace(/\bon\w+\s*=/gi, 'data-blocked=');
}

// Initialize IndexedDB
function initAutoSaveDB() {
    if (dbInstance) return Promise.resolve(dbInstance);
    if (dbInitPromise) return dbInitPromise;
    if (typeof indexedDB === 'undefined') {
        return Promise.resolve(null);
    }
    dbInitPromise = new Promise((resolve, reject) => {
        try {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME, { keyPath: 'id' });
                }
            };

            request.onsuccess = (e) => {
                dbInstance = e.target.result;
                resolve(dbInstance);
            };

            request.onerror = (e) => {
                dbInitPromise = null;
                console.warn('IndexedDB error:', e.target.error);
                reject(e.target.error);
            };
        } catch (err) {
            dbInitPromise = null;
            reject(err);
        }
    });
    return dbInitPromise;
}

function sanitizeStateForDB(state) {
    if (!state) return state;
    if (state._isSanitized) return state;
    try {
        const bigImg = state.uploadedImgUrl;
        const bigLogo = state.logoImgUrl;
        state.uploadedImgUrl = null;
        state.logoImgUrl = null;

        const cleaned = JSON.parse(JSON.stringify(state, (key, value) => {
            if (key === 'saberRef' || key === 'el' || key === 'graphics' || key === 'particleContainer' || key === 'branchContainer' || key === '_dragEl') {
                return undefined;
            }
            if (typeof value === 'function' || value instanceof Element || value instanceof Node) {
                return undefined;
            }
            return value;
        }));
        
        cleaned.uploadedImgUrl = bigImg;
        cleaned.logoImgUrl = bigLogo;
        state.uploadedImgUrl = bigImg;
        state.logoImgUrl = bigLogo;

        cleaned._isSanitized = true;
        return cleaned;
    } catch(e) {
        return state;
    }
}

async function ensureAutoSaveDB() {
    if (dbInstance) return dbInstance;
    try {
        await initAutoSaveDB();
    } catch (_) {}
    return dbInstance;
}

function getAutoSaveRecordId() {
    return typeof window.getScopedStorageKey === 'function'
        ? window.getScopedStorageKey('latest_save')
        : 'latest_save';
}

async function saveStateToDB(state) {
    const db = await ensureAutoSaveDB();
    if (!db) return;
    return new Promise((resolve, reject) => {
        const cleanState = sanitizeStateForDB(state);
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.put({ id: getAutoSaveRecordId(), timestamp: Date.now(), state: cleanState });
        
        request.onsuccess = () => resolve();
        request.onerror = (e) => {
            if (e.target.error && e.target.error.name === 'QuotaExceededError') {
                console.warn('IndexedDB kota dolu! Eski geçmiş temizleniyor...');
                cleanupOldHistory().catch(()=>{});
            }
            reject(e.target.error);
        };
    });
}

async function loadStateFromDB() {
    const db = await ensureAutoSaveDB();
    if (!db) return null;
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(getAutoSaveRecordId());
        
        request.onsuccess = (e) => resolve(e.target.result);
        request.onerror = (e) => reject(e.target.error);
    });
}

window.deleteStateFromDB = deleteStateFromDB;
async function deleteStateFromDB() {
    const db = await ensureAutoSaveDB();
    if (!db) return;
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(getAutoSaveRecordId());
        
        request.onsuccess = () => resolve();
        request.onerror = (e) => reject(e.target.error);
    });
}

async function saveHistoryToDB(state) {
    const db = await ensureAutoSaveDB();
    if (!db) return;
    return new Promise((resolve, reject) => {
        const cleanState = sanitizeStateForDB(state);
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        
        const timestamp = Date.now();
        const request = store.put({ id: 'history_' + timestamp, timestamp: timestamp, state: cleanState, isHistory: true });
        
        request.onsuccess = () => {
            cleanupOldHistory().then(resolve).catch(reject);
        };
        request.onerror = (e) => reject(e.target.error);
    });
}

async function cleanupOldHistory() {
    const db = await ensureAutoSaveDB();
    if (!db) return;
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();
        
        request.onsuccess = (e) => {
            const records = Array.isArray(e.target && e.target.result) ? e.target.result : [];
            const historyRecords = records.filter(r => r && r.id && r.id.startsWith('history_')).sort((a,b) => b.timestamp - a.timestamp);
            
            if (historyRecords.length > 5) {
                const toDelete = historyRecords.slice(5);
                toDelete.forEach(r => store.delete(r.id));
            }
            resolve();
        };
        request.onerror = (e) => reject(e.target.error);
    });
}

async function getHistoryFromDB() {
    const db = await ensureAutoSaveDB();
    if (!db) return [];
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();
        
        request.onsuccess = (e) => {
            const records = Array.isArray(e.target && e.target.result) ? e.target.result : [];
            const historyRecords = records.filter(r => r && r.id && r.id.startsWith('history_')).sort((a,b) => b.timestamp - a.timestamp);
            resolve(historyRecords);
        };
        request.onerror = (e) => reject(e.target.error);
    });
}

async function loadHistoryStateFromDB(id) {
    const db = await ensureAutoSaveDB();
    if (!db) return Promise.reject('DB unavailable');
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(id);
        
        request.onsuccess = (e) => {
            if(e.target && e.target.result) resolve(e.target.result);
            else reject('Not found');
        };
        request.onerror = (e) => reject(e.target.error);
    });
}

let lastHistorySaveTime = 0;
const HISTORY_INTERVAL = 5 * 60 * 1000; // 5 minutes

// Background Task
async function performAutoSave() {
    if (window.isRestoringState) return;
    try {
        if (!dbInstance) {
            try { await initAutoSaveDB(); } catch (_) {}
            if (!dbInstance) return;
        }
        const isCanvaModeActive = typeof isCanvaMode !== 'undefined' ? isCanvaMode : (window.isCanvaMode || false);
        
        // Check if there is anything to save
        const photoEl = document.getElementById('photo-layer');
        const hasPhoto = (photoEl && photoEl.style.backgroundImage !== 'none' && photoEl.style.backgroundImage !== '');
        const activeDrawPaths = typeof drawPaths !== 'undefined' ? drawPaths : (window.drawPaths || []);
        const hasDrawings = activeDrawPaths && activeDrawPaths.length > 0;
        
        let hasInputs = false;
        const formContainer = document.getElementById('dynamicFormContainer');
        if(formContainer) {
            const inputs = formContainer.querySelectorAll('input[type="text"]');
            for(let i=0; i<inputs.length; i++) {
                if(inputs[i].value.trim() !== '') {
                    hasInputs = true;
                    break;
                }
            }
        }
        
        const kolajWrap = document.getElementById('kolaj-wrapper');
        const hasKolaj = kolajWrap && kolajWrap.children.length > 0;
        const canvaLayer = document.getElementById('canva-render-layer');
        const hasCanva = canvaLayer && canvaLayer.children.length > 0 && canvaLayer.style.display !== 'none';
        const hasFrames = !!document.querySelector('.tb-image-frame');
        const hasCustomEls = !!document.querySelector('#canvas-container > .callout-wrap, #canvas-container > .co-neon-block, #canvas-container > .custom-graphic-badge, #canvas-container > .canvas-el, #ui-layer > .added-icon, #ui-layer > .canvas-el, #tb-active-info-card');
        const has3D = !!(window.ThreeDEngine && typeof window.ThreeDEngine.getDataToSave === 'function' && (() => { const d = window.ThreeDEngine.getDataToSave(); return d && d.elementsData && d.elementsData.length > 0; })());
        
        if (!hasPhoto && !isCanvaModeActive && !hasDrawings && !hasInputs && !hasKolaj && !hasCanva && !hasFrames && !hasCustomEls && !has3D) return; // Nothing meaningful to save
        
        const activeUploadedImgUrl = typeof uploadedImgUrl !== 'undefined' ? uploadedImgUrl : window.uploadedImgUrl;
        const state = {
            version: 1,
            currentMode: typeof currentMode !== 'undefined' ? currentMode : window.currentMode,
            propertyType: typeof currentMode !== 'undefined' ? currentMode : (window.currentMode || 'satilik_daire'),
            activeLayout: typeof activeLayout !== 'undefined' ? activeLayout : window.activeLayout, 
            hasStandardTemplate: (typeof elDetails !== 'undefined' && elDetails && elDetails.style.visibility === 'visible' && elDetails.style.display !== 'none'),
            isCanvaMode: isCanvaModeActive, 
            activeCanvaId: typeof activeCanvaId !== 'undefined' ? activeCanvaId : window.activeCanvaId,
            canvaHtml: hasCanva ? canvaLayer.innerHTML : null,
            isKolajMode: !!hasKolaj,
            kolajAktif: typeof _kolajAktif !== 'undefined' ? _kolajAktif : null,
            kolajHtml: hasKolaj ? kolajWrap.innerHTML : null,
            kolajBg: hasKolaj ? (kolajWrap.style.background || kolajWrap.style.backgroundColor || '') : '',
            lastAppliedPalette: window.lastAppliedPalette ? Object.assign({}, window.lastAppliedPalette) : null,
            currentFont: typeof currentFont !== 'undefined' ? currentFont : (window.currentFont || localStorage.getItem('emlakstudiom_currentFont') || ''),
            canvasBgColor: (document.getElementById('canvasBgColor') && document.getElementById('canvasBgColor').value) || (document.getElementById('canvas-container') ? document.getElementById('canvas-container').style.backgroundColor : '') || localStorage.getItem('emlakstudiom_canvasBgColor') || '',
            canvasBgImage: (document.getElementById('canvas-container') ? document.getElementById('canvas-container').style.backgroundImage : '') || '',
            uploadedImgW: typeof uploadedImgW !== 'undefined' ? uploadedImgW : window.uploadedImgW, 
            uploadedImgH: typeof uploadedImgH !== 'undefined' ? uploadedImgH : window.uploadedImgH,
            drawMode: typeof drawMode !== 'undefined' ? drawMode : window.drawMode, 
            drawPaths: activeDrawPaths.map(p => {
                const clone = Object.assign({}, p);
                if (clone.el) {
                    if (!clone.el.id) clone.el.id = 'draw_el_' + Math.random().toString(36).substr(2, 9);
                    clone.elId = clone.el.id;
                    delete clone.el;
                }
                delete clone.saberRef;
                return clone;
            }), 
            extraFieldCounter: typeof extraFieldCounter !== 'undefined' ? extraFieldCounter : (window.extraFieldCounter || 0), 
            extraFieldsData: typeof extraFieldsData !== 'undefined' ? extraFieldsData : (window.extraFieldsData || {konut:[], arazi:[]}),
            inputs: {},
            customItems: []
        };

        // Resimleri doğrudan orijinal kalitesinde koru (Sıkıştırma ve kalite kaybı olmadan)
        if (activeUploadedImgUrl) {
            if (activeUploadedImgUrl.startsWith('blob:') && typeof getBase64FromBlobUrl === 'function') {
                state.uploadedImgUrl = await getBase64FromBlobUrl(activeUploadedImgUrl);
            } else {
                state.uploadedImgUrl = activeUploadedImgUrl;
            }
        }

        const elLogo = document.getElementById('elLogo');
        const logoUrl = elLogo && elLogo.src ? elLogo.src : (elLogo && elLogo.style.backgroundImage !== 'none' ? elLogo.style.backgroundImage : '');
        if (typeof getBase64FromCSSUrl === 'function' && logoUrl) {
            state.logoImgUrl = await getBase64FromCSSUrl(logoUrl);
        }

        // Tüm inputları tara
        document.querySelectorAll('input, select, textarea').forEach(el => {
            if(el.id && el.type !== 'file') {
                state.inputs[el.id] = (el.type === 'checkbox' || el.type === 'radio') ? el.checked : el.value;
            }
        });

        // Preview format
        const formatSelect = document.getElementById('previewFormat');
        state.previewFormat = formatSelect ? formatSelect.value : '16:9 Full HD (YouTube/Banner)';
        state.lastParsedData = window.lastParsedData || null;
        state.smartBadges = window.smartBadges || [];
        state.smartMatchedCallouts = window.smartMatchedCallouts || [];
        state.photoCurves = (window.PhotoCurvesManager && typeof window.PhotoCurvesManager.getState === 'function') ? window.PhotoCurvesManager.getState() : null;
        state.photoMasks = (window.PhotoMasksManager && typeof window.PhotoMasksManager.getState === 'function') ? window.PhotoMasksManager.getState() : null;
        state.foregroundMask = (window.ForegroundMask && typeof window.ForegroundMask.getDataToSave === 'function') ? window.ForegroundMask.getDataToSave() : null;
        // 🌟 Şablon Öğelerinin Tam Durumu (Konum, Metin, HTML, Stil ve Görünürlük)
        const curBadge = document.getElementById('elBadge');
        const curPrice = document.getElementById('elPrice');
        const curDetails = document.getElementById('elDetails');
        const curInfoLine = document.getElementById('infoLineText');

        state.templateElements = {
            badge: curBadge ? {
                text: curBadge.innerText,
                html: curBadge.innerHTML,
                style: curBadge.getAttribute('style'),
                className: curBadge.className,
                dataset: Object.assign({}, curBadge.dataset),
                visible: (curBadge.style.visibility !== 'hidden' && curBadge.style.display !== 'none')
            } : null,
            price: curPrice ? {
                text: curPrice.innerText,
                html: curPrice.innerHTML,
                style: curPrice.getAttribute('style'),
                className: curPrice.className,
                dataset: Object.assign({}, curPrice.dataset),
                visible: (curPrice.style.visibility !== 'hidden' && curPrice.style.display !== 'none')
            } : null,
            details: curDetails ? {
                html: curDetails.innerHTML,
                style: curDetails.getAttribute('style'),
                className: curDetails.className,
                dataset: Object.assign({}, curDetails.dataset),
                visible: (curDetails.style.visibility !== 'hidden' && curDetails.style.display !== 'none')
            } : null,
            infoLineHtml: curInfoLine ? curInfoLine.innerHTML : null,
            logo: elLogo ? {
                style: elLogo.getAttribute('style'),
                visible: (elLogo.style.display !== 'none' && elLogo.style.visibility !== 'hidden')
            } : null
        };
        state.templateFrame = (window.TemplateFrame && window.TemplateFrame.config) ? Object.assign({}, window.TemplateFrame.config) : null;

        // 6. Özel Tasarım Elemanlarını Saf Veri Olarak Kaydet (DOM klonlama yerine!)
        const customItems = [];
        const canvasW = (typeof canvasEl !== 'undefined' && canvasEl && parseInt(canvasEl.style.width)) ? parseInt(canvasEl.style.width) : 1920;
        const canvasH = (typeof canvasEl !== 'undefined' && canvasEl && parseInt(canvasEl.style.height)) ? parseInt(canvasEl.style.height) : 1080;
        state.canvasW = canvasW;
        state.canvasH = canvasH;

        // A. İkonlar
        document.querySelectorAll('#ui-layer .added-icon, #photo-layer .added-icon, #canvas-container .added-icon, #ui-layer .is-svg-icon').forEach(icon => {
            if (icon.closest('.callout-wrap') || icon.closest('.co-neon-block')) return;
            if (icon.classList.contains('editable-draw')) return;
            const isSvg = icon.classList.contains('is-svg-icon') || !!icon.querySelector('svg');
            const clone = icon.cloneNode(true);
            clone.querySelectorAll('.text-handle').forEach(h => h.remove());
            const char = isSvg ? clone.innerHTML : (clone.textContent || '');
            const left = parseFloat(icon.style.left) || 0;
            const top = parseFloat(icon.style.top) || 0;
            customItems.push({
                kind: 'icon',
                char: char,
                isSvg: isSvg,
                left: left,
                top: top,
                xPercent: canvasW > 0 ? (left / canvasW) : 0,
                yPercent: canvasH > 0 ? (top / canvasH) : 0,
                fontSize: parseFloat(icon.style.fontSize) || 60,
                background: icon.style.background || icon.style.backgroundColor || 'rgba(15,23,42,0.6)',
                color: icon.style.color || '#ffffff',
                borderRadius: icon.style.borderRadius || '50%',
                padding: icon.style.padding || '0.28em',
                label: icon.dataset.label || '',
                dataset: Object.assign({}, icon.dataset)
            });
        });

        // B. Metinler, Rozetler, Çerçeveli Kartlar & QR Kodlar
        document.querySelectorAll('#ui-layer .canvas-el.draggable, #photo-layer .canvas-el.draggable, #canvas-container > .canvas-el.draggable').forEach(el => {
            if (['elBadge', 'elPrice', 'elDetails', 'elLogo', 'badge', 'price', 'details', 'logo_overlay', 'tb-active-info-card'].includes(el.id)) return;
            if (el.classList.contains('added-icon') || el.classList.contains('is-svg-icon')) return;
            if (el.classList.contains('custom-graphic-badge') || (el.closest && el.closest('.custom-graphic-badge'))) return;
            if (el.closest('.callout-wrap') || el.closest('.co-neon-block') || el.closest('.callout-wrapper')) return;
            if (el.classList.contains('normal-el') || el.classList.contains('canva-generated') || el.classList.contains('canva-panel')) return;
            if (el.classList.contains('editable-draw')) return;
            if (el.classList.contains('tb-image-frame')) return; // Şablon çerçeveleri state.tbFrames ile tam olarak kaydedilir

            if (el.classList.contains('extra-logo-el')) {
                const im = el.querySelector('img');
                const src = (im && (im.getAttribute('src') || im.src)) || el.dataset.logoSrc || '';
                if (src) {
                    const left = parseFloat(el.style.left) || 0;
                    const top = parseFloat(el.style.top) || 0;
                    customItems.push({
                        kind: 'extra-logo',
                        src: src,
                        label: el.dataset.label || 'Stüdyo Logosu',
                        left: left,
                        top: top,
                        xPercent: canvasW > 0 ? (left / canvasW) : 0,
                        yPercent: canvasH > 0 ? (top / canvasH) : 0,
                        width: el.style.width || '180px',
                        zIndex: el.style.zIndex || '99990',
                        rotation: parseFloat(el.dataset.rotation) || 0,
                        dataset: Object.assign({}, el.dataset)
                    });
                }
                return;
            }

            if (el.tagName && el.tagName.toLowerCase() === 'img') {
                const left = parseFloat(el.style.left) || 0;
                const top = parseFloat(el.style.top) || 0;
                customItems.push({
                    kind: 'qr',
                    src: el.src,
                    left: left,
                    top: top,
                    xPercent: canvasW > 0 ? (left / canvasW) : 0,
                    yPercent: canvasH > 0 ? (top / canvasH) : 0,
                    width: el.style.width || '150px',
                    height: el.style.height || 'auto',
                    zIndex: el.style.zIndex || '50',
                    rotation: parseFloat(el.dataset.rotation) || 0,
                    dataset: Object.assign({}, el.dataset)
                });
                return;
            }
            
            const isBadge = el.dataset.label && (el.dataset.label.startsWith('Rozet:') || el.dataset.label.includes('Çerçeveli'));
            const isBox = (el.dataset.label === 'Özel Kutu');
            const text = el.innerText || el.textContent || '';
            const left = parseFloat(el.style.left) || 0;
            const top = parseFloat(el.style.top) || 0;

            customItems.push({
                kind: 'text',
                text: text,
                isTbLayoutText: el.classList.contains('tb-layout-text'),
                isBox: isBox,
                isBadge: isBadge,
                label: el.dataset.label || (isBox ? 'Özel Kutu' : 'Serbest Yazı'),
                left: left,
                top: top,
                xPercent: canvasW > 0 ? (left / canvasW) : 0,
                yPercent: canvasH > 0 ? (top / canvasH) : 0,
                fontSize: parseFloat(el.style.fontSize) || 36,
                width: el.style.width || '',
                minWidth: el.style.minWidth || '',
                maxWidth: el.style.maxWidth || '',
                minHeight: el.style.minHeight || '',
                height: el.style.height || '',
                color: el.style.color || '#ffffff',
                background: el.style.background || el.style.backgroundColor || (isBox ? 'rgba(255,255,255,0.9)' : 'transparent'),
                border: el.style.border || (isBox ? '2px solid #000000' : 'none'),
                borderRadius: el.style.borderRadius || (isBox ? '12px' : '0px'),
                padding: el.style.padding || (isBox ? '20px 30px' : '10px'),
                boxShadow: el.style.boxShadow || 'none',
                textShadow: el.style.textShadow || 'none',
                backdropFilter: el.style.backdropFilter || el.style.webkitBackdropFilter || '',
                webkitBackdropFilter: el.style.webkitBackdropFilter || '',
                fontFamily: el.style.fontFamily || '',
                fontWeight: el.style.fontWeight || '',
                textAlign: el.style.textAlign || '',
                whiteSpace: el.style.whiteSpace || '',
                lineHeight: el.style.lineHeight || '',
                letterSpacing: el.style.letterSpacing || '',
                rotation: parseFloat(el.dataset.rotation) || 0,
                dataset: Object.assign({}, el.dataset)
            });
        });

        // C. Callout'lar (SVG ve Neon)
        document.querySelectorAll('#canvas-container .callout-wrap, #workArea .callout-wrap, #canvas-container .co-neon-block').forEach(wrap => {
            const left = parseFloat(wrap.style.left) || 0;
            const top = parseFloat(wrap.style.top) || 0;
            const width = parseFloat(wrap.style.width) || (wrap.offsetWidth || 240);
            const height = parseFloat(wrap.style.height) || (wrap.offsetHeight || 120);
            const scale = parseFloat(wrap.dataset.scale) || 1.0;
            const userScale = parseFloat(wrap.dataset.userScale) || scale;
            const rotation = parseFloat(wrap.dataset.rotation) || 0;
            const isNeon = wrap.classList.contains('co-neon-block');
            
            customItems.push({
                kind: 'callout',
                isNeon: isNeon,
                html: wrap.innerHTML,
                left: left,
                top: top,
                xPercent: canvasW > 0 ? (left / canvasW) : 0,
                yPercent: canvasH > 0 ? (top / canvasH) : 0,
                width: width,
                height: height,
                scale: scale,
                userScale: userScale,
                rotation: rotation,
                dataset: Object.assign({}, wrap.dataset)
            });
        });

        // D. Şekiller (Shapes)
        document.querySelectorAll('#canvas-container .shape-el, #workArea .shape-el').forEach(wrap => {
            const left = parseFloat(wrap.style.left) || 0;
            const top = parseFloat(wrap.style.top) || 0;
            const width = parseFloat(wrap.style.width) || wrap.offsetWidth;
            const height = parseFloat(wrap.style.height) || wrap.offsetHeight;
            const scale = parseFloat(wrap.dataset.scale) || 1.0;
            const userScale = parseFloat(wrap.dataset.userScale) || scale;
            const rotation = parseFloat(wrap.dataset.rotation) || 0;
            
            const clone = wrap.cloneNode(true);
            clone.querySelectorAll('.text-handle, .callout-resizer, .callout-rotator, .callout-controls, .callout-lock-btn, .callout-select-border').forEach(h => h.remove());
            
            customItems.push({
                kind: 'shape',
                html: clone.innerHTML,
                left: left,
                top: top,
                xPercent: canvasW > 0 ? (left / canvasW) : 0,
                yPercent: canvasH > 0 ? (top / canvasH) : 0,
                width: width,
                height: height,
                scale: scale,
                userScale: userScale,
                rotation: rotation,
                dataset: Object.assign({}, wrap.dataset)
            });
        });

        // D2. Özel Rozetler & Logolar (.custom-graphic-badge)
        document.querySelectorAll('#canvas-container .custom-graphic-badge, #workArea .custom-graphic-badge').forEach(wrap => {
            const left = parseFloat(wrap.style.left) || 0;
            const top = parseFloat(wrap.style.top) || 0;
            customItems.push({
                kind: 'custom-badge',
                badgeDataUrl: wrap.dataset.badgeDataUrl,
                label: wrap.dataset.label || 'Özel Rozet',
                left: left,
                top: top,
                xPercent: canvasW > 0 ? (left / canvasW) : 0,
                yPercent: canvasH > 0 ? (top / canvasH) : 0,
                width: parseFloat(wrap.style.width) || wrap.offsetWidth,
                height: parseFloat(wrap.style.height) || wrap.offsetHeight,
                scale: parseFloat(wrap.dataset.scale) || 1.0,
                rotation: parseFloat(wrap.dataset.rotation) || 0,
                opacity: wrap.dataset.opacity || '100',
                shadow: wrap.dataset.shadow || '0',
                margin: wrap.dataset.margin || '24',
                neon: wrap.dataset.neon === 'true',
                neonColor: wrap.dataset.neonColor || '#00f0ff',
                neonSize: wrap.dataset.neonSize || 25,
                neonIntensity: wrap.dataset.neonIntensity || 2.5,
                flippedH: wrap.dataset.flippedH === 'true',
                naturalW: wrap.dataset.naturalW,
                naturalH: wrap.dataset.naturalH,
                aspectRatio: wrap.dataset.aspectRatio,
                dataset: Object.assign({}, wrap.dataset)
            });
        });

        state.customItems = customItems;

        // E. Şablon Düzenle Çerçeveleri (TemplateBuilder .tb-image-frame: fotoğraf, zoom/pan, 3D ayarları)
        // Geri al sistemindeki captureTemplateFrames() (modules/state.js) ile aynı formatta kaydedilir.
        if (typeof captureTemplateFrames === 'function') {
            try {
                state.tbFrames = captureTemplateFrames().map(f => {
                    // Fotoğraf hem imgSrc hem dataset.imgSrc içinde var; veritabanında tek kopya tutulur
                    if (f.dataset && f.dataset.imgSrc && f.imgSrc) {
                        const ds = Object.assign({}, f.dataset);
                        delete ds.imgSrc;
                        return Object.assign({}, f, { dataset: ds });
                    }
                    return f;
                });
            } catch (tbErr) {
                console.warn('[AutoSave] Şablon çerçeveleri yakalanamadı:', tbErr);
            }
        }

        // E2. Şablon Düzenle Bilgi Kartı (#tb-active-info-card)
        const activeInfoCard = document.getElementById('tb-active-info-card');
        if (activeInfoCard && window.TemplateInfoCard) {
            state.tbInfoCard = {
                position: window.TemplateInfoCard.currentPosition || 'bottom',
                theme: window.TemplateInfoCard.currentTheme || 'luxury-dark',
                customBg: window.TemplateInfoCard.customBg || '',
                title: activeInfoCard.querySelector('.tb-ic-title')?.textContent?.trim() || '',
                sub: activeInfoCard.querySelector('.tb-ic-sub')?.textContent?.trim() || '',
                price: activeInfoCard.querySelector('.tb-ic-price')?.textContent?.trim() || '',
                agent: activeInfoCard.querySelector('.tb-ic-agent')?.textContent?.trim() || '',
                specs: Array.from(activeInfoCard.querySelectorAll('.tb-ic-spec-pill')).map(s => s.textContent.trim()),
                left: activeInfoCard.style.left || '',
                top: activeInfoCard.style.top || '',
                width: activeInfoCard.style.width || '',
                height: activeInfoCard.style.height || ''
            };
        } else {
            state.tbInfoCard = null;
        }

        // 3D Stüdyo Katmanı Verileri
        if (window.ThreeDEngine && typeof window.ThreeDEngine.getDataToSave === 'function') {
            state.threeDData = window.ThreeDEngine.getDataToSave();
        }

        const currentSignature = JSON.stringify({
            m: state.currentMode,
            l: state.activeLayout,
            uLen: state.uploadedImgUrl ? state.uploadedImgUrl.length : 0,
            uTail: state.uploadedImgUrl ? state.uploadedImgUrl.slice(-64) : '',
            lLen: state.logoImgUrl ? state.logoImgUrl.length : 0,
            dp: (function(paths) {
                // Çizimlerin sadece ADEDİ değil, içeriği (nokta, renk, kalınlık, konum) de imzaya girer.
                // Aksi halde var olan bir çizim taşındığında / düzenlendiğinde kayıt atlanıyordu.
                if (!paths || !paths.length) return 0;
                try {
                    return JSON.stringify(paths, (k, v) => {
                        if (k === 'saberRef' || k === 'el' || k === 'graphics' || k === 'particleContainer' || k === 'branchContainer' || k === '_dragEl' || k === 'photoRef') return undefined;
                        if (typeof v === 'function' || (typeof Element !== 'undefined' && v instanceof Element)) return undefined;
                        if (typeof v === 'string' && v.length > 4096) return '#len:' + v.length + ':' + v.slice(-48);
                        return v;
                    });
                } catch (e) {
                    return 'dp:' + paths.length + ':' + Date.now(); // seri hale getirilemezse güvenli taraf: kaydet
                }
            })(state.drawPaths),
            ci: state.customItems,
            te: state.templateElements,
            inp: state.inputs,
            kh: state.kolajHtml ? state.kolajHtml.length : 0,
            ch: state.canvaHtml ? state.canvaHtml.length : 0,
            td: state.threeDData,
            pc: state.photoCurves,
            tbf: state.tbFrames ? ((typeof _historySig === 'function') ? _historySig(state.tbFrames) : JSON.stringify(state.tbFrames.map(f => [f.id, f.style, (f.imgSrc || '').length]))) : '',
            tbic: state.tbInfoCard || null
        });
        if (window._lastAutoSaveSignature === currentSignature) {
            return;
        }
        window._lastAutoSaveSignature = currentSignature;
        await saveStateToDB(state);
        
        if (Date.now() - lastHistorySaveTime > HISTORY_INTERVAL) {
            await saveHistoryToDB(state);
            lastHistorySaveTime = Date.now();
        }
        
        // Show subtle indicator
        showAutoSaveIndicator();
    } catch(err) {
        if (err === 'DB not initialized' || (err && String(err).includes('DB not initialized'))) return;
        console.error("AutoSave error:", err);
    }
}

function showAutoSaveIndicator() {
    // Taslak kaydedildi bildirimi gizlendi - arka planda sessizce kaydedilmeye devam eder
    return;
}

// Restore Logic
async function applyRestoredState(state) {
    try {
        window.isRestoringState = true;
        window._hasRestoredState = true;
        if(!state || !state.version) throw new Error("Geçersiz proje dosyası");

        // Yükleme ekranını göster
        if (typeof window.showAppLoading === 'function') {
            window.showAppLoading('Çalışmanız Yükleniyor...', 'Lütfen bekleyin, tasarım ve katmanlar hazırlanıyor...');
        } else if (typeof showExportLoading === 'function') {
            showExportLoading('Çalışmanız Yükleniyor...', 'Lütfen bekleyin, tasarım ve katmanlar hazırlanıyor...');
        }

        // 1. Tuvaldeki tüm eski canva panellerini ve oluşturulmuş öğeleri sıfırla
        document.querySelectorAll('.canva-generated, .canva-panel').forEach(e => e.remove());
        const crl = document.getElementById('canva-render-layer');
        if (crl) crl.innerHTML = '';
        if (typeof _kolajTemizle === 'function') _kolajTemizle();
        if (typeof clearCanvaTemplate === 'function') clearCanvaTemplate(true);

        document.querySelectorAll('#canvas-container .callout-wrap, #canvas-container .co-neon-block, #canvas-container .callout-wrapper, #ui-layer .added-icon, #photo-layer .added-icon, #canvas-container .added-icon, #canvas-container .editable-draw, #ui-layer .editable-draw').forEach(el => el.remove());
        document.querySelectorAll('#ui-layer .canvas-el.draggable, #photo-layer .canvas-el.draggable').forEach(el => {
            if (['elBadge', 'elPrice', 'elDetails', 'elLogo', 'badge', 'price', 'details', 'logo_overlay'].includes(el.id)) return;
            if (el.classList.contains('normal-el') || el.classList.contains('canva-generated') || el.classList.contains('canva-panel')) return;
            el.remove();
        });

        if (typeof allIcons !== 'undefined') window.allIcons = [];
        const countEl = document.getElementById('iconCount');
        if (countEl) countEl.textContent = '0';

        // 2. Format ve Tuval Boyutlarını Senkron Ayarla
        const savedFormat = state.previewFormat || '16:9 Full HD (YouTube/Banner)';
        const formatEl = document.getElementById('previewFormat');
        if (formatEl && typeof EXPORT_FORMATS !== 'undefined') {
            if (savedFormat === 'Orijinal Görsel Boyutu' && state.uploadedImgW && state.uploadedImgH) {
                if (EXPORT_FORMATS['Orijinal Görsel Boyutu']) {
                    EXPORT_FORMATS['Orijinal Görsel Boyutu'].w = state.uploadedImgW;
                    EXPORT_FORMATS['Orijinal Görsel Boyutu'].h = state.uploadedImgH;
                }
            }
            if (EXPORT_FORMATS[savedFormat]) {
                formatEl.value = savedFormat;
                const exportFormatEl = document.getElementById('exportFormat');
                if (exportFormatEl) exportFormatEl.value = savedFormat;
                const format = EXPORT_FORMATS[savedFormat];
                if (typeof canvasEl !== 'undefined' && canvasEl) {
                    canvasEl.style.width = format.w + 'px';
                    canvasEl.style.height = format.h + 'px';
                }
                if (typeof drawCanvas !== 'undefined' && drawCanvas) {
                    drawCanvas.width = format.w;
                    drawCanvas.height = format.h;
                    drawCanvas.style.width = format.w + 'px';
                    drawCanvas.style.height = format.h + 'px';
                }
            }
        }

        // 3. Mod ve Form Alanlarını Hazırla
        const modeToRestore = state.currentMode || state.propertyType || 'satilik_daire';
        if (typeof currentMode !== 'undefined') currentMode = modeToRestore;
        window.currentMode = modeToRestore;

        if (state.propertyType && typeof window.switchPropertyType === 'function') {
            window.switchPropertyType(state.propertyType);
            document.querySelectorAll('.cat-item').forEach(item => item.classList.remove('active'));
            const targetEl = document.querySelector('.cat-item[onclick*="' + state.propertyType + '"]');
            if(targetEl) targetEl.classList.add('active');
        } else if (typeof window.switchMode === 'function') {
            window.switchMode(modeToRestore);
        }

        // 4. Form Girdilerini (Inputları) Geri Yükle
        if(state.inputs) {
            Object.keys(state.inputs).forEach(id => {
                const el = document.getElementById(id);
                if(el && el.type !== 'file') {
                    if(el.type === 'checkbox' || el.type === 'radio') {
                        el.checked = state.inputs[id];
                    } else {
                        el.value = state.inputs[id];
                    }
                }
            });
        }

        // Dinamik Ekstra Alanları Geri Yükle
        if (window.extraFieldsData && state.extraFieldsData) {
            window.extraFieldsData = state.extraFieldsData;
            Object.keys(window.extraFieldsData).forEach(mode => {
                const c = document.getElementById(mode+'ExtraFields');
                if(c) {
                    c.innerHTML = '';
                    window.extraFieldsData[mode].forEach(id => {
                        const row = document.createElement('div');
                        row.className = 'extra-field-row';
                        row.id = 'row_'+id;
                        row.innerHTML = '<input type="text" id="lbl_'+id+'" placeholder="Başlık"><input type="text" id="val_'+id+'" placeholder="Değer"><button class="remove-field" onclick="removeExtraField(\''+id+'\',\''+mode+'\')">➖</button>';
                        c.appendChild(row);
                        document.getElementById('lbl_'+id).addEventListener('input', window.renderData || function(){});
                        document.getElementById('val_'+id).addEventListener('input', window.renderData || function(){});
                        
                        if(state.inputs && state.inputs['lbl_'+id]) document.getElementById('lbl_'+id).value = state.inputs['lbl_'+id];
                        if(state.inputs && state.inputs['val_'+id]) document.getElementById('val_'+id).value = state.inputs['val_'+id];
                    });
                }
            });
        }

        // 5. Boyutlar, Çizim Yolları ve Resim Geri Yükleme
        if (typeof uploadedImgW !== 'undefined') uploadedImgW = state.uploadedImgW || 1920;
        window.uploadedImgW = state.uploadedImgW || 1920;
        
        if (typeof uploadedImgH !== 'undefined') uploadedImgH = state.uploadedImgH || 1080;
        window.uploadedImgH = state.uploadedImgH || 1080;

        const activeDrawPaths = state.drawPaths || [];
        if (typeof drawPaths !== 'undefined') drawPaths = activeDrawPaths;
        window.drawPaths = activeDrawPaths;

        const urlToRestore = state.uploadedImgUrl || '';
        if (typeof uploadedImgUrl !== 'undefined') uploadedImgUrl = urlToRestore;
        window.uploadedImgUrl = urlToRestore;
        window._globalNativeImgSrc = urlToRestore;
        if (window._globalNativeImg) window._globalNativeImg.src = urlToRestore;
        
        const pl = document.getElementById('photo-layer');
        if(urlToRestore) {
            if(pl) {
                pl.style.backgroundImage = "url('" + urlToRestore + "')";
                pl.style.display = 'block';
                pl.dataset.naturalW = state.uploadedImgW || 1920;
                pl.dataset.naturalH = state.uploadedImgH || 1080;
            }
            const clearBgBtn = document.getElementById('clearBgBtn');
            if (clearBgBtn) clearBgBtn.style.display = 'block';
        } else {
            if(pl) pl.style.backgroundImage = "none";
        }

        const ccImgEl = document.getElementById('canvas-container');
        if (ccImgEl) {
            if (state.canvasBgImage && state.canvasBgImage !== 'none') {
                ccImgEl.style.setProperty('background-image', state.canvasBgImage, 'important');
            } else {
                ccImgEl.style.removeProperty('background-image');
            }
        }

        // Tuval Arka Plan Rengini Geri Yükle (Fotoğraf yokken seçilen renk)
        const bgColorToRestore = state.canvasBgColor || (state.inputs && state.inputs['canvasBgColor']) || localStorage.getItem('emlakstudiom_canvasBgColor') || '';
        if (bgColorToRestore) {
            const canvasContainer = document.getElementById('canvas-container');
            if (canvasContainer) canvasContainer.style.setProperty('background-color', bgColorToRestore, 'important');
            const pl = document.getElementById('photo-layer');
            if (pl && (!window.uploadedImgUrl || pl.style.backgroundImage === 'none')) {
                pl.style.setProperty('background-color', 'transparent', 'important');
            }
            const canvBg = document.getElementById('canvasBgColor');
            if (canvBg) canvBg.value = bgColorToRestore;
            const expBg = document.getElementById('exportBgColor');
            if (expBg) expBg.value = bgColorToRestore;
        }

        const elLogo = document.getElementById('elLogo');
        if(state.logoImgUrl && typeof elLogo !== 'undefined' && elLogo) {
            const img = elLogo.querySelector('img');
            if (img) {
                img.src = state.logoImgUrl;
                img.style.display = 'block';
            }
            elLogo.src = state.logoImgUrl; 
            elLogo.style.display = 'block';
            elLogo.style.visibility = 'visible';
            elLogo.style.zIndex = '9999';
            // Logo her zaman en üstte: canvas-container'ın son çocuğuna taşı
            const _cc = document.getElementById('canvas-container');
            if (_cc && _cc.lastChild !== elLogo) {
                _cc.appendChild(elLogo);
            }
            if (typeof window.syncLogoUI === 'function') {
                window.syncLogoUI(state.logoImgUrl);
            } else {
                if (document.getElementById('clearLogoBtn')) document.getElementById('clearLogoBtn').style.display = 'flex';
                if (document.getElementById('logoUploadBtnText')) document.getElementById('logoUploadBtnText').innerText = 'Değiştir';
            }
        }

        // 6. Şablon Durumu (Kolaj vs Canva vs Standart)
        const isCanva = (state.isCanvaMode === true);
        const canvaId = state.activeCanvaId || null;
        const stdLayout = state.activeLayout || null;

        if (typeof isCanvaMode !== 'undefined') isCanvaMode = isCanva;
        window.isCanvaMode = isCanva;

        if (typeof activeCanvaId !== 'undefined') activeCanvaId = canvaId;
        window.activeCanvaId = canvaId;

        if (typeof activeLayout !== 'undefined') activeLayout = stdLayout;
        window.activeLayout = stdLayout;

        if (state.isKolajMode && state.kolajHtml) {
            document.querySelectorAll('.normal-el').forEach(el => el.style.visibility = 'hidden');
            let kolajWrap = document.getElementById('kolaj-wrapper');
            if (!kolajWrap) {
                kolajWrap = document.createElement('div');
                kolajWrap.id = 'kolaj-wrapper';
                kolajWrap.style.position = 'absolute';
                kolajWrap.style.left = '0';
                kolajWrap.style.top = '0';
                kolajWrap.style.width = '100%';
                kolajWrap.style.height = '100%';
                kolajWrap.style.overflow = 'hidden';
                kolajWrap.style.zIndex = '5';
                const canvasContainer = document.getElementById('canvas-container');
                if (canvasContainer) canvasContainer.appendChild(kolajWrap);
            }
            kolajWrap.innerHTML = sanitizeRestoredHtml(state.kolajHtml);
            if (state.kolajBg) kolajWrap.style.background = state.kolajBg;
            if (state.kolajAktif && typeof _kolajAktif !== 'undefined') _kolajAktif = state.kolajAktif;
            if (typeof _kolajFormatGuncelle === 'function') _kolajFormatGuncelle();
        } else if (isCanva && canvaId) {
            document.querySelectorAll('.normal-el').forEach(el => el.style.visibility = 'hidden');
            if (state.canvaHtml) {
                const crl = document.getElementById('canva-render-layer');
                if (crl) {
                    crl.innerHTML = sanitizeRestoredHtml(state.canvaHtml);
                    crl.style.display = 'block';
                    crl.querySelectorAll('.photo-panel').forEach(p => {
                        if (typeof _preparePhoto === 'function') _preparePhoto(p);
                        if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(p);
                    });
                    crl.querySelectorAll('.editable-text').forEach(el => {
                        if (typeof enableInlineEdit === 'function') enableInlineEdit(el);
                        if (typeof bindDrag === 'function') bindDrag(el);
                    });
                }
            } else if (typeof refreshActiveCanvaTemplate === 'function') {
                refreshActiveCanvaTemplate();
            }
        } else if (state.hasStandardTemplate && stdLayout && stdLayout !== 'none' && stdLayout !== 'empty') {
            document.querySelectorAll('.canva-generated, .canva-panel').forEach(e => e.remove());
            if (typeof setTemplate === 'function') {
                setTemplate(stdLayout);
            } else if (typeof TPL !== 'undefined' && TPL[stdLayout]) {
                const t = TPL[stdLayout];
                if (typeof elBadge !== 'undefined' && elBadge && t.badge) applyStylePos(elBadge, t.badge);
                if (typeof elPrice !== 'undefined' && elPrice && t.price) applyStylePos(elPrice, t.price);
                if (typeof elDetails !== 'undefined' && elDetails && t.details) applyStylePos(elDetails, t.details);
                if (typeof elLogo !== 'undefined' && elLogo && t.logo) applyStylePos(elLogo, t.logo);
            }
            if (typeof elBadge !== 'undefined' && elBadge) { elBadge.style.visibility = 'visible'; elBadge.style.display = 'block'; }
            if (typeof elPrice !== 'undefined' && elPrice) { elPrice.style.visibility = 'visible'; elPrice.style.display = 'block'; }
            if (typeof elDetails !== 'undefined' && elDetails) { elDetails.style.visibility = 'visible'; elDetails.style.display = 'block'; }
            const il = document.getElementById('infoLineText');
            if (il) { il.style.visibility = 'visible'; il.style.display = 'block'; }
            document.querySelectorAll('.template-btn').forEach(b => b.classList.toggle('active', b.id === 'tpl-' + stdLayout));
        } else {
            if (typeof clearAllTemplates === 'function') clearAllTemplates();
            if (typeof elBadge !== 'undefined' && elBadge) { elBadge.style.visibility = 'hidden'; elBadge.style.display = 'none'; }
            if (typeof elPrice !== 'undefined' && elPrice) { elPrice.style.visibility = 'hidden'; elPrice.style.display = 'none'; }
            if (typeof elDetails !== 'undefined' && elDetails) { elDetails.style.visibility = 'hidden'; elDetails.style.display = 'none'; }
            const il = document.getElementById('infoLineText');
            if (il) { il.style.visibility = 'hidden'; il.style.display = 'none'; }
        }

        // 6.1. Uygulanan Pro Renk Paletini Geri Yükle
        if (state.lastAppliedPalette) {
            window.lastAppliedPalette = state.lastAppliedPalette;
            if (typeof applyTemplateTheme === 'function' && state.lastAppliedPalette.bg) {
                applyTemplateTheme(
                    state.lastAppliedPalette.bg,
                    state.lastAppliedPalette.accent,
                    state.lastAppliedPalette.titleText || state.lastAppliedPalette.accent || '#ffffff',
                    state.lastAppliedPalette.text,
                    state.lastAppliedPalette.applyBg !== false,
                    state.lastAppliedPalette.glow,
                    state.lastAppliedPalette.name
                );
            }
        }

        // 6.2. Dış Çerçeve ve Neon Ayarlarını Geri Yükle
        if (state.templateFrame && window.TemplateFrame && typeof window.TemplateFrame.apply === 'function') {
            window.TemplateFrame.apply(state.templateFrame);
        }

        // 6.3. Şablon Düzenle Çerçevelerini Geri Yükle (fotoğraf, zoom/pan, 3D ayarları dahil)
        if (Array.isArray(state.tbFrames) && window.TemplateBuilder && typeof window.TemplateBuilder.restoreFrameFromSnapshot === 'function') {
            try {
                document.querySelectorAll('.tb-image-frame').forEach(f => f.remove());
                state.tbFrames.forEach(fData => {
                    try {
                        window.TemplateBuilder.restoreFrameFromSnapshot(fData);
                    } catch (oneErr) {
                        console.warn('[AutoSave] Bir şablon çerçevesi geri yüklenemedi:', oneErr);
                    }
                });
            } catch (tbRestoreErr) {
                console.warn('[AutoSave] Şablon çerçeveleri geri yüklenemedi:', tbRestoreErr);
            }
        }

        // 6.4. Şablon Düzenle Bilgi Kartını Geri Yükle (#tb-active-info-card)
        if (state.tbInfoCard && window.TemplateInfoCard) {
            try {
                const ic = state.tbInfoCard;
                window.TemplateInfoCard.currentTheme = ic.theme || 'luxury-dark';
                window.TemplateInfoCard.userManuallySelectedTheme = true;
                window.TemplateInfoCard.customBg = ic.customBg || null;
                window.TemplateInfoCard.savedFrameSnapshots = [];
                window.TemplateInfoCard.addCard(ic.position || 'bottom', {
                    title: ic.title || undefined,
                    sub: ic.sub || undefined,
                    price: ic.price || undefined,
                    agent: ic.agent || undefined,
                    specs: Array.isArray(ic.specs) && ic.specs.length > 0 ? ic.specs : undefined
                });
                const restoredCard = document.getElementById('tb-active-info-card');
                if (restoredCard) {
                    if (ic.left) restoredCard.style.left = ic.left;
                    if (ic.top) restoredCard.style.top = ic.top;
                    if (ic.width) restoredCard.style.width = ic.width;
                    if (ic.height) restoredCard.style.height = ic.height;
                }
                const themeSel = document.getElementById('tbInfoCardTheme');
                if (themeSel) themeSel.value = window.TemplateInfoCard.currentTheme;
                window.TemplateInfoCard.savedFrameSnapshots = null;
            } catch (icErr) {
                console.warn('[AutoSave] Bilgi kartı geri yüklenemedi:', icErr);
            }
        }

        // 6.1. Global Font Ayarını Geri Yükle
        const fontToRestore = state.currentFont || localStorage.getItem('emlakstudiom_currentFont') || '';
        if (fontToRestore) {
            if (typeof currentFont !== 'undefined') currentFont = fontToRestore;
            window.currentFont = fontToRestore;
            const sel = document.getElementById('fontQuickSelect');
            if (sel) sel.value = fontToRestore;
            document.querySelectorAll('.font-preview').forEach(x => x.classList.toggle('active', x.dataset.family === fontToRestore));
            if (typeof applyFontSettings === 'function') applyFontSettings();
        }

        // 7. Özel Tasarım Elemanlarını Saf Veri Olarak Yeniden Oluştur (100% Temiz & Hatasız)
        const targetCanvasW = (typeof canvasEl !== 'undefined' && canvasEl && parseInt(canvasEl.style.width)) ? parseInt(canvasEl.style.width) : 1920;
        const targetCanvasH = (typeof canvasEl !== 'undefined' && canvasEl && parseInt(canvasEl.style.height)) ? parseInt(canvasEl.style.height) : 1080;
        const uiLayer = document.getElementById('ui-layer') || document.getElementById('canvas-container');

        if (state.customItems && Array.isArray(state.customItems)) {
            state.customItems.forEach(item => {
                if (!item || !item.kind) return;
                
                if (item.kind === 'icon') {
                    const icon = document.createElement('div');
                    icon.className = 'draggable added-icon canvas-el' + (item.isSvg ? ' is-svg-icon' : '');
                    if (item.isSvg) {
                        icon.innerHTML = (typeof window.makeSvgIdsUnique === 'function') ? window.makeSvgIdsUnique(item.char, 'cnv_') : item.char;
                    } else {
                        icon.textContent = item.char;
                    }
                    icon.dataset.label = item.label || ('İkon: ' + (item.isSvg ? 'SVG' : item.char));
                    if (item.dataset) {
                        Object.keys(item.dataset).forEach(k => { icon.dataset[k] = item.dataset[k]; });
                    }
                    const posX = typeof item.left !== 'undefined' ? item.left : Math.round(item.xPercent * targetCanvasW);
                    const posY = typeof item.top !== 'undefined' ? item.top : Math.round(item.yPercent * targetCanvasH);
                    icon.style.position = 'absolute';
                    icon.style.left = posX + 'px';
                    icon.style.top = posY + 'px';
                    icon.style.fontSize = (item.fontSize || 60) + 'px';
                    icon.style.padding = item.padding || '0.28em';
                    icon.style.borderRadius = item.borderRadius || '50%';
                    icon.style.background = item.background || 'rgba(15,23,42,0.6)';
                    icon.style.color = item.color || '#ffffff';
                    icon.style.opacity = '1';
                    icon.style.border = 'none';
                    icon.style.zIndex = '10';
                    icon.style.display = 'inline-flex';
                    icon.style.alignItems = 'center';
                    icon.style.justifyContent = 'center';
                    icon.style.aspectRatio = '1 / 1';
                    icon.style.lineHeight = '1';
                    icon.style.textAlign = 'center';
                    icon.style.visibility = 'visible';
                    icon.style.boxSizing = 'border-box';
                    
                    if (uiLayer) uiLayer.appendChild(icon);
                    if (typeof bindDrag === 'function') bindDrag(icon);
                    if (typeof enableInlineEdit === 'function') enableInlineEdit(icon);
                    if (typeof allIcons !== 'undefined' && Array.isArray(allIcons)) {
                        allIcons.push(icon);
                        if (countEl) countEl.textContent = allIcons.length;
                    }
                } else if (item.kind === 'text') {
                    const el = document.createElement('div');
                    el.className = 'draggable canvas-el';
                    el.textContent = item.text || 'METİN';
                    el.dataset.label = item.label || (item.isBox ? 'Özel Kutu' : 'Serbest Yazı');
                    el.dataset.defaultFont = item.fontSize || '36';
                    el.dataset.rotation = item.rotation || '0';
                    if (item.dataset) {
                        Object.keys(item.dataset).forEach(k => { el.dataset[k] = item.dataset[k]; });
                    }
                    const posX = typeof item.left !== 'undefined' ? item.left : Math.round(item.xPercent * targetCanvasW);
                    const posY = typeof item.top !== 'undefined' ? item.top : Math.round(item.yPercent * targetCanvasH);
                    el.style.position = 'absolute';
                    el.style.left = posX + 'px';
                    el.style.top = posY + 'px';
                    el.style.fontSize = (item.fontSize || 36) + 'px';
                    if (item.width) el.style.width = item.width;
                    if (item.minWidth) el.style.minWidth = item.minWidth;
                    if (item.maxWidth) el.style.maxWidth = item.maxWidth;
                    if (item.minHeight) el.style.minHeight = item.minHeight;
                    if (item.height) el.style.height = item.height;
                    if (item.padding) el.style.padding = item.padding;
                    if (item.borderRadius) el.style.borderRadius = item.borderRadius;
                    if (item.background) el.style.background = item.background;
                    if (item.color) el.style.color = item.color;
                    if (item.border) el.style.border = item.border;
                    if (item.boxShadow) el.style.boxShadow = item.boxShadow;
                    if (item.textShadow) el.style.textShadow = item.textShadow;
                    if (item.backdropFilter) el.style.backdropFilter = item.backdropFilter;
                    if (item.webkitBackdropFilter) el.style.webkitBackdropFilter = item.webkitBackdropFilter;
                    if (item.fontFamily) el.style.fontFamily = item.fontFamily;
                    if (item.fontWeight) el.style.fontWeight = item.fontWeight;
                    if (item.textAlign) el.style.textAlign = item.textAlign;
                    if (item.whiteSpace) el.style.whiteSpace = item.whiteSpace;
                    if (item.lineHeight) el.style.lineHeight = item.lineHeight;
                    if (item.letterSpacing) el.style.letterSpacing = item.letterSpacing;
                    if (item.rotation) {
                        el.dataset.rotation = item.rotation;
                        el.style.transform = `rotate(${item.rotation}deg)`;
                    }
                    if (el.dataset.saberActive === 'true') el.classList.add('neon-text-el');
                    if (item.isTbLayoutText) el.classList.add('tb-layout-text');
                    if (el.dataset.behindMask === 'true') {
                        const backZ = parseInt(el.dataset.layerZIndex, 10);
                        el.style.setProperty('z-index', (!isNaN(backZ) && backZ < 18) ? String(backZ) : '12', 'important');
                    } else {
                        el.style.zIndex = item.isTbLayoutText ? '300' : '9999';
                    }
                    el.style.display = 'block';
                    el.style.boxSizing = 'border-box';
                    el.style.overflow = 'visible';
                    el.style.visibility = 'visible';
                    
                    if (uiLayer) uiLayer.appendChild(el);
                    if (typeof bindDrag === 'function') bindDrag(el);
                    if (typeof enableInlineEdit === 'function') enableInlineEdit(el);
                    if (typeof window.addTextHandles === 'function') window.addTextHandles(el);
                    el.addEventListener('dblclick', () => {
                        if (typeof switchTab === 'function') switchTab('element');
                    });
                } else if (item.kind === 'extra-logo' && item.src) {
                    const wrap = document.createElement('div');
                    wrap.className = 'draggable canvas-el extra-logo-el';
                    wrap.dataset.label = item.label || 'Stüdyo Logosu';
                    wrap.dataset.logoSrc = item.src;
                    if (item.dataset) {
                        Object.keys(item.dataset).forEach(k => { wrap.dataset[k] = item.dataset[k]; });
                    }
                    const posX = typeof item.left !== 'undefined' ? item.left : Math.round((item.xPercent || 0) * targetCanvasW);
                    const posY = typeof item.top !== 'undefined' ? item.top : Math.round((item.yPercent || 0) * targetCanvasH);
                    wrap.style.position = 'absolute';
                    wrap.style.left = posX + 'px';
                    wrap.style.top = posY + 'px';
                    wrap.style.width = item.width || '180px';
                    wrap.style.height = 'auto';
                    wrap.style.lineHeight = '0';
                    wrap.style.userSelect = 'none';
                    wrap.style.cursor = 'move';
                    wrap.style.zIndex = item.zIndex || '99990';
                    wrap.style.pointerEvents = 'auto';
                    if (item.rotation) {
                        wrap.dataset.rotation = item.rotation;
                        wrap.style.transform = `rotate(${item.rotation}deg)`;
                    }
                    const im = document.createElement('img');
                    im.src = item.src;
                    im.alt = '';
                    im.style.width = '100%';
                    im.style.height = 'auto';
                    im.style.display = 'block';
                    im.style.pointerEvents = 'none';
                    im.style.borderRadius = 'inherit';
                    im.style.objectFit = 'contain';
                    wrap.appendChild(im);
                    if (uiLayer) uiLayer.appendChild(wrap);
                    if (typeof bindDrag === 'function') bindDrag(wrap);
                } else if (item.kind === 'callout' || item.kind === 'shape') {
                    const workArea = document.getElementById('canvas-container') || document.getElementById('workArea');
                    if (workArea && item.html) {
                        const wrap = document.createElement('div');
                        if (item.kind === 'shape') {
                            wrap.className = 'canvas-el draggable shape-el';
                        } else {
                            wrap.className = item.isNeon ? 'co-neon-block draggable' : 'callout-wrap svg-callout draggable';
                        }
                        wrap.innerHTML = sanitizeRestoredHtml(item.html); if (item.kind === 'shape') { wrap.querySelectorAll('.text-handle, .callout-resizer, .callout-rotator, .callout-controls, .callout-lock-btn, .callout-select-border').forEach(h => h.remove()); }
                        const posX = typeof item.left !== 'undefined' ? item.left : Math.round(item.xPercent * targetCanvasW);
                        const posY = typeof item.top !== 'undefined' ? item.top : Math.round(item.yPercent * targetCanvasH);
                        wrap.style.position = 'absolute';
                        wrap.style.left = posX + 'px';
                        wrap.style.top = posY + 'px';
                        wrap.style.width = (item.width || 240) + 'px';
                        wrap.style.height = (item.height || 120) + 'px';
                        wrap.style.transform = `rotate(${item.rotation || 0}deg) scale(${item.scale || 1.0})`;
                        wrap.style.zIndex = '500';
                        wrap.style.cursor = 'move';
                        wrap.style.display = 'block';
                        wrap.style.visibility = 'visible';

                        wrap.dataset.origCanvasW = targetCanvasW;
                        wrap.dataset.origCanvasH = targetCanvasH;
                        wrap.dataset.userScale = item.userScale || item.scale || 1.0;
                        wrap.dataset.scale = item.scale || 1.0;
                        wrap.dataset.rotation = item.rotation || 0;
                        if (item.dataset) {
                            Object.keys(item.dataset).forEach(k => { wrap.dataset[k] = item.dataset[k]; });
                            if (item.kind === 'shape') {
                                const bgRgba = (typeof window.hexToRgba === 'function') ? window.hexToRgba(wrap.dataset.bgColor, wrap.dataset.bgOpacity || '100') : wrap.dataset.bgColor;
                                const bcRgba = (typeof window.hexToRgba === 'function') ? window.hexToRgba(wrap.dataset.borderColor, wrap.dataset.borderOpacity || '100') : wrap.dataset.borderColor;
                                wrap.style.setProperty('--shape-bg', bgRgba);
                                wrap.style.setProperty('--shape-border', bcRgba);
                                wrap.style.setProperty('--shape-border-width', (wrap.dataset.borderWidth || '0') + 'px');
                                wrap.style.opacity = (wrap.dataset.opacity || '100') / 100;
                            }
                        }

                        workArea.appendChild(wrap);
                        if (!item.isNeon && typeof window.rebindSVGCallout === 'function') {
                            window.rebindSVGCallout(wrap);
                        } else if (item.isNeon && typeof window.rebindNeonCallout === 'function') {
                            window.rebindNeonCallout(wrap);
                        }
                    }
                } else if (item.kind === 'qr' && item.src) {
                    const renderLayer = document.getElementById('canvas-container') || uiLayer;
                    if (renderLayer) {
                        const qrImg = document.createElement('img');
                        qrImg.src = item.src;
                        qrImg.className = 'draggable canvas-el';
                        qrImg.style.position = 'absolute';
                        qrImg.style.left = (typeof item.left !== 'undefined' ? item.left : Math.round(item.xPercent * targetCanvasW)) + 'px';
                        qrImg.style.top = (typeof item.top !== 'undefined' ? item.top : Math.round(item.yPercent * targetCanvasH)) + 'px';
                        qrImg.style.width = item.width || '150px';
                        qrImg.style.height = item.height || 'auto';
                        qrImg.style.aspectRatio = '1 / 1';
                        qrImg.style.zIndex = item.zIndex || '50';
                        qrImg.style.cursor = 'grab';
                        qrImg.style.objectFit = 'contain';
                        if (item.rotation) qrImg.style.transform = `rotate(${item.rotation}deg)`;
                        if (item.dataset) Object.keys(item.dataset).forEach(k => { qrImg.dataset[k] = item.dataset[k]; });
                        if (!qrImg.dataset.type) qrImg.dataset.type = 'qr';
                        renderLayer.appendChild(qrImg);
                        if (typeof makeDraggable === 'function') makeDraggable(qrImg);
                        else if (typeof bindDrag === 'function') bindDrag(qrImg);
                    }
                } else if (item.kind === 'custom-badge' && window.CustomBadges && typeof window.CustomBadges.addToCanvas === 'function') {
                    window.CustomBadges.addToCanvas({
                        id: item.dataset?.id || ('cbg_' + Date.now()),
                        name: item.label || 'Özel Rozet',
                        dataUrl: item.badgeDataUrl,
                        naturalW: parseFloat(item.naturalW) || 200,
                        naturalH: parseFloat(item.naturalH) || 200,
                        aspect: parseFloat(item.aspectRatio) || undefined
                    }, {
                        left: typeof item.left !== 'undefined' ? item.left : Math.round(item.xPercent * targetCanvasW),
                        top: typeof item.top !== 'undefined' ? item.top : Math.round(item.yPercent * targetCanvasH),
                        width: item.width,
                        scale: item.scale,
                        rotation: item.rotation,
                        opacity: item.opacity,
                        shadow: item.shadow,
                        margin: item.margin,
                        neon: item.neon,
                        neonColor: item.neonColor,
                        neonSize: item.neonSize,
                        neonIntensity: item.neonIntensity,
                        flippedH: item.flippedH
                    });
                }
            });
        }
        
        if (typeof window.healSvgElementIds === 'function') { try { window.healSvgElementIds(document.getElementById('canvas-container')); } catch(e){} }
        // Re-create DOM SVG elements for drawPaths
        if (activeDrawPaths && activeDrawPaths.length > 0) {
            document.querySelectorAll('#canvas-container .editable-draw, #ui-layer .editable-draw').forEach(el => el.remove());
            activeDrawPaths.forEach((p, idx) => {
                const createFn = (typeof createSVGFromPath === 'function') ? createSVGFromPath : window.createSVGFromPath;
                if (typeof createFn === 'function') {
                    const el = createFn(p);
                    if (el) {
                        p.el = el;
                        el.dataset.pathIndex = idx;
                        if (p.elId) el.id = p.elId;
                        if (typeof allIcons !== 'undefined' && !allIcons.includes(el)) {
                            allIcons.push(el);
                        }
                    }
                }
            });
            if (typeof allIcons !== 'undefined') {
                const countEl = document.getElementById('iconCount');
                if (countEl) countEl.textContent = allIcons.length;
            }
        }

        // 7.1. İlana Hazır Ögeler (Smart Suggestions) Geri Yükleme
        if (state.lastParsedData) window.lastParsedData = state.lastParsedData;
        window.smartBadges = (state.smartBadges && Array.isArray(state.smartBadges)) ? state.smartBadges : [];
        window.smartMatchedCallouts = (state.smartMatchedCallouts && Array.isArray(state.smartMatchedCallouts)) ? state.smartMatchedCallouts : [];
        window.smartMatchedIcons = (state.smartMatchedIcons && Array.isArray(state.smartMatchedIcons)) ? state.smartMatchedIcons : [];
        window.smartDefaultFramedText = state.smartDefaultFramedText || '';

        if (typeof window.renderSmartSuggestionsUI === 'function') {
            window.renderSmartSuggestionsUI();
        }

        // 8. Render & Redraw Güncellemeleri
        if(state.photoCurves && window.PhotoCurvesManager && typeof window.PhotoCurvesManager.setState === 'function') {
            window.PhotoCurvesManager.setState(state.photoCurves);
        }
        if(state.photoMasks && window.PhotoMasksManager && typeof window.PhotoMasksManager.setState === 'function') {
            window.PhotoMasksManager.setState(state.photoMasks);
        }
        if (window.ForegroundMask && typeof window.ForegroundMask.restoreData === 'function') {
            window.ForegroundMask.restoreData(state.foregroundMask || null);
        }
        if(typeof applyPhotoFilters === 'function') applyPhotoFilters();
        if(typeof renderData === 'function') renderData();

        // 🌟 KRİTİK: Kullanıcının son kaydettiği şablon öğelerinin konum, stil ve metinlerini uygula
        if (state.templateElements) {
            const te = state.templateElements;
            const curBadge = document.getElementById('elBadge');
            const curPrice = document.getElementById('elPrice');
            const curDetails = document.getElementById('elDetails');
            const curInfoLine = document.getElementById('infoLineText');
            const curLogo = document.getElementById('elLogo');

            if (te.badge && curBadge) {
                if (te.badge.style) curBadge.setAttribute('style', te.badge.style);
                if (te.badge.html) curBadge.innerHTML = sanitizeRestoredHtml(te.badge.html);
                else if (te.badge.text) curBadge.innerText = te.badge.text;
                curBadge.style.visibility = (te.badge.visible !== false) ? 'visible' : 'hidden';
                curBadge.style.display = (te.badge.visible !== false) ? 'block' : 'none';
                if (typeof bindDrag === 'function') bindDrag(curBadge);
            }
            if (te.price && curPrice) {
                if (te.price.style) curPrice.setAttribute('style', te.price.style);
                if (te.price.html) curPrice.innerHTML = sanitizeRestoredHtml(te.price.html);
                else if (te.price.text) curPrice.innerText = te.price.text;
                curPrice.style.visibility = (te.price.visible !== false) ? 'visible' : 'hidden';
                curPrice.style.display = (te.price.visible !== false) ? 'block' : 'none';
                if (typeof bindDrag === 'function') bindDrag(curPrice);
            }
            if (te.details && curDetails) {
                if (te.details.style) curDetails.setAttribute('style', te.details.style);
                if (te.details.html) curDetails.innerHTML = sanitizeRestoredHtml(te.details.html);
                curDetails.style.visibility = (te.details.visible !== false) ? 'visible' : 'hidden';
                curDetails.style.display = (te.details.visible !== false) ? 'block' : 'none';
                if (typeof bindDrag === 'function') bindDrag(curDetails);
            }
            if (te.infoLineHtml && curInfoLine) {
                curInfoLine.innerHTML = sanitizeRestoredHtml(te.infoLineHtml);
                curInfoLine.style.visibility = 'visible';
                curInfoLine.style.display = 'block';
            }
            if (te.logo && curLogo) {
                if (te.logo.style) curLogo.setAttribute('style', te.logo.style);
                curLogo.style.display = (te.logo.visible !== false) ? 'block' : 'none';
                curLogo.style.visibility = (te.logo.visible !== false) ? 'visible' : 'hidden';
                if (typeof bindDrag === 'function') bindDrag(curLogo);
            }
        }

        if(typeof applyPhotoPos === 'function') applyPhotoPos();
        if(typeof resizeCanvas === 'function') resizeCanvas();
        if(typeof redrawAll === 'function') redrawAll();
        if(typeof updateDrawHistory === 'function') updateDrawHistory();
        if(typeof window.renderLayers === 'function') window.renderLayers();
        if(fontToRestore && typeof applyFontSettings === 'function') applyFontSettings();
        if(typeof window.resetCanvasZoom === 'function') window.resetCanvasZoom();

        // 8.1. 3D Düzlem & Metin Katmanını Geri Yükle
        if (state.threeDData) {
            if (window.ThreeDEngine && typeof window.ThreeDEngine.restoreData === 'function') {
                window.ThreeDEngine.restoreData(state.threeDData);
            } else {
                window._pendingRestore3DData = state.threeDData;
                if (typeof window.load3DEngineImmediately === 'function') {
                    window.load3DEngineImmediately();
                }
            }
        }

        // 9. Çizim Modunu Kapat ve Çizimleri Tıklanabilir Yap
        if (typeof setDrawMode === 'function') setDrawMode('off');

        showAutoSaveIndicator();
        const autoInd = document.getElementById('autosave-indicator');
        if (autoInd) autoInd.innerHTML = '✓ Çalışmanız geri yüklendi';

    } catch(e) {
        console.error("AutoSave Restore error:", e);
        alert("Kurtarma başarısız: " + e.message);
    } finally {
        setTimeout(() => {
            if (typeof window.hideAppLoading === 'function') {
                window.hideAppLoading();
            } else if (typeof hideExportLoading === 'function') {
                hideExportLoading();
            }
            setTimeout(() => {
                window.isRestoringState = false;
            }, 200);
        }, 500);
    }
}

function showRecoveryModal(savedData) {
    // Başlangıç yükleyicisini hemen kaldır ki modalın üstünü kapatmasın
    const initLoader = document.getElementById('initialAppLoader');
    if (initLoader) initLoader.remove();

    const modalHtml = `
        <div id="recoveryModal" style="position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(10,14,26,0.96); z-index:100000000; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(20px); -webkit-backdrop-filter:blur(20px);">
            <div class="export-loader-card" style="max-width:420px; padding:32px 36px; text-align:center; border:1px solid rgba(0,210,255,0.35); box-shadow:0 25px 60px rgba(0,0,0,0.85), 0 0 35px rgba(0,210,255,0.2); border-radius:20px; background:rgba(18,22,38,0.95); animation:loaderPopIn 0.22s cubic-bezier(0.16, 1, 0.3, 1);">
                <div style="width:58px; height:58px; border-radius:50%; background:rgba(0,210,255,0.1); border:1.5px solid rgba(0,210,255,0.4); display:flex; align-items:center; justify-content:center; margin:0 auto 16px; box-shadow:0 0 20px rgba(0,210,255,0.25);">
                    <i class="fa-solid fa-clock-rotate-left" style="font-size:24px; color:#00d2ff;"></i>
                </div>
                <h3 style="color:#ffffff; margin:0 0 8px 0; font-size:18px; font-weight:700; letter-spacing:-0.2px; font-family:'Plus Jakarta Sans','Space Grotesk',sans-serif;">Yarım Kalan Çalışmanız Var</h3>
                <p style="color:#94a3b8; font-size:13.5px; margin:0 0 24px 0; line-height:1.55;">Önceki oturumunuzdan kaydedilmiş bir taslak bulundu. Kaldığınız yerden devam etmek ister misiniz?</p>
                <div style="display:flex; gap:12px; width:100%;">
                    <button id="btnRecover" style="flex:1; background:linear-gradient(135deg, #0ea5e9, #6366f1); color:#fff; border:none; padding:12px 16px; border-radius:10px; font-weight:700; font-size:13px; cursor:pointer; box-shadow:0 8px 20px rgba(14,165,233,0.35); transition:all 0.2s;">✨ Evet, Geri Yükle</button>
                    <button id="btnDiscard" style="flex:1; background:rgba(30,41,59,0.85); color:#cbd5e1; border:1px solid rgba(255,255,255,0.12); padding:12px 16px; border-radius:10px; font-weight:600; font-size:13px; cursor:pointer; transition:all 0.2s;">🗑️ Hayır, Temizle</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    document.getElementById('btnRecover').onclick = async () => {
        // 1. Önce ANINDA yeni şık yükleme ekranını aç
        if (typeof window.showAppLoading === 'function') {
            window.showAppLoading('Çalışmanız Yükleniyor...', 'Lütfen bekleyin, tasarım ve katmanlar hazırlanıyor...');
        } else if (typeof showExportLoading === 'function') {
            showExportLoading('Çalışmanız Yükleniyor...', 'Lütfen bekleyin, tasarım ve katmanlar hazırlanıyor...');
        }
        
        // 2. Modalı kaldır
        const modal = document.getElementById('recoveryModal');
        if (modal) modal.remove();
        
        await new Promise(r => setTimeout(r, 60));
        
        // 3. Durumu geri yükle
        await applyRestoredState(savedData.state);
        
        // 4. Otomatik kaydı tekrar başlat
        startAutoSaveTimer();
    };
    
    document.getElementById('btnDiscard').onclick = async () => {
        if (typeof window.showAppLoading === 'function') {
            window.showAppLoading('Yeni Çalışma Başlatılıyor...', 'Tuval ve alanlar sıfırlanıyor...');
        }
        const modal = document.getElementById('recoveryModal');
        if (modal) modal.remove();
        await deleteStateFromDB();
        startAutoSaveTimer();
        setTimeout(() => {
            if (typeof window.hideAppLoading === 'function') {
                window.hideAppLoading(150);
            }
        }, 300);
    };
}

function startAutoSaveTimer() {
    if (autoSaveInterval) clearInterval(autoSaveInterval);
    autoSaveInterval = setInterval(performAutoSave, 5000); // 5 seconds
}

// Boot Sequence
async function bootAutoSave() {
    try {
        await initAutoSaveDB();
        const savedData = await loadStateFromDB();
        
        if (savedData && savedData.state && savedData.timestamp > Date.now() - 24 * 60 * 60 * 1000) {
            window._lastAutoSavedDraft = savedData;
            // Açılışta rahatsız edici tam ekran penceresi açma: son taslağı sessizce Proje Geçmişi'ne yedekle.
            // Kullanıcı isterse yan paneldeki "Proje Geçmişi" bölümünden geri dönebilir.
            try {
                const hist = await getHistoryFromDB();
                const newestTs = (hist && hist.length > 0) ? hist[0].timestamp : 0;
                if (!newestTs || Math.abs(savedData.timestamp - newestTs) > 60000) {
                    await saveHistoryToDB(savedData.state);
                }
            } catch (_) {}
        }
        startAutoSaveTimer();
    } catch(err) {
        console.error('AutoSave boot failed:', err);
    }
}

window.restoreLastAutoSave = async function() {
    try {
        const savedData = window._lastAutoSavedDraft || await loadStateFromDB();
        if (savedData && savedData.state) {
            if (typeof window.showAppLoading === 'function') {
                window.showAppLoading('Çalışmanız Yükleniyor...', 'Lütfen bekleyin, tasarım ve katmanlar hazırlanıyor...');
            }
            await applyRestoredState(savedData.state);
            startAutoSaveTimer();
            return true;
        } else {
            alert('Kayıtlı otomatik taslak bulunamadı.');
            return false;
        }
    } catch(e) {
        console.error('Taslak geri yüklenemedi:', e);
        return false;
    }
};

// Add event listener safely
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootAutoSave);
} else {
    bootAutoSave();
}

let _lastUnloadSaveTime = 0;
function safeUnloadAutoSave() {
    if (!window.isRestoringState && typeof performAutoSave === 'function') {
        const now = Date.now();
        if (now - _lastUnloadSaveTime > 2500) {
            _lastUnloadSaveTime = now;
            performAutoSave();
        }
    }
}

window.addEventListener('beforeunload', safeUnloadAutoSave);
window.addEventListener('pagehide', safeUnloadAutoSave);




// --- PROJE GEÇMİŞİ (UI YÖNETİMİ) ---

function formatTimestamp(ts) {
    const d = new Date(ts);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const timeStr = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    
    if (d.toDateString() === today.toDateString()) {
        return "Bugün " + timeStr;
    } else if (d.toDateString() === yesterday.toDateString()) {
        return "Dün " + timeStr;
    } else {
        return d.toLocaleDateString('tr-TR') + " " + timeStr;
    }
}

window.renderProjectHistory = function() { return _renderProjectHistoryImpl(); };
async function _renderProjectHistoryImpl() {
    const container = document.getElementById('projectHistoryContainer');
    if (!container) return;
    
    container.innerHTML = '<div style="font-size:11px; color:#94a3b8; text-align:center; padding:10px;">Geçmiş kayıtlar yükleniyor...</div>';
    
    try {
        const history = await getHistoryFromDB();
        if (!history || history.length === 0) {
            container.innerHTML = '<div style="font-size:11px; color:#94a3b8; text-align:center; padding:10px;">Henüz geçmiş kayıt bulunmuyor. Sistem arka planda otomatik kayıt aldıkça burada listelenecektir.</div>';
            return;
        }
        
        container.innerHTML = '';
        history.forEach((record, index) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn-action' + (index === 0 ? ' btn-blue' : '');
            btn.style.textAlign = 'left';
            btn.style.padding = '8px 12px';
            btn.style.display = 'flex';
            btn.style.justifyContent = 'space-between';
            btn.style.alignItems = 'center';
            btn.style.width = '100%';
            btn.style.marginBottom = '4px';
            
            const dateStr = formatTimestamp(record.timestamp);
            btn.innerHTML = '<span><i class="fa-solid fa-clock-rotate-left"></i> ' + dateStr + '</span> <span style="font-size:10px; opacity:0.8;">Geri Yükle</span>';
            
            btn.onclick = async () => {
                let confirmed = false;
                if (window.AppDialog && typeof window.AppDialog.confirm === 'function') {
                    confirmed = await window.AppDialog.confirm({
                        title: 'Projeyi Geri Yükle',
                        message: dateStr + ' tarihli projeye geri dönmek istediğinize emin misiniz? Mevcut değişiklikleriniz kaybolabilir.',
                        icon: 'fa-clock-rotate-left',
                        confirmText: 'Geri Yükle',
                        cancelText: 'Vazgeç'
                    });
                } else {
                    confirmed = confirm(dateStr + ' tarihli projeye geri dönmek istediğinize emin misiniz? Mevcut değişiklikleriniz kaybolabilir.');
                }
                if (confirmed) {
                    try {
                        const state = await loadHistoryStateFromDB(record.id);
                        await applyRestoredState(state.state);
                        if (typeof window.showAppToast === 'function') {
                            window.showAppToast('Proje geçmişten başarıyla yüklendi', 'success');
                        } else {
                            alert('Proje geçmişten başarıyla yüklendi');
                        }
                    } catch(e) {
                        if (typeof window.showAppToast === 'function') {
                            window.showAppToast('Kayıt yüklenemedi: ' + e, 'error');
                        } else {
                            alert('Hata: Kayıt yüklenemedi: ' + e);
                        }
                    }
                }
            };
            container.appendChild(btn);
        });
        
    } catch(err) {
        container.innerHTML = '<div style="font-size:11px; color:#ef4444; text-align:center; padding:10px;">Geçmiş yüklenirken hata oluştu.</div>';
    }
}


