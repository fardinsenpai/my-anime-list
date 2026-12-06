/* =====================================================================
   PLAY ONLINE · ROOMS · WATCH PARTY
   Lightweight REST snapshots + Supabase Realtime Broadcast for live events.
   Table: public.game_rooms (see supabase/rooms-watch-party.sql)
   ===================================================================== */
(function () {
  'use strict';

  var URL = 'https://ldzlefdklcgvqcbqibtt.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkemxlZmRrbGNndnFjaWJ0dCIsInJvbGUiOiJhbm9uIiwiaWF0IjoxNzgxMDM5NTkwLCJleHAiOjIwOTY2MTU1OTB9.X3TGuLIpjrnPXMgCv4ZKIIjB6pItPgkdebf4JPdhuYs';
  var TABLE = 'game_rooms';
  var client = null, channel = null;
  var roomId = null, myUid = '', myName = '', myRole = 'spectator';
  var pollTimer = null, reconnectTimer = null, reconnectUntil = 0, onEventCb = null;
  var reactionLast = {}, floats = [], chatLog = [];
  var REACT_COOLDOWN = 2500, MAX_FLOATS = 3;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function h(extra) {
    var o = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  function getClient() {
    if (!window.supabase) return null;
    if (!client) client = window.supabase.createClient(URL, KEY, { realtime: { params: { eventsPerSecond: 12 } } });
    return client;
  }

  /* ---------- REST (small payloads only) ---------- */
  function fetchRoom(id) {
    return fetch(URL + '/rest/v1/' + TABLE + '?id=eq.' + encodeURIComponent(id), { headers: h() })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) { return rows && rows[0] || null; })
      .catch(function () { return null; });
  }
  function listRooms() {
    var cut = new Date(Date.now() - 10 * 60000).toISOString();
    return fetch(URL + '/rest/v1/' + TABLE + '?select=*&status=neq.closed&updated_at=gte.' + encodeURIComponent(cut) + '&order=updated_at.desc&limit=30', { headers: h() })
      .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
  }
  function saveRoom(row) {
    var isNew = !row._exists;
    var body = {
      id: row.id, privacy: row.privacy || 'Public', status: row.status || 'waiting',
      host_uid: row.host_uid || '', host_name: row.host_name || '', host_avatar: row.host_avatar || '',
      guest_uid: row.guest_uid || '', guest_name: row.guest_name || '', guest_avatar: row.guest_avatar || '',
      game_key: row.game_key || '', host_ready: !!row.host_ready, guest_ready: !!row.guest_ready,
      updated_at: new Date().toISOString()
    };
    if (isNew) body.created_at = body.updated_at;
    return fetch(URL + '/rest/v1/' + TABLE + (isNew ? '' : '?id=eq.' + encodeURIComponent(row.id)), {
      method: isNew ? 'POST' : 'PATCH',
      headers: h({ Prefer: isNew ? 'return=minimal' : 'return=minimal' }),
      body: JSON.stringify(body)
    }).then(function (r) { return r.ok; }).catch(function () { return false; });
  }
  function closeRoom(id) {
    return fetch(URL + '/rest/v1/' + TABLE + '?id=eq.' + encodeURIComponent(id), {
      method: 'PATCH', headers: h({ Prefer: 'return=minimal' }),
      body: JSON.stringify({ status: 'closed', updated_at: new Date().toISOString() })
    }).catch(function () {});
  }
  function cleanup() {
    var cut = new Date(Date.now() - 8 * 60000).toISOString();
    return fetch(URL + '/rest/v1/' + TABLE + '?updated_at=lt.' + encodeURIComponent(cut), {
      method: 'DELETE', headers: h({ Prefer: 'return=minimal' })
    }).catch(function () {});
  }
  setInterval(cleanup, 60000);

  /* ---------- realtime broadcast ---------- */
  function broadcast(payload) {
    if (!channel) return;
    try { channel.send({ type: 'broadcast', event: 'room', payload: payload }); } catch (e) {}
  }
  function banner(text, on) {
    var b = document.getElementById('agNetBanner');
    if (!b) { b = document.createElement('div'); b.id = 'agNetBanner'; b.className = 'ag-net-banner'; document.body.appendChild(b); }
    b.textContent = text;
    b.classList.toggle('ag-net-banner--on', !!on);
  }
  function subscribe(id, cb) {
    unsubscribe();
    roomId = id; onEventCb = cb;
    var c = getClient();
    if (!c) { banner('Realtime unavailable — using room snapshots', true); return; }
    reconnectUntil = Date.now() + 15000;
    function attach() {
      channel = c.channel('room:' + id, { config: { broadcast: { self: false } } });
      channel.on('broadcast', { event: 'room' }, function (p) {
        if (onEventCb) onEventCb(p.payload || {});
      });
      channel.subscribe(function (status) {
        if (status === 'SUBSCRIBED') {
          banner('', false);
          if (reconnectTimer) { clearInterval(reconnectTimer); reconnectTimer = null; }
          return;
        }
        if ((status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && !reconnectTimer) {
          banner('Reconnecting…', true);
          reconnectTimer = setInterval(function () {
            if (Date.now() > reconnectUntil) {
              clearInterval(reconnectTimer); reconnectTimer = null;
              banner('Connection lost — room is saved. Reopen to retry.', true);
              unsubscribe();
            } else attach();
          }, 3000);
        }
      });
    }
    attach();
  }
  function unsubscribe() {
    if (channel) { try { getClient() && getClient().removeChannel(channel); } catch (e) {} channel = null; }
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }
  function pollRoom(cb) {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(function () {
      if (!roomId) return;
      fetchRoom(roomId).then(function (r) { if (r && onEventCb) onEventCb({ type: 'snapshot', room: r }); });
    }, 3000);
  }

  /* ---------- modal shell ---------- */
  function overlay(cls, html) {
    var m = document.createElement('div');
    m.className = 'ag-room-modal ' + (cls || '');
    m.innerHTML = '<div class="ag-room-box">' + html + '</div>';
    document.body.appendChild(m);
    requestAnimationFrame(function () { m.classList.add('ag-room-open'); });
    function close() {
      m.classList.remove('ag-room-open');
      setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 220);
    }
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    return { node: m, close: close };
  }
  function player() {
    try { return (window.AnimeGames && window.AnimeGames.readPlayer()) || null; } catch (e) { return null; }
  }
  function games() {
    try { return (window.AnimeGames && window.AnimeGames.games) || []; } catch (e) { return []; }
  }
  function av(p) {
    if (p && p.avatar) return '<img class="ag-room-ava" src="' + esc(p.avatar) + '" alt="">';
    return '<span class="ag-room-ava ag-room-ava--none">' + esc(((p && p.name) || '?').charAt(0).toUpperCase()) + '</span>';
  }

  /* ---------- online entry modal ---------- */
  function openOnline() {
    var ov = overlay('ag-room-online',
      '<div class="ag-room-title">PLAY ONLINE</div>' +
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
    var p = player();
    if (!p) { ovToast('Confirm your player name first.'); return; }
    var id = p.uid || String(1000 + Math.floor(Math.random() * 9000));
    p.uid = id;
    var row = {
      id: id, privacy: 'Public', status: 'waiting',
      host_uid: id, host_name: p.name, host_avatar: p.avatar || '',
      guest_uid: '', guest_name: '', guest_avatar: '',
      game_key: (games()[0] || {}).key || 'card',
      host_ready: false, guest_ready: false, _exists: false
    };
    myUid = id; myName = p.name; myRole = 'host';
    var ov = lobby(row, p);
    saveRoom(row).then(function () { subscribe(id, function (ev) { ov.update(ev); }); pollRoom(ov.update); });
    banner('', false);
  }

  function lobby(initial, me) {
    var row = Object.assign({}, initial);
    var ov = overlay('ag-room-lobby', '<div id="agLobbyBody"></div>');
    var counting = false;
    function options(list, sel) {
      return list.map(function (g) {
        return '<option value="' + esc(g.key) + '"' + (g.key === sel ? ' selected' : '') + '>' + esc(g.title) + '</option>';
      }).join('');
    }
    function render() {
      var isHost = myRole === 'host';
      var second = row.guest_name
        ? av({ name: row.guest_name, avatar: row.guest_avatar }) + '<span>' + esc(row.guest_name) + '</span>'
        : '<span class="ag-room-wait">Waiting for second player…</span>';
      ov.node.querySelector('#agLobbyBody').innerHTML =
        '<div class="ag-room-title">ROOM LOBBY</div>' +
        '<div class="ag-room-id-row"><span class="ag-room-id">' + esc(row.id) + '</span>' +
          '<button class="ag-room-copy" id="agRoomCopy">Copy</button></div>' +
        '<div class="ag-room-privacy">Privacy: ' +
          '<button class="ag-room-toggle' + (row.privacy === 'Public' ? ' on' : '') + '" data-priv="Public"' + (isHost ? '' : ' disabled') + '>Public</button>' +
          '<button class="ag-room-toggle' + (row.privacy === 'Private' ? ' on' : '') + '" data-priv="Private"' + (isHost ? '' : ' disabled') + '>Private</button>' +
        '</div>' +
        '<div class="ag-room-player"><b>Admin / Host</b>' + av({ name: row.host_name, avatar: row.host_avatar }) + '<span>' + esc(row.host_name) + '</span></div>' +
        '<div class="ag-room-player"><b>Second Player</b>' + second + '</div>' +
        (isHost ? '<label class="ag-room-label">Next game<select id="agRoomGame">' + options(games(), row.game_key) + '</select></label>' : '') +
        '<div class="ag-room-ready">' +
          '<button class="ag-room-ready-btn' + (row.host_ready ? ' on' : '') + '" id="agRoomHostReady"' + (myUid === row.host_uid ? '' : ' disabled') + '>Host Ready: ' + (row.host_ready ? 'YES' : 'NO') + '</button>' +
          '<button class="ag-room-ready-btn' + (row.guest_ready ? ' on' : '') + '" id="agRoomGuestReady"' + (myUid === row.guest_uid ? '' : ' disabled') + '>Player 2 Ready: ' + (row.guest_ready ? 'YES' : 'NO') + '</button>' +
        '</div>' +
        '<div class="ag-room-count" id="agRoomCount"></div>' +
        '<div class="ag-room-actions"><button class="ag-room-close" id="agRoomExit">Exit room</button></div>';
      ov.node.querySelector('#agRoomCopy').onclick = function () {
        try { navigator.clipboard.writeText(row.id); } catch (e) {}
        this.textContent = 'Copied!';
        var self = this; setTimeout(function () { self.textContent = 'Copy'; }, 1400);
      };
      Array.prototype.forEach.call(ov.node.querySelectorAll('[data-priv]'), function (b) {
        b.onclick = function () {
          if (!isHost) return;
          row.privacy = b.getAttribute('data-priv'); row._exists = true;
          saveRoom(row); broadcast({ type: 'state', room: slim(row) }); render();
        };
      });
      var sel = ov.node.querySelector('#agRoomGame');
      if (sel) sel.onchange = function () {
        row.game_key = sel.value; row._exists = true;
        saveRoom(row); broadcast({ type: 'state', room: slim(row) });
      };
      function ready(which) {
        row[which] = !row[which]; row._exists = true;
        saveRoom(row); broadcast({ type: 'state', room: slim(row) }); render();
        if (row.host_ready && row.guest_ready && myRole === 'host') countdown();
      }
      ov.node.querySelector('#agRoomHostReady').onclick = function () { if (myUid === row.host_uid) ready('host_ready'); };
      ov.node.querySelector('#agRoomGuestReady').onclick = function () { if (myUid === row.guest_uid) ready('guest_ready'); };
      ov.node.querySelector('#agRoomExit').onclick = function () {
        broadcast({ type: 'leave', uid: myUid });
        if (myRole === 'host') closeRoom(row.id);
        unsubscribe(); ov.close();
      };
    }
    function slim(r) {
      return {
        id: r.id, privacy: r.privacy, status: r.status, game_key: r.game_key,
        host_uid: r.host_uid, host_name: r.host_name, host_avatar: r.host_avatar,
        guest_uid: r.guest_uid, guest_name: r.guest_name, guest_avatar: r.guest_avatar,
        host_ready: r.host_ready, guest_ready: r.guest_ready
      };
    }
    function countdown() {
      if (counting) return;
      counting = true;
      var n = 3, out = ov.node.querySelector('#agRoomCount');
      (function tick() {
        if (!out) return;
        out.textContent = n > 0 ? String(n) + '...' : 'GO!';
        if (n < 0) {
          row.status = 'playing'; row._exists = true; saveRoom(row);
          broadcast({ type: 'start', game: row.game_key, room: slim(row) });
          unsubscribe(); ov.close(); startMatch(row); return;
        }
        n--; setTimeout(tick, 800);
      })();
    }
    function startMatch(r) {
      var host = { id: 'uid-' + r.host_uid, uid: r.host_uid, name: r.host_name, avatar: r.host_avatar };
      var guest = { id: 'uid-' + r.guest_uid, uid: r.guest_uid, name: r.guest_name, avatar: r.guest_avatar };
      roomId = r.id; myUid = (typeof player() === 'object' && player().uid) || myUid;
      subscribe(r.id, function (ev) { if (ev.type === 'reaction') showReaction(ev.emoji); if (ev.type === 'chat') showChat(ev); });
      try { window.AnimeGames.startRoomMatch(r.game_key, host, guest); } catch (e) {}
    }
    render();
    return {
      update: function (ev) {
        if (ev.type === 'snapshot' && ev.room) {
          row = Object.assign(row, ev.room); render(); return;
        }
        if (ev.type === 'state' && ev.room) {
          row = Object.assign(row, ev.room); render(); return;
        }
        if (ev.type === 'join') {
          row.guest_uid = ev.uid; row.guest_name = ev.name; row.guest_avatar = ev.avatar || ''; render(); return;
        }
        if (ev.type === 'start' && myRole === 'guest') {
          row = Object.assign(row, ev.room || {}); unsubscribe(); ov.close(); startMatch(row); return;
        }
      }
    };
  }

  /* ---------- join ---------- */
  function joinRoom() {
    var p = player();
    if (!p) { ovToast('Confirm your player name first.'); return; }
    var ov = overlay('ag-room-join',
      '<div class="ag-room-title">JOIN IN A ROOM</div>' +
      '<p class="ag-room-note">Enter the 4-digit Room ID from the host.</p>' +
      '<input class="ag-room-input" id="agRoomJoinId" inputmode="numeric" maxlength="4" placeholder="Room ID">' +
      '<div class="ag-room-error" id="agRoomJoinErr"></div>' +
      '<div class="ag-room-actions"><button class="ag-room-go" id="agRoomJoinGo">Join Room</button></div>'
    );
    ov.node.querySelector('#agRoomJoinGo').onclick = function () {
      var id = String(ov.node.querySelector('#agRoomJoinId').value || '').trim();
      if (!/^\d{4}$/.test(id)) { ov.node.querySelector('#agRoomJoinErr').textContent = 'Enter exactly 4 digits.'; return; }
      ov.node.querySelector('#agRoomJoinErr').textContent = 'Checking room…';
      fetchRoom(id).then(function (r) {
        if (!r || r.status === 'closed') { ov.node.querySelector('#agRoomJoinErr').textContent = 'No active room with that ID.'; return; }
        myUid = p.uid || id; myName = p.name; myRole = 'guest';
        r.guest_uid = myUid; r.guest_name = p.name; r.guest_avatar = p.avatar || '';
        r._exists = true;
        saveRoom(r).then(function () {
          ov.close();
          subscribe(id, function (ev) { if (guestLobby) guestLobby.update(ev); });
          pollRoom(function (ev) { if (guestLobby) guestLobby.update(ev); });
          broadcast({ type: 'join', uid: myUid, name: p.name, avatar: p.avatar || '' });
          guestLobby = lobby(r, p);
        });
      });
    };
  }
  var guestLobby = null;
  function lobbyHandle(ev, r) { if (guestLobby) guestLobby.update(ev); }

  /* ---------- watch party ---------- */
  function watchParty() {
    var ov = overlay('ag-room-watch',
      '<div class="ag-room-title">WATCH PARTY</div>' +
      '<p class="ag-room-note">Open public rooms appear here. Spectate either player\'s view.</p>' +
      '<div id="agWatchList">Loading rooms…</div>'
    );
    var hostNode = ov.node.querySelector('#agWatchList');
    listRooms().then(function (rows) {
      var publicRooms = rows.filter(function (r) { return r.privacy === 'Public' && r.status !== 'closed'; });
      if (!publicRooms.length) { hostNode.innerHTML = '<div class="ag-room-empty">No open public rooms right now.</div>'; return; }
      hostNode.innerHTML = publicRooms.map(function (r) {
        return '<button class="ag-room-row" data-room="' + esc(r.id) + '"><b>ROOM ' + esc(r.id) + '</b>' +
          '<span>' + esc(r.host_name) + ' vs ' + esc(r.guest_name || 'waiting') + '</span>' +
          '<span class="ag-room-status">' + esc(r.status) + '</span></button>';
      }).join('');
      Array.prototype.forEach.call(hostNode.querySelectorAll('[data-room]'), function (b) {
        b.onclick = function () { ov.close(); spectate(b.getAttribute('data-room')); };
      });
    });
  }
  function spectate(id) {
    var ov = overlay('ag-room-spectate',
      '<div class="ag-room-title">SPECTATING ROOM ' + esc(id) + '</div>' +
      '<div class="ag-room-views"><button class="ag-room-view on" data-side="host">Player 1</button>' +
      '<button class="ag-room-view" data-side="guest">Player 2</button></div>' +
      '<div class="ag-room-screen" id="agWatchScreen">Game is not started yet</div>' +
      '<div class="ag-room-chat" id="agWatchChat"></div>' +
      '<div class="ag-room-react">' +
        ['Nani?!', 'GG!', 'Dattebayo!', 'Too Easy!', '🔥', '😂', '😮', '👏'].map(function (r) {
          return '<button class="ag-room-preset" data-react="' + esc(r) + '">' + esc(r) + '</button>';
        }).join('') +
        '<input id="agWatchInput" maxlength="60" placeholder="Quick chat…">' +
        '<button class="ag-room-send" id="agWatchSend">Send</button>' +
      '</div><div class="ag-room-error" id="agWatchErr"></div>'
    );
    var side = 'host', state = null;
    ov.node.querySelector('#agWatchScreen').textContent = 'Game is not started yet';
    Array.prototype.forEach.call(ov.node.querySelectorAll('[data-side]'), function (b) {
      b.onclick = function () {
        side = b.getAttribute('data-side');
        Array.prototype.forEach.call(ov.node.querySelectorAll('[data-side]'), function (n) { n.classList.remove('on'); });
        b.classList.add('on'); paint();
      };
    });
    function paint() {
      var s = ov.node.querySelector('#agWatchScreen');
      if (!state || state.status !== 'playing') { s.textContent = 'Game is not started yet'; return; }
      var p = side === 'host' ? state.host : state.guest;
      s.innerHTML = '<div class="ag-room-watch-name">' + av(p) + '<span>' + esc(p.name) + '</span></div>' +
        '<div class="ag-room-watch-score">ROUND ' + esc(state.round || 1) + ' / ' + esc(state.rounds || 5) + ' &nbsp; SCORE ' + esc(state.score || 0) + '</div>' +
        '<div class="ag-room-watch-game">' + esc(state.game || '') + '</div>';
    }
    subscribe(id, function (ev) {
      if (ev.type === 'state' || ev.type === 'start' || ev.type === 'result' || ev.type === 'snapshot') {
        var r = ev.room || state;
        if (r) {
          state = {
            status: r.status || (ev.type === 'start' ? 'playing' : 'waiting'),
            game: r.game_key || (ev.game || ''),
            host: { name: r.host_name, avatar: r.host_avatar },
            guest: { name: r.guest_name, avatar: r.guest_avatar },
            round: ev.round, rounds: ev.rounds, score: ev.score
          };
          paint();
        }
      }
      if (ev.type === 'chat') showChat(ev, ov.node);
    });
    function send(text, isReact) {
      var key = isReact ? 'react' : 'chat';
      var now = Date.now();
      if (reactionLast[key] && now - reactionLast[key] < REACT_COOLDOWN) {
        ov.node.querySelector('#agWatchErr').textContent = 'Slow down — a few seconds please.'; return;
      }
      if (!String(text || '').trim()) return;
      reactionLast[key] = now;
      ov.node.querySelector('#agWatchErr').textContent = '';
      broadcast({ type: isReact ? 'reaction' : 'chat', text: String(text).trim(), by: myName || 'Watcher', emoji: isReact ? String(text).trim() : '' });
      if (!isReact) { ov.node.querySelector('#agWatchInput').value = ''; showChat({ by: myName, text: text }, ov.node); }
    }
    Array.prototype.forEach.call(ov.node.querySelectorAll('[data-react]'), function (b) {
      b.onclick = function () { send(b.getAttribute('data-react'), true); };
    });
    ov.node.querySelector('#agWatchSend').onclick = function () { send(ov.node.querySelector('#agWatchInput').value, false); };
    fetchRoom(id).then(function (r) { if (r) { onEventCb({ type: 'snapshot', room: r }); } });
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
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); floats = floats.filter(function (x) { return x !== d; }); }, 500);
    }, 2500);
  }
  function ovToast(msg) {
    var o = overlay('ag-room-msg', '<div class="ag-room-title">ROOM</div><p class="ag-room-note">' + esc(msg) + '</p>');
    setTimeout(o.close, 2600);
  }

  /* ---------- hooks used by anime-games.js ---------- */
  function pushState(key, turn, p, score, round, rounds) {
    if (!roomId) return;
    broadcast({
      type: 'state', room: roomId, side: turn === 0 ? 'host' : 'guest',
      name: p.name, score: score, round: round, rounds: rounds, game: key
    });
    /* watchers merge the small live state into their snapshot */
    broadcast({ type: 'live', score: score, round: round, rounds: rounds, game: key });
  }
  function pushResult(key, results) {
    if (!roomId) return;
    broadcast({ type: 'result', game: key, summary: results.map(function (r) {
      return { name: r.player.name, score: r.score };
    }) });
  }
  function bindPlayers(id, host, guest) {
    roomId = id;
    var me = player();
    myUid = (me && me.uid) || (host && host.uid) || '';
    subscribe(id, function (ev) {
      if (ev.type === 'reaction') showReaction(ev.emoji || ev.text);
      if (ev.type === 'chat') showChat(ev);
    });
  }
  window.addEventListener('beforeunload', function () {
    if (myRole === 'host' && roomId) closeRoom(roomId);
  });

  window.GameRooms = {
    open: openOnline,
    make: makeRoom,
    join: joinRoom,
    watch: watchParty,
    pushState: pushState,
    pushResult: pushResult,
    bindPlayers: bindPlayers,
    currentRoom: function () { return roomId; }
  };
})();
