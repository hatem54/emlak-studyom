/**
 * ============================================
 * FONTS UI MODULE
 * ui/fonts.js
 * ============================================
 * 
 * Bağımlılıklar:
 * - config.js
 * 
 * Kullanılan yerler:
 * - ui/element.js
 * - main.js vb.
 */


// RECENT & FAVORITE FONTS LOGIC
let favFonts = [];
let recentFonts = [];
let isFavAccordionOpen = false;
try {
    const saved = localStorage.getItem('emlakstudiom_fav_fonts_open');
    if (saved !== null) isFavAccordionOpen = (saved === 'true');
} catch(e) {}

function loadFontPreferences() {
    try {
        favFonts = JSON.parse(localStorage.getItem('emlakstudiom_fav_fonts')) || [];
        recentFonts = JSON.parse(localStorage.getItem('emlakstudiom_recent_fonts')) || [];
        currentFont = "'Archivo Black',sans-serif";
        try { localStorage.setItem('emlakstudiom_currentFont', currentFont); } catch(e){}
        if (typeof window !== 'undefined') window.currentFont = currentFont;
    } catch(e) {
        favFonts = [];
        recentFonts = [];
        currentFont = "'Archivo Black',sans-serif";
        if (typeof window !== 'undefined') window.currentFont = currentFont;
    }
}

function saveFontPreferences() {
    localStorage.setItem('emlakstudiom_fav_fonts', JSON.stringify(favFonts));
    localStorage.setItem('emlakstudiom_recent_fonts', JSON.stringify(recentFonts));
}

function toggleFavFont(family, e) {
    if(e) e.stopPropagation();
    if(favFonts.includes(family)) {
        favFonts = favFonts.filter(f => f !== family);
    } else {
        favFonts.push(family);
        isFavAccordionOpen = true;
        try { localStorage.setItem('emlakstudiom_fav_fonts_open', 'true'); } catch(err){}
    }
    saveFontPreferences();
    buildFontUI(); // re-render
}

function addRecentFont(family) {
    recentFonts = recentFonts.filter(f => f !== family);
    recentFonts.unshift(family);
    if(recentFonts.length > 5) recentFonts = recentFonts.slice(0, 5);
    saveFontPreferences();
    // We don't re-render immediately to avoid UI jumping while clicking
}

function buildFontUI(){
    const sel=$('fontQuickSelect'), grid=$('fontGrid');
    if(!sel || !grid) return;
    
    sel.innerHTML = '<option value="">-- Font Seçin --</option>';
    grid.innerHTML = '';
    
    loadFontPreferences();
    
    // Group fonts
    const grouped = {};
    FONTS.forEach(f => {
        if(!grouped[f.cat]) grouped[f.cat] = [];
        grouped[f.cat].push(f);
        
        const opt=document.createElement('option');
        opt.value=f.family;
        opt.textContent=f.name;
        sel.appendChild(opt);
    });

    // Helper to render a font item
    const renderFontItem = (f, container) => {
        const prev = document.createElement('div');
        prev.className = 'font-preview' + (f.family === currentFont ? ' active' : '');
        prev.style.fontFamily = f.family;
        prev.dataset.family = f.family;
        prev.style.position = 'relative';
        
        // Heart icon
        const isFav = favFonts.includes(f.family);
        const heart = document.createElement('i');
        heart.className = isFav ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
        heart.style.position = 'absolute';
        heart.style.right = '10px';
        heart.style.top = '50%';
        heart.style.transform = 'translateY(-50%)';
        heart.style.color = isFav ? '#ef4444' : '#94a3b8';
        heart.style.cursor = 'pointer';
        heart.onclick = (e) => toggleFavFont(f.family, e);
        
        const textSpan = document.createElement('span');
        textSpan.textContent = f.name;
        
        prev.appendChild(textSpan);
        prev.appendChild(heart);
        
        prev.onclick = () => {
            document.querySelectorAll('.font-preview').forEach(x => x.classList.remove('active'));
            prev.classList.add('active');
            sel.value = f.family;
            currentFont = f.family;
            window.currentFont = f.family;
            try { localStorage.setItem('emlakstudiom_currentFont', f.family); } catch(e){}
            addRecentFont(f.family);
            const activeTarget = (typeof selectedEl !== 'undefined' && selectedEl) ? selectedEl : window.selectedEl;
            if (activeTarget && activeTarget.dataset) {
                delete activeTarget.dataset.customFont;
                activeTarget.style.fontFamily = f.family;
                if (activeTarget.dataset.textWarpActive === 'true' && window.TextProTools && typeof window.TextProTools.rerenderTextWarp === 'function') {
                    window.TextProTools.rerenderTextWarp(activeTarget);
                }
            }
            applyFontSettings();
            if(typeof window.requestAutoSave === 'function') window.requestAutoSave();
        };
        container.appendChild(prev);
    };

    // 1. Render Favorites (Akordiyon Buton)
    if(favFonts.length > 0) {
        const accWrapper = document.createElement('div');
        accWrapper.className = 'font-fav-accordion';

        const accBtn = document.createElement('button');
        accBtn.type = 'button';
        accBtn.className = 'font-fav-btn' + (isFavAccordionOpen ? ' open' : '');
        accBtn.title = 'Favori fontları aç veya kapat';

        const leftSpan = document.createElement('span');
        leftSpan.style.display = 'flex';
        leftSpan.style.alignItems = 'center';
        leftSpan.style.gap = '6px';
        leftSpan.innerHTML = '<i class="fa-solid fa-star" style="color:#f59e0b; font-size:11px;"></i> Favori Fontlar';

        const rightSpan = document.createElement('span');
        rightSpan.style.display = 'flex';
        rightSpan.style.alignItems = 'center';
        rightSpan.style.gap = '6px';

        const countBadge = document.createElement('span');
        countBadge.className = 'font-fav-badge';
        countBadge.textContent = favFonts.length;

        const chevron = document.createElement('i');
        chevron.className = 'fa-solid ' + (isFavAccordionOpen ? 'fa-chevron-down' : 'fa-chevron-right');
        chevron.style.fontSize = '9px';
        chevron.style.color = '#64748b';

        rightSpan.appendChild(countBadge);
        rightSpan.appendChild(chevron);

        accBtn.appendChild(leftSpan);
        accBtn.appendChild(rightSpan);

        const listCont = document.createElement('div');
        listCont.className = 'font-fav-list';
        listCont.style.display = isFavAccordionOpen ? 'flex' : 'none';

        favFonts.forEach(fam => {
            const f = FONTS.find(x => x.family === fam);
            if(f) renderFontItem(f, listCont);
        });

        accBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            isFavAccordionOpen = !isFavAccordionOpen;
            try { localStorage.setItem('emlakstudiom_fav_fonts_open', isFavAccordionOpen ? 'true' : 'false'); } catch(err){}
            
            accBtn.classList.toggle('open', isFavAccordionOpen);
            listCont.style.display = isFavAccordionOpen ? 'flex' : 'none';
            chevron.className = 'fa-solid ' + (isFavAccordionOpen ? 'fa-chevron-down' : 'fa-chevron-right');
        };

        accWrapper.appendChild(accBtn);
        accWrapper.appendChild(listCont);
        grid.appendChild(accWrapper);
    }

    // 2. Render Recent
    if(recentFonts.length > 0) {
        const tit = document.createElement('div');
        tit.className = 'font-cat-title';
        tit.innerHTML = '<i class="fa-solid fa-clock-rotate-left" style="color:#0284c7; margin-right:4px;"></i> Son Kullanılanlar';
        grid.appendChild(tit);
        
        recentFonts.forEach(fam => {
            const f = FONTS.find(x => x.family === fam);
            if(f) renderFontItem(f, grid);
        });
    }

    // 3. Render All Categories
    Object.keys(grouped).forEach(cat => {
        const tit = document.createElement('div');
        tit.className = 'font-cat-title';
        tit.textContent = cat;
        grid.appendChild(tit);
        
        grouped[cat].forEach(f => renderFontItem(f, grid));
    });
    if (sel && typeof currentFont !== 'undefined' && currentFont) {
        const normCur = String(currentFont).replace(/["'\s]/g, '').toLowerCase();
        const matchOpt = Array.from(sel.options).find(o => String(o.value).replace(/["'\s]/g, '').toLowerCase() === normCur);
        sel.value = matchOpt ? matchOpt.value : currentFont;
    }
    if (typeof window.syncTextBgTransparentUI === 'function') window.syncTextBgTransparentUI();
}

function buildElFontSelect(){
    const s=$('elFontFamily');if(!s)return;
    FONTS.forEach(f=>{const o=document.createElement('option');o.value=f.family;o.textContent=f.name;s.appendChild(o)});
}

function applyFontFromSelect(){
    const v=$('fontQuickSelect').value;
    if(!v)return;
    currentFont=v;
    try { localStorage.setItem('emlakstudiom_currentFont', v); } catch(e){}
    document.querySelectorAll('.font-preview').forEach(x=>x.classList.toggle('active',x.dataset.family===v));
    applyFontSettings();
    if(typeof window.requestAutoSave === 'function') window.requestAutoSave();
}

window.syncTextBgTransparentUI = function() {
    const cb = document.getElementById('globalBgTransparent');
    const btn = document.getElementById('btnBgTransparent');
    if (!btn || !cb) return;
    if (cb.checked) {
        btn.classList.add('active');
        btn.style.background = '';
        btn.style.color = '';
        btn.style.borderColor = '';
        btn.style.borderWidth = '';
        btn.title = 'Şeffaf zemin aktif (Kaldırmak için tıkla)';
    } else {
        btn.classList.remove('active');
        btn.style.background = '';
        btn.style.color = '';
        btn.style.borderColor = '';
        btn.style.borderWidth = '';
        btn.title = 'Zemini şeffaf yap';
    }
};

window.toggleTextBgTransparent = function() {
    const cb = document.getElementById('globalBgTransparent');
    if (!cb) return;
    cb.checked = !cb.checked;
    window.syncTextBgTransparentUI();
    if (typeof window.applyGlobalColors === 'function') window.applyGlobalColors();
};

window.setTextBgColor = function(colorVal) {
    const cb = document.getElementById('globalBgTransparent');
    if (cb) cb.checked = false;
    window.syncTextBgTransparentUI();
    if (typeof window.applyGlobalColors === 'function') window.applyGlobalColors('bg');
};

window.applyGlobalColors = function(changedProp){
    const prop = (typeof changedProp === 'string') ? changedProp : null;
    const tcEl = $('globalTextColor');
    const tbEl = $('globalTextBg');
    const tbTrans = $('globalBgTransparent');
    const tscEl = $('globalTextStrokeColor');
    const tswEl = $('globalTextStrokeWidth');
    const textColor = tcEl ? tcEl.value : '#ffffff';
    const textBgColor = (tbTrans && tbTrans.checked) ? 'transparent' : (tbEl ? tbEl.value : 'transparent');
    const textStrokeColor = tscEl ? tscEl.value : '#000000';
    const textStrokeWidth = tswEl ? tswEl.value : '0';

    if (typeof window.syncTextBgTransparentUI === 'function') window.syncTextBgTransparentUI();
    if($('globalTextStrokeWidthVal')) $('globalTextStrokeWidthVal').textContent=textStrokeWidth+'px';

    document.querySelectorAll('#canvas-container .canvas-el, #canvas-container .draggable').forEach(el=>{
        const isCurrentSel = (typeof selectedEl !== 'undefined' && selectedEl === el) || (window.selectedEl === el);
        if(el.dataset.customFont && !isCurrentSel) return;
        
        const isTemplateElement = el.id === 'elBadge' || el.id === 'elPrice' || el.id === 'infoLineText' || el.id.startsWith('canva');
        const isCallout = el.classList.contains('callout-wrap') || el.classList.contains('svg-callout') || el.classList.contains('co-neon-block');
        const isCerCeva = el.classList.contains('cerceve');
        const isNeonText = el.dataset.saberActive === 'true' || el.classList.contains('neon-text-el');
        const isWarpedText = el.dataset.textWarpActive === 'true';
        
        if (!isTemplateElement && !isCallout && !isCerCeva && !isNeonText) {
            if (isWarpedText) {
                if (!prop || prop === 'color') {
                    el.dataset.preWarpColor = textColor;
                    el.dataset.storedTextColor = textColor;
                    el.style.color = 'transparent';
                }
                if (!prop || prop === 'stroke') {
                    el.dataset.storedTextStrokeColor = textStrokeColor;
                    el.dataset.storedTextStrokeWidth = textStrokeWidth;
                    if (+textStrokeWidth > 0 || prop === 'stroke') {
                        el.dataset.preWarpStroke = +textStrokeWidth > 0 ? `${textStrokeWidth}px ${textStrokeColor}` : '';
                    }
                }
                if (!prop || prop === 'bg') {
                    el.style.backgroundColor = textBgColor;
                }
                if ((!prop || prop === 'color' || prop === 'stroke') && window.TextProTools && typeof window.TextProTools.rerenderTextWarp === 'function') {
                    window.TextProTools.rerenderTextWarp(el);
                }
            } else {
                if (!prop || prop === 'color') {
                    el.style.color = textColor;
                }
                if (!prop || prop === 'bg') {
                    el.style.backgroundColor = textBgColor;
                }
                if (prop === 'stroke' || (!prop && (+textStrokeWidth > 0 || el.dataset.storedTextStrokeWidth !== undefined))) {
                    el.dataset.storedTextStrokeColor = textStrokeColor;
                    el.dataset.storedTextStrokeWidth = textStrokeWidth;
                    el.style.webkitTextStroke = +textStrokeWidth > 0 ? `${textStrokeWidth}px ${textStrokeColor}` : '';
                }
            }
        } else if (isNeonText) {
            el.style.color = 'transparent';
            el.style.textShadow = 'none';
            el.style.webkitTextStroke = 'none';
        }
    });
};

window.updateFontWeightFromSlider = function(val) {
    const wEl = $('fontWeight');
    if (wEl) wEl.value = val;
    const vEl = $('fontWeightSliderVal');
    if (vEl) vEl.textContent = val;
    applyFontSettings();
    if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
};

function applyFontSettings(changedProp){
    const isShadowChange = (changedProp === 'shadow') ||
        (changedProp && changedProp.target && (changedProp.target.id === 'textShadow' || changedProp.target.id === 'textShadowColor'));
    const weightEl = $('fontWeight');
    const sliderEl = $('fontWeightSlider');
    const weight = sliderEl ? sliderEl.value : (weightEl ? weightEl.value : '700');
    if (weightEl && weightEl.value !== weight) weightEl.value = weight;
    if ($('fontWeightSliderVal')) $('fontWeightSliderVal').textContent = weight;

    const style = $('fontStyle') ? $('fontStyle').value : 'normal';
    const spacing = $('letterSpacing') ? $('letterSpacing').value : '0';
    const lhEl = $('lineHeight');
    const lh = lhEl ? (lhEl.value / 10).toFixed(1) : '1.6';
    const align = $('textAlign') ? $('textAlign').value : 'center';
    const tsc = $('textShadowColor') ? $('textShadowColor').value : '#000000';
    const tsv = $('textShadow') ? $('textShadow').value : '0';
    const tt = $('textTransform') ? $('textTransform').value : 'uppercase';
    
    if ($('letterSpacingVal')) $('letterSpacingVal').textContent = spacing + 'px';
    if ($('lineHeightVal')) $('lineHeightVal').textContent = lh;
    if ($('textShadowVal')) $('textShadowVal').textContent = tsv;
    
    const shadow = parseInt(tsv) > 0 ? tsv + 'px ' + tsv + 'px ' + (tsv * 2) + 'px ' + tsc : 'none';
    if (document.fonts && typeof document.fonts.load === 'function' && currentFont) {
        try {
            const baseFamily = String(currentFont).split(',')[0].trim();
            if (baseFamily) document.fonts.load((weight || '700') + ' 16px ' + baseFamily);
        } catch(e) {}
    }

    // Standart şablon öğeleri (elBadge, elPrice, elDetails, infoLineText)
    // Genel yazı tipi değiştirildiğinde her zaman genel fonta tam uyum sağlar
    const stdEls = [
        document.getElementById('elBadge'),
        document.getElementById('elPrice'),
        document.getElementById('elDetails'),
        document.getElementById('infoLineText')
    ];
    stdEls.forEach(el => {
        if (el) {
            delete el.dataset.customFont;
            el.style.fontFamily = currentFont;
            if (weight) el.style.fontWeight = weight;
            if (style) el.style.fontStyle = style;
            if (spacing) el.style.letterSpacing = spacing + 'px';
            if (lh && el.id !== 'elBadge' && el.id !== 'elPrice') el.style.lineHeight = lh;
            if (align && el.id !== 'elBadge' && el.id !== 'elPrice') el.style.textAlign = align;
            if (el.dataset.saberActive === 'true' || el.classList.contains('neon-text-el')) {
                el.style.color = 'transparent';
                el.style.textShadow = 'none';
                el.style.webkitTextStroke = 'none';
            } else if (shadow !== 'none' || isShadowChange) {
                el.style.textShadow = shadow;
            }
            if (tt) el.style.textTransform = tt;
        }
    });

    document.querySelectorAll('#canvas-container .canvas-el, #canvas-container .draggable').forEach(el=>{
        const isCurrentSel = (typeof selectedEl !== 'undefined' && selectedEl === el) || (window.selectedEl === el);
        if(el.dataset.customFont && !isCurrentSel) return;
        const isNeonText = el.dataset.saberActive === 'true' || el.classList.contains('neon-text-el');
        el.style.fontFamily=currentFont;
        el.style.fontWeight=weight;
        el.style.fontStyle=style;
        el.style.letterSpacing=spacing+'px';
        el.style.lineHeight=lh;
        el.style.textAlign=align;
        if (isNeonText) {
            el.style.color = 'transparent';
            el.style.textShadow = 'none';
            el.style.webkitTextStroke = 'none';
        } else if (el.dataset.textWarpActive === 'true') {
            if (shadow !== 'none' || isShadowChange) {
                el.dataset.preWarpTextShadow = (shadow !== 'none') ? shadow : '';
            }
            if (window.TextProTools && typeof window.TextProTools.rerenderTextWarp === 'function') {
                window.TextProTools.rerenderTextWarp(el);
            }
        } else if (shadow !== 'none' || isShadowChange) {
            el.style.textShadow = shadow;
        }
        el.style.textTransform=tt;
    });

    // Haritadan gelen ada/parsel rozetlerini de genel font ile senkronize et
    if (typeof window.updateParcelBadgeFont === 'function') {
        const parcelBadges = document.querySelectorAll('.parcel-badge-callout, [data-parcel-badge="true"]');
        parcelBadges.forEach(b => {
            if (!b.dataset.customFont) {
                window.updateParcelBadgeFont(b, { fontFamily: currentFont, fontWeight: weight, fontStyle: style, letterSpacing: spacing });
            }
        });
    }

    // Neon metinlerin PixiJS WebGL katmanını font/kalınlık/aralık değişiklikleriyle anında senkronize et
    if (window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
        window.SaberEngine.updateTextSaberPositions();
        const app = window.SaberEngine.getApp ? window.SaberEngine.getApp() : null;
        if (app && app.renderer && app.stage && (!app.ticker || !app.ticker.started)) {
            try { app.renderer.render(app.stage); } catch(e) {}
        }
    }
}

function applyElFont(){
    const targets = (window.selectedElements && window.selectedElements.length > 0)
        ? window.selectedElements.filter(Boolean)
        : (selectedEl ? [selectedEl] : []);
    if(targets.length === 0)return;
    if(window._loadingElSettings)return;
    const ff=$('elFontFamily').value,fw=$('elFontWeight2').value,fs=$('elFontStyle2').value,ls=$('elLetterSp').value;
    $('elLetterSpVal').textContent=ls;

    targets.forEach(el => {
        const isParcelBadge = el.classList.contains('parcel-badge-callout') ||
                              el.dataset.parcelBadge === 'true' ||
                              el.dataset.isParcelBadge === 'true' ||
                              (el.closest && el.closest('.parcel-badge-callout')) ||
                              (el.querySelector && el.querySelector('.parcel-badge-callout')) ||
                              (el.querySelector && el.querySelector('svg text') && (el.textContent.includes('Ada') || el.textContent.includes('Parsel') || el.textContent.includes('Block') || el.textContent.includes('Parcel')));

        if (isParcelBadge) {
            const badgeWrap = (el.closest && el.closest('.parcel-badge-callout')) || 
                              (el.classList && el.classList.contains('parcel-badge-callout') ? el : (el.closest && el.closest('.callout-wrapper')) || el);
            if (ff || fw || fs || parseInt(ls) !== 0) {
                badgeWrap.dataset.customFont = '1';
                if (typeof window.updateParcelBadgeFont === 'function') {
                    window.updateParcelBadgeFont(badgeWrap, { fontFamily: ff || currentFont, fontWeight: fw, fontStyle: fs, letterSpacing: ls });
                }
            } else {
                delete badgeWrap.dataset.customFont;
                if (typeof window.updateParcelBadgeFont === 'function') {
                    window.updateParcelBadgeFont(badgeWrap, { fontFamily: currentFont });
                }
            }
        } else if (ff && typeof window.updateParcelBadgeFont === 'function' && el === targets[targets.length - 1]) {
            const badges = document.querySelectorAll('.parcel-badge-callout, [data-parcel-badge="true"]');
            badges.forEach(b => {
                if (!b.dataset.customFont) {
                    window.updateParcelBadgeFont(b, { fontFamily: ff, fontWeight: fw || '800', fontStyle: fs || 'normal', letterSpacing: ls });
                }
            });
        }

        if(ff||fw||fs||parseInt(ls)!==0){
            el.dataset.customFont='1';
            if(ff)el.style.fontFamily=ff;
            if(fw){el.style.fontWeight=fw;if($('elWeightSlider'))$('elWeightSlider').value=fw;if($('elWeightVal'))$('elWeightVal').textContent=fw}
            if(fs)el.style.fontStyle=fs;
            el.style.letterSpacing=ls+'px';
            if (el.dataset.saberActive === 'true' || el.classList.contains('neon-text-el')) {
                el.style.color = 'transparent';
                el.style.textShadow = 'none';
                el.style.webkitTextStroke = 'none';
            }
            if(el.id === 'elDetails') {
                const il = document.getElementById('infoLineText');
                if (il) {
                    if(ff) il.style.fontFamily = ff;
                    if(fw) il.style.fontWeight = fw;
                    if(fs) il.style.fontStyle = fs;
                    il.style.letterSpacing = ls + 'px';
                }
            }
        }else{
            delete el.dataset.customFont;
            if(el.id === 'elDetails') {
                const il = document.getElementById('infoLineText');
                if (il) delete il.dataset.customFont;
            }
            applyFontSettings();
        }
        if (el.dataset.textWarpActive === 'true' && window.TextProTools && typeof window.TextProTools.rerenderTextWarp === 'function') {
            window.TextProTools.rerenderTextWarp(el);
        }
    });

    if (window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
        window.SaberEngine.updateTextSaberPositions();
        const app = window.SaberEngine.getApp ? window.SaberEngine.getApp() : null;
        if (app && app.renderer && app.stage && (!app.ticker || !app.ticker.started)) {
            try { app.renderer.render(app.stage); } catch(e) {}
        }
    }
}

function applyElWeight(){
    const targets = (window.selectedElements && window.selectedElements.length > 0)
        ? window.selectedElements.filter(Boolean)
        : (selectedEl ? [selectedEl] : []);
    if(targets.length === 0)return;
    if(window._loadingElSettings)return;
    const w = parseInt(document.getElementById('elWeightSlider').value);
    document.getElementById('elWeightVal').textContent=w;

    targets.forEach(el => {
        const isParcelBadge = el.classList.contains('parcel-badge-callout') ||
                              el.dataset.parcelBadge === 'true' ||
                              el.dataset.isParcelBadge === 'true' ||
                              (el.closest && el.closest('.parcel-badge-callout'));
        if (isParcelBadge && typeof window.updateParcelBadgeFont === 'function') {
            const badgeWrap = (el.closest && el.closest('.parcel-badge-callout')) || el;
            badgeWrap.dataset.customFont = '1';
            window.updateParcelBadgeFont(badgeWrap, { fontWeight: w });
        }

        const isNeon = el.dataset.saberActive === 'true' || el.classList.contains('neon-text-el');

        if (w <= 900) {
            el.style.fontWeight = w;
            if (isNeon) {
                el.style.color = 'transparent';
                el.style.textShadow = 'none';
                el.style.webkitTextStroke = 'none';
            } else if (el.dataset.storedTextStrokeWidth !== undefined) {
                const tsw = parseFloat(el.dataset.storedTextStrokeWidth) || 0;
                const tsc = el.dataset.storedTextStrokeColor || '#000000';
                el.style.webkitTextStroke = tsw > 0 ? tsw + 'px ' + tsc : '';
            }
        } else {
            el.style.fontWeight = '900';
            if (isNeon) {
                el.style.color = 'transparent';
                el.style.textShadow = 'none';
                el.style.webkitTextStroke = 'none';
            } else {
                let strokeW = ((w - 900) / 100); 
                const color = el.style.color || '#000000';
                el.style.webkitTextStroke = strokeW + 'px ' + color;
            }
        }

        el.dataset.customFont='1';
        if (el.dataset.textWarpActive === 'true' && window.TextProTools && typeof window.TextProTools.rerenderTextWarp === 'function') {
            window.TextProTools.rerenderTextWarp(el);
        }
    });
    if(document.getElementById('elFontWeight2')) document.getElementById('elFontWeight2').value=w;

    if (window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
        window.SaberEngine.updateTextSaberPositions();
        const app = window.SaberEngine.getApp ? window.SaberEngine.getApp() : null;
        if (app && app.renderer && app.stage && (!app.ticker || !app.ticker.started)) {
            try { app.renderer.render(app.stage); } catch(e) {}
        }
    }
}

function loadElFont(el){
    window._loadingElSettings=true;
    const isParcelBadge = el.classList.contains('parcel-badge-callout') ||
                          el.dataset.parcelBadge === 'true' ||
                          el.dataset.isParcelBadge === 'true' ||
                          (el.closest && el.closest('.parcel-badge-callout')) ||
                          (el.querySelector && el.querySelector('.parcel-badge-callout')) ||
                          (el.querySelector && el.querySelector('svg text') && (el.textContent.includes('Ada') || el.textContent.includes('Parsel') || el.textContent.includes('Block') || el.textContent.includes('Parcel')));

    if (isParcelBadge) {
        const badgeWrap = (el.closest && el.closest('.parcel-badge-callout')) || (el.classList && el.classList.contains('parcel-badge-callout') ? el : (el.closest && el.closest('.callout-wrapper')) || el);
        const svg = badgeWrap.querySelector('svg');
        const textNode = svg ? svg.querySelector('text') : null;
        const currentFam = (textNode && (textNode.style.fontFamily || textNode.getAttribute('font-family'))) || badgeWrap.dataset.fontFamily || '';
        
        $('elFontFamily').value='';
        if (currentFam) {
            FONTS.forEach(f => {
                const cleanName = f.name.replace(/[✒️👑🚀💥🎯 ]/g,'');
                if (currentFam.toLowerCase().includes(cleanName.toLowerCase()) || f.family.toLowerCase().includes(currentFam.toLowerCase())) {
                    $('elFontFamily').value = f.family;
                }
            });
        }
        $('elFontWeight2').value = (textNode && (textNode.style.fontWeight || textNode.getAttribute('font-weight'))) || '';
        $('elFontStyle2').value = (textNode && (textNode.style.fontStyle || textNode.getAttribute('font-style'))) || '';
        const ls = parseInt((textNode && (textNode.style.letterSpacing || textNode.getAttribute('letter-spacing'))) || 0);
        $('elLetterSp').value = ls;
        $('elLetterSpVal').textContent = ls;
        const w = parseInt((textNode && (textNode.style.fontWeight || textNode.getAttribute('font-weight'))) || 800);
        $('elWeightSlider').value = w;
        $('elWeightVal').textContent = w;
        setTimeout(()=>{window._loadingElSettings=false},100);
        return;
    }

    if(el.dataset.customFont){
        $('elFontFamily').value='';
        FONTS.forEach(f=>{if(el.style.fontFamily.includes(f.name.replace(/[✒️👑🚀💥🎯 ]/g,'')))$('elFontFamily').value=f.family});
        $('elFontWeight2').value=el.style.fontWeight||'';
        $('elFontStyle2').value=el.style.fontStyle||'';
    }else{
        $('elFontFamily').value='';
        $('elFontWeight2').value='';
        $('elFontStyle2').value='';
    }
    const ls=parseInt(el.style.letterSpacing)||0;
    $('elLetterSp').value=ls;
    $('elLetterSpVal').textContent=ls;
    const w=parseInt(el.style.fontWeight)||700;
    $('elWeightSlider').value=w;
    $('elWeightVal').textContent=w;
    setTimeout(()=>{window._loadingElSettings=false},100);
}
