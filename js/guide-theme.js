(function() {
    function applyTheme(theme) {
        const next = (theme === 'dark') ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', next);
        if (document.body) document.body.setAttribute('data-theme', next);
        const icon = document.querySelector('#guideThemeBtn i');
        if (icon) icon.className = next === 'light' ? 'fas fa-moon' : 'fas fa-sun';
    }

    let initial = 'light';
    try {
        initial = localStorage.getItem('emlakstudiom_theme') || localStorage.getItem('emlak_app_theme') || 'light';
    } catch (e) {}
    applyTheme(initial);

    document.addEventListener('DOMContentLoaded', function() {
        applyTheme(document.documentElement.getAttribute('data-theme') || 'light');
        const btn = document.getElementById('guideThemeBtn');
        if (btn) {
            btn.addEventListener('click', function() {
                const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
                const next = cur === 'dark' ? 'light' : 'dark';
                try {
                    localStorage.setItem('emlakstudiom_theme', next);
                    localStorage.setItem('emlak_app_theme', next);
                } catch (e) {}
                applyTheme(next);
            });
        }
    });
})();
