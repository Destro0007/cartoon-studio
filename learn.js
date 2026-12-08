/* ToonLearn: learns from reference pictures, offline, no AI model.
   For each picture it cuts the figure out, finds colours by body region (hair/skin/top/legs/boots/outline),
   measures proportions (head size, width, pose box) and saves a "learned character" in the phone.
   Learned characters are then usable by name in prompts and the character designer. */
(function (G) {
  const TL = G.ToonLearn = {}; const KEY = 'toonlearn.v1';
  const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('');
  const lum = (r, g, b) => .299 * r + .587 * g + .114 * b;
  const sat = (r, g, b) => { const M = Math.max(r, g, b), m = Math.min(r, g, b); return M ? (M - m) / M : 0; };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  async function toImage(src) { const b = src instanceof Blob ? src : await (await fetch(src)).blob(); const u = URL.createObjectURL(b); const im = new Image(); im.src = u; await im.decode(); return im; }
  // dominant colours of a pixel list (skips outline-dark & near-white-grey unless asked)
  function dominant(px, n, minD) { const bins = new Map(); for (const p of px) { const k = (p[0] >> 4) << 8 | (p[1] >> 4) << 4 | (p[2] >> 4); const e = bins.get(k) || [0, 0, 0, 0]; e[0] += p[0]; e[1] += p[1]; e[2] += p[2]; e[3]++; bins.set(k, e); }
    const arr = [...bins.values()].map(e => [e[0] / e[3], e[1] / e[3], e[2] / e[3], e[3]]).sort((a, b) => b[3] - a[3]); const out = []; for (const c of arr) { if (out.every(o => dist(o, c) > (minD || 60))) out.push(c); if (out.length >= n) break; } return out; }
  TL.analyse = async function (src, name) {
    const im = await toImage(src); const S = 480, k = Math.min(1, S / Math.max(im.width, im.height)), W = Math.round(im.width * k), H = Math.round(im.height * k);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H); const d = x.getImageData(0, 0, W, H), D = d.data;
    // background = transparent pixels, else most common border colour, flood-filled from the border
    const bg = new Uint8Array(W * H); let hasAlpha = false; for (let i = 3; i < D.length; i += 4) if (D[i] < 40) { hasAlpha = true; break; }
    if (hasAlpha) { for (let i = 0; i < W * H; i++) bg[i] = D[i * 4 + 3] < 40 ? 1 : 0; }
    else { const bd = []; for (let i = 0; i < W; i++) { bd.push([D[i * 4], D[i * 4 + 1], D[i * 4 + 2]]); const j = ((H - 1) * W + i) * 4; bd.push([D[j], D[j + 1], D[j + 2]]); } for (let j = 0; j < H; j++) { let a = j * W * 4, b = (j * W + W - 1) * 4; bd.push([D[a], D[a + 1], D[a + 2]]); bd.push([D[b], D[b + 1], D[b + 2]]); }
      const bc = dominant(bd, 1)[0], tol = 34, seen = new Uint8Array(W * H), st = []; const near = i => Math.hypot(D[i * 4] - bc[0], D[i * 4 + 1] - bc[1], D[i * 4 + 2] - bc[2]) < tol;
      for (let i = 0; i < W; i++) { st.push(i, (H - 1) * W + i); } for (let j = 0; j < H; j++) { st.push(j * W, j * W + W - 1); }
      while (st.length) { const i = st.pop(); if (seen[i] || !near(i)) continue; seen[i] = 1; bg[i] = 1; const px = i % W, py = (i / W) | 0; if (px > 0) st.push(i - 1); if (px < W - 1) st.push(i + 1); if (py > 0) st.push(i - W); if (py < H - 1) st.push(i + W); } }
    let x0 = W, x1 = 0, y0 = H, y1 = 0, cnt = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (!bg[j * W + i]) { cnt++; if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    if (cnt < 200) throw new Error('could not find a figure in this picture');
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    // region colours (figure-relative bands)
    const band = (a, b, f) => { const px = []; for (let j = y0 + Math.floor(bh * a); j < y0 + Math.floor(bh * b); j++) for (let i = x0; i <= x1; i++) { const q = j * W + i; if (bg[q]) continue; const r = D[q * 4], g = D[q * 4 + 1], bl = D[q * 4 + 2]; if (!f || f(r, g, bl)) px.push([r, g, bl]); } return px; };
    const notOutline = (r, g, b) => lum(r, g, b) > 38, vivid = (r, g, b) => lum(r, g, b) > 85 && sat(r, g, b) > .42;
    const isSkin = (r, g, b) => r > 150 && r > g && g > b && r - b > 25 && r - b < 130 && sat(r, g, b) < .5 && lum(r, g, b) > 120;
    const head = band(0, .2, notOutline), mid = band(.2, .55, notOutline), low = band(.55, .88, notOutline), feet = band(.88, 1, notOutline);
    const skinPx = band(0, 1, isSkin); const skin = skinPx.length > 60 ? dominant(skinPx, 1)[0] : null;
    const hairPx = head.filter(p => !isSkin(...p)); const pick = (px, alt) => { const c = dominant(px.length ? px : alt, 1)[0]; return c ? hex(c[0], c[1], c[2]) : null; };
    const allp = band(0, 1, notOutline); const pal = dominant(allp, 8, 48).map(c => hex(c[0], c[1], c[2]));
    const vivP = dominant(band(0, 1, vivid), 3, 70).map(c => hex(c[0], c[1], c[2]));
    const dark = []; for (let q = 0; q < W * H; q++) if (!bg[q]) { const r = D[q * 4], g = D[q * 4 + 1], b = D[q * 4 + 2]; if (lum(r, g, b) < 60) dark.push([r, g, b]); } const ol = dominant(dark, 1)[0];
    // head height: first row from the top where the width jumps (shoulders)
    const wid = []; for (let j = y0; j <= y1; j++) { let a = W, b = -1; for (let i = x0; i <= x1; i++) if (!bg[j * W + i]) { if (i < a) a = i; if (i > b) b = i; } wid.push(b >= a ? b - a + 1 : 0); }
    let headH = bh * .16; const w0 = wid.slice(0, Math.floor(bh * .3)); const mw = Math.max(...w0.slice(0, Math.floor(bh * .12)), 1); for (let j = Math.floor(bh * .08); j < w0.length; j++) if (w0[j] > mw * 1.55) { headH = j; break; }
    // small cut-out thumbnail (transparent)
    const c2 = document.createElement('canvas'); const ts = 256, ks = Math.min(ts / bw, ts / bh); c2.width = Math.round(bw * ks); c2.height = Math.round(bh * ks); const o = document.createElement('canvas'); o.width = bw; o.height = bh; const ox = o.getContext('2d'), od = ox.createImageData(bw, bh);
    for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) { const q = (y0 + j) * W + x0 + i, p = (j * bw + i) * 4; od.data[p] = D[q * 4]; od.data[p + 1] = D[q * 4 + 1]; od.data[p + 2] = D[q * 4 + 2]; od.data[p + 3] = bg[q] ? 0 : 255; } ox.putImageData(od, 0, 0); c2.getContext('2d').drawImage(o, 0, 0, c2.width, c2.height);
    const aspect = bw / bh, heads = bh / headH;
    const pose = aspect > 1.25 ? 'lying/wide' : aspect > .8 ? 'action (kick/leap/lunge)' : 'standing/stance';
    return { name: (name || 'learned').toLowerCase().replace(/[^a-z0-9]/g, '') || 'learned', skin: skin ? hex(...skin) : '#f4d2b8', hair: pick(hairPx, head), top: pick(mid, allp), pants: pick(low, mid), boots: pick(feet, low), trim: vivP[0] || pal[3] || '#e0b84a', outline: ol ? hex(...ol) : '#14141c', palette: pal, vivid: vivP, aspect: +aspect.toFixed(2), heads: +heads.toFixed(1), cover: +(cnt / (W * H)).toFixed(2), alpha: hasAlpha, pose, build: (aspect < .8 && heads < 4.2) ? 'kid' : (aspect < .8 && bw / bh > .5) ? 'big' : 'slim', thumb: c2.toDataURL('image/png'), when: Date.now() };
  };
  // ---- storage (localStorage; thumbnails are small) ----
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { for (const k in o) delete o[k].thumb; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e2) {} } };
  TL.list = () => Object.values(load()).sort((a, b) => b.when - a.when);
  TL.get = n => load()[(n || '').toLowerCase()];
  TL.remove = n => { const o = load(); delete o[(n || '').toLowerCase()]; save(o); };
  // learn one picture; several pictures of the same name merge (colours stay, poses are counted)
  TL.learn = async function (src, name) { const p = await TL.analyse(src, name), o = load(), old = o[p.name]; if (old) { p.poses = (old.poses || [old.pose]).concat(p.pose).slice(-12); p.count = (old.count || 1) + 1; if (old.thumb && !p.thumb) p.thumb = old.thumb; } else { p.poses = [p.pose]; p.count = 1; } o[p.name] = p; save(o); TL.apply(p); return p; };
  // make it usable as a character in the artist (name works in prompts)
  const H = { slim: 620, big: 760, kid: 470 };
  TL.apply = function (p) { const A = G.ToonArtist; if (!A || !A.CH) return false; A.CH[p.name] = { H: H[p.build] || 620, build: p.build, skin: p.skin, hair: p.hair, style: 'spiky', eye: p.vivid[1] || '#4aa8e8', top: p.top, trim: p.trim, pants: p.pants, boots: p.boots, learned: true }; return true; };
  TL.applyAll = () => TL.list().forEach(TL.apply);
  TL.summary = p => p.name + ': hair ' + p.hair + ', top ' + p.top + ', pants ' + p.pants + ', boots ' + p.boots + ', outline ' + p.outline + ', ' + p.heads + ' heads tall, ' + p.build + ' build, seen ' + (p.count || 1) + ' picture(s)';

  // ---- automatic learning: no button. Any picture the person opens, drops, pastes or picks in the app is studied quietly. ----
  const nameOf = f => ((f && f.name) || 'learned').replace(/\.[a-z0-9]+$/i, '').replace(/[^a-z0-9]+/gi, '').toLowerCase().slice(0, 14) || 'learned';
  const toast = (m) => { try { const d = document.createElement('div'); d.textContent = m; d.style.cssText = 'position:fixed;left:50%;bottom:76px;transform:translateX(-50%);background:#101830e6;color:#fff;padding:8px 14px;border-radius:14px;font:13px system-ui;z-index:99999;max-width:86%;text-align:center'; document.body.appendChild(d); setTimeout(() => d.remove(), 3200); } catch (e) {} };
  // ---- scenes: wide pictures with no single figure become backgrounds, saved in IndexedDB, usable by name in a shot ----
  const idb = () => new Promise((res, rej) => { const q = indexedDB.open('toonlearn-bg', 1); q.onupgradeneeded = () => q.result.createObjectStore('bg'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  const idbPut = async (k, v) => { const d = await idb(); return new Promise(r => { const t = d.transaction('bg', 'readwrite'); t.objectStore('bg').put(v, k); t.oncomplete = () => r(); t.onerror = () => r(); }); };
  const idbAll = async () => { const d = await idb(); return new Promise(r => { const out = []; const q = d.transaction('bg').objectStore('bg').openCursor(); q.onsuccess = () => { const c = q.result; if (c) { out.push([c.key, c.value]); c.continue(); } else r(out); }; q.onerror = () => r(out); }); };
  const regBG = (name, url) => new Promise(r => { const im = new Image(); im.onload = () => { if (G.ToonArtist) { G.ToonArtist.userBG = G.ToonArtist.userBG || {}; G.ToonArtist.userBG[name] = im; } r(true); }; im.onerror = () => r(false); im.src = url; });
  TL.saveScene = async function (file, name) { const im = await toImage(file), k = Math.min(1, 1600 / im.width), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); const url = cv.toDataURL('image/jpeg', .88); await idbPut(name, url); await regBG(name, url); return name; };
  TL.loadScenes = async function () { try { for (const [k, v] of await idbAll()) await regBG(k, v); } catch (e) {} };
  TL.auto = async function (files) { let n = 0; for (const f of files) { if (!/^image\//.test(f.type || '')) continue; const nm = nameOf(f);
      try { const im = await toImage(f); let isScene = im.width / im.height >= 1.3; if (isScene) { try { const p = await TL.analyse(f, nm); isScene = !p.alpha && p.cover > .45; } catch (e) { isScene = true; } }
        if (isScene) { await TL.saveScene(f, nm); toast('Saved scene "' + nm + '" — write "' + nm + '" in a shot to use it'); n++; continue; } } catch (e) {}
      try { const p = await TL.learn(f, nm); n++; if (n === 1) toast('Learned "' + p.name + '" — use the name in your story'); } catch (e) {} } };
  document.addEventListener('change', e => { const t = e.target; if (t && t.type === 'file' && t.files && t.files.length) TL.auto([...t.files]); }, true);
  document.addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files.length) TL.auto([...e.dataTransfer.files]); }, true);
  document.addEventListener('paste', e => { const fs = [...((e.clipboardData && e.clipboardData.files) || [])]; if (fs.length) TL.auto(fs); }, true);
  window.addEventListener('load', () => setTimeout(() => { TL.applyAll(); TL.loadScenes(); }, 300));
})(window);
