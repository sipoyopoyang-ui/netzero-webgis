/* 地方移動與淨零 WebGIS 圖台（精簡版） v0.1
 * 純前端：MapLibre GL JS + 本機資料檔（data/*.js），可直接以瀏覽器開啟 index.html。
 * 圖層狀態（順序、樣式、標籤、篩選）可存成專案檔 .json。
 */
(function () {
'use strict';

/* ---------- 資料載入 ---------- */
const VER = '0.3';
const DATA = {};            // id -> GeoJSON
const pending = {};         // id -> {resolve}
const PARTS = {}; // 分檔載入暫存：id -> {n, got:{}}
window.GIS = {
  registerData(id, gj) {
    const m = id.match(/^(.+)__p(\d+)$/);
    if (m) { // 分檔：全部到齊後合併
      const P = PARTS[m[1]]; P.got[m[2]] = gj;
      if (Object.keys(P.got).length === P.n) {
        const feats = []; for (let i = 1; i <= P.n; i++) feats.push(...P.got[i].features);
        delete PARTS[m[1]]; this.registerData(m[1], { type: 'FeatureCollection', features: feats });
      }
      return;
    }
    DATA[id] = gj; if (pending[id]) { pending[id].resolve(gj); delete pending[id]; }
  },
  registerCompact(id, c) { // 緊湊格式（點）：[經度, 緯度, 名稱, 類別索引…]
    const feats = c.rows.map(r => {
      const p = { [c.keys[0]]: r[2] }; c.keys.slice(1).forEach((k, i) => { p[k] = c.dict[k][r[3 + i]]; });
      return { type: 'Feature', properties: p, geometry: { type: 'Point', coordinates: [r[0], r[1]] } };
    });
    this.registerData(id, { type: 'FeatureCollection', features: feats });
  }
};
function loadData(id) {
  if (DATA[id]) return Promise.resolve(DATA[id]);
  return new Promise((resolve, reject) => {
    pending[id] = { resolve };
    const n = (window.GIS_CATALOG.find(c => c.id === id) || {}).parts || 0;
    const files = n ? Array.from({ length: n }, (_, i) => `${id}__p${i + 1}`) : [id];
    if (n) PARTS[id] = { n, got: {} };
    // 先找 data/，找不到再找最外層（相容於上傳時資料夾層級跑掉的情況）
    const tryLoad = (f, paths) => {
      const s = document.createElement('script');
      s.src = paths[0] + f + '.js?v=' + VER;
      s.onerror = () => {
        s.remove();
        if (paths.length > 1) tryLoad(f, paths.slice(1));
        else { delete pending[id]; reject(new Error('無法載入資料檔 ' + f + '.js（請確認此檔已上傳到 data 資料夾或最外層）')); }
      };
      document.body.appendChild(s);
    };
    files.forEach(f => tryLoad(f, ['data/', '']));
  });
}
const CAT = window.GIS_CATALOG;
const catById = Object.fromEntries(CAT.map(c => [c.id, c]));

/* ---------- 色帶 ---------- */
const RAMPS = {
  YlOrRd: ['#ffffb2', '#fed976', '#feb24c', '#fd8d3c', '#fc4e2a', '#e31a1c', '#b10026'],
  OrRd: ['#fef0d9', '#fdd49e', '#fdbb84', '#fc8d59', '#ef6548', '#d7301f', '#990000'],
  Reds: ['#fee5d9', '#fcbba1', '#fc9272', '#fb6a4a', '#ef3b2c', '#cb181d', '#99000d'],
  YlGnBu: ['#ffffcc', '#c7e9b4', '#7fcdbb', '#41b6c4', '#1d91c0', '#225ea8', '#0c2c84'],
  Blues: ['#eff3ff', '#c6dbef', '#9ecae1', '#6baed6', '#4292c6', '#2171b5', '#084594'],
  Greens: ['#edf8e9', '#c7e9c0', '#a1d99b', '#74c476', '#41ab5d', '#238b45', '#005a32'],
  Purples: ['#f2f0f7', '#dadaeb', '#bcbddc', '#9e9ac8', '#807dba', '#6a51a3', '#4a1486'],
  Greys: ['#f7f7f7', '#d9d9d9', '#bdbdbd', '#969696', '#737373', '#525252', '#252525'],
  RdYlGn: ['#d73027', '#fc8d59', '#fee08b', '#ffffbf', '#d9ef8b', '#91cf60', '#1a9850'],
  RdPu: ['#feebe2', '#fcc5c0', '#fa9fb5', '#f768a1', '#dd3497', '#ae017e', '#7a0177'],
  PuBu: ['#f1eef6', '#d0d1e6', '#a6bddb', '#74a9cf', '#3690c0', '#0570b0', '#034e7b'],
  Spectral: ['#d53e4f', '#fc8d59', '#fee08b', '#ffffbf', '#e6f598', '#99d594', '#3288bd']
};
const CATCOLORS = ['#1f77b4', '#ff7f0e', '#2ca02c', '#d62728', '#9467bd', '#8c564b', '#e377c2', '#7f7f7f', '#bcbd22', '#17becf', '#393b79', '#637939', '#8c6d31', '#843c39', '#7b4173', '#3182bd'];
function hex2rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); }
function rgb2hex(c) { return '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); }
function sampleRamp(name, n, rev) {
  let r = RAMPS[name] || RAMPS.YlOrRd; if (rev) r = r.slice().reverse();
  if (n === 1) return [r[r.length - 1]];
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) * (r.length - 1), a = Math.floor(t), b = Math.min(a + 1, r.length - 1), f = t - a;
    const A = hex2rgb(r[a]), B = hex2rgb(r[b]);
    out.push(rgb2hex(A.map((v, k) => v + (B[k] - v) * f)));
  }
  return out;
}

/* ---------- 分級 ---------- */
function numValues(gj, field) {
  const v = []; for (const f of gj.features) { const x = f.properties[field]; if (typeof x === 'number' && isFinite(x)) v.push(x); }
  return v.sort((a, b) => a - b);
}
function computeBreaks(vals, n, method) {
  if (!vals.length) return [];
  const min = vals[0], max = vals[vals.length - 1];
  let b = [];
  if (method === 'equal') { for (let i = 1; i < n; i++) b.push(min + (max - min) * i / n); }
  else if (method === 'jenks') { b = jenks(vals, n); }
  else { for (let i = 1; i < n; i++) b.push(vals[Math.min(vals.length - 1, Math.floor(vals.length * i / n))]); }
  b = [...new Set(b.map(x => +x.toPrecision(4)))].filter(x => x > min && x <= max);
  return b;
}
function jenks(data, n) { // 自然斷點（樣本不超過 2000 筆以維持速度）
  let d = data; if (d.length > 2000) { const step = d.length / 2000; d = Array.from({ length: 2000 }, (_, i) => data[Math.floor(i * step)]); }
  const m = d.length, lower = [], vari = [];
  for (let i = 0; i <= m; i++) { lower.push(new Array(n + 1).fill(0)); vari.push(new Array(n + 1).fill(0)); }
  for (let i = 1; i <= n; i++) { lower[1][i] = 1; for (let j = 2; j <= m; j++) vari[j][i] = Infinity; }
  for (let l = 2; l <= m; l++) {
    let s1 = 0, s2 = 0, w = 0, v = 0;
    for (let k = 1; k <= l; k++) {
      const i3 = l - k + 1, val = d[i3 - 1]; s2 += val * val; s1 += val; w++; v = s2 - s1 * s1 / w;
      const i4 = i3 - 1;
      if (i4 !== 0) for (let j = 2; j <= n; j++) if (vari[l][j] >= v + vari[i4][j - 1]) { lower[l][j] = i3; vari[l][j] = v + vari[i4][j - 1]; }
    }
    lower[l][1] = 1; vari[l][1] = v;
  }
  const br = []; let k = m;
  for (let j = n; j >= 2; j--) { const id = lower[k][j] - 2; br.unshift(d[Math.max(0, id + 1)]); k = lower[k][j] - 1; }
  return br;
}
function fmt(x) { if (Math.abs(x) >= 1000) return Math.round(x).toLocaleString(); return (+x.toPrecision(3)).toString(); }

/* ---------- 地圖 ---------- */
const BASEMAPS = {
  emap: { tiles: ['https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}'], attr: '臺灣通用電子地圖 © 內政部國土測繪中心' },
  emapgray: { tiles: ['https://wmts.nlsc.gov.tw/wmts/EMAP01/default/GoogleMapsCompatible/{z}/{y}/{x}'], attr: '臺灣通用電子地圖（灰階）© 內政部國土測繪中心' },
  photo: { tiles: ['https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{z}/{y}/{x}'], attr: '正射影像 © 內政部國土測繪中心' },
  osm: { tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], attr: '© OpenStreetMap contributors' },
  osmhot: { tiles: ['a', 'b', 'c'].map(s => `https://${s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png`), attr: '© OpenStreetMap contributors, Humanitarian OSM Team' },
  topo: { tiles: ['a', 'b', 'c'].map(s => `https://${s}.tile.opentopomap.org/{z}/{x}/{y}.png`), attr: '© OpenStreetMap contributors, SRTM | © OpenTopoMap (CC-BY-SA)', maxzoom: 17 }
};
// 西文字形內嵌（中文由瀏覽器字型繪製），讓直接開啟本機檔案也能顯示標籤
maplibregl.addProtocol('glyph', (params) => {
  const m = params.url.match(/(\d+-\d+)\.pbf/); const b64 = m && window.GIS_GLYPHS[m[1]];
  if (!b64) return Promise.resolve({ data: new ArrayBuffer(0) });
  const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return Promise.resolve({ data: u.buffer });
});
const map = new maplibregl.Map({
  container: 'map',
  style: { version: 8, glyphs: 'glyph://{fontstack}/{range}.pbf', sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#f2f2ef' } }] },
  center: [120.9, 23.7], zoom: 6.6, maxZoom: 18,
  preserveDrawingBuffer: true, attributionControl: false,
  localIdeographFontFamily: '"Noto Sans TC","Microsoft JhengHei","PingFang TC","Heiti TC",sans-serif'
});
map.addControl(new maplibregl.NavigationControl(), 'top-left');
map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');
map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

function setBasemap(key) {
  if (map.getLayer('basemap')) map.removeLayer('basemap');
  if (map.getSource('basemap')) map.removeSource('basemap');
  state.basemap = key;
  if (key === 'none') return;
  if (key === 'osm' && location.protocol === 'file:' && !window.__osmWarned) {
    window.__osmWarned = 1;
    alert('OpenStreetMap 官方圖磚不接受「直接開啟檔案」的請求，可能顯示空白或「Access blocked」。\n\n解決方式：\n1. 關閉此頁，改用資料夾中的「啟動圖台.bat」開啟（以本機網址執行，OSM 即可正常顯示）；或\n2. 改選「OSM 人道版（HOT）」或「地形圖（OpenTopoMap）」，內容同樣來自 OpenStreetMap。');
  }
  const b = BASEMAPS[key];
  map.addSource('basemap', { type: 'raster', tiles: b.tiles, tileSize: 256, attribution: b.attr, maxzoom: b.maxzoom || 19 });
  map.addLayer({ id: 'basemap', type: 'raster', source: 'basemap' }, firstUserLayerId());
}
function firstUserLayerId() { const l = map.getStyle().layers.find(x => x.id.startsWith('L_')); return l ? l.id : undefined; }

/* ---------- 圖層狀態 ---------- */
const state = { basemap: 'emap', layers: [], focus: { mode: 'all', county: '', town: '', maskOpacity: 1 } }; // layers[0] = 最上層
let uidSeq = 1;
function defaultLayer(cat) {
  const s = JSON.parse(JSON.stringify(cat.style));
  const st = {
    mode: s.mode || 'single', color: s.color || CATCOLORS[(uidSeq) % CATCOLORS.length], opacity: s.opacity ?? (cat.type === 'fill' ? 0.6 : 1),
    outline: s.outline || '#555555', outlineWidth: s.outlineWidth ?? 0.5, width: s.width ?? 1.5, dash: !!s.dash, radius: s.radius ?? 4,
    stroke: '#ffffff', strokeWidth: 0.6, field: s.field || '', ramp: s.ramp || 'YlOrRd', reverse: false, classes: s.classes || 5, method: s.method || 'quantile',
    breaks: null, colors: null, cats: null
  };
  return {
    uid: 'L_' + (uidSeq++), catId: cat.id, name: cat.name, type: cat.type, visible: true, layerOpacity: 1, style: st,
    label: { on: false, field: cat.textFields[0] || cat.numFields[0] || '', size: 12, color: '#222222', halo: '#ffffff', minzoom: 0 },
    filter: { field: '', op: '==', value: '' }
  };
}
function catOf(L) { return catById[L.catId] || L.importedCat; }

async function addLayer(catId, opts) {
  const cat = catById[catId] || (opts && opts.importedCat);
  showLoading(true);
  try {
    const gj = cat.imported ? DATA[catId] : await loadData(catId);
    const L = opts && opts.restore ? opts.restore : defaultLayer(cat);
    if (opts && opts.importedCat) L.importedCat = opts.importedCat;
    if (!map.getSource('S_' + catId)) map.addSource('S_' + catId, { type: 'geojson', data: gj });
    prepareStyle(L, gj, !(opts && opts.restore));
    state.layers.unshift(L);
    buildMapLayers(L); applyOrder(); renderLayerList(); renderLegend(); syncCatalogChecks();
    return L;
  } catch (e) { alert(e.message); }
  finally { showLoading(false); }
}
function removeLayer(uid) {
  const L = state.layers.find(l => l.uid === uid); if (!L) return;
  ['-fill', '-line', '-circle', '-label'].forEach(s => map.getLayer(uid + s) && map.removeLayer(uid + s));
  state.layers = state.layers.filter(l => l !== L);
  if (selUid === uid) closeStyle();
  renderLayerList(); renderLegend(); syncCatalogChecks();
}

function prepareStyle(L, gj, fresh) {
  const s = L.style;
  if (s.mode === 'graduated') {
    if (!s.field || !numValues(gj, s.field).length) { const nf = catOf(L).numFields[0]; if (!nf) { s.mode = 'single'; return; } s.field = nf; }
    if (fresh || !s.breaks) { s.breaks = computeBreaks(numValues(gj, s.field), s.classes, s.method); s.colors = sampleRamp(s.ramp, s.breaks.length + 1, s.reverse); }
  } else if (s.mode === 'bivariate') {
    const nf = catOf(L).numFields;
    if (!nf.includes(s.bx)) s.bx = nf[0]; if (!nf.includes(s.by)) s.by = nf[1] || nf[0];
    const tert = f => { const v = numValues(gj, f); return v.length ? [v[Math.floor(v.length / 3)], v[Math.floor(v.length * 2 / 3)]] : [0, 0]; };
    s.bbx = tert(s.bx); s.bby = tert(s.by);
  } else if (s.mode === 'categorized') {
    if (!s.field) s.field = catOf(L).textFields[0];
    if (fresh || !s.cats) {
      const cnt = {}; gj.features.forEach(f => { const v = f.properties[s.field]; const k = v == null ? '(空白)' : String(v); cnt[k] = (cnt[k] || 0) + 1; });
      const keys = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 15);
      const off = s.paletteOffset || 0; s.cats = keys.map((k, i) => ({ value: k, color: CATCOLORS[(i + off) % CATCOLORS.length], label: k }));
    }
  }
}
const BIV = [['#e8e8e8', '#e4acac', '#c85a5a'], ['#b0d5df', '#ad9ea5', '#985356'], ['#64acbe', '#627f8c', '#574249']]; // [y][x]
function colorExpr(L) {
  const s = L.style;
  if (s.mode === 'bivariate' && s.bbx) {
    const st = (f, b) => ['step', ['to-number', ['get', f]], 0, b[0], 1, b[1], 2];
    const m = ['match', ['+', ['*', st(s.by, s.bby), 3], st(s.bx, s.bbx)]];
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) m.push(y * 3 + x, BIV[y][x]);
    m.push('#cccccc');
    return ['case', ['all', ['==', ['typeof', ['get', s.bx]], 'number'], ['==', ['typeof', ['get', s.by]], 'number']], m, '#d0d0d0'];
  }
  if (s.mode === 'graduated' && s.breaks && s.breaks.length) {
    const step = ['step', ['to-number', ['get', s.field]], s.colors[0]];
    s.breaks.forEach((b, i) => step.push(b, s.colors[i + 1]));
    return ['case', ['==', ['typeof', ['get', s.field]], 'number'], step, '#d0d0d0'];
  }
  if (s.mode === 'graduated') return s.colors ? s.colors[0] : s.color;
  if (s.mode === 'categorized' && s.cats && s.cats.length) {
    const m = ['match', ['to-string', ['coalesce', ['get', s.field], '(空白)']]];
    s.cats.forEach(c => m.push(c.value, c.color)); m.push('#bbbbbb'); return m;
  }
  return s.color;
}
function filterExpr(L) {
  const f = L.filter; if (!f.field || f.value === '') return null;
  const num = !isNaN(+f.value) && f.value.trim() !== '';
  const get = ['get', f.field];
  switch (f.op) {
    case 'contains': return ['in', f.value, ['to-string', get]];
    case '==': return num ? ['any', ['==', get, +f.value], ['==', ['to-string', get], f.value]] : ['==', ['to-string', get], f.value];
    case '!=': return num ? ['all', ['!=', get, +f.value], ['!=', ['to-string', get], f.value]] : ['!=', ['to-string', get], f.value];
    default: return num ? [f.op, ['to-number', get, 0], +f.value] : null;
  }
}
function buildMapLayers(L) {
  const uid = L.uid, src = 'S_' + L.catId, s = L.style;
  ['-fill', '-line', '-circle', '-label'].forEach(x => map.getLayer(uid + x) && map.removeLayer(uid + x));
  const vis = L.visible ? 'visible' : 'none', op = L.layerOpacity, flt = filterExpr(L);
  const add = (def) => { if (flt) def.filter = flt; map.addLayer(def); };
  if (L.type === 'fill') {
    add({ id: uid + '-fill', type: 'fill', source: src, layout: { visibility: vis }, paint: { 'fill-color': colorExpr(L), 'fill-opacity': s.opacity * op } });
    add({ id: uid + '-line', type: 'line', source: src, layout: { visibility: vis }, paint: { 'line-color': s.outline, 'line-width': s.outlineWidth, 'line-opacity': op } });
  } else if (L.type === 'line') {
    const p = { 'line-color': colorExpr(L), 'line-width': s.width, 'line-opacity': op };
    if (s.dash) p['line-dasharray'] = [3, 2];
    add({ id: uid + '-line', type: 'line', source: src, layout: { visibility: vis, 'line-join': 'round', 'line-cap': 'round' }, paint: p });
  } else {
    add({ id: uid + '-circle', type: 'circle', source: src, layout: { visibility: vis }, paint: { 'circle-color': colorExpr(L), 'circle-radius': s.radius, 'circle-opacity': op, 'circle-stroke-color': s.stroke, 'circle-stroke-width': s.strokeWidth, 'circle-stroke-opacity': op } });
  }
  const lb = L.label;
  if (lb.on && lb.field) {
    const lay = { visibility: vis, 'text-field': ['to-string', ['coalesce', ['get', lb.field], '']], 'text-font': ['Noto Sans Regular'], 'text-size': +lb.size, 'text-max-width': 8, 'symbol-placement': L.type === 'line' ? 'line' : 'point' };
    if (L.type === 'circle') { lay['text-offset'] = [0, 1.1]; lay['text-anchor'] = 'top'; }
    add({ id: uid + '-label', type: 'symbol', source: src, minzoom: +lb.minzoom || 0, layout: lay, paint: { 'text-color': lb.color, 'text-halo-color': lb.halo, 'text-halo-width': 1.4, 'text-opacity': op } });
  }
}
function setOpacity(L) {
  const s = L.style, op = L.layerOpacity, sp = (id, k, v) => map.getLayer(id) && map.setPaintProperty(id, k, v);
  sp(L.uid + '-fill', 'fill-opacity', s.opacity * op); sp(L.uid + '-line', 'line-opacity', op);
  sp(L.uid + '-circle', 'circle-opacity', op); sp(L.uid + '-circle', 'circle-stroke-opacity', op); sp(L.uid + '-label', 'text-opacity', op);
}
function applyOrder() { // 由下往上移到最上層
  for (let i = state.layers.length - 1; i >= 0; i--) {
    const uid = state.layers[i].uid;
    ['-fill', '-circle', '-line', '-label'].forEach(x => map.getLayer(uid + x) && map.moveLayer(uid + x));
  }
  // 標籤一律置頂
  state.layers.slice().reverse().forEach(L => map.getLayer(L.uid + '-label') && map.moveLayer(L.uid + '-label'));
  ['focus-mask', 'focus-line'].forEach(id => map.getLayer(id) && map.moveLayer(id));
}

/* ---------- 目錄 ---------- */
function renderCatalog() {
  const groups = {};
  CAT.forEach(c => (groups[c.group] = groups[c.group] || []).push(c));
  groups['碳排地圖與合作分析'] = (groups['碳排地圖與合作分析'] || []).concat([
    { id: '_c1', name: '（規劃中）鄉鎮民生用電排放、列管排放源', disabled: true, meta: '需環境部、台電開放資料' },
    { id: '_c2', name: '（規劃中）基本移動碳排：兩縣全鄉鎮問卷版', disabled: true, meta: '子計畫一問卷完成後' },
    { id: '_c3', name: '（規劃中）試點旅次碳排（App 細化）、DRTS 營運碳排', disabled: true, meta: '子計畫一、二' }
  ]);
  const el = document.getElementById('catalog'); el.innerHTML = '';
  Object.entries(groups).forEach(([g, items]) => {
    const d = document.createElement('div'); d.className = 'grp';
    d.innerHTML = `<div class="gh">${g}</div><div class="items"></div>`;
    d.querySelector('.gh').onclick = () => d.classList.toggle('closed');
    items.forEach(c => {
      const it = document.createElement('label'); it.className = 'item' + (c.disabled ? ' disabled' : '');
      it.innerHTML = c.disabled ? `<input type="checkbox" disabled><span>${c.name}<div class="meta">${c.meta}</div></span>`
        : `<input type="checkbox" data-cat="${c.id}"><span>${c.name}<div class="meta">${c.year}｜${c.count.toLocaleString()} 筆｜${c.sizeMB} MB</div></span>`;
      const cb = it.querySelector('input');
      if (!c.disabled) cb.onchange = () => {
        if (cb.checked) addLayer(c.id); else state.layers.filter(l => l.catId === c.id).forEach(l => removeLayer(l.uid));
      };
      d.querySelector('.items').appendChild(it);
    });
    el.appendChild(d);
  });
}
function syncCatalogChecks() {
  document.querySelectorAll('#catalog input[data-cat]').forEach(cb => { cb.checked = state.layers.some(l => l.catId === cb.dataset.cat); });
}

/* ---------- 我的地圖 ---------- */
let selUid = null, dragUid = null;
function renderLayerList() {
  const ul = document.getElementById('layerList'); ul.innerHTML = '';
  document.getElementById('emptyHint').hidden = state.layers.length > 0;
  state.layers.forEach(L => {
    const li = document.createElement('li'); li.dataset.uid = L.uid; if (L.uid === selUid) li.className = 'sel';
    li.innerHTML = `<div class="lrow"><span class="hd" title="按住拖曳調整順序">⠿</span><input type="checkbox" class="vis" ${L.visible ? 'checked' : ''} title="顯示／隱藏"><span class="nm" title="${L.name}">${L.name}</span>
      <button class="ib up" title="上移">▲</button><button class="ib dn" title="下移">▼</button><button class="ib zm" title="縮放至圖層">⤢</button><button class="ib st" title="樣式與標籤">✎</button><button class="ib rm" title="移除">✕</button></div>
      <div class="lrow2">透明度<input type="range" min="0" max="1" step="0.05" value="${L.layerOpacity}"><span class="ov">${Math.round(L.layerOpacity * 100)}%</span></div>`;
    li.querySelector('.vis').onchange = e => { L.visible = e.target.checked; buildMapLayers(L); applyOrder(); renderLegend(); };
    const rg = li.querySelector('input[type=range]');
    rg.oninput = () => { L.layerOpacity = +rg.value; li.querySelector('.ov').textContent = Math.round(L.layerOpacity * 100) + '%'; setOpacity(L); };
    const hd = li.querySelector('.hd'); hd.onmousedown = () => { li.draggable = true; }; li.ondragend = () => { li.draggable = false; };
    li.querySelector('.up').onclick = () => moveLayer(L.uid, -1);
    li.querySelector('.dn').onclick = () => moveLayer(L.uid, 1);
    li.querySelector('.zm').onclick = () => zoomToData(DATA[L.catId]);
    li.querySelector('.st').onclick = () => openStyle(L.uid);
    li.querySelector('.rm').onclick = () => removeLayer(L.uid);
    li.ondragstart = () => { dragUid = L.uid; };
    li.ondragover = e => { e.preventDefault(); li.classList.add('dragover'); };
    li.ondragleave = () => li.classList.remove('dragover');
    li.ondrop = e => {
      e.preventDefault(); li.classList.remove('dragover'); if (!dragUid || dragUid === L.uid) return;
      const from = state.layers.findIndex(l => l.uid === dragUid), to = state.layers.findIndex(l => l.uid === L.uid);
      const [m] = state.layers.splice(from, 1); state.layers.splice(to, 0, m); applyOrder(); renderLayerList(); renderLegend();
    };
    ul.appendChild(li);
  });
}
function moveLayer(uid, d) {
  const i = state.layers.findIndex(l => l.uid === uid), j = i + d; if (j < 0 || j >= state.layers.length) return;
  [state.layers[i], state.layers[j]] = [state.layers[j], state.layers[i]]; applyOrder(); renderLayerList(); renderLegend();
}
function bboxOf(gj) {
  let b = [180, 90, -180, -90];
  const walk = c => { if (typeof c[0] === 'number') { b[0] = Math.min(b[0], c[0]); b[1] = Math.min(b[1], c[1]); b[2] = Math.max(b[2], c[0]); b[3] = Math.max(b[3], c[1]); } else c.forEach(walk); };
  (gj.features || [gj]).forEach(f => f.geometry && walk(f.geometry.coordinates)); return b;
}
function zoomToData(gj) { if (!gj) return; const b = bboxOf(gj); map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 40, maxZoom: 15 }); }

/* ---------- 樣式面板 ---------- */
function openStyle(uid) { selUid = uid; renderLayerList(); renderStyle(); }
function closeStyle() { selUid = null; document.getElementById('stylePanel').hidden = true; renderLayerList(); }
function opts(arr, sel) { return arr.map(a => { const [v, t] = Array.isArray(a) ? a : [a, a]; return `<option value="${v}" ${v == sel ? 'selected' : ''}>${t}</option>`; }).join(''); }
function renderStyle() {
  const L = state.layers.find(l => l.uid === selUid); const P = document.getElementById('stylePanel');
  if (!L) { P.hidden = true; return; } P.hidden = false;
  const cat = catOf(L), s = L.style, lb = L.label, ft = L.filter, gj = DATA[L.catId];
  const allF = [...cat.textFields, ...cat.numFields];
  const modes = [['single', '單一符號'], ['graduated', '分級設色（數值）'], ['categorized', '類別設色'], ['bivariate', '雙變數交叉（兩個數值欄位）']].filter(m => (m[0] !== 'graduated' || cat.numFields.length) && (m[0] !== 'bivariate' || (cat.numFields.length >= 2 && L.type === 'fill')));
  let h = `<h3><span>${L.name}</span><button class="ib" id="stClose" title="關閉">✕</button></h3>
  <fieldset><legend>符號</legend>
   <div class="fr"><span>模式</span><select id="stMode">${opts(modes, s.mode)}</select></div>`;
  if (s.mode === 'single') h += `<div class="fr"><span>顏色</span><input type="color" id="stColor" value="${s.color}"></div>`;
  if (s.mode === 'graduated') {
    h += `<div class="fr"><span>欄位</span><select id="stField">${opts(cat.numFields, s.field)}</select></div>
    <div class="fr"><span>分級方法</span><select id="stMethod">${opts([['quantile', '分位數（等數量）'], ['equal', '等距'], ['jenks', '自然斷點']], s.method)}</select></div>
    <div class="fr"><span>級數</span><input type="number" id="stClasses" min="2" max="9" value="${s.classes}"></div>
    <div class="fr"><span>色帶</span><select id="stRamp">${opts(Object.keys(RAMPS), s.ramp)}</select><label><input type="checkbox" id="stRev" ${s.reverse ? 'checked' : ''}>反轉</label></div>
    <div class="fr"><span></span><div class="ramp">${sampleRamp(s.ramp, 7, s.reverse).map(c => `<i style="background:${c}"></i>`).join('')}</div></div>
    <ul class="classes">${(s.colors || []).map((c, i) => `<li><input type="color" data-ci="${i}" value="${c}"><span>${classLabel(s, i)}</span></li>`).join('')}</ul>
    <div class="btnrow"><button class="sbtn" id="stReclass">重新分級</button></div>`;
  }
  if (s.mode === 'bivariate') {
    h += `<div class="fr"><span>橫軸（X）</span><select id="bvX">${opts(cat.numFields, s.bx)}</select></div>
    <div class="fr"><span>縱軸（Y）</span><select id="bvY">${opts(cat.numFields, s.by)}</select></div>
    <div class="fr"><span></span>${bivGridHTML(s)}</div>
    <p class="hint">兩個欄位各依三分位分成低、中、高，交叉成 9 色。右上角（深色）代表兩者皆高，可用來找「交通弱勢 × 碳排」都高的地區。</p>`;
  }
  if (s.mode === 'categorized') {
    h += `<div class="fr"><span>欄位</span><select id="stField">${opts(allF, s.field)}</select></div>
    <ul class="classes">${(s.cats || []).map((c, i) => `<li><input type="color" data-ki="${i}" value="${c.color}"><span>${c.value}</span></li>`).join('')}</ul>
    <p class="hint">最多顯示 15 類，其餘以灰色呈現。</p>`;
  }
  if (L.type === 'fill') h += `<div class="fr"><span>填色不透明</span><input type="range" id="stOpacity" min="0" max="1" step="0.05" value="${s.opacity}"></div>
    <div class="fr"><span>外框顏色</span><input type="color" id="stOutline" value="${s.outline}"><span>粗細</span><input type="number" id="stOW" min="0" max="5" step="0.1" value="${s.outlineWidth}"></div>`;
  if (L.type === 'line') h += `<div class="fr"><span>線寬</span><input type="number" id="stWidth" min="0.2" max="10" step="0.2" value="${s.width}"></div>
    <div class="fr"><span>虛線</span><input type="checkbox" id="stDash" ${s.dash ? 'checked' : ''}></div>`;
  if (L.type === 'circle') h += `<div class="fr"><span>點大小</span><input type="number" id="stRadius" min="1" max="20" step="0.5" value="${s.radius}"></div>
    <div class="fr"><span>外框顏色</span><input type="color" id="stStroke" value="${s.stroke}"><span>粗細</span><input type="number" id="stSW" min="0" max="5" step="0.1" value="${s.strokeWidth}"></div>`;
  h += `</fieldset>
  <fieldset><legend>標籤</legend>
   <div class="fr"><span>顯示標籤</span><input type="checkbox" id="lbOn" ${lb.on ? 'checked' : ''}></div>
   <div class="fr"><span>欄位</span><select id="lbField">${opts(allF, lb.field)}</select></div>
   <div class="fr"><span>字級</span><input type="number" id="lbSize" min="8" max="36" value="${lb.size}"><span>最小縮放</span><input type="number" id="lbMin" min="0" max="18" value="${lb.minzoom}"></div>
   <div class="fr"><span>文字顏色</span><input type="color" id="lbColor" value="${lb.color}"><span>外暈</span><input type="color" id="lbHalo" value="${lb.halo}"></div>
  </fieldset>
  <fieldset><legend>篩選</legend>
   <div class="fr"><span>欄位</span><select id="ftField"><option value="">（不篩選）</option>${opts(allF, ft.field)}</select></div>
   <div class="fr"><span>條件</span><select id="ftOp">${opts([['==', '等於'], ['!=', '不等於'], ['contains', '包含文字'], ['>', '大於'], ['>=', '大於等於'], ['<', '小於'], ['<=', '小於等於']], ft.op)}</select></div>
   <div class="fr"><span>值</span><input type="text" id="ftVal" value="${ft.value}" list="ftList"><datalist id="ftList"></datalist></div>
   <div class="btnrow"><button class="sbtn primary" id="ftApply">套用篩選</button><button class="sbtn" id="ftClear">清除</button></div>
  </fieldset>
  <fieldset><legend>圖層資訊</legend><div class="hint">資料來源：${cat.source}<br>資料時間：${cat.year}<br>筆數：${gj.features.length.toLocaleString()}</div>
   <div class="fr"><span>圖層名稱</span><input type="text" id="stName" value="${L.name}"></div></fieldset>`;
  P.innerHTML = h;
  const $ = id => P.querySelector('#' + id);
  const redraw = () => { buildMapLayers(L); applyOrder(); renderLegend(); };
  $('stClose').onclick = closeStyle;
  $('stMode').onchange = e => { s.mode = e.target.value; s.field = s.mode === 'graduated' ? (cat.numFields.includes(s.field) ? s.field : cat.numFields[0]) : s.field; prepareStyle(L, gj, true); redraw(); renderStyle(); };
  if ($('stColor')) $('stColor').oninput = e => { s.color = e.target.value; redraw(); };
  if ($('bvX')) $('bvX').onchange = e => { s.bx = e.target.value; prepareStyle(L, gj, true); redraw(); renderStyle(); };
  if ($('bvY')) $('bvY').onchange = e => { s.by = e.target.value; prepareStyle(L, gj, true); redraw(); renderStyle(); };
  if ($('stField')) $('stField').onchange = e => { s.field = e.target.value; prepareStyle(L, gj, true); redraw(); renderStyle(); };
  const reclass = () => { s.breaks = computeBreaks(numValues(gj, s.field), s.classes, s.method); s.colors = sampleRamp(s.ramp, s.breaks.length + 1, s.reverse); redraw(); renderStyle(); };
  if ($('stMethod')) $('stMethod').onchange = e => { s.method = e.target.value; reclass(); };
  if ($('stClasses')) $('stClasses').onchange = e => { s.classes = Math.max(2, Math.min(9, +e.target.value)); reclass(); };
  if ($('stRamp')) $('stRamp').onchange = e => { s.ramp = e.target.value; reclass(); };
  if ($('stRev')) $('stRev').onchange = e => { s.reverse = e.target.checked; reclass(); };
  if ($('stReclass')) $('stReclass').onclick = reclass;
  P.querySelectorAll('[data-ci]').forEach(inp => inp.oninput = () => { s.colors[+inp.dataset.ci] = inp.value; redraw(); });
  P.querySelectorAll('[data-ki]').forEach(inp => inp.oninput = () => { s.cats[+inp.dataset.ki].color = inp.value; redraw(); });
  const bind = (id, fn) => { if ($(id)) $(id).oninput = e => { fn(e.target); redraw(); }; };
  bind('stOpacity', t => s.opacity = +t.value); bind('stOutline', t => s.outline = t.value); bind('stOW', t => s.outlineWidth = +t.value);
  bind('stWidth', t => s.width = +t.value); bind('stDash', t => s.dash = t.checked); bind('stRadius', t => s.radius = +t.value);
  bind('stStroke', t => s.stroke = t.value); bind('stSW', t => s.strokeWidth = +t.value);
  bind('lbOn', t => lb.on = t.checked); bind('lbField', t => lb.field = t.value); bind('lbSize', t => lb.size = +t.value);
  bind('lbMin', t => lb.minzoom = +t.value); bind('lbColor', t => lb.color = t.value); bind('lbHalo', t => lb.halo = t.value);
  $('lbField').onchange = e => { lb.field = e.target.value; lb.on = true; $('lbOn').checked = true; redraw(); };
  $('ftField').onchange = e => {
    const f = e.target.value; const vals = [...new Set(gj.features.slice(0, 5000).map(x => x.properties[f]).filter(v => v != null))].slice(0, 200);
    $('ftList').innerHTML = vals.map(v => `<option value="${v}">`).join('');
  };
  $('ftField').dispatchEvent(new Event('change'));
  $('ftApply').onclick = () => { ft.field = $('ftField').value; ft.op = $('ftOp').value; ft.value = $('ftVal').value; redraw(); };
  $('ftClear').onclick = () => { ft.field = ''; ft.value = ''; redraw(); renderStyle(); };
  $('stName').onchange = e => { L.name = e.target.value; renderLayerList(); renderLegend(); };
}
function classLabel(s, i) {
  const b = s.breaks; if (!b || !b.length) return '';
  if (i === 0) return `< ${fmt(b[0])}`;
  if (i === b.length) return `≥ ${fmt(b[b.length - 1])}`;
  return `${fmt(b[i - 1])} – ${fmt(b[i])}`;
}

/* ---------- 圖例 ---------- */
function visibleCats(L) {
  const ids = ['-fill', '-line', '-circle'].map(x => L.uid + x).filter(id => map.getLayer(id));
  const set = new Set(); map.queryRenderedFeatures({ layers: ids }).forEach(f => { if (!inFocus(f)) return; const v = f.properties[L.style.field]; set.add(v == null ? '(空白)' : String(v)); });
  return set;
}
function bivGridHTML(s) {
  let h = '<div class="bivw"><div class="bivy">' + s.by + ' →</div><div><table class="biv">';
  for (let y = 2; y >= 0; y--) { h += '<tr>'; for (let x = 0; x < 3; x++) h += `<td style="background:${BIV[y][x]}"></td>`; h += '</tr>'; }
  return h + `</table><div class="bivx">${s.bx} →</div></div></div>`;
}
function legendItems(L, inView) {
  const s = L.style, kind = L.type === 'fill' ? 'fill' : L.type === 'line' ? 'line' : 'pt';
  if (s.mode === 'bivariate' && s.bbx) return { title: `${L.name}（雙變數）`, kind, biv: s, rows: [{ color: '#fff', label: '' }] };
  if (s.mode === 'graduated' && s.colors) return { title: `${L.name}｜${s.field}`, kind, rows: s.colors.map((c, i) => ({ color: c, label: classLabel(s, i) })) };
  if (s.mode === 'categorized' && s.cats) { const vs = inView ? visibleCats(L) : null; return { title: `${L.name}｜${s.field}`, kind, rows: s.cats.filter(c => !vs || vs.has(c.value)).map(c => ({ color: c.color, label: c.label })) }; }
  return { title: '', kind, rows: [{ color: s.color, label: L.name }] };
}
function renderLegend() {
  const el = document.getElementById('legend');
  el.innerHTML = state.layers.filter(l => l.visible).map(L => {
    const g = legendItems(L, true); if (!g.rows.length) return '';
    if (g.biv) return `<h4>${g.title}</h4>` + bivGridHTML(g.biv) + `<div class="hint">X 三分位：${fmt(g.biv.bbx[0])}／${fmt(g.biv.bbx[1])}；Y：${fmt(g.biv.bby[0])}／${fmt(g.biv.bby[1])}</div>`;
    return (g.title ? `<h4>${g.title}</h4>` : '') + g.rows.map(r => `<div class="lg"><i class="sw ${g.kind === 'line' ? 'line' : g.kind === 'pt' ? 'pt' : ''}" style="${g.kind === 'line' ? 'border-color' : 'background'}:${r.color}"></i>${r.label}</div>`).join('');
  }).join('');
}

/* ---------- 點選查詢 ---------- */
map.on('click', e => {
  const ids = state.layers.filter(l => l.visible).flatMap(l => ['-circle', '-line', '-fill'].map(x => l.uid + x)).filter(id => map.getLayer(id));
  const box = [[e.point.x - 4, e.point.y - 4], [e.point.x + 4, e.point.y + 4]];
  const fs = map.queryRenderedFeatures(box, { layers: ids }).filter(inFocus); if (!fs.length) return;
  const f = fs[0], L = state.layers.find(l => f.layer.id.startsWith(l.uid + '-'));
  const rows = Object.entries(f.properties).map(([k, v]) => `<tr><td>${k}</td><td>${typeof v === 'number' ? fmt(v) : v}</td></tr>`).join('');
  new maplibregl.Popup({ maxWidth: '320px' }).setLngLat(e.lngLat).setHTML(`<div class="ptitle">${L ? L.name : ''}</div><table class="ptab">${rows}</table>`).addTo(map);
});
let lgT; map.on('moveend', () => { clearTimeout(lgT); lgT = setTimeout(renderLegend, 300); });
map.on('idle', () => { clearTimeout(lgT); lgT = setTimeout(renderLegend, 200); });
map.on('mousemove', e => {
  const ids = state.layers.filter(l => l.visible).flatMap(l => ['-circle', '-fill'].map(x => l.uid + x)).filter(id => map.getLayer(id));
  map.getCanvas().style.cursor = ids.length && map.queryRenderedFeatures(e.point, { layers: ids }).length ? 'pointer' : '';
});

/* ---------- 縮放至行政區／鄉鎮範圍模式 ---------- */
let TOWN = null;
async function initZoom() {
  TOWN = await loadData('town'); const cty = await loadData('county');
  const cs = document.getElementById('zoomCounty'), ts = document.getElementById('zoomTown'), fm = document.getElementById('focusMode');
  const order = ['臺北市', '新北市', '基隆市', '桃園市', '新竹市', '新竹縣', '苗栗縣', '臺中市', '彰化縣', '南投縣', '雲林縣', '嘉義市', '嘉義縣', '臺南市', '高雄市', '屏東縣', '宜蘭縣', '花蓮縣', '臺東縣', '澎湖縣', '金門縣', '連江縣'];
  const counties = [...new Set(TOWN.features.map(f => f.properties['縣市']))].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  cs.innerHTML = '<option value="">縮放至縣市…</option>' + counties.map(c => `<option>${c}</option>`).join('');
  cs.onchange = () => {
    state.focus.county = cs.value; state.focus.town = '';
    const fs = TOWN.features.filter(f => f.properties['縣市'] === cs.value);
    ts.innerHTML = '<option value="">鄉鎮市區…</option>' + fs.map(f => `<option>${f.properties['鄉鎮市區']}</option>`).join('');
    const c = cty.features.find(f => f.properties['縣市'] === cs.value);
    updateFocus(); if (c) zoomToData({ features: [c] }); else zoomToTaiwan();
  };
  ts.onchange = () => { state.focus.town = ts.value; updateFocus(true); };
  fm.onchange = () => { state.focus.mode = fm.value; updateFocus(true); };
  document.getElementById('maskOp').oninput = e => { state.focus.maskOpacity = +e.target.value; if (map.getLayer('focus-mask')) map.setPaintProperty('focus-mask', 'fill-opacity', state.focus.maskOpacity); };
  map.addSource('focus', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addSource('focusMask', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'focus-mask', type: 'fill', source: 'focusMask', paint: { 'fill-color': '#ffffff', 'fill-opacity': state.focus.maskOpacity } });
  map.addLayer({ id: 'focus-line', type: 'line', source: 'focus', paint: { 'line-color': '#c51b7d', 'line-width': 3 } });
}
function zoomToTaiwan() { map.fitBounds([[119.3, 21.85], [122.1, 25.35]], { padding: 20 }); }
function focusFeature() { const f = state.focus; return f.town ? TOWN.features.find(x => x.properties['縣市'] === f.county && x.properties['鄉鎮市區'] === f.town) : null; }
function updateFocus(zoom) {
  const f = focusFeature(), townMode = state.focus.mode === 'town' && f;
  map.getSource('focus').setData({ type: 'FeatureCollection', features: f ? [f] : [] });
  let mask = [];
  if (townMode) {
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    mask = [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[-179, -85], [179, -85], [179, 85], [-179, 85], [-179, -85]], ...polys.map(p => p[0])] } }];
  }
  map.getSource('focusMask').setData({ type: 'FeatureCollection', features: mask });
  document.getElementById('maskCtl').hidden = !townMode;
  if (state.focus.mode === 'town' && !f) document.getElementById('focusHint').hidden = false; else document.getElementById('focusHint').hidden = true;
  if (zoom && f) zoomToData({ features: [f] });
  applyOrder(); setTimeout(renderLegend, 600);
  renderTownCard(f);
}
async function renderTownCard(f) {
  const el = document.getElementById('townCard');
  if (!f) { el.hidden = true; return; }
  const key = p => p['縣市'] === f.properties['縣市'] && p['鄉鎮市區'] === f.properties['鄉鎮市區'];
  const [acc, cb] = await Promise.all([loadData('town_access'), loadData('carbon_town')]);
  const a = (acc.features.find(x => key(x.properties)) || {}).properties || {}, c = (cb.features.find(x => key(x.properties)) || {}).properties;
  const row = (k, v, u = '') => v == null || v === '' || (typeof v === 'number' && isNaN(v)) ? '' : `<tr><td>${k}</td><td>${typeof v === 'number' ? fmt(v) : v}${u}</td></tr>`;
  el.innerHTML = `<div class="ptitle">${f.properties['縣市']}${f.properties['鄉鎮市區']}　鄉鎮概況 <button class="ib" id="tcClose">✕</button></div><table class="ptab">
    ${row('人口（114/12）', a['人口_114年12月'], ' 人')}${row('65 歲以上比例', a['65歲以上比例'], '%')}
    ${row('站牌 500m 內人口比例', a['公運人口涵蓋率_500m'], '%')}${row('地形修正可達人口比例', a['公運人口涵蓋率_地形修正'], '%')}
    ${row('站牌 500m 外人口', a['站牌500m外人口'], ' 人')}${row('人口加權距最近站牌', a['人口加權距最近站牌m'], ' m')}
    ${row('交通脆弱度指數（試算）', a['交通脆弱度指數'])}${row('交通脆弱度分級', a['交通脆弱度分級'])}
    ${c ? row('基本移動碳排（粗估）', c['基本移動碳排_kgCO2e人月'], ' kgCO2e／人／月') + row('碳排分級', c['分級']) + row('至最近醫院', c['至最近醫院km'], ' km') + row('至最近車站／轉運站', c['至最近車站轉運站km'], ' km') : '<tr><td colspan="2" class="hint">基本移動碳排目前只有屏東、苗栗</td></tr>'}
  </table>`;
  el.hidden = false; el.querySelector('#tcClose').onclick = () => el.hidden = true;
}
function ptInRing(pt, ring) { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi)) c = !c; } return c; }
function ptInGeom(pt, g) { const ps = g.type === 'Polygon' ? [g.coordinates] : g.coordinates; return ps.some(p => ptInRing(pt, p[0]) && !p.slice(1).some(h => ptInRing(pt, h))); }
function repPoint(g) {
  if (g.type === 'Point') return g.coordinates;
  if (g.type === 'MultiPoint') return g.coordinates[0];
  const flat = []; const walk = c => { if (typeof c[0] === 'number') flat.push(c); else c.forEach(walk); }; walk(g.coordinates);
  if (/Line/.test(g.type)) return flat[Math.floor(flat.length / 2)];
  let x = 0, y = 0; flat.forEach(p => { x += p[0]; y += p[1]; }); return [x / flat.length, y / flat.length];
}
function inFocus(feat) { const f = focusFeature(); if (state.focus.mode !== 'town' || !f) return true; try { return ptInGeom(repPoint(feat.geometry), f.geometry); } catch (e) { return true; } }

/* ---------- 匯入圖層（GeoJSON／Shapefile zip） ---------- */
document.getElementById('btnImport').onclick = () => document.getElementById('fileImport').click();
document.getElementById('fileImport').onchange = async e => {
  const file = e.target.files[0]; if (!file) return; e.target.value = '';
  showLoading(true);
  try {
    let gj;
    if (file.name.toLowerCase().endsWith('.zip')) { gj = await shp(await file.arrayBuffer()); if (Array.isArray(gj)) gj = gj[0]; }
    else gj = JSON.parse(await file.text());
    if (!gj.features || !gj.features.length) throw new Error('檔案中沒有圖徵');
    const c0 = gj.features.find(f => f.geometry); const s = JSON.stringify(c0.geometry.coordinates).match(/-?\d+\.?\d*/g).slice(0, 2).map(Number);
    if (Math.abs(s[0]) > 180) throw new Error('座標看起來不是經緯度（WGS84）。若為 TWD97 Shapefile，請連同 .prj 一起壓縮成 zip 匯入。');
    const gt = c0.geometry.type; const type = /Polygon/.test(gt) ? 'fill' : /Line/.test(gt) ? 'line' : 'circle';
    const props = Object.keys(gj.features[0].properties || {});
    const numF = props.filter(k => gj.features.slice(0, 500).every(f => f.properties[k] == null || typeof f.properties[k] === 'number') && gj.features.some(f => typeof f.properties[k] === 'number'));
    const id = 'imp_' + Date.now();
    const cat = { id, name: file.name.replace(/\.(geojson|json|zip)$/i, ''), group: '匯入', type, source: '使用者匯入：' + file.name, year: '—', imported: true,
      style: numF.length && type === 'fill' ? { mode: 'graduated', field: numF[0], ramp: 'YlOrRd', classes: 5, method: 'quantile', opacity: 0.7, outline: '#ffffff', outlineWidth: 0.3 } : { mode: 'single' },
      numFields: numF, textFields: props.filter(k => !numF.includes(k)), count: gj.features.length };
    DATA[id] = gj; catById[id] = cat;
    const L = await addLayer(id, { importedCat: cat }); if (L) zoomToData(gj);
  } catch (err) { alert('匯入失敗：' + err.message); }
  finally { showLoading(false); }
};

/* ---------- 專案存檔／開啟 ---------- */
document.getElementById('btnSave').onclick = () => {
  const imported = state.layers.filter(l => catOf(l).imported);
  if (imported.length && !confirm('專案檔不包含「匯入」的圖層資料，開啟專案時需重新匯入。仍要儲存嗎？')) return;
  const proj = { app: 'webgis-lite', version: 1, savedAt: new Date().toISOString(), basemap: state.basemap, focus: state.focus, view: { center: map.getCenter().toArray(), zoom: map.getZoom(), bearing: map.getBearing() },
    layers: state.layers.filter(l => !catOf(l).imported).map(l => ({ catId: l.catId, name: l.name, visible: l.visible, layerOpacity: l.layerOpacity, style: l.style, label: l.label, filter: l.filter })) };
  download(new Blob([JSON.stringify(proj, null, 1)], { type: 'application/json' }), `圖台專案_${today()}.json`);
};
document.getElementById('btnLoad').onclick = () => document.getElementById('fileProject').click();
document.getElementById('fileProject').onchange = async e => {
  const file = e.target.files[0]; if (!file) return; e.target.value = '';
  try {
    const p = JSON.parse(await file.text());
    state.layers.slice().forEach(l => removeLayer(l.uid));
    document.getElementById('basemap').value = p.basemap; setBasemap(p.basemap);
    for (const s of p.layers.slice().reverse()) {
      if (!catById[s.catId]) continue;
      const L = defaultLayer(catById[s.catId]); Object.assign(L, s, { uid: L.uid, type: catById[s.catId].type, catId: s.catId });
      await addLayer(s.catId, { restore: L });
    }
    if (p.focus) { Object.assign(state.focus, p.focus); const cs = document.getElementById('zoomCounty'); cs.value = p.focus.county || ''; cs.dispatchEvent(new Event('change')); document.getElementById('zoomTown').value = p.focus.town || ''; document.getElementById('focusMode').value = p.focus.mode; document.getElementById('maskOp').value = p.focus.maskOpacity; state.focus.town = p.focus.town || ''; updateFocus(false); map.setPaintProperty('focus-mask', 'fill-opacity', p.focus.maskOpacity); }
    applyOrder(); renderLayerList(); renderLegend();
    map.jumpTo({ center: p.view.center, zoom: p.view.zoom, bearing: p.view.bearing || 0 });
  } catch (err) { alert('專案檔讀取失敗：' + err.message); }
};

/* ---------- 匯出圖檔 ---------- */
const dlg = document.getElementById('exportDlg');
document.getElementById('btnExport').onclick = () => {
  const srcs = [...new Set(state.layers.filter(l => l.visible).map(l => { const c = catOf(l); return `${c.source}（${c.year}）`; }))];
  const bm = state.basemap !== 'none' ? '底圖：' + BASEMAPS[state.basemap].attr : '';
  document.getElementById('exSrcText').value = ['資料來源：' + srcs.join('；'), bm].filter(Boolean).join('\n');
  dlg.hidden = false;
};
document.getElementById('exCancel').onclick = () => dlg.hidden = true;
document.getElementById('exGo').onclick = async () => {
  const btn = document.getElementById('exGo'); btn.disabled = true; btn.textContent = '產生中…';
  try { await exportImage(); dlg.hidden = true; } catch (e) { alert('匯出失敗：' + e.message + '\n（若使用線上底圖仍失敗，可改選「無底圖」再試。）'); }
  finally { btn.disabled = false; btn.textContent = '產生並下載'; }
};
function waitIdle(maxMs = 10000) { return new Promise(r => { let done = false; const fin = () => { if (!done) { done = true; setTimeout(r, 200); } }; map.once('idle', fin); map.triggerRepaint(); setTimeout(fin, maxMs); }); }
async function exportImage() {
  const k = +document.getElementById('exScaleF').value;
  const opt = { title: document.getElementById('exTitle').value, sub: document.getElementById('exSub').value, legend: document.getElementById('exLegend').checked,
    north: document.getElementById('exNorth').checked, scale: document.getElementById('exScale').checked, source: document.getElementById('exSource').checked,
    src: document.getElementById('exSrcText').value, lpos: document.getElementById('exLegendPos').value, fmt: document.getElementById('exFmt').value };
  const orig = map.getPixelRatio();
  map.setPixelRatio(k); map.triggerRepaint(); await waitIdle();
  const mc = map.getCanvas();
  const W = mc.width, H = mc.height, pad = 24 * k, head = (opt.title ? 40 : 0) * k + (opt.sub ? 24 : 0) * k + (opt.title || opt.sub ? 12 * k : 0);
  const srcLines = opt.source ? opt.src.split('\n').flatMap(t => wrapText(t, W / k - 48, 12)) : [];
  const foot = (opt.source ? srcLines.length * 16 + 10 : 0) * k + 18 * k;
  const c = document.createElement('canvas'); c.width = W + pad * 2; c.height = H + pad * 2 + head + foot;
  const g = c.getContext('2d'); const FONT = '"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  let y = pad;
  if (opt.title) { g.fillStyle = '#1d2a24'; g.font = `700 ${26 * k}px ${FONT}`; g.textBaseline = 'top'; g.fillText(opt.title, pad, y); y += 40 * k; }
  if (opt.sub) { g.fillStyle = '#5b6660'; g.font = `${15 * k}px ${FONT}`; g.textBaseline = 'top'; g.fillText(opt.sub, pad, y); y += 24 * k; }
  if (opt.title || opt.sub) y += 12 * k;
  const mx = pad, my = y;
  g.drawImage(mc, mx, my); g.strokeStyle = '#9aa39e'; g.lineWidth = 1 * k; g.strokeRect(mx, my, W, H);
  map.setPixelRatio(orig);
  if (opt.north) drawNorth(g, mx + W - 46 * k, my + 16 * k, k, FONT);
  if (opt.scale) drawScale(g, mx + 16 * k, my + H - 30 * k, k, FONT);
  if (opt.legend) drawLegend(g, mx, my, W, H, k, FONT, opt.lpos);
  let fy = my + H + 12 * k; g.fillStyle = '#5b6660'; g.font = `${12 * k}px ${FONT}`; g.textBaseline = 'top';
  srcLines.forEach(t => { g.fillText(t, pad, fy); fy += 16 * k; });
  g.fillStyle = '#8a948f'; g.font = `${11 * k}px ${FONT}`; g.fillText(`製圖日期：${today('/')}｜地方移動與淨零 WebGIS 圖台`, pad, c.height - pad / 2 - 14 * k);
  const blob = await new Promise(r => c.toBlob(r, 'image/' + opt.fmt, 0.92));
  if (!blob) throw new Error('瀏覽器無法輸出圖檔（可能是線上底圖不允許跨網域讀取）');
  download(blob, `${(opt.title || '地圖').replace(/[\\/:*?"<>|]/g, '_')}_${today()}.${opt.fmt === 'jpeg' ? 'jpg' : 'png'}`);
}
function wrapText(t, maxW, size) {
  const g = document.createElement('canvas').getContext('2d'); g.font = `${size}px sans-serif`;
  const out = []; let line = '';
  for (const ch of t) { if (g.measureText(line + ch).width > maxW) { out.push(line); line = ch; } else line += ch; }
  if (line) out.push(line); return out;
}
function drawNorth(g, x, y, k, F) {
  g.save(); g.translate(x + 15 * k, y); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(0, 22 * k, 20 * k, 0, Math.PI * 2); g.fill();
  g.rotate(-map.getBearing() * Math.PI / 180);
  g.beginPath(); g.moveTo(0, 6 * k); g.lineTo(8 * k, 34 * k); g.lineTo(0, 28 * k); g.closePath(); g.fillStyle = '#222'; g.fill();
  g.beginPath(); g.moveTo(0, 6 * k); g.lineTo(-8 * k, 34 * k); g.lineTo(0, 28 * k); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#222'; g.lineWidth = 1 * k; g.stroke();
  g.rotate(map.getBearing() * Math.PI / 180);
  g.fillStyle = '#222'; g.font = `700 ${11 * k}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText('N', 0, 6 * k); g.restore();
}
function drawScale(g, x, y, k, F) {
  const lat = map.getCenter().lat, mpp = 40075016.686 * Math.cos(lat * Math.PI / 180) / (512 * Math.pow(2, map.getZoom())); // 每 CSS 像素公尺
  const target = 120 * mpp; const p = Math.pow(10, Math.floor(Math.log10(target))); const nice = [1, 2, 5, 10].map(m => m * p).filter(v => v <= target).pop() || p;
  const px = nice / mpp * k, label = nice >= 1000 ? `${nice / 1000} 公里` : `${nice} 公尺`;
  g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x - 6 * k, y - 18 * k, px + 12 * k + 60 * k, 30 * k);
  g.fillStyle = '#222'; g.fillRect(x, y, px / 2, 5 * k); g.fillStyle = '#fff'; g.fillRect(x + px / 2, y, px / 2, 5 * k);
  g.strokeStyle = '#222'; g.lineWidth = 1 * k; g.strokeRect(x, y, px, 5 * k);
  g.fillStyle = '#222'; g.font = `${11 * k}px ${F}`; g.textBaseline = 'bottom'; g.textAlign = 'left'; g.fillText('0', x - 3 * k, y - 2 * k); g.fillText(label, x + px - 4 * k, y - 2 * k);
}
function drawLegend(g, mx, my, W, H, k, F, pos) {
  const groups = state.layers.filter(l => l.visible).map(l => legendItems(l, true)).filter(g => g.rows.length); if (!groups.length) return;
  g.font = `${12 * k}px ${F}`;
  const lines = []; groups.forEach(gr => { if (gr.title) lines.push({ t: gr.title, h: true }); if (gr.biv) { lines.push({ biv: gr.biv }, { sp: 1 }, { sp: 1 }, { sp: 1 }); return; } gr.rows.forEach(r => lines.push({ ...r, kind: gr.kind })); });
  const lh = 18 * k, bw = Math.min(W * 0.45, Math.max(160 * k, ...lines.map(l => { if (l.biv || l.sp) return 0; g.font = `${l.h ? 700 : 400} ${12 * k}px ${F}`; return g.measureText(l.h ? l.t : l.label).width + (l.h ? 0 : 26 * k); })) + 20 * k);
  const bh = Math.min(H - 20 * k, lines.length * lh + 30 * k);
  const bx = pos.endsWith('l') ? mx + 12 * k : mx + W - bw - 12 * k, by = pos.startsWith('t') ? my + 12 * k : my + H - bh - (pos === 'bl' ? 44 : 12) * k;
  g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = '#c9cfcb'; g.lineWidth = 1 * k; g.fillRect(bx, by, bw, bh); g.strokeRect(bx, by, bw, bh);
  g.fillStyle = '#1d2a24'; g.font = `700 ${13 * k}px ${F}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('圖例', bx + 10 * k, by + 14 * k);
  let yy = by + 32 * k;
  for (const l of lines) {
    if (yy > by + bh - 6 * k) break;
    if (l.sp) { yy += lh; continue; }
    if (l.biv) {
      const c = 16 * k, x0 = bx + 44 * k, y0 = yy - 8 * k;
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { g.fillStyle = BIV[2 - y][x]; g.fillRect(x0 + x * c, y0 + y * c, c, c); }
      g.fillStyle = '#333'; g.font = `${10 * k}px ${F}`; g.fillText(clip(g, l.biv.bx + ' →', bw - 50 * k), x0, y0 + 3 * c + 9 * k);
      g.save(); g.translate(x0 - 6 * k, y0 + 3 * c); g.rotate(-Math.PI / 2); g.fillText(clip(g, l.biv.by + ' →', 3 * c + 20 * k), 0, 0); g.restore();
      yy += lh; continue;
    }
    if (l.h) { g.font = `700 ${12 * k}px ${F}`; g.fillStyle = '#1d2a24'; g.fillText(clip(g, l.t, bw - 20 * k), bx + 10 * k, yy); }
    else {
      const sx = bx + 10 * k;
      g.fillStyle = l.color; g.strokeStyle = 'rgba(0,0,0,.35)';
      if (l.kind === 'line') { g.fillRect(sx, yy - 1.5 * k, 16 * k, 3 * k); }
      else if (l.kind === 'pt') { g.beginPath(); g.arc(sx + 8 * k, yy, 5 * k, 0, Math.PI * 2); g.fill(); g.stroke(); }
      else { g.fillRect(sx, yy - 6 * k, 16 * k, 12 * k); g.strokeRect(sx, yy - 6 * k, 16 * k, 12 * k); }
      g.fillStyle = '#333'; g.font = `${12 * k}px ${F}`; g.fillText(clip(g, l.label, bw - 46 * k), sx + 24 * k, yy);
    }
    yy += lh;
  }
}
function clip(g, t, w) { t = String(t); if (g.measureText(t).width <= w) return t; while (t.length > 1 && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }

/* ---------- 工具 ---------- */
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
function today(sep = '') { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join(sep); }
let loadCnt = 0; function showLoading(on) { loadCnt += on ? 1 : -1; document.getElementById('loading').hidden = loadCnt <= 0; }

/* ---------- 啟動 ---------- */
document.getElementById('basemap').onchange = e => setBasemap(e.target.value);
map.on('load', async () => {
  setBasemap('emap');
  renderCatalog();
  await initZoom();
  await addLayer('village');
  await addLayer('town');
  await addLayer('county');
  window.__ready = true;
});
window.__gis = { state, map, addLayer, removeLayer, openStyle, exportImage, DATA };
})();
