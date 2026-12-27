/**
 * js/visitor-tracker.js
 * EmlakStüdyom - KVKK & GDPR Uyumlu Anonim Ziyaretçi & Sayfa Trafiği Takibi
 * Çerez, IP adresi, e-posta veya kişisel kimlik saklamaz; yalnızca anonim oturum anahtarı,
 * sayfa yolu, yönlendiren kaynak, UTM kampanya, tarayıcı dili, saat dilimi kaynaklı
 * yaklaşık ülke/bölge, tarayıcı, işletim sistemi ve cihaz bilgilerini kaydeder.
 */
(function (window, document) {
    'use strict';

    const SUPABASE_URL = 'https://tijbyiqwqnxksapacyan.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRpamJ5aXF3cW54a3NhcGFjeWFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM5ODc5NzIsImV4cCI6MjA5OTU2Mzk3Mn0.6I1CbUKyvbf2CovZI154osgPOiblg7ZSsOgKiSdzUVI';

    const PAGE_LABELS = {
        '/': 'Ana Sayfa (TR)',
        '/index.html': 'Ana Sayfa (TR)',
        '/en/': 'Home Page (EN)',
        '/en/index.html': 'Home Page (EN)',
        '/en/parcel-boundary-drawer.html': 'Guide EN: Parcel Lines',
        '/en/kml-map-viewer.html': 'Guide EN: KML Viewer',
        '/en/real-estate-callouts-badges.html': 'Guide EN: Drone Callouts',
        '/app.html': 'Tasarım Stüdyosu',
        '/rehber-kml-parsel.html': 'Rehber: KML & TKGM',
        '/rehber-arsa-neon-cizim.html': 'Rehber: Arsa Neon',
        '/rehber-ilan-olculeri.html': 'Rehber: İlan Ölçüleri',
        '/rehber-ilan-metni.html': 'Rehber: İlan Metni',
        '/rehber-video-seslendirme.html': 'Rehber: Seslendirme',
        '/rehber-sablon-kolaj.html': 'Rehber: Şablon & Kolaj',
        '/yardim.html': 'Yardım',
        '/hakkimizda.html': 'Hakkımızda',
        '/gizlilik.html': 'Gizlilik',
        '/sartlar.html': 'Şartlar'
    };

    const TZ_COUNTRY_MAP = {
        'Europe/Istanbul': 'Türkiye',
        'Asia/Istanbul': 'Türkiye',
        'Europe/London': 'İngiltere',
        'Europe/Dublin': 'İrlanda',
        'Europe/Berlin': 'Almanya',
        'Europe/Munich': 'Almanya',
        'Europe/Paris': 'Fransa',
        'Europe/Madrid': 'İspanya',
        'Europe/Rome': 'İtalya',
        'Europe/Amsterdam': 'Hollanda',
        'Europe/Brussels': 'Belçika',
        'Europe/Zurich': 'İsviçre',
        'Europe/Vienna': 'Avusturya',
        'Europe/Stockholm': 'İsveç',
        'Europe/Oslo': 'Norveç',
        'Europe/Copenhagen': 'Danimarka',
        'Europe/Warsaw': 'Polonya',
        'Europe/Athens': 'Yunanistan',
        'Europe/Lisbon': 'Portekiz',
        'Europe/Moscow': 'Rusya',
        'Europe/Kiev': 'Ukrayna',
        'Europe/Kyiv': 'Ukrayna',
        'Europe/Bucharest': 'Romanya',
        'Europe/Sofia': 'Bulgaristan',
        'Europe/Baku': 'Azerbaycan',
        'Asia/Baku': 'Azerbaycan',
        'Asia/Dubai': 'BAE / Dubai',
        'Asia/Riyadh': 'Suudi Arabistan',
        'Asia/Qatar': 'Katar',
        'Asia/Kuwait': 'Kuveyt',
        'Asia/Jerusalem': 'İsrail',
        'Asia/Nicosia': 'Kıbrıs',
        'Asia/Tokyo': 'Japonya',
        'Asia/Seoul': 'Güney Kore',
        'Asia/Shanghai': 'Çin',
        'Asia/Singapore': 'Singapur',
        'Asia/Kolkata': 'Hindistan',
        'Asia/Bangkok': 'Tayland',
        'Australia/Sydney': 'Avustralya',
        'Australia/Melbourne': 'Avustralya',
        'Pacific/Auckland': 'Yeni Zelanda',
        'America/Sao_Paulo': 'Brezilya',
        'America/Mexico_City': 'Meksika',
        'America/Toronto': 'Kanada',
        'America/Vancouver': 'Kanada',
        'America/Montreal': 'Kanada'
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
        if (p === '/en' || p === '/en/index.html') return '/en/';
        return p.slice(0, 120);
    }

    function getLandingEntry(currentPath) {
        try {
            let entry = window.sessionStorage.getItem('es_visit_entry');
            if (!entry) {
                entry = currentPath;
                window.sessionStorage.setItem('es_visit_entry', entry);
            }
            return entry;
        } catch (e) {
            return currentPath;
        }
    }

    function resolvePageLabel(path) {
        if (PAGE_LABELS[path]) return PAGE_LABELS[path];
        if (path.indexOf('/en/') === 0) return 'EN: ' + (document.title || path).split('|')[0].split('—')[0].trim().slice(0, 60);
        if (path.indexOf('rehber-') !== -1) return 'Rehber';
        return (document.title || path).split('-')[0].split('—')[0].trim().slice(0, 80);
    }

    function detectRegionAndTimezone() {
        let tz = '';
        try {
            tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        } catch (e) {}
        if (!tz) return { timezone: 'unknown', region_label: 'Bilinmiyor' };
        if (TZ_COUNTRY_MAP[tz]) return { timezone: tz.slice(0, 64), region_label: TZ_COUNTRY_MAP[tz] };
        if (tz.indexOf('America/New_York') === 0 || tz.indexOf('America/Chicago') === 0 || tz.indexOf('America/Denver') === 0 || tz.indexOf('America/Los_Angeles') === 0 || tz.indexOf('America/Phoenix') === 0 || tz.indexOf('America/Detroit') === 0 || tz.indexOf('America/Miami') === 0 || tz.indexOf('US/') === 0) {
            return { timezone: tz.slice(0, 64), region_label: 'ABD' };
        }
        const regionPrefix = tz.split('/')[0];
        if (regionPrefix === 'Europe') return { timezone: tz.slice(0, 64), region_label: 'Avrupa (Diğer)' };
        if (regionPrefix === 'America') return { timezone: tz.slice(0, 64), region_label: 'Amerika (Diğer)' };
        if (regionPrefix === 'Asia') return { timezone: tz.slice(0, 64), region_label: 'Asya (Diğer)' };
        if (regionPrefix === 'Africa') return { timezone: tz.slice(0, 64), region_label: 'Afrika' };
        return { timezone: tz.slice(0, 64), region_label: 'Diğer' };
    }

    function detectBrowserAndOS() {
        const ua = navigator.userAgent || '';
        let browser = 'Diğer';
        if (/Edg\//i.test(ua)) browser = 'Edge';
        else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
        else if (/SamsungBrowser/i.test(ua)) browser = 'Samsung';
        else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
        else if (/Firefox\//i.test(ua)) browser = 'Firefox';
        else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';

        let os = 'Diğer';
        if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
        else if (/Android/i.test(ua)) os = 'Android';
        else if (/Windows/i.test(ua)) os = 'Windows';
        else if (/Macintosh|Mac OS X/i.test(ua)) os = 'macOS';
        else if (/CrOS/i.test(ua)) os = 'ChromeOS';
        else if (/Linux/i.test(ua)) os = 'Linux';

        return { browser_name: browser, os_name: os };
    }

    function getUtmParams() {
        try {
            const sp = new URLSearchParams(window.location.search || '');
            let src = (sp.get('utm_source') || '').trim().toLowerCase().slice(0, 60);
            let cmp = (sp.get('utm_campaign') || '').trim().toLowerCase().slice(0, 80);
            if (src) window.sessionStorage.setItem('es_visit_utm_src', src);
            else src = window.sessionStorage.getItem('es_visit_utm_src') || '';
            if (cmp) window.sessionStorage.setItem('es_visit_utm_cmp', cmp);
            else cmp = window.sessionStorage.getItem('es_visit_utm_cmp') || '';
            return { utm_source: src || null, utm_campaign: cmp || null };
        } catch (e) {
            return { utm_source: null, utm_campaign: null };
        }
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

            const geo = detectRegionAndTimezone();
            const sys = detectBrowserAndOS();
            const utm = getUtmParams();
            const navLang = (navigator.language || (navigator.languages && navigator.languages[0]) || 'tr').slice(0, 12);
            const devType = window.innerWidth <= 768 ? 'mobile' : (window.innerWidth <= 1024 ? 'tablet' : 'desktop');

            const payload = {
                session_id: getOrCreateSessionId(),
                page_path: pagePath,
                page_label: resolvePageLabel(pagePath),
                referrer_host: resolveExternalReferrer(),
                site_host: (window.location.host || window.location.hostname || 'unknown').slice(0, 120),
                device_type: devType,
                screen_width: Math.max(100, Math.min(16000, Math.round(window.innerWidth || 1200))),
                screen_height: Math.max(100, Math.min(16000, Math.round(window.innerHeight || 800))),
                is_member: detectIsMember(),
                browser_lang: navLang,
                timezone: geo.timezone,
                region_label: geo.region_label,
                browser_name: sys.browser_name,
                os_name: sys.os_name,
                utm_source: utm.utm_source,
                utm_campaign: utm.utm_campaign,
                landing_entry: getLandingEntry(pagePath)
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
