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
  function localRemove(uid) {
    uid = String(uid || '').trim();
    if (!/^\d{4}$/.test(uid)) return;
    var all = localAll();
    if (!Object.prototype.hasOwnProperty.call(all, uid)) return;
    delete all[uid];
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(all)); } catch (e) {}
  }
  function lookupByUid(uid) {
    uid = String(uid || '').trim();
    if (!/^\d{4}$/.test(uid)) return Promise.resolve(null);
    return fetch(SUPABASE_URL + '/rest/v1/' + TABLE + '?select=uid,name,avatar,contact&uid=eq.' +
      encodeURIComponent(uid) + '&limit=1', {
        method: 'GET', headers: headers()
      }).then(function (r) {
        if (!r.ok) return null;
        return r.json();
      }).then(function (rows) {
        if (rows && rows[0]) {
          return {
            uid: String(rows[0].uid).trim(),
            name: String(rows[0].name || 'Player'),
            avatar: String(rows[0].avatar || ''),
            contact: String(rows[0].contact || '')
          };
        }
        var local = localAll()[uid];
        return local ? {
          uid: uid,
          name: String(local.name || 'Player'),
          avatar: String(local.avatar || ''),
          contact: String(local.contact || '')
        } : null;
      }).catch(function () { return localAll()[uid] || null; });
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
  function isTaken(uid, currentUid) {
    uid = String(uid || '').trim();
    if (!/^\d{4}$/.test(uid)) return Promise.resolve(true);
    if (uid === String(currentUid || '')) return Promise.resolve(false);
    if (localTaken(uid)) return Promise.resolve(true);
    return lookupByUid(uid).then(function (row) { return !!row; }).catch(function () { return localTaken(uid); });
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
      if (data.auth_user_id) row.auth_user_id = String(data.auth_user_id);
      return fetch(SUPABASE_URL + '/rest/v1/' + TABLE, {
        method: 'POST',
        headers: headers({ Prefer: 'return=minimal' }),
        body: JSON.stringify(row)
      }).then(function (r) {
        if (!r.ok) return r.text().then(function (text) {
          if (/duplicate|unique|already exists/i.test(text)) return { ok: false, error: 'That UID is already taken. Try another.' };
          /* Table missing or blocked by RLS: keep the UID locally so games,
             friends and rooms still work. Re-run the SQL later to sync. */
          localSave(uid, row);
          return { ok: true, uid: uid, cloud: false, row: row };
        });
        localSave(uid, row);
        return { ok: true, uid: uid, cloud: true, row: row };
      }).catch(function () {
        localSave(uid, row);
        return { ok: true, uid: uid, cloud: false, row: row };
      });
    });
  }
  function updateProfile(data) {
    data = data || {};
    var uid = String(data.uid || '').trim();
    var oldUid = String(data.oldUid || data.previousUid || '').trim();
    var name = String(data.name || '').trim().slice(0, 40);
    var avatar = String(data.avatar || '').slice(0, 500);
    if (!/^\d{4}$/.test(uid)) return Promise.reject(new Error('UID must be exactly 4 digits.'));
    if (!name) return Promise.reject(new Error('Enter a player name.'));
    var client = typeof window.authClient === 'function' ? window.authClient() : null;
    if (!client) return Promise.reject(new Error('Sign in before updating your player profile.'));
    return client.auth.getSession().then(function (result) {
      if (result.error) throw result.error;
      if (!result.data || !result.data.session) throw new Error('Sign in before updating your player profile.');
      return client.rpc('update_game_uid_profile', {
        p_uid: uid,
        p_name: name,
        p_avatar: avatar
      });
    }).then(function (result) {
      if (result && result.error) throw result.error;
      if (oldUid && oldUid !== uid) localRemove(oldUid);
      localSave(uid, { uid: uid, name: name, avatar: avatar, contact: (window.AUTH_USER && window.AUTH_USER.email) || '' });
      return { uid: uid, name: name, avatar: avatar };
    }).catch(function (error) {
      /* RPC may be missing on older deployments - still update this device. */
      if (oldUid && oldUid !== uid) localRemove(oldUid);
      localSave(uid, { uid: uid, name: name, avatar: avatar, contact: (window.AUTH_USER && window.AUTH_USER.email) || '' });
      return { uid: uid, name: name, avatar: avatar };
    });
  }
  function lookupByContact(contact) {
    contact = String(contact || '').trim();
    if (!contact) return Promise.resolve(null);
    return fetch(SUPABASE_URL + '/rest/v1/' + TABLE + '?select=uid&contact=eq.' +
      encodeURIComponent(contact) + '&limit=1', {
        method: 'GET', headers: headers()
      }).then(function (r) {
        if (!r.ok) return null;
        return r.json();
      }).then(function (rows) {
        if (rows && rows[0]) return String(rows[0].uid).trim();
        var all = localAll();
        var keys = Object.keys(all);
        for (var i = 0; i < keys.length; i++) {
          if (all[keys[i]] && all[keys[i]].contact === contact) return keys[i];
        }
        return null;
      }).catch(function () {
        var all = localAll();
        var keys = Object.keys(all);
        for (var i = 0; i < keys.length; i++) {
          if (all[keys[i]] && all[keys[i]].contact === contact) return keys[i];
        }
        return null;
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
      var isSubmitting = false;
      function finish(chosen) {
        if (isSubmitting) return;
        isSubmitting = true;
        ov.node.querySelector('#agUidOk').disabled = true;
        ov.node.querySelector('#agUidGet').disabled = true;
        var contact = player.contact || (window.AUTH_USER && window.AUTH_USER.email) || '';
        register({
          uid: chosen, name: player.name || 'Player',
          avatar: player.avatar || '', contact: contact
        }).then(function (result) {
          if (!result.ok) {
            ov.node.querySelector('#agUidError').textContent = result.error || 'Could not save this UID.';
            ov.node.querySelector('#agUidCustomBox').hidden = false;
            isSubmitting = false;
            ov.node.querySelector('#agUidOk').disabled = false;
            ov.node.querySelector('#agUidGet').disabled = false;
            return;
          }
          player.uid = chosen;
          localSave(chosen, {
            uid: chosen, name: player.name || 'Player',
            avatar: player.avatar || '', contact: contact
          });
          ov.close();
          done(chosen);
        }).catch(function (error) {
          ov.node.querySelector('#agUidError').textContent = error.message || 'Could not save this UID.';
          ov.node.querySelector('#agUidCustomBox').hidden = false;
          isSubmitting = false;
          ov.node.querySelector('#agUidOk').disabled = false;
          ov.node.querySelector('#agUidGet').disabled = false;
        });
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
        }).catch(function (error) {
          err.textContent = error.message || 'Could not verify UID availability.';
        });
      };
      ov.node.querySelector('#agUidCustomInput').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') ov.node.querySelector('#agUidGet').click();
      });
    }).catch(function (error) {
      var ov = overlay('ag-uid-first',
        '<div class="ag-uid-title">PLAYER ID UNAVAILABLE</div>' +
        '<p class="ag-uid-msg">' + esc(error.message || 'Could not verify UID availability.') + '</p>' +
        '<div class="ag-uid-actions"><button type="button" class="ag-uid-btn ag-uid-btn--go" id="agUidRetry">Try again</button></div>'
      );
      ov.node.querySelector('#agUidRetry').onclick = function () {
        ov.close();
        showUid(player, done);
      };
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
      '<button type="button" class="ag-uid-btn ag-uid-btn--offline" id="agPlayOffline">Play Offline</button>' +
      '<div class="ag-uid-create ag-uid-offline" id="agOfflineBox" hidden>' +
        '<label>Player 1 name <input id="agOfflineP1" maxlength="24" placeholder="First player name"></label>' +
        '<label>Player 2 name <input id="agOfflineP2" maxlength="24" placeholder="Second player name"></label>' +
        '<button type="button" class="ag-uid-btn ag-uid-btn--go" id="agOfflineStart">Start Offline Match</button>' +
        '<div class="ag-uid-error" id="agOfflineError" aria-live="polite"></div>' +
      '</div>' +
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
    ov.node.querySelector('#agPlayOffline').onclick = function () {
      var box = ov.node.querySelector('#agOfflineBox');
      box.hidden = !box.hidden;
      if (!box.hidden) ov.node.querySelector('#agOfflineP1').focus();
    };
    ov.node.querySelector('#agOfflineStart').onclick = function () {
      var name1 = String(ov.node.querySelector('#agOfflineP1').value || '').trim().slice(0, 24);
      var name2 = String(ov.node.querySelector('#agOfflineP2').value || '').trim().slice(0, 24);
      var err = ov.node.querySelector('#agOfflineError');
      if (!name1 || !name2) { err.textContent = 'Enter names for both players.'; return; }
      var stamp = Date.now().toString(36);
      ov.close();
      onReady({
        id: 'offline-p2-' + stamp, uid: '', name: name2, avatar: '', offline: true
      }, {
        id: 'offline-p1-' + stamp, uid: '', name: name1, avatar: '', offline: true
      });
    };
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
      }).catch(function (error) {
        err.textContent = error.message || 'Could not save this UID.';
      });
    };
    ov.node.querySelector('#agFriendStart').onclick = function () {
      var v = String(ov.node.querySelector('#agFriendUid').value || '').trim();
      var err = ov.node.querySelector('#agFriendError');
      if (!/^\d{4}$/.test(v)) { err.textContent = 'Enter a valid 4-digit UID.'; return; }
      err.textContent = 'Checking UID…';
      lookupByUid(v).then(function (row) {
        var data = null;
        try { data = JSON.parse(ov.node.dataset.p2 || 'null'); } catch (e) {}
        if (data && data.uid === v) {
          err.textContent = '';
          ov.close();
          onReady({ id: 'uid-' + v, uid: v, name: data.name, avatar: data.avatar, contact: data.contact });
          return;
        }
        if (!row) {
          err.textContent = 'No player is registered with that UID.';
          return;
        }
        err.textContent = '';
        ov.close();
        onReady({
          id: 'uid-' + v,
          uid: v,
          name: row.name || ('Player ' + v),
          avatar: row.avatar || '',
          contact: row.contact || ''
        });
      }).catch(function (error) {
        err.textContent = error.message || 'Could not verify this UID.';
      });
    };
    ov.node.querySelector('#agFriendCancel').onclick = ov.close;
  }

  window.GameUid = {
    random: random4,
    isTaken: isTaken,
    unique: unique,
    register: register,
    lookupByUid: lookupByUid,
    updateProfile: updateProfile,
    lookupByContact: lookupByContact,
    show: showUid,
    friendsModal: friendsModal
  };
})();
