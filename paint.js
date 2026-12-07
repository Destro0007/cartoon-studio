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
      <label>Trace <input type="range" id="pbRefA" min="0" max="100" value="35" style="width:70px"></label>
      <button id="pbWhite">⬜ White→clear</button><button id="pbSave">💾 Save PNG</button><button id="pbClose">✖ Close</button></div>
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
      if (tool === 'pick') { const d = ctx.getImageData(p[0], p[1], 1, 1).data; if (d[3]) col.value = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''); return; }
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
    ov.querySelector('#pbRef').onchange = e => { const f = e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { rctx.clearRect(0, 0, SIZE, SIZE); const s = Math.min(SIZE / im.width, SIZE / im.height); rctx.drawImage(im, (SIZE - im.width * s) / 2, (SIZE - im.height * s) / 2, im.width * s, im.height * s); }; im.src = URL.createObjectURL(f); };
    ov.querySelector('#pbWhite').onclick = () => { snap(); const img = ctx.getImageData(0, 0, SIZE, SIZE), d = img.data; for (let i = 0; i < d.length; i += 4) if (d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 240) d[i + 3] = 0; ctx.putImageData(img, 0, 0); };
    ov.querySelector('#pbSave').onclick = () => { const name = prompt('File name', 'kaito_pose_punch.png') || 'drawing.png'; cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name.endsWith('.png') ? name : name + '.png'; a.click(); }, 'image/png'); };
    ov.querySelector('#pbClose').onclick = () => ov.remove();
  };
})(window);
