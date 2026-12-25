// Десять треков: из чего собраны рамка, буквы, ползунки и частицы каждой страницы.
// focus: [x, y, zoom] - где на кадре герой (доли) и во сколько раз кадр крупнее экрана.
const alt = (...m) => (i) => m[i % m.length];

// Дорожка ползунка - два неподвижных слоя в полную длину: base (ещё не пройдено) и fill (пройдено).
// app.js открывает fill от начала до ползунка, как ленту рулетки. Слои не знают про балл, поэтому узор не тянется.
const road = (mat) => (c, x0, x1, y, o) => {
  const n = 9 * Math.max(1, Math.round((x1 - x0) / 9 / 24)), q = (x1 - x0) / n, h = Math.min(q, 25);
  for (let i = 0; i < n; i++) block(c, x0 + i * q, y - h / 2, q, h, typeof mat === 'function' ? mat(i, n) : mat, i + o.i * 40, 1.3);
};
const slot = (c, x0, x1, y, h, col, s, a = 1) => { c.fillStyle = col; c.fillRect(x0, y - h / 2, x1 - x0, h); box(c, x0, y - h / 2, x1 - x0, h, 1.7, s, INK, a); };
// Небо из карандашных штрихов
const sky = (bg, ink) => (c, x0, x1, y, o) => {
  const h = 22; c.save(); c.beginPath(); c.rect(x0, y - h / 2, x1 - x0, h); c.clip(); c.fillStyle = bg; c.fillRect(x0, y - h / 2, x1 - x0, h);
  for (let r = 0; r < 4; r++) for (let x = x0 - H(r, o.i) * 90; x < x1; x += 100) line(c, x, y - 8 + r * 5.4, x + 74 + H(r, x | 0) * 20, y - 7 + r * 5.4, 2, r + o.k, ink);
  c.restore(); box(c, x0, y - h / 2, x1 - x0, h, 1.7, o.i);
};
// Индикатор уровня и звуковая волна скита
const levels = (lit) => (c, x0, x1, y, o) => {
  if (o.vibe) { const n = 63, q = (x1 - x0) / n; c.fillStyle = lit ? '#fff3df' : '#8c1a12'; for (let i = 0; i < n; i++) { const h = 7 + 27 * Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23 + 1)) * (0.75 + 0.25 * H(i, o.k)); c.fillRect(x0 + i * q + 1.5, y - h / 2, q - 3.5, h); } return; }
  const n = 27, q = (x1 - x0) / n; if (!lit) slot(c, x0 - 4, x1 + 4, y, 20, '#22202a', 3);
  for (let i = 0; i < n; i++) { c.fillStyle = !lit ? '#4b4756' : i < 15 ? '#6fd08a' : i < 22 ? '#f2c230' : '#e8402f'; c.fillRect(x0 + i * q + 2, y - 6, q - 4, 12); }
};

const TRACKS = [
  {
    id: 'skit', video: 'I-I1juceVfI', title: 'Лол тоха жёстко поясняет за альбом чисто кайфарика', img: '01', focus: [0.52, 0.42, 1.16], cover: '56% 40%', head: 'toha',
    css: { panel: '#ece6dc', ink: '#2b2724', t1: '#f7f1e6', t2: '#fff3df', d1: '#b8241b', d2: '#2459a8', acc: '#d9362b', on: '#fff3df' },
    card: '#35323f', card2: '#d9362b',
    frame: (i) => 'foam', // акустический поролон студии
    // ползунки - фейдеры пульта с индикатором уровня
    base: levels(false), fill: levels(true),
    thumb(c, x, y, o) { wash(c, x - 13, y - 23, 26, 46, '#4b4858', o.i, 0.2); c.fillStyle = '#5ff2ea'; c.fillRect(x - 13, y - 3, 26, 6); box(c, x - 13, y - 23, 26, 46, 2, o.k); line(c, x - 12, y - 4, x + 12, y - 4, 1.2, o.k); line(c, x - 12, y + 4, x + 12, y + 4, 1.2, o.k); },
    part: { kind: 'plus', cols: ['#f7d23e', '#fff6dc'], v: [0, -26], n: 26 },
  },
  {
    id: 'intro', video: 'TPaPVVOf1TM', alter: ['bottom', '61%', 'brightness(.8)'], title: 'Интро', lines: ['ИНТРО'], img: '02', focus: [0.745, 0.42, 1.12], cover: '27% 60%', head: 'kayf',
    css: { panel: '#3d3129', ink: '#f6efe2', t1: '#f6efe2', t2: '#f3eaff', d1: '#a6e070', d2: '#cda6ff', acc: '#5fa032', on: '#f6efe2' },
    card: '#221d1a', card2: '#5b2bb0',
    letter: (g, x, y) => y < 5 ? 'green' : 'dirt', frame: (i, side) => side === 0 ? 'grass' : side === 2 ? 'stone' : 'dirt',
    // полоса «Загрузка ресурсов» с кубом травы
    base: (c, x0, x1, y, o) => box(c, x0 - 6, y - 12, x1 - x0 + 12, 24, 2.4, o.i, o.vibe ? '#d9b8ff' : '#ffffff'),
    fill: (c, x0, x1, y, o) => wash(c, x0 - 1, y - 7, x1 - x0 + 2, 14, o.vibe ? '#d9b8ff' : '#ffffff', o.i, 0.16),
    thumb: (c, x, y, o) => o.vibe ? put(c, item('amethyst_shard'), x, y, 50, o.mv * 0.5) : cube(c, x, y, 40, 'grass', o.i, 1.7),
    part: { kind: 'cube', mats: ['grass', 'dirt', 'leaf'], v: [6, 30], n: 26 },
  },
  {
    id: 'kopau', video: 'Eavwebq93oI', title: 'Я копаю блоки', lines: ['Я КОПАЮ', 'БЛОКИ'], img: '03', focus: [0.62, 0.5, 1.12], cover: '52% 50%', head: 'toha',
    css: { panel: '#481a1f', ink: '#fbe9dc', t1: '#fbe9dc', t2: '#2b1712', d1: '#ffc04a', d2: '#bcd2fb', acc: '#ee8a2b', on: '#fbe9dc' },
    card: '#6b2a2d', card2: '#ee8a2b',
    letter: () => 'ice', frame: (i, side) => side === 2 ? 'ice' : H(i, side, 4) > 0.86 ? 'glow' : 'rack',
    base: road('rack'), fill: road('ice'), // прокопанный тоннель застилается синим льдом
    thumb: (c, x, y, o) => put(c, item('diamond_pickaxe'), x + 8, y - 4, 54, -o.mv * 1.6 + Math.sin(o.t * 9) * Math.min(0.5, Math.abs(o.mv) * 3)),
    part: { kind: 'cube', mats: ['rack', 'glow', 'ice'], v: [0, -24], n: 24 },
  },
  {
    id: 'bam', video: 'EM7gB5sKhjA', title: 'Бам-бам-бам', lines: ['БАМ-БАМ-БАМ'], img: '04', focus: [0.63, 0.8, 1.2], cover: '60% 40%', head: 'kayf',
    css: { panel: '#8cc24a', ink: '#24210f', t1: '#2b2724', t2: '#fff3df', d1: '#8c1a12', d2: '#24210f', acc: '#c8311f', on: '#fff3df' },
    card: '#f6eedd', card2: '#b92a1a',
    letter: (g, x, y) => y > 1 && y < 5 ? '#efe8da' : '#c8311f', frame: () => 'tnt',
    base: (c, x0, x1, y, o) => road(o.vibe ? 'stone' : 'grass')(c, x0, x1, y, o), fill: (c, x0, x1, y, o) => road(o.vibe ? 'glow' : 'tnt')(c, x0, x1, y, o),
    thumb: (c, x, y, o) => cube(c, x, y, 44, Math.abs(o.mv) > 0.02 && Math.floor(o.t * 8) % 2 ? 'tntw' : 'tnt', 0, 1.7), // моргает, как зажжённый
    part: { kind: 'cube', mats: ['smoke', 'smoke', 'stone', 'tnt'], v: [8, -34], n: 28 },
  },
  {
    id: 'keaford', video: 'fRE5wCPfkfs', title: 'Кеафорд', lines: ['КЕАФОРД'], img: '05', focus: [0.8, 0.42, 1.06], cover: '50% 50%', head: 'kayf',
    css: { panel: '#f0dca4', ink: '#3a2a1c', t1: '#2b2724', t2: '#fff6e4', d1: '#a83f0a', d2: '#6d3480', acc: '#c7652f', on: '#fff6e4' },
    card: '#dcebf3', card2: '#7d4288',
    letter: () => 'terra', frame: (i, side) => (i + side) % 5 === 0 ? 'terra' : 'sandstone',
    base: (c, x0, x1, y, o) => (o.vibe ? sky('#5b2f72', '#8d5aa0') : sky('#f4f1e6', '#7fb0de'))(c, x0, x1, y, o),
    fill: (c, x0, x1, y, o) => (o.vibe ? sky('#f2a45a', '#ffd98a') : sky('#f6d9a0', '#e58b3c'))(c, x0, x1, y, o),
    thumb(c, x, y, o) { // квадратное солнце с лучами
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + o.k * 0.06, r = 21 + H(i, o.k) * 3; line(c, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5), 2, i, '#d9822a'); }
      c.fillStyle = '#f2b62e'; c.fillRect(x - 15, y - 15, 30, 30); c.fillStyle = '#ffd867'; c.fillRect(x - 8, y - 8, 16, 16); box(c, x - 15, y - 15, 30, 30, 2, o.k);
    },
    part: { kind: 'cube', mats: ['sand', 'sand', 'terra'], v: [62, 7], n: 30, size: 0.55 },
  },
  {
    alter: ['top', '27%', 'brightness(.6)'], // здесь прячется Альтер: сторона рамки, место на ней и освещение
    id: 'zakopay', video: 'TFy3BQA017s', title: 'Закопай', lines: ['ЗАКОПАЙ'], img: '06', focus: [0.5, 0.55, 1.2], cover: '50% 70%', head: 'kayf',
    css: { panel: '#1e1830', ink: '#f3e8ec', t1: '#f3e8ec', t2: '#ffe9da', d1: '#ffa368', d2: '#9db9ff', acc: '#d9542f', on: '#f3e8ec' },
    card: '#2e2946', card2: '#74202a',
    letter: (g, x, y) => H(g * 9 + x, y, 3) > 0.93 ? null : H(g * 9 + x, y, 5) > 0.8 ? 'patina' : 'copper', // медный город, часть блоков выбита
    frame: (i, side) => { const h = H(i, side, 8); return h > 0.94 ? null : h > 0.8 ? 'copper' : h > 0.74 ? 'patina' : 'deep'; }, loose: 0.22,
    base(c, x0, x1, y, o) { // ночное небо со звёздами
      slot(c, x0, x1, y, 18, '#120e20', o.i);
      for (let i = 0; i < 16; i++) { const a = H(i, o.i); c.fillStyle = a > 0.6 ? '#fff' : '#9db9ff'; c.fillRect(x0 + 6 + (x1 - x0 - 12) * H(i, 2, o.i), y - 6 + a * 11, 2, 2); }
    },
    pulled: true, // хвост привязан к метеору и вытягивается за ним из начала дорожки
    fill(c, x0, x1, y, o) {
      const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#7a2a20'); g.addColorStop(0.6, '#d9542f'); g.addColorStop(1, '#ffd37a');
      c.fillStyle = g; c.beginPath(); c.moveTo(x0, y - 5); c.lineTo(x1, y - 9); c.lineTo(x1, y + 9); c.lineTo(x0, y + 5); c.fill();
      for (let i = 0; i < 4; i++) line(c, x0 + (x1 - x0) * 0.16 * i, y - 4 + i * 2.6, x1 - 10, y - 6 + i * 4, 1.4, i + o.k, '#7a1c12', 0.7);
    },
    thumb(c, x, y, o) { cube(c, x + 7, y + 6, 22, 'stone', 1, 1.5); cube(c, x - 7, y + 4, 24, 'smoke', 2, 1.5); cube(c, x + 1, y - 7, 28, 'smoke', 3, 1.6); },
    part: { kind: 'meteor', v: [-70, 210], n: 22 },
  },
  {
    id: 'ne-ubejal', video: 'EHZGzI46Xv8', alter: ['right', '17%', 'brightness(.6)'], title: 'Не убежал', lines: ['НЕ УБЕЖАЛ'], img: '07', focus: [0.55, 0.45, 1.12], cover: '55% 50%', head: 'hunter',
    css: { panel: '#24472a', ink: '#f4eeda', t1: '#2b2724', t2: '#ffe9d0', d1: '#ffb95c', d2: '#ff9a86', acc: '#c5281f', on: '#f4eeda' },
    card: '#f8f2e1', card2: '#561a1d',
    letter: () => 'lava', frame: (i, side) => side === 0 && H(i, 2) > 0.62 ? 'lava' : 'cobble', drip: true, // лавакаст стекает с верхнего ряда
    cardArt(c, x, y, w, h, two) { // тетрадный лист со счётом голов
      if (two) return;
      for (let v = y + 26; v < y + h - 6; v += 26) line(c, x + 3, v, x + w - 3, v, 1.2, v | 0, '#6f9fce', 0.55); line(c, x + w * 0.012 + 8, y + 2, x + w * 0.012 + 8, y + h - 2, 1.6, 4, '#d0423a', 0.7);
    },
    base: road('cobble'), fill: road('lava'),
    thumb: (c, x, y, o) => put(c, head(['maizito', 'grid', 'vlimat', 'dog', 'hunter'][o.i]), x, y - Math.min(6, Math.abs(o.mv) * 40), 42, o.mv * 1.2), // головы игроков
    part: { kind: 'cube', mats: ['lava', 'lava', 'portal'], v: [4, -40], n: 30, size: 0.6 },
  },
  {
    alter: ['top', '88%', 'none'],
    id: 'kriminal', video: 'NrfSkwHcdXY', title: 'Разноцветный криминал', lines: ['РАЗНОЦВЕТНЫЙ', 'КРИМИНАЛ'], img: '08', focus: [0.6, 0.45, 1.14], cover: '55% 60%', head: 'nick',
    css: { panel: '#150c10', ink: '#fff', t1: '#fff', t2: '#fff', d1: '#fff', d2: '#ffe14d', acc: '#d0261f', on: '#fff' },
    card: '#170a1b', card2: '#170a1b', dots: '#7d1512',
    cols: ['#ff5a52', '#6fe04a', '#5a92ff', '#ffd93b'], rain: ['#d9342b', '#ef7d1e', '#f3c92e', '#55b83a', '#27a6b8', '#3f62d6', '#8a3fd0', '#d942b4'],
    letter: (g) => ['#d9342b', '#ef7d1e', '#f3c92e', '#55b83a', '#27a6b8', '#3f62d6', '#8a3fd0', '#d942b4'][(g * 3) % 8], // каждая буква своего цвета
    frame: (i, side) => H(i, side, 6) > 0.45 ? 'ore' : ['#d9342b', '#ef7d1e', '#f3c92e', '#55b83a', '#27a6b8', '#3f62d6', '#8a3fd0', '#d942b4'][Math.floor(H(i, side) * 8)],
    cardArt(c, x, y, w, h) { // рамка подсказки предмета
      const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#7a2be0'); g.addColorStop(1, '#3a1296'); c.strokeStyle = g; c.lineWidth = 4; c.strokeRect(x + 7, y + 7, w - 14, h - 14);
    },
    base(c, x0, x1, y, o) { if (o.vibe) road('#3a2f40')(c, x0, x1, y, o); else slot(c, x0, x1, y, 20, '#3a2f40', o.i); },
    fill(c, x0, x1, y, o) { // краска с потёками, у каждого критерия своя
      if (o.vibe) return road((i, n) => this.rain[Math.floor(i / n * 8)])(c, x0, x1, y, o);
      const col = this.cols[o.i]; wash(c, x0, y - 10, x1 - x0, 20, col, o.i, 0.16); box(c, x0, y - 10, x1 - x0, 20, 1.7, o.i, '#000');
      for (let i = 0; i < 9; i++) { const u = x0 + (x1 - x0) * (i + 0.25 + H(i, o.i) * 0.4) / 9, h = 4 + H(i, o.i, 2) * 10; c.fillStyle = col; c.fillRect(u, y + 8, 6, h); line(c, u, y + 11, u, y + 8 + h, 1.3, i); line(c, u, y + 8 + h, u + 6, y + 8 + h, 1.3, i); line(c, u + 6, y + 11, u + 6, y + 8 + h, 1.3, i); }
    },
    thumb: (c, x, y, o) => put(c, item(['red_dye', 'lime_dye', 'blue_dye', 'yellow_dye', 'emerald'][o.i]), x, y, 52, o.mv),
    part: { kind: 'cube', mats: ['#d9342b', '#f3c92e', '#55b83a', '#3f62d6', '#d942b4', '#27a6b8'], v: [0, 34], n: 34 },
  },
  {
    id: 'koroniya', video: 'oysreBaqhNw', title: 'Корония', lines: ['КОРОНИЯ'], img: '09', focus: [0.6, 0.52, 1.14], cover: '50% 40%', head: 'grid',
    css: { panel: '#245a55', ink: '#fff6e8', t1: '#2b2724', t2: '#e9eeff', d1: '#ffe07a', d2: '#d7e3ff', acc: '#6cc04c', on: '#fff6e8' },
    card: '#ece8e0', card2: '#202d69', stripes: ['#245a55', '#7f4430'],
    letter: (g, x, y) => H(g * 9 + x, y, 7) > 0.95 ? null : (x + y) % 2 ? 'stone' : 'quartz', // стены суда
    frame: (i, side) => { const h = H(i, side, 3); return h > 0.94 ? null : (i + side) % 2 ? 'stone' : 'quartz'; }, loose: 0.16,
    led: true, // счёт на табло «Кто хуже?»
    base: sky('#3f7fd0', '#8fbbf0'), fill: road(alt('quartz', 'stone')),
    thumb(c, x, y, o) { // флай-машина
      const q = 13, w = Math.abs(o.mv) > 0.01 ? Math.sin(o.t * 26) * 1.6 : 0;
      [['piston', -1, -1], ['slime', -1, 0], ['slime', 0, 0], ['observer', 1, 0], ['slime', 0, -1], ['piston', -1, 1]].forEach(([m, u, v], i) => block(c, x - q / 2 + u * q + (u > 0 ? w : 0), y - q / 2 + v * q, q, q, m, i, 1.5));
    },
    part: { kind: 'cube', mats: ['quartz', 'stone', 'smoke', 'deep'], v: [-14, 38], n: 26 },
  },
  {
    id: 'uhozhu', video: '1zqZAShBCX8', title: 'Ухожу', lines: ['УХОЖУ'], img: '10', focus: [0.55, 0.62, 1.16], cover: '45% 50%', head: 'kayf',
    css: { panel: '#10142b', ink: '#eef2ff', t1: '#eef2ff', t2: '#2b2724', d1: '#5ff2ea', d2: '#ffffff', acc: '#1c8f8a', on: '#f6f3ea' },
    card: '#27347a', card2: '#f6f3ea',
    letter: () => 'paper', // герой, нарисованный одним карандашом
    frame: (i, side) => i % 7 === 3 ? (side % 2 ? 'neon' : 'cyan') : 'navy',
    cardArt(c, x, y, w, h, two) { if (!two) return; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = INK; c.globalAlpha = 0.13; c.lineWidth = 1.1; c.beginPath(); for (let i = -h; i < w; i += 13) { c.moveTo(x + i, y); c.lineTo(x + i + h, y + h); } c.stroke(); c.restore(); },
    base: road('paper'), fill: road('plaid'), // карандаш раскрашивается в клетчатую рубашку
    thumb: (c, x, y, o) => put(c, hen(Math.abs(o.mv) > 0.01 ? Math.floor(o.t * 10) % 2 : 0), x, y - 3, 54, o.mv * 0.6), // курочка Леонид
    part: { kind: 'cube', mats: ['paper'], v: [-9, -9], n: 24, stars: true },
  },
];
const ALBUM_ALTER = ['bottom', '18%', 'brightness(.62)']; // Альтер под фотоальбомом
const PLAYLIST = 'PLerK2miz218E';

// Секретная страница: открывается, когда найдены все Альтеры. В средний балл альбома не входит.
const CROWD = ['glaz', 'gop', 'krem', 'wifi', 'hunt', 'rat', 'obeb', 'small', 'bomb', 'wool'];
const heads = (name, a = 1) => (c, x0, x1, y, o) => { // ряд голов в полную длину дорожки
  const n = 9 * Math.max(1, Math.round((x1 - x0) / 9 / 26)), q = (x1 - x0) / n, z = Math.min(q, 27) + 2; c.globalAlpha = a;
  for (let i = 0; i < n; i++) put(c, head(name(i, o)), x0 + (i + 0.5) * q, y + (i % 2 ? 1 : -1) + (H(i, o.k) - 0.5), z); c.globalAlpha = 1;
};
const LOOP = {
  id: 'loop', video: '1eZsgLGR6wQ', title: 'Looping the Kayf', lines: ['LOOPING THE', 'KAYF'], img: '11', focus: [0.5, 0.5, 1.12], cover: '50% 30%', head: 'nick', secret: true,
  who: 'Анимация: Nick_Torch', where: 'песня: rusino777, оригинальное видео: LarpingTombstone',
  css: { panel: '#0b0b0e', ink: '#f6efd9', t1: '#f6efd9', t2: '#fff8e0', d1: '#ffd84a', d2: '#ff6a5e', acc: '#d0261f', on: '#fff3cf' },
  card: '#1b1a1d', card2: '#74591a',
  letter: (g) => g < 11 ? '#f3ead2' : '#f0342a', num: () => '#f0342a',
  frame: (i, side) => side === 2 ? 'carpet' : side === 0 && i % 6 > 3 ? 'lamp' : 'wall',
  // каждый балл добавляет копии Кайфарика, на вайбе версии оживают из камня
  base: (c, x0, x1, y, o) => o.vibe ? heads(() => 'opust')(c, x0, x1, y, o) : heads((i, p) => CROWD[(i + p.i * 3) % 10], 0.16)(c, x0, x1, y, o),
  fill: heads((i, o) => CROWD[(i + o.i * 3) % 10]),
  thumb: (c, x, y, o) => put(c, head(o.vibe ? 'half' : 'kayf'), x, y - Math.min(6, Math.abs(o.mv) * 40), 44, o.mv * 1.2),
  part: { kind: 'cube', mats: ['h:glaz', 'h:opust', 'h:gop', 'h:kayf', 'h:krem', 'h:small', 'h:half', 'h:hunt'], v: [0, 30], n: 26 },
};
