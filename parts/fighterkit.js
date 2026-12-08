/* Fighter as a PART KIT (same layout as the professional kits): hero figure, 6 faces, arm poses, hands, leg poses. */
(function (root) {
  const A = root.AnimeParts, INK = A.INK, B = A.FIGHTER_BODY;
  const limb = (pts, w, col) => { const d = 'M' + pts.map(p => p.join(',')).join(' L'); return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`; };
  function arm(el, wr, hand) {
    const dir = [wr[0] - el[0], wr[1] - el[1]], L = Math.hypot(...dir) || 1, u = [dir[0] / L, dir[1] / L], f = [wr[0] + u[0] * 22, wr[1] + u[1] * 22];
    const w1 = [wr[0] - u[0] * 20, wr[1] - u[1] * 20], w2 = [wr[0] + u[0] * 6, wr[1] + u[1] * 6];
    let s = limb([[0, 0], el, wr], 30, B.skin) + limb([w1, w2], 32, '#ecedf2');
    s += `<circle cx="${f[0]}" cy="${f[1]}" r="${hand === 'open' ? 15 : 17}" fill="${B.skin}" stroke="${INK}" stroke-width="3.5"/>`;
    s += `<path d="M${f[0] - 9},${f[1] - 3} l16,0 M${f[0] - 8},${f[1] + 5} l15,0" stroke="#c98d68" stroke-width="2"/>`;
    s += `<path d="M-22,-14 L22,-14 L18,32 L-18,32Z" fill="${B.vest}" stroke="${INK}" stroke-width="3.5" transform="translate(0 -6)"/>`;
    return s;
  }
  function leg(kn, an, dirx) {
    const boot = `<ellipse cx="${an[0] + dirx * 14}" cy="${an[1] + 12}" rx="32" ry="13" fill="${B.boots}" stroke="${INK}" stroke-width="3.5"/><path d="M${an[0] - 17},${an[1] - 22} L${an[0] + 17},${an[1] - 22} L${an[0] + 20},${an[1] + 6} L${an[0] - 20},${an[1] + 6}Z" fill="${B.boots}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
    return limb([[0, 0], kn], 56, B.pants) + limb([kn, an], 46, B.pants) + `<circle cx="${an[0]}" cy="${an[1] - 24}" r="3" fill="none"/>` + boot;
  }
  function kit() {
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 1150" width="1800" height="1150"><rect width="1800" height="1150" fill="#fff"/>`;
    s += `<g transform="translate(20 20) scale(.93)">${A.fullBodyFront(B).replace(/<svg[^>]*>/, '<svg viewBox="0 0 560 1000" width="560" height="1000">')}</g>`;
    ['stern', 'shout', 'smile', 'angry', 'closed', 'shock'].forEach((f, i) => { s += `<g transform="translate(${600 + i * 195} 10) scale(.46)">${A.portrait(Object.assign({}, A.CAST.fighter, { face: f, noBody: true })).replace(/<svg[^>]*>/, '<svg viewBox="0 0 400 470" width="400" height="470">')}</g>`; });
    const arms = [[[18, 78], [50, 14], 'fist'], [[70, 8], [140, 4], 'fist'], [[6, 80], [10, 160], 'open'], [[44, 44], [88, -26], 'open'], [[66, 40], [34, -12], 'fist']];
    arms.forEach((a, i) => { s += `<g transform="translate(${660 + i * 210} 400)">${arm(a[0], a[1], a[2])}</g>`; });
    const legs = [[[6, 100], [6, 200], 1], [[44, 96], [34, 196], 1], [[-24, 100], [-54, 190], -1], [[78, 58], [14, 118], 1], [[84, 40], [150, 30], 1]];
    legs.forEach((l, i) => { s += `<g transform="translate(${680 + i * 210} 650)">${leg(l[0], l[1], l[2])}</g>`; });
    s += `<text x="620" y="1120" font-family="sans-serif" font-size="22" fill="#555">Fighter part kit, drawn only from code (faces, arm poses, leg poses, hero figure)</text></svg>`;
    return s;
  }
  root.AnimeParts.fighterKit = kit;
})(window);
