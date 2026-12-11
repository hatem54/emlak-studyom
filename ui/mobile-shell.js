/**
 * ui/mobile-shell.js
 * Mobil deneyim uyarısı ve mobil menü yardımcıları.
 * app.html içindeki satır içi script'ten modüler olarak ayrıştırılmıştır (Paket 3A).
 */
(function (window) {
    'use strict';

    function initMobileExperienceBanner() {
        if (window.innerWidth < 768) {
            let dismissed = false;
            try {
                dismissed = localStorage.getItem('emlak_mob_banner_dismissed') === '1';
            } catch (e) {}
            const banner = document.getElementById('mobileExperienceBanner');
            if (banner && !dismissed) {
                banner.style.display = 'flex';
            }
        }
    }

    function dismissMobileBanner() {
        const banner = document.getElementById('mobileExperienceBanner');
        if (banner) banner.style.display = 'none';
        try {
            localStorage.setItem('emlak_mob_banner_dismissed', '1');
        } catch (e) {}
    }

    function toggleMobileMenu() {
        let menu = document.getElementById('mobileMenuPanel');
        let overlay = document.getElementById('mobileMenuOverlay');

        if (!menu) {
            menu = document.createElement('div');
            menu.id = 'mobileMenuPanel';
            menu.className = 'mobile-menu-panel';
            menu.innerHTML = `
                <div class="menu-header">
                    <div style="font-weight:bold; font-size:18px; color:#fff;">Menü</div>
                    <button class="close-menu-btn" onclick="toggleMobileMenu()">×</button>
                </div>
                <div class="menu-content" id="mobileMenuContent" style="display:flex; flex-direction:column; gap: 15px; padding-top:15px;">
                    <a href="index.html" class="menu-btn"><i class="fa-solid fa-home"></i> Ana Sayfa</a>
                    <hr style="border-color: rgba(255,255,255,0.1); margin: 5px 20px; display: none;">
                    <button id="openInBrowserBtn" class="menu-btn mobile-only" style="display:none;">
                        <i class="fa-solid fa-globe"></i> Tarayıcıda Aç
                    </button>
                </div>
            `;
            document.body.appendChild(menu);

            overlay = document.createElement('div');
            overlay.id = 'mobileMenuOverlay';
            overlay.className = 'mobile-menu-overlay';
            overlay.onclick = toggleMobileMenu;
            document.body.appendChild(overlay);
        }

        const isActive = menu.classList.contains('active');

        if (isActive) {
            menu.classList.remove('active');
            overlay.classList.remove('active');
        } else {
            menu.classList.add('active');
            overlay.classList.add('active');

            const banner = document.getElementById('modeBanner');
            const assistant = document.querySelector('.help-assistant-fab');
            const content = document.getElementById('mobileMenuContent');

            if (banner && banner.parentNode !== content) {
                content.appendChild(banner);
            }

            if (assistant && assistant.parentNode !== content) {
                assistant.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> Akıllı Asistan';
                content.appendChild(assistant);
            }
        }
    }

    window.initMobileExperienceBanner = initMobileExperienceBanner;
    window.dismissMobileBanner = dismissMobileBanner;
    window.toggleMobileMenu = toggleMobileMenu;

    if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', initMobileExperienceBanner);
    } else {
        initMobileExperienceBanner();
    }
})(window);
