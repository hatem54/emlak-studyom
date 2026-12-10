console.log('🚀 templateManager.js yükleniyor...');

const TEMPLATE_CATEGORIES = [
    { id: 'favorites', name: 'Favori Şablonlar', icon: 'fa-star', color: '#eab308' },
    { id: 'kalip', name: 'Afiş ve Vitrin', icon: 'fa-rectangle-ad', color: '#0284c7' },
    { id: 'elit', name: 'Elit Şablonlar', icon: 'fa-gem', color: '#6366f1' },
    { id: 'kolaj', name: 'Kolaj', icon: 'fa-table-cells', color: '#0284c7' },
    { id: 'minimal', name: 'Minimal', icon: 'fa-layer-group', color: '#059669' },
    { id: 'luks', name: 'Lüks', icon: 'fa-crown', color: '#d97706' },
    { id: 'kurumsal', name: 'Kurumsal', icon: 'fa-building', color: '#2563eb' },
    { id: 'dinamik', name: 'Dinamik', icon: 'fa-bolt', color: '#ea580c' },
    { id: 'klasik', name: 'Klasik', icon: 'fa-landmark', color: '#7c3aed' },
    { id: 'sosyal', name: 'Sosyal Medya', icon: 'fa-share-nodes', color: '#db2777' },
    { id: 'portfoy', name: 'Portföy', icon: 'fa-briefcase', color: '#0d9488' },
    { id: 'ozel', name: 'Özel', icon: 'fa-wand-magic-sparkles', color: '#8b5cf6' }
];

window.getFavoriteTemplates = function() {
    try {
        const list = JSON.parse(localStorage.getItem('canvaFavorites')) || [];
        return Array.isArray(list) ? list.filter(f => f && f.cat !== 'pro_json') : [];
    } catch(e) { return []; }
};

window.isTemplateFavorited = function(cat, idx) {
    const favs = getFavoriteTemplates();
    return favs.some(f => f.cat === cat && f.idx === idx);
};

window.toggleFavoriteTemplate = function(cat, idx, cardElement) {
    let favs = getFavoriteTemplates();
    const existingIdx = favs.findIndex(f => f.cat === cat && f.idx === idx);
    
    if (existingIdx >= 0) {
        favs.splice(existingIdx, 1);
        if (cardElement) {
            const star = cardElement.querySelector('.fav-star');
            if (star) star.classList.remove('active');
        }
    } else {
        favs.push({ cat, idx });
        if (cardElement) {
            const star = cardElement.querySelector('.fav-star');
            if (star) star.classList.add('active');
        }
    }
    
    localStorage.setItem('canvaFavorites', JSON.stringify(favs));
    
    renderFavoritesTab();
};

window.injectFavoriteStars = function() {
    const cards = document.querySelectorAll('.accordion-content:not(#tpl-content-favorites) .template-btn, .accordion-content:not(#tpl-content-favorites) .canva-tpl-card');
    
    cards.forEach(card => {
        if (!card.querySelector('.fav-star')) {
            card.style.position = 'relative';
            
            const star = document.createElement('div');
            star.className = 'fav-star';
            star.innerHTML = '<i class="fa-solid fa-star"></i>';
            star.title = 'Favorilere Ekle / Çıkar';
            
            const accordionContent = card.closest('.accordion-content');
            if (!accordionContent) return;
            
            const cat = accordionContent.id.replace('tpl-content-', '');
            if (cat === 'favorites') return;
            
            const siblings = Array.from(card.parentNode.children).filter(c => c.classList.contains('template-btn') || c.classList.contains('canva-tpl-card'));
            const idx = siblings.indexOf(card);
            
            if (isTemplateFavorited(cat, idx)) {
                star.classList.add('active');
            }
            
            star.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleFavoriteTemplate(cat, idx, card);
            };
            
            card.appendChild(star);
        }
    });
};

window.renderFavoritesTab = function() {
    const favContainer = document.getElementById('tpl-content-favorites');
    if (!favContainer) return;
    
    const favs = getFavoriteTemplates();
    
    if (favs.length === 0) {
        favContainer.innerHTML = '<div style="padding:15px; text-align:center; color:#94a3b8; font-size:12px; line-height:1.5;">Henüz favori şablonunuz yok.</div>';
        return;
    }
    
    favContainer.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'canva-tpl-grid';
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
    grid.style.gap = '10px';
    grid.style.padding = '10px';
    
    let renderedCount = 0;
    
    favs.forEach(fav => {
        const originalContainer = document.getElementById(`tpl-content-${fav.cat}`);
        if (!originalContainer) return;
        
        const originalCards = Array.from(originalContainer.querySelectorAll('.template-btn, .canva-tpl-card'));
        const originalCard = originalCards[fav.idx];
        
        if (originalCard) {
            renderedCount++;
            const clone = originalCard.cloneNode(true);
            clone.classList.remove('active');
            
            clone.onclick = (e) => {
                grid.querySelectorAll('.template-btn, .canva-tpl-card').forEach(c => c.classList.remove('active'));
                clone.classList.add('active');
                originalCard.click();
            };
            
            const cloneStar = clone.querySelector('.fav-star');
            if (cloneStar) {
                cloneStar.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleFavoriteTemplate(fav.cat, fav.idx, originalCard);
                };
            }
            
            grid.appendChild(clone);
        }
    });
    
    if (renderedCount === 0) {
        favContainer.innerHTML = '<div style="padding:15px; text-align:center; color:#94a3b8; font-size:12px; line-height:1.5;">Şablonlar yükleniyor...</div>';
    } else {
        favContainer.appendChild(grid);
    }
};

function initTemplateManager() {
    const container = document.getElementById('template-accordion-container');
    if (!container) {
        setTimeout(initTemplateManager, 100);
        return;
    }

    // Re-init durumda Standart Şablonlar akordiyonunu korumak için geçici dışarı al
    const existingStdAcc = document.getElementById('tplStandardAccordion');
    if (existingStdAcc && existingStdAcc.parentNode === container && container.parentNode) {
        container.parentNode.insertBefore(existingStdAcc, container);
    }

    container.innerHTML = '';

    // Şablon İlan Bilgileri input dinleyicilerini bağla (#tpl-info-item artık HTML içinde sabit)
    ['canvaTitle', 'canvaPrice', 'canvaSub', 'canvaContact', 'canvaFeatures'].forEach(id => {
        const el = document.getElementById(id);
        if (el && !el.dataset.tplInfoBound) {
            el.dataset.tplInfoBound = '1';
            el.addEventListener('input', () => {
                if (typeof window.refreshActiveCanvaTemplate === 'function') {
                    window.refreshActiveCanvaTemplate();
                }
            });
        }
    });

    if (existingStdAcc && !existingStdAcc.dataset.accordionSyncBound) {
        existingStdAcc.dataset.accordionSyncBound = '1';
        existingStdAcc.addEventListener('toggle', () => {
            if (existingStdAcc.open) {
                container.querySelectorAll('.accordion-item').forEach(i => i.classList.remove('active'));
            }
        });
    }

    // Kategori Akordiyonları
    TEMPLATE_CATEGORIES.forEach((cat) => {
        const item = document.createElement('div');
        item.className = 'accordion-item';
        
        const header = document.createElement('div');
        header.className = 'accordion-header';
        header.innerHTML = `<span style="display:flex;align-items:center;gap:7px;"><i class="fa-solid ${cat.icon}" style="color:${cat.color};"></i><span>${cat.name}</span></span><i class="fa-solid fa-chevron-down arrow" style="font-size:12px;"></i>`;
        
        const content = document.createElement('div');
        content.className = 'accordion-content';
        content.id = `tpl-content-${cat.id}`;
        
        header.onclick = () => {
            const isActive = item.classList.contains('active');
            document.querySelectorAll('.accordion-item').forEach(i => i.classList.remove('active'));
            const stdAcc = document.getElementById('tplStandardAccordion');
            if (stdAcc) stdAcc.open = false;
            if (!isActive) {
                item.classList.add('active');
            }
        };
        
        item.appendChild(header);
        item.appendChild(content);
        container.appendChild(item);

        // Favori Şablonlar'ın hemen altına Standart Şablonlar akordiyonunu yerleştir
        if (cat.id === 'favorites' && existingStdAcc) {
            container.appendChild(existingStdAcc);
        }
    });
    
    const observer = new MutationObserver((mutations) => {
        let shouldUpdate = false;
        mutations.forEach(mut => {
            // Ignore mutations happening inside the favorites tab itself to prevent infinite loops
            if (mut.target && (mut.target.id === 'tpl-content-favorites' || mut.target.closest('#tpl-content-favorites'))) return;
            
            if (mut.addedNodes.length > 0) {
                // Ignore if the ONLY added nodes are the .fav-star elements we inject
                let hasNonStarNode = false;
                mut.addedNodes.forEach(n => {
                    if (n.nodeType === 1 && n.classList && !n.classList.contains('fav-star')) {
                        hasNonStarNode = true;
                    }
                });
                if (hasNonStarNode) shouldUpdate = true;
            }
        });
        if (shouldUpdate) {
            if (typeof injectFavoriteStars === 'function') injectFavoriteStars();
            if (typeof renderFavoritesTab === 'function') renderFavoritesTab();
        }
    });
    observer.observe(container, { childList: true, subtree: true });
    
    setTimeout(() => {
        if (typeof injectFavoriteStars === 'function') injectFavoriteStars();
        if (typeof renderFavoritesTab === 'function') renderFavoritesTab();
    }, 1000);
    
    console.log('✅ Akordiyon yapısı başarıyla oluşturuldu.');
}

initTemplateManager();

// KATMAN DÜZENLEYİCİ
// Şablon her yüklendiğinde çizim şablonun altında kalır
// Foto (z:1) → Çizim (z:5) → Şablon süslemeleri (z:10)
// ========================================

// Global erişilebilir fonksiyon - draw.js de kullanır
window.arrangeLayers = function(baseNode) {
    if (!baseNode) return;
    
    // Orijinal yapıyı bozmadan yazıları yerinde sürüklenebilir yap (In-place draggable)
    const editables = baseNode.querySelectorAll('.editable-text:not(.drag-bound)');
    editables.forEach(el => {
        // Class eklemeden ÖNCE pozisyonu kontrol etmeliyiz, çünkü .draggable class'ı otomatik olarak position: absolute yapıyor.
        // Eğer absolute yaparsa, getComputedStyle 'absolute' döner ve şablon düzeni (flexbox) kırılır!
        const currentPos = window.getComputedStyle(el).position;
        
        el.classList.add('drag-bound', 'draggable', 'canvas-el');
        
        // Şablon düzeninin (Flexbox/Grid vb.) KESİNLİKLE kırılmaması için position: relative zorluyoruz.
        // Böylece yazılar orijinal yerlerinde kalır, ancak sürükleme offset'i çalışır.
        if (currentPos === 'static' || currentPos === 'absolute') {
            el.style.position = 'relative';
            el.style.setProperty('position', 'relative', 'important');
        }
        
        el.style.zIndex = '20';
        el.style.pointerEvents = 'auto';
        el.style.setProperty('pointer-events', 'auto', 'important');
        el.style.cursor = 'move';
        el.dataset.label = 'Şablon Yazısı';
        
        if (!el.dataset.rotation) el.dataset.rotation = '0';
        if (!el.dataset.shadowVal) el.dataset.shadowVal = '0';
        if (!el.dataset.blurVal) el.dataset.blurVal = '0';
        
        if (typeof bindDrag === 'function') bindDrag(el);
    });

    // FAZ 2: Sablon Foto Enjeksiyonu
    const zoomLayer = document.querySelector('#photo-layer .photo-inner-zoom');
    let bgImg = '';
    if (zoomLayer) {
        bgImg = window.getComputedStyle(zoomLayer).backgroundImage;
    } else {
        const photoLayer = document.getElementById('photo-layer');
        if (photoLayer) bgImg = window.getComputedStyle(photoLayer).backgroundImage;
    }
    
    console.log('Enjekte edilen arka plan:', bgImg);
    
    if (bgImg && bgImg !== 'none' && bgImg !== '') {
        const slots = baseNode.querySelectorAll('[data-photo-slot]');
        slots.forEach(slot => {
            slot.style.backgroundImage = bgImg;
            if (!slot.style.backgroundSize) slot.style.backgroundSize = 'cover';
            if (!slot.style.backgroundPosition) slot.style.backgroundPosition = 'center';
            if (!slot.style.backgroundRepeat) slot.style.backgroundRepeat = 'no-repeat';
        });
        
        if (baseNode.hasAttribute('data-photo-slot')) {
            baseNode.style.backgroundImage = bgImg;
            if (!baseNode.style.backgroundSize) baseNode.style.backgroundSize = 'cover';
            if (!baseNode.style.backgroundPosition) baseNode.style.backgroundPosition = 'center';
            if (!baseNode.style.backgroundRepeat) baseNode.style.backgroundRepeat = 'no-repeat';
        }
    }

    for (let child of baseNode.children) {
        if (child.classList.contains('photo-panel') || 
            child.id === 'photo-panel' ||
            child.classList.contains('kolaj-foto') ||
            child.classList.contains('kolaj-cerceve') ||
            child.classList.contains('photo-layer')) {
            // Z-index bilerek kaldirildi (Doğal HTML sirasi kullanilacak)
        }
        else if (child.id === 'draw-layer') {
            child.style.zIndex = '5';
            child.style.setProperty('z-index', '5', 'important');
        }
        else {
            const currentCS = getComputedStyle(child);
            const currentPos = currentCS.position;
            if (currentPos === 'static') {
                child.style.position = 'relative';
            }
            const isSelfInteractive = child.classList.contains('editable-text') ||
                                        child.classList.contains('canva-generated') ||
                                        child.classList.contains('canvas-el');
            const hasNestedEditable = !isSelfInteractive && !!(child.querySelector('.editable-text') || child.querySelector('.canvas-el'));

            if (child.classList.contains('canva-panel')) {
                const isExplicitNone = (child.dataset && child.dataset.decorative === '1') || currentCS.pointerEvents === 'none';
                child.style.zIndex = '12';
                child.style.setProperty('z-index', '12', 'important');
                child.style.pointerEvents = isExplicitNone ? 'none' : 'auto';
                child.style.setProperty('pointer-events', isExplicitNone ? 'none' : 'auto', 'important');
            } else if (isSelfInteractive) {
                child.style.zIndex = '100';
                child.style.setProperty('z-index', '100', 'important');
                child.style.pointerEvents = 'auto';
                child.style.setProperty('pointer-events', 'auto', 'important');
            } else if (hasNestedEditable) {
                // Kapsayıcı layout div'i arka plan/dekoratif panellerin (z:6-18) üstünde kalsın, ama z-index:20+ alt/rozet katmanlarını örtmesin
                if (child.dataset.origZ === undefined) {
                    const parsedZ = parseInt(child.style.zIndex || currentCS.zIndex, 10);
                    child.dataset.origZ = isNaN(parsedZ) ? '' : String(parsedZ);
                }
                const origZ = parseInt(child.dataset.origZ, 10);
                const safeZ = (!isNaN(origZ) && origZ >= 1) ? String(Math.min(95, 20 + origZ)) : '20';
                child.style.zIndex = safeZ;
                child.style.setProperty('z-index', safeZ, 'important');
                child.style.pointerEvents = 'none';
                child.style.setProperty('pointer-events', 'none', 'important');
                child.querySelectorAll('.editable-text, .canva-generated, .canvas-el, .photo-panel').forEach(subEl => {
                    subEl.style.pointerEvents = 'auto';
                    subEl.style.setProperty('pointer-events', 'auto', 'important');
                });
            } else {
                // Dekoratif/poligon katmanlar çizim katmanı (z:5) üstünde, panel/metin katmanları (z:20..95) altında kalsın ve kendi sıralarını korusun
                if (child.dataset.origZ === undefined) {
                    const parsedZ = parseInt(child.style.zIndex || currentCS.zIndex, 10);
                    child.dataset.origZ = isNaN(parsedZ) ? '' : String(parsedZ);
                }
                const origZ = parseInt(child.dataset.origZ, 10);
                const decorZ = (!isNaN(origZ) && origZ >= 0) ? String(6 + Math.min(origZ, 12)) : '12';
                child.style.zIndex = decorZ;
                child.style.setProperty('z-index', decorZ, 'important');
                child.style.pointerEvents = 'none';
                child.style.setProperty('pointer-events', 'none', 'important');
            }
        }
    }

    if (typeof window.setupTemplatePhotoPanels === 'function') {
        window.setupTemplatePhotoPanels(baseNode);
    }
};

window.updatePanelImage = function(panel, dataUrl) {
    if (!panel || !dataUrl) return;
    panel.dataset.savedBg = "url('" + dataUrl + "')";
    panel.dataset.hasCustomPhoto = '1';
    panel.style.backgroundImage = "url('" + dataUrl + "')";
    panel.style.backgroundSize = 'cover';
    panel.style.backgroundPosition = 'center';

    panel._nativeImg = null;
    panel._nativeImgSrc = null;
    delete panel.dataset.naturalW;
    delete panel.dataset.naturalH;
    delete panel._cachedGlCanvas;

    const inner = panel.querySelector('.photo-inner-zoom');
    if (inner) {
        inner.style.backgroundImage = "url('" + dataUrl + "')";
    }

    panel.dataset.zpScale = '1';
    panel.dataset.zpX = '0';
    panel.dataset.zpY = '0';
    delete panel.dataset.sX;
    delete panel.dataset.sY;

    if (typeof _preparePhoto === 'function') _preparePhoto(panel);
    if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(panel);

    if (window.PhotoStagingArchive && typeof window.PhotoStagingArchive.addItem === 'function') {
        const exists = Array.isArray(window.PhotoStagingArchive.items) && window.PhotoStagingArchive.items.some(it => it && it.dataUrl === dataUrl);
        if (!exists) {
            window.PhotoStagingArchive.addItem({
                id: 'slot_img_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                dataUrl: dataUrl,
                thumbUrl: dataUrl,
                title: 'Şablon Fotoğrafı',
                key: 'local_file'
            }, false);
        }
    }

    if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
    if (typeof window.recordHistory === 'function') window.recordHistory('Şablon Fotoğrafı Değiştirildi');
};

window.openPhotoSlotPicker = function(panel) {
    if (!panel) return;
    let picker = document.getElementById('templateSlotPhotoInput');
    if (!picker) {
        picker = document.createElement('input');
        picker.type = 'file';
        picker.id = 'templateSlotPhotoInput';
        picker.accept = 'image/*';
        picker.multiple = true;
        picker.style.display = 'none';
        document.body.appendChild(picker);
    }

    picker.onchange = function(ev) {
        const files = Array.from((ev.target && ev.target.files) || []);
        if (files.length === 0) return;

        const container = document.getElementById('canva-render-layer') || document;
        const allPanels = Array.from(container.querySelectorAll('.photo-panel'));
        const startIdx = Math.max(0, allPanels.indexOf(panel));
        const targets = files.length > 1 ? allPanels.slice(startIdx) : [panel];
        const count = Math.min(files.length, targets.length);

        for (let i = 0; i < count; i++) {
            const file = files[i];
            const targetPanel = targets[i] || panel;
            if (!file || (file.type && !file.type.startsWith('image/'))) continue;
            const reader = new FileReader();
            reader.onload = function(re) {
                const rawUrl = re.target && re.target.result;
                if (!rawUrl) return;
                if (window.PhotoStagingArchive && typeof window.PhotoStagingArchive.downscaleImageIfNeeded === 'function') {
                    window.PhotoStagingArchive.downscaleImageIfNeeded(file, rawUrl).then(opt => {
                        window.updatePanelImage(targetPanel, (opt && opt.dataUrl) ? opt.dataUrl : rawUrl);
                    }).catch(() => {
                        window.updatePanelImage(targetPanel, rawUrl);
                    });
                } else {
                    window.updatePanelImage(targetPanel, rawUrl);
                }
            };
            reader.readAsDataURL(file);
        }
        picker.value = '';
    };

    picker.click();
};

window.repositionSlotPhotoButtons = function(rootNode) {
    const scope = rootNode || document.getElementById('canva-render-layer') || document;
    const btns = scope.querySelectorAll('.photo-panel > .slot-photo-change-btn, .kolaj-foto > .slot-photo-change-btn');
    if (!btns.length) return;

    const logoEl = document.getElementById('elLogo');
    let logoRect = null;
    if (logoEl && logoEl.style.display !== 'none' && logoEl.style.visibility !== 'hidden') {
        const lr = logoEl.getBoundingClientRect();
        if (lr.width > 0 && lr.height > 0) logoRect = lr;
    }

    const layerRoot = document.getElementById('canva-render-layer');
    const globalTextRects = [];
    if (layerRoot) {
        layerRoot.querySelectorAll('.editable-text').forEach(txt => {
            const tr = txt.getBoundingClientRect();
            if (tr.width > 0 && tr.height > 0) globalTextRects.push({ el: txt, rect: tr });
        });
    }

    const cornerClasses = ['', 'slot-btn-left', 'slot-btn-bottom-right', 'slot-btn-bottom-left'];
    const rectOverlap = (a, b, pad = 10) => {
        const ix = Math.max(0, Math.min(a.right, b.right + pad) - Math.max(a.left, b.left - pad));
        const iy = Math.max(0, Math.min(a.bottom, b.bottom + pad) - Math.max(a.top, b.top - pad));
        return ix * iy;
    };

    btns.forEach(changeBtn => {
        const panel = changeBtn.parentElement;
        if (!panel || !changeBtn.isConnected) return;

        const panelChildObstacles = [];
        Array.from(panel.children).forEach(ch => {
            if (!ch || ch === changeBtn) return;
            if (ch.classList && (ch.classList.contains('photo-render-canvas') || ch.classList.contains('photo-inner-zoom'))) return;
            const cr = ch.getBoundingClientRect();
            if (cr.width > 0 && cr.height > 0) panelChildObstacles.push(cr);
        });

        const textObstacles = globalTextRects
            .filter(item => !panel.contains(item.el))
            .map(item => item.rect);

        const clipStr = (panel.style.clipPath || '').toLowerCase();
        const prefersLeft = clipStr.includes('polygon(') && clipStr.indexOf('100% 0') === -1 && /0\s+0\s*,/.test(clipStr);
        const order = prefersLeft ? [1, 0, 3, 2] : [0, 1, 2, 3];

        let bestIdx = order[0];
        let bestScore = Infinity;

        for (const idx of order) {
            changeBtn.classList.remove('slot-btn-left', 'slot-btn-bottom-right', 'slot-btn-bottom-left');
            if (cornerClasses[idx]) changeBtn.classList.add(cornerClasses[idx]);
            const bRect = changeBtn.getBoundingClientRect();
            if (bRect.width <= 0 || bRect.height <= 0) continue;

            let score = 0;
            if (logoRect) score += rectOverlap(bRect, logoRect, 14) * 100;
            panelChildObstacles.forEach(o => { score += rectOverlap(bRect, o, 8) * 10; });
            textObstacles.forEach(o => { score += rectOverlap(bRect, o, 6); });

            if (score === 0) {
                bestIdx = idx;
                bestScore = 0;
                break;
            }
            if (score < bestScore) {
                bestScore = score;
                bestIdx = idx;
            }
        }

        changeBtn.classList.remove('slot-btn-left', 'slot-btn-bottom-right', 'slot-btn-bottom-left');
        if (cornerClasses[bestIdx]) changeBtn.classList.add(cornerClasses[bestIdx]);
    });
};

function _isPanelCoveredAtPoint(panel, clientX, clientY) {
    if (!panel || typeof document.elementsFromPoint !== 'function') return false;
    const stack = document.elementsFromPoint(clientX, clientY);
    for (const node of stack) {
        if (node === panel) return false;
        if (!node || node.id === 'elLogo' || (node.closest && node.closest('#elLogo, .slot-photo-change-btn'))) continue;
        if (panel.contains(node) && node.classList && (node.classList.contains('photo-render-canvas') || node.classList.contains('photo-inner-zoom'))) continue;
        if (node.closest && node.closest('#canva-render-layer')) {
            if (node.classList && node.classList.contains('cvr-base')) continue;
            try {
                const cs = window.getComputedStyle(node);
                const bgCol = cs.backgroundColor || '';
                const hasSolidOrTintedBg = bgCol !== '' && bgCol !== 'transparent' && bgCol !== 'rgba(0, 0, 0, 0)';
                const hasBgImg = cs.backgroundImage && cs.backgroundImage !== 'none';
                const hasBackdrop = cs.backdropFilter && cs.backdropFilter !== 'none';
                if (hasSolidOrTintedBg || hasBgImg || hasBackdrop || node.classList.contains('canva-panel')) {
                    return true;
                }
            } catch (e) {}
        }
    }
    return false;
}

window.setupTemplatePhotoPanels = function(rootNode) {
    const scope = rootNode || document.getElementById('canva-render-layer');
    if (!scope || !scope.querySelectorAll) return;
    const panels = scope.querySelectorAll('.photo-panel');
    if (!panels.length) return;

    panels.forEach((panel, pIdx) => {
        if (panel.dataset.slotToolsReady === '1' && panel.querySelector(':scope > .slot-photo-change-btn')) {
            return;
        }
        panel.dataset.slotToolsReady = '1';
        panel.dataset.slotIndex = String(pIdx);

        try {
            if (window.getComputedStyle(panel).position === 'static') {
                panel.style.position = 'relative';
            }
        } catch (e) {}

        panel.style.cursor = 'grab';
        panel.style.pointerEvents = 'auto';
        panel.style.setProperty('pointer-events', 'auto', 'important');
        if (!panel.title) {
            panel.title = 'Fotoğraf seçmek için tıklayın veya Görsel Aç butonunu kullanın; sürükleyerek kaydırın, tekerlek ile yakınlaştırın, çift tık ile sıfırlayın.';
        }

        if (typeof _preparePhoto === 'function') {
            _preparePhoto(panel);
        }

        if (!panel.querySelector(':scope > .slot-photo-change-btn')) {
            const changeBtn = document.createElement('button');
            changeBtn.type = 'button';
            changeBtn.className = 'slot-photo-change-btn';
            changeBtn.title = 'Bu alanın fotoğrafını aç';
            changeBtn.innerHTML = '<i class="fa-solid fa-image"></i><span>Görsel Aç</span>';

            // Sağ kenarı clip-path ile kesilen panellerde ilk tercih sol üst olsun
            const clipStr = (panel.style.clipPath || '').toLowerCase();
            if (clipStr.includes('polygon(') && clipStr.indexOf('100% 0') === -1 && /0\s+0\s*,/.test(clipStr)) {
                changeBtn.classList.add('slot-btn-left');
            }

            const stopPropagation = (ev) => { ev.stopPropagation(); };
            changeBtn.addEventListener('mousedown', stopPropagation);
            changeBtn.addEventListener('touchstart', stopPropagation, { passive: true });
            changeBtn.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                window.openPhotoSlotPicker(panel);
            });
            panel.appendChild(changeBtn);
        }

        if (panel.dataset.slotClickBound !== '1') {
            panel.dataset.slotClickBound = '1';
            let downX = 0, downY = 0, downTime = 0, hadSelectionAtDown = false;

            panel.addEventListener('mousedown', (ev) => {
                if (ev.button !== 0) return;
                if (ev.target && ev.target.closest && ev.target.closest('.slot-photo-change-btn, .editable-text, .canvas-el, .draggable, .added-icon, .callout-wrap, .text-handle, button, input')) {
                    hadSelectionAtDown = true;
                    return;
                }
                downX = ev.clientX;
                downY = ev.clientY;
                downTime = Date.now();
                hadSelectionAtDown = Boolean(
                    document.querySelector('.el-selected, .callout-wrap.selected, .added-icon.selected, .tb-image-frame.tb-selected') ||
                    (window.ThreeDEngine && typeof window.ThreeDEngine.isSelected === 'function' && window.ThreeDEngine.isSelected())
                );
            }, true);

            panel.addEventListener('click', (ev) => {
                if (ev.target && ev.target.closest && ev.target.closest('.slot-photo-change-btn, .editable-text, .canvas-el, .draggable, .added-icon, .callout-wrap, .text-handle, button, input')) {
                    return;
                }
                const isEditingToolActive = (typeof drawMode !== 'undefined' && drawMode !== 'off' && drawMode !== null && drawMode !== '') ||
                    (window.CloneStamp && window.CloneStamp.isActive) ||
                    (window.PhotoMasksManager && window.PhotoMasksManager.isGuidesVisible) ||
                    (window.ForegroundMask && typeof window.ForegroundMask.isToolActive === 'function' && window.ForegroundMask.isToolActive());
                if (isEditingToolActive || hadSelectionAtDown) return;
                if (window._isPhotoDragging || window._photoPanRecentlyMoved) return;

                const dist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
                const elapsed = downTime > 0 ? (Date.now() - downTime) : 0;
                if (dist > 6 || elapsed > 500) return;

                // Metin kartı, cam panel veya rozet bloğu üzerindeyken arkadaki fotoğrafı tıklanmış sayma
                if (_isPanelCoveredAtPoint(panel, ev.clientX, ev.clientY)) return;

                // Tam zemin kaplayan arka plan fotoğraflarında yalnız Görsel Aç butonu / sağ tık ile aç; pencereli slotlarda doğrudan aç
                const isFramedSlot = typeof window._isInteractiveTemplateSlot === 'function' && window._isInteractiveTemplateSlot(panel);
                if (!isFramedSlot) return;

                if (panel._slotClickTimer) {
                    clearTimeout(panel._slotClickTimer);
                    panel._slotClickTimer = null;
                    return;
                }

                const sc = parseFloat(panel.dataset.zpScale) || 1;
                const px = parseFloat(panel.dataset.zpX) || 0;
                const py = parseFloat(panel.dataset.zpY) || 0;
                const isZoomedOrPanned = Math.abs(sc - 1) > 0.01 || Math.abs(px) > 2 || Math.abs(py) > 2;

                if (!isZoomedOrPanned) {
                    window.openPhotoSlotPicker(panel);
                } else {
                    panel._slotClickTimer = setTimeout(() => {
                        panel._slotClickTimer = null;
                        window.openPhotoSlotPicker(panel);
                    }, 260);
                }
            });

            panel.addEventListener('dblclick', (ev) => {
                if (ev.target && ev.target.closest && ev.target.closest('.slot-photo-change-btn, .editable-text, .canvas-el, .draggable, .added-icon, .callout-wrap, .text-handle, button, input')) {
                    return;
                }
                if (panel._slotClickTimer) {
                    clearTimeout(panel._slotClickTimer);
                    panel._slotClickTimer = null;
                }
                ev.preventDefault();
                ev.stopPropagation();
                panel.dataset.zpScale = '1';
                panel.dataset.zpX = '0';
                panel.dataset.zpY = '0';
                delete panel.dataset.sX;
                delete panel.dataset.sY;
                if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(panel);
                if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
            });

            panel.addEventListener('dragover', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
                panel.style.outline = '3px dashed #38bdf8';
                panel.style.outlineOffset = '-3px';
            });
            panel.addEventListener('dragleave', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                panel.style.outline = '';
                panel.style.outlineOffset = '';
            });
            panel.addEventListener('drop', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                panel.style.outline = '';
                panel.style.outlineOffset = '';

                const stagingId = ev.dataTransfer && (ev.dataTransfer.getData('application/x-staging-id') || ev.dataTransfer.getData('text/plain'));
                if (stagingId && window.PhotoStagingArchive && Array.isArray(window.PhotoStagingArchive.items)) {
                    const item = window.PhotoStagingArchive.items.find(it => it && it.id === stagingId);
                    if (item && item.dataUrl) {
                        window.updatePanelImage(panel, item.dataUrl);
                        return;
                    }
                }

                if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files.length > 0) {
                    const file = ev.dataTransfer.files[0];
                    if (file && file.type && file.type.startsWith('image/')) {
                        const reader = new FileReader();
                        reader.onload = (re) => {
                            if (re.target && re.target.result) {
                                window.updatePanelImage(panel, re.target.result);
                            }
                        };
                        reader.readAsDataURL(file);
                    }
                }
            });
        }
    });

    requestAnimationFrame(() => {
        if (typeof window.repositionSlotPhotoButtons === 'function') {
            window.repositionSlotPhotoButtons(scope);
        }
    });
};

(function initLayerObserver() {
    const tryStart = () => {
        const targetNode = document.getElementById('canva-render-layer');
        if (!targetNode) {
            setTimeout(tryStart, 200);
            return;
        }
        
        const observer = new MutationObserver(() => {
            const base = targetNode.querySelector('.cvr-base') || targetNode;
            window.arrangeLayers(base);
        });
        
        observer.observe(targetNode, {
            childList: true,
            subtree: true
        });

        // GLOBAL CANVA ID TRACKER
        // Prevents autoSave from loading the wrong template if a specific template file
        // forgot to update activeCanvaId in its click handler.
        document.addEventListener('click', function(e) {
            const card = e.target.closest('.canva-tpl-card');
            if (card && card.dataset && card.dataset.id) {
                if (typeof activeCanvaId !== 'undefined') {
                    activeCanvaId = card.dataset.id;
                }
                window.activeCanvaId = card.dataset.id;
                window.lastActiveTemplateId = card.dataset.id;
                const canvaL = document.getElementById('canva-render-layer');
                if (canvaL) canvaL.dataset.activeTemplateId = card.dataset.id;
                if (typeof isCanvaMode !== 'undefined') {
                    isCanvaMode = true;
                }
                window.isCanvaMode = true;
                // Trigger autoSave to persist the selected template
                if (typeof requestAutoSave === 'function') {
                    requestAutoSave();
                }
            }
        }, true); // use capture phase so it runs before any stopPropagation        
        
        console.log('✅ Katman düzenleyici aktif');
    };
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', tryStart);
    } else {
        tryStart();
    }
})();
