const CACHE_NAME = 'emlak-studiom-v573-20261227-en-seo-and-admin-analytics';
const CORE_ASSETS = [
  './core/utils.js',
  './modules/app-bus.js',
  './core/i18n.js',
  './app.html',
  './modules/format-layout-adapter.js',
  './modules/frame-photo-filters.js',
  './modules/mirror-adapter.js',
  './modules/template-responsive-engine.js',
  './modules/staging-export-trays.js',
  './js/jszip.min.js',
  './styles.css',
  './css/ai-assistant-modal.css',
  './css/voiceover-studio.css',
  './css/other-callouts.css',
  './css/callouts.css',
  './css/custom-badges.css',
  './modules/custom-badges.js',
  './modules/data-libraries-loader.js',
  './css/satellite-map.css',
  './css/three-d.css',
  './css/neon-text.css',
  './css/text-studio-extras.css',
  './css/foreground-mask.css',
  './modules/neon-text.js',
  './modules/text-fill-textures.js',
  './modules/text-pro-tools.js',
  './modules/text-shape-wrap.js',
  './modules/text-free-corner.js',
  './modules/text-studio-extras.js',
  './modules/foreground-ai-segmenter.js',
  './modules/foreground-mask-editor.js',
  './modules/foreground-mask.js',
  './main.js',
  './js/searchManager.js',
  './js/autoSave.js',
  './ui/onboarding-tour.js',
  './ui/hsl-controls.js',
  './ui/mobile-shell.js',
  './ui/help-assistant.js',
  './css/help-assistant-shortcuts.css',
  './modules/webgl-photo-engine.js',
  './modules/photo.js',
  './modules/colors.js',
  './modules/photo-curves.js',
  './modules/photo-mask-smart-tools.js',
  './modules/photo-masks.js',
  './modules/magic-eraser.js',
  './css/magic-eraser.css',
  './css/photo-masks.css',
  './modules/voiceover-studio.js',
  './modules/satellite-map.js',
  './modules/satellite-core.js',
  './modules/satellite-cadastre.js',
  './modules/satellite-measure.js',
  './modules/drone-rig.js',
  './modules/photo-staging.js',
  './css/photo-staging.css',
  './modules/three-d-badge-solid.js',
  './modules/three-d-engine.js',
  './modules/three-d-icon-picker.js',
  './modules/three-d-context-menu.js',
  './modules/three-d-dock-controls.js',
  './modules/three-d-assets-loader.js',
  './modules/draw-arrows.js',
  './modules/three-d-model-colors.js',
  './modules/canvas-wheel-scaler.js',
  './modules/canvas-zoom.js',
  './modules/viewport-shortcuts.js',
  './modules/layers.js',
  './modules/ai-enhancer.js',
  './modules/canvas-core.js',
  './modules/ui-core.js',
  './modules/events.js',
  './modules/ai-vision.js',
  './modules/other-callouts.js',
  './assets/logo/logo-icon.png',
  './assets/vendor/three.min.js',
  './assets/vendor/pixi-filters.min.js',
  './assets/fonts/helvetiker_bold.typeface.json',
  './ui/pwa-install.js',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache', CACHE_NAME);
        return Promise.allSettled(
          CORE_ASSETS.map(url => cache.add(url).catch(err => console.log('Cache failed for', url, err)))
        );
      })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Sadece GET isteklerini işle
  if (event.request.method !== 'GET') return;

  // Chrome only-if-cached veya DevTools önbellek denetimlerini tarayıcıya bırak
  if (event.request.cache === 'only-if-cached') {
    return;
  }

  const url = new URL(event.request.url);

  // 🛡️ Harici originler (Cloudflare Worker, Supabase, Google vb.) tarayıcıya bırakılır
  if (url.origin !== self.location.origin) {
    return;
  }

  // 🛡️ Localhost / 127.0.0.1 geliştirme ortamında tüm istekleri doğrudan tarayıcıya bırak (önbellek bayatlamasını önler)
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    return;
  }

  // 🛡️ Navigasyon (Canlı/Prodüksiyon ortamı)
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(async () => {
        const appCached = await caches.match('./app.html') || await caches.match('app.html');
        return appCached || new Response('Çevrimdışı', { status: 503, statusText: 'Offline' });
      })
    );
    return;
  }

  // 🛡️ Yerel Statik Dosyalar (CSS, JS, Resimler vb.): Network-First
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache).catch(() => {});
          }).catch(() => {});
        }
        return networkResponse;
      })
      .catch(async () => {
        const cached = await caches.match(event.request, { ignoreSearch: true });
        if (cached) return cached;
        // Asla undefined dönme; Chrome'un ERR_CACHE_MISS vermesini önle
        return new Response('', { status: 404, statusText: 'Not Found in Cache' });
      })
  );
});

