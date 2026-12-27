"""
Emlak Studyom - Hizli Otomatik Saglamlik Kontrolu (Smoke Test)
Kullanim: python scripts/smoke_test.py
"""
import functools
import http.server
import json
import os
import re
import socketserver
import subprocess
import sys
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
EXCLUDE_DIRS = {"node_modules", ".git", "archive", "assets_backup"}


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
            kwargs = {"headless": True}
            if channel:
                kwargs["channel"] = channel
            return pw.chromium.launch(**kwargs), (channel or "chromium")
        except Exception:
            continue
    raise RuntimeError("Sistemde Chrome, Edge veya Playwright Chromium bulunamadi.")


def phase1_static_checks(results):
    # 1. JS syntax checks via node -c (batch in a single node call for speed)
    js_files = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS and d != "assets"]
        for fn in filenames:
            if fn.endswith(".js"):
                js_files.append(str(Path(dirpath) / fn))

    node_script = (
        "const {execFileSync}=require('child_process');"
        "const files=JSON.parse(process.argv[1]);"
        "const bad=[];"
        "for(const f of files){try{execFileSync(process.execPath,['-c',f],{stdio:'pipe'});}catch(e){bad.push(f);}}"
        "console.log(JSON.stringify({total:files.length,bad}));"
    )
    proc = subprocess.run(
        ["node", "-e", node_script, json.dumps(js_files)],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        check=True,
    )
    data = json.loads(proc.stdout.strip())
    assert data["bad"] == [], f"JS sentaks hatasi: {data['bad']}"
    results.append(("JS Sentaks Kontrolu", f"{data['total']} dosya hatasiz"))

    # 2. vercel.json validity
    v_path = ROOT / "vercel.json"
    if v_path.exists():
        v_obj = json.loads(v_path.read_text(encoding="utf-8"))
        assert "headers" in v_obj and "redirects" in v_obj, "vercel.json eksik alan"
        results.append(("vercel.json Yapisi", f"{len(v_obj['headers'])} header, {len(v_obj['redirects'])} redirect"))

    # 3. Local HTML asset references
    html_pages = [
        "index.html", "app.html", "admin.html", "gizlilik.html", "sartlar.html", "yardim.html", "hakkimizda.html",
        "rehber-kml-parsel.html", "rehber-ilan-olculeri.html", "rehber-ilan-metni.html",
        "rehber-video-seslendirme.html", "rehber-arsa-neon-cizim.html", "rehber-sablon-kolaj.html",
        "en/index.html", "en/parcel-boundary-drawer.html", "en/kml-map-viewer.html", "en/real-estate-callouts-badges.html"
    ]
    broken = []
    for page in html_pages:
        p = ROOT / page
        if not p.exists():
            broken.append(f"Eksik sayfa: {page}")
            continue
        content = p.read_text(encoding="utf-8", errors="ignore")
        for m in re.finditer(r'''(?:src|href)=["']([^"']+)["']''', content, re.I):
            val = m.group(1).strip()
            if re.match(r"^(https?:|data:|mailto:|tel:|#|javascript:)", val, re.I):
                continue
            clean = val.split("?")[0].split("#")[0]
            if clean and not (p.parent / clean).resolve().exists():
                broken.append(f"{page} -> {val}")
    assert broken == [], f"Kirik yerel referanslar: {broken}"
    results.append(("HTML Yerel Baglantilar", f"{len(html_pages)} sayfa, 0 kirik yol"))


def phase2_and_3_browser_checks(base_url, results):
    with sync_playwright() as pw:
        browser, engine_name = launch_browser(pw)
        context = browser.new_context(viewport={"width": 1440, "height": 900})

        def check_page_errors(page, url, wait_ms=1200):
            page_errors = []
            local_failures = []

            def on_pageerror(err):
                page_errors.append(str(err))

            def on_response(res):
                if res.url.startswith(base_url) and res.status >= 400:
                    local_failures.append(f"{res.status} {res.url}")

            def on_req_failed(req):
                if req.url.startswith(base_url):
                    local_failures.append(f"FAILED {req.url}")

            page.on("pageerror", on_pageerror)
            page.on("response", on_response)
            page.on("requestfailed", on_req_failed)
            page.goto(url, wait_until="domcontentloaded", timeout=20000)
            page.wait_for_timeout(wait_ms)
            return page_errors, local_failures

        # A) index.html (Vitrin + Kayit Modali)
        p_idx = context.new_page()
        errs, fails = check_page_errors(p_idx, f"{base_url}/index.html")
        assert errs == [], f"index.html JS hatasi: {errs}"
        assert fails == [], f"index.html dosya hatasi: {fails}"
        p_idx.evaluate("if(typeof openModal==='function') openModal('register');")
        p_idx.wait_for_timeout(200)
        reg_ok = p_idx.evaluate("Boolean(document.getElementById('registerPassword') && typeof handleRegister==='function')")
        assert reg_ok, "index.html kayit modali veya handleRegister bulunamadi"
        results.append(("Vitrin (index.html)", f"0 hata, kayit modali hazir ({engine_name})"))
        p_idx.close()

        # B) admin.html
        p_adm = context.new_page()
        errs, fails = check_page_errors(p_adm, f"{base_url}/admin.html")
        assert errs == [], f"admin.html JS hatasi: {errs}"
        assert fails == [], f"admin.html dosya hatasi: {fails}"
        adm_ok = p_adm.evaluate("Boolean(document.getElementById('accessDenied') && document.getElementById('adminPanel'))")
        assert adm_ok, "admin.html ana kapsayicilari eksik"
        results.append(("Admin Paneli (admin.html)", "0 hata, erisim koruma ekrani hazir"))
        p_adm.close()

        # C) app.html?mode=demo (Ana Studyo + Fonksiyon Akislari)
        p_app = context.new_page()
        errs, fails = check_page_errors(p_app, f"{base_url}/app.html?mode=demo", wait_ms=1800)
        assert errs == [], f"app.html JS hatasi: {errs}"
        assert fails == [], f"app.html yerel dosya hatasi: {fails}"

        # Loader kapanmis mi + kritik global nesneler
        core_check = p_app.evaluate("""() => {
            const loader = document.getElementById('initialAppLoader');
            const loaderHidden = !loader || loader.style.display === 'none' || getComputedStyle(loader).opacity === '0' || loader.classList.contains('hidden');
            const missing = [];
            for (const fn of ['switchTab', 'addCustomTextBox', 'undoGlobal', 'requestAutoSave', 'load3DEngineImmediately', 'openSatelliteMapModal', 'closeSatelliteMapModal', 'saveImage', 'exportMultiFormat', 'getScopedStorageKey', 'toggleArrowPicker', 'toggleMobileMenu']) {
                if (typeof window[fn] !== 'function') missing.push(fn);
            }
            for (const obj of ['AppBus', 'OmniSearch', 'SatelliteMapModule', 'SecurityGuard', 'PhotoStagingArchive', 'OnboardingTour', 'ARROW_STYLES']) {
                if (!window[obj]) missing.push(obj);
            }
            const scopedOk = window.getScopedStorageKey('test_key').startsWith('es:');
            const arrowsLen = Array.isArray(window.ARROW_STYLES) ? window.ARROW_STYLES.length : 0;
            return { loaderHidden, missing, scopedOk, arrowsLen };
        }""")
        assert core_check["missing"] == [], f"Eksik cekirdek moduller: {core_check['missing']}"
        assert core_check["scopedOk"] and core_check["arrowsLen"] == 20, f"Izole depolama veya ok stilleri eksik: {core_check}"
        results.append(("Ana Studyo Acilisi", "0 JS/dosya hatasi, tum ana moduller yuklu (20 ok + scoped storage)"))

        # AppBus olay kanali testi
        bus_ok = p_app.evaluate("""() => {
            let hit = 0;
            const off = window.AppBus.on('tab:changed', (d) => { if (d && d.tab === 'photo') hit++; });
            switchTab('photo');
            off();
            return hit === 1;
        }""")
        assert bus_ok, "AppBus tab:changed olayi tetiklenmedi"
        results.append(("Ortak Olay Kanali (AppBus)", "on/emit/off hatasiz calisti"))

        # Sekme gecisleri
        tabs = ["data", "photo", "draw", "canva", "callout", "icons", "font", "batch", "data"]
        for tb in tabs:
            p_app.evaluate(f"switchTab('{tb}')")
            p_app.wait_for_timeout(60)
        results.append(("Sekme Gecisleri", f"{len(tabs)} sekme gecisi hatasiz"))

        # Kolaj1 sablon testi
        p_app.evaluate("switchTab('canva')")
        p_app.wait_for_timeout(200)
        p_app.evaluate("const card = document.querySelector('#kolajGrid .canva-tpl-card'); if(card) card.click();")
        p_app.wait_for_timeout(500)
        kolaj_info = p_app.evaluate("""() => {
            const wrap = document.getElementById('kolaj-wrapper');
            const slots = wrap ? wrap.querySelectorAll('.kolaj-foto').length : 0;
            const firstSlot = wrap ? wrap.querySelector('.kolaj-foto[data-kolaj-no=\"1\"]') : null;
            return { hasWrap: Boolean(wrap), slots, firstW: firstSlot ? firstSlot.style.width : '' };
        }""")
        assert kolaj_info["hasWrap"] and kolaj_info["slots"] == 4, f"Kolaj1 yuklenemedi: {kolaj_info}"
        results.append(("Kolaj1 Sablonu", f"4 gorsel alani olustu (1. slot width={kolaj_info['firstW']})"))

        # OmniSearch + Son Kullanilanlar
        p_app.evaluate("""() => {
            const inp = document.getElementById('omniSearchInput');
            if (inp) { inp.value = 'Ölçü'; window.OmniSearch.performSearch('Ölçü'); }
            window.OmniSearch.openRecent();
            window.OmniSearch.closeRecent();
            window.OmniSearch.closeSearch();
        }""")
        results.append(("Arama & Son Kullanilanlar", "eval olmadan arama ve gecmis penceresi calisti"))

        # Metin ekleme & Undo
        before_cnt = p_app.evaluate("document.querySelectorAll('#ui-layer .canvas-el').length")
        p_app.evaluate("addCustomTextBox();")
        p_app.wait_for_timeout(150)
        after_add = p_app.evaluate("document.querySelectorAll('#ui-layer .canvas-el').length")
        assert after_add > before_cnt, f"Metin kutusu eklenemedi ({before_cnt} -> {after_add})"
        p_app.evaluate("window.undoGlobal();")
        p_app.wait_for_timeout(150)
        results.append(("Metin Ekleme & Geri Al", f"Tuval ogesi {before_cnt}->{after_add}, undoGlobal hatasiz"))

        # Harita modal ac-kapa (ag hatasi uretmeden, lazy loader dahil)
        sat_open = p_app.evaluate("""async () => {
            if (typeof window.ensureSatelliteMapLoaded === 'function') {
                await window.ensureSatelliteMapLoaded();
            }
            window.openSatelliteMapModal();
            await new Promise(r => setTimeout(r, 250));
            const m = document.getElementById('satelliteMapModal') || document.getElementById('satMapModal');
            const isOpen = m ? getComputedStyle(m).display !== 'none' : false;
            const ok = Boolean(isOpen && window.L && window.DroneRigEngine && window.SatelliteMapModule && typeof window.SatelliteMapModule.openModal === 'function');
            window.closeSatelliteMapModal();
            return ok;
        }""")
        assert sat_open, "Harita modali (lazy loader + Leaflet + DroneRig) acilamadi"
        results.append(("Uydu Harita Modali", "Tembel yukleme, Leaflet, DroneRig ve ac-kapa hatasiz"))

        # 3D Motoru on-demand yukleme kontrolu + 3D Ikon Secici modulu
        three_ok = p_app.evaluate("""async () => {
            await window.load3DEngineImmediately();
            if (!window.ThreeDEngine || !window.ICON_LIBRARY || !window.ThreeDIconPicker || !window.ThreeDContextMenu || !window.ThreeDDockControls || !window.ThreeDAssetsLoader) return false;
            await window.ThreeDEngine.openIconPicker();
            const cards = document.querySelectorAll('#threeDIconCardsGrid .three-d-icon-card').length;
            window.ThreeDIconPicker.close();
            return cards > 0;
        }""")
        assert three_ok, "ThreeDEngine, ThreeDIconPicker veya ThreeDContextMenu yuklenemedi"
        results.append(("3D Motoru & Ikon Secici", "Talep uzerine hatasiz yuklendi ve ikon kartlari acildi"))

        # Ikonlar & Rozetler tembel veri kutuphaneleri kontrolu
        lazy_libs = p_app.evaluate("""async () => {
            switchTab('icons');
            if (typeof window.ensureIconLibraryLoaded === 'function') await window.ensureIconLibraryLoaded();
            const iconCats = document.querySelectorAll('#iconCategoryList .accordion-header, #iconCategoryList > *').length;

            switchTab('callout');
            if (typeof window.ensureCalloutLibrariesLoaded === 'function') await window.ensureCalloutLibrariesLoaded();
            const coCount = document.querySelectorAll('#calloutAccordion .accordion-header').length;
            return {
                hasIconLib: Boolean(window.ICON_LIBRARY && Object.keys(window.ICON_LIBRARY).length > 0),
                hasProLib: Boolean(window.PRO_CALLOUT_LIBRARY && Object.keys(window.PRO_CALLOUT_LIBRARY).length > 0),
                extraLoaded: Boolean(window._extraCalloutsLoaded),
                iconCats,
                coCount
            };
        }""")
        assert lazy_libs["hasIconLib"] and lazy_libs["hasProLib"] and lazy_libs["extraLoaded"], f"Veri kutuphaneleri yuklenemedi: {lazy_libs}"
        assert lazy_libs["coCount"] >= 10 and lazy_libs["iconCats"] > 0, f"Ikon/Rozet panelleri bos: {lazy_libs}"
        results.append(("Ikon & Rozet Veri Paketleri", f"Ikon={lazy_libs['iconCats']} kat., Rozet={lazy_libs['coCount']} kat. (PRO dahil)"))

        assert errs == [], f"Etkilesim sirasinda JS hatasi olustu: {errs}"
        assert fails == [], f"Etkilesim sirasinda yerel dosya hatasi olustu: {fails}"

        browser.close()


def main():
    t0 = time.time()
    results = []
    server, base_url = start_local_server()
    try:
        phase1_static_checks(results)
        phase2_and_3_browser_checks(base_url, results)
    finally:
        server.shutdown()

    elapsed = time.time() - t0
    print("\n=== EMLAK STUDYOM SMOKE TEST RAPORU ===")
    for name, detail in results:
        print(f"[OK] {name}: {detail}")
    print(f"\nToplam {len(results)}/{len(results)} kontrol basariyla gecti ({elapsed:.1f} sn).")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"\n[FAIL] Smoke test basarisiz: {exc}", file=sys.stderr)
        sys.exit(1)
