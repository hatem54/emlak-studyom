"""
Emlak Studyom - Kapsamli Cift Dil (TR / EN) Sifir-Sizinti & Sag Tik Menusu Denetcisi
Kullanim: python scripts/verify_i18n.py
"""
import functools
import http.server
import json
import re
import socketserver
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class ReusableTCPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


def start_local_server():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = ReusableTCPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    return server, f"http://127.0.0.1:{port}"


def launch_browser(pw):
    for channel in ("chrome", "msedge", None):
        try:
            kwargs = {"headless": True, "args": ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"]}
            if channel:
                kwargs["channel"] = channel
            return pw.chromium.launch(**kwargs)
        except Exception:
            continue
    raise RuntimeError("Tarayici baslatilamadi.")


SCAN_JS = r"""(opts = {}) => {
    const scope = opts.selector ? document.querySelector(opts.selector) : document.body;
    if (!scope) return { leaks: [], overflows: [], totalChecked: 0 };

    const TR_CHAR = /[çğıöşüÇĞİÖŞÜ]/;
    const TR_WORDS = /\b(Satılık|Kiralık|Fotoğraf|Görsel|Görseller|Şablon|Şablonlar|Rozet|Rozetler|İkon|İkonlar|Katman|Katmanlar|Çizim|Yazı|Ayarlar|İndir|Kaydet|Temizle|Kaldır|Ekle|Kapat|Açık|Kapalı|Kalınlık|Opaklık|Gölge|Kenarlık|Hizalama|Parsel|Arsa|Konut|Daire|Ücretsiz|Giriş|Kayıt|Şifre|Rehber|Yardım|Özellikler|Fiyatlandırma|Sıfırla|Uygula|İptal|Vazgeç|Düzenle|Kopyala|Yapıştır|Çoğalt|Kilitle|Gizle|Göster|Döndür|Genişlik|Yükseklik|Tuval|Maske|Fırça|Silgi|Kement|Çokgen)\b/;
    const ALLOW_PROPER = /^(Emlak\s*Stüdyom|EmlakStüdyom|Ahmet\s*[—-]\s*.*|Emel\s*[—-]\s*.*|Türkçe|TR)$/i;

    const isVis = (el) => {
        if (!el || el.nodeType !== 1) return false;
        if (el.closest('[data-i18n-skip="true"]')) return false;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
    };

    const leaks = [];
    const seen = new Set();
    let totalChecked = 0;

    const recordLeak = (where, text) => {
        const clean = String(text || '').replace(/\s+/g, ' ').trim();
        if (!clean || clean.length < 2) return;
        if (ALLOW_PROPER.test(clean)) return;
        // Strip brand name before testing for Turkish chars
        const withoutBrand = clean
            .replace(/Emlak\s*Stüdyom/gi, '')
            .replace(/EmlakStüdyom/gi, '')
            .replace(/Türkiye\s*\(TKGM\)/gi, '')
            .trim();
        if (!withoutBrand) return;
        if (TR_CHAR.test(withoutBrand) || TR_WORDS.test(withoutBrand)) {
            const key = where + '::' + clean;
            if (!seen.has(key)) {
                seen.add(key);
                leaks.push({ where, text: clean.slice(0, 140) });
            }
        }
    };

    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => {
            if (node.nodeType === 1) {
                const t = node.tagName;
                if (node.closest && node.closest('.leaflet-tile-pane, .leaflet-overlay-pane')) return NodeFilter.FILTER_REJECT;
                if (t === 'SCRIPT' || t === 'STYLE' || t === 'NOSCRIPT' || t === 'CODE') return NodeFilter.FILTER_REJECT;
                if (t === 'PATH' || t === 'CIRCLE' || t === 'RECT' || t === 'POLYGON' || t === 'POLYLINE' || t === 'LINE' || t === 'ELLIPSE' || t === 'G' || t === 'DEFS' || t === 'LINEARGRADIENT' || t === 'RADIALGRADIENT' || t === 'STOP' || t === 'FILTER' || t === 'CLIPPATH') {
                    return NodeFilter.FILTER_SKIP;
                }
            }
            return NodeFilter.FILTER_ACCEPT;
        }
    });
    let n = walker.nextNode();
    while (n) {
        if (n.nodeType === 1) {
            const tag = n.tagName;
            if (tag !== 'SVG' && tag !== 'svg') {
                if (opts.includeHidden || isVis(n)) {
                    totalChecked++;
                    const idDesc = tag.toLowerCase() + (n.id ? '#' + n.id : '') + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
                    for (const attr of ['placeholder', 'title', 'data-tooltip']) {
                        if (n.hasAttribute(attr)) {
                            recordLeak(`${idDesc}[${attr}]`, n.getAttribute(attr));
                        }
                    }
                }
            }
        } else if (n.nodeType === 3) {
            const p = n.parentElement;
            if (p && n.nodeValue !== null && !['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE'].includes(p.tagName)) {
                // Skip font-family sample preview names
                if (!p.closest('.font-item, #fontList')) {
                    if (opts.includeHidden || isVis(p)) {
                        totalChecked++;
                        const idDesc = p.tagName.toLowerCase() + (p.id ? '#' + p.id : '') + (p.className && typeof p.className === 'string' ? '.' + p.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
                        recordLeak(idDesc, n.nodeValue);
                    }
                }
            }
        }
        n = walker.nextNode();
    }

    const overflows = [];
    if (opts.checkOverflow) {
        scope.querySelectorAll('.tab-btn, .btn-action, .dock-btn').forEach(btn => {
            if (!isVis(btn)) return;
            if (btn.clientWidth > 20 && btn.scrollWidth > btn.clientWidth + 8) {
                overflows.push({
                    text: (btn.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50),
                    clientW: btn.clientWidth,
                    scrollW: btn.scrollWidth
                });
            }
        });
    }

    return { leaks, overflows, totalChecked };
}"""


def main():
    server, base_url = start_local_server()
    summary = {
        "autoDetect": {},
        "publicPages": {},
        "studioTabs": {},
        "badges": {},
        "contextMenus": {},
        "roundTrip": {},
        "pageErrors": []
    }
    try:
        with sync_playwright() as pw:
            browser = launch_browser(pw)

            # 1. Browser locale auto-detection test (tr-TR vs en-US)
            ctx_tr = browser.new_context(locale="tr-TR", viewport={"width": 1440, "height": 900})
            p_tr = ctx_tr.new_page()
            p_tr.route("**/*", lambda r: r.continue_() if ("127.0.0.1" in r.request.url or r.request.url.startswith(("data:", "blob:"))) else r.abort())
            p_tr.goto(f"{base_url}/index.html", wait_until="domcontentloaded")
            p_tr.wait_for_timeout(400)
            tr_lang = p_tr.evaluate("window.ES_I18N && window.ES_I18N.getLang()")
            ctx_tr.close()

            ctx_en = browser.new_context(locale="en-US", viewport={"width": 1440, "height": 900})
            p_en = ctx_en.new_page()
            p_en.on("pageerror", lambda err: summary["pageErrors"].append(str(err)))
            p_en.route("**/*", lambda r: r.continue_() if ("127.0.0.1" in r.request.url or r.request.url.startswith(("data:", "blob:"))) else r.abort())

            # 2. Check all public, legal, help & guide pages in en-US
            public_pages = [
                "index.html", "yardim.html", "hakkimizda.html", "gizlilik.html", "sartlar.html",
                "rehber-arsa-neon-cizim.html", "rehber-ilan-metni.html", "rehber-ilan-olculeri.html",
                "rehber-kml-parsel.html", "rehber-sablon-kolaj.html", "rehber-video-seslendirme.html"
            ]
            print("[audit] scanning public pages...", flush=True)
            for pg in public_pages:
                p_en.goto(f"{base_url}/{pg}", wait_until="domcontentloaded", timeout=15000)
                p_en.wait_for_timeout(350)
                if pg == "index.html":
                    en_lang = p_en.evaluate("window.ES_I18N && window.ES_I18N.getLang()")
                    summary["autoDetect"] = {"trLocale": tr_lang, "enLocale": en_lang}
                    # Open auth modal to scan login/register too
                    p_en.evaluate("if(typeof openModal==='function') openModal('register');")
                    p_en.wait_for_timeout(150)
                res = p_en.evaluate(f"({SCAN_JS})({{ includeHidden: false }})")
                summary["publicPages"][pg] = {
                    "leakCount": len(res["leaks"]),
                    "sampleLeaks": res["leaks"][:15]
                }
                print(f"[audit] page {pg}: {len(res['leaks'])} leaks", flush=True)

            # 3. Studio app.html full 12-tab + sub-tabs + badges + right-click menus audit
            p_en.goto(f"{base_url}/app.html?mode=demo", wait_until="domcontentloaded", timeout=20000)
            p_en.wait_for_timeout(1600)
            print("[audit] app.html loaded", flush=True)
            p_en.evaluate("const ov=document.getElementById('onboardingOverlay'); if(ov) ov.remove();")
            p_en.evaluate("""async () => {
                const withTimeout = (pr, ms) => Promise.race([pr, new Promise(r => setTimeout(r, ms))]);
                if (typeof window.ensureCalloutLibrariesLoaded === 'function') await withTimeout(window.ensureCalloutLibrariesLoaded(), 4000);
                if (typeof window.ensureIconLibraryLoaded === 'function') await withTimeout(window.ensureIconLibraryLoaded(), 4000);
                if (typeof window.ensureSatelliteMapLoaded === 'function') await withTimeout(window.ensureSatelliteMapLoaded(), 4000);
                if (typeof window.load3DEngineImmediately === 'function') await withTimeout(window.load3DEngineImmediately(), 4000);
            }""")
            p_en.wait_for_timeout(400)
            print("[audit] lazy libs loaded", flush=True)

            tabs = ["data", "photo", "staging", "draw", "canva", "callout", "icons", "layers", "font", "create-template", "settings", "batch", "shapes", "qr", "brand"]
            for tb in tabs:
                p_en.evaluate(f"if(typeof switchTab==='function') switchTab('{tb}');")
                p_en.wait_for_timeout(80)
                # Expand details only inside active tab (not all hidden tabs at once!)
                p_en.evaluate(f"""() => {{
                    const sec = document.getElementById('tab-{tb}');
                    if (sec) sec.querySelectorAll('details').forEach(d => {{ d.open = true; }});
                }}""")
                p_en.wait_for_timeout(60)
                res = p_en.evaluate(f"({SCAN_JS})({{ selector: '.panel', checkOverflow: true }})")
                dock_res = p_en.evaluate(f"({SCAN_JS})({{ selector: '#canvasBottomDock', checkOverflow: true }})")
                summary["studioTabs"][tb] = {
                    "leakCount": len(res["leaks"]) + len(dock_res["leaks"]),
                    "overflowCount": len(res["overflows"]) + len(dock_res["overflows"]),
                    "sampleLeaks": (res["leaks"] + dock_res["leaks"])[:12],
                    "sampleOverflows": (res["overflows"] + dock_res["overflows"])[:6]
                }
                print(f"[audit] tab {tb}: {summary['studioTabs'][tb]['leakCount']} leaks, {summary['studioTabs'][tb]['overflowCount']} overflows", flush=True)

            # 4. Audit all 54 Mixkit + 641 SVG + 27 Neon badges in EN mode
            print("[audit] auditing 722 badges...", flush=True)
            badge_audit = p_en.evaluate("""() => {
                const TR_CHAR = /[çğıöşüÇĞİÖŞÜ]/;
                const mixkitLeaks = [];
                (window.MIXKIT_CALLOUT_TEMPLATES || []).forEach(tpl => {
                    for (const k of ['name', 'badge', 'title', 'subtitle']) {
                        const v = tpl[k] ? window.t(tpl[k]) : '';
                        if (TR_CHAR.test(v)) mixkitLeaks.push({ id: tpl.id, field: k, orig: tpl[k], en: v });
                    }
                });
                const svgLeaks = [];
                let svgTotal = 0;
                const libs = [window.CALLOUT_LIBRARY, window.PRO_CALLOUT_LIBRARY].filter(Boolean);
                for (const lib of libs) {
                    for (const catKey of Object.keys(lib)) {
                        const cat = lib[catKey];
                        if (!cat || !Array.isArray(cat.items)) continue;
                        const catTitleEn = window.t(cat.title || catKey);
                        if (TR_CHAR.test(catTitleEn)) svgLeaks.push({ cat: catKey, field: 'catTitle', en: catTitleEn });
                        for (const it of cat.items) {
                            svgTotal++;
                            const nameEn = window.t(it.name || '');
                            if (TR_CHAR.test(nameEn)) svgLeaks.push({ item: it.name, field: 'name', en: nameEn });
                            const svgEn = window.ES_I18N.translateSvgMarkup(it.svg || '');
                            const texts = Array.from(svgEn.matchAll(/<(?:text|tspan)\\b[^>]*>([^<]+)<\\/(?:text|tspan)>/gi)).map(m => m[1].trim());
                            for (const tx of texts) {
                                if (TR_CHAR.test(tx)) svgLeaks.push({ item: it.name, field: 'svgText', en: tx });
                            }
                        }
                    }
                }
                return {
                    mixkitTotal: (window.MIXKIT_CALLOUT_TEMPLATES || []).length,
                    mixkitLeakCount: mixkitLeaks.length,
                    mixkitSample: mixkitLeaks.slice(0, 15),
                    svgTotal,
                    svgLeakCount: svgLeaks.length,
                    svgSample: svgLeaks.slice(0, 20)
                };
            }""")
            summary["badges"] = badge_audit
            print(f"[audit] badges: mixkit={badge_audit['mixkitLeakCount']}/{badge_audit['mixkitTotal']} svg={badge_audit['svgLeakCount']}/{badge_audit['svgTotal']}", flush=True)

            # 5. Trigger right-click context menus & major modals
            print("[audit] auditing context menus & modals...", flush=True)
            ctx_audit = {}
            # 5a. 2D Object Context Menu
            p_en.evaluate("""() => {
                if (typeof addCustomTextBox === 'function') addCustomTextBox();
                const el = document.querySelector('#ui-layer .canvas-el');
                if (el && typeof window.openObjectContextMenu === 'function') window.openObjectContextMenu(el, true, 400, 300);
            }""")
            p_en.wait_for_timeout(150)
            ctx_audit["objectContextMenu"] = p_en.evaluate(f"({SCAN_JS})({{ selector: '#app-custom-context-menu, #objectContextMenu, .app-context-menu' }})")
            p_en.evaluate("() => { const m=document.getElementById('app-custom-context-menu'); if(m) m.remove(); }")

            # 5b. Satellite Map Modal & Global Cadastre Hub (use close-after-check safely)
            print("[audit] checking satellite modal...", flush=True)
            try:
                p_en.evaluate("() => { if(typeof window.openSatelliteMapModal==='function') window.openSatelliteMapModal(); }")
                p_en.wait_for_timeout(200)
                ctx_audit["satelliteModal"] = p_en.evaluate(f"({SCAN_JS})({{ selector: '#satelliteMapModal, #satMapModal' }})")
                # Also open Global Cadastre Hub inside EN mode to verify it has 0 Turkish leaks!
                p_en.evaluate("() => { if(typeof window.openGlobalCadastreHub==='function') window.openGlobalCadastreHub(); }")
                p_en.wait_for_timeout(150)
                ctx_audit["globalCadastreHub"] = p_en.evaluate(f"({SCAN_JS})({{ selector: '.swal2-popup' }})")
                p_en.evaluate("() => { if(window.Swal && Swal.close) Swal.close(); if(typeof window.closeSatelliteMapModal==='function') window.closeSatelliteMapModal(); }")
            except Exception as exc:
                ctx_audit["satelliteModal"] = {"leaks": [{"where": "error", "text": str(exc)}]}

            # 5c. 3D Context Menu (single + multi) & 3D Icon Picker
            print("[audit] checking 3D icon picker & 3D context menu...", flush=True)
            try:
                p_en.evaluate("() => { if(window.ThreeDEngine && window.ThreeDEngine.openIconPicker) window.ThreeDEngine.openIconPicker(); }")
                p_en.wait_for_timeout(200)
                ctx_audit["threeDIconPicker"] = p_en.evaluate(f"({SCAN_JS})({{ selector: '#threeDIconPickerModal' }})")
                p_en.evaluate("() => { if(window.ThreeDIconPicker) window.ThreeDIconPicker.close(); }")
            except Exception as exc:
                ctx_audit["threeDIconPicker"] = {"leaks": [{"where": "error", "text": str(exc)}]}

            try:
                p_en.evaluate("() => { if(window.ThreeDContextMenu && typeof window.ThreeDContextMenu.open === 'function' && window.ThreeDEngine) { const fakeEl = { id:'__test3d', name:'3D Öğe', elementType:'element_3d', orientation:'flat', locked:false, groupId:'g1', source2DSnapshot:'x' }; window.ThreeDEngine.setActiveElement && window.ThreeDEngine.setActiveElement(fakeEl); window.ThreeDContextMenu.open(fakeEl, 300, 200); } }")
                p_en.wait_for_timeout(150)
                ctx_audit["threeDContextMenu"] = p_en.evaluate(f"({SCAN_JS})({{ selector: '#app-custom-context-menu' }})")
                p_en.evaluate("() => { const m=document.getElementById('app-custom-context-menu'); if(m) m.remove(); }")
            except Exception as exc:
                ctx_audit["threeDContextMenu"] = {"leaks": [{"where": "error", "text": str(exc)}]}

            # 5d. admin.html check
            print("[audit] checking admin.html...", flush=True)
            try:
                p_adm = ctx_en.new_page()
                p_adm.route("**/*", lambda r: r.continue_() if ("127.0.0.1" in r.request.url or r.request.url.startswith(("data:", "blob:"))) else r.abort())
                p_adm.goto(f"{base_url}/admin.html", wait_until="domcontentloaded", timeout=15000)
                p_adm.wait_for_timeout(350)
                ctx_audit["adminHtml"] = p_adm.evaluate(f"({SCAN_JS})({{ includeHidden: false }})")
                p_adm.close()
            except Exception as exc:
                ctx_audit["adminHtml"] = {"leaks": [{"where": "error", "text": str(exc)}]}

            summary["contextMenus"] = {k: {"leakCount": len(v["leaks"]), "sample": v["leaks"][:15]} for k, v in ctx_audit.items()}
            print("[audit] checking round-trip EN -> TR -> EN...", flush=True)

            # 6. EN -> TR -> EN round-trip & user canvas text protection
            rt = p_en.evaluate("""async () => {
                const el = document.querySelector('#ui-layer .canvas-el');
                if (el) {
                    el.dataset.userEdited = '1';
                    el.textContent = 'Custom Penthouse Title 2026';
                }
                const enTab0 = document.querySelector('#mainTabs .tab-btn[data-tab="photo"]').textContent.trim();
                await window.ES_I18N.setLang('tr');
                const trTab = document.querySelector('#mainTabs .tab-btn[data-tab="photo"]').textContent.trim();
                const userAfterTr = el ? el.textContent : '';
                await window.ES_I18N.setLang('en');
                const enTab1 = document.querySelector('#mainTabs .tab-btn[data-tab="photo"]').textContent.trim();
                const userAfterEn = el ? el.textContent : '';
                return { enTab0, trTab, enTab1, userPreserved: userAfterTr === 'Custom Penthouse Title 2026' && userAfterEn === 'Custom Penthouse Title 2026' };
            }""")
            summary["roundTrip"] = rt

            ctx_en.close()
            browser.close()
    finally:
        server.shutdown()

    non_pixi_errors = [e for e in summary["pageErrors"] if "PIXI" not in e]
    summary["pageErrors"] = non_pixi_errors
    out_path = Path(r"C:\Users\Hatemi\.gemini\antigravity\brain\b04871ab-03e8-45e2-ab51-33dadaf4667b\scratch\i18n_audit_latest.json")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[audit] DONE -> {out_path}", flush=True)
    print(json.dumps({
        "autoDetect": summary["autoDetect"],
        "publicTotalLeaks": sum(v["leakCount"] for v in summary["publicPages"].values()),
        "studioTotalLeaks": sum(v["leakCount"] for v in summary["studioTabs"].values()),
        "studioTotalOverflows": sum(v["overflowCount"] for v in summary["studioTabs"].values()),
        "mixkitLeaks": summary["badges"].get("mixkitLeakCount"),
        "svgLeaks": summary["badges"].get("svgLeakCount"),
        "ctxLeaks": {k: v["leakCount"] for k, v in summary["contextMenus"].items()},
        "roundTrip": summary["roundTrip"],
        "pageErrors": len(summary["pageErrors"])
    }, ensure_ascii=False, indent=2), flush=True)


if __name__ == "__main__":
    main()
