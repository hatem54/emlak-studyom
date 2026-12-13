/**
 * js/visitor-tracker.js
 * EmlakStüdyom - KVKK Uyumlu Anonim Ziyaretçi & Sayfa Trafiği Takibi
 * Çerez veya kişisel kimlik (IP, e-posta, ad) saklamaz; yalnızca oturuma özel
 * rastgele anonim anahtar, sayfa yolu, yönlendiren alan adı ve cihaz türü kaydeder.
 */
(function (window, document) {
    'use strict';

    const SUPABASE_URL = 'https://tijbyiqwqnxksapacyan.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRpamJ5aXF3cW54a3NhcGFjeWFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM5ODc5NzIsImV4cCI6MjA5OTU2Mzk3Mn0.6I1CbUKyvbf2CovZI154osgPOiblg7ZSsOgKiSdzUVI';

    const PAGE_LABELS = {
        '/': 'Ana Sayfa',
        '/index.html': 'Ana Sayfa',
        '/app.html': 'Tasarım Stüdyosu',
        '/rehber-kml-parsel.html': 'Rehber: KML & TKGM',
        '/rehber-arsa-neon-cizim.html': 'Rehber: Arsa Neon',
        '/rehber-ilan-olculeri.html': 'Rehber: İlan Ölçüleri',
        '/rehber-ilan-metni.html': 'Rehber: İlan Metni',
        '/rehber-video-seslendirme.html': 'Rehber: Seslendirme',
        '/rehber-sablon-kolaj.html': 'Rehber: Şablon & Kolaj',
        '/yardim.html': 'Yardım',
        '/hakkimizda.html': 'Hakkımızda'
    };

    function getOrCreateSessionId() {
        try {
            let sid = window.sessionStorage.getItem('es_visit_sid');
            if (!sid) {
                sid = 'v_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
                window.sessionStorage.setItem('es_visit_sid', sid);
            }
            return sid;
        } catch (e) {
            return 'v_' + Math.random().toString(36).slice(2, 11);
        }
    }

    function normalizePath(rawPath) {
        let p = String(rawPath || '/').split('?')[0].split('#')[0].trim();
        if (!p || p === '/index.html') return '/';
        return p.slice(0, 120);
    }

    function resolvePageLabel(path) {
        if (PAGE_LABELS[path]) return PAGE_LABELS[path];
        if (path.indexOf('rehber-') !== -1) return 'Rehber';
        return (document.title || path).split('-')[0].trim().slice(0, 80);
    }

    function resolveExternalReferrer() {
        try {
            const cached = window.sessionStorage.getItem('es_visit_ref');
            const rawRef = document.referrer || '';
            if (rawRef) {
                const url = new URL(rawRef);
                const host = (url.hostname || '').toLowerCase().replace(/^www\./, '');
                const curHost = (window.location.hostname || '').toLowerCase().replace(/^www\./, '');
                if (host && host !== curHost) {
                    const cleanHost = host.slice(0, 120);
                    window.sessionStorage.setItem('es_visit_ref', cleanHost);
                    return cleanHost;
                }
            }
            if (cached) return cached;
        } catch (e) {}
        return 'direct';
    }

    function detectIsMember() {
        try {
            const raw = window.localStorage.getItem('sb-tijbyiqwqnxksapacyan-auth-token');
            if (!raw) return false;
            const parsed = JSON.parse(raw);
            return !!(parsed && (parsed.access_token || (parsed.currentSession && parsed.currentSession.access_token)));
        } catch (e) {
            return false;
        }
    }

    function alreadyLoggedInSession(path) {
        try {
            const raw = window.sessionStorage.getItem('es_visit_seen');
            const seen = raw ? JSON.parse(raw) : {};
            const lastTs = seen && seen[path] ? Number(seen[path]) : 0;
            // Aynı oturumda aynı sayfa yenilemesini 30 dakika boyunca tekrar sayma
            if (lastTs && (Date.now() - lastTs) < 30 * 60 * 1000) {
                return true;
            }
            seen[path] = Date.now();
            window.sessionStorage.setItem('es_visit_seen', JSON.stringify(seen));
        } catch (e) {}
        return false;
    }

    function sendVisitBeacon() {
        try {
            if (window.location.protocol === 'file:') return;
            if (navigator.webdriver || /HeadlessChrome|bot|crawl|spider|slurp|lighthouse/i.test(navigator.userAgent || '')) {
                return;
            }
            const pagePath = normalizePath(window.location.pathname);
            if (pagePath.indexOf('admin.html') !== -1) return;
            if (alreadyLoggedInSession(pagePath)) return;

            const payload = {
                session_id: getOrCreateSessionId(),
                page_path: pagePath,
                page_label: resolvePageLabel(pagePath),
                referrer_host: resolveExternalReferrer(),
                site_host: (window.location.host || window.location.hostname || 'unknown').slice(0, 120),
                device_type: window.innerWidth <= 768 ? 'mobile' : 'desktop',
                screen_width: Math.max(100, Math.min(16000, Math.round(window.innerWidth || 1200))),
                is_member: detectIsMember()
            };

            fetch(SUPABASE_URL + '/rest/v1/visitor_logs', {
                method: 'POST',
                keepalive: true,
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': SUPABASE_ANON_KEY,
                    'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
                    'Prefer': 'return=minimal'
                },
                body: JSON.stringify(payload)
            }).catch(function () {});
        } catch (e) {}
    }

    function scheduleVisitLog() {
        if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(sendVisitBeacon, { timeout: 2500 });
        } else {
            window.setTimeout(sendVisitBeacon, 700);
        }
    }

    if (document.readyState === 'complete') {
        scheduleVisitLog();
    } else {
        window.addEventListener('load', scheduleVisitLog, { once: true });
    }
})(window, document);
