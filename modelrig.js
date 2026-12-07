/* ModelRig: drives a skinned FBX character (anime_character.fbx) with the Luna3D motion system (retargeting). */
(function (G) {
  'use strict'; const T = G.THREE, L = G.Luna3D, PI = Math.PI;
  const b64 = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
  const MAP = { root: ['hips'], spine: ['spine', 'chest'], neck: ['neck', 'head'], l_shoulder: ['shL'], l_elbow: ['elL'], l_wrist: ['wrL'], r_shoulder: ['shR'], r_elbow: ['elR'], r_wrist: ['wrR'], l_thigh: ['hpL'], l_knee: ['knL'], l_ankle: ['anL'], r_thigh: ['hpR'], r_knee: ['knR'], r_ankle: ['anR'] };
  const CHILD = { spine: 'neck', neck: 'neck_end', l_shoulder: 'l_elbow', l_elbow: 'l_wrist', l_wrist: 'l_wrist_end', r_shoulder: 'r_elbow', r_elbow: 'r_wrist', r_wrist: 'r_wrist_end', l_thigh: 'l_knee', l_knee: 'l_ankle', l_ankle: 'l_ankle_end', r_thigh: 'r_knee', r_knee: 'r_ankle', r_ankle: 'r_ankle_end' };
  const UP = new T.Vector3(0, 1, 0), DOWN = new T.Vector3(0, -1, 0), TARGET = n => /^(spine|neck)$/.test(n) ? UP : DOWN;
  let cache = null;
  L.loadModel = function () {
    if (cache) return cache.clone ? cache : cache; if (!G.ANIME_FBX_B64) return null;
    const o = new T.FBXLoader().parse(b64(G.ANIME_FBX_B64), ''); const img = new Image(); const tex = new T.Texture(img); tex.colorSpace = T.SRGBColorSpace; tex.flipY = true; img.onload = () => { tex.needsUpdate = true; }; img.src = 'data:image/png;base64,' + G.ANIME_TEX_B64;
    o.traverse(x => { if (x.isMesh) { x.frustumCulled = false; x.castShadow = false; if (Array.isArray(x.material) && x.material.length === 2) x.material = [new T.MeshToonMaterial({ map: tex, gradientMap: null }), new T.MeshBasicMaterial({ color: 0x241420, side: T.FrontSide })]; else if (x.material && x.material.name === '__DEFAULT') x.visible = false; } });
    // ---- auto-skin the rigid meshes (hair/head -> neck; body/legs/shoes -> nearest bones) ----
    o.updateMatrixWorld(true); let tj = null; o.traverse(x => { if (x.isSkinnedMesh && x.geometry.attributes.position.count > 0 && !tj) tj = x; });
    if (tj) { const skel = tj.skeleton, bi = {}; skel.bones.forEach((b, i) => { if (!(b.parent && b.parent.name === b.name)) bi[b.name] = i; else if (bi[b.name] == null) bi[b.name] = i; }); const P = n => { let r = null; o.traverse(x => { if (x.isBone && x.name === n && !r) r = x; }); return r ? r.getWorldPosition(new T.Vector3()) : null; };
      const SEG = [['spine', 'spine', 'neck'], ['neck', 'neck', 'neck_end'], ['l_shoulder', 'l_shoulder', 'l_elbow'], ['l_elbow', 'l_elbow', 'l_wrist'], ['l_wrist', 'l_wrist', 'l_wrist_end'], ['r_shoulder', 'r_shoulder', 'r_elbow'], ['r_elbow', 'r_elbow', 'r_wrist'], ['r_wrist', 'r_wrist', 'r_wrist_end'], ['hip', 'root', 'hip'], ['l_thigh', 'l_thigh', 'l_knee'], ['l_knee', 'l_knee', 'l_ankle'], ['l_ankle', 'l_ankle', 'l_ankle_end'], ['r_thigh', 'r_thigh', 'r_knee'], ['r_knee', 'r_knee', 'r_ankle'], ['r_ankle', 'r_ankle', 'r_ankle_end']].map(([b, a, c]) => ({ idx: bi[b], a: P(a), c: P(c) })).filter(g => g.idx != null && g.a && g.c);
      { const tg = tj.geometry, tp = tg.attributes.position, ix = tg.index ? Array.from(tg.index.array) : Array.from({ length: tp.count }, (_, i) => i), keep = [], vv = new T.Vector3(); const UH0 = new T.Box3().setFromObject(o), U0 = (UH0.max.y - UH0.min.y) / 1.62;
        const ok = i => { vv.fromBufferAttribute(tp, i).applyMatrix4(tj.matrixWorld); return Math.abs(vv.x) / U0 < 0.2; };
        for (let k = 0; k + 2 < ix.length; k += 3) if (ok(ix[k]) && ok(ix[k + 1]) && ok(ix[k + 2])) keep.push(ix[k], ix[k + 1], ix[k + 2]); tg.setIndex(keep); }
      const ARM = new Set(['l_shoulder', 'l_elbow', 'l_wrist', 'r_shoulder', 'r_elbow', 'r_wrist'].map(n => bi[n])); const UH = new T.Box3().setFromObject(o), U = (UH.max.y - UH.min.y) / 1.62, Y0 = UH.min.y; const LEG = new Set(['l_thigh', 'l_knee', 'l_ankle', 'r_thigh', 'r_knee', 'r_ankle'].map(n => bi[n])); const inv = tj.matrixWorld.clone().invert(); const rigid = []; o.traverse(x => { if (x.isMesh && !x.isSkinnedMesh && x.geometry.attributes.position.count > 0) rigid.push(x); });
      const TP = tj.geometry.attributes.position, TSI = tj.geometry.attributes.skinIndex, TSW = tj.geometry.attributes.skinWeight, CELL = 0.03, grid = new Map(), tw = [];
      for (let i = 0; i < TP.count; i++) { const v = new T.Vector3().fromBufferAttribute(TP, i).applyMatrix4(tj.matrixWorld); tw.push(v); const k = Math.floor(v.x / CELL) + ',' + Math.floor(v.y / CELL) + ',' + Math.floor(v.z / CELL); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
      const nearTraje = v => { let bi_ = -1, bd = 0.025 * 0.025; const cx = Math.floor(v.x / CELL), cy = Math.floor(v.y / CELL), cz = Math.floor(v.z / CELL); for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (let z = cz - 1; z <= cz + 1; z++) { const l = grid.get(x + ',' + y + ',' + z); if (l) for (const i of l) { const d = tw[i].distanceToSquared(v); if (d < bd) { bd = d; bi_ = i; } } } return bi_; };
      const headRe = /cabeza|export001/i, tmp = new T.Vector3(), ab = new T.Vector3(), ap = new T.Vector3(), cp = new T.Vector3();
      for (const m of rigid) { const SK = /cuerpo001/i.test(m.name) ? SEG.filter(q => [bi.hip, bi.l_thigh, bi.r_thigh].includes(q.idx)) : SEG; const g = m.geometry.clone(); g.applyMatrix4(inv.clone().multiply(m.matrixWorld)); const pos = g.attributes.position, n = pos.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
        for (let i = 0; i < n; i++) { if (headRe.test(m.name)) { si[i * 4] = bi.neck; sw[i * 4] = 1; continue; }
          tmp.fromBufferAttribute(pos, i).applyMatrix4(tj.matrixWorld); const ds = []; for (const sg of SK) { ab.copy(sg.c).sub(sg.a); const l2 = ab.lengthSq() || 1; ap.copy(tmp).sub(sg.a); const t = Math.max(0, Math.min(1, ap.dot(ab) / l2)); cp.copy(sg.a).addScaledVector(ab, t); const dd = cp.distanceTo(tmp); ds.push([(ARM.has(sg.idx) && (tmp.y - Y0) / U < 1.12 && Math.abs(tmp.x) / U < 0.19) || (LEG.has(sg.idx) && (tmp.y - Y0) / U > 0.93 && !/cuerpo001/i.test(m.name)) ? dd + 0.4 * U : dd, sg.idx]);}
          ds.sort((x, y) => x[0] - y[0]); const top = ds.slice(0, 3); const d0 = top[0][0]; let tot = 0; const ws = top.map(([d, id]) => { const w = Math.pow(d0 / Math.max(d, 1e-6), 3); tot += w; return [id, w]; }); ws.forEach(([id, w], k) => { si[i * 4 + k] = id; sw[i * 4 + k] = w / tot; }); }
        if (/^cuerpo$/i.test(m.name)) { const c = new T.Vector3(); for (let i = 0; i < n; i++) { c.fromBufferAttribute(pos, i).applyMatrix4(tj.matrixWorld); const yy = (c.y - Y0) / U; if (yy > 0.7 && yy < 0.98 && Math.abs(c.x) / U < 0.16) { const f = yy > 0.9 ? 0.9 : 1 - 0.1 * Math.min(1, (yy - 0.7) / 0.2); const cx = 0, cz = 0.0; c.x = cx + (c.x) * f; c.z = (c.z - cz) * f + cz; c.applyMatrix4(inv); pos.setXYZ(i, c.x, c.y, c.z); } } pos.needsUpdate = true; }
        g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
        const mats = Array.isArray(m.material) ? m.material : [m.material]; if (/^cuerpo$/i.test(m.name)) mats.forEach(q => { if (q.map) { q.polygonOffset = true; q.polygonOffsetFactor = -6; q.polygonOffsetUnits = -6; } }); const sm = new T.SkinnedMesh(g, m.material); sm.name = m.name + '_skin'; sm.position.copy(tj.position); sm.quaternion.copy(tj.quaternion); sm.scale.copy(tj.scale); sm.frustumCulled = false; tj.parent.add(sm); sm.updateMatrixWorld(true); sm.bind(new T.Skeleton(skel.bones), sm.matrixWorld); m.visible = false; } }
    // normalise size: 1.62 m tall, feet on floor
    o.updateMatrixWorld(true); let box = new T.Box3().setFromObject(o); const s = 1.62 / box.getSize(new T.Vector3()).y; o.scale.multiplyScalar(s); o.updateMatrixWorld(true); box = new T.Box3().setFromObject(o); o.position.y -= box.min.y; o.position.x -= (box.min.x + box.max.x) / 2; o.position.z -= (box.min.z + box.max.z) / 2;
    const g = new T.Group(); g.add(o); g.updateMatrixWorld(true);
    // locate outer bones (the skinned bones are identity-rotation children of the real hierarchy)
    let sk = null; o.traverse(x => { if (x.isSkinnedMesh && !sk) sk = x; }); const byName = {}; o.traverse(x => { if (x.isBone && !byName[x.name]) byName[x.name] = x; }); // first hit = outer
    const bones = {}, A = new Map(), rest = new Map(); const wq = ob => ob.getWorldQuaternion(new T.Quaternion()), wp = ob => ob.getWorldPosition(new T.Vector3());
    for (const n in MAP) { const b = byName[n]; if (!b) continue; const ch = byName[CHILD[n]]; let qa = new T.Quaternion(); if (ch && /shoulder/.test(n)) { const dir = wp(ch).sub(wp(b)).normalize(); qa.setFromUnitVectors(dir, TARGET(n)); } bones[n] = { b, qa, aligned: /shoulder/.test(n), Wrest: wq(b), Lrest: b.quaternion.clone() }; }
    // aligned rest world for every object
    (function walk(ob, parentA) { let a; const m = bones[ob.name]; if (m && m.b === ob && m.aligned) a = m.qa.clone().multiply(m.Wrest); else a = parentA ? parentA.clone().multiply(ob.quaternion) : wq(ob); A.set(ob, a); ob.children.forEach(c => walk(c, a)); })(g, null);
    for (const n in bones) { const m = bones[n]; m.Ab = A.get(m.b); m.ApInv = A.get(m.b.parent).clone().invert(); }
    const ankles = { L: byName.l_ankle, R: byName.r_ankle }; const hRest = Math.min(wp(ankles.L).y, wp(ankles.R).y);
    cache = { group: g, obj: o, bones, ankles, hRest }; return cache;
  };
  // create a ModelRig bound to a Luna3D driver rig (driver supplies motion + physics + weapon)
  L.makeModelRig = function (driver) {
    const base = L.loadModel(); if (!base) return null;
    const inst = { driver, model: base.group.clone(true) };
    // cloning skinned meshes is fragile -> use the single cached instance instead
    inst.model = base.group; inst.base = base; driver.root.traverse(x => { if (x.isMesh) x.visible = false; }); driver.group.add(inst.model); driver.modelRig = inst; return inst;
  };
  const q1 = new T.Quaternion(), q2 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3();
  L.syncModel = function (driver) {
    const inst = driver.modelRig; if (!inst) return; const { bones, ankles, hRest } = inst.base, J = driver.J; inst.model.position.set(0, 0, 0); inst.model.updateMatrixWorld(true);
    for (const n in MAP) { const m = bones[n]; if (!m) continue; q1.identity(); for (const k of MAP[n]) q1.multiply(J[k].quaternion); m.b.quaternion.copy(m.ApInv).multiply(q1).multiply(m.Ab); }
    // hips offset (root joint is the pelvis) keeps feet planted like the driver
    driver.root.updateMatrixWorld(true); inst.model.updateMatrixWorld(true);
    const dy = Math.min(J.anL.getWorldPosition(v1).y, J.anR.getWorldPosition(v2).y) - .04; const my = Math.min(ankles.L.getWorldPosition(v1).y, ankles.R.getWorldPosition(v2).y); inst.model.position.y = (hRest + dy) - my + (driver.group.position.y * 0);
    inst.model.updateMatrixWorld(true);
    // weapon follows the model's hand: mount placed at model wrist + driver's wrist->palm offset, oriented like the driver's hand
    const w = driver.weaponObj, w2 = driver.weapon2; const wr = bones.r_wrist;
    if (!inst.mount) { inst.mount = new T.Group(); driver.group.add(inst.mount); inst.mount2 = new T.Group(); driver.group.add(inst.mount2); }
    const place = (mount, wobj, hand, wrBone) => { if (!wobj || !wrBone) { mount.visible = false; return; } mount.visible = true; if (wobj.parent !== mount) mount.add(wobj); const hold = driver.J && driver['hand' + hand].userData.holder; const hq = hold.getWorldQuaternion(q2), hp = hold.getWorldPosition(new T.Vector3()), dw = J['wr' + hand].getWorldPosition(new T.Vector3()); mount.position.copy(wrBone.getWorldPosition(v1)).add(hp.sub(dw)); mount.quaternion.copy(hq); };
    place(inst.mount, w, 'R', bones.r_wrist && bones.r_wrist.b); place(inst.mount2, w2, 'L', bones.l_wrist && bones.l_wrist.b);
  };
})(window);
