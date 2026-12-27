/**
 * ============================================================================
 * 🤖 AKILLI EMLAK DANIŞMANI (DIRECT GOOGLE GEMINI + CONVERSATIONAL ENGINE)
 * modules/ai-assistant.js
 * ============================================================================
 */

(function(window) {
    'use strict';

    const AI_WORKER_URL = 'https://small-lab-3110.emlakstudyomtr.workers.dev';
    
    // Gömülü anahtar güvenlik gereği kod içinde tutulmaz; istekler Cloudflare Worker proxy üzerinden yürütülür.
    // Kullanıcı dilerse ayarlardan kendi şahsi Gemini API anahtarını tanımlayabilir.
    const BUILTIN_GEMINI_API_KEY = "";

    const getScopedAiKey = (baseKey) => (typeof window.getScopedStorageKey === 'function' ? window.getScopedStorageKey(baseKey) : baseKey);

    // ==================== GEMINI API KEY YÖNETİMİ ====================
    window.getGeminiApiKey = function() {
        return BUILTIN_GEMINI_API_KEY || localStorage.getItem(getScopedAiKey('emlakstudiom_gemini_api_key')) || '';
    };

    window.setGeminiApiKey = function(key) {
        const storageKey = getScopedAiKey('emlakstudiom_gemini_api_key');
        if (!key || !key.trim()) {
            localStorage.removeItem(storageKey);
            return false;
        }
        localStorage.setItem(storageKey, key.trim());
        return true;
    };

    window.testGeminiApiKey = async function(key) {
        const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());
        const apiKey = key || window.getGeminiApiKey();
        if (!apiKey) return { success: false, message: isEn ? 'API Key not entered.' : 'API Anahtarı girilmedi.' };

        try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: isEn ? 'Hello Gemini, reply ONLY with "OK".' : 'Merhaba Gemini, sadece "TAMAM" yaz.' }] }],
                    generationConfig: { maxOutputTokens: 10 }
                })
            });
            const data = await res.json();
            if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
                return { success: true, message: isEn ? 'Gemini API connected successfully!' : 'Gemini API bağlantısı başarılı!' };
            } else if (data.error) {
                return { success: false, message: data.error.message || (isEn ? 'An API error occurred.' : 'API Hatası oluştu.') };
            }
            return { success: false, message: isEn ? 'Invalid API response.' : 'Geçersiz API yanıtı.' };
        } catch (err) {
            return { success: false, message: err.message || (isEn ? 'Connection error.' : 'Bağlantı hatası.') };
        }
    };

    // ==================== KOTA & GÜVENLİK KORUMASI (BOT & HARİCİ KULLANIMI ENGELLEME) ====================
    window.checkAiQuota = function() {
        const isPro = (window.APP_MODE === 'pro') || (window.IS_ADMIN === true) || (window.SubscriptionManager && typeof window.SubscriptionManager.isPro === 'function' && window.SubscriptionManager.isPro());
        if (isPro) return { allowed: true, remaining: 'Sınırsız (Admin/Pro)', isPro: true };

        const today = new Date().toISOString().slice(0, 10);
        const usageKey = getScopedAiKey('es_ai_chat_usage_' + today);
        const currentCount = parseInt(localStorage.getItem(usageKey) || '0', 10);
        const MAX_FREE_DAILY = 25;

        if (currentCount >= MAX_FREE_DAILY) {
            return { allowed: false, remaining: 0, max: MAX_FREE_DAILY, isPro: false };
        }
        return { allowed: true, remaining: MAX_FREE_DAILY - currentCount, max: MAX_FREE_DAILY, isPro: false };
    };

    window.consumeAiChatQuota = function() {
        const isPro = (window.APP_MODE === 'pro') || (window.IS_ADMIN === true) || (window.SubscriptionManager && typeof window.SubscriptionManager.isPro === 'function' && window.SubscriptionManager.isPro());
        if (isPro) return true;

        const today = new Date().toISOString().slice(0, 10);
        const usageKey = getScopedAiKey('es_ai_chat_usage_' + today);
        const currentCount = parseInt(localStorage.getItem(usageKey) || '0', 10);
        localStorage.setItem(usageKey, (currentCount + 1).toString());
        return true;
    };

    // ==================== CANLI GEMINI CALL (CHAT) ====================
    let lastChatTimestamp = 0;

    window.callDirectGeminiChat = async function(userPrompt) {
        const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());
        // 1. Spam ve Bot Koruması (3 saniye Cooldown)
        const now = Date.now();
        if (now - lastChatTimestamp < 2500) {
            return isEn
                ? "⏳ Please wait a couple of seconds before sending another request."
                : "⏳ Lütfen art arda hızlı istek göndermeyiniz, birkaç saniye bekleyin.";
        }
        lastChatTimestamp = now;

        // 2. Kota Kontrolü
        const quota = window.checkAiQuota();
        if (!quota.allowed) {
            return isEn
                ? "⚠️ You have reached your daily free AI Advisor limit (25 questions). Your quota resets tonight. Upgrade to Pro for unlimited access. 💎"
                : "⚠️ Günlük ücretsiz AI Danışmanlık limitinize (25 soru) ulaştınız. Kotanız yarın gece sıfırlanacaktır. Sınırsız erişim için Pro üyeliğe geçebilirsiniz. 💎";
        }

        const apiKey = window.getGeminiApiKey();
        const systemPrompt = isEn
            ? "You are a senior Real Estate Marketing Strategist, Social Media Advisor, and EmlakStüdyom Design Coach. Answer ONLY questions related to real estate, property marketing, listing copywriting, and poster/social media design in persuasive, professional English real-estate copywriting with tasteful emojis. Politely decline unrelated non-real-estate topics. IMPORTANT: Respond strictly in English."
            : "Sen profesyonel bir Emlak Danışmanlığı, Sosyal Medya Pazarlaması ve EmlakStüdyom Tasarım Koçusun. SADECE gayrimenkul, emlak pazarlaması, ilan yazarlığı ve afiş tasarımı ile ilgili sorulara Türkçe, samimi ve emojili cevap ver. Emlak dışı alakasız sorulara cevap verme.";
        const fullPrompt = isEn
            ? `${systemPrompt}\n\nUser Question (Respond in professional English real-estate copywriting):\n${userPrompt}`
            : `${systemPrompt}\n\nKullanıcı Sorusu:\n${userPrompt}`;
        const workerText = isEn
            ? `${userPrompt}\n\n[LANGUAGE INSTRUCTION: Respond strictly in professional international English real-estate copywriting.]`
            : userPrompt;

        if (apiKey) {
            try {
                const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
                const res = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: fullPrompt }] }],
                        generationConfig: { temperature: 0.7, maxOutputTokens: 1000 }
                    })
                });
                const data = await res.json();
                if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
                    return data.candidates[0].content.parts[0].text;
                }
            } catch (e) {
                console.warn('Gemini doğrudan API çağrısı hatası:', e);
            }
        }

        try {
            const res = await fetch(AI_WORKER_URL, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'X-Emlak-Client': 'emlak-studiom-v7'
                },
                body: JSON.stringify({ prompt: fullPrompt, text: workerText, lang: isEn ? 'en' : 'tr', action: 'chat' })
            });
            const data = await res.json();
            if (data.success && data.data) {
                window.consumeAiChatQuota();
                if (data.data.reply) return data.data.reply;
                if (data.data.description && typeof data.data.description === 'string' && !data.data.description.startsWith('{')) {
                    return data.data.description;
                }
            }
        } catch (e) {
            // Cloudflare worker hatası
        }

        return null;
    };

    // 🌟 KAPSAMLI DOĞAL DİL EMLAK DANIŞMANI MOTORU (LOCAL NLP ENGINE)
    window.generateLocalAiAssistantResponse = function(question) {
        const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());
        const raw = (question || '').trim();
        const q = raw.toLowerCase();

        if (isEn) {
            if (/^(how are you|how's it going|whats up|what's up)/i.test(q)) {
                return `Doing great, thank you! 😊<br><br>Which listing are we designing today? Whether it's a parcel, condo, or luxury villa, I can help with <b>high-converting headlines</b>, <b>price badge placement</b>, or <b>template selection</b>! 🚀`;
            }
            if (/^(hi|hello|hey|good morning|good afternoon|good evening|greetings)\b/i.test(q)) {
                return `Hello! 👋 Welcome! I am your EmlakStüdyom Smart Real Estate Advisor.<br><br>How can I help you today?<br>• ✍️ <b>High-Converting Listing Headlines & Instagram Copy</b><br>• 💰 <b>Price & Graphic Badge Placement Strategy</b><br>• 🌾 <b>Land, Residential & Luxury Villa Marketing Tips</b><br>• 🎨 <b>Templates, 3D Studio & Cadastre Tools Guide</b>`;
            }
            if (/^(thanks|thank you|thx|awesome|great|perfect)/i.test(q)) {
                return `You're very welcome! 🌟<br><br>Wishing you fast closings and top-value offers. Use the <b>'🎨 Templates'</b> or <b>'📥 Export'</b> tab on the left sidebar to finalize your visual! 🤝`;
            }
            if (/^(who are you|what can you do|what do you do)/i.test(q)) {
                return `I am EmlakStüdyom's <strong>Smart Real Estate & Design Advisor</strong>! 🤖<br><br><b>What I can do for you:</b><br>1️⃣ <strong>Smart Listing Parser:</strong> Extract price, sq ft / m², bedrooms, zoning, and parcel info automatically.<br>2️⃣ <strong>Graphic Badges:</strong> Generate 5 ready-to-place graphic callout badges tailored to your listing.<br>3️⃣ <strong>Copywriting:</strong> Write high-CTR listing headlines, Instagram captions, and voiceover scripts.<br>4️⃣ <strong>Design & Marketing Coaching:</strong> Recommend templates, contrast palettes, and peak posting times.`;
            }
            if (q.includes('title') || q.includes('headline') || q.includes('click') || q.includes('slogan') || q.includes('caption')) {
                return `✍️ <strong>High-Converting Listing Headline Formula:</strong><br><br>` +
                       `📌 <strong>Golden Formula:</strong> <code>[Location / Neighborhood] + [Property Type & Size] + [Top 2 Standout Features] + [Value Hook]</code><br><br>` +
                       `🌾 <strong>Land & Lot Examples:</strong><br>` +
                       `• <em>'2.4-Acre Corner Development Parcel with Paved Road Frontage in Austin Hills'</em><br>` +
                       `• <em>'Freehold 2,500 m² Zoned Building Plot Near Coastal Highway'</em><br><br>` +
                       `🏢 <strong>Condo & Home Examples:</strong><br>` +
                       `• <em>'Brand-New 3-Bed Turnkey Luxury Residence Steps from Waterfront Marina'</em><br>` +
                       `• <em>'Sun-Drenched Corner Penthouse with Panoramic Terrace & Private Parking'</em><br><br>` +
                       `💡 <em>Tip:</em> Paste your raw notes into <strong>'🤖 Extract Text'</strong> on the left panel to generate headlines and social captions automatically!`;
            }
            if (q.includes('instagram') || q.includes('reels') || q.includes('post') || q.includes('time') || q.includes('social') || q.includes('format') || q.includes('dimension')) {
                return `📱 <strong>Instagram & Social Media Real Estate Strategy:</strong><br><br>` +
                       `⏰ <strong>Peak Engagement Posting Windows:</strong><br>` +
                       `• <strong>Weekdays:</strong> 12:30 – 14:00 (Lunch scroll) & 19:30 – 21:30 (Evening prime time)<br>` +
                       `• <strong>Sundays:</strong> 11:00 – 15:00 (Peak window for land, vacation homes & family buyers)<br><br>` +
                       `📐 <strong>Optimal Canvas Formats:</strong><br>` +
                       `• <strong>Feed Post / Carousel:</strong> 1:1 Square (1080x1080) or 4:5 Portrait (1080x1350) maximizes screen real estate.<br>` +
                       `• <strong>Stories & Reels:</strong> 9:16 Vertical (1080x1920).<br><br>` +
                       `🎬 <strong>Reels Hook Tip:</strong> Lead with the price or #1 hero feature badge in the first 3 seconds!`;
            }
            if (q.includes('price') || q.includes('badge') || q.includes('where') || q.includes('place') || q.includes('color')) {
                return `💰 <strong>Price & Graphic Badge Placement Rules:</strong><br><br>` +
                       `1. <strong>Bottom-Left Corner:</strong> Natural left-to-right eye flow makes bottom-left the highest-trust anchor for price badges.<br>` +
                       `2. <strong>Top-Right Corner:</strong> Keeps the main facade, pool, or parcel boundary completely unobstructed.<br>` +
                       `3. <strong>Contrast & Palette:</strong><br>` +
                       `• Over dark greenery or twilight shots: choose <strong>Luxury Gold</strong> or <strong>Neon Emerald / Cyan</strong> badges.<br>` +
                       `• Over bright sky or sunlit exteriors: choose <strong>Deep Navy</strong> or <strong>Crimson Red</strong> badges.<br>` +
                       `4. <strong>Golden Rule:</strong> Never cover the front entrance, pool centerpiece, or parcel centroid — place badges over clean sky or foreground space.`;
            }
            if (q.includes('land') || q.includes('lot') || q.includes('parcel') || q.includes('zoning') || q.includes('deed') || q.includes('cadastre')) {
                return `🌾 <strong>Top 4 Details Land & Lot Buyers Check First:</strong><br><br>` +
                       `1️⃣ <strong>Parcel Boundary & ID:</strong> Highlight the exact lot polygon and include a clean <strong>Parcel / Lot Badge</strong>.<br>` +
                       `2️⃣ <strong>Zoning Status:</strong> Clearly state Residential, Commercial, Mixed-Use, or Agricultural zoning.<br>` +
                       `3️⃣ <strong>Clear Freehold Title:</strong> Highlighting single-deed freehold ownership boosts buyer confidence significantly.<br>` +
                       `4️⃣ <strong>Road Access & Utilities:</strong> Always add a 'Paved Road Frontage' or distance-to-highway callout.<br><br>` +
                       `💡 <em>Tip:</em> Open the Satellite Map and click <strong>Cadastre → Auto-Detect Boundary</strong> or upload a KML/GeoJSON file to trace parcel borders in 1 click!`;
            }
            if (q.includes('villa') || q.includes('luxury') || q.includes('pool') || q.includes('estate')) {
                return `🏡 <strong>Luxury Villa & Single-Family Presentation:</strong><br><br>` +
                       `• <strong>Hero Callout Badges:</strong> 'Private Pool', 'Gated Estate', 'Smart Home', 'Panoramic Ocean View'.<br>` +
                       `• <strong>Cover Photo Selection:</strong> Golden-hour twilight shots with warm pool and facade lighting outperform midday photos.<br>` +
                       `• <strong>Template Match:</strong> Choose <strong>'👑 Luxury Villa Prestige'</strong> or <strong>'💎 Elite VIP Detached'</strong> from the Templates tab.`;
            }
            if (q.includes('3d') || q.includes('silhouette') || q.includes('extrude')) {
                return `🧊 <strong>3D Studio & Solid Silhouette Guide:</strong><br><br>` +
                       `• <strong>3D Typography:</strong> Add true 3D extrusion depth, bevel highlights, ground shadows, and 24K Gold / Chrome PBR materials.<br>` +
                       `• <strong>Solid Silhouette:</strong> Convert any 2D icon or callout badge into a sculpted 3D emblem in one click.<br>` +
                       `• <strong>Smart Sun Alignment:</strong> Match 3D lighting and ground shadows automatically to the real sun direction in your photo.`;
            }
            if (q.includes('frame') || q.includes('border') || q.includes('neon')) {
                return `🎨 <strong>Template Outer Neon Frame:</strong><br><br>` +
                       `• Select any template in the 'Templates' tab to reveal the <strong>'Neon Outer Frame'</strong> toggle.<br>` +
                       `• Enable it in one click, pick Gold, Neon Cyan, or Emerald Green, and fine-tune glow intensity and stroke thickness cleanly.`;
            }
            if (q.includes('satellite') || q.includes('map') || q.includes('drone') || q.includes('tkgm')) {
                return `🛰️ <strong>Satellite Map, Global Cadastre & 3D Drone Rig:</strong><br><br>` +
                       `• Search any global city, address, or <code>lat, lng</code> coordinates on Google HD Satellite or 3D Photorealistic Earth.<br>` +
                       `• Click <strong>Cadastre</strong> to auto-detect parcel boundaries via OpenStreetMap Overpass, open official country cadastre portals (USA Regrid, UK Land Registry, France, Spain, Germany, UAE, Turkey), or upload KML/GeoJSON.<br>` +
                       `• Area (m² / acres) and frontage measurements are calculated automatically.`;
            }
            if (q.includes('enhance') || q.includes('eraser') || q.includes('blur') || q.includes('magic') || q.includes('sharpen')) {
                return `🪄 <strong>AI Photo Enhancer & Magic Eraser:</strong><br><br>` +
                       `• <strong>AI Super-Resolution:</strong> Boost the sharpness slider in the Photo tab to de-blur low-res photos and aerial rooftops.<br>` +
                       `• <strong>Magic Eraser:</strong> Brush over unwanted cars, wires, signs, or clutter and remove them cleanly from the listing photo.`;
            }
            if (q.includes('photo') || q.includes('draw') || q.includes('saber') || q.includes('export') || q.includes('download') || q.includes('how')) {
                return `🛠️ <strong>EmlakStüdyom 5-Step Quick Workflow:</strong><br><br>` +
                       `1. <strong>📸 Upload Photo:</strong> Load your hero property photo from the top-left button.<br>` +
                       `2. <strong>🤖 Extract Text:</strong> Paste your listing notes and click 'Extract Text' to auto-fill price, area, bedrooms, and 5 graphic badges.<br>` +
                       `3. <strong>🎨 Template & Badges:</strong> Apply a tailored listing template and drop callout badges onto the canvas.<br>` +
                       `4. <strong>⚡ Saber Neon:</strong> Add glowing parcel boundaries or 3D markers.<br>` +
                       `5. <strong>📥 Export Ultra HD:</strong> Download in 1:1 Post, 9:16 Story/Reels, or 16:9 Web format!`;
            }
            return `🎯 <strong>Smart Real Estate Advisor Recommendation:</strong><br><br>` +
                   `Here are high-impact tips for your property visual:<br><br>` +
                   `• <strong>2-Second Visual Hook:</strong> 80% of buyers scan price, location, and the #1 hero feature within the first 2 seconds.<br>` +
                   `• <strong>Smart Automation:</strong> Paste your listing text into <strong>'🤖 Extract Text'</strong> on the left panel to generate 5 fitted graphic badges and social copy automatically.<br>` +
                   `• <strong>Best Social Aspect Ratio:</strong> 1:1 Square and 4:5 Portrait deliver the highest feed engagement on Instagram.<br><br>` +
                   `💡 Ask me anytime about headlines, price badge placement, land marketing, or 3D presentation!`;
        }

        // 1. Selamlaşma, Hal-Hatır & Samimi Sohbet
        if (/^(nasılsın|naber|ne haber|nasilsin|nasıl gidiyor|iyi misin|keyifler nasıl|nabıyon|nörüyon|naber ya|nasılsın canım|nasılsın yapay zeka)/i.test(q)) {
            return `Harikayım, çok teşekkür ederim! 😊 Sizin enerjiniz nasıl?<br><br>Bugün hangi portföyünüz için tasarım hazırlıyoruz? Arsa, daire veya villa afişiniz için <b>etkili ilan başlığı</b>, <b>fiyat rozeti yerleşimi</b> veya <b>şablon seçimi</b> konusunda size memnuniyetle yardımcı olabilirim! 🚀`;
        }

        if (/^(selam|merhaba|günaydın|iyi günler|iyi akşamlar|tünaydın|selamlar|merhabalar|hey|sa|selamün aleyküm|selamun aleykum)/i.test(q)) {
            return `Merhaba! 👋 Hoş geldiniz! Ben EmlakStüdyom Akıllı Danışmanınızım.<br><br>Bugün size nasıl yardımcı olabilirim?<br>• ✍️ <b>İlan Başlığı & Instagram Metni Yazdırma</b><br>• 💰 <b>Fiyat & Grafik Rozet Yerleşim Taktikleri</b><br>• 🌾 <b>Arsa, Tarla, Konut ve Villa Pazarlama Tavsiyeleri</b><br>• 🎨 <b>Şablon & Çizim Araçları Rehberi</b>`;
        }

        if (/^(teşekkür|sağ ol|sağol|eyvallah|harikasın|süpersin|eline sağlık|çok iyi|tamamdır|eyv|harika|süper|teşekkür ederim|teşekkürler)/i.test(q)) {
            return `Rica ederim, her zaman yanınızdayım! 🌟<br><br>Portföyünüzün en hızlı ve en karlı şekilde alıcı bulmasını dilerim. Tasarımınızı tamamlamak için sol menüdeki <b>'🎨 Şablonlar'</b> veya <b>'📥 Çıktı'</b> sekmesini kullanabilirsiniz. Bol satışlar ve hayırlı işler! 🤝`;
        }

        if (/^(kimsin|sen kimsin|ne işe yararsın|ne yapabilirsin|sen nesin|görevin ne|sen kimsin ya)/i.test(q)) {
            return `Ben EmlakStüdyom'un <strong>Akıllı Emlak ve Tasarım Danışmanıyım</strong>! 🤖<br><br><b>Sizin için yapabileceklerim:</b><br>1️⃣ <strong>İlan Süzme:</strong> Sahibinden metinlerinizi süzüp fiyat, m², ada/parsel bilgilerini çıkarırım.<br>2️⃣ <strong>Grafik Rozetler:</strong> İlan bilgilerinize özel 5 grafik rozet hazırlarım.<br>3️⃣ <strong>Metin Yazarlığı:</strong> Tıklanan ilan başlıkları ve hashtag'li Instagram açıklamaları üretirim.<br>4️⃣ <strong>Tasarım & Pazarlama Koçluğu:</strong> En uygun şablonu, renk kombinasyonunu ve en yüksek etkileşim alan paylaşım saatlerini söylerim.`;
        }

        // 2. İlan Başlığı & Slogan & Metin Yazımı
        if (q.includes('başlık') || q.includes('slogan') || q.includes('tık') || q.includes('başlık öner') || q.includes('ne yazmalı') || q.includes('yazı öner')) {
            return `✍️ <strong>Tıklama Rekoru Kıran İlan Başlığı Formülü:</strong><br><br>` +
                   `📌 <strong>Altın Formül:</strong> <code>[Lokasyon / Bölge] + [Tip / m²] + [En Vurucu 2 Özellik] + [Fırsat / Durum]</code><br><br>` +
                   `🌾 <strong>Arsa / Tarla Örnekleri:</strong><br>` +
                   `• <em>'Çanakkale Gelibolu Tayfurköy'de 21.271 m² Kadastro Yollu Müstakil Tarla'</em><br>` +
                   `• <em>'Gelişim Aksında Köy Merkezine 800m Yatırımlık Fırsat Arazi'</em><br><br>` +
                   `🏢 <strong>Konut / Daire Örnekleri:</strong><br>` +
                   `• <em>'Kadıköy Moda Caddesi Yanı Sıfır Lüks 3+1 Yerden Isıtmalı Daire'</em><br>` +
                   `• <em>'Merkezi Konumda Geniş Balkonlu Masrafsız Fırsat Konut'</em><br><br>` +
                   `💡 <em>İpucu:</em> İlan metninizi sol paneldeki <strong>'🤖 Metni Süz'</strong> kutusuna yapıştırdığınızda başlık ve açıklamalarınız otomatik üretilir!`;
        }

        // 3. Instagram, Reels & Sosyal Medya Pazarlaması
        if (q.includes('instagram') || q.includes('reels') || q.includes('paylaş') || q.includes('saat') || q.includes('sosyal medya') || q.includes('etkileşim') || q.includes('format') || q.includes('boyut')) {
            return `📱 <strong>Sosyal Medya ve Instagram Emlak Başarı Stratejisi:</strong><br><br>` +
                   `⏰ <strong>En Çok Etkileşim Alan Paylaşım Saatleri:</strong><br>` +
                   `• <strong>Hafta İçi:</strong> 12:30 - 14:00 (Öğle molası) & 19:30 - 21:30 (Akşam dinlenme)<br>` +
                   `• <strong>Pazar Günü:</strong> 11:00 - 15:00 (Arsa, tarla ve yazlık arayanların zirve saati)<br><br>` +
                   `📐 <strong>En Doğru Görsel Boyutları:</strong><br>` +
                   `• <strong>Post / Gönderi:</strong> 1:1 Kare (1080x1080) veya 4:5 Dikey (1080x1350) akışta en çok yeri kaplar.<br>` +
                   `• <strong>Story & Reels:</strong> 9:16 Dikey (1080x1920).<br><br>` +
                   `🎬 <strong>Reels Tavsiyesi:</strong> İlk 3 saniyede fiyatı veya en vurucu özelliği (örn: 'Denize 3 km Müstakil Tarla') gösteren rozetimizi kapak yapın!`;
        }

        // 4. Fiyat Rozeti & Renk & Tasarım Yerleşimi
        if (q.includes('fiyat') || q.includes('rozet') || q.includes('nereye') || q.includes('konum') || q.includes('yerleşim') || q.includes('renk') || q.includes('koy')) {
            return `💰 <strong>Fiyat ve Grafik Rozet Yerleşim Kuralları:</strong><br><br>` +
                   `1. <strong>Sol Alt Köşe (Önerilen):</strong> Göz soldan sağa okur; kurumsal ve profesyonel afişlerde fiyat en çok sol alta yerleştirilir.<br>` +
                   `2. <strong>Sağ Üst Köşe:</strong> Fotoğraftaki ana yapıyı (bina cephesi, deniz veya havuz) kapatmayacak şekilde çok etkilidir.<br>` +
                   `3. <strong>Kontrast & Renk:</strong><br>` +
                   `• Koyu/Yeşil zeminlerde: <strong>Altın Sarısı (Gold)</strong> veya <strong>Neon Yeşil</strong> rozetlerimizi tercih edin.<br>` +
                   `• Açık/Güneşli zeminlerde: <strong>Koyu Lacivert</strong> veya <strong>Kırmızı</strong> rozetlerimizi kullanın.<br>` +
                   `4. <strong>Altın Kural:</strong> Rozeti binanın ana kapısının, penceresinin veya parselin tam ortasına değil, açık gökyüzü/yol boşluklarına koyun.`;
        }

        // 5. Arsa, Tarla, İmar & Tapu Bilgileri
        if (q.includes('arsa') || q.includes('tarla') || q.includes('parsel') || q.includes('ada') || q.includes('imar') || q.includes('tapu') || q.includes('kadastro') || q.includes('hisse')) {
            return `🌾 <strong>Arsa & Arazi Alıcılarının İlk Baktığı 4 Bilgi:</strong><br><br>` +
                   `1️⃣ <strong>Ada / Parsel:</strong> Alıcılar Parsel Sorgu'dan kontrol etmek ister. Görselde mutlaka <strong>Ada/Parsel Rozeti</strong> olsun.<br>` +
                   `2️⃣ <strong>İmar & Nitelik:</strong> Tarla, Zeytinlik, Konut İmarlı veya Ticari İmarlı olduğu net belirtilmelidir.<br>` +
                   `3️⃣ <strong>Müstakil / Hisseli:</strong> 'Müstakil Tek Tapu' ibaresi arsanın değerini ve alıcı güvenini %40 artırır.<br>` +
                   `4️⃣ <strong>Yol & Ulaşım:</strong> Resmi kadastro yolu olan arazilerde 'Kadastro Yollu' rozetimizi mutlaka ekleyin.<br><br>` +
                   `💡 <em>İpucu:</em> İlanınızı süzdükten sonra çıkan 5 grafik rozetten 'Müstakil Parsel' ve 'Ada/Parsel' rozetlerine tıklayarak tek tıkla tuvalinize ekleyin.`;
        }

        // 6. Villa & Lüks Konut
        if (q.includes('villa') || q.includes('lüks') || q.includes('havuz') || q.includes('müstakil ev') || q.includes('yazlık')) {
            return `🏡 <strong>Lüks Villa ve Müstakil Konut Sunumu:</strong><br><br>` +
                   `• <strong>Öne Çıkarılacak Rozetler:</strong> 'Özel Havuzlu', 'Müstakil Bahçeli', 'Akıllı Ev', 'Deniz Manzaralı'.<br>` +
                   `• <strong>Fotoğraf Seçimi:</strong> Gün batımı, aydınlatmalı havuz başı veya geniş açı salon çekimleri kapak yapılmalıdır.<br>` +
                   `• <strong>Şablon:</strong> 'Şablonlar' sekmesinden <strong>'👑 Lüks Villa Prestij'</strong> veya <strong>'💎 Elit VIP Müstakil'</strong> şablonunu seçin.`;
        }

        // 7. 3D Stüdyo & Katı Silüet
        if (q.includes('3d') || q.includes('katı') || q.includes('silüet') || q.includes('üç boyut') || q.includes('kabartma')) {
            return `🧊 <strong>3D Stüdyo & Katı Silüet Derinlik Rehberi:</strong><br><br>` +
                   `• <strong>3D Yazı:</strong> Başlıklarınıza 3 boyutlu derinlik, pah (bevel), gölge ve altın/krom materyalleri verebilirsiniz.<br>` +
                   `• <strong>Katı Silüet:</strong> İkon kütüphanesinden eklediğiniz tüm simgeleri tek tıkla 3D heykelimsi kabartmaya dönüştürün.<br>` +
                   `• <strong>Açı & Işık:</strong> Zemin hizalaması ve ışık açısıyla vitrin ilanlarınıza lüks bir görünüm kazandırın.`;
        }

        // 8. Şablon Neon Dış Çerçevesi
        if (q.includes('çerçeve') || q.includes('kenarlık') || q.includes('neon') || q.includes('frame')) {
            return `🎨 <strong>Şablon Dış Çerçeve Neon Çizgisi:</strong><br><br>` +
                   `• 'Şablonlar' sekmesinde herhangi bir şablon seçtiğinizde üstte <strong>'Neon Dış Çerçeve'</strong> anahtarı açılır.<br>` +
                   `• Buradan çerçeveyi tek tıkla açabilir, renk paletinden ilanınıza uygun tonu (Altın, Neon Cyan, Zümrüt Yeşili) seçip parlamayı ve kalınlığı kırpılma olmadan ayarlayabilirsiniz.`;
        }

        // 9. Uydu & TKGM Parsel
        if (q.includes('uydu') || q.includes('tkgm') || q.includes('harita') || q.includes('eğim') || q.includes('parsel sorgu')) {
            return `🛰️ <strong>Uydu & TKGM Parsel Sistemi:</strong><br><br>` +
                   `• İl, ilçe, ada ve parsel numarasını girerek resmi kadastro sınırlarını uydu görüntüsü üzerine anında çekin.<br>` +
                   `• Esri ve Google uydu katmanları arasında geçiş yapabilir, 3D Perspektif & Eğim (Pitch) özelliğiyle araziye açılı kuşbakışı derinlik verebilirsiniz.<br>` +
                   `• Arsanın m² alanı ve çevre uzunluğu otomatik hesaplanır.`;
        }

        // 10. AI Fotoğraf & Sihirli Silgi
        if (q.includes('netleştir') || q.includes('silgi') || q.includes('bulanık') || q.includes('magic')) {
            return `🪄 <strong>Yapay Zeka Fotoğraf & Silgi Araçları:</strong><br><br>` +
                   `• <strong>AI Netleştirme (Super-Resolution):</strong> Fotoğraf sekmesindeki kaydırıcıyı artırarak pikselli veya düşük kaliteli fotoğrafları netleştirin.<br>` +
                   `• <strong>Sihirli Silgi (Magic Eraser):</strong> Fotoğraftaki istenmeyen nesneleri (insan, araba, tabela, çöp kutusu) fırçayla boyayın; yapay zeka dokuyu arkasındaki zeminle pürüzsüzce doldurur.`;
        }

        // 11. Uygulama Araçları & Kullanım Adımları
        if (q.includes('fotoğraf') || q.includes('resim') || q.includes('çizim') || q.includes('saber') || q.includes('çıktı') || q.includes('indir') || q.includes('katman') || q.includes('nasıl')) {
            return `🛠️ <strong>EmlakStüdyom Hızlı Kullanım Adımları:</strong><br><br>` +
                   `1. <strong>📸 Fotoğraf Yükle:</strong> Sol üstteki 'Fotoğraf Seç' butonuyla ana görselinizi tuvale oturtun.<br>` +
                   `2. <strong>🤖 Metni Süz:</strong> İlan açıklamasını yapıştırıp 'Metni Süz'e basın; fiyat, m², ada/parsel ve hazır 5 grafik rozet anında üretilsin.<br>` +
                   `3. <strong>🎨 Şablon & Rozet:</strong> İlana en uygun şablonu ve rozetleri tek tıkla tuvale uygulayın.<br>` +
                   `4. <strong>⚡ Saber (Neon):</strong> Çizgi veya yazılara tıklayıp Saber parlaklığı verin.<br>` +
                   `5. <strong>📥 Çıktı Al:</strong> 'Çıktı' sekmesinden Instagram Post (1:1), Story (9:16) veya Web (16:9) Ultra HD indirin!`;
        }

        // 12. Genel Emlak Danışmanlığı
        return `🎯 <strong>Akıllı Emlak Danışmanı Yanıtı:</strong><br><br>` +
               `Sorunuzla ilgili olarak size en etkili emlak tavsiyeleri:<br><br>` +
               `• <strong>Görsel Önceliği:</strong> Alıcıların %80'i ilk 2 saniyede kapak görselindeki fiyat, lokasyon ve vurucu özelliğe bakar.<br>` +
               `• <strong>Akıllı Otomasyon:</strong> Sol menüdeki <strong>'🤖 Metni Süz'</strong> aracımızla ilanınızdaki bilgileri otomatik ayrıştırabilir, hazır 5 grafik rozeti tuvale ekleyebilirsiniz.<br>` +
               `• <strong>Doğru Format:</strong> Instagram için 1:1 Kare veya 4:5 Dikey formatları en yüksek erişimi sağlar.<br><br>` +
               `💡 Başka bir detay öğrenmek isterseniz başlık, fiyat yerleşimi veya Instagram stratejileri hakkında dilediğinizi sorabilirsiniz!`;
    };

    // ==================== ASİSTAN ETKİLEŞİMİ ====================
    window.showAiQuickAnswer = async function(key) {
        const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());
        const questions = isEn ? {
            threed_tips: 'How do I use 3D Studio and Solid Silhouette extrusion?',
            satellite_tips: 'How do Global Cadastre parcel boundaries and the 3D tilted satellite map work?',
            neon_tips: 'How do I customize the template outer neon frame and color?',
            ai_photo_tips: 'How do I use AI Photo Enhancer and Magic Object Eraser?',
            format: 'What are the best aspect ratios and dimensions for Instagram?',
            price_pos: 'Where should I place the price badge on a listing visual?',
            title_tips: 'How do I write a high-converting real estate listing headline?',
            land_tips: 'What key details matter most on a land or lot poster?',
            villa_tips: 'Which features should I highlight in a luxury villa presentation?',
            social_times: 'What are the best times to post real estate listings on social media?'
        } : {
            threed_tips: '3D Stüdyo ve Katı Silüet kabartma nasıl kullanılır?',
            satellite_tips: 'TKGM parsel sorgulama ve 3D eğimli uydu haritası nasıl çalışır?',
            neon_tips: 'Şablon dış çerçeve neon çizgisi ve rengi nasıl ayarlanır?',
            ai_photo_tips: 'AI netleştirme ve sihirli nesne silici nasıl kullanılır?',
            format: 'Instagram için en iyi format ve boyut nedir?',
            price_pos: 'Fiyat rozetini nereye koymalıyım?',
            title_tips: 'İlan başlığı nasıl daha çok tık alır?',
            land_tips: 'Arsa ve tarla afişinde nelere dikkat edilmeli?',
            villa_tips: 'Lüks villa sunumunda öne çıkarılacak özellikler nelerdir?',
            social_times: 'Sosyal medyada gayrimenkul paylaşımı için en iyi saatler hangileridir?'
        };
        const q = questions[key] || key;

        const chatBox = document.getElementById('aiChatMessages');
        if (!chatBox) return;

        const userMsg = document.createElement('div');
        userMsg.className = 'ai-msg user';
        userMsg.innerHTML = `<span>${q}</span>`;
        chatBox.appendChild(userMsg);

        const aiMsg = document.createElement('div');
        aiMsg.className = 'ai-msg bot';
        
        let answer = await window.callDirectGeminiChat(q);
        if (!answer) {
            answer = window.generateLocalAiAssistantResponse(q);
        }

        const botTitle = isEn ? 'Smart Real Estate Advisor:' : 'Akıllı Emlak Danışmanı:';
        aiMsg.innerHTML = `
            <div class="bot-header"><i class="fa-solid fa-wand-magic-sparkles"></i> <strong>${botTitle}</strong></div>
            <div class="bot-content">${answer.replace(/\n/g, '<br>')}</div>
        `;
        chatBox.appendChild(aiMsg);
        chatBox.scrollTop = chatBox.scrollHeight;
    };

    window.sendAiCustomQuestion = async function() {
        const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());
        const input = document.getElementById('aiCustomQuestionInput');
        if (!input || !input.value.trim()) return;

        const question = input.value.trim();
        input.value = '';

        const chatBox = document.getElementById('aiChatMessages');
        if (!chatBox) return;

        const userMsg = document.createElement('div');
        userMsg.className = 'ai-msg user';
        userMsg.textContent = question;
        chatBox.appendChild(userMsg);

        const loadingMsg = document.createElement('div');
        loadingMsg.className = 'ai-msg bot';
        loadingMsg.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles fa-spin"></i> ${isEn ? 'AI is thinking...' : 'Yapay zeka düşünüyor...'}`;
        chatBox.appendChild(loadingMsg);
        chatBox.scrollTop = chatBox.scrollHeight;

        let aiReply = await window.callDirectGeminiChat(question);
        if (!aiReply) {
            aiReply = window.generateLocalAiAssistantResponse(question);
        }

        const botTitle = isEn ? 'Smart Real Estate Advisor:' : 'Akıllı Emlak Danışmanı:';
        loadingMsg.innerHTML = `
            <div class="bot-header"><i class="fa-solid fa-wand-magic-sparkles"></i> <strong>${botTitle}</strong></div>
            <div class="bot-content">${aiReply.replace(/\n/g, '<br>')}</div>
        `;
        chatBox.scrollTop = chatBox.scrollHeight;
    };

    let _modalRecognition = null;
    let _modalListening = false;

    window.toggleAiModalVoiceRecognition = function() {
        const isEn = !!(window.ES_I18N && window.ES_I18N.isEn());
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert(isEn
                ? "Your browser does not support speech recognition. Please use Google Chrome or Microsoft Edge."
                : "Tarayıcınız ses tanıma özelliğini desteklemiyor. Lütfen Google Chrome veya Edge kullanın.");
            return;
        }

        const voiceBtn = document.getElementById('aiModalVoiceBtn');
        const input = document.getElementById('aiCustomQuestionInput');

        if (_modalRecognition && _modalListening) {
            _modalRecognition.stop();
            return;
        }

        try {
            const recognition = new SpeechRecognition();
            recognition.lang = isEn ? 'en-US' : 'tr-TR';
            recognition.continuous = false;
            recognition.interimResults = false;

            recognition.onstart = () => {
                _modalListening = true;
                if (voiceBtn) voiceBtn.classList.add('recording');
                if (input) input.placeholder = isEn ? "Listening, speak now..." : "Dinliyorum, konuşun...";
            };

            recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                if (input && transcript) {
                    input.value = transcript;
                    window.sendAiCustomQuestion();
                }
            };

            recognition.onerror = (e) => {
                console.warn("Modal speech recognition error:", e);
                if (voiceBtn) voiceBtn.classList.remove('recording');
                if (input) input.placeholder = isEn ? "Ask a question about real estate or design..." : "Emlak veya tasarım hakkında soru sorun...";
                _modalListening = false;
            };

            recognition.onend = () => {
                _modalListening = false;
                if (voiceBtn) voiceBtn.classList.remove('recording');
                if (input) input.placeholder = isEn ? "Ask a question about real estate or design..." : "Emlak veya tasarım hakkında soru sorun...";
            };

            _modalRecognition = recognition;
            recognition.start();
        } catch(err) {
            console.error("Modal speech recognition start failed:", err);
            if (voiceBtn) voiceBtn.classList.remove('recording');
        }
    };

    window.openGeminiApiKeyPrompt = async function() {
        const currentKey = window.getGeminiApiKey();
        let key = null;
        if (window.AppDialog && typeof window.AppDialog.prompt === 'function') {
            key = await window.AppDialog.prompt({
                title: 'Google Gemini API Anahtarı',
                message: 'aistudio.google.com adresinden aldığınız API anahtarını yapıştırın.',
                defaultValue: currentKey,
                placeholder: 'AIzaSy...',
                icon: 'fa-key',
                confirmText: 'Kaydet',
                cancelText: 'Vazgeç'
            });
        } else {
            key = prompt('Google Gemini API Anahtarınızı Yapıştırın:', currentKey);
        }

        if (key !== null) {
            const cleanKey = key.trim();
            if (cleanKey) {
                window.setGeminiApiKey(cleanKey);
                // Anında canlı test yap
                const testResult = await window.testGeminiApiKey(cleanKey);
                if (testResult.success) {
                    if (typeof window.showAppToast === 'function') {
                        window.showAppToast('Google Gemini bağlantısı başarıyla kuruldu', 'success');
                    } else {
                        alert('Google Gemini bağlantısı başarıyla kuruldu');
                    }
                } else {
                    if (typeof window.showAppToast === 'function') {
                        window.showAppToast('API Anahtarı kaydedildi: ' + testResult.message, 'warning');
                    } else {
                        alert('API Anahtarı kaydedildi: ' + testResult.message);
                    }
                }
            } else {
                window.setGeminiApiKey('');
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('Gemini API Anahtarı temizlendi', 'info');
                } else {
                    alert('Gemini API Anahtarı temizlendi');
                }
            }
        }
    };

    window.openAiAssistantModal = function(initialTab = 'chat') {
        let modal = document.getElementById('aiAssistantModal');
        if (!modal) {
            createAiAssistantModalDOM();
            modal = document.getElementById('aiAssistantModal');
        }
        if (modal) {
            modal.style.display = 'flex';
            window.switchAiAssistantTab(initialTab);
        }
    };

    window.closeAiAssistantModal = function() {
        const modal = document.getElementById('aiAssistantModal');
        if (modal) modal.style.display = 'none';
    };

    window.switchAiAssistantTab = function(tabName) {
        const tabGuide = document.getElementById('aiTabGuide');
        const tabChat = document.getElementById('aiTabChat');
        const btnGuide = document.getElementById('btnAiTabGuide');
        const btnChat = document.getElementById('btnAiTabChat');

        if (tabName === 'guide') {
            if (tabGuide) tabGuide.style.display = 'block';
            if (tabChat) tabChat.style.display = 'none';
            if (btnGuide) btnGuide.classList.add('active');
            if (btnChat) btnChat.classList.remove('active');
        } else {
            if (tabGuide) tabGuide.style.display = 'none';
            if (tabChat) tabChat.style.display = 'block';
            if (btnGuide) btnGuide.classList.remove('active');
            if (btnChat) btnChat.classList.add('active');
        }
    };

    function createAiAssistantModalDOM() {
        const modal = document.createElement('div');
        modal.id = 'aiAssistantModal';
        modal.className = 'ai-assistant-modal-overlay';
        modal.style.display = 'none';

        modal.innerHTML = `
            <div class="ai-assistant-dialog" onclick="event.stopPropagation()">
                <div class="ai-dialog-header">
                    <div style="display:flex; align-items:center; gap:8px;">
                        <span class="ai-sparkle-icon">🤖</span>
                        <div>
                            <h3 style="margin:0; font-size:15px; font-weight:800; color:#0f172a;">Akıllı Emlak Danışmanı & Rehber</h3>
                            <p style="margin:2px 0 0 0; font-size:11px; color:#64748b;">Yapay zeka destekli emlak pazarlama & tasarım asistanı</p>
                        </div>
                    </div>
                    <button type="button" class="ai-dialog-close-btn" onclick="window.closeAiAssistantModal()">✕</button>
                </div>

                <div class="ai-dialog-tabs">
                    <button type="button" id="btnAiTabChat" class="ai-modal-tab-btn active" onclick="window.switchAiAssistantTab('chat')">
                        <i class="fa-solid fa-comments"></i> Akıllı Danışman
                    </button>
                    <button type="button" id="btnAiTabGuide" class="ai-modal-tab-btn" onclick="window.switchAiAssistantTab('guide')">
                        <i class="fa-solid fa-compass"></i> Hızlı Rehber
                    </button>
                </div>

                <!-- 1. SEKME: SORU-CEVAP VE DANIŞMAN (AI FIRST) -->
                <div id="aiTabChat" class="ai-tab-content">
                    <div class="ai-quick-chips-title">💡 Popüler Emlak & Tasarım İpuçları (Tıklayın):</div>
                    <div class="ai-quick-chips">
                        <button type="button" class="ai-chip-btn" onclick="window.showAiQuickAnswer('threed_tips')">🧊 3D Stüdyo & Katı Silüet</button>
                        <button type="button" class="ai-chip-btn" onclick="window.showAiQuickAnswer('satellite_tips')">🛰️ TKGM Parsel & Uydu</button>
                        <button type="button" class="ai-chip-btn" onclick="window.showAiQuickAnswer('neon_tips')">⚡ Şablon Neon Çerçevesi</button>
                        <button type="button" class="ai-chip-btn" onclick="window.showAiQuickAnswer('ai_photo_tips')">🪄 AI Netleştirme & Silgi</button>
                        <button type="button" class="ai-chip-btn" onclick="window.showAiQuickAnswer('format')">📱 Instagram formatı nedir?</button>
                        <button type="button" class="ai-chip-btn" onclick="window.showAiQuickAnswer('price_pos')">💰 Fiyat rozeti nereye konur?</button>
                        <button type="button" class="ai-chip-btn" onclick="window.showAiQuickAnswer('title_tips')">✍️ Tıklanan başlık nasıl yazılır?</button>
                        <button type="button" class="ai-chip-btn" onclick="window.showAiQuickAnswer('land_tips')">🌾 Arsa afişi püf noktaları</button>
                    </div>

                    <div id="aiChatMessages" class="ai-chat-messages">
                        <div class="ai-msg bot">
                            <div class="bot-header"><i class="fa-solid fa-wand-magic-sparkles"></i> <strong>Akıllı Emlak Danışmanı:</strong></div>
                            <div class="bot-content">Merhaba! Emlak Stüdyom kullanımı, şablon seçimleri, rozet yerleşimleri veya sosyal medya emlak pazarlaması ile ilgili aklınıza takılan her şeyi sorabilirsiniz.</div>
                        </div>
                    </div>

                    <div class="ai-chat-input-bar">
                        <input type="text" id="aiCustomQuestionInput" placeholder="Emlak veya tasarım hakkında soru sorun..." onkeydown="if(event.key==='Enter') window.sendAiCustomQuestion();">
                        <button type="button" class="ai-voice-btn" id="aiModalVoiceBtn" title="Sesli Soru Sor" onclick="window.toggleAiModalVoiceRecognition()"><i class="fa-solid fa-microphone"></i></button>
                        <button type="button" class="ai-send-btn" onclick="window.sendAiCustomQuestion()"><i class="fa-solid fa-paper-plane"></i></button>
                    </div>
                </div>

                <!-- 2. SEKME: ADIM ADIM REHBER -->
                <div id="aiTabGuide" class="ai-tab-content" style="display:none;">
                    <div class="guide-steps-container">
                        <div class="guide-step-card">
                            <div class="step-badge">1</div>
                            <div class="step-info">
                                <h4>📸 Fotoğrafınızı Yükleyin</h4>
                                <p>Sol paneldeki <strong>"Fotoğraf Seç"</strong> butonuyla portföy fotoğrafınızı yükleyin. Zoom ve konum ayarlarıyla görseli tuvale oturtun.</p>
                            </div>
                        </div>

                        <div class="guide-step-card">
                            <div class="step-badge">2</div>
                            <div class="step-info">
                                <h4>🤖 İlan Metnini Yapıştırıp Süzün</h4>
                                <p>Sahibinden veya portföy ilan metninizi <strong>"Metni Süz"</strong> kutusuna yapıştırıp butona basın. Yapay zeka fiyat, m², ada/parsel, imar durumu ve bölge avantajlarını anında çıkarır.</p>
                            </div>
                        </div>

                        <div class="guide-step-card">
                            <div class="step-badge">3</div>
                            <div class="step-info">
                                <h4>🎨 İlana Özel Şablon ve 5 Grafik Rozet</h4>
                                <p>İlan bilgileriyle otomatik doldurulmuş <strong>5 Grafik Rozet</strong> ve ilana en uygun 3 şablon önerisinden dilediğinizi tek tıkla tuvalinize uygulayın.</p>
                            </div>
                        </div>

                        <div class="guide-step-card">
                            <div class="step-badge">4</div>
                            <div class="step-info">
                                <h4>📝 Sahibinden & Instagram Açıklaması</h4>
                                <p>Yapay zekanın bölge analizli hazırladığı ilan ve sosyal medya açıklamalarını <strong>"Metni Kopyala"</strong> butonuyla tek tıkla alın.</p>
                            </div>
                        </div>

                        <div class="guide-step-card">
                            <div class="step-badge">5</div>
                            <div class="step-info">
                                <h4>📥 Yüksek Kalitede Çıktı Alın</h4>
                                <p><strong>"Çıktı"</strong> sekmesinden Instagram Post (1:1), Story (9:16) veya Web (16:9) formatında Ultra HD olarak cihazınıza indirin.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    }

})(window);
