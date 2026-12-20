/* ============================================================
   kolaj.js — v10 PRO
   - Tüm çerçeveler absolute (bağımsız)
   - Seçim + Taşıma + Boyutlandırma + Döndürme
   - Sağ panel özellik editörü
   - Ctrl+Z geri al
   - Foto zoom/pan
============================================================ */
console.log('📸 Kolaj v10 PRO yükleniyor...');

// ==================== GLOBAL DURUM ====================
var _kolajAktif = null;
var _kolajGecmis = [];
var _kolajMaxGecmis = 50;

// Yeni: Format (ölçü) değiştiğinde fotoğrafları ve kolaj yazılarını yeni ölçüye göre tekrar ölçeklendir
function _kolajTextResponsiveFit(){
    try {
        var wrap = document.getElementById('kolaj-wrapper');
        if(!wrap) return;
        var wRect = wrap.getBoundingClientRect();
        var canvasEl = document.getElementById('canvas-container');
        var cW = (canvasEl && parseInt(canvasEl.style.width, 10)) || wRect.width || 1920;
        var cH = (canvasEl && parseInt(canvasEl.style.height, 10)) || wRect.height || 1080;
        var rawGeom = Math.sqrt((cW / 1920) * (cH / 1080));
        var geom = (cW < 1400 && cH > cW) ? Math.max(0.95, rawGeom) : Math.max(0.75, rawGeom);
        var minKolajFloor = Math.round(18 * Math.max(1.0, rawGeom));

        wrap.querySelectorAll('.kolaj-yazi *').forEach(function(el){
            if(!el || !el.style) return;
            var bilgiKey = el.dataset && el.dataset.bilgi;
            var isPriceOrPhone = (bilgiKey === 'fiyat' || bilgiKey === 'telefon');
            el.style.wordBreak = 'normal';
            el.style.overflowWrap = isPriceOrPhone ? 'normal' : 'break-word';
            if (isPriceOrPhone) el.style.whiteSpace = 'nowrap';
            var rawFs = el.dataset.kolajOrigFs ? parseFloat(el.dataset.kolajOrigFs) : parseFloat(el.style.fontSize);
            if(rawFs > 0){
                if(!el.dataset.kolajOrigFs) el.dataset.kolajOrigFs = String(rawFs);
                var scaled = Math.round(rawFs * geom);
                if(cW >= 800 && rawFs >= 10) scaled = Math.max(minKolajFloor, scaled);
                el.style.fontSize = scaled + 'px';
            }
        });

        // Fiyat & telefon tek satır sığdırma
        if (typeof window.fitCanvaSingleLine === 'function') {
            wrap.querySelectorAll('[data-bilgi="fiyat"]').forEach(function(el){
                window.fitCanvaSingleLine(el, 'price', cW);
            });
            wrap.querySelectorAll('[data-bilgi="telefon"]').forEach(function(el){
                window.fitCanvaSingleLine(el, 'contact', cW);
            });
        }

        // Kutu dışına taşan kolaj metin bloklarını kutu içine sığdır
        var minFit = Math.round(14 * Math.max(1.0, rawGeom));
        wrap.querySelectorAll('.kolaj-yazi').forEach(function(box){
            for(var step = 0; step < 6; step++){
                if(box.scrollHeight <= box.clientHeight + 2 && box.scrollWidth <= box.clientWidth + 2) break;
                var changed = false;
                box.querySelectorAll('*').forEach(function(ch){
                    var fs = parseFloat(ch.style && ch.style.fontSize);
                    if(fs > minFit){
                        ch.style.fontSize = Math.max(minFit, Math.round(fs * 0.88)) + 'px';
                        changed = true;
                    }
                });
                if(!changed) break;
            }
        });
        if (typeof window.applyAdaptiveLogoStyle === 'function') {
            window.applyAdaptiveLogoStyle(canvasEl || document.getElementById('canvas-container'), cW, cH);
        }
    } catch(e){}
}

function _kolajIsPortrait(){
    var c = _kolajCanvas();
    if (!c) return false;
    var w = parseInt(c.style.width, 10) || c.offsetWidth || 1920;
    var h = parseInt(c.style.height, 10) || c.offsetHeight || 1080;
    return (w / h) < 0.85;
}

function _kolajFormatGuncelle(){
    try {
        var wrap = document.getElementById('kolaj-wrapper');
        if (wrap && typeof _kolajAktif === 'string' && _kolajAktif) {
            window.isCanvaMode = true;
            if (typeof isCanvaMode !== 'undefined') isCanvaMode = true;
            var nowPortrait = _kolajIsPortrait();
            var prevPortrait = wrap.dataset.kolajPortrait === '1';
            if (wrap.dataset.kolajPortrait !== undefined && nowPortrait !== prevPortrait) {
                if (typeof _cerceveSecimKaldir === 'function') _cerceveSecimKaldir();
                _cerPendingEl = null; _cerPendingBilgi = null; _cerDrag = null;
                _resizeEl = null; _rotateEl = null;
                var savedSlots = {};
                wrap.querySelectorAll('.kolaj-foto').forEach(function(slot){
                    var no = slot.dataset.kolajNo;
                    var src = slot.dataset.kolajSrc || '';
                    if (!src) {
                        var innerDiv = slot.querySelector('.kolaj-inner-zoom');
                        if (innerDiv && innerDiv.style && innerDiv.style.backgroundImage) {
                            src = innerDiv.style.backgroundImage.replace(/^url\(["']?/, '').replace(/["']?\)$/, '');
                        }
                    }
                    if (!src) {
                        var imgEl = slot.querySelector('.kolaj-inner-zoom img');
                        if (imgEl && imgEl.src) src = imgEl.src;
                    }
                    if (no && src && src !== 'none') {
                        savedSlots[no] = { src: src, isSample: slot.dataset.isSample || '0' };
                    }
                });
                var fnName = '_kolaj' + _kolajAktif.replace(/^kolaj/, '');
                if (typeof window[fnName] === 'function') {
                    window[fnName]();
                    var newWrap = document.getElementById('kolaj-wrapper');
                    if (newWrap) {
                        newWrap.dataset.kolajPortrait = nowPortrait ? '1' : '0';
                        var missingDefault = false;
                        newWrap.querySelectorAll('.kolaj-foto').forEach(function(slot){
                            var sv = savedSlots[slot.dataset.kolajNo];
                            if (sv && sv.src && typeof _kolajTekFotoYukle === 'function') {
                                _kolajTekFotoYukle(slot, sv.src, function(){
                                    if (sv.isSample === '1') slot.dataset.isSample = '1';
                                    else delete slot.dataset.isSample;
                                });
                            } else {
                                missingDefault = true;
                            }
                        });
                        if (missingDefault && typeof _kolajVarsayilanFotolariYukle === 'function') {
                            _kolajVarsayilanFotolariYukle(newWrap, true);
                        }
                    }
                }
            }
        }
    } catch(e){}
    document.querySelectorAll('.kolaj-foto').forEach(function(el){
        if(el.dataset.kzReady !== '1') return;
        var fotoW = parseFloat(el.dataset.kzFotoW), fotoH = parseFloat(el.dataset.kzFotoH);
        var kutuW = el.offsetWidth, kutuH = el.offsetHeight;
        if(fotoW && fotoH && kutuW && kutuH) {
            var minScale = Math.max(kutuW/fotoW, kutuH/fotoH);
            el.dataset.kzScale = String(minScale);
            el.dataset.kzMinScale = String(minScale * 0.5);
            el.dataset.kzX = String((kutuW - fotoW * minScale) / 2);
            el.dataset.kzY = String((kutuH - fotoH * minScale) / 2);
            if(typeof _kzTransform === 'function') _kzTransform(el);
        }
    });
    _kolajTextResponsiveFit();
}
window._kolajFormatGuncelle = _kolajFormatGuncelle;
window._kolajTextResponsiveFit = _kolajTextResponsiveFit;
var _seciliCerceve = null;
var _kolajBilgiler = {
    baslik: 'SATILIK LÜKS DAİRE',
    altBaslik: 'MERKEZİ KONUM',
    fiyat: '6.750.000 TL',
    ozellik1: '4+1',
    ozellik2: '180 m²',
    ozellik3: 'Doğalgaz',
    telefon: '0532 000 00 00',
    aciklama: 'Merkezi konumda profesyonel yaşam alanı',
    bgRenk: ''
};

// ==================== SEKME OLUŞTUR ====================
function _kolajInit(){
    var canvaPanel = document.getElementById('tpl-content-kolaj');
    if(!canvaPanel){ setTimeout(_kolajInit, 500); return; }
    
    if(document.getElementById('kolaj-icerik')) return; // already added
    
    var panel = document.createElement('div');
    panel.id = 'kolaj-icerik';
    // Removed margins and borders because accordion already has padding
    panel.innerHTML = _kolajPanelHTML();
    
    canvaPanel.appendChild(panel);
    
    _kolajBtnBind();
    _kolajBilgiInputlariBind();
    console.log('✅ Kolaj şablonları Şablonlar sekmesine eklendi');
}

function _kolajPanelHTML(){
    return ''+
        '<div style="display:flex;gap:6px;margin-bottom:10px;">'+
            '<button class="btn-action" onclick="_kolajTopluFotoSec()" style="flex:2;"><i class="fa-solid fa-images"></i> Toplu Görsel Seç</button>'+
            '<button class="btn-action" onclick="_kolajGeriAl()" style="flex:1;" title="Geri Al"><i class="fa-solid fa-rotate-left"></i> Geri Al</button>'+
            '<button class="btn-action" onclick="_kolajSifirla()" style="flex:1;" title="Sıfırla"><i class="fa-solid fa-arrows-rotate"></i> Sıfırla</button>'+
        '</div>'+
        '<div class="canva-tpl-grid" id="kolajGrid"></div>'+
        
        // Seçili çerçeve editörü (çerçeveye tıklandığında açılır)
        '<div id="cerceveEditor" style="display:none;margin-top:12px;padding-top:10px;border-top:1px solid #e2e8f0;">'+
            '<div class="section-title"><i class="fa-solid fa-border-all" style="color:#0284c7; margin-right:6px;"></i>Seçili Çerçeve</div>'+
            '<div id="cerceveEditorIcerik"></div>'+
        '</div>';
}

function _kolajBilgiInputlariBind(){
    // Metinler merkezi tpl-content-info panelinden senkronize edilir
    if (typeof window.syncKolajFromForm === 'function') {
        window.syncKolajFromForm();
    }
}

window._kolajBilgiler = _kolajBilgiler;

window.syncKolajFromForm = function() {
    try {
        if (typeof _kolajBilgiler === 'undefined') return;
        var tData = (typeof window.getUnifiedTemplateData === 'function')
            ? window.getUnifiedTemplateData()
            : null;
        if (tData) {
            _kolajBilgiler.baslik = tData.title || 'SATILIK LÜKS DAİRE';
            _kolajBilgiler.fiyat = tData.price || '6.750.000 TL';
            _kolajBilgiler.altBaslik = tData.sub || 'MERKEZİ KONUM';
            _kolajBilgiler.telefon = tData.contact ? tData.contact.replace(/^EMLAK STÜDYOM\s*\|\s*/i, '') : '0532 000 00 00';
            
            var lines = tData.featsLines || [];
            _kolajBilgiler.ozellik1 = lines[0] || '4+1';
            _kolajBilgiler.ozellik2 = lines[1] || '180 m²';
            _kolajBilgiler.ozellik3 = lines[2] || 'Merkezi Konum';
            _kolajBilgiler.aciklama = (lines.length > 0 ? lines.slice(0, 3).join(' • ') : '') || 'Merkezi konumda profesyonel yaşam alanı';
        }
        if (typeof _kolajBilgiGuncelle === 'function') {
            _kolajBilgiGuncelle();
        }
    } catch(e) {
        console.error("syncKolajFromForm error:", e);
    }
};

function _kolajBilgiGuncelle(){
    var wrap = document.getElementById('kolaj-wrapper');
    if(!wrap) return;
    Object.keys(_kolajBilgiler).forEach(function(k){
        var els = wrap.querySelectorAll('[data-bilgi="'+k+'"]');
        els.forEach(function(el){ el.textContent = _kolajBilgiler[k]; });
    });
}

function _kolajBgUygula(color1, color2){
    var wrap = document.getElementById('kolaj-wrapper');
    if(!wrap) return;
    var r1El = document.getElementById('kolajBgRenk1');
    var r2El = document.getElementById('kolajBgRenk2');
    var r1 = color1 || (r1El ? r1El.value : '#0d1b3d');
    var r2 = color2 || (r2El ? r2El.value : '#1a2f5c');
    wrap.style.background = 'linear-gradient(135deg,'+r1+' 0%,'+r2+' 100%)';
    _kolajDurumKaydet();
}

// ==================== 10 ŞABLON ====================
var KOLAJ_SABLONLARI = [
    {id:'kolaj1',  name:'Sol Bilgi & 4 Vitrin',    fn:'_kolaj1',  tag:'4 Foto', layout:'kolaj-1', desc:'Sol sütun, geniş vitrin, 3 kare', bg1:'#0d1b3d', bg2:'#1a2f5c', accent:'#c9a961'},
    {id:'kolaj2',  name:'Geniş Hero & 4 Kare',     fn:'_kolaj2',  tag:'5 Foto', layout:'kolaj-2', desc:'Üst geniş vitrin, 4 alt kare', bg1:'#000000', bg2:'#1a1a1a', accent:'#d4af37'},
    {id:'kolaj3',  name:'Panoramik & 6 Kare',     fn:'_kolaj3',  tag:'7 Foto', layout:'kolaj-3', desc:'Büyük arazi görseli & 6 detay', bg1:'#0d3520', bg2:'#1a5c3a', accent:'#c9a961'},
    {id:'kolaj4',  name:'4 Eşit Kare & Rozet',    fn:'_kolaj4',  tag:'4 Foto', layout:'kolaj-4', desc:'Dörtlü ızgara & orta rozet', bg1:'#0a2540', bg2:'#1e5f8e', accent:'#7dd3fc'},
    {id:'kolaj5',  name:'Çapraz Kesim & 5 Kare',  fn:'_kolaj5',  tag:'6 Foto', layout:'kolaj-5', desc:'Açılı sol görsel, sağ 5 kare', bg1:'#3d0d1b', bg2:'#5c1a2f', accent:'#f5e6d3'},
    {id:'kolaj6',  name:'Kristal Buzlu Çerçeve',  fn:'_kolaj6',  tag:'5 Foto', layout:'kolaj-6', desc:'Dikey vitrin & yuvarlak detaylar', bg1:'#a8d5e2', bg2:'#5b9bb8', accent:'#2c5f7f'},
    {id:'kolaj7',  name:'4 Dikey Dergi Şeridi',   fn:'_kolaj7',  tag:'4 Foto', layout:'kolaj-7', desc:'Dergi tarzı sütun yerleşimi', bg1:'#faf8f3', bg2:'#ede7d9', accent:'#8b7355'},
    {id:'kolaj8',  name:'İkili Dikey & 5 Alt Kare', fn:'_kolaj8', tag:'7 Foto', layout:'kolaj-8', desc:'İki yan sütun & alt şerit', bg1:'#1a3a2a', bg2:'#2d5c42', accent:'#d4af37'},
    {id:'kolaj9',  name:'Elmas Asimetrik Vitrin', fn:'_kolaj9',  tag:'5 Foto', layout:'kolaj-9', desc:'Geniş sol vitrin & 4 sağ kare', bg1:'#0f1a2e', bg2:'#1a2a44', accent:'#d4af37'},
    {id:'kolaj10', name:'Tam Boy Magazin Kapak',  fn:'_kolaj10', tag:'7 Foto', layout:'kolaj-10', desc:'Tam ekran zemin & 6 yan vitrin', bg1:'#1a1a2e', bg2:'#16213e', accent:'#c0c0c0'}
];

function _kolajBtnBind(){
    var grid = document.getElementById('kolajGrid');
    if(!grid) return;
    grid.innerHTML = '';
    KOLAJ_SABLONLARI.forEach(function(s, idx){
        var card = window.createTemplateCard ? window.createTemplateCard(s, idx, 'Kolaj', function(id, cardEl){
            _cerceveSecimKaldir();
            if(window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
                window.CanvasEmptyState.dismiss();
            }

            // Eski kolajdaki mevcut kullanıcı fotoğraflarını koru
            var oldWrap = document.getElementById('kolaj-wrapper');
            if (oldWrap) {
                var prevSlots = Array.from(oldWrap.querySelectorAll('.kolaj-foto'));
                prevSlots.sort(function(a, b){
                    return (parseInt(a.dataset.kolajNo, 10) || 0) - (parseInt(b.dataset.kolajNo, 10) || 0);
                });
                var prevPhotos = [];
                prevSlots.forEach(function(ps){
                    if (ps.dataset.isSample !== '1') {
                        var inner = ps.querySelector('.kolaj-inner-zoom');
                        var bg = inner ? inner.style.backgroundImage : (ps.style.backgroundImage || '');
                        var m = bg ? bg.match(/url\(['"]?(.*?)['"]?\)/) : null;
                        if (m && m[1] && !m[1].includes('luxury_villa') && !m[1].includes('horizontal_interior') && !m[1].includes('bodrum_luxury_villa')) {
                            prevPhotos.push(m[1]);
                        }
                    }
                });
                if (prevPhotos.length > 0 && window.PhotoStagingArchive && typeof window.PhotoStagingArchive.addItem === 'function') {
                    prevPhotos.slice().reverse().forEach(function(u, pIdx){
                        var exists = window.PhotoStagingArchive.items.some(function(it){ return (it.dataUrl === u || it.originalDataUrl === u); });
                        if (!exists) {
                            window.PhotoStagingArchive.addItem({
                                id: 'slot_prev_' + Date.now() + '_' + pIdx,
                                dataUrl: u,
                                thumbUrl: u,
                                title: 'Kolaj Görseli',
                                key: 'local_file'
                            }, false);
                        }
                    });
                }
            }

            if(typeof clearAllTemplates === 'function') clearAllTemplates(true);
            window.isCanvaMode = true;
            if (typeof isCanvaMode !== 'undefined') isCanvaMode = true;
            if(typeof window.syncKolajFromForm === 'function') window.syncKolajFromForm();
            if(typeof window[s.fn] === 'function') window[s.fn]();
            _kolajAktif = s.id;
            window._kolajAktif = s.id;
            _kolajGecmis = [];
            if(typeof _kolajVarsayilanFotolariYukle === 'function') _kolajVarsayilanFotolariYukle();
            _kolajTextResponsiveFit();
            if(window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
                window.CanvasEmptyState.dismiss();
                if(typeof window.CanvasEmptyState.hide === 'function') window.CanvasEmptyState.hide();
            }
            var es = document.getElementById('canvasEmptyState');
            if (es) {
                es.classList.add('is-hidden');
                es.style.setProperty('display', 'none', 'important');
                es.style.setProperty('visibility', 'hidden', 'important');
                es.style.setProperty('opacity', '0', 'important');
                es.style.setProperty('pointer-events', 'none', 'important');
            }
            setTimeout(_kolajDurumKaydet, 100);
        }) : null;
        if(card) grid.appendChild(card);
    });
}

// ==================== YARDIMCILAR ====================
function _kolajCanvas(){
    return document.getElementById('canvas-container') 
        || document.getElementById('canvas-container')
        || document.getElementById('photo-layer');
}

function _kolajTemizle(){
    var eski = document.getElementById('kolaj-wrapper');
    if(eski) eski.remove();
    
    // Şablonlar arası geçişte eski şablon elementlerini temizle
    document.querySelectorAll('.canva-generated').forEach(el => {
        if(el.parentNode) el.remove();
        if(typeof canvaOverlays !== 'undefined') {
            const idx = canvaOverlays.indexOf(el);
            if(idx > -1) canvaOverlays.splice(idx, 1);
        }
    });

    var es = document.getElementById('canvasEmptyState');
    if (es) {
        es.style.removeProperty('display');
        es.style.removeProperty('visibility');
        es.style.removeProperty('opacity');
        es.style.removeProperty('pointer-events');
    }
    if (window.PhotoStagingArchive && typeof window.PhotoStagingArchive.syncCanvasCarouselBadge === 'function') {
        window.PhotoStagingArchive.syncCanvasCarouselBadge();
    }
}
window._kolajTemizle = _kolajTemizle;
window.kolajTemizle = _kolajTemizle;

function _kolajWrapper(bg1, bg2){
    _kolajTemizle();
    if(window.CanvasEmptyState && typeof window.CanvasEmptyState.dismiss === 'function') {
        window.CanvasEmptyState.dismiss();
        if(typeof window.CanvasEmptyState.hide === 'function') window.CanvasEmptyState.hide();
    }
    var es = document.getElementById('canvasEmptyState');
    if (es) {
        es.classList.add('is-hidden');
        es.style.setProperty('display', 'none', 'important');
        es.style.setProperty('visibility', 'hidden', 'important');
        es.style.setProperty('opacity', '0', 'important');
        es.style.setProperty('pointer-events', 'none', 'important');
    }
    var w = document.createElement('div');
    w.id = 'kolaj-wrapper';
    w.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;z-index:3;box-sizing:border-box;overflow:hidden;'+
        'background:linear-gradient(135deg,'+bg1+' 0%,'+bg2+' 100%);';
    if (window.TemplateFrame && typeof window.TemplateFrame.onTemplateChanged === 'function') {
        window.TemplateFrame.onTemplateChanged('kolaj', 'kolaj');
    }
    var cb = document.getElementById('canvasCarouselBadge');
    if (cb) cb.style.display = 'none';
    return w;
}

// Foto kutusu - ABSOLUTE pozisyon ile
// x,y,w,h => yüzdelik (0-100)
function _foto(no, x, y, w, h, opts){
    opts = opts || {};
    var radius = opts.radius || '8px';
    var border = opts.border || '2px dashed rgba(255,255,255,0.4)';
    var extra = opts.extra || '';
    return '<div class="kolaj-cerceve kolaj-foto" data-kolaj-no="'+no+'" data-tip="foto" '+
           'style="position:absolute;z-index:2;left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;'+
           'background:rgba(255,255,255,0.05);border:'+border+';border-radius:'+radius+';'+
           'overflow:hidden;cursor:pointer;display:flex;align-items:center;justify-content:center;'+
           'color:#fff;font-weight:800;box-sizing:border-box;'+extra+'">'+
           '<div class="kolaj-placeholder" style="pointer-events:none;text-align:center;font-size:26px;opacity:0.7;">'+
           '📷<br>Foto '+no+'<br><span style="font-size:14px;">Tıkla</span>'+
           '</div>'+
           '</div>';
}

// Yazı kutusu - ABSOLUTE pozisyon
function _yazi(x, y, w, h, icerik, opts){
    opts = opts || {};
    var bg = opts.bg || 'transparent';
    var color = opts.color || '#fff';
    var padding = opts.padding || '15px';
    var radius = opts.radius || '0';
    var border = opts.border || 'none';
    var extra = opts.extra || '';
    return '<div class="kolaj-cerceve kolaj-yazi" data-tip="yazi" '+
           'style="position:absolute;z-index:12;left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;'+
           'background:'+bg+';color:'+color+';padding:'+padding+';border-radius:'+radius+';'+
           'border:'+border+';box-sizing:border-box;overflow:hidden;'+extra+'">'+
           icerik+
           '</div>';
}

function _b(alan, defaultText){
    return '<span data-bilgi="'+alan+'" class="kolaj-bilgi-item" style="display:inline-block;padding:2px 4px;margin:-2px -4px;cursor:text;pointer-events:auto;">'+(_kolajBilgiler[alan] || defaultText)+'</span>';
}

function _kolajAlanEtiketi(alan){
    var map = {
        baslik: 'Başlık',
        altBaslik: 'Konum / Alt Başlık',
        fiyat: 'Fiyat',
        fiyatEtiket: 'Fiyat Etiketi',
        telefon: 'İletişim / E-posta',
        ozellik1: 'Özellik 1',
        ozellik2: 'Özellik 2',
        ozellik3: 'Özellik 3',
        aciklama: 'Açıklama'
    };
    return map[alan] || 'Metin';
}

function _kolajTiklananBilgiBul(target, clientX, clientY){
    if (!target || !target.closest) return null;
    var direct = target.closest('[data-bilgi]');
    if (direct) return direct;
    var yaziBox = target.closest('.kolaj-yazi');
    if (!yaziBox) return null;
    var cur = target;
    for (var depth = 0; depth < 3 && cur && cur !== yaziBox; depth++) {
        var found = cur.querySelectorAll('[data-bilgi]');
        if (found.length === 1) return found[0];
        if (found.length > 1) break;
        cur = cur.parentElement;
    }
    var allBilgi = yaziBox.querySelectorAll('[data-bilgi]');
    if (allBilgi.length > 0 && typeof clientX === 'number' && typeof clientY === 'number') {
        var hitPad = 12;
        var bestEl = null, bestDist = Infinity;
        allBilgi.forEach(function(item){
            var r = item.getBoundingClientRect();
            if (!r || (r.width === 0 && r.height === 0)) return;
            if (clientX >= r.left - hitPad && clientX <= r.right + hitPad &&
                clientY >= r.top - hitPad && clientY <= r.bottom + hitPad) {
                var dx = clientX - (r.left + r.width / 2);
                var dy = clientY - (r.top + r.height / 2);
                var d = dx * dx + dy * dy;
                if (d < bestDist) {
                    bestDist = d;
                    bestEl = item;
                }
            }
        });
        if (bestEl) return bestEl;
    }
    if (allBilgi.length === 0) {
        var leaf = target;
        if (leaf !== yaziBox && leaf.children && leaf.children.length === 0 && leaf.textContent && leaf.textContent.trim()) {
            return leaf;
        }
        var leafHits = yaziBox.querySelectorAll('div, span, p');
        if (typeof clientX === 'number' && typeof clientY === 'number') {
            var bestLeaf = null, bestLeafDist = Infinity;
            leafHits.forEach(function(node){
                if (node.children && node.children.length > 0) return;
                if (!node.textContent || !node.textContent.trim()) return;
                var r = node.getBoundingClientRect();
                if (!r || (r.width === 0 && r.height === 0)) return;
                if (clientX >= r.left - 10 && clientX <= r.right + 10 &&
                    clientY >= r.top - 10 && clientY <= r.bottom + 10) {
                    var dx = clientX - (r.left + r.width / 2);
                    var dy = clientY - (r.top + r.height / 2);
                    var d = dx * dx + dy * dy;
                    if (d < bestLeafDist) {
                        bestLeafDist = d;
                        bestLeaf = node;
                    }
                }
            });
            if (bestLeaf) return bestLeaf;
        }
    }
    return null;
}

function _kolajBilgiSenkronizeEt(el){
    if (!el) return;
    var alan = el.dataset ? el.dataset.bilgi : '';
    var val = (el.textContent || '').trim();
    if (alan && typeof _kolajBilgiler === 'object' && _kolajBilgiler) {
        _kolajBilgiler[alan] = val;
    }
    var sideInput = alan ? document.querySelector('#cerceveEditorIcerik [data-ce-bilgi="'+alan+'"]') : null;
    if (sideInput && sideInput.value !== el.textContent) {
        sideInput.value = el.textContent;
    }
    if ((alan === 'fiyat' || alan === 'telefon') && typeof window.fitCanvaSingleLine === 'function') {
        var canvasEl = document.getElementById('canvas-container');
        var cW = (canvasEl && parseInt(canvasEl.style.width, 10)) || 1920;
        window.fitCanvaSingleLine(el, alan === 'fiyat' ? 'price' : 'contact', cW);
    }
}

function _kolajBilgiInlineDuzenle(el){
    if (!el) return;
    if (el.isContentEditable) return;
    el.contentEditable = 'true';
    el.style.outline = '2px dashed #0ff';
    el.style.outlineOffset = '3px';
    el.style.cursor = 'text';
    el.focus();

    var range = document.createRange();
    range.selectNodeContents(el);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);

    var onInput = function(){
        _kolajBilgiSenkronizeEt(el);
    };
    var kaydet = function(){
        el.contentEditable = 'false';
        el.style.outline = '';
        el.style.outlineOffset = '';
        el.style.cursor = el.dataset && el.dataset.bilgi ? 'text' : '';
        el.removeEventListener('blur', kaydet);
        el.removeEventListener('keydown', enterBitir);
        el.removeEventListener('input', onInput);
        _kolajBilgiSenkronizeEt(el);
        _kolajDurumKaydet();
    };
    var enterBitir = function(ev){
        if (ev.key === 'Enter' && !ev.shiftKey) {
            ev.preventDefault();
            el.blur();
        }
        if (ev.key === 'Escape') {
            el.blur();
        }
    };
    el.addEventListener('input', onInput);
    el.addEventListener('blur', kaydet);
    el.addEventListener('keydown', enterBitir);
}

// ==================== 10 ŞABLON (Hepsi absolute) ====================

function _kolaj1(){
    var c = _kolajCanvas(); if(!c) return;
    var isP = _kolajIsPortrait();
    var w = _kolajWrapper('#0d1b3d','#1a2f5c');
    w.dataset.kolajPortrait = isP ? '1' : '0';
    var statusTxt = String((_kolajBilgiler && _kolajBilgiler.altBaslik) || (document.getElementById('statusInput') && document.getElementById('statusInput').value) || '').toUpperCase();
    var priceHeading = statusTxt.indexOf('KİRALIK') !== -1 || statusTxt.indexOf('KIRALIK') !== -1 ? 'KİRA BEDELİ' : (statusTxt.indexOf('SATILIK') !== -1 ? 'SATIŞ FİYATI' : 'FİYAT');
    if (isP) {
        w.innerHTML =
            _foto(1, 4, 3, 92, 42, {radius:'10px', border:'2px dashed #c9a961'})+
            _foto(2, 4, 47, 29, 16, {radius:'8px', border:'2px dashed #c9a961'})+
            _foto(3, 35.5, 47, 29, 16, {radius:'8px', border:'2px dashed #c9a961'})+
            _foto(4, 67, 47, 29, 16, {radius:'8px', border:'2px dashed #c9a961'})+
            _yazi(4, 65, 92, 20,
                '<div style="display:inline-block;background:#c9a961;padding:6px 16px;border-radius:4px;font-size:18px;font-weight:900;color:#0d1b3d;letter-spacing:2px;">'+_b('altBaslik','SATILIK')+'</div>'+
                '<div style="font-size:44px;font-weight:900;line-height:1.12;margin-top:8px;color:#fff;word-break:normal;overflow-wrap:break-word;">'+_b('baslik','MERKEZ OFİS')+'</div>'+
                '<div style="font-size:21px;margin-top:6px;color:#fff;opacity:0.9;line-height:1.35;">'+_b('aciklama','Merkezi konumda...')+'</div>', {padding:'6px 0'})+
            _yazi(4, 86, 92, 12,
                '<div style="border-top:2px solid #c9a961;padding-top:10px;color:#fff;display:flex;justify-content:space-between;align-items:center;gap:12px;">'+
                '<div><div style="font-size:16px;opacity:0.75;letter-spacing:2px;">'+priceHeading+'</div>'+
                '<div style="font-size:40px;font-weight:900;color:#c9a961;line-height:1.1;white-space:nowrap;">'+_b('fiyat','18.000 TL')+'</div></div>'+
                '<div style="font-size:21px;font-weight:800;white-space:nowrap;">📞 '+_b('telefon','0532 000 00 00')+'</div></div>', {padding:'0'});
    } else {
        w.innerHTML = 
            _yazi(2.5, 3, 30.5, 62, 
                '<div style="display:inline-block;background:#c9a961;padding:7px 16px;border-radius:4px;font-size:20px;font-weight:900;color:#0d1b3d;letter-spacing:1.5px;max-width:100%;box-sizing:border-box;">'+_b('altBaslik','SATILIK')+'</div>'+
                '<div style="font-size:48px;font-weight:900;line-height:1.15;margin-top:12px;color:#fff;word-break:normal;overflow-wrap:break-word;">'+_b('baslik','MERKEZ OFİS')+'</div>'+
                '<div style="font-size:23px;margin-top:12px;color:#fff;opacity:0.9;line-height:1.4;">'+_b('aciklama','Merkezi konumda...')+'</div>')+
            _yazi(2.5, 67.5, 30.5, 29.5,
                '<div style="border-top:2px solid #c9a961;padding-top:12px;color:#fff;">'+
                '<div style="font-size:20px;opacity:0.7;letter-spacing:2px;">'+priceHeading+'</div>'+
                '<div style="font-size:42px;font-weight:900;color:#c9a961;line-height:1.2;white-space:nowrap;">'+_b('fiyat','18.000 TL')+'</div>'+
                '<div style="font-size:20px;margin-top:8px;white-space:nowrap;">📞 '+_b('telefon','0532 000 00 00')+'</div></div>')+
            _foto(1, 35, 3, 62.5, 62, {radius:'8px', border:'2px dashed #c9a961'})+
            _foto(2, 35, 67.5, 19.5, 29.5, {radius:'8px', border:'2px dashed #c9a961'})+
            _foto(3, 56.5, 67.5, 19.5, 29.5, {radius:'8px', border:'2px dashed #c9a961'})+
            _foto(4, 78, 67.5, 19.5, 29.5, {radius:'8px', border:'2px dashed #c9a961'});
    }
    c.appendChild(w);
}

function _kolaj2(){
    var c = _kolajCanvas(); if(!c) return;
    var isP = _kolajIsPortrait();
    var w = _kolajWrapper('#000','#1a1a1a');
    w.dataset.kolajPortrait = isP ? '1' : '0';
    w.innerHTML = 
        _yazi(5, 3, 90, 14,
            '<div style="text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center;height:100%;">'+
            '<div style="font-size:'+(isP ? 46 : 56)+'px;font-weight:900;color:#d4af37;line-height:1.15;word-break:normal;overflow-wrap:break-word;">'+_b('baslik','SATILIK LÜKS DAİRE')+'</div>'+
            '<div style="font-size:24px;opacity:0.7;letter-spacing:4px;margin-top:4px;color:#fff;line-height:1.1;">'+_b('altBaslik','MERKEZİ KONUM')+'</div></div>')+
        _foto(1, 5, 18, 90, 44, {radius:'12px', border:'2px dashed #d4af37'})+
        _foto(2, 5, 64, 21.5, 20, {radius:'8px', border:'2px dashed #d4af37'})+
        _foto(3, 28, 64, 21.5, 20, {radius:'8px', border:'2px dashed #d4af37'})+
        _foto(4, 51, 64, 21.5, 20, {radius:'8px', border:'2px dashed #d4af37'})+
        _foto(5, 74, 64, 21, 20, {radius:'8px', border:'2px dashed #d4af37'})+
        _yazi(5, 86, 90, 12,
            '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;background:#d4af37;border-radius:8px;color:#000;height:100%;box-sizing:border-box;align-content:center;align-items:center;padding:8px 14px;">'+
            '<div style="text-align:center;display:flex;flex-direction:column;justify-content:center;line-height:1.1;min-width:0;"><div style="font-size:15px;opacity:0.8;font-weight:900;margin-bottom:4px;">FİYAT</div><div style="font-size:34px;font-weight:900;white-space:nowrap;">'+_b('fiyat','15.000 TL')+'</div></div>'+
            '<div style="text-align:center;display:flex;flex-direction:column;justify-content:center;line-height:1.1;border-left:2px solid rgba(0,0,0,0.2);border-right:2px solid rgba(0,0,0,0.2);min-width:0;"><div style="font-size:15px;opacity:0.8;font-weight:900;margin-bottom:4px;">ALAN</div><div style="font-size:34px;font-weight:900;white-space:nowrap;">'+_b('ozellik2','120 m²')+'</div></div>'+
            '<div style="text-align:center;display:flex;flex-direction:column;justify-content:center;line-height:1.1;min-width:0;"><div style="font-size:15px;opacity:0.8;font-weight:900;margin-bottom:4px;">TELEFON</div><div style="font-size:28px;font-weight:900;white-space:nowrap;">'+_b('telefon','0532 000 00 00')+'</div></div>'+
            '</div>', {padding:'0'});
    c.appendChild(w);
}

function _kolaj3(){
    var c = _kolajCanvas(); if(!c) return;
    var isP = _kolajIsPortrait();
    var w = _kolajWrapper('#0d3520','#1a5c3a');
    w.dataset.kolajPortrait = isP ? '1' : '0';
    if (isP) {
        w.innerHTML =
            _yazi(4, 3, 62, 13,
                '<div style="display:inline-block;background:#c9a961;color:#0d3520;padding:5px 14px;border-radius:20px;font-size:18px;font-weight:900;">'+_b('altBaslik','🌿 SATILIK ARAZİ')+'</div>'+
                '<div style="font-size:40px;font-weight:900;margin-top:4px;color:#fff;line-height:1.12;word-break:normal;overflow-wrap:break-word;">'+_b('baslik','SÖĞÜTLÜ MAH.')+'</div>', {padding:'0'})+
            _yazi(68, 3, 28, 13,
                '<div style="text-align:right;color:#fff;"><div style="font-size:17px;opacity:0.75;">TOPLAM ALAN</div>'+
                '<div style="font-size:36px;font-weight:900;color:#c9a961;line-height:1.15;">'+_b('ozellik2','7.824 m²')+'</div></div>', {padding:'0'})+
            _foto(1, 4, 17, 92, 42, {radius:'12px', border:'3px dashed #c9a961'})+
            _foto(2, 4, 61, 29, 10, {radius:'6px', border:'2px dashed #c9a961'})+
            _foto(3, 35.5, 61, 29, 10, {radius:'6px', border:'2px dashed #c9a961'})+
            _foto(4, 67, 61, 29, 10, {radius:'6px', border:'2px dashed #c9a961'})+
            _foto(5, 4, 72.5, 29, 10, {radius:'6px', border:'2px dashed #c9a961'})+
            _foto(6, 35.5, 72.5, 29, 10, {radius:'6px', border:'2px dashed #c9a961'})+
            _foto(7, 67, 72.5, 29, 10, {radius:'6px', border:'2px dashed #c9a961'})+
            _yazi(4, 84, 58, 13,
                '<div style="background:rgba(0,0,0,0.4);border-left:4px solid #c9a961;padding:8px 12px;border-radius:6px;color:#fff;font-size:19px;height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:4px;">'+
                '<div>✓ '+_b('ozellik1','Fındık Bahçesi')+' • ✓ '+_b('ozellik3','2 Katlı Ev')+'</div>'+
                '<div style="white-space:nowrap;">📞 '+_b('telefon','0532 000 00 00')+'</div></div>', {padding:'0'})+
            _yazi(64, 84, 32, 13,
                '<div style="background:#c9a961;color:#0d3520;padding:8px;border-radius:6px;text-align:center;height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;">'+
                '<div style="font-size:15px;font-weight:900;opacity:0.75;">FİYAT</div><div style="font-size:32px;font-weight:900;line-height:1.1;white-space:nowrap;">'+_b('fiyat','11.000.000 TL')+'</div></div>', {padding:'0'});
    } else {
        w.innerHTML = 
            _yazi(3, 3, 60, 15,
                '<div style="display:inline-block;background:#c9a961;color:#0d3520;padding:6px 16px;border-radius:20px;font-size:22px;font-weight:900;">'+_b('altBaslik','🌿 SATILIK ARAZİ')+'</div>'+
                '<div style="font-size:54px;font-weight:900;margin-top:6px;letter-spacing:1px;color:#fff;line-height:1.15;word-break:normal;overflow-wrap:break-word;">'+_b('baslik','SÖĞÜTLÜ MAH.')+'</div>')+
            _yazi(65, 3, 32, 15,
                '<div style="text-align:right;color:#fff;"><div style="font-size:22px;opacity:0.7;">TOPLAM ALAN</div>'+
                '<div style="font-size:52px;font-weight:900;color:#c9a961;line-height:1.2;">'+_b('ozellik2','7.824 m²')+'</div></div>')+
            _foto(1, 3, 20, 94, 50, {radius:'12px', border:'3px dashed #c9a961'})+
            _foto(2, 3, 72, 15, 15, {radius:'6px', border:'2px dashed #c9a961'})+
            _foto(3, 19.5, 72, 15, 15, {radius:'6px', border:'2px dashed #c9a961'})+
            _foto(4, 36, 72, 15, 15, {radius:'6px', border:'2px dashed #c9a961'})+
            _foto(5, 52.5, 72, 15, 15, {radius:'6px', border:'2px dashed #c9a961'})+
            _foto(6, 69, 72, 15, 15, {radius:'6px', border:'2px dashed #c9a961'})+
            _foto(7, 85.5, 72, 11.5, 15, {radius:'6px', border:'2px dashed #c9a961'})+
            _yazi(3, 89, 63, 9,
                '<div style="background:rgba(0,0,0,0.4);border-left:4px solid #c9a961;padding:12px;border-radius:6px;color:#fff;font-size:22px;height:100%;box-sizing:border-box;display:flex;align-items:center;white-space:nowrap;">'+
                '✓ '+_b('ozellik1','Fındık Bahçesi')+' &nbsp;•&nbsp; ✓ '+_b('ozellik3','2 Katlı Ev')+' &nbsp;•&nbsp; 📞 '+_b('telefon','0532 000 00 00')+'</div>', {padding:'0'})+
            _yazi(68, 89, 29, 9,
                '<div style="background:#c9a961;color:#0d3520;padding:10px;border-radius:6px;text-align:center;height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;">'+
                '<div style="font-size:14px;font-weight:900;opacity:0.7;">FİYAT</div><div style="font-size:36px;font-weight:900;line-height:1.1;white-space:nowrap;">'+_b('fiyat','11.000.000 TL')+'</div></div>', {padding:'0'});
    }
    c.appendChild(w);
}

function _kolaj4(){
    var c = _kolajCanvas(); if(!c) return;
    var isP = _kolajIsPortrait();
    var w = _kolajWrapper('#0a2540','#1e5f8e');
    w.dataset.kolajPortrait = isP ? '1' : '0';
    w.innerHTML = 
        _foto(1, 0, 0, 50, 50, {radius:'0', border:'2px dashed #7dd3fc'})+
        _foto(2, 50, 0, 50, 50, {radius:'0', border:'2px dashed #7dd3fc'})+
        _foto(3, 0, 50, 50, 50, {radius:'0', border:'2px dashed #7dd3fc'})+
        _foto(4, 50, 50, 50, 50, {radius:'0', border:'2px dashed #7dd3fc'})+
        _yazi(isP ? 10 : 20, 24, isP ? 80 : 60, 52,
            '<div style="background:rgba(10,37,64,0.95);padding:24px 28px;border-radius:16px;border:2px solid #7dd3fc;text-align:center;color:#fff;box-shadow:0 20px 60px rgba(0,0,0,0.5);height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;">'+
            '<div style="font-size:20px;letter-spacing:5px;color:#7dd3fc;font-weight:900;">'+_b('altBaslik','🌊 DENİZ MANZARALI')+'</div>'+
            '<div style="font-size:'+(isP ? 46 : 54)+'px;font-weight:900;margin:8px 0;line-height:1.15;word-break:normal;overflow-wrap:break-word;">'+_b('baslik','SAHİL VİLLA')+'</div>'+
            '<div style="font-size:24px;opacity:0.85;">'+_b('ozellik1','5+2')+' • '+_b('ozellik2','320 m²')+' • '+_b('ozellik3','Havuzlu')+'</div>'+
            '<div style="width:80px;height:2px;background:#7dd3fc;margin:12px auto;"></div>'+
            '<div style="font-size:44px;font-weight:900;color:#7dd3fc;line-height:1.1;white-space:nowrap;">'+_b('fiyat','25.000.000 TL')+'</div>'+
            '<div style="font-size:22px;margin-top:8px;opacity:0.85;white-space:nowrap;">📞 '+_b('telefon','0532 000 00 00')+'</div></div>', {padding:'0'});
    c.appendChild(w);
}

function _kolaj5(){
    var c = _kolajCanvas(); if(!c) return;
    var isP = _kolajIsPortrait();
    var w = _kolajWrapper('#3d0d1b','#5c1a2f');
    w.dataset.kolajPortrait = isP ? '1' : '0';
    if (isP) {
        w.innerHTML =
            _foto(1, 0, 0, 100, 44, {radius:'0', border:'2px dashed #f5e6d3', extra:'clip-path:polygon(0 0, 100% 0, 100% 90%, 0 100%);'})+
            _foto(2, 3, 45.5, 45.5, 22, {radius:'8px', border:'2px dashed #f5e6d3'})+
            _foto(3, 51, 45.5, 22, 10.2, {radius:'8px', border:'2px dashed #f5e6d3'})+
            _foto(4, 75, 45.5, 22, 10.2, {radius:'8px', border:'2px dashed #f5e6d3'})+
            _foto(5, 51, 57.3, 22, 10.2, {radius:'8px', border:'2px dashed #f5e6d3'})+
            _foto(6, 75, 57.3, 22, 10.2, {radius:'8px', border:'2px dashed #f5e6d3'})+
            _yazi(3, 69.5, 94, 27,
                '<div style="color:#f5e6d3;display:flex;flex-direction:column;justify-content:center;background:rgba(28,8,16,0.88);backdrop-filter:blur(8px);padding:14px 20px;border-radius:14px;border-left:4px solid #f5e6d3;width:100%;height:100%;box-sizing:border-box;">'+
                '<div style="font-size:16px;letter-spacing:3px;opacity:0.9;">'+_b('altBaslik','EXCLUSIVE')+'</div>'+
                '<div style="font-size:42px;font-weight:900;line-height:1.12;word-break:normal;overflow-wrap:break-word;margin-top:4px;">'+_b('baslik','LÜKS Rezidans')+'</div>'+
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:10px;">'+
                '<div style="font-size:36px;font-weight:900;color:#fff;white-space:nowrap;">'+_b('fiyat','42.000.000 TL')+'</div>'+
                '<div style="font-size:20px;font-weight:800;white-space:nowrap;">📞 '+_b('telefon','0532 000 00 00')+'</div>'+
                '</div></div>', {padding:'0', extra:'z-index:12;'});
    } else {
        w.innerHTML = 
            _foto(1, 0, 0, 58, 100, {radius:'0', border:'2px dashed #f5e6d3', extra:'clip-path:polygon(0 0, 100% 0, 85% 100%, 0 100%);'})+
            _foto(2, 62, 3, 35, 30, {radius:'8px', border:'2px dashed #f5e6d3'})+
            _foto(3, 62, 35, 16.5, 30, {radius:'8px', border:'2px dashed #f5e6d3'})+
            _foto(4, 80.5, 35, 16.5, 30, {radius:'8px', border:'2px dashed #f5e6d3'})+
            _foto(5, 62, 67, 16.5, 30, {radius:'8px', border:'2px dashed #f5e6d3'})+
            _foto(6, 80.5, 67, 16.5, 30, {radius:'8px', border:'2px dashed #f5e6d3'})+
            _yazi(3, 60, 44, 37,
                '<div style="color:#f5e6d3;display:flex;flex-direction:column;justify-content:flex-end;background:rgba(28,8,16,0.82);backdrop-filter:blur(8px);padding:14px 20px;border-radius:14px;border-left:4px solid #f5e6d3;width:fit-content;max-width:100%;box-sizing:border-box;">'+
                '<div style="font-size:18px;letter-spacing:3px;opacity:0.9;">'+_b('altBaslik','EXCLUSIVE')+'</div>'+
                '<div style="font-size:46px;font-weight:900;line-height:1.12;word-break:normal;overflow-wrap:break-word;text-shadow:2px 2px 8px rgba(0,0,0,0.8);margin-top:4px;">'+_b('baslik','LÜKS Rezidans')+'</div>'+
                '<div style="font-size:38px;font-weight:900;color:#fff;margin-top:6px;text-shadow:1px 1px 6px rgba(0,0,0,0.8);white-space:nowrap;">'+_b('fiyat','42.000.000 TL')+'</div>'+
                '<div style="font-size:20px;margin-top:5px;text-shadow:1px 1px 4px rgba(0,0,0,0.8);white-space:nowrap;">📞 '+_b('telefon','0532 000 00 00')+'</div>'+
                '</div>', {padding:'0', extra:'z-index:12;'});
    }
    c.appendChild(w);
}

function _kolaj6(){
    var c = _kolajCanvas(); if(!c) return;
    var isP = _kolajIsPortrait();
    var w = _kolajWrapper('#a8d5e2','#5b9bb8');
    w.dataset.kolajPortrait = isP ? '1' : '0';
    
    w.innerHTML = 
        '<div style="position:absolute;top:0;left:0;width:100%;height:100%;'+
            'background-image:radial-gradient(circle at 20% 20%, rgba(255,255,255,0.4) 0%, transparent 40%),'+
            'radial-gradient(circle at 80% 80%, rgba(255,255,255,0.3) 0%, transparent 40%),'+
            'radial-gradient(circle at 50% 50%, rgba(200,230,240,0.2) 0%, transparent 60%);'+
            'pointer-events:none;z-index:1;"></div>'+
        '<div style="position:absolute;top:-20%;left:-10%;width:120%;height:200%;'+
            'background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,0.15) 50%,transparent 60%);'+
            'pointer-events:none;z-index:1;transform:rotate(-5deg);"></div>'+
        '<div style="position:absolute;top:3%;left:3%;width:104px;height:104px;'+
            'border-radius:50%;border:1px solid rgba(255,255,255,0.6);'+
            'background:rgba(255,255,255,0.2);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);'+
            'display:flex;flex-direction:column;align-items:center;justify-content:center;'+
            'color:#1e3a5f;z-index:5;box-shadow:0 8px 30px rgba(30,58,95,0.2);">'+
            '<div style="font-size:36px;line-height:1;">❄</div>'+
            '<div style="font-size:14px;letter-spacing:1.2px;margin-top:2px;font-weight:800;"><span class="editable-text">PREMIUM</span></div>'+
            '<div style="font-size:14px;letter-spacing:1.2px;font-weight:800;"><span class="editable-text">CRYSTAL</span></div>'+
        '</div>'+
        _yazi(65, 3, 32, 8,
            '<div style="text-align:right;color:#1e3a5f;background:rgba(255,255,255,0.25);'+
                'backdrop-filter:blur(15px);-webkit-backdrop-filter:blur(15px);'+
                'padding:8px 15px;border:1px solid rgba(255,255,255,0.5);border-radius:4px;'+
                'box-shadow:0 4px 20px rgba(30,58,95,0.15);">'+
                '<div style="font-family:Playfair Display,Georgia,serif;font-size:30px;font-weight:600;letter-spacing:4px;font-style:italic;">Glacier</div>'+
                '<div style="font-size:15px;letter-spacing:4px;opacity:0.85;">E S T A T E &nbsp; · &nbsp; 2025</div>'+
            '</div>', {padding:'0'})+
        _yazi(15, 12, 70, 14,
            '<div style="text-align:center;color:#0f2540;">'+
                '<div style="font-size:15px;letter-spacing:8px;color:#2c5f7f;font-weight:800;">'+_b('altBaslik','KRİSTAL KOLEKSİYON')+'</div>'+
                '<div style="font-family:Playfair Display,serif;font-size:'+(isP ? 46 : 56)+'px;font-weight:600;line-height:1.15;margin-top:4px;font-style:italic;text-shadow:0 2px 20px rgba(255,255,255,0.5);word-break:normal;overflow-wrap:break-word;">'+_b('baslik','Sıcak Yuvanız')+'</div>'+
                '<div style="display:flex;align-items:center;justify-content:center;margin-top:6px;">'+
                    '<div style="width:50px;height:1px;background:#2c5f7f;"></div>'+
                    '<div style="margin:0 12px;color:#2c5f7f;font-size:22px;">❄</div>'+
                    '<div style="width:50px;height:1px;background:#2c5f7f;"></div>'+
                '</div>'+
            '</div>', {padding:'0'})+
        (isP ? (
            _foto(1, 3, 26, 94, 34, {radius:'18px', border:'2px solid rgba(255,255,255,0.7)', extra:'box-shadow:0 20px 60px rgba(30,58,95,0.3);'})+
            _foto(2, 3, 62, 22, 17, {radius:'14px', border:'2px solid rgba(255,255,255,0.7)'})+
            _foto(3, 27, 62, 22, 17, {radius:'14px', border:'2px solid rgba(255,255,255,0.7)'})+
            _foto(4, 51, 62, 22, 17, {radius:'14px', border:'2px solid rgba(255,255,255,0.7)'})+
            _foto(5, 75, 62, 22, 17, {radius:'14px', border:'2px solid rgba(255,255,255,0.7)'})+
            _yazi(3, 81, 94, 17,
                '<div style="height:100%;box-sizing:border-box;padding:12px 20px;'+
                    'background:rgba(255,255,255,0.42);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);'+
                    'border:1px solid rgba(255,255,255,0.6);border-radius:16px;'+
                    'display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;">'+
                    '<div style="font-family:Playfair Display,serif;font-size:24px;color:#0f2540;font-style:italic;">'+_b('ozellik1','4+1')+' • '+_b('ozellik2','180 m²')+' • '+_b('ozellik3','Doğalgaz')+'</div>'+
                    '<div style="font-family:Playfair Display,serif;font-size:40px;font-weight:700;color:#0f2540;white-space:nowrap;">'+_b('fiyat','8.500.000 TL')+'</div>'+
                    '<div style="font-family:Playfair Display,serif;font-size:22px;color:#0f2540;font-weight:800;white-space:nowrap;">📞 '+_b('telefon','0532 000 00 00')+'</div>'+
                '</div>', {padding:'0'})
        ) : (
            _foto(1, 3, 29, 34, 52, {radius:'20px', border:'2px solid rgba(255,255,255,0.7)', extra:'box-shadow:0 20px 60px rgba(30,58,95,0.3), 0 0 40px rgba(255,255,255,0.4);'})+
            _foto(2, 41, 29, 27, 24.5, {radius:'16px', border:'2px solid rgba(255,255,255,0.7)', extra:'box-shadow:0 15px 40px rgba(30,58,95,0.3);'})+
            _foto(3, 72, 29, 23, 24.5, {radius:'16px', border:'2px solid rgba(255,255,255,0.8)', extra:'box-shadow:0 15px 40px rgba(30,58,95,0.3);'})+
            _foto(4, 41, 56.5, 23, 24.5, {radius:'16px', border:'2px solid rgba(255,255,255,0.8)', extra:'box-shadow:0 15px 40px rgba(30,58,95,0.3);'})+
            _foto(5, 68, 56.5, 27, 24.5, {radius:'16px', border:'2px solid rgba(255,255,255,0.7)', extra:'box-shadow:0 15px 40px rgba(30,58,95,0.3);'})+
            _yazi(3, 84, 94, 14,
                '<div style="height:100%;box-sizing:border-box;padding:12px 24px;'+
                    'background:rgba(255,255,255,0.38);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);'+
                    'border:1px solid rgba(255,255,255,0.6);border-radius:16px;'+
                    'display:flex;align-items:center;justify-content:space-between;gap:18px;'+
                    'box-shadow:0 10px 40px rgba(30,58,95,0.2);">'+
                    '<div style="color:#0f2540;min-width:0;flex:1;">'+
                        '<div style="font-size:15px;letter-spacing:4px;color:#2c5f7f;font-weight:800;">❄ FEATURES ❄</div>'+
                        '<div style="font-family:Playfair Display,serif;font-size:30px;letter-spacing:1.5px;margin-top:4px;font-style:italic;">'+_b('ozellik1','4+1')+' <span style="color:#5b9bb8;">❄</span> '+_b('ozellik2','180 m²')+' <span style="color:#5b9bb8;">❄</span> '+_b('ozellik3','Doğalgaz')+'</div>'+
                    '</div>'+
                    '<div style="text-align:center;padding:0 24px;border-left:1px solid rgba(30,58,95,0.2);border-right:1px solid rgba(30,58,95,0.2);flex-shrink:0;">'+
                        '<div style="font-size:15px;letter-spacing:4px;color:#2c5f7f;font-weight:800;">❄ '+_b('fiyatEtiket','VALUATION')+' ❄</div>'+
                        '<div style="font-family:Playfair Display,serif;font-size:44px;font-weight:700;color:#0f2540;line-height:1;margin-top:4px;white-space:nowrap;">'+_b('fiyat','8.500.000 TL')+'</div>'+
                    '</div>'+
                    '<div style="text-align:right;color:#0f2540;flex-shrink:0;">'+
                        '<div style="font-size:15px;letter-spacing:4px;color:#2c5f7f;font-weight:800;">❄ CONTACT ❄</div>'+
                        '<div style="font-family:Playfair Display,serif;font-size:28px;letter-spacing:1px;margin-top:4px;font-style:italic;white-space:nowrap;">📞 '+_b('telefon','0532 000 00 00')+'</div>'+
                    '</div>'+
                '</div>', {padding:'0'})
        ));
    c.appendChild(w);
}

function _kolaj7(){
    var c = _kolajCanvas(); if(!c) return;
    var isP = _kolajIsPortrait();
    var w = _kolajWrapper('#faf8f3','#ede7d9');
    w.dataset.kolajPortrait = isP ? '1' : '0';
    w.innerHTML = 
        _yazi(4, 3, 42, 4.5,
            '<div style="display:inline-block;border:1px solid #1a1a1a;padding:5px 14px;font-size:14px;letter-spacing:3px;color:#1a1a1a;font-weight:800;">EXCLUSIVE PROPERTY</div>', {padding:'0'})+
        _yazi(70, 3, 26, 4.5,
            '<div style="text-align:right;font-size:14px;letter-spacing:3px;color:#8b7355;">Nº 001 • 2025</div>', {padding:'0'})+
        _yazi(4, 8.5, 75, 4,
            '<div style="font-size:15px;letter-spacing:5px;color:#8b7355;font-weight:700;">'+_b('altBaslik','SATILIK / MERKEZ')+'</div>', {padding:'0'})+
        _yazi(4, 12.5, 92, 10,
            '<div style="font-family:Playfair Display,Georgia,serif;font-size:'+(isP ? 46 : 54)+'px;font-weight:600;color:#1a1a1a;line-height:1.12;word-break:normal;overflow-wrap:break-word;">'+_b('baslik','Modern Villa')+'</div>', {padding:'0'})+
        '<div style="position:absolute;left:4%;top:23.5%;width:92%;height:1px;background:#c9a961;"></div>'+
        (isP ? (
            _foto(1, 4, 25, 44.5, 24.5, {radius:'0', border:'1px solid #d4c9a8'})+
            _foto(2, 51.5, 25, 44.5, 24.5, {radius:'0', border:'1px solid #d4c9a8'})+
            _foto(3, 4, 51, 44.5, 24.5, {radius:'0', border:'1px solid #d4c9a8'})+
            _foto(4, 51.5, 51, 44.5, 24.5, {radius:'0', border:'1px solid #d4c9a8'})+
            '<div style="position:absolute;left:4%;top:77%;width:92%;height:1px;background:#1a1a1a;"></div>'+
            _yazi(4, 78.5, 92, 19,
                '<div style="display:flex;flex-direction:column;justify-content:space-between;height:100%;gap:8px;">'+
                '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;color:#1a1a1a;">'+
                '<div><div style="font-size:15px;letter-spacing:2px;color:#8b7355;font-weight:800;">ODA</div><div style="font-family:Playfair Display,serif;font-size:30px;font-weight:600;">'+_b('ozellik1','5+2')+'</div></div>'+
                '<div style="border-left:1px solid #d4c9a8;padding-left:12px;"><div style="font-size:15px;letter-spacing:2px;color:#8b7355;font-weight:800;">ALAN</div><div style="font-family:Playfair Display,serif;font-size:30px;font-weight:600;">'+_b('ozellik2','320 m²')+'</div></div>'+
                '<div style="border-left:1px solid #d4c9a8;padding-left:12px;"><div style="font-size:15px;letter-spacing:2px;color:#8b7355;font-weight:800;">DETAY</div><div style="font-family:Playfair Display,serif;font-size:24px;font-weight:600;font-style:italic;">'+_b('ozellik3','Bahçeli')+'</div></div></div>'+
                '<div style="background:#3d2f1a;color:#faf8f3;padding:10px 18px;border:1px solid #c9a961;display:flex;justify-content:space-between;align-items:center;gap:12px;">'+
                '<div style="font-family:Playfair Display,serif;font-size:32px;font-weight:800;white-space:nowrap;">'+_b('fiyat','12.500.000 TL')+'</div>'+
                '<div style="font-size:16px;letter-spacing:1px;color:#c9a961;font-weight:800;white-space:nowrap;">📞 '+_b('telefon','0532 000 00 00')+'</div></div></div>', {padding:'0'})
        ) : (
            _foto(1, 4, 25.5, 22, 49, {radius:'0', border:'1px solid #d4c9a8'})+
            _foto(2, 27, 25.5, 22, 49, {radius:'0', border:'1px solid #d4c9a8'})+
            _foto(3, 50, 25.5, 22, 49, {radius:'0', border:'1px solid #d4c9a8'})+
            _foto(4, 73, 25.5, 23, 49, {radius:'0', border:'1px solid #d4c9a8'})+
            _yazi(4, 75.5, 22, 3, '<div style="font-family:Playfair Display,serif;font-size:24px;color:#8b7355;font-style:italic;">— 01 —</div>', {padding:'0'})+
            _yazi(27, 75.5, 22, 3, '<div style="font-family:Playfair Display,serif;font-size:24px;color:#8b7355;font-style:italic;">— 02 —</div>', {padding:'0'})+
            _yazi(50, 75.5, 22, 3, '<div style="font-family:Playfair Display,serif;font-size:24px;color:#8b7355;font-style:italic;">— 03 —</div>', {padding:'0'})+
            _yazi(73, 75.5, 23, 3, '<div style="font-family:Playfair Display,serif;font-size:24px;color:#8b7355;font-style:italic;">— 04 —</div>', {padding:'0'})+
            '<div style="position:absolute;left:4%;top:80%;width:92%;height:1px;background:#1a1a1a;"></div>'+
            _yazi(4, 82, 20, 14,
                '<div style="color:#1a1a1a;"><div style="font-size:15px;letter-spacing:3px;color:#8b7355;font-weight:800;">ODA SAYISI</div>'+
                '<div style="font-family:Playfair Display,serif;font-size:40px;font-weight:600;margin-top:2px;">'+_b('ozellik1','5+2')+'</div></div>', {padding:'0'})+
            _yazi(24, 82, 22, 14,
                '<div style="color:#1a1a1a;border-left:1px solid #d4c9a8;padding-left:16px;height:100%;"><div style="font-size:15px;letter-spacing:3px;color:#8b7355;font-weight:800;">TOPLAM ALAN</div>'+
                '<div style="font-family:Playfair Display,serif;font-size:40px;font-weight:600;margin-top:2px;">'+_b('ozellik2','320 m²')+'</div></div>', {padding:'0'})+
            _yazi(46, 82, 24, 14,
                '<div style="color:#1a1a1a;border-left:1px solid #d4c9a8;padding-left:16px;height:100%;"><div style="font-size:15px;letter-spacing:3px;color:#8b7355;font-weight:800;">DETAY</div>'+
                '<div style="font-family:Playfair Display,serif;font-size:32px;font-weight:600;margin-top:4px;font-style:italic;">'+_b('ozellik3','Bahçeli & Havuzlu')+'</div></div>', {padding:'0'})+
            _yazi(71, 82, 25, 14,
                '<div style="background:#3d2f1a;color:#faf8f3;padding:12px 18px;text-align:right;height:100%;box-sizing:border-box;border:1px solid #c9a961;display:flex;flex-direction:column;justify-content:center;">'+
                '<div style="font-size:15px;letter-spacing:4px;color:#c9a961;font-weight:800;">FİYAT</div>'+
                '<div style="font-family:Playfair Display,serif;font-size:34px;font-weight:800;margin-top:4px;line-height:1;white-space:nowrap;">'+_b('fiyat','12.500.000 TL')+'</div>'+
                '<div style="font-size:15px;letter-spacing:1px;margin-top:6px;color:#c9a961;white-space:nowrap;">📞 '+_b('telefon','0532 000 00 00')+'</div></div>', {padding:'0'})
        ));
    c.appendChild(w);
}

function _kolaj8(){
    var c = _kolajCanvas(); if(!c) return;
    var isP = _kolajIsPortrait();
    var w = _kolajWrapper('#1a3a2a','#2d5c42');
    w.dataset.kolajPortrait = isP ? '1' : '0';
    
    w.innerHTML = 
        '<div style="position:absolute;top:0;left:0;width:100%;height:100%;'+
            'background-image:radial-gradient(circle at 20% 30%, rgba(212,175,120,0.08) 0%, transparent 40%),'+
            'radial-gradient(circle at 80% 70%, rgba(212,175,120,0.08) 0%, transparent 40%);'+
            'pointer-events:none;z-index:1;"></div>'+
        _yazi(20, 3, 60, 10,
            '<div style="text-align:center;color:#d4af78;">'+
                '<div style="font-size:34px;line-height:1;">❦</div>'+
                '<div style="font-family:Playfair Display,Georgia,serif;font-size:36px;font-weight:600;letter-spacing:6px;font-style:italic;margin-top:2px;">Botanica</div>'+
                '<div style="font-size:15px;letter-spacing:5px;opacity:0.8;margin-top:2px;">E S T A T E &nbsp; C O L L E C T I O N</div>'+
            '</div>', {padding:'0'})+
        '<div style="position:absolute;top:15%;left:15%;width:70%;height:1px;background:linear-gradient(90deg,transparent 0%,#d4af78 50%,transparent 100%);z-index:2;"></div>'+
        (isP ? (
            _foto(1, 3, 16.5, 45.5, 31, {radius:'4px', border:'1px solid #d4af78'})+
            _foto(2, 51.5, 16.5, 45.5, 31, {radius:'4px', border:'1px solid #d4af78'})+
            _yazi(3, 49, 94, 29,
                '<div style="height:100%;box-sizing:border-box;padding:16px 24px;text-align:center;color:#f5f0e0;'+
                    'background:linear-gradient(180deg,rgba(26,58,42,0.75) 0%,rgba(26,58,42,0.92) 100%);'+
                    'border:1px solid rgba(212,175,120,0.35);display:flex;flex-direction:column;justify-content:space-between;">'+
                    '<div><div style="font-size:17px;letter-spacing:4px;color:#d4af78;font-weight:700;">'+_b('altBaslik','SERENITY PORTFÖY')+'</div>'+
                    '<div style="font-family:Playfair Display,serif;font-size:38px;font-weight:600;line-height:1.12;margin-top:4px;font-style:italic;">'+_b('baslik','Ferah Yuva')+'</div></div>'+
                    '<div style="display:flex;justify-content:space-around;gap:10px;">'+
                        '<div><div style="font-family:Playfair Display,serif;font-size:25px;">'+_b('ozellik1','4+1')+'</div><div style="font-size:15px;opacity:0.7;">ODA</div></div>'+
                        '<div><div style="font-family:Playfair Display,serif;font-size:25px;">'+_b('ozellik2','200 m²')+'</div><div style="font-size:15px;opacity:0.7;">ALAN</div></div>'+
                        '<div><div style="font-family:Playfair Display,serif;font-size:23px;font-style:italic;">'+_b('ozellik3','Müstakil')+'</div><div style="font-size:15px;opacity:0.7;">TİP</div></div>'+
                    '</div>'+
                    '<div style="border-top:1px solid rgba(212,175,120,0.35);padding-top:8px;display:flex;justify-content:space-between;align-items:center;gap:12px;">'+
                    '<div style="font-family:Playfair Display,serif;font-size:32px;font-weight:700;color:#f5f0e0;white-space:nowrap;">'+_b('fiyat','9.500.000 TL')+'</div>'+
                    '<div style="font-size:18px;letter-spacing:1px;color:#d4af78;font-weight:800;white-space:nowrap;">📞 '+_b('telefon','0532 000 00 00')+'</div>'+
                    '</div></div>', {padding:'0'})+
            _foto(3, 3, 79.5, 18, 18, {radius:'2px', border:'1px solid #d4af78'})+
            _foto(4, 22, 79.5, 18, 18, {radius:'2px', border:'1px solid #d4af78'})+
            _foto(5, 41, 79.5, 18, 18, {radius:'2px', border:'1px solid #d4af78'})+
            _foto(6, 60, 79.5, 18, 18, {radius:'2px', border:'1px solid #d4af78'})+
            _foto(7, 79, 79.5, 18, 18, {radius:'2px', border:'1px solid #d4af78'})
        ) : (
            _foto(1, 3, 17, 25, 58, {radius:'2px', border:'1px solid #d4af78', extra:'box-shadow:0 15px 40px rgba(0,0,0,0.5);'})+
            _foto(2, 72, 17, 25, 58, {radius:'2px', border:'1px solid #d4af78', extra:'box-shadow:0 15px 40px rgba(0,0,0,0.5);'})+
            _yazi(30, 17, 40, 58,
                '<div style="height:100%;box-sizing:border-box;padding:16px 20px;text-align:center;color:#f5f0e0;'+
                    'background:linear-gradient(180deg,rgba(26,58,42,0.5) 0%,rgba(26,58,42,0.8) 100%);'+
                    'border:1px solid rgba(212,175,120,0.3);display:flex;flex-direction:column;justify-content:space-between;">'+
                    '<div>'+
                        '<div style="font-size:15px;letter-spacing:8px;color:#d4af78;font-weight:700;">'+_b('altBaslik','SERENITY PORTFÖY')+'</div>'+
                        '<div style="font-family:Playfair Display,serif;font-size:52px;font-weight:600;line-height:1.15;margin-top:6px;font-style:italic;word-break:normal;overflow-wrap:break-word;">'+_b('baslik','Ferah Yuva')+'</div>'+
                        '<div style="display:flex;align-items:center;justify-content:center;margin-top:8px;">'+
                            '<div style="width:40px;height:1px;background:#d4af78;"></div>'+
                            '<div style="margin:0 12px;color:#d4af78;font-size:14px;">❋</div>'+
                            '<div style="width:40px;height:1px;background:#d4af78;"></div>'+
                        '</div>'+
                    '</div>'+
                    '<div style="font-size:22px;line-height:1.45;opacity:0.85;font-style:italic;padding:0 12px;">'+_b('aciklama','Merkezi konumda profesyonel yaşam alanı')+'</div>'+
                    '<div>'+
                        '<div style="display:flex;justify-content:space-around;margin-bottom:10px;">'+
                            '<div style="text-align:center;"><div style="color:#d4af78;font-size:22px;">❋</div><div style="font-family:Playfair Display,serif;font-size:30px;">'+_b('ozellik1','4+1')+'</div><div style="font-size:15px;letter-spacing:2px;opacity:0.65;">ODA</div></div>'+
                            '<div style="text-align:center;"><div style="color:#d4af78;font-size:22px;">❋</div><div style="font-family:Playfair Display,serif;font-size:30px;">'+_b('ozellik2','200 m²')+'</div><div style="font-size:15px;letter-spacing:2px;opacity:0.65;">ALAN</div></div>'+
                            '<div style="text-align:center;"><div style="color:#d4af78;font-size:22px;">❋</div><div style="font-family:Playfair Display,serif;font-size:26px;font-style:italic;">'+_b('ozellik3','Müstakil')+'</div><div style="font-size:15px;letter-spacing:2px;opacity:0.65;">TİP</div></div>'+
                        '</div>'+
                        '<div style="width:80%;height:1px;background:rgba(212,175,120,0.4);margin:0 auto 10px;"></div>'+
                        '<div style="font-size:15px;letter-spacing:5px;color:#d4af78;">◆ VALUATION ◆</div>'+
                        '<div style="font-family:Playfair Display,serif;font-size:44px;font-weight:600;color:#f5f0e0;margin-top:2px;white-space:nowrap;">'+_b('fiyat','9.500.000 TL')+'</div>'+
                        '<div style="font-size:17px;letter-spacing:1.5px;color:#d4af78;margin-top:4px;white-space:nowrap;">📞 '+_b('telefon','0532 000 00 00')+'</div>'+
                    '</div>'+
                '</div>', {padding:'0'})+
            '<div style="position:absolute;top:76.5%;left:3%;width:94%;height:1px;background:linear-gradient(90deg,transparent 0%,#d4af78 20%,#d4af78 80%,transparent 100%);z-index:2;"></div>'+
            _foto(3, 3,  79, 18.5, 18, {radius:'2px', border:'1px solid #d4af78', extra:'box-shadow:0 6px 15px rgba(0,0,0,0.4);'})+
            _foto(4, 22.5, 79, 18.5, 18, {radius:'2px', border:'1px solid #d4af78', extra:'box-shadow:0 6px 15px rgba(0,0,0,0.4);'})+
            _foto(5, 42, 79, 18.5, 18, {radius:'2px', border:'1px solid #d4af78', extra:'box-shadow:0 6px 15px rgba(0,0,0,0.4);'})+
            _foto(6, 61.5, 79, 18.5, 18, {radius:'2px', border:'1px solid #d4af78', extra:'box-shadow:0 6px 15px rgba(0,0,0,0.4);'})+
            _foto(7, 81, 79, 16, 18, {radius:'2px', border:'1px solid #d4af78', extra:'box-shadow:0 6px 15px rgba(0,0,0,0.4);'})
        ));
    c.appendChild(w);
}

function _kolaj9(){
    var c = _kolajCanvas(); if(!c) return;
    var isP = _kolajIsPortrait();
    var w = _kolajWrapper('#0f1a2e','#1a2a44');
    w.dataset.kolajPortrait = isP ? '1' : '0';
    
    w.innerHTML = 
        '<div style="position:absolute;top:0;left:0;width:100%;height:100%;'+
            'background-image:repeating-linear-gradient(45deg,transparent,transparent 40px,rgba(212,175,55,0.03) 40px,rgba(212,175,55,0.03) 42px);'+
            'pointer-events:none;z-index:1;"></div>'+
        '<div style="position:absolute;top:20px;left:20px;width:60px;height:60px;border-top:2px solid #d4af37;border-left:2px solid #d4af37;z-index:4;"></div>'+
        '<div style="position:absolute;top:20px;right:20px;width:60px;height:60px;border-top:2px solid #d4af37;border-right:2px solid #d4af37;z-index:4;"></div>'+
        '<div style="position:absolute;bottom:20px;left:20px;width:60px;height:60px;border-bottom:2px solid #d4af37;border-left:2px solid #d4af37;z-index:4;"></div>'+
        '<div style="position:absolute;bottom:20px;right:20px;width:60px;height:60px;border-bottom:2px solid #d4af37;border-right:2px solid #d4af37;z-index:4;"></div>'+
        _yazi(30, 3, 40, 7,
            '<div style="text-align:center;color:#d4af37;">'+
                '<div style="font-size:15px;letter-spacing:6px;opacity:0.8;">◆ ÖZEL PORTFÖY ◆</div>'+
                '<div style="font-family:Playfair Display,serif;font-size:40px;font-weight:600;letter-spacing:8px;font-style:italic;">Maison</div>'+
                '<div style="font-size:15px;letter-spacing:5px;opacity:0.7;">G A Y R İ M E N K U L</div>'+
            '</div>', {padding:'0'})+
        _yazi(10, 11.5, 80, 12,
            '<div style="text-align:center;color:#fff;">'+
                '<div style="font-family:Playfair Display,serif;font-size:'+(isP ? 46 : 54)+'px;font-weight:600;line-height:1.12;letter-spacing:2px;word-break:normal;overflow-wrap:break-word;">'+_b('baslik','SATILIK LÜKS')+'</div>'+
                '<div style="display:flex;align-items:center;justify-content:center;margin-top:4px;">'+
                    '<div style="width:60px;height:1px;background:#d4af37;"></div>'+
                    '<div style="margin:0 12px;color:#d4af37;font-size:18px;">◆</div>'+
                    '<div style="width:60px;height:1px;background:#d4af37;"></div>'+
                '</div>'+
                '<div style="font-size:15px;letter-spacing:8px;color:#d4af37;margin-top:4px;font-style:italic;">'+_b('altBaslik','ÖZEL KOLEKSİYON')+'</div>'+
            '</div>', {padding:'0'})+
        _foto(1, 5, 25, 46, 54.5, {radius:'0', border:'2px solid #d4af37', extra:'box-shadow:0 15px 50px rgba(212,175,55,0.3);'})+
        _foto(2, 53, 25, 20.5, 26, {radius:'0', border:'2px solid #d4af37'})+
        _foto(3, 75, 25, 20, 26, {radius:'0', border:'2px solid #d4af37'})+
        _foto(4, 53, 53, 20.5, 26.5, {radius:'0', border:'2px solid #d4af37'})+
        _foto(5, 75, 53, 20, 26.5, {radius:'0', border:'2px solid #d4af37'})+
        _yazi(6, 81, isP ? 88 : 45, isP ? 9 : 15,
            '<div style="height:100%;box-sizing:border-box;padding:10px 18px;background:linear-gradient(135deg,rgba(212,175,55,0.15) 0%,rgba(212,175,55,0.05) 100%);border:1px solid #d4af37;position:relative;display:flex;align-items:center;justify-content:space-between;">'+
                '<div><div style="font-size:15px;letter-spacing:4px;color:#d4af37;">◆ YATIRIM FIRSATI ◆</div>'+
                '<div style="font-family:Playfair Display,serif;font-size:'+(isP ? 36 : 46)+'px;font-weight:600;color:#fff;line-height:1;margin-top:4px;white-space:nowrap;">'+_b('fiyat','18.500.000 TL')+'</div></div>'+
                '<div style="color:#d4af37;font-size:44px;opacity:0.6;">✦</div>'+
            '</div>', {padding:'0'})+
        _yazi(isP ? 6 : 51, isP ? 90.5 : 81, isP ? 88 : 43, isP ? 8 : 15,
            '<div style="height:100%;box-sizing:border-box;padding:8px 14px;text-align:'+(isP ? 'center' : 'right')+';display:flex;flex-direction:column;justify-content:center;">'+
                '<div style="color:#fff;font-size:21px;font-style:italic;margin-bottom:4px;">'+_b('ozellik1','4+1')+' • '+_b('ozellik2','180 m²')+' • '+_b('ozellik3','Doğalgaz')+'</div>'+
                '<div style="color:#d4af37;font-size:20px;font-weight:800;white-space:nowrap;">📞 '+_b('telefon','0532 000 00 00')+'</div>'+
            '</div>', {padding:'0'});
    c.appendChild(w);
}

function _kolaj10(){
    var c = _kolajCanvas(); if(!c) return;
    var isP = _kolajIsPortrait();
    var w = _kolajWrapper('#1a1a2e','#16213e');
    w.dataset.kolajPortrait = isP ? '1' : '0';
    w.innerHTML = 
        _foto(1, 0, 0, 100, 100, {radius:'0', border:'none', extra:'z-index:0;'})+
        '<div style="position:absolute;top:0;left:0;width:100%;height:100%;background:linear-gradient(180deg,rgba(15,23,42,0.78) 0%,rgba(26,26,46,0.18) 22%,rgba(26,26,46,0.35) 55%,rgba(15,23,42,0.94) 100%);pointer-events:none;z-index:1;"></div>'+
        _yazi(3, 2, 94, 7,
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:14px;color:#e2e8f0;background:rgba(15,23,42,0.72);backdrop-filter:blur(6px);padding:6px 14px;border-radius:8px;box-sizing:border-box;">'+
            '<div style="text-align:left;font-size:18px;letter-spacing:2px;font-weight:700;color:#e2e8f0;min-width:0;">'+_b('altBaslik','MERKEZİ KONUM')+'</div>'+
            '<div style="font-size:18px;font-weight:700;color:#fff;white-space:nowrap;flex-shrink:0;">'+_b('telefon','0532 000 00 00')+'</div></div>', {padding:'0', extra:'z-index:6;'})+
        _foto(2, isP ? 75 : 77, isP ? 10 : 11, isP ? 22 : 20, isP ? 18 : 19, {radius:'4px', border:'2px solid #c0c0c0', extra:'z-index:3;'})+
        _foto(3, isP ? 75 : 77, isP ? 30 : 32, isP ? 22 : 20, isP ? 18 : 19, {radius:'4px', border:'2px solid #c0c0c0', extra:'z-index:3;'})+
        _foto(4, isP ? 75 : 77, isP ? 50 : 53, isP ? 22 : 20, isP ? 18 : 19, {radius:'4px', border:'2px solid #c0c0c0', extra:'z-index:3;'})+
        _foto(5, 3, isP ? 48 : 44, isP ? 22 : 20, 20, {radius:'4px', border:'2px solid #c0c0c0', extra:'z-index:3;'})+
        _foto(6, isP ? 27 : 25, isP ? 48 : 44, isP ? 22 : 20, 20, {radius:'4px', border:'2px solid #c0c0c0', extra:'z-index:3;'})+
        _foto(7, isP ? 51 : 47, isP ? 48 : 44, isP ? 22 : 20, 20, {radius:'4px', border:'2px solid #c0c0c0', extra:'z-index:3;'})+
        _yazi(3, isP ? 74 : 68, isP ? 94 : 72, isP ? 22 : 29,
            '<div style="color:#fff;background:rgba(15,23,42,0.82);backdrop-filter:blur(8px);padding:'+(isP ? '16px 22px' : '14px 20px')+';border-radius:12px;border-left:3px solid #c0c0c0;box-sizing:border-box;height:100%;display:flex;flex-direction:column;justify-content:center;gap:'+(isP ? '6px' : '4px')+';">'+
            '<div style="font-size:18px;letter-spacing:3px;color:#cbd5e1;font-weight:700;">'+_b('altBaslik','EXCLUSIVE COVER')+'</div>'+
            '<div style="font-size:'+(isP ? 42 : 48)+'px;font-weight:900;line-height:1.1;word-break:normal;overflow-wrap:break-word;margin-top:2px;">'+_b('baslik','Elmas Rezidans')+'</div>'+
            '<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;margin-top:8px;border-top:1px solid rgba(192,192,192,0.55);padding-top:8px;">'+
            '<div style="font-size:20px;line-height:1.4;opacity:0.92;flex:1;min-width:0;display:flex;flex-wrap:wrap;gap:4px 12px;">'+_b('ozellik1','5+2')+' <span>•</span> '+_b('ozellik2','400 m²')+' <span>•</span> '+_b('ozellik3','Havuzlu')+'</div>'+
            '<div style="font-size:'+(isP ? 34 : 40)+'px;font-weight:900;color:#e2e8f0;white-space:nowrap;flex-shrink:0;">'+_b('fiyat','55.000.000 TL')+'</div></div></div>', {padding:'0', extra:'z-index:6;'});
    c.appendChild(w);
}

// ==================== FOTOĞRAF YÜKLEME ====================
var _kolajMdEl = null, _kolajMdX = 0, _kolajMdY = 0;

document.addEventListener('mousedown', function(e){
    if(e.altKey) return;
    if(e.target.closest('.slot-photo-change-btn')) return;
    var el = e.target.closest('.kolaj-foto');
    if(!el) return;
    if(el.dataset.kzReady === '1' && el.dataset.isSample !== '1'){ _kolajMdEl = null; return; }
    _kolajMdEl = el;
    _kolajMdX = e.clientX;
    _kolajMdY = e.clientY;
}, true);

document.addEventListener('mouseup', function(e){
    if(!_kolajMdEl) return;
    var el = _kolajMdEl;
    _kolajMdEl = null;
    if(Math.abs(e.clientX - _kolajMdX) > 5 || Math.abs(e.clientY - _kolajMdY) > 5) return;
    _kolajFotoSec(el);
}, true);

// Tek bir slot için özel dosya seçici
function _kolajTekSlotIcinSec(el){
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.display = 'none';
    input.onchange = function(ev){
        var file = ev.target.files && ev.target.files[0];
        if(!file) return;
        _kolajTekFotoYukle(el, file, function(){
            delete el.dataset.isSample;
            _kolajDurumKaydet();
            if(window.PhotoStagingArchive && typeof window.PhotoStagingArchive.processUploadedFiles === 'function'){
                window.PhotoStagingArchive.processUploadedFiles([file], false, true);
            }
        });
    };
    document.body.appendChild(input);
    input.click();
    setTimeout(function(){ if(input.parentElement) input.remove(); }, 60000);
}
window._kolajTekSlotIcinSec = _kolajTekSlotIcinSec;

// Slot üzerine sürükle-bırak (Drag & Drop) dinleyicileri
function _kolajSlotDragDropKur(el){
    if(!el || el._kolajDropBound) return;
    el._kolajDropBound = true;

    el.addEventListener('dragover', function(e){
        e.preventDefault();
        e.stopPropagation();
        if(e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
        el.style.outline = '3px dashed #38bdf8';
        el.style.outlineOffset = '-3px';
    });
    el.addEventListener('dragleave', function(e){
        e.preventDefault();
        e.stopPropagation();
        el.style.outline = '';
        el.style.outlineOffset = '';
    });
    el.addEventListener('drop', function(e){
        e.preventDefault();
        e.stopPropagation();
        el.style.outline = '';
        el.style.outlineOffset = '';

        // 1. PhotoStagingArchive havuz kartından mı sürüklendi?
        var stagingId = (e.dataTransfer && (e.dataTransfer.getData('application/x-staging-id') || e.dataTransfer.getData('text/plain'))) || '';
        if(stagingId && window.PhotoStagingArchive && Array.isArray(window.PhotoStagingArchive.items)){
            var item = window.PhotoStagingArchive.items.find(function(it){ return it.id === stagingId; });
            if(item && item.dataUrl){
                _kolajTekFotoYukle(el, item.dataUrl, function(){
                    delete el.dataset.isSample;
                    _kolajDurumKaydet();
                });
                return;
            }
        }

        // 2. Masaüstünden görsel dosyası mı bırakıldı?
        if(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0){
            var files = Array.from(e.dataTransfer.files).filter(function(fl){ return fl.type && fl.type.startsWith('image/'); });
            if(files.length === 1){
                _kolajTekFotoYukle(el, files[0], function(){
                    delete el.dataset.isSample;
                    _kolajDurumKaydet();
                    if(window.PhotoStagingArchive && typeof window.PhotoStagingArchive.processUploadedFiles === 'function'){
                        window.PhotoStagingArchive.processUploadedFiles(files, false, true);
                    }
                });
            } else if(files.length > 1){
                var wrap = document.getElementById('kolaj-wrapper');
                var allSlots = Array.from((wrap || document).querySelectorAll('.kolaj-foto'));
                allSlots.sort(function(a, b){
                    return (parseInt(a.dataset.kolajNo, 10) || 0) - (parseInt(b.dataset.kolajNo, 10) || 0);
                });
                var startIdx = allSlots.indexOf(el);
                if(startIdx === -1) startIdx = 0;
                _kolajCokluFotoYukle(files, startIdx);
                if(window.PhotoStagingArchive && typeof window.PhotoStagingArchive.processUploadedFiles === 'function'){
                    window.PhotoStagingArchive.processUploadedFiles(files, false, true);
                }
            }
        }
    });
}
window._kolajSlotDragDropKur = _kolajSlotDragDropKur;

function _kolajTekFotoYukle(el, fileOrDataUrl, callback){
    if(!el) return;
    
    function applyDataUrl(dataUrl){
        var img = new Image();
        img.onload = function(){
            var fotoW = img.naturalWidth, fotoH = img.naturalHeight;
            var kutuW = el.offsetWidth, kutuH = el.offsetHeight;
            if(!kutuW || !fotoW){ kutuW = 400; kutuH = 300; }
            var minScale = Math.max(kutuW/fotoW, kutuH/fotoH);
            
            var ph = el.querySelector('.kolaj-placeholder');
            if(ph) ph.remove();
            
            var existingInner = el.querySelector('.kolaj-inner-zoom');
            if(existingInner) existingInner.remove();
            
            el.style.cursor = 'grab';
            el.style.position = 'absolute';
            
            el.dataset.kzReady = '1';
            el.dataset.kolajSrc = dataUrl;
            el.dataset.kzScale = String(minScale);
            el.dataset.kzMinScale = String(minScale * 0.5);
            el.dataset.kzFotoW = String(fotoW);
            el.dataset.kzFotoH = String(fotoH);
            el.dataset.kzX = String((kutuW - fotoW * minScale) / 2);
            el.dataset.kzY = String((kutuH - fotoH * minScale) / 2);
            
            if(fileOrDataUrl instanceof Blob || fileOrDataUrl instanceof File || (typeof fileOrDataUrl === 'string' && !fileOrDataUrl.includes('luxury_villa') && !fileOrDataUrl.includes('horizontal_interior') && !fileOrDataUrl.includes('bodrum_luxury_villa'))){
                delete el.dataset.isSample;
                if(el.title && el.title.includes('Kendi')) el.removeAttribute('title');
            }
            
            var inner = document.createElement('div');
            inner.className = 'kolaj-inner-zoom';
            inner.style.cssText = 'position:absolute;top:0;left:0;width:'+fotoW+'px;height:'+fotoH+'px;'+
                "background-image:url('"+dataUrl+"');"+
                'background-size:'+fotoW+'px '+fotoH+'px;background-repeat:no-repeat;'+
                'transform-origin:0 0;transition:none;pointer-events:none;';
            el.appendChild(inner);
            _kzTransform(el);

            // "Görseli Değiştir" butonu ekle
            if (!el.querySelector('.slot-photo-change-btn')) {
                var changeBtn = document.createElement('button');
                changeBtn.type = 'button';
                changeBtn.className = 'slot-photo-change-btn';
                changeBtn.title = 'Bu pencerenin fotoğrafını değiştir';
                changeBtn.innerHTML = '<i class="fa-solid fa-camera"></i> Görseli Değiştir';
                changeBtn.style.cssText = 'position:absolute; top:8px; right:8px; z-index:25; background:rgba(15,23,42,0.85); color:#ffffff; border:1px solid rgba(255,255,255,0.3); border-radius:6px; padding:3.5px 8px; font-size:10.5px; font-weight:700; font-family:\'ClassicAmpersand\',\'Space Grotesk\',sans-serif; cursor:pointer; display:inline-flex; align-items:center; gap:5px; box-shadow:0 4px 12px rgba(0,0,0,0.35); transition:all 0.15s ease; backdrop-filter:blur(4px); line-height:1.2;';
                changeBtn.onmouseenter = function() { changeBtn.style.background = '#0284c7'; changeBtn.style.borderColor = '#38bdf8'; };
                changeBtn.onmouseleave = function() { changeBtn.style.background = 'rgba(15,23,42,0.85)'; changeBtn.style.borderColor = 'rgba(255,255,255,0.3)'; };
                changeBtn.onclick = function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    _kolajTekSlotIcinSec(el);
                };
                el.appendChild(changeBtn);
            }

            // Sürükle-bırak desteği kur
            _kolajSlotDragDropKur(el);

            // Çift tıklama ile varsayılana sıfırlama dinleyicisini bağla
            if (!el._kolajDblBound) {
                el._kolajDblBound = true;
                el.addEventListener('dblclick', function(e){
                    if (e.target.closest && e.target.closest('.slot-photo-change-btn')) return;
                    e.preventDefault();
                    e.stopPropagation();
                    _kolajFotoSifirla(el);
                });
            }

            console.log('✅ Foto '+(el.dataset.kolajNo || '')+' yüklendi');
            if(callback) callback();
        };
        img.src = dataUrl;
    }

    if(typeof fileOrDataUrl === 'string'){
        applyDataUrl(fileOrDataUrl);
    } else if(fileOrDataUrl instanceof Blob || fileOrDataUrl instanceof File){
        var r = new FileReader();
        r.onload = function(evt){
            if (window.PhotoStagingArchive && typeof window.PhotoStagingArchive.downscaleImageIfNeeded === 'function') {
                window.PhotoStagingArchive.downscaleImageIfNeeded(fileOrDataUrl, evt.target.result).then(function(opt){
                    applyDataUrl(opt.dataUrl || opt);
                }).catch(function(){
                    applyDataUrl(evt.target.result);
                });
            } else {
                applyDataUrl(evt.target.result);
            }
        };
        r.readAsDataURL(fileOrDataUrl);
    }
}

function _kolajVarsayilanFotolariYukle(wrap, onlyEmpty){
    wrap = wrap || document.getElementById('kolaj-wrapper');
    if(!wrap) return;
    
    var sampleImgs = [
        'assets/previews/villa_white.jpg',
        'assets/previews/penthouse_living.jpg',
        'assets/bodrum_luxury_villa.jpg',
        'assets/previews/kitchen.jpg',
        'assets/previews/terrace.jpg',
        'assets/previews/infinity_pool.jpg',
        'assets/previews/detached_house.jpg',
        'assets/horizontal_interior.jpg',
        'assets/previews/bedroom.jpg',
        'assets/previews/dining.jpg'
    ];

    // Havuzdaki mevcut görselleri topla (PhotoStagingArchive > uploadedImgUrl > masterImageBase64)
    var userPhotos = [];
    if(window.PhotoStagingArchive && Array.isArray(window.PhotoStagingArchive.items) && window.PhotoStagingArchive.items.length > 0){
        window.PhotoStagingArchive.items.forEach(function(it){
            if(it && (it.dataUrl || it.originalDataUrl)){
                var u = it.dataUrl || it.originalDataUrl;
                if(!userPhotos.includes(u)) userPhotos.push(u);
            }
        });
    }

    var primaryImg = (typeof window.uploadedImgUrl !== 'undefined' && window.uploadedImgUrl && window.uploadedImgUrl.length > 50 && !window.uploadedImgUrl.includes('empty'))
        ? window.uploadedImgUrl
        : ((typeof window.masterImageBase64 !== 'undefined' && window.masterImageBase64 && window.masterImageBase64.length > 50 && !window.masterImageBase64.includes('empty'))
            ? window.masterImageBase64
            : null);

    if(primaryImg && !userPhotos.includes(primaryImg)){
        userPhotos.unshift(primaryImg);
    }
            
    var slots = Array.from(wrap.querySelectorAll('.kolaj-foto'));
    slots.sort(function(a, b){
        return (parseInt(a.dataset.kolajNo, 10) || 0) - (parseInt(b.dataset.kolajNo, 10) || 0);
    });
    
    slots.forEach(function(slot, idx){
        if (onlyEmpty && slot.dataset.kzReady === '1') return;
        var isUser = (idx < userPhotos.length && userPhotos[idx]);
        var imgSrc = isUser ? userPhotos[idx] : sampleImgs[idx % sampleImgs.length];
        _kolajTekFotoYukle(slot, imgSrc, function(){
            if(isUser){
                delete slot.dataset.isSample;
                if(slot.title && slot.title.includes('Kendi')) slot.removeAttribute('title');
            } else {
                slot.dataset.isSample = '1';
                slot.title = 'Kendi görselinizi yüklemek için tıklayın';
            }
        });
    });
}
window._kolajVarsayilanFotolariYukle = _kolajVarsayilanFotolariYukle;

// Çoklu dosyayı kolaj pencerelerine sırayla doldurur
function _kolajCokluFotoYukle(filesOrUrls, startIndex, callback){
    var wrap = document.getElementById('kolaj-wrapper');
    if(!wrap) return;
    if(!filesOrUrls || !filesOrUrls.length) return;

    var slots = Array.from(wrap.querySelectorAll('.kolaj-foto'));
    slots.sort(function(a, b){
        return (parseInt(a.dataset.kolajNo, 10) || 0) - (parseInt(b.dataset.kolajNo, 10) || 0);
    });
    if(!slots.length) return;

    var sIdx = parseInt(startIndex, 10) || 0;
    if(sIdx < 0 || sIdx >= slots.length) sIdx = 0;

    var targetSlots = slots.slice(sIdx);
    var count = Math.min(filesOrUrls.length, targetSlots.length);
    var loaded = 0;

    for (var i = 0; i < count; i++) {
        (function(slot, item){
            _kolajTekFotoYukle(slot, item, function(){
                delete slot.dataset.isSample;
                if(slot.title && slot.title.includes('Kendi')) slot.removeAttribute('title');
                loaded++;
                if(loaded === count){
                    _kolajDurumKaydet();
                    if(typeof callback === 'function') callback();
                }
            });
        })(targetSlots[i], filesOrUrls[i]);
    }
}
window._kolajCokluFotoYukle = _kolajCokluFotoYukle;

function _kolajFotoSec(el){
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    input.style.display = 'none';
    input.onchange = function(ev){
        var files = Array.from(ev.target.files || []);
        if(files.length === 0) return;
        
        var wrap = document.getElementById('kolaj-wrapper') || document;
        var allSlots = Array.from(wrap.querySelectorAll('.kolaj-foto'));
        allSlots.sort(function(a, b){
            return (parseInt(a.dataset.kolajNo, 10) || 0) - (parseInt(b.dataset.kolajNo, 10) || 0);
        });
        
        // Tek bir dosya seçildiyse ve tıklanan bir slot varsa sadece ona yükle
        if(files.length === 1 && el){
            _kolajTekFotoYukle(el, files[0], function(){
                delete el.dataset.isSample;
                _kolajDurumKaydet();
                if(window.PhotoStagingArchive && typeof window.PhotoStagingArchive.processUploadedFiles === 'function'){
                    window.PhotoStagingArchive.processUploadedFiles(files, false, true);
                }
            });
            return;
        }
        
        // Çoklu dosya seçildiyse:
        var startIndex = el ? allSlots.indexOf(el) : 0;
        if(startIndex === -1 || files.length >= allSlots.length){
            startIndex = 0;
        }
        
        _kolajCokluFotoYukle(files, startIndex, function(){
            _kolajDurumKaydet();
        });
        if(window.PhotoStagingArchive && typeof window.PhotoStagingArchive.processUploadedFiles === 'function'){
            window.PhotoStagingArchive.processUploadedFiles(files, false, true);
        }
    };
    document.body.appendChild(input);
    input.click();
    setTimeout(function(){ if(input.parentElement) input.remove(); }, 60000);
}

function _kolajTopluFotoSec(){
    var wrap = document.getElementById('kolaj-wrapper');
    if(!wrap) return;
    var firstSlot = wrap.querySelector('.kolaj-foto');
    _kolajFotoSec(firstSlot);
}
window._kolajTopluFotoSec = _kolajTopluFotoSec;
window._kolajFotoSec = _kolajFotoSec;

// ==================== FOTO ZOOM/PAN & SIFIRLAMA ====================
function _kzTransform(el){
    var inner = el.querySelector('.kolaj-inner-zoom');
    if(!inner) return;
    var s = parseFloat(el.dataset.kzScale) || 1;
    var x = parseFloat(el.dataset.kzX) || 0;
    var y = parseFloat(el.dataset.kzY) || 0;
    inner.style.transform = 'translate('+x+'px,'+y+'px) scale('+s+')';
}

function _kolajFotoSifirla(el){
    if(!el) return;
    var inner = el.querySelector('.kolaj-inner-zoom');
    if(!inner) return;

    var fotoW = parseFloat(el.dataset.kzFotoW);
    var fotoH = parseFloat(el.dataset.kzFotoH);
    var kutuW = el.offsetWidth;
    var kutuH = el.offsetHeight;

    if(!fotoW || !fotoH || isNaN(fotoW) || isNaN(fotoH)){
        fotoW = parseFloat(inner.style.width) || 400;
        fotoH = parseFloat(inner.style.height) || 300;
    }
    if(!kutuW || !kutuH || isNaN(kutuW) || isNaN(kutuH)){
        var rect = el.getBoundingClientRect();
        kutuW = rect.width || 400;
        kutuH = rect.height || 300;
    }

    var minScale = Math.max(kutuW / fotoW, kutuH / fotoH);
    var defX = (kutuW - fotoW * minScale) / 2;
    var defY = (kutuH - fotoH * minScale) / 2;

    el.dataset.kzScale = String(minScale);
    el.dataset.kzMinScale = String(minScale * 0.5);
    el.dataset.kzX = String(defX);
    el.dataset.kzY = String(defY);

    inner.style.transition = 'transform 0.22s cubic-bezier(0.2, 0.9, 0.3, 1)';
    inner.style.transform = 'translate(' + defX + 'px, ' + defY + 'px) scale(' + minScale + ')';
    
    setTimeout(function(){
        if(inner) inner.style.transition = 'none';
    }, 240);

    _kolajDurumKaydet();
    console.log('🔄 Kolaj görseli varsayılana sıfırlandı:', el.dataset.kolajNo);
}
window._kolajFotoSifirla = _kolajFotoSifirla;

document.addEventListener('wheel', function(e){
    var el = e.target.closest('.kolaj-foto');
    if(!el || el.dataset.kzReady !== '1') return;
    e.preventDefault(); e.stopPropagation();
    var s = parseFloat(el.dataset.kzScale) || 1;
    var minS = parseFloat(el.dataset.kzMinScale) || 0.1;
    var oldS = s;
    s = e.deltaY < 0 ? s * 1.1 : s / 1.1;
    if(s < minS) s = minS;
    if(s > 10) s = 10;
    var rect = el.getBoundingClientRect();
    var mx = e.clientX - rect.left, my = e.clientY - rect.top;
    var x = parseFloat(el.dataset.kzX) || 0, y = parseFloat(el.dataset.kzY) || 0;
    el.dataset.kzX = mx - (mx - x) * (s / oldS);
    el.dataset.kzY = my - (my - y) * (s / oldS);
    el.dataset.kzScale = s;
    _kzTransform(el);
}, { passive: false, capture: true });

var _kzDrag = null, _kzSX, _kzSY, _kzIX, _kzIY;
var _lastKolajSlotClickTime = 0;
var _lastKolajSlotEl = null;
var _lastKolajSlotX = 0;
var _lastKolajSlotY = 0;

document.addEventListener('mousedown', function(e){
    if(e.altKey || e.button !== 0) return;
    if(e.target.closest && e.target.closest('.slot-photo-change-btn')) return;
    var el = e.target.closest && e.target.closest('.kolaj-foto');
    if(!el || el.dataset.kzReady !== '1') return;
    _kzDrag = el;
    _kzSX = e.clientX; _kzSY = e.clientY;
    _kzIX = parseFloat(el.dataset.kzX) || 0;
    _kzIY = parseFloat(el.dataset.kzY) || 0;
    el.style.cursor = 'grabbing';
    e.preventDefault(); e.stopPropagation();
}, true);

document.addEventListener('mousemove', function(e){
    if(!_kzDrag) return;
    _kzDrag.dataset.kzX = String(_kzIX + (e.clientX - _kzSX));
    _kzDrag.dataset.kzY = String(_kzIY + (e.clientY - _kzSY));
    _kzTransform(_kzDrag);
});

document.addEventListener('mouseup', function(e){
    if(_kzDrag){
        var draggedEl = _kzDrag;
        draggedEl.style.cursor = 'grab';
        _kzDrag = null;
        _kolajDurumKaydet();

        // 🎯 Hızlı Çift Tıklama Takibi (Tarayıcı micro-drag sebebiyle dblclick'i yutsa bile %100 sıfırlama)
        var now = Date.now();
        var dist = Math.hypot(e.clientX - _lastKolajSlotX, e.clientY - _lastKolajSlotY);
        if (_lastKolajSlotEl === draggedEl && (now - _lastKolajSlotClickTime) < 380 && dist < 16) {
            _lastKolajSlotClickTime = 0;
            _lastKolajSlotEl = null;
            _kolajFotoSifirla(draggedEl);
        } else {
            _lastKolajSlotClickTime = now;
            _lastKolajSlotEl = draggedEl;
            _lastKolajSlotX = e.clientX;
            _lastKolajSlotY = e.clientY;
        }
    }
});

// Capture phase ile doğrudan çift tıklama yakalama (tüm kütüphanelerden ve alt elementlerden önce)
document.addEventListener('dblclick', function(e){
    if(e.target.closest && e.target.closest('.slot-photo-change-btn')) return;
    var el = e.target.closest && e.target.closest('.kolaj-foto');
    if(!el) return;
    e.preventDefault();
    e.stopPropagation();
    _kolajFotoSifirla(el);
}, true);

// ==================== ÇERÇEVE SEÇİMİ ====================
function _cerceveSec(cerceve, opts){
    if(!cerceve) return;
    opts = opts || {};
    _cerceveSecimKaldir();
    _seciliCerceve = cerceve;
    cerceve.style.outline = '2px dashed #0ff';
    cerceve.style.outlineOffset = '2px';
    
    // 8 köşe tutamacı (4 köşe + 4 kenar)
    var tutamaclar = [
        {pos:'nw', style:'top:-8px;left:-8px;cursor:nwse-resize;'},
        {pos:'n',  style:'top:-8px;left:50%;margin-left:-8px;cursor:ns-resize;'},
        {pos:'ne', style:'top:-8px;right:-8px;cursor:nesw-resize;'},
        {pos:'e',  style:'top:50%;right:-8px;margin-top:-8px;cursor:ew-resize;'},
        {pos:'se', style:'bottom:-8px;right:-8px;cursor:nwse-resize;'},
        {pos:'s',  style:'bottom:-8px;left:50%;margin-left:-8px;cursor:ns-resize;'},
        {pos:'sw', style:'bottom:-8px;left:-8px;cursor:nesw-resize;'},
        {pos:'w',  style:'top:50%;left:-8px;margin-top:-8px;cursor:ew-resize;'}
    ];
    tutamaclar.forEach(function(k){
        var tut = document.createElement('div');
        tut.className = 'kolaj-tutamac';
        tut.dataset.corner = k.pos;
        tut.style.cssText = 'position:absolute;width:16px;height:16px;background:#0ff;border:2px solid #fff;border-radius:3px;z-index:99999;pointer-events:auto;box-shadow:0 2px 6px rgba(0,0,0,0.5);'+k.style;
        cerceve.appendChild(tut);
    });
    
    // Rotate tutamacı (üstten)
    var rot = document.createElement('div');
    rot.className = 'kolaj-tutamac';
    rot.dataset.corner = 'rotate';
    rot.style.cssText = 'position:absolute;top:-35px;left:50%;margin-left:-8px;width:16px;height:16px;background:#f59e0b;border:2px solid #fff;border-radius:50%;z-index:99999;pointer-events:auto;box-shadow:0 2px 6px rgba(0,0,0,0.5);cursor:grab;';
    cerceve.appendChild(rot);
    
    _cerceveEditoruAc(cerceve, opts.focusedBilgi || null);
}

function _cerceveSecimKaldir(){
    if(!_seciliCerceve) return;
    _seciliCerceve.style.outline = '';
    _seciliCerceve.style.outlineOffset = '';
    _seciliCerceve.querySelectorAll('.kolaj-tutamac').forEach(function(t){ t.remove(); });
    _seciliCerceve = null;
    var editor = document.getElementById('cerceveEditor');
    if(editor) editor.style.display = 'none';
}
window._cerceveSecimKaldir = _cerceveSecimKaldir;

// Alt basılıyken hover → seç
document.addEventListener('mousemove', function(e){
    if(!e.altKey){ return; }
    if(_resizeEl || _cerDrag) return;
    var yeni = e.target.closest('.kolaj-cerceve');
    if(!yeni || yeni === _seciliCerceve) return;
    _cerceveSec(yeni);
});

document.addEventListener('keyup', function(e){
    if(e.key === 'Alt' && !_resizeEl && !_cerDrag){
        // Seçim kalabilir, sadece cursor değişsin
    }
});

// ==================== ÇERÇEVE EDİTÖRÜ (Sol Panel) ====================
function _cerceveEditoruAc(cerceve, focusedBilgi){
    var editor = document.getElementById('cerceveEditor');
    var icerik = document.getElementById('cerceveEditorIcerik');
    if(!editor || !icerik) return;
    editor.style.display = 'block';
    
    var cs = window.getComputedStyle(cerceve);
    var bgColor = _rgbToHex(cs.backgroundColor) || '#ffffff';
    var borderColor = _rgbToHex(cs.borderColor) || '#ffffff';
    var borderWidth = parseInt(cs.borderWidth) || 0;
    var borderRadius = parseInt(cs.borderRadius) || 0;
    var rotate = _getRotate(cerceve);
    
    var curW = Math.round(cerceve.offsetWidth);
    var curH = Math.round(cerceve.offsetHeight);
    var curFs = parseInt(cs.fontSize) || 24;
    if (focusedBilgi && focusedBilgi.parentNode) {
        try {
            var fcs = window.getComputedStyle(focusedBilgi);
            curFs = Math.round(parseFloat(fcs.fontSize)) || curFs;
        } catch(e) {}
    }
    var isYazi = (cerceve.dataset.tip === 'yazi');
    var bilgiEls = isYazi ? Array.from(cerceve.querySelectorAll('[data-bilgi]')) : [];
    var textBlockHtml = '';
    if (isYazi) {
        if (bilgiEls.length > 0) {
            textBlockHtml = bilgiEls.map(function(bEl, idx){
                var key = bEl.dataset.bilgi || ('alan_' + idx);
                var label = _kolajAlanEtiketi(key);
                var isFocused = !!(focusedBilgi && focusedBilgi === bEl);
                return '<div class="input-group"><label>' + label + '</label>' +
                    '<input type="text" class="ce-bilgi-input" data-ce-bilgi="' + key + '" data-ce-idx="' + idx + '" style="width:100%;padding:7px 9px;border:1px solid ' + (isFocused ? '#0284c7' : '#cbd5e1') + ';border-radius:6px;font-family:inherit;font-size:13px;box-sizing:border-box;"></div>';
            }).join('');
        } else {
            textBlockHtml = '<div class="input-group"><label>Metin İçeriği</label><textarea id="ceText" rows="2" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;font-family:inherit;font-size:13px;box-sizing:border-box;"></textarea></div>';
        }
    }

    icerik.innerHTML = 
        '<div class="row-2">'+
            '<div class="input-group"><label>Genişlik: <span id="ceWidthLbl">'+curW+'</span>px</label><input type="range" id="ceWidth" min="30" max="2000" value="'+curW+'"></div>'+
            '<div class="input-group"><label>Yükseklik: <span id="ceHeightLbl">'+curH+'</span>px</label><input type="range" id="ceHeight" min="30" max="2000" value="'+curH+'"></div>'+
        '</div>'+
        (isYazi ? 
            '<div class="input-group"><label>Yazı Boyutu: <span id="ceFsLbl">'+curFs+'</span>px</label><input type="range" id="ceFs" min="10" max="150" value="'+curFs+'"></div>'+
            textBlockHtml
            : '')+
        '<div class="row-2">'+
            '<div class="input-group"><label>Arka Plan</label><input type="color" id="ceBg" value="'+bgColor+'" style="width:100%;height:36px;"></div>'+
            '<div class="input-group"><label>Kenarlık Rengi</label><input type="color" id="ceBorderColor" value="'+borderColor+'" style="width:100%;height:36px;"></div>'+
        '</div>'+
        '<div class="row-2">'+
            '<div class="input-group"><label>Kenarlık: <span id="ceBwLbl">'+borderWidth+'</span>px</label><input type="range" id="ceBw" min="0" max="20" value="'+borderWidth+'"></div>'+
            '<div class="input-group"><label>Yuvarlaklık: <span id="ceBrLbl">'+borderRadius+'</span>px</label><input type="range" id="ceBr" min="0" max="200" value="'+borderRadius+'"></div>'+
        '</div>'+
        '<div class="input-group"><label>Kenarlık Stili</label>'+
            '<select id="ceBs" style="width:100%;padding:8px;background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:6px;">'+
                '<option value="solid">Düz</option>'+
                '<option value="dashed">Kesikli</option>'+
                '<option value="dotted">Noktalı</option>'+
                '<option value="double">Çift</option>'+
                '<option value="none">Yok</option>'+
            '</select></div>'+
        '<div class="input-group"><label>Döndür: <span id="ceRotLbl">'+rotate+'</span>°</label><input type="range" id="ceRot" min="-180" max="180" value="'+rotate+'"></div>'+
        '<div class="row-2">'+
            '<div class="input-group"><label>Yazı Rengi</label><input type="color" id="ceColor" value="'+(_rgbToHex(cs.color)||'#ffffff')+'" style="width:100%;height:36px;"></div>'+
            '<div class="input-group"><label>Gölge</label>'+
                '<select id="ceShadow" style="width:100%;padding:8px;background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:6px;">'+
                    '<option value="none">Yok</option>'+
                    '<option value="0 4px 12px rgba(0,0,0,0.3)">Hafif</option>'+
                    '<option value="0 10px 30px rgba(0,0,0,0.5)">Orta</option>'+
                    '<option value="0 20px 60px rgba(0,0,0,0.7)">Güçlü</option>'+
                    '<option value="0 0 30px #0ff">Neon Cyan</option>'+
                    '<option value="0 0 30px #ff00ff">Neon Pembe</option>'+
                    '<option value="0 0 30px gold">Altın</option>'+
                '</select></div>'+
        '</div>'+
        (cerceve.dataset.tip === 'foto' ? '<button class="btn-action" style="width:100%;margin-top:10px;margin-bottom:6px;font-weight:700;" onclick="_kolajFotoSec(_seciliCerceve)">Görsel Seç</button>' : '')+
        '<button class="btn-action" style="background:#fee2e2;color:#ef4444;border-color:#fca5a5;width:100%;margin-top:8px;" onclick="_cerceveSil()">Çerçeveyi Sil</button>';
    
    // Bind
    _bindCerceveEditor(cerceve, focusedBilgi);
}

function _bindCerceveEditor(cerceve, focusedBilgi){
    var wEl = document.getElementById('ceWidth');
    if(wEl) wEl.oninput = function(){
        cerceve.style.width = this.value + 'px';
        document.getElementById('ceWidthLbl').textContent = this.value;
        _kolajDurumKaydet();
    };
    var hEl = document.getElementById('ceHeight');
    if(hEl) hEl.oninput = function(){
        cerceve.style.height = this.value + 'px';
        document.getElementById('ceHeightLbl').textContent = this.value;
        _kolajDurumKaydet();
    };
    var fsEl = document.getElementById('ceFs');
    if(fsEl) {
        var initialFs = parseFloat(fsEl.value) || parseFloat(window.getComputedStyle(cerceve).fontSize) || 24;
        var scaleTargets = [];
        if (!focusedBilgi) {
            cerceve.querySelectorAll('[data-bilgi]').forEach(function(b) {
                var bfs = parseFloat(window.getComputedStyle(b).fontSize) || initialFs;
                scaleTargets.push({ el: b, baseFs: bfs });
            });
        }
        fsEl.oninput = function(){
            var nextFs = parseFloat(this.value) || 24;
            if (focusedBilgi && cerceve.contains(focusedBilgi)) {
                focusedBilgi.style.fontSize = nextFs + 'px';
            } else if (scaleTargets.length > 0 && initialFs > 0) {
                var ratio = nextFs / initialFs;
                scaleTargets.forEach(function(item) {
                    item.el.style.fontSize = Math.max(10, Math.round(item.baseFs * ratio)) + 'px';
                });
            } else {
                cerceve.style.fontSize = nextFs + 'px';
            }
            document.getElementById('ceFsLbl').textContent = this.value;
            _kolajDurumKaydet();
        };
    }
    var icerik = document.getElementById('cerceveEditorIcerik');
    var bilgiEls = Array.from(cerceve.querySelectorAll('[data-bilgi]'));
    var fieldInputs = icerik ? icerik.querySelectorAll('.ce-bilgi-input') : [];
    if (fieldInputs.length > 0) {
        fieldInputs.forEach(function(inp){
            var idx = parseInt(inp.dataset.ceIdx, 10);
            var targetSpan = bilgiEls[idx];
            if (!targetSpan) return;
            inp.value = targetSpan.textContent;
            inp.oninput = function(){
                targetSpan.textContent = this.value;
                _kolajBilgiSenkronizeEt(targetSpan);
                _kolajDurumKaydet();
            };
        });
    } else {
        var txtEl = document.getElementById('ceText');
        if(txtEl) {
            txtEl.value = cerceve.innerText.trim();
            txtEl.oninput = function(){
                var targetText = cerceve.querySelector('[data-bilgi]') || cerceve.firstElementChild || cerceve;
                targetText.textContent = this.value;
                _kolajDurumKaydet();
            };
        }
    }

    document.getElementById('ceBg').oninput = function(){ cerceve.style.background = this.value; _kolajDurumKaydet(); };
    document.getElementById('ceBorderColor').oninput = function(){ cerceve.style.borderColor = this.value; _kolajDurumKaydet(); };
    document.getElementById('ceBw').oninput = function(){ 
        cerceve.style.borderWidth = this.value+'px'; 
        document.getElementById('ceBwLbl').textContent = this.value;
        _kolajDurumKaydet();
    };
    document.getElementById('ceBr').oninput = function(){ 
        cerceve.style.borderRadius = this.value+'px'; 
        document.getElementById('ceBrLbl').textContent = this.value;
        _kolajDurumKaydet();
    };
    document.getElementById('ceBs').onchange = function(){ cerceve.style.borderStyle = this.value; _kolajDurumKaydet(); };
    document.getElementById('ceColor').oninput = function(){ cerceve.style.color = this.value; _kolajDurumKaydet(); };
    document.getElementById('ceShadow').onchange = function(){ cerceve.style.boxShadow = this.value; _kolajDurumKaydet(); };
    document.getElementById('ceRot').oninput = function(){ 
        _setRotate(cerceve, this.value);
        document.getElementById('ceRotLbl').textContent = this.value;
        _kolajDurumKaydet();
    };
}

function _cerceveSil(){
    if(!_seciliCerceve) return;
    _seciliCerceve.remove();
    _cerceveSecimKaldir();
    _kolajDurumKaydet();
}
window._cerceveSil = _cerceveSil;
window._hasSeciliCerceve = function() {
    return !!_seciliCerceve;
};

function _rgbToHex(rgb){
    if(!rgb || rgb.indexOf('rgb') !== 0) return null;
    var m = rgb.match(/\d+/g);
    if(!m || m.length < 3) return null;
    return '#' + m.slice(0,3).map(function(x){ var h = parseInt(x).toString(16); return h.length<2?'0'+h:h; }).join('');
}

function _getRotate(el){
    var t = el.style.transform || '';
    var m = t.match(/rotate\((-?\d+(?:\.\d+)?)deg\)/);
    return m ? parseFloat(m[1]) : 0;
}

function _setRotate(el, deg){
    var t = el.style.transform || '';
    t = t.replace(/rotate\([^)]*\)/, '').trim();
    el.style.transform = (t + ' rotate('+deg+'deg)').trim();
}

// ==================== ÇERÇEVE SEÇİMİ VE TAŞIMA ====================
var _cerDrag = null, _cerSX, _cerSY, _cerIL, _cerIT;
var _cerPendingEl = null, _cerPendingBilgi = null;

document.addEventListener('mousedown', function(e){
    if(e.button !== 0) return;
    if(e.target.classList && e.target.classList.contains('kolaj-tutamac')) return;
    if(e.target.closest && e.target.closest('[contenteditable="true"]')) {
        if (e.target.closest('#kolaj-wrapper')) e.stopPropagation();
        return;
    }
    
    var wrap = document.getElementById('kolaj-wrapper');
    if (!wrap) return;

    var el = e.target.closest('.kolaj-cerceve');
    if(!el) {
        if(wrap.contains(e.target) && !e.target.closest('#cerceveEditor')) {
            _cerceveSecimKaldir();
        }
        return;
    }

    var clickedBilgi = (el.dataset.tip === 'yazi') ? _kolajTiklananBilgiBul(e.target, e.clientX, e.clientY) : null;
    
    // Çerçeveyi seç (tıklanan metin alanı varsa sol editörde o alanı öne çıkar)
    _cerceveSec(el, { focusedBilgi: clickedBilgi });

    // Eğer dolu bir fotoğraf slotuysa ve Alt tuşuna basılmamışsa, fotoğraf pan/zoom motoru çalışsın
    if(el.dataset.tip === 'foto' && el.dataset.kzReady === '1' && !e.altKey) {
        return;
    }

    // Doğrudan fiyat / email / başlık gibi bir metin alanına tıklandıysa:
    // Sürükleme yapılırsa (>6px) çerçeveyi taşı, tıklanıp bırakılırsa metni doğrudan düzenlemeye aç!
    if(clickedBilgi && !e.altKey) {
        e.stopPropagation();
        _cerPendingEl = el;
        _cerPendingBilgi = clickedBilgi;
        _cerSX = e.clientX; _cerSY = e.clientY;
        _cerIL = el.offsetLeft;
        _cerIT = el.offsetTop;
        return;
    }

    // Yazı kutusunun boş alanı, boş slot veya Alt basılı foto ise çerçeveyi taşı
    e.preventDefault(); e.stopPropagation();
    _cerDrag = el;
    _cerSX = e.clientX; _cerSY = e.clientY;
    _cerIL = el.offsetLeft;
    _cerIT = el.offsetTop;
    el.style.cursor = 'move';
}, true);

document.addEventListener('mousemove', function(e){
    if(_cerPendingEl && !_cerDrag){
        if(Math.hypot(e.clientX - _cerSX, e.clientY - _cerSY) > 6){
            _cerDrag = _cerPendingEl;
            _cerPendingEl = null;
            _cerPendingBilgi = null;
            _cerDrag.style.cursor = 'move';
        }
    }
    if(!_cerDrag) return;
    var dx = e.clientX - _cerSX, dy = e.clientY - _cerSY;
    _cerDrag.style.left = (_cerIL + dx) + 'px';
    _cerDrag.style.top = (_cerIT + dy) + 'px';
});

document.addEventListener('mouseup', function(){
    if(_cerPendingEl && _cerPendingBilgi){
        var bilgiToEdit = _cerPendingBilgi;
        _cerPendingEl = null;
        _cerPendingBilgi = null;
        _kolajBilgiInlineDuzenle(bilgiToEdit);
    }
    if(_cerDrag){ _cerDrag.style.cursor = ''; _cerDrag = null; _kolajDurumKaydet(); }
});

// ==================== ÇERÇEVE BOYUTLANDIRMA ====================
var _resizeEl = null, _resizeCorner = '', _resizeSX, _resizeSY;
var _resizeW, _resizeH, _resizeL, _resizeT;

document.addEventListener('mousedown', function(e){
    if(!e.target.classList || !e.target.classList.contains('kolaj-tutamac')) return;
    if(e.target.dataset.corner === 'rotate'){ _rotateStart(e); return; }
    e.preventDefault(); e.stopPropagation();
    _resizeEl = e.target.parentElement;
    _resizeCorner = e.target.dataset.corner;
    _resizeSX = e.clientX; _resizeSY = e.clientY;
    _resizeW = _resizeEl.offsetWidth;
    _resizeH = _resizeEl.offsetHeight;
    _resizeL = _resizeEl.offsetLeft;
    _resizeT = _resizeEl.offsetTop;
}, true);

document.addEventListener('mousemove', function(e){
    if(!_resizeEl) return;
    var dx = e.clientX - _resizeSX, dy = e.clientY - _resizeSY;
    var newW = _resizeW, newH = _resizeH, newL = _resizeL, newT = _resizeT;
    var c = _resizeCorner;
    if(c.indexOf('e') > -1) newW = _resizeW + dx;
    if(c.indexOf('w') > -1){ newW = _resizeW - dx; newL = _resizeL + dx; }
    if(c.indexOf('s') > -1) newH = _resizeH + dy;
    if(c.indexOf('n') > -1){ newH = _resizeH - dy; newT = _resizeT + dy; }
    if(newW < 30) newW = 30;
    if(newH < 30) newH = 30;
    _resizeEl.style.width = newW + 'px';
    _resizeEl.style.height = newH + 'px';
    if(c.indexOf('w') > -1) _resizeEl.style.left = newL + 'px';
    if(c.indexOf('n') > -1) _resizeEl.style.top = newT + 'px';
});

document.addEventListener('mouseup', function(){
    if(_resizeEl){ _resizeEl = null; _kolajDurumKaydet(); }
});

// ==================== DÖNDÜRME ====================
var _rotateEl = null, _rotateCX, _rotateCY, _rotateStartDeg = 0, _rotateStartMouseDeg = 0;
function _rotateStart(e){
    e.preventDefault(); e.stopPropagation();
    _rotateEl = e.target.parentElement;
    var rect = _rotateEl.getBoundingClientRect();
    _rotateCX = rect.left + rect.width/2;
    _rotateCY = rect.top + rect.height/2;
    _rotateStartDeg = _getRotate(_rotateEl);
    _rotateStartMouseDeg = Math.atan2(e.clientY - _rotateCY, e.clientX - _rotateCX) * 180 / Math.PI;
}

document.addEventListener('mousemove', function(e){
    if(!_rotateEl) return;
    var cur = Math.atan2(e.clientY - _rotateCY, e.clientX - _rotateCX) * 180 / Math.PI;
    var deg = _rotateStartDeg + (cur - _rotateStartMouseDeg);
    _setRotate(_rotateEl, deg);
});

document.addEventListener('mouseup', function(){
    if(_rotateEl){ _rotateEl = null; _kolajDurumKaydet(); }
});

// ==================== UNDO / GERİ AL ====================
function _kolajDurumKaydet(){
    var wrap = document.getElementById('kolaj-wrapper');
    if(!wrap) return;
    var d = { bg: wrap.style.background, cers: [] };
    wrap.querySelectorAll('.kolaj-cerceve').forEach(function(c){
        d.cers.push({
            style: c.getAttribute('style') || '',
            html: c.innerHTML,
            kzScale: c.dataset.kzScale || '',
            kzX: c.dataset.kzX || '',
            kzY: c.dataset.kzY || ''
        });
    });
    _kolajGecmis.push(JSON.stringify(d));
    if(_kolajGecmis.length > _kolajMaxGecmis) _kolajGecmis.shift();
}

function _kolajGeriAl(){
    if(_kolajGecmis.length < 2){
        if(typeof window.clearAllTemplates === 'function') {
            window.clearAllTemplates();
        } else {
            _kolajTemizle();
        }
        if(typeof window.undo === 'function') {
            try { window.undo(); } catch(e) {}
        }
        return;
    }
    _kolajGecmis.pop();
    var d = JSON.parse(_kolajGecmis[_kolajGecmis.length - 1]);
    var wrap = document.getElementById('kolaj-wrapper');
    if(!wrap) return;
    wrap.style.background = d.bg;
    var cers = wrap.querySelectorAll('.kolaj-cerceve');
    d.cers.forEach(function(cd, i){
        if(cers[i]){
            cers[i].setAttribute('style', cd.style);
            cers[i].innerHTML = cd.html;
            if(cd.kzScale) cers[i].dataset.kzScale = cd.kzScale;
            if(cd.kzX) cers[i].dataset.kzX = cd.kzX;
            if(cd.kzY) cers[i].dataset.kzY = cd.kzY;
        }
    });
    _cerceveSecimKaldir();
    console.log('↩️ Geri alındı');
}

document.addEventListener('keydown', function(e){
    if((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')){
        var wrap = document.getElementById('kolaj-wrapper');
        if(!wrap) return;
        var aktif = document.activeElement;
        if(aktif && (aktif.tagName === 'INPUT' || aktif.tagName === 'TEXTAREA' || aktif.isContentEditable)) return;
        e.preventDefault();
        _kolajGeriAl();
    }
    // ESC → seçimi kaldır
    if(e.key === 'Escape'){
        _cerceveSecimKaldir();
    }
    // Delete veya Backspace → seçili çerçeveyi sil
    if((e.key === 'Delete' || e.key === 'Backspace') && _seciliCerceve){
        var aktif = document.activeElement;
        if(aktif && (aktif.tagName === 'INPUT' || aktif.tagName === 'TEXTAREA' || aktif.isContentEditable)) return;
        e.preventDefault();
        _cerceveSil();
    }
});

// ==================== SIFIRLA ====================
async function _kolajSifirla(){
    if(!_kolajAktif){
        if (typeof window.showAppToast === 'function') window.showAppToast('Önce şablon seçin', 'warning');
        else alert('Önce şablon seçin');
        return;
    }
    let confirmed = false;
    if (window.AppDialog && typeof window.AppDialog.confirm === 'function') {
        confirmed = await window.AppDialog.confirm({
            title: 'Kolajı Sıfırla',
            message: 'Tüm değişiklikler sıfırlanacak. Devam etmek istiyor musunuz?',
            icon: 'fa-rotate-left',
            confirmText: 'Sıfırla',
            cancelText: 'Vazgeç',
            danger: true
        });
    } else {
        confirmed = confirm('Tüm değişiklikler silinecek. Devam etmek istiyor musunuz?');
    }
    if (!confirmed) return;
    var s = KOLAJ_SABLONLARI.find(function(x){ return x.id === _kolajAktif; });
    if(s){
        _cerceveSecimKaldir();
        window[s.fn]();
        if(typeof _kolajVarsayilanFotolariYukle === 'function') _kolajVarsayilanFotolariYukle();
        _kolajGecmis = [];
        setTimeout(_kolajDurumKaydet, 100);
    }
}
// ============================================================
// KOLAJDA ÇİFT TIKLA-DÜZENLE (Sabit yazılar için)
// ============================================================
document.addEventListener('dblclick', function(e){
    var wrap = document.getElementById('kolaj-wrapper');
    if(!wrap) return;
    if(!wrap.contains(e.target)) return;
    
    // Foto veya çerçeve gövdesi ise atla (onların kendi çift tık davranışı var)
    if(e.target.closest('.kolaj-foto')) return;
    if(e.target.classList.contains('kolaj-tutamac')) return;
    
    // Öncelikli: tıklanan fiyat/email/başlık gibi [data-bilgi] alanı varsa doğrudan onu düzenle
    var bilgiEl = _kolajTiklananBilgiBul(e.target, e.clientX, e.clientY);
    if (bilgiEl) {
        e.preventDefault();
        e.stopPropagation();
        _kolajBilgiInlineDuzenle(bilgiEl);
        return;
    }

    // Yazı içeren en yakın element bul (span, div, p vs.)
    var el = e.target;
    // Text içeriği olan ve içinde başka element olmayan bir yer bul
    if(el.children.length > 0){
        // Metin doğrudan bu elementin içinde değil, alt elementte olabilir
        // O yüzden text node'lu en dip elementi bul
        var texted = null;
        for(var i=0; i<el.childNodes.length; i++){
            if(el.childNodes[i].nodeType === 3 && el.childNodes[i].textContent.trim()){
                texted = el;
                break;
            }
        }
        if(!texted){
            // Alt elementlerden metin içeren birini bul
            var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            var node = walker.nextNode();
            if(node) texted = node.parentElement;
        }
        if(texted) el = texted;
    }
    
    if(!el || !el.textContent.trim()) return;
    
    e.preventDefault();
    e.stopPropagation();
    _kolajBilgiInlineDuzenle(el);
}, true);

console.log('✏️ Çift tık düzenleme sistemi yüklendi');

// ============================================================
// SEKME GEÇİŞ YÖNETİMİ - v21 FİNAL
// Duplicate wrapper temizler + Sadece 3 ana sekmede müdahale
// ============================================================

// Canva'ya ait katmanlar (photo-layer ve ui-layer HARİÇ - kullanıcı 2D yazı/çizim/ikon/rozetleri görünür kalmalı)
var _canvaKatmanlariV21 = ['shadow-overlay', 'highlight-overlay', 'vignette-layer', 'mask-layer', 'canva-render-layer'];

// TÜM duplicate kolaj-wrapper'ları sil (sadece 1 tane kalsın)
function _duplicateKolajTemizle(){
    var wraps = document.querySelectorAll('#kolaj-wrapper');
    if(wraps.length > 1){
        console.log('⚠️ ' + wraps.length + ' kolaj-wrapper bulundu, temizleniyor');
        // En sonuncusu (en yeni) hariç hepsini sil
        for(var i = 0; i < wraps.length - 1; i++){
            wraps[i].remove();
        }
    }
}

function _sekmeGecisYonet(tab){
    console.log('🔀 v24 Sekme:', tab);
    
    // ÖNCE duplicate kolaj-wrapper'ları temizle
    _duplicateKolajTemizle();
    
    var kolajVar = document.querySelector('#kolaj-wrapper') !== null;

    // 1) KOLAJ WRAPPER görünürlüğü
    //    - 'kolaj' sekmesinde: her zaman göster
    //    - 'canva' sekmesinde: kolaj seçiliyse göster, değilse gizle
    //    - diğer sekmelerde: DOKUNMA
    document.querySelectorAll('#kolaj-wrapper').forEach(function(kolajWrap){
        if(tab === 'kolaj'){
            kolajWrap.style.setProperty('display', 'block', 'important');
        } else if(tab === 'canva'){
            // Canva (Şablonlar) sekmesine geçince kolaj hâlâ görünür kalsın
            kolajWrap.style.setProperty('display', 'block', 'important');
        }
        // Diğer sekmelerde (callout, element vb.) dokunma
    });
    
    // 2) CANVA KATMANLARI - Sadece 'kolaj' sekmesinde gizle
    if(tab === 'kolaj'){
        _canvaKatmanlariV21.forEach(function(id){
            var el = document.getElementById(id);
            if(!el) return;
            el.style.setProperty('display', 'none', 'important');
        });
    } else if(tab === 'canva'){
        // Canva sekmesine geçince canva katmanlarına DOKUNMA
        // (normal Canva şablonları çalışsın, kolaj üstüne çıkmasın)
    }
    
    // 3) UI-LAYER & PHOTO-LAYER'ı GARANTİLE (asla gizlenmesin)
    var ul = document.getElementById('ui-layer');
    if(ul && ul.style.display === 'none'){
        ul.style.removeProperty('display');
    }
    var pl = document.getElementById('photo-layer');
    if(pl && pl.style.display === 'none'){
        pl.style.removeProperty('display');
    }
    
    console.log('  ✅ v24 Yönetildi: ' + tab + ' | kolajVar=' + kolajVar);
}

function _kolajSwitchTabWrap(){
    if(typeof window.switchTab !== 'function'){
        setTimeout(_kolajSwitchTabWrap, 500);
        return;
    }
    if(window._switchTabWrappedV22) return;
    window._switchTabWrappedV22 = true;
    
    var _origSwitchTab = window.switchTab;
    window.switchTab = function(tab){
        // ÖNCE orijinal switchTab çalışsın (canva render vb.)
        _origSwitchTab(tab);
        // SONRA bizim yönetim — 3 farklı zamanda dene (garanti)
        setTimeout(function(){ _sekmeGecisYonet(tab); }, 100);
        setTimeout(function(){ _sekmeGecisYonet(tab); }, 300);
        setTimeout(function(){ _sekmeGecisYonet(tab); }, 600);
    };
    console.log('✅ Kolaj v23 FİNAL (3 kez tetikleme)');
}

// Sayfa yüklenince garantile ve temizle
function _kolajBaslangicTemizlik(){
    _duplicateKolajTemizle();
    var pl = document.getElementById('photo-layer');
    if(pl && pl.style.display === 'none'){
        pl.style.removeProperty('display');
    }
}
setTimeout(_kolajBaslangicTemizlik, 500);
setTimeout(_kolajBaslangicTemizlik, 2000);

_kolajSwitchTabWrap();

// ==================== BAŞLAT ====================
if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', _kolajInit);
} else {
    _kolajInit();
}

console.log('📸 Kolaj v10 PRO yüklendi - Tam düzenleme aktif');

