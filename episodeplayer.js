// episodeplayer.js: plays an episode (episodes/<name>.play.json) = multiplane background + camera + rigged characters, shot by shot.
// Characters without their own rig get a STAND-IN rig (labelled on screen). Reports draw time per frame.
window.EpisodePlayer = (function () {
  var EP;
  var cv, ctx, ep = null, rigs = {}, rigList = [], bgc = {}, raf = 0, t0 = 0, times = [], last = 0, OVER = 1.08, off, offc, running = false;
  function $(i) { return document.getElementById(i); }
  function msg(t) { var m = $('epMsg'); if (m) m.textContent = t; }
  function xhr(u, cb) { var x = new XMLHttpRequest(); x.open('GET', u, true); x.onload = function () { try { cb(JSON.parse(x.responseText)); } catch (e) { cb(null); } }; x.onerror = function () { cb(null); }; x.send(); }
  function img(u) { return new Promise(function (r) { var i = new Image(); i.onload = function () { r(i); }; i.onerror = function () { r(null); }; i.src = u; }); }
  function open() {
    cv = $('epCanvas'); ctx = cv.getContext('2d'); off = document.createElement('canvas'); off.width = 640; off.height = 780; offc = off.getContext('2d');
    xhr('episodes/index.json', function (j) {
      var s = $('epSel'); s.innerHTML = '';
      if (!j || !j.episodes.length) { msg('No episodes yet. Approve a shot list first.'); return; }
      j.episodes.forEach(function (e) { var o = document.createElement('option'); o.value = e.play; o.textContent = e.name; s.appendChild(o); });
      xhr('layers/index.json', function (L) { rigList = (L || []).map(function (x) { return x.name; }); pick(j.episodes[0].play); });
    });
  }
  function rigFor(name) { // own rig by name, else stand-in by order
    var key = name.toLowerCase().replace(/[^a-z]+/g, '_');
    for (var i = 0; i < rigList.length; i++) if (rigList[i].indexOf(key) !== -1) return { n: rigList[i], stand: false };
    var h = (rigFor.cnt = (rigFor.cnt || 0) + 1);
    var pool = rigList.filter(function (r) { return r.indexOf('mark_') !== 0; }); if (!pool.length) pool = rigList;   // a stand-in never borrows another MARK character's rig
    return pool.length ? { n: pool[h % pool.length], stand: true } : null;
  }
  async function pick(play) {
    cancelAnimationFrame(raf); running = false; msg('Loading episode…');
    var e = await new Promise(function (r) { xhr(play, r); }); if (!e) { msg('Could not read the episode.'); return; }
    var need = {}, bgs = {};
    e.shots.forEach(function (s) { s.characters.forEach(function (c) { c.rig = rigFor(c.name); if (c.rig) need[c.rig.n] = 1; }); if (s.background && s.background.dir) bgs[s.background.dir] = 1; });
    for (var n in need) if (!rigs[n]) { try { rigs[n] = await RigPlayer.load(n, 380); } catch (er) { msg('Rig failed: ' + n); } }
    for (var d in bgs) if (!bgc[d]) { var m = await new Promise(function (r) { xhr(d + '/layers.json', r); }); if (!m) continue;
      var ims = await Promise.all(m.layers.map(function (f) { return img(d + '/' + f); })), W = Math.min(m.w, 960), H = Math.round(W * m.h / m.w);
      bgc[d] = { W: W, H: H, par: m.parallax, ims: ims.map(function (im) { var c = document.createElement('canvas'); c.width = Math.round(W * OVER); c.height = Math.round(H * OVER); if (im) c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; }) }; }
    e.shots.forEach(function (sh) { if (sh.audio && sh.audio.file) { try { sh.audioEl = new Audio(sh.audio.file); sh.audioEl.preload = 'auto'; } catch (er) {} } });
    cv.width = (EP.size && EP.size[0]) || 640; cv.height = (EP.size && EP.size[1]) || 360; curShot = -1; ep = e; ep.total = e.shots.reduce(function (a, s) { return a + s.seconds; }, 0); times = [];
    var st = e.shots.filter(function (s) { return s.characters.some(function (c) { return c.rig && c.rig.stand; }); }).length; msg(st ? 'Stand-in rigs are used for characters that have no rig yet.' : '');
    e.shots.forEach(function (sh) { sh.characters.forEach(function (c) { if (c.mode === 'walk' && c.rig && rigs[c.rig.n]) for (var k = 0; k < 18; k++) bake(c, rigs[c.rig.n], k); }); });
    t0 = performance.now(); running = true; raf = requestAnimationFrame(loop);
  }
  function cueAt(cues, t) { var lo = 0, hi = cues.length - 1, r = null; while (lo <= hi) { var m = (lo + hi) >> 1; if (cues[m][0] <= t) { r = cues[m]; lo = m + 1; } else hi = m - 1; } return r && t <= r[1] + 1e-6 ? r[2] : 'X'; }
  var curShot = -1, muted = false;
  function onShot(i) {   // start this shot's voice line, stop the previous one
    ep.shots.forEach(function (sh, k) { if (sh.audioEl && k !== i) { try { sh.audioEl.pause(); } catch (e) {} } });
    var sh = ep.shots[i]; if (sh.audioEl) { try { sh.audioEl.currentTime = 0; sh.audioEl.muted = muted; var pr = sh.audioEl.play(); if (pr && pr.catch) pr.catch(function () { msg('Tap the picture to allow sound.'); }); } catch (e) {} }
  }
  function toggleMute() { muted = !muted; ep && ep.shots.forEach(function (sh) { if (sh.audioEl) sh.audioEl.muted = muted; }); var b = $('epMute'); if (b) b.textContent = muted ? 'Sound: off' : 'Sound: on'; }
  function bake(c, R, k) { var key = c.rig.n; var B = (bake.m = bake.m || {})[key] = (bake.m[key] || []);
    if (!B[k]) { var cv2 = document.createElement('canvas'); cv2.width = 400; cv2.height = 470; var x = cv2.getContext('2d'); RigPlayer.draw(R, x, 400, 470, k / 18 * 1.4, 'walk', 'X', { noBg: true, x: 200, pface: true }); x.getImageData(0, 0, 1, 1); B[k] = cv2; }
    return B[k]; }
  function loop(now) { if (!running) return; raf = requestAnimationFrame(loop); drawFrame((now - t0) / 1000, false, now); }
  function drawFrame(tt, man, now) {   // man = true: offline render at an exact time (no audio element, cue time = time inside the shot)
    var s0 = performance.now(), t = tt % ep.total, acc = 0, sh = ep.shots[0], lt = t, si = 0;
    for (var i = 0; i < ep.shots.length; i++) { if (t < acc + ep.shots[i].seconds) { sh = ep.shots[i]; lt = t - acc; si = i; break; } acc += ep.shots[i].seconds; }
    if (!man && si !== curShot) { curShot = si; onShot(si); }
    var W = cv.width, H = cv.height, p = lt / sh.seconds, e = 0.5 - 0.5 * Math.cos(Math.PI * p), cam = sh.camera || {}, bg = sh.background && bgc[sh.background.dir];
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, W, H);
    var dx = 0, zoom = 0; if (cam.move === 'push') zoom = (cam.zoom || 0.06) * e; else dx = (e - 0.5) * 2 * (cam.travel || 0.03) * W;
    if (bg) for (var j = 0; j < bg.ims.length; j++) { var im = bg.ims[j], pr = bg.par[j], z = (1 + zoom * (0.3 + pr)) * (W / bg.W), w = im.width * z, h = im.height * z; ctx.drawImage(im, (W - w) / 2 - dx * pr, (H - h) / 2, w, h); }
    var n = sh.characters.length;
    sh.characters.forEach(function (c, k) {
      var R = c.rig && rigs[c.rig.n]; if (!R) return;
      var cc = c._cv || (c._cv = document.createElement('canvas')); if (!c._ctx) { cc.width = 400; cc.height = 470; c._ctx = cc.getContext('2d'); c._pose = -1; }
      var speaking = man ? !!(sh.audio && c.name === sh.audio.speaker && lt < (sh.audio.duration || 0)) : !!(sh.audio && sh.audioEl && c.name === sh.audio.speaker && !sh.audioEl.paused), code = speaking ? cueAt(sh.audio.cues, man ? lt : sh.audioEl.currentTime) : 'X';
      if (c.mode === 'walk' && !speaking) { var wk = Math.floor(((lt / 1.4) % 1) * 18) % 18; cc = bake(c, R, wk); }   // walk: whole-character poses baked once, blit only
      else { var pose = Math.floor(lt * 12.5), sp = sh.audio && sh.audio.speaker, tgt = 0;   // heads turn toward the speaker (the speaker toward a listener)
        if (n > 1) { var si2 = sp ? sh.characters.findIndex(function (q) { return q.name === sp; }) : -1, to = si2 < 0 ? (n - 1) / 2 : (si2 === k ? (k === 0 ? 1 : k - 1) : si2); tgt = to === k ? 0 : (to > k ? 1 : -1) * .5; }
        c._yaw = (c._yaw || 0) + (tgt - (c._yaw || 0)) * (man ? 1 : .15); var yq = Math.round(c._yaw * 10) / 10, key = pose + code + '|' + yq;
        if (key !== c._pose) { c._pose = key; RigPlayer.draw(R, c._ctx, 400, 470, pose / 12.5, 'talk', code, { noBg: true, x: 200, pface: true, yaw: yq }); } }
      var ch = H * 0.78, cw = ch * 400 / 470, x = W * (k + 1) / (n + 1) - cw / 2 - dx * 1.2;
      ctx.drawImage(cc, x, H - ch - H * 0.02, cw, ch);
      if (c.rig.stand) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x + cw / 2 - 60, H - 22, 120, 16); ctx.fillStyle = '#fbbf24'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(c.name + ' (stand-in)', x + cw / 2, H - 10); }
    });
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, W, 22); ctx.fillStyle = '#e2e8f0'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('Shot ' + sh.n + ': ' + sh.action, 8, 15);
    var ft = performance.now() - s0; times.push(ft); if (times.length > 120) times.shift();
    if (!man && now - last > 500) { last = now; var a = times.slice().sort(function (x, y) { return x - y; }); window.__epStats = { avg: times.reduce(function (x, y) { return x + y; }, 0) / times.length, p95: a[Math.floor(a.length * .95)], n: times.length };
      var el = $('epStat'); if (el) el.textContent = 'draw ' + __epStats.avg.toFixed(1) + ' ms avg, ' + __epStats.p95.toFixed(1) + ' ms p95'; }
  }
  function close() { running = false; cancelAnimationFrame(raf); if (ep) ep.shots.forEach(function (sh) { if (sh.audioEl) { try { sh.audioEl.pause(); } catch (e) {} } }); }
  function frame(tt) { running = false; cancelAnimationFrame(raf); drawFrame(tt, true, 0); return cv.toDataURL('image/jpeg', 0.92); }
  function info() { return ep ? { total: ep.total, shots: ep.shots.map(function (sh) { return { seconds: sh.seconds, audio: sh.audio ? sh.audio.file : null }; }) } : null; }
  EP = { size: null, open: open, close: close, pick: pick, mute: toggleMute, frame: frame, info: info };
  return EP;
})();
