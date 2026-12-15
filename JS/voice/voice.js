/* ══════════════════════════════════════════════════════════════════
   VOICE CONTROL SYSTEM — English Only (Fardin's Anime Hub)
   Isolated, additive, hands-free site navigation and action control.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__voiceLoaded__) return;
  window.__voiceLoaded__ = true;

  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var supported = !!SR;
  var lang = 'en-US';

  var rec = null;
  var listening = false;
  var running = false;
  var restartTimer = null;
  var stopRequested = false;

  /* ── DOM ───────────────────────────────────────────────────── */
  var island = document.createElement('div');
  island.className = 'voice-island';
  island.setAttribute('role', 'status');
  island.setAttribute('aria-live', 'polite');
  island.innerHTML =
    '<span class=\"voice-island-wave\" aria-hidden=\"true\"><i></i><i></i><i></i><i></i><i></i></span>' +
    '<span class=\"voice-island-dot\" aria-hidden=\"true\"></span>' +
    '<span id=\"voiceIslandText\">Voice off</span>' +
    '<button type=\"button\" class=\"voice-island-close\" id=\"voiceIslandClose\" aria-label=\"Close voice\">&times;</button>';
  document.body.appendChild(island);

  var panel = document.createElement('div');
  panel.id = 'voiceAvatarPanel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Voice Control');
  panel.innerHTML =
    '<div class=\"vc-head\">' +
      '<div class=\"vc-avatar\" aria-hidden=\"true\">' +
        '<svg width=\"54\" height=\"54\" viewBox=\"0 0 64 64\" style=\"display:block;width:100%;height:100%;\">' +
          '<defs>' +
            '<linearGradient id=\"vcHair\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#e2e8f0\"/><stop offset=\"100%\" stop-color=\"#94a3b8\"/></linearGradient>' +
            '<linearGradient id=\"vcBand\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#3b82f6\"/><stop offset=\"100%\" stop-color=\"#1d4ed8\"/></linearGradient>' +
          '</defs>' +
          '<path d=\"M20 8c-6 0-10 4-10 10v18s6 12 14 12 14-12 14-12V18c0-6-4-10-10-10z\" fill=\"url(#vcHair)\"/>' +
          '<circle cx=\"32\" cy=\"26\" r=\"13\" fill=\"#fafafa\" stroke=\"#cbd5e1\" stroke-width=\"1\"/>' +
          '<ellipse cx=\"26\" cy=\"24\" rx=\"2.4\" ry=\"3\" fill=\"#3b82f6\"/>' +
          '<ellipse cx=\"38\" cy=\"24\" rx=\"2.4\" ry=\"3\" fill=\"#3b82f6\"/>' +
          '<circle cx=\"26\" cy=\"24\" r=\"0.9\" fill=\"white\"/>' +
          '<circle cx=\"38\" cy=\"24\" r=\"0.9\" fill=\"white\"/>' +
          '<path d=\"M22 30q6 4 12 0\" stroke=\"#ef4444\" stroke-width=\"2\" stroke-linecap=\"round\" fill=\"none\"/>' +
          '<path d=\"M8 30c0-4 2-8 6-8\" stroke=\"url(#vcBand)\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/>' +
          '<path d=\"M56 30c0-4-2-8-6-8\" stroke=\"url(#vcBand)\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/>' +
          '<path d=\"M14 26c0-6 4-10 10-10s10 4 10 10\" stroke=\"url(#vcBand)\" stroke-width=\"4\" fill=\"none\" stroke-linecap=\"round\"/>' +
          '<path d=\"M46 24l-2 8\" stroke=\"#64748b\" stroke-width=\"3\" stroke-linecap=\"round\"/>' +
          '<circle cx=\"44\" cy=\"34\" r=\"1.5\" fill=\"#94a3b8\"/>' +
        '</svg>' +
      '</div>' +
      '<div class=\"vc-head-meta\">' +
        '<div class=\"vc-title\">VOICE CONTROL</div>' +
        '<div class=\"vc-sub\" id=\"vcSub\">Listening…</div>' +
      '</div>' +
      '<button type=\"button\" class=\"vc-close\" id=\"vcClose\" aria-label=\"Close\">&times;</button>' +
    '</div>' +
    '<div class=\"vc-heard\" id=\"vcHeard\"></div>' +
    '<div class=\"vc-actions\">' +
      '<button type=\"button\" class=\"vc-mic-btn\" id=\"vcMicBtn\">🎙️ Start Listening</button>' +
      '<button type=\"button\" class=\"vc-off-btn\" id=\"vcOffBtn\">OFF</button>' +
    '</div>' +
    '<form class=\"vc-text-row\" id=\"vcTextForm\">' +
      '<input class=\"vc-text-input\" id=\"vcTextInput\" type=\"text\" autocomplete=\"off\" placeholder=\"Type command here…\" aria-label=\"Text command\">' +
      '<button type=\"submit\" class=\"vc-text-btn\">Run</button>' +
    '</form>' +
    '<div class=\"vc-hints\">' +
      '<b>Try saying:</b> “Open Wish List” · “Go to card 177” · “Hide Stickman” · “Toggle Duel Mode” · “Duel Blue Lock vs MF Ghost” · “Open Sudoku” · “Go Home” · “Light theme” · “Search One Piece” · “Voice off”' +
    '</div>';
  document.body.appendChild(panel);

  var islandText = island.querySelector('#voiceIslandText');
  var subEl = panel.querySelector('#vcSub');
  var heardEl = panel.querySelector('#vcHeard');
  var micBtn = panel.querySelector('#vcMicBtn');

  /* ── Island status ─────────────────────────────────────────── */
  var islandHideTimer = null;
  function setIsland(state, text) {
    island.className = 'voice-island is-show' + (state ? ' is-' + state : '');
    if (text) islandText.textContent = text;
    if (subEl) subEl.textContent = text || '';
    panel.classList.toggle('is-listening', state === 'listening');
    micBtn.classList.toggle('is-live', listening);
    micBtn.textContent = listening ? '⏹️ Stop Listening' : '🎙️ Start Listening';
    if (islandHideTimer) { clearTimeout(islandHideTimer); islandHideTimer = null; }
    if (state === 'success') {
      islandHideTimer = setTimeout(function () {
        if (!listening) island.classList.remove('is-show');
      }, 2200);
    }
  }
  function hideIsland() {
    island.classList.remove('is-show');
    island.className = 'voice-island';
  }
  function say(txt) {
    try {
      if (!('speechSynthesis' in window)) return;
      loadVoices();
      var u = new SpeechSynthesisUtterance(txt);
      u.lang = 'en-US';
      u.rate = 1.08;
      u.pitch = 1.3;
      u.volume = 1;
      var v = pickCuteVoice();
      if (v) u.voice = v;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  /* ── Cute spoken voice (female, slightly higher pitch) ─────── */
  var _voices = [];
  function loadVoices() {
    try { _voices = window.speechSynthesis.getVoices() || []; } catch (e) {}
  }
  if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
  function pickCuteVoice() {
    var prefs = ['female','woman','girl','samantha','karen','ava','emma','olivia','sophia','isabella','mia','zira','hazel','heather','salli','joanna','ivy','kimberly'];
    var match = function (v) { return ((v.name || '') + ' ' + (v.lang || '')).toLowerCase(); };
    for (var p = 0; p < prefs.length; p++) {
      for (var i = 0; i < _voices.length; i++) {
        var m = match(_voices[i]);
        if (m.indexOf(prefs[p]) !== -1 && (/^en-/).test(_voices[i].lang || '')) return _voices[i];
      }
    }
    for (var i = 0; i < _voices.length; i++) {
      if ((/^en-/).test(_voices[i].lang || '')) return _voices[i];
    }
    return null;
  }

  /* ── Recognition lifecycle ─────────────────────────────────── */
  function buildRecognition() {
    if (!supported) return null;
    var r = new SR();
    r.lang = lang;
    r.continuous = false;
    r.interimResults = true;
    r.maxAlternatives = 5;

    r.onstart = function () {
      running = true;
      if (listening) setIsland('listening', 'Listening… speak now');
    };
    r.onresult = function (ev) {
      var candidates = [];
      var interimText = '';
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var res = ev.results[i];
        if (res.isFinal) {
          for (var a = 0; a < res.length; a++) {
            var alt = res[a];
            var t = alt && alt.transcript ? String(alt.transcript).trim() : '';
            if (t) candidates.push({ text: t, confidence: typeof alt.confidence === 'number' ? alt.confidence : 0 });
          }
        } else {
          interimText += res[0].transcript;
        }
      }
      if (interimText.trim()) {
        heardEl.textContent = '“' + interimText.trim() + '”';
        setIsland('listening', interimText.trim().slice(0, 60));
      }
      if (candidates.length) {
        var finalText = pickBestCommandText(candidates);
        heardEl.textContent = '“' + finalText.trim() + '”';
        setIsland('working', 'Processing command…');
        executeCommand(finalText);
      }
    };
    r.onerror = function (ev) {
      running = false;
      var err = (ev && ev.error) || '';
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        stopVoice(false);
        panel.classList.add('is-open');
        setIsland('error', 'Mic permission denied — use text box below');
        say('Microphone permission denied. Please use the text box.');
      } else if (err === 'audio-capture') {
        stopVoice(false);
        panel.classList.add('is-open');
        setIsland('error', 'No microphone found — use text fallback');
      } else if (err === 'no-speech') {
        if (listening) setIsland('listening', 'Listening again…');
      } else if (err === 'aborted') {
        /* intentional */
      } else if (listening && !stopRequested) {
        scheduleRestart();
      }
    };
    r.onend = function () {
      running = false;
      if (listening && !stopRequested) scheduleRestart();
      else if (!listening) { micBtn.textContent = '🎙️ Start Listening'; micBtn.classList.remove('is-live'); }
    };
    return r;
  }

  function scheduleRestart() {
    if (restartTimer) return;
    restartTimer = setTimeout(function () {
      restartTimer = null;
      if (listening && !stopRequested && !running) startCapture();
    }, 300);
  }

  function startCapture() {
    if (!supported) return;
    if (!rec) rec = buildRecognition();
    try { rec.lang = lang; rec.start(); }
    catch (e) {}
  }

  function startVoice(fromSidebar) {
    if (!supported) {
      openPanel();
      setIsland('error', 'Speech Recognition not supported in this browser — use text commands');
      try { document.getElementById('vcTextInput').focus(); } catch (e) {}
      return;
    }
    listening = true;
    stopRequested = false;
    panel.classList.remove('is-open');
    setIsland('listening', 'Listening… speak now');
    startCapture();
    if (fromSidebar) say('Voice control active. Listening.');
  }

  function stopVoice(announce) {
    listening = false;
    stopRequested = true;
    if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
    if (rec && running) { try { rec.stop(); } catch (e) {} }
    running = false;
    micBtn.classList.remove('is-live');
    micBtn.textContent = '🎙️ Start Listening';
    panel.classList.remove('is-listening');
    if (announce) {
      setIsland('success', 'Voice off');
      say('Voice control stopped.');
    }
  }

  /* ── Panel open/close ──────────────────────────────────────── */
  function openPanel() {
    panel.classList.add('is-open');
    if (!listening) setIsland('', 'Voice Control');
  }
  function closePanel() {
    panel.classList.remove('is-open');
    /* Voice keeps running (island only) while listening; when idle, hide island too. */
    if (!listening) hideIsland();
  }
  function togglePanel() {
    if (listening) { stopVoice(true); hideIsland(); return; }
    if (panel.classList.contains('is-open')) { closePanel(); return; }
    openPanel();
  }

  /* ── Command execution ─────────────────────────────────────── */
  function norm(s) {
    return (s || '').toLowerCase()
      .replace(/[!?,;:'\"“”‘’()[\\]{}]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function call(fn) { if (typeof fn === 'function') fn(); }
  function clickEl(sel) {
    var el = document.querySelector(sel);
    if (el) { el.click(); return true; }
    return false;
  }

  function findCardByTitle(query) {
    var q = norm(query).replace(/\s+/g, '');
    if (!q) return null;
    var cards = document.querySelectorAll('#grid .card');
    var best = null, bestScore = -1;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var t = (c.querySelector('.title') || {}).textContent ||
               c.getAttribute('data-anime') || c.getAttribute('data-title') ||
               (c.querySelector('[data-title]') || {}).getAttribute('data-title') ||
               (c.querySelector('.card-title,.anime-title,h3') || {}).textContent || '';
      var tn = norm(t).replace(/\s+/g, '');
      if (!tn) continue;
      var score = 0;
      if (tn === q) score = 100;
      else if (tn.indexOf(q) !== -1 || q.indexOf(tn) !== -1) score = 80;
      else {
        var words = norm(query).split(' ').filter(function (w) { return w.length > 2; });
        var hit = 0;
        words.forEach(function (w) { if (tn.indexOf(w) !== -1) hit++; });
        score = words.length ? Math.round((hit / words.length) * 60) : 0;
      }
      if (score > bestScore) { bestScore = score; best = c; }
    }
    return bestScore >= 40 ? best : null;
  }

  function goToCard(num) {
    if (typeof window.goHome === 'function') window.goHome();
    var cards = document.querySelectorAll('#grid .card');
    for (var i = 0; i < cards.length; i++) {
      var numEl = cards[i].querySelector('.number');
      var n = numEl ? parseInt((numEl.textContent || '').replace(/\D/g, ''), 10) : 0;
      if (n === num) {
        cards[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
        cards[i].classList.add('vc-card-flash');
        setTimeout(function (c) { c.classList.remove('vc-card-flash'); }, 2600, cards[i]);
        return true;
      }
    }
    return false;
  }

  function runDuelBetween(a, b) {
    var DS = window.DuelSystem;
    if (!DS || typeof DS.toggle !== 'function' || !DS.state) {
      setIsland('error', 'Duel system not found');
      return false;
    }
    if (typeof window.goHome === 'function') window.goHome();
    if (!DS.state.isActive) {
      DS.toggle();
      if (!DS.state.isActive) {
        setIsland('error', 'Duel only activates on Home page');
        return false;
      }
    }
    var c1 = findCardByTitle(a), c2 = findCardByTitle(b);
    if (!c1 || !c2) {
      setIsland('error', 'Duel: "' + (c1 ? '' : a) + (c1 || c2 ? '' : ' / ') + (c2 ? '' : b) + '" card not found');
      return false;
    }
    [c1, c2].forEach(function (card, idx) {
      setTimeout(function () {
        card.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      }, 350 + idx * 450);
    });
    setIsland('success', '⚔️ Duel: ' + a + ' vs ' + b);
    say('Duel started.');
    return true;
  }

  var gameAliases = {
    'quest': 'quest', 'anime quest': 'quest', 'trivia': 'quest',
    'tournament': 'tournament', 'bracket': 'tournament', 'anime tournament': 'tournament',
    'guess the anime': 'card', 'guess anime': 'card', 'guess': 'card', 'clues': 'card',
    'guess the character': 'character', 'character': 'character', 'shadow': 'character',
    'emoji': 'emoji', 'emoji anime': 'emoji',
    'true or false': 'truefalse', 'truefalse': 'truefalse', 'facts': 'truefalse',
    'title scramble': 'scramble', 'scramble': 'scramble',
    'initials': 'initials', 'initials challenge': 'initials',
    'memory': 'memory', 'anime memory': 'memory',
    'timeline': 'timeline', 'timeline rush': 'timeline',
    'duel rush': 'fight', 'anime duel rush': 'fight', 'fight': 'fight', 'duel game': 'fight',
    'strongest': 'power', 'strongest round': 'power', 'power': 'power', 'power fight': 'power',
    'genre rush': 'genre', 'genre game': 'genre',
    'arcade': 'arcade', 'action arcade': 'arcade',
    'relic hunt': 'relic', 'relic': 'relic',
    'chakra tug of war': 'tug', 'tug of war': 'tug', 'tug': 'tug',
    'kunai': 'kunai', 'kunai reflex duel': 'kunai',
    'tic tac toe': 'ttt', 'tic tac': 'ttt', 'tictac': 'ttt', 'ttt': 'ttt',
    'emoji quote duel': 'quote', 'quote duel': 'quote', 'quote': 'quote',
    'relic dash': 'relicdash', 'relicdash': 'relicdash',
    'aura seal': 'auraseal', 'auraseal': 'auraseal',
    'twin orb': 'twinorb', 'twinorb': 'twinorb',
    'rune grid': 'runegrid', 'runegrid': 'runegrid', 'rune': 'runegrid',
    'sudoku': 'ciphergrid', 'cipher grid': 'ciphergrid', 'ciphergrid': 'ciphergrid', 'anime sudoku': 'ciphergrid',
    'tenfold': 'tenfold', 'fate dice': 'fatedice', 'fatedice': 'fatedice', 'dice': 'fatedice',
    'stampede': 'stampede', 'triple seal': 'tripleseal', 'tripleseal': 'tripleseal',
    'frame shift': 'frameshift', 'frameshift': 'frameshift', 'slide puzzle': 'frameshift',
    'barrier clash': 'barrierclash', 'barrierclash': 'barrierclash',
    'quad seal': 'quadseal', 'quadseal': 'quadseal',
    'wordle': 'wordle', 'word game': 'wordle'
  };
  function gameKeyFromText(txt) {
    var t = norm(txt);
    if (!t) return null;
    var compact = t.replace(/\s+/g, '');
    var keys = Object.keys(gameAliases);
    var i, k;
    for (i = 0; i < keys.length; i++) {
      k = keys[i];
      if (t === k || compact === k.replace(/\s+/g, '')) return gameAliases[k];
    }
    for (i = 0; i < keys.length; i++) {
      k = keys[i];
      if ((' ' + t + ' ').indexOf(' ' + k + ' ') !== -1) return gameAliases[k];
    }
    for (i = 0; i < keys.length; i++) {
      k = keys[i];
      var toks = k.split(' ');
      var all = toks.every(function (tok) { return hasWord(t, tok); });
      if (all) return gameAliases[k];
    }
    return null;
  }
  function openGameByName(q) {
    var key = gameKeyFromText(q);
    call(window.openGamesHub);
    if (key && window.AnimeGames && typeof window.AnimeGames._openGameScreen === 'function') {
      setTimeout(function () { window.AnimeGames._openGameScreen(key); }, 450);
    }
  }

  /* ── fuzzy / typo-tolerant matching ────────────────────────── */
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j, cost;
    for (i = 0; i <= m; i++) { d[i] = []; d[i][0] = i; }
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) {
      for (j = 1; j <= n; j++) {
        cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      }
    }
    return d[m][n];
  }
  function hasWord(s, word) {
    var toks = s.split(' ').filter(Boolean), i;
    for (i = 0; i < toks.length; i++) {
      if (toks[i] === word) return true;
    }
    return false;
  }
  function fuzzyWordIn(s, word) {
    if (word.length < 3) return hasWord(s, word);
    var toks = s.split(' ').filter(Boolean), i, t, allow;
    for (i = 0; i < toks.length; i++) {
      t = toks[i];
      if (t.length < 3) continue;
      if (t.charAt(0) !== word.charAt(0)) continue;
      if (Math.abs(t.length - word.length) > 1) continue;
      allow = word.length >= 7 ? 2 : 1;
      if (lev(t, word) <= allow) return true;
    }
    return false;
  }
  function hasFuzzy(s, words) {
    return words.some(function (entry) {
      var parts = entry.split(' '), k;
      for (k = 0; k < parts.length; k++) {
        if (!hasWord(s, parts[k]) && !fuzzyWordIn(s, parts[k])) return false;
      }
      return true;
    });
  }
  function phraseScore(s, phrase) {
    var p = norm(phrase);
    if (!p) return 0;
    var toks = s.split(' ').filter(Boolean);
    var ptoks = p.split(' ').filter(Boolean);
    var i, ok;
    if ((' ' + s + ' ').indexOf(' ' + p + ' ') !== -1) return 100 + ptoks.length * 10;
    ok = 0;
    for (i = 0; i < ptoks.length; i++) {
      if (toks.indexOf(ptoks[i]) !== -1) ok++;
    }
    if (ptoks.length && ok === ptoks.length) return 80 + ptoks.length * 10;
    ok = 0;
    for (i = 0; i < ptoks.length; i++) {
      if (hasWord(s, ptoks[i]) || fuzzyWordIn(s, ptoks[i])) ok++;
    }
    if (ptoks.length && ok === ptoks.length) return 45 + ptoks.length * 5;
    return 0;
  }
  function numberWordsToDigits(s) {
    var words = {
      'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
      'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
      'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15,
      'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19,
      'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50, 'sixty': 60,
      'seventy': 70, 'eighty': 80, 'ninety': 90, 'hundred': 100
    };
    if (!/[a-z]/.test(s)) return s;
    var parts = s.split(' ');
    var out = [], i = 0;
    var isNumWord = function (w) { return Object.prototype.hasOwnProperty.call(words, w); };
    while (i < parts.length) {
      if (!isNumWord(parts[i])) { out.push(parts[i]); i++; continue; }
      var j = i, current = 0;
      while (j < parts.length && isNumWord(parts[j])) {
        if (parts[j] === 'hundred') current = (current || 1) * 100;
        else current += words[parts[j]];
        j++;
      }
      var prev = i > 0 ? parts[i - 1] : '';
      var next = j < parts.length ? parts[j] : '';
      var inCardContext = prev === 'card' || prev === 'number' || next === 'card' || next === 'number';
      if (inCardContext) out.push(String(current));
      else for (var k = i; k < j; k++) out.push(parts[k]);
      i = j;
    }
    return out.join(' ');
  }

  /* ── Command vocabulary for best-transcript picking ────────── */
  var commandVocabulary = [
    'voice off', 'voice on', 'voice control', 'stop voice', 'start voice',
    'wish list', 'wishlist',
    'tier list', 'tierlist', 'tier maker', 'export png', 'download png', 'new tier', 'add tier',
    'stickman', 'stickmen', 'stick men',
    'go to card', 'go to card', 'card number', 'jump to card',
    'games hub', 'open games',
    'tournament', 'bracket',
    'anime of the year', 'award', 'awards',
    'top five', 'top 5',
    'hot takes', 'hot take',
    'random pick', 'use random pick',
    'ai chat', 'chat with ai',
    'anime quest', 'tour guide', 'top secrets',
    'duel leaderboard', 'leaderboard',
    'light theme', 'light mode', 'dark theme', 'dark mode',
    'side menu', 'sidebar', 'menu',
    'sign in', 'signin', 'login', 'sign out', 'signout', 'logout', 'account',
    'suggestion box', 'suggestion', 'feedback',
    'analysis', 'analytics', 'charts', 'stats',
    'install app', 'install', 'pwa',
    'search', 'find', 'look for',
    'waifu', 'waifus',
    'home',
    'quest', 'trivia', 'guide', 'walkthrough',
    'owner', 'about', 'trivia',
    'reload', 'refresh', 'restart',
    'scroll top', 'go to top', 'go top', 'scroll bottom', 'go to bottom', 'go bottom',
    'close menu', 'close sidebar', 'close modal',
    'close',
    'swing',
    'duel', 'battle', 'versus', 'vs',
    'random'
  ];
  (function () {
    if (window.AnimeGames && Array.isArray(window.AnimeGames.games)) {
      window.AnimeGames.games.forEach(function (g) {
        if (g && g.title) commandVocabulary.push(norm(g.title));
        if (g && g.key) commandVocabulary.push(norm(g.key));
      });
    }
    Object.keys(gameAliases).forEach(function (a) { commandVocabulary.push(norm(a)); });
  })();
  function topPhraseScore(t) {
    var best = 0, i, sc;
    for (i = 0; i < commandVocabulary.length; i++) {
      sc = phraseScore(t, commandVocabulary[i]);
      if (sc > best) best = sc;
    }
    return best;
  }
  function pickBestCommandText(candidates) {
    if (!candidates || !candidates.length) return '';
    var first = candidates[0];
    var firstT = norm(first.text);
    var firstPhrase = topPhraseScore(firstT);
    var firstScore = firstPhrase + (first.confidence || 0) * 20;
    var best = first, bestScore = firstScore;
    var i, c, t, ph, sc;
    for (i = 1; i < candidates.length; i++) {
      c = candidates[i];
      t = norm(c.text);
      ph = topPhraseScore(t);
      if (ph <= 0) continue;
      sc = ph + (c.confidence || 0) * 20 + (firstPhrase >= 100 ? 0 : (i === 1 ? 2 : 0));
      if (sc > bestScore) { bestScore = sc; best = c; }
    }
    return best.text;
  }

  /* ── Command execution ─────────────────────────────────────── */
  function executeCommand(raw) {
    var s = numberWordsToDigits(norm(raw));
    /* split duel keyword when glued to a card name: "ghostvs blue" → "ghost vs blue" */
    s = s
      .replace(/(\w)(vs|versus)(?=\s|$)/gi, '$1 $2')
      .replace(/(^|\s)(vs|versus)(\w)/gi, '$1$2 $3');
    if (!s) return false;
    var ok = function (msg) { setIsland('success', msg); say(msg.replace(/[⚔🎙✨]/g, '').trim()); };
    var fail = function (msg) { setIsland('error', msg); };

    /* voice on/off */
    if (hasFuzzy(s, ['voice off', 'voice stop', 'stop voice']) || s === 'off') {
      stopVoice(true); return true;
    }
    if (hasFuzzy(s, ['voice on', 'start voice', 'show voice', 'voice control'])) {
      startVoice(false); return true;
    }

    /* duel between */
    var duelMatch = s.match(/(.+?)\s+(?:vs|versus|and)\s+(.+?)(?:\s+duel|\s+battle|$)/);
    var wantsDuel = hasFuzzy(s, ['duel', 'battle']);
    if (wantsDuel && duelMatch) {
      var a = duelMatch[1].replace(/^(?:anime\s+)?duel\s*/, '').trim();
      var b = duelMatch[2].trim();
      if (runDuelBetween(a, b)) return true;
      return true;
    }

    /* wish list */
    if (hasFuzzy(s, ['wish list', 'wishlist']) || (hasFuzzy(s, ['wish']) && hasFuzzy(s, ['open', 'show']))) {
      if (window.__wishlist && typeof window.__wishlist.open === 'function') { window.__wishlist.open(); ok('Wish List opened'); }
      else if (clickEl('#wishlistBtn')) ok('Wish List opened');
      else { fail('Wish List not found'); }
      return true;
    }
    if (hasFuzzy(s, ['add wish', 'wish add']) || (hasFuzzy(s, ['wish']) && hasFuzzy(s, ['add', 'save']))) {
      if (window.__wishlist && typeof window.__wishlist.open === 'function') { window.__wishlist.open(); ok('Wish List opened — click heart on any card'); }
      else if (clickEl('#wishlistBtn')) ok('Wish List opened — click heart on any card');
      else fail('Wish List not found');
      return true;
    }

    /* stickmen */
    if (hasFuzzy(s, ['stickman', 'stickmen'])) {
      if (window.Stickmen) {
        if (hasFuzzy(s, ['hide', 'off', 'disable']) && !hasFuzzy(s, ['swing'])) {
          window.Stickmen.suppress(); ok('Stickmen hidden');
        } else if (hasFuzzy(s, ['show', 'on', 'enable'])) {
          window.Stickmen.resume(); ok('Stickmen shown');
        } else {
          ok('Stickmen: say hide or show');
        }
      } else fail('Stickmen system not available');
      return true;
    }
    if (hasFuzzy(s, ['swing'])) {
      var sw = document.getElementById('smSwingToggle');
      if (sw) { sw.click(); ok('Swing toggled'); } else if (clickEl('#smSwingToggle')) ok('Swing toggled');
      else fail('Swing control not found');
      return true;
    }

    /* go to card number */
    var cardMatch = s.match(/(\d+)\s*(?:number|card)/) || s.match(/card\s*(\d+)/);
    if (cardMatch && (hasFuzzy(s, ['card']) && hasFuzzy(s, ['go', 'jump', 'scroll', 'show', 'open', 'to']) || hasFuzzy(s, ['card number']))) {
      var n = parseInt(cardMatch[1], 10);
      if (goToCard(n)) ok('Jumped to card #' + n);
      else fail('Card #' + n + ' not found');
      return true;
    }

    /* direct game name ("open sudoku") — wins even without the word game */
    var directGame = gameKeyFromText(s);
    if (directGame && directGame !== 'tournament' && directGame !== 'quest') {
      openGameByName(s); ok('Opening ' + directGame + '…'); return true;
    }

    /* games */
    if (hasFuzzy(s, ['games hub']) || ((hasWord(s, 'game') || hasWord(s, 'games')) && !directGame)) {
      call(window.openGamesHub); ok('Games Hub opened');
      return true;
    }
    if (hasWord(s, 'game') || hasWord(s, 'games')) {
      var gname = s.replace(/.*?(?:open|play)\s*/, '').replace(/\b(games?|the)\b/g, '').trim();
      if (!gname || gname === s) gname = s;
      openGameByName(gname); ok((gname || 'Game') + ' opening…');
      return true;
    }

    /* tournament */
    if (hasFuzzy(s, ['tournament', 'bracket'])) {
      if (window.openTournament) { window.openTournament(); ok('Tournament opened'); }
      else if (clickEl('#tourGuideBtn') || clickEl('#tierNavBtn')) ok('Tournament not directly available — try Tier List');
      else fail('Tournament not found');
      return true;
    }

    /* navigation — most specific first, so nothing matches an earlier
       command by accident */
    if (hasFuzzy(s, ['duel leaderboard', 'leaderboard'])) { call(window.showDuelLeaderboard); ok('Duel Leaderboard opened'); return true; }
    if (hasFuzzy(s, ['top five', 'top 5'])) { if (clickEl('#topFiveSideBtn')) ok('Top 5 Picks opened'); else fail('Top 5 not found'); return true; }
    if (hasFuzzy(s, ['anime of the year', 'award', 'awards'])) { call(window.showAllAwardWinners); ok('Anime of the Year opened'); return true; }
    if (hasFuzzy(s, ['hot takes', 'hot take'])) { if (clickEl('#hotTakesBtn')) ok('Hot Takes opened'); else fail('Hot Takes not found'); return true; }
    if (hasFuzzy(s, ['random pick']) || (hasWord(s, 'random') && hasFuzzy(s, ['pick', 'anime', 'start']))) {
      var mood = s.match(/\b(happy|sad|action|romance|comedy|exciting|chill|any)\b/);
      if (mood && typeof window.pickByMood === 'function') window.pickByMood(mood[1]);
      else call(window.openRandomPick);
      ok('Random Pick started'); return true;
    }
    if (hasFuzzy(s, ['home']) && hasFuzzy(s, ['go', 'open', 'show', 'take', 'back'])) { call(window.goHome); ok('Went home'); return true; }
    if (hasFuzzy(s, ['waifu', 'waifus'])) { call(window.openWaifus); ok('Waifu gallery opened'); return true; }
    if (hasFuzzy(s, ['tier list', 'tierlist', 'tier maker'])) {
      if (window.TierList && typeof window.TierList.open === 'function') { window.TierList.open(); ok('Tier List Maker opened'); }
      else if (clickEl('#tierNavBtn')) ok('Tier List Maker opened');
      else fail('Tier List not found');
      return true;
    }
    var tierAddMatch = s.match(/(?:add|put|place)\s+(.+?)\s+(?:on|to|in)\s+(?:tier\s+)?([sabcdef]|\w+)/i);
    if (tierAddMatch && (hasFuzzy(s, ['tier']) || window.TierList)) {
      var animeTitle = tierAddMatch[1].replace(/^(?:anime|card)\s*/, '').trim();
      var tierName = tierAddMatch[2].toUpperCase().trim();
      if (window.TierList && typeof window.TierList.open === 'function') {
        window.TierList.open();
      } else {
        clickEl('#tierNavBtn');
      }
      setTimeout(function () {
        var successMsg = 'Added ' + animeTitle + ' to tier ' + tierName;
        if (window.TierList && window.TierList.assign && window.TierList.cards) {
          var foundId = null;
          var low = animeTitle.toLowerCase();
          Object.keys(window.TierList.cards).forEach(function (cid) {
            if (!foundId && window.TierList.cards[cid] && window.TierList.cards[cid].title && window.TierList.cards[cid].title.toLowerCase().indexOf(low) > -1) foundId = cid;
          });
          if (!foundId) {
            // try MAIN grid as fallback
            var gridCards = document.querySelectorAll('#grid .card');
            for (var gi = 0; gi < gridCards.length; gi++) {
              var gt = gridCards[gi].querySelector('.title');
              if (gt && gt.textContent.trim().toLowerCase().indexOf(low) > -1) {
                foundId = gridCards[gi].getAttribute('data-id') || gridCards[gi].getAttribute('data-anime') || gi + 1;
                break;
              }
            }
          }
          if (foundId) {
            window.TierList.assign(String(foundId), tierName);
          } else {
            window.TierList.addCustom(animeTitle, '');
            // native addCustom puts in top tier — remap by moving last custom to requested tier if needed
            setTimeout(function () {
              if (window.TierList.state && window.TierList.assign) {
                var stt = window.TierList.state();
                if (stt && stt.custom) {
                  var ckeys = Object.keys(stt.custom);
                  var lastC = ckeys[ckeys.length - 1];
                  if (lastC && tierName !== (stt.order && stt.order[0])) {
                    window.TierList.assign(String(lastC), tierName);
                  }
                }
              }
            }, 60);
          }
        }
      }, 200);
      ok('Added ' + animeTitle + ' to tier ' + tierName);
      return true;
    }
    /* tier exports & removals */
    if (hasFuzzy(s, ['download tier', 'export tier', 'download png', 'export png']) || (hasFuzzy(s, ['tier']) && hasFuzzy(s, ['download', 'export', 'save', 'png']))) {
      if (window.TierList && typeof window.TierList.exportPng === 'function') window.TierList.exportPng();
      else {
        var exBtn = document.querySelector('[data-act="export"], [data-act="export2"]');
        if (exBtn) exBtn.click();
        else clickEl('#tierNavBtn');
      }
      ok('Tier PNG download started');
      return true;
    }
    if (hasFuzzy(s, ['add tier', 'new tier']) || (hasFuzzy(s, ['tier']) && hasFuzzy(s, ['add', 'new']))) {
      var addTierBtn = document.querySelector('[data-act="addtier"], .tl2-addtier');
      if (addTierBtn) { addTierBtn.click(); ok('New tier added'); }
      else fail('Add tier button not found — open Tier List first');
      return true;
    }
    var tierRemoveMatch = s.match(/(?:remove|delete)\s+(.+?)\s+(?:from\s+)?tier\s*([sabcdef])/i) || s.match(/(?:remove|delete)\s+(.+?)\s+from\s+([sabcdef])\s+tier/i);
    if (tierRemoveMatch) {
      var remTitle = tierRemoveMatch[1].trim();
      var remTier = (tierRemoveMatch[2] || '').toUpperCase().trim();
      if (window.TierList && window.TierList.assign && window.TierList.cards) {
        var rid = null;
        var rlow = remTitle.toLowerCase();
        Object.keys(window.TierList.cards).forEach(function (cid) {
          if (!rid && window.TierList.cards[cid] && window.TierList.cards[cid].title && window.TierList.cards[cid].title.toLowerCase().indexOf(rlow) > -1) rid = cid;
        });
        if (rid) { window.TierList.assign(String(rid), null); ok('Removed ' + remTitle + ' from tier ' + remTier); }
        else fail('"' + remTitle + '" not found in Tier List');
      } else fail('Tier List not available');
      return true;
    }
    if (hasFuzzy(s, ['ai chat', 'chat with ai', 'open chat', 'show chat'])) { if (clickEl('#aiChatMenuBtn')) ok('AI Chat opened'); else fail('AI Chat not found'); return true; }
    if (hasFuzzy(s, ['analysis', 'analytics', 'charts', 'stats'])) { if (clickEl('#analysisSideBtn')) ok('Analysis opened'); else fail('Analysis not found'); return true; }
    if (hasFuzzy(s, ['anime quest', 'quest']) || (hasWord(s, 'trivia') && hasFuzzy(s, ['open', 'play', 'start', 'anime']))) { if (clickEl('#animeQuestBtn')) ok('Anime Quest opened'); else fail('Anime Quest not found'); return true; }
    if (hasFuzzy(s, ['tour guide', 'walkthrough']) || (hasWord(s, 'tour') && hasFuzzy(s, ['guide', 'start', 'open', 'show']))) { if (clickEl('#tourGuideBtn')) ok('Tour Guide started'); else fail('Tour Guide not found'); return true; }
    if (hasFuzzy(s, ['suggestion', 'suggest', 'feedback'])) { call(window.openSuggestion); ok('Suggestion Box opened'); return true; }
    if (hasFuzzy(s, ['top secrets', 'secrets'])) { if (clickEl('#topSecretsBtn')) ok('Top Secrets opened'); else fail('Top Secrets not found'); return true; }
    if (hasFuzzy(s, ['owner info', 'about the owner', 'owner']) || (hasWord(s, 'about') && hasFuzzy(s, ['owner', 'fardin', 'site']))) { call(window.openOwnerInfo); ok('Owner info opened'); return true; }
    if (hasFuzzy(s, ['duel'])) {
      var DS2 = window.DuelSystem;
      if (DS2 && DS2.state && DS2.state.isActive) { DS2.toggle(); ok('Duel closed'); }
      else if (DS2) { DS2.toggle(); ok('Duel Mode active — select 2 cards'); }
      else fail('Duel system not found');
      return true;
    }

    /* search */
    var searchMatch = s.match(/(?:search|find|look for)\s+(?:for\s+)?(.+)/);
    if (searchMatch) {
      var q = searchMatch[1].trim();
      var box = document.getElementById('searchBox') || document.querySelector('#searchBox, .search-wrap input, input[type="search"]');
      if (box) {
        box.value = q;
        box.dispatchEvent(new Event('input', { bubbles: true }));
        box.dispatchEvent(new Event('change', { bubbles: true }));
        ok('Searched for "' + q + '"');
      } else fail('Search box not found');
      return true;
    }

    /* genre filters */
    if ((hasFuzzy(s, ['filter', 'genre']) || (hasWord(s, 'show') && hasFuzzy(s, ['movies', 'filter']))) && (hasFuzzy(s, ['action', 'adventure', 'comedy', 'isekai', 'sports', 'romcom', 'romance', 'sci-fi', 'sci fi', 'historical', 'history', 'dark', 'horror', 'slice', 'life', 'psychological', 'movie']))) {
      var genres = ['Action', 'Adventure', 'Comedy', 'Isekai', 'Sports', 'Romcom', 'Slice of Life', 'Psychological', 'Movie', 'Sci-Fi', 'Historical', 'Dark / Horror'];
      for (var g = 0; g < genres.length; g++) {
        if (s.indexOf(norm(genres[g])) !== -1) {
          if (typeof filterTopFive === 'function') { filterTopFive(genres[g]); ok('Filtered Top 5 by ' + genres[g]); }
          else { clickEl('#topFiveSideBtn'); setTimeout(function(){ filterTopFive(genres[g]); }, 200); }
          return true;
        }
      }
    }

    /* theme & scroll */
    if (hasFuzzy(s, ['light theme', 'light mode'])) {
      document.body.classList.add('theme-light');
      try { localStorage.setItem('themeMode', 'light'); } catch (e) {}
      ok('Light theme activated'); return true;
    }
    if (hasFuzzy(s, ['dark theme', 'dark mode'])) {
      document.body.classList.remove('theme-light');
      try { localStorage.setItem('themeMode', 'dark'); } catch (e) {}
      ok('Dark theme activated'); return true;
    }
    if (hasFuzzy(s, ['scroll top', 'scroll up', 'top', 'go top'])) { window.scrollTo({ top: 0, behavior: 'smooth' }); ok('Scrolled to top'); return true; }
    if (hasFuzzy(s, ['scroll bottom', 'scroll down', 'bottom', 'go bottom'])) { window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); ok('Scrolled to bottom'); return true; }
    /* close menu / sidebar / modal — specific before generic close */
    if ((hasFuzzy(s, ['close menu', 'close sidebar']) || (hasWord(s, 'close') && hasFuzzy(s, ['menu', 'sidebar'])))) {
      call(window.closeMenu); ok('Menu closed'); return true;
    }
    if ((hasFuzzy(s, ['close modal']) || (hasWord(s, 'close') && (hasFuzzy(s, ['modal', 'random', 'popup'])))) && typeof window.closeRandomPick === 'function' && document.getElementById('randomModal') && document.getElementById('randomModal').classList.contains('open')) {
      window.closeRandomPick(); ok('Closed'); return true;
    }
    if (hasFuzzy(s, ['close']) && !hasFuzzy(s, ['voice', 'stickman', 'menu', 'sidebar'])) {
      if (typeof window.closeRandomPick === 'function' && document.getElementById('randomModal') && document.getElementById('randomModal').classList.contains('open')) {
        window.closeRandomPick(); ok('Closed'); return true;
      }
      var closers = document.querySelectorAll('.wl-close, .modal-close, .close-btn, [data-close]');
      for (var ci = 0; ci < closers.length; ci++) {
        var vis = closers[ci].offsetParent !== null;
        if (vis) { closers[ci].click(); ok('Closed'); return true; }
      }
      fail('Nothing to close'); return true;
    }

    /* menu / sidebar */
    if (hasFuzzy(s, ['menu', 'sidebar', 'side menu'])) {
      if (hasFuzzy(s, ['open', 'show'])) { call(window.openMenu); ok('Menu opened'); }
      else if (hasFuzzy(s, ['close', 'hide'])) { call(window.closeMenu); ok('Menu closed'); }
      else { call(window.openMenu); ok('Menu toggled'); }
      return true;
    }

    /* account / login */
    if (hasFuzzy(s, ['login', 'sign in', 'signin'])) {
      if (typeof window.openLoginPage === 'function') { window.openLoginPage('in'); ok('Login opened'); }
      else if (clickEl('#accountBtn')) ok('Account menu opened');
      else fail('Login not found');
      return true;
    }
    if (hasFuzzy(s, ['logout', 'sign out', 'signout'])) {
      if (clickEl('#accountPopBtn')) ok('Logged out');
      else fail('Logout button not found');
      return true;
    }
    if (hasFuzzy(s, ['account', 'profile']) && (hasFuzzy(s, ['open', 'show', 'my']))) {
      if (clickEl('#accountBtn')) ok('Account menu opened');
      else fail('Account not found');
      return true;
    }

    /* install app / PWA */
    if (hasFuzzy(s, ['install', 'pwa', 'app']) && hasFuzzy(s, ['add', 'install'])) {
      var ib = document.getElementById('installAppBtn');
      if (ib && !ib.hidden) { ib.click(); ok('Install prompt shown'); }
      else ok('App already installed or not available');
      return true;
    }

    /* reload / refresh */
    if (hasFuzzy(s, ['reload', 'refresh', 'restart'])) {
      ok('Reloading page');
      setTimeout(function () { location.reload(); }, 300);
      return true;
    }

    /* fallback */
    setIsland('error', 'Command not recognized: "' + raw.trim().slice(0, 40) + '"');
    say('Sorry, I did not understand that command.');
    return false;
  }

  /* ── Wiring ────────────────────────────────────────────────── */
  panel.querySelector('#vcClose').addEventListener('click', closePanel);
  panel.querySelector('#vcOffBtn').addEventListener('click', function () { stopVoice(true); });
  micBtn.addEventListener('click', function () {
    if (listening) {
        stopVoice(true);
        hideIsland();
    } else {
        startVoice(false);
    }
  });
  island.querySelector('#voiceIslandClose').addEventListener('click', function () { stopVoice(true); });

  panel.querySelector('#vcTextForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = document.getElementById('vcTextInput');
    var v = inp.value.trim();
    if (!v) return;
    heardEl.textContent = '“' + v + '”';
    inp.value = '';
    setIsland('working', 'Processing…');
    executeCommand(v);
  });

  window.startVoiceControl = togglePanel;
  window.toggleVoiceControl = togglePanel;
  window.VoiceControl = {
    start: function () { startVoice(false); },
    stop: function () { stopVoice(true); },
    togglePanel: togglePanel,
    execute: executeCommand,
    isSupported: supported,
    isListening: function () { return listening; }
  };

  var st = document.createElement('style');
  st.textContent = '.vc-card-flash{outline:3px solid #ffd700 !important;outline-offset:3px;box-shadow:0 0 28px rgba(255,215,0,.65) !important;}';
  document.head.appendChild(st);
})();
