/* Notification Center - Fardin's Anime Hub
   Top-bar bell, game-theme drawer, duel-style live toasts (3s, line shrinks
   from both sides to the centre), reply -> Supabase -> Telegram bot loop,
   welcome / welcome-back, admin broadcast helper and new-card helper.

   The Edge Function "challenge-admin" does all writes that need the service
   role key (welcome, broadcast, new card, reply, reactions, challenge status).
   This file only uses the public Supabase client and the user's own JWT.
   Game theme: #000000 / neon-dark. */
(function () {
  'use strict';

  var FN = 'https://ldzlefdklcgvqcbqibtt.supabase.co/functions/v1/challenge-admin';
  var SUPABASE_URL = 'https://ldzlefdklcgvqcbqibtt.supabase.co';
  var SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkemxlZmRrbGNndnFjYnFpYnR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwMzk1OTAsImV4cCI6MjA5NjYxNTU5MH0.X3TGuLIpjrnPXMgCv4ZKIIjB6pItPgkdebf4JPdhuYs';
  /* Current site PINs: changed in Admin -> SECURITY and stored in site_security.
     The Edge Function action "security-pins" returns the live values of the
     three game-side gates. The Admin Panel PIN is NOT published: the Edge
     Function checks it with "admin-pin-check" and the site only gets ok/not.
     Every PIN gate reads window.FardinPins.get(type, fallback). */
  var PINS_KEY = 'fardin_site_pins_v1';
  var PIN_DEFAULTS = { hot_takes_pin: '112233', game_pin: '112233', login_pin: '112233' };
  var pinsCache = (function () {
    var c = {};
    for (var k in PIN_DEFAULTS) c[k] = PIN_DEFAULTS[k];
    try {
      var saved = JSON.parse(localStorage.getItem(PINS_KEY) || '{}') || {};
      /* only the public gates; drop anything else an older version saved */
      for (var s in saved) if (PIN_DEFAULTS[s] && saved[s]) c[s] = String(saved[s]);
    } catch (e) {}
    return c;
  })();
  window.FardinPins = {
    get: function (type, fallback) {
      if (!PIN_DEFAULTS[type]) return String(fallback || '');
      var v = pinsCache[type];
      return v ? String(v) : String(fallback || PIN_DEFAULTS[type] || '');
    },
    /* Admin Panel PIN is checked on the server, never in client code. */
    verifyAdmin: function (pin) {
      return fetch(FN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON, Authorization: 'Bearer ' + SUPABASE_ANON },
        body: JSON.stringify({ action: 'admin-pin-check', pin: String(pin || '') })
      }).then(function (r) { return r.json(); }).then(function (j) { return !!(j && j.ok); });
    },
    refresh: function () {
      return fetch(FN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON, Authorization: 'Bearer ' + SUPABASE_ANON },
        body: JSON.stringify({ action: 'security-pins' })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (j && j.ok && j.pins) {
          for (var k in PIN_DEFAULTS) if (j.pins[k]) pinsCache[k] = String(j.pins[k]);
          try { localStorage.setItem(PINS_KEY, JSON.stringify(pinsCache)); } catch (e) {}
        }
        return pinsCache;
      }).catch(function () { return pinsCache; });
    }
  };
  window.FardinPins.refresh();

  var DRAWER_ID = 'notificationDrawer';
  var LIST_ID = 'notifList';
  var BADGE_ID = 'topNotifBadge';
  var TOAST_ID = 'notificationToastPopup';
  var TOAST_HOST_ID = 'notificationToastContainer';
  var TABLE = 'user_notifications';
  var POLL_MS = 30000;

  var state = {
    uid: '',
    name: '',
    items: [],
    known: {},          // ids already seen, so polling never re-toasts
    channel: null,
    channelUid: '',
    subscribed: false,
    sessionSent: {},    // uid -> true for this page load
    pollTimer: null,
    renderPending: false,
    toastQueue: [],
    toastBusy: false,
    toastTimer: null,
    inited: false
  };

  /* ───────────────────────────── helpers ───────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function client() {
    try { return (typeof window.authClient === 'function') ? window.authClient() : null; } catch (e) { return null; }
  }
  function currentAuthUser() {
    try { return (typeof AUTH_USER !== 'undefined' && AUTH_USER && AUTH_USER.id) ? AUTH_USER : null; } catch (e) { return null; }
  }
  function authHeaders(token) {
    var h = { 'apikey': SUPABASE_ANON, 'Content-Type': 'application/json' };
    if (token) h['Authorization'] = 'Bearer ' + token;
    return h;
  }
  function callFn(action, payload, token) {
    return fetch(FN, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(Object.assign({ action: action }, payload || {}))
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = JSON.parse(t); } catch (e) {}
        return { ok: r.ok && j && j.ok !== false, status: r.status, body: j || {} };
      });
    }).catch(function () {
      return { ok: false, status: 0, body: { message: 'Network error. Try again.' } };
    });
  }
  function getToken() {
    var c = client();
    if (!c) return Promise.resolve('');
    return c.auth.getSession().then(function (r) {
      return (r && r.data && r.data.session && r.data.session.access_token) || '';
    }).catch(function () { return ''; });
  }
  function fmtTime(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      var now = new Date();
      var sameDay = d.toDateString() === now.toDateString();
      var time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (sameDay) return time;
      return d.toLocaleDateString([], { day: '2-digit', month: 'short' }) + ' ' + time;
    } catch (e) { return ''; }
  }
  var TYPE_META = {
    welcome:        { icon: '👋', label: 'WELCOME' },
    welcome_back:   { icon: '👋', label: 'WELCOME BACK' },
    new_card:       { icon: '🎴', label: 'NEW ANIME' },
    admin:          { icon: '📣', label: 'ANNOUNCEMENT' },
    challenge_accept: { icon: '🏆', label: 'CHALLENGE' },
    challenge_decline: { icon: '⚔️', label: 'CHALLENGE' },
    reply_like:     { icon: '👍', label: 'ADMIN REPLY' },
    reply_dislike:  { icon: '👎', label: 'ADMIN REPLY' },
    admin_chat:     { icon: '💬', label: 'ADMIN REPLY' }
  };
  function meta(type) { return TYPE_META[type] || { icon: '🔔', label: 'NOTIFICATION' }; }
  function canReply(n) {
    if (!n) return false;
    if (n.allow_reply === false) return false;
    if (n.type === 'reply_like' || n.type === 'reply_dislike' || n.type === 'admin_chat') return false;
    return true;
  }

  /* ───────────────────────────── duel toast ───────────────────────────── */
  function ensureToastHost() {
    var host = document.getElementById(TOAST_HOST_ID);
    if (!host) {
      host = document.createElement('div');
      host.id = TOAST_HOST_ID;
      host.className = 'notification-toast-container';
      document.body.appendChild(host);
    }
    return host;
  }
  function showToast(next) {
    // next = { title, message, type, accent, onClick }
    state.toastQueue.push(next);
    if (!state.toastBusy) runToastQueue();
  }
  function runToastQueue() {
    if (!state.toastQueue.length) { state.toastBusy = false; return; }
    state.toastBusy = true;
    var data = state.toastQueue.shift();
    var host = ensureToastHost();
    var el = document.getElementById(TOAST_ID);
    if (el) el.remove();
    el = document.createElement('div');
    el.id = TOAST_ID;
    el.className = 'notification-toast is-duel ' + (data.type || 'info');
    if (data.accent) el.style.setProperty('--duel-accent', data.accent);
    el.setAttribute('role', 'status');
    el.innerHTML =
      '<div class="toast-kicker">' + esc(data.kicker || '🔔 NOTIFICATION') + '</div>' +
      (data.title ? '<div class="toast-title">' + esc(data.title) + '</div>' : '') +
      '<div class="toast-message">' + esc(data.message || '') + '</div>' +
      '<div class="toast-line" aria-hidden="true"></div>';
    host.appendChild(el);
    // restart CSS animations on the shrinking line
    void el.offsetWidth;
    el.classList.add('show');
    if (typeof data.onClick === 'function') {
      el.style.pointerEvents = 'auto';
      el.style.cursor = 'pointer';
      el.onclick = function () { data.onClick(); el.remove(); };
    }
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.classList.add('closing');
      setTimeout(function () {
        if (el.parentNode) el.remove();
        state.toastBusy = false;
        runToastQueue();
      }, 220);
    }, 3000);
  }
  function duelToast(message, type, title) {
    showToast({
      kicker: type === 'success' ? '✅ DONE' : type === 'error' ? '⚠️ NOTICE' : '🔔 NOTIFICATION',
      title: title || '',
      message: message,
      type: type || 'info'
    });
  }
  function toastFromNotification(n) {
    var m = meta(n.type);
    showToast({
      kicker: m.icon + ' ' + m.label,
      title: n.title || '',
      message: n.body || '',
      type: n.type === 'reply_dislike' || n.type === 'challenge_decline' ? 'warn' : 'info',
      onClick: function () { api.showDrawer(); }
    });
  }

  /* ───────────────────────────── drawer ───────────────────────────── */
  function ensureDrawer() {
    if (document.getElementById(DRAWER_ID)) return;
    var d = document.createElement('div');
    d.id = DRAWER_ID;
    d.className = 'notification-drawer hidden';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Notifications');
    d.innerHTML =
      '<div class="notif-backdrop" data-notif-close="1"></div>' +
      '<aside class="notif-panel">' +
      '  <div class="notif-header">' +
      '    <div class="notif-head-title"><span class="notif-head-dot"></span>NOTIFICATIONS<span class="notif-head-count" id="notifUnreadCount"></span></div>' +
      '    <button class="notif-close" type="button" data-notif-close="1" aria-label="Close notifications">✕</button>' +
      '  </div>' +
      '  <div class="notif-sub">// LIVE FEED · REPLIES GO TO FARDIN //</div>' +
      '  <div id="' + LIST_ID + '" class="notif-list"></div>' +
      '  <div class="notif-footer"><button class="notif-btn" type="button" data-notif-close="1">CLOSE</button></div>' +
      '</aside>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('[data-notif-close]')) api.hideDrawer();
    });
  }
  function renderList() {
    var list = document.getElementById(LIST_ID);
    if (!list) return;
    if (!state.uid) {
      list.innerHTML = '<div class="notif-empty">🔒 Sign in to see your notifications.<br><span>New anime cards, announcements, welcome messages and admin replies will appear here.</span></div>';
      return;
    }
    if (!state.items.length) {
      list.innerHTML = '<div class="notif-empty">🔔 No notifications yet.<br><span>You will see new anime cards, site updates and admin answers here.</span></div>';
      return;
    }
    list.innerHTML = '';
    state.items.forEach(function (n) {
      list.appendChild(buildItem(n));
    });
  }
  function buildItem(n) {
    var m = meta(n.type);
    var li = document.createElement('div');
    li.className = 'notif-item' + (n.is_read ? '' : ' is-unread') + (n.type === 'reply_like' ? ' is-like' : '') + (n.type === 'reply_dislike' ? ' is-dislike' : '');
    li.setAttribute('data-notif-id', n.id);
    var animeName = (n.data && (n.data.anime_name || n.data['#226'])) || '';
    var cardNo = (n.data && n.data.card_number) || '';
    var icon = m.icon;
    if (n.type === 'reply_like') icon = '👍';
    if (n.type === 'reply_dislike') icon = '👎';
    var html =
      '<div class="notif-item-head">' +
      '  <span class="notif-type-chip">' + esc(icon) + ' ' + esc(m.label) + '</span>' +
      '  <span class="notif-time">' + esc(fmtTime(n.created_at)) + '</span>' +
      '</div>' +
      '<div class="notif-title">' + esc(n.title || 'Notification') + '</div>' +
      '<div class="notif-body">' + esc(n.body || '') + '</div>';
    if (animeName || cardNo) {
      html += '<div class="notif-meta">' +
        (cardNo ? '<span class="notif-chip">#' + esc(cardNo) + '</span>' : '') +
        (animeName ? '<span class="notif-chip notif-chip--anime">' + esc(animeName) + '</span>' : '') +
        '</div>';
    }
    if (n.replied && n.reply_text) {
      var reaction = n.reaction === 'like' ? '👍 LIKED BY ADMIN' : n.reaction === 'dislike' ? '👎 DISLIKED BY ADMIN' :
        (n.type === 'reply_like' ? '👍' : n.type === 'reply_dislike' ? '👎' : '');
      html += '<div class="notif-reply-sent">' +
        '<span class="notif-reply-label">YOUR REPLY' + (reaction ? ' · ' + esc(reaction) : '') + '</span>' +
        '<div class="notif-reply-text">' + esc(n.reply_text) + '</div>' +
        '</div>';
    }
    html += '<div class="notif-actions">' +
      (canReply(n) ? '<button class="notif-reply" type="button" data-act="reply">Reply</button>' : '') +
      '<button class="notif-delete" type="button" data-act="delete" aria-label="Delete notification" title="Delete notification">Delete</button>' +
      '</div>' +
      '<div class="notif-reply-box" hidden>' +
      '  <textarea class="notif-reply-input" rows="2" maxlength="1000" placeholder="Write your reply to Fardin/Admin…"></textarea>' +
      '  <div class="notif-reply-row">' +
      '    <button class="notif-reply-send" type="button" data-act="send">SEND</button>' +
      '    <button class="notif-reply-cancel" type="button" data-act="cancel">CANCEL</button>' +
      '    <span class="notif-reply-status"></span>' +
      '  </div>' +
      '</div>';
    li.innerHTML = html;

    var replyBtn = li.querySelector('[data-act="reply"]');
    var delBtn = li.querySelector('[data-act="delete"]');
    var box = li.querySelector('.notif-reply-box');
    var input = li.querySelector('.notif-reply-input');
    var sendBtn = li.querySelector('[data-act="send"]');
    var cancelBtn = li.querySelector('[data-act="cancel"]');
    var statusEl = li.querySelector('.notif-reply-status');

    function closeBox() { box.hidden = true; }
    if (replyBtn) replyBtn.onclick = function () {
      box.hidden = false;
      try { input.focus(); } catch (e) {}
    };
    if (cancelBtn) cancelBtn.onclick = closeBox;
    if (sendBtn) sendBtn.onclick = function () {
      var text = String(input.value || '').trim();
      if (!text) { statusEl.textContent = 'Type a reply first.'; statusEl.className = 'notif-reply-status is-err'; return; }
      sendBtn.disabled = true;
      statusEl.textContent = 'Sending…';
      statusEl.className = 'notif-reply-status';
      api.sendReply(n, text, function (ok, message) {
        sendBtn.disabled = false;
        if (ok) {
          closeBox();
          api.showToast({ kicker: '✅ REPLY SENT', message: 'Your reply went to Fardin/Admin.', type: 'success' });
          api.loadNotifications();
        } else {
          statusEl.textContent = message || 'Send failed. Try again.';
          statusEl.className = 'notif-reply-status is-err';
        }
      });
    };
    if (delBtn) delBtn.onclick = function () {
      delBtn.disabled = true;
      api.deleteNotification(n.id).then(function (ok) {
        if (!ok) { delBtn.disabled = false; api.showToast({ kicker: '⚠️ NOTICE', message: 'Delete failed. Try again.', type: 'error' }); }
      });
    };
    return li;
  }
  function updateBadge() {
    var badge = document.getElementById(BADGE_ID);
    var unread = 0;
    state.items.forEach(function (n) { if (!n.is_read) unread++; });
    if (badge) {
      badge.textContent = unread > 99 ? '99+' : String(unread);
      badge.hidden = unread === 0;
    }
    var cnt = document.getElementById('notifUnreadCount');
    if (cnt) cnt.textContent = unread ? String(unread) : '';
    return unread;
  }

  /* ───────────────────────────── data ───────────────────────────── */
  function subscribeRealtime() {
    var c = client();
    if (!c || !state.uid) return;
    if (state.subscribed && state.channelUid === state.uid) return;
    unsubscribeRealtime();
    try {
      state.channel = c.channel('notif:' + state.uid)
        .on('postgres_changes', {
          event: 'INSERT', schema: 'public', table: TABLE,
          filter: 'user_auth_id=eq.' + state.uid
        }, function (payload) {
          if (payload && payload.new) onIncoming(payload.new, true);
        })
        .subscribe(function (status) {
          state.subscribed = status === 'SUBSCRIBED';
        });
      state.channelUid = state.uid;
    } catch (e) { state.channel = null; }
  }
  function unsubscribeRealtime() {
    var c = client();
    if (c && state.channel) {
      try { c.removeChannel(state.channel); } catch (e) {}
    }
    state.channel = null;
    state.subscribed = false;
    state.channelUid = '';
  }
  function onIncoming(n, live) {
    if (!n || !n.id || !state.uid || n.user_auth_id !== state.uid) return;
    if (state.known[n.id]) return;
    state.known[n.id] = true;
    state.items.unshift(n);
    state.items.sort(function (a, b) {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
    if (state.items.length > 80) state.items.length = 80;
    updateBadge();
    var drawer = document.getElementById(DRAWER_ID);
    var open = drawer && !drawer.classList.contains('hidden');
    if (live) {
      try { if (typeof navigator === 'undefined' || navigator.onLine !== false) toastFromNotification(n); } catch (e) {}
    }
    if (open) {
      renderList();
      markReadSoon([n]);
    }
  }
  function markReadSoon(rows) {
    var c = client();
    if (!c || !state.uid) return;
    var ids = (rows || state.items).filter(function (n) { return !n.is_read; }).map(function (n) { return n.id; });
    if (!ids.length) return;
    ids.forEach(function (id) {
      state.items.forEach(function (n) { if (n.id === id) n.is_read = true; });
      var el = document.querySelector('.notif-item[data-notif-id="' + id + '"]');
      if (el) el.classList.remove('is-unread');
    });
    updateBadge();
    try {
      c.from(TABLE).update({ is_read: true }).in('id', ids).eq('user_auth_id', state.uid).then(function () {});
    } catch (e) {}
  }
  function loadNotifications() {
    var c = client();
    var uid = state.uid;
    if (!uid) { state.items = []; renderList(); updateBadge(); return Promise.resolve(); }
    if (!c) { renderList(); return Promise.resolve(); }
    return c.from(TABLE).select('*').eq('user_auth_id', uid).order('created_at', { ascending: false }).limit(80)
      .then(function (res) {
        if (state.uid !== uid) return;
        if (res && res.error) {
          var list = document.getElementById(LIST_ID);
          if (list && !state.items.length) list.innerHTML = '<div class="notif-empty">⚠️ Could not load notifications.<br><span>Check your connection and open the bell again.</span></div>';
          return;
        }
        var rows = (res && res.data) || [];
        var firstLoad = Object.keys(state.known).length === 0;
        state.items = rows;
        rows.forEach(function (n) { state.known[n.id] = true; });
        updateBadge();
        var drawer = document.getElementById(DRAWER_ID);
        if (drawer && !drawer.classList.contains('hidden')) renderList();
        // on a later refresh, toast rows that appeared since the last check
        if (!firstLoad) {
          rows.forEach(function (n) {
            if (!n.is_read && n._fresh === undefined && !n.__seen) { /* handled below */ }
          });
        }
      }).catch(function () {});
  }
  function pollTick() {
    if (!state.uid || document.hidden) return;
    var c = client();
    if (!c) return;
    c.from(TABLE).select('*').eq('user_auth_id', state.uid).order('created_at', { ascending: false }).limit(20)
      .then(function (res) {
        if (!res || res.error || !Array.isArray(res.data)) return;
        var fresh = [];
        res.data.forEach(function (n) {
          if (!state.known[n.id]) { state.known[n.id] = true; fresh.push(n); }
        });
        if (!fresh.length) return;
        fresh.reverse().forEach(function (n) { onIncoming(n, true); });
      }).catch(function () {});
  }
  function ensureSession() {
    var uid = state.uid;
    if (!uid || state.sessionSent[uid]) return Promise.resolve();
    state.sessionSent[uid] = true;
    return getToken().then(function (token) {
      if (!token) return;
      return callFn('session', {}, token).then(function (res) {
        if (res.ok && res.body && res.body.type === 'welcome') {
          // Realtime may not be enabled yet, so refresh the feed once.
          setTimeout(function () { if (state.uid === uid) api.loadNotifications(); }, 400);
        } else if (res.ok && state.uid === uid) {
          // Existing users: clear any stale welcome-back notification from the feed.
          api.loadNotifications();
        }
      });
    });
  }
  function refreshAuth() {
    var u = currentAuthUser();
    if (u && u.id) {
      if (state.uid !== u.id) {
        state.uid = u.id;
        state.name = u.name || u.first || '';
        state.known = {};
        state.items = [];
        state.sessionSent = {};
      }
      subscribeRealtime();
      ensureSession();
      api.loadNotifications();
      return;
    }
    // no AUTH_USER yet: ask the Supabase session directly (covers slow boot)
    var c = client();
    if (!c) return;
    c.auth.getSession().then(function (r) {
      var s = r && r.data && r.data.session;
      var su = s && s.user;
      if (su && su.id) {
        var m = su.user_metadata || {};
        var nm = String(m.full_name || m.name || m.user_name || (su.email ? su.email.split('@')[0] : '') || '').trim();
        state.uid = su.id;
        state.name = nm;
        subscribeRealtime();
        ensureSession();
        api.loadNotifications();
      } else if (state.uid) {
        // signed out
        state.uid = '';
        state.name = '';
        state.items = [];
        state.known = {};
        unsubscribeRealtime();
        updateBadge();
        renderList();
      }
    }).catch(function () {});
  }
  function startPolling() {
    if (state.pollTimer) return;
    state.pollTimer = setInterval(pollTick, POLL_MS);
  }

  /* ───────────────────────────── public API ───────────────────────────── */
  var api = {
    init: function () {
      if (state.inited) return this;
      state.inited = true;
      ensureDrawer();
      ensureToastHost();
      this.setupTopBarBell();
      this.updateOfflineGuestNotice();
      window.addEventListener('online', function () { api.updateOfflineGuestNotice(); });
      window.addEventListener('offline', function () { api.updateOfflineGuestNotice(); });
      startPolling();
      window.fardinNotificationCenter = api;
      var self = this;
      document.addEventListener('fardin:auth-changed', function () {
        setTimeout(function () { refreshAuth(); }, 0);
      });
      var c = client();
      if (c && c.auth && typeof c.auth.onAuthStateChange === 'function') {
        try {
          c.auth.onAuthStateChange(function (evt) {
            if (evt === 'SIGNED_IN' || evt === 'SIGNED_OUT' || evt === 'USER_UPDATED') {
              setTimeout(function () { refreshAuth(); }, 0);
            }
          });
        } catch (e) {}
      }
      setTimeout(function () { refreshAuth(); }, 300);
      return this;
    },
    setupTopBarBell: function () {
      var bell = document.getElementById('topNotifBtn');
      if (!bell) return;
      bell.onclick = function (e) {
        e.preventDefault();
        api.toggleDrawer();
      };
      bell.setAttribute('aria-haspopup', 'dialog');
    },
    updateOfflineGuestNotice: function () {
      var el = document.getElementById('offlineGuestNotice');
      if (!el) return;
      var offline = (typeof navigator !== 'undefined' && navigator.onLine === false);
      var signedIn = !!(state.user && state.user.id);
      el.hidden = !(offline || (!signedIn && false));
      el.style.display = (offline && !signedIn) ? '' : 'none';
    },
    toggleDrawer: function () {
      var d = document.getElementById(DRAWER_ID);
      if (!d) return;
      if (d.classList.contains('hidden')) api.showDrawer(); else api.hideDrawer();
    },
    showDrawer: function () {
      ensureDrawer();
      var d = document.getElementById(DRAWER_ID);
      if (!d) return;
      d.classList.remove('hidden');
      d.classList.add('visible');
      document.body.classList.add('notif-drawer-open');
      api.loadNotifications().then(function () {
        renderList();
        markReadSoon();
      });
    },
    hideDrawer: function () {
      var d = document.getElementById(DRAWER_ID);
      if (!d) return;
      d.classList.remove('visible');
      d.classList.add('hidden');
      document.body.classList.remove('notif-drawer-open');
    },
    loadNotifications: function () { return loadNotifications(); },
    refresh: function () { refreshAuth(); },
    setBadge: function (count) {
      var badge = document.getElementById(BADGE_ID);
      if (!badge) return;
      badge.textContent = count > 99 ? '99+' : String(count);
      badge.hidden = !count;
    },
    sendReply: function (n, text, cb) {
      getToken().then(function (token) {
        if (!token) { cb(false, 'Sign in first.'); return; }
        callFn('reply', { notification_id: n.id, reply_text: text }, token).then(function (res) {
          if (res.ok) { cb(true); return; }
          cb(false, (res.body && res.body.message) || 'Send failed. Try again.');
        });
      });
    },
    deleteNotification: function (id) {
      var c = client();
      if (!c || !state.uid) return Promise.resolve(false);
      return c.from(TABLE).delete().eq('id', id).eq('user_auth_id', state.uid).then(function (res) {
        if (res && res.error) return false;
        state.items = state.items.filter(function (n) { return n.id !== id; });
        delete state.known[id];
        updateBadge();
        renderList();
        return true;
      }).catch(function () { return false; });
    },
    showToast: showToast,
    showDuelToast: duelToast,
    /* Admin panel: broadcast with placeholders resolved. Needs admin PIN +
       Turnstile token. Returns a Promise<{ok, count, message}>. */
    broadcastAdminNotification: function (text, cardNumber, turnstileToken, adminPin) {
      return callFn('broadcast', {
        text: text,
        card_number: cardNumber || '',
        turnstileToken: turnstileToken || '',
        pin: adminPin || ''
      }, '').then(function (res) {
        if (res.ok) {
          api.showToast({ kicker: '📣 BROADCAST SENT', message: 'Sent to ' + (res.body.count || 0) + ' account(s).', type: 'success' });
        } else {
          api.showToast({ kicker: '⚠️ BROADCAST FAILED', message: (res.body && res.body.message) || 'Try again.', type: 'error' });
        }
        return { ok: res.ok, count: res.body && res.body.count, message: (res.body && res.body.message) || '' };
      });
    },
    /* Admin add-card flow: notify all accounts about a new anime card. */
    notifyNewCard: function (cardNumber, animeName, adminPin) {
      return callFn('new-card', {
        card_number: cardNumber,
        anime_name: animeName || '',
        pin: adminPin || ''
      }, '').then(function (res) {
        return { ok: res.ok, count: res.body && res.body.count, message: (res.body && res.body.message) || '' };
      });
    },
    /* Admin panel helper: resolve <#226> and <card_number> from the card list. */
    resolveBroadcastText: function (text, cardNumberInput) {
      var cards = {};
      var maxNo = 0;
      try {
        Array.prototype.forEach.call(document.querySelectorAll('.card'), function (c) {
          var b = c.querySelector('.badge');
          var t = c.querySelector('.title');
          if (!b || !t) return;
          var no = parseInt(String(b.textContent || '').replace(/\D/g, ''), 10);
          if (!no) return;
          cards[no] = String(t.textContent || '').trim();
          if (no > maxNo) maxNo = no;
        });
      } catch (e) {}
      var cardNo = String(cardNumberInput || '').replace(/\D/g, '') || (maxNo ? String(maxNo) : '');
      var missing = [];
      var out = String(text || '').replace(/<#(\d+)>/g, function (m, n) {
        var name = cards[parseInt(n, 10)];
        if (!name) { missing.push(m); return m; }
        return name;
      }).replace(/<card_number>/gi, cardNo || '<card_number>');
      return { text: out, cardNumber: cardNo, missing: missing };
    },
    /* Admin panel Turnstile helper (explicit render). Site key matches the
       existing challenge-admin widget. */
    TURNSTILE_SITE_KEY: '0x4AAAAAAFdDwRBQYy3Tl_Od',
    TURNSTILE_SRC: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
  };

  window.fardinNotificationCenter = api;
  window.fardinNotify = api;

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(function () { api.init(); }, 60);
  } else {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { api.init(); }, 60); });
  }
  // ESC closes the drawer
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') api.hideDrawer();
  });
})();
