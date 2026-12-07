/* Luna3D - procedural toon anime character (Three.js r160 UMD, offline). Rig + face + hair + uniform + motions + spring physics. */
(function (G) {
  'use strict'; const T = G.THREE, PI = Math.PI;
  const L = {}; G.Luna3D = L;
  // ---------- toon material + outline ----------
  const grad = (() => { const d = new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]); const t = new T.DataTexture(d, 4, 1, T.RGBAFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
  const toon = (c, o) => new T.MeshToonMaterial(Object.assign({ color: c, gradientMap: grad }, o || {}));
  const OUT = new T.MeshBasicMaterial({ color: 0x1a1220, side: T.BackSide });
  OUT.onBeforeCompile = s => { s.uniforms.th = { value: .0045 }; s.vertexShader = 'uniform float th;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal)*th;'); };
  const outline = (m, th) => { const o = new T.Mesh(m.geometry, th ? (() => { const x = OUT.clone(); x.onBeforeCompile = s => { s.uniforms.th = { value: th }; s.vertexShader = 'uniform float th;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal)*th;'); }; return x; })() : OUT); o.userData.ol = 1; m.add(o); return m; };
  const mesh = (geo, mat, parent, pos, sc, th) => { const m = new T.Mesh(geo, mat); if (pos) m.position.set(pos[0], pos[1], pos[2]); if (sc) m.scale.set(sc[0], sc[1], sc[2]); outline(m, th); if (parent) parent.add(m); return m; };
  const grp = (parent, x, y, z) => { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(g); return g; };
  const sph = (r) => new T.SphereGeometry(r, 24, 16);
  const seg = (len, r0, r1) => { const g = new T.CylinderGeometry(r0, r1, len, 18, 1); g.translate(0, -len / 2, 0); return g; };
  const COL = { skin: 0xffdcc4, hair: 0x9a5a3a, eye: 0x1fb7a5, blazer: 0x1d2a55, skirt: 0xffffff, bow: 0xc7192e, sock: 0x14141c, shoe: 0x6b3a22, shirt: 0xffffff };
  L.COL = COL;
  // ---------- plaid texture ----------
  function plaid(base) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = base || '#5a1f3c'; x.fillRect(0, 0, 128, 128);
    x.fillStyle = 'rgba(20,20,70,.55)'; for (let i = 0; i < 4; i++) { x.fillRect(i * 32 + 6, 0, 10, 128); x.fillRect(0, i * 32 + 6, 128, 10); }
    x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 4; i++) { x.fillRect(i * 32 + 22, 0, 2, 128); x.fillRect(0, i * 32 + 22, 128, 2); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 1); t.colorSpace = T.SRGBColorSpace; return t; }
  // ---------- face texture (anime eyes) ----------
  const FACE = { w: 512, h: 256 };
  function drawFace(ctx, st) {
    const W = FACE.w, H = FACE.h; ctx.clearRect(0, 0, W, H);
    const eyeC = st.eye || '#1fb7a5', hairC = st.hair || '#6a3a22', open = st.open == null ? 1 : st.open, cx = W / 2;
    const ex = 118, ey = 138, ew = 56, eh = 66;
    for (const s of [-1, 1]) {
      const x0 = cx + s * ex, wink = st.wink === (s < 0 ? 'L' : 'R'), o = wink ? 0 : open;
      // brow
      ctx.strokeStyle = hairC; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); const bt = st.brow || 0; // -1 angry, +1 sad/worry
      ctx.moveTo(x0 - s * 50, ey - 86 + (s * bt) * 0 - bt * -8 * 0 + (bt < 0 ? 8 : -2)); ctx.quadraticCurveTo(x0, ey - 100 - (st.surprise ? 14 : 0), x0 + s * 52, ey - 86 + (bt < 0 ? -8 : bt > 0 ? 12 : 0)); ctx.stroke();
      if (st.happyEyes || wink) { ctx.strokeStyle = '#2a1520'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(x0, ey + 12, ew * .85, PI * 1.12, PI * 1.88); ctx.stroke(); continue; }
      if (o < .25) { ctx.strokeStyle = '#2a1520'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x0 - ew, ey + 6); ctx.quadraticCurveTo(x0, ey + 22, x0 + ew, ey + 6); ctx.stroke(); continue; }
      const h = eh * o * (st.surprise ? 1.12 : 1);
      ctx.save(); ctx.beginPath(); ctx.ellipse(x0, ey, ew, h, 0, 0, PI * 2); ctx.clip();
      ctx.fillStyle = '#fff'; ctx.fillRect(x0 - ew, ey - h, ew * 2, h * 2);
      const ir = ew * .78 * (st.surprise ? .8 : 1), g = ctx.createLinearGradient(0, ey - h, 0, ey + h); g.addColorStop(0, '#102030'); g.addColorStop(.35, eyeC); g.addColorStop(1, '#d8fff2');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x0, ey + 2, ir, Math.min(h, ir * 1.25), 0, 0, PI * 2); ctx.fill();
      ctx.fillStyle = '#07101a'; ctx.beginPath(); ctx.ellipse(x0, ey + 2, ir * .42, Math.min(h, ir * 1.25) * .5, 0, 0, PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x0 - ir * .35, ey - h * .3, ir * .26, ir * .3, 0, 0, PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(x0 + ir * .38, ey + h * .35, ir * .12, 0, PI * 2); ctx.fill();
      if (st.tears) { ctx.fillStyle = 'rgba(180,230,255,.8)'; ctx.fillRect(x0 - ew, ey + h * .55, ew * 2, h * .5); }
      ctx.restore();
      ctx.strokeStyle = '#1a0f18'; ctx.lineCap = 'round'; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(x0, ey, ew + 2, h + 1, 0, PI * 1.02, PI * 1.98); ctx.stroke(); // upper lid
      ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0 + s * (ew), ey - 2); ctx.lineTo(x0 + s * (ew + 14), ey - 14); ctx.stroke(); // lash flick
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(60,30,40,.7)'; ctx.beginPath(); ctx.ellipse(x0, ey, ew, h, 0, PI * .1, PI * .9); ctx.stroke();
    }
    // blush
    if (st.blush) { for (const s of [-1, 1]) { const g = ctx.createRadialGradient(cx + s * 150, 170, 2, cx + s * 150, 170, 34); g.addColorStop(0, 'rgba(255,110,130,.55)'); g.addColorStop(1, 'rgba(255,110,130,0)'); ctx.fillStyle = g; ctx.fillRect(cx + s * 150 - 36, 134, 72, 72); } }
    // nose
    ctx.strokeStyle = 'rgba(150,80,70,.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 3, 168); ctx.lineTo(cx + 3, 172); ctx.stroke();
    // mouth
    const m = st.mouth || 'smile', my = 206; ctx.strokeStyle = '#7a2a3a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.fillStyle = '#8a1f33';
    if (m === 'open') { ctx.beginPath(); ctx.ellipse(cx, my + 4, 20, 16 * (st.talk == null ? 1 : st.talk), 0, 0, PI * 2); ctx.fill(); ctx.fillStyle = '#ff8aa0'; ctx.beginPath(); ctx.ellipse(cx, my + 12, 12, 6, 0, 0, PI * 2); ctx.fill(); }
    else if (m === 'big') { ctx.beginPath(); ctx.moveTo(cx - 26, my - 4); ctx.quadraticCurveTo(cx, my + 34, cx + 26, my - 4); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(cx - 20, my - 2, 40, 6); }
    else if (m === 'frown') { ctx.beginPath(); ctx.moveTo(cx - 16, my + 8); ctx.quadraticCurveTo(cx, my - 6, cx + 16, my + 8); ctx.stroke(); }
    else if (m === 'flat') { ctx.beginPath(); ctx.moveTo(cx - 14, my + 2); ctx.lineTo(cx + 14, my + 2); ctx.stroke(); }
    else if (m === 'o') { ctx.beginPath(); ctx.ellipse(cx, my + 4, 9, 11, 0, 0, PI * 2); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(cx - 16, my - 2); ctx.quadraticCurveTo(cx, my + 14, cx + 16, my - 2); ctx.stroke(); }
  }
  L.EXPR = { neutral: { mouth: 'smile' }, happy: { mouth: 'big', happyEyes: 0, blush: 1 }, laugh: { mouth: 'big', happyEyes: 1, blush: 1 }, angry: { mouth: 'frown', brow: -1 }, sad: { mouth: 'frown', brow: 1, tears: 1 }, surprised: { mouth: 'o', surprise: 1, brow: 0 }, wink: { mouth: 'smile', wink: 'R', blush: 1 }, shy: { mouth: 'flat', blush: 1, brow: 1 }, smug: { mouth: 'smile', brow: -1, open: .7 }, sleepy: { mouth: 'flat', open: .35 }, scared: { mouth: 'o', surprise: 1, brow: 1 }, cry: { mouth: 'open', brow: 1, tears: 1, open: .6 } };
  // ---------- build ----------
  L.build = function (opt) {
    opt = Object.assign({ hair: COL.hair, eye: '#1fb7a5', skin: COL.skin, blazer: COL.blazer, bow: COL.bow, style: 'long', sock: COL.sock, shoe: COL.shoe, skirt: '#8a2f55' }, opt || {});
    const R = { opt, J: {}, springs: [], mats: {} };
    const M = R.mats = { skin: toon(opt.skin), hair: toon(opt.hair), blazer: toon(opt.blazer), shirt: toon(0xffffff), bow: toon(opt.bow), sock: toon(opt.sock), shoe: toon(opt.shoe), skirt: toon(0xffffff, { map: plaid(opt.skirt), side: T.DoubleSide }), gold: toon(0xe0b04a), steel: new T.MeshStandardMaterial({ color: 0xdfe8f2, metalness: .85, roughness: .25 }), wood: toon(0x5a3a22), glow: new T.MeshBasicMaterial({ color: 0x4fe8ff }) };
    const root = R.root = grp(null, 0, 0, 0), J = R.J;
    J.hips = grp(root, 0, .82, 0); mesh(sph(.1), M.skirt === 0 ? M.blazer : M.blazer, J.hips, [0, .0, 0], [1.05, .75, .78]);
    J.spine = grp(J.hips, 0, .1, 0); mesh(new T.CylinderGeometry(.078, .09, .2, 20), M.blazer, J.spine, [0, .06, 0], [1, 1, .72]);
    J.chest = grp(J.spine, 0, .17, 0); mesh(new T.CylinderGeometry(.108, .082, .22, 22), M.blazer, J.chest, [0, .04, 0], [1, 1, .72]);
    mesh(sph(.105), M.blazer, J.chest, [0, .1, 0], [1.05, .7, .72]);
    // shirt front + collar + bow
    mesh(new T.BoxGeometry(.05, .17, .012), M.shirt, J.chest, [0, .08, .074], null, .002);
    const col = new T.TorusGeometry(.062, .014, 8, 20, PI * 1.4); const c1 = mesh(col, M.shirt, J.chest, [0, .165, .005], [1, 1, .8], .002); c1.rotation.set(1.45, 0, PI * .8 + .1);
    J.bow = grp(J.chest, 0, .13, .088); for (const s of [-1, 1]) { const w = mesh(new T.ConeGeometry(.034, .075, 4), M.bow, J.bow, [s * .036, 0, 0], [1, 1, .35], .0025); w.rotation.z = -s * PI / 2; const t = mesh(new T.BoxGeometry(.022, .1, .01), M.bow, J.bow, [s * .018, -.06, 0], null, .002); t.rotation.z = s * .2; } mesh(sph(.017), M.bow, J.bow, [0, 0, .004], null, .002);
    for (const y of [.02, -.02]) mesh(sph(.007), M.gold, J.chest, [0, y, .077], null, .001);
    // neck + head
    J.neck = grp(J.chest, 0, .15, 0); mesh(seg(.06, .03, .034), M.skin, J.neck, [0, .02, 0], null, .003);
    J.head = grp(J.neck, 0, .075, 0); J.head.scale.setScalar(1.2);
    const hd = R.headMesh = mesh(sph(.118), M.skin, J.head, [0, .07, 0], [1, 1.06, .98], .005);
    for (const s of [-1, 1]) mesh(sph(.02), M.skin, J.head, [s * .116, .06, -.005], [.55, 1, .8], .002);
    // face decal
    const fc = R.faceCanvas = document.createElement('canvas'); fc.width = FACE.w; fc.height = FACE.h; R.faceCtx = fc.getContext('2d');
    const ft = R.faceTex = new T.CanvasTexture(fc); ft.colorSpace = T.SRGBColorSpace;
    const fg = new T.SphereGeometry(.1195, 48, 32, PI / 2 - .92, 1.84, PI / 2 - .55, 1.1); const fm = new T.Mesh(fg, new T.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); fm.scale.set(1, 1, 1); fm.position.set(0, .0, 0); hd_add(hd, fm); function hd_add(p, c) { p.add(c); }
    R.face = { eye: opt.eye, hair: '#' + new T.Color(opt.hair).getHexString(), open: 1, mouth: 'smile', expr: 'neutral' };
    L.setFace(R, 'neutral');
    mesh(new T.ConeGeometry(.012, .026, 6), M.skin, J.head, [0, .05, .122], [1, 1, .8], .0015).rotation.x = PI / 2 + .2;
    // hair
    buildHair(R, opt.style);
    // arms
    for (const s of [-1, 1]) { const k = s < 0 ? 'R' : 'L';
      const sh = J['sh' + k] = grp(J.chest, s * -.118, .16, 0); // character's left = +x
      sh.position.x = (k === 'L' ? 1 : -1) * .118;
      mesh(sph(.036), M.blazer, sh, null, null, .003); mesh(seg(.25, .036, .03), M.blazer, sh, null, null, .003);
      const el = J['el' + k] = grp(sh, 0, -.25, 0); mesh(sph(.03), M.blazer, el, null, null, .003); mesh(seg(.22, .03, .024), M.blazer, el, null, null, .003);
      mesh(new T.CylinderGeometry(.027, .027, .018, 14), M.shirt, el, [0, -.205, 0], null, .002);
      const wr = J['wr' + k] = grp(el, 0, -.235, 0); R['hand' + k] = hand(wr, M, k === 'L' ? 1 : -1, R, k); }
    // legs
    for (const s of [-1, 1]) { const k = s < 0 ? 'R' : 'L'; const hp = J['hp' + k] = grp(J.hips, (k === 'L' ? 1 : -1) * .058, -.04, 0);
      mesh(sph(.052), M.skin, hp, null, null, .003); mesh(seg(.38, .056, .04), M.skin, hp, null, null, .003);
      const kn = J['kn' + k] = grp(hp, 0, -.38, 0); mesh(sph(.037), M.skin, kn, null, null, .003); mesh(seg(.36, .037, .028), M.skin, kn, null, null, .003);
      mesh(seg(.24, .0385, .0295), M.sock, kn, [0, -.12, 0], null, .0025);
      const an = J['an' + k] = grp(kn, 0, -.36, 0); mesh(sph(.03), M.sock, an, null, null, .002);
      const ft = mesh(new T.BoxGeometry(.062, .045, .13), M.shoe, an, [0, -.02, .03], null, .003); ft.geometry.translate(0, 0, 0);
      mesh(new T.SphereGeometry(.034, 14, 10), M.shoe, an, [0, -.016, .085], [1, .8, 1.1], .003);
    }
    // skirt: one pleated cylinder, vertex-animated by per-sector springs
    J.skirt = grp(J.hips, 0, -.03, 0); R.skirtPanels = []; const N = 14, SEG = 56, ROWS = 8;
    const skg = new T.CylinderGeometry(.108, .108, .25, SEG, ROWS, true); skg.translate(0, -.125, 0); const sm2 = toon(0xffffff, { map: plaid(opt.skirt), side: T.DoubleSide }); sm2.map.repeat.set(5, 1); M.skirt = sm2;
    const skm = new T.Mesh(skg, sm2); J.skirt.add(skm); skm.userData.base = skg.attributes.position.array.slice(); R.skirtMesh = skm; outline(skm, .002);
    for (let i = 0; i < N; i++) R.skirtPanels.push({ a: i / N * PI * 2, vx: 0, ang: 0, p: { rotation: { x: 0 } } });
    const hem = new T.Mesh(new T.TorusGeometry(.12, .004, 6, 48), toon(0x1d2a55)); hem.rotation.x = PI / 2; hem.position.y = -.25; hem.visible = false; J.skirt.add(hem); R.skirtHem = hem;
    // shadow blob
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sx = sc.getContext('2d'), sg = sx.createRadialGradient(32, 32, 2, 32, 32, 30); sg.addColorStop(0, 'rgba(0,0,0,.45)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = sg; sx.fillRect(0, 0, 64, 64);
    const sh = R.shadow = new T.Mesh(new T.PlaneGeometry(.7, .7), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), transparent: true, depthWrite: false })); sh.rotation.x = -PI / 2; sh.position.y = .002; R.shadowHolder = sh;
    R.group = grp(null); R.group.add(root); R.group.add(sh);
    R.state = { t: 0, vx: 0, px: 0, py: 0, pz: 0, last: new T.Vector3(), vel: new T.Vector3(), blinkT: 2, blink: 0, face: 'neutral' };
    return R;
  };
  function hand(wr, M, side, R, k) {
    const h = grp(wr, 0, -.02, 0); mesh(sph(.028), M.skin, h, [0, -.02, 0], [.9, 1.1, .6], .002);
    const fingers = [];
    for (let i = 0; i < 4; i++) { const f1 = grp(h, (i - 1.5) * .0125 * side, -.04, .002), f2 = grp(f1, 0, -.022, 0), f3 = grp(f2, 0, -.018, 0);
      mesh(seg(.024, .0058, .0052), M.skin, f1, null, null, .0012); mesh(seg(.02, .0052, .0046), M.skin, f2, null, null, .001); mesh(seg(.016, .0046, .004), M.skin, f3, null, null, .001); fingers.push([f1, f2, f3]); }
    const th = grp(h, -.022 * side, -.025, .01); th.rotation.z = .6 * side; const th2 = grp(th, 0, -.02, 0); mesh(seg(.022, .0075, .0065), M.skin, th, null, null, .0012); mesh(seg(.018, .0065, .006), M.skin, th2, null, null, .001);
    h.userData = { fingers, thumb: [th, th2], holder: grp(h, 0, -.04, .012) }; return h;
  }
  // per-finger curl: [thumb,index,middle,ring,pinky], each 0 (straight) .. 1 (fully curled)
  L.curl = function (R, k, c) { const h = R['hand' + k]; if (!h) return; h.userData.fingers.forEach((f, i) => { const a = c[i + 1]; f[0].rotation.x = -a * 1.35; f[1].rotation.x = -a * 1.6; f[2].rotation.x = -a * 1.2; }); h.userData.thumb[0].rotation.x = -c[0] * .6; h.userData.thumb[1].rotation.x = -c[0] * .8; };
  L.HAND_POSES = { relaxed: [.25, .22, .25, .28, .3], open: [0, 0, 0, 0, 0], fist: [.9, 1, 1, 1, 1], point: [.9, 0, 1, 1, 1], peace: [.9, 0, 0, 1, 1], thumbsup: [0, 1, 1, 1, 1], rock: [.2, 0, 1, 1, 0] };
  L.grip = function (R, k, amt) { const h = R['hand' + k]; h.userData.fingers.forEach(f => { f[0].rotation.x = -amt * 1.35; f[1].rotation.x = -amt * 1.6; f[2].rotation.x = -amt * 1.2; }); h.userData.thumb[0].rotation.x = -amt * .6; h.userData.thumb[1].rotation.x = -amt * .8; };
  // ---------- hair ----------
  function strand(parent, x, y, z, lens, r0, mat, R, opt) { opt = opt || {}; let p = parent, g0 = null; const chain = []; for (let i = 0; i < lens.length; i++) { const g = grp(p, i ? 0 : x, i ? -lens[i - 1] : y, i ? 0 : z); const rr = r0 * (1 - i * .22), r1 = r0 * (1 - (i + 1) * .22) * (i === lens.length - 1 ? .12 : 1); const m = mesh(seg(lens[i], rr, Math.max(r1, .001)), mat, g, null, [1, 1, opt.flat || .55], .0022); chain.push(g); p = g; if (!g0) g0 = g; } if (opt.rz) g0.rotation.z = opt.rz; if (opt.rx) g0.rotation.x = opt.rx; R.springs.push({ chain, k: opt.k || 22, d: opt.d || 4.2, w: opt.w || 1, ang: chain.map(() => [0, 0]), vel: chain.map(() => [0, 0]), base: chain.map(() => [0, 0]) }); return g0; }
  function buildHair(R, style) {
    const J = R.J, M = R.mats, head = J.head, hm = M.hair;
    if (R.hairGroup) { head.remove(R.hairGroup); R.springs = R.springs.filter(s => !s.hair); }
    const hg = R.hairGroup = grp(head, 0, .07, 0); const before = R.springs.length;
    // skull cap (open at face)
    const cap = new T.SphereGeometry(.127, 40, 26, PI / 2 + 1.0, PI * 2 - 2.0, 0, 1.95); const cm = mesh(cap, new T.MeshToonMaterial({ color: R.opt.hair, gradientMap: grad, side: T.DoubleSide }), hg, [0, .005, -.004], [1.02, 1.06, 1.02], .004); R.mats.hairCap = cm.material;
    // fringe top: front cap piece over forehead
    const fr = new T.SphereGeometry(.128, 36, 16, PI / 2 - 1.15, 2.3, 0, 1.22); mesh(fr, new T.MeshToonMaterial({ color: R.opt.hair, gradientMap: grad, side: T.DoubleSide }), hg, [0, .012, .003], [1.02, 1.07, 1.03], .004);
    // bangs
    const nb = 11; for (let i = 0; i < nb; i++) { const u = (i / (nb - 1) - .5) * 2; const bx = u * .095; const ln = .02 + (1 - Math.abs(u)) * .012 + (i % 2) * .008; const hl = .066 - Math.abs(u) * .016; const b = mesh(new T.ConeGeometry(.02, ln, 5), hm, hg, [bx * .98, hl - ln / 2, .132 - Math.abs(u) * .05], [1.1, 1, .45], .0018); b.rotation.z = -u * .25; b.rotation.x = .12; b.geometry = b.geometry.clone(); b.geometry.rotateX(PI); }
    // ahoge
    const ah = mesh(new T.ConeGeometry(.01, .07, 5), hm, hg, [.01, .135, .03], [1, 1, .4], .0015); ah.rotation.z = -.5;
    // side locks (framing face)
    for (const s of [-1, 1]) { strand(hg, s * .118, -.01, .035, [.09, .09, .08], .016, hm, R, { rz: -s * .06, k: 26, w: .5 }); }
    const sty = style || 'long';
    if (sty === 'long' || sty === 'ponytail' || sty === 'braid') {
      if (sty === 'long') { for (let i = 0; i < 11; i++) { const u = (i / 10 - .5) * 2; strand(hg, u * .1, -.02, -.1 + Math.abs(u) * .03, [.13, .13, .12, .1], .027, hm, R, { k: 16 + Math.abs(u) * 6, w: 1 }); } for (const s of [-1, 1]) strand(hg, s * .12, -.03, -.03, [.12, .12, .1], .02, hm, R, { rz: -s * .15, w: .7 }); }
      else if (sty === 'ponytail') { const pg = grp(hg, 0, .06, -.12); mesh(sph(.02), toon(0xd94a6a), pg, null, null, .002); strand(pg, 0, 0, -.015, [.16, .16, .14, .1], .04, hm, R, { rx: .6, k: 12, w: 1.4 }); }
      else { const pg = grp(hg, 0, -.04, -.12); strand(pg, 0, 0, 0, [.09, .09, .09, .09, .09, .08], .032, hm, R, { k: 12, w: 1.2 }); }
    } else if (sty === 'twintails') {
      for (const s of [-1, 1]) { const pg = grp(hg, s * .125, .06, -.03); mesh(sph(.02), toon(0xd94a6a), pg, null, null, .002); strand(pg, 0, 0, 0, [.14, .14, .13, .12, .1], .036, hm, R, { rz: -s * .35, k: 11, w: 1.4 }); }
      for (let i = 0; i < 5; i++) { const u = (i / 4 - .5) * 2; strand(hg, u * .08, -.02, -.11, [.05, .05], .025, hm, R, { k: 30 }); }
    } else if (sty === 'bob' || sty === 'short') { for (let i = 0; i < 9; i++) { const u = (i / 8 - .5) * 2; strand(hg, u * .105, -.01, -.1 + Math.abs(u) * .04, [.05, .05], .03, hm, R, { k: 34, w: .4 }); } for (const s of [-1, 1]) strand(hg, s * .122, -.01, -.01, [.06, .05], .024, hm, R, { k: 34, w: .4 }); }
    else if (sty === 'bun') { const bn = mesh(sph(.045), hm, hg, [0, .15, -.05], null, .003); for (let i = 0; i < 7; i++) { const u = (i / 6 - .5) * 2; strand(hg, u * .1, -.02, -.1, [.04, .035], .025, hm, R, { k: 34, w: .3 }); } }
    for (let i = before; i < R.springs.length; i++) R.springs[i].hair = 1;
  }
  L.setHair = function (R, color, style) { if (color) { R.opt.hair = color; R.mats.hair.color.set(color); R.mats.hairCap && R.mats.hairCap.color.set(color); R.face.hair = '#' + new T.Color(color).getHexString(); } if (style) { R.opt.style = style; buildHair(R, style); if (color) { R.mats.hair.color.set(color); } } L.refreshFace(R); };
  L.setFace = function (R, name, extra) { R.face.expr = name; const e = L.EXPR[name] || L.EXPR.neutral; Object.assign(R.face, { happyEyes: 0, wink: null, brow: 0, surprise: 0, tears: 0, blush: 0, open: 1, mouth: 'smile', talk: null }, e, extra || {}); R.face.base = Object.assign({}, R.face); L.refreshFace(R); };
  L.refreshFace = function (R) { drawFace(R.faceCtx, Object.assign({}, R.face, { eye: R.face.eye })); R.faceTex.needsUpdate = true; };
  L.setColors = function (R, o) { const M = R.mats; if (o.blazer) M.blazer.color.set(o.blazer); if (o.skin) M.skin.color.set(o.skin); if (o.bow) M.bow.color.set(o.bow); if (o.sock) M.sock.color.set(o.sock); if (o.shoe) M.shoe.color.set(o.shoe); if (o.eye) { R.face.eye = o.eye; L.refreshFace(R); } if (o.skirt) { M.skirt.map = plaid(o.skirt); M.skirt.needsUpdate = true; } };
  G.Luna3D._plaid = plaid;
})(window);
