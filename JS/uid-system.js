/* =====================================================================
   4-DIGIT UID + PLAY-WITH-FRIENDS
   Self-contained overlay module used by anime-games.js.
   Supabase table: public.game_uids (see supabase/uid-multiplayer.sql)
   ===================================================================== */
(function () {
  'use strict';

  var SUPABASE_URL = 'https://ldzlefdklcgvqcbqibtt.supabase.co';
  var SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkemxlZmRrbGNndnFjYnFpYnR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwMzk1OTAsImV4cCI6MjA5NjYxNTU5MH0.X3TGuLIpjrnPXMgCv4ZKIIjB6pItPgkdebf4JPdhuYs';
  var TABLE = 'game_uids';
  var LOCAL_KEY = 'ag_uid_registry_v1';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function localAll() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function localTaken(uid) { return !!localAll()[uid]; }
  function localSave(uid, data) {
    var all = localAll(); all[uid] = data || { uid: uid, created: new Date().toISOString() };
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(all)); } catch (e) {}
  }
  function headers(extra) {
    var h = {
      'apikey': SUPABASE_KEY,
      'Authorization': 'Bearer ' + SUPABASE_KEY,
      'Content-Type': 'application/json'
    };
    if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
    return h;
  }
  function isTaken(uid) {
    uid = String(uid || '').trim();
    if (!/^\d{4}$/.test(uid)) return Promise.resolve(true);
    if (localTaken(uid)) return Promise.resolve(true);
    return fetch(SUPABASE_URL + '/rest/v1/' + TABLE + '?select=uid&uid=eq.' + encodeURIComponent(uid), {
      method: 'GET', headers: headers()
    }).then(function (r) {
      if (!r.ok) return false;                 /* table not created yet - local only */
      return r.json().then(function (rows) { return !!(rows && rows.length); }).catch(function () { return false; });
    }).catch(function () { return false; });
  }
  function random4() { return String(1000 + Math.floor(Math.random() * 9000)); }
  function unique() {
    var tried = {};
    function next() {
      var u = random4();
      if (tried[u]) return next();
      tried[u] = 1;
      return isTaken(u).then(function (taken) { return taken ? next() : u; });
    }
    return next();
  }

  function register(data) {
    data = data || {};
    var uid = String(data.uid || '').trim();
    if (!/^\d{4}$/.test(uid)) return Promise.resolve({ ok: false, error: 'Enter exactly 4 digits.' });
    return isTaken(uid).then(function (taken) {
      if (taken) return { ok: false, error: 'That UID is already taken. Try another.' };
      var row = {
        uid: uid,
        name: String(data.name || 'Player').trim().slice(0, 40),
        avatar: String(data.avatar || '').slice(0, 500),
        contact: String(data.contact || '').trim().slice(0, 120),
        pin: uid,
        created_at: new Date().toISOString()
      };
      return fetch(SUPABASE_URL + '/rest/v1/' + TABLE + '?on_conflict=uid', {
        method: 'POST',
        headers: headers({ Prefer: 'resolution=ignore-duplicates,return=minimal' }),
        body: JSON.stringify(row)
      }).then(function (r) {
        localSave(uid, row);
        return { ok: true, uid: uid, cloud: r.ok, row: row };
      }).catch(function () {
        localSave(uid, row);
        return { ok: true, uid: uid, cloud: false, row: row };
      });
    });
  }

  /* ---------- shared overlay shell ---------- */
  function overlay(cls, html) {
    var m = document.createElement('div');
    m.className = 'ag-uid-modal ' + (cls || '');
    m.innerHTML = '<div class="ag-uid-box">' + html + '</div>';
    document.body.appendChild(m);
    requestAnimationFrame(function () { m.classList.add('ag-uid-open'); });
    function close() {
      m.classList.remove('ag-uid-open');
      setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 220);
    }
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    return { node: m, close: close };
  }
  function avatarChoices(selected) {
    var all = null;
    try { all = (typeof AVATAR_PRESETS !== 'undefined') ? AVATAR_PRESETS : window.AVATAR_PRESETS; } catch (e) {}
    all = all || {};
    var presets = Object.keys(all);
    if (!presets.length) presets = ['sharingan', 'rinnegan', 'kitsune', 'neko', 'sakura', 'samurai', 'ramen', 'chibi', 'person'];
    return presets.slice(0, 30).map(function (id) {
      var p = all[id] || { label: id, bg: '#333', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#fff"/></svg>' };
      var svg = String(p.svg).replace('<svg', '<svg width="100%" height="100%"');
      return '<button type="button" class="ag-uid-av' + (selected === id ? ' ag-uid-av--on' : '') +
        '" data-av="' + esc(id) + '" title="' + esc(p.label) + '" aria-label="Avatar ' + esc(p.label) +
        '" style="background:' + esc(p.bg) + '">' + svg + '</button>';
    }).join('');
  }

  /* ---------- first-time UID popup ---------- */
  function showUid(player, done) {
    unique().then(function (uid) {
      var ov = overlay('ag-uid-first',
        '<div class="ag-uid-title">YOUR PLAYER ID</div>' +
        '<p class="ag-uid-msg">This is your 4-digit UID <b class="ag-uid-number">' + esc(uid) + '</b>. ' +
        'Remember it to play with your friends in the future. Or hard to remember? ' +
        '<button type="button" class="ag-uid-link" id="agUidCustom">Create by own</button>.</p>' +
        '<div class="ag-uid-custom" id="agUidCustomBox" hidden>' +
          '<label>Create your own 4-digit UID</label>' +
          '<input id="agUidCustomInput" inputmode="numeric" maxlength="4" placeholder="e.g. 4821">' +
          '<button type="button" class="ag-uid-btn" id="agUidGet">Get It</button>' +
          '<div class="ag-uid-error" id="agUidError"></div>' +
        '</div>' +
        '<div class="ag-uid-actions"><button type="button" class="ag-uid-btn ag-uid-btn--go" id="agUidOk">OK</button></div>'
      );
      function finish(chosen) {
        player.uid = chosen;
        localSave(chosen, { uid: chosen, name: player.name || 'Player', avatar: player.avatar || '' });
        ov.close();
        done(chosen);
      }
      ov.node.querySelector('#agUidOk').onclick = function () { finish(uid); };
      ov.node.querySelector('#agUidCustom').onclick = function () {
        ov.node.querySelector('#agUidCustomBox').hidden = false;
        ov.node.querySelector('#agUidCustomInput').focus();
      };
      ov.node.querySelector('#agUidGet').onclick = function () {
        var input = ov.node.querySelector('#agUidCustomInput');
        var err = ov.node.querySelector('#agUidError');
        var v = String(input.value || '').trim();
        if (!/^\d{4}$/.test(v)) { err.textContent = 'Enter exactly 4 digits.'; return; }
        err.textContent = 'Checking UID…';
        isTaken(v).then(function (taken) {
          if (taken) { err.textContent = 'That UID is already taken. Try another.'; return; }
          err.textContent = '';
          finish(v);
        });
      };
      ov.node.querySelector('#agUidCustomInput').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') ov.node.querySelector('#agUidGet').click();
      });
    });
  }

  /* ---------- second player modal ---------- */
  function friendsModal(onReady) {
    var chosenAvatar = '';
    var ov = overlay('ag-uid-friends',
      '<div class="ag-uid-title">PLAY WITH FRIENDS</div>' +
      '<p class="ag-uid-msg">Enter Second Player UID</p>' +
      '<input class="ag-uid-input" id="agFriendUid" inputmode="numeric" maxlength="4" placeholder="4-digit UID">' +
      '<div class="ag-uid-error" id="agFriendError"></div>' +
      '<div class="ag-uid-create-wrap"><button type="button" class="ag-uid-link" id="agFriendCreate">Create One</button></div>' +
      '<div class="ag-uid-create" id="agFriendCreateBox" hidden>' +
        '<label>Name <input id="agNewName" maxlength="24" placeholder="Second player name"></label>' +
        '<label>Email / Mobile <input id="agNewContact" maxlength="80" placeholder="optional, for the account"></label>' +
        '<label>Avatar</label><div class="ag-uid-avatars" id="agNewAvatars">' + avatarChoices('') + '</div>' +
        '<label>4-digit UID (optional) <input id="agNewUid" inputmode="numeric" maxlength="4" placeholder="leave blank for a random one"></label>' +
        '<button type="button" class="ag-uid-btn" id="agNewGet">Get UID</button>' +
        '<div class="ag-uid-error" id="agNewError"></div>' +
      '</div>' +
      '<div class="ag-uid-actions">' +
        '<button type="button" class="ag-uid-btn ag-uid-btn--go" id="agFriendStart">Start Match</button>' +
        '<button type="button" class="ag-uid-btn ag-uid-btn--ghost" id="agFriendCancel">Cancel</button>' +
      '</div>'
    );
    var avBox = ov.node.querySelector('#agNewAvatars');
    avBox.addEventListener('click', function (e) {
      var b = e.target.closest('[data-av]'); if (!b) return;
      chosenAvatar = b.getAttribute('data-av');
      Array.prototype.forEach.call(avBox.querySelectorAll('[data-av]'), function (n) { n.classList.remove('ag-uid-av--on'); });
      b.classList.add('ag-uid-av--on');
    });
    ov.node.querySelector('#agFriendCreate').onclick = function () {
      ov.node.querySelector('#agFriendCreateBox').hidden = false;
    };
    ov.node.querySelector('#agNewGet').onclick = function () {
      var name = String(ov.node.querySelector('#agNewName').value || '').trim();
      var contact = String(ov.node.querySelector('#agNewContact').value || '').trim();
      var err = ov.node.querySelector('#agNewError');
      if (!name) { err.textContent = 'Enter a name for player 2.'; return; }
      var wanted = String(ov.node.querySelector('#agNewUid').value || '').trim();
      if (wanted && !/^\d{4}$/.test(wanted)) { err.textContent = 'UID must be exactly 4 digits.'; return; }
      err.textContent = 'Creating UID…';
      (wanted ? Promise.resolve(wanted) : unique()).then(function (uid) {
        return register({ uid: uid, name: name, contact: contact, avatar: chosenAvatar });
      }).then(function (res) {
        if (!res.ok) { err.textContent = res.error; return; }
        err.textContent = '';
        ov.node.querySelector('#agFriendUid').value = res.uid;
        ov.node.querySelector('#agFriendStart').textContent = 'Start with ' + name;
        ov.node.dataset.p2 = JSON.stringify({ uid: res.uid, name: name, avatar: chosenAvatar, contact: contact, created: true });
        ov.node.querySelector('#agFriendError').textContent = 'UID ' + res.uid + ' created and saved.';
      });
    };
    ov.node.querySelector('#agFriendStart').onclick = function () {
      var v = String(ov.node.querySelector('#agFriendUid').value || '').trim();
      var err = ov.node.querySelector('#agFriendError');
      if (!/^\d{4}$/.test(v)) { err.textContent = 'Enter a valid 4-digit UID.'; return; }
      err.textContent = 'Checking UID…';
      isTaken(v).then(function (taken) {
        var data = null;
        try { data = JSON.parse(ov.node.dataset.p2 || 'null'); } catch (e) {}
        if (data && data.uid === v) {
          err.textContent = '';
          ov.close();
          onReady({ id: 'uid-' + v, uid: v, name: data.name, avatar: data.avatar, contact: data.contact });
          return;
        }
        var reg = localAll()[v] || {};
        err.textContent = '';
        ov.close();
        onReady({
          id: 'uid-' + v,
          uid: v,
          name: reg.name || ('Player ' + v),
          avatar: reg.avatar || ''
        });
      });
    };
    ov.node.querySelector('#agFriendCancel').onclick = ov.close;
  }

  window.GameUid = {
    random: random4,
    isTaken: isTaken,
    unique: unique,
    register: register,
    show: showUid,
    friendsModal: friendsModal
  };
})();
