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
  // run one shot through the whole team and return a merged shot plan
  S.plan = sc => {
    board.msgs = []; S.log = [];
    Director.plan(sc); [Physics, Anatomy, Camera, Lighting].forEach(d => d.run());
    const plan = { cuts: [], timing: [], hands: [], camera: [], lights: [], rules: {} };
    board.msgs.forEach(m => { if (m.to !== 'Director' && m.to !== 'all') return; const t = m.type;
      if (t === 'timing') plan.timing.push(m.data); else if (t === 'hands') plan.hands.push(m.data); else if (t === 'move') plan.camera.push(m.data); else if (t === 'flash') plan.lights.push(m.data); else if (t === 'rules' || t === 'limits' || t === 'key') plan.rules[t] = m.data; });
    // conflict rule: camera moves must not overlap, later beat wins
    plan.camera.sort((a, b) => a.from - b.from).forEach((c, i, a) => { if (i && c.from < a[i - 1].to) a[i - 1].to = c.from - 1; });
    plan.log = S.log.slice(); return plan;
  };
})(typeof window !== 'undefined' ? window : this);
