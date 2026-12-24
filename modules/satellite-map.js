/**
 * =========================================================================
 * EMLAK STÜDYOM - CANLI UYDU HARİTASI & KONUM GÖRSELİ (PRO v7.1)
 * modules/satellite-map.js (Modular Shim & Backward Compatibility)
 * =========================================================================
 * Bu dosya performansı artırmak amacıyla 3 bağımsız alt modüle ayrılmıştır:
 * 1. modules/satellite-core.js     (Harita motoru, Leaflet, Google 3D, Arama, Modal DOM)
 * 2. modules/satellite-cadastre.js (TKGM Parsel, KML / GeoJSON ayrıştırma)
 * 3. modules/satellite-measure.js  (Çok noktalı mesafe, alan ve cephe analizi)
 * 
 * Orijinal yedek: archive/satellite-map.original.js
 */

(function(window) {
    'use strict';

    function loadScript(src, attrs) {
        return new Promise((resolve, reject) => {
            const cleanSrc = src.split('?')[0];
            const existing = document.querySelector(`script[src*="${cleanSrc}"]`);
            if (existing) {
                if (existing.dataset && existing.dataset.loaded === '1') return resolve();
                if (window.SatelliteMapModule && typeof window.SatelliteMapModule.openModal === 'function' && cleanSrc.includes('satellite-')) {
                    return resolve();
                }
                existing.addEventListener('load', () => resolve(), { once: true });
                existing.addEventListener('error', () => reject(new Error('Script yuklenemedi: ' + src)), { once: true });
                return;
            }
            const s = document.createElement('script');
            s.src = src;
            s.async = false;
            if (attrs && attrs.integrity) s.integrity = attrs.integrity;
            if (attrs && attrs.crossorigin) s.crossOrigin = attrs.crossorigin;
            s.onload = () => {
                if (s.dataset) s.dataset.loaded = '1';
                resolve();
            };
            s.onerror = () => reject(new Error('Script yuklenemedi: ' + src));
            document.body.appendChild(s);
        });
    }

    // Açılışta SatelliteMapModule ve closeSatelliteMapModal referanslarının tanımlı kalmasını sağla (gerçek motor yüklenince devralır)
    window.SatelliteMapModule = window.SatelliteMapModule || {};
    if (typeof window.closeSatelliteMapModal !== 'function') {
        window.closeSatelliteMapModal = function() {
            const m = document.getElementById('satelliteMapModal');
            if (m) m.style.display = 'none';
        };
    }

    // Gerekli alt modülleri asenkron hazırla (Leaflet + Satellite çekirdek + Kadastro + Ölçüm + Drone Rig)
    window.ensureSatelliteMapLoaded = function(opts) {
        const isSilent = !!(opts && opts.silent);
        if (window.SatelliteMapModule && typeof window.SatelliteMapModule.openModal === 'function' && window.DroneRigEngine && window.L) {
            return Promise.resolve(true);
        }
        if (window._satMapLoadPromise) return window._satMapLoadPromise;

        window._satMapLoadPromise = (async function() {
            try {
                if (typeof window.L === 'undefined') {
                    await loadScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', {
                        integrity: 'sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH',
                        crossorigin: 'anonymous'
                    });
                }
                await loadScript('modules/satellite-core.js?v=20261222-1');
                await loadScript('modules/satellite-cadastre.js?v=20261129-1');
                await loadScript('modules/satellite-measure.js?v=20261224-2');
                await loadScript('modules/drone-rig.js?v=20260930-1');
                return !!(window.SatelliteMapModule && typeof window.SatelliteMapModule.openModal === 'function');
            } catch(e) {
                const detail = (e && e.message) ? e.message : String(e);
                if (isSilent) {
                    console.warn('[SatelliteMap] Arka plan ön yüklemesi atlandı:', detail);
                } else {
                    console.error('[SatelliteMap] Alt modüller yüklenirken hata oluştu:', detail);
                }
                window._satMapLoadPromise = null;
                return false;
            }
        })();

        return window._satMapLoadPromise;
    };

    // Sayfa tamamen boyandıktan sonra kullanıcı boşta kaldığında sessizce ön yükleme yap
    if (typeof window !== 'undefined' && !window._satIdleScheduled) {
        window._satIdleScheduled = true;
        const scheduleIdleSat = function() {
            const run = function() {
                setTimeout(function() {
                    if (typeof window.ensureSatelliteMapLoaded === 'function') {
                        window.ensureSatelliteMapLoaded({ silent: true });
                    }
                }, 1600);
            };
            if (typeof window.requestIdleCallback === 'function') {
                window.requestIdleCallback(run, { timeout: 6000 });
            } else {
                setTimeout(run, 2500);
            }
        };
        if (document.readyState === 'complete') {
            scheduleIdleSat();
        } else {
            window.addEventListener('load', scheduleIdleSat, { once: true });
        }
    }

    // Global açılış fonksiyonu hazır değilse güvenli vekil fonksiyon (proxy)
    if (!window.openSatelliteMapModal) {
        window.openSatelliteMapModal = async function(prefer3D = false) {
            if (window.innerWidth <= 768) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('ℹ️ Uydu ve kadastro haritası bilgisayar veya tablette kullanılabilir.', 'warning');
                }
                return;
            }
            if (typeof window.showAppLoading === 'function') {
                window.showAppLoading('Uydu Haritası Başlatılıyor...', 'Google Earth & Kadastro modülleri hazırlanıyor...');
            }
            const ok = await window.ensureSatelliteMapLoaded();
            if (typeof window.hideAppLoading === 'function') {
                window.hideAppLoading();
            }
            if (ok && window.SatelliteMapModule && typeof window.SatelliteMapModule.openModal === 'function') {
                window.SatelliteMapModule.openModal(prefer3D);
            } else if (typeof window.showAppToast === 'function') {
                window.showAppToast('Uydu haritası başlatılamadı. Lütfen sayfayı yenileyin.', 'error');
            }
        };
    }

    /**
     * Alt dock "KML" butonundan yüklenen KML / KMZ / GeoJSON dosyasını işler
     */
    window.handleDockKmlUpload = async function(event) {
        const input = event && event.target;
        const file = input && input.files && input.files[0];
        if (!file) return;
        if (input) input.value = '';

        if (window.innerWidth <= 768) {
            if (typeof window.showAppToast === 'function') {
                window.showAppToast('Uydu ve kadastro haritası bilgisayar veya tablette kullanılabilir.', 'warning');
            }
            return;
        }

        if (typeof window.openSatelliteMapModal === 'function') {
            await window.openSatelliteMapModal(false);
        }

        const waitUntil = Date.now() + 4000;
        let ready = false;
        while (Date.now() < waitUntil) {
            const mod = window.SatelliteMapModule;
            if (mod && typeof mod.handleKmlFile === 'function' && mod.map) {
                ready = true;
                break;
            }
            await new Promise(r => setTimeout(r, 60));
        }

        // openModal içindeki 100ms başlangıç akışının tamamen oturması için kısa bekleme
        if (ready) {
            await new Promise(r => setTimeout(r, 120));
        }

        if (window.SatelliteMapModule && typeof window.SatelliteMapModule.handleKmlFile === 'function') {
            try {
                await window.SatelliteMapModule.handleKmlFile(file);
            } catch (err) {
                console.warn('[SatelliteMap] KML yükleme uyarısı:', err);
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('KML dosyası işlenirken sorun oluştu.', 'warning');
                }
            }
        } else if (typeof window.showAppToast === 'function') {
            window.showAppToast('KML dosyası açılamadı. Uydu haritası modülü yüklenemedi.', 'error');
        }
    };
})(typeof window !== 'undefined' ? window : this);
