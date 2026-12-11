/**
 * ui/hsl-controls.js
 * Fotoğraf HSL renk noktaları, özel renk seçici uyumu ve ton eğrisi/maske başlatıcısı.
 * app.html içindeki satır içi script'ten modüler olarak ayrıştırılmıştır (Paket 3A).
 */
(function () {
    'use strict';

    const hslColorNames = {
        red: 'Kırmızı',
        orange: 'Turuncu',
        yellow: 'Sarı',
        green: 'Yeşil',
        aqua: 'Turkuaz',
        blue: 'Mavi',
        purple: 'Mor',
        magenta: 'Magenta',
        custom: 'Özel Renk'
    };
    const hslColorsHex = {
        red: '#ef4444',
        orange: '#f97316',
        yellow: '#eab308',
        green: '#22c55e',
        aqua: '#06b6d4',
        blue: '#3b82f6',
        purple: '#a855f7',
        magenta: '#ec4899',
        custom: '#38bdf8'
    };

    let activeHslColor = 'red';

    function applyCustomColorSliderValues(stateObj) {
        const hVal = stateObj.shiftH || 0;
        const sVal = stateObj.shiftS || 0;
        const lVal = stateObj.shiftL || 0;
        const rVal = Math.round((stateObj.range !== undefined ? stateObj.range : 0.20) * 100);

        const hSlider = document.getElementById('hsl_h_slider');
        const sSlider = document.getElementById('hsl_s_slider');
        const lSlider = document.getElementById('hsl_l_slider');
        const rSlider = document.getElementById('hsl_range_slider');
        if (hSlider) hSlider.value = hVal;
        if (sSlider) sSlider.value = sVal;
        if (lSlider) lSlider.value = lVal;
        if (rSlider) rSlider.value = rVal;

        const hOut = document.getElementById('hsl_h_val');
        const sOut = document.getElementById('hsl_s_val');
        const lOut = document.getElementById('hsl_l_val');
        const rOut = document.getElementById('hsl_range_val');
        if (hOut) hOut.textContent = hVal;
        if (sOut) sOut.textContent = sVal;
        if (lOut) lOut.textContent = lVal;
        if (rOut) rOut.textContent = rVal + '%';
    }

    function updateCustomColorDisplay(hex) {
        const lbl = document.getElementById('hslActiveColorLabel');
        const swatch = document.getElementById('hslPickedColorSwatch');
        const code = document.getElementById('hslActiveColorCode');
        if (lbl) {
            lbl.textContent = 'Özel Renk';
            lbl.style.color = hex;
        }
        if (swatch) {
            swatch.style.background = hex;
            swatch.style.borderColor = '#ffffff';
        }
        if (code) code.textContent = hex;
    }

    window.syncCustomColorUI = function (shouldActivate) {
        const customDot = document.getElementById('hslCustomColorDot');
        const rangeGroup = document.getElementById('hslCustomRangeGroup');

        if (window.customColorState && window.customColorState.active) {
            const hex = window.customColorState.hex || '#38bdf8';
            if (customDot) {
                customDot.style.background = hex;
                customDot.title = `Özel Renk: ${hex}`;
            }
            if (shouldActivate) {
                document.querySelectorAll('.hsl-color-dot').forEach(d => {
                    d.classList.remove('active');
                    d.style.borderColor = 'transparent';
                    d.style.boxShadow = 'none';
                });
                if (customDot) {
                    customDot.classList.add('active');
                    customDot.style.borderColor = '#ffffff';
                    customDot.style.boxShadow = '0 0 8px ' + hex;
                }
                activeHslColor = 'custom';
                updateCustomColorDisplay(hex);
                if (rangeGroup) rangeGroup.style.display = 'block';
                applyCustomColorSliderValues(window.customColorState);
            }
        } else {
            if (customDot) {
                customDot.style.background = 'conic-gradient(red, yellow, lime, aqua, blue, magenta, red)';
                customDot.title = 'Damlalıkla Seçilen Özel Renk';
            }
            if (activeHslColor === 'custom') {
                const redDot = document.querySelector('.hsl-color-dot[data-color="red"]');
                if (redDot) redDot.click();
            }
        }
    };

    function bindHslControls() {
        document.querySelectorAll('.hsl-color-dot').forEach(dot => {
            dot.addEventListener('click', function () {
                document.querySelectorAll('.hsl-color-dot').forEach(d => {
                    d.classList.remove('active');
                    d.style.borderColor = 'transparent';
                    d.style.boxShadow = 'none';
                });
                this.classList.add('active');
                this.style.borderColor = '#fff';
                this.style.boxShadow = '0 0 8px ' + (this.style.backgroundColor || '#fff');

                activeHslColor = this.dataset.color;
                const rangeGroup = document.getElementById('hslCustomRangeGroup');
                const swatch = document.getElementById('hslPickedColorSwatch');
                const lbl = document.getElementById('hslActiveColorLabel');
                const code = document.getElementById('hslActiveColorCode');

                if (activeHslColor === 'custom') {
                    if (rangeGroup) rangeGroup.style.display = 'block';
                    if (window.customColorState && window.customColorState.active) {
                        const hex = window.customColorState.hex || '#38bdf8';
                        updateCustomColorDisplay(hex);
                        applyCustomColorSliderValues(window.customColorState);
                    } else {
                        updateCustomColorDisplay('#38BDF8');
                        if (lbl) lbl.style.color = '#38bdf8';
                        if (swatch) swatch.style.background = '#38bdf8';
                    }
                    return;
                }

                if (rangeGroup) rangeGroup.style.display = 'none';
                const colorHex = hslColorsHex[activeHslColor] || '#ffffff';
                if (lbl) {
                    lbl.textContent = hslColorNames[activeHslColor] || activeHslColor;
                    lbl.style.color = colorHex;
                }
                if (swatch) {
                    swatch.style.background = colorHex;
                    swatch.style.borderColor = '#ffffff';
                }
                if (code) code.textContent = colorHex.toUpperCase();

                const hInput = document.querySelector(`.hsl-slider[data-color="${activeHslColor}"][data-type="h"]`);
                const sInput = document.querySelector(`.hsl-slider[data-color="${activeHslColor}"][data-type="s"]`);
                const lInput = document.querySelector(`.hsl-slider[data-color="${activeHslColor}"][data-type="l"]`);

                if (hInput && document.getElementById('hsl_h_slider')) document.getElementById('hsl_h_slider').value = hInput.value;
                if (sInput && document.getElementById('hsl_s_slider')) document.getElementById('hsl_s_slider').value = sInput.value;
                if (lInput && document.getElementById('hsl_l_slider')) document.getElementById('hsl_l_slider').value = lInput.value;

                if (hInput && document.getElementById('hsl_h_val')) document.getElementById('hsl_h_val').textContent = hInput.value;
                if (sInput && document.getElementById('hsl_s_val')) document.getElementById('hsl_s_val').textContent = sInput.value;
                if (lInput && document.getElementById('hsl_l_val')) document.getElementById('hsl_l_val').textContent = lInput.value;
            });
        });

        ['h', 's', 'l'].forEach(type => {
            const slider = document.getElementById(`hsl_${type}_slider`);
            if (!slider) return;
            const updateHSL = function () {
                const val = parseFloat(this.value) || 0;
                const valSpan = document.getElementById(`hsl_${type}_val`);
                if (valSpan) valSpan.textContent = val;

                if (activeHslColor === 'custom') {
                    if (!window.customColorState) {
                        window.customColorState = {
                            active: true,
                            hex: '#38BDF8',
                            h: 0.55, s: 0.8, l: 0.6,
                            shiftH: 0, shiftS: 0, shiftL: 0,
                            range: 0.20
                        };
                    }
                    if (type === 'h') window.customColorState.shiftH = val;
                    if (type === 's') window.customColorState.shiftS = val;
                    if (type === 'l') window.customColorState.shiftL = val;
                    window.customColorState.active = true;
                } else {
                    const hiddenInput = document.querySelector(`.hsl-slider[data-color="${activeHslColor}"][data-type="${type}"]`);
                    if (hiddenInput) {
                        hiddenInput.value = val;
                        hiddenInput.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                }
                if (typeof window.applyPhotoFilters === 'function') window.applyPhotoFilters();
                if (typeof window.processHSL === 'function') window.processHSL();
            };
            slider.addEventListener('input', updateHSL);
            slider.addEventListener('change', updateHSL);
        });

        const rangeSlider = document.getElementById('hsl_range_slider');
        if (rangeSlider) {
            const updateRange = function () {
                const val = parseFloat(this.value) || 20;
                const valSpan = document.getElementById('hsl_range_val');
                if (valSpan) valSpan.textContent = val + '%';
                if (window.customColorState) {
                    window.customColorState.range = val / 100.0;
                    window.customColorState.active = true;
                }
                if (typeof window.applyPhotoFilters === 'function') window.applyPhotoFilters();
                if (typeof window.processHSL === 'function') window.processHSL();
            };
            rangeSlider.addEventListener('input', updateRange);
            rangeSlider.addEventListener('change', updateRange);
        }
    }

    function initCurvesAndMasks() {
        setTimeout(() => {
            if (window.PhotoCurvesManager) {
                window.PhotoCurvesManager.init('toneCurveCanvas');
            }
            if (window.PhotoMasksManager) {
                window.PhotoMasksManager.init();
            }
        }, 200);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            bindHslControls();
            initCurvesAndMasks();
        });
    } else {
        bindHslControls();
        initCurvesAndMasks();
    }
})();
