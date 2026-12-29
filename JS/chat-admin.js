/* ==========================================================================
   CHAT TO ADMIN — page logic
   - checks the Supabase login session (same project as the main site)
   - sends the message to the new "message-admin" Edge Function
   - keeps a small local log of what this device sent
   ========================================================================== */
(function () {
  'use strict';
  var AUTH_URL = 'https://ldzlefdklcgvqcbqibtt.supabase.co';
  var AUTH_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkemxlZmRrbGNndnFjYnFpYnR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwMzk1OTAsImV4cCI6MjA5NjYxNTU5MH0.X3TGuLIpjrnPXMgCv4ZKIIjB6pItPgkdebf4JPdhuYs';
  var FN = AUTH_URL + '/functions/v1/message-admin';
  var LOG_KEY = 'fardin_admin_chat_log_v1';
  var MAX_LEN = 1500;

  var $ = function (id) { return document.getElementById(id); };
  var sb = null;
  var current = null; /* { id, email, name, avatar } */
  var sending = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function show(state) {
    ['caLoading', 'caLogin', 'caChat'].forEach(function (id) {
      var el = $(id);
      if (el) el.classList.toggle('on', id === state);
    });
  }
  function fmtTime(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }
  function readLog() {
    try {
      var a = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function writeLog(list) {
    try { localStorage.setItem(LOG_KEY, JSON.stringify(list.slice(-30))); } catch (e) {}
  }
  var serverLog = null; /* null = use the local log only */
  var pollTimer = null;

  function renderLog() {
    var box = $('caLog');
    if (!box) return;
    var list = Array.isArray(serverLog) ? serverLog : readLog();
    box.innerHTML = list.map(function (m) {
      var html = '<div class="ca-item">' +
        '<div class="ca-msg"><p>' + esc(m.text) + '</p><small>SENT · ' + esc(fmtTime(m.at)) + '</small></div>';
      if (m.reply) {
        html += '<div class="ca-reply"><span class="ca-reply-who">FARDIN · ADMIN</span>' +
          '<p>' + esc(m.reply) + '</p><small>REPLIED · ' + esc(fmtTime(m.repliedAt)) + '</small></div>';
      }
      html += '</div>';
      return html;
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  async function loadHistory() {
    if (!current) return;
    var token = await getToken();
    if (!token) return;
    try {
      var r = await fetch(FN, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: AUTH_ANON,
          Authorization: 'Bearer ' + token
        },
        body: JSON.stringify({ action: 'history' })
      });
      var j = null;
      try { j = await r.json(); } catch (e) {}
      if (r.ok && j && j.ok && Array.isArray(j.messages)) {
        serverLog = j.messages.map(function (m) {
          return { id: m.id, text: m.message, at: m.at, reply: m.reply || '', repliedAt: m.repliedAt || '' };
        });
        renderLog();
      }
    } catch (e) {}
  }

  function startPolling() {
    if (pollTimer) return;
    pollTimer = setInterval(function () {
      if (document.hidden || !current) return;
      loadHistory();
    }, 15000);
  }
  function setIdentity(user) {
    var m = (user && user.user_metadata) || {};
    var fn = String(m.first_name || '').trim();
    var ln = String(m.last_name || '').trim();
    var name = String(m.full_name || m.name || m.user_name || ((fn || ln) ? (fn + ' ' + ln).trim() : '') || '').trim();
    var avatar = String(m.avatar_url || m.picture || '').trim();
    current = {
      id: String(user.id || ''),
      email: String(user.email || '').trim(),
      name: name || (user.email ? String(user.email).split('@')[0] : 'Player'),
      avatar: /^https:\/\//i.test(avatar) ? avatar : ''
    };
    var nameEl = $('caName');
    var mailEl = $('caMail');
    var avaEl = $('caAva');
    if (nameEl) nameEl.textContent = current.name;
    if (mailEl) mailEl.textContent = current.email || '';
    if (avaEl) {
      if (current.avatar) avaEl.innerHTML = '<img src="' + esc(current.avatar) + '" alt=""/>';
      else avaEl.textContent = (current.name.charAt(0) || '?').toUpperCase();
    }
    var ta = $('caMessage');
    if (ta) ta.placeholder = 'Write your message to Fardin, ' + current.name + '…';
  }

  function setStatus(text, kind) {
    var el = $('caStatus');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'ca-status' + (kind ? ' is-' + kind : '');
  }

  function updateCount() {
    var ta = $('caMessage');
    var c = $('caCount');
    if (!ta || !c) return;
    var n = ta.value.length;
    c.textContent = n + ' / ' + MAX_LEN;
    c.classList.toggle('is-over', n > MAX_LEN);
  }

  async function getToken() {
    if (!sb) return '';
    try {
      var r = await sb.auth.getSession();
      return (r && r.data && r.data.session && r.data.session.access_token) || '';
    } catch (e) { return ''; }
  }

  async function send() {
    if (sending) return;
    var ta = $('caMessage');
    var btn = $('caSend');
    if (!ta) return;
    var text = String(ta.value || '').trim();
    if (!text) { setStatus('Write a message first.', 'bad'); try { ta.focus(); } catch (e) {} return; }
    if (text.length > MAX_LEN) { setStatus('Message is too long (max ' + MAX_LEN + ' characters).', 'bad'); return; }
    if (!current) { setStatus('Please log in again.', 'bad'); show('caLogin'); return; }
    sending = true;
    if (btn) btn.disabled = true;
    setStatus('Sending to admin…', '');
    var token = await getToken();
    if (!token) {
      sending = false;
      if (btn) btn.disabled = false;
      setStatus('Your login expired. Please log in again on the main site.', 'bad');
      return;
    }
    var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
    try {
      var r = await fetch(FN, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: AUTH_ANON,
          Authorization: 'Bearer ' + token
        },
        body: JSON.stringify({ action: 'send', message: text }),
        signal: ctrl ? ctrl.signal : undefined
      });
      var j = null;
      try { j = await r.json(); } catch (e) {}
      if (r.ok && j && j.ok) {
        var log = readLog();
        var entry = { id: j.id || '', text: text, at: j.sentAt || new Date().toISOString() };
        log.push(entry);
        writeLog(log);
        if (serverLog) serverLog.push({ id: entry.id, text: text, at: entry.at, reply: '', repliedAt: '' });
        renderLog();
        ta.value = '';
        updateCount();
        setStatus('Message sent to admin ✓', 'ok');
        loadHistory();
      } else {
        setStatus((j && j.message) || 'Could not send the message. Please try again.', 'bad');
      }
    } catch (e) {
      if (e && e.name === 'AbortError') setStatus('The chat service is not responding. Please try again later.', 'bad');
      else setStatus('Network error. Check your connection and try again.', 'bad');
    }
    if (timer) clearTimeout(timer);
    sending = false;
    if (btn) btn.disabled = false;
  }

  function wire() {
    var ta = $('caMessage');
    var btn = $('caSend');
    if (ta) {
      ta.addEventListener('input', function () {
        updateCount();
        if (ta.value.length <= MAX_LEN) setStatus('');
      });
      ta.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          send();
        }
      });
    }
    if (btn) btn.onclick = send;
    updateCount();
    renderLog();
  }

  function boot() {
    wire();
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && current) loadHistory();
    });
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      show('caLogin');
      return;
    }
    try {
      sb = window.supabase.createClient(AUTH_URL, AUTH_ANON, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
    } catch (e) {
      show('caLogin');
      return;
    }
    sb.auth.getSession().then(function (r) {
      var session = r && r.data && r.data.session;
      if (session && session.user) {
        setIdentity(session.user);
        show('caChat');
        renderLog();
        loadHistory();
        startPolling();
        var ta = $('caMessage');
        if (ta) setTimeout(function () { try { ta.focus(); } catch (e) {} }, 60);
      } else {
        show('caLogin');
      }
    }).catch(function () { show('caLogin'); });
    try {
      sb.auth.onAuthStateChange(function (_ev, session) {
        if (session && session.user) {
          setIdentity(session.user);
          if (!$('caChat').classList.contains('on')) { show('caChat'); renderLog(); loadHistory(); startPolling(); }
        } else {
          current = null;
          show('caLogin');
        }
      });
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
