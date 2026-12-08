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
  function mouth(ctx, x, y, S, P) { var m = MO[P.mouth || 'rest'], w = S * .2 * m[0] * 2, o = S * m[1] * .5, c = m[2] * S * .018;
    ctx.save(); ctx.translate(x, y);
    if (o > S * .02) { ctx.fillStyle = '#4a1a1c'; ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(0, o * 1.6 + c, w / 2, 0); ctx.quadraticCurveTo(0, -c * .4, -w / 2, 0); ctx.fill(); ctx.fillStyle = '#d98a8a'; ctx.beginPath(); ctx.ellipse(0, o * .85, w * .22, o * .3, 0, 0, 7); ctx.fill(); }
    ctx.strokeStyle = '#7a3b3b'; ctx.lineWidth = S * .008; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(0, -c * 1.2, w / 2, 0); ctx.stroke();
    ctx.restore(); }
  function draw(ctx, cx, cy, S, P) {
    P = Object.assign({ skin: '#c99a80', iris: '#5b3a24', hair: '#17130f', eyeW: .25, eyeH: .125, tilt: 3, gap: .27, browW: .22, browTilt: 4, mouth: 'rest', nose: 1, look: 0 }, P || {});
    var ey = cy - S * .02;
    eye(ctx, cx - S * P.gap, ey, S, P, -1); eye(ctx, cx + S * P.gap, ey, S, P, 1);
    brow(ctx, cx - S * P.gap, ey - S * .13, S, P, -1); brow(ctx, cx + S * P.gap, ey - S * .13, S, P, 1);
    nose(ctx, cx, cy + S * .17, S, P); mouth(ctx, cx, cy + S * .31, S, P);
  }
  return { draw: draw, eye: eye };
})();
