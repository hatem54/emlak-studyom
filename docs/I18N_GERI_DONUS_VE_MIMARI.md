# Emlak Stüdyom — Çoklu Dil (TR / EN) Geri Dönüş (Rollback) Kılavuzu

Bu belge, İngilizce dil entegrasyonu (`feat/i18n-en`) sırasında veya sonrasında herhangi bir sorun görülmesi halinde **1 saniyede sıfır veri kaybıyla geri dönme** adımlarını içerir.

## 1. Canlı Yayın Güvencesi
- Canlı yayındaki `main` dalı **`backup-v568-pre-i18n` (`a8b2d48`)** noktasında korunmaktadır.
- Tüm çoklu dil geliştirmeleri yerel `feat/i18n-en` dalında yürütülür.

## 2. Üç Kademeli Geri Dönüş Yöntemi

### Kademe A — Kod Silmeden Anlık Kapatma (0 Saniye)
Tarayıcı konsolundan veya `core/i18n.js` başından:
```js
window.ES_I18N_ENABLED = false;
ES_I18N.setLang('tr');
```
çalıştırıldığında tüm DOM anında orijinal Türkçe düğümlerine döner ve çeviri gözlemcisi tamamen kapanır.

### Kademe B — Önceki Sağlam Faza Dönme (Faz Bazlı Etiketler)
Her faz tamamlandığında yerel etiket (`i18n-phase-1`, `i18n-phase-2`, `i18n-phase-3`, `i18n-phase-4`, `i18n-phase-5`, `i18n-phase-6`) oluşturulur. Sadece son fazı geri almak için:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/rollback_i18n.ps1 -Target i18n-phase-3
```

### Kademe C — İngilizce Öncesi Orijinal Sürüme Tam Dönüş (`v568`)
Tüm çalışmayı devre dışı bırakıp doğrudan `v568` ana sürüme geçmek için:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/rollback_i18n.ps1 -Target main
```
(veya doğrudan `git checkout main`). `feat/i18n-en` dalı silinmez, kenarda yedek olarak kalır.
