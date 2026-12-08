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
  const COLORS = A.COLORS = { red: '#d6303a', blue: '#3a7bd5', green: '#3fae5a', yellow: '#f2c230', orange: '#ff8a1f', pink: '#e8527a', purple: '#6b4bb8', white: '#f4f4f4', black: '#23233a', silver: '#dfe6f5', grey: '#8a8fa0', gray: '#8a8fa0', brown: '#7a5238', teal: '#3fd0c0', gold: '#e0b84a', blonde: '#f2d36b', cyan: '#3fd0e0', navy: '#27306a' };
  // ---------- characters (recipes) ----------
  const CH = {
    aryan: { H: 585, build: 'slim', skin: '#a86d4f', hair: '#101116', style: 'spiky', eye: '#3b241a', top: '#a92f36', trim: '#651d26', pants: '#202126', boots: '#17191e', hoodie: true, scar: true, bruise: true },
    raghav: { H: 700, build: 'big', skin: '#b07a58', hair: '#3a2618', style: 'spiky', eye: '#3a2418', top: '#16161b', trim: '#8a8d96', pants: '#3a5a8a', boots: '#141418', coat: true, chinscar: true },
    dev: { H: 640, build: 'slim', skin: '#c99672', hair: '#14141a', style: 'bob', eye: '#2a2018', top: '#8a8d96', trim: '#6c6f78', pants: '#23232c', boots: '#eeeeee', hoodie: true },
    kabir: { H: 540, build: 'big', skin: '#b07a58', hair: '#1b1612', style: 'spiky', eye: '#2a2018', top: '#2f5a3a', trim: '#24442c', pants: '#18181c', boots: '#5a3d2a', coat: true },
    grandmaster: { H: 650, build: 'slim', skin: '#d9b9a3', hair: '#e8ecf4', style: 'long', eye: '#9fd2ff', top: '#14141c', trim: '#c9a44a', pants: '#101420', boots: '#14141c', coat: true, beard: '#f0f2f8', wrinkles: true },
    kaito: { H: 620, build: 'slim', skin: '#f4d2b8', hair: '#dfe6f5', style: 'spiky', eye: '#4aa8e8', top: '#23233a', trim: '#e0b84a', pants: '#1d1d30', boots: '#6b4a3a', scarf: '#d6303a', coat: true },
    vorn: { H: 760, build: 'big', skin: '#c98e6a', hair: '#5a3a8c', style: 'long', eye: '#e0a030', top: null, pants: '#26263a', boots: '#1d1d2a', wraps: true, sash: '#3a3a55' },
    mio: { H: 470, build: 'kid', skin: '#f7d9c4', hair: '#ff8a2a', style: 'bob', eye: '#c2561a', top: '#f2c230', pants: '#2a3a6a', boots: '#c89a30', goggles: true },
    hero: { H: 620, build: 'slim', skin: '#f0cdb0', hair: '#2b2b3d', style: 'spiky', eye: '#3a7bd5', top: '#3a7bd5', trim: '#f4f4f4', pants: '#23233a', boots: '#3a2a22' },
    girl: { H: 560, build: 'slim', skin: '#f7d9c4', hair: '#7a3a2a', style: 'bob', eye: '#3fae5a', top: '#e8527a', pants: '#2a3a6a', boots: '#f4f4f4' },
    brute: { H: 760, build: 'big', skin: '#b87a58', hair: '#1d1d2a', style: 'long', eye: '#d6303a', top: null, pants: '#3a3a55', boots: '#1d1d2a', wraps: true, sash: '#d6303a' }
  };
  A.CH = CH;
  const ALIAS = { boy: 'hero', man: 'hero', hero: 'hero', guy: 'hero', woman: 'girl', girl: 'girl', lady: 'girl', kid: 'mio', child: 'mio', villain: 'brute', monster: 'brute', giant: 'brute', enemy: 'brute', brute: 'brute' };
  // ---------- poses: [dx, dy, lean, head, armA(up,fore), armB(up,fore), legA(thigh,shin), legB(thigh,shin), face, flags] ----------
  // angles are degrees from "straight down", positive toward the way the character faces. A = front limb, B = back limb.
  const POSE = {
    stand: [0, 0, 2, 0, 8, 14, -6, -4, 4, 2, -6, -4, 'neutral'],
    apose: [0, 0, 0, 0, 26, 12, -26, -12, 5, 0, -5, 0, 'neutral'],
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
    wave: [0, 0, 0, 0, 150, 175, -6, -4, 4, 2, -6, -4, 'laugh'],
    talk: [0, 0, 3, 3, 14, 60, -6, -4, 4, 2, -6, -4, 'talk']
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
    [/\b(?:talks?|talking|says?|speaks?|shouts?|tells?|asks?|replies)\b/, 'talk'],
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
    const out = [], shotsO = (prompt || '').split(/;|\n|\bthen\b|\bnext\b|\bafter that\b/i).map(s => s.trim()).filter(Boolean);
    for (let si = 0; si < shots.length; si++) {
      const s = shots[si], tm = /^(title|credits?|end)\b[:\s-]*(.*)$/.exec(s);
      if (tm) { const orig = (shotsO[si] || '').replace(/^(title|credits?|end)\b[:\s-]*/i, '').replace(/^["\u201c']|["\u201d']$/g, ''), dm = s.match(/\bfor\s+(\d+(?:\.\d+)?)\s*(?:s|sec|secs|seconds)\b/); out.push({ text: s, bg, rain: false, zoom: 1, chars: [], title: orig.replace(/\bfor\s+\d+(?:\.\d+)?\s*(?:s|sec|secs|seconds)\b/i, '').trim() || (tm[1] === 'title' ? 'Untitled' : 'The End'), titleKind: tm[1], dur: dm ? +dm[1] : 0 }); continue; }
      const spec = { text: s, bg, rain, zoom: 1, chars: [] }; { const dm = s.match(/\bfor\s+(\d+(?:\.\d+)?)\s*(?:s|sec|secs|seconds)\b/); if (dm) spec.dur = +dm[1]; }
      if (/coloring page|line ?art only|black and white|ink only|sketch/.test(s)) { spec.lineart = true; spec.bg = 'none'; } else if (/a-?pose|full body|model sheet|turnaround|studio background|light-?gr[ae]y|neutral pose/.test(s)) { spec.bg = 'studio'; if (/model sheet|character sheet|reference sheet/.test(s)) spec.sheet = true; if (/\b(girl|schoolgirl|woman|female|student|uniform|blazer)\b/.test(s)) spec.front = true; } else if (/no background|transparent|isolated|pose sheet|white background/.test(s)) spec.bg = 'none';
      else for (const [k, re] of [['chamber', /chamber|underground|vault|dungeon|crypt|secret society/], ['sakura', /sakura|cherry|blossom|japan|lantern|alley|old town/], ['mountain', /mountain|valley|road|highway|hills/], ['sunrise', /sunrise|sunset|dawn|golden/], ['night', /night|rooftop|moon|city/], ['day', /\bday\b|street|daylight|sunny|town/], ['forest', /forest|woods|trees|jungle/], ['room', /\broom\b|indoor|inside|house|home|dojo/]]) if (re.test(s)) { spec.bg = k; break; }
      if (/turn-?around( sheet)?|four angles|4 angles|4-angle|turnaround sheet/.test(s) && !/turns? around|turning around/.test(s) && /\b(girl|schoolgirl|woman|female|student|uniform|blazer|luna)\b/.test(s)) { spec.turnsheet = true; spec.front = true; spec.bg = 'studio'; }
      if (/\b(front|back|rear|side) view\b|from behind|from the side|turns? around|turning around|rotates?\b|spins?\b|360/.test(s) && /\b(girl|schoolgirl|woman|female|student|uniform|blazer)\b/.test(s)) spec.front = true;
      if (A.ext) { if (A.ext.girlOnly(s) || (A.ext.any(s) && /\b(girl|schoolgirl|woman|female|student|luna)\b/.test(s))) spec.front = true; const nb = A.ext.sceneOf(s); if (nb) spec.bg = nb; const sk = A.ext.sheetKind(s); if (sk) { spec.xsheet = sk; spec.front = true; spec.bg = 'studio'; } }
      for (const k in (A.userBG || {})) if (new RegExp('\\b' + k + '\\b').test(s)) spec.bg = k;
      if (/awaken|glowing|blue energy|energy surges?/.test(s)) spec.awaken = true;
      if (/\brain|storm|drizzle/.test(s)) spec.rain = true; else if (/\bdry|clear sky|no rain/.test(s)) spec.rain = false;
      else if (spec.bg !== bg && spec.bg !== 'none') spec.rain = false;
      if (/extreme close/.test(s)) { spec.zoom = 4.2; spec.fy = .25; } else if (/close ?up|zoom/.test(s)) spec.zoom = 2.2; else if (/wide|far/.test(s)) spec.zoom = 0.8;
      bg = spec.bg === 'none' ? bg : spec.bg; rain = spec.rain;
      // find characters in order of mention
      const names = [], seen = [];
      const extra = [...new Set(Object.keys(A.art).map(k => k.split('_')[0]).concat(Object.keys(CH)))].filter(n => !/^(kaito|vorn|mio|hero|girl|brute)$/.test(n)); const re = new RegExp('\\b(kaito|vorn|mio|hero|boy|man|guy|girl|woman|lady|kid|child|villain|monster|giant|enemy|brute' + extra.map(n => '|' + n).join('') + ')\\b', 'g'); let m;
      while ((m = re.exec(s))) { const key = CH[m[1]] ? m[1] : ALIAS[m[1]]; if (!seen.includes(m[1])) { seen.push(m[1]); names.push({ word: m[1], key, at: m.index }); } }
      if (!names.length) chars.forEach(c => names.push({ word: c.name, key: c.name, at: 0, carried: true }));
      if (!names.length) names.push({ word: 'hero', key: 'hero', at: 0 });
      names.forEach((n, i) => {
        const end = i + 1 < names.length ? names[i + 1].at : s.length, clause = s.slice(n.at, end);
        let pose = null; for (const [rx, p] of VERBS) if (rx.test(clause)) { pose = p; break; }
        if (!pose && /a-?pose|full body|model sheet|neutral pose|standing straight/.test(s)) pose = 'apose';
        const before = i === 0 ? s.slice(0, n.at) : ''; if (!pose && before) for (const [rx, p] of VERBS) if (rx.test(before)) { pose = p; break; }
        // colour words directly before a noun: "red hair", "blue jacket"
        const def = Object.assign({}, CH[n.key]);
        const cm = clause.match(/\b(red|blue|green|yellow|orange|pink|purple|white|black|silver|grey|gray|brown|teal|gold|blonde|cyan|navy)\s+(hair|jacket|coat|shirt|top|pants|trousers|boots|eyes|skin|scarf)\b/g);
        (cm || []).forEach(x => { const [c, w] = x.split(/\s+/); const hx = COLORS[c]; if (w === 'hair') def.hair = hx; else if (/jacket|coat|shirt|top/.test(w)) def.top = hx; else if (/pants|trousers/.test(w)) def.pants = hx; else if (w === 'boots') def.boots = hx; else if (w === 'eyes') def.eye = hx; else if (w === 'scarf') def.scarf = hx; else if (w === 'skin') def.skin = hx; });
        const sm = clause.match(/(?:says?|said|shouts?|yells?|asks?|whispers?|calls?|screams?)\s*[:,]?\s*(?:"([^"]{1,90})"|\u201c([^\u201d]{1,90})\u201d|'([^']{1,90})')/i); if (sm) sm[1] = sm[1] || sm[2] || sm[3]; if (sm && !pose) pose = 'talk'; spec.chars.push({ name: n.key, word: n.word, def, pose, clause, say: sm ? sm[1].trim() : '' });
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
      c.pa = ca.pose; c.pb = cb.pose; c.e = e; c.x = ca.x + (cb.x - ca.x) * e; c.dir = t < 0.5 ? ca.dir : cb.dir; c.pose = t < 0.5 ? ca.pose : cb.pose;
    });
    s.zoom = a.zoom + (b.zoom - a.zoom) * e; return s;
  };
  A.sequence = function (prompt, tweens) {
    if (/\bcombo\b/.test(prompt.toLowerCase())) { const nm = [...prompt.toLowerCase().matchAll(/\b(kaito|vorn|mio|luna|hero|villain|enemy|[a-z]+)\b/g)].map(m => m[1]).filter(w => CH[w] || Object.keys(A.art).some(k => k.startsWith(w + '_'))); const a = nm[0] || 'hero', b = nm[1] || 'villain', bgw = (prompt.toLowerCase().match(/(?:,|\bin\b|\bon\b)\s*([a-z ]*(?:rooftop|street|forest|mountain|sunrise|night|room|sakura)[a-z ]*)/) || [, 'night rooftop'])[1].trim(); prompt = [a + ' and ' + b + ' fight stance', a + ' winds up', a + ' punches ' + b, b + ' is hit', a + ' kicks ' + b, b + ' falls; ' + a + ' stands'].map(x => x + ', ' + bgw).join('; '); }
    const shots = A.parse(prompt), out = [];
    shots.forEach((s, i) => { s.key = true; out.push(s); if (shots[i + 1]) for (let k = 1; k <= tweens; k++) out.push(A.tween(s, shots[i + 1], k / (tweens + 1))); });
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
    shape(c, poly(c, [[-.32, .5], [.52, .5], [.58, 1.9], [-.28, 1.9]]), sk, o, .12);                                  // neck
    // ear + face
    circle(c, -.88, .12, .2, sk, o);
    shape(c, () => { c.moveTo(-.94, 0); c.bezierCurveTo(-.94, -1.12, .94, -1.12, .94, 0); c.bezierCurveTo(.94, .62, .4, 1.1, .12, 1.15); c.bezierCurveTo(-.3, 1.1, -.94, .64, -.94, 0); c.closePath(); }, sk, o, .13);
    c.save(); c.beginPath(); c.moveTo(-.94, 0); c.bezierCurveTo(-.94, -1.12, .94, -1.12, .94, 0); c.bezierCurveTo(.94, .62, .4, 1.1, .12, 1.15); c.bezierCurveTo(-.3, 1.1, -.94, .64, -.94, 0); c.closePath(); c.clip();
    c.fillStyle = LINE ? 'rgba(0,0,0,0)' : 'rgba(60,30,90,.2)'; c.fillRect(-1, -1.2, 2, .78); c.fillStyle = LINE ? 'rgba(0,0,0,0)' : 'rgba(60,30,90,.12)'; c.beginPath(); c.ellipse(.15, 1.0, .85, .45, 0, 0, 7); c.fill(); c.restore();   // shadow under the fringe and jaw
    // eyes (3/4 view, pushed toward the facing side)
    const eye = (x, y, w, h, sd) => {
      c.save(); c.translate(x, y);
      if (face === 'closed' || face === 'laugh') { c.beginPath(); c.lineWidth = o * 1.4; c.lineCap = 'round'; c.strokeStyle = OL; if (face === 'laugh') { c.arc(0, .06, w * .8, Math.PI * 1.1, Math.PI * 1.9); } else { c.moveTo(-w * .8, 0); c.quadraticCurveTo(0, h * .6, w * .8, -h * .1); } c.stroke(); }
      else if (face === 'hurt') { c.beginPath(); c.lineWidth = o * 1.5; c.lineCap = 'round'; c.strokeStyle = OL; c.moveTo(-w * .7, -h * .5); c.lineTo(w * .6, 0); c.lineTo(-w * .7, h * .5); c.stroke(); }
      else A.drawEye(c, 0, 0, w * 1.15, h * 1.0, { side: sd, iris: d.eye, expr: face === 'grit' ? 'angry' : face === 'sad' ? 'sad' : face === 'shock' ? 'shock' : 'neutral', lookX: .35, blink: 0, lw: o * .42, ink: OL, line: LINE, blush: false });
      c.restore(); };
    eye(.12, .22, .2, .27, 'L'); eye(.62, .23, .22, .3, 'L');
    // brows
    const brow = (x, y, a, len) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(-len, 0); c.lineTo(len, 0); c.lineWidth = o * 1.5; c.lineCap = 'round'; c.strokeStyle = LINE ? OL : mix(hair, '#000000', .55); c.stroke(); c.restore(); };
    const ba = face === 'grit' ? .38 : face === 'sad' ? -.35 : face === 'hurt' ? .45 : face === 'shock' ? -.1 : 0;
    brow(.12, -.14, ba, .24); brow(.64, -.15, -ba, .26);
    if (d.scar) { c.save(); c.strokeStyle = LINE ? OL : '#d9a58a'; c.lineWidth = o * .9; c.lineCap = 'round'; c.beginPath(); c.moveTo(-.02, -.34); c.lineTo(.2, -.2); c.stroke(); c.lineWidth = o * .5; c.strokeStyle = '#7a4a38'; for (const k of [.3, .55, .8]) { c.beginPath(); c.moveTo(-.02 + .22 * k - .03, -.34 + .14 * k - .03); c.lineTo(-.02 + .22 * k + .03, -.34 + .14 * k + .04); c.stroke(); } c.restore(); }
    if (d.wrinkles) { c.save(); c.strokeStyle = LINE ? OL : mix(d.skin, '#3a2a30', .45); c.lineWidth = o * .55; c.lineCap = 'round'; for (const y of [-.52, -.4]) { c.beginPath(); c.moveTo(.0, y); c.quadraticCurveTo(.4, y - .06, .86, y); c.stroke(); } for (const [x, y] of [[.12, .42], [.66, .44]]) { c.beginPath(); c.moveTo(x - .1, y + .1); c.quadraticCurveTo(x - .16, y + .28, x - .06, y + .42); c.stroke(); } c.beginPath(); c.moveTo(.3, .02); c.quadraticCurveTo(.36, .1, .3, .18); c.stroke(); c.restore(); }
    if (d.chinscar) { c.save(); c.strokeStyle = LINE ? OL : '#d9a58a'; c.lineWidth = o * .9; c.lineCap = 'round'; c.beginPath(); c.moveTo(.3, .98); c.lineTo(.48, 1.1); c.stroke(); c.restore(); }
    if (d.beard) { c.save(); const bc = d.beard; shape(c, () => { c.moveTo(-.2, .62); c.quadraticCurveTo(.2, .72, .55, .66); c.quadraticCurveTo(.95, .64, .96, .3); c.quadraticCurveTo(1.0, 1.1, .62, 1.5); c.quadraticCurveTo(.4, 1.95, .2, 1.5); c.quadraticCurveTo(-.3, 1.1, -.2, .62); c.closePath(); }, bc, o, .1);
      c.strokeStyle = LINE ? OL : mix(bc, '#8a93a8', .5); c.lineWidth = o * .5; for (const k of [.2, .4, .6, .8]) { c.beginPath(); c.moveTo(.1 + k * .6, .85); c.quadraticCurveTo(.15 + k * .5, 1.2, .2 + k * .35, 1.5); c.stroke(); }
      shape(c, () => { c.moveTo(.1, .6); c.quadraticCurveTo(.5, .52, .88, .58); c.quadraticCurveTo(.5, .74, .1, .6); c.closePath(); }, bc, o * .8, .05); c.restore(); }
    if (d.bruise) { c.save(); c.globalAlpha = .55; c.fillStyle = '#6b3f66'; c.beginPath(); c.ellipse(.86, .62, .13, .1, .3, 0, 7); c.fill(); c.fillStyle = '#9a8a3a'; c.globalAlpha = .4; c.beginPath(); c.ellipse(.9, .66, .08, .06, .3, 0, 7); c.fill(); c.restore(); }
    // mouth
    c.beginPath(); c.lineWidth = o * 1.3; c.lineCap = 'round'; c.strokeStyle = OL;
    if (face === 'laugh') { c.moveTo(.2, .55); c.quadraticCurveTo(.5, 1.05, .85, .55); c.closePath(); c.fillStyle = '#7a1f2e'; c.fill(); c.stroke(); c.beginPath(); c.arc(.52, .78, .13, 0, 7); c.fillStyle = '#ff8aa0'; c.fill(); }
    else if (face === 'shock') { c.ellipse(.5, .66, .1, .17, 0, 0, 7); c.fillStyle = '#7a1f2e'; c.fill(); c.stroke(); }
    else if (face === 'hurt' || face === 'closed') { c.ellipse(.5, .66, .13, .1, 0, 0, 7); c.fillStyle = '#7a1f2e'; c.fill(); c.stroke(); }
    else if (face === 'grit') { c.moveTo(.2, .62); c.lineTo(.8, .58); c.stroke(); c.beginPath(); c.moveTo(.3, .62); c.lineTo(.7, .58); c.lineTo(.68, .72); c.lineTo(.34, .74); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.stroke(); }
    else if (face === 'sad') { c.moveTo(.25, .75); c.quadraticCurveTo(.5, .55, .78, .75); c.stroke(); }
    else if (face === 'talk') {                                  // lip-sync: mouth shapes from the standard viseme charts (M, Ah, Ee, Oh, F, Uh)
      const v = ['uh', 'ah', 'ee', 'm', 'oh', 'ah', 'f', 'ee'][Math.floor((t || 0) / 2) % 8], dark = '#7a1f2e';
      if (v === 'm') { c.moveTo(.26, .64); c.lineTo(.78, .6); c.stroke(); }
      else if (v === 'ah') { c.ellipse(.52, .7, .17, .22, 0, 0, 7); c.fillStyle = dark; c.fill(); c.stroke(); }
      else if (v === 'ee') { c.moveTo(.22, .62); c.quadraticCurveTo(.5, .8, .8, .6); c.quadraticCurveTo(.5, .66, .22, .62); c.fillStyle = '#fff'; c.fill(); c.stroke(); }
      else if (v === 'oh') { c.ellipse(.52, .68, .11, .14, 0, 0, 7); c.fillStyle = dark; c.fill(); c.stroke(); }
      else if (v === 'f') { c.moveTo(.26, .62); c.lineTo(.78, .6); c.stroke(); c.beginPath(); c.moveTo(.32, .62); c.lineTo(.72, .6); c.lineTo(.7, .68); c.lineTo(.34, .7); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.stroke(); }
      else { c.ellipse(.52, .68, .15, .1, 0, 0, 7); c.fillStyle = dark; c.fill(); c.stroke(); } }
    else { c.moveTo(.28, .62); c.quadraticCurveTo(.5, .74, .76, .6); c.stroke(); }
    c.beginPath(); c.moveTo(.42, .46); c.lineTo(.5, .55); c.lineTo(.42, .57); c.lineWidth = o; c.strokeStyle = shade(sk); c.stroke();   // nose
    if (d.style === 'spiky') shape(c, poly(c, [[-.95, -.2], [-1.05, -.9], [-.6, -1.25], [-.4, -1.9], [.05, -1.4], [.35, -1.95], [.6, -1.35], [1.0, -1.4], [.9, -.7]]), mix(hair, '#000000', .18), o, .15);   // second hair layer for depth
    if (d.build === 'kid') { c.fillStyle = 'rgba(255,120,140,.35)'; c.beginPath(); c.ellipse(.3, .5, .2, .11, 0, 0, 7); c.fill(); }
    // front hair
    if (d.style === 'spiky') shape(c, poly(c, [[-1.02, -.1], [-1.2, -.7], [-.8, -.95], [-.85, -1.55], [-.35, -1.15], [-.2, -1.7], [.2, -1.2], [.5, -1.62], [.75, -1.0], [1.18, -1.12], [1.06, -.55], [1.12, -.15], [.85, -.42], [.62, -.02], [.42, -.5], [.18, -.02], [-.05, -.55], [-.3, -.08], [-.55, -.5], [-.95, .22]]), hair, o, .2);
    if (d.style === 'long') shape(c, () => { c.moveTo(-1.02, .12); c.bezierCurveTo(-1.2, -1.6, 1.15, -1.65, 1.12, -.2); c.lineTo(.92, -.08); c.lineTo(.68, -.58); c.lineTo(.46, -.02); c.lineTo(.22, -.55); c.lineTo(-.04, .05); c.lineTo(-.3, -.5); c.bezierCurveTo(-.7, -.3, -.9, 0, -1.02, .12); c.closePath(); }, hair, o, .2);
    if (d.style === 'bob') { shape(c, () => { c.moveTo(-1.05, .35); c.bezierCurveTo(-1.3, -1.5, 1.2, -1.6, 1.12, -.1); c.lineTo(.85, -.05); c.lineTo(.6, -.5); c.lineTo(.3, -.05); c.lineTo(0, -.48); c.lineTo(-.3, 0); c.bezierCurveTo(-.6, -.2, -.8, .1, -1.05, .35); c.closePath(); }, hair, o, .2);
      shape(c, () => { c.moveTo(-.95, 0); c.bezierCurveTo(-1.15, .6, -1.0, 1.1, -.7, 1.2); c.lineTo(-.5, .5); c.lineTo(-.55, 0); c.closePath(); }, hair, o, .15); }
    { c.strokeStyle = LINE ? OL : mix(hair, '#000000', .45); c.lineWidth = o * .8; c.lineCap = 'round';        // ink strands inside the hair
      const tips = d.style === 'spiky' ? [[-.8, -1.4], [-.3, -1.55], [.2, -1.2], [.55, -1.45], [.9, -1.0]] : [[-.7, -1.2], [-.2, -1.35], [.3, -1.3], [.8, -1.0]];
      c.save(); c.strokeStyle = LINE ? 'rgba(0,0,0,0)' : (((h) => (.299 * parseInt(h.substr(1, 2), 16) + .587 * parseInt(h.substr(3, 2), 16) + .114 * parseInt(h.substr(5, 2), 16)) < 70)(hair) ? '#3c4c78' : lite(hair)); c.lineWidth = o * 1.3; [[-.55, -1.0, -.1, -1.22], [.1, -1.05, .5, -1.18]].forEach(h => { c.beginPath(); c.moveTo(h[0], h[1]); c.quadraticCurveTo((h[0] + h[2]) / 2, h[1] - .25, h[2], h[3]); c.stroke(); }); c.restore();
      tips.forEach(p => { c.beginPath(); c.moveTo(p[0] * .5, -.66); c.quadraticCurveTo(p[0] * .75 - .1, p[1] * .55, p[0], p[1] * .92); c.stroke(); }); }
    if (d.goggles) { c.beginPath(); c.moveTo(-1.0, -.62); c.quadraticCurveTo(0, -1.1, 1.05, -.6); c.lineWidth = .3; c.strokeStyle = OL; c.stroke(); c.lineWidth = .18; c.strokeStyle = '#34304a'; c.stroke(); circle(c, .05, -1.05, .42, '#3fd0c0', o); circle(c, .75, -.95, .36, '#3fd0c0', o); c.beginPath(); c.arc(-.05, -1.15, .12, 0, 7); c.fillStyle = '#fff'; c.fill(); }
    c.restore();
  }

  function rr(c, x, y, w, h, r) { c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }
  function tube(c, pts, prof, col, ol, k) {                // limb with a real taper (muscle bulge, narrow joints), outlined and cel-shaded
    const S = 10, path = []; for (let s = 0; s <= 2 * S; s++) { const t = s / S, i = Math.min(1, Math.floor(t)), f = t - i; path.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]); }
    const wAt = t => { for (let q = 1; q < prof.length; q++) if (t <= prof[q][0]) { const a = prof[q - 1], b = prof[q]; return a[1] + (b[1] - a[1]) * (t - a[0]) / ((b[0] - a[0]) || 1); } return prof[prof.length - 1][1]; };
    const Lp = [], Rp = []; path.forEach((p, s) => { const q = path[Math.min(path.length - 1, s + 1)], o = path[Math.max(0, s - 1)], dx = q[0] - o[0], dy = q[1] - o[1], n = Math.hypot(dx, dy) || 1, w = wAt(s / S) / 2; Lp.push([p[0] - dy / n * w, p[1] + dx / n * w]); Rp.push([p[0] + dy / n * w, p[1] - dx / n * w]); });
    shape(c, () => { c.moveTo(Lp[0][0], Lp[0][1]); Lp.forEach(p => c.lineTo(p[0], p[1])); for (let i = Rp.length - 1; i >= 0; i--) c.lineTo(Rp[i][0], Rp[i][1]); c.closePath(); }, col, ol, k); }
  function hand(c, wrist, from, size, skin, fist, wrap, ol) {
    const ang = Math.atan2(wrist[1] - from[1], wrist[0] - from[0]), col = wrap || skin; c.save(); c.translate(wrist[0], wrist[1]); c.rotate(ang);
    if (fist) { shape(c, () => rr(c, -size * .15, -size * .6, size * 1.3, size * 1.2, size * .3), col, ol, size * .14);
      c.strokeStyle = OL; c.lineWidth = ol * .7; c.lineCap = 'round'; for (const k of [-.22, .05, .32]) { c.beginPath(); c.moveTo(size * .5, size * k); c.lineTo(size * 1.0, size * k); c.stroke(); }
      shape(c, () => c.ellipse(size * .25, -size * .62, size * .38, size * .2, -.2, 0, 7), skin, ol * .8, size * .06); }
    else { shape(c, () => rr(c, -size * .1, -size * .45, size * .95, size * .9, size * .3), col, ol, size * .1);
      [[-.36, -.2], [-.12, -.07], [.12, .03], [.34, .16]].forEach(f => { const x0 = size * .75, y0 = size * f[0], x1 = size * 1.5, y1 = size * (f[0] + f[1]); c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = size * .22 + ol * 2; c.strokeStyle = OL; c.stroke(); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = size * .22; c.strokeStyle = LINE ? '#fff' : skin; c.stroke(); });
      c.beginPath(); c.moveTo(size * .15, -size * .4); c.lineTo(size * .7, -size * .85); c.lineWidth = size * .24 + ol * 2; c.strokeStyle = OL; c.stroke(); c.beginPath(); c.moveTo(size * .15, -size * .4); c.lineTo(size * .7, -size * .85); c.lineWidth = size * .24; c.strokeStyle = LINE ? '#fff' : skin; c.stroke(); }
    c.restore(); }
  // ---------- art library: your own detailed drawings replace the procedural figure wherever they exist ----------
  A.art = {};
  const ARTMAP = { apose: 'stand', stand: 'stand', guard: 'stand', windup: 'windup', punch: 'punch', kick: 'kick', block: 'block', hit: 'hit', fall: 'fall', jump: 'jump', run: 'jump', laugh: 'stand', shock: 'stand', sad: 'stand', walk: 'stand', wave: 'stand', talk: 'stand' };
  A.addArt = (name, key, src) => new Promise(res => { const im = new Image(); im.onerror = () => res(false); im.onload = () => {
    const w = im.naturalWidth, h = im.naturalHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const img = x.getImageData(0, 0, w, h), d = img.data;
    if (d[3] > 250 && d[0] > 235 && d[1] > 235 && d[2] > 235) {                  // opaque white page: flood the white away from the borders
      const seen = new Uint8Array(w * h), st = []; for (let i = 0; i < w; i++) st.push(i, 0, i, h - 1); for (let j = 0; j < h; j++) st.push(0, j, w - 1, j);
      while (st.length) { const yy = st.pop(), xx = st.pop(), p = yy * w + xx; if (xx < 0 || yy < 0 || xx >= w || yy >= h || seen[p]) continue; const o = p * 4; if (d[o] < 225 || d[o + 1] < 225 || d[o + 2] < 225) continue; seen[p] = 1; d[o + 3] = 0; st.push(xx + 1, yy, xx - 1, yy, xx, yy + 1, xx, yy - 1); } x.putImageData(img, 0, 0); }
    let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 12) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    if (x1 <= x0) return res(false); const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1; out.getContext('2d').drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    A.art[name + '_' + key] = { cv: out, w: out.width, h: out.height }; if (!CH[name]) CH[name] = Object.assign({}, CH.hero); res(true); }; im.src = src; });

  // ---- character-sheet slicer: cut the main full-body figure out of a model sheet (grey/white background) ----
  A.sliceSheet = (blob, name) => new Promise(res => { const im = new Image(); im.onerror = () => res(false); im.onload = () => {
    const w = im.naturalWidth, h = im.naturalHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const img = x.getImageData(0, 0, w, h), d = img.data, N = w * h, bs = [[], [], []];
    for (let i = 0; i < w; i += 7) for (const j of [0, h - 1]) for (let k = 0; k < 3; k++) bs[k].push(d[(j * w + i) * 4 + k]); for (let j = 0; j < h; j += 7) for (const i of [0, w - 1]) for (let k = 0; k < 3; k++) bs[k].push(d[(j * w + i) * 4 + k]);
    const bg = bs.map(a => a.sort((p, q) => p - q)[a.length >> 1]), m = new Uint8Array(N);
    for (let p = 0, o = 0; p < N; p++, o += 4) m[p] = Math.abs(d[o] - bg[0]) + Math.abs(d[o + 1] - bg[1]) + Math.abs(d[o + 2] - bg[2]) > 36 ? 1 : 0;
    const box = (src, r, mode) => { const t = new Uint8Array(N), o2 = new Uint8Array(N);                      // separable min (erode) / max (dilate)
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let v = mode ? 0 : 1; for (let k = Math.max(0, i - r); k <= Math.min(w - 1, i + r); k++) { const q = src[j * w + k]; if (mode ? q : !q) { v = mode ? 1 : 0; break; } } t[j * w + i] = v; }
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let v = mode ? 0 : 1; for (let k = Math.max(0, j - r); k <= Math.min(h - 1, j + r); k++) { const q = t[k * w + i]; if (mode ? q : !q) { v = mode ? 1 : 0; break; } } o2[j * w + i] = v; } return o2; };
    const core = box(m, 4, 0), lab = new Int32Array(N); let n = 0, best = null;                                // erode kills text and thin leader lines
    for (let p0 = 0; p0 < N; p0++) { if (!core[p0] || lab[p0]) continue; n++; const st = [p0]; lab[p0] = n; let a = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
      while (st.length) { const p = st.pop(), i = p % w, j = (p / w) | 0; a++; if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; for (const q of [p - 1, p + 1, p - w, p + w]) if (q >= 0 && q < N && core[q] && !lab[q] && (Math.abs(q - p) !== 1 || ((q / w) | 0) === j)) { lab[q] = n; st.push(q); } }
      const bh = y1 - y0 + 1, bw = x1 - x0 + 1; if (bh > bw * 1.6 && a > N * .004 && (!best || bh > best.y1 - best.y0)) best = { id: n, a, x0, x1, y0, y1 }; }
    if (!best) return res(false);
    const comp = new Uint8Array(N); for (let p = 0; p < N; p++) comp[p] = lab[p] === best.id ? 1 : 0; const reg = box(comp, 26, 1), px = 6; const m2 = new Uint8Array(N); for (let p = 0; p < N; p++) m2[p] = m[p] && reg[p] ? 1 : 0; const mo = box(box(m2, 3, 0), 4, 1);          // opening removes thin leader lines; dilation keeps fingertips
    for (let p = 0; p < N; p++) m[p] = m2[p] && mo[p] ? 1 : 0;
    { const out0 = new Uint8Array(N), st2 = []; const pushE = p => { if (!m[p] && !out0[p]) { out0[p] = 1; st2.push(p); } }; for (let i = 0; i < w; i++) { pushE(i); pushE((h - 1) * w + i); } for (let j = 0; j < h; j++) { pushE(j * w); pushE(j * w + w - 1); }
      while (st2.length) { const p = st2.pop(), i = p % w; if (i > 0) pushE(p - 1); if (i < w - 1) pushE(p + 1); if (p >= w) pushE(p - w); if (p < N - w) pushE(p + w); }
      const yCut = best.y0 + (best.y1 - best.y0) * .55; for (let p = 0; p < N; p++) if (!out0[p] && reg[p] && ((p / w) | 0) < yCut) m[p] = 1; }                                 // fill interior holes (white blouse, highlights)
    const cw = best.x1 - best.x0 + 1 + px * 4, ch = best.y1 - best.y0 + 1 + px * 4, ox = best.x0 - px * 2, oy = best.y0 - px * 2, out = document.createElement('canvas'); out.width = cw; out.height = ch; const oc = out.getContext('2d'), od = oc.createImageData(cw, ch);
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const sx = ox + i, sy = oy + j; if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue; const p = sy * w + sx, o = p * 4, q = (j * cw + i) * 4; if (m[p] && reg[p]) { od.data[q] = d[o]; od.data[q + 1] = d[o + 1]; od.data[q + 2] = d[o + 2]; od.data[q + 3] = 255; } }
    oc.putImageData(od, 0, 0); out.toBlob(b => { A.art[name + '_stand'] = { cv: out, w: cw, h: ch }; if (!CH[name]) CH[name] = Object.assign({}, CH.hero); if (b) A.saveArt(name, 'stand', b); res(true); }); }; im.src = URL.createObjectURL(blob); });

  // ---- free art generator (no key, no login): Pollinations anonymous endpoint, then AI Horde anonymous queue ----
  A.generate = async (prompt, opt) => {
    opt = opt || {}; const say = opt.onStatus || (() => {}), full = prompt + ', anime style, clean black lineart, flat cel shading, plain flat light-gray background, no text, no watermark', errs = [];
    const toBlob = async r => { if (!r.ok) throw new Error('HTTP ' + r.status); const b = await r.blob(); if (!/image/.test(b.type) || b.size < 3000) throw new Error('not an image'); return b; };
    if (opt.via !== 'horde') { try { say('Asking the quick free generator…'); const seed = Math.floor(Math.random() * 1e6), u = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(full) + '?width=' + (opt.w || 768) + '&height=' + (opt.h || 1024) + '&nologo=true&seed=' + seed; return await toBlob(await fetch(u)); } catch (e) { errs.push('quick: ' + e.message); } }
    try { say('Joining the free community queue (can take 1-3 min)…'); const H = 'https://aihorde.net/api/v2', hd = { apikey: '0000000000', 'Content-Type': 'application/json', 'Client-Agent': 'CartoonStudio:1:anon' };
      let model = null; try { const ms = await (await fetch(H + '/status/models?type=image&min_count=1')).json(); const pick = ms.filter(m => /anime|anything|counterfeit|waifu|hassaku|meina/i.test(m.name) && !/xl/i.test(m.name)).sort((a, b) => b.count - a.count)[0]; if (pick) model = pick.name; } catch (e) { }
      const body = { prompt: full + ' ### lowres, bad anatomy, extra fingers, text, watermark, cropped', params: { width: 512, height: 768, steps: 25, cfg_scale: 7, sampler_name: 'k_euler_a', n: 1 }, nsfw: false, censor_nsfw: true, r2: true, slow_workers: true }; if (model) body.models = [model];
      const r = await fetch(H + '/generate/async', { method: 'POST', headers: hd, body: JSON.stringify(body) }), j = await r.json(); if (!j.id) throw new Error(j.message || 'queue refused');
      for (let i = 0; i < 120; i++) { await new Promise(res => setTimeout(res, 3000)); const c = await (await fetch(H + '/generate/check/' + j.id)).json(); say('In queue… position ' + (c.queue_position != null ? c.queue_position : '?') + ', wait ~' + (c.wait_time || '?') + 's'); if (c.faulted) throw new Error('generation failed'); if (c.done) break; }
      const st = await (await fetch(H + '/generate/status/' + j.id)).json(), g = st.generations && st.generations[0]; if (!g) throw new Error('no image returned'); if (/^https?:/.test(g.img)) return await toBlob(await fetch(g.img)); const bin = atob(g.img), u8 = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k); return new Blob([u8], { type: 'image/webp' });
    } catch (e) { errs.push('queue: ' + e.message); }
    throw new Error(errs.join(' | ') + '. Needs internet; try again in a minute.'); };
  A.artKeys = ['stand', 'windup', 'punch', 'kick', 'block', 'hit', 'fall', 'jump'];
  A.loadArt = () => { A.loadStored(); };
  const idb = () => new Promise((res, rej) => { try { const r = indexedDB.open('toonartist', 1); r.onupgradeneeded = () => r.result.createObjectStore('art'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  A.saveArt = (name, key, blob) => idb().then(db => { db.transaction('art', 'readwrite').objectStore('art').put(blob, name + '_' + key); }).catch(() => {});
  A.loadStored = () => idb().then(db => { const q = db.transaction('art').objectStore('art').openCursor(); q.onsuccess = () => { const c = q.result; if (c) { const [n, k] = String(c.key).split('_'); A.addArt(n, k, URL.createObjectURL(c.value)); c.continue(); } }; }).catch(() => {});
  A.importFiles = async files => { let ok = 0, skipped = [];
    const take = async (fname, blob) => { const sm = /^(?:.*\/)?([a-z0-9]+)[_-]?sheet[^/]*\.(?:png|webp|jpe?g)$/i.exec(fname); if (sm) { if (await A.sliceSheet(blob, sm[1].toLowerCase())) ok++; else skipped.push(fname); return; } const m = /([a-z0-9]+)_pose_([a-z]+)\.(?:png|webp|jpe?g)$/i.exec(fname); if (!m) { skipped.push(fname); return; } const n = m[1].toLowerCase(), k = m[2].toLowerCase(); if (await A.addArt(n, k, URL.createObjectURL(blob))) { A.saveArt(n, k, blob); ok++; } else skipped.push(fname); };
    for (const f of files) { if (/\.zip$/i.test(f.name) && root.JSZip) { const z = await JSZip.loadAsync(f); for (const nm of Object.keys(z.files)) if (!z.files[nm].dir) await take(nm, await z.files[nm].async('blob')); } else await take(f.name, f); }
    return { ok, skipped }; };
  A.clearArt = () => { Object.keys(A.art).forEach(k => delete A.art[k]); return idb().then(db => { db.transaction('art', 'readwrite').objectStore('art').clear(); }).catch(() => {}); };
  A.artList = () => Object.keys(A.art);
  // ---------- full character ----------
  A.drawChar = function (c, ch, x, gy, dir, u, t) {
    const key = ARTMAP[ch.pose] || 'stand', stArt = A.art[ch.name + '_stand'], own = A.art[ch.name + '_' + key], ar = own || stArt;     // only a standing drawing? animate it by moving the whole body
    if (ar && !LINE && !ch.noArt) {                                         // real drawing available: use it
      const dH = (CH[ch.name] || CH.hero).H * u, k = dH / (stArt ? stArt.h : ar.h), bob = key === 'stand' ? Math.sin(t / 6) * .006 * dH : 0, lift = ch.pose === 'jump' ? dH * .08 : 0;
      c.save(); c.translate(x, gy); c.scale(dir, 1);
      const xf = P => { let rot = 0, sx = 0, sy = 0, sc = 1; const w6 = Math.sin(t / 3);
        if (P === 'punch') { rot = .1; sx = dH * .06; } else if (P === 'windup') { rot = -.1; sx = -dH * .03; } else if (P === 'kick') { rot = -.14; sx = dH * .04; sy = -dH * .02; } else if (P === 'block') { rot = -.05; sx = -dH * .02; }
        else if (P === 'hit') { rot = -.2; sx = -dH * .05 + w6 * dH * .01; } else if (P === 'fall') { rot = -1.45; sx = -dH * .25; } else if (P === 'jump') { sy = -dH * .12; } else if (P === 'run') { rot = .12; sy = -Math.abs(Math.sin(t / 1.1)) * dH * .04; sx = t * dH * .028; }
        else if (P === 'walk') { sy = -Math.abs(Math.sin(t / 1.6)) * dH * .016; rot = Math.sin(t / 1.6) * .035; sx = t * dH * .011; } else if (P === 'laugh') { sy = -Math.abs(Math.sin(t / 2.5)) * dH * .03; rot = Math.sin(t / 2.5) * .03; } else if (P === 'shock') { sc = 1.05; sy = -dH * .02; } else if (P === 'sad') { rot = .05; sc = .985; } else if (P === 'wave') { rot = Math.sin(t / 3) * .03; } else if (P === 'guard') { rot = .03; sy = Math.sin(t / 3) * dH * .006; } else if (P === 'talk') { sy = -Math.abs(Math.sin(t / 2)) * dH * .008; }
        return [rot, sx, sy, sc]; };
      const anim = !own || (key === 'stand' && ch.pose !== 'stand'); let X = xf(ch.pose); if (anim && ch.pa && ch.pb) { const A1 = xf(ch.pa), B1 = xf(ch.pb); X = A1.map((v, i) => v + (B1[i] - v) * ch.e); } if (!anim) X = [0, 0, 0, 1]; const [rot, sx, sy, sc] = X;
      c.beginPath(); c.ellipse(sx, 0, ar.w * k * .32 * Math.max(.5, 1 + sy / dH * 2), dH * .03, 0, 0, 7); c.fillStyle = 'rgba(10,8,30,.28)'; c.fill();
      c.translate(sx, sy); c.rotate(rot); c.scale(sc, sc);
      const oa = ch.pa && ch.pb && ch.pa !== ch.pb ? [A.art[ch.name + '_' + (ARTMAP[ch.pa] || 'stand')], A.art[ch.name + '_' + (ARTMAP[ch.pb] || 'stand')]] : null;
      if (oa && oa[0] && oa[1] && oa[0] !== oa[1]) { for (const [im, al] of [[oa[0], 1 - ch.e], [oa[1], ch.e]]) { c.globalAlpha = al; c.drawImage(im.cv, -im.w * k / 2, -im.h * k - lift + bob, im.w * k, im.h * k); } c.globalAlpha = 1; } else A.warpImg(c, ar.cv, -ar.w * k / 2, -ar.h * k - lift + bob, ar.w * k, ar.h * k, t, ch.pose); c.restore(); return; }
    const def = ch.def || CH[ch.name] || CH.hero, H = def.H * u, ol = Math.max(1.6, H * .0075), pv = ch.vec ? { v: ch.vec, face: A.pose(ch.pose).face, lie: A.pose(ch.pose).lie, air: A.pose(ch.pose).air } : A.pose(ch.pose);
    const face = ch.face || pv.face, j = skeleton(def, pv.v, pv.lie, pv.air, H), big = def.build === 'big', kid = def.build === 'kid';
    const aw = H * (big ? .1 : kid ? .07 : .058), lw = H * (big ? .12 : kid ? .085 : .075), sw = H * (big ? .3 : kid ? .19 : .21), ww = H * (big ? .22 : kid ? .17 : .15);
    c.save(); c.translate(x, gy); c.scale(dir, 1);
    c.beginPath(); c.ellipse(0, 0, H * (pv.air ? .12 : .26), H * .03, 0, 0, 7); c.fillStyle = 'rgba(10,8,30,.28)'; c.fill();     // ground shadow
    const fistPose = ['guard', 'punch', 'windup', 'block', 'kick', 'run', 'hit'].includes(ch.pose), sd = p => { const d = [p[2][0] - p[1][0], p[2][1] - p[1][1]], n = Math.hypot(d[0], d[1]) || 1; return [d[0] / n, d[1] / n]; };
    const arm = a => {
      const sleeve = def.top ? def.top : def.skin, lerp2 = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
      tube(c, a, [[0, aw * 1.05], [.5, aw * (big ? 1.32 : 1.15)], [1, aw * .8], [1.4, aw * (big ? 1.08 : .95)], [2, aw * .64]], sleeve, ol, aw * .2);
      if (big) circle(c, a[0][0] + (a[1][0] - a[0][0]) * .12, a[0][1] + (a[1][1] - a[0][1]) * .12, aw * .6, def.skin, ol * .8);                       // shoulder muscle
      if (def.wraps) { const m = lerp2(a[1], a[2], .3), m2 = lerp2(a[1], a[2], .65); tube(c, [m, m2, a[2]], [[0, aw * 1.0], [2, aw * .7]], '#eee9dd', ol, aw * .1);
        const d = sd(a); for (let k = .1; k < 1.9; k += .3) { const p = lerp2(m, a[2], k / 2); c.beginPath(); c.moveTo(p[0] - d[1] * aw * .45, p[1] + d[0] * aw * .45); c.lineTo(p[0] + d[1] * aw * .45, p[1] - d[0] * aw * .45); c.lineWidth = ol * .6; c.strokeStyle = shade('#eee9dd'); c.stroke(); } }
      else if (def.trim) { const p = lerp2(a[1], a[2], .82), d = sd(a); c.beginPath(); c.moveTo(p[0] - d[1] * aw * .38, p[1] + d[0] * aw * .38); c.lineTo(p[0] + d[1] * aw * .38, p[1] - d[0] * aw * .38); c.lineWidth = H * .01; c.strokeStyle = def.trim; c.stroke(); }
      hand(c, a[2], a[1], aw * .95, def.skin, fistPose, def.wraps ? '#eee9dd' : null, ol);
    };
    const leg = l => { const bag = big || def.baggy, pr = bag ? [[0, lw * 1.2], [1, lw * 1.02], [2, lw * .96]] : [[0, lw * 1.15], [.6, lw * 1.05], [1, lw * .78], [1.35, lw * .92], [2, lw * .6]];
      tube(c, l, pr, def.pants, ol, lw * .2);
      const m = [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2], d = sd([0, l[0], l[1]]); c.strokeStyle = LINE ? OL : shade(def.pants); c.lineWidth = ol * .7; c.lineCap = 'round';   // cloth folds
      for (const k of [-.3, .2]) { c.beginPath(); c.moveTo(m[0] + d[1] * lw * k, m[1] - d[0] * lw * k); c.lineTo(m[0] + d[1] * lw * k + d[0] * lw * .7, m[1] - d[0] * lw * k * 0 + d[1] * lw * .7 - d[0] * lw * k * 0); c.stroke(); }
      const kn = l[1]; c.beginPath(); c.arc(kn[0], kn[1], lw * .45, 0.2, 2.6); c.stroke(); };
    const boot = (l, shinA) => { const a = l[2], dd = sd(l), fd = [Math.sin((shinA + 90) * D), Math.cos((shinA + 90) * D)], heel = [a[0] - fd[0] * H * .03, a[1] - fd[1] * H * .03], toe = [a[0] + fd[0] * H * .115, a[1] + fd[1] * H * .115];
      const top = [a[0] - dd[0] * H * .12, a[1] - dd[1] * H * .12];
      tube(c, [top, [a[0] - dd[0] * H * .06, a[1] - dd[1] * H * .06], a], [[0, H * .082], [2, H * .074]], def.boots, ol, H * .008);          // shaft
      tube(c, [heel, [a[0] + fd[0] * H * .02, a[1] + fd[1] * H * .02 - dd[1] * 0], toe], [[0, H * .07], [1, H * .066], [2, H * .052]], def.boots, ol, H * .008);   // foot
      const nrm = [-fd[1], fd[0]]; c.beginPath(); c.moveTo(heel[0] + nrm[0] * H * .032, heel[1] + nrm[1] * H * .032); c.lineTo(toe[0] + nrm[0] * H * .024, toe[1] + nrm[1] * H * .024); c.lineWidth = ol * 1.6; c.strokeStyle = OL; c.stroke();   // sole
      for (const f of [.35, .75]) { const p = [top[0] + (a[0] - top[0]) * f, top[1] + (a[1] - top[1]) * f]; c.beginPath(); c.moveTo(p[0] - fd[0] * H * .036, p[1] - fd[1] * H * .036); c.lineTo(p[0] + fd[0] * H * .036, p[1] + fd[1] * H * .036); c.lineWidth = H * .012; c.strokeStyle = LINE ? OL : '#2a2a38'; c.stroke(); c.fillStyle = LINE ? '#fff' : '#d8c27a'; c.fillRect(p[0] - H * .008, p[1] - H * .008, H * .016, H * .016); } };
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
    {                                                                              // clothing + anatomy detail on the torso
      const cen = (m, o) => P(j.hip, nx, o || 0, u0, 0).map((v, i) => v + (P(j.sh, nx, o || 0, u0, 0)[i] - v) * m), ink = LINE ? OL : shade(def.skin);
      if (def.coat) {                                                              // lapels, buttons, belt, epaulette, folds
        const s0 = cen(1, sw * .08), s1 = cen(.12, sw * .12), bL = cen(.97, -sw * .2), bR = cen(.97, sw * .3);
        shape(c, poly(c, [bL, s0, s1, cen(.55, -sw * .02)]), mix(def.top, '#ffffff', .12), ol * .8, sw * .03); shape(c, poly(c, [bR, s0, s1, cen(.55, sw * .04)]), shade(def.top), ol * .8, sw * .03);
        for (const m of [.3, .48, .66, .84]) { const p = cen(m, sw * .12); circle(c, p[0], p[1], H * .011, LINE ? '#fff' : def.trim, ol * .6); }
        const b = [P(j.hip, nx, -ww * .55, u0, -H * .005), P(j.hip, nx, ww * .55, u0, -H * .005), P(j.hip, nx, ww * .55, u0, H * .03), P(j.hip, nx, -ww * .55, u0, H * .03)]; shape(c, poly(c, b), LINE ? '#fff' : '#3a2a22', ol * .8, 3);
        const bk = P(j.hip, nx, ww * .1, u0, H * .013); c.fillStyle = LINE ? '#fff' : def.trim; c.strokeStyle = OL; c.lineWidth = ol * .7; c.fillRect(bk[0] - H * .014, bk[1] - H * .012, H * .028, H * .024); c.strokeRect(bk[0] - H * .014, bk[1] - H * .012, H * .028, H * .024);
        const ep = P(j.sh, nx, sw * .42, u0, H * .005); shape(c, poly(c, [[ep[0] - H * .03, ep[1] - H * .008], [ep[0] + H * .03, ep[1] - H * .008], [ep[0] + H * .026, ep[1] + H * .02], [ep[0] - H * .026, ep[1] + H * .02]]), LINE ? '#fff' : def.trim, ol * .7, 2);
        c.strokeStyle = LINE ? OL : shade(def.top); c.lineWidth = ol * .8; c.lineCap = 'round'; for (const k of [-.3, .05, .35]) { const p = P(j.hip, nx, ww * k, u0, H * .02); c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] - ww * .1, p[1] - H * .07, p[0] + ww * .05, p[1] - H * .15); c.stroke(); } }
      else if (big) {                                                              // muscular bare torso
        c.lineWidth = ol * .75; c.strokeStyle = ink; c.lineCap = 'round'; c.lineJoin = 'round';
        const cl = cen(.93, 0), ab0 = cen(.62, 0), ab1 = cen(.1, 0);
        for (const sgn of [-1, 1]) { const p0 = P(j.sh, nx, sgn * sw * .38, u0, -H * .012), p1 = P(j.sh, nx, sgn * sw * .03, u0, -H * .022); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();                  // collarbone
          const q0 = P(j.sh, nx, sgn * sw * .42, u0, -H * .09), q1 = P(j.sh, nx, sgn * sw * .05, u0, -H * .115), q2 = P(j.sh, nx, sgn * sw * .05, u0, -H * .06); c.beginPath(); c.moveTo(q0[0], q0[1]); c.quadraticCurveTo(q1[0], q1[1] + H * .01, q2[0], q2[1]); c.stroke();      // pec underline
          for (let r = 0; r < 3; r++) { const y = .5 - r * .13, a = cen(y, sgn * ww * .02), b = cen(y, sgn * ww * .3); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }                                                          // abs rows
          const o0 = P(j.hip, nx, sgn * ww * .45, u0, H * .03), o1 = P(j.sh, nx, sgn * sw * .36, u0, -H * .13); c.beginPath(); c.moveTo(o0[0], o0[1]); c.quadraticCurveTo((o0[0] + o1[0]) / 2 + sgn * ww * .06, (o0[1] + o1[1]) / 2, o1[0], o1[1]); c.stroke(); }          // ribs/obliques
        c.beginPath(); c.moveTo(ab0[0], ab0[1]); c.lineTo(ab1[0], ab1[1]); c.stroke();
        const sb = [P(j.hip, nx, -ww * .6, u0, -H * .028), P(j.hip, nx, ww * .6, u0, -H * .028), P(j.hip, nx, ww * .6, u0, H * .028), P(j.hip, nx, -ww * .6, u0, H * .028)]; shape(c, poly(c, sb), def.sash, ol, 3);       // sash + knot + tails
        const kn = P(j.hip, nx, ww * .45, u0, H * .005); circle(c, kn[0], kn[1], H * .02, def.sash, ol * .8); shape(c, poly(c, [[kn[0], kn[1]], [kn[0] + H * .03, kn[1] + H * .1 + Math.sin(t / 5) * H * .01], [kn[0] + H * .06, kn[1] + H * .09], [kn[0] + H * .025, kn[1]]]), def.sash, ol * .8, 3); }
      else if (def.hoodie) {                                                       // hoodie: hood, drawstrings, kangaroo pocket, ribbed waist, wrinkles, faded hem
        const sh1 = shade(def.top), dk = def.trim || shade(def.top), ink2 = LINE ? OL : dk, nk = cen(1, 0);
        shape(c, poly(c, [[nk[0] - sw * .34, nk[1] + H * .012], [nk[0] - sw * .22, nk[1] - H * .028], [nk[0] + sw * .22, nk[1] - H * .028], [nk[0] + sw * .34, nk[1] + H * .012], [nk[0] + sw * .2, nk[1] + H * .05], [nk[0] - sw * .2, nk[1] + H * .05]]), sh1, ol * .8, sw * .04);   // hood resting behind the neck
        c.lineCap = 'round'; c.strokeStyle = LINE ? OL : '#e9e4dc'; c.lineWidth = ol * .9;
        for (const sg of [-1, 1]) { const a0 = cen(.96, sg * sw * .08), a1 = cen(.66 - (sg > 0 ? .06 : 0), sg * sw * .1 + sg * sw * .02); c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.stroke(); circle(c, a1[0], a1[1], H * .006, LINE ? '#fff' : '#e9e4dc', ol * .5); }   // two drawstrings
        const pL = cen(.5, -sw * .3), pR = cen(.5, sw * .3), qL = cen(.16, -sw * .36), qR = cen(.16, sw * .36);
        shape(c, poly(c, [pL, pR, qR, qL]), mix(def.top, '#000000', .1), ol * .8, sw * .03);                  // big front pocket
        c.strokeStyle = ink2; c.lineWidth = ol * .8; for (const f of [.3, .7]) { const m0 = pL.map((v, i) => v + (qL[i] - v) * .06), m1 = qL.map((v, i) => v + (pL[i] - v) * .06); const e0 = [pL[0] + (pR[0] - pL[0]) * f, pL[1] + (pR[1] - pL[1]) * f], e1 = [qL[0] + (qR[0] - qL[0]) * (f > .5 ? .92 : .08), qL[1] + (qR[1] - qL[1]) * (f > .5 ? .92 : .08)]; if (f > .5) { c.beginPath(); c.moveTo(pR[0] + (qR[0] - pR[0]) * .05, pR[1] + (qR[1] - pR[1]) * .05); c.lineTo(pR[0] + (qR[0] - pR[0]) * .3, pR[1] + (qR[1] - pR[1]) * .3); c.stroke(); } }
        const rb = [P(j.hip, nx, -ww * .56, u0, -H * .004), P(j.hip, nx, ww * .56, u0, -H * .004), P(j.hip, nx, ww * .54, u0, H * .03), P(j.hip, nx, -ww * .54, u0, H * .03)]; shape(c, poly(c, rb), shade(def.top), ol * .8, 3);                    // ribbed waist
        c.strokeStyle = ink2; c.lineWidth = ol * .5; for (let k = -5; k <= 5; k++) { const a = P(j.hip, nx, ww * k * .1, u0, -H * .002), b = P(j.hip, nx, ww * k * .1, u0, H * .028); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
        c.strokeStyle = ink2; c.lineWidth = ol * .7; for (const [m, o2] of [[.78, -.4], [.7, .35], [.34, -.45], [.28, .4]]) { const a = cen(m, o2 * sw), b = cen(m - .07, o2 * sw * 1.2 - sw * .12); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2 + sw * .05, (a[1] + b[1]) / 2, b[0], b[1]); c.stroke(); }   // fabric wrinkles
        const fh = [P(j.hip, nx, -ww * .54, u0, H * .022), P(j.hip, nx, ww * .54, u0, H * .022), P(j.hip, nx, ww * .5, u0, H * .03), P(j.hip, nx, -ww * .5, u0, H * .03)]; c.fillStyle = LINE ? 'rgba(0,0,0,0)' : 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(fh[0][0], fh[0][1]); for (let q = 1; q < 4; q++) c.lineTo(fh[q][0], fh[q][1]); c.closePath(); c.fill(); }   // faded hem
      else if (def.top) {                                                          // jacket: zipper, collar, pocket
        const z0 = cen(.96, sw * .1), z1 = cen(.05, sw * .1); c.beginPath(); c.moveTo(z0[0], z0[1]); c.lineTo(z1[0], z1[1]); c.lineWidth = ol; c.strokeStyle = OL; c.stroke(); c.setLineDash([H * .006, H * .008]); c.strokeStyle = LINE ? OL : '#f4f4f4'; c.lineWidth = ol * .7; c.stroke(); c.setLineDash([]);
        const cl = cen(1, 0); shape(c, poly(c, [[cl[0] - sw * .3, cl[1] + H * .01], [cl[0] + sw * .3, cl[1] + H * .01], [cl[0] + sw * .22, cl[1] + H * .05], [cl[0] - sw * .22, cl[1] + H * .05]]), mix(def.top, '#ffffff', .25), ol * .8, 3);
        const pk = cen(.55, -sw * .12); c.strokeStyle = LINE ? OL : shade(def.top); c.lineWidth = ol * .8; c.strokeRect(pk[0] - H * .022, pk[1] - H * .018, H * .044, H * .036); } }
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
  // ---- painterly anime background helpers (trained on the landscape references: lit cloud tops, hazy layered ridges, leafy canopies, glowing lamps) ----
  const glow = (c, x, y, r, rgbs, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + rgbs + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgbs + ',0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  function cloud(c, x, y, s, top, base, r) { const bl = []; for (let k = 0; k < 7; k++) bl.push([x + (k - 3) * s * .5, y - Math.sin(k * .9 + 1) * s * .22, s * (.42 + r() * .22)]);
    c.fillStyle = base; bl.forEach(b => { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 7); c.fill(); });
    c.fillStyle = top; bl.forEach(b => { c.beginPath(); c.arc(b[0] - b[2] * .12, b[1] - b[2] * .2, b[2] * .82, 0, 7); c.fill(); }); }
  function ridge(c, W, baseY, amp, col, seed, hi, bottom) { const r = rng(seed), ph = [r() * 6, r() * 6, r() * 6]; const pts = [];
    for (let x = 0; x <= W; x += W / 60) pts.push([x, baseY - amp * (.55 + .3 * Math.sin(x / W * 3.1 + ph[0]) + .2 * Math.sin(x / W * 7.3 + ph[1]) + .1 * Math.sin(x / W * 17 + ph[2]) + (r() - .5) * .08)]);
    c.beginPath(); c.moveTo(0, bottom); pts.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(W, bottom); c.closePath(); c.fillStyle = col; c.fill();
    if (hi) { c.save(); c.clip(); c.fillStyle = hi; for (let k = 0; k < 14; k++) { const p = pts[Math.floor(r() * (pts.length - 2))]; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + amp * .3, p[1] + amp * .7); c.lineTo(p[0] - amp * .05, p[1] + amp * .7); c.closePath(); c.globalAlpha = .18; c.fill(); } c.restore(); c.globalAlpha = 1; } }
  function mist(c, W, y, h, rgbs, a) { const g = c.createLinearGradient(0, y - h, 0, y + h * .3); g.addColorStop(0, 'rgba(' + rgbs + ',0)'); g.addColorStop(.75, 'rgba(' + rgbs + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgbs + ',0)'); c.fillStyle = g; c.fillRect(0, y - h, W, h * 1.3); }
  function canopy(c, x, y, rad, cols, r, n) { n = n || 16; for (let layer = 0; layer < 3; layer++) { c.fillStyle = cols[layer]; for (let k = 0; k < n; k++) { const a = r() * 6.283, d = r() * rad * (.9 - layer * .15), rr = rad * (.22 + r() * .2) * (1 - layer * .1); c.beginPath(); c.arc(x + Math.cos(a) * d - layer * rad * .06, y + Math.sin(a) * d * .8 - layer * rad * .08, rr, 0, 7); c.fill(); } } }
  function skyDay(c, W, gy, a, b, H, r, ncl, top, base) { sky(c, W, gy, a, b); for (let i = 0; i < ncl; i++) cloud(c, r() * W, H * (.08 + r() * .3), H * (.05 + r() * .05), top, base, r); }
  function lamp(c, x, gy, H, warm) { c.fillStyle = '#23283f'; c.fillRect(x - 3, gy - H * .3, 6, H * .3); glow(c, x, gy - H * .31, H * .22, warm || '255,200,110', .65); c.beginPath(); c.arc(x, gy - H * .31, H * .018, 0, 7); c.fillStyle = '#ffe9a8'; c.fill(); }
  function petals(c, W, H, r, col, n) { c.fillStyle = col; for (let i = 0; i < n; i++) { c.beginPath(); c.ellipse(r() * W, r() * H, 4, 2.4, r() * 3, 0, 7); c.fill(); } }
  function houses(c, x0, x1, gy, topY, dir, cols, r, ol, lantern) { const n = 4; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, xa = x0 + (x1 - x0) * t0, xb = x0 + (x1 - x0) * t1, hA = (gy - topY) * (1 - t0 * .55), hB = (gy - topY) * (1 - t1 * .55), ya = gy - hA * .95, yb = gy - hB * .95;
      shape(c, poly(c, [[xa, gy - (gy - topY) * .06 * t0], [xa, ya], [xb, yb], [xb, gy - (gy - topY) * .06 * t1]]), cols[i % cols.length], ol, 8);
      shape(c, poly(c, [[xa - dir * 8, ya + hA * .04], [xa - dir * 8, ya - hA * .05], [xb, yb - hB * .05], [xb, yb + hB * .04]]), '#2a3560', ol, 6);
      for (let k = 1; k < 4; k++) { c.fillStyle = 'rgba(255,196,110,.9)'; c.fillRect(xa + (xb - xa) * .2, ya + (gy - ya) * (.18 * k + .02), (xb - xa) * .4, (gy - ya) * .1); }
      if (lantern && i < 3) { const lx = xa + (xb - xa) * .5, ly = ya + (gy - ya) * .5; glow(c, lx, ly, 70, '255,120,60', .6); shape(c, () => c.ellipse(lx, ly, 13, 18, 0, 0, 7), '#e8502a', ol * .7, 3); } } }

  // ---- Western-cartoon style 3/4 face (Dribbble reference style) ----
  A.faceArt = function (c, cx, cy, S, o) {
    o = o || {}; const skin = o.skin || '#f3d3b3', skinSh = shade(skin, .16), hair = o.hair || '#c8501f', hairSh = shade(hair, .25), hairHi = lite(hair), eye = o.eye || '#4a9a4a', ex = o.expr || 'angry';
    const K = { angry: { brow: 1, mouth: 'frown', lid: .5 }, smile: { brow: -.2, mouth: 'smile', lid: .05 }, shock: { brow: -.7, mouth: 'o', lid: -.2 }, sad: { brow: -.9, mouth: 'frown', lid: .25 }, smirk: { brow: .35, mouth: 'smirk', lid: .3 } }[ex] || {};
    c.save(); c.translate(cx, cy); c.scale(S, S); c.lineJoin = c.lineCap = 'round';
    const L = .012, ink = '#14100f', P = (pts) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.bezierCurveTo(...pts[i]); c.closePath(); };
    const fill = (col, w) => { c.fillStyle = col; c.fill(); if (w !== 0) { c.lineWidth = w || L; c.strokeStyle = ink; c.stroke(); } };
    // back hair
    P([[-.62, -.55], [-.7, -.2, -.78, .25, -.6, .62], [-.35, .7, -.1, .5, -.1, .1], [-.2, -.2, .1, -.5, .0, -.6]]); fill(hairSh);
    // neck
    P([[.12, .45], [.12, .7, .1, .85, .1, .95], [.5, .95, .6, .9, .62, .88], [.55, .7, .5, .55, .45, .4]]); fill(skin); c.fillStyle = skinSh; c.beginPath(); c.moveTo(.12, .55); c.bezierCurveTo(.3, .72, .45, .68, .5, .5); c.lineTo(.5, .4); c.lineTo(.12, .45); c.fill();
    // face: left cheek rounded, jaw to chin pointing slightly left
    P([[-.5, -.35], [-.52, -.05, -.46, .2, -.3, .38], [-.18, .5, -.05, .58, .12, .56], [.3, .52, .46, .4, .5, .2], [.54, .0, .5, -.25, .44, -.4], [.3, -.62, -.4, -.62, -.5, -.35]]); fill(skin);
    // cheek / jaw shadow
    c.save(); c.clip(); c.globalAlpha = .55; c.fillStyle = skinSh; c.beginPath(); c.moveTo(.5, -.4); c.bezierCurveTo(.36, -.1, .34, .2, .0, .45); c.lineTo(.6, .7); c.lineTo(.7, -.4); c.fill(); c.restore();
    // ear
    P([[.42, -.1], [.52, -.18, .62, -.08, .58, .1], [.56, .2, .5, .22, .44, .2]]); fill(skin);
    // eyes: near (left, big) and far (right, narrower)
    const eyeAt = (x, y, w, h, tilt) => {
      c.save(); c.translate(x, y); c.rotate(tilt);
      P([[-w, 0], [-w * .5, -h, w * .6, -h * 1.05, w, -h * .1], [w * .5, h * .7, -w * .5, h * .8, -w, 0]]); c.fillStyle = '#fff'; c.fill();
      c.save(); c.clip(); c.fillStyle = eye; c.beginPath(); c.ellipse(-w * .1, 0, h * .8, h * .8, 0, 0, 7); c.fill(); c.fillStyle = ink; c.beginPath(); c.arc(-w * .1, 0, h * .38, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-w * .28, -h * .28, h * .16, 0, 7); c.fill();
      c.fillStyle = skinSh; c.fillRect(-w, -h * 1.2, w * 2, h * (.9 - (K.lid || 0) * 0)); c.restore();
      // upper lid cut: heavy angry lid
      c.fillStyle = skin; c.beginPath(); c.moveTo(-w * 1.1, -h * 1.3); c.lineTo(w * 1.1, -h * 1.3); c.lineTo(w * 1.1, -h * 1.1 + h * 1.3 * (K.lid || 0) * (tilt > 0 ? .5 : 1)); c.lineTo(-w * 1.1, -h * 1.1 + h * 1.3 * (K.lid || 0)); c.closePath(); c.fill();
      c.lineWidth = L * 2.2; c.strokeStyle = ink; c.beginPath(); c.moveTo(-w, 0); c.bezierCurveTo(-w * .5, -h * 1.05 + h * 1.3 * (K.lid || 0), w * .6, -h * 1.1 + h * 1.3 * (K.lid || 0), w, -h * .1); c.stroke();
      c.lineWidth = L * .8; c.beginPath(); c.moveTo(-w * .8, h * .3); c.bezierCurveTo(-w * .3, h * .85, w * .5, h * .85, w * .85, h * .1); c.stroke(); c.restore(); };
    const bt = (K.brow || 0) * .22;
    eyeAt(-.22, -.06, .17, .085, bt * .6); eyeAt(.24, -.07, .12, .08, -bt * .6);
    // brows: thick angled
    const brow = (x1, y1, x2, y2, th) => { c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - .03, x2, y2); c.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - .03 + th, x1, y1 + th * .6); c.closePath(); c.fillStyle = hairSh; c.fill(); c.lineWidth = L * 1.2; c.strokeStyle = ink; c.stroke(); };
    const bk = K.brow || 0; brow(-.42, -.2 - bk * .04, -.04, -.2 + bk * .1, .035); brow(.1, -.2 + bk * .1, .38, -.2 - bk * .04, .03);
    // nose + mouth
    c.strokeStyle = ink; c.lineWidth = L * 1.2; c.beginPath(); c.moveTo(.0, -.05); c.quadraticCurveTo(-.03, .12, -.09, .2); c.quadraticCurveTo(-.04, .24, .04, .22); c.stroke();
    c.lineWidth = L * 1.8; c.beginPath();
    if (K.mouth === 'smile') { c.moveTo(-.2, .34); c.quadraticCurveTo(.08, .5, .34, .3); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-.18, .35); c.quadraticCurveTo(.08, .48, .3, .32); c.quadraticCurveTo(.08, .38, -.18, .35); c.fill(); }
    else if (K.mouth === 'o') { c.ellipse(.0, .38, .05, .07, 0, 0, 7); c.fillStyle = '#5a1a1a'; c.fill(); c.stroke(); }
    else if (K.mouth === 'smirk') { c.moveTo(-.16, .36); c.quadraticCurveTo(.1, .42, .3, .26); c.stroke(); }
    else { c.moveTo(-.2, .4); c.quadraticCurveTo(-.02, .33, .22, .4); c.stroke(); c.lineWidth = L; c.beginPath(); c.moveTo(-.1, .45); c.quadraticCurveTo(.02, .47, .12, .45); c.stroke(); }
    // front hair: big swept side fringe over forehead
    P([[-.55, -.3], [-.6, -.62, -.2, -.82, .2, -.74], [.5, -.66, .62, -.45, .5, -.3], [.4, -.4, .3, -.42, .2, -.38], [.0, -.34, -.3, -.34, -.44, -.2], [-.48, -.16, -.56, -.18, -.55, -.3]]); fill(hair);
    c.strokeStyle = hairHi; c.lineWidth = L * 1.6; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-.4 + i * .12, -.6 + i * .03); c.quadraticCurveTo(-.2 + i * .1, -.64, .0 + i * .15, -.5 - i * .01); c.stroke(); }
    c.restore();
  };


  // ======== BODY team helpers: legs, skirt, blazer, hands, shoes (all in frontGirl's body-height coordinates, y up) ========
  const bodyKit = (c, K) => {
    const L = K.L, ink = K.ink;
    const P = (a) => { c.beginPath(); c.moveTo(a[0][0], a[0][1]); for (let i = 1; i < a.length; i++) c.bezierCurveTo(...a[i]); c.closePath(); };
    const F = (col, w) => { c.fillStyle = col; c.fill(); if (w !== 0) { c.lineWidth = w || L; c.strokeStyle = ink; c.stroke(); } };
    const ln = (x1, y1, x2, y2, col, w) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
    const sym = (fn) => { for (const sd of [1, -1]) { for (let part = 0; part < (K && K.tf && K.splitY != null ? 2 : 1); part++) { c.save(); if (K) K._sd = sd; if (sd < 0) c.scale(-1, 1); if (K && K.tf) K.tf(sd);
        if (K && K.tf && K.splitY != null) { if (part && K.bend) K.bend(sd); c.beginPath(); if (part) c.rect(-1, -1, 3, K.splitY + 1.004); else c.rect(-1, K.splitY, 3, 2); c.clip(); }
        fn(); c.restore(); } } };
    // fill current clip with a "shadow strip": shape minus itself shifted by dx (cel shadow on the side the shape was shifted from)
    const strip = (shapeFn, dx, col) => { c.save(); c.translate(dx, 0); c.beginPath(); c.rect(-1, -1, 3, 3); shapeFn(true); c.fillStyle = col; c.fill('evenodd'); c.restore(); };
    return { P, F, ln, sym, strip, L, ink };
  };

  A.drawShoe = function (c, K) { // one right-side loafer (front 3/4), caller mirrors
    const { P, F, ln, L } = bodyKit(c, K); c.save(); c.translate(.033, 0); c.rotate(-.05); c.scale(1.08, 1.2);
    const up = [[-.021, .076], [-.027, .056, -.031, .036, -.029, .018], [-.028, .006, -.015, .004, .001, .004], [.017, .004, .03, .007, .031, .018], [.032, .036, .027, .056, .021, .076], [.01, .082, -.01, .082, -.021, .076]];
    c.save(); c.translate(0, -.0035); P(up); F('#25100b', L); c.restore(); // sole
    ln(-.026, .006, .03, .006, '#120805', .0016);
    P(up); const g = c.createLinearGradient(-.03, .08, .03, 0); g.addColorStop(0, '#7a3a28'); g.addColorStop(.5, K.shoe); g.addColorStop(1, '#3d1a11'); F(g, L * 1.1);
    c.save(); P(up); c.clip(); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(.012, 0, .03, .09); // two-tone cel shadow
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = .0014; c.beginPath(); c.moveTo(-.03, .034); c.bezierCurveTo(-.016, .047, .016, .047, .031, .034); c.stroke(); // toe cap seam
    c.strokeStyle = 'rgba(255,200,170,.3)'; c.lineWidth = .0008; c.setLineDash([.0025, .0018]); c.beginPath(); c.moveTo(-.029, .031); c.bezierCurveTo(-.016, .044, .016, .044, .03, .031); c.stroke(); c.setLineDash([]); // stitching
    c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.ellipse(0, .077, .017, .0055, 0, 0, 7); c.fill(); // throat opening
    c.restore();
    // penny strap
    P([[-.02, .06], [-.01, .066, .01, .066, .02, .06], [.021, .052, .021, .052, .02, .048], [.01, .053, -.01, .053, -.02, .048], [-.021, .052, -.021, .056, -.02, .06]]); F('#7a3b27', L);
    c.fillStyle = '#1c0b07'; c.fillRect(-.007, .052, .014, .0032); ln(-.018, .0585, .018, .0585, 'rgba(255,210,180,.3)', .0007);
    // gloss highlights
    c.fillStyle = 'rgba(255,235,220,.55)'; c.beginPath(); c.ellipse(-.014, .028, .0035, .011, .25, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,235,220,.35)'; c.beginPath(); c.ellipse(-.012, .066, .006, .0018, -.2, 0, 7); c.fill();
    c.restore();
  };

  A.drawLegs = function (c, K) {
    const { P, F, ln, sym, strip, L, ink } = bodyKit(c, K);
    const leg = (ext) => { if (!ext) c.beginPath(); c.moveTo(.082, .5); c.bezierCurveTo(.088, .44, .078, .35, .062, .31); c.bezierCurveTo(.054, .298, .052, .27, .054, .255); c.bezierCurveTo(.059, .22, .064, .18, .058, .15); c.bezierCurveTo(.052, .12, .042, .09, .038, .07); c.lineTo(.021, .07); c.bezierCurveTo(.02, .1, .013, .14, .014, .18); c.bezierCurveTo(.014, .22, .019, .26, .019, .285); c.bezierCurveTo(.012, .33, .004, .4, .002, .5); c.closePath(); };
    const sockP = (ext) => { if (!ext) c.beginPath(); c.moveTo(.0165, .27); c.bezierCurveTo(.03, .276, .046, .276, .0585, .264); c.bezierCurveTo(.064, .23, .068, .185, .061, .152); c.bezierCurveTo(.055, .12, .045, .09, .041, .066); c.lineTo(.0185, .066); c.bezierCurveTo(.0185, .1, .011, .14, .012, .18); c.bezierCurveTo(.012, .22, .014, .25, .0165, .27); c.closePath(); };
    const xi = (y) => y > .18 ? .0165 - (.27 - y) * .05 : .012 + (.18 - y) / .114 * .0065, xo = (y) => y > .152 ? .0585 + (.264 - y) / .112 * .0025 + (y > .22 ? 0 : (.22 - y) * .03) : .061 - (.152 - y) / .086 * .02;
    sym(() => {
      c.save(); leg(); c.fillStyle = K.skin; c.fill(); c.clip();
      strip(leg, .02, 'rgba(226,150,140,.34)'); strip(leg, .009, 'rgba(206,120,115,.3)');
      let g = c.createLinearGradient(0, .5, 0, .4); g.addColorStop(0, 'rgba(120,50,70,.45)'); g.addColorStop(1, 'rgba(120,50,70,0)'); c.fillStyle = g; c.fillRect(0, .4, .12, .1); // skirt cast shadow
      c.strokeStyle = 'rgba(190,110,105,.55)'; c.lineWidth = .0014; c.beginPath(); c.arc(.04, .292, .017, .5, 2.7); c.stroke(); c.beginPath(); c.moveTo(.03, .272); c.quadraticCurveTo(.042, .266, .054, .272); c.stroke(); // knee
      c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(.047, .305, .0065, .011, .15, 0, 7); c.fill(); // kneecap highlight
      c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(.05, .39, .005, .035, .08, 0, 7); c.fill(); // thigh sheen
      c.save(); c.translate(-.0035, 0); leg(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = .0022; c.stroke(); c.restore(); // crisp rim light
      c.restore(); leg(); c.lineWidth = L * 1.1; c.strokeStyle = ink; c.stroke();
      // knee socks with ribbing + cuff
      c.save(); sockP(); const sg = c.createLinearGradient(.01, 0, .07, 0); sg.addColorStop(0, K.sock ? mix(K.sock, '#000000', .3) : '#0e0e14'); sg.addColorStop(.6, K.sock || '#22222c'); sg.addColorStop(1, K.sock ? mix(K.sock, '#ffffff', .18) : '#2c2c3a'); c.fillStyle = sg; c.fill(); c.clip();
      for (let t = .06; t < .98; t += .088) { c.beginPath(); for (let y = .268, k = 0; y >= .066; y -= .02, k++) { const x = xi(y) + (xo(y) - xi(y)) * t; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.strokeStyle = 'rgba(190,195,230,.13)'; c.lineWidth = .0012; c.stroke(); }
      strip(sockP, .02, 'rgba(0,0,0,.38)');
      c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(0, .245, .1, .03);
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = .0016; c.beginPath(); c.moveTo(.0175, .246); c.quadraticCurveTo(.04, .252, .0605, .24); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = .0012; c.beginPath(); c.moveTo(.0175, .238); c.quadraticCurveTo(.04, .244, .0605, .232); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = .0012; for (const y of [.085, .095]) { c.beginPath(); c.moveTo(.022, y); c.quadraticCurveTo(.032, y + .004, .043, y); c.stroke(); } // ankle wrinkles
      c.save(); c.translate(-.0032, 0); sockP(); c.strokeStyle = 'rgba(150,165,230,.6)'; c.lineWidth = .002; c.stroke(); c.restore(); // rim
      c.restore(); sockP(); c.lineWidth = L; c.strokeStyle = ink; c.stroke();
      A.drawShoe(c, K);
    });
    // thigh gap shading where the legs meet
    c.fillStyle = 'rgba(160,80,90,.25)'; c.fillRect(-.002, .4, .004, .08);
  };

  A.drawSkirt = function (c, K) {
    const { P, F, ln, L, ink } = bodyKit(c, K); const top = .566, hem = .462, n = 15, hw = .134, wv = (x) => hem + Math.sin(x / hw * n * Math.PI * .5 + .0) * .0 ;
    const outline = () => { c.beginPath(); c.moveTo(-.076, top); c.lineTo(.076, top); c.bezierCurveTo(.088, .53, .108, .5, hw, hem + .004);
      for (let i = 0; i < n; i++) { const x1 = hw - (2 * hw / n) * i, x2 = x1 - 2 * hw / n; c.quadraticCurveTo((x1 + x2) / 2 + (i % 2 ? 0 : 0), hem - (i % 2 ? .008 : .012) - .0, x2, hem + .004 + ((i + 1) % 2) * .0 - (i % 2 ? 0 : 0)); }
      c.bezierCurveTo(-.108, .5, -.088, .53, -.076, top); c.closePath(); };
    c.save(); outline(); c.fillStyle = K.skirt; c.fill(); c.clip();
    // plaid: navy bands, red + gold lines (follow pleat width as they fan out)
    for (let x = -.2; x < .2; x += .048) { c.fillStyle = 'rgba(28,32,92,.5)'; c.fillRect(x, .4, .016, .2); c.fillStyle = 'rgba(28,32,92,.32)'; c.fillRect(x + .016, .4, .006, .2); ln(x + .026, .6, x + .026, .4, 'rgba(235,70,85,.5)', .0016); ln(x + .036, .6, x + .036, .4, 'rgba(240,170,80,.55)', .0008); }
    for (let y = .47; y < .58; y += .028) { c.fillStyle = 'rgba(28,32,92,.45)'; c.fillRect(-.2, y, .4, .008); ln(-.2, y + .013, .2, y + .013, 'rgba(235,70,85,.5)', .0015); ln(-.2, y + .019, .2, y + .019, 'rgba(240,170,80,.5)', .0008); }
    // pleats: box-pleat fold lines, shadow side + lit side
    for (let i = 0; i <= n; i++) { const x1 = -hw + 2 * hw / n * i, x0 = x1 * .6; const dark = i % 2;
      c.beginPath(); c.moveTo(x0, top); c.lineTo(x1, hem + .01); c.lineTo(x1 + (dark ? .0085 : -.0085), hem + .01); c.lineTo(x0 + (dark ? .005 : -.005), top); c.closePath(); c.fillStyle = dark ? 'rgba(10,0,20,.34)' : 'rgba(255,230,230,.14)'; c.fill();
      ln(x0, top, x1, hem + .01, 'rgba(0,0,0,.4)', .0016); }
    let g = c.createLinearGradient(0, top, 0, top - .02); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = g; c.fillRect(-.1, top - .02, .2, .02);
    g = c.createLinearGradient(.04, 0, .13, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,0,30,.3)'); c.fillStyle = g; c.fillRect(.04, .45, .1, .13); // right-side cel shadow
    ln(-.118, .49, -.1, .545, 'rgba(255,255,255,.22)', .003); // rim light
    c.restore(); outline(); c.lineWidth = L * 1.2; c.strokeStyle = ink; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .0012; c.beginPath(); c.moveTo(.126, hem + .004); for (let i = 0; i < n; i++) { const x1 = hw - 2 * hw / n * i, x2 = x1 - 2 * hw / n; c.quadraticCurveTo((x1 + x2) / 2, hem - (i % 2 ? .008 : .012) + .0035, x2, hem + .0075); } c.stroke();
  };

  A.drawFinger = function (c, K, x, y, ang, len, w, thumb) {
    const L = K.L; c.save(); c.translate(x, y); c.rotate(ang);
    const sh = () => { c.beginPath(); c.moveTo(-w * .52, .003); c.bezierCurveTo(-w * .52, -len * .5, -w * .46, -len * .88, 0, -len); c.bezierCurveTo(w * .46, -len * .88, w * .52, -len * .5, w * .52, .003); c.closePath(); };
    sh(); c.fillStyle = K.skin; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(222,140,130,.38)'; c.fillRect(w * .08, -len, w, len); c.restore();
    sh(); c.lineWidth = L * .8; c.strokeStyle = K.ink; c.stroke();
    // joints (knuckle creases) and nail
    c.strokeStyle = 'rgba(170,95,90,.6)'; c.lineWidth = .0009; for (const f of thumb ? [.5] : [.36, .68]) { c.beginPath(); c.moveTo(-w * .3, -len * f); c.quadraticCurveTo(0, -len * f + w * .12, w * .3, -len * f); c.stroke(); }
    c.beginPath(); c.moveTo(-w * .3, -len * .8); c.quadraticCurveTo(-w * .3, -len * .98, 0, -len * .97); c.quadraticCurveTo(w * .3, -len * .98, w * .3, -len * .8); c.quadraticCurveTo(0, -len * .76, -w * .3, -len * .8); c.fillStyle = '#ffeae2'; c.fill(); c.strokeStyle = 'rgba(190,110,105,.8)'; c.lineWidth = .0007; c.stroke();
    c.restore();
  };

  A.drawHand = function (c, K, x, y, ang, sc) { // right hand, fingers point down in local space, thumb toward body; caller mirrors for left
    const { P, F, ln, L } = bodyKit(c, K); c.save(); c.translate(x, y); c.rotate(ang); c.scale(sc || 1, sc || 1);
    A.drawFinger(c, K, -.012, -.012, -.55, .052, .0105, true); // thumb (behind the palm)
    const fing = [[-.0128, -.13, .052, .0086], [-.0043, -.03, .059, .009], [.0043, .07, .053, .0086], [.0124, .17, .042, .0076]];
    for (const f of fing) A.drawFinger(c, K, f[0], -.034, f[1], f[2], f[3]);
    const palm = [[-.0125, .003], [-.0175, -.012, -.0185, -.026, -.0165, -.037], [-.006, -.042, .008, -.042, .0165, -.037], [.0185, -.026, .0175, -.012, .0125, .003], [.005, .007, -.005, .007, -.0125, .003]];
    P(palm); F(K.skin, L * .8); c.save(); P(palm); c.clip(); c.fillStyle = 'rgba(222,140,130,.34)'; c.fillRect(.006, -.06, .03, .08); c.restore();
    c.strokeStyle = 'rgba(170,95,90,.45)'; c.lineWidth = .0009; for (const t of [-.0095, 0, .0095]) { c.beginPath(); c.moveTo(t * .6, -.002); c.lineTo(t * 1.25, -.037); c.stroke(); } // tendons
    
    c.strokeStyle = 'rgba(170,95,90,.6)'; c.lineWidth = .0009; for (const t of [-.0128, -.0043, .0043, .0124]) { c.beginPath(); c.arc(t, -.0385, .0028, .3, 2.8); c.stroke(); }
    ln(.0185, -.036, .0178, -.012, 'rgba(255,255,255,.7)', .0012); // rim light on pinky edge
    if (K.wpn && K._sd === -1 && A.ext && A.ext.weaponFront) A.ext.weaponFront(c, K.wpn);
    c.restore();
  };

  A.drawBlazer = function (c, K) {
    const { P, F, ln, sym, L, ink } = bodyKit(c, K); const navy = K.navy, navySh = K.navySh, gold = '#d9a74a', back = !!K.back; const bowM = K.bow || '#b5222f', bowL = K.bow ? mix(K.bow, '#ffffff', .2) : '#cf3344', bowD = K.bow ? mix(K.bow, '#000000', .22) : '#9e1c28';
    // arms: sleeves, shirt cuffs, hands
    K.tf = K.tfArm; K.bend = K.bendArm; K.splitY = K.bend ? .66 : null; sym(() => {
      const sl = [[.07, .815], [.1, .824, .118, .795, .123, .76], [.13, .7, .148, .62, .162, .548], [.15, .54, .146, .538, .136, .538], [.128, .6, .114, .66, .1, .7], [.094, .72, .088, .74, .082, .75], [.078, .78, .074, .8, .07, .815]];
      c.save(); P(sl); c.fillStyle = navy; c.fill(); c.clip();
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.moveTo(.145, .8); c.lineTo(.16, .5); c.lineTo(.13, .5); c.lineTo(.108, .74); c.fill(); // two-tone shadow strip
      for (const f of [[.118, .74, .122, .69], [.124, .72, .13, .68]]) ln(f[0], f[1], f[2], f[3], 'rgba(0,0,0,.3)', .0014);
      for (const k of [0, 1, 2]) { c.strokeStyle = 'rgba(0,0,0,.42)'; c.lineWidth = .0013; c.beginPath(); c.moveTo(.101 + k * .003, .664 - k * .012); c.quadraticCurveTo(.118, .66 - k * .014, .139 + k * .003, .672 - k * .014); c.stroke(); } // elbow tension creases
      c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = .0012; c.beginPath(); c.moveTo(.13, .74); c.quadraticCurveTo(.137, .66, .152, .585); c.stroke();
      ln(.132, .58, .156, .583, gold, .0012); ln(.1, .79, .12, .8, 'rgba(255,255,255,.18)', .002); // cuff seam + shoulder rim
      c.restore(); P(sl); c.lineWidth = L; c.strokeStyle = ink; c.stroke();
      P([[.164, .55], [.16, .552, .15, .545, .136, .54], [.138, .53, .14, .528, .142, .526], [.152, .528, .16, .53, .166, .535], [.168, .54, .166, .546, .164, .55]]); F('#f4f5fb', L * .8);
      A.drawHand(c, K, .152, .534, .3, 1.1);
    }); K.tf = null; K.bend = null; K.splitY = null;
    // torso
    const torso = [[-.03, .835], [-.05, .828, -.076, .818, -.088, .80], [-.094, .78, -.088, .76, -.08, .74], [-.078, .7, -.066, .64, -.066, .6], [-.066, .57, -.082, .55, -.087, .536], [-.04, .52, .04, .52, .087, .536], [.082, .55, .066, .57, .066, .6], [.066, .64, .078, .7, .08, .74], [.088, .76, .094, .78, .088, .80], [.076, .818, .05, .828, .03, .835], [.01, .84, -.01, .84, -.03, .835]];
    c.save(); P(torso); c.fillStyle = navy; c.fill(); c.clip();
    c.fillStyle = navySh; c.beginPath(); c.moveTo(.036, .85); c.lineTo(.1, .85); c.lineTo(.1, .5); c.lineTo(.05, .52); c.bezierCurveTo(.06, .6, .052, .7, .036, .8); c.fill(); // right cel shadow
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(.06, .8); c.lineTo(.1, .8); c.lineTo(.1, .5); c.lineTo(.07, .52); c.bezierCurveTo(.074, .6, .068, .7, .06, .8); c.fill();
    c.strokeStyle = 'rgba(130,150,220,.5)'; c.lineWidth = .0022; c.beginPath(); c.moveTo(-.084, .792); c.bezierCurveTo(-.09, .76, -.078, .7, -.065, .6); c.stroke(); // crisp rim light
    for (const sg of [-1, 1]) { // princess seams + tension lines
      c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = .0017; c.beginPath(); c.moveTo(sg * .056, .775); c.bezierCurveTo(sg * .062, .7, sg * .046, .64, sg * .05, .6); c.bezierCurveTo(sg * .05, .57, sg * .056, .55, sg * .058, .528); c.stroke();
      c.strokeStyle = 'rgba(160,175,230,.18)'; c.lineWidth = .001; c.beginPath(); c.moveTo(sg * .0585, .775); c.bezierCurveTo(sg * .0645, .7, sg * .0485, .64, sg * .0525, .6); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = .0012; for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(sg * .066, .6 + k * .008); c.quadraticCurveTo(sg * .05, .597 + k * .01, sg * .036, .612 + k * .014); c.stroke(); } // waist tension
      c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = .0012; c.beginPath(); c.moveTo(sg * .078, .735); c.quadraticCurveTo(sg * .07, .72, sg * .076, .7); c.stroke(); // armpit fold
    }
    if (back) { ln(0, .83, 0, .53, 'rgba(0,0,0,.5)', .002); ln(.003, .83, .003, .53, 'rgba(160,175,230,.15)', .001); ln(-.004, .56, -.004, .52, 'rgba(0,0,0,.5)', .0016); ln(.004, .56, .004, .52, 'rgba(0,0,0,.5)', .0016); }
    c.restore(); P(torso); c.lineWidth = L * 1.1; c.strokeStyle = ink; c.stroke();
    ln(-.087, .536, -.084, .545, ink, L); 
    // neck
    P([[-.021, .876], [-.021, .855, -.024, .84, -.031, .826], [-.01, .82, .01, .82, .031, .826], [.024, .84, .021, .855, .021, .876]]); F(K.skin, L * .9);
    c.save(); P([[-.021, .876], [-.021, .855, -.024, .84, -.031, .826], [-.01, .82, .01, .82, .031, .826], [.024, .84, .021, .855, .021, .876]]); c.clip(); const ng = c.createLinearGradient(0, .88, 0, .83); ng.addColorStop(0, 'rgba(190,100,100,.6)'); ng.addColorStop(.5, 'rgba(210,130,120,.25)'); ng.addColorStop(1, 'rgba(210,130,120,0)'); c.fillStyle = ng; c.fillRect(-.04, .82, .08, .06);
    c.fillStyle = 'rgba(214,140,130,.35)'; c.fillRect(.008, .82, .04, .07); c.restore();
    if (back) { // back collar
      P([[-.034, .832], [-.02, .852, .02, .852, .034, .832], [.02, .82, -.02, .82, -.034, .832]]); F(navy, L); ln(-.03, .828, .03, .828, 'rgba(255,255,255,.7)', .003); return;
    }
    // shirt V
    P([[-.034, .838], [-.034, .838, .034, .838, .034, .838], [.02, .78, .01, .72, .004, .664], [.002, .662, -.002, .662, -.004, .664], [-.01, .72, -.02, .78, -.034, .838]]); F('#fafbff', L * .8);
    c.save(); c.clip(); c.fillStyle = 'rgba(170,185,225,.35)'; c.fillRect(0, .65, .05, .2); c.strokeStyle = 'rgba(170,180,215,.6)'; c.lineWidth = .001; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * .005, .82); c.lineTo(k * .0016, .66); c.stroke(); } c.restore();
    // lapels with gold piping and notch
    sym(() => { P([[.029, .834], [.04, .826, .055, .816, .068, .806], [.062, .79, .058, .78, .056, .776], [.062, .77, .064, .764, .066, .758], [.05, .73, .03, .69, .006, .654], [.0, .66, .0, .664, .0, .664], [.012, .72, .024, .78, .029, .834]]); c.fillStyle = navy; c.fill(); c.lineWidth = L; c.strokeStyle = ink; c.stroke();
      c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(.0, .65, .06, .2); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.moveTo(.066, .758); c.lineTo(.006, .654); c.lineTo(.03, .654); c.lineTo(.07, .74); c.fill(); c.restore();
      c.strokeStyle = gold; c.lineWidth = .0018; c.beginPath(); c.moveTo(.067, .807); c.lineTo(.057, .777); c.lineTo(.065, .762); c.lineTo(.048, .73); c.lineTo(.034, .70); c.lineTo(.008, .656); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = .0014; c.beginPath(); c.moveTo(.05, .742); c.quadraticCurveTo(.03, .72, .016, .686); c.stroke(); // lapel roll shadow
      // collar wing
      P([[.009, .86], [.03, .858, .046, .848, .056, .828], [.05, .812, .042, .804, .034, .8], [.026, .81, .016, .824, .01, .832]]); F('#fafbff', L); c.save(); c.clip(); c.fillStyle = 'rgba(170,185,225,.45)'; c.fillRect(.034, .79, .03, .03); c.restore(); ln(.012, .852, .04, .84, 'rgba(160,170,210,.7)', .001);
      // pocket flap
      c.save(); P([[.04, .592], [.06, .596, .072, .594, .076, .592], [.074, .58, .074, .578, .072, .574], [.056, .572, .048, .572, .04, .574], [.039, .58, .04, .586, .04, .592]]); F(navy, L * .9); c.fillStyle = 'rgba(0,0,0,.25)'; c.fill(); ln(.04, .592, .076, .592, gold, .0016); c.restore();
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(.041, .567, .033, .004); });
    // buttons
    for (const y of [.636, .598]) { c.beginPath(); c.arc(.0, y, .0068, 0, 7); c.fillStyle = gold; c.fill(); c.lineWidth = L * .8; c.strokeStyle = ink; c.stroke(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(-.002, y + .0022, .002, 0, 7); c.fill(); c.strokeStyle = 'rgba(120,80,20,.6)'; c.lineWidth = .0008; c.beginPath(); c.arc(0, y, .0042, 0, 7); c.stroke(); }
    ln(-.0, .652, 0, .54, 'rgba(0,0,0,.35)', .0016);
    // bow: loops, knot, tails, fold lines
    const bow = (s) => { c.save(); c.scale(s, 1);
      P([[.0, .792], [-.004, .792, 0, .792, 0, .792]]); c.beginPath();
      P([[.006, .774], [.016, .797, .046, .8, .058, .79], [.064, .776, .062, .758, .054, .752], [.04, .754, .02, .764, .006, .77]]); F(bowM, L * .9);
      c.save(); c.clip(); c.fillStyle = 'rgba(70,0,10,.35)'; c.beginPath(); c.moveTo(.005, .77); c.quadraticCurveTo(.03, .79, .06, .77); c.lineTo(.06, .745); c.lineTo(.005, .745); c.fill(); c.restore();
      for (const f of [[.012, .776, .048, .788], [.012, .771, .05, .768], [.014, .767, .046, .756]]) ln(f[0], f[1], f[2], f[3], 'rgba(60,0,10,.5)', .0012);
      ln(.02, .792, .052, .795, 'rgba(255,170,170,.45)', .0014);
      P([[.004, .762], [.014, .74, .03, .722, .036, .706], [.044, .708, .05, .71, .05, .71], [.04, .73, .02, .75, .008, .766]]); F(bowD, L * .9); ln(.02, .742, .038, .712, 'rgba(60,0,10,.45)', .0011);
      c.restore(); };
    if (!K.nobow) { bow(1); bow(-1);
    P([[-.009, .776], [-.009, .79, .009, .79, .009, .776], [.009, .762, -.009, .762, -.009, .776]]); F(bowL, L); ln(-.006, .784, .006, .785, 'rgba(255,200,200,.6)', .0012); ln(-.007, .772, .007, .771, 'rgba(60,0,10,.4)', .001); ln(0, .79, 0, .762, 'rgba(60,0,10,.3)', .001); }
  };

  A.drawBackBody = function (c, K, hair) { // 'back' view head-and-hair mass drawn over the body
    if (A.ext && A.ext.backBody(c, K, hair)) return;
    const { P, F, ln } = bodyKit(c, K); const hs = shade(hair, .22), hh = lite(hair); c.save(); c.scale(.8, 1);
    P([[-.058, .875], [-.09, .9, -.1, .94, -.085, .975], [-.05, 1.02, .05, 1.02, .085, .975], [.1, .94, .09, .9, .058, .875], [.1, .8, .115, .72, .1, .64], [.095, .6, .08, .575, .05, .585], [.03, .56, -.03, .6, -.05, .585], [-.08, .575, -.095, .6, -.1, .64], [-.115, .72, -.1, .8, -.058, .875]]); F(hair);
    c.save(); c.clip(); for (let i = -7; i <= 7; i++) { c.beginPath(); c.moveTo(i * .009, 1.04 - Math.abs(i) * .004); c.bezierCurveTo(i * .014, .9, i * .016, .7, i * .0135, .58); c.strokeStyle = i % 2 ? hs : hh; c.globalAlpha = .55; c.lineWidth = .0028; c.stroke(); } c.globalAlpha = 1;
    c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(.04, .5, .12, .6); c.fillStyle = 'rgba(255,240,220,.35)'; c.beginPath(); c.ellipse(-.02, 1.0, .05, .012, 0, 0, 7); c.fill(); c.restore();
    P([[-.058, .875], [-.09, .9, -.1, .94, -.085, .975], [-.05, 1.02, .05, 1.02, .085, .975], [.1, .94, .09, .9, .058, .875], [.1, .8, .115, .72, .1, .64], [.095, .6, .08, .575, .05, .585], [.03, .56, -.03, .6, -.05, .585], [-.08, .575, -.095, .6, -.1, .64], [-.115, .72, -.1, .8, -.058, .875]]); c.lineWidth = K.L; c.strokeStyle = K.ink; c.stroke(); c.restore();
  };

  // ---- front-facing full-body anime schoolgirl (model-sheet style) ----
  // ---------- EYES: detailed anime eye + brow helpers (shared by frontGirl and the side-view heads) ----------
  // A.drawEye(c, x, y, w, h, opts): w,h = HALF width/height. opts: side 'L'|'R' (screen side; outer corner/flick points that way),
  // iris colour, expr, lookX/lookY (-1..1), blink 0..1, lw (base line width), up:true if the context has y pointing up, blush, ink, line (colouring-page mode)
  A.drawEye = function (c, x, y, w, h, opts) {
    const o = opts || {}, ex = o.expr || 'neutral', ink = o.ink || '#17121a', lw = o.lw || w * .09, iris = o.iris || '#2aa6a0', lookX = o.lookX || 0, lookY = o.lookY || 0;
    let b = Math.max(0, Math.min(1, o.blink || 0)); const lineMode = !!o.line, dir = o.side === 'L' ? -1 : 1;
    c.save(); c.translate(x, y); if (o.up) c.scale(1, -1); c.scale(dir, 1); c.lineCap = c.lineJoin = 'round';
    // soft blush under the eye
    if (o.blush !== false && !lineMode) { const bg = c.createRadialGradient(w * .1, h * 1.5, 0, w * .1, h * 1.5, w * 1.0); bg.addColorStop(0, 'rgba(255,110,130,.42)'); bg.addColorStop(.6, 'rgba(255,120,140,.2)'); bg.addColorStop(1, 'rgba(255,120,140,0)');
      c.save(); c.translate(w * .1, h * 1.5); c.scale(1, .5); c.translate(-w * .1, -h * 1.5); c.fillStyle = bg; c.beginPath(); c.arc(w * .1, h * 1.5, w * 1.0, 0, 7); c.fill(); c.restore();
      c.strokeStyle = 'rgba(255,90,110,.35)'; c.lineWidth = lw * .5; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(-w * .2 + k * w * .28, h * 1.65); c.lineTo(-w * .05 + k * w * .28, h * 1.3); c.stroke(); } }
    const flick = () => { c.beginPath(); c.moveTo(w * .8, -h * .35); c.quadraticCurveTo(w * 1.05, -h * .4, w * 1.2, -h * .5); c.quadraticCurveTo(w * 1.08, -h * .15, w * 1.0, h * .08); c.closePath(); c.fillStyle = ink; c.fill(); };
    if (ex === 'happy' || ex === 'closed') {
      const dn = ex === 'closed'; const sy = dn ? 1 : -1;                         // closed = smile down-curve, happy = ^ arch
      const cy = dn ? -h * .05 : h * .45, pk = dn ? h * .75 : -h * .1;
      c.strokeStyle = ink; c.fillStyle = ink; c.beginPath(); c.moveTo(-w * .95, cy + (dn ? 0 : h * .12));
      c.bezierCurveTo(-w * .55, cy + sy * h * 1.0 * (dn ? .9 : 1) + (dn ? 0 : -h * .5), w * .5, cy + sy * h * 1.05 * (dn ? .9 : 1) + (dn ? 0 : -h * .5), w * 1.0, cy);
      c.bezierCurveTo(w * .5, cy + sy * h * 1.0 * (dn ? .6 : 1) + (dn ? 0 : -h * .1) + (dn ? h * .12 : 0), -w * .55, cy + sy * h * .9 * (dn ? .6 : 1) + (dn ? h * .12 : -h * .1), -w * .95, cy + (dn ? 0 : h * .12)); c.closePath(); c.fill();
      c.lineWidth = lw * 1.6; c.stroke();
      c.lineWidth = lw * 1.1; for (let k = 0; k < 3; k++) { const px = w * (.55 + k * .22), py = cy + (dn ? h * (.5 - k * .12) : -h * (.08 + k * .02)); c.beginPath(); c.moveTo(px, py); c.lineTo(px + w * .22, py + (dn ? h * .35 + k * h * .12 : -h * .4 - k * h * .12) * (dn ? .9 : 1)); c.stroke(); }
      if (!dn) { c.lineWidth = lw * .6; c.globalAlpha = .55; c.beginPath(); c.moveTo(-w * .7, -h * .55); c.quadraticCurveTo(0, -h * 1.15, w * .8, -h * .75); c.stroke(); c.globalAlpha = 1; }
      c.restore(); return;
    }
    // open eye geometry (y down). rounder, taller anime eye; upper lid lowers with blink; expression trims lid with a slanted cut
    const sc = ex === 'shock' ? 1.16 : 1, W = w * sc, Hh = h * sc * 1.04, open = 1 - b, lidY = -Hh * 1.22 * open + Hh * .5 * b, botY = Hh * (.95 - .35 * b);
    const iX = -W, iY = Hh * .2, oX = W, oY = Hh * .02;
    const upper = () => { c.moveTo(iX, iY); c.bezierCurveTo(-W * .8, lidY * .98, W * .3, lidY * 1.08, oX, oY); };
    const lowerTo = () => c.bezierCurveTo(W * .75, botY * 1.02, -W * .5, botY * 1.12, iX, iY);
    const eyePath = () => { upper(); lowerTo(); c.closePath(); };
    c.save(); c.beginPath(); eyePath(); c.clip();
    if (ex === 'angry' || ex === 'sad') { const s = ex === 'angry' ? 1 : -1; c.beginPath(); c.moveTo(-W * 1.3, Hh * 3); c.lineTo(-W * 1.3, -Hh * (.55 - .6 * s)); c.lineTo(W * 1.3, -Hh * (.55 + .5 * s)); c.lineTo(W * 1.3, Hh * 3); c.closePath(); c.clip(); }
    // sclera: cool shade under the lid fading to white, faint pink at inner corner
    const sg = c.createLinearGradient(0, -Hh * 1.2, 0, Hh); sg.addColorStop(0, lineMode ? '#fff' : '#b9c0e0'); sg.addColorStop(.3, lineMode ? '#fff' : '#e6e9f6'); sg.addColorStop(.6, '#fff'); sg.addColorStop(1, '#f1f2fa'); c.fillStyle = sg; c.fillRect(-W * 1.3, -Hh * 1.6, W * 2.6, Hh * 3.2);
    if (!lineMode) { const pg = c.createRadialGradient(-W * .95, Hh * .2, 0, -W * .95, Hh * .2, W * .4); pg.addColorStop(0, 'rgba(255,150,160,.45)'); pg.addColorStop(1, 'rgba(255,150,160,0)'); c.fillStyle = pg; c.fillRect(-W * 1.3, -Hh, W * 1.2, Hh * 2); }
    // iris
    const ir = Hh * (ex === 'shock' ? .98 : 1.1), irx = ir * .88, ix = lookX * W * .3 + W * .02, iy = lookY * Hh * .3 + Hh * .06;
    const dark = mix(iris, '#03080f', .72), mid = iris, sat = mix(iris, (() => { const h = String(iris).replace('#', ''), v = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) || 0), l = .299 * v[0] + .587 * v[1] + .114 * v[2]; return l > 120 ? '#12e0e8' : '#c98a4a'; })(), .3), light = lite(mix(iris, '#ffffff', .25));
    c.save(); c.translate(ix, iy); c.beginPath(); c.ellipse(0, 0, irx, ir, 0, 0, 7); c.clip();
    if (lineMode) { c.fillStyle = '#fff'; c.fillRect(-irx, -ir, irx * 2, ir * 2); }
    else {
      const g = c.createLinearGradient(0, -ir, 0, ir); g.addColorStop(0, dark); g.addColorStop(.2, mix(iris, dark, .55)); g.addColorStop(.42, mix(iris, dark, .15)); g.addColorStop(.62, sat); g.addColorStop(.85, mix(mid, light, .35)); g.addColorStop(1, light); c.fillStyle = g; c.fillRect(-irx, -ir, irx * 2, ir * 2);
      // radial fibres (light and dark)
      for (let k = 0; k < 36; k++) { const a = k / 36 * 6.283, r0 = ir * .34, r1 = ir * (.78 + .15 * ((k * 7) % 3) / 2); c.strokeStyle = k % 2 ? 'rgba(220,255,250,.2)' : 'rgba(0,15,30,.3)'; c.lineWidth = lw * .3; c.beginPath(); c.moveTo(Math.cos(a) * r0 * .88, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1 * .88, Math.sin(a) * r1); c.stroke(); }
      // bright bottom glow
      const gl = c.createRadialGradient(0, ir * .75, 0, 0, ir * .75, ir * .8); gl.addColorStop(0, 'rgba(240,255,252,.95)'); gl.addColorStop(.35, 'rgba(180,250,240,.55)'); gl.addColorStop(1, 'rgba(160,240,230,0)'); c.fillStyle = gl; c.fillRect(-irx, -ir, irx * 2, ir * 2);
      // dark top ring (shadow of the lid)
      const tg = c.createLinearGradient(0, -ir, 0, ir * .1); tg.addColorStop(0, 'rgba(2,8,20,.85)'); tg.addColorStop(.5, 'rgba(2,8,20,.35)'); tg.addColorStop(1, 'rgba(2,8,20,0)'); c.fillStyle = tg; c.fillRect(-irx, -ir, irx * 2, ir * 1.1);
      // darker rim all round
      const rg = c.createRadialGradient(0, 0, ir * .72, 0, 0, ir); rg.addColorStop(0, 'rgba(0,10,25,0)'); rg.addColorStop(1, 'rgba(0,10,25,.7)'); c.fillStyle = rg; c.fillRect(-irx, -ir, irx * 2, ir * 2);
    }
    c.beginPath(); c.ellipse(0, 0, irx * .98, ir * .98, 0, 0, 7); c.lineWidth = lw * 1.4; c.strokeStyle = lineMode ? ink : mix(iris, '#02060c', .8); c.stroke();
    const pr = ex === 'shock' ? .17 : .25; c.beginPath(); c.ellipse(0, ir * .02, irx * pr, ir * (pr + .1), 0, 0, 7); c.fillStyle = lineMode ? ink : '#03080f'; c.fill();
    if (!lineMode) {  }
    c.restore();
    // shadow cast by the upper lid across sclera
    if (!lineMode) { const sh = c.createLinearGradient(0, lidY, 0, lidY + Hh * 1.0); sh.addColorStop(0, 'rgba(40,25,80,.5)'); sh.addColorStop(.5, 'rgba(40,25,80,.15)'); sh.addColorStop(1, 'rgba(40,25,80,0)'); c.fillStyle = sh; c.fillRect(-W * 1.3, -Hh * 1.6, W * 2.6, Hh * 2.4); }
    if (!lineMode) { c.save(); c.translate(ix, iy); c.beginPath(); c.ellipse(0, 0, irx, ir, 0, 0, 7); c.clip();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-irx * .34, -ir * .42, irx * .21, ir * .2, -.4, 0, 7); c.fill();                       // main catchlight
      c.beginPath(); c.ellipse(irx * .36, ir * .46, irx * .12, ir * .1, 0, 0, 7); c.fill();                                                    // secondary
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(irx * .08, -ir * .3, ir * .05, 0, 7); c.fill();                          // small
      c.beginPath(); c.arc(irx * .66, ir * .08, ir * .04, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(-irx * .5, ir * .5, ir * .035, 0, 7); c.fill(); c.restore(); }
    if (ex === 'angry' || ex === 'sad') { const s = ex === 'angry' ? 1 : -1; c.save(); c.strokeStyle = ink; c.lineWidth = lw * 5; c.beginPath(); c.moveTo(-W * 1.3, -Hh * (.55 - .6 * s)); c.lineTo(W * 1.3, -Hh * (.55 + .5 * s)); c.stroke(); c.restore(); }
    c.restore();
    // lash line: thin at inner corner, heavy toward outer, plus a pronounced flick
    c.strokeStyle = ink; c.fillStyle = ink; c.lineCap = 'round';
    c.beginPath(); upper(); c.lineWidth = lw * 2.2; c.stroke();
    c.beginPath(); c.moveTo(iX, iY); c.bezierCurveTo(-W * .8, lidY * .98, W * .3, lidY * 1.08, oX, oY);
    c.bezierCurveTo(W * .35, lidY * 1.08 + Hh * .3, -W * .55, lidY * .98 + Hh * .1, iX + W * .06, iY + lw * .6); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(W * .78, lidY * .8); c.quadraticCurveTo(W * 1.05, lidY * .7, W * 1.28, -Hh * .5); c.quadraticCurveTo(W * 1.1, -Hh * .2, W * .95, lidY * .95); c.closePath(); c.fill();     // outer flick
    c.lineWidth = lw * 1.2; for (let k = 0; k < 3; k++) { const f = .4 + k * .2; c.beginPath(); c.moveTo(W * (.45 + k * .22), lidY * (1 - k * .16)); c.quadraticCurveTo(W * (.72 + k * .26), lidY * (1.02 - k * .2), W * (.95 + k * .33), lidY * (.45 - k * .06) - Hh * (.2 + k * .06)); c.stroke(); }  // upper lashes
    c.beginPath(); c.moveTo(iX, iY); c.lineTo(iX - W * .12, iY + Hh * .1); c.lineWidth = lw * 1.3; c.stroke();     // inner corner tick
    // lower lash line (clean, tapered) with two tiny outer lashes
    c.globalAlpha = .8; c.lineWidth = lw * .7; c.beginPath(); c.moveTo(oX, oY); lowerTo(); c.stroke(); c.globalAlpha = 1;
    c.lineWidth = lw * .7; c.beginPath(); c.moveTo(W * .86, botY * .5); c.lineTo(W * 1.08, botY * .52); c.moveTo(W * .7, botY * .68); c.lineTo(W * .9, botY * .74); c.stroke();
    // double eyelid crease
    c.globalAlpha = .6; c.lineWidth = lw * .65; c.beginPath(); c.moveTo(-W * .8, lidY * .7 - Hh * .14); c.bezierCurveTo(-W * .4, lidY * 1.2 - Hh * .2, W * .35, lidY * 1.28 - Hh * .22, W * 1.0, lidY * .5 - Hh * .12); c.stroke();
    c.globalAlpha = .32; c.lineWidth = lw * .5; c.beginPath(); c.moveTo(-W * .6, lidY * .62 - Hh * .3); c.bezierCurveTo(-W * .25, lidY * 1.2 - Hh * .3, W * .35, lidY * 1.28 - Hh * .32, W * .9, lidY * .5 - Hh * .22); c.stroke(); c.globalAlpha = 1;
    c.restore();
  };
  // A.drawBrow(c, x, y, w, opts): w = half length. opts: side, color, expr, lw, up, thick, t
  // Tapered anime brow: soft base shape (thick at the nose, fine tail) + hair-like strokes, darker root tone, slight gradient.
  A.drawBrow = function (c, x, y, w, opts) {
    const o = opts || {}, ex = o.expr || 'neutral', dir = o.side === 'L' ? -1 : 1, th = o.thick || o.lw || w * .14, col = o.color || '#6a4630', T = o.t;
    // per-expression: s = slant (outer end higher when >0, in units of w), arch = arch height, lift = whole-brow raise, tk = thickness mult, bend = inner-end drop shape
    const P = { neutral: { s: .06, arch: .3, lift: 0, tk: 1 }, angry: { s: 1.2, arch: .08, lift: -.3, tk: 1.2 }, sad: { s: -.8, arch: .2, lift: .05, tk: .95 },
      shock: { s: -.04, arch: .42, lift: .6, tk: .85 }, happy: { s: -.1, arch: .45, lift: .3, tk: .85 } };
    const p = P[ex] || P.neutral;
    let lift = p.lift * w, s = p.s;
    if (T != null) { lift += Math.sin(T * 1.7 + (dir > 0 ? 0 : .6)) * w * .05; if (ex === 'angry') s += Math.sin(T * 2.3) * .02; }
    const sy = o.up ? 1 : -1, N = 22, mixc = (a, b, k) => { const h = v => [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)); if (!/^#[0-9a-f]{6}$/i.test(a)) return a; const A1 = h(a), B1 = h(b); return '#' + A1.map((v, i) => Math.round(v + (B1[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
    const dark = mixc(col, '#1a0e08', .3), soft = mixc(col, '#c9a98a', .25), tipc = mixc(col, '#d8c0a8', .35);
    // centre line in visual coords (u outward, v up); inner end low, arch peaks ~60%
    const cl = tt => { const u = -w + 2 * w * tt; const arch = Math.sin(Math.PI * Math.pow(tt, .85)) * w * p.arch; const slant = (tt - .5) * 2 * w * p.s * .5; const tail = tt > .75 ? -(tt - .75) * (tt - .75) * w * 2.2 : 0; return [u, arch + slant + tail + lift]; };
    const wd = tt => th * p.tk * (tt < .14 ? .55 + tt * 3.2 : 1) * Math.pow(1 - tt, .9) * 2.3 + th * .06; // half-thickness profile
    const pts = [], nrm = [];
    for (let i = 0; i <= N; i++) { const tt = i / N, a = cl(tt), b = cl(Math.min(1, tt + .02)), a0 = cl(Math.max(0, tt - .02)), dx = b[0] - a0[0], dy = b[1] - a0[1], L = Math.hypot(dx, dy) || 1; pts.push(a); nrm.push([-dy / L, dx / L]); }
    c.save(); c.translate(x, y); c.scale(dir, sy); c.lineCap = c.lineJoin = 'round';
    // base soft shape with gradient (denser at the nose end, fading toward the tail)
    c.beginPath();
    for (let i = 0; i <= N; i++) { const tt = i / N, q = pts[i], n = nrm[i], h = wd(tt) * (1 + .2 * (1 - tt)); const px = q[0] + n[0] * h, py = q[1] + n[1] * h; i ? c.lineTo(px, py) : c.moveTo(px, py); }
    for (let i = N; i >= 0; i--) { const tt = i / N, q = pts[i], n = nrm[i], h = wd(tt) * .8; c.lineTo(q[0] - n[0] * h, q[1] - n[1] * h); }
    c.closePath();
    const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, soft); g.addColorStop(.12, col); g.addColorStop(.45, dark); g.addColorStop(.8, col); g.addColorStop(1, tipc);
    c.globalAlpha = .97; c.fillStyle = g; c.fill(); c.globalAlpha = 1;
    // hair strokes: each starts on the lower side, sweeps along the brow direction rising slightly (like real hair growth)
    const M = 16; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < M; k++) {
      const t0 = rnd() * .72, len = .22 + rnd() * .3, off = (rnd() * 2 - 1) * .7, t1 = Math.min(1, t0 + len), bt = 1 - t0;
      const q0 = pts[Math.round(t0 * N)], n0 = nrm[Math.round(t0 * N)], h0 = wd(t0) * off, q1 = pts[Math.round(t1 * N)], n1 = nrm[Math.round(t1 * N)], h1 = wd(t1) * off * .6 + wd(t1) * .25;
      const x0 = q0[0] + n0[0] * h0, y0 = q0[1] + n0[1] * h0, x1 = q1[0] + n1[0] * h1, y1 = q1[1] + n1[1] * h1, qm = pts[Math.round((t0 + t1) / 2 * N)], nm = nrm[Math.round((t0 + t1) / 2 * N)];
      const cx = qm[0] + nm[0] * (h0 + h1) * .6, cy = qm[1] + nm[1] * (h0 + h1) * .6 + w * .03;
      const gg = c.createLinearGradient(x0, y0, x1, y1); gg.addColorStop(0, col); gg.addColorStop(.55, col); gg.addColorStop(1, tipc);
      c.strokeStyle = gg; c.globalAlpha = .4 + .3 * bt; c.lineWidth = Math.max(th * .1, th * .4 * (.5 + bt * .8)); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
    }
    // darker core along the thick inner half for body, and a fine top-edge line giving the arch definition
    c.globalAlpha = .55; c.strokeStyle = dark; c.lineWidth = th * .55; c.beginPath();
    for (let i = 0; i <= Math.round(N * .55); i++) { const q = pts[i], n = nrm[i], h = wd(i / N) * .1; i ? c.lineTo(q[0] + n[0] * h, q[1] + n[1] * h) : c.moveTo(q[0] + n[0] * h, q[1] + n[1] * h); } c.stroke();
    c.globalAlpha = 1; c.restore();
  };

  // ---- Anime hair helpers (hair specialist). Coordinates: frontGirl space (fractions of body height, y up). ----
  function hairKit(c, o) {
    const hair = o.hair || '#c98558';
    const base = mix(hair, '#ffe2b4', .1);
    return { c, t: o.t || 0, style: o.hairStyle || 'long', base: base, sh: mix(hair, '#8a4a30', .38), deep: mix(hair, '#7a4228', .5), line: mix(hair, '#4a2616', .6), hi: mix(base, '#fff1cf', .62), hi2: mix(base, '#ffffff', .85), L: .0026, wave: o.hairStyle === 'wavy' ? 2.2 : 1, tip: o.tips || null };
  }
  // flowing wavy ribbon (quadratic spine + S-wave) from (x0,y0) to a pointed tip (x1,y1). w = max width, bow = sideways bulge, amp/ph = S-wave
  function hairLock(k, x0, y0, x1, y1, w, bow, o2) {
    o2 = o2 || {}; const c = k.c, N = 26, amp = o2.amp || 0, ph = o2.ph || 0, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    const cx = x0 + dx / 2 + nx * bow * 2, cy = y0 + dy / 2 + ny * bow * 2, Lp = [], Rp = [], Cp = [];
    for (let i = 0; i <= N; i++) { const s = i / N, u = 1 - s;
      let px = u * u * x0 + 2 * u * s * cx + s * s * x1, py = u * u * y0 + 2 * u * s * cy + s * s * y1;
      const wv = amp * Math.sin(s * 6.28 * (o2.fr || 1) + ph) * Math.min(1, s * 3) * (1 - s * .25); px += nx * wv; py += ny * wv;
      Cp.push([px, py]); }
    for (let i = 0; i <= N; i++) { const s = i / N, a = Cp[Math.max(0, i - 1)], b = Cp[Math.min(N, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1, mx = -ty / tl, my = tx / tl;
      const prof = (o2.root == null ? .78 : o2.root) + (1 - (o2.root == null ? .78 : o2.root)) * Math.sin(Math.min(1, s * 2.6) * 1.5708); const hw = w * .5 * prof * Math.pow(1 - s, o2.taper || .75) + (i === N ? 0 : .0006);
      Lp.push([Cp[i][0] + mx * hw, Cp[i][1] + my * hw]); Rp.push([Cp[i][0] - mx * hw, Cp[i][1] - my * hw]); }
    const path = () => { c.beginPath(); c.moveTo(Lp[0][0], Lp[0][1]); for (let i = 1; i <= N; i++) c.lineTo(Lp[i][0], Lp[i][1]); for (let i = N; i >= 0; i--) c.lineTo(Rp[i][0], Rp[i][1]); c.closePath(); };
    const base = o2.col || k.base; c.save(); path();
    const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, o2.dark || k.sh); g.addColorStop(.22, base); g.addColorStop(.62, base); g.addColorStop(1, k.tip ? mix(k.tip, k.sh, .15) : mix(base, k.sh, .45));
    c.fillStyle = g; c.fill(); c.save(); c.clip();
    // shadow along the right edge
    c.strokeStyle = k.sh; c.globalAlpha = .55; c.lineWidth = w * .3; c.beginPath(); for (let i = 0; i <= N; i++) { const p = Rp[i]; i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke();
    // crisp highlight band
    if (!o2.noHi) { const a = Math.round(N * .12), b = Math.round(N * (o2.hiEnd || .62)); c.globalAlpha = .9; c.strokeStyle = k.hi; c.lineWidth = w * .15; c.beginPath(); for (let i = a; i <= b; i++) { const p = Cp[i], q = Lp[i], f = .45; const X = p[0] + (q[0] - p[0]) * f, Y = p[1] + (q[1] - p[1]) * f; i > a ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); }
    // fine strand lines
    c.globalAlpha = .4; c.strokeStyle = k.line; c.lineWidth = k.L * .4; for (const f of [-.22, .12]) { c.beginPath(); for (let i = 2; i <= N - 2; i++) { const p = Cp[i], q = Lp[i], X = p[0] + (q[0] - p[0]) * f * 2, Y = p[1] + (q[1] - p[1]) * f * 2; i > 2 ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); }
    c.restore(); path(); c.lineWidth = k.L * .8; c.strokeStyle = k.line; c.stroke(); c.restore();
  }
  A.hairKit = hairKit; A.hairLock = hairLock;
  function hairTailPath() {}
  A.drawHairBack = function (c, o) {
    o = o || {}; const k = hairKit(c, o), t = k.t, st = k.style, sw = (a) => Math.sin(t * 2.2) * (a || .004);
    if (A.ext && A.ext.hairBack(c, o, k)) return;
    c.save(); c.lineJoin = c.lineCap = 'round';
    const skull = () => { c.beginPath(); c.ellipse(0, .93, .069, .078, 0, 0, 7); c.fillStyle = k.deep; c.fill(); c.lineWidth = k.L; c.strokeStyle = k.line; c.stroke(); };
    if (st === 'twintails') {
      skull();
      for (const sg of [-1, 1]) { const ph = sg * .7, sx = sg * .1, sy = .975, ex = sg * (.19 + Math.sin(t * 2 + ph) * .008), ey = .5 + .015 * Math.sin(t * 2.4 + ph);
        hairLock(k, sx, sy, ex, ey, .06, sg * .04, { amp: sg * .014, ph: sg, noHi: false });
        hairLock(k, sx, sy, ex - sg * .04, ey + .08, .04, sg * .03, { amp: -sg * .012, dark: k.sh, noHi: true });
        c.beginPath(); c.ellipse(sg * .1, .965, .011, .008, sg * .5, 0, 7); c.fillStyle = '#d23a4c'; c.fill(); c.lineWidth = k.L * .8; c.strokeStyle = k.line; c.stroke(); }
      c.restore(); return;
    }
    if (st === 'ponytail') {
      skull(); const ex = .1 + sw(.01), ey = .5;
      hairLock(k, .02, 1.0, ex, ey, .07, .05, { amp: .016 });
      hairLock(k, .03, .99, ex + .04, ey + .09, .04, .04, { amp: -.012, dark: k.sh, noHi: true });
      hairLock(k, -.005, .99, ex - .04, ey + .06, .035, .03, { amp: .01, noHi: true });
      c.restore(); return;
    }
    if (st === 'short bob') {
      skull(); const n = 7;
      for (let i = 0; i < n; i++) { const f = (i - 3) / 3; hairLock(k, f * .055, .95, f * .105 + sw(.003), .8 - (i % 3) * .012, .045, f * .02, { amp: f * .004, noHi: i % 2, dark: k.sh }); }
      c.restore(); return;
    }
    // long: slim mass behind the shoulders, wavy S-curves falling past the waist, tapering tips
    skull();
    const n = 9, order = [...Array(n).keys()].sort((a, b) => Math.abs(b - 4) - Math.abs(a - 4));
    order.forEach(i => { const f = (i - 4) / 4, af = Math.abs(f), tipY = .46 + ((i * 37) % 7) * .016 + af * .05;
      hairLock(k, f * .06, .96 - af * .02, f * .105 + Math.sin(t * 2 + i) * .004, tipY, .05 - af * .006, -f * .012, { amp: (i % 2 ? 1 : -1) * (.012 + af * .004) * k.wave, ph: i * .9, fr: 1.15 * (k.wave > 1 ? 1.5 : 1), noHi: i % 3 === 1, dark: af > .6 ? k.sh : null, root: .9 }); });
    c.restore();
  };
  A.drawHairFront = function (c, o) {
    o = o || {}; const k = hairKit(c, o), t = k.t, st = A.ext ? A.ext.baseStyle(k.style) : k.style, L = k.L, sw = (a) => Math.sin(t * 2.2) * (a || .004);
    c.save(); c.lineJoin = c.lineCap = 'round';
    // crown cap hugging the skull (no bulge)
    const cap = () => { c.beginPath(); c.moveTo(-.066, .93); c.bezierCurveTo(-.068, .985, -.04, 1.012, 0, 1.012); c.bezierCurveTo(.04, 1.012, .068, .985, .066, .93); c.lineTo(.05, .955); c.lineTo(0, .975); c.lineTo(-.05, .955); c.closePath(); };
    cap(); const g = c.createLinearGradient(0, 1.012, 0, .93); g.addColorStop(0, k.base); g.addColorStop(1, k.sh); c.fillStyle = g; c.fill();
    c.save(); cap(); c.clip();
    // crisp cel highlight band across the crown, broken at the part
    c.strokeStyle = k.hi; c.globalAlpha = .95; c.lineWidth = .0085; c.lineCap = 'round'; for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(sg * .014, 1.0); c.bezierCurveTo(sg * .033, 1.0, sg * .047, .99, sg * .054, .97); c.stroke(); }
    c.strokeStyle = k.hi2; c.globalAlpha = .7; c.lineWidth = .0025; for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(sg * .02, .993); c.bezierCurveTo(sg * .038, .994, sg * .05, .985, sg * .056, .968); c.stroke(); }
    c.globalAlpha = .45; c.strokeStyle = k.line; c.lineWidth = L * .4; for (let i = 1; i < 6; i++) for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(sg * .003, 1.01); c.quadraticCurveTo(sg * (.014 + i * .007), 1.0 - i * .003, sg * (.025 + i * .0075), .955 - i * .002); c.stroke(); }
    c.restore(); cap(); c.lineWidth = L; c.strokeStyle = k.line; c.stroke();
    for (const sg of [-1, 1]) {
      // bangs: swept outward from the centre part, ending above the eyes
      hairLock(k, sg * .012, 1.0, sg * .064, .952 + sw(.002), .042, sg * .003, { dark: k.sh, root: .5, hiEnd: .7 });
      hairLock(k, sg * .014, 1.0, sg * .04, .962, .03, sg * .002, { noHi: true, root: .5 });
      hairLock(k, sg * .024, 1.003, sg * .067, .946, .026, sg * .003, { root: .5, noHi: true });
      // face-framing thin strand
      hairLock(k, sg * .064, .975, sg * (.068 + sw(.002)), .88, .011, sg * .006, { noHi: true, root: .25 });
    }
    // side locks hanging beside the face
    if (st === 'twintails' || st === 'ponytail') {
      for (const sg of [-1, 1]) hairLock(k, sg * .066, .975, sg * (.085 + sw(.003)), .7, .02, sg * .01, { amp: sg * .005 });
    } else if (st === 'short bob') {
      for (const sg of [-1, 1]) hairLock(k, sg * .066, .975, sg * (.078 + sw(.002)), .8, .03, sg * .01);
    } else {
      for (const sg of [-1, 1]) {
        hairLock(k, sg * .066, .975, sg * (.086 + sw(.004)), .6, .03, sg * .012, { amp: -sg * .007, ph: 0, root: .25 });
        hairLock(k, sg * .07, .96, sg * (.108 + sw(.005)), .56, .02, sg * .01, { amp: sg * .006, ph: 2, noHi: true, dark: k.sh, root: .25 });
        hairLock(k, sg * .064, .96, sg * (.074 + sw(.003)), .68, .013, -sg * .004, { amp: sg * .004, noHi: true });
      }
    }
    // flyaway strands
    c.strokeStyle = k.hi; c.lineCap = 'round'; c.lineWidth = L * .4; c.globalAlpha = .7;
    [[-.01, 1.012, -.035, 1.03, -.058, 1.02], [.02, 1.012, .045, 1.028, .062, 1.016]].forEach(f => { c.beginPath(); c.moveTo(f[0], f[1]); c.quadraticCurveTo(f[2], f[3], f[4], f[5]); c.stroke(); });
    c.restore();
  };


  // =====================================================================================================
  // FACE PART SLOTS. Each part lives in its own function so specialists can work in parallel without conflicts.
  // Coordinates: frontGirl space (fractions of body height, y UP, origin on the ground at the body centre);
  // the face spans x -0.064..0.064, chin y~0.86, hairline y~0.97; the eyes sit at y~0.904 (x +-0.0285), brows y~0.929.
  // The whole head is drawn inside a 1.2x scale about the neck, so just draw in those coordinates.
  // =====================================================================================================

  // ---- SLOT face: head/face shape, jaw, cheeks, skin shading ----
  A.drawFaceBase = function (c, o) {
    const sk = o.skin, sh = o.skinSh, ink = o.ink;
    const shp = () => { c.beginPath(); c.moveTo(0, .986);
      c.bezierCurveTo(.036, .986, .062, .968, .0635, .936);   // forehead -> temple
      c.bezierCurveTo(.0655, .912, .063, .894, .054, .879);   // soft cheek
      c.bezierCurveTo(.047, .870, .027, .8605, .0105, .8575);  // jaw to small pointed chin
      c.quadraticCurveTo(0, .8548, -.0105, .8575);
      c.bezierCurveTo(-.027, .8605, -.047, .870, -.054, .879);
      c.bezierCurveTo(-.063, .894, -.0655, .912, -.0635, .936);
      c.bezierCurveTo(-.062, .968, -.036, .986, 0, .986); c.closePath(); };
    c.save(); c.lineJoin = c.lineCap = 'round';
    // ears (behind face)
    for (const sg of [-1, 1]) { c.save(); c.scale(sg, 1); c.beginPath(); c.moveTo(.0615, .915); c.bezierCurveTo(.071, .917, .0725, .905, .066, .894); c.bezierCurveTo(.0635, .89, .061, .889, .059, .89); c.closePath();
      c.fillStyle = sk; c.fill(); c.lineWidth = .0014; c.strokeStyle = ink; c.stroke();
      c.beginPath(); c.moveTo(.0655, .91); c.quadraticCurveTo(.0685, .904, .0655, .898); c.strokeStyle = 'rgba(200,120,110,.55)'; c.lineWidth = .0010; c.stroke(); c.restore(); }
    // base
    shp(); c.fillStyle = sk; c.fill();
    c.save(); shp(); c.clip();
    // shadow under fringe (soft, then a crisp cel edge)
    let g = c.createLinearGradient(0, .972, 0, .925); g.addColorStop(0, 'rgba(150,90,80,.34)'); g.addColorStop(1, 'rgba(150,90,80,0)');
    c.fillStyle = g; c.fillRect(-.07, .92, .14, .07);
    c.beginPath(); c.moveTo(-.07, .958); c.bezierCurveTo(-.03, .943, -.012, .952, 0, .949); c.bezierCurveTo(.012, .952, .03, .943, .07, .958); c.lineTo(.07, .99); c.lineTo(-.07, .99); c.closePath(); c.fillStyle = 'rgba(190,120,105,.16)'; c.fill();
    // cel shadow along jaw / neck side (crisp edge, warm)
    c.beginPath(); c.moveTo(-.07, .889); c.bezierCurveTo(-.05, .884, -.03, .872, -.008, .869); c.quadraticCurveTo(0, .8685, .008, .869); c.bezierCurveTo(.03, .872, .05, .884, .07, .889); c.lineTo(.07, .85); c.lineTo(-.07, .85); c.closePath();
    c.fillStyle = 'rgba(215,140,120,.30)'; c.fill();
    // left-side cel shadow (light from upper right)
    c.beginPath(); c.moveTo(-.0645, .93); c.bezierCurveTo(-.0605, .915, -.0585, .895, -.047, .876); c.lineTo(-.07, .86); c.lineTo(-.07, .93); c.closePath(); c.fillStyle = 'rgba(215,140,120,.28)'; c.fill();
    // blush
    for (const sg of [-1, 1]) { c.save(); c.translate(sg * .042, .8935); c.scale(1, .55); const rg = c.createRadialGradient(0, 0, 0, 0, 0, .017); rg.addColorStop(0, 'rgba(244,120,130,.38)'); rg.addColorStop(.6, 'rgba(244,130,140,.25)'); rg.addColorStop(1, 'rgba(244,130,140,0)'); c.fillStyle = rg; c.beginPath(); c.arc(0, 0, .017, 0, 7); c.fill(); c.restore();
      c.strokeStyle = 'rgba(235,100,115,.4)'; c.lineWidth = .0007; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(sg * (.0335 + i * .0045), .8865); c.lineTo(sg * (.0355 + i * .0045), .8925); c.stroke(); } }
    // rim light on the lit (right) cheek/jaw edge
    c.restore();
    c.beginPath(); c.moveTo(.0605, .93); c.bezierCurveTo(.0625, .912, .0605, .896, .0525, .882); c.lineWidth = .0012; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke();
    // outline with varying weight: thin on top, heavier at jaw/chin
    const seg = (pts, w) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.bezierCurveTo(...pts[i]); c.lineWidth = w; c.strokeStyle = ink; c.stroke(); };
    for (const sg of [-1, 1]) { c.save(); c.scale(sg, 1);
      seg([[0, .986], [.036, .986, .062, .968, .0635, .936]], .0017);
      seg([[.0635, .936], [.0655, .912, .063, .894, .054, .879]], .0021);
      seg([[.054, .879], [.047, .870, .027, .8605, .0105, .8575]], .0027);
      c.beginPath(); c.moveTo(.0105, .8575); c.quadraticCurveTo(0, .8548, 0, .8548); c.lineWidth = .0027; c.stroke(); c.restore(); }
    c.restore();
  };


  // ---- SLOT nose ----
  A.drawNose = function (c, o) {
    const ang = o.expr === 'angry', sc = ang ? 1 : 0, sh = o.skinSh || 'rgba(150,80,80,1)';
    c.save(); c.lineCap = c.lineJoin = 'round';
    // soft shadow wedge on the right of the tip
    const g = c.createLinearGradient(.002, .894, .009, .886); g.addColorStop(0, 'rgba(176,100,96,.0)'); g.addColorStop(1, 'rgba(176,100,96,.34)');
    c.beginPath(); c.moveTo(.0025, .8945); c.quadraticCurveTo(.0082, .8925, .0078, .8885); c.quadraticCurveTo(.0045, .8878 - sc * .0004, .0, .8882); c.quadraticCurveTo(.004, .8905, .0025, .8945); c.closePath(); c.fillStyle = g; c.fill();
    // short curved bridge/tip line (very faint)
    c.strokeStyle = 'rgba(165,95,90,.4)'; c.lineWidth = .0007;
    c.beginPath(); c.moveTo(-.0038, .8884); c.quadraticCurveTo(-.0030, .8897, -.0006, .8893 + sc * .0003); c.stroke();
    // nostril hints
    c.fillStyle = 'rgba(150,76,76,.3)';
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * (.0046 - sc * .0004), .8882 - sc * .0003, .0010, .00055, s * .35, 0, 7); c.fill(); }
    // highlight dot
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-.0012, .8913, .0013, .0009, -.4, 0, 7); c.fill();
    // angry scrunch: tiny bridge wrinkles
    if (ang) { c.strokeStyle = 'rgba(160,88,84,.35)'; c.lineWidth = .0008; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * .0035, .8985); c.quadraticCurveTo(s * .0022, .8972, s * .0036, .8960); c.stroke(); } }
    c.restore();
  };


  // ---- SLOT mouth (o.expr: neutral|happy|angry|sad|shock; o.t seconds for optional talking animation) ----
  A.drawMouth = function (c, o) {
    if (o.skip) return;
    const ink = o.ink || '#17121a', ex = o.expr || 'neutral', LIP = '#e0707a', LIPD = '#b8454f', IN = '#6e1f2e', TON = '#e98a90', Y = .8755;
    const skinD = 'rgba(190,110,110,.35)';
    c.save(); c.lineCap = c.lineJoin = 'round';
    const line = (col, w, f) => { c.strokeStyle = col; c.lineWidth = w; f(); c.stroke(); };
    const hi = (x, y, rx) => { c.beginPath(); c.ellipse(x, y, rx, rx * .45, 0, 0, 7); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(); };
    const dot = (x, y, rx, ry, col) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = col; c.fill(); };
    const cheek = (x, y, dir) => { c.beginPath(); c.moveTo(x, y + .0025); c.quadraticCurveTo(x + dir * .0028, y + .0002, x + dir * .0016, y - .0028); c.strokeStyle = 'rgba(120,50,60,.7)'; c.lineWidth = .0011; c.stroke(); };
    // open mouth shape: w half width, h open depth, teeth, tongue
    const open = (w, h, teeth, tongue, curve) => {
      const top = Y + .0012;
      c.beginPath(); c.moveTo(-w, top + curve); c.quadraticCurveTo(0, top - .0012 + curve * .2, w, top + curve);
      c.bezierCurveTo(w * .8, top - h, -w * .8, top - h, -w, top + curve); c.closePath();
      c.save(); c.clip(); c.fillStyle = IN; c.fillRect(-w, top - h - .002, 2 * w, h + .004);
      if (tongue) { c.beginPath(); c.ellipse(0, top - h * .95, w * .6, h * .5, 0, 0, 7); c.fillStyle = TON; c.fill(); c.beginPath(); c.moveTo(0, top - h * .55); c.lineTo(0, top - h * .95); c.strokeStyle = 'rgba(160,60,75,.6)'; c.lineWidth = .0005; c.stroke(); }
      if (teeth) { c.fillStyle = '#fffaf4'; c.beginPath(); c.moveTo(-w, top + curve - .0004); c.quadraticCurveTo(0, top - .0012 + curve * .2 - .0004, w, top + curve - .0004); c.lineTo(w, top - teeth); c.quadraticCurveTo(0, top - teeth - .0004, -w, top - teeth); c.fill(); }
      c.restore();
      c.beginPath(); c.moveTo(-w, top + curve); c.quadraticCurveTo(0, top - .0012 + curve * .2, w, top + curve); c.strokeStyle = ink; c.lineWidth = .0016; c.stroke();
      c.beginPath(); c.moveTo(-w, top + curve); c.bezierCurveTo(-w * .8, top - h, w * .8, top - h, w, top + curve); c.strokeStyle = LIPD; c.lineWidth = .0014; c.stroke();
    };
    const talkShapes = [[.0075, .0012, 0, 0], [.0085, .0042, .0013, 1], [.0058, .0058, 0, 1], [.0095, .0032, .0012, 1]];
    if (o.talk) {
      const t = (o.t || 0) * 9, i = Math.floor(t) % 4, j = (i + 1) % 4, f = t - Math.floor(t), s = f * f * (3 - 2 * f);
      const a = talkShapes[i], b = talkShapes[j], m = (k) => a[k] + (b[k] - a[k]) * s;
      const w = m(0), h = m(1);
      if (h < .0018) { line(LIPD, .002, () => { c.beginPath(); c.moveTo(-w, Y + .0004); c.quadraticCurveTo(0, Y - .0008, w, Y + .0004); }); }
      else open(w, h, (a[2] + (b[2] - a[2]) * s), h > .004, 0);
      dot(0, Y - h - .0021, .0035, .0007, 'rgba(190,90,100,.35)');
      c.restore(); return;
    }
    if (ex === 'happy') {
      open(.0098, .0070, .0022, true, .0013);
      cheek(-.0106, Y + .0014, -1); cheek(.0106, Y + .0014, 1);
    } else if (ex === 'shock') {
      c.beginPath(); c.ellipse(0, Y - .0012, .0055, .0075, 0, 0, 7); c.fillStyle = IN; c.fill();
      c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-.007, Y + .0, .014, .01); dot(0, Y - .0062, .0035, .0016, TON); c.restore();
      c.beginPath(); c.ellipse(0, Y - .0012, .0055, .0075, 0, 0, 7); c.strokeStyle = LIPD; c.lineWidth = .0018; c.stroke();
      c.beginPath(); c.ellipse(0, Y - .0012, .0063, .0083, 0, .15, Math.PI - .15); c.strokeStyle = skinD; c.lineWidth = .0008; c.stroke();
      hi(.002, Y + .0055, .0013);
    } else if (ex === 'angry') {
      // tight downturned grit with teeth
      c.beginPath(); c.moveTo(-.0125, Y - .0008); c.quadraticCurveTo(0, Y + .0034, .0125, Y - .0008); c.quadraticCurveTo(0, Y - .0022, -.0125, Y - .0008);
      c.save(); c.clip(); c.fillStyle = '#fffaf4'; c.fillRect(-.014, Y - .004, .028, .008); c.restore();
      line(ink, .0014, () => { c.beginPath(); c.moveTo(-.0125, Y - .0008); c.quadraticCurveTo(0, Y + .0034, .0125, Y - .0008); });
      line(ink, .0011, () => { c.beginPath(); c.moveTo(-.0125, Y - .0008); c.quadraticCurveTo(0, Y - .0022, .0125, Y - .0008); });
      for (let k = -2; k <= 2; k++) line('rgba(110,60,60,.55)', .0006, () => { c.beginPath(); c.moveTo(k * .0045, Y - .0004 + .0013 * (1 - Math.abs(k) * .25)); c.lineTo(k * .0045, Y + .0017 - Math.abs(k) * .0005); });
      line(LIPD, .001, () => { c.beginPath(); c.moveTo(-.0125, Y - .0008); c.lineTo(-.0138, Y + .0006); }); line(LIPD, .001, () => { c.beginPath(); c.moveTo(.0125, Y - .0008); c.lineTo(.0138, Y + .0006); });
    } else if (ex === 'sad') {
      line(LIPD, .002, () => { c.beginPath(); c.moveTo(-.0085, Y - .0014); c.quadraticCurveTo(0, Y + .0034, .0085, Y - .0014); });
      line('rgba(255,170,170,.35)', .0008, () => { c.beginPath(); c.moveTo(-.005, Y + .0007); c.quadraticCurveTo(0, Y + .0016, .005, Y + .0007); });
      line(LIPD, .0008, () => { c.beginPath(); c.moveTo(-.0085, Y - .0014); c.lineTo(-.0092, Y - .0022); }); line(LIPD, .0008, () => { c.beginPath(); c.moveTo(.0085, Y - .0014); c.lineTo(.0092, Y - .0022); });
      dot(0, Y - .0043, .003, .0005, skinD); // lip dimple under mouth
      dot(0, Y - .0052, .0008, .0004, 'rgba(190,90,100,.4)');
    } else if (ex === 'smirk') {
      line(LIPD, .002, () => { c.beginPath(); c.moveTo(-.0095, Y - .0002); c.quadraticCurveTo(.002, Y - .0004, .0112, Y + .0016); });
      cheek(.0118, Y + .0014, 1);
      line('rgba(255,170,170,.55)', .0009, () => { c.beginPath(); c.moveTo(-.002, Y - .0016); c.quadraticCurveTo(.003, Y - .0016, .0075, Y - .0008); });
      hi(.001, Y - .0014, .0012);
    } else {
      // neutral: small soft closed line + lower-lip shadow dot
      line(LIPD, .0018, () => { c.beginPath(); c.moveTo(-.0085, Y + .0004); c.quadraticCurveTo(-.003, Y + .0012, 0, Y + .0002); c.quadraticCurveTo(.003, Y + .0012, .0085, Y + .0004); });
      line(LIP, .0014, () => { c.beginPath(); c.moveTo(-.0045, Y - .0013); c.quadraticCurveTo(0, Y - .0021, .0045, Y - .0013); });
      dot(0, Y - .0034, .0035, .0006, skinD); hi(.0008, Y - .0014, .0011);
    }
    c.restore();
  };


  // ---- body movement for the front-facing girl: returns limb transforms for move name at time t ----
  A.girlPose = function (move, t) {
    const T = Math.PI * 2, z = { abd: 0, fwd: 0, ext: 1 }, P = { bob: 0, sway: 0, lean: 0, aL: Object.assign({}, z), aR: Object.assign({}, z), lL: { abd: 0, lift: 0 }, lR: { abd: 0, lift: 0 } };
    if (move === 'walk' || move === 'run') { const r = move === 'run', ph = t * T / (r ? .62 : 1.1), s = Math.sin(ph), lf = r ? .3 : .13;
      P.lR.lift = Math.max(0, s) * lf; P.lL.lift = Math.max(0, -s) * lf; P.lR.abd = Math.max(0, s) * .06; P.lL.abd = -Math.max(0, -s) * .06;
      P.aR.fwd = -s * (r ? 1 : .55); P.aL.fwd = s * (r ? 1 : .55); P.aR.ef = r ? 1 : .35; P.aL.ef = r ? 1 : .35; P.lR.kf = Math.max(0, s) * (r ? .9 : .5); P.lL.kf = Math.max(0, -s) * (r ? .9 : .5); P.aR.abd = P.aL.abd = r ? .55 : .08;
      P.bob = Math.abs(s) * (r ? .018 : .007); P.sway = s * (r ? .006 : .004); P.lean = r ? .05 : .0; }
    else if (move === 'jump') { const u = (t % 1.8) / 1.8, air = u > .2 && u < .8, a = air ? (u - .2) / .6 : 0, h = Math.sin(a * Math.PI);
      P.bob = u < .2 ? -Math.sin(u / .2 * Math.PI) * .035 : u >= .8 ? -Math.sin((u - .8) / .2 * Math.PI) * .03 : h * .09;
      const tuck = air ? Math.min(1, h * 2.2) * .28 : (u < .2 ? Math.sin(u / .2 * Math.PI) * .12 : 0); P.lL.lift = P.lR.lift = tuck; P.lL.abd = -tuck * .25; P.lR.abd = tuck * .25;
      const up = air ? Math.min(1, h * 2.5) * 2.5 : (u < .2 ? -Math.sin(u / .2 * Math.PI) * .4 : 0); P.aL.abd = P.aR.abd = up; P.lL.kb = tuck * 1.5; P.lR.kb = -tuck * 1.5; P.lL.kf = P.lR.kf = tuck * 2; }
    else if (move === 'wave') { P.aR.abd = 2.3; P.aR.eb = Math.sin(t * 9) * .6; P.bob = Math.sin(t * 2) * .002; P.sway = Math.sin(t * 2) * .002; }
    else if (move === 'punch') { const u = (t % 1.2) / 1.2, k = u < .25 ? u / .25 : u < .45 ? 1 : Math.max(0, 1 - (u - .45) / .3), wind = u < .25 ? Math.sin(u / .25 * Math.PI) * .5 : 0;
      P.aR.fwd = k * 1.1; P.aR.ext = 1 + k * .35; P.aR.ef = (1 - k) * 1.2 + wind * 1.0; P.aR.abd = -.15 * k - wind * .5; P.aL.abd = .35 * k; P.lean = k * .05; P.bob = -k * .008; P.sway = k * .012; }
    else if (move === 'block') { const k = Math.min(1, t / .25); P.aL.abd = P.aR.abd = 2.5 * k; P.aL.eb = P.aR.eb = 1.9 * k; P.lL.abd = -.08 * k; P.lR.abd = .08 * k; P.bob = -.012 * k; }
    else if (move === 'hit') { const k = Math.max(0, 1 - t / .7); P.sway = -.03 * k * Math.cos(t * 18); P.lean = -.12 * k; P.aL.abd = P.aR.abd = 1.0 * k; P.bob = -.012 * k; }
    else if (move === 'fall' || move === 'getup') { const u0 = Math.min(1, t / 1.3), u = move === 'getup' ? 1 - u0 : u0, e = u * u * (3 - 2 * u); P.rot = e * (Math.PI / 2 - .1); P.aL.abd = P.aR.abd = 2.0 * (1 - e) + .4; P.lL.kf = P.lR.kf = .3 * (1 - e); }
    else if (move === 'idle' || move === 'stand') { P.bob = Math.sin(t * 2.2) * .0025; }
    return P;
  };

  // ---- side-view girl (faces right), jointed: thighs/shins/arms driven by angles. Coordinates as frontGirl (body height = 1, y up). ----
  // angle convention: from straight down, positive = swings forward (toward +x)
  A.sidePose = function (move, t) {
    const T = Math.PI * 2, P = { bob: 0, lean: 0, hip: [0, 0], knee: [0, 0], sh: [0, 0], el: [.12, .12], air: 0, hair: 0 };
    const gait = (r) => { const ph = t * T / (r ? .6 : 1.05), A1 = r ? .85 : .42, K1 = r ? 1.7 : .8;
      [0, 1].forEach(i => { const p = ph + i * Math.PI, sn = Math.sin(p); P.hip[i] = sn * A1; P.knee[i] = Math.max(0, Math.cos(p)) * K1 + (r ? .15 : .04); P.sh[i] = -sn * (r ? 1.0 : .5); P.el[i] = r ? 1.5 : .35 + Math.max(0, sn) * .3; });
      P.bob = Math.abs(Math.cos(ph)) * (r ? .02 : .008); P.lean = r ? .14 : .02; P.hair = Math.sin(ph) * .3; };
    if (move === 'walk') gait(false); else if (move === 'run') gait(true);
    else if (move === 'punch' || move === 'kick') { const u = (t % 1.3) / 1.3, k = u < .3 ? u / .3 : u < .5 ? 1 : Math.max(0, 1 - (u - .5) / .35), w = u < .3 ? Math.sin(u / .3 * Math.PI) : 0;
      P.hip = [.5, -.4]; P.knee = [.3, .35]; P.lean = .06;
      if (move === 'punch') { P.sh[0] = 1.45 * k - .6 * w; P.el[0] = 2.1 * (1 - k) + .1; P.sh[1] = -.2 + .9 * (1 - k); P.el[1] = 1.9; P.lean = .1 * k; P.hip = [.45, -.45]; }
      else { P.hip[0] = -.5 * w + 1.5 * k + (1 - k) * .1; P.knee[0] = 1.2 * w * (1 - k) + .05; P.hip[1] = -.1; P.knee[1] = .15; P.sh[0] = -.6 * k; P.sh[1] = .9 * k; P.el[0] = P.el[1] = 1.5; P.lean = -.12 * k; P.bob = 0; } }
    else if (move === 'jump') { const u = (t % 1.8) / 1.8, air = u > .2 && u < .8, a = air ? (u - .2) / .6 : 0, h = Math.sin(a * Math.PI), cr = u < .2 ? Math.sin(u / .2 * Math.PI) : u >= .8 ? Math.sin((u - .8) / .2 * Math.PI) * .8 : 0;
      P.bob = u < .2 || u >= .8 ? -cr * .05 : h * .09; const tk = air ? Math.min(1, h * 2.2) : 0; P.hip = [.3 + tk * .9 + cr * .6, .1 + tk * .5 + cr * .5]; P.knee = [.2 + tk * 1.3 + cr * 1.1, .3 + tk * 1.1 + cr * 1.1]; P.sh = [tk * 1.5 - cr * .6, tk * 1.6 - cr * .6]; P.el = [.4, .4]; P.lean = cr * .1; }
    else if (move === 'block') { const k = Math.min(1, t / .25); P.sh = [1.6 * k, 1.5 * k]; P.el = [.12 + 2.3 * k, .12 + 2.1 * k]; P.hip = [.32 * k, -.3 * k]; P.knee = [.35 * k, .3 * k]; P.lean = -.05 * k; P.bob = -.012 * k + Math.sin(t * 14) * .002 * k; }
    else if (move === 'hit') { const k = Math.max(0, 1 - t / .7), w = Math.sin(Math.min(t, .7) / .7 * Math.PI); P.lean = -.28 * k; P.sh = [-1.0 * k, -.6 * k]; P.el = [.12 + .5 * k, .12 + .4 * k]; P.hip = [.25 * k, -.1 * k]; P.knee = [.3 * k, .2 * k]; P.bob = -.01 * w; P.hair = -.9 * k; }
    else if (move === 'fall' || move === 'getup') { const u0 = Math.min(1, t / 1.3), u = move === 'getup' ? 1 - u0 : u0, e = u * u * (3 - 2 * u), land = u0 > .62 && u0 < .9 ? Math.sin((u0 - .62) / .28 * Math.PI) * .012 : 0;
      P.rot = e * (Math.PI / 2 - .12); P.sh = [2.1 * (1 - e) + .3 * e, 1.9 * (1 - e) + .2 * e]; P.el = [.4, .3]; P.hip = [.4 * (1 - e), .15]; P.knee = [.3 * (1 - e) + .1, .3 * (1 - e)]; P.bob = land; P.hair = -.4 * (1 - e); }
    else { P.bob = Math.sin(t * 2.2) * .0025; P.hair = Math.sin(t * 1.5) * .05; }
    return P;
  };
  // ---- profile head (faces +x), local units = body height, head centre at 0,0 (crown +.085, chin -.07) ----
  A.drawSideHead = function (c, o) {
    const { skin, skinSh, ink, hair, hairSh, hairDk, hairHi, eye, L } = o, ex = o.ex || 'neutral', tt = o.tt || 0, sw = (o.sw || 0) * .02;
    const bez = (pts) => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.bezierCurveTo(...pts[i]); };
    const outline = () => { c.beginPath();
      bez([[-.036, -.056], [-.012, -.07, .018, -.074, .036, -.066], [.048, -.062, .054, -.058, .054, -.05],   // jaw to chin
           [.056, -.044, .05, -.04, .052, -.036], [.056, -.033, .06, -.034, .059, -.028],                       // chin dip, lower lip
           [.058, -.024, .056, -.024, .062, -.02], [.064, -.016, .06, -.012, .057, -.011],                      // upper lip, philtrum
           [.062, -.006, .076, -.004, .075, .002], [.074, .008, .06, .012, .056, .018],                          // nose tip, bridge
           [.058, .03, .06, .04, .052, .054], [.046, .07, .02, .086, -.006, .086],                              // brow, forehead, crown
           [-.04, .086, -.07, .06, -.07, .02], [-.07, -.02, -.058, -.044, -.036, -.056]]); c.closePath(); };
    outline(); c.fillStyle = o.skin; c.fill();
    c.save(); outline(); c.clip();
    c.fillStyle = 'rgba(0,0,0,.08)'; c.beginPath(); c.moveTo(-.07, -.07); c.lineTo(-.02, -.07); c.quadraticCurveTo(-.03, .0, -.01, .09); c.lineTo(-.08, .09); c.fill();                 // shade the back of the head
    c.fillStyle = 'rgba(0,0,0,.1)'; c.beginPath(); c.ellipse(.012, -.062, .05, .014, 0, 0, 7); c.fill();                                                                                  // under-jaw shadow
    const bg = c.createRadialGradient(.03, -.016, 0, .03, -.016, .022); bg.addColorStop(0, 'rgba(255,110,130,.5)'); bg.addColorStop(1, 'rgba(255,110,130,0)'); c.fillStyle = bg; c.fillRect(.0, -.04, .06, .05); // blush
    c.restore();
    c.lineWidth = L * 1.1; c.strokeStyle = ink; outline(); c.stroke();
    // ear
    c.beginPath(); c.moveTo(-.01, .012); c.bezierCurveTo(-.026, .02, -.028, -.012, -.014, -.024); c.bezierCurveTo(-.006, -.026, -.002, -.012, -.004, 0); c.closePath(); c.fillStyle = mix(o.skin, '#e89a86', .35); c.fill(); c.lineWidth = L * .9; c.stroke();
    c.beginPath(); c.moveTo(-.014, .006); c.quadraticCurveTo(-.019, -.004, -.012, -.012); c.lineWidth = L * .7; c.stroke();
    // eye (profile anime eye): big iris, heavy upper lash with wing flicking back
    const xe = o.xo && o.xo.exp && A.ext && A.ext.EXP[o.xo.exp], ex0 = .031, ey0 = .014; let bl = tt % 3 > 2.85 ? .1 : 1; if (xe) { if (xe.wink) bl = .1; else if (xe.lids) bl = Math.min(bl, 1 - xe.lids * .8); }
    if (ex === 'happy') { c.beginPath(); c.arc(ex0, ey0 - .002, .013, Math.PI * 1.08, Math.PI * 1.92); c.lineWidth = L * 2.4; c.stroke(); }
    else { const wide = ex === 'shock' ? 1.2 : 1; c.save(); c.translate(ex0, ey0); c.scale(1, bl);
      c.beginPath(); c.moveTo(-.008, .0); c.bezierCurveTo(-.006, .018 * wide, .018, .02 * wide, .024, .006); c.bezierCurveTo(.025, -.014, .012, -.024 * wide, -.002, -.018); c.bezierCurveTo(-.008, -.012, -.01, -.004, -.008, .0); c.closePath(); c.fillStyle = '#fff'; c.fill();
      c.save(); c.clip(); c.beginPath(); c.ellipse(.011, -.001, .0125, .0185 * wide, 0, 0, 7); const ig = c.createLinearGradient(0, .018, 0, -.018); ig.addColorStop(0, shade(eye, .4)); ig.addColorStop(.55, eye); ig.addColorStop(1, lite(eye)); c.fillStyle = ig; c.fill();
      c.beginPath(); c.ellipse(.0135, -.001, .0062, .0105 * wide, 0, 0, 7); c.fillStyle = '#0c1218'; c.fill(); c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(.017, .008, .0036, .0044, 0, 0, 7); c.fill(); c.beginPath(); c.arc(.008, -.009, .0022, 0, 7); c.fill(); c.restore();
      c.beginPath(); c.moveTo(-.012, -.002); c.bezierCurveTo(-.01, .02 * wide, .016, .026 * wide, .027, .006); c.lineWidth = L * 2.8; c.stroke();                 // thick upper lid
      c.beginPath(); c.moveTo(-.011, .004); c.quadraticCurveTo(-.024, .012, -.03, .026); c.quadraticCurveTo(-.02, .018, -.008, .014); c.closePath(); c.fillStyle = ink; c.fill();   // lash wing back-up
      c.beginPath(); c.moveTo(-.004, -.018); c.bezierCurveTo(.008, -.026 * wide, .02, -.02, .024, -.004); c.lineWidth = L * .8; c.stroke(); c.restore(); }
    // eyebrow
    { const a = ex === 'angry' ? -.012 : ex === 'sad' ? .008 : 0, l = ex === 'shock' ? .01 : 0; c.beginPath(); c.moveTo(.008, .047 + l + a * .5); c.quadraticCurveTo(.03, .056 + l, .052, .043 + l - a); c.lineWidth = L * 1.9; c.strokeStyle = hairDk; c.stroke(); }
    // nostril + mouth
    c.strokeStyle = ink; c.lineWidth = L * .8; c.beginPath(); c.moveTo(.064, -.007); c.quadraticCurveTo(.062, -.011, .058, -.009); c.stroke();
    const talk = o.talk ? Math.abs(Math.sin(tt * 9)) * .011 : 0, my = -.0285;
    if (xe && xe.mouth && !o.talk) { /* extension mouth drawn by faceSide */ }
    else if (ex === 'shock') { c.beginPath(); c.ellipse(.053, my - .003, .0045, .008, 0, 0, 7); c.fillStyle = '#6a1a28'; c.fill(); c.stroke(); }
    else if (talk > .003) { c.beginPath(); c.moveTo(.044, my); c.quadraticCurveTo(.052, my + .002, .059, my); c.quadraticCurveTo(.056, my - talk * 1.4, .049, my - talk); c.closePath(); c.fillStyle = '#6a1a28'; c.fill(); c.lineWidth = L; c.stroke(); }
    else { c.beginPath(); c.moveTo(.042, my + (ex === 'sad' ? -.004 : 0)); c.quadraticCurveTo(.052, my + (ex === 'happy' ? -.006 : ex === 'angry' || ex === 'sad' ? .003 : .0), .058, my + (ex === 'happy' ? .003 : 0)); c.lineWidth = L * 1.3; c.strokeStyle = '#8a3040'; c.stroke(); if (ex === 'happy') { c.beginPath(); c.moveTo(.058, my + .003); c.lineTo(.061, my + .008); c.lineWidth = L * .8; c.stroke(); } }
    // hair: same strand renderer as the front view (gradient crown, cel highlight, wavy bang locks)
    const kk = o.k, lk = (x0, y0, x1, y1, w, bow, o2) => hairLock(kk, x0, y0, x1, y1, w, bow, o2);
    const bk = () => { c.beginPath(); bez([[-.006, .124], [-.045, .126, -.078, .09, -.078, .03], [-.078, -.02, -.064, -.05, -.038, -.062], [-.04, -.04, -.038, -.02, -.034, -.004], [-.03, .02, -.03, .04, -.02, .05], [-.016, .07, -.01, .1, -.006, .124]]); c.closePath(); };
    bk(); { const g = c.createLinearGradient(0, .12, 0, -.06); g.addColorStop(0, kk.base); g.addColorStop(1, kk.sh); c.fillStyle = g; c.fill(); } c.save(); bk(); c.clip(); c.globalAlpha = .45; c.strokeStyle = kk.line; c.lineWidth = .0014; for (let q = 0; q < 6; q++) { c.beginPath(); c.moveTo(-.02 - q * .011, .12); c.quadraticCurveTo(-.05 - q * .006, .04, -.04 - q * .007 + sw, -.05); c.stroke(); } c.restore(); bk(); c.lineWidth = L; c.strokeStyle = kk.line; c.stroke();
    lk(-.026, .1, -.07 + sw, -.04, .036, -.004, { dark: kk.sh, root: .6, noHi: true }); lk(-.01, .112, -.05 + sw, -.05, .03, -.004, { root: .6 });
    const cap = () => { c.beginPath(); bez([[-.074, .0], [-.084, .1, -.03, .136, .02, .128], [.054, .122, .074, .096, .068, .064], [.05, .08, .03, .072, .016, .066], [.0, .058, -.014, .052, -.02, .04], [-.03, .03, -.034, .0, -.03, -.03], [-.044, -.01, -.058, -.012, -.066, -.004]]); c.closePath(); };
    cap(); { const g = c.createLinearGradient(0, .13, 0, .04); g.addColorStop(0, kk.base); g.addColorStop(1, kk.sh); c.fillStyle = g; c.fill(); } c.save(); cap(); c.clip();
    c.strokeStyle = kk.hi; c.globalAlpha = .95; c.lineCap = 'round'; c.lineWidth = .009; c.beginPath(); c.moveTo(-.04, .098); c.bezierCurveTo(-.015, .12, .03, .122, .056, .098); c.stroke();
    c.strokeStyle = kk.hi2; c.globalAlpha = .7; c.lineWidth = .0026; c.beginPath(); c.moveTo(-.03, .104); c.bezierCurveTo(-.005, .122, .03, .122, .05, .104); c.stroke();
    c.globalAlpha = .45; c.strokeStyle = kk.line; c.lineWidth = .0014; for (let q = 1; q < 8; q++) { c.beginPath(); c.moveTo(-.02 + q * .0075, .13); c.quadraticCurveTo(-.01 + q * .0085, .1, .004 + q * .0085, .062); c.stroke(); } c.restore(); cap(); c.lineWidth = L; c.strokeStyle = kk.line; c.stroke();
    // bangs swept forward over the brow, sideburn lock in front of the ear, thin face-framing strand
    lk(.0, .124, .066, .07, .05, .004, { dark: kk.sh, root: .5, hiEnd: .7 }); lk(.012, .128, .054, .076, .038, .003, { noHi: true, root: .5 }); lk(.028, .124, .072, .066, .03, .004, { root: .5, noHi: true });
    lk(.004, .076, .004 + sw * .5, -.016, .016, .003, { dark: kk.sh, root: .3, noHi: true });
    c.strokeStyle = kk.hi; c.lineCap = 'round'; c.lineWidth = .0014; c.globalAlpha = .7; [[-.01, .13, -.03, .146, -.054, .134], [.02, .13, .044, .146, .062, .132]].forEach(f => { c.beginPath(); c.moveTo(f[0], f[1]); c.quadraticCurveTo(f[2], f[3], f[4], f[5]); c.stroke(); }); c.globalAlpha = 1;
  };
  A.sideGirl = function (c, cx, gy, S, o) {
    o = o || {}; const mv = A.sidePose(o.move || 'idle', o.t || 0), hair = o.hair || '#c98558', hairSh = shade(hair, .25), hairDk = shade(hair, .42), hairHi = lite(hair), eye = o.eye || '#2aa6a0', skin = o.skin || '#fbdcc8', skinSh = shade(skin, .16),
      navy = o.top || '#232c4c', navySh = shade(navy, .32), skirtC = o.skirt || '#5b2a44', shoe = o.shoe || '#5c2a1d', ink = '#17121a', L = .0032, ex = o.expr || 'neutral', gold = '#d9a74a', tt = o.t || 0;
    c.save(); c.translate(cx, gy); c.scale(S, -S); c.lineJoin = c.lineCap = 'round';
    if (mv.rot) { c.translate(.5 * mv.rot / 1.45, .05 * mv.rot / 1.45); c.rotate(mv.rot); }
    c.translate(0, mv.bob); c.translate(0, .5); c.rotate(-mv.lean); c.translate(0, -.5);
    const pt = (j, len, a) => [j[0] + Math.sin(a) * len, j[1] - Math.cos(a) * len];
    const stroke = (w) => { c.lineWidth = w || L; c.strokeStyle = ink; c.stroke(); };
    // smooth contoured limb through samples [{p:[x,y], w:halfWidth}], with a shaded back side
    const cr = (a, b, c2, d, t) => .5 * ((2 * b) + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t * t + (-a + 3 * b - 3 * c2 + d) * t * t * t);
    const dense = (arr) => { const out = []; for (let i = 0; i < arr.length - 1; i++) { const p0 = arr[Math.max(0, i - 1)], p1 = arr[i], p2 = arr[i + 1], p3 = arr[Math.min(arr.length - 1, i + 2)]; for (let k = 0; k < 6; k++) { const t = k / 6; out.push([cr(p0[0], p1[0], p2[0], p3[0], t), cr(p0[1], p1[1], p2[1], p3[1], t)]); } } out.push(arr[arr.length - 1]); return out; };
    const tubeS = (Sm, col, shc) => { const n = Sm.length, Lp = [], Rp = [], Cp = []; for (let i = 0; i < n; i++) { const a = Sm[Math.max(0, i - 1)].p, b = Sm[Math.min(n - 1, i + 1)].p, dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m, p = Sm[i].p, w = Sm[i].w; Lp.push([p[0] + nx * w, p[1] + ny * w]); Rp.push([p[0] - nx * w, p[1] - ny * w]); Cp.push([p[0] - nx * w * .15, p[1] - ny * w * .15]); }
      const Ld = dense(Lp), Rd = dense(Rp), Cd = dense(Cp), e = Sm[n - 1], s0 = Sm[0], ea = Math.atan2(Lp[n - 1][1] - e.p[1], Lp[n - 1][0] - e.p[0]), sa = Math.atan2(Rp[0][1] - s0.p[1], Rp[0][0] - s0.p[0]);
      const path = () => { c.beginPath(); c.moveTo(Ld[0][0], Ld[0][1]); Ld.forEach(q => c.lineTo(q[0], q[1])); c.arc(e.p[0], e.p[1], e.w, ea, ea + Math.PI, true); for (let i = Rd.length - 1; i >= 0; i--) c.lineTo(Rd[i][0], Rd[i][1]); c.arc(s0.p[0], s0.p[1], s0.w, sa, sa + Math.PI, true); c.closePath(); };
      path(); c.fillStyle = col; c.fill(); c.save(); path(); c.clip(); c.beginPath(); Cd.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); for (let i = Rd.length - 1; i >= 0; i--) c.lineTo(Rd[i][0] + (Rd[i][0] - Cd[Math.min(i, Cd.length - 1)][0]) * .6, Rd[i][1] + (Rd[i][1] - Cd[Math.min(i, Cd.length - 1)][1]) * .6); c.closePath(); c.fillStyle = shc || 'rgba(0,0,0,.2)'; c.fill(); c.restore(); path(); stroke(); };
    const lerp2 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    // tapered limb with a lit side and a shaded side
    const cap = (a, b, w0, w1, col, shc) => { const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n, an = Math.atan2(ny, nx);
      const path = () => { c.beginPath(); c.moveTo(a[0] + nx * w0, a[1] + ny * w0); c.lineTo(b[0] + nx * w1, b[1] + ny * w1); c.arc(b[0], b[1], w1, an, an + Math.PI, true); c.lineTo(a[0] - nx * w0, a[1] - ny * w0); c.arc(a[0], a[1], w0, an + Math.PI, an, true); c.closePath(); };
      path(); c.fillStyle = col; c.fill(); c.save(); path(); c.clip(); c.beginPath(); c.moveTo(a[0] - nx * w0 * .1, a[1] - ny * w0 * .1); c.lineTo(b[0] - nx * w1 * .1, b[1] - ny * w1 * .1); c.lineTo(b[0] - nx * w1 * 1.6, b[1] - ny * w1 * 1.6); c.lineTo(a[0] - nx * w0 * 1.6, a[1] - ny * w0 * 1.6); c.closePath(); c.fillStyle = shc || 'rgba(0,0,0,.2)'; c.fill(); c.restore(); path(); stroke(); };
    const hip0 = [-.004, .5];
    const leg = (i, dark) => { const sg = i ? .78 : 1, hp = hip0, kn = pt(hp, .235, mv.hip[i]), an = pt(kn, .25, mv.hip[i] - mv.knee[i]), fa = -(mv.hip[i] - mv.knee[i]);
      tubeS([{ p: hp, w: .047 * sg }, { p: lerp2(hp, kn, .45), w: .04 * sg }, { p: kn, w: .0275 }], dark ? skinSh : skin, 'rgba(120,60,50,.16)'); tubeS([{ p: kn, w: .028 }, { p: lerp2(kn, an, .28), w: .032 }, { p: lerp2(kn, an, .7), w: .022 }, { p: an, w: .0165 }], dark ? mix(o.sock || '#17171e', '#000000', .35) : (o.sock || '#17171e'), 'rgba(255,255,255,.08)');
      if (!dark) { c.beginPath(); c.moveTo(lerp2(hp, kn, .2)[0] + .014, lerp2(hp, kn, .2)[1]); c.lineTo(lerp2(hp, kn, .85)[0] + .012, lerp2(hp, kn, .85)[1]); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .005; c.stroke(); } if (!dark) { const m = [(kn[0] + an[0]) / 2, (kn[1] + an[1]) / 2]; c.beginPath(); c.moveTo(kn[0] - .004, kn[1] - .012); c.lineTo(an[0] - .004, an[1] + .016); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = .0026; c.stroke(); }
      c.save(); c.translate(an[0], an[1]); c.rotate(fa * .55);
      c.beginPath(); c.moveTo(-.026, .016); c.lineTo(.012, .016); c.bezierCurveTo(.03, .016, .058, .006, .068, -.012); c.bezierCurveTo(.07, -.02, .066, -.026, .06, -.026); c.lineTo(-.03, -.026); c.bezierCurveTo(-.034, -.012, -.032, .004, -.026, .016); c.closePath();
      c.fillStyle = dark ? '#3a1a11' : shoe; c.fill(); stroke(); c.fillStyle = '#25100b'; c.fillRect(-.03, -.03, .095, .008); if (!dark) { c.beginPath(); c.moveTo(-.014, .016); c.lineTo(.004, -.004); c.lineTo(.02, -.002); c.lineTo(.006, .016); c.closePath(); c.fillStyle = '#3a1a11'; c.fill(); c.lineWidth = .0014; c.strokeStyle = ink; c.stroke(); c.fillStyle = gold; c.fillRect(.0, .004, .005, .005); } c.strokeStyle = 'rgba(255,200,170,.35)'; c.lineWidth = .0012; c.beginPath(); c.moveTo(.02, .012); c.quadraticCurveTo(.04, .006, .055, -.006); c.stroke(); c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(.03, -.008, .014, .003, -.3, 0, 7); c.fill(); c.restore(); return kn; };
    const sh0 = [.004, .775];
    const wr = [null, null]; const arm = (i, dark) => { const e = pt(sh0, .125, mv.sh[i]), w = pt(e, .115, mv.sh[i] + mv.el[i]), _w = (wr[i] = w), col = dark ? navySh : navy;
      tubeS([{ p: sh0, w: .027 }, { p: lerp2(sh0, e, .4), w: .023 }, { p: e, w: .0175 }], col); tubeS([{ p: e, w: .0175 }, { p: lerp2(e, w, .3), w: .0185 }, { p: w, w: .0125 }], col); { const dx = w[0] - e[0], dy = w[1] - e[1], n = Math.hypot(dx, dy) || 1; c.beginPath(); c.arc(w[0] - dx / n * .002, w[1] - dy / n * .002, .0135, 0, 7); c.fillStyle = '#f4f5fb'; c.fill(); stroke(L * .8); }
      const ha = Math.atan2(w[1] - e[1], w[0] - e[0]); c.save(); c.translate(w[0], w[1]); c.rotate(ha); c.beginPath(); c.ellipse(.014, 0, .017, .0105, 0, 0, 7); c.fillStyle = dark ? skinSh : skin; c.fill(); stroke(); c.beginPath(); c.moveTo(.006, -.008); c.quadraticCurveTo(.02, -.02, .03, -.012); stroke(L * .9); c.restore(); };
    // hair behind: the SAME lock renderer + colours as the front view
    const sw = mv.hair * .03, hs0 = o.hairStyle || 'long', k = hairKit(c, { hair: hair, t: tt, hairStyle: hs0, tips: o.tips }), lk = (x0, y0, x1, y1, w, bow, o2) => hairLock(k, x0, y0, x1, y1, w, bow, o2);
    const HX = .016, HY = .889, HSX = .97, HSY = .9;      // head anchor + scale: eye line .902, chin ~.82, crown ~1.0 (matches the front model)
    c.beginPath(); c.ellipse(HX - .016, HY + .03, .084, .092, 0, 0, 7); c.fillStyle = k.deep; c.fill(); c.lineWidth = k.L; c.strokeStyle = k.line; c.stroke();
    let nearTail = null;
    const xs = A.ext && A.ext.sideHair(c, k, hs0, sw, lk);
    if (xs) { nearTail = xs.over || null; } else if (hs0 === 'twintails') { lk(-.03, .95, -.1 + sw * 2, .52, .062, -.02, { amp: -.01, fr: 1.1 }); lk(-.02, .95, -.07 + sw * 2, .6, .04, -.01, { dark: k.sh, noHi: true, amp: .006 });
      nearTail = () => { lk(-.01, .95, -.05 + sw * 2.4, .5, .06, .018, { amp: .01, fr: 1.1 }); lk(0, .95, -.02 + sw * 2, .6, .036, .01, { dark: k.sh, noHi: true, amp: -.006 }); c.beginPath(); c.ellipse(-.022, .968, .012, .009, .4, 0, 7); c.fillStyle = '#d23a4c'; c.fill(); c.lineWidth = k.L * .8; c.strokeStyle = k.line; c.stroke(); }; }
    else if (hs0 === 'ponytail') { lk(-.04, .97, -.15 + sw * 2.5, .66, .07, .05, { amp: .016 }); lk(-.03, .96, -.11 + sw * 2.5, .74, .04, .04, { dark: k.sh, noHi: true, amp: -.012 }); lk(-.05, .96, -.18 + sw * 2.5, .72, .035, .03, { noHi: true, amp: .01 }); c.beginPath(); c.ellipse(-.058, .99, .012, .01, .5, 0, 7); c.fillStyle = '#d23a4c'; c.fill(); c.lineWidth = k.L * .8; c.strokeStyle = k.line; c.stroke(); }
    else if (hs0 === 'short bob') { for (let q = 0; q < 6; q++) { const f = (q - 2.5) / 2.5; lk(-.03 + f * .03, .95, -.1 + f * .02 + sw * 1.4, .8 - (q % 3) * .012, .05, -.01, { noHi: q % 2, dark: k.sh, root: .8 }); } }
    else { for (const q of [3, 2, 4, 1, 5, 0, 6]) { const f = (q - 3) / 3, af = Math.abs(f); lk(-.02 + f * .03, .95 - af * .02, -.082 + f * .03 + sw * (.8 + af), .5 + ((q * 37) % 7) * .015 + af * .05, .062 - af * .008, -.012, { amp: (q % 2 ? 1 : -1) * (.01 + af * .004) * k.wave, ph: q * .9, fr: 1.15 * (k.wave > 1 ? 1.5 : 1), noHi: q % 3 === 1, dark: af > .6 ? k.sh : null, root: .9 }); } }
    if (A.ext) A.ext.bagSide(c, o);
    arm(1, true); leg(1, true); leg(0, false);
    // torso (blazer): back shading, gold trim, pocket flap, hem
    const torso = () => { c.beginPath(); c.moveTo(-.036, .848); c.bezierCurveTo(-.066, .83, -.072, .78, -.064, .72); c.bezierCurveTo(-.058, .66, -.044, .63, -.05, .53); c.lineTo(.06, .53); c.bezierCurveTo(.05, .6, .044, .63, .056, .69); c.bezierCurveTo(.078, .74, .074, .8, .05, .835); c.bezierCurveTo(.026, .865, -.016, .868, -.036, .848); c.closePath(); };
    torso(); c.fillStyle = navy; c.fill(); c.save(); torso(); c.clip(); c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(-.07, .5, .03, .4); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(.03, .5, .012, .4); c.strokeStyle = 'rgba(217,167,74,.75)'; c.lineWidth = .0018; c.beginPath(); c.moveTo(-.06, .545); c.lineTo(.07, .545); c.stroke(); c.beginPath(); c.moveTo(.056, .84); c.bezierCurveTo(.07, .78, .05, .7, .054, .545); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(.0, .558, .05, .022); c.strokeStyle = 'rgba(217,167,74,.7)'; c.lineWidth = .0014; c.strokeRect(.0, .558, .05, .022);   // pocket flap
    c.restore(); torso(); stroke();
    c.beginPath(); c.moveTo(.03, .846); c.lineTo(.064, .816); c.lineTo(.042, .742); c.lineTo(.02, .78); c.closePath(); c.fillStyle = '#fafbff'; c.fill(); stroke(L * .9);   // white collar
    c.fillStyle = gold; for (const y of [.69, .63]) { c.beginPath(); c.arc(.054, y, .0042, 0, 7); c.fill(); }
    // red bow from the side: two loops, knot and two hanging tails
    if (!(o.x && (o.x.nobow || o.x.tie))) { const bx = .056, by = .772, bowM = o.bow || '#b3192f', bowD = o.bow ? mix(o.bow, '#000000', .25) : '#9a1428', bowL = o.bow ? mix(o.bow, '#ffffff', .15) : '#c71f38'; c.fillStyle = bowM; c.strokeStyle = ink; c.lineWidth = L * .8;
      c.beginPath(); c.moveTo(bx - .004, by - .004); c.lineTo(bx - .012, by - .068); c.lineTo(bx + .006, by - .062); c.lineTo(bx + .012, by - .008); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(bx + .004, by - .004); c.lineTo(bx + .02, by - .06); c.lineTo(bx + .034, by - .05); c.lineTo(bx + .018, by - .004); c.closePath(); c.fillStyle = bowD; c.fill(); c.stroke();
      c.fillStyle = bowL; c.beginPath(); c.moveTo(bx, by); c.bezierCurveTo(bx + .02, by + .026, bx + .05, by + .022, bx + .05, by + .002); c.bezierCurveTo(bx + .05, by - .016, bx + .02, by - .02, bx, by); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(bx, by); c.bezierCurveTo(bx - .008, by + .03, bx - .02, by + .028, bx - .022, by + .008); c.bezierCurveTo(bx - .022, by - .012, bx - .01, by - .016, bx, by); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(bx, by, .0085, .0095, 0, 0, 7); c.fillStyle = bowL; c.fill(); c.stroke(); }
    if (A.ext) A.ext.bodySide(c, o);
    // plaid pleated skirt: the front view's own skirt code, squeezed to profile depth, with swing
    { const k0 = (mv.hip[0] + mv.hip[1]) * .5; c.save(); c.translate(.004, 0); c.transform(1, 0, -k0 * .25, 1, .54 * k0 * .25, 0); c.scale(.62, 1); A.drawSkirt(c, { skirt: skirtC, ink, L: L * 1.5 }); c.restore(); }
    if (nearTail) nearTail();
    if (hs0 === 'long') { lk(-.01, .95, .012 + sw * .6, .62, .03, .01, { amp: -.006, root: .25 }); lk(-.008, .94, -.004 + sw * .6, .68, .014, .004, { noHi: true, dark: k.sh, root: .25 }); }
    else if (hs0 === 'short bob') lk(-.004, .95, .01 + sw * .6, .83, .03, .008, { root: .3 });
    arm(0, false); if (A.ext && A.ext.weaponSide) { A.ext.weaponSide(c, o, wr[0], mv.sh[0] + mv.el[0], mv.off); if (o.x && o.x.weapon === 'dual') A.ext.weaponSide(c, o, wr[1], mv.sh[1] + mv.el[1], mv.off, true); }
    // neck + head (profile facing right), proportions tied to the front head
    c.beginPath(); c.moveTo(.006, .87); c.lineTo(.03, .87); c.lineTo(.028, .83); c.lineTo(.002, .83); c.closePath(); c.fillStyle = skinSh; c.fill(); stroke(L * .8);
    c.save(); c.translate(HX, HY); c.scale(HSX, HSY);
    A.drawSideHead(c, { skin, skinSh, ink, hair, hairSh, hairDk, hairHi, eye, ex, tt, talk: o.talk, L, style: hs0, sw: mv.hair, k: k, xo: o.x });
    if (A.ext) { A.ext.faceSide(c, { x: o.x, t: tt }); A.ext.headSide(c, { x: o.x, hair: hair }); }
    c.restore();
    c.restore(); c.restore();
  };
  const gold = () => '#d9a74a';

  // ---- 360 turn-around: front -> side -> back -> side -> front, tutorial-style (squash + slide features, then hand-off to the profile/back views) ----
  A.turnAngle = function (t) {   // seconds -> degrees (0 front, 90 side facing right, 180 back, 270 side facing left); ~3.2 s loop
    const hold = .5, tr = .3, T = hold + tr, k = Math.floor((t % (T * 4)) / T), u = (t % T) - hold; return k * 90 + (u > 0 ? Math.min(1, u / tr) * 90 * (u / tr < 1 ? 1 : 1) : 0) * 1;
  };
  A.turnGirl = function (c, cx, gy, S, o, t) {
    let ph = A.turnAngle(t), mir = false; if (ph > 180) { ph = 360 - ph; mir = true; }
    const rad = ph * Math.PI / 180, sn = Math.sin(rad), base = Object.assign({}, o, { move: 'idle', t: t });
    const draw = (kind, alpha, par) => { c.save(); c.globalAlpha = alpha; if (mir) { c.translate(cx, 0); c.scale(-1, 1); c.translate(-cx, 0); }
      if (kind === 'front') A.frontGirl(c, cx, gy, S, Object.assign({}, base, { view: 'front', sx: par.sx, yaw: par.yaw })); else if (kind === 'side') A.frontGirl(c, cx + (par.dx || 0) * S, gy, S, Object.assign({}, base, { view: 'side', sx: par.sx })); else A.frontGirl(c, cx, gy, S, Object.assign({}, base, { view: 'back', sx: par.sx })); c.restore(); };
    const sm = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a))), ez = (x) => x * x * (3 - 2 * x);
    if (ph <= 45) draw('front', 1, { sx: 1 - .23 * (ph / 45), yaw: sn });
    else if (ph < 75) { const b = ez(sm(45, 75, ph)); draw('front', 1 - b, { sx: .77, yaw: sn }); draw('side', b, { sx: .85 + .15 * b }); }
    else if (ph <= 105) draw('side', 1, { sx: 1 });
    else if (ph < 135) { const b = ez(sm(105, 135, ph)); draw('side', 1 - b, { sx: 1 - .15 * b }); draw('back', b, { sx: .85 + .15 * b }); }
    else draw('back', 1, { sx: 1 - .2 * Math.sin((180 - ph) * Math.PI / 180) * 1.2 });
  };

  // ---- 4-angle turnaround sheet with shared horizontal guidelines (front, 3/4, side, back) ----
  A.turnaroundSheet = function (c, W, H, o) {
    o = o || {}; c.fillStyle = '#f4f5f7'; c.fillRect(0, 0, W, H); const u = H / 1000, S = H * .74, gy = H * .9, ink = '#1a1a22';
    c.fillStyle = ink; c.font = '700 ' + 30 * u + 'px sans-serif'; c.textAlign = 'left'; c.fillText('TURNAROUND  ' + String(o.name || 'Luna').toUpperCase(), W * .04, H * .075);
    c.font = '500 ' + 17 * u + 'px sans-serif'; c.fillStyle = '#666'; c.fillText('front | 3/4 | side | back - shared guidelines keep proportions aligned', W * .04, H * .105);
    const guides = [['head top', 1.0], ['eye line', .905], ['chin', .83], ['shoulder', .78], ['waist', .6], ['hip', .5], ['knee', .27], ['feet', 0]];
    c.lineWidth = 1.2 * u; guides.forEach(g => { const y = gy - g[1] * S; c.strokeStyle = 'rgba(255,120,60,.55)'; c.setLineDash([8 * u, 6 * u]); c.beginPath(); c.moveTo(W * .02, y); c.lineTo(W * .98, y); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(220,90,30,.9)'; c.font = '500 ' + 13 * u + 'px sans-serif'; c.fillText(g[0], W * .005 + 2, y - 4 * u); });
    const base = Object.assign({}, o, { move: 'idle', t: 0 }), xs = [.2, .4, .6, .8], labels = ['FRONT', '3/4', 'SIDE', 'BACK'];
    c.fillStyle = 'rgba(0,0,0,.12)'; xs.forEach(x => { c.beginPath(); c.ellipse(W * x, gy + 6 * u, S * .13, S * .018, 0, 0, 7); c.fill(); });
    A.frontGirl(c, W * xs[0], gy, S, Object.assign({}, base, { view: 'front' }));
    A.frontGirl(c, W * xs[1], gy, S, Object.assign({}, base, { view: 'front', sx: .82, yaw: .75 }));
    A.frontGirl(c, W * xs[2], gy, S, Object.assign({}, base, { view: 'side' }));
    A.frontGirl(c, W * xs[3], gy, S, Object.assign({}, base, { view: 'back' }));
    c.fillStyle = ink; c.font = '700 ' + 20 * u + 'px sans-serif'; c.textAlign = 'center'; xs.forEach((x, i) => c.fillText(labels[i], W * x, gy + 44 * u));
  };

  // ---- bone-free "mesh" warp for imported/sliced art (Spine-style secondary motion): horizontal strips shifted by a bend curve + breathing ----
  A.warpImg = function (c, cv, x, y, w, h, t, pose) {
    const N = 56, sh = cv.height / N, dh = h / N, moving = /walk|run|jump|punch|kick|talk|laugh|windup/.test(pose || '');
    const sway = Math.sin(t / 3.4) * (moving ? .02 : .008), breathe = Math.sin(t / 2.2) * .007, talkB = /talk|laugh/.test(pose || '') ? Math.sin(t * 1.6) * .008 : 0;
    for (let i = 0; i < N; i++) {
      const yn = 1 - (i + .5) / N, bend = yn * yn * sway * w, chest = (yn > .45 && yn < .75) ? 1 + breathe * Math.sin((yn - .45) / .3 * Math.PI) : 1, head = yn > .8 ? talkB * h * (yn - .8) * 5 : 0;
      const sw = w * chest; c.drawImage(cv, 0, i * sh, cv.width, sh + .6, x + (w - sw) / 2 + bend, y + i * dh + head, sw, dh + .8);
    }
  };
  A.frontGirl = function (c, cx, gy, S, o) {
    o = o || {}; if (o.view === 'side') return A.sideGirl(c, cx, gy, S, o);
    const hair = o.hair || '#c98558', hairSh = shade(hair, .22), hairHi = lite(hair), eye = o.eye || '#2aa6a0', skin = o.skin || '#fbdcc8', skinSh = shade(skin, .12),
      navy = o.top || '#232c4c', navySh = shade(navy, .3), gold = '#d9a74a', skirt = o.skirt || '#5b2a44', sock = '#18181f', shoe = '#5c2a1d', ink = '#17121a', L = .0032;
    const mv = o.move ? A.girlPose(o.move, o.t || 0) : null;
    c.save(); c.translate(cx, gy); c.scale(S, -S); c.lineJoin = c.lineCap = 'round';
    if (o.sx && o.sx !== 1) c.scale(o.sx, 1);
    if (mv && mv.rot) { c.translate(.5 * mv.rot / 1.45, .05 * mv.rot / 1.45); c.rotate(mv.rot); }
    if (mv) { c.translate(mv.sway, mv.bob); c.translate(0, .5); c.rotate(-mv.lean); c.translate(0, -.5); }
    const P = (a) => { c.beginPath(); c.moveTo(a[0][0], a[0][1]); for (let i = 1; i < a.length; i++) c.bezierCurveTo(...a[i]); c.closePath(); };
    const F = (col, w) => { c.fillStyle = col; c.fill(); if (w !== 0) { c.lineWidth = w || L; c.strokeStyle = ink; c.stroke(); } };
    const sym = (fn) => { fn(); c.save(); c.scale(-1, 1); fn(); c.restore(); };
    const ln = (x1, y1, x2, y2, col, w) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
    if (o.view !== 'back') A.drawHairBack(c, Object.assign({}, o, { hair: hair }));
    const K = { skin, skinSh, navy, navySh, skirt, shoe: o.shoe || shoe, ink, L, back: o.view === 'back', bow: o.bow, sock: o.sock, nobow: !!(o.x && (o.x.nobow || o.x.tie)), hstyle: o.hairStyle, wpn: o.x && o.x.weapon };
    if (mv) {
      K.tfArm = (sd) => { const p = sd > 0 ? mv.aR : mv.aL; c.translate(.088, .78); c.rotate(p.abd); c.scale(1, Math.cos(p.fwd) * p.ext); c.translate(-.088, -.78); };
      K.bendArm = (sd) => { const p = sd > 0 ? mv.aR : mv.aL; if (!p.eb && !p.ef) return; c.translate(.125, .66); c.rotate(p.eb || 0); c.scale(1, Math.cos(p.ef || 0)); c.translate(-.125, -.66); };
      K.bendLeg = (sd) => { const p = sd > 0 ? mv.lR : mv.lL; if (!p.kb && !p.kf) return; c.translate(.06, .27); c.rotate(p.kb || 0); c.scale(1, Math.cos(p.kf || 0)); c.translate(-.06, -.27); };
      K.tfLeg = (sd) => { const p = sd > 0 ? mv.lR : mv.lL; c.translate(.06, .5); c.rotate(p.abd); c.scale(1, 1 - p.lift); c.translate(-.06, -.5); };
    }
    K.tf = K.tfLeg || null; K.bend = K.bendLeg; K.splitY = K.bend ? .27 : null; A.drawLegs(c, K); K.tf = null; K.bend = null; K.splitY = null; { const tk = o.t || 0, run = o.move === 'run' ? 2.2 : o.move === 'walk' ? 1.4 : 1, wv = Math.sin(tk * (o.move === 'run' ? 11 : o.move === 'walk' ? 6 : 2.2) + 1) * .12 * run; c.save(); c.translate(0, .54); c.transform(1, 0, wv, 1, 0, 0); c.translate(0, -.54); A.drawSkirt(c, K); c.restore(); } { const br = 1 + Math.sin((o.t || 0) * 2.4) * .006; c.save(); c.translate(0, .55); c.scale(1, br); c.translate(0, -.55); A.drawBlazer(c, K); c.restore(); }
    if (K.back) { A.drawBackBody(c, K, hair); if (A.ext) { A.ext.bodyBack(c, o); A.ext.headBack(c, o); } c.restore(); return; }
    if (A.ext) { A.ext.bodyFront(c, o); A.ext.hairOver(c, o); }
    // head (slightly enlarged for anime proportions)
    c.save(); c.translate(0, .862); c.scale(1.1, 1.1); c.translate(0, -.862); const yaw = o.yaw || 0, pitch = (o.pitch || 0) + (mv && mv.pitch || 0); if (yaw) { c.translate(yaw * .008, .862); c.scale(1 - .1 * Math.abs(yaw), 1); c.translate(0, -.862); } if (pitch) c.translate(0, pitch * .006);
    A.drawFaceBase(c, { skin: skin, skinSh: skinSh, ink: ink, expr: o.expr || 'neutral', t: o.t || 0 });
    c.save(); if (yaw) { c.translate(yaw * .03, 0); c.scale(1 - .1 * Math.abs(yaw), 1); } if (pitch) { c.translate(0, pitch * .011); }
    // eyes + brows (A.drawEye / A.drawBrow), optional o.expr and o.t (seconds) for blinking every ~3 s
    { const ex = o.expr || 'neutral', tt = o.t || 0, ph = tt % 3, bl = o.blink != null ? o.blink : (ph > 2.8 ? Math.max(0, 1 - Math.abs(ph - 2.9) / .1) : 0), lx = o.lookX || 0, ly = o.lookY || 0, bc = mix(hair, '#1a0e08', .35);
      for (const sd of ['L', 'R']) { const sg = sd === 'R' ? 1 : -1;
        A.drawEye(c, sg * .0285, .902, .0185, .0215, { side: sd, iris: eye, expr: ex, lookX: lx, lookY: ly, blink: A.ext ? A.ext.blinkFor(o, sd, bl) : bl, lw: .0013, up: true, ink: ink });
        A.drawBrow(c, sg * .029, .934, .0165, { side: sd, expr: ex, color: bc, thick: .0024, up: true }); } }
    A.drawNose(c, { skin: skin, skinSh: skinSh, ink: ink, expr: o.expr || 'neutral' });
    A.drawMouth(c, { skin: skin, ink: ink, expr: o.expr || 'neutral', t: o.t || 0, talk: o.talk, skip: A.ext && A.ext.mouthSkip(o) });
    if (A.ext) A.ext.faceFront(c, o);
    c.restore();
    A.drawHairFront(c, Object.assign({}, o, { hair: hair }));
    if (A.ext) A.ext.headFront(c, o);
    c.restore(); c.restore();
  };


  // ---- multi-panel character model sheet drawn by the Paint tool ----
  A.characterSheet = (c, W, H, o) => {
    o = o || {}; c.fillStyle = '#cfd2d7'; c.fillRect(0, 0, W, H); const u = H / 1000, ink = '#1a1a22';
    const txt = (t, x, y, sz, al) => { c.fillStyle = ink; c.font = '600 ' + sz * u + 'px sans-serif'; c.textAlign = al || 'left'; c.fillText(t, x, y); };
    const panel = (x, y, w, h, label, fn, focusY, zoom) => { c.save(); c.fillStyle = '#f4f5f7'; c.strokeStyle = '#555'; c.lineWidth = 2 * u; c.fillRect(x, y, w, h); c.beginPath(); c.rect(x, y, w, h); c.clip();
      const S = h * zoom; fn(x + w / 2, y + h / 2 + focyOff(focusY, S), S); c.restore(); c.strokeRect(x, y, w, h); txt(label, x + w / 2, y + h + 26 * u, 24, 'center'); };
    const focyOff = (f, S) => f * S;                           // move the figure so height fraction f sits at the panel centre
    txt('FULL BODY CHARACTER REFERENCE: TOE TO HEAD', W / 2, 52 * u, 40, 'center');
    A.frontGirl(c, W * .5, H * .93, H * .82, o); const sy = H * .93; c.strokeStyle = '#444'; c.lineWidth = 2 * u;
    const ms = (y, label) => { c.beginPath(); c.moveTo(W * .345, y); c.lineTo(W * .4, y); c.stroke(); txt(label, W * .34, y + 6 * u, 20, 'right'); };
    ms(sy - H * .82 * .92, 'Eye line'); ms(sy - H * .82 * .56, 'Waist'); ms(sy - H * .82 * .36, 'Hem'); ms(sy - H * .82 * .07, 'Ankle');
    const pw = W * .2, ph = H * .28;
    panel(W * .03, H * .1, pw * 1.15, ph * 1.1, 'Head & Face', (cx, cy, S) => A.frontGirl(c, cx, cy + .93 * S, S, o), 0, 3.3);
    panel(W * .03, H * .5, pw * .55, H * .27, 'Upper body', (cx, cy, S) => A.frontGirl(c, cx, cy + .66 * S, S, o), 0, 2.6);
    panel(W * .03 + pw * .6, H * .5, pw * .55, H * .27, 'Plaid skirt', (cx, cy, S) => A.frontGirl(c, cx, cy + .46 * S, S, o), 0, 3.4);
    panel(W * .03, H * .84, pw * 1.15, H * .11, 'Socks & loafers', (cx, cy, S) => A.frontGirl(c, cx, cy + .1 * S, S, o), 0, 5);
    // right column: palette + outfit layers
    const cols = [o.hair || '#c98558', o.eye || '#2aa6a0', o.skin || '#fbdcc8', o.top || '#232c4c', '#d9a74a', '#b8283a', o.skirt || '#5b2a44', '#18181f', '#5c2a1d'];
    txt('Colour palette', W * .73, H * .13, 26); cols.forEach((cl, i) => { c.fillStyle = cl; c.fillRect(W * .73 + (i % 5) * 62 * u, H * .15 + ((i / 5) | 0) * 62 * u, 54 * u, 54 * u); c.strokeStyle = '#333'; c.strokeRect(W * .73 + (i % 5) * 62 * u, H * .15 + ((i / 5) | 0) * 62 * u, 54 * u, 54 * u); });
    panel(W * .73, H * .36, W * .11, H * .3, 'Blazer', (cx, cy, S) => A.frontGirl(c, cx, cy + .66 * S, S, o), 0, 1.5);
    panel(W * .86, H * .36, W * .11, H * .3, 'Hair', (cx, cy, S) => A.frontGirl(c, cx, cy + .78 * S, S, o), 0, 1.6);
    panel(W * .73, H * .73, W * .24, H * .17, 'Footwear', (cx, cy, S) => A.frontGirl(c, cx, cy + .05 * S, S, o), 0, 5.5);
    txt('MODEL SHEET v1 - drawn by Paint (' + (o.name && o.name !== 'girl' ? o.name : 'Luna') + ')', W / 2, H * .985, 22, 'center'); };

  A.scene = function (c, W, H, spec, tt) {
    const gy = H * .8, r = rng(7), ol = Math.max(2, H * .004), bg = spec.bg;
    c.save();
    if (A.userBG && A.userBG[bg]) { const im = A.userBG[bg], sc0 = Math.max(W / im.width, H / im.height), z = 1.06 + .05 * Math.min(1, (tt || 0) / 6), sw = im.width * sc0 * z, sh = im.height * sc0 * z, px = (W - sw) / 2 - Math.min(1, (tt || 0) / 6) * W * .015, py = (H - sh) * .62;
      c.drawImage(im, px, py, sw, sh); const vg = c.createRadialGradient(W / 2, H * .5, H * .35, W / 2, H * .5, H * .95); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.38)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
      const fg = c.createLinearGradient(0, gy - H * .05, 0, H); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,.28)'); c.fillStyle = fg; c.fillRect(0, gy - H * .05, W, H); c.restore(); return gy; }
    if (bg === 'none') { c.restore(); return gy; }
    if (bg === 'studio') { c.fillStyle = '#d6d9de'; c.fillRect(0, 0, W, H); const sg = c.createRadialGradient(W * .5, gy, 0, W * .5, gy, H * .28); sg.addColorStop(0, 'rgba(60,60,80,.28)'); sg.addColorStop(1, 'rgba(60,60,80,0)'); c.fillStyle = sg; c.save(); c.translate(W * .5, gy + H * .06); c.scale(1, .16); c.translate(-W * .5, -(gy + H * .06)); c.beginPath(); c.arc(W * .5, gy + H * .06, H * .28, 0, 7); c.fill(); c.restore(); c.restore(); return gy; }
    if (bg === 'mountain') {                     // green valley road (ref: mountain road)
      skyDay(c, W, gy, '#5f9fd0', '#cfe8f2', H, r, 4, '#ffffff', '#b9d3e8');
      ridge(c, W, gy - H * .12, H * .5, '#6f93b4', 3, '#ffffff', gy); mist(c, W, gy - H * .2, H * .12, '210,230,240', .6);
      ridge(c, W, gy - H * .02, H * .34, '#3f7f8c', 5, '#9fd0b0', gy);
      for (let row = 0; row < 3; row++) for (let x = -H * .05; x < W + H * .05; x += H * (.1 - row * .015)) canopy(c, x, gy - H * (.16 - row * .045), H * (.1 - row * .012), ['#1f6a3e', '#2f8f4c', '#6cc268'], r, 7);
      c.fillStyle = '#4b6a58'; c.fillRect(0, gy, W, H - gy); const gr = c.createLinearGradient(0, gy, 0, H); gr.addColorStop(0, '#7a8196'); gr.addColorStop(1, '#575d78'); c.fillStyle = gr; c.fillRect(W * .12, gy, W * .76, H - gy);
      c.fillStyle = '#e8eef5'; c.fillRect(W * .12, gy, 5, H - gy); c.fillRect(W * .88 - 5, gy, 5, H - gy);
      for (let k = 0; k < 2; k++) { canopy(c, k ? W * .98 : W * .02, H * .28, H * .3, ['#145a34', '#2c8a48', '#7fd070'], r, 22); canopy(c, k ? W * .93 : W * .07, gy, H * .12, ['#1f6a3e', '#2f8f4c', '#6cc268'], r, 10); } }
    else if (bg === 'sakura') {                   // lantern street under cherry blossom (ref: Japanese alley)
      skyDay(c, W, gy, '#4f9be0', '#bfe3ff', H, r, 3, '#ffffff', '#a9cdee'); ridge(c, W, gy - H * .08, H * .35, '#4d86b0', 9, '#ffffff', gy); mist(c, W, gy - H * .06, H * .1, '220,235,250', .6);
      houses(c, -W * .02, W * .3, gy, H * .22, 1, ['#26305c', '#31396e', '#222a50'], r, ol, true); houses(c, W * 1.02, W * .7, gy, H * .2, -1, ['#2b3566', '#232b55', '#303a70'], r, ol, true);
      canopy(c, W * .12, H * .12, H * .3, ['#b83f98', '#e872c4', '#fbb6e6'], r, 26); canopy(c, W * .86, H * .08, H * .24, ['#b83f98', '#e872c4', '#fbb6e6'], r, 20);
      c.fillStyle = '#5a64a2'; c.fillRect(0, gy, W, H - gy); for (let k = 0; k < 60; k++) { c.fillStyle = r() < .5 ? 'rgba(200,210,245,.55)' : 'rgba(60,70,130,.5)'; c.beginPath(); c.ellipse(r() * W, gy + r() * (H - gy), H * .03 + r() * H * .03, H * .012 + r() * H * .01, 0, 0, 7); c.fill(); }
      petals(c, W, H, r, '#fbb6e6', 60); }
    else if (bg === 'sunrise') { sky(c, W, gy, '#7b5fb0', '#ffc888'); glow(c, W * .5, gy - H * .04, H * .6, '255,226,150', .9); c.beginPath(); c.arc(W * .5, gy - H * .04, H * .13, 0, 7); c.fillStyle = '#fff3c4'; c.fill();
      for (let i = 0; i < 3; i++) cloud(c, r() * W, H * (.12 + r() * .25), H * .07, '#ffe2c8', '#e7a8a8', r);
      ridge(c, W, gy - H * .02, H * .28, '#b8628a', 21, '#ffd0a0', gy); mist(c, W, gy - H * .06, H * .1, '255,210,170', .55); ridge(c, W, gy + H * .01, H * .16, '#7a4a80', 23, null, gy);
      buildings(c, W, gy, r, '#5a3868', H * .1, H * .3, '#ffd27a', null, ol); c.fillStyle = '#d99a72'; c.fillRect(0, gy, W, H - gy); const g2 = c.createLinearGradient(0, gy, 0, H); g2.addColorStop(0, 'rgba(255,230,170,.5)'); g2.addColorStop(1, 'rgba(120,60,90,.3)'); c.fillStyle = g2; c.fillRect(0, gy, W, H - gy); }
    else if (bg === 'day') { skyDay(c, W, gy, '#2f78d8', '#bfe6ff', H, r, 6, '#ffffff', '#9cc3ea'); ridge(c, W, gy - H * .04, H * .3, '#6a9ad0', 31, '#ffffff', gy); buildings(c, W, gy, r, '#f0c27a', H * .2, H * .42, '#7fc8f0', '#e8527a', ol);
      c.fillStyle = '#7d7f92'; c.fillRect(0, gy, W, H - gy); c.fillStyle = '#c9ccd8'; c.fillRect(0, gy, W, H * .03); }
    else if (bg === 'forest') { skyDay(c, W, gy, '#3a8fa8', '#c8ecd0', H, r, 3, '#ffffff', '#b0d8d0'); ridge(c, W, gy - H * .1, H * .4, '#4f8fa0', 41, '#ffffff', gy); mist(c, W, gy - H * .12, H * .12, '200,235,230', .5);
      for (let row = 0; row < 4; row++) for (let x = -H * .05; x < W + H * .05; x += H * (.12 - row * .01)) canopy(c, x, gy - H * (.3 - row * .07), H * (.13 - row * .01), row < 2 ? ['#16503a', '#23784a', '#5cb868'] : ['#1f6a3e', '#2f8f4c', '#7fd070'], r, 8);
      c.fillStyle = '#4aa050'; c.fillRect(0, gy, W, H - gy); for (let k = 0; k < 140; k++) { const x = r() * W, y = gy + r() * (H - gy); c.strokeStyle = r() < .5 ? '#2f7f3a' : '#8fe070'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 10, y - H * .03); c.stroke(); } }
    else if (bg === 'chamber') { c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); const aw = !!spec.awaken, g0 = c.createLinearGradient(0, 0, 0, gy); g0.addColorStop(0, '#07080f'); g0.addColorStop(1, '#171a2c'); c.fillStyle = g0; c.fillRect(0, 0, W, gy);
      c.strokeStyle = 'rgba(80,90,130,.35)'; c.lineWidth = 2; const bh = H * .06, bw = W * .09; for (let y = 0; y < gy; y += bh) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (let x = ((y / bh) % 2 ? bw / 2 : 0); x < W; x += bw) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + bh); c.stroke(); } }
      for (const px of [W * .06, W * .94]) { c.fillStyle = '#0c0e1a'; c.fillRect(px - W * .035, 0, W * .07, gy); c.strokeStyle = '#2a2f4d'; c.lineWidth = 3; c.strokeRect(px - W * .035, 0, W * .07, gy); }
      for (const tx of [W * .2, W * .8]) { glow(c, tx, H * .3, H * .32, '255,150,60', .55); c.fillStyle = '#3a2a22'; c.fillRect(tx - 5, H * .3, 10, H * .12); c.fillStyle = '#ffb040'; c.beginPath(); c.ellipse(tx, H * .285, H * .018, H * .04, 0, 0, 7); c.fill(); c.fillStyle = '#fff0a0'; c.beginPath(); c.ellipse(tx, H * .295, H * .008, H * .02, 0, 0, 7); c.fill(); }
      c.beginPath(); c.moveTo(W * .36, gy); c.lineTo(W * .36, H * .22); c.quadraticCurveTo(W * .5, H * .05, W * .64, H * .22); c.lineTo(W * .64, gy); c.closePath(); c.fillStyle = '#05060c'; c.fill(); c.strokeStyle = '#3a4070'; c.lineWidth = 4; c.stroke();
      c.fillStyle = '#1b1e32'; c.fillRect(0, gy, W, H - gy); c.strokeStyle = 'rgba(70,80,120,.45)'; c.lineWidth = 2; for (let x = 0; x < W; x += W / 9) { c.beginPath(); c.moveTo(W / 2 + (x - W / 2) * .35, gy); c.lineTo(x, H); c.stroke(); }
      const cx = W * .5, cy = gy + (H - gy) * .55, rr = H * (aw ? .34 : .24); glow(c, cx, cy, rr * 2.4, '70,160,255', aw ? .75 : .32);
      c.save(); c.translate(cx, cy); c.scale(1, .26); c.strokeStyle = aw ? '#9fe0ff' : '#3f7fc8'; c.lineWidth = aw ? 6 : 4; c.beginPath(); c.arc(0, 0, rr, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, rr * .72, 0, 7); c.stroke();
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(Math.cos(a) * rr * .72, Math.sin(a) * rr * .72); c.lineTo(Math.cos(a + 2 * Math.PI / 3) * rr * .72, Math.sin(a + 2 * Math.PI / 3) * rr * .72); c.stroke(); } c.restore();
      if (aw) { for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; c.strokeStyle = 'rgba(150,220,255,.28)'; c.lineWidth = 8; c.beginPath(); c.moveTo(cx, cy - H * .2); c.lineTo(cx + Math.cos(a) * W, cy - H * .2 + Math.sin(a) * W); c.stroke(); } } c.restore(); }
    else if (bg === 'room') { c.fillStyle = '#e9cfa4'; c.fillRect(0, 0, W, gy); c.fillStyle = '#9a6a45'; c.fillRect(0, gy, W, H - gy); c.fillStyle = '#7e5236'; for (let x = 0; x < W; x += W / 8) c.fillRect(x, gy, 3, H - gy);
      shape(c, poly(c, [[W * .12, H * .15], [W * .35, H * .15], [W * .35, H * .5], [W * .12, H * .5]]), '#8fd0f5', ol * 1.5, 6); c.fillStyle = OL; c.fillRect(W * .235, H * .15, 4, H * .35); c.fillRect(W * .12, H * .325, W * .23, 4);
      shape(c, poly(c, [[W * .62, H * .18], [W * .82, H * .18], [W * .82, H * .42], [W * .62, H * .42]]), '#e8527a', ol * 1.5, 6); }
    else {                                        // moonlit night (ref: big moon over mountains, glowing lamps)
      sky(c, W, gy, '#0b1233', '#2c3f7a'); for (let i = 0; i < 90; i++) { c.globalAlpha = .4 + r() * .6; c.fillStyle = '#fff'; c.fillRect(r() * W, r() * gy * .75, 2, 2); } c.globalAlpha = 1;
      glow(c, W * .78, H * .2, H * .4, '220,230,255', .45); c.beginPath(); c.arc(W * .78, H * .2, H * .12, 0, 7); c.fillStyle = '#f2edd8'; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(150,150,130,.45)'; [[-.04, -.03, .035], [.04, .03, .045], [-.03, .06, .025], [.05, -.05, .02]].forEach(m => { c.beginPath(); c.arc(W * .78 + m[0] * H * 1.6, H * .2 + m[1] * H * 1.6, m[2] * H, 0, 7); c.fill(); }); c.restore();
      ridge(c, W, gy - H * .08, H * .42, '#2a3f78', 51, '#9fb8e8', gy); mist(c, W, gy - H * .1, H * .12, '120,150,210', .45);
      buildings(c, W, gy, r, '#1d2250', H * .1, H * .36, '#ffd27a', null, ol); buildings(c, W, gy + H * .02, rng(11), '#171a42', H * .05, H * .22, '#f7b84a', '#e8527a', ol);
      const gg = c.createLinearGradient(0, gy, 0, H); gg.addColorStop(0, '#46486e'); gg.addColorStop(1, '#2a2c4c'); c.fillStyle = gg; c.fillRect(0, gy, W, H - gy); c.fillStyle = '#6a6d98'; c.fillRect(0, gy, W, H * .012);
      lamp(c, W * .07, gy, H); lamp(c, W * .93, gy, H); glow(c, W * .07, gy, H * .3, '255,190,100', .25); glow(c, W * .93, gy, H * .3, '255,190,100', .25); }
    c.restore(); return gy;
  };
  A.speed = function (c, W, H, fx, fy, t) { const r = rng(5 + (t | 0) % 3); c.save(); c.strokeStyle = LINE ? '#111018' : 'rgba(255,255,255,.3)'; for (let i = 0; i < 30; i++) { const a = r() * 6.283, r0 = H * (.32 + r() * .25), r1 = H * (.75 + r() * .4); c.lineWidth = Math.max(1, H * (.002 + r() * .004)); c.beginPath(); c.moveTo(fx + Math.cos(a) * r0, fy + Math.sin(a) * r0); c.lineTo(fx + Math.cos(a) * r1, fy + Math.sin(a) * r1); c.stroke(); } c.restore(); };
  A.rain = function (c, W, H, t) { const r = rng(99); c.save(); c.strokeStyle = 'rgba(190,210,255,.6)'; c.lineWidth = Math.max(1.5, H * .003); for (let i = 0; i < 150; i++) { const x = r() * W, y = ((r() * H) + t * H * .06 * (.6 + r() * .6)) % H; c.beginPath(); c.moveTo(x, y); c.lineTo(x - H * .012, y + H * .05); c.stroke(); } c.restore(); };

  // ---------- render a shot ----------
  A.render = function (cv, spec, W, H, t) {
    cv.width = W; cv.height = H; const c = cv.getContext('2d'); t = t || 0; c.clearRect(0, 0, W, H); LINE = !!spec.lineart; OL = '#111018'; if (LINE) { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); }
    if (spec.bg === 'studio' && (!spec.zoom || spec.zoom === 1) && spec.chars.length === 1) { const hc = (CH[spec.chars[0].name] || {}).H || 620; spec.zoom = Math.max(1, Math.min(1.25, .74 / (hc / 1000))); spec.fy = .52; }
    if (spec.title) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b0d24'); g.addColorStop(1, '#2a1740'); c.fillStyle = g; c.fillRect(0, 0, W, H); const fade = Math.min(1, t / 6); c.globalAlpha = fade; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const fs = Math.min(W * .075, H * .14); c.font = '800 ' + fs + 'px sans-serif'; const words = spec.title.split(/\s+/), lines = []; let cur = ''; words.forEach(w => { if ((cur + ' ' + w).length > 18 && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); lines.push(cur); lines.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.2)); c.fillStyle = '#d9a74a'; c.fillRect(W / 2 - fs * 2, H / 2 + lines.length * fs * .72, fs * 4, 4 * (H / 720)); c.globalAlpha = 1; return; }
    if (spec.turnsheet) { const mm0 = (w) => { const m = (spec.text || '').match(new RegExp('\\b(red|blue|green|yellow|orange|pink|purple|white|black|silver|grey|gray|brown|teal|gold|blonde|cyan|navy)\\s+' + w, 'i')); return m ? COLORS[m[1].toLowerCase()] : null; }; A.turnaroundSheet(c, W, H, { hair: mm0('hair'), eye: mm0('eyes'), name: (spec.chars[0] && spec.chars[0].word) || 'Luna' }); return; }
    if (spec.sheet) { const d1 = (spec.chars[0] && spec.chars[0].def) || {}; A.characterSheet(c, W, H, { name: spec.chars[0] && spec.chars[0].word }); return; }
    if (spec.xsheet && A.xsheet) { A.xsheet(c, W, H, spec.xsheet, spec); return; }
    if (spec.front) { if (A.ext) A.ext.renderFront(c, W, H, spec, t); return; }
    const hitShake = spec.chars.some(ch => ch.pose === 'hit' || ch.pose === 'fall') && t < 6 ? Math.sin(t * 9) * H * .007 * (1 - t / 6) : 0, zoom = (spec.zoom || 1) * (spec.push ? 1 + Math.min(t, 40) * .002 : 1);
    c.save(); c.translate(hitShake, -hitShake * .6);
    c.save(); const f = spec.chars[0] ? spec.chars[0].x : .5; c.translate(W * .5, H * .5); c.scale(zoom, zoom); c.translate(-W * ((spec.zoom || 1) > 1 ? f : .5), -H * ((spec.zoom || 1) > 1 ? (spec.fy || .36) : .5));
    const gy = LINE ? H * .8 : A.scene(c, W, H, spec, t), u = H / 1000;
    const act = spec.chars.some(ch => ['punch', 'kick', 'run', 'jump', 'windup'].includes(ch.pose)); if (act && !(spec.chars.length > 1 && !spec.chars.some(ch => ['punch', 'kick'].includes(ch.pose)))) A.speed(c, W, H, W * (spec.chars.length > 1 ? .5 : spec.chars[0].x), H * .5, t);
    spec.chars.slice().sort((a, b) => (A.pose(a.pose).lie ? 0 : 1) - (A.pose(b.pose).lie ? 0 : 1)).forEach(ch => A.drawChar(c, ch, ch.x * W, gy + H * .06, ch.dir, u, t));
    spec.chars.forEach(ch => { if (!ch.say) return; const hh = (CH[ch.name] || CH.hero).H * u, bx = ch.x * W, by = gy + H * .06 - hh - H * .03, fs = Math.max(16, H * .035); c.save(); c.font = '700 ' + fs + 'px sans-serif'; const words = ch.say.split(/\s+/), lines = []; let cur = ''; words.forEach(w => { if ((cur + ' ' + w).length > 22 && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); lines.push(cur);
      const bw = Math.max(...lines.map(l => c.measureText(l).width)) + fs * 1.4, bh = lines.length * fs * 1.25 + fs * .9, x0 = Math.min(W - bw - 8, Math.max(8, bx - bw / 2)), y0 = Math.max(8, by - bh - fs * .8);
      c.fillStyle = '#fff'; c.strokeStyle = '#111018'; c.lineWidth = Math.max(2, fs * .12); c.beginPath(); c.roundRect(x0, y0, bw, bh, fs * .6); c.fill(); c.stroke(); c.beginPath(); c.moveTo(bx - fs * .5, y0 + bh - 1); c.lineTo(bx, y0 + bh + fs * .8); c.lineTo(bx + fs * .5, y0 + bh - 1); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(bx - fs * .5 + 2, y0 + bh); c.lineTo(bx + fs * .5 - 2, y0 + bh); c.strokeStyle = '#fff'; c.lineWidth = fs * .2; c.stroke();
      c.fillStyle = '#111018'; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach((l, i) => c.fillText(l, x0 + bw / 2, y0 + fs * .45 + (i + .5) * fs * 1.25)); c.restore(); });
    if (spec.rain) A.rain(c, W, H, t);
    c.restore();
    c.restore();
  };
  A.userBG = A.userBG || {};
  A.scenes = ['mountain road', 'sakura street', 'sunrise', 'night rooftop', 'forest', 'day street', 'room'];
  A.examples = ['Title: Luna; girl side view walks, sakura street; girl side view runs, sakura street; girl side view jumps, sakura street; girl front view waves, sunrise, says "See you!"; End: The End', 'girl side view punches, rooftop at night, rain; girl side view blocks, rooftop at night, rain; girl side view gets hit, rooftop at night, rain; girl side view falls, rooftop at night, rain; girl side view gets up, rooftop at night, rain', 'girl front view, pink hair, twintails, blue eyes, happy, says "Hi!", sakura street', 'girl character model sheet, A-pose, uniform', 'full body Kaito, A-pose, studio background', 'Luna says "We have to stop him!", sakura street', 'Luna walks in a sakura street then runs', 'Luna punches Kaito on a rooftop at night, rain', 'Kaito and Vorn fight stance, night, rain', 'Vorn kicks Kaito; Kaito falls; Vorn stands', 'Luna laughs, sunrise', 'Kaito, extreme close up, no background', 'Empty mountain road, no characters'];
  if (typeof Image !== 'undefined') A.loadArt();
})(window);
