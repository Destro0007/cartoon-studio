/* RigPlayer: plays See-through layered characters (layers/out/<name>/layers.json + PNGs) inside Cartoon Studio.
   JS port of layers/walk.py + layers/talk.py: walk cycle (leg flow warp, body bob/sway, head+hair lag, per-arm swing by
   nearest bone), idle+talk with mouth shapes (Rhubarb cues, or amplitude lip sync from any audio), blink, "on twos".
   Offline, no AI, no network. */
(function (root) {
  'use strict';
  const RP = root.RigPlayer = { rig: null, mode: 'walk', twos: false, audio: null, cues: null, amp: null };
  const HEAD = new Set(['face', 'ears', 'mouth', 'nose', 'eyelash', 'eyewhite', 'eyebrow', 'irides', 'front hair', 'back hair']);
  const EYE = new Set(['eyewhite', 'irides', 'eyelash']);
  const PFSKIP = new Set(['eyewhite', 'irides', 'eyelash', 'eyebrow', 'nose', 'mouth']);
  RP.FACES = { aryan: { hairStyle: 'spiky', jaw: .4, iris: '#4a3020', hair: '#0b0b0a', tilt: 4, browTilt: 2 }, raghav: { hairStyle: 'swept', jaw: .8, iris: '#2a2a33', hair: '#0c0d0e', tilt: 8, eyeH: .1, browTilt: 9, lashW: 1.2 },
    dev: { hairStyle: 'messy', jaw: .2, iris: '#5a4026', hair: '#17130f', tilt: 1, eyeH: .14, eyeW: .26, browTilt: -2 }, kabir: { hairStyle: 'cropped', jaw: .7, iris: '#3a2c20', hair: '#0d0b09', tilt: 3, browTilt: 5 },
    grandmaster: { hairStyle: 'bald', beard: 1, iris: '#6a5a3a', hair: '#d8d4cc', tilt: -1, eyeH: .09, eyeW: .22, browTilt: -3, lashW: .7 } };
  function skinOf(fc) {   // average colour of the painted face layer (centre area) so the turned head matches it
    try { const cv = fc.cv, w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(w * .35 | 0, h * .55 | 0, Math.max(1, w * .3 | 0), Math.max(1, h * .25 | 0)).data; let a = 0, R_ = 0, G_ = 0, B_ = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { R_ += d[i]; G_ += d[i + 1]; B_ += d[i + 2]; a++; }
      return a ? '#' + [R_, G_, B_].map(v => ('0' + Math.round(v / a).toString(16)).slice(-2)).join('') : null; } catch (e) { return null; } }
  function pfSetup(R) {   // place the shared parametric face from the generated face/eye/mouth layer boxes
    const fc = get(R, 'face'), ew = get(R, 'eyewhite') || get(R, 'eyelash'); if (!fc || !ew) return null;
    const S = fc.bb[2] - fc.bb[0], ex = (ew.bb[0] + ew.bb[2]) / 2, ey = (ew.bb[1] + ew.bb[3]) / 2, br = get(R, 'eyebrow'), no = get(R, 'nose'), mo = get(R, 'mouth');
    const key = Object.keys(RP.FACES).find(k => R.name.indexOf(k) !== -1) || 'aryan';
    return { cx: ex, ey, S, browDy: br ? ey - (br.bb[1] + br.bb[3]) / 2 : S * .13, noseDy: no ? (no.bb[1] + no.bb[3]) / 2 - ey : S * .19, mouthDy: mo ? (mo.bb[1] + mo.bb[3]) / 2 - ey : S * .33,
      gap: Math.min(.3, ((ew.bb[2] - ew.bb[0]) / S) * .34), P: Object.assign({ skin: skinOf(fc) || '#c99a80', hairStyle: 'cropped', cheek: 1.18, hairBig: 1 }, RP.FACES[key]) };
  }
  const LOW = new Set(['bottomwear', 'footwear']);
  const TARGET_H = 720, PAD = 24, FPS = 25;
  const ss = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
  function aff(p, ang, dx, dy, sx, sy) {
    dx = dx || 0; dy = dy || 0; sx = sx == null ? 1 : sx; sy = sy == null ? 1 : sy;
    const r = ang * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), a = c * sx, b = s * sx, cc = -s * sy, d = c * sy;
    return [a, b, cc, d, p[0] - (a * p[0] + cc * p[1]) + dx, p[1] - (b * p[0] + d * p[1]) + dy];
  }
  function xhrJSON(url) {
    return new Promise((res, rej) => {
      const x = new XMLHttpRequest(); x.open('GET', url);
      x.onload = () => { if (x.status === 200 || x.status === 0) { try { res(JSON.parse(x.responseText)); } catch (e) { rej(e); } } else rej(new Error('HTTP ' + x.status + ' ' + url)); };
      x.onerror = () => rej(new Error('cannot load ' + url)); x.send();
    });
  }
  const loadImg = url => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('image ' + url)); i.src = url; });
  function boxBlur(a, w, h, r) {
    const t = new Float32Array(a.length), o = new Float32Array(a.length), n = 2 * r + 1;
    for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * w + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) { t[y * w + x] = s / n; s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) { o[y * w + x] = s / n; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
    return o;
  }

  /* ---------- loading and rig set-up ---------- */
  RP.load = async function (name, targetH) {
    const base = 'layers/out/' + name + '/';
    const meta = await xhrJSON(base + 'layers.json');
    const imgs = await Promise.all(meta.layers.map(l => loadImg(base + 'layers/' + l.file)));
    let ux0 = 1e9, uy0 = 1e9, ux1 = -1e9, uy1 = -1e9;
    meta.layers.forEach(l => { ux0 = Math.min(ux0, l.bbox[0]); uy0 = Math.min(uy0, l.bbox[1]); ux1 = Math.max(ux1, l.bbox[2]); uy1 = Math.max(uy1, l.bbox[3]); });
    const m = 30, cx0 = Math.max(0, ux0 - m), cy0 = Math.max(0, uy0 - m), s = Math.min(1, (targetH || TARGET_H) / (uy1 - uy0));
    const R = { name, s, layers: [], FH: (uy1 - uy0) * s, FX: ((ux0 + ux1) / 2 - cx0) * s, top: (uy0 - cy0) * s, bottom: (uy1 - cy0) * s, arm: null, low: [] };
    meta.layers.forEach((l, i) => {
      const x0 = (l.bbox[0] - cx0) * s, y0 = (l.bbox[1] - cy0) * s, w = Math.max(1, Math.round((l.bbox[2] - l.bbox[0]) * s)), h = Math.max(1, Math.round((l.bbox[3] - l.bbox[1]) * s));
      const cv = document.createElement('canvas'); cv.width = w + 2 * PAD; cv.height = h + 2 * PAD;
      const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(imgs[i], PAD, PAD, w, h);
      R.layers.push({ n: l.name, cv, c, bx: x0 - PAD, by: y0 - PAD, w: cv.width, h: cv.height, bb: [x0, y0, x0 + w, y0 + h] });
    });
    setup(R); return R;
  };
  const get = (R, n) => R.layers.find(L => L.n === n);
  const bbc = L => [(L.bb[0] + L.bb[2]) / 2, (L.bb[1] + L.bb[3]) / 2];

  function setup(R) {
    fixes(R);
    const nk = get(R, 'neck'); R.neck = nk ? [(nk.bb[0] + nk.bb[2]) / 2, nk.bb[3]] : [R.FX, R.top + .17 * R.FH];
    const pb = get(R, 'bottomwear'); R.hipy = pb ? pb.bb[1] + .12 * (pb.bb[3] - pb.bb[1]) : R.top + .47 * R.FH;
    R.legc = pb ? (pb.bb[0] + pb.bb[2]) / 2 : R.FX; R.legw = pb ? pb.bb[2] - pb.bb[0] : .2 * R.FH;
    // legs: smooth flow warp weights
    R.layers.filter(L => LOW.has(L.n)).forEach(L => {
      const n = L.w * L.h, aL = new Float32Array(n), aR = new Float32Array(n), src = L.c.getImageData(0, 0, L.w, L.h);
      for (let j = 0; j < L.h; j++) for (let i = 0; i < L.w; i++) {
        const X = L.bx + i, Y = L.by + j, gL = 1 - ss(X, R.legc - .12 * R.legw, R.legc + .12 * R.legw), wy = Math.pow(Math.min(1, Math.max(0, (Y - R.hipy) / (R.bottom - R.hipy))), 1.5);
        aL[j * L.w + i] = gL * wy; aR[j * L.w + i] = (1 - gL) * wy;
      }
      L.warp = { kind: 'leg', aL, aR, src32: new Uint32Array(src.data.buffer.slice(0)), dst: L.c.createImageData(L.w, L.h) };
    });
    armSetup(R);
    // mouth info
    const mo = get(R, 'mouth');
    if (mo) {
      const d = mo.c.getImageData(0, 0, mo.w, mo.h).data; let r = 0, g = 0, b = 0, k = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { r += d[i]; g += d[i + 1]; b += d[i + 2]; k++; }
      let lip = k ? [r / k, g / k, b / k] : [190, 90, 90]; if ((lip[0] + lip[1] + lip[2]) / 3 > 150) lip = lip.map(v => v * .75);
      R.mouth = { cx: (mo.bb[0] + mo.bb[2]) / 2, cy: (mo.bb[1] + mo.bb[3]) / 2, mw: Math.max(14, mo.bb[2] - mo.bb[0]), lip: 'rgb(' + lip.map(Math.round).join(',') + ')' };
    }
  }

  function fixes(R) {   // grey sleeve patch + V-neck notch (same two fixes as walk.py)
    const tw = get(R, 'topwear'), hw = get(R, 'handwear'), nk = get(R, 'neck');
    let mean = null;
    if (tw) {
      const d = tw.c.getImageData(0, 0, tw.w, tw.h).data; let r = 0, g = 0, b = 0, k = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; k++; }
      if (k) mean = [r / k, g / k, b / k];
    }
    if (hw && mean) {
      const id = hw.c.getImageData(0, 0, hw.w, hw.h), d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] <= 20) continue; const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
        if ((mx - mn) / (mx + 1) < .12 && mx < 232) for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * .25 + mean[k] * .75;
      }
      hw.c.putImageData(id, 0, 0);
    }
    if (tw && nk) {
      const nd = nk.c.getImageData(0, 0, nk.w, nk.h).data, op = []; for (let i = 0; i < nd.length; i += 4) if (nd[i + 3] > 200) op.push(i);
      if (!op.length) return; const last = op.slice(-Math.max(50, op.length >> 2)); let r = 0, g = 0, b = 0;
      last.forEach(i => { r += nd[i]; g += nd[i + 1]; b += nd[i + 2]; });
      const skin = [r, g, b].map(v => v / last.length * .97);
      const fc = document.createElement('canvas'); fc.width = tw.w; fc.height = tw.h; const fx = fc.getContext('2d'), fid = fx.createImageData(tw.w, tw.h);
      const td = tw.c.getImageData(0, 0, tw.w, tw.h).data, y0 = Math.round(tw.bb[1] - tw.by), y1 = y0 + Math.round(.35 * (tw.bb[3] - tw.bb[1]));
      for (let y = y0; y < y1 && y < tw.h; y++) {
        let a = -1, z = -1; for (let x = 0; x < tw.w; x++) if (td[(y * tw.w + x) * 4 + 3] > 30) { if (a < 0) a = x; z = x; }
        if (a < 0) continue;
        for (let x = a; x <= z; x++) if (td[(y * tw.w + x) * 4 + 3] <= 30) { const o = (y * tw.w + x) * 4; fid.data[o] = skin[0]; fid.data[o + 1] = skin[1]; fid.data[o + 2] = skin[2]; fid.data[o + 3] = 255; }
      }
      fx.putImageData(fid, 0, 0);
      R.layers.splice(R.layers.indexOf(nk), 0, { n: 'chestfill', cv: fc, c: fx, bx: tw.bx, by: tw.by, w: tw.w, h: tw.h, bb: tw.bb });
    }
  }

  function armSetup(R) {   // split 'handwear' by nearest bone, per-side skinning weights
    const hw = get(R, 'handwear'); if (!hw) return;
    const id = hw.c.getImageData(0, 0, hw.w, hw.h), d = id.data, W = hw.w, H = hw.h, mask = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) mask[i] = d[i * 4 + 3] > 20 ? 1 : 0;
    // connected pieces (4-neighbour); one piece = arms joined (holding something): no swing
    const lab = new Int32Array(W * H); let big = 0; const stack = [];
    for (let i = 0; i < W * H; i++) if (mask[i] && !lab[i]) {
      let cnt = 0; stack.push(i); lab[i] = 1;
      while (stack.length) { const p = stack.pop(); cnt++; const x = p % W, y = (p / W) | 0;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) return; const q = ny * W + nx; if (mask[q] && !lab[q]) { lab[q] = 1; stack.push(q); } }); }
      if (cnt > 130) big++;
    }
    R.armInfo = big + ' arm piece(s)'; if (big < 2) return;
    let y0 = 1e9, y1 = -1e9; const pts = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (mask[j * W + i]) { pts.push([hw.bx + i, hw.by + j]); y0 = Math.min(y0, hw.by + j); y1 = Math.max(y1, hw.by + j); }
    const alen = Math.max(1, y1 - y0), cxb = R.neck ? R.neck[0] : R.FX, bones = [];
    for (let side = 0; side < 2; side++) {
      const sel = pts.filter(p => side === 0 ? p[0] < cxb : p[0] >= cxb); if (sel.length < 40) return;
      const tp = sel.filter(p => p[1] < y0 + .12 * alen), lw = sel.filter(p => p[1] > y1 - .2 * alen), mean = (a, k) => a.reduce((s, p) => s + p[k], 0) / a.length;
      bones.push([[tp.length > 5 ? mean(tp, 0) : mean(sel, 0), y0 + .05 * alen], [lw.length > 5 ? mean(lw, 0) : mean(sel, 0), lw.length > 5 ? mean(lw, 1) : y1]]);
    }
    const segd = (px, py, a, b) => { const abx = b[0] - a[0], aby = b[1] - a[1], L2 = abx * abx + aby * aby + 1e-6, t = Math.min(1, Math.max(0, ((px - a[0]) * abx + (py - a[1]) * aby) / L2)); return [Math.hypot(px - (a[0] + t * abx), py - (a[1] + t * aby)), t]; };
    const own = [new Float32Array(W * H), new Float32Array(W * H)], sm = [new Float32Array(W * H), new Float32Array(W * H)];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const X = hw.bx + i, Y = hw.by + j, a = segd(X, Y, bones[0][0], bones[0][1]), b = segd(X, Y, bones[1][0], bones[1][1]), k = b[0] < a[0] ? 1 : 0;
      if (mask[j * W + i]) own[k][j * W + i] = 1; sm[0][j * W + i] = ss(a[1], .1, .6); sm[1][j * W + i] = ss(b[1], .1, .6);
    }
    hw.warp = { kind: 'arm', W0: boxBlur(own[0], W, H, 2), W1: boxBlur(own[1], W, H, 2), sm, sh: [bones[0][0], bones[1][0]], src32: new Uint32Array(d.buffer.slice(0)), dst: hw.c.createImageData(W, H) };
  }

  /* ---------- per-frame warps ---------- */
  function warpLayer(R, L, ph, walking) {
    const w = L.warp; if (!w) return;
    const dst32 = new Uint32Array(w.dst.data.buffer), src = w.src32, W = L.w, H = L.h; dst32.fill(0);
    if (w.kind === 'leg') {
      const la = walking ? Math.max(0, Math.sin(ph)) : 0, lb = walking ? Math.max(0, -Math.sin(ph)) : 0, kx = .004 * R.FH, amp = .052 * R.FH;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const p = j * W + i, sx = Math.round(i - (-la * w.aL[p] + lb * w.aR[p]) * kx), sy = Math.round(j + (la * w.aL[p] + lb * w.aR[p]) * amp);
        if (sx >= 0 && sy >= 0 && sx < W && sy < H) dst32[p] = src[sy * W + sx];
      }
    } else {
      const sn = walking ? Math.sin(ph) : 0, rot = (RP.armRot == null ? 4 : RP.armRot) * Math.PI / 180, fs = .03;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const p = j * W + i; let dx = 0, dy = 0;
        for (let k = 0; k < 2; k++) {
          const wm = k ? w.W1[p] : w.W0[p]; if (wm < .004) continue;
          const sg = k ? -1 : 1, s = w.sm[k][p], th = rot * sn * sg * s, sc = 1 - fs * sn * sg * s, rx = L.bx + i - w.sh[k][0], ry0 = L.by + j - w.sh[k][1], ry = ry0 * sc, th2 = th * th / 2;
          dx += wm * (-th * ry - th2 * rx); dy += wm * (th * rx + (ry - ry0) - th2 * ry);
        }
        const sx = Math.round(i - dx), sy = Math.round(j - dy);
        if (sx >= 0 && sy >= 0 && sx < W && sy < H) dst32[p] = src[sy * W + sx];
      }
    }
    L.c.putImageData(w.dst, 0, 0);
  }

  /* ---------- mouth ---------- */
  const SPEC = { B: [.80, .10, 0, 1], C: [.78, .26, 1, 1], D: [.82, .42, 1, 1], E: [.56, .34, 1, 0], F: [.38, .26, 0, 0], G: [.80, .18, 0, 2], H: [.78, .24, 1, 1] };
  function drawMouth(c, code, mo) {
    const sp = SPEC[code]; if (!sp) return; const [wf, hf, tg, te] = sp, rx = wf * mo.mw / 2, ry = Math.max(hf * mo.mw / 2, 1.2), t = Math.max(1, .05 * mo.mw), cx = mo.cx, cy = mo.cy;
    c.fillStyle = mo.lip; c.beginPath(); c.ellipse(cx, cy, rx + t, ry + t, 0, 0, 7); c.fill();
    c.save(); c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.clip();
    c.fillStyle = '#2d1937'; c.fillRect(cx - rx, cy - ry, 2 * rx, 2 * ry);
    if (te === 1) { c.fillStyle = '#eeeee8'; c.fillRect(cx - rx, cy - ry, 2 * rx, code === 'B' ? 2 * ry : ry); }
    if (te === 2) { c.fillStyle = '#eeeee8'; c.fillRect(cx - rx, cy - ry, 2 * rx, ry * 1.15); c.fillStyle = mo.lip; c.fillRect(cx - rx, cy + .15 * ry, 2 * rx, ry); }
    if (code === 'B') { c.fillStyle = '#969696'; c.fillRect(cx - rx, cy - .6, 2 * rx, 1.4); }
    if (tg) { c.fillStyle = '#cd6969'; c.beginPath(); c.ellipse(cx, cy + (code === 'H' ? -.2 : .2) * ry, rx * .6, ry * .5, 0, 0, 7); c.fill(); }
    c.restore();
  }
  function cueAt(cues, t) { let lo = 0, hi = cues.length - 1, r = null; while (lo <= hi) { const m = (lo + hi) >> 1; if (cues[m].start <= t) { r = cues[m]; lo = m + 1; } else hi = m - 1; } return r && t <= r.end + 1e-6 ? r.value : 'X'; }

  /* ---------- drawing ---------- */
  RP.draw = function (R, ctx, cw, ch, t, mode, mouthCode, opts) {
    const O = opts || {};
    const walking = mode === 'walk', ph = 2 * Math.PI * t / 1.4, FH = R.FH, GY = ch - 50;
    const V = [1, 0, 0, 1, (O.x != null ? O.x : cw / 2) - R.FX, GY - R.bottom];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (O.noBg) ctx.clearRect(0, 0, cw, ch); else {
    const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#bed7eb'); g.addColorStop(1, '#e1eefa'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#879690'; ctx.fillRect(0, GY - 6, cw, ch);
    if (walking) { const off = (t * 160) % 320; ctx.fillStyle = '#5a5550'; for (let k = -1; k < 4; k++) { const x = k * 320 - off; ctx.fillRect(x, GY - .8 * R.FH * .55, 8, .8 * R.FH * .55 - 6); ctx.fillStyle = '#46423e'; ctx.fillRect(x - 18, GY - .8 * R.FH * .55 - 14, 44, 14); ctx.fillStyle = '#5a5550'; } } }
    let G, hrot, hdy, hair, blink = 1, op = 0;
    if (walking) {
      const bob = -.0034 * FH * Math.abs(Math.sin(ph)) * 1.4, sway = .0095 * FH * Math.sin(ph), rot = 1.3 * Math.sin(ph + .4);
      G = aff([R.FX, R.hipy], rot, sway, bob); hrot = -1.8 * Math.sin(ph + .4) + .9 * Math.sin(2 * ph); hdy = .0007 * FH * Math.sin(2 * ph + 1); hair = 1.4 * Math.sin(ph - .9);
      const tb = t % 2.6; if (tb > 2.3 && tb < 2.5) blink = Math.abs((tb - 2.4) / .1) * .9 + .1;
    } else {
      const OPEN = { X: 0, A: 0, B: .2, C: .5, D: 1, E: .6, F: .35, G: .2, H: .4 }; op = OPEN[mouthCode] || 0;
      const br = Math.sin(2 * Math.PI * t / 3.2); G = aff([R.FX, R.bottom], 0, 0, 0, 1, 1 + .004 * br);
      hrot = 1.0 * Math.sin(2 * Math.PI * t / 4.1) - .8 * op; hdy = .0012 * FH * op + .0006 * FH * br; hair = .9 * Math.sin(2 * Math.PI * t / 4.1 - .9);
      const tb = t % 3.4; if (tb > 3.0 && tb < 3.2) blink = Math.abs((tb - 3.1) / .1) * .9 + .1;
    }
    R.layers.forEach(L => { if (!L.warp) return;
      if (walking) { const NP = 14, k = Math.floor(((ph / (2 * Math.PI)) % 1 + 1) % 1 * NP); L.cache = L.cache || [];
        if (!L.cache[k]) { warpLayer(R, L, 2 * Math.PI * k / NP, true); const cc = document.createElement('canvas'); cc.width = L.w; cc.height = L.h; cc.getContext('2d').drawImage(L.cv, 0, 0); L.cache[k] = cc; L.wd = 1; }
        L.cur = L.cache[k]; }
      else { L.cur = null; if (L.wd !== 0) { warpLayer(R, L, ph, false); L.wd = 0; } } });   // baked walk poses (14 per layer); idle restores the plain layer once   // idle: warp is identity, restore once and skip
    const headM = mul(G, aff(R.neck, hrot, 0, hdy));
    for (const L of R.layers) {
      let M = G;
      if (HEAD.has(L.n)) { M = headM; if (L.n === 'front hair' || L.n === 'back hair') M = mul(M, aff(R.neck, hair)); }
      if (EYE.has(L.n) && blink < 1) M = mul(M, aff([0, bbc(L)[1]], 0, 0, 0, 1, blink));
      if (O.pface && O.yaw && root.FaceParts && (L.n === 'face' || L.n === 'ears' || L.n === 'front hair' || L.n === 'back hair')) { if (R.pf === undefined) R.pf = pfSetup(R) || false; if (R.pf) continue; }   // turned head: parametric head replaces the painted one
      if (O.pface && root.FaceParts && PFSKIP.has(L.n)) {
        if (L.n === 'eyewhite') { const pf = R.pf || (R.pf = pfSetup(R) || false);
          if (pf) { const Th = mul(V, headM); ctx.setTransform(Th[0], Th[1], Th[2], Th[3], Th[4], Th[5]);
            const mn = walking ? 'rest' : (op < .1 ? 'rest' : op < .45 ? 'talk' : 'open');
            if (O.yaw) FaceParts.full(ctx, pf.cx, pf.ey + .02 * pf.S, pf.S, Object.assign({}, pf.P, { yaw: O.yaw, noNeck: true, gap: pf.gap, browDy: pf.browDy, noseDy: pf.noseDy, mouthDy: pf.mouthDy, mouth: mn, blink: blink, eyeW: (pf.P.eyeW || .25) * 1.05, mouthScale: .55 }));
            else FaceParts.draw(ctx, pf.cx, pf.ey + .02 * pf.S, pf.S, Object.assign({}, pf.P, { gap: pf.gap, browDy: pf.browDy, noseDy: pf.noseDy, mouthDy: pf.mouthDy, mouth: mn, blink: blink, eyeW: (pf.P.eyeW || .25) * 1.05, mouthScale: .55 })); } }
        if (R.pf) continue;
      }
      const T = mul(V, M); ctx.setTransform(T[0], T[1], T[2], T[3], T[4], T[5]);
      if (L.n === 'mouth' && !walking && R.mouth && SPEC[mouthCode]) { drawMouth(ctx, mouthCode, R.mouth); continue; }
      ctx.drawImage(L.cur || L.cv, L.bx, L.by);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };

  /* ---------- player UI ---------- */
  let raf = 0, t0 = 0, lastKey = '';
  const $ = id => document.getElementById(id);
  function say(m) { const e = $('rigMsg'); if (e) e.textContent = m || ''; }
  RP.open = async function () {
    RP.running = true;
    if (!RP.index) {
      try { RP.index = await xhrJSON('layers/index.json'); } catch (e) { RP.index = []; say('No characters found yet (layers/index.json missing).'); }
      const sel = $('rigChar'); sel.innerHTML = RP.index.map(c => '<option value="' + c.name + '">' + c.name.replace(/_/g, ' ') + '</option>').join('');
      sel.onchange = () => RP.pick(sel.value);
    }
    if (RP.index.length && !RP.rig) await RP.pick($('rigChar').value);
    cancelAnimationFrame(raf); t0 = performance.now(); raf = requestAnimationFrame(loop);
  };
  RP.close = function () { RP.running = false; cancelAnimationFrame(raf); if (RP.audio) RP.audio.pause(); };
  RP.pick = async function (name) {
    say('Loading ' + name + '…'); RP.rig = null;
    try { RP.rig = await RP.load(name); say(RP.rig.armInfo ? RP.rig.armInfo + (RP.rig.arm === null && /^1 /.test(RP.rig.armInfo) ? ' (joined: arms stay still)' : '') : ''); }
    catch (e) { say('Could not load: ' + e.message); return; }
    const c = RP.index.find(x => x.name === name), ls = $('rigLine'); ls.innerHTML = '';
    (c && c.talk ? [c.talk] : []).forEach((tk, i) => { const o = document.createElement('option'); o.value = i; o.textContent = tk.label || 'Voice line ' + (i + 1); ls.appendChild(o); });
    RP.talks = c && c.talk ? [c.talk] : [];
  };
  RP.setMode = function (m) { RP.mode = m; if (m !== 'talk' && RP.audio) { RP.audio.pause(); RP.cues = null; RP.amp = null; } };
  RP.playLine = async function () {
    const tk = (RP.talks || [])[+$('rigLine').value || 0]; if (!tk) { say('No voice line for this character yet. Use “My own audio”.'); return; }
    RP.cues = (await xhrJSON(tk.cues)).mouthCues; RP.amp = null; startAudio(tk.audio);
  };
  RP.playFile = function (file) { if (!file) return; RP.cues = null; startAudio(URL.createObjectURL(file), true); };
  function startAudio(url, amplitude) {
    if (RP.audio) RP.audio.pause(); const a = RP.audio = new Audio(url); RP.mode = 'talk'; RP.amp = null;
    if (amplitude) {
      try {
        const AC = root.AudioContext || root.webkitAudioContext, ac = RP.ac = RP.ac || new AC(), src = ac.createMediaElementSource(a), an = ac.createAnalyser(); an.fftSize = 512;
        src.connect(an); an.connect(ac.destination); RP.amp = { an, buf: new Uint8Array(an.fftSize), code: 'X', hold: 0 }; ac.resume && ac.resume();
      } catch (e) { say('Amplitude lip sync not available: ' + e.message); }
    }
    a.onended = () => { RP.mode = 'idle'; RP.cues = null; RP.amp = null; };
    a.play().catch(e => say('Tap again to allow sound (' + e.message + ')'));
  }
  function ampCode(A) {
    A.an.getByteTimeDomainData(A.buf); let s = 0; for (let i = 0; i < A.buf.length; i++) { const v = (A.buf[i] - 128) / 128; s += v * v; }
    const rms = Math.sqrt(s / A.buf.length), want = rms < .02 ? 'X' : rms < .06 ? 'B' : rms < .12 ? 'C' : rms < .2 ? 'E' : 'D';
    if (want !== A.code && A.hold <= 0) { A.code = want; A.hold = 2; } else A.hold--; return A.code;
  }
  function loop(now) {
    if (!RP.running) return; raf = requestAnimationFrame(loop);
    const R = RP.rig, cv = $('rigCanvas'); if (!R || !cv) return;
    let f = Math.floor((now - t0) / 1000 * FPS); if (RP.twos) f &= ~1;
    if (f === RP._lf) return; RP._lf = f;
    const mode = RP.mode === 'walk' ? 'walk' : 'talk'; let code = 'X';
    if (RP.mode === 'talk' && RP.audio && !RP.audio.paused) code = RP.cues ? cueAt(RP.cues, RP.audio.currentTime) : (RP.amp ? ampCode(RP.amp) : 'C');
    RP.draw(R, cv.getContext('2d'), cv.width, cv.height, f / FPS, mode, code);
  }
})(window);
