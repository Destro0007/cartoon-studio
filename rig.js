/* Rig: builds an animated skeleton character from separate body-part PNGs.
   Files: characters/NAME/parts/NAME_<part>.png  (see the AI prompt). No AI needed at run time. */
(function (root) {
'use strict';
const NAMES = ['head', 'head_talk', 'head_angry', 'head_sad', 'head_shock', 'head_laugh', 'torso', 'arm_upper', 'arm_lower', 'leg_upper', 'leg_lower', 'tail'];
const cache = {};
function trim(img) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d'); c.drawImage(img, 0, 0);
  let d; try { d = c.getImageData(0, 0, w, h).data; } catch (e) { return { cv, w, h }; }
  // white background (no transparency): flood-remove near-white pixels connected to the border
  if (d[3] > 250 && d[(w - 1) * 4 + 3] > 250) {
    const white = i => d[i] > 238 && d[i + 1] > 238 && d[i + 2] > 238 && d[i + 3] > 250;
    if (white(0)) {
      const seen = new Uint8Array(w * h), st = [];
      for (let x = 0; x < w; x++) { st.push(x, (h - 1) * w + x); }
      for (let y = 0; y < h; y++) { st.push(y * w, y * w + w - 1); }
      while (st.length) { const p = st.pop(); if (seen[p]) continue; seen[p] = 1; if (!white(p * 4)) continue; d[p * 4 + 3] = 0; const x = p % w; if (x > 0) st.push(p - 1); if (x < w - 1) st.push(p + 1); if (p >= w) st.push(p - w); if (p < w * (h - 1)) st.push(p + w); }
      const id = c.createImageData(w, h); id.data.set(d); c.putImageData(id, 0, 0);
    }
  }
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return { cv, w, h };
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, o = document.createElement('canvas'); o.width = bw; o.height = bh;
  o.getContext('2d').drawImage(cv, x0, y0, bw, bh, 0, 0, bw, bh);
  return { cv: o, w: bw, h: bh };
}
function get(name, getImg) {
  if (name in cache) return cache[name];
  const p = {};
  const ALT = { arm_upper: 'upper_arm', arm_lower: 'lower_arm', leg_upper: 'upper_leg', leg_lower: 'lower_leg' };
  NAMES.forEach(n => { const base = 'characters/' + name + '/parts/' + name + '_'; const im = getImg(base + n + '.png') || (ALT[n] && getImg(base + ALT[n] + '.png')); if (im && (im.naturalWidth || im.width)) p[n] = trim(im); });
  const ok = p.head && p.torso && p.arm_upper && p.leg_upper;
  if (!ok && Object.keys(p).length < 4) return null; // images may still be loading: do not cache
  cache[name] = ok ? p : null; return cache[name];
}
// ---- SKELETON: joint positions as fractions of each cut-out (x, y from top-left) ----
// torso: neck, shoulderF/B (front = the side the character faces), hipF/B.  head: neck.  limbs: top (joint) and end (next joint).
const SKEL_DEFAULT = { torso: { neck: [0.52, 0.08], shoulderF: [0.86, 0.24], shoulderB: [0.14, 0.24], hipF: [0.56, 0.9], hipB: [0.44, 0.9] }, head: { neck: [0.45, 0.9] }, arm_upper: { top: [0.5, 0.06], end: [0.5, 0.92] }, arm_lower: { top: [0.5, 0.06], end: [0.5, 0.9] }, leg_upper: { top: [0.5, 0.06], end: [0.5, 0.92] }, leg_lower: { top: [0.5, 0.06], end: [0.4, 0.9] } };
const SKELS = {
  kaito: { torso: { neck: [0.53, 0.14], shoulderF: [0.86, 0.27], shoulderB: [0.15, 0.3], hipF: [0.58, 0.88], hipB: [0.44, 0.88] } },
  vorn: { torso: { neck: [0.5, 0.06], shoulderF: [0.88, 0.2], shoulderB: [0.12, 0.2], hipF: [0.58, 0.86], hipB: [0.42, 0.86] } },
  mio: { torso: { neck: [0.58, 0.12], shoulderF: [0.86, 0.2], shoulderB: [0.14, 0.2], hipF: [0.6, 0.88], hipB: [0.44, 0.88] } }
};
function skel(name) { const u = SKELS[name] || {}; const o = {}; for (const k in SKEL_DEFAULT) o[k] = Object.assign({}, SKEL_DEFAULT[k], u[k] || {}); return o; }
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
const seg = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
const ease = t => t * t * (3 - 2 * t);

// pose returns joint angles. Positive = forward (towards the way the character faces).
function pose(action, s, talking) {
  const P = { x: 0, y: 0, rot: 0, head: 0, hv: '', f: [0.1, 0.25], b: [0.0, 0.2], af: [0.1, 0.25], ab: [0.0, 0.2], sq: 1, sx: 1, alpha: 1, tail: Math.sin(s / 6) * 0.25 };
  const br = Math.sin(s / 12) * 0.02;
  switch (action) {
    case 'walk': { const ph = s / 12 * 2 * Math.PI, c = Math.cos(ph);
      P.f = [0.55 * Math.sin(ph), Math.max(0, c) * 0.9]; P.b = [0.55 * Math.sin(ph + Math.PI), Math.max(0, -c) * 0.9];
      P.af = [-0.5 * Math.sin(ph), 0.3 + 0.2 * Math.max(0, c)]; P.ab = [0.5 * Math.sin(ph), 0.3 + 0.2 * Math.max(0, -c)];
      P.y = -Math.abs(Math.sin(ph)) * 0.014; P.rot = 0.05; P.head = -0.03 * Math.sin(ph * 2); break; }
    case 'run': { const ph = s / 8 * 2 * Math.PI, c = Math.cos(ph);
      P.f = [0.95 * Math.sin(ph), Math.max(0, c) * 1.5]; P.b = [0.95 * Math.sin(ph + Math.PI), Math.max(0, -c) * 1.5];
      P.af = [-0.95 * Math.sin(ph), 1.3]; P.ab = [0.95 * Math.sin(ph), 1.3];
      P.y = -Math.abs(Math.sin(ph)) * 0.035; P.rot = 0.24; P.head = -0.12; break; }
    case 'punch': { const p = (s % 18) / 18;
      const wind = seg(p, 0, 0.25), thr = seg(p, 0.25, 0.4), ret = seg(p, 0.62, 0.95);
      const a = p < 0.25 ? lerp(0.1, -0.7, ease(wind)) : p < 0.62 ? lerp(-0.7, 1.08, ease(thr)) : lerp(1.08, 0.2, ease(ret));
      const e = p < 0.25 ? lerp(0.3, 2.1, ease(wind)) : p < 0.62 ? lerp(2.1, 0.05, ease(thr)) : lerp(0.05, 1.9, ease(ret));
      P.af = [a, e]; P.ab = [0.6, 1.9];
      P.rot = p < 0.25 ? lerp(0, -0.12, wind) : p < 0.62 ? lerp(-0.12, 0.28, ease(thr)) : lerp(0.28, 0.05, ease(ret));
      P.x = (p < 0.25 ? 0 : p < 0.62 ? lerp(0, 0.03, ease(thr)) : lerp(0.03, 0, ease(ret)));
      P.sx = p < 0.25 ? 1 - 0.03 * wind : p < 0.62 ? 0.97 + 0.08 * ease(thr) : lerp(1.05, 1, ease(ret)); P.sq = 1 / P.sx;   // squash in the wind-up, stretch on the thrust
      { const bn = 0.5 + 0.5 * Math.sin(s / 2.5); P.f = [0.35, 0.3 + 0.045 * bn]; P.b = [-0.4, 0.25 + 0.045 * bn]; } P.head = -0.05; P.hv = (p > 0.25 && p < 0.62) ? 'head_angry' : ''; break; }
    case 'kick': { const p = (s % 18) / 18;
      const up = p < 0.2 ? lerp(0, -0.5, seg(p, 0, 0.2)) : p < 0.55 ? lerp(-0.5, 1.55, ease(seg(p, 0.2, 0.4))) : lerp(1.55, 0.1, ease(seg(p, 0.6, 0.95)));
      const kn = p < 0.2 ? lerp(0.1, 1.5, seg(p, 0, 0.2)) : p < 0.55 ? lerp(1.5, 0.05, ease(seg(p, 0.2, 0.4))) : lerp(0.05, 0.3, seg(p, 0.6, 0.95));
      P.f = [up, kn]; P.b = [0, 0.1]; P.rot = p > 0.2 && p < 0.6 ? -0.3 : 0; P.af = [-0.9, 0.6]; P.ab = [1.0, 0.5]; P.x = p > 0.2 && p < 0.6 ? 0.02 : 0; P.hv = 'head_angry'; break; }
    case 'block': P.af = [0.75, 2.2]; P.ab = [0.5, 2.4]; { const bn = 0.5 + 0.5 * Math.sin(s / 2.5); P.f = [0.3, 0.5 + 0.045 * bn]; P.b = [-0.3, 0.5 + 0.045 * bn]; } P.y = 0.03; P.rot = -0.06; P.x = Math.sin(s * 1.7) * 0.004; P.hv = 'head_shock'; break;
    case 'hit': { const p = Math.max(0, Math.min(1, ((s % 18) - 7) / 10)); const k = Math.sin(p * Math.PI);
      P.rot = -0.45 * k; P.x = -0.12 * k * 1.0; P.af = [0.9 * k, 0.4]; P.ab = [0.7 * k, 0.4]; P.f = [0.2 * k, 0.5 * k + 0.2]; P.b = [-0.2 - 0.3 * k, 0.3 + 0.3 * k]; P.head = -0.3 * k; P.hv = 'head_shock'; P.sx = 1 + 0.09 * k; P.sq = 1 - 0.09 * k; break; }
    // lying on the back: torso back, legs forward along the ground, arms beside the body
    case 'trip': case 'ground': { const q = ease(Math.min(1, s / 14)), fl = Math.sin(s / 2.2) * (1 - q * 0.7);
      P.rot = -1.57 * q; P.y = 0.5 * q; P.f = [0.8 * fl * (1 - q) + 1.52 * q, 0.5 - 0.15 * q]; P.b = [-0.8 * fl * (1 - q) + 1.4 * q, 0.5 - 0.05 * q]; P.af = [1.2 * fl * (1 - q) + 0.35 * q, 0.8 - 0.4 * q]; P.ab = [-1.1 * fl * (1 - q) + 0.2 * q, 0.8 - 0.3 * q]; P.hv = 'head_shock'; P.head = -0.25 * q; P.x = -0.1 * q; break; }
    case 'jump': { const p = (s % 28) / 28, air = Math.sin(seg(p, 0.2, 0.9) * Math.PI);
      P.y = -air * 0.55 + (p < 0.2 ? Math.sin(p / 0.2 * Math.PI) * 0.05 : 0); P.sq = 1 - (p < 0.2 ? Math.sin(p / 0.2 * Math.PI) * 0.12 : 0) + air * 0.08;
      P.af = [2.4 * air + 0.1, 0.4]; P.ab = [2.2 * air, 0.4]; P.f = [0.4 * air, 1.0 * air]; P.b = [-0.3 * air, 0.9 * air]; P.hv = 'head_laugh'; break; }
    case 'wave': P.af = [2.7, 0.4 + 0.6 * Math.sin(s / 3)]; P.ab = [0.05, 0.25]; P.hv = 'head_laugh'; P.head = 0.04; break;
    case 'laugh': { const b = Math.abs(Math.sin(s / 3.2));
      P.y = -b * 0.02; P.head = -0.25; P.hv = (Math.floor(s / 4) % 2) ? 'head_laugh' : 'head_talk'; P.af = [0.5, 1.8 + b * 0.2]; P.ab = [0.4, 1.8]; P.rot = -0.1 + Math.sin(s / 3.2) * 0.04; break; }
    case 'angry': P.hv = 'head_angry'; P.af = [0.15, 2.0]; P.ab = [0.2, 2.0]; P.rot = 0.1 + Math.sin(s * 1.9) * 0.015; { const bn = 0.5 + 0.5 * Math.sin(s / 2.5); P.f = [0.3, 0.2 + 0.045 * bn]; P.b = [-0.3, 0.2 + 0.045 * bn]; } P.x = Math.sin(s * 2.3) * 0.004; break;
    case 'sad': P.hv = 'head_sad'; P.head = 0.28; P.rot = 0.12; P.af = [0.15, 0.1]; P.ab = [0.05, 0.1]; P.y = 0.01 + br; break;
    case 'shock': { const k = Math.min(1, s / 5); P.hv = 'head_shock'; P.y = -0.06 * Math.sin(k * Math.PI) * 1; P.rot = -0.12 * k; P.af = [0.9 * k, 0.3]; P.ab = [0.7 * k, 0.3]; P.x = -0.05 * k; break; }
    case 'talk': case 'stand': case 'idle': default: {
      P.rot = br; P.y = br * 0.5; { const kb = 0.5 + 0.5 * Math.sin(s / 10); P.f = [0.12, 0.1 + 0.1 * kb]; P.b = [-0.12, 0.1 + 0.1 * kb]; }
      if (talking || action === 'talk') { P.af = [0.7 + 0.45 * Math.sin(s / 5), 1.1 + 0.5 * Math.sin(s / 3.7)]; P.ab = [0.15, 0.4]; P.head = Math.sin(s / 6) * 0.04; P.hv = (Math.sin(s * 1.7) + Math.sin(s * 0.9 + 1) > -0.2) ? 'head_talk' : null; }   // lip-sync: mouth flaps on a speech-like rhythm
      else { P.af = [0.08 + br, 0.25]; P.ab = [-0.03, 0.2]; }
      break; }
  }
  [P.f, P.b, P.af, P.ab].forEach(j => { if (j) j[1] = Math.max(0, Math.min(2.6, j[1])); });
  return P;
}

// draw a limb chain: the part's joint point sits on the origin; the child joint is the part's end point.
function limb(c, up, lo, a1, a2, k, K, dark, dbg, col) {
  c.save();
  c.rotate(-a1);
  if (dark) c.filter = 'brightness(0.72)';
  const uw = up.w * k, uh = up.h * k, ut = K.arm_t || [0.5, 0.06], ue = K.arm_e || [0.5, 0.92];
  c.drawImage(up.cv, -uw * ut[0], -uh * ut[1], uw, uh);
  c.filter = 'none';
  const ex = uw * (ue[0] - ut[0]), ey = uh * (ue[1] - ut[1]);
  if (dbg) { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(ex, ey); c.stroke(); dot(c, 0, 0, col); }
  if (lo) { c.translate(ex, ey); c.rotate(a2 * (lo.knee ? 1 : -1)); if (dark) c.filter = 'brightness(0.72)'; const lw = lo.w * k, lh = lo.h * k, lt = K.lo_t || [0.5, 0.06], le = K.lo_e || [0.5, 0.9]; c.drawImage(lo.cv, -lw * lt[0], -lh * lt[1], lw, lh); c.filter = 'none'; if (dbg) { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(lw * (le[0] - lt[0]), lh * (le[1] - lt[1])); c.stroke(); dot(c, 0, 0, col); dot(c, lw * (le[0] - lt[0]), lh * (le[1] - lt[1]), col); } }
  c.restore();
}
function dot(c, x, y, col) { c.save(); c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.stroke(); c.restore(); }


// ---- KEY-POSE ART: if the character has full-body drawings in poses/, they replace the rig on key frames ----
const pcache = {};
function poseKey(action, f) {
  const p = (f % 18) / 18;
  if (action === 'punch') return p < 0.08 ? 'stand' : p <= 0.28 ? 'windup' : p < 0.62 ? 'punch' : p < 0.8 ? 'windup' : 'stand';
  if (action === 'kick') return p < 0.12 ? 'stand' : p < 0.3 ? 'windup' : p < 0.6 ? 'kick' : p < 0.8 ? 'windup' : 'stand';
  if (action === 'block') return 'block';
  if (action === 'hit') { const q = ((f % 18) - 7) / 10; return q > 0.05 && q < 0.85 ? 'hit' : 'stand'; }
  if (action === 'trip' || action === 'ground') return f >= 8 ? 'fall' : 'hit';
  if (action === 'jump') { const q = (f % 28) / 28; return q > 0.25 && q < 0.85 ? 'jump' : 'stand'; }
  if (['stand', 'idle', 'angry', 'laugh', 'shock', 'sad', 'wave', 'vanish'].includes(action)) return 'stand';   // drawn standing art for every calm action; walk, run and talk keep the rig
  return null;
}
function poseArt(name, key, getImg) {
  const id = name + '|' + key; if (id in pcache) return pcache[id];
  const im = getImg('characters/' + name + '/poses/' + name + '_pose_' + key + '.png');
  if (!im || !(im.naturalWidth || im.width)) return null;       // not loaded yet or not supplied: do not cache a miss
  return (pcache[id] = trim(im));
}
function drawPoseArt(c, name, getImg, o) {
  const key = poseKey(o.action, o.f); if (!key) return false;
  const art = poseArt(name, key, getImg); if (!art) return false;
  const st = poseArt(name, 'stand', getImg), k = o.H / (st ? st.h : art.h * 1.0);
  const br = key === 'stand' ? Math.sin(o.f / 6) : 0, sy = 1 + 0.012 * br, hh = art.h * k * sy;   // breathing on the standing drawing
  const hop = o.action === 'laugh' ? -Math.abs(Math.sin(o.f / 3)) * 0.015 * o.H : o.action === 'shock' ? -Math.max(0, 1 - o.f / 5) * 0.03 * o.H : 0;
  c.drawImage(art.cv, o.x - art.w * k / 2, o.g - hh + hop, art.w * k, hh);
  return true;
}

// Draw the character. x = ground centre, g = ground y, H = wanted standing height in px.
function drawQuad(c, name, getImg, o) {
  const P = get(name, getImg); if (!P) return null;
  const quad = true;
  const legH = (P.leg_upper.h + (P.leg_lower ? P.leg_lower.h * 0.9 : 0)) * 0.9;
  const total = legH + P.torso.h * (quad ? 1 : 0.94) + P.head.h * (quad ? 0.5 : 0.85);
  const k = o.H / total, pz = pose(o.action, o.f, o.talking);
  const hipY = o.g - legH * k, unit = o.H;
  const legLo = P.leg_lower ? { cv: P.leg_lower.cv, w: P.leg_lower.w, h: P.leg_lower.h, knee: true } : null;
  const armLo = P.arm_lower ? { cv: P.arm_lower.cv, w: P.arm_lower.w, h: P.arm_lower.h, knee: false } : null;
  c.save();
  c.globalAlpha *= pz.alpha;
  let hx = o.x + pz.x * unit, hy = hipY + pz.y * unit;
  if (o.action === 'trip' || o.action === 'ground') hy = Math.min(o.g - P.torso.w * k * 0.4, hipY + pz.y * unit);
  c.translate(hx, hy);
  const tw = P.torso.w * k, th = P.torso.h * k;
  // hip and shoulder joints inside the torso (torso image: bottom = hip, top 12% = shoulder)
  const hipJ = quad ? [-tw * 0.3, -th * 0.18] : [0, -th * 0.06], shJ = quad ? [tw * 0.3, -th * 0.2] : [0, -th * 0.88];
  const legs = (side, dark) => { c.save(); c.translate(hipJ[0], hipJ[1]); const a = side === 'f' ? pz.f : pz.b; limb(c, P.leg_upper, legLo, a[0], a[1], k, 1, dark); c.restore(); };
  const arms = (side, dark) => { c.save(); c.translate(shJ[0], shJ[1]); const a = side === 'f' ? pz.af : pz.ab; limb(c, P.arm_upper, armLo, a[0], a[1], k, 1, dark); c.restore(); };
  // back limbs
  legs('b', true); arms('b', true);
  // torso (+ tail) rotates around the hip
  c.save(); c.translate(hipJ[0], hipJ[1]); c.rotate(pz.rot); c.scale(pz.sx || 1, pz.sq); c.translate(-hipJ[0], -hipJ[1]);
  if (P.tail) { c.save(); c.translate(quad ? -tw * 0.45 : -tw * 0.3, quad ? -th * 0.5 : -th * 0.15); c.rotate(pz.tail); const w = P.tail.w * k, h = P.tail.h * k; c.drawImage(P.tail.cv, -w * 0.9, -h * 0.5, w, h); c.restore(); }
  c.drawImage(P.torso.cv, -tw / 2, -th * 0.94, tw, th);
  // head on the neck
  const hv = (pz.hv && P[pz.hv]) ? P[pz.hv] : P.head;
  const hw = hv.w * k, hh = hv.h * k;
  c.save(); c.translate(quad ? tw * 0.38 : 0, quad ? -th * 0.75 : -th * 0.9); c.rotate(pz.head);
  c.drawImage(hv.cv, -hw / 2, -hh * 0.92, hw, hh); c.restore();
  c.restore();
  // front limbs on top
  legs('f', false);
  c.save(); c.translate(0, 0);
  // arms follow the torso lean
  c.translate(hipJ[0], hipJ[1]); c.rotate(pz.rot); c.translate(-hipJ[0], -hipJ[1]); arms('f', false); c.restore();
  c.restore();
  return { k, h: total * k, w: tw };
}
// ---- physics rule: ground contact. Measure the real lowest foot pixel once per (character, action, frame) and snap it to the ground line.
const gcache = {}; let gscratch = null;
const FREE = { jump: 1, trip: 1, ground: 1, vanish: 1, shock: 1, laugh: 1, static: 1 };
function rawGap(name, getImg, o) {
  const key = 'r|' + name + '|' + o.action + '|' + Math.round(o.f) + '|' + Math.round(o.H); if (key in gcache) return gcache[key];
  const w = Math.ceil(o.H * 2.4), h = Math.ceil(o.H * 1.7); if (!gscratch) gscratch = document.createElement('canvas'); gscratch.width = w; gscratch.height = h;
  const c = gscratch.getContext('2d', { willReadFrequently: true }), g0 = o.H * 1.4; c.clearRect(0, 0, w, h);
  draw(c, name, getImg, Object.assign({}, o, { x: w / 2, g: g0, _p: 1, debug: false }));
  const d = c.getImageData(0, 0, w, h).data; let bottom = -1;
  for (let y = h - 1; y >= 0 && bottom < 0; y--) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 40) { bottom = y; break; }
  return (gcache[key] = bottom < 0 ? 0 : g0 - bottom);
}
function groundGap(name, getImg, o) { let gap = rawGap(name, getImg, o); if (Math.abs(gap) < 2) gap = 0; return Math.max(-o.H * 0.07, Math.min(o.H * 0.07, gap)); }
function draw(c, name, getImg, o) {
  if (drawPoseArt(c, name, getImg, o)) return true;   // supplied key-pose drawing wins on key frames
  const P = get(name, getImg); if (!P) return null;
  if (!o._p && (o.action === 'trip' || o.action === 'ground') && typeof document !== 'undefined') { const gp = rawGap(name, getImg, Object.assign({}, o, { _p: 1 })); if (Math.abs(gp) > 3 && (gp < 0 || o.f >= 14)) o = Object.assign({}, o, { g: o.g + Math.max(-o.H * 0.4, Math.min(o.H * 0.5, gp)), _p: 1 }); }   // settled body rests on the ground (floating or sinking)   // lying body must not sink below the ground line
  if (!o._p && !FREE[o.action] && typeof document !== 'undefined') { const gap = groundGap(name, getImg, o); if (gap) o = Object.assign({}, o, { g: o.g + gap, _p: 1 }); }
  if (P.torso.w > P.torso.h * 1.25) return drawQuad(c, name, getImg, o);
  const S = skel(name), dbg = !!o.debug;
  const legH = (P.leg_upper.h + (P.leg_lower ? P.leg_lower.h * 0.9 : 0)) * 0.9;
  const total = legH + P.torso.h * 0.94 + P.head.h * 0.85;
  const k = o.H / total, pz = pose(o.action, o.f, o.talking);
  const hipY = o.g - legH * k, unit = o.H;
  const legLo = P.leg_lower ? { cv: P.leg_lower.cv, w: P.leg_lower.w, h: P.leg_lower.h, knee: true } : null;
  const armLo = P.arm_lower ? { cv: P.arm_lower.cv, w: P.arm_lower.w, h: P.arm_lower.h, knee: false } : null;
  const KA = { arm_t: S.arm_upper.top, arm_e: S.arm_upper.end, lo_t: S.arm_lower.top, lo_e: S.arm_lower.end };
  const KL = { arm_t: S.leg_upper.top, arm_e: S.leg_upper.end, lo_t: S.leg_lower.top, lo_e: S.leg_lower.end };
  c.save(); c.globalAlpha *= pz.alpha;
  let hx = o.x + pz.x * unit, hy = hipY + pz.y * unit;
  if (o.action === 'trip' || o.action === 'ground') hy = Math.min(o.g - P.torso.w * k * 0.4, hipY + pz.y * unit);
  c.translate(hx, hy);
  const tw = P.torso.w * k, th = P.torso.h * k, T = S.torso;
  const pt = f => [(f[0] - 0.5) * tw, (f[1] - 0.94) * th];
  const sF = pt(T.shoulderF), sB = pt(T.shoulderB), hF = pt(T.hipF), hB = pt(T.hipB), nk = pt(T.neck);
  const hipC = [(hF[0] + hB[0]) / 2, (hF[1] + hB[1]) / 2];
  const body = fn => { c.save(); c.translate(hipC[0], hipC[1]); c.rotate(pz.rot); c.scale(pz.sx || 1, pz.sq); c.translate(-hipC[0], -hipC[1]); fn(); c.restore(); };
  const leg = (h, a, dark, col) => { c.save(); c.translate(h[0], h[1]); limb(c, P.leg_upper, legLo, a[0], a[1], k, KL, dark, dbg, col); c.restore(); };
  const arm = (sh, a, dark, col) => { c.save(); c.translate(sh[0], sh[1]); limb(c, P.arm_upper, armLo, a[0], a[1], k, KA, dark, dbg, col); c.restore(); };
  leg(hB, pz.b, true, '#ff5252');
  body(() => {
    if (P.tail) { c.save(); c.translate(-tw * 0.3, -th * 0.15); c.rotate(pz.tail); const w = P.tail.w * k, h = P.tail.h * k; c.drawImage(P.tail.cv, -w * 0.9, -h * 0.5, w, h); c.restore(); }
    c.drawImage(P.torso.cv, -tw / 2, -th * 0.94, tw, th);
    const hv = (pz.hv && P[pz.hv]) ? P[pz.hv] : P.head, hn = S.head.neck, hw = hv.w * k, hh = hv.h * k;
    c.save(); c.translate(nk[0], nk[1]); c.rotate(pz.head); c.drawImage(hv.cv, -hw * hn[0], -hh * hn[1], hw, hh);
    if (dbg) { c.strokeStyle = '#ffd400'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -hh * 0.45); c.stroke(); dot(c, 0, 0, '#ffd400'); }
    c.restore();
    if (dbg) { c.strokeStyle = '#00e5ff'; c.lineWidth = 4; c.beginPath(); c.moveTo(sB[0], sB[1]); c.lineTo(nk[0], nk[1]); c.lineTo(sF[0], sF[1]); c.moveTo(nk[0], nk[1]); c.lineTo(hipC[0], hipC[1]); c.stroke(); c.beginPath(); c.moveTo(hB[0], hB[1]); c.lineTo(hF[0], hF[1]); c.stroke(); [sB, sF, nk, hB, hF].forEach(q => dot(c, q[0], q[1], '#00e5ff')); }
  });
  body(() => arm(sB, pz.ab, true, '#ff5252'));
  leg(hF, pz.f, false, '#69f0ae');
  body(() => arm(sF, pz.af, false, '#69f0ae'));
  c.restore();
  return { k, h: total * k, w: tw };
}
root.Rig = { draw, get, reset: () => { for (const k in cache) delete cache[k]; for (const k in gcache) delete gcache[k]; }, has: (n, g) => !!get(n, g), pose, air: (n, g, o) => (typeof document === 'undefined' ? 0 : Math.max(0, rawGap(n, g, Object.assign({}, o, { _p: 1 })))) };
})(window);
