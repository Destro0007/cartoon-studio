/* Toon Maker: turns a plain-text prompt into a cartoon or anime scene pack. No AI, no internet, no cost.
   Everything is drawn in code (original characters and backgrounds) and played by the Cartoon Studio engine.
   A ZIP you provide can add or replace characters (characters/<name>/<name>_stand.png ...) and backgrounds. */
(function (root) {
'use strict';

// ---------- small helpers ----------
function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function toBlobURL(c) { return new Promise(res => c.toBlob(b => res({ url: URL.createObjectURL(b), blob: b }), 'image/png')); }
function shade(hex, f) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; r = Math.max(0, Math.min(255, Math.round(r * f))); g = Math.max(0, Math.min(255, Math.round(g * f))); b = Math.max(0, Math.min(255, Math.round(b * f))); return '#' + (1 << 24 | r << 16 | g << 8 | b).toString(16).slice(1); }

// ---------- character looks (all original designs) ----------
const SPECIES = {
  cat:     { ears: 'point', tail: 'long',  snout: 0.4, col: '#f2a65a', belly: '#fde7c8' },
  mouse:   { ears: 'round', tail: 'thin',  snout: 0.7, col: '#b9b9c9', belly: '#f3f3f8', small: true },
  dog:     { ears: 'floppy', tail: 'short', snout: 1.0, col: '#c98f5a', belly: '#f6dcc0' },
  fox:     { ears: 'point', tail: 'bushy', snout: 1.0, col: '#ff7a2f', belly: '#fff0dc' },
  bear:    { ears: 'round', tail: 'none',  snout: 0.7, col: '#8a5a3b', belly: '#c9a07a', big: true },
  bunny:   { ears: 'long',  tail: 'puff',  snout: 0.3, col: '#ececf4', belly: '#ffffff' },
  bird:    { ears: 'tuft',  tail: 'feather', beak: true, col: '#4fc3f7', belly: '#e1f5fe', small: true },
  penguin: { ears: 'none',  tail: 'none',  beak: true, col: '#2b2d42', belly: '#ffffff' },
  robot:   { ears: 'antenna', tail: 'none', robot: true, col: '#9aa7b5', belly: '#cfd8e3' },
  monster: { ears: 'horn',  tail: 'spike', snout: 0.5, col: '#7bd36b', belly: '#c5f0b8', big: true },
  cow:     { ears: 'floppy', tail: 'short', snout: 1.0, col: '#f5f5f5', belly: '#ffd6e0', big: true, spots: true },
  pig:     { ears: 'floppy', tail: 'puff',  snout: 1.2, col: '#ffb3c1', belly: '#ffd6e0' },
  frog:    { ears: 'none',  tail: 'none',  snout: 0.3, col: '#5fd068', belly: '#e8ffd9', small: true },
  lion:    { ears: 'round', tail: 'long',  snout: 0.7, col: '#e0a24a', belly: '#f6d9a0', big: true, mane: true },
  dragon:  { ears: 'horn',  tail: 'spike', snout: 1.0, col: '#e5484d', belly: '#ffd9a0', big: true },
  boy:     { human: true, hair: '#3b2a20', skin: '#f3c7a1', shirt: '#3a86ff' },
  girl:    { human: true, hair: '#d4572a', skin: '#f3c7a1', shirt: '#ff4d8d', long: true },
  ninja:   { human: true, mask: true, hair: '#111111', skin: '#f3c7a1', shirt: '#2a2a35' },
  samurai: { human: true, topknot: true, hair: '#111111', skin: '#f0c19a', shirt: '#b23a48' },
  knight:  { human: true, helmet: true, hair: '#777777', skin: '#f3c7a1', shirt: '#8d99ae' },
  wizard:  { human: true, hat: true, hair: '#dddddd', skin: '#f3c7a1', shirt: '#6a4c93' }
};
const WORDS = {
  cat: 'cat|kitten|kitty', mouse: 'mouse|mice|rat', dog: 'dog|puppy|wolf', fox: 'fox',
  bear: 'bear|panda', bunny: 'bunny|rabbit|hare', bird: 'bird|duck|parrot|owl|eagle',
  penguin: 'penguin', robot: 'robot|android|machine', monster: 'monster|ogre|alien|ghost|zombie',
  dragon: 'dragon', cow: 'cow|bull|buffalo', pig: 'pig|piggy|boar', frog: 'frog|toad', lion: 'lion|tiger|cub', boy: 'boy|man|kid|child|hero|prince|brother', girl: 'girl|woman|princess|queen|sister|heroine',
  ninja: 'ninja|assassin|shinobi', samurai: 'samurai|warrior|swordsman|ronin', knight: 'knight|soldier|guard',
  wizard: 'wizard|witch|mage|sorcerer'
};
const SPECIES_RE = Object.keys(WORDS).map(k => [k, new RegExp('\\b(' + WORDS[k] + ')s?\\b', 'i')]);
const PALETTE = ['#ff7a2f', '#4fc3f7', '#7bd36b', '#ffd166', '#c77dff', '#ef476f', '#06d6a0', '#f4a259'];

// ---------- drawing one character pose (256x256, feet on the bottom, facing right) ----------
function drawChar(c, sp, pose, f, style) {
  const S = 256;
  c.clearRect(0, 0, S, S);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const INK = '#1d1d2b';
  const k = sp.small ? 0.74 : sp.big ? 1.1 : 1;
  let rot = 0, lean = 0, legA = 0, armA = 0, bob = 0, mouth = false, alpha = 1, dx = 0, dy = 0;
  switch (pose) {
    case 'walk': legA = Math.sin(f * Math.PI / 2) * 0.55; armA = -legA; bob = -Math.abs(Math.cos(f * Math.PI / 2)) * 5; break;
    case 'run': legA = (f % 2 ? 1 : -1) * 0.95; armA = -legA; lean = 0.2; bob = f % 2 ? -12 : -2; break;
    case 'trip': rot = 0.95; legA = 0.7; armA = 1.3; dx = -45; break;
    case 'ground': rot = 1.5; dx = -60; dy = -44; break;
    case 'laugh': mouth = true; bob = f % 2 ? -9 : -2; lean = -0.12; armA = 0.5; break;
    case 'vanish': alpha = 0.4; bob = -10; break;
    case 'idle': bob = -3; break;
    case 'talk': mouth = true; break;
    case 'angry': lean = 0.1; bob = -2; break;
    case 'sad': lean = 0.12; bob = 2; break;
    case 'shock': bob = -8; armA = 0.9; break;
  }
  c.save();
  c.globalAlpha = alpha;
  c.translate(128 + dx, 248 + dy);
  c.scale(k, k);
  c.rotate(rot + lean);
  c.translate(0, bob);

  const col = sp.col || sp.shirt, belly = sp.belly || shade(col, 1.2), dark = shade(col, 0.78);
  const stroke = (w) => { c.lineWidth = w || 6; c.strokeStyle = INK; c.stroke(); };
  const ell = (x, y, rx, ry, fill, w) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = fill; c.fill(); if (w !== 0) stroke(w || 6); };
  const limb = (x1, y1, x2, y2, fill, w) => { c.lineWidth = (w || 15) + 7; c.strokeStyle = INK; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.lineWidth = w || 15; c.strokeStyle = fill; c.stroke(); };

  // legs
  const hipY = -58, L = 56, lc = sp.human ? '#2d3142' : dark;
  const back = -legA, front = legA;
  limb(-10, hipY, -10 + Math.sin(back) * L, hipY + Math.cos(back) * L, lc, 15);
  c.fillStyle = INK; ell(-10 + Math.sin(back) * L + 5, hipY + Math.cos(back) * L, 15, 8, sp.human ? '#222' : dark);
  // tail
  if (sp.tail && sp.tail !== 'none') {
    c.beginPath();
    if (sp.tail === 'bushy') { c.moveTo(-30, -80); c.quadraticCurveTo(-95, -70, -85, -150); c.quadraticCurveTo(-60, -110, -30, -105); c.closePath(); c.fillStyle = col; c.fill(); stroke(6); ell(-84, -142, 12, 16, '#fff', 4); }
    else if (sp.tail === 'long' || sp.tail === 'thin') { c.moveTo(-34, -80); c.quadraticCurveTo(-90, -80, -80, -140); c.lineWidth = sp.tail === 'thin' ? 9 : 14; c.strokeStyle = INK; c.stroke(); c.lineWidth = sp.tail === 'thin' ? 4 : 8; c.strokeStyle = col; c.stroke(); }
    else if (sp.tail === 'spike') { c.moveTo(-34, -70); c.lineTo(-90, -60); c.lineTo(-40, -95); c.closePath(); c.fillStyle = dark; c.fill(); stroke(6); }
    else if (sp.tail === 'feather') { c.moveTo(-34, -90); c.lineTo(-92, -112); c.lineTo(-84, -76); c.closePath(); c.fillStyle = dark; c.fill(); stroke(6); }
    else { ell(-44, -80, 13, 13, belly); }
  }
  // body
  if (sp.human) {
    c.beginPath(); c.roundRect ? c.roundRect(-34, -122, 68, 74, 22) : c.rect(-34, -122, 68, 74);
    c.fillStyle = col; c.fill(); stroke(6);
    if (sp.helmet) { c.beginPath(); c.rect(-34, -86, 68, 10); c.fillStyle = '#ffd166'; c.fill(); stroke(4); }
  } else if (sp.robot) {
    c.beginPath(); c.roundRect ? c.roundRect(-38, -132, 76, 82, 12) : c.rect(-38, -132, 76, 82);
    c.fillStyle = col; c.fill(); stroke(6);
    c.beginPath(); c.rect(-18, -112, 36, 30); c.fillStyle = '#3b4a5a'; c.fill(); stroke(4);
    ell(-6, -97, 5, 5, '#ffd166', 0); ell(8, -97, 5, 5, '#ef476f', 0);
  } else {
    ell(0, -96, 42, 46, col, 6);
    ell(10, -88, 25, 32, belly, 0);
    if (sp.spots) [[-14, -110, 12, 16], [16, -84, 10, 12], [-8, -72, 9, 10]].forEach(a => ell(a[0], a[1], a[2], a[3], '#2b2b3a', 0));
  }
  // front leg
  limb(10, hipY, 10 + Math.sin(front) * L, hipY + Math.cos(front) * L, lc, 15);
  ell(10 + Math.sin(front) * L + 6, hipY + Math.cos(front) * L, 15, 8, sp.human ? '#222' : dark);
  // head
  const hx = 14 + (pose === 'laugh' ? -4 : 0), hy = -160, hr = sp.big ? 40 : 36;
  if (sp.ears === 'point') { [[-14, 0.0], [14, 0.0]].forEach(([ox]) => { c.beginPath(); c.moveTo(hx + ox - 15, hy - 20); c.lineTo(hx + ox + (ox < 0 ? -8 : 10), hy - 66); c.lineTo(hx + ox + 15, hy - 24); c.closePath(); c.fillStyle = col; c.fill(); stroke(6); }); }
  if (sp.ears === 'long') { [[-10], [14]].forEach(([ox]) => { ell(hx + ox, hy - 62, 11, 36, col, 6); ell(hx + ox, hy - 62, 5, 26, '#ffb5c5', 0); }); }
  if (sp.ears === 'round') { ell(hx - 18, hy - 28, 15, 15, col, 6); ell(hx + 16, hy - 28, 15, 15, col, 6); ell(hx - 18, hy - 28, 7, 7, '#ffb5c5', 0); }
  if (sp.ears === 'horn') { [[-16], [16]].forEach(([ox]) => { c.beginPath(); c.moveTo(hx + ox - 9, hy - 28); c.lineTo(hx + ox, hy - 64); c.lineTo(hx + ox + 9, hy - 28); c.closePath(); c.fillStyle = '#ffe9a8'; c.fill(); stroke(5); }); }
  if (sp.ears === 'tuft') { c.beginPath(); c.moveTo(hx - 6, hy - 32); c.lineTo(hx + 4, hy - 56); c.lineTo(hx + 12, hy - 32); c.closePath(); c.fillStyle = dark; c.fill(); stroke(5); }
  if (sp.ears === 'antenna') { c.beginPath(); c.moveTo(hx, hy - 34); c.lineTo(hx, hy - 60); stroke(6); ell(hx, hy - 64, 8, 8, '#ef476f', 5); }
  if (sp.ears === 'floppy') { ell(hx - 24, hy - 4, 14, 30, dark, 6); }

  if (sp.mane) ell(hx - 4, hy, hr + 16, hr + 14, '#b9742a', 6);
  if (sp.robot) { c.beginPath(); c.roundRect ? c.roundRect(hx - 34, hy - 30, 68, 58, 12) : c.rect(hx - 34, hy - 30, 68, 58); c.fillStyle = col; c.fill(); stroke(6); }
  else ell(hx, hy, hr, hr - 2, sp.human ? sp.skin : col, 6);
  if (sp.human) {
    // hair
    if (sp.hat) { c.beginPath(); c.moveTo(hx - 44, hy - 24); c.lineTo(hx + 2, hy - 100); c.lineTo(hx + 44, hy - 24); c.closePath(); c.fillStyle = sp.shirt; c.fill(); stroke(6); }
    else if (sp.helmet) { c.beginPath(); c.arc(hx, hy - 4, hr + 3, Math.PI, 0); c.closePath(); c.fillStyle = '#b8c0cc'; c.fill(); stroke(6); }
    else {
      c.beginPath(); c.arc(hx, hy - 4, hr + 2, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); c.fillStyle = sp.hair; c.fill(); stroke(6);
      if (style === 'anime') { for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(hx + i * 14 - 8, hy - hr + 4); c.lineTo(hx + i * 16 + 4, hy - hr - 26 + Math.abs(i) * 6); c.lineTo(hx + i * 14 + 12, hy - hr + 6); c.closePath(); c.fillStyle = sp.hair; c.fill(); stroke(4); } }
      if (sp.long) { ell(hx - 30, hy + 10, 12, 34, sp.hair, 5); }
      if (sp.topknot) { ell(hx - 4, hy - hr - 12, 11, 11, sp.hair, 5); }
    }
    if (sp.mask) { c.beginPath(); c.rect(hx - hr, hy - 12, hr * 2, 22); c.fillStyle = '#2a2a35'; c.fill(); stroke(4); }
  }
  if (sp.snout) { ell(hx + 32, hy + 8, 20 * sp.snout + 8, 14, belly, 6); ell(hx + 32 + 18 * sp.snout, hy + 2, 6, 5, INK, 0); }
  if (sp.beak) { c.beginPath(); c.moveTo(hx + 30, hy + 2); c.lineTo(hx + 58, hy + 10); c.lineTo(hx + 30, hy + 20); c.closePath(); c.fillStyle = '#ffb703'; c.fill(); stroke(5); }
  // eyes
  const ex = hx + 14, ey = hy - 8;
  if (sp.robot) { ell(ex - 14, ey + 4, 9, 9, '#80ffea', 4); ell(ex + 10, ey + 4, 9, 9, '#80ffea', 4); }
  else if (style === 'anime' && sp.human) { ell(ex, ey, 11, 15, '#fff', 4); ell(ex + 2, ey + 2, 8, 12, sp.shirt, 0); ell(ex + 3, ey - 3, 3.5, 3.5, '#fff', 0); ell(ex - 20, ey, 9, 13, '#fff', 4); ell(ex - 18, ey + 2, 6, 10, sp.shirt, 0); }
  else { ell(ex, ey, 10, 13, '#fff', 5); ell(ex + 3, ey + 1, 4.5, 6, INK, 0); ell(ex - 16, ey, 9, 12, '#fff', 5); ell(ex - 13, ey + 1, 4, 5.5, INK, 0); }
  // eyebrows for expressions
  if (pose === 'angry') { c.beginPath(); c.moveTo(ex - 28, ey - 18); c.lineTo(ex - 6, ey - 8); c.moveTo(ex - 2, ey - 8); c.lineTo(ex + 20, ey - 20); stroke(6); }
  if (pose === 'sad') { c.beginPath(); c.moveTo(ex - 28, ey - 8); c.lineTo(ex - 8, ey - 18); c.moveTo(ex - 2, ey - 18); c.lineTo(ex + 20, ey - 8); stroke(5); ell(ex + 6, ey + 22, 4, 8, '#6ec6ff', 0); }
  if (pose === 'shock') { c.beginPath(); c.moveTo(ex - 28, ey - 24); c.quadraticCurveTo(ex - 16, ey - 34, ex - 4, ey - 24); c.moveTo(ex, ey - 24); c.quadraticCurveTo(ex + 12, ey - 34, ex + 24, ey - 24); stroke(5); }
  // mouth
  c.beginPath();
  if (pose === 'angry') { c.moveTo(hx + 4, hy + 28); c.quadraticCurveTo(hx + 18, hy + 18, hx + 32, hy + 28); stroke(5); }
  else if (pose === 'sad') { c.moveTo(hx + 6, hy + 30); c.quadraticCurveTo(hx + 18, hy + 20, hx + 30, hy + 30); stroke(4); }
  else if (pose === 'shock') { c.ellipse(hx + 18, hy + 24, 8, 12, 0, 0, 7); c.fillStyle = '#7a1f2b'; c.fill(); stroke(4); }
  else if (mouth || pose === 'trip') { c.ellipse(hx + 18, hy + 22, 11, mouth ? 11 : 7, 0, 0, 7); c.fillStyle = '#7a1f2b'; c.fill(); stroke(4); }
  else { c.moveTo(hx + 6, hy + 22); c.quadraticCurveTo(hx + 18, hy + 30, hx + 30, hy + 20); stroke(4); }
  // arm
  limb(12, -108, 12 + Math.sin(armA) * 44, -108 + Math.cos(armA) * 44, sp.human ? sp.skin : col, 13);
  c.restore();
}

// ---------- backgrounds (tile sideways without a seam) ----------
const SETTINGS = {
  forest: { re: /forest|wood|jungle|park|garden|meadow|field|village|farm/i, top: '#8fd3ff', bot: '#d9f5ff', ground: '#5fae4a', night: ['#10203f', '#27456b', '#2c5a3c'] },
  city:   { re: /city|town|street|road|building|rooftop|market|school|downtown/i, top: '#7cc4ff', bot: '#ffe6c7', ground: '#5b6070', night: ['#0b1030', '#3b2f6b', '#2c2f3f'] },
  beach:  { re: /beach|sea|ocean|island|pirate|ship|shore|lake|river/i, top: '#6ad0ff', bot: '#d6f6ff', ground: '#f2d49b', night: ['#0b1c3a', '#2a4f86', '#8a7a58'] },
  space:  { re: /space|moon|planet|galaxy|star|rocket|alien|mars/i, top: '#050818', bot: '#20164a', ground: '#8a8a99', night: ['#050818', '#20164a', '#6c6c7c'] },
  castle: { re: /castle|palace|kingdom|dungeon|temple|tower|cave/i, top: '#a9b7ff', bot: '#f0e6ff', ground: '#8c8580', night: ['#101030', '#352a66', '#4c4846'] },
  desert: { re: /desert|sand|dune|canyon|pyramid|wild west|western/i, top: '#ffd08a', bot: '#fff0cc', ground: '#e8b970', night: ['#1d1030', '#6b3a4f', '#8a6a46'] },
  snow:   { re: /snow|ice|winter|arctic|mountain|north pole/i, top: '#a8d8ff', bot: '#f3fbff', ground: '#f5fbff', night: ['#0b1635', '#33508a', '#cfe0f0'] },
  underwater: { re: /underwater|under the sea|aquarium|coral|fish tank|deep sea/i, top: '#1a78c2', bot: '#7fd6ff', ground: '#e8d7a3', night: ['#06203f', '#0f4c7a', '#8a7c58'] },
  volcano: { re: /volcano|lava|inferno|hell|fire land/i, top: '#4a1414', bot: '#ff7a2f', ground: '#3b2a2a', night: ['#1a0808', '#6b2a18', '#2a1c1c'] },
  graveyard: { re: /graveyard|haunted|cemetery|spooky|ghost town|tomb/i, top: '#3a3a5c', bot: '#8c7aa8', ground: '#4d5a49', night: ['#0a0a1e', '#2a2548', '#2f3a2e'] },
  room:   { re: /room|house|home|kitchen|bedroom|indoor|inside|lab|office|shop/i, top: '#f7d9a0', bot: '#f7d9a0', ground: '#b5835a', night: ['#2a2036', '#2a2036', '#5a3f2e'] }
};

function drawBackground(setting, night, seed, sunset) {
  const W = 1024, H = 576, G = 430, c = mk(W, H).getContext('2d');
  const R = rng(seed), S = SETTINGS[setting] || SETTINGS.forest;
  const top = night ? S.night[0] : sunset ? '#ff7e5f' : S.top, bot = night ? S.night[1] : sunset ? '#ffd6a0' : S.bot, gr = night ? S.night[2] : S.ground;
  const g = c.createLinearGradient(0, 0, 0, G); g.addColorStop(0, top); g.addColorStop(1, bot);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const wrap = (x, fn) => { fn(x); fn(x - W); fn(x + W); };
  // sky objects
  if (setting === 'space' || night) { for (let i = 0; i < 70; i++) { const x = R() * W, y = R() * (G - 40), r = 0.8 + R() * 1.8; c.fillStyle = 'rgba(255,255,255,' + (0.5 + R() * 0.5) + ')'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
  if (setting === 'space') { [[200, 120, 70, '#ef476f'], [780, 160, 40, '#ffd166']].forEach(([x, y, r, col]) => { wrap(x, xx => { c.fillStyle = col; c.beginPath(); c.arc(xx, y, r, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.arc(xx + r * .3, y + r * .2, r * .8, 0, 7); c.fill(); }); }); }
  else if (night) { c.fillStyle = '#fff6c9'; c.beginPath(); c.arc(760, 110, 46, 0, 7); c.fill(); c.fillStyle = top; c.beginPath(); c.arc(778, 100, 40, 0, 7); c.fill(); }
  else if (setting !== 'room' && setting !== 'underwater') { const sy = sunset ? 300 : 100; c.fillStyle = sunset ? '#fff0a0' : '#fff3a8'; c.beginPath(); c.arc(220, sy, sunset ? 70 : 52, 0, 7); c.fill(); c.fillStyle = 'rgba(255,243,168,.35)'; c.beginPath(); c.arc(220, sy, sunset ? 110 : 78, 0, 7); c.fill(); }
  if (setting !== 'space' && setting !== 'room' && setting !== 'underwater') { for (let i = 0; i < 5; i++) { const x = R() * W, y = 50 + R() * 140, s = 0.7 + R() * 0.8; wrap(x, xx => { c.fillStyle = night ? 'rgba(180,190,230,.35)' : 'rgba(255,255,255,.92)'; [[0, 0, 34], [30, 6, 28], [-30, 8, 26], [10, -14, 26]].forEach(([ox, oy, r]) => { c.beginPath(); c.arc(xx + ox * s, y + oy * s, r * s, 0, 7); c.fill(); }); }); } }
  // far layer
  const far = night ? shade(gr, 0.7) : shade(gr, 0.85);
  if (setting === 'city') { for (let x = 0; x < W; x += 70) { const h = 120 + R() * 170; c.fillStyle = night ? '#241f45' : '#9aa8c4'; c.fillRect(x, G - h, 60, h); c.fillStyle = night ? '#ffd166' : '#dfe7f5'; for (let wy = G - h + 12; wy < G - 16; wy += 24) for (let wx = x + 8; wx < x + 52; wx += 18) if (R() > .35) c.fillRect(wx, wy, 9, 12); } }
  else if (setting === 'castle') { for (let i = 0; i < 4; i++) { const x = 100 + i * 250 + R() * 60, h = 150 + R() * 100; c.fillStyle = night ? '#2a2550' : '#b7bdd6'; c.fillRect(x, G - h, 70, h); for (let k = 0; k < 4; k++) c.fillRect(x + k * 20 - 2, G - h - 14, 12, 16); c.beginPath(); c.moveTo(x - 8, G - h - 14); c.lineTo(x + 35, G - h - 70); c.lineTo(x + 78, G - h - 14); c.fillStyle = '#ef476f'; c.fill(); c.fillStyle = '#1d1d2b'; c.fillRect(x + 28, G - 60, 14, 30); } }
  else if (setting === 'desert') { c.fillStyle = far; for (let x = -100; x < W + 100; x += 330) { c.beginPath(); c.moveTo(x, G); c.quadraticCurveTo(x + 165, G - 130, x + 330, G); c.fill(); } c.fillStyle = night ? '#6b4a3a' : '#d9a85c'; c.beginPath(); c.moveTo(700, G); c.lineTo(790, G - 120); c.lineTo(880, G); c.fill(); }
  else if (setting === 'beach') { c.fillStyle = night ? '#1b3a6b' : '#3fb1e8'; c.fillRect(0, G - 90, W, 90); c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 14; i++) c.fillRect(R() * W, G - 80 + R() * 70, 50 + R() * 40, 3); }
  else if (setting === 'room') { c.fillStyle = night ? '#3a2a4a' : '#ffe7b0'; c.fillRect(0, 0, W, G); c.fillStyle = night ? '#162040' : '#9be0ff'; c.fillRect(140, 70, 200, 160); c.fillStyle = '#fff'; c.fillRect(236, 70, 8, 160); c.fillRect(140, 146, 200, 8); c.fillStyle = '#8b5e3c'; c.fillRect(600, 90, 220, 18); c.fillStyle = '#e07a5f'; c.fillRect(630, 40, 30, 50); c.fillStyle = '#81b29a'; c.fillRect(700, 55, 30, 35); }
  else if (setting === 'underwater') { c.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 6; i++) { const x = i * 190 + R() * 60; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 70, 0); c.lineTo(x + 20, G); c.lineTo(x - 90, G); c.closePath(); c.fill(); } c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(R() * W, R() * G, 2 + R() * 6, 0, 7); c.fill(); } }
  else if (setting !== 'space') { c.fillStyle = far; for (let x = -150; x < W + 150; x += 300) { c.beginPath(); c.moveTo(x, G); c.quadraticCurveTo(x + 150, G - (setting === 'snow' ? 200 : 130), x + 300, G); c.fill(); } }
  // ground
  c.fillStyle = gr; c.fillRect(0, G, W, H - G);
  c.fillStyle = shade(gr, 0.88); c.fillRect(0, G, W, 10);
  c.fillStyle = shade(gr, 1.12); for (let i = 0; i < 30; i++) { const x = R() * W; c.fillRect(x, G + 24 + R() * 110, 26 + R() * 40, 4); }
  // mid props
  const props = 6;
  for (let i = 0; i < props; i++) {
    const x = (i + 0.3 + R() * 0.4) * (W / props), s = 0.8 + R() * 0.7;
    wrap(x, xx => {
      if (setting === 'forest') { c.fillStyle = '#7a4e2b'; c.fillRect(xx - 9 * s, G - 70 * s, 18 * s, 72 * s); c.fillStyle = night ? '#1f5a3a' : '#2f9e44'; [[0, -110, 52], [-26, -82, 38], [26, -82, 38]].forEach(([ox, oy, r]) => { c.beginPath(); c.arc(xx + ox * s, G + oy * s, r * s, 0, 7); c.fill(); }); }
      else if (setting === 'snow') { c.fillStyle = '#2d6a4f'; for (let t = 0; t < 3; t++) { c.beginPath(); c.moveTo(xx - (50 - t * 10) * s, G - t * 44 * s); c.lineTo(xx, G - (66 + t * 44) * s); c.lineTo(xx + (50 - t * 10) * s, G - t * 44 * s); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(xx - 16 * s, G - (50 + t * 44) * s); c.lineTo(xx, G - (66 + t * 44) * s); c.lineTo(xx + 16 * s, G - (50 + t * 44) * s); c.fill(); c.fillStyle = '#2d6a4f'; } }
      else if (setting === 'beach') { c.strokeStyle = '#7a4e2b'; c.lineWidth = 9 * s; c.beginPath(); c.moveTo(xx, G); c.quadraticCurveTo(xx + 20 * s, G - 70 * s, xx + 6 * s, G - 120 * s); c.stroke(); c.fillStyle = '#2f9e44'; for (let l = 0; l < 5; l++) { c.beginPath(); c.ellipse(xx + 6 * s + (l - 2) * 22 * s, G - 124 * s, 30 * s, 8 * s, (l - 2) * 0.5, 0, 7); c.fill(); } }
      else if (setting === 'desert') { c.fillStyle = '#4d9a58'; c.fillRect(xx - 7 * s, G - 80 * s, 14 * s, 82 * s); c.fillRect(xx - 28 * s, G - 56 * s, 22 * s, 10 * s); c.fillRect(xx - 28 * s, G - 74 * s, 10 * s, 28 * s); c.fillRect(xx + 6 * s, G - 44 * s, 24 * s, 10 * s); c.fillRect(xx + 20 * s, G - 66 * s, 10 * s, 30 * s); }
      else if (setting === 'city') { c.fillStyle = '#ffd166'; c.fillRect(xx - 3, G - 120 * s, 6, 122 * s); c.beginPath(); c.arc(xx, G - 124 * s, 12, 0, 7); c.fill(); }
      else if (setting === 'castle') { c.fillStyle = '#6b6560'; c.fillRect(xx - 14 * s, G - 50 * s, 28 * s, 52 * s); c.fillStyle = '#ff9f1c'; c.beginPath(); c.arc(xx, G - 58 * s, 9 * s, 0, 7); c.fill(); }
      else if (setting === 'space') { c.fillStyle = '#6c6c7c'; c.beginPath(); c.ellipse(xx, G + 30, 50 * s, 12 * s, 0, 0, 7); c.fill(); c.fillStyle = '#555566'; c.beginPath(); c.ellipse(xx, G + 30, 30 * s, 7 * s, 0, 0, 7); c.fill(); }
      else if (setting === 'underwater') { c.strokeStyle = '#2f9e44'; c.lineWidth = 9 * s; for (let b = -1; b <= 1; b++) { c.beginPath(); c.moveTo(xx + b * 14, G + 4); c.bezierCurveTo(xx + b * 14 - 30, G - 40 * s, xx + b * 14 + 30, G - 80 * s, xx + b * 14, G - (110 + b * 14) * s); c.stroke(); } }
      else if (setting === 'volcano') { c.fillStyle = '#2a1c1c'; c.beginPath(); c.moveTo(xx - 50 * s, G); c.lineTo(xx - 8 * s, G - 150 * s); c.lineTo(xx + 50 * s, G); c.fill(); c.fillStyle = '#ff7a2f'; c.beginPath(); c.moveTo(xx - 8 * s, G - 150 * s); c.lineTo(xx - 2 * s, G - 60 * s); c.lineTo(xx + 8 * s, G - 120 * s); c.fill(); }
      else if (setting === 'graveyard') { c.fillStyle = '#9aa0aa'; c.beginPath(); c.moveTo(xx - 22 * s, G); c.lineTo(xx - 22 * s, G - 60 * s); c.arc(xx, G - 60 * s, 22 * s, Math.PI, 0); c.lineTo(xx + 22 * s, G); c.fill(); c.strokeStyle = '#1d1d2b'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#6b707c'; c.fillRect(xx - 3, G - 66 * s, 6, 28 * s); c.fillRect(xx - 12, G - 54 * s, 24, 6); }
      else if (setting === 'room') { if (i % 2 === 0) { c.fillStyle = '#c1666b'; c.fillRect(xx - 40 * s, G - 60 * s, 80 * s, 62 * s); c.fillStyle = '#a24e53'; c.fillRect(xx - 40 * s, G - 60 * s, 80 * s, 10); } }
    });
  }
  return c.canvas;
}

function drawLight(night) {
  const c = mk(256, 144), x = c.getContext('2d');
  const g = x.createRadialGradient(60, 30, 4, 60, 30, 190);
  g.addColorStop(0, night ? 'rgba(120,140,255,.55)' : 'rgba(255,240,170,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 144); return c;
}

// ---------- reading the prompt ----------
const STOP = new Set('The A An And Then But When While After Before Suddenly Meanwhile Next In On At It He She They We His Her Their One Once Soon Finally Later Now Not No Yes If As Of To Is Was Are'.split(' '));
const ACTIONS = [
  ['chase', /\b(chase|chases|chased|chasing|follow|follows|following|hunt|hunts|pursue|catch|catches)\b/i],
  ['fight', /\b(fight|fights|fighting|battle|battles|punch|kick|attack|attacks|duel|clash|hit|hits|slash|strike|boxing)\b/i],
  ['trip', /\b(fall|falls|fell|trip|trips|tripped|slip|slips|crash|crashes|bonk|stumble|stumbles|jump|jumps|leap|leaps|bump)\b/i],
  ['vanish', /\b(vanish|vanishes|disappear|disappears|teleport|hide|hides|poof|fade|escape magic)\b/i],
  ['angry', /\b(angry|mad|furious|growl|growls|glare|glares|rage|annoyed|face off|faces off|threaten)\b/i],
  ['shock', /\b(shock|shocked|surprised|surprise|gasp|gasps|scared|afraid|terrified|scream|screams|wow|appears)\b/i],
  ['laugh', /\b(laugh|laughs|giggle|dance|dances|dancing|celebrate|celebrates|party|cheer|cheers|win|wins|joke|happy|smile|smiles|sing|sings)\b/i],
  ['sad', /\b(sad|cry|cries|crying|sob|lonely|upset|sorry|lose|loses|lost)\b/i],
  ['run', /\b(run|runs|running|ran|dash|sprint|race|races|flee|flees|rush|speed|zoom|fly|flies)\b/i],
  ['walk', /\b(walk|walks|walking|stroll|wander|go|goes|enter|enters|travel|sneak|march|arrive|arrives|explore|explores)\b/i],
  ['stand', /\b(stand|stands|stop|stops|stare|stares|look|looks|watch|watches|wait|waits|talk|talks|say|says|sleep|sleeps|sit|sits|think|thinks|discover|discovers|find|finds|meet|meets)\b/i]
];
const MOODS = [['sad', /\b(sad|cry|cries|rain|lonely|alone|miss|lost)\b/i], ['tense', /\b(scary|dark|ghost|monster|danger|sneak|shadow|night|cave)\b/i], ['epic', /\b(epic|dragon|final|hero|destiny|legend|kingdom|battle)\b/i], ['action', /\b(fight|chase|run|race|attack|escape|rush|dash)\b/i], ['happy', /\b(happy|party|dance|funny|laugh|celebrate|joke|sing)\b/i]];
const WEATHER = [['storm', /storm|thunder|lightning/i], ['rain', /\brain|rainy|drizzle|monsoon/i], ['snow', /snowing|snowfall|blizzard|snowy|snow/i], ['fog', /\bfog|mist|foggy/i]];
const SUNSET_RE = /sunset|sunrise|dusk|dawn|golden hour/i;
const SFX_FOR = { angry: 'dramaticSting', sad: 'wind', shock: 'sweatDrop', run: 'whoosh', chase: 'whoosh', fight: 'impact', trip: 'impact', vanish: 'sparkle', walk: 'footstep', laugh: 'bell', stand: null };

function findSetting(t, fallback) { for (const k in SETTINGS) if (SETTINGS[k].re.test(t)) return k; return fallback; }

function parse(text, opts) {
  opts = opts || {};
  const raw = (text || '').replace(/\s+/g, ' ').trim() || 'A boy named Leo walks through a forest. A fox runs away. Leo chases the fox. They laugh together.';
  const chars = [];
  const addChar = (name, species) => {
    name = String(name || species).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || species;
    if (chars.find(c => c.name === name) || chars.length >= 4) return chars.find(c => c.name === name);
    const sp = Object.assign({}, SPECIES[species] || SPECIES.boy);
    if (!sp.human && chars.length) sp.col = sp.col; // keep species colour
    const c = { name, species, sp, label: name.charAt(0).toUpperCase() + name.slice(1) };
    chars.push(c); return c;
  };
  // names: "named X", "called X", or a capitalised word that is not at the start of a sentence
  const names = [];
  let m; const reNamed = /\b(?:named|called)\s+([A-Z][a-z]+)/g;
  while ((m = reNamed.exec(raw))) names.push({ n: m[1], i: m.index });
  const reCap = /(?:[a-z,;]\s+)([A-Z][a-z]{1,11})\b/g;
  while ((m = reCap.exec(raw))) if (!STOP.has(m[1]) && !names.find(x => x.n === m[1])) names.push({ n: m[1], i: m.index });
  // species in order of appearance
  const seen = [];
  for (const [k, re] of SPECIES_RE) { const g = raw.match(re); if (g) seen.push({ k, i: raw.search(re) }); }
  seen.sort((a, b) => a.i - b.i);
  const used = new Set();
  seen.forEach(s => {
    const nm = names.find(x => !used.has(x.n) && x.i >= s.i - 40 && x.i <= s.i + 40);
    if (nm) used.add(nm.n);
    addChar(nm ? nm.n : s.k, s.k);
  });
  names.forEach(x => { if (!used.has(x.n) && chars.length < 4) addChar(x.n, chars.length % 2 ? 'girl' : 'boy'); });
  if (!chars.length) { addChar('leo', 'boy'); addChar('fox', 'fox'); }
  if (chars.length === 1) addChar(chars[0].species === 'fox' ? 'buddy' : 'fox', chars[0].species === 'fox' ? 'cat' : 'fox');
  const COL = { red: '#e5484d', blue: '#3a86ff', green: '#4cc35a', yellow: '#ffd166', purple: '#9b5de5', pink: '#ff8fb1', orange: '#ff7a2f', black: '#2b2d42', white: '#f4f4f8', brown: '#8a5a3b', golden: '#f2b632', silver: '#b8c0cc', grey: '#9aa0aa', gray: '#9aa0aa' };
  chars.forEach(c => {
    const w = WORDS[c.species] || c.species;
    const mc = raw.match(new RegExp('\\b(' + Object.keys(COL).join('|') + ')\\s+(?:[a-z]+\\s+)?(?:' + w + '|' + c.label + ')\\b', 'i'));
    if (mc) { const col = COL[mc[1].toLowerCase()]; if (c.sp.human) c.sp.shirt = col; else { c.sp.col = col; c.sp.belly = shade(col, 1.35); } }
    const ms = raw.match(new RegExp('\\b(big|giant|huge|large|tiny|little|small)\\s+(?:[a-z]+\\s+)?(?:' + w + '|' + c.label + ')\\b', 'i'));
    if (ms) { if (/tiny|little|small/i.test(ms[1])) { c.sp.small = true; c.sp.big = false; } else { c.sp.big = true; c.sp.small = false; } }
  });
  const style = opts.style || (/\b(anime|manga|ninja|samurai|shinobi|senpai|chakra)\b/i.test(raw) ? 'anime' : 'cartoon');
  // colours: make same-species characters differ
  chars.forEach((c, i) => { if (!c.sp.human && chars.filter(o => o.species === c.species).length > 1 && c !== chars.find(o => o.species === c.species)) c.sp.col = PALETTE[(i + 2) % PALETTE.length]; });

  // sentences -> beats
  let parts = raw.split(/(?<=[.!?])\s+|\s*;\s*|,?\s+\b(?:then|after that|next|suddenly|meanwhile|finally)\b,?\s*/i).map(s => s && s.trim()).filter(s => s && s.length > 2);
  if (parts.length === 1) parts = parts[0].split(/,\s+(?:and\s+)?|\s+and then\s+/i).filter(s => s.length > 2);
  const global = findSetting(raw, 'forest');
  const night = /\b(night|moon|midnight|dark|evening|stars)\b/i.test(raw);
  let curW = null, curS = false, setting = global;
  const beats = parts.map((p, idx) => {
    const prevSetting = setting; setting = findSetting(p, setting);
    const act = (ACTIONS.find(a => a[1].test(p)) || [idx === 0 ? 'walk' : 'stand'])[0];
    let actors = chars.filter(c => new RegExp('\\b' + c.label + '\\b|\\b(' + (WORDS[c.species] || c.species) + ')s?\\b', 'i').test(p));
    if (/\b(everyone|all|friends|team|crowd)\b/i.test(p)) actors = chars.slice();
    else if (/\b(they|both|together)\b/i.test(p) || !actors.length) actors = chars.slice(0, Math.max(2, actors.length));
    if (act === 'trip' && actors.length > 1) { const vm = p.match(/\b(fall|falls|fell|trip|trips|tripped|slip|slips|stumble|stumbles|crash|crashes)\b/i); if (vm) { const before = p.slice(0, vm.index); let best = null, bi = -1; actors.forEach(c => { const i = before.toLowerCase().lastIndexOf(c.label.toLowerCase()); if (i > bi) { bi = i; best = c; } }); if (best) actors = [best].concat(actors.filter(c => c !== best)); } }
    if (/\balone\b/i.test(p) && actors.length >= 1) actors = actors.slice(0, 1);
    else if (actors.length === 1 && chars.length > 1) actors = actors.concat(chars.filter(c => c !== actors[0]).slice(0, 1));
    const quote = (p.match(/["“]([^"”]{2,90})["”]/) || [])[1];
    const mood = (MOODS.find(x => x[1].test(p)) || [null, null])[0] || (night ? 'tense' : 'peaceful');
    const wNow = (WEATHER.find(w => w[1].test(p)) || [null])[0];
    if (wNow) curW = wNow; else if (setting !== prevSetting) curW = null;
    if (SUNSET_RE.test(p)) curS = true; else if (setting !== prevSetting) curS = false;
    const weather = curW || (setting === 'snow' ? 'snow' : null), sunset = curS;
    return { text: p, act, actors, setting, night, mood, quote, weather, sunset };
  });
  while (beats.length < 3) beats.push({ text: beats.length === 2 ? 'The end.' : 'They go on an adventure.', act: beats.length === 2 ? 'laugh' : 'walk', actors: chars.slice(0, 2), setting: global, night, mood: 'happy' });
  return { chars, beats, style, night, title: (function () { const f = raw.split(/(?<=[.!?])\s/)[0]; return f.length > 64 ? f.slice(0, 61).replace(/\s+\S*$/, '') + '...' : f; })() };
}

// ---------- beats -> scene.json ----------
function buildScenes(plan, targetSeconds, seed) {
  const R = rng(seed || 1), scenes = [], base = plan.beats;
  let total = 0, round = 0;
  const lenFactor = /\b(long|epic|adventure)\b/i.test(plan.title) ? 1.25 : 1;
  while (total < (targetSeconds || 0) || round === 0) {
    base.forEach((b, i) => {
      if (round > 0 && total >= targetSeconds) return;
      const idx = scenes.length, a = b.actors, lead = a[0], other = a[1];
      const nameOf = ch => ch && ch.name;
      if (b.act === 'fight' && other) {
        scenes.push({ id: 's' + (scenes.length + 1), background: 'backgrounds/bg_s' + (scenes.length + 1) + '.png', lighting: 'lights/light_' + (b.night ? 'night' : 'day') + '.png', duration_seconds: 3, camera: 'eye-level',
          characters: [{ name: lead.name, depth: 1, start_x: 330, action: 'angry', face: 'right', pose: 'angry' }, { name: other.name, depth: 0.92, start_x: 700, action: 'angry', face: 'left', pose: 'angry' }],
          caption: lead.label + ' and ' + other.label + ' glare at each other...', quote: null, sfx: 'dramaticSting', mood: 'tense', setting: b.setting, night: b.night, weather: b.weather, sunset: b.sunset, act: 'angry' });
        total += 3;
      }
      const idx2 = scenes.length;
      const dur = Math.round(({ run: 6, chase: 7, fight: 4, trip: 5, laugh: 5, vanish: 5, walk: 7, stand: 5, angry: 4, sad: 5, shock: 4 }[b.act] || 6) * lenFactor);
      const flip = round % 2 === 1, face = flip ? 'left' : 'right';
      const x0 = flip ? 880 : 110, x1 = flip ? 120 : 860;
      const chs = [];
      const put = (ch, o) => chs.push(Object.assign({ name: ch.name, depth: 1 - chs.length * 0.08, face }, o));
      switch (b.act) {
        case 'chase': put(other || lead, { start_x: x0 + (flip ? -170 : 170), action: 'run', walk_to_x: x1, pose: 'run' }); put(lead, { start_x: x0, action: 'run', walk_to_x: x1 - (flip ? -170 : 170), pose: 'run' }); break;
        case 'run': a.forEach(ch => put(ch, { start_x: x0 + chs.length * (flip ? -110 : 110), action: 'run', walk_to_x: x1 - chs.length * (flip ? -110 : 110), pose: 'run' })); break;
        case 'walk': a.forEach(ch => put(ch, { start_x: x0 + chs.length * (flip ? -120 : 120), action: 'walk', walk_to_x: x1 - 200 - chs.length * (flip ? -120 : 120), pose: 'walk' })); break;
        case 'fight': put(lead, { start_x: 60, action: 'run', walk_to_x: 600, face: 'right', pose: 'run' }); if (other) put(other, { start_x: 690, action: 'angry', face: 'left', pose: 'angry' }); break;
        case 'trip': put(lead, { start_x: 300, action: 'trip', face, pose: 'trip' }); if (other) put(other, { start_x: 700, action: 'laugh', face: 'left', pose: 'laugh' }); break;
        case 'vanish': put(lead, { start_x: 420, action: 'vanish', face, pose: 'vanish' }); if (other) put(other, { start_x: 700, action: 'stand', face: 'left', pose: 'stand' }); break;
        case 'laugh': a.forEach(ch => put(ch, { start_x: 330 + chs.length * 190, action: 'laugh', face: chs.length ? 'left' : 'right', pose: 'laugh' })); break;
        case 'angry': case 'sad': case 'shock': a.forEach(ch => put(ch, { start_x: 330 + chs.length * 220, action: chs.length ? (b.act === 'angry' ? 'angry' : 'shock') : b.act, face: chs.length ? 'left' : 'right', pose: b.act })); break;
        default: a.forEach(ch => put(ch, { start_x: 330 + chs.length * 220, action: 'stand', face: chs.length ? 'left' : 'right', pose: 'stand' }));
      }
      scenes.push({ id: 's' + (scenes.length + 1), background: 'backgrounds/bg_s' + (scenes.length + 1) + '.png', lighting: 'lights/light_' + (b.night ? 'night' : 'day') + '.png', duration_seconds: dur, camera: 'eye-level', characters: chs, caption: b.quote ? b.actors[0].label + ': ' + b.quote : b.text, quote: b.quote || null, sfx: SFX_FOR[b.act], mood: b.mood, setting: b.setting, night: b.night, weather: b.weather, sunset: b.sunset, act: b.act });
      total += dur;
      if (b.act === 'fight' && other) {
        scenes.push({ id: 's' + (scenes.length + 1), background: 'backgrounds/bg_s' + (scenes.length + 1) + '.png', lighting: 'lights/light_' + (b.night ? 'night' : 'day') + '.png', duration_seconds: 4, camera: 'eye-level',
          characters: [{ name: lead.name, depth: 1, start_x: 420, action: 'laugh', face: 'right', pose: 'laugh' }, { name: other.name, depth: 0.92, start_x: 600, action: 'trip', face: 'left', pose: 'trip' }],
          caption: other.label + ' is knocked down!', quote: null, sfx: 'impact', mood: 'action', setting: b.setting, night: b.night, weather: b.weather, sunset: b.sunset, act: 'trip' });
        total += 4;
      }
    });
    round++;
    if (round > 40) break;
  }
  return decorate(scenes, plan);
}

function decorate(scenes, plan) {
  scenes.forEach(sc => (sc.characters || []).forEach(c => { const pc = plan.chars.find(o => o.name === c.name); if (pc) c.species = pc.species; if (sc.quote && pc && sc.caption && sc.caption.indexOf(pc.label + ':') === 0 && /^(walk|run)$/.test(c.action)) { c.action = 'stand'; c.pose = 'stand'; delete c.walk_to_x; c.start_x = 330; } }));
  scenes.forEach((sc, i) => {
    const names = sc.characters.map(c => c.name), d = sc.duration_seconds, prev = scenes[i - 1];
    sc.focus = names[0];
    if (prev && prev.setting !== sc.setting) sc.whip = true;
    sc.expr = { angry: 'angry', shock: 'shock', sad: 'sad', laugh: 'laugh' }[sc.act] || 'neutral';
    if (sc.quote && names[0]) { sc.speaker = names[0]; sc.say = sc.quote; sc.speakSecs = Math.max(1.8, sc.quote.length * 0.075); sc.caption = ''; }
    sc.emote = { angry: 'vein', shock: 'shock', sad: 'drops', laugh: 'note' }[sc.act] || null;
    if (['fight', 'chase', 'run'].indexOf(sc.act) >= 0) sc.tilt = true;
    switch (sc.act) {
      case 'angry': sc.shots = d <= 3.5 ? [[0, 'wide'], [1, 'eyes', 'lead'], [2, 'eyes', 'other']] : [[0, 'push'], [1.5, 'eyes', 'lead']]; break;
      case 'shock': sc.shots = [[0, 'pull'], [Math.min(1.3, d - 1), 'eyes', 'lead']]; break;
      case 'sad': sc.shots = [[0, 'push']]; break;
      case 'fight': sc.shots = [[0, 'wide'], [d * 0.4, 'feet'], [d * 0.7, 'wide']]; sc.dust = true; sc.events = [{ t: Math.max(1, d - 0.5), type: 'impact', who: names[1] || names[0] }]; break;
      case 'run': case 'chase': sc.shots = [[0, 'wide'], [d * 0.45, 'feet'], [d * 0.8, 'wide']]; sc.dust = true; sc.events = [{ t: 0.4, type: 'word', text: 'ZOOM!', who: names[0] }]; break;
      case 'trip': { const tr = sc.characters.find(c => c.action === 'trip'); sc.shots = [[0, 'wide'], [1.3, 'push']]; sc.events = [{ t: 0.8, type: 'impact', dizzy: true, who: tr ? tr.name : names[0] }]; break; }
      case 'laugh': sc.spin = 0.3; sc.events = [{ t: 0.6, type: 'word', text: 'HA HA!', who: names[0] }]; break;
      case 'vanish': sc.spin = 0.3; sc.events = [{ t: 1.0, type: 'poof', who: names[0] }]; break;
      case 'stand': sc.spin = 0.3; break;
      default: break;
    }
  });
  scenes.forEach(sc => { const nm = sc.characters.map(c => c.name); (sc.shots || []).forEach(sh => { if (sh[1] === 'eyes') sh[2] = sh[2] === 'other' ? (nm[1] || nm[0]) : nm[0]; }); });
  if (scenes.length) scenes.unshift({ id: 's0', background: '', lighting: 'lights/light_' + (scenes[0].night ? 'night' : 'day') + '.png', duration_seconds: 4, camera: 'eye-level', characters: [], caption: plan.title, quote: null, sfx: null, mood: scenes[0].mood, setting: scenes[0].setting, night: scenes[0].night, act: 'intro', spin: 1, shots: [[0, 'wide']], expr: 'neutral' });
  if (scenes.length > 1) { const last = scenes[scenes.length - 1]; scenes.push({ id: '', background: '', lighting: last.lighting, duration_seconds: 4, camera: 'eye-level', characters: plan.chars.slice(0, 3).map((c, k) => ({ name: c.name, depth: 1 - k * 0.06, start_x: 330 + k * 170, action: 'laugh', face: k ? 'left' : 'right', pose: 'laugh' })), caption: 'THE END', quote: null, sfx: 'bell', mood: 'happy', setting: last.setting, night: last.night, weather: last.weather, sunset: last.sunset, act: 'end', iris: true, shots: [[0, 'pull']], expr: 'laugh', emote: 'note' }); }
  const seenNames = {}; scenes.forEach(sc => { sc.tags = sc.characters.map(c => c.name).filter(n => !seenNames[n] && (seenNames[n] = 1)).map(n => ({ n: n, label: (plan.chars.find(c => c.name === n) || {}).label || n })); });
  scenes.forEach((sc, i) => { sc.id = 's' + (i + 1); sc.background = 'backgrounds/bg_s' + (i + 1) + '.png'; });
  if (scenes.length > 1 && scenes[0].act === 'intro') { const first = scenes[1]; scenes[0].setting = first.setting; scenes[0].night = first.night; scenes[0].weather = first.weather; scenes[0].lighting = first.lighting; scenes[0].characters = (function () { const named = plan.chars.filter(c => new RegExp('\\b' + c.label + '\\b', 'i').test(plan.title)); return (named.length ? named : plan.chars).slice(0, /\balone\b/i.test(plan.title) ? 1 : 2); })().map((c, k) => ({ name: c.name, depth: 1 - k * 0.05, start_x: 420 + k * 220, action: 'stand', face: k ? 'left' : 'right', pose: 'stand' })); scenes[0].shots = [[0, 'push']]; }
  return scenes;
}

// ---------- full build: prompt (+ optional zip files) -> { sceneData, files } ----------
async function build(text, opts, userFiles) {
  opts = opts || {};
  userFiles = userFiles || {};
  const plan = parse(text, opts);
  const seed = hash(text || 'x');
  const scenes = buildScenes(plan, opts.seconds || 0, seed);
  const files = {}, blobs = {}, own = {}, rig = {};
  const add = async (key, canvas) => { const r = await toBlobURL(canvas); files[key] = r.url; blobs[key] = r.blob; };
  // characters
  const POSES = [['stand', 0], ['idle', 0], ['walk', 1], ['walk', 2], ['walk', 3], ['walk', 4], ['run', 1], ['run', 2], ['trip', 0], ['ground', 0], ['laugh', 1], ['laugh', 2], ['vanish', 0], ['angry', 0], ['sad', 0], ['shock', 0], ['talk', 0]];
  for (const ch of plan.chars) {
    const hasOwn = Object.keys(userFiles).some(k => k.indexOf('characters/' + ch.name + '/') === 0);
    if (hasOwn) { own[ch.name] = true; rig[ch.name] = Object.keys(userFiles).some(k => k.indexOf('characters/' + ch.name + '/parts/') === 0 && /torso/.test(k)); continue; }
    for (const [pose, n] of POSES) {
      const cv = mk(256, 256); drawChar(cv.getContext('2d'), ch.sp, pose, n, plan.style);
      await add('characters/' + ch.name + '/' + ch.name + '_' + pose + (n ? '_' + n : '') + '.png', cv);
    }
  }
  // backgrounds and light
  for (let i = 0; i < scenes.length; i++) {
    const key = 'backgrounds/bg_s' + (i + 1) + '.png';
    if (userFiles[key]) continue;
    const cacheKey = scenes[i].setting + (scenes[i].night ? 'N' : 'D') + (scenes[i].sunset ? 'S' : '') + (i % 3);
    if (!build._bg) build._bg = {};
    // identical settings reuse the same drawing within one build to save time
    const dup = scenes.slice(0, i).findIndex((s, j) => (s.setting + (s.night ? 'N' : 'D') + (s.sunset ? 'S' : '') + (j % 3)) === cacheKey);
    if (dup >= 0) { files[key] = files['backgrounds/bg_s' + (dup + 1) + '.png']; blobs[key] = blobs['backgrounds/bg_s' + (dup + 1) + '.png']; continue; }
    await add(key, drawBackground(scenes[i].setting, scenes[i].night, seed + i * 7919, scenes[i].sunset));
  }
  await add('lights/light_day.png', drawLight(false)); await add('lights/light_night.png', drawLight(true));
  Object.keys(userFiles).forEach(k => { files[k] = userFiles[k]; });
  // skeleton characters: real fight moves (punch / kick / block / hit) instead of running in
  scenes.forEach((sc, si) => { if (sc.act === 'fight' && sc.characters && sc.characters.length > 1 && sc.characters.every(c => rig[c.name])) {
    const [a, b] = sc.characters; a.action = a.pose = (si % 2 ? 'kick' : 'punch'); a.start_x = 390; delete a.walk_to_x; a.face = 'right';
    b.action = b.pose = (si % 3 === 0 ? 'block' : 'hit'); b.start_x = 650; delete b.walk_to_x; b.face = 'left'; sc.duration_seconds = Math.max(sc.duration_seconds || 4, 5); sc.hits = 1; sc.events = []; for (let k = 0; ; k++) { const t = (k * 18 + 8) / 24; if (t > sc.duration_seconds - 0.4) break; sc.events.push({ t, type: 'impact', who: b.name }); } sc.dust = false; } });
  // custom pictures: apply size words (big / tiny) through the engine's depth scale
  scenes.forEach(sc => (sc.characters || []).forEach(c => { const pc = plan.chars.find(x => x.name === c.name); if (pc && own[c.name]) { const f = pc.sp.big ? 1.2 : pc.sp.small ? 0.7 : 1, d = c.depth || 1; c.depth = (((0.5 + 0.5 * d) * f) - 0.5) / 0.5; } }));
  const faces = {}; plan.chars.forEach(ch => { faces[ch.name] = { custom: !!own[ch.name], skin: ch.sp.skin || ch.sp.col, iris: ch.sp.human ? ch.sp.shirt : (ch.species === 'cat' || ch.species === 'fox' ? '#ffb703' : '#2b2b3a') }; });
  const sceneData = { faces, fps: 24, canvas_width: 1024, canvas_height: 576, ground_y: 430, title: plan.title, style: plan.style, scenes };
  return { sceneData, files, blobs, plan };
}

// ---------- sound + voice while playing ----------
let musicMood = null;
function onScene(scene, enabled) {
  if (!scene) return;
  try {
    if (enabled && enabled.sfx && root.SFXLibrary && scene.sfx) root.SFXLibrary.play(scene.sfx);
    if (enabled && enabled.music && root.MusicEngine && scene.mood && scene.mood !== musicMood) { musicMood = scene.mood; root.MusicEngine.play(scene.mood, 16); }
    if (enabled && enabled.voice && root.speechSynthesis && (scene.say || scene.caption)) {
      root.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(scene.say || scene.caption); u.rate = 1; u.pitch = scene.quote ? 1.3 : 1; root.speechSynthesis.speak(u);
    }
  } catch (e) { /* sound is optional */ }
}
function stopAudio() { musicMood = null; try { root.MusicEngine && root.MusicEngine.stop(); root.speechSynthesis && root.speechSynthesis.cancel(); } catch (e) {} }

root.ToonMaker = { parse, build, onScene, stopAudio, drawChar, drawBackground, SPECIES, SETTINGS };
})(window);
