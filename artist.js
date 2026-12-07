/* ToonArtist: draws cartoon art from a text prompt, offline, no AI model.
   It is a rule-based illustrator: every character, pose, face, hair style and scene below is a drawing recipe written by hand,
   in the flat-colour / thick-outline / one-shadow-tone style of the reference sheets.
   Prompt examples:  "Kaito punches Vorn on a rooftop at night, rain"  |  "Mio laughs, sunrise"  |  "Vorn falls; Kaito stands. no background" */
(function (root) {
  const A = root.ToonArtist = {};
  const D = Math.PI / 180; let OL = '#111018', LINE = false;   // manga ink; LINE = coloring-page mode (black lines on white)
  // ---------- colour helpers ----------
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  const shade = c => LINE ? '#fff' : mix(c, '#3a2a6a', 0.3);
const fc = c => LINE ? '#fff' : c;           // the one cel-shadow tone: darker and slightly violet
  const lite = c => mix(c, '#ffffff', 0.35);
  const COLORS = { red: '#d6303a', blue: '#3a7bd5', green: '#3fae5a', yellow: '#f2c230', orange: '#ff8a1f', pink: '#e8527a', purple: '#6b4bb8', white: '#f4f4f4', black: '#23233a', silver: '#dfe6f5', grey: '#8a8fa0', gray: '#8a8fa0', brown: '#7a5238', teal: '#3fd0c0', gold: '#e0b84a', blonde: '#f2d36b', cyan: '#3fd0e0', navy: '#27306a' };
  // ---------- characters (recipes) ----------
  const CH = {
    kaito: { H: 620, build: 'slim', skin: '#f4d2b8', hair: '#dfe6f5', style: 'spiky', eye: '#4aa8e8', top: '#23233a', trim: '#e0b84a', pants: '#1d1d30', boots: '#6b4a3a', scarf: '#d6303a', coat: true },
    vorn: { H: 760, build: 'big', skin: '#c98e6a', hair: '#5a3a8c', style: 'long', eye: '#e0a030', top: null, pants: '#26263a', boots: '#1d1d2a', wraps: true, sash: '#3a3a55' },
    mio: { H: 470, build: 'kid', skin: '#f7d9c4', hair: '#ff8a2a', style: 'bob', eye: '#c2561a', top: '#f2c230', pants: '#2a3a6a', boots: '#c89a30', goggles: true },
    hero: { H: 620, build: 'slim', skin: '#f0cdb0', hair: '#2b2b3d', style: 'spiky', eye: '#3a7bd5', top: '#3a7bd5', trim: '#f4f4f4', pants: '#23233a', boots: '#3a2a22' },
    girl: { H: 560, build: 'slim', skin: '#f7d9c4', hair: '#7a3a2a', style: 'bob', eye: '#3fae5a', top: '#e8527a', pants: '#2a3a6a', boots: '#f4f4f4' },
    brute: { H: 760, build: 'big', skin: '#b87a58', hair: '#1d1d2a', style: 'long', eye: '#d6303a', top: null, pants: '#3a3a55', boots: '#1d1d2a', wraps: true, sash: '#d6303a' }
  };
  const ALIAS = { boy: 'hero', man: 'hero', hero: 'hero', guy: 'hero', woman: 'girl', girl: 'girl', lady: 'girl', kid: 'mio', child: 'mio', villain: 'brute', monster: 'brute', giant: 'brute', enemy: 'brute', brute: 'brute' };
  // ---------- poses: [dx, dy, lean, head, armA(up,fore), armB(up,fore), legA(thigh,shin), legB(thigh,shin), face, flags] ----------
  // angles are degrees from "straight down", positive toward the way the character faces. A = front limb, B = back limb.
  const POSE = {
    stand: [0, 0, 2, 0, 8, 14, -6, -4, 4, 2, -6, -4, 'neutral'],
    guard: [0.01, 0.035, 9, 0, 55, 160, 35, 150, 30, 8, -24, -14, 'grit'],
    windup: [-0.02, 0.04, -6, -4, 20, 150, 60, 140, 14, 4, -30, -12, 'grit'],
    punch: [0.05, 0.055, 20, 3, 88, 90, 30, 150, 42, 8, -36, -12, 'grit'],
    kick: [-0.03, 0, -15, -4, -30, -20, 52, 74, 78, 88, -4, 0, 'grit'],
    block: [0, 0.04, 8, 4, 72, 172, 62, 166, 22, 0, -22, -8, 'grit'],
    hit: [-0.05, 0.01, -22, -16, -50, -70, -30, -60, 10, -12, -18, -30, 'hurt'],
    fall: [-0.02, 0.43, -88, -84, -100, -95, -70, -80, 84, 87, 80, 84, 'closed', 'lie'],
    jump: [0, -0.12, 6, 0, 120, 140, 100, 120, 62, -22, 40, -40, 'grit', 'air'],
    laugh: [0, 0, -6, -10, 24, 78, 12, 62, 6, 2, -8, -4, 'laugh'],
    shock: [-0.02, 0, -10, -6, -26, 14, -14, 18, 10, 6, -12, -8, 'shock'],
    sad: [0, 0.01, 12, 22, 6, 10, -4, -2, 2, 0, -6, -2, 'sad'],
    walk: [0, 0, 6, 0, 30, 14, -30, -12, 28, 8, -24, -34, 'neutral'],
    run: [0.02, 0.03, 20, 2, 60, 130, -55, 100, 55, -5, -45, -80, 'grit'],
    wave: [0, 0, 0, 0, 150, 175, -6, -4, 4, 2, -6, -4, 'laugh']
  };
  const VERBS = [
    [/\b(?:knocked (?:down|out)|falls?|fell|lying|lies|defeated|collapses?|down on the ground)\b/, 'fall'],
    [/\b(?:is|gets|got|was|being) (?:hit|punched|kicked|struck|slammed)|\bhurt\b|\bflinch/, 'hit'],
    [/\b(?:wind ?up|winds up|charges|pulls back)\b/, 'windup'],
    [/\b(?:kicks?|kicking|kicked)\b/, 'kick'],
    [/\b(?:punch(?:es|ing|ed)?|strikes?|attacks?|hits?|slugs?|swings?)\b/, 'punch'],
    [/\b(?:block(?:s|ing)?|defends?|shields?)\b/, 'block'],
    [/\b(?:jump(?:s|ing)?|leaps?|flies)\b/, 'jump'],
    [/\b(?:laugh(?:s|ing)?|smil(?:es|ing)|happy|giggles?|celebrat\w+)\b/, 'laugh'],
    [/\b(?:shock(?:ed)?|surprised?|scared|afraid|gasps?)\b/, 'shock'],
    [/\b(?:cr(?:y|ies|ying)|sad|sobs?|upset|sorrow)\b/, 'sad'],
    [/\b(?:runs?|running|sprints?|charging)\b/, 'run'],
    [/\b(?:walks?|walking|strolls?)\b/, 'walk'],
    [/\b(?:waves?|waving|greets?)\b/, 'wave'],
    [/\b(?:fight stance|ready|guard|fights?|angry|battle)\b/, 'guard'],
    [/\b(?:stands?|standing|idle|waits?|looks?)\b/, 'stand']
  ];
  const FACEFIX = { stand: 'neutral', walk: 'neutral' };
  A.poses = Object.keys(POSE);
  const vecOf = p => ({ v: p.slice(0, 12), face: p[12], lie: p[13] === 'lie', air: p[13] === 'air' });
  A.pose = name => vecOf(POSE[name] || POSE.stand);

  // ---------- prompt -> shots ----------
  A.parse = function (prompt, prev) {
    const text = (prompt || '').toLowerCase();
    const shots = text.split(/;|\n|\bthen\b|\bnext\b|\bafter that\b/).map(s => s.trim()).filter(Boolean);
    let bg = prev && prev.bg || 'night', rain = prev ? prev.rain : false, chars = prev ? prev.chars.map(c => ({ name: c.name, def: c.def })) : [];
    const out = [];
    for (const s of shots) {
      const spec = { text: s, bg, rain, zoom: 1, chars: [] };
      if (/coloring page|line ?art|black and white|ink only|sketch/.test(s)) { spec.lineart = true; spec.bg = 'none'; } else if (/no background|transparent|isolated|pose sheet|white background/.test(s)) spec.bg = 'none';
      else for (const [k, re] of [['sunrise', /sunrise|sunset|dawn|golden/], ['night', /night|rooftop|moon|city/], ['day', /\bday\b|street|daylight|sunny|town/], ['forest', /forest|woods|trees|jungle/], ['room', /\broom\b|indoor|inside|house|home|dojo/]]) if (re.test(s)) { spec.bg = k; break; }
      if (/\brain|storm|drizzle/.test(s)) spec.rain = true; else if (/\bdry|clear sky|no rain/.test(s)) spec.rain = false;
      else if (spec.bg !== bg && spec.bg !== 'none') spec.rain = false;
      if (/close ?up|zoom/.test(s)) spec.zoom = 2.2; else if (/wide|far/.test(s)) spec.zoom = 0.8;
      bg = spec.bg === 'none' ? bg : spec.bg; rain = spec.rain;
      // find characters in order of mention
      const names = [], seen = [];
      const re = /\b(kaito|vorn|mio|hero|boy|man|guy|girl|woman|lady|kid|child|villain|monster|giant|enemy|brute)\b/g; let m;
      while ((m = re.exec(s))) { const key = CH[m[1]] ? m[1] : ALIAS[m[1]]; if (!seen.includes(m[1])) { seen.push(m[1]); names.push({ word: m[1], key, at: m.index }); } }
      if (!names.length) chars.forEach(c => names.push({ word: c.name, key: c.name, at: 0, carried: true }));
      if (!names.length) names.push({ word: 'hero', key: 'hero', at: 0 });
      names.forEach((n, i) => {
        const end = i + 1 < names.length ? names[i + 1].at : s.length, clause = s.slice(n.at, end);
        let pose = null; for (const [rx, p] of VERBS) if (rx.test(clause)) { pose = p; break; }
        const before = i === 0 ? s.slice(0, n.at) : ''; if (!pose && before) for (const [rx, p] of VERBS) if (rx.test(before)) { pose = p; break; }
        // colour words directly before a noun: "red hair", "blue jacket"
        const def = Object.assign({}, CH[n.key]);
        const cm = clause.match(/\b(red|blue|green|yellow|orange|pink|purple|white|black|silver|grey|gray|brown|teal|gold|blonde|cyan|navy)\s+(hair|jacket|coat|shirt|top|pants|trousers|boots|eyes|skin|scarf)\b/g);
        (cm || []).forEach(x => { const [c, w] = x.split(/\s+/); const hx = COLORS[c]; if (w === 'hair') def.hair = hx; else if (/jacket|coat|shirt|top/.test(w)) def.top = hx; else if (/pants|trousers/.test(w)) def.pants = hx; else if (w === 'boots') def.boots = hx; else if (w === 'eyes') def.eye = hx; else if (w === 'scarf') def.scarf = hx; else if (w === 'skin') def.skin = hx; });
        spec.chars.push({ name: n.key, word: n.word, def, pose, clause });
      });
      // keep earlier characters on screen when this shot only names some of them (same scene)
      const prevSpec = out[out.length - 1], samePlace = prevSpec && spec.bg === prevSpec.bg && spec.chars.every(c => prevSpec.chars.some(p => p.name === c.name));
      if (samePlace) { prevSpec.chars.forEach(pc => { if (!spec.chars.some(c => c.name === pc.name)) spec.chars.push({ name: pc.name, word: pc.word, def: pc.def, pose: pc.pose === 'punch' || pc.pose === 'kick' ? 'guard' : pc.pose === 'hit' ? 'guard' : pc.pose, clause: '', carried: true }); });
        spec.chars.sort((p, q) => prevSpec.chars.findIndex(x => x.name === p.name) - prevSpec.chars.findIndex(x => x.name === q.name)); }
      // attacker -> defender: a character with no verb next to an attacker gets hit (or blocks)
      const atk = spec.chars.find(c => c.pose === 'punch' || c.pose === 'kick');
      spec.chars.forEach(c => { if (!c.pose) c.pose = atk && c !== atk ? (/block|defend|guard/.test(s) && /block|defend/.test(s) ? 'block' : 'hit') : (spec.chars.length > 1 ? 'guard' : 'stand'); });
      if (spec.chars.length > 1 && spec.chars.every(c => c.pose === 'stand')) spec.chars.forEach(c => c.pose = 'stand');
      // layout
      const n = spec.chars.length;
      spec.chars.forEach((c, i) => {
        c.dir = i === 0 ? 1 : -1; if (/back to back/.test(s)) c.dir = i === 0 ? -1 : 1;
        c.x = n === 1 ? 0.5 : 0.30 + 0.40 * i / (n - 1);
        if (samePlace) { const pc = prevSpec.chars.find(p => p.name === c.name); if (pc) { c.x = pc.base !== undefined ? pc.base : pc.x; c.dir = pc.dir; } }
        c.base = c.x; c.face = FACEFIX[c.pose] || null;
      });
      if (n > 1) { const a = spec.chars.find(c => c.pose === 'punch' || c.pose === 'kick'); if (a) { const o = spec.chars.find(c => c !== a); const gap = a.pose === 'kick' ? 0.27 : 0.2; a.x = o.x + (a.dir === 1 ? -gap : gap) * (a.pose === 'kick' ? 1.15 : 1); } }
      if (/run|walk/.test(spec.chars[0].pose) && n === 1) spec.chars[0].x = 0.42;
      chars = spec.chars; out.push(spec);
    }
    return out;
  };
  // in-between frames: linear blend of the pose numbers, eased
  A.tween = function (a, b, t) {
    const e = t * t * (3 - 2 * t), s = JSON.parse(JSON.stringify(t < 0.5 ? a : b));
    s.chars.forEach(c => {
      const ca = a.chars.find(x => x.name === c.name), cb = b.chars.find(x => x.name === c.name); if (!ca || !cb) return;
      const va = A.pose(ca.pose), vb = A.pose(cb.pose); c.vec = va.v.map((v, i) => v + (vb.v[i] - v) * e);
      c.x = ca.x + (cb.x - ca.x) * e; c.dir = t < 0.5 ? ca.dir : cb.dir; c.pose = t < 0.5 ? ca.pose : cb.pose;
    });
    s.zoom = a.zoom + (b.zoom - a.zoom) * e; return s;
  };
  A.sequence = function (prompt, tweens) {
    const shots = A.parse(prompt), out = [];
    shots.forEach((s, i) => { out.push(s); if (shots[i + 1]) for (let k = 1; k <= tweens; k++) out.push(A.tween(s, shots[i + 1], k / (tweens + 1))); });
    return out;
  };

  // ---------- low-level drawing in the house style ----------
  function shape(c, path, col, ol, k) {                  // outlined flat shape with one cel-shadow crescent
    c.lineJoin = 'round'; c.beginPath(); path(); c.lineWidth = ol * 2; c.strokeStyle = OL; c.stroke();
    c.fillStyle = shade(col); c.fill();
    c.save(); c.beginPath(); path(); c.clip();
    c.strokeStyle = LINE ? 'rgba(17,16,24,.8)' : 'rgba(17,16,40,.38)'; c.lineWidth = Math.max(1, ol * .45); c.beginPath(); const bb = Math.max(k * 5, 30); for (let i = -bb * 6; i < bb * 6; i += Math.max(4, ol * 2.6)) { c.moveTo(i, -bb * 6); c.lineTo(i + bb * 6, bb * 6); } c.stroke();   // ink hatching in the shadow
    c.translate(-k, -k * 0.7); c.beginPath(); path(); c.fillStyle = fc(col); c.fill(); c.restore();
  }
  function poly(c, pts) { return () => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }; }
  function limbs(c, segs, col, ol) {                     // chain of thick round segments, one outline around the whole union
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [p, q, w] of segs) { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.lineWidth = w + ol * 2; c.strokeStyle = OL; c.stroke(); }
    for (const [p, q, w] of segs) { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.lineWidth = w; c.strokeStyle = shade(col); c.stroke(); }
    for (const [p, q, w] of segs) { c.beginPath(); c.moveTo(p[0] - w * .13, p[1] - w * .1); c.lineTo(q[0] - w * .13, q[1] - w * .1); c.lineWidth = w * .66; c.strokeStyle = fc(col); c.stroke(); }
  }
  function circle(c, x, y, r, col, ol) { shape(c, () => c.arc(x, y, r, 0, 7), col, ol, r * .3); }

  // ---------- skeleton ----------
  function skeleton(def, vec, lie, air, H) {
    const T = .25 * H, S = .24 * H, TO = .30 * H, UA = .165 * H, FA = .155 * H, sd = a => [Math.sin(a * D), Math.cos(a * D)];
    const hip = [vec[0] * H, -(T + S) + vec[1] * H], up = [Math.sin(vec[2] * D), -Math.cos(vec[2] * D)];
    const chain = (o, a, l1, l2) => { const d1 = sd(a[0]), d2 = sd(a[1]), m = [o[0] + d1[0] * l1, o[1] + d1[1] * l1]; return [o, m, [m[0] + d2[0] * l2, m[1] + d2[1] * l2]]; };
    const sh = [hip[0] + up[0] * TO * .9, hip[1] + up[1] * TO * .9], neck = [hip[0] + up[0] * TO, hip[1] + up[1] * TO];
    const j = { hip, sh, neck, up, a1: chain(sh, [vec[4], vec[5]], UA, FA), a2: chain(sh, [vec[6], vec[7]], UA, FA), l1: chain(hip, [vec[8], vec[9]], T, S), l2: chain(hip, [vec[10], vec[11]], T, S) };
    const lo = lie ? Math.max(j.l1[2][1], j.l2[2][1], hip[1], sh[1], j.a1[2][1], j.a2[2][1]) + .05 * H : Math.max(j.l1[2][1], j.l2[2][1]) + .035 * H;
    const dy = air ? 0 : -lo; for (const k of ['hip', 'sh', 'neck']) j[k] = [j[k][0], j[k][1] + dy];
    for (const k of ['a1', 'a2', 'l1', 'l2']) j[k] = j[k].map(p => [p[0], p[1] + dy]);
    j.head = vec[3]; return j;
  }

  // ---------- head ----------
  function drawHead(c, d, j, face, H, ol, t, hipVel) {
    const r = H * (d.build === 'kid' ? .135 : d.build === 'big' ? .092 : .098), dir = [Math.sin((j.head + 0) * D), -Math.cos(j.head * D)];
    const lean = Math.atan2(j.up[0], -j.up[1]) / D, tilt = j.head - 0, hc = [j.neck[0] + j.up[0] * r * .95, j.neck[1] + j.up[1] * r * .95];
    c.save(); c.translate(hc[0], hc[1]); c.rotate((tilt - lean * .0) * D * .6 + (lean * D) * .4); c.scale(r, r);
    const o = ol / r, sk = d.skin, hair = d.hair, hl = hair;
    const flow = Math.max(-1, Math.min(1, (j.hip[0] - 0) / H * 0 + Math.sin(t / 5) * .15 - (lean > 10 ? .3 : 0)));
    // back hair
    if (d.style === 'spiky') shape(c, poly(c, [[-.7, -.8], [-1.5, -.95], [-1.1, -.4], [-1.75, -.1], [-1.1, .2], [-1.5, .75], [-.7, .55]]), hair, o, .18);
    if (d.style === 'long') shape(c, () => { c.moveTo(-.8, -.85); c.bezierCurveTo(-2.1, -.7, -2.2 + flow, 1.8, -1.9 + flow * 1.5, 3.9); c.lineTo(-1.3, 4.1); c.lineTo(-1.1 + flow, 3.4); c.lineTo(-.8 + flow, 3.8); c.bezierCurveTo(-.7, 2.2, -.3, 1.1, -.2, .5); c.closePath(); }, hair, o, .25);
    if (d.style === 'bob') shape(c, () => { c.moveTo(-1.05, -.5); c.bezierCurveTo(-1.7, .1, -1.55, 1.25, -.9, 1.45); c.lineTo(-.3, .9); c.lineTo(-.2, -.2); c.closePath(); }, hair, o, .2);
    // ear + face
    circle(c, -.88, .12, .2, sk, o);
    shape(c, () => { c.moveTo(-.94, 0); c.bezierCurveTo(-.94, -1.12, .94, -1.12, .94, 0); c.bezierCurveTo(.94, .62, .4, 1.1, .12, 1.15); c.bezierCurveTo(-.3, 1.1, -.94, .64, -.94, 0); c.closePath(); }, sk, o, .13);
    // eyes (3/4 view, pushed toward the facing side)
    const eye = (x, y, w, h) => {
      c.save(); c.translate(x, y);
      if (face === 'closed' || face === 'laugh') { c.beginPath(); c.lineWidth = o * 1.4; c.lineCap = 'round'; c.strokeStyle = OL; if (face === 'laugh') { c.arc(0, .06, w * .8, Math.PI * 1.1, Math.PI * 1.9); } else { c.moveTo(-w * .8, 0); c.quadraticCurveTo(0, h * .6, w * .8, -h * .1); } c.stroke(); }
      else if (face === 'hurt') { c.beginPath(); c.lineWidth = o * 1.5; c.lineCap = 'round'; c.strokeStyle = OL; c.moveTo(-w * .7, -h * .5); c.lineTo(w * .6, 0); c.lineTo(-w * .7, h * .5); c.stroke(); }
      else { const sc = face === 'shock' ? 1.18 : face === 'grit' ? .86 : 1;
        c.beginPath(); c.ellipse(0, 0, w * sc, h * sc, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = o * .9; c.strokeStyle = OL; c.stroke();
        c.beginPath(); c.ellipse(w * .12, h * .05, w * (face === 'shock' ? .45 : .72) * sc, h * (face === 'shock' ? .5 : .88) * sc, 0, 0, 7); c.fillStyle = fc(d.eye); c.fill();
        c.beginPath(); c.ellipse(w * .15, h * .08, w * .3 * sc, h * .42 * sc, 0, 0, 7); c.fillStyle = OL; c.fill();
        c.beginPath(); c.arc(w * .02, -h * .25, w * .17, 0, 7); c.fillStyle = '#fff'; c.fill();
        c.beginPath(); c.lineWidth = o * 3.4; c.lineCap = 'round'; c.strokeStyle = OL; c.arc(0, 0, w * sc * 1.02, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); c.beginPath(); c.arc(w * .3, h * .3, w * .1, 0, 7); c.fillStyle = '#fff'; c.fill(); }
      c.restore(); };
    eye(.12, .05, .2, .27); eye(.62, .06, .22, .3);
    // brows
    const brow = (x, y, a, len) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(-len, 0); c.lineTo(len, 0); c.lineWidth = o * 2.4; c.lineCap = 'round'; c.strokeStyle = LINE ? OL : mix(hair, '#000000', .55); c.stroke(); c.restore(); };
    const ba = face === 'grit' ? .38 : face === 'sad' ? -.35 : face === 'hurt' ? .45 : face === 'shock' ? -.1 : 0;
    brow(.12, -.34, ba, .24); brow(.64, -.35, -ba, .26);
    // mouth
    c.beginPath(); c.lineWidth = o * 1.3; c.lineCap = 'round'; c.strokeStyle = OL;
    if (face === 'laugh') { c.moveTo(.2, .55); c.quadraticCurveTo(.5, 1.05, .85, .55); c.closePath(); c.fillStyle = '#7a1f2e'; c.fill(); c.stroke(); c.beginPath(); c.arc(.52, .78, .13, 0, 7); c.fillStyle = '#ff8aa0'; c.fill(); }
    else if (face === 'shock') { c.ellipse(.5, .66, .1, .17, 0, 0, 7); c.fillStyle = '#7a1f2e'; c.fill(); c.stroke(); }
    else if (face === 'hurt' || face === 'closed') { c.ellipse(.5, .66, .13, .1, 0, 0, 7); c.fillStyle = '#7a1f2e'; c.fill(); c.stroke(); }
    else if (face === 'grit') { c.moveTo(.2, .62); c.lineTo(.8, .58); c.stroke(); c.beginPath(); c.moveTo(.3, .62); c.lineTo(.7, .58); c.lineTo(.68, .72); c.lineTo(.34, .74); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.stroke(); }
    else if (face === 'sad') { c.moveTo(.25, .75); c.quadraticCurveTo(.5, .55, .78, .75); c.stroke(); }
    else { c.moveTo(.28, .62); c.quadraticCurveTo(.5, .74, .76, .6); c.stroke(); }
    c.beginPath(); c.moveTo(.42, .3); c.lineTo(.5, .4); c.lineTo(.42, .42); c.lineWidth = o; c.strokeStyle = shade(sk); c.stroke();   // nose
    // front hair
    if (d.style === 'spiky') shape(c, poly(c, [[-1.02, -.1], [-1.2, -.7], [-.8, -.95], [-.85, -1.55], [-.35, -1.15], [-.2, -1.7], [.2, -1.2], [.5, -1.62], [.75, -1.0], [1.18, -1.12], [1.06, -.55], [1.12, -.15], [.85, -.42], [.62, -.02], [.42, -.5], [.18, -.02], [-.05, -.55], [-.3, -.08], [-.55, -.5], [-.95, .22]]), hair, o, .2);
    if (d.style === 'long') shape(c, () => { c.moveTo(-1.02, .12); c.bezierCurveTo(-1.2, -1.6, 1.15, -1.65, 1.12, -.2); c.lineTo(.92, -.08); c.lineTo(.68, -.58); c.lineTo(.46, -.02); c.lineTo(.22, -.55); c.lineTo(-.04, .05); c.lineTo(-.3, -.5); c.bezierCurveTo(-.7, -.3, -.9, 0, -1.02, .12); c.closePath(); }, hair, o, .2);
    if (d.style === 'bob') { shape(c, () => { c.moveTo(-1.05, .35); c.bezierCurveTo(-1.3, -1.5, 1.2, -1.6, 1.12, -.1); c.lineTo(.85, -.05); c.lineTo(.6, -.5); c.lineTo(.3, -.05); c.lineTo(0, -.48); c.lineTo(-.3, 0); c.bezierCurveTo(-.6, -.2, -.8, .1, -1.05, .35); c.closePath(); }, hair, o, .2);
      shape(c, () => { c.moveTo(-.95, 0); c.bezierCurveTo(-1.15, .6, -1.0, 1.1, -.7, 1.2); c.lineTo(-.5, .5); c.lineTo(-.55, 0); c.closePath(); }, hair, o, .15); }
    { c.strokeStyle = LINE ? OL : mix(hair, '#000000', .45); c.lineWidth = o * .8; c.lineCap = 'round';        // ink strands inside the hair
      const tips = d.style === 'spiky' ? [[-.8, -1.4], [-.3, -1.55], [.2, -1.2], [.55, -1.45], [.9, -1.0]] : [[-.7, -1.2], [-.2, -1.35], [.3, -1.3], [.8, -1.0]];
      tips.forEach(p => { c.beginPath(); c.moveTo(p[0] * .5, -.15); c.quadraticCurveTo(p[0] * .75 - .1, p[1] * .55, p[0], p[1] * .92); c.stroke(); }); }
    if (d.goggles) { c.beginPath(); c.moveTo(-1.0, -.62); c.quadraticCurveTo(0, -1.1, 1.05, -.6); c.lineWidth = .3; c.strokeStyle = OL; c.stroke(); c.lineWidth = .18; c.strokeStyle = '#34304a'; c.stroke(); circle(c, .05, -1.05, .42, '#3fd0c0', o); circle(c, .75, -.95, .36, '#3fd0c0', o); c.beginPath(); c.arc(-.05, -1.15, .12, 0, 7); c.fillStyle = '#fff'; c.fill(); }
    c.restore();
  }

  // ---------- full character ----------
  A.drawChar = function (c, ch, x, gy, dir, u, t) {
    const def = ch.def || CH[ch.name] || CH.hero, H = def.H * u, ol = Math.max(1.6, H * .0075), pv = ch.vec ? { v: ch.vec, face: A.pose(ch.pose).face, lie: A.pose(ch.pose).lie, air: A.pose(ch.pose).air } : A.pose(ch.pose);
    const face = ch.face || pv.face, j = skeleton(def, pv.v, pv.lie, pv.air, H), big = def.build === 'big', kid = def.build === 'kid';
    const aw = H * (big ? .1 : kid ? .07 : .058), lw = H * (big ? .12 : kid ? .085 : .075), sw = H * (big ? .3 : kid ? .19 : .21), ww = H * (big ? .22 : kid ? .17 : .15);
    c.save(); c.translate(x, gy); c.scale(dir, 1);
    c.beginPath(); c.ellipse(0, 0, H * (pv.air ? .12 : .26), H * .03, 0, 0, 7); c.fillStyle = 'rgba(10,8,30,.28)'; c.fill();     // ground shadow
    const arm = (a, skinOnly) => {
      const sleeve = def.top && !skinOnly ? def.top : def.skin, hand = [a[2][0], a[2][1]];
      limbs(c, [[a[0], a[1], aw], [a[1], a[2], aw * .92]], sleeve, ol);
      if (def.wraps) { const d = [a[2][0] - a[1][0], a[2][1] - a[1][1]], L = Math.hypot(d[0], d[1]); for (let k = .25; k < 1; k += .22) { const p = [a[1][0] + d[0] * k, a[1][1] + d[1] * k]; c.beginPath(); c.moveTo(p[0] - d[1] / L * aw * .5, p[1] + d[0] / L * aw * .5); c.lineTo(p[0] + d[1] / L * aw * .5, p[1] - d[0] / L * aw * .5); c.lineWidth = aw * .32; c.strokeStyle = '#eee9dd'; c.lineCap = 'butt'; c.stroke(); } }
      circle(c, hand[0], hand[1], aw * .62, def.wraps ? '#eee9dd' : def.skin, ol * .9);
    };
    const leg = l => { const col = def.pants, ank = l[2], d = [Math.sin((l[1] ? 0 : 0) * D), 0];
      limbs(c, [[l[0], l[1], lw], [l[1], l[2], lw * .88]], col, ol); };
    const boot = (l, shinA) => { const a = l[2], fd = [Math.sin((shinA + 90) * D), Math.cos((shinA + 90) * D)], toe = [a[0] + fd[0] * H * .1, a[1] + fd[1] * H * .1];
      limbs(c, [[[a[0] - fd[0] * H * .01, a[1] - fd[1] * H * .01 - H * .02], toe, H * .068]], def.boots, ol); };
    const vec = pv.v;
    // hair behind the body is drawn inside drawHead; order: back arm, back leg, torso, front leg, head, front arm
    arm(j.a2); leg(j.l2); boot(j.l2, vec[11]);
    const u0 = j.up, n0 = [-u0[1] * -1, u0[0] * -1], nx = [Math.cos(vec[2] * D), Math.sin(vec[2] * D)];
    const P = (o, n, k, uu, m) => [o[0] + n[0] * k + uu[0] * m, o[1] + n[1] * k + uu[1] * m];
    const hipL = P(j.hip, nx, -ww / 2, u0, 0), hipR = P(j.hip, nx, ww / 2, u0, 0), shL = P(j.sh, nx, -sw / 2, u0, 0), shR = P(j.sh, nx, sw / 2, u0, 0);
    if (def.style === 'long') { /* long hair falls behind torso: drawn with head */ }
    const torsoCol = def.top || def.skin;
    shape(c, () => { c.moveTo(hipL[0], hipL[1]); c.quadraticCurveTo((hipL[0] + shL[0]) / 2 - sw * .05, (hipL[1] + shL[1]) / 2, shL[0], shL[1]); c.lineTo(shR[0], shR[1]); c.quadraticCurveTo((hipR[0] + shR[0]) / 2 + sw * .05, (hipR[1] + shR[1]) / 2, hipR[0], hipR[1]); c.closePath(); }, torsoCol, ol, sw * .08);
    if (def.coat) {                                                                // long coat skirt with gold trim
      const sway = Math.sin(t / 6) * H * .015 - Math.max(0, vec[2]) * H * .003, hl = P(j.hip, nx, -ww * .78, u0, -H * .27), hr = P(j.hip, nx, ww * .62, u0, -H * .24);
      const f = [[hipL[0] - ww * .1, hipL[1]], [hl[0] - H * .05 + sway, hl[1]], [hr[0] + sway * .3, hr[1]], [hipR[0] + ww * .05, hipR[1]]];
      shape(c, poly(c, f), def.top, ol, sw * .08); c.beginPath(); c.moveTo(f[1][0], f[1][1]); c.lineTo(f[2][0], f[2][1]); c.lineWidth = H * .012; c.strokeStyle = def.trim; c.stroke();
      c.beginPath(); c.moveTo(P(j.sh, nx, sw * .12, u0, 0)[0], P(j.sh, nx, sw * .12, u0, 0)[1]); c.lineTo(f[2][0] - ww * .1, f[2][1]); c.lineWidth = H * .01; c.strokeStyle = def.trim; c.stroke(); }
    if (big) { c.lineWidth = ol * .7; c.strokeStyle = shade(def.skin); c.lineCap = 'round';                  // chest + abs
      const m = P(j.sh, nx, 0, u0, -H * .07), a0 = P(j.hip, nx, 0, u0, H * .06); c.beginPath(); c.moveTo(m[0], m[1] - 0); c.lineTo(a0[0], a0[1]); c.stroke();
      for (let k = 0; k < 3; k++) { const q = P(j.hip, nx, 0, u0, H * (.09 + k * .05)); c.beginPath(); c.moveTo(q[0] - ww * .3, q[1]); c.lineTo(q[0] + ww * .3, q[1]); c.stroke(); }
      const sb = P(j.hip, nx, 0, u0, H * .02); shape(c, poly(c, [[hipL[0] - ww * .06, hipL[1] - H * .035], [hipR[0] + ww * .06, hipR[1] - H * .035], [hipR[0] + ww * .06, hipR[1] + H * .02], [hipL[0] - ww * .06, hipL[1] + H * .02]]), def.sash, ol, ww * .05); }
    leg(j.l1); boot(j.l1, vec[9]);
    if (def.scarf) { const nk = P(j.sh, nx, 0, u0, H * .01), tail = [nk[0] - H * .13 + Math.sin(t / 4) * H * .015, nk[1] + H * .1 + Math.sin(t / 5) * H * .01];
      shape(c, poly(c, [[nk[0] - sw * .35, nk[1] - H * .02], [nk[0] + sw * .35, nk[1] - H * .02], [nk[0] + sw * .3, nk[1] + H * .045], [nk[0] - sw * .35, nk[1] + H * .045]]), def.scarf, ol, H * .006);
      shape(c, poly(c, [[nk[0] - sw * .3, nk[1]], [nk[0] - sw * .1, nk[1] + H * .02], [tail[0], tail[1]], [tail[0] - H * .03, tail[1] - H * .06]]), def.scarf, ol, H * .006); }
    drawHead(c, def, j, face, H, ol, t);
    arm(j.a1);
    c.restore();
  };

  // ---------- scenes ----------
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function sky(c, W, gy, a, b) { const g = c.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, gy + 2); }
  function buildings(c, W, gy, r, col, hmin, hmax, win, roof, ol) {
    let x = -20; while (x < W) { const w = (.07 + r() * .08) * W, h = hmin + r() * (hmax - hmin);
      shape(c, poly(c, [[x, gy], [x, gy - h], [x + w, gy - h], [x + w, gy]]), col, ol, w * .05);
      if (roof && r() < .6) shape(c, poly(c, [[x - w * .05, gy - h], [x + w / 2, gy - h - w * .45], [x + w * 1.05, gy - h]]), roof, ol, w * .04);
      if (win) for (let yy = gy - h + h * .1; yy < gy - h * .15; yy += h * .16) for (let xx = x + w * .15; xx < x + w * .8; xx += w * .27) if (r() < .5) { c.fillStyle = win; c.fillRect(xx, yy, w * .12, h * .07); }
      x += w + r() * .01 * W; } }
  A.scene = function (c, W, H, spec, tt) {
    const gy = H * .8, r = rng(7), ol = Math.max(2, H * .004);
    c.save();
    if (spec.bg === 'none') { c.restore(); return gy; }
    if (spec.bg === 'sunrise') { sky(c, W, gy, '#ff8f6b', '#ffd9a0'); c.beginPath(); c.arc(W * .5, gy - H * .03, H * .22, 0, 7); c.fillStyle = '#fff3c4'; c.fill();
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(0, gy); for (let x = 0; x <= W; x += 20) c.lineTo(x, gy - H * (.1 + i * .05) - Math.sin(x / W * 5 + i * 2) * H * .05); c.lineTo(W, gy); c.fillStyle = ['#e0775f', '#c75c6a', '#8f4a7a'][i]; c.fill(); }
      buildings(c, W, gy, r, '#6a3f78', H * .12, H * .35, '#ffd27a', null, ol); c.fillStyle = '#d99a72'; c.fillRect(0, gy, W, H - gy); }
    else if (spec.bg === 'day') { sky(c, W, gy, '#58b8f5', '#cdeeff'); for (let i = 0; i < 4; i++) { const cx = r() * W, cy = H * (.1 + r() * .2); c.fillStyle = '#fff'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(cx + k * H * .05, cy - (k % 2) * H * .02, H * (.04 + (k % 2) * .015), 0, 7); c.fill(); } }
      buildings(c, W, gy, r, '#f0c27a', H * .2, H * .45, '#7fc8f0', '#e8527a', ol); c.fillStyle = '#7d7f92'; c.fillRect(0, gy, W, H - gy); c.fillStyle = '#c9ccd8'; c.fillRect(0, gy, W, H * .03); }
    else if (spec.bg === 'forest') { sky(c, W, gy, '#2f6f6a', '#9fd6a0'); for (let layer = 0; layer < 2; layer++) for (let x = -20; x < W; x += H * (.14 - layer * .03)) { const h = H * (.3 + r() * .3 - layer * .08); c.fillStyle = layer ? '#1f6a48' : '#2d8a55'; shape(c, poly(c, [[x, gy - layer * H * .03], [x + H * .08, gy - h], [x + H * .16, gy - layer * H * .03]]), c.fillStyle, ol, H * .01); }
      c.fillStyle = '#3f9a4a'; c.fillRect(0, gy, W, H - gy); }
    else if (spec.bg === 'room') { c.fillStyle = '#e9cfa4'; c.fillRect(0, 0, W, gy); c.fillStyle = '#9a6a45'; c.fillRect(0, gy, W, H - gy); c.fillStyle = '#7e5236'; for (let x = 0; x < W; x += W / 8) c.fillRect(x, gy, 3, H - gy);
      shape(c, poly(c, [[W * .12, H * .15], [W * .35, H * .15], [W * .35, H * .5], [W * .12, H * .5]]), '#8fd0f5', ol * 1.5, 6); c.fillStyle = OL; c.fillRect(W * .235, H * .15, 4, H * .35); c.fillRect(W * .12, H * .325, W * .23, 4);
      shape(c, poly(c, [[W * .62, H * .18], [W * .82, H * .18], [W * .82, H * .42], [W * .62, H * .42]]), '#e8527a', ol * 1.5, 6); }
    else { sky(c, W, gy, '#15123a', '#4a2f8f'); for (let i = 0; i < 70; i++) { c.globalAlpha = .4 + r() * .6; c.fillStyle = '#fff'; c.fillRect(r() * W, r() * gy * .7, 2, 2); } c.globalAlpha = 1;
      c.beginPath(); c.arc(W * .82, H * .17, H * .07, 0, 7); c.fillStyle = '#ffe9a8'; c.fill(); c.beginPath(); c.arc(W * .85, H * .15, H * .06, 0, 7); c.fillStyle = '#2a2070'; c.fill();
      buildings(c, W, gy, r, '#2a2262', H * .12, H * .42, '#ffd27a', null, ol); buildings(c, W, gy + H * .02, rng(11), '#231c55', H * .06, H * .24, '#f7b84a', '#e8527a', ol);
      c.fillStyle = '#3d3b58'; c.fillRect(0, gy, W, H - gy); c.fillStyle = '#5c5a7e'; c.fillRect(0, gy, W, H * .015); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, gy + (H - gy) * i / 6); c.lineTo(W, gy + (H - gy) * i / 6); c.stroke(); } }
    c.restore(); return gy;
  };
  A.speed = function (c, W, H, fx, fy, t) { const r = rng(5 + (t | 0) % 3); c.save(); c.strokeStyle = LINE ? '#111018' : 'rgba(255,255,255,.3)'; for (let i = 0; i < 30; i++) { const a = r() * 6.283, r0 = H * (.32 + r() * .25), r1 = H * (.75 + r() * .4); c.lineWidth = Math.max(1, H * (.002 + r() * .004)); c.beginPath(); c.moveTo(fx + Math.cos(a) * r0, fy + Math.sin(a) * r0); c.lineTo(fx + Math.cos(a) * r1, fy + Math.sin(a) * r1); c.stroke(); } c.restore(); };
  A.rain = function (c, W, H, t) { const r = rng(99); c.save(); c.strokeStyle = 'rgba(190,210,255,.6)'; c.lineWidth = Math.max(1.5, H * .003); for (let i = 0; i < 150; i++) { const x = r() * W, y = ((r() * H) + t * H * .06 * (.6 + r() * .6)) % H; c.beginPath(); c.moveTo(x, y); c.lineTo(x - H * .012, y + H * .05); c.stroke(); } c.restore(); };

  // ---------- render a shot ----------
  A.render = function (cv, spec, W, H, t) {
    cv.width = W; cv.height = H; const c = cv.getContext('2d'); t = t || 0; c.clearRect(0, 0, W, H); LINE = !!spec.lineart; OL = '#111018'; if (LINE) { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); }
    const zoom = spec.zoom || 1;
    c.save(); const f = spec.chars[0] ? spec.chars[0].x : .5; c.translate(W * .5, H * .5); c.scale(zoom, zoom); c.translate(-W * (zoom > 1 ? f : .5), -H * (zoom > 1 ? .36 : .5));
    const gy = LINE ? H * .8 : A.scene(c, W, H, spec, t), u = H / 1000;
    const act = spec.chars.some(ch => ['punch', 'kick', 'run', 'jump', 'windup'].includes(ch.pose)); if (act && !(spec.chars.length > 1 && !spec.chars.some(ch => ['punch', 'kick'].includes(ch.pose)))) A.speed(c, W, H, W * (spec.chars.length > 1 ? .5 : spec.chars[0].x), H * .5, t);
    spec.chars.slice().sort((a, b) => (A.pose(a.pose).lie ? 0 : 1) - (A.pose(b.pose).lie ? 0 : 1)).forEach(ch => A.drawChar(c, ch, ch.x * W, gy + H * .06, ch.dir, u, t));
    if (spec.rain) A.rain(c, W, H, t);
    c.restore();
  };
  A.examples = ['Kaito punches Vorn on a rooftop at night, rain', 'Kaito and Vorn fight stance, night, rain', 'Vorn kicks Kaito; Kaito falls; Vorn stands', 'Mio laughs at sunrise', 'Kaito, no background', 'Vorn blocks, close up, night', 'Hero walks in the forest then jumps'];
})(window);
