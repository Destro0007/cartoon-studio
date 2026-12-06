/* Studio team: rule-based departments that talk through a shared message board. No AI, offline. */
(function (root) {
  const S = { log: [] };
  root.ToonStudio = S;
  const board = { msgs: [] };
  const say = (from, to, type, data) => { const m = { from, to, type, data }; board.msgs.push(m); S.log.push(from + ' → ' + to + ': ' + type + ' ' + JSON.stringify(data)); return m; };
  const inbox = (name, type) => board.msgs.filter(m => (m.to === name || m.to === 'all') && (!type || m.type === type));

  const Director = {
    name: 'Director',
    plan(sc) {                                   // read the shot, ask each department for what the beat needs
      const hits = (sc.events || []).filter(e => e.type === 'impact');
      const fight = sc.act === 'fight' || hits.length > 0;
      say('Director', 'all', 'shot', { act: sc.act, frames: sc.frames, fight, hits: hits.map(h => Math.round(h.t * 24)) });
      hits.forEach((h, k) => say('Director', 'all', 'beat', { frame: Math.round(h.t * 24), weight: k === hits.length - 1 ? 'heavy' : 'normal', index: k }));
    }
  };
  const Physics = {
    name: 'Physics',
    run() {
      inbox('Physics', 'beat').forEach(m => {
        const b = m.data, heavy = b.weight === 'heavy';
        say('Physics', 'Director', 'timing', { frame: b.frame, windup: heavy ? 6 : 4, recoilPx: heavy ? 90 : 40, hitStop: heavy ? 4 : 2, shake: heavy ? 24 : 12 });
        say('Physics', 'Lighting', 'impact', { frame: b.frame, strength: heavy ? 1 : 0.6 });
      });
      say('Physics', 'all', 'rules', { feetOnGround: true, jointLimits: true });
    }
  };
  const Anatomy = {
    name: 'Anatomy',
    run() {
      const LIM = { elbow: [0, 2.6], knee: [0, 2.6], shoulder: [-2.6, 2.6], hip: [-1.6, 1.6], head: [-0.6, 0.6] };
      say('Anatomy', 'all', 'limits', LIM);
      inbox('Anatomy', 'beat').forEach(m => { const b = m.data; say('Anatomy', 'Director', 'hands', { from: b.frame - 6, to: b.frame - 1, state: 'open→fist' }); say('Anatomy', 'Director', 'hands', { from: b.frame + 1, to: b.frame + 8, state: 'fist→open' }); });
    }
  };
  const Camera = {
    name: 'Camera',
    run() {
      inbox('Camera', 'beat').forEach(m => { const b = m.data; say('Camera', 'Director', 'move', { from: b.frame - 4, to: b.frame, move: 'push-in', scale: b.weight === 'heavy' ? 1.2 : 1.1, angle: 'low' }); say('Camera', 'Director', 'move', { from: b.frame + 1, to: b.frame + 10, move: 'settle', scale: 1.0 }); });
    }
  };
  const Lighting = {
    name: 'Lighting',
    run() {
      say('Lighting', 'all', 'key', { dir: [-0.6, -0.8], rim: true, shadow: 'ground-contact' });
      inbox('Lighting', 'impact').forEach(m => say('Lighting', 'Director', 'flash', { frame: m.data.frame, strength: m.data.strength, frames: 3 }));
    }
  };
  const Effects = {
    name: 'Effects',
    run() {
      inbox('Effects', 'beat').forEach(m => { const b = m.data, h = b.weight === 'heavy'; say('Effects', 'Director', 'fx', { frame: b.frame, items: h ? ['impact-frame', 'shockwave', 'debris', 'ground-crack', 'speed-lines', 'text:BAM'] : ['shockwave', 'dust', 'speed-lines'] }); });
    }
  };
  const Faces = {
    name: 'Faces',
    run() {
      inbox('Faces', 'beat').forEach(m => { const b = m.data; say('Faces', 'Director', 'face', { who: 'attacker', from: b.frame - 8, to: b.frame + 6, expr: 'angry' }); say('Faces', 'Director', 'face', { who: 'defender', from: b.frame, to: b.frame + 10, expr: b.weight === 'heavy' ? 'shock' : 'hurt' }); });
    }
  };
  const Atmosphere = {
    name: 'Atmosphere',
    run() {
      const sh = inbox('Atmosphere', 'shot')[0]; if (!sh) return; say('Atmosphere', 'Director', 'weather', { rain: true, wind: sh.data.fight ? 1.4 : 0.6, fog: 0.15, lightning: sh.data.fight ? [Math.round(sh.data.frames * 0.5)] : [] });
    }
  };
  const Layout = {
    name: 'Layout',
    run() {
      const sh = inbox('Layout', 'shot')[0]; if (!sh) return;
      say('Layout', 'all', 'stage', { groundY: 420, fightGapPx: 260, attackerX: 390, defenderX: 650, rule: 'fighters never overlap: keep reach distance, step in before a hit' });
      say('Layout', 'Director', 'contact', { target: 'defender', point: 'face', maxReachPx: 200, solver: 'two-bone-IK' });
    }
  };
  const Editor = {
    name: 'Editor',
    run() {
      const hits = inbox('Editor', 'beat'); if (!hits.length) return;
      hits.forEach(m => say('Editor', 'Director', 'cut', { frame: m.data.frame + 1, to: m.data.index % 2 ? 'close-up' : 'wide', holdFrames: m.data.weight === 'heavy' ? 14 : 6 }));
    }
  };
  const Grading = {
    name: 'Grading',
    run() {
      const sh = inbox('Grading', 'shot')[0]; if (!sh) return;
      say('Grading', 'Director', 'grade', { look: sh.data.fight ? 'high-contrast night' : 'soft night', vignette: 0.35, grain: 0.06, bloom: sh.data.fight ? 0.25 : 0.1 });
    }
  };
  const Continuity = {                      // QA: checks the finished plan against the rules
    name: 'Continuity',
    check(plan) {
      const issues = [];
      plan.timing.forEach(t => { if (t.frame - t.windup < 0) issues.push('windup before frame 0 at hit ' + t.frame); });
      plan.camera.forEach(c => { if (c.to < c.from) issues.push('camera move ends before it starts at ' + c.from); });
      const f = plan.cuts.map(c => c.frame).sort((a, b) => a - b); for (let i = 1; i < f.length; i++) if (f[i] - f[i - 1] < 6) issues.push('cuts too close at ' + f[i - 1] + ' and ' + f[i]);
      say('Continuity', 'Director', 'report', { ok: !issues.length, issues }); return issues;
    }
  };
  // run one shot through the whole team and return a merged shot plan
  S.team = ['Director', 'Layout', 'Physics', 'Anatomy', 'Camera', 'Lighting', 'Effects', 'Faces', 'Atmosphere', 'Editor', 'Grading', 'Continuity'];
  S.plan = sc => {
    board.msgs = []; S.log = [];
    Director.plan(sc); [Layout, Physics, Anatomy, Camera, Lighting, Effects, Faces, Atmosphere, Editor, Grading].forEach(d => d.run());
    const plan = { cuts: [], timing: [], hands: [], camera: [], lights: [], fx: [], faces: [], weather: null, grade: null, contact: null, rules: {} };
    board.msgs.forEach(m => { if (m.to !== 'Director' && m.to !== 'all') return; const t = m.type;
      if (t === 'timing') plan.timing.push(m.data); else if (t === 'hands') plan.hands.push(m.data); else if (t === 'move') plan.camera.push(m.data); else if (t === 'flash') plan.lights.push(m.data); else if (t === 'fx') plan.fx.push(m.data); else if (t === 'face') plan.faces.push(m.data); else if (t === 'weather') plan.weather = m.data; else if (t === 'grade') plan.grade = m.data; else if (t === 'contact') plan.contact = m.data; else if (t === 'cut') plan.cuts.push(m.data); else if (t === 'stage') plan.rules.stage = m.data; else if (t === 'rules' || t === 'limits' || t === 'key') plan.rules[t] = m.data; });
    // conflict rule: camera moves must not overlap, later beat wins
    plan.camera.sort((a, b) => a.from - b.from).forEach((c, i, a) => { if (i && c.from < a[i - 1].to) a[i - 1].to = c.from - 1; });
    plan.issues = Continuity.check(plan); plan.log = S.log.slice(); return plan;
  };
})(typeof window !== 'undefined' ? window : this);
