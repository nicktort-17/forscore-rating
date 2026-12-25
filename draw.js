// Карандаш и акварель клипов на обычном Canvas: блоки, буквы из блоков, предметы, штриховка.
const INK = '#2b2724';
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const H = (a, b = 0, c = 0) => { // постоянная «случайность» от 0 до 1
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const shade = (hex, k) => { // k<0 темнее, k>0 светлее
  const n = parseInt(hex.slice(1), 16), t = k < 0 ? 0 : 255, a = Math.abs(k);
  return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (t - v) * a).toString(16).padStart(2, '0')).join('');
};

// Холст под размер элемента и плотность экрана
const fit = (cv) => {
  const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  const c = cv.getContext('2d');
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
  return [c, w, h];
};

// Двойная карандашная линия, как контур в клипах
const line = (c, x0, y0, x1, y1, w = 1.6, s = 1, col = INK, a = 1) => {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(1, Math.round(len / 26)), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
  c.strokeStyle = col; c.lineCap = c.lineJoin = 'round';
  for (let p = 0; p < 2; p++) {
    c.globalAlpha = (p ? 0.38 : 0.9) * a; c.lineWidth = p ? w * 0.6 : w; c.beginPath();
    for (let i = 0; i <= n; i++) {
      const j = (H(i + p * 31, s * 7 + (x0 | 0), (y0 | 0) + p) - 0.5) * Math.min(2, len / 14) + p * 0.9, t = i / n;
      c[i ? 'lineTo' : 'moveTo'](x0 + (x1 - x0) * t + nx * j, y0 + (y1 - y0) * t + ny * j);
    }
    c.stroke();
  }
  c.globalAlpha = 1;
};
const box = (c, x, y, w, h, lw = 1.6, s = 1, col = INK, a = 1) => {
  line(c, x, y, x + w, y, lw, s, col, a); line(c, x + w, y, x + w, y + h, lw, s + 1, col, a);
  line(c, x + w, y + h, x, y + h, lw, s + 2, col, a); line(c, x, y + h, x, y, lw, s + 3, col, a);
};

// Заливка с акварельными пятнами и штриховкой
const wash = (c, x, y, w, h, col, s = 1, hatch = 0.07) => {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = col; c.fillRect(x, y, w, h);
  const n = Math.ceil(w * h / 26000) + 4;
  for (let i = 0; i < n; i++) {
    const r = 60 + H(i, s, 1) * 130, cx = x + H(i, s, 2) * w, cy = y + H(i, s, 3) * h, g = c.createRadialGradient(cx, cy, 0, cx, cy, r);
    const k = i % 2 ? '255,255,255' : '20,10,10';
    g.addColorStop(0, `rgba(${k},.07)`); g.addColorStop(0.75, `rgba(${k},.045)`); g.addColorStop(1, `rgba(${k},0)`);
    c.fillStyle = g; c.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  c.strokeStyle = INK; c.globalAlpha = hatch; c.lineWidth = 1.1; c.beginPath();
  for (let i = -h; i < w; i += 9.5) { c.moveTo(x + i, y + h); c.lineTo(x + i + h * 0.85, y); }
  c.stroke(); c.restore();
};

// ---------- материалы блоков ----------
const pick = (p) => (u, v, s) => p[Math.floor(H(u, v, s) * p.length)];
const TNT_ROWS = ['11101010111', '01001110010', '01001110010', '01001010010', '01001010010'];
const tnt = (white) => (u, v) => {
  const band = v > 4 && v < 11; let col = band ? '#efe8da' : (u % 4 === 3 ? '#a3261a' : '#c8311f');
  if (band && u > 2 && u < 14 && v > 4 && v < 10 && TNT_ROWS[v - 5]?.[u - 3] === '1') col = '#1c1a1a';
  return white ? shade(col, col === '#1c1a1a' ? 0.45 : 0.6) : col;
};
const MAT = {
  foam: { p: ['#45414f', '#3c3946', '#4b4756'], n: 2, crack: 1 },
  dirt: { p: ['#8a5c3a', '#7c5133', '#966846', '#845838'] },
  grass: { f: (u, v, s) => v < 2 + (H(u, s) > 0.5) ? pick(['#7fb23f', '#8cc24a', '#74a538'])(u, v, s) : pick(['#8a5c3a', '#7c5133', '#966846'])(u, v, s) },
  green: { p: ['#7fb23f', '#8cc24a', '#74a538', '#86ba45'] },
  rack: { p: ['#7c2d2c', '#6d2426', '#8a3734'], n: 4, crack: 1 },
  glow: { p: ['#ffd25a', '#ffe48a', '#f6bd42'], n: 4, h: 0.05 },
  ice: { p: ['#a9c3f5', '#9ab6f0', '#bcd2fb'], n: 4, h: 0.1 },
  tnt: { f: tnt(false), n: 16 }, tntw: { f: tnt(true), n: 16 },
  tnttop: { f: (u, v) => { const r = Math.max(Math.abs(u - 7.5), Math.abs(v - 7.5)); return r < 2.6 ? '#3a3634' : r < 3.6 ? '#d9d3c6' : '#c8311f'; }, n: 16 },
  tnttopw: { f: (u, v) => Math.max(Math.abs(u - 7.5), Math.abs(v - 7.5)) < 2.6 ? '#8f8a86' : '#f0c4ba', n: 16 },
  sand: { p: ['#e2cf9a', '#d9c38a', '#ead9a9'] },
  sandstone: { f: (u, v, s) => v === 0 || v === 5 ? '#cdb578' : pick(['#e2cf9a', '#dcc78f', '#ead9a9'])(u, v, s) },
  terra: { p: ['#c7652f', '#bb5a28', '#d27440'], n: 4 },
  copper: { p: ['#c06a45', '#ad5a3b', '#cf7c55'], n: 4 },
  patina: { p: ['#4f9c86', '#448a77', '#5cab95'], n: 4 },
  deep: { p: ['#454552', '#3b3b47', '#50505e'], n: 4 },
  cobble: { p: ['#8a8a8c', '#727277', '#9d9d9e', '#626268'], h: 0.16 },
  stone: { p: ['#a2a2a4', '#969698', '#adadaf'], n: 4 },
  smoke: { p: ['#f1ede6', '#e2ddd5', '#fffaf2'], n: 4 },
  lava: { p: ['#ff8a1f', '#ffb53a', '#ee6a1c', '#ff9a2a'], n: 4, h: 0.05 },
  quartz: { p: ['#ecebe6', '#dedcd6', '#f6f5f1'], n: 4 },
  slime: { f: (u, v) => Math.min(u, v, 7 - u, 7 - v) < 1 ? '#6cc04c' : Math.min(u, v, 7 - u, 7 - v) < 2 ? '#8fdc6c' : '#5aa93e' },
  piston: { f: (u, v) => v < 2 ? '#b98f58' : (u + v) % 5 === 0 ? '#75757a' : '#8d8d92' },
  observer: { f: (u, v) => v > 2 && v < 5 && (u === 1 || u === 2 || u === 5 || u === 6) ? '#33333a' : '#7d7d83' },
  navy: { p: ['#2f3e86', '#293675', '#384a98'], n: 4 },
  cyan: { p: ['#5ff2ea', '#8ffaf3', '#49dcd5'], n: 4, h: 0 },
  neon: { p: ['#ff6a4a', '#ff8560', '#f2553a'], n: 4, h: 0 },
  paper: { p: ['#f6f3ea', '#efebe1', '#fbf9f3'], n: 4, h: 0.3, cross: 1 },
  plaid: { f: (u, v) => { const a = u >> 1 & 1, b = v >> 1 & 1; return a && b ? '#2f1c1e' : a || b ? '#8e1f21' : '#d0322c'; } },
  ore: { f: (u, v, s) => H(u, v, s + 9) > 0.86 ? '#5fe6dc' : pick(['#454552', '#3b3b47', '#50505e'])(u, v, s) },
  leaf: { p: ['#4e8a3a', '#5b9a42', '#447c33', '#69a94d'] },
  wall: { n: 16, h: 0.08, f: (u, v, s) => (v + Math.floor(Math.abs(u % 8 - 3.5))) % 8 < 2 ? '#8f6f1c' : pick(['#c29d33', '#b8932c', '#caa63c'])(u >> 2, v >> 2, s) }, // обои Закулисья
  lamp: { p: ['#fff7d9', '#fffdf0', '#fbeebc'], n: 4, h: 0 },
  carpet: { p: ['#8a6d25', '#7b601e', '#96782c'] },
  portal: { p: ['#8a3df0', '#a35bff', '#7527d8', '#b985ff'], n: 4 },
};
const tiles = new Map();
const tile = (m, s) => {
  const v = s & 3, k = m + v; if (tiles.has(k)) return tiles.get(k);
  const M = m[0] === '#' ? { p: [m, shade(m, -0.09), shade(m, 0.1)], n: 4 } : MAT[m], n = M.n || 8, f = M.f || pick(M.p), q = 64 / n;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { c.fillStyle = f(x, y, v); c.fillRect(x * q, y * q, q + 0.5, q + 0.5); }
  c.strokeStyle = INK; c.lineWidth = 1.6; c.globalAlpha = M.h ?? 0.13; c.beginPath();
  for (let i = -64; i < 64; i += 11) { c.moveTo(i, 64); c.lineTo(i + 56, 0); if (M.cross) { c.moveTo(i, 0); c.lineTo(i + 56, 64); } }
  c.stroke();
  if (M.crack) { c.globalAlpha = 0.45; c.lineWidth = 1.8; c.beginPath(); const a = 18 + v * 8; c.moveTo(a, 0); c.lineTo(a + 9, 24); c.lineTo(0, 40); c.moveTo(a + 9, 24); c.lineTo(44, 36); c.lineTo(64, 26); c.moveTo(44, 36); c.lineTo(38, 64); c.stroke(); }
  tiles.set(k, cv); return cv;
};
const block = (c, x, y, w, h, m, s = 0, lw = 1.5) => {
  c.drawImage(tile(m, Math.floor(H(s, 5) * 4)), x, y, w, h);
  if (lw) box(c, x, y, w, h, lw, s);
};
// Грань в косой проекции: начало, вектор u, вектор v
const face = (c, ox, oy, ux, uy, vx, vy, m, s, dark = 0, lw = 1.4) => {
  c.save(); c.transform(ux / 64, uy / 64, vx / 64, vy / 64, ox, oy); c.drawImage(tile(m, s), 0, 0);
  if (dark) { c.fillStyle = dark > 0 ? `rgba(20,14,24,${dark})` : `rgba(255,255,255,${-dark})`; c.fillRect(0, 0, 64, 64); } c.restore();
  if (lw) { line(c, ox, oy, ox + ux, oy + uy, lw, s); line(c, ox + ux, oy + uy, ox + ux + vx, oy + uy + vy, lw, s + 1); line(c, ox + ux + vx, oy + uy + vy, ox + vx, oy + vy, lw, s + 2); line(c, ox + vx, oy + vy, ox, oy, lw, s + 3); }
};
const TOP = { grass: 'green', tnt: 'tnttop', tntw: 'tnttopw' };
const cube = (c, x, y, z, m, s = 0, lw = 1.5) => { // куб, видны верх и два бока
  const a = z * 0.5, b = z * 0.25, h = z * 0.56, py = y - b - h / 2;
  face(c, x - a, py + b, a, b, 0, h, m, s, 0.06, lw); face(c, x, py + 2 * b, a, -b, 0, h, m, s, 0.3, lw); face(c, x - a, py + b, a, -b, a, b, TOP[m] || m, s, TOP[m] ? 0 : -0.14, lw);
};

// ---------- буквы и цифры из блоков, как надпись КЕАФОРД в клипе ----------
const FONT = {
  А: '01110/10001/10001/11111/10001/10001/10001', Б: '11111/10000/10000/11110/10001/10001/11110', В: '11110/10001/10001/11110/10001/10001/11110',
  Д: '0011110/0010010/0010010/0010010/0100010/1111111/1000001', Е: '11111/10000/10000/11110/10000/10000/11111', Ж: '1001001/1001001/0101010/0011100/0101010/1001001/1001001',
  З: '01110/10001/00001/00110/00001/10001/01110', И: '10001/10001/10011/10101/11001/10001/10001', Й: '01110/00000/10001/10011/10101/11001/10001/10001',
  К: '10001/10010/10100/11000/10100/10010/10001', Л: '00111/01001/01001/01001/01001/01001/10001', М: '10001/11011/10101/10101/10001/10001/10001', Н: '10001/10001/10001/11111/10001/10001/10001',
  О: '01110/10001/10001/10001/10001/10001/01110', П: '11111/10001/10001/10001/10001/10001/10001', Р: '11110/10001/10001/11110/10000/10000/10000', Т: '11111/00100/00100/00100/00100/00100/00100',
  У: '10001/10001/10001/01111/00001/10001/01110', Ф: '0111110/1001001/1001001/1001001/0111110/0001000/0001000', Х: '10001/10001/01010/00100/01010/10001/10001', Ц: '100010/100010/100010/100010/100010/111111/000001',
  Ы: '1000001/1000001/1000001/1111001/1000101/1000101/1111001', Ю: '1001110/1010001/1010001/1110001/1010001/1010001/1001110', Я: '01111/10001/10001/01111/00101/01001/10001', '-': '000/000/000/111/000/000/000', ' ': '000/000/000/000/000/000/000',
  T: '11111/00100/00100/00100/00100/00100/00100', H: '10001/10001/10001/11111/10001/10001/10001', E: '11111/10000/10000/11110/10000/10000/11111', S: '01111/10000/10000/01110/00001/00001/11110', O: '01110/10001/10001/10001/10001/10001/01110',
  L: '10000/10000/10000/10000/10000/10000/11111', P: '11110/10001/10001/11110/10000/10000/10000', I: '111/010/010/010/010/010/111', N: '10001/11001/10101/10011/10001/10001/10001', G: '01111/10000/10000/10011/10001/10001/01111', K: '10001/10010/10100/11000/10100/10010/10001', A: '01110/10001/10001/11111/10001/10001/10001',
  R: '11110/10001/10001/11110/10100/10010/10001', Y: '10001/10001/01010/00100/00100/00100/00100', F: '11111/10000/10000/11110/10000/10000/10000', C: '01111/10000/10000/10000/10000/10000/01111',
  0: '01110/10001/10001/10001/10001/10001/01110', 1: '0010/0110/0010/0010/0010/0010/0111', 2: '01110/10001/00001/00110/01000/10000/11111', 3: '11110/00001/00001/01110/00001/00001/11110', 4: '10010/10010/10010/11111/00010/00010/00010',
  5: '11111/10000/11110/00001/00001/10001/01110', 6: '01110/10000/10000/11110/10001/10001/01110', 7: '11111/00001/00010/00100/00100/00100/00100', 8: '01110/10001/10001/01110/10001/10001/01110', 9: '01110/10001/10001/01111/00001/00001/01110',
};
const glyphs = (text) => [...text].map(ch => FONT[ch].split('/'));
const cols = (text) => glyphs(text).reduce((a, g) => a + g[0].length + 1, -1);
// mat(номер буквы, x, y) -> материал или null (блок выпал); hop(номер буквы) -> сдвиг вверх
const voxel = (c, text, x, y, q, mat, s = 0, hop = () => 0) => {
  const d = q * 0.5, lw = Math.min(1, q / 11), cells = []; let cx = 0;
  glyphs(text).forEach((g, gi) => {
    const up = g.length - 7, on = (u, v) => g[v]?.[u] === '1' && mat(gi, u, v - up);
    g.forEach((r, v) => [...r].forEach((b, u) => { const m = on(u, v); if (m) cells.push({ X: x + (cx + u) * q, Y: y + (v - up) * q - hop(gi), m, i: gi * 97 + v * 11 + u, r: !on(u + 1, v), t: !on(u, v - 1), l: !on(u - 1, v), b: !on(u, v + 1) }); }));
    cx += g[0].length + 1;
  });
  for (const k of cells) {
    if (k.r) face(c, k.X + q, k.Y, d, -d, 0, q, k.m, k.i & 3, 0.42, 0);
    if (k.t) face(c, k.X + d, k.Y - d, q, 0, -d, d, TOP[k.m] || k.m, k.i & 3, -0.16, 0);
    if (k.r) { line(c, k.X + q + d, k.Y - d, k.X + q + d, k.Y + q - d, 1.3 * lw, s); if (k.b) line(c, k.X + q, k.Y + q, k.X + q + d, k.Y + q - d, 1.3 * lw, s); if (k.t) line(c, k.X + q, k.Y, k.X + q + d, k.Y - d, 1.1 * lw, s); }
    if (k.t) { line(c, k.X + d, k.Y - d, k.X + q + d, k.Y - d, 1.3 * lw, s); if (k.l) line(c, k.X, k.Y, k.X + d, k.Y - d, 1.3 * lw, s); }
  }
  for (const k of cells) {
    c.drawImage(tile(k.m, k.i & 3), k.X, k.Y, q + 0.4, q + 0.4);
    line(c, k.X, k.Y, k.X + q, k.Y, (k.t ? 1.7 : 0.8) * lw, s + k.i, INK, k.t ? 1 : 0.4 * lw); line(c, k.X, k.Y, k.X, k.Y + q, (k.l ? 1.7 : 0.8) * lw, s + k.i, INK, k.l ? 1 : 0.4 * lw);
    if (k.b) line(c, k.X, k.Y + q, k.X + q, k.Y + q, 1.7 * lw, s + k.i); if (k.r) line(c, k.X + q, k.Y, k.X + q, k.Y + q, 1.7 * lw, s + k.i);
  }
};

// ---------- предметы ----------
const cache = new Map();
const pixels = (key, n, colorAt) => { // пиксельная картинка с карандашным контуром
  if (cache.has(key)) return cache.get(key);
  const q = 8, cv = document.createElement('canvas'); cv.width = cv.height = n * q + 8; const c = cv.getContext('2d'); c.translate(4, 4);
  const at = (x, y) => x < 0 || y < 0 || x >= n || y >= n ? null : colorAt(x, y);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = at(x, y); if (k) { c.fillStyle = k; c.fillRect(x * q, y * q, q + 0.5, q + 0.5); } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (at(x, y)) {
    if (!at(x - 1, y)) line(c, x * q, y * q, x * q, y * q + q, 3, x); if (!at(x + 1, y)) line(c, x * q + q, y * q, x * q + q, y * q + q, 3, x);
    if (!at(x, y - 1)) line(c, x * q, y * q, x * q + q, y * q, 3, y); if (!at(x, y + 1)) line(c, x * q, y * q + q, x * q + q, y * q + q, 3, y);
  }
  cache.set(key, cv); return cv;
};
const item = (name) => pixels('i' + name, 16, (x, y) => { const [t, p] = ITEMS[name], k = t[y * 16 + x]; return k === '.' ? null : p[k.charCodeAt(0) - 97]; });
const head = (name) => { const a = HEADS[name].split(' '); return pixels('h' + name, 8, (x, y) => '#' + a[y * 8 + x]); };
const HEN = ['...ww......', '..wwww.....', '..kwww.....', 'ooowww.....', 'ooowww..ww.', '.rrwwwwwwww', '.rrwwwggwww', '...wwwwgww.', '....wwwww..', '.....o.o...', '....oo.oo..'];
const hen = (step) => pixels('hen' + step, 11, (x, y) => { const k = HEN[y][x], F = { w: '#fbf8f0', g: '#d9d4c8', k: '#1f1c1c', o: '#e0a02c', r: '#cf3324' }; return y > 8 && step ? (HEN[y][x - 1] === 'o' ? '#e0a02c' : null) : F[k] || null; });
const put = (c, img, x, y, z, rot = 0) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.imageSmoothingEnabled = true; c.drawImage(img, -z / 2, -z / 2, z, z); c.restore(); };
