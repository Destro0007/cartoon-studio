/* Studio Clips: image-to-video per shot (Puter.js, free credits) or imported MP4. Clips replace the drawn shot. */
(function (root) {
  const C = { clips: {}, busy: {}, model: 'wan-ai/wan2.7-i2v', test: false, server: (function () { try { return localStorage.getItem('clipServer') || ''; } catch (e) { return ''; } })() };
  root.ToonClips = C;
  const E = () => (typeof _engine !== 'undefined' ? _engine : null), cv = () => document.getElementById('animCanvas');

  C.has = i => !!C.clips[i];
  C.start = i => { const c = C.clips[i]; if (!c) return; try { c.v.currentTime = 0; c.v.play().catch(() => {}); } catch (e) {} };
  C.draw = (ctx, i) => {
    const c = C.clips[i]; if (!c) return false; const v = c.v, W = ctx.canvas.width, H = ctx.canvas.height;
    if (v.readyState < 2) return false;
    const r = Math.max(W / v.videoWidth, H / v.videoHeight), w = v.videoWidth * r, h = v.videoHeight * r;
    ctx.drawImage(v, (W - w) / 2, (H - h) / 2, w, h); return true;
  };
  C.set = (i, url) => new Promise((res, rej) => {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.crossOrigin = 'anonymous'; v.preload = 'auto';
    v.onloadeddata = () => { C.clips[i] = { v, url }; res(); }; v.onerror = () => rej(new Error('Clip could not be loaded')); v.src = url;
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
    e.sceneIdx = i; e.frame = f; ToonFX.render(sc, f);
    const url = cv().toDataURL('image/jpeg', 0.9); e.sceneIdx = keep[0]; e.frame = keep[1]; e.playing = keep[2]; return url;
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
        if (!r.ok) throw new Error('Server error ' + r.status); await C.set(i, URL.createObjectURL(await r.blob())); onStatus('Clip ready ✔');
      } finally { clearInterval(tm1); } return;
    }
    await loadPuter(); onStatus(C.test ? 'Test mode (no credits)…' : 'Generating… this can take a few minutes');
    const opt = { model: C.model, input_reference: first, last_frame: last, seconds: Math.min(8, Math.max(2, Math.round(sc.frames / 24))), resolution: '720p' };
    const t0 = Date.now(), tm = setInterval(() => onStatus('Generating… ' + Math.round((Date.now() - t0) / 1000) + 's'), 1000);
    try {
      const prompt = (document.getElementById('clipPrompt' + i) || {}).value || C.motionPrompt(sc);
      const vid = C.test ? await root.puter.ai.txt2vid(prompt, true) : await root.puter.ai.txt2vid(prompt, opt);
      const blob = await (await fetch(vid.src)).blob(); await C.set(i, URL.createObjectURL(blob)); onStatus('Clip ready ✔');
    } finally { clearInterval(tm); }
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
    e.scenes.forEach((sc, i) => {
      h += '<div style="background:#16162a;border-radius:12px;padding:10px;margin:10px 0"><b>Shot ' + (i + 1) + '</b> · ' + (sc.act || '') + ' · ' + (sc.frames / 24).toFixed(1) + 's<div style="opacity:.8;margin:4px 0">' + (sc.caption || '') + '</div>' +
        '<textarea id="clipPrompt' + i + '" rows="3" style="width:100%;background:#0d0d1c;color:#ddd;border:1px solid #333;border-radius:8px;padding:6px">' + C.motionPrompt(sc).replace(/</g, '&lt;') + '</textarea>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button onclick="ToonClips.gen(' + i + ')" style="background:#7c3aed;color:#fff;border:0;border-radius:8px;padding:8px 12px">✨ Generate</button>' +
        '<label style="background:#2a2a44;color:#fff;border-radius:8px;padding:8px 12px">📂 Import MP4<input type="file" accept="video/*" style="display:none" onchange="ToonClips.imp(' + i + ',this.files[0])"></label>' +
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
  C.imp = async (i, f) => { if (!f) return; try { await C.set(i, URL.createObjectURL(f)); st(i, 'Clip attached ✔'); } catch (e) { st(i, '⚠ ' + e.message); } };
  C.del = i => { delete C.clips[i]; st(i, 'Removed'); };
  C.saveFrames = i => { const sc = E().scenes[i]; [['first', 2], ['last', Math.max(3, sc.frames - 3)]].forEach(p => { const a = document.createElement('a'); a.href = C.frameImage(i, p[1]); a.download = 'shot' + (i + 1) + '_' + p[0] + '.jpg'; a.click(); }); };
})(typeof window !== 'undefined' ? window : this);
