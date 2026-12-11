/**
 * Emlak Stüdyom - Şablon Duyarlılık, Tek Satır & Logo Kontrast Motoru
 * Sorumluluk:
 *  1. Tüm çıktı formatlarında (16:9, 1:1, 4:5, 9:16) orantılı font ölçekleme (canvaScaleFont)
 *  2. Fiyat ve e-posta/iletişim alanlarında satır kırılma koruması (fitCanvaSingleLine)
 *  3. Ekran zoom ölçeğinden bağımsız tuval-piksel autoFit (autoFitCanvaTemplate)
 *  4. Koyu/açık zeminlere göre otomatik beyaz/koyu logo varyantı ve çakışmasız köşe yerleşimi
 *  5. Format oranı & dikey dönüşüm yardımcıları (getFormatMetrics)
 */
(function () {
    'use strict';

    const _whiteLogoCache = new Map();
    const _whiteLogoPending = new Map();

    function _getFormatMetrics(fullW, fullH) {
        const w = Number(fullW) || 1920;
        const h = Number(fullH) || 1080;
        const aspect = w / h;
        const isPortrait = aspect < 0.85;
        const isSquare = aspect >= 0.85 && aspect <= 1.15;
        const isLandscape = aspect > 1.15;
        const scaleX = v => (v / 1920) * w;
        const scaleY = v => (v / 1080) * h;
        const scaleMin = v => window.canvaScaleFont(v, w, h, 1920, 1080);
        const padX = isPortrait ? Math.round(w * 0.055) : Math.round(scaleX(60));
        const padY = isPortrait ? Math.round(h * 0.032) : Math.round(scaleY(45));
        return { w, h, aspect, isPortrait, isSquare, isLandscape, scaleX, scaleY, scaleMin, padX, padY };
    }
    window.getFormatMetrics = _getFormatMetrics;

    /**
     * Format oranına duyarlı akıllı punto ölçekleyici.
     * Dikey (9:16, 4:5) formatlarda genişlik 1080px olduğundan fontları 1920px boyutunda tutmaz;
     * hem taşmayı önler hem de küçük etiketler için gerçek okunabilir alt sınırı korur.
     */
    window.canvaScaleFont = function (v, fullW, fullH, baseW = 1920, baseH = 1080) {
        const w = Number(fullW) || 1920;
        const h = Number(fullH) || 1080;
        const wRatio = w / baseW;
        const hRatio = h / baseH;
        const geom = Math.sqrt(wRatio * hRatio);
        const aspect = w / h;

        let factor;
        let floorDpi = 1.0;
        if (baseW === 1080 && baseH === 1080) {
            // Afiş/Vitrin (1080x1080 bazlı) şablonlarda mobil, yatay ve yüksek DPI baskı (A4/A5/A3) ölçeği
            if (aspect < 0.72) {
                floorDpi = Math.max(0.85, geom / 1.3333);
                factor = 1.14 * floorDpi;
            } else if (aspect < 0.90) {
                floorDpi = Math.max(0.85, geom / 1.1180);
                factor = 1.04 * floorDpi;
            } else if (aspect < 1.18) {
                floorDpi = Math.max(0.85, geom);
                factor = 1.0 * floorDpi;
            } else {
                floorDpi = Math.max(0.78, geom / 1.3333);
                factor = 1.18 * floorDpi;
            }
        } else {
            // 1920x1080 bazlı şablonlarda tüm formatlar ve yüksek çözünürlüklü baskı (A4/A5/A3/HD Kare) uyumu
            if (aspect < 0.72) {
                floorDpi = geom;
                factor = Math.max(0.75, 1.15 * geom);
            } else if (aspect < 0.90) {
                floorDpi = geom / 0.8385;
                factor = Math.max(0.75, 1.04 * floorDpi);
            } else if (aspect < 1.18) {
                floorDpi = geom / 0.75;
                factor = Math.max(0.75, 0.88 * floorDpi);
            } else {
                floorDpi = geom;
                factor = Math.max(0.72, geom);
            }
        }

        let res = v * factor;

        // Küçük etiket, özellik, iletişim ve alt bilgi okunabilirlik tabanı (A4/A3 gibi büyük tuvallerle orantılı)
        if (w >= 800 && v >= 10 && v <= 28) {
            let baseMin = 19;
            if (aspect < 0.72) baseMin = 24;
            else if (aspect < 0.90) baseMin = 22;
            else if (aspect < 1.18) baseMin = 20;
            const minReadable = Math.round(baseMin * Math.max(1.0, floorDpi) * 10) / 10;
            res = Math.max(res, minReadable);
        }
        return Math.round(res * 10) / 10;
    };

    function _isPriceElement(el, text) {
        if (!el || !text) return false;
        if (el.dataset && el.dataset.fitLine === 'price') return true;
        const t = text.trim();
        if (t.length > 36) return false;
        return /^([₺$€£]\s*[\d.,]+|[\d.,]+\s*(TL|₺|\$|€|£|USD|EUR|M|BİN))$/i.test(t) ||
               (/(\d[\d.,]*\s*(TL|₺|\$|€|£))/i.test(t) && t.length <= 28);
    }

    function _isContactElement(el, text) {
        if (!el || !text) return false;
        if (el.dataset && el.dataset.fitLine === 'contact') return true;
        const t = text.trim();
        if (t.length > 90) return false;
        const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(t);
        const hasPhone = /0\s*5\d{2}[\s.-]*\d{3}/.test(t) || /\+90\s*\d{3}/.test(t);
        const hasBrand = /EMLAK\s*ST[ÜU]DYOM/i.test(t);
        return hasEmail || (hasPhone && t.length <= 65) || (hasBrand && t.includes('|'));
    }

    function _getInnerContentBox(el) {
        if (!el) return null;
        // Eğer el bir dış konum sarmalayıcısıysa ve içinde tek blok varsa gerçek kutuyu döndür
        let box = el;
        while (box && box.parentElement && !box.parentElement.classList.contains('cvr-base')) {
            const p = box.parentElement;
            const pCS = window.getComputedStyle(p);
            if (pCS.position === 'absolute' || p.style.width || pCS.display === 'flex') {
                return p;
            }
            box = p;
        }
        return el;
    }

    /**
     * Fiyat veya iletişim öğesini kendi kapsayıcısı içine tek satırda (sayıyı veya e-postayı bölmeden) sığdırır.
     */
    window.fitCanvaSingleLine = function (targetEl, kind, fullW) {
        if (!targetEl || !targetEl.closest) return;
        const box = (targetEl.tagName === 'SPAN' && targetEl.parentElement) ? targetEl.parentElement : targetEl;
        const cs = window.getComputedStyle(targetEl);
        let curFs = parseFloat(cs.fontSize) || 20;
        const dpiScale = Math.max(1.0, (Number(fullW) || 1920) / 1920);
        const minFs = (kind === 'price')
            ? Math.round(((fullW >= 1600) ? 26 : 20) * dpiScale)
            : Math.round(((fullW >= 1600) ? 16 : 14) * dpiScale);

        targetEl.style.whiteSpace = 'nowrap';
        targetEl.style.wordBreak = 'normal';
        targetEl.style.overflowWrap = 'normal';

        // Kapsayıcı iç genişliği (padding düşülmüş)
        let limitHost = box;
        if (limitHost.tagName === 'SPAN' || window.getComputedStyle(limitHost).display === 'inline-block') {
            limitHost = limitHost.parentElement || limitHost;
        }
        // Eğer kendisi inline-block ise dış kutuyu bul
        const outerWrap = _getInnerContentBox(targetEl);
        const checkWidthSource = (outerWrap && outerWrap.clientWidth > 20) ? outerWrap : limitHost;

        const getAvailableW = () => {
            if (!checkWidthSource) return 9999;
            const hostCS = window.getComputedStyle(checkWidthSource);
            const padL = parseFloat(hostCS.paddingLeft) || 0;
            const padR = parseFloat(hostCS.paddingRight) || 0;
            const cw = checkWidthSource.clientWidth || parseFloat(checkWidthSource.style.width) || 0;
            const maxW = parseFloat(hostCS.maxWidth);
            const effective = (!isNaN(maxW) && maxW > 0 && cw > maxW) ? maxW : cw;
            return effective > 20 ? Math.max(40, effective - padL - padR - 4) : 9999;
        };

        const doesFit = () => {
            const availW = getAvailableW();
            if (checkWidthSource === targetEl) {
                const cw = targetEl.clientWidth || availW;
                return targetEl.scrollWidth <= cw + 1;
            }
            if (checkWidthSource === box) {
                const bw = box.clientWidth || 9999;
                return targetEl.scrollWidth <= availW + 1 && box.scrollWidth <= bw + 1;
            }
            return Math.max(targetEl.scrollWidth, box.scrollWidth) <= availW + 1;
        };

        for (let step = 0; step < 10; step++) {
            if (doesFit()) return;
            if (curFs <= minFs) break;
            curFs = Math.max(minFs, Math.round(curFs * 0.90 * 10) / 10);
            targetEl.style.fontSize = curFs + 'px';
            if (box !== targetEl && box.style && box.style.fontSize) {
                box.style.fontSize = curFs + 'px';
            }
        }

        // İletişim "MARKA | eposta" biçimindeyse ve minFs'de hâlâ sığmıyorsa yalnızca "|" ayracı üzerinden 2 temiz satıra kır
        if (kind === 'contact') {
            const rawTxt = (targetEl.textContent || '').trim();
            const availW = getAvailableW();
            if (targetEl.scrollWidth > availW + 2 && rawTxt.includes(' | ') && !targetEl.querySelector('br')) {
                const parts = rawTxt.split(' | ');
                if (parts.length === 2 && !targetEl.querySelector('*')) {
                    targetEl.style.whiteSpace = 'normal';
                    targetEl.style.lineHeight = '1.25';
                    targetEl.textContent = '';
                    const s1 = document.createElement('span');
                    s1.style.whiteSpace = 'nowrap';
                    s1.textContent = parts[0];
                    const br = document.createElement('br');
                    const s2 = document.createElement('span');
                    s2.style.whiteSpace = 'nowrap';
                    s2.textContent = parts[1];
                    targetEl.appendChild(s1);
                    targetEl.appendChild(br);
                    targetEl.appendChild(s2);
                    // İkinci satır da dar kutuya sığsın
                    for (let i = 0; i < 5; i++) {
                        if (Math.max(s1.scrollWidth, s2.scrollWidth) <= availW + 1 || curFs <= 13) break;
                        curFs = Math.max(13, Math.round(curFs * 0.90 * 10) / 10);
                        targetEl.style.fontSize = curFs + 'px';
                    }
                }
            }
        }
    };

    function _parseBgColorLuminance(bgStr) {
        if (!bgStr || bgStr === 'transparent' || bgStr === 'none') return null;
        // İlk rgba/rgb veya hex rengini yakala (linear-gradient / radial-gradient dahil)
        const rgbaMatches = bgStr.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/gi);
        if (rgbaMatches && rgbaMatches.length) {
            let total = 0, count = 0;
            for (let i = 0; i < Math.min(rgbaMatches.length, 3); i++) {
                const m = rgbaMatches[i].match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
                if (!m) continue;
                const a = (m[4] !== undefined) ? parseFloat(m[4]) : 1;
                if (a < 0.25) continue;
                const r = parseInt(m[1], 10);
                const g = parseInt(m[2], 10);
                const b = parseInt(m[3], 10);
                total += (r * 299 + g * 587 + b * 114) / 1000;
                count++;
            }
            if (count > 0) return total / count;
        }
        const hexMatches = bgStr.match(/#([0-9a-fA-F]{3,6})/g);
        if (hexMatches && hexMatches.length) {
            let h = hexMatches[0].slice(1);
            if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
            const r = parseInt(h.slice(0, 2), 16);
            const g = parseInt(h.slice(2, 4), 16);
            const b = parseInt(h.slice(4, 6), 16);
            return (r * 299 + g * 587 + b * 114) / 1000;
        }
        return null;
    }

    function _sampleImageZoneLuminance(photoNode, vx, vy, zoom, cRect) {
        try {
            let imgEl = photoNode.querySelector && photoNode.querySelector('img');
            let bgUrl = '';
            if (!imgEl || !imgEl.complete || !imgEl.naturalWidth) {
                const bgImg = window.getComputedStyle(photoNode).backgroundImage || '';
                const m = bgImg.match(/url\(["']?([^"')]+)["']?\)/i);
                if (m && m[1]) bgUrl = m[1];
            }
            const rect = photoNode.getBoundingClientRect();
            if (!rect || rect.width < 10 || rect.height < 10) return 85;
            const relX = Math.max(0, Math.min(1, (vx - rect.left) / rect.width));
            const relY = Math.max(0, Math.min(1, (vy - rect.top) / rect.height));
            const sampleImg = (srcImg) => {
                const sw = srcImg.naturalWidth || srcImg.width;
                const sh = srcImg.naturalHeight || srcImg.height;
                if (!sw || !sh) return 85;
                const sc = document.createElement('canvas');
                sc.width = 8; sc.height = 8;
                const sctx = sc.getContext('2d');
                const sx = Math.max(0, Math.min(sw - 8, Math.floor(relX * sw) - 4));
                const sy = Math.max(0, Math.min(sh - 8, Math.floor(relY * sh) - 4));
                sctx.drawImage(srcImg, sx, sy, Math.min(8, sw), Math.min(8, sh), 0, 0, 8, 8);
                const d = sctx.getImageData(0, 0, 8, 8).data;
                let sum = 0;
                for (let i = 0; i < d.length; i += 4) {
                    sum += (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000;
                }
                return sum / (d.length / 4);
            };
            if (imgEl && imgEl.complete && imgEl.naturalWidth) {
                return sampleImg(imgEl);
            }
            if (bgUrl) {
                const tmp = new Image();
                tmp.crossOrigin = 'anonymous';
                tmp.src = bgUrl;
                if (tmp.complete && tmp.naturalWidth) {
                    return sampleImg(tmp);
                }
            }
        } catch (e) {}
        return 85;
    }

    function _getEffectiveZ(el, stopAt) {
        let cur = el;
        while (cur && cur !== stopAt && cur !== document.body) {
            const z = window.getComputedStyle(cur).zIndex;
            if (z !== 'auto' && z !== '') {
                const zi = parseInt(z, 10);
                if (!isNaN(zi)) return zi;
            }
            cur = cur.parentElement;
        }
        return 0;
    }

    function _samplePointLuminance(scope, cRect, zoom, baseLum, allNodes, vx, vy) {
        let lum = baseLum;
        const layers = [];
        for (let i = 0; i < allNodes.length; i++) {
            const n = allNodes[i];
            if (!n || n.id === 'elLogo' || (n.closest && n.closest('#elLogo'))) continue;
            const nCS = window.getComputedStyle(n);
            if (nCS.display === 'none' || nCS.visibility === 'hidden' || parseFloat(nCS.opacity || '1') < 0.08) continue;
            const nr = n.getBoundingClientRect();
            if (nr.width < 12 * zoom || nr.height < 12 * zoom) continue;
            if (vx >= nr.left && vx <= nr.right && vy >= nr.top && vy <= nr.bottom) {
                const isPhoto = (n.id === 'photo-layer' || n.classList.contains('photo-panel') || n.classList.contains('kolaj-foto'));
                let candidate = null;
                if (isPhoto) {
                    candidate = _sampleImageZoneLuminance(n, vx, vy, zoom, cRect);
                } else if (n.id === 'shadow-overlay') {
                    const shLum = _parseBgColorLuminance(nCS.backgroundImage) ?? _parseBgColorLuminance(nCS.backgroundColor);
                    if (shLum !== null) candidate = (lum !== null) ? Math.min(lum, shLum + 25) : shLum + 25;
                } else {
                    candidate = _parseBgColorLuminance(nCS.backgroundColor) ??
                                _parseBgColorLuminance(nCS.backgroundImage) ??
                                _parseBgColorLuminance(n.style && n.style.background) ??
                                _parseBgColorLuminance(n.getAttribute && n.getAttribute('fill'));
                }
                if (candidate !== null) {
                    layers.push({
                        z: _getEffectiveZ(n, scope),
                        order: i,
                        lum: candidate
                    });
                }
            }
        }
        if (layers.length > 0) {
            layers.sort((a, b) => (a.z - b.z) || (a.order - b.order));
            lum = layers[layers.length - 1].lum;
        }
        return (lum === null) ? 90 : lum;
    }

    function _sampleZoneLuminance(scope, xCanvas, yCanvas, wCanvas, hCanvas, fullW, fullH) {
        if (!scope) return 40;
        const cRect = scope.getBoundingClientRect();
        if (!cRect || cRect.width < 10) return 90;
        const zoom = cRect.width / (fullW || scope.offsetWidth || 1920);

        const baseNode = scope.querySelector('.cvr-base') || scope;
        const baseCS = window.getComputedStyle(baseNode);
        const baseLum = _parseBgColorLuminance(baseCS.backgroundColor) ??
                        _parseBgColorLuminance(baseCS.backgroundImage) ??
                        _parseBgColorLuminance(baseNode.style.background);

        const allNodes = scope.querySelectorAll('div, svg, rect, polygon, path, section');
        const pts = [
            [0.5, 0.5],
            [0.22, 0.22],
            [0.78, 0.22],
            [0.22, 0.78],
            [0.78, 0.78]
        ];
        let minL = 255;
        let centerL = 90;
        pts.forEach((pt, idx) => {
            const vx = cRect.left + (xCanvas + wCanvas * pt[0]) * zoom;
            const vy = cRect.top + (yCanvas + hCanvas * pt[1]) * zoom;
            const l = _samplePointLuminance(scope, cRect, zoom, baseLum, allNodes, vx, vy);
            if (idx === 0) centerL = l;
            if (l < minL) minL = l;
        });
        // Yarısı kenar boşluğu, yarısı koyu fotoğraf olan köşelerde koyu ağırlıklı karar ver
        return { score: Math.min(centerL, (centerL * 0.65 + minL * 0.35)), minL, centerL };
    }

    function _loadWhiteLogoDataUrl(origSrc, onReady) {
        if (!origSrc) return;
        if (_whiteLogoCache.has(origSrc)) {
            onReady(_whiteLogoCache.get(origSrc));
            return;
        }
        if (_whiteLogoPending.has(origSrc)) {
            _whiteLogoPending.get(origSrc).push(onReady);
            return;
        }
        _whiteLogoPending.set(origSrc, [onReady]);

        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            try {
                const c = document.createElement('canvas');
                c.width = img.naturalWidth || img.width || 400;
                c.height = img.naturalHeight || img.height || 260;
                const ctx = c.getContext('2d');
                ctx.drawImage(img, 0, 0, c.width, c.height);
                ctx.globalCompositeOperation = 'source-in';
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, c.width, c.height);
                const dataUrl = c.toDataURL('image/png');
                _whiteLogoCache.set(origSrc, dataUrl);
                const cbs = _whiteLogoPending.get(origSrc) || [];
                _whiteLogoPending.delete(origSrc);
                cbs.forEach(cb => cb(dataUrl));
            } catch (e) {
                _whiteLogoPending.delete(origSrc);
                onReady(null);
            }
        };
        img.onerror = () => {
            _whiteLogoPending.delete(origSrc);
            onReady(null);
        };
        img.src = origSrc;
    }

    /**
     * Koyu arka planda varsayılan Emlak Stüdyom logosunu (logo.png & logo-icon.png) otomatik beyaza çevirir,
     * html2canvas export ile %100 uyumlu olacak şekilde gerçek PNG veri URL'sine dönüştürür.
     */
    function _tintLogoElement(imgEl, isDarkBg) {
        if (!imgEl) return;
        const currentSrc = imgEl.getAttribute('src') || imgEl.src || '';
        const origSrc = imgEl.dataset.origLogoSrc ||
            (currentSrc.includes('logo-icon.png') ? 'assets/logo/logo-icon.png' :
             currentSrc.includes('logo.png') ? 'assets/logo/logo.png' : '');
        if (!origSrc) return;
        imgEl.dataset.origLogoSrc = origSrc;

        if (!isDarkBg) {
            imgEl.style.filter = '';
            if (imgEl.getAttribute('src') !== origSrc) {
                imgEl.setAttribute('src', origSrc);
            }
            return;
        }

        _loadWhiteLogoDataUrl(origSrc, (whiteUrl) => {
            if (!imgEl.isConnected) return;
            if (whiteUrl) {
                imgEl.setAttribute('src', whiteUrl);
                imgEl.style.filter = 'drop-shadow(0 2px 6px rgba(0,0,0,0.45))';
            } else {
                // file:// güvenlik kısıtı durumunda CSS fallback
                imgEl.style.filter = 'brightness(0) invert(1) drop-shadow(0 2px 6px rgba(0,0,0,0.45))';
            }
        });
    }

    function _collectLogoObstacles(scope, cRect, zoom, fullW, fullH) {
        const obstacles = [];
        if (!scope || !cRect || !cRect.width) return obstacles;
        const seen = new Set();
        const pushRect = (domRect) => {
            if (!domRect || domRect.width < 4 || domRect.height < 4) return;
            const rw = domRect.width / zoom;
            const rh = domRect.height / zoom;
            // Tüm ekranı kaplayan arka plan sarmalayıcılarını engel sayma
            if (rw > fullW * 0.88 && rh > fullH * 0.45) return;
            const l = (domRect.left - cRect.left) / zoom;
            const t = (domRect.top - cRect.top) / zoom;
            const key = Math.round(l) + ':' + Math.round(t) + ':' + Math.round(rw) + ':' + Math.round(rh);
            if (seen.has(key)) return;
            seen.add(key);
            obstacles.push({ l, t, r: l + rw, b: t + rh });
        };

        // Standart, Kolaj ve Canva üzerindeki görünür tüm metin, rozet, fiyat ve iletişim öğelerini tara
        const selectors = [
            '#elBadge', '#elPrice', '#elDetails', '#elWatermark',
            '.editable-text', '[data-bilgi]', '.canva-generated', '.kolaj-yazi'
        ].join(',');

        scope.querySelectorAll(selectors).forEach(el => {
            if (!el || el.id === 'elLogo' || (el.closest && el.closest('#elLogo'))) return;
            if (el.classList && (el.classList.contains('photo-panel') || el.classList.contains('kolaj-foto') || el.classList.contains('cvr-base'))) return;
            const cs = window.getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) return;
            const txt = (el.textContent || '').trim();
            if (!txt && !el.querySelector('img')) return;
            const r = el.getBoundingClientRect();
            // Geniş sarmalayıcı (.canva-generated / .kolaj-yazi / #elDetails) ise içindeki yaprak öğeleri dar ölç
            if ((r.width / zoom) > fullW * 0.65 && el.children && el.children.length > 0 && el.id !== 'elDetails' && el.id !== 'elPrice' && el.id !== 'elBadge') {
                return;
            }
            pushRect(r);
        });

        // .editable-text olmayan statik etiket / rozet / başlık / alt yazı yapraklarını da yakala
        // Not: .photo-panel içindeki köşe etiketleri ("ÖZEL MİMARİ", "+") da engel olarak algılanır!
        const layerRoots = [
            scope.querySelector('#canva-render-layer'),
            scope.querySelector('#kolaj-wrapper')
        ].filter(Boolean);

        layerRoots.forEach(root => {
            const rootCS = window.getComputedStyle(root);
            if (rootCS.display === 'none' || rootCS.visibility === 'hidden') return;
            root.querySelectorAll('div, span, p, h1, h2, h3, img').forEach(node => {
                if (!node || node.id === 'elLogo' || (node.closest && (node.closest('#elLogo') || node.closest('.slot-photo-change-btn')))) return;
                if (node.classList && (node.classList.contains('photo-panel') || node.classList.contains('kolaj-foto') || node.classList.contains('photo-inner-zoom') || node.classList.contains('kolaj-inner-zoom'))) return;
                const nCS = window.getComputedStyle(node);
                if (nCS.display === 'none' || nCS.visibility === 'hidden' || parseFloat(nCS.opacity || '1') < 0.05) return;
                if (node.tagName === 'IMG') {
                    if (node.closest && node.closest('.photo-panel, .kolaj-foto')) return;
                    pushRect(node.getBoundingClientRect());
                    return;
                }
                const nr = node.getBoundingClientRect();
                const nw = nr.width / zoom;
                const nh = nr.height / zoom;
                const txt = (node.textContent || '').trim();
                if (!txt) return;
                // Tam genişlikte ortalanmış yatay alt/üst iletişim & bilgi şeritlerini tam satır engel say
                if (nw >= fullW * 0.70 && nh <= 135 && nh >= 16) {
                    pushRect(nr);
                }
                const hasDirectText = Array.from(node.childNodes).some(cn => cn.nodeType === 3 && cn.nodeValue && cn.nodeValue.trim().length > 0);
                if (!hasDirectText && node.children.length > 0) return;
                pushRect(nr);
            });
        });

        return obstacles;
    }

    function _findSafeLogoPlacement(obstacles, fullW, fullH, baseW, aspectRatio, margin) {
        const trySizes = [
            { lw: baseW, pad: 18 },
            { lw: Math.max(64, Math.round(baseW * 0.80)), pad: 14 },
            { lw: Math.max(52, Math.round(baseW * 0.62)), pad: 10 }
        ];

        const overlapArea = (c, lw, lh, pad) => {
            let area = 0;
            for (let i = 0; i < obstacles.length; i++) {
                const o = obstacles[i];
                const ix = Math.max(0, Math.min(c.l + lw, o.r + pad) - Math.max(c.l, o.l - pad));
                const iy = Math.max(0, Math.min(c.t + lh, o.b + pad) - Math.max(c.t, o.t - pad));
                if (ix > 0 && iy > 0) area += ix * iy;
            }
            return area;
        };

        const buildPerimeterCandidates = (lw, lh) => {
            const maxX = Math.max(margin, fullW - margin - lw);
            const maxY = Math.max(margin, fullH - margin - lh);
            const cx = Math.round((fullW - lw) * 0.5);
            const list = [
                // 1. Öncelik: 4 Dış Köşe
                { l: maxX, t: maxY, style: { left: 'auto', top: 'auto', right: margin + 'px', bottom: margin + 'px' } },
                { l: maxX, t: margin, style: { left: 'auto', top: margin + 'px', right: margin + 'px', bottom: 'auto' } },
                { l: margin, t: margin, style: { left: margin + 'px', top: margin + 'px', right: 'auto', bottom: 'auto' } },
                { l: margin, t: maxY, style: { left: margin + 'px', top: 'auto', right: 'auto', bottom: margin + 'px' } }
            ];

            // 2. Öncelik: Üst/alt şeritli şablonlarda kenar köşelerinden içeri kaydırılmış köşe adayları (görsel ortasına girmez)
            const edgeInsets = [78, 122, 168];
            edgeInsets.forEach(off => {
                const insetT = Math.min(maxY, margin + off);
                const insetB = Math.max(margin, maxY - off);
                const bottomCss = margin + off;
                list.push(
                    { l: maxX, t: insetT, style: { left: 'auto', top: insetT + 'px', right: margin + 'px', bottom: 'auto' } },
                    { l: margin, t: insetT, style: { left: margin + 'px', top: insetT + 'px', right: 'auto', bottom: 'auto' } },
                    { l: maxX, t: insetB, style: { left: 'auto', top: 'auto', right: margin + 'px', bottom: bottomCss + 'px' } },
                    { l: margin, t: insetB, style: { left: margin + 'px', top: 'auto', right: 'auto', bottom: bottomCss + 'px' } }
                );
            });

            // 3. Öncelik: Fotoğraf penceresi (.photo-panel) köşeleri (yalnızca panel kenarları)
            const cc = document.getElementById('canvas-container');
            if (cc) {
                const cRect = cc.getBoundingClientRect();
                const zoom = (cRect.width && fullW) ? (cRect.width / fullW) : 1;
                const pPad = Math.max(16, Math.round(margin * 0.55));
                cc.querySelectorAll('#canva-render-layer .photo-panel').forEach(panel => {
                    const pr = panel.getBoundingClientRect();
                    if (!pr || pr.width < 120 || pr.height < 90) return;
                    const pl = Math.round((pr.left - cRect.left) / zoom);
                    const pt = Math.round((pr.top - cRect.top) / zoom);
                    const prRight = Math.round((pr.right - cRect.left) / zoom);
                    const pb = Math.round((pr.bottom - cRect.top) / zoom);
                    if (prRight - pl < lw + pPad * 2 || pb - pt < lh + pPad * 2) return;
                    const pxR = Math.max(margin, Math.min(maxX, prRight - lw - pPad));
                    const pxL = Math.max(margin, Math.min(maxX, pl + pPad));
                    const pyB = Math.max(margin, Math.min(maxY, pb - lh - pPad));
                    const pyT = Math.max(margin, Math.min(maxY, pt + pPad));
                    list.push(
                        { l: pxR, t: pyB, style: { left: pxR + 'px', top: pyB + 'px', right: 'auto', bottom: 'auto' } },
                        { l: pxR, t: pyT, style: { left: pxR + 'px', top: pyT + 'px', right: 'auto', bottom: 'auto' } },
                        { l: pxL, t: pyB, style: { left: pxL + 'px', top: pyB + 'px', right: 'auto', bottom: 'auto' } },
                        { l: pxL, t: pyT, style: { left: pxL + 'px', top: pyT + 'px', right: 'auto', bottom: 'auto' } }
                    );
                });
            }

            // 4. Öncelik: Üst/Alt kenar ortası (asla görsel gövde ortası değil)
            list.push(
                { l: cx, t: margin, style: { left: cx + 'px', top: margin + 'px', right: 'auto', bottom: 'auto' } },
                { l: cx, t: maxY, style: { left: cx + 'px', top: 'auto', right: 'auto', bottom: margin + 'px' } }
            );
            return list;
        };

        // Tüm boyutlarda önce çakışmasız köşe/kenar ara (logo görselin ortasına düşmesin)
        for (let sIdx = 0; sIdx < trySizes.length; sIdx++) {
            const { lw, pad } = trySizes[sIdx];
            const lh = Math.max(40, Math.round(lw * aspectRatio));
            const candidates = buildPerimeterCandidates(lw, lh);
            const zeroHit = candidates.find(c => overlapArea(c, lw, lh, pad) === 0);
            if (zeroHit) {
                return { chosen: zeroHit, lw, lh, area: 0 };
            }
        }

        // Çakışmasız köşe bulunamadıysa orta ölçekte en az çakışan köşe/kenarı seç
        const fallbackSize = trySizes[1] || trySizes[0];
        const lw = fallbackSize.lw;
        const pad = fallbackSize.pad;
        const lh = Math.max(40, Math.round(lw * aspectRatio));
        const candidates = buildPerimeterCandidates(lw, lh);
        let best = candidates[0];
        let bestArea = Infinity;
        candidates.forEach(c => {
            const a = overlapArea(c, lw, lh, pad);
            if (a < bestArea) {
                bestArea = a;
                best = c;
            }
        });
        return { chosen: best, lw, lh, area: bestArea };
    }

    function _resolveDefaultLogoUrl() {
        const isUsable = (u) => {
            if (!u || typeof u !== 'string') return false;
            const s = u.trim();
            if (!s || s === 'null' || s === 'undefined' || s === window.location.href || s.endsWith('/app.html')) return false;
            return s.startsWith('data:image/') || s.startsWith('blob:') || s.startsWith('http://') || s.startsWith('https://') || s.startsWith('assets/') || s.startsWith('./assets/');
        };
        if (isUsable(window.companyLogo)) return window.companyLogo;
        if (window.PhotoStagingArchive && typeof window.PhotoStagingArchive.getCurrentLogoUrl === 'function') {
            const stLogo = window.PhotoStagingArchive.getCurrentLogoUrl();
            if (isUsable(stLogo)) return stLogo;
        }
        try {
            const brandKey = typeof window.getScopedStorageKey === 'function' ? window.getScopedStorageKey('canvaBrandTemplates') : 'canvaBrandTemplates';
            const brands = JSON.parse(localStorage.getItem(brandKey) || '[]');
            if (Array.isArray(brands) && brands.length > 0 && isUsable(brands[0].logo)) {
                return brands[0].logo;
            }
        } catch (e) {}
        return 'assets/logo/logo.png';
    }

    window.ensureDefaultTemplateLogo = function (rootEl) {
        try {
            if (window._userClearedLogo === true) return false;
            const canvaLayer = document.getElementById('canva-render-layer') || rootEl;
            const hasCanvaNodes = !!(canvaLayer && canvaLayer.style.display !== 'none' && canvaLayer.children && canvaLayer.children.length > 0);
            const hasKolaj = !!document.getElementById('kolaj-wrapper');
            const hasStandart = !!(typeof window.activeLayout === 'string' && window.activeLayout.trim().length > 0);
            const hasTemplate = !!(window.isCanvaMode || hasCanvaNodes || hasKolaj || hasStandart);
            if (!hasTemplate) return false;

            const elLogo = document.getElementById('elLogo');
            if (!elLogo) return false;
            const elImg = elLogo.querySelector('img') || elLogo.querySelector('#elLogoImg');
            const isValidImgSrc = (u) => {
                if (!u || typeof u !== 'string') return false;
                const s = u.trim();
                if (!s || s === 'null' || s === 'undefined' || s === window.location.href || s.endsWith('/app.html') || s.includes('empty')) return false;
                return s.startsWith('data:image/') || s.startsWith('blob:') || s.startsWith('http://') || s.startsWith('https://') || s.startsWith('assets/') || s.startsWith('./assets/');
            };

            const existingRaw = (elImg && (elImg.getAttribute('src') || elImg.src)) || elLogo.getAttribute('src') || elLogo.src || '';
            const hasExisting = isValidImgSrc(existingRaw);
            const targetUrl = hasExisting ? existingRaw : _resolveDefaultLogoUrl();

            if (!hasExisting) {
                window.companyLogo = targetUrl;
                if (elImg) {
                    elImg.src = targetUrl;
                    elImg.style.display = 'block';
                    elImg.style.visibility = 'visible';
                }
                try { elLogo.src = targetUrl; } catch (e) {}
                if (typeof window.syncLogoUI === 'function') {
                    window.syncLogoUI(targetUrl);
                }
            } else if (elImg) {
                elImg.style.display = 'block';
                elImg.style.visibility = 'visible';
            }

            elLogo.style.display = 'block';
            elLogo.style.visibility = 'visible';
            elLogo.style.opacity = '1';
            elLogo.style.zIndex = '99999';

            const cc = document.getElementById('canvas-container');
            if (cc && cc.lastElementChild !== elLogo) {
                cc.appendChild(elLogo);
            }
            return true;
        } catch (err) {
            return false;
        }
    };

    function _getOuterFrameSafeMargin(container, cSize) {
        let safeMargin = 0;
        const w = cSize.w || 1920;
        const h = cSize.h || 1080;
        const frameScale = Math.max(0.75, Math.sqrt((w / 1920) * (h / 1080)));

        // 1. Dış Çerçeve & Neon Overlay (#tplOuterFrame) aktifse iç sınır + köşe/neon boşluğunu hesapla
        const tf = document.getElementById('tplOuterFrame');
        const tfCfg = (window.TemplateFrame && window.TemplateFrame.config) ? window.TemplateFrame.config : null;
        if (tf && tf.style.display !== 'none' && (!tfCfg || tfCfg.enabled !== false)) {
            const rawLeft = parseFloat(tf.style.left);
            const rawTop = parseFloat(tf.style.top);
            const rawRight = parseFloat(tf.style.right);
            const rawBottom = parseFloat(tf.style.bottom);
            const insetVal = [rawLeft, rawTop, rawRight, rawBottom].find(v => !isNaN(v) && v >= 0);
            const frameInset = (insetVal !== undefined)
                ? insetVal
                : Math.round(((tfCfg && tfCfg.inset !== undefined) ? parseFloat(tfCfg.inset) : 36) * frameScale);
            const rawBw = parseFloat(tf.style.borderWidth);
            const bw = !isNaN(rawBw)
                ? rawBw
                : Math.max(1, ((tfCfg && tfCfg.borderWidth !== undefined) ? parseFloat(tfCfg.borderWidth) : 2) * frameScale);
            const rawBr = parseFloat(tf.style.borderRadius);
            const br = !isNaN(rawBr)
                ? rawBr
                : Math.round(((tfCfg && tfCfg.borderRadius !== undefined) ? parseFloat(tfCfg.borderRadius) : 20) * frameScale);
            const glow = (tfCfg && tfCfg.glowSize !== undefined)
                ? Math.round(parseFloat(tfCfg.glowSize) * frameScale)
                : Math.round(20 * frameScale);

            const innerGap = Math.max(
                Math.round(22 * frameScale),
                Math.round(br * 0.48) + Math.round(8 * frameScale),
                Math.round(glow * 0.45) + Math.round(8 * frameScale)
            );
            safeMargin = Math.max(safeMargin, Math.ceil(frameInset + bw + innerGap));
        }

        // 2. Şablon içi büyük dış çerçeve varsa (inline outer border) onu da dikkate al
        const scope = container || document;
        scope.querySelectorAll('#canva-render-layer [data-tpl-inline-outer="true"], #canva-render-layer .glowing-neon-border').forEach(node => {
            const nCS = window.getComputedStyle(node);
            if (nCS.display === 'none' || nCS.visibility === 'hidden' || parseFloat(nCS.opacity || '1') < 0.05) return;
            const nw = node.offsetWidth || parseFloat(nCS.width) || 0;
            const nh = node.offsetHeight || parseFloat(nCS.height) || 0;
            if (nw < w * 0.85 || nh < h * 0.85) return;
            const nInset = Math.max(parseFloat(nCS.left) || 0, parseFloat(nCS.top) || 0, 0);
            const nBw = Math.max(parseFloat(nCS.borderLeftWidth) || 0, parseFloat(nCS.borderTopWidth) || 0, 1);
            const nBr = Math.max(parseFloat(nCS.borderTopLeftRadius) || 0, 0);
            const innerGap = Math.max(Math.round(20 * frameScale), Math.round(nBr * 0.48) + Math.round(8 * frameScale));
            safeMargin = Math.max(safeMargin, Math.ceil(nInset + nBw + innerGap));
        });

        return safeMargin;
    }

    window.applyAdaptiveLogoStyle = function (rootEl, fullW, fullH) {
        try {
            if (typeof window.ensureDefaultTemplateLogo === 'function') {
                window.ensureDefaultTemplateLogo(rootEl);
            }
            const container = document.getElementById('canvas-container') || rootEl || document.getElementById('canva-render-layer');
            const cSize = {
                w: Number(fullW) || (container ? (parseInt(container.style.width, 10) || container.offsetWidth) : 1920) || 1920,
                h: Number(fullH) || (container ? (parseInt(container.style.height, 10) || container.offsetHeight) : 1080) || 1080
            };

            // 1. Elit vb. şablon içi inline logo-icon.png kontrastı & ezilme önlemi
            const canvaLayer = document.getElementById('canva-render-layer') || rootEl;
            if (canvaLayer && container) {
                const cRectIcon = container.getBoundingClientRect();
                const zIcon = (cRectIcon.width && cSize.w) ? (cRectIcon.width / cSize.w) : 1;
                canvaLayer.querySelectorAll('img[src*="logo-icon.png"], img[data-orig-logo-src*="logo-icon.png"]').forEach(iconImg => {
                    iconImg.style.flexShrink = '0';
                    const box = iconImg.closest('.canva-generated, div');
                    const br = (box || iconImg).getBoundingClientRect();
                    const lx = (br.left - cRectIcon.left) / zIcon;
                    const ly = (br.top - cRectIcon.top) / zIcon;
                    const lw = (br.width / zIcon) || 60;
                    const lh = (br.height / zIcon) || 30;
                    const zInfo = _sampleZoneLuminance(container, lx, ly, lw, lh, cSize.w, cSize.h);
                    const lum = (typeof zInfo === 'object' && zInfo !== null) ? zInfo.score : zInfo;
                    _tintLogoElement(iconImg, lum < 145);
                });
            }

            // 2. Tuvaldeki #elLogo görünürlüğü ve çakışma koruması
            const elLogo = document.getElementById('elLogo');
            if (!elLogo || elLogo.style.display === 'none' || elLogo.style.visibility === 'hidden') return;
            const elImg = elLogo.querySelector('img') || elLogo.querySelector('#elLogoImg');
            if (!elImg) return;
            const isCustomCompany = (typeof window.companyLogo === 'string' && window.companyLogo.trim().length > 0 && !window.companyLogo.includes('assets/logo/logo.png'));
            const rawAttr = elImg.getAttribute('src') || elLogo.src || '';
            const origAttr = elImg.dataset.origLogoSrc || '';
            const isDefaultLogo = !isCustomCompany && (rawAttr.includes('assets/logo/logo.png') || origAttr.includes('assets/logo/logo.png'));

            const curGeom = Math.max(0.72, Math.sqrt((cSize.w / 1920) * (cSize.h / 1080)));
            if (!elLogo.dataset.origLogoW) {
                const rawStyleW = parseInt(elLogo.style.width, 10) || 100;
                if (elLogo.dataset.userDragged === '1' || rawStyleW > 105) {
                    elLogo.dataset.origLogoW = String(rawStyleW);
                    elLogo.dataset.origLogoGeom = String(curGeom);
                } else {
                    elLogo.dataset.origLogoW = '130';
                    elLogo.dataset.origLogoGeom = '1';
                }
            }
            if (!elImg.complete && !elImg.dataset.adaptiveOnloadBound) {
                elImg.dataset.adaptiveOnloadBound = '1';
                elImg.addEventListener('load', () => {
                    if (typeof window.applyAdaptiveLogoStyle === 'function') {
                        window.applyAdaptiveLogoStyle(container);
                    }
                }, { once: true });
            }
            const rawBaseLogoW = parseInt(elLogo.dataset.origLogoW, 10) || Math.round(cSize.w * 0.10);
            const origLogoGeom = parseFloat(elLogo.dataset.origLogoGeom) || 1.0;
            const baseLogoW = Math.round(rawBaseLogoW * (curGeom / origLogoGeom));
            const natRatio = (elImg.naturalWidth && elImg.naturalHeight)
                ? (elImg.naturalHeight / elImg.naturalWidth)
                : ((elLogo.offsetWidth && elLogo.offsetHeight) ? (elLogo.offsetHeight / elLogo.offsetWidth) : 0.65);
            const baseMargin = Math.max(24, Math.round(Math.min(cSize.w, cSize.h) * 0.028));
            const frameSafeMargin = _getOuterFrameSafeMargin(container, cSize);
            const margin = Math.max(baseMargin, frameSafeMargin);

            let finalX = elLogo.offsetLeft || (cSize.w - margin - baseLogoW);
            let finalY = elLogo.offsetTop || (cSize.h - margin - Math.round(baseLogoW * natRatio));
            let finalW = baseLogoW;
            let finalH = Math.round(baseLogoW * natRatio);

            // Kullanıcı logoyu elle sürüklemediyse tüm katmanlardan kaçan güvenli boş alan seç
            if (container && elLogo.dataset.userDragged !== '1') {
                const cRect = container.getBoundingClientRect();
                const zoom = (cRect.width && cSize.w) ? (cRect.width / cSize.w) : 1;
                const obstacles = _collectLogoObstacles(container, cRect, zoom, cSize.w, cSize.h);
                const placed = _findSafeLogoPlacement(obstacles, cSize.w, cSize.h, baseLogoW, natRatio, margin);
                if (placed && placed.chosen) {
                    elLogo.style.width = placed.lw + 'px';
                    elLogo.style.left = placed.chosen.style.left;
                    elLogo.style.top = placed.chosen.style.top;
                    elLogo.style.right = placed.chosen.style.right;
                    elLogo.style.bottom = placed.chosen.style.bottom;
                    finalX = placed.chosen.l;
                    finalY = placed.chosen.t;
                    finalW = placed.lw;
                    finalH = placed.lh;
                }
            }

            const zRes = container ? _sampleZoneLuminance(container, finalX, finalY, finalW, finalH, cSize.w, cSize.h) : { score: 100, minL: 100, centerL: 100 };
            const cornerLum = (typeof zRes === 'object' && zRes !== null) ? zRes.score : zRes;
            const minZoneLum = (typeof zRes === 'object' && zRes !== null) ? zRes.minL : cornerLum;

            if (isDefaultLogo) {
                elImg.dataset.origLogoSrc = 'assets/logo/logo.png';
                const isDark = cornerLum < 152;
                _tintLogoElement(elImg, isDark);
                if (!isDark && minZoneLum < 95) {
                    // Açık kenar boşluğu + koyu fotoğraf sınırında koyu logonun okunurluğunu koru
                    elImg.style.filter = 'drop-shadow(0 0 8px rgba(255,255,255,0.95)) drop-shadow(0 1px 4px rgba(255,255,255,0.85))';
                }
                elLogo.style.background = '';
                elLogo.style.padding = '';
                elLogo.style.borderRadius = '0';
            }

            if (typeof window.repositionSlotPhotoButtons === 'function') {
                window.repositionSlotPhotoButtons(container);
            }
        } catch (err) {
            console.warn('applyAdaptiveLogoStyle uyarısı:', err);
        }
    };

    window.tintDefaultLogoForZone = function (imgEl, container, x, y, w, h) {
        try {
            if (!imgEl || !container) return;
            const cSize = {
                w: parseInt(container.style.width, 10) || container.offsetWidth || 1920,
                h: parseInt(container.style.height, 10) || container.offsetHeight || 1080
            };
            const zRes = _sampleZoneLuminance(container, x, y, w, h, cSize.w, cSize.h);
            const lum = (typeof zRes === 'object' && zRes !== null) ? zRes.score : zRes;
            _tintLogoElement(imgEl, lum < 152);
        } catch (e) {}
    };

    /**
     * Ekran zoom ölçeğinden bağımsız tuval-piksel autoFitCanvaTemplate.
     */
    window.autoFitCanvaTemplate = function (rootEl, fullW, fullH) {
        try {
            const container = rootEl || document.getElementById('canva-render-layer');
            if (!container) return;
            if (typeof window.ensureDefaultTemplateLogo === 'function') {
                window.ensureDefaultTemplateLogo(container);
            }
            const base = container.querySelector('.cvr-base') || container;
            const cRect = base.getBoundingClientRect();
            const logicalW = Number(fullW) || base.offsetWidth || 1920;
            const logicalH = Number(fullH) || base.offsetHeight || 1080;
            if (!cRect || cRect.width < 40 || cRect.height < 40) return;

            // Ekran/tuval zoom faktörü (CSS transform: scale(...) etkisini geri çevirir)
            const zoomX = cRect.width / logicalW;
            const zoomY = cRect.height / logicalH;
            const padX = Math.max(14, Math.round(logicalW * 0.015));
            const padY = Math.max(14, Math.round(logicalH * 0.015));
            const safeLeft = padX;
            const safeRight = logicalW - padX;
            const safeTop = padY;
            const safeBottom = logicalH - padY;

            // 1. Kelime içi bölünmeyi önle
            base.querySelectorAll('.editable-text, .canva-generated').forEach(sp => {
                if (!sp || !sp.closest) return;
                if (sp.closest('[data-watermark="true"]')) return;
                sp.style.wordBreak = 'normal';
                sp.style.overflowWrap = 'break-word';
            });

            // 2. Fiyat ve iletişim / e-posta alanlarına tek-satır kapsayıcı koruma uygula
            base.querySelectorAll('.editable-text, .canva-generated').forEach(sp => {
                if (!sp || (sp.style && sp.style.pointerEvents === 'none')) return;
                const txt = (sp.textContent || '').trim();
                if (!txt) return;
                if (_isPriceElement(sp, txt)) {
                    window.fitCanvaSingleLine(sp, 'price', logicalW);
                } else if (_isContactElement(sp, txt)) {
                    window.fitCanvaSingleLine(sp, 'contact', logicalW);
                }
            });

            // 3. Tuval dış kenarına taşan mutlak blokları gerçek tuval pikselinde içeri çek
            const candidates = [];
            const seen = new Set();
            base.querySelectorAll('.canva-generated, .editable-text').forEach(node => {
                const box = node.classList && node.classList.contains('canva-generated')
                    ? node
                    : (node.closest('div') || node);
                if (!box || seen.has(box)) return;
                if (box.classList && (box.classList.contains('photo-panel') || box.classList.contains('cvr-base') || box.classList.contains('canva-panel'))) return;
                if (box.style && box.style.pointerEvents === 'none') return;
                const txt = (box.textContent || '').trim();
                if (!txt) return;
                const rect = box.getBoundingClientRect();
                if (rect.width < 4 || rect.height < 4) return;
                if (rect.width > cRect.width * 0.96 && rect.height > cRect.height * 0.55) return;
                seen.add(box);
                candidates.push(box);
            });

            const toLogicalRect = (domRect) => ({
                left: (domRect.left - cRect.left) / zoomX,
                right: (domRect.right - cRect.left) / zoomX,
                top: (domRect.top - cRect.top) / zoomY,
                bottom: (domRect.bottom - cRect.top) / zoomY,
                width: domRect.width / zoomX,
                height: domRect.height / zoomY
            });

            candidates.forEach(box => {
                const boxCS = window.getComputedStyle(box);
                if (boxCS.position !== 'absolute') return;

                for (let step = 0; step < 5; step++) {
                    const lr = toLogicalRect(box.getBoundingClientRect());
                    const overflowR = lr.right - safeRight;
                    const overflowL = safeLeft - lr.left;
                    const overflowB = lr.bottom - safeBottom;
                    const overflowT = safeTop - lr.top;

                    if (overflowR <= 2 && overflowL <= 2 && overflowB <= 2 && overflowT <= 2) break;

                    const rawWStr = (box.style.width || '').trim();
                    const isFullWidthBar = (rawWStr === '100%' || (lr.width >= logicalW * 0.96 && !box.style.right));
                    if (isFullWidthBar) {
                        box.style.left = padX + 'px';
                        box.style.right = padX + 'px';
                        box.style.width = 'auto';
                        box.style.boxSizing = 'border-box';
                        continue;
                    }
                    if (overflowL > 2) {
                        const curL = parseFloat(box.style.left);
                        if (!isNaN(curL)) box.style.left = Math.round(curL + overflowL) + 'px';
                    }
                    if (overflowT > 2) {
                        const curT = parseFloat(box.style.top);
                        if (!isNaN(curT)) box.style.top = Math.round(curT + overflowT) + 'px';
                    }
                    if (overflowR > 2 && box.style.width && box.style.width.endsWith('px')) {
                        const curW = parseFloat(box.style.width);
                        if (curW > overflowR + 80) box.style.width = Math.round(curW - overflowR) + 'px';
                    }
                    if (overflowB > 2 && box.style.top && box.style.top.endsWith('px')) {
                        const curT = parseFloat(box.style.top);
                        if (!isNaN(curT) && curT - overflowB >= padY) {
                            box.style.top = Math.round(curT - overflowB) + 'px';
                            continue;
                        }
                    }

                    let shrunk = false;
                    const fitDpiScale = Math.max(1.0, Math.sqrt((logicalW / 1920) * (logicalH / 1080)));
                    const targets = box.querySelectorAll('.editable-text');
                    if (targets.length > 0) {
                        targets.forEach(t => {
                            const tFs = parseFloat(window.getComputedStyle(t).fontSize);
                            const minT = Math.round((_isPriceElement(t, t.textContent) ? 20 : 16) * fitDpiScale);
                            if (tFs > minT) {
                                t.style.fontSize = Math.max(minT, Math.round(tFs * 0.90)) + 'px';
                                shrunk = true;
                            }
                        });
                    }
                    const bFs = parseFloat(window.getComputedStyle(box).fontSize);
                    const minB = Math.round((_isPriceElement(box, box.textContent) ? 20 : 16) * fitDpiScale);
                    if (!shrunk && bFs > minB) {
                        box.style.fontSize = Math.max(minB, Math.round(bFs * 0.90)) + 'px';
                        shrunk = true;
                    }
                    if (!shrunk) break;
                }
            });

            // 4. Logo kontrastı & güvenli konum (ilk yerleşim + font/paint sonrası doğrulama)
            if (typeof window.applyAdaptiveLogoStyle === 'function') {
                window.applyAdaptiveLogoStyle(container, logicalW, logicalH);
                const snapId = (container.dataset && container.dataset.activeTemplateId) || window.activeCanvaId || '';
                requestAnimationFrame(() => {
                    const curId = (container.dataset && container.dataset.activeTemplateId) || window.activeCanvaId || '';
                    if (container.isConnected && snapId === curId && typeof window.applyAdaptiveLogoStyle === 'function') {
                        window.applyAdaptiveLogoStyle(container, logicalW, logicalH);
                    }
                });
            }
        } catch (fitErr) {
            console.warn('autoFitCanvaTemplate uyarısı:', fitErr);
        }
    };
})();
