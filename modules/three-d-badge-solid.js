/**
 * ============================================================
 * EMLAK STÜDYOM - KATI 3D ROZET & PAHSIZ/TEPSİSİZ FORM MOTORU
 * modules/three-d-badge-solid.js
 *
 * Sorumluluk:
 *  1. SVG rozetlerdeki 2D gölge/filtre boşluklarını (padding margin)
 *     3D'ye aktarırken dış plaka konturuna sıfıra yakın sıkılaştırmak
 *  2. Dış yüzey / yan duvar renklerini rozetin kendi renk paletinden
 *     türetmek (gri tepsi kenarı görünümünü ortadan kaldırmak)
 *  3. ExtrudeGeometry ön pah (front bevel) üçgenlerini ön kapak
 *     dokusuyla (materialIndex: 0) kesintisiz kaplayarak gerçek katı
 *     3D form üretmek
 * ============================================================
 */
(function (window) {
    'use strict';

    function _parseNum(v, fallback = 0) {
        const n = parseFloat(v);
        return Number.isFinite(n) ? n : fallback;
    }

    function _isOpaquePaint(paint) {
        if (!paint || typeof paint !== 'string') return false;
        const p = paint.trim().toLowerCase();
        return p !== '' && p !== 'none' && p !== 'transparent' && p !== 'rgba(0,0,0,0)';
    }

    function _resolvePaintHex(paint, svgEl) {
        if (!paint || typeof paint !== 'string') return null;
        const p = paint.trim();
        if (/^url\(#([^)]+)\)/i.test(p) && svgEl) {
            const id = p.match(/^url\(#([^)]+)\)/i)[1];
            const grad = svgEl.querySelector(`#${id.replace(/([^\w-])/g, '\\$1')}`);
            if (grad) {
                const stops = grad.querySelectorAll('stop');
                if (stops.length > 0) {
                    const col = stops[0].getAttribute('stop-color');
                    if (col) return col.trim();
                }
            }
            return null;
        }
        return _isOpaquePaint(p) ? p : null;
    }

    function _parseViewBoxInfo(svgEl) {
        let ox = 0, oy = 0, vbW = 200, vbH = 200;
        if (!svgEl) return { ox, oy, vbW, vbH };
        const vb = svgEl.getAttribute('viewBox');
        if (vb) {
            const parts = vb.trim().split(/[\s,]+/).map(parseFloat);
            if (parts.length === 4 && parts.every(Number.isFinite) && parts[2] > 0 && parts[3] > 0) {
                return { ox: parts[0], oy: parts[1], vbW: parts[2], vbH: parts[3] };
            }
        }
        vbW = Math.abs(_parseNum(svgEl.getAttribute('width'), 200)) || 200;
        vbH = Math.abs(_parseNum(svgEl.getAttribute('height'), 200)) || 200;
        return { ox, oy, vbW, vbH };
    }

    function _colorLumAndRgb(colorStr) {
        try {
            if (typeof window.THREE !== 'undefined' && window.THREE.Color && colorStr) {
                const c = new window.THREE.Color(colorStr);
                const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
                return { r: c.r, g: c.g, b: c.b, lum, color: c };
            }
        } catch (e) {}
        return null;
    }

    /**
     * Rozet ana plaka rengi ve kontur renginden uyumlu, katı 3D yan kalınlık rengi üretir.
     * Koyu rozetlerde gri (#334155/#94a3b8) yerine koyu doymuş gövde, açık kartlarda temiz porselen beyazı verir.
     */
    function computeHarmoniousSideColor(plateFillColor, strokeColor, fallbackHex) {
        const fillInfo = _colorLumAndRgb(plateFillColor);
        const strokeInfo = _colorLumAndRgb(strokeColor);

        if (fillInfo) {
            // Açık/beyaz kartlar: tepsi gibi koyu gri yerine temiz saten kırık beyaz
            if (fillInfo.lum > 0.82) {
                return '#dbe3ec';
            }
            // Çok koyu kartlar (#0a0e27, #1a1a2e): parlak gri yerine derin saten gövde (varsa kontur renginden hafif iz taşır)
            if (fillInfo.lum < 0.08) {
                if (strokeInfo && strokeInfo.lum > 0.18) {
                    const mixed = fillInfo.color.clone().lerp(strokeInfo.color, 0.22);
                    // Koyu gövdeyi koru ki kontur patlasın ama gri tepsi olmasın
                    const mLum = 0.2126 * mixed.r + 0.7152 * mixed.g + 0.0722 * mixed.b;
                    if (mLum > 0.22) mixed.multiplyScalar(0.22 / mLum);
                    return '#' + mixed.getHexString();
                }
                const lifted = fillInfo.color.clone().offsetHSL(0, 0, 0.04);
                return '#' + lifted.getHexString();
            }
            // Doymuş renkli kartlar (#003566, #e63946, #0077b6, #2d6a4f): %36 daha koyu zengin 3D kalınlık
            const shaded = fillInfo.color.clone().multiplyScalar(0.64);
            return '#' + shaded.getHexString();
        }

        if (strokeInfo) {
            if (strokeInfo.lum > 0.82) return '#cbd5e1';
            const shaded = strokeInfo.color.clone().multiplyScalar(0.55);
            return '#' + shaded.getHexString();
        }

        return fallbackHex || '#1e293b';
    }

    /**
     * Dış sınır kontrolü: Svg içindeki diğer öğeler ana plaka bbox'ı dışına belirgin taşıyor mu?
     * (Örn. P001..P013 ok çizgileri veya ayrık çoklu kartlar taşarsa sıkılaştırma yapılmaz.)
     */
    function _applyAncestorTransforms(node, svgEl, nx0, ny0, nx1, ny1) {
        const chain = [];
        let cur = node ? node.parentElement : null;
        while (cur && cur !== svgEl) {
            const tf = cur.getAttribute ? cur.getAttribute('transform') : '';
            if (tf) chain.push(tf);
            cur = cur.parentElement;
        }
        // En içten en dışa sırayla uygula
        for (let i = 0; i < chain.length; i++) {
            const tf = chain[i];
            const sm = tf.match(/scale\(\s*([-\d.]+)(?:[\s,]+([-\d.]+))?\s*\)/i);
            if (sm) {
                const sx = parseFloat(sm[1]) || 1;
                const sy = sm[2] !== undefined ? (parseFloat(sm[2]) || sx) : sx;
                nx0 *= sx; nx1 *= sx;
                ny0 *= sy; ny1 *= sy;
                if (nx0 > nx1) { const t = nx0; nx0 = nx1; nx1 = t; }
                if (ny0 > ny1) { const t = ny0; ny0 = ny1; ny1 = t; }
            }
            const tm = tf.match(/translate\(\s*([-\d.]+)(?:[\s,]+([-\d.]+))?\s*\)/i);
            if (tm) {
                const tx = parseFloat(tm[1]) || 0;
                const ty = tm[2] !== undefined ? (parseFloat(tm[2]) || 0) : 0;
                nx0 += tx; nx1 += tx;
                ny0 += ty; ny1 += ty;
            }
        }
        return [nx0, ny0, nx1, ny1];
    }

    function _hasExternalElementsOutside(svgEl, bx0, by0, bx1, by1, tolerance = 6) {
        const nodes = svgEl.querySelectorAll('rect, circle, ellipse, polygon, polyline, line');
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            if (n.closest && n.closest('defs, clipPath')) continue;
            const tag = n.tagName.toLowerCase();
            let nx0 = Infinity, ny0 = Infinity, nx1 = -Infinity, ny1 = -Infinity;
            if (tag === 'rect') {
                nx0 = _parseNum(n.getAttribute('x'), 0);
                ny0 = _parseNum(n.getAttribute('y'), 0);
                nx1 = nx0 + _parseNum(n.getAttribute('width'), 0);
                ny1 = ny0 + _parseNum(n.getAttribute('height'), 0);
            } else if (tag === 'circle') {
                const cx = _parseNum(n.getAttribute('cx'), 0);
                const cy = _parseNum(n.getAttribute('cy'), 0);
                const r = _parseNum(n.getAttribute('r'), 0);
                nx0 = cx - r; ny0 = cy - r; nx1 = cx + r; ny1 = cy + r;
            } else if (tag === 'ellipse') {
                const cx = _parseNum(n.getAttribute('cx'), 0);
                const cy = _parseNum(n.getAttribute('cy'), 0);
                const rx = _parseNum(n.getAttribute('rx'), 0);
                const ry = _parseNum(n.getAttribute('ry'), 0);
                nx0 = cx - rx; ny0 = cy - ry; nx1 = cx + rx; ny1 = cy + ry;
            } else if (tag === 'line') {
                const x1 = _parseNum(n.getAttribute('x1'), 0);
                const y1 = _parseNum(n.getAttribute('y1'), 0);
                const x2 = _parseNum(n.getAttribute('x2'), 0);
                const y2 = _parseNum(n.getAttribute('y2'), 0);
                nx0 = Math.min(x1, x2); nx1 = Math.max(x1, x2);
                ny0 = Math.min(y1, y2); ny1 = Math.max(y1, y2);
            } else if (tag === 'polygon' || tag === 'polyline') {
                const pts = (n.getAttribute('points') || '').trim().split(/[\s,]+/).map(parseFloat).filter(Number.isFinite);
                if (pts.length >= 4) {
                    for (let k = 0; k < pts.length; k += 2) {
                        nx0 = Math.min(nx0, pts[k]); nx1 = Math.max(nx1, pts[k]);
                        ny0 = Math.min(ny0, pts[k + 1]); ny1 = Math.max(ny1, pts[k + 1]);
                    }
                }
            }
            if (nx0 < Infinity) {
                [nx0, ny0, nx1, ny1] = _applyAncestorTransforms(n, svgEl, nx0, ny0, nx1, ny1);
                if (nx0 < bx0 - tolerance || nx1 > bx1 + tolerance || ny0 < by0 - tolerance || ny1 > by1 + tolerance) {
                    return true;
                }
            }
        }
        return false;
    }

    function _rewriteSvgViewBox(rawSvg, vx, vy, vw, vh, clipSpec) {
        try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(rawSvg.includes('xmlns=') ? rawSvg : rawSvg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'), 'image/svg+xml');
            const svgEl = doc.querySelector('svg');
            if (!svgEl) return rawSvg;

            svgEl.setAttribute('viewBox', `${vx.toFixed(2)} ${vy.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`);
            svgEl.setAttribute('width', String(Math.round(vw)));
            svgEl.setAttribute('height', String(Math.round(vh)));

            // Eğer ana plaka köşeleri yuvarlaksa ve içindeki ikincil şerit (örn. Bilgi Panel sarı şeridi) sivriyse,
            // taşmayı önlemek için plaka dış konturuna temiz SVG clipPath uygula
            if (clipSpec && clipSpec.rx > 0 && clipSpec.w > 0 && clipSpec.h > 0) {
                let defs = svgEl.querySelector('defs');
                if (!defs) {
                    defs = doc.createElementNS('http://www.w3.org/2000/svg', 'defs');
                    svgEl.insertBefore(defs, svgEl.firstChild);
                }
                const cp = doc.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
                const clipId = 'esSolidBadgeClip_' + Math.random().toString(36).slice(2, 7);
                cp.setAttribute('id', clipId);
                const cRect = doc.createElementNS('http://www.w3.org/2000/svg', 'rect');
                const pad = clipSpec.pad || 0;
                cRect.setAttribute('x', String(clipSpec.x - pad));
                cRect.setAttribute('y', String(clipSpec.y - pad));
                cRect.setAttribute('width', String(clipSpec.w + pad * 2));
                cRect.setAttribute('height', String(clipSpec.h + pad * 2));
                cRect.setAttribute('rx', String(clipSpec.rx + pad));
                cRect.setAttribute('ry', String((clipSpec.ry || clipSpec.rx) + pad));
                cp.appendChild(cRect);
                defs.appendChild(cp);

                const g = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
                g.setAttribute('clip-path', `url(#${clipId})`);
                const toMove = [];
                Array.from(svgEl.childNodes).forEach(ch => {
                    if (ch.nodeType === 1 && ch.tagName.toLowerCase() !== 'defs') {
                        toMove.push(ch);
                    }
                });
                toMove.forEach(ch => g.appendChild(ch));
                svgEl.appendChild(g);
            }

            return new XMLSerializer().serializeToString(svgEl);
        } catch (e) {
            return rawSvg;
        }
    }

    /**
     * Rozet SVG'sini analiz eder; tek katı plaka (dikdörtgen, daire veya poligon) ise
     * 2D gölge boşluklarını sıkılaştırır ve baskın plaka/kenar renklerini çıkarır.
     */
    function analyzeAndTightenSvg(rawSvg, options = {}) {
        const result = {
            svg: rawSvg,
            isSolidPlate: false,
            isTranslucentOrOutline: false,
            plateType: null,
            plateFillColor: null,
            strokeColor: null,
            dominantSideColor: null,
            rxRatio: null
        };
        if (!rawSvg || typeof rawSvg !== 'string' || !rawSvg.includes('<svg')) return result;
        if (options.isPurePlane || options.isEstate || options.isFence || options.isShape || options.shapeMode === 'silhouette') {
            return result;
        }

        try {
            const safeSvg = rawSvg.includes('xmlns=') ? rawSvg : rawSvg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
            const doc = new DOMParser().parseFromString(safeSvg, 'image/svg+xml');
            const svgEl = doc.querySelector('svg');
            if (!svgEl) return result;

            const vb = _parseViewBoxInfo(svgEl);
            const vbArea = Math.max(1, vb.vbW * vb.vbH);

            // 1. Öncelik: Tam dairesel rozet (Kırmızı Rozet, F7, O5 vb.)
            const circles = Array.from(svgEl.querySelectorAll('circle')).filter(c => !c.closest('defs, clipPath'));
            let bestCircle = null, maxR = 0;
            circles.forEach(c => {
                const r = _parseNum(c.getAttribute('r'), 0);
                if (r > maxR) { maxR = r; bestCircle = c; }
            });
            if (bestCircle && maxR >= Math.min(vb.vbW, vb.vbH) * 0.34 && Math.abs(vb.vbW - vb.vbH) <= Math.max(vb.vbW, vb.vbH) * 0.25) {
                const cx = _parseNum(bestCircle.getAttribute('cx'), vb.vbW / 2);
                const cy = _parseNum(bestCircle.getAttribute('cy'), vb.vbH / 2);
                const fillAttr = bestCircle.getAttribute('fill');
                const fillOp = _parseNum(bestCircle.getAttribute('fill-opacity'), 1);
                const strokeAttr = bestCircle.getAttribute('stroke');
                const sw = _parseNum(bestCircle.getAttribute('stroke-width'), 0);
                const resolvedFill = _resolvePaintHex(fillAttr, svgEl);
                const resolvedStroke = _resolvePaintHex(strokeAttr, svgEl);

                const outside = _hasExternalElementsOutside(svgEl, cx - maxR - sw, cy - maxR - sw, cx + maxR + sw, cy + maxR + sw, 6);
                if (!outside) {
                    result.strokeColor = resolvedStroke;
                    if (resolvedFill && fillOp >= 0.45) {
                        const pad = sw > 0 ? Math.min(3, sw * 0.5) : 0;
                        const nw = maxR * 2 + pad * 2;
                        result.svg = _rewriteSvgViewBox(rawSvg, cx - maxR - pad, cy - maxR - pad, nw, nw, null);
                        result.isSolidPlate = true;
                        result.plateType = 'coin';
                        result.plateFillColor = resolvedFill;
                        result.dominantSideColor = computeHarmoniousSideColor(resolvedFill, resolvedStroke);
                        return result;
                    } else {
                        result.isTranslucentOrOutline = true;
                        result.dominantSideColor = computeHarmoniousSideColor(null, resolvedStroke);
                        return result;
                    }
                }
            }

            // 2. Öncelik: Tam dikdörtgen / kart rozet (Neon Pembe, Bilgi Panel, Altın Büyük Rakam, Yatak İkonlu vb.)
            const rects = Array.from(svgEl.querySelectorAll('rect')).filter(r => !r.closest('defs, clipPath'));
            let bestRect = null, maxRectArea = 0;
            rects.forEach(r => {
                const rw = _parseNum(r.getAttribute('width'), 0);
                const rh = _parseNum(r.getAttribute('height'), 0);
                const area = rw * rh;
                if (area > maxRectArea) { maxRectArea = area; bestRect = r; }
            });
            if (bestRect && maxRectArea >= vbArea * 0.35) {
                const rx0 = _parseNum(bestRect.getAttribute('x'), 0);
                const ry0 = _parseNum(bestRect.getAttribute('y'), 0);
                const rw = _parseNum(bestRect.getAttribute('width'), 0);
                const rh = _parseNum(bestRect.getAttribute('height'), 0);
                const rx = _parseNum(bestRect.getAttribute('rx') || bestRect.getAttribute('ry'), 0);
                const ry = _parseNum(bestRect.getAttribute('ry') || bestRect.getAttribute('rx'), 0);
                const fillAttr = bestRect.getAttribute('fill');
                const fillOp = _parseNum(bestRect.getAttribute('fill-opacity'), 1);
                const strokeAttr = bestRect.getAttribute('stroke');
                const sw = _parseNum(bestRect.getAttribute('stroke-width'), 0);
                const resolvedFill = _resolvePaintHex(fillAttr, svgEl);
                const resolvedStroke = _resolvePaintHex(strokeAttr, svgEl);

                const outside = _hasExternalElementsOutside(svgEl, rx0 - sw, ry0 - sw, rx0 + rw + sw, ry0 + rh + sw, 6);
                if (!outside) {
                    result.strokeColor = resolvedStroke;
                    if (resolvedFill && fillOp >= 0.45) {
                        const pad = sw > 0 ? Math.min(2.5, sw * 0.5) : 0;
                        const nw = rw + pad * 2;
                        const nh = rh + pad * 2;
                        const needsClip = rx > 0 && rects.length > 1;
                        result.svg = _rewriteSvgViewBox(
                            rawSvg,
                            rx0 - pad,
                            ry0 - pad,
                            nw,
                            nh,
                            needsClip ? { x: rx0, y: ry0, w: rw, h: rh, rx, ry, pad } : null
                        );
                        result.isSolidPlate = true;
                        result.plateType = 'card';
                        result.plateFillColor = resolvedFill;
                        result.rxRatio = rx / Math.max(1, Math.max(nw, nh));
                        result.dominantSideColor = computeHarmoniousSideColor(resolvedFill, resolvedStroke);
                        return result;
                    } else {
                        result.isTranslucentOrOutline = true;
                        result.dominantSideColor = computeHarmoniousSideColor(null, resolvedStroke);
                        return result;
                    }
                } else if (resolvedFill && fillOp < 0.45) {
                    result.isTranslucentOrOutline = true;
                }
            }

            // 3. Öncelik: Tam poligon / şerit / altıgen rozet (Altın Şerit, F5 Kurdele, O8 Altıgen, O16 Şekil)
            const polys = Array.from(svgEl.querySelectorAll('polygon')).filter(p => !p.closest('defs, clipPath'));
            let bestPoly = null, maxPolyArea = 0;
            polys.forEach(poly => {
                const pts = (poly.getAttribute('points') || '').trim().split(/[\s,]+/).map(parseFloat).filter(Number.isFinite);
                if (pts.length >= 6) {
                    let px0 = Infinity, py0 = Infinity, px1 = -Infinity, py1 = -Infinity;
                    for (let i = 0; i < pts.length; i += 2) {
                        px0 = Math.min(px0, pts[i]); px1 = Math.max(px1, pts[i]);
                        py0 = Math.min(py0, pts[i + 1]); py1 = Math.max(py1, pts[i + 1]);
                    }
                    const area = Math.max(0, px1 - px0) * Math.max(0, py1 - py0);
                    if (area > maxPolyArea) { maxPolyArea = area; bestPoly = { poly, px0, py0, px1, py1 }; }
                }
            });
            if (bestPoly && maxPolyArea >= vbArea * 0.35) {
                const fillAttr = bestPoly.poly.getAttribute('fill');
                const fillOp = _parseNum(bestPoly.poly.getAttribute('fill-opacity'), 1);
                const strokeAttr = bestPoly.poly.getAttribute('stroke');
                const sw = _parseNum(bestPoly.poly.getAttribute('stroke-width'), 0);
                const resolvedFill = _resolvePaintHex(fillAttr, svgEl);
                const resolvedStroke = _resolvePaintHex(strokeAttr, svgEl);
                const outside = _hasExternalElementsOutside(svgEl, bestPoly.px0 - sw, bestPoly.py0 - sw, bestPoly.px1 + sw, bestPoly.py1 + sw, 6);
                if (!outside && resolvedFill && fillOp >= 0.45) {
                    const pad = sw > 0 ? Math.min(2, sw * 0.5) : 0;
                    const nw = (bestPoly.px1 - bestPoly.px0) + pad * 2;
                    const nh = (bestPoly.py1 - bestPoly.py0) + pad * 2;
                    result.svg = _rewriteSvgViewBox(rawSvg, bestPoly.px0 - pad, bestPoly.py0 - pad, nw, nh, null);
                    result.isSolidPlate = true;
                    result.plateType = 'polygon';
                    result.plateFillColor = resolvedFill;
                    result.strokeColor = resolvedStroke;
                    result.dominantSideColor = computeHarmoniousSideColor(resolvedFill, resolvedStroke);
                    return result;
                }
            }

            // 4. Cam / çizgisel / açık konturlu rozet kontrolü (Ev Silueti, Cam Efekti, F6, F13, O19, P001..P010)
            const hasOpaqueLargePlate = rects.some(r => {
                const a = _parseNum(r.getAttribute('width'), 0) * _parseNum(r.getAttribute('height'), 0);
                const op = _parseNum(r.getAttribute('fill-opacity'), 1);
                return a >= vbArea * 0.30 && _isOpaquePaint(r.getAttribute('fill')) && op >= 0.45;
            });
            if (!hasOpaqueLargePlate) {
                result.isTranslucentOrOutline = true;
            }
        } catch (err) {}

        return result;
    }

    /**
     * ExtrudeGeometry içindeki ön pah (front bevel) üçgenlerini ön kapak materyaline (index 0)
     * katıp normalize düzlemsel UV uygular; yan duvar, arka pah ve arka kapağı gövde materyaline (index 1) toplar.
     * Böylece rozet kenarlarında "gri boş tepsi çerçevesi" yerine kesintisiz 3D form oluşur.
     */
    function applySolidBevelAndGroups(geo, bounds, opts = {}) {
        if (!geo || !geo.attributes || !geo.attributes.position || !bounds) return false;
        const pos = geo.attributes.position;
        if (!geo.attributes.normal) geo.computeVertexNormals();
        const norm = geo.attributes.normal;
        const uv = geo.attributes.uv;
        if (!pos || !norm || !uv) return false;

        // İndeksli geometri ise non-indexed yap (ExtrudeGeometry zaten non-indexed üretir)
        const workGeo = geo.index ? geo.toNonIndexed() : geo;
        const wPos = workGeo.attributes.position;
        const wNorm = workGeo.attributes.normal;
        const wUv = workGeo.attributes.uv;
        const triCount = Math.floor(wPos.count / 3);
        if (triCount <= 0) return false;

        const effDepth = Math.max(0.5, Number(opts.depth) || 16);
        const halfDepth = effDepth / 2;
        const frontZThreshold = halfDepth - 0.05;

        const frontIndices = [];
        const bodyIndices = [];
        let capMinX = Infinity, capMaxX = -Infinity, capMinY = Infinity, capMaxY = -Infinity;

        for (let t = 0; t < triCount; t++) {
            const i0 = t * 3;
            const z0 = wPos.getZ(i0);
            const z1 = wPos.getZ(i0 + 1);
            const z2 = wPos.getZ(i0 + 2);
            const avgZ = (z0 + z1 + z2) / 3;
            const nz = (wNorm.getZ(i0) + wNorm.getZ(i0 + 1) + wNorm.getZ(i0 + 2)) / 3;

            const isFlatFrontCap = (Math.abs(z0 - z1) < 0.002 && Math.abs(z1 - z2) < 0.002 && avgZ > frontZThreshold && nz > 0.5);
            const isFrontBevel = !isFlatFrontCap && (avgZ >= frontZThreshold && nz > 0.08);

            if (isFlatFrontCap) {
                for (let k = 0; k < 3; k++) {
                    const vx = wPos.getX(i0 + k);
                    const vy = wPos.getY(i0 + k);
                    if (vx < capMinX) capMinX = vx;
                    if (vx > capMaxX) capMaxX = vx;
                    if (vy < capMinY) capMinY = vy;
                    if (vy > capMaxY) capMaxY = vy;
                }
                frontIndices.push(t);
            } else if (opts.wrapFrontBevel !== false && isFrontBevel) {
                frontIndices.push(t);
            } else {
                bodyIndices.push(t);
            }
        }

        const minX = capMinX < Infinity ? capMinX : (bounds.minX !== undefined ? bounds.minX : -110);
        const maxX = capMaxX > -Infinity ? capMaxX : (bounds.maxX !== undefined ? bounds.maxX : 110);
        const minY = capMinY < Infinity ? capMinY : (bounds.minY !== undefined ? bounds.minY : -110);
        const maxY = capMaxY > -Infinity ? capMaxY : (bounds.maxY !== undefined ? bounds.maxY : 110);
        const spanW = (maxX - minX) || 1;
        const spanH = (maxY - minY) || 1;
        const clampUv = (val) => Math.max(0.004, Math.min(0.996, val));

        if (frontIndices.length === 0 || bodyIndices.length === 0) {
            return false;
        }

        const totalVerts = triCount * 3;
        const newPos = new Float32Array(totalVerts * 3);
        const newNorm = new Float32Array(totalVerts * 3);
        const newUv = new Float32Array(totalVerts * 2);

        const posArr = wPos.array;
        const normArr = wNorm.array;
        const uvArr = wUv.array;

        let outVert = 0;
        const copyTri = (t, mapFrontUv) => {
            const srcBase = t * 3;
            for (let k = 0; k < 3; k++) {
                const sv = srcBase + k;
                const dv = outVert++;
                const x = posArr[sv * 3];
                const y = posArr[sv * 3 + 1];
                const z = posArr[sv * 3 + 2];
                newPos[dv * 3] = x;
                newPos[dv * 3 + 1] = y;
                newPos[dv * 3 + 2] = z;

                newNorm[dv * 3] = normArr[sv * 3];
                newNorm[dv * 3 + 1] = normArr[sv * 3 + 1];
                newNorm[dv * 3 + 2] = normArr[sv * 3 + 2];

                if (mapFrontUv) {
                    newUv[dv * 2] = clampUv((x - minX) / spanW);
                    newUv[dv * 2 + 1] = clampUv((y - minY) / spanH);
                } else {
                    newUv[dv * 2] = uvArr[sv * 2];
                    newUv[dv * 2 + 1] = uvArr[sv * 2 + 1];
                }
            }
        };

        // 1. Önce gövde/arka kapak (materialIndex: 1)
        for (let i = 0; i < bodyIndices.length; i++) {
            copyTri(bodyIndices[i], false);
        }
        const bodyVertCount = bodyIndices.length * 3;

        // 2. Ardından ön pah + ön kapak (materialIndex: 0)
        for (let i = 0; i < frontIndices.length; i++) {
            const t = frontIndices[i];
            const i0 = t * 3;
            const z0 = posArr[i0 * 3 + 2];
            const z1 = posArr[(i0 + 1) * 3 + 2];
            const z2 = posArr[(i0 + 2) * 3 + 2];
            const isBevel = !(Math.abs(z0 - z1) < 0.002 && Math.abs(z1 - z2) < 0.002);
            copyTri(t, isBevel || opts.recomputeCapUv === true);
        }
        const frontVertCount = frontIndices.length * 3;

        wPos.array.set(newPos);
        wPos.needsUpdate = true;
        wNorm.array.set(newNorm);
        wNorm.needsUpdate = true;
        wUv.array.set(newUv);
        wUv.needsUpdate = true;

        workGeo.clearGroups();
        workGeo.addGroup(0, bodyVertCount, 1);
        workGeo.addGroup(bodyVertCount, frontVertCount, 0);
        return true;
    }

    window.ThreeDBadgeSolid = {
        analyzeAndTightenSvg,
        computeHarmoniousSideColor,
        applySolidBevelAndGroups
    };
})(window);
