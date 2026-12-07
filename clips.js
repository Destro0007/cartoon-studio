/* Studio Clips: image-to-video per shot (Puter.js, free credits) or imported MP4. Clips replace the drawn shot. */
(function (root) {
  const C = { clips: {}, busy: {}, model: 'wan-ai/wan2.7-i2v', test: false, server: (function () { try { return localStorage.getItem('clipServer') || ''; } catch (e) { return ''; } })() };
  root.ToonClips = C;
  const E = () => (typeof _engine !== 'undefined' ? _engine : null), cv = () => document.getElementById('animCanvas');

  C.has = i => !!C.clips[i];
  C.start = i => { const c = C.clips[i]; if (!c || c.frames) return; try { c.v.currentTime = 0; c.v.play().catch(() => {}); } catch (e) {} };
  C.draw = (ctx, i) => {
    const c = C.clips[i]; if (!c) return false;
    if (c.frames) { const e = E(), f = c.frames[Math.min(c.frames.length - 1, e.frame)]; ctx.drawImage(f, 0, 0, ctx.canvas.width, ctx.canvas.height); return true; }
    const v = c.v, W = ctx.canvas.width, H = ctx.canvas.height;
    if (v.readyState < 2) return false;
    const r = Math.max(W / v.videoWidth, H / v.videoHeight), w = v.videoWidth * r, h = v.videoHeight * r;
    ctx.drawImage(v, (W - w) / 2, (H - h) / 2, w, h); return true;
  };
  C.set = (i, url, blob) => new Promise((res, rej) => {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.crossOrigin = 'anonymous'; v.preload = 'auto';
    v.onloadeddata = () => { C.clips[i] = { v, url }; if (blob) C.save(i, blob); res(); }; v.onerror = () => rej(new Error('Clip could not be loaded')); v.src = url;
  });
  C.motionPrompt = sc => {
    const cap = n => n ? n.charAt(0).toUpperCase() + n.slice(1) : '', cs = sc.characters || [], a = cs[0], b = cs[1];
    const tail = ' Anime style, smooth 24 fps motion, keep the character design identical to the first frame.';
    const hit = a && (a.action === 'punch' || a.action === 'kick');
    if (hit) return cap(a.name) + (a.action === 'kick' ? ' throws a powerful spinning kick' : ' throws a fast powerful punch') + (b ? ' at ' + cap(b.name) + ', who ' + (b.action === 'block' ? 'blocks and slides back' : 'is knocked back') : '') + '. Dynamic camera push-in, motion smear, dust and debris.' + tail;
    const act = { stand: 'stands still, breathing, hair and clothes moving in the wind', run: 'runs forward', walk: 'walks forward', angry: 'glares with anger', sad: 'lowers his head sadly', shock: 'reacts in shock', laugh: 'laughs happily', trip: 'trips and falls' }[a && a.action] || 'moves slowly';
    return (a ? cap(a.name) : 'The hero') + ' ' + act + '. ' + (sc.caption || '') + ' Gentle camera movement.' + tail;
  };
  // render scene at a given frame and return a JPEG data URL (used as first / last frame)
  C.frameImage = (i, f) => {
    const e = E(), sc = e.scenes[i], keep = [e.sceneIdx, e.frame, e.playing];
    e.sceneIdx = i; e.frame = f; const ev = sc.events; sc.events = []; ToonFX.reset(); ToonFX.render(sc, f); ToonFX.reset(); sc.events = ev;
    const url = cv().toDataURL('image/jpeg', 0.9); e.sceneIdx = keep[0]; e.frame = keep[1]; e.playing = keep[2]; return url;
  };

  // ---- Storyboard preview: still panels for every shot, approve before the long render ----
  C.storyboard = () => {
    const e = E(); if (!e || !e.scenes) { alert('Load a story first'); return; }
    let ov = document.getElementById('sbOverlay'); if (ov) ov.remove();
    ov = document.createElement('div'); ov.id = 'sbOverlay'; ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#111;color:#fff;overflow:auto;padding:12px;font:14px sans-serif';
    ov.innerHTML = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><b style="font-size:18px">🎬 Storyboard</b><button id="sbClose" style="padding:6px 14px">Close</button><span id="sbTotal"></span></div><div id="sbGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px"></div>';
    document.body.appendChild(ov); document.getElementById('sbClose').onclick = () => ov.remove();
    const grid = document.getElementById('sbGrid'); let total = 0, i = 0;
    const step = () => {
      if (i >= e.scenes.length) { document.getElementById('sbTotal').textContent = 'Total ' + (total / 24).toFixed(1) + ' s, ' + e.scenes.length + ' shots'; return; }
      const sc = e.scenes[i], n = sc.frames || 48; total += n;
      const hits = (sc.events || []).filter(x => x.type === 'impact').map(x => Math.round(x.t * 24));
      const picks = hits.length ? [Math.max(2, hits[0] - 8), Math.max(3, hits[0] - 1)] : [Math.round(n * 0.2), Math.round(n * 0.7)];
      const card = document.createElement('div'); card.style.cssText = 'background:#222;border-radius:8px;padding:6px';
      let html = '<div style="font-size:12px;opacity:.8">Shot ' + (i + 1) + ' · ' + (n / 24).toFixed(1) + ' s · ' + (sc.act || '') + '</div>';
      picks.forEach(f => { try { html += '<img style="width:100%;border-radius:4px;margin-top:4px" src="' + C.frameImage(i, Math.min(n - 1, f)) + '">'; } catch (er) { } });
      html += '<div style="font-size:12px;margin-top:4px">' + String(sc.caption || '').replace(/</g, '&lt;') + '</div>';
      card.innerHTML = html; grid.appendChild(card); i++; setTimeout(step, 0);
    };
    step();
  };

  // ---- Layer export: each department draws its own layer for every frame (background, one per character, effects) ----
  C.layerJobs = i => { const sc = E().scenes[i]; return ['bg'].concat((sc.characters || []).map(ch => 'char:' + ch.name), ['fx']); };
  C.layers = async (i, from, to, step, onStatus) => {
    const e = E(), sc = e.scenes[i], keep = [e.sceneIdx, e.frame, e.playing], z = new JSZip(), jobs = C.layerJobs(i), c = cv(), x = c.getContext('2d');
    to = Math.min(to, (sc.frames || 1) - 1);
    for (const job of jobs) {
      onStatus && onStatus((job === 'bg' ? 'Background artist' : job === 'fx' ? 'Effects artist' : job.slice(5) + ' artist') + ' drawing…');
      window._layer = job; e.sceneIdx = i; ToonFX.reset();
      for (let f = 0; f <= to; f++) {
        e.frame = f; const want = f >= from && (f - from) % step === 0, W = c.width, H = c.height;
        x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); ToonFX.render(sc, f);
        if (want) {
          let out = c;
          if (job !== 'bg') {                                   // the canvas is opaque: recover transparency
            const a = x.getImageData(0, 0, W, H); let d = a.data;
            if (job === 'fx') { for (let p = 0; p < d.length; p += 4) { const m = Math.max(d[p], d[p + 1], d[p + 2]); if (m < 8) { d[p + 3] = 0; continue; } d[p] = Math.min(255, d[p] * 255 / m); d[p + 1] = Math.min(255, d[p + 1] * 255 / m); d[p + 2] = Math.min(255, d[p + 2] * 255 / m); d[p + 3] = m; } }
            else {                                              // second pass on white: alpha = 1 - (white - black)
              x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); ToonFX.render(sc, f); const wd = x.getImageData(0, 0, W, H).data;
              for (let p = 0; p < d.length; p += 4) { const al = Math.max(0, Math.min(1, 1 - (wd[p] - d[p] + wd[p + 1] - d[p + 1] + wd[p + 2] - d[p + 2]) / 765)); if (al < 0.02) { d[p + 3] = 0; continue; } d[p] = Math.min(255, d[p] / al); d[p + 1] = Math.min(255, d[p + 1] / al); d[p + 2] = Math.min(255, d[p + 2] / al); d[p + 3] = al * 255; }
            }
            out = document.createElement('canvas'); out.width = W; out.height = H; out.getContext('2d').putImageData(a, 0, 0);
          }
          const b = await new Promise(r => out.toBlob(r, 'image/png')); z.file('layers/' + job.replace(':', '_') + '/frame_' + String(f).padStart(4, '0') + '.png', b);
        }
        if (f % 20 === 0) await new Promise(r => setTimeout(r, 0));
      }
    }
    window._layer = null; ToonFX.reset(); e.sceneIdx = keep[0]; e.frame = keep[1]; e.playing = keep[2];
    return z.generateAsync({ type: 'blob' });
  };
  C.layersUI = async () => {
    const e = E(); if (!e || !e.scenes) { alert('Load a story first'); return; }
    const n = +prompt('Which shot number to export in layers? (1 to ' + e.scenes.length + ')', '7'); if (!n || n < 1 || n > e.scenes.length) return;
    const sc = e.scenes[n - 1], to = Math.min((sc.frames || 48) - 1, +prompt('Last frame (shot has ' + sc.frames + ' frames)', Math.min(sc.frames - 1, 95)) || 95);
    let st = document.getElementById('lyStatus'); if (!st) { st = document.createElement('div'); st.id = 'lyStatus'; st.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:10001;background:#000c;color:#fff;padding:8px 12px;border-radius:8px;font:13px sans-serif'; document.body.appendChild(st); }
    try { const blob = await C.layers(n - 1, 0, to, 2, t => st.textContent = t); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'shot' + n + '-layers.zip'; a.click(); st.textContent = 'Layers saved (' + C.layerJobs(n - 1).length + ' departments)'; } catch (er) { st.textContent = 'Layer export failed: ' + er.message; }
    setTimeout(() => st.remove(), 5000);
  };
  // ---- Option 1: pure-code, offline in-betweening (block-matching motion + two-way warp, no AI) ----
  const px = (im, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h); };
  C.inbetween = (A, B, n, W, H) => {
    W = W || 512; H = H || 288; const a = px(A, W, H), b = px(B, W, H), bs = 8, R = 20, bw = Math.ceil(W / bs), bh = Math.ceil(H / bs);
    const g = d => { const o = new Float32Array(W * H); for (let i = 0; i < W * H; i++) o[i] = d.data[i * 4] * .3 + d.data[i * 4 + 1] * .59 + d.data[i * 4 + 2] * .11; return o; }, ga = g(a), gb = g(b);
    const fx = new Float32Array(bw * bh), fy = new Float32Array(bw * bh);
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
      let best = 1e12, bdx = 0, bdy = 0; const x0 = bx * bs, y0 = by * bs;
      for (let dy = -R; dy <= R; dy += 2) for (let dx = -R * 2; dx <= R * 2; dx += 2) {
        let sad = 0; for (let y = 0; y < bs; y += 2) { const yy = y0 + y, y1 = yy + dy; if (yy >= H || y1 < 0 || y1 >= H) { sad += 2000; continue; } for (let x = 0; x < bs; x += 2) { const xx = x0 + x, x1 = xx + dx; if (xx >= W || x1 < 0 || x1 >= W) { sad += 255; continue; } sad += Math.abs(ga[yy * W + xx] - gb[y1 * W + x1]); } }
        sad += (Math.abs(dx) + Math.abs(dy)) * 0.6; if (sad < best) { best = sad; bdx = dx; bdy = dy; }
      } fx[by * bw + bx] = bdx; fy[by * bw + bx] = bdy;
    }
    const samp = (arr, x, y) => { const gx = Math.max(0, Math.min(bw - 1.001, x / bs - .5)), gy = Math.max(0, Math.min(bh - 1.001, y / bs - .5)), x0 = gx | 0, y0 = gy | 0, tx = gx - x0, ty = gy - y0; return (arr[y0 * bw + x0] * (1 - tx) + arr[y0 * bw + x0 + 1] * tx) * (1 - ty) + (arr[(y0 + 1) * bw + x0] * (1 - tx) + arr[(y0 + 1) * bw + x0 + 1] * tx) * ty; };
    const bil = (d, x, y, o, k) => { x = Math.max(0, Math.min(W - 1.001, x)); y = Math.max(0, Math.min(H - 1.001, y)); const x0 = x | 0, y0 = y | 0, tx = x - x0, ty = y - y0, i = (y0 * W + x0) * 4, j = i + W * 4; for (let c = 0; c < 3; c++) o[k + c] = (d[i + c] * (1 - tx) + d[i + 4 + c] * tx) * (1 - ty) + (d[j + c] * (1 - tx) + d[j + 4 + c] * tx) * ty; };
    const out = [], tmpA = [0, 0, 0], tmpB = [0, 0, 0];
    for (let f = 0; f < n; f++) {
      const t = n <= 1 ? 0 : f / (n - 1), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), od = x.createImageData(W, H);
      for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
        const vx = samp(fx, xx, y), vy = samp(fy, xx, y); bil(a.data, xx - t * vx, y - t * vy, tmpA, 0); bil(b.data, xx + (1 - t) * vx, y + (1 - t) * vy, tmpB, 0);
        const k = (y * W + xx) * 4; od.data[k] = tmpA[0] * (1 - t) + tmpB[0] * t; od.data[k + 1] = tmpA[1] * (1 - t) + tmpB[1] * t; od.data[k + 2] = tmpA[2] * (1 - t) + tmpB[2] * t; od.data[k + 3] = 255;
      } x.putImageData(od, 0, 0); out.push(c);
    } return out;
  };
  const loadImg = u => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });
  C.local = async (i, onStatus) => {
    const sc = E().scenes[i]; onStatus('Making in-between frames…'); const A = await loadImg(C.frameImage(i, 2)), B = await loadImg(C.frameImage(i, Math.max(3, sc.frames - 3)));
    if (C.server) {
      onStatus('Server is making AI in-between frames…'); const mid = C.frameImage(i, Math.round(sc.frames / 2));
      const r = await fetch(C.server.replace(/\/+$/, '') + '/interpolate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ keys: [A.src, mid, B.src], frames: sc.frames }) });
      if (!r.ok) throw new Error('Server error ' + r.status + ' ' + (await r.text()).slice(0, 80)); { const bl = await r.blob(); await C.set(i, URL.createObjectURL(bl), bl); } onStatus('AI in-between clip ready ✔'); return;
    }
    await new Promise(r => setTimeout(r, 30)); const fr = C.inbetween(A, B, sc.frames); C.clips[i] = { frames: fr }; onStatus('In-between clip ready ✔');
  };
  const loadPuter = () => new Promise((res, rej) => {
    if (root.puter) return res(); const s = document.createElement('script'); s.src = 'https://js.puter.com/v2/'; s.onload = res; s.onerror = () => rej(new Error('Could not reach Puter (need internet)')); document.head.appendChild(s);
  });
  C.generate = async (i, onStatus) => {
    const e = E(), sc = e.scenes[i]; onStatus('Preparing frames…');
    const first = C.frameImage(i, 2), last = C.frameImage(i, Math.max(3, sc.frames - 3));
    if (C.server) {
      const base = C.server.replace(/\/+$/, ''), prompt0 = (document.getElementById('clipPrompt' + i) || {}).value || C.motionPrompt(sc), t1 = Date.now(), tm1 = setInterval(() => onStatus('Your server is generating… ' + Math.round((Date.now() - t1) / 1000) + 's'), 1000);
      try {
        const r = await fetch(base + '/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ first, last, prompt: prompt0, seconds: Math.round(sc.frames / 24) }) });
        if (!r.ok) throw new Error('Server error ' + r.status); { const bl = await r.blob(); await C.set(i, URL.createObjectURL(bl), bl); } onStatus('Clip ready ✔');
      } finally { clearInterval(tm1); } return;
    }
    await loadPuter(); onStatus(C.test ? 'Test mode (no credits)…' : 'Generating… this can take a few minutes');
    const opt = { model: C.model, input_reference: first, last_frame: last, seconds: Math.min(8, Math.max(2, Math.round(sc.frames / 24))), resolution: '720p' };
    const t0 = Date.now(), tm = setInterval(() => onStatus('Generating… ' + Math.round((Date.now() - t0) / 1000) + 's'), 1000);
    try {
      const prompt = (document.getElementById('clipPrompt' + i) || {}).value || C.motionPrompt(sc);
      const vid = C.test ? await root.puter.ai.txt2vid(prompt, true) : await root.puter.ai.txt2vid(prompt, opt);
      const blob = await (await fetch(vid.src)).blob(); await C.set(i, URL.createObjectURL(blob), blob); onStatus('Clip ready ✔');
    } finally { clearInterval(tm); }
  };

  // ---- saved clips (IndexedDB) so they survive closing the app ----
  const key = i => { const sc = E().scenes[i]; return (sc.id || '') + '|' + (sc.caption || '') + '|' + i; };
  const db = () => new Promise((res, rej) => { const r = indexedDB.open('toonclips', 1); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = async (mode, f) => { try { const d = await db(); return await new Promise((res, rej) => { const t = d.transaction('c', mode), q = f(t.objectStore('c')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); } catch (e) { return null; } };
  C.save = (i, blob) => tx('readwrite', o => o.put(blob, key(i)));
  C.drop = i => tx('readwrite', o => o.delete(key(i)));
  C.restore = async () => { const e = E(); if (!e) return 0; let n = 0; for (let i = 0; i < e.scenes.length; i++) { const b = await tx('readonly', o => o.get(key(i))); if (b) { try { await C.set(i, URL.createObjectURL(b)); n++; } catch (x) {} } } return n; };
  C.art = async () => {
    const st2 = t => { const o = document.getElementById('artSt'); if (o) o.textContent = t; }, pr = (document.getElementById('artPrompt') || {}).value || '';
    if (!C.server) return st2('⚠ Paste your server link above first'); if (!pr.trim()) return st2('⚠ Type a description');
    st2('Generating…');
    try {
      const r = await fetch(C.server.replace(/\/+$/, '') + '/txt2img', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: pr }) });
      if (!r.ok) throw new Error('Server error ' + r.status); const u = URL.createObjectURL(await r.blob());
      document.getElementById('artOut').innerHTML = '<img src="' + u + '" style="max-width:100%;border-radius:8px"><br><a download="art.png" href="' + u + '" style="color:#a78bfa">⬇ Save image</a>'; st2('Done ✔');
    } catch (e) { st2('⚠ ' + (e.message || e)); }
  };
  // ---- UI ----
  C.open = () => {
    const e = E(); if (!e || !e.scenes.length) { alert('Make or load a cartoon first.'); return; } e.playing = false;
    let o = document.getElementById('clipPanel'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'clipPanel';
    o.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#0b0b14f2;overflow:auto;padding:14px;color:#eee;font:14px system-ui';
    let h = '<div style="max-width:720px;margin:auto"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">🎞 Studio clips (image → video)</b><button onclick="document.getElementById(\'clipPanel\').remove()" style="background:#333;color:#fff;border:0;border-radius:8px;padding:8px 14px">✕</button></div>' +
      '<p style="opacity:.75">Each shot uses its first and last frame to make a short AI video (free Puter credits, internet needed, sign in once). Or import your own MP4. Generated clips replace the drawn shot.</p>' +
      '<label style="display:block;margin:6px 0">My server (Colab) link <input id="clipServer" value="' + (C.server || '') + '" placeholder="https://xxxx.trycloudflare.com  (empty = Puter)" onchange="ToonClips.server=this.value.trim();try{localStorage.setItem(\'clipServer\',ToonClips.server)}catch(e){}" style="width:100%;background:#222;color:#fff;border:1px solid #444;border-radius:6px;padding:8px"></label>' +
      '<button onclick="ToonClips.ping()" style="background:#2a2a44;color:#fff;border:0;border-radius:8px;padding:6px 10px;margin-bottom:4px">Test my server</button> <span id="clipPing"></span>' +
      '<label style="display:block;margin:6px 0"><input type="checkbox" id="clipTest" ' + (C.test ? 'checked' : '') + ' onchange="ToonClips.test=this.checked"> Test mode (sample clip, no credits)</label>' +
      '<label style="display:block;margin:6px 0">Model <select id="clipModel" onchange="ToonClips.model=this.value" style="background:#222;color:#fff;padding:6px;border-radius:6px"><option value="wan-ai/wan2.7-i2v">Wan 2.7 image-to-video</option><option value="kling-4.0">Kling 4.0</option><option value="seedance-2-0-mini">Seedance 2.0 mini</option></select></label>';
    h += '<div style="background:#16162a;border-radius:12px;padding:10px;margin:10px 0"><b>🖼 Make art from text</b> <span style="opacity:.7">(uses My server, needs the image notebook)</span>' +
      '<textarea id="artPrompt" rows="2" placeholder="e.g. anime fighter, white hair, black jacket, full body, flat colours, white background" style="width:100%;background:#0d0d1c;color:#ddd;border:1px solid #333;border-radius:8px;padding:6px;margin-top:6px"></textarea>' +
      '<div style="display:flex;gap:8px;align-items:center;margin-top:6px"><button onclick="ToonClips.art()" style="background:#7c3aed;color:#fff;border:0;border-radius:8px;padding:8px 12px">✨ Generate image</button><span id="artSt" style="opacity:.85"></span></div><div id="artOut" style="margin-top:8px"></div></div>';
    e.scenes.forEach((sc, i) => {
      h += '<div style="background:#16162a;border-radius:12px;padding:10px;margin:10px 0"><b>Shot ' + (i + 1) + '</b> · ' + (sc.act || '') + ' · ' + (sc.frames / 24).toFixed(1) + 's<div style="opacity:.8;margin:4px 0">' + (sc.caption || '') + '</div>' +
        '<textarea id="clipPrompt' + i + '" rows="3" style="width:100%;background:#0d0d1c;color:#ddd;border:1px solid #333;border-radius:8px;padding:6px">' + C.motionPrompt(sc).replace(/</g, '&lt;') + '</textarea>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button onclick="ToonClips.gen(' + i + ')" style="background:#7c3aed;color:#fff;border:0;border-radius:8px;padding:8px 12px">✨ Generate</button>' +
        '<label style="background:#2a2a44;color:#fff;border-radius:8px;padding:8px 12px">📂 Import MP4<input type="file" accept="video/*" style="display:none" onchange="ToonClips.imp(' + i + ',this.files[0])"></label>' +
        '<button onclick="ToonClips.loc(' + i + ')" style="background:#0e7490;color:#fff;border:0;border-radius:8px;padding:8px 12px">⚙ In-between (server RIFE or offline)</button>' +
        '<button onclick="ToonClips.saveFrames(' + i + ')" style="background:#2a2a44;color:#fff;border:0;border-radius:8px;padding:8px 12px">⬇ First/last frames</button>' +
        '<button onclick="ToonClips.del(' + i + ')" style="background:#442a2a;color:#fff;border:0;border-radius:8px;padding:8px 12px">Remove clip</button>' +
        '<span id="clipSt' + i + '" style="align-self:center;opacity:.85">' + (C.has(i) ? 'Clip attached ✔' : '') + '</span></div></div>';
    });
    o.innerHTML = h + '<button onclick="document.getElementById(\'clipPanel\').remove();togglePlay&&0" style="width:100%;padding:12px;border-radius:10px;border:0;background:#22c55e;color:#000;font-weight:700">Done</button></div>'; document.body.appendChild(o);
    document.getElementById('clipModel').value = C.model;
  };
  C.ping = async () => { const o = document.getElementById('clipPing'), b = (C.server || '').replace(/\/+$/, ''); o.textContent = 'Checking…'; try { const r = await fetch(b + '/ping'); o.textContent = r.ok ? '✔ Server is ready' : '⚠ Server answered ' + r.status; } catch (e) { o.textContent = '⚠ Cannot reach the server'; } };
  const st = (i, t) => { const s = document.getElementById('clipSt' + i); if (s) s.textContent = t; };
  C.gen = async i => { if (C.busy[i]) return; C.busy[i] = 1; try { await C.generate(i, t => st(i, t)); } catch (e) { st(i, '⚠ ' + (e && (e.message || e.code) || e)); } C.busy[i] = 0; };
  C.loc = async i => { if (C.busy[i]) return; C.busy[i] = 1; try { await C.local(i, t => st(i, t)); } catch (e) { st(i, '⚠ ' + (e && e.message || e)); } C.busy[i] = 0; };
  C.imp = async (i, f) => { if (!f) return; try { await C.set(i, URL.createObjectURL(f), f); st(i, 'Clip attached ✔'); } catch (e) { st(i, '⚠ ' + e.message); } };
  C.del = i => { delete C.clips[i]; C.drop(i); st(i, 'Removed'); };
  C.saveFrames = i => { const sc = E().scenes[i]; [['first', 2], ['last', Math.max(3, sc.frames - 3)]].forEach(p => { const a = document.createElement('a'); a.href = C.frameImage(i, p[1]); a.download = 'shot' + (i + 1) + '_' + p[0] + '.jpg'; a.click(); }); };
})(typeof window !== 'undefined' ? window : this);
