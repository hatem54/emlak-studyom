/* ============================================================
   Klasik Şablon Seti - V3 (UNIQUE PRO)
============================================================ */

function _klasikInit(){
    const container = document.getElementById('tpl-content-klasik');
    if(!container) {
        setTimeout(_klasikInit, 500);
        return;
    }
    container.innerHTML = '';
    buildCCards();
}

function buildCCards(){
    let grid = document.getElementById('canvaTplGridC');
    if(!grid) {
        grid = document.createElement('div');
        grid.className = 'canva-tpl-grid';
        grid.id = 'canvaTplGridC';
        const cont = document.getElementById('tpl-content-klasik');
        if(cont) cont.appendChild(grid);
    }
    grid.innerHTML = '';
    if(typeof KLASIK_CARDS !== 'undefined') {
        KLASIK_CARDS.forEach((c, idx) => {
            const card = window.createTemplateCard(c, idx, 'Klasik', (id) => {
                renderCTemplate(id);
            });
            grid.appendChild(card);
        });
    }
}

function renderCTemplate(id){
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
    var baseCanvas = document.getElementById('draw-layer');
    document.querySelectorAll('.template-btn').forEach(b => b.classList.remove('active'));
    
    if(typeof elLogo !== 'undefined' && elLogo && elLogo.src && elLogo.src !== window.location.href) {
        elLogo.style.display = 'block'; elLogo.style.visibility = 'visible';
        if (elLogo.dataset.userDragged !== '1') {
            elLogo.style.top = 'auto'; elLogo.style.left = 'auto'; elLogo.style.bottom = '50px'; elLogo.style.right = '50px';
        }
    }
    photoLayer.style.display = 'none';
    canvaRenderLayer.style.display = 'block';

    const tData = (typeof window.getUnifiedTemplateData === 'function')
        ? window.getUnifiedTemplateData()
        : { title: 'SATILIK MÜSTAKİL EV', price: '12.500.000 TL', contact: 'EMLAK STUDYOM | 0532 000 00 00', feats: '• Yeni Yapı<br>• Lüks Donanım' };

    const title = tData.title;
    const sub = tData.sub || 'PRESTİJLİ MÜLK';
    const price = tData.price;
    const contact = tData.contact;
    const feats = tData.feats;
    
    const bgImg = (typeof window.getTemplateActiveBg === 'function') ? window.getTemplateActiveBg('Klasik') : (uploadedImgUrl ? "background-image:url('" + uploadedImgUrl + "')" : "background-image:url('assets/luxury_villa.jpg')");
    const x = $('photoXCtrl') ? $('photoXCtrl').value : 50;
    const y = $('photoYCtrl') ? $('photoYCtrl').value : 50;
    const bgPos = bgImg + ";background-position:" + x + "% " + y + "%;background-size:cover;";

    const canvasSize = getCanvasSize();
    const fullW = canvasSize.w;
    const fullH = canvasSize.h;
    const scaleX = v => (v / 1920) * fullW;
    const scaleY = v => (v / 1080) * fullH;
    const scaleMin = v => (typeof window.canvaScaleFont === 'function') ? window.canvaScaleFont(v, fullW, fullH) : (v * Math.max(0.72, Math.sqrt((fullW/1920)*(fullH/1080))));
    const aspect = fullW / fullH;
    const isPortrait = aspect < 0.85;
    const isSquare = aspect >= 0.85 && aspect <= 1.15;
    const isStacked = isPortrait || isSquare;


    if (id === 'canvaC1') {
        if (isPortrait) {
            canvaRenderLayer.innerHTML = `<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#450a0a;font-family:Cinzel,serif;"><div style="position:absolute;top:${scaleY(30)}px;left:${scaleX(80)}px;right:${scaleX(80)}px;text-align:center;"><div style="font-size:${scaleMin(20)}px;color:#fde68a;letter-spacing:3px;font-weight:700;margin-bottom:4px;"><span class="editable-text" style="display:inline-block;">${sub}</span></div><div style="font-size:${scaleMin(46)}px;color:#fef3c7;font-weight:700;letter-spacing:2px;line-height:1.12;"><span class="editable-text" style="display:inline-block;min-width:50px;">${title}</span></div></div><div class="photo-panel" style="width:${scaleX(1720)}px;height:${scaleY(580)}px;position:absolute;left:${scaleX(100)}px;top:${scaleY(150)}px;${bgPos};border:6px double #fef3c7;"></div><div style="position:absolute;left:${scaleX(100)}px;right:${scaleX(100)}px;top:${scaleY(752)}px;bottom:${scaleY(26)}px;display:flex;flex-direction:column;justify-content:space-evenly;align-items:center;text-align:center;"><div style="font-size:${scaleMin(46)}px;color:#fef3c7;font-weight:800;white-space:nowrap;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${price}</span></div><div style="font-size:${scaleMin(23)}px;color:#fff;font-family:Lora,serif;line-height:1.48;"><span class="editable-text" style="display:inline-block;min-width:50px;white-space:pre-wrap;">${feats}</span></div><div style="font-size:${scaleMin(22)}px;color:#fde68a;font-family:sans-serif;font-weight:700;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${contact}</span></div></div></div>`;
        } else {
            canvaRenderLayer.innerHTML = `<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#450a0a;font-family:Cinzel,serif;"><div class="photo-panel" style="width:${scaleX(1600)}px;height:${scaleY(620)}px;position:absolute;left:${scaleX(160)}px;top:${scaleY(155)}px;${bgPos};border:8px double #fef3c7;"></div><div style="position:absolute;top:${scaleY(24)}px;left:${scaleX(100)}px;right:${scaleX(100)}px;text-align:center;"><div style="font-size:${scaleMin(18)}px;color:#fde68a;letter-spacing:4px;font-weight:700;margin-bottom:4px;"><span class="editable-text" style="display:inline-block;">${sub}</span></div><div style="font-size:${scaleMin(48)}px;color:#fef3c7;font-weight:700;letter-spacing:4px;line-height:1.1;"><span class="editable-text" style="display:inline-block;min-width:50px;">${title}</span></div></div><div style="position:absolute;bottom:${scaleY(180)}px;width:100%;text-align:center;z-index:10;"><div style="font-size:${scaleMin(54)}px;color:#fef3c7;font-weight:800;text-shadow:0 3px 10px rgba(0,0,0,0.8);white-space:nowrap;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${price}</span></div></div><div style="position:absolute;bottom:${scaleY(28)}px;right:${scaleX(160)}px;max-width:${scaleX(760)}px;text-align:right;display:flex;flex-direction:column;align-items:flex-end;"><div style="font-size:${scaleMin(24)}px;color:#fff;font-family:Lora,serif;letter-spacing:1px;line-height:1.35;"><span class="editable-text" style="display:inline-block;min-width:50px;white-space:pre-wrap;">${feats}</span></div></div><div style="position:absolute;bottom:${scaleY(28)}px;left:${scaleX(160)}px;max-width:${scaleX(740)}px;text-align:left;font-size:${scaleMin(24)}px;color:#ffffff;font-family:sans-serif;font-weight:600;text-shadow:0 2px 10px rgba(0,0,0,0.8);z-index:20;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${contact}</span></div></div>`;
        }
    }
    else if (id === 'canvaC2') {
        const circleD = isPortrait ? Math.min(fullW * 0.84, fullH * 0.62) : Math.min(fullW * 0.72, fullH * 0.72, scaleMin(720));
        canvaRenderLayer.innerHTML = `<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#1a1a1a;font-family:Cinzel,serif;"><div class="photo-panel" style="width:100%;height:100%;position:absolute;left:0;top:0;${bgPos};"></div><div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:${circleD}px;height:${circleD}px;background:#450a0a;border-radius:50%;border:12px double #fef3c7;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:${Math.round(circleD*0.10)}px;box-sizing:border-box;box-shadow:0 30px 60px rgba(0,0,0,0.6);"><div style="font-size:${scaleMin(22)}px;color:#fef3c7;letter-spacing:3px;margin-bottom:${scaleY(12)}px;"><span class="editable-text" style="display:inline-block;">${sub}</span></div><div style="font-size:${scaleMin(isPortrait ? 52 : 48)}px;color:#fff;font-weight:900;line-height:1.15;margin-bottom:${scaleY(16)}px;"><span class="editable-text" style="display:inline-block;min-width:50px;">${title}</span></div><div style="font-size:${scaleMin(isPortrait ? 48 : 44)}px;color:#fef3c7;white-space:nowrap;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${price}</span></div></div><div style="position:absolute;bottom:${scaleY(28)}px;right:${scaleX(60)}px;left:${scaleX(60)}px;text-align:center;font-size:${scaleMin(24)}px;color:#ffffff;font-family:sans-serif;font-weight:800;z-index:20;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;background:rgba(69,10,10,0.9);border:1px solid rgba(254,243,199,0.5);padding:${scaleY(6)}px ${scaleX(20)}px;border-radius:30px;">${contact}</span></div></div>`;
    }
    else if (id === 'canvaC3') {
        if (isPortrait) {
            canvaRenderLayer.innerHTML = `<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#450a0a;font-family:Cinzel,serif;"><div class="photo-panel" style="width:100%;height:${scaleY(555)}px;position:absolute;left:0;top:0;${bgPos}"></div><div style="position:absolute;left:0;bottom:0;width:100%;height:${scaleY(525)}px;background:#450a0a;border-top:8px solid #fef3c7;padding:${scaleY(22)}px ${scaleX(64)}px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-evenly;"><div style="font-size:${scaleMin(20)}px;color:#fde68a;letter-spacing:2px;"><span class="editable-text" style="display:inline-block;">${sub}</span></div><div style="display:flex;align-items:baseline;justify-content:space-between;gap:${scaleX(18)}px;border-bottom:2px solid #fef3c7;padding-bottom:${scaleY(10)}px;flex-wrap:wrap;"><div style="font-size:${scaleMin(48)}px;color:#fef3c7;font-weight:900;line-height:1.12;min-width:0;flex:1;"><span class="editable-text" style="display:inline-block;min-width:50px;">${title}</span></div><div style="font-size:${scaleMin(44)}px;color:#fff;font-weight:800;white-space:nowrap;flex-shrink:0;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${price}</span></div></div><div style="font-size:${scaleMin(24)}px;color:#eee;font-family:Lora,serif;line-height:1.58;font-weight:700;"><span class="editable-text" style="display:inline-block;min-width:50px;white-space:pre-wrap;">${feats}</span></div><div style="padding-top:${scaleY(10)}px;border-top:1px solid rgba(254,243,199,0.25);font-size:${scaleMin(22)}px;color:#ffffff;font-family:sans-serif;font-weight:800;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${contact}</span></div></div></div>`;
        } else {
            const leftW3 = fullW < 1400 ? 840 : 760;
            canvaRenderLayer.innerHTML = `<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#fff;font-family:Cinzel,serif;"><div class="photo-panel" style="width:${scaleX(1920 - leftW3)}px;height:100%;position:absolute;right:0;top:0;${bgPos}"></div><div style="position:absolute;left:0;top:0;width:${scaleX(leftW3)}px;height:100%;background:#450a0a;border-right:10px solid #fef3c7;padding:${scaleY(70)}px ${scaleX(60)}px ${scaleY(110)}px ${scaleX(60)}px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;"><div style="font-size:${scaleMin(20)}px;color:#fde68a;letter-spacing:2px;margin-bottom:${scaleY(10)}px;"><span class="editable-text" style="display:inline-block;">${sub}</span></div><div style="font-size:${scaleMin(52)}px;color:#fef3c7;font-weight:900;line-height:1.12;margin-bottom:${scaleY(24)}px;"><span class="editable-text" style="display:inline-block;min-width:50px;">${title}</span></div><div style="font-size:${scaleMin(52)}px;color:#fff;border-bottom:2px solid #fef3c7;padding-bottom:${scaleY(16)}px;margin-bottom:${scaleY(24)}px;white-space:nowrap;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${price}</span></div><div style="font-size:${scaleMin(30)}px;color:#eee;font-family:Lora,serif;line-height:1.5;font-weight:700;"><span class="editable-text" style="display:inline-block;min-width:50px;white-space:pre-wrap;">${feats}</span></div></div><div style="position:absolute;bottom:${scaleY(40)}px;left:${scaleX(60)}px;max-width:${scaleX(leftW3 - 100)}px;text-align:left;font-size:${scaleMin(24)}px;color:#ffffff;font-family:sans-serif;font-weight:800;z-index:20;text-shadow:0 2px 5px rgba(0,0,0,0.8);"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${contact}</span></div></div>`;
        }
    }
    else if (id === 'canvaC4') {
        canvaRenderLayer.innerHTML = `<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#450a0a;font-family:Cinzel,serif;padding:${scaleY(28)}px ${scaleX(34)}px;box-sizing:border-box;"><div style="width:100%;height:100%;border:4px solid #fef3c7;position:relative;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:${scaleY(22)}px ${scaleX(32)}px;"><div style="text-align:center;"><div style="font-size:${scaleMin(20)}px;color:#fde68a;letter-spacing:3px;margin-bottom:4px;"><span class="editable-text" style="display:inline-block;">${sub}</span></div><div style="font-size:${scaleMin(isPortrait ? 46 : 52)}px;color:#fef3c7;font-weight:900;line-height:1.1;"><span class="editable-text" style="display:inline-block;min-width:50px;">${title}</span></div></div><div class="photo-panel" style="width:94%;height:${scaleY(620)}px;min-height:0;flex:1;margin:${scaleY(14)}px auto;${bgPos};border:2px solid #fef3c7;"></div><div style="width:100%;display:flex;${isPortrait ? 'flex-direction:column;gap:8px;align-items:center;' : 'align-items:center;justify-content:space-between;gap:20px;'}"><div style="font-size:${scaleMin(46)}px;color:#fff;font-family:Lora,serif;font-weight:800;white-space:nowrap;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${price}</span></div><div style="font-size:${scaleMin(23)}px;color:#ffffff;font-family:sans-serif;font-weight:800;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${contact}</span></div></div></div></div>`;
    }
    else if (id === 'canvaC5') {
        canvaRenderLayer.innerHTML = `<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#222;font-family:Cinzel,serif;"><div class="photo-panel" style="width:100%;height:${scaleY(isPortrait ? 560 : 600)}px;position:absolute;left:0;top:0;${bgPos};border-bottom:8px solid #fef3c7;"></div><div style="position:absolute;left:0;top:${scaleY(isPortrait ? 568 : 608)}px;width:100%;height:${fullH - scaleY(isPortrait ? 568 : 608)}px;background:#450a0a;display:flex;flex-direction:column;justify-content:space-evenly;padding:${scaleY(20)}px ${scaleX(70)}px;box-sizing:border-box;"><div style="text-align:center;"><div style="font-size:${scaleMin(20)}px;color:#fde68a;letter-spacing:3px;margin-bottom:4px;"><span class="editable-text" style="display:inline-block;">${sub}</span></div><div style="font-size:${scaleMin(isPortrait ? 48 : 52)}px;color:#fff;margin-bottom:${scaleY(8)}px;letter-spacing:2px;line-height:1.1;"><span class="editable-text" style="display:inline-block;min-width:50px;">${title}</span></div><div style="font-size:${scaleMin(isPortrait ? 46 : 48)}px;color:#fef3c7;font-family:Lora,serif;font-weight:800;white-space:nowrap;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${price}</span></div></div><div style="display:flex;${isPortrait ? 'flex-direction:column;align-items:center;text-align:center;gap:12px;' : 'justify-content:space-between;align-items:flex-end;gap:24px;'}border-top:1px solid rgba(254,243,199,0.25);padding-top:${scaleY(12)}px;"><div style="font-size:${scaleMin(24)}px;color:#ddd;font-family:Lora,serif;letter-spacing:1px;line-height:1.5;"><span class="editable-text" style="display:inline-block;min-width:50px;white-space:pre-wrap;">${feats}</span></div><div style="text-align:${isPortrait ? 'center' : 'right'};font-size:${scaleMin(23)}px;color:#ffffff;font-family:sans-serif;font-weight:800;flex-shrink:0;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${contact}</span></div></div></div></div>`;
    }
    else if (id === 'canvaC6') {
        canvaRenderLayer.innerHTML = `<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#111;font-family:Cinzel,serif;"><div class="photo-panel" style="width:100%;height:100%;position:absolute;left:0;top:0;${bgPos};"></div><div style="position:absolute;left:0;top:${scaleY(isPortrait ? 240 : 180)}px;width:100%;background:rgba(69, 10, 10, 0.92);border-top:4px solid #fef3c7;border-bottom:4px solid #fef3c7;padding:${scaleY(36)}px ${scaleX(70)}px;box-sizing:border-box;text-align:center;box-shadow:0 20px 40px rgba(0,0,0,0.8);"><div style="font-size:${scaleMin(19)}px;color:#fde68a;letter-spacing:4px;margin-bottom:${scaleY(8)}px;"><span class="editable-text" style="display:inline-block;">${sub}</span></div><div style="font-size:${scaleMin(isPortrait ? 50 : 64)}px;color:#fef3c7;font-weight:900;line-height:1.12;margin-bottom:${scaleY(12)}px;"><span class="editable-text" style="display:inline-block;min-width:50px;">${title}</span></div><div style="font-size:${scaleMin(50)}px;color:#fff;font-family:Lora,serif;white-space:nowrap;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${price}</span></div></div><div style="position:absolute;bottom:${scaleY(28)}px;right:${scaleX(60)}px;left:${scaleX(60)}px;text-align:center;font-size:${scaleMin(24)}px;color:#ffffff;font-family:sans-serif;font-weight:800;z-index:20;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;background:rgba(69,10,10,0.9);border:1px solid rgba(254,243,199,0.5);padding:${scaleY(6)}px ${scaleX(20)}px;border-radius:30px;">${contact}</span></div></div>`;
    }
    else if (id === 'canvaC7') {
        canvaRenderLayer.innerHTML = `<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#450a0a;font-family:Cinzel,serif;"><div class="photo-panel" style="width:${scaleX(isPortrait ? 1680 : 1400)}px;height:${scaleY(isPortrait ? 680 : 760)}px;position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);${bgPos};border:1px solid #fef3c7;"></div><div style="position:absolute;left:${scaleX(60)}px;top:${scaleY(60)}px;width:${scaleX(120)}px;height:${scaleX(120)}px;border-top:8px solid #fef3c7;border-left:8px solid #fef3c7;pointer-events:none;"></div><div style="position:absolute;right:${scaleX(60)}px;bottom:${scaleY(60)}px;width:${scaleX(120)}px;height:${scaleX(120)}px;border-bottom:8px solid #fef3c7;border-right:8px solid #fef3c7;pointer-events:none;"></div><div style="position:absolute;bottom:${scaleY(115)}px;left:50%;transform:translateX(-50%);width:max-content;max-width:86%;background:#450a0a;padding:${scaleY(18)}px ${scaleX(40)}px;border:2px solid #fef3c7;text-align:center;"><div style="font-size:${scaleMin(17)}px;color:#fde68a;letter-spacing:3px;margin-bottom:4px;"><span class="editable-text" style="display:inline-block;">${sub}</span></div><div style="font-size:${scaleMin(isPortrait ? 44 : 54)}px;color:#fff;line-height:1.12;"><span class="editable-text" style="display:inline-block;min-width:50px;">${title}</span></div><div style="font-size:${scaleMin(46)}px;color:#fef3c7;margin-top:6px;white-space:nowrap;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${price}</span></div></div><div style="position:absolute;bottom:${scaleY(32)}px;left:${scaleX(60)}px;right:${scaleX(60)}px;text-align:center;font-size:${scaleMin(24)}px;color:#ffffff;font-family:sans-serif;font-weight:800;z-index:20;text-shadow:0 2px 5px rgba(0,0,0,0.8);"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${contact}</span></div></div>`;
    }
    else if (id === 'canvaC8') {
        if (isStacked) {
            const pW = Math.round(fullW * 0.89);
            const pH = Math.round(fullH * (isSquare ? 0.50 : 0.52));
            const pLeft = Math.round(fullW * 0.058);
            const pTop = Math.round(fullH * 0.048);
            const infoTop = pTop + pH + Math.round(fullH * 0.025);
            canvaRenderLayer.innerHTML = `<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#efece6;font-family:Cinzel,serif;"><div style="position:absolute;left:${pLeft - Math.round(scaleMin(18))}px;top:${pTop - Math.round(scaleMin(16))}px;width:${pW}px;height:${pH}px;border:2px solid #450a0a;pointer-events:none;"></div><div class="photo-panel" style="width:${pW}px;height:${pH}px;position:absolute;left:${pLeft}px;top:${pTop}px;${bgPos};box-shadow:12px 12px 40px rgba(0,0,0,0.2);"></div><div style="position:absolute;left:${pLeft}px;right:${Math.round(fullW * 0.05)}px;top:${infoTop}px;bottom:${scaleY(28)}px;display:flex;flex-direction:column;justify-content:space-evenly;"><div style="font-size:${scaleMin(20)}px;color:#7f1d1d;letter-spacing:2px;font-weight:700;"><span class="editable-text" style="display:inline-block;">${sub}</span></div><div style="display:flex;align-items:baseline;justify-content:space-between;gap:${scaleX(18)}px;flex-wrap:wrap;"><div style="font-size:${scaleMin(isSquare ? 44 : 46)}px;color:#450a0a;font-weight:900;line-height:1.12;min-width:0;flex:1;"><span class="editable-text" style="display:inline-block;min-width:50px;">${title}</span></div><div style="font-size:${scaleMin(42)}px;color:#7f1d1d;font-family:Lora,serif;font-weight:800;white-space:nowrap;flex-shrink:0;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${price}</span></div></div><div style="font-size:${scaleMin(isSquare ? 21 : 23)}px;color:#333;font-family:Lora,serif;line-height:1.5;font-weight:700;border-left:4px solid #450a0a;padding-left:${scaleX(18)}px;"><span class="editable-text" style="display:inline-block;min-width:50px;white-space:pre-wrap;">${feats}</span></div><div style="padding-top:${scaleY(8)}px;border-top:1px solid #cbd5e1;font-size:${scaleMin(22)}px;color:#450a0a;font-family:sans-serif;font-weight:800;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${contact}</span></div></div></div>`;
        } else {
            canvaRenderLayer.innerHTML = `<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#efece6;font-family:Cinzel,serif;"><div style="position:absolute;right:${scaleX(56)}px;top:${scaleY(58)}px;width:${scaleX(1120)}px;height:${scaleY(860)}px;border:2px solid #450a0a;pointer-events:none;"></div><div class="photo-panel" style="width:${scaleX(1120)}px;height:${scaleY(860)}px;position:absolute;right:${scaleX(84)}px;top:${scaleY(86)}px;${bgPos};box-shadow:15px 15px 50px rgba(0,0,0,0.2);"></div><div style="position:absolute;left:${scaleX(70)}px;top:${scaleY(95)}px;width:${scaleX(600)}px;"><div style="font-size:${scaleMin(20)}px;color:#7f1d1d;letter-spacing:2px;margin-bottom:${scaleY(10)}px;font-weight:700;"><span class="editable-text" style="display:inline-block;">${sub}</span></div><div style="font-size:${scaleMin(50)}px;color:#450a0a;font-weight:900;line-height:1.12;margin-bottom:${scaleY(24)}px;"><span class="editable-text" style="display:inline-block;min-width:50px;">${title}</span></div><div style="font-size:${scaleMin(50)}px;color:#7f1d1d;font-family:Lora,serif;font-weight:800;margin-bottom:${scaleY(28)}px;white-space:nowrap;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${price}</span></div><div style="font-size:${scaleMin(27)}px;color:#333;font-family:Lora,serif;line-height:1.5;font-weight:700;border-left:4px solid #450a0a;padding-left:${scaleX(20)}px;"><span class="editable-text" style="display:inline-block;min-width:50px;white-space:pre-wrap;">${feats}</span></div></div><div style="position:absolute;bottom:${scaleY(36)}px;left:${scaleX(70)}px;max-width:${scaleX(620)}px;text-align:left;font-size:${scaleMin(24)}px;color:#450a0a;font-family:sans-serif;font-weight:800;z-index:20;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${contact}</span></div></div>`;
        }
    }
    else if (id === 'canvaC9') {
        canvaRenderLayer.innerHTML = `<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#450a0a;font-family:Cinzel,serif;"><div class="photo-panel" style="width:100%;height:100%;position:absolute;left:0;top:0;${bgPos};"></div><div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:${isPortrait ? '86%' : scaleX(1040) + 'px'};max-width:88%;background:rgba(255,255,255,0.93);backdrop-filter:blur(8px);border:6px double #450a0a;padding:${scaleY(36)}px ${scaleX(50)}px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;box-shadow:0 25px 60px rgba(0,0,0,0.45);"><div style="font-size:${scaleMin(20)}px;color:#7f1d1d;letter-spacing:3px;font-weight:700;margin-bottom:${scaleY(8)}px;"><span class="editable-text" style="display:inline-block;">${sub}</span></div><div style="font-size:${scaleMin(isPortrait ? 48 : 56)}px;color:#450a0a;font-weight:900;line-height:1.12;margin-bottom:${scaleY(14)}px;"><span class="editable-text" style="display:inline-block;min-width:50px;">${title}</span></div><div style="width:${scaleX(180)}px;height:2px;background:#450a0a;margin-bottom:${scaleY(14)}px;"></div><div style="font-size:${scaleMin(isPortrait ? 46 : 50)}px;color:#7f1d1d;font-family:Lora,serif;font-weight:800;margin-bottom:${scaleY(16)}px;white-space:nowrap;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${price}</span></div><div style="font-size:${scaleMin(24)}px;color:#444;font-family:Lora,serif;line-height:1.5;font-weight:700;"><span class="editable-text" style="display:inline-block;min-width:50px;white-space:pre-wrap;">${feats}</span></div></div><div style="position:absolute;bottom:${scaleY(24)}px;left:${scaleX(60)}px;right:${scaleX(60)}px;text-align:center;font-size:${scaleMin(24)}px;color:#ffffff;font-family:sans-serif;font-weight:800;z-index:20;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;background:rgba(69,10,10,0.9);border:1px solid rgba(254,243,199,0.5);padding:${scaleY(6)}px ${scaleX(20)}px;border-radius:30px;">${contact}</span></div></div>`;
    }
    else if (id === 'canvaC10') {
        if (isPortrait) {
            canvaRenderLayer.innerHTML = `<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#2c1b18;font-family:Cinzel,serif;"><div class="photo-panel" style="width:${scaleX(1680)}px;height:${scaleY(590)}px;position:absolute;left:${scaleX(120)}px;top:${scaleY(46)}px;${bgPos};border:10px solid #efece6;box-sizing:border-box;"></div><div style="position:absolute;left:${scaleX(120)}px;right:${scaleX(120)}px;top:${scaleY(658)}px;bottom:${scaleY(28)}px;display:flex;flex-direction:column;justify-content:space-evenly;"><div style="font-size:${scaleMin(20)}px;color:#fde68a;letter-spacing:3px;"><span class="editable-text" style="display:inline-block;">${sub}</span></div><div style="font-size:${scaleMin(46)}px;color:#fef3c7;font-weight:900;line-height:1.12;"><span class="editable-text" style="display:inline-block;min-width:50px;">${title}</span></div><div style="font-size:${scaleMin(44)}px;color:#fff;font-family:Lora,serif;font-weight:800;white-space:nowrap;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${price}</span></div><div style="font-size:${scaleMin(23)}px;color:#fff;font-family:Lora,serif;letter-spacing:1px;line-height:1.48;"><span class="editable-text" style="display:inline-block;min-width:50px;white-space:pre-wrap;">${feats}</span></div><div style="padding-top:${scaleY(8)}px;border-top:1px solid rgba(254,243,199,0.22);font-size:${scaleMin(22)}px;color:#e5e5e5;font-family:sans-serif;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${contact}</span></div></div></div>`;
        } else {
            canvaRenderLayer.innerHTML = `<div class="cvr-base" style="width:100%;height:100%;position:relative;overflow:hidden;background:#2c1b18;font-family:Cinzel,serif;"><div class="photo-panel" style="width:${scaleX(1600)}px;height:${scaleY(590)}px;position:absolute;left:${scaleX(160)}px;top:${scaleY(70)}px;${bgPos};border:10px solid #efece6;"></div><div style="position:absolute;left:${scaleX(160)}px;right:${scaleX(160)}px;bottom:${scaleY(36)}px;display:flex;justify-content:space-between;align-items:flex-end;gap:28px;"><div style="flex:1.2;min-width:0;"><div style="font-size:${scaleMin(18)}px;color:#fde68a;letter-spacing:3px;margin-bottom:4px;"><span class="editable-text" style="display:inline-block;">${sub}</span></div><div style="font-size:${scaleMin(48)}px;color:#fef3c7;font-weight:900;line-height:1.12;margin-bottom:${scaleY(8)}px;"><span class="editable-text" style="display:inline-block;min-width:50px;">${title}</span></div><div style="font-size:${scaleMin(44)}px;color:#fff;font-family:Lora,serif;font-weight:800;margin-bottom:${scaleY(8)}px;white-space:nowrap;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${price}</span></div><div style="font-size:${scaleMin(22)}px;color:#e5e5e5;font-family:sans-serif;"><span class="editable-text" style="display:inline-block;white-space:nowrap;min-width:50px;">${contact}</span></div></div><div style="flex:0.8;text-align:right;font-size:${scaleMin(23)}px;color:#fff;font-family:Lora,serif;letter-spacing:1px;line-height:1.4;"><span class="editable-text" style="display:inline-block;min-width:50px;white-space:pre-wrap;">${feats}</span></div></div></div>`;
        }
    }
    canvaRenderLayer.querySelectorAll('.photo-panel').forEach(el => enablePhotoDrag(el));
    canvaRenderLayer.querySelectorAll('.editable-text').forEach(el => enableInlineEdit(el));
    if (typeof window.autoFitCanvaTemplate === 'function') {
        window.autoFitCanvaTemplate(canvaRenderLayer, fullW, fullH);
    }
    requestAnimationFrame(() => {
        if(typeof redrawAll === 'function') redrawAll();
        if(window.TemplateFrame && typeof window.TemplateFrame.onTemplateChanged === 'function') {
            window.TemplateFrame.onTemplateChanged(id || 'canvaC1', 'canva');
        }
    });
}
window.renderCTemplate = renderCTemplate;
setTimeout(_klasikInit, 200);




