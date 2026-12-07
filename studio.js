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
      say('Physics', 'all', 'rules', {
        groundContact: 'lowest foot pixel is snapped to the ground line every frame (except jump, fall, startle hop)',
        plantedFeet: 'feet do not slide during stand/block/punch/kick; the torso leans instead (max 10 px step)',
        jointLimits: 'elbows and knees bend 0..2.6 rad one way only',
        weight: 'heavy hit = longer windup, longer hit-stop, bigger shake and recoil than a normal hit',
        momentum: 'knockback decelerates with friction; no instant stop',
        gravity: 'jumps and hops follow a parabola, landing squashes the body',
        contact: 'at a hit the fighters are within reach; fists land on the body, not through it'
      });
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
  const Sound = {
    name: 'Sound',
    run() { inbox('Sound', 'beat').forEach(m => { const b = m.data, h = b.weight === 'heavy'; say('Sound', 'Director', 'sfx', { frame: b.frame - 3, name: 'whoosh' }); say('Sound', 'Director', 'sfx', { frame: b.frame, name: h ? 'heavy-impact' : 'punch', duck: h ? 'music -6dB for 12 frames' : null }); }); const sh = inbox('Sound', 'shot')[0]; if (sh) say('Sound', 'Director', 'bed', { loop: 'rain', level: sh.data.fight ? 0.35 : 0.5 }); }
  };
  const Music = {
    name: 'Music',
    run() { const sh = inbox('Music', 'shot')[0]; if (!sh) return; say('Music', 'Director', 'score', { mood: sh.data.fight ? 'tense-drums' : 'calm-pad', bpm: sh.data.fight ? 140 : 70, hits: sh.data.hits, rule: 'accent drums on hit frames, drop out on the heavy hit' }); }
  };
  const Pose = {
    name: 'Pose',
    run() { inbox('Pose', 'beat').forEach(m => { const b = m.data; say('Pose', 'Director', 'pose', { frame: b.frame - 6, key: 'windup' }); say('Pose', 'Director', 'pose', { frame: b.frame, key: b.weight === 'heavy' ? 'extreme-hit' : 'hit', holdFrames: b.weight === 'heavy' ? 4 : 2, smear: true }); say('Pose', 'Director', 'pose', { frame: b.frame + 8, key: 'recover' }); }); say('Pose', 'all', 'poseRule', { source: 'drawn key poses if available, else rig pose', inbetween: 'RIFE or pure-code' }); }
  };
  const Cloth = {
    name: 'Cloth',
    run() { inbox('Cloth', 'beat').forEach(m => say('Cloth', 'Director', 'sway', { from: m.data.frame, to: m.data.frame + 18, parts: ['hair', 'scarf', 'coat'], lag: 3, amp: m.data.weight === 'heavy' ? 1 : 0.5 })); }
  };
  const Motion = {
    name: 'Motion',
    run() { inbox('Motion', 'beat').forEach(m => say('Motion', 'Director', 'blur', { from: m.data.frame - 3, to: m.data.frame + 1, afterimages: 2, stretch: 1.25, limb: 'striking' })); }
  };
  const Dialogue = {
    name: 'Dialogue',
    run() { const sh = inbox('Dialogue', 'shot')[0]; if (!sh) return; say('Dialogue', 'Director', 'text', { mode: 'speech-bubbles', fight: sh.data.fight, maxChars: 40, rule: 'one bubble at a time, above the speaker, never over a hit frame' }); }
  };
  const Props = {
    name: 'Props',
    run() { const sh = inbox('Props', 'shot')[0]; if (!sh) return; say('Props', 'Director', 'props', { ground: ['puddles', 'rubble'], sky: ['moon', 'clouds'], rule: 'props stay behind characters, never block faces' }); }
  };
  const Performance = {
    name: 'Performance',
    run() { const sh = inbox('Performance', 'shot')[0]; if (!sh) return; say('Performance', 'Director', 'budget', { maxParticles: 120, afterimages: 2, resolution: sh.data.frames > 200 ? '720p' : '1080p', rule: 'drop effects before dropping frame rate' }); }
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

  // ---- departments from the 1990s studio handbook ----
  const Producer = { name: 'Producer', run() { const sh = inbox('Producer', 'shot')[0]; if (!sh) return; const secs = (sh.data.frames || 0) / 24; say('Producer', 'Director', 'schedule', { shotSeconds: +secs.toFixed(1), effort: sh.data.fight ? 'high' : 'normal', rule: 'fight shots get the most polish time; keep the total on budget' }); } };
  const Storyboard = { name: 'Storyboard', run() { const sh = inbox('Storyboard', 'shot')[0]; if (!sh) return; const hits = sh.data.hits || []; const panels = [{ frame: 0, view: 'wide', note: 'establish' }]; hits.forEach((f, i) => panels.push({ frame: Math.max(0, f - 6), view: i % 2 ? 'medium' : 'close-up', note: 'wind-up ' + (i + 1) }, { frame: f, view: 'impact', note: 'hit ' + (i + 1) })); say('Storyboard', 'Director', 'board', panels); } };
  const Timing = { name: 'Timing', run() { const sh = inbox('Timing', 'shot')[0]; if (!sh) return; const rows = [], f = sh.data.frames || 0, hits = sh.data.hits || []; for (let i = 0; i < f; i += 2) rows.push({ frame: i, hold: 'twos', drawing: 'auto', camera: '', dialogue: '' }); hits.forEach(h => { for (let i = Math.max(0, h - 4); i <= h; i++) { const r = rows.find(x => x.frame === i); if (r) r.hold = 'ones'; } }); say('Timing', 'Director', 'xsheet', { rule: 'twos by default, ones around hits (matches the handbook)', rows: rows.length, onesFrames: hits.length * 5 }); } };
  const ArtDirector = { name: 'ArtDirector', run() { const sh = inbox('ArtDirector', 'shot')[0]; if (!sh) return; say('ArtDirector', 'Director', 'style', { lineWeight: sh.data.fight ? 'bold' : 'normal', palette: 'keep each character colour model; grade only the whole frame', rule: 'no off-model parts; same outline on every character' }); } };
  S.roster = [
    ['Drawing floor: Background Artist', 'draws the background layer', 'built: 🧩 Layers exports it per frame'],
    ['Drawing floor: one Character Artist per character', 'draws that character alone on a transparent layer', 'built: 🧩 Layers'],
    ['Drawing floor: Effects Artist', 'draws impacts, rain, text, stars on their own layer', 'built: 🧩 Layers'],
    ['Executive Producer / Producer / Line Producer / Production Manager', 'Producer', 'built: schedule and effort per shot'],
    ['Story and Script', 'Script parser (toonmaker.js)', 'built'],
    ['Storyboard', 'Storyboard', 'built: panel list per shot; picture preview still to do'],
    ['Editorial / Animatic', 'Editor', 'built'],
    ['Art Direction', 'ArtDirector', 'built: style rules'],
    ['Character Design / Colour Stylist', 'Anatomy + art pack', 'built (art supplied by you)'],
    ['Prop Design', 'Props', 'built'],
    ['Background Design and Painting', 'Atmosphere + generated backgrounds', 'built'],
    ['Layout', 'Layout', 'built'],
    ['Timing and Exposure Sheet', 'Timing', 'built: twos and ones plan'],
    ['Animation Direction / Key / Assistant / In-between', 'Pose, Motion, Physics, Performance', 'built (skeleton rig, no hand drawings)'],
    ['Clean-up', 'Anatomy (joint limits, off-model checks)', 'partly'],
    ['Ink and Paint', 'not needed (parts are pre-coloured)', 'n/a'],
    ['Effects Animation', 'Effects', 'built'],
    ['Camera and Photography', 'Camera', 'built'],
    ['Digital Compositing / Lighting', 'Lighting, Grading', 'built'],
    ['Voice Recording', 'Dialogue, Faces (lip flap)', 'partly: no real voices'],
    ['Music', 'Music', 'built'],
    ['Sound Effects', 'Sound', 'built: live and in the video'],
    ['Quality Control', 'Continuity + Inspector', 'built'],
    ['Final Delivery', 'MP4 export', 'built; export with clips unchecked']
  ];
  // run one shot through the whole team and return a merged shot plan
  S.team = ['Director', 'Layout', 'Physics', 'Anatomy', 'Camera', 'Lighting', 'Effects', 'Faces', 'Atmosphere', 'Editor', 'Grading', 'Sound', 'Music', 'Pose', 'Cloth', 'Motion', 'Dialogue', 'Props', 'Performance', 'Producer', 'Storyboard', 'Timing', 'ArtDirector', 'Continuity'];
  S.plan = sc => {
    board.msgs = []; S.log = [];
    Director.plan(sc); [Layout, Physics, Anatomy, Camera, Lighting, Effects, Faces, Atmosphere, Editor, Grading, Sound, Music, Pose, Cloth, Motion, Dialogue, Props, Performance, Producer, Storyboard, Timing, ArtDirector].forEach(d => d.run());
    const plan = { cuts: [], timing: [], hands: [], camera: [], lights: [], fx: [], faces: [], weather: null, grade: null, sfx: [], poses: [], sway: [], blur: [], extras: {}, contact: null, rules: {} };
    board.msgs.forEach(m => { if (m.to !== 'Director' && m.to !== 'all') return; const t = m.type;
      if (t === 'timing') plan.timing.push(m.data); else if (t === 'hands') plan.hands.push(m.data); else if (t === 'move') plan.camera.push(m.data); else if (t === 'flash') plan.lights.push(m.data); else if (t === 'fx') plan.fx.push(m.data); else if (t === 'face') plan.faces.push(m.data); else if (t === 'weather') plan.weather = m.data; else if (t === 'grade') plan.grade = m.data; else if (t === 'contact') plan.contact = m.data; else if (t === 'cut') plan.cuts.push(m.data); else if (t === 'sfx') plan.sfx.push(m.data); else if (t === 'pose') plan.poses.push(m.data); else if (t === 'sway') plan.sway.push(m.data); else if (t === 'blur') plan.blur.push(m.data); else if (['bed', 'score', 'text', 'props', 'budget'].includes(t)) plan.extras[t] = m.data; else if (t === 'stage') plan.rules.stage = m.data; else if (['schedule', 'board', 'xsheet', 'style'].includes(t)) plan.extras[t] = m.data; else if (t === 'rules' || t === 'limits' || t === 'key') plan.rules[t] = m.data; });
    // conflict rule: camera moves must not overlap, later beat wins
    plan.camera.sort((a, b) => a.from - b.from).forEach((c, i, a) => { if (i && c.from < a[i - 1].to) a[i - 1].to = c.from - 1; });
    plan.issues = Continuity.check(plan); plan.log = S.log.slice(); return plan;
  };
})(typeof window !== 'undefined' ? window : this);
