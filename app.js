// Расчёт, хранение, отрисовка и управление.
{
const $ = (id) => document.getElementById(id);
const CRIT = ['Рифмы / Образы', 'Структура / Ритмика', 'Реализация стиля', 'Индивидуальность / Харизма', 'Атмосфера / Вайб'];
const MULT = [1, 1.0675, 1.1349, 1.2024, 1.2699, 1.3373, 1.4048, 1.4723, 1.5397, 1.6072]; // множитель за вайб от 1 до 10
const NOMS = ['Без номинации', 'Лучший трек', 'Лучший текст', 'Лучший припев', 'Лучший бит', 'Лучший клип', 'Самый смешной', 'Самый душевный'];
const ALBUM = 'THE STORY OF FORSCORE', ARTIST = 'Chisto_kayfarik';
const HELP = [
  `<p>Оценка за текст учитывает особенности жанра или поджанра.</p><p>Лёгкая фоновая поп-музыка или электронная «долбёжка» для слэма могут получать максимум за довольно тривиальные конструкции. В текстоориентированном хип-хопе для высшего балла нужны изысканные рифмоконструкции с глубоким смыслом.</p>`,
  `<ul><li>Ритмика: качество «стихотворного ритма», мелодичность и эмоциональные контрасты куплетов, припевов, бриджей и других частей песни.</li><li>Структура: насколько части песни гармоничны между собой по всему хронометражу и образуют цельную конструкцию.</li></ul>`,
  `<ul><li>Работа исполнителя: качество вокала или речитатива, умение работать с выбранными мелодиями и тактами.</li><li>Работа звукорежиссёра и саунд-продюсера: саунд-дизайн, качество сведения песни и инструментала.</li></ul>`,
  `<ul><li>Индивидуальность: специфика тембра и выбранного стиля исполнения, насколько артист самобытен и узнаваем.</li><li>Харизма: насколько артист погрузил слушателя в эмоции. Ответ на вопрос «верю» или «не верю».</li></ul>`,
  `<p>Субъективное восприятие всех элементов песни: насколько артист передал эмоциональные краски и погрузил в атмосферу композиции.</p><p>Сумма четырёх базовых баллов умножается на 1,4, а затем на множитель вайба:</p><p class="mul">${MULT.map((m, i) => `<span><b>${i + 1}</b> ×${m.toFixed(4).replace('.', ',')}</span>`).join('')}</p>`,
];
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const score = (v) => Math.round((v[0] + v[1] + v[2] + v[3]) * 1.4 * MULT[v[4] - 1]);

// ---------- хранение ----------
const KEY = 'vv2-ocenka-v1';
const ALL = [...TRACKS, LOOP]; // десять треков альбома и секретная страница
const fresh = () => Object.fromEntries(ALL.map(t => [t.id, { v: [1, 1, 1, 1, 1], done: false, nom: 0 }]));
let data = fresh();
const load = (s) => { for (const t of ALL) { const r = s?.[t.id]; if (Array.isArray(r?.v) && r.v.length === 5) data[t.id] = { v: r.v.map(x => clamp(Math.round(+x) || 1, 1, 10)), done: !!r.done, nom: NOMS[r.nom] ? +r.nom : 0 }; } const used = new Set(); for (const t of TRACKS) { const r = data[t.id]; if (used.has(r.nom)) r.nom = 0; if (r.nom) used.add(r.nom); } }; // номинация достаётся одному треку, при повторе остаётся у первого
try { load(JSON.parse(localStorage.getItem(KEY))); } catch { /* хранилище недоступно: работаем без него */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* см. выше */ } };

// Найденные Альтеры: страницы, где по нему уже кликнули
const FKEY = 'vv2-alter-v1', HIDES = ['album', ...TRACKS.filter(t => t.alter).map(t => t.id)];
let found = new Set(), loops = 0;
const loadFound = (s) => { if (Array.isArray(s?.f)) { found = new Set(s.f.filter(x => HIDES.includes(x))); loops = +s.n || 0; } };
try { loadFound(JSON.parse(localStorage.getItem(FKEY))); } catch { /* см. выше */ }
const saveFound = () => { try { localStorage.setItem(FKEY, JSON.stringify({ f: [...found], n: loops })); } catch { /* см. выше */ } };
const open = () => found.size === HIDES.length, list = () => open() ? ALL : TRACKS;

// ---------- разметка ----------
const crit = (i) => `<div><div class="row"><label for="s${i}">${CRIT[i]}</label><button class="q" data-q="${i}" aria-label="Что оценивается: ${CRIT[i]}">?</button>${i === 4 ? '<small id="mul"></small>' : ''}<output for="s${i}" id="o${i}"></output></div><div class="sl"><canvas id="c${i}" aria-hidden="true"></canvas><input type="range" id="s${i}" min="1" max="10" step="1"></div></div>`;
$('base').innerHTML = [0, 1, 2, 3].map(crit).join(''); $('vibe').innerHTML = crit(4);
// Занятая номинация видна в списке вместе с треком, но выбрать её нельзя
const noms = () => { $('nom').innerHTML = NOMS.map((n, i) => { const o = i ? TRACKS.findIndex((t, j) => j !== cur && data[t.id].nom === i) : -1; return `<option value="${i}"${o < 0 ? '' : ' disabled'}>${n}${o < 0 ? '' : ` (у трека ${o + 1}. ${TRACKS[o].title.length > 24 ? 'Скит' : TRACKS[o].title})`}</option>`; }).join(''); $('nom').value = R.nom; };
const S = [0, 1, 2, 3, 4].map(i => $('s' + i));

let cur = -1, T = null, R = null, shown = 0, hopAt = -9, dirty = true;
const pos = [0, 0, 0, 0, 0], vel = [0, 0, 0, 0, 0];

const num = (t, i) => t.secret ? t.title : `${i + 1}. ${t.title}`;
const rail = () => {
  $('rail').innerHTML = `<button class="home" data-t="-1" aria-label="Весь альбом">Альбом</button>` + list().map((t, i) => `<button data-t="${i}" aria-label="${num(t, i)}" title="${num(t, i)}" aria-current="${i === cur}"><img src="img/p${t.img}.webp" alt=""><u>${t.secret ? '?' : i + 1}</u>${data[t.id].done ? `<b>${score(data[t.id].v)}</b>` : ''}</button>`).join('');
};
const album = () => {
  const ph = (t, i) => { const r = data[t.id]; return `<button class="ph" data-t="${i}"><img src="img/p${t.img}.webp" alt=""><span>${i + 1}. ${t.title}</span>${r.done ? `<em>${score(r.v)}</em>` : ''}${r.nom ? `<i>${NOMS[r.nom]}</i>` : ''}</button>`; };
  const done = TRACKS.filter(t => data[t.id].done), avg = done.length ? Math.round(done.reduce((a, t) => a + score(data[t.id].v), 0) / done.length) : 0;
  $('mark').hidden = !open();
  $('p1').innerHTML = `<div class="cell"><canvas id="logo" aria-hidden="true"></canvas><p class="by">${ARTIST}</p><p>Выбери фото, чтобы оценить трек.</p></div>` + TRACKS.slice(0, 5).map((t, i) => ph(t, i)).join('');
  $('p2').innerHTML = TRACKS.slice(5).map((t, i) => ph(t, i + 5)).join('') + `<div class="cell" id="sum">${done.length ? `<strong>${avg} <small>/ 90</small></strong><p style="margin:0">Средний балл, ${done.length}&nbsp;из&nbsp;10</p><div><button class="btn" id="copy">Скопировать</button><button class="btn" id="wipe">Сбросить</button></div>` : '<p style="margin:0">Здесь появится средний балл альбома.</p>'}</div>`;
};

// ---------- рамка и карточки ----------
const paint = () => {
  if (!T) return;
  const [c, W, Hh] = fit($('pc')), b0 = parseFloat(getComputedStyle($('sheet')).paddingTop) * 0.62, nx = Math.round(W / b0), ny = Math.max(4, Math.round((Hh - 2 * b0) / b0)), bw = W / nx, bh = (Hh - 2 * bw) / ny;
  wash(c, bw * 0.5, bw * 0.5, W - bw, Hh - bw, T.css.panel, cur + 1);
  if (T.stripes) { const n = Math.round((Hh - bw) / 74), h = (Hh - bw) / n; for (let i = 0; i < n; i++) { wash(c, bw * 0.5, bw * 0.5 + i * h, W - bw, h, T.stripes[i % 2], i + 3); line(c, bw, bw * 0.5 + i * h, W - bw, bw * 0.5 + i * h, 1.8, i); } }
  if (T.dots) { c.fillStyle = T.dots; for (let y = 0; y < Hh; y += 11) for (let x = (y / 11 % 2) * 5.5; x < W; x += 11) { const r = 5.4 * clamp((x / W + y / Hh - 0.75) * 0.9); if (r > 0.5) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } } }
  const o = $('sheet').getBoundingClientRect();
  [[$('base'), T.card, 0], [$('vibe'), T.card2, 1]].forEach(([el, col, two]) => {
    const r = el.getBoundingClientRect(), x = r.left - o.left, y = r.top - o.top;
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x + 4, y + 6, r.width, r.height); wash(c, x, y, r.width, r.height, col, cur * 3 + two + 2, 0.09); T.cardArt?.(c, x, y, r.width, r.height, two);
    if (T.id === 'skit' && two) box(c, x + 7, y + 7, r.width - 14, r.height - 14, 2, 5, '#fff3df');
    box(c, x, y, r.width, r.height, 2.4, cur + two * 9);
  });
  const put1 = (side, i, x, y, w, h) => {
    const m = T.frame(i, side); if (!m) return; const j = T.loose && H(i, side, 12) > 0.8 ? 1 : 0, s = i * 7 + side * 131;
    c.save(); c.translate(x + w / 2, y + h / 2); if (j) { c.rotate((H(i, side, 13) - 0.5) * T.loose * 2.4); c.translate((H(i, 1) - 0.5) * 6, (H(i, 2) - 0.5) * 6); } block(c, -w / 2, -h / 2, w, h, m, s, 1.7); c.restore();
  };
  for (let i = 0; i < nx; i++) { put1(2, i, i * bw, Hh - bw, bw, bw); }
  for (let i = 0; i < ny; i++) { put1(3, i, 0, bw + i * bh, bw, bh); put1(1, i, W - bw, bw + i * bh, bw, bh); }
  for (let i = 0; i < nx; i++) {
    put1(0, i, i * bw, 0, bw, bw);
    if (T.drip && T.frame(i, 0) === 'lava') { const h = bw * (0.35 + H(i, 9) * 1.1), w = bw * 0.5; c.drawImage(tile('lava', i), i * bw + bw * 0.25, bw - 2, w, h); line(c, i * bw + bw * 0.25, bw, i * bw + bw * 0.25, bw + h, 1.6, i); line(c, i * bw + bw * 0.75, bw, i * bw + bw * 0.75, bw + h, 1.6, i + 1); line(c, i * bw + bw * 0.25, bw + h - 2, i * bw + bw * 0.75, bw + h - 2, 1.6, i + 2); }
  }
};
const FF = 'Neucha,"Segoe Print","Comic Sans MS",cursive';
const drawTitle = () => {
  const [c, w, h] = fit($('title'));
  if (!T.lines) { // табличка «В эфире» с названием скита
    const W = Math.min(w - 8, 760), lx = W < 340 ? 32 : 52, dx = W < 340 ? 21 : 30; wash(c, 3, 3, W, h - 8, '#d9362b', 2, 0.08); box(c, 3, 3, W, h - 8, 2.6, 3); box(c, 9, 9, W - 12, h - 20, 2, 4, '#fff3df');
    c.fillStyle = '#fff3df'; const rec = W < 340 ? 5 : Math.min(11, h * 0.1), words = T.title.split(' '); c.beginPath(); c.arc(dx, h / 2 - 1, rec, 0, TAU); c.fill();
    let size = 46, lines; for (; size > 14; size--) { c.font = `${size}px ${FF}`; lines = ['']; for (const q of words) { const t = (lines.at(-1) + ' ' + q).trim(); if (c.measureText(t).width > W - lx - 20 && lines.at(-1)) lines.push(q); else lines[lines.length - 1] = t; } if (lines.length * size * 1.02 < h - 26 && lines.every(l => c.measureText(l).width <= W - lx - 16)) break; }
    c.textBaseline = 'middle'; lines.forEach((l, i) => c.fillText(l, lx, h / 2 + 1 + (i - (lines.length - 1) / 2) * size * 1.02)); return;
  }
  const L = T.lines, n = L.length, rows = n * 7 + (n - 1) * 2 + 1.8, q = Math.min(h / rows, (w - 8) / (Math.max(...L.map(cols)) + 1), 13.5), y0 = (h - (rows - 1.8) * q) / 2 + q * 0.5; let gi = 0;
  L.forEach((l, i) => { const g0 = gi; voxel(c, l, 3, y0 + i * 9 * q, q, (g, x, y) => T.letter(g + g0, x, y), cur * 9 + i); gi += l.length; });
};
const drawLogo = () => { // название альбома из блоков в синих цветах ForScore
  const cv = $('logo'); if (!cv?.clientWidth) return; const [c, w] = fit(cv), L = ['THE STORY', 'OF', 'FORSCORE'], q = (w - 6) / (cols(L[0]) + 0.6), blue = ['#2f8fd6', '#2f5fd8', '#3a49cf', '#37a6c4'];
  L.forEach((l, i) => voxel(c, l, 2, q * (0.7 + i * 9), q, (g) => blue[(g * 3 + i) % 4], i + 3));
};
const drawTotal = (t) => {
  const [c, w, h] = fit($('total')), txt = String(Math.round(shown)), k = clamp((t - hopAt) / 0.35), up = calm.matches ? 0 : Math.sin(k * Math.PI) * 7;
  if (T.id === 'skit') { // отрывной календарь студии
    c.save(); c.translate(w / 2, 0); c.rotate(-0.02); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-w * 0.44 + 5, 10, w * 0.88, h - 14); c.fillStyle = '#fffdf6'; c.fillRect(-w * 0.44, 4, w * 0.88, h - 14); wash(c, -w * 0.44, 4, w * 0.88, h * 0.2, '#d9362b', 3); box(c, -w * 0.44, 4, w * 0.88, h - 14, 2.4, 4); line(c, -w * 0.44, 4 + h * 0.2, w * 0.44, 4 + h * 0.2, 2, 6);
    c.fillStyle = '#2b2724'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${h * 0.66}px ${FF}`; c.fillText(txt, 0, h * 0.58 - up); c.restore(); return;
  }
  if (T.led) {
    wash(c, 4, 4, w - 8, h - 8, '#1d1b22', 3, 0.1); box(c, 4, 4, w - 8, h - 8, 5, 3, '#7a5432'); box(c, 4, 4, w - 8, h - 8, 1.6, 5); const g = glyphs(txt), n = cols(txt), q = Math.min((w - 34) / n, (h - 30) / 7); let x = w / 2 - n * q / 2;
    for (const r of g) { r.forEach((l, v) => [...l].forEach((b, u) => { c.fillStyle = b === '1' ? '#ff5a3c' : '#3a2524'; c.fillRect(x + u * q + 1, h / 2 - 3.5 * q + v * q + 1, q - 2, q - 2); })); x += (r[0].length + 1) * q; } return;
  }
  const n = cols(txt), q = Math.min((w - 14) / Math.max(n, 11), (h - 18) / 7.6); voxel(c, txt, 3, (h - 7 * q) / 2 + q * 0.4, q, (g, x, y) => (T.num || T.letter)(g * 3 + 1, x, y) || 'copper', 5, (g) => up * (g ? 0.6 : 1));
};
// Слои дорожки рисуются один раз на размер и фазу «кипения», дальше их только открывают
const layers = new Map();
const layer = (kind, i, k, cv, x0, x1, y) => {
  const key = [cur, kind, i, k, cv.width, cv.height].join(); if (layers.has(key)) return layers.get(key);
  const v = document.createElement('canvas'); v.width = cv.width; v.height = cv.height; const c = v.getContext('2d'); c.scale(cv.width / cv.clientWidth, cv.height / cv.clientHeight);
  T[kind](c, x0, x1, y, { i, k, vibe: i === 4 }); layers.set(key, v); return v;
};
const drawSlider = (i, t, k) => {
  const cv = $('c' + i), [c, w, h] = fit(cv), pad = 26, x0 = pad, x1 = w - pad, y = h * 0.46, o = { i, k, t, vibe: i === 4, mv: calm.matches ? 0 : vel[i] };
  const xm = x0 + (x1 - x0) * pos[i], from = T.pulled ? x0 : 0;
  c.drawImage(layer('base', i, k, cv, x0, x1, y), 0, 0, w, h);
  if (pos[i] > 0) { c.save(); c.beginPath(); c.rect(from, 0, xm - from, h); c.clip(); c.drawImage(layer('fill', i, k, cv, x0, x1, y), T.pulled ? xm - x1 : 0, 0, w, h); c.restore(); }
  c.fillStyle = getComputedStyle($(i === 4 ? 'vibe' : 'base')).color; c.globalAlpha = 0.5; for (let j = 0; j < 10; j++) c.fillRect(x0 + (x1 - x0) * j / 9 - 1, h - 6, 2, 5); c.globalAlpha = 1;
  T.thumb(c, xm, y, o);
};

// ---------- фон ----------
const layout = () => {
  const im = $('bgi'), W = innerWidth, Hh = innerHeight; let fx = 0.5, fy = 0.5, z = 1, tx = 0.5;
  if (T) { [fx, fy, z] = T.focus; const r = $('sheet').getBoundingClientRect(); tx = W >= 1100 ? (r.right + W) / 2 / W : 0.5; }
  const k = Math.max(W / 1920, Hh / 1080) * z, w = 1920 * k, h = 1080 * k;
  // герой стоит справа от панели; если кадру не хватает ширины слева, там его зеркальное продолжение, его почти целиком закрывает панель
  const left = Math.max(tx * W - fx * w, W - w), top = clamp(0.5 * Hh - fy * h, Hh - h, 0);
  Object.assign(im.style, { width: w + 'px', height: h + 'px', left: left + 'px', top: top + 'px' }); Object.assign($('bgm').style, { width: w + 'px', height: h + 'px', left: left - w + 1 + 'px', top: top + 'px' });
};
const mood = () => { const v = (R.v[4] - 1) / 9; $('bg').style.filter = `saturate(${0.4 + v * 0.75}) brightness(${0.74 + v * 0.3})`; }; // вайб возвращает кадру цвет и свет

// ---------- частицы ----------
const sprites = new Map(), sprite = (m) => { if (!sprites.has(m)) { const v = document.createElement('canvas'); v.width = v.height = 72; const c = v.getContext('2d'); if (m[0] === '+') { c.translate(36, 36); c.beginPath(); for (const [x, y] of [[-8, -24], [8, -24], [8, -8], [24, -8], [24, 8], [8, 8], [8, 24], [-8, 24], [-8, 8], [-24, 8], [-24, -8], [-8, -8]]) c.lineTo(x, y); c.closePath(); c.fillStyle = m.slice(1); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke(); } else if (m[1] === ':') put(c, head(m.slice(2)), 36, 36, 68); else cube(c, 36, 36, 56, m, 1, 3); sprites.set(m, v); } return sprites.get(m); };
let motes = [], bits = [];
const seed = () => { const p = T.part; motes = Array.from({ length: p.n }, (_, i) => ({ x: Math.random(), y: Math.random(), z: (0.4 + H(i, 1) * 0.8) * (p.size || 1), a: Math.random() * TAU, w: (H(i, 2) - 0.5) * 1.4, m: p.kind === 'plus' ? '+' + p.cols[i % 2] : p.mats?.[i % p.mats.length] })); };
const burst = () => {
  if (calm.matches) return; const r = $('total').getBoundingClientRect(), p = T.part, big = score(R.v) / 90;
  for (let i = 0; i < 16 + 50 * big; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = 260 + Math.random() * 620 * (0.5 + big * 0.5); bits.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: Math.random() * 6, w: (Math.random() - 0.5) * 12, z: 14 + Math.random() * 26, m: p.kind === 'plus' ? '+' + p.cols[i % 2] : p.kind === 'meteor' ? ['copper', 'glow', 'deep', 'patina'][i % 4] : p.mats[i % p.mats.length], t: 0 }); }
};
let fxOn = false;
const drawFx = (dt) => {
  if (!T && !bits.length) { if (fxOn) { fit($('fx')); fxOn = false; } return; }
  const [c, W, Hh] = fit($('fx')); fxOn = true;
  if (T && !calm.matches) {
    const p = T.part, v = (R.v[4] - 1) / 9, n = Math.round(p.n * (0.12 + 0.88 * v)), r = $('sheet').getBoundingClientRect(), rl = $('rail').getBoundingClientRect(), sp = 0.45 + v * 0.75;
    c.save(); c.beginPath(); c.rect(0, 0, W, Hh); c.rect(r.left, r.top, r.width, r.height); if (W < 1100) c.rect(rl.left, rl.top, rl.width, rl.height); c.clip('evenodd');
    for (let i = 0; i < n; i++) {
      const q = motes[i]; q.x += p.v[0] * sp * q.z * dt / W; q.y += p.v[1] * sp * q.z * dt / Hh; q.a += q.w * dt; q.x = ((q.x + 0.1) % 1.2 + 1.2) % 1.2 - 0.1; q.y = ((q.y + 0.1) % 1.2 + 1.2) % 1.2 - 0.1;
      const x = q.x * W, y = q.y * Hh;
      if (p.kind === 'meteor') { const L = 60 * q.z, g = c.createLinearGradient(x, y, x + L * 0.33, y - L); g.addColorStop(0, '#ffcf6a'); g.addColorStop(1, 'rgba(217,84,47,0)'); c.strokeStyle = g; c.lineWidth = 7 * q.z; c.beginPath(); c.moveTo(x, y); c.lineTo(x + L * 0.33, y - L); c.stroke(); c.fillStyle = '#fff1c4'; c.fillRect(x - 5 * q.z, y - 5 * q.z, 10 * q.z, 10 * q.z); }
      else { if (p.stars) { c.fillStyle = '#fff'; c.fillRect(((i * 0.618 + 0.1) % 1) * W, H(i, 5) * Hh, 2.5, 2.5); } c.save(); c.translate(x, y); c.rotate(q.a); const s = 34 * q.z; c.drawImage(sprite(q.m), -s / 2, -s / 2, s, s); c.restore(); }
    }
    c.restore();
  }
  bits = bits.filter(b => (b.t += dt) < 2.4 && b.y < Hh + 60);
  for (const b of bits) { b.vy += 1100 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.drawImage(sprite(b.m), -b.z, -b.z, b.z * 2, b.z * 2); c.restore(); }
};

// ---------- Альтер ----------
let hush; const alter = () => {
  clearTimeout(hush); const b = $('alter'), a = T ? T.alter : ALBUM_ALTER; b.hidden = !a; b.classList.remove('gone'); $('chat').classList.remove('on'); if (!a) return;
  if (T) $('sheet').prepend(b); else $('book').append(b); b.dataset.side = a[0]; b.style.setProperty('--ax', a[1]); b.style.setProperty('--af', a[2]); const c = b.firstChild.getContext('2d'); c.clearRect(0, 0, 96, 96); c.drawImage(head('alter'), 0, 0, 96, 96);
};
const caught = () => {
  const was = open(); found.add(T ? T.id : 'album'); saveFound(); $('alter').classList.add('gone');
  $('chat').innerHTML = `&lt;<b>_AltErr_</b>&gt; Меня там не было<i>Найдено Альтеров: ${found.size} из ${HIDES.length}</i>${open() && !was ? '<i>Открылась секретная страница. Ищи закладку в альбоме</i>' : ''}`; if (open() && !was) { $('mark').hidden = false; if (T) rail(); }
  $('chat').classList.add('on'); clearTimeout(hush); hush = setTimeout(() => { $('chat').classList.remove('on'); hush = setTimeout(alter, 5000); }, open() && !was ? 7000 : 3600); }; // его слова из «Коронии»

// ---------- кадр ----------
let last = 0, boil = -1;
const tick = (ms) => {
  requestAnimationFrame(tick); const t = ms / 1000, dt = Math.min(0.05, t - last); if (dt < 0.015) return; last = t;
  if (T) {
    const k = calm.matches ? 0 : Math.floor(t * 4) % 3, re = k !== boil || dirty; boil = k; // рисунок «кипит», как в клипах
    for (let i = 0; i < 5; i++) { const to = (R.v[i] - 1) / 9, d = to - pos[i], go = Math.abs(d) > 0.0008 || Math.abs(vel[i]) > 0.0008; if (calm.matches) { pos[i] = to; vel[i] = 0; } else { vel[i] = d * Math.min(1, dt * 14); pos[i] += vel[i]; if (!go) { pos[i] = to; vel[i] = 0; } vel[i] *= 4; } if (go || re) drawSlider(i, t, k); }
    const s = score(R.v), was = Math.round(shown); if (shown !== s) { shown += (s - shown) * Math.min(1, dt * 12); if (Math.abs(s - shown) < 0.4 || calm.matches) shown = s; if (Math.round(shown) !== was) hopAt = t; } if (dirty || t - hopAt < 0.42) drawTotal(t);
    dirty = false;
  }
  drawFx(dt);
};

// ---------- управление ----------
const sync = () => {
  R.v.forEach((v, i) => { S[i].value = v; $('o' + i).textContent = v; S[i].setAttribute('aria-valuetext', `${v} из 10`); });
  $('mul').textContent = '×' + MULT[R.v[4] - 1].toFixed(4).replace('.', ',');
  $('digits').innerHTML = R.v.map((v, i) => `<span style="color:${i === 4 ? 'var(--d2)' : T.cols?.[i] || 'var(--d1)'}">${v}</span>`).join('');
  $('ok').setAttribute('aria-pressed', R.done); $('ok').setAttribute('aria-label', R.done ? 'Снять оценку' : 'Поставить оценку'); $('nom').value = R.nom; $('say').textContent = `Итог ${score(R.v)} `; mood();
};
const show = (i) => {
  layers.clear();
  cur = i; T = list()[i] || null; document.documentElement.dataset.t = T?.id || 'album'; R = T && data[T.id]; $('album').hidden = !!T; $('panel').hidden = $('rail').hidden = !T; bits = [];
  for (const im of [$('bgi'), $('bgm')]) { im.hidden = !T; if (T) im.src = `img/b${T.img}.webp`; } alter(); $('bg').style.background = T ? '' : `#c8924f url(${wood()})`; if (!T) $('bg').style.filter = '';
  if (!T) { album(); drawLogo(); return; }
  for (const [k, v] of Object.entries(T.css)) document.documentElement.style.setProperty('--' + k, v);
  $('name').textContent = num(T, i); $('who').textContent = T.who || ARTIST; $('where').textContent = T.where || `${ALBUM}, трек ${i + 1}`; $('nom').hidden = !!T.secret; noms();
  if (T.secret) { loops++; saveFound(); $('where').textContent += `, Loop ${259 + loops}`; } // счётчик петель растёт с каждым визитом
  $('watch').href = `https://www.youtube.com/watch?v=${T.video}${T.secret ? '' : '&list=' + PLAYLIST}`; $('watch').setAttribute('aria-label', `Смотреть визуал «${T.title}» на YouTube`); $('cover').src = `img/p${T.img}.webp`; $('cover').style.objectPosition = T.cover; T.cols ? T.cols.forEach((k, j) => { $('o' + j).parentNode.style.color = k; }) : [0, 1, 2, 3].forEach(j => { $('o' + j).parentNode.style.color = ''; });
  const f = $('face').getContext('2d'); f.clearRect(0, 0, 72, 72); f.drawImage(head(T.secret ? 'nick' : 'kayf'), 0, 0, 72, 72);
  shown = score(R.v); R.v.forEach((v, j) => { pos[j] = 0; vel[j] = 0; }); rail(); sync(); seed(); scrollTo(0, 0); redraw(); document.querySelector('#rail [aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
};
const redraw = () => { if (!T) return drawLogo(); layers.clear(); paint(); drawTitle(); layout(); dirty = true; };
let woodUrl; const wood = () => { if (woodUrl) return woodUrl; const v = document.createElement('canvas'); v.width = 900; v.height = 480; const c = v.getContext('2d'); for (let r = 0; r < 8; r++) { const off = (r % 3) * 150; for (let x = -off; x < 900; x += 450) wash(c, x, r * 60, 450, 60, ['#d9a95f', '#cf9c52', '#e0b26a'][(r + (x + off) / 450 % 2) % 3 | 0], r, 0.05); for (let g = 0; g < 4; g++) line(c, 0, r * 60 + 10 + g * 13, 900, r * 60 + 10 + g * 13, 1, g, '#8a5a2c', 0.25); line(c, 0, r * 60, 900, r * 60, 2, r, '#5a3a1e', 0.8); for (let x = -off + 450; x < 900; x += 450) line(c, x, r * 60, x, r * 60 + 60, 2, r, '#5a3a1e', 0.8); } return woodUrl = v.toDataURL('image/jpeg', 0.85); };

const byHash = () => list().findIndex(t => '#' + t.id === location.hash);
const go = (i) => { const h = i < 0 ? '#album' : '#' + list()[i].id; if (location.hash === h) show(i); else location.hash = h; };
addEventListener('hashchange', () => show(byHash()));
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.t) go(+b.dataset.t);
  else if (b.dataset.q) { $('help').innerHTML = `<h2>${CRIT[b.dataset.q]}</h2>${HELP[b.dataset.q]}`; $('help').showPopover(); }
  else if (b.id === 'close') go(-1);
  else if (b.id === 'alter') caught();
  else if (b.id === 'ok') { R.done = !R.done; save(); sync(); rail(); if (R.done) { hopAt = last; burst(); } }
  else if (b.id === 'copy') { const txt = `${ARTIST}, ${ALBUM}\n` + TRACKS.filter(t => data[t.id].done).map(t => { const r = data[t.id]; return `${TRACKS.indexOf(t) + 1}. ${t.title}: ${score(r.v)}/90 (${r.v.join(' ')})${r.nom ? ', ' + NOMS[r.nom] : ''}`; }).join('\n') + `\n${$('sum').querySelector('strong').textContent.trim()}, средний балл`; Promise.resolve(navigator.clipboard?.writeText(txt) ?? Promise.reject()).then(() => { b.textContent = 'Скопировано'; }, () => { b.textContent = 'Не вышло'; }); }
  else if (b.id === 'wipe') { if (b.dataset.sure) { data = fresh(); save(); album(); drawLogo(); } else { b.dataset.sure = 1; b.textContent = 'Точно?'; } }
});
S.forEach((s, i) => {
  s.addEventListener('input', () => { R.v[i] = +s.value; save(); sync(); if (R.done) rail(); });
  s.addEventListener('keydown', (e) => { if (/^\d$/.test(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); s.value = +e.key || 10; s.dispatchEvent(new Event('input')); } }); // цифры ставят балл, 0 = 10
});
$('nom').addEventListener('change', () => { const n = +$('nom').value; if (n && TRACKS.some(t => t !== T && data[t.id].nom === n)) return noms(); R.nom = n; save(); });
addEventListener('keydown', (e) => { if (!T || $('help').matches(':popover-open')) return; if (e.key === 'Escape') go(-1); else if ((e.key === 'PageDown' || e.key === 'PageUp')) { e.preventDefault(); const n = list().length; go((cur + (e.key === 'PageDown' ? 1 : n - 1)) % n); } }, true);
new ResizeObserver(redraw).observe($('sheet')); addEventListener('resize', redraw);

const start = (d) => { if (d?.data) { load(d.data); loadFound(d.alter); } show(byHash()); requestAnimationFrame(tick); const link = $('font'), type = () => document.fonts?.load('40px Neucha', 'Лол').then(redraw, () => {}); link.addEventListener('load', type); link.media = 'all'; type(); }; // шрифт не задерживает страницу, без сети остаётся запасной
window.claude?.hot?.snapshot?.(() => ({ data, alter: { f: [...found], n: loops } }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}
