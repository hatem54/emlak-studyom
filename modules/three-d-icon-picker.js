/**
 * ============================================================================
 * 3D İKON SEÇİCİ MODAL MODÜLÜ (modules/three-d-icon-picker.js)
 * Sorumluluk: 3D sahne için ICON_LIBRARY tarama, arama ve seçim penceresi.
 * ============================================================================
 */
(function (window) {
    'use strict';

    let iconPickerModalEl = null;
    let activeIconCategory = 'all';

    function ensureIconPickerModal() {
        if (iconPickerModalEl && document.body.contains(iconPickerModalEl)) return iconPickerModalEl;

        iconPickerModalEl = document.createElement('div');
        iconPickerModalEl.id = 'threeDIconPickerModal';
        iconPickerModalEl.className = 'three-d-modal-backdrop';
        iconPickerModalEl.style.display = 'none';

        iconPickerModalEl.innerHTML = `
            <div class="three-d-modal-content">
                <div class="three-d-modal-header">
                    <div class="three-d-modal-title">
                        <i class="fas fa-icons" style="color:#38bdf8;"></i> 3D İkon Kütüphanesi
                        <span class="three-d-modal-badge">200+ İkon</span>
                    </div>
                    <button type="button" class="three-d-modal-close" id="threeDIconPickerCloseBtn" title="Kapat">
                        <i class="fas fa-times"></i>
                    </button>
                </div>

                <div class="three-d-icon-search-wrap">
                    <i class="fas fa-search three-d-icon-search-icon"></i>
                    <input type="text" id="threeDIconSearchInput" class="three-d-icon-search-input" placeholder="İkon ara: villa, havuz, araba, tapu, bahçe, anahtar..." autocomplete="off">
                </div>

                <div class="three-d-category-chips-scroll custom-scrollbar" id="threeDIconCategoryChips"></div>

                <div class="three-d-icon-cards-grid custom-scrollbar" id="threeDIconCardsGrid"></div>
            </div>
        `;

        document.body.appendChild(iconPickerModalEl);

        const closeBtn = iconPickerModalEl.querySelector('#threeDIconPickerCloseBtn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => closeIconPicker());
        }
        iconPickerModalEl.addEventListener('click', (e) => {
            if (e.target === iconPickerModalEl) closeIconPicker();
        });

        const searchInput = iconPickerModalEl.querySelector('#threeDIconSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                filterIconGrid(e.target.value);
            });
        }

        renderIconCategories();
        renderIconGrid();
        return iconPickerModalEl;
    }

    function renderIconCategories() {
        if (!iconPickerModalEl) return;
        const container = iconPickerModalEl.querySelector('#threeDIconCategoryChips');
        if (!container || !window.ICON_LIBRARY) return;

        let html = `<button type="button" class="three-d-cat-chip ${activeIconCategory === 'all' ? 'active' : ''}" data-cat="all" title="Tüm İkonlar">Tümü</button>`;

        Object.keys(window.ICON_LIBRARY).forEach(key => {
            const cat = window.ICON_LIBRARY[key];
            const title = cat.title || key;
            const count = (cat.items && cat.items.length) || 0;
            html += `<button type="button" class="three-d-cat-chip ${activeIconCategory === key ? 'active' : ''}" data-cat="${key}" title="${count} İkon">${title}</button>`;
        });

        container.innerHTML = html;

        container.querySelectorAll('.three-d-cat-chip').forEach(btn => {
            btn.addEventListener('click', () => {
                container.querySelectorAll('.three-d-cat-chip').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                activeIconCategory = btn.getAttribute('data-cat') || 'all';
                renderIconGrid();
            });
        });
    }

    function renderIconGrid() {
        if (!iconPickerModalEl) return;
        const grid = iconPickerModalEl.querySelector('#threeDIconCardsGrid');
        if (!grid || !window.ICON_LIBRARY) return;

        const engine = window.ThreeDEngine;
        const currentSelectedId = engine && engine.state ? engine.state.selectedIconId : null;
        grid.innerHTML = '';

        const searchInput = iconPickerModalEl.querySelector('#threeDIconSearchInput');
        const query = (searchInput ? searchInput.value : '').toLowerCase().trim();

        Object.keys(window.ICON_LIBRARY).forEach(key => {
            if (activeIconCategory !== 'all' && activeIconCategory !== key) return;

            const cat = window.ICON_LIBRARY[key];
            if (!cat || !Array.isArray(cat.items)) return;

            cat.items.forEach(item => {
                const name = (item.name || '').toLowerCase();
                const id = (item.id || '').toLowerCase();
                if (query && !name.includes(query) && !id.includes(query)) return;

                const card = document.createElement('div');
                card.className = 'three-d-icon-card' + (currentSelectedId === item.id ? ' selected' : '');
                card.setAttribute('data-id', item.id);
                card.title = item.name || '';

                card.innerHTML = `
                    <div class="three-d-icon-card-svg">${item.svg}</div>
                    <div class="three-d-icon-card-title">${item.name}</div>
                `;

                card.addEventListener('click', () => {
                    if (engine && engine.state) {
                        engine.state.selectedIconId = item.id;
                        engine.state.sourceSvg = item.svg || null;
                    }
                    const el = engine && typeof engine.getActiveElement === 'function' ? engine.getActiveElement() : null;
                    if (el) {
                        el.selectedIconId = item.id;
                        el.sourceSvg = item.svg || null;
                        el.cachedSilhouette = null;
                    }
                    if (engine && typeof engine.recreateContentMeshes === 'function') engine.recreateContentMeshes();
                    if (engine && typeof engine.syncControlsUI === 'function') engine.syncControlsUI();
                    closeIconPicker();
                    if (engine && typeof engine.requestRender === 'function') engine.requestRender();
                });

                grid.appendChild(card);
            });
        });
    }

    function filterIconGrid(query) {
        if (!iconPickerModalEl) return;
        const grid = iconPickerModalEl.querySelector('#threeDIconCardsGrid');
        if (!grid) return;
        const q = (query || '').toLowerCase().trim();
        const cards = grid.querySelectorAll('.three-d-icon-card');
        cards.forEach(card => {
            const title = (card.querySelector('.three-d-icon-card-title')?.textContent || '').toLowerCase();
            const id = (card.getAttribute('data-id') || '').toLowerCase();
            const matches = !q || title.includes(q) || id.includes(q);
            card.style.display = matches ? 'flex' : 'none';
        });
    }

    async function openIconPicker() {
        if (!window.ICON_LIBRARY && typeof window.ensureIconLibraryLoaded === 'function') {
            await window.ensureIconLibraryLoaded();
        }
        ensureIconPickerModal();
        if (!iconPickerModalEl) return;
        renderIconCategories();
        renderIconGrid();
        iconPickerModalEl.style.display = 'flex';
        const searchInput = iconPickerModalEl.querySelector('#threeDIconSearchInput');
        if (searchInput) {
            searchInput.value = '';
            setTimeout(() => searchInput.focus(), 100);
        }
    }

    function closeIconPicker() {
        if (iconPickerModalEl) {
            iconPickerModalEl.style.display = 'none';
        }
    }

    window.ThreeDIconPicker = {
        open: openIconPicker,
        close: closeIconPicker,
        refresh: () => {
            renderIconCategories();
            renderIconGrid();
        }
    };
})(window);
