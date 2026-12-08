// faceparts.js: ONE shared parametric anime face. Every character uses the same eye/brow/nose/mouth code; only parameters change.
// FaceParts.draw(ctx, cx, cy, S, P): S = face width in px. P = {skin, iris, hair, lash, eyeW, eyeH, tilt, gap, browW, browTilt, mouth, nose, blink, look, shade}
window.FaceParts = (function () {
  function lerpHex(a, b, t) { var p = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }, A = p(a), B = p(b);
    return 'rgb(' + A.map(function (v, i) { return Math.round(v + (B[i] - v) * t); }).join(',') + ')'; }
  function eye(ctx, x, y, S, P, side) {   // side: -1 left eye, +1 right eye (viewer's view)
    var w = S * P.eyeW, h = S * P.eyeH * (P.blink == null ? 1 : Math.max(.08, P.blink)), tl = P.tilt * side * -1;
    ctx.save(); ctx.translate(x, y); ctx.rotate(tl * Math.PI / 180);
    // eye socket shadow (soft, gives depth)
    var sg = ctx.createRadialGradient(0, 0, w * .2, 0, 0, w * .85); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(60,30,20,.07)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(0, -h * .1, w * .7, h * .9, 0, 0, 7); ctx.fill();
    // eye white (almond shape: outer corner slightly higher)
    var o = side * w * .5, i0 = -side * w * .5;
    ctx.beginPath(); ctx.moveTo(i0, h * .05);
    ctx.bezierCurveTo(i0 + side * w * .15, -h * .62, o - side * w * .25, -h * .72, o, -h * .12);
    ctx.bezierCurveTo(o - side * w * .25, h * .5, i0 + side * w * .2, h * .6, i0, h * .05); ctx.closePath();
    ctx.fillStyle = '#f3efe9'; ctx.fill(); ctx.save(); ctx.clip();
    // iris + pupil + gradient, clipped to the eye shape so the lid covers it
    var ir = h * .8, ix = (P.look || 0) * w * .18 + side * w * .02, iy = -h * .02;
    var g = ctx.createRadialGradient(ix, iy - ir * .25, ir * .1, ix, iy, ir); g.addColorStop(0, lerpHex(P.iris, '#ffffff', .22)); g.addColorStop(.55, P.iris); g.addColorStop(1, lerpHex(P.iris, '#000000', .62));
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(ix, iy, ir * .86, ir, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#0c0a0c'; ctx.beginPath(); ctx.ellipse(ix, iy, ir * .4, ir * .48, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.ellipse(ix - ir * .34, iy - ir * .42, ir * .2, ir * .24, -.4, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(ix + ir * .32, iy + ir * .38, ir * .1, ir * .1, 0, 0, 7); ctx.fill();
    // upper lid shadow on the iris
    var ls = ctx.createLinearGradient(0, -h * .7, 0, -h * .1); ls.addColorStop(0, 'rgba(20,10,10,.45)'); ls.addColorStop(1, 'rgba(20,10,10,0)'); ctx.fillStyle = ls; ctx.fillRect(-w, -h, w * 2, h * .9);
    ctx.restore();
    // upper lash line (thick, heavier toward the outer corner) + crease + lower lid
    ctx.lineCap = 'round'; ctx.strokeStyle = P.lash || '#1a1214'; ctx.lineWidth = S * .02 * (P.lashW || 1);
    ctx.beginPath(); ctx.moveTo(i0, h * .05); ctx.bezierCurveTo(i0 + side * w * .15, -h * .62, o - side * w * .25, -h * .72, o, -h * .12); ctx.stroke();
    ctx.lineWidth = S * .034 * (P.lashW || 1); ctx.beginPath(); ctx.moveTo(o - side * w * .38, -h * .6); ctx.quadraticCurveTo(o - side * w * .12, -h * .62, o + side * w * .06, -h * .2); ctx.stroke();
    ctx.lineWidth = S * .005; ctx.globalAlpha = .6; ctx.beginPath(); ctx.moveTo(i0 + side * w * .15, -h * .88); ctx.quadraticCurveTo(side * w * .1, -h * 1.02, o - side * w * .08, -h * .62); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(70,40,35,.55)'; ctx.lineWidth = S * .006; ctx.beginPath(); ctx.moveTo(i0 + side * w * .2, h * .5); ctx.quadraticCurveTo(0, h * .62, o - side * w * .2, h * .38); ctx.stroke();
    ctx.restore();
  }
  function brow(ctx, x, y, S, P, side) {
    ctx.save(); ctx.translate(x, y); ctx.rotate((P.browTilt || 0) * side * -1 * Math.PI / 180); var w = S * P.browW;
    ctx.fillStyle = P.hair; ctx.beginPath(); ctx.moveTo(-side * w * .5, S * .01); ctx.quadraticCurveTo(0, -S * .04, side * w * .5, S * .004); ctx.quadraticCurveTo(0, -S * .012, -side * w * .5, S * .012); ctx.fill(); ctx.restore();
  }
  function nose(ctx, x, y, S, P) { ctx.strokeStyle = 'rgba(110,60,45,.7)'; ctx.lineWidth = S * .007; ctx.lineCap = 'round'; var n = P.nose || 1;
    ctx.beginPath(); ctx.moveTo(x - S * .008 * n, y - S * .04); ctx.quadraticCurveTo(x - S * .02 * n, y, x - S * .006 * n, y + S * .012); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - S * .02 * n, y + S * .014); ctx.quadraticCurveTo(x, y + S * .024, x + S * .02 * n, y + S * .014); ctx.stroke(); }
  var MO = { rest: [0.5, .08, 0], smile: [.55, .12, 1], talk: [.5, .22, 0], open: [.55, .38, 0], frown: [.45, .06, -1] };
  function mouth(ctx, x, y, S, P) { var ms = P.mouthScale || 1, m = MO[P.mouth || 'rest'], w = S * .2 * m[0] * 2 * ms, o = S * m[1] * .5 * ms, c = m[2] * S * .018;
    ctx.save(); ctx.translate(x, y);
    if (o > S * .02) { ctx.fillStyle = '#4a1a1c'; ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(0, o * 1.6 + c, w / 2, 0); ctx.quadraticCurveTo(0, -c * .4, -w / 2, 0); ctx.fill(); ctx.fillStyle = '#d98a8a'; ctx.beginPath(); ctx.ellipse(0, o * .85, w * .22, o * .3, 0, 0, 7); ctx.fill(); }
    ctx.strokeStyle = '#7a3b3b'; ctx.lineWidth = S * .008; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(0, -c * 1.2, w / 2, 0); ctx.stroke();
    ctx.restore(); }
  // ---- yaw: features projected onto a cylinder so the SAME face turns from front to profile (P.yaw -1..1 = 75 deg each way) ----
  function xsc(ctx, x, k, fn) { ctx.save(); ctx.translate(x, 0); ctx.scale(k, 1); ctx.translate(-x, 0); fn(); ctx.restore(); }
  function drawYaw(ctx, cx, cy, S, P, ey) {
    var W = S * .5 * (P.cheek || 1), th = P.yaw * Math.PI * .42, sT = Math.sin(th), cT = Math.cos(th), bd = P.browDy != null ? P.browDy : S * .13;
    [-1, 1].forEach(function (sd) {
      var phi = Math.asin(Math.max(-.98, Math.min(.98, sd * S * P.gap / W))), a = phi + th; if (a > 1.28 || a < -1.28) return;
      var x = cx + W * Math.sin(a), k = Math.max(.22, Math.cos(a));
      xsc(ctx, x, k, function () { eye(ctx, x, ey, S, P, sd); brow(ctx, x, ey - bd, S, P, sd); });
    });
    var nx = cx + W * sT * 1.0, ny = ey + (P.noseDy != null ? P.noseDy : S * .19), mx = cx + W * sT * .95;
    if (Math.abs(sT) > .45) { var d = sT > 0 ? 1 : -1, px = cx + d * W * .98 * Math.min(1, Math.abs(sT) * 1.05), p = (Math.abs(sT) - .45) / .55;   // profile nose / lip bump on the silhouette
      ctx.fillStyle = P.skin; ctx.beginPath(); ctx.moveTo(px - d * S * .02, ny - S * .2); ctx.quadraticCurveTo(px + d * S * .02 * p, ny - S * .06, px + d * S * .11 * p, ny + S * .02); ctx.lineTo(px + d * S * .02 * p, ny + S * .045); ctx.lineTo(px - d * S * .03, ny + S * .04); ctx.fill();
      ctx.strokeStyle = 'rgba(110,60,45,.6)'; ctx.lineWidth = S * .006; ctx.stroke(); }
    else xsc(ctx, nx, Math.max(.5, cT), function () { nose(ctx, nx, ny, S, P); });
    xsc(ctx, mx, Math.max(.3, cT * .75 + .25 * (1 - Math.abs(sT))), function () { mouth(ctx, mx, ey + (P.mouthDy != null ? P.mouthDy : S * .33), S, P); });
  }
  function draw(ctx, cx, cy, S, P) {
    P = Object.assign({ skin: '#c99a80', iris: '#5b3a24', hair: '#17130f', eyeW: .25, eyeH: .125, tilt: 3, gap: .27, browW: .22, browTilt: 4, mouth: 'rest', nose: 1, look: 0 }, P || {});
    var ey = cy - S * .02;
    if (P.yaw) return drawYaw(ctx, cx, cy, S, P, ey);
    eye(ctx, cx - S * P.gap, ey, S, P, -1); eye(ctx, cx + S * P.gap, ey, S, P, 1);
    var bd = P.browDy != null ? P.browDy : S * .13;
    brow(ctx, cx - S * P.gap, ey - bd, S, P, -1); brow(ctx, cx + S * P.gap, ey - bd, S, P, 1);
    nose(ctx, cx, ey + (P.noseDy != null ? P.noseDy : S * .19), S, P); mouth(ctx, cx, ey + (P.mouthDy != null ? P.mouthDy : S * .33), S, P);
  }

  // ---- head, ears, neck, hair (shared code; parameters pick the shape) ----
  function shade(hex, f) { var q = [1, 3, 5].map(function (i) { return Math.max(0, Math.min(255, Math.round(parseInt(hex.substr(i, 2), 16) * f))); }); return 'rgb(' + q.join(',') + ')'; }
  function head(ctx, cx, cy, S, P) {   // P.jaw: 0 round .. 1 angular; P.cheek: width factor
    var jw = P.jaw == null ? .5 : P.jaw, W = S * .5 * (P.cheek || 1), top = cy - S * .62, chin = cy + S * (.5 + .08 * jw), th = (P.yaw || 0) * Math.PI * .42, sk = Math.sin(th) * .2;
    ctx.save(); if (sk) ctx.transform(1, 0, sk, 1, -sk * cy, 0);
    if (!P.noNeck) { ctx.fillStyle = shade(P.skin, .9); ctx.fillRect(cx - S * .17, cy + S * .3, S * .34, S * .55);                         // neck
    ctx.fillStyle = shade(P.skin, .8); ctx.beginPath(); ctx.ellipse(cx, cy + S * .62, S * .17, S * .05, 0, 0, 7); ctx.fill(); }
    [-1, 1].forEach(function (sd) { if (sd * th > .15) return; var ex = cx + sd * W * (th ? Math.cos(th) : 1);
      ctx.fillStyle = P.skin; ctx.beginPath(); ctx.ellipse(ex, cy + S * .02, S * .05, S * .09, sd * .15, 0, 7); ctx.fill();
      ctx.fillStyle = shade(P.skin, .8); ctx.beginPath(); ctx.ellipse(ex, cy + S * .03, S * .02, S * .045, 0, 0, 7); ctx.fill(); });
    ctx.fillStyle = P.skin; ctx.beginPath(); ctx.moveTo(cx - W, cy - S * .15);
    ctx.bezierCurveTo(cx - W, top, cx + W, top, cx + W, cy - S * .15);
    ctx.bezierCurveTo(cx + W * 1.0, cy + S * (.18 + .1 * jw), cx + W * (.62 - .2 * jw), chin - S * .05, cx + W * (.18 + .1 * jw), chin);
    ctx.lineTo(cx - W * (.18 + .1 * jw), chin);
    ctx.bezierCurveTo(cx - W * (.62 - .2 * jw), chin - S * .05, cx - W * 1.0, cy + S * (.18 + .1 * jw), cx - W, cy - S * .15); ctx.fill();
    var g = ctx.createLinearGradient(cx - W, 0, cx + W, 0); g.addColorStop(0, 'rgba(0,0,0,.10)'); g.addColorStop(.3, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.06)');
    ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = 'rgba(210,110,100,.10)'; [-1, 1].forEach(function (sd) { ctx.beginPath(); ctx.ellipse(cx + sd * S * .27, cy + S * .17, S * .09, S * .045, 0, 0, 7); ctx.fill(); });   // soft cheek warmth
    ctx.restore();
  }
  var HAIR = {
    spiky: function (c, cx, cy, S, W, top, col) { c.beginPath(); c.moveTo(cx - W * 1.08, cy - S * .05); c.bezierCurveTo(cx - W * 1.2, top - S * .12, cx - W * .4, top - S * .2, cx, top - S * .1);
      c.bezierCurveTo(cx + W * .6, top - S * .22, cx + W * 1.25, top - S * .1, cx + W * 1.08, cy - S * .05); c.lineTo(cx + W * .9, cy - S * .3); c.lineTo(cx + W * .62, cy - S * .2); c.lineTo(cx + W * .35, cy - S * .36); c.lineTo(cx + W * .05, cy - S * .22);
      c.lineTo(cx - W * .3, cy - S * .38); c.lineTo(cx - W * .6, cy - S * .22); c.lineTo(cx - W * .9, cy - S * .32); c.closePath(); },
    swept: function (c, cx, cy, S, W, top, col) { c.beginPath(); c.moveTo(cx - W * 1.1, cy + S * .02); c.bezierCurveTo(cx - W * 1.25, top - S * .1, cx + W * .3, top - S * .3, cx + W * 1.15, top + S * .1); c.bezierCurveTo(cx + W * 1.2, cy - S * .05, cx + W * 1.1, cy + S * .05, cx + W * 1.05, cy + S * .02);
      c.lineTo(cx + W * .9, cy - S * .28); c.bezierCurveTo(cx + W * .4, cy - S * .42, cx - W * .3, cy - S * .3, cx - W * .95, cy - S * .22); c.lineTo(cx - W * 1.0, cy + S * .08); c.closePath(); },
    messy: function (c, cx, cy, S, W, top, col) { c.beginPath(); c.moveTo(cx - W * 1.1, cy); c.bezierCurveTo(cx - W * 1.35, top - S * .05, cx - W * .6, top - S * .25, cx - W * .2, top - S * .1); c.bezierCurveTo(cx + W * .1, top - S * .3, cx + W * .9, top - S * .22, cx + W * 1.1, cy);
      c.lineTo(cx + W * .85, cy - S * .26); c.lineTo(cx + W * .55, cy - S * .3); c.lineTo(cx + W * .3, cy - S * .22); c.lineTo(cx, cy - S * .33); c.lineTo(cx - W * .35, cy - S * .24); c.lineTo(cx - W * .7, cy - S * .3); c.lineTo(cx - W * .95, cy - S * .2); c.closePath(); },
    cropped: function (c, cx, cy, S, W, top, col) { c.beginPath(); c.moveTo(cx - W * 1.04, cy - S * .06); c.bezierCurveTo(cx - W * 1.1, top - S * .06, cx + W * 1.1, top - S * .06, cx + W * 1.04, cy - S * .06); c.lineTo(cx + W * .88, cy - S * .3); c.bezierCurveTo(cx + W * .3, cy - S * .36, cx - W * .3, cy - S * .36, cx - W * .88, cy - S * .3); c.closePath(); },
    bald: function (c, cx, cy, S, W, top, col) { c.beginPath(); c.ellipse(cx - W * .98, cy - S * .06, S * .06, S * .17, .1, 0, 7); c.moveTo(cx + W * .98 + S * .06, cy - S * .06); c.ellipse(cx + W * .98, cy - S * .06, S * .06, S * .17, -.1, 0, 7); }
  };
  function beard(ctx, cx, cy, S, P) { var W = S * .5 * (P.cheek || 1); if (!P.beard) return;
    { ctx.fillStyle = P.hair; ctx.beginPath(); ctx.moveTo(cx - W * .85, cy + S * .15); ctx.bezierCurveTo(cx - W * .9, cy + S * .62, cx - W * .3, cy + S * .85, cx, cy + S * .88); ctx.bezierCurveTo(cx + W * .3, cy + S * .85, cx + W * .9, cy + S * .62, cx + W * .85, cy + S * .15);
      ctx.bezierCurveTo(cx + W * .5, cy + S * .3, cx + W * .3, cy + S * .36, cx, cy + S * .34); ctx.bezierCurveTo(cx - W * .3, cy + S * .36, cx - W * .5, cy + S * .3, cx - W * .85, cy + S * .15); ctx.fill(); }
  }
  function hair(ctx, cx, cy, S, P) {
    var hb = P.hairBig || 0, W = S * .5 * (P.cheek || 1) * (1 + .14 * hb), top = cy - S * .62 - S * .12 * hb, st = HAIR[P.hairStyle || 'cropped'], col = P.hair;
    var th = (P.yaw || 0) * Math.PI * .42; ctx.save(); if (th) { ctx.translate(cx + W * Math.sin(th) * .2, 0); ctx.scale(1 - .12 * Math.abs(Math.sin(th)), 1); ctx.translate(-cx, 0); } st(ctx, cx, cy, S, W, top, col); var g = ctx.createLinearGradient(0, top - S * .2, 0, cy - S * .2); g.addColorStop(0, shade(col, 1.55)); g.addColorStop(.35, col); g.addColorStop(1, shade(col, .75)); ctx.fillStyle = g; ctx.fill();
    ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = S * .012; ctx.lineCap = 'round';   // strand highlights
    for (var i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(cx + i * W * .26, top - S * .08); ctx.quadraticCurveTo(cx + i * W * .3 + W * .06, cy - S * .5, cx + i * W * .24, cy - S * .28); ctx.stroke(); }
    ctx.restore();
  }
  function full(ctx, cx, cy, S, P) { head(ctx, cx, cy, S, P); beard(ctx, cx, cy, S, P); draw(ctx, cx, cy, S, P); hair(ctx, cx, cy, S, P); }
  return { draw: draw, eye: eye, head: head, hair: hair, full: full };
})();
