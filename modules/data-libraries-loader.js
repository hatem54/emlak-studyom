/**
 * ============================================================================
 * DATA LIBRARIES LOADER (F4.4)
 * Ağır SVG/İkon veri paketlerini (660 KB) açılıştan ayırıp
 * rölantide veya ilgili sekme/3D stüdyo açıldığında güvenle yükler.
 * ============================================================================
 */
(function (window) {
    'use strict';

    const loadedScripts = new Map();

    function loadScriptOnce(src) {
        const cleanPath = src.split('?')[0];
        if (loadedScripts.has(cleanPath)) return loadedScripts.get(cleanPath);

        const existing = document.querySelector(`script[src*="${cleanPath}"]`);
        if (existing && existing.dataset.loaded === '1') {
            const resolved = Promise.resolve();
            loadedScripts.set(cleanPath, resolved);
            return resolved;
        }

        const promise = new Promise((resolve) => {
            const s = document.createElement('script');
            s.src = src;
            s.async = false;
            s.onload = () => {
                s.dataset.loaded = '1';
                resolve();
            };
            s.onerror = () => {
                console.warn('[DataLibrariesLoader] Yuklenemedi:', src);
                resolve();
            };
            document.body.appendChild(s);
        });

        loadedScripts.set(cleanPath, promise);
        return promise;
    }

    let iconPromise = null;
    window.ensureIconLibraryLoaded = function () {
        if (window.ICON_LIBRARY) return Promise.resolve(window.ICON_LIBRARY);
        if (iconPromise) return iconPromise;

        iconPromise = loadScriptOnce('modules/icon-library.js?v=20261126-1').then(() => {
            if (typeof window.buildIconCategoriesUI === 'function') {
                window.buildIconCategoriesUI();
            }
            if (window.AppBus) {
                window.AppBus.emit('data:icons-ready', { library: window.ICON_LIBRARY || null });
            }
            return window.ICON_LIBRARY || null;
        });
        return iconPromise;
    };

    let calloutsPromise = null;
    window.ensureCalloutLibrariesLoaded = function () {
        if (window._extraCalloutsLoaded) {
            return Promise.resolve(true);
        }
        if (calloutsPromise) return calloutsPromise;

        calloutsPromise = (async function () {
            await loadScriptOnce('modules/callouts-library-extra.js');
            await loadScriptOnce('modules/pro-callouts-bestseller.js?v=20261126-3');
            await loadScriptOnce('modules/pro-callouts-tek.js?v=20261126-3');
            window._extraCalloutsLoaded = true;

            if (typeof window.renderCalloutPanel === 'function') {
                window.renderCalloutPanel();
            }
            if (window.ProCallouts && typeof window.ProCallouts.renderAccordion === 'function') {
                window.ProCallouts.renderAccordion();
            }
            if (window.AppBus) {
                window.AppBus.emit('data:callouts-ready', { loaded: true });
            }
            return true;
        })();

        return calloutsPromise;
    };

    function scheduleBackgroundPreload() {
        const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 700));
        idle(() => {
            window.ensureIconLibraryLoaded();
            window.ensureCalloutLibrariesLoaded();
        }, { timeout: 2500 });
    }

    if (document.readyState === 'complete') {
        scheduleBackgroundPreload();
    } else {
        window.addEventListener('load', scheduleBackgroundPreload, { once: true });
    }
})(window);
