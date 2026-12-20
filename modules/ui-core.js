// ==================== UI CORE ====================
function initCoreRefs(){
    canvasEl=$('canvas-container');
    photoLayer=$('photo-layer');
    vignetteLayer=$('vignette-layer');
    uiLayer=$('ui-layer');
    shadowOverlay=$('shadow-overlay');
    highlightOverlay=$('highlight-overlay');
    maskLayer=$('mask-layer');
    canvaRenderLayer=$('canva-render-layer');
    elBadge=$('elBadge');
    elPrice=$('elPrice');
    elDetails=$('elDetails');
    elLogo=$('elLogo');
    if (elLogo && elLogo.tagName !== 'IMG') {
        if (!Object.getOwnPropertyDescriptor(elLogo, 'src')) {
            Object.defineProperty(elLogo, 'src', {
                get() {
                    const img = this.querySelector('img');
                    return img ? img.src : '';
                },
                set(val) {
                    const img = this.querySelector('img');
                    if (img) img.src = val;
                },
                configurable: true
            });
        }
    }
    drawCanvas=$('draw-layer');
    drawCtx=drawCanvas.getContext('2d');
}

function switchTab(name){
    // Element sekmesi bağımsız buton olmaktan çıkarılıp Yazı & Font ile birleştirildi
    if (name === 'element') {
        name = 'font';
    }

    const isMobile = window.innerWidth <= 768;
    const btn = document.querySelector('#mainTabs .tab-btn[data-tab="'+name+'"]');
    const isAlreadyActive = btn && btn.classList.contains('active');

    if (isMobile && isAlreadyActive) {
        // Toggle OFF if already active on mobile
        btn.classList.remove('active');
        const panel = document.getElementById('tab-'+name);
        if (panel) panel.classList.remove('show');
        
        // Hide overlay if it exists
        const mo = document.getElementById('mobileSheetOverlay');
        if (mo) { mo.style.display = 'none'; mo.style.opacity = '0'; }
        return; // stop execution
    }

    if (name !== 'draw') {
        if (typeof window.saveDrawEdit === 'function' && typeof editingDrawIndex !== 'undefined' && editingDrawIndex >= 0) {
            window.saveDrawEdit();
        }
    }

    document.querySelectorAll('#mainTabs .tab-btn').forEach(b => {
        if(b.dataset.tab === name || b === btn) {
            b.classList.add('active');
        } else {
            b.classList.remove('active');
        }
    });

    // Ana butonu (tab) merkeze kaydır (scroll), böylece mobilde seçili olan net görünsün
    if (btn && btn.scrollIntoView) {
        btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
    
    document.querySelectorAll('.panel>.dynamic-field').forEach(f=>f.classList.remove('show'));
    const targetPanel = document.getElementById('tab-'+name);
    if(targetPanel) {
        targetPanel.classList.add('show');
        if (name === 'font') {
            const elSet = document.getElementById('elSettings');
            const curEl = (typeof selectedEl !== 'undefined' ? selectedEl : null) || (typeof selectedCalloutEl !== 'undefined' ? selectedCalloutEl : null);
            const isCallout = curEl && (
                (typeof isCalloutOrBadgeElement === 'function' && isCalloutOrBadgeElement(curEl)) ||
                (typeof window.isCalloutOrBadgeElement === 'function' && window.isCalloutOrBadgeElement(curEl)) ||
                (curEl.closest && (curEl.closest('.callout-wrap') || curEl.closest('.callout-item') || curEl.closest('.svg-callout') || curEl.closest('.co-neon-block'))) ||
                (curEl.classList && (curEl.classList.contains('callout-wrap') || curEl.classList.contains('callout-item') || curEl.classList.contains('co-neon-block') || curEl.classList.contains('svg-callout')))
            );
            const isIcon = !isCallout && curEl && curEl.classList && (
                curEl.classList.contains('added-icon') ||
                curEl.classList.contains('is-svg-icon') ||
                curEl.classList.contains('canvas-icon')
            );
            if (isCallout || isIcon) {
                if (elSet) elSet.style.display = 'none';
            } else if (elSet && elSet.style.display !== 'none' && elSet.scrollIntoView) {
                elSet.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
            if (curEl && typeof window.syncNeonTextUI === 'function') {
                window.syncNeonTextUI(curEl);
            }
        } else if (name === 'icons') {
            if (typeof window.ensureIconLibraryLoaded === 'function') {
                window.ensureIconLibraryLoaded();
            }
            if (typeof buildIconCategoriesUI === 'function') {
                const iconCatList = document.getElementById('iconCategoryList');
                if (!iconCatList || !iconCatList.children || iconCatList.children.length === 0 || !window.ICON_CATEGORIES) {
                    buildIconCategoriesUI();
                }
            }
            const curEl = (typeof selectedEl !== 'undefined' ? selectedEl : null) || document.querySelector('.added-icon.el-selected, .is-svg-icon.el-selected');
            const isIcon = curEl && curEl.classList && (
                curEl.classList.contains('added-icon') ||
                curEl.classList.contains('is-svg-icon') ||
                curEl.classList.contains('canvas-icon')
            );
            const p = document.getElementById('iconSettingsPanel');
            if (isIcon && p) {
                p.style.display = 'block';
                p.open = true;
                if (typeof window.loadIconSettings === 'function') window.loadIconSettings(curEl);
            }
        } else if (name === 'callout') {
            const curEl = (typeof selectedCalloutEl !== 'undefined' ? selectedCalloutEl : null) || (typeof selectedEl !== 'undefined' ? selectedEl : null) || document.querySelector('.custom-graphic-badge.el-selected, .callout-wrap.el-selected, .callout-item.el-selected, .svg-callout.el-selected, .co-neon-block.el-selected');
            const isCustomBadge = curEl && (
                (curEl.classList && curEl.classList.contains('custom-graphic-badge')) ||
                (curEl.closest && curEl.closest('custom-graphic-badge'))
            );
            if (isCustomBadge) {
                const bWrap = curEl.classList.contains('custom-graphic-badge') ? curEl : curEl.closest('.custom-graphic-badge');
                if (window.CustomBadges && typeof window.CustomBadges.selectBadge === 'function') {
                    window.CustomBadges.selectBadge(bWrap);
                }
                const p = document.getElementById('calloutSettingsPanel');
                if (p) { p.style.display = 'none'; p.open = false; }
                return;
            }
            const isCallout = curEl && (
                (typeof isCalloutOrBadgeElement === 'function' && isCalloutOrBadgeElement(curEl)) ||
                (typeof window.isCalloutOrBadgeElement === 'function' && window.isCalloutOrBadgeElement(curEl)) ||
                (curEl.closest && (curEl.closest('.callout-wrap') || curEl.closest('.callout-item') || curEl.closest('.svg-callout') || curEl.closest('.co-neon-block'))) ||
                (curEl.classList && (curEl.classList.contains('callout-wrap') || curEl.classList.contains('callout-item') || curEl.classList.contains('co-neon-block') || curEl.classList.contains('svg-callout')))
            );
            const p = document.getElementById('calloutSettingsPanel');
            if (isCallout && p) {
                p.style.display = 'block';
                p.open = true;
                const body = document.getElementById('calloutSettingsBody');
                if (body) body.style.display = 'block';
                const wrap = (typeof getBadgeWrapper === 'function' ? getBadgeWrapper(curEl) : null) || (curEl.closest && curEl.closest('.callout-wrap')) || curEl;
                const inner = (wrap.querySelector && wrap.querySelector('.callout-item')) || wrap;
                if (typeof selectCalloutEl === 'function') selectCalloutEl(inner, true);
            }
        }
    }
    
    if (name === 'batch') {
        if (window.CarouselManager && typeof window.CarouselManager.syncFromStaging === 'function') {
            if (!Array.isArray(window.CarouselManager.pages) || window.CarouselManager.pages.length === 0) {
                window.CarouselManager.syncFromStaging(true);
            } else {
                const batchCounter = document.getElementById('carouselBatchCountText');
                if (batchCounter) batchCounter.textContent = `${window.CarouselManager.pages.length} Sayfa Mevcut`;
            }
        }
    }

    document.querySelectorAll('.photo-tab-only').forEach(el => {
        el.style.display = (name === 'photo') ? '' : 'none';
    });
    
    // Show overlay on mobile when a tab opens
    if (isMobile) {
        const mo = document.getElementById('mobileSheetOverlay');
        if (mo) { mo.style.display = 'block'; mo.style.opacity = '1'; }
    }

    if(name!=='draw' && typeof drawMode !== 'undefined' && drawMode!=='off') setDrawMode('off');
    if(name!=='draw' && typeof applyDrawEdit==='function') applyDrawEdit();

    // Diğer araçların açık kalan tuval katmanlarını ve kilitlerini temizle
    if (window.TemplatePolygonFrame && typeof window.TemplatePolygonFrame.cancelDrawing === 'function') {
        window.TemplatePolygonFrame.cancelDrawing();
    }
    if (window.CloneStamp && window.CloneStamp.isActive && typeof window.CloneStamp.deactivate === 'function') {
        window.CloneStamp.deactivate();
    }
    if (window.PhotoMasksManager && typeof window.PhotoMasksManager.hideGuides === 'function') {
        window.PhotoMasksManager.hideGuides();
    }
    if (name !== 'font') {
        const studio = document.getElementById('threeDStudioPanel');
        if (studio && studio.style.display !== 'none') {
            studio.style.display = 'none';
        }
        document.body.classList.remove('three-d-panel-open');
    }
    if (window.PhotoStagingArchive && typeof window.PhotoStagingArchive.closeCanvasCompare === 'function') {
        window.PhotoStagingArchive.closeCanvasCompare();
    }
    if(name==='callout') {
        if (typeof window.ensureCalloutLibrariesLoaded === 'function') {
            window.ensureCalloutLibrariesLoaded();
        }
        if(typeof renderCalloutPanel==='function') renderCalloutPanel();
        if(typeof renderNeonCallouts==='function') {
            const pool = document.getElementById('neonCalloutPool');
            if(!pool || !pool.children || pool.children.length === 0) renderNeonCallouts();
        }
    }
    if(name==='photo' && window.PhotoLayerManager && typeof window.PhotoLayerManager.renderUI === 'function') {
        window.PhotoLayerManager.renderUI();
    }
    if(name==='create-template' && window.TemplateBuilder && typeof window.TemplateBuilder.onTabActivated === 'function') {
        window.TemplateBuilder.onTabActivated();
    }
    if(name==='staging' && window.PhotoStagingArchive && typeof window.PhotoStagingArchive.renderPanel === 'function') {
        window.PhotoStagingArchive.renderPanel();
    }
    if((name==='data' || name==='batch' || name==='staging') && window.PhotoStagingArchive && typeof window.PhotoStagingArchive.syncExternalTabs === 'function') {
        window.PhotoStagingArchive.syncExternalTabs();
    }
    if (typeof window.healSvgElementIds === 'function') {
        window.healSvgElementIds();
    }

    if (window.AppBus) {
        window.AppBus.emit('tab:changed', { tab: name });
    }
    if(document.getElementById('kolaj-wrapper')){
        const photoLayer = document.getElementById('photo-layer');
        const canvaRenderLayer = document.getElementById('canva-render-layer');
        if(photoLayer) photoLayer.style.display = 'block';
        if(canvaRenderLayer) canvaRenderLayer.style.display = 'none';
    } else if(typeof isCanvaMode !== 'undefined' && isCanvaMode) {
        const photoLayer = document.getElementById('photo-layer');
        const canvaRenderLayer = document.getElementById('canva-render-layer');
        if(canvaRenderLayer) canvaRenderLayer.style.display = 'block';
        if(photoLayer) photoLayer.style.display = 'none';
    }
}

window.switchPropertyType = function(type) {
    const config = window.propertyForms && window.propertyForms[type];
    if(!config) {
        if(type === 'custom') {
            window.switchMode('custom');
            if(document.getElementById('statusInput')) document.getElementById('statusInput').value = 'ÖZEL İLAN';
            if(document.getElementById('canvaTitle')) document.getElementById('canvaTitle').value = 'ÖZEL İLAN';
            return;
        }
        return;
    }
    
    if(document.getElementById('customForm')) document.getElementById('customForm').style.display = 'none';
    const container = document.getElementById('dynamicFormContainer');
    if(!container) return;
    
    let html = `<input type="hidden" id="statusInput" value="${config.badge}">`;
    html += `<div class="section-title"><i class="fa-solid fa-list-check" style="color:#0284c7; margin-right:6px;"></i>${config.badge} BİLGİLERİ</div>`;
    
    for(let i=0; i<config.fields.length; i+=2) {
        let f1 = config.fields[i];
        let f2 = config.fields[i+1];
        html += '<div class="row-2">';
        html += `<div class="input-group"><label>${f1.label}</label><input type="text" id="${f1.id}" value="${f1.value}" oninput="renderData()"></div>`;
        if(f2) {
            html += `<div class="input-group"><label>${f2.label}</label><input type="text" id="${f2.id}" value="${f2.value}" oninput="renderData()"></div>`;
        }
        html += '</div>';
    }
    
    html += `<div id="dynamicExtraFields"></div>`;
    html += `<button class="btn-action btn-cyan" onclick="addExtraField('dynamic')">+ Bilgi Ekle</button>`;
    
    container.innerHTML = html;
    
    if(document.getElementById('canvaTitle')) document.getElementById('canvaTitle').value = config.badge;
    // Lüks, Elit, Dinamik, Minimal, Kurumsal, Sosyal vs. tüm şablonların başlık alanlarını güncelle
    const allTitleIds = ['canvaLTitle','canvaDTitle','canvaCTitle','canvaKTitle','canvaKurumsalTitle','canvaMTitle','canvaOTitle','canvaPTitle','canvaSTitle','canvaETitle'];
    allTitleIds.forEach(tid => {
        const el = document.getElementById(tid);
        if(el) el.value = config.badge;
    });
    window.currentMode = type;
    renderData();
    if(typeof window.syncKolajFromForm === 'function') window.syncKolajFromForm();
}

window.switchMode = function(m) {
    currentMode = m;
    
    if (m === 'konut') {
        if(document.getElementById('statusInput')) document.getElementById('statusInput').value = 'SATILIK EV';
        if(document.getElementById('canvaTitle')) document.getElementById('canvaTitle').value = 'SATILIK EV';
    } else if (m === 'arazi') {
        if(document.getElementById('statusInput')) document.getElementById('statusInput').value = 'SATILIK ARAZİ';
        if(document.getElementById('canvaTitle')) document.getElementById('canvaTitle').value = 'SATILIK ARAZİ';
    }

    ['subKonut','subArazi','subCustom'].forEach(id=>{
        if(document.getElementById(id)) document.getElementById(id).classList.remove('active');
    });
    const b = {konut:'subKonut', arazi:'subArazi', custom:'subCustom'};
    if(document.getElementById(b[m])) document.getElementById(b[m]).classList.add('active');

    ['konutForm','araziForm','customForm'].forEach(id=>{
        if(document.getElementById(id)) document.getElementById(id).style.display='none';
    });
    const f = {konut:'konutForm', arazi:'araziForm', custom:'customForm'};
    if(document.getElementById(f[m])) document.getElementById(f[m]).style.display='block';

    renderData();
}

// ==================== SMART ICON DEFINITIONS & EXTRA FIELDS ====================
const EXTRA_FIELD_ICONS = [
    { icon: 'fa-check-circle', name: 'Onay / Standart', emoji: '✅' },
    { icon: 'fa-car', name: 'Otopark / Garaj', emoji: '🚗' },
    { icon: 'fa-swimming-pool', name: 'Havuz', emoji: '🏊' },
    { icon: 'fa-water', name: 'Deniz / Göl / Su', emoji: '🌊' },
    { icon: 'fa-sun', name: 'Balkon / Teras', emoji: '☀️' },
    { icon: 'fa-mountain', name: 'Manzara / Doğa', emoji: '🏔️' },
    { icon: 'fa-layer-group', name: 'Kat / Bina', emoji: '🏢' },
    { icon: 'fa-bed', name: 'Oda / Yatak', emoji: '🛏️' },
    { icon: 'fa-ruler-combined', name: 'Metrekare / Alan', emoji: '📐' },
    { icon: 'fa-calendar-alt', name: 'Bina Yaşı / Tarih', emoji: '📅' },
    { icon: 'fa-fire', name: 'Isıtma / Kombi / Gaz', emoji: '🔥' },
    { icon: 'fa-snowflake', name: 'Klima / Soğutma', emoji: '❄️' },
    { icon: 'fa-bath', name: 'Banyo / WC', emoji: '🛁' },
    { icon: 'fa-sort-numeric-up', name: 'Asansör', emoji: '⬆️' },
    { icon: 'fa-shield-alt', name: 'Güvenlik / Kamera', emoji: '🛡️' },
    { icon: 'fa-couch', name: 'Eşyalı / Mobilya', emoji: '🛋️' },
    { icon: 'fa-tree', name: 'Bahçe / Peyzaj', emoji: '🌳' },
    { icon: 'fa-file-contract', name: 'Tapu / İskan / Ruhsat', emoji: '📜' },
    { icon: 'fa-drafting-compass', name: 'İmar / Parsel / Emsal', emoji: '📏' },
    { icon: 'fa-credit-card', name: 'Kredi / İpotek', emoji: '💳' },
    { icon: 'fa-coins', name: 'Aidat / Kira / Fiyat', emoji: '💰' },
    { icon: 'fa-subway', name: 'Metro / Ulaşım', emoji: '🚇' },
    { icon: 'fa-city', name: 'Site / Rezidans', emoji: '🏙️' },
    { icon: 'fa-bolt', name: 'Elektrik / Akıllı Ev', emoji: '⚡' },
    { icon: 'fa-key', name: 'Anahtar / Teslim / Devir', emoji: '🔑' },
    { icon: 'fa-phone-alt', name: 'Telefon / İletişim', emoji: '📞' },
    { icon: 'fa-map-marker-alt', name: 'Konum / Lokasyon', emoji: '📍' },
    { icon: 'fa-wifi', name: 'İnternet / Fiber', emoji: '📶' }
];

window.getSmartIconForLabel = function(label) {
    if (!label) return 'fa-check-circle';
    const l = label.toLowerCase();
    if (l.includes('otopark') || l.includes('garaj') || l.includes('araç')) return 'fa-car';
    if (l.includes('havuz') || l.includes('pool')) return 'fa-swimming-pool';
    if (l.includes('deniz') || l.includes('su') || l.includes('göl') || l.includes('sahil') || l.includes('kıyı')) return 'fa-water';
    if (l.includes('balkon') || l.includes('teras') || l.includes('veranda')) return 'fa-sun';
    if (l.includes('manzara') || l.includes('view') || l.includes('dağ') || l.includes('orman')) return 'fa-mountain';
    if (l.includes('kat') || l.includes('bina') || l.includes('apartman') || l.includes('blok')) return 'fa-layer-group';
    if (l.includes('oda') || l.includes('salon') || l.includes('yatak')) return 'fa-bed';
    if (l.includes('m²') || l.includes('alan') || l.includes('metrekare') || l.includes('ölçü')) return 'fa-ruler-combined';
    if (l.includes('yaş') || l.includes('tarih') || l.includes('yapım') || l.includes('sene')) return 'fa-calendar-alt';
    if (l.includes('ısıtma') || l.includes('kombi') || l.includes('doğalgaz') || l.includes('kalorifer') || l.includes('soba')) return 'fa-fire';
    if (l.includes('klima') || l.includes('soğutma') || l.includes('havalandırma')) return 'fa-snowflake';
    if (l.includes('banyo') || l.includes('wc') || l.includes('duş') || l.includes('lavabo')) return 'fa-bath';
    if (l.includes('asansör') || l.includes('lift')) return 'fa-sort-numeric-up';
    if (l.includes('güvenlik') || l.includes('kamera') || l.includes('bekçi') || l.includes('alarm')) return 'fa-shield-alt';
    if (l.includes('eşyalı') || l.includes('mobilya') || l.includes('dekor')) return 'fa-couch';
    if (l.includes('bahçe') || l.includes('peyzaj') || l.includes('ağaç') || l.includes('yeşil')) return 'fa-tree';
    if (l.includes('tapu') || l.includes('hisse') || l.includes('müstakil') || l.includes('iskan') || l.includes('ruhsat')) return 'fa-file-contract';
    if (l.includes('imar') || l.includes('ada') || l.includes('parsel') || l.includes('kaks') || l.includes('emsal') || l.includes('gabari')) return 'fa-drafting-compass';
    if (l.includes('kredi') || l.includes('banka') || l.includes('ipotek') || l.includes('taksit')) return 'fa-credit-card';
    if (l.includes('aidat') || l.includes('kira') || l.includes('depozito') || l.includes('fiyat') || l.includes('bedel')) return 'fa-coins';
    if (l.includes('metro') || l.includes('ulaşım') || l.includes('durak') || l.includes('otobüs') || l.includes('metrobüs')) return 'fa-subway';
    if (l.includes('site') || l.includes('rezidans') || l.includes('kompleks')) return 'fa-city';
    if (l.includes('elektrik') || l.includes('trafo') || l.includes('enerji')) return 'fa-bolt';
    if (l.includes('telefon') || l.includes('iletişim') || l.includes('danışman') || l.includes('ofis') || l.includes('gsm')) return 'fa-phone-alt';
    if (l.includes('konum') || l.includes('lokasyon') || l.includes('adres') || l.includes('merkez')) return 'fa-map-marker-alt';
    if (l.includes('takas') || l.includes('devir') || l.includes('anahtar') || l.includes('teslim')) return 'fa-key';
    if (l.includes('internet') || l.includes('fiber') || l.includes('wifi')) return 'fa-wifi';
    return 'fa-check-circle';
};

window.openExtraIconPicker = function(fieldId) {
    const existing = document.getElementById('extraIconPickerModal');
    if (existing) existing.remove();
    
    const targetBtn = document.getElementById('icn_' + fieldId);
    if (!targetBtn) return;
    
    const modal = document.createElement('div');
    modal.id = 'extraIconPickerModal';
    modal.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.65); backdrop-filter:blur(4px); z-index:999999; display:flex; align-items:center; justify-content:center;';
    
    const content = document.createElement('div');
    content.style.cssText = 'background:#1e293b; border:1px solid #334155; border-radius:12px; padding:18px; width:90%; max-width:440px; box-shadow:0 20px 50px rgba(0,0,0,0.8); display:flex; flex-direction:column; gap:12px;';
    
    content.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #334155; padding-bottom:10px;">
            <span style="font-weight:700; color:#f8fafc; font-size:14px; display:flex; align-items:center; gap:8px;">
                <span>✨ İkon Seç & Değiştir</span>
            </span>
            <button type="button" onclick="document.getElementById('extraIconPickerModal').remove()" style="background:none; border:none; color:#94a3b8; font-size:18px; cursor:pointer; padding:4px 8px;"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; max-height:320px; overflow-y:auto; padding:4px;">
            ${EXTRA_FIELD_ICONS.map(item => `
                <button type="button" class="picker-icon-opt" data-icon="${item.icon}" style="display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; padding:10px 4px; background:#0f172a; border:1px solid #334155; border-radius:8px; color:#e2e8f0; cursor:pointer; transition:all 0.2s; font-size:11px;">
                    <i class="fas ${item.icon}" style="font-size:20px; color:#38bdf8;"></i>
                    <span style="font-size:10px; color:#94a3b8; text-align:center; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:90%;">${item.name.split('/')[0].trim()}</span>
                </button>
            `).join('')}
        </div>
    `;
    
    modal.appendChild(content);
    document.body.appendChild(modal);
    
    modal.onclick = function(e) {
        if (e.target === modal) modal.remove();
    };
    
    content.querySelectorAll('.picker-icon-opt').forEach(btn => {
        btn.onclick = function() {
            const chosenIcon = this.dataset.icon;
            targetBtn.dataset.icon = chosenIcon;
            targetBtn.dataset.manual = 'true';
            targetBtn.innerHTML = `<i class="fas ${chosenIcon}"></i>`;
            modal.remove();
            renderData();
        };
    });
};

// ==================== DESCRIPTION / EXTRA INFO TOGGLE SYSTEM ====================
window.descTogglesState = {};

window.onDescInputChanged = function() {
    window.syncDescToggles();
    renderData();
};

window.syncDescToggles = function() {
    const descEl = document.getElementById('descInput');
    const toggleSection = document.getElementById('descToggleSection');
    const toggleList = document.getElementById('descToggleList');
    if (!descEl || !toggleList || !toggleSection) return;
    
    const lines = descEl.value.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length === 0) {
        toggleSection.style.display = 'none';
        toggleList.innerHTML = '';
        return;
    }
    
    toggleSection.style.display = 'block';
    toggleList.innerHTML = '';
    
    lines.forEach((line) => {
        if (window.descTogglesState[line] === undefined) {
            window.descTogglesState[line] = false; // Varsayılan: KAPALI
        }
        const isChecked = window.descTogglesState[line] === true;
        
        const isLight = document.body.getAttribute('data-theme') === 'light';
        const itemBg = isChecked ? (isLight ? 'rgba(2,132,199,0.08)' : 'rgba(56,189,248,0.12)') : 'transparent';
        const itemBorder = isChecked ? '#0284c7' : (isLight ? '#cbd5e1' : 'rgba(255,255,255,0.15)');
        const textColor = isChecked ? (isLight ? '#0369a1' : '#f8fafc') : (isLight ? '#475569' : '#94a3b8');
        
        const row = document.createElement('div');
        row.className = 'desc-toggle-item' + (isChecked ? ' active' : '');
        row.style.cssText = `display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 10px; background:${itemBg}; border:1px solid ${itemBorder}; border-radius:6px; cursor:pointer; transition:all 0.2s;`;
        
        let iconHtml = '';
        const emojiMatch = line.match(/^([\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF]|[\uD83C-\uD83E][\uDF00-\uDFFF]|\p{Emoji})\s*(.*)$/u);
        let displayText = line;
        if (emojiMatch) {
            iconHtml = `<span style="font-size:15px; flex-shrink:0;">${emojiMatch[1]}</span>`;
            displayText = emojiMatch[2] || line;
        } else {
            const faIcon = window.getSmartIconForLabel(line);
            iconHtml = `<i class="fas ${faIcon}" style="color:#0284c7; font-size:13px; flex-shrink:0;"></i>`;
        }
        
        const leftWrap = document.createElement('div');
        leftWrap.style.cssText = 'display:flex; align-items:center; gap:8px; flex:1; min-width:0;';
        leftWrap.innerHTML = iconHtml;
        const textSpan = document.createElement('span');
        textSpan.className = 'desc-item-text';
        textSpan.style.cssText = `font-size:12px; color:${textColor}; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:${isChecked ? '700' : '500'};`;
        textSpan.textContent = displayText;
        leftWrap.appendChild(textSpan);

        const rightWrap = document.createElement('div');
        rightWrap.style.cssText = 'display:flex; align-items:center; gap:6px; flex-shrink:0;';
        const statusSpan = document.createElement('span');
        statusSpan.style.cssText = `font-size:10px; font-weight:700; color:${isChecked ? '#0284c7' : '#94a3b8'};`;
        statusSpan.textContent = isChecked ? 'EKLENDİ' : 'KAPALI';

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = isChecked;
        cb.style.cssText = 'cursor:pointer; width:16px; height:16px; accent-color:#0284c7;';
        cb.addEventListener('click', (ev) => {
            ev.stopPropagation();
        });
        cb.addEventListener('change', (ev) => {
            window.setDescToggle(line, ev.target.checked);
        });

        rightWrap.appendChild(statusSpan);
        rightWrap.appendChild(cb);
        row.appendChild(leftWrap);
        row.appendChild(rightWrap);

        row.addEventListener('click', function() {
            window.setDescToggle(line, !window.descTogglesState[line]);
        });
        
        toggleList.appendChild(row);
    });
};

window.setDescToggle = function(line, state) {
    window.descTogglesState[line] = Boolean(state);
    window.syncDescToggles();
    renderData();
};

window.toggleDescListCollapse = function() {
    const wrapper = document.getElementById('descToggleListWrapper');
    const chevron = document.getElementById('descToggleChevron');
    if (!wrapper) return;
    const isHidden = (wrapper.style.display === 'none' || getComputedStyle(wrapper).display === 'none');
    wrapper.style.display = isHidden ? 'block' : 'none';
    if (chevron) {
        chevron.style.transform = isHidden ? 'rotate(180deg)' : 'rotate(0deg)';
    }
};

window.setAllDescToggles = function(state) {
    const descEl = document.getElementById('descInput');
    if (!descEl) return;
    const boolState = Boolean(state);
    const lines = descEl.value.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    lines.forEach(l => {
        window.descTogglesState[l] = boolState;
    });
    const wrapper = document.getElementById('descToggleListWrapper');
    const chevron = document.getElementById('descToggleChevron');
    if (wrapper) wrapper.style.display = 'block';
    if (chevron) chevron.style.transform = 'rotate(180deg)';
    window.syncDescToggles();
    renderData();
};

window.getActiveDescLines = function() {
    const descEl = document.getElementById('descInput');
    if (!descEl) return [];
    const lines = descEl.value.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    return lines.filter(l => window.descTogglesState[l] === true);
};

function renderData(){
    try {
        const defaultBadge = (window.propertyForms && window.propertyForms[window.currentMode]) ? window.propertyForms[window.currentMode].badge : 'SATILIK DAİRE';
        const defaultPrice = (window.propertyForms && window.propertyForms[window.currentMode] && window.propertyForms[window.currentMode].fields && window.propertyForms[window.currentMode].fields[0] && window.propertyForms[window.currentMode].fields[0].value) ? window.propertyForms[window.currentMode].fields[0].value : '6.750.000 TL';

        if (typeof elBadge !== 'undefined' && elBadge) {
            elBadge.innerText = $('statusInput') && $('statusInput').value ? $('statusInput').value : defaultBadge;
        }
        if (typeof elPrice !== 'undefined' && elPrice) {
            elPrice.innerText = $('priceInput') && $('priceInput').value ? $('priceInput').value : defaultPrice;
        }

        const v=i=>document.getElementById(i)?document.getElementById(i).value:'';
        let canvaLines=[];
        if (window.currentMode === 'custom') {
            if(v('c_l1')&&v('c_v1'))canvaLines.push(v('c_l1')+': '+v('c_v1'));
            if(v('c_l2')&&v('c_v2'))canvaLines.push(v('c_l2')+': '+v('c_v2'));
            if(v('c_l3')&&v('c_v3'))canvaLines.push(v('c_l3')+': '+v('c_v3'));
            if(v('c_l4')&&v('c_v4'))canvaLines.push(v('c_l4')+': '+v('c_v4'));
        } else if (window.propertyForms && window.propertyForms[window.currentMode]) {
            const config = window.propertyForms[window.currentMode];
            config.fields.forEach(f => {
                if (f.id === 'priceInput') return;
                const inputEl = document.getElementById(f.id);
                const val = inputEl ? inputEl.value : '';
                const currentLabel = (inputEl && inputEl.previousElementSibling && inputEl.previousElementSibling.tagName === 'LABEL') ? inputEl.previousElementSibling.innerText : f.label;
                if (val && val.toLowerCase() !== 'yok') {
                    if (val.startsWith("✨") || val.startsWith("✓")) { canvaLines.push(val); } else if (currentLabel !== f.label) {
                        let cleanLabel = currentLabel.replace(' Sayısı', '').replace(' Durumu', '').replace(' Alanı', '').replace(' Türü', '').replace(' Ölçüsü', '').replace(' Bedeli', '');
                        canvaLines.push(cleanLabel + ': ' + val);
                    } else if (f.canvasFormat) {
                        canvaLines.push(f.canvasFormat.replace('{value}', val));
                    } else {
                        canvaLines.push(val);
                    }
                }
            });
            const extraContainer = document.getElementById('dynamicExtraFields') || (window.currentMode && document.getElementById(window.currentMode + 'ExtraFields'));
            if (extraContainer) {
                const rows = extraContainer.querySelectorAll('.extra-field-row, .row-2');
                rows.forEach(r => {
                    const lblInput = r.querySelector('.extra-lbl-input') || r.querySelector('input:nth-child(1)') || r.querySelector('input:nth-child(2)');
                    const valInput = r.querySelector('.extra-val-input') || r.querySelector('input:nth-child(2)') || r.querySelector('input:nth-child(3)');
                    if (lblInput && valInput && lblInput.value.trim() && valInput.value.trim()) {
                        canvaLines.push(lblInput.value.trim() + ': ' + valInput.value.trim());
                    }
                });
            }
        }
        
        // İşaretli / Aktif Açıklama Satırlarını Canva Satırlarına Ekle
        const activeDescLines = window.getActiveDescLines ? window.getActiveDescLines() : [];
        activeDescLines.forEach(l => {
            if(l.trim()) canvaLines.push(l.trim());
        });
        
        if(currentMode!=='custom'){
            const allLines = canvaLines.filter(l=>l.trim().length>0);
            // Tüm şablonlar için en fazla 6 satır (çerçeve taşmasını önler)
            const featsStr = allLines.slice(0,6).join('\n');
            const featsInputs = ['canvaFeatures', 'canvaDFeats', 'canvaCFeats', 'canvaKFeats', 'canvaMFeats', 'canvaOFeats', 'canvaPFeats', 'canvaSFeats', 'canvaLFeats', 'canvaEFeats'];
            featsInputs.forEach(id => {
                if(document.getElementById(id)) document.getElementById(id).value = featsStr;
            });
            if(typeof refreshActiveCanvaTemplate === 'function') {
                refreshActiveCanvaTemplate();
            }
        }
        if(currentMode==='custom')return;

        let h='';
        
        if (window.propertyForms && window.propertyForms[window.currentMode]) {
            const config = window.propertyForms[window.currentMode];
            config.fields.forEach(f => {
                if(f.id === 'priceInput') return; // fiyatı yukarda basıyoruz
                const inputEl = document.getElementById(f.id);
                const val = inputEl ? inputEl.value : '';
                const currentLabel = (inputEl && inputEl.previousElementSibling && inputEl.previousElementSibling.tagName === 'LABEL') ? inputEl.previousElementSibling.innerText : f.label;
                if (val && val.toLowerCase() !== 'yok') {
                    let icon = window.getSmartIconForLabel(currentLabel);
                    let cleanLabel = currentLabel.replace(' Sayısı', '').replace(' Durumu', '').replace(' Alanı', '').replace(' Türü', '').replace(' Ölçüsü', '').replace(' Bedeli', '');
                    h += '<div><i class="fas ' + icon + '"></i> ' + cleanLabel + ': <b>' + val + '</b></div>';
                }
            });
            
            const extraContainer = document.getElementById('dynamicExtraFields') || (window.currentMode && document.getElementById(window.currentMode + 'ExtraFields'));
            if (extraContainer) {
                const rows = extraContainer.querySelectorAll('.extra-field-row, .row-2');
                rows.forEach(r => {
                    const lblInput = r.querySelector('.extra-lbl-input') || r.querySelector('input:nth-child(1)') || r.querySelector('input:nth-child(2)');
                    const valInput = r.querySelector('.extra-val-input') || r.querySelector('input:nth-child(2)') || r.querySelector('input:nth-child(3)');
                    const icnBtn = r.querySelector('.extra-icon-btn');
                    
                    if (lblInput && valInput && lblInput.value.trim() && valInput.value.trim()) {
                        const lblVal = lblInput.value.trim();
                        const vVal = valInput.value.trim();
                        let iconClass = icnBtn ? (icnBtn.dataset.icon || window.getSmartIconForLabel(lblVal)) : window.getSmartIconForLabel(lblVal);
                        h += '<div><i class="fas ' + iconClass + '"></i> ' + lblVal + ': <b>' + vVal + '</b></div>';
                    }
                });
            }

            // İşaretli / Seçili Açıklama Satırlarını Çerçeveye Ekle
            if (activeDescLines.length > 0) {
                activeDescLines.forEach(line => {
                    if (!line) return;
                    const emojiMatch = line.match(/^([\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF]|[\uD83C-\uD83E][\uDF00-\uDFFF]|\p{Emoji})\s*(.*)$/u);
                    if (emojiMatch) {
                        const emoji = emojiMatch[1];
                        const rest = emojiMatch[2] || line;
                        h += `<div><span style="display:inline-block; width:1.3em; text-align:center; margin-right:4px;">${emoji}</span> <b>${rest}</b></div>`;
                    } else {
                        let icon = window.getSmartIconForLabel(line);
                        h += `<div><i class="fas ${icon}"></i> <b>${line}</b></div>`;
                    }
                });
            }

            // Eğer form ve açıklama tamamen boşsa varsayılan alan değerlerini bas
            if (!h) {
                config.fields.forEach(f => {
                    if (f.id === 'priceInput') return;
                    const val = f.value;
                    if (val && val.toLowerCase() !== 'yok') {
                        let icon = window.getSmartIconForLabel(f.label);
                        let cleanLabel = f.label.replace(' Sayısı', '').replace(' Durumu', '').replace(' Alanı', '').replace(' Türü', '').replace(' Ölçüsü', '').replace(' Bedeli', '');
                        h += '<div><i class="fas ' + icon + '"></i> ' + cleanLabel + ': <b>' + val + '</b></div>';
                    }
                });
            }
        } else if (window.currentMode === 'custom') {
            if(v('c_rooms')) h += '<div><i class="fas fa-bed"></i> Oda: <b>' + v('c_rooms') + '</b></div>';
            if(v('c_size')) h += '<div><i class="fas fa-ruler-combined"></i> Alan: <b>' + v('c_size') + '</b></div>';
            if(v('c_floor')) h += '<div><i class="fas fa-layer-group"></i> Kat: <b>' + v('c_floor') + '</b></div>';
            if(v('c_age')) h += '<div><i class="fas fa-calendar-alt"></i> Yaş: <b>' + v('c_age') + '</b></div>';
            
            // Custom modda da aktif satırları bas
            if (activeDescLines.length > 0) {
                activeDescLines.forEach(line => {
                    h += `<div><i class="fas fa-check-circle"></i> <b>${line}</b></div>`;
                });
            }
        }
        
        const infoLine = $('infoLineText');
        if (infoLine) infoLine.innerHTML = h;

        if (typeof window.syncKolajFromForm === 'function') {
            window.syncKolajFromForm();
        }
    } catch(err) {
        console.error("renderData HATA:", err);
    }
}

function addExtraField(mode){
    mode = mode || (window.currentMode || 'dynamic');
    if (typeof window.extraFieldCounter === 'undefined') window.extraFieldCounter = 0;
    window.extraFieldCounter++;
    const id = 'ex' + window.extraFieldCounter;
    
    if (typeof window.extraFieldsData === 'undefined') window.extraFieldsData = {};
    if (!window.extraFieldsData[mode]) window.extraFieldsData[mode] = [];
    
    let c = document.getElementById(mode + 'ExtraFields') || 
            document.getElementById('dynamicExtraFields') || 
            document.getElementById('konutExtraFields') || 
            document.getElementById('extraFieldsContainer');
            
    if (!c && document.getElementById('dynamicFormContainer')) {
        c = document.createElement('div');
        c.id = 'dynamicExtraFields';
        c.className = 'extra-fields-container';
        document.getElementById('dynamicFormContainer').appendChild(c);
    }
    if (!c) return;

    const row = document.createElement('div');
    row.className = 'extra-field-row';
    row.id = 'row_' + id;
    
    row.innerHTML = `
        <button type="button" class="extra-icon-btn" id="icn_${id}" data-icon="fa-check-circle" onclick="window.openExtraIconPicker('${id}')" title="İkon Seç / Değiştir">
            <i class="fas fa-check-circle"></i>
        </button>
        <input type="text" id="lbl_${id}" class="extra-lbl-input" placeholder="Başlık (Örn: Havuz)">
        <input type="text" id="val_${id}" class="extra-val-input" placeholder="Değer (Örn: Açık Yüzme)">
        <button type="button" class="remove-field" onclick="removeExtraField('${id}','${mode}')" title="Bilgiyi Sil"><i class="fa-solid fa-xmark"></i></button>
    `;
    
    c.appendChild(row);
    window.extraFieldsData[mode].push(id);
    
    const lblInput = document.getElementById('lbl_' + id);
    const valInput = document.getElementById('val_' + id);
    const icnBtn = document.getElementById('icn_' + id);
    
    if (lblInput) {
        lblInput.addEventListener('input', function() {
            if (icnBtn && !icnBtn.dataset.manual) {
                const autoIcon = window.getSmartIconForLabel(this.value);
                icnBtn.dataset.icon = autoIcon;
                icnBtn.innerHTML = `<i class="fas ${autoIcon}"></i>`;
            }
            renderData();
        });
    }
    if (valInput) {
        valInput.addEventListener('input', renderData);
    }
    
    renderData();
}

function removeExtraField(id, mode){
    mode = mode || (window.currentMode || 'dynamic');
    const r = $('row_' + id) || document.getElementById('row_' + id);
    if (r) r.remove();
    if (typeof window.extraFieldsData !== 'undefined' && window.extraFieldsData[mode]) {
        window.extraFieldsData[mode] = window.extraFieldsData[mode].filter(x => x !== id);
    }
    renderData();
}

function applyCustomCode(){
    const c=document.createElement('div');
    c.innerHTML=$('customHtml').value;
    c.style.cssText='position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none';
    uiLayer.appendChild(c);
}

window.closeBottomSheet = function() {
    if (window.innerWidth <= 768) {
        document.querySelectorAll('.panel>.dynamic-field').forEach(f => f.classList.remove('show'));
        document.querySelectorAll('#mainTabs .tab-btn').forEach(b => b.classList.remove('active'));
        const mo = document.getElementById('mobileSheetOverlay');
        if (mo) { mo.style.display = 'none'; mo.style.opacity = '0'; }
    }
};

function runInitThemeAndSync() {
    if (typeof window.syncDescToggles === 'function') {
        setTimeout(window.syncDescToggles, 150);
    }
    if (typeof window.initAppTheme === 'function') {
        window.initAppTheme();
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runInitThemeAndSync);
} else {
    runInitThemeAndSync();
}
window.addEventListener('load', runInitThemeAndSync);

// ==================== TEMA YÖNETİCİSİ (DARK / LIGHT THEME) ====================
function isMobileAppView() {
    return (window.innerWidth <= 768) || (typeof window.isMobileDevice === 'function' && window.isMobileDevice()) || /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

function initAppTheme() {
    try {
        if (isMobileAppView()) {
            document.documentElement.setAttribute('data-theme', 'dark');
            if (document.body) document.body.setAttribute('data-theme', 'dark');
            return;
        }
        const savedTheme = localStorage.getItem('emlakstudiom_theme') || localStorage.getItem('emlak_app_theme') || 'light';
        applyAppTheme(savedTheme, false);
    } catch(e) {
        console.error("initAppTheme error:", e);
    }
}

function applyAppTheme(theme, save) {
    if (isMobileAppView()) {
        document.documentElement.setAttribute('data-theme', 'dark');
        if (document.body) document.body.setAttribute('data-theme', 'dark');
        return;
    }
    if (typeof save === 'undefined') save = true;
    const isLight = (theme === 'light');
    if (isLight) {
        document.documentElement.setAttribute('data-theme', 'light');
        if (document.body) document.body.setAttribute('data-theme', 'light');
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        if (document.body) document.body.setAttribute('data-theme', 'dark');
    }
    
    if (save) {
        try {
            const val = isLight ? 'light' : 'dark';
            localStorage.setItem('emlakstudiom_theme', val);
            localStorage.setItem('emlak_app_theme', val);
        } catch(e) {}
    }
    
    // Buton ikon ve metnini güncelle
    const btn = document.getElementById('themeToggleBtn');
    if (btn) {
        const icon = btn.querySelector('i');
        const textSpan = btn.querySelector('span');
        if (icon) {
            icon.className = isLight ? 'fas fa-moon' : 'fas fa-sun';
        }
        if (textSpan) {
            textSpan.textContent = isLight ? 'Koyu Tema' : 'Açık Tema';
        }
        btn.title = isLight ? 'Koyu Temaya Geç' : 'Açık Temaya Geç';
    }
}

function toggleAppTheme() {
    if (isMobileAppView()) return;
    const isLight = (document.body && document.body.getAttribute('data-theme') === 'light') || 
                    (document.documentElement.getAttribute('data-theme') === 'light');
    const nextTheme = isLight ? 'dark' : 'light';
    applyAppTheme(nextTheme, true);
}

window.initAppTheme = initAppTheme;
window.applyAppTheme = applyAppTheme;
window.toggleAppTheme = toggleAppTheme;

// Sekmeler arası canlı tema senkronizasyonu (Landing & App)
window.addEventListener('storage', function(e) {
    if (e.key === 'emlakstudiom_theme' || e.key === 'emlak_app_theme') {
        if (typeof applyAppTheme === 'function') {
            applyAppTheme(e.newValue || 'light', false);
        }
    }
});
