/**
 * ============================================================================
 * SMART PARSER PRO 2.0 - EMLAK İLAN AYRIŞTIRICI
 * modules/parser-core.js
 * ============================================================================
 * Sahibinden.com, Hepsiemlak, Emlakjet, Zingat ve WhatsApp formatındaki
 * ilan metinlerini derinlemesine analiz edip tüm form alanlarına, standart
 * şablon kutularına ve Canva şablonlarına aktarır.
 */

(function(window) {
    'use strict';

    // 0. Görselden OCR (Gemini Vision) ile Metin Çıkarma
    window.handleOcrImageUpload = async function(input) {
        if (!input.files || !input.files[0]) return;
        const file = input.files[0];
        input.value = ''; // Reset input

        // Güvenlik & Boyut Kontrolü (Maks: 15MB, sadece geçerli raster görseller)
        if (window.SecurityGuard && typeof window.SecurityGuard.validateImageFileAsync === 'function') {
            const check = await window.SecurityGuard.validateImageFileAsync(file, {
                maxSize: 15 * 1024 * 1024,
                maxDimension: 8192
            });
            if (!check.valid) {
                if (typeof Swal !== 'undefined') {
                    Swal.fire('Güvenlik Uyarısı', check.error, 'warning');
                } else if (typeof window.showAppToast === 'function') {
                    window.showAppToast(check.error, 'warning');
                } else {
                    alert(check.error);
                }
                return;
            }
        }
        
        const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());
        const reader = new FileReader();
        reader.onerror = () => {
            const btn = document.getElementById('btnSmartParse');
            if (btn) btn.innerHTML = isEn ? 'Extract Text' : 'Metni Süz';
            if (typeof Swal !== 'undefined') Swal.fire(isEn ? 'Error' : 'Hata', isEn ? 'Could not read image.' : 'Görsel okunamadı.', 'error');
            else alert(isEn ? 'Could not read image.' : 'Görsel okunamadı.');
        };
        reader.onload = async function(e) {
            const btn = document.getElementById('btnSmartParse');
            const originalBtnHtml = btn ? btn.innerHTML : (isEn ? 'Extract Text' : 'Metni Süz');
            if (btn) btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${isEn ? 'Reading Image...' : 'Görsel Okunuyor...'}`;

            try {
                // 1. Tesseract.js kütüphanesini dinamik yükle (Eğer yoksa)
                if (typeof Tesseract === 'undefined') {
                    if (btn) btn.innerHTML = `<i class="fa-solid fa-cloud-arrow-down fa-spin"></i> ${isEn ? 'Loading Engine...' : 'Motor Yükleniyor...'}`;
                    await new Promise((resolve, reject) => {
                        const script = document.createElement('script');
                        script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
                        script.onload = resolve;
                        script.onerror = reject;
                        document.head.appendChild(script);
                    });
                }

                if (btn) btn.innerHTML = `<i class="fa-solid fa-brain fa-spin"></i> ${isEn ? 'Analyzing Text...' : 'Metin Çözümleniyor...'}`;

                // 2. Tarayıcıda (Offline/Yerel) OCR İşlemi
                const result = await Tesseract.recognize(
                    e.target.result,
                    isEn ? 'eng' : 'tur',
                    {
                        logger: m => {
                            if (m.status === 'recognizing text' && btn) {
                                btn.innerHTML = isEn
                                    ? `<i class="fa-solid fa-cog fa-spin"></i> Reading ${Math.round(m.progress * 100)}%`
                                    : `<i class="fa-solid fa-cog fa-spin"></i> Okunuyor %${Math.round(m.progress * 100)}`;
                            }
                        }
                    }
                );

                let extractedText = result.data.text;

                // --- AKILLI FİLTRELEME (Blacklist Yöntemi) ---
                if (extractedText) {
                    const lines = extractedText.split('\n');
                    
                    // Kesinlikle atılacak çöp kelimeler (öznitelik, mahalle no, pafta, zemin vb.)
                    const excludedKeywords = [
                        'öznitelik', 'bina/bb', 'mahalle no', 'zemin tip', 'pafta', 'mevkii', 'favori', 'paylaş', 
                        'mesaj', 'ara', 'yazdır', 'ilan no', 'ilan tarihi', 'hesap açma', 'güvenlik', 'şikayet', 
                        'detaylı bilgi', 'büyük fotoğraf', 'fotoğraf', 'video', 'giriş yap', 'üye ol', '11:16', '5g', 'lte'
                    ];
                    
                    const filteredLines = lines.filter(line => {
                        const lower = line.toLocaleLowerCase('tr-TR').trim();
                        
                        // Çok kısa (1-2 harfli) anlamsız satırları at (il hariç)
                        if (lower.length < 2) return false;
                        if (lower.length === 2 && lower !== 'il') return false;
                        
                        // İçinde istenmeyen kelimeler geçiyorsa DİREKT AT
                        if (excludedKeywords.some(bad => lower.includes(bad))) return false;
                        
                        // Kalan tüm satırları tut (Sakarya, Adapazarı gibi değerlerin silinmemesi için)
                        return true;
                    });
                    
                    // Temizlenmiş metin
                    extractedText = filteredLines.join('\n').trim();
                }

                if (extractedText && extractedText.length > 0) {
                    const aiTextEl = document.getElementById('aiText');
                    if (aiTextEl) {
                        aiTextEl.value = (aiTextEl.value ? aiTextEl.value + '\n\n' : '') + extractedText;
                        if (typeof window.smartParse === 'function') {
                            window.smartParse();
                        }
                        if (typeof window.toggleSmartSuggestions === 'function') {
                            window.toggleSmartSuggestions(true);
                        }
                    }
                    
                    // Başarılı uyarısını popup yerine butonda göster
                    if (btn) {
                        const okLabel = isEn ? 'Success' : 'Başarılı';
                        btn.innerHTML = `<i class="fa-solid fa-check"></i> ${okLabel}`;
                        setTimeout(() => {
                            if (btn.innerHTML.includes(okLabel)) {
                                btn.innerHTML = originalBtnHtml;
                            }
                        }, 2500);
                    }
                } else {
                    throw new Error(isEn ? "Could not extract meaningful listing data from the image." : "Görselden anlamlı bir emlak verisi çıkarılamadı.");
                }
            } catch (err) {
                console.error("Yerel OCR Hatası:", err);
                if (typeof Swal !== 'undefined') {
                    Swal.fire(isEn ? 'Error' : 'Hata', (isEn ? 'Local error reading image: ' : 'Görsel okunurken yerel bir hata oluştu: ') + err.message, 'error');
                }
                if (btn) btn.innerHTML = originalBtnHtml;
            }
        };
        reader.readAsDataURL(file);
    };

    // CTRL+V ile Görsel Yapıştırma Desteği
    document.addEventListener('DOMContentLoaded', () => {
        const aiTextEl = document.getElementById('aiText');
        if (aiTextEl) {
            aiTextEl.addEventListener('paste', function(e) {
                const items = (e.clipboardData || e.originalEvent.clipboardData).items;
                for (let index in items) {
                    const item = items[index];
                    if (item.kind === 'file' && item.type.startsWith('image/')) {
                        e.preventDefault(); // Metin kutusuna normal yapıştırmayı durdur
                        const blob = item.getAsFile();
                        const dt = new DataTransfer();
                        dt.items.add(blob);
                        const input = document.getElementById('ocrImageInput');
                        if (input) {
                            input.files = dt.files;
                            window.handleOcrImageUpload(input);
                        }
                    }
                }
            });
        }
    });

    // 1. Yazıyla Yazılmış Sayıları Rakamlara Çevirici (TR & EN)
    const TURKISH_NUMS = {
        'sıfır': 0, 'bir': 1, 'iki': 2, 'üç': 3, 'dört': 4, 'beş': 5,
        'altı': 6, 'yedi': 7, 'sekiz': 8, 'dokuz': 9, 'on': 10,
        'yirmi': 20, 'otuz': 30, 'kırk': 40, 'elli': 50, 'altmış': 60,
        'yetmiş': 70, 'seksen': 80, 'doksan': 90, 'yüz': 100, 'bin': 1000,
        'milyon': 1000000, 'milyar': 1000000000
    };

    const ENGLISH_NUMS = {
        'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
        'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
        'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15,
        'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19,
        'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50, 'sixty': 60,
        'seventy': 70, 'eighty': 80, 'ninety': 90, 'hundred': 100, 'thousand': 1000,
        'million': 1000000, 'billion': 1000000000
    };

    function isEnglishRealEstateText(text) {
        if (window.ES_I18N && window.ES_I18N.isEn()) return true;
        return /\b(for\s+sale|for\s+rent|bedrooms?|bathrooms?|sqft|sq\.?\s*ft|zoning|freehold|acres?)\b/i.test(text || '');
    }

    function convertWrittenNumbers(text) {
        if (!text) return '';
        const useEnDict = isEnglishRealEstateText(text);
        const dict = useEnDict ? ENGLISH_NUMS : TURKISH_NUMS;
        const lines = text.split(/\r?\n/);
        return lines.map(line => {
            if (!line.trim()) return line;
            const words = line.split(/[^\S\r\n]+/);
            let result = [];
            let i = 0;

            while (i < words.length) {
                let cleanWord = words[i].toLowerCase().replace(/[^a-zçğıöşü]/g, '');
                if (dict[cleanWord] !== undefined) {
                    let currentVal = 0;
                    let totalVal = 0;
                    let isNumSeq = false;

                    while (i < words.length) {
                        let w = words[i].toLowerCase().replace(/[^a-zçğıöşü]/g, '');
                        let num = dict[w];
                        if (num === undefined) break;

                        isNumSeq = true;
                        if (num === 100) {
                            currentVal = currentVal === 0 ? 100 : currentVal * 100;
                        } else if (num === 1000) {
                            currentVal = currentVal === 0 ? 1000 : currentVal * 1000;
                            totalVal += currentVal;
                            currentVal = 0;
                        } else if (num === 1000000) {
                            currentVal = currentVal === 0 ? 1000000 : currentVal * 1000000;
                            totalVal += currentVal;
                            currentVal = 0;
                        } else if (num === 1000000000) {
                            currentVal = currentVal === 0 ? 1000000000 : currentVal * 1000000000;
                            totalVal += currentVal;
                            currentVal = 0;
                        } else {
                            currentVal += num;
                        }
                        i++;
                    }

                    if (isNumSeq) {
                        totalVal += currentVal;
                        result.push(totalVal.toString());
                        continue;
                    }
                }
                result.push(words[i]);
                i++;
            }
            return result.join(' ');
        }).join('\n');
    }

    function toTrLower(str) {
        if (!str) return '';
        return str.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
    }

    // 2. Satır Bazlı Tablo / Key-Value Ayrıştırıcı
    function extractKeyValueMap(rawText) {
        const map = {};
        const lines = rawText.split(/\r?\n/);

        lines.forEach(line => {
            let l = line.trim();
            if (!l) return;

            // "Anahtar : Değer" veya "Anahtar\tDeğer" formatı
            let splitIdx = l.indexOf(':');
            if (splitIdx === -1 && l.includes('\t')) {
                splitIdx = l.indexOf('\t');
            }

            if (splitIdx !== -1) {
                let key = toTrLower(l.substring(0, splitIdx).trim());
                let val = l.substring(splitIdx + 1).trim();
                if (key && val) {
                    map[key] = val;
                    // Emojileri ve özel işaretleri temizleyerek anahtar eşleme gücünü artır
                    let cleanKey = key.replace(/[^\p{L}\p{N}\s\/\(\)]/gu, '').trim();
                    if (cleanKey && cleanKey !== key) {
                        map[cleanKey] = val;
                    }
                    // Eğer satır "Ada: 120 | Parsel: 4" veya "Block: 12 | Parcel: 4" ise
                    if ((cleanKey === 'ada' || cleanKey === 'block') && /parsel|parcel|lot/i.test(val)) {
                        let mAda = val.match(/^(\d+)/);
                        let mParsel = val.match(/(?:parsel|parcel|lot)\s*[:=#]?\s*(\d+)/i);
                        if (mAda) map['ada'] = mAda[1];
                        if (mParsel) map['parsel'] = mParsel[1];
                    }
                }
            } else {
                // Sahibinden & Uluslararası MLS kopyalamalarında yan yana gelebilen etiketler
                const knownLabels = [
                    'ilan no', 'ilan tarihi', 'emlak tipi', 'm² fiyatı', 'm2 fiyatı', 'm² (brüt)', 'm² (net)', 'brüt m²', 'net m²', 'm²', 
                    'oda sayısı', 'bina yaşı', 'bulunduğu kat', 'kat sayısı', 'ısıtma',
                    'banyo sayısı', 'balkon', 'asansör', 'otopark', 'eşyalı', 'kullanım durumu',
                    'site içerisinde', 'site adı', 'aidat (tl)', 'aidat', 'depozito',
                    'krediye uygunluk', 'tapu durumu', 'kimden', 'takas', 'fiyat',
                    'ada no', 'parsel no', 'pafta no', 'kaks (emsal)', 'kaks', 'emsal', 
                    'gabari', 'imar durumu', 'imar', 'il / ilçe / mahalle', 'konum',
                    'property type', 'listing type', 'asking price', 'price', 'rent',
                    'square feet', 'sq ft', 'sqft', 'lot size', 'land area', 'gross area', 'net area', 'area',
                    'bedrooms', 'beds', 'bathrooms', 'baths', 'floor', 'stories', 'year built', 'building age',
                    'heating', 'parking', 'hoa', 'deposit', 'zoning', 'parcel id', 'parcel', 'apn', 'lot', 'block',
                    'title deed', 'tenure', 'location', 'address'
                ];
                knownLabels.sort((a, b) => b.length - a.length);

                let lLower = toTrLower(l);
                for (let lbl of knownLabels) {
                    if (lLower.startsWith(lbl)) {
                        let rest = l.substring(lbl.length).trim();
                        if (rest.startsWith(':')) rest = rest.substring(1).trim();
                        if (rest) {
                            map[lbl] = rest;
                            break;
                        }
                    }
                }
            }
        });

        return map;
    }

    // 3. Akıllı Fiyat Ayrıştırıcı (TR & Uluslararası $/€/£)
    function parsePrice(text, tableMap) {
        const isEn = isEnglishRealEstateText(text);
        let tablePrice = tableMap['fiyat'] || tableMap['fiyatı'] || tableMap['kira'] || tableMap['kira bedeli'] || tableMap['başlangıç fiyatı'] ||
                         tableMap['price'] || tableMap['asking price'] || tableMap['rent'];
        
        // m² / sq ft birim fiyatını ve aidat / HOA satırlarını temizle
        let cleanText = text.replace(/m[2²]\s*fiyat[ıi]?[^:\n\r]*[:=]?\s*[\d\.,]+\s*(?:tl|lira|₺)?(?:\/m[2²])?/gi, '')
                            .replace(/[\d\.,]+\s*(?:tl|lira|₺|usd|eur|gbp|\$|€|£)?\s*\/\s*(?:m[2²]|sq\.?\s*ft|sqft|acre)/gi, '')
                            .replace(/(?:\$|€|£)\s*[\d\.,]+\s*\/\s*(?:sq\.?\s*ft|sqft|m[2²]|acre)/gi, '')
                            .replace(/aidat\s*\(tl\)[^\n\r]*/gi, '')
                            .replace(/(?:aidat|hoa(?:\s*fee)?)\s*[:=][^\n\r]*/gi, '');

        let src = tablePrice || cleanText;

        // 0. Önekli Döviz Sembolleri: "$1,250,000", "€ 850,000", "£650,000", "$1.5M", "£850K", "USD 1,200,000"
        let mPrefixSym = src.match(/(?:\b(?:price|asking\s*price|rent)\s*[:=]?\s*)?(\$|€|£|\bUSD\b|\bEUR\b|\bGBP\b|\bAED\b)\s*(\d+(?:[\.,]\d+)?)\s*(million|billion|m|k)\b/i);
        if (mPrefixSym) {
            let sym = mPrefixSym[1].toUpperCase();
            let base = parseFloat(mPrefixSym[2].replace(',', '.'));
            let unit = mPrefixSym[3].toLowerCase();
            let mult = (unit === 'billion') ? 1000000000 : ((unit === 'million' || unit === 'm') ? 1000000 : 1000);
            let val = Math.round(base * mult);
            if (!isNaN(val) && val > 100) {
                if (sym === '$' || sym === 'USD') return '$' + val.toLocaleString('en-US');
                if (sym === '€' || sym === 'EUR') return '€' + val.toLocaleString('en-US');
                if (sym === '£' || sym === 'GBP') return '£' + val.toLocaleString('en-US');
                return val.toLocaleString('en-US') + ' ' + sym;
            }
        }

        let mPrefixExact = src.match(/(?:\b(?:price|asking\s*price|rent)\s*[:=]?\s*)?(\$|€|£|\bUSD\b|\bEUR\b|\bGBP\b|\bAED\b)\s*((?:\d{1,3}(?:[\.,]\d{3})+|\d{4,}))\b/i);
        if (mPrefixExact) {
            let sym = mPrefixExact[1].toUpperCase();
            let num = parseInt(mPrefixExact[2].replace(/[\.,]/g, ''), 10);
            if (!isNaN(num) && num > 100) {
                if (sym === '$' || sym === 'USD') return '$' + num.toLocaleString('en-US');
                if (sym === '€' || sym === 'EUR') return '€' + num.toLocaleString('en-US');
                if (sym === '£' || sym === 'GBP') return '£' + num.toLocaleString('en-US');
                return num.toLocaleString('en-US') + ' ' + sym;
            }
        }

        // 1. Açık ve Kesin Fiyatlar: "10.950.000 TL", "Price: 450,000", "850,000 EUR", "1,250,000 USD"
        let mExplicit = src.match(/(?:fiyat[ıi]?|bedel[i]?|kira(?:lık|sı|sı\s*bedeli)?|ücret[i]?|asking\s*price|price|rent)\s*[:=]?\s*((?:\d{1,3}(?:[\.\,]\d{3})+|\d{4,}))\s*(tl|lira|euro|eur|dolar|usd|gbp|aed|pounds?|€|\$|£|₺)?/i) ||
                        src.match(/((?:\d{1,3}(?:[\.\,]\d{3})+|\d{4,}))\s*(tl|lira|euro|eur|dolar|usd|gbp|aed|€|\$|£|₺)/i);
        if (mExplicit) {
            let cleanNumStr = mExplicit[1].replace(/[\.\,]/g, '');
            let num = parseInt(cleanNumStr, 10);
            if (!isNaN(num) && num > 100) {
                let rawCurr = mExplicit[2];
                if (isEn) {
                    if (!rawCurr || /^\$|usd|dolar$/i.test(rawCurr)) return '$' + num.toLocaleString('en-US');
                    if (/^€|eur|euro$/i.test(rawCurr)) return '€' + num.toLocaleString('en-US');
                    if (/^£|gbp|pound/i.test(rawCurr)) return '£' + num.toLocaleString('en-US');
                    if (/^tl|lira|₺$/i.test(rawCurr)) return num.toLocaleString('en-US') + ' TL';
                    return num.toLocaleString('en-US') + ' ' + rawCurr.toUpperCase();
                }
                let curr = 'TL';
                if (rawCurr) {
                    let c = rawCurr.toUpperCase();
                    if (c === 'LİRA' || c === '₺') curr = 'TL';
                    else if (c === '€' || c === 'EUR') curr = 'EURO';
                    else if (c === '$' || c === 'USD') curr = 'DOLAR';
                    else if (c === '£' || c === 'GBP') curr = 'GBP';
                    else curr = c;
                }
                return num.toLocaleString('tr-TR') + ' ' + curr;
            }
        }

        // 2. Yazılı Rakamlar: "8.5 Milyon", "750 Bin TL", "1.5 Million USD"
        let mMilyon = src.match(/(\d+(?:[\.\,]\d+)?)[^\S\r\n]*(buçuk|yarım)?[^\S\r\n]*\b(milyon|milyar|bin|million|billion|thousand)\b[^\S\r\n]*(?:tl|lira|euro|eur|dolar|usd|gbp|aed|dollars?|euros?|pounds?|€|\$|£|₺)?/i);
        if (mMilyon) {
            let baseNum = parseFloat(mMilyon[1].replace(',', '.'));
            if (mMilyon[2] && /buçuk|yarım/i.test(mMilyon[2])) baseNum += 0.5;
            let unit = mMilyon[3].toLowerCase();
            let multiplier = (unit === 'milyon' || unit === 'million') ? 1000000 : ((unit === 'milyar' || unit === 'billion') ? 1000000000 : 1000);
            let finalVal = Math.round(baseNum * multiplier);
            let rawCurr = (mMilyon[0].match(/(tl|lira|euro|eur|dolar|usd|gbp|aed|dollars?|euros?|pounds?|€|\$|£|₺)/i) || [])[1];
            if (isEn || /^(million|billion|thousand)$/i.test(unit)) {
                if (!rawCurr || /^\$|usd|dollar/i.test(rawCurr)) return '$' + finalVal.toLocaleString('en-US');
                if (/^€|eur|euro/i.test(rawCurr)) return '€' + finalVal.toLocaleString('en-US');
                if (/^£|gbp|pound/i.test(rawCurr)) return '£' + finalVal.toLocaleString('en-US');
                return finalVal.toLocaleString('en-US') + ' ' + rawCurr.toUpperCase();
            }
            let curr = 'TL';
            if (rawCurr) {
                let c = rawCurr.toUpperCase();
                if (c === 'LİRA' || c === '₺') curr = 'TL';
                else if (c === '€') curr = 'EURO';
                else if (c === '$') curr = 'DOLAR';
                else curr = c;
            }
            return finalVal.toLocaleString('tr-TR') + ' ' + curr;
        }

        return '';
    }

    // 4. Emlak Tipi & Kategori Tespiti (Weighted Context Scoring & Özne Analizi - TR & EN)
    function detectPropertyType(text, tableMap) {
        const rawLower = toTrLower(text);
        const emlakTipi = toTrLower(tableMap['emlak tipi'] || tableMap['property type'] || tableMap['listing type'] || '');
        const isKiralik = /kiralık|kira\b|kiralama|aylık kira|\bfor\s+rent\b|\bto\s+let\b|\bfor\s+lease\b|\bper\s+month\b|\/mo\b/i.test(emlakTipi + ' ' + rawLower);

        // 1. Eğer tabloda açıkça "Emlak Tipi / Property Type" belirtilmişse doğrudan oraya bak
        if (emlakTipi) {
            if (/tarla|farmland|agricultural|ranch|farm\b/i.test(emlakTipi)) return 'satilik_tarla';
            if (/bağ|bahçe|orchard|vineyard|grove/i.test(emlakTipi)) return 'satilik_bag_bahce';
            if (/sanayi arsası|industrial\s+(?:land|lot|plot)/i.test(emlakTipi)) return 'satilik_sanayi_arsasi';
            if (/ticari arsa|commercial\s+(?:land|lot|plot)/i.test(emlakTipi)) return 'satilik_ticari_arsa';
            if (/arsa|\bland\b|\blot\b|\bplot\b|\bparcel\b/i.test(emlakTipi)) return 'satilik_arsa';
            if (/villa|mansion|estate/i.test(emlakTipi)) return isKiralik ? 'kiralik_villa' : 'satilik_villa';
            if (/bungalov|bungalow|cabin|chalet|a-frame|tiny\s*house/i.test(emlakTipi)) return 'satilik_bungalov';
            if (/rezidans|residence|penthouse|high-rise/i.test(emlakTipi)) return 'satilik_residence';
            if (/müstakil|detached|single[\s\-]family|townhouse/i.test(emlakTipi)) return 'satilik_mustakil_ev';
            if (/köy evi|cottage|country\s+house|farmhouse/i.test(emlakTipi)) return 'satilik_koy_evi';
            if (/yazlık|vacation\s+home|beach\s+house|holiday\s+home/i.test(emlakTipi)) return 'satilik_yazlik';
            if (/dükkan|mağaza|retail|shop|storefront/i.test(emlakTipi)) return isKiralik ? 'kiralik_dukkan' : 'satilik_dukkan';
            if (/ofis|büro|office|workspace/i.test(emlakTipi)) return isKiralik ? 'kiralik_ofis' : 'satilik_ofis';
            if (/daire|apartment|condo|flat|studio/i.test(emlakTipi)) return isKiralik ? 'kiralik_daire' : 'satilik_daire';
        }

        // 2. Metin İçinde "Uygunluk / Öneri / Potansiyel" İfadelerini Ayıkla
        let sanitizedText = rawLower
            .replace(/(?:bungalov|tiny\s*house|hobi\s*bahçesi|villa|prefabrik|otel|turizm|tesis)\s*(?:ve\s*[^\n\r,\.]+)?\s*(?:yapımına|için|olarak)?\s*(?:uygundur|müsaittir|yapılabilir|elverişlidir|düşünülebilir|konseptli|uygun)/gi, ' [POTANSIYEL_KULLANIM] ')
            .replace(/(?:ideal|suitable|ready|zoned)\s+for\s+(?:a\s+)?(?:villa|bungalow|cabin|tiny\s*house|hotel|development)/gi, ' [POTANSIYEL_KULLANIM] ');

        const scores = {
            tarla: 0,
            arsa: 0,
            ticari_arsa: 0,
            sanayi_arsasi: 0,
            bag_bahce: 0,
            daire: 0,
            villa: 0,
            bungalov: 0,
            mustakil: 0,
            koy_evi: 0,
            residence: 0,
            yazlik: 0,
            dukkan: 0,
            ofis: 0,
            proje: 0
        };

        // A. Özne ve Başlık Kelimeleri (Metnin ilk 150 karakteri veya ilk cümlesi)
        const firstPart = sanitizedText.substring(0, 150);
        if (/tarlamız|satılık tarla|tarladır|tarlanın|\bfarmland\b|\bagricultural\s+land\b|\branch\s+for\s+sale/i.test(firstPart)) scores.tarla += 40;
        if (/arsamız|satılık arsa|arsadır|arsanın|\bland\s+for\s+sale\b|\bvacant\s+(?:land|lot)\b|\bbuilding\s+(?:plot|lot)\b|\bdevelopment\s+parcel\b/i.test(firstPart)) scores.arsa += 40;
        if (/dairemiz|satılık daire|kiralık daire|dairedir|\b(?:apartment|condo|flat)\s+for\s+(?:sale|rent)\b/i.test(firstPart)) scores.daire += 40;
        if (/villamız|satılık villa|kiralık villa|villadır|\b(?:villa|mansion|estate)\s+for\s+(?:sale|rent)\b/i.test(firstPart)) scores.villa += 40;
        if (/dükkanımız|satılık dükkan|kiralık dükkan|mağazamız|\b(?:retail|storefront|shop)\s+for\s+(?:sale|rent|lease)\b/i.test(firstPart)) scores.dukkan += 40;
        if (/ofisimiz|satılık ofis|kiralık ofis|büromuz|\boffice\s+(?:space\s+)?for\s+(?:sale|rent|lease)\b/i.test(firstPart)) scores.ofis += 40;
        if (/bungalovumuz|satılık bungalov|bungalov ev|\b(?:bungalow|a-frame|cabin)\s+for\s+sale\b/i.test(firstPart)) scores.bungalov += 40;
        if (/müstakil evimiz|satılık müstakil|\b(?:single[\s\-]family|detached\s+home|townhouse)\b/i.test(firstPart)) scores.mustakil += 40;
        if (/köy evimiz|satılık köy evi|\b(?:farmhouse|country\s+cottage)\b/i.test(firstPart)) scores.koy_evi += 40;
        if (/yazlığımız|satılık yazlık|\b(?:beach\s+house|vacation\s+home)\b/i.test(firstPart)) scores.yazlik += 40;
        if (/rezidansımız|satılık rezidans|\b(?:penthouse|luxury\s+residence)\b/i.test(firstPart)) scores.residence += 40;

        // B. Metin Geneli İpuçları
        if (/\btarla\b|tarlanın|tarlaya|tarlamız|\bfarmland\b|\bagricultural\b|\bacreage\b/i.test(sanitizedText)) scores.tarla += 20;
        if (/ekili|dikili|sulu tarla|kuru tarla|tarımsal|köy yolu|kadastro yolu|irrigated|pasture/i.test(sanitizedText)) scores.tarla += 15;
        if (/cevizlik|fındıklık|fındık bahçesi|zeytinlik|orchard|vineyard|olive\s+grove/i.test(sanitizedText)) scores.bag_bahce += 25;

        if (/\barsa\b|arsanın|arsaya|arsamız|\bvacant\s+lot\b|\bbuilding\s+plot\b|\bland\s+parcel\b/i.test(sanitizedText)) scores.arsa += 20;
        if (/imar|imarlı|kaks|emsal|gabari|taks|parselasyon|ifraz|\bzoning\b|\bzoned\b|\bparcel\s*#/i.test(sanitizedText)) scores.arsa += 20;
        if (/ticari imar|ticari arsa|commercial\s+zoned|commercial\s+lot/i.test(sanitizedText)) scores.ticari_arsa += 35;
        if (/sanayi imar|sanayi arsası|fabrika alanı|osb|industrial\s+zoned|industrial\s+lot/i.test(sanitizedText)) scores.sanayi_arsasi += 30;

        if (/ada\s*[:=]?\s*\d+[\s,\/]+parsel\s*[:=]?\s*\d+|\d+\s*ada\s*\d+\s*parsel|block\s*[:=#]?\s*\d+[\s,\/]+(?:parcel|lot)\s*[:=#]?\s*\d+/i.test(sanitizedText)) {
            if (!/katta|bina yaşı|kat sayısı|oda sayısı|3\+1|2\+1|1\+1|bedrooms?|\bbeds?\b/i.test(sanitizedText)) {
                scores.tarla += 15;
                scores.arsa += 15;
            }
        }

        if (/\bdaire\b|dairemiz|apartman|\bapartment\b|\bcondo\b|\bcondominium\b|\bflat\b/i.test(sanitizedText)) scores.daire += 20;
        if (/\d\s*[\+]\s*\d|\b\d+\s*(?:bedrooms?|beds?|br)\b/i.test(sanitizedText)) scores.daire += 20;
        if (/bulunduğu kat|ara kat|yüksek giriş|çatı dubleks|bahçe kat|\bfloor\b|\bduplex\b/i.test(sanitizedText)) scores.daire += 15;
        if (/kombi|doğalgaz|yerden ısıtma|aidat|bina yaşı|asansör|\bhoa\b|\belevator\b|\bhvac\b/i.test(sanitizedText)) scores.daire += 10;

        if (/\bvilla\b|villamız|müstakil villa|\bmansion\b|\bgated\s+estate\b/i.test(sanitizedText)) scores.villa += 25;
        if (/özel havuz|sonsuzluk havuzu|müştemilat|özel bahçeli villa|tripleks|infinity\s+pool|private\s+pool/i.test(sanitizedText)) scores.villa += 20;
        if (/\bsingle[\s\-]family\b|\bdetached\s+house\b|\btownhouse\b/i.test(sanitizedText)) scores.mustakil += 25;
        if (/\bpenthouse\b/i.test(sanitizedText)) scores.residence += 30;

        if (/\bbungalov\b|ahşap ev|kütük ev|dağ evi|\bbungalow\b|\blog\s+cabin\b|\ba-frame\b/i.test(sanitizedText)) scores.bungalov += 25;
        if (/\bdükkan\b|mağaza|işyeri|tabela değeri|vitrin cephe|\bretail\b|\bstorefront\b|\bcommercial\s+unit\b/i.test(sanitizedText)) scores.dukkan += 30;
        if (/\bofis\b|büro|plaza ofis|plaza katı|\boffice\s+suite\b|\bcorporate\s+office\b/i.test(sanitizedText)) scores.ofis += 30;
        if (/lansman|teslim tarihi|projemiz|taksitli|peşinatla|\boff-plan\b|\bpre-construction\b/i.test(sanitizedText)) scores.proje += 25;

        let bestKey = 'daire';
        let maxScore = -1;
        for (let k in scores) {
            if (scores[k] > maxScore) {
                maxScore = scores[k];
                bestKey = k;
            }
        }

        switch(bestKey) {
            case 'tarla': return 'satilik_tarla';
            case 'bag_bahce': return 'satilik_bag_bahce';
            case 'sanayi_arsasi': return 'satilik_sanayi_arsasi';
            case 'ticari_arsa': return 'satilik_ticari_arsa';
            case 'arsa': return 'satilik_arsa';
            case 'villa': return isKiralik ? 'kiralik_villa' : 'satilik_villa';
            case 'bungalov': return 'satilik_bungalov';
            case 'mustakil': return 'satilik_mustakil_ev';
            case 'koy_evi': return 'satilik_koy_evi';
            case 'residence': return 'satilik_residence';
            case 'yazlik': return 'satilik_yazlik';
            case 'dukkan': return isKiralik ? 'kiralik_dukkan' : 'satilik_dukkan';
            case 'ofis': return isKiralik ? 'kiralik_ofis' : 'satilik_ofis';
            case 'proje': return 'satilik_konut_projesi';
            default: return isKiralik ? 'kiralik_daire' : 'satilik_daire';
        }
    }

    // 5. Oda Sayısı Ayrıştırıcı (TR & EN)
    function parseRooms(text, tableMap) {
        const isEn = isEnglishRealEstateText(text);
        let tVal = tableMap['oda sayısı'] || tableMap['oda'] || tableMap['oda + salon sayısı'] ||
                   tableMap['bedrooms'] || tableMap['beds'] || tableMap['rooms'];
        if (tVal) {
            let m = tVal.match(/\b(\d{1,2})\s*[\+\,]\s*(\d)\b/);
            if (m) return `${m[1]}+${m[2]}`;
            let mEn = tVal.match(/\b(\d{1,2})\b/);
            if (mEn && (isEn || tableMap['bedrooms'] || tableMap['beds'])) return `${mEn[1]} Bed`;
            if (/stüdyo|studio|1\+0/i.test(tVal)) return isEn ? 'Studio' : '1+0';
            return tVal.trim();
        }

        // Serbest metinde '+' biçimi (3+1) veya İngilizce "4 Bedrooms / 3 Bed / 3 BR"
        let mText = text.match(/\b(\d{1,2})\s*\+\s*(\d)\b/);
        if (mText) return `${mText[1]}+${mText[2]}`;
        let mBed = text.match(/\b(\d{1,2})\s*[-]?\s*(?:bedrooms?|beds?|br|bd)\b/i);
        if (mBed) return `${mBed[1]} Bed`;
        if (/stüdyo|\bstudio\b|1\+0/i.test(text)) return isEn ? 'Studio' : '1+0';
        return '';
    }

    // 6. Alan (m² / sq ft / Acres Brüt, Net, Arsa) Ayrıştırıcı
    function parseSizes(text, tableMap) {
        const isEn = isEnglishRealEstateText(text);
        let brut = tableMap['m² (brüt)'] || tableMap['brüt m²'] || tableMap['brüt alan'] || tableMap['m²'] ||
                   tableMap['sqft'] || tableMap['sq ft'] || tableMap['square feet'] || tableMap['gross area'] || tableMap['area'];
        let net = tableMap['m² (net)'] || tableMap['net m²'] || tableMap['net alan'] || tableMap['net area'];
        let arsa = tableMap['arsa alanı'] || tableMap['arsa m²'] || tableMap['toplam alan'] || tableMap['alan'] || tableMap['yüzölçümü'] || tableMap['yuzolcumu'] || tableMap['tapu alanı'] ||
                   tableMap['lot size'] || tableMap['land area'];

        const formatAreaUnit = (rawVal, defaultUnit) => {
            if (!rawVal) return '';
            let m = rawVal.match(/(\d[\d\.\,]*)\s*(sq\.?\s*ft|sqft|square\s*feet|acres?|hectares?|ha\b|sqm|sq\s*m|m2|m²|dönüm)?/i);
            if (!m) return '';
            let u = (m[2] || '').toLowerCase();
            if (/sq\.?\s*ft|sqft|square\s*feet/.test(u) || (!u && (tableMap['sqft'] || tableMap['sq ft'] || tableMap['square feet']))) {
                return m[1] + ' sq ft';
            }
            if (/acre/.test(u)) return m[1] + ' Acres';
            if (/hectare|^ha$/.test(u)) return m[1] + ' ha';
            if (/dönüm/.test(u)) return m[1].replace(',', '.') + ' Dönüm';
            return (isEn ? m[1] : m[1].replace(',', '.')) + ' ' + (defaultUnit || 'm²');
        };

        let brutVal = formatAreaUnit(brut, 'm²');
        let netVal = formatAreaUnit(net, 'm²');
        let arsaVal = formatAreaUnit(arsa, 'm²');

        if (!brutVal) {
            let mSqft = text.match(/(\d[\d\.\,]*)\s*(?:sq\.?\s*ft\.?|sqft|square\s*feet)\b/i);
            if (mSqft) brutVal = mSqft[1] + ' sq ft';
        }
        if (!arsaVal) {
            let mAcres = text.match(/(\d[\d\.\,]*)\s*(?:acres?)\b/i);
            if (mAcres) arsaVal = mAcres[1] + ' Acres';
        }
        if (!brutVal) {
            let mBrut = text.match(/(\d[\d\.\,]*)\s*(?:m2|m²|sqm)?\s*(?:brüt|gross)/i) || text.match(/(?:brüt|gross)\s*[:=]?\s*(\d[\d\.\,]*)\s*(?:m2|m²|sqm)?/i);
            if (mBrut) brutVal = (isEn ? mBrut[1] : mBrut[1].replace(',', '.')) + ' m²';
        }
        if (!netVal) {
            let mNet = text.match(/(\d[\d\.\,]*)\s*(?:m2|m²|sqm)?\s*(?:net)/i) || text.match(/(?:net)\s*[:=]?\s*(\d[\d\.\,]*)\s*(?:m2|m²|sqm)?/i);
            if (mNet) netVal = (isEn ? mNet[1] : mNet[1].replace(',', '.')) + ' m²';
        }
        if (!brutVal && !netVal && !arsaVal) {
            let mGeneric = text.match(/(?:toplam\s*alan|yüzölçümü|arsa\s*alanı|alan|total\s*area|lot\s*size)\s*[:=]?\s*(\d[\d\.\,]*)\s*(?:m2|m²|sqm|sq\s*m)?/i) ||
                           text.match(/(\d[\d\.\,]*)\s*(?:m2|m²|sqm|sq\s*m|metrekare|metre\s*kare|dönüm)/i);
            if (mGeneric) {
                let unit = /dönüm/i.test(mGeneric[0]) ? 'Dönüm' : 'm²';
                brutVal = (isEn ? mGeneric[1] : mGeneric[1].replace(',', '.')) + ' ' + unit;
            }
        }

        return { brut: brutVal, net: netVal, arsa: arsaVal };
    }

    // 7. Bulunduğu Kat Ayrıştırıcı (TR & EN)
    function parseFloor(text, tableMap) {
        const isEn = isEnglishRealEstateText(text);
        let tVal = tableMap['bulunduğu kat'] || tableMap['kat'] || tableMap['katı'] || tableMap['floor'] || tableMap['level'];
        if (tVal) {
            let clean = tVal.trim();
            if (/penthouse/i.test(clean)) return 'Penthouse';
            if (/ground\s*floor/i.test(clean)) return isEn ? 'Ground Floor' : 'Zemin Kat';
            if (/top\s*floor/i.test(clean)) return isEn ? 'Top Floor' : 'En Üst Kat';
            if (/basement/i.test(clean)) return isEn ? 'Basement' : 'Bodrum Kat';
            if (/bahçe dubleks/i.test(clean)) return 'Bahçe Dubleksi';
            if (/çatı dubleks/i.test(clean)) return 'Çatı Dubleksi';
            if (/ters dubleks/i.test(clean)) return 'Ters Dubleks';
            if (/dubleks|duplex/i.test(clean)) return isEn ? 'Duplex' : 'Dubleks';
            if (/bahçe kat/i.test(clean)) return 'Bahçe Katı';
            if (/yüksek giriş/i.test(clean)) return 'Yüksek Giriş';
            if (/giriş kat/i.test(clean)) return 'Giriş Katı';
            if (/zemin kat|zemin/i.test(clean)) return 'Zemin Kat';
            if (/ara kat/i.test(clean)) return 'Ara Kat';
            if (/en üst kat|son kat/i.test(clean)) return 'En Üst Kat';
            if (/müstakil/i.test(clean)) return 'Müstakil';
            if (/kot\s*1/i.test(clean)) return 'Kot 1';
            if (/kot\s*2/i.test(clean)) return 'Kot 2';
            if (/bodrum/i.test(clean)) return 'Bodrum Kat';
            let m = clean.match(/(\d+)/);
            if (m) return isEn ? `Floor ${m[1]}` : `${m[1]}. Kat`;
            return clean;
        }

        let mEnNamed = text.match(/\b(penthouse|ground\s*floor|top\s*floor|garden\s*level|lower\s*level)\b/i);
        if (mEnNamed) {
            return mEnNamed[1].replace(/\b\w/g, c => c.toUpperCase());
        }
        let mEnFloor = text.match(/\b(\d+)(?:st|nd|rd|th)?\s+floor\b/i) || text.match(/\bfloor\s+(\d+)\b/i);
        if (mEnFloor) return `Floor ${mEnFloor[1]}`;

        let mNamed = text.match(/(bahçe dubleksi|çatı dubleksi|ters dubleks|dubleks|bahçe katı|yüksek giriş|giriş katı|zemin kat|ara kat|en üst kat|kot 1|kot 2|bodrum kat)/i);
        if (mNamed) {
            let f = mNamed[1];
            return f.charAt(0).toUpperCase() + f.slice(1).toLowerCase();
        }

        let mNum = text.match(/(\d+)\.?\s*kat/i);
        if (mNum) return `${mNum[1]}. Kat`;

        return '';
    }

    // 8. Bina Yaşı Ayrıştırıcı (TR & EN)
    function parseBuildingAge(text, tableMap) {
        const isEn = isEnglishRealEstateText(text);
        let tVal = tableMap['bina yaşı'] || tableMap['yaş'] || tableMap['yapım yılı'] || tableMap['year built'] || tableMap['building age'];
        if (tVal) {
            let clean = tVal.trim();
            if (/0\s*\(yeni\)|sıfır|brand\s*new|new\s*build|^0$/i.test(clean)) return isEn ? 'Brand New' : 'Sıfır';
            return clean;
        }

        if (/\b(brand[\s\-]new|new\s+construction|newly\s+built)\b/i.test(text)) return isEn ? 'Brand New' : 'Sıfır';
        let mBuilt = text.match(/\b(?:built\s+in|year\s+built)\s*[:=]?\s*(19\d{2}|20\d{2})\b/i);
        if (mBuilt) return `Built ${mBuilt[1]}`;

        let mRange = text.match(/(\d+[\s\-]+(?:veya|\-|ila)?\s*\d+\s*(?:arası|yaş)?)/i);
        if (mRange && /yaş|bina/i.test(text)) return mRange[1].trim();

        let mSifir = text.match(/(sıfır bina|sıfır daire|sıfır yapı|yeni bina|0 yaşında)/i);
        if (mSifir) return 'Sıfır';

        let mAge = text.match(/(?:yaş|yaşı)\s*[:=]?\s*(\d+)/i) || text.match(/(\d+)\s*(?:yıllık|yaşında)/i);
        if (mAge) {
            return mAge[1] === '0' ? 'Sıfır' : `${mAge[1]} Yaşında`;
        }

        return '';
    }

    // 9. Isıtma Tipi Ayrıştırıcı (TR & EN)
    function parseHeating(text, tableMap) {
        const isEn = isEnglishRealEstateText(text);
        let tVal = tableMap['ısıtma'] || tableMap['ısıtma tipi'] || tableMap['heating'];
        if (tVal) return tVal.trim();

        if (/underfloor\s+heating|radiant\s+floor/i.test(text)) return isEn ? 'Underfloor Heating' : 'Yerden Isıtma';
        if (/central\s+(?:air|heating|hvac)|\bhvac\b/i.test(text)) return isEn ? 'Central HVAC' : 'Merkezi Isıtma';
        if (/heat\s+pump/i.test(text)) return isEn ? 'Heat Pump' : 'Isı Pompası';
        if (/yerden ısıtma/i.test(text)) return 'Yerden Isıtma';
        if (/doğalgaz|kombi/i.test(text)) return 'Doğalgaz (Kombi)';
        if (/merkezi\s*\(pay\s*ölçer\)/i.test(text)) return 'Merkezi (Pay Ölçer)';
        if (/merkezi/i.test(text)) return 'Merkezi Isıtma';
        if (/ısı pompası/i.test(text)) return 'Isı Pompası';
        if (/kat kaloriferi/i.test(text)) return 'Kat Kaloriferi';
        if (/klima/i.test(text)) return 'Klima';
        if (/şömine|\bfireplace\b/i.test(text)) return isEn ? 'Fireplace' : 'Şömine';
        if (/soba/i.test(text)) return 'Sobalı';

        return '';
    }

    // 10. Banyo Sayısı Ayrıştırıcı (TR & EN)
    function parseBathrooms(text, tableMap) {
        const isEn = isEnglishRealEstateText(text);
        let tVal = tableMap['banyo sayısı'] || tableMap['banyo'] || tableMap['bathrooms'] || tableMap['baths'];
        if (tVal) {
            let m = tVal.match(/(\d+(?:\.\d+)?)/);
            if (m) return m[1];
            return tVal.trim();
        }

        let mEnBath = text.match(/\b(\d+(?:\.5)?)\s*[-]?\s*(?:bathrooms?|baths?|ba)\b/i);
        if (mEnBath) return mEnBath[1];
        let mText = text.match(/(\d+)\s*(?:adet\s*)?banyo/i);
        if (mText) return mText[1];
        if (/ebeveyn banyo|en[\s\-]suite/i.test(text)) return isEn ? 'En-Suite' : 'Ebeveyn Banyolu';
        if (/çift banyo/i.test(text)) return '2';
        return '';
    }

    // 11. Aidat / HOA ve Depozito
    function parseAidatDepozito(text, tableMap) {
        let aidat = tableMap['aidat (tl)'] || tableMap['aidat'] || tableMap['hoa'];
        let depozito = tableMap['depozito'] || tableMap['deposit'];

        let aidatVal = '', depozitoVal = '';
        if (aidat) {
            if (/\$|€|£/.test(aidat)) {
                aidatVal = aidat.trim();
            } else {
                let m = aidat.match(/(\d[\d\.\,]*)/);
                if (m) aidatVal = m[1].replace(/[\.\,]/g, '') + ' TL';
            }
        }
        if (depozito) {
            depozitoVal = depozito.trim();
        }

        if (!aidatVal) {
            let mHoa = text.match(/\bhoa(?:\s*fee)?\s*[:=]?\s*(\$\s*\d[\d\.\,]*)/i);
            if (mHoa) aidatVal = mHoa[1].replace(/\s+/g, '');
            let mAidat = text.match(/aidat\s*[:=]?\s*(\d[\d\.\,]*)\s*(?:tl)?/i);
            if (!aidatVal && mAidat) aidatVal = mAidat[1].replace(/[\.\,]/g, '') + ' TL';
        }
        if (!depozitoVal) {
            let mDep = text.match(/(?:depozito|deposit)\s*[:=]?\s*([^\n\r,\.]+)/i);
            if (mDep) depozitoVal = mDep[1].trim();
        }

        return { aidat: aidatVal, depozito: depozitoVal };
    }

    // 12. Arsa / İmar Detayları (Ada/Block, Parsel/Parcel/Lot, İmar/Zoning, Kaks/FAR, Gabari, Tapu/Tenure)
    function parseLandDetails(text, tableMap) {
        const isEn = isEnglishRealEstateText(text);
        let ada = tableMap['ada no'] || tableMap['ada'] || tableMap['block'];
        let parsel = tableMap['parsel no'] || tableMap['parsel'] || tableMap['parcel id'] || tableMap['parcel'] || tableMap['apn'] || tableMap['lot'];
        let imar = tableMap['imar durumu'] || tableMap['imar'] || tableMap['nitelik'] || tableMap['zoning'];
        let kaks = tableMap['kaks (emsal)'] || tableMap['kaks'] || tableMap['emsal'];
        let gabari = tableMap['gabari'];
        let tapu = tableMap['tapu durumu'] || tableMap['tapu'] || tableMap['title deed'] || tableMap['tenure'];

        let adaVal = '', parselVal = '', imarVal = '', kaksVal = '', gabariVal = '', tapuVal = '';

        if (ada) { let m = ada.match(/([A-Za-z0-9\-]+)/); if (m) adaVal = m[1]; }
        if (parsel) { let m = parsel.match(/([A-Za-z0-9\-]+)/); if (m) parselVal = m[1]; }
        if (imar) {
            let imarClean = imar.trim();
            if (!isEn) {
                if (/villa/i.test(imarClean) && !/imar/i.test(imarClean)) {
                    imarClean = 'Villa İmarlı';
                } else if (/konut/i.test(imarClean) && !/imar/i.test(imarClean)) {
                    imarClean = 'Konut İmarlı';
                } else if (/ticari/i.test(imarClean) && !/imar/i.test(imarClean)) {
                    imarClean = 'Ticari İmarlı';
                } else if (/sanayi/i.test(imarClean) && !/imar/i.test(imarClean)) {
                    imarClean = 'Sanayi İmarlı';
                }
            }
            imarVal = imarClean;
        }
        if (kaks) { let m = kaks.match(/(\d+(?:[\.\,]\d+)?)/); if (m) kaksVal = m[1].replace(',', '.'); }
        if (gabari) { let m = gabari.match(/(\d+(?:[\.\,]\d+)?)/); if (m) gabariVal = m[1].replace(',', '.'); }
        if (tapu) tapuVal = tapu.trim();

        if (!adaVal || !parselVal) {
            let mAdaParsel = text.match(/(?:ada|block)\s*[:=#]?\s*(\d+)[\s,\/|]+(?:parsel|parcel|lot)\s*[:=#]?\s*(\d+)/i) || 
                             text.match(/(\d+)\s*ada\s*(\d+)\s*parsel/i) ||
                             text.match(/(\d+)\s*\/\s*(\d+)\s*ada\s*parsel/i);
            if (mAdaParsel) {
                if (!adaVal) adaVal = mAdaParsel[1];
                if (!parselVal) parselVal = mAdaParsel[2];
            }
        }
        if (!adaVal) {
            let mAda = text.match(/\b(?:ada|block)\s*[:=#]?\s*(\d+)\b/i);
            if (mAda) adaVal = mAda[1];
        }
        if (!parselVal) {
            let mParsel = text.match(/\b(?:parsel|parcel|lot)\s*(?:no|id|#)?\s*[:=#]?\s*([A-Za-z0-9\-]+)\b/i);
            if (mParsel && /\d/.test(mParsel[1])) parselVal = mParsel[1];
        }

        if (!imarVal) {
            let mEnZoning = text.match(/\bzoning\s*[:=]\s*([^\n\r,;]+)/i) ||
                            text.match(/\b(residential|commercial|industrial|mixed[\s\-]use|agricultural)\s+zon(?:ed|ing)\b/i);
            if (mEnZoning) {
                imarVal = mEnZoning[1].trim().replace(/\b\w/g, c => c.toUpperCase()) + (/zoned|zoning/i.test(mEnZoning[0]) && !/zoned|zoning/i.test(mEnZoning[1]) ? ' Zoned' : '');
            } else {
                let mImar = text.match(/(konut|ticari|sanayi|turizm|tarım|bağ|bahçe|villa)\s*imar(?:lı)?/i);
                if (mImar) {
                    let s = mImar[1];
                    imarVal = s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() + ' İmarlı';
                } else if (/zeytinlik/i.test(text)) {
                    imarVal = 'Zeytinlik';
                } else if (/bağ|bahçe/i.test(text)) {
                    imarVal = 'Bağ / Bahçe';
                } else if (/tarla/i.test(text)) {
                    imarVal = 'Müstakil Tarla';
                } else if (/imarsız|hisseli/i.test(text)) {
                    imarVal = 'İmarsız Tarla';
                }
            }
        }

        if (!tapuVal) {
            if (/\bfreehold\b/i.test(text)) tapuVal = 'Freehold';
            else if (/\bfee\s+simple\b/i.test(text)) tapuVal = 'Fee Simple';
            else if (/\bclear\s+title\b/i.test(text)) tapuVal = 'Clear Title';
            else if (/\bleasehold\b/i.test(text)) tapuVal = 'Leasehold';
            else if (/müstakil\s*(?:parsel|tapu)/i.test(text)) tapuVal = 'Müstakil Parsel';
            else if (/hisseli/i.test(text)) tapuVal = 'Hisseli Tapu';
            else if (/kat\s*mülkiyet/i.test(text)) tapuVal = 'Kat Mülkiyetli';
            else if (/kat\s*irtifak/i.test(text)) tapuVal = 'Kat İrtifaklı';
            else if (/tahsis/i.test(text)) tapuVal = 'Tahsisli Tapu';
        }

        if (!kaksVal) {
            let mKaks = text.match(/(?:emsal|kaks|\bfar\b)\s*[:=]?\s*(\d+(?:[\.\,]\d+)?)/i);
            if (mKaks) kaksVal = mKaks[1].replace(',', '.');
        }

        if (!gabariVal) {
            let mGab = text.match(/gabari\s*[:=]?\s*(\d+(?:[\.\,]\d+)?)/i);
            if (mGab) gabariVal = mGab[1].replace(',', '.');
        }

        return { ada: adaVal, parsel: parselVal, imar: imarVal, kaks: kaksVal, gabari: gabariVal, tapu: tapuVal };
    }

    const TURKISH_CITIES = [
        'Adana','Adıyaman','Afyonkarahisar','Ağrı','Aksaray','Amasya','Ankara','Antalya','Ardahan','Artvin','Aydın','Balıkesir','Bartın','Batman','Bayburt','Bilecik','Bingöl','Bitlis','Bolu','Burdur','Bursa','Çanakkale','Çankırı','Çorum','Denizli','Diyarbakır','Düzce','Edirne','Elazığ','Erzincan','Erzurum','Eskişehir','Gaziantep','Giresun','Gümüşhane','Hakkari','Hatay','Iğdır','Isparta','İstanbul','İzmir','Kahramanmaraş','Karabük','Karaman','Kars','Kastamonu','Kayseri','Kilis','Kırıkkale','Kırklareli','Kırşehir','Kocaeli','Konya','Kütahya','Malatya','Manisa','Mardin','Mersin','Muğla','Muş','Nevşehir','Niğde','Ordu','Osmaniye','Rize','Sakarya','Samsun','Şanlıurfa','Siirt','Sinop','Sivas','Şırnak','Tekirdağ','Tokat','Trabzon','Tunceli','Uşak','Van','Yalova','Yozgat','Zonguldak'
    ];

    // 13. Konum Ayrıştırıcı (İl / İlçe / Mahalle / Köy & Uluslararası Şehir/Adres)
    function parseLocation(text, tableMap) {
        let tLoc = tableMap['il / ilçe / mahalle'] || tableMap['konum'] || tableMap['adres'] || tableMap['lokasyon'] || tableMap['mevkii'] ||
                   tableMap['location'] || tableMap['address'];
        if (tLoc) {
            let cleanLoc = tLoc.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[\[\]]/g, '').trim();
            cleanLoc = cleanLoc.replace(/^[^\p{L}\p{N}]+/gu, '').replace(/^(?:konum|adres|lokasyon|mevkii|location|address)\s*[:=]?\s*/i, '').trim();
            return cleanLoc.split('\n')[0].trim().replace(/\bMh\.?$/i, 'Mah.').replace(/\bMahallesi$/i, 'Mah.');
        }

        // Yeni Eklenti: "İl Sakarya", "İlçe Adapazarı" gibi alt alta yazılan formatları yakala
        let ilMatch = text.match(/^[\s\*]*(?:il|şehir)\s*[:\-]?\s*([a-zA-ZçğıöşüÇĞİÖŞÜ]+)/im);
        let ilceMatch = text.match(/^[\s\*]*ilçe\s*[:\-]?\s*([a-zA-ZçğıöşüÇĞİÖŞÜ]+(?:\s+[a-zA-ZçğıöşüÇĞİÖŞÜ]+)?)/im);
        let mahMatch = text.match(/^[\s\*]*(?:mahalle(?:\/köy)?|köy)\s*[:\-]?\s*([a-zA-ZçğıöşüÇĞİÖŞÜ]+(?:\s+[a-zA-ZçğıöşüÇĞİÖŞÜ]+)?)/im);

        if (ilMatch || ilceMatch) {
            let locParts = [];
            if (ilceMatch && ilceMatch[1]) locParts.push(ilceMatch[1].trim());
            if (ilMatch && ilMatch[1]) locParts.push(ilMatch[1].trim());
            if (mahMatch && mahMatch[1]) locParts.unshift(mahMatch[1].trim() + ' Mah.');
            if (locParts.length > 0) return locParts.join(' / ');
        }

        let cleanText = text
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            .replace(/kredi\s*teklifleri/gi, '')
            .replace(/taksitli\s*ödeme/gi, '')
            .replace(/ilan\s*detaylar[ıi]/gi, '');

        // 1. Satır bazlı slash tespiti (Örn: "Antalya / Manavgat / Evrenseki Mh.")
        const lines = cleanText.split(/\r?\n/);
        for (let line of lines) {
            let l = line.trim().replace(/^[^\p{L}\p{N}]+/gu, '').replace(/^(?:konum|adres|lokasyon|mevkii)\s*[:=]?\s*/i, '').trim();
            if (l.includes('/')) {
                let parts = l.split('/').map(p => p.trim()).filter(p => p.length > 0);
                if (parts.length >= 2 && parts.length <= 4) {
                    let p1 = parts[0];
                    let isCity = TURKISH_CITIES.some(c => c.toLowerCase() === p1.toLowerCase());
                    if (isCity || parts.length >= 3) {
                        return parts.map(p => p.replace(/\bMh\.?$/i, 'Mah.').replace(/\bMahallesi$/i, 'Mah.')).join(' / ');
                    }
                }
            }
        }

        // 2. 81 İl ve İlçe / Köy tespiti (Örn: "Çanakkale Gelibolu Tayfurköy Köyü", "Muğla Bodrum Yalıkavak", "İstanbul Kadıköy Moda")
        for (const city of TURKISH_CITIES) {
            const pattern = new RegExp('\\b' + city + '(?:\\s*[/,\\s]\\s*([a-zA-ZçğıöşüÇĞİÖŞÜ]+))?(?:\\s*[/,\\s]\\s*([a-zA-ZçğıöşüÇĞİÖŞÜ]+(?:\\s*(?:Köyü|Mahallesi|Mah\\.|Mh\\.|Mevkii|Beldesi))?))?', 'i');
            const m = cleanText.match(pattern);
            if (m) {
                let matchedDistrict = m[1] ? m[1].trim() : '';
                let matchedVillage = m[2] ? m[2].trim() : '';
                
                const stopWords = /^(satılık|kiralık|daire|arsa|tarla|villa|fiyat|bedel|ada|parsel|m2|metrekare|dönüm|lüks|acil|yatırımlık|müstakil|proje|konut|kredi|teklifleri|duble|yol|yola|merkez|merkeze)$/i;
                if (stopWords.test(matchedDistrict) || /^\d/.test(matchedDistrict)) matchedDistrict = '';
                if (stopWords.test(matchedVillage) || /^\d/.test(matchedVillage)) matchedVillage = '';

                let parts = [city];
                if (matchedDistrict) parts.push(matchedDistrict);
                if (matchedVillage && matchedVillage.toLowerCase() !== matchedDistrict.toLowerCase()) {
                    parts.push(matchedVillage.replace(/Mahallesi/i, 'Mah.').replace(/Mh\.?/i, 'Mah.'));
                }
                return parts.join(' / ');
            }
        }

        // 3. "Sakarya, Kaynarca, Gaziler Mahallesinde..." formatı
        let mProse = cleanText.match(/([a-zA-ZçğıöşüÇĞİÖŞÜ]+(?:\s*[,\s]\s*[a-zA-ZçğıöşüÇĞİÖŞÜ]+)*\s*(?:Mahallesi|Mah\.|Mh\.|Köyü|Mevkii|İlçesi|Merkez)(?:'nde|'nda|nde|nda|'de|'da|de|da)?)/i);
        if (mProse) {
            let loc = mProse[1].replace(/(?:'nde|'nda|nde|nda|'de|'da|de|da)$/i, '').trim();
            return loc.split(/[,\/]/).map(s => s.trim().replace(/Mahallesi|Mh\.?/i, 'Mah.')).join(' / ');
        }

        // 4. Uluslararası İngilizce Konum Tespiti ("in Miami Beach, FL", "located in Downtown Dubai", "Austin, TX")
        let mEnLoc = cleanText.match(/\b(?:located\s+in|situated\s+in|\bin)\s+([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+){0,2}(?:,\s*(?:[A-Z]{2}|[A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)?))?)/);
        if (mEnLoc && !/^(The|This|Our|Prime|Luxury|Brand|High|Move)\b/.test(mEnLoc[1])) {
            return mEnLoc[1].trim();
        }
        let mCityState = cleanText.match(/\b([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?,\s*(?:FL|CA|NY|TX|AZ|NV|CO|WA|GA|NC|IL|MA|NJ|VA|PA|OH|MI|OR|TN|SC|UK|UAE))\b/);
        if (mCityState) {
            return mCityState[1].trim();
        }

        return '';
    }

    // 14. Ek Özellikler (Otopark, Asansör, Balkon, Site, Havuz, Manzara, Cephe, Önemli Noktalar)
    function parseExtraFeatures(text, tableMap) {
        const isEn = isEnglishRealEstateText(text);
        let otopark = tableMap['otopark'] || tableMap['parking'];
        let asansor = tableMap['asansör'] || tableMap['elevator'];
        let balkon = tableMap['balkon'] || tableMap['balcony'];
        let site = tableMap['site adı'] || tableMap['site içerisinde'];
        let cephe = tableMap['cephe'] || tableMap['yola cephe'];
        let kullanim = tableMap['kullanım durumu'];

        let otoparkVal = otopark || (/kapalı otopark|covered\s+parking|garage/i.test(text) ? (isEn ? 'Garage / Covered Parking' : 'Kapalı Otopark') : (/otopark|\bparking\b/i.test(text) ? (isEn ? 'Parking' : 'Açık Otopark') : ''));
        let asansorVal = asansor || (/çift asansör/i.test(text) ? 'Çift Asansör' : (/asansör|\belevator\b|\blift\b/i.test(text) ? (isEn ? 'Elevator' : 'Var') : ''));
        let balkonVal = balkon || (/çift balkon/i.test(text) ? 'Çift Balkon' : (/balkon|\bbalcony\b|\bterrace\b/i.test(text) ? (isEn ? 'Spacious Terrace' : 'Geniş Balkon') : ''));
        let havuzVal = /sonsuzluk havuzu|infinity\s+pool/i.test(text) ? (isEn ? 'Infinity Pool' : 'Sonsuzluk Havuzu') : (/özel havuz|private\s+pool/i.test(text) ? (isEn ? 'Private Pool' : 'Özel Havuzlu') : (/ortak havuz|havuz|swimming\s+pool|\bpool\b/i.test(text) ? (isEn ? 'Swimming Pool' : 'Havuzlu') : ''));
        let manzaraVal = /deniz manzara|ocean\s+view|sea\s+view|waterfront/i.test(text) ? (isEn ? 'Ocean & Sea View' : 'Deniz Manzaralı') : (/doğa manzara|mountain\s+view|nature\s+view/i.test(text) ? (isEn ? 'Nature View' : 'Doğa Manzaralı') : (/şehir manzara|city\s+view|skyline\s+view/i.test(text) ? (isEn ? 'Skyline View' : 'Şehir Manzaralı') : ''));
        let cepheVal = cephe || (/resmi yol|kadastro yol|kapanmaz yol|yolu vardır|yola cephe|asfalt|road\s+frontage|paved\s+road/i.test(text) ? (isEn ? 'Paved Road Frontage' : 'Yola Cepheli') : '');
        let siteVal = site || (/site içeris|gated\s+community/i.test(text) ? (isEn ? 'Gated Community' : 'Site İçi') : '');
        let kullanimVal = kullanim || (/kiracılı|tenanted/i.test(text) ? (isEn ? 'Tenanted' : 'Kiracılı') : (/boş|\bvacant\b|turnkey|move[\s\-]in\s+ready/i.test(text) ? (isEn ? 'Move-In Ready' : 'Boş') : ''));

        // Akıllı Önemli Noktalar / Vurgular (Highlights)
        let highlights = [];
        let mDistCenter = text.match(/(?:merkez[e]?\s*(\d+\s*km|\d+\s*dk|\d+\s*dakika))/i);
        if (mDistCenter) highlights.push(`📍 Merkeze ${mDistCenter[1]}`);

        let mOSB = text.match(/(?:organize\s*sanayi|osb)[^\d]*(\d+\s*dakika|\d+\s*dk|\d+\s*km|\d+\s*m)/i);
        if (mOSB) highlights.push(`🏭 OSB'ye ${mOSB[1]}`);

        let mRoad = text.match(/(?:duble\s*yol|otoyol|anayol)[^\d]*(\d+\s*metre|\d+\s*m|\d+\s*km)/i);
        if (mRoad) highlights.push(`🚗 Duble Yola ${mRoad[1]}`);

        if (/bungalov.*hobi bahçesi|hobi bahçesi.*bungalov/i.test(text)) {
            highlights.push(`🌿 Bungalov & Hobi Bahçesine Uygun`);
        } else if (/hobi bahçesi/i.test(text)) {
            highlights.push(`🌿 Hobi Bahçesine Uygun`);
        } else if (/bungalov/i.test(text) && /uygun/i.test(text)) {
            highlights.push(`🏡 Bungalov Yapımına Uygun`);
        }

        if (/yatırım/i.test(text) && /kazanç|fırsat|değerlen/i.test(text)) {
            highlights.push(isEn ? `📈 High ROI Potential` : `📈 Yüksek Yatırım Potansiyeli`);
        }
        if (isEn && /\b(investment|roi|high\s+yield|prime\s+location|waterfront|corner\s+lot)\b/i.test(text)) {
            if (/waterfront/i.test(text)) highlights.push(`🌊 Prime Waterfront Access`);
            if (/corner\s+lot/i.test(text)) highlights.push(`📐 Corner Lot Frontage`);
            if (/investment|roi|high\s+yield/i.test(text)) highlights.push(`📈 Strong Investment & ROI`);
        }

        return {
            otopark: otoparkVal,
            asansor: asansorVal,
            balkon: balkonVal,
            havuz: havuzVal,
            manzara: manzaraVal,
            cephe: cepheVal,
            site: siteVal,
            kullanim: kullanimVal,
            highlights: highlights
        };
    }

    // ========================================================================
    // YEREL AYRIŞTIRICI VERİ ÇIKARMA MOTORU
    // ========================================================================
    function extractLocalListingData(rawText) {
        const normalizedText = convertWrittenNumbers(rawText);
        const tableMap = extractKeyValueMap(rawText);
        const detectedType = detectPropertyType(normalizedText, tableMap);

        const price = parsePrice(normalizedText, tableMap);
        const rooms = parseRooms(normalizedText, tableMap);
        const sizes = parseSizes(normalizedText, tableMap);
        const floor = parseFloor(normalizedText, tableMap);
        const age = parseBuildingAge(normalizedText, tableMap);
        const heating = parseHeating(normalizedText, tableMap);
        const bathrooms = parseBathrooms(normalizedText, tableMap);
        const { aidat, depozito } = parseAidatDepozito(normalizedText, tableMap);
        const land = parseLandDetails(normalizedText, tableMap);
        const location = parseLocation(rawText, tableMap);
        const extras = parseExtraFeatures(normalizedText, tableMap);

        return {
            normalizedText,
            tableMap,
            detectedType,
            price,
            rooms,
            sizes,
            floor,
            age,
            heating,
            bathrooms,
            aidat,
            depozito,
            land,
            location,
            extras
        };
    }

    // ========================================================================
    // TEK VE KUSURSUZ UYGULAMA (AI + YEREL BİRLEŞTİRME & ÇİFT DEĞİŞİMİ ÖNLEME)
    // ========================================================================
    function applyFinalParseResults(rawText, ai) {
        const local = extractLocalListingData(rawText);
        const { detectedType, sizes, floor, age, heating, bathrooms, aidat, depozito, land, extras } = local;

        // 1. Kategori Değiştir
        if (typeof window.switchPropertyType === 'function') {
            window.switchPropertyType(detectedType);
            document.querySelectorAll('.cat-item').forEach(item => item.classList.remove('active'));
            const targetEl = document.querySelector(`.cat-item[onclick*="${detectedType}"]`);
            if (targetEl) targetEl.classList.add('active');
            document.querySelectorAll('.cat-body').forEach(b => {
                b.classList.remove('open');
                b.style.display = 'none';
            });
            document.querySelectorAll('.cat-header i').forEach(ic => {
                ic.classList.remove('fa-chevron-up');
                ic.classList.add('fa-chevron-down');
            });
        }

        // 2. AI ve Yerel Verileri Akıllıca Birleştir
        const finalPrice = (ai && ai.price && String(ai.price).trim() !== '' && String(ai.price).toLowerCase() !== 'null') ? ai.price : local.price;
        const finalSize = (ai && ai.size && String(ai.size).trim() !== '' && String(ai.size).toLowerCase() !== 'null') ? ai.size : (sizes.brut || sizes.net || sizes.arsa || '');
        const finalRooms = (ai && ai.rooms && String(ai.rooms).trim() !== '' && String(ai.rooms).toLowerCase() !== 'null' && String(ai.rooms).toLowerCase() !== 'yok') ? ai.rooms : local.rooms;
        let finalLocation = (ai && ai.location && String(ai.location).trim() !== '' && String(ai.location).toLowerCase() !== 'null') ? ai.location : local.location;
        // Eğer yerel ayrıştırıcı İl/İlçe formatını yakaladıysa (slash içeriyorsa) ama AI yanlış veya eksik (slashsız) bulduysa yereli kullan
        if (local.location && local.location.includes('/') && finalLocation && !finalLocation.includes('/')) {
            finalLocation = local.location;
        }
        const finalAda = (ai && ai.ada && String(ai.ada).trim() !== '' && String(ai.ada).toLowerCase() !== 'null' && String(ai.ada) !== '0') ? String(ai.ada) : (land.ada || '');
        const finalParsel = (ai && ai.parsel && String(ai.parsel).trim() !== '' && String(ai.parsel).toLowerCase() !== 'null' && String(ai.parsel) !== '0') ? String(ai.parsel) : (land.parsel || '');
        const finalImar = (ai && ai.imar && String(ai.imar).trim() !== '' && String(ai.imar).toLowerCase() !== 'null' && String(ai.imar).toLowerCase() !== 'yok') ? ai.imar : (land.imar || '');
        const finalTapu = (ai && ai.tapu && String(ai.tapu).trim() !== '' && String(ai.tapu).toLowerCase() !== 'null' && String(ai.tapu).toLowerCase() !== 'yok') ? ai.tapu : ((land && land.tapu) ? land.tapu : (extras && extras.tapu ? extras.tapu : ''));
        const finalTitle = (ai && ai.title && String(ai.title).trim() !== '' && String(ai.title).toLowerCase() !== 'null') ? ai.title : '';

        // 3. Form Alanlarını Doldur
        const directMap = {
            'titleInput': finalTitle,
            'priceInput': finalPrice,
            'f_m2': finalSize,
            'f_brut': sizes.brut || finalSize,
            'f_net': sizes.net || finalSize,
            'f_alan': finalSize,
            'f_arsa': sizes.arsa || finalSize,
            'sizeInput': finalSize,
            'c_size': finalSize,
            'canvaSize': finalSize,
            'araziSizeInput': finalSize,
            'f_ada': finalAda,
            'f_parsel': finalParsel,
            'f_imar': finalImar,
            'imarInput': finalImar,
            'c_imar': finalImar,
            'f_kaks': land.kaks,
            'f_gabari': land.gabari,
            'f_emsal': land.kaks,
            'kaksInput': land.kaks,
            'c_kaks': land.kaks,
            'gabariInput': land.gabari,
            'c_gabari': land.gabari,
            'f_oda': finalRooms,
            'roomsInput': finalRooms,
            'c_rooms': finalRooms,
            'canvaRooms': finalRooms,
            'f_kat': floor,
            'floorInput': floor,
            'c_floor': floor,
            'canvaFloor': floor,
            'f_yas': age,
            'ageInput': age,
            'c_age': age,
            'canvaAge': age,
            'f_isitma': heating,
            'f_konum': finalLocation,
            'f_lokasyon': finalLocation,
            'locationInput': finalLocation,
            'canvaLocation': finalLocation,
            'c_loc': finalLocation,
            'c_banyo': bathrooms,
            'f_banyo': bathrooms,
            'f_aidat': aidat,
            'f_depozito': depozito,
            'tapuInput': finalTapu
        };

        // Form Alanlarını Temizle & Doldur
        const allFormFields = [
            'titleInput', 'priceInput', 'f_m2', 'f_brut', 'f_net', 'f_alan', 'f_arsa',
            'sizeInput', 'c_size', 'canvaSize', 'araziSizeInput', 'f_ada', 'f_parsel',
            'f_imar', 'imarInput', 'c_imar', 'f_kaks', 'f_gabari', 'f_emsal', 'kaksInput',
            'c_kaks', 'gabariInput', 'c_gabari', 'f_oda', 'roomsInput', 'c_rooms',
            'canvaRooms', 'f_kat', 'floorInput', 'c_floor', 'canvaFloor', 'f_yas',
            'ageInput', 'c_age', 'canvaAge', 'f_isitma', 'f_konum', 'f_lokasyon',
            'locationInput', 'canvaLocation', 'c_loc', 'c_banyo', 'f_banyo',
            'f_aidat', 'f_depozito', 'tapuInput', 'adaParselInput', 'c_ada_parsel', 'c_adaParsel', 'c_araziSize', 'canvaAdaParsel'
        ];

        const isEnUi = !!(window.ES_I18N && window.ES_I18N.isEn());
        let adaParselText = '';
        if (finalAda && finalParsel) {
            adaParselText = isEnUi ? `BLOCK: ${finalAda} / PARCEL: ${finalParsel}` : `ADA: ${finalAda} / PARSEL: ${finalParsel}`;
        } else if (finalAda) {
            adaParselText = isEnUi ? `BLOCK: ${finalAda}` : `ADA: ${finalAda}`;
        } else if (finalParsel) {
            adaParselText = isEnUi ? `PARCEL: ${finalParsel}` : `PARSEL: ${finalParsel}`;
        }

        directMap['adaParselInput'] = adaParselText;
        directMap['c_ada_parsel'] = adaParselText;
        directMap['c_adaParsel'] = adaParselText;
        directMap['c_araziSize'] = finalSize;
        directMap['canvaAdaParsel'] = adaParselText;

                allFormFields.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                const val = directMap[id];
                // Yalnızca yeni değer boş değilse güncelle (eskiyi silme - akıllı birleştirme)
                if (val !== undefined && val !== null && String(val).trim() !== '') {
                    el.value = val;
                }
            }
        });

        // 3.1. BOŞTA KALAN / EŞLEŞMEYEN ALANLARA YAPAY ZEKA ÖZELLİKLERİNİ AKTAR (ÖNEM SIRASINA GÖRE)
        try {
            const rawTextLow = rawText.toLowerCase();
            const allExtractedHl = [];
            
            if (ai && ai.regional_highlights && Array.isArray(ai.regional_highlights)) {
                allExtractedHl.push(...ai.regional_highlights);
            }
            if (ai && ai.highlights && Array.isArray(ai.highlights)) {
                allExtractedHl.push(...ai.highlights);
            }
            if (allExtractedHl.length === 0 && ai && ai.description) {
                let matches = (typeof ai.description === "string") ? ai.description.match(/^(?:📍|✓|\*|\-|\•)\s*(.+)$/gm) : null;
                if (matches) {
                    matches.forEach(m => allExtractedHl.push(m.replace(/^(?:📍|✓|\*|\-|\•)\s*/, '').trim()));
                }
            }
            if (allExtractedHl.length === 0 && extras && extras.highlights) {
                allExtractedHl.push(...extras.highlights);
            }

            // Temizleme ve Filtreleme (M2, Ada, Parsel, Fiyat gibi alanları vurgulardan çıkar)
            const cleanAiHighlights = [];
            allExtractedHl.forEach(h => {
                if (!h || typeof h !== 'string') return;
                const str = h.replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]+/gu, '').trim();
                if (str.length < 3) return;
                const low = str.toLowerCase();
                if (low.includes('ada') && low.includes('parsel')) return;
                if (low.includes('fiyat') || low.includes('tl')) return;
                if (low.match(/^tapu\s*alan/i) || low.match(/^\d+[\.,]?\d*\s*m2?$/i)) return;
                if (!cleanAiHighlights.some(x => x.toLowerCase() === low)) {
                    cleanAiHighlights.push(str);
                }
            });

            // Metin içinde su ve yol kavramlarını doğru tespit et (kuşuçusu gibi kelimelerin içindeki su'yu eleyerek)
            const hasWaterInText = /(?:^|[^\p{L}])(?:su|suyu|artezyen|kuyu|kuyusu|sulama|şebeke\s*suyu|kaynak\s*suyu)(?:[^\p{L}]|$)/iu.test(rawText);
            const hasRoadInText = /(?:cephe|yol|asfalt|kadastro|otoban)/i.test(rawText);

            let cepheVal = '';
            if (hasRoadInText) {
                if (rawTextLow.includes('ana yola')) cepheVal = 'Ana Yola Cepheli';
                else if (rawTextLow.includes('duble yola')) cepheVal = 'Duble Yola Cepheli';
                else if (rawTextLow.includes('kadastro')) cepheVal = 'Kadastro Yoluna Cepheli';
                else if (rawTextLow.includes('asfalt')) cepheVal = 'Asfalt Yola Cepheli';
                else if (rawTextLow.includes('otoban')) cepheVal = 'Otobana Yakın';
            }

            let hlCursor = 0;

            // f_cephe alanını güncelle
            const cepheEl = document.getElementById('f_cephe');
            if (cepheEl) {
                if (cepheVal) {
                    cepheEl.value = cepheVal;
                } else if (cleanAiHighlights[hlCursor]) {
                    cepheEl.value = cleanAiHighlights[hlCursor];
                    if (cepheEl.previousElementSibling && cepheEl.previousElementSibling.tagName === 'LABEL') {
                        cepheEl.previousElementSibling.innerText = 'Özellik';
                    }
                    hlCursor++;
                }
            }

            // f_su alanını güncelle (Metinde su yoksa f_su yerine sıradaki en önemli özelliği bas)
            const suEl = document.getElementById('f_su');
            if (suEl) {
                if (hasWaterInText) {
                    // Metinde su var, varsayılan veya parsed değer kalır
                } else {
                    // Metinde su YOK! Sıradaki en önemli AI vurgusunu koy
                    const remainingHl = cleanAiHighlights.filter((h, idx) => idx >= hlCursor && (!cepheVal || h.toLowerCase() !== cepheVal.toLowerCase()));
                    if (remainingHl[0]) {
                        suEl.value = remainingHl[0];
                        if (suEl.previousElementSibling && suEl.previousElementSibling.tagName === 'LABEL') {
                            suEl.previousElementSibling.innerText = 'Özellik';
                        }
                        hlCursor++;
                    } else {
                        suEl.value = '';
                    }
                }
            }

            // Diğer standart form alanlarında da (imar vb.) metinde karşılığı olmayan yerlere sıradaki vurguları koy
            if (window.propertyForms && window.propertyForms[detectedType]) {
                const config = window.propertyForms[detectedType];
                config.fields.forEach(f => {
                    if (['priceInput', 'f_m2', 'f_ada', 'f_parsel', 'f_brut', 'f_net', 'f_oda', 'f_su', 'f_cephe'].includes(f.id)) return;
                    const el = document.getElementById(f.id);
                    if (!el) return;
                    
                    if (directMap[f.id] === undefined) {
                        const remaining = cleanAiHighlights.filter((h, idx) => idx >= hlCursor);
                        if (remaining[0]) {
                            el.value = remaining[0];
                            if (el.previousElementSibling && el.previousElementSibling.tagName === 'LABEL') {
                                el.previousElementSibling.innerText = 'Özellik';
                            }
                            hlCursor++;
                        }
                    }
                });
            }
        } catch(hlErr) {
            console.warn('AI highlights aktarım uyarısı:', hlErr);
        }

        // Toggles
        const toggleMap = {
            'chkHavuz': extras.havuz,
            'chkOtopark': extras.otopark,
            'chkAsansor': extras.asansor,
            'chkBalkon': extras.balkon,
            'chkGuvenlik': extras.guvenlik,
            'chkKredi': extras.kredi,
            'chkEsyali': extras.esyali,
            'chkTakas': extras.takas,
            'chkSite': extras.siteIci,
            'chkManzara': extras.manzara
        };
        Object.keys(toggleMap).forEach(chkId => {
            const chk = document.getElementById(chkId);
            // Sadece yeni gelen veri "true" ise aktifleştir, "false" ise mevcut durumu bozma
            if (chk && Boolean(toggleMap[chkId]) === true) {
                chk.checked = true;
            }
        });

        
        
        

        
        let cleanDesc = (ai && ai.description) ? ai.description : '';
        if (cleanDesc && (cleanDesc.includes("Let's evaluate") || cleanDesc.includes("Schema") || cleanDesc.includes("anahtarları içeren") || cleanDesc.startsWith('{'))) {
            if (isEnUi) {
                const pTitle = finalTitle || 'Featured Property';
                const pLoc = finalLocation || 'Prime Location';
                cleanDesc = `🌟 ${pTitle}\n\n📍 LOCATION & NEIGHBORHOOD HIGHLIGHTS:\n✔️ Prime high-appreciation address in ${pLoc}\n✔️ Convenient access to major highways and transit corridors\n\n💎 KEY FEATURES:\n✔️ Total Area: ${finalSize}\n✔️ Price: ${finalPrice}\n✔️ Title / Tenure: ${finalTapu || 'Clear Freehold Title'}\n\n📞 Contact us today for full details and a private showing.`;
            } else {
                const pTitle = finalTitle || 'Fırsat Portföy';
                const pLoc = finalLocation || 'Merkezi Lokasyon';
                cleanDesc = `🌟 ${pTitle}\n\n📍 LOKASYON & BÖLGE AVANTAJLARI:\n✔️ ${pLoc} bölgesinde yüksek prim potansiyeline sahip lokasyonda\n✔️ Ana yollara ve ulaşım akslarına yakın\n\n💎 ÖNE ÇIKAN ÖZELLİKLER:\n✔️ Toplam Alan: ${finalSize}\n✔️ Fiyat: ${finalPrice}\n✔️ Tapu / Mülkiyet: ${finalTapu || 'Sorunsuz Müstakil Tapu'}\n\n📞 Detaylı bilgi, sunum ve yer gösterimi için lütfen arayınız.`;
            }
        }

        const descLines = [];
        if (finalLocation) descLines.push('📍 ' + finalLocation);
        if (finalAda && finalParsel) descLines.push(isEnUi ? `📐 Block: ${finalAda} | Parcel: ${finalParsel}` : `📐 Ada: ${finalAda} | Parsel: ${finalParsel}`);
        if (finalRooms && finalSize) descLines.push(`🏠 ${finalRooms} | ${finalSize}`);
        if (floor) descLines.push(`🏢 ${floor}`);
        if (heating) descLines.push(`🔥 ${heating}`);
        if (extras.cephe) descLines.push(`🛣️ ${extras.cephe}`);
        if (extras.highlights && extras.highlights.length > 0) {
            extras.highlights.forEach(h => descLines.push(h));
        }
        if (extras.havuz) descLines.push(`🏊 ${extras.havuz}`);
        if (extras.otopark) descLines.push(`🚗 ${extras.otopark}`);

        const descInput = document.getElementById('descInput');
        if (descInput) {
            if (cleanDesc) {
                descInput.value = cleanDesc;
            } else if (descLines.length > 0) {
                descInput.value = descLines.join('\n');
            }
            if (typeof window.syncDescToggles === 'function') window.syncDescToggles();
        }

        // 5. Payload ve Tuval Güncellemesi
        const baseParsedPayload = {
            title: finalTitle,
            price: finalPrice,
            m2Price: (land && land.m2Price) ? land.m2Price : '',
            location: finalLocation,
            size: finalSize,
            rooms: finalRooms,
            imar: finalImar,
            ada: finalAda,
            parsel: finalParsel,
            tapu: finalTapu,
            floor: floor,
            heating: heating,
            cephe: extras && extras.cephe ? extras.cephe : '',
            age: age || '',
            aidat: extras && extras.aidat ? extras.aidat : '',
            kullanim: extras && extras.kullanim ? extras.kullanim : '',
            type: detectedType
        };

        window.lastParsedData = baseParsedPayload;
        window.lastRawText = rawText;

        if (typeof window.renderData === 'function') window.renderData();
        if (typeof window.refreshActiveCanvaTemplate === 'function') window.refreshActiveCanvaTemplate();
        if (typeof window.syncKolajFromForm === 'function') {
            window.syncKolajFromForm();
        }

        // 5.1. Arşiv Vitrin Şablonları (tpl_kalip) Bilgilerini Doldur & Senkronize Et
        try {
            const kTitleEl = document.getElementById('canvaKTitle');
            const kSubEl = document.getElementById('canvaKSub');
            const kPriceEl = document.getElementById('canvaKPrice');
            const kBadgeEl = document.getElementById('canvaKBadge');
            const kContactEl = document.getElementById('canvaKContact');
            const kFeatsEl = document.getElementById('canvaKFeats');

            if (kTitleEl) {
                if (finalTitle) {
                    kTitleEl.value = '🔥 ' + finalTitle.toUpperCase();
                } else if (finalRooms || finalSize) {
                    kTitleEl.value = isEnUi
                        ? `🔥 ${finalRooms || ''} ${finalSize || ''} LUXURY RESIDENCE`.trim().toUpperCase()
                        : `🔥 ${finalRooms || ''} ${finalSize || ''} ULTRA LÜKS DAİRE`.trim().toUpperCase();
                }
            }

            if (kSubEl && finalLocation) {
                const isLandType = /arsa|tarla/.test(detectedType);
                kSubEl.value = finalLocation + ' • ' + (isEnUi
                    ? (isLandType ? 'Investment Opportunity' : 'Prime Living Space')
                    : (isLandType ? 'Yatırımlık Fırsat' : 'Elit Yaşam Alanı'));
            }

            if (kPriceEl && finalPrice) {
                kPriceEl.value = finalPrice;
            }

            if (kBadgeEl) {
                if (adaParselText) {
                    kBadgeEl.value = '★★★ ' + adaParselText + ' ★★★';
                } else if (finalTapu) {
                    kBadgeEl.value = '★★★ ' + finalTapu.toUpperCase() + ' ★★★';
                } else {
                    kBadgeEl.value = isEnUi ? '★★★ CLEAR TITLE • MOVE-IN READY ★★★' : '★★★ İSKANLI • HEMEN TAŞINMAYA HAZIR ★★★';
                }
            }

            if (kContactEl) {
                let tel = '';
                const telInputs = ['contactInput', 'canvaContact', 'phoneInput', 'canvaCContact', 'canvaLContact'];
                for (let j = 0; j < telInputs.length; j++) {
                    const te = document.getElementById(telInputs[j]);
                    if (te && te.value && /\d{7,}/.test(te.value)) {
                        tel = te.value.trim();
                        break;
                    }
                }
                if (tel) kContactEl.value = 'EMLAK STÜDYOM | ' + tel;
            }

            if (kFeatsEl) {
                const kFeatLines = [];
                if (isEnUi) {
                    if (finalRooms && finalSize) kFeatLines.push(`${finalRooms} Layout & ${finalSize} Living Area`);
                    else if (finalSize) kFeatLines.push(`Total Area: ${finalSize}`);
                    if (floor) kFeatLines.push(`Floor: ${floor}`);
                    if (heating) kFeatLines.push(`Heating: ${heating}`);
                    if (finalImar) kFeatLines.push(`Zoning: ${finalImar}`);
                    if (finalTapu) kFeatLines.push(`Tenure: ${finalTapu}`);
                    if (extras && extras.cephe) kFeatLines.push(extras.cephe);
                    if (extras && extras.highlights && extras.highlights.length > 0) {
                        extras.highlights.slice(0, 3).forEach(h => kFeatLines.push(h));
                    }
                    if (kFeatLines.length < 3) {
                        kFeatLines.push('Prime Location & Easy Transit Access');
                        kFeatLines.push('High Appreciation Potential & Turnkey Delivery');
                    }
                } else {
                    if (finalRooms && finalSize) kFeatLines.push(`${finalRooms} Plan & ${finalSize} Geniş Kullanım`);
                    else if (finalSize) kFeatLines.push(`Toplam Alan: ${finalSize}`);
                    if (floor) kFeatLines.push(`Bulunduğu Kat: ${floor}`);
                    if (heating) kFeatLines.push(`Isıtma Sistemi: ${heating}`);
                    if (finalImar) kFeatLines.push(`İmar Durumu: ${finalImar}`);
                    if (finalTapu) kFeatLines.push(`Tapu Durumu: ${finalTapu}`);
                    if (extras && extras.cephe) kFeatLines.push(extras.cephe);
                    if (extras && extras.highlights && extras.highlights.length > 0) {
                        extras.highlights.slice(0, 3).forEach(h => kFeatLines.push(h));
                    }
                    if (kFeatLines.length < 3) {
                        kFeatLines.push('Merkezi Konum & Ulaşım Akslarına Yakın');
                        kFeatLines.push('Yüksek Prim Potansiyeli & Hemen Teslim');
                    }
                }
                kFeatsEl.value = kFeatLines.slice(0, 5).join('\n');
            }

            // Kurumsal Şablon Girdilerini de Senkronize Et
            const kurumsalTitleEl = document.getElementById('canvaKurumsalTitle');
            const kurumsalPriceEl = document.getElementById('canvaKurumsalPrice');
            const kurumsalContactEl = document.getElementById('canvaKurumsalContact');
            const kurumsalFeatsEl = document.getElementById('canvaKurumsalFeats');
            if (kurumsalTitleEl && finalTitle) kurumsalTitleEl.value = finalTitle.toUpperCase();
            if (kurumsalPriceEl && finalPrice) kurumsalPriceEl.value = finalPrice;
            if (kurumsalContactEl && kContactEl && kContactEl.value) kurumsalContactEl.value = kContactEl.value;
            if (kurumsalFeatsEl && kFeatsEl && kFeatsEl.value) kurumsalFeatsEl.value = kFeatsEl.value;

            // Eğer şu an bir Kalıp veya Kurumsal şablonu açıksa otomatik yeniden render et
            if (typeof activeCanvaId !== 'undefined' && activeCanvaId) {
                if (activeCanvaId.startsWith('canvaKurumsal')) {
                    if (typeof renderKurumsalTemplate === 'function') {
                        renderKurumsalTemplate(activeCanvaId);
                    } else if (typeof window.renderKurumsalTemplate === 'function') {
                        window.renderKurumsalTemplate(activeCanvaId);
                    }
                } else if (activeCanvaId.startsWith('canvaK')) {
                    if (typeof renderKTemplate === 'function') {
                        renderKTemplate(activeCanvaId);
                    } else if (typeof window.renderKTemplate === 'function') {
                        window.renderKTemplate(activeCanvaId);
                    }
                }
            }
        } catch(kalipErr) {
            console.warn("Kalıp / Kurumsal şablonu senkronizasyon uyarısı:", kalipErr);
        }

        if (typeof activeLayout !== 'undefined' && activeLayout && activeLayout !== 'empty' && activeLayout !== 'none' && (!window.isCanvaMode)) {
            if (typeof elBadge !== 'undefined' && elBadge && elBadge.style.display !== 'none') elBadge.style.visibility = 'visible';
            if (typeof elPrice !== 'undefined' && elPrice && elPrice.style.display !== 'none') elPrice.style.visibility = 'visible';
            if (typeof elDetails !== 'undefined' && elDetails && elDetails.style.display !== 'none') elDetails.style.visibility = 'visible';
            const il = document.getElementById('infoLineText');
            if (il && elDetails && elDetails.style.display !== 'none') il.style.visibility = 'visible';
        }

        if (typeof window.requestAutoSave === 'function') window.requestAutoSave();

        // 6. Akıllı Rozetleri Üret ve UI'ı Güncelle
        if (typeof window.generateSmartSuggestions === 'function') {
            window.generateSmartSuggestions(baseParsedPayload, rawText);
        }

        // --- AI SONUÇLARINI OVERWRITE ET (AI VERİSİ VARSA) ---
        try {
            let allAiHighlights = [];
            if (ai && ai.regional_highlights && Array.isArray(ai.regional_highlights)) allAiHighlights.push(...ai.regional_highlights);
            if (ai && ai.highlights && Array.isArray(ai.highlights)) allAiHighlights.push(...ai.highlights);
            
            if (allAiHighlights.length === 0 && ai && ai.description) {
                let matches = (typeof ai.description === "string") ? ai.description.match(/^(?:✔️|✅|\*|\-|\•)\s*(.+)$/gm) : null;
                if (matches) {
                    matches.forEach(m => {
                        let text = m.replace(/^(?:✔️|✅|\*|\-|\•)\s*/, '').trim();
                        if (text && text.length > 5 && text.length < 50 && !text.includes('Fiyat') && !text.includes('Alan')) {
                            allAiHighlights.push(text);
                        }
                    });
                }
            }
            
            // AI ÇALIŞMADIYSA VEYA BULAMADIYSA (Yani Cloudflare API yorulmuşsa), YEREL VURGULARI KULLAN!
            if (allAiHighlights.length === 0 && typeof local !== 'undefined' && local && local.extras && local.extras.highlights) {
                allAiHighlights.push(...local.extras.highlights.map(h => h.replace(/^[^a-zA-Z0-9ÇĞİÖŞÜçğıöşü]+/, '').trim()));
                
                // Extra Text Extraction for Fallback
                const lines = rawText.split(/\n|;|\./);
                for(let l of lines) {
                    l = l.trim();
                    if(l.length > 10 && l.length < 45 && !l.includes('Fiyat') && !l.includes('Alan')) {
                        if(l.includes('ağacı') || l.includes('mesafe') || l.includes('cephe')) {
                           allAiHighlights.push(l);
                        }
                    }
                }
            }
            
            if (allAiHighlights.length > 0) {
                allAiHighlights = [...new Set(allAiHighlights)];
                if (ai) ai.regional_highlights = allAiHighlights;

                if (!window.smartRegionalHighlights) window.smartRegionalHighlights = [];
                if (!window.smartMatchedCallouts) window.smartMatchedCallouts = [];
                if (!window.smartBadges) window.smartBadges = [];
                
                allAiHighlights.forEach(h => {
                    if (h && typeof h === "string") { 
                        if (!window.smartRegionalHighlights.includes(h)) {
                            window.smartRegionalHighlights.push(h);
                        }
                        const cleanH = h.replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]+/gu, '');
                        window.smartBadges.push({ text: '✨ ' + cleanH, category: 'highlight', style: 'purple' });
                        
                        if (typeof window.createFittedSvgBadge === 'function') {
                            window.smartMatchedCallouts.push({
                                name: '✨ ' + cleanH,
                                category: 'ozellik',
                                svg: window.createFittedSvgBadge('ozellik', cleanH.toUpperCase().substring(0, 30))
                            });
                        }
                    }
                });
            }
        } catch (e) {
            console.error("AI Highlights Error:", e);
        }

        if (cleanDesc) window.smartAiDescription = cleanDesc;

        if (ai && (ai.social_post || ai.socialPost)) {
            window.smartAiSocialPost = ai.social_post || ai.socialPost;
        }
        if (ai && (ai.reelsHook || ai.reels_hook)) {
            window.smartReelsHook = ai.reelsHook || ai.reels_hook;
        }
        if (ai && (ai.voiceover || ai.voice_over || ai.voiceoverScript)) {
            let vo = ai.voiceover || ai.voice_over || ai.voiceoverScript;
            if (window.VoiceStudio && typeof window.VoiceStudio.convertNumbersToWords === 'function') {
                vo = window.VoiceStudio.convertNumbersToWords(vo);
            }
            window.smartVoiceoverScript = vo;
        }

        // İngilizce Modda (EN) yerel üretim metinlerini ve dinamik SVG rozet başlıklarını İngilizceye çevir
        if (isEnUi) {
            if (Array.isArray(window.smartMatchedCallouts) && window.ES_I18N) {
                window.smartMatchedCallouts.forEach(item => {
                    if (item && item.svg && typeof window.ES_I18N.translateSvgMarkup === 'function') {
                        item.svg = window.ES_I18N.translateSvgMarkup(item.svg);
                    }
                    if (item && item.name && typeof window.ES_I18N.t === 'function') {
                        item.name = window.ES_I18N.t(item.name);
                    }
                });
            }
            if (Array.isArray(window.smartRegionalHighlights) && window.ES_I18N && typeof window.ES_I18N.t === 'function') {
                window.smartRegionalHighlights = window.smartRegionalHighlights.map(h => window.ES_I18N.t(h));
            }
            if (!ai) {
                const locEn = finalLocation || 'Prime Location';
                const titleEn = finalTitle || `${locEn} Property For Sale`;
                const priceEn = finalPrice || 'Contact for Price';
                const sizeEn = finalSize || 'Spacious Layout';
                const roomsEn = finalRooms || '';
                const isLandEn = /arsa|tarla/.test(detectedType);

                window.smartAiDescription = `✨ ${titleEn}\n\n📍 LOCATION & NEIGHBORHOOD HIGHLIGHTS:\n• Situated in a high-demand, high-appreciation enclave of ${locEn}\n• Minutes from major transit routes, shopping, and daily amenities\n\n🏡 PROPERTY HIGHLIGHTS:\n• ${roomsEn ? roomsEn + ' bright & functional layout' : 'Thoughtful architectural design'}\n• Area: ${sizeEn}\n• Price: ${priceEn}\n• ${finalTapu ? 'Tenure: ' + finalTapu : 'Clear, finance-ready title'}\n\n📞 Contact us today to schedule a private viewing.`;
                window.smartAiSocialPost = `🔥 ${titleEn}!\n\n📍 ${locEn}\n💰 ${priceEn}\n📐 ${sizeEn}${roomsEn ? '\n🏠 ' + roomsEn : ''}\n\n✨ Tap the link in bio or DM us for the full brochure & private tour!\n\n#realestate #forsale #property #luxuryrealestate #investment`;
                window.smartReelsHook = `🎬 3-SECOND REELS HOOK:\n"Opportunities at this price point in ${locEn} rarely hit the market! Don't miss this ${sizeEn} gem..."\n\n📌 INSTAGRAM REELS CAPTION:\n"Prime Investment Property Ready for Its New Owner! 🚀 Full details below ⬇️"`;

                let enVo = isLandEn
                    ? `An exceptional land investment opportunity is now available in ${locEn}. Positioned near major roads in a fast-growing corridor, this parcel offers ${finalSize ? finalSize + ' of prime land, ' : ''}strong appreciation potential${finalImar ? ', with ' + finalImar + ' zoning' : ''}. ${finalPrice ? 'Offered at ' + finalPrice + '. ' : ''}Contact us today to arrange an on-site tour and full presentation.`
                    : `Step into refined, modern living in the heart of ${locEn}. Located close to major transit and lifestyle hubs, this standout property features ${roomsEn ? 'a bright ' + roomsEn + ' layout, ' : ''}${finalSize ? finalSize + ' of generous living space, ' : ''}and timeless finishes throughout. ${finalPrice ? 'Offered at ' + priceEn + '. ' : ''}Call or message us today to book your private showing.`;
                if (window.VoiceStudio && typeof window.VoiceStudio.convertNumbersToWords === 'function') {
                    enVo = window.VoiceStudio.convertNumbersToWords(enVo);
                }
                window.smartVoiceoverScript = enVo;
            }
        }

        if (typeof window.renderSmartSuggestionsUI === 'function') {
            window.renderSmartSuggestionsUI();
        }
        if (typeof window.toggleSmartSuggestions === 'function') {
            window.toggleSmartSuggestions(true);
        }

        // 7. Kullanıcıya Tek ve Net Bildirim
        let ind = document.getElementById('autosave-indicator');
        if (ind) {
            if (ai) {
                ind.innerHTML = isEnUi ? '✨ Parsed with Google Gemini AI!' : '✨ 🤖 Google Gemini AI ile Kusursuz Süzüldü!';
            } else {
                const typeLbl = window.t ? window.t(detectedType.replace(/_/g, ' ')) : detectedType.replace('_', ' ').toUpperCase();
                ind.innerHTML = isEnUi ? `✓ Listing parsed locally (${typeLbl.toUpperCase()})` : `✓ İlan yerel olarak süzüldü (${detectedType.replace('_', ' ').toUpperCase()})`;
            }
            ind.style.opacity = '1';
            ind.style.transition = 'none';
            setTimeout(() => {
                ind.style.transition = 'opacity 1s ease';
                ind.style.opacity = '0';
            }, 2500);
        }
    }

    // ========================================================================
    // ANA SMART PARSE FONKSİYONU (3.5 SANİYE ZAMAN AŞIMI VE AI ÖNCELİĞİ)
    // ========================================================================
    async function executeSmartParse() {
        const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());
        const aiTextEl = document.getElementById('aiText');
        if (!aiTextEl) return;
        const rawText = aiTextEl.value.replace(/[*_~]/g, '');
        if (!rawText || !rawText.trim()) {
            alert(isEn ? "Please paste the listing text to extract first!" : "Lütfen önce ayrıştırılacak ilan metnini yapıştırın!");
            return;
        }

        const parseBtn = document.querySelector('.btn-ai') || document.getElementById('btnSmartParse');
        if (parseBtn) {
            parseBtn.disabled = true;
            parseBtn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles fa-spin"></i> ${isEn ? 'Extracting...' : 'Süzülüyor...'}`;
            parseBtn.style.opacity = '0.9';
        }

        const parseId = Date.now();
        window._activeParseId = parseId;

        // 🚀 1. ÖNCE YEREL MOTORLA ANINDA (1 milisaniyede) UYGULA (Kullanıcı beklemez, formlar ve rozetler anında dolar)
        try {
            applyFinalParseResults(rawText, null);
        } catch(localErr) {
            console.warn("Anlık yerel ayrıştırma uyarısı:", localErr);
        }

        try {
            let ai = null;
            const isOnline = (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') ? navigator.onLine : true;

            if (isOnline && rawText.length > 15) {
                try {
                    const directApiKey = (typeof window.getGeminiApiKey === 'function') ? window.getGeminiApiKey() : '';
                    const workerUrl = 'https://small-lab-3110.emlakstudyomtr.workers.dev';

                    if (directApiKey && directApiKey.length > 20) {
                        const gController = new AbortController();
                        const gTimeoutId = setTimeout(() => gController.abort(), 14000);
                        try {
                            const prompt = isEn
                                ? `Analyze the following real estate listing text and return ONLY a valid JSON object with these exact keys (ALL output text values MUST be written in professional international real-estate English):
{
  "title": "Compelling listing headline in English",
  "price": "Formatted price (e.g., $1,250,000 or €850,000)",
  "size": "Formatted area (e.g., 2,450 sq ft or 1,200 m² or 2.5 Acres)",
  "location": "City / District / Neighborhood",
  "ada": "Block number (or null)",
  "parsel": "Parcel / Lot number (or null)",
  "imar": "Zoning status in English (e.g., Residential Zoned, Commercial, Farmland, or null)",
  "tapu": "Title / Tenure status in English (e.g., Freehold, Clear Title, or null)",
  "rooms": "Bedrooms / layout (e.g., 3 Bed or 3+1, or null)",
  "regional_highlights": ["Neighborhood highlight 1", "Neighborhood highlight 2"],
  "description": "Polished MLS / portal listing description in English",
  "social_post": "Engaging Instagram caption with hashtags in English",
  "voiceover": "40-55 second luxury real estate promotional voiceover script in English."
}

Listing Text:
${rawText}`
                                : `Aşağıdaki Türkçe emlak ilan metnini analiz et ve SADECE JSON formatında şu anahtarları içeren bir nesne döndür:
{
  "title": "İlan için çarpıcı başlık",
  "price": "Fiyat (örn: 25.500.000 TL)",
  "size": "Alan (örn: 21.271 m²)",
  "location": "İl / İlçe / Mahalle veya Köy",
  "ada": "Ada numarası (yoksa null)",
  "parsel": "Parsel numarası (yoksa null)",
  "imar": "İmar durumu (Tarla, Konut vb., yoksa null)",
  "tapu": "Tapu durumu (Müstakil Parsel vb., yoksa null)",
  "rooms": "Oda sayısı (3+1 vb., yoksa null)",
  "regional_highlights": ["Bölge avantajı 1", "Bölge avantajı 2"],
  "description": "Sahibinden için profesyonel ilan açıklaması",
  "social_post": "Instagram paylaşım metni",
  "voiceover": "Profesyonel emlak reklam filmi ve reels dış sesi için 40-55 saniyelik zengin reklam seslendirme metni."
}

İlan Metni:
${rawText}`;
                            const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${directApiKey}`;
                            const gRes = await fetch(geminiUrl, {
                                method: 'POST',
                                signal: gController.signal,
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    contents: [{ parts: [{ text: prompt }] }],
                                    generationConfig: { temperature: 0.2, maxOutputTokens: 2000 }
                                })
                            });
                            if (gRes.ok) {
                                const gData = await gRes.json();
                                let rawAiJson = gData.candidates?.[0]?.content?.parts?.[0]?.text || '';
                                const jsonMatch = rawAiJson.match(/\{[\s\S]*\}/);
                                if (jsonMatch) {
                                    ai = JSON.parse(jsonMatch[0]);
                                }
                            }
                        } catch (gErr) {
                            // Direct key hatası durumunda Worker veya yerel sonuçlar devralır
                        } finally {
                            clearTimeout(gTimeoutId);
                        }
                    }

                    if (!ai) {
                        const wController = new AbortController();
                        const wTimeoutId = setTimeout(() => wController.abort(), 18000);
                        try {
                            const workerPayloadText = isEn
                                ? `${rawText}\n\n[IMPORTANT LANGUAGE INSTRUCTION: Generate ALL JSON text fields (title, imar, tapu, regional_highlights, description, social_post, voiceover) strictly in professional English real-estate copywriting.]`
                                : rawText;
                            const wRes = await fetch(workerUrl, {
                                method: 'POST',
                                signal: wController.signal,
                                headers: { 
                                    'Content-Type': 'application/json',
                                    'X-Emlak-Client': 'emlak-studiom-v7'
                                },
                                body: JSON.stringify({ action: 'parse', lang: isEn ? 'en' : 'tr', text: workerPayloadText })
                            });
                            if (wRes.ok) {
                                const wData = await wRes.json();
                                if (wData && wData.success && wData.data) {
                                    if (wData.data.title || wData.data.price || wData.data.type) {
                                        ai = wData.data;
                                    } else if (typeof wData.data.description === 'string') {
                                        const jsonMatch = wData.data.description.match(/\{[\s\S]*\}/);
                                        if (jsonMatch) {
                                            ai = JSON.parse(jsonMatch[0]);
                                        }
                                    }
                                }
                            }
                        } catch (wErr) {
                            // Worker hatası durumunda anlık yerel sonuçlar zaten uygulanmıştır
                        } finally {
                            clearTimeout(wTimeoutId);
                        }
                    }
                } catch (aiErr) {
                    ai = null;
                }
            }

            // Eğer kullanıcı yeni bir süzme başlattıysa eski isteği gözardı et
            if (window._activeParseId !== parseId) return;

            // Eğer AI zenginleştirilmiş veri getirdiyse tekrar uygula
            if (ai) {
                applyFinalParseResults(rawText, ai);
            }

        } catch (err) {
            console.error("Metni süzme hatası:", err);
            try { applyFinalParseResults(rawText, null); } catch(fallbackErr) { if(typeof Swal!=='undefined') Swal.fire({title: isEn ? 'Error' : 'Hata', text: isEn ? 'Could not read data.' : 'Veri okunamadı.', icon:'error', background:'#1e293b', color:'#fff'}); }
        } finally {
            if (parseBtn) {
                parseBtn.disabled = false;
                parseBtn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> ${isEn ? 'Extract Text' : 'Metni Süz'}`;
                parseBtn.style.opacity = '1';
            }
            if (typeof window.hideAppLoading === 'function') {
                window.hideAppLoading();
            }
        }
    }

    // Global Dışa Aktarma
    window.SmartParserPro = {
        execute: executeSmartParse,
        convertWrittenNumbers: convertWrittenNumbers,
        extractKeyValueMap: extractKeyValueMap,
        parsePrice: parsePrice,
        detectPropertyType: detectPropertyType
    };

    window.smartParse = executeSmartParse;

})(window);
