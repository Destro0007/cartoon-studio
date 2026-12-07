/* Toon FX: camera shots, 360 degree background spin, eye close-ups, dust, flying props, impact shake, lip flap.
   Plays on top of the Cartoon Studio engine (uses its ctx, drawScene, getLeadCharX, W, H). No AI, no files. */
(function (root) {
'use strict';
const TF = {};
let fx = [], shake = 0, flash = 0, popText = null, fired = {}, sceneKey = null, holdN = 0, wx = [], bolt = 0;
root._tmPan = 0;

function topOf(ch, g, dflt) { return (root.Rig && Rig.has(ch.name, getImg)) ? g - 330 * (0.5 + (ch.depth || 1) * 0.5) - 24 : g - dflt; }
function chX(scene, ch, frame, fps) {
  const action = ch.action || 'stand';
  const delay = Math.round((ch.delay_seconds || 0) * fps);
  const lf = Math.max(0, frame - delay);
  let sx = ch.start_x !== undefined ? ch.start_x : 300, ex = ch.walk_to_x !== undefined ? ch.walk_to_x : sx;
  const walking = (action === 'walk' || action === 'run') && ch.walk_to_x !== undefined;
  if (!walking) { if (sx < 0 || sx > W) sx = W * 0.4; return sx; }
  if (Math.abs(ex - sx) < W * 0.5) { const dir = ex >= sx ? 1 : -1; sx = dir > 0 ? -100 : W + 100; ex = dir > 0 ? W + 100 : -100; }
  const p = Math.min(lf / Math.max(scene.frames - delay, 1), 1), e = p < .5 ? 2 * p * p : -1 + (4 - 2 * p) * p;
  return sx + (ex - sx) * e;
}
function camOffsetOf(scene, frame, fps) {
  const lead = getLeadCharX(scene, frame, fps);
  if (lead === null) return 0;
  return Math.max(-W * 0.7, Math.min(W * 0.7, W * 0.40 - lead));
}
function charByName(scene, name) { const cs = scene._chars || []; return cs.find(c => c.name === name) || cs[0]; }
function shotAt(scene, t) {
  const list = scene.shots || [[0, 'wide']]; let cur = list[0], start = 0;
  for (const s of list) if (t >= s[0]) { cur = s; start = s[0]; }
  return { type: cur[1], who: cur[2], t0: start };
}

// ---------- particles ----------
function puff(x, y, big) { fx.push({ k: 'puff', x, y, vx: (Math.random() - .5) * 2, vy: -0.6 - Math.random() * 0.8, r: big ? 22 : 12, life: 0, max: big ? 26 : 18 }); }
function burst(x, y, setting, dizzy) {
  holdN = 4;
  if (dizzy) for (let i = 0; i < 3; i++) fx.push({ k: 'orbit', cx: x, cy: y - 105, a: i * 2.09, r: 38, life: 0, max: 70 });
  fx.push({ k: 'burst', x, y, r: 10, life: 0, max: 12 });
  for (let i = 0; i < 6; i++) puff(x + (Math.random() - .5) * 120, y + 70, true);
  const kinds = { room: 'plate', desert: 'rock', city: 'plate', castle: 'star', snow: 'ball', beach: 'ball', forest: 'leaf', space: 'rock' };
  const kind = kinds[setting] || 'star', pal = ['#ffd166', '#ef476f', '#06d6a0', '#4fc3f7', '#c77dff'];
  for (let i = 0; i < 9; i++) fx.push({ k: kind, x, y: y - 20, vx: (Math.random() - .5) * 18, vy: -9 - Math.random() * 10, r: 9 + Math.random() * 9, rot: Math.random() * 6, vr: (Math.random() - .5) * .5, life: 0, max: 90, bounce: 0, col: pal[i % pal.length] });
  shake = 14; flash = 3;
  popText = { t: ['POW!', 'BONK!', 'WHAM!', 'SMACK!'][Math.floor(Math.random() * 4)], x, y: y - 90, life: 0 };
}
function star5(c, x, y, R, r, rot) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, rr = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); }
function poof(x, y) { for (let i = 0; i < 12; i++) fx.push({ k: 'puff', x: x + (Math.random() - .5) * 90, y: y + (Math.random() - .5) * 90, vx: (Math.random() - .5) * 3, vy: -1 - Math.random(), r: 26, life: 0, max: 34 }); flash = 2; popText = { t: 'POOF!', x, y: y - 70, life: 0 }; }
function stepFx(g) {
  for (const p of fx) {
    p.life++;
    if (p.k === 'orbit') { p.a += 0.28; continue; }
    if (p.k === 'puff') { p.x += p.vx; p.y += p.vy; p.r += 0.9; }
    else if (p.k === 'burst') { p.r += 11; }
    else { p.vy += p.k === 'drop' ? 0.5 : 0.9; p.x += p.vx; p.y += p.vy; p.rot += p.vr; if (p.y > g + 40 && p.bounce < 2) { p.y = g + 40; p.vy *= -0.5; p.vx *= 0.7; p.bounce++; } }
  }
  fx = fx.filter(p => p.life < p.max);
}
function drawFx(c) {
  for (const p of fx) {
    const a = 1 - p.life / p.max;
    c.save(); c.globalAlpha = Math.max(0, p.k === 'puff' ? a * 0.8 : p.k === 'burst' ? a : Math.min(1, a * 2));
    c.lineJoin = 'round'; c.strokeStyle = '#1d1d2b'; c.lineWidth = 4;
    if (p.k === 'orbit') { c.fillStyle = '#ffd400'; star5(c, p.cx + Math.cos(p.a) * p.r * 1.5, p.cy + Math.sin(p.a) * p.r * 0.5, 11, 5, p.a); c.fill(); c.stroke(); }
    else if (p.k === 'drop') { c.fillStyle = '#6ec6ff'; c.beginPath(); c.ellipse(p.x, p.y, p.r * 0.6, p.r, 0, 0, 7); c.fill(); c.stroke(); }
    else if (p.k === 'puff') { c.fillStyle = '#f4efe6'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }
    else if (p.k === 'burst') { c.fillStyle = '#fff3a8'; star5(c, p.x, p.y, p.r * 2.2, p.r * 1.0, p.life * 0.3); c.fill(); c.stroke(); }
    else if (p.k === 'star') { c.fillStyle = p.col; star5(c, p.x, p.y, p.r * 1.3, p.r * 0.55, p.rot); c.fill(); c.stroke(); }
    else if (p.k === 'plate') { c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col; c.beginPath(); c.ellipse(0, 0, p.r * 1.6, p.r * 0.7, 0, 0, 7); c.fill(); c.stroke(); }
    else if (p.k === 'leaf') { c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = '#5fae4a'; c.beginPath(); c.ellipse(0, 0, p.r * 1.4, p.r * 0.6, 0, 0, 7); c.fill(); c.stroke(); }
    else { c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.k === 'ball' ? '#ffffff' : '#a58a63'; c.beginPath(); c.arc(0, 0, p.r, 0, 7); c.fill(); c.stroke(); }
    c.restore();
  }
}
function drawPop(c) {
  if (!popText) return; const p = popText; p.life++;
  if (p.life > 22) { popText = null; return; }
  const s = p.life < 5 ? p.life / 5 * 1.25 : 1.25 - (p.life - 5) * 0.012;
  c.save(); c.translate(p.x, p.y - p.life * 0.8); c.rotate(-0.12); c.scale(s, s); c.font = '900 64px Impact, "Arial Black", sans-serif'; c.textAlign = 'center';
  c.lineWidth = 10; c.strokeStyle = '#1d1d2b'; c.strokeText(p.t, 0, 0); c.fillStyle = '#ffd400'; c.fillText(p.t, 0, 0); c.restore();
}

// ---------- eye close-up cut-away ----------
function headBox(img) {
  if (img._tmBox) return img._tmBox;
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d'); x.drawImage(img, 0, 0);
  let minX = w, maxX = 0, minY = h, maxY = 0;
  try { const d = x.getImageData(0, 0, w, h).data; for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (d[(yy * w + xx) * 4 + 3] > 24) { if (xx < minX) minX = xx; if (xx > maxX) maxX = xx; if (yy < minY) minY = yy; if (yy > maxY) maxY = yy; } } catch (e) { minX = 0; maxX = w; minY = 0; maxY = h; }
  if (maxX <= minX) { minX = 0; maxX = w; minY = 0; maxY = h; }
  const bw = maxX - minX, bh = maxY - minY;
  return (img._tmBox = { x: minX, y: minY, w: bw, h: Math.max(8, bh * 0.64) });
}
function drawCustomFace(scene, who, expr, localT, face) {
  if (root.Rig && Rig.has(who, getImg)) {
    const P = Rig.get(who, getImg), hv = P['head_' + expr] || P.head;
    const c = ctx, sy = hv.h * 0.30, sh = hv.h * 0.48;
    c.save(); c.filter = 'blur(7px)'; c.drawImage(_bgCache, -300, -170, W * 1.6, H * 1.6); c.filter = 'none';
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 0, W, H);
    const z = 1 + Math.min(localT, 2) * 0.05; let dw = Math.min(760, 440 * (hv.w / sh)), dh = dw * (sh / hv.w); if (dh > 440) { dh = 440; dw = dh * (hv.w / sh); }
    c.translate(W / 2, H / 2); c.scale(z, z); c.imageSmoothingQuality = 'high';
    c.drawImage(hv.cv, 0, sy, hv.w, sh, -dw / 2, -dh / 2, dw, dh);
    c.restore(); return true;
  }
  const key = 'characters/' + who + '/' + who + '_' + (expr === 'angry' || expr === 'sad' || expr === 'shock' ? expr : 'stand') + '.png';
  const img = getImg(key) || getImg('characters/' + who + '/' + who + '_stand.png');
  if (!img) return false;
  const c = ctx, b = headBox(img);
  c.save();
  c.filter = 'blur(7px)'; c.drawImage(_bgCache, -300, -170, W * 1.6, H * 1.6); c.filter = 'none';
  c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 0, W, H);
  const z = 1 + Math.min(localT, 2) * 0.05;
  let dw = Math.min(700, 420 * (b.w / b.h)), dh = dw * (b.h / b.w);
  if (dh > 420) { dh = 420; dw = dh * (b.w / b.h); }
  c.translate(W / 2, H / 2); c.scale(z, z);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(img, b.x, b.y, b.w, b.h, -dw / 2, -dh / 2, dw, dh);
  if (expr === 'angry' || expr === 'shock' || expr === 'sad') { const dy = (localT * 120) % 120; c.fillStyle = '#6ec6ff'; c.strokeStyle = '#1d1d2b'; c.lineWidth = 5; const sx = dw / 2 - 30; c.beginPath(); c.moveTo(sx, -dh / 2 + dy); c.quadraticCurveTo(sx + 26, -dh / 2 + 45 + dy, sx, -dh / 2 + 62 + dy); c.quadraticCurveTo(sx - 26, -dh / 2 + 45 + dy, sx, -dh / 2 + dy); c.fill(); c.stroke(); }
  c.restore();
  return true;
}
function drawEyes(scene, who, expr, localT) {
  const face = ((_sceneData.faces || {})[who]) || { skin: '#f3c7a1', iris: '#3a86ff' };
  if (face.custom && drawCustomFace(scene, who, expr, localT, face)) return;
  const c = ctx;
  c.save();
  c.filter = 'blur(7px)'; c.drawImage(_bgCache, -300, -170, W * 1.6, H * 1.6); c.filter = 'none';
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, W, H);
  const z = 1 + Math.min(localT, 2) * 0.06;
  c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
  // face band
  c.fillStyle = face.skin; c.strokeStyle = '#1d1d2b'; c.lineWidth = 8;
  c.beginPath(); c.moveTo(-20, 150); c.quadraticCurveTo(W / 2, 110, W + 20, 150); c.lineTo(W + 20, 440); c.quadraticCurveTo(W / 2, 470, -20, 440); c.closePath(); c.fill(); c.stroke();
  const blink = (Math.floor(localT * 24) % 40) < 3 ? 0.12 : 1;
  const dart = Math.sin(localT * 3) * 10;
  const cfg = { angry: { ry: 52, ir: 46, lid: 0.55, brow: 1 }, shock: { ry: 98, ir: 28, lid: 0, brow: -1 }, sad: { ry: 66, ir: 50, lid: 0.3, brow: -0.8 }, laugh: { ry: 40, ir: 40, lid: 0.5, brow: 0 } }[expr] || { ry: 76, ir: 44, lid: 0, brow: 0.2 };
  [[330, -1], [694, 1]].forEach(([ex, side]) => {
    const ey = 300, rx = 112, ry = cfg.ry * blink;
    c.save(); c.beginPath(); c.ellipse(ex, ey, rx, Math.max(ry, 4), 0, 0, 7); c.clip();
    c.fillStyle = '#fff'; c.fillRect(ex - rx, ey - 110, rx * 2, 220);
    c.fillStyle = face.iris; c.beginPath(); c.arc(ex + dart + side * -8, ey + 4, cfg.ir, 0, 7); c.fill();
    c.fillStyle = '#111'; c.beginPath(); c.arc(ex + dart + side * -8, ey + 4, cfg.ir * 0.5, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + dart + side * -8 - 12, ey - 12, cfg.ir * 0.22, 0, 7); c.fill();
    if (cfg.lid) { c.fillStyle = face.skin; c.beginPath(); c.moveTo(ex - rx - 5, ey - ry - 5); c.lineTo(ex + rx + 5, ey - ry - 5); c.lineTo(ex + rx + 5, ey - ry + cfg.lid * ry * (side > 0 ? 0.2 : 1.8)); c.lineTo(ex - rx - 5, ey - ry + cfg.lid * ry * (side > 0 ? 1.8 : 0.2)); c.closePath(); c.fill(); }
    c.restore();
    c.beginPath(); c.ellipse(ex, ey, rx, Math.max(ry, 4), 0, 0, 7); c.lineWidth = 9; c.strokeStyle = '#1d1d2b'; c.stroke();
    // brow: angry = inner end low, sad/shock = inner end high
    const by = ey - ry - 36 + (cfg.brow < 0 ? -22 : 0), innerX = ex - side * rx, outerX = ex + side * rx;
    c.lineWidth = 20; c.lineCap = 'round'; c.strokeStyle = '#1d1d2b'; c.beginPath();
    c.moveTo(outerX, by - 4); c.lineTo(innerX, by + 24 * cfg.brow); c.stroke();
  });
  if (expr === 'angry' || expr === 'shock' || expr === 'sad') { const dy = (localT * 120) % 120; c.fillStyle = '#6ec6ff'; c.strokeStyle = '#1d1d2b'; c.lineWidth = 5; c.beginPath(); c.moveTo(884, 200 + dy); c.quadraticCurveTo(910, 245 + dy, 884, 262 + dy); c.quadraticCurveTo(858, 245 + dy, 884, 200 + dy); c.fill(); c.stroke(); }
  c.restore();
}


// ---------- emotes, speech bubble, name tags, weather, iris ----------
function emoteAt(c, kind, x, y, t) {
  c.save(); c.lineJoin = 'round'; c.translate(x, y + Math.sin(t * 6) * 3);
  if (kind === 'vein') { c.strokeStyle = '#d90429'; c.lineWidth = 7; c.lineCap = 'round'; [[-12, -12, -2, -2], [12, -12, 2, -2], [-12, 12, -2, 2], [12, 12, 2, 2]].forEach(a => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[2], a[3]); c.stroke(); }); }
  else if (kind === 'shock') { c.font = '900 56px Impact, "Arial Black", sans-serif'; c.textAlign = 'center'; c.lineWidth = 8; c.strokeStyle = '#1d1d2b'; c.strokeText('!', 0, 18); c.fillStyle = '#ffd400'; c.fillText('!', 0, 18); }
  else if (kind === 'note') { c.font = '900 44px sans-serif'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = '#1d1d2b'; c.strokeText('♪', 0, 14); c.fillStyle = '#ff4d8d'; c.fillText('♪', 0, 14); }
  else if (kind === 'drops') { c.fillStyle = '#6ec6ff'; c.strokeStyle = '#1d1d2b'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -22); c.quadraticCurveTo(20, 4, 0, 14); c.quadraticCurveTo(-20, 4, 0, -22); c.fill(); c.stroke(); }
  c.restore();
}
function bubble(c, text, x, y) {
  c.save(); c.font = 'bold 28px "Comic Sans MS", "Trebuchet MS", sans-serif'; c.textAlign = 'center';
  const words = text.split(' '), lines = []; let ln = '';
  for (const w of words) { const t2 = ln ? ln + ' ' + w : w; if (c.measureText(t2).width > 300 && ln) { lines.push(ln); ln = w; } else ln = t2; }
  lines.push(ln);
  const w = Math.max(...lines.map(l => c.measureText(l).width)) + 40, h = lines.length * 34 + 26;
  const bx = Math.max(10, Math.min(W - w - 10, x - w / 2)), by = Math.max(70, y - h - 40);
  c.fillStyle = '#fff'; c.strokeStyle = '#1d1d2b'; c.lineWidth = 5; c.lineJoin = 'round';
  c.beginPath(); c.roundRect ? c.roundRect(bx, by, w, h, 22) : c.rect(bx, by, w, h); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x - 14, by + h - 2); c.lineTo(x + 6, by + h + 34); c.lineTo(x + 20, by + h - 2); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.fillRect(x - 12, by + h - 6, 30, 8);
  c.fillStyle = '#1d1d2b'; lines.forEach((l, i) => c.fillText(l, bx + w / 2, by + 36 + i * 34));
  c.restore();
}
function tag(c, label, x, y) {
  c.save(); c.font = 'bold 24px sans-serif'; c.textAlign = 'center'; const w = c.measureText(label).width + 26;
  c.fillStyle = 'rgba(20,20,40,.8)'; c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - 26, w, 36, 18) : c.rect(x - w / 2, y - 26, w, 36); c.fill();
  c.fillStyle = '#ffe066'; c.fillText(label, x, y + 1); c.restore();
}
function weatherStep(scene, frame) {
  const k = scene.weather; if (!k) { wx = []; return; }
  if (!wx.length) { const n = k === 'snow' ? 70 : k === 'fog' ? 0 : 110; for (let i = 0; i < n; i++) wx.push({ x: Math.random() * W, y: Math.random() * H, v: 0.6 + Math.random() }); }
  for (const d of wx) { if (k === 'snow') { d.y += 2.2 * d.v; d.x += Math.sin((frame + d.v * 50) / 18) * 1.2; } else { d.y += 26 * d.v; d.x -= 6 * d.v; } if (d.y > H) { d.y = -10; d.x = Math.random() * W; } if (d.x < -20) d.x = W + 10; }
  if (k === 'storm' && frame % 48 === 20 && Math.random() < 0.7) { flash = 3; bolt = 5; }
}
function weatherDraw(c, scene) {
  const k = scene.weather; if (!k) return;
  c.save();
  if (k === 'fog') { const g = c.createLinearGradient(0, 200, 0, H); g.addColorStop(0, 'rgba(235,240,245,0)'); g.addColorStop(1, 'rgba(235,240,245,.55)'); c.fillStyle = g; c.fillRect(0, 200, W, H - 200); }
  else if (k === 'snow') { c.fillStyle = 'rgba(255,255,255,.9)'; wx.forEach(d => { c.beginPath(); c.arc(d.x, d.y, 2 + d.v * 2, 0, 7); c.fill(); }); }
  else { c.fillStyle = 'rgba(20,30,60,' + (k === 'storm' ? .22 : .12) + ')'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(190,215,255,.75)'; c.lineWidth = 2; c.beginPath(); wx.forEach(d => { c.moveTo(d.x, d.y); c.lineTo(d.x - 6, d.y + 20); }); c.stroke(); }
  if (bolt > 0) { bolt--; c.strokeStyle = '#fffbd0'; c.lineWidth = 6; c.beginPath(); let bx = 300 + Math.random() * 400, by = 0; c.moveTo(bx, by); while (by < 380) { bx += (Math.random() - .5) * 90; by += 50; c.lineTo(bx, by); } c.stroke(); }
  c.restore();
}
function irisClose(c, scene, t) {
  const d = scene.duration_seconds, st = d - 1.6; if (t < st) return;
  const r = Math.max(0, 1 - (t - st) / 1.4) * W * 0.62;
  c.save(); c.fillStyle = '#000'; c.beginPath(); c.rect(0, 0, W, H); c.arc(W / 2, H / 2, r, 0, Math.PI * 2, true); c.fill('evenodd'); c.restore();
}

// ---------- studio-style impact effects ----------
let zoomKick = 0, impactN = 0, impactWX = 0, rings = [], cracks = [], debris = [];
function bigImpact(x, y, g) {
  impactN = 3; impactWX = x; zoomKick = 0.17; shake = Math.max(shake, 24); flash = Math.max(flash, 2);
  rings.push({ x, y, life: 0 }); rings.push({ x, y, life: -3 });
  const pts = [[x, g + 14]]; let cx = x, cy = g + 14; for (let i = 0; i < 6; i++) { cx += (i % 2 ? 1 : -1) * (22 + Math.random() * 34); cy += (Math.random() - .3) * 14; pts.push([cx, cy]); }
  cracks.push({ pts, life: 0 });
  for (let i = 0; i < 12; i++) debris.push({ x: x + (Math.random() - .5) * 60, y: g - 10, vx: (Math.random() - .5) * 14, vy: -6 - Math.random() * 9, r: 4 + Math.random() * 8, rot: Math.random() * 6, life: 0 });
}
function drawExtra(c, g) {
  rings.forEach(r => { r.life++; if (r.life < 0) return; const k = r.life / 14; c.save(); c.globalAlpha = Math.max(0, 1 - k); c.strokeStyle = '#fff'; c.lineWidth = 14 * (1 - k) + 2; c.beginPath(); c.ellipse(r.x, r.y, 30 + k * 260, 20 + k * 150, 0, 0, 7); c.stroke(); c.restore(); });
  rings = rings.filter(r => r.life < 14);
  cracks.forEach(k => { k.life++; c.save(); c.globalAlpha = Math.max(0, 1 - k.life / 60); c.strokeStyle = '#1b1b2b'; c.lineWidth = 4; c.beginPath(); k.pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); c.restore(); });
  cracks = cracks.filter(k => k.life < 60);
  debris.forEach(d => { d.life++; d.x += d.vx; d.y += d.vy; d.vy += 0.9; d.rot += 0.3; if (d.y > g + 20) { d.y = g + 20; d.vy *= -0.3; d.vx *= 0.6; } c.save(); c.globalAlpha = Math.max(0, 1 - d.life / 45); c.translate(d.x, d.y); c.rotate(d.rot); c.fillStyle = '#6b6b7d'; c.strokeStyle = '#1b1b2b'; c.lineWidth = 2; c.beginPath(); c.moveTo(-d.r, -d.r * .6); c.lineTo(d.r, -d.r * .3); c.lineTo(d.r * .5, d.r); c.lineTo(-d.r * .8, d.r * .5); c.closePath(); c.fill(); c.stroke(); c.restore(); });
  debris = debris.filter(d => d.life < 45);
}
function impactFrame(c, sx) {
  const white = impactN === 3, cx = sx, cy = H * 0.52;
  c.save(); c.fillStyle = white ? '#fff' : '#000'; c.fillRect(0, 0, W, H); c.fillStyle = white ? '#000' : '#fff';
  for (let i = 0; i < 70; i++) { const a = i / 70 * Math.PI * 2 + (Math.sin(i * 12.9) * 0.04), r0 = 70 + (Math.sin(i * 7.7) + 1) * 90, r1 = 1000, w = 0.012 + (Math.sin(i * 3.1) + 1) * 0.022; c.beginPath(); c.moveTo(cx + Math.cos(a - w) * r0, cy + Math.sin(a - w) * r0); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a + w) * r0, cy + Math.sin(a + w) * r0); c.closePath(); c.fill(); }
  c.restore();
}
function edgeSpeedLines(c, frame) {
  c.save(); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineCap = 'round'; const seed = Math.floor(frame / 2);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + Math.sin(seed * 1.7 + i) * 0.08, r0 = 330 + ((i * 53 + seed * 31) % 90), r1 = 640; c.lineWidth = 1 + (i % 3); c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r0 * 1.5, H / 2 + Math.sin(a) * r0 * 0.9); c.lineTo(W / 2 + Math.cos(a) * r1 * 1.5, H / 2 + Math.sin(a) * r1 * 0.9); c.stroke(); }
  c.restore();
}

// ---------- main entry used by the player loop ----------
TF.render = function (scene, frame) {
  const fps = scene.fps || 24, t = frame / fps, g = _sceneData.ground_y || 430;
  const key = scene.id + '|' + _engine.sceneIdx;
  if (sceneKey !== key || frame === 0) { sceneKey = key; fx = []; shake = 0; flash = 0; fired = {}; popText = null; (scene._chars || []).forEach(ch => { ch._base = ch.action || 'stand'; }); }
  // mouth flap while a character speaks (only when standing, so expressions stay)
  if (scene.speaker) {
    const ch = charByName(scene, scene.speaker), talkFrames = Math.round((scene.speakSecs || 2) * fps);
    if (ch && (ch._base === 'stand' || ch._base === 'idle')) { const o = Math.sin(frame * 1.1) + Math.sin(frame * 0.53 + 1) > -0.2; ch.action = (frame < talkFrames && o) ? 'talk' : 'stand'; ch._talk = frame < talkFrames; }
  }
  // background spin (360 degrees = one full tile) and whip between places
  let pan = 0, blur = 0;
  if (scene.spin) pan = scene.spin * W * (frame / scene.frames);
  if (scene.whip && frame < 9) { const k = 1 - frame / 9; pan += k * k * W; blur = 7 * k; }
  root._tmPan = pan;
  // camera
  const shot = shotAt(scene, t), cam = camOffsetOf(scene, frame, fps);
  const focusCh = charByName(scene, shot.who || scene.focus);
  const fxScreen = focusCh ? Math.max(60, Math.min(W - 60, chX(scene, focusCh, frame, fps) + cam)) : W / 2;
  let s = 1, fy = g - 150;
  if (shot.type === 'push') s = 1 + Math.min(1, (t - shot.t0) / 2.5) * 0.4;
  else if (shot.type === 'pull') s = 1.5 - Math.min(1, (t - shot.t0) / 1.2) * 0.5;
  else if (shot.type === 'feet') { if ((scene._chars || []).some(c => root.Rig && Rig.has(c.name, getImg))) { s = 1.15; fy = g - 170; } else { s = 1.6; fy = g - 40; } }
  const roll = (scene.spin ? Math.sin(t * 1.2) * 0.03 : 0) + (scene.tilt ? Math.sin(t * 2.2) * 0.035 : 0);
  if (roll) s = Math.max(s, 1 + Math.abs(roll) * 3.6 + 0.02);
  s += zoomKick; zoomKick *= 0.84; if (zoomKick < 0.004) zoomKick = 0;
  // studio team plan: anticipation push-in, close-up cutaways on hits, colour grade
  let fxS = fxScreen, plan = null;
  if (root.ToonStudio && (scene.act === 'fight' || scene.hits) && scene.events && scene.events.length) {
    plan = scene._plan || (scene._plan = ToonStudio.plan(scene));
    plan.camera.forEach(c => { if (c.move === 'push-in' && frame >= c.from && frame <= c.to) s += (c.scale - 1) * ((frame - c.from + 1) / (c.to - c.from + 1)); });
    plan.cuts.forEach(c => { if (c.to === 'close-up' && frame >= c.frame && frame < c.frame + Math.min(8, c.holdFrames)) { const k = Math.min(1, (frame - c.frame + 1) / 3); s = Math.max(s, 1 + 0.45 * k); const tgt = (scene._chars || [])[1]; if (tgt) fxS = Math.max(120, Math.min(W - 120, chX(scene, tgt, frame, fps) + cam)); fy = g - 190; } });
  }
  c_render(scene, frame, fps, g, s, fxS, fy, roll, blur, cam);
  if (!root._layer && plan && plan.grade) { const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,10,' + plan.grade.vignette + ')'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); }
  if (!root._layer && (scene.act === 'fight' || scene.hits)) edgeSpeedLines(ctx, frame);
  if (!root._layer && impactN > 0) { impactFrame(ctx, Math.max(120, Math.min(W - 120, impactWX + cam))); impactN--; }
  if (shot.type === 'eyes') drawEyes(scene, shot.who, (scene.expr || 'neutral'), t - shot.t0);
  if (scene.iris) irisClose(ctx, scene, t);
  if (!root._layer && flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (flash * 0.22) + ')'; ctx.fillRect(0, 0, W, H); flash--; }
};

function cue(n) { try { if (typeof _tmAudio !== 'undefined' && !_tmAudio.sfx) return; if (root.SFXLibrary) root.SFXLibrary.play(n); } catch (e) {} }
function c_render(scene, frame, fps, g, s, fx0, fy0, roll, blur, cam) {
  const t = frame / fps;
  // fire timed events
  (scene.events || []).forEach((e, i) => {
    if (e.type === 'impact' && !fired['w' + i] && t >= e.t - 0.17) { fired['w' + i] = true; cue('whoosh'); }
    if (!fired[i] && t >= e.t) { if (e.type === 'impact') cue(e.dizzy ? 'thud' : 'impact');
      fired[i] = true;
      const ch = charByName(scene, e.who), ex = ch ? chX(scene, ch, frame, fps) : W / 2;
      if (e.type === 'impact' && ch) { burst(ex, g - 70, scene.setting, e.dizzy); if (scene.act === 'fight' || scene.hits) bigImpact(ex, g - 110, g); }
      else if (e.type === 'poof' && ch) poof(ex, g - 90);
      else if (e.type === 'word') popText = { t: e.text, x: ex, y: g - 200, life: 0 };
    }
  });
  if (frame % 9 === 4 && (scene._chars || []).some(ch => (ch.action === 'walk' || ch.action === 'run') && frame >= Math.round((ch.delay_seconds || 0) * fps))) cue('footstep');
  if (scene.dust && frame % 3 === 0) (scene._chars || []).forEach(ch => { if (ch.action === 'run' && frame >= Math.round((ch.delay_seconds || 0) * fps)) puff(chX(scene, ch, frame, fps) - (ch.face === 'left' ? -30 : 30), g + 22, false); });
  stepFx(g);
  ctx.save();
  if (blur) ctx.filter = 'blur(' + blur.toFixed(1) + 'px)';
  if (shake > 0) { ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= 0.82; if (shake < .5) shake = 0; }
  if (s !== 1 || roll) {
    const hx = Math.max(W / (2 * s), Math.min(W - W / (2 * s), fx0)), hy = Math.max(H / (2 * s), Math.min(H - H / (2 * s), fy0));
    ctx.translate(W / 2, H / 2); ctx.rotate(roll); ctx.scale(s, s); ctx.translate(-hx, -hy);
  }
  drawScene(scene, frame);
  ctx.save(); ctx.translate(cam, 0); const LY = root._layer || null, fxOn = !LY || LY === 'fx'; if (fxOn) { drawFx(ctx); drawExtra(ctx, g); drawPop(ctx); }
  const chs = scene.characters || [];
  if (fxOn && scene.tags && t < 2.2) scene.tags.forEach(tg => { const ch = chs.find(c2 => c2.name === tg.n); if (ch && frame >= Math.round((ch.delay_seconds || 0) * fps)) tag(ctx, tg.label, chX(scene, ch, frame, fps), topOf(ch, g, 215)); });
  if (fxOn && scene.emote && t > 0.3) chs.forEach((ch, k) => { if (scene.act === 'angry' || scene.act === 'end' || k === 0 || scene.emote === 'note') emoteAt(ctx, scene.emote, chX(scene, ch, frame, fps) + 42, topOf(ch, g, 215) + 40, t); });
  if (scene.emote === 'drops' && frame % 7 === 0 && chs[0]) fx.push({ k: 'drop', x: chX(scene, chs[0], frame, fps) + 28, y: g - 150, vx: 1, vy: -1, r: 7, life: 0, max: 40 });
  if (fxOn && scene.speaker && scene.say && t < (scene.speakSecs || 2) + 0.6) { const sp = chs.find(c2 => c2.name === scene.speaker); if (sp) bubble(ctx, scene.say, chX(scene, sp, frame, fps) + 20, topOf(sp, g, 190)); }
  ctx.restore();
  weatherStep(scene, frame); if (fxOn) weatherDraw(ctx, scene);
  ctx.restore(); ctx.filter = 'none';
}

TF.hit = function () { if (holdN > 0) { holdN--; return true; } return false; };
TF.reset = function () { zoomKick = 0; impactN = 0; rings = []; cracks = []; debris = []; holdN = 0; wx = []; bolt = 0; fx = []; shake = 0; flash = 0; sceneKey = null; root._tmPan = 0; };
root.ToonFX = TF;
})(window);
