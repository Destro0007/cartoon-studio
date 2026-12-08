/* Full-body front figure from parameters (martial-artist build). Uses the shared head from animeparts.js. */
(function (root) {
  const A = root.AnimeParts, INK = A.INK, mix = A.mix;
  function fullBodyFront(d) {
    const skin = d.skin, sk2 = mix(skin, '#7a3a30', .22), v = d.vest, v2 = mix(v, '#0a1020', .3), v3 = mix(v, '#ffffff', .12), pt = d.pants, pt2 = mix(pt, '#000', .35), pt3 = mix(pt, '#9aa0b8', .14), tr = d.trim, belt = d.belt;
    const S = (cx => cx), L = (x) => 280 - (x - 280), o = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
    const mirror = f => f(1) + `<g transform="translate(560 0) scale(-1 1)">${f(1)}</g>`;
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 1000" width="560" height="1000">`;
    s += `<ellipse cx="280" cy="962" rx="200" ry="20" fill="#000" opacity=".18"/>`;
    // legs (baggy pants) + boots, left leg drawn then mirrored
    s += mirror(() => `<path d="M186,486 C170,560 158,650 164,730 C168,790 182,820 206,846 L270,846 C272,780 276,700 280,486Z" fill="${pt}" ${o}/>
<path d="M200,520 C190,600 190,700 206,820 M240,560 C248,640 250,730 250,830" fill="none" stroke="${pt2}" stroke-width="3" opacity=".7"/>
<path d="M176,640 C196,660 224,660 244,646" fill="none" stroke="${pt3}" stroke-width="3" opacity=".5"/>
<path d="M204,846 C204,880 202,900 200,918 L270,918 C268,896 268,870 270,846Z" fill="${d.boots}" ${o}/>
<path d="M200,918 C186,940 180,952 190,960 L270,960 C276,946 272,930 270,918Z" fill="${d.boots}" ${o}/><path d="M188,958 L272,958" stroke="#6b4a2a" stroke-width="5" stroke-linecap="round"/>
<ellipse cx="237" cy="852" rx="36" ry="9" fill="${pt2}" ${o}/>`);
    // arms (sleeveless): upper arm skin, forearm + wrap + fist
    s += mirror(() => `<path d="M176,236 C150,262 136,330 138,392 C140,430 142,466 146,500 L176,504 C180,450 184,400 188,360 C192,320 196,280 200,246Z" fill="${skin}" ${o}/>
<path d="M146,330 C158,350 160,378 154,402 M168,270 C176,296 178,326 172,350" fill="none" stroke="${sk2}" stroke-width="2.6" opacity=".7"/>
<path d="M144,498 L180,504 L182,552 L142,546Z" fill="#ecedf2" ${o}/><path d="M146,508 L180,516 M146,520 L181,528 M145,532 L181,540" stroke="#a9aebf" stroke-width="2"/>
<path d="M140,544 C128,552 126,584 134,602 C146,616 172,612 184,598 C190,580 186,560 182,550Z" fill="${skin}" ${o}/><path d="M150,566 L174,570 M148,582 L172,586" stroke="${sk2}" stroke-width="2.2" opacity=".8"/>`);
    // vest
    s += `<path d="M176,232 C200,214 240,208 280,210 C320,208 360,214 384,232 C388,300 380,400 374,470 L186,470 C180,400 172,300 176,232Z" fill="${v}" ${o}/>`;
    s += `<path d="M240,214 L280,330 L320,214 L296,214 L280,258 L264,214Z" fill="${skin}" stroke="none"/>`;
    s += `<path d="M232,230 L286,440" stroke="${tr}" stroke-width="22" fill="none"/><path d="M328,230 L274,440" stroke="${tr}" stroke-width="22" fill="none"/><path d="M232,230 L286,440 M328,230 L274,440" stroke="${INK}" stroke-width="2" fill="none" opacity=".5"/>`;
    s += `<path d="M236,214 C250,230 266,300 288,420 M324,214 C310,230 294,300 272,420" fill="none" stroke="${INK}" stroke-width="3"/>`;
    s += `<path d="M180,250 L206,248 L204,330 L184,326Z M380,250 L354,248 L356,330 L376,326Z" fill="#ecedf2" ${o}/>`;
    s += `<path d="M200,360 C204,400 202,440 200,466 M360,360 C356,400 358,440 360,466 M232,370 C230,410 236,440 240,466 M328,370 C330,410 324,440 320,466" fill="none" stroke="${v2}" stroke-width="3" opacity=".7"/><path d="M196,300 C220,320 230,340 232,372 M364,300 C340,320 330,340 328,372" fill="none" stroke="${v3}" stroke-width="3" opacity=".5"/>`;
    // belt
    s += `<path d="M184,450 L376,450 L376,488 L184,488Z" fill="${belt}" ${o}/><path d="M184,458 L376,458" stroke="#444" stroke-width="2" opacity=".6"/>`;
    s += `<path d="M262,470 L246,566 L276,552 L282,480Z M298,470 L316,570 L286,552 L278,480Z" fill="${belt}" ${o}/><rect x="262" y="454" width="36" height="36" rx="10" fill="${belt}" ${o}/><path d="M270,462 L290,482 M290,462 L270,482" stroke="#555" stroke-width="2.4"/>`;
    // neck + head
    s += `<path d="M248,196 L248,232 C262,250 298,250 312,232 L312,196Z" fill="${skin}" ${o}/>`;
    const hd = A.portrait(Object.assign({}, d.head, { noBody: true }));
    s += hd.replace('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 470" width="400" height="470">', '<svg x="150" y="-20" width="260" height="305" viewBox="0 0 400 470" overflow="visible">');
    return s + '</svg>';
  }
  root.AnimeParts.fullBodyFront = fullBodyFront;
  root.AnimeParts.CAST.fighter = { skin: '#f1bd94', hair: '#17171d', hairStyle: 'spiky', eye: '#b8782a', spk: .1, bang: .6, browTh: 9, headband: '#ecedf2', faceW: 96, chin: 50, eyeH: 24, eyeW: 52, outfit: 'uniform', top: '#3d5683', blush: .08 };
  root.AnimeParts.FIGHTER_BODY = { skin: '#f1bd94', vest: '#3d5683', trim: '#ecedf2', pants: '#2c2c33', boots: '#202026', belt: '#16161b', head: root.AnimeParts.CAST.fighter };
})(window);
