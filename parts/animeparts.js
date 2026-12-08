/* AnimePartsLib: code-driven anime portraits. ONE shared eye design, every character = parameters (colour, shape, hair, outfit).
   Eye construction follows the standard layered method (sclera, iris gradient, pupil, eyelid shadow, 2 highlights, thick upper lash with wing, lower lash, crease).
   Output is SVG text, so it can be recoloured, saved, reused and animated. */
(function (root) {
  let uid = 0;
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
  const dark = (c, t) => mix(c, '#0a0612', t), light = (c, t) => mix(c, '#ffffff', t);
  function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  const INK = '#1a1220';

  /* ---------- the shared eye (outer corner on the left; mirrored for the right eye) ---------- */
  function eye(cx, cy, w, h, o) {
    if (o.closed) { const w2 = w; return `<g transform="translate(${cx} ${cy}) scale(${-(o.side || -1)} 1)"><path d="M${-w2 / 2},${h * .05} Q0,${h * .75} ${w2 / 2},${h * .05}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><path d="M${-w2 / 2},${h * .05} L${-w2 / 2 - w2 * .16},${-h * .12}" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/></g>`; }
    const id = 'e' + (++uid), I = o.iris || '#3a2a20', side = o.side || -1, lashW = o.lash || 1, look = o.look || 0, lidDrop = o.lid || 0;
    const up = `M${-w / 2},${h * .15} C${-w * .3},${-h * 1.05} ${w * .28},${-h * 1.1} ${w / 2},${h * .05}`;
    const lo = `C${w * .25},${h * .62} ${-w * .3},${h * .7} ${-w / 2},${h * .15}Z`;
    const ix = w * .02 + look * w * .1, rx = w * .31, ry = h * .82 * (1 - lidDrop * .4);
    return `<g transform="translate(${cx} ${cy}) scale(${-side} 1)"><defs>
<clipPath id="${id}c"><path d="${up} ${lo}"/></clipPath>
<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dark(I, .55)}"/><stop offset=".45" stop-color="${I}"/><stop offset="1" stop-color="${light(I, .45)}"/></linearGradient></defs>
<path d="${up} ${lo}" fill="#fbfbff"/>
<g clip-path="url(#${id}c)">
 <ellipse cx="${ix}" cy="${-h * .02}" rx="${rx}" ry="${ry}" fill="url(#${id}g)"/>
 <ellipse cx="${ix}" cy="${h * .06}" rx="${rx * .42}" ry="${ry * .5}" fill="${dark(I, .8)}"/>
 <path d="${up} L${w / 2},${-h * 1.4} L${-w / 2},${-h * 1.4}Z" fill="#000" opacity="0"/>
 <path d="M${-w / 2},${h * .15} C${-w * .3},${-h * 1.05} ${w * .28},${-h * 1.1} ${w / 2},${h * .05} L${w / 2},${h * .52} C${w * .28},${-h * .45} ${-w * .3},${-h * .45} ${-w / 2},${h * .6}Z" fill="#1c1030" opacity=".38"/>
 <ellipse cx="${ix - rx * .35}" cy="${-h * .36}" rx="${w * .085}" ry="${h * .22}" fill="#fff"/>
 <circle cx="${ix + rx * .42}" cy="${h * .3}" r="${h * .1}" fill="#fff" opacity=".9"/>
 <path d="M${ix - rx * .6},${h * .5} Q${ix},${h * .85} ${ix + rx * .6},${h * .5}" fill="none" stroke="${light(I, .7)}" stroke-width="${h * .06}" opacity=".5"/>
</g>
<path d="${up}" fill="none" stroke="${INK}" stroke-width="${h * .24 * lashW}" stroke-linecap="round"/>
<path d="M${-w / 2 - 1},${h * .02} L${-w / 2 - w * .2},${-h * .22} L${-w / 2 + w * .14},${h * .28}Z" fill="${INK}"/>
<path d="M${-w / 2},${h * .15} ${lo.replace('Z', '')}" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".75"/>
<path d="M${-w * .46},${-h * .7} C${-w * .26},${-h * 1.45} ${w * .26},${-h * 1.5} ${w * .5},${-h * .55}" fill="none" stroke="${INK}" stroke-width="1.5" opacity=".45"/>
</g>`;
  }
  function brow(cx, cy, w, tilt, th, col, side) {
    const x1 = cx - w / 2 * side, x2 = cx + w / 2 * side, y1 = cy - tilt * side * 0 + tilt, y2 = cy - tilt;
    return `<path d="M${x1},${y1} Q${cx},${cy - th * 1.3 - Math.abs(tilt) * .3} ${x2},${y2} L${x2},${y2 + th} Q${cx},${cy - th * .2} ${x1},${y1 + th * .5}Z" fill="${col}"/>`;
  }
  function mouth(cx, cy, kind, w) {
    w = w || 34;
    const L = `fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"`;
    if (kind === 'smile') return `<path d="M${cx - w / 2},${cy} Q${cx},${cy + 16} ${cx + w / 2},${cy - 2}" ${L}/>`;
    if (kind === 'open') return `<path d="M${cx - w / 2},${cy} Q${cx},${cy + 26} ${cx + w / 2},${cy}Z" fill="#7a1f2e" stroke="${INK}" stroke-width="3"/><path d="M${cx - w * .3},${cy + 1} L${cx + w * .3},${cy + 1}" stroke="#fff" stroke-width="4"/>`;
    if (kind === 'shock') return `<ellipse cx="${cx}" cy="${cy + 8}" rx="9" ry="13" fill="#7a1f2e" stroke="${INK}" stroke-width="3"/>`;
    if (kind === 'smirk') return `<path d="M${cx - w / 2},${cy + 3} Q${cx},${cy + 5} ${cx + w / 2},${cy - 7}" ${L}/>`;
    if (kind === 'grit') return `<path d="M${cx - w / 2},${cy} L${cx + w / 2},${cy - 2} L${cx + w * .4},${cy + 9} L${cx - w * .4},${cy + 10}Z" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
    return `<path d="M${cx - w * .4},${cy + 2} Q${cx},${cy - 1} ${cx + w * .4},${cy + 2}" ${L}/>`;
  }

  /* ---------- hair styles ---------- */
  function spikes(n, r, base, a0, a1, cx, cy, rx, ry, rand) {
    const pts = []; for (let i = 0; i <= n * 2; i++) { const t = a0 + (a1 - a0) * i / (n * 2), tip = i % 2 === 1, k = tip ? 1 + base * (.6 + rand() * .8) : 1; pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]); } return pts;
  }
  const poly = p => 'M' + p.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' L') + 'Z';
  const HAIR = {
    spiky(c, o) { const R = rng(o.seed || 3), C = c, hl = mix(c, '#7a86c8', .55);
      const back = spikes(9, 1, (o.spk || .22), Math.PI * 1.04, Math.PI * 1.96, 200, 170, 118, 112, R); back.push([312, 215], [296, 200], [104, 200], [88, 215]);
      const fr = []; const n = 9; fr.push([92, 200]); const top = spikes(8, 1, (o.spk ? o.spk * .9 : .2), Math.PI * 1.02, Math.PI * 1.98, 200, 172, 112, 98, R); top.forEach(p => fr.push(p)); fr.push([310, 205]);
      for (let k = n; k >= 0; k--) { const x = 296 - (k / n) * 192 * -1 - 192; const xx = 104 + (n - k) / n * 192; fr.push([xx + 8, 146 + (R() * 26 + (k % 2 ? 14 : 0)) * (o.bang || 1)]); fr.push([xx - 4, 124 + R() * 12]); }
      return { back: `<path d="${poly(back)}" fill="${dark(C, .15)}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
        front: `<path d="${poly(fr)}" fill="${C}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M140,112 Q170,100 206,106 Q176,118 150,128Z" fill="${hl}" opacity=".8"/><path d="M226,112 Q252,112 272,128 Q246,122 226,118Z" fill="${hl}" opacity=".6"/>` }; },
    spikyUp(c, o) { const R = rng(o.seed || 7), hl = mix(c, '#e8b070', .5);
      const back = spikes(7, 1, .55, Math.PI * 1.02, Math.PI * 1.98, 200, 168, 116, 106, R); back.push([310, 215], [296, 190], [104, 190], [90, 215]);
      const fr = [[96, 200]]; spikes(6, 1, .45, Math.PI * 1.05, Math.PI * 1.95, 200, 172, 108, 96, R).forEach(p => fr.push(p)); fr.push([306, 205], [286, 150], [262, 178], [236, 138], [208, 176], [176, 140], [150, 176], [124, 146]);
      return { back: `<path d="${poly(back)}" fill="${dark(c, .15)}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`, front: `<path d="${poly(fr)}" fill="${c}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M150,105 Q190,92 230,104 Q190,112 160,122Z" fill="${hl}" opacity=".7"/>` }; },
    side(c) { const hl = mix(c, '#6a78b8', .5);
      return { back: `<path d="M96,215 C84,120 150,70 206,72 C262,72 318,122 304,215 C300,160 270,128 206,128 C140,128 108,160 96,215Z" fill="${dark(c, .15)}" stroke="${INK}" stroke-width="3"/>`,
        front: `<path d="M94,222 C80,110 150,62 210,68 C272,72 322,120 306,222 C304,180 292,150 270,140 C236,150 190,150 150,138 C124,150 108,180 94,222Z" fill="${c}" stroke="${INK}" stroke-width="3"/><path d="M150,138 C190,150 236,150 270,140" fill="none" stroke="${INK}" stroke-width="2"/><path d="M130,92 Q180,70 232,84 Q180,88 140,108Z" fill="${hl}" opacity=".7"/>` }; },
    buzz(c) { return { back: '', front: `<path d="M100,185 C92,110 150,78 202,78 C258,78 312,112 302,185 C294,150 268,128 200,128 C136,128 108,150 100,185Z" fill="${mix(c, '#5a5a66', .25)}" stroke="${INK}" stroke-width="3"/>` }; },
    long(c) { const sh = mix(c, '#8a96b8', .45);
      return { back: `<path d="M92,210 C70,110 140,58 205,60 C270,60 338,110 316,210 C330,300 326,380 318,440 L86,440 C74,380 78,300 92,210Z" fill="${sh}" stroke="${INK}" stroke-width="3"/>`,
        front: `<path d="M96,230 C74,110 150,60 205,64 C262,64 334,112 306,230 C306,190 290,150 268,134 C250,160 222,170 205,130 C192,170 160,160 140,134 C112,152 100,190 96,230Z" fill="${c}" stroke="${INK}" stroke-width="3"/><path d="M118,160 C124,230 112,300 108,380 M292,160 C288,230 300,300 304,380" fill="none" stroke="${sh}" stroke-width="2.5"/>` }; }
  };

  /* ---------- outfits ---------- */
  const OUT = {
    hoodie(o) { const t = o.top, tr = o.trim; return `<path d="M60,470 C70,400 110,372 200,368 C290,372 330,400 340,470Z" fill="${t}" stroke="${INK}" stroke-width="3"/>
<path d="M118,372 C100,350 150,330 200,338 C250,330 300,350 282,372 C250,392 150,392 118,372Z" fill="${tr}" stroke="${INK}" stroke-width="3"/>
<path d="M176,384 L172,440 M224,384 L228,440" stroke="#e8e8f0" stroke-width="3" stroke-linecap="round"/><circle cx="172" cy="444" r="4" fill="#e8e8f0"/><circle cx="228" cy="444" r="4" fill="#e8e8f0"/>
<path d="M120,430 C150,420 250,420 280,430" fill="none" stroke="${tr}" stroke-width="3" opacity=".7"/>`; },
    jacket(o) { const t = o.top; return `<path d="M60,470 C70,400 110,372 200,368 C290,372 330,400 340,470Z" fill="#e9e9f0" stroke="${INK}" stroke-width="3"/>
<path d="M60,470 C70,400 112,372 168,370 L196,470Z M340,470 C330,400 288,372 232,370 L204,470Z" fill="${t}" stroke="${INK}" stroke-width="3"/>
<path d="M150,368 L178,408 L196,372Z M250,368 L222,408 L204,372Z" fill="${mix(t, '#000', .15)}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`; },
    uniform(o) { return `<path d="M60,470 C70,400 110,372 200,368 C290,372 330,400 340,470Z" fill="${o.top}" stroke="${INK}" stroke-width="3"/><path d="M158,370 L200,420 L242,370 L226,364 L200,392 L174,364Z" fill="#f3f3f8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`; },
    robe(o) { return `<path d="M56,470 C66,398 108,370 200,366 C292,370 334,398 344,470Z" fill="${o.top}" stroke="${INK}" stroke-width="3"/><path d="M200,372 L200,470" stroke="${o.trim}" stroke-width="7"/><path d="M110,382 C140,420 170,440 200,448 C230,440 260,420 290,382" fill="none" stroke="${o.trim}" stroke-width="5"/><path d="M118,392 L142,470 M282,392 L258,470" stroke="${o.trim}" stroke-width="3" opacity=".7"/><circle cx="200" cy="432" r="11" fill="${o.trim}" stroke="${INK}" stroke-width="2.5"/>`; }
  };

  /* ---------- a whole head + shoulders from one parameter object ---------- */
  function portrait(d) {
    const fw = d.faceW || 100, cp = d.chin || 52, skin = d.skin, sh = mix(skin, '#5a2a30', .28);
    const face = `M200,92 C${200 + fw * .72},92 ${200 + fw * 1.02},150 ${200 + fw},215 C${200 + fw * .98},290 ${200 + cp},346 200,354 C${200 - cp},346 ${200 - fw * .98},290 ${200 - fw},215 C${200 - fw * 1.02},150 ${200 - fw * .72},92 200,92Z`;
    const eyeY = d.eyeY || 232, es = d.eyeW || 58, eh = d.eyeH || 27, gap = d.eyeGap || 52;
    const h = (HAIR[d.hairStyle] || HAIR.spiky)(d.hair, d);
    const fx = d.face || 'neutral';
    const bt = (fx === 'angry' || fx === 'shout') ? 7 : fx === 'stern' ? 4 : fx === 'sad' ? -6 : 0, closed = fx === 'closed';
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 470" width="400" height="470">`;
    s += (d.bg && !d.noBody ? `<rect width="400" height="470" fill="${d.bg}"/>` : '');
    s += h.back;
    if (!d.noBody) s += `<path d="M168,330 L168,380 C180,396 220,396 232,380 L232,330Z" fill="${sh}" stroke="${INK}" stroke-width="3"/>`;
    if (!d.noBody) s += (OUT[d.outfit] || OUT.hoodie)(d);
    if (d.hood) s += `<path d="M120,376 C96,330 120,300 150,318 L150,376Z M280,376 C304,330 280,300 250,318 L250,376Z" fill="${d.trim}" stroke="${INK}" stroke-width="3" opacity=".0"/>`;
    s += `<ellipse cx="${200 - fw - 2}" cy="${eyeY + 6}" rx="13" ry="22" fill="${skin}" stroke="${INK}" stroke-width="3"/><ellipse cx="${200 + fw + 2}" cy="${eyeY + 6}" rx="13" ry="22" fill="${skin}" stroke="${INK}" stroke-width="3"/>`;
    s += `<path d="${face}" fill="${skin}" stroke="${INK}" stroke-width="3.2"/>`;
    s += `<path d="M${200 - fw * .96},${eyeY + 50} C${200 - fw * .9},296 ${200 - cp},340 200,350 C${200 + cp},340 ${200 + fw * .9},296 ${200 + fw * .96},${eyeY + 50} C${200 + fw * .7},320 ${200 - fw * .7},320 ${200 - fw * .96},${eyeY + 50}Z" fill="${sh}" opacity=".35"/>`;
    s += `<ellipse cx="${200 - gap - 20}" cy="${eyeY + 34}" rx="20" ry="9" fill="#ff7a7a" opacity="${d.blush == null ? .28 : d.blush}"/><ellipse cx="${200 + gap + 20}" cy="${eyeY + 34}" rx="20" ry="9" fill="#ff7a7a" opacity="${d.blush == null ? .28 : d.blush}"/>`;
    s += eye(200 - gap, eyeY, es, eh, { iris: d.eye, side: -1, lash: d.lash, look: d.look, lid: fx === 'sad' ? .3 : 0, closed });
    s += eye(200 + gap, eyeY, es, eh, { iris: d.eye, side: 1, lash: d.lash, look: d.look, lid: fx === 'sad' ? .3 : 0, closed });
    const bc = d.brow || mix(d.hair, '#000', .2), bw = es * 1.05, by = eyeY - eh * 2.1;
    s += brow(200 - gap, by, bw, bt, d.browTh || 6, bc, -1) + brow(200 + gap, by, bw, -bt, d.browTh || 6, bc, 1);
    s += `<path d="M198,${eyeY + 40} Q204,${eyeY + 50} 197,${eyeY + 54}" fill="none" stroke="${sh}" stroke-width="2.5" stroke-linecap="round"/>`;
    s += mouth(200, eyeY + 84, fx === 'angry' ? 'grit' : fx === 'shock' ? 'shock' : (fx === 'laugh' || fx === 'shout') ? 'open' : fx === 'smile' ? 'smile' : (d.mouth || 'neutral'), fx === 'shout' ? 46 : 0);
    if (d.scar) s += `<path d="M${200 + gap + 8},${eyeY + 22} L${200 + gap + 30},${eyeY + 46}" stroke="#7a2a2a" stroke-width="3.5" stroke-linecap="round"/><path d="M${200 + gap + 14},${eyeY + 40} L${200 + gap + 26},${eyeY + 32}" stroke="#7a2a2a" stroke-width="2" stroke-linecap="round"/>`;
    if (d.chinscar) s += `<path d="M${200 + 14},${eyeY + 112} L${200 + 28},${eyeY + 122}" stroke="#c98a78" stroke-width="3" stroke-linecap="round"/>`;
    if (d.glasses) s += `<g fill="#cfe8ff" fill-opacity=".14" stroke="#222" stroke-width="3.5"><rect x="${200 - gap - es * .62}" y="${eyeY - eh * 1.5}" width="${es * 1.24}" height="${eh * 2.9}" rx="12"/><rect x="${200 + gap - es * .62}" y="${eyeY - eh * 1.5}" width="${es * 1.24}" height="${eh * 2.9}" rx="12"/><path d="M${200 - gap + es * .62},${eyeY - 2} L${200 + gap - es * .62},${eyeY - 2}" fill="none"/></g>`;
    if (d.beard) s += `<path d="M110,262 C112,330 150,420 200,436 C250,420 288,330 290,262 C270,300 240,318 200,318 C160,318 130,300 110,262Z" fill="${d.beard}" stroke="${INK}" stroke-width="3"/><path d="M168,300 Q200,288 232,300 Q200,316 168,300Z" fill="${d.beard}" stroke="${INK}" stroke-width="2.5"/><path d="M170,352 C176,392 190,420 200,430 M230,352 C224,392 210,420 200,430" fill="none" stroke="#b9c0d4" stroke-width="2"/>`;
    if (d.wrinkles) s += `<path d="M146,${eyeY - 66} Q200,${eyeY - 78} 254,${eyeY - 66} M146,${eyeY - 54} Q200,${eyeY - 64} 254,${eyeY - 54}" fill="none" stroke="${sh}" stroke-width="2.4"/>`;
    if (d.pendant) s += `<path d="M150,380 Q200,438 250,380" fill="none" stroke="#c9a44a" stroke-width="3"/><circle cx="200" cy="420" r="10" fill="#c9a44a" stroke="${INK}" stroke-width="2.5"/>`;
    s += h.front;
    if (d.headband) { const hb = d.headband; s += `<path d="M96,150 C150,128 250,128 304,150 L306,184 C250,164 150,164 94,184Z" fill="${hb}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M140,142 C150,150 150,170 142,176 M262,142 C254,150 254,170 262,176" fill="none" stroke="${mix(hb, '#8a90a8', .5)}" stroke-width="2"/>`; if (d.hbTail !== 0) s += `<path d="M296,160 C334,176 352,226 344,296 L322,288 C330,240 316,206 292,186Z M300,170 C322,200 318,246 306,276 L288,266 C298,236 296,206 286,184Z" fill="${hb}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`; }
    return s + '</svg>';
  }
  root.AnimeParts = { INK, eye, brow, mouth, HAIR, OUT, portrait, mix };
  /* the five characters of THE MARK, as parameters */
  root.AnimeParts.CAST = {
    aryan: { skin: '#a86d4f', hair: '#14151c', hairStyle: 'spiky', eye: '#5a3422', outfit: 'hoodie', top: '#b6323c', trim: '#6c1d28', scar: true, faceW: 98, chin: 48, seed: 3 },
    raghav: { skin: '#b9825c', hair: '#6a4026', hairStyle: 'spikyUp', eye: '#6a3a1c', outfit: 'jacket', top: '#5a3a24', chinscar: true, mouth: 'smirk', faceW: 104, chin: 56, eyeH: 24, seed: 7 },
    dev: { skin: '#d2a07a', hair: '#15151c', hairStyle: 'side', eye: '#3a4a6a', outfit: 'uniform', top: '#3f6fb8', glasses: true, faceW: 94, chin: 46 },
    kabir: { skin: '#b9825c', hair: '#1b1612', hairStyle: 'buzz', eye: '#2a2018', outfit: 'hoodie', top: '#7c808a', trim: '#5c606a', faceW: 112, chin: 62, eyeH: 22, lash: .8 },
    grandmaster: { skin: '#dcbfa8', hair: '#eef0f6', hairStyle: 'long', eye: '#7fc4f2', outfit: 'robe', top: '#14141c', trim: '#c9a44a', beard: '#f2f4fa', wrinkles: true, pendant: true, faceW: 96, chin: 50, lash: .7, blush: .1 }
  };
})(typeof window !== 'undefined' ? window : globalThis);
