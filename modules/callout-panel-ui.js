/**
 * Emlak Stüdyom - Rozet Ayarları Panel Düzeni & Sekme Yönetimi (modules/callout-panel-ui.js)
 * Rozet Ayarları panelini Metin / Görünüm / Efekt alt sekmelerine ayırır ve
 * satır bazlı metin ayarları aktifken tekrarlayan genel metin kontrollerini gizler.
 */
(function (global) {
    'use strict';

    let _activeTab = 'text';
    let _autoSwitchedFromText = false;

    const TAB_MAP = {
        text: { btn: 'coTabBtnText', panel: 'coTabPanelText' },
        style: { btn: 'coTabBtnStyle', panel: 'coTabPanelStyle' },
        fx: { btn: 'coTabBtnFx', panel: 'coTabPanelFx' }
    };

    function setTab(tabKey, isAuto) {
        const key = TAB_MAP[tabKey] ? tabKey : 'text';
        _activeTab = key;
        if (!isAuto) _autoSwitchedFromText = false;

        Object.keys(TAB_MAP).forEach(k => {
            const cfg = TAB_MAP[k];
            const btn = document.getElementById(cfg.btn);
            const panel = document.getElementById(cfg.panel);
            const isSel = (k === key);
            if (btn) btn.classList.toggle('active', isSel);
            if (panel) panel.style.display = isSel ? 'block' : 'none';
        });
    }

    function syncVisibility(hasTextLines) {
        const perLine = document.getElementById('coPerLineControls');
        const perLineVisible = !!(perLine && perLine.style.display !== 'none');

        const globalText = document.getElementById('coGlobalTextControls');
        const ts = document.getElementById('coTextSize');
        const tsGroupVisible = !!(ts && ts.closest('.slider-group') && ts.closest('.slider-group').style.display !== 'none');

        const editableTextExists = typeof hasTextLines === 'boolean'
            ? (hasTextLines || perLineVisible)
            : (perLineVisible || tsGroupVisible);

        if (globalText) {
            globalText.style.display = (perLineVisible || !editableTextExists) ? 'none' : 'block';
        }

        const noTextHint = document.getElementById('coNoTextHint');
        if (noTextHint) {
            noTextHint.style.display = editableTextExists ? 'none' : 'block';
        }

        if (!editableTextExists && _activeTab === 'text') {
            _autoSwitchedFromText = true;
            setTab('style', true);
        } else if (editableTextExists && _autoSwitchedFromText) {
            _autoSwitchedFromText = false;
            setTab('text', true);
        } else {
            setTab(_activeTab, true);
        }
    }

    global.CalloutPanelUI = {
        setTab,
        syncVisibility,
        getActiveTab: () => _activeTab
    };
})(typeof window !== 'undefined' ? window : this);
