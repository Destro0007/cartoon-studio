/* Paint: a small drawing tool (pen, eraser, fill, colour picker, undo, trace layer, PNG export). Works with finger or stylus. */
(function (root) {
  const P = {}; root.ToonPaint = P;
  const SIZE = 1024;
  P.open = () => {
    let ov = document.getElementById('paintOv'); if (ov) ov.remove();
    ov = document.createElement('div'); ov.id = 'paintOv';
    ov.style.cssText = 'position:fixed;inset:0;z-index:10000;background:#1b1b1f;color:#fff;display:flex;flex-direction:column;font:14px sans-serif;touch-action:none';
    ov.innerHTML = `<div id="pbBar" style="display:flex;flex-wrap:wrap;gap:6px;padding:6px;align-items:center;background:#2a2a30">
      <button data-t="pen">✏️ Pen</button><button data-t="erase">🧽 Eraser</button><button data-t="fill">🪣 Fill</button><button data-t="pick">💧 Pick</button>
      <input type="color" id="pbCol" value="#222222"><input type="range" id="pbSize" min="1" max="60" value="6" title="Size">
      <button id="pbUndo">↩ Undo</button><button id="pbRedo">↪ Redo</button><button id="pbClear">🗑 Clear</button>
      <label>Trace image <input type="file" id="pbRef" accept="image/*" style="width:90px"></label>
      <span id="pbPal" style="display:flex;gap:3px;flex-wrap:wrap;max-width:260px"></span>
      <label>Trace <input type="range" id="pbRefA" min="0" max="100" value="35" style="width:70px"></label>
      <button id="pbWhite">⬜ White→clear</button><button id="pbSave">💾 Save PNG</button><button id="pbAnim">🎞 Frames</button><button id="pbClose">✖ Close</button></div>
      <div id="pbArt" style="display:flex;gap:6px;padding:6px;align-items:flex-start;flex-wrap:wrap;background:#2f2a45">
        <textarea id="arPrompt" rows="2" placeholder="Describe the picture: Kaito punches Vorn on a rooftop at night, rain.  Use ; between shots for a sequence" style="flex:1;min-width:220px;border-radius:6px;border:0;padding:6px;font:14px sans-serif"></textarea>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><button id="arDraw">🤖 Draw</button><button id="arNew">➕ Draw as new frame</button>
        <button id="arLearn">📚 Learn from picture</button><input type="file" id="arLearnF" accept="image/*" multiple hidden><button id="arSeq">🎞 Sequence → frames</button><button id="arMake">🎬 Make video from prompt</button><label><input type="checkbox" id="arSnd" checked> 🔊 sound</label><label><input type="checkbox" id="arMus" checked> 🎵 music</label><label>seconds per pose <input type="number" id="arSec" value="2.5" min="0.5" max="10" step="0.5" style="width:52px"></label><label>in-betweens <select id="arTw"><option>0</option><option>1</option><option selected>2</option><option>3</option><option>4</option></select></label>
        <select id="arBgSel"><option value="">Scene…</option></select><button id="arBgOnly">🏞 Background only</button><select id="arMv"><option value="">➕ Add move…</option></select><select id="arEx"><option value="">Examples…</option></select><button id="arPng">🖼 Wide PNG</button><button id="arZip">🗜 Wide frames zip</button><input id="arGenName" placeholder="name e.g. luna" style="width:90px"><button id="arGen">✨ Generate art (free, needs internet)</button><span id="arGenSt" style="font-size:11px"></span><button id="arImp">📥 Import art</button><button id="arClr">🗑 Clear art</button><input type="file" id="arImpF" multiple accept="image/*,.zip" style="display:none"></div></div>
      <div id="pbTl" style="display:none;gap:6px;padding:6px;align-items:center;flex-wrap:wrap;background:#33333a">
        <button id="tlPrev">⏮</button><span id="tlN">1/1</span><button id="tlNext">⏭</button><button id="tlAdd">➕ New</button><button id="tlDup">⧉ Copy</button><button id="tlDel">➖ Delete</button>
        <label><input type="checkbox" id="tlOnion" checked> Onion skin</label><label>FPS <input type="number" id="tlFps" value="12" min="1" max="30" style="width:48px"></label>
        <button id="tlPlay">▶ Play</button><button id="tlVid">🎬 Save video</button><button id="tlZip">🗜 Save frames (zip)</button></div>
      <div style="flex:1;overflow:auto;display:flex;justify-content:center;align-items:center;background:#555"><div id="pbWrap" style="position:relative;width:min(96vw,80vh);aspect-ratio:1;background:repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/24px 24px">
      <canvas id="pbRefC" width="${SIZE}" height="${SIZE}" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:.35"></canvas>
      <canvas id="pbC" width="${SIZE}" height="${SIZE}" style="position:absolute;inset:0;width:100%;height:100%;touch-action:none"></canvas></div></div>`;
    document.body.appendChild(ov);
    ov.querySelectorAll('button').forEach(b => b.style.cssText = 'padding:8px 10px;border-radius:6px;border:0;background:#444;color:#fff');
    const cv = ov.querySelector('#pbC'), ctx = cv.getContext('2d', { willReadFrequently: true }), rc = ov.querySelector('#pbRefC'), rctx = rc.getContext('2d');
    let tool = 'pen', drawing = false, last = null, undo = [], redo = [];
    const col = ov.querySelector('#pbCol'), size = ov.querySelector('#pbSize');
    const snap = () => { undo.push(ctx.getImageData(0, 0, SIZE, SIZE)); if (undo.length > 30) undo.shift(); redo = []; };
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * SIZE / r.width, (e.clientY - r.top) * SIZE / r.height]; };
    const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    function line(a, b, w) {
      ctx.globalCompositeOperation = tool === 'erase' ? 'destination-out' : 'source-over';
      ctx.strokeStyle = col.value; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    function bucket(x, y) {
      const img = ctx.getImageData(0, 0, SIZE, SIZE), d = img.data, i0 = (Math.floor(y) * SIZE + Math.floor(x)) * 4, t = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]], f = hex(col.value);
      if (t[0] === f[0] && t[1] === f[1] && t[2] === f[2] && t[3] === 255) return;
      const near = i => Math.abs(d[i] - t[0]) + Math.abs(d[i + 1] - t[1]) + Math.abs(d[i + 2] - t[2]) + Math.abs(d[i + 3] - t[3]) < 48;
      const st = [Math.floor(x), Math.floor(y)], seen = new Uint8Array(SIZE * SIZE);
      while (st.length) { const yy = st.pop(), xx = st.pop(), p = yy * SIZE + xx; if (xx < 0 || yy < 0 || xx >= SIZE || yy >= SIZE || seen[p] || !near(p * 4)) continue; seen[p] = 1; d[p * 4] = f[0]; d[p * 4 + 1] = f[1]; d[p * 4 + 2] = f[2]; d[p * 4 + 3] = 255; st.push(xx + 1, yy, xx - 1, yy, xx, yy + 1, xx, yy - 1); }
      ctx.putImageData(img, 0, 0);
    }
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); cv.setPointerCapture(e.pointerId); const p = pos(e);
      if (tool === 'pick') { let d = ctx.getImageData(p[0], p[1], 1, 1).data; if (!d[3]) d = rctx.getImageData(p[0], p[1], 1, 1).data; if (d[3]) col.value = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''); return; }
      snap(); if (tool === 'fill') { bucket(p[0], p[1]); return; }
      drawing = true; last = p; line(p, [p[0] + 0.01, p[1]], (+size.value) * (e.pressure && e.pointerType === 'pen' ? 0.4 + e.pressure : 1));
    });
    cv.addEventListener('pointermove', e => { if (!drawing) return; e.preventDefault(); const p = pos(e); line(last, p, (+size.value) * (e.pressure && e.pointerType === 'pen' ? 0.4 + e.pressure : 1)); last = p; });
    const end = () => { drawing = false; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    ov.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tool = b.dataset.t; ov.querySelectorAll('[data-t]').forEach(x => x.style.background = x === b ? '#2d7' : '#444'); });
    ov.querySelector('[data-t=pen]').style.background = '#2d7';
    ov.querySelector('#pbUndo').onclick = () => { if (!undo.length) return; redo.push(ctx.getImageData(0, 0, SIZE, SIZE)); ctx.putImageData(undo.pop(), 0, 0); };
    ov.querySelector('#pbRedo').onclick = () => { if (!redo.length) return; undo.push(ctx.getImageData(0, 0, SIZE, SIZE)); ctx.putImageData(redo.pop(), 0, 0); };
    ov.querySelector('#pbClear').onclick = () => { snap(); ctx.clearRect(0, 0, SIZE, SIZE); };
    ov.querySelector('#pbRefA').oninput = e => { rc.style.opacity = e.target.value / 100; };
    ov.querySelector('#pbRef').onchange = e => { const f = e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { rctx.clearRect(0, 0, SIZE, SIZE); const s = Math.min(SIZE / im.width, SIZE / im.height); rctx.drawImage(im, (SIZE - im.width * s) / 2, (SIZE - im.height * s) / 2, im.width * s, im.height * s); palette(); }; im.src = URL.createObjectURL(f); };
    function palette() {                                  // 12 main colours of the trace image become swatches
      const d = rctx.getImageData(0, 0, SIZE, SIZE).data, bins = {};
      for (let i = 0; i < d.length; i += 64) { if (d[i + 3] < 200) continue; const k = (d[i] >> 5) << 6 | (d[i + 1] >> 5) << 3 | (d[i + 2] >> 5); const b = bins[k] || (bins[k] = [0, 0, 0, 0]); b[0]++; b[1] += d[i]; b[2] += d[i + 1]; b[3] += d[i + 2]; }
      const top = Object.values(bins).sort((a, b) => b[0] - a[0]).slice(0, 12), pal = ov.querySelector('#pbPal'); pal.innerHTML = '';
      top.forEach(b => { const h = '#' + [b[1], b[2], b[3]].map(v => Math.round(v / b[0]).toString(16).padStart(2, '0')).join(''); const sw = document.createElement('div'); sw.style.cssText = 'width:22px;height:22px;border-radius:4px;border:1px solid #fff;background:' + h; sw.onclick = () => { col.value = h; }; pal.appendChild(sw); });
    }
    ov.querySelector('#pbWhite').onclick = () => { snap(); const img = ctx.getImageData(0, 0, SIZE, SIZE), d = img.data; for (let i = 0; i < d.length; i += 4) if (d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 240) d[i + 3] = 0; ctx.putImageData(img, 0, 0); };
    ov.querySelector('#pbSave').onclick = () => { const name = prompt('File name', 'kaito_pose_punch.png') || 'drawing.png'; cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name.endsWith('.png') ? name : name + '.png'; a.click(); }, 'image/png'); };
    ov.querySelector('#pbClose').onclick = () => { playing = false; ov.remove(); };
    // ---- prompt artist ----
    const AR = root.ToonArtist, arP = ov.querySelector('#arPrompt'), tmp = document.createElement('canvas');
    ov.querySelectorAll('#pbArt button').forEach(b => b.style.cssText = 'padding:8px 10px;border-radius:6px;border:0;background:#5b46b0;color:#fff');
    { const mv = ov.querySelector('#arMv'); [['Stand / idle', 'girl front view, studio background'], ['Talk', 'girl front view says "Hello!", sakura street'], ['Walk', 'girl side view walks, sakura street'], ['Run', 'girl side view runs, sakura street'], ['Jump', 'girl side view jumps, sakura street'], ['Punch', 'girl side view punches, rooftop at night'], ['Kick', 'girl side view kicks, rooftop at night'], ['Block', 'girl side view blocks, rooftop at night'], ['Get hit', 'girl side view gets hit, rooftop at night, rain'], ['Fall', 'girl side view falls, rooftop at night, rain'], ['Get up', 'girl side view gets up, rooftop at night, rain'], ['Wave', 'girl front view waves, sunrise'], ['Turn around (360°)', 'girl turns around for 3.2s, studio background'], ['Turn around slowly', 'girl turns around slowly for 6s, studio background'], ['Turnaround sheet (4 angles)', 'girl turnaround sheet, studio background'], ['Look left', 'girl front view looks left, studio background'], ['Look right', 'girl front view looks right, studio background'], ['Look up', 'girl front view looks up, studio background'], ['Look around', 'girl front view looks around, studio background'], ['Back view', 'girl back view, studio background'], ['Title card', 'Title: My Story'], ['End card', 'End: The End']].forEach(m => { const o = document.createElement('option'); o.textContent = m[0]; o.value = m[1]; mv.appendChild(o); });
      if (AR && AR.ext) AR.ext.cats.find(c => c.name === 'Moves').items.slice(11).forEach(it => { const o = document.createElement('option'); o.textContent = it.label; o.value = 'girl front view ' + it.add + ', studio background'; mv.appendChild(o); });
      mv.onchange = () => { if (!mv.value) return; const cur0 = arP.value.trim(); arP.value = cur0 ? cur0.replace(/;?\s*$/, '; ') + mv.value : mv.value; mv.selectedIndex = 0; }; }
    const arEx = ov.querySelector('#arEx'); (AR ? AR.examples : []).forEach(e => { const o = document.createElement('option'); o.textContent = e; arEx.appendChild(o); }); arEx.onchange = () => { if (arEx.value) arP.value = arEx.value; };
    { const X = AR && AR.ext; if (X) { const row = ov.querySelector('#arBgSel').parentNode, st = 'padding:8px 10px;border-radius:6px;border:0;background:#6a4fd0;color:#fff';
        const addShot = (txt) => { const cur0 = arP.value.trim(); arP.value = cur0 ? cur0.replace(/;?\s*$/, '; ') + txt : txt; };
        const addWord = (txt) => { let cur0 = arP.value.trim(); if (!cur0) cur0 = 'girl front view, studio background'; const parts = cur0.split(';'); parts[parts.length - 1] = parts[parts.length - 1].replace(/[,\s]*$/, '') + ', ' + txt; arP.value = parts.join(';'); };
        const fb = document.createElement('button'); fb.textContent = '✨ Features (' + X.countItems() + '+)'; fb.style.cssText = st; row.appendChild(fb);
        const rb = document.createElement('button'); rb.textContent = '🎲 Random girl'; rb.style.cssText = st; rb.onclick = () => addShot('random girl ' + Math.floor(Math.random() * 9000 + 100) + ', front view, studio background'); row.appendChild(rb);
        const panel = document.createElement('div'); panel.style.cssText = 'display:none;width:100%;background:#2a2542;border-radius:8px;padding:6px;max-height:36vh;overflow:auto'; ov.querySelector('#pbArt').appendChild(panel);
        const tabs = document.createElement('div'), body = document.createElement('div'); tabs.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px'; body.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap'; panel.appendChild(tabs); panel.appendChild(body);
        const note = document.createElement('div'); note.style.cssText = 'font-size:12px;opacity:.75;margin-top:6px'; note.textContent = 'Tap a chip to add it to the prompt (' + X.summary() + '). Colours: write "<colour> hair / eyes / blazer / skirt / bow / socks / shoes", e.g. "lavender hair, mint eyes, crimson skirt".'; panel.appendChild(note);
        const show = (cat) => { body.innerHTML = ''; [...tabs.children].forEach(b => b.style.background = b.textContent.startsWith(cat.name) ? '#6a4fd0' : '#444');
          cat.items.forEach(it => { const b = document.createElement('button'); b.textContent = it.label; b.style.cssText = 'padding:6px 9px;border-radius:14px;border:0;background:#3d3860;color:#fff;font-size:13px';
            b.onclick = () => { if (cat.name === 'Moves') addShot('girl front view ' + it.add + ', studio background'); else if (cat.name === 'Sheets') addShot(it.id === 'random' ? 'random girl ' + Math.floor(Math.random() * 9000 + 100) + ', front view, studio background' : 'girl ' + it.add + ', studio background'); else addWord(it.add); }; body.appendChild(b); }); };
        X.catList().forEach((cat, i) => { const b = document.createElement('button'); b.textContent = cat.name + ' ' + cat.items.length; b.style.cssText = 'padding:6px 10px;border-radius:6px;border:0;background:#444;color:#fff;font-size:13px'; b.onclick = () => show(X.cats[i]); tabs.appendChild(b); });
        fb.onclick = () => { panel.style.display = panel.style.display === 'none' ? 'block' : 'none'; if (panel.style.display === 'block' && !body.children.length) show(X.cats[0]); }; } }
    const bgSel = ov.querySelector('#arBgSel'); (AR ? AR.scenes : []).forEach(n => { const o = document.createElement('option'); o.textContent = n; bgSel.appendChild(o); }); bgSel.onchange = () => { if (bgSel.value) arP.value = (arP.value ? arP.value.replace(/,?\s*$/, '') + ', ' : '') + bgSel.value; };
    ov.querySelector('#arBgOnly').onclick = () => { if (!AR) return; const s = AR.parse(arP.value || bgSel.value || 'night rooftop')[0]; s.chars = []; snap(); paintShot(s); };
    ov.querySelector('#arClr').onclick = async () => { if (confirm('Remove ALL imported art (old characters and poses) from the library and start fresh?')) { await AR.clearArt(); alert('Art library cleared. Import your new art with 📥 Import art.'); } };
    ov.querySelector('#arGen').onclick = async () => { if (!AR) return; const st = ov.querySelector('#arGenSt'), name = (ov.querySelector('#arGenName').value || '').toLowerCase().replace(/[^a-z0-9]/g, ''), pr = arP.value || ''; if (!pr.trim()) { alert('Type what to draw in the prompt box first'); return; }
      try { const blob = await AR.generate(pr, { onStatus: m => { st.textContent = m; } }); st.textContent = 'Done.'; const im = new Image(); im.onload = () => { snap(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, SIZE, SIZE); const k = Math.min(SIZE / im.width, SIZE / im.height); ctx.drawImage(im, (SIZE - im.width * k) / 2, (SIZE - im.height * k) / 2, im.width * k, im.height * k); }; im.src = URL.createObjectURL(blob);
        if (name) { const ok = await AR.sliceSheet(blob, name); alert(ok ? 'Saved as character "' + name + '". Now use ' + name + ' in prompts.' : 'Drew it on the canvas, but could not cut out a figure. Try a clearer full-body prompt.'); } }
      catch (e) { st.textContent = ''; alert('Could not generate: ' + e.message); } };
    ov.querySelector('#arImp').onclick = () => ov.querySelector('#arImpF').click();
    ov.querySelector('#arImpF').onchange = async e => { const r = await AR.importFiles([...e.target.files]); alert('Imported ' + r.ok + ' drawings' + (r.skipped.length ? '. Skipped (name them like kaito_pose_punch.png): ' + r.skipped.slice(0, 6).join(', ') : '') + '\nNow in the library: ' + AR.artList().join(', ')); e.target.value = ''; };
    { const LB = ov.querySelector('#arLearn'), LF = ov.querySelector('#arLearnF'); if (LB && root.ToonLearn) { root.ToonLearn.applyAll(); LB.onclick = () => { const nm = prompt('Name for this character (same name again = learn more poses)', 'kaito'); if (nm) { LF.dataset.n = nm; LF.click(); } };
      LF.onchange = async () => { const out = []; for (const f of LF.files) { try { const r = await root.ToonLearn.learn(f, LF.dataset.n); out.push(root.ToonLearn.summary(r)); } catch (e) { out.push('could not learn ' + f.name + ': ' + e.message); } } LF.value = ''; alert(out.join('\n') + '\n\nNow write the name in a prompt, e.g. "' + (LF.dataset.n || 'kaito') + ' punches".'); }; } }
    const shotsOf = () => AR.parse(arP.value || arEx.value || 'Kaito stands');
    const paintShot = spec => { AR.render(tmp, spec, SIZE, SIZE, 3); ctx.clearRect(0, 0, SIZE, SIZE); ctx.drawImage(tmp, 0, 0); };
    ov.querySelector('#arDraw').onclick = () => { if (!AR) return; snap(); paintShot(shotsOf()[0]); };
    ov.querySelector('#arNew').onclick = () => { if (!AR) return; store(); frames.splice(cur + 1, 0, null); cur++; show(); paintShot(shotsOf()[0]); store(); };
    ov.querySelector('#arSeq').onclick = () => { if (!AR) return; store(); const specs = AR.sequence(arP.value || arEx.value, +ov.querySelector('#arTw').value), wasEmpty = frames.length === 1 && !frames[0]; let i = 0;
      for (const s of specs) { AR.render(tmp, s, SIZE, SIZE, i * 2); const im = tmp.getContext('2d').getImageData(0, 0, SIZE, SIZE); if (s.key) { im.hold = s.dur || +ov.querySelector('#arSec').value || 2.5; s.push = true; im.spec = s; im.idx = i; } frames.splice(cur + 1 + i, 0, im); i++; }
      if (wasEmpty) frames.shift(); else cur++; show(); tl.style.display = 'flex'; };
    ov.querySelector('#arMake').onclick = async () => { if (!AR) return; ov.querySelector('#arSeq').onclick(); await new Promise(r => setTimeout(r, 150)); ov.querySelector('#tlVid').onclick(); };
    const wide = (spec, t) => { const c = document.createElement('canvas'); AR.render(c, spec, 1280, 720, t || 3); return c; };
    ov.querySelector('#arPng').onclick = () => { if (!AR) return; wide(shotsOf()[0]).toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'scene.png'; a.click(); }, 'image/png'); };
    ov.querySelector('#arZip').onclick = async () => { if (!AR || !root.JSZip) { alert('Zip library not loaded'); return; } const z = new JSZip(), specs = AR.sequence(arP.value || arEx.value, +ov.querySelector('#arTw').value);
      for (let i = 0; i < specs.length; i++) { const b = await new Promise(r => wide(specs[i], i * 2).toBlob(r, 'image/png')); z.file('shot_' + String(i + 1).padStart(4, '0') + '.png', b); }
      const a = document.createElement('a'); a.href = URL.createObjectURL(await z.generateAsync({ type: 'blob' })); a.download = 'scene_frames.zip'; a.click(); };
    // ---- frame-by-frame animation ----
    let frames = [null], cur = 0, playing = false;       // frames[i] = ImageData or null (empty)
    const tl = ov.querySelector('#pbTl'), tlN = ov.querySelector('#tlN'), onionC = document.createElement('canvas'); onionC.width = onionC.height = SIZE;
    onionC.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:.3'; cv.before(onionC);
    const store = () => { const nw = ctx.getImageData(0, 0, SIZE, SIZE), old = frames[cur];
      if (old && old.spec && old.data.length === nw.data.length) { let same = true; const a = old.data, b = nw.data; for (let i = 0; i < a.length; i += 61) if (a[i] !== b[i]) { same = false; break; } if (same) return; }   // untouched generated frame: keep its hold/spec
      frames[cur] = nw; };
    const show = () => { ctx.clearRect(0, 0, SIZE, SIZE); if (frames[cur]) ctx.putImageData(frames[cur], 0, 0); tlN.textContent = (cur + 1) + '/' + frames.length; onion(); undo = []; redo = []; };
    const onion = () => { const o = onionC.getContext('2d'); o.clearRect(0, 0, SIZE, SIZE); if (ov.querySelector('#tlOnion').checked && cur > 0 && frames[cur - 1]) { const t = document.createElement('canvas'); t.width = t.height = SIZE; t.getContext('2d').putImageData(frames[cur - 1], 0, 0); o.drawImage(t, 0, 0); } };
    ov.querySelector('#pbAnim').onclick = () => { tl.style.display = tl.style.display === 'none' ? 'flex' : 'none'; };
    ov.querySelector('#tlPrev').onclick = () => { store(); cur = Math.max(0, cur - 1); show(); };
    ov.querySelector('#tlNext').onclick = () => { store(); cur = Math.min(frames.length - 1, cur + 1); show(); };
    ov.querySelector('#tlAdd').onclick = () => { store(); frames.splice(cur + 1, 0, null); cur++; show(); };
    ov.querySelector('#tlDup').onclick = () => { store(); frames.splice(cur + 1, 0, frames[cur]); cur++; show(); };
    ov.querySelector('#tlDel').onclick = () => { if (frames.length < 2) { frames = [null]; } else frames.splice(cur, 1); cur = Math.min(cur, frames.length - 1); show(); };
    ov.querySelector('#tlOnion').onchange = onion;
    // tiny synthesized action sounds (no files); routed to speakers and, for video export, into the recording
    const mkAudio = rec => { try { const AC = root.AudioContext || root.webkitAudioContext; if (!AC || !ov.querySelector('#arSnd').checked) return null; const ac = new AC(), dest = rec ? ac.createMediaStreamDestination() : null; if (ac.state === 'suspended') ac.resume();
      const out = n => { n.connect(ac.destination); if (dest) n.connect(dest); }, now = () => ac.currentTime;
      const burst = (dur, f0, f1, vol, type) => { const len = Math.max(1, ac.sampleRate * dur | 0), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = buf; const f = ac.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.setValueAtTime(f0, now()); f.frequency.exponentialRampToValueAtTime(f1, now() + dur); const g = ac.createGain(); g.gain.setValueAtTime(vol, now()); g.gain.exponentialRampToValueAtTime(.001, now() + dur); s.connect(f); f.connect(g); out(g); s.start(); };
      const thump = (f0, f1, dur, vol) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, now()); o.frequency.exponentialRampToValueAtTime(f1, now() + dur); g.gain.setValueAtTime(vol, now()); g.gain.exponentialRampToValueAtTime(.001, now() + dur); o.connect(g); out(g); o.start(); o.stop(now() + dur); };
      let mt = null, step = 0; const scale = [57, 60, 64, 67, 69, 72], mf = m => 440 * Math.pow(2, (m - 69) / 12), bass = [45, 45, 41, 43];
      const music = on => { if (!ov.querySelector('#arMus').checked) return; if (!on) { clearInterval(mt); mt = null; return; } mt = setInterval(() => { const n = scale[[0, 2, 4, 5, 4, 2, 3, 1][step % 8]], o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = mf(n); g.gain.setValueAtTime(.07, now()); g.gain.exponentialRampToValueAtTime(.001, now() + .35); o.connect(g); out(g); o.start(); o.stop(now() + .36);
        if (step % 4 === 0) { const b = ac.createOscillator(), bg = ac.createGain(); b.type = 'sine'; b.frequency.value = mf(bass[(step / 4 | 0) % 4]); bg.gain.setValueAtTime(.16, now()); bg.gain.exponentialRampToValueAtTime(.001, now() + .9); b.connect(bg); out(bg); b.start(); b.stop(now() + .95); } step++; }, 250); };
      return { dest, ac, music, whoosh: () => burst(.28, 500, 2500, .5), impact: () => { thump(170, 45, .2, .9); burst(.09, 3000, 800, .5, 'highpass'); }, thud: () => { thump(95, 30, .35, 1); burst(.12, 400, 100, .4, 'lowpass'); }, step: () => thump(120, 60, .08, .35), jingle: () => { [660, 880, 990].forEach((f, i) => setTimeout(() => thump(f, f, .15, .25), i * 90)); } }; } catch (e) { return null; } };
    const sfxFor = (aud, spec) => { if (!aud || !spec) return; const P = spec.chars.map(c => c.pose); if (P.includes('punch') || P.includes('kick') || P.includes('windup')) aud.whoosh(); if (P.includes('hit')) setTimeout(aud.impact, 120); if (P.includes('fall')) setTimeout(aud.thud, 150); if (P.includes('run') || P.includes('walk')) { aud.step(); setTimeout(aud.step, 250); setTimeout(aud.step, 500); } if (P.includes('laugh') || P.includes('shock')) aud.jingle(); };
    const frameCanvas = i => { const c = document.createElement('canvas'); c.width = c.height = SIZE; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, SIZE, SIZE); if (frames[i]) { const t = document.createElement('canvas'); t.width = t.height = SIZE; t.getContext('2d').putImageData(frames[i], 0, 0); x.drawImage(t, 0, 0); } return c; };
    ov.querySelector('#tlPlay').onclick = async () => { if (playing) { playing = false; return; } store(); playing = true; const aud = mkAudio(false); if (aud) aud.music(true); const fps = +ov.querySelector('#tlFps').value || 12; ov.querySelector('#tlPlay').textContent = '⏹ Stop'; const save = cur;
      while (playing && document.body.contains(ov)) for (let i = 0; i < frames.length && playing; i++) { cur = i; show(); const fr = frames[i]; if (fr && fr.spec) sfxFor(aud, fr.spec); if (AR && fr && fr.hold && fr.spec) { const t0 = performance.now(); while (playing) { const el = (performance.now() - t0) / 1000; if (el >= fr.hold) break; AR.render(tmp, fr.spec, SIZE, SIZE, el * 8.4); ctx.clearRect(0, 0, SIZE, SIZE); ctx.drawImage(tmp, 0, 0); await new Promise(r => setTimeout(r, 1000 / fps)); } } else await new Promise(r => setTimeout(r, ((fr && fr.hold) || 1 / fps) * 1000)); }
      if (aud) { aud.music(false); setTimeout(() => aud.ac.close(), 800); } playing = false; if (document.body.contains(ov)) { cur = save; show(); ov.querySelector('#tlPlay').textContent = '▶ Play'; } };
    ov.querySelector('#tlVid').onclick = async () => { store(); if (!window.MediaRecorder) { alert('Video recording is not supported on this device'); return; }
      const fps = +ov.querySelector('#tlFps').value || 12, out = document.createElement('canvas'); out.width = out.height = 720; const o = out.getContext('2d');
      const aud = mkAudio(true), stream = out.captureStream(fps); if (aud && aud.dest) aud.dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
      const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' }), parts = []; rec.ondataavailable = e => parts.push(e.data);
      const done = new Promise(r => rec.onstop = r); rec.start(); if (aud) aud.music(true);
      for (let i = 0; i < frames.length; i++) { const fr = frames[i]; if (fr && fr.spec) sfxFor(aud, fr.spec); if (AR && fr && fr.hold && fr.spec) { const t0 = performance.now(); for (;;) { const el = (performance.now() - t0) / 1000; if (el >= fr.hold) break; AR.render(tmp, fr.spec, SIZE, SIZE, el * 8.4); o.fillStyle = '#fff'; o.fillRect(0, 0, 720, 720); o.drawImage(tmp, 0, 0, 720, 720); await new Promise(r => setTimeout(r, 1000 / fps)); } } else { o.drawImage(frameCanvas(i), 0, 0, 720, 720); await new Promise(r => setTimeout(r, ((fr && fr.hold) || 1 / fps) * 1000)); } }
      if (aud) { aud.music(false); await new Promise(r => setTimeout(r, 600)); } rec.stop(); await done; if (aud) aud.ac.close(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(parts, { type: 'video/webm' })); a.download = 'animation.webm'; a.click(); };
    ov.querySelector('#tlZip').onclick = async () => { store(); if (!root.JSZip) { alert('Zip library not loaded'); return; } const z = new JSZip();
      for (let i = 0; i < frames.length; i++) { const b = await new Promise(r => frameCanvas(i).toBlob(r, 'image/png')); z.file('frame_' + String(i + 1).padStart(4, '0') + '.png', b); }
      const a = document.createElement('a'); a.href = URL.createObjectURL(await z.generateAsync({ type: 'blob' })); a.download = 'frames.zip'; a.click(); };
  };
})(window);
