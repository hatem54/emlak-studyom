/**
 * ============================================
 * PRO ROZETLER MODÜLÜ
 * modules/pro-callouts.js
 * Bestseller 100 (P001-P100) + Tek İşaretli 100 (T001-T100)
 * ============================================
 */
(function (window) {
    'use strict';

    const ProCallouts = {
        activeGroup: 'all',
        searchQuery: '',
        rendered: false,

        init: function () {
            this.renderAccordion();
        },

        setGroup: function (groupKey, btnEl) {
            this.activeGroup = groupKey || 'all';
            const row = document.getElementById('proCalloutsFilterRow');
            if (row) {
                row.querySelectorAll('.btn-action').forEach(b => b.classList.remove('active'));
            }
            if (btnEl) btnEl.classList.add('active');
            this.renderAccordion();
        },

        setSearch: function (val) {
            this.searchQuery = String(val || '').trim().toLocaleLowerCase('tr-TR');
            this.renderAccordion();
        },

        addDirectOverlay: function () {
            if (window.CustomBadges && typeof window.CustomBadges.triggerOverlayPngUpload === 'function') {
                window.CustomBadges.triggerOverlayPngUpload();
            } else if (window.CustomBadges && typeof window.CustomBadges.triggerUpload === 'function') {
                window.CustomBadges.triggerUpload();
            }
        },

        editSelected: function () {
            const cur = window.selectedCalloutEl || window.selectedEl || document.querySelector('.callout-wrap.el-selected, .svg-callout.el-selected');
            if (!cur) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('Önce tuvalden düzenlemek istediğiniz rozeti seçin.', 'warning');
                }
                return;
            }
            if (typeof window.switchTab === 'function') {
                window.switchTab('callout');
            }
        },

        renderAccordion: function () {
            const acc = document.getElementById('proCalloutAccordion');
            if (!acc) return;

            const lib = window.PRO_CALLOUT_LIBRARY;
            if (!lib || typeof lib !== 'object') {
                acc.innerHTML = '<div style="padding:12px; font-size:11.5px; color:#64748b;">Rozet paketi hazırlanıyor...</div>';
                if (typeof window.ensureCalloutLibrariesLoaded === 'function') {
                    window.ensureCalloutLibrariesLoaded();
                }
                return;
            }

            acc.innerHTML = '';
            const q = this.searchQuery;
            const grp = this.activeGroup;
            let totalMatchedCats = 0;

            const resetAccordions = () => {
                acc.querySelectorAll('.accordion-body').forEach(b => { b.style.display = 'none'; });
                acc.querySelectorAll('.accordion-header').forEach(h => h.classList.remove('active'));
            };

            Object.keys(lib).forEach(catKey => {
                const cat = lib[catKey];
                if (!cat || !Array.isArray(cat.items)) return;
                if (grp !== 'all' && cat.group !== grp) return;

                const catTitle = cat.title || catKey;
                const catTitleMatch = q && catTitle.toLocaleLowerCase('tr-TR').includes(q);
                const items = q && !catTitleMatch
                    ? cat.items.filter(it => {
                        const hay = ((it.name || '') + ' ' + (it.svg || '').replace(/<[^>]+>/g, ' ')).toLocaleLowerCase('tr-TR');
                        return hay.includes(q);
                    })
                    : cat.items;

                if (items.length === 0) return;
                totalMatchedCats++;

                const header = document.createElement('div');
                header.className = 'accordion-header';
                header.innerHTML = `<span style="display:flex; align-items:center; gap:7px;"><i class="fa-solid ${cat.faIcon || 'fa-tag'}" style="color:#0284c7;"></i><span>${catTitle}</span></span><i class="fa-solid fa-chevron-down arrow" style="font-size:12px;"></i>`;

                const body = document.createElement('div');
                body.className = 'accordion-body callout-svg-grid';
                body.style.display = q ? 'grid' : 'none';
                if (q) header.classList.add('active');

                items.forEach(item => {
                    const btn = document.createElement('div');
                    btn.className = 'callout-svg-btn';
                    btn.title = item.name || '';
                    btn.innerHTML = `<div class="callout-svg-preview">${item.svg}</div><div class="callout-svg-name">${item.name}</div>`;
                    btn.onclick = () => {
                        if (typeof window.addSVGCalloutToCanvas !== 'function') return;
                        const payload = Object.assign({}, item, { category: catTitle });
                        window.addSVGCalloutToCanvas(payload);
                    };
                    body.appendChild(btn);
                });

                header.onclick = () => {
                    const isOpen = body.style.display === 'grid';
                    resetAccordions();
                    if (!isOpen) {
                        body.style.display = 'grid';
                        header.classList.add('active');
                    }
                };

                acc.appendChild(header);
                acc.appendChild(body);
            });

            if (totalMatchedCats === 0) {
                acc.innerHTML = '<div style="padding:14px; text-align:center; font-size:11.5px; color:#64748b;">Aramayla eşleşen rozet bulunamadı.</div>';
            }
            this.rendered = true;
        }
    };

    window.ProCallouts = ProCallouts;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => ProCallouts.init());
    } else {
        setTimeout(() => ProCallouts.init(), 80);
    }
})(window);
