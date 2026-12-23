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
  var savedVoiceLang = '';
  try { savedVoiceLang = localStorage.getItem('voiceLang') || ''; } catch (eLang) {}
  /* English is the primary default; Bangla remains a one-tap secondary option. */
  var lang = savedVoiceLang === 'bn-BD' ? 'bn-BD' : 'en-US';

  var rec = null;
  var listening = false;
  var running = false;
  var isPaused = false;
  var restartTimer = null;
  var silenceTimer = null;
  var stopRequested = false;
  var captureHadSpeech = false;
  var captureFinalHandled = false;
  var engineIdle = false;
  var lastProcessedText = '';
  var lastProcessedAt = 0;
  var listenRestoreTimer = null;
  var aiRequestSeq = 0;
  var standbyDeadKeys = {};
  var lastStandbyInfo = '';

  /* Speech settles briefly after the last final/interim event before a
     command fires, so a partial final word can merge with its trailing tail. */
  var pendingSpeechCandidates = null;
  var pendingSpeechInterim = '';
  var pendingSpeechTimer = null;
  var pendingSpeechUpdatedAt = 0;
  var SPEECH_SETTLE_MS = 240;
  var SPEECH_TAIL_SETTLE_MS = 380;
  var SPEECH_MAX_SETTLE_MS = 1100;

  /* Optional audio-stream constraint probe (never blocks the Web Speech API). */
  var audioConstraintCheckedThisSession = false;

  /* ── Context Memory ────────────────────────────────────────── */
  var context = {
    lastCommand: '',
    lastRaw: '',
    lastTarget: null,
    lastAction: '',
    lastResult: '',
    lastOpened: null,
    activeView: 'home',
    history: [],
    chatHistory: [],
    recentActions: [],
    lastTierTitle: '',
    lastTier: '',
    lastFilled: null,
    processing: false,
    asyncPending: false
  };

  /* ── Phonetic / Fuzzy Matcher & Constraints (Injected) ── */
  (function() {
    var s1 = document.createElement('script');
    s1.src = 'JS/voice/voice-fuzzy.js?v=202612230001';
    document.head.appendChild(s1);
    var s2 = document.createElement('script');
    s2.src = 'JS/voice/voice-constraints.js?v=202612230001';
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
    '<span class="voice-island-status" id="voiceIslandStatus" role="status" aria-live="polite" hidden></span>' +
    '<span class="voice-island-avatar" id="voiceIslandAvatar" aria-hidden="true"></span>' +
    '<button type="button" class="voice-island-close" id="voiceIslandClose" aria-label="Close voice">&times;</button>';
  document.body.appendChild(island);

  /* Dragging state */
  var drag = {
    active: false, moved: false, pointerId: null,
    startX: 0, startY: 0, offX: 0, offY: 0,
    suppressClick: false, suppressTimer: null
  };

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
        '<div class="vc-identity" id="vcIdentity">' +
          '<span class="vc-identity-chip"><span class="vc-identity-label">Avatar</span> <b id="vcAvatarName">Default</b></span>' +
          '<span class="vc-identity-chip"><span class="vc-identity-label">Voice</span> <b id="vcVoiceName">Naruto Uzumaki</b></span>' +
        '</div>' +
        '<div class="vc-sub" id="vcSub">Ready · tap Start or type a command</div>' +
      '</div>' +
      '<div class="vc-head-controls">' +
        '<button type="button" class="vc-settings-btn" id="vcSettingsBtn" title="Live Graphic Mode" aria-label="Live Graphic Mode"><span class="vc-settings-ico" aria-hidden="true">⚙</span><span class="vc-settings-label">Live Graphic Mode</span></button>' +
        '<button type="button" class="vc-close" id="vcClose" aria-label="Close">&times;</button>' +
      '</div>' +
    '</div>' +
    '<div class="vc-heard" id="vcHeard"></div>' +
    '<div class="vc-suggest" id="vcSuggestion" role="region" aria-live="assertive" hidden></div>' +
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
      '<span class="vc-lang-label">Command language:</span>' +
      '<div class="vc-lang-btns">' +
        '<button type="button" class="vc-lang-btn' + (lang === 'en-US' ? ' is-active' : '') + '" data-lang="en-US">English</button>' +
        '<button type="button" class="vc-lang-btn' + (lang === 'bn-BD' ? ' is-active' : '') + '" data-lang="bn-BD">বাংলা / Bangla</button>' +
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
            <input type="text" class="vc-name-input" id="vcAniQuery" placeholder="Search characters (Gojo, Naruto, Hinata…)" autocomplete="off">
            <button type="button" class="vc-opt-btn is-accent" id="vcAniSearchBtn">Search AniList</button>
            <button type="button" class="vc-opt-btn" id="vcAniCloseBtn">Close</button>
          </div>
          <div class="vc-src-row" role="group" aria-label="Avatar search sources">
            <span class="vc-src-label">Search source:</span>
            <button type="button" class="vc-src-btn is-active" id="vcSrcAniList">AniList</button>
            <button type="button" class="vc-src-btn" id="vcSrcJikan">MyAnimeList · Jikan</button>
            <button type="button" class="vc-src-btn" id="vcSrcKitsu">Kitsu</button>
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
        <div class="vc-section-note">Each voice speaks “This is my voice! Nice to meet you.” 12 local character voice clips are included in <code>Assets/Voice/</code> — male characters use male voices, female characters use female voices, and Test all plays them one by one.</div>
        <div class="vc-voices" id="vcVoices"></div>
        <button type="button" class="vc-test-all" id="vcTestAll">▶ Test all voices</button>
        <details class="vc-voice-setup">
          <summary>🎧 Character voice pack — included clips &amp; custom packs</summary>
          <div class="vc-voice-setup-body">
            <p>Real playable clips for Gojo, Madara, Naruto, Hinata, Alya, Luffy, Sakura, Sasuke, Nami, Itachi, Mikasa and Levi are bundled in <code>Assets/Voice/</code> as <code>gojo.mp3</code>, <code>madara.mp3</code>, <code>naruto.mp3</code> … and play automatically in <b>Test</b> / <b>Test all</b>.</p>
            <ol>
              <li>Each character clip starts first; if a clip is missing, blocked or fails to load, that character safely falls back to the mapped browser voice speaking the same line.</li>
              <li>To replace a clip with your own voice pack, overwrite <code>Assets/Voice/&lt;key&gt;.mp3</code> or map custom paths with <code>window.VOICE_CLIPS = { gojo: "Assets/Voice/gojo.mp3", … }</code>.</li>
              <li>For replies, the selected character’s male/female browser voice mapping is used with a safe fallback when a system voice is unavailable.</li>
            </ol>
            <p class="vc-voice-setup-note">Included clips are local voice-pack assets so playback works offline and without API keys.</p>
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
  function restoreIslandPosition() {
    try {
      var saved = JSON.parse(localStorage.getItem('voiceIslandPos') || 'null');
      if (!saved || typeof saved.left !== 'number' || typeof saved.top !== 'number') return;
      var w = island.offsetWidth || 240, h = island.offsetHeight || 44;
      var x = Math.max(8, Math.min(window.innerWidth - w - 8, saved.left));
      var y = Math.max(8, Math.min(window.innerHeight - h - 8, saved.top));
      island.style.left = x + 'px';
      island.style.top = y + 'px';
      island.style.transform = 'none';
    } catch (e) {}
  }
  function saveIslandPosition() {
    try {
      var r = island.getBoundingClientRect();
      localStorage.setItem('voiceIslandPos', JSON.stringify({
        left: Math.round(r.left), top: Math.round(r.top)
      }));
    } catch (e) {}
  }
  function initIslandEvents() {
    restoreIslandPosition();
    var clickBurst = { count: 0, first: 0, timer: null };
    function clearClickBurst() {
      clickBurst.count = 0;
      clickBurst.first = 0;
      if (clickBurst.timer) { clearTimeout(clickBurst.timer); clickBurst.timer = null; }
    }
    window.addEventListener('resize', function () {
      if (!island.style.left || !island.style.top) return;
      var w = island.offsetWidth || 240, h = island.offsetHeight || 44;
      var x = Math.max(8, Math.min(window.innerWidth - w - 8, parseFloat(island.style.left) || 8));
      var y = Math.max(8, Math.min(window.innerHeight - h - 8, parseFloat(island.style.top) || 8));
      island.style.left = x + 'px';
      island.style.top = y + 'px';
    });

    island.addEventListener('click', function (e) {
      if (e.target.closest('#voiceIslandClose')) return;
      if (drag.suppressClick) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (island.dataset && island.dataset.vcConfirm === '1') return;
      if (window.VoiceConstraints && typeof window.VoiceConstraints.isActive === 'function' && window.VoiceConstraints.isActive()) return;
      // Triple tap/click reopens the Voice Control popup; normal clicks
      // still pause/resume immediately so single-tap stays responsive.
      var now = Date.now();
      if (!clickBurst.first || now - clickBurst.first > 800) {
        clickBurst.count = 0;
        clickBurst.first = now;
      }
      clickBurst.count++;
      if (clickBurst.timer) { clearTimeout(clickBurst.timer); clickBurst.timer = null; }
      if (clickBurst.count >= 3) {
        clearClickBurst();
        openPanel();
        return;
      }
      clickBurst.timer = setTimeout(function () {
        clickBurst.count = 0;
        clickBurst.first = 0;
        clickBurst.timer = null;
      }, 820);
      if (!listening && !isPaused) return;
      if (isPaused) resumeVoice();
      else pauseVoice(true);
    });

    function pointFrom(e) {
      if (e.touches && e.touches.length) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
      if (e.changedTouches && e.changedTouches.length) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
      return { x: e.clientX, y: e.clientY };
    }
    function onStart(e) {
      if (e.target.closest('#voiceIslandClose')) return;
      if (e.type === 'mousedown' && e.button !== undefined && e.button !== 0) return;
      if (e.type === 'pointerdown' && e.pointerType === 'mouse' && e.button !== 0) return;
      var p = pointFrom(e);
      var rect = island.getBoundingClientRect();
      drag.active = true;
      drag.moved = false;
      drag.pointerId = e.pointerId != null ? e.pointerId : null;
      drag.startX = p.x;
      drag.startY = p.y;
      drag.offX = p.x - rect.left;
      drag.offY = p.y - rect.top;
    }
    function onMove(e) {
      if (!drag.active) return;
      if (drag.pointerId != null && e.pointerId != null && e.pointerId !== drag.pointerId) return;
      var p = pointFrom(e);
      var dx = p.x - drag.startX;
      var dy = p.y - drag.startY;
      if (!drag.moved && Math.sqrt(dx * dx + dy * dy) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        island.style.transition = 'none';
      }
      if (e.cancelable) e.preventDefault();
      var x = p.x - drag.offX;
      var y = p.y - drag.offY;
      var w = island.offsetWidth || 240;
      var h = island.offsetHeight || 44;
      x = Math.max(8, Math.min(window.innerWidth - w - 8, x));
      y = Math.max(8, Math.min(window.innerHeight - h - 8, y));
      island.style.left = x + 'px';
      island.style.top = y + 'px';
      island.style.transform = 'none';
    }
    function onEnd(e) {
      if (!drag.active) return;
      if (drag.pointerId != null && e && e.pointerId != null && e.pointerId !== drag.pointerId) return;
      var moved = drag.moved;
      drag.active = false;
      drag.moved = false;
      drag.pointerId = null;
      island.style.transition = '';
      if (moved) {
        clearClickBurst();
        saveIslandPosition();
        // Swallow the click the browser fires after a drag gesture.
        drag.suppressClick = true;
        if (drag.suppressTimer) clearTimeout(drag.suppressTimer);
        drag.suppressTimer = setTimeout(function () {
          drag.suppressClick = false;
          drag.suppressTimer = null;
        }, 180);
      }
    }

    if (window.PointerEvent) {
      island.addEventListener('pointerdown', onStart);
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onEnd);
      window.addEventListener('pointercancel', onEnd);
    } else {
      island.addEventListener('mousedown', onStart);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onEnd);
      island.addEventListener('touchstart', onStart, { passive: true });
      window.addEventListener('touchmove', onMove, { passive: false });
      window.addEventListener('touchend', onEnd);
      window.addEventListener('touchcancel', onEnd);
    }
  }

  function muteAllVoiceAudio() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    try { if (typeof stopTestAll === 'function') stopTestAll(); } catch (e2) {}
    try { if (typeof stopTestAudio === 'function') stopTestAudio(); } catch (e3) {}
    synthUtter = null;
  }

  function pauseVoice() {
    if (window.VoiceConstraints && window.VoiceConstraints.isActive && window.VoiceConstraints.isActive()) {
      window.VoiceConstraints.cancel();
    }
    clearPendingSpeech();
    clearIslandStatus();
    isPaused = true;
    listening = false;
    engineIdle = false;
    stopRequested = true;
    if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
    if (listenRestoreTimer) { clearTimeout(listenRestoreTimer); listenRestoreTimer = null; }
    if (rec && running) { try { rec.abort ? rec.abort() : rec.stop(); } catch (e) {} }
    running = false;
    clearSilenceTimer();
    /* Pause must be completely silent: no pause/off sound and no carried-over TTS or clip. */
    muteAllVoiceAudio();
    setIsland('paused', 'Paused — tap island to resume');
  }

  function resumeVoice() {
    isPaused = false;
    startVoice(false);
  }

  function idleTimeoutMs() {
    var secs = parseInt(settingsState.idleTimeout, 10);
    if (!secs || secs < 5) secs = 15;
    return secs * 1000;
  }
  function resetSilenceTimer() {
    clearSilenceTimer();
    if (!listening || isPaused) return;
    silenceTimer = setTimeout(function () {
      silenceTimer = null;
      if (listening && !isPaused) {
        // Idle silence: stop the mic once, switch to Paused, wait for a tap.
        pauseVoice(true);
      }
    }, idleTimeoutMs());
  }

  function clearSilenceTimer() {
    if (silenceTimer) { clearTimeout(silenceTimer); silenceTimer = null; }
  }
  function scheduleListenRestore(ms) {
    if (listenRestoreTimer) { clearTimeout(listenRestoreTimer); listenRestoreTimer = null; }
    if (!listening || isPaused) return;
    listenRestoreTimer = setTimeout(function () {
      listenRestoreTimer = null;
      if (!listening || isPaused || context.processing) return;
      if (island.dataset && island.dataset.vcConfirm === '1') return;
      if (window.VoiceConstraints && typeof window.VoiceConstraints.isActive === 'function' && window.VoiceConstraints.isActive()) return;
      setIsland('listening', 'Listening… speak now');
    }, ms || 2200);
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
  var islandStatusTimer = null;
  var islandStatusDoneTimer = null;
  function clearIslandStatus() {
    if (islandStatusTimer) { clearTimeout(islandStatusTimer); islandStatusTimer = null; }
    if (islandStatusDoneTimer) { clearTimeout(islandStatusDoneTimer); islandStatusDoneTimer = null; }
    var el = document.getElementById('voiceIslandStatus');
    if (el) { el.hidden = true; el.textContent = ''; el.classList.remove('is-live'); }
  }
  function startIslandCountdown(label, seconds) {
    clearIslandStatus();
    var el = document.getElementById('voiceIslandStatus');
    if (!el) return;
    var textLabel = String(label || 'Opening').replace(/(?:\.\.\.|…)$/g, '').trim() || 'Opening';
    var left = Math.max(1, parseInt(seconds, 10) || 3);
    function tick() {
      if (!el.isConnected) return;
      if (left > 0) {
        el.hidden = false;
        el.classList.add('is-live');
        el.textContent = textLabel + ' in ' + left + 's';
        left -= 1;
        islandStatusTimer = setTimeout(tick, 1000);
      } else {
        el.hidden = false;
        el.classList.add('is-live');
        el.textContent = textLabel + ' now…';
        islandStatusTimer = null;
        islandStatusDoneTimer = setTimeout(function () {
          islandStatusDoneTimer = null;
          el.hidden = true;
          el.classList.remove('is-live');
        }, 1200);
      }
    }
    tick();
  }
  function setIsland(state, text) {
    if (state === 'off' || state === 'error') clearIslandStatus();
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
    clearIslandStatus();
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
    if (typeof updateHeaderName === 'function') updateHeaderName();
  }
  function renderIslandAvatar() {
    if (!islandAvatarEl) return;
    islandAvatarEl.innerHTML = avatarInnerHtml();
  }

  function say(txt) {
    try {
      if (isPaused) return;
      if (settingsState.replyVoice === false) return;
      txt = String(txt == null ? '' : txt).trim();
      if (!txt) return;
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

  /* ── Microphone audio constraints ─────────────────────────────
     Web Speech API creates its own internal stream; there is no public API
     to pass echoCancellation/noiseSuppression/autoGainControl into it.
     When the browser already granted mic permission we can safely preflight
     a constrained stream, verify/apply constraints, release it, and then let
     SpeechRecognition use the same permission — without a second prompt or
     breaking browsers that do not expose mediaDevices/permissions. */
  var AUDIO_CONSTRAINT_OPTIONS = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true
  };
  var micPermissionState = 'unknown';

  function refreshMicPermission() {
    try {
      if (!navigator.permissions || typeof navigator.permissions.query !== 'function') return;
      Promise.resolve(navigator.permissions.query({ name: 'microphone' })).then(function (status) {
        if (!status) return;
        if (status.state) micPermissionState = status.state;
        try {
          status.onchange = function () {
            if (status.state) micPermissionState = status.state;
          };
        } catch (e) {}
      }).catch(function () {});
    } catch (e) {}
  }
  function applyStreamAudioConstraints(stream) {
    if (!stream || typeof stream.getAudioTracks !== 'function') return;
    var tracks = stream.getAudioTracks() || [];
    for (var i = 0; i < tracks.length; i++) {
      var tr = tracks[i];
      if (!tr || typeof tr.applyConstraints !== 'function') continue;
      try {
        var made = tr.applyConstraints(AUDIO_CONSTRAINT_OPTIONS);
        if (made && typeof made.catch === 'function') made.catch(function () {});
      } catch (e) {}
    }
  }
  function prepareAudioConstraints(done) {
    var finished = false;
    var timer = setTimeout(finish, 420);
    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (typeof done === 'function') done();
    }
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      finish();
      return;
    }
    var request;
    try {
      request = navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: AUDIO_CONSTRAINT_OPTIONS.echoCancellation,
          noiseSuppression: AUDIO_CONSTRAINT_OPTIONS.noiseSuppression,
          autoGainControl: AUDIO_CONSTRAINT_OPTIONS.autoGainControl,
          channelCount: 1
        },
        video: false
      });
      if (request && typeof request.catch === 'function') {
        /* Fallback for browsers/devices that reject strict audio constraints. */
        request = request.catch(function () {
          return navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        });
      }
    } catch (e) {
      finish();
      return;
    }
    Promise.resolve(request).then(function (stream) {
      try {
        applyStreamAudioConstraints(stream);
        var tracks = stream && stream.getTracks ? stream.getTracks() : [];
        for (var i = 0; i < tracks.length; i++) {
          try { tracks[i].stop(); } catch (e2) {}
        }
      } catch (e3) {}
      setTimeout(finish, 20);
    }).catch(finish);
  }

  /* ── Recognition lifecycle ─────────────────────────────────── */
  function buildSpeechGrammar() {
    try {
      var GrammarList = window.SpeechGrammarList || window.webkitSpeechGrammarList;
      if (!GrammarList) return null;
      var seen = {}, hints = [];
      function addHint(txt) {
        var t = norm(txt);
        if (!t || t.length < 3 || t.length > 42) return;
        if (!/^[a-z0-9 ]+$/.test(t)) return;
        if (seen[t]) return;
        seen[t] = true;
        hints.push(t);
      }
      // Command phrases + page/sidebar labels + well-known routes.
      (typeof commandVocabulary !== 'undefined' ? commandVocabulary : []).slice(0, 160).forEach(addHint);
      ['go home', 'open home', 'open wish list', 'open tier list', 'open hot takes', 'open sudoku',
       'open games hub', 'open anime duel', 'open analysis', 'open top five picks', 'open top secrets',
       'open waifu gallery', 'open ai chat', 'open anime quest', 'open tournament', 'add naruto on tier s',
       'download the tier list', 'hide stickman', 'show stickman', 'voice off', 'voice on', 'light theme',
       'dark theme', 'scroll down', 'close it', 'anime duel', 'start anime duel', 'random pick'].forEach(addHint);
      /* Domain grammar boost: include real alias forms for site terms. */
      try {
        if (typeof STATIC_ALIAS_GROUPS !== 'undefined' && Array.isArray(STATIC_ALIAS_GROUPS)) {
          STATIC_ALIAS_GROUPS.forEach(function (g) {
            addHint(g.command || '');
            addHint(g.label || '');
            (g.aliases || []).forEach(function (a) { if (hints.length < 150) addHint(a); });
          });
        }
      } catch (eAlias) {}
      var side = document.querySelectorAll('#sideMenu a, #sideMenu button');
      for (var i = 0; i < side.length && i < 30; i++) addHint(side[i].textContent || side[i].getAttribute('aria-label') || '');
      var live = document.querySelectorAll('button, a, summary');
      for (var j = 0; j < live.length && hints.length < 180; j++) {
        var el = live[j];
        if (el.closest && el.closest('#voiceAvatarPanel, #voiceIsland, .vc-settings-overlay')) continue;
        var txt = (el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
        if (txt && txt.length <= 36) addHint(txt);
      }
      if (!hints.length) return null;
      var grammar = '#JSGF V1.0; grammar animehub; public <command> = ' + hints.slice(0, 180).join(' | ') + ' ;';
      var list = new GrammarList();
      list.addFromString(grammar, lang === 'bn-BD' ? 0.5 : 0.92);
      return list;
    } catch (e) { return null; }
  }

  function clearPendingSpeech() {
    if (pendingSpeechTimer) { clearTimeout(pendingSpeechTimer); pendingSpeechTimer = null; }
    pendingSpeechCandidates = null;
    pendingSpeechInterim = '';
    pendingSpeechUpdatedAt = 0;
  }
  function mergeSpeechText(base, tail) {
    base = cleanLabelRaw(base);
    tail = cleanLabelRaw(tail);
    if (!base) return tail;
    if (!tail) return base;
    var nb = norm(base), nt = norm(tail);
    if (!nt) return base;
    if (!nb) return tail;
    if (nb === nt || (' ' + nb + ' ').indexOf(' ' + nt + ' ') !== -1) return base;
    if ((' ' + nt + ' ').indexOf(' ' + nb + ' ') !== -1) return tail;
    var bt = base.split(' ').filter(Boolean), tt = tail.split(' ').filter(Boolean);
    var maxOverlap = Math.min(bt.length, tt.length);
    for (var overlap = maxOverlap; overlap > 0; overlap--) {
      var a = norm(bt.slice(bt.length - overlap).join(' '));
      var b = norm(tt.slice(0, overlap).join(' '));
      if (a && a === b) return bt.concat(tt.slice(overlap)).join(' ');
    }
    return base + ' ' + tail;
  }
  function mergeCandidateSets(base, next) {
    if (!base || !base.length) {
      return (next || []).map(function (c) { return { text: c.text, confidence: c.confidence || 0 }; });
    }
    if (!next || !next.length) return base;
    var out = [];
    var count = Math.max(base.length, next.length);
    for (var i = 0; i < count; i++) {
      var b = base[i] || base[base.length - 1];
      var n = next[i] || next[next.length - 1];
      out.push({
        text: mergeSpeechText(b.text, n.text),
        confidence: Math.max(b.confidence || 0, n.confidence || 0)
      });
    }
    return out;
  }
  function speechPreviewText() {
    if (!pendingSpeechCandidates && !pendingSpeechInterim) return '';
    var finalText = pendingSpeechCandidates && pendingSpeechCandidates.length
      ? pickBestCommandText(pendingSpeechCandidates)
      : '';
    return mergeSpeechText(finalText, pendingSpeechInterim);
  }
  function isNoisySpeech(text, candidates) {
    var t = cleanLabelRaw(text);
    if (!t) return true;
    var n = norm(t);
    if (!n || n.length < 2) return true;
    if (/^(?:u+h?|u+m+|h?m+|a+h?|e+h?|e+r+m?|o+h?|h+a+n?|h+a+a+n?|the|a|an|and|or|to|of|it|is|i|you|we|they|he|she|ok|okay|ও|হুম|আ|এই|ওই|না|হ্যাঁ)$/.test(n)) return true;
    var maxConf = 0;
    var list = candidates || pendingSpeechCandidates || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && typeof list[i].confidence === 'number' && list[i].confidence > maxConf) maxConf = list[i].confidence;
    }
    if (maxConf > 0 && maxConf < 0.35 && n.split(' ').length <= 3) {
      var commandScore = commandScoreForTranscript(t);
      if (commandScore < 75) return true;
    }
    return false;
  }
  function schedulePendingSpeechFlush() {
    if (!pendingSpeechCandidates || !pendingSpeechCandidates.length) return;
    if (pendingSpeechTimer) clearTimeout(pendingSpeechTimer);
    var now = Date.now();
    if (!pendingSpeechUpdatedAt) pendingSpeechUpdatedAt = now;
    var delay = pendingSpeechInterim ? SPEECH_TAIL_SETTLE_MS : SPEECH_SETTLE_MS;
    var remaining = SPEECH_MAX_SETTLE_MS - (now - pendingSpeechUpdatedAt);
    if (remaining < 0) remaining = 0;
    pendingSpeechTimer = setTimeout(function () {
      pendingSpeechTimer = null;
      flushPendingSpeech();
    }, Math.min(delay, remaining));
  }
  function flushPendingSpeech() {
    if (pendingSpeechTimer) { clearTimeout(pendingSpeechTimer); pendingSpeechTimer = null; }
    var candidates = pendingSpeechCandidates || [];
    var tail = cleanLabelRaw(pendingSpeechInterim || '');
    pendingSpeechCandidates = null;
    pendingSpeechInterim = '';
    pendingSpeechUpdatedAt = 0;
    if (!candidates.length) return false;
    if (tail) {
      /* Keep both the raw final hypotheses and the final+tail hypotheses.
         pickBestCommandText chooses the semantically strongest transcript, so a
         noisy trailing partial cannot overwrite a clean final command. */
      var baseCandidates = candidates;
      var seenHyp = {};
      candidates = [];
      baseCandidates.forEach(function (c) {
        var k1 = norm(c.text);
        if (k1 && !seenHyp[k1]) { seenHyp[k1] = true; candidates.push(c); }
        var mergedText = mergeSpeechText(c.text, tail);
        var k2 = norm(mergedText);
        if (k2 && !seenHyp[k2]) {
          seenHyp[k2] = true;
          candidates.push({ text: mergedText, confidence: c.confidence || 0 });
        }
      });
    }
    var finalText = pickBestCommandText(candidates);
    if (!finalText || isNoisySpeech(finalText, candidates)) {
      /* Noise/filler was ignored: clear the preview so it does not look like
         a recognised command, unless a confirmation is currently showing. */
      if (listening && !isPaused && !context.processing && !(island.dataset && island.dataset.vcConfirm === '1')) {
        heardEl.textContent = '';
        setIsland('listening', 'Listening… speak now');
      }
      return false;
    }
    var normFinal = norm(finalText);
    var now = Date.now();
    // Ignore the exact same final fragment arriving twice from some engines.
    if (normFinal === lastProcessedText && now - lastProcessedAt < 650) return false;
    lastProcessedText = normFinal;
    lastProcessedAt = now;
    captureFinalHandled = true;
    heardEl.textContent = '“' + finalText.trim() + '”';
    context.processing = true;
    if (island.dataset && island.dataset.vcConfirm === '1' && window.VoiceConstraints) {
      try { window.VoiceConstraints.cancel(); } catch (e) {}
    }
    setIsland('working', 'Processing command…');
    var result = executeCommand(finalText, { candidates: candidates, fromVoice: true });
    if (!context.asyncPending) context.processing = false;
    return result !== false || context.asyncPending;
  }

  function buildRecognition() {
    if (!supported) return null;
    var r = new SR();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 5;

    var sawNoSpeech = false;
    r.onstart = function () {
      running = true;
      sawNoSpeech = false;
      engineIdle = false;
      refreshMicPermission();
      // Important: do NOT reset the idle timer here. Auto restarts used to make
      // the 15s idle limit restart forever (and cause the 3s Pip loop).
      if (listening && !isPaused && !context.processing) {
        var preview = speechPreviewText();
        setIsland('listening', preview || 'Listening… speak now');
      }
    };
    r.onresult = function (ev) {
      captureHadSpeech = true;
      sawNoSpeech = false;
      engineIdle = false;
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
          var first = res && res[0] && res[0].transcript ? String(res[0].transcript) : '';
          if (first) interimText += first;
        }
      }
      var tail = cleanLabelRaw(interimText);
      if (candidates.length) {
        pendingSpeechCandidates = mergeCandidateSets(pendingSpeechCandidates, candidates);
        if (!pendingSpeechUpdatedAt) pendingSpeechUpdatedAt = Date.now();
      }
      pendingSpeechInterim = tail;
      // Do not execute yet: wait for the phrase to settle so a noisy partial
      // final fragment can merge with a trailing interim/final chunk.
      var preview = speechPreviewText();
      if (preview) {
        heardEl.textContent = '“' + preview + '”';
        if (!context.processing && !(island.dataset && island.dataset.vcConfirm === '1')) {
          setIsland('listening', preview.slice(0, 60));
        }
      }
      if (pendingSpeechCandidates && pendingSpeechCandidates.length) {
        schedulePendingSpeechFlush();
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
        /* Silence is not an error. Do not auto-restart in a loop; the idle
           timer will pause the mic once and wait for an Island tap. */
        sawNoSpeech = true;
        captureHadSpeech = false;
        engineIdle = true;
        clearPendingSpeech();
      } else if (err === 'aborted') {
        /* intentional pause/stop */
      } else if (err === 'network') {
        // Keep the idle timer alive, but don't spin restarts.
        engineIdle = true;
      }
    };
    r.onend = function () {
      running = false;
      // Engine finished: flush any settled final chunk immediately instead of
      // waiting out the settle timer.
      if (pendingSpeechCandidates && pendingSpeechCandidates.length) flushPendingSpeech();
      if (listening && !isPaused && !stopRequested) {
        // Restart only after an actual spoken command so the user can chain
        // commands. A silent session must end quietly (no 3s Pip loop).
        if (captureHadSpeech && captureFinalHandled && !sawNoSpeech) {
          scheduleRestart(320);
        } else {
          engineIdle = true;
        }
      } else if (!listening) {
        micBtn.textContent = isPaused ? '▶ Resume' : '▶ Start';
        micBtn.classList.remove('is-live');
      }
      sawNoSpeech = false;
    };
    return r;
  }

  function scheduleRestart(delay) {
    if (restartTimer) return;
    if (!listening || isPaused || stopRequested) return;
    restartTimer = setTimeout(function () {
      restartTimer = null;
      if (listening && !isPaused && !stopRequested && !running) startCapture();
    }, delay || 320);
  }

  function startCaptureNow() {
    if (!supported) return;
    if (!listening || isPaused || stopRequested) return;
    if (running) return;
    if (!rec) rec = buildRecognition();
    if (!rec) return;
    rec.lang = lang; /* dynamic language per settings */
    try {
      var grammar = buildSpeechGrammar();
      if (grammar) rec.grammars = grammar;
    } catch (e) {}
    captureHadSpeech = false;
    captureFinalHandled = false;
    try { rec.start(); }
    catch (e) {
      // InvalidStateError can happen on some mobile browsers right after end.
      if (e && e.name === 'InvalidStateError') {
        running = false;
        scheduleRestart(450);
      } else {
        engineIdle = true;
      }
    }
  }

  function startCapture() {
    if (!supported) return;
    if (!listening || isPaused || stopRequested || running) return;
    if (!rec) rec = buildRecognition();
    if (!rec) return;
    // Only preflight the constrained mic stream when permission is already
    // granted (no second prompt). Otherwise keep the original synchronous
    // Web Speech API start flow untouched.
    if (!audioConstraintCheckedThisSession) {
      audioConstraintCheckedThisSession = true;
      if (micPermissionState === 'granted' && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
        prepareAudioConstraints(startCaptureNow);
        return;
      }
    }
    startCaptureNow();
  }

  function startVoice(fromSidebar) {
    if (!supported) {
      openPanel();
      setIsland('error', 'Speech Recognition not supported in this browser — use text commands');
      try { document.getElementById('vcTextInput').focus(); } catch (e) {}
      return;
    }
    if (listening && running && !isPaused) return;
    clearIslandStatus();
    listening = true;
    stopRequested = false;
    isPaused = false;
    engineIdle = false;
    captureHadSpeech = false;
    captureFinalHandled = false;
    lastProcessedText = '';
    lastProcessedAt = 0;
    context.processing = false;
    clearPendingSpeech();
    audioConstraintCheckedThisSession = false;
    if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
    panel.classList.remove('is-open');
    setIsland('listening', 'Listening… speak now');
    resetSilenceTimer(); /* one full idle window from the moment mic starts */
    startCapture();
  }

  function stopVoice(announce) {
    if (window.VoiceConstraints && window.VoiceConstraints.isActive && window.VoiceConstraints.isActive()) {
      window.VoiceConstraints.cancel();
    }
    listening = false;
    isPaused = false;
    stopRequested = true;
    engineIdle = false;
    clearPendingSpeech();
    clearIslandStatus();
    if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
    if (listenRestoreTimer) { clearTimeout(listenRestoreTimer); listenRestoreTimer = null; }
    clearSilenceTimer();
    if (rec && running) { try { rec.abort ? rec.abort() : rec.stop(); } catch (e) {} }
    running = false;
    muteAllVoiceAudio();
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
    }
  }

  /* ── Panel open/close ──────────────────────────────────────── */
  function openPanel() {
    panel.classList.add('is-open');
    if (!listening && !isPaused) setIsland('', 'Voice Control');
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

  /* ── Text normalisation & ASR / Bangla/Banglish canonicalisation ── */
  function norm(s) {
    s = String(s == null ? '' : s).toLowerCase();
    try { s = s.normalize('NFC'); } catch (e) {}
    s = s.replace(/[\u0300-\u036f]/g, '');
    return s
      .replace(/[\u200c\u200d\ufeff]/g, '')
      .replace(/[^a-z0-9\u0980-\u09FF]+/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function englishDigits(s) {
    var map = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };
    return String(s || '').replace(/[০-৯]/g, function (d) { return map[d] || d; });
  }
  function applyBanglaCommandMap(s) {
    return String(s || '')
      .replace(/হোম\s*পেজ|হোমপেজ/g, ' home page ')
      .replace(/হোমে|হোম/g, ' home ')
      .replace(/হট\s*টেকস|হট\s*টেক্স|হট\s*টেক/g, ' hot takes ')
      .replace(/হট/g, ' hot takes ')
      .replace(/ওয়িশ\s*লিস্ট|ওয়িশলিস্ট|উইশ\s*লিস্ট|উইশলিস্ট/g, ' wish list ')
      .replace(/টিয়ার\s*লিস্ট|টায়ার\s*লিস্ট|টিয়ারলিস্ট|টায়ারলিস্ট/g, ' tier list ')
      .replace(/অ্যানিমে\s*ডুয়েল|এনিমে\s*ডুয়েল|অ্যানিমে\s*যুদ্ধ|এনিমে\s*যুদ্ধ/g, ' anime duel ')
      /* Site terms & natural Bangla phrases (keep ahead of generic verbs). */
      .replace(/মাইক\s*(?:বন্ধ|অফ)(?:\s*করো|\s*কর)?|ভয়েস\s*পজ(?:\s*করো|\s*কর)?/g, ' pause voice ')
      .replace(/মাইক\s*(?:চালু|অন)(?:\s*করো|\s*কর)?|ভয়েস\s*রিজিউম(?:\s*করো|\s*কর)?/g, ' resume voice ')
      .replace(/সাইন\s*ইন|সাইনইন|লগ\s*ইন|লগইন/g, ' login ')
      .replace(/সাইন\s*আউট|সাইনআউট|লগ\s*আউট|লগআউট/g, ' logout ')
      .replace(/বাড়ি(?:\s*(?:যাও|যান|চলো))?/g, ' go home ')
      .replace(/এনালাইসিস|অ্যানালাইসিস|অ্যানালিসিস/g, ' analysis ')
      .replace(/টপ\s*(?:ফাইভ|5)\s*(?:পিকস|পিক্স|পিক)/g, ' top five picks ')
      .replace(/টপ\s*সিক্রেটস?/g, ' top secrets ')
      .replace(/ওয়াইফু\s*গ্যালারি|ওয়াইফু\s*লিস্ট/g, ' waifu gallery ')
      .replace(/ওয়াইফু/g, ' waifu ')
      .replace(/ডুয়েল\s*লিডারবোর্ড/g, ' duel leaderboard ')
      .replace(/লিডারবোর্ড/g, ' leaderboard ')
      .replace(/এআই\s*(?:চ্যাট|স্যাট|ক্যাট)|এ\s*আই\s*(?:চ্যাট|স্যাট)/g, ' ai chat ')
      .replace(/ট্যুর\s*গাইড|টুর\s*গাইড|সাইট\s*(?:ট্যুর|টুর|গাইড)/g, ' tour guide ')
      .replace(/সাজেশন(?:\s*বক্স)?|সাজেস্টন(?:\s*বক্স)?|মত\s*জানাও|ফিডব্যাক/g, ' suggestion box ')
      .replace(/ওনার(?:ের)?\s*তথ্য|মালিকের\s*তথ্য/g, ' owner info ')
      .replace(/ভয়েস\s*সেটিংস/g, ' voice settings ')
      .replace(/ভয়েস\s*কাস্টমাইজ(?:েশন)?(?:\s*(?:করো|কর|করা))?/g, ' customize voice ')
      .replace(/সাইড\s*মেনু|সাইডবার/g, ' menu ')
      .replace(/মেনু/g, ' menu ')
      .replace(/গেমস\s*হাব|গেম\s*হাব/g, ' games hub ')
      .replace(/র‍্যান্ডম\s*পিক|র্যান্ডম\s*পিক|রেন্ডম\s*পিক|র‍্যান্ডম|র্যান্ডম|রেন্ডম/g, ' random pick ')
      .replace(/কুইজ|কুইস/g, ' quiz ')
      .replace(/কোয়েস্ট|কুয়েস্ট/g, ' quest ')
      .replace(/অ্যানিমে\s*অফ\s*দ্য\s*(?:ইয়ার|যেয়ার|বছর)/g, ' anime of the year ')
      .replace(/শুরু\s*(?:করো|কর|করা|করে|করুন)?/g, ' start ')
      .replace(/পজ\s*(?:করো|কর)?/g, ' pause ')
      .replace(/রিজিউম\s*(?:করো|কর)?/g, ' resume ')
      .replace(/ব্যাক/g, ' back ')
      .replace(/এর\s*মধ্যে|এর\s*ভিতর|মধ্যে/g, ' between ')
      .replace(/ভয়েস\s*বন্ধ|ভয়েস\s*অফ/g, ' voice off ')
      .replace(/ভয়েস\s*চালু|ভয়েস\s*অন/g, ' voice on ')
      .replace(/নিয়ে\s*যাও|নিয়ে\s*চলো|চলে\s*যাও|নিয়ে\s*চল/g, ' go ')
      .replace(/ডাউনলোড\s*করো|ডাউনলোড\s*কর|ডাউনলোড/g, ' download ')
      .replace(/এক্সপোর্ট\s*করো|এক্সপোর্ট\s*কর|এক্সপোর্ট/g, ' download ')
      .replace(/বন্ধ\s*করো|বন্ধ\s*কর|বন্ধ\s*করে\s*দাও|বন্ধ/g, ' close ')
      .replace(/খুলে\s*দাও|খুলে\s*দে|খোলো|খুলো|ওপেন\s*করো|ওপেন\s*কর|ওপেন/g, ' open ')
      .replace(/লুকিয়ে\s*ফেলো|লুকিয়ে\s*ফেল|লুকাও|লুকান|হাইড\s*করো|হাইড/g, ' hide ')
      .replace(/দেখাও|দেখান|শো\s*করো|শো/g, ' show ')
      .replace(/যোগ\s*করো|যোগ\s*কর|অ্যাড\s*করো|অ্যাড\s*কর|ঢোকাও|রাখো|রাখ/g, ' add ')
      .replace(/মুছে\s*ফেলো|মুছে\s*ফেল|মুছো|রিমুভ\s*করো|রিমুভ|ডিলিট\s*করো|ডিলিট/g, ' remove ')
      .replace(/খেলো|খেলতে|খেল/g, ' play ')
      .replace(/খুঁজো|খোঁজো|সার্চ\s*করো|সার্চ/g, ' search ')
      .replace(/পোস্ট\s*করো|পোস্ট\s*কর|পোস্ট/g, ' post ')
      .replace(/সাবমিট\s*করো|সাবমিট/g, ' submit ')
      .replace(/লেখো|লিখো|লিখুন/g, ' write ')
      .replace(/বলো|বলুন/g, ' say ')
      .replace(/কমাণ্ড|কমান্ড/g, ' command ')
      .replace(/কার্ড/g, ' card ')
      .replace(/নম্বর|নাম্বার/g, ' number ')
      .replace(/স্টিকম্যান/g, ' stickman ')
      .replace(/সুডোকু/g, ' sudoku ')
      .replace(/টিয়ার|টায়ার/g, ' tier ')
      .replace(/লিস্ট/g, ' list ')
      .replace(/অ্যানিমে|এনিমে/g, ' anime ')
      .replace(/ডুয়েল|যুদ্ধ|লড়াই/g, ' duel ')
      .replace(/বনাম|ভার্সাস/g, ' vs ')
      .replace(/এবং|আর/g, ' and ')
      .replace(/(^|\s)ও(\s|$)/g, '$1 and $2')
      .replace(/করো|কর|করা|করে|করুন/g, ' do ')
      .replace(/যাও|যান|চলো/g, ' go ')
      .replace(/নাম/g, ' name ')
      .replace(/পেজ/g, ' page ')
      .replace(/গেম/g, ' game ')
      .replace(/ভয়েস\s*কন্ট্রোল|ভয়েস/g, ' voice ')
      .replace(/(^|\s)অফ(?=\s|$)/g, '$1 off ');
  }
  function applyDomainSpeechCorrections(s) {
    return String(s || '')
      /* Site-specific ASR confusions (e.g. "Hot Picks" → "Hot Takes"). */
      .replace(/\bhot\s*(?:picks?|pix|kicks?|kakes?|cakes?|techs?|texts?|tacks?|tax|tags?|teks?|tex|tak(?:es?)?|takes?|take|teck)\b/g, 'hot takes')
      .replace(/\bhomepage\b/g, 'home page')
      .replace(/\bhome\s*(?:pact|pacte|peg|pej|pag|patch|pge|paje|paaj|paid|pale|paste|pace|base|pays|page)\b/g, 'home page')
      .replace(/\b(?:wish|wesh|whish|wis)\s*(?:list|lest|least|lisp|lits)\b/g, 'wish list')
      .replace(/\bwishlist\b|\bwhishlist\b|\bwishless\b/g, 'wish list')
      .replace(/\b(?:tear|tire|teer|tier|teir)\s*(?:list|lest|least)\b/g, 'tier list')
      .replace(/\btierlist\b|\btearlist\b/g, 'tier list')
      .replace(/\b(?:anime|enemy|any\s*may|anim)\s*(?:jewel|jwell|duol|dual|deul|dool|dull)\b/g, 'anime duel')
      .replace(/\b(?:suduko|sodoku|sudoko|sudokhu|suduku|sue\s*dough\s*coo|so\s*do\s*ku)\b/g, 'sudoku')
      .replace(/\bstick\s*(?:man|men|band|maan)\b|\bstickmen\b/g, 'stickman')
      .replace(/\b(?:game|games)\s*hub\b/g, 'games hub')
      .replace(/\btop\s*(?:five|5)\s*(?:picks?|pix|pixs|pick)\b/g, 'top five picks')
      .replace(/\btop\s*(?:secret|secrets|secrects?)\b/g, 'top secrets')
      .replace(/\b(?:why|wai|wife)\s*(?:foo|fu|food)\b/g, ' waifu')
      .replace(/\b(?:white|which|witch|wish|wesh|whish|wis)\s*(?:list|lest|least|lisp|lits|last|less|lost)\b/g, 'wish list')
      .replace(/\bwish\s*(?:lost|last|less|les)\b/g, 'wish list')
      .replace(/\b(?:tire|tear|teer|tier|teir)\s*(?:list|lest|least|lisp|lust)\b/g, 'tier list')
      .replace(/\b(?:hut|haat|haught|hott|hut)\s*(?:takes?|picks?|teks?|tex|tax)\b/g, 'hot takes')
      .replace(/\bai\s*chat\b|\ba\s*i\s*chat\b/g, 'ai chat')
      .replace(/\bduel\s*(?:ranking|rankings|rank)\b/g, ' duel leaderboard');
  }
  function applySpeechCorrections(s) {
    return String(s || '')
      .replace(/\bhomepage\b/g, 'home page')
      .replace(/\bhome\s*(?:pact|pacte|peg|pej|pag|patch|pge|paje|paaj|paid|pale|paste|pace|base)\b/g, 'home page')
      .replace(/\b(?:go|take|back|open|show)\s+(?:to\s+)?home\s+page\b/g, 'go home')
      .replace(/\b(?:go|take|back|open|show)\s+homepage\b/g, 'go home')
      .replace(/\bhot\s*(?:takes?|picks?|pix|kicks?|cakes?|techs?|texts?|tacks?|tax|tags?|teks?|tex|tak|teck)\b/g, 'hot takes')
      .replace(/\b(?:tear|tire|teer|tier|teir)\s*(?:list|lest|least)\b/g, 'tier list')
      .replace(/\btierlist\b/g, 'tier list')
      .replace(/\b(?:wish|wesh|whish)\s*(?:list|lest|least|lisp)\b/g, 'wish list')
      .replace(/\bwishlist\b|\bwhishlist\b/g, 'wish list')
      .replace(/\b(?:anime|enemy)\s*(?:jewel|jwell|duol|dual|deul|dull)\b/g, 'anime duel')
      .replace(/\b(?:suduko|sodoku|sudoko|sudokhu|suduku)\b/g, 'sudoku')
      .replace(/\bstick\s*men\b|\bstick\s*man\b|\bstickmen\b/g, 'stickman')
      .replace(/\b(?:downlod|downlaod|downlode|downlaud)\b/g, 'download')
      .replace(/\b(?:opne|opn|opem|oppen)\b/g, 'open')
      .replace(/\b(?:cloze|clos|clsoe)\b/g, 'close')
      .replace(/\b(?:plz|pls|please|uh+|um+|erm+|hmm+|ah+|eh+)\b/g, ' ')
      .replace(/\b(?:ocean|open)\s+(?:hot|hut|haat)\b/g, 'open hot')
      .replace(/\b(?:niye\s+jao|niye\s+ja|niye\s+cholo)\b/g, 'go')
      .replace(/\b(?:bondho\s+koro|bondho\s+kor|bondho)\b/g, 'close')
      .replace(/\b(?:khulo|kholo|khule\s+dao|kholo\s+do)\b/g, 'open')
      .replace(/\b(?:chalao|chalan|chalu\s+koro)\b/g, 'play')
      .replace(/\b(?:lukao|luka|hide\s+koro)\b/g, 'hide')
      .replace(/\b(?:dekhao|dekha|dekhan)\b/g, 'show')
      .replace(/\b(?:khojo|khujo|search\s+koro)\b/g, 'search')
      .replace(/\b(?:likho|lekho|likh)\b/g, 'write')
      .replace(/\b(?:bharo|bhor|fill\s+koro)\b/g, 'fill')
      .replace(/\b(?:koro|kor|kro|karo|koren|kore)\b/g, 'do')
      .replace(/\b(?:dao|de|den)\b/g, 'do')
      .replace(/\b(?:jao|ja|jabo|cholo|chol)\b/g, 'go');
  }
  /* Bangla/Banglish is verb-final ("wish list open"), English is verb-first.
     Move a trailing action verb forward so both word orders canonicalise to
     the same command and match the alias dictionary with full confidence. */
  function reorderTrailingCommandVerb(s) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    // Leave natural-language questions/small talk untouched.
    if (/^(?:what|how|who|why|where|when|which|can|could|would|should|will|do|does|did|is|are|am|i|you|we|they|he|she|it|there|here|let)\b/.test(s)) return s;
    // Bangla/Banglish imperative "koro" becomes a trailing "do"; drop it
    // ("wish list do" -> "wish list") before matching the alias dictionary.
    if (s.indexOf(' ') !== -1) s = s.replace(/\s+do$/, '');
    var m = s.match(/^(.{2,}?)\s+(open|close|show|hide|play|start|pause|resume|download|search|submit|post|write|say|add|remove|delete|click|select|reload|refresh|install|go)$/);
    if (!m) return s;
    s = m[2] + ' ' + m[1];
    if (s.indexOf(' ') !== -1) s = s.replace(/\s+do$/, '');
    return s;
  }
  /* Strict site rule: ANY spoken/typed command containing “hot” means Hot Takes automatically (no confirmation required). */
  function enforceHotRule(s) {
    var rawStr = String(s || '').toLowerCase();
    if (/\bhot\b/.test(rawStr) || /হট/.test(rawStr)) {
      return 'open hot takes';
    }
    var out = rawStr.replace(/\bhot\b(?:\s+(?:takes?|taks?|teks?|tex|techs?|picks?|pix|kicks?|cakes?|kakes?|tacks?|tax|tags?|take))?/g, 'hot takes');
    out = out.replace(/(?:^|\s)(?:hot\s+takes)(?:\s+hot\s+takes)+(?=\s|$)/g, ' hot takes');
    return out.replace(/\s+/g, ' ').trim();
  }
  function canonicalizeCommand(raw) {
    var s = norm(raw);
    s = englishDigits(s);
    s = applyBanglaCommandMap(s);
    s = applyDomainSpeechCorrections(s);
    s = numberWordsToDigits(s);
    s = applySpeechCorrections(s);
    s = reorderTrailingCommandVerb(s);
    s = englishDigits(s)
      .replace(/\bgo\s+to\s+home\s+page\b/g, 'go home')
      .replace(/\bhome\s+page\b/g, 'home page');
    s = enforceHotRule(s);
    return s.replace(/\s+/g, ' ').trim();
  }
  function call(fn) { if (typeof fn === 'function') fn(); }
  function clickEl(sel) {
    var el = document.querySelector(sel);
    if (el) { el.click(); return true; }
    return false;
  }
  function rememberAction(action, label, extra) {
    context.lastAction = action || '';
    context.lastTarget = label || null;
    if (action === 'open') context.lastOpened = label || null;
    if (extra) {
      Object.keys(extra).forEach(function (k) { context[k] = extra[k]; });
    }
    if (action) {
      context.recentActions.push({ action: action, label: label || '', at: Date.now() });
      if (context.recentActions.length > 12) context.recentActions.shift();
    }
  }

  /* ── Anime card lookup & navigation ────────────────────────── */
  function titleMatchScore(query, title) {
    var q = norm(query), t = norm(title);
    if (!q || !t) return 0;
    var qc = q.replace(/\s+/g, ''), tc = t.replace(/\s+/g, '');
    if (qc === tc) return 100;
    if (tc.indexOf(qc) !== -1 || qc.indexOf(tc) !== -1) {
      return qc.length >= 3 ? 86 : 0;
    }
    var qToks = q.split(' '), tToks = t.split(' ');
    var hit = 0, phit = 0;
    for (var i = 0; i < qToks.length; i++) {
      if (qToks[i].length <= 1) continue;
      var best = 0;
      for (var j = 0; j < tToks.length; j++) {
        var sim = window.FuzzyMatcher && window.FuzzyMatcher.tokenSimilarity
          ? window.FuzzyMatcher.tokenSimilarity(qToks[i], tToks[j])
          : (qToks[i] === tToks[j] ? 1 : 0);
        if (sim > best) best = sim;
      }
      if (best >= 0.86) hit++;
      if (best >= 0.7) phit++;
    }
    if (hit) return Math.round((hit / qToks.length) * 86 + (hit === qToks.length ? 4 : 0));
    if (phit) return Math.round((phit / qToks.length) * 68);
    var fuzzy = window.FuzzyMatcher ? window.FuzzyMatcher.phraseScore(q, t) : 0;
    return fuzzy >= 0.7 ? Math.round(fuzzy * 75) : 0;
  }
  function findCardByTitle(query) {
    var q = norm(query);
    if (!q) return null;
    var cards = document.querySelectorAll('#grid .card:not(.award-clone)');
    var best = null, bestScore = -1;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var titleEl = c.querySelector('.title, .card-title, .anime-title, h3, h4, .card-front h3');
      var t = (titleEl && (titleEl.getAttribute('data-title') || titleEl.textContent)) ||
              c.getAttribute('data-anime') || c.getAttribute('data-title') || '';
      var score = titleMatchScore(q, t);
      if (score > bestScore) { bestScore = score; best = c; }
    }
    return bestScore >= 58 ? best : null;
  }
  function goToCard(num) {
    if (typeof window.goHome === 'function') window.goHome();
    var cards = document.querySelectorAll('#grid .card');
    for (var i = 0; i < cards.length; i++) {
      var numEl = cards[i].querySelector('.number');
      var n = numEl ? parseInt((numEl.textContent || '').replace(/\D/g, ''), 10) : 0;
      if (n === num) {
        try { cards[i].scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
        cards[i].classList.add('vc-card-flash');
        (function (card) { setTimeout(function () { card.classList.remove('vc-card-flash'); }, 2600); })(cards[i]);
        return true;
      }
    }
    return false;
  }

  /* ── Anime Duel parser / runner ────────────────────────────── */
  function parseDuelRequest(raw, s) {
    if (!s) return null;
    var wants = /\b(?:duel|battle|versus|vs)\b/.test(s);
    if (!wants) return null;
    var t = ' ' + s + ' ';
    t = t.replace(/^\s*(?:please\s+)?(?:open|start|play|begin|run|create|do|make|go\s+to|show)\s+/, ' ');
    t = t.replace(/\b(?:anime\s+)?(?:duel|battle)\b/g, ' ');
    t = t.replace(/\bbetween\b/g, ' ');
    for (var k = 0; k < 4; k++) {
      t = t.replace(/\s+(?:do|go|please|now|for\s+me)\s*$/, ' ');
    }
    t = t.replace(/\s+/g, ' ').trim();
    if (!t) return null;
    var parts = null;
    var seps = [
      /\s+(?:vs|versus)\s+/,
      /\s+against\s+/,
      /\s+with\s+/,
      /\s+and\s+/
    ];
    for (var i = 0; i < seps.length; i++) {
      var m = t.match(seps[i]);
      if (m && m.index > 0) {
        var a = t.slice(0, m.index).trim();
        var b = t.slice(m.index + m[0].length).trim();
        if (a && b) { parts = [a, b]; break; }
      }
    }
    if (!parts) return null;
    var cleanTitle = function (x) {
      return x.replace(/^(?:the\s+)?(?:anime\s+)?/, '')
        .replace(/\s+(?:anime|duel|battle|do|go|please|now)$/g, '')
        .replace(/\s+/g, ' ').trim();
    };
    var titleA = cleanTitle(parts[0]);
    var titleB = cleanTitle(parts[1]);
    if (!titleA || !titleB) return null;
    return { a: titleA, b: titleB };
  }
  function runDuelBetween(a, b) {
    var DS = window.DuelSystem;
    if (!DS || typeof DS.toggle !== 'function' || !DS.state) {
      fail('Duel system not found');
      return false;
    }
    if (typeof window.goHome === 'function') window.goHome();
    if (!DS.state.isActive) {
      DS.toggle();
      if (!DS.state.isActive) {
        fail('Duel only activates on the Home page');
        return false;
      }
    }
    var c1 = findCardByTitle(a), c2 = findCardByTitle(b);
    if (!c1 || !c2) {
      var missing = [];
      if (!c1) missing.push(a);
      if (!c2) missing.push(b);
      fail('Duel: "' + missing.join('" and "') + '" card not found');
      return false;
    }
    [c1, c2].forEach(function (card, idx) {
      setTimeout(function () {
        card.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      }, 320 + idx * 430);
    });
    rememberAction('duel', a + ' vs ' + b, {
      activeView: 'duel',
      lastDuel: { a: a, b: b }
    });
    ok('⚔️ Duel: ' + a + ' vs ' + b);
    return true;
  }

  /* ── Game name aliases ─────────────────────────────────────── */
  var gameAliases = {
    'quest': 'quest', 'anime quest': 'quest', 'trivia': 'quest',
    'tournament': 'tournament', 'anime tournament': 'tournament', 'bracket': 'tournament',
    'guess the anime': 'card', 'guess anime': 'card', 'clue game': 'card', 'clues game': 'card',
    'guess the character': 'character', 'character guess': 'character', 'guess character': 'character',
    'emoji anime': 'emoji', 'emoji game': 'emoji',
    'true or false': 'truefalse', 'true false': 'truefalse', 'truefalse': 'truefalse',
    'title scramble': 'scramble', 'scramble': 'scramble', 'title scramble game': 'scramble',
    'initials challenge': 'initials', 'initials': 'initials', 'initial game': 'initials',
    'anime memory': 'memory', 'memory game': 'memory', 'memory': 'memory',
    'timeline rush': 'timeline', 'timeline': 'timeline', 'timeline game': 'timeline',
    'anime duel rush': 'fight', 'duel rush': 'fight', 'fight game': 'fight', 'anime fight': 'fight',
    'strongest round': 'power', 'power game': 'power',
    'genre rush': 'genre', 'genre game': 'genre', 'guess genre': 'genre',
    'action arcade': 'arcade', 'arcade': 'arcade', 'itch game': 'arcade', 'itch games': 'arcade',
    'anime relic hunt': 'relic', 'relic hunt': 'relic', 'relic': 'relic',
    'chakra tug of war': 'tug', 'tug of war': 'tug', 'tug': 'tug', 'chakra tug': 'tug',
    'kunai reflex duel': 'kunai', 'kunai reflex': 'kunai', 'kunai': 'kunai', 'reflex duel': 'kunai',
    'anime tic tac toe': 'ttt', 'tic tac toe': 'ttt', 'ttt': 'ttt',
    'emoji and quote duel': 'quote', 'emoji quote duel': 'quote', 'quote duel': 'quote',
    'relic dash': 'relicdash', 'card arena': 'relicdash', 'relicdash': 'relicdash',
    'aura seal': 'auraseal', 'aura seal reflex': 'auraseal', 'auraseal': 'auraseal',
    'twin orb': 'twinorb', 'twin orb relic hunt': 'twinorb', 'twinorb': 'twinorb',
    'rune grid': 'runegrid', 'rune grid shatter': 'runegrid', 'runegrid': 'runegrid',
    'tenfold': 'tenfold', 'pair seal': 'tenfold', 'tenfold pair seal': 'tenfold',
    'fate dice': 'fatedice', 'fatedice': 'fatedice', 'dice game': 'fatedice',
    'stampede': 'stampede', 'stampede surge': 'stampede', 'beast and blade': 'stampede',
    'triple seal': 'tripleseal', 'relic triad': 'tripleseal', 'tripleseal': 'tripleseal',
    'frame shift': 'frameshift', 'anime slide': 'frameshift', 'frameshift': 'frameshift', 'slide puzzle': 'frameshift',
    'barrier clash': 'barrierclash', 'brick blast': 'barrierclash', 'barrierclash': 'barrierclash',
    'quad seal': 'quadseal', 'connect four': 'quadseal', 'quadseal': 'quadseal', '4 in a row': 'quadseal',
    'sudoku': 'ciphergrid', 'anime sudoku': 'ciphergrid', 'sudoku game': 'ciphergrid',
    'so do ku': 'ciphergrid', 'sue dough coo': 'ciphergrid', 'sodoku': 'ciphergrid',
    'cipher grid': 'ciphergrid', 'ciphergrid': 'ciphergrid', 'cipher grid anime sudoku': 'ciphergrid'
  };
  function gameKeyFromText(t) {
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
    if (window.AnimeGames && Array.isArray(window.AnimeGames.games)) {
      for (i = 0; i < window.AnimeGames.games.length; i++) {
        var g = window.AnimeGames.games[i];
        if (!g || !g.title) continue;
        var gt = norm(g.title);
        if (t === gt || compact === gt.replace(/\s+/g, '') || (' ' + t + ' ').indexOf(' ' + gt + ' ') !== -1) return g.key;
        var toks = gt.split(' ').filter(function (x) { return x.length > 2; });
        if (toks.length >= 2 && toks.every(function (tok) { return hasWord(t, tok); })) return g.key;
      }
    }
    for (i = 0; i < keys.length; i++) {
      k = keys[i];
      var toks2 = k.split(' ');
      if (toks2.length > 1 && toks2.every(function (tok) { return hasWord(t, tok); })) return gameAliases[k];
    }
    return null;
  }
  function openGameByName(q) {
    var key = gameKeyFromText(q);
    if (!key) {
      if (typeof window.openGamesHub === 'function') window.openGamesHub();
      return null;
    }
    if (typeof window.openGamesHub === 'function') {
      window.openGamesHub();
    } else if (window.AnimeGames && typeof window.AnimeGames.open === 'function') {
      window.AnimeGames.open();
    }
    if (key === 'quest') {
      var qbtn = document.getElementById('animeQuestBtn');
      if (qbtn) qbtn.click();
      return key;
    }
    if (key === 'tournament' && typeof window.openTournament === 'function') {
      window.openTournament();
      return key;
    }
    var tries = 0;
    function launch() {
      if (window.AnimeGames && typeof window.AnimeGames._openGameScreen === 'function') {
        try {
          window.AnimeGames._openGameScreen(key);
          return;
        } catch (e) {}
      }
      tries++;
      if (tries < 10) setTimeout(launch, 160);
    }
    setTimeout(launch, 260);
    return key;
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

  /* ── Dynamic Page Element & Context Recognition ───────────── */
  function ok(msg) {
    msg = String(msg == null ? '' : msg);
    context.lastResult = msg;
    setIsland('success', msg);
    if (island.dataset && island.dataset.vcConfirm) {
      delete island.dataset.vcConfirm;
      island.classList.remove('is-suggesting');
    }
    say(msg.replace(/[⚔🎙✨🔥]/g, '').trim());
    scheduleListenRestore();
  }
  function fail(msg) {
    msg = String(msg == null ? '' : msg);
    context.lastResult = msg;
    setIsland('error', msg);
  }

  function isVisibleEl(el) {
    if (!el || !el.isConnected) return false;
    try {
      if (el.getClientRects().length === 0) return false;
      var node = el;
      while (node && node.nodeType === 1) {
        var cs = window.getComputedStyle ? window.getComputedStyle(node) : null;
        if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse' || cs.pointerEvents === 'none' || parseFloat(cs.opacity || '1') <= 0.01)) return false;
        if (node.hidden || (node.getAttribute && node.getAttribute('aria-hidden') === 'true')) return false;
        if (node === document.body || node === document.documentElement) break;
        node = node.parentElement;
      }
      var r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    } catch (e) { return false; }
  }
  function inVoiceUI(el) {
    return !!(el && el.closest && el.closest('#voiceAvatarPanel, #voiceIsland, .vc-settings-overlay, .vc-waifu-banner, .vc-waifu-confirm'));
  }
  function cleanLabelRaw(s) {
    return String(s == null ? '' : s)
      .replace(/[\u200c\u200d\ufeff]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function rawLabelForElement(el) {
    var raw = '';
    if (el.matches && el.matches('.card')) {
      var ctitle = el.querySelector('.title, .card-title, .anime-title, h3, h4, .card-front h3');
      raw = (ctitle && (ctitle.getAttribute('data-title') || ctitle.textContent)) || el.getAttribute('data-anime') || el.getAttribute('data-title') || '';
    } else if (el.matches && el.matches('.waifu-card')) {
      var wt = el.querySelector('.waifu-info h3, h3');
      raw = wt ? wt.textContent : '';
    } else if (el.matches && (el.matches('.ag-game') || el.matches('.ag-game-tile'))) {
      var gt = el.querySelector('.ag-game-title');
      raw = gt ? gt.textContent : '';
    } else if (el.matches && el.matches('.pill')) {
      raw = el.getAttribute('data-genre') || el.textContent;
    } else {
      if (el.tagName === 'INPUT') {
        raw = el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('value') || el.value || el.getAttribute('placeholder') || '';
      } else {
        raw = el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('data-title') || el.textContent || '';
        if (!cleanLabelRaw(raw) || cleanLabelRaw(raw).length > 65) {
          var img = el.querySelector && el.querySelector('img[alt]');
          if (img && img.getAttribute('alt')) raw = img.getAttribute('alt');
        }
      }
    }
    raw = cleanLabelRaw(raw);
    if (!raw) raw = cleanLabelRaw(el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('data-title') || el.id || '');
    return raw;
  }
  function discoverActionableElements() {
    var selectors = 'button, a, [role="button"], [onclick], input[type="button"], input[type="submit"], ' +
                    '.card, .waifu-card, .ag-game, .ag-game-tile, .pill, .tl2-chip, .tl2-tag, summary, ' +
                    '[data-cmd], [data-tier], [data-act], [tabindex]:not([tabindex="-1"])';
    var els;
    try { els = Array.prototype.slice.call(document.querySelectorAll(selectors)); } catch (e) { return []; }
    var actionables = [];
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (inVoiceUI(el)) continue;
      if (el.disabled) continue;
      var fromMenu = !!(el.closest && el.closest('#sideMenu'));
      var visible = isVisibleEl(el);
      if (!visible && !fromMenu) continue;
      var rawText = rawLabelForElement(el);
      if (!rawText || rawText.length > 90) continue;
      var labelCandidates = [
        rawText,
        el.getAttribute && el.getAttribute('aria-label'),
        el.getAttribute && el.getAttribute('title'),
        el.getAttribute && el.getAttribute('data-title'),
        el.getAttribute && el.getAttribute('data-cmd'),
        el.getAttribute && el.getAttribute('data-genre'),
        el.getAttribute && el.getAttribute('placeholder'),
        el.getAttribute && el.getAttribute('data-act'),
        el.id || ''
      ];
      var labels = [];
      for (var l = 0; l < labelCandidates.length; l++) {
        var ln = norm(labelCandidates[l]);
        if (ln && labels.indexOf(ln) === -1) labels.push(ln);
      }
      if (!labels.length) continue;
      actionables.push({
        element: el,
        rawText: rawText,
        text: labels[0],
        labels: labels,
        id: el.id || '',
        tag: (el.tagName || '').toLowerCase(),
        visible: visible,
        fromMenu: fromMenu
      });
    }
    return actionables;
  }
  function labelMatchScore(q, label) {
    if (!q || !label) return 0;
    if (q === label) return 100;
    var qc = q.replace(/\s+/g, ''), lc = label.replace(/\s+/g, '');
    if (qc && qc === lc) return 98;
    if (label.length >= 3 && (' ' + q + ' ').indexOf(' ' + label + ' ') !== -1) {
      return Math.min(95, 74 + Math.min(18, label.length));
    }
    if (q.length >= 3 && (' ' + label + ' ').indexOf(' ' + q + ' ') !== -1) {
      return Math.min(93, 78 + Math.min(14, q.length) - Math.min(8, Math.max(0, label.length - q.length) / 3));
    }
    var phrase = window.FuzzyMatcher ? window.FuzzyMatcher.phraseScore(q, label) : phraseScore(q, label) / 100;
    var score = Math.round(phrase * 86);
    if (label.length <= 2) score -= 25;
    return Math.max(0, score);
  }
  function cleanDynamicQuery(query) {
    var t = norm(query);
    t = t.replace(/^(?:the|a|an|on|to|at|in)\s+/, '')
      .replace(/\s+(?:button|link|tab|option|item|field|box|input|textarea)$/g, '')
      .replace(/^(?:the|a|an|on|to|at|in)\s+/, '')
      .replace(/\s+/g, ' ').trim();
    return t;
  }
  function matchDynamicElement(query, opts) {
    opts = opts || {};
    var actionables = discoverActionableElements();
    var q = cleanDynamicQuery(query);
    if (!q) return null;
    var minScore = typeof opts.minScore === 'number' ? opts.minScore : 67;
    var includeHidden = opts.includeHidden !== false;
    var best = null, bestScore = -1;
    for (var i = 0; i < actionables.length; i++) {
      var item = actionables[i];
      if (!includeHidden && !item.visible) continue;
      var score = 0;
      for (var j = 0; j < item.labels.length; j++) {
        var sc = labelMatchScore(q, item.labels[j]);
        if (sc > score) score = sc;
      }
      if (item.id) {
        var idNorm = norm(item.id);
        if (idNorm && (idNorm === q || idNorm.replace(/\s+/g, '') === q.replace(/\s+/g, ''))) score = Math.max(score, 99);
      }
      if (item.visible) score += 4;
      else if (item.fromMenu) score += 1;
      if (score > bestScore) { bestScore = score; best = item; }
    }
    if (best && bestScore >= minScore) {
      return {
        element: best.element,
        rawText: best.rawText,
        text: best.text,
        id: best.id,
        score: bestScore,
        visible: best.visible,
        fromMenu: best.fromMenu
      };
    }
    return null;
  }
  function clickDynamicItem(item, raw) {
    if (!item || !item.element) return false;
    var el = item.element;
    if (el.disabled) return false;
    try {
      if (typeof el.click === 'function') el.click();
      else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    } catch (e) {
      try { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); } catch (e2) { return false; }
    }
    rememberAction('click', item.rawText || item.text || item.id);
    return true;
  }

  /* ── Dynamic form field recognition + filling ─────────────── */
  function fieldLabelText(el) {
    var txt = '';
    if (el.id) {
      try {
        var lab = document.querySelector('label[for="' + String(el.id).replace(/"/g, '\\"') + '"]');
        if (lab) txt = lab.textContent || '';
      } catch (e) {}
    }
    if (!txt) {
      var parentLabel = el.closest && el.closest('label');
      if (parentLabel) txt = parentLabel.textContent || '';
    }
    if (!txt && el.previousElementSibling) {
      var prev = el.previousElementSibling;
      if (prev.tagName === 'LABEL' || prev.classList.contains('label') || prev.classList.contains('field-label')) txt = prev.textContent || '';
    }
    return cleanLabelRaw(txt);
  }
  function discoverInputFields() {
    var els;
    try {
      els = Array.prototype.slice.call(document.querySelectorAll('input, textarea, [contenteditable="true"]'));
    } catch (e) { return []; }
    var fields = [];
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (inVoiceUI(el)) continue;
      if (el.disabled || el.readOnly) continue;
      if (el.tagName === 'INPUT') {
        var type = String(el.getAttribute('type') || 'text').toLowerCase();
        if (/^(hidden|button|submit|reset|checkbox|radio|file|image|range|color)$/.test(type)) continue;
      }
      if (!isVisibleEl(el)) continue;
      var label = fieldLabelText(el);
      var placeholder = el.getAttribute('placeholder') || '';
      var aria = el.getAttribute('aria-label') || '';
      var title = el.getAttribute('title') || '';
      var meta = [el.id, el.name, placeholder, aria, title, label, el.className].join(' ');
      var metaNorm = norm(meta);
      var friendly = placeholder || aria || label || title || el.id || el.name || 'field';
      var isSearch = (el.tagName === 'INPUT' && String(el.getAttribute('type') || '').toLowerCase() === 'search') ||
                     /\b(?:search|find|look for|query)\b/.test(metaNorm) ||
                     /(^|\s)search/.test(norm(el.id || ''));
      fields.push({
        element: el,
        id: el.id || '',
        type: el.tagName === 'INPUT' ? String(el.getAttribute('type') || 'text').toLowerCase() : (el.tagName || '').toLowerCase(),
        label: cleanLabelRaw(friendly).slice(0, 48),
        metaNorm: metaNorm,
        metaTokens: metaNorm.split(' ').filter(Boolean),
        isSearch: isSearch,
        value: function () { return this.element.isContentEditable ? (this.element.textContent || '') : (this.element.value || ''); }
      });
    }
    return fields;
  }
  function matchInputField(target) {
    var q = norm(target)
      .replace(/\b(?:the|a|an|input|field|box|textarea|text|form|into|inside|in|on|to|for|of)\b/g, ' ')
      .replace(/\s+/g, ' ').trim();
    if (!q) return null;
    var fields = discoverInputFields();
    var qTokens = q.split(' ').filter(Boolean);
    var best = null, bestScore = 0;
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      var score = 0;
      var idN = norm(f.id);
      if (idN && (idN === q || idN.replace(/\s+/g, '') === q.replace(/\s+/g, ''))) score = 100;
      if (score < 95 && norm(f.label) === q) score = Math.max(score, 94);
      if (!score && f.metaNorm.indexOf(q) !== -1) score = 88;
      if (!score && qTokens.length) {
        var hit = 0;
        for (var j = 0; j < qTokens.length; j++) {
          var tok = qTokens[j];
          if (tok.length < 2) continue;
          if (f.metaNorm.indexOf(tok) !== -1) { hit++; continue; }
          if (tok.length >= 4) {
            var ftoks = f.metaTokens;
            for (var k = 0; k < ftoks.length; k++) {
              if (window.FuzzyMatcher && window.FuzzyMatcher.tokenSimilarity(tok, ftoks[k]) >= 0.84) { hit++; break; }
            }
          }
        }
        if (hit === qTokens.length) score = 76 + Math.min(10, q.length);
        else if (hit > 0) score = Math.round(42 + 34 * (hit / qTokens.length));
      }
      if (score > bestScore) { bestScore = score; best = f; }
    }
    return bestScore >= 58 ? best : null;
  }
  function pickInputForValue(value, target) {
    if (target) {
      var byTarget = matchInputField(target);
      if (byTarget) return byTarget;
      return null;
    }
    var fields = discoverInputFields();
    if (!fields.length) return null;
    var active = document.activeElement;
    if (active) {
      for (var a = 0; a < fields.length; a++) {
        if (fields[a].element === active || fields[a].element.contains(active)) {
          var ar = {
            w: active.getBoundingClientRect ? active.getBoundingClientRect().width : active.offsetWidth,
            h: active.getBoundingClientRect ? active.getBoundingClientRect().height : active.offsetHeight,
            r: active.getBoundingClientRect ? active.getBoundingClientRect() : null
          };
          var inView = ar.w > 0 && ar.h > 0 && (!ar.r || (ar.r.right > 0 && ar.r.bottom > 0 && ar.r.left < window.innerWidth && ar.r.top < window.innerHeight));
          if (inView) return fields[a];
        }
      }
    }
    var ht = document.getElementById('hotTakesContainer');
    if (ht && isVisibleEl(ht)) {
      var nameEl = document.getElementById('htUserName');
      var commentEl = document.getElementById('htComment');
      var nameField = null, commentField = null;
      fields.forEach(function (f) {
        if (f.element === nameEl) nameField = f;
        if (f.element === commentEl) commentField = f;
      });
      var val = String(value || '').trim();
      var words = val ? val.split(/\s+/).filter(Boolean) : [];
      var sentenceLike = /\b(?:is|are|was|were|am|be|been|best|worst|peak|overrated|underrated|mid|goat|fire|trash|love|hate|like|better|than|because|should|would|could|can|will|anime|manga|episode|ending|story|character|plot|season|movie|film|show|watched|watch|take|opinion)\b/i.test(val) ||
        /[.!?]$/.test(val) || words.length > 4 || val.length > 26;
      if (sentenceLike && commentField) return commentField;
      if (nameField && (!String(nameField.value()).trim() || !sentenceLike)) return nameField;
      if (commentField) return commentField;
      if (nameField) return nameField;
    }
    var nonSearch = fields.filter(function (f) { return !f.isSearch; });
    var inForm = nonSearch.filter(function (f) {
      var el = f.element;
      return !!(el.closest && el.closest('form, .modal, .overlay, [role="dialog"], .login, .auth, #loginPage, #chatBox, .chat-sidebar, .wl-overlay, #hotTakesContainer'));
    });
    var list = inForm.length ? inForm : nonSearch;
    if (list.length === 1) return list[0];
    var empty = list.filter(function (f) { return !String(f.value()).trim(); });
    if (empty.length === 1) return empty[0];
    return null;
  }
  function fillInputField(field, value) {
    if (!field || !field.element) return false;
    var el = field.element;
    value = String(value == null ? '' : value);
    try {
      if (el.isContentEditable) {
        el.textContent = value;
      } else {
        var proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
        var desc = Object.getOwnPropertyDescriptor(proto, 'value');
        if (desc && desc.set) desc.set.call(el, value);
        else el.value = value;
      }
      try { el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: value })); }
      catch (e) { el.dispatchEvent(new Event('input', { bubbles: true })); }
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (e) {
      try { el.value = value; el.dispatchEvent(new Event('input', { bubbles: true })); } catch (e2) { return false; }
    }
    rememberAction('fill', field.label || field.id || 'field', {
      lastFilled: { id: field.id, label: field.label, value: value.slice(0, 120) }
    });
    return true;
  }
  function trimQuotes(v) {
    return String(v == null ? '' : v)
      .replace(/^[\s"'“”‘’`]+/, '')
      .replace(/[\s"'“”‘’`]+$/, '')
      .replace(/\s+/g, ' ').trim();
  }
  function parseFillIntent(raw, s) {
    var rr = cleanLabelRaw(raw);
    if (!rr) return null;
    var m;
    m = rr.match(/^(?:my\s+|amar\s+)?(?:name|naam)\s+(?:is|hobe|hocche|hoy|set\s+to|to|din|dao|daw|:)\s*(.+)$/i);
    if (m && m[1]) return { target: 'name', value: trimQuotes(m[1]) };
    m = rr.match(/^(?:my\s+|amar\s+)?(?:name|naam)\s+(.+)$/i);
    if (m && m[1] && !/^(?:a|an|the|some|any|random|list|show|open|close|new)\b/i.test(m[1])) {
      return { target: 'name', value: trimQuotes(m[1]) };
    }
    m = rr.match(/^(?:আমার\s+)?নাম\s+(?:হলো|হচ্ছে|হবে|দিন|দাও|:)?\s*(.+)$/);
    if (m && m[1]) return { target: 'name', value: trimQuotes(m[1]) };
    m = rr.match(/^(?:name|naam)\s+(?:field|box)?\s*(?:e|te|re|in|to)?\s+(.+?)\s+(?:write|likho|likh|lekho|fill|bharo|bhor|do)$/i);
    if (m && m[1]) return { target: 'name', value: trimQuotes(m[1]) };
    m = rr.match(/^(?:change|update|set)\s+(?:my\s+|the\s+)?(?:name|naam)\s+(?:to|as|with|:)?\s*(.+)$/i);
    if (m && m[1]) return { target: 'name', value: trimQuotes(m[1]) };
    m = rr.match(/^(?:enter|type|write|fill|put|likho|lekho)\s+(?:the\s+)?(?:name|naam)\s+(?:as|with|to|:)?\s*(.+)$/i);
    if (m && m[1]) return { target: 'name', value: trimQuotes(m[1]) };
    m = rr.match(/^(?:fill|set|type|enter|write|input|put|change|update)\s+(?:the\s+)?(.+?)\s+(?:with|to|as|:)\s+(.+)$/i);
    if (m && m[1] && m[2]) return { target: m[1], value: trimQuotes(m[2]) };
    m = rr.match(/^(?:type|enter|write|fill|input|put|likho|likh|lekho|bharo|bhor)\s+(.+?)\s+(?:in|into|on|inside|to)\s+(?:the\s+)?(.+?)(?:\s+(?:field|box|input|textarea))?$/i);
    if (m && m[1] && m[2]) return { target: m[2], value: trimQuotes(m[1]) };
    m = rr.match(/^(.+?)\s+(?:field|box)?\s*(?:e|te|re)\s+(.+?)\s+(?:write|likho|likh|lekho|fill|bharo|bhor)$/i);
    if (m && m[1] && m[2]) return { target: m[1], value: trimQuotes(m[2]) };
    m = rr.match(/^(?:type|enter|write|fill|likho|likh|lekho|bharo|bhor|post)\s+(?:a\s+|an\s+|the\s+)?(?:take|comment|message)\s+(?:that\s+)?(.+)$/i);
    if (m && m[1]) return { target: 'comment', value: trimQuotes(m[1]) };
    m = rr.match(/^(?:type|enter|write|fill|likho|likh|lekho|bharo|bhor)\s+(.+)$/i);
    if (m && m[1]) return { target: '', value: trimQuotes(m[1]) };
    // Bangla script: "নাম ফারদিন আহমেদ" / "কমেন্ট নারুতো সেরা"
    m = rr.match(/^(?:নাম|নামে)\s+(.+)$/);
    if (m && m[1]) return { target: 'name', value: trimQuotes(m[1]) };
    return null;
  }
  function performFillIntent(intent) {
    if (!intent || !intent.value) return false;
    var field = pickInputForValue(intent.value, intent.target || '');
    if (!field) {
      if (intent.target) { fail('No matching input field found'); return true; }
      return false;
    }
    if (!fillInputField(field, intent.value)) return false;
    var nm = norm(field.label || '') + ' ' + norm(field.id || '');
    if (/name/.test(nm) && field.type !== 'password' && !field.isSearch) {
      ok('Name set to ' + intent.value.slice(0, 36));
    } else if (/password/.test(nm) || field.type === 'password') {
      ok('Filled ' + (field.label || 'field'));
    } else {
      ok('Entered text in ' + (field.label || 'field'));
    }
    return true;
  }
  function submitActiveForm() {
    var ht = document.getElementById('hotTakesContainer');
    if (ht && isVisibleEl(ht)) {
      var nameI = document.getElementById('htUserName');
      var comI = document.getElementById('htComment');
      var btn = document.getElementById('htSubmitBtn');
      if (!nameI || !comI || !btn) return false;
      if (!String(nameI.value || '').trim()) {
        fail('Tell me your name first — say “Name Fardin Ahmed”');
        return true;
      }
      if (!String(comI.value || '').trim()) {
        fail('Write your take first — say “Type Naruto is peak”');
        return true;
      }
      btn.click();
      rememberAction('submit', 'Hot Takes');
      ok('Take posted');
      return true;
    }
    var forms = Array.prototype.slice.call(document.querySelectorAll('form'));
    for (var i = 0; i < forms.length; i++) {
      var form = forms[i];
      if (inVoiceUI(form) || !isVisibleEl(form)) continue;
      var sb = form.querySelector('button[type="submit"], input[type="submit"], button:not([type])');
      if (sb && isVisibleEl(sb) && !sb.disabled) {
        sb.click();
        rememberAction('submit', 'form');
        ok('Submitted');
        return true;
      }
    }
    var btn2 = document.querySelector('#agSubmitBtn, .ht-submit');
    if (btn2 && isVisibleEl(btn2)) {
      btn2.click();
      rememberAction('submit', cleanLabelRaw(btn2.textContent) || 'submit');
      ok('Submitted');
      return true;
    }
    return false;
  }
  function handleBareFill(raw) {
    var value = trimQuotes(cleanLabelRaw(raw));
    if (!value || value.length > 300) return false;
    var field = pickInputForValue(value, '');
    if (!field) return false;
    var activeFill = field.element === document.activeElement;
    var words = value.split(/\s+/).filter(Boolean);
    // Bare speech (no "type/name/fill" verb) should only auto-fill short,
    // value-like phrases such as "Fardin Ahmed". Longer sentences are left
    // for fuzzy/AI resolution or explicit "Type ..." commands.
    var conversational = /[?？]$/.test(String(raw || '').trim()) ||
      /^(?:can|could|would|should|do|does|did|what|why|how|who|where|when|which|tell|show|give|find|help|please|let|make|bless|unleash|visit|open|close|click|press|go|take|play|start|stop|turn|toggle|download|hide|remove|delete|add|set|search|explain|talk|say|speak|list|suggest|recommend|remind|call|ask)\b/i.test(value) ||
      /\b(?:koro|karo|kor|dao|cholo|kholo|khulo|bondho|lukao|dekhao|bolo|jano|paro|please)\b/i.test(value);
    if (!activeFill && (words.length > 4 || conversational)) return false;
    if (!field.isSearch && (activeFill || field.id === 'htUserName' || field.id === 'htComment' || field.id === 'chatInput' || field.label)) {
      if (!fillInputField(field, value)) return false;
      var nm = norm(field.label || '') + ' ' + norm(field.id || '');
      if (/name/.test(nm) && field.type !== 'password') ok('Name set to ' + value.slice(0, 36));
      else ok('Entered text in ' + (field.label || 'field'));
      return true;
    }
    return false;
  }
  function extractClickTarget(s) {
    var t = String(s || '').trim();
    if (!t) return '';
    var m = t.match(/^(?:open|click|tap|press|select|choose|pick|go\s+to|navigate\s+to|show|launch|play|start|toggle|activate|turn\s+on|turn\s+off|enable|disable)\s+(.+)$/);
    if (!m) {
      m = t.match(/^(.+?)\s+(?:ko\s+)?(?:open|click|press|select|choose|tap|play|launch|start|show|toggle)\s*(?:do|now)?$/);
    }
    if (!m) return '';
    var target = m[1]
      .replace(/^(?:the|a|an|on|to|at|in)\s+/, '')
      .replace(/\s+(?:button|link|tab|option|item|field|box)$/g, '')
      .replace(/\s+/g, ' ').trim();
    return target;
  }
  function handleDynamicCommand(raw, s, opts) {
    if (opts && opts._noDynamic) return false;
    if (/^(?:open|kholo|khulo|khol|open\s+do|open\s+koro)$/.test(s)) {
      if (typeof window.openMenu === 'function') {
        window.openMenu();
        rememberAction('open', 'Menu', { activeView: 'menu' });
        ok('Menu opened — tell me what to open');
        return true;
      }
    }
    if (/^(?:post|submit|send|publish)(?:\s+(?:it|this|that|now|the\s+(?:take|post|comment)|take|comment))?$/.test(s) ||
        hasFuzzy(s, ['post it', 'submit it', 'post take', 'submit form', 'post the take', 'submit the take'])) {
      if (submitActiveForm()) return true;
    }
    var fill = parseFillIntent(raw, s);
    if (fill) {
      if (performFillIntent(fill)) return true;
      if (fill.target) return true;
    }
    var target = extractClickTarget(s);
    if (target) {
      if (target.length > 1) {
        var item = matchDynamicElement(target, { minScore: 66, includeHidden: true });
        if (item) {
          if (clickDynamicItem(item, raw)) {
            ok('Clicked ' + (item.rawText || item.text || target).slice(0, 35));
            return true;
          }
        }
      }
    }
    return false;
  }
  function closeActiveContext() {
    if (settings && settings.classList.contains('is-open')) {
      closeSettings();
      return { label: 'Voice settings' };
    }
    if (typeof pendingWaifu !== 'undefined' && pendingWaifu) {
      if (waifuConfirm) waifuConfirm.hidden = true;
      pendingWaifu = null;
      return { label: 'Avatar preview' };
    }
    var waifuOv = document.getElementById('waifuOverlay');
    if (waifuOv && waifuOv.style.display === 'block') {
      if (typeof cancelWaifuPick === 'function') cancelWaifuPick(false);
      if (typeof window.closeWaifus === 'function') window.closeWaifus();
      rememberAction('close', 'Waifu gallery');
      return { label: 'Waifu gallery' };
    }
    var rm = document.getElementById('randomModal');
    if (rm && rm.classList.contains('open')) {
      if (typeof window.closeRandomPick === 'function') window.closeRandomPick();
      rememberAction('close', 'Random Pick');
      return { label: 'Random Pick' };
    }
    var sug = document.getElementById('suggestionPanel');
    if (sug && sug.classList.contains('open')) {
      if (typeof window.closeSuggestion === 'function') window.closeSuggestion();
      else sug.classList.remove('open');
      rememberAction('close', 'Suggestion Box');
      return { label: 'Suggestion Box' };
    }
    var own = document.getElementById('ownerPanel');
    if (own && own.classList.contains('open')) {
      if (typeof window.closeOwnerInfo === 'function') window.closeOwnerInfo();
      else own.classList.remove('open');
      rememberAction('close', 'Owner Info');
      return { label: 'Owner Info' };
    }
    var lb = document.getElementById('duel-lb-overlay');
    if (lb) {
      lb.remove();
      rememberAction('close', 'Duel Leaderboard');
      return { label: 'Duel Leaderboard' };
    }
    var cb = document.getElementById('chatBox');
    if (cb && cb.classList.contains('open')) {
      if (typeof window.setChatOpen === 'function') window.setChatOpen(false);
      else if (typeof window.toggleChat === 'function') window.toggleChat();
      rememberAction('close', 'AI Chat');
      return { label: 'AI Chat' };
    }
    try {
      if (window.__tourDebug && window.__tourDebug().active && window.__tour && typeof window.__tour.end === 'function') {
        window.__tour.end();
        rememberAction('close', 'Tour Guide');
        return { label: 'Tour Guide' };
      }
    } catch (e) {}
    if (/\/aoy\/?$/i.test(location.pathname) || document.querySelector('#grid .card.award-clone')) {
      if (typeof window.goHome === 'function') window.goHome();
      context.activeView = 'home';
      rememberAction('close', 'Anime of the Year');
      return { label: 'Anime of the Year' };
    }
    var duelOv = document.querySelector('.duel-overlay--visible');
    if (duelOv) {
      var db = duelOv.querySelector('#clash-close-btn, #duel-close-btn, .duel-close, [aria-label="Close"]');
      if (db) { db.click(); rememberAction('close', 'Duel popup'); return { label: 'Duel popup' }; }
    }
    var tierOv = document.querySelector('.tl2-overlay.show, .tl-overlay.show');
    if (tierOv && window.TierList && typeof window.TierList.close === 'function') {
      window.TierList.close();
      rememberAction('close', 'Tier List');
      return { label: 'Tier List' };
    }
    var wl = document.getElementById('wlOverlay');
    if (wl && !wl.hidden) {
      if (window.__wishlist && typeof window.__wishlist.close === 'function') window.__wishlist.close();
      else { var wlc = wl.querySelector('.wl-close'); if (wlc) wlc.click(); }
      rememberAction('close', 'Wish List');
      return { label: 'Wish List' };
    }
    var gh = document.getElementById('gamesHubContainer');
    var playing = document.body.classList.contains('ag-playing');
    if ((gh && isVisibleEl(gh)) || playing) {
      var gLabel = playing ? 'Game' : 'Games Hub';
      if (window.AnimeGames && typeof window.AnimeGames.close === 'function') {
        window.AnimeGames.close();
      } else if (typeof window.goHome === 'function') {
        window.goHome();
      }
      context.activeView = 'home';
      rememberAction('close', gLabel);
      return { label: gLabel };
    }
    var sections = [
      ['hotTakesContainer', 'Hot Takes'],
      ['analysisContainer', 'Analysis'],
      ['topSecretsContainer', 'Top Secrets'],
      ['topFiveDropdown', 'Top 5 Picks'],
      ['animeQuestContainer', 'Anime Quest']
    ];
    for (var i = 0; i < sections.length; i++) {
      var sec = document.getElementById(sections[i][0]);
      if (sec && isVisibleEl(sec)) {
        if (typeof window.goHome === 'function') window.goHome();
        context.activeView = 'home';
        rememberAction('close', sections[i][1]);
        return { label: sections[i][1] };
      }
    }
    var sm = document.getElementById('sideMenu');
    var mo = document.getElementById('menuOverlay');
    if ((sm && sm.classList.contains('open')) || (mo && mo.classList.contains('open'))) {
      if (typeof window.closeMenu === 'function') window.closeMenu();
      rememberAction('close', 'Menu');
      return { label: 'Menu' };
    }
    var closers = document.querySelectorAll('.modal-close, .close-btn, [data-close], .waifu-close-btn, .modal.show [aria-label="Close"], .modal.open [aria-label="Close"], [role="dialog"] [aria-label="Close"]');
    for (var c = 0; c < closers.length; c++) {
      var cl = closers[c];
      if (inVoiceUI(cl) || !isVisibleEl(cl)) continue;
      cl.click();
      rememberAction('close', 'Popup');
      return { label: 'Popup' };
    }
    if (/^\/(?:hot-takes|analysis|top-secrets|top-5|anime-quest)\/?$/.test(location.pathname) ||
        /^hot takes?$|^analysis$|^top 5$|^top secrets$|^anime quest$/i.test(context.activeView || '')) {
      if (typeof window.goHome === 'function') window.goHome();
      context.activeView = 'home';
      rememberAction('close', 'Section');
      return { label: 'the open page' };
    }
    if (window.DuelSystem && window.DuelSystem.state && window.DuelSystem.state.isActive) {
      window.DuelSystem.toggle();
      rememberAction('close', 'Duel Mode');
      return { label: 'Duel Mode' };
    }
    if (panel && panel.classList.contains('is-open')) {
      closePanel();
      return { label: 'Voice panel' };
    }
    return null;
  }

  /* ── Tier List helpers (DOM-backed; TierList.cards can be stale) ── */
  function tierContextActive() {
    if (document.querySelector('.tl2-overlay.show, .tl-overlay.show')) return true;
    if (norm(context.activeView) === 'tierlist') return true;
    if (/tier-?list/i.test(location.pathname || '')) return true;
    return false;
  }
  function normalizeTierLetter(v) {
    v = String(v == null ? '' : v).toUpperCase().replace(/[^A-Z]/g, '');
    return /^[SABCDEF]$/.test(v) ? v : '';
  }
  function collectGridTierCards() {
    var out = [];
    var cards = document.querySelectorAll('#grid .card:not(.award-clone)');
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var num = c.querySelector('.number');
      var titleEl = c.querySelector('.title');
      if (!num || !titleEl) continue;
      var id = String(num.textContent || '').replace(/\D/g, '');
      var title = cleanLabelRaw(titleEl.textContent);
      if (!id || !title) continue;
      out.push({ id: id, title: title });
    }
    try {
      var tl = window.TierList;
      var st = tl && typeof tl.state === 'function' ? tl.state() : null;
      if (st && st.custom) {
        Object.keys(st.custom).forEach(function (key) {
          var c = st.custom[key];
          var ctitle = cleanLabelRaw(c && c.title);
          if (ctitle) out.push({ id: String(key), title: ctitle });
        });
      }
    } catch (e) {}
    return out;
  }
  function findTierCardEntry(titleQuery) {
    var list = collectGridTierCards();
    var best = null, bestScore = 0;
    for (var i = 0; i < list.length; i++) {
      var score = titleMatchScore(titleQuery, list[i].title);
      if (score > bestScore) { bestScore = score; best = list[i]; }
    }
    return bestScore >= 58 ? best : null;
  }
  function extractOriginalTitle(raw, canonTitle) {
    var want = String(canonTitle || '').split(' ').filter(Boolean);
    if (!want.length) return '';
    var rawTokens = String(raw || '')
      .replace(/[^\w\u0980-\u09FF'\-\s]/g, ' ')
      .split(/\s+/).filter(Boolean);
    for (var i = 0; i <= rawTokens.length - want.length; i++) {
      var ok = true;
      for (var j = 0; j < want.length; j++) {
        if (norm(rawTokens[i + j]) !== want[j]) { ok = false; break; }
      }
      if (ok) {
        var found = rawTokens.slice(i, i + want.length).join(' ').trim();
        if (found && found === found.toLowerCase()) {
          found = found.replace(/\b[a-z]/g, function (ch) { return ch.toUpperCase(); });
        }
        return found;
      }
    }
    var fallback = want.join(' ');
    if (fallback === fallback.toLowerCase()) {
      fallback = fallback.replace(/\b[a-z]/g, function (ch) { return ch.toUpperCase(); });
    }
    return fallback;
  }
  function parseTierAdd(raw, s) {
    if (!s) return null;
    var ctx = tierContextActive() || /\btier\b/.test(s);
    if (!ctx) return null;
    if (/\b(?:download|export|remove|delete)\b/.test(s) && !/\b(?:add|put|place|move)\b/.test(s)) return null;
    var t = s;
    var tier = '';
    var markers = [
      /\b([sabcdf])\s+tier\b/,
      /\btier\s+([sabcdf])\b/,
      /\b(?:in|on|at|to|into|e|te)\s+(?:the\s+)?(?:tier\s+)?([sabcdf])(?:\s+tier)?\b/,
      /\b([sabcdf])\s+(?:e|te)\b/
    ];
    for (var i = 0; i < markers.length; i++) {
      var m = t.match(markers[i]);
      if (m && normalizeTierLetter(m[1])) {
        tier = normalizeTierLetter(m[1]);
        t = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim();
        break;
      }
    }
    if (!tier) return null;
    var tokens = t.split(' ').filter(Boolean);
    var lead = ['add', 'put', 'place', 'move', 'send', 'insert', 'assign', 'set', 'tier', 'to', 'on', 'in', 'into', 'at', 'for', 'please', 'do', 'e', 'te', 're', 'ke'];
    var trail = ['add', 'put', 'place', 'move', 'send', 'insert', 'assign', 'set', 'tier', 'to', 'on', 'in', 'into', 'at', 'for', 'please', 'do', 'now', 'ke', 'e', 'te', 're', 'rakho', 'dao', 'koro', 'kar', 'kro'];
    while (tokens.length && lead.indexOf(tokens[0]) !== -1) tokens.shift();
    while (tokens.length && trail.indexOf(tokens[tokens.length - 1]) !== -1) tokens.pop();
    if (!tokens.length) return null;
    var title = tokens.join(' ').trim();
    if (!title || title.length > 90) return null;
    return { title: title, tier: tier };
  }
  function parseTierRemove(s) {
    var m = s.match(/(?:remove|delete|muc|muchi)\s+(.+?)\s+(?:from\s+)?(?:tier\s+)?([sabcdef])\b/);
    if (!m) m = s.match(/(?:remove|delete|muc|muchi)\s+(.+?)\s+from\s+tier/);
    if (!m) {
      if (!tierContextActive()) return null;
      m = s.match(/^(?:remove|delete|muc|muchi)\s+(?:the\s+)?(.+?)(?:\s+from\s+.*)?$/);
    }
    if (!m || !m[1]) return null;
    var title = m[1].replace(/^(?:the|anime|card)\s+/, '').replace(/\s+/g, ' ').trim();
    if (!title) return null;
    return { title: title, tier: m[2] ? normalizeTierLetter(m[2]) : '' };
  }
  function addAnimeToTier(title, tier, raw) {
    tier = normalizeTierLetter(tier);
    if (!tier) { fail('Which tier? Say S, A, B, C or D.'); return false; }
    var TL = window.TierList;
    if (!TL || typeof TL.assign !== 'function') { fail('Tier List not available'); return false; }
    if (typeof TL.open === 'function') TL.open();
    context.activeView = 'tierlist';
    var st = typeof TL.state === 'function' ? TL.state() : null;
    if (st && st.order && st.order.indexOf(tier) === -1) {
      fail('Tier ' + tier + ' does not exist. Available: ' + st.order.join(', '));
      return false;
    }
    var display = extractOriginalTitle(raw, title);
    var found = findTierCardEntry(title);
    if (found) {
      TL.assign(String(found.id), tier);
      rememberAction('tier_add', display, { lastTierTitle: display, lastTier: tier, activeView: 'tierlist' });
      ok('Added ' + found.title + ' to tier ' + tier);
      return true;
    }
    if (typeof TL.addCustom !== 'function') {
      fail('Anime "' + title + '" not found');
      return false;
    }
    var before = st && st.custom ? Object.keys(st.custom) : [];
    var added = TL.addCustom(display, '');
    var st2 = typeof TL.state === 'function' ? TL.state() : null;
    var newKey = null;
    if (st2 && st2.custom) {
      var keys = Object.keys(st2.custom);
      for (var i = 0; i < keys.length; i++) {
        if (before.indexOf(keys[i]) === -1) { newKey = keys[i]; break; }
      }
    }
    if (!newKey && added && (typeof added === 'string' || typeof added === 'number')) newKey = String(added);
    if (!newKey) {
      found = findTierCardEntry(title);
      if (found) {
        TL.assign(String(found.id), tier);
        rememberAction('tier_add', display, { lastTierTitle: display, lastTier: tier, activeView: 'tierlist' });
        ok('Added ' + found.title + ' to tier ' + tier);
        return true;
      }
      fail('Could not add "' + display + '" to tier ' + tier);
      return false;
    }
    var topTier = st2 && st2.order && st2.order[0] ? st2.order[0] : 'S';
    if (tier !== topTier) TL.assign(String(newKey), tier);
    rememberAction('tier_add', display, { lastTierTitle: display, lastTier: tier, activeView: 'tierlist' });
    ok('Added ' + display + ' to tier ' + tier);
    return true;
  }
  function removeAnimeFromTier(title, raw) {
    var TL = window.TierList;
    if (!TL || typeof TL.assign !== 'function') { fail('Tier List not available'); return false; }
    if (typeof TL.open === 'function') TL.open();
    context.activeView = 'tierlist';
    var found = findTierCardEntry(title);
    if (!found) { fail('"' + title + '" not found in Tier List'); return false; }
    TL.assign(String(found.id), null);
    rememberAction('tier_remove', found.title, { activeView: 'tierlist' });
    ok('Removed ' + found.title + ' from its tier');
    return true;
  }
  function exportTierList() {
    var TL = window.TierList;
    if (!TL || typeof TL.exportPng !== 'function') { fail('Tier List export not available'); return false; }
    if (typeof TL.open === 'function') TL.open();
    context.activeView = 'tierlist';
    try {
      var p = TL.exportPng();
      if (p && typeof p.catch === 'function') p.catch(function () { fail('Tier PNG export failed'); });
    } catch (e) { fail('Tier PNG export failed'); return false; }
    rememberAction('tier_export', 'Tier List PNG');
    ok('Tier list PNG download started');
    return true;
  }

  /* ── Groq API-2 standby + structured AI fallback ───────────── */
  function getLexicalGroqKeys() {
    try {
      if (typeof GROQ_API_KEYS !== 'undefined' && Array.isArray(GROQ_API_KEYS)) return GROQ_API_KEYS.slice();
    } catch (e) {}
    return [];
  }
  function isUsableGroqKey(k) {
    if (typeof k !== 'string') return false;
    k = k.trim();
    if (!k) return false;
    if (/^(?:GROQ_KEY_\d*|YOUR_.*|PLACEHOLDER.*|XXX+)$/i.test(k)) return false;
    return true;
  }
  function getGroqBaseKeys() {
    var winKeys = Array.isArray(window.GROQ_API_KEYS) ? window.GROQ_API_KEYS.slice() : [];
    var lexKeys = getLexicalGroqKeys();
    winKeys = winKeys.filter(isUsableGroqKey);
    lexKeys = lexKeys.filter(isUsableGroqKey);
    return winKeys.length ? winKeys : lexKeys;
  }
  function getStandbyKeys() {
    var keys = getGroqBaseKeys();
    var out = [];
    function add(k) {
      if (!isUsableGroqKey(k)) return;
      k = k.trim();
      if (out.indexOf(k) === -1) out.push(k);
    }
    // API-2 key is the standby key. Keep the primary setup untouched;
    // only use key #1 as a last resort if the standby keys are unavailable.
    add(window.GROQ_STANDBY_KEY);
    add(window.GROQ_API_KEY_2);
    if (keys[1]) add(keys[1]);
    for (var i = 2; i < keys.length; i++) add(keys[i]);
    if (keys[0]) add(keys[0]);
    return out;
  }
  function getGroqModels() {
    var lex = [];
    try {
      if (typeof GROQ_MODELS !== 'undefined' && Array.isArray(GROQ_MODELS)) lex = GROQ_MODELS.slice();
    } catch (e) {}
    var win = Array.isArray(window.GROQ_MODELS) ? window.GROQ_MODELS.slice() : [];
    var list = (win.length ? win : lex).filter(Boolean);
    ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant'].forEach(function (m) {
      if (list.indexOf(m) === -1) list.push(m);
    });
    return list;
  }
  function cleanModelText(txt) {
    return String(txt == null ? '' : txt)
      .replace(/[\s\S]*?<\/think>/gi, '')
      .replace(/^\s*(?:assistant|answer|reply)\s*:\s*/i, '')
      .replace(/^```(?:json|text)?\s*/i, '')
      .replace(/\s*```\s*$/i, '')
      .replace(/[*#`_>]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function fetchWithTimeout(url, options, ms) {
    options = options || {};
    if (typeof AbortController === 'undefined') return fetch(url, options);
    var ctrl = new AbortController();
    options.signal = ctrl.signal;
    var timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, ms || 6000);
    return fetch(url, options).then(function (res) {
      clearTimeout(timer);
      return res;
    }, function (err) {
      clearTimeout(timer);
      throw err;
    });
  }
  async function callGroqStandby(messages, opts) {
    opts = opts || {};
    var keys = getStandbyKeys();
    if (!keys.length) return null;
    var models = getGroqModels();
    var maxAttempts = 4;
    var attempts = 0;
    var temperature = typeof opts.temperature === 'number' ? opts.temperature : 0.6;
    var maxTokens = opts.max_tokens || 180;
    var timeout = opts.timeout || 6000;
    for (var ki = 0; ki < keys.length && attempts < maxAttempts; ki++) {
      var key = keys[ki];
      if (standbyDeadKeys[key]) continue;
      var keyFailed = false;
      for (var mi = 0; mi < models.length && attempts < maxAttempts && mi < 3; mi++) {
        var model = models[mi];
        attempts++;
        try {
          var resp = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + key
            },
            body: JSON.stringify({
              model: model,
              messages: messages,
              temperature: temperature,
              max_tokens: maxTokens,
              stream: false
            })
          }, timeout);
          if (resp && resp.ok) {
            var data = await resp.json();
            var content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
            if (typeof content === 'string' && content.trim()) {
              lastStandbyInfo = model + ' via key #' + (ki + 1);
              return content;
            }
          } else {
            var status = resp ? resp.status : 0;
            if (status === 401 || status === 403) {
              standbyDeadKeys[key] = true;
              keyFailed = true;
              break;
            }
            if (status === 429) {
              keyFailed = true;
              break;
            }
            // 400/404 usually means this model id is unavailable here; try the next model.
          }
        } catch (e) {
          // Network/CORS/timeout: try the next model/key quickly.
        }
      }
      if (keyFailed && attempts >= maxAttempts) break;
    }
    return null;
  }
  function parseAIJson(txt) {
    if (!txt) return null;
    var t = String(txt).replace(/[\s\S]*?<\/think>/gi, '')
      .replace(/```(?:json)?/gi, '').trim();
    var start = t.indexOf('{');
    var end = t.lastIndexOf('}');
    if (start === -1 || end === -1 || end <= start) return null;
    var candidate = t.slice(start, end + 1);
    try { return JSON.parse(candidate); } catch (e) {}
    try { return JSON.parse(candidate.replace(/,\s*([}\]])/g, '$1')); } catch (e2) {}
    return null;
  }

  /* ── Small talk & conversational standby ───────────────────── */
  function isSmallTalk(s, rawNorm) {
    var a = String(s || '');
    var b = String(rawNorm || '');
    if (!a && !b) return false;
    var bool = function (re) { return re.test(a) || re.test(b); };
    var actionRe = /(?:^|\s)(?:open|close|go|type|enter|write|fill|add|remove|download|export|hide|show|play|scroll|search|set|toggle|post|submit|click|press|select|navigate|duel|pause|resume|stop|start)\b/;
    var helpRe = /(?:what\s+can\s+you\s+do|what\s+commands|what\s+command|which\s+commands|commands?|help(?:\s+me)?|আমার\s*জন্য\s*(?:কোন|কি|কী)?\s*(?:কমান্ড|command)|কি\s*কি\s*করতে\s*পারো|কী\s*কী\s*করতে\s*পারো|তুমি\s*কি\s*করতে\s*পারো|tumi\s+ki\s+paro|tumi\s+ki\s+korte\s+paro|ki\s+korte\s+paro|amar\s+jonno\s+(?:kon|ki|koto)\s+(?:command|kaj)|kon\s+kon\s+command|ki\s+ki\s+(?:command|kaj|korte\s+paro)|command\s+koro|কমান্ড\s*কি\s*কি)/;
    if (!bool(helpRe) && (actionRe.test(a) || actionRe.test(b))) return false;
    if (/(?:^|\s)open\s+(?:the\s+)?help\b/.test(a)) return false;
    // Greetings
    if (bool(/^(?:hello|hi|hey|হাই|হ্যালো|আসসালামু\s*আলাইকুম|সালাম|নমস্কার|নমস্তে|namaste|গুড\s*(?:মর্নিং|সন্ধ্যা)|good\s+(?:morning|afternoon|evening)|hey\s+there|hi\s+there|hello\s+there)(?:\s+(?:fardin|friend|bro|ভাই|there|dear))?$/)) return true;
    if (bool(/^(?:hello|hi|hey|হাই|হ্যালো)$/) && (a.split(' ').length <= 2 && b.split(' ').length <= 2)) return true;
    // How are you
    if (bool(/(?:কেমন\s*আছো|কেমন\s*আছেন|কেমন\s*আছ|কি\s*অবস্থা|কী\s*খবর|ki\s*obostha|kemon\s*acho|kemon\s*achen|kemon\s*aso|kemon\s*asen|kemon\s*achho|kemon\s*achcho|kmn\s*acho|kmn\s*aso|(?:bhalo|valo)\s*(?:acho|achen|aso|asen)|how\s+are\s+you|how\s+r\s+u|how'?s\s+it\s+going|what'?s\s+up|wassup|how\s+do\s+you\s+do)/)) return true;
    // Identity / help / commands / capabilities
    if (bool(helpRe)) return true;
    if (bool(/(?:who\s+are\s+you|what\s+are\s+you|what\s+is\s+your\s+name|your\s+name|tell\s+me\s+about\s+yourself|তুমি\s*কে|তোমার\s*নাম|আপনার\s*নাম|tumi\s+ke|tomar\s+nam|tmr\s+nam)/)) return true;
    // Thanks / bye / ack
    if (bool(/\b(?:thanks|thank\s+you|thx|tysm)\b|ধন্যবাদ|শুকরিয়া|dhonnobad|dhonobad|shukriya|shukria/)) return true;
    if (bool(/\b(?:bye|goodbye|good\s+bye|see\s+you|see\s+ya)\b|বিদায়|আবার\s*দেখা|biday|bidaa|abar\s+dekha/)) return true;
    if (bool(/^(?:ok|okay|okey|alright|fine|great|nice|cool|awesome|good|আচ্ছা|ঠিক\s*আছে|ভালো|চমৎকার)[\s!.]*$/)) return true;
    return false;
  }
  function localSmallTalkReply(s, rawNorm) {
    var source = String(rawNorm || '') + ' ' + String(s || '');
    var bangla = /[\u0980-\u09FF]/.test(source) ||
      /\b(?:kemon|acho|achen|ki|koro|amar|naam|tumi|bhalo|valo|obostha|kotha|bolo|shuno|dhonnobad|biday|bidaa|abar|dekha)\b/i.test(source);
    var kind = 'generic';
    if (/(?:what\s+can\s+you\s+do|what\s+commands|commands?|help|আমার\s*জন্য\s*(?:কোন|কি|কী)?\s*(?:কমান্ড|command)|কি\s*কি\s*করতে\s*পারো|কী\s*কী\s*করতে\s*পারো|তুমি\s*কি\s*করতে\s*পারো|tumi\s+ki\s+korte\s+paro|ki\s+korte\s+paro|amar\s+jonno\s+(?:kon|ki|koto)\s+(?:command|kaj)|kon\s+kon\s+command|ki\s+ki\s+(?:command|kaj|korte\s+paro))/.test(source)) kind = 'help';
    else if (/(?:কেমন\s*আছো|কেমন\s*আছেন|কেমন\s*আছ|কি\s*অবস্থা|ki\s*obostha|kemon\s*acho|kemon\s*achen|kemon\s*aso|kemon\s*asen|kemon\s*achho|kemon\s*achcho|kmn\s*acho|kmn\s*aso|(?:bhalo|valo)\s*(?:acho|achen|aso|asen)|how\s+are\s+you|how\s+r\s+u|what'?s\s+up|how'?s\s+it\s+going)/.test(source)) kind = 'how';
    else if (/(?:who\s+are\s+you|what\s+are\s+you|what\s+is\s+your\s+name|your\s+name|তুমি\s*কে|তোমার\s*নাম|আপনার\s*নাম|tumi\s+ke|tomar\s+nam)/.test(source)) kind = 'who';
    else if (/(?:thanks|thank\s+you|thx|tysm|ধন্যবাদ|শুকরিয়া|dhonnobad|dhonobad|shukriya|shukria)/.test(source)) kind = 'thanks';
    else if (/(?:bye|goodbye|see\s+you|বিদায়|আবার\s*দেখা|biday|bidaa|abar\s+dekha)/.test(source)) kind = 'bye';
    else if (/^(?:hello|hi|hey|হাই|হ্যালো|আসসালামু|সালাম|নমস্কার|নমস্তে|namaste|good\s+(?:morning|afternoon|evening))/.test(String(s || '') + ' ' + String(rawNorm || ''))) kind = 'greet';
    else if (/^(?:ok|okay|alright|fine|great|nice|cool|awesome|good|আচ্ছা|ঠিক\s*আছে)[\s!.]*$/.test(String(rawNorm || '').trim())) kind = 'ack';

    if (bangla) {
      switch (kind) {
        case 'help': return 'আপনি বলতে পারেন: “Open Hot Takes”, “Open Tier List”, “Add Naruto on tier S”, “Download the tier list”, “Open Sudoku”, “Blue Lock বনাম MF Ghost duel”, “Hide Stickman”, “Name Fardin Ahmed”, অথবা “Close it”।';
        case 'how': return 'আমি একদম ভালো আছি, ধন্যবাদ! আপনি কেমন আছেন? আজ কী করতে সাহায্য করব?';
        case 'who': return 'আমি আপনার ভয়েস অ্যাসিস্ট্যান্ট — পেজ খোলা, বাটন ক্লিক, ফর্ম পূরণ, Tier List, গেম আর Anime Duel সবই করতে পারি।';
        case 'thanks': return 'আপনাকে স্বাগতম! আরও কিছু লাগলে বলুন।';
        case 'bye': return 'বিদায়! আবার ডাকলেই আমি আছি।';
        case 'greet': return 'হ্যালো! কেমন আছেন? আজ কী করতে সাহায্য করব?';
        case 'ack': return 'ঠিক আছে! পরের কমান্ড বলুন।';
        default: return 'আমি এখানে আছি! বলুন কী খুলব বা কী করতে হবে।';
      }
    }
    switch (kind) {
      case 'help': return 'I can open pages, click visible buttons, fill fields, run the Tier List, start games and Anime Duels. Try “Open Hot Takes”, “Add Naruto on tier S”, “Download the tier list”, “Open Sudoku”, “Name Fardin Ahmed”, or “Close it”.';
      case 'how': return 'I am doing great, thanks! How are you today?';
      case 'who': return 'I am your voice assistant — I can navigate pages, click buttons, fill fields, manage the Tier List, start games, and run Anime Duels.';
      case 'thanks': return 'You are welcome! Let me know if you need anything else.';
      case 'bye': return 'Goodbye! I will be right here when you need me.';
      case 'greet': return 'Hello! How can I help you today?';
      case 'ack': return 'Alright! What would you like to do next?';
      default: return 'I am here! Tell me what to open or do.';
    }
  }
  async function standbyChatReply(raw, s, seq) {
    var keys = getStandbyKeys();
    if (!keys.length) return null;
    var sys = 'You are the friendly voice assistant for an anime hub website. ' +
      'Reply in the SAME language as the user (Bangla, Banglish, or English). ' +
      'Keep light conversation replies to 1–2 short conversational sentences. ' +
      'No markdown, no bullet points, no emojis at the start. ' +
      'Never mention the site owner, Fardin, or describe the website unless the user explicitly asks about the owner or the site. ' +
      'You can briefly mention useful site commands if asked what you can do: open Hot Takes, open Tier List, add Naruto on tier S, download the tier list, open Sudoku, start an Anime Duel, hide Stickman, open Wish List, close it.';
    var msgs = [{ role: 'system', content: sys }];
    context.chatHistory.slice(-8).forEach(function (m) {
      if (m && m.role && m.content) msgs.push({ role: m.role, content: String(m.content).slice(0, 400) });
    });
    msgs.push({ role: 'user', content: String(raw).slice(0, 300) });
    var reply = await callGroqStandby(msgs, { temperature: 0.75, max_tokens: 150, timeout: 6000 });
    if (seq != null && seq !== aiRequestSeq) return null;
    reply = cleanModelText(reply);
    return reply || null;
  }
  function handleSmallTalk(raw, rawNorm, s) {
    var seq = ++aiRequestSeq;
    context.asyncPending = true;
    context.processing = true;
    setIsland('working', 'Thinking…');
    var finish = function (reply) {
      if (seq !== aiRequestSeq) return false;
      if (!reply) reply = localSmallTalkReply(s, rawNorm);
      context.chatHistory.push({ role: 'user', content: String(raw).slice(0, 300) });
      context.chatHistory.push({ role: 'assistant', content: String(reply).slice(0, 500) });
      if (context.chatHistory.length > 16) context.chatHistory = context.chatHistory.slice(-16);
      context.lastResult = reply;
      setIsland('success', reply.slice(0, 60));
      say(reply);
      context.asyncPending = false;
      context.processing = false;
      scheduleListenRestore();
      return true;
    };
    try {
      return standbyChatReply(raw, s, seq).then(function (reply) {
        return finish(reply);
      }).catch(function () {
        return finish(null);
      });
    } catch (e) {
      return finish(null);
    }
  }

  /* ── Structured command resolution with page context ───────── */
  function buildPageSnapshot() {
    var snapshot = {
      page: location.pathname + location.search,
      title: document.title,
      activeView: context.activeView || 'home',
      visibleSections: [],
      recentCommands: context.history.slice(-4),
      elements: [],
      menu: [],
      fields: [],
      routes: ['home', 'wish list', 'tier list', 'hot takes', 'analysis', 'top 5 picks', 'top secrets', 'anime of the year', 'waifu gallery', 'anime duel', 'duel leaderboard', 'tournament', 'anime quest', 'games hub', 'ai chat', 'tour guide', 'suggestion box', 'owner info', 'random pick', 'voice settings']
    };
    var secs = [
      ['hotTakesContainer', 'Hot Takes'], ['analysisContainer', 'Analysis'], ['topSecretsContainer', 'Top Secrets'],
      ['topFiveDropdown', 'Top 5 Picks'], ['animeQuestContainer', 'Anime Quest'], ['gamesHubContainer', 'Games Hub']
    ];
    secs.forEach(function (p) {
      var el = document.getElementById(p[0]);
      if (el && isVisibleEl(el)) snapshot.visibleSections.push(p[1]);
    });
    if (document.querySelector('.tl2-overlay.show, .tl-overlay.show')) snapshot.visibleSections.push('Tier List');
    if (document.getElementById('randomModal') && document.getElementById('randomModal').classList.contains('open')) snapshot.visibleSections.push('Random Pick');
    var seen = {};
    var acts = discoverActionableElements();
    for (var i = 0; i < acts.length; i++) {
      var a = acts[i];
      var lbl = a.rawText || a.text;
      if (!lbl || seen[norm(lbl)]) continue;
      seen[norm(lbl)] = true;
      var entry = { label: lbl.slice(0, 52), id: a.id || '' };
      if (a.visible) snapshot.elements.push(entry);
      else if (a.fromMenu) snapshot.menu.push(entry);
      if (snapshot.elements.length >= 55 && snapshot.menu.length >= 18) break;
    }
    discoverInputFields().forEach(function (f) {
      if (snapshot.fields.length >= 20) return;
      if (String(f.type || '').toLowerCase() === 'password') return;
      snapshot.fields.push({ id: f.id || '', label: f.label || '', type: f.type || 'text', empty: !String(f.value()).trim() });
    });
    return snapshot;
  }
  function clickElementByIdOrLabel(target) {
    var raw = cleanLabelRaw(target);
    if (!raw) return false;
    var idEl = null;
    try { idEl = document.getElementById(raw); } catch (e) {}
    if (!idEl) {
      var compact = raw.replace(/\s+/g, '');
      try { idEl = document.getElementById(compact); } catch (e2) {}
    }
    if (idEl && !inVoiceUI(idEl) && (isVisibleEl(idEl) || (idEl.closest && idEl.closest('#sideMenu')))) {
      var tag = (idEl.tagName || '').toLowerCase();
      var clickable = tag === 'button' || tag === 'a' || (tag === 'input' && /^(?:button|submit)$/i.test(idEl.getAttribute('type') || '')) ||
        (idEl.getAttribute && (idEl.getAttribute('onclick') || idEl.getAttribute('role') === 'button')) ||
        (idEl.matches && idEl.matches('.card, .waifu-card, .ag-game, .pill, .tl2-chip, summary'));
      if (clickable) {
        try { idEl.click(); rememberAction('click', rawLabelForElement(idEl) || raw); return true; } catch (e3) {}
      }
    }
    var item = matchDynamicElement(raw, { minScore: 58, includeHidden: true });
    if (item && clickDynamicItem(item, raw)) return true;
    return false;
  }
  function navigateByLabel(label) {
    var t = cleanLabelRaw(label).replace(/^(?:open|go\s+to|navigate\s+to|show|launch|click)\s+/i, '').trim();
    if (!t) return false;
    // Let the existing static command pipeline handle known route semantics
    // first (it also announces success on the Dynamic Island).
    var res = executeCommand(t, {
      _fromAI: true, _noAI: true, _noFuzzy: true, _noAlias: true,
      _noConfirm: true, _noBare: true, _noCompound: true,
      _depth: 2, _altTried: true
    });
    if (res === true) return true;
    var item = matchDynamicElement(t, { minScore: 72, includeHidden: true });
    if (item && clickDynamicItem(item, t)) {
      ok('Opened ' + (item.rawText || t).slice(0, 36));
      return true;
    }
    return false;
  }
  function canCloseActiveContext() {
    try {
      if (settings && settings.classList.contains('is-open')) return true;
      if (typeof pendingWaifu !== 'undefined' && pendingWaifu) return true;
      var waifuOv = document.getElementById('waifuOverlay');
      if (waifuOv && waifuOv.style.display === 'block') return true;
      var rm = document.getElementById('randomModal');
      if (rm && rm.classList.contains('open')) return true;
      var sug = document.getElementById('suggestionPanel');
      if (sug && sug.classList.contains('open')) return true;
      var own = document.getElementById('ownerPanel');
      if (own && own.classList.contains('open')) return true;
      if (document.getElementById('duel-lb-overlay')) return true;
      var cb = document.getElementById('chatBox');
      if (cb && cb.classList.contains('open')) return true;
      if (window.__tourDebug && window.__tourDebug().active && window.__tour && typeof window.__tour.end === 'function') return true;
      if (/\/aoy\/?$/i.test(location.pathname) || document.querySelector('#grid .card.award-clone')) return true;
      var duelOv = document.querySelector('.duel-overlay--visible');
      if (duelOv && duelOv.querySelector('#clash-close-btn, #duel-close-btn, .duel-close, [aria-label="Close"]')) return true;
      var tierOv = document.querySelector('.tl2-overlay.show, .tl-overlay.show');
      if (tierOv && window.TierList && typeof window.TierList.close === 'function') return true;
      var wl = document.getElementById('wlOverlay');
      if (wl && !wl.hidden) return true;
      var gh = document.getElementById('gamesHubContainer');
      if ((gh && isVisibleEl(gh)) || document.body.classList.contains('ag-playing')) return true;
      var secIds = ['hotTakesContainer', 'analysisContainer', 'topSecretsContainer', 'topFiveDropdown', 'animeQuestContainer'];
      for (var i = 0; i < secIds.length; i++) {
        var sec = document.getElementById(secIds[i]);
        if (sec && isVisibleEl(sec)) return true;
      }
      var sm = document.getElementById('sideMenu');
      var mo = document.getElementById('menuOverlay');
      if ((sm && sm.classList.contains('open')) || (mo && mo.classList.contains('open'))) return true;
      var closers = document.querySelectorAll('.modal-close, .close-btn, [data-close], .waifu-close-btn, .modal.show [aria-label="Close"], .modal.open [aria-label="Close"], [role="dialog"] [aria-label="Close"]');
      for (var c = 0; c < closers.length; c++) {
        if (!inVoiceUI(closers[c]) && isVisibleEl(closers[c])) return true;
      }
      if (/^\/(?:hot-takes|analysis|top-secrets|top-5|anime-quest)\/?$/.test(location.pathname) ||
          /^hot takes?$|^analysis$|^top 5$|^top secrets$|^anime quest$/i.test(context.activeView || '')) return true;
      if (window.DuelSystem && window.DuelSystem.state && window.DuelSystem.state.isActive) return true;
      if (panel && panel.classList.contains('is-open')) return true;
    } catch (e) {}
    return false;
  }

  /* ── Strict structured AI intent parsing & validation ─────── */
  function aiParamRaw(intent, params, names) {
    for (var i = 0; i < names.length; i++) {
      var n = names[i];
      if (params && params[n] != null && params[n] !== '') return params[n];
      if (intent && intent[n] != null && intent[n] !== '') return intent[n];
    }
    return '';
  }
  function aiParamText(intent, params, names, max) {
    var v = aiParamRaw(intent, params, names);
    if (v == null) return '';
    if (typeof v !== 'string' && typeof v !== 'number') return '';
    var s = String(v).replace(/\r\n/g, '\n').trim();
    if (max && s.length > max) s = s.slice(0, max);
    return s.trim();
  }
  function aiCleanLabel(intent, params, names, max) {
    return cleanLabelRaw(aiParamText(intent, params, names, max || 140));
  }
  function extractAITarget(intent, params) {
    var v = intent.target;
    if (v == null || v === '') v = params.target;
    if (v && typeof v === 'object') v = v.id || v.label || v.name || v.text || '';
    if (typeof v !== 'string' && typeof v !== 'number') return '';
    return cleanLabelRaw(String(v).replace(/\s+/g, ' ').trim().slice(0, 160));
  }
  function normalizeAIAction(intent, params) {
    var hasRaw = intent.action != null && intent.action !== '';
    var raw = hasRaw ? intent.action : (intent.intent != null ? intent.intent : '');
    if ((!hasRaw || raw === '') && (Array.isArray(intent.sequence) || Array.isArray(intent.steps) || Array.isArray(intent.actions) || (params && (Array.isArray(params.steps) || Array.isArray(params.actions))))) {
      return 'sequence';
    }
    var a = String(raw || '').toLowerCase().trim().replace(/[\s\-]+/g, '_').replace(/[^a-z_]/g, '');
    if (!a) return '';
    if (a === 'add' && (aiParamRaw(intent, params, ['tier', 'rank', 'tierName']) || '')) return 'tier_add';
    var map = {
      navigate: 'navigate', navigate_to: 'navigate', navigate_page: 'navigate', go_to: 'navigate', goto: 'navigate',
      open: 'navigate', open_page: 'navigate', open_section: 'navigate', open_route: 'navigate', visit: 'navigate',
      launch: 'navigate', play: 'navigate', show_page: 'navigate', go: 'navigate',
      click: 'click', click_element: 'click', click_button: 'click', press: 'click', tap: 'click', trigger: 'click',
      select_element: 'click', toggle: 'click', choose_element: 'click',
      fill: 'fill', fill_field: 'fill', fill_input: 'fill', type: 'fill', type_text: 'fill', input: 'fill',
      enter: 'fill', enter_text: 'fill', write: 'fill', set_field: 'fill', set_input: 'fill',
      tier_add: 'tier_add', add_tier: 'tier_add', add_to_tier: 'tier_add', add_to_tier_list: 'tier_add',
      tieradd: 'tier_add', place_in_tier: 'tier_add', put_in_tier: 'tier_add', move_to_tier: 'tier_add',
      assign_tier: 'tier_add', rank_anime: 'tier_add',
      tier_remove: 'tier_remove', remove_tier: 'tier_remove', remove_from_tier: 'tier_remove',
      delete_from_tier: 'tier_remove', tierremove: 'tier_remove', unassign_anime: 'tier_remove',
      tier_export: 'tier_export', export_tier: 'tier_export', export_tier_list: 'tier_export',
      export_png: 'tier_export', download_tier_list: 'tier_export', download_png: 'tier_export', tierexport: 'tier_export',
      duel: 'duel', start_duel: 'duel', anime_duel: 'duel', battle: 'duel', versus: 'duel', vs: 'duel', compare: 'duel',
      close: 'close', close_it: 'close', dismiss: 'close', close_modal: 'close', close_popup: 'close',
      close_menu: 'close', close_overlay: 'close', cancel: 'close', go_back: 'close',
      chat: 'chat', reply: 'chat', smalltalk: 'chat', small_talk: 'chat', talk: 'chat', answer: 'chat', greet: 'chat',
      sequence: 'sequence', compound: 'sequence', multi_action: 'sequence', steps: 'sequence', pipeline: 'sequence',
      unknown: 'unknown', none: 'unknown', noop: 'unknown', no_action: 'unknown', unrecognized: 'unknown'
    };
    if (map[a]) return map[a];
    if (a === 'export' || a === 'download') {
      var hint = (aiParamText(intent, params, ['title', 'tier', 'target'], 80) + ' ' + String(intent.target || params.target || '')).toLowerCase();
      if (/tier|png|list/.test(hint)) return 'tier_export';
      return 'click';
    }
    return a;
  }
  function resolveAIFillField(target, snapshot) {
    if (!snapshot || !Array.isArray(snapshot.fields) || !snapshot.fields.length) return null;
    var fields = discoverInputFields();
    if (!fields.length) return null;
    var chosen = null;
    if (target) chosen = matchInputField(target);
    else if (fields.length === 1) chosen = fields[0];
    if (!chosen) return null;
    var ft = String(chosen.type || '').toLowerCase();
    if (ft === 'password') return null;
    var matchedSnap = false;
    for (var i = 0; i < snapshot.fields.length; i++) {
      var sf = snapshot.fields[i];
      if (!sf) continue;
      if (chosen.id && sf.id && sf.id === chosen.id) { matchedSnap = true; break; }
      if (!chosen.id && !sf.id && norm(sf.label) === norm(chosen.label)) { matchedSnap = true; break; }
    }
    return matchedSnap ? chosen : null;
  }
  function isDeferredAIStepPlausible(intent) {
    if (!intent || typeof intent !== 'object' || Array.isArray(intent)) return false;
    var params = (intent.parameters && typeof intent.parameters === 'object' && !Array.isArray(intent.parameters)) ? intent.parameters : {};
    var action = normalizeAIAction(intent, params);
    var target = extractAITarget(intent, params);
    if (action === 'close') return true;
    if (action === 'click') return !!(target || aiCleanLabel(intent, params, ['label', 'element', 'button', 'id', 'text'], 120));
    if (action === 'navigate') return !!(target || aiCleanLabel(intent, params, ['route', 'page', 'section', 'view', 'destination', 'label'], 120));
    if (action === 'fill') {
      var fv = aiParamText(intent, params, ['value', 'text', 'content'], 500);
      var ft = target || aiCleanLabel(intent, params, ['field', 'fieldId', 'field_id', 'fieldLabel', 'input', 'label', 'id'], 120);
      return !!(fv && ft);
    }
    return false;
  }
  function splitDuelTarget(target) {
    var t = cleanLabelRaw(target);
    if (!t) return null;
    var m = t.split(/\s+(?:vs\.?|versus|against)\s+/i);
    if (m.length >= 2) {
      var a = cleanLabelRaw(m[0]);
      var b = cleanLabelRaw(m.slice(1).join(' '));
      if (a && b) return { a: a, b: b };
    }
    return null;
  }
  function validateAIIntentObject(intent, snapshot, depth) {
    if (!intent || typeof intent !== 'object' || Array.isArray(intent)) return null;
    var params = (intent.parameters && typeof intent.parameters === 'object' && !Array.isArray(intent.parameters)) ? intent.parameters : {};
    var isLegacy = intent.action == null && intent.intent != null;
    var action = normalizeAIAction(intent, params);
    var target = extractAITarget(intent, params);
    var reply = cleanModelText(aiParamText(intent, params, ['reply', 'message', 'response', 'answer'], 500));

    if (action === 'sequence') {
      if (depth > 0) return null;
      var rawSteps = Array.isArray(intent.sequence) ? intent.sequence :
        (Array.isArray(intent.steps) ? intent.steps :
        (Array.isArray(intent.actions) ? intent.actions :
        (Array.isArray(params.steps) ? params.steps :
        (Array.isArray(params.actions) ? params.actions : null))));
      if (!rawSteps || !rawSteps.length || rawSteps.length > 5) return null;
      var steps = [];
      for (var sIdx = 0; sIdx < rawSteps.length; sIdx++) {
        var sp = validateAIIntentObject(rawSteps[sIdx], snapshot, depth + 1);
        if (sp) {
          if (sp.action === 'sequence' || sp.action === 'chat') return null;
          sp._rawIntent = rawSteps[sIdx];
          steps.push(sp);
        } else if (sIdx > 0 && isDeferredAIStepPlausible(rawSteps[sIdx])) {
          // Later steps may target UI that an earlier step opens (e.g. open
          // Hot Takes then fill the name field). Validate again right before
          // executing against the freshly updated page snapshot.
          steps.push({ action: 'deferred', intent: rawSteps[sIdx] });
        } else {
          return null;
        }
      }
      return { action: 'sequence', steps: steps };
    }

    if (action === 'click') {
      var clickTarget = target || aiCleanLabel(intent, params, ['label', 'element', 'button', 'id', 'text'], 120);
      if (!clickTarget) return null;
      var resolvedClick = resolveAIClickTarget(clickTarget, snapshot);
      if (!resolvedClick) return null;
      return { action: 'click', target: clickTarget, resolved: resolvedClick };
    }
    if (action === 'fill') {
      var value = aiParamText(intent, params, ['value', 'text', 'content'], 500);
      if (!value) return null;
      var fieldTarget = target || aiCleanLabel(intent, params, ['field', 'fieldId', 'field_id', 'fieldLabel', 'input', 'label', 'id'], 120);
      var field = resolveAIFillField(fieldTarget, snapshot);
      if (!field) return null;
      return { action: 'fill', target: fieldTarget || field.label || field.id, field: field, value: value };
    }
    if (action === 'navigate') {
      var navTarget = target || aiCleanLabel(intent, params, ['route', 'page', 'section', 'view', 'destination', 'label'], 120);
      if (!navTarget || !isValidNavigateTarget(navTarget)) return null;
      return { action: 'navigate', target: navTarget };
    }
    if (action === 'tier_add') {
      var TLAdd = window.TierList;
      if (!TLAdd || typeof TLAdd.assign !== 'function') return null;
      var tTitle = target || aiCleanLabel(intent, params, ['title', 'anime', 'name', 'item'], 120);
      var tTier = normalizeTierLetter(aiParamText(intent, params, ['tier', 'rank', 'list', 'tierName'], 16));
      if (!tTitle || !tTier) return null;
      return { action: 'tier_add', title: tTitle, tier: tTier };
    }
    if (action === 'tier_remove') {
      var TLRem = window.TierList;
      if (!TLRem || typeof TLRem.assign !== 'function') return null;
      var rTitle = target || aiCleanLabel(intent, params, ['title', 'anime', 'name', 'item'], 120);
      if (!rTitle) return null;
      return { action: 'tier_remove', title: rTitle };
    }
    if (action === 'tier_export') {
      var TLExp = window.TierList;
      if (!TLExp || typeof TLExp.exportPng !== 'function') return null;
      return { action: 'tier_export' };
    }
    if (action === 'duel') {
      var DS = window.DuelSystem;
      if (!DS || typeof DS.toggle !== 'function' || !DS.state) return null;
      var da = aiCleanLabel(intent, params, ['a', 'left', 'title1', 'titleA', 'anime1', 'animeA', 'first'], 120);
      var db = aiCleanLabel(intent, params, ['b', 'right', 'title2', 'titleB', 'anime2', 'animeB', 'second'], 120);
      if (Array.isArray(params.titles) && params.titles.length >= 2) {
        if (!da) da = cleanLabelRaw(String(params.titles[0] || ''));
        if (!db) db = cleanLabelRaw(String(params.titles[1] || ''));
      }
      if (!da || !db) {
        var pair = splitDuelTarget(target);
        if (pair) { da = da || pair.a; db = db || pair.b; }
      }
      if (!da || !db || norm(da) === norm(db)) return null;
      return { action: 'duel', a: da, b: db };
    }
    if (action === 'close') {
      if (!canCloseActiveContext()) return null;
      return { action: 'close' };
    }
    if (action === 'chat') {
      if (!reply) return null;
      return { action: 'chat', reply: reply };
    }
    if (action === 'unknown') {
      if (isLegacy && reply) return { action: 'chat', reply: reply };
      return null;
    }
    return null;
  }
  function runAIChatReply(reply, raw) {
    if (!reply) return false;
    context.chatHistory.push({ role: 'user', content: String(raw).slice(0, 300) });
    context.chatHistory.push({ role: 'assistant', content: reply.slice(0, 500) });
    if (context.chatHistory.length > 16) context.chatHistory = context.chatHistory.slice(-16);
    context.lastResult = reply;
    setIsland('success', reply.slice(0, 60));
    say(reply);
    scheduleListenRestore();
    return true;
  }
  function runAIClickPlan(plan, raw) {
    if (!plan || !plan.resolved) return false;
    var res = plan.resolved;
    if (!res.snapshot && res.item && clickDynamicItem(res.item, raw)) {
      ok('Clicked ' + String(res.label || plan.target).slice(0, 34));
      return true;
    }
    if (res.snapshot) {
      if (res.id && clickElementByIdOrLabel(res.id)) {
        ok('Clicked ' + String(res.label || res.id).slice(0, 34));
        return true;
      }
      if (res.label && clickElementByIdOrLabel(res.label)) {
        ok('Clicked ' + String(res.label).slice(0, 34));
        return true;
      }
    } else if (res.id && clickElementByIdOrLabel(res.id)) {
      ok('Clicked ' + String(res.label || res.id).slice(0, 34));
      return true;
    }
    var dyn = matchDynamicElement(plan.target, { minScore: 82, includeHidden: true });
    if (dyn && clickDynamicItem(dyn, raw)) {
      ok('Clicked ' + String(dyn.rawText || plan.target).slice(0, 34));
      return true;
    }
    context.lastResult = 'Could not click "' + String(plan.target || '').slice(0, 40) + '"';
    setIsland('error', 'Could not find that element');
    return false;
  }
  function runAINavigatePlan(plan, raw, snapshot) {
    if (!plan || !plan.target) return false;
    if (navigateByLabel(plan.target)) return true;
    var alias = resolveAliasForTarget(plan.target);
    if (alias && alias.score >= 0.72 && executeAliasEntry(alias, raw, 1)) return true;
    var clickRes = resolveAIClickTarget(plan.target, snapshot);
    if (clickRes && runAIClickPlan({ target: plan.target, resolved: clickRes }, raw)) return true;
    context.lastResult = 'Could not open "' + String(plan.target).slice(0, 40) + '"';
    setIsland('error', 'Could not open that page or element');
    return false;
  }
  function executeAICommandPlan(plan, raw, snapshot) {
    if (!plan) return false;
    if (plan.action === 'chat') return runAIChatReply(plan.reply, raw);
    if (plan.action === 'click') return runAIClickPlan(plan, raw);
    if (plan.action === 'fill') {
      if (!fillInputField(plan.field, plan.value)) {
        fail('Could not fill that field');
        return false;
      }
      var nm = norm(plan.field.label || '') + ' ' + norm(plan.field.id || '');
      if (/name/.test(nm) && String(plan.field.type || '').toLowerCase() !== 'password') ok('Name set to ' + plan.value.slice(0, 36));
      else ok('Entered text in ' + (plan.field.label || 'field'));
      return true;
    }
    if (plan.action === 'navigate') return runAINavigatePlan(plan, raw, snapshot);
    if (plan.action === 'tier_add') return addAnimeToTier(String(plan.title).toLowerCase(), plan.tier, raw);
    if (plan.action === 'tier_remove') return removeAnimeFromTier(String(plan.title).toLowerCase(), raw);
    if (plan.action === 'tier_export') return exportTierList();
    if (plan.action === 'duel') return runDuelBetween(String(plan.a).toLowerCase(), String(plan.b).toLowerCase());
    if (plan.action === 'close') {
      var closed = closeActiveContext();
      if (closed) { ok('Closed ' + closed.label); return true; }
      return false;
    }
    return false;
  }
  function executeAIIntent(intent, raw, s, seq) {
    if (!intent || typeof intent !== 'object') return false;
    if (seq != null && seq !== aiRequestSeq) return false;
    var snapshot = buildPageSnapshot();
    var plan = validateAIIntentObject(intent, snapshot, 0);
    if (!plan) return false;
    var steps = plan.action === 'sequence' ? plan.steps : [plan];
    if (!steps || !steps.length) return false;
    for (var i = 0; i < steps.length; i++) {
      if (seq != null && seq !== aiRequestSeq) return false;
      var step = steps[i];
      var stepSnapshot = snapshot;
      var revalidate = step && (
        step.action === 'deferred' ||
        (i > 0 && step._rawIntent && (step.action === 'click' || step.action === 'fill' || step.action === 'navigate' || step.action === 'close'))
      );
      if (revalidate) {
        stepSnapshot = buildPageSnapshot();
        var pendingIntent = step.action === 'deferred' ? step.intent : step._rawIntent;
        var resolvedStep = validateAIIntentObject(pendingIntent, stepSnapshot, 1);
        if (!resolvedStep || resolvedStep.action === 'sequence' || resolvedStep.action === 'chat' || resolvedStep.action === 'deferred') {
          context.lastResult = 'Could not validate the next step on this page';
          setIsland('error', 'Could not complete that step on this page');
          break;
        }
        step = resolvedStep;
      }
      var stepOk = executeAICommandPlan(step, raw, stepSnapshot);
      if (!stepOk) break;
    }
    return true;
  }
  function localUnknownReply(rawNorm, s) {
    var bangla = /[\u0980-\u09FF]/.test(rawNorm || '');
    if (bangla) {
      return {
        island: 'বুঝতে পারিনি — “Open Hot Takes” বা “Close it” বলুন',
        speech: 'এটা এই পেজে মেলাতে পারিনি। বলুন যেমন, ওপেন হট টেকস, টাইপ ফারদিন আহমেদ, অথবা ক্লোজ ইট।'
      };
    }
    return {
      island: 'Try “Open Hot Takes”, “Name Fardin Ahmed”, or “Close it”',
      speech: 'I could not match that on this page. Try saying, Open Hot Takes, Name Fardin Ahmed, or Close it.'
    };
  }
  async function fallbackToAI(rawText, s, opts) {
    var seq = ++aiRequestSeq;
    context.asyncPending = true;
    context.processing = true;
    setIsland('working', 'Thinking…');
    function tryLocalCompoundFallback() {
      if (opts && Array.isArray(opts._compoundParts) && opts._compoundParts.length > 1 && !opts._compoundLocalTried) {
        opts._compoundLocalTried = true;
        return executeCompoundLocally(opts._compoundParts, rawText, 0);
      }
      return false;
    }
    try {
      var snapshot = buildPageSnapshot();
      var sys = [
        'You are the strict command interpreter and light chat assistant for "Fardin\'s Anime Hub".',
        'Return ONLY one valid JSON object using the schema below and nothing else (no markdown, no prose).',
        'Allowed actions: click, fill, navigate, tier_add, tier_remove, tier_export, duel, close, chat, sequence, unknown.',
        'Schemas:',
        '{"action":"click","target":"<exact label or id from page.elements or page.menu>"}',
        '{"action":"fill","target":"<exact field id or label from page.fields>","parameters":{"value":"<text>"}}',
        '{"action":"navigate","target":"<route from page.routes or exact page/section name>"}',
        '{"action":"tier_add","target":"<anime title>","parameters":{"tier":"S|A|B|C|D"}}',
        '{"action":"tier_remove","target":"<anime title>"}',
        '{"action":"tier_export"}',
        '{"action":"duel","parameters":{"a":"<anime 1>","b":"<anime 2>"}}',
        '{"action":"close","target":"<active overlay if known>"}',
        '{"action":"chat","parameters":{"reply":"<1-2 short sentences in the user\'s language>"}}',
        '{"action":"sequence","parameters":{"steps":[{"action":"...","target":"..."},{"action":"...","target":"..."}]}}',
        '{"action":"unknown"}',
        'Strict rules:',
        '- Use only the actions listed above. Never invent an action or a target.',
        '- click target MUST exist in page.elements or page.menu. For known routes/pages prefer navigate.',
        '- navigate target MUST be one of page.routes or a real page/section/game in page.elements or page.menu.',
        '- fill target MUST be a field id or label listed in page.fields. Never fill password fields.',
        '- Interpret misheard/fuzzy speech using page context. Example: "Home Pact" / "Home Page" => navigate target "home". "Hot Takes" is not Home.',
        '- For compound/sequential commands (then, and, after that, Bangla তারপর/এবং), use sequence with ordered steps; EVERY step must be individually valid. Max 4 steps.',
        '- Users may speak English, Bangla or Banglish. For chat, reply in the same language. For commands, use the exact site labels/routes from the page context.',
        '- Greetings, thanks, how-are-you, who-are-you, what-can-you-do or casual conversation => chat. Never use chat for an executable command.',
        '- Never mention the website owner or describe the website unless the user explicitly asks about the owner or site.',
        '- Adding/placing an anime in a tier => tier_add. Removing from a tier => tier_remove. Downloading/exporting the tier list => tier_export.',
        '- A duel between two clear anime titles => duel. Only opening the duel page/leaderboard => navigate.',
        '- "Close it" / "dismiss" / "go back" => close only when an overlay, modal, menu, section or panel is currently open; otherwise unknown.',
        '- If uncertain or the target is not listed, return {"action":"unknown"}. Do not guess a different element.',
        '- Output raw JSON only, no markdown.'
      ].join('\r\n');
      var userMsg = 'User said: """' + String(rawText).slice(0, 400) + '"""\r\nPage context JSON: ' + JSON.stringify(snapshot);
      var aiText = await callGroqStandby([
        { role: 'system', content: sys },
        { role: 'user', content: userMsg }
      ], { temperature: 0.1, max_tokens: 380, timeout: 6500 });
      if (seq !== aiRequestSeq) return false;
      var intent = parseAIJson(aiText);
      if (intent) {
        var handled = executeAIIntent(intent, rawText, s, seq);
        if (handled) {
          context.asyncPending = false;
          context.processing = false;
          scheduleListenRestore();
          return true;
        }
      }
      if (seq !== aiRequestSeq) return false;
      var isCompoundRequest = !!(opts && Array.isArray(opts._compoundParts) && opts._compoundParts.length > 1);
      if (aiText && !intent && !isCompoundRequest) {
        var chatReply = cleanModelText(aiText);
        if (chatReply && chatReply.length <= 400) {
          context.chatHistory.push({ role: 'user', content: String(rawText).slice(0, 300) });
          context.chatHistory.push({ role: 'assistant', content: chatReply });
          if (context.chatHistory.length > 16) context.chatHistory = context.chatHistory.slice(-16);
          context.lastResult = chatReply;
          setIsland('success', chatReply.slice(0, 60));
          say(chatReply);
          context.asyncPending = false;
          context.processing = false;
          scheduleListenRestore();
          return true;
        }
      }
      if (tryLocalCompoundFallback()) {
        context.asyncPending = false;
        context.processing = false;
        scheduleListenRestore();
        return true;
      }
      var miss = localUnknownReply(norm(rawText), s);
      context.lastResult = miss.island;
      setIsland('error', miss.island);
      say(miss.speech);
      return false;
    } catch (e) {
      if (seq === aiRequestSeq) {
        if (tryLocalCompoundFallback()) return true;
        var miss2 = localUnknownReply(norm(rawText), s);
        context.lastResult = miss2.island;
        setIsland('error', miss2.island);
        say(miss2.speech);
      }
      return false;
    } finally {
      if (seq === aiRequestSeq) {
        context.asyncPending = false;
        context.processing = false;
        scheduleListenRestore();
      }
    }
  }


  /* ── Command vocabulary & transcript scoring ───────────────── */
  var commandVocabulary = [
    'open menu', 'open sidebar', 'show menu', 'show sidebar',
    'open home', 'go home', 'home page', 'go home page', 'take me home', 'back home',
    'open wish list', 'wish list', 'wishlist', 'open wishlist',
    'open tier list', 'tier list', 'tier maker', 'open tier maker',
    'add tier', 'new tier', 'create tier', 'make tier',
    'download tier list', 'export tier list', 'download the tier list', 'export png', 'download png',
    'open hot takes', 'hot takes', 'hot take',
    'open analysis', 'analysis', 'analytics', 'charts', 'stats',
    'open top five picks', 'top five picks', 'top 5 picks', 'top five', 'top 5',
    'open top secrets', 'top secrets', 'secrets',
    'anime of the year', 'award', 'awards',
    'open waifu gallery', 'waifu', 'waifus', 'waifu gallery',
    'open duel leaderboard', 'duel leaderboard', 'leaderboard',
    'start anime duel', 'anime duel', 'duel between', 'duel mode', 'duel', 'battle',
    'open tournament', 'tournament', 'bracket',
    'open anime quest', 'anime quest', 'quest', 'trivia',
    'open games hub', 'games hub', 'open games', 'games',
    'open ai chat', 'ai chat', 'chat with ai', 'open chat', 'show chat',
    'open tour guide', 'tour guide', 'walkthrough',
    'open suggestion box', 'suggestion box', 'suggestion', 'suggest', 'feedback',
    'open owner info', 'owner info', 'about the owner', 'owner',
    'random pick', 'random anime', 'pick random',
    'voice settings', 'open voice settings', 'customize voice', 'live graphic mode', 'graphic mode', 'settings',
    'voice off', 'voice on', 'stop voice', 'start voice', 'pause voice', 'resume voice', 'pause listening', 'resume listening',
    'hide stickman', 'show stickman', 'stickman', 'stickmen', 'swing',
    'open sudoku', 'open sudoku game', 'sudoku', 'sudoku game',
    'play game', 'open game', 'start game',
    'search anime', 'search for anime', 'find anime', 'look for anime',
    'filter by action', 'filter action', 'filter romance', 'filter comedy', 'genre filter', 'filter movies',
    'light theme', 'light mode', 'dark theme', 'dark mode',
    'scroll top', 'scroll to top', 'scroll up', 'go top', 'scroll bottom', 'scroll down',
    'close menu', 'close sidebar', 'close modal', 'close modal', 'close', 'close it', 'close this', 'dismiss', 'dismiss it', 'go back', 'back', 'cancel',
    'login', 'sign in', 'logout', 'sign out', 'account', 'profile',
    'install app', 'install pwa', 'add to home screen',
    'reload', 'refresh', 'restart',
    'add wish', 'save wish', 'wish add',
    'add naruto on tier s', 'baki hanma at b', 'remove from tier', 'remove anime from tier',
    'post it', 'submit it', 'post take', 'submit form', 'post', 'submit', 'send', 'publish',
    'type name', 'write comment', 'name is fardin', 'enter text', 'fill field',
    'hello', 'hi', 'hey', 'how are you', 'who are you', 'what can you do', 'help', 'thanks', 'thank you', 'bye', 'goodbye',
    'open', 'open do', 'kholo', 'khulo',
    'first card', 'second card', 'third card', 'next card', 'previous card',
    'swipe left', 'swipe right', 'go to card', 'card number',
    'anime list', 'anime cards', 'show cards',
    'share', 'copy link', 'download image', 'save image',
    'open profile', 'open settings', 'open filters', 'clear search', 'clear filters',
    'sort by rating', 'sort by name', 'sort by year', 'sort by popularity', 'sort by score',
    'more info', 'details', 'episodes', 'characters', 'trailer', 'watch trailer',
    'previous', 'next', 'first', 'last', 'skip', 'continue',
    'yes', 'no', 'confirm', 'okay', 'cancel that', 'stop listening', 'start listening'
  ];
  (function () {
    try {
      if (window.AnimeGames && Array.isArray(window.AnimeGames.games)) {
        window.AnimeGames.games.forEach(function (g) {
          if (g && g.title) {
            var nt = norm(g.title);
            if (nt && commandVocabulary.indexOf(nt) === -1) commandVocabulary.push(nt);
            if (nt && commandVocabulary.indexOf('open ' + nt) === -1) commandVocabulary.push('open ' + nt);
          }
          if (g && g.key) {
            var nk = norm(g.key);
            if (nk && commandVocabulary.indexOf(nk) === -1) commandVocabulary.push(nk);
          }
        });
      }
    } catch (e) {}
    try {
      var names = Object.keys(gameAliases);
      for (var a = 0; a < names.length; a++) {
        var na = norm(names[a]);
        if (na && commandVocabulary.indexOf(na) === -1) commandVocabulary.push(na);
      }
    } catch (e2) {}
    try {
      var sideLinks = document.querySelectorAll('#sideMenu a, #sideMenu button, .side-menu a');
      for (var i = 0; i < sideLinks.length && i < 40; i++) {
        var txt = norm(sideLinks[i].textContent || sideLinks[i].getAttribute('aria-label') || '');
        if (txt && txt.length <= 36 && commandVocabulary.indexOf(txt) === -1) commandVocabulary.push(txt);
      }
    } catch (e3) {}
  })();

  /* ── Alias dictionary: pages, sidebar, games, cards & actions ──
     Each entry has a canonical command and a semantic target key. Ranking
     combines fuzzy/phonetic similarity with the current page/modal context. */
  var STATIC_ALIAS_GROUPS = [
    { key: 'route:home', kind: 'route', label: 'Home', command: 'go home',
      aliases: ['home', 'home page', 'go home', 'go to home', 'go home page', 'homepage', 'back home', 'main page', 'take me home', 'open home', 'হোম', 'হোম পেজ', 'বাড়ি', 'বাড়ি', 'home pej', 'home page e jao', 'bari jao', 'home paid', 'home pact', 'home base', 'home paste', 'home pace'] },
    { key: 'route:wishlist', kind: 'route', label: 'Wish List', command: 'open wish list',
      aliases: ['wish list', 'wishlist', 'open wish list', 'show wish list', 'wish list open', 'wish list kholo', 'wishlist kholo', 'wish list dekhao', 'উইশ লিস্ট', 'উইশলিস্ট', 'wish list page', 'which list', 'wish lisp', 'wishless', 'whishlist', 'wish lost'] },
    { key: 'route:tierlist', kind: 'route', label: 'Tier List', command: 'open tier list',
      aliases: ['tier list', 'open tier list', 'tier maker', 'tierlist', 'tier list maker', 'tier list kholo', 'tierlist kholo', 'টিয়ার লিস্ট', 'টায়ার লিস্ট', 'টিয়ারলিস্ট', 'tear list', 'tire list', 'teer list', 'teir list', 'tearlist'] },
    { key: 'route:hottakes', kind: 'route', label: 'Hot Takes', command: 'open hot takes',
      aliases: ['hot takes', 'open hot takes', 'hot take', 'hot takes open', 'hot takes kholo', 'hot takes dekhao', 'হট টেকস', 'হট টেক', 'hot teks', 'hot taks', 'hot takes page', 'hot picks', 'hot pick', 'hot kicks', 'hot kick', 'hot cakes', 'hot cake', 'hot tech', 'hot techs', 'hot texts', 'hot tags', 'hot tax', 'hot tacks'] },
    { key: 'route:analysis', kind: 'route', label: 'Analysis', command: 'open analysis',
      aliases: ['analysis', 'open analysis', 'analytics', 'charts', 'stats', 'analysis kholo', 'অ্যানালাইসিস', 'এনালাইসিস', 'analisis', 'analytics page'] },
    { key: 'route:top5', kind: 'route', label: 'Top 5 Picks', command: 'open top five picks',
      aliases: ['top five picks', 'top 5 picks', 'top five', 'top 5', 'open top five picks', 'open top 5', 'top five side', 'top picks', 'top 5 picks by genre', 'top 5 picks kholo', 'টপ ফাইভ', 'টপ ৫', 'top five pix', 'top 5 pix', 'top 5 pick'] },
    { key: 'route:topsecrets', kind: 'route', label: 'Top Secrets', command: 'open top secrets',
      aliases: ['top secrets', 'open top secrets', 'secrets', 'top secret', 'top secrets kholo', 'টপ সিক্রেটস', 'top secrects'] },
    { key: 'route:aoy', kind: 'route', label: 'Anime of the Year', command: 'anime of the year',
      aliases: ['anime of the year', 'award', 'awards', 'open award winners', 'anime of the year page', 'বছরের সেরা অ্যানিমে', 'award winners'] },
    { key: 'route:waifu', kind: 'route', label: 'Waifu Gallery', command: 'open waifu gallery',
      aliases: ['waifu gallery', 'waifu', 'waifus', 'open waifu', 'open waifus', 'waifu list', 'waifu gallery kholo', 'ওয়াইফু', 'ওয়াইফু গ্যালারি'] },
    { key: 'route:duel-lb', kind: 'route', label: 'Duel Leaderboard', command: 'open duel leaderboard',
      aliases: ['duel leaderboard', 'leaderboard', 'open leaderboard', 'open duel leaderboard', 'duel ranking', 'duel leaderboard kholo', 'ডুয়েল লিডারবোর্ড', 'লিডারবোর্ড'] },
    { key: 'route:duel', kind: 'route', label: 'Anime Duel', command: 'start anime duel',
      aliases: ['anime duel', 'start anime duel', 'duel mode', 'open anime duel', 'battle', 'anime battle', 'অ্যানিমে ডুয়েল', 'ডুয়েল মোড', 'anime jewel', 'anime dual', 'anime deul', 'any mail duel'] },
    { key: 'route:tournament', kind: 'route', label: 'Tournament', command: 'open tournament',
      aliases: ['tournament', 'open tournament', 'bracket', 'anime tournament', 'টুর্নামেন্ট', 'tournament kholo'] },
    { key: 'route:quest', kind: 'route', label: 'Anime Quest', command: 'open anime quest',
      aliases: ['anime quest', 'open anime quest', 'quest', 'trivia', 'anime quiz', 'open anime quiz', 'অ্যানিমে কোয়েস্ট', 'anime quest kholo'] },
    { key: 'route:games', kind: 'route', label: 'Games Hub', command: 'open games hub',
      aliases: ['games hub', 'open games hub', 'open games', 'games', 'anime web games', 'game hub', 'গেমস হাব', 'গেম হাব', 'games hub kholo'] },
    { key: 'route:aichat', kind: 'route', label: 'AI Chat', command: 'open ai chat',
      aliases: ['ai chat', 'open ai chat', 'ai anime discussion', 'open chat', 'chat with ai', 'ai discussion', 'এআই চ্যাট', 'ai chat kholo'] },
    { key: 'route:tour', kind: 'route', label: 'Tour Guide', command: 'open tour guide',
      aliases: ['tour guide', 'open tour guide', 'walkthrough', 'site tour', 'tour', 'tour guide kholo', 'ট্যুর গাইড'] },
    { key: 'route:suggestion', kind: 'route', label: 'Suggestion Box', command: 'open suggestion box',
      aliases: ['suggestion box', 'open suggestion box', 'suggestion', 'suggest', 'feedback', 'suggestions', 'সাজেশন বক্স', 'suggestion box kholo'] },
    { key: 'route:owner', kind: 'route', label: 'Owner Info', command: 'open owner info',
      aliases: ['owner info', 'about the owner', 'owner', 'about owner', 'owner info kholo', 'মালিকের তথ্য', 'owner info page'] },
    { key: 'route:random', kind: 'route', label: 'Random Pick', command: 'random pick',
      aliases: ['random pick', 'open random pick', 'random anime', 'pick random', 'surprise anime', 'র‍্যান্ডম পিক', 'random anime pick', 'random'] },
    { key: 'route:settings', kind: 'route', label: 'Voice Settings', command: 'voice settings',
      aliases: ['voice settings', 'open voice settings', 'open the settings', 'open the voice settings', 'show settings', 'settings page', 'voice control settings', 'customize voice', 'live graphic mode', 'graphic mode', 'settings', 'voice customization', 'ভয়েস সেটিংস'] },
    { key: 'menu:main', kind: 'route', label: 'Menu', command: 'open menu',
      aliases: ['open menu', 'open sidebar', 'show menu', 'show sidebar', 'menu', 'sidebar', 'side menu', 'মেনু', 'সাইডবার', 'menu kholo'] },
    { key: 'action:close', kind: 'close', label: 'Close', command: 'close it',
      aliases: ['close it', 'close this', 'close that', 'dismiss', 'dismiss it', 'close modal', 'close popup', 'go back', 'back', 'bondho koro', 'bondho kor', 'বন্ধ করো', 'বন্ধ', 'close'] },
    { key: 'action:login', kind: 'action', label: 'Login', command: 'login',
      aliases: ['login', 'log in', 'sign in', 'signin', 'লগইন', 'account login'] },
    { key: 'action:logout', kind: 'action', label: 'Logout', command: 'logout',
      aliases: ['logout', 'log out', 'sign out', 'signout', 'লগআউট'] },
    { key: 'action:light', kind: 'action', label: 'Light Theme', command: 'light theme',
      aliases: ['light theme', 'light mode', 'day mode', 'white theme', 'লাইট থিম', 'লাইট মোড'] },
    { key: 'action:dark', kind: 'action', label: 'Dark Theme', command: 'dark theme',
      aliases: ['dark theme', 'dark mode', 'night mode', 'black theme', 'ডার্ক থিম', 'ডার্ক মোড'] },
    { key: 'action:stickman-hide', kind: 'action', label: 'Hide Stickman', command: 'hide stickman',
      aliases: ['hide stickman', 'hide stickmen', 'stickman hide', 'স্টিকম্যান লুকাও', 'hide stick man'] },
    { key: 'action:stickman-show', kind: 'action', label: 'Show Stickman', command: 'show stickman',
      aliases: ['show stickman', 'show stickmen', 'stickman show', 'স্টিকম্যান দেখাও', 'show stick man'] },
    { key: 'action:voice-off', kind: 'action', label: 'Voice Off', command: 'voice off',
      aliases: ['voice off', 'stop voice', 'turn off voice', 'ভয়েস বন্ধ', 'voice band', 'off'] },
    { key: 'action:voice-on', kind: 'action', label: 'Voice On', command: 'voice on',
      aliases: ['voice on', 'start voice', 'turn on voice', 'ভয়েস চালু'] },
    { key: 'action:pause', kind: 'action', label: 'Pause Voice', command: 'pause voice',
      aliases: ['pause voice', 'pause listening', 'pause mic', 'mute'] },
    { key: 'action:resume', kind: 'action', label: 'Resume Voice', command: 'resume voice',
      aliases: ['resume voice', 'resume listening', 'resume mic', 'unmute'] },
    { key: 'action:submit', kind: 'action', label: 'Submit', command: 'submit form',
      aliases: ['post it', 'submit it', 'post take', 'submit form', 'post the take', 'submit the take', 'send it', 'publish'] },
    { key: 'action:install', kind: 'action', label: 'Install App', command: 'install app',
      aliases: ['install app', 'install pwa', 'add to home screen', 'ইনস্টল'] },
    { key: 'action:reload', kind: 'action', label: 'Reload', command: 'reload',
      aliases: ['reload', 'refresh', 'restart page', 'রিলোড'] }
  ];

  function buildAliasEntries() {
    var entries = [];
    var coveredPhrases = {};
    var coveredCommands = {};
    function addForms(target, phrase) {
      var np = norm(phrase);
      if (!np) return;
      if (target.forms.indexOf(np) === -1) target.forms.push(np);
      var cp = canonicalizeCommand(phrase);
      if (cp && target.forms.indexOf(cp) === -1) target.forms.push(cp);
    }
    STATIC_ALIAS_GROUPS.forEach(function (g) {
      var phrases = [];
      var seenP = {};
      [g.label, g.command].concat(g.aliases || []).forEach(function (p) {
        var np = norm(p);
        if (!np || seenP[np]) return;
        seenP[np] = true;
        phrases.push(cleanLabelRaw(p));
        coveredPhrases[np] = true;
      });
      var entry = {
        kind: g.kind || 'action', label: g.label, command: g.command,
        targetKey: g.key || ('cmd:' + canonicalizeCommand(g.command)),
        phrases: phrases, forms: [], dynamic: false, element: null
      };
      phrases.forEach(function (p) { addForms(entry, p); });
      coveredCommands[canonicalizeCommand(g.command)] = true;
      entries.push(entry);
    });

    // Game titles & aliases from the existing gameAliases / AnimeGames lists.
    try {
      var gm = {};
      if (window.AnimeGames && Array.isArray(window.AnimeGames.games)) {
        window.AnimeGames.games.forEach(function (g) { if (g && g.key && g.title) gm[g.key] = g.title; });
      }
      Object.keys(gameAliases).forEach(function (key) {
        var code = gameAliases[key];
        if (code === 'quest' || code === 'tournament') return; // covered by route alias groups
        var np = norm(key);
        if (!np || coveredPhrases[np]) return;
        var label = cleanLabelRaw(gm[code] || key);
        var entry = {
          kind: 'game', label: label, command: 'open ' + key,
          targetKey: 'game:' + code, phrases: [cleanLabelRaw(key), gm[code] || ''],
          forms: [], dynamic: false, element: null
        };
        addForms(entry, key);
        if (gm[code]) addForms(entry, gm[code]);
        var existing = entries.filter(function (e) { return e.targetKey === entry.targetKey; })[0];
        if (existing) {
          entry.forms.forEach(function (f) { if (existing.forms.indexOf(f) === -1) existing.forms.push(f); });
          if (gm[code] && !existing.knownTitle) { existing.label = label; existing.knownTitle = true; }
        } else {
          entry.knownTitle = !!gm[code];
          entries.push(entry);
        }
      });
    } catch (eGame) {}

    // Remaining static vocabulary (cards, navigation, scrolling, etc.).
    commandVocabulary.forEach(function (cand) {
      var np = norm(cand);
      if (!np || coveredPhrases[np]) return;
      var canon = canonicalizeCommand(cand);
      if (!canon || coveredCommands[canon]) return;
      if (isSmallTalk(cand, np) || isSmallTalk(canon, norm(canon))) return;
      var entry = {
        kind: 'vocab', label: cleanLabelRaw(cand), command: cleanLabelRaw(cand),
        targetKey: 'vocab:' + canon, phrases: [cleanLabelRaw(cand)], forms: [], dynamic: false, element: null
      };
      addForms(entry, cand);
      coveredPhrases[np] = true;
      coveredCommands[canon] = true;
      entries.push(entry);
    });

    // Live DOM: sidebar items, cards, games and visible action buttons.
    try {
      var acts = discoverActionableElements();
      var seenDyn = {};
      var cardCount = 0, otherCount = 0;
      var addDyn = function (a) {
        if (!a || !a.rawText) return;
        var el = a.element;
        var kind = a.fromMenu ? 'sidebar' : (el && el.matches && (el.matches('.card') || el.matches('.waifu-card')) ? 'card'
          : (el && el.matches && (el.matches('.ag-game') || el.matches('.ag-game-tile')) ? 'game' : 'element'));
        var raw = cleanLabelRaw(a.rawText);
        if (!raw || raw.length < 2) return;
        var forms = [];
        (a.labels || []).concat([norm(raw)]).forEach(function (l) {
          l = norm(l);
          if (l && l.length >= 2 && forms.indexOf(l) === -1) forms.push(l);
        });
        if (!forms.length) return;
        // A static route/action with the exact label already covers this item.
        if (forms.some(function (f) { return coveredPhrases[f]; })) return;
        var key = 'el:' + (a.id || (kind + ':' + norm(raw)));
        if (seenDyn[key]) return;
        seenDyn[key] = true;
        entries.push({
          kind: kind, label: raw.slice(0, 52), command: '',
          targetKey: key, phrases: [raw], forms: forms, dynamic: true,
          element: el, entryId: a.id || '', fromMenu: !!a.fromMenu, visible: !!a.visible
        });
      };
      var general = [];
      for (var ai = 0; ai < acts.length; ai++) {
        var act = acts[ai];
        if (!act || !act.element) continue;
        if (act.fromMenu || (act.element.matches && (act.element.matches('.card') || act.element.matches('.waifu-card')))) {
          if (act.element.matches && act.element.matches('.card') && cardCount >= 260) continue;
          if (act.element.matches && act.element.matches('.card')) cardCount++;
          addDyn(act);
        } else if (act.element.matches && (act.element.matches('.ag-game') || act.element.matches('.ag-game-tile'))) {
          addDyn(act);
        } else if (act.visible && otherCount < 80) {
          otherCount++;
          general.push(act);
          addDyn(act);
        }
      }
    } catch (eDyn) {}
    return entries;
  }

  function getAliasContextInfo() {
    var overlays = [];
    var sectionsOpen = false;
    try {
      if (document.querySelector('.tl2-overlay.show, .tl-overlay.show')) overlays.push('tier list');
      var wl = document.getElementById('wlOverlay');
      if (wl && !wl.hidden && wl.style.display !== 'none') overlays.push('wish list');
      var gh = document.getElementById('gamesHubContainer');
      if (gh && isVisibleEl(gh)) overlays.push('games hub');
      var cb = document.getElementById('chatBox');
      if (cb && cb.classList.contains('open')) overlays.push('ai chat');
      var sm = document.getElementById('sideMenu');
      if (sm && sm.classList.contains('open')) overlays.push('menu');
      var rm = document.getElementById('randomModal');
      if (rm && rm.classList.contains('open')) overlays.push('random pick');
      if (window.DuelSystem && window.DuelSystem.state && window.DuelSystem.state.isActive) overlays.push('anime duel');
      if (document.querySelector('.duel-overlay--visible')) overlays.push('duel');
      if (settings && settings.classList.contains('is-open')) overlays.push('voice settings');
      var sug = document.getElementById('suggestionPanel');
      if (sug && sug.classList.contains('open')) overlays.push('suggestion box');
      var own = document.getElementById('ownerPanel');
      if (own && own.classList.contains('open')) overlays.push('owner info');
      ['hotTakesContainer', 'analysisContainer', 'topSecretsContainer', 'topFiveDropdown', 'animeQuestContainer'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el && isVisibleEl(el)) { overlays.push(id === 'hotTakesContainer' ? 'hot takes' : id === 'analysisContainer' ? 'analysis' : id === 'topSecretsContainer' ? 'top secrets' : id === 'topFiveDropdown' ? 'top 5 picks' : 'anime quest'); sectionsOpen = true; }
      });
    } catch (e) {}
    var view = norm(context.activeView || 'home');
    var path = norm(location.pathname || '');
    var text = (view + ' ' + overlays.join(' ') + ' ' + path).replace(/\s+/g, ' ').trim();
    var gridVisible = false;
    try { var grid = document.getElementById('grid'); gridVisible = !!(grid && isVisibleEl(grid)); } catch (e2) {}
    return {
      view: view, overlays: overlays, text: text, compact: text.replace(/\s+/g, ''),
      hasOpenContext: overlays.length > 0 || sectionsOpen || (view && view !== 'home' && view !== 'menu'),
      menuOpen: overlays.indexOf('menu') !== -1,
      homeGridVisible: gridVisible && !overlays.length
    };
  }
  function aliasContextBoost(entry, ctx) {
    if (!ctx) return 0;
    var boost = 0;
    var label = norm(entry.label || entry.command || '');
    var lc = label.replace(/\s+/g, '');
    if (entry.kind === 'route') {
      if (label && ((' ' + ctx.text + ' ').indexOf(' ' + label + ' ') !== -1 || (lc.length >= 4 && ctx.compact.indexOf(lc) !== -1))) boost += 0.045;
      if (label === 'home' && ctx.homeGridVisible) boost += 0.02;
    } else if (entry.kind === 'close') {
      if (ctx.hasOpenContext) boost += 0.08;
    } else if (entry.kind === 'card') {
      if (ctx.homeGridVisible) boost += 0.035;
    } else if (entry.kind === 'sidebar') {
      boost += ctx.menuOpen ? 0.045 : 0.012;
    } else if (entry.kind === 'game') {
      if (/\bgames?\b|gameshub|game/.test(ctx.text)) boost += 0.04;
    }
    if (entry.dynamic && entry.element) {
      if (entry.visible) boost += 0.01;
      if (ctx.overlays.length && entry.element.closest && entry.element.closest('.tl2-overlay.show, .tl-overlay.show, #wlOverlay, #randomModal.open, .duel-overlay--visible, #chatBox.open, #suggestionPanel.open, #ownerPanel.open, #sideMenu.open, #hotTakesContainer, #gamesHubContainer, #analysisContainer, #topSecretsContainer, #topFiveDropdown, #animeQuestContainer')) {
        boost += 0.045;
      }
    }
    if (/\btier\b/.test(entry.command || '') && ctx.text.indexOf('tier') !== -1) boost += 0.02;
    return Math.min(0.1, boost);
  }
  function isGenericAliasCommand(cmd) {
    var c = norm(cmd);
    return /^(?:open|close|show|hide|play|search|fill|type|write|click|select|settings|voice|random|back|cancel|stop|start|pause|resume|download|export|scroll|light|dark|reload|refresh|install|login|logout|sign|submit|post|share|copy|add|remove|help|open menu|open sidebar|show menu|show sidebar|voice settings)$/.test(c);
  }
  function rankAliasCandidates(raw, s, opts) {
    if (!window.FuzzyMatcher || typeof window.FuzzyMatcher.phraseScore !== 'function') return [];
    var qList = [];
    if (s) qList.push(s);
    var rn = norm(raw);
    if (rn && qList.indexOf(rn) === -1) qList.push(rn);
    if (!qList.length) return [];
    var entries = buildAliasEntries();
    var ctx = getAliasContextInfo();
    var map = {};
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      var best = 0;
      for (var f = 0; f < e.forms.length; f++) {
        var form = e.forms[f];
        for (var q = 0; q < qList.length; q++) {
          var query = qList[q];
          var sc = query === form ? 1 : window.FuzzyMatcher.phraseScore(query, form);
          if (sc > best) best = sc;
        }
      }
      // Generic single-action vocabulary (e.g. "open") should not outrank a
      // specific target inside a longer utterance.
      if (best < 0.95 && isGenericAliasCommand(e.command)) best *= 0.82;
      if (best < 0.42) continue;
      var boost = aliasContextBoost(e, ctx);
      var score = Math.min(1, best + boost);
      var key = e.targetKey || (e.kind + '|' + norm(e.command || e.label));
      var current = map[key];
      if (!current || score > current.score) {
        map[key] = {
          entry: e, targetKey: key, score: score, base: best, boost: boost,
          label: e.label || e.command || '', command: e.command || '',
          kind: e.kind, element: e.element || null, entryId: e.entryId || '',
          dynamic: !!e.dynamic
        };
      }
    }
    var ranked = Object.keys(map).map(function (k) { return map[k]; });
    ranked.sort(function (a, b) {
      if (Math.abs(b.score - a.score) > 1e-9) return b.score - a.score;
      if (Math.abs(b.base - a.base) > 1e-9) return b.base - a.base;
      return String(a.label).length - String(b.label).length;
    });
    return ranked;
  }
  function executeAliasEntry(item, raw, depth) {
    if (!item || depth > 4) return false;
    var e = item.entry || item;
    if (e.dynamic && e.element) {
      var el = e.element;
      if (el.isConnected && !inVoiceUI(el)) {
        if (clickDynamicItem({ element: el, rawText: e.label, text: norm(e.label), id: e.entryId || '' }, raw)) {
          if (e.kind === 'card' || e.kind === 'element') ok('Clicked ' + String(e.label || 'item').slice(0, 34));
          else ok('Opened ' + String(e.label || 'item').slice(0, 34));
          return true;
        }
      }
    }
    if (e.command) {
      var handled = executeCommand(e.command, {
        _fromAI: true, _depth: depth + 1, _noAI: true, _noFuzzy: true,
        _noAlias: true, _noConfirm: true, _noBare: true, _altTried: true, _noCompound: true
      });
      if (handled) return true;
    }
    if (e.dynamic && e.label) {
      var found = matchDynamicElement(e.label, { minScore: 78, includeHidden: true });
      if (found && clickDynamicItem(found, raw)) {
        ok((e.kind === 'card' ? 'Clicked ' : 'Opened ') + String(found.rawText || e.label).slice(0, 34));
        return true;
      }
    }
    return false;
  }
  function aliasChoiceLabel(item, seen) {
    var lab = cleanLabelRaw(item.label || item.command || 'option');
    if (!lab) lab = 'option';
    var key = norm(lab);
    if (seen[key]) lab = lab + ' (' + (item.entryId || item.kind || 'item') + ')';
    seen[key] = true;
    return lab;
  }
  function showAliasChoices(list, raw, depth) {
    if (!window.VoiceConstraints || typeof window.VoiceConstraints.confirmChoice !== 'function') return false;
    var seen = {};
    var options = list.map(function (item) {
      return { label: aliasChoiceLabel(item, seen), value: item };
    });
    return window.VoiceConstraints.confirmChoice(options, function (item) {
      if (!item) return;
      if (!executeAliasEntry(item, raw, depth)) fail('Could not open ' + String((item.entry && item.entry.label) || item.label || 'item').slice(0, 32));
    });
  }
  function showAliasConfirm(item, raw, depth) {
    if (!window.VoiceConstraints || typeof window.VoiceConstraints.confirmAction !== 'function') return false;
    var seen = {};
    var label = aliasChoiceLabel(item, seen);
    return window.VoiceConstraints.confirmAction(label, function () {
      if (!executeAliasEntry(item, raw, depth)) fail('Could not open ' + label.slice(0, 32));
    });
  }
  function resolveAliasForTarget(target) {
    var t = cleanLabelRaw(target);
    if (!t) return null;
    var ranked = rankAliasCandidates(t, canonicalizeCommand(t));
    return ranked.length ? ranked[0] : null;
  }
  function isValidNavigateTarget(target) {
    var t = cleanLabelRaw(target);
    if (!t) return false;
    var nt = norm(t);
    var snapshot = buildPageSnapshot();
    if (window.FuzzyMatcher) {
      for (var i = 0; i < snapshot.routes.length; i++) {
        var r = snapshot.routes[i];
        if (nt === r || window.FuzzyMatcher.phraseScore(nt, r) >= 0.82) return true;
      }
    }
    var bestAlias = resolveAliasForTarget(t);
    if (bestAlias && bestAlias.score >= 0.80 && (bestAlias.kind === 'route' || bestAlias.kind === 'sidebar' || bestAlias.kind === 'game' || bestAlias.kind === 'element')) return true;
    var item = matchDynamicElement(t, { minScore: 84, includeHidden: true });
    return !!item;
  }
  function resolveAIClickTarget(target, snapshot) {
    var t = cleanLabelRaw(target);
    if (!t || !snapshot) return null;
    var nt = norm(t);
    var best = null, bestScore = 0;
    var pool = (snapshot.elements || []).concat(snapshot.menu || []);
    for (var i = 0; i < pool.length; i++) {
      var e = pool[i];
      if (!e) continue;
      var idN = norm(e.id || '');
      var lblN = norm(e.label || '');
      var sc = 0;
      if (idN && (idN === nt || idN.replace(/\s+/g, '') === nt.replace(/\s+/g, ''))) sc = 100;
      else if (lblN && lblN === nt) sc = 99;
      else if (lblN) {
        sc = Math.max(window.FuzzyMatcher ? Math.round(window.FuzzyMatcher.phraseScore(nt, lblN) * 96) : 0, labelMatchScore(nt, lblN));
        if (sc < 84) sc = 0;
      }
      if (sc > bestScore) { bestScore = sc; best = e; }
    }
    if (best && bestScore >= 84) return { snapshot: true, id: best.id || '', label: best.label || t, element: null };
    var item = matchDynamicElement(t, { minScore: 84, includeHidden: true });
    if (item) return { snapshot: false, item: item, id: item.id || '', label: item.rawText || item.text || t };
    return null;
  }

  function topPhraseScore(t) {
    var best = 0, i, sc;
    for (i = 0; i < commandVocabulary.length; i++) {
      sc = phraseScore(t, commandVocabulary[i]);
      if (sc > best) best = sc;
    }
    return best;
  }
  var commandMatchPoolCache = null;
  function getCommandMatchPool() {
    if (commandMatchPoolCache) return commandMatchPoolCache;
    var seen = {}, pool = [];
    function add(p) {
      var n = norm(p);
      if (!n) return;
      if (!seen[n]) { seen[n] = true; pool.push(n); }
      var c = canonicalizeCommand(p);
      if (c && !seen[c]) { seen[c] = true; pool.push(c); }
    }
    var i;
    for (i = 0; i < commandVocabulary.length; i++) add(commandVocabulary[i]);
    try {
      if (typeof STATIC_ALIAS_GROUPS !== 'undefined' && Array.isArray(STATIC_ALIAS_GROUPS)) {
        for (i = 0; i < STATIC_ALIAS_GROUPS.length; i++) {
          var g = STATIC_ALIAS_GROUPS[i];
          if (!g) continue;
          add(g.command || '');
          add(g.label || '');
          var al = g.aliases || [];
          for (var j = 0; j < al.length; j++) add(al[j]);
        }
      }
    } catch (e) {}
    try {
      var names = Object.keys(gameAliases || {});
      for (i = 0; i < names.length; i++) add(names[i]);
    } catch (e2) {}
    commandMatchPoolCache = pool;
    return pool;
  }
  var DOMAIN_PHRASES = [
    'hot takes', 'home page', 'go home', 'wish list', 'anime duel', 'tier list', 'sudoku',
    'stickman', 'games hub', 'top five picks', 'top 5 picks', 'top secrets', 'waifu gallery',
    'ai chat', 'analysis', 'tour guide', 'suggestion box', 'duel leaderboard', 'tournament',
    'anime quest', 'random pick', 'voice settings', 'voice off', 'voice on', 'voice pause', 'voice resume'
  ];
  function domainPhraseBoost(canonText) {
    var t = ' ' + norm(canonText) + ' ';
    for (var i = 0; i < DOMAIN_PHRASES.length; i++) {
      if (t.indexOf(' ' + DOMAIN_PHRASES[i] + ' ') !== -1) return 96;
    }
    return 0;
  }
  function commandScoreForTranscript(text) {
    var canon = canonicalizeCommand(text);
    var rawN = norm(text);
    var score = Math.max(topPhraseScore(canon), topPhraseScore(rawN));
    try {
      if (window.FuzzyMatcher && typeof window.FuzzyMatcher.phraseScore === 'function') {
        var pool = getCommandMatchPool();
        var bestF = 0;
        for (var i = 0; i < pool.length; i++) {
          var sc = window.FuzzyMatcher.phraseScore(canon, pool[i]);
          if (sc > bestF) bestF = sc;
          if (rawN !== canon) {
            var scRaw = window.FuzzyMatcher.phraseScore(rawN, pool[i]);
            if (scRaw > bestF) bestF = scRaw;
          }
        }
        if (bestF * 100 > score) score = bestF * 100;
      }
    } catch (e) {}
    var db = domainPhraseBoost(canon);
    if (db > score) score = db;
    return score;
  }
  function pickBestCommandText(candidates) {
    if (!candidates || !candidates.length) return '';
    var best = candidates[0], bestScore = -1;
    for (var i = 0; i < candidates.length; i++) {
      var c = candidates[i];
      if (!c || !c.text) continue;
      var ph = commandScoreForTranscript(c.text);
      var sc = ph + (c.confidence || 0) * 22 + (i === 0 ? 2 : 0);
      if (ph >= 95) sc += 10;
      if (sc > bestScore) { bestScore = sc; best = c; }
    }
    return (best && best.text) || '';
  }


  /* ── Compound command splitting (AI first, local fallback) ─── */
  var ACTION_VERB_RE = /\b(?:open|close|go|show|hide|play|start|stop|click|fill|type|write|add|remove|delete|download|export|search|scroll|toggle|turn|set|submit|post|duel|launch|navigate|pause|resume|light|dark|voice|select|choose|pick|copy|share|save|reload|refresh|install|sign|log|filter|sort|random|enter|update|change|create|make|put|switch|activate|deactivate|mute|unmute|enable|disable|increase|decrease|reset)\b/i;
  var BANGLA_ACTION_RE = /(?:খোলো|খুলে|বন্ধ|করো|যাও|দেখাও|লুকাও|চালু|খেলো|পোস্ট|ডাউনলোড|নিয়ে|ফিরে)/;
  function hasActionVerb(text) {
    return ACTION_VERB_RE.test(text) || BANGLA_ACTION_RE.test(text);
  }
  function startsWithActionVerb(text) {
    var t = String(text || '').replace(/^(?:please|pls|now|just|kindly|can\s+you|could\s+you|would\s+you|do)\s+/i, '').trim();
    return /^(?:open|close|go|show|hide|play|start|stop|click|fill|type|write|add|remove|delete|download|export|search|scroll|toggle|turn|set|submit|post|duel|launch|navigate|pause|resume|light|dark|voice|select|choose|pick|copy|share|save|reload|refresh|install|sign|log|filter|sort|random|enter|update|change|create|make|put|switch|activate|deactivate|mute|unmute|enable|disable|increase|decrease|reset)\b/i.test(t) || /^(?:খোলো|খুলে|বন্ধ|করো|যাও|দেখাও|লুকাও|চালু|খেলো|পোস্ট|ডাউনলোড|নিয়ে|ফিরে)/.test(t);
  }
  function cleanConnectorEdges(p) {
    return String(p || '').replace(/^(?:and|ebong|ar|then|after\s+that|তারপর|এরপর|এবং|আর)\s+/i, '')
      .replace(/\s+(?:and|ebong|ar|এবং|আর)$/i, '').replace(/^[,;।\s]+|[,;।\s]+$/g, '').replace(/\s+/g, ' ').trim();
  }
  function splitSequentialParts(s) {
    var rawParts = String(s || '').split(/\s+(?:then|after\s+that|afterwards?|tarpor|tarpore|next\s+then)\s+|তারপর|এরপর|এর\s+পর|\s*;\s*/i);
    return rawParts.map(cleanConnectorEdges).filter(Boolean);
  }
  function splitConjunctionParts(p) {
    var re = /\s+(?:and|ebong|ar)\s+/i;
    var m = re.exec(p);
    while (m) {
      var left = cleanConnectorEdges(p.slice(0, m.index));
      var right = cleanConnectorEdges(p.slice(m.index + m[0].length));
      if (left && right && startsWithActionVerb(left) && startsWithActionVerb(right)) return [left, right];
      m = re.exec(p);
    }
    // Bangla connectors that may survive canonicalisation.
    var bm = /(?:এবং|আর)\s*/i.exec(p);
    if (bm) {
      var bl = cleanConnectorEdges(p.slice(0, bm.index));
      var br = cleanConnectorEdges(p.slice(bm.index + bm[0].length));
      if (bl && br && startsWithActionVerb(bl) && startsWithActionVerb(br)) return [bl, br];
    }
    return null;
  }
  function splitCompoundParts(raw, s) {
    var text = String(s || canonicalizeCommand(raw) || '').trim();
    if (!text) return [];
    var out = [];
    function addPart(part, level) {
      part = cleanConnectorEdges(part);
      if (!part || level > 2) { if (part) out.push(part); return; }
      var seq = splitSequentialParts(part);
      if (seq.length > 1) {
        seq.forEach(function (sp) { addPart(sp, level + 1); });
        return;
      }
      var conj = splitConjunctionParts(part);
      if (conj) {
        conj.forEach(function (cp) { addPart(cp, level + 1); });
        return;
      }
      out.push(part);
    }
    addPart(text, 0);
    return out.filter(Boolean).slice(0, 4);
  }
  function isCompoundCommand(raw, s) {
    if (!s) return false;
    var seq = splitSequentialParts(s);
    if (seq.length > 1 && seq.every(hasActionVerb)) return true;
    var parts = splitCompoundParts(raw, s);
    return parts.length > 1 && parts.every(hasActionVerb);
  }
  function executeCompoundLocally(parts, raw, depth) {
    if (!Array.isArray(parts) || parts.length < 2 || depth > 2) return false;
    var handled = 0;
    for (var i = 0; i < parts.length; i++) {
      var part = cleanConnectorEdges(parts[i]);
      if (!part) continue;
      var res = executeCommand(part, {
        _fromAI: true, _depth: depth + 1, _noAI: true, _noCompound: true,
        _noConfirm: true, _noBare: true, _altTried: true
      });
      if (res) handled++;
    }
    return handled > 0;
  }

  /* ── Command execution ─────────────────────────────────────── */
  function executeCommand(raw, options) {
    var opts = options || {};
    if (!opts._fromAI) {
      aiRequestSeq++;
      context.asyncPending = false;
      context.processing = false;
    }
    if (raw == null) return false;
    var rawTrim = cleanLabelRaw(raw);
    var rawNorm = norm(raw);
    var s = canonicalizeCommand(raw);
    /* split duel keyword when glued to a card name: "ghostvs blue" → "ghost vs blue" */
    s = s
      .replace(/(\w)(vs|versus)(?=\s|$)/gi, '$1 $2')
      .replace(/(^|\s)(vs|versus)(\w)/gi, '$1$2 $3');
    if (!s) return false;
    var depth = opts._depth || 0;
    if (depth > 4) return false;

    if (depth === 0 && !opts._fromAI) {
      var countdownLabel = /\b(?:open|go|show|start|play|launch|navigate|dashboard|leaderboard)\b|\b(?:hot takes|wish list|tier list|home page|voice settings|games hub)\b|\b(?:home|settings|games|sudoku|duel|tournament|analysis|waifu)\b/.test(s) ? 'Opening' : 'Running';
      startIslandCountdown(countdownLabel, 3);
    }

    if (!opts._fromAI) {
      context.lastRaw = rawTrim;
      context.lastCommand = s;
      context.history.push(s);
      if (context.history.length > 20) context.history.shift();
    }

    /* Compound / sequential commands ("go home then open wish list"):
       prefer the structured standby parser; if unavailable, split locally. */
    if (depth === 0 && !opts._fromAI && !opts._noAI && !opts._noCompound && !opts._compoundTried && isCompoundCommand(rawTrim, s)) {
      var compoundParts = splitCompoundParts(rawTrim, s);
      if (compoundParts.length > 1) {
        if (getStandbyKeys().length) {
          var compoundOpts = {};
          Object.keys(opts).forEach(function (okey) { compoundOpts[okey] = opts[okey]; });
          compoundOpts._compoundParts = compoundParts;
          compoundOpts._compoundTried = true;
          fallbackToAI(rawTrim, s, compoundOpts);
          return false;
        }
        return executeCompoundLocally(compoundParts, rawTrim, depth);
      }
    }

    /* Strict rule: ANY command containing Hot means Hot Takes — direct, no confirm, no AI. */
    var rawHot = /\bhot\b/.test(rawNorm) || /হট/.test(rawNorm) || /\bhot takes\b/.test(s);
    if (rawHot || /\bhot takes\b/.test(s)) {
      context.activeView = 'hot takes';
      if (clickEl('#hotTakesBtn')) {
        rememberAction('open', 'Hot Takes', { activeView: 'hot takes' });
        ok('Hot Takes opened');
      } else if (document.getElementById('hotTakesContainer')) {
        context.activeView = 'hot takes';
        rememberAction('open', 'Hot Takes', { activeView: 'hot takes' });
        ok('Hot Takes is already open');
      } else {
        fail('Hot Takes not found');
      }
      return true;
    }

    /* voice on/off/pause/resume */
    if (hasFuzzy(s, ['voice off', 'voice stop', 'stop voice']) || s === 'off' ||
        /^(?:close|stop)\s+(?:voice|mic|listening)$/.test(s)) {
      stopVoice(true); return true;
    }
    if (hasFuzzy(s, ['voice on', 'start voice', 'show voice', 'voice start'])) {
      startVoice(false); return true;
    }
    if (/^(?:pause|pause voice|voice pause|pause listening|pause mic|mute)(?:\s+(?:voice|mic|listening))?$/.test(s)) {
      pauseVoice(false); return true;
    }
    if (/^(?:resume|resume voice|voice resume|resume listening|resume mic|unmute)(?:\s+(?:voice|mic|listening))?$/.test(s)) {
      resumeVoice(); return true;
    }
    if (s === 'settings' || s === 'open settings' || s === 'voice settings' || s === 'open voice settings' ||
        /^(?:open|show|go\s+to)\s+(?:the\s+|my\s+)?(?:(?:voice|voice\s+control)\s+)?settings(?:\s+(?:page|panel|menu|window))?$/.test(s) ||
        hasFuzzy(s, ['customize voice', 'live graphic mode', 'graphic mode', 'voice customization'])) {
      openSettings();
      rememberAction('open', 'Voice settings', { activeView: 'settings' });
      ok('Voice settings opened');
      return true;
    }

    /* explicit form fill always wins over unrelated words in a sentence */
    var earlyFill = parseFillIntent(rawTrim, s);
    if (earlyFill && earlyFill.value) {
      if (!performFillIntent(earlyFill)) {
        fail(earlyFill.target ? 'No matching input field found' : 'No input field available on this page');
      }
      return true;
    }

    /* duel between two titles (including Bangla/Banglish "ও", "এর মধ্যে") */
    var duelReq = parseDuelRequest(rawTrim, s);
    if (duelReq) {
      runDuelBetween(duelReq.a, duelReq.b);
      return true;
    }

    /* wish list */
    if (hasFuzzy(s, ['wish list']) || (hasFuzzy(s, ['wish']) && hasFuzzy(s, ['open', 'show']))) {
      if (window.__wishlist && typeof window.__wishlist.open === 'function') {
        window.__wishlist.open();
      } else if (clickEl('#wishlistBtn')) {
      } else {
        fail('Wish List not found'); return true;
      }
      rememberAction('open', 'Wish List', { activeView: 'wishlist' });
      ok('Wish List opened');
      return true;
    }
    if (hasFuzzy(s, ['add wish', 'wish add']) || (hasFuzzy(s, ['wish']) && hasFuzzy(s, ['add', 'save']))) {
      if (window.__wishlist && typeof window.__wishlist.open === 'function') {
        window.__wishlist.open();
      } else if (clickEl('#wishlistBtn')) {
      } else { fail('Wish List not found'); return true; }
      rememberAction('open', 'Wish List', { activeView: 'wishlist' });
      ok('Wish List opened — click heart on any card');
      return true;
    }

    /* stickmen */
    if (hasFuzzy(s, ['stickman', 'stickmen'])) {
      if (window.Stickmen) {
        if (hasFuzzy(s, ['hide', 'off', 'disable']) && !hasFuzzy(s, ['swing'])) {
          window.Stickmen.suppress();
          rememberAction('hide', 'Stickman');
          ok('Stickman hidden');
        } else if (hasFuzzy(s, ['show', 'on', 'enable'])) {
          window.Stickmen.resume();
          rememberAction('show', 'Stickman');
          ok('Stickman shown');
        } else {
          ok('Stickman: say hide or show');
        }
      } else fail('Stickman system not available');
      return true;
    }
    if (hasFuzzy(s, ['swing'])) {
      var sw = document.getElementById('smSwingToggle');
      if (sw) { sw.click(); ok('Swing toggled'); }
      else if (clickEl('#smSwingToggle')) ok('Swing toggled');
      else fail('Swing control not found');
      return true;
    }

    /* go to card number */
    var cardMatch = s.match(/(\d+)\s*(?:number|card)/) || s.match(/card\s*(\d+)/);
    if (cardMatch && ((hasFuzzy(s, ['card']) && hasFuzzy(s, ['go', 'jump', 'scroll', 'show', 'open', 'to'])) || hasFuzzy(s, ['card number']))) {
      var n = parseInt(cardMatch[1], 10);
      if (goToCard(n)) {
        rememberAction('card', '#' + n);
        ok('Jumped to card #' + n);
      } else fail('Card #' + n + ' not found');
      return true;
    }

    /* direct game name ("open sudoku") wins even without the word "game" */
    var directGame = gameKeyFromText(s);
    if (directGame && directGame !== 'tournament' && directGame !== 'quest') {
      openGameByName(s);
      var gtitle = directGame;
      try {
        if (window.AnimeGames && Array.isArray(window.AnimeGames.games)) {
          for (var gi = 0; gi < window.AnimeGames.games.length; gi++) {
            var gg = window.AnimeGames.games[gi];
            if (gg && gg.key === directGame && gg.title) { gtitle = gg.title; break; }
          }
        }
      } catch (e) {}
      rememberAction('open', gtitle, { activeView: 'game' });
      ok('Opening ' + gtitle + '…');
      return true;
    }

    /* tournament */
    if (hasFuzzy(s, ['tournament', 'bracket'])) {
      if (window.openTournament) { window.openTournament(); rememberAction('open', 'Tournament', { activeView: 'tournament' }); ok('Tournament opened'); }
      else if (clickEl('#tourGuideBtn') || clickEl('#tierNavBtn')) ok('Tournament not directly available — try Tier List');
      else fail('Tournament not found');
      return true;
    }

    /* games hub / game */
    if (hasFuzzy(s, ['games hub']) || ((hasWord(s, 'game') || hasWord(s, 'games')) && !directGame)) {
      if (typeof window.openGamesHub === 'function') window.openGamesHub();
      else if (clickEl('#gamesHubLink')) { /* clicked */ }
      else fail('Games Hub not found');
      rememberAction('open', 'Games Hub', { activeView: 'games hub' });
      ok('Games Hub opened');
      return true;
    }
    if (hasWord(s, 'game') || hasWord(s, 'games')) {
      var gname = s.replace(/.*?(?:open|play)\s*/, '').replace(/\b(games?|the)\b/g, '').trim();
      if (!gname || gname === s) gname = s;
      openGameByName(gname);
      rememberAction('open', gname || 'Game', { activeView: 'game' });
      ok((gname || 'Game') + ' opening…');
      return true;
    }

    /* navigation — most specific first */
    if (hasFuzzy(s, ['duel leaderboard', 'leaderboard'])) {
      call(window.showDuelLeaderboard);
      rememberAction('open', 'Duel Leaderboard', { activeView: 'duel leaderboard' });
      ok('Duel Leaderboard opened');
      return true;
    }
    if (hasFuzzy(s, ['top five', 'top 5'])) {
      if (clickEl('#topFiveSideBtn')) { rememberAction('open', 'Top 5 Picks', { activeView: 'top 5' }); ok('Top 5 Picks opened'); }
      else fail('Top 5 not found');
      return true;
    }
    if (hasFuzzy(s, ['anime of the year', 'award', 'awards'])) {
      call(window.showAllAwardWinners);
      rememberAction('open', 'Anime of the Year', { activeView: 'aoy' });
      ok('Anime of the Year opened');
      return true;
    }
    if (hasFuzzy(s, ['hot takes', 'hot take'])) {
      context.activeView = 'hot takes';
      if (clickEl('#hotTakesBtn')) { rememberAction('open', 'Hot Takes', { activeView: 'hot takes' }); ok('Hot Takes opened'); }
      else fail('Hot Takes not found');
      return true;
    }
    if (hasFuzzy(s, ['random pick']) || (hasWord(s, 'random') && hasFuzzy(s, ['pick', 'anime', 'start']))) {
      var mood = s.match(/\b(happy|sad|action|romance|comedy|exciting|chill|any)\b/);
      if (mood && typeof window.pickByMood === 'function') window.pickByMood(mood[1]);
      else call(window.openRandomPick);
      rememberAction('open', 'Random Pick', { activeView: 'random pick' });
      ok('Random Pick started');
      return true;
    }
    if (hasFuzzy(s, ['home']) && (hasFuzzy(s, ['go', 'open', 'show', 'take', 'back', 'page']) ||
        /^(?:home|home page|go home|go to home|back home)$/.test(s))) {
      context.activeView = 'home';
      call(window.goHome);
      rememberAction('open', 'Home', { activeView: 'home' });
      ok('Went home');
      return true;
    }
    if (hasFuzzy(s, ['waifu', 'waifus'])) {
      call(window.openWaifus);
      rememberAction('open', 'Waifu Gallery', { activeView: 'waifus' });
      ok('Waifu gallery opened');
      return true;
    }

    /* Tier List: export / new tier / add anime / remove / open (ordered!) */
    if (hasFuzzy(s, ['download tier', 'export tier', 'download png', 'export png', 'download tier list', 'export tier list']) ||
        (hasFuzzy(s, ['tier']) && hasFuzzy(s, ['download', 'export', 'save', 'png']))) {
      exportTierList();
      return true;
    }
    var isAddTier = /^(?:add|create|make)\s+(?:a\s+|an\s+)?(?:new\s+)?tier\b/.test(s) ||
      /^(?:new|create|make)\s+tier\b/.test(s) ||
      /\b(?:add|create|make)\s+(?:a\s+)?new\s+tier\b/.test(s);
    if (isAddTier) {
      if (window.TierList && typeof window.TierList.open === 'function') window.TierList.open();
      var addTierBtn = document.querySelector('[data-act="addtier"], .tl2-addtier');
      if (addTierBtn) { addTierBtn.click(); rememberAction('add', 'New tier', { activeView: 'tierlist' }); ok('New tier added'); }
      else fail('Add tier button not found — open Tier List first');
      return true;
    }
    var tierAdd = parseTierAdd(rawTrim, s);
    if (tierAdd) {
      addAnimeToTier(tierAdd.title, tierAdd.tier, rawTrim);
      return true;
    }
    var tierRemove = parseTierRemove(s);
    if (tierRemove) {
      removeAnimeFromTier(tierRemove.title, rawTrim);
      return true;
    }
    if (hasFuzzy(s, ['tier list', 'tier maker'])) {
      context.activeView = 'tierlist';
      if (window.TierList && typeof window.TierList.open === 'function') {
        window.TierList.open();
        rememberAction('open', 'Tier List', { activeView: 'tierlist' });
        ok('Tier List Maker opened');
      } else if (clickEl('#tierNavBtn')) {
        rememberAction('open', 'Tier List', { activeView: 'tierlist' });
        ok('Tier List Maker opened');
      } else fail('Tier List not found');
      return true;
    }

    if (hasFuzzy(s, ['ai chat', 'chat with ai', 'open chat', 'show chat'])) {
      if (clickEl('#aiChatMenuBtn')) { rememberAction('open', 'AI Chat', { activeView: 'ai chat' }); ok('AI Chat opened'); }
      else fail('AI Chat not found');
      return true;
    }
    if (hasFuzzy(s, ['analysis', 'analytics', 'charts', 'stats'])) {
      if (clickEl('#analysisSideBtn')) { rememberAction('open', 'Analysis', { activeView: 'analysis' }); ok('Analysis opened'); }
      else fail('Analysis not found');
      return true;
    }
    if (hasFuzzy(s, ['anime quest', 'quest']) || (hasWord(s, 'trivia') && hasFuzzy(s, ['open', 'play', 'start', 'anime']))) {
      if (clickEl('#animeQuestBtn')) { rememberAction('open', 'Anime Quest', { activeView: 'anime quest' }); ok('Anime Quest opened'); }
      else fail('Anime Quest not found');
      return true;
    }
    if (hasFuzzy(s, ['tour guide', 'walkthrough']) || (hasWord(s, 'tour') && hasFuzzy(s, ['guide', 'start', 'open', 'show']))) {
      if (clickEl('#tourGuideBtn')) { rememberAction('open', 'Tour Guide', { activeView: 'tour guide' }); ok('Tour Guide started'); }
      else fail('Tour Guide not found');
      return true;
    }
    if (hasFuzzy(s, ['suggestion', 'suggest', 'feedback'])) {
      call(window.openSuggestion);
      rememberAction('open', 'Suggestion Box', { activeView: 'suggestion' });
      ok('Suggestion Box opened');
      return true;
    }
    if (hasFuzzy(s, ['top secrets', 'secrets'])) {
      if (clickEl('#topSecretsBtn')) { rememberAction('open', 'Top Secrets', { activeView: 'top secrets' }); ok('Top Secrets opened'); }
      else fail('Top Secrets not found');
      return true;
    }
    if (hasFuzzy(s, ['owner info', 'about the owner', 'owner']) || (hasWord(s, 'about') && hasFuzzy(s, ['owner', 'fardin', 'site']))) {
      call(window.openOwnerInfo);
      rememberAction('open', 'Owner Info', { activeView: 'owner info' });
      ok('Owner info opened');
      return true;
    }
    if (hasFuzzy(s, ['duel'])) {
      var DS2 = window.DuelSystem;
      if (DS2 && DS2.state && DS2.state.isActive) {
        DS2.toggle();
        rememberAction('close', 'Duel Mode', { activeView: 'home' });
        ok('Duel closed');
      } else if (DS2) {
        DS2.toggle();
        rememberAction('open', 'Duel Mode', { activeView: 'duel' });
        ok('Duel Mode active — select 2 cards');
      } else fail('Duel system not found');
      return true;
    }

    /* search */
    var searchMatch = s.match(/(?:search|find|look for)\s+(?:for\s+)?(.+)/) || s.match(/^(.+?)\s+search$/);
    if (searchMatch) {
      var q = searchMatch[1].replace(/\s+(?:do|now)$/g, '').trim();
      var box = document.getElementById('searchBox') || document.querySelector('#searchBox, .search-wrap input, input[type="search"]');
      if (box) {
        box.value = q;
        box.dispatchEvent(new Event('input', { bubbles: true }));
        box.dispatchEvent(new Event('change', { bubbles: true }));
        rememberAction('search', q, { lastSearch: q });
        ok('Searched for "' + q + '"');
      } else fail('Search box not found');
      return true;
    }

    /* genre filters */
    if ((hasFuzzy(s, ['filter', 'genre']) || (hasWord(s, 'show') && hasFuzzy(s, ['movies', 'filter']))) &&
        (hasFuzzy(s, ['action', 'adventure', 'comedy', 'isekai', 'sports', 'romcom', 'romance', 'sci-fi', 'sci fi', 'historical', 'history', 'dark', 'horror', 'slice', 'life', 'psychological', 'movie']))) {
      var genres = ['Action', 'Adventure', 'Comedy', 'Isekai', 'Sports', 'Romcom', 'Slice of Life', 'Psychological', 'Movie', 'Sci-Fi', 'Historical', 'Dark / Horror'];
      for (var g = 0; g < genres.length; g++) {
        if (s.indexOf(norm(genres[g])) !== -1) {
          if (typeof filterTopFive === 'function') { filterTopFive(genres[g]); ok('Filtered Top 5 by ' + genres[g]); }
          else { clickEl('#topFiveSideBtn'); setTimeout(function () { filterTopFive(genres[g]); }, 200); }
          return true;
        }
      }
    }

    /* theme & scroll */
    if (hasFuzzy(s, ['light theme', 'light mode'])) {
      document.body.classList.add('theme-light');
      try { localStorage.setItem('themeMode', 'light'); } catch (e2) {}
      ok('Light theme activated');
      return true;
    }
    if (hasFuzzy(s, ['dark theme', 'dark mode'])) {
      document.body.classList.remove('theme-light');
      try { localStorage.setItem('themeMode', 'dark'); } catch (e2) {}
      ok('Dark theme activated');
      return true;
    }
    if (hasFuzzy(s, ['scroll top', 'scroll up', 'go top', 'go to top'])) {
      window.scrollTo({ top: 0, behavior: 'smooth' }); ok('Scrolled to top'); return true;
    }
    if (hasFuzzy(s, ['scroll bottom', 'scroll down', 'go bottom', 'go to bottom'])) {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); ok('Scrolled to bottom'); return true;
    }

    /* close menu / sidebar / modal / context follow-ups */
    if (hasFuzzy(s, ['close menu', 'close sidebar']) || (hasWord(s, 'close') && hasFuzzy(s, ['menu', 'sidebar']))) {
      if (typeof window.closeMenu === 'function') window.closeMenu();
      rememberAction('close', 'Menu');
      ok('Menu closed');
      return true;
    }
    if (hasFuzzy(s, ['close modal']) || (hasWord(s, 'close') && hasFuzzy(s, ['modal', 'popup', 'random']) && !hasFuzzy(s, ['tier list', 'hot takes']))) {
      var closedModal = closeActiveContext();
      if (closedModal) { ok('Closed ' + closedModal.label); return true; }
      fail('Nothing to close');
      return true;
    }
    var closePhrase = s === 'close' || s === 'cancel' ||
      hasFuzzy(s, ['close it', 'close this', 'close that', 'dismiss', 'dismiss it', 'go back', 'back', 'cancel it']);
    var closeVerb = hasWord(s, 'close') && !hasFuzzy(s, ['voice', 'stickman', 'menu', 'sidebar']);
    if ((closePhrase || closeVerb) && !/^(?:type|enter|write|fill|input|put|likho|likh|lekho|bharo|bhor)\b/.test(s)) {
      var closed = closeActiveContext();
      if (closed) {
        ok('Closed ' + closed.label);
        return true;
      }
      if ((hasFuzzy(s, ['go back', 'back'])) && history.length > 1) {
        history.back();
        rememberAction('back', 'history');
        ok('Went back');
        return true;
      }
      fail('Nothing to close');
      return true;
    }

    /* menu / sidebar */
    if (hasFuzzy(s, ['menu', 'sidebar', 'side menu'])) {
      if (hasFuzzy(s, ['close', 'hide'])) {
        call(window.closeMenu);
        rememberAction('close', 'Menu');
        ok('Menu closed');
      } else if (hasFuzzy(s, ['open', 'show']) || /^(?:menu|sidebar|side menu)$/.test(s)) {
        call(window.openMenu);
        rememberAction('open', 'Menu', { activeView: 'menu' });
        ok('Menu opened');
      } else {
        call(window.openMenu);
        rememberAction('open', 'Menu', { activeView: 'menu' });
        ok('Menu toggled');
      }
      return true;
    }

    /* account / login */
    if (hasFuzzy(s, ['login', 'sign in', 'signin'])) {
      if (typeof window.openLoginPage === 'function') { window.openLoginPage('in'); rememberAction('open', 'Login', { activeView: 'login' }); ok('Login opened'); }
      else if (clickEl('#accountBtn')) ok('Account menu opened');
      else fail('Login not found');
      return true;
    }
    if (hasFuzzy(s, ['logout', 'sign out', 'signout'])) {
      if (clickEl('#accountPopBtn')) ok('Logged out');
      else fail('Logout button not found');
      return true;
    }
    if (hasFuzzy(s, ['account', 'profile']) && hasFuzzy(s, ['open', 'show', 'my'])) {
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

    /* page-aware dynamic action on the current DOM (open/click/fill/submit) */
    if (handleDynamicCommand(rawTrim, s, opts)) return true;

    /* conversational standby — greetings / how are you / help / Bangla chat */
    if (!opts._noAI && !opts._fromAI && (isSmallTalk(s, rawNorm) || isSmallTalk(rawNorm, rawNorm))) {
      handleSmallTalk(rawTrim, rawNorm, s);
      return true;
    }

    /* Alias dictionary fallback with confidence guard:
       high-confidence matches run, close ties offer a quick choice, and
       medium-confidence guesses ask for one-tap confirmation in the Island. */
    if (depth < 2 && !opts._noFuzzy && !opts._noAlias && !opts._fromAI && window.FuzzyMatcher) {
      var rankedAliases = rankAliasCandidates(rawTrim, s, opts);
      if (rankedAliases.length) {
        var topAlias = rankedAliases[0];
        var secondAlias = rankedAliases[1] || null;
        var gap = secondAlias ? (topAlias.score - secondAlias.score) : 1;
        var ambiguous = !!(secondAlias && secondAlias.targetKey !== topAlias.targetKey &&
          gap < 0.075 && secondAlias.score >= 0.56);
        if (ambiguous && topAlias.score >= 0.62 && !opts._noConfirm && window.VoiceConstraints && typeof window.VoiceConstraints.confirmChoice === 'function') {
          var choices = [topAlias, secondAlias];
          if (rankedAliases[2] && (topAlias.score - rankedAliases[2].score) < 0.075 && rankedAliases[2].score >= 0.56) choices.push(rankedAliases[2]);
          if (showAliasChoices(choices, rawTrim, depth)) return true;
        }
        if (!ambiguous && topAlias.score >= 0.86 && gap >= 0.075) {
          if (executeAliasEntry(topAlias, rawTrim, depth)) return true;
        } else if (!opts._noConfirm && topAlias.score >= 0.67 && window.VoiceConstraints && typeof window.VoiceConstraints.confirmAction === 'function') {
          if (showAliasConfirm(topAlias, rawTrim, depth)) return true;
        }
      }
    }

    /* bare click on exact visible element, then bare text fill on active/focused form */
    if (depth === 0 && !opts._noBare && !opts._fromAI) {
      var dynTarget = cleanDynamicQuery(s);
      if (dynTarget) {
        var exact = matchDynamicElement(dynTarget, { minScore: 91, includeHidden: false });
        if (exact && exact.visible) {
          if (clickDynamicItem(exact, rawTrim)) {
            ok('Clicked ' + (exact.rawText || exact.text));
            return true;
          }
        }
      }
      if (handleBareFill(rawTrim)) return true;
    }

    /* try the other speech-recognition alternatives before giving up */
    if (!opts._altTried && depth === 0 && opts.candidates && opts.candidates.length > 1) {
      for (var ai = 1; ai < opts.candidates.length; ai++) {
        var altText = opts.candidates[ai] && opts.candidates[ai].text;
        if (!altText) continue;
        if (norm(altText) === rawNorm) continue;
        if (canonicalizeCommand(altText) === s) continue;
        if (executeCommand(altText, {
          _altTried: true, _depth: depth + 1, _noAI: true, _noFuzzy: true,
          _noConfirm: true, _noBare: true, fromVoice: opts.fromVoice
        })) return true;
      }
    }

    if (opts._noAI) return false;
    fallbackToAI(rawTrim, s, opts);
    return false;
  }

  /* ── Wiring ────────────────────────────────────────────────── */
  initIslandEvents();
  refreshMicPermission();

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
      var l = btn.getAttribute('data-lang') === 'bn-BD' ? 'bn-BD' : 'en-US';
      if (lang === l) return;
      lang = l;
      try { localStorage.setItem('voiceLang', l); } catch (e) {}
      panel.querySelectorAll('.vc-lang-btn').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-lang') === l);
      });
      /* Apply the new recognition language to the live engine immediately. */
      if (listening && !isPaused) {
        clearPendingSpeech();
        if (rec && running) { try { rec.abort ? rec.abort() : rec.stop(); } catch (e2) {} }
        running = false;
        scheduleRestart(240);
      }
      say(l === 'bn-BD' ? 'ভাষা বদল করা হয়েছে: বাংলা।' : 'Language switched to English.');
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
    openPanel: openPanel,
    closePanel: closePanel,
    execute: executeCommand,
    startCountdown: startIslandCountdown,
    clearStatus: clearIslandStatus,
    getAvatarName: currentAvatarDisplayName,
    isSupported: supported,
    isListening: function () { return listening; },
    isPaused: function () { return isPaused; },
    rankAliases: function (raw) {
      var s = canonicalizeCommand(raw);
      return rankAliasCandidates(cleanLabelRaw(raw), s).slice(0, 6).map(function (it) {
        return { label: it.label, command: it.command, kind: it.kind, score: +it.score.toFixed(3), base: +it.base.toFixed(3), boost: +it.boost.toFixed(3) };
      });
    },
    snapshot: buildPageSnapshot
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
  function currentAvatarDisplayName() {
    var kind = settingsState.avatarKind || 'default';
    if (kind === 'default' || !settingsState.avatarSrc) return 'Default';
    if (kind === 'waifu' || kind === 'anilist') {
      var list = Array.isArray(settingsState.customAvatars) ? settingsState.customAvatars : [];
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (c && c.kind === kind && c.src === settingsState.avatarSrc) {
          var n = String(c.name || '').trim();
          if (n && n !== 'Default') return n;
        }
      }
      return kind === 'waifu' ? 'Waifu character' : 'AniList character';
    }
    return 'Default';
  }
  function updateHeaderName() {
    var tag = document.getElementById('vcNameTag');
    if (tag) tag.textContent = '(Default)'; /* always shown beside Voice Control */
    var avName = document.getElementById('vcAvatarName');
    if (avName) avName.textContent = currentAvatarDisplayName();
    var voiceName = document.getElementById('vcVoiceName');
    if (voiceName) {
      var v = voiceList[settingsState.voiceIndex] || voiceList[0];
      var label = v ? (v.char || v.name || 'Default') : 'Default';
      if (settingsState.voiceName && settingsState.voiceName !== 'Default' && settingsState.voiceName !== label) {
        label += ' · ' + settingsState.voiceName;
      }
      voiceName.textContent = label;
    }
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
    if (listening && !isPaused) resetSilenceTimer();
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
  var VOICE_PACK_VERSION = '202612220001';
  var voiceList = [
    { key: 'naruto',  name: 'Naruto — Male',   char: 'Naruto Uzumaki',  voice: 'Google US English Male',   lang: 'en-US', pitch: 0.92, rate: 1.02, clip: 'Assets/Voice/naruto.mp3?v=' + VOICE_PACK_VERSION },
    { key: 'hinata',  name: 'Hinata — Female', char: 'Hinata Hyuga',    voice: 'Google US English Female', lang: 'en-US', pitch: 1.22, rate: 0.96, clip: 'Assets/Voice/hinata.mp3?v=' + VOICE_PACK_VERSION },
    { key: 'gojo',    name: 'Gojo — Male',     char: 'Satoru Gojo',     voice: 'Microsoft David',          lang: 'en-US', pitch: 0.86, rate: 0.98, clip: 'Assets/Voice/gojo.mp3?v=' + VOICE_PACK_VERSION },
    { key: 'alya',    name: 'Alya — Female',   char: 'Alya César',      voice: 'Google UK English Female', lang: 'en-GB', pitch: 1.18, rate: 1.0,  clip: 'Assets/Voice/alya.mp3?v=' + VOICE_PACK_VERSION },
    { key: 'luffy',   name: 'Luffy — Male',    char: 'Monkey D. Luffy', voice: 'Google US English Male',   lang: 'en-US', pitch: 0.98, rate: 1.05, clip: 'Assets/Voice/luffy.mp3?v=' + VOICE_PACK_VERSION },
    { key: 'madara',  name: 'Madara — Male',   char: 'Madara Uchiha',   voice: 'Microsoft David',          lang: 'en-US', pitch: 0.78, rate: 0.94, clip: 'Assets/Voice/madara.mp3?v=' + VOICE_PACK_VERSION },
    { key: 'sakura',  name: 'Sakura — Female', char: 'Sakura Haruno',   voice: 'Google US English Female', lang: 'en-US', pitch: 1.26, rate: 1.0,  clip: 'Assets/Voice/sakura.mp3?v=' + VOICE_PACK_VERSION },
    { key: 'sasuke',  name: 'Sasuke — Male',   char: 'Sasuke Uchiha',   voice: 'Microsoft Mark',           lang: 'en-US', pitch: 0.88, rate: 0.97, clip: 'Assets/Voice/sasuke.mp3?v=' + VOICE_PACK_VERSION },
    { key: 'nami',    name: 'Nami — Female',   char: 'Nami',            voice: 'Google UK English Female', lang: 'en-GB', pitch: 1.16, rate: 1.03, clip: 'Assets/Voice/nami.mp3?v=' + VOICE_PACK_VERSION },
    { key: 'itachi',  name: 'Itachi — Male',   char: 'Itachi Uchiha',   voice: 'Microsoft David',          lang: 'en-US', pitch: 0.84, rate: 0.93, clip: 'Assets/Voice/itachi.mp3?v=' + VOICE_PACK_VERSION },
    { key: 'mikasa',  name: 'Mikasa — Female', char: 'Mikasa Ackerman', voice: 'Google US English Female', lang: 'en-US', pitch: 1.13, rate: 0.98, clip: 'Assets/Voice/mikasa.mp3?v=' + VOICE_PACK_VERSION },
    { key: 'levi',    name: 'Levi — Male',     char: 'Levi Ackerman',   voice: 'Microsoft Mark',           lang: 'en-US', pitch: 0.82, rate: 0.95, clip: 'Assets/Voice/levi.mp3?v=' + VOICE_PACK_VERSION }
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
          addCustomAvatar('anilist', name, src);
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

  /* Secondary avatar search sources beside the existing AniList fetcher. */
  var voiceAniSource = 'anilist';
  function setVoiceAniSourceUI(source) {
    voiceAniSource = source || 'anilist';
    [['vcSrcAniList', 'anilist'], ['vcSrcJikan', 'jikan'], ['vcSrcKitsu', 'kitsu']].forEach(function (p) {
      var b = document.getElementById(p[0]);
      if (b) b.classList.toggle('is-active', p[1] === voiceAniSource);
    });
  }
  function searchVoiceAlt(source, retry) {
    var input = document.getElementById('vcAniQuery');
    var query = input ? String(input.value || '').trim() : '';
    setVoiceAniSourceUI(source);
    if (aniState.busy) {
      retry = retry || 0;
      if (retry < 30) { setTimeout(function () { searchVoiceAlt(source, retry + 1); }, 300); }
      return;
    }
    var fn = source === 'jikan' ? window.fetchJikanCharacters : (source === 'kitsu' ? window.fetchKitsuCharacters : null);
    aniState.query = query;
    aniState.page = 1;
    aniState.hasNext = false;
    aniState.list = [];
    aniState.busy = true;
    aniState.error = '';
    renderAniGrid();
    if (typeof fn !== 'function') {
      aniState.busy = false;
      aniState.error = 'This source is unavailable right now.';
      renderAniGrid();
      return;
    }
    var requestedSource = source;
    fn(query, 1, 24).then(function (r) {
      if (voiceAniSource !== requestedSource) return;
      aniState.list = (r && r.list) || [];
      aniState.hasNext = !!(r && r.hasNext);
      aniState.busy = false;
      aniState.error = '';
      renderAniGrid();
    }).catch(function (err) {
      if (voiceAniSource !== requestedSource) return;
      aniState.busy = false;
      aniState.error = ((err && err.message) || 'Source unavailable') + ' — try AniList or another source.';
      renderAniGrid();
    });
  }
  document.getElementById('vcSrcAniList').addEventListener('click', function () {
    if (voiceAniSource !== 'anilist') aniState.busy = false;
    setVoiceAniSourceUI('anilist');
    searchAniList();
  });
  document.getElementById('vcSrcJikan').addEventListener('click', function () { searchVoiceAlt('jikan'); });
  document.getElementById('vcSrcKitsu').addEventListener('click', function () { searchVoiceAlt('kitsu'); });
  /* Capture guard: the untouched AniList Search handler must not be blocked by an alt request. */
  document.getElementById('vcAniSearchBtn').addEventListener('click', function () {
    if (voiceAniSource !== 'anilist') aniState.busy = false;
  }, true);
  document.getElementById('vcAniSearchBtn').addEventListener('click', function () { setVoiceAniSourceUI('anilist'); });
  document.getElementById('vcAniQuery').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && voiceAniSource !== 'anilist') { aniState.busy = false; setVoiceAniSourceUI('anilist'); }
  }, true);
  document.getElementById('vcAniQuery').addEventListener('keydown', function () { setVoiceAniSourceUI('anilist'); });
  /* Capture guard so "Load more" stays on the selected secondary source. */
  document.getElementById('vcAniMoreBtn').addEventListener('click', function (e) {
    if (voiceAniSource === 'anilist') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!aniState.hasNext || aniState.busy) return;
    var source = voiceAniSource;
    var fn = source === 'jikan' ? window.fetchJikanCharacters : window.fetchKitsuCharacters;
    if (typeof fn !== 'function') return;
    aniState.busy = true;
    aniState.error = '';
    renderAniGrid();
    var nextPage = (aniState.page || 1) + 1;
    fn(aniState.query, nextPage, 24).then(function (r) {
      if (voiceAniSource !== source) return;
      aniState.page = nextPage;
      aniState.list = aniState.list.concat((r && r.list) || []);
      aniState.hasNext = !!(r && r.hasNext);
      aniState.busy = false;
      renderAniGrid();
    }).catch(function (err) {
      if (voiceAniSource !== source) return;
      aniState.busy = false;
      aniState.error = ((err && err.message) || 'Could not load more');
      renderAniGrid();
    });
  }, true);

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
