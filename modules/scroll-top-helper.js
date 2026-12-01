/**
 * Yan Panel & İç Kaydırılabilir Listeler İçin Başa Dön (↑) Yardımcısı
 * Buton .panel dışındaki boş ızgara aralığında (sağ-alt kenar yanında) belirir;
 * kartların, butonların ve tuval çalışma alanının üzerine asla binmez.
 * modules/scroll-top-helper.js
 */
(function (window, document) {
    'use strict';

    const SCROLL_THRESHOLD = 160;
    const INNER_SCROLL_SELECTORS = '.other-callouts-grid, #estate3DGrid, .font-grid, .icon-pool, .ai-tab-content';

    function initScrollTopHelper() {
        const panel = document.querySelector('.panel');
        if (!panel || document.getElementById('panelScrollTopBtn')) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'panelScrollTopBtn';
        btn.className = 'panel-scroll-top-btn';
        btn.title = 'Sayfa başına çık';
        btn.setAttribute('aria-label', 'Sayfa başına çık');
        btn.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
        document.body.appendChild(btn);

        const updatePositionAndVisibility = () => {
            const rect = panel.getBoundingClientRect();
            if (!rect.width || !rect.height) {
                btn.classList.remove('is-visible');
                return;
            }

            // Kartların üzerine gelmemesi için .panel sağ dış boşluğuna (gutter) yasla
            const leftPos = Math.min(window.innerWidth - 36, Math.round(rect.right + 6));
            const topPos = Math.max(12, Math.round(rect.bottom - 32));
            btn.style.left = leftPos + 'px';
            btn.style.top = topPos + 'px';

            let hasInnerScroll = false;
            panel.querySelectorAll(INNER_SCROLL_SELECTORS).forEach(el => {
                if (el.scrollTop > SCROLL_THRESHOLD) hasInnerScroll = true;
            });

            const shouldShow = (panel.scrollTop > SCROLL_THRESHOLD) || hasInnerScroll;
            btn.classList.toggle('is-visible', shouldShow);
        };

        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            panel.querySelectorAll(INNER_SCROLL_SELECTORS).forEach(el => {
                if (el.scrollTop > 0) {
                    el.scrollTo({ top: 0, behavior: 'smooth' });
                }
            });
            if (panel.scrollTop > 0) {
                panel.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });

        panel.addEventListener('scroll', updatePositionAndVisibility, { passive: true });
        // İç kaydırmalı gridlerde scroll olayı bubble etmediği için capture fazında dinle
        panel.addEventListener('scroll', (e) => {
            if (e.target && e.target !== panel) updatePositionAndVisibility();
        }, true);

        window.addEventListener('resize', updatePositionAndVisibility, { passive: true });

        if (typeof ResizeObserver !== 'undefined') {
            const ro = new ResizeObserver(updatePositionAndVisibility);
            ro.observe(panel);
        }

        // Sekme değişiminde durumu güncelle
        const tabs = document.getElementById('mainTabs');
        if (tabs) {
            tabs.addEventListener('click', () => {
                setTimeout(updatePositionAndVisibility, 60);
            });
        }

        updatePositionAndVisibility();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initScrollTopHelper);
    } else {
        initScrollTopHelper();
    }
})(window, document);
