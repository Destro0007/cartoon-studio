/* AI Draw: describe a scene, GitHub's free servers draw it (Draw workflow), the image comes back here.
   Needs a GitHub token once (Settings > Developer settings > Fine-grained token, repo Destro0007/cartoon-studio, Actions: read+write). Stored only on this phone. */
(function (root) {
  const REPO = 'Destro0007/cartoon-studio', RAW = 'https://raw.githubusercontent.com/' + REPO + '/master/text-to-drawing/outputs/';
  const $ = (t, a, h) => { const e = document.createElement(t); Object.assign(e, a || {}); if (h) e.innerHTML = h; return e; };
  let box, timer;
  function toast(m) { try { (root.toast || console.log)(m); } catch (e) {} }
  function open() {
    if (box) { box.style.display = 'flex'; return; }
    box = $('div'); box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000c;display:flex;align-items:center;justify-content:center;padding:12px';
    const p = $('div'); p.style.cssText = 'background:#1b2130;color:#eee;border-radius:12px;padding:14px;width:min(520px,100%);max-height:94vh;overflow:auto;font:14px sans-serif';
    p.innerHTML = '<b style="font-size:16px">AI Draw</b> <small style="color:#9aa">free, drawn on GitHub servers (3-8 min)</small>' +
      '<label style="display:block;margin-top:10px">Describe the scene</label><textarea id="ad_p" rows="4" style="width:100%;background:#111722;color:#fff;border:1px solid #345;border-radius:6px;padding:8px">1boy, spiky black hair, red hoodie, brown eyes, anime style, detailed, rainy night street</textarea>' +
      '<label style="display:block;margin-top:8px">Reference name (optional, from text-to-drawing/refs)</label><input id="ad_r" style="width:100%;background:#111722;color:#fff;border:1px solid #345;border-radius:6px;padding:8px">' +
      '<label style="display:block;margin-top:8px">GitHub token (saved on this phone only)</label><input id="ad_t" type="password" style="width:100%;background:#111722;color:#fff;border:1px solid #345;border-radius:6px;padding:8px">' +
      '<div style="margin-top:6px;display:flex;gap:8px"><button id="ad_login" style="flex:1;padding:8px;background:#24292f;color:#fff;border:0;border-radius:6px">1. Connect GitHub</button><button id="ad_paste" style="flex:1;padding:8px;background:#345;color:#fff;border:0;border-radius:6px">2. Paste token</button></div>' +
      '<div style="margin-top:10px;display:flex;gap:8px"><button id="ad_go" style="flex:1;padding:10px;background:#8b7cff;color:#fff;border:0;border-radius:6px">Draw</button><button id="ad_x" style="padding:10px;background:#333;color:#fff;border:0;border-radius:6px">Close</button></div>' +
      '<div style="margin-top:6px;display:flex;gap:8px"><button id="ad_batch" style="flex:1;padding:8px;background:#a63;color:#fff;border:0;border-radius:6px">Draw ALL lines (one shot per line)</button></div>' +
      '<div style="margin-top:6px;display:flex;gap:8px"><button id="ad_pics" style="flex:1;padding:8px;background:#345;color:#fff;border:0;border-radius:6px">Add pictures (from OGAM / gallery)</button><button id="ad_ref" style="flex:1;padding:8px;background:#345;color:#fff;border:0;border-radius:6px">Upload character reference</button><button id="ad_probe" style="flex:1;padding:8px;background:#345;color:#fff;border:0;border-radius:6px">Test phone engine</button></div><input id="ad_f" type="file" accept="image/*" multiple hidden><input id="ad_rf" type="file" accept="image/*" hidden><div style="margin-top:6px"><button id="ad_vid" style="width:100%;padding:8px;background:#639;color:#fff;border:0;border-radius:6px">Make video from drawn shots</button></div>' +
      '<div id="ad_s" style="margin-top:8px;color:#9ab"></div><div id="ad_o"></div>';
    box.appendChild(p); document.body.appendChild(box);
    const g = i => p.querySelector('#' + i);
    try { g('ad_t').value = localStorage.getItem('aidraw.tok') || ''; g('ad_p').value = localStorage.getItem('aidraw.p') || g('ad_p').value; g('ad_r').value = localStorage.getItem('aidraw.r') || ''; } catch (e) {}
    g('ad_x').onclick = () => { box.style.display = 'none'; };
    g('ad_go').onclick = () => go(g);
    g('ad_pics').onclick = () => g('ad_f').click();
    g('ad_f').onchange = async e => { try { await root.ToonLearn.auto(Array.from(e.target.files)); g('ad_s').textContent = 'Added ' + e.target.files.length + ' picture(s). Wide ones became scenes, others were learned as characters.'; } catch (x) { g('ad_s').textContent = 'Could not add: ' + x.message; } };
    g('ad_probe').onclick = () => probe(g);
    g('ad_ref').onclick = () => g('ad_rf').click();
    g('ad_rf').onchange = e => uploadRef(g, e.target.files[0]);
    g('ad_vid').onclick = () => makeVideo(g);
    g('ad_batch').onclick = () => batch(g);
    g('ad_login').onclick = () => { g('ad_s').textContent = 'GitHub opens: sign in, tap Generate token, copy it, come back and tap Paste token.'; window.open('https://github.com/settings/personal-access-tokens/new?name=Cartoon+Studio+Draw&description=Cartoon+Studio+AI+Draw&expires_in=90&actions=write&metadata=read', '_blank'); };
    g('ad_paste').onclick = async () => { try { const t = (await navigator.clipboard.readText()).trim(); if (!/^(github_pat_|ghp_)/.test(t)) { g('ad_s').textContent = 'Clipboard has no GitHub token. Copy it from GitHub first.'; return; } g('ad_t').value = t; const r = await fetch('https://api.github.com/repos/' + REPO, { headers: { Authorization: 'Bearer ' + t } }); g('ad_s').textContent = r.ok ? 'Connected to GitHub. You can draw now.' : 'Token pasted, but GitHub says ' + r.status + ' for the repo. Pick the Cartoon Studio repo when generating it.'; } catch (e) { g('ad_s').textContent = 'Could not read clipboard. Long-press the token box and paste.'; } };
  }
  async function go(g) {
    const tok = g('ad_t').value.trim(), prompt = g('ad_p').value.trim(), ref = g('ad_r').value.trim(), st = g('ad_s'), out = g('ad_o');
    if (!tok || !prompt) { st.textContent = 'Need a prompt and a token.'; return; }
    try { localStorage.setItem('aidraw.tok', tok); localStorage.setItem('aidraw.p', prompt); localStorage.setItem('aidraw.r', ref); } catch (e) {}
    const name = 'app' + Date.now().toString(36);
    st.textContent = 'Sending to GitHub...'; out.innerHTML = '';
    try {
      const r = await fetch('https://api.github.com/repos/' + REPO + '/actions/workflows/draw.yml/dispatches', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' }, body: JSON.stringify({ ref: 'master', inputs: { prompt, name, ref } }) });
      if (r.status !== 204) { st.textContent = 'GitHub refused (' + r.status + '). Check the token has Actions read+write for ' + REPO + '.'; return; }
    } catch (e) { st.textContent = 'No internet or blocked: ' + e.message; return; }
    const t0 = Date.now(); clearInterval(timer);
    timer = setInterval(async () => {
      const mins = Math.round((Date.now() - t0) / 60000);
      st.textContent = 'Drawing on the free server... ' + mins + ' min (usually 3-8)';
      if (Date.now() - t0 > 25 * 60000) { clearInterval(timer); st.textContent = 'Timed out. Check the Actions tab on GitHub.'; return; }
      try {
        const r = await fetch(RAW + name + '.png?x=' + Date.now(), { cache: 'no-store' });
        if (!r.ok) return;
        clearInterval(timer);
        const b = await r.blob(), url = URL.createObjectURL(b);
        st.textContent = 'Done. Saved as "' + name + '".';
        out.innerHTML = '<img src="' + url + '" style="width:100%;border-radius:8px;margin-top:8px"><div style="display:flex;gap:8px;margin-top:8px"><button id="ad_bg" style="flex:1;padding:9px;background:#2a6;color:#fff;border:0;border-radius:6px">Use as scene "' + name + '"</button><a href="' + url + '" download="' + name + '.png" style="padding:9px;background:#333;color:#fff;border-radius:6px;text-decoration:none">Save</a></div>';
        out.querySelector('#ad_bg').onclick = async () => { try { await root.ToonLearn.saveScene(b, name); st.textContent = 'Scene saved. Write "' + name + '" in a shot to use it.'; } catch (e) { st.textContent = 'Could not save scene: ' + e.message; } };
      } catch (e) {}
    }, 15000);
  }
  async function probe(g) {
    const st = g('ad_s'); st.textContent = 'Looking for an AI engine running on this phone...'; const found = [];
    for (const port of [8081, 8080, 8188, 7860, 5000, 11434, 1234, 8000]) {
      try { const c = new AbortController(); setTimeout(() => c.abort(), 1500); const r = await fetch('http://127.0.0.1:' + port + '/', { signal: c.signal, mode: 'no-cors' }); found.push(port); } catch (e) {}
    }
    st.textContent = found.length ? 'Something answers on port(s) ' + found.join(', ') + '. Tell Claude these numbers.' : 'No engine found. Open OGAM or Local Dream first, then test again. If still nothing, use "Add pictures".';
  }
  async function batch(g) {
    const tok = g('ad_t').value.trim(), lines = g('ad_p').value.split('\n').map(x => x.trim()).filter(Boolean), ref = g('ad_r').value.trim(), st = g('ad_s'), out = g('ad_o');
    if (!tok || !lines.length) { st.textContent = 'Need a token and at least one line.'; return; }
    const base = 'b' + Date.now().toString(36), names = []; out.innerHTML = ''; let sent = 0;
    for (let i = 0; i < lines.length; i++) {
      const name = base + '_' + String(i + 1).padStart(2, '0');
      try { const r = await fetch('https://api.github.com/repos/' + REPO + '/actions/workflows/draw.yml/dispatches', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' }, body: JSON.stringify({ ref: 'master', inputs: { prompt: lines[i], name, ref, seed: String(10 + i) } }) }); if (r.status === 204) { names.push(name); sent++; } } catch (e) {}
      st.textContent = 'Sent ' + sent + '/' + lines.length; await new Promise(r => setTimeout(r, 1500));
    }
    const got = {}, t0 = Date.now(); clearInterval(timer);
    timer = setInterval(async () => {
      if (Date.now() - t0 > 40 * 60000) { clearInterval(timer); return; }
      for (const n of names) { if (got[n]) continue; try { const r = await fetch(RAW + n + '.png?x=' + Date.now(), { cache: 'no-store' }); if (!r.ok) continue; const b = await r.blob(); got[n] = 1; const u = URL.createObjectURL(b); const d = $('div'); d.style.cssText = 'margin-top:8px'; d.innerHTML = '<img src="' + u + '" style="width:100%;border-radius:8px"><button style="margin-top:4px;padding:6px;background:#2a6;color:#fff;border:0;border-radius:6px">Use as scene "' + n + '"</button>'; d.querySelector('button').onclick = async () => { try { await root.ToonLearn.saveScene(b, n); st.textContent = 'Scene "' + n + '" saved.'; } catch (e) {} }; out.appendChild(d); } catch (e) {} }
      const k = Object.keys(got).length; st.textContent = 'Drawn ' + k + '/' + names.length + ' (frames appear as they finish; some may need a retry if GitHub was busy)'; if (k >= names.length) clearInterval(timer);
    }, 20000);
  }
  async function uploadRef(g, file) {
    const st = g('ad_s'), tok = g('ad_t').value.trim(); if (!file || !tok) { st.textContent = 'Need a token and a picture.'; return; }
    const nm = (g('ad_r').value.trim() || file.name.replace(/\.[^.]+$/, '')).replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'ref';
    const cv = document.createElement('canvas'), im = await createImageBitmap(file), k = Math.min(1, 768 / Math.max(im.width, im.height)); cv.width = im.width * k; cv.height = im.height * k; cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    const b64 = cv.toDataURL('image/png').split(',')[1], url = 'https://api.github.com/repos/' + REPO + '/contents/text-to-drawing/refs/' + nm + '.png', h = { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' };
    let sha; try { const o = await fetch(url, { headers: h }); if (o.ok) sha = (await o.json()).sha; } catch (e) {}
    const r = await fetch(url, { method: 'PUT', headers: h, body: JSON.stringify({ message: 'reference ' + nm, content: b64, sha, branch: 'master' }) });
    if (r.ok) { g('ad_r').value = nm; st.textContent = 'Reference "' + nm + '" uploaded. It is now in the Reference name box; every draw will use it.'; } else st.textContent = 'Upload refused (' + r.status + '). The token also needs "Contents: read and write".';
  }
  async function makeVideo(g) {
    const st = g('ad_s'), imgs = Array.from(g('ad_o').querySelectorAll('img')); if (!imgs.length) { st.textContent = 'Draw some shots first.'; return; }
    const W = 1280, H = 720, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const rec = new MediaRecorder(cv.captureStream(24), { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm', videoBitsPerSecond: 6e6 }), parts = [];
    rec.ondataavailable = e => parts.push(e.data); const done = new Promise(r => rec.onstop = r); rec.start();
    for (let i = 0; i < imgs.length; i++) {
      const im = imgs[i], dur = 2800, t0 = performance.now(), dir = i % 2;
      await new Promise(res => { (function f() { const p = Math.min(1, (performance.now() - t0) / dur), z = dir ? 1.22 - .14 * p : 1.06 + .14 * p, sx = Math.sin(p * 9) * 6 * (i % 3 === 2 ? 1 : 0);
        c.fillStyle = '#000'; c.fillRect(0, 0, W, H); const w = W * z, h = w * im.naturalHeight / im.naturalWidth; c.drawImage(im, (W - w) / 2 + sx, (H - h) / 2, w, Math.max(h, H)); st.textContent = 'Recording shot ' + (i + 1) + '/' + imgs.length; if (p < 1) requestAnimationFrame(f); else res(); })(); });
    }
    rec.stop(); await done; const b = new Blob(parts, { type: 'video/webm' }), u = URL.createObjectURL(b);
    g('ad_o').insertAdjacentHTML('afterbegin', '<video src="' + u + '" controls style="width:100%;border-radius:8px"></video><a href="' + u + '" download="episode.webm" style="display:block;margin:6px 0;padding:8px;background:#333;color:#fff;border-radius:6px;text-align:center;text-decoration:none">Save video</a>'); st.textContent = 'Video ready (' + imgs.length + ' shots, silent).';
  }
  function mount() {
    const b = $('button', { textContent: 'AI Draw' }); b.style.cssText = 'position:fixed;right:10px;bottom:70px;z-index:9999;padding:10px 14px;background:#8b7cff;color:#fff;border:0;border-radius:20px;font:13px sans-serif;box-shadow:0 2px 8px #0008';
    b.onclick = open; document.body.appendChild(b);
  }
  root.AIDraw = { open };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})(window);
