/**
 * ============================================================================
 * Emlak Stüdyom — Sıfır-Tahribatlı Çift Dil Motoru (TR / EN i18n Core)
 * core/i18n.js
 * ============================================================================
 * - Tarayıcı diline göre otomatik TR / EN algılama (?lang -> localStorage -> navigator.language)
 * - İkon, event listener ve kullanıcı tasarımını koruyan Safe Text-Node Walker
 * - WeakMap tabanlı %100 kayıpsız EN <-> TR anlık geçiş (sayfa yenilemesiz)
 * - Yalnızca EN modunda aktif olan childList MutationObserver (sağ tık menüleri & modallar için)
 * - Anlık geri dönüş şalteri: window.ES_I18N_ENABLED = false
 */
(function (window, document) {
    'use strict';

    if (window.ES_I18N) return;

    if (window.ES_I18N_ENABLED === undefined) {
        window.ES_I18N_ENABLED = true;
    }

    const STORAGE_KEY = 'es_lang';
    const BUNDLE_VERSION = '20261227-4';
    const TRANSLATABLE_ATTRS = ['title', 'placeholder', 'data-tooltip', 'aria-label', 'alt', 'data-cat-title'];
    const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE']);

    window.ES_LOCALES = window.ES_LOCALES || {
        en: {
            keys: Object.create(null),
            phrases: Object.create(null),
            svgTerms: Object.create(null),
            patterns: []
        }
    };

    const normPhraseMap = new Map();
    const origTextMap = new WeakMap();
    const enTextMap = new WeakMap();
    const origAttrMap = new WeakMap();
    const enAttrMap = new WeakMap();
    const loadedBundles = new Set();
    let loadingPromise = null;
    let observer = null;
    let rafPending = false;
    const pendingRoots = new Set();

    function collapseWs(s) {
        return String(s || '').replace(/[\u00A0\s]+/g, ' ').trim();
    }

    function normKey(s) {
        return collapseWs(s).toLocaleLowerCase('tr-TR');
    }

    function isAllCapsTr(s) {
        const clean = collapseWs(s);
        if (clean.length < 2) return false;
        if (!/[A-ZÇĞİÖŞÜ]/.test(clean)) return false;
        return clean === clean.toLocaleUpperCase('tr-TR') && clean !== clean.toLocaleLowerCase('tr-TR');
    }

    function isPureSkippable(s) {
        if (!s || s.length < 2) return true;
        if (/^[\d\s.,:%+\-*/=()•·|<>°₺$€£#&@!?[\]{}'"`~\\]+$/.test(s) && !/₺/.test(s)) return true;
        if (/^\d+(\.\d+)?\s*(px|%|deg|°|sn|ms|mb|kb|gb|x|m²|m2|m|km)$/i.test(s) && !/\bsn\b/i.test(s)) return true;
        if (!/\s/.test(s.trim()) && /^(https?:\/\/|mailto:|tel:|www\.)$/i.test(s.trim())) return true;
        if (!/\s/.test(s.trim()) && /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(s.trim()) && !/^ornek@email\.com$/i.test(s.trim())) return true;
        return false;
    }

    function registerLocale(lang, payload) {
        if (lang !== 'en' || !payload) return;
        const target = window.ES_LOCALES.en;
        if (payload.keys && typeof payload.keys === 'object') {
            Object.assign(target.keys, payload.keys);
        }
        if (payload.svgTerms && typeof payload.svgTerms === 'object') {
            for (const [k, v] of Object.entries(payload.svgTerms)) {
                if (!k || !v) continue;
                target.svgTerms[k] = v;
                const ck = collapseWs(k);
                if (!target.phrases[ck]) target.phrases[ck] = v;
                normPhraseMap.set(normKey(ck), v);
            }
        }
        if (payload.phrases && typeof payload.phrases === 'object') {
            for (const [k, v] of Object.entries(payload.phrases)) {
                if (!k || v === undefined || v === null) continue;
                const ck = collapseWs(k);
                target.phrases[ck] = String(v);
                normPhraseMap.set(normKey(ck), String(v));
            }
        }
        if (Array.isArray(payload.patterns)) {
            for (const pat of payload.patterns) {
                if (Array.isArray(pat) && pat[0] instanceof RegExp) {
                    target.patterns.push(pat);
                }
            }
        }
    }

    function resolveInitialLang() {
        if (window.ES_I18N_ENABLED === false) return 'tr';
        try {
            const params = new URLSearchParams(window.location.search || '');
            const qLang = (params.get('lang') || '').toLowerCase();
            if (qLang === 'en' || qLang === 'tr') {
                if (params.get('ephemeral') !== '1') {
                    try { localStorage.setItem(STORAGE_KEY, qLang); } catch (_) {}
                }
                return qLang;
            }
        } catch (_) {}

        try {
            const saved = (localStorage.getItem(STORAGE_KEY) || '').toLowerCase();
            if (saved === 'en' || saved === 'tr') return saved;
        } catch (_) {}

        try {
            const navList = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'tr'];
            const primary = String(navList[0] || 'tr').toLowerCase();
            return primary.startsWith('tr') ? 'tr' : 'en';
        } catch (_) {
            return 'tr';
        }
    }

    let currentLang = resolveInitialLang();

    function lookupCorePhrase(clean) {
        if (!clean || isPureSkippable(clean)) return null;
        const dict = window.ES_LOCALES.en;

        // 1. Exact collapsed match
        if (dict.phrases[clean] !== undefined) {
            return dict.phrases[clean];
        }

        // 2. Normalized case-insensitive match (preserves ALL-CAPS in English)
        const nk = normKey(clean);
        if (normPhraseMap.has(nk)) {
            const hit = normPhraseMap.get(nk);
            if (isAllCapsTr(clean)) {
                return hit.toUpperCase();
            }
            return hit;
        }

        // 3. Regex pattern rules
        for (let i = 0; i < dict.patterns.length; i++) {
            const [re, rep] = dict.patterns[i];
            if (re.test(clean)) {
                const out = typeof rep === 'function' ? clean.replace(re, rep) : clean.replace(re, rep);
                if (out !== clean) {
                    return isAllCapsTr(clean) ? out.toUpperCase() : out;
                }
            }
        }
        return null;
    }

    function translateSegment(seg) {
        const clean = collapseWs(seg);
        if (!clean || isPureSkippable(clean)) return null;

        const direct = lookupCorePhrase(clean);
        if (direct !== null) return direct;

        // Outer punctuation / symbol / emoji wrapper preservation: e.g. "+ Ekle", "Kalınlık:", "(Varsayılan: %20)"
        const m = clean.match(/^([+\-•·▸►✓✔✕✖×★☆⚡🤖✨📸🏠🏢📐🎙️🪄🔒🔓👑💡⚠️🎯🚀🔍📂🗑️↩️↪️(\s«"']+)([\s\S]+?)([:;.!?…)\s»"']*)$/) ||
                  clean.match(/^()([\s\S]+?)([:;.!?…)]+)$/);
        if (m) {
            const pre = m[1] || '';
            const body = collapseWs(m[2] || '');
            const suf = m[3] || '';
            if (body && body !== clean) {
                const inner = lookupCorePhrase(body);
                if (inner !== null) {
                    const spaceAfterPre = (pre && /\s$/.test(m[1])) ? '' : '';
                    return pre + spaceAfterPre + inner + suf;
                }
            }
        }
        return null;
    }

    function translateString(raw) {
        if (raw === null || raw === undefined) return raw;
        const str = String(raw);
        if (!str.trim()) return str;

        const wsMatch = str.match(/^(\s*)([\s\S]*?)(\s*)$/);
        const lead = wsMatch ? wsMatch[1] : '';
        const mid = wsMatch ? wsMatch[2] : str;
        const trail = wsMatch ? wsMatch[3] : '';

        const direct = translateSegment(mid);
        if (direct !== null) return lead + direct + trail;

        // Multiline placeholder / text block fallback (e.g. textarea placeholders with \n)
        if (mid.includes('\n')) {
            const lines = mid.split('\n');
            let changedAny = false;
            const mappedLines = lines.map(ln => {
                const trLn = translateString(ln);
                if (trLn !== null && trLn !== ln) { changedAny = true; return trLn; }
                return ln;
            });
            if (changedAny) return lead + mappedLines.join('\n') + trail;
        }

        // Composite separator fallback: " | ", " • ", " · ", " — ", " - "
        const seps = [' | ', ' • ', ' · ', ' — ', ' / '];
        for (const sep of seps) {
            if (mid.includes(sep)) {
                const parts = mid.split(sep);
                let changed = false;
                const mapped = parts.map(p => {
                    const tr = translateSegment(p);
                    if (tr !== null) { changed = true; return tr; }
                    if (p.includes(': ')) {
                        const kv = p.split(': ');
                        if (kv.length === 2) {
                            const kTr = translateSegment(kv[0]);
                            const vTr = translateSegment(kv[1]);
                            if (kTr !== null || vTr !== null) {
                                changed = true;
                                return (kTr !== null ? kTr : kv[0]) + ': ' + (vTr !== null ? vTr : kv[1]);
                            }
                        }
                    }
                    return p;
                });
                if (changed) return lead + mapped.join(sep) + trail;
            }
        }

        // Key: Value fallback ("AI Net: Açık" -> "AI Sharp: On")
        if (mid.includes(': ')) {
            const idx = mid.indexOf(': ');
            const left = mid.slice(0, idx);
            const right = mid.slice(idx + 2);
            const lTr = translateSegment(left);
            const rTr = translateSegment(right);
            if (lTr !== null || rTr !== null) {
                return lead + (lTr !== null ? lTr : left) + ': ' + (rTr !== null ? rTr : right) + trail;
            }
        }

        return null;
    }

    function t(keyOrTr, vars) {
        if (keyOrTr === null || keyOrTr === undefined) return '';
        const str = String(keyOrTr);
        let out = str;
        if (currentLang === 'en' && window.ES_I18N_ENABLED !== false) {
            const dict = window.ES_LOCALES.en;
            if (dict.keys[str] !== undefined) {
                out = dict.keys[str];
            } else {
                const tr = translateString(str);
                if (tr !== null) out = tr;
            }
        }
        if (vars && typeof vars === 'object') {
            for (const [k, v] of Object.entries(vars)) {
                out = out.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v));
            }
        }
        return out;
    }

    function isProtectedElement(el) {
        if (!el || el.nodeType !== 1) return false;
        if (SKIP_TAGS.has(el.tagName)) return true;
        if (el.dataset && (el.dataset.i18nSkip === 'true' || el.dataset.userEdited === '1')) return true;
        if (el.isContentEditable && document.activeElement === el) return true;
        if (el.closest && el.closest('[data-i18n-skip="true"], [data-user-edited="1"], .leaflet-tile-pane, .leaflet-overlay-pane')) return true;
        return false;
    }

    function translateElementAttrs(el) {
        if (!el || el.nodeType !== 1 || isProtectedElement(el)) return;

        // Explicit data-i18n key support on leaf text nodes
        if (el.dataset && el.dataset.i18n) {
            const keyVal = window.ES_LOCALES.en.keys[el.dataset.i18n];
            if (keyVal !== undefined) {
                for (let c = el.firstChild; c; c = c.nextSibling) {
                    if (c.nodeType === 3 && c.nodeValue.trim()) {
                        const cur = c.nodeValue;
                        if (!origTextMap.has(c) || (enTextMap.has(c) && cur !== enTextMap.get(c))) {
                            origTextMap.set(c, cur);
                        }
                        const ws = cur.match(/^(\s*)[\s\S]*?(\s*)$/);
                        const nextVal = (ws ? ws[1] : '') + keyVal + (ws ? ws[2] : '');
                        enTextMap.set(c, nextVal);
                        if (cur !== nextVal) c.nodeValue = nextVal;
                        break;
                    }
                }
            }
        }

        for (let i = 0; i < TRANSLATABLE_ATTRS.length; i++) {
            const attr = TRANSLATABLE_ATTRS[i];
            if (!el.hasAttribute(attr)) continue;
            const cur = el.getAttribute(attr);
            if (!cur || !cur.trim()) continue;

            let oMap = origAttrMap.get(el);
            let eMap = enAttrMap.get(el);
            if (!oMap) { oMap = new Map(); origAttrMap.set(el, oMap); }
            if (!eMap) { eMap = new Map(); enAttrMap.set(el, eMap); }

            if (!oMap.has(attr) || (eMap.has(attr) && cur !== eMap.get(attr))) {
                oMap.set(attr, cur);
            }
            const baseTr = oMap.get(attr);
            const nextVal = translateString(baseTr);
            if (nextVal !== null) {
                eMap.set(attr, nextVal);
                if (cur !== nextVal) el.setAttribute(attr, nextVal);
            }
        }

        if (el.tagName === 'INPUT') {
            const tp = (el.getAttribute('type') || '').toLowerCase();
            if ((tp === 'button' || tp === 'submit' || tp === 'reset') && el.value) {
                let oMap = origAttrMap.get(el);
                let eMap = enAttrMap.get(el);
                if (!oMap) { oMap = new Map(); origAttrMap.set(el, oMap); }
                if (!eMap) { eMap = new Map(); enAttrMap.set(el, eMap); }
                if (!oMap.has('value') || (eMap.has('value') && el.value !== eMap.get('value'))) {
                    oMap.set('value', el.value);
                }
                const nextVal = translateString(oMap.get('value'));
                if (nextVal !== null) {
                    eMap.set('value', nextVal);
                    if (el.value !== nextVal) el.value = nextVal;
                }
            }
        }
    }

    function restoreElementAttrs(el) {
        if (!el || el.nodeType !== 1) return;
        const oMap = origAttrMap.get(el);
        const eMap = enAttrMap.get(el);
        if (!oMap) return;
        for (const [attr, origVal] of oMap.entries()) {
            if (attr === 'value' && el.tagName === 'INPUT') {
                if (!eMap || el.value === eMap.get('value')) el.value = origVal;
            } else if (el.hasAttribute(attr)) {
                if (!eMap || el.getAttribute(attr) === eMap.get(attr)) {
                    el.setAttribute(attr, origVal);
                }
            }
        }
    }

    function translateTextNode(node) {
        if (!node || node.nodeType !== 3) return;
        const parent = node.parentElement;
        if (!parent || parent.tagName === 'TEXTAREA' || isProtectedElement(parent)) return;
        const cur = node.nodeValue;
        if (!cur || !cur.trim()) return;

        if (!origTextMap.has(node) || (enTextMap.has(node) && cur !== enTextMap.get(node))) {
            origTextMap.set(node, cur);
        }
        const baseTr = origTextMap.get(node);
        const nextVal = translateString(baseTr);
        if (nextVal !== null) {
            enTextMap.set(node, nextVal);
            if (cur !== nextVal) node.nodeValue = nextVal;
        }
    }

    function restoreTextNode(node) {
        if (!node || node.nodeType !== 3) return;
        if (!origTextMap.has(node)) return;
        const expectedEn = enTextMap.get(node);
        if (!expectedEn || node.nodeValue === expectedEn) {
            node.nodeValue = origTextMap.get(node);
        }
    }

    function translateSubtree(root) {
        if (!root || currentLang !== 'en' || window.ES_I18N_ENABLED === false) return;
        if (root.nodeType === 3) {
            translateTextNode(root);
            return;
        }
        if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
        if (root.nodeType === 1) {
            if (isProtectedElement(root)) return;
            translateElementAttrs(root);
        }

        const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null);
        let n = walker.nextNode();
        while (n) {
            if (n.nodeType === 1) {
                translateElementAttrs(n);
            } else if (n.nodeType === 3) {
                translateTextNode(n);
            }
            n = walker.nextNode();
        }
    }

    function restoreSubtree(root) {
        if (!root) return;
        if (root.nodeType === 3) {
            restoreTextNode(root);
            return;
        }
        if (root.nodeType === 1) restoreElementAttrs(root);
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null);
        let n = walker.nextNode();
        while (n) {
            if (n.nodeType === 1) restoreElementAttrs(n);
            else if (n.nodeType === 3) restoreTextNode(n);
            n = walker.nextNode();
        }
    }

    function translateSvgMarkup(svgStr) {
        if (!svgStr || currentLang !== 'en' || window.ES_I18N_ENABLED === false) return svgStr;
        return String(svgStr).replace(/(<(?:text|tspan)\b[^>]*>)([^<]+)(<\/(?:text|tspan)>)/gi, (full, open, txt, close) => {
            let nextTxt = txt;
            const tr = translateString(txt);
            if (tr !== null) nextTxt = tr;
            // Convert leftover Turkish Lira symbol inside English SVG badges to '$'
            if (nextTxt.includes('₺')) nextTxt = nextTxt.replace(/₺\s*/g, '$');
            return nextTxt !== txt ? (open + nextTxt + close) : full;
        });
    }

    function applyPageMeta() {
        const page = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
        if (currentLang === 'en' && window.ES_I18N_ENABLED !== false) {
            if (!document._esOrigTitle) document._esOrigTitle = document.title;
            const titleKey = 'meta.title:' + page;
            const descKey = 'meta.desc:' + page;
            const dict = window.ES_LOCALES.en;
            if (dict.keys[titleKey]) {
                document.title = dict.keys[titleKey];
            } else {
                const trTitle = translateString(document._esOrigTitle);
                if (trTitle) document.title = trTitle;
            }
            const metaDesc = document.querySelector('meta[name="description"]');
            if (metaDesc) {
                if (!metaDesc._esOrigContent) metaDesc._esOrigContent = metaDesc.getAttribute('content') || '';
                if (dict.keys[descKey]) metaDesc.setAttribute('content', dict.keys[descKey]);
            }
        } else {
            if (document._esOrigTitle) document.title = document._esOrigTitle;
            const metaDesc = document.querySelector('meta[name="description"]');
            if (metaDesc && metaDesc._esOrigContent) metaDesc.setAttribute('content', metaDesc._esOrigContent);
        }
    }

    function startObserver() {
        if (observer || !document.body) return;
        observer = new MutationObserver((mutations) => {
            if (currentLang !== 'en' || window.ES_I18N_ENABLED === false) return;
            for (let i = 0; i < mutations.length; i++) {
                const added = mutations[i].addedNodes;
                for (let j = 0; j < added.length; j++) {
                    const nd = added[j];
                    if (nd.nodeType === 1 || nd.nodeType === 3) {
                        pendingRoots.add(nd);
                    }
                }
            }
            if (pendingRoots.size > 0 && !rafPending) {
                rafPending = true;
                window.requestAnimationFrame(() => {
                    rafPending = false;
                    const batch = Array.from(pendingRoots);
                    pendingRoots.clear();
                    for (let k = 0; k < batch.length; k++) {
                        if (batch[k].isConnected) translateSubtree(batch[k]);
                    }
                });
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    function stopObserver() {
        if (observer) {
            observer.disconnect();
            observer = null;
        }
        pendingRoots.clear();
        rafPending = false;
    }

    function loadScriptOnce(src) {
        if (loadedBundles.has(src)) return Promise.resolve();
        return new Promise((resolve) => {
            const s = document.createElement('script');
            s.src = src + '?v=' + BUNDLE_VERSION;
            s.async = false;
            s.onload = () => { loadedBundles.add(src); resolve(); };
            s.onerror = () => { resolve(); };
            (document.head || document.documentElement).appendChild(s);
        });
    }

    function loadEnBundles() {
        if (loadingPromise) return loadingPromise;
        const page = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
        const isStudioOrAdmin = (page === 'app.html' || page === 'admin.html');
        const list = ['locales/en-core.js', 'locales/en-public.js'];
        if (isStudioOrAdmin) {
            list.push('locales/en-studio.js', 'locales/en-ui.js', 'locales/en-modules.js', 'locales/en-pro.js', 'locales/en-audit-fixes.js');
        } else {
            list.push('locales/en-audit-fixes.js');
        }
        loadingPromise = Promise.all(list.map(loadScriptOnce)).then(() => {
            loadingPromise = null;
        });
        return loadingPromise;
    }

    function hookGlobals() {
        // Hook showAppToast
        if (typeof window.showAppToast === 'function' && !window.showAppToast._esI18nHooked) {
            const origToast = window.showAppToast;
            const wrappedToast = function (msg, type, duration) {
                const finalMsg = (currentLang === 'en' && typeof msg === 'string') ? t(msg) : msg;
                return origToast.call(this, finalMsg, type, duration);
            };
            wrappedToast._esI18nHooked = true;
            window.showAppToast = wrappedToast;
        }

        // Hook showToast (used by 3D studio & text-shape-wrap)
        if (typeof window.showToast === 'function' && !window.showToast._esI18nHooked) {
            const origST = window.showToast;
            const wrappedST = function (msg, type, duration) {
                const finalMsg = (currentLang === 'en' && typeof msg === 'string') ? t(msg) : msg;
                return origST.call(this, finalMsg, type, duration);
            };
            wrappedST._esI18nHooked = true;
            window.showToast = wrappedST;
        }

        // Hook native alert / confirm / prompt dialogs cleanly in EN mode
        if (typeof window.alert === 'function' && !window.alert._esI18nHooked) {
            const origAlert = window.alert.bind(window);
            const wrappedAlert = function (msg) {
                return origAlert((currentLang === 'en' && window.ES_I18N_ENABLED !== false && typeof msg === 'string') ? t(msg) : msg);
            };
            wrappedAlert._esI18nHooked = true;
            window.alert = wrappedAlert;
        }
        if (typeof window.confirm === 'function' && !window.confirm._esI18nHooked) {
            const origConfirm = window.confirm.bind(window);
            const wrappedConfirm = function (msg) {
                return origConfirm((currentLang === 'en' && window.ES_I18N_ENABLED !== false && typeof msg === 'string') ? t(msg) : msg);
            };
            wrappedConfirm._esI18nHooked = true;
            window.confirm = wrappedConfirm;
        }
        if (typeof window.prompt === 'function' && !window.prompt._esI18nHooked) {
            const origPrompt = window.prompt.bind(window);
            const wrappedPrompt = function (msg, defVal) {
                const m = (currentLang === 'en' && window.ES_I18N_ENABLED !== false && typeof msg === 'string') ? t(msg) : msg;
                const d = (currentLang === 'en' && window.ES_I18N_ENABLED !== false && typeof defVal === 'string') ? t(defVal) : defVal;
                return origPrompt(m, d);
            };
            wrappedPrompt._esI18nHooked = true;
            window.prompt = wrappedPrompt;
        }

        // Hook SweetAlert2 Swal.fire
        if (window.Swal && typeof window.Swal.fire === 'function' && !window.Swal.fire._esI18nHooked) {
            const origFire = window.Swal.fire.bind(window.Swal);
            const wrappedFire = function (arg1, arg2, arg3) {
                if (currentLang === 'en' && window.ES_I18N_ENABLED !== false) {
                    if (typeof arg1 === 'string') {
                        arg1 = t(arg1);
                        if (typeof arg2 === 'string') arg2 = t(arg2);
                    } else if (arg1 && typeof arg1 === 'object') {
                        const copy = Object.assign({}, arg1);
                        ['title', 'text', 'confirmButtonText', 'cancelButtonText', 'denyButtonText', 'inputPlaceholder', 'footer'].forEach(f => {
                            if (typeof copy[f] === 'string') copy[f] = t(copy[f]);
                        });
                        if (typeof copy.html === 'string' && copy.html.trim()) {
                            const tpl = document.createElement('template');
                            tpl.innerHTML = copy.html;
                            translateSubtree(tpl.content);
                            copy.html = tpl.innerHTML;
                        }
                        arg1 = copy;
                    }
                }
                return origFire(arg1, arg2, arg3);
            };
            wrappedFire._esI18nHooked = true;
            window.Swal.fire = wrappedFire;
        }
    }

    function updateLangButtonsUI() {
        const btns = document.querySelectorAll('.es-lang-toggle-btn');
        const nextLabel = currentLang === 'en' ? 'EN' : 'TR';
        const tip = currentLang === 'en' ? 'Switch Language (TR / EN)' : 'Dili Değiştir (TR / EN)';
        btns.forEach(btn => {
            const sp = btn.querySelector('.es-lang-code');
            if (sp) sp.textContent = nextLabel;
            btn.setAttribute('title', tip);
            btn.setAttribute('aria-label', tip);
            btn.dataset.activeLang = currentLang;
        });
    }

    function injectLanguageSwitcher() {
        if (document.getElementById('langToggleBtn')) {
            updateLangButtonsUI();
            return;
        }

        // Inject lightweight universal style once
        if (!document.getElementById('esI18nSwitcherStyle')) {
            const st = document.createElement('style');
            st.id = 'esI18nSwitcherStyle';
            st.textContent = `
                .es-lang-toggle-btn {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 5px;
                    height: 32px;
                    padding: 0 10px;
                    border-radius: 8px;
                    border: 1px solid rgba(148, 163, 184, 0.35);
                    background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
                    color: #0f172a;
                    font-family: 'Space Grotesk', 'Inter', sans-serif;
                    font-size: 11.5px;
                    font-weight: 700;
                    cursor: pointer;
                    white-space: nowrap;
                    box-sizing: border-box;
                    transition: border-color 0.15s ease, transform 0.12s ease;
                }
                .es-lang-toggle-btn svg { color: #0284c7; width: 13px; height: 13px; flex-shrink: 0; }
                .es-lang-toggle-btn:hover { border-color: #0284c7; }
                [data-theme="dark"] .es-lang-toggle-btn,
                body:not([data-theme="light"]) .admin-header .es-lang-toggle-btn {
                    background: rgba(30, 41, 59, 0.85);
                    border-color: rgba(255, 255, 255, 0.15);
                    color: #f1f5f9;
                }
                [data-theme="dark"] .es-lang-toggle-btn svg { color: #38bdf8; }
            `;
            (document.head || document.documentElement).appendChild(st);
        }

        const makeBtn = (id) => {
            const b = document.createElement('button');
            b.type = 'button';
            if (id) b.id = id;
            b.className = 'es-lang-toggle-btn';
            b.dataset.i18nSkip = 'true';
            b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg><span class="es-lang-code">' + (currentLang === 'en' ? 'EN' : 'TR') + '</span>';
            b.addEventListener('click', (e) => {
                e.preventDefault();
                setLang(currentLang === 'en' ? 'tr' : 'en');
            });
            return b;
        };

        // 1. app.html studio header
        const appHeaderRight = document.querySelector('.app-header .header-right');
        if (appHeaderRight) {
            const themeBtn = document.getElementById('themeToggleBtn');
            const btn = makeBtn('langToggleBtn');
            btn.classList.add('theme-toggle-btn');
            if (themeBtn) appHeaderRight.insertBefore(btn, themeBtn);
            else appHeaderRight.insertBefore(btn, appHeaderRight.firstChild);
            updateLangButtonsUI();
            return;
        }

        // 2. index.html landing navbar + mobile menu
        const navButtons = document.querySelector('.navbar .nav-buttons');
        if (navButtons) {
            const btn = makeBtn('langToggleBtn');
            btn.style.height = '38px';
            btn.style.marginRight = '6px';
            navButtons.insertBefore(btn, navButtons.firstChild);
            const mobActions = document.querySelector('.mobile-menu-actions');
            if (mobActions) {
                const mBtn = makeBtn('langToggleBtnMobile');
                mBtn.style.width = '100%';
                mBtn.style.height = '38px';
                mBtn.style.marginBottom = '10px';
                mobActions.insertBefore(mBtn, mobActions.firstChild);
            }
            updateLangButtonsUI();
            return;
        }

        // 3. Guide / Legal / Help / Admin headers
        const genericHeader = document.querySelector('.guide-nav .guide-nav-actions, .guide-header, .header .header-actions, header .header-actions, header nav, .top-bar, .admin-header-actions, header');
        if (genericHeader) {
            const btn = makeBtn('langToggleBtn');
            genericHeader.appendChild(btn);
            updateLangButtonsUI();
            return;
        }

        // Fallback floating pill top-right for plain legal pages without header container
        if (document.body) {
            const wrap = document.createElement('div');
            wrap.style.cssText = 'position:fixed; top:14px; right:16px; z-index:9999;';
            wrap.appendChild(makeBtn('langToggleBtn'));
            document.body.appendChild(wrap);
            updateLangButtonsUI();
        }
    }

    async function applyLanguage(lang, emitEvent) {
        currentLang = (lang === 'en' && window.ES_I18N_ENABLED !== false) ? 'en' : 'tr';
        document.documentElement.lang = currentLang;
        document.documentElement.setAttribute('data-lang', currentLang);
        updateLangButtonsUI();

        if (currentLang === 'en') {
            await loadEnBundles();
            hookGlobals();
            applyPageMeta();
            if (document.body) translateSubtree(document.body);
            startObserver();
        } else {
            stopObserver();
            applyPageMeta();
            if (document.body) restoreSubtree(document.body);
        }

        if (emitEvent !== false) {
            if (window.AppBus && typeof window.AppBus.emit === 'function') {
                window.AppBus.emit('lang:changed', { lang: currentLang });
            }
            try {
                window.dispatchEvent(new CustomEvent('es:langchange', { detail: { lang: currentLang } }));
            } catch (_) {}
        }
    }

    async function setLang(lang) {
        const next = (String(lang || '').toLowerCase() === 'en') ? 'en' : 'tr';
        try { localStorage.setItem(STORAGE_KEY, next); } catch (_) {}
        await applyLanguage(next, true);
        return currentLang;
    }

    function boot() {
        injectLanguageSwitcher();
        hookGlobals();
        if (currentLang === 'en' && window.ES_I18N_ENABLED !== false) {
            applyLanguage('en', true);
        } else {
            document.documentElement.lang = 'tr';
            document.documentElement.setAttribute('data-lang', 'tr');
        }
        // Re-hook late globals (Swal / showAppToast / OmniSearch) after deferred scripts finish
        window.addEventListener('load', () => {
            injectLanguageSwitcher();
            hookGlobals();
            if (currentLang === 'en' && window.ES_I18N_ENABLED !== false && document.body) {
                translateSubtree(document.body);
            }
        });
        // Zero-flash synchronous tab translation when switching studio tabs
        if (window.AppBus && typeof window.AppBus.on === 'function') {
            window.AppBus.on('tab:changed', (d) => {
                if (currentLang === 'en' && window.ES_I18N_ENABLED !== false && d && d.tab) {
                    const sec = document.getElementById('tab-' + d.tab);
                    if (sec) translateSubtree(sec);
                }
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

    window.ES_I18N = {
        getLang: () => currentLang,
        isEn: () => currentLang === 'en' && window.ES_I18N_ENABLED !== false,
        setLang,
        toggleLang: () => setLang(currentLang === 'en' ? 'tr' : 'en'),
        t,
        registerLocale,
        translateString,
        translateSubtree,
        restoreSubtree,
        translateSvgMarkup,
        loadEnBundles
    };
    window.t = t;
})(window, document);
