
// ==================== 🌟 HIZLI DÜZENLE & 3D DİYALOĞU (ÇİFT TIKLAMA) ====================
window.openQuickEdit3DModal = function(targetElement, clientX, clientY) {
    if (!targetElement) return;

    // Varsa önceki modalı kapat
    const existing = document.getElementById('quick-edit-3d-modal');
    if (existing) existing.remove();

    const root = targetElement.closest('.callout-wrap, .callout-item, .co-neon-block, .added-icon, .canvas-el') || targetElement;
    const classList = (root.className || '').toLowerCase();
    const isIcon = classList.includes('added-icon') || classList.includes('is-svg-icon') || classList.includes('svg-icon') || (!classList.includes('callout-wrap') && !classList.includes('callout-item') && !classList.includes('co-neon-block') && root.querySelector('svg'));
    const isCallout = classList.includes('callout-wrap') || classList.includes('callout-item') || classList.includes('co-neon-block');

    let label = isIcon ? 'İkon' : (isCallout ? 'Rozet' : 'Öğe');

    // Metin ve alt metin çıkarımı
    let mainText = root.dataset.coLabel || '';
    if (!mainText) {
        const textNodes = root.querySelectorAll('text, span, .co-text, p, h1, h2, h3, h4');
        const texts = [];
        textNodes.forEach(t => {
            const s = t.textContent.trim();
            if (s) texts.push(s);
        });
        mainText = texts.join('\n');
    }
    if (!mainText && !isIcon) {
        mainText = root.textContent.trim();
    }

    const parts = (mainText || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const primaryStr = parts[0] || '';
    const subStr = parts.slice(1).join(' ') || '';
    const hasMultipleTexts = (root.querySelectorAll('text, span, .co-text, p, h1, h2, h3, h4').length > 1) || Boolean(subStr);

    const modal = document.createElement('div');
    modal.id = 'quick-edit-3d-modal';
    modal.className = 'quick-edit-3d-card';

    modal.innerHTML = `
        <div class="q3d-header">
            <span class="q3d-title">
                <i class="fas ${isIcon ? 'fa-icons' : 'fa-certificate'}" style="color:#38bdf8;"></i>
                ${label} Düzenle & 3D
            </span>
            <button type="button" class="q3d-close-btn" id="q3dCloseBtn" title="Kapat">✕</button>
        </div>
        <div class="q3d-body">
            ${!isIcon || primaryStr ? `
            <div class="q3d-input-group">
                <label class="q3d-lbl"><i class="fa-solid fa-pen" style="color:#38bdf8; margin-right:4px;"></i>Rozet / Metin Yazısı:</label>
                <input type="text" class="q3d-text-input" id="q3dTextInput" value="${primaryStr.replace(/"/g, '&quot;')}" placeholder="Metin yazın...">
            </div>
            ` : ''}
            ${hasMultipleTexts ? `
            <div class="q3d-input-group">
                <label class="q3d-lbl"><i class="fa-solid fa-tag" style="color:#38bdf8; margin-right:4px;"></i>Alt Başlık:</label>
                <input type="text" class="q3d-text-input" id="q3dSubTextInput" value="${subStr.replace(/"/g, '&quot;')}" placeholder="Alt başlık...">
            </div>
            ` : ''}

            <!-- 3D'YE DÖNÜŞTÜR BUTONU -->
            <button type="button" class="q3d-convert-btn" id="q3dConvertBtn" title="Fiziksel kalınlık ve 6 yön hareketini aç">
                <span class="q3d-btn-icon"><i class="fas fa-cube"></i></span>
                <div class="q3d-btn-texts">
                    <span class="q3d-btn-main">3D Yap</span>
                </div>
            </button>

            <!-- ☀️ 3D GÜNEŞ & IŞIK BUTONU -->
            <button type="button" class="q3d-sun-btn" id="q3dSunBtn">
                <i class="fas fa-sun"></i> Güneş & Işık Ekle
            </button>

            <!-- Alt Eylemler -->
            <div class="q3d-actions-row">
                <button type="button" class="q3d-act-btn" id="q3dDupBtn"><i class="fas fa-copy"></i> Kopyala</button>
                <button type="button" class="q3d-act-btn" id="q3dFrontBtn"><i class="fas fa-layer-group"></i> Öne Al</button>
                <button type="button" class="q3d-act-btn q3d-act-del" id="q3dDelBtn"><i class="fas fa-trash"></i> Sil</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Konumlandırma
    const rect = root.getBoundingClientRect();
    const modalW = 260;
    const modalH = modal.offsetHeight || 220;

    let posX = (typeof clientX === 'number' && clientX > 0) ? clientX : rect.right + 10;
    let posY = (typeof clientY === 'number' && clientY > 0) ? clientY - 40 : rect.top;

    if (posX + modalW > window.innerWidth - 10) posX = Math.max(10, rect.left - modalW - 10);
    if (posX < 10) posX = 10;
    if (posY + modalH > window.innerHeight - 10) posY = window.innerHeight - modalH - 10;
    if (posY < 10) posY = 10;

    modal.style.left = posX + 'px';
    modal.style.top = posY + 'px';

    const closeModal = () => {
        modal.remove();
        document.removeEventListener('pointerdown', onDocClick, true);
        document.removeEventListener('keydown', onKeyDown, true);
    };

    const onDocClick = (e) => {
        if (e.target && (e.target.closest('#quick-edit-3d-modal') || modal.contains(e.target))) return;
        closeModal();
    };

    const onKeyDown = (e) => {
        if (e.key === 'Escape') closeModal();
    };

    setTimeout(() => {
        document.addEventListener('pointerdown', onDocClick, true);
        document.addEventListener('keydown', onKeyDown, true);
    }, 50);

    const closeBtn = modal.querySelector('#q3dCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    // Yüzer Hızlı Düzenleme Kartını Serbest Sürüklenebilir Yap
    const q3dHeader = modal.querySelector('.q3d-header');
    if (q3dHeader && typeof window.makeFloatingPanelDraggable === 'function') {
        q3dHeader.title = 'Sürüklemek için basılı tutun';
        window.makeFloatingPanelDraggable(modal, q3dHeader);
    }

    // Canlı Metin Güncellemesi
    const textInp = modal.querySelector('#q3dTextInput');
    const subInp = modal.querySelector('#q3dSubTextInput');

    function applyTextChange() {
        const pVal = textInp ? textInp.value : '';
        const sVal = subInp ? subInp.value : '';
        const full = sVal ? (pVal + '\n' + sVal) : pVal;
        root.dataset.coLabel = full;

        const textNodes = root.querySelectorAll('text, span, .co-text, p');
        if (textNodes.length > 0) {
            textNodes[0].textContent = pVal;
            if (textNodes.length > 1) {
                textNodes[1].textContent = sVal;
            }
        }

        const coLabelField = document.getElementById('coLabelText');
        if (coLabelField) coLabelField.value = full;
    }

    if (textInp) textInp.addEventListener('input', applyTextChange);
    if (subInp) subInp.addEventListener('input', applyTextChange);

    // ✨ 3D'ye Dönüştür
    const convertBtn = modal.querySelector('#q3dConvertBtn');
    if (convertBtn) {
        convertBtn.addEventListener('click', () => {
            applyTextChange();
            closeModal();
            if (window.ThreeDEngine && typeof window.ThreeDEngine.convert2DBadgeTo3D === 'function') {
                const isPureIcon = root && (root.classList.contains('added-icon') || root.classList.contains('is-svg-icon') || root.classList.contains('canvas-icon'));
                const isArrowOrPin = root && (root.classList.contains('arrow') || root.classList.contains('pin') || root.dataset?.isArrow === 'true' || root.dataset?.isPin === 'true');
                window.ThreeDEngine.convert2DBadgeTo3D(root, (isPureIcon || isArrowOrPin) ? { shapeMode: 'silhouette' } : {});
            }
        });
    }

    // ☀️ 3D Güneş & Işık
    const sunBtn = modal.querySelector('#q3dSunBtn');
    if (sunBtn) {
        sunBtn.addEventListener('click', () => {
            closeModal();
            if (window.ThreeDEngine) {
                if (!window.ThreeDEngine.isActive()) window.ThreeDEngine.openStudio();
                if (typeof window.ThreeDEngine.setGizmoTarget === 'function') {
                    window.ThreeDEngine.setGizmoTarget('sun');
                }
                window.ThreeDEngine.state.sunGizmoVisible = true;
                window.ThreeDEngine.state.activeTarget = 'sun';
                if (window.ThreeDEngine.renderDock3DControls) window.ThreeDEngine.renderDock3DControls();
                if (typeof window.showToast === 'function') {
                    window.showToast('☀️ 3D Güneş Aktif — Pencere/Tavan ışığını tuvalde ayarlayın', 'info');
                }
            }
        });
    }

    // Diğer Eylemler
    const dupBtn = modal.querySelector('#q3dDupBtn');
    if (dupBtn) {
        dupBtn.addEventListener('click', () => {
            closeModal();
            if (typeof duplicateSelected === 'function') duplicateSelected();
        });
    }

    const frontBtn = modal.querySelector('#q3dFrontBtn');
    if (frontBtn) {
        frontBtn.addEventListener('click', () => {
            closeModal();
            const parent = root.parentElement;
            if (parent) parent.appendChild(root);
        });
    }

    const delBtn = modal.querySelector('#q3dDelBtn');
    if (delBtn) {
        delBtn.addEventListener('click', () => {
            closeModal();
            if (typeof deleteSelectedCallout === 'function') deleteSelectedCallout();
            else root.remove();
        });
    }
};

// ==================== EVENTS CORE ====================
// Global Event Delegates

// Yardımcı Fonksiyon: Zarif, Kompakt & Yüzer Obje Sağ Tık Menüsü
function openObjectContextMenu(targetElement, isText, clientX, clientY) {
    if (!targetElement) return;

    // 🎯 Her zaman tuvaldeki en üst seviye taşınabilir ana kapsayıcıyı hedef al
    const rootElement = targetElement.closest('.shape-el, .callout-wrap, .draggable, .canvas-el, .added-icon, [data-layer-uid], .editable-draw, .canva-el, .cvi-item, [data-path-id], [data-path-index]') || targetElement;
    targetElement = rootElement;

    // Varsa önceki açık menüyü kapat
    const existing = document.getElementById('app-custom-context-menu');
    if (existing) existing.remove();

    // 🖼️ Şablon Fotoğraf Çerçevesi Tespiti (Round / Rect / Polygon frame)
    const imageFrameEl = targetElement.closest('.tb-image-frame') || (targetElement.classList && targetElement.classList.contains('tb-image-frame') ? targetElement : null);
    const isImageFrame = !!imageFrameEl;
    if (isImageFrame) {
        targetElement = imageFrameEl;
    }

    const isLocked = targetElement.dataset.locked === 'true' || targetElement.classList.contains('locked-el');
    const isCallout = !isImageFrame && ((typeof isCalloutOrBadgeElement === 'function' && isCalloutOrBadgeElement(targetElement)) ||
        (typeof window.isCalloutOrBadgeElement === 'function' && window.isCalloutOrBadgeElement(targetElement)) ||
        (targetElement.closest && (targetElement.closest('.callout-wrap') || targetElement.closest('.callout-item') || targetElement.closest('.svg-callout') || targetElement.closest('.co-neon-block'))) ||
        (targetElement.classList && (targetElement.classList.contains('callout-wrap') || targetElement.classList.contains('callout-item') || targetElement.classList.contains('co-neon-block') || targetElement.classList.contains('svg-callout'))));
    
    // Label belirle
    let label = targetElement.dataset.label || 'Öğe';
    const isShape = !isImageFrame && (targetElement.classList.contains('shape-el') || !!(targetElement.dataset && targetElement.dataset.shapeType));
    const isDetailsBox = !isImageFrame && (targetElement.id === 'elDetails' || !!targetElement.querySelector('#infoLineText'));
    if (isImageFrame) label = 'Fotoğraf Çerçevesi';
    else if (targetElement.classList.contains('added-icon')) label = 'İkon';
    else if (isCallout) label = 'Rozet';
    else if (isShape) label = 'Şekil';
    else if (isDetailsBox) label = 'Detay Çerçevesi';
    else if (targetElement.classList.contains('canvas-el')) label = 'Metin';
    else if (targetElement.classList.contains('editable-draw') || targetElement.classList.contains('canva-el') || targetElement.classList.contains('cvi-item') || (targetElement.dataset && targetElement.dataset.pathId)) label = 'Çizim';

    const menu = document.createElement('div');
    menu.id = 'app-custom-context-menu';
    menu.className = 'app-context-menu';

    // Sürüklenebilir Header
    let html = `
        <div class="app-context-header" id="acm-drag-header" title="Sürüklemek için basılı tutun">
            <span style="display:flex; align-items:center; gap:5px; pointer-events:none;">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" style="opacity:0.6;"><circle cx="9" cy="6" r="2"></circle><circle cx="15" cy="6" r="2"></circle><circle cx="9" cy="12" r="2"></circle><circle cx="15" cy="12" r="2"></circle><circle cx="9" cy="18" r="2"></circle><circle cx="15" cy="18" r="2"></circle></svg>
                ${label} İşlemleri
            </span>
            <button class="acm-close-btn" id="acm-close-btn" title="Kapat">✕</button>
        </div>
    `;

    // 🌟 EN ÜST KISAYOL: DÜZENLEME PANELİNİ AÇ
    html += `
        <button class="app-context-item item-edit" id="acm-open-settings" style="font-weight:700;">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
            <span>Düzenleme Paneli</span>
        </button>
        <div class="acm-divider"></div>
    `;

    // 🌟 3D MOTORU İŞLEMLERİ (SAĞ TIK MENÜSÜ EN BAŞINDA)
    if (isImageFrame) {
        const hasImg = targetElement.classList.contains('has-image');
        const isFrame3D = (parseFloat(targetElement.dataset.pitch) || 0) !== 0 ||
                          (parseFloat(targetElement.dataset.yaw) || 0) !== 0 ||
                          (parseFloat(targetElement.dataset.depth) || 0) > 0;

        html += `
            <button class="app-context-item item-3d" id="acm-frame-gizmo">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2.2"><path d="M12 2v20M2 12h20M12 2l3 3M12 2L9 5M22 12l-3-3M22 12l-3 3M12 22l3-3M12 22l-3-3M2 12l3-3M2 12l3 3"/></svg>
                <span>3D Gizmo</span>
            </button>
            <button class="app-context-item item-3d" id="acm-convert-3d">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
                <span>3D'ye Dönüştür</span>
            </button>
        `;

        if (isFrame3D) {
            html += `
                <button class="app-context-item" id="acm-frame-reset-3d">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2.2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                    <span>3D'yi Sıfırla</span>
                </button>
            `;
        }

        html += `
            <button class="app-context-item" id="acm-frame-upload">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0ea5e9" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                <span>${hasImg ? 'Fotoğrafı Değiştir' : 'Fotoğraf Ekle'}</span>
            </button>
        `;

        if (hasImg) {
            html += `
                <button class="app-context-item" id="acm-frame-pan">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.2"><polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/></svg>
                    <span>Fotoğrafı Kaydır</span>
                </button>
                <button class="app-context-item" id="acm-frame-remove-img">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2.2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    <span>Fotoğrafı Kaldır</span>
                </button>
            `;
        }

        const curBlend = targetElement.dataset.blendMode || 'none';
        const isBlendOn = curBlend !== 'none';
        html += `
            <button class="app-context-item" id="acm-frame-reset-pos">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                <span>Yerini Sıfırla</span>
            </button>
            <button class="app-context-item" id="acm-frame-blend">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#a855f7" stroke-width="2.2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                <span>${isBlendOn ? 'Degradeyi Kaldır' : 'Degrade Ekle'}</span>
            </button>
        `;

        html += `<div class="acm-divider"></div>`;
    } else {
        html += `
            <button class="app-context-item item-3d" id="acm-gizmo-3d">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2.2"><path d="M12 2v20M2 12h20M12 2l3 3M12 2L9 5M22 12l-3-3M22 12l-3 3M12 22l3-3M12 22l-3-3M2 12l3-3M2 12l3 3"/></svg>
                <span>3D Gizmo</span>
            </button>
            <button class="app-context-item item-3d" id="acm-convert-3d">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
                <span>3D'ye Dönüştür</span>
            </button>
            <button class="app-context-item item-fence-3d" id="acm-convert-fence-3d">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.2"><path d="M4 4v16M8 4v16M12 4v16M16 4v16M20 4v16M2 8h20M2 16h20"/></svg>
                <span>3D Çit & Duvar Yap</span>
            </button>
            <button class="app-context-item item-sun" id="acm-add-sun">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>
                <span>3D Güneş & Işık</span>
            </button>
            <div class="acm-divider"></div>
        `;
    }

    // 📐 Şekil Ayarları Düzenleme
    if (isShape) {
        html += `
            <button class="app-context-item item-edit" id="acm-shape-settings">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                <span>Şekil Ayarları</span>
            </button>
        `;
    }

    // 🏷️ Rozet / Callout Ayarları Düzenleme
    if (isCallout) {
        html += `
            <button class="app-context-item item-edit" id="acm-callout-settings">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                <span>Rozet Ayarları</span>
            </button>
        `;
    }

    // Metni Düzenle (Eğer tekil metin düzenlenebilir ise)
    if (!isImageFrame && !isShape && !isDetailsBox && (isText || targetElement.classList.contains('canvas-el') || targetElement.querySelector('.callout-text, .co-neon-text, text, tspan'))) {
        html += `
            <button class="app-context-item item-edit" id="acm-edit">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                <span>Metni Düzenle</span>
            </button>
        `;
    }

    // Detay Çerçevesi için İlan Bilgilerini Düzenleme Kısayolu
    if (isDetailsBox) {
        html += `
            <button class="app-context-item item-edit" id="acm-edit-details">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                <span>Bilgileri Düzenle</span>
            </button>
        `;
    }

    // Metin veya Detay Çerçevesi için Neon Efekti Ekle / Kapat (3D modunda veya 3D nesnelerde ASLA görünmez)
    const is3DActive = (window.ThreeDEngine && typeof window.ThreeDEngine.isActive === 'function' && window.ThreeDEngine.isActive()) || targetElement.classList.contains('three-d-layer') || !!targetElement.closest('#threeDContainer');
    const is2DText = !isImageFrame && !is3DActive && !isShape && (isDetailsBox || isText || targetElement.classList.contains('canvas-el') || targetElement.querySelector('.callout-text, .co-neon-text, text, tspan'));

    if (is2DText) {
        const isNeonOn = targetElement.dataset.saberActive === 'true' || targetElement.classList.contains('neon-box-active');
        html += `
            <button class="app-context-item item-neon" id="acm-toggle-neon">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" stroke-width="2.2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
                <span>${isNeonOn ? 'Neon Efektini Kapat' : 'Neon Efekti Ekle'}</span>
            </button>
        `;
    }

    // Kilitle / Kilidi Aç
    if (isLocked) {
        html += `
            <button class="app-context-item item-lock" id="acm-lock">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                <span>Kilidi Aç</span>
            </button>
        `;
    } else {
        html += `
            <button class="app-context-item item-lock" id="acm-lock">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>
                <span>Kilitle</span>
            </button>
        `;
    }

    if (targetElement.dataset.groupId) {
        html += `
            <button class="app-context-item" id="acm-single-ungroup">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><path d="M10 10l4 4"/></svg>
                <span>Grubu Dağıt</span>
            </button>
        `;
    }

    // Sayfaya 9 Yön Konumlandırma & Ortala
    html += `
        <div class="acm-section-label">SAYFADA KONUMLANDIR</div>
        <div class="acm-grid-btns">
            <button class="acm-grid-btn" id="acm-single-top-left" title="Sol Üst"><span>Sol Üst</span></button>
            <button class="acm-grid-btn" id="acm-single-top-center" title="Üst Orta"><span>Üst Orta</span></button>
            <button class="acm-grid-btn" id="acm-single-top-right" title="Sağ Üst"><span>Sağ Üst</span></button>
            <button class="acm-grid-btn" id="acm-single-middle-left" title="Orta Sol"><span>Orta Sol</span></button>
            <button class="acm-grid-btn" id="acm-single-center" title="Sayfa Merkezi"><span>Merkez</span></button>
            <button class="acm-grid-btn" id="acm-single-middle-right" title="Orta Sağ"><span>Orta Sağ</span></button>
            <button class="acm-grid-btn" id="acm-single-bottom-left" title="Sol Alt"><span>Sol Alt</span></button>
            <button class="acm-grid-btn" id="acm-single-bottom-center" title="Alt Orta"><span>Alt Orta</span></button>
            <button class="acm-grid-btn" id="acm-single-bottom-right" title="Sağ Alt"><span>Sağ Alt</span></button>
        </div>
    `;

    // Döndürme, Boyutlandırma, Sıralama, Çoğalt
    html += `
        <div class="acm-section-label">🔄 BOYUT VE DÖNDÜRME</div>
        <button class="app-context-item" id="acm-single-rot-cw">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
            <span>90° Döndür</span>
        </button>
        <button class="app-context-item" id="acm-single-rot-reset">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            <span>Açıları Sıfırla</span>
        </button>
        <button class="app-context-item" id="acm-single-scale-up">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
            <span>Büyüt</span>
        </button>
        <button class="app-context-item" id="acm-single-scale-down">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
            <span>Küçült</span>
        </button>

        <div class="acm-section-label">📑 KATMAN SIRALAMASI</div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; margin-bottom:4px;">
            <button class="acm-grid-btn" id="acm-step-forward" title="1 Katman Öne Al"><span style="font-size:11px;">Öne Al</span></button>
            <button class="acm-grid-btn" id="acm-step-backward" title="1 Katman Arkaya Gönder"><span style="font-size:11px;">Geriye At</span></button>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; margin-bottom:4px;">
            <button class="acm-grid-btn" id="acm-front" title="En Üst Katmana Getir"><span style="font-size:11px;">En Öne</span></button>
            <button class="acm-grid-btn" id="acm-back" title="En Alt Katmana Gönder"><span style="font-size:11px;">En Arkaya</span></button>
        </div>`;

    if (window.ForegroundMask && typeof window.ForegroundMask.isActive === 'function' && window.ForegroundMask.isActive()) {
        const isBehindMask = targetElement && targetElement.dataset && targetElement.dataset.behindMask === 'true';
        html += `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; margin-bottom:4px;">
            <button class="acm-grid-btn" id="acm-mask-behind" title="Ögeyi ön plan maskesinin arkasına alır" style="${isBehindMask ? 'outline:1px solid #0284c7; font-weight:700;' : ''}"><span style="font-size:11px;">Maske Arkası</span></button>
            <button class="acm-grid-btn" id="acm-mask-front" title="Ögeyi ön plan maskesinin önüne getirir" style="${!isBehindMask ? 'outline:1px solid #0284c7; font-weight:700;' : ''}"><span style="font-size:11px;">Maske Önü</span></button>
        </div>`;
    }

    html += `
        <button class="app-context-item" id="acm-mirror-opposite">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2.2"><path d="M12 3v18"/><path d="M8 7l-5 5 5 5"/><path d="M16 7l5 5-5 5"/></svg>
            <span>Karşıya Aynala</span>
        </button>
        <button class="app-context-item" id="acm-single-duplicate">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#818cf8" stroke-width="2.2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            <span>Çoğalt</span>
        </button>
        <button class="app-context-item" id="acm-select-all" title="Tuvaldeki tüm ögeleri ve çizimleri seç">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><path d="M3 3h7v7H3z"/><path d="M14 3h7v7h-7z"/><path d="M14 14h7v7h-7z"/><path d="M3 14h7v7H3z"/></svg>
            <span>Tümünü Seç</span>
        </button>
    `;

    // Sil
    html += `
        <div class="acm-divider"></div>
        <button class="app-context-item item-delete" id="acm-delete">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2.2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            <span>Sil</span>
        </button>
    `;

    menu.innerHTML = html;
    document.body.appendChild(menu);

    // Akıllı Yüzer Konumlandırma
    const rect = targetElement.getBoundingClientRect();
    const menuWidth = 190;
    const menuHeight = menu.offsetHeight || 320;

    let posX, posY;

    if (rect.right + menuWidth + 15 <= window.innerWidth) {
        posX = rect.right + 12;
        posY = Math.max(10, rect.top);
    } else if (rect.left - menuWidth - 15 >= 0) {
        posX = rect.left - menuWidth - 12;
        posY = Math.max(10, rect.top);
    } else {
        posX = (typeof clientX === 'number' && clientX > 0) ? clientX + 15 : rect.left + 20;
        posY = (typeof clientY === 'number' && clientY > 0) ? clientY + 15 : rect.top + 20;
    }

    if (posX + menuWidth > window.innerWidth - 10) posX = window.innerWidth - menuWidth - 10;
    if (posY + menuHeight > window.innerHeight - 10) posY = window.innerHeight - menuHeight - 10;
    if (posX < 10) posX = 10;
    if (posY < 10) posY = 10;

    menu.style.left = posX + 'px';
    menu.style.top = posY + 'px';

    const closeMenu = () => {
        if (menu.parentElement) menu.remove();
        document.removeEventListener('pointerdown', onDocClick, true);
        document.removeEventListener('keydown', onKeyDown, true);
    };

    const onDocClick = (e) => {
        if (menu._wasDraggedRecently) return;
        if (e.target && (e.target.closest('#app-custom-context-menu') || menu.contains(e.target))) return;
        closeMenu();
    };
    const onKeyDown = (e) => {
        if (e.key === 'Escape') closeMenu();
    };

    setTimeout(() => {
        document.addEventListener('pointerdown', onDocClick, true);
        document.addEventListener('keydown', onKeyDown, true);
    }, 50);

    // Yüzer Panel Sürükleme (Serbest)
    const header = menu.querySelector('#acm-drag-header');
    if (header && typeof window.makeFloatingPanelDraggable === 'function') {
        window.makeFloatingPanelDraggable(menu, header);
    }

    const closeBtn = menu.querySelector('#acm-close-btn');
    if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeMenu();
        });
    }

    const getCurrentTarget = () => {
        if (targetElement && targetElement.dataset && targetElement.dataset.pathId && typeof drawPaths !== 'undefined') {
            const p = drawPaths.find(p => p.id === targetElement.dataset.pathId);
            if (p && p.el && p.el.parentNode) return p.el;
        }
        if (targetElement && !targetElement.parentNode && window.selectedEl && window.selectedEl.parentNode) {
            return window.selectedEl;
        }
        return targetElement;
    };

    const getSelected3DList = () => {
        if (typeof window.getSelected3DTargets === 'function') {
            return window.getSelected3DTargets() || [];
        }
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') {
            return window.ThreeDGrouping.getSelected3DElements() || [];
        }
        return [];
    };

    const hasActiveMultiSelection = () => {
        const c2d = Array.isArray(window.selectedElements) ? window.selectedElements.filter(el => el && el.parentNode).length : 0;
        const c3d = getSelected3DList().length;
        return (c2d + c3d) > 1;
    };

    const ensureActionSelection = () => {
        targetElement = getCurrentTarget();
        if (!hasActiveMultiSelection()) {
            if (targetElement && targetElement.parentNode) {
                const gid = targetElement.dataset ? targetElement.dataset.groupId : null;
                window.selectedElements = gid ? Array.from(document.querySelectorAll(`[data-group-id="${gid}"]`)) : [targetElement];
            }
        } else if (targetElement && targetElement.parentNode && Array.isArray(window.selectedElements) && !window.selectedElements.includes(targetElement)) {
            window.selectedElements.push(targetElement);
        }
    };

    const bindBtn = (id, fn, autoClose = false) => {
        const btn = menu.querySelector(id);
        if (btn) {
            const trigger = (e) => {
                if (e) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                if (autoClose) {
                    closeMenu();
                }
                targetElement = getCurrentTarget();
                setTimeout(() => {
                    try {
                        targetElement = getCurrentTarget();
                        fn(e);
                        targetElement = getCurrentTarget();
                    } catch (err) {
                        console.error('Single context menu action error for ' + id + ':', err);
                    }
                }, 10);
            };
            btn.addEventListener('click', trigger);
        }
    };

    // 🌟 EN ÜST KISAYOL: DÜZENLEME PANELİ
    bindBtn('#acm-open-settings', () => {
        targetElement = getCurrentTarget();
        if (typeof window.openSelectedElementSettings === 'function') {
            window.openSelectedElementSettings(targetElement);
        }
    });

    // 🌟 3D & GÜNEŞ İŞLEMLERİ
    const runContext3D = (flatOnly) => {
        targetElement = getCurrentTarget();
        const rawEl = targetElement || window.selectedCalloutEl || window.selectedEl;
        const extraMeta = flatOnly ? { flat3D: true, depth: 0, forceGizmo: true, showPanel: false } : {};

        if (window.selectedElements && window.selectedElements.length > 1 && window.ThreeDEngine && typeof window.ThreeDEngine.convert2DBadgeTo3D === 'function') {
            const isPartOfMulti = !rawEl || window.selectedElements.some(s =>
                s === rawEl ||
                (s && s.contains && rawEl.nodeType && s.contains(rawEl)) ||
                (rawEl && rawEl.contains && s.nodeType && rawEl.contains(s))
            );
            if (isPartOfMulti) {
                window.ThreeDEngine.convert2DBadgeTo3D(window.selectedElements.slice(), extraMeta);
                return;
            }
        }

        const frameEl = rawEl ? (rawEl.closest('.tb-image-frame') || (rawEl.classList && rawEl.classList.contains('tb-image-frame') ? rawEl : null)) : null;

        if (frameEl) {
            if (window.TemplateBuilder && typeof window.TemplateBuilder.selectFrame === 'function') {
                window.TemplateBuilder.selectFrame(frameEl, { skipGizmoAutoOpen: true, skipScroll: true });
            }
            if (typeof switchTab === 'function') {
                switchTab('create-template');
            }
            if (flatOnly) {
                if (window.Template3DFrame) {
                    window.Template3DFrame.syncPanel(frameEl);
                    window.Template3DFrame.toggleGizmo(frameEl);
                }
                return;
            }

            const curDepth = parseFloat(frameEl.dataset.depth) || 0;
            const curPitch = parseFloat(frameEl.dataset.pitch) || 0;
            const curYaw = parseFloat(frameEl.dataset.yaw) || 0;

            if (curDepth <= 0) {
                frameEl.dataset.depth = 25;
            }
            if (curPitch === 0 && curYaw === 0) {
                frameEl.dataset.pitch = -12;
                frameEl.dataset.yaw = 20;
                frameEl.dataset.perspective = 1200;
            }
            frameEl.dataset.has3D = 'true';

            if (window.Template3DFrame) {
                window.Template3DFrame.applyTransform(frameEl);
                window.Template3DFrame.showGizmo(frameEl);
                window.Template3DFrame.syncPanel(frameEl);
            }

            const sec = document.getElementById('tbFrameSettingsSection');
            if (sec) {
                sec.style.display = 'block';
                const p3d = document.getElementById('tbFrameDepth');
                if (p3d && typeof p3d.scrollIntoView === 'function') {
                    p3d.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                } else if (typeof sec.scrollIntoView === 'function') {
                    sec.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            }

            if (typeof window.recordHistory === 'function') {
                window.recordHistory('Çerçeve 3D Düzleme Dönüştürüldü');
            }
            return;
        }

        if (window.ThreeDEngine && typeof window.ThreeDEngine.convert2DBadgeTo3D === 'function') {
            const elToConvert = rawEl ? (rawEl.closest('.shape-el, .callout-wrap, .callout-wrapper, .draggable, .added-icon, .canvas-el') || rawEl) : null;
            const isPureIcon = elToConvert && (elToConvert.classList.contains('added-icon') || elToConvert.classList.contains('is-svg-icon') || elToConvert.classList.contains('canvas-icon'));
            const isArrowOrPin = elToConvert && (elToConvert.classList.contains('arrow') || elToConvert.classList.contains('pin') || elToConvert.dataset?.isArrow === 'true' || elToConvert.dataset?.isPin === 'true');
            const meta = Object.assign((isPureIcon || isArrowOrPin) ? { shapeMode: 'silhouette' } : {}, extraMeta);
            window.ThreeDEngine.convert2DBadgeTo3D(elToConvert, meta);
        }
    };

    bindBtn('#acm-frame-gizmo', () => runContext3D(true), true);
    bindBtn('#acm-gizmo-3d', () => runContext3D(true), true);
    bindBtn('#acm-convert-3d', () => runContext3D(false), true);

    bindBtn('#acm-frame-reset-3d', () => {
        targetElement = getCurrentTarget();
        const frame = targetElement ? (targetElement.closest('.tb-image-frame') || targetElement) : null;
        if (frame && window.Template3DFrame) {
            if (!hasActiveMultiSelection() && window.TemplateBuilder && typeof window.TemplateBuilder.selectFrame === 'function') {
                window.TemplateBuilder.selectFrame(frame);
            }
            window.Template3DFrame.reset3DTransform(frame);
        }
        if (hasActiveMultiSelection()) {
            const sel3D = getSelected3DList();
            if (sel3D.length > 0 && window.ThreeDEngine) {
                sel3D.forEach(el3d => {
                    if (!el3d) return;
                    el3d.orientation = 'flat';
                    el3d.planePitch = 0;
                    el3d.planeYaw = 0;
                    el3d.planeRoll = 0;
                    el3d.planeLocalRot = 0;
                    el3d.planeElevation = 0;
                    el3d.itemPitch = 0;
                    el3d.itemRoll = 0;
                    if (typeof window.ThreeDEngine.updatePlaneTransform === 'function') window.ThreeDEngine.updatePlaneTransform(el3d);
                    if (typeof window.ThreeDEngine.updateContentTransform === 'function') window.ThreeDEngine.updateContentTransform(el3d);
                });
                if (typeof window.ThreeDEngine.updateGizmoPositions === 'function') window.ThreeDEngine.updateGizmoPositions();
                if (typeof window.ThreeDEngine.syncControlsUI === 'function') window.ThreeDEngine.syncControlsUI();
                if (typeof window.ThreeDEngine.requestRender === 'function') window.ThreeDEngine.requestRender();
                if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                    window.ThreeDGrouping.updateSelectionVisuals();
                }
            }
        }
    });

    bindBtn('#acm-frame-upload', () => {
        targetElement = getCurrentTarget();
        const frame = targetElement ? (targetElement.closest('.tb-image-frame') || targetElement) : null;
        if (frame) {
            const fi = frame.querySelector('input[type="file"]');
            if (fi) fi.click();
        }
    });

    bindBtn('#acm-frame-pan', () => {
        targetElement = getCurrentTarget();
        const frame = targetElement ? (targetElement.closest('.tb-image-frame') || targetElement) : null;
        if (frame && window.TemplateBuilder && typeof window.TemplateBuilder.toggleImagePanMode === 'function') {
            window.TemplateBuilder.toggleImagePanMode(frame);
        }
    });

    bindBtn('#acm-frame-remove-img', () => {
        targetElement = getCurrentTarget();
        const frame = targetElement ? (targetElement.closest('.tb-image-frame') || targetElement) : null;
        const frames = (window.selectedElements && window.selectedElements.length > 1)
            ? window.selectedElements.filter(e => e && e.classList && e.classList.contains('tb-image-frame'))
            : (frame ? [frame] : []);
        if (frames.length > 0) {
            frames.forEach(fr => {
                delete fr.dataset.imgSrc;
                delete fr.dataset.imgZoom;
                delete fr.dataset.imgPanX;
                delete fr.dataset.imgPanY;
                fr.classList.remove('has-image');
                const img = fr.querySelector('.tb-frame-img');
                if (img) img.remove();
                const placeholder = fr.querySelector('.tb-frame-placeholder');
                if (placeholder) placeholder.style.display = 'flex';
                if (window.TemplateBuilder && typeof window.TemplateBuilder.applyFrameStyling === 'function') {
                    window.TemplateBuilder.applyFrameStyling(fr);
                }
            });
            if (typeof window.recordHistory === 'function') {
                window.recordHistory('Çerçeveden Fotoğraf Kaldırıldı');
            }
        }
    });

    bindBtn('#acm-frame-reset-pos', () => {
        targetElement = getCurrentTarget();
        const frame = targetElement ? (targetElement.closest('.tb-image-frame') || targetElement) : null;
        if (window.TemplateBuilder && typeof window.TemplateBuilder.resetFramePlacement === 'function') {
            if (hasActiveMultiSelection()) {
                window.TemplateBuilder.resetSelectedFramePlacement();
            } else if (frame) {
                window.TemplateBuilder.resetFramePlacement(frame);
            }
        }
    });

    bindBtn('#acm-frame-blend', () => {
        targetElement = getCurrentTarget();
        const frame = targetElement ? (targetElement.closest('.tb-image-frame') || targetElement) : null;
        if (frame && window.TemplateBuilder) {
            if (!hasActiveMultiSelection()) {
                window.TemplateBuilder.selectFrame(frame);
            } else {
                window.TemplateBuilder.selectedFrame = frame;
            }
            if (typeof switchTab === 'function') switchTab('create-template');
            const cur = frame.dataset.blendMode || 'none';
            const next = cur === 'none' ? 'bottom' : 'none';
            window.TemplateBuilder.setFrameBlend(next);
            const sec = document.getElementById('tbFrameSettingsSection');
            if (sec) {
                sec.style.display = 'block';
                const acc = document.getElementById('tbBlendAccordion');
                if (acc) {
                    acc.open = (next !== 'none');
                    if (typeof acc.scrollIntoView === 'function') {
                        acc.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }
                }
            }
        }
    }, { autoClose: true });

    bindBtn('#acm-convert-fence-3d', () => {
        targetElement = getCurrentTarget();
        if (window.ThreeDEngine && typeof window.ThreeDEngine.convertLineTo3DFence === 'function') {
            const elToConvert = targetElement || window.selectedCalloutEl || window.selectedEl;
            window.ThreeDEngine.convertLineTo3DFence(elToConvert, 'fence_panel_green');
        }
    });

    bindBtn('#acm-add-sun', () => {
        if (window.ThreeDEngine) {
            if (!window.ThreeDEngine.isActive()) {
                window.ThreeDEngine.openStudio();
            }
            if (typeof window.ThreeDEngine.setGizmoTarget === 'function') {
                window.ThreeDEngine.setGizmoTarget('sun');
            }
            window.ThreeDEngine.state.sunGizmoVisible = true;
            window.ThreeDEngine.state.activeTarget = 'sun';
            if (window.ThreeDEngine.renderDock3DControls) {
                window.ThreeDEngine.renderDock3DControls();
            }
            if (typeof window.showToast === 'function') {
                window.showToast('☀️ 3D Güneş & Işık Aktif — Tuvalde sürükleyerek oda ışığını ayarlayın', 'info');
            }
        }
    });

    // Event Handlers
    bindBtn('#acm-delete', () => {
        if (hasActiveMultiSelection() && typeof window.multiSelectDelete === 'function') {
            ensureActionSelection();
            window.multiSelectDelete();
            return;
        }
        targetElement = getCurrentTarget();
        if (!targetElement) return;
        if (targetElement.classList.contains('tb-image-frame')) {
            if (window.Template3DFrame && window.Template3DFrame.activeGizmoFrame === targetElement) {
                window.Template3DFrame.hideGizmo();
            }
            if (window.TemplateBuilder && window.TemplateBuilder.selectedFrame === targetElement) {
                window.TemplateBuilder.deselectFrame();
            }
        }
        if (targetElement.classList.contains('editable-draw') && typeof drawPaths !== 'undefined') {
            const idx = drawPaths.findIndex(p => p.el === targetElement || (p.id && targetElement.dataset && p.id === targetElement.dataset.pathId));
            if (idx > -1 && typeof window.deleteDrawItem === 'function') {
                window.deleteDrawItem(idx);
                return;
            }
        }
        if (targetElement.id === 'elLogo' || targetElement.classList.contains('sh-logo')) {
            if (typeof window.clearLogoImage === 'function') {
                window.clearLogoImage();
            } else {
                targetElement.style.display = 'none';
                targetElement.style.visibility = 'hidden';
            }
            if (typeof deselectAll === 'function') deselectAll();
            if (typeof renderLayers === 'function') renderLayers();
            return;
        }
        targetElement.remove();
        if (typeof drawPaths !== 'undefined') {
            const idx = drawPaths.findIndex(p => p.el === targetElement);
            if (idx > -1) drawPaths.splice(idx, 1);
        }
        if (typeof redrawAll === 'function') redrawAll();
        if (typeof updateDrawHistory === 'function') updateDrawHistory();
        if (typeof deselectAll === 'function') deselectAll();
        if (typeof renderLayers === 'function') renderLayers();
    }, true);

    bindBtn('#acm-single-ungroup', () => {
        targetElement = getCurrentTarget();
        if (targetElement && targetElement.dataset.groupId) {
            const groupId = targetElement.dataset.groupId;
            document.querySelectorAll('.canvas-el, .draggable, .callout-wrap, .added-icon, .canva-el').forEach(el => {
                if (el.dataset.groupId === groupId) {
                    delete el.dataset.groupId;
                }
            });
            window.selectedElements = [targetElement];
            if (typeof updateGroupUI === 'function') updateGroupUI();
            if (typeof renderLayers === 'function') renderLayers();
        }
    });

    bindBtn('#acm-lock', () => {
        targetElement = getCurrentTarget();
        let isNowLocked = false;
        if (hasActiveMultiSelection() && typeof window.multiSelectToggleLock === 'function') {
            ensureActionSelection();
            window.multiSelectToggleLock();
            isNowLocked = targetElement ? (targetElement.dataset.locked === 'true' || targetElement.classList.contains('locked-el')) : false;
        } else if (targetElement && targetElement.classList.contains('editable-draw') && typeof drawPaths !== 'undefined') {
            const idx = drawPaths.findIndex(p => p.el === targetElement || (p.id && targetElement.dataset && p.id === targetElement.dataset.pathId));
            if (idx > -1) {
                if (typeof window.layerToggleLock === 'function') {
                    window.layerToggleLock(null, true, idx);
                    isNowLocked = drawPaths[idx] ? !!drawPaths[idx].locked : false;
                }
            }
        } else if (targetElement) {
            if (!targetElement.dataset.layerUid) {
                targetElement.dataset.layerUid = 'layer_' + Math.random().toString(36).substr(2, 9);
            }
            if (typeof window.layerToggleLock === 'function') {
                window.layerToggleLock(targetElement.dataset.layerUid);
                isNowLocked = targetElement.dataset.locked === 'true';
            } else {
                const isLocked = targetElement.dataset.locked === 'true' || targetElement.classList.contains('locked-el');
                targetElement.dataset.locked = isLocked ? 'false' : 'true';
                if (isLocked) {
                    targetElement.classList.remove('locked-el');
                    targetElement.style.pointerEvents = 'auto';
                    isNowLocked = false;
                } else {
                    targetElement.classList.add('locked-el');
                    targetElement.style.pointerEvents = 'none';
                    isNowLocked = true;
                }
            }
        }
        if (isNowLocked && targetElement && targetElement.classList && targetElement.classList.contains('tb-image-frame') && window.Template3DFrame && window.Template3DFrame.activeGizmoFrame === targetElement) {
            window.Template3DFrame.hideGizmo();
        }
        if (typeof renderLayers === 'function') renderLayers();

        // Buton görünümünü anlık güncelle (panel açık kaldığı için yeni durum anında yansır)
        const lockBtn = menu.querySelector('#acm-lock');
        if (lockBtn) {
            if (isNowLocked) {
                lockBtn.innerHTML = `
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                    <span>Kilidi Aç</span>
                `;
            } else {
                lockBtn.innerHTML = `
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>
                    <span>Kilitle</span>
                `;
            }
        }
    });

    bindBtn('#acm-front', () => {
        if (hasActiveMultiSelection() && typeof window.multiSelectBringToFront === 'function') {
            ensureActionSelection();
            window.multiSelectBringToFront();
            return;
        }
        if (targetElement && targetElement.classList.contains('tb-image-frame')) {
            targetElement.style.zIndex = '310';
        }
        if (targetElement.classList.contains('editable-draw') && typeof drawPaths !== 'undefined') {
            const idx = drawPaths.findIndex(p => p.el === targetElement || (p.id && targetElement.dataset && p.id === targetElement.dataset.pathId));
            if (idx > -1) {
                const p = drawPaths.splice(idx, 1)[0];
                drawPaths.push(p);
                drawPaths.forEach((item, i) => { if (item.el) item.el.dataset.pathIndex = i; });
                const parent = targetElement.parentElement;
                if (parent) parent.appendChild(targetElement);
                if (typeof redrawAll === 'function') redrawAll();
                if (typeof updateDrawHistory === 'function') updateDrawHistory();
                if (typeof renderLayers === 'function') renderLayers();
                return;
            }
        }
        if (!targetElement.dataset.layerUid) {
            targetElement.dataset.layerUid = 'layer_' + Math.random().toString(36).substr(2, 9);
        }
        if (typeof window.getCanvasLayersList === 'function' && typeof window.applyCanvasLayersOrder === 'function') {
            const layers = window.getCanvasLayersList();
            const idx = layers.findIndex(l => l.uid === targetElement.dataset.layerUid);
            if (idx > 0) {
                const item = layers.splice(idx, 1)[0];
                layers.unshift(item);
                window.applyCanvasLayersOrder(layers);
            }
        }
        const parent = targetElement.parentElement;
        if (parent) {
            const elLogo = document.getElementById('elLogo');
            if (elLogo && elLogo.parentElement === parent && targetElement !== elLogo) {
                parent.insertBefore(targetElement, elLogo);
            } else {
                parent.appendChild(targetElement);
            }
        }
        if (typeof redrawAll === 'function') redrawAll();
        if (typeof updateDrawHistory === 'function') updateDrawHistory();
        if (typeof renderLayers === 'function') renderLayers();
    });

    bindBtn('#acm-back', () => {
        if (hasActiveMultiSelection() && typeof window.multiSelectSendToBack === 'function') {
            ensureActionSelection();
            window.multiSelectSendToBack();
            return;
        }
        if (targetElement && targetElement.classList.contains('tb-image-frame')) {
            targetElement.style.zIndex = '45';
        }
        if (targetElement.classList.contains('editable-draw') && typeof drawPaths !== 'undefined') {
            const idx = drawPaths.findIndex(p => p.el === targetElement || (p.id && targetElement.dataset && p.id === targetElement.dataset.pathId));
            if (idx > -1) {
                const p = drawPaths.splice(idx, 1)[0];
                drawPaths.unshift(p);
                drawPaths.forEach((item, i) => { if (item.el) item.el.dataset.pathIndex = i; });
                const parent = targetElement.parentElement;
                if (parent && parent.firstChild) parent.insertBefore(targetElement, parent.firstChild);
                if (typeof redrawAll === 'function') redrawAll();
                if (typeof updateDrawHistory === 'function') updateDrawHistory();
                if (typeof renderLayers === 'function') renderLayers();
                return;
            }
        }
        if (!targetElement.dataset.layerUid) {
            targetElement.dataset.layerUid = 'layer_' + Math.random().toString(36).substr(2, 9);
        }
        if (typeof window.getCanvasLayersList === 'function' && typeof window.applyCanvasLayersOrder === 'function') {
            const layers = window.getCanvasLayersList();
            const idx = layers.findIndex(l => l.uid === targetElement.dataset.layerUid);
            if (idx >= 0 && idx < layers.length - 1) {
                const item = layers.splice(idx, 1)[0];
                layers.push(item);
                window.applyCanvasLayersOrder(layers);
            }
        }
        const parent = targetElement.parentElement;
        if (parent) {
            const canvasContainer = document.getElementById('canvas-container');
            if (parent === canvasContainer) {
                const safeBase = document.getElementById('ui-layer') ||
                                 document.getElementById('canva-render-layer') || 
                                 document.getElementById('maskInteractiveSvg') || 
                                 document.getElementById('draw-layer') || 
                                 document.getElementById('photo-layer');
                if (safeBase && safeBase.nextSibling) {
                    parent.insertBefore(targetElement, safeBase.nextSibling);
                } else if (parent.firstChild) {
                    parent.insertBefore(targetElement, parent.firstChild);
                }
            } else if (parent.firstChild) {
                parent.insertBefore(targetElement, parent.firstChild);
            }
        }
        if (typeof redrawAll === 'function') redrawAll();
        if (typeof updateDrawHistory === 'function') updateDrawHistory();
        if (typeof renderLayers === 'function') renderLayers();
    });

    bindBtn('#acm-mask-behind', () => {
        ensureActionSelection();
        if (window.ForegroundMask && typeof window.ForegroundMask.setSelectionDepth === 'function') {
            window.ForegroundMask.setSelectionDepth('behind');
        }
    });

    bindBtn('#acm-mask-front', () => {
        ensureActionSelection();
        if (window.ForegroundMask && typeof window.ForegroundMask.setSelectionDepth === 'function') {
            window.ForegroundMask.setSelectionDepth('front');
        }
    });

    bindBtn('#acm-single-rot-cw', () => {
        ensureActionSelection();
        if (window.multiSelectRotate) window.multiSelectRotate(90);
    });

    bindBtn('#acm-single-rot-reset', () => {
        ensureActionSelection();
        const sel3D = getSelected3DList();
        if (sel3D.length > 0 && window.ThreeDEngine) {
            sel3D.forEach(el3d => {
                if (!el3d) return;
                el3d.orientation = 'flat';
                el3d.planePitch = 0;
                el3d.planeYaw = 0;
                el3d.planeRoll = 0;
                el3d.planeLocalRot = 0;
                el3d.planeElevation = 0;
                el3d.itemPitch = 0;
                el3d.itemRoll = 0;
                if (typeof window.ThreeDEngine.updatePlaneTransform === 'function') window.ThreeDEngine.updatePlaneTransform(el3d);
                if (typeof window.ThreeDEngine.updateContentTransform === 'function') window.ThreeDEngine.updateContentTransform(el3d);
            });
            if (window.ThreeDEngine.state) {
                window.ThreeDEngine.state.orientation = 'flat';
                window.ThreeDEngine.state.planePitch = 0;
                window.ThreeDEngine.state.planeYaw = 0;
                window.ThreeDEngine.state.planeRoll = 0;
                window.ThreeDEngine.state.planeLocalRot = 0;
                window.ThreeDEngine.state.planeElevation = 0;
                window.ThreeDEngine.state.itemPitch = 0;
                window.ThreeDEngine.state.itemRoll = 0;
            }
            if (typeof window.ThreeDEngine.updateGizmoPositions === 'function') window.ThreeDEngine.updateGizmoPositions();
            if (typeof window.ThreeDEngine.syncControlsUI === 'function') window.ThreeDEngine.syncControlsUI();
            if (typeof window.ThreeDEngine.requestRender === 'function') window.ThreeDEngine.requestRender();
            if (window.ThreeDGrouping && typeof window.ThreeDGrouping.updateSelectionVisuals === 'function') {
                window.ThreeDGrouping.updateSelectionVisuals();
            }
        }
        const targets = (window.selectedElements && window.selectedElements.length > 0) ? window.selectedElements : (targetElement ? [targetElement] : []);
        targets.forEach(el => {
            if (!el || !el.classList) return;
            if (el.classList.contains('tb-image-frame')) {
                if (window.Template3DFrame) {
                    window.Template3DFrame.reset3DTransform(el);
                } else {
                    el.dataset.pitch = '0';
                    el.dataset.yaw = '0';
                    el.dataset.rotation = '0';
                    el.dataset.depth = '0';
                    el.style.transform = 'none';
                }
                return;
            }
            el.dataset.rotation = '0';
            const curScale = el.dataset.scale || 1;
            el.style.transform = `rotate(0deg) scale(${curScale})`;
            if (el.classList.contains('editable-draw') && typeof drawPaths !== 'undefined') {
                const p = drawPaths.find(p => p.el === el || (p.id && el.dataset && p.id === el.dataset.pathId));
                if (p) p.rotation = 0;
            }
        });
        if (typeof syncMovedDrawElements === 'function') syncMovedDrawElements(targets);
        if (typeof redrawAll === 'function') redrawAll();
        if (typeof updateDrawHistory === 'function') updateDrawHistory();
        targets.forEach(el => {
            if (el && el.classList && el.classList.contains('editable-draw')) {
                if (typeof window.showVertexHandles === 'function' && (document.querySelector('.draw-vertex-handle') || el.classList.contains('el-selected') || window.selectedEl === el)) {
                    window.showVertexHandles(el);
                }
            }
        });
        const rotSlider = document.getElementById('elRotate') || document.getElementById('shapeRotate');
        if (rotSlider) rotSlider.value = 0;
        const rotVal = document.getElementById('elRotateVal') || document.getElementById('shapeRotateVal');
        if (rotVal) rotVal.textContent = '0°';
        if (typeof recordHistory === 'function') recordHistory('Açı Sıfırlandı');
    });

    bindBtn('#acm-step-forward', () => {
        const sel3D = getSelected3DList();
        if (sel3D.length > 0 && window.ThreeDEngine && typeof window.ThreeDEngine.bringElementForward === 'function') {
            window.ThreeDEngine.bringElementForward();
        }
        if (targetElement && targetElement.classList && targetElement.classList.contains('tb-image-frame')) {
            const curZ = parseInt(targetElement.style.zIndex, 10) || 50;
            targetElement.style.zIndex = String(Math.min(320, curZ + 10));
        }
        if (targetElement.classList.contains('editable-draw') && typeof drawPaths !== 'undefined') {
            const idx = drawPaths.findIndex(p => p.el === targetElement || (p.id && targetElement.dataset && p.id === targetElement.dataset.pathId));
            if (idx > -1 && idx < drawPaths.length - 1) {
                const temp = drawPaths[idx];
                drawPaths[idx] = drawPaths[idx + 1];
                drawPaths[idx + 1] = temp;
                drawPaths.forEach((item, i) => { if (item.el) item.el.dataset.pathIndex = i; });
                const next = targetElement.nextElementSibling;
                if (next && targetElement.parentElement) {
                    targetElement.parentElement.insertBefore(next, targetElement);
                }
                if (typeof redrawAll === 'function') redrawAll();
                if (typeof updateDrawHistory === 'function') updateDrawHistory();
                if (typeof renderLayers === 'function') renderLayers();
                return;
            }
        }
        if (!targetElement.dataset.layerUid) {
            targetElement.dataset.layerUid = 'layer_' + Math.random().toString(36).substr(2, 9);
        }
        if (typeof window.layerMoveUp === 'function') {
            window.layerMoveUp(targetElement.dataset.layerUid);
        } else {
            const next = targetElement.nextElementSibling;
            if (next && targetElement.parentElement) {
                targetElement.parentElement.insertBefore(next, targetElement);
            }
        }
        if (typeof renderLayers === 'function') renderLayers();
    });

    bindBtn('#acm-step-backward', () => {
        const sel3D = getSelected3DList();
        if (sel3D.length > 0 && window.ThreeDEngine && typeof window.ThreeDEngine.sendElementBackward === 'function') {
            window.ThreeDEngine.sendElementBackward();
        }
        if (targetElement && targetElement.classList && targetElement.classList.contains('tb-image-frame')) {
            const curZ = parseInt(targetElement.style.zIndex, 10) || 50;
            targetElement.style.zIndex = String(Math.max(20, curZ - 10));
        }
        if (targetElement.classList.contains('editable-draw') && typeof drawPaths !== 'undefined') {
            const idx = drawPaths.findIndex(p => p.el === targetElement || (p.id && targetElement.dataset && p.id === targetElement.dataset.pathId));
            if (idx > 0) {
                const temp = drawPaths[idx];
                drawPaths[idx] = drawPaths[idx - 1];
                drawPaths[idx - 1] = temp;
                drawPaths.forEach((item, i) => { if (item.el) item.el.dataset.pathIndex = i; });
                const prev = targetElement.previousElementSibling;
                if (prev && targetElement.parentElement) {
                    targetElement.parentElement.insertBefore(targetElement, prev);
                }
                if (typeof redrawAll === 'function') redrawAll();
                if (typeof updateDrawHistory === 'function') updateDrawHistory();
                if (typeof renderLayers === 'function') renderLayers();
                return;
            }
        }
        if (!targetElement.dataset.layerUid) {
            targetElement.dataset.layerUid = 'layer_' + Math.random().toString(36).substr(2, 9);
        }
        if (typeof window.layerMoveDown === 'function') {
            window.layerMoveDown(targetElement.dataset.layerUid);
        } else {
            const prev = targetElement.previousElementSibling;
            if (prev && targetElement.parentElement) {
                targetElement.parentElement.insertBefore(targetElement, prev);
            }
        }
        if (typeof renderLayers === 'function') renderLayers();
    });

    bindBtn('#acm-single-scale-up', () => {
        ensureActionSelection();
        if (window.multiSelectScale) window.multiSelectScale(1.15);
    });

    bindBtn('#acm-single-scale-down', () => {
        ensureActionSelection();
        if (window.multiSelectScale) window.multiSelectScale(0.85);
    });

    bindBtn('#acm-shape-settings', () => {
        if (typeof switchTab === 'function') switchTab('shapes');
        if (typeof window.loadShapeSettings === 'function') {
            window.loadShapeSettings(targetElement);
        }
    });

    bindBtn('#acm-callout-settings', () => {
        const wrap = (typeof getBadgeWrapper === 'function' ? getBadgeWrapper(targetElement) : null) || (targetElement.closest && targetElement.closest('.callout-wrap')) || targetElement;
        const innerEl = (wrap.querySelector && wrap.querySelector('.callout-item')) || wrap;
        if (typeof switchTab === 'function') switchTab('callout');
        if (typeof selectCalloutEl === 'function') selectCalloutEl(innerEl, true);
        const panel = document.getElementById('calloutSettingsPanel');
        if (panel) {
            panel.style.display = 'block';
            if (panel.tagName && panel.tagName.toLowerCase() === 'details') panel.open = true;
            const b = document.getElementById('calloutSettingsBody');
            if (b) b.style.display = 'block';
            panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    });

    bindBtn('#acm-edit', async () => {
        const svgEl = targetElement.querySelector ? targetElement.querySelector('svg:not(.dco-leader-svg)') : null;
        if (svgEl && svgEl.querySelector('text, tspan')) {
            if (typeof window.openSvgCalloutTextEditor === 'function') {
                window.openSvgCalloutTextEditor(targetElement, null);
                return;
            }
        }
        const textEl = targetElement.querySelector('.callout-text, .co-neon-text, .co-label, text, tspan, span, div') || targetElement;
        const curVal = textEl.innerText || textEl.textContent || '';
        let newT = null;
        if (window.AppDialog && typeof window.AppDialog.prompt === 'function') {
            newT = await window.AppDialog.prompt({
                title: 'Metni Düzenle',
                message: 'Yeni metni girin:',
                defaultValue: curVal,
                icon: 'fa-pen-to-square',
                confirmText: 'Güncelle',
                cancelText: 'Vazgeç'
            });
        } else {
            newT = prompt('Metni düzenleyin:', curVal);
        }
        if (newT !== null && newT !== undefined) {
            if (textEl.tagName && ['text', 'tspan'].includes(textEl.tagName.toLowerCase())) {
                textEl.textContent = newT;
            } else if (textEl !== targetElement) {
                textEl.innerText = newT;
                if (targetElement.classList && targetElement.classList.contains('co-neon-block')) {
                    targetElement.dataset.coLabel = newT;
                    const lt = document.getElementById('coLabelText');
                    if (lt) lt.value = newT;
                }
            } else {
                targetElement.innerText = newT;
            }
            if (typeof updateDrawHistory === 'function') updateDrawHistory();
            if (window.SaberEngine && typeof window.SaberEngine.updateTextSaberPositions === 'function') {
                window.SaberEngine.updateTextSaberPositions();
            }
        }
    });

    bindBtn('#acm-edit-details', () => {
        const el = window.selectedEl || document.querySelector('.el-selected');
        const acc = document.getElementById('accordionDetailsEdit');
        const set = document.getElementById('elSettings');
        if (el && acc) {
            if (typeof switchTab === 'function') switchTab('font');
            acc.style.display = 'block';
            acc.open = true;
            if (set) {
                set.style.display = 'block';
                set.open = false;
            }
            if (typeof acc.scrollIntoView === 'function') {
                acc.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
            setTimeout(() => {
                const firstField = acc.querySelector('input:not([type="hidden"]), textarea');
                if (firstField) {
                    firstField.focus();
                }
            }, 100);
            return;
        }

        if (typeof switchTab === 'function') switchTab('data');
        if (typeof window.toggleSmartSuggestions === 'function') {
            window.toggleSmartSuggestions(true);
        }
        setTimeout(() => {
            const firstField = document.querySelector('#dynamicFormContainer input:not([type="hidden"])') || 
                               document.querySelector('#customForm input:not([type="hidden"])') || 
                               document.getElementById('aiText') || 
                               document.getElementById('descInput') || 
                               document.getElementById('f_brut');
            if (firstField) {
                firstField.focus();
                if (typeof firstField.scrollIntoView === 'function') {
                    firstField.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }
        }, 120);
    });

    bindBtn('#acm-toggle-neon', () => {
        if (typeof window.toggleTextNeon === 'function') {
            window.toggleTextNeon(targetElement);
        }
    });

    const bindPos = (id, posName) => {
        bindBtn(id, () => {
            ensureActionSelection();
            menu.querySelectorAll('.acm-grid-btns .acm-grid-btn').forEach(b => b.classList.remove('active'));
            const activeBtn = menu.querySelector(id);
            if (activeBtn) activeBtn.classList.add('active');
            if (window.multiSelectPositionOnPage) window.multiSelectPositionOnPage(posName);
        });
    };

    bindPos('#acm-single-top-left', 'top-left');
    bindPos('#acm-single-top-center', 'top-center');
    bindPos('#acm-single-top-right', 'top-right');
    bindPos('#acm-single-middle-left', 'middle-left');
    bindPos('#acm-single-center', 'center');
    bindPos('#acm-single-middle-right', 'middle-right');
    bindPos('#acm-single-bottom-left', 'bottom-left');
    bindPos('#acm-single-bottom-center', 'bottom-center');
    bindPos('#acm-single-bottom-right', 'bottom-right');

    bindBtn('#acm-mirror-opposite', () => {
        if (window.MirrorAdapter && typeof window.MirrorAdapter.mirrorSelection === 'function') {
            window.MirrorAdapter.mirrorSelection({ axis: 'x' });
        }
    }, true);

    bindBtn('#acm-single-duplicate', () => {
        if (hasActiveMultiSelection() && typeof window.multiSelectDuplicate === 'function') {
            ensureActionSelection();
            window.multiSelectDuplicate();
            return;
        }
        targetElement = getCurrentTarget();
        if (targetElement.classList.contains('tb-image-frame')) {
            if (window.TemplateBuilder && typeof window.TemplateBuilder.duplicateFrame === 'function') {
                window.TemplateBuilder.duplicateFrame(targetElement);
            }
            return;
        }
        let cloned = null;
        if (targetElement.classList.contains('editable-draw') || (targetElement.closest && targetElement.closest('.editable-draw'))) {
            const drawEl = targetElement.classList.contains('editable-draw') ? targetElement : targetElement.closest('.editable-draw');
            if (typeof window.duplicateDrawPath === 'function') {
                cloned = window.duplicateDrawPath(drawEl, 30);
            }
        } else {
            window.selectedElements = [targetElement];
            if (window.multiSelectDuplicate) window.multiSelectDuplicate();
            cloned = window.selectedElements && window.selectedElements[0];
        }
        if (cloned) {
            targetElement = cloned;
        } else if (window.selectedEl) {
            targetElement = window.selectedEl;
        }
    });

    bindBtn('#acm-select-all', () => {
        if (typeof window.selectAllCanvasElements === 'function') {
            window.selectAllCanvasElements();
        }
    });
}
window.openObjectContextMenu = openObjectContextMenu;

// ==================== ŞABLON FOTOĞRAF PENCERESİ SAĞ TIK MENÜSÜ ====================
function openPhotoSlotContextMenu(panel, clientX, clientY) {
    if (!panel) return;
    const existing = document.getElementById('app-custom-context-menu');
    if (existing) existing.remove();

    const menu = document.createElement('div');
    menu.id = 'app-custom-context-menu';
    menu.className = 'app-context-menu';
    menu.innerHTML = `
        <div class="app-context-header" id="acm-drag-header">
            <span style="pointer-events:none;">Fotoğraf Alanı</span>
            <button class="acm-close-btn" id="acm-close-btn" title="Kapat">✕</button>
        </div>
        <button class="app-context-item" id="acm-slot-replace">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0ea5e9" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span>Fotoğrafı Değiştir</span>
        </button>
        <button class="app-context-item" id="acm-slot-reset-pos">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            <span>Konumu Sıfırla</span>
        </button>
    `;
    document.body.appendChild(menu);

    const mw = menu.offsetWidth || 190;
    const mh = menu.offsetHeight || 110;
    const px = Math.max(10, Math.min(window.innerWidth - mw - 10, (clientX || 100) + 8));
    const py = Math.max(10, Math.min(window.innerHeight - mh - 10, (clientY || 100) + 8));
    menu.style.left = px + 'px';
    menu.style.top = py + 'px';

    const closeMenu = () => {
        if (menu.parentElement) menu.remove();
        document.removeEventListener('pointerdown', onDocClick, true);
        document.removeEventListener('keydown', onKeyDown, true);
    };
    const onDocClick = (ev) => {
        if (menu._wasDraggedRecently) return;
        if (ev.target && (ev.target.closest('#app-custom-context-menu') || menu.contains(ev.target))) return;
        closeMenu();
    };
    const onKeyDown = (ev) => {
        if (ev.key === 'Escape') closeMenu();
    };
    setTimeout(() => {
        document.addEventListener('pointerdown', onDocClick, true);
        document.addEventListener('keydown', onKeyDown, true);
    }, 50);

    const dragHeader = menu.querySelector('#acm-drag-header');
    if (dragHeader && typeof window.makeFloatingPanelDraggable === 'function') {
        dragHeader.title = 'Sürüklemek için basılı tutun';
        window.makeFloatingPanelDraggable(menu, dragHeader);
    }

    const closeBtn = menu.querySelector('#acm-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', (ev) => { ev.stopPropagation(); closeMenu(); });

    const btnReplace = menu.querySelector('#acm-slot-replace');
    if (btnReplace) {
        btnReplace.addEventListener('click', (ev) => {
            ev.stopPropagation();
            closeMenu();
            if (panel.dataset && panel.dataset.slotIdx !== undefined && typeof window.changeCustomSlotPhoto === 'function') {
                window.changeCustomSlotPhoto(parseInt(panel.dataset.slotIdx, 10) || 0, true);
            } else if (typeof window.openPhotoSlotPicker === 'function') {
                window.openPhotoSlotPicker(panel);
            } else {
                const inp = document.getElementById('imageInput');
                if (inp) inp.click();
            }
        });
    }

    const btnReset = menu.querySelector('#acm-slot-reset-pos');
    if (btnReset) {
        btnReset.addEventListener('click', (ev) => {
            ev.stopPropagation();
            closeMenu();
            panel.dataset.zpScale = '1';
            panel.dataset.zpX = '0';
            panel.dataset.zpY = '0';
            delete panel.dataset.sX;
            delete panel.dataset.sY;
            if (typeof _applyPhotoTransform === 'function') _applyPhotoTransform(panel);
            if (typeof window.requestAutoSave === 'function') window.requestAutoSave();
        });
    }
}

// ==================== ÇOKLU SEÇİM SAĞ TIK & HİZALAMA MENÜSÜ ====================
function openMultiSelectContextMenu(clientX, clientY) {
    const count2D = (window.selectedElements && Array.isArray(window.selectedElements)) ? window.selectedElements.length : 0;
    const count3D = (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') ? window.ThreeDGrouping.getSelected3DElements().length : 0;
    const count = count2D + count3D;
    if (count < 2) return;

    const allFramesSelected = count3D === 0 && count2D >= 2 && window.selectedElements.every(el => el && el.classList && el.classList.contains('tb-image-frame'));

    // Varsa önceki açık menüyü kapat
    const existing = document.getElementById('app-custom-context-menu');
    if (existing) existing.remove();
    const menu = document.createElement('div');
    menu.id = 'app-custom-context-menu';
    menu.className = 'app-context-menu';

    let html = `
        <div class="app-context-header" id="acm-drag-header" title="Sürüklemek için basılı tutun">
            <span style="display:flex; align-items:center; gap:5px; pointer-events:none;">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#818cf8" stroke-width="2.2"><rect x="2" y="2" width="20" height="20" rx="3" stroke-dasharray="3 3"/><circle cx="8" cy="8" r="2"/><circle cx="16" cy="16" r="2"/></svg>
                Çoklu Seçim (${count} Öğe)
            </span>
            <button class="acm-close-btn" id="acm-close-btn" title="Kapat">✕</button>
        </div>

        <button class="app-context-item item-edit" id="acm-multi-open-settings" style="font-weight:700;">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
            <span>Düzenleme Paneli</span>
        </button>
        <div class="acm-divider"></div>

        <div class="acm-section-label">BOŞLUKLU SIRALA</div>
        
        <div style="padding: 2px 4px 6px 4px;">
            <div class="slider-group" style="margin-bottom:6px;">
                <label style="display:flex; justify-content:space-between; font-size:10px; margin-bottom:2px; font-family:'ClassicAmpersand', 'Space Grotesk', sans-serif; font-weight:600;">
                    <span>Boşluk</span>
                    <span id="acm-gap-display">${window.multiSelectGap || 14}px</span>
                </label>
                <input type="range" id="acm-gap-slider" min="0" max="100" value="${window.multiSelectGap || 14}" oninput="window.setMultiSelectGap(this.value, false)" onchange="window.setMultiSelectGap(this.value, true)" style="width:100%; height:5px; accent-color:#94a3b8; cursor:pointer;">
            </div>
            <div style="display:flex; gap:4px;">
                <button class="app-context-item" id="acm-stack-v" style="flex:1; justify-content:center;">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
                    <span>Alt Alta Diz</span>
                </button>
                <button class="app-context-item" id="acm-stack-h" style="flex:1; justify-content:center;">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="6" y1="3" x2="6" y2="21"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="18" y1="3" x2="18" y2="21"/></svg>
                    <span>Yan Yana Diz</span>
                </button>
            </div>
        </div>

        <div class="acm-section-label">BİRBİRİNE GÖRE HİZALA</div>
        <div class="acm-grid-btns">
            <button class="acm-grid-btn" id="acm-align-left" title="Sola Hizala">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="2" x2="4" y2="22"/><rect x="8" y="5" width="12" height="4" rx="1"/><rect x="8" y="15" width="8" height="4" rx="1"/></svg>
                <span>Sola</span>
            </button>
            <button class="acm-grid-btn" id="acm-align-center" title="Yatay Ortala">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="2" x2="12" y2="22"/><rect x="5" y="5" width="14" height="4" rx="1"/><rect x="7" y="15" width="10" height="4" rx="1"/></svg>
                <span>Ortala</span>
            </button>
            <button class="acm-grid-btn" id="acm-align-right" title="Sağa Hizala">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="20" y1="2" x2="20" y2="22"/><rect x="4" y="5" width="12" height="4" rx="1"/><rect x="8" y="15" width="8" height="4" rx="1"/></svg>
                <span>Sağa</span>
            </button>
            <button class="acm-grid-btn" id="acm-align-top" title="Üste Hizala">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="2" y1="4" x2="22" y2="4"/><rect x="5" y="8" width="4" height="12" rx="1"/><rect x="15" y="8" width="4" height="8" rx="1"/></svg>
                <span>Üste</span>
            </button>
            <button class="acm-grid-btn" id="acm-align-middle" title="Dikey Ortala">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="2" y1="12" x2="22" y2="12"/><rect x="5" y="5" width="4" height="14" rx="1"/><rect x="15" y="7" width="4" height="10" rx="1"/></svg>
                <span>Dikey</span>
            </button>
            <button class="acm-grid-btn" id="acm-align-bottom" title="Alta Hizala">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="2" y1="20" x2="22" y2="20"/><rect x="5" y="4" width="4" height="12" rx="1"/><rect x="15" y="8" width="4" height="8" rx="1"/></svg>
                <span>Alta</span>
            </button>
        </div>

        <div class="acm-section-label">SAYFADA 9 YÖN KONUMLANDIRMA</div>
        <div class="acm-grid-btns">
            <button class="acm-grid-btn" id="acm-pos-top-left" title="Sol Üst"><span>↖ Sol Üst</span></button>
            <button class="acm-grid-btn" id="acm-pos-top-center" title="Üst Orta"><span>⬆ Üst Orta</span></button>
            <button class="acm-grid-btn" id="acm-pos-top-right" title="Sağ Üst"><span>↗ Sağ Üst</span></button>
            <button class="acm-grid-btn" id="acm-pos-middle-left" title="Orta Sol"><span>⬅ Orta Sol</span></button>
            <button class="acm-grid-btn" id="acm-pos-center" title="Sayfa Merkezi"><span>Merkez</span></button>
            <button class="acm-grid-btn" id="acm-pos-middle-right" title="Orta Sağ"><span>➡ Orta Sağ</span></button>
            <button class="acm-grid-btn" id="acm-pos-bottom-left" title="Sol Alt"><span>↙ Sol Alt</span></button>
            <button class="acm-grid-btn" id="acm-pos-bottom-center" title="Alt Orta"><span>⬇ Alt Orta</span></button>
            <button class="acm-grid-btn" id="acm-pos-bottom-right" title="Sağ Alt"><span>↘ Sağ Alt</span></button>
        </div>

        <div class="acm-section-label">SAYFADA ORTALA & ARALIKLARI EŞİTLE</div>
        <button class="app-context-item" id="acm-page-center-h" title="Sayfada yatay ortala">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><circle cx="12" cy="12" r="9"/><line x1="12" y1="3" x2="12" y2="21"/></svg>
            <span>Yatay Ortala</span>
        </button>
        <button class="app-context-item" id="acm-page-center-v" title="Sayfada dikey ortala">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/></svg>
            <span>Dikey Ortala</span>
        </button>
        <button class="app-context-item" id="acm-distribute-v" title="Dikey aralıkları eşitle">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2"><line x1="3" y1="4" x2="21" y2="4"/><line x1="3" y1="20" x2="21" y2="20"/><rect x="7" y="9" width="10" height="6" rx="1"/></svg>
            <span>Dikey Eşitle</span>
        </button>
        <button class="app-context-item" id="acm-distribute-h" title="Yatay aralıkları eşitle">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2"><line x1="4" y1="3" x2="4" y2="21"/><line x1="20" y1="3" x2="20" y2="21"/><rect x="9" y="7" width="6" height="10" rx="1"/></svg>
            <span>Yatay Eşitle</span>
        </button>

        <div style="height: 1px; background: rgba(255,255,255,0.06); margin: 3px 0;"></div>

        <div class="acm-section-label">TOPLU İŞLEMLER</div>
        <button class="app-context-item" id="acm-multi-group">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/><path d="M7 11v6h6"/></svg>
            <span>Grup Yap</span>
        </button>
        <button class="app-context-item" id="acm-multi-ungroup">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><path d="M10 10l4 4"/></svg>
            <span>Grubu Boz</span>
        </button>
        <button class="app-context-item" id="acm-multi-convert-polygon">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2"><polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2"></polygon></svg>
            <span>Çokgene Çevir</span>
        </button>
        ${count2D >= 2 ? `
        <button class="app-context-item" id="acm-multi-to-3d-gizmo">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2"><path d="M12 2v20M2 12h20M12 2l3 3M12 2L9 5M22 12l-3-3M22 12l-3 3"/></svg>
            <span>3D Gizmo</span>
        </button>
        <button class="app-context-item" id="acm-multi-to-3d">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
            <span>3D'ye Dönüştür</span>
        </button>` : ''}
        <button class="app-context-item item-front" id="acm-multi-front">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#00d2ff" stroke-width="2"><polyline points="17 11 12 6 7 11"/><polyline points="17 18 12 13 7 18"/></svg>
            <span>En Öne Getir</span>
        </button>
        <button class="app-context-item item-back" id="acm-multi-back">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><polyline points="7 13 12 18 17 13"/><polyline points="7 6 12 11 17 6"/></svg>
            <span>En Arkaya Gönder</span>
        </button>
        <button class="app-context-item" id="acm-multi-rot-cw">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
            <span>Toplu Döndür</span>
        </button>
        <button class="app-context-item" id="acm-multi-scale-up">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
            <span>Toplu Büyüt</span>
        </button>
        <button class="app-context-item" id="acm-multi-scale-down">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
            <span>Toplu Küçült</span>
        </button>
        <button class="app-context-item item-lock" id="acm-multi-lock">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
            <span>${(count2D > 0 && Array.isArray(window.selectedElements) && window.selectedElements.some(el => el && (!el.dataset || el.dataset.locked !== 'true'))) || count2D === 0 ? 'Kilitle' : 'Kilidi Aç'}</span>
        </button>
        <button class="app-context-item" id="acm-multi-mirror-opposite">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2"><path d="M12 3v18"/><path d="M8 7l-5 5 5 5"/><path d="M16 7l5 5-5 5"/></svg>
            <span>Karşıya Aynala</span>
        </button>
        <button class="app-context-item" id="acm-multi-duplicate">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#818cf8" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            <span>Toplu Çoğalt</span>
        </button>
        <button class="app-context-item item-delete" id="acm-multi-delete">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            <span>Toplu Sil</span>
        </button>
    `;

    if (allFramesSelected) {
        html += `
        <div class="acm-divider"></div>
        <div class="acm-section-label">ÇERÇEVE İŞLEMLERİ</div>
        <button class="app-context-item" id="acm-multi-frame-blend">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a855f7" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 14h18"/></svg>
            <span>Degrade Geçiş</span>
        </button>
        <button class="app-context-item" id="acm-multi-frame-gizmo">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2"><path d="M12 2v20M2 12h20"/></svg>
            <span>3D Gizmo</span>
        </button>
        <button class="app-context-item" id="acm-multi-frame-iso">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/></svg>
            <span>3D İzometrik</span>
        </button>
        <button class="app-context-item" id="acm-multi-frame-reset3d">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3 3 3 8 8 8"/></svg>
            <span>3D Sıfırla</span>
        </button>
        `;
    }

    menu.innerHTML = html;
    document.body.appendChild(menu);

    const menuWidth = 195;
    const menuHeight = menu.offsetHeight || 420;

    let posX = (typeof clientX === 'number' && clientX > 0) ? clientX : 100;
    let posY = (typeof clientY === 'number' && clientY > 0) ? clientY : 100;

    if (posX + menuWidth > window.innerWidth - 10) posX = window.innerWidth - menuWidth - 10;
    if (posY + menuHeight > window.innerHeight - 10) posY = window.innerHeight - menuHeight - 10;
    if (posX < 10) posX = 10;
    if (posY < 10) posY = 10;

    menu.style.left = posX + 'px';
    menu.style.top = posY + 'px';

    const closeMenu = () => {
        if (menu.parentElement) menu.remove();
        document.removeEventListener('pointerdown', onDocClick, true);
        document.removeEventListener('keydown', onKeyDown, true);
    };

    const onDocClick = (e) => {
        if (menu._wasDraggedRecently) return;
        if (e.target && (e.target.closest('#app-custom-context-menu') || menu.contains(e.target))) return;
        closeMenu();
    };
    const onKeyDown = (e) => {
        if (e.key === 'Escape') closeMenu();
    };

    setTimeout(() => {
        document.addEventListener('pointerdown', onDocClick, true);
        document.addEventListener('keydown', onKeyDown, true);
    }, 50);

    // Draggable header (Serbest)
    const header = menu.querySelector('#acm-drag-header');
    if (header && typeof window.makeFloatingPanelDraggable === 'function') {
        window.makeFloatingPanelDraggable(menu, header);
    }

    const closeBtn = menu.querySelector('#acm-close-btn');
    if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeMenu();
        });
    }

    // Attach actions
    const bindBtn = (id, fn, autoClose = false) => {
        const btn = menu.querySelector(id);
        if (btn) {
            const trigger = (e) => {
                if (e) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                if (autoClose) {
                    closeMenu();
                }
                setTimeout(() => {
                    try {
                        fn(e);
                    } catch (err) {
                        console.error('Context menu action error for ' + id + ':', err);
                    }
                }, 10);
            };
            btn.addEventListener('click', trigger);
        }
    };

    // 🌟 EN ÜST KISAYOL: DÜZENLEME PANELİ
    bindBtn('#acm-multi-open-settings', () => {
        if (typeof window.openSelectedElementSettings === 'function') {
            window.openSelectedElementSettings((window.selectedElements && window.selectedElements[0]) || window.selectedEl);
        }
    });

    bindBtn('#acm-stack-v', () => { if (window.multiSelectStack) window.multiSelectStack('vertical'); });
    bindBtn('#acm-stack-h', () => { if (window.multiSelectStack) window.multiSelectStack('horizontal'); });

    bindBtn('#acm-align-left', () => { if (window.multiSelectAlign) window.multiSelectAlign('left'); });
    bindBtn('#acm-align-center', () => { if (window.multiSelectAlign) window.multiSelectAlign('center'); });
    bindBtn('#acm-align-right', () => { if (window.multiSelectAlign) window.multiSelectAlign('right'); });
    bindBtn('#acm-align-top', () => { if (window.multiSelectAlign) window.multiSelectAlign('top'); });
    bindBtn('#acm-align-middle', () => { if (window.multiSelectAlign) window.multiSelectAlign('middle'); });
    bindBtn('#acm-align-bottom', () => { if (window.multiSelectAlign) window.multiSelectAlign('bottom'); });

    bindBtn('#acm-pos-top-left', () => { if (window.multiSelectPositionOnPage) window.multiSelectPositionOnPage('top-left'); });
    bindBtn('#acm-pos-top-center', () => { if (window.multiSelectPositionOnPage) window.multiSelectPositionOnPage('top-center'); });
    bindBtn('#acm-pos-top-right', () => { if (window.multiSelectPositionOnPage) window.multiSelectPositionOnPage('top-right'); });
    bindBtn('#acm-pos-middle-left', () => { if (window.multiSelectPositionOnPage) window.multiSelectPositionOnPage('middle-left'); });
    bindBtn('#acm-pos-center', () => { if (window.multiSelectPositionOnPage) window.multiSelectPositionOnPage('center'); });
    bindBtn('#acm-pos-middle-right', () => { if (window.multiSelectPositionOnPage) window.multiSelectPositionOnPage('middle-right'); });
    bindBtn('#acm-pos-bottom-left', () => { if (window.multiSelectPositionOnPage) window.multiSelectPositionOnPage('bottom-left'); });
    bindBtn('#acm-pos-bottom-center', () => { if (window.multiSelectPositionOnPage) window.multiSelectPositionOnPage('bottom-center'); });
    bindBtn('#acm-pos-bottom-right', () => { if (window.multiSelectPositionOnPage) window.multiSelectPositionOnPage('bottom-right'); });

    bindBtn('#acm-page-center-h', () => { if (window.multiSelectCenterOnPage) window.multiSelectCenterOnPage('horizontal'); });
    bindBtn('#acm-page-center-v', () => { if (window.multiSelectCenterOnPage) window.multiSelectCenterOnPage('vertical'); });

    bindBtn('#acm-distribute-v', () => { if (window.multiSelectDistribute) window.multiSelectDistribute('vertical'); });
    bindBtn('#acm-distribute-h', () => { if (window.multiSelectDistribute) window.multiSelectDistribute('horizontal'); });

    bindBtn('#acm-multi-group', () => { if (window.groupSelected) window.groupSelected(); });
    bindBtn('#acm-multi-ungroup', () => { if (window.ungroupSelected) window.ungroupSelected(); });
    bindBtn('#acm-multi-convert-polygon', () => { if (window.createPolygonFromSelectedLines) window.createPolygonFromSelectedLines(); });
    bindBtn('#acm-multi-to-3d-gizmo', () => {
        if (window.ThreeDEngine && typeof window.ThreeDEngine.convert2DBadgeTo3D === 'function' && Array.isArray(window.selectedElements) && window.selectedElements.length > 0) {
            window.ThreeDEngine.convert2DBadgeTo3D(window.selectedElements.slice(), { flat3D: true, depth: 0, forceGizmo: true, showPanel: false });
        }
    }, true);
    bindBtn('#acm-multi-to-3d', () => {
        if (window.ThreeDEngine && typeof window.ThreeDEngine.convert2DBadgeTo3D === 'function' && Array.isArray(window.selectedElements) && window.selectedElements.length > 0) {
            window.ThreeDEngine.convert2DBadgeTo3D(window.selectedElements.slice());
        }
    }, true);
    bindBtn('#acm-multi-front', () => { if (window.multiSelectBringToFront) window.multiSelectBringToFront(); });
    bindBtn('#acm-multi-back', () => { if (window.multiSelectSendToBack) window.multiSelectSendToBack(); });
    bindBtn('#acm-multi-rot-cw', () => { if (window.multiSelectRotate) window.multiSelectRotate(90); });
    bindBtn('#acm-multi-scale-up', () => { if (window.multiSelectScale) window.multiSelectScale(1.15); });
    bindBtn('#acm-multi-scale-down', () => { if (window.multiSelectScale) window.multiSelectScale(0.85); });
    bindBtn('#acm-multi-lock', () => { if (window.multiSelectToggleLock) window.multiSelectToggleLock(); });
    bindBtn('#acm-multi-mirror-opposite', () => {
        if (window.MirrorAdapter && typeof window.MirrorAdapter.mirrorSelection === 'function') {
            window.MirrorAdapter.mirrorSelection({ axis: 'x' });
        }
    }, true);
    bindBtn('#acm-multi-duplicate', () => { if (window.multiSelectDuplicate) window.multiSelectDuplicate(); });
    bindBtn('#acm-multi-delete', () => { if (window.multiSelectDelete) window.multiSelectDelete(); }, true);

    if (allFramesSelected) {
        bindBtn('#acm-multi-frame-blend', () => {
            if (window.TemplateBuilder && typeof window.TemplateBuilder.toggleSelectedFrameBlend === 'function') {
                window.TemplateBuilder.toggleSelectedFrameBlend();
            }
        });
        bindBtn('#acm-multi-frame-gizmo', () => {
            if (window.Template3DFrame && typeof window.Template3DFrame.toggleGizmo === 'function') {
                window.Template3DFrame.toggleGizmo();
            }
        }, true);
        bindBtn('#acm-multi-frame-iso', () => {
            if (window.Template3DFrame && typeof window.Template3DFrame.applyPreset === 'function') {
                window.Template3DFrame.applyPreset('isoLeft');
            }
        });
        bindBtn('#acm-multi-frame-reset3d', () => {
            if (window.Template3DFrame && typeof window.Template3DFrame.reset3DTransform === 'function') {
                window.Template3DFrame.reset3DTransform();
            }
        });
    }
}

// 🌟 Rozetler veya İkonlar kütüphanesindeki bir öğeye sağ tıklandığında açılan 3D Hızlı Seçenek Menüsü
function openLibraryItem3DContextMenu(libItem, clientX, clientY) {
    if (!libItem) return;

    const prevLibMenu = document.getElementById('app-lib-context-menu');
    if (prevLibMenu) prevLibMenu.remove();
    const prevAcm = document.getElementById('app-custom-context-menu');
    if (prevAcm) prevAcm.remove();

    const isIcon = libItem.classList.contains('pool-icon-item') || 
                   (libItem.closest && libItem.closest('#tab-icons')) || 
                   (libItem.closest && libItem.closest('#otherCalloutsGrid')) ||
                   libItem.classList.contains('other-callout-card');
    const typeLabel = isIcon ? 'İkon' : 'Rozet';

    const menu = document.createElement('div');
    menu.id = 'app-lib-context-menu';
    menu.className = 'app-context-menu';

    menu.innerHTML = `
        <div class="app-context-header">
            <span style="display:flex; align-items:center; gap:5px; pointer-events:none;">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" style="opacity:0.6;"><circle cx="9" cy="6" r="2"></circle><circle cx="15" cy="6" r="2"></circle><circle cx="9" cy="12" r="2"></circle><circle cx="15" cy="12" r="2"></circle><circle cx="9" cy="18" r="2"></circle><circle cx="15" cy="18" r="2"></circle></svg>
                ${typeLabel} Seçenekleri
            </span>
            <button class="acm-close-btn" id="lib-acm-close" title="Kapat">✕</button>
        </div>
        <button class="app-context-item item-3d" id="lib-convert-3d">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
            <span>3D'ye Dönüştür</span>
        </button>
        <button class="app-context-item" id="lib-add-2d">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
            <span>2D Olarak Ekle</span>
        </button>
    `;

    document.body.appendChild(menu);

    let posX = clientX || 200;
    let posY = clientY || 200;
    if (posX + 230 > window.innerWidth) posX = window.innerWidth - 240;
    if (posY + 130 > window.innerHeight) posY = window.innerHeight - 140;

    menu.style.position = 'fixed';
    menu.style.left = Math.max(10, posX) + 'px';
    menu.style.top = Math.max(10, posY) + 'px';
    menu.style.zIndex = '999999';

    const closeLibMenu = () => { if (menu.parentNode) menu.remove(); };
    menu.querySelector('#lib-acm-close').onclick = closeLibMenu;

    const libHeader = menu.querySelector('.app-context-header');
    if (libHeader && typeof window.makeFloatingPanelDraggable === 'function') {
        libHeader.title = 'Sürüklemek için basılı tutun';
        window.makeFloatingPanelDraggable(menu, libHeader);
    }

    menu.querySelector('#lib-convert-3d').onclick = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        closeLibMenu();

        // Kütüphane öğesi meta verilerini topla (Konum Pini, Ok, İkon veya Rozet tipi)
        const itemName = (libItem.textContent || '').trim();
        const headerEl = libItem.closest('.accordion-item')?.querySelector('.accordion-header') || 
                         libItem.closest('[data-cat]') || 
                         libItem.closest('.tab-pane');
        const catTitle = (headerEl ? headerEl.textContent : '').toLowerCase();
        const svgEl = libItem.querySelector('svg');
        let rawSvg = svgEl ? svgEl.outerHTML : '';

        const iconI = libItem.querySelector('i');
        const iconClass = iconI ? iconI.className : '';
        const isNeon = !!(iconClass && (iconClass.includes('fa-') || iconClass.includes('fas')));
        let neonSvg = null;
        if (isNeon && typeof window.getNeonIconSvg === 'function') {
            neonSvg = window.getNeonIconSvg(iconClass, '#93c5fd');
        }

        const isPin = catTitle.includes('konum') || catTitle.includes('pin') || 
                      itemName.toLowerCase().includes('pin') || itemName.toLowerCase().includes('konum') ||
                      (rawSvg && (rawSvg.includes('190') && rawSvg.includes('80')));
        const isArrow = catTitle.includes('ok') || catTitle.includes('arrow') || 
                        itemName.toLowerCase().includes('ok') || itemName.toLowerCase().includes('arrow');

        const lines = itemName.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        const mainText = lines[0] || itemName;
        const subText = lines.slice(1).join(' ') || '';

        const meta = {
            itemName: itemName,
            name: itemName,
            catTitle: catTitle,
            isPin: isPin,
            isArrow: isArrow,
            isIcon: isIcon,
            shapeMode: (isIcon && !isPin && !isArrow && !isNeon) ? 'silhouette' : undefined,
            rawSvg: rawSvg || neonSvg,
            svg: rawSvg || neonSvg,
            elementType: isNeon ? 'badge_card' : undefined,
            selectedIconId: neonSvg || undefined,
            text: isNeon ? mainText : undefined,
            subtext: isNeon ? subText : undefined,
            badgeSubtext: isNeon ? subText : undefined,
            badgeBgColor: isNeon ? '#0d1b2e' : undefined,
            frontColor: isNeon ? '#93c5fd' : (isIcon ? '#f8fafc' : undefined),
            sideColor: isNeon ? '#1e3a8a' : (isIcon ? '#0284c7' : undefined)
        };

        if (window.ThreeDEngine && typeof window.ThreeDEngine.add3DElementFromData === 'function') {
            window.ThreeDEngine.add3DElementFromData(meta);
            return;
        }

        // Fallback:
        libItem.click();
        setTimeout(() => {
            const added = (typeof window.selectedCalloutEl !== 'undefined' && window.selectedCalloutEl) ||
                          (typeof selectedCalloutEl !== 'undefined' && selectedCalloutEl) ||
                          (typeof window.selectedEl !== 'undefined' && window.selectedEl) ||
                          document.querySelector('#canvas-container .callout-wrap:last-child, #workArea .callout-wrap:last-child, #ui-layer .added-icon:last-child, #canvas-container .draggable:last-child');
            if (added && window.ThreeDEngine && typeof window.ThreeDEngine.convert2DBadgeTo3D === 'function') {
                window.ThreeDEngine.convert2DBadgeTo3D(added, meta);
            }
        }, 40);
    };

    menu.querySelector('#lib-add-2d').onclick = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        closeLibMenu();
        window._tempForce2D = true;
        try {
            libItem.click();
        } finally {
            setTimeout(() => { window._tempForce2D = false; }, 100);
        }
    };

    setTimeout(() => {
        const closeOnOut = (ev) => {
            if (!menu.contains(ev.target)) {
                closeLibMenu();
                document.removeEventListener('pointerdown', closeOnOut);
            }
        };
        document.addEventListener('pointerdown', closeOnOut);
    }, 50);
}

// 1. PC: Mouse Sağ Tık (Context Menu)
document.addEventListener('contextmenu', function(e) {
    // 🌟 Rozetler veya İkonlar kütüphanesindeki bir öğeye sağ tıklandıysa: 3D Seçenek Menüsü Aç!
    const libBadgeOrIcon = e.target.closest && e.target.closest(
        '.callout-svg-btn, #calloutAccordion .accordion-body > div, .other-callout-card, ' +
        '.pool-icon-item, #lucideSearchResults > div, #iconCategoryList .cat-body > div, #iconPool > div, .cvi-grid-item'
    );
    if (libBadgeOrIcon) {
        e.preventDefault();
        e.stopPropagation();
        openLibraryItem3DContextMenu(libBadgeOrIcon, e.clientX, e.clientY);
        return;
    }

    // Yan paneller, butonlar ve form inputlarında default menüyü koru
    if (e.target.closest && e.target.closest('input, button, select, textarea, .panel, .mobile-panel')) {
        return;
    }

    // 🎯 1. ÖNCELİK: Tuval üzerindeki 2D Öğeler (Callout, İkon, Metin, Çizim vb.)
    // Doğrudan tuvaldeki bir 2D öğeye veya tutamaçlarına sağ tıklandıysa, 2D sağ tık menüsünü aç!
    let callout = e.target.closest && e.target.closest('.callout-wrap, .callout-item, .co-neon-block, .canvas-icon, .draggable, .added-icon, .cvi-item, .editable-draw, .canvas-el, .cvi-badge-box, [data-layer-uid], .editable-text, .custom-text-el, .custom-text-box, .tb-image-frame, .kolaj-cerceve:not(.kolaj-foto)');
    if (!callout && window.selectedEl && (window.selectedEl === e.target || window.selectedEl.contains(e.target))) {
        callout = window.selectedEl;
    }
    if (!callout && window.selectedElements && window.selectedElements.length === 1 && (window.selectedElements[0] === e.target || window.selectedElements[0].contains(e.target))) {
        callout = window.selectedElements[0];
    }

    // Çoklu seçim varken sağ tıklandıysa: Yalnızca seçili ögelerden birine sağ tıklandıysa çoklu seçim menüsünü aç
    const count2DNow = (window.selectedElements && Array.isArray(window.selectedElements)) ? window.selectedElements.length : 0;
    const count3DNow = (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function') ? window.ThreeDGrouping.getSelected3DElements().length : 0;
    const isMultiSelectionActive = (count2DNow + count3DNow) > 1;

    if (count2DNow > 1) {
        const clickedEl = callout || (e.target.closest && e.target.closest('.callout-item, .callout-wrap, .co-neon-block, .canvas-icon, .draggable, .added-icon, .cvi-item, .editable-draw, .canvas-el, .cvi-badge-box, [data-layer-uid], .editable-text, .custom-text-el, .custom-text-box, .tb-image-frame'));
        const isOneOfSelected = (clickedEl && window.selectedElements.some(sel => sel === clickedEl || sel.contains(clickedEl) || clickedEl.contains(sel))) ||
                                window.selectedElements.some(sel => sel.contains(e.target));
        if (isOneOfSelected) {
            e.preventDefault();
            openMultiSelectContextMenu(e.clientX, e.clientY);
            return;
        }
    }

    if (callout) {
        // En üst seviyedeki taşınabilir ana kapsayıcıyı al
        const topEl = callout.closest('.callout-wrap, .draggable, .canvas-el, .added-icon, [data-layer-uid], .editable-draw, .canva-el, .cvi-item, [data-path-id], [data-path-index], .editable-text, .tb-image-frame, .kolaj-cerceve') || callout;
        callout = topEl;
        e.preventDefault();
        const isFrame = callout.classList.contains('tb-image-frame') || (callout.closest && callout.closest('.tb-image-frame'));
        const isCalloutInSelected = Array.isArray(window.selectedElements) && window.selectedElements.some(sel => sel === callout || (sel && sel.contains && sel.contains(callout)));
        if (isFrame) {
            const frame = callout.classList.contains('tb-image-frame') ? callout : callout.closest('.tb-image-frame');
            if (isMultiSelectionActive && isCalloutInSelected) {
                if (window.TemplateBuilder) {
                    window.TemplateBuilder.selectedFrame = frame;
                    if (typeof window.TemplateBuilder.syncSettingsPanelWithFrame === 'function') {
                        window.TemplateBuilder.syncSettingsPanelWithFrame(frame);
                    }
                }
            } else if (window.TemplateBuilder && typeof window.TemplateBuilder.selectFrame === 'function') {
                window.TemplateBuilder.selectFrame(frame);
            }
        } else if (!(isMultiSelectionActive && isCalloutInSelected) && typeof selectElement === 'function') {
            selectElement(callout, false, true, false);
        }
        const isText = !isFrame && ((callout.classList.contains('callout-item') && !callout.classList.contains('callout-wrap')) || callout.classList.contains('editable-text') || callout.classList.contains('canvas-el') || callout.classList.contains('custom-text-el'));
        openObjectContextMenu(callout, isText, e.clientX, e.clientY);
        return;
    }

    // 🎯 2. ÖNCELİK: 3D Stüdyo açıkken ve doğrudan bir 3D öğeye veya gizmo tutamacına tıklandıysa 3D Menüsünü Aç
    if (window.ThreeDEngine && typeof window.ThreeDEngine.isActive === 'function' && window.ThreeDEngine.isActive()) {
        // Çoklu 3D seçim varken sağ tıklandıysa
        if (window.ThreeDGrouping && typeof window.ThreeDGrouping.getSelected3DElements === 'function' && window.ThreeDGrouping.getSelected3DElements().length > 1) {
            e.preventDefault();
            e.stopPropagation();
            window.ThreeDGrouping.openMulti3DContextMenu(e.clientX, e.clientY);
            return;
        }

        const hitEl = (typeof window.ThreeDEngine.checkHit === 'function') ? window.ThreeDEngine.checkHit(e.clientX, e.clientY) : null;
        const isGizmo = e.target.closest && e.target.closest('.three-d-gizmo-tip, .three-d-gizmo-dot, .three-d-gizmo-sun, .three-d-gizmo-hit-line, .three-d-gizmo-arc, .three-d-pin-node');
        if (hitEl || isGizmo) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof window.ThreeDEngine.openContextMenu === 'function') {
                const activeEl = hitEl || (typeof window.ThreeDEngine.getActiveElement === 'function' ? window.ThreeDEngine.getActiveElement() : null);
                if (activeEl) {
                    if (typeof window.ThreeDEngine.setActiveElement === 'function') {
                        window.ThreeDEngine.setActiveElement(activeEl.id);
                    } else if (typeof window.ThreeDEngine.selectElement === 'function') {
                        window.ThreeDEngine.selectElement(activeEl.id);
                    }
                    window.ThreeDEngine.openContextMenu(activeEl, e.clientX, e.clientY);
                }
            }
            return;
        }
    }

    const photoPanel = e.target.closest && e.target.closest('#canva-render-layer .photo-panel');
    if (photoPanel) {
        e.preventDefault();
        openPhotoSlotContextMenu(photoPanel, e.clientX, e.clientY);
        return;
    }

    if (e.target.closest('#canvas-container, #workArea, #ui-layer, .main-canvas, #draw-canvas, #canva-render-layer, #photo-layer, #three-d-layer')) {
        // Tuval zeminine sağ tıklandığında varsayılan tarayıcı context menüsünü engelle
        e.preventDefault();
    }
});

// 2. Mobil: Uzun Basma (Long Press) Sensörü
let longPressTimer;
let touchStartX, touchStartY;
const LONG_PRESS_DURATION = 500;

document.addEventListener('touchstart', function(e) {
    // Tutamaçlara veya butonlara basıldığında uzun basma menüsünü tetikleme
    if (e.target.closest && e.target.closest(
        '.callout-controls, .callout-resizer, .callout-rotator, .text-handle, .text-resize-handle, ' +
        '.text-rotate-handle, .text-delete-handle, .text-lock-handle, .draw-handle, .vertex-handle, .cbtn-del, input, button, select, textarea, .panel, .mobile-panel'
    )) {
        return;
    }
    const callout = e.target.closest('.callout-item, .callout-wrap, .co-neon-block, .canvas-icon, .draggable, .editable-draw');
    if (callout && e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        
        longPressTimer = setTimeout(() => {
            // Eğer hala aynı elementteyse
            const isText = callout.classList.contains('callout-item') && !callout.classList.contains('callout-wrap');
            // Haptic feedback (titreşim)
            if (navigator.vibrate) navigator.vibrate(50);
            
            if (typeof window.isMobileDevice === 'function' && window.isMobileDevice()) {
                window.isLongPressOpen = true;
                const isCallout = callout.classList.contains('callout-wrap') || callout.classList.contains('co-neon-block') || callout.classList.contains('callout-item');
                if (isCallout) {
                    const innerEl = callout.classList.contains('callout-wrap') ? callout.querySelector('.callout-svg-container, .callout-item') || callout : callout;
                    if (typeof selectCalloutEl === 'function') selectCalloutEl(innerEl, true);
                } else {
                    if (typeof selectElement === 'function') selectElement(callout, false, true);
                }
                if (typeof switchTab === 'function') switchTab(isCallout ? 'callout' : (callout.classList.contains('editable-draw') ? 'draw' : 'element'));
            } else {
                openObjectContextMenu(callout, isText);
            }
        }, LONG_PRESS_DURATION);
    }
}, { passive: true, capture: true });

document.addEventListener('touchmove', function(e) {
    if (longPressTimer) {
        const dx = Math.abs(e.touches[0].clientX - touchStartX);
        const dy = Math.abs(e.touches[0].clientY - touchStartY);
        // Eğer parmak 10 pikselden fazla kayarsa, uzun basmayı iptal et
        if (dx > 10 || dy > 10) {
            clearTimeout(longPressTimer);
            longPressTimer = null;
        }
    }
}, { passive: true, capture: true });

document.addEventListener('touchend', function(e) {
    if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
    }
}, { passive: true, capture: true });

// 3. Çift Tıklama (Double Click) ile Element Sekmesi & Hızlı Düzenleme
document.addEventListener('dblclick', function(e) {
    // Eğer kolaj fotoğraf penceresi ise varsayılan konuma sıfırla
    const kolajFoto = e.target.closest && e.target.closest('.kolaj-foto');
    if (kolajFoto) {
        if (typeof window._kolajFotoSifirla === 'function') {
            e.stopPropagation();
            e.preventDefault();
            window._kolajFotoSifirla(kolajFoto);
            return;
        }
    }

    // Kolaj şablonundaki metin ve çerçeveleri tpl_kolaj/kolaj.js yönetir
    if (e.target.closest && e.target.closest('#kolaj-wrapper')) {
        return;
    }

    // Eğer şablon görsel çerçevesi ise dblclick olayını template-builder yönetir (pan/crop veya dosya yükleme)
    if (e.target.closest && e.target.closest('.tb-image-frame')) {
        return;
    }

    const target = e.target.closest('.callout-wrap, .callout-item, .co-neon-block, .added-icon, .svg-icon, .icon-wrapper, .canvas-el, .draggable, .editable-text, .shape-el, .editable-draw, .kolaj-cerceve:not(.kolaj-foto)');
    if (target) {
        // Eğer öge açıkça 3D canvas içindeyse veya 3D nesne ise 3D modalı aç
        if (target.dataset.threeD === 'true' || target.closest('#threeDCanvas')) {
            if (typeof window.openQuickEdit3DModal === 'function') {
                e.stopPropagation();
                e.preventDefault();
                window.openQuickEdit3DModal(target, e.clientX, e.clientY);
                return;
            }
        }

        // 2D öğeler: Doğrudan tuvalde düzenlemeyi ve seçimi başlat (SOL PANELİ ASLA BOZMA!)
        e.stopPropagation();

        // SVG rozet veya metinli SVG ikonu ise özel SVG satır içi metin düzenleyiciyi başlat
        if ((target.classList.contains('svg-callout') || target.classList.contains('callout-wrap') || target.classList.contains('other-callout-item') || target.classList.contains('is-svg-icon') || target.classList.contains('added-icon')) &&
            target.querySelector('svg text, svg tspan') &&
            typeof window.openSvgCalloutTextEditor === 'function') {
            window.openSvgCalloutTextEditor(target, e);
            return;
        }

        // Kavisli veya perspektifli yazı ise özel düzenleyiciyi aç
        if (target.dataset && target.dataset.textWarpActive === 'true' && window.TextProTools && typeof window.TextProTools.editWarpedText === 'function') {
            window.TextProTools.editWarpedText(target);
            return;
        }

        // Metin öğesi ise çift tıklamayla hemen tuvalde inline düzenleme başlat
        const textTarget = (target.classList.contains('canvas-el') || target.classList.contains('editable-text') || target.classList.contains('custom-text-el') || target.classList.contains('custom-text-box') || target.hasAttribute('contenteditable'))
            ? target
            : target.querySelector('.editable-text, .co-label, [data-bilgi], span, p');

        if (textTarget) {
            // Ögeyi tuvalde seç (sekme değiştirmeden ve kutu ayarları akordiyonunu patlatmadan)
            if (typeof selectElement === 'function') {
                selectElement(target, false, true, false);
            } else if (typeof window.selectElement === 'function') {
                window.selectElement(target, false, true, false);
            }

            if (typeof enableInlineEdit === 'function') {
                enableInlineEdit(textTarget);
            }
            textTarget.querySelectorAll('.text-handle').forEach(h => h.remove());
            textTarget.contentEditable = 'true';
            textTarget.dataset.editingText = '1';
            textTarget.focus();
            try {
                const range = document.createRange();
                range.selectNodeContents(textTarget);
                const sel = window.getSelection();
                sel.removeAllRanges();
                sel.addRange(range);
            } catch(re){}
            const onBlur = () => {
                textTarget.contentEditable = 'false';
                delete textTarget.dataset.editingText;
                if (target.classList && target.classList.contains('co-neon-block') && textTarget.classList && textTarget.classList.contains('co-label')) {
                    const plain = (textTarget.innerText || textTarget.textContent || '').trim();
                    target.dataset.coLabel = plain;
                    const lt = document.getElementById('coLabelText');
                    if (lt) lt.value = plain;
                }
                if (textTarget.classList.contains('el-selected') && typeof window.addTextHandles === 'function' && !textTarget.classList.contains('photo-panel') && !textTarget.classList.contains('cvr-base') && !textTarget.classList.contains('canva-panel')) {
                    window.addTextHandles(textTarget);
                }
                textTarget.removeEventListener('blur', onBlur);
            };
            textTarget.addEventListener('blur', onBlur);
            return;
        }

        // Metin olmayan diğer 2D grafik öğeler (Şekil, Çizim, İkon, Rozet): İlgili ayarlar panelini aç
        if (typeof window.openSelectedElementSettings === 'function') {
            window.openSelectedElementSettings(target);
        } else if (typeof selectElement === 'function') {
            selectElement(target, false, true, true);
        } else if (typeof window.selectElement === 'function') {
            window.selectElement(target, false, true, true);
        }
    }
});

// Boş tuvale veya canvas zeminine tıklandığında seçimi ve tutamaçları temizle
document.addEventListener('pointerdown', function(e) {
    if (e.button !== 0 && e.type === 'pointerdown') return; // Sağ tık veya orta tık seçimi bozmasın
    if (window._suppressOutsideDeselectUntil && Date.now() < window._suppressOutsideDeselectUntil) return;
    
    // Çizim modu aktifken tuvale tıklamak ÇİZİM YAPMAK içindir! Asla çizim modunu kapatma veya seçimi bozma!
    if (typeof drawMode !== 'undefined' && drawMode !== 'off' && drawMode !== null) {
        return;
    }

    if (e.target.closest(
        '.draggable, .canvas-el, .callout-wrap, .callout-item, .co-neon-block, .editable-draw, ' +
        '.kolaj-cerceve, .kolaj-yazi, .kolaj-bilgi-item, .kolaj-tutamac, ' +
        '.text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, .text-lock-handle, ' +
        '.callout-controls, .callout-resizer, .callout-rotator, .callout-lock-btn, .callout-select-border, ' +
        '.tb-image-frame, .tb-frame-handle, .tb-frame-floating-tools, .tb-floating-btn, .tb-frame-clip, .tb-frame-inner, .tb-frame-img, ' +
        '.draw-handle, .vertex-handle, .cbtn-del, .sidebar, .right-sidebar, .panel, .mobile-panel, ' +
        '.tab-content, .dynamic-field, .tab-btn, button, input, select, textarea, .swal2-container, .modal, .context-menu, .app-context-menu, #canvasBottomDock, .canvas-bottom-dock, #dockFormatPopover, ' +
        '#threeDStudioPanel, .three-d-panel, .three-d-gizmo-tip, .three-d-gizmo-dot, .three-d-gizmo-sun, .three-d-gizmo-hit-line, .three-d-gizmo-arc, #threeDCornerPinOverlay, #threeDCanvasBadge, #threeDDockControls, .dock-3d-controls, ' +
        '#freeCornerWarpOverlay, .free-corner-overlay, .free-corner-svg, .free-corner-poly, .free-corner-dot, ' +
        '.tb-3d-gizmo, .three-d-gizmo-overlay, .three-d-gizmo-svg, .three-d-gizmo-axis-x, .three-d-gizmo-axis-y, .three-d-gizmo-axis-z, .three-d-gizmo-origin-dot, .three-d-gizmo-hud, .three-d-gizmo-close-btn, #tbFrameSettingsSection'
    ) || (window.Template3DFrame && window.Template3DFrame.isInteracting)) {
        return;
    }

    // 🎯 Eğer tıklanan noktada 2D bir tuval ögesi veya tutamaç varsa seçimi boşaltma!
    if (typeof document.elementsFromPoint === 'function') {
        const hits = document.elementsFromPoint(e.clientX, e.clientY);
        if (hits && hits.length > 0) {
            const has2DTarget = hits.some(node => node && node.closest && node.closest(
                '.draggable, .canvas-el, .callout-wrap, .callout-item, .co-neon-block, .editable-draw, ' +
                '.kolaj-cerceve, .kolaj-yazi, .kolaj-bilgi-item, .kolaj-tutamac, ' +
                '.text-handle, .text-resize-handle, .text-rotate-handle, .text-delete-handle, .text-lock-handle, ' +
                '.callout-controls, .callout-resizer, .callout-rotator, .callout-lock-btn, .callout-select-border, ' +
                '.tb-image-frame, .tb-frame-handle, .tb-frame-floating-tools, .tb-floating-btn, .draw-handle, .vertex-handle, #freeCornerWarpOverlay, .free-corner-dot, [data-layer-uid]'
            ));
            if (has2DTarget) return;
        }
    }

    // 🎯 Eğer 3D bir nesneye tıklandıysa seçimi boşaltma ve 3D nesneyi seç
    if (window.ThreeDEngine && typeof window.ThreeDEngine.checkHit === 'function') {
        const hit3D = window.ThreeDEngine.checkHit(e.clientX, e.clientY);
        if (hit3D) {
            if (typeof window.ThreeDEngine.setActiveElement === 'function') {
                window.ThreeDEngine.setActiveElement(hit3D);
                window.ThreeDEngine.setSelected(true, { silent: true });
            }
            return;
        }
    }

    // Boşa tıklandığında seçimi ve tutamaçları temizle ("boşa tıklayınca gitmeli")
    if (typeof deselectAll === 'function') deselectAll();
    if (typeof window.saveDrawEdit === 'function' && typeof editingDrawIndex !== 'undefined' && editingDrawIndex >= 0) {
        window.saveDrawEdit();
    }
    if (window.ThreeDGrouping && typeof window.ThreeDGrouping.clearSelection === 'function') {
        window.ThreeDGrouping.clearSelection();
    }
    if (typeof closeCalloutPanel === 'function') closeCalloutPanel();
});

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        if (typeof window.initUndoSystem === 'function') window.initUndoSystem();
    }, 1000);
});


// ==========================================
// DRAGGABLE BOTTOM SHEET LOGIC
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    const panels = document.querySelectorAll('.dynamic-field');
    
    panels.forEach(panel => {
        // Create drag handle
        const handle = document.createElement('div');
        handle.className = 'drag-handle';
        const bar = document.createElement('div');
        bar.className = 'drag-bar';
        handle.appendChild(bar);
        
        // Create scroll container wrapper for panel content ONLY ON MOBILE to prevent PC layout breaks
        let updatePanelScale = () => {}; // No-op for PC
        
        if (window.isMobileDevice && window.isMobileDevice()) {
            const scrollContainer = document.createElement('div');
            scrollContainer.className = 'panel-scroll-container';
            const contentWrapper = document.createElement('div');
            contentWrapper.className = 'panel-content-wrapper';
            
            updatePanelScale = () => {
                const baseWidth = 320;
                const currentWidth = panel.offsetWidth;
                if(currentWidth > 50) {
                    const scale = Math.max(0.65, Math.min(1.4, currentWidth / baseWidth));
                    if (scrollContainer.style.zoom != scale) {
                        const scrollRatio = scrollContainer.scrollHeight > scrollContainer.clientHeight 
                            ? scrollContainer.scrollTop / (scrollContainer.scrollHeight - scrollContainer.clientHeight) 
                            : 0;
                        
                        contentWrapper.style.zoom = scale;
                        
                        if (scrollContainer.scrollHeight > scrollContainer.clientHeight) {
                            scrollContainer.scrollTop = scrollRatio * (scrollContainer.scrollHeight - scrollContainer.clientHeight);
                        }
                    }
                }
            };
            setTimeout(updatePanelScale, 100);

            // Move everything EXCEPT the handle into the wrapper
            Array.from(panel.childNodes).forEach(child => {
                if (child.className !== 'drag-handle') {
                    contentWrapper.appendChild(child);
                }
            });
            scrollContainer.appendChild(contentWrapper);
            panel.appendChild(scrollContainer);
        }
        
        const closeBtn = document.createElement('div');
        closeBtn.className = 'floating-close-btn';
        closeBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
        closeBtn.onclick = (e) => {
            e.stopPropagation();
            if(document.getElementById('toggleFloatingPanel')) {
                document.getElementById('toggleFloatingPanel').checked = false;
            }
            if(typeof toggleFloatingPanelMode === 'function') {
                toggleFloatingPanelMode(false);
            }
            document.querySelectorAll('.dynamic-field').forEach(f => f.classList.remove('show'));
            document.querySelectorAll('#mainTabs .tab-btn').forEach(b => b.classList.remove('active'));
        };
        panel.appendChild(closeBtn);
        
        const expandBtn = document.createElement('div');
        expandBtn.className = 'floating-expand-btn';
        expandBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>';
        let isResizing = false;
        let startResizeWidth = 0;
        let startResizeHeight = 0;
        let startResizeX = 0;
        let startResizeY = 0;

        const startResize = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if(!document.body.classList.contains('floating-panels-active')) return;
            isResizing = true;
            panel.classList.add('dragging');
            startResizeWidth = panel.offsetWidth;
            startResizeHeight = panel.offsetHeight;
            const touch = e.touches ? e.touches[0] : e;
            startResizeX = touch.clientX;
            startResizeY = touch.clientY;

            // Dinleyicileri SADECE boyutlandırma anında dinamik bağla
            document.addEventListener('mousemove', doResize, {passive: false});
            document.addEventListener('touchmove', doResize, {passive: false});
            document.addEventListener('pointermove', doResize, {passive: false});
            document.addEventListener('mouseup', stopResize);
            document.addEventListener('touchend', stopResize);
            document.addEventListener('pointerup', stopResize);
            document.addEventListener('pointercancel', stopResize);
        };

        const doResize = (e) => {
            if (!isResizing) return;
            e.preventDefault();
            e.stopPropagation();
            const touch = e.touches ? e.touches[0] : e;
            const dx = touch.clientX - startResizeX;
            const dy = touch.clientY - startResizeY;
            
            let newWidth = startResizeWidth + dx;
            let newHeight = startResizeHeight + dy;
            
            // Constrain
            if (newWidth < 200) newWidth = 200;
            if (newHeight < 200) newHeight = 200;
            
            panel.style.setProperty('width', newWidth + 'px', 'important');
                  updatePanelScale();
            panel.style.setProperty('height', newHeight + 'px', 'important');
            updatePanelScale();
        };

        const stopResize = (e) => {
            if (!isResizing) return;
            isResizing = false;
            panel.classList.remove('dragging');

            // Boyutlandırma bittiğinde dinleyicileri bellekten tamamen tahliye et
            document.removeEventListener('mousemove', doResize);
            document.removeEventListener('touchmove', doResize);
            document.removeEventListener('pointermove', doResize);
            document.removeEventListener('mouseup', stopResize);
            document.removeEventListener('touchend', stopResize);
            document.removeEventListener('pointerup', stopResize);
            document.removeEventListener('pointercancel', stopResize);
        };

        expandBtn.addEventListener('pointerdown', startResize, {passive: false});
        
        panel.appendChild(expandBtn);
        
        panel.appendChild(handle);

        let startY = 0, startX = 0;
        let startHeight = 0, startWidth = 0;
        let isDragging = false;
        let isLandscape = false;

        let startPanelX = 0, startPanelY = 0;

        panel.addEventListener('touchstart', (e) => {
            const isMob = (typeof window.isMobileDevice === 'function') ? window.isMobileDevice() : (window.innerWidth <= 768);
            if(!isMob) return; // Only on mobile
            
            const isFloating = document.body.classList.contains('floating-panels-active');
            const tgt = e.target;
            if (tgt.closest('button, input, select, textarea, .floating-close-btn, .range-slider, .color-picker, .preset-btn, .accordion-content, a')) return;
            
            if (!isFloating) {
                if (!tgt.closest('.drag-handle') ) return;
            }
            
            if (isFloating) {
                if (tgt.closest('.panel-scroll-container') && !tgt.closest('.section-title')) {
                    return;
                }
            }
            
            isDragging = true;
            isLandscape = window.innerWidth > window.innerHeight;
            
            if (isFloating) {
                startX = e.touches[0].clientX;
                startY = e.touches[0].clientY;
                const rect = panel.getBoundingClientRect();
                startPanelX = rect.left;
                startPanelY = rect.top;
            } else {
                if (isLandscape) {
                    startX = e.touches[0].clientX;
                    startWidth = panel.getBoundingClientRect().width;
                } else {
                    startY = e.touches[0].clientY;
                    startHeight = panel.getBoundingClientRect().height;
                }
            }
            panel.classList.add('dragging');
        }, {passive: true});

        panel.addEventListener('touchmove', (e) => {
            if (!isDragging) return;
            e.preventDefault();
            
            if (document.body.classList.contains('floating-panels-active')) {
                const currentX = e.touches[0].clientX;
                const currentY = e.touches[0].clientY;
                const newX = startPanelX + (currentX - startX);
                const newY = startPanelY + (currentY - startY);
                panel.style.setProperty('left', newX + 'px', 'important');
                panel.style.setProperty('top', newY + 'px', 'important');
                panel.style.setProperty('bottom', 'auto', 'important');
                panel.style.setProperty('right', 'auto', 'important');
                return;
            }
            
            if (isLandscape) {
                const deltaX = e.touches[0].clientX - startX;
                let newWidth = startWidth - deltaX;
                const minWidth = 150;
                const maxWidth = window.innerWidth * 0.8;
                if (newWidth > maxWidth) newWidth = maxWidth;
                if (newWidth < minWidth) newWidth = minWidth;
                panel.style.setProperty('width', newWidth + 'px', 'important');
                  updatePanelScale();
            } else {
                const currentY = e.touches[0].clientY;
                const deltaY = currentY - startY;
                let newHeight = startHeight - deltaY;
                const minHeight = window.innerHeight * 0.2;
                const maxHeight = window.innerHeight * 0.85;
                if (newHeight < minHeight) newHeight = minHeight;
                if (newHeight > maxHeight) newHeight = maxHeight;
                panel.style.setProperty('height', newHeight + 'px', 'important');
            updatePanelScale();
            }
        }, {passive: false});

        panel.addEventListener('touchend', (e) => {
            if (!isDragging) return;
            isDragging = false;
            panel.classList.remove('dragging');
            // Auto-close logic removed per user request.
        });

        
        handle.addEventListener('touchcancel', () => {
            isDragging = false;
            panel.classList.remove('dragging');
        });
    });
});


// Expose closeBottomSheet to global scope
// Moved closeBottomSheet to module
;

// ==========================================
// ORIENTATION CHANGE LISTENER FOR PANELS
// ==========================================
let lastOrientationWasLandscape = window.innerWidth > window.innerHeight;
window.addEventListener('resize', () => {
    if (typeof window.isMobileDevice === 'function' && !window.isMobileDevice()) return;
    const isLandscape = window.innerWidth > window.innerHeight;
    
    // Yön değişimi gerçekleştiyse inline stilleri temizle
    if (isLandscape !== lastOrientationWasLandscape) {
        lastOrientationWasLandscape = isLandscape;
        
        if (!document.body.classList.contains('floating-panels-active')) {
            document.querySelectorAll('.dynamic-field').forEach(panel => {
                panel.style.removeProperty('width');
                panel.style.removeProperty('height');
                panel.style.removeProperty('top');
                panel.style.removeProperty('left');
                panel.style.removeProperty('bottom');
                panel.style.removeProperty('right');
                
                const contentWrapper = panel.querySelector('.panel-content-wrapper');
                if (contentWrapper) {
                    contentWrapper.style.removeProperty('zoom');
                }
            });
        }
    }






});


