/* =====================================================================
   INTERACTIVE COLORED STICKMEN  (Desktop Mate style)
   ---------------------------------------------------------------------
   Lightweight Canvas 2D stickmen with:
     - 5s startup delay, 2 stickmen by default
     - 11 random entry animations (full stickman + props)
     - idle/social behaviors (sit, sleep, look up/down, spar)
     - exit animations with goodbye messages
     - sidebar: Count, Size (4 levels), Custom color, Hide/Show
   ===================================================================== */
(function () {
  'use strict';

  /* the last colour is the exact cyan of the Anime Web Games logo - permanent */
  var LOGO_COLOR = '#00E5FF';
  var DEFAULT_COLORS = ['#ff4d4d', '#3ddc84', '#ff9f43', '#4da6ff', '#ffd93d', LOGO_COLOR];
  var CHANGE_COLORS = DEFAULT_COLORS.slice(0, 5);
  var COLORS = CHANGE_COLORS.slice();
  var ENTRY_TYPES = ['rope','ladder','heli','swing','failrope','parachute','bungee','slipslide','smoke','jetpack','peekpop'];
  var IDLE_STATES = ['happy','run','jump','laugh','angry','sad','sleep','sit','cooperate','lookup','lookdown','scratchhead','spar','rps','pushups','shock','runoff','chase'];
  var RPS_MOVES = ['✊', '✋', '✌️'];
  /* only headwear now: a cap and/or glasses - nothing on the body */
  var OUTFITS = [
    { name: 'Cap',         hat: 'cap',  shades: false },
    { name: 'Cap + Shades', hat: 'cap',  shades: true  },
    { name: 'Shades',      hat: 'none', shades: true  }
  ];
  var BUBBLES = {
    happy: ['hi!', 'yay!', ':D', 'nice!', 'hello there!', 'howdy!', 'awesome!', 'yippie!'],
    laugh: ['haha!', 'lol', 'XD', 'hehe', 'lmao', 'too funny!', 'hehehe'],
    jump: ['boing!', 'up!', 'wheee', 'whoosh!', 'wahoo!', 'yeehaw!'],
    run: ['zoom!', 'fast!', 'go go', 'gotta go!', 'vroom!', 'later!'],
    angry: ['grr!', 'hmph!', 'ugh', 'not again!', 'bah!', 'hate this!'],
    sad: ['...', 'oh', ':(', 'meh', 'sigh...', 'why?', 'boo'],
    sleep: ['Zzz', 'zZz', 'zzZ', 'ZZzz...', 'snore...', 'zzz'],
    sit: ['*sit*', 'phew', 'resting', 'chill time', 'taking five', 'ah...'],
    cooperate: ['team!', 'together!', 'high five!'],
    lookup: ['up there!', 'oh?'],
    lookdown: ['hmm', 'oh?'],
    scratchhead: ['hmm...', 'wait...', 'it itches', 'oh right', 'got it!'],
    spar: ['hiya!', 'en garde!', 'clash!'],
    rps: ['rock...', 'paper...', 'scissors...', 'go!'],
    pushups: ['one!', 'two!', 'exercise!', 'pump it!'],
    shock: ['whoa!', 'o_o', 'no way!', 'yikes!'],
    runoff: ['later!', 'can\'t deal!', 'I\'m out!', 'bye!'],
    chase: ['catch me!', 'got you!', 'run!', 'wheee!']
  };
  var CLICK1 = ['hey!', "what's up?", 'yo!', 'sup?', 'hola!'];
  var CLICK2 = ['stop poking!', 'again?!', 'ouch!', 'hey!', 'not again!'];
  var GOODBYE = ['Bye!', 'See ya!', 'Later!', 'Ciao!', 'Adios!'];
  var LS_KEY = 'stickmen_cfg_v5';
  /* --- Item 17: calmer swing + synchronized/funny login entry --- */
  var REDUCE_MOTION = false;
  try { REDUCE_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
  var AUTH_STORAGE_FOUND = false, LOGGED_IN_NAME = '';
  try {
    for (var _sk = 0; _sk < localStorage.length; _sk++) {
      var _keyName = localStorage.key(_sk);
      if (_keyName && /^sb-.*-auth-token$/.test(_keyName)) {
        var _rawTok = localStorage.getItem(_keyName);
        if (_rawTok && _rawTok.length > 20 && _rawTok !== 'null') {
          AUTH_STORAGE_FOUND = true;
          try {
            var _parsed = JSON.parse(_rawTok);
            var _u = (_parsed && (_parsed.user || (_parsed.currentSession && _parsed.currentSession.user))) || null;
            if (_u) {
              var _md = _u.user_metadata || {};
              LOGGED_IN_NAME = String(_md.first_name || _md.name || _md.full_name || _md.first || '').split(' ')[0] || '';
            }
          } catch (e) {}
          break;
        }
      }
    }
  } catch (e) {}
  var swingWelcomePending = AUTH_STORAGE_FOUND;

  var canvas = null, ctx = null;
  var stickmen = [];
  var raf = null;
  var tickCount = 0;
  var cfg = { count: 2, colors: DEFAULT_COLORS.slice(), size: 2, swingHidden: false, clothesOn: true };
  var drag = null;
  var mouse = { x: -1000, y: -1000 };
  var suppressed = false;
  var started = false;
  var exiting = false;

  var SIZE_SCALE = { 1: 0.7, 2: 1.0, 3: 1.3, 4: 1.6 };

  function loadCfg() {
    try {
      var c = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
      if (c) {
        if (typeof c.count === 'number') cfg.count = c.count;
        /* two grounded stickmen on every device, plus the separate swinging one */
        cfg.count = 2;
        if (Array.isArray(c.colors) && c.colors.length) cfg.colors = c.colors;
        if (typeof c.size === 'number') cfg.size = c.size;
        if (typeof c.swingHidden === 'boolean') cfg.swingHidden = c.swingHidden;
        if (typeof c.clothesOn === 'boolean') cfg.clothesOn = c.clothesOn;
      }
    } catch (e) {}
    /* ensure the permanent defaults (including the game-logo cyan) stay */
    var customs = cfg.colors.filter(function (col) { return DEFAULT_COLORS.indexOf(col) === -1; });
    cfg.colors = DEFAULT_COLORS.slice().concat(customs).slice(0, 12);
  }
  function saveCfg() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(cfg)); } catch (e) {}
  }

  function pickChangingColors() {
    var pool = (cfg.colors && cfg.colors.length ? cfg.colors : DEFAULT_COLORS).filter(function (c) { return c !== LOGO_COLOR; });
    if (pool.length < 2) pool = CHANGE_COLORS.slice();
    var a = pool[Math.floor(Math.random() * pool.length)];
    var b = pool[Math.floor(Math.random() * pool.length)];
    while (b === a && pool.length > 1) b = pool[Math.floor(Math.random() * pool.length)];
    return [a, b];
  }
  function recolorForGame() {
    if (!stickmen.length) return;
    var pair = pickChangingColors();
    stickmen.forEach(function (s, i) {
      if (!s.permanent && i < 2) s.color = i === 0 ? DEFAULT_COLORS[0] : pair[i];
    });
  }
  var pendingRecolor = false;

  function makeStickman(i, entryType) {
    /* index 2 is always the permanent game-logo stickman */
    var permanent = i === 2;
    var col = permanent ? LOGO_COLOR : pickChangingColors()[i % 2];
    return {
      x: 80 + i * 60,
      y: -60,
      vx: (Math.random() - 0.5) * 2,
      vy: 0,
      color: col,
      permanent: permanent,
      _index: i,
      outfit: OUTFITS[Math.floor(Math.random() * OUTFITS.length)],
      state: 'happy',
      stateTimer: 60 + Math.random() * 120,
      bubble: null,
      bubbleTimer: 0,
      target: null,
      dragging: false,
      onGround: false,
      dead: false,
      clicks: 0,
      _downX: 0, _downY: 0, _downT: 0, _moved: false,
      legPhase: Math.random() * Math.PI * 2,
      armPhase: Math.random() * Math.PI * 2,
      scale: 0.9 + Math.random() * 0.2,
      homeX: 80 + i * 60,
      entry: { type: entryType || ENTRY_TYPES[Math.floor(Math.random() * ENTRY_TYPES.length)], t: 0, done: false },
      exiting: false,
      exitT: 0,
      exitMsg: null,
      prop: null,
      partner: null,
      rpsMove: null,
      rpsUntil: 0
    };
  }

  function resize() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  /* sit above the bottom controls so the scroll dock and chat button
     never sit on top of a stickman */
  function groundLine() {
    return window.innerHeight - (window.innerWidth < 640 ? 56 : 48);
  }

  function cardTargets() {
    var cards = document.querySelectorAll('#grid .card');
    var out = [];
    Array.prototype.forEach.call(cards, function (c) {
      var r = c.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) out.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height });
    });
    return out;
  }

  function initStickmen() {
    stickmen = [];
    for (var i = 0; i < cfg.count; i++) stickmen.push(makeStickman(i));
    recolorForGame();
    if (pendingRecolor) { recolorForGame(); pendingRecolor = false; }
  }

  function setState(s, state) {
    s.state = state;
    /* a nap on the floor lasts at least ten seconds (600+ frames) */
    s.stateTimer = state === 'sleep' ? 620 + Math.floor(Math.random() * 260)
      : state === 'scratchhead' ? 220 + Math.floor(Math.random() * 160)
      : 60 + Math.random() * 120;
    if (Math.random() < 0.6) {
      var opts = BUBBLES[state] || ['...'];
      s.bubble = opts[Math.floor(Math.random() * opts.length)];
      s.bubbleTimer = 90;
    }
  }

  function nearestOther(s) {
    var best = null, bd = Infinity;
    for (var i = 0; i < stickmen.length; i++) {
      var o = stickmen[i];
      if (o === s || o.dead || o.exiting) continue;
      var d = Math.abs(o.x - s.x) + Math.abs(o.y - s.y);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  /* ---------- clothes ---------- */
  var activeOutfit = null;

  /* head-only accessories now: cap and/or glasses, nothing on the body */
  function drawOutfit(outfit, pose) {
    if (!cfg.clothesOn || !outfit) return;
    ctx.save();
    if (outfit.hat === 'cap') {
      ctx.fillStyle = '#6c5ce7';
      ctx.beginPath(); ctx.arc(0, -40, 9.6, Math.PI, 0); ctx.fill();
      ctx.fillRect(1, -42, 10, 2.6);
    }
    if (outfit.shades && pose !== 'sleep' && pose !== 'dead') {
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.ellipse(-3, -40, 3.2, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(3, -40, 3.2, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-0.6, -41, 1.2, 1.4);
    }
    ctx.restore();
  }

  /* ---------- entry animation drawing ---------- */
  /* Draws a full stickman body at origin with given pose. Props drawn by caller. */
  function drawBody(col, pose, sizeScale, phase) {
    phase = phase || 0;
    ctx.save();
    ctx.scale(sizeScale, sizeScale);
    /* head */
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(0, -38, 9, 0, Math.PI * 2); ctx.fill();
    /* eyes */
    if (pose === 'sleep') {
      ctx.strokeStyle = '#000'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-5, -40); ctx.lineTo(-1, -40); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1, -40); ctx.lineTo(5, -40); ctx.stroke();
    } else if (pose === 'shocked' || pose === 'shock' || pose === 'peek') {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-3, -40, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(3, -40, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(-3, -40, 1.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(3, -40, 1.3, 0, Math.PI * 2); ctx.fill();
    } else if (pose === 'dead' || pose === 'dizzy') {
      ctx.strokeStyle = '#000'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-5, -42); ctx.lineTo(-1, -38); ctx.moveTo(-1, -42); ctx.lineTo(-5, -38); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1, -42); ctx.lineTo(5, -38); ctx.moveTo(5, -42); ctx.lineTo(1, -38); ctx.stroke();
      if (pose === 'dizzy') {
        /* spinning stars above the head */
        ctx.fillStyle = '#ffd700';
        for (var st = 0; st < 3; st++) {
          var aa = phase * 8 + st * (Math.PI * 2 / 3);
          ctx.beginPath();
          ctx.arc(Math.cos(aa) * 13, -53 + Math.sin(aa) * 4, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-3, -40, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(3, -40, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(-3, -40, 1.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(3, -40, 1.1, 0, Math.PI * 2); ctx.fill();
    }
    /* mouth */
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    ctx.beginPath();
    if (pose === 'happy' || pose === 'laugh' || pose === 'wave' || pose === 'cheer') { ctx.arc(0, -35, 4, 0.2, Math.PI - 0.2); }
    else if (pose === 'sad' || pose === 'dead') { ctx.arc(0, -30, 4, Math.PI + 0.2, Math.PI * 2 - 0.2); }
    else if (pose === 'dizzy') { ctx.moveTo(-4, -32); ctx.quadraticCurveTo(-2, -28, 0, -32); ctx.quadraticCurveTo(2, -28, 4, -32); }
    else if (pose === 'panic') { ctx.arc(0, -31, 2.4, 0, Math.PI * 2); }
    else if (pose === 'angry') { ctx.moveTo(-4, -33); ctx.lineTo(4, -33); }
    else if (pose === 'sleep') { ctx.arc(0, -33, 1.6, 0, Math.PI * 2); }
    else if (pose === 'shocked' || pose === 'shock') { ctx.arc(0, -32, 3, 0, Math.PI * 2); }
    else if (pose === 'cough') { ctx.moveTo(-3, -33); ctx.lineTo(3, -31); }
    else { ctx.moveTo(-3, -33); ctx.lineTo(3, -33); }
    ctx.stroke();

    /* body */
    ctx.strokeStyle = col; ctx.lineWidth = 2.6;
    if (pose === 'pushups') {
      ctx.beginPath(); ctx.moveTo(-14, -18); ctx.lineTo(14, -14); ctx.stroke();
    } else if (pose === 'fall' || pose === 'tumble') {
      ctx.beginPath(); ctx.moveTo(-12, -29); ctx.lineTo(12, -8); ctx.stroke();
    } else if (pose === 'sit') {
      ctx.beginPath(); ctx.moveTo(0, -29); ctx.lineTo(0, -12); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(0, -29); ctx.lineTo(0, -8); ctx.stroke();
    }

    /* arms */
    if (pose === 'pushups') {
      var pu = Math.sin(phase * 9) * 3;
      ctx.beginPath(); ctx.moveTo(-10, -17); ctx.lineTo(-10, 8 + pu); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -15); ctx.lineTo(10, 8 - pu); ctx.stroke();
    } else if (pose === 'chase') {
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(-15, -19); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(15, -19); ctx.stroke();
    } else if (pose === 'climb') {
      /* alternating reach makes the climb read as actual movement */
      var cs = Math.sin(phase * 14);
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(-14, -34 + cs * 5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(14, -34 - cs * 5); ctx.stroke();
    } else if (pose === 'wave') {
      var wv = Math.sin(phase * 10) * 7;
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(-13, -18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(13, -41 + wv); ctx.stroke();
    } else if (pose === 'cheer') {
      var ch = Math.sin(phase * 8) * 3;
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(-14, -39 + ch); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(14, -39 - ch); ctx.stroke();
    } else if (pose === 'panic' || pose === 'dizzy') {
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(-15, -31); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(15, -31); ctx.stroke();
    } else if (pose === 'sit') {
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-11, -6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(11, -6); ctx.stroke();
    } else if (pose === 'rubhead') {
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(-6, -36); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(12, -18); ctx.stroke();
    } else if (pose === 'scratchhead') {
      var sw = Math.sin(phase * 12) * 2;
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(-4 + sw, -38); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(12, -18); ctx.stroke();
    } else if (pose === 'shocked' || pose === 'shock' || pose === 'peek') {
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(-14, -20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(14, -20); ctx.stroke();
    } else if (pose === 'fall' || pose === 'tumble') {
      ctx.beginPath(); ctx.moveTo(-12, -22); ctx.lineTo(-20, -30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, -22); ctx.lineTo(-4, -12); ctx.stroke();
    } else if (pose === 'cough') {
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-8, -14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(8, -14); ctx.stroke();
    } else {
      var as = Math.sin(phase * 4) * 0.6;
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-12, -16 + as * 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(12, -16 - as * 8); ctx.stroke();
    }

    /* legs */
    if (pose === 'pushups') {
      ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(24, 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(22, 10); ctx.stroke();
    } else if (pose === 'chase') {
      var chp = Math.sin(phase * 14) * 8;
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-12 + chp, 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(12 - chp, 12); ctx.stroke();
    } else if (pose === 'sit' || pose === 'sleep') {
      /* sitting on the floor: legs stretched forward along the ground */
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-13, 6); ctx.lineTo(-21, 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(13, 6); ctx.lineTo(21, 8); ctx.stroke();
    } else if (pose === 'fall' || pose === 'tumble') {
      ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(-22, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(-4, 4); ctx.stroke();
    } else if (pose === 'climb') {
      var ls2 = Math.sin(phase * 14);
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-10 + ls2 * 4, 4); ctx.lineTo(-6 + ls2 * 4, 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(10 - ls2 * 4, 4); ctx.lineTo(6 - ls2 * 4, 14); ctx.stroke();
    } else if (pose === 'dizzy' || pose === 'panic' || pose === 'cheer' || pose === 'wave') {
      var wob = Math.sin(phase * 9) * 3;
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-9 + wob, 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(9 + wob, 12); ctx.stroke();
    } else {
      var ls = Math.sin(phase * 4) * 0.8;
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-8 + ls * 6, 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(8 - ls * 6, 12); ctx.stroke();
    }
    drawOutfit(activeOutfit, pose);
    ctx.restore();
  }

  function drawEntry(s, sizeScale) {
    var e = s.entry;
    if (!e) return false;
    var t = e.t;
    var col = s.color;
    activeOutfit = cfg.clothesOn ? s.outfit : null;
    var groundY = groundLine();
    var topY = -50;
    var sy = groundY; /* stickman y (canvas px) */
    ctx.save();

    /* helper: draw props at pixel scale (unscaled) */
    function prop(fn) { ctx.save(); var inv = 1 / (s.scale * sizeScale); ctx.scale(inv, inv); fn(); ctx.restore(); }

    if (e.type === 'rope') {
      /* rope drops, stickman climbs, signals, rope retracts */
      var ropeTop = -120;
      var ropeBot;
      if (t < 0.25) {
        ropeBot = topY + (groundY - topY) * (t / 0.25) * 0.3;
      } else if (t < 0.7) {
        ropeBot = groundY;
      } else {
        ropeBot = groundY - (groundY - topY) * ((t - 0.7) / 0.3);
      }
      sy = (t < 0.25) ? (topY + (groundY - topY) * (t / 0.25) * 0.3) : (t < 0.7 ? groundY : groundY);
      /* stickman climbs: y descends 0.25-0.7 */
      if (t >= 0.25 && t < 0.7) {
        var pt = (t - 0.25) / 0.45;
        sy = topY + (groundY - topY) * pt;
      }
      prop(function () {
        ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(s.x, ropeTop); ctx.lineTo(s.x, Math.max(ropeTop, ropeBot)); ctx.stroke();
      });
      ctx.translate(s.x, sy);
      var pose = (t >= 0.7 && t < 0.85) ? 'wave' : 'climb';
      drawBody(col, pose, s.scale * sizeScale, t);
      if (t >= 0.25 && t < 0.6 && s.bubbleTimer <= 0) { s.bubble = 'huff...'; s.bubbleTimer = 45; }
      if (t >= 0.7 && t < 0.85) {
        if (s.bubbleTimer <= 0) { s.bubble = 'ta-da!'; s.bubbleTimer = 45; }
      }
    } else if (e.type === 'ladder') {
      var ladderX = s.x;
      /* ladder drops 0-0.2, climb 0.2-0.6, nod 0.6-0.75, climb up 0.75-1 */
      var ly;
      if (t < 0.2) { ly = topY; }
      else if (t < 0.6) { var pt = (t - 0.2) / 0.4; ly = topY + (groundY - topY) * pt; }
      else if (t < 0.75) { ly = groundY; }
      else { var pt2 = (t - 0.75) / 0.25; ly = groundY - (groundY - topY) * pt2; }
      sy = ly;
      prop(function () {
        ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 2;
        var lx = s.x;
        var top = topY, bot = groundY;
        ctx.beginPath(); ctx.moveTo(lx - 8, top); ctx.lineTo(lx - 8, bot); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(lx + 8, top); ctx.lineTo(lx + 8, bot); ctx.stroke();
        for (var i = 0; i < 7; i++) {
          var ry = top + (bot - top) * (i / 6);
          ctx.beginPath(); ctx.moveTo(lx - 8, ry); ctx.lineTo(lx + 8, ry); ctx.stroke();
        }
      });
      ctx.translate(s.x, sy);
      var lpose = (t >= 0.6 && t < 0.75) ? 'wave' : 'climb';
      drawBody(col, lpose, s.scale * sizeScale, t);
      if (t >= 0.6 && t < 0.75 && s.bubbleTimer <= 0) { s.bubble = 'hi hi!'; s.bubbleTimer = 40; }
    } else if (e.type === 'heli') {
      /* helicopter lowers 0-0.7, lands, flies off right 0.7-1 */
      var hy;
      if (t < 0.7) { hy = topY + (groundY - topY) * (t / 0.7); }
      else { hy = groundY; }
      sy = hy;
      var hx = (t >= 0.7) ? s.x + (t - 0.7) / 0.3 * 200 : s.x;
      var heliY = hy - 22;
      var heliX = (t >= 0.7) ? hx : s.x;
      prop(function () {
        ctx.fillStyle = '#888'; ctx.beginPath(); ctx.arc(heliX, heliY, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#666'; ctx.lineWidth = 1;
        var spin = t * 20;
        ctx.save(); ctx.translate(heliX, heliY); ctx.rotate(spin);
        ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.stroke();
        ctx.restore();
        /* string */
        ctx.strokeStyle = '#999'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(heliX, heliY + 6); ctx.lineTo(hx, hy - 10); ctx.stroke();
      });
      ctx.translate(hx, sy);
      drawBody(col, (t >= 0.7) ? 'wave' : 'panic', s.scale * sizeScale, t);
      if (t < 0.7 && s.bubbleTimer <= 0) { s.bubble = 'wheee!'; s.bubbleTimer = 45; }
      if (t >= 0.7 && s.bubbleTimer <= 0) { s.bubble = 'see ya!'; s.bubbleTimer = 40; }
      if (t >= 0.85) { ctx.globalAlpha = 1 - (t - 0.85) * 6.67; }
    } else if (e.type === 'swing') {
      /* swing drops 0-0.25, lowers 0.25-0.7, disembark 0.7-0.85, swing retracts 0.85-1 */
      var swingY;
      if (t < 0.25) { swingY = topY; }
      else if (t < 0.7) { var pt = (t - 0.25) / 0.45; swingY = topY + (groundY - topY) * pt; }
      else { swingY = groundY; }
      sy = (t < 0.7) ? swingY : groundY;
      var seatY = swingY + 4;
      prop(function () {
        ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 2;
        var top = topY;
        ctx.beginPath(); ctx.moveTo(s.x - 10, top); ctx.lineTo(s.x - 10, seatY); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(s.x + 10, top); ctx.lineTo(s.x + 10, seatY); ctx.stroke();
        ctx.fillStyle = '#8b5a2b'; ctx.fillRect(s.x - 12, seatY - 3, 24, 6);
      });
      ctx.translate(s.x, sy);
      var spose = (t < 0.7) ? 'sit' : 'cheer';
      if (t < 0.7) ctx.rotate(Math.sin(t * 11) * 0.24);
      drawBody(col, spose, s.scale * sizeScale, t);
      if (t >= 0.3 && t < 0.6 && s.bubbleTimer <= 0) { s.bubble = 'wahoo!'; s.bubbleTimer = 45; }
    } else if (e.type === 'failrope') {
      /* rope 0-0.3 climb, snap 0.3-0.45 fall, rub 0.45-0.7, fix 0.7-1 */
      var fy;
      if (t < 0.3) { fy = topY + (groundY - topY) * (t / 0.3); }
      else if (t < 0.45) { fy = groundY; }
      else { fy = groundY; }
      sy = fy;
      if (t < 0.3) {
        prop(function () {
          ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(s.x, topY); ctx.lineTo(s.x, fy); ctx.stroke();
        });
      } else if (t < 0.45) {
        /* snapped rope dangling */
        prop(function () {
          ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(s.x, topY); ctx.lineTo(s.x, topY + 40); ctx.stroke();
        });
      }
      ctx.translate(s.x, sy);
      var fpose = (t < 0.3) ? 'climb' : (t < 0.45) ? 'fall' : (t < 0.7) ? 'dizzy' : 'rubhead';
      if (t >= 0.3 && t < 0.45) ctx.rotate(t * 30);
      drawBody(col, fpose, s.scale * sizeScale, t);
      if (t >= 0.3 && t < 0.45 && s.bubbleTimer <= 0) { s.bubble = 'SNAP!'; s.bubbleTimer = 35; }
      if (t >= 0.45 && t < 0.7 && s.bubbleTimer <= 0) { s.bubble = 'ouch!'; s.bubbleTimer = 40; }
    } else if (e.type === 'parachute') {
      /* descend 0-0.7, snag 0.7-0.8, thud 0.8-0.9, scratch 0.9-1 */
      var py;
      if (t < 0.7) { py = topY + (groundY - topY) * (t / 0.7); }
      else { py = groundY; }
      sy = py;
      var snag = (t >= 0.7 && t < 0.8);
      var chuteY = py - 30 - (snag ? 10 : 0);
      prop(function () {
        ctx.fillStyle = snag ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.85)';
        ctx.beginPath(); ctx.arc(s.x, chuteY, 22, Math.PI, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ccc'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(s.x - 22, chuteY); ctx.lineTo(s.x, py - 10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(s.x + 22, chuteY); ctx.lineTo(s.x, py - 10); ctx.stroke();
      });
      ctx.translate(s.x, sy);
      var ppose = (t < 0.6) ? 'cheer' : (t < 0.8) ? 'shocked' : (t < 0.9) ? 'fall' : 'dizzy';
      drawBody(col, ppose, s.scale * sizeScale, t);
      if (t >= 0.1 && t < 0.4 && s.bubbleTimer <= 0) { s.bubble = 'yay!'; s.bubbleTimer = 40; }
      if (t >= 0.8 && t < 0.9 && s.bubbleTimer <= 0) { s.bubble = 'thud!'; s.bubbleTimer = 30; }
    } else if (e.type === 'bungee') {
      /* bungee: drop with bounce, 2-3 bounces */
      var by2 = topY + (groundY - topY) * Math.min(1, t * 1.4);
      var bounce = Math.sin(t * Math.PI * 5) * 40 * (1 - t);
      by2 = Math.min(groundY, by2 + bounce * (t > 0.3 ? 0.5 : 1));
      if (t > 0.85) by2 = groundY;
      sy = by2;
      prop(function () {
        ctx.strokeStyle = '#ff4d7d'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(s.x, topY); ctx.lineTo(s.x, by2); ctx.stroke();
      });
      ctx.translate(s.x, sy);
      drawBody(col, (Math.abs(bounce) > 5) ? 'panic' : 'wave', s.scale * sizeScale, t);
      if (t < 0.8 && s.bubbleTimer <= 0) { s.bubble = 'wheee!'; s.bubbleTimer = 35; }
    } else if (e.type === 'slipslide') {
      /* ramp 0-1, slide then slip midway, tumble */
      var rampTop = topY, rampBot = groundY;
      prop(function () {
        ctx.fillStyle = '#8b5a2b';
        ctx.beginPath();
        ctx.moveTo(s.x - 80, rampTop + 20);
        ctx.lineTo(s.x + 80, rampBot);
        ctx.lineTo(s.x + 80, rampBot + 8);
        ctx.lineTo(s.x - 80, rampTop + 28);
        ctx.closePath();
        ctx.fill();
      });
      var sx;
      if (t < 0.4) {
        sx = s.x - 60 + 120 * (t / 0.4);
        sy = rampTop + 20 + (rampBot - rampTop - 20) * (t / 0.4);
      } else if (t < 0.6) {
        sx = s.x + (t - 0.4) / 0.2 * 20;
        sy = rampTop + 20 + (rampBot - rampTop - 20) * (0.4 + (t - 0.4) / 0.2 * 0.3);
      } else {
        var pt = (t - 0.6) / 0.4;
        sx = s.x + 20 + 40 * pt;
        sy = rampTop + 20 + (rampBot - rampTop - 20) * (0.7 + pt * 0.3);
      }
      ctx.translate(sx, sy);
      var sslpose = (t < 0.4) ? 'stand' : (t < 0.6) ? 'panic' : 'tumble';
      if (t >= 0.6) ctx.rotate((t - 0.6) * 18);
      drawBody(col, sslpose, s.scale * sizeScale, t);
      if (t >= 0.4 && t < 0.6 && s.bubbleTimer <= 0) { s.bubble = 'whoa!'; s.bubbleTimer = 30; }
      if (t >= 0.65 && s.bubbleTimer <= 0) { s.bubble = 'boom!'; s.bubbleTimer = 30; }
    } else if (e.type === 'smoke') {
      /* smoke puff 0-0.3, emerge 0.3-1 coughing */
      sy = groundY;
      prop(function () {
        var alpha = (t < 0.3) ? 0.7 : Math.max(0, 0.7 - (t - 0.3) * 1.0);
        ctx.fillStyle = 'rgba(200,200,200,' + alpha + ')';
        ctx.beginPath(); ctx.arc(s.x, groundY - 20, 28, 0, Math.PI * 2); ctx.fill();
        if (t < 0.3) {
          ctx.fillStyle = 'rgba(255,255,255,.5)';
          ctx.beginPath(); ctx.arc(s.x - 8, groundY - 30, 12, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(s.x + 10, groundY - 25, 10, 0, Math.PI * 2); ctx.fill();
        }
      });
      if (t < 0.3 && s.bubbleTimer <= 0) { s.bubble = 'poof!'; s.bubbleTimer = 30; }
      if (t >= 0.3) {
        ctx.translate(s.x, groundY);
        drawBody(col, (t < 0.5) ? 'cough' : 'shocked', s.scale * sizeScale, t);
        if (t >= 0.5 && s.bubbleTimer <= 0) { s.bubble = 'cough cough'; s.bubbleTimer = 40; }
      }
    } else if (e.type === 'jetpack') {
      /* rockets down 0-0.7, lands off-balance 0.7-0.85, soot 0.85-1 */
      var jy;
      if (t < 0.7) { jy = topY + (groundY - topY) * (t / 0.7); }
      else { jy = groundY; }
      sy = jy;
      prop(function () {
        ctx.fillStyle = '#ff6b35';
        ctx.beginPath(); ctx.arc(s.x, jy + 14, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,100,0,.6)';
        ctx.beginPath(); ctx.arc(s.x, jy + 20, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(120,120,120,.5)';
        ctx.beginPath(); ctx.arc(s.x - 6, jy + 26, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s.x + 5, jy + 28, 3, 0, Math.PI * 2); ctx.fill();
      });
      ctx.translate(s.x, sy);
      var jpose = (t < 0.7) ? 'panic' : (t < 0.85) ? 'dizzy' : 'cough';
      drawBody(col, jpose, s.scale * sizeScale, t);
      if (t < 0.7 && s.bubbleTimer <= 0) { s.bubble = 'vroom!'; s.bubbleTimer = 40; }
      if (t >= 0.85 && s.bubbleTimer <= 0) { s.bubble = 'hot!'; s.bubbleTimer = 40; }
    } else if (e.type === 'peekpop') {
      /* peek 0-0.4, check 0.4-0.6, hop in 0.6-1 */
      sy = groundY;
      var peekX = s.x - 60;
      prop(function () {
        /* edge/card */
        ctx.fillStyle = '#7a8cff';
        ctx.fillRect(peekX - 6, groundY - 60, 12, 60);
      });
      if (t < 0.4) {
        ctx.translate(peekX, groundY);
        /* only head peeking */
        ctx.save(); ctx.scale(s.scale * sizeScale, s.scale * sizeScale);
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -38, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-3, -40, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(3, -40, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(-3, -40, 1.1, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(3, -40, 1.1, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (t < 0.6) {
        ctx.translate(peekX, groundY);
        drawBody(col, 'shocked', s.scale * sizeScale, t);
        if (s.bubbleTimer <= 0) { s.bubble = 'clear?'; s.bubbleTimer = 40; }
      } else {
        var hop = 1 - (t - 0.6) / 0.4;
        var hx2 = peekX + (s.x - peekX) * ((t - 0.6) / 0.4);
        var hy2 = groundY - Math.sin((t - 0.6) / 0.4 * Math.PI) * 40;
        sy = hy2;
        ctx.translate(hx2, hy2);
        drawBody(col, 'cheer', s.scale * sizeScale, t);
        if (s.bubbleTimer <= 0) { s.bubble = 'hi!'; s.bubbleTimer = 45; }
      }
    }

    s.y = sy;
    ctx.restore();
    return true;
  }

  function step() {
    var targets = cardTargets();
    var topBarH = 60;
    var groundY = groundLine();
    tickCount++;

    /* playful encounters: a light spar, mock sword fight, chase or a quick
       game of rock-paper-scissors whenever two of them pass each other */
    for (var ai = 0; ai < stickmen.length; ai++) {
      for (var bi = ai + 1; bi < stickmen.length; bi++) {
        var a = stickmen[ai], b = stickmen[bi];
        if (a.dead || b.dead || a.exiting || b.exiting || a.dragging || b.dragging) continue;
        if (a.entry || b.entry) continue;
        if (Math.abs(a.x - b.x) > 42) continue;
        if (a.state === 'rps' || b.state === 'rps' || a.state === 'spar' || b.state === 'spar') continue;
        if (Math.random() > 0.006) continue;
        var roll = Math.random();
        if (roll < 0.34) {
          setState(a, 'spar'); setState(b, 'spar');
          a.partner = b; b.partner = a;
        } else if (roll < 0.62) {
          setState(a, 'chase'); setState(b, 'chase');
          a.partner = b; b.partner = a;
        } else {
          a.state = b.state = 'rps';
          a.rpsMove = RPS_MOVES[Math.floor(Math.random() * 3)];
          b.rpsMove = RPS_MOVES[Math.floor(Math.random() * 3)];
          a.bubble = a.rpsMove; b.bubble = b.rpsMove;
          a.bubbleTimer = b.bubbleTimer = 150;
          a.rpsUntil = b.rpsUntil = tickCount + 105;
          a.partner = b; b.partner = a;
        }
      }
    }

    stickmen.forEach(function (s) {
      if (s.dragging) {
        s.x = mouse.x; s.y = mouse.y;
        s.vx = 0; s.vy = 0;
        s.legPhase += 0.05;
        return;
      }
      if (s.dead) {
        s.vy += 0.5;
        s.y += s.vy;
        if (s.y >= groundY) { s.y = groundY; s.vy = 0; }
        if (s.bubbleTimer > 0) s.bubbleTimer--;
        return;
      }

      /* exiting animation - the stickman physically walks / swings / flies
         off past the screen edge and only disappears once fully outside */
      if (s.exiting) {
        s.exitT = Math.min(1, s.exitT + 0.012);
        var dir = s.exitDir || 1;
        if (s.exitMsg === 'heli') {
          s.y -= 3.2;                      /* lifted away by the helicopter */
          s.x += dir * 3;
        } else if (s.exitMsg === 'swing') {
          /* a couple of swings, then let go and fly off to the side */
          s.x += dir * (s.exitT < 0.45 ? 2 : 7);
          s.y -= s.exitT < 0.45 ? 0 : 1.2;
        } else {
          s.x += dir * 5.5;                /* casual walk off screen */
        }
        s.armPhase += 0.22;
        s.legPhase += 0.24;
        var outside = s.x < -70 || s.x > window.innerWidth + 70 || s.y < -120;
        if (outside) {
          s.dead = true;
          s.state = 'dead';
          s.vy = 0;
          s.vx = 0;
        }
        if (s.bubbleTimer > 0) s.bubbleTimer--;
        return;
      }

      /* entry animation */
      if (s.entry && !s.entry.done) {
        s.entry.t += 0.010;   /* slower, more readable descents */
        if (s.entry.t >= 1) { s.entry.done = true; s.entry = null; s.onGround = true; s.y = groundY; s.state = 'happy'; s.stateTimer = 60; }
        if (s.bubbleTimer > 0) s.bubbleTimer--;
        return;
      }

      s.stateTimer--;
      if (s.stateTimer <= 0) {
        var ns;
        if (s._index === 0) {
          var redIdle = IDLE_STATES.filter(function (state) { return state !== 'jump' && state !== 'scratchhead'; });
          ns = Math.random() < 0.35
            ? 'scratchhead'
            : redIdle[Math.floor(Math.random() * redIdle.length)];
        } else ns = IDLE_STATES[Math.floor(Math.random() * IDLE_STATES.length)];
        setState(s, ns);
      }
      if (s.bubbleTimer > 0) s.bubbleTimer--;

      /* rock-paper-scissors settles after a beat */
      if (s.state === 'rps' && tickCount >= s.rpsUntil) {
        var other = s.partner;
        if (other && other.state === 'rps') {
          var beats = { '✊': '✌️', '✋': '✊', '✌️': '✋' };
          var iWin = beats[s.rpsMove] === other.rpsMove;
          setState(s, iWin ? 'happy' : 'sad');
          setState(other, iWin ? 'sad' : 'happy');
          s.bubble = iWin ? 'won! 🎉' : 'lost...'; other.bubble = iWin ? 'lost...' : 'won! 🎉';
          s.bubbleTimer = other.bubbleTimer = 110;
          if (iWin) { s.vy = -9; s.onGround = false; }
        } else {
          setState(s, 'happy');
        }
        s.partner = null;
      }

      /* chase the partner across the base */
      if (s.state === 'chase' && s.partner) {
        s.vx = (s.partner.x > s.x ? 1 : -1) * 3.2;
        s.armPhase += 0.2;
      }
      /* frustrated run-off: leave the screen and pop back in elsewhere */
      if (s.state === 'runoff') {
        if (s.x < -60 || s.x > window.innerWidth + 60) {
          s.x = 60 + Math.random() * Math.max(100, window.innerWidth - 120);
          setState(s, 'happy');
          s.onGround = true; s.y = groundY;
        } else {
          s.vx = (s.vx || 2) * (s.vx >= 0 ? 1 : -1);
        }
      }

      var sp = 1.0;
      if (s.state === 'run') { s.vx = (Math.random() > 0.5 ? 1 : -1) * (1.5 + Math.random()) * sp; }
      else if (s.state === 'runoff') { s.vx = s.vx * 1.02; }
      else if (s.state === 'happy') { s.vx *= 0.9; s.vy = -3 * Math.sin(s.legPhase); }
      else if (s.state === 'jump') { if (s.onGround) { s.vy = -8 * sp; s.onGround = false; } s.vx *= 0.95; }
      else if (s.state === 'laugh') { s.vx *= 0.8; }
      else if (s.state === 'angry') { s.vx = (Math.random() > 0.5 ? 1 : -1) * 2.5 * sp; }
      else if (s.state === 'sad') { s.vx *= 0.92; }
      else if (s.state === 'sleep' || s.state === 'sit') { s.vx *= 0.8; }
      else if (s.state === 'cooperate') {
        var mate = nearestOther(s);
        if (mate) {
          var dx = mate.x - s.x;
          if (Math.abs(dx) > 46) { s.vx += (dx > 0 ? 0.28 : -0.28) * sp; s.vx = Math.max(-3, Math.min(3, s.vx)); }
          else { s.vx *= 0.8; if (Math.random() < 0.02) { s.bubble = (BUBBLES.cooperate)[Math.floor(Math.random() * BUBBLES.cooperate.length)]; s.bubbleTimer = 70; } }
        } else { s.vx *= 0.9; }
      }
      else if (s.state === 'lookup') { s.vx *= 0.85; }
      else if (s.state === 'lookdown') { s.vx *= 0.85; }
      else if (s.state === 'spar') {
        var mate2 = nearestOther(s);
        if (mate2) {
          var dx2 = mate2.x - s.x;
          if (Math.abs(dx2) > 50) { s.vx += (dx2 > 0 ? 0.35 : -0.35) * sp; s.vx = Math.max(-3, Math.min(3, s.vx)); }
          else { s.vx *= 0.8; if (Math.random() < 0.03) { s.bubble = (BUBBLES.spar)[Math.floor(Math.random() * BUBBLES.spar.length)]; s.bubbleTimer = 60; } }
        } else { s.vx *= 0.9; }
      }

      s.vy += 0.5;
      s.x += s.vx;
      s.y += s.vy;

      if (s.y >= groundY) { s.y = groundY; s.vy = 0; s.onGround = true; }
      if (s.y < topBarH) { s.y = topBarH; s.vy = Math.abs(s.vy) * 0.5; }
      if (s.x < -30) { s.x = -30; s.vx = Math.abs(s.vx) + 0.5; }
      if (s.x > window.innerWidth + 30) { s.x = window.innerWidth + 30; s.vx = -Math.abs(s.vx) - 0.5; }

      if (s.target && !s.dragging) {
        var tdx = s.target.x - s.x;
        if (Math.abs(tdx) < 5) { s.target = null; }
        else { s.vx += (tdx > 0 ? 0.3 : -0.3) * sp; s.vx = Math.max(-3, Math.min(3, s.vx)); }
      } else if (Math.random() < 0.005 && targets.length) {
        s.target = targets[Math.floor(Math.random() * targets.length)];
      }

      s.vx *= 0.96;
      s.legPhase += Math.abs(s.vx) * 0.15 + 0.05;
      s.armPhase += 0.1;
    });
  }

  function drawEyes(s) {
    if (s.state === 'sleep') {
      ctx.strokeStyle = '#000'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-5, -40); ctx.lineTo(-1, -40); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1, -40); ctx.lineTo(5, -40); ctx.stroke();
      return;
    }
    if (s.dead) {
      ctx.strokeStyle = '#000'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-5, -42); ctx.lineTo(-1, -38); ctx.moveTo(-1, -42); ctx.lineTo(-5, -38); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1, -42); ctx.lineTo(5, -38); ctx.moveTo(5, -42); ctx.lineTo(1, -38); ctx.stroke();
      return;
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-3, -40, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(3, -40, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(-3, -40, 1.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(3, -40, 1.1, 0, Math.PI * 2); ctx.fill();
  }

  function drawStickman(s) {
    var sizeScale = SIZE_SCALE[cfg.size] || 1.0;
    if (s.entry && !s.entry.done) {
      drawEntry(s, sizeScale);
      return;
    }
    ctx.save();
    ctx.translate(s.x, s.y);
    if (s.dead) { ctx.rotate(Math.PI / 2); }
    else if (s.state === 'sleep') { ctx.translate(0, 12); ctx.rotate(-Math.PI / 2); }
    ctx.scale(s.scale * sizeScale, s.scale * sizeScale);
    var col = s.color;

    if (s.exiting) {
      var et = s.exitT;
      /* no fade - they only vanish once they are really off the screen */
      if (s.exitMsg === 'heli') {
        ctx.fillStyle = '#888'; ctx.beginPath(); ctx.arc(0, -58, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#666'; ctx.lineWidth = 1;
        ctx.save(); ctx.translate(0, -58); ctx.rotate(s.exitT * 26);
        ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#999'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(0, -12); ctx.stroke();
      } else if (s.exitMsg === 'swing') {
        /* ropes from above, body swaying before it lets go and flies off */
        ctx.rotate(Math.sin(et * 12) * 0.3);
        ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-11, -220); ctx.lineTo(-11, -30); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(11, -220); ctx.lineTo(11, -30); ctx.stroke();
      } else {
        /* 'bye' - a cheerful little hop as it walks off */
        ctx.translate(0, -Math.abs(Math.sin(et * 16)) * 5);
      }
    }

    /* head */
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(0, -38, 9, 0, Math.PI * 2); ctx.fill();
    drawEyes(s);

    /* mouth by state */
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    ctx.beginPath();
    if (s.state === 'happy' || s.state === 'laugh') { ctx.arc(0, -35, 4, 0.2, Math.PI - 0.2); }
    else if (s.state === 'sad' || s.dead) { ctx.arc(0, -30, 4, Math.PI + 0.2, Math.PI * 2 - 0.2); }
    else if (s.state === 'angry') { ctx.moveTo(-4, -33); ctx.lineTo(4, -33); }
    else if (s.state === 'sleep') { ctx.arc(0, -33, 1.6, 0, Math.PI * 2); }
    else if (s.state === 'shock') { ctx.arc(0, -32, 3, 0, Math.PI * 2); }
    else { ctx.moveTo(-3, -33); ctx.lineTo(3, -33); }
    ctx.stroke();

    /* body */
    ctx.strokeStyle = col; ctx.lineWidth = 2.6;
    if (s.state === 'pushups') {
      ctx.beginPath(); ctx.moveTo(-14, -18); ctx.lineTo(14, -14); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(0, -29); ctx.lineTo(0, -8); ctx.stroke();
    }

    /* arms */
    var armSwing = Math.sin(s.armPhase) * 0.6;
    if (s.state === 'pushups') {
      var pu = Math.sin(s.armPhase * 2) * 3;
      ctx.beginPath(); ctx.moveTo(-10, -17); ctx.lineTo(-10, 8 + pu); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -15); ctx.lineTo(10, 8 - pu); ctx.stroke();
    } else if (s.state === 'chase') {
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-15, -18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(15, -18); ctx.stroke();
    } else if (s.state === 'sit' || s.state === 'sleep') {
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-11, -6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(11, -6); ctx.stroke();
    } else if (s.state === 'scratchhead') {
      /* one hand rests while the other slowly scratches the head */
      var sc = Math.sin(s.armPhase * 0.28);
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-12, -16 + armSwing * 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(3 + sc * 3, -42 + Math.abs(sc) * 1.5); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-12, -16 + armSwing * 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(12, -16 - armSwing * 8); ctx.stroke();
    }

    /* legs */
    var legSwing = Math.sin(s.legPhase) * 0.8;
    if (s.state === 'pushups') {
      ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(24, 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(22, 10); ctx.stroke();
    } else if (s.state === 'chase' || s.state === 'runoff') {
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-8 + legSwing * 9, 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(8 - legSwing * 9, 12); ctx.stroke();
    } else if (s.state === 'sit' || s.state === 'sleep') {
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-13, 6); ctx.lineTo(-21, 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(13, 6); ctx.lineTo(21, 8); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-8 + legSwing * 6, 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(8 - legSwing * 6, 12); ctx.stroke();
    }

    drawOutfit(s.outfit, s.state);
    ctx.restore();

    /* little heart when cooperating close to a mate */
    if (s.state === 'cooperate' && !s.dead) {
      var mate = nearestOther(s);
      if (mate && Math.abs(mate.x - s.x) < 60) {
        ctx.save();
        ctx.fillStyle = 'rgba(255,110,150,.9)';
        var hx = (s.x + mate.x) / 2, hy = s.y - 78;
        ctx.beginPath();
        ctx.moveTo(hx, hy + 4);
        ctx.bezierCurveTo(hx - 6, hy - 4, hx - 12, hy + 4, hx, hy + 12);
        ctx.bezierCurveTo(hx + 12, hy + 4, hx + 6, hy - 4, hx, hy + 4);
        ctx.fill();
        ctx.restore();
      }
    }

    /* spar swords */
    if (s.state === 'spar' && !s.dead) {
      var mateS = nearestOther(s);
      if (mateS && Math.abs(mateS.x - s.x) < 70) {
        ctx.save();
        ctx.strokeStyle = '#c0c0c0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(s.x, s.y - 24); ctx.lineTo((s.x + mateS.x) / 2, (s.y + mateS.y) / 2 - 30); ctx.stroke();
        ctx.restore();
      }
    }

    /* bubble */
    if (s.bubble && s.bubbleTimer > 0) {
      ctx.save();
      var small = window.innerWidth < 640;
      ctx.font = (small ? 'bold 11px' : 'bold 13px') + ' "Rajdhani", sans-serif';
      var txt = s.bubble;
      var bw = Math.min(ctx.measureText(txt).width + 16, window.innerWidth - 20);
      /* keep the bubble fully on screen - no squishing, no overlap at edges */
      var bx = Math.max(10, Math.min(window.innerWidth - bw - 10, s.x - bw / 2));
      var by = Math.max(8, Math.min(window.innerHeight - 40, s.y - 60));
      var anchor = Math.max(bx + 10, Math.min(bx + bw - 10, s.x));
      ctx.fillStyle = 'rgba(255,255,255,.94)';
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (ctx.roundRect) { ctx.roundRect(bx, by, bw, 22, 8); }
      else { ctx.rect(bx, by, bw, 22); }
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(anchor - 4, by + 22); ctx.lineTo(anchor, by + 28); ctx.lineTo(anchor + 4, by + 22);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = col;
      ctx.textAlign = 'center';
      ctx.fillText(txt, bx + bw / 2, by + 15);
      ctx.restore();
    }
  }

  function draw() {
    if (!canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    step();
    stickmen.forEach(drawStickman);
    raf = requestAnimationFrame(draw);
  }

  function handleClick(s) {
    if (s.dead || s.exiting) return;
    s.clicks++;
    if (s.clicks === 1) {
      s.bubble = CLICK1[Math.floor(Math.random() * CLICK1.length)];
      s.bubbleTimer = 80;
      setState(s, 'happy');
    } else if (s.clicks === 2) {
      s.bubble = CLICK2[Math.floor(Math.random() * CLICK2.length)];
      s.bubbleTimer = 80;
      setState(s, 'angry');
    } else if (s.clicks >= 3) {
      s.dead = true;
      s.state = 'dead';
      s.bubble = '...';
      s.bubbleTimer = 140;
      s.vx = 0; s.vy = 0;
    }
  }

  function mountCanvas() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.id = 'stickmenCanvas';
    canvas.style.cssText = 'position:fixed;inset:0;z-index:9997;pointer-events:none;';
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    initStickmen();
    draw();

    canvas.style.pointerEvents = 'none';
    document.addEventListener('mousedown', function (e) {
      var mx = e.clientX, my = e.clientY;
      for (var i = stickmen.length - 1; i >= 0; i--) {
        var s = stickmen[i];
        var dx = mx - s.x, dy = my - s.y;
        if (Math.sqrt(dx * dx + dy * dy) < 28 * s.scale * (SIZE_SCALE[cfg.size] || 1)) {
          drag = s; s.dragging = true;
          s._downX = mx; s._downY = my; s._downT = Date.now(); s._moved = false;
          canvas.style.cursor = 'grabbing';
          e.preventDefault();
          break;
        }
      }
    });
    window.addEventListener('mousemove', function (e) {
      mouse.x = e.clientX; mouse.y = e.clientY;
      if (drag) {
        if (Math.abs(e.clientX - drag._downX) > 6 || Math.abs(e.clientY - drag._downY) > 6) drag._moved = true;
        drag.x = e.clientX; drag.y = e.clientY;
      }
    });
    window.addEventListener('mouseup', function () {
      if (drag) {
        var wasClick = !drag._moved && (Date.now() - drag._downT) < 350;
        drag.dragging = false;
        var s = drag; drag = null;
        canvas.style.cursor = 'grab';
        if (wasClick) handleClick(s);
      }
    });
  }

  function unmount() {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    canvas = null; ctx = null;
  }

  function suppress() {
    suppressed = true;
    unmount();
    if (swingEl && !cfg.swingHidden) topSwingExit(true);
  }
  function resume() {
    suppressed = false;
    if (cfg.count > 0 && !canvas) { mountCanvas(); initStickmen(); }
    if (swingEl && !cfg.swingHidden) topSwingExit(false);
  }

  /* sidebar controls */
  function mountControls() {
    var sideNav = document.querySelector('nav.side-nav') || document.querySelector('.side-nav');
    if (!sideNav || sideNav.querySelector('#stickmenControls')) return;
    var li = document.createElement('li');
    li.id = 'stickmenControls';
    li.innerHTML =
      '<div class="sm-ctrl">' +
        '<div class="sm-ctrl-title">Stickmen</div>' +
        '<div class="sm-ctrl-row">' +
          '<label>Count <input type="range" min="0" max="8" value="' + cfg.count + '" id="smCount"></label>' +
          '<span id="smCountVal">' + cfg.count + '</span>' +
        '</div>' +
        '<div class="sm-ctrl-row">' +
          '<label>Size <input type="range" min="1" max="4" value="' + cfg.size + '" id="smSize"></label>' +
          '<span id="smSizeVal">Level ' + cfg.size + '</span>' +
        '</div>' +
        '<div class="sm-ctrl-row sm-ctrl-colors">' +
          cfg.colors.map(function (c, i) {
            var isDef = i < DEFAULT_COLORS.length;
            return '<button class="sm-color' + (isDef ? ' sm-color--default' : '') + '" data-i="' + i + '" data-default="' + (isDef ? '1' : '0') + '" title="' + (isDef ? 'Permanent color' : 'Custom color (click to change)') + '" style="background:' + c + '"></button>';
          }).join('') +
          '<button class="sm-color sm-color--custom" id="smCustomColor" title="Custom color">+</button>' +
        '</div>' +
        '<div class="sm-palette" id="smPalette" style="display:none">' +
          '<input type="color" id="smColorPicker" value="' + (cfg.colors[0] || '#ff4d4d') + '">' +
          '<button type="button" class="sm-done" id="smColorDone">Done</button>' +
        '</div>' +
        '<button type="button" class="sm-toggle" id="smToggle">Hide Stickmen</button>' +
        '<button type="button" class="sm-toggle sm-toggle--swing" id="smSwingToggle">' + (cfg.swingHidden ? 'Show Swing' : 'Hide Swing') + '</button>' +
        '<button type="button" class="sm-toggle sm-toggle--clothes" id="smClothesToggle">' + (cfg.clothesOn ? 'Hide Clothes' : 'Show Clothes') + '</button>' +
        '<button type="button" class="sm-toggle sm-toggle--clothes" id="smClothesRandom">Change Clothes</button>' +
      '</div>';
    sideNav.appendChild(li);

    var countInp = document.getElementById('smCount');
    var countVal = document.getElementById('smCountVal');
    var sizeInp = document.getElementById('smSize');
    var sizeVal = document.getElementById('smSizeVal');
    var toggle = document.getElementById('smToggle');
    var customBtn = document.getElementById('smCustomColor');
    var colorPicker = document.getElementById('smColorPicker');

    function rebuild() {
      cfg.count = parseInt(countInp.value, 10);
      cfg.size = parseInt(sizeInp.value, 10);
      countVal.textContent = cfg.count;
      sizeVal.textContent = 'Level ' + cfg.size;
      saveCfg();
      if (cfg.count === 0 || suppressed) { unmount(); } else { if (!canvas) mountCanvas(); initStickmen(); }
    }
    countInp.addEventListener('input', rebuild);
    sizeInp.addEventListener('input', rebuild);

    li.querySelectorAll('.sm-color').forEach(function (btn) {
      if (btn.id === 'smCustomColor') return;
      var isDefault = btn.getAttribute('data-default') === '1';
      if (isDefault) { btn.style.cursor = 'default'; return; } /* permanent defaults: no change */
      btn.addEventListener('click', function () {
        var i = parseInt(btn.getAttribute('data-i'), 10);
        var idx = COLORS.indexOf(cfg.colors[i]) + 1;
        /* cycle through palette; never overwrite a default slot */
        if (i >= DEFAULT_COLORS.length) {
          cfg.colors[i] = COLORS[idx % COLORS.length];
          btn.style.background = cfg.colors[i];
          saveCfg();
          stickmen.forEach(function (s, k) { if (!s.permanent && k % cfg.colors.length === i) s.color = cfg.colors[i]; });
        }
      });
    });

    var palette = document.getElementById('smPalette');
    var doneBtn = document.getElementById('smColorDone');
    if (customBtn && palette) {
      customBtn.addEventListener('click', function () {
        palette.style.display = (palette.style.display === 'none' ? 'flex' : 'none');
      });
    }
    if (doneBtn && colorPicker) {
      doneBtn.addEventListener('click', function () {
        var newColor = colorPicker.value;
        /* add as custom (after permanent defaults), avoid duplicates, cap customs */
        if (DEFAULT_COLORS.indexOf(newColor) === -1 && cfg.colors.indexOf(newColor) === -1) {
          var customs = cfg.colors.slice(DEFAULT_COLORS.length);
          customs.push(newColor);
          if (customs.length > 7) customs.shift();
          cfg.colors = DEFAULT_COLORS.slice().concat(customs);
        }
        saveCfg();
        /* rebuild swatch row from cfg.colors (keeps defaults permanent, syncs DOM) */
        var colorsRow = li.querySelector('.sm-ctrl-colors');
        if (colorsRow) {
          colorsRow.innerHTML = cfg.colors.map(function (c, k) {
            var isDef = k < DEFAULT_COLORS.length;
            return '<button class="sm-color' + (isDef ? ' sm-color--default' : '') + '" data-i="' + k + '" data-default="' + (isDef ? '1' : '0') + '" title="' + (isDef ? 'Permanent color' : 'Custom color (click to change)') + '" style="background:' + c + '"></button>';
          }).join('') + '<button class="sm-color sm-color--custom" id="smCustomColor" title="Custom color">+</button>';
          /* rebind custom button toggle */
          var newCustomBtn = document.getElementById('smCustomColor');
          if (newCustomBtn) {
            newCustomBtn.addEventListener('click', function () {
              var pal2 = document.getElementById('smPalette');
              if (pal2) pal2.style.display = (pal2.style.display === 'none' ? 'flex' : 'none');
            });
          }
          /* rebind swatch clicks (defaults stay permanent) */
          colorsRow.querySelectorAll('.sm-color').forEach(function (b) {
            if (b.id === 'smCustomColor') return;
            if (b.getAttribute('data-default') === '1') { b.style.cursor = 'default'; return; }
            b.addEventListener('click', function () {
              var i = parseInt(b.getAttribute('data-i'), 10);
              if (i >= DEFAULT_COLORS.length && i < cfg.colors.length) {
                var idx = COLORS.indexOf(cfg.colors[i]) + 1;
                cfg.colors[i] = COLORS[idx % COLORS.length];
                b.style.background = cfg.colors[i];
                saveCfg();
                stickmen.forEach(function (s, k) { if (!s.permanent && k % cfg.colors.length === i) s.color = cfg.colors[i]; });
              }
            });
          });
        }
        stickmen.forEach(function (s) { if (!s.permanent && Math.random() < 0.4) s.color = newColor; });
        if (palette) palette.style.display = 'none';
      });
    }

    var swingBtn = document.getElementById('smSwingToggle');
    if (swingBtn) {
      swingBtn.addEventListener('click', function () {
        cfg.swingHidden = !cfg.swingHidden;
        saveCfg();
        topSwingExit(cfg.swingHidden);
        swingBtn.textContent = cfg.swingHidden ? 'Show Swing' : 'Hide Swing';
      });
    }
    if (cfg.swingHidden) topSwingExit(true);

    var clothesBtn = document.getElementById('smClothesToggle');
    if (clothesBtn) {
      clothesBtn.addEventListener('click', function () {
        cfg.clothesOn = !cfg.clothesOn;
        saveCfg();
        clothesBtn.textContent = cfg.clothesOn ? 'Hide Clothes' : 'Show Clothes';
        if (swingEl) swingEl.style.setProperty('--ts-clothes-op', cfg.clothesOn ? '1' : '0');
      });
    }
    var clothesRandomBtn = document.getElementById('smClothesRandom');
    if (clothesRandomBtn) {
      clothesRandomBtn.addEventListener('click', function () {
        stickmen.forEach(function (s) { s.outfit = OUTFITS[Math.floor(Math.random() * OUTFITS.length)]; });
        if (swingEl) {
          var o = OUTFITS[Math.floor(Math.random() * OUTFITS.length)];
          var cap = swingEl.querySelector('.ts-cap'), shades = swingEl.querySelector('.ts-shades');
          if (cap) cap.style.display = o.hat === 'cap' ? '' : 'none';
          if (shades) shades.style.display = o.shades ? '' : 'none';
        }
      });
    }

    var visible = true;
    toggle.addEventListener('click', function () {
      visible = !visible;
      if (visible) {
        if (!suppressed) { mountCanvas(); initStickmen(); }
        topSwingExit(false);
        toggle.textContent = 'Hide Stickmen';
        var sidebar = document.getElementById('sideMenu') || document.querySelector('.sidemenu, .side-nav, nav.side-nav');
        if (sidebar && sidebar.classList.contains('open')) sidebar.classList.remove('open');
        var overlay = document.getElementById('menuOverlay');
        if (overlay && overlay.classList.contains('open')) overlay.classList.remove('open');
      } else {
        /* exit animations */
        topSwingExit(true);
        exiting = true;
        stickmen.forEach(function (s, i) {
          s.exiting = true;
          s.exitT = 0;
          s.exitDir = (i % 2 === 0) ? 1 : -1;
          var r = Math.random();
          if (r < 0.34) { s.exitMsg = 'bye'; s.bubble = 'Bye!'; }
          else if (r < 0.67) { s.exitMsg = 'heli'; s.bubble = 'Flying off!'; }
          else { s.exitMsg = 'swing'; s.bubble = 'Wheee!'; }
          s.bubbleTimer = 120;
        });
        toggle.textContent = 'Show Stickmen';
        /* give them enough time to actually leave the screen */
        setTimeout(function () {
          unmount();
          exiting = false;
        }, 3200);
        var sidebar2 = document.getElementById('sideMenu') || document.querySelector('.sidemenu, .side-nav, nav.side-nav');
        if (sidebar2 && sidebar2.classList.contains('open')) sidebar2.classList.remove('open');
        var overlay2 = document.getElementById('menuOverlay');
        if (overlay2 && overlay2.classList.contains('open')) overlay2.classList.remove('open');
      }
    });
  }

  /* ── the little swing hanging just under the top bar ──────────────── */
  var SWING_LINES = ['hi there!', 'wheee!', 'look!', 'come join!', 'hey you!', 'wahoo!', 'up here!', 'yoo-hoo!'];
  var swingTimer = null, swingMsgTimer = null, swingBubbleTimer = null, swingEl = null, swingCycleTimer = null;

  var SWING_COLORS = ['#ef4444', '#22ff88', '#ffd700', '#3b82f6', '#ff9f43'];
  var SWING_ACTIONS = ['ts-wild', 'ts-look', 'ts-slip', 'ts-dizzy', 'ts-wave', 'ts-sparkle'];
  var SWING_REACTIONS = ['hey!', 'ouch!', 'hi!', 'lol', 'boing!', 'stop it!', 'wheee!'];

  /* A calm visit: visible ~16-20s, then away ~15-20s. Reduced motion and
     slower messages/actions keep the swing from feeling spammy. */
  var SWING_SHOW_MIN = 16000, SWING_SHOW_VAR = 4000;
  var SWING_HIDE_MIN = 15000, SWING_HIDE_VAR = 5000;
  var SWING_WELCOME_LINES = ['welcome back, senpai!', 'player 1 logged in!', 'ready to play?', "let's go, player!"];

  function randomizeSwing() {
    if (!swingEl) return;
    var w = swingEl.offsetWidth || 120;
    var x = 8 + Math.random() * 84;
    var px = window.innerWidth * x / 100;
    px = Math.max(w / 2 + 4, Math.min(window.innerWidth - w / 2 - 4, px));
    swingEl.style.left = px.toFixed(1) + 'px';
    swingEl.style.setProperty('--ts-drop-x', ((Math.random() * 80) - 40).toFixed(0) + 'px');
    swingEl.style.setProperty('--ts-color', SWING_COLORS[Math.floor(Math.random() * SWING_COLORS.length)]);
  }
  function startSwingCycle() {
    clearTimeout(swingCycleTimer);
    swingCycleTimer = null;
    if (!swingEl || cfg.swingHidden) return;
    swingCycleTimer = setTimeout(swingHide, SWING_SHOW_MIN + Math.random() * SWING_SHOW_VAR);
  }
  function hideSwingBubble() {
    var b = swingEl && swingEl.querySelector('.ts-bubble');
    if (b) b.classList.add('ts-bubble--hidden');
    clearTimeout(swingBubbleTimer);
    swingBubbleTimer = null;
    clearTimeout(swingMsgTimer);
    swingMsgTimer = setTimeout(function () { swingSay(12000); }, 12000);
  }
  function swingSay(delay) {
    clearTimeout(swingMsgTimer);
    swingMsgTimer = setTimeout(function () {
      var b = swingEl && swingEl.querySelector('.ts-bubble');
      if (b && !document.hidden && swingEl && !swingEl.classList.contains('ts-exit')) {
        var next = SWING_LINES[Math.floor(Math.random() * SWING_LINES.length)];
        if (next === b.textContent) next = SWING_LINES[(SWING_LINES.indexOf(next) + 1) % SWING_LINES.length];
        b.textContent = next;
        b.classList.remove('ts-bubble--hidden', 'ts-pop');
        void b.offsetWidth;
        b.classList.add('ts-pop');
        clearTimeout(swingBubbleTimer);
        swingBubbleTimer = setTimeout(hideSwingBubble, 2300);
      } else swingSay(7000);
    }, delay || 12000);
  }

  function swingHide() {
    if (!swingEl || cfg.swingHidden) return;
    if (document.hidden) { swingCycleTimer = setTimeout(swingHide, 3000); return; }
    clearTimeout(swingMsgTimer);
    clearTimeout(swingBubbleTimer);
    swingEl.classList.add('ts-exit');
    var b = swingEl.querySelector('.ts-bubble');
    if (b) b.classList.add('ts-bubble--hidden');
    swingCycleTimer = setTimeout(swingEnter, SWING_HIDE_MIN + Math.random() * SWING_HIDE_VAR);
  }

  function swingEnter() {
    if (!swingEl || cfg.swingHidden) return;
    if (document.hidden) { swingCycleTimer = setTimeout(swingEnter, 3000); return; }
    randomizeSwing();
    var b = swingEl.querySelector('.ts-bubble');
    if (b) b.classList.add('ts-bubble--hidden');
    swingEl.classList.remove('ts-exit', 'ts-enter', 'ts-wait', 'ts-fun-entry');
    void swingEl.offsetWidth;
    swingEl.classList.add('ts-enter');
    var funny = swingWelcomePending || AUTH_STORAGE_FOUND;
    if (funny) {
      swingWelcomePending = false;
      swingEl.classList.add('ts-fun-entry');
      setTimeout(function () { if (swingEl) swingEl.classList.remove('ts-fun-entry'); }, 2900);
      setTimeout(function () {
        if (!swingEl || !b || swingEl.classList.contains('ts-exit')) return;
        var line = LOGGED_IN_NAME ? ('welcome back, ' + LOGGED_IN_NAME + '!') : SWING_WELCOME_LINES[Math.floor(Math.random() * SWING_WELCOME_LINES.length)];
        b.textContent = line;
        b.classList.remove('ts-bubble--hidden', 'ts-pop');
        void b.offsetWidth;
        b.classList.add('ts-pop');
        clearTimeout(swingBubbleTimer);
        swingBubbleTimer = setTimeout(hideSwingBubble, 2600);
      }, 2500);
    }
    setTimeout(function () { if (swingEl) swingEl.classList.remove('ts-enter'); }, 2900);
    clearTimeout(swingMsgTimer);
    swingMsgTimer = setTimeout(function () { swingSay(funny ? 11000 : 7000); }, funny ? 11000 : 7000);
    startSwingCycle();
  }

  function mountTopSwing() {
    if (document.getElementById('topSwing')) return;
    var el = document.createElement('div');
    el.id = 'topSwing';
    el.className = 'top-swing ts-wait';
    var col = SWING_COLORS[Math.floor(Math.random() * SWING_COLORS.length)];
    var outfit = OUTFITS[Math.floor(Math.random() * OUTFITS.length)];
    el.style.setProperty('--ts-color', col);
    el.style.setProperty('--ts-clothes-op', cfg.clothesOn ? '1' : '0');
    /* random horizontal landing spot and rope drop */
    el.style.left = (34 + Math.random() * 32).toFixed(1) + '%';
    el.style.setProperty('--ts-drop-x', ((Math.random() * 70) - 35).toFixed(0) + 'px');
    el.innerHTML =
      '<div class="ts-rig">' +
        /* compact swing: short rope and a tight frame so it hangs low and small */
        '<svg class="ts-svg" viewBox="-34 -112 68 132" xmlns="http://www.w3.org/2000/svg">' +
          '<line x1="-12" y1="-102" x2="-12" y2="-6" stroke="#9fe8ff" stroke-width="1.8" stroke-dasharray="4 4" opacity=".8"/>' +
          '<line x1="12" y1="-102" x2="12" y2="-6" stroke="#9fe8ff" stroke-width="1.8" stroke-dasharray="4 4" opacity=".8"/>' +
          '<circle cx="-12" cy="-102" r="3" fill="#9fe8ff"/><circle cx="12" cy="-102" r="3" fill="#9fe8ff"/>' +
          '<rect x="-21" y="-10" width="42" height="7" rx="3" fill="#8b5a2b" stroke="#c98f52" stroke-width="1"/>' +
          '<g class="ts-body">' +
            '<circle cx="0" cy="-46" r="9" fill="var(--ts-color)"/>' +
            '<circle cx="-3.2" cy="-48" r="2.1" fill="#fff"/><circle cx="3.2" cy="-48" r="2.1" fill="#fff"/>' +
            '<circle cx="-3.2" cy="-48" r="1" fill="#111"/><circle cx="3.2" cy="-48" r="1" fill="#111"/>' +
            '<path d="M-4 -43 Q0 -37 4 -43" fill="none" stroke="#111" stroke-width="1.3" stroke-linecap="round"/>' +
            '<path d="M0 -37 L0 -16" stroke="var(--ts-color)" stroke-width="2.6" stroke-linecap="round"/>' +
            '<path d="M0 -30 L-11 -22 M0 -30 L11 -22" stroke="var(--ts-color)" stroke-width="2.2" stroke-linecap="round" class="ts-arm"/>' +
            '<path d="M0 -16 L-11 -4 L-15 6 M0 -16 L11 -4 L15 6" stroke="var(--ts-color)" stroke-width="2.2" stroke-linecap="round" class="ts-leg"/>' +
          '</g>' +
          '<g class="ts-clothes">' +
            '<g class="ts-cap"><path d="M-9 -49 Q0 -60 9 -49 Z" fill="#6c5ce7"/><rect x="1" y="-50" width="10" height="2" fill="#6c5ce7"/></g>' +
            '<g class="ts-shades"><rect x="-6" y="-51" width="5" height="4" rx="1.5" fill="#111"/><rect x="1" y="-51" width="5" height="4" rx="1.5" fill="#111"/></g>' +
          '</g>' +
          '<g class="ts-sparkles" fill="var(--ts-color)">' +
            '<circle cx="-26" cy="-58" r="2"/><circle cx="26" cy="-54" r="1.6"/><circle cx="-20" cy="-78" r="1.4"/>' +
          '</g>' +
        '</svg>' +
        '<div class="ts-bubble">' + SWING_LINES[Math.floor(Math.random() * SWING_LINES.length)] + '</div>' +
      '</div>';
    document.body.appendChild(el);
    swingEl = el;
    randomizeSwing();
    el.querySelector('.ts-cap').style.display = outfit.hat === 'cap' ? '' : 'none';
    el.querySelector('.ts-shades').style.display = outfit.shades ? '' : 'none';
    /* the swing belongs to the main page only - the top bar itself masks its
       anchor, no extra panel is drawn over the content */
    function syncPlace() {
      var p = location.pathname.replace(/\/+$/, '');
      var main = p === '' || p === '/' || /\/my-anime-list$|home$|index\.html$/.test(p);
      el.style.display = main ? '' : 'none';
    }
    syncPlace();
    window.addEventListener('popstate', syncPlace);
    setInterval(syncPlace, 2000);
    /* the swing waits hidden (ts-wait) and enters together with the
       grounded stickmen after their 5s startup delay - see boot(). */

    /* playful random actions - slower and paused while hidden/exit/reduced-motion */
    function act() {
      if (!REDUCE_MOTION && !document.hidden && !el.classList.contains('ts-exit') && !el.classList.contains('ts-wait') && el.style.display !== 'none') {
        var a = SWING_ACTIONS[Math.floor(Math.random() * SWING_ACTIONS.length)];
        el.classList.add(a);
        setTimeout(function () { el.classList.remove(a); }, 900 + Math.random() * 600);
      }
      swingTimer = setTimeout(act, 10000 + Math.random() * 8000);
    }
    swingTimer = setTimeout(act, 12000);

    /* a click gets a reaction, just like the other stickmen */
    el.setAttribute('aria-hidden', 'false');
    el.style.pointerEvents = 'auto';
    el.title = 'Tap the swinging stickman';
    el.addEventListener('click', function () {
      var b = el.querySelector('.ts-bubble');
      if (b) { b.textContent = SWING_REACTIONS[Math.floor(Math.random() * SWING_REACTIONS.length)]; b.classList.remove('ts-pop'); void b.offsetWidth; b.classList.add('ts-pop'); }
      el.classList.add('ts-react');
      setTimeout(function () { el.classList.remove('ts-react'); }, 700);
    });

    /* the cycle starts together with the grounded stickmen, in boot() */
    setInterval(function () {
      if (REDUCE_MOTION || cfg.swingHidden || document.hidden || el.classList.contains('ts-exit') || el.classList.contains('ts-wait')) return;
      el.classList.add('ts-retract');
      setTimeout(function () { el.classList.remove('ts-retract'); }, 2200);
    }, 46000);
  }

  function topSwingExit(on) {
    if (!swingEl) return;
    clearTimeout(swingCycleTimer);
    clearTimeout(swingMsgTimer);
    clearTimeout(swingBubbleTimer);
    swingCycleTimer = null;
    if (on) {
      swingEl.classList.add('ts-exit');
      var b = swingEl.querySelector('.ts-bubble');
      if (b) b.classList.add('ts-bubble--hidden');
    } else {
      randomizeSwing();
      var b2 = swingEl.querySelector('.ts-bubble');
      if (b2) b2.classList.add('ts-bubble--hidden');
      swingEl.classList.remove('ts-exit', 'ts-enter', 'ts-wait', 'ts-fun-entry');
      void swingEl.offsetWidth;
      swingEl.classList.add('ts-enter');
      setTimeout(function () { if (swingEl) swingEl.classList.remove('ts-enter'); }, 2900);
      swingMsgTimer = setTimeout(function () { swingSay(9000); }, 9000);
      startSwingCycle();
    }
  }

  function boot() {
    loadCfg();
    mountTopSwing();
    var entryStarted = false;
    function beginEntries() {
      if (entryStarted) return;
      entryStarted = true;
      /* swing and grounded stickmen enter together after the same 5s delay */
      if (!cfg.swingHidden && swingEl) swingEnter();
      if (!suppressed) { mountCanvas(); initStickmen(); }
      started = true;
    }
    if (cfg.count > 0 || !cfg.swingHidden) {
      setTimeout(beginEntries, 5000);
    }
    /* an in-place login (no reload) replays a funnier, synchronized entry */
    document.addEventListener('fardin:auth-changed', function () {
      AUTH_STORAGE_FOUND = true;
      swingWelcomePending = true;
      if (cfg.swingHidden || !swingEl || !entryStarted) return;
      swingEnter();
    });
    mountControls();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.Stickmen = {
    mount: mountCanvas, unmount: unmount, init: initStickmen, suppress: suppress, resume: resume,
    recolorForGame: function () {
      if (!stickmen.length) { pendingRecolor = true; return; }
      recolorForGame();
    }
  };
})();
