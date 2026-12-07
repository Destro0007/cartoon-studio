/* Procedural low-poly spider (learned from the reference spider rig: 8 legs x 3 joints, clips walk/run/attack/jump/die/idle). */
(function (G) {
  const T = G.THREE, L = G.Luna3D;
  const mat = (c, e) => new T.MeshToonMaterial({ color: c, emissive: e || 0x000000 });
  L.spider = function () {
    const g = new T.Group(), body = new T.Group(); g.add(body); body.position.y = .42;
    const dark = mat(0x2a1d3a), mid = mat(0x4a3068), red = mat(0xff2850, 0x992030), bone = mat(0xe8dcc8);
    const sph = (r, m, sx, sy, sz, x, y, z) => { const s = new T.Mesh(new T.SphereGeometry(r, 14, 10), m); s.scale.set(sx, sy, sz); s.position.set(x, y, z); body.add(s); return s; };
    const abd = sph(.34, mid, 1, .9, 1.25, 0, .06, -.42); const ceph = sph(.22, dark, 1, .8, 1.1, 0, 0, .06); const head = sph(.15, dark, 1, .85, .9, 0, -.02, .3);
    for (let i = 0; i < 4; i++) { const s = (i % 2 ? 1 : -1); sph(.034, red, 1, 1, 1, s * (.04 + (i > 1 ? .05 : 0)), .04 + (i > 1 ? .04 : 0), .41); }
    const fang = []; for (const s of [-1, 1]) { const f = new T.Mesh(new T.ConeGeometry(.025, .12, 6), bone); f.position.set(s * .05, -.1, .4); f.rotation.x = Math.PI * .85; body.add(f); fang.push(f); }
    for (let i = 0; i < 6; i++) { const m = new T.Mesh(new T.ConeGeometry(.05, .12, 5), red); m.position.set((i % 3 - 1) * .13, .2 + .1 * (i > 2 ? 1 : 0), -.35 - .22 * (i > 2 ? 1 : 0)); m.rotation.x = -.3; body.add(m); }
    const legs = []; const lens = [.3, .42, .38];
    for (let i = 0; i < 8; i++) { const side = i < 4 ? 1 : -1, k = i % 4; const hip = new T.Group(); hip.position.set(side * .15, 0, .14 - k * .13); body.add(hip); const yaw0 = side * (.55 + k * .0) , base = (k - 1.5) * -.42; hip.rotation.y = base + (side > 0 ? 0 : Math.PI) * 0 ; hip.userData = { side, k, base };
      // segments point outward along +x for side=1, -x for side=-1
      let parent = hip, segs = []; for (let j = 0; j < 3; j++) { const jt = new T.Group(); jt.position.x = j === 0 ? 0 : side * lens[j - 1]; parent.add(jt); const c = new T.Mesh(new T.CylinderGeometry(.026 - j * .005, .03 - j * .004, lens[j], 6), j === 0 ? mid : dark); c.rotation.z = Math.PI / 2; c.position.x = side * lens[j] / 2; jt.add(c); segs.push(jt); parent = jt; }
      hip.userData.segs = segs; legs.push(hip); }
    g.userData = { body, legs, fang, phase: 0 };
    return g;
  };
  // mode: idle | walk | run | attack | jump | die
  L.spiderUpdate = function (sp, mode, t, dt) {
    const U = sp.userData, S = Math.sin; const sp_ = mode === 'run' ? 11 : mode === 'walk' ? 6 : mode === 'attack' ? 12 : 2; U.phase += dt * sp_; const ph = U.phase;
    let lift = 0, rear = 0, curl = 0, bob = 0;
    if (mode === 'attack') { const c = (t % 1.4) / 1.4; rear = c < .5 ? S(c / .5 * Math.PI / 2) : Math.max(0, 1 - (c - .5) / .5) * 1; bob = rear * .15; }
    if (mode === 'jump') { const c = (t % 1.6) / 1.6; bob = S(Math.min(1, c * 1.6) * Math.PI) * .7; }
    if (mode === 'die') { curl = Math.min(1, t / 1.2); }
    U.legs.forEach((h, i) => { const { side, k, base } = h.userData, s = h.userData.segs; const off = ((i + k) % 2) * Math.PI; const walk = (mode === 'walk' || mode === 'run');
      const sw = walk ? S(ph + off) : mode === 'idle' ? S(t * 1.3 + i) * .03 : 0; const up = walk ? Math.max(0, S(ph + off + Math.PI / 2)) : 0;
      h.rotation.y = base + sw * .38 * (walk ? 1 : 1);
      s[0].rotation.z = side * (.6 + up * .5 + (k === 0 ? rear * .9 : 0) + curl * .9);
      s[1].rotation.z = side * (-1.45 - curl * .8 - (k === 0 ? rear * .3 : 0)); s[2].rotation.z = side * (-.6 - curl * .4);
      if (mode === 'attack' && k === 0) { s[0].rotation.z = side * (.9 + rear * 1.0 + S(ph * 1.5 + i) * .25); } });
    U.body.position.y = .42 + bob - curl * .22 + (mode === 'idle' ? S(t * 2) * .01 : walk_(mode) ? Math.abs(S(ph)) * .02 : 0);
    U.body.rotation.x = -rear * .5 + (mode === 'die' ? 0 : 0); U.body.rotation.z = curl * Math.PI * .9;
    U.fang.forEach((f, i) => { f.rotation.z = (i ? -1 : 1) * (.1 + (mode === 'attack' ? S(ph * 2) * .25 : 0)); });
    function walk_(m) { return m === 'walk' || m === 'run'; } };
})(window);
