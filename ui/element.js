/**
 * ============================================
 * ELEMENT UI MODULE
 * ui/element.js
 * ============================================
 * 
 * Bağımlılıklar:
 * - config.js
 * - core/drag.js
 * 
 * Kullanılan yerler:
 * - core.js
 * - main.js
 */

function isStretchableFreeText(el) {
    if (!el || !el.classList) return false;
    if (el.dataset && el.dataset.textWarpActive === 'true') return false;
    if (el.id === 'elLogo' || el.classList.contains('sh-logo') || el.tagName === 'IMG' || el.dataset.type === 'qr') return false;
    if (el.classList.contains('custom-text-box') || el.dataset.label === 'Özel Kutu' || el.classList.contains('shape-el') || el.classList.contains('editable-draw')) return false;
    if (el.classList.contains('custom-graphic-badge') || el.classList.contains('callout-wrap') || el.classList.contains('svg-callout') || el.classList.contains('added-icon') || el.classList.contains('is-svg-icon')) return false;
    const hasNonHandleMedia = el.querySelector && Array.from(el.querySelectorAll('svg, img')).some(
        n => !n.closest('.text-handle, .callout-controls, .callout-resizer, .callout-rotator, .callout-lock-btn')
    );
    if (hasNonHandleMedia) return false;
    return el.classList.contains('custom-text-el') || el.dataset.label === 'Serbest Yazı' || el.classList.contains('neon-text-el');
}
window.isStretchableFreeText = isStretchableFreeText;

window.captureStretchStartState = function(el) {
    el.style.width = 'max-content';
    el.style.height = 'auto';
    const baseW = Math.max(10, el.offsetWidth);
    const baseH = Math.max(10, el.offsetHeight);
    const initSx = parseFloat(el.dataset.scaleX) || parseFloat(el.dataset.scale) || 1;
    const initSy = parseFloat(el.dataset.scaleY) || parseFloat(el.dataset.scale) || 1;
    return {
        startBaseW: baseW,
        startBaseH: baseH,
        startVisW: baseW * initSx,
        startVisH: baseH * initSy,
        startLeft: parseFloat(el.style.left) || el.offsetLeft || 0,
        startTop: parseFloat(el.style.top) || el.offsetTop || 0
    };
};

window.applyStretchResizeFrame = function(el, st, dx, dy, rotDeg, lockAspect) {
    if (!el || !st) return;
    let newVisW, newVisH;
    if (lockAspect) {
        const diag = Math.hypot(st.startVisW, st.startVisH) || 1;
        const proj = (dx * st.startVisW + dy * st.startVisH) / diag;
        const uniRatio = Math.max(0.15, 1 + proj / diag);
        newVisW = Math.max(24, st.startVisW * uniRatio);
        newVisH = Math.max(16, st.startVisH * uniRatio);
    } else {
        newVisW = Math.max(24, st.startVisW + dx);
        newVisH = Math.max(16, st.startVisH + dy);
    }

    el.dataset.scaleX = String(+(newVisW / st.startBaseW).toFixed(4));
    el.dataset.scaleY = String(+(newVisH / st.startBaseH).toFixed(4));

    const dW = newVisW - st.startVisW;
    const dH = newVisH - st.startVisH;
    const rRad = (rotDeg || 0) * Math.PI / 180;
    el.style.left = (st.startLeft + (dW * 0.5) * Math.cos(rRad) - (dH * 0.5) * Math.sin(rRad)) + 'px';
    el.style.top = (st.startTop + (dW * 0.5) * Math.sin(rRad) + (dH * 0.5) * Math.cos(rRad)) + 'px';

    if (typeof window.syncElementTransform === 'function') {
        window.syncElementTransform(el);
    }
    if (typeof selectedEl !== 'undefined' && selectedEl === el) {
        const wSl = document.getElementById('elWidth');
        const wVl = document.getElementById('elWidthVal');
        const hSl = document.getElementById('elHeight');
        const hVl = document.getElementById('elHeightVal');
        const rW = Math.round(newVisW);
        const rH = Math.round(newVisH);
        if (wSl) wSl.value = rW;
        if (wVl) wVl.textContent = rW + 'px';
        if (hSl) hSl.value = rH;
        if (hVl) hVl.textContent = rH + 'px';
    }
};

window.syncElementTransform = function(el) {
    if (!el || !el.style || !el.dataset) return;
    const rot = parseFloat(el.dataset.rotation) || 0;
    const baseScale = parseFloat(el.dataset.scale) || 1;
    const sx = (el.dataset.scaleX !== undefined ? parseFloat(el.dataset.scaleX) : baseScale) || 1;
    const sy = (el.dataset.scaleY !== undefined ? parseFloat(el.dataset.scaleY) : baseScale) || 1;
    const flipH = el.getAttribute('data-flipped-h') === 'true' ? -1 : 1;
    const finalSx = sx * flipH;

    el.style.setProperty('--inv-sx', (1 / Math.max(0.05, Math.abs(sx))).toFixed(4));
    el.style.setProperty('--inv-sy', (1 / Math.max(0.05, Math.abs(sy))).toFixed(4));
    el.style.transform = `rotate(${rot}deg) scale(${finalSx}, ${sy})`;
};

function loadElSettings(el){
    window._loadingElSettings=true;
    const cs=getComputedStyle(el);
    const isWarpedText = el.dataset.textWarpActive === 'true';
    const isLogoOrImg = !isWarpedText && (!!el.querySelector('img') || el.tagName === 'IMG');
    let curFs = parseInt(el.style.fontSize) || parseInt(cs.fontSize) || parseInt(el.dataset.defaultFont) || 32;
    if (isLogoOrImg) {
        const curW = el.offsetWidth || parseFloat(el.style.width) || 80;
        curFs = Math.round(curW / 3.33) || 24;
    }

    // Varsayılan değerleri ilk kez el.dataset üzerinde güvenle sakla
    if (el.dataset.defaultFont === undefined) el.dataset.defaultFont = curFs;
    if (el.dataset.defaultPadding === undefined) el.dataset.defaultPadding = parseInt(cs.paddingTop) || 0;

    const computedW = el.offsetWidth || parseFloat(el.style.width) || parseFloat(el.dataset.customW) || 0;
    const computedH = el.offsetHeight || parseFloat(el.style.height) || parseFloat(el.dataset.customH) || 0;
    if (el.dataset.defaultWidth === undefined && computedW > 0) {
        el.dataset.defaultWidth = el.dataset.customW || (el.style.width && el.style.width !== 'auto' ? parseInt(el.style.width) : computedW);
    }
    if (el.dataset.defaultHeight === undefined && computedH > 0) {
        el.dataset.defaultHeight = el.dataset.customH || (el.style.height && el.style.height !== 'auto' ? parseInt(el.style.height) : computedH);
    }
    if (!el.dataset.aspectRatio && computedW > 0 && computedH > 0) {
        el.dataset.aspectRatio = (computedW / computedH).toFixed(4);
    }

    $('elFontSize').value=curFs;
    $('elFontSizeVal').textContent=curFs;
    if ($('quickTextSizeSlider')) $('quickTextSizeSlider').value = curFs;
    if ($('quickTextSizeVal')) $('quickTextSizeVal').textContent = curFs + 'px';
    
    // Dinamik etiket: İkon ise İkon Boyutu, değilse Yazı Boyutu
    const fsLabel = $('elFontSizeLabel');
    if (fsLabel) {
        if (el.classList.contains('added-icon') || el.classList.contains('is-svg-icon')) {
            fsLabel.textContent = 'İkon Boyutu';
        } else if (isLogoOrImg) {
            fsLabel.textContent = 'Logo Boyutu';
        } else {
            fsLabel.textContent = 'Yazı Boyutu';
        }
    }
    
    $('elPadding').value=parseInt(cs.paddingTop)||0;
    $('elPaddingVal').textContent=parseInt(cs.paddingTop)||0;

    const stretchText = isStretchableFreeText(el);
    const curSx = stretchText ? (parseFloat(el.dataset.scaleX) || parseFloat(el.dataset.scale) || 1) : 1;
    const curSy = stretchText ? (parseFloat(el.dataset.scaleY) || parseFloat(el.dataset.scale) || 1) : 1;
    const curW = stretchText
        ? Math.max(10, Math.round((el.offsetWidth || 150) * curSx))
        : (parseInt(el.style.width) || el.offsetWidth || parseInt(el.dataset.defaultWidth) || 200);
    const curH = stretchText
        ? Math.max(10, Math.round((el.offsetHeight || 40) * curSy))
        : (parseInt(el.style.height) || el.offsetHeight || parseInt(el.dataset.defaultHeight) || 100);

    if ($('elWidth')) {
        $('elWidth').value = curW;
    }
    if ($('elWidthVal')) $('elWidthVal').textContent = curW + 'px';

    if ($('elHeight')) {
        $('elHeight').value = curH;
    }
    if ($('elHeightVal')) $('elHeightVal').textContent = curH + 'px';

    $('elTextColor').value = rgbToHex((isWarpedText && el.dataset.preWarpColor) ? el.dataset.preWarpColor : cs.color);
    
    // Eğer elemanın özel bir arkaplanı tanımlanmamışsa, hesaplanan renge bak
    let curBgHex = el.dataset.storedBgHex;
    let curBgOp = el.dataset.storedBgOpacity;
    if (!curBgHex && cs.backgroundColor && cs.backgroundColor !== 'transparent' && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') {
        const rgbMatch = cs.backgroundColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (rgbMatch) {
            curBgHex = rgbToHex(cs.backgroundColor);
            curBgOp = rgbMatch[4] !== undefined ? Math.round(parseFloat(rgbMatch[4]) * 100) : 100;
        }
    }
    $('elBgColor').value = curBgHex || '#000000';
    const bgOp = curBgOp !== undefined ? curBgOp : 0;
    if (el.dataset.defaultBgHex === undefined) el.dataset.defaultBgHex = curBgHex || '#000000';
    if (el.dataset.defaultBgOpacity === undefined) el.dataset.defaultBgOpacity = bgOp;
    $('elBgOpacity').value = bgOp;
    $('elBgOpacityVal').textContent = bgOp + '%';

    const opVal = Math.round((parseFloat(cs.opacity)||1)*100);
    if (el.dataset.defaultOpacity === undefined) el.dataset.defaultOpacity = opVal;
    $('elOpacity').value=opVal;
    $('elOpacityVal').textContent=opVal+'%';

    const rotVal = parseInt(el.dataset.rotation)||0;
    if (el.dataset.defaultRotate === undefined) el.dataset.defaultRotate = rotVal;
    $('elRotate').value=rotVal;
    $('elRotateVal').textContent=rotVal+'°';

    const radVal = parseInt(cs.borderRadius)||0;
    if (el.dataset.defaultRadius === undefined) el.dataset.defaultRadius = radVal;
    $('elRadius').value=radVal;
    $('elRadiusVal').textContent=radVal;

    const shVal = parseInt(el.dataset.shadowVal)||0;
    if (el.dataset.defaultShadow === undefined) el.dataset.defaultShadow = shVal;
    $('elShadow').value=shVal;
    $('elShadowVal').textContent=shVal;

    const blVal = parseInt(el.dataset.blurVal)||0;
    if (el.dataset.defaultBlur === undefined) el.dataset.defaultBlur = blVal;
    $('elBlur').value=blVal;
    $('elBlurVal').textContent=blVal;

    const brcVal = el.dataset.storedBorderColor||'#38bdf8';
    if (el.dataset.defaultBorderColor === undefined) el.dataset.defaultBorderColor = brcVal;
    $('elBorderColor').value=brcVal;

    const brwVal = parseInt(el.dataset.storedBorderWidth)||0;
    if (el.dataset.defaultBorderWidth === undefined) el.dataset.defaultBorderWidth = brwVal;
    $('elBorderWidth').value=brwVal;
    $('elBorderWidthVal').textContent=brwVal;
    
    let strokeColorVal = el.dataset.storedTextStrokeColor || '#000000';
    let tswVal = parseFloat(el.dataset.storedTextStrokeWidth) || 0;
    if (isWarpedText && tswVal === 0 && el.dataset.preWarpStroke) {
        const wM = String(el.dataset.preWarpStroke).match(/(\d*\.?\d+)\s*px/i);
        const cM = String(el.dataset.preWarpStroke).match(/(rgba?\([^)]+\)|hsla?\([^)]+\)|#[0-9a-fA-F]{3,8}|[a-zA-Z]+)$/i);
        if (wM) tswVal = parseFloat(wM[1]) || 0;
        if (cM && !el.dataset.storedTextStrokeColor) strokeColorVal = cM[1];
    }
    $('elTextStrokeColor').value = strokeColorVal;
    if (el.dataset.defaultTextStrokeWidth === undefined) el.dataset.defaultTextStrokeWidth = tswVal;
    $('elTextStrokeWidth').value = tswVal;
    $('elTextStrokeWidthVal').textContent = tswVal + 'px';

    const lsVal = parseInt(cs.letterSpacing)||0;
    if (el.dataset.defaultLetterSp === undefined) el.dataset.defaultLetterSp = lsVal;

    const fwVal = parseInt(cs.fontWeight)||700;
    if (el.dataset.defaultWeight === undefined) el.dataset.defaultWeight = fwVal;
    
    if(typeof loadTextSaberSettings === 'function') loadTextSaberSettings(el);
    if(typeof window.syncNeonTextUI === 'function') window.syncNeonTextUI(el);
    if(typeof window.syncQuickDetailsAccordion === 'function') window.syncQuickDetailsAccordion(el);
    
    setTimeout(()=>{window._loadingElSettings=false},100);
}

function applyElSettings(){
    if(!selectedEl)return;
    if(window._loadingElSettings)return;
    if(selectedEl.dataset.editingText)return;
    
    const targets = (window.selectedElements && window.selectedElements.length > 1)
        ? window.selectedElements
        : (selectedEl && selectedEl.dataset.groupId ? Array.from(document.querySelectorAll(`[data-group-id="${selectedEl.dataset.groupId}"]`)) : [selectedEl]);
        
    const fs=$('elFontSize')?$('elFontSize').value:16, pd=$('elPadding')?$('elPadding').value:0;
    const tc=$('elTextColor')?$('elTextColor').value:'#ffffff', bc=$('elBgColor')?$('elBgColor').value:'#000000', bo=$('elBgOpacity')?$('elBgOpacity').value:0;
    const op=$('elOpacity')?$('elOpacity').value:100, rot=$('elRotate')?$('elRotate').value:0, rad=$('elRadius')?$('elRadius').value:0;
    const sh=$('elShadow')?$('elShadow').value:0, bl=$('elBlur')?$('elBlur').value:0;
    const brc=$('elBorderColor')?$('elBorderColor').value:'#38bdf8', brw=$('elBorderWidth')?$('elBorderWidth').value:0;
    const tsc=$('elTextStrokeColor')?$('elTextStrokeColor').value:'#000000', tsw=$('elTextStrokeWidth')?$('elTextStrokeWidth').value:0;
    const w=$('elWidth')?$('elWidth').value:'', h=$('elHeight')?$('elHeight').value:'';

    targets.forEach(el => {
        if(el.dataset.editingText) return;
        const isWarpedText = el.dataset.textWarpActive === 'true';
        const isLogoOrImg = !isWarpedText && (!!el.querySelector('img') || el.tagName === 'IMG');
        if (isLogoOrImg) {
            const logoW = Math.max(20, Math.round(fs * 3.33));
            el.style.width = logoW + 'px';
            el.style.height = 'auto';
        } else {
            el.style.fontSize=fs+'px';
        }
        el.style.padding=pd+'px';
        if (!el.classList.contains('editable-draw')) {
            if (isWarpedText) {
                if (window._activeElSettingProp === 'textColor') {
                    // Hazır stil silinmeden önce mevcut gölge ve dış çizgiyi koru
                    const prevDef = (window.TYPO_STYLE_DEFS && el.dataset.typographyStyle) ? window.TYPO_STYLE_DEFS[el.dataset.typographyStyle] : null;
                    if (prevDef) {
                        if (!el.dataset.preWarpTextShadow && prevDef.textShadow) {
                            el.dataset.preWarpTextShadow = prevDef.textShadow;
                        }
                        if (!el.dataset.preWarpStroke) {
                            if (prevDef.webkitTextStroke) el.dataset.preWarpStroke = prevDef.webkitTextStroke;
                            else if (prevDef.strokeWidth > 0 && prevDef.strokeColor) el.dataset.preWarpStroke = prevDef.strokeWidth + 'px ' + prevDef.strokeColor;
                        }
                    }
                    el.dataset.preWarpColor = tc;
                    el.dataset.storedTextColor = tc;
                    delete el.dataset.customFillMode;
                    delete el.dataset.typographyStyle;
                    delete el.dataset.typoFill;
                    Array.from(el.classList).forEach(c => { if (c.startsWith('typo-')) el.classList.remove(c); });
                } else if (!el.dataset.preWarpColor) {
                    el.dataset.preWarpColor = tc;
                }
                el.style.color = 'transparent';
            } else {
                if (window._activeElSettingProp === 'textColor') {
                    // Hazır stil silinmeden önce mevcut gölge ve dış çizgiyi koru
                    const prevDef = (window.TYPO_STYLE_DEFS && el.dataset.typographyStyle) ? window.TYPO_STYLE_DEFS[el.dataset.typographyStyle] : null;
                    if (prevDef) {
                        if (prevDef.textShadow && (!el.style.textShadow || el.style.textShadow === 'none')) {
                            el.style.textShadow = prevDef.textShadow;
                            el.dataset.preWarpTextShadow = prevDef.textShadow;
                        }
                        if (prevDef.webkitTextStroke && (!el.style.webkitTextStroke || el.style.webkitTextStroke.startsWith('0px'))) {
                            el.style.webkitTextStroke = prevDef.webkitTextStroke;
                            el.dataset.preWarpStroke = prevDef.webkitTextStroke;
                        }
                    }
                    el.dataset.storedTextColor = tc;
                    el.dataset.preWarpColor = tc;
                    delete el.dataset.customFillMode;
                    delete el.dataset.typographyStyle;
                    delete el.dataset.typoFill;
                    Array.from(el.classList).forEach(c => { if (c.startsWith('typo-')) el.classList.remove(c); });
                }
                el.style.color = tc;
            }
        }
        const isDetails = (el.id === 'elDetails' || el.dataset?.layerUid === 'ui_details' || (el.classList && el.classList.contains('sh-box')) || !!(el.querySelector && el.querySelector('#infoLineText')));
        if(el.dataset.saberActive === 'true' && !isDetails) {
            el.style.color = 'transparent';
            el.style.textShadow = 'none';
            el.style.webkitTextStroke = 'none';
        }
        el.style.opacity=op/100;
        
        // Hayalet katman (0 opacity) tıklama blokajını önleme
        if (+op === 0) {
            el.style.pointerEvents = 'none';
        } else if (el.dataset.locked !== 'true') {
            el.style.pointerEvents = '';
        }

        if (!el.classList.contains('editable-draw')) {
            // SADECE kullanıcı arkaplan rengini veya saydamlığını değiştirdiyse arkaplanı güncelle!
            // Bu sayede yazı boyutu değiştirildiğinde standart şablon pencerelerinin renkleri ve gradyanları bozulmaz.
            if (window._activeElSettingProp === 'bg' || el.dataset.storedBgModified === 'true') {
                const rgb=hexToRgb(bc);
                el.style.background='rgba('+rgb.r+','+rgb.g+','+rgb.b+','+(bo/100)+')';
                el.dataset.storedBgHex=bc;
                el.dataset.storedBgOpacity=bo;
            }
        }
        el.dataset.rotation=rot;
        const currentScale = el.dataset.scale || 1;
        window.syncElementTransform(el);
        if (el.classList.contains('editable-draw')) {
            const pIdx = parseInt(el.dataset.pathIndex);
            const pObj = (typeof drawPaths !== 'undefined')
                ? (drawPaths[pIdx] || drawPaths.find(p => p.el === el || (p.id && p.id === el.dataset.pathId)))
                : null;
            if (pObj) {
                pObj.rotation = parseFloat(rot) || 0;
                if (pObj.hasSaber && pObj.saberRef && window.SaberEngine && typeof window.SaberEngine.setSaberTransform === 'function') {
                    const baseL = parseFloat(el.dataset.baseLeft !== undefined ? el.dataset.baseLeft : el.style.left) || 0;
                    const baseT = parseFloat(el.dataset.baseTop !== undefined ? el.dataset.baseTop : el.style.top) || 0;
                    const baseW = parseFloat(el.dataset.baseWidth) || el.offsetWidth || 0;
                    const baseH = parseFloat(el.dataset.baseHeight) || el.offsetHeight || 0;
                    const pCx = baseL + baseW / 2;
                    const pCy = baseT + baseH / 2;
                    let tParams = null;
                    if (pObj.photoRef && typeof window.getCurrentPhotoState === 'function' && typeof window.calculateTransformParams === 'function') {
                        const currObj = window.getCurrentPhotoState();
                        if (currObj) tParams = window.calculateTransformParams(pObj.photoRef, currObj);
                    }
                    const finalScale = (tParams ? tParams.scale : 1) * currentScale;
                    const finalDx = tParams ? (pCx * (tParams.scale - 1) + tParams.dx) : 0;
                    const finalDy = tParams ? (pCy * (tParams.scale - 1) + tParams.dy) : 0;
                    window.SaberEngine.setSaberTransform(pObj.saberRef, finalScale, finalDx, finalDy, true, pObj.rotation, pCx, pCy);
                }
            }
        }
        el.style.borderRadius=rad+'px';
        el.dataset.shadowVal=sh;
        if (!el.classList.contains('neon-box-active') && el.dataset.saberActive !== 'true') {
            if (isWarpedText) {
                if (window._activeElSettingProp === 'shadow') {
                    el.dataset.preWarpTextShadow = +sh > 0 ? ('0 ' + sh + 'px ' + (sh * 2) + 'px rgba(0,0,0,0.6)') : '';
                }
            } else {
                el.style.boxShadow=+sh>0?'0 '+sh+'px '+(sh*2)+'px rgba(0,0,0,.5)':'none';
            }
        }
        el.dataset.blurVal=bl;
        el.style.backdropFilter=+bl>0?'blur('+bl+'px)':'none';
        el.dataset.storedBorderColor=brc;
        el.dataset.storedBorderWidth=brw;
        if (!el.classList.contains('neon-box-active') && el.dataset.saberActive !== 'true') {
            el.style.border=+brw>0?brw+'px solid '+brc:'none';
        }
        if (window._activeElSettingProp === 'stroke' || !isWarpedText) {
            if (window._activeElSettingProp === 'stroke') {
                el.dataset.storedTextStrokeColor = tsc;
                el.dataset.storedTextStrokeWidth = tsw;
                if (isWarpedText) {
                    el.dataset.preWarpStroke = +tsw > 0 ? (tsw + 'px ' + tsc) : '';
                } else {
                    el.style.webkitTextStroke = +tsw > 0 ? tsw + 'px ' + tsc : '';
                }
            } else if (!isWarpedText && (el.dataset.storedTextStrokeWidth !== undefined || +tsw > 0)) {
                el.dataset.storedTextStrokeColor = tsc;
                el.dataset.storedTextStrokeWidth = tsw;
                el.style.webkitTextStroke = +tsw > 0 ? tsw + 'px ' + tsc : '';
            }
        }
        // Genişlik & Yükseklik Uygulama (Serbest yazıda metnin kendisini yana ve aşağı esnetir; kutularda çerçeveyi büyütür)
        const wVal = $('elWidth') ? parseInt($('elWidth').value) : null;
        const hVal = $('elHeight') ? parseInt($('elHeight').value) : null;

        if (isStretchableFreeText(el)) {
            el.style.width = 'max-content';
            el.style.height = 'auto';
            el.style.maxWidth = 'none';
            el.style.maxHeight = 'none';
            const baseW = Math.max(10, el.offsetWidth || 100);
            const baseH = Math.max(10, el.offsetHeight || 30);
            const prevSx = parseFloat(el.dataset.scaleX) || parseFloat(el.dataset.scale) || 1;
            const prevSy = parseFloat(el.dataset.scaleY) || parseFloat(el.dataset.scale) || 1;

            if (window._activeElSettingProp === 'size') {
                const oldVisW = baseW * prevSx;
                const oldVisH = baseH * prevSy;
                const nextVisW = (wVal !== null && !isNaN(wVal) && wVal >= 16) ? wVal : oldVisW;
                const nextVisH = (hVal !== null && !isNaN(hVal) && hVal >= 12) ? hVal : oldVisH;
                el.dataset.scaleX = (nextVisW / baseW).toFixed(4);
                el.dataset.scaleY = (nextVisH / baseH).toFixed(4);

                const dW = nextVisW - oldVisW;
                const dH = nextVisH - oldVisH;
                const rotRad = (parseFloat(rot) || 0) * Math.PI / 180;
                const curL = parseFloat(el.style.left) || el.offsetLeft || 0;
                const curT = parseFloat(el.style.top) || el.offsetTop || 0;
                el.style.left = (curL + (dW * 0.5) * Math.cos(rotRad) - (dH * 0.5) * Math.sin(rotRad)) + 'px';
                el.style.top = (curT + (dW * 0.5) * Math.sin(rotRad) + (dH * 0.5) * Math.cos(rotRad)) + 'px';
                window.syncElementTransform(el);
                if (window.TextFreeCorner && typeof window.TextFreeCorner.isActiveFor === 'function' && window.TextFreeCorner.isActiveFor(el)) {
                    window.TextFreeCorner.syncBoxFromDom(el);
                }
            } else {
                window.syncElementTransform(el);
                const updW = Math.max(10, Math.round(baseW * prevSx));
                const updH = Math.max(10, Math.round(baseH * prevSy));
                if ($('elWidth')) $('elWidth').value = updW;
                if ($('elHeight')) $('elHeight').value = updH;
            }
        } else if (!el.classList.contains('editable-draw') && (!isWarpedText || window._activeElSettingProp === 'size')) {
            const isTemplateEditableText = el.classList.contains('editable-text') || el.classList.contains('canva-generated');
            if (window._activeElSettingProp === 'fontSize' && isTemplateEditableText) {
                el.style.height = 'auto';
                el.style.minHeight = '0px';
                if (!el.dataset.customW) el.style.width = 'auto';
                const natW = el.offsetWidth || 100;
                const natH = el.offsetHeight || 30;
                if ($('elWidth')) $('elWidth').value = natW;
                if ($('elHeight')) $('elHeight').value = natH;
            } else {
                if (wVal !== null && !isNaN(wVal) && wVal >= 10) {
                    if (window.getComputedStyle(el).display === 'inline') el.style.display = 'inline-block';
                    el.style.width = wVal + 'px';
                    el.style.maxWidth = 'none';
                    if (window._activeElSettingProp === 'size') el.dataset.customW = wVal;
                }
                if (hVal !== null && !isNaN(hVal) && hVal >= 10) {
                    if (window.getComputedStyle(el).display === 'inline') el.style.display = 'inline-block';
                    el.style.height = hVal + 'px';
                    el.style.maxHeight = 'none';
                    if (window._activeElSettingProp === 'size') el.dataset.customH = hVal;
                }
            }

            const innerItem = el.querySelector('.callout-item');
            if (innerItem) {
                innerItem.style.width = '100%';
                innerItem.style.height = '100%';
            }
            const svg = el.querySelector('svg');
            if (svg) {
                svg.style.width = '100%';
                svg.style.height = '100%';
            }
        }

        if (isWarpedText && window._activeElSettingProp !== 'size' && window._activeElSettingProp !== 'bg' && window._activeElSettingProp !== 'box') {
            if (window.TextProTools && typeof window.TextProTools.rerenderTextWarp === 'function') {
                window.TextProTools.rerenderTextWarp(el);
            }
        }
        
        if(window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
            window.SaberEngine.updateTextSaberPositions();
        }
    });

    if (typeof applyElWeight === 'function') {
        const weightVal = parseInt(document.getElementById('elWeightSlider') ? document.getElementById('elWeightSlider').value : 400);
        if (weightVal > 900) { applyElWeight(); }
    }
    if (targets.some(el => el && el.dataset && el.dataset.saberActive === 'true') && typeof applyTextSaberOpts === 'function') {
        setTimeout(applyTextSaberOpts, 10);
    }

    if($('elWidth') && $('elWidthVal')) $('elWidthVal').textContent = $('elWidth').value + 'px';
    if($('elHeight') && $('elHeightVal')) $('elHeightVal').textContent = $('elHeight').value + 'px';
    if($('elFontSizeVal')) $('elFontSizeVal').textContent=fs;
    if($('quickTextSizeSlider')) $('quickTextSizeSlider').value=fs;
    if($('quickTextSizeVal')) $('quickTextSizeVal').textContent=fs+'px';
    if($('elPaddingVal')) $('elPaddingVal').textContent=pd;
    if($('elBgOpacityVal')) $('elBgOpacityVal').textContent=bo+'%';
    if($('elOpacityVal')) $('elOpacityVal').textContent=op+'%';
    if($('elRotateVal')) $('elRotateVal').textContent=rot+'°';
    if($('elRadiusVal')) $('elRadiusVal').textContent=rad;
    if($('elShadowVal')) $('elShadowVal').textContent=sh;
    if($('elBlurVal')) $('elBlurVal').textContent=bl;
    if($('elBorderWidthVal')) $('elBorderWidthVal').textContent=brw;
    if($('elTextStrokeWidthVal')) $('elTextStrokeWidthVal').textContent=tsw+'px';
}

// ==================== ELEMAN AYARLARI ÇİFT TIK VARSAYILANA SIFIRLAMA ====================
window.resetElSettingSlider = function(target) {
    const input = (typeof target === 'string') ? document.getElementById(target) : target;
    if (!input) return false;
    const id = input.id || '';
    if (!id.startsWith('el')) return false;

    const el = (typeof selectedEl !== 'undefined' && selectedEl) ? selectedEl : (window.selectedEl || null);
    if (!el) return false;

    const cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
    const isBadge = el.classList.contains('callout-wrap') || 
                    el.classList.contains('svg-callout') || 
                    el.classList.contains('callout-item') || 
                    el.classList.contains('added-icon') || 
                    el.classList.contains('is-svg-icon') || 
                    !!el.querySelector('svg');

    let defVal = 0;
    let displayTxt = '';

    switch(id) {
        case 'elFontSize': {
            defVal = parseInt(el.dataset.defaultFont) || (cs ? parseInt(cs.fontSize) : 32) || 32;
            displayTxt = defVal;
            break;
        }
        case 'elPadding': {
            defVal = parseInt(el.dataset.defaultPadding) || 0;
            displayTxt = defVal;
            break;
        }
        case 'elWidth': {
            if (isStretchableFreeText(el)) {
                delete el.dataset.scaleX;
                el.style.width = 'max-content';
                window.syncElementTransform(el);
                if (window.TextFreeCorner && typeof window.TextFreeCorner.isActiveFor === 'function' && window.TextFreeCorner.isActiveFor(el)) {
                    window.TextFreeCorner.syncBoxFromDom(el);
                }
                defVal = el.offsetWidth || 150;
            } else if (isBadge) {
                defVal = parseInt(el.dataset.defaultWidth) || 200;
            } else {
                el.style.width = 'auto';
                defVal = el.offsetWidth || 150;
            }
            displayTxt = defVal + 'px';
            el.dataset.customW = defVal;
            break;
        }
        case 'elHeight': {
            if (isStretchableFreeText(el)) {
                delete el.dataset.scaleY;
                el.style.height = 'auto';
                window.syncElementTransform(el);
                if (window.TextFreeCorner && typeof window.TextFreeCorner.isActiveFor === 'function' && window.TextFreeCorner.isActiveFor(el)) {
                    window.TextFreeCorner.syncBoxFromDom(el);
                }
                defVal = el.offsetHeight || 40;
            } else if (isBadge) {
                defVal = parseInt(el.dataset.defaultHeight) || 100;
            } else {
                el.style.height = 'auto';
                defVal = el.offsetHeight || 40;
            }
            displayTxt = defVal + 'px';
            el.dataset.customH = defVal;
            break;
        }
        case 'elBgOpacity': {
            defVal = el.dataset.defaultBgOpacity !== undefined ? parseInt(el.dataset.defaultBgOpacity) : 0;
            displayTxt = defVal + '%';
            if (defVal === 0) {
                el.dataset.storedBgModified = 'false';
                el.style.background = 'transparent';
            }
            break;
        }
        case 'elOpacity': {
            defVal = el.dataset.defaultOpacity !== undefined ? parseInt(el.dataset.defaultOpacity) : 100;
            displayTxt = defVal + '%';
            break;
        }
        case 'elRotate': {
            defVal = el.dataset.defaultRotate !== undefined ? parseInt(el.dataset.defaultRotate) : 0;
            displayTxt = defVal + '°';
            break;
        }
        case 'elRadius': {
            defVal = el.dataset.defaultRadius !== undefined ? parseInt(el.dataset.defaultRadius) : 0;
            displayTxt = defVal;
            break;
        }
        case 'elShadow': {
            defVal = el.dataset.defaultShadow !== undefined ? parseInt(el.dataset.defaultShadow) : 0;
            displayTxt = defVal;
            break;
        }
        case 'elBlur': {
            defVal = el.dataset.defaultBlur !== undefined ? parseInt(el.dataset.defaultBlur) : 0;
            displayTxt = defVal;
            break;
        }
        case 'elBorderWidth': {
            defVal = el.dataset.defaultBorderWidth !== undefined ? parseInt(el.dataset.defaultBorderWidth) : 0;
            displayTxt = defVal;
            break;
        }
        case 'elTextStrokeWidth': {
            defVal = el.dataset.defaultTextStrokeWidth !== undefined ? parseFloat(el.dataset.defaultTextStrokeWidth) : 0;
            displayTxt = defVal + 'px';
            break;
        }
        case 'elLetterSp': {
            defVal = el.dataset.defaultLetterSp !== undefined ? parseInt(el.dataset.defaultLetterSp) : 0;
            displayTxt = defVal + 'px';
            break;
        }
        case 'elWeightSlider': {
            defVal = el.dataset.defaultWeight !== undefined ? parseInt(el.dataset.defaultWeight) : 700;
            displayTxt = defVal;
            break;
        }
        default:
            return false;
    }

    input.value = defVal;
    input._lastVal = defVal;

    const valSpan = document.getElementById(id + 'Val');
    if (valSpan) {
        valSpan.textContent = displayTxt;
    }

    applyElSettings();

    if (id === 'elLetterSp' || id === 'elWeightSlider') {
        if (typeof applyFontSettings === 'function') applyFontSettings();
        if (typeof applyElWeight === 'function') applyElWeight();
    }

    if (typeof updateDrawHistory === 'function') updateDrawHistory();
    return true;
};

// ==================== OTOMATİK BOYUTLANDIRMA BUTONU FONKSİYONU ====================
window.resetElementToAutoSize = function() {
    const el = (typeof selectedEl !== 'undefined' && selectedEl) ? selectedEl : (window.selectedEl || null);
    if (!el) return;

    const isBadge = el.classList.contains('callout-wrap') || 
                    el.classList.contains('svg-callout') || 
                    el.classList.contains('callout-item') || 
                    el.classList.contains('added-icon') || 
                    el.classList.contains('is-svg-icon') || 
                    !!el.querySelector('svg');

    if (isBadge) {
        const defW = parseInt(el.dataset.defaultWidth) || 200;
        const defH = parseInt(el.dataset.defaultHeight) || 100;
        el.style.width = defW + 'px';
        el.style.height = defH + 'px';
        el.dataset.customW = defW;
        el.dataset.customH = defH;

        if ($('elWidth')) {
            $('elWidth').value = defW;
            if ($('elWidthVal')) $('elWidthVal').textContent = defW + 'px';
        }
        if ($('elHeight')) {
            $('elHeight').value = defH;
            if ($('elHeightVal')) $('elHeightVal').textContent = defH + 'px';
        }
    } else {
        el.style.width = isStretchableFreeText(el) ? 'max-content' : 'auto';
        el.style.height = 'auto';
        el.style.maxWidth = '';
        el.style.maxHeight = '';
        delete el.dataset.customW;
        delete el.dataset.customH;
        delete el.dataset.scaleX;
        delete el.dataset.scaleY;
        window.syncElementTransform(el);

        const newW = el.offsetWidth || 150;
        const newH = el.offsetHeight || 40;
        if ($('elWidth')) {
            $('elWidth').value = newW;
            if ($('elWidthVal')) $('elWidthVal').textContent = newW + 'px';
        }
        if ($('elHeight')) {
            $('elHeight').value = newH;
            if ($('elHeightVal')) $('elHeightVal').textContent = newH + 'px';
        }
    }

    const innerItem = el.querySelector('.callout-item');
    if (innerItem) {
        innerItem.style.width = '100%';
        innerItem.style.height = '100%';
    }
    const svg = el.querySelector('svg');
    if (svg) {
        svg.style.width = '100%';
        svg.style.height = '100%';
    }

    if (typeof updateDrawHistory === 'function') updateDrawHistory();
};

let _applyElSettingsRaf = null;
function bindElSettings(){
    const ids=['elFontSize','elPadding','elWidth','elHeight','elTextColor','elBgColor','elBgOpacity','elOpacity','elRotate','elRadius','elShadow','elBlur','elBorderColor','elBorderWidth','elTextStrokeColor','elTextStrokeWidth','elLetterSp','elWeightSlider'];
    ids.forEach(id=>{
        const inputEl = $(id);
        if(!inputEl) return;

        inputEl.addEventListener('input', function(){
            if(window._loadingElSettings) return;
            if(selectedEl && selectedEl.dataset.editingText) return;

            if (id === 'elBgColor' || id === 'elBgOpacity') {
                window._activeElSettingProp = 'bg';
                const bgTargets = (window.selectedElements && window.selectedElements.length > 1)
                    ? window.selectedElements
                    : (selectedEl ? [selectedEl] : []);
                bgTargets.forEach(t => { if (t && t.dataset) t.dataset.storedBgModified = 'true'; });
            } else if (id === 'elFontSize') {
                window._activeElSettingProp = 'fontSize';
            } else if (id === 'elWidth' || id === 'elHeight') {
                window._activeElSettingProp = 'size';
            } else if (id === 'elTextColor') {
                window._activeElSettingProp = 'textColor';
            } else if (id === 'elShadow') {
                window._activeElSettingProp = 'shadow';
            } else if (id === 'elTextStrokeColor' || id === 'elTextStrokeWidth') {
                window._activeElSettingProp = 'stroke';
            } else if (id === 'elOpacity' || id === 'elRotate' || id === 'elRadius' || id === 'elBlur' || id === 'elBorderColor' || id === 'elBorderWidth' || id === 'elPadding') {
                window._activeElSettingProp = 'box';
            } else {
                window._activeElSettingProp = null;
            }

            if (_applyElSettingsRaf) cancelAnimationFrame(_applyElSettingsRaf);
            _applyElSettingsRaf = requestAnimationFrame(() => {
                _applyElSettingsRaf = null;
                applyElSettings();
            });
        });

        // Çift tıklama dinleyicisi (input üzerinde)
        inputEl.addEventListener('dblclick', function(e) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof window.resetElSettingSlider === 'function') {
                window.resetElSettingSlider(inputEl);
            }
        });

        // Kapsayıcı (.slider-group) üzerinde çift tıklama dinleyicisi
        const grp = inputEl.closest('.slider-group');
        if (grp && !grp._dblBound) {
            grp._dblBound = true;
            grp.addEventListener('dblclick', function(e) {
                e.preventDefault();
                e.stopPropagation();
                if (typeof window.resetElSettingSlider === 'function') {
                    window.resetElSettingSlider(inputEl);
                }
            });

            let lastGroupClick = 0;
            grp.addEventListener('click', function(e) {
                const now = Date.now();
                if (now - lastGroupClick < 350) {
                    e.preventDefault();
                    e.stopPropagation();
                    if (typeof window.resetElSettingSlider === 'function') {
                        window.resetElSettingSlider(inputEl);
                    }
                    lastGroupClick = 0;
                } else {
                    lastGroupClick = now;
                }
            });
        }
    });
}

function resetElSettings(){
    if(!selectedEl)return;

    const targets = (window.selectedElements && window.selectedElements.length > 1)
        ? window.selectedElements
        : [selectedEl];

    let needsStandardApply = false;
    targets.forEach(el => {
        if (el.dataset.originalStyle) {
            el.style.cssText = el.dataset.originalStyle;
            delete el.dataset.customFont;
        } else {
            delete el.dataset.customFont;
            needsStandardApply = true;
        }
    });

    if (selectedEl.dataset.originalStyle) {
        if(typeof loadElSettings === 'function') loadElSettings(selectedEl);
        if(typeof loadElFont === 'function') loadElFont(selectedEl);
    }

    if (needsStandardApply) {
        $('elFontSize').value=selectedEl.dataset.defaultFont||32;
        $('elPadding').value=15;
        $('elWidth').value=0;
        $('elHeight').value=0;
        $('elTextColor').value='#ffffff';
        $('elBgColor').value='#0f172a';
        $('elBgOpacity').value=85;
        $('elOpacity').value=100;
        $('elRotate').value=0;
        $('elRadius').value=8;
        $('elShadow').value=0;
        $('elBlur').value=0;
        $('elBorderColor').value='#38bdf8';
        $('elBorderWidth').value=0;
        $('elFontFamily').value='';
        $('elFontWeight2').value='';
        $('elFontStyle2').value='';
        $('elLetterSp').value=0;
        $('elLetterSpVal').textContent='0';
        $('elWeightSlider').value=700;
        $('elWeightVal').textContent='700';
        applyElSettings();
        applyFontSettings();
    }
}

function hasImageOnCanvas() {
    if (typeof uploadedImgUrl !== 'undefined' && uploadedImgUrl && uploadedImgUrl !== '') return true;
    if (typeof window.uploadedImgUrl !== 'undefined' && window.uploadedImgUrl) return true;
    const pl = document.getElementById('photo-layer');
    if (pl && pl.style.backgroundImage && pl.style.backgroundImage !== 'none' && pl.style.backgroundImage !== '') return true;
    const panel = document.querySelector('.photo-panel');
    if (panel && ((panel.style.backgroundImage && panel.style.backgroundImage !== 'none') || panel.querySelector('img'))) return true;
    return false;
}
window.hasImageOnCanvas = hasImageOnCanvas;

function getNextCanvasElementZIndex() {
    const existingLayers = Array.from(document.querySelectorAll('#canvas-container .canvas-el, #canvas-container .draggable, #three-d-layer, #saber-layer, [data-layer-uid]'));
    let maxZ = 50;
    existingLayers.forEach(l => {
        const rawZ = l.dataset?.layerZIndex || l.style?.zIndex;
        let z = parseInt(rawZ, 10);
        if (isNaN(z) || z >= 9000) {
            z = parseInt(window.getComputedStyle ? window.getComputedStyle(l).zIndex : 0, 10) || 0;
        }
        if (z > maxZ && z < 9000) maxZ = z;
    });
    return maxZ + 5;
}
window.getNextCanvasElementZIndex = getNextCanvasElementZIndex;

function addCustomTextBox(initialText = 'ÖZEL METİN VEYA BAŞLIK'){
    const el=document.createElement('div');
    el.className='draggable canvas-el custom-text-box custom-text-el';
    el.textContent=initialText || 'ÖZEL METİN VEYA BAŞLIK';
    el.dataset.label='Özel Kutu';
    el.dataset.rotation='0';
    el.dataset.shadowVal='10';
    el.dataset.blurVal='0';
    el.dataset.storedBgHex='#ffffff';
    el.dataset.storedBgOpacity='90';
    el.dataset.storedBorderColor='#000000';
    el.dataset.storedBorderWidth='2';
    el.id = 'textbox_' + Date.now();
    
    const cContainer = document.getElementById('canvas-container');
    const cW = (cContainer && parseFloat(cContainer.style.width)) || (cContainer && cContainer.offsetWidth) || (typeof uploadedImgW !== 'undefined' && uploadedImgW > 0 ? uploadedImgW : 1920);
    const cH = (cContainer && parseFloat(cContainer.style.height)) || (cContainer && cContainer.offsetHeight) || (typeof uploadedImgH !== 'undefined' && uploadedImgH > 0 ? uploadedImgH : 1080);
    
    const hasImg = hasImageOnCanvas();
    const baseFontSize = hasImg ? Math.max(56, Math.min(110, Math.round(cW * 0.035))) : Math.max(36, Math.min(80, Math.round(cW * 0.025)));
    
    el.dataset.defaultFont = baseFontSize.toString();
    el.dataset.defaultPadding = '20';
    el.dataset.defaultRadius = '12';
    el.dataset.defaultWidth = '0';
    el.dataset.defaultHeight = '0';
    el.dataset.defaultBgHex = '#ffffff';
    el.dataset.defaultBgOpacity = '90';
    el.dataset.defaultBorderColor = '#000000';
    el.dataset.defaultBorderWidth = '2';
    el.dataset.defaultShadow = '10';
    el.dataset.defaultOpacity = '100';
    el.dataset.defaultRotate = '0';
    el.style.fontSize = baseFontSize + 'px';
    el.style.padding = '20px 30px';
    el.style.borderRadius = '12px';
    el.style.background = 'rgba(255,255,255,0.9)';
    el.style.color = '#000000';
    el.style.border = '2px solid #000000';
    el.style.boxShadow = '0 10px 20px rgba(0,0,0,0.5)';
    const newZ = getNextCanvasElementZIndex();
    el.dataset.layerZIndex = String(newZ);
    el.style.setProperty('z-index', String(newZ), 'important');
    
    const fontToUse = (typeof currentFont !== 'undefined' && currentFont) ? currentFont : "'Archivo Black',sans-serif";
    el.style.fontFamily = fontToUse;

    const estW = Math.min(cW - 60, Math.round(baseFontSize * 11));
    const estH = Math.round(baseFontSize * 2.2);
    const posX = Math.max(20, Math.round((cW - estW) / 2));
    const posY = Math.max(20, Math.round((cH - estH) / 2) - 40);
    el.style.left = posX + 'px';
    el.style.top = posY + 'px';

    const targetLayer = (typeof uiLayer !== 'undefined' && uiLayer) ? uiLayer : (document.getElementById('ui-layer') || cContainer);
    if (targetLayer) targetLayer.appendChild(el);

    if(window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
        window.CanvasEmptyState.dismiss();
    } else {
        const es = document.getElementById('canvasEmptyState');
        if (es) { es.classList.add('is-hidden'); es.style.display = 'none'; }
    }
    const cContBox = document.getElementById('canvas-container');
    if (cContBox && !cContBox.style.backgroundColor) cContBox.style.backgroundColor = '#ffffff';
    const pLayBox = document.getElementById('photo-layer');
    if (pLayBox && (!pLayBox.style.backgroundImage || pLayBox.style.backgroundImage === 'none') && !pLayBox.style.backgroundColor) {
        pLayBox.style.backgroundColor = '#ffffff';
    }
    if(typeof window.renderLayers === 'function') window.renderLayers();
    bindDrag(el);
    enableInlineEdit(el);
    if (typeof window.addTextHandles === 'function') {
        window.addTextHandles(el);
    }
    if(typeof isCanvaMode!=='undefined' && isCanvaMode)canvaOverlays.push(el);
    if(typeof window.recordHistory === 'function') window.recordHistory('Çerçeveli Metin eklendi');
    if(typeof window.requestAutoSave === 'function') window.requestAutoSave();
    if(typeof selectElement === 'function') {
        selectElement(el, false, true, false);
    } else if(typeof window.selectElement === 'function') {
        window.selectElement(el, false, true, false);
    }
    const elSettings = document.getElementById('elSettings');
    if (elSettings) elSettings.style.display = 'none';
    return el;
}

function addCustomTextOnly(initialText = 'SERBEST YAZI'){
    const el=document.createElement('div');
    el.className='draggable canvas-el custom-text-el';
    el.textContent=initialText || 'SERBEST YAZI';
    el.dataset.label='Serbest Yazı';
    el.dataset.rotation='0';
    el.dataset.shadowVal='0';
    el.dataset.blurVal='0';
    el.dataset.storedBgHex='#000000';
    el.dataset.storedBgOpacity='0';
    el.dataset.storedBorderColor='#000000';
    el.dataset.storedBorderWidth='0';
    el.id = 'text_' + Date.now();
    
    const cContainer = document.getElementById('canvas-container');
    const cW = (cContainer && parseFloat(cContainer.style.width)) || (cContainer && cContainer.offsetWidth) || (typeof uploadedImgW !== 'undefined' && uploadedImgW > 0 ? uploadedImgW : 1920);
    const cH = (cContainer && parseFloat(cContainer.style.height)) || (cContainer && cContainer.offsetHeight) || (typeof uploadedImgH !== 'undefined' && uploadedImgH > 0 ? uploadedImgH : 1080);
    
    const hasImg = hasImageOnCanvas();
    
    // Görsel varken tuval çözünürlüğüne uygun büyük ve belirgin varsayılan boyut (72px - 140px arası)
    let baseFontSize;
    if (hasImg) {
        baseFontSize = Math.max(72, Math.min(140, Math.round(cW * 0.042)));
    } else {
        baseFontSize = Math.max(48, Math.min(90, Math.round(cW * 0.03)));
    }
    
    el.dataset.defaultFont = baseFontSize.toString();
    el.style.fontSize = baseFontSize + 'px';
    el.style.padding = '10px 16px';
    el.style.background = 'transparent';
    el.style.whiteSpace = 'pre';
    el.style.width = 'max-content';

    const isMob = (typeof window.isMobileDevice === 'function' && window.isMobileDevice()) || window.innerWidth <= 768;
    const isLight = !isMob && (document.documentElement.getAttribute('data-theme') === 'light' || 
                    document.body.getAttribute('data-theme') === 'light' || 
                    localStorage.getItem('emlak_app_theme') !== 'dark');
    
    const defaultColor = hasImg ? '#ffffff' : (isLight ? '#000000' : '#ffffff');
    el.style.color = defaultColor;
    el.style.border = 'none';
    el.style.textShadow = hasImg ? '0 2px 14px rgba(0,0,0,0.85), 0 0 3px rgba(0,0,0,0.9)' : 'none';
    const newZ = getNextCanvasElementZIndex();
    el.dataset.layerZIndex = String(newZ);
    el.style.setProperty('z-index', String(newZ), 'important');
    
    const fontToUse = (typeof currentFont !== 'undefined' && currentFont) ? currentFont : "'Archivo Black',sans-serif";
    el.style.fontFamily = fontToUse;

    // Metin genişliğini font büyüklüğüne göre hesaplayıp tuvalin ortasına konumlandır
    const estW = Math.round(baseFontSize * 7.5);
    const estH = Math.round(baseFontSize * 1.3);
    const posX = Math.max(20, Math.round((cW - estW) / 2));
    const posY = Math.max(20, Math.round((cH - estH) / 2));
    el.style.left = posX + 'px';
    el.style.top = posY + 'px';

    const targetLayer = (typeof uiLayer !== 'undefined' && uiLayer) ? uiLayer : (document.getElementById('ui-layer') || cContainer);
    if (targetLayer) targetLayer.appendChild(el);

    if(window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
        window.CanvasEmptyState.dismiss();
    } else {
        const es = document.getElementById('canvasEmptyState');
        if (es) { es.classList.add('is-hidden'); es.style.display = 'none'; }
    }
    const cCont = document.getElementById('canvas-container');
    if (cCont && !cCont.style.backgroundColor) cCont.style.backgroundColor = '#ffffff';
    const pLay = document.getElementById('photo-layer');
    if (pLay && (!pLay.style.backgroundImage || pLay.style.backgroundImage === 'none') && !pLay.style.backgroundColor) {
        pLay.style.backgroundColor = '#ffffff';
    }
    if(typeof window.renderLayers === 'function') window.renderLayers();
    bindDrag(el);
    enableInlineEdit(el);
    if (typeof window.addTextHandles === 'function') {
        window.addTextHandles(el);
    }
    if(typeof isCanvaMode!=='undefined' && isCanvaMode)canvaOverlays.push(el);
    if(typeof window.recordHistory === 'function') window.recordHistory('Serbest Yazı eklendi');
    if(typeof window.requestAutoSave === 'function') window.requestAutoSave();
    if(typeof selectElement === 'function') {
        selectElement(el, false, true, false);
    } else if(typeof window.selectElement === 'function') {
        window.selectElement(el, false, true, false);
    }
    const elSettings = document.getElementById('elSettings');
    if (elSettings) elSettings.style.display = 'none';
    return el;
}

window.addCustomTextOnly = addCustomTextOnly;
window.createCustomTextOnly = addCustomTextOnly;
window.addCustomTextBox = addCustomTextBox;
window.createCustomTextBox = addCustomTextBox;

function initGlobalTooltip() {
    let tip = document.querySelector('.global-tooltip');
    if (!tip) {
        tip = document.createElement('div');
        tip.className = 'global-tooltip';
        document.body.appendChild(tip);
    }

    let tooltipTimer = null;
    let currentTarget = null;

    document.addEventListener('mouseover', (e) => {
        const target = e.target.closest('[data-tooltip]');
        if (!target) return;
        if (target === currentTarget) return;

        currentTarget = target;
        const text = target.getAttribute('data-tooltip');
        if (!text) return;

        clearTimeout(tooltipTimer);
        // 1.5 saniye bekledikten sonra bilgilendirme yazısı gelsin
        tooltipTimer = setTimeout(() => {
            if (currentTarget !== target) return;
            tip.innerHTML = text;
            tip.classList.add('show');
            
            const rect = target.getBoundingClientRect();
            
            // Konumlandırma (varsayılan olarak butonun altı)
            let top = rect.bottom + 8;
            let left = rect.left + (rect.width / 2) - (tip.offsetWidth / 2);
            
            // Ekrandan taşma düzeltmeleri
            if (top + tip.offsetHeight > window.innerHeight - 10) {
                top = rect.top - tip.offsetHeight - 8;
            }
            if (left < 10) left = 10;
            if (left + tip.offsetWidth > window.innerWidth - 10) {
                left = window.innerWidth - tip.offsetWidth - 10;
            }
            
            tip.style.top = top + 'px';
            tip.style.left = left + 'px';
        }, 1500);
    });

    document.addEventListener('mouseout', (e) => {
        const target = e.target.closest('[data-tooltip]');
        if (!target) return;
        if (e.relatedTarget && target.contains(e.relatedTarget)) return;

        clearTimeout(tooltipTimer);
        currentTarget = null;
        tip.classList.remove('show');
    });
}


// ==================== YAZI SABER (GLOW) ====================

window.setTextSaberPreset = function(key) {
    if (!$('textSaberPresets')) return;
    $('textSaberPresets').querySelectorAll('.sep-preset').forEach(x => x.classList.remove('active'));
    const el = $('textSaberPresets').querySelector(`[data-preset="${key}"]`);
    if (el) el.classList.add('active');
    
    if (window.SaberEngine && window.SaberEngine.presets[key]) {
        const pData = SaberEngine.presets[key];
        if (pData.settings.coreSize) $('textSaberCoreSize').value = pData.settings.coreSize;
        if (pData.settings.glowSize) $('textSaberGlowSize').value = pData.settings.glowSize;
        if (pData.settings.intensity) $('textSaberIntensity').value = pData.settings.intensity;
        if (pData.settings.flickerAmount !== undefined) $('textSaberFlicker').value = Math.round(pData.settings.flickerAmount * 100);
        
        if (pData.settings.glowColor !== undefined) {
            const hexGlow = typeof pData.settings.glowColor === 'string' ? pData.settings.glowColor : '#' + pData.settings.glowColor.toString(16).padStart(6, '0');
            $('textSaberCustomGlow').value = hexGlow;
        }
        if (pData.settings.coreColor !== undefined) {
            const hexCore = typeof pData.settings.coreColor === 'string' ? pData.settings.coreColor : '#' + pData.settings.coreColor.toString(16).padStart(6, '0');
            $('textSaberCustomCore').value = hexCore;
        }

        $('textSaberCoreSizeVal').textContent = $('textSaberCoreSize').value;
        $('textSaberGlowSizeVal').textContent = $('textSaberGlowSize').value;
        $('textSaberIntensityVal').textContent = $('textSaberIntensity').value;
        $('textSaberFlickerVal').textContent = $('textSaberFlicker').value;
    }
    applyTextSaberOpts();
};

window.setTextSaberColor = function(key) {
    if (!$('textSaberColors')) return;
    if (window.SaberEngine && window.SaberEngine.colorPresets[key]) {
        const c = window.SaberEngine.colorPresets[key];
        const glowHex = '#' + c.glow.toString(16).padStart(6, '0');
        const coreHex = '#' + c.core.toString(16).padStart(6, '0');
        $('textSaberCustomGlow').value = glowHex;
        $('textSaberCustomCore').value = coreHex;
    }
    applyTextSaberOpts();
};

function loadTextSaberSettings(el) {
    if (!el) return;
    const isSaber = (el.dataset.saberActive === 'true' || (el.classList && (el.classList.contains('neon-box-active') || el.classList.contains('neon-text-active'))));
    const chk = document.getElementById('elTextSaber');
    if (chk) chk.checked = isSaber;

    const btn = document.getElementById('btnToggleElNeon');
    const btnText = document.getElementById('btnToggleElNeonText');
    if (btn) {
        if (isSaber) {
            btn.classList.add('active');
            if (btnText) btnText.textContent = 'Neon Açık';
        } else {
            btn.classList.remove('active');
            if (btnText) btnText.textContent = 'Neon Kapalı';
        }
    }

    const optsDiv = document.getElementById('textSaberOptions');
    if (optsDiv) optsDiv.style.display = 'none';

    if (typeof window.syncNeonTextUI === 'function') {
        window.syncNeonTextUI(el);
    }
}

window.applyTextSaberToggle = function() {
    if (!selectedEl || window._loadingElSettings) return;
    if (typeof window.toggleTextNeon === 'function') {
        window.toggleTextNeon();
    }
};

window.applyTextSaberOpts = function() {
    if (!selectedEl || window._loadingElSettings) return;
    if (typeof window.updateNeonTextParams === 'function') {
        window.updateNeonTextParams();
    }
};

window.syncQuickDetailsAccordion = function(el) {
    const acc = document.getElementById('accordionDetailsEdit');
    const body = document.getElementById('quickDetailsContent');
    if (!acc || !body) return;

    if (!el) {
        acc.style.display = 'none';
        acc.open = false;
        return;
    }

    acc.style.display = 'block';

    const isDetailsContainer = (el.id === 'elDetails' || el.dataset?.layerUid === 'ui_details' || (el.classList && el.classList.contains('sh-box')) || !!(el.querySelector && el.querySelector('#infoLineText')));

    if (isDetailsContainer) {
        const brutIn = document.getElementById('f_brut') || document.getElementById('propM2') || document.getElementById('c_size');
        const odaIn = document.getElementById('f_oda') || document.getElementById('propRooms') || document.getElementById('fld_oda') || document.getElementById('c_rooms');
        const priceIn = document.getElementById('priceInput') || document.getElementById('c_price');
        const descIn = document.getElementById('descInput');

        const brutVal = brutIn ? brutIn.value : '';
        const odaVal = odaIn ? odaIn.value : '';
        const priceVal = priceIn ? priceIn.value : '';
        const descVal = descIn ? descIn.value : '';

        body.innerHTML = `
            <div style="font-size:11px; color:#94a3b8; margin-bottom:8px;">
                Şablon kutusunun metinlerini buradan düzenleyebilirsiniz. Tuval anlık güncellenir.
            </div>
            <div class="row-2" style="margin-bottom:6px;">
                <div class="input-group">
                    <label style="font-size:10.5px; font-weight:700;">Brüt m²</label>
                    <input type="text" id="quick_f_brut" value="${brutVal}" placeholder="Örn: 135 m²" oninput="window.updateQuickField('f_brut', this.value)">
                </div>
                <div class="input-group">
                    <label style="font-size:10.5px; font-weight:700;">Oda Sayısı</label>
                    <input type="text" id="quick_f_oda" value="${odaVal}" placeholder="Örn: 3+1" oninput="window.updateQuickField('f_oda', this.value)">
                </div>
            </div>
            <div class="input-group" style="margin-bottom:6px;">
                <label style="font-size:10.5px; font-weight:700;">Fiyat</label>
                <input type="text" id="quick_priceInput" value="${priceVal}" placeholder="Örn: 4.750.000 TL" oninput="window.updateQuickField('priceInput', this.value)">
            </div>
            <div class="input-group" style="margin-bottom:8px;">
                <label style="font-size:10.5px; font-weight:700;">Açıklama</label>
                <textarea id="quick_descInput" rows="2" style="width:100%; min-height:48px; padding:6px 8px; font-size:12px; resize:vertical;" placeholder="İlan açıklaması..." oninput="window.updateQuickField('descInput', this.value)">${descVal}</textarea>
            </div>
            <button type="button" class="btn-action" style="width:100%; height:32px; font-size:11.5px; font-weight:700; display:flex; align-items:center; justify-content:center; gap:6px;" onclick="if(typeof switchTab==='function') switchTab('data'); if(window.toggleSmartSuggestions) window.toggleSmartSuggestions(true);" title="Tüm veri alanları için Giriş sekmesini açar">
                <i class="fa-solid fa-arrow-up-right-from-square"></i> Tüm Giriş Formunu Aç
            </button>
        `;
    } else {
        const currentText = (el.innerText || el.textContent || '').trim();
        body.innerHTML = `
            <div style="font-size:11px; color:#94a3b8; margin-bottom:8px;">
                Metin içeriğini doğrudan buradan değiştirebilirsiniz.
            </div>
            <div class="input-group" style="margin-bottom:8px;">
                <label style="font-size:10.5px; font-weight:700;">Metin İçeriği</label>
                <textarea id="quickEditTextContent" rows="3" style="width:100%; min-height:60px; padding:8px 10px; border-radius:6px; font-size:12.5px; line-height:1.4; resize:vertical; background:var(--dark-3, #ffffff); color:var(--text, #0f172a); border:1px solid var(--border, #cbd5e1);" placeholder="Metin yazın..." oninput="window.applyQuickTextContent(this.value)">${currentText}</textarea>
            </div>
        `;
    }
};

window.updateQuickField = function(fieldId, val) {
    const targets = [
        document.getElementById(fieldId),
        (fieldId === 'f_brut' ? (document.getElementById('propM2') || document.getElementById('c_size')) : null),
        (fieldId === 'f_oda' ? (document.getElementById('propRooms') || document.getElementById('fld_oda') || document.getElementById('c_rooms')) : null),
        (fieldId === 'priceInput' ? document.getElementById('c_price') : null)
    ].filter(Boolean);

    targets.forEach(t => {
        t.value = val;
        if (typeof t.oninput === 'function') t.oninput();
    });

    if (typeof renderData === 'function') renderData();
    if (typeof window.syncKolajFromForm === 'function') window.syncKolajFromForm();
};

window.applyQuickTextContent = function(val) {
    if (!selectedEl) return;
    selectedEl.innerText = val;
    if (typeof updateDrawHistory === 'function') updateDrawHistory();
    if (window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
        window.SaberEngine.updateTextSaberPositions();
    }
};

/**
 * ============================================
 * STATE MANAGER EVENT LISTENER (Reactivity)
 * ============================================
 */
if (window.EmlakState) {
    window.EmlakState.addEventListener('selectionChanged', (e) => {
        const { newEl } = e.detail;
        if (newEl) {
            // Bir eleman seçildi, arayüzü güncelle
            const noSelMsg = document.getElementById('noSelMsg');
            const elSettings = document.getElementById('elSettings');
            const accDetails = document.getElementById('accordionDetailsEdit');
            const elLabel = document.getElementById('elLabel');
            
            if(noSelMsg) noSelMsg.style.display = 'none';
            if(elSettings) {
                elSettings.style.display = 'block';
                elSettings.open = false; // Varsayılan kapalı
            }
            if(accDetails) {
                accDetails.style.display = 'block';
                accDetails.open = false; // Varsayılan kapalı
            }
            if(elLabel) elLabel.textContent = newEl.dataset.label ? ' · ' + newEl.dataset.label : '';
            
            if (typeof loadElSettings === 'function') loadElSettings(newEl);
            if (typeof loadElFont === 'function') loadElFont(newEl);
            if (typeof switchTab === 'function') switchTab('element');
        } else {
            // Seçim kaldırıldı, paneli gizle
            const noSelMsg = document.getElementById('noSelMsg');
            const elSettings = document.getElementById('elSettings');
            const accDetails = document.getElementById('accordionDetailsEdit');
            
            if(noSelMsg) noSelMsg.style.display = 'block';
            if(elSettings) {
                elSettings.style.display = 'none';
                elSettings.open = false;
            }
            if(accDetails) {
                accDetails.style.display = 'none';
                accDetails.open = false;
            }
        }
    });
}
