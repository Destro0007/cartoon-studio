/* Inspector: automatic animation QA. Measures every sampled frame of a shot against classic animation-production rules
   (ground contact, solid drawing / joint limits, overlap & silhouette, planted feet, anticipation, reach / contact, timing, staging).
   Works from the real rig output, offline. Usage: ToonInspector.run(scene, {step:2}) -> {issues, summary, rules} */
(function (root) {
  const I = {};
  root.ToonInspector = I;
  I.rules = {   // the "knowledge of the job": each rule has a measurable threshold
    groundContact: { px: 8, text: 'Feet must touch the ground line when a character stands, fights or walks (not when jumping/falling).' },
    overlap: { frac: 0.16, text: 'Two bodies must not merge: overlap above 16% of the smaller body breaks the silhouette (staging / solid drawing).' },
    plantedFeet: { px: 14, text: 'A planted foot must not slide along the ground while the body stays in place.' },
    jointLimits: { elbow: [0, 2.6], knee: [0, 2.6], shoulder: [-2.6, 2.6], hip: [-1.6, 1.6], text: 'Elbows and knees bend one way only, within human range.' },
    anticipation: { frames: 3, text: 'Every strike needs at least 3 frames of windup before the hit (anticipation).' },
    timing: { minGap: 10, text: 'Hits closer than 10 frames blur into one and lose weight (timing & spacing).' },
    contact: { maxGap: 70, text: 'At a hit, attacker and target must be within reach: fist should land on the body, not miss or pass through.' },
    staging: { text: 'Characters must stay inside the frame and the head must not be cut off.' }
  };
  const W = 1024, H = 576;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const bboxOf = (cv) => { const d = cv.getContext('2d').getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1, n = 0, lowX = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (d[(y * W + x) * 4 + 3] > 40) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) { y1 = y; lowX = x; } } }
    if (!n) return null; let sx = 0, sn = 0; for (let y = Math.max(0, y1 - 34); y <= y1; y++) for (let x = x0; x <= x1; x++) if (d[(y * W + x) * 4 + 3] > 40) { sx += x; sn++; } return { x0, y0, x1, y1, n, lowX: sn ? sx / sn : lowX, d }; };
  I.capture = (scene, f) => {                       // run the app's own render, record real Rig.draw calls
    if (!Rig.__draw) Rig.__draw = Rig.draw; const calls = {}, orig = Rig.__draw;
    Rig.draw = (c, name, getImg, o) => { calls[name] = o; return orig.call(Rig, c, name, getImg, o); };
    try { ToonFX.reset(); const ev = scene.events; scene.events = []; ToonFX.render(scene, f); scene.events = ev; } finally { Rig.draw = orig; }
    return calls;
  };
  I.measure = (scene, f, getImg) => {
    const calls = I.capture(scene, f), out = {};
    for (const name in calls) {
      const o = calls[name], ch = (scene._chars || []).find(c => c.name === name), cv = mk(), c = cv.getContext('2d');
      c.save(); if (ch && ch.face === 'left') { c.translate(o.x, 0); c.scale(-1, 1); c.translate(-o.x, 0); } orig(c, name, getImg, o); c.restore();
      const b = bboxOf(cv); if (b) { b.o = o; b.face = ch && ch.face; out[name] = b; }
    }
    return out;
  };
  const orig = (c, name, getImg, o) => Rig.__draw(c, name, getImg, o);
  I.run = (scene, opt) => {
    opt = opt || {}; const step = opt.step || 2, getImg = opt.getImg || root.getImg, issues = [], R = I.rules; const prev = {};
    if (!Rig.__draw) Rig.__draw = Rig.draw;
    const frames = []; for (let f = 0; f < scene.frames; f += step) frames.push(f);
    const names = (scene._chars || []).map(c => c.name);
    frames.forEach(f => {
      const m = I.measure(scene, f, getImg), ns = Object.keys(m);
      ns.forEach(n => {
        const b = m[n], act = b.o.action, grounded = !['jump', 'trip', 'ground', 'vanish', 'static'].includes(act);
        const gap = b.o.g - b.y1;
        const tol = R.groundContact.px + (act === 'shock' || act === 'laugh' ? b.o.H * 0.08 : 0);
        if (grounded && gap > tol) issues.push({ f, who: n, rule: 'groundContact', sev: gap > 24 ? 'high' : 'med', msg: 'feet ' + Math.round(gap) + ' px above ground (' + act + ')' });
        if (b.x0 < 0 || b.x1 > W) issues.push({ f, who: n, rule: 'staging', sev: 'low', msg: 'body leaves the frame' });
        const pz = Rig.pose(act, b.o.f, false), L = R.jointLimits;
        [['elbow', pz.af && pz.af[1], L.elbow], ['elbow', pz.ab && pz.ab[1], L.elbow], ['knee', pz.f && pz.f[1], L.knee], ['knee', pz.b && pz.b[1], L.knee], ['shoulder', pz.af && pz.af[0], L.shoulder], ['hip', pz.f && pz.f[0], L.hip]].forEach(j => { if (typeof j[1] === 'number' && (j[1] < j[2][0] - 0.05 || j[1] > j[2][1] + 0.05)) issues.push({ f, who: n, rule: 'jointLimits', sev: 'med', msg: j[0] + ' angle ' + j[1].toFixed(2) + ' outside ' + j[2].join('..') }); });
        const p = prev[n]; if (p && grounded && ['stand', 'idle', 'talk', 'punch', 'block', 'angry'].includes(act)) { const dx = Math.abs((b.lowX - b.o.x) - (p.lowX - p.o.x)); if (dx > R.plantedFeet.px && Math.abs(b.o.x - p.o.x) < 3) issues.push({ f, who: n, rule: 'plantedFeet', sev: 'low', msg: 'planted foot slides ' + Math.round(dx) + ' px' }); }
        prev[n] = b;
      });
      if (ns.length > 1) {
        const a = m[ns[0]], c = m[ns[1]], ix0 = Math.max(a.x0, c.x0), ix1 = Math.min(a.x1, c.x1), iy0 = Math.max(a.y0, c.y0), iy1 = Math.min(a.y1, c.y1);
        if (ix1 > ix0 && iy1 > iy0) { let k = 0; const w = ix1 - ix0, h = iy1 - iy0; for (let y = iy0; y < iy1; y += 2) for (let x = ix0; x < ix1; x += 2) if (a.d[(y * W + x) * 4 + 3] > 40 && c.d[(y * W + x) * 4 + 3] > 40) k++; const frac = k * 4 / Math.min(a.n, c.n); if (frac > R.overlap.frac) issues.push({ f, who: ns.join('+'), rule: 'overlap', sev: frac > 0.35 ? 'high' : 'med', msg: 'bodies overlap ' + Math.round(frac * 100) + '%' }); }
      }
    });
    // event rules: hits
    const hits = (scene.events || []).filter(e => e.type === 'impact').map(e => Math.round(e.t * 24)).sort((a, b) => a - b);
    const fightShot = scene.act === 'fight';
    hits.forEach((h, i) => {
      if (i && h - hits[i - 1] < R.timing.minGap) issues.push({ f: h, who: 'scene', rule: 'timing', sev: 'med', msg: 'hit only ' + (h - hits[i - 1]) + ' frames after the previous hit' });
      if (h < R.anticipation.frames) issues.push({ f: h, who: 'scene', rule: 'anticipation', sev: 'med', msg: 'hit at frame ' + h + ' leaves no windup' });
      const m = I.measure(scene, Math.min(scene.frames - 1, h), getImg), ns = Object.keys(m);
      if (fightShot && ns.length > 1) { const a = m[ns[0]], c = m[ns[1]], gap = Math.max(a.x0, c.x0) - Math.min(a.x1, c.x1); if (gap > R.contact.maxGap) issues.push({ f: h, who: ns.join('+'), rule: 'contact', sev: 'high', msg: 'at the hit the bodies are ' + Math.round(gap) + ' px apart (the punch cannot reach)' }); }
    });
    const by = {}; issues.forEach(i => { (by[i.rule] = by[i.rule] || []).push(i); });
    const summary = Object.keys(by).map(r => ({ rule: r, count: by[r].length, high: by[r].filter(i => i.sev === 'high').length, frames: by[r].slice(0, 8).map(i => i.f), example: by[r][0].msg }));
    return { issues, summary, rules: R, checked: frames.length };
  };
})(typeof window !== 'undefined' ? window : this);
