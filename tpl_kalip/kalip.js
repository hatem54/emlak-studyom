/* ============================================================
   🖼️ Afiş ve Vitrin Şablon Seti
   10 Adet Özel Mimaride Profesyonel Emlak Kalıbı (İlgi Çekici İlan Metinleri)
============================================================ */

function _kalipInit(){
    const container = document.getElementById('tpl-content-kalip');
    if(!container) {
        setTimeout(_kalipInit, 500);
        return;
    }
    container.innerHTML = '';
    buildKCards();
}

function buildKCards(){
    let grid = document.getElementById('canvaTplGridK');
    if(!grid) {
        grid = document.createElement('div');
        grid.className = 'canva-tpl-grid';
        grid.id = 'canvaTplGridK';
        const cont = document.getElementById('tpl-content-kalip');
        if(cont) cont.appendChild(grid);
    }
    grid.innerHTML = '';
    if(typeof KALIP_CARDS !== 'undefined') {
        KALIP_CARDS.forEach((c, idx) => {
            const card = window.createTemplateCard(c, idx, 'Afiş', (id) => {
                renderKTemplate(id);
            });
            grid.appendChild(card);
        });
    }
}

function renderKTemplate(id){
    if(!id) return;
    if (typeof id === 'object' && id && id.id) id = id.id;
    window.activeCanvaId = id;
    if (typeof activeCanvaId !== 'undefined') activeCanvaId = id;
    window.lastActiveTemplateId = id;
    if (typeof canvaRenderLayer !== 'undefined' && canvaRenderLayer) canvaRenderLayer.dataset.activeTemplateId = id;
    window.isCanvaMode = true;
    isCanvaMode = true;
    if (window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
        window.CanvasEmptyState.dismiss();
    } else {
        const es = document.getElementById('canvasEmptyState');
        if (es) { es.classList.add('is-hidden'); es.style.display = 'none'; }
    }
    if(typeof _kolajTemizle === 'function') _kolajTemizle();
    document.querySelectorAll('.normal-el').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.canva-generated, .canva-panel').forEach(e => e.remove());
    document.querySelectorAll('.template-btn').forEach(b => b.classList.remove('active'));
    
    if(typeof elLogo !== 'undefined' && elLogo && elLogo.src && elLogo.src !== window.location.href) {
        elLogo.style.display = 'block';
        elLogo.style.visibility = 'visible'; 
        if (elLogo.dataset.userDragged !== '1') {
            elLogo.style.top = 'auto'; 
            elLogo.style.left = 'auto'; 
            elLogo.style.bottom = '50px'; 
            elLogo.style.right = '50px';
        }
    }
    
    if(typeof photoLayer !== 'undefined' && photoLayer) photoLayer.style.display = 'none';
    if(typeof canvaRenderLayer !== 'undefined' && canvaRenderLayer) canvaRenderLayer.style.display = 'block';

    const tData = (typeof window.getUnifiedTemplateData === 'function')
        ? window.getUnifiedTemplateData()
        : {
            title: '🔥 4+1 ULTRA LÜKS REZİDANS DAİRE',
            sub: 'Bodrum / Yalıkavak Sınırında • Elit Site İçerisinde',
            price: '8.450.000 ₺',
            badge: '★★★ İSKANLI • HEMEN TAŞINMAYA HAZIR ★★★',
            contact: 'EMLAK STUDYOM | 0532 000 00 00',
            featsLines: ['Geniş Teras Balkonlu & Panoramik Manzaralı', 'Jakuzili Ebeveyn Banyolu & Giyinme Odalı', '2 Araçlık Kapalı Otopark & Çift Asansör', 'Kat Mülkiyetli • Yüksek Krediye Uygun', 'Depreme Dayanıklı C35 Radye Temel']
        };

    const title = tData.title;
    const sub = tData.sub;
    const price = tData.price;
    const badge = tData.badge;
    const contact = tData.contact;
    const featsArr = tData.featsLines || [];

    const cardObj = (typeof KALIP_CARDS !== 'undefined') ? KALIP_CARDS.find(c => c.id === id) : null;
    const poolItems = (window.PhotoStagingArchive && Array.isArray(window.PhotoStagingArchive.items)) ? window.PhotoStagingArchive.items : [];
    
    const getSlotBg = (slotIdx) => {
        let url = null;
        if (poolItems[slotIdx] && poolItems[slotIdx].dataUrl) {
            url = poolItems[slotIdx].dataUrl;
        } else if (poolItems[0] && poolItems[0].dataUrl) {
            url = poolItems[0].dataUrl;
        } else if (typeof uploadedImgUrl !== 'undefined' && uploadedImgUrl) {
            url = uploadedImgUrl;
        } else if (typeof window.getTemplateActiveBg === 'function') {
            const rawBg = window.getTemplateActiveBg(cardObj || 'Afiş');
            return rawBg + ";background-position:50% 50%;background-size:cover;";
        } else {
            url = 'assets/luxury_villa.jpg';
        }
        return "background-image:url('" + url + "');background-position:50% 50%;background-size:cover;background-repeat:no-repeat;";
    };

    const bgImg = (typeof window.getTemplateActiveBg === 'function') ? window.getTemplateActiveBg(cardObj || 'Afiş') : (typeof uploadedImgUrl !== 'undefined' && uploadedImgUrl ? "background-image:url('" + uploadedImgUrl + "')" : "background-image:url('assets/luxury_villa.jpg')");
    const x = document.getElementById('photoXCtrl') ? document.getElementById('photoXCtrl').value : 50;
    const y = document.getElementById('photoYCtrl') ? document.getElementById('photoYCtrl').value : 50;
    const bgPos = bgImg + ";background-position:" + x + "% " + y + "%;background-size:cover;";

    const canvasSize = typeof getCanvasSize === 'function' ? getCanvasSize() : { w: 1080, h: 1080 };
    const fullW = canvasSize.w;
    const fullH = canvasSize.h;
    const scaleMin = v => (typeof window.canvaScaleFont === 'function') ? window.canvaScaleFont(v, fullW, fullH, 1080, 1080) : (v * (Math.min(fullW, fullH) / 1080));
    const aspect = fullW / fullH;
    const isPortrait = aspect < 0.85;
    const isSquare = aspect >= 0.85 && aspect <= 1.15;
    const isStacked = isPortrait || isSquare;
    const kalipCleanLine = (raw) => String(raw || '').replace(/^\s*(?:[•\-\*]+|\d+\))\s*/, '').trim();
    const kalipSpec = (idx, defLabel, defVal) => {
        const line = kalipCleanLine(featsArr[idx]);
        if (!line) return { label: defLabel, value: defVal, full: defVal ? `${defLabel}: ${defVal}` : defLabel };
        if (line.includes(':')) {
            const parts = line.split(':');
            const lbl = parts[0].trim();
            const val = parts.slice(1).join(':').trim();
            return { label: lbl || defLabel, value: val || defVal, full: line };
        }
        const low = line.toLocaleLowerCase('tr-TR');
        if (/(brüt|net|m²|m2)/.test(low)) return { label: defLabel || 'ALAN', value: line, full: line };
        if (/(\d+\s*\+\s*\d+|\boda\b|salon)/.test(low)) return { label: 'ODA SAYISI', value: line, full: line };
        if (/(sıfır|yaş|bina)/.test(low)) return { label: 'BİNA YAŞI', value: line, full: line };
        if (/\bkat\b|katı/.test(low)) return { label: 'KAT DURUMU', value: line, full: line };
        if (/(kombi|doğalgaz|ısıtma|yerden|klima)/.test(low)) return { label: 'ISITMA', value: line, full: line };
        if (/(banyo|wc|ebeveyn)/.test(low)) return { label: 'BANYO', value: line, full: line };
        if (/(arsa|bahçe|müstakil)/.test(low)) return { label: 'ARSA / ALAN', value: line, full: line };
        if (defLabel) return { label: defLabel, value: line, full: line };
        const words = line.split(/\s+/);
        if (words.length >= 2) {
            return { label: words.slice(0, 1).join(' ').toUpperCase(), value: words.slice(1).join(' '), full: line };
        }
        return { label: defLabel, value: line, full: line };
    };
    const kalipLine = (idx, fallback) => kalipCleanLine(featsArr[idx]) || fallback;
    const escKalip = (str) => String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // ============================================================
    // 1. ŞABLON: İstanbul Gold Afiş (Örnek Görsel 1 - Çarpıcı İlan Kurgusu)
    // ============================================================
    if (id === 'canvaK1') {
        const featPillsHtml = featsArr.slice(0, isStacked ? 3 : 4).map(f => `
            <div style="background:rgba(255,255,255,0.1); border-left:5px solid #f59e0b; border-radius:8px; padding:${scaleMin(6)}px ${scaleMin(14)}px; display:flex; align-items:center; justify-content:space-between; margin-bottom:${scaleMin(6)}px; backdrop-filter:blur(5px); box-shadow:0 3px 10px rgba(0,0,0,0.3);">
                <span class="editable-text" style="color:#ffffff; font-size:${scaleMin(17)}px; font-weight:800; letter-spacing:0.5px;">${f}</span>
                <span style="background:#10b981; color:#fff; border-radius:50%; width:${scaleMin(24)}px; height:${scaleMin(24)}px; flex-shrink:0; display:flex; align-items:center; justify-content:center; font-size:${scaleMin(13)}px; font-weight:900;">✓</span>
            </div>
        `).join('');

        canvaRenderLayer.innerHTML = `
        <div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:radial-gradient(circle at 30% 30%, #0c2352 0%, #020a1a 100%);font-family:'Montserrat',sans-serif;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;gap:${scaleMin(12)}px;padding:${scaleMin(22)}px;">
            
            <div style="display:flex; ${isStacked ? 'flex-direction:column;' : ''} width:100%; flex:1; min-height:0; gap:${scaleMin(isStacked ? 10 : 18)}px;">
                <div style="flex:${isStacked ? '0 0 auto' : '0.88'}; display:flex; flex-direction:column; justify-content:space-between;">
                    <div>
                        ${isStacked ? '' : `<div style="font-family:'Great Vibes',cursive; font-size:${scaleMin(56)}px; color:#ffffff; line-height:1; text-shadow:0 4px 15px rgba(0,0,0,0.9);"><span class="editable-text">Ayrıcalıklı Yaşam</span></div>`}
                        <div style="background:linear-gradient(90deg, #f59e0b, #d97706); color:#000; padding:${scaleMin(5)}px ${scaleMin(16)}px; border-radius:20px; font-size:${scaleMin(16)}px; font-weight:900; display:inline-flex; align-items:center; gap:6px; margin-top:${scaleMin(4)}px; box-shadow:0 4px 12px rgba(245,158,11,0.4);">
                            <span>📍</span><span class="editable-text">${sub}</span>
                        </div>
                        <div style="font-family:'Archivo Black',sans-serif; font-size:${scaleMin(isStacked ? 40 : 52)}px; color:#fbbf24; line-height:1.08; margin-top:${scaleMin(6)}px; text-shadow:2px 2px 0 #fff, 4px 4px 0 #b45309, 0 10px 25px rgba(0,0,0,0.9); letter-spacing:-0.5px;">
                            <span class="editable-text">${title}</span>
                        </div>
                        ${isStacked ? '' : `<div style="font-family:'Dancing Script',cursive; font-size:${scaleMin(23)}px; color:#e0f2fe; margin-top:${scaleMin(8)}px; font-style:italic; line-height:1.25;"><span class="editable-text">Panoramik Manzara, Ferah Teras ve Eşsiz Konfor!</span></div>`}
                    </div>

                    <div style="margin-top:${scaleMin(6)}px; ${isSquare ? 'display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;' : ''}">
                        ${featPillsHtml}
                    </div>

                    <div style="background:linear-gradient(135deg, #020c24, #0f172a); border:3px solid #f59e0b; border-radius:14px; padding:${scaleMin(7)}px ${scaleMin(16)}px; display:inline-flex; align-items:center; gap:${scaleMin(10)}px; width:fit-content; box-shadow:0 8px 25px rgba(0,0,0,0.7); margin-top:${scaleMin(4)}px;">
                        <span style="font-size:${scaleMin(26)}px;">🏠</span>
                        <span class="editable-text" style="font-size:${scaleMin(isStacked ? 30 : 34)}px; font-weight:900; color:#fbbf24; letter-spacing:1px; white-space:nowrap;">${price}</span>
                        <span class="editable-text" style="background:#f59e0b; color:#000; font-size:${scaleMin(13)}px; font-weight:900; padding:3px 8px; border-radius:4px;">FIRSAT</span>
                    </div>
                </div>

                <div style="flex:${isStacked ? '1' : '1.25'}; min-height:0; position:relative; display:flex; gap:${scaleMin(8)}px;">
                    <div style="flex:1.25; height:100%; position:relative;">
                        <div class="photo-panel" style="width:100%; height:100%; border:3.5px solid #f59e0b; border-radius:14px; box-shadow:0 10px 30px rgba(0,0,0,0.6); box-sizing:border-box; ${getSlotBg(0)};"></div>
                        <div style="position:absolute; bottom:${scaleMin(10)}px; left:50%; transform:translateX(-50%); background:linear-gradient(135deg, #f59e0b 0%, #fbbf24 50%, #d97706 100%); color:#000; padding:${scaleMin(5)}px ${scaleMin(14)}px; border-radius:30px; font-size:${scaleMin(14)}px; font-weight:900; border:2px solid #ffffff; box-shadow:0 6px 20px rgba(0,0,0,0.8); text-align:center; white-space:nowrap; max-width:90%; overflow:hidden; text-overflow:ellipsis; z-index:10;">
                            <span class="editable-text">${badge}</span>
                        </div>
                    </div>
                    <div style="flex:0.8; display:flex; flex-direction:column; gap:${scaleMin(8)}px;">
                        <div class="photo-panel" style="flex:1; border:3px solid #f59e0b; border-radius:10px; box-shadow:0 8px 20px rgba(0,0,0,0.5); ${getSlotBg(1)};"></div>
                        <div class="photo-panel" style="flex:1; border:3px solid #f59e0b; border-radius:10px; box-shadow:0 8px 20px rgba(0,0,0,0.5); ${getSlotBg(2)};"></div>
                    </div>
                </div>
            </div>

            <div style="flex-shrink:0; display:flex; flex-direction:column; gap:${scaleMin(8)}px;">
                <div style="background:rgba(255,255,255,0.96); border-radius:12px; padding:${scaleMin(7)}px ${scaleMin(10)}px; display:grid; grid-template-columns:repeat(${isPortrait ? 3 : 6}, 1fr); gap:${scaleMin(6)}px; border:2.5px solid #f59e0b; box-shadow:0 6px 20px rgba(0,0,0,0.5); font-family:'Inter','Montserrat',sans-serif;">
                    <div style="text-align:center; color:#0f172a;"><div style="font-size:${scaleMin(19)}px;">📍</div><div style="font-size:${scaleMin(14)}px; font-weight:900;"><span class="editable-text">${escKalip(kalipSpec(0, 'KONUM', sub.split(/[•|,]/)[0].trim()).value || 'MERKEZİ')}</span></div><div style="font-size:${scaleMin(12)}px; color:#475569; font-weight:700;"><span class="editable-text">${escKalip(kalipSpec(0, 'KONUM', 'SEÇKİN').label)}</span></div></div>
                    <div style="text-align:center; color:#0f172a;"><div style="font-size:${scaleMin(19)}px;">📐</div><div style="font-size:${scaleMin(14)}px; font-weight:900;"><span class="editable-text">${escKalip(kalipSpec(1, 'BRÜT', '220 m²').value)}</span></div><div style="font-size:${scaleMin(12)}px; color:#475569; font-weight:700;"><span class="editable-text">${escKalip(kalipSpec(1, 'BRÜT', 'NET ALAN').label)}</span></div></div>
                    <div style="text-align:center; color:#0f172a;"><div style="font-size:${scaleMin(19)}px;">🛏️</div><div style="font-size:${scaleMin(14)}px; font-weight:900;"><span class="editable-text">${escKalip(kalipSpec(2, 'PLAN', '4+1 ODA').value)}</span></div><div style="font-size:${scaleMin(12)}px; color:#475569; font-weight:700;"><span class="editable-text">${escKalip(kalipSpec(2, 'PLAN', 'FERAH YAŞAM').label)}</span></div></div>
                    <div style="text-align:center; color:#0f172a;"><div style="font-size:${scaleMin(19)}px;">🌿</div><div style="font-size:${scaleMin(14)}px; font-weight:900;"><span class="editable-text">${escKalip(kalipSpec(3, 'ARSA', 'MÜSTAKİL').value)}</span></div><div style="font-size:${scaleMin(12)}px; color:#475569; font-weight:700;"><span class="editable-text">${escKalip(kalipSpec(3, 'ARSA', 'BAHÇELİ').label)}</span></div></div>
                    <div style="text-align:center; color:#0f172a;"><div style="font-size:${scaleMin(19)}px;">🚿</div><div style="font-size:${scaleMin(14)}px; font-weight:900;"><span class="editable-text">${escKalip(kalipSpec(4, 'BANYO', 'EBEVEYN').value)}</span></div><div style="font-size:${scaleMin(12)}px; color:#475569; font-weight:700;"><span class="editable-text">${escKalip(kalipSpec(4, 'BANYO', 'KONFOR').label)}</span></div></div>
                    <div style="text-align:center; color:#0f172a;"><div style="font-size:${scaleMin(19)}px;">🏢</div><div style="font-size:${scaleMin(14)}px; font-weight:900;"><span class="editable-text">KAT MÜLK.</span></div><div style="font-size:${scaleMin(12)}px; color:#475569; font-weight:700;"><span class="editable-text">HEMEN TESLİM</span></div></div>
                </div>

                <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:0 ${scaleMin(6)}px;">
                    ${isStacked ? '' : `<div style="font-family:'Inter','Montserrat',sans-serif; font-size:${scaleMin(15)}px; color:#fef08a; font-style:italic; font-weight:600;"><span class="editable-text">${escKalip(badge)}</span></div>`}
                    <div style="font-family:'Inter','Montserrat',sans-serif; font-size:${scaleMin(17)}px; font-weight:900; color:#ffffff; background:rgba(0,0,0,0.65); padding:${scaleMin(6)}px ${scaleMin(16)}px; border-radius:25px; border:1.5px solid #f59e0b; ${isStacked ? 'margin:0 auto;' : ''}">
                        <span class="editable-text" style="white-space:nowrap;">${contact}</span>
                    </div>
                </div>
            </div>
        </div>`;
    }

    // ============================================================
    // 2. ŞABLON: İnfografik Emlak Rehberi (Yatırım Güvence Rehberi)
    // ============================================================
    else if (id === 'canvaK2') {
        canvaRenderLayer.innerHTML = `
        <div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#faf7f2;font-family:'Montserrat',sans-serif;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;">
            
            <div style="display:flex; ${isStacked ? 'flex-direction:column-reverse;' : ''} flex:1; min-height:0; padding:${scaleMin(24)}px ${scaleMin(26)}px; gap:${scaleMin(20)}px; overflow:hidden;">
                
                <div style="flex:${isStacked ? '0 0 auto' : '0.92'}; display:flex; flex-direction:column; justify-content:space-between; gap:${scaleMin(12)}px;">
                    <div>
                        <div style="color:#78350f; font-size:${scaleMin(15.5)}px; font-weight:900; letter-spacing:2.5px; text-transform:uppercase;">
                            <span class="editable-text">${escKalip(badge)}</span>
                        </div>
                        <div style="font-family:'Archivo Black',sans-serif; font-size:${scaleMin(isStacked ? 36 : 50)}px; color:#4a1525; line-height:1.05; margin:${scaleMin(6)}px 0;">
                            <span class="editable-text">${title}</span>
                        </div>
                        <div style="color:#44403c; font-size:${scaleMin(18)}px; line-height:1.35; font-weight:700;">
                            📍 <span class="editable-text">${sub}</span>
                        </div>
                        <div style="width:${scaleMin(78)}px; height:3px; background:#4a1525; margin-top:${scaleMin(12)}px; border-radius:2px;"></div>
                    </div>

                    <div style="${isSquare ? 'display:grid; grid-template-columns:1fr 1fr; gap:10px 14px;' : 'display:flex; flex-direction:column; gap:' + scaleMin(12) + 'px;'}">
                        <div style="display:flex; align-items:center; gap:${scaleMin(12)}px; background:rgba(74,21,37,0.035); border:1px solid rgba(74,21,37,0.1); border-radius:10px; padding:${scaleMin(8)}px ${scaleMin(12)}px;">
                            <div style="width:${scaleMin(44)}px; height:${scaleMin(44)}px; border-radius:50%; background:#4a1525; color:#fff; display:flex; align-items:center; justify-content:center; font-size:${scaleMin(20)}px; flex-shrink:0; box-shadow:0 4px 10px rgba(74,21,37,0.28);">📐</div>
                            <div style="min-width:0;">
                                <div style="font-size:${scaleMin(17)}px; font-weight:900; color:#4a1525;"><span class="editable-text">${escKalip(kalipLine(0, 'DEPREME TAM GÜVENLİ C35 RADYE TEMEL'))}</span></div>
                                ${isSquare ? '' : `<div style="font-size:${scaleMin(14.5)}px; color:#57534e; font-weight:600; margin-top:2px;"><span class="editable-text">${escKalip(kalipLine(1, 'Onaylı statik proje ve yüksek yapı standartları.'))}</span></div>`}
                            </div>
                        </div>

                        <div style="display:flex; align-items:center; gap:${scaleMin(12)}px; background:rgba(74,21,37,0.035); border:1px solid rgba(74,21,37,0.1); border-radius:10px; padding:${scaleMin(8)}px ${scaleMin(12)}px;">
                            <div style="width:${scaleMin(44)}px; height:${scaleMin(44)}px; border-radius:50%; background:#4a1525; color:#fff; display:flex; align-items:center; justify-content:center; font-size:${scaleMin(20)}px; flex-shrink:0; box-shadow:0 4px 10px rgba(74,21,37,0.28);">🛏️</div>
                            <div style="min-width:0;">
                                <div style="font-size:${scaleMin(17)}px; font-weight:900; color:#4a1525;"><span class="editable-text">${escKalip(kalipLine(2, '1. SINIF YERDEN ISITMA & ISI YALITIMI'))}</span></div>
                                ${isSquare ? '' : `<div style="font-size:${scaleMin(14.5)}px; color:#57534e; font-weight:600; margin-top:2px;"><span class="editable-text">Ferah iç planlama ve yüksek konfor mimarisi.</span></div>`}
                            </div>
                        </div>

                        <div style="display:flex; align-items:center; gap:${scaleMin(12)}px; background:rgba(74,21,37,0.035); border:1px solid rgba(74,21,37,0.1); border-radius:10px; padding:${scaleMin(8)}px ${scaleMin(12)}px;">
                            <div style="width:${scaleMin(44)}px; height:${scaleMin(44)}px; border-radius:50%; background:#4a1525; color:#fff; display:flex; align-items:center; justify-content:center; font-size:${scaleMin(20)}px; flex-shrink:0; box-shadow:0 4px 10px rgba(74,21,37,0.28);">🏡</div>
                            <div style="min-width:0;">
                                <div style="font-size:${scaleMin(17)}px; font-weight:900; color:#4a1525;"><span class="editable-text">${escKalip(kalipLine(3, '7/24 GÜVENLİK & AKILLI EV'))}</span></div>
                                ${isSquare ? '' : `<div style="font-size:${scaleMin(14.5)}px; color:#57534e; font-weight:600; margin-top:2px;"><span class="editable-text">Prestijli lokasyon ve yüksek yaşam kalitesi.</span></div>`}
                            </div>
                        </div>

                        <div style="display:flex; align-items:center; gap:${scaleMin(12)}px; background:rgba(74,21,37,0.035); border:1px solid rgba(74,21,37,0.1); border-radius:10px; padding:${scaleMin(8)}px ${scaleMin(12)}px;">
                            <div style="width:${scaleMin(44)}px; height:${scaleMin(44)}px; border-radius:50%; background:#4a1525; color:#fff; display:flex; align-items:center; justify-content:center; font-size:${scaleMin(20)}px; flex-shrink:0; box-shadow:0 4px 10px rgba(74,21,37,0.28);">📑</div>
                            <div style="min-width:0;">
                                <div style="font-size:${scaleMin(17)}px; font-weight:900; color:#4a1525;"><span class="editable-text">${escKalip(kalipLine(4, 'KAT MÜLKİYETLİ & KREDİYE UYGUN'))}</span></div>
                                ${isSquare ? '' : `<div style="font-size:${scaleMin(14.5)}px; color:#57534e; font-weight:600; margin-top:2px;"><span class="editable-text">Eksiksiz iskan belgesi ve sorunsuz tapu devri.</span></div>`}
                            </div>
                        </div>
                    </div>

                    ${isStacked ? `
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; background:rgba(74,21,37,0.06); border:1.5px solid rgba(74,21,37,0.22); border-radius:12px; padding:${scaleMin(10)}px ${scaleMin(16)}px;">
                        <div style="background:#4a1525; color:#fff; font-size:${scaleMin(30)}px; font-weight:900; padding:${scaleMin(7)}px ${scaleMin(20)}px; border-radius:30px; box-shadow:0 6px 18px rgba(74,21,37,0.3);">
                            <span class="editable-text" style="white-space:nowrap;">${price}</span>
                        </div>
                        <div style="font-size:${scaleMin(17)}px; font-weight:900; color:#4a1525;">
                            <span class="editable-text" style="white-space:nowrap;">${contact}</span>
                        </div>
                    </div>
                    ` : `
                    <div style="background:rgba(74,21,37,0.06); border:2px solid #4a1525; border-radius:12px; padding:${scaleMin(12)}px ${scaleMin(16)}px;">
                        <div style="font-size:${scaleMin(15)}px; font-weight:900; color:#4a1525;">💡 <span class="editable-text">BU MÜLKÜN EMSALLERİNDEN FARKI:</span></div>
                        <div style="font-size:${scaleMin(14)}px; color:#292524; font-weight:600; line-height:1.4; margin-top:4px;"><span class="editable-text">Bölgedeki emsallerine göre %25 daha geniş net metrekare, özel iç mimari ve en hızlı prim yapan cadde konumu.</span></div>
                    </div>
                    `}
                </div>

                <div style="flex:${isStacked ? '1; min-height:' + (isSquare ? '44%' : '48%') + ';' : '1.22'}; display:flex; flex-direction:column; justify-content:space-between; align-items:center; position:relative;">
                    <div class="photo-panel" style="width:100%; ${isStacked ? 'flex:1; height:100%;' : 'flex:1;'} border-radius:20px; border:4px solid #ffffff; box-shadow:0 15px 35px rgba(0,0,0,0.18); ${bgPos}; position:relative;">
                        <div style="position:absolute; bottom:${scaleMin(14)}px; left:${scaleMin(14)}px; background:rgba(74,21,37,0.92); color:#fff; border-radius:12px; padding:${scaleMin(8)}px ${scaleMin(16)}px; text-align:left; box-shadow:0 6px 15px rgba(74,21,37,0.4); border:1px solid rgba(253,224,71,0.35);">
                            <div style="font-size:${scaleMin(14)}px; font-weight:900;"><span class="editable-text">ÖZEL MİMARİ</span></div>
                            <div style="font-size:${scaleMin(12)}px; color:#fde047; font-weight:700;"><span class="editable-text">PANORAMİK CEPHE</span></div>
                        </div>
                    </div>

                    ${isStacked ? '' : `
                    <div style="width:100%; display:flex; justify-content:space-between; align-items:center; margin-top:${scaleMin(10)}px; gap:10px;">
                        <div style="background:#4a1525; color:#fff; font-size:${scaleMin(30)}px; font-weight:900; padding:${scaleMin(7)}px ${scaleMin(20)}px; border-radius:35px; display:inline-block; box-shadow:0 8px 25px rgba(74,21,37,0.35);">
                            <span class="editable-text" style="white-space:nowrap;">${price}</span>
                        </div>
                        <div style="font-size:${scaleMin(16)}px; font-weight:900; color:#4a1525;">
                            <span class="editable-text" style="white-space:nowrap;">${contact}</span>
                        </div>
                    </div>
                    `}
                </div>
            </div>

            <div style="background:#3b111f; color:#ffffff; padding:${scaleMin(10)}px ${scaleMin(22)}px;">
                <div style="display:${isPortrait ? 'grid; grid-template-columns:1fr 1fr; gap:6px;' : 'flex; justify-content:space-around;'} font-size:${scaleMin(14.5)}px; font-weight:900; border-bottom:1px solid rgba(255,255,255,0.25); padding-bottom:${scaleMin(8)}px;">
                    <div>🛡️ <span class="editable-text">TAM İSKANLI</span></div>
                    <div>🌿 <span class="editable-text">DOĞA &amp; ŞEHİR MANZARALI</span></div>
                    <div>📈 <span class="editable-text">YÜKSEK PRİM POTANSİYELİ</span></div>
                    <div>🚗 <span class="editable-text">NUMARALI KAPALI OTOPARK</span></div>
                </div>
                <div style="text-align:center; font-size:${scaleMin(13.5)}px; color:#fef08a; font-style:italic; margin-top:${scaleMin(6)}px; font-weight:600;">
                    <span class="editable-text">— Değer Katan Gayrimenkuller, Güven Veren Profesyonel Hizmet —</span>
                </div>
            </div>
        </div>`;
    }

    // ============================================================
    // 3. ŞABLON: Lüks Magazin Editoryal (Architectural Digest)
    // ============================================================
    else if (id === 'canvaK3') {
        canvaRenderLayer.innerHTML = `
        <div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#faf8f5;font-family:'Playfair Display',serif;display:flex;${isPortrait ? 'flex-direction:column;' : ''}box-sizing:border-box;">
            
            <div style="flex:${isPortrait ? '0 0 45%' : '1.08'}; position:relative; overflow:hidden;">
                <div class="photo-panel" style="width:100%; height:100%; ${bgPos};"></div>
                <div style="position:absolute; inset:${scaleMin(18)}px; border:1.5px solid rgba(212,175,55,0.85); pointer-events:none; z-index:2;"></div>
                <div style="position:absolute; top:${scaleMin(32)}px; left:${scaleMin(32)}px; background:rgba(15,23,42,0.84); color:#facc15; padding:${scaleMin(7)}px ${scaleMin(18)}px; font-family:'Montserrat',sans-serif; font-size:${scaleMin(14)}px; font-weight:800; letter-spacing:2px; border:1px solid rgba(212,175,55,0.55); border-radius:4px; z-index:10;">
                    <span class="editable-text">VIP PORTFÖY • ÖZEL DOSYA</span>
                </div>
            </div>

            <div style="flex:${isPortrait ? '1' : '0.92'}; padding:${scaleMin(isPortrait ? 24 : 44)}px ${scaleMin(isPortrait ? 28 : 42)}px; display:flex; flex-direction:column; justify-content:space-between; box-sizing:border-box; font-family:'Montserrat',sans-serif; background:linear-gradient(180deg, #fcfaf6 0%, #f5f0e6 100%); border-${isPortrait ? 'top' : 'left'}:1.5px solid #e7decb;">
                <div>
                    <div style="display:inline-block; background:rgba(212,175,55,0.16); border-left:3.5px solid #b45309; color:#854d0e; font-size:${scaleMin(14)}px; font-weight:900; letter-spacing:3px; text-transform:uppercase; padding:${scaleMin(5)}px ${scaleMin(12)}px; border-radius:0 6px 6px 0;">
                        <span class="editable-text">${escKalip(badge)}</span>
                    </div>
                    <div style="font-family:'Playfair Display',serif; font-size:${scaleMin(isPortrait ? 48 : 58)}px; color:#0f172a; line-height:1.06; margin-top:${scaleMin(12)}px; font-weight:900; letter-spacing:-0.5px;">
                        <span class="editable-text">${title}</span>
                    </div>
                    <div style="color:#475569; font-size:${scaleMin(isPortrait ? 18 : 20)}px; margin-top:${scaleMin(10)}px; letter-spacing:0.6px; font-weight:700;">
                        📍 <span class="editable-text">${sub}</span>
                    </div>
                    <div style="width:${scaleMin(96)}px; height:3.5px; background:linear-gradient(90deg, #b45309, #eab308); margin-top:${scaleMin(16)}px; border-radius:2px;"></div>
                </div>

                <div style="display:grid; grid-template-columns:1fr 1fr; gap:${scaleMin(isPortrait ? 10 : 14)}px; margin:${scaleMin(isPortrait ? 12 : 18)}px 0;">
                    <div style="background:#ffffff; border:1px solid #e7e0d2; border-left:3.5px solid #ca8a04; border-radius:8px; padding:${scaleMin(10)}px ${scaleMin(14)}px; box-shadow:0 2px 8px rgba(15,23,42,0.04);">
                        <div style="color:#854d0e; font-size:${scaleMin(11.5)}px; font-weight:800; letter-spacing:1.2px; text-transform:uppercase;"><span class="editable-text">${escKalip(kalipSpec(0, 'BRÜT ALAN', '320 m²').label)}</span></div>
                        <div style="font-weight:900; font-size:${scaleMin(19)}px; color:#0f172a; margin-top:3px;"><span class="editable-text">${escKalip(kalipSpec(0, 'BRÜT ALAN', '320 m²').value)}</span></div>
                    </div>
                    <div style="background:#ffffff; border:1px solid #e7e0d2; border-left:3.5px solid #ca8a04; border-radius:8px; padding:${scaleMin(10)}px ${scaleMin(14)}px; box-shadow:0 2px 8px rgba(15,23,42,0.04);">
                        <div style="color:#854d0e; font-size:${scaleMin(11.5)}px; font-weight:800; letter-spacing:1.2px; text-transform:uppercase;"><span class="editable-text">${escKalip(kalipSpec(1, 'ODA PLANI', '4+1').label)}</span></div>
                        <div style="font-weight:900; font-size:${scaleMin(19)}px; color:#0f172a; margin-top:3px;"><span class="editable-text">${escKalip(kalipSpec(1, 'ODA PLANI', '4+1').value)}</span></div>
                    </div>
                    <div style="background:#ffffff; border:1px solid #e7e0d2; border-left:3.5px solid #ca8a04; border-radius:8px; padding:${scaleMin(10)}px ${scaleMin(14)}px; box-shadow:0 2px 8px rgba(15,23,42,0.04);">
                        <div style="color:#854d0e; font-size:${scaleMin(11.5)}px; font-weight:800; letter-spacing:1.2px; text-transform:uppercase;"><span class="editable-text">${escKalip(kalipSpec(2, 'BİNA YAŞI', 'Sıfır').label)}</span></div>
                        <div style="font-weight:900; font-size:${scaleMin(19)}px; color:#0f172a; margin-top:3px;"><span class="editable-text">${escKalip(kalipSpec(2, 'BİNA YAŞI', 'Sıfır').value)}</span></div>
                    </div>
                    <div style="background:#ffffff; border:1px solid #e7e0d2; border-left:3.5px solid #ca8a04; border-radius:8px; padding:${scaleMin(10)}px ${scaleMin(14)}px; box-shadow:0 2px 8px rgba(15,23,42,0.04);">
                        <div style="color:#854d0e; font-size:${scaleMin(11.5)}px; font-weight:800; letter-spacing:1.2px; text-transform:uppercase;"><span class="editable-text">${escKalip(kalipSpec(3, 'KAT DURUMU', '5. Kat').label)}</span></div>
                        <div style="font-weight:900; font-size:${scaleMin(19)}px; color:#0f172a; margin-top:3px;"><span class="editable-text">${escKalip(kalipSpec(3, 'KAT DURUMU', '5. Kat').value)}</span></div>
                    </div>
                    <div style="background:#ffffff; border:1px solid #e7e0d2; border-left:3.5px solid #ca8a04; border-radius:8px; padding:${scaleMin(10)}px ${scaleMin(14)}px; box-shadow:0 2px 8px rgba(15,23,42,0.04);">
                        <div style="color:#854d0e; font-size:${scaleMin(11.5)}px; font-weight:800; letter-spacing:1.2px; text-transform:uppercase;"><span class="editable-text">${escKalip(kalipSpec(4, 'ISITMA', 'Kombi').label)}</span></div>
                        <div style="font-weight:900; font-size:${scaleMin(19)}px; color:#0f172a; margin-top:3px;"><span class="editable-text">${escKalip(kalipSpec(4, 'ISITMA', 'Kombi').value)}</span></div>
                    </div>
                    <div style="background:#ffffff; border:1px solid #e7e0d2; border-left:3.5px solid #ca8a04; border-radius:8px; padding:${scaleMin(10)}px ${scaleMin(14)}px; box-shadow:0 2px 8px rgba(15,23,42,0.04);">
                        <div style="color:#854d0e; font-size:${scaleMin(11.5)}px; font-weight:800; letter-spacing:1.2px; text-transform:uppercase;"><span class="editable-text">TAPU DURUMU</span></div>
                        <div style="font-weight:900; font-size:${scaleMin(19)}px; color:#0f172a; margin-top:3px;"><span class="editable-text">Hemen Teslim</span></div>
                    </div>
                </div>

                <div>
                    <div style="background:#0f172a; border-left:5px solid #eab308; border-radius:10px; padding:${scaleMin(14)}px ${scaleMin(22)}px; display:flex; align-items:center; justify-content:space-between; gap:${scaleMin(12)}px; box-shadow:0 10px 28px rgba(15,23,42,0.14);">
                        <span class="editable-text" style="font-size:${scaleMin(13)}px; font-weight:800; color:#fde047; letter-spacing:2px; text-transform:uppercase;">SATIŞ BEDELİ</span>
                        <span class="editable-text" style="font-family:'Playfair Display',serif; font-size:${scaleMin(isPortrait ? 40 : 46)}px; color:#ffffff; font-weight:900; white-space:nowrap;">${price}</span>
                    </div>
                    <div style="margin-top:${scaleMin(14)}px; padding-top:${scaleMin(12)}px; padding-right:${scaleMin(160)}px; border-top:1.5px solid #d6cbb5; font-size:${scaleMin(18)}px; font-weight:800; color:#334155;">
                        <span class="editable-text" style="white-space:nowrap;">${contact}</span>
                    </div>
                </div>
            </div>
        </div>`;
    }

    // ============================================================
    // 4. ŞABLON: 3-Fotoğraflı Vitrin İlanı (Baskı Formatı)
    // ============================================================
    else if (id === 'canvaK4') {
        canvaRenderLayer.innerHTML = `
        <div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#ffffff;font-family:'Montserrat',sans-serif;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;padding:${scaleMin(20)}px;">
            
            <div style="background:linear-gradient(90deg, #dc2626, #991b1b); color:#ffffff; padding:${scaleMin(10)}px ${scaleMin(20)}px; border-radius:10px; display:flex; justify-content:space-between; align-items:center; box-shadow:0 4px 14px rgba(220,38,38,0.4);">
                <span class="editable-text" style="font-size:${scaleMin(17)}px; font-weight:900; letter-spacing:1px;">${escKalip(badge)}</span>
                <span class="editable-text" style="font-size:${scaleMin(14)}px; font-weight:800; background:rgba(0,0,0,0.3); padding:3px 10px; border-radius:6px;">TEK YETKİLİ</span>
            </div>

            <div style="margin:${scaleMin(6)}px 0 0 0;">
                <div style="font-family:'Archivo Black',sans-serif; font-size:${scaleMin(isPortrait ? 36 : 42)}px; color:#0f172a; line-height:1.05;">
                    <span class="editable-text">${title}</span>
                </div>
                <div style="font-size:${scaleMin(17)}px; color:#475569; font-weight:800; margin-top:3px;">
                    📍 <span class="editable-text">${sub}</span>
                </div>
            </div>

            <div style="display:flex; gap:${scaleMin(10)}px; flex:1; min-height:${isPortrait ? '48%' : '50%'}; margin:${scaleMin(6)}px 0;">
                <div class="photo-panel" style="flex:1.4; height:100%; border-radius:10px; border:2.5px solid #cbd5e1; ${getSlotBg(0)}; position:relative;">
                    <div style="position:absolute; bottom:8px; left:8px; background:rgba(0,0,0,0.75); color:#fff; font-size:${scaleMin(13)}px; font-weight:900; padding:3px 8px; border-radius:4px; z-index:10;"><span class="editable-text">ANA GÖRSEL</span></div>
                </div>
                <div style="flex:0.8; display:flex; flex-direction:column; gap:${scaleMin(10)}px;">
                    <div class="photo-panel" style="flex:1; border-radius:10px; border:2.5px solid #cbd5e1; ${getSlotBg(1)}; position:relative;">
                        <div style="position:absolute; bottom:8px; left:8px; background:rgba(0,0,0,0.75); color:#fff; font-size:${scaleMin(13)}px; font-weight:900; padding:3px 8px; border-radius:4px; z-index:10;"><span class="editable-text">DETAY 1</span></div>
                    </div>
                    <div class="photo-panel" style="flex:1; border-radius:10px; border:2.5px solid #cbd5e1; ${getSlotBg(2)}; position:relative;">
                        <div style="position:absolute; bottom:8px; left:8px; background:rgba(0,0,0,0.75); color:#fff; font-size:${scaleMin(13)}px; font-weight:900; padding:3px 8px; border-radius:4px; z-index:10;"><span class="editable-text">DETAY 2</span></div>
                    </div>
                </div>
            </div>

            <div style="display:grid; grid-template-columns:repeat(${isPortrait ? 3 : 6}, 1fr); gap:${scaleMin(8)}px; height:auto;">
                <div style="background:#f1f5f9; border-radius:8px; padding:${scaleMin(8)}px; text-align:center;"><div style="font-size:${scaleMin(12)}px; color:#64748b; font-weight:700;"><span class="editable-text">${escKalip(kalipSpec(0, 'BRÜT', '175 m²').label)}</span></div><div style="font-size:${scaleMin(16)}px; font-weight:900; color:#0f172a;"><span class="editable-text">${escKalip(kalipSpec(0, 'BRÜT', '175 m²').value)}</span></div></div>
                <div style="background:#f1f5f9; border-radius:8px; padding:${scaleMin(8)}px; text-align:center;"><div style="font-size:${scaleMin(12)}px; color:#64748b; font-weight:700;"><span class="editable-text">${escKalip(kalipSpec(1, 'NET', '155 m²').label)}</span></div><div style="font-size:${scaleMin(16)}px; font-weight:900; color:#0f172a;"><span class="editable-text">${escKalip(kalipSpec(1, 'NET', '155 m²').value)}</span></div></div>
                <div style="background:#f1f5f9; border-radius:8px; padding:${scaleMin(8)}px; text-align:center;"><div style="font-size:${scaleMin(12)}px; color:#64748b; font-weight:700;"><span class="editable-text">${escKalip(kalipSpec(2, 'ARSA', '500 m²').label)}</span></div><div style="font-size:${scaleMin(16)}px; font-weight:900; color:#0f172a;"><span class="editable-text">${escKalip(kalipSpec(2, 'ARSA', '500 m²').value)}</span></div></div>
                <div style="background:#f1f5f9; border-radius:8px; padding:${scaleMin(8)}px; text-align:center;"><div style="font-size:${scaleMin(12)}px; color:#64748b; font-weight:700;"><span class="editable-text">${escKalip(kalipSpec(3, 'ODA', '3+1').label)}</span></div><div style="font-size:${scaleMin(16)}px; font-weight:900; color:#0f172a;"><span class="editable-text">${escKalip(kalipSpec(3, 'ODA', '3+1').value)}</span></div></div>
                <div style="background:#f1f5f9; border-radius:8px; padding:${scaleMin(8)}px; text-align:center;"><div style="font-size:${scaleMin(12)}px; color:#64748b; font-weight:700;"><span class="editable-text">${escKalip(kalipSpec(4, 'BANYO', '2 Banyo').label)}</span></div><div style="font-size:${scaleMin(16)}px; font-weight:900; color:#0f172a;"><span class="editable-text">${escKalip(kalipSpec(4, 'BANYO', '2 Banyo').value)}</span></div></div>
                <div style="background:#f1f5f9; border-radius:8px; padding:${scaleMin(8)}px; text-align:center;"><div style="font-size:${scaleMin(12)}px; color:#64748b; font-weight:700;"><span class="editable-text">DURUM</span></div><div style="font-size:${scaleMin(16)}px; font-weight:900; color:#16a34a;"><span class="editable-text">Satışa Hazır</span></div></div>
            </div>

            <div style="display:flex; ${isPortrait ? 'flex-direction:column; gap:10px; align-items:stretch; text-align:center;' : 'justify-content:space-between; align-items:center;'} background:#0f172a; padding:${scaleMin(12)}px ${scaleMin(20)}px; border-radius:10px; margin-top:${scaleMin(6)}px;">
                <div style="background:#facc15; color:#000; font-size:${scaleMin(isPortrait ? 30 : 36)}px; font-weight:900; padding:${scaleMin(6)}px ${scaleMin(18)}px; border-radius:8px; display:inline-flex; align-items:center; justify-content:center; gap:8px;">
                    <span>🏠</span><span class="editable-text" style="white-space:nowrap;">${price}</span>
                </div>
                <div style="text-align:${isPortrait ? 'center' : 'right'};">
                    <div style="color:#facc15; font-size:${scaleMin(13)}px; font-weight:800;"><span class="editable-text">PAZARLIK PAYI VARDIR • HEMEN ARAYIN</span></div>
                    <div style="color:#ffffff; font-size:${scaleMin(18)}px; font-weight:900;"><span class="editable-text" style="white-space:nowrap;">${contact}</span></div>
                </div>
            </div>
        </div>`;
    }

    // ============================================================
    // 5. ŞABLON: Panoramik Alt Bant & Modern Glassmorphism
    // ============================================================
    else if (id === 'canvaK5') {
        canvaRenderLayer.innerHTML = `
        <div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#0f172a;font-family:'Montserrat',sans-serif;box-sizing:border-box;">
            <div class="photo-panel" style="width:100%; height:100%; ${bgPos};"></div>
            
            <div style="position:absolute; top:${scaleMin(24)}px; left:${scaleMin(24)}px; right:${scaleMin(24)}px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; z-index:10;">
                <div style="background:rgba(15,23,42,0.88); backdrop-filter:blur(10px); color:#fff; font-size:${scaleMin(15)}px; font-weight:900; padding:${scaleMin(8)}px ${scaleMin(18)}px; border-radius:25px; border:1.5px solid rgba(255,255,255,0.25);">
                    <span class="editable-text">${escKalip(badge)}</span>
                </div>
                <div style="background:rgba(15,23,42,0.88); backdrop-filter:blur(10px); color:#38bdf8; font-size:${scaleMin(15)}px; font-weight:900; padding:${scaleMin(8)}px ${scaleMin(18)}px; border-radius:25px; border:1.5px solid rgba(255,255,255,0.25);">
                    📍 <span class="editable-text">${escKalip(sub)}</span>
                </div>
            </div>

            <div style="position:absolute; bottom:${scaleMin(24)}px; left:${scaleMin(24)}px; right:${scaleMin(24)}px; background:rgba(15,23,42,0.92); backdrop-filter:blur(25px); border:1.5px solid rgba(255,255,255,0.25); border-radius:22px; padding:${scaleMin(20)}px ${scaleMin(26)}px; display:flex; ${isPortrait ? 'flex-direction:column; align-items:stretch; gap:14px;' : 'justify-content:space-between; align-items:center; gap:16px;'} box-shadow:0 25px 60px rgba(0,0,0,0.7); z-index:10;">
                <div style="flex:1.2; min-width:0;">
                    <div style="font-family:'Archivo Black',sans-serif; font-size:${scaleMin(isPortrait ? 34 : 38)}px; color:#ffffff; line-height:1.05;">
                        <span class="editable-text">${title}</span>
                    </div>
                    <div style="font-size:${scaleMin(16)}px; color:#cbd5e1; font-weight:700; margin-top:${scaleMin(6)}px;">
                        📍 <span class="editable-text">${sub}</span>
                    </div>
                </div>

                <div style="flex:1.15; display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:${scaleMin(10)}px; align-items:center; ${isPortrait ? 'border-top:1.5px solid rgba(255,255,255,0.2); border-bottom:1.5px solid rgba(255,255,255,0.2); padding:10px 0;' : 'border-left:1.5px solid rgba(255,255,255,0.2); border-right:1.5px solid rgba(255,255,255,0.2); padding:0 ' + scaleMin(16) + 'px;'}">
                    <div style="text-align:center;"><div style="font-size:${scaleMin(13)}px; font-weight:900; color:#38bdf8; letter-spacing:0.8px; white-space:nowrap;"><span class="editable-text">ALAN</span></div><div style="font-size:${scaleMin(15)}px; color:#f8fafc; font-weight:800; margin-top:4px; line-height:1.25;"><span class="editable-text">${escKalip(kalipSpec(0, 'BRÜT', '240 m²').value)}</span></div></div>
                    <div style="text-align:center;"><div style="font-size:${scaleMin(13)}px; font-weight:900; color:#38bdf8; letter-spacing:0.8px; white-space:nowrap;"><span class="editable-text">ODA</span></div><div style="font-size:${scaleMin(15)}px; color:#f8fafc; font-weight:800; margin-top:4px; line-height:1.25;"><span class="editable-text">${escKalip(kalipSpec(1, 'ODA', '3+1').value)}</span></div></div>
                    <div style="text-align:center;"><div style="font-size:${scaleMin(13)}px; font-weight:900; color:#38bdf8; letter-spacing:0.8px; white-space:nowrap;"><span class="editable-text">KAT</span></div><div style="font-size:${scaleMin(15)}px; color:#f8fafc; font-weight:800; margin-top:4px; line-height:1.25;"><span class="editable-text">${escKalip(kalipSpec(3, 'KAT', '5. Kat').value)}</span></div></div>
                    <div style="text-align:center;"><div style="font-size:${scaleMin(13)}px; font-weight:900; color:#38bdf8; letter-spacing:0.8px; white-space:nowrap;"><span class="editable-text">ISITMA</span></div><div style="font-size:${scaleMin(15)}px; color:#f8fafc; font-weight:800; margin-top:4px; line-height:1.25;"><span class="editable-text">${escKalip(kalipSpec(4, 'ISITMA', 'Kombi').value)}</span></div></div>
                </div>

                <div style="flex:0.9; ${isPortrait ? 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;' : 'text-align:right;'}">
                    <div style="font-size:${scaleMin(isPortrait ? 32 : 36)}px; font-weight:900; color:#38bdf8; text-shadow:0 0 25px rgba(56,189,248,0.6);">
                        <span class="editable-text" style="white-space:nowrap;">${price}</span>
                    </div>
                    <div style="background:#38bdf8; color:#0f172a; font-size:${scaleMin(16)}px; font-weight:900; padding:${scaleMin(8)}px ${scaleMin(18)}px; border-radius:25px; display:inline-block; margin-top:${isPortrait ? '0' : scaleMin(6) + 'px'};">
                        <span class="editable-text" style="white-space:nowrap;">${contact}</span>
                    </div>
                </div>
            </div>
        </div>`;
    }

    // ============================================================
    // 6. ŞABLON: Çapraz Dinamik Kesim (Diagonal Geometric)
    // ============================================================
    else if (id === 'canvaK6') {
        if (isPortrait) {
            canvaRenderLayer.innerHTML = `
            <div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#064e3b;font-family:'Montserrat',sans-serif;box-sizing:border-box;">
                <div class="photo-panel" style="width:100%; height:56%; position:absolute; left:0; top:0; ${bgPos}; clip-path:polygon(0 0, 100% 0, 100% 88%, 0 100%);"></div>
                <div style="position:absolute; left:0; bottom:0; width:100%; height:48%; background:linear-gradient(135deg, #064e3b 0%, #022c22 100%); clip-path:polygon(0 12%, 100% 0, 100% 100%, 0 100%); z-index:2;"></div>
                <div style="position:absolute; left:${scaleMin(28)}px; right:${scaleMin(28)}px; bottom:${scaleMin(24)}px; top:52%; z-index:5; display:flex; flex-direction:column; justify-content:space-evenly;">
                    <div>
                        <div style="background:#fbbf24; color:#000; font-size:${scaleMin(14)}px; font-weight:900; padding:5px 14px; border-radius:5px; display:inline-block; letter-spacing:1.5px;"><span class="editable-text">${escKalip(badge)}</span></div>
                        <div style="font-family:'Archivo Black',sans-serif; font-size:${scaleMin(42)}px; color:#ffffff; line-height:1.05; margin-top:${scaleMin(8)}px;"><span class="editable-text">${title}</span></div>
                        <div style="font-size:${scaleMin(16)}px; color:#a7f3d0; margin-top:${scaleMin(4)}px; font-weight:700;">📍 <span class="editable-text">${sub}</span></div>
                        <div style="display:flex; flex-direction:column; gap:${scaleMin(8)}px; margin-top:${scaleMin(12)}px;">
                            <div style="display:flex; align-items:center; gap:10px; color:#fff; font-size:${scaleMin(16)}px; font-weight:800;"><span style="color:#fbbf24;">◆</span> <span class="editable-text">${escKalip(kalipLine(0, '450 m² Özel Peyzajlı Bahçe'))}</span></div>
                            <div style="display:flex; align-items:center; gap:10px; color:#fff; font-size:${scaleMin(16)}px; font-weight:800;"><span style="color:#fbbf24;">◆</span> <span class="editable-text">${escKalip(kalipLine(1, 'Entegre Akıllı Ev Otomasyonu'))}</span></div>
                            <div style="display:flex; align-items:center; gap:10px; color:#fff; font-size:${scaleMin(16)}px; font-weight:800;"><span style="color:#fbbf24;">◆</span> <span class="editable-text">${escKalip(kalipLine(2, 'Yerden Isıtma & Döküm Şömine'))}</span></div>
                            <div style="display:flex; align-items:center; gap:10px; color:#fff; font-size:${scaleMin(16)}px; font-weight:800;"><span style="color:#fbbf24;">◆</span> <span class="editable-text">${escKalip(kalipLine(3, 'Kat Mülkiyetli & Masrafsız Sıfır'))}</span></div>
                        </div>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                        <div style="background:#fbbf24; color:#000; font-size:${scaleMin(32)}px; font-weight:900; padding:${scaleMin(8)}px ${scaleMin(18)}px; border-radius:10px; display:inline-block;"><span class="editable-text" style="white-space:nowrap;">${price}</span></div>
                        <div style="color:#ffffff; font-size:${scaleMin(16)}px; font-weight:900;"><span class="editable-text" style="white-space:nowrap;">${contact}</span></div>
                    </div>
                </div>
            </div>`;
        } else {
            canvaRenderLayer.innerHTML = `
            <div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#064e3b;font-family:'Montserrat',sans-serif;box-sizing:border-box;">
                <div class="photo-panel" style="width:100%; height:100%; position:absolute; left:0; top:0; ${bgPos}; clip-path:polygon(30% 0, 100% 0, 100% 100%, 0% 100%);"></div>
                <div style="position:absolute; left:0; top:0; width:56%; height:100%; background:linear-gradient(135deg, #064e3b 0%, #022c22 100%); clip-path:polygon(0 0, 100% 0, 62% 100%, 0 100%); z-index:2;"></div>
                <div style="position:absolute; left:${scaleMin(32)}px; top:${scaleMin(32)}px; bottom:${scaleMin(32)}px; width:48%; z-index:5; display:flex; flex-direction:column; justify-content:space-between;">
                    <div>
                        <div style="background:#fbbf24; color:#000; font-size:${scaleMin(13)}px; font-weight:900; padding:5px 14px; border-radius:5px; display:inline-block; letter-spacing:1.5px;"><span class="editable-text">${escKalip(badge)}</span></div>
                        <div style="font-family:'Archivo Black',sans-serif; font-size:${scaleMin(48)}px; color:#ffffff; line-height:1.05; margin-top:${scaleMin(14)}px;"><span class="editable-text">${title}</span></div>
                        <div style="font-size:${scaleMin(17)}px; color:#a7f3d0; margin-top:${scaleMin(8)}px; font-weight:700;">📍 <span class="editable-text">${sub}</span></div>
                        <div style="display:flex; flex-direction:column; gap:${scaleMin(12)}px; margin-top:${scaleMin(22)}px;">
                            <div style="display:flex; align-items:center; gap:10px; color:#fff; font-size:${scaleMin(17)}px; font-weight:800;"><span style="color:#fbbf24;">◆</span> <span class="editable-text">${escKalip(kalipLine(0, '450 m² Özel Peyzajlı Bahçe'))}</span></div>
                            <div style="display:flex; align-items:center; gap:10px; color:#fff; font-size:${scaleMin(17)}px; font-weight:800;"><span style="color:#fbbf24;">◆</span> <span class="editable-text">${escKalip(kalipLine(1, 'Entegre Akıllı Ev Otomasyonu'))}</span></div>
                            <div style="display:flex; align-items:center; gap:10px; color:#fff; font-size:${scaleMin(17)}px; font-weight:800;"><span style="color:#fbbf24;">◆</span> <span class="editable-text">${escKalip(kalipLine(2, 'Yerden Isıtma & Döküm Şömine'))}</span></div>
                            <div style="display:flex; align-items:center; gap:10px; color:#fff; font-size:${scaleMin(17)}px; font-weight:800;"><span style="color:#fbbf24;">◆</span> <span class="editable-text">${escKalip(kalipLine(3, 'Kat Mülkiyetli & Masrafsız Sıfır'))}</span></div>
                        </div>
                    </div>
                    <div>
                        <div style="background:#fbbf24; color:#000; font-size:${scaleMin(36)}px; font-weight:900; padding:${scaleMin(10)}px ${scaleMin(22)}px; border-radius:10px; display:inline-block; box-shadow:0 8px 25px rgba(0,0,0,0.6);">
                            <span class="editable-text" style="white-space:nowrap;">${price}</span>
                        </div>
                        <div style="margin-top:${scaleMin(12)}px; color:#ffffff; font-size:${scaleMin(17)}px; font-weight:900;">
                            <span class="editable-text" style="white-space:nowrap;">${contact}</span>
                        </div>
                    </div>
                </div>
            </div>`;
        }
    }

    // ============================================================
    // 7. ŞABLON: Arsa & İmar Teknik Blueprint (Ada / Parsel Planı)
    // ============================================================
    else if (id === 'canvaK7') {
        canvaRenderLayer.innerHTML = `
        <div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#0a192f;font-family:'Space Grotesk',sans-serif;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;padding:${scaleMin(24)}px;">
            
            <div style="border-bottom:2.5px solid #38bdf8; padding-bottom:${scaleMin(10)}px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
                <div style="min-width:0; flex:1;">
                    <div style="font-size:${scaleMin(14)}px; color:#38bdf8; letter-spacing:2px; font-weight:900;"><span class="editable-text">${escKalip(badge)}</span></div>
                    <div style="font-family:'Archivo Black',sans-serif; font-size:${scaleMin(isPortrait ? 32 : 40)}px; color:#ffffff; line-height:1.05; margin-top:4px;">
                        <span class="editable-text">${title}</span>
                    </div>
                </div>
                <div style="background:rgba(56,189,248,0.18); border:1.5px solid #38bdf8; border-radius:8px; padding:${scaleMin(8)}px ${scaleMin(14)}px; text-align:right; flex-shrink:0;">
                    <div style="font-size:${scaleMin(12)}px; color:#cbd5e1; font-weight:700;"><span class="editable-text">LOKASYON:</span></div>
                    <div style="font-size:${scaleMin(15)}px; font-weight:900; color:#38bdf8;"><span class="editable-text">${sub}</span></div>
                </div>
            </div>

            <div style="display:flex; ${isStacked ? 'flex-direction:column;' : ''} flex:1; min-height:0; gap:${scaleMin(14)}px; margin:${scaleMin(6)}px 0;">
                <div class="photo-panel" style="flex:${isStacked ? '1.35; min-height:46%;' : '1.4'}; width:100%; height:100%; border:2.5px solid #38bdf8; border-radius:10px; ${bgPos}; position:relative;">
                    <div style="position:absolute; top:8px; left:8px; color:#38bdf8; font-size:${scaleMin(18)}px;">+</div>
                    <div style="position:absolute; top:8px; right:8px; color:#38bdf8; font-size:${scaleMin(18)}px;">+</div>
                    <div style="position:absolute; bottom:8px; left:8px; color:#38bdf8; font-size:${scaleMin(18)}px;">+</div>
                    <div style="position:absolute; bottom:8px; right:8px; color:#38bdf8; font-size:${scaleMin(18)}px;">+</div>
                </div>

                <div style="flex:${isStacked ? '0 0 auto' : '0.8'}; background:rgba(15,23,42,0.85); border:1.5px solid rgba(56,189,248,0.35); border-radius:10px; padding:${scaleMin(12)}px; display:flex; flex-direction:column; justify-content:space-between;">
                    <div style="font-size:${scaleMin(16)}px; font-weight:900; color:#38bdf8; border-bottom:1.5px dashed #38bdf8; padding-bottom:6px;"><span class="editable-text">MÜLK &amp; TEKNİK BİLGİLER</span></div>
                    
                    <div style="display:flex; flex-direction:column; gap:${scaleMin(isSquare ? 5 : 8)}px; margin:${scaleMin(6)}px 0;">
                        <div style="display:flex; justify-content:space-between; font-size:${scaleMin(15)}px; gap:8px;"><span style="color:#94a3b8; font-weight:700;">📌 <span class="editable-text">ÖZELLİK 1:</span></span><span class="editable-text" style="color:#fff; font-weight:900; text-align:right;">${escKalip(kalipLine(0, '204 Ada / 12 Parsel'))}</span></div>
                        <div style="display:flex; justify-content:space-between; font-size:${scaleMin(15)}px; gap:8px;"><span style="color:#94a3b8; font-weight:700;">📐 <span class="editable-text">ÖZELLİK 2:</span></span><span class="editable-text" style="color:#fff; font-weight:900; text-align:right;">${escKalip(kalipLine(1, '2.450 m² Müstakil'))}</span></div>
                        <div style="display:flex; justify-content:space-between; font-size:${scaleMin(15)}px; gap:8px;"><span style="color:#94a3b8; font-weight:700;">🏗️ <span class="editable-text">ÖZELLİK 3:</span></span><span class="editable-text" style="color:#fff; font-weight:900; text-align:right;">${escKalip(kalipLine(2, 'Emsal: 1.60 • Hmax: Serbest'))}</span></div>
                        <div style="display:flex; justify-content:space-between; font-size:${scaleMin(15)}px; gap:8px;"><span style="color:#94a3b8; font-weight:700;">🛣️ <span class="editable-text">ÖZELLİK 4:</span></span><span class="editable-text" style="color:#fff; font-weight:900; text-align:right;">${escKalip(kalipLine(3, 'Ana Bulvara Cephe'))}</span></div>
                        <div style="display:flex; justify-content:space-between; font-size:${scaleMin(15)}px; gap:8px;"><span style="color:#94a3b8; font-weight:700;">⚡ <span class="editable-text">ÖZELLİK 5:</span></span><span class="editable-text" style="color:#10b981; font-weight:900; text-align:right;">${escKalip(kalipLine(4, 'Elektrik, Su, Fiber Hazır'))}</span></div>
                    </div>

                    <div style="background:rgba(56,189,248,0.12); border-radius:6px; padding:${scaleMin(6)}px; text-align:center; font-size:${scaleMin(13.5)}px; color:#38bdf8; font-weight:900;">
                        ✓ <span class="editable-text">${escKalip(sub)}</span>
                    </div>
                </div>
            </div>

            <div style="background:#0284c7; color:#fff; border-radius:10px; padding:${scaleMin(10)}px ${scaleMin(20)}px; display:flex; ${isPortrait ? 'flex-direction:column; gap:6px; text-align:center;' : 'justify-content:space-between; align-items:center;'}">
                <div style="font-size:${scaleMin(isPortrait ? 30 : 36)}px; font-weight:900;">
                    <span class="editable-text" style="white-space:nowrap;">${price}</span>
                </div>
                <div style="font-size:${scaleMin(17)}px; font-weight:900; letter-spacing:1px;">
                    <span class="editable-text" style="white-space:nowrap;">${contact}</span>
                </div>
            </div>
        </div>`;
    }

    // ============================================================
    // 8. ŞABLON: Penthouse Gece Rezidans (Ultra Lüks Koyu Tema)
    // ============================================================
    else if (id === 'canvaK8') {
        canvaRenderLayer.innerHTML = `
        <div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#08080a;font-family:'Montserrat',sans-serif;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;padding:${scaleMin(26)}px;">
            
            <div style="text-align:center;">
                <div style="color:#e5c07b; font-size:${scaleMin(14)}px; letter-spacing:5px; text-transform:uppercase; font-weight:800;">
                    <span class="editable-text">${escKalip(badge)}</span>
                </div>
                <div style="font-family:'Archivo Black',sans-serif; font-size:${scaleMin(isPortrait ? 38 : 44)}px; color:#ffffff; line-height:1.05; margin-top:${scaleMin(6)}px;">
                    <span class="editable-text">${title}</span>
                </div>
                <div style="color:#cbd5e1; font-size:${scaleMin(16)}px; margin-top:4px; letter-spacing:2px; font-weight:600;">
                    📍 <span class="editable-text">${sub}</span>
                </div>
            </div>

            <div style="flex:1; min-height:52%; position:relative; margin:${scaleMin(6)}px 0;">
                <div class="photo-panel" style="width:100%; height:100%; border-radius:${scaleMin(90)}px ${scaleMin(90)}px 14px 14px; border:2.5px solid #e5c07b; box-shadow:0 20px 50px rgba(0,0,0,0.85); ${getSlotBg(0)};"></div>
                <div class="photo-panel" style="position:absolute; bottom:${scaleMin(12)}px; right:${scaleMin(16)}px; width:${scaleMin(138)}px; height:${scaleMin(138)}px; border-radius:50%; border:3.5px solid #e5c07b; box-shadow:0 12px 32px rgba(0,0,0,0.9); ${getSlotBg(1)}; z-index:4;"></div>
            </div>

            <div style="display:flex; justify-content:space-between; gap:${scaleMin(14)}px;">
                <div style="flex:1; background:#18181b; border:1px solid #3f3f46; border-radius:10px; padding:${scaleMin(10)}px ${scaleMin(12)}px; text-align:center;">
                    <div style="color:#e5c07b; font-size:${scaleMin(13)}px; font-weight:800;"><span class="editable-text">${escKalip(kalipSpec(0, 'BRÜT', '320 m²').label)}</span></div>
                    <div style="color:#fff; font-size:${scaleMin(16)}px; font-weight:900; margin-top:2px;"><span class="editable-text">${escKalip(kalipSpec(0, 'BRÜT', '320 m²').value)}</span></div>
                </div>
                <div style="flex:1; background:#18181b; border:1px solid #3f3f46; border-radius:10px; padding:${scaleMin(10)}px ${scaleMin(12)}px; text-align:center;">
                    <div style="color:#e5c07b; font-size:${scaleMin(13)}px; font-weight:800;"><span class="editable-text">${escKalip(kalipSpec(1, 'NET', '250 m²').label)}</span></div>
                    <div style="color:#fff; font-size:${scaleMin(16)}px; font-weight:900; margin-top:2px;"><span class="editable-text">${escKalip(kalipSpec(1, 'NET', '250 m²').value)}</span></div>
                </div>
                <div style="flex:1; background:#18181b; border:1px solid #3f3f46; border-radius:10px; padding:${scaleMin(10)}px ${scaleMin(12)}px; text-align:center;">
                    <div style="color:#e5c07b; font-size:${scaleMin(13)}px; font-weight:800;"><span class="editable-text">${escKalip(kalipSpec(3, 'ODA', '5+1').label)}</span></div>
                    <div style="color:#fff; font-size:${scaleMin(16)}px; font-weight:900; margin-top:2px;"><span class="editable-text">${escKalip(kalipSpec(3, 'ODA', '5+1').value)}</span></div>
                </div>
            </div>

            <div style="display:flex; ${isPortrait ? 'flex-direction:column; gap:10px; align-items:center;' : 'justify-content:space-between; align-items:center;'} border-top:1.5px solid #27272a; padding-top:${scaleMin(12)}px;">
                <div style="font-size:${scaleMin(isPortrait ? 34 : 40)}px; font-weight:900; color:#e5c07b; text-shadow:0 0 25px rgba(229,192,123,0.5);">
                    <span class="editable-text" style="white-space:nowrap;">${price}</span>
                </div>
                <div style="background:#e5c07b; color:#000; font-size:${scaleMin(16)}px; font-weight:900; padding:${scaleMin(8)}px ${scaleMin(20)}px; border-radius:25px;">
                    <span class="editable-text" style="white-space:nowrap;">${contact}</span>
                </div>
            </div>
        </div>`;
    }

    // ============================================================
    // 9. ŞABLON: İskandinav Villa & Müstakil Yaşam
    // ============================================================
    else if (id === 'canvaK9') {
        canvaRenderLayer.innerHTML = `
        <div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#f6f4ee;font-family:'Outfit',sans-serif;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;padding:${scaleMin(26)}px;">
            
            <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:${scaleMin(16)}px; flex-wrap:wrap;">
                <div>
                    <div style="color:#4a5d4e; font-size:${scaleMin(15)}px; font-weight:900; letter-spacing:2px;"><span class="editable-text">${escKalip(badge)}</span></div>
                    <div style="font-family:'Archivo Black',sans-serif; font-size:${scaleMin(isPortrait ? 36 : 42)}px; color:#1c1917; line-height:1.05; margin-top:4px;">
                        <span class="editable-text">${title}</span>
                    </div>
                </div>
                <div style="font-size:${scaleMin(16)}px; color:#57534e; font-weight:800;">
                    📍 <span class="editable-text">${sub}</span>
                </div>
            </div>

            <div style="display:flex; ${isStacked ? 'flex-direction:column;' : ''} flex:1; min-height:0; gap:${scaleMin(18)}px; margin:${scaleMin(6)}px 0;">
                <div style="flex:${isStacked ? '1.4; min-height:' + (isSquare ? '48%' : '45%') + ';' : '1.3'}; background:#ffffff; padding:${scaleMin(8)}px ${scaleMin(8)}px ${scaleMin(14)}px ${scaleMin(8)}px; border-radius:12px; box-shadow:0 15px 35px rgba(0,0,0,0.1); display:flex; flex-direction:column;">
                    <div class="photo-panel" style="flex:1; border-radius:8px; ${bgPos};"></div>
                    <div style="font-size:${scaleMin(14)}px; color:#57534e; text-align:center; font-style:italic; font-weight:700; margin-top:${scaleMin(5)}px;"><span class="editable-text">${escKalip(title)}</span></div>
                </div>

                <div style="flex:${isStacked ? '0 0 auto' : '0.8'}; display:flex; flex-direction:column; justify-content:space-around; gap:${scaleMin(8)}px;">
                    <div>
                        <div style="font-size:${scaleMin(16.5)}px; font-weight:900; color:#4a5d4e;">01 / <span class="editable-text">${escKalip(kalipLine(0, '600 M² PEYZAJLI MÜSTAKİL BAHÇE'))}</span></div>
                        <div style="font-size:${scaleMin(14)}px; color:#44403c; font-weight:600; margin-top:2px; line-height:1.35;"><span class="editable-text">${escKalip(kalipLine(1, 'Geniş yaşam alanı ve özenli iç mimari.'))}</span></div>
                    </div>
                    <div>
                        <div style="font-size:${scaleMin(16.5)}px; font-weight:900; color:#4a5d4e;">02 / <span class="editable-text">${escKalip(kalipLine(2, 'DOĞAL MASİF AHŞAP &amp; TAŞ İŞÇİLİĞİ'))}</span></div>
                        <div style="font-size:${scaleMin(14)}px; color:#44403c; font-weight:600; margin-top:2px; line-height:1.35;"><span class="editable-text">${escKalip(kalipLine(3, 'Yüksek tavan ve geniş cam cephe ferahlığı.'))}</span></div>
                    </div>
                    <div>
                        <div style="font-size:${scaleMin(16.5)}px; font-weight:900; color:#4a5d4e;">03 / <span class="editable-text">${escKalip(kalipLine(4, 'TAM GÜVENLİKLİ &amp; MÜSTAKİL GİRİŞ'))}</span></div>
                        <div style="font-size:${scaleMin(14)}px; color:#44403c; font-weight:600; margin-top:2px; line-height:1.35;"><span class="editable-text">${escKalip(sub)}</span></div>
                    </div>
                </div>
            </div>

            <div style="background:#3d4a3e; color:#ffffff; border-radius:14px; padding:${scaleMin(12)}px ${scaleMin(22)}px; display:flex; ${isPortrait ? 'flex-direction:column; gap:6px; text-align:center;' : 'justify-content:space-between; align-items:center;'}">
                <div>
                    <div style="font-size:${scaleMin(12)}px; color:#e7e5e4; font-weight:700;"><span class="editable-text">SATIŞ BEDELİ</span></div>
                    <div style="font-size:${scaleMin(isPortrait ? 30 : 36)}px; font-weight:900; color:#fef08a;"><span class="editable-text" style="white-space:nowrap;">${price}</span></div>
                </div>
                <div style="text-align:${isPortrait ? 'center' : 'right'}; font-size:${scaleMin(17)}px; font-weight:900;">
                    <span class="editable-text" style="white-space:nowrap;">${contact}</span>
                </div>
            </div>
        </div>`;
    }

    // ============================================================
    // 10. ŞABLON: Lansman & Proje Ön Satış Broşürü
    // ============================================================
    else if (id === 'canvaK10') {
        canvaRenderLayer.innerHTML = `
        <div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#ffffff;font-family:'Montserrat',sans-serif;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;padding:${scaleMin(20)}px;">
            
            <div style="background:linear-gradient(90deg, #b91c1c, #991b1b); color:#fff; padding:${scaleMin(10)}px ${scaleMin(20)}px; border-radius:10px; display:flex; justify-content:space-between; align-items:center; box-shadow:0 4px 14px rgba(185,28,28,0.4);">
                <span class="editable-text" style="font-size:${scaleMin(16)}px; font-weight:900;">${escKalip(badge)}</span>
                <span class="editable-text" style="font-size:${scaleMin(13)}px; font-weight:900; background:#facc15; color:#000; padding:3px 10px; border-radius:6px;">ÖZEL PORTFÖY</span>
            </div>

            <div style="margin-top:${scaleMin(6)}px;">
                <div style="font-family:'Archivo Black',sans-serif; font-size:${scaleMin(isPortrait ? 36 : 42)}px; color:#0f172a; line-height:1.05;">
                    <span class="editable-text">${title}</span>
                </div>
                <div style="font-size:${scaleMin(16)}px; color:#475569; font-weight:700; margin-top:3px;">
                    📍 <span class="editable-text">${sub}</span>
                </div>
            </div>

            <div class="photo-panel" style="width:100%; flex:1; min-height:${isPortrait ? '47%' : '48%'}; border-radius:10px; border:2.5px solid #cbd5e1; ${bgPos};"></div>

            <div style="display:flex; gap:${scaleMin(12)}px; height:auto;">
                <div style="flex:1; background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:10px; padding:${scaleMin(10)}px ${scaleMin(14)}px; display:flex; flex-direction:column; gap:4px; justify-content:space-around;">
                    <div style="font-size:${scaleMin(15)}px; font-weight:900; color:#b91c1c;">📐 <span class="editable-text">ALAN &amp; PLAN ÖZELLİKLERİ</span></div>
                    <div style="font-size:${scaleMin(14)}px; color:#1e293b; font-weight:700;">• <span class="editable-text">${escKalip(kalipLine(0, 'Geniş Metrekare'))}</span></div>
                    <div style="font-size:${scaleMin(14)}px; color:#1e293b; font-weight:700;">• <span class="editable-text">${escKalip(kalipLine(1, 'Ferah İç Planlama'))}</span></div>
                    <div style="font-size:${scaleMin(14)}px; color:#1e293b; font-weight:700;">• <span class="editable-text">${escKalip(kalipLine(2, 'Özel Arsa / Bahçe'))}</span></div>
                </div>

                <div style="flex:1; background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:10px; padding:${scaleMin(10)}px ${scaleMin(14)}px; display:flex; flex-direction:column; gap:4px; justify-content:space-around;">
                    <div style="font-size:${scaleMin(15)}px; font-weight:900; color:#0284c7;">✨ <span class="editable-text">KONUM &amp; DONANIM</span></div>
                    <div style="font-size:${scaleMin(14)}px; color:#1e293b; font-weight:700;">• <span class="editable-text">${escKalip(kalipLine(3, 'Kullanışlı Oda Planı'))}</span></div>
                    <div style="font-size:${scaleMin(14)}px; color:#1e293b; font-weight:700;">• <span class="editable-text">${escKalip(kalipLine(4, 'Modern Banyo &amp; Donanım'))}</span></div>
                    <div style="font-size:${scaleMin(14)}px; color:#1e293b; font-weight:700;">• <span class="editable-text">Krediye Uygun &amp; Hemen Teslim</span></div>
                </div>
            </div>

            <div style="background:#0f172a; color:#fff; border-radius:10px; padding:${scaleMin(10)}px ${scaleMin(18)}px; display:flex; ${isPortrait ? 'flex-direction:column; gap:6px; text-align:center;' : 'justify-content:space-between; align-items:center;'}">
                <div>
                    <div style="font-size:${scaleMin(12)}px; color:#94a3b8; font-weight:700;"><span class="editable-text">LANSMAN BAŞLANGIÇ FİYATI</span></div>
                    <div style="font-size:${scaleMin(isPortrait ? 30 : 36)}px; font-weight:900; color:#facc15;"><span class="editable-text" style="white-space:nowrap;">${price}</span></div>
                </div>
                <div style="text-align:${isPortrait ? 'center' : 'right'};">
                    <div style="font-size:${scaleMin(13)}px; color:#38bdf8; font-weight:800;"><span class="editable-text">PROJE SATIŞ OFİSİ</span></div>
                    <div style="font-size:${scaleMin(17)}px; font-weight:900;"><span class="editable-text" style="white-space:nowrap;">${contact}</span></div>
                </div>
            </div>
        </div>`;
    }

    // Dinamik Metin Düzenleme Olaylarını Bağla
    if (typeof enableInlineEdit === 'function') {
        canvaRenderLayer.querySelectorAll('.editable-text').forEach(el => enableInlineEdit(el));
    }
    if (typeof window.autoFitCanvaTemplate === 'function') {
        window.autoFitCanvaTemplate(canvaRenderLayer, fullW, fullH);
    }

    // Her bir fotoğraf paneli için bağımsız görsel yükleme, sürükle-bırak ve pan/zoom hazırlığı
    if (typeof window.setupTemplatePhotoPanels === 'function') {
        window.setupTemplatePhotoPanels(canvaRenderLayer);
    }

    requestAnimationFrame(() => {
        if(typeof redrawAll === 'function') redrawAll();
        if(window.TemplateFrame && typeof window.TemplateFrame.onTemplateChanged === 'function') {
            window.TemplateFrame.onTemplateChanged(id || 'canvaKlp1', 'canva');
        }
    });
}

window.renderKTemplate = renderKTemplate;

window._canvaCokluFotoYukle = function(files, startIndex) {
    const canvaL = document.getElementById('canva-render-layer');
    if (!canvaL) return;
    const panels = Array.from(canvaL.querySelectorAll('.photo-panel'));
    if (panels.length === 0) return;
    startIndex = parseInt(startIndex, 10) || 0;
    if (startIndex < 0 || startIndex >= panels.length) startIndex = 0;
    const targetPanels = panels.slice(startIndex);
    const count = Math.min(files.length, targetPanels.length);

    for (let i = 0; i < count; i++) {
        const file = files[i];
        const panel = targetPanels[i];
        if (file instanceof Blob || file instanceof File) {
            const reader = new FileReader();
            reader.onload = (e) => {
                if (typeof window.updatePanelImage === 'function') {
                    window.updatePanelImage(panel, e.target.result);
                }
            };
            reader.readAsDataURL(file);
        } else if (typeof file === 'string') {
            if (typeof window.updatePanelImage === 'function') {
                window.updatePanelImage(panel, file);
            }
        }
    }
};

// Sayfa yüklendiğinde otomatik başlat
setTimeout(_kalipInit, 300);



