// multiplane.js: 2.5D parallax camera over depth layers made by bgtools/depthlayers.py.
// window.Multiplane: open(), close(), pick(name), setMove(m). Pre-scales layers once; per frame = N drawImage calls (cheap).
window.Multiplane = (function () {
  var cv, ctx, cur = null, raf = 0, t0 = 0, move = 'truck', times = [], last = 0, base = 'backgrounds/';
  var OVER = 1.08, TRAVEL = 0.045;   // overscan and max pan as a fraction of width
  function $(i) { return document.getElementById(i); }
  function xhr(u, cb) { var x = new XMLHttpRequest(); x.open('GET', u, true); x.onload = function () { try { cb(JSON.parse(x.responseText)); } catch (e) { cb(null); } }; x.onerror = function () { cb(null); }; x.send(); }
  function msg(t) { var m = $('mpMsg'); if (m) m.textContent = t; }
  function open() {
    cv = $('mpCanvas'); ctx = cv.getContext('2d');
    xhr(base + 'photo_sources.json', function (ps) { SRC = ps || {}; });
    xhr(base + 'index.json', function (j) {
      var s = $('mpSel'); s.innerHTML = '';
      if (!j || !j.backgrounds.length) { msg('No backgrounds yet. Push a photo to backgrounds/photo/.'); return; }
      j.backgrounds.sort(function (a, b) { return (b.name.indexOf('real_') === 0) - (a.name.indexOf('real_') === 0); });
      j.backgrounds.forEach(function (b) { var o = document.createElement('option'); o.value = b.dir; o.textContent = b.name; s.appendChild(o); });
      pick(j.backgrounds[0].dir);
    });
  }
  var SRC = {};
  function showSrc(dir) {
    var key = dir.split('/').pop().replace(/^real_/, '') + '.jpg', r = SRC[key], e = $('mpSrc'); if (!e) return;
    e.textContent = r ? 'Photo: ' + r.title.replace(/^File:/, '') + ' · ' + (r.author || 'unknown author') + ' · ' + r.license : (dir.indexOf('demo_') !== -1 ? 'Your own background image' : 'Source not recorded');
    var b = $('mpAnother'); if (b) { b.style.display = r && r.query ? '' : 'none'; b.onclick = function () { if (!(window.StudioHub && StudioHub.findAnother(r.query))) msg('Log in under Studio first, then tap again.'); }; }
  }
  function pick(dir) {
    showSrc(dir);
    cancelAnimationFrame(raf); cur = null; msg('Loading…');
    xhr(dir + '/layers.json', function (m) {
      if (!m) { msg('Could not read layers.json'); return; }
      var left = m.layers.length, imgs = [];
      cv.width = Math.min(m.w, 960); cv.height = Math.round(cv.width * m.h / m.w);
      m.layers.forEach(function (n, i) {
        var im = new Image(); im.onload = function () {
          var c = document.createElement('canvas'); c.width = Math.round(cv.width * OVER); c.height = Math.round(cv.height * OVER);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); imgs[i] = c;
          if (--left === 0) { cur = { imgs: imgs, par: m.parallax }; times = []; t0 = performance.now(); msg(''); raf = requestAnimationFrame(loop); }
        };
        im.onerror = function () { if (--left === 0 && !cur) msg('Layer failed to load'); };
        im.src = dir + '/' + n;
      });
    });
  }
  function loop(now) {
    raf = requestAnimationFrame(loop); if (!cur) return;
    var s0 = performance.now(), W = cv.width, H = cv.height, t = (now - t0) / 1000, ph = Math.sin(t * 0.8);
    var dx = 0, zoom = 0;
    if (move === 'truck') dx = ph * W * TRAVEL; else if (move === 'push') zoom = (0.5 - 0.5 * Math.cos(t * 0.5)) * 0.06; else if (move === 'drift') dx = Math.sin(t * 0.3) * W * 0.012;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    for (var j = 0; j < cur.imgs.length; j++) {
      var im = cur.imgs[j], p = cur.par[j], z = 1 + zoom * (0.3 + p);   // nearer layers grow faster on push-in
      var w = im.width * z / 1, h = im.height * z, x = (W - w) / 2 - dx * p, y = (H - h) / 2;
      ctx.drawImage(im, x, y, w, h);
    }
    var ft = performance.now() - s0; times.push(ft); if (times.length > 120) times.shift();
    if (now - last > 500) { last = now; var a = times.slice().sort(function (a, b) { return a - b; }); window.__mpStats = { avg: times.reduce(function (s, v) { return s + v; }, 0) / times.length, p95: a[Math.floor(a.length * .95)], n: times.length };
      var e = $('mpStat'); if (e) e.textContent = 'draw ' + window.__mpStats.avg.toFixed(2) + ' ms avg, ' + window.__mpStats.p95.toFixed(2) + ' ms p95'; }
  }
  function setMove(m) { move = m; t0 = performance.now(); }
  function close() { cancelAnimationFrame(raf); }
  return { open: open, close: close, pick: pick, setMove: setMove };
})();
