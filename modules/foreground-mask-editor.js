/**
 * ============================================================================
 * EMLAK STÜDYOM - ÖN PLAN MASKESİ VEKTÖR DÜZENLEME & KENAR İTME MODÜLÜ
 * modules/foreground-mask-editor.js
 * ============================================================================
 * - Kapatılan Çokgen ve Kement seçimlerini düzenlenebilir köşelerle saklar.
 * - Köşe Düzenle (edit_vertices): köşeleri sürükleme, kenar ortasından yeni
 *   köşe ekleme, Alt+Tık veya Delete ile köşe silme.
 * - Çokgen taslak köşelerini kapatmadan önce bile tutup kaydırma.
 * - Kenar İtme (edge_push): piksel tabanlı maske kenarlarını çift doğrusal
 *   (bilinear) ileri öteleme ile akıcı biçimde içeri/dışarı itme.
 */
(function (window) {
    'use strict';

    const SVG_NS = 'http://www.w3.org/2000/svg';

    function _cloneShapes(shapes) {
        if (!Array.isArray(shapes)) return [];
        return shapes.map(s => ({
            id: s.id,
            type: s.type || 'polygon',
            isErase: !!s.isErase,
            points: Array.isArray(s.points) ? s.points.map(p => ({ x: p.x, y: p.y })) : []
        }));
    }

    function _pointSegDist(p, a, b) {
        const vx = b.x - a.x;
        const vy = b.y - a.y;
        const lenSq = vx * vx + vy * vy;
        if (lenSq < 1e-12) return Math.hypot(p.x - a.x, p.y - a.y);
        let t = ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        return Math.hypot(p.x - (a.x + vx * t), p.y - (a.y + vy * t));
    }

    function _rdpRecursive(pts, start, end, eps, outMask) {
        let maxD = 0;
        let idx = -1;
        const a = pts[start];
        const b = pts[end];
        for (let i = start + 1; i < end; i++) {
            const d = _pointSegDist(pts[i], a, b);
            if (d > maxD) {
                maxD = d;
                idx = i;
            }
        }
        if (maxD > eps && idx !== -1) {
            outMask[idx] = 1;
            _rdpRecursive(pts, start, idx, eps, outMask);
            _rdpRecursive(pts, idx, end, eps, outMask);
        }
    }

    /**
     * Kement (lasso) veya taranan kontur çizimini düzenlenebilir kontrol köşelerine sadeleştirir.
     */
    function simplifyClosedPath(points, epsilon = 0.004) {
        if (!Array.isArray(points) || points.length <= 6) {
            return Array.isArray(points) ? points.map(p => ({ x: p.x, y: p.y })) : [];
        }
        const n = points.length;
        // Kapalı şeklin iki ucunun bozulmaması için ilk noktaya en uzak noktadan ikiye böl
        let farIdx = Math.floor(n / 2);
        let maxDist = -1;
        for (let i = 1; i < n; i++) {
            const d = Math.hypot(points[i].x - points[0].x, points[i].y - points[0].y);
            if (d > maxDist) {
                maxDist = d;
                farIdx = i;
            }
        }
        if (farIdx <= 0 || farIdx >= n - 1) farIdx = Math.floor(n / 2);

        const mask = new Uint8Array(n);
        mask[0] = 1;
        mask[farIdx] = 1;
        mask[n - 1] = 1;
        _rdpRecursive(points, 0, farIdx, epsilon, mask);
        _rdpRecursive(points, farIdx, n - 1, epsilon, mask);

        const res = [];
        for (let i = 0; i < n; i++) {
            if (mask[i]) res.push({ x: points[i].x, y: points[i].y });
        }
        // İlk ve son nokta birbirine aşırı yakınsa son noktayı ele
        if (res.length > 3) {
            const first = res[0];
            const last = res[res.length - 1];
            if (Math.hypot(first.x - last.x, first.y - last.y) < epsilon * 0.8) {
                res.pop();
            }
        }
        if (res.length < 4 && points.length >= 4) {
            const step = Math.max(1, Math.floor(points.length / 8));
            const sampled = [];
            for (let i = 0; i < points.length; i += step) {
                sampled.push({ x: points[i].x, y: points[i].y });
            }
            return sampled.slice(0, 32);
        }
        return res;
    }

    /**
     * Nesne Yakala, Akıllı Fırça veya Fırça ile oluşmuş piksel maskesinin dış sınırlarını
     * otomatik olarak düzenlenebilir çokgenlere dönüştürür (Moore-Neighbor Trace + RDP).
     */
    function traceMaskContours(rawCanvas) {
        if (!rawCanvas || !rawCanvas.width || !rawCanvas.height) return [];
        const srcW = rawCanvas.width;
        const srcH = rawCanvas.height;
        const maxSide = 220;
        const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
        const gw = Math.max(32, Math.round(srcW * scale));
        const gh = Math.max(32, Math.round(srcH * scale));

        const tmp = document.createElement('canvas');
        tmp.width = gw;
        tmp.height = gh;
        const tCtx = tmp.getContext('2d');
        tCtx.drawImage(rawCanvas, 0, 0, gw, gh);
        const rgba = tCtx.getImageData(0, 0, gw, gh).data;

        const pw = gw + 2;
        const ph = gh + 2;
        const bin = new Uint8Array(pw * ph);
        const visited = new Uint8Array(pw * ph);

        for (let y = 0; y < gh; y++) {
            for (let x = 0; x < gw; x++) {
                if (rgba[(y * gw + x) * 4 + 3] > 110) {
                    bin[(y + 1) * pw + (x + 1)] = 1;
                }
            }
        }

        // Saat yönünde 8 komşu ofsetleri: N, NE, E, SE, S, SW, W, NW
        const dx = [0, 1, 1, 1, 0, -1, -1, -1];
        const dy = [-1, -1, 0, 1, 1, 1, 0, -1];
        const shapes = [];
        const queue = new Int32Array(pw * ph);

        for (let sy = 1; sy <= gh; sy++) {
            for (let sx = 1; sx <= gw; sx++) {
                const startIdx = sy * pw + sx;
                if (!bin[startIdx] || visited[startIdx]) continue;

                // Bağlı bileşeni (component) tara — startIdx her zaman en üst-sol pikseldir
                let qh = 0, qt = 0;
                visited[startIdx] = 1;
                queue[qt++] = startIdx;
                while (qh < qt) {
                    const cur = queue[qh++];
                    const cx = cur % pw;
                    const cy = (cur / pw) | 0;
                    for (let k = 0; k < 8; k++) {
                        const nx = cx + dx[k];
                        const ny = cy + dy[k];
                        const nIdx = ny * pw + nx;
                        if (bin[nIdx] && !visited[nIdx]) {
                            visited[nIdx] = 1;
                            queue[qt++] = nIdx;
                        }
                    }
                }
                if (qt < 14) continue; // Çok küçük gürültü beneklerini atla

                // Moore-Neighbor dış kontur takibi (üstündeki boşluk dir=0'dan başla)
                const rawLoop = [];
                let curX = sx;
                let curY = sy;
                let backDir = 0; // N (garantili boş piksel)
                const maxSteps = Math.min(8000, qt * 4 + 120);

                for (let step = 0; step < maxSteps; step++) {
                    rawLoop.push({
                        x: Math.max(0, Math.min(1, (curX - 1) / Math.max(1, gw - 1))),
                        y: Math.max(0, Math.min(1, (curY - 1) / Math.max(1, gh - 1)))
                    });

                    let found = false;
                    let nextX = curX;
                    let nextY = curY;
                    let nextBack = backDir;
                    for (let off = 1; off <= 8; off++) {
                        const d = (backDir + off) & 7;
                        const tx = curX + dx[d];
                        const ty = curY + dy[d];
                        if (bin[ty * pw + tx]) {
                            nextX = tx;
                            nextY = ty;
                            // Bir önceki boş komşu yönünü geri giriş yönü yap
                            nextBack = (d + 5) & 7;
                            found = true;
                            break;
                        }
                    }
                    if (!found) break;
                    if (step > 2 && nextX === sx && nextY === sy && nextBack === 0) {
                        break;
                    }
                    curX = nextX;
                    curY = nextY;
                    backDir = nextBack;
                }

                const simplified = simplifyClosedPath(rawLoop, 0.0055);
                if (simplified.length >= 3) {
                    shapes.push({
                        id: 'fgshape_' + Date.now() + '_' + shapes.length + '_' + Math.random().toString(36).slice(2, 5),
                        type: 'polygon',
                        isErase: false,
                        points: simplified
                    });
                }
            }
        }
        return shapes;
    }

    /**
     * Tüm saklı çokgen/kement vektör şekillerini temel raster maskenin üzerine
     * sırayla işler ve rawMaskCanvas'ı günceller.
     */
    function recompositeMask(rawCanvas, baseRasterCanvas, maskShapes) {
        if (!rawCanvas) return;
        const w = rawCanvas.width;
        const h = rawCanvas.height;
        const ctx = rawCanvas.getContext('2d');
        ctx.clearRect(0, 0, w, h);

        if (baseRasterCanvas && baseRasterCanvas.width > 0 && baseRasterCanvas.height > 0) {
            ctx.drawImage(baseRasterCanvas, 0, 0, w, h);
        }

        if (!Array.isArray(maskShapes) || maskShapes.length === 0) return;

        for (let sIdx = 0; sIdx < maskShapes.length; sIdx++) {
            const sh = maskShapes[sIdx];
            if (!sh || !Array.isArray(sh.points) || sh.points.length < 3) continue;
            ctx.save();
            ctx.globalCompositeOperation = sh.isErase ? 'destination-out' : 'source-over';
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(sh.points[0].x * w, sh.points[0].y * h);
            for (let i = 1; i < sh.points.length; i++) {
                ctx.lineTo(sh.points[i].x * w, sh.points[i].y * h);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
    }

    /**
     * Kenar İtme (Forward Warp / Liquify Push) — rawMaskCanvas alfa kanalını
     * fırça dairesi içinde sürükleme yönünde yumuşak çift doğrusal interpolasyonla iter.
     */
    function pushEdgeSegment(rawCanvas, u0, v0, u1, v1, radiusPx) {
        if (!rawCanvas || !rawCanvas.width || !rawCanvas.height) return false;
        const w = rawCanvas.width;
        const h = rawCanvas.height;
        const ctx = rawCanvas.getContext('2d');

        const px0 = u0 * w;
        const py0 = v0 * h;
        const px1 = u1 * w;
        const py1 = v1 * h;
        const totalDx = px1 - px0;
        const totalDy = py1 - py0;
        const dist = Math.hypot(totalDx, totalDy);
        if (dist < 0.25) return false;

        const r = Math.max(6, Math.min(180, radiusPx || 24));
        const rSq = r * r;
        const maxStep = Math.max(1.5, r * 0.28);
        const steps = Math.max(1, Math.min(24, Math.ceil(dist / maxStep)));
        const sdx = totalDx / steps;
        const sdy = totalDy / steps;

        let changed = false;
        for (let s = 0; s < steps; s++) {
            const cx = px0 + sdx * (s + 0.5);
            const cy = py0 + sdy * (s + 0.5);

            const x0 = Math.max(0, Math.floor(cx - r - 2));
            const y0 = Math.max(0, Math.floor(cy - r - 2));
            const x1 = Math.min(w - 1, Math.ceil(cx + r + 2));
            const y1 = Math.min(h - 1, Math.ceil(cy + r + 2));
            const bw = x1 - x0 + 1;
            const bh = y1 - y0 + 1;
            if (bw <= 1 || bh <= 1) continue;

            const img = ctx.getImageData(x0, y0, bw, bh);
            const data = img.data;
            const srcAlpha = new Uint8Array(bw * bh);
            let minA = 255;
            let maxA = 0;
            for (let i = 0; i < srcAlpha.length; i++) {
                const a = data[i * 4 + 3];
                srcAlpha[i] = a;
                if (a < minA) minA = a;
                if (a > maxA) maxA = a;
            }
            // Bölge tamamen boş veya tamamen doluysa kaydırılacak sınır yoktur
            if (minA === maxA) continue;

            for (let ly = 0; ly < bh; ly++) {
                const py = y0 + ly;
                const dy = py - cy;
                const dySq = dy * dy;
                if (dySq >= rSq) continue;

                for (let lx = 0; lx < bw; lx++) {
                    const px = x0 + lx;
                    const dx = px - cx;
                    const dSq = dx * dx + dySq;
                    if (dSq >= rSq) continue;

                    const norm = 1 - dSq / rSq;
                    const strength = norm * norm * 0.9;
                    const sx = lx - sdx * strength;
                    const sy = ly - sdy * strength;

                    const ix0 = Math.floor(sx);
                    const iy0 = Math.floor(sy);
                    const fx = sx - ix0;
                    const fy = sy - iy0;

                    const sample = (gx, gy) => {
                        const cgx = Math.max(0, Math.min(bw - 1, gx));
                        const cgy = Math.max(0, Math.min(bh - 1, gy));
                        return srcAlpha[cgy * bw + cgx];
                    };

                    const a00 = sample(ix0, iy0);
                    const a10 = sample(ix0 + 1, iy0);
                    const a01 = sample(ix0, iy0 + 1);
                    const a11 = sample(ix0 + 1, iy0 + 1);

                    const top = a00 + (a10 - a00) * fx;
                    const bot = a01 + (a11 - a01) * fx;
                    const nextA = Math.max(0, Math.min(255, Math.round(top + (bot - top) * fy)));

                    const outIdx = (ly * bw + lx) * 4;
                    data[outIdx] = 255;
                    data[outIdx + 1] = 255;
                    data[outIdx + 2] = 255;
                    data[outIdx + 3] = nextA;
                    changed = true;
                }
            }
            ctx.putImageData(img, x0, y0);
        }
        return changed;
    }

    /**
     * Köşe Düzenle modunda (edit_vertices) tuval SVG katmanına çokgen dış hatlarını,
     * sürüklenebilir köşe tutamaçlarını ve yeni nokta ekleme (+) tutamaçlarını çizer.
     */
    function renderShapesOverlay(svg, maskShapes, editingShapeId, selectedVertexIdx, toContainerNorm, rw, rh) {
        if (!svg || !Array.isArray(maskShapes) || maskShapes.length === 0) return;

        for (let sIdx = 0; sIdx < maskShapes.length; sIdx++) {
            const sh = maskShapes[sIdx];
            if (!sh || !Array.isArray(sh.points) || sh.points.length < 3) continue;
            const isSelected = sh.id === editingShapeId;
            const cPts = sh.points.map(p => toContainerNorm(p.x, p.y));

            const poly = document.createElementNS(SVG_NS, 'polygon');
            poly.setAttribute('points', cPts.map(cp => `${(cp.x * 1000).toFixed(1)},${(cp.y * 1000).toFixed(1)}`).join(' '));
            poly.setAttribute('fill', isSelected
                ? (sh.isErase ? 'rgba(245, 158, 11, 0.14)' : 'rgba(56, 189, 248, 0.14)')
                : 'rgba(255, 255, 255, 0.04)');
            poly.setAttribute('stroke', isSelected ? (sh.isErase ? '#f59e0b' : '#38bdf8') : 'rgba(255, 255, 255, 0.55)');
            poly.setAttribute('stroke-width', isSelected ? '2.2' : '1.4');
            if (!isSelected) poly.setAttribute('stroke-dasharray', '5 4');
            poly.setAttribute('vector-effect', 'non-scaling-stroke');
            svg.appendChild(poly);

            if (!isSelected) continue;

            // Kenar ortası "+" tutamaçları (yeni köşe eklemek için)
            for (let i = 0; i < cPts.length; i++) {
                const a = cPts[i];
                const b = cPts[(i + 1) % cPts.length];
                const segPx = Math.hypot((b.x - a.x) * rw, (b.y - a.y) * rh);
                if (segPx < 24) continue;

                const mx = ((a.x + b.x) * 0.5) * 1000;
                const my = ((a.y + b.y) * 0.5) * 1000;
                const mid = document.createElementNS(SVG_NS, 'circle');
                mid.setAttribute('cx', mx.toFixed(1));
                mid.setAttribute('cy', my.toFixed(1));
                mid.setAttribute('r', '4');
                mid.setAttribute('fill', sh.isErase ? '#f59e0b' : '#38bdf8');
                mid.setAttribute('fill-opacity', '0.78');
                mid.setAttribute('stroke', '#ffffff');
                mid.setAttribute('stroke-width', '1.4');
                mid.setAttribute('vector-effect', 'non-scaling-stroke');
                svg.appendChild(mid);
            }

            // Köşe sürükleme tutamaçları
            for (let i = 0; i < cPts.length; i++) {
                const cp = cPts[i];
                const isSelV = (i === selectedVertexIdx);
                const circ = document.createElementNS(SVG_NS, 'circle');
                circ.setAttribute('cx', (cp.x * 1000).toFixed(1));
                circ.setAttribute('cy', (cp.y * 1000).toFixed(1));
                circ.setAttribute('r', isSelV ? '6.5' : '5.2');
                circ.setAttribute('fill', isSelV ? '#38bdf8' : '#ffffff');
                circ.setAttribute('stroke', isSelV ? '#ffffff' : (sh.isErase ? '#b45309' : '#0f172a'));
                circ.setAttribute('stroke-width', '2');
                circ.setAttribute('vector-effect', 'non-scaling-stroke');
                svg.appendChild(circ);
            }
        }
    }

    /**
     * Köşe Düzenle modunda tıklamanın hangi köşe, orta nokta veya şekle denk geldiğini bulur.
     */
    function hitTestShapes(containerPos, maskShapes, editingShapeId, toContainerNorm, rw, rh) {
        if (!containerPos || !Array.isArray(maskShapes) || maskShapes.length === 0) return null;
        const pxX = containerPos.x * rw;
        const pxY = containerPos.y * rh;

        // 1. Önce aktif şeklin köşelerini kontrol et
        const activeShape = maskShapes.find(s => s && s.id === editingShapeId) || maskShapes[maskShapes.length - 1];
        if (activeShape && Array.isArray(activeShape.points)) {
            for (let i = 0; i < activeShape.points.length; i++) {
                const cp = toContainerNorm(activeShape.points[i].x, activeShape.points[i].y);
                if (Math.hypot(pxX - cp.x * rw, pxY - cp.y * rh) <= 13) {
                    return { kind: 'vertex', shapeId: activeShape.id, index: i };
                }
            }
            // 2. Kenar ortası "+" noktalarını kontrol et
            for (let i = 0; i < activeShape.points.length; i++) {
                const a = toContainerNorm(activeShape.points[i].x, activeShape.points[i].y);
                const b = toContainerNorm(activeShape.points[(i + 1) % activeShape.points.length].x, activeShape.points[(i + 1) % activeShape.points.length].y);
                if (Math.hypot((b.x - a.x) * rw, (b.y - a.y) * rh) < 24) continue;
                const mx = ((a.x + b.x) * 0.5) * rw;
                const my = ((a.y + b.y) * 0.5) * rh;
                if (Math.hypot(pxX - mx, pxY - my) <= 11) {
                    return { kind: 'midpoint', shapeId: activeShape.id, insertIndex: i + 1 };
                }
            }
        }

        // 3. Başka bir şeklin köşesi veya kenarı/içi tıklandıysa onu seç
        for (let sIdx = maskShapes.length - 1; sIdx >= 0; sIdx--) {
            const sh = maskShapes[sIdx];
            if (!sh || !Array.isArray(sh.points) || sh.points.length < 3) continue;
            for (let i = 0; i < sh.points.length; i++) {
                const cp = toContainerNorm(sh.points[i].x, sh.points[i].y);
                if (Math.hypot(pxX - cp.x * rw, pxY - cp.y * rh) <= 13) {
                    return { kind: 'vertex', shapeId: sh.id, index: i };
                }
            }
            // Point-in-polygon testi
            let inside = false;
            const cPts = sh.points.map(p => toContainerNorm(p.x, p.y));
            for (let i = 0, j = cPts.length - 1; i < cPts.length; j = i++) {
                const xi = cPts[i].x * rw, yi = cPts[i].y * rh;
                const xj = cPts[j].x * rw, yj = cPts[j].y * rh;
                const intersect = ((yi > pxY) !== (yj > pxY)) && (pxX < (xj - xi) * (pxY - yi) / ((yj - yi) || 1e-9) + xi);
                if (intersect) inside = !inside;
            }
            if (inside) {
                return { kind: 'select_shape', shapeId: sh.id };
            }
        }
        return null;
    }

    /**
     * Devam eden taslak çokgen çiziminde tıklamanın mevcut köşeye denk gelip gelmediğini bulur.
     */
    function hitTestDraftPolygon(containerPos, polygonPoints, toContainerNorm, rw, rh) {
        if (!containerPos || !Array.isArray(polygonPoints) || polygonPoints.length === 0) return -1;
        const pxX = containerPos.x * rw;
        const pxY = containerPos.y * rh;
        for (let i = polygonPoints.length - 1; i >= 0; i--) {
            const cp = toContainerNorm(polygonPoints[i].x, polygonPoints[i].y);
            if (Math.hypot(pxX - cp.x * rw, pxY - cp.y * rh) <= 13) {
                return i;
            }
        }
        return -1;
    }

    window.ForegroundMaskEditor = {
        cloneShapes: _cloneShapes,
        simplifyClosedPath,
        traceMaskContours,
        recompositeMask,
        pushEdgeSegment,
        renderShapesOverlay,
        hitTestShapes,
        hitTestDraftPolygon
    };
})(window);
