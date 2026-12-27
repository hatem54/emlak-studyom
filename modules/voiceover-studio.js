/**
 * ============================================================================
 * 🎙️ EMLAK REKLAM SESLENDİRME STÜDYOSU (AI VOICEOVER & MP3 ENGINE)
 * modules/voiceover-studio.js
 * 
 * Özellikler:
 * 1. 🌟 Nöral Ses Profilleri:
 *    - Charon Neural (HD Erkek - Karizmatik & Derin Dış Ses) [Admin]
 *    - Zephyr Neural (HD Kadın - Prestijli & Akıcı) [Admin]
 *    - Ahmet Nöral (Erkek - Radyo & Reklam Spikeri)
 *    - Emel Nöral (Kadın - Kurumsal & Doğal Tanıtım)
 *    - WaveNet Erkek (Tok Tanıtım Tonu) [Admin]
 *    - WaveNet Kadın (Spiker Tonu) [Admin]
 *    - Standart TTS (Hızlı & Kesintisiz - Sınırsız)
 * 2. 🔢 Rakamları Metne (Yazıya) Çevirme Motoru (TTS Takılmalarını Önler)
 * 3. 🔄 Formdan Yeniden Tara & Güncelle
 * 4. 🪄 AI ile Düzenle & Komut Motoru (Daha Kısa, Daha Vurucu, Lüks, Özel Komut)
 * 5. 📊 Kota Takibi ve Otomatik Fallback (Kota dolunca kesintisiz Standart motora geçiş)
 * 6. ⬇️ Doğrudan Ayrı .MP3 Dosyası Olarak İndirme
 * 7. 🛡️ Admin Yetki Koruması
 * ============================================================================
 */

(function(window) {
    'use strict';

    // Kota ve Yapılandırma Sabitleri
    const DEFAULT_MAX_QUOTA = 50; // Aylık / Dönemlik Admin Neural Kotası
    const STORAGE_KEY_QUOTA = 'emlak_neural_quota_used';
    const STORAGE_KEY_CUSTOM_TTS_KEY = 'emlak_tts_api_key';
    const getVoiceStorageKey = (baseKey) => (typeof window.getScopedStorageKey === 'function' ? window.getScopedStorageKey(baseKey) : baseKey);

    // Ses Durum Yönetimi
    const VoiceStudio = {
        audioElement: null,
        currentBlobUrl: null,
        currentAudioBlob: null,
        isPlaying: false,
        isSynthesizing: false,
        isRefining: false,

        /**
         * Sayıyı Türkçe kelimelere dönüştürür (18500000 -> on sekiz milyon beş yüz bin)
         */
        numberToTurkishWords: function(n) {
            if (isNaN(n) || n === null) return '';
            n = Math.floor(Math.abs(Number(n)));
            if (n === 0) return 'sıfır';

            const ones = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
            const tens = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
            const thousands = ['', 'bin', 'milyon', 'milyar', 'trilyon'];

            function convertTriple(num) {
                let res = '';
                const h = Math.floor(num / 100);
                const t = Math.floor((num % 100) / 10);
                const o = num % 10;
                if (h > 0) res += (h === 1 ? '' : ones[h] + ' ') + 'yüz ';
                if (t > 0) res += tens[t] + ' ';
                if (o > 0) res += ones[o] + ' ';
                return res.trim();
            }

            let result = '';
            let groupIdx = 0;
            while (n > 0) {
                const triple = n % 1000;
                if (triple > 0) {
                    let tripleStr = convertTriple(triple);
                    if (groupIdx === 1 && triple === 1) tripleStr = '';
                    const groupUnit = thousands[groupIdx] ? thousands[groupIdx] + ' ' : '';
                    result = (tripleStr ? tripleStr + ' ' : '') + groupUnit + result;
                }
                n = Math.floor(n / 1000);
                groupIdx++;
            }
            return result.trim();
        },

        /**
         * Sayıyı İngilizce kelimelere dönüştürür (1250000 -> one million two hundred fifty thousand)
         */
        numberToEnglishWords: function(n) {
            if (isNaN(n) || n === null) return '';
            n = Math.floor(Math.abs(Number(n)));
            if (n === 0) return 'zero';

            const ones = [
                '', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
                'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
                'seventeen', 'eighteen', 'nineteen'
            ];
            const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
            const scales = ['', 'thousand', 'million', 'billion', 'trillion'];

            function convertTripleEn(num) {
                let parts = [];
                const h = Math.floor(num / 100);
                const rem = num % 100;
                if (h > 0) parts.push(ones[h] + ' hundred');
                if (rem > 0) {
                    if (rem < 20) {
                        parts.push(ones[rem]);
                    } else {
                        const t = Math.floor(rem / 10);
                        const o = rem % 10;
                        parts.push(tens[t] + (o > 0 ? ' ' + ones[o] : ''));
                    }
                }
                return parts.join(' ');
            }

            let groups = [];
            let scaleIdx = 0;
            while (n > 0) {
                const triple = n % 1000;
                if (triple > 0) {
                    const tripleStr = convertTripleEn(triple);
                    const unit = scales[scaleIdx] ? ' ' + scales[scaleIdx] : '';
                    groups.unshift(tripleStr + unit);
                }
                n = Math.floor(n / 1000);
                scaleIdx++;
            }
            return groups.join(' ').trim();
        },

        /**
         * İngilizce biçimli sayıyı (1,250,000 veya 2.5) kelimelere çevirir
         */
        _expandEnglishNumericToken: function(rawNumStr) {
            const cleaned = String(rawNumStr || '').replace(/,/g, '').trim();
            if (!cleaned) return rawNumStr;
            const parts = cleaned.split('.');
            const intVal = parseInt(parts[0], 10);
            if (isNaN(intVal)) return rawNumStr;
            let out = this.numberToEnglishWords(intVal);
            if (parts.length > 1 && parts[1]) {
                const decDigits = parts[1].replace(/\D/g, '');
                if (decDigits && parseInt(decDigits, 10) > 0) {
                    const decWords = decDigits.split('').map(d => this.numberToEnglishWords(parseInt(d, 10))).join(' ');
                    out += ' point ' + decWords;
                }
            }
            return out;
        },

        /**
         * Metindeki tüm sayıları, fiyatları, m²/sq ft ve oda sayılarını aktif dile (TR / EN) göre kelimelere dönüştürür
         */
        convertNumbersToWords: function(text) {
            if (!text || typeof text !== 'string') return '';
            const self = this;
            const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());

            if (isEn) {
                // 1. Slashes and pipes -> comma pause
                text = text.replace(/\s*[\/\\]\s*/g, ', ');
                text = text.replace(/\s*\|\s*/g, ', ');

                // 2. Common English real-estate & address abbreviations
                text = text.replace(/\bSt\./g, 'Street');
                text = text.replace(/\bAve\./g, 'Avenue');
                text = text.replace(/\bBlvd\./g, 'Boulevard');
                text = text.replace(/\bRd\./g, 'Road');
                text = text.replace(/\bApt\./g, 'Apartment');
                text = text.replace(/\b(No|no)\.?\s*(\d+)/g, function(m, p1, p2) {
                    return 'number ' + self.numberToEnglishWords(parseInt(p2, 10));
                });

                // 3. Prefix shorthand currencies ($1.5M, €850K, £2.4M)
                text = text.replace(/(\$|€|£)\s*(\d+(?:\.\d+)?)\s*(M|K|million|billion)\b/gi, function(m, sym, numStr, unit) {
                    const uLow = unit.toLowerCase();
                    const scaleWord = (uLow === 'billion') ? 'billion' : ((uLow === 'm' || uLow === 'million') ? 'million' : 'thousand');
                    const currWord = sym === '$' ? 'dollars' : (sym === '€' ? 'euros' : 'pounds');
                    return self._expandEnglishNumericToken(numStr) + ' ' + scaleWord + ' ' + currWord;
                });

                // 4. Prefix exact currencies ($1,250,000, €850,000, £650,000)
                text = text.replace(/(\$|€|£)\s*([\d,]+(?:\.\d+)?)/g, function(m, sym, numStr) {
                    const currWord = sym === '$' ? 'dollars' : (sym === '€' ? 'euros' : 'pounds');
                    return self._expandEnglishNumericToken(numStr) + ' ' + currWord;
                });

                // 5. Suffix currencies (1,250,000 USD, 850,000 EUR, 650,000 GBP, 18,500,000 TL)
                text = text.replace(/([\d,]+(?:\.\d+)?)\s*(USD|dollars?|EUR|euros?|GBP|pounds?|AED|dirhams?|TL|₺)/gi, function(m, numStr, curr) {
                    const c = curr.toLowerCase();
                    let currWord = 'dollars';
                    if (c === 'eur' || c.startsWith('euro')) currWord = 'euros';
                    else if (c === 'gbp' || c.startsWith('pound')) currWord = 'pounds';
                    else if (c === 'aed' || c.startsWith('dirham')) currWord = 'dirhams';
                    else if (c === 'tl' || c === '₺') currWord = 'Turkish lira';
                    return self._expandEnglishNumericToken(numStr) + ' ' + currWord;
                });

                // 6. Area units: sq ft -> square feet, m² -> square meters, acres
                text = text.replace(/([\d,]+(?:\.\d+)?)\s*(sq\.?\s*ft\.?|sqft)/gi, function(m, numStr) {
                    return self._expandEnglishNumericToken(numStr) + ' square feet';
                });
                text = text.replace(/([\d,]+(?:\.\d+)?)\s*(m²|m2|sqm|sq\.?\s*m\b)/gi, function(m, numStr) {
                    return self._expandEnglishNumericToken(numStr) + ' square meters';
                });
                text = text.replace(/([\d,]+(?:\.\d+)?)\s*(acres?)\b/gi, function(m, numStr, unit) {
                    return self._expandEnglishNumericToken(numStr) + ' ' + unit.toLowerCase();
                });

                // 7. Room formats: 3+1, 3BR, 2BA
                text = text.replace(/(\d+)\s*\+\s*(\d+)/g, function(m, r1, r2) {
                    return self.numberToEnglishWords(parseInt(r1, 10)) + ' plus ' + self.numberToEnglishWords(parseInt(r2, 10));
                });
                text = text.replace(/\b(\d+)\s*(?:BR|BD)\b/gi, function(m, r) {
                    return self.numberToEnglishWords(parseInt(r, 10)) + ' bedroom';
                });
                text = text.replace(/\b(\d+(?:\.5)?)\s*BA\b/gi, function(m, b) {
                    return self._expandEnglishNumericToken(b) + ' bathroom';
                });

                // 8. Block / Parcel / Lot
                text = text.replace(/\b(Block|Parcel|Lot)\s*[:#]?\s*(\d+)\b/gi, function(m, lbl, num) {
                    return lbl.toLowerCase() + ' ' + self.numberToEnglishWords(parseInt(num, 10));
                });

                // 9. Remaining standalone numbers (including comma-grouped or decimal numbers)
                text = text.replace(/\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b|\b\d+(?:\.\d+)?\b/g, function(match) {
                    return self._expandEnglishNumericToken(match);
                });

                text = text.replace(/!+/g, '.');
                text = text.replace(/,\s*,+/g, ', ');
                text = text.replace(/\.\s*\.+/g, '. ');
                text = text.replace(/,\s*\./g, '. ');
                text = text.replace(/\s+/g, ' ').trim();
                return text;
            }

            // 1. Slaşları, taksimleri ve dik çizgileri doğal virgüle çevir (TTS 'bölü' demesin)
            text = text.replace(/\s*[\/\\]\s*/g, ', ');
            text = text.replace(/\s*\|\s*/g, ', ');

            // 2. Emlak ve Adres Kısaltmalarını Doğal Konuşma Dilinde Aç
            text = text.replace(/\b(Mah|mah|Mh|mh)\b\.?/gi, 'Mahallesi');
            text = text.replace(/\b(Cad|cad|Cd|cd)\b\.?/gi, 'Caddesi');
            text = text.replace(/\b(Sok|sok|Sk|sk)\b\.?/gi, 'Sokağı');
            text = text.replace(/\b(Bul|bul|Blv|blv)\b\.?/gi, 'Bulvarı');
            text = text.replace(/\b(Apt|apt)\b\.?/gi, 'Apartmanı');
            text = text.replace(/\b(Sit|sit)\b\.?/gi, 'Sitesi');
            text = text.replace(/\b(vb|v\.b)\b\.?/gi, 've benzeri');
            text = text.replace(/\b(vs|v\.s)\b\.?/gi, 've saire');
            text = text.replace(/\b(No|no|Nu|nu)\b\.?\s*(\d+)/gi, function(m, p1, p2) {
                return 'numara ' + self.numberToTurkishWords(parseInt(p2));
            });

            // 3. Oda formatı: 3+1, 4+2, 1+1, 2+1, 5+1
            text = text.replace(/(\d+)\s*\+\s*(\d+)/g, function(match, r1, r2) {
                const ones = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
                const w1 = ones[parseInt(r1)] || self.numberToTurkishWords(parseInt(r1));
                const w2 = ones[parseInt(r2)] || self.numberToTurkishWords(parseInt(r2));
                return w1 + ' artı ' + w2;
            });

            // 4. Metrekare: '145 m²', '1.250 m2', '500m²'
            text = text.replace(/([\d\.\,]+)\s*(m²|m2|metrekare)/gi, function(match, numStr) {
                const _parts = String(numStr).split(',');
                const cleanNum = parseInt(_parts[0].replace(/\./g, ''));
                const _decDigits = (_parts[1] || '').replace(/\D/g, '');
                const _dec = (_decDigits && parseInt(_decDigits) > 0) ? (' virgül ' + self.numberToTurkishWords(parseInt(_decDigits))) : '';
                if (!isNaN(cleanNum)) {
                    return self.numberToTurkishWords(cleanNum) + _dec + ' metrekare';
                }
                return match;
            });

            // 5. Fiyat: '18.500.000 TL', '9.250.000 ₺'
            text = text.replace(/([\d\.\,]+)\s*(TL|tl|₺|lira|Türk Lirası)/gi, function(match, numStr) {
                const _parts = String(numStr).split(',');
                const cleanNum = parseInt(_parts[0].replace(/\./g, ''));
                const _decDigits = (_parts[1] || '').replace(/\D/g, '');
                const _dec = (_decDigits && parseInt(_decDigits) > 0) ? (' virgül ' + self.numberToTurkishWords(parseInt(_decDigits))) : '';
                if (!isNaN(cleanNum)) {
                    return self.numberToTurkishWords(cleanNum) + _dec + ' Türk lirası';
                }
                return match;
            });

            // 6. Ada / Parsel: 'Ada: 101', 'Parsel: 91'
            text = text.replace(/(Ada|ada)\s*[:\s]\s*(\d+)/gi, function(match, label, num) {
                return self.numberToTurkishWords(parseInt(num)) + ' ada';
            });
            text = text.replace(/(Parsel|parsel)\s*[:\s]\s*(\d+)/gi, function(match, label, num) {
                return self.numberToTurkishWords(parseInt(num)) + ' parsel';
            });

            // 7. Bağımsız diğer sayılar (örn: '5 katlı', '2026')
            text = text.replace(/\b(\d+)\b/g, function(match, num) {
                const n = parseInt(num);
                return isNaN(n) ? match : self.numberToTurkishWords(n);
            });

            // 8. Gereksiz ünlemleri doğal sakin tonlama için noktaya çevir
            text = text.replace(/!+/g, '.');

            // 9. Noktalama ve boşluk düzeni
            text = text.replace(/,\s*,+/g, ', ');
            text = text.replace(/\.\s*\.+/g, '. ');
            text = text.replace(/,\s*\./g, '. ');
            text = text.replace(/\s+/g, ' ').trim();

            return text;
        },

        /**
         * Kullanıcının Yönetici (Admin) olup olmadığını doğrular
         */
        isAdmin: function() {
            try {
                if (window.IS_ADMIN === true) return true;
                if (window.currentUser && window.currentUser.role === 'admin') return true;
                if (window.supabaseUser && window.supabaseUser.role === 'admin') return true;
            } catch (e) {
                console.warn('[VoiceStudio] Admin kontrol hatası:', e);
            }
            return false;
        },

        /**
         * Kalan Neural kota miktarını getirir
         */
        getQuotaStatus: function() {
            const used = parseInt(localStorage.getItem(getVoiceStorageKey(STORAGE_KEY_QUOTA)) || '0', 10);
            const remaining = Math.max(0, DEFAULT_MAX_QUOTA - used);
            return {
                used: used,
                total: DEFAULT_MAX_QUOTA,
                remaining: remaining,
                isFull: remaining <= 0
            };
        },

        /**
         * Neural seslendirme yapıldığında kotayı 1 artırır
         */
        consumeQuota: function() {
            const quotaKey = getVoiceStorageKey(STORAGE_KEY_QUOTA);
            const current = parseInt(localStorage.getItem(quotaKey) || '0', 10);
            localStorage.setItem(quotaKey, (current + 1).toString());
            this.updateQuotaUI();
        },

        /**
         * Arayüzdeki kota rozetini ve sayacını günceller
         */
        updateQuotaUI: function() {
            const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());
            const quotaBadge = document.getElementById('voiceQuotaDisplay');
            const quota = this.getQuotaStatus();
            if (quotaBadge) {
                if (this.isAdmin()) {
                    const isLow = quota.remaining <= 5;
                    const isLight = document.body && document.body.getAttribute('data-theme') === 'light';
                    const numColor = isLow ? '#dc2626' : (isLight ? '#047857' : '#34d399');
                    quotaBadge.innerHTML = isEn
                        ? `🛡️ Admin (Neural) • Quota: <strong class="voice-quota-val" style="color:${numColor}; font-weight:800;">${quota.remaining}/${quota.total}</strong>`
                        : `🛡️ Admin (Nöral) • Kalan Kota: <strong class="voice-quota-val" style="color:${numColor}; font-weight:800;">${quota.remaining}/${quota.total}</strong>`;
                } else {
                    quotaBadge.innerHTML = `<span class="voice-quota-free">${isEn ? '⚡ Fast & Free Voiceover' : '⚡ Hızlı & Ücretsiz Seslendirme'}</span>`;
                }
            }
        },

        /**
         * Google Cloud TTS API için geçerli anahtarı tespit eder
         */
        getGoogleApiKey: function() {
            if (typeof window.getGeminiApiKey === 'function') {
                const gKey = window.getGeminiApiKey();
                if (gKey && gKey.trim()) return gKey.trim();
            }
            const customKey = localStorage.getItem(getVoiceStorageKey(STORAGE_KEY_CUSTOM_TTS_KEY));
            if (customKey && customKey.trim()) return customKey.trim();
            // 🛡️ Güvenlik: Sayfa kaynağında herkese açık duran harita anahtarına (GOOGLE_MAPS_3D_KEY) ASLA düşülmez.
            // Aksi halde o anahtarda TTS izni açık kalmak zorunda kalır ve kopyalanıp faturaya yazdırılabilir.
            // Anahtar yoksa synthesizeGoogleNeural hata verir ve akış otomatik olarak Standart TTS motoruna geçer.
            return '';
        },

        /**
         * Google Cloud Text-to-Speech API üzerinden Neural ses üretir
         */
        synthesizeGoogleNeural: async function(text, voiceType, speed) {
            const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());
            const apiKey = this.getGoogleApiKey();
            if (!apiKey) {
                throw new Error(isEn ? 'Google Cloud API key not found.' : 'Google Cloud API anahtarı bulunamadı.');
            }

            const langCode = isEn ? 'en-US' : 'tr-TR';
            let googleVoiceName = isEn ? 'en-US-Standard-D' : 'tr-TR-Standard-B';

            if (isEn) {
                if (voiceType === 'charon_neural') {
                    googleVoiceName = 'en-US-Chirp3-HD-Charon';
                } else if (voiceType === 'zephyr_neural') {
                    googleVoiceName = 'en-US-Chirp3-HD-Zephyr';
                } else if (voiceType === 'ahmet_neural') {
                    googleVoiceName = this.isAdmin() ? 'en-US-Chirp3-HD-Achird' : 'en-US-Standard-D';
                } else if (voiceType === 'emel_neural') {
                    googleVoiceName = this.isAdmin() ? 'en-US-Chirp3-HD-Aoede' : 'en-US-Standard-F';
                } else if (voiceType === 'wavenet_male') {
                    googleVoiceName = 'en-US-Wavenet-D';
                } else if (voiceType === 'wavenet_female') {
                    googleVoiceName = 'en-US-Wavenet-F';
                } else if (voiceType === 'free_tts') {
                    googleVoiceName = 'en-US-Standard-C';
                }
            } else {
                // Google Cloud Güncel Türkçe Nöral ve Stüdyo Sesleri (Chirp3-HD & Wavenet & Standard)
                if (voiceType === 'charon_neural') {
                    googleVoiceName = 'tr-TR-Chirp3-HD-Charon';
                } else if (voiceType === 'zephyr_neural') {
                    googleVoiceName = 'tr-TR-Chirp3-HD-Zephyr';
                } else if (voiceType === 'ahmet_neural') {
                    googleVoiceName = this.isAdmin() ? 'tr-TR-Chirp3-HD-Achird' : 'tr-TR-Standard-B';
                } else if (voiceType === 'emel_neural') {
                    googleVoiceName = this.isAdmin() ? 'tr-TR-Chirp3-HD-Aoede' : 'tr-TR-Standard-C';
                } else if (voiceType === 'wavenet_male') {
                    googleVoiceName = 'tr-TR-Wavenet-B';
                } else if (voiceType === 'wavenet_female') {
                    googleVoiceName = 'tr-TR-Wavenet-C';
                } else if (voiceType === 'free_tts') {
                    googleVoiceName = 'tr-TR-Standard-A';
                }
            }

            const speakingRate = parseFloat(speed) || 1.05;
            const url = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${apiKey}`;
            const payload = {
                input: { text: text },
                voice: {
                    languageCode: langCode,
                    name: googleVoiceName
                },
                audioConfig: {
                    audioEncoding: 'MP3',
                    speakingRate: speakingRate,
                    pitch: 0.0
                }
            };

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 12000);

            try {
                const response = await fetch(url, {
                    method: 'POST',
                    signal: controller.signal,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                clearTimeout(timeoutId);

                if (!response.ok) {
                    const errData = await response.json().catch(() => ({}));
                    const errMsg = errData.error?.message || `HTTP ${response.status}`;
                    throw new Error(`Google Neural TTS Hatası: ${errMsg}`);
                }

                const data = await response.json();
                if (!data.audioContent) {
                    throw new Error('Google TTS geçerli ses verisi döndürmedi.');
                }

                const binaryString = atob(data.audioContent);
                const len = binaryString.length;
                const bytes = new Uint8Array(len);
                for (let i = 0; i < len; i++) {
                    bytes[i] = binaryString.charCodeAt(i);
                }

                const blob = new Blob([bytes], { type: 'audio/mp3' });
                return {
                    blob: blob,
                    url: URL.createObjectURL(blob),
                    engine: 'Google Neural (' + googleVoiceName.replace(/^(tr-TR|en-US)-/, '') + ')'
                };
            } catch (fetchErr) {
                clearTimeout(timeoutId);
                throw fetchErr;
            }
        },

        /**
         * Ücretsiz TTS Motoru (Yerel Web Speech API + Bulut akış)
         */
        synthesizeFreeTTS: async function(text, speed) {
            const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());
            const tl = isEn ? 'en' : 'tr';
            const cleanSnippet = encodeURIComponent(text.slice(0, 250));
            const streamUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${cleanSnippet}`;

            // 1. Tarayıcı Yerel Web Speech API (En hızlı, 0 gecikme, internet bağımsız)
            if ('speechSynthesis' in window) {
                return {
                    isSpeechSynthesis: true,
                    text: text,
                    rate: parseFloat(speed) || 1.05,
                    streamUrl: streamUrl,
                    engine: isEn ? 'Standard English Voice Engine' : 'Standart Türkçe Ses Motoru'
                };
            }

            // 2. Bulut Audio Akışı
            const audio = new Audio(streamUrl);
            return {
                streamUrl: streamUrl,
                url: streamUrl,
                audioElement: audio,
                engine: isEn ? 'Standard Cloud TTS' : 'Standart Bulut TTS'
            };
        },

        /**
         * Ana Seslendirme İşlevi (Rakamları Yazıya Çevir -> Neural -> Kota Kontrolü -> Fallback)
         */
        generateVoiceover: async function() {
            if (this.isSynthesizing) return;
            const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());

            const area = document.getElementById('aiText');
            let text = area ? area.value.trim() : (window.smartVoiceoverScript || '');
            if (!text) {
                alert(isEn ? 'Please enter or paste the promotional script to voice over.' : 'Lütfen seslendirilecek reklam metnini yazın veya yapıştırın.');
                return;
            }

            // 1. RAKAMLARI AKTİF DİLDE KELİMELERLE DEĞİŞTİR
            text = this.convertNumbersToWords(text);
            if (area) area.value = text;
            window.smartVoiceoverScript = text;

            // 2. Temizlik: Emojileri ve gereksiz parantez içi etiketleri konuşma için sadeleştir
            const cleanSpeechText = text
                .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
                .replace(/#[a-zA-Z0-9_çğıöşüÇĞİÖŞÜ]+/g, '')
                .replace(/\(.*?\)/g, '')
                .replace(/\s+/g, ' ')
                .trim();

            const voiceSelect = document.getElementById('voiceEngineSelect');
            const selectedVoice = voiceSelect ? voiceSelect.value : 'charon_neural';
            const speedSelect = document.getElementById('voiceSpeedSelect');
            const selectedSpeed = speedSelect ? speedSelect.value : '1.05';

            const playBtn = document.getElementById('btnVoiceoverPlay');
            const stopBtn = document.getElementById('btnVoiceoverStop');
            const downloadBtn = document.getElementById('btnVoiceoverDownload');
            const statusIndicator = document.getElementById('voiceStudioStatus');

            this.isSynthesizing = true;
            if (playBtn) {
                playBtn.disabled = true;
                playBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> ${isEn ? 'Synthesizing...' : 'Ses Sentezleniyor...'}`;
            }
            if (statusIndicator) {
                statusIndicator.style.display = 'block';
                statusIndicator.innerHTML = `<span style="color:#38bdf8;"><i class="fa-solid fa-wand-magic-sparkles fa-spin"></i> ${isEn ? 'Generating AI real estate voiceover...' : 'Yapay zeka emlak reklamı seslendiriliyor...'}</span>`;
            }

            let result = null;
            let usedEngine = '';

            const quota = this.getQuotaStatus();
            const isUserAdmin = this.isAdmin();
            const isHdVoice = (selectedVoice === 'charon_neural' || selectedVoice === 'zephyr_neural');
            const isNeuralVoice = selectedVoice !== 'free_tts';

            try {
                // HD sesler Admin korumalıdır
                if (isHdVoice && !isUserAdmin) {
                    if (statusIndicator) {
                        statusIndicator.innerHTML = `<span style="color:#f59e0b;">${isEn ? 'ℹ️ HD Neural voices require Admin access. Playing with Standard TTS...' : 'ℹ️ HD Nöral sesler Admin onaylıdır. Standart motor ile seslendiriliyor...'}</span>`;
                    }
                    result = await this.synthesizeFreeTTS(cleanSpeechText, selectedSpeed);
                    usedEngine = isEn ? 'Standard TTS Engine' : 'Standart TTS Motoru';
                } else if (isNeuralVoice) {
                    if (isHdVoice && quota.isFull) {
                        if (statusIndicator) {
                            statusIndicator.innerHTML = `<span style="color:#f59e0b;">${isEn ? '⚠️ Neural quota reached! Switched seamlessly to Standard TTS.' : '⚠️ Nöral kota limiti aşıldı! Kesinti olmaması için Standart TTS motoruna aktarıldı.'}</span>`;
                        }
                        result = await this.synthesizeFreeTTS(cleanSpeechText, selectedSpeed);
                        usedEngine = isEn ? 'Standard TTS' : 'Standart TTS (Kota Aşımı Fallback)';
                    } else {
                        try {
                            result = await this.synthesizeGoogleNeural(cleanSpeechText, selectedVoice, selectedSpeed);
                            if (isHdVoice) this.consumeQuota();
                            usedEngine = result.engine;
                        } catch (neuralErr) {
                            console.warn('[VoiceStudio] Nöral API hatası, fallback yapılıyor:', neuralErr);
                            if (statusIndicator) {
                                statusIndicator.innerHTML = isEn
                                    ? `<span style="color:#f59e0b;">⚠️ Neural API notice (${neuralErr.message || 'connection'}). Switching to Standard TTS...</span>`
                                    : `<span style="color:#f59e0b;">⚠️ Nöral API uyarısı (${neuralErr.message || 'bağlantı'}). Standart TTS motoruna aktarılıyor...</span>`;
                            }
                            result = await this.synthesizeFreeTTS(cleanSpeechText, selectedSpeed);
                            usedEngine = isEn ? 'Standard TTS' : 'Standart TTS (API Fallback)';
                        }
                    }
                } else {
                    // Standart TTS
                    result = await this.synthesizeFreeTTS(cleanSpeechText, selectedSpeed);
                    usedEngine = isEn ? 'Standard TTS' : 'Standart TTS';
                }

                await this.handleAudioReady(result, usedEngine, cleanSpeechText, selectedSpeed);

            } catch (err) {
                console.error('[VoiceStudio] Seslendirme genel hatası:', err);
                alert((isEn ? 'An error occurred while generating voiceover:\n' : 'Seslendirme oluşturulurken bir hata oluştu:\n') + err.message);
                if (statusIndicator) {
                    statusIndicator.innerHTML = `<span style="color:#ef4444;">❌ ${isEn ? 'Error' : 'Hata'}: ${err.message}</span>`;
                }
            } finally {
                this.isSynthesizing = false;
                if (playBtn) {
                    playBtn.disabled = false;
                    playBtn.innerHTML = `<i class="fa-solid fa-play" style="color:#10b981;"></i> ${isEn ? 'Voiceover' : 'Seslendir'}`;
                }
            }
        },

        /**
         * Başarıyla üretilen sesi DOM oynatıcısına ve indirme butonuna bağlar
         */
        handleAudioReady: async function(result, engineLabel, text, speed) {
            const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());
            const player = document.getElementById('voiceoverAudioPlayer');
            const stopBtn = document.getElementById('btnVoiceoverStop');
            const downloadBtn = document.getElementById('btnVoiceoverDownload');
            const statusIndicator = document.getElementById('voiceStudioStatus');

            this.stopPlayback();

            if (result.blob) {
                this.currentAudioBlob = result.blob;
                if (this.currentBlobUrl) {
                    URL.revokeObjectURL(this.currentBlobUrl);
                }
                this.currentBlobUrl = URL.createObjectURL(result.blob);

                if (player) {
                    player.src = this.currentBlobUrl;
                    player.style.display = 'block';
                    player.play().catch(e => console.warn('Otomatik oynatma engellendi:', e));
                }

                if (downloadBtn) {
                    downloadBtn.disabled = false;
                    downloadBtn.classList.remove('disabled');
                    downloadBtn.style.opacity = '1';
                    downloadBtn.style.cursor = 'pointer';
                    downloadBtn.setAttribute('title', isEn ? 'Download Voiceover as MP3' : 'Seslendirmeyi MP3 Olarak İndir');
                }

                if (statusIndicator) {
                    statusIndicator.innerHTML = `
                        <span style="color:#10b981;">
                            <i class="fa-solid fa-circle-check"></i> ${isEn ? `Voiceover ready (${engineLabel}). Ready to download MP3.` : `Seslendirme hazır (${engineLabel}). MP3 olarak indirebilirsiniz.`}
                        </span>
                    `;
                }
            } else if (result.streamUrl && !result.isSpeechSynthesis) {
                if (player) {
                    player.src = result.streamUrl;
                    player.style.display = 'block';
                    player.play().catch(e => console.warn('Stream oynatma engellendi:', e));
                }

                fetch(result.streamUrl)
                    .then(r => r.blob())
                    .then(blob => {
                        this.currentAudioBlob = blob;
                        if (downloadBtn) {
                            downloadBtn.disabled = false;
                            downloadBtn.style.opacity = '1';
                            downloadBtn.style.cursor = 'pointer';
                        }
                    })
                    .catch(() => {
                        this.currentAudioBlob = null;
                        this.currentBlobUrl = result.streamUrl;
                        if (downloadBtn) {
                            downloadBtn.disabled = false;
                            downloadBtn.style.opacity = '1';
                        }
                    });

                if (statusIndicator) {
                    statusIndicator.innerHTML = `
                        <span style="color:#10b981;">
                            <i class="fa-solid fa-circle-check"></i> ${isEn ? `Voiceover ready (${engineLabel}).` : `Seslendirme hazır (${engineLabel}).`}
                        </span>
                    `;
                }
            } else if (result.isSpeechSynthesis) {
                const self = this;
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = isEn ? 'en-US' : 'tr-TR';
                utterance.rate = parseFloat(speed) || 1.05;
                
                const voices = window.speechSynthesis.getVoices();
                if (isEn) {
                    const enVoice = voices.find(v => v.lang && /^en[-_](us|gb)/i.test(v.lang) && /natural|neural|google|microsoft|samantha|daniel/i.test(v.name || ''))
                        || voices.find(v => v.lang && /^en[-_](us|gb)/i.test(v.lang))
                        || voices.find(v => v.lang && v.lang.toLowerCase().startsWith('en'));
                    if (enVoice) {
                        utterance.voice = enVoice;
                        utterance.lang = enVoice.lang || 'en-US';
                    }
                } else {
                    const trVoice = voices.find(v => v.lang && v.lang.toLowerCase().includes('tr'));
                    if (trVoice) utterance.voice = trVoice;
                }

                utterance.onend = () => {
                    self.stopPlayback();
                };
                utterance.onerror = (e) => {
                    console.warn('[VoiceStudio] Konuşma hatası:', e);
                    self.stopPlayback();
                };

                window.speechSynthesis.speak(utterance);

                if (player) {
                    player.style.display = 'none';
                }

                this.currentAudioBlob = null;
                // Tarayıcı yerel sesi dosyaya kaydedilemez: indir butonu bozuk sayfa açmasın, pasif kalsın
                this.currentBlobUrl = null;

                if (downloadBtn) {
                    downloadBtn.disabled = true;
                    downloadBtn.classList.add('disabled');
                    downloadBtn.style.opacity = '0.5';
                    downloadBtn.style.cursor = 'not-allowed';
                    downloadBtn.setAttribute('title', isEn ? 'MP3 download is not available in browser speech mode' : 'Standart ses motorunda MP3 indirme desteklenmez');
                }

                if (statusIndicator) {
                    statusIndicator.innerHTML = `
                        <span style="color:#10b981;">
                            <i class="fa-solid fa-circle-check"></i> ${isEn ? `Playing voiceover (${engineLabel}).` : `Seslendirme çalınıyor (${engineLabel}).`}
                        </span>
                    `;
                }
            }

            if (stopBtn) stopBtn.style.display = 'inline-flex';
            this.isPlaying = true;
        },

        /**
         * Ses oynatmayı anında durdurur
         */
        stopPlayback: function() {
            const player = document.getElementById('voiceoverAudioPlayer');
            if (player) {
                player.pause();
                player.currentTime = 0;
            }
            if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
            }
            const stopBtn = document.getElementById('btnVoiceoverStop');
            if (stopBtn) stopBtn.style.display = 'none';
            this.isPlaying = false;
        },

        /**
         * Üretilen sesi bilgisayara/telefona .MP3 formatında indirir
         */
        downloadMP3: function() {
            if (this.currentAudioBlob) {
                const a = document.createElement('a');
                const dlUrl = URL.createObjectURL(this.currentAudioBlob);
                a.href = dlUrl;
                a.download = `emlak-reklam-seslendirme-${Date.now()}.mp3`;
                document.body.appendChild(a);
                a.click();
                setTimeout(() => {
                    if (a.parentNode) document.body.removeChild(a);
                    URL.revokeObjectURL(dlUrl);
                }, 2500);
            } else if (this.currentBlobUrl) {
                const a = document.createElement('a');
                a.href = this.currentBlobUrl;
                a.target = '_blank';
                a.download = `emlak-reklam-seslendirme-${Date.now()}.mp3`;
                document.body.appendChild(a);
                a.click();
                setTimeout(() => {
                    document.body.removeChild(a);
                }, 100);
            } else {
                const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());
                alert(isEn ? 'Please click "Voiceover" first to generate the audio.' : 'Önce "Seslendir" butonuna basarak seslendirmeyi üretmelisiniz.');
            }
        },

        /**
         * Formdaki güncel verileri yeniden tarar ve seslendirme metnini günceller
         */
        rescanFormAndRegenerate: function() {
            const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());
            const freshData = {
                title: document.getElementById('titleInput')?.value || document.getElementById('canvaTitle')?.value || document.getElementById('statusInput')?.value || document.getElementById('elBadge')?.textContent?.trim() || '',
                price: document.getElementById('priceInput')?.value || document.getElementById('elPrice')?.textContent?.trim() || '',
                size: document.getElementById('sizeInput')?.value || document.getElementById('f_m2')?.value || document.getElementById('f_brut')?.value || document.getElementById('c_size')?.value || document.getElementById('araziSizeInput')?.value || document.getElementById('c_araziSize')?.value || '',
                rooms: document.getElementById('roomsInput')?.value || document.getElementById('f_oda')?.value || document.getElementById('c_rooms')?.value || '',
                imar: document.getElementById('imarInput')?.value || document.getElementById('f_imar')?.value || document.getElementById('c_imar')?.value || '',
                tapu: document.getElementById('tapuInput')?.value || document.getElementById('c_tapu')?.value || '',
                location: document.getElementById('locationInput')?.value || document.getElementById('f_konum')?.value || document.getElementById('locSelect')?.value || '',
                ada: document.getElementById('f_ada')?.value || document.getElementById('adaInput')?.value || ((document.getElementById('c_adaParsel')?.value || document.getElementById('adaParselInput')?.value || '').split(/[\/,|]/)[0] || '').replace(/\D+/g, '') || '',
                parsel: document.getElementById('f_parsel')?.value || document.getElementById('parselInput')?.value || ((document.getElementById('c_adaParsel')?.value || document.getElementById('adaParselInput')?.value || '').split(/[\/,|]/)[1] || '').replace(/\D+/g, '') || '',
                desc: document.getElementById('descInput')?.value || ''
            };

            if (isEn) {
                const rawLow = (freshData.desc + ' ' + freshData.title + ' ' + freshData.imar).toLowerCase();
                const isLand = /\b(land|lot|parcel|plot|farmland|acre|arsa|tarla)\b/i.test(rawLow) || Boolean(freshData.ada || freshData.parsel);
                const loc = (freshData.location || 'a prime sought-after location').replace(/\s*[\/\\|]\s*/g, ', ').trim();
                let enScript = '';
                if (isLand) {
                    enScript = `An exceptional land investment opportunity is now on the market in ${loc}. `;
                    enScript += `Positioned near major roads in a high-growth corridor, `;
                    if (freshData.size) enScript += `this parcel spans ${freshData.size}, `;
                    if (freshData.imar) enScript += `featuring ${freshData.imar} zoning ready for your vision. `;
                    else enScript += `offering outstanding long-term appreciation potential. `;
                    if (freshData.tapu) enScript += `Offered with ${freshData.tapu} ownership. `;
                    if (freshData.price) enScript += `Listed at ${freshData.price}. `;
                    enScript += `Contact us today to book a private site tour and full presentation.`;
                } else {
                    enScript = `Welcome to refined, comfortable living in ${loc}. `;
                    enScript += `Ideally located close to transit links and daily amenities, `;
                    if (freshData.rooms) enScript += `this property offers a bright ${freshData.rooms} layout, `;
                    if (freshData.size) enScript += `with ${freshData.size} of generous living space, `;
                    enScript += `combining modern design with lasting comfort. `;
                    if (freshData.tapu) enScript += `Available with ${freshData.tapu} title. `;
                    if (freshData.price) enScript += `Offered at ${freshData.price}. `;
                    enScript += `Reach out today to schedule your private viewing.`;
                }
                const converted = this.convertNumbersToWords(enScript);
                const area = document.getElementById('aiText');
                if (area) area.value = converted;
                window.smartVoiceoverScript = converted;
                const ind = document.getElementById('autosave-indicator');
                if (ind) {
                    ind.innerHTML = '🔄 Form fields rescanned and voiceover script updated!';
                    ind.style.opacity = '1';
                    setTimeout(() => { ind.style.opacity = '0'; }, 2500);
                }
                return;
            }

            if (typeof window.generateSmartVoiceoverScript === 'function') {
                const newText = window.generateSmartVoiceoverScript(freshData, true);
                const area = document.getElementById('aiText');
                if (area) {
                    area.value = newText;
                    window.smartVoiceoverScript = newText;
                }

                let ind = document.getElementById('autosave-indicator');
                if (ind) {
                    ind.innerHTML = '🔄 Form verileri yeniden tarandı ve seslendirme metni güncellendi!';
                    ind.style.opacity = '1';
                    setTimeout(() => { ind.style.opacity = '0'; }, 2500);
                }
            }
        },

        /**
         * AI ile Seslendirme Metnini Yeniden Düzenler / Komut İşler
         */
        refineVoiceoverWithAI: async function(instruction) {
            if (this.isRefining) return;
            const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());

            const area = document.getElementById('aiText');
            let currentText = area ? area.value.trim() : (window.smartVoiceoverScript || '');
            if (!currentText) {
                alert(isEn
                    ? 'No voiceover script found to refine. Please click "Extract Text" or "Rescan" first.'
                    : 'Düzenlenecek bir seslendirme metni bulunamadı. Lütfen önce "Metni Süz" veya "Yeniden Tara" butonunu kullanın.');
                return;
            }

            const promptInput = document.getElementById('voiceCustomPromptInput');
            let finalInstruction = instruction;
            if (!finalInstruction && promptInput) {
                finalInstruction = promptInput.value.trim();
            }
            if (!finalInstruction) {
                finalInstruction = isEn
                    ? 'Rewrite in a smoother, more persuasive and engaging real-estate tone'
                    : 'Daha akıcı, etkileyici ve samimi bir dille yeniden yaz';
            }

            const statusIndicator = document.getElementById('voiceStudioStatus');
            const self = this;
            this.isRefining = true;

            if (statusIndicator) {
                statusIndicator.style.display = 'block';
                statusIndicator.innerHTML = `<span style="color:#a855f7;"><i class="fa-solid fa-wand-magic-sparkles fa-spin"></i> ${isEn ? 'Processing AI Command' : 'AI Komutu İşleniyor'}: "${finalInstruction}"...</span>`;
            }

            try {
                const apiKey = (typeof window.getGeminiApiKey === 'function') ? window.getGeminiApiKey() : '';
                const aiPrompt = isEn
                    ? `You are a professional real estate commercial copywriter and voiceover narrator.
REWRITE the following real estate voiceover script in English according to this instruction: "${finalInstruction}".

STRICT RULES:
1. Keep it suitable for a property promo video or Instagram Reels/TikTok voiceover, around 40-55 seconds (70-110 words), in a polished, engaging, persuasive English tone.
2. DO NOT USE ANY DIGITS (0-9)! Write out ALL numbers, bedroom counts, prices, and square footage / square meters in English WORDS! (e.g., instead of "$1,250,000" write "one million two hundred fifty thousand dollars", instead of "2,400 sq ft" write "two thousand four hundred square feet", instead of "3 Bed" write "three bedroom").
3. Return ONLY the spoken voiceover script. Do not add quotation marks, titles, or explanatory notes.

Current Script:
${currentText}`
                    : `Sen profesyonel bir emlak reklam yazarı ve spikerisin.
Aşağıdaki Türkçe emlak reklam seslendirme metnini şu yönergeye göre YENİDEN YAZ: "${finalInstruction}".

ÖNEMLİ KURALLAR:
1. Reklam filmi veya Instagram Reels/TikTok dış sesi için uygun, yaklaşık 40-55 saniye (70-110 kelime) uzunluğunda, sürükleyici ve profesyonel bir ton kullan.
2. KESİNLİKLE RAKAM (0-9) KULLANMA! Metindeki tüm sayıları, oda sayılarını, fiyatları ve metrekareleri tamamen Türkçe YAZIYLA yaz! (Örn: 3+1 yerine "üç artı bir", 18.500.000 TL yerine "on sekiz milyon beş yüz bin Türk lirası", 145 m² yerine "yüz kırk beş metrekare").
3. SADECE ve SADECE seslendirilecek metni döndür. Tırnak işareti, başlık veya açıklayıcı not ekleme.

Mevcut Metin:
${currentText}`;

                let refinedText = '';
                if (apiKey) {
                    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
                    const res = await fetch(url, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: aiPrompt }] }],
                            generationConfig: { temperature: 0.4, maxOutputTokens: 600 }
                        })
                    });

                    const data = await res.json();
                    refinedText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
                } else {
                    try {
                        const wRes = await fetch('https://small-lab-3110.emlakstudyomtr.workers.dev', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'X-Emlak-Client': 'emlak-studiom-v7'
                            },
                            body: JSON.stringify({ prompt: aiPrompt, text: aiPrompt, lang: isEn ? 'en' : 'tr', action: 'chat' })
                        });
                        const wData = await wRes.json();
                        if (wData && wData.success && wData.data) {
                            refinedText = wData.data.reply || (typeof wData.data.description === 'string' && !wData.data.description.startsWith('{') ? wData.data.description : '');
                        }
                    } catch (_) {}
                }

                if (refinedText) {
                    refinedText = refinedText.replace(/^["']|["']$/g, '').trim();
                    refinedText = self.convertNumbersToWords(refinedText);
                    if (area) area.value = refinedText;
                    window.smartVoiceoverScript = refinedText;

                    if (statusIndicator) {
                        statusIndicator.innerHTML = `<span style="color:#10b981;"><i class="fa-solid fa-circle-check"></i> ${isEn ? 'Voiceover script updated!' : 'Seslendirme metni başarıyla güncellendi!'}</span>`;
                        setTimeout(() => { if (!self.isPlaying) statusIndicator.style.display = 'none'; }, 3000);
                    }
                    if (promptInput) promptInput.value = '';
                    return;
                }

                // API Key yoksa veya başarısız olursa akıllı yerel kural motoruyla uyarla
                let localRefined = currentText;
                const lowInst = finalInstruction.toLowerCase();
                if (lowInst.includes('kısa') || lowInst.includes('özet') || lowInst.includes('short') || lowInst.includes('summary')) {
                    const sentences = currentText.split(/[.!?]+/).filter(s => s.trim().length > 5);
                    if (sentences.length > 2) {
                        localRefined = sentences[0].trim() + '. ' + sentences[sentences.length - 1].trim() + '.';
                    }
                } else if (lowInst.includes('lüks') || lowInst.includes('prestij') || lowInst.includes('luxury') || lowInst.includes('prestige')) {
                    localRefined = isEn
                        ? localRefined.replace(/\bopportunity\b/gi, 'exclusive offering').replace(/\bgreat\b/gi, 'prestigious and refined')
                        : localRefined.replace(/fırsat/gi, 'seçkin ayrıcalık').replace(/güzel/gi, 'kusursuz ve prestijli');
                } else if (lowInst.includes('yatırım') || lowInst.includes('invest') || lowInst.includes('roi')) {
                    localRefined += isEn
                        ? ' Offering exceptional appreciation potential in this prime market, this property is ready to deliver strong returns from day one.'
                        : ' Bölgenin en yüksek prim vadeden bu gayrimenkulü, yatırımcısına bugünden kazandırmaya hazır!';
                }
                localRefined = self.convertNumbersToWords(localRefined);
                if (area) area.value = localRefined;
                window.smartVoiceoverScript = localRefined;

                if (statusIndicator) {
                    statusIndicator.innerHTML = `<span style="color:#10b981;"><i class="fa-solid fa-circle-check"></i> ${isEn ? 'Script updated!' : 'Metin kural motoruyla güncellendi!'}</span>`;
                    setTimeout(() => { if (!self.isPlaying) statusIndicator.style.display = 'none'; }, 3000);
                }

            } catch (err) {
                console.error('[VoiceStudio] AI komut hatası:', err);
                if (statusIndicator) {
                    statusIndicator.innerHTML = `<span style="color:#ef4444;">❌ ${isEn ? 'Refinement error' : 'Düzenleme hatası'}: ${err.message}</span>`;
                }
            } finally {
                this.isRefining = false;
            }
        },

        /**
         * Admin için özel Google TTS API anahtarı yapılandırma penceresi
         */
        openAdminKeyModal: async function() {
            if (!this.isAdmin()) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('Bu ayar sadece Admin yetkisine sahip kullanıcılar içindir', 'warning');
                } else {
                    alert('Bu ayar sadece Admin yetkisine sahip kullanıcılar içindir.');
                }
                return;
            }

            const ttsStorageKey = getVoiceStorageKey(STORAGE_KEY_CUSTOM_TTS_KEY);
            const current = localStorage.getItem(ttsStorageKey) || '';
            let newKey = null;
            if (window.AppDialog && typeof window.AppDialog.prompt === 'function') {
                newKey = await window.AppDialog.prompt({
                    title: 'Google TTS API Anahtarı',
                    message: 'Özel Google Cloud Text-to-Speech API anahtarınızı girin.',
                    defaultValue: current,
                    placeholder: 'AIzaSy...',
                    icon: 'fa-key',
                    confirmText: 'Kaydet',
                    cancelText: 'Vazgeç'
                });
            } else {
                newKey = prompt('Özel Google Cloud Text-to-Speech API Anahtarı:', current);
            }

            if (newKey !== null) {
                if (newKey.trim()) {
                    localStorage.setItem(ttsStorageKey, newKey.trim());
                    if (typeof window.showAppToast === 'function') {
                        window.showAppToast('Özel Google TTS API anahtarı kaydedildi', 'success');
                    } else {
                        alert('Özel Google TTS API anahtarı kaydedildi');
                    }
                } else {
                    localStorage.removeItem(ttsStorageKey);
                    if (typeof window.showAppToast === 'function') {
                        window.showAppToast('Özel anahtar kaldırıldı, standart ses motoru devrede', 'info');
                    } else {
                        alert('Özel anahtar kaldırıldı');
                    }
                }
                this.updateQuotaUI();
            }
        }
    };

    window.VoiceStudio = VoiceStudio;

})(window);
