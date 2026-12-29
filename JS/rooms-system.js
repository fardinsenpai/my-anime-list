/* =====================================================================
   PLAY ONLINE · ROOMS · WATCH PARTY
   Lightweight REST snapshots + Supabase Realtime Broadcast for live events.
   Table: public.game_rooms (see supabase/rooms-watch-party.sql)
   ===================================================================== */
(function () {
  'use strict';

  var TABLE = 'game_rooms';
  var HOST_PREFS_KEY = 'ag_room_host_settings_v1';
  var client = null, channel = null;
  var roomId = null, myUid = '', myName = '', myRole = 'spectator';
  var roomSettings = { reactions_enabled: true };
  var matchEventHandlers = [], roomLobbyFactory = null;
  var pollTimer = null, reconnectTimer = null, reconnectUntil = 0, onEventCb = null;
  var channelReady = false, pendingBroadcasts = [];
  var lastCleanup = 0, cleanupPromise = null;
  var reactionLast = {}, floats = [], chatLog = [];
  var REACT_COOLDOWN = 2500, MAX_FLOATS = 3;

  /* The deployed Supabase table can predate the room-upgrade migration.
     When a column is missing Supabase answers 42703 ("column ... does not
     exist"). Strip that column and retry, so the client self-heals instead of
     relying on a probe that can go stale before sign-in. */
  var ROOM_COLUMNS = [
    'id', 'privacy', 'status', 'host_uid', 'host_auth_id', 'host_name', 'host_avatar',
    'guest_uid', 'guest_name', 'guest_avatar', 'room_name', 'game_key',
    'game_keys', 'room_mode', 'series_size', 'host_ready', 'guest_ready',
    'host_wins', 'guest_wins', 'password_hash', 'password_salt',
    'password_required', 'approval_required', 'spectators_enabled',
    'spectator_limit', 'reactions_enabled', 'chat_paused',
    'inactivity_minutes', 'created_at', 'updated_at',
    'player_count', 'tournament_auto'
  ];
  var missingColumns = {};
  function friendlyError(text) {
    if (!text) return 'Request failed.';
    try {
      var obj = typeof text === 'object' ? text : JSON.parse(text);
      if (obj) {
        if (obj.message) return obj.message;
        if (obj.error_description) return obj.error_description;
        if (obj.error) return typeof obj.error === 'string' ? obj.error : JSON.stringify(obj.error);
      }
    } catch (e) {}
    var str = String(text || '');
    if (str.length > 200 && str.charAt(0) === '{') {
      return 'Request failed. Check database connection and schema.';
    }
    return str;
  }

  function missingColumn(text) {
    var raw = String(text || '');
    var parts = [raw];
    try {
      var obj = JSON.parse(raw);
      if (obj && typeof obj === 'object') {
        if (obj.message) parts.unshift(String(obj.message));
        if (obj.details) parts.unshift(String(obj.details));
        if (obj.hint) parts.push(String(obj.hint));
      }
    } catch (e) {}

    var str = parts.join(' ');

    // 1. Match Postgres 42703 error messages:
    // column game_rooms.room_name does not exist
    // column "game_rooms.room_name" does not exist
    // column "room_name" does not exist
    // column \"game_rooms.room_name\" does not exist
    var m = /column\s+["'\\]*(?:[a-z0-9_]+\.)?([a-z0-9_]+)["'\\]*\s+does not exist/i.exec(str);
    if (m && m[1]) return m[1];

    // 2. PostgREST schema cache errors:
    m = /Could not find the\s+['"]?([a-z0-9_]+)['"]?\s+column/i.exec(str);
    if (m && m[1]) return m[1];

    // 3. General field/column does not exist:
    m = /(?:column|field)\s+['"]?([a-z0-9_]+)['"]?\s+does not exist/i.exec(str);
    if (m && m[1]) return m[1];

    // 4. Search for known ROOM_COLUMNS mentioned in error text when error mentions missing column / 42703
    if (/42703|does not exist|schema cache|unknown column/i.test(str)) {
      for (var i = 0; i < ROOM_COLUMNS.length; i++) {
        var col = ROOM_COLUMNS[i];
        if (col && new RegExp('\\b' + col + '\\b', 'i').test(str)) {
          return col;
        }
      }
    }

    return null;
  }
  function forgetColumn(col) { if (col) missingColumns[col] = true; }
  function roomColumns() {
    return ROOM_COLUMNS.filter(function (c) { return !missingColumns[c]; });
  }
  function allowedBody(body) {
    var cols = roomColumns(), out = {};
    Object.keys(body).forEach(function (k) {
      if (cols.indexOf(k) !== -1) out[k] = body[k];
    });
    return out;
  }
  function resilient(build, attempt) {
    attempt = attempt || 0;
    return build().then(function (r) {
      if (r.ok) return r;
      return r.text().then(function (text) {
        var col = missingColumn(text);
        if (col && attempt < 12) {
          forgetColumn(col);
          return resilient(build, attempt + 1);
        }
        throw new Error(friendlyError(text) || 'Request failed.');
      });
    });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function finishGameRoom(id, winnerSide) {
    return apiFetch('rpc/finish_game_room', {
      method: 'POST', headers: h(),
      body: JSON.stringify({ p_room_id: id, p_winner_side: winnerSide })
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (text) { throw new Error(text || 'Could not save the match result.'); });
      return fetchRoom(id);
    });
  }
  function h(extra) {
    var o = { 'Content-Type': 'application/json' };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  function getClient() {
    if (!client && typeof window.authClient === 'function') client = window.authClient();
    return client;
  }
  function authUserId() {
    var c = getClient();
    if (!c) return Promise.reject(new Error('Supabase authentication is unavailable.'));
    return c.auth.getSession().then(function (result) {
      if (result.error) throw result.error;
      var session = result.data && result.data.session;
      if (!session || !session.user || !session.access_token) {
        throw new Error('Sign in to use online rooms.');
      }
      return session.user.id;
    });
  }
  function requireRoomAuth(done) {
    authUserId().then(function () { done(); }).catch(function (error) {
      ovToast(error.message || 'Sign in to use online rooms.');
    });
  }
  function apiFetch(path, options) {
    var c = getClient();
    if (!c || !c.supabaseUrl || !c.supabaseKey) {
      return Promise.reject(new Error('Supabase authentication client is unavailable or misconfigured.'));
    }
    return c.auth.getSession().then(function (result) {
      if (result.error) throw result.error;
      var session = result.data && result.data.session;
      if (!session || !session.access_token) throw new Error('Sign in to use online rooms.');
      var config = Object.assign({}, options || {});
      config.headers = h(config.headers);
      config.headers.apikey = c.supabaseKey;
      config.headers.Authorization = 'Bearer ' + session.access_token;
      return fetch(c.supabaseUrl + '/rest/v1/' + path, config);
    });
  }

  /* ---------- REST (small payloads only) ---------- */
  function fetchRoom(id) {
    return resilient(function () {
      return apiFetch(TABLE + '?select=' + roomColumns().join(',') + '&id=eq.' + encodeURIComponent(id), { headers: h() });
    }).then(function (r) { return r.json(); })
      .then(function (rows) { return rows && rows[0] || null; });
  }
  function listRooms() {
    var cut = new Date(Date.now() - 10 * 60000).toISOString();
    return resilient(function () {
      return apiFetch(TABLE + '?select=' + roomColumns().join(',') + '&privacy=eq.Public&status=neq.closed&updated_at=gte.' + encodeURIComponent(cut) + '&order=updated_at.desc&limit=30', { headers: h() });
    }).then(function (r) { return r.json(); });
  }
  function saveRoom(row) {
    return authUserId().then(function (authId) {
      /* Create with the smallest, oldest column set. Optional upgrade columns
         are applied afterwards in a best-effort patch, so an old table can
         never reject the initial insert with 42703. */
      var base = allowedBody({
        id: row.id, privacy: row.privacy || 'Public', host_uid: row.host_uid || '',
        host_auth_id: authId, host_name: row.host_name || '',
        host_avatar: row.host_avatar || '', game_key: row.game_key || '',
        host_ready: false, guest_ready: false
      });
      return resilient(function () {
        return apiFetch(TABLE, {
          method: 'POST', headers: h({ Prefer: 'return=minimal' }), body: JSON.stringify(base)
        });
      }).then(function () {
        var extras = allowedBody({
          room_name: row.room_name || row.host_name || 'Anime Room',
          game_keys: row.game_keys || [row.game_key], room_mode: row.room_mode || 'single',
          series_size: row.series_size || 3, password_hash: row.password_hash || null,
          password_salt: row.password_salt || null, password_required: !!row.password_hash,
          approval_required: !!row.approval_required,
          spectators_enabled: row.spectators_enabled !== false,
          spectator_limit: row.spectator_limit == null ? 10 : Number(row.spectator_limit),
          reactions_enabled: row.reactions_enabled !== false,
          inactivity_minutes: row.inactivity_minutes || 8,
          player_count: Math.max(2, Math.min(8, Number(row.player_count) || 2)),
          tournament_auto: row.tournament_auto !== false
        });
        if (!Object.keys(extras).length) return true;
        return resilient(function () {
          return apiFetch(TABLE + '?id=eq.' + encodeURIComponent(row.id), {
            method: 'PATCH', headers: h({ Prefer: 'return=minimal' }), body: JSON.stringify(extras)
          });
        }).then(function () { return true; }).catch(function () { return true; });
      }).then(function () { row._exists = true; return true; });
    });
  }
  function updateRoom(id, patch) {
    return apiFetch('rpc/update_game_room', {
      method: 'POST', headers: h(), body: JSON.stringify({ p_room_id: id, p_patch: patch })
    }).then(function (r) {
      if (r.ok) return true;
      /* older deployments have no RPC - fall back to a small direct PATCH */
      return r.text().then(function (text) {
        if (!/42883|404|does not exist|function/i.test(text || '')) throw new Error(text || 'Could not update the room.');
        return resilient(function () {
          var body = allowedBody(Object.assign({}, patch, { updated_at: new Date().toISOString() }));
          return apiFetch(TABLE + '?id=eq.' + encodeURIComponent(id), {
            method: 'PATCH', headers: h({ Prefer: 'return=minimal' }), body: JSON.stringify(body)
          });
        }).then(function () { return true; });
      });
    });
  }
  function cleanup() {
    return apiFetch('rpc/cleanup_game_rooms', {
      method: 'POST', headers: h(), body: '{}'
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (text) { throw new Error(text || 'Could not clean up expired rooms.'); });
    });
  }
  function isStale(row) {
    var minutes = Number(row && row.inactivity_minutes) || 8;
    return !row || Date.now() - Date.parse(row.updated_at || 0) >= minutes * 60000;
  }
  function publicRoom(r) {
    return {
      id: r.id, privacy: r.privacy, status: r.status, game_key: r.game_key,
      game_keys: r.game_keys || [r.game_key], room_mode: r.room_mode || 'single',
      series_size: r.series_size || 3, host_uid: r.host_uid, host_name: r.host_name,
      host_avatar: r.host_avatar, room_name: r.room_name || r.host_name,
      guest_uid: r.guest_uid, guest_name: r.guest_name,
      guest_avatar: r.guest_avatar, host_ready: !!r.host_ready, guest_ready: !!r.guest_ready,
      host_wins: Number(r.host_wins) || 0, guest_wins: Number(r.guest_wins) || 0,
      password_required: !!r.password_required, approval_required: !!r.approval_required,
      spectators_enabled: r.spectators_enabled !== false, spectator_limit: r.spectator_limit == null ? 10 : Number(r.spectator_limit),
      reactions_enabled: r.reactions_enabled !== false, chat_paused: !!r.chat_paused,
      inactivity_minutes: r.inactivity_minutes || 8,
      player_count: Math.max(2, Math.min(8, Number(r.player_count) || 2)),
      tournament_auto: r.tournament_auto !== false,
      updated_at: r.updated_at
    };
  }
  function cleanupIfDue() {
    if (cleanupPromise) return cleanupPromise;
    if (Date.now() - lastCleanup < 60000) return Promise.resolve();
    lastCleanup = Date.now();
    cleanupPromise = cleanup().then(function () {
      cleanupPromise = null;
    }, function (error) {
      cleanupPromise = null;
      throw error;
    });
    return cleanupPromise;
  }
  function closeRoom(id) {
    return apiFetch('rpc/leave_game_room', {
      method: 'POST', headers: h(), body: JSON.stringify({ p_room_id: id }), keepalive: true
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (text) { throw new Error(text || 'Could not remove the room.'); });
    }).catch(function (error) { console.error('Room close failed:', error); });
  }
  function startGameRoom(id) {
    return apiFetch('rpc/start_game_room', {
      method: 'POST', headers: h(), body: JSON.stringify({ p_room_id: id })
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (text) { throw new Error(text || 'Could not start the room.'); });
      return true;
    });
  }
  function touchRoom(id) {
    return apiFetch('rpc/touch_game_room', {
      method: 'POST', headers: h(), body: JSON.stringify({ p_room_id: id })
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (text) { throw new Error(text || 'Could not update room activity.'); });
    });
  }
  function logActivity(entry) {
    return apiFetch('rpc/log_game_room_activity', {
      method: 'POST', headers: h(), body: JSON.stringify({ p_entry: entry })
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (text) { throw new Error(text || 'Could not save room activity.'); });
    }).catch(function (error) {
      console.error('Room activity log failed:', error);
    });
  }
  function countQuery(path) {
    return apiFetch(path, {
      headers: h({ Prefer: 'count=exact', Range: '0-0' })
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (text) { throw new Error(text || 'Could not load room counts.'); });
      var range = r.headers.get('Content-Range') || '';
      var total = range.split('/').pop();
      return total === '*' ? 0 : Number(total) || 0;
    });
  }
  function adminDashboard() {
    var cutoff = encodeURIComponent(new Date(Date.now() - 10 * 60000).toISOString());
    var activityCount = countQuery('game_room_activity?select=id&action=eq.room_created').catch(function () { return 0; });
    var cols = roomColumns().filter(function (c) { return c === 'updated_at' || c === 'inactivity_minutes'; });
    if (!cols.length) cols = ['updated_at'];
    var activeRows = resilient(function () {
      return apiFetch(TABLE + '?select=' + cols.join(',') + '&status=neq.closed&updated_at=gte.' + cutoff + '&limit=1000', { headers: h() });
    }).then(function (r) { return r.json(); }).catch(function () { return []; });
    var logs = apiFetch('game_room_activity?select=id,action,room_id,host_name,guest_name,player_name,opponent_name,game_key,score,max_score,created_at&order=created_at.desc&limit=20', {
      headers: h()
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (text) { throw new Error(text || 'Could not load room activity.'); });
      return r.json();
    }).catch(function () { return []; });
    return Promise.all([activityCount, activeRows, logs]).then(function (values) {
      return {
        roomsCreated: values[0],
        roomsActive: values[1].filter(function (row) { return !isStale(row); }).length,
        logs: values[2]
      };
    });
  }
  function claimRoom(id, p) {
    return apiFetch('rpc/claim_game_room', {
      method: 'POST', headers: h(),
      body: JSON.stringify({
        p_room_id: id, p_player_uid: p.uid, p_player_name: p.name,
        p_player_avatar: p.avatar || '', p_room_password: p.roomPassword || null
      })
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (text) { throw new Error(text || 'Could not join this room.'); });
      return r.json();
    }).then(function (rows) {
      var row = Array.isArray(rows) ? rows[0] : rows;
      if (!row) throw new Error('This room is full, has started, or the password is incorrect.');
      return row;
    });
  }

  /* ---------- realtime broadcast ---------- */
  function broadcast(payload) {
    if (!channel) return Promise.resolve(false);
    /* Messages sent before SUBSCRIBED are silently dropped by supabase-js.
       Queue them and flush as soon as the channel is live. */
    if (!channelReady) {
      pendingBroadcasts.push(payload);
      if (pendingBroadcasts.length > 20) pendingBroadcasts.shift();
      return Promise.resolve(false);
    }
    try {
      var sent = channel.send({ type: 'broadcast', event: 'room', payload: payload });
      if (sent && typeof sent.catch === 'function') {
        return sent.catch(function () {
          banner('Realtime send failed — reconnecting…', true);
          return false;
        });
      }
      return Promise.resolve(sent);
    } catch (e) {
      banner('Realtime send failed — reconnecting…', true);
      return Promise.resolve(false);
    }
  }
  var bannerTimer = null;
  function banner(text, on) {
    var b = document.getElementById('agNetBanner');
    if (!b) { b = document.createElement('div'); b.id = 'agNetBanner'; b.className = 'ag-net-banner'; document.body.appendChild(b); }
    if (bannerTimer) { clearTimeout(bannerTimer); bannerTimer = null; }
    b.textContent = text;
    b.classList.toggle('ag-net-banner--on', !!on);
    /* never leave a network banner stuck on the page after leaving a room */
    if (on) bannerTimer = setTimeout(function () { b.classList.remove('ag-net-banner--on'); }, 6000);
  }
  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest) return;
    if (e.target.closest('#topbarHome, #homeLink, #gamesHubLink, #agHubClose, #agGameClose')) banner('', false);
  }, true);
  function subscribe(id, cb, options) {
    options = options || {};
    unsubscribe();
    roomId = id; onEventCb = cb;
    var c = getClient();
    if (!c) { banner('Realtime unavailable — using room snapshots', true); return; }
    reconnectUntil = Date.now() + 15000;
    function attach() {
      if (channel) {
        try { c.removeChannel(channel); } catch (e) {}
        channel = null;
      }
      channelReady = false;
      var presenceKey = options.spectator
        ? 'watcher-' + Math.random().toString(36).slice(2)
        : (myUid || 'player-' + Math.random().toString(36).slice(2));
      var nextChannel = c.channel('room:' + id, {
        config: { private: true, broadcast: { self: false }, presence: { key: presenceKey } }
      });
      channel = nextChannel;
      nextChannel.on('broadcast', { event: 'room' }, function (p) {
        if (onEventCb) onEventCb(p.payload || {});
      });
      if (typeof options.onPresence === 'function') {
        nextChannel.on('presence', { event: 'sync' }, function () {
          var state = nextChannel.presenceState();
          var spectators = [], people = [];
          Object.keys(state).forEach(function (key) {
            (state[key] || []).forEach(function (entry) {
              var person = {
                key: key, role: entry.role || 'spectator',
                authId: String(entry.authId || ''),
                uid: String(entry.uid || key),
                avatar: String(entry.avatar || ''),
                name: String(entry.name || (entry.role === 'spectator' ? 'Watcher' : 'Player')).slice(0, 40),
                joinedAt: Number(entry.joinedAt) || 0
              };
              people.push(person);
              if (person.role === 'spectator') spectators.push(person);
            });
          });
          spectators.sort(function (a, b) { return a.joinedAt - b.joinedAt || a.key.localeCompare(b.key); });
          people.sort(function (a, b) { return a.joinedAt - b.joinedAt || a.key.localeCompare(b.key); });
          var ownIndex = spectators.findIndex(function (entry) { return entry.key === presenceKey; });
          var limit = options.spectatorLimit == null ? 10 : Number(options.spectatorLimit);
          options.onPresence(spectators.length, options.spectator && ownIndex >= limit, people);
        });
      }
      nextChannel.subscribe(function (status) {
        if (status === 'SUBSCRIBED') {
          channelReady = true;
          banner('', false);
          /* flush anything typed while the channel was connecting */
          var queued = pendingBroadcasts.splice(0);
          queued.forEach(function (p) {
            try { channel.send({ type: 'broadcast', event: 'room', payload: p }); } catch (e) {}
          });
          nextChannel.track({
            role: options.spectator ? 'spectator' : (options.role || myRole),
            uid: options.uid || myUid || presenceKey,
            authId: options.authId || '',
            name: options.name || myName || 'Player',
            avatar: options.avatar || '',
            joinedAt: Date.now()
          }).catch(function () { banner('Room presence unavailable.', true); });
          if (reconnectTimer) { clearInterval(reconnectTimer); reconnectTimer = null; }
          return;
        }
        if ((status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && !reconnectTimer) {
          channelReady = false;
          reconnectUntil = Date.now() + 15000;
          banner('Reconnecting…', true);
          reconnectTimer = setInterval(function () {
            if (Date.now() > reconnectUntil) {
              clearInterval(reconnectTimer); reconnectTimer = null;
              banner('Connection lost — room is saved. Reopen to retry.', true);
              unsubscribe();
            } else attach();
          }, 5000);
        }
      });
    }
    attach();
  }
  function unsubscribe() {
    if (channel) { try { getClient() && getClient().removeChannel(channel); } catch (e) {} channel = null; }
    banner('', false);
    channelReady = false; pendingBroadcasts = [];
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (reconnectTimer) { clearInterval(reconnectTimer); reconnectTimer = null; }
    roomId = null;
    onEventCb = null;
  }
  function pollRoom(cb) {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(function () {
      if (!roomId) return;
      fetchRoom(roomId).then(function (r) {
        var handler = cb || onEventCb;
        if (handler) handler(r ? { type: 'snapshot', room: r } : { type: 'closed' });
      }).catch(function () { banner('Reconnecting…', true); });
    }, 5000);
  }
  function trackLobby(id, handle, p) {
    subscribe(id, function (ev) { handle.update(ev); }, {
      role: myRole,
      uid: p && p.uid || myUid,
      authId: p && p.id || '',
      avatar: p && p.avatar || '',
      name: p && p.name || myName,
      onPresence: function (count, overLimit, people) {
        if (handle.setPresence) handle.setPresence(people || []);
      }
    });
    pollRoom(function (ev) { handle.update(ev); });
  }
  function changePresenceRole(role, p) {
    myRole = role;
    if (!channel || !p) return;
    channel.track({
      role: role, uid: p.uid || myUid, authId: p.id || '',
      name: p.name || myName, avatar: p.avatar || '', joinedAt: Date.now()
    }).catch(function (error) {
      console.error('Room role update failed:', error);
      banner('Could not update your room role.', true);
    });
  }

  /* ---------- modal shell ---------- */
  function overlay(cls, html) {
    var m = document.createElement('div');
    m.className = 'ag-room-modal ' + (cls || '');
    m.innerHTML = '<div class="ag-room-box">' + html + '</div>';
    document.body.appendChild(m);
    requestAnimationFrame(function () { m.classList.add('ag-room-open'); });
    var handle = { node: m, close: null, onClose: null };
    function close() {
      if (m.dataset.closed === 'true') return;
      m.dataset.closed = 'true';
      if (typeof handle.onClose === 'function') handle.onClose();
      m.classList.remove('ag-room-open');
      setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 220);
    }
    handle.close = close;
    m.addEventListener('click', function (e) {
      if (e.target === m && cls !== 'ag-room-lobby') close();
    });
    return handle;
  }
  function player() {
    try { return (window.AnimeGames && window.AnimeGames.readPlayer()) || null; } catch (e) { return null; }
  }
  function games() {
    try { return (window.AnimeGames && (window.AnimeGames.roomGames || window.AnimeGames.games)) || []; } catch (e) { return []; }
  }
  /* ---------- tournament order, player count & auto-spectator helpers ---------- */
  var TWO_PLAYER_ONLY = {
    relic: 1, tug: 1, kunai: 1, ttt: 1, quote: 1,
    relicdash: 1, auraseal: 1, stampede: 1, tripleseal: 1,
    barrierclash: 1, quadseal: 1
  };
  function roomGameKeys(room) {
    var keys = (room && room.game_keys && room.game_keys.length ? room.game_keys : [room && room.game_key]).filter(Boolean);
    return keys.length ? keys : ['card'];
  }
  function roomIsTwoPlayerOnly(room) {
    var keys = roomGameKeys(room);
    var apiMap = (window.AnimeGames && window.AnimeGames.twoPlayerGames) || {};
    return keys.every(function (key) { return !!(TWO_PLAYER_ONLY[key] || apiMap[key]); });
  }
  function roomPlayerCap(room) {
    return Math.max(2, Math.min(8, Number(room && room.player_count) || 2));
  }
  function autoTournamentGames(roomId, count) {
    var list = games().slice();
    if (!list.length) return ['card'];
    var seed = 0;
    String(roomId || '').split('').forEach(function (ch) { seed = (seed * 31 + ch.charCodeAt(0)) >>> 0; });
    var start = seed % list.length;
    var out = [];
    for (var i = 0; i < count; i++) out.push(list[(start + i) % list.length].key);
    return out;
  }
  /* Without the tournament migration, Supabase rejects the new values. The
     host plan is therefore also mirrored in localStorage + broadcast so
     every peer keeps the same ordered plan instead of falling back to the
     database defaults on the next 5s snapshot poll. */
  function planKey(id) { return 'ag_room_plan_v1_' + id; }
  function savePlan(room) {
    if (!room || !room.id) return;
    try {
      localStorage.setItem(planKey(room.id), JSON.stringify({
        room_mode: room.room_mode || 'single',
        series_size: Number(room.series_size) || 3,
        game_keys: roomGameKeys(room),
        game_key: room.game_key || roomGameKeys(room)[0],
        tournament_auto: room.tournament_auto !== false,
        player_count: roomPlayerCap(room)
      }));
    } catch (e) {}
  }
  function readPlan(id) {
    try { return JSON.parse(localStorage.getItem(planKey(id)) || 'null'); } catch (e) { return null; }
  }
  function applyPlan(room, plan) {
    if (!room || !plan) return room;
    room.room_mode = plan.room_mode || room.room_mode || 'single';
    room.series_size = Number(plan.series_size) || room.series_size || 3;
    if (Array.isArray(plan.game_keys) && plan.game_keys.length) room.game_keys = plan.game_keys.slice();
    room.game_key = plan.game_key || room.game_key || roomGameKeys(room)[0];
    room.tournament_auto = plan.tournament_auto !== false;
    room.player_count = Math.max(2, Math.min(8, Number(plan.player_count) || 2));
    return room;
  }
  function requirePlayer(done) {
    var api = window.AnimeGames;
    if (api && typeof api.ensurePlayer === 'function') {
      api.ensurePlayer(function (p) {
        if (p && /^\d{4}$/.test(String(p.uid || ''))) {
          requireRoomAuth(function () { done(p); });
          return;
        }
        ovToast('A 4-digit Player UID is required for online rooms. Set one in Player Settings first.');
      });
      return;
    }
    var p = player();
    if (p && /^\d{4}$/.test(String(p.uid || ''))) requireRoomAuth(function () { done(p); });
    else ovToast('Player setup is unavailable. Reload the games page and try again.');
  }
  function av(p) {
    if (p && String(p.avatar || '').indexOf('preset:') === 0) {
      var presetList = {};
      try { presetList = typeof AVATAR_PRESETS !== 'undefined' ? AVATAR_PRESETS : (window.AVATAR_PRESETS || {}); } catch (e) {}
      var preset = presetList[String(p.avatar).slice(7)];
      if (preset && preset.svg) {
        return '<span class="ag-room-ava ag-room-ava--preset" style="background:' +
          esc(preset.bg || '#222') + '">' + preset.svg + '</span>';
      }
    } else if (p && p.avatar) return '<img class="ag-room-ava" src="' + esc(p.avatar) + '" alt="">';
    return '<span class="ag-room-ava ag-room-ava--none">' + esc(((p && p.name) || '?').charAt(0).toUpperCase()) + '</span>';
  }

  /* ---------- online entry modal ---------- */
  function openOnline(lanMode) {
    var ov = overlay('ag-room-online',
      '<div class="ag-room-title">' + (lanMode ? 'PLAY IN LAN WIFI' : 'PLAY ONLINE') + '</div>' +
      (lanMode ? '<p class="ag-room-note">Use Make a Room on the host, then Join in a Room on the other device. Both devices must share Wi-Fi and have Internet access for the room service.</p>' : '') +
      '<div class="ag-room-options">' +
        '<button class="ag-room-opt" id="agRoomMake"><b>Make a Room</b><span>Host a private or public game</span></button>' +
        '<button class="ag-room-opt" id="agRoomJoin"><b>Join in a Room</b><span>Enter a 4-digit Room ID</span></button>' +
        '<button class="ag-room-opt" id="agRoomWatch"><b>Watch Party</b><span>Spectate public matches</span></button>' +
      '</div>'
    );
    ov.node.querySelector('#agRoomMake').onclick = function () { ov.close(); makeRoom(); };
    ov.node.querySelector('#agRoomJoin').onclick = function () { ov.close(); joinRoom(); };
    ov.node.querySelector('#agRoomWatch').onclick = function () { ov.close(); watchParty(); };
  }

  /* ---------- host lobby ---------- */
  function makeRoom() {
    requirePlayer(function (p) {
      showCreateRoom(p);
    });
  }
  function lanRoom() { openOnline(true); }
  function readHostPrefs() {
    try { return JSON.parse(localStorage.getItem(HOST_PREFS_KEY) || '{}') || {}; }
    catch (error) { console.error('Saved room settings could not be read:', error); return {}; }
  }
  function showCreateRoom(p) {
    var remembered = readHostPrefs();
    var defaultRoomName = String(p.name || 'Player').slice(0, 32) + "'s Room";
    var ov = overlay('ag-room-create',
      '<div class="ag-room-title">CREATE A ROOM</div>' +
      '<label class="ag-room-label">Room ID<input class="ag-room-input" id="agCreateRoomId" inputmode="numeric" maxlength="4" value="' + esc(p.uid || '') + '"></label>' +
      '<label class="ag-room-label">Room Name<input class="ag-room-input" id="agCreateRoomName" maxlength="40" value="' + esc(remembered.room_name || defaultRoomName) + '"></label>' +
      '<label class="ag-room-label">Room Pass (optional)<input class="ag-room-input" id="agCreateRoomPass" type="password" maxlength="64" autocomplete="new-password" placeholder="Leave blank for an open room"></label>' +
      '<label class="ag-room-check"><input type="checkbox" id="agCreateRoomSpectators"' + (remembered.spectators_enabled === false ? '' : ' checked') + '> Allow Spectators</label>' +
      '<label class="ag-room-check"><input type="checkbox" id="agCreateRoomApproval"' + (remembered.approval_required ? ' checked' : '') + '> Require Host approval to join</label>' +
      '<label class="ag-room-check"><input type="checkbox" id="agCreateRoomRemember"> Remember setting <small>(password is never saved)</small></label>' +
      '<div class="ag-room-error" id="agCreateRoomError" aria-live="polite"></div>' +
      '<div class="ag-room-actions"><button class="ag-room-go" id="agCreateRoomSubmit">Make Room</button>' +
        '<button class="ag-room-close" id="agCreateRoomCancel">Cancel</button></div>'
    );
    ov.node.querySelector('#agCreateRoomId').addEventListener('input', function () {
      this.value = this.value.replace(/\D/g, '').slice(0, 4);
    });
    ov.node.querySelector('#agCreateRoomCancel').onclick = ov.close;
    ov.node.querySelector('#agCreateRoomSubmit').onclick = function () {
      var id = String(ov.node.querySelector('#agCreateRoomId').value || '').trim();
      var name = String(ov.node.querySelector('#agCreateRoomName').value || '').trim().slice(0, 40);
      var password = String(ov.node.querySelector('#agCreateRoomPass').value || '');
      var allowSpectators = ov.node.querySelector('#agCreateRoomSpectators').checked;
      var approvalRequired = ov.node.querySelector('#agCreateRoomApproval').checked;
      var remember = ov.node.querySelector('#agCreateRoomRemember').checked;
      var error = ov.node.querySelector('#agCreateRoomError');
      if (!/^\d{4}$/.test(id)) { error.textContent = 'Room ID must be exactly 4 digits.'; return; }
      if (!name) { error.textContent = 'Enter a Room Name.'; return; }
      error.textContent = 'Checking Room ID…';
      fetchRoom(id).then(function (existing) {
        if (existing && existing.status !== 'closed' && !isStale(existing)) {
          throw new Error('That Room ID is already in use by an active room.');
        }
        error.textContent = 'Creating room…';
        var passwordWork = password ? makeSalt().then(function (salt) {
          return hashPassword(password, salt).then(function (hash) {
            return { password_hash: hash, password_salt: salt };
          });
        }) : Promise.resolve({ password_hash: null, password_salt: null });
        return passwordWork.then(function (passwordData) {
          return createRoom(id, p, {
            room_name: name,
            password_hash: passwordData.password_hash,
            password_salt: passwordData.password_salt,
            spectators_enabled: allowSpectators,
            approval_required: approvalRequired
          });
        });
      }).then(function () {
        if (remember) {
          try {
            localStorage.setItem(HOST_PREFS_KEY, JSON.stringify({
              room_name: name,
              spectators_enabled: allowSpectators,
              approval_required: approvalRequired
            }));
          } catch (cause) {
            console.error('Room settings could not be remembered:', cause);
            ovToast('Room created, but settings could not be saved on this device.');
          }
        }
        ov.close();
      }).catch(function (cause) {
        error.textContent = friendlyError(cause && cause.message || cause) || 'Could not create the room.';
      });
    };
  }
  function createRoom(id, p, options) {
    options = options || {};
    var row = {
      id: id, privacy: 'Public', status: 'waiting',
      host_uid: String(p.uid), host_name: p.name, host_avatar: p.avatar || '',
      room_name: options.room_name || (p.name + "'s Room"),
      guest_uid: '', guest_name: '', guest_avatar: '',
      game_key: (games()[0] || {}).key || 'card',
      room_mode: 'single', game_keys: [(games()[0] || {}).key || 'card'], series_size: 3,
      password_hash: options.password_hash || null, password_salt: options.password_salt || null,
      spectators_enabled: options.spectators_enabled !== false, spectator_limit: options.spectators_enabled === false ? 0 : 10,
      approval_required: !!options.approval_required,
      reactions_enabled: true, inactivity_minutes: 8,
      player_count: 2, tournament_auto: true,
      host_ready: false, guest_ready: false, _exists: false
    };
    myUid = String(p.uid); myName = p.name; myRole = 'host';
    saveRoom(row).then(function () {
      logActivity({
        action: 'room_created', room_id: id,
        host_uid: id, host_name: p.name, game_key: row.game_key
      });
      var ov = lobby(row, p);
      trackLobby(id, ov, p);
      banner('', false);
      return true;
    }).catch(function (error) {
      var detail = (error && error.message) ? String(error.message).slice(0, 240) : '';
      ovToast(detail ? ('Could not create the room — ' + detail) : 'Could not create the room. Check your connection and try again.');
      console.error('Room creation failed:', error);
      throw error;
    });
  }

  function lobby(initial, me) {
    var row = Object.assign({}, initial);
    var ov = overlay('ag-room-lobby', '<div id="agLobbyBody"></div>');
    var counting = false;
    var presencePeople = [], lastLobbyChat = 0;
    var pendingRequestTimer = null, seenJoinRequests = {};
    chatLog = [];
    ov.onClose = function () {
      if (pendingRequestTimer) clearInterval(pendingRequestTimer);
      if (renderRetry) { clearTimeout(renderRetry); renderRetry = null; }
    };
    function options(list, sel) {
      return list.map(function (g) {
        return '<option value="' + esc(g.key) + '"' + (g.key === sel ? ' selected' : '') + '>' + esc(g.title) + '</option>';
      }).join('');
    }
    function gameTitle(key) {
      var game = games().find(function (g) { return g.key === key; });
      return game ? game.title : key;
    }
    /* ---------- themed game picker (logo + game name, neon dark) ---------- */
    function gameByKey(key) {
      return games().find(function (g) { return g.key === key; }) || null;
    }
    function gameLogo(g, cls) {
      return '<span class="ag-gp-logo ' + (cls || '') + '" aria-hidden="true">' + ((g && (g.svg || '')) || '') + '</span>';
    }
    function ensurePickerDocClose() {
      if (window.__agGpDocClose) return;
      window.__agGpDocClose = true;
      document.addEventListener('click', function () {
        Array.prototype.forEach.call(document.querySelectorAll('.ag-gp.is-open'), function (el) {
          el.classList.remove('is-open');
          var p = el.querySelector('.ag-gp-pop'); if (p) p.hidden = true;
          var b = el.querySelector('.ag-gp-btn'); if (b) b.setAttribute('aria-expanded', 'false');
        });
      });
    }
    function gamePickerHtml(attrs, selectedKey) {
      ensurePickerDocClose();
      var list = games();
      var cur = gameByKey(selectedKey) || list[0] || { key: selectedKey || 'card', title: 'Game' };
      var disabled = /data-disabled="1"/.test(attrs || '');
      return '<div class="ag-gp' + (disabled ? ' is-disabled' : '') + '" ' + (attrs || '') +
          ' data-value="' + esc(cur.key) + '" data-title="' + esc(cur.title) + '">' +
        '<button type="button" class="ag-gp-btn" aria-haspopup="listbox" aria-expanded="false"' + (disabled ? ' disabled' : '') + '>' +
          gameLogo(cur) +
          '<span class="ag-gp-name">' + esc(cur.title) + '</span>' +
          '<span class="ag-gp-caret">▾</span>' +
        '</button>' +
        '<div class="ag-gp-pop" role="listbox" hidden>' +
          '<div class="ag-gp-pop-head">PICK A GAME</div>' +
          list.map(function (g) {
            return '<button type="button" class="ag-gp-opt' + (g.key === cur.key ? ' on' : '') + '" data-key="' + esc(g.key) + '" role="option">' +
              gameLogo(g) +
              '<span class="ag-gp-txt"><b>' + esc(g.title) + '</b><small>' + esc(g.tag || '') + '</small></span>' +
              '<span class="ag-gp-tick">✓</span>' +
            '</button>';
          }).join('') +
        '</div>' +
      '</div>';
    }
    function pickerValue(el) {
      return el ? String(el.getAttribute('data-value') || '') : '';
    }
    function bindGamePicker(el, onChange) {
      if (!el) return;
      ensurePickerDocClose();
      var btn = el.querySelector('.ag-gp-btn');
      var pop = el.querySelector('.ag-gp-pop');
      if (!btn || !pop) return;
      btn.onclick = function (e) {
        e.preventDefault(); e.stopPropagation();
        if (el.classList.contains('is-disabled')) return;
        Array.prototype.forEach.call(document.querySelectorAll('.ag-gp.is-open'), function (o) {
          if (o === el) return;
          o.classList.remove('is-open');
          var p = o.querySelector('.ag-gp-pop'); if (p) p.hidden = true;
          var b = o.querySelector('.ag-gp-btn'); if (b) b.setAttribute('aria-expanded', 'false');
        });
        var open = pop.hidden;
        pop.hidden = !open;
        el.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      Array.prototype.forEach.call(el.querySelectorAll('.ag-gp-opt'), function (opt) {
        opt.onclick = function (e) {
          e.preventDefault(); e.stopPropagation();
          var key = opt.getAttribute('data-key');
          var g = gameByKey(key);
          el.setAttribute('data-value', key);
          el.setAttribute('data-title', g ? g.title : key);
          var nameEl = el.querySelector('.ag-gp-name'); if (nameEl) nameEl.textContent = g ? g.title : key;
          var logoEl = el.querySelector('.ag-gp-btn .ag-gp-logo'); if (logoEl && g) logoEl.innerHTML = g.svg || '';
          Array.prototype.forEach.call(el.querySelectorAll('.ag-gp-opt'), function (o) { o.classList.toggle('on', o === opt); });
          pop.hidden = true; el.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false');
          if (typeof onChange === 'function') onChange(key);
        };
      });
    }
    function orderReadout() {
      var keys = roomGameKeys(row);
      var mode = row.room_mode || 'single';
      var auto = row.tournament_auto !== false;
      var html = '<div class="ag-room-mode-readout ag-room-order-readout">';
      if (mode === 'tournament') {
        html += '<b>Tournament \u00b7 Best of ' + esc(String(row.series_size || keys.length || 3)) + '</b>' +
          '<span class="ag-room-order-mode">' + (auto ? 'Auto-selected order' : 'Host-ordered pick') + '</span>';
      } else if (mode === 'series') {
        html += '<b>Series \u00b7 ' + esc(String(row.series_size || keys.length || 3)) + ' games</b>';
      } else {
        html += '<b>Single game</b> \u00b7 ' + esc(gameTitle(row.game_key || keys[0]));
      }
      if (mode !== 'single') {
        html += '<ol class="ag-room-order-list">' + keys.map(function (key, i) {
          return '<li><span>Game ' + (i + 1) + '</span> ' + esc(gameTitle(key)) + '</li>';
        }).join('') + '</ol>';
      }
      html += '<div class="ag-room-player-count-note">Players: ' + esc(String(roomPlayerCap(row))) +
        (roomIsTwoPlayerOnly(row)
          ? ' \u2014 2-player-only game: players 3+ automatically become Spectators'
          : ' \u2014 extra players become Spectators') + '</div></div>';
      return html;
    }
    function gameModeMarkup(isHost) {
      if (!isHost) return orderReadout();
      var mode = row.room_mode || 'single';
      var keys = roomGameKeys(row);
      var size = mode === 'tournament'
        ? ([3, 5, 7, 9].indexOf(Number(row.series_size)) !== -1 ? Number(row.series_size) : 3)
        : (Number(row.series_size) === 5 ? 5 : 3);
      var modeSelect = '<label class="ag-room-label">Room mode<select id="agRoomMode">' +
        '<option value="single"' + (mode === 'single' ? ' selected' : '') + '>Single game</option>' +
        '<option value="series"' + (mode === 'series' ? ' selected' : '') + '>Multi-game series</option>' +
        '<option value="tournament"' + (mode === 'tournament' ? ' selected' : '') + '>Points tournament</option>' +
      '</select></label>';
      var playerCount = roomPlayerCap(row);
      var html = modeSelect +
        '<label class="ag-room-label">Players (Host setting)<select id="agRoomPlayerCount">' +
          [2, 3, 4, 5, 6, 7, 8].map(function (n) {
            return '<option value="' + n + '"' + (n === playerCount ? ' selected' : '') + '>' + n + ' players</option>';
          }).join('') +
        '</select></label>' +
        '<div class="ag-room-mode-readout ag-room-cap-note">' +
          (roomIsTwoPlayerOnly(row)
            ? '2-player-only game: players 3+ are automatically moved to Spectators.'
            : 'Extra players beyond the player count join as Spectators.') +
        '</div>';
      if (mode === 'single') {
        return html + '<div class="ag-room-label">Next game' + gamePickerHtml('id="agRoomGame"', row.game_key) + '</div>';
      }
      if (mode === 'series') {
        return html +
          '<label class="ag-room-label">Games in series<select id="agRoomSeriesSize">' +
            '<option value="3"' + (Number(row.series_size) === 3 ? ' selected' : '') + '>3 games</option>' +
            '<option value="5"' + (Number(row.series_size) === 5 ? ' selected' : '') + '>5 games</option>' +
          '</select></label>' +
          '<div class="ag-room-mode-readout">Select exactly ' + esc(String(size)) + ' games; they play in listed order.</div>' +
          '<div class="ag-room-game-picks">' + games().map(function (g) {
            return '<label class="ag-room-game-pick"><input type="checkbox" data-room-game="' + esc(g.key) + '"' +
              (keys.indexOf(g.key) !== -1 ? ' checked' : '') + '>' +
              gameLogo(g) + '<span class="ag-gp-pick-name">' + esc(g.title) + '</span></label>';
          }).join('') + '</div>';
      }
      var auto = row.tournament_auto !== false;
      var slotHtml = '';
      for (var slot = 0; slot < size; slot++) {
        var selected = keys[slot] || ((games()[slot % Math.max(1, games().length)] || {}).key || '');
        slotHtml += '<div class="ag-room-label">Game ' + (slot + 1) +
          gamePickerHtml('data-room-slot="' + slot + '"' + (auto ? ' data-disabled="1"' : ''), selected) + '</div>';
      }
      return html +
        '<label class="ag-room-label">Tournament length<select id="agRoomSeriesSize">' +
          [3, 5, 7, 9].map(function (n) {
            return '<option value="' + n + '"' + (Number(row.series_size) === n ? ' selected' : '') + '>Best of ' + n + '</option>';
          }).join('') +
        '</select></label>' +
        '<label class="ag-room-check ag-room-auto-check"><input type="checkbox" id="agRoomTournamentAuto"' + (auto ? ' checked' : '') +
          '> Auto-select games <small>(uncheck to pick the Game 1\u2013' + size + ' order yourself)</small></label>' +
        '<div class="ag-room-order-picks" data-auto="' + (auto ? '1' : '0') + '">' + slotHtml + '</div>' +
        '<div class="ag-room-mode-readout">' +
          (auto ? 'Auto-select fills the ' + size + ' tournament slots for you.' : 'Host-ordered pick: choose each game in order.') +
          ' Players and spectators view the order read-only.</div>';
    }
    function showJoinRequest(request) {
        var notice = overlay('ag-room-join-notice',
          '<div class="ag-room-title">ROOM JOIN REQUEST</div>' +
          '<div class="ag-room-request-person">' + av({ name: request.requester_name, avatar: request.requester_avatar }) +
            '<span><b>' + esc(request.requester_name || 'Player') + '</b> Wanna join in your room' +
            ' <small>as ' + (request.requested_role === 'spectator' ? 'Spectator' : 'Gamer') + '</small></span></div>' +
          '<div class="ag-room-error" id="agRoomRequestActionError" aria-live="polite"></div>' +
          '<div class="ag-room-actions"><button class="ag-room-go" id="agRoomRequestAccept">Accept</button>' +
            '<button class="ag-room-close" id="agRoomRequestDecline">Decline</button></div>'
        );
        function resolve(accept) {
          var error = notice.node.querySelector('#agRoomRequestActionError');
          error.textContent = accept ? 'Accepting…' : 'Declining…';
          Array.prototype.forEach.call(notice.node.querySelectorAll('button'), function (button) { button.disabled = true; });
          resolveGameRoomEntry(request.id, accept).then(function () {
            if (!accept) { notice.close(); return null; }
            return fetchRoom(row.id);
          }).then(function (updated) {
            if (!updated) return;
            row = Object.assign(row, updated);
            var modPlan = readPlan(row.id);
            if (modPlan) applyPlan(row, modPlan);
            render();
            broadcast({ type: 'state', room: publicRoom(row) });
            notice.close();
          }).catch(function (cause) {
            error.textContent = friendlyError(cause && cause.message || cause) || 'Could not process this request.';
            Array.prototype.forEach.call(notice.node.querySelectorAll('button'), function (button) { button.disabled = false; });
          });
        }
        notice.node.querySelector('#agRoomRequestAccept').onclick = function () { resolve(true); };
        notice.node.querySelector('#agRoomRequestDecline').onclick = function () { resolve(false); };
    }
    function checkJoinRequests() {
        if (myRole !== 'host' || !ov.node.isConnected) return;
        apiFetch('game_room_requests?select=id,requester_name,requester_avatar,requested_role&room_id=eq.' +
          encodeURIComponent(row.id) + '&status=eq.pending&order=created_at.asc&limit=5', { headers: h() })
          .then(function (response) {
            if (!response.ok) return response.text().then(function (text) { throw new Error(text || 'Could not load join requests.'); });
            return response.json();
          }).then(function (requests) {
            (requests || []).forEach(function (request) {
              if (seenJoinRequests[request.id]) return;
              seenJoinRequests[request.id] = true;
              showJoinRequest(request);
            });
          }).catch(function (error) { console.error('Room join requests could not be loaded:', error); });
    }
    /* a host dropdown (Room mode, Next game, Players…) is a native option
       popup. The 5-second room poll must not rebuild the lobby while it is
       open, or the popup closes before the host can pick. Hold the render
       until the select loses focus, then paint the newest room state. */
    var renderRetry = null;
    function selectPopupOpen() {
      var active = document.activeElement;
      if (active && active.tagName === 'SELECT' && ov.node.contains(active)) return true;
      /* themed game picker open: hold the poll so the list stays open */
      if (ov.node.querySelector && ov.node.querySelector('.ag-gp.is-open')) return true;
      return false;
    }
    function scheduleRender() {
      if (selectPopupOpen()) {
        if (!renderRetry) renderRetry = setTimeout(function () { renderRetry = null; scheduleRender(); }, 350);
        return;
      }
      render();
    }
    function render() {
      var isHost = myRole === 'host';
      /* polling re-renders the lobby often - keep the chat draft, focus and
         the visible messages so typing is never wiped and chat stays put */
      var oldInput = ov.node.querySelector('#agRoomChatInput');
      var typed = oldInput ? oldInput.value : '';
      var wasFocused = !!oldInput && document.activeElement === oldInput;
      var oldChat = ov.node.querySelector('#agWatchChat');
      var chatHtml = oldChat ? oldChat.innerHTML : '';
      var second = row.guest_name
        ? av({ name: row.guest_name, avatar: row.guest_avatar }) + '<span>' + esc(row.guest_name) + '</span>'
        : '<span class="ag-room-wait">Waiting for second player…</span>';
      var hostReadyLabel = row.host_ready ? 'Ready' : 'Not Ready';
      var guestReadyLabel = row.guest_ready ? 'Ready' : 'Not Ready';
      ov.node.querySelector('#agLobbyBody').innerHTML =
        '<div class="ag-room-title">ROOM LOBBY · ' + esc(row.room_name || row.host_name || '') + '</div>' +
        (isHost ? '<button class="ag-room-settings-btn" id="agRoomSettings">Settings</button>' : '') +
        '<div class="ag-room-id-row"><span class="ag-room-id" id="agRoomId">' + esc(row.id) + '</span>' +
          '<button class="ag-room-copy" id="agRoomCopy">Copy</button></div>' +
        '<div class="ag-room-error" id="agRoomCopyErr" aria-live="polite"></div>' +
        '<div class="ag-room-privacy">Privacy: ' +
          '<button class="ag-room-toggle' + (row.privacy === 'Public' ? ' on' : '') + '" data-priv="Public"' + (isHost ? '' : ' disabled') + '>Public</button>' +
          '<button class="ag-room-toggle' + (row.privacy === 'Private' ? ' on' : '') + '" data-priv="Private"' + (isHost ? '' : ' disabled') + '>Private</button>' +
        '</div>' +
        '<div class="ag-room-player"><b>Admin / Host</b>' + av({ name: row.host_name, avatar: row.host_avatar }) + '<span>' + esc(row.host_name) + '</span></div>' +
        '<div class="ag-room-player"><b>Second Player</b>' + second + '</div>' +
        gameModeMarkup(isHost) +
        '<div class="ag-room-presence-list"><b>In this room</b><div id="agRoomPresence">' + presenceMarkup() + '</div></div>' +
        '<div class="ag-room-ready-note">2 ready states required to start: Host + at least one other player.</div>' +
        '<div class="ag-room-ready">' +
          '<button class="ag-room-ready-btn' + (row.host_ready ? ' on' : '') + '" id="agRoomHostReady"' + (myUid === row.host_uid ? '' : ' disabled') + ' aria-pressed="' + row.host_ready + '">' + esc(row.host_name || 'Host') + ': ' + hostReadyLabel + '</button>' +
          '<button class="ag-room-ready-btn' + (row.guest_ready ? ' on' : '') + '" id="agRoomGuestReady"' + (myUid === row.guest_uid ? '' : ' disabled') + ' aria-pressed="' + row.guest_ready + '">' + esc(row.guest_name || 'Player 2') + ': ' + guestReadyLabel + '</button>' +
        '</div>' +
        '<button class="ag-room-reminder" id="agRoomReminder">Start/Ready Reminder</button>' +
        '<div class="ag-room-error" id="agRoomControlErr" aria-live="polite"></div>' +
        '<div class="ag-room-count" id="agRoomCount"></div>' +
        '<div class="ag-room-chat" id="agWatchChat"></div>' +
        (row.chat_paused ? '<div class="ag-room-chat-paused">Chat is paused by the host.</div>' : '') +
        '<div class="ag-room-chat-compose"><input id="agRoomChatInput" maxlength="60" placeholder="Chat with players and spectators…"' +
          (row.chat_paused && !isHost ? ' disabled' : '') + '>' +
          '<button class="ag-room-send" id="agRoomChatSend"' + (row.chat_paused && !isHost ? ' disabled' : '') + '>Send</button></div>' +
        '<div class="ag-room-win-box"><b>Room wins</b><div>' +
          '<span>' + av({ name: row.host_name, avatar: row.host_avatar }) + esc(row.host_name || 'Host') + ' - ' + (Number(row.host_wins) || 0) + '</span>' +
          '<span>' + av({ name: row.guest_name || 'Player 2', avatar: row.guest_avatar }) + esc(row.guest_name || 'Player 2') + ' - ' + (Number(row.guest_wins) || 0) + '</span>' +
        '</div></div>' +
        '<div class="ag-room-actions"><button class="ag-room-close" id="agRoomExit">Exit room</button></div>';
      var chatBox = ov.node.querySelector('#agWatchChat');
      if (chatBox && chatHtml) chatBox.innerHTML = chatHtml;
      var chatInput = ov.node.querySelector('#agRoomChatInput');
      if (chatInput) {
        chatInput.value = typed;
        if (wasFocused) {
          try { chatInput.focus(); chatInput.setSelectionRange(typed.length, typed.length); } catch (e) {}
        }
      }
      var settingsButton = ov.node.querySelector('#agRoomSettings');
      if (settingsButton) settingsButton.onclick = function () { showRoomSettings(row, render); };
      bindPresenceActions();
      ov.node.querySelector('#agRoomCopy').onclick = function () {
        var button = this;
        var copied = function () {
          button.textContent = 'Copied!';
          setTimeout(function () { if (button.isConnected) button.textContent = 'Copy'; }, 1400);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(row.id).then(copied).catch(function () {
            ov.node.querySelector('#agRoomCopyErr').textContent = 'Copy failed — select the Room ID to copy it.';
          });
        } else {
          ov.node.querySelector('#agRoomCopyErr').textContent = 'Copy is unavailable — select the Room ID to copy it.';
        }
      };
      Array.prototype.forEach.call(ov.node.querySelectorAll('[data-priv]'), function (b) {
        b.onclick = function () {
          if (!isHost) return;
          row.privacy = b.getAttribute('data-priv');
          updateRoom(row.id, { privacy: row.privacy }).catch(function (error) {
            ovToast('Could not update room privacy.');
            console.error('Room privacy update failed:', error);
          });
          broadcast({ type: 'state', room: slim(row) }); render();
        };
      });
      var sel = ov.node.querySelector('#agRoomGame');
      if (sel) bindGamePicker(sel, function (val) {
        if (!val) return;
        row.game_key = val;
        row.game_keys = [row.game_key];
        persistLobby({ game_key: row.game_key, game_keys: row.game_keys });
        broadcast({ type: 'state', room: publicRoom(row) });
      });
      var mode = ov.node.querySelector('#agRoomMode');
      if (mode) mode.onchange = function () {
        row.room_mode = mode.value;
        if (row.room_mode === 'single') {
          row.game_keys = [row.game_key || (games()[0] || {}).key || 'card'];
        } else if (row.room_mode === 'series') {
          row.series_size = Number(row.series_size) === 5 ? 5 : 3;
          row.game_keys = games().slice(0, row.series_size).map(function (g) { return g.key; });
          row.game_key = row.game_keys[0];
        } else {
          if ([3, 5, 7, 9].indexOf(Number(row.series_size)) === -1) row.series_size = 3;
          row.tournament_auto = true;
          row.game_keys = autoTournamentGames(row.id, row.series_size);
          row.game_key = row.game_keys[0];
        }
        stopCountdown();
        broadcast({ type: 'countdown_stop' });
        persistLobby({
          room_mode: row.room_mode, series_size: row.series_size,
          game_keys: row.game_keys, game_key: row.game_key,
          tournament_auto: row.tournament_auto
        });
        broadcast({ type: 'state', room: publicRoom(row) });
        render();
      };
      var playerCountSel = ov.node.querySelector('#agRoomPlayerCount');
      if (playerCountSel) playerCountSel.onchange = function () {
        row.player_count = Math.max(2, Math.min(8, Number(playerCountSel.value) || 2));
        persistLobby({ player_count: row.player_count });
        broadcast({ type: 'state', room: publicRoom(row) });
        render();
      };
      var seriesSize = ov.node.querySelector('#agRoomSeriesSize');
      if (seriesSize) seriesSize.onchange = function () {
        var n = Number(seriesSize.value) || 3;
        if (row.room_mode === 'tournament') {
          row.series_size = [3, 5, 7, 9].indexOf(n) !== -1 ? n : 3;
          if (row.tournament_auto !== false) {
            row.game_keys = autoTournamentGames(row.id, row.series_size);
          } else {
            var cur = roomGameKeys(row), next = [];
            for (var i = 0; i < row.series_size; i++) {
              next.push(cur[i] || ((games()[i % Math.max(1, games().length)] || {}).key || 'card'));
            }
            row.game_keys = next;
          }
        } else {
          row.series_size = n === 5 ? 5 : 3;
          row.game_keys = games().slice(0, row.series_size).map(function (g) { return g.key; });
        }
        row.game_key = row.game_keys[0] || row.game_key;
        stopCountdown();
        broadcast({ type: 'countdown_stop' });
        persistLobby({ series_size: row.series_size, game_keys: row.game_keys, game_key: row.game_key });
        broadcast({ type: 'state', room: publicRoom(row) });
        render();
      };
      var autoBox = ov.node.querySelector('#agRoomTournamentAuto');
      if (autoBox) autoBox.onchange = function () {
        row.tournament_auto = autoBox.checked;
        var sizeNow = Number(row.series_size) || 3;
        var cur = roomGameKeys(row), next = [];
        if (row.tournament_auto) {
          next = autoTournamentGames(row.id, sizeNow);
        } else {
          for (var i = 0; i < sizeNow; i++) {
            next.push(cur[i] || ((games()[i % Math.max(1, games().length)] || {}).key || 'card'));
          }
        }
        row.game_keys = next;
        row.game_key = row.game_keys[0] || row.game_key;
        stopCountdown();
        broadcast({ type: 'countdown_stop' });
        persistLobby({ tournament_auto: row.tournament_auto, game_keys: row.game_keys, game_key: row.game_key });
        broadcast({ type: 'state', room: publicRoom(row) });
        render();
      };
      Array.prototype.forEach.call(ov.node.querySelectorAll('[data-room-slot]'), function (slotEl) {
        bindGamePicker(slotEl, function () {
          var picks = Array.prototype.map.call(ov.node.querySelectorAll('[data-room-slot]'), function (el) { return pickerValue(el); });
          row.tournament_auto = false;
          row.game_keys = picks;
          row.game_key = picks[0] || row.game_key;
          stopCountdown();
          broadcast({ type: 'countdown_stop' });
          persistLobby({ tournament_auto: false, game_keys: picks, game_key: row.game_key });
          broadcast({ type: 'state', room: publicRoom(row) });
          render();
        });
      });
      Array.prototype.forEach.call(ov.node.querySelectorAll('[data-room-game]'), function (checkbox) {
        checkbox.onchange = function () {
          var selected = Array.prototype.map.call(ov.node.querySelectorAll('[data-room-game]:checked'), function (input) {
            return input.getAttribute('data-room-game');
          });
          if (!selected.length) {
            checkbox.checked = true;
            ov.node.querySelector('#agRoomControlErr').textContent = 'Keep at least one game selected.';
            return;
          }
          var maxGames = row.room_mode === 'series' ? Number(row.series_size) : 5;
          if (selected.length > maxGames) {
            checkbox.checked = false;
            ov.node.querySelector('#agRoomControlErr').textContent = 'Choose no more than ' + maxGames + ' games.';
            return;
          }
          row.game_keys = selected;
          row.game_key = selected[0] || row.game_key;
          persistLobby({ game_keys: row.game_keys, game_key: row.game_key });
          broadcast({ type: 'state', room: publicRoom(row) });
          ov.node.querySelector('#agRoomControlErr').textContent =
            row.room_mode === 'series' && selected.length !== maxGames
              ? 'Choose exactly ' + maxGames + ' games before starting.'
              : selected.length < 2 ? 'Choose at least 2 games before starting.' : '';
        };
      });
      function persistLobby(patch) {
        savePlan(row);
        updateRoom(row.id, patch).catch(function (error) {
          /* keep the host plan locally + over broadcast when the database
             has not received the tournament migration yet */
          console.warn('Room settings saved locally only:', error);
        });
      }
      function ready(which) {
        if (which === 'host_ready' && !row.guest_uid) {
          ov.node.querySelector('#agRoomControlErr').textContent = 'Waiting for the second player to join.';
          return;
        }
        var keyCount = roomGameKeys(row).length;
        if (which === 'host_ready' && row.room_mode === 'series' && keyCount !== Number(row.series_size)) {
          ov.node.querySelector('#agRoomControlErr').textContent = 'Choose exactly ' + row.series_size + ' games before starting.';
          return;
        }
        if (which === 'host_ready' && row.room_mode === 'tournament') {
          if ([3, 5, 7, 9].indexOf(Number(row.series_size)) === -1 || keyCount !== Number(row.series_size)) {
            ov.node.querySelector('#agRoomControlErr').textContent = 'Choose all ' + (row.series_size || 3) + ' tournament games before starting.';
            return;
          }
        }
        row[which] = !row[which];
        savePlan(row);
        updateRoom(row.id, (function () { var patch = {}; patch[which] = row[which]; return patch; })())
          .then(function () {
            broadcast({ type: 'state', room: publicRoom(row) });
            render();
            if (row.host_ready && row.guest_ready && row.guest_uid && myRole === 'host') countdown();
            else if (!row.host_ready || !row.guest_ready) {
              stopCountdown();
              broadcast({ type: 'countdown_stop' });
            }
          }).catch(function (error) {
            row[which] = !row[which];
            render();
            stopCountdown();
            broadcast({ type: 'countdown_stop' });
            ovToast('Could not update ready status.');
            console.error('Room ready update failed:', error);
          });
        render();
      }
      ov.node.querySelector('#agRoomHostReady').onclick = function () { if (myUid === row.host_uid) ready('host_ready'); };
      ov.node.querySelector('#agRoomGuestReady').onclick = function () { if (myUid === row.guest_uid) ready('guest_ready'); };
      ov.node.querySelector('#agRoomReminder').onclick = function () {
        broadcast({ type: 'reminder', by: myName || me.name || 'Player' });
        ovToast('Start/ready reminder sent to the room.');
      };
      ov.node.querySelector('#agRoomChatSend').onclick = function () {
        sendLobbyChat(ov.node.querySelector('#agRoomChatInput').value);
      };
      ov.node.querySelector('#agRoomChatInput').addEventListener('keydown', function (event) {
        if (event.key === 'Enter') { event.preventDefault(); sendLobbyChat(this.value); }
      });
      ov.node.querySelector('#agRoomExit').onclick = function () {
        broadcast({ type: 'leave', uid: myUid });
        closeRoom(row.id);
        stopCountdown(); unsubscribe(); ov.close();
      };
    }
    function presenceMarkup() {
      var people = presencePeople.length ? presencePeople : [
        { role: 'host', name: row.host_name || 'Host' }
      ].concat(row.guest_name ? [{ role: 'guest', name: row.guest_name }] : []);
      return people.map(function (person) {
        var ownId = me && me.id || '';
        var isModifiable = myRole === 'host' && person.authId && person.authId !== ownId;
        var effRole = person.role;
        if (effRole === 'guest' && String(person.uid || '') !== String(row.guest_uid || '')) effRole = 'spectator';
        var roleLabel = effRole === 'spectator' ? 'spectator' : effRole === 'guest' ? 'gamer' : 'host';
        var tag = isModifiable ? 'button type="button" data-room-person="' + esc(person.authId) +
          '" class="ag-room-person-pill ag-room-person-pill--action"' : 'span class="ag-room-person-pill"';
        return '<' + tag + '>' + esc(person.name) +
          ' <small>' + roleLabel + '</small></' + (isModifiable ? 'button' : 'span') + '>';
      }).join('');
    }
    function bindPresenceActions() {
      Array.prototype.forEach.call(ov.node.querySelectorAll('[data-room-person]'), function (button) {
        button.onclick = function () {
          var person = presencePeople.filter(function (entry) {
            return entry.authId === button.getAttribute('data-room-person');
          })[0];
          if (person) showModerationMenu(person);
        };
      });
    }
    function showModerationMenu(person) {
      if (myRole !== 'host' || !person.authId) return;
      var actions = ['<button type="button" data-room-moderate="ban">Ban from room</button>'];
      var effRole = person.role;
      if (effRole === 'guest' && String(person.uid || '') !== String(row.guest_uid || '')) effRole = 'spectator';
      if (effRole === 'spectator') {
        if (!row.guest_uid || (!roomIsTwoPlayerOnly(row) && roomPlayerCap(row) > 2)) {
          actions.push('<button type="button" data-room-moderate="move_to_gamer">Move to Gamers</button>');
        }
      } else if (effRole === 'guest') {
        actions.push('<button type="button" data-room-moderate="move_to_spectator">Move to Spectators</button>');
      }
      actions.push('<button type="button" data-room-moderate="' + (row.chat_paused ? 'resume_chat' : 'pause_chat') +
        '">' + (row.chat_paused ? 'Resume chat' : 'Pause chat') + '</button>');
      var menu = overlay('ag-room-moderation',
        '<div class="ag-room-title">HOST CONTROLS</div>' +
        '<p class="ag-room-note">Manage ' + esc(person.name) + ' in this room.</p>' +
        '<div class="ag-room-mod-actions">' + actions.join('') + '</div>' +
        '<div class="ag-room-error" id="agRoomModError" aria-live="polite"></div>' +
        '<div class="ag-room-actions"><button class="ag-room-close" id="agRoomModCancel">Close</button></div>'
      );
      menu.node.querySelector('#agRoomModCancel').onclick = menu.close;
      Array.prototype.forEach.call(menu.node.querySelectorAll('[data-room-moderate]'), function (button) {
        button.onclick = function () {
          var action = button.getAttribute('data-room-moderate');
          var error = menu.node.querySelector('#agRoomModError');
          error.textContent = 'Updating room…';
          Array.prototype.forEach.call(menu.node.querySelectorAll('button'), function (item) { item.disabled = true; });
          var broadcastBan = action === 'ban'
            ? broadcast({ type: 'moderation', action: action, targetAuthId: person.authId })
            : Promise.resolve();
          broadcastBan.then(function () {
            return apiFetch('rpc/moderate_game_room', {
              method: 'POST', headers: h(),
              body: JSON.stringify({
                p_room_id: row.id,
                p_action: action,
                p_target_auth_id: person.authId,
                p_target_uid: person.uid,
                p_target_name: person.name,
                p_target_avatar: person.avatar || ''
              })
            });
          }).then(function (response) {
            if (!response.ok) return response.text().then(function (text) { throw new Error(text || 'Could not update room moderation.'); });
            return fetchRoom(row.id);
          }).then(function (updated) {
            if (!updated) throw new Error('Room state could not be loaded.');
            row = Object.assign(row, updated);
            render();
            broadcast({ type: 'state', room: publicRoom(row) });
            if (action !== 'ban') broadcast({ type: 'moderation', action: action, targetAuthId: person.authId });
            menu.close();
          }).catch(function (cause) {
            error.textContent = friendlyError(cause && cause.message || cause) || 'Could not update room moderation.';
            Array.prototype.forEach.call(menu.node.querySelectorAll('button'), function (item) { item.disabled = false; });
          });
        };
      });
    }
    function sendLobbyChat(text) {
      text = String(text || '').trim().slice(0, 60);
      if (!text) return;
      if (row.chat_paused && myRole !== 'host') {
        ov.node.querySelector('#agRoomControlErr').textContent = 'The host has paused room chat.';
        return;
      }
      if (Date.now() - lastLobbyChat < REACT_COOLDOWN) {
        ov.node.querySelector('#agRoomControlErr').textContent = 'Slow down — a few seconds please.';
        return;
      }
      lastLobbyChat = Date.now();
      ov.node.querySelector('#agRoomControlErr').textContent = '';
      var message = { type: 'chat', by: myName || me.name || 'Player', text: text };
      broadcast(message);
      showChat(message, ov.node);
      ov.node.querySelector('#agRoomChatInput').value = '';
    }
    function slim(r) {
      return publicRoom(r);
    }
    var countdownTimer = null;
    function stopCountdown() {
      if (countdownTimer) { clearTimeout(countdownTimer); countdownTimer = null; }
      counting = false;
      var out = ov.node.querySelector('#agRoomCount');
      if (out) out.textContent = '';
      var full = document.getElementById('agRoomCountdown');
      if (full) full.remove();
    }
    function showCountdown(value) {
      var full = document.getElementById('agRoomCountdown');
      if (!full) {
        full = document.createElement('div');
        full.id = 'agRoomCountdown';
        full.className = 'ag-room-countdown-overlay';
        full.setAttribute('role', 'status');
        full.setAttribute('aria-live', 'assertive');
        document.body.appendChild(full);
      }
      full.textContent = value;
      full.classList.remove('ag-room-countdown-pop');
      void full.offsetWidth;
      full.classList.add('ag-room-countdown-pop');
    }
    function countdown() {
      if (counting) return;
      counting = true;
      var n = 3, out = ov.node.querySelector('#agRoomCount');
      (function tick() {
        if (!out || !ov.node.isConnected) { stopCountdown(); return; }
        if (!row.host_ready || !row.guest_ready || !row.guest_uid) { stopCountdown(); return; }
        out.textContent = n > 0 ? String(n) + '...' : 'GO!';
        showCountdown(n > 0 ? String(n) : 'GO!');
        broadcast({ type: 'countdown', value: n > 0 ? String(n) : 'GO!' });
        if (n === 0) {
          row.status = 'playing';
          startGameRoom(row.id).then(function () {
            logActivity({
              action: 'match_started', room_id: row.id, host_uid: row.host_uid,
              host_name: row.host_name, guest_uid: row.guest_uid,
              guest_name: row.guest_name, game_key: row.game_key
            });
            broadcast({ type: 'start', game: row.game_key, room: slim(row) });
            stopCountdown();
            unsubscribe(); ov.close(); startMatch(row);
          }).catch(function (error) {
            row.status = 'waiting';
            stopCountdown();
            broadcast({ type: 'countdown_stop' });
            ovToast('Could not start the match. Check your connection.');
            console.error('Room start failed:', error);
          });
          return;
        }
        n--; countdownTimer = setTimeout(tick, 1000);
      })();
    }
    function startMatch(r) {
      finalizingRoom = false;
      var host = { id: 'uid-' + r.host_uid, uid: r.host_uid, name: r.host_name, avatar: r.host_avatar };
      var guest = { id: 'uid-' + r.guest_uid, uid: r.guest_uid, name: r.guest_name, avatar: r.guest_avatar };
      roomId = r.id; myUid = (typeof player() === 'object' && player().uid) || myUid;
      roomSettings = r;
      roomLobbyFactory = function (updated) {
        unsubscribe();
        roomSettings = updated;
        var lobbyPlayer = player() || me;
        var nextLobby = lobby(updated, lobbyPlayer);
        trackLobby(updated.id, nextLobby, lobbyPlayer);
      };
      subscribe(r.id, function (ev) {
        if (ev.type === 'state' && ev.room) roomSettings = Object.assign(roomSettings, ev.room);
        if (ev.type === 'reaction' && roomSettings.reactions_enabled !== false) showReaction(ev.emoji);
        if (ev.type === 'chat') showPlayerChat(ev);
        if (ev.type === 'reminder') ovToast((ev.by || 'A player') + ' sent a start/ready reminder.');
        if (ev.type === 'return_lobby' && ev.room && roomLobbyFactory) roomLobbyFactory(ev.room);
        if (ev.type === 'return_lobby_request' && myRole === 'host') finishMatchAndReturn(ev.winnerSide);
        dispatchMatchEvent(ev);
      });
      if (window.AnimeGames && typeof window.AnimeGames.startRoomMatch === 'function') {
        window.AnimeGames.startRoomMatch(r.game_key, host, guest, myRole, {
          mode: r.room_mode || 'single',
          seriesSize: Number(r.series_size) || 0,
          gameKeys: roomGameKeys(r)
        });
      } else {
        banner('Could not start the selected game. Reload and try again.', true);
      }
    }
    render();
    if (myRole === 'host') {
      checkJoinRequests();
      pendingRequestTimer = setInterval(checkJoinRequests, 3000);
    }
    return {
      update: function (ev) {
        if (ev.type === 'countdown') { showCountdown(ev.value || ''); return; }
        if (ev.type === 'countdown_stop') { stopCountdown(); return; }
        if (ev.type === 'chat') { showChat(ev, ov.node); return; }
        if (ev.type === 'moderation') {
          var current = player();
          if (!current || ev.targetAuthId !== current.id) return;
          if (ev.action === 'ban') {
            stopCountdown(); unsubscribe(); ov.close(); ovToast('You were banned from this room.');
          } else if (ev.action === 'move_to_spectator') {
            changePresenceRole('spectator', current);
            ovToast('The host moved you to Spectators.');
          } else if (ev.action === 'move_to_gamer') {
            changePresenceRole('guest', current);
            ovToast('The host moved you to Gamers.');
          }
          return;
        }
        if (ev.type === 'reminder') { ovToast((ev.by || 'A player') + ' sent a start/ready reminder.'); return; }
        if (ev.type === 'presence') {
          presencePeople = ev.people || [];
          var presenceBox = ov.node.querySelector('#agRoomPresence');
          if (presenceBox) { presenceBox.innerHTML = presenceMarkup(); bindPresenceActions(); }
          return;
        }
        if (ev.type === 'closed') {
          stopCountdown();
          ov.node.querySelector('#agLobbyBody').innerHTML =
            '<div class="ag-room-title">ROOM CLOSED</div>' +
            '<p class="ag-room-note">The host closed this room.</p>' +
            '<button class="ag-room-close" id="agRoomClosedExit">Close</button>';
          ov.node.querySelector('#agRoomClosedExit').onclick = function () { unsubscribe(); ov.close(); };
          unsubscribe();
          return;
        }
        if ((ev.type === 'snapshot' || ev.type === 'state') && ev.room) {
          if (ev.type === 'state') {
            savePlan(ev.room);
            row = Object.assign(row, ev.room);
          } else {
            row = Object.assign(row, ev.room);
            var savedPlan = readPlan(row.id);
            if (savedPlan) applyPlan(row, savedPlan);
          }
          scheduleRender();
          if (row.status === 'playing' && myRole === 'guest') {
            stopCountdown();
            unsubscribe(); ov.close(); startMatch(row); return;
          }
          if (row.host_ready && row.guest_ready && row.guest_uid) {
            if (myRole === 'host') countdown();
          } else stopCountdown();
          return;
        }
        if (ev.type === 'join') {
          row.guest_uid = ev.uid; row.guest_name = ev.name; row.guest_avatar = ev.avatar || ''; scheduleRender(); return;
        }
        if (ev.type === 'leave' && ev.uid === row.guest_uid) {
          row.guest_uid = null; row.guest_name = ''; row.guest_avatar = ''; row.guest_ready = false;
          render(); return;
        }
        if (ev.type === 'start' && myRole === 'guest') {
          row = Object.assign(row, ev.room || {}); stopCountdown(); unsubscribe(); ov.close(); startMatch(row); return;
        }
      },
      setPresence: function (people) {
        presencePeople = people;
        var presenceBox = ov.node.querySelector('#agRoomPresence');
        if (presenceBox) { presenceBox.innerHTML = presenceMarkup(); bindPresenceActions(); }
      }
    };
  }

  function makeSalt() {
    if (!window.crypto || !window.crypto.getRandomValues || !window.crypto.subtle || !window.TextEncoder) {
      return Promise.reject(new Error('Secure password support is unavailable in this browser context.'));
    }
    var bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return Promise.resolve(Array.prototype.map.call(bytes, function (n) {
      return n.toString(16).padStart(2, '0');
    }).join(''));
  }
  function hashPassword(password, salt) {
    if (!window.crypto || !window.crypto.subtle || !window.TextEncoder) {
      return Promise.reject(new Error('Secure password support is unavailable in this browser context.'));
    }
    return window.crypto.subtle.digest('SHA-256', new window.TextEncoder().encode(salt + ':' + password))
      .then(function (buffer) {
        return Array.prototype.map.call(new Uint8Array(buffer), function (n) {
          return n.toString(16).padStart(2, '0');
        }).join('');
      });
  }
  function showRoomSettings(row, onSaved) {
    var ov = overlay('ag-room-settings',
      '<div class="ag-room-title">ROOM SETTINGS</div>' +
      '<label class="ag-room-label">Room name<input type="text" id="agRoomName" maxlength="40" value="' + esc(row.room_name || row.host_name || '') + '"></label>' +
      '<label class="ag-room-label">Optional room password<input type="password" id="agRoomPassword" maxlength="64" autocomplete="new-password" placeholder="Leave blank to keep current"></label>' +
      '<label class="ag-room-check"><input type="checkbox" id="agRoomClearPassword"> Remove existing password</label>' +
      '<label class="ag-room-check"><input type="checkbox" id="agRoomApproval"' + (row.approval_required ? ' checked' : '') + '> Require Host approval to join</label>' +
      '<label class="ag-room-label">Spectators<select id="agRoomSpectators">' +
        '<option value="off"' + (row.spectators_enabled === false ? ' selected' : '') + '>Off</option>' +
        [5, 10, 20].map(function (n) {
          return '<option value="' + n + '"' + (row.spectators_enabled !== false && Number(row.spectator_limit) === n ? ' selected' : '') + '>' + n + ' max</option>';
        }).join('') +
      '</select></label>' +
      '<label class="ag-room-check"><input type="checkbox" id="agRoomReactions"' + (row.reactions_enabled !== false ? ' checked' : '') + '> Allow spectator reactions</label>' +
      '<label class="ag-room-label">Close after inactivity<select id="agRoomIdle">' +
        [5, 8, 10].map(function (n) {
          return '<option value="' + n + '"' + (Number(row.inactivity_minutes || 8) === n ? ' selected' : '') + '>' + n + ' minutes</option>';
        }).join('') +
      '</select></label>' +
      '<div class="ag-room-error" id="agRoomSettingsErr" aria-live="polite"></div>' +
      '<div class="ag-room-actions"><button class="ag-room-go" id="agRoomSettingsSave">Save settings</button>' +
        '<button class="ag-room-close" id="agRoomSettingsCancel">Cancel</button></div>'
    );
    ov.node.querySelector('#agRoomSettingsCancel').onclick = ov.close;
    ov.node.querySelector('#agRoomSettingsSave').onclick = function () {
      var error = ov.node.querySelector('#agRoomSettingsErr');
      var password = ov.node.querySelector('#agRoomPassword').value;
      var spectators = ov.node.querySelector('#agRoomSpectators').value;
      var patch = {
        room_name: String(ov.node.querySelector('#agRoomName').value || '').trim().slice(0, 40),
        approval_required: ov.node.querySelector('#agRoomApproval').checked,
        spectators_enabled: spectators !== 'off',
        spectator_limit: spectators === 'off' ? 0 : Number(spectators),
        reactions_enabled: ov.node.querySelector('#agRoomReactions').checked,
        inactivity_minutes: Number(ov.node.querySelector('#agRoomIdle').value)
      };
      if (!patch.room_name) {
        error.textContent = 'Enter a Room Name.';
        return;
      }
      var passwordWork = Promise.resolve();
      if (ov.node.querySelector('#agRoomClearPassword').checked) {
        patch.password_hash = null;
        patch.password_salt = null;
        patch.password_required = false;
      } else if (password) {
        passwordWork = makeSalt().then(function (salt) {
          return hashPassword(password, salt).then(function (hash) {
            patch.password_hash = hash;
            patch.password_salt = salt;
            patch.password_required = true;
          });
        });
      }
      error.textContent = 'Saving…';
      passwordWork.then(function () {
        return updateRoom(row.id, patch);
      }).then(function () {
        Object.keys(patch).forEach(function (key) { row[key] = patch[key]; });
        roomSettings = row;
        broadcast({ type: 'state', room: publicRoom(row) });
        ov.close();
        if (typeof onSaved === 'function') onSaved();
      }).catch(function (cause) {
        error.textContent = friendlyError(cause && cause.message || cause) || 'Could not save room settings.';
        console.error('Room settings save failed:', cause);
      });
    };
  }

  /* ---------- join ---------- */
  function joinRoom() {
    requirePlayer(function (p) { showJoinRoom(p); });
  }
  function showJoinRoom(p) {
    var ov = overlay('ag-room-join',
      '<div class="ag-room-title">JOIN IN A ROOM</div>' +
      '<p class="ag-room-note">Enter the 4-digit Room ID from the host.</p>' +
      '<input class="ag-room-input" id="agRoomJoinId" inputmode="numeric" maxlength="4" placeholder="Room ID">' +
      '<input class="ag-room-input" id="agRoomJoinPassword" type="password" maxlength="64" autocomplete="current-password" placeholder="Room password" hidden>' +
      '<div class="ag-room-error" id="agRoomJoinErr"></div>' +
      '<div class="ag-room-actions"><button class="ag-room-go" id="agRoomJoinGo">Join Room</button></div>'
    );
    ov.node.querySelector('#agRoomJoinGo').onclick = function () {
      var id = String(ov.node.querySelector('#agRoomJoinId').value || '').trim();
      if (!/^\d{4}$/.test(id)) { ov.node.querySelector('#agRoomJoinErr').textContent = 'Enter exactly 4 digits.'; return; }
      ov.node.querySelector('#agRoomJoinErr').textContent = 'Checking room…';
      fetchRoom(id).then(function (r) {
        if (!r || r.status === 'closed' || isStale(r)) {
          ov.node.querySelector('#agRoomJoinErr').textContent = 'No active room with that ID.';
          return null;
        }
        if (r.status !== 'waiting') {
          ov.node.querySelector('#agRoomJoinErr').textContent = 'This match has already started.';
          return null;
        }
        if (String(r.host_uid) === String(p.uid)) {
          ov.node.querySelector('#agRoomJoinErr').textContent = 'You cannot join your own room.';
          return null;
        }
        if (r.guest_uid || r.status !== 'waiting') {
          if (r.spectators_enabled !== false) {
            ov.close();
            ovToast('2-player game is full - you joined as a Spectator.');
            spectate(r.id, r);
            return null;
          }
          ov.node.querySelector('#agRoomJoinErr').textContent = 'This room already has a second player.';
          return null;
        }
        var passwordInput = ov.node.querySelector('#agRoomJoinPassword');
        if (r.password_required) {
          passwordInput.hidden = false;
          var password = passwordInput.value;
          if (!password) {
            ov.node.querySelector('#agRoomJoinGo').textContent = 'Request to Join';
            ov.node.querySelector('#agRoomJoinErr').textContent = 'Enter this room’s password to continue.';
            p.requestRoomConfirm = id;
            passwordInput.focus();
            return null;
          }
          p.roomPassword = password;
        }
        if (r.approval_required || r.password_required) {
          var requestButton = ov.node.querySelector('#agRoomJoinGo');
          requestButton.textContent = 'Request to Join';
          if (p.requestRoomConfirm !== id) {
            p.requestRoomConfirm = id;
            ov.node.querySelector('#agRoomJoinErr').textContent = 'This room requires host approval. Click Request to Join to continue.';
            return null;
          }
          ov.close();
          requestRoomEntry(r, p, 'gamer', password);
          return null;
        }
        return claimRoom(id, p);
      }).then(function (r) {
        if (!r) return;
        myUid = p.uid; myName = p.name; myRole = 'guest';
        guestLobby = lobby(r, p);
        trackLobby(id, guestLobby, p);
        broadcast({ type: 'join', uid: myUid, name: p.name, avatar: p.avatar || '' });
        if (ov.node.isConnected) {
          ov.close();
        }
      }).catch(function (error) {
        ov.node.querySelector('#agRoomJoinErr').textContent = error.message || 'Could not join this room.';
      });
    };
    ov.node.querySelector('#agRoomJoinId').addEventListener('input', function () {
      this.value = this.value.replace(/\D/g, '').slice(0, 4);
    });
  }
  var guestLobby = null;

  function requestGameRoomEntry(room, p, role, password) {
    return apiFetch('rpc/request_game_room_entry', {
      method: 'POST', headers: h(),
      body: JSON.stringify({
        p_room_id: room.id,
        p_player_uid: p.uid,
        p_player_name: p.name,
        p_player_avatar: p.avatar || '',
        p_role: role,
        p_password: password || null
      })
    }).then(function (response) {
      if (!response.ok) return response.text().then(function (text) {
        throw new Error(text || 'Could not request access to this room.');
      });
      return response.json();
    });
  }
  function resolveGameRoomEntry(requestId, accept) {
    return apiFetch('rpc/resolve_game_room_entry', {
      method: 'POST', headers: h(),
      body: JSON.stringify({ p_request_id: requestId, p_accept: !!accept })
    }).then(function (response) {
      if (!response.ok) return response.text().then(function (text) {
        throw new Error(text || 'Could not resolve the room request.');
      });
      return response.json();
    });
  }
  function roomEntryRequestStatus(requestId) {
    return apiFetch('game_room_requests?select=id,status&id=eq.' + encodeURIComponent(requestId), {
      headers: h()
    }).then(function (response) {
      if (!response.ok) return response.text().then(function (text) {
        throw new Error(text || 'Could not check the room request.');
      });
      return response.json();
    }).then(function (rows) { return rows && rows[0] || null; });
  }
  function requestRoomEntry(room, p, role, password) {
    var ov = overlay('ag-room-request-wait',
      '<div class="ag-room-title">REQUEST TO JOIN</div>' +
      '<p class="ag-room-note">Sending your request to ' + esc(room.host_name || 'the host') + '…</p>' +
      '<div class="ag-room-error" id="agRoomRequestErr" aria-live="polite"></div>' +
      '<div class="ag-room-actions"><button class="ag-room-close" id="agRoomRequestCancel">Cancel</button></div>'
    );
    var timer = null, stopped = false;
    ov.onClose = function () {
      stopped = true;
      if (timer) clearInterval(timer);
    };
    ov.node.querySelector('#agRoomRequestCancel').onclick = ov.close;
    requestGameRoomEntry(room, p, role, password).then(function (requestId) {
      if (!ov.node.isConnected) return;
      if (requestId && typeof requestId === 'object') requestId = requestId.request_game_room_entry || requestId.id;
      requestId = String(requestId || '').replace(/^"+|"+$/g, '');
      if (!/^[0-9a-f-]{36}$/i.test(requestId)) throw new Error('The host request could not be tracked.');
      ov.node.querySelector('.ag-room-note').textContent =
        'Waiting for ' + (room.host_name || 'the host') + ' to respond. Keep this window open.';
      timer = setInterval(function () {
        if (stopped) return;
        roomEntryRequestStatus(requestId).then(function (status) {
          if (!status || status.status === 'pending') return;
          clearInterval(timer); timer = null;
          if (status.status !== 'accepted') {
            ov.node.querySelector('.ag-room-note').textContent = 'The host declined this request.';
            return;
          }
          ov.close();
          if (role === 'gamer') {
            fetchRoom(room.id).then(function (updated) {
              if (!updated) throw new Error('The room is no longer available.');
              myUid = p.uid; myName = p.name; myRole = 'guest';
              guestLobby = lobby(updated, p);
              trackLobby(room.id, guestLobby, p);
            }).catch(function (error) {
              ovToast(error.message || 'The room accepted your request but could not be opened.');
            });
          } else {
            fetchRoom(room.id).then(function (updated) { spectate(room.id, updated); })
              .catch(function (error) { ovToast(error.message || 'Could not open the watch party.'); });
          }
        }).catch(function (error) {
          if (!stopped && ov.node.isConnected) {
            ov.node.querySelector('#agRoomRequestErr').textContent = error.message || 'Could not check the request status.';
          }
        });
      }, 1800);
    }).catch(function (error) {
      if (ov.node.isConnected) ov.node.querySelector('#agRoomRequestErr').textContent =
        error.message || 'Could not request access to this room.';
    });
  }
  function askToJoinListedRoom(room, p, role) {
    if (role === 'spectator' && room.spectators_enabled === false) {
      ovToast('Spectating is disabled for this room.');
      return;
    }
    if (role === 'gamer' && (room.status !== 'waiting' || room.guest_uid || (roomPlayerCap(room) <= 2 && room.guest_uid))) {
      if (room.spectators_enabled !== false && (room.status === 'playing' || room.guest_uid)) {
        ovToast('Players 3+ are moved to Spectators in this 2-player game.');
        spectate(room.id, room);
        return;
      }
      ovToast('This room already has a player or has started.');
      return;
    }
    if (room.password_required || room.approval_required) {
      var ov = overlay('ag-room-join-request',
        '<div class="ag-room-title">REQUEST TO JOIN</div>' +
        '<p class="ag-room-note">Join ' + esc(room.room_name || room.host_name || 'this room') +
          ' as a ' + (role === 'spectator' ? 'Spectator' : 'Gamer') + '.</p>' +
        (room.password_required ? '<label class="ag-room-label">Room Pass<input class="ag-room-input" type="password" id="agJoinRequestPass" maxlength="64" autocomplete="current-password"></label>' : '') +
        '<div class="ag-room-error" id="agJoinRequestError" aria-live="polite"></div>' +
        '<div class="ag-room-actions"><button class="ag-room-go" id="agJoinRequestSend">Request to Join</button>' +
          '<button class="ag-room-close" id="agJoinRequestCancel">Cancel</button></div>'
      );
      ov.node.querySelector('#agJoinRequestCancel').onclick = ov.close;
      ov.node.querySelector('#agJoinRequestSend').onclick = function () {
        var passwordInput = ov.node.querySelector('#agJoinRequestPass');
        var password = passwordInput ? passwordInput.value : '';
        if (room.password_required && !password) {
          ov.node.querySelector('#agJoinRequestError').textContent = 'Enter this room’s password first.';
          return;
        }
        ov.close();
        requestRoomEntry(room, p, role, password);
      };
      return;
    }
    if (role === 'gamer') {
      claimRoom(room.id, p).then(function (updated) {
        myUid = p.uid; myName = p.name; myRole = 'guest';
        guestLobby = lobby(updated, p);
        trackLobby(room.id, guestLobby, p);
        broadcast({ type: 'join', uid: myUid, name: p.name, avatar: p.avatar || '' });
      }).catch(function (error) { ovToast(error.message || 'Could not join this room.'); });
    } else spectate(room.id, room);
  }
  function quickJoinRoom(p, rooms) {
    function joinFirst(available) {
      var open = (available || []).filter(function (room) {
        return room.status === 'waiting' && !room.guest_uid &&
          !room.password_required && !room.approval_required &&
          String(room.host_uid) !== String(p.uid) && !isStale(room);
      })[0];
      if (!open) { ovToast('No room found'); return; }
      askToJoinListedRoom(open, p, 'gamer');
    }
    if (rooms && rooms.length) { joinFirst(rooms); return; }
    listRooms().then(joinFirst).catch(function (error) {
      ovToast('Could not search for an open room.');
      console.error('Quick Join search failed:', error);
    });
  }

  /* ---------- watch party ---------- */
  function watchParty() {
    requireRoomAuth(watchPartyAuthenticated);
  }
  function watchPartyAuthenticated() {
    var ov = overlay('ag-room-watch',
      '<div class="ag-room-title">WATCH PARTY</div>' +
      '<p class="ag-room-note">Choose 👁 to spectate or + to join as a Gamer. Rooms that need approval or a password will ask you to request access.</p>' +
      '<button class="ag-room-refresh" id="agWatchQuickJoin">Quick Join</button>' +
      '<button class="ag-room-refresh" id="agWatchRefresh">Refresh rooms</button>' +
      '<div id="agWatchList">Loading rooms…</div>'
    );
    var hostNode = ov.node.querySelector('#agWatchList');
    var listedRooms = [];
    ov.node.querySelector('#agWatchQuickJoin').onclick = function () {
      requirePlayer(function (p) { quickJoinRoom(p, listedRooms); });
    };
    function loadRooms() {
      hostNode.textContent = 'Loading rooms…';
      cleanupIfDue().catch(function (error) { console.error('Room cleanup failed:', error); });
      listRooms().then(function (rows) {
        if (!ov.node.isConnected) return;
        listedRooms = (rows || []).filter(function (room) {
          return room.privacy === 'Public' && room.status !== 'closed' && !isStale(room);
        });
        if (!listedRooms.length) {
          hostNode.innerHTML = '<div class="ag-room-empty">No open public rooms right now.</div>';
          return;
        }
        hostNode.innerHTML = listedRooms.map(function (room) {
          var canGamer = room.status === 'waiting' && !room.guest_uid;
          var locked = room.password_required || room.approval_required;
          return '<article class="ag-room-row">' +
            '<div class="ag-room-row-copy"><b>' + esc(room.room_name || (room.host_name + "'s Room")) + '</b>' +
              '<span>' + av({ name: room.host_name, avatar: room.host_avatar }) +
                esc(room.host_name) + ' vs ' + esc(room.guest_name || 'waiting') + '</span>' +
              '<small>' + esc(room.status) + (locked ? ' · approval/password' : '') + '</small></div>' +
            '<div class="ag-room-row-actions">' +
              '<button type="button" data-entry="' + esc(room.id) + '" data-role="spectator"' +
                (room.spectators_enabled === false ? ' disabled title="Spectating disabled"' : '') + ' aria-label="Join as Spectator">👁</button>' +
              '<button type="button" data-entry="' + esc(room.id) + '" data-role="gamer"' +
                (!canGamer ? ' disabled title="Room is full or already started"' : '') + ' aria-label="Join as Gamer">+</button>' +
            '</div></article>';
        }).join('');
        Array.prototype.forEach.call(hostNode.querySelectorAll('[data-entry]'), function (button) {
          button.onclick = function () {
            var room = listedRooms.filter(function (entry) { return entry.id === button.getAttribute('data-entry'); })[0];
            var role = button.getAttribute('data-role');
            requirePlayer(function (p) {
              ov.close();
              askToJoinListedRoom(room, p, role);
            });
          };
        });
      }).catch(function (error) {
        if (ov.node.isConnected) hostNode.innerHTML =
          '<div class="ag-room-empty">Could not load rooms. Check your connection and refresh.</div>';
        console.error('Public room listing failed:', error);
      });
    }
    ov.node.querySelector('#agWatchRefresh').onclick = loadRooms;
    loadRooms();
  }
  function spectate(id, initial) {
    if (initial && (initial.spectators_enabled === false || isStale(initial))) {
      ovToast('Spectating is unavailable for this room.');
      return;
    }
    var ov = overlay('ag-room-spectate',
      '<div class="ag-room-title">SPECTATING ROOM ' + esc(id) + '</div>' +
      '<div class="ag-room-views"><button class="ag-room-view on" data-side="host">Player 1</button>' +
      '<button class="ag-room-view" data-side="guest">Player 2</button></div>' +
      '<div class="ag-room-presence" id="agWatchPresence">Connecting…</div>' +
      '<div class="ag-room-screen" id="agWatchScreen">Game is not started yet</div>' +
      '<button class="ag-room-exit" id="agSpectateExit">Leave watch party</button>' +
      '<div class="ag-room-chat" id="agWatchChat"></div>' +
      '<div class="ag-room-react">' +
        ['Nani?!', 'GG!', 'Dattebayo!', 'Too Easy!', '🔥', '😂', '😮', '👏'].map(function (r) {
          return '<button class="ag-room-preset" data-react="' + esc(r) + '">' + esc(r) + '</button>';
        }).join('') +
        '<input id="agWatchInput" maxlength="60" placeholder="Quick chat…">' +
        '<button class="ag-room-send" id="agWatchSend">Send</button>' +
      '</div><div class="ag-room-error" id="agWatchErr"></div>'
    );
    var side = 'host', state = null, presenceRejected = false;
    var reactionsAllowed = !initial || initial.reactions_enabled !== false;
    var spectatorLimit = initial && initial.spectator_limit != null ? Number(initial.spectator_limit) : 10;
    var watcher = player();
    chatLog = [];
    myRole = 'spectator';
    myName = (watcher && watcher.name) || 'Watcher';
    roomSettings = initial || { reactions_enabled: true };
    ov.node.querySelector('#agWatchScreen').textContent = 'Game is not started yet';
    ov.onClose = function () {
      unsubscribe();
      roomId = null;
      onEventCb = null;
    };
    ov.node.querySelector('#agSpectateExit').onclick = ov.close;
    Array.prototype.forEach.call(ov.node.querySelectorAll('[data-side]'), function (b) {
      b.onclick = function () {
        side = b.getAttribute('data-side');
        Array.prototype.forEach.call(ov.node.querySelectorAll('[data-side]'), function (n) { n.classList.remove('on'); });
        b.classList.add('on'); paint();
      };
    });
    function paint() {
      var s = ov.node.querySelector('#agWatchScreen');
      if (state && state.status === 'closed') { s.textContent = 'Room has closed'; return; }
      if (!state || state.status !== 'playing') { s.textContent = 'Game is not started yet'; return; }
      var p = side === 'host' ? state.host : state.guest;
      var selectedScore = state.scores[side] || 0;
      var otherSide = side === 'host' ? 'guest' : 'host';
      s.innerHTML = '<div class="ag-room-watch-name">' + av(p) + '<span>' + esc(p.name) + '</span></div>' +
        '<div class="ag-room-watch-score">ROUND ' + esc(state.round || 1) + ' / ' + esc(state.rounds || 5) +
          ' &nbsp; SCORE ' + esc(selectedScore) + '</div>' +
        '<div class="ag-room-watch-game">' + esc(state.game || '') + '</div>' +
        (state.prompt ? '<div class="ag-room-watch-prompt">' + esc(state.prompt) + '</div>' : '') +
        '<div class="ag-room-watch-other">' + esc(state[otherSide].name || 'Second Player') +
          ': ' + esc(state.scores[otherSide] || 0) + '</div>' +
        '<div class="ag-room-watch-total">Series points: ' +
          esc(Number(state.totals[side] || 0).toFixed(2)) + ' / ' +
          esc(String(state.totalGames || 1)) + '</div>';
    }
    subscribe(id, function (ev) {
      if (ev.type === 'moderation' && ev.targetAuthId === (watcher && watcher.id)) {
        if (ev.action === 'ban') {
          unsubscribe(); ov.close(); ovToast('You were banned from this room.');
        } else if (ev.action === 'move_to_gamer') {
          unsubscribe(); ov.close();
          fetchRoom(id).then(function (updated) {
            if (!updated) throw new Error('The room is no longer available.');
            myUid = watcher.uid; myName = watcher.name; myRole = 'guest';
            var guestView = lobby(updated, watcher);
            trackLobby(id, guestView, watcher);
          }).catch(function (error) { ovToast(error.message || 'Could not join as a Gamer.'); });
        }
        return;
      }
      if (ev.type === 'closed') {
        state = { status: 'closed' };
        paint();
        Array.prototype.forEach.call(ov.node.querySelectorAll('.ag-room-react button, #agWatchSend, #agWatchInput'), function (button) {
          button.disabled = true;
        });
        ov.node.querySelector('#agWatchPresence').textContent = 'Room closed';
        unsubscribe();
        return;
      }
      if (ev.type === 'state' || ev.type === 'start' || ev.type === 'snapshot') {
        var r = ev.room;
        if (r && typeof r === 'object') {
          var scores = state ? state.scores : { host: 0, guest: 0 };
          var totals = state ? state.totals : { host: 0, guest: 0 };
          state = {
            status: r.status || (ev.type === 'start' ? 'playing' : 'waiting'),
            game: r.game_key || (ev.game || ''),
            host: { name: r.host_name, avatar: r.host_avatar },
            guest: { name: r.guest_name, avatar: r.guest_avatar },
            scores: scores, totals: totals,
            totalGames: (r.game_keys && r.game_keys.length) || 1,
            round: state ? state.round : 1,
            rounds: state ? state.rounds : 5,
            prompt: state ? state.prompt : ''
          };
          roomSettings = r;
          reactionsAllowed = r.reactions_enabled !== false;
          var chatInput = ov.node.querySelector('#agWatchInput');
          var chatSend = ov.node.querySelector('#agWatchSend');
          if (chatInput) chatInput.disabled = !!r.chat_paused;
          if (chatSend) chatSend.disabled = !!r.chat_paused;
          paint();
        }
      }
      if (ev.type === 'live' && state) {
        state.status = 'playing';
        state.game = ev.game || state.game;
        state.round = ev.round || state.round;
        state.rounds = ev.rounds || state.rounds;
        state.prompt = ev.prompt || '';
        if (ev.side === 'host' || ev.side === 'guest') state.scores[ev.side] = ev.score || 0;
        ov.node.querySelector('[data-side="host"]').textContent = state.host.name || 'Player 1';
        ov.node.querySelector('[data-side="guest"]').textContent = state.guest.name || 'Player 2';
        paint();
      }
      if (ev.type === 'result' && state && (ev.side === 'host' || ev.side === 'guest')) {
        state.scores[ev.side] = ev.score || 0;
        paint();
      }
      if (ev.type === 'series_total' && state && (ev.side === 'host' || ev.side === 'guest')) {
        state.totals[ev.side] = ev.points || 0;
        state.totalGames = ev.games || state.totalGames;
        paint();
      }
      if (ev.type === 'chat') showChat(ev, ov.node);
    }, {
      spectator: true,
      uid: watcher && watcher.uid || '',
      authId: watcher && watcher.id || '',
      name: myName,
      avatar: watcher && watcher.avatar || '',
      spectatorLimit: spectatorLimit,
      onPresence: function (count, overLimit) {
        var status = ov.node.querySelector('#agWatchPresence');
        if (status) status.textContent = count + ' watching';
        if (overLimit && !presenceRejected) {
          presenceRejected = true;
          ov.node.querySelector('#agWatchErr').textContent = 'This room reached its spectator limit.';
          unsubscribe();
          Array.prototype.forEach.call(ov.node.querySelectorAll('.ag-room-react button'), function (button) {
            button.disabled = true;
          });
        }
      }
    });
    pollRoom(function (ev) { if (onEventCb) onEventCb(ev); });
    function send(text, isReact) {
      if (!isReact && roomSettings.chat_paused) {
        ov.node.querySelector('#agWatchErr').textContent = 'The host has paused room chat.';
        return;
      }
      if (isReact && !reactionsAllowed) {
        ov.node.querySelector('#agWatchErr').textContent = 'The host muted spectator reactions.';
        return;
      }
      if (presenceRejected) return;
      var key = isReact ? 'react' : 'chat';
      var now = Date.now();
      if (reactionLast[key] && now - reactionLast[key] < REACT_COOLDOWN) {
        ov.node.querySelector('#agWatchErr').textContent = 'Slow down — a few seconds please.'; return;
      }
      text = String(text || '').trim().slice(0, isReact ? 24 : 60);
      if (!text) return;
      reactionLast[key] = now;
      ov.node.querySelector('#agWatchErr').textContent = '';
      broadcast({ type: isReact ? 'reaction' : 'chat', text: text, by: myName || 'Watcher', emoji: isReact ? text : '' });
      if (!isReact) { ov.node.querySelector('#agWatchInput').value = ''; showChat({ by: myName, text: text }, ov.node); }
    }
    Array.prototype.forEach.call(ov.node.querySelectorAll('[data-react]'), function (b) {
      b.onclick = function () { send(b.getAttribute('data-react'), true); };
    });
    ov.node.querySelector('#agWatchSend').onclick = function () { send(ov.node.querySelector('#agWatchInput').value, false); };
    ov.node.querySelector('#agWatchInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); send(this.value, false); }
    });
    fetchRoom(id).then(function (r) {
      if (r && onEventCb) onEventCb({ type: 'snapshot', room: r });
      if (r) {
        reactionsAllowed = r.reactions_enabled !== false;
        roomSettings = r;
      }
    }).catch(function (error) {
      ov.node.querySelector('#agWatchErr').textContent = 'Could not load this room.';
      console.error('Spectator room load failed:', error);
    });
  }
  function showChat(ev, root) {
    var box = (root || document).querySelector('#agWatchChat');
    if (!box) return;
    chatLog.push({ by: ev.by || 'Watcher', text: ev.text || '' });
    if (chatLog.length > 20) chatLog.shift();
    box.innerHTML = chatLog.map(function (c) {
      return '<div class="ag-room-chatline"><b>' + esc(c.by) + ':</b> ' + esc(c.text) + '</div>';
    }).join('');
    box.scrollTop = box.scrollHeight;
  }
  var chatNoticeTimer = null;
  function showPlayerChat(ev) {
    var notice = document.getElementById('agRoomChatNotice');
    if (!notice) {
      notice = document.createElement('div');
      notice.id = 'agRoomChatNotice';
      notice.className = 'ag-room-chat-notice';
      notice.setAttribute('role', 'status');
      document.body.appendChild(notice);
    }
    notice.textContent = String(ev.by || 'Watcher').slice(0, 40) + ': ' + String(ev.text || '').slice(0, 60);
    notice.classList.add('on');
    if (chatNoticeTimer) clearTimeout(chatNoticeTimer);
    chatNoticeTimer = setTimeout(function () { notice.classList.remove('on'); }, 3000);
  }

  /* ---------- reactions on the player's screen ---------- */
  function floatLayer() {
    var f = document.getElementById('agReactionLayer');
    if (!f) {
      f = document.createElement('div'); f.id = 'agReactionLayer'; f.className = 'ag-reaction-layer';
      document.body.appendChild(f);
    }
    return f;
  }
  function showReaction(emoji) {
    emoji = String(emoji || '').slice(0, 24);
    if (!emoji) return;
    var layer = floatLayer();
    if (floats.length >= MAX_FLOATS) {
      var old = floats.shift();
      if (old && old.parentNode) old.parentNode.removeChild(old);
    }
    var d = document.createElement('div');
    d.className = 'ag-reaction-float';
    d.textContent = emoji;
    d.style.left = (18 + Math.random() * 64) + 'vw';
    layer.appendChild(d); floats.push(d);
    setTimeout(function () {
      d.classList.add('ag-reaction-out');
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); floats = floats.filter(function (x) { return x !== d; }); }, 400);
    }, 2600);
  }
  function ovToast(msg) {
    var o = overlay('ag-room-msg', '<div class="ag-room-title">ROOM</div><p class="ag-room-note">' + esc(msg) + '</p>');
    setTimeout(o.close, 2600);
  }

  var finalizingRoom = false;
  function finishMatchAndReturn(winnerSide) {
    if (myRole !== 'host' || !roomId || finalizingRoom) return;
    finalizingRoom = true;
    finishGameRoom(roomId, winnerSide || 'tie').then(function (row) {
      if (!row) throw new Error('Room result could not be loaded after saving.');
      roomSettings = row;
      return broadcast({ type: 'return_lobby', room: row }).then(function () {
        if (roomLobbyFactory) roomLobbyFactory(row);
      });
    }).catch(function (error) {
      finalizingRoom = false;
      ovToast('Could not return the room to the lobby. Please try again.');
      console.error('Room rematch reset failed:', error);
    });
  }
  function returnToLobby(winnerSide) {
    if (!roomId) return;
    if (myRole === 'host') finishMatchAndReturn(winnerSide);
    else broadcast({ type: 'return_lobby_request', winnerSide: winnerSide || 'tie' });
  }
  function sendGameAction(action) {
    if (!roomId || (myRole !== 'host' && myRole !== 'guest')) return Promise.resolve(false);
    return broadcast(Object.assign({ type: 'game_action', side: myRole }, action || {}));
  }
  function dispatchMatchEvent(ev) {
    matchEventHandlers.slice().forEach(function (handler) {
      try { handler(ev); } catch (error) { console.error('Room match event handler failed:', error); }
    });
  }
  function onMatchEvent(handler) {
    if (typeof handler !== 'function') return function () {};
    matchEventHandlers.push(handler);
    return function () {
      matchEventHandlers = matchEventHandlers.filter(function (candidate) { return candidate !== handler; });
    };
  }

  /* ---------- hooks used by anime-games.js ---------- */
  var lastRoomTouch = 0;
  function pushState(key, p, score, round, rounds, prompt, seriesIndex) {
    if (!roomId) return;
    if (myRole !== 'host' && myRole !== 'guest') return;
    broadcast({
      type: 'live', side: myRole, name: p && p.name, score: score,
      round: round, rounds: rounds, game: key, prompt: String(prompt || '').slice(0, 80),
      seriesIndex: seriesIndex || 0
    });
    if (Date.now() - lastRoomTouch > 90000) {
      lastRoomTouch = Date.now();
      touchRoom(roomId).catch(function (error) {
        console.error('Room activity refresh failed:', error);
      });
    }
  }
  function pushResult(key, p, score, max, seriesIndex, totalGames, mode, elapsed, finishedSeries) {
    if (!roomId) return;
    if (myRole !== 'host' && myRole !== 'guest') return;
    broadcast({
      type: 'result', side: myRole, game: key, name: p && p.name,
      score: score, max: max, seriesIndex: seriesIndex || 0,
      totalGames: totalGames || 1, mode: mode || 'single',
      elapsed: Number(elapsed) || 0, finishedSeries: !!finishedSeries
    });
    logActivity({
      action: 'match_result', room_id: roomId, player_uid: myUid,
      player_name: (p && p.name) || myName,
      opponent_name: myRole === 'host'
        ? (roomSettings.guest_name || 'Second Player')
        : (roomSettings.host_name || 'Host'),
      game_key: key, score: score, max_score: max
    });
  }
  function pushSeriesTotal(mode, points, gamesCount) {
    if (!roomId || (myRole !== 'host' && myRole !== 'guest')) return;
    broadcast({ type: 'series_total', side: myRole, mode: mode, points: points, games: gamesCount });
  }
  function bindPlayers(id, host, guest) {
    var me = player();
    myUid = (me && me.uid) || (host && host.uid) || '';
    myRole = me && host && String(me.uid) === String(host.uid) ? 'host' : 'guest';
    subscribe(id, function (ev) {
      if (ev.type === 'reaction' && roomSettings.reactions_enabled !== false) showReaction(ev.emoji || ev.text);
      if (ev.type === 'chat') showPlayerChat(ev);
    });
  }
  window.addEventListener('beforeunload', function () {
    if (myRole === 'host' && roomId) closeRoom(roomId);
  });

  window.GameRooms = {
    open: openOnline,
    lan: lanRoom,
    make: makeRoom,
    join: joinRoom,
    watch: watchParty,
    pushState: pushState,
    pushResult: pushResult,
    pushSeriesTotal: pushSeriesTotal,
    onMatchEvent: onMatchEvent,
    returnToLobby: returnToLobby,
    sendGameAction: sendGameAction,
    role: function () { return myRole; },
    adminDashboard: adminDashboard,
    bindPlayers: bindPlayers,
    currentRoom: function () { return roomId; }
  };
})();
