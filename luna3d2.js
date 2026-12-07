/* Luna3D motions, weapons, spring physics */
(function (G) {
  'use strict'; const T = G.THREE, L = G.Luna3D, PI = Math.PI, S = Math.sin, C = Math.cos;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = u => u * u * (3 - 2 * u), ph = (t, d) => (t % d) / d;
  // ---------- weapons ----------
  L.weapon = function (R, kind, hand) {
    if (R.weaponObj) { R.weaponObj.parent && R.weaponObj.parent.remove(R.weaponObj); R.weaponObj = null; }
    if (R.weapon2) { R.weapon2.parent && R.weapon2.parent.remove(R.weapon2); R.weapon2 = null; }
    R.weaponKind = kind || null; L.grip(R, 'R', 0); L.grip(R, 'L', 0); if (!kind || kind === 'none') return;
    const M = R.mats, mk = () => { const g = new T.Group(), add = (geo, mat, p, th) => { const m = new T.Mesh(geo, mat); m.position.set(p[0], p[1], p[2]); g.add(m); return m; };
      if (kind === 'staff') { add(new T.CylinderGeometry(.012, .012, 1.3, 10), M.wood, [0, .45, 0]); const c = add(new T.OctahedronGeometry(.055), M.glow, [0, 1.15, 0]); const ring = add(new T.TorusGeometry(.07, .009, 6, 20), M.gold, [0, 1.15, 0]); g.userData.glow = c; }
      else { const len = kind === 'longsword' ? .95 : kind === 'dagger' ? .3 : .85; add(new T.CylinderGeometry(.013, .013, .26, 10), M.wood, [0, -.03, 0]);
        const wrap = add(new T.CylinderGeometry(.0145, .0145, .2, 10), toon2(0x14141c), [0, -.03, 0]); add(new T.SphereGeometry(.018, 10, 8), M.gold, [0, -.17, 0]);
        add(new T.BoxGeometry(kind === 'katana' ? .07 : .12, .012, .035), M.gold, [0, .105, 0]);
        const bl = add(new T.BoxGeometry(.026, len, .007), M.steel, [0, .11 + len / 2, 0]); const tip = add(new T.ConeGeometry(.0135, .06, 4), M.steel, [0, .11 + len + .03, 0]); tip.scale.z = .27; tip.rotation.y = PI / 4;
        const ed = add(new T.BoxGeometry(.003, len, .009), new T.MeshBasicMaterial({ color: 0xffffff }), [.012, .11 + len / 2, 0]); }
      return g; };
    function toon2(c) { return new T.MeshToonMaterial({ color: c }); }
    const place = (k) => { const w = mk(); const holder = R['hand' + k].userData.holder; w.rotation.z = (k === 'R' ? 1 : -1) * 2.7; w.rotation.y = 0; holder.add(w); w.position.set(0, 0, 0); return w; };
    R.weaponObj = place('R'); if (kind === 'dual') R.weapon2 = place('L'); L.grip(R, 'R', .95); if (kind === 'dual') L.grip(R, 'L', .95);
    if (kind === 'katana' || kind === 'longsword') { /* two-handed support grip optional */ }
  };
  // ---------- poses ----------
  const ARM = { R: -1, L: 1 };
  function reset(R) { const J = R.J; for (const k in J) { const o = J[k]; if (o && o.rotation && !(R.springs.some(s => s.chain.includes(o)))) o.rotation.set(0, 0, 0); } if (J.hips) J.hips.position.x = 0, J.hips.position.z = 0; R.root.position.set(0, 0, 0); R.root.rotation.set(0, 0, 0); R.ground = true; R.pitch = 0; R.say = null; R.faceMod = null; }
  // arm: fwd (+ = raise forward), abd (+ = out/up sideways), elbow (+ = bend), roll
  const arm = (R, k, fwd, abd, bend, roll) => { const sh = R.J['sh' + k], el = R.J['el' + k], s = ARM[k]; sh.rotation.set(-fwd, roll || 0, s * abd); el.rotation.set(-bend, 0, 0); };
  const leg = (R, k, fwd, abd, bend, foot) => { const hp = R.J['hp' + k], kn = R.J['kn' + k], an = R.J['an' + k], s = ARM[k]; hp.rotation.set(-fwd, 0, s * abd); kn.rotation.set(bend, 0, 0); an.rotation.set(foot == null ? 0 : foot, 0, 0); };
  const stand = (R, t) => { const b = S(t * 2) * .012; R.J.chest.rotation.x = -b; R.J.head.rotation.x = b * .6; R.J.chest.rotation.z = S(t * .9) * .015; R.J.head.rotation.z = -S(t * .9) * .02; R.J.head.rotation.y = S(t * .6) * .05; R.J.hips.rotation.z = -S(t * .9) * .012; arm(R, 'R', .04 + b, .14, .3 + S(t * 1.3) * .03); arm(R, 'L', .04 - b, .14, .3 + S(t * 1.3 + 1) * .03); };
  const walkCycle = (R, t, sp, amp, run) => { const a = S(t * sp), a2 = S(t * sp + PI); const bendF = x => Math.max(0, x);
    leg(R, 'L', a * amp, 0, bendF(-C(t * sp + .5)) * (run ? 1.5 : .8) * amp * 1.2 + (a > 0 ? 0 : 0), 0); leg(R, 'R', a2 * amp, 0, bendF(-C(t * sp + PI + .5)) * (run ? 1.5 : .8) * amp * 1.2, 0);
    arm(R, 'L', a2 * amp * (run ? 1.3 : .9), .1, run ? 1.4 : .25 + (a2 > 0 ? .2 : 0)); arm(R, 'R', a * amp * (run ? 1.3 : .9), .1, run ? 1.4 : .25 + (a > 0 ? .2 : 0));
    R.J.hips.rotation.y = a * .14 * amp * 2; R.J.chest.rotation.y = -a * .18 * amp * 2; R.J.chest.rotation.x = run ? -.22 : -.04; R.J.head.rotation.x = run ? .15 : .03; R.root.position.y = Math.abs(C(t * sp)) * (run ? .06 : .018); R.ground = false; R.baseY = 0; R.root.position.y += 0; };
  const hold = (R, k, up, out) => { /* weapon arm raised to guard */ };
  const swordArm = (R, k, fwd, abd, bend, roll, wy) => { arm(R, k, fwd, abd, bend, roll); R.J['wr' + k].rotation.set(0, wy == null ? 0 : wy, 0); };
  L.MOTIONS = {
    idle: (R, t) => { stand(R, t); leg(R, 'L', 0, .03, 0); leg(R, 'R', 0, .03, 0); },
    walk: (R, t) => { walkCycle(R, t, 5.2, .42, false); R.travel = t * .9; },
    run: (R, t) => { walkCycle(R, t, 9.5, .85, true); R.travel = t * 2.8; },
    sprint: (R, t) => { walkCycle(R, t, 12, 1.0, true); R.J.chest.rotation.x = -.4; R.travel = t * 4; },
    jump: (R, t) => { const u = ph(t, 1.5), a = S(Math.min(1, u * 1.15) * PI), tk = clamp(u / .22, 0, 1) * (u < .22 ? 1 : 0) + (u > .85 ? (u - .85) / .15 : 0); R.ground = false; R.root.position.y = a * .75 - (u < .2 ? .09 * S(u / .2 * PI) : 0); const air = a > .08 ? 1 : 0;
      leg(R, 'L', .5 * air + .3 * (1 - air), 0, 1.1 * air + .6 * (u < .2 ? 1 : 0), 0); leg(R, 'R', .8 * air + .3 * (1 - air), 0, 1.3 * air + .6 * (u < .2 ? 1 : 0), 0); arm(R, 'L', 1.0 * air - .4 * (1 - air), .7 * air + .1, .55 + .3 * air); arm(R, 'R', 1.0 * air - .4 * (1 - air), .7 * air + .1, .55 + .3 * air); R.J.chest.rotation.x = -.1 * air; },
    doublejump: (R, t) => { L.MOTIONS.jump(R, t * 1.3); },
    land: (R, t) => { const k = Math.max(0, 1 - t / .7); leg(R, 'L', .6 * k, .1, 1.2 * k); leg(R, 'R', .6 * k, .1, 1.2 * k); arm(R, 'L', -.5 * k, .6 * k, .3); arm(R, 'R', -.5 * k, .6 * k, .3); R.J.chest.rotation.x = -.3 * k; R.J.head.rotation.x = .2 * k; },
    wave: (R, t) => { stand(R, t); arm(R, 'R', .1, 2.5, 1.0 + S(t * 9) * .4, 0); R.J.shR.rotation.z = -(2.35 + S(t * 9) * .05); R.J.head.rotation.z = .07; R.J.wrR.rotation.z = S(t * 9) * .3; leg(R, 'L', 0, .04, 0); leg(R, 'R', 0, .04, 0); },
    bow: (R, t) => { const u = ph(t, 2.4), k = u < .35 ? sm(u / .35) : u < .65 ? 1 : 1 - sm((u - .65) / .35); R.J.spine.rotation.x = -.7 * k; R.J.chest.rotation.x = -.5 * k; R.J.head.rotation.x = .3 * k; arm(R, 'L', -.2 * k, .05, .05); arm(R, 'R', -.2 * k, .05, .05); R.J.shL.rotation.set(.1, 0, .2); R.J.shR.rotation.set(.1, 0, -.2); R.J.hips.rotation.x = -.1 * k; leg(R, 'L', 0, .02, 0); leg(R, 'R', 0, .02, 0); },
    dance: (R, t) => { const b = S(t * 6); R.root.position.y = Math.abs(b) * .035; R.ground = false; R.J.hips.rotation.y = S(t * 3) * .35; R.J.chest.rotation.y = -S(t * 3) * .3; R.J.chest.rotation.z = S(t * 3) * .1; R.J.head.rotation.z = -S(t * 3) * .15; arm(R, 'R', .2, 1.9 + S(t * 6) * .3, 1.0 + S(t * 6) * .3); arm(R, 'L', .2, 1.9 + S(t * 6 + 1.5) * .3, 1.0 + S(t * 6 + 1.5) * .3); leg(R, 'L', b * .35, .08, Math.max(0, -b) * .6); leg(R, 'R', -b * .35, .08, Math.max(0, b) * .6); R.faceMod = 'laugh'; },
    cheer: (R, t) => { const j = Math.abs(S(t * 6)); R.ground = false; R.root.position.y = j * .06; arm(R, 'L', 0, 2.9, .2); arm(R, 'R', 0, 2.9, .2); leg(R, 'L', 0, .1, j * .3); leg(R, 'R', 0, .1, j * .3); R.J.head.rotation.x = -.15; R.faceMod = 'laugh'; },
    victory: (R, t) => { stand(R, t); arm(R, 'R', 0, 2.95, .2); arm(R, 'L', .5, .4, 1.4); R.J.chest.rotation.x = .12; R.J.head.rotation.x = -.15; R.J.head.rotation.z = .1; leg(R, 'L', .1, .05, 0); leg(R, 'R', -.12, .12, .08); R.faceMod = 'happy'; },
    clap: (R, t) => { stand(R, t); const k = (S(t * 12) + 1) / 2; arm(R, 'R', 1.0, .05 + .25 * k, 1.5); arm(R, 'L', 1.0, .05 + .25 * k, 1.5); R.J.shR.rotation.y = .5 - .3 * k; R.J.shL.rotation.y = -.5 + .3 * k; R.faceMod = 'happy'; },
    salute: (R, t) => { stand(R, t); arm(R, 'R', .9, .65, 2.4); R.J.shR.rotation.y = .5; arm(R, 'L', 0, .08, .05); R.J.chest.rotation.x = .05; },
    point: (R, t) => { stand(R, t); arm(R, 'R', 1.5, .1, .05); R.J.chest.rotation.y = -.15; },
    think: (R, t) => { stand(R, t); arm(R, 'R', 1.3, .35, 2.4); R.J.shR.rotation.y = .6; arm(R, 'L', .6, .25, 1.6); R.J.head.rotation.z = .15; R.J.head.rotation.x = .1; R.faceMod = 'shy'; },
    shrug: (R, t) => { stand(R, t); const k = Math.abs(S(t * 2.5)); arm(R, 'R', .3, .7, 1.6); arm(R, 'L', .3, .7, 1.6); R.J.shR.position.y = .16 + .02 * k; R.J.shL.position.y = .16 + .02 * k; R.J.head.rotation.z = .1; },
    facepalm: (R, t) => { stand(R, t); arm(R, 'R', 1.5, .2, 2.6); R.J.shR.rotation.y = .6; R.J.head.rotation.x = .3; R.faceMod = 'sad'; },
    hug: (R, t) => { stand(R, t); arm(R, 'R', 1.1, .3, 2.0); arm(R, 'L', 1.1, .3, 2.0); R.J.shR.rotation.y = .9; R.J.shL.rotation.y = -.9; R.J.head.rotation.z = .12; R.faceMod = 'shy'; },
    cower: (R, t) => { R.J.chest.rotation.x = -.35; R.J.spine.rotation.x = -.2; arm(R, 'R', 1.2, .3, 2.5); arm(R, 'L', 1.2, .3, 2.5); leg(R, 'L', .5, .08, 1.0); leg(R, 'R', .35, .08, .9); R.J.head.rotation.x = .2; R.J.head.rotation.y = S(t * 3) * .1; R.faceMod = 'scared'; },
    nod: (R, t) => { stand(R, t); R.J.head.rotation.x = S(t * 7) * .22; R.faceMod = 'happy'; },
    stretch: (R, t) => { stand(R, t); const k = sm(clamp(S(t * 1.5) * .5 + .5, 0, 1)); arm(R, 'R', 0, 2.9 * k, .1); arm(R, 'L', 0, 2.9 * k, .1); R.J.chest.rotation.x = .2 * k; R.J.head.rotation.x = -.2 * k; R.faceMod = 'sleepy'; },
    cry: (R, t) => { stand(R, t); arm(R, 'R', 1.5, .2, 2.7); arm(R, 'L', 1.5, .2, 2.7); R.J.shR.rotation.y = .6; R.J.shL.rotation.y = -.6; R.J.head.rotation.x = .3 + S(t * 9) * .04; R.J.chest.rotation.x = -.1 + S(t * 9) * .03; R.faceMod = 'cry'; },
    turn: (R, t) => { stand(R, t); R.root.rotation.y = t * 2.2; leg(R, 'L', 0, .04, 0); leg(R, 'R', 0, .04, 0); },
    spin: (R, t) => { R.ground = false; R.root.rotation.y = t * 9; R.root.position.y = Math.abs(S(t * 3)) * .1; arm(R, 'R', 0, 1.5, .1); arm(R, 'L', 0, 1.5, .1); leg(R, 'L', .2, .1, .5); leg(R, 'R', -.2, .1, .3); if (R.weaponKind) { swordArm(R, 'R', 1.2, .3, .15, 0, PI / 2); } },
    punch: (R, t) => { const u = ph(t, .9), k = u < .3 ? sm(u / .3) : u < .5 ? 1 : 1 - sm((u - .5) / .4); stand(R, t); arm(R, 'R', 1.5 * k + .3 * (1 - k), .05, 2.2 * (1 - k) + .05); arm(R, 'L', .8, .3, 2.2); R.J.chest.rotation.y = -.5 * k + .2; R.J.hips.rotation.y = -.2 * k; leg(R, 'L', .35, .05, .3); leg(R, 'R', -.3, .1, .25); R.faceMod = 'angry'; },
    kick: (R, t) => { const u = ph(t, 1.2), k = u < .3 ? sm(u / .3) : u < .55 ? 1 : 1 - sm((u - .55) / .35); stand(R, t); leg(R, 'R', 1.45 * k, .1, .25 * (1 - k) + .08, .5 * k); leg(R, 'L', 0, .05, .12 * k); R.J.chest.rotation.x = .18 * k; arm(R, 'L', .5, 1.1, .6); arm(R, 'R', .6, 1.3, .4); R.J.hips.rotation.x = .0; R.faceMod = 'angry'; },
    flykick: (R, t) => { const u = ph(t, 1.6), a = S(clamp(u * 1.15, 0, 1) * PI); R.ground = false; R.root.position.y = .1 + a * .6; R.root.rotation.x = 0; leg(R, 'R', 1.5 * a, .08, .1, .6 * a); leg(R, 'L', -.2 * a, .1, 1.5 * a); R.J.chest.rotation.x = .35 * a; arm(R, 'L', .4, 1.4 * a, .7); arm(R, 'R', -.3, 1.2 * a, .5); R.faceMod = 'angry'; },
    uppercut: (R, t) => { const u = ph(t, 1.0), k = u < .3 ? sm(u / .3) : u < .5 ? 1 : 1 - sm((u - .5) / .4); stand(R, t); arm(R, 'R', 3.0 * k, .1, 1.2 * (1 - k) + .1); R.J.chest.rotation.x = .05 * k; leg(R, 'L', .2, .05, .3); leg(R, 'R', -.2, .1, .2 + .3 * (1 - k)); R.root.position.y = k * .05; R.ground = false; R.faceMod = 'angry'; },
    block: (R, t) => { stand(R, t); arm(R, 'R', 1.5, .25, 2.5); arm(R, 'L', 1.5, .25, 2.5); R.J.shR.rotation.y = .5; R.J.shL.rotation.y = -.5; leg(R, 'L', .35, .05, .35); leg(R, 'R', -.25, .1, .3); R.J.chest.rotation.x = -.12; R.faceMod = 'angry'; },
    dodge: (R, t) => { const u = ph(t, 1.3), k = S(clamp(u * 2, 0, 1) * PI); stand(R, t); R.root.position.x = k * .35; R.root.rotation.z = -k * .35; R.J.chest.rotation.z = k * .2; leg(R, 'L', .1, .2, .5 * k); leg(R, 'R', 0, .3, .2); arm(R, 'L', .3, 1.0, .5); arm(R, 'R', .3, 1.0, .5); R.faceMod = 'surprised'; },
    hit: (R, t) => { const k = Math.max(0, 1 - t * 2.2); stand(R, t); R.J.chest.rotation.x = .4 * k; R.J.head.rotation.x = -.5 * k; arm(R, 'L', -.3 * k, .8 * k, .2); arm(R, 'R', -.3 * k, .8 * k, .2); R.root.position.z = -.15 * k; R.faceMod = 'cry'; },
    fall: (R, t) => { const k = sm(clamp(t / .9, 0, 1)); R.ground = false; R.root.rotation.x = -PI / 2 * k; R.root.position.y = .1 * k + .05 * (1 - k) * 0; R.root.position.z = -.35 * k; arm(R, 'L', 0, .8 * k, .3); arm(R, 'R', 0, .8 * k, .3); leg(R, 'L', 0, .1 * k, .2); leg(R, 'R', 0, .2 * k, .3); R.faceMod = 'cry'; },
    getup: (R, t) => { L.MOTIONS.fall(R, Math.max(0, .9 - t)); },
    powerup: (R, t) => { stand(R, t); const k = S(t * 10); arm(R, 'L', .3, 1.0 + k * .1, 1.2); arm(R, 'R', .3, 1.0 - k * .1, 1.2); leg(R, 'L', .15, .2, .2); leg(R, 'R', -.1, .3, .2); R.J.head.rotation.x = -.2; R.J.chest.rotation.x = .1; R.root.position.y = .03 + Math.abs(k) * .01; R.ground = false; R.faceMod = 'angry'; R.aura = 1; },
    // ----- sword combat (right hand) -----
    guard: (R, t) => { stand(R, t); swordArm(R, 'R', 1.25, .3, 1.5, 0, PI * .5); arm(R, 'L', .5, .45, 1.4); leg(R, 'L', .35, .08, .35); leg(R, 'R', -.3, .12, .3); R.J.hips.rotation.y = -.35; R.J.chest.rotation.y = .1; R.faceMod = 'angry'; },
    slash: (R, t, o) => { const u = ph(t, 1.3), k = u < .32 ? sm(u / .32) : u < .5 ? 1 + 0 : u < .72 ? 1 - sm((u - .5) / .22) : 0, s = u < .32 ? 0 : u < .5 ? sm((u - .32) / .18) : 1 - sm(clamp((u - .6) / .35, 0, 1)); const rev = o && o.rev;
      stand(R, t); const wind = u < .32 ? sm(u / .32) : 0, cut = u >= .32 && u < .5 ? sm((u - .32) / .18) : u >= .5 ? 1 : 0, rec = u > .65 ? sm((u - .65) / .35) : 0;
      const fwd = rev ? 1.0 + 1.6 * (1 - cut) * (u < .5 ? 1 : 0) : 3.0 * wind * (1 - cut) + 1.1 * cut * (1 - rec); const ab = rev ? .2 + .9 * (1 - cut) : .3;
      swordArm(R, 'R', clamp(rev ? (u < .32 ? .2 + .8 * wind : 1.9 - 1.5 * cut) : (3.0 * wind * (1 - cut) + 1.3 * cut), 0, 3.1) * (1 - rec) + .3 * rec, rev ? .9 - .6 * cut : .25, rev ? .5 : 1.0 - .7 * cut, 0, PI * .5);
      arm(R, 'L', .6 * (1 - cut) + .3, .5, 1.4); R.J.chest.rotation.y = (rev ? .6 : -.5) * wind + (rev ? -.8 : .9) * cut * (1 - rec); R.J.hips.rotation.y = -R.J.chest.rotation.y * .4; R.J.chest.rotation.x = -.1 + .35 * cut * (1 - rec);
      leg(R, 'L', .4 + .2 * cut, .08, .45, 0); leg(R, 'R', -.35, .12, .3); R.root.position.x = .0; R.faceMod = 'angry'; R.trail = cut > 0 && cut < 1 ? 1 : 0; },
    slash2: (R, t) => { L.MOTIONS.slash(R, t, { rev: true }); },
    thrust: (R, t) => { const u = ph(t, 1.2), k = u < .3 ? sm(u / .3) : u < .5 ? 1 : 1 - sm((u - .5) / .4); stand(R, t); swordArm(R, 'R', 1.2 + .35 * k, .15, 2.3 * (1 - k) + .15, 0, PI * .5); arm(R, 'L', .4, .55, 1.4); R.J.chest.rotation.y = -.3 + .5 * k * -1 + .3; R.J.chest.rotation.x = .12 * k; R.wpnRot = 3.05; leg(R, 'L', .55 * k + .2, .08, .55 * k); leg(R, 'R', -.5 * k, .1, .2); R.root.position.z = .12 * k; R.faceMod = 'angry'; },
    combo: (R, t) => { const n = Math.floor(t / 1.3) % 3; (n === 1 ? L.MOTIONS.slash2 : n === 2 ? L.MOTIONS.thrust : L.MOTIONS.slash)(R, t); },
  };

  // ---------- motion-capture playback (data learned from the Mixamo mannequin clips) ----------
  const QZ = { L: new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI / 2), R: new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -Math.PI / 2) };
  const _a = new T.Quaternion(), _b = new T.Quaternion(), _w = {};
  function mcQ(c, bone, f0, f1, u, out) { const a = c.q[bone]; _a.set(a[f0 * 4] / 1000, a[f0 * 4 + 1] / 1000, a[f0 * 4 + 2] / 1000, a[f0 * 4 + 3] / 1000).normalize(); _b.set(a[f1 * 4] / 1000, a[f1 * 4 + 1] / 1000, a[f1 * 4 + 2] / 1000, a[f1 * 4 + 3] / 1000).normalize(); return out.slerpQuaternions(_a, _b, u); }
  // opt: {loop:bool, speed:number}
  L.mocap = function (R, name, t, opt) {
    const c = window.MOCAP && window.MOCAP[name]; if (!c) return false; opt = opt || {}; const sp = opt.speed || 1; let tt = t * sp; tt = opt.loop === false ? Math.min(tt, c.dur) : (tt % c.dur); const fr = tt / c.dur * (c.n - 1), f0 = Math.floor(fr), f1 = Math.min(c.n - 1, f0 + 1), u = fr - f0, J = R.J;
    const W = {}; const get = (b, k) => (W[b + k] || (W[b + k] = mcQ(c, b, f0, f1, u, new T.Quaternion())));
    const hips = get('Hips', ''), spine = get('Spine1', ''), chest = get('Spine2', ''), neck = get('Neck', ''), head = get('Head', '');
    const loc = (o, parentW, w) => { o.quaternion.copy(parentW).invert().multiply(w); };
    loc(J.hips, new T.Quaternion(), hips); loc(J.spine, hips, spine); loc(J.chest, spine, chest); loc(J.neck, chest, neck); loc(J.head, neck, head);
    for (const k of ['L', 'R']) { const side = k === 'L' ? 'Left' : 'Right', Q = QZ[k];
      const sh = get(side + 'Arm', '').clone().multiply(Q), el = get(side + 'ForeArm', '').clone().multiply(Q), wr = get(side + 'Hand', '').clone().multiply(Q);
      loc(J['sh' + k], chest, sh); loc(J['el' + k], sh, el); loc(J['wr' + k], el, wr);
      const hp = get(side + 'UpLeg', ''), kn = get(side + 'Leg', ''), an = get(side + 'Foot', ''); loc(J['hp' + k], hips, hp); loc(J['kn' + k], hp, kn); loc(J['an' + k], kn, an); }
    if (c.hy && c.hy.length) { const hy = c.hy[f0] + (c.hy[f1] - c.hy[f0]) * u; J.hips.position.y = .82 + hy * .96; }
    return true; };
  const mcWrap = (name, clip, o) => { const old = L.MOTIONS[name]; L.MOTIONS[name] = (R, t) => { if (!(window.MOCAP && L.mocap(R, clip, t, o))) { if (old) old(R, t); return; } if (o && o.travel) R.travel = t * o.travel; }; };
  mcWrap('walk', 'Walk', { travel: 1.1 }); mcWrap('run', 'Run', { travel: 3 }); mcWrap('sprint', 'Run', { speed: 1.35, travel: 4.2 }); mcWrap('punch', 'Punch', {}); mcWrap('kick', 'Kick', {}); mcWrap('hit', 'Hit Reaction', {}); mcWrap('fall', 'Death', { loop: false }); mcWrap('bow', 'Bow', {}); mcWrap('dance', 'Dance', {});
  [['sneak', 'Sneak', { travel: .5 }], ['pickup', 'Pick Up', {}], ['throw', 'Throw', {}], ['push', 'Push', {}], ['squat', 'Squat', {}], ['pushup', 'Push Up', {}], ['plank', 'Plank', {}], ['lookaround', 'Look Around', {}], ['talkphone', 'Talking On Phone', {}], ['backwalk', 'Walk Backward', {}]].forEach(([n, c, o]) => mcWrap(n, c, o));
  L.MOTIONS.sword = L.MOTIONS.guard;
  // ---------- apply + physics ----------
  const v3 = new T.Vector3(), q = new T.Quaternion(), tmp = new T.Vector3();
  L.update = function (R, motion, t, dt) {
    dt = clamp(dt || 1 / 60, 1 / 240, 1 / 20); const st = R.state; const J = R.J;
    // reset transforms we drive
    for (const k in J) { const o = J[k]; if (!o.rotation || R.springs.some(s => s.chain.includes(o))) continue; o.rotation.set(0, 0, 0); } J.shR.position.y = J.shL.position.y = .16; J.hips.position.set(0, .82, 0);
    R.root.position.set(0, 0, 0); R.root.rotation.set(0, 0, 0); R.ground = true; R.faceMod = null; R.travel = 0; R.aura = 0; R.trail = 0; R.wpnRot = null; R.snap = !st.hadFrame; st.hadFrame = 1;
    const fn = L.MOTIONS[motion] || L.MOTIONS.idle; fn(R, t); const _wr = R.wpnRot;
    // joint smoothing: every joint eases toward its target (follow-through + soft blends between poses)
    const TAU = { spine: .07, chest: .08, neck: .09, head: .1, shL: .07, shR: .07, elL: .09, elR: .09, wrL: .14, wrR: .14, hpL: .05, hpR: .05, knL: .06, knR: .06, anL: .08, anR: .08 };
    for (const k in TAU) { const o = J[k]; if (!o) continue; const c = o.userData.cur || (o.userData.cur = { x: o.rotation.x, y: o.rotation.y, z: o.rotation.z }); const a = R.snap ? 1 : 1 - Math.exp(-dt / TAU[k]); c.x += (o.rotation.x - c.x) * a; c.y += (o.rotation.y - c.y) * a; c.z += (o.rotation.z - c.z) * a; o.rotation.set(c.x, c.y, c.z); }
    // soft hands: relaxed finger curl, wrists trail the forearm
    if (!R.weaponKind || R.weaponKind === 'none') { const sw = (S(t * 1.7) + 1) * .05; L.grip(R, 'R', .22 + sw); L.grip(R, 'L', .22 + sw * .8);
      const HP = { punch: ['fist', 'fist'], uppercut: ['fist', 'fist'], block: ['fist', 'fist'], guard: ['fist', 'fist'], cheer: ['fist', 'fist'], powerup: ['fist', 'fist'], victory: ['peace', 'fist'], point: ['point', 'relaxed'], wave: ['open', 'open'], salute: ['open', 'relaxed'], clap: ['open', 'open'], stretch: ['open', 'open'], hug: ['open', 'open'], flykick: ['fist', 'fist'], dance: ['open', 'open'] }[motion];
      if (HP) { const cur = R._hp || (R._hp = { R: L.HAND_POSES.relaxed.slice(), L: L.HAND_POSES.relaxed.slice() }); [['R', HP[0]], ['L', HP[1]]].forEach(([k, nm]) => { const tg = L.HAND_POSES[nm], c = cur[k]; for (let i = 0; i < 5; i++) c[i] += (tg[i] - c[i]) * Math.min(1, dt * 14); L.curl(R, k, c); }); } else if (R._hp) { R._hp.R = L.HAND_POSES.relaxed.slice(); R._hp.L = L.HAND_POSES.relaxed.slice(); } }
    for (const k of ['R', 'L']) { const w = J['wr' + k]; w.rotation.x += -J['el' + k].rotation.x * .12 * 0 - (J['sh' + k].userData.cur ? (J['sh' + k].rotation.x - (J['sh' + k].userData.cur.x)) * 0 : 0) + .12; w.rotation.z += (k === 'L' ? -1 : 1) * .06; }
    if (R.weaponKind && R.weaponKind !== 'none') { for (const k of ['R', 'L']) { /* keep grip */ } }
    if (R.weaponObj) R.weaponObj.rotation.z = R.wpnRot != null ? R.wpnRot : 2.7; if (R.weapon2) R.weapon2.rotation.z = -(R.wpnRot != null ? R.wpnRot : 2.7); R.wpnRot = null;
    // ground contact: raise/lower root so lowest foot touches floor (grounded motions)
    R.root.updateMatrixWorld(true);
    if (R.ground) { let low = 9; for (const k of ['anR', 'anL']) { J[k].getWorldPosition(v3); low = Math.min(low, v3.y - R.root.getWorldPosition(tmp).y * 0); } R.root.position.y += (.036 - low) * (R.group.position.y * 0 + 1); }
    R.group.updateMatrixWorld(true);
    // expression + blink
    const want = R.faceMod && !R.forceFace ? R.faceMod : R.face.expr; st.blinkT -= dt; let open = 1; if (st.blinkT < 0) { open = 0; if (st.blinkT < -.12) st.blinkT = 1.6 + Math.random() * 2.5; } const key = (R.faceMod || R.face.expr) + (open ? 'o' : 'c') + (R.talkOpen || '');
    if (st.faceKey !== key) { st.faceKey = key; const e = L.EXPR[R.faceMod && !R.forceFace ? R.faceMod : R.face.expr] || L.EXPR.neutral; const base = R.face; const saveOpen = base.open; Object.assign(base, { happyEyes: 0, wink: null, brow: 0, surprise: 0, tears: 0, blush: 0, mouth: 'smile', open: 1 }, e, R.faceExtra || {}); if (!open) base.open = 0; if (R.talkOpen) { base.mouth = 'open'; base.talk = R.talkOpen; } L.refreshFace(R); }
    // physics
    R.group.getWorldPosition(v3); const g = R.group; head_vel(R, dt);
    const H = R.hairGroup; H.updateMatrixWorld(true);
    for (const s of R.springs) { const c0 = s.chain[0]; c0.parent.updateMatrixWorld(true); const wq = c0.parent.getWorldQuaternion(q).invert(); const gl = tmp.set(0, -1, 0).applyQuaternion(wq); const al = v3.copy(st.acc).applyQuaternion(wq);
      for (let i = 0; i < s.chain.length; i++) { const seg = s.chain[i]; let tx, tz;
        if (i === 0) { tx = Math.atan2(-gl.z, -gl.y) * .55 * s.w + (s.base0x || 0) + (al.z * .012 * s.w); tz = Math.atan2(gl.x, -gl.y) * .55 * s.w + (al.x * -.012 * s.w); } else { tx = s.ang[i - 1][0] * .45 + al.z * .008 * s.w; tz = s.ang[i - 1][1] * .45 - al.x * .008 * s.w; }
        const rx0 = i === 0 ? (seg.userData.rx0 == null ? (seg.userData.rx0 = seg.rotation.x) : seg.userData.rx0) : 0, rz0 = i === 0 ? (seg.userData.rz0 == null ? (seg.userData.rz0 = seg.rotation.z) : seg.userData.rz0) : 0;
        const a = s.ang[i], v = s.vel[i]; const ttx = clamp(tx, -1.2, 1.2) + rx0 * .5, ttz = clamp(tz, -1.2, 1.2) + rz0 * .5;
        v[0] += (s.k * (ttx - a[0]) - s.d * v[0]) * dt; v[1] += (s.k * (ttz - a[1]) - s.d * v[1]) * dt; a[0] += v[0] * dt; a[1] += v[1] * dt; seg.rotation.x = a[0]; seg.rotation.z = a[1]; } }
    // skirt
    const fl = (k) => { const h = J['hp' + k]; return { f: -h.rotation.x, a: h.rotation.z * (k === 'L' ? 1 : -1) }; }, lf = fl('L'), rf = fl('R'); const vy = st.vel.y;
    for (const sp of R.skirtPanels) { const dx = S(sp.a), dz = C(sp.a); let lift = 0; for (const [fo, k] of [[lf, 1], [rf, -1]]) { const lx = S(fo.a) * k; lift = Math.max(lift, lx * dx + S(fo.f) * dz, Math.abs(fo.a) * .9 * Math.abs(dx) * 0 + Math.abs(fo.a) * .8, Math.abs(fo.f) * .45); }
      const target = -(.1 + clamp(lift, 0, 1.2) * .9 + clamp(vy, -2, 4) * .05 + clamp(-st.acc.y * .004, -.2, .3)); sp.vx += (90 * (target - sp.ang) - 11 * sp.vx) * dt; sp.ang += sp.vx * dt; sp.ang = clamp(sp.ang, -1.3, .3); }
    const cap = []; { R.skirtMesh.parent.updateWorldMatrix(true, false); const sk = R.skirtMesh.parent; for (const k of ['L', 'R']) { const a = sk.worldToLocal(J['hp' + k].getWorldPosition(new T.Vector3())), b = sk.worldToLocal(J['kn' + k].getWorldPosition(new T.Vector3())); const ab = b.clone().sub(a); cap.push({ a, b: ab, l2: ab.lengthSq() || 1, r0: .056, r1: .04 }); } }
    const P3 = new T.Vector3(), V2 = new T.Vector3(), V3 = new T.Vector3();
    { const m = R.skirtMesh, pos = m.geometry.attributes.position, base = m.userData.base, N = R.skirtPanels.length; for (let v = 0; v < pos.count; v++) { const bx = base[v * 3], by = base[v * 3 + 1], bz = base[v * 3 + 2]; const h = clamp(-by / .25, 0, 1); const a = Math.atan2(bx, bz), f = ((a < 0 ? a + PI * 2 : a) / (PI * 2)) * N, i0 = Math.floor(f) % N, i1 = (i0 + 1) % N, w = f - Math.floor(f); const fa = -(R.skirtPanels[i0].ang * (1 - w) + R.skirtPanels[i1].ang * w);
        const r = .108 + h * h * .03 + h * fa * .16, y = by * (1 - .18 * fa * h); const sc = r / .108; const pt = P3.set(bx * sc, y, bz * sc); for (const c of cap) { const ab = c.b, ap = V2.copy(pt).sub(c.a), tt = clamp(ap.dot(ab) / c.l2, 0, 1); const q2 = V3.copy(c.a).addScaledVector(ab, tt), d = V2.copy(pt).sub(q2), dl = d.length(), rr = c.r0 + (c.r1 - c.r0) * tt + .014; if (dl < rr && dl > 1e-5) pt.copy(q2).addScaledVector(d, rr / dl); } pos.setXYZ(v, pt.x, pt.y, pt.z); } pos.needsUpdate = true; m.geometry.computeVertexNormals(); }
    // root travel + shadow
    R.shadow.position.set(R.root.position.x, .004, R.root.position.z); R.shadow.scale.setScalar(1 - clamp(R.root.position.y * .6, 0, .5)); R.shadow.material.opacity = 1 - clamp(R.root.position.y, 0, .6);
  };
  function head_vel(R, dt) { const st = R.state; const p = R.J.head.getWorldPosition(new T.Vector3()); if (!st.has) { st.has = 1; st.last.copy(p); st.vel.set(0, 0, 0); st.acc = new T.Vector3(); return; } const nv = p.clone().sub(st.last).divideScalar(dt); nv.clampLength(0, 8); const a = nv.clone().sub(st.vel).divideScalar(dt); a.clampLength(0, 120); st.acc.lerp(a, .5); st.vel.lerp(nv, .6); st.last.copy(p); }
})(window);
