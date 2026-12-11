# Emlak Stüdyom - Güvenlik ve Sistem Durumu Envanteri

> **Son Güncelleme:** 10 Aralık 2026 (Güvenlik, performans ve dosya düzeni iyileştirmeleri: Bölüm 5)  
> **Amaç:** Bu belge, geçmiş sohbetlerde **zaten yapılmış olan güvenlik önlemlerini** ve **hâlâ yapılması gereken eksikleri** net olarak ayırır. Her yeni yapay zeka ajanı veya geliştirici, daha önce yapılmış işleri tekrar sormamak ve sıfırdan incelememek için **önce bu belgeye bakmalıdır.**

---

## 1. ✅ DAHA ÖNCE YAPILANLAR (TAMAMLANMIŞ VE DEVREDE OLANLAR)

Bu maddeler daha önce çözülmüştür, kodda veya harici panellerde aktiftir; tekrar sıfırdan araştırılması gerekmez:

### 1.1. Google Cloud / Maps API Anahtarı Domain Kısıtlaması
- **Durum:** ✅ Tamamlandı.
- **Açıklama:** `config.js` ve uydu modüllerinde yer alan Google anahtarı (`AIzaSy...`) Google Cloud Console üzerinden **HTTP Referrer (Websites)** kısıtlamasına bağlanmıştır.
- **İzin Verilen Domainler:**
  - `https://emlakstudyom.com/*`
  - `https://*.emlakstudyom.com/*`
  - `http://localhost:5500/*` ve `http://127.0.0.1:*/*`
- **Sonuç:** Anahtar istemci kodunda (JS içinde) bulunmak zorundadır (Google Maps JS API istemcide çalışır). Ancak başka bir web sitesi veya kişi bu anahtarı çalıp kendi sitesinde ya da harici sunucusunda kullanamaz; Google 403 Forbidden döner.

### 1.2. Cloudflare Worker ile Gemini API Anahtarının Gizlenmesi
- **Durum:** ✅ Tamamlandı.
- **Worker Adresi:** `https://small-lab-3110.emlakstudyomtr.workers.dev`
- **Açıklama:** İstemci tarafında (`app.html`, `main.js`, `ai-assistant.js` vb.) hiçbir açık Google Gemini API anahtarı bırakılmamıştır. Tüm AI ve OCR çağrıları bu Worker üzerinden aktarılır.
- **Güvenlik Başlığı:** İsteklerde `X-Emlak-Client: emlak-studyom-core-v7` başlığı kontrol edilir; dışarıdan direkt bot/curl istekleri engellenmiştir.

### 1.3. İstemci Tarafı Sahte Pro / Admin Bypass Hilelerinin Temizlenmesi
- **Durum:** ✅ Tamamlandı.
- **Açıklama:** Önceden tarayıcı konsolundan `localStorage.setItem('emlak_admin_bypass', 'true')` yazılarak açılabilen kontroller temizlenmiş; yetkilendirme Supabase oturumuna bağlanmıştır.

### 1.4. Müşteri Fotoğraflarının Sunucuya Yüklenmemesi (Sıfır Sunucu Yükü / KVKK)
- **Durum:** ✅ Tamamlandı.
- **Açıklama:** Fotoğraf düzenleme, yapay zeka netleştirme, silgi, 3D ve export tamamen tarayıcının kendi tuvalinde (Canvas / WebGL) işlenir. Müşteri görselleri sunucuya yüklenmediği için veri sızıntısı riski yoktur.

### 1.5. Admin Paneli XSS Kalkanı (HTML Escape)
- **Durum:** ✅ Tamamlandı.
- **Dosya:** `admin.html`
- **Açıklama:** Kullanıcı adları, e-postalar, lisans notları ve geri bildirim mesajları ekrana basılırken `escapeHtml()` fonksiyonundan geçirilerek zararlı HTML/script enjeksiyonu riski tamamen sıfırlanmıştır.

### 1.6. Supabase RLS ve Rol Koruma SQL Kalkanı
- **Durum:** ✅ Dosya güncellendi (`supabase_schema.sql`).
- **Açıklama:** `is_admin()` fonksiyonu eklenerek sonsuz özyineleme riski kaldırılmış; kullanıcıların aktif lisans kodlarını listeleyebilmesi engellenmiş ve `protect_profile_roles` trigger'ı ile kullanıcıların kendi rollerini admin yapması engellenmiştir. Kullanıcının Supabase SQL Editor'de bir kez çalıştırması yeterlidir.

### 1.7. Merkezi Giriş ve Dosya Güvenlik Kalkanı (SecurityGuard)
- **Durum:** ✅ Tamamlandı.
- **Dosyalar:** `modules/security-guard.js`, `app.html`, `modules/satellite-cadastre.js`, `modules/export.js`, `modules/three-d-engine.js`, `modules/parser-core.js`, `main.js`
- **Açıklama:** Uygulamaya giren tüm veri kanalları (dosya yüklemeleri, sürükle-bırak, pano yapıştırma, KML/KMZ, JSON şablonları, 3D modeller ve OCR) koruma altına alınmıştır:
  - **XSS & XXE Koruması:** DOMPurify destekli HTML arındırma (`sanitizeHtml`), KML popup güvenliği (`escapeHtml`), XXE XML entity engeli (`validateKmlText`) ve ID arındırma (`sanitizeId`).
  - **Zararlı Uzantı & Sahtecilik Engeli:** `.exe`, `.bat`, `.cmd`, `.sh`, `.php`, `.js` vb. tüm çalıştırılabilir dosyalar engellenmiştir.
  - **Piksel Bombası & Dekompresyon Koruması:** Aşırı yüksek çözünürlüklü (8K+ / 40MP+) ve sahte/bozuk görseller decode probe ile engellenir.
  - **Hata Yakalama & Donma Önleme:** 3D GLTF yükleyicisi ve FileReader okuyucularına `onerror` korumaları eklenmiş; bekleme ekranının (`hideAppLoading`) donup kalması önlenmiştir.

---

## 2. ⚠️ HÂLÂ YAPILMASI GEREKENLER

### 2.1. ✅ Ortak Bilgisayarda Verilerin Karışması (Emlak Ofisi Senaryosu - 11 Aralık 2026 Çözüldü)
- **Dosyalar:** `core/utils.js`, `js/mode-manager.js`, `js/autoSave.js`, `js/brandManager.js`, `modules/ai-assistant.js`, `modules/photo-staging.js`, `modules/template-responsive-engine.js`, `modules/satellite-core.js`, `modules/voiceover-studio.js`, `modules/template-builder.js`
- **Yapılan Çözüm:** `window.getActiveStorageUserId()` ve `window.getScopedStorageKey(baseKey)` ile tüm otomatik taslak (`latest_save`), marka şablonları (`canvaBrandTemplates`), özel şablonlar (`emlakstudiom_custom_templates`), kişisel AI/TTS/Harita anahtarları, kotalar ve son harita konumu `es:<uid>:<anahtar>` biçiminde kullanıcıya özel ayrıştırıldı. Farklı bir kullanıcı giriş yaptığında veya çıkış (`handleLogout`) yapıldığında eski/düz anahtarlar otomatik temizlenir.

---

## 3. 🎯 HIZLI KARAR VE ÖNCELİK REHBERİ

1. **"Google anahtarımız çalınır mı?"** ➡️ Hayır, Google Cloud Console'da referrer kısıtlaması zaten yapılmıştır. Sadece kendi alan adınızda çalışır.
2. **"Gemini anahtarımız açıkta mı?"** ➡️ Hayır, Cloudflare Worker arkasında gizlenmiştir.
3. **"İlk neye müdahale edilmeli?"** ➡️ `supabase_schema.sql` RLS düzeltmesi (Madde 2.1 ve 2.2) ve `admin.html` XSS düzeltmesi (Madde 2.3).
4. **"Açılış hızı için neye bakılmalı?"** ➡️ `docs/ACILIS_PERFORMANS_YOL_HARITASI.md` belgesindeki Faz 1'den başlanmalıdır.

---

## 4. 🔎 YAYIN ÖNCESİ DENETİM (11 Kasım 2026)

> **Kapsam:** Güvenlik, çok kullanıcılı kullanımda donma/kasma, dış servis limitleri, veri kaybı, KVKK.
> **Yöntem:** Kod okuma ve statik analiz. Önceki raporların (`PRODUCTION_AUDIT_REPORT.md`, `REKLAM_ONCESI_SON_KONTROL.md`) iddiaları kodla tek tek karşılaştırıldı.
> **Düzeltme ilerlemesi:** [arsiv/YAYIN_ONCESI_DUZELTMELER.md](arsiv/YAYIN_ONCESI_DUZELTMELER.md) (hangi madde yapıldı, hangisi bekliyor).
> **Son durum (12 Kasım 2026, 07:49):** Kod gerektiren tüm maddeler, Supabase SQL sertleştirmesi (4.6), Resend SMTP e-posta entegrasyonu (Ready to send) ve 12 adet test görselinin temizlenmesi (4.8) başarıyla tamamlandı.

### 4.1. Bu Denetimde Bakılan Alanlar (sonraki taramada tekrar bakılmasına gerek yok, sadece değişen dosyalar)
| Alan | Bakılan dosyalar | Sonuç |
|---|---|---|
| İstemcideki anahtarlar | `config.js`, `modules/ai-assistant.js`, `satellite-core.js`, `voiceover-studio.js` | `service_role` yok ✓. Harita anahtarı TTS için de kullanılıyordu |
| Supabase RLS | `supabase_schema.sql`, `js/subscription.js`, `js/mode-manager.js` | `profiles`, `license_codes` doğru ✓. `feedback` şemada yok, `error_logs` herkese açık yazma |
| Admin XSS | `admin.html` | Tüm alanlar `escapeHtml` ile basılıyor ✓ |
| Proje/taslak içe aktarma | `modules/export.js:3662`, `js/autoSave.js`, `modules/state.js` | DOMPurify var ✓; autoSave'de zayıf regex temizleyici |
| CDN betikleri | `app.html`, `index.html`, `admin.html` | 11 CDN, hiçbirinde SRI yok |
| Herkese açık dosyalar ve başlıklar | kök dizin, `robots.txt` | `_headers` yok, `docs/`, `archive/`, `*.sql` yayında |
| Service Worker | `sw.js`, `ui/pwa-install.js` | Network-first ✓; `skipWaiting` karışık sürüm riski |
| Dış servisler | Nominatim, Gemini Worker, Google 3D Tiles/TTS, Supabase SMTP/Realtime | Limitler Kapasite tablosunda |
| Açılış yükü | `app.html` | 104 yerel JS (5,8 MB) + 11 CDN, neredeyse tamamı bloklayıcı |
| Bellek / donma | `modules/state.js`, `template-builder.js`, `js/autoSave.js`, `tpl_kolaj/kolaj.js` | Çerçeve fotoğrafları ham dataURL + 40 adım geri al kopyası |
| Veri kaybı | `js/autoSave.js` | Şablon çerçeveleri (`tb-image-frame`) autoSave'de yok; çizim imzası sadece adet |
| KVKK | `gizlilik.html`, `js/auth.js` | Servisler/yurt dışı aktarım yazmıyor, kayıt onayı yok |

### 4.2. Kodla Çözülemeyen, Panelden Yapılacaklar (kullanıcı kontrol edecek)
- [x] Supabase feedback tablosu oluşturuldu ve RLS açıldı (4.6 SQL çalıştırıldı)
- [x] Supabase özel SMTP (Resend entegrasyonu tamamlandı, emlakstudyom.com DKIM/SPF/DMARC aktif, Ready to send)
- [x] Google Cloud: Ödeme yöntemi tanımlı değil (tamamen ücretsiz katmanda); uygulama içi otomatik fallback sayesinde kota dolunca kesintisiz ücretsiz Standart ses motoruna geçiş aktif
- [ ] Gemini anahtarı ücretli katmanda mı (ücretsizde dakikada ~10-15 istek)
- [x] Cloudflare Worker: IP rate limit (`AI_RATE_LIMITER`: 30 istek / 60 sn) + Origin allowlist + `GEMINI_API_KEY` Secret aktif (10 Aralık 2026)
- [ ] Supabase Auth Dashboard: Leaked Password Protection (Pro plan gerektirir — ücretsiz planda `auth.js` ve `mode-manager.js` içinde 8+ karakter & yaygın şifre engeli aktif)
- [x] Barındırma & Güvenlik Başlıkları (10 Aralık 2026): Canlı site **Vercel** üzerinde barındırılıyor (`guzelhosting.com` DNS → `216.198.79.1`). Vercel için kök dizine `vercel.json` eklendi (`X-Frame-Options`, `nosniff`, `Referrer-Policy`, `HSTS`, `admin.html` için `DENY`/`noindex`/`no-store` ve teknik dosyalar `supabase_schema.sql`, `AGENTS.md`, `docs/`, `archive/` için `/` yönlendirmesi). GitHub'a push edildiğinde Vercel otomatik yayınlar.

### 4.3. Bilinçli Olarak Ertelenen / Geri Çekilen Öneriler
- **Uydu modüllerini ve `heic2any`'yi gecikmeli yükleme:** 3 Ekim rollback geçmişi nedeniyle (bkz. `ACILIS_PERFORMANS_YOL_HARITASI.md` 3.1) acil listeden çıkarıldı.
- **Pro/filigran kontrolünü sunucuya taşıma, lisans kodu güçlendirme, Esri lisansı, mesafeli satış/ETBİS, çerez bandı:** Ücretli plana geçmeden önce yapılacak.

## 4.4. Sonraki Taramada Bakılacaklar
- `docs/arsiv/YAYIN_ONCESI_DUZELTMELER.md` içindeki `✅` maddelerin canlıda doğrulanması (kullanıcı testi).
- 4.2'deki panel maddelerinin sonucu.
- Yeni eklenen modüllerde: global `mousemove` dinleyicisi, ham dataURL saklama, `innerHTML` ile temizlenmemiş veri.

---

## 5. 🛡️ 10 ARALIK 2026 GÜVENLİK, PERFORMANS VE TEMİZLİK GÜNCELLEMESİ

- **Supabase Canlı Sertleştirme (`security_performance_hardening_v2`):**
  - `is_admin()` özel `private` şemasına taşındı; tetikleyici fonksiyonların (`error_logs_guard`, `handle_new_user`, `handle_new_user_profile`, `protect_profile_roles`) `anon`/`authenticated` RPC çalıştırma izinleri kapatıldı; `redeem_license_code` yalnızca `authenticated` role sınırlandı.
  - `profiles`, `license_codes`, `feedback`, `error_logs`, `waitlist` üzerindeki mükerrer RLS politikaları tekilleştirildi, `(select auth.uid())` optimizasyonu ve yabancı anahtar indeksleri eklendi. (`supabase_schema.sql` Bölüm 9 ile eşitlendi.)
- **Cloudflare Worker (`small-lab-3110` V3.4):**
  - `GEMINI_API_KEY` kod içinden çıkarılıp Cloudflare Worker Secret (`env.GEMINI_API_KEY`) olarak saklandı.
  - IP başına dakikada 30 POST sınırı (`AI_RATE_LIMITER`), Origin izin listesi ve trace izleme aktif edildi.
- **Ön Yüz & Yayım Güvenliği:**
  - `js/searchManager.js` içindeki `eval()` çağrıları kaldırılıp güvenli doğrudan fonksiyon eşleşmesine geçirildi.
  - `js/auth.js` ve `js/mode-manager.js` yeni kayıt / şifre yenilemede en az 8 karakter, harf+rakam ve yaygın zayıf şifre engeline geçirildi.
  - `pixi-filters.min.js` yerelleştirilerek `assets/vendor/pixi-filters.min.js` altına alındı ve `sw.js` (`v533`) önbelleğine eklendi.
  - Canlı sunucu (Vercel) için `vercel.json` eklendi; tüm güvenlik başlıkları ve teknik dosya yönlendirmeleri aktif edilecek şekilde hazırlandı.
- **Klasör, Görsel & Ajan Düzeni:**
  - Kural dosyası `AGENTS.md` içinde tekilleştirildi (`GEMINI.md` kaldırıldı), eski raporlar `docs/arsiv/` altına taşındı, `scratch/`, `update.ps1`, `preview_ajans.html` ve kullanılmayan `assets/logo/eski_logo_yedek/` temizlendi, `archive/` `.gitignore`'a eklendi.
  - Büyük açılış görselleri (`header-skyline-gemini-matched.webp/png`, `splash_background.jpg`, `bodrum_luxury_villa.jpg`) kalite korunarak ~3,6 MB küçültüldü.
  - Proje `codebase-memory` MCP'sinde indekslendi (`3.200` düğüm, `13.655` kenar).

