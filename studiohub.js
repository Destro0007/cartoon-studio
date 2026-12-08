// studiohub.js: GitHub login (device flow) + paste-in brief + send to the cloud studio.
// CLIENT_ID comes from studio-config.json (or localStorage "hubClientId"). Repo defaults to Destro0007/cartoon-studio.
// UNTESTED against real GitHub (sandbox cannot reach github.com). Needs the GitHub App with Device Flow enabled.
window.StudioHub = (function () {
  var CFG = { clientId: '', repo: 'Destro0007/cartoon-studio' };
  var tok = null, poll = null;
  try { tok = localStorage.getItem('hubToken'); CFG.clientId = localStorage.getItem('hubClientId') || ''; } catch (e) {}
  function $(id) { return document.getElementById(id); }
  function msg(t) { var m = $('hubMsg'); if (m) m.textContent = t; }
  function xhr(method, url, body, headers, cb) {
    var x = new XMLHttpRequest(); x.open(method, url, true);
    for (var k in headers || {}) x.setRequestHeader(k, headers[k]);
    x.onload = function () { var j = null; try { j = JSON.parse(x.responseText); } catch (e) {} cb(x.status, j, x.responseText); };
    x.onerror = function () { cb(0, null, ''); };
    x.send(body || null);
  }
  function api(method, path, obj, cb) {
    xhr(method, 'https://api.github.com' + path, obj ? JSON.stringify(obj) : null,
      { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', 'X-GitHub-Api-Version': '2022-11-28' }, cb);
  }
  function loadCfg(cb) {
    xhr('GET', 'studio-config.json', null, {}, function (s, j) {
      if (j) { if (j.clientId && !CFG.clientId) CFG.clientId = j.clientId; if (j.repo) CFG.repo = j.repo; }
      cb();
    });
  }
  function show() {
    var on = !!tok;
    $('hubLogin').style.display = on ? 'none' : ''; $('hubWork').style.display = on ? 'flex' : 'none';
    if (on) api('GET', '/user', null, function (s, j) { if (s === 401) { logout(); msg('Login expired. Log in again.'); } else if (j) $('hubUser').textContent = 'Logged in as ' + j.login; });
  }
  function login() {
    if (!CFG.clientId) { msg('No Client ID yet. Add it to studio-config.json (see STUDIO_PLAN.md).'); return; }
    msg('Asking GitHub for a code…');
    xhr('POST', 'https://github.com/login/device/code', 'client_id=' + encodeURIComponent(CFG.clientId),
      { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, function (s, j) {
        if (!j || !j.device_code) { msg('GitHub did not answer (status ' + s + '). ' + ((j && (j.error_description || j.error)) || 'Check the Client ID and that Device Flow is on.')); return; }
        $('hubCode').textContent = j.user_code; $('hubCodeBox').style.display = '';
        $('hubOpen').onclick = function () { window.open(j.verification_uri, '_blank'); };
        msg('Open GitHub, enter the code, pick your account, approve.');
        var every = (j.interval || 5) * 1000; clearInterval(poll);
        poll = setInterval(function () {
          xhr('POST', 'https://github.com/login/oauth/access_token',
            'client_id=' + encodeURIComponent(CFG.clientId) + '&device_code=' + j.device_code + '&grant_type=urn:ietf:params:oauth:grant-type:device_code',
            { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, function (s2, r) {
              if (r && r.access_token) { clearInterval(poll); tok = r.access_token; try { localStorage.setItem('hubToken', tok); } catch (e) {} $('hubCodeBox').style.display = 'none'; msg('Logged in.'); show(); }
              else if (r && r.error && r.error !== 'authorization_pending' && r.error !== 'slow_down') { clearInterval(poll); msg('Login failed: ' + r.error); }
            });
        }, every);
      });
  }
  function logout() { tok = null; try { localStorage.removeItem('hubToken'); } catch (e) {} show(); }

  // Brief -> structured JSON. Rule-based; the cloud "Director" agent refines it with GitHub Models.
  function parseBrief(text) {
    var out = { characters: [], art: '', camera: '', background: '', story: '' }, cur = 'story', cc = null;
    text.split(/\r?\n/).forEach(function (ln) {
      var m = ln.match(/^\s*(story|character|characters|art|style|camera|background|setting)\s*[:\-]\s*(.*)$/i);
      if (m) {
        var k = m[1].toLowerCase();
        if (k === 'style') k = 'art'; if (k === 'setting') k = 'background'; if (k === 'characters') k = 'character';
        cur = k; ln = m[2];
        if (k === 'character') { var nm = ln.match(/^([^,:.\-]+)[,:.\-]?\s*(.*)$/); cc = { name: (nm ? nm[1] : ln).trim(), desc: (nm ? nm[2] : '').trim() }; out.characters.push(cc); return; }
      }
      if (cur === 'character' && cc) cc.desc += (cc.desc ? ' ' : '') + ln.trim();
      else out[cur] = (out[cur] ? out[cur] + '\n' : '') + ln;
    });
    return out;
  }
  function send() {
    var text = $('hubBrief').value.trim(); if (!text) { msg('Paste your brief first.'); return; }
    var brief = parseBrief(text); brief.raw = text; brief.created = new Date().toISOString();
    var id = 'ep_' + Date.now(), path = 'briefs/' + id + '.json';
    var b64 = btoa(unescape(encodeURIComponent(JSON.stringify(brief, null, 1))));
    msg('Sending the brief to your studio…');
    api('PUT', '/repos/' + CFG.repo + '/contents/' + path, { message: 'Brief ' + id, content: b64 }, function (s, j) {
      if (s === 201 || s === 200) msg('Sent (' + path + '). The agents start in your GitHub Actions. Tap Check runs.');
      else msg('Could not send (status ' + s + '): ' + ((j && j.message) || 'check app permissions (Contents: write).'));
    });
  }
  function runs() {
    api('GET', '/repos/' + CFG.repo + '/actions/runs?per_page=5', null, function (s, j) {
      if (!j || !j.workflow_runs) { msg('Could not read runs (status ' + s + ').'); return; }
      $('hubRuns').innerHTML = j.workflow_runs.map(function (r) { return '<div>' + r.name + ': ' + (r.conclusion || r.status) + '</div>'; }).join('');
    });
  }
  function open() { loadCfg(function () { show(); }); }
  return { open: open, login: login, logout: logout, send: send, runs: runs, parseBrief: parseBrief };
})();
