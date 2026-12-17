/* ══════════════════════════════════════════════════════════════════
   VOICE CONTROL SYSTEM — Multilingual Bangla/English (Fardin's Anime Hub)
   Isolated, additive, hands-free site navigation and action control.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__voiceLoaded__) return;
  window.__voiceLoaded__ = true;

  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var supported = !!SR;
  var lang = localStorage.getItem('voiceLang') || 'bn-BD'; /* Default to bn-BD for multilingual support */

  var rec = null;
  var listening = false;
  var running = false;
  var isPaused = false;
  var restartTimer = null;
  var silenceTimer = null;
  var stopRequested = false;

  /* ── Context Memory ────────────────────────────────────────── */
  var context = {
    lastCommand: '',
    lastTarget: null,
    activeView: 'home',
    history: []
  };

  /* ── Phonetic / Fuzzy Matcher & Constraints (Injected) ── */
  (function() {
    var s1 = document.createElement('script');
    s1.src = 'JS/voice/voice-fuzzy.js?v=202612170002';
    document.head.appendChild(s1);
    var s2 = document.createElement('script');
    s2.src = 'JS/voice/voice-constraints.js?v=202612170002';
    document.head.appendChild(s2);
  })();

  /* ── Voice Control settings state ── */
  var settingsState = JSON.parse(localStorage.getItem('voiceSettings') || '{}');
  settingsState = Object.assign({
    voiceName: 'Default',
    avatarIndex: 0,
    avatarSrc: null,
    avatarKind: 'default', /* default | waifu | anilist */
    customName: '',
    voiceIndex: 0,
    islandPreset: 'rasengan',
    customAvatars: [],
    replyVoice: true,
    idleTimeout: 15,
    autoListen: false,
    savedAt: null
  }, settingsState);
  if (!Array.isArray(settingsState.customAvatars)) settingsState.customAvatars = [];
  if (typeof settingsState.replyVoice !== 'boolean') settingsState.replyVoice = true;
  if (!settingsState.idleTimeout) settingsState.idleTimeout = 15;
  if (typeof settingsState.autoListen !== 'boolean') settingsState.autoListen = false;

  /* ── DOM ───────────────────────────────────────────────────── */
  var island = document.createElement('div');
  island.className = 'voice-island';
  island.id = 'voiceIsland';
  island.setAttribute('role', 'status');
  island.setAttribute('aria-live', 'polite');
  island.innerHTML =
    '<span class="voice-island-dot" aria-hidden="true"></span>' +
    '<span class="voice-island-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
    '<span id="voiceIslandText">Voice off</span>' +
    '<span class="voice-island-avatar" id="voiceIslandAvatar" aria-hidden="true"></span>' +
    '<button type="button" class="voice-island-close" id="voiceIslandClose" aria-label="Close voice">&times;</button>';
  document.body.appendChild(island);

  /* Dragging state */
  var drag = { active: false, x: 0, y: 0, offX: 0, offY: 0 };

  var panel = document.createElement('div');
  panel.id = 'voiceAvatarPanel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Voice Control');
  panel.innerHTML =
    '<div class="vc-head">' +
      '<div class="vc-avatar" aria-hidden="true">' +
        '<svg width="54" height="54" viewBox="0 0 64 64" style="display:block;width:100%;height:100%;">' +
          '<defs>' +
            '<linearGradient id="vcHair" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e2e8f0"/><stop offset="100%" stop-color="#94a3b8"/></linearGradient>' +
            '<linearGradient id="vcBand" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient>' +
          '</defs>' +
          '<path d="M20 8c-6 0-10 4-10 10v18s6 12 14 12 14-12 14-12V18c0-6-4-10-10-10z" fill="url(#vcHair)"/>' +
          '<circle cx="32" cy="26" r="13" fill="#fafafa" stroke="#cbd5e1" stroke-width="1"/>' +
          '<ellipse cx="26" cy="24" rx="2.4" ry="3" fill="#3b82f6"/>' +
          '<ellipse cx="38" cy="24" rx="2.4" ry="3" fill="#3b82f6"/>' +
          '<circle cx="26" cy="24" r="0.9" fill="white"/>' +
          '<circle cx="38" cy="24" r="0.9" fill="white"/>' +
          '<path d="M22 30q6 4 12 0" stroke="#ef4444" stroke-width="2" stroke-linecap="round" fill="none"/>' +
          '<path d="M8 30c0-4 2-8 6-8" stroke="url(#vcBand)" stroke-width="5" fill="none" stroke-linecap="round"/>' +
          '<path d="M56 30c0-4-2-8-6-8" stroke="url(#vcBand)" stroke-width="5" fill="none" stroke-linecap="round"/>' +
          '<path d="M14 26c0-6 4-10 10-10s10 4 10 10" stroke="url(#vcBand)" stroke-width="4" fill="none" stroke-linecap="round"/>' +
          '<path d="M46 24l-2 8" stroke="#64748b" stroke-width="3" stroke-linecap="round"/>' +
          '<circle cx="44" cy="34" r="1.5" fill="#94a3b8"/>' +
        '</svg>' +
      '</div>' +
      '<div class="vc-head-meta">' +
        '<div class="vc-title"><span class="vc-title-main">Voice Control</span> <span class="vc-name-tag" id="vcNameTag">(Default)</span></div>' +
        '<div class="vc-sub" id="vcSub">Ready · tap Start or type a command</div>' +
      '</div>' +
      '<div class="vc-head-controls">' +
        '<button type="button" class="vc-settings-btn" id="vcSettingsBtn" title="Live Graphic Mode" aria-label="Live Graphic Mode"><span class="vc-settings-ico" aria-hidden="true">⚙</span><span class="vc-settings-label">Live Graphic Mode</span></button>' +
        '<button type="button" class="vc-close" id="vcClose" aria-label="Close">&times;</button>' +
      '</div>' +
    '</div>' +
    '<div class="vc-heard" id="vcHeard"></div>' +
    '<div class="vc-actions">' +
      '<button type="button" class="vc-mic-btn" id="vcMicBtn">▶ Start</button>' +
      '<button type="button" class="vc-off-btn" id="vcOffBtn" aria-pressed="false">OFF</button>' +
    '</div>' +
    '<form class="vc-text-row" id="vcTextForm">' +
      '<input class="vc-text-input" id="vcTextInput" type="text" autocomplete="off" placeholder="Type a command…" aria-label="Text command">' +
      '<button type="submit" class="vc-text-btn">RUN</button>' +
    '</form>' +
    '<div class="vc-quick" aria-label="Quick commands">' +
      '<button type="button" class="vc-quick-btn" data-cmd="go home">Home</button>' +
      '<button type="button" class="vc-quick-btn" data-cmd="open wish list">Wish List</button>' +
      '<button type="button" class="vc-quick-btn" data-cmd="open games hub">Games</button>' +
      '<button type="button" class="vc-quick-btn" data-cmd="open tier list">Tier List</button>' +
      '<button type="button" class="vc-quick-btn" data-cmd="light theme">Light Theme</button>' +
      '<button type="button" class="vc-quick-btn" data-cmd="voice off">Voice Off</button>' +
    '</div>' +
    '<div class="vc-lang-row">' +
      '<span class="vc-lang-label">Command in Bangla / English:</span>' +
      '<div class="vc-lang-btns">' +
        '<button type="button" class="vc-lang-btn' + (lang === 'bn-BD' ? ' is-active' : '') + '" data-lang="bn-BD">বাংলা / English</button>' +
        '<button type="button" class="vc-lang-btn' + (lang === 'en-US' ? ' is-active' : '') + '" data-lang="en-US">English</button>' +
      '</div>' +
    '</div>' +
    '<div class="vc-hints"><b>Try:</b> “Open Wish List” · “Go Home” · “Go to card 177” · “Open Sudoku” · “Light theme” · “Voice off”</div>';
  document.body.appendChild(panel);

  /* ── Settings pop-up (Live Graphic Mode) ── */
  var ANILIST_API = 'https://graphql.anilist.co';
  var settings = document.createElement('div');
  settings.className = 'vc-settings-overlay';
  settings.innerHTML = `
    <div class="vc-settings-pop">
      <div class="vc-settings-header">
        <div class="vc-settings-title">Customize Your Voice Control</div>
        <div class="vc-settings-sub">Live Graphic Mode</div>
        <button type="button" class="vc-settings-close" id="vcSettingsClose" aria-label="Close settings">&times;</button>
      </div>

      <div class="vc-section" id="vcSecAvatar">
        <div class="vc-section-title">01 · Voice Name &amp; Avatar</div>
        <div class="vc-name-row">
          <span class="vc-name-label">Voice name:</span>
          <input type="text" class="vc-name-input" id="vcNameInput" placeholder="Custom voice name" autocomplete="off">
        </div>
        <div class="vc-section-note">Pick an avatar — “Default” is shown underneath each. Add more from the Waifu List or AniList below.</div>
        <div class="vc-avatars" id="vcAvatars"></div>
        <div class="vc-opt-row">
          <button type="button" class="vc-opt-btn" id="vcOptWaifu">💖 Choose from Waifu List</button>
          <button type="button" class="vc-opt-btn" id="vcOptAniList">🎴 AniList Avatar Fetch</button>
        </div>
        <div class="vc-anilist-picker" id="vcAniListPicker" hidden>
          <div class="vc-picker-head">
            <input type="text" class="vc-name-input" id="vcAniQuery" placeholder="Search AniList characters (Gojo, Naruto, Hinata…)" autocomplete="off">
            <button type="button" class="vc-opt-btn is-accent" id="vcAniSearchBtn">Search</button>
            <button type="button" class="vc-opt-btn" id="vcAniCloseBtn">Close</button>
          </div>
          <div class="vc-anilist-grid" id="vcAniGrid"></div>
          <div class="vc-picker-foot">
            <span class="vc-picker-status" id="vcAniStatus"></span>
            <button type="button" class="vc-opt-btn" id="vcAniMoreBtn" hidden>Load more</button>
          </div>
        </div>
        <div class="vc-name-row vc-custom-name-row">
          <span class="vc-name-label">Custom name:</span>
          <input type="text" class="vc-name-input" id="vcCustomNameInput" placeholder="e.g. Gojo, Madara — replaces the default name" autocomplete="off">
        </div>
      </div>

      <div class="vc-section" id="vcSecVoice">
        <div class="vc-section-title">02 · Voice Selection</div>
        <div class="vc-section-note">Each voice speaks “This is my voice! Nice to meet you.” Anime-character-mapped — male voices to male characters, female voices to female characters. Test all plays them one by one.</div>
        <div class="vc-voices" id="vcVoices"></div>
        <button type="button" class="vc-test-all" id="vcTestAll">▶ Test all voices</button>
        <details class="vc-voice-setup">
          <summary>🎧 Use real anime character voices (optional setup)</summary>
          <div class="vc-voice-setup-body">
            <p>Every voice falls back to the browser’s built-in Speech Synthesis. To play real character clips (Gojo, Madara, Naruto, Hinata, Alya, Luffy…) instead:</p>
            <ol>
              <li>Save short clips named <code>gojo.mp3</code>, <code>madara.mp3</code>, <code>naruto.mp3</code>, <code>hinata.mp3</code>, <code>alya.mp3</code>, <code>luffy.mp3</code> … inside <code>Assets/Voice/</code>.</li>
              <li>Optional: map custom paths with <code>window.VOICE_CLIPS = { gojo: "Assets/Voice/gojo.mp3", … }</code> before the voice script loads, or set the <code>clip</code> field on an entry in <code>voiceList</code> inside <code>JS/voice/voice.js</code>.</li>
              <li>Press <b>Test</b> — the clip plays first; if it is missing or blocked, the voice automatically falls back to synthesized speech.</li>
            </ol>
            <p class="vc-voice-setup-note">Tip: any TTS-generated character lines you have rights to (for example exported from your own voice tool) work the same way — just point <code>VOICE_CLIPS</code> or <code>clip</code> at the files.</p>
          </div>
        </details>
      </div>

      <div class="vc-section" id="vcSecIsland">
        <div class="vc-section-title">03 · Dynamic Island <span class="vc-badge">26 Anime Presets</span></div>
        <div class="vc-island-intro">Dot on the left (Red = Off · Green = Listening · Yellow = Paused), waveform bars + command in the middle, your avatar + × on the right. Pick any glowing anime-inspired preset.</div>
        <div class="vc-island-grid" id="vcIslandGrid"></div>
      </div>

      <div class="vc-section" id="vcSecExtra">
        <div class="vc-section-title">04 · Extra Options</div>
        <div class="vc-extra-grid">
          <label class="vc-extra-row"><span>🔊 Speak replies aloud (TTS)</span><input type="checkbox" id="vcOptReplyVoice" class="vc-toggle"></label>
          <label class="vc-extra-row"><span>⏱ Idle pause timeout</span>
            <select id="vcOptIdleTimeout" class="vc-select">
              <option value="10">10 seconds</option>
              <option value="15">15 seconds</option>
              <option value="30">30 seconds</option>
              <option value="60">60 seconds</option>
            </select>
          </label>
          <label class="vc-extra-row"><span>🎙 Auto-start listening when opening panel</span><input type="checkbox" id="vcOptAutoListen" class="vc-toggle"></label>
        </div>
      </div>

      <div class="vc-save-row">
        <span class="vc-save-note" id="vcSaveNote">Saved locally · syncs to Supabase when signed in</span>
        <button type="button" class="vc-save-btn" id="vcSaveBtn">SAVE</button>
      </div>
    </div>`;
  document.body.appendChild(settings);

  /* Waifu pick banner + round-frame confirm modal */
  var waifuBanner = document.createElement('div');
  waifuBanner.className = 'vc-waifu-banner';
  waifuBanner.hidden = true;
  waifuBanner.innerHTML =
    '<span>💖 Pick a character card to use as your voice avatar</span>' +
    '<button type="button" class="vc-opt-btn" id="vcWaifuCancelPick">Cancel</button>';
  document.body.appendChild(waifuBanner);

  var waifuConfirm = document.createElement('div');
  waifuConfirm.className = 'vc-waifu-confirm';
  waifuConfirm.hidden = true;
  waifuConfirm.innerHTML =
    '<div class="vc-waifu-confirm-card">' +
      '<div class="vc-confirm-title">Use this avatar?</div>' +
      '<div class="vc-confirm-frame" id="vcWaifuConfirmFrame"></div>' +
      '<div class="vc-confirm-name" id="vcWaifuConfirmName"></div>' +
      '<div class="vc-confirm-actions">' +
        '<button type="button" class="vc-opt-btn" id="vcWaifuConfirmNo">Cancel</button>' +
        '<button type="button" class="vc-opt-btn is-accent" id="vcWaifuConfirmYes">Use Avatar</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(waifuConfirm);


  var islandText = island.querySelector('#voiceIslandText');
  var islandAvatarEl = island.querySelector('#voiceIslandAvatar');
  var subEl = panel.querySelector('#vcSub');
  var heardEl = panel.querySelector('#vcHeard');
  var micBtn = panel.querySelector('#vcMicBtn');
  var offBtn = panel.querySelector('#vcOffBtn');

  /* ── Island Drag & Click to Pause/Resume ─────────────────────── */
  function initIslandEvents() {
    island.addEventListener('click', function (e) {
      if (e.target.closest('#voiceIslandClose')) return;
      if (!listening && !isPaused) return;
      if (isPaused) {
        resumeVoice();
      } else {
        pauseVoice();
      }
    });

    /* Touch & Mouse Dragging */
    function onStart(e) {
      if (e.target.closest('#voiceIslandClose')) return;
      drag.active = true;
      var clientX = e.touches ? e.touches[0].clientX : e.clientX;
      var clientY = e.touches ? e.touches[0].clientY : e.clientY;
      var rect = island.getBoundingClientRect();
      drag.offX = clientX - rect.left;
      drag.offY = clientY - rect.top;
      island.style.transition = 'none';
    }

    function onMove(e) {
      if (!drag.active) return;
      e.preventDefault();
      var clientX = e.touches ? e.touches[0].clientX : e.clientX;
      var clientY = e.touches ? e.touches[0].clientY : e.clientY;
      var x = clientX - drag.offX;
      var y = clientY - drag.offY;
      /* Constrain to screen */
      x = Math.max(10, Math.min(window.innerWidth - island.offsetWidth - 10, x));
      y = Math.max(10, Math.min(window.innerHeight - island.offsetHeight - 10, y));
      island.style.left = x + 'px';
      island.style.top = y + 'px';
      island.style.transform = 'none';
    }

    function onEnd() {
      if (!drag.active) return;
      drag.active = false;
      island.style.transition = '';
    }

    island.addEventListener('mousedown', onStart);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onEnd);

    island.addEventListener('touchstart', onStart, { passive: false });
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onEnd);
  }

  function pauseVoice() {
    isPaused = true;
    listening = false;
    if (rec && running) { try { rec.stop(); } catch (e) {} }
    running = false;
    clearSilenceTimer();
    setIsland('paused', 'Paused (Tap to resume)');
    say('Voice control paused.');
  }

  function resumeVoice() {
    isPaused = false;
    startVoice(false);
  }

  function resetSilenceTimer() {
    clearSilenceTimer();
    if (!listening || isPaused) return;
    silenceTimer = setTimeout(function () {
      if (listening && !isPaused) {
        pauseVoice();
      }
    }, Math.max(5, parseInt(settingsState.idleTimeout, 10) || 15) * 1000);
  }

  function clearSilenceTimer() {
    if (silenceTimer) { clearTimeout(silenceTimer); silenceTimer = null; }
  }
  var islandHideTimer = null;
  function islandDotColor(state) {
    if (state === 'listening') return '#2ee6a8';   /* Green = Listening */
    if (state === 'paused') return '#ffd700';       /* Yellow = Paused */
    if (state === 'working') return '#00f2fe';
    if (state === 'success') return '#2ee6a8';
    return '#ff5c7a';                               /* Red = Off (and errors) */
  }
  function sizeIslandForText(txt) {
    var len = String(txt || '').length;
    var maxW = Math.max(96, Math.min(360, Math.round(28 + len * 8.4)));
    islandText.style.maxWidth = 'min(calc(100vw - 178px), ' + maxW + 'px)';
    island.classList.toggle('is-long-text', len > 34);
  }
  function setIsland(state, text) {
    island.className = 'voice-island is-show' + (state ? ' is-' + state : '');
    if (text !== undefined) {
      islandText.textContent = text || '';
      sizeIslandForText(text || '');
    }
    if (subEl) subEl.textContent = text || '';
    panel.classList.toggle('is-listening', state === 'listening');
    panel.classList.toggle('is-paused', state === 'paused');
    micBtn.classList.toggle('is-live', listening);
    micBtn.textContent = listening && !isPaused ? '⏸ Pause' : (isPaused ? '▶ Resume' : '▶ Start');
    if (offBtn) {
      var on = listening || isPaused || state === 'listening' || state === 'working';
      offBtn.textContent = on ? 'ON' : 'OFF';
      offBtn.classList.toggle('is-on', on);
      offBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    /* apply the chosen Dynamic Island glow preset */
    for (var pi = 0; pi < islandPresets.length; pi++) island.classList.remove(islandPresets[pi].cls);
    var preset = getIslandPreset(settingsState.islandPreset);
    if (preset) {
      island.classList.add(preset.cls);
      applyIslandGlowVars(island, preset);
    }
    var dot = island.querySelector('.voice-island-dot');
    if (dot) {
      var dc = islandDotColor(state);
      dot.style.background = dc;
      dot.style.boxShadow = '0 0 8px ' + dc;
    }
    renderIslandAvatar();
    if (islandHideTimer) { clearTimeout(islandHideTimer); islandHideTimer = null; }
    if (state === 'success' || state === 'off') {
      islandHideTimer = setTimeout(function () {
        if (!listening && !isPaused) island.classList.remove('is-show');
      }, 2400);
    }
  }
  function hideIsland() {
    if (islandHideTimer) { clearTimeout(islandHideTimer); islandHideTimer = null; }
    island.classList.remove('is-show');
    island.className = 'voice-island';
  }

  /* apply chosen avatar to the main header + Dynamic Island */
  function avatarInnerHtml() {
    if ((settingsState.avatarKind === 'waifu' || settingsState.avatarKind === 'anilist') && settingsState.avatarSrc) {
      return '<img src="' + escAttr(settingsState.avatarSrc) + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block">';
    }
    var p = avatarPresets[settingsState.avatarIndex];
    return p ? p.svg : '';
  }
  function applyAvatar() {
    var av = panel.querySelector('.vc-avatar');
    if (av) av.innerHTML = avatarInnerHtml();
    renderIslandAvatar();
  }
  function renderIslandAvatar() {
    if (!islandAvatarEl) return;
    islandAvatarEl.innerHTML = avatarInnerHtml();
  }

  function say(txt) {
    try {
      if (settingsState.replyVoice === false) return;
      if (!('speechSynthesis' in window)) return;
      loadVoices();
      var u = new SpeechSynthesisUtterance(txt);
      var chosen = voiceList[settingsState.voiceIndex] || null;
      var v = chosen ? findSystemVoice(chosen) : null;
      if (!v) v = pickCuteVoice();
      u.lang = (v && v.lang) || 'en-US';
      u.rate = 1.08;
      u.pitch = chosen ? (Number(chosen.pitch) || 1.08) : 1.3;
      u.volume = 1;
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

    var lastWasNoSpeech = false;
    r.onstart = function () {
      running = true;
      lastWasNoSpeech = false;
      resetSilenceTimer();
      if (listening && !isPaused) setIsland('listening', 'Listening… speak now');
    };
    r.onresult = function (ev) {
      lastWasNoSpeech = false;
      resetSilenceTimer();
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
        /* Don't loop: let the 15s silence timer pause the mic instead of
           restarting every ~3 seconds (causes the Pip loop on mobile). */
        lastWasNoSpeech = true;
        running = false;
      } else if (err === 'aborted') {
        /* intentional */
      } else if (listening && !isPaused && !stopRequested) {
        scheduleRestart();
      }
    };
    r.onend = function () {
      running = false;
      if (listening && !isPaused && !stopRequested && !lastWasNoSpeech) {
        scheduleRestart();
      } else if (!listening) {
        micBtn.textContent = isPaused ? '▶ Resume' : '▶ Start';
        micBtn.classList.remove('is-live');
      }
      lastWasNoSpeech = false;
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
    rec.lang = lang; /* dynamic language per settings */
    try { rec.start(); }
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
    isPaused = false;
    panel.classList.remove('is-open');
    setIsland('listening', 'Listening… speak now');
    startCapture();
    if (fromSidebar) say('Voice control active. Listening.');
  }

  function stopVoice(announce) {
    listening = false;
    isPaused = false;
    stopRequested = true;
    if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
    clearSilenceTimer();
    if (rec && running) { try { rec.stop(); } catch (e) {} }
    running = false;
    micBtn.classList.remove('is-live');
    micBtn.textContent = '▶ Start';
    panel.classList.remove('is-listening');
    if (offBtn) {
      offBtn.textContent = 'OFF';
      offBtn.classList.remove('is-on');
      offBtn.setAttribute('aria-pressed', 'false');
    }
    if (announce) {
      setIsland('off', 'Voice off');
      say('Voice control stopped.');
    }
  }

  /* ── Panel open/close ──────────────────────────────────────── */
  function openPanel() {
    panel.classList.add('is-open');
    if (!listening) setIsland('', 'Voice Control');
    if (settingsState.autoListen && supported && !listening && !isPaused) {
      startVoice(false);
    }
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

  /* ── Dynamic Element Recognition ───────────────────────────── */
  function discoverActionableElements() {
    var selectors = 'button, a, input, select, textarea, [onclick], [role="button"], .card, .ag-game-tile';
    var els = Array.from(document.querySelectorAll(selectors));
    var actionables = [];

    els.forEach(function (el) {
      if (el.offsetParent === null) return; /* hidden */
      var text = (el.textContent || el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.value || '').trim();
      if (!text || text.length > 50) return;
      actionables.push({
        element: el,
        text: norm(text),
        rawText: text
      });
    });

    return actionables;
  }

  function matchDynamicElement(query) {
    var actionables = discoverActionableElements();
    var q = norm(query);
    if (!q) return null;

    /* Direct match or includes */
    for (var i = 0; i < actionables.length; i++) {
      var item = actionables[i];
      if (item.text === q || (item.text.length > 3 && q.indexOf(item.text) !== -1)) {
        return item;
      }
    }

    /* Fuzzy match */
    for (var j = 0; j < actionables.length; j++) {
      var item2 = actionables[j];
      if (hasFuzzy(q, [item2.text])) {
        return item2;
      }
    }

    return null;
  }

  /* ── Groq / AI Fallback for Casual Talk & Unmatched Commands ── */
  async function fallbackToAI(rawText) {
    setIsland('working', 'Thinking…');
    try {
      /* Try to use site's existing proxy or direct Groq call */
      var prompt = 'You are the assistant for Fardin\'s Anime Hub. User said: "' + rawText + '".\n' +
        'Recent context: ' + (context.lastCommand || 'none') + ' on ' + context.activeView + ' page.\n' +
        'If this is casual conversation (e.g. hello, how are you, greeting), reply nicely and briefly in the same language (English or Bangla). ' +
        'If it sounds like a site command, explain briefly what to say or perform it.';

      var resText = '';
      if (typeof proxyCall === 'function') {
        var res = await proxyCall('groq', 'chat', {
          messages: [{ role: 'system', content: prompt }]
        });
        if (res && res.ok && res.data && res.data.choices && res.data.choices[0]) {
          resText = res.data.choices[0].message.content;
        }
      }

      /* Fallback to direct fetch if proxy unavailable or failed */
      if (!resText && typeof GROQ_API_KEYS !== 'undefined' && GROQ_API_KEYS && GROQ_API_KEYS[0]) {
        var resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + window.GROQ_API_KEYS[0]
          },
          body: JSON.stringify({
            model: 'qwen/qwen3.8-27b',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 150
          })
        });
        var data = await resp.json();
        if (data && data.choices && data.choices[0]) {
          resText = data.choices[0].message.content;
        }
      }

      if (resText) {
        setIsland('success', resText.slice(0, 60));
        say(resText);
        return true;
      }
    } catch (e) {
      console.warn('AI Fallback error:', e);
    }

    setIsland('error', 'Command not recognized: "' + rawText.trim().slice(0, 40) + '"');
    say('Sorry, I did not understand that command.');
    return false;
  }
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

    /* Record context memory */
    context.lastCommand = s;
    context.history.push(s);
    if (context.history.length > 20) context.history.shift();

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
    if (hasFuzzy(s, ['hot takes', 'hot take'])) { context.activeView = 'hot takes'; if (clickEl('#hotTakesBtn')) ok('Hot Takes opened'); else fail('Hot Takes not found'); return true; }
    if (hasFuzzy(s, ['random pick']) || (hasWord(s, 'random') && hasFuzzy(s, ['pick', 'anime', 'start']))) {
      var mood = s.match(/\b(happy|sad|action|romance|comedy|exciting|chill|any)\b/);
      if (mood && typeof window.pickByMood === 'function') window.pickByMood(mood[1]);
      else call(window.openRandomPick);
      ok('Random Pick started'); return true;
    }
    if (hasFuzzy(s, ['home']) && hasFuzzy(s, ['go', 'open', 'show', 'take', 'back'])) { context.activeView = 'home'; call(window.goHome); ok('Went home'); return true; }
    if (hasFuzzy(s, ['waifu', 'waifus'])) { context.activeView = 'waifus'; call(window.openWaifus); ok('Waifu gallery opened'); return true; }
    if (hasFuzzy(s, ['tier list', 'tierlist', 'tier maker'])) { context.activeView = 'tierlist'; if (window.TierList && typeof window.TierList.open === 'function') { window.TierList.open(); ok('Tier List Maker opened'); }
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

    /* fallback — dynamic element recognition → context memory → AI → fail */
    /* Fuzzy-enhanced command routing with confidence guard & confirmation prompt */
    if (window.FuzzyMatcher) {
      var matches = window.FuzzyMatcher.match(raw, commandVocabulary);
      if (matches[0] && matches[0].score > 0.82) {
        var best = matches[0].candidate;
        if (executeCommand(best)) return true;
      } else if (matches[0] && matches[0].score > 0.55 && window.VoiceConstraints) {
        // Medium confidence / tie: non-blocking confirmation prompt in Dynamic Island
        window.VoiceConstraints.confirmAction(matches[0].candidate, function() {
          executeCommand(matches[0].candidate);
        });
        return true;
      }
    }

    /* Context memory: follow-up like "Close it" on Hot Takes etc. */
    if (hasFuzzy(s, ['close it', 'close this', 'back', 'go back', 'dismiss'])) {
      if (typeof window.closeRandomPick === 'function' && document.getElementById('randomModal') && document.getElementById('randomModal').classList.contains('open')) {
        window.closeRandomPick(); ok('Closed');
      } else if (clickEl('#closeMenu, .side-nav-close, [data-close]') || typeof window.closeMenu === 'function') {
        call(window.closeMenu); ok('Closed');
      } else {
        ok('Nothing to close');
      }
      return true;
    }

    if (hasFuzzy(s, ['hello', 'hi', 'hey', 'কেমন আছো', 'কেমন আছো?', 'আসো জানো আমার জন্য কোন কমান্ড', 'কমান্ড', 'greeting'])) {
      var reply = lang === 'bn-BD' ? 'হ্যালো! আমি ফারদিনের অ্যানিমে হাব ভয়েস কন্ট্রোল। আমাকে কোন পেজ খোলা বা কমান্ড দিতে পারেন।' : 'Hello! I am the voice control for Fardin\'s Anime Hub. Tell me what to open or do.';
      setIsland('success', reply.slice(0, 60));
      say(reply);
      return true;
    }

    /* AI fallback for casual / unmatched commands */
    fallbackToAI(raw);
    return false;
  }

  /* ── Wiring ────────────────────────────────────────────────── */
  initIslandEvents();

  panel.querySelector('#vcClose').addEventListener('click', closePanel);
  offBtn.addEventListener('click', function () {
    if (listening || isPaused) stopVoice(true);
    else startVoice(false);
  });
  micBtn.addEventListener('click', function () {
    if (listening && !isPaused) {
      pauseVoice();
    } else if (isPaused) {
      resumeVoice();
    } else {
      startVoice(false);
    }
  });
  island.querySelector('#voiceIslandClose').addEventListener('click', function (e) {
    e.stopPropagation();
    stopVoice(true);
  });

  /* Quick regular commands */
  panel.querySelectorAll('.vc-quick-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var cmd = btn.getAttribute('data-cmd') || btn.textContent;
      heardEl.textContent = '“' + cmd + '”';
      setIsland('working', 'Processing…');
      executeCommand(cmd);
    });
  });

  /* Language buttons */
  panel.querySelectorAll('.vc-lang-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var l = btn.getAttribute('data-lang');
      if (!l) return;
      lang = l;
      try { localStorage.setItem('voiceLang', l); } catch (e) {}
      panel.querySelectorAll('.vc-lang-btn').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-lang') === l);
      });
      say(l === 'bn-BD' ? 'ভাষা বদল করা হয়েছে,বাংলা/ইংলিশ।' : 'Language switched to English.');
    });
  });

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
    pause: pauseVoice,
    resume: resumeVoice,
    togglePanel: togglePanel,
    execute: executeCommand,
    isSupported: supported,
    isListening: function () { return listening; },
    isPaused: function () { return isPaused; }
  };

  /* ── Settings pop-up wiring ── */
  var settingsOpen = false;

  function escAttr(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function escHtml(s) { return escAttr(s); }
  function displayName() {
    return String(settingsState.customName || settingsState.voiceName || 'Default').trim() || 'Default';
  }
  function updateHeaderName() {
    var tag = document.getElementById('vcNameTag');
    if (tag) tag.textContent = '(' + displayName() + ')';
  }

  function openSettings() {
    settings.classList.add('is-open');
    settingsOpen = true;
    document.getElementById('vcNameInput').value = settingsState.voiceName || '';
    document.getElementById('vcCustomNameInput').value = settingsState.customName || '';
    var rv = document.getElementById('vcOptReplyVoice');
    if (rv) rv.checked = settingsState.replyVoice !== false;
    var it = document.getElementById('vcOptIdleTimeout');
    if (it) it.value = String(settingsState.idleTimeout || 15);
    var al = document.getElementById('vcOptAutoListen');
    if (al) al.checked = !!settingsState.autoListen;
    renderAvatars();
    renderVoices();
    renderIslandPresets();
  }

  function closeSettings() {
    settings.classList.remove('is-open');
    settingsOpen = false;
    stopTestAll();
    var picker = document.getElementById('vcAniListPicker');
    if (picker) picker.hidden = true;
  }

  panel.querySelector('#vcSettingsBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    openSettings();
  });
  document.getElementById('vcSettingsClose').addEventListener('click', closeSettings);
  settings.addEventListener('click', function (e) {
    if (e.target === settings) closeSettings();
  });

  /* save — persists to localStorage + syncs to Supabase for signed-in devices */
  document.getElementById('vcSaveBtn').addEventListener('click', function () {
    var btn = document.getElementById('vcSaveBtn');
    var note = document.getElementById('vcSaveNote');
    settingsState.voiceName = document.getElementById('vcNameInput').value.trim() || 'Default';
    settingsState.customName = document.getElementById('vcCustomNameInput').value.trim() || '';
    var rvEl = document.getElementById('vcOptReplyVoice');
    if (rvEl) settingsState.replyVoice = !!rvEl.checked;
    var itEl = document.getElementById('vcOptIdleTimeout');
    if (itEl) settingsState.idleTimeout = parseInt(itEl.value, 10) || 15;
    var alEl = document.getElementById('vcOptAutoListen');
    if (alEl) settingsState.autoListen = !!alEl.checked;
    settingsState.savedAt = Date.now();
    try { localStorage.setItem('voiceSettings', JSON.stringify(settingsState)); } catch (e) {}
    syncSettingsToSupabase();
    /* reflect avatar + (name) on the main Voice Control pop-up immediately */
    applyAvatar();
    updateHeaderName();
    renderAvatars();
    if (note) {
      note.textContent = (window.AUTH_USER && window.AUTH_USER.id)
        ? 'Saved locally ✓ · syncing to Supabase…'
        : 'Saved locally ✓ · sign in to sync to Supabase';
    }
    btn.textContent = 'Saved ✓';
    btn.classList.add('is-saving');
    setTimeout(function () {
      btn.textContent = 'SAVE';
      btn.classList.remove('is-saving');
      closeSettings();
    }, 800);
    say('Settings saved.');
  });

  /* ── avatars (12 SVG presets + Default label) ── */
  var avatarPresets = [
    { name: 'Default', svg: '<svg width="44" height="44" viewBox="0 0 64 64"><circle cx="32" cy="28" r="14" fill=\"#fafafa\" stroke=\"#cbd5e1\" stroke-width=\"1\"/><ellipse cx=\"26\" cy=\"26\" rx=\"2.5\" ry=\"3\" fill=\"#3b82f6\"/><ellipse cx=\"38\" cy=\"26\" rx=\"2.5\" ry=\"3\" fill=\"#3b82f6\"/><path d=\"M22 32q6 4 12 0\" stroke=\"#ef4444\" stroke-width=\"2\" stroke-linecap=\"round\" fill=\"none\"/></svg>' },
    { name: 'Default', svg: '<svg width="44" height="44" viewBox="0 0 64 64"><circle cx="32" cy="28" r="14" fill=\"#fafafa\" stroke=\"#cbd5e1\" stroke-width=\"1\"/><circle cx=\"26\" cy=\"26\" r=\"3\" fill=\"#3b82f6\"/><circle cx=\"38\" cy=\"26\" r=\"3\" fill=\"#3b82f6\"/><path d=\"M24 34q4 4 8 0\" stroke=\"#ef4444\" stroke-width=\"2\" stroke-linecap=\"round\" fill=\"none\"/></svg>' },
    { name: 'Default', svg: '<svg width="44" height="44" viewBox="0 0 64 64"><circle cx="32" cy="28" r="14" fill=\"#fafafa\" stroke=\"#cbd5e1\" stroke-width=\"1\"/><path d=\"M26 22q2 0 4 2l4 4\" stroke=\"#3b82f6\" stroke-width=\"2.5\" fill=\"none\"/><path d=\"M34 22q-2 0 -4 2l-4 4\" stroke=\"#3b82f6\" stroke-width=\"2.5\" fill=\"none\"/><path d=\"M24 34q6 4 12 0\" stroke=\"#ef4444\" stroke-width=\"2\" stroke-linecap=\"round\" fill=\"none\"/></svg>' },
    { name: 'Default', svg: '<svg width="44" height="44" viewBox="0 0 64 64"><circle cx="32" cy="28" r="14" fill=\"#fafafa\" stroke=\"#cbd5e1\" stroke-width=\"1\"/><ellipse cx=\"26\" cy=\"25\" rx=\"3\" ry=\"3.5\" fill=\"#ef4444\"/><ellipse cx=\"38\" cy=\"25\" rx=\"3\" ry=\"3.5\" fill=\"#ef4444\"/><path d=\"M22 32q6 4 12 0\" stroke=\"#3b82f6\" stroke-width=\"2\" stroke-linecap=\"round\" fill=\"none\"/></svg>' },
    { name: 'Default', svg: '<svg width="44" height="44" viewBox="0 0 64 64"><circle cx="32" cy="28" r="14" fill=\"#fafafa\" stroke=\"#cbd5e1\" stroke-width=\"1\"/><circle cx=\"27\" cy=\"27\" r=\"3\" fill=\"#94a3b8\"/><circle cx=\"37\" cy=\"27\" r=\"3\" fill=\"#94a3b8\"/><path d=\"M24 34q4 4 8 0\" stroke=\"#ef4444\" stroke-width=\"2\" stroke-linecap=\"round\" fill=\"none\"/></svg>' },
    { name: 'Default', svg: '<svg width="44" height="44" viewBox="0 0 64 64"><circle cx="32" cy="28" r="14" fill=\"#fafafa\" stroke=\"#cbd5e1\" stroke-width=\"1\"/><path d=\"M22 26q2 0 4 2l4 4\" stroke=\"#3b82f6\" stroke-width=\"2.5\" fill=\"none\"/><path d=\"M34 26q-2 0 -4 2l-4 4\" stroke=\"#3b82f6\" stroke-width=\"2.5\" fill=\"none\"/><circle cx=\"32\" cy=\"34\" r=\"2\" fill=\"#ef4444\"/></svg>' },
    { name: 'Default', svg: '<svg width="44" height="44" viewBox="0 0 64 64"><circle cx="32" cy="28" r="14" fill=\"#fafafa\" stroke=\"#cbd5e1\" stroke-width=\"1\"/><ellipse cx=\"25\" cy=\"25\" rx=\"3\" ry=\"4\" fill=\"#3b82f6\"/><ellipse cx=\"39\" cy=\"25\" rx=\"3\" ry=\"4\" fill=\"#3b82f6\"/><path d=\"M24 34q6 4 12 0\" stroke=\"#ef4444\" stroke-width=\"2\" stroke-linecap=\"round\" fill=\"none\"/></svg>' },
    { name: 'Default', svg: '<svg width="44" height="44" viewBox="0 0 64 64"><circle cx="32" cy="28" r="14" fill=\"#fafafa\" stroke=\"#cbd5e1\" stroke-width=\"1\"/><circle cx=\"26\" cy=\"26\" r=\"2.5\" fill=\"#ef4444\"/><circle cx=\"38\" cy=\"26\" r=\"2.5\" fill=\"#ef4444\"/><circle cx=\"32\" cy=\"34\" r=\"3\" fill=\"#3b82f6\"/></svg>' },
    { name: 'Default', svg: '<svg width="44" height="44" viewBox="0 0 64 64"><circle cx="32" cy="28" r="14" fill=\"#fafafa\" stroke=\"#cbd5e1\" stroke-width=\"1\"/><path d=\"M24 24q2 0 4 2l4 4\" stroke=\"#94a3b8\" stroke-width=\"2.5\" fill=\"none\"/><path d=\"M32 24q-2 0 -4 2l-4 4\" stroke=\"#94a3b8\" stroke-width=\"2.5\" fill=\"none\"/><path d=\"M24 34q6 4 12 0\" stroke=\"#3b82f6\" stroke-width=\"2\" stroke-linecap=\"round\" fill=\"none\"/></svg>' },
    { name: 'Default', svg: '<svg width="44" height="44" viewBox="0 0 64 64"><circle cx="32" cy="28" r="14" fill=\"#fafafa\" stroke=\"#cbd5e1\" stroke-width=\"1\"/><ellipse cx=\"26\" cy=\"26\" rx=\"3\" ry=\"3\" fill=\"#ef4444\"/><ellipse cx=\"38\" cy=\"26\" rx=\"3\" ry=\"3\" fill=\"#ef4444\"/><circle cx=\"32\" cy=\"34\" r=\"2.5\" fill=\"#94a3b8\"/></svg>' }
  ];

  /* two additional SVG presets (total 12) */
  avatarPresets.push(
    { name: 'Default', svg: '<svg width="44" height="44" viewBox="0 0 64 64"><circle cx="32" cy="28" r="14" fill="#fafafa" stroke="#cbd5e1" stroke-width="1"/><path d="M18 20l5-8 6 7M46 20l-5-8-6 7" stroke="#3b82f6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="26" cy="27" r="3" fill="#3b82f6"/><circle cx="38" cy="27" r="3" fill="#3b82f6"/><path d="M24 34q8 5 16 0" stroke="#ef4444" stroke-width="2" stroke-linecap="round" fill="none"/></svg>' },
    { name: 'Default', svg: '<svg width="44" height="44" viewBox="0 0 64 64"><circle cx="32" cy="28" r="14" fill="#fafafa" stroke="#cbd5e1" stroke-width="1"/><path d="M20 23q4-4 8 0M36 23q4-4 8 0" stroke="#a855f7" stroke-width="2.5" stroke-linecap="round" fill="none"/><circle cx="26" cy="27" r="3" fill="#a855f7"/><circle cx="38" cy="27" r="3" fill="#a855f7"/><path d="M28 35h8" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round"/></svg>' }
  );

  function avatarLabel(base) {
    var cn = String(settingsState.customName || '').trim();
    return cn || base || 'Default';
  }
  function allAvatarTiles() {
    var tiles = avatarPresets.map(function (p, i) {
      return { kind: 'default', index: i, label: 'Default', svg: p.svg };
    });
    (settingsState.customAvatars || []).forEach(function (c) {
      if (c && c.src) tiles.push({ kind: c.kind || 'waifu', label: c.name || 'Default', src: c.src, custom: true });
    });
    return tiles;
  }
  function renderAvatars() {
    var grid = document.getElementById('vcAvatars');
    if (!grid) return;
    grid.innerHTML = '';
    allAvatarTiles().forEach(function (t) {
      var tile = document.createElement('button');
      tile.type = 'button';
      var selected = t.kind === 'default'
        ? (settingsState.avatarKind === 'default' && settingsState.avatarIndex === t.index)
        : (settingsState.avatarKind === t.kind && settingsState.avatarSrc === t.src);
      tile.className = 'vc-avatar-tile' + (selected ? ' is-selected' : '') + (t.custom ? ' is-custom' : '');
      var inner = t.kind === 'default'
        ? t.svg
        : '<img src="' + escAttr(t.src) + '" alt="">';
      tile.innerHTML = inner + '<span class="vc-avatar-label">' + escHtml(avatarLabel(t.label)) + '</span>';
      tile.addEventListener('click', function () {
        if (t.kind === 'default') {
          settingsState.avatarKind = 'default';
          settingsState.avatarIndex = t.index;
          settingsState.avatarSrc = null;
        } else {
          settingsState.avatarKind = t.kind;
          settingsState.avatarSrc = t.src;
          settingsState.avatarIndex = -1;
        }
        renderAvatars();
        applyAvatar();
      });
      grid.appendChild(tile);
    });
  }
  function addCustomAvatar(kind, label, src) {
    if (!src) return;
    if (!Array.isArray(settingsState.customAvatars)) settingsState.customAvatars = [];
    var existing = null;
    for (var i = 0; i < settingsState.customAvatars.length; i++) {
      var c = settingsState.customAvatars[i];
      if (c && c.src === src && c.kind === kind) { existing = c; break; }
    }
    if (existing) {
      if (label) existing.name = label;
    } else {
      settingsState.customAvatars.push({ kind: kind, name: label || 'Default', src: src });
    }
    settingsState.avatarKind = kind;
    settingsState.avatarSrc = src;
    settingsState.avatarIndex = -1;
    renderAvatars();
    applyAvatar();
  }
  function firstNameOf(name) {
    var n = String(name || '').trim();
    return n ? n.split(/\s+/)[0] : 'Default';
  }

  /* ── voices (10-12 anime-character-mapped) ── */
  var voiceList = [
    { key: 'naruto',  name: 'Naruto — Male',   char: 'Naruto Uzumaki',  voice: 'Google US English Male',   lang: 'en-US', pitch: 0.92, rate: 1.02, clip: '' },
    { key: 'hinata',  name: 'Hinata — Female', char: 'Hinata Hyuga',    voice: 'Google US English Female', lang: 'en-US', pitch: 1.22, rate: 0.96, clip: '' },
    { key: 'gojo',    name: 'Gojo — Male',     char: 'Satoru Gojo',     voice: 'Microsoft David',          lang: 'en-US', pitch: 0.86, rate: 0.98, clip: '' },
    { key: 'alya',    name: 'Alya — Female',   char: 'Alya César',      voice: 'Google UK English Female', lang: 'en-GB', pitch: 1.18, rate: 1.0,  clip: '' },
    { key: 'luffy',   name: 'Luffy — Male',    char: 'Monkey D. Luffy', voice: 'Google US English Male',   lang: 'en-US', pitch: 0.98, rate: 1.05, clip: '' },
    { key: 'madara',  name: 'Madara — Male',   char: 'Madara Uchiha',   voice: 'Microsoft David',          lang: 'en-US', pitch: 0.78, rate: 0.94, clip: '' },
    { key: 'sakura',  name: 'Sakura — Female', char: 'Sakura Haruno',   voice: 'Google US English Female', lang: 'en-US', pitch: 1.26, rate: 1.0,  clip: '' },
    { key: 'sasuke',  name: 'Sasuke — Male',   char: 'Sasuke Uchiha',   voice: 'Microsoft Mark',           lang: 'en-US', pitch: 0.88, rate: 0.97, clip: '' },
    { key: 'nami',    name: 'Nami — Female',   char: 'Nami',            voice: 'Google UK English Female', lang: 'en-GB', pitch: 1.16, rate: 1.03, clip: '' },
    { key: 'itachi',  name: 'Itachi — Male',   char: 'Itachi Uchiha',   voice: 'Microsoft David',          lang: 'en-US', pitch: 0.84, rate: 0.93, clip: '' },
    { key: 'mikasa',  name: 'Mikasa — Female', char: 'Mikasa Ackerman', voice: 'Google US English Female', lang: 'en-US', pitch: 1.13, rate: 0.98, clip: '' },
    { key: 'levi',    name: 'Levi — Male',     char: 'Levi Ackerman',   voice: 'Microsoft Mark',           lang: 'en-US', pitch: 0.82, rate: 0.95, clip: '' }
  ];
  var synthUtter = null;
  var testAudio = null;
  var failedClipUrls = {};
  var testQueue = [];
  var testIdx = 0;
  var testTimer = null;

  function voiceClipUrl(v) {
    try {
      var overrides = window.VOICE_CLIPS || {};
      var custom = overrides[v.key] || overrides[v.name] || v.clip;
      if (custom) return custom;
    } catch (e) {}
    /* auto-discover real clip dropped into Assets/Voice/<key>.mp3 */
    return v.key ? 'Assets/Voice/' + v.key + '.mp3' : '';
  }

  function findSystemVoice(v) {
    var voices = _voices || [];
    if (!voices.length) { loadVoices(); voices = _voices || []; }
    if (!voices.length) return null;
    var desired = String(v.voice || '').toLowerCase();
    var vLang = String(v.lang || 'en-US').toLowerCase();
    var exact = voices.find(function (vo) {
      return vo && vo.name && vo.name.toLowerCase().indexOf(desired) !== -1 && String(vo.lang || '').toLowerCase().indexOf(vLang) === 0;
    });
    if (exact) return exact;
    var loose = voices.find(function (vo) {
      return vo && vo.name && desired && vo.name.toLowerCase().indexOf(desired) !== -1;
    });
    if (loose) return loose;
    var prefersFemale = /female/i.test(v.name || '');
    var femRe = /female|woman|girl|samantha|zira|hazel|karen|moira|tessa|victoria|susan|ava|emma|olivia|sophia|isabella|mia|joanna|salli|ivy|kimberly/;
    var maleRe = /\bmale\b|\bman\b|guy|david|mark|george|james|alex|daniel|fred|ryan|brian|adam|christopher|eric|steffan/;
    var byGender = voices.find(function (vo) {
      var nm = String(vo.name || '').toLowerCase();
      if (!/^en/i.test(String(vo.lang || ''))) return false;
      if (prefersFemale) return femRe.test(nm);
      return maleRe.test(nm) && !femRe.test(nm);
    });
    if (byGender) return byGender;
    return voices.find(function (vo) { return /^en/i.test(String(vo.lang || '')); }) || pickCuteVoice() || voices[0] || null;
  }

  function renderVoices() {
    var grid = document.getElementById('vcVoices');
    if (!grid) return;
    grid.innerHTML = '';
    voiceList.forEach(function (v, i) {
      var tile = document.createElement('div');
      tile.className = 'vc-voice-tile' + (i === settingsState.voiceIndex ? ' is-selected' : '');
      var overrides = window.VOICE_CLIPS || {};
      var hasExplicitClip = !!(v.clip || overrides[v.key] || overrides[v.name]);
      var clip = voiceClipUrl(v);
      var clipReady = hasExplicitClip && clip && !failedClipUrls[clip];
      tile.innerHTML =
        '<div class="vc-voice-name">' + escHtml(v.name) + '</div>' +
        '<div class="vc-voice-char">' + escHtml(v.char) + '</div>' +
        (clipReady ? '<div class="vc-voice-clip-tag">real clip</div>' : '') +
        '<button type="button" class="vc-voice-test" data-i="' + i + '">Test</button>';
      tile.querySelector('.vc-voice-test').addEventListener('click', function (e) {
        e.stopPropagation();
        settingsState.voiceIndex = i;
        renderVoices();
        stopTestAll();
        sayTestVoice(v);
      });
      tile.addEventListener('click', function () {
        settingsState.voiceIndex = i;
        renderVoices();
      });
      grid.appendChild(tile);
    });
  }

  function stopTestAudio() {
    if (testAudio) {
      try {
        testAudio.onended = null;
        testAudio.onerror = null;
        testAudio.pause();
        testAudio.currentTime = 0;
      } catch (e) {}
      testAudio = null;
    }
  }

  function speakSynthTest(v, done) {
    if (!window.speechSynthesis) { if (done) done(); return; }
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance('This is my voice! Nice to meet you.');
    u.lang = v.lang || 'en-US';
    u.pitch = Number(v.pitch) || 1.08;
    u.rate = Number(v.rate) || 1.0;
    u.volume = 1;
    var match = findSystemVoice(v);
    if (match) u.voice = match;
    synthUtter = u;
    var finished = false;
    var finish = function () {
      if (finished) return;
      finished = true;
      if (synthUtter === u) synthUtter = null;
      if (done) done();
    };
    u.onend = finish;
    u.onerror = finish;
    window.speechSynthesis.speak(u);
  }

  function sayTestVoice(v, done) {
    stopTestAudio();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    synthUtter = null;
    var url = voiceClipUrl(v);
    if (url && !failedClipUrls[url]) {
      try {
        var audio = new Audio(url);
        testAudio = audio;
        var fellBack = false;
        var fallback = function () {
          if (fellBack) return;
          fellBack = true;
          failedClipUrls[url] = true;
          if (testAudio === audio) testAudio = null;
          speakSynthTest(v, done);
        };
        audio.onended = function () {
          if (testAudio === audio) testAudio = null;
          if (!fellBack && done) done();
        };
        audio.onerror = fallback;
        var p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(fallback);
        return;
      } catch (e) {
        failedClipUrls[url] = true;
        testAudio = null;
      }
    }
    speakSynthTest(v, done);
  }

  function stopTestAll() {
    stopTestAudio();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    synthUtter = null;
    if (testTimer) { clearTimeout(testTimer); testTimer = null; }
    testQueue = []; testIdx = 0;
  }

  document.getElementById('vcTestAll').addEventListener('click', function () {
    stopTestAll();
    testQueue = voiceList.map(function (v, i) { return { v: v, i: i }; });
    testIdx = 0;
    playNextTest();
  });

  function playNextTest() {
    if (testIdx >= testQueue.length) { testQueue = []; testIdx = 0; return; }
    var item = testQueue[testIdx++];
    settingsState.voiceIndex = item.i;
    renderVoices();
    var moved = false;
    var next = function () {
      if (moved) return;
      moved = true;
      if (testTimer) { clearTimeout(testTimer); testTimer = null; }
      if (testIdx < testQueue.length) testTimer = setTimeout(playNextTest, 350);
      else { testQueue = []; testIdx = 0; }
    };
    testTimer = setTimeout(next, 7000); /* safety guard if media events never fire */
    sayTestVoice(item.v, next);
  }

  /* ── Choose from Waifu List (pick a card → round-frame confirm → avatar) ── */
  var waifuPickMode = false;
  var pendingWaifu = null;

  function cancelWaifuPick(closeList) {
    waifuPickMode = false;
    waifuBanner.hidden = true;
    waifuConfirm.hidden = true;
    pendingWaifu = null;
    if (closeList && typeof window.closeWaifus === 'function') window.closeWaifus();
  }

  document.getElementById('vcOptWaifu').addEventListener('click', function () {
    if (typeof window.openWaifus !== 'function') {
      say('Waifu list is not available on this page.');
      return;
    }
    waifuPickMode = true;
    closeSettings();
    waifuBanner.hidden = false;
    window.openWaifus();
    var ov = document.getElementById('waifuOverlay');
    if (!ov || ov.style.display !== 'block') {
      cancelWaifuPick(false);
      openSettings();
      say('Waifu list could not be opened.');
    }
  });

  document.addEventListener('click', function (e) {
    if (!waifuPickMode || !e.target || !e.target.closest) return;
    if (e.target.closest('.waifu-close-btn')) { cancelWaifuPick(false); return; }
    var card = e.target.closest('.waifu-card');
    if (!card) return;
    /* intercept before the card's own flip listener */
    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    var img = card.querySelector('.waifu-front img') || card.querySelector('img');
    var nameEl = card.querySelector('.waifu-info h3') || card.querySelector('h3');
    var src = img ? (img.getAttribute('src') || img.src || '') : '';
    var name = nameEl ? nameEl.textContent.trim() : 'Default';
    if (!src) return;
    pendingWaifu = { src: src, name: name };
    var frame = document.getElementById('vcWaifuConfirmFrame');
    var nm = document.getElementById('vcWaifuConfirmName');
    if (frame) frame.innerHTML = '<img src="' + escAttr(src) + '" alt="">';
    if (nm) nm.textContent = name;
    waifuConfirm.hidden = false;
  }, true);

  document.getElementById('vcWaifuConfirmYes').addEventListener('click', function () {
    if (!pendingWaifu) return;
    var pick = pendingWaifu;
    addCustomAvatar('waifu', firstNameOf(pick.name), pick.src);
    cancelWaifuPick(true);
    openSettings();
    say(firstNameOf(pick.name) + ' added as your avatar.');
  });
  document.getElementById('vcWaifuConfirmNo').addEventListener('click', function () {
    waifuConfirm.hidden = true;
    pendingWaifu = null;
  });
  document.getElementById('vcWaifuCancelPick').addEventListener('click', function () {
    cancelWaifuPick(true);
  });

  /* reset pick mode if the waifu overlay is closed from elsewhere */
  var waifuOverlayEl = document.getElementById('waifuOverlay');
  if (waifuOverlayEl && window.MutationObserver) {
    new MutationObserver(function () {
      if (waifuPickMode && waifuOverlayEl.style.display !== 'block') {
        waifuPickMode = false;
        waifuBanner.hidden = true;
        waifuConfirm.hidden = true;
        pendingWaifu = null;
      }
    }).observe(waifuOverlayEl, { attributes: true, attributeFilter: ['style'] });
  }

  /* ── AniList Avatar Fetch — mirrors the AI section's character search ── */
  var ANI_PER_PAGE = 30;
  var aniState = { query: '', page: 1, hasNext: false, list: [], busy: false, error: '' };

  function fetchAniCharacters(query, page) {
    var body = {
      query: 'query($p:Int,$q:String){Page(page:$p,perPage:' + ANI_PER_PAGE + '){pageInfo{hasNextPage}' +
             ' characters(search:$q, sort:FAVOURITES_DESC){id name{full} image{medium large}}}}',
      variables: { p: page, q: query || null }
    };
    return fetch(ANILIST_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (!res.ok) throw new Error('AniList error ' + res.status);
      return res.json();
    }).then(function (j) {
      if (j && j.errors && j.errors.length) throw new Error('AniList rejected the search');
      var pg = j && j.data && j.data.Page;
      if (!pg) throw new Error('AniList returned no results');
      return { list: pg.characters || [], hasNext: !!(pg.pageInfo && pg.pageInfo.hasNextPage) };
    });
  }

  function renderAniGrid() {
    var grid = document.getElementById('vcAniGrid');
    var status = document.getElementById('vcAniStatus');
    var moreBtn = document.getElementById('vcAniMoreBtn');
    if (!grid) return;
    if (aniState.error) {
      grid.innerHTML = '<div class="vc-picker-msg">⚠ ' + escHtml(aniState.error) + '</div>';
    } else if (aniState.busy && !aniState.list.length) {
      grid.innerHTML = '<div class="vc-picker-msg">Loading anime characters…</div>';
    } else if (!aniState.list.length) {
      grid.innerHTML = '<div class="vc-picker-msg">No characters found — try another name.</div>';
    } else {
      grid.innerHTML = aniState.list.map(function (c) {
        var medium = c && c.image && (c.image.medium || c.image.large);
        var large = c && c.image && (c.image.large || c.image.medium) || medium;
        var name = (c && c.name && c.name.full) || 'Character';
        if (!medium || !large) return '';
        return '<button type="button" class="vc-ani-tile" data-ani-src="' + escAttr(large) + '" data-ani-name="' + escAttr(name) + '">' +
          '<span class="vc-ani-thumb"><img loading="lazy" decoding="async" src="' + escAttr(medium) + '" alt=""></span>' +
          '<span class="vc-ani-name">' + escHtml(name) + '</span>' +
        '</button>';
      }).join('');
      grid.querySelectorAll('.vc-ani-thumb img').forEach(function (im) {
        im.onerror = function () { var t = im.closest('.vc-ani-tile'); if (t) t.style.display = 'none'; };
      });
      grid.querySelectorAll('.vc-ani-tile').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var src = btn.getAttribute('data-ani-src');
          var name = btn.getAttribute('data-ani-name') || 'Character';
          if (!src) return;
          addCustomAvatar('anilist', 'Default', src);
          var picker = document.getElementById('vcAniListPicker');
          if (picker) picker.hidden = true;
          say(name + ' avatar added.');
        });
      });
    }
    if (status) {
      status.textContent = aniState.busy ? 'Loading…' : (aniState.error ? '' : (aniState.list.length ? aniState.list.length + ' characters loaded' : ''));
    }
    if (moreBtn) moreBtn.hidden = !(aniState.hasNext && !aniState.busy && aniState.list.length > 0);
  }

  function loadAniCharacters(replace) {
    if (aniState.busy) return;
    aniState.busy = true;
    aniState.error = '';
    if (replace) { aniState.list = []; aniState.hasNext = false; }
    renderAniGrid();
    fetchAniCharacters(aniState.query, aniState.page).then(function (r) {
      aniState.list = replace ? r.list : aniState.list.concat(r.list);
      aniState.hasNext = !!r.hasNext;
      aniState.busy = false;
      renderAniGrid();
    }).catch(function (err) {
      aniState.busy = false;
      aniState.error = (err && err.message) || 'Could not reach AniList';
      if (!replace) aniState.page = Math.max(1, aniState.page - 1);
      renderAniGrid();
    });
  }

  function searchAniList() {
    var input = document.getElementById('vcAniQuery');
    aniState.query = input ? String(input.value || '').trim() : '';
    aniState.page = 1;
    aniState.list = [];
    aniState.hasNext = false;
    loadAniCharacters(true);
  }

  document.getElementById('vcOptAniList').addEventListener('click', function () {
    var picker = document.getElementById('vcAniListPicker');
    if (!picker) return;
    picker.hidden = false;
    var input = document.getElementById('vcAniQuery');
    if (input && input.value.trim() && aniState.query !== input.value.trim()) {
      searchAniList();
    } else if (!aniState.list.length && !aniState.busy) {
      aniState.query = '';
      aniState.page = 1;
      loadAniCharacters(true);
    }
  });
  document.getElementById('vcAniSearchBtn').addEventListener('click', searchAniList);
  document.getElementById('vcAniQuery').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); searchAniList(); }
  });
  document.getElementById('vcAniMoreBtn').addEventListener('click', function () {
    if (aniState.hasNext && !aniState.busy) {
      aniState.page += 1;
      loadAniCharacters(false);
    }
  });
  document.getElementById('vcAniCloseBtn').addEventListener('click', function () {
    var picker = document.getElementById('vcAniListPicker');
    if (picker) picker.hidden = true;
  });

  /* ── dynamic island presets (26 anime-inspired glow designs) ── */
  var islandPresets = [
    { key: 'rasengan',      label: 'Rasengan Cyan',         cls: 'vc-island-glow-rasengan',      color: '#00f2fe', color2: '#7ef7ff', speed: 2.4, spread: 22 },
    { key: 'chidori',       label: 'Chidori Bolt Blue',     cls: 'vc-island-glow-chidori',       color: '#3b82f6', color2: '#93c5fd', speed: 1.6, spread: 24 },
    { key: 'sharingan',     label: 'Sharingan Crimson',     cls: 'vc-island-glow-sharingan',     color: '#ff2d55', color2: '#ff7a8a', speed: 2.0, spread: 24 },
    { key: 'byakugan',      label: 'Byakugan Lavender',     cls: 'vc-island-glow-byakugan',      color: '#c4b5fd', color2: '#ede9fe', speed: 3.2, spread: 26 },
    { key: 'susanoo',       label: 'Susanoo Violet',        cls: 'vc-island-glow-susanoo',       color: '#8b5cf6', color2: '#c084fc', speed: 2.8, spread: 26 },
    { key: 'sage',          label: 'Sage Mode Gold',        cls: 'vc-island-glow-sage',          color: '#ffd700', color2: '#fff3a3', speed: 2.2, spread: 24 },
    { key: 'rasenshuriken', label: 'Rasenshuriken Sky',     cls: 'vc-island-glow-rasenshuriken', color: '#0ea5e9', color2: '#7dd3fc', speed: 1.4, spread: 26 },
    { key: 'amaterasu',     label: 'Amaterasu Black Flame', cls: 'vc-island-glow-amaterasu',     color: '#ff4500', color2: '#ffb347', speed: 1.8, spread: 24 },
    { key: 'kamui',         label: 'Kamui Indigo',          cls: 'vc-island-glow-kamui',         color: '#6366f1', color2: '#a5b4fc', speed: 3.0, spread: 24 },
    { key: 'chakra',        label: 'Chakra Emerald',        cls: 'vc-island-glow-chakra',        color: '#2ee6a8', color2: '#8ff5d2', speed: 2.6, spread: 22 },
    { key: 'sakura',        label: 'Sakura Blossom Pink',   cls: 'vc-island-glow-sakura',        color: '#f472b6', color2: '#fbcfe8', speed: 3.4, spread: 26 },
    { key: 'gear5',         label: 'Gear Fifth Sun',        cls: 'vc-island-glow-gear5',         color: '#ff8c00', color2: '#ffe066', speed: 1.5, spread: 26 },
    { key: 'ashura',        label: 'Ashura Emerald',        cls: 'vc-island-glow-ashura',        color: '#10b981', color2: '#6ee7b7', speed: 2.0, spread: 24 },
    { key: 'thunder',       label: 'Thunder Yellow',        cls: 'vc-island-glow-thunder',       color: '#facc15', color2: '#fef08a', speed: 1.2, spread: 22 },
    { key: 'water',         label: 'Water Breathing Teal',  cls: 'vc-island-glow-water',         color: '#14b8a6', color2: '#5eead4', speed: 2.9, spread: 24 },
    { key: 'flame',         label: 'Flame Breathing Rose',  cls: 'vc-island-glow-flame',         color: '#f43f5e', color2: '#fda4af', speed: 1.7, spread: 26 },
    { key: 'starlight',     label: 'Starlight Amber',       cls: 'vc-island-glow-starlight',     color: '#f59e0b', color2: '#fcd34d', speed: 3.6, spread: 28 },
    { key: 'frost',         label: 'Frieren Frost',         cls: 'vc-island-glow-frost',         color: '#7dd3fc', color2: '#e0f2fe', speed: 3.8, spread: 26 },
    { key: 'phantom',       label: 'Phantom Magenta',       cls: 'vc-island-glow-phantom',       color: '#ff2d78', color2: '#ff8ab8', speed: 2.3, spread: 26 },
    { key: 'void',          label: 'Void Slate',            cls: 'vc-island-glow-void',          color: '#94a3b8', color2: '#e2e8f0', speed: 4.0, spread: 20 },
    { key: 'digital',       label: 'Digital Lime',          cls: 'vc-island-glow-digital',       color: '#84cc16', color2: '#d9f99d', speed: 1.9, spread: 24 },
    { key: 'royal',         label: 'Royal Purple',          cls: 'vc-island-glow-royal',         color: '#a855f7', color2: '#e9d5ff', speed: 3.1, spread: 28 },
    { key: 'crimson',       label: 'Crimson Titan',         cls: 'vc-island-glow-crimson',       color: '#dc2626', color2: '#f87171', speed: 2.5, spread: 24 },
    { key: 'neon',          label: 'Neon Fuchsia',          cls: 'vc-island-glow-neon',          color: '#e879f9', color2: '#f5d0fe', speed: 1.5, spread: 28 },
    { key: 'cosmic',        label: 'Cosmic Prism',          cls: 'vc-island-glow-cosmic',        color: '#8a5cff', color2: '#00f2fe', speed: 2.7, spread: 30 },
    { key: 'pure',          label: 'Pure White Aura',       cls: 'vc-island-glow-pure',          color: '#ffffff', color2: '#f8fafc', speed: 3.5, spread: 22 }
  ];

  function hexToRgba(hex, alpha) {
    var h = String(hex || '#00f2fe').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return 'rgba(0,242,254,' + alpha + ')';
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }
  function glowVarsStyle(p) {
    return '--vc-glow:' + hexToRgba(p.color, 0.42) + ';' +
      '--vc-glow-2:' + hexToRgba(p.color2 || p.color, 0.92) + ';' +
      '--vc-border:' + hexToRgba(p.color, 0.45) + ';' +
      '--vc-border-2:' + hexToRgba(p.color2 || p.color, 0.95) + ';' +
      '--vc-spread:' + (p.spread || 22) + 'px;' +
      '--vc-speed:' + (p.speed || 2.6) + 's;';
  }
  function applyIslandGlowVars(el, p) {
    if (!el || !p) return;
    el.style.setProperty('--vc-glow', hexToRgba(p.color, 0.42));
    el.style.setProperty('--vc-glow-2', hexToRgba(p.color2 || p.color, 0.92));
    el.style.setProperty('--vc-border', hexToRgba(p.color, 0.45));
    el.style.setProperty('--vc-border-2', hexToRgba(p.color2 || p.color, 0.95));
    el.style.setProperty('--vc-spread', (p.spread || 22) + 'px');
    el.style.setProperty('--vc-speed', (p.speed || 2.6) + 's');
  }
  function getIslandPreset(key) {
    for (var i = 0; i < islandPresets.length; i++) {
      if (islandPresets[i].key === key) return islandPresets[i];
    }
    return islandPresets[0];
  }
  function dotColor(key) {
    var p = getIslandPreset(key);
    return (p && p.color) || '#00f2fe';
  }

  function renderIslandPresets() {
    var grid = document.getElementById('vcIslandGrid');
    if (!grid) return;
    grid.innerHTML = '';
    islandPresets.forEach(function (p) {
      var tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'vc-island-tile' + (settingsState.islandPreset === p.key ? ' is-selected' : '');
      tile.innerHTML =
        '<div class="vc-island-preview ' + p.cls + '" style="' + glowVarsStyle(p) + '">' +
          '<span class="vc-prev-dot" style="background:' + p.color + ';box-shadow:0 0 7px ' + p.color + ';"></span>' +
          '<span class="vc-prev-wave"><i></i><i></i><i></i><i></i></span>' +
          '<span class="vc-prev-text">Voice Control</span>' +
          '<span class="vc-prev-ava">' + avatarInnerHtml() + '</span>' +
          '<span class="vc-prev-x">×</span>' +
        '</div>' +
        '<span class="vc-island-label">' + escHtml(p.label) + '</span>';
      tile.addEventListener('click', function () {
        settingsState.islandPreset = p.key;
        renderIslandPresets();
        var preset = getIslandPreset(p.key);
        for (var pi = 0; pi < islandPresets.length; pi++) island.classList.remove(islandPresets[pi].cls);
        island.classList.add(preset.cls);
        applyIslandGlowVars(island, preset);
        var dot = island.querySelector('.voice-island-dot');
        if (dot) dot.style.boxShadow = '0 0 8px ' + dot.style.background;
      });
      grid.appendChild(tile);
    });
  }

  /* ── Supabase settings sync for signed-in devices ── */
  var VC_SB_URL = 'https://ldzlefdklcgvqcbqibtt.supabase.co';
  var VC_SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkemxlZmRrbGNndnFjYnFpYnR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwMzk1OTAsImV4cCI6MjA5NjYxNTU5MH0.X3TGuLIpjrnPXMgCv4ZKIIjB6pItPgkdebf4JPdhuYs';

  function syncSettingsToSupabase() {
    var note = document.getElementById('vcSaveNote');
    var setNote = function (msg) { if (note) note.textContent = msg; };
    try {
      var user = window.AUTH_USER || null;
      if (!user || !user.id) {
        setNote('Saved locally ✓ · sign in to sync to Supabase');
        return false;
      }
      var payload = {
        user_id: String(user.id),
        voice_name: settingsState.voiceName || 'Default',
        custom_name: settingsState.customName || '',
        voice_index: settingsState.voiceIndex || 0,
        island_preset: settingsState.islandPreset || 'rasengan',
        avatar_index: typeof settingsState.avatarIndex === 'number' ? settingsState.avatarIndex : 0,
        avatar_kind: settingsState.avatarKind || 'default',
        avatar_src: settingsState.avatarSrc || '',
        custom_avatars: settingsState.customAvatars || [],
        reply_voice: settingsState.replyVoice !== false,
        idle_timeout: settingsState.idleTimeout || 15,
        auto_listen: !!settingsState.autoListen,
        updated_at: new Date().toISOString()
      };
      var send = function (token) {
        var headers = {
          'apikey': VC_SB_KEY,
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json'
        };
        fetch(VC_SB_URL + '/rest/v1/voice_settings?on_conflict=user_id', {
          method: 'POST',
          headers: Object.assign({}, headers, { 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
          body: JSON.stringify(payload)
        }).then(function (res) {
          if (res && res.ok) { setNote('Saved locally ✓ · Supabase synced ✓'); return; }
          /* fallback for tables without a user_id unique constraint */
          fetch(VC_SB_URL + '/rest/v1/voice_settings?user_id=eq.' + encodeURIComponent(user.id), {
            method: 'PATCH', headers: headers, body: JSON.stringify(payload)
          }).then(function (r2) {
            if (r2 && r2.ok) { setNote('Saved locally ✓ · Supabase synced ✓'); return; }
            fetch(VC_SB_URL + '/rest/v1/voice_settings', { method: 'POST', headers: headers, body: JSON.stringify(payload) })
              .then(function (r3) { setNote(r3 && r3.ok ? 'Saved locally ✓ · Supabase synced ✓' : 'Saved locally ✓ · Supabase sync pending (check table/RLS)'); })
              .catch(function () { setNote('Saved locally ✓ · Supabase offline'); });
          }).catch(function () { setNote('Saved locally ✓ · Supabase offline'); });
        }).catch(function () { setNote('Saved locally ✓ · Supabase offline'); });
      };
      try {
        if (typeof window.authClient === 'function') {
          var client = window.authClient();
          if (client && client.auth && typeof client.auth.getSession === 'function') {
            Promise.resolve(client.auth.getSession()).then(function (s) {
              var tok = s && s.data && s.data.session && s.data.session.access_token;
              send(tok || VC_SB_KEY);
            }).catch(function () { send(VC_SB_KEY); });
            return true;
          }
        }
      } catch (e) {}
      send(VC_SB_KEY);
      return true;
    } catch (e) {
      setNote('Saved locally ✓ · Supabase sync failed');
      return false;
    }
  }

  /* ── initial UI sync ── */
  var readyPreset = getIslandPreset(settingsState.islandPreset);
  if (readyPreset) {
    island.classList.add(readyPreset.cls);
    applyIslandGlowVars(island, readyPreset);
  }
  var initDot = island.querySelector('.voice-island-dot');
  if (initDot) {
    initDot.style.background = '#ff5c7a';
    initDot.style.boxShadow = '0 0 8px #ff5c7a';
  }
  islandText.textContent = 'Voice off';
  sizeIslandForText('Voice off');
  applyAvatar();
  updateHeaderName();

  var st = document.createElement('style');
  st.textContent = '.vc-card-flash{outline:3px solid #ffd700 !important;outline-offset:3px;box-shadow:0 0 28px rgba(255,215,0,.65) !important;}';
  document.head.appendChild(st);
})();
