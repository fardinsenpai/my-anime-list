/* =====================================================================
   BONUS FEATURES - 12 playful extras in one self-contained module
   (shop, comic, speech, dance, bingo, roast, konami, seasonal, ship,
    tier time capsule, hidden stickman hunt, mood forecast)
   ===================================================================== */
(function () {
  'use strict';

  var P = 'fardin_extras_';
  var FALLBACK = [
    'Naruto', 'One Piece', 'Attack on Titan', 'Jujutsu Kaisen', 'Demon Slayer',
    'My Hero Academia', 'Solo Leveling', 'Cyberpunk: Edgerunners', 'Death Note',
    'Fullmetal Alchemist: Brotherhood', 'Your Name', 'Spirited Away', 'Steins;Gate',
    'Code Geass', 'Hunter x Hunter', 'Bleach', 'Dragon Ball Z', 'Sailor Moon',
    'Neon Genesis Evangelion', 'Cowboy Bebop', 'Samurai Champloo', 'Haikyuu!!',
    'Haunted House', 'Re:Zero', 'The Seven Deadly Sins', 'Black Clover',
    'Tokyo Revengers', 'Chainsaw Man', 'Spy x Family', 'Violet Evergarden',
    'A Silent Voice', 'Made in Abyss', 'Mob Psycho 100', 'KonoSuba',
    'The Rising of the Shield Hero', 'That Time I Got Reincarnated as a Slime',
    'Assassination Classroom', 'Kill la Kill', 'Sword Art Online', 'Log Horizon',
    'Fate/stay night: Unlimited Blade Works', 'Steins;Gate 0', 'Boruto', 'One Punch Man'
  ];

  function get(k, d) { try { var v = localStorage.getItem(P + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} }
  function qs(s, r) { return (r || document).querySelector(s); }
  function qsa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  function toast(msg) {
    var wrap = qs('.bf-toast-wrap');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'bf-toast-wrap'; document.body.appendChild(wrap); }
    var t = document.createElement('div'); t.className = 'bf-toast'; t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3200);
  }

  function confetti(n) {
    var colors = ['#22ff88', '#ffd700', '#ff6b9d', '#00e6ff', '#8b5cf6', '#ff9f43'];
    for (var i = 0; i < (n || 40); i++) {
      var d = document.createElement('div');
      d.className = 'bf-confetti';
      d.style.left = (Math.random() * 100) + 'vw';
      d.style.background = colors[Math.floor(Math.random() * colors.length)];
      d.style.animationDuration = (1.6 + Math.random() * 1.8) + 's';
      d.style.animationDelay = (Math.random() * .4) + 's';
      document.body.appendChild(d);
      (function (node) { setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 4200); })(d);
    }
  }

  function points() { return get('points', 120); }
  function addPoints(n) { var p = points() + n; set('points', p); var h = qs('#bfPoints'); if (h) h.textContent = p + ' pts'; return p; }
  function spend(n) { if (points() < n) { toast('Not enough points!'); return false; } addPoints(-n); return true; }

  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function animeList() {
    var arr = [];
    qsa('#grid .card .title, #grid .card .card-title, #grid .card h3').forEach(function (n) {
      var t = (n.textContent || '').trim();
      if (t) arr.push(t);
    });
    if (!arr.length && window.ANIME_GENRES) {
      Object.keys(window.ANIME_GENRES).forEach(function (g) {
        var v = window.ANIME_GENRES[g];
        if (v && typeof v === 'object' && v.title) arr.push(v.title);
      });
    }
    arr = arr.filter(function (x, i) { return !!x && arr.indexOf(x) === i; });
    return arr.length ? arr : FALLBACK;
  }

  /* ---- mood + seasonal skins ---- */
  var MOODS = [
    { name: 'Shonen Sunny', genre: 'Action / Adventure', accent: '#ffd93d', cap: '#ff9f43', line: 'Everything is fine. Probably.' },
    { name: 'Isekai Rain', genre: 'Fantasy / Reincarnation', accent: '#4da6ff', cap: '#0984e3', line: 'Another world, another umbrella.' },
    { name: 'Slice of Life', genre: 'Slice of Life', accent: '#22ff88', cap: '#3ddc84', line: 'Just vibes and snacks today.' },
    { name: 'Psycho Thunder', genre: 'Thriller / Psychological', accent: '#ff6b9d', cap: '#8e44ad', line: 'Trust nobody. Not even the cap.' },
    { name: 'Mecha Mist', genre: 'Mecha / Sci-Fi', accent: '#00e6ff', cap: '#2d3436', line: 'Pilot status: caffeinated.' },
    { name: 'Romance Glow', genre: 'Romance / Drama', accent: '#ff8fb8', cap: '#e84118', line: 'Heart rate: anime protagonist.' },
    { name: 'Slice of Chaos', genre: 'Comedy / Absurd', accent: '#a29bfe', cap: '#6c5ce7', line: 'The stickmen have opinions.' }
  ];
  function dayIndex() { var d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }
  function moodOfDay() {
    var override = get('moodOverride', null);
    if (override !== null && MOODS[override]) return MOODS[override];
    return MOODS[dayIndex() % MOODS.length];
  }
  function seasonCap() {
    var d = new Date(), m = d.getMonth() + 1, day = d.getDate();
    if (m === 10 && day >= 25) return '#ff7518';
    if (m === 12 && day >= 20) return '#e84118';
    if (m === 1 && day <= 5) return '#ffd700';
    return moodOfDay().cap;
  }
  var SHOP = [
    { id: 'capGold', kind: 'cap', name: 'Gold Cap', icon: '\uD83D\uDFE1', cost: 80, color: '#ffd700' },
    { id: 'capRainbow', kind: 'cap', name: 'Rainbow Cap', icon: '\uD83C\uDF08', cost: 120, color: '#ff5ce7' },
    { id: 'capNinja', kind: 'cap', name: 'Ninja Cap', icon: '\uD83E\uDD77', cost: 90, color: '#2d3436' },
    { id: 'glassCool', kind: 'shades', name: 'Cool Shades', icon: '\uD83D\uDE0E', cost: 70, color: '#111111' },
    { id: 'glassHeart', kind: 'shades', name: 'Heart Shades', icon: '\uD83D\uDC97', cost: 90, color: '#ff6b9d' },
    { id: 'glass3D', kind: 'shades', name: '3D Glasses', icon: '\uD83C\uDFAC', cost: 60, color: '#00b894' }
  ];
  function equipped(kind) { var id = get('equip_' + kind, ''); for (var i = 0; i < SHOP.length; i++) if (SHOP[i].id === id && SHOP[i].kind === kind) return SHOP[i]; return null; }
  function capColor() { var e = equipped('cap'); return e ? e.color : seasonCap(); }
  function shadesColor() { var e = equipped('shades'); return e ? e.color : '#111111'; }
  function applyTheme() {
    var r = document.documentElement;
    r.style.setProperty('--bf-accent', moodOfDay().accent);
    r.style.setProperty('--bf-cap-color', capColor());
    var sw = qs('#topSwing');
    if (sw) sw.style.setProperty('--bf-cap-color', capColor());
  }

  function speak(text) {
    if (!get('speech', false) || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text || 'hi!'));
      var voices = window.speechSynthesis.getVoices() || [];
      if (voices.length) u.voice = voices[Math.floor(Math.random() * voices.length)];
      u.pitch = 0.7 + Math.random() * 1.1;
      u.rate = 0.9 + Math.random() * 0.5;
      u.volume = 0.85;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  var R = {};       // feature renderers
  var activeTimer = null;

  /* 1 - wardrobe shop */
  R.shop = function (host) {
    var owned = get('owned', []);
    var html = '<p class="bf-note">Earn points by replaying games (\uD83D\uDE81 +15 each). Buy an item, then equip it. Caps and glasses are the only clothing slots.</p>' +
      '<div class="bf-row"><span class="bf-points" id="bfPoints">' + points() + ' pts</span></div>';
    SHOP.forEach(function (it) {
      var have = owned.indexOf(it.id) !== -1;
      var isOn = equipped(it.kind) && equipped(it.kind).id === it.id;
      html += '<div class="bf-shop-item"><span class="bf-icon">' + it.icon + '</span>' +
        '<span class="bf-info"><b>' + it.name + '</b><small>' + (have ? (isOn ? 'Equipped' : 'Owned') : it.cost + ' points') + '</small></span>' +
        (have ? '<button class="bf-btn" data-shop-eq="' + it.id + '">' + (isOn ? 'Remove' : 'Equip') + '</button>'
              : '<button class="bf-btn bf-gold" data-shop-buy="' + it.id + '">Buy</button>') +
        '</div>';
    });
    host.innerHTML = html;
    qsa('[data-shop-buy]', host).forEach(function (b) {
      b.addEventListener('click', function () {
        var it = SHOP.filter(function (x) { return x.id === b.getAttribute('data-shop-buy'); })[0];
        if (!it || !spend(it.cost)) return;
        var o = get('owned', []); o.push(it.id); set('owned', o);
        toast(it.name + ' unlocked!'); R.shop(host);
      });
    });
    qsa('[data-shop-eq]', host).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-shop-eq');
        var it = SHOP.filter(function (x) { return x.id === id; })[0];
        set('equip_' + it.kind, equipped(it.kind) && equipped(it.kind).id === id ? '' : id);
        applyTheme(); toast('Outfit updated!'); R.shop(host);
      });
    });
  };

  /* 2 - comic strip generator */
  R.comic = function (host) {
    host.innerHTML = '<p class="bf-note">Three random panels, three random stickmen lines. Export it as a PNG.</p>' +
      '<div class="bf-row"><button class="bf-btn" id="bfComicNew">Make another</button><button class="bf-btn bf-gold" id="bfComicSave">Save PNG</button></div>' +
      '<canvas class="bf-comic" id="bfComicCanvas" width="900" height="320"></canvas>';
    var lines = ['hi there!', 'wheee!', 'look!', 'come join!', 'wahoo!', 'up here!', 'yoo-hoo!', 'lol', 'boing!', 'hmm', 'nice!'];
    function figure(c, x, y, pose, col) {
      c.save(); c.translate(x, y); c.lineWidth = 3; c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round';
      c.beginPath(); c.arc(0, -10, 9, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 22); c.stroke();
      var a = pose % 2 ? 1 : -1;
      c.beginPath(); c.moveTo(0, 5); c.lineTo(a * 14, pose === 0 ? -8 : 16); c.stroke();
      c.beginPath(); c.moveTo(0, 5); c.lineTo(-a * 14, pose === 1 ? -8 : 16); c.stroke();
      c.beginPath(); c.moveTo(0, 22); c.lineTo(-9, 40); c.moveTo(0, 22); c.lineTo(9, 40); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-3, -12, 2, 0, Math.PI * 2); c.arc(3, -12, 2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#111'; c.beginPath(); c.arc(-3, -12, 1, 0, Math.PI * 2); c.arc(3, -12, 1, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    function draw() {
      var c = qs('#bfComicCanvas', host), x = c.getContext('2d');
      x.fillStyle = '#071018'; x.fillRect(0, 0, 900, 320);
      for (var i = 0; i < 3; i++) {
        var px = i * 300;
        x.fillStyle = i % 2 ? '#0b2230' : '#0c1c22'; x.fillRect(px + 4, 4, 292, 312);
        x.strokeStyle = 'rgba(34,255,136,.5)'; x.lineWidth = 2; x.strokeRect(px + 4, 4, 292, 312);
        figure(x, px + 150, 190, Math.floor(Math.random() * 3), ['#ff4d4d', '#3ddc84', '#4da6ff'][i]);
        var txt = lines[Math.floor(Math.random() * lines.length)];
        x.font = 'bold 18px Rajdhani, sans-serif'; var w = x.measureText(txt).width + 24;
        x.fillStyle = 'rgba(255,255,255,.92)';
        if (x.roundRect) { x.beginPath(); x.roundRect(px + 150 - w / 2, 28, w, 34, 10); x.fill(); }
        else x.fillRect(px + 150 - w / 2, 28, w, 34);
        x.fillStyle = '#071018'; x.textAlign = 'center'; x.fillText(txt, px + 150, 51);
      }
    }
    draw();
    qs('#bfComicNew', host).addEventListener('click', draw);
    qs('#bfComicSave', host).addEventListener('click', function () { downloadCanvas(qs('#bfComicCanvas', host), 'fardin-comic.png'); });
  };
  function downloadCanvas(c, name) {
    try { var a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast('PNG saved!'); }
    catch (e) { toast('Could not save PNG'); }
  }

  /* 3 - talking stickmen */
  R.speech = function (host) {
    var on = get('speech', false);
    host.innerHTML = '<p class="bf-note">When enabled, clicking a stickman (or the swing guy) speaks its bubble line out loud. Works with your browser voices.</p>' +
      '<div class="bf-row"><button class="bf-btn" id="bfSpeechToggle">' + (on ? 'Disable voices' : 'Enable voices') + '</button>' +
      '<button class="bf-btn bf-gold" id="bfSpeechTest">Test voice</button></div>';
    qs('#bfSpeechToggle', host).addEventListener('click', function () { set('speech', !get('speech', false)); R.speech(host); toast('Voices ' + (get('speech') ? 'on' : 'off')); });
    qs('#bfSpeechTest', host).addEventListener('click', function () { set('speech', true); speak('Hello from Fardin Anime Hub!'); });
  };

  /* 4 - dance party */
  R.dance = function (host) {
    var on = get('dance', false);
    host.innerHTML = '<p class="bf-note">Turn the whole crew into a dancing machine. Visual beat + confetti; no download needed.</p>' +
      '<div class="bf-row"><button class="bf-btn" id="bfDanceToggle">' + (on ? 'Stop the party' : 'Start the party') + '</button>' +
      '<button class="bf-btn bf-gold" id="bfDanceConfetti">Confetti burst</button></div>';
    qs('#bfDanceToggle', host).addEventListener('click', function () {
      var v = !get('dance', false); set('dance', v); document.body.classList.toggle('bf-dancing', v);
      if (v) confetti(60); R.dance(host); toast(v ? 'Dance party on!' : 'Party over.');
    });
    qs('#bfDanceConfetti', host).addEventListener('click', function () { confetti(70); });
  };

  /* 5 - anime bingo */
  R.bingo = function (host) {
    var picks = shuffle(animeList()).slice(0, 25);
    while (picks.length < 25) picks.push('Wild card ' + (picks.length + 1));
    var cell = '<div class="bf-bingo">' + picks.map(function (t) { return '<div data-t="' + t.replace(/"/g, '&quot;') + '">' + t + '</div>'; }).join('') + '</div>';
    host.innerHTML = '<p class="bf-note">Tap squares to mark them. Complete a row, column, or diagonal for BINGO!</p>' + cell +
      '<div class="bf-row"><button class="bf-btn bf-gold" id="bfBingoSave">Save card PNG</button><span id="bfBingoStatus" class="bf-note"></span></div>' +
      '<canvas id="bfBingoCanvas" width="700" height="700" style="display:none"></canvas>';
    var grid = qs('.bf-bingo', host);
    qsa('div', grid).forEach(function (d) {
      d.addEventListener('click', function () {
        d.classList.toggle('bf-marked');
        var cells = qsa('div', grid), marked = cells.map(function (c) { return c.classList.contains('bf-marked'); });
        var win = false;
        for (var i = 0; i < 5; i++) {
          var row = true, col = true;
          for (var j = 0; j < 5; j++) { row = row && marked[i * 5 + j]; col = col && marked[j * 5 + i]; }
          if (row || col) win = true;
        }
        if ((marked[0] && marked[6] && marked[12] && marked[18] && marked[24]) ||
            (marked[4] && marked[8] && marked[12] && marked[16] && marked[20])) win = true;
        qs('#bfBingoStatus', host).textContent = win ? 'BINGO! +50 points' : (marked.filter(Boolean).length + '/25 marked');
        if (win && !grid.getAttribute('data-won')) { grid.setAttribute('data-won', '1'); addPoints(50); confetti(50); }
      });
    });
    qs('#bfBingoSave', host).addEventListener('click', function () {
      var c = qs('#bfBingoCanvas', host), x = c.getContext('2d');
      x.fillStyle = '#071018'; x.fillRect(0, 0, 700, 700);
      x.fillStyle = '#22ff88'; x.font = 'bold 34px Orbitron, sans-serif'; x.fillText('ANIME BINGO', 24, 52);
      var marked = qsa('.bf-bingo div', host);
      marked.forEach(function (d, i) {
        var col = i % 5, row = Math.floor(i / 5), bx = 20 + col * 134, by = 80 + row * 118;
        x.fillStyle = d.classList.contains('bf-marked') ? 'rgba(34,255,136,.25)' : 'rgba(0,230,255,.08)';
        if (x.roundRect) { x.beginPath(); x.roundRect(bx, by, 128, 110, 10); x.fill(); }
        else x.fillRect(bx, by, 128, 110);
        x.strokeStyle = 'rgba(0,230,255,.4)'; x.strokeRect(bx, by, 128, 110);
        x.fillStyle = '#e8fff4'; x.font = 'bold 16px Rajdhani, sans-serif'; x.textAlign = 'center';
        var words = d.textContent.split(' '), lines = [], cur = '';
        words.forEach(function (w) { if ((cur + ' ' + w).length > 18) { lines.push(cur); cur = w; } else cur += ' ' + w; });
        lines.push(cur);
        lines.slice(0, 3).forEach(function (ln, k) { x.fillText(ln.trim(), bx + 64, by + 40 + k * 20); });
      });
      downloadCanvas(c, 'fardin-bingo.png');
    });
  };

  /* 6 - roast my tier list */
  R.roast = function (host) {
    host.innerHTML = '<p class="bf-note">Sends a playful critique prompt straight to the AI chat so it can roast your rankings.</p>' +
      '<div class="bf-row"><button class="bf-btn bf-gold" id="bfRoastGo">Roast my tier list</button></div>';
    qs('#bfRoastGo', host).addEventListener('click', function () {
      var prompt = 'Roast my anime tier list in a funny, friendly way. Point out the most controversial picks and make one dramatic prediction. Keep it short.';
      var sent = false;
      try {
        if (window.quickAction) {
          if (window.setChatOpen) window.setChatOpen(true);
          window.quickAction(prompt);
          sent = true;
        }
      } catch (e) {}
      if (!sent) {
        var input = qs('#chatInput');
        if (input) {
          input.value = prompt;
          input.focus();
          toast('Prompt loaded into chat — press Enter to send');
          return;
        }
        toast('AI chat not found');
        return;
      }
      toast('Roast request sent to AI chat!');
    });
  };

  /* 7 - konami code */
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var kpos = 0;
  document.addEventListener('keydown', function (e) {
    var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === KONAMI[kpos]) { kpos++; if (kpos === KONAMI.length) { kpos = 0; document.body.classList.toggle('konami-mode'); confetti(90); toast(document.body.classList.contains('konami-mode') ? 'Rainbow stickmen unlocked!' : 'Rainbow mode off'); } }
    else kpos = (key === KONAMI[0]) ? 1 : 0;
  });
  R.konami = function (host) {
    host.innerHTML = '<p class="bf-note">Secret code: <b>\u2191 \u2191 \u2193 \u2193 \u2190 \u2192 \u2190 \u2192 B A</b>. Rainbow stickmen + confetti. Press it anywhere on the site.</p>' +
      '<div class="bf-row"><button class="bf-btn bf-gold" id="bfKonamiGo">Activate now</button></div>';
    qs('#bfKonamiGo', host).addEventListener('click', function () { document.body.classList.toggle('konami-mode'); confetti(90); toast('Rainbow mode!'); });
  };

  /* 8 - seasonal skins */
  R.seasonal = function (host) {
    var d = new Date(), m = d.getMonth() + 1, day = d.getDate();
    var name = 'Everyday Hero', icon = '\uD83C\uDF1F';
    if (m === 10 && day >= 25) { name = 'Halloween Cap'; icon = '\uD83C\uDF83'; }
    else if (m === 12 && day >= 20) { name = 'Holiday Cap'; icon = '\uD83C\uDF84'; }
    else if (m === 1 && day <= 5) { name = 'New Year Gold'; icon = '\uD83C\uDF89'; }
    host.innerHTML = '<p class="bf-note">Caps change automatically with the season (unless you equip a shop cap).</p>' +
      '<div class="bf-ship-card"><div style="font-size:2rem">' + icon + '</div><div class="bf-anime">' + name + '</div>' +
      '<div class="bf-vs" style="color:' + seasonCap() + '">Current cap color: ' + seasonCap() + '</div></div>' +
      '<div class="bf-row"><button class="bf-btn" id="bfSeasonApply">Apply now</button></div>';
    qs('#bfSeasonApply', host).addEventListener('click', function () { set('equip_cap', ''); applyTheme(); toast('Seasonal cap applied!'); R.seasonal(host); });
  };

  /* 9 - ship or sink */
  R.ship = function (host) {
    var list = animeList(), a = list[Math.floor(Math.random() * list.length)], b = list[Math.floor(Math.random() * list.length)];
    while (b === a && list.length > 1) b = list[Math.floor(Math.random() * list.length)];
    var good = ['Official rivals to lovers, obviously.', 'The crossover we did not ask for but need.', 'Their power levels finally balance out.', 'One plot armor is enough for both.'];
    var bad = ['One would steal the other\'s spotlight.', 'Too much trauma for one team.', 'The intern who wrote this gets it.', 'They would argue over who leads the squad.'];
    host.innerHTML = '<p class="bf-note">Two random anime walk into a bar. Do they make a duo?</p>' +
      '<div class="bf-ship-card"><div class="bf-anime">' + a + '</div><div class="bf-vs">VS</div><div class="bf-anime">' + b + '</div></div>' +
      '<div class="bf-row"><button class="bf-btn bf-gold" id="bfShipYes">Ship it</button><button class="bf-btn bf-danger" id="bfShipNo">Sink it</button>' +
      '<button class="bf-btn" id="bfShipNew">New pair</button></div><p class="bf-note" id="bfShipResult"></p>';
    function result(ok) {
      var arr = ok ? good : bad;
      qs('#bfShipResult', host).textContent = (ok ? 'SHIPPED: ' : 'SUNK: ') + arr[Math.floor(Math.random() * arr.length)];
      addPoints(10); confetti(ok ? 30 : 12);
    }
    qs('#bfShipYes', host).addEventListener('click', function () { result(true); });
    qs('#bfShipNo', host).addEventListener('click', function () { result(false); });
    qs('#bfShipNew', host).addEventListener('click', function () { R.ship(host); });
  };

  /* 10 - tier list time capsule */
  function tierSnapshot() {
    var out = {};
    try {
      var raw = localStorage.getItem('tier_v2');
      if (raw) {
        out['tier_v2'] = raw;
        var s = JSON.parse(raw);
        if (s && s.tiers) out['assignments'] = JSON.stringify(s.tiers);
      }
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (/tier/i.test(k) && !out[k]) out[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    return out;
  }
  R.capsule = function (host) {
    var caps = get('capsules', []);
    function render() {
      var html = '<p class="bf-note">Save a dated snapshot of your current tier list. Compare it later to see what changed.</p>' +
        '<div class="bf-row"><button class="bf-btn bf-gold" id="bfCapSave">Save snapshot</button></div>';
      if (!caps.length) html += '<p class="bf-note">No snapshots yet.</p>';
      caps.slice().reverse().forEach(function (c, i) {
        html += '<div class="bf-capsule"><span class="bf-info"><b>' + c.date + '</b><small>' + Object.keys(c.data).length + ' tier keys saved</small></span>' +
          '<button class="bf-btn" data-cap-cmp="' + (caps.length - 1 - i) + '">Compare</button>' +
          '<button class="bf-btn bf-danger" data-cap-del="' + (caps.length - 1 - i) + '">Delete</button></div>';
      });
      html += '<p class="bf-note" id="bfCapDiff"></p>';
      host.innerHTML = html;
      qs('#bfCapSave', host).addEventListener('click', function () {
        caps.push({ date: new Date().toLocaleString(), data: tierSnapshot() }); set('capsules', caps); toast('Snapshot saved!'); render();
      });
      qsa('[data-cap-del]', host).forEach(function (b) {
        b.addEventListener('click', function () { caps.splice(parseInt(b.getAttribute('data-cap-del'), 10), 1); set('capsules', caps); render(); });
      });
      qsa('[data-cap-cmp]', host).forEach(function (b) {
        b.addEventListener('click', function () {
          var i = parseInt(b.getAttribute('data-cap-cmp'), 10), cur = tierSnapshot(), old = caps[i].data;
          var keys = {}, changed = 0;
          Object.keys(cur).concat(Object.keys(old)).forEach(function (k) { keys[k] = 1; });
          Object.keys(keys).forEach(function (k) { if (cur[k] !== old[k]) changed++; });
          qs('#bfCapDiff', host).textContent = changed === 0 ? 'No differences found.' : changed + ' tier key(s) changed since ' + caps[i].date + '.';
        });
      });
    }
    render();
  };

  /* 11 - hidden stickman hunt */
  R.hunt = function (host) {
    var target = Math.floor(Math.random() * 36), left = 20, timer = null;
    host.innerHTML = '<p class="bf-note">Find the odd stickman before time runs out. Win: +40 points.</p>' +
      '<div class="bf-row"><span id="bfHuntTime" class="bf-points">' + left + 's</span><button class="bf-btn" id="bfHuntNew">New game</button></div>' +
      '<div class="bf-hunt" id="bfHuntGrid"></div><p class="bf-note" id="bfHuntResult"></p>';
    var grid = qs('#bfHuntGrid', host);
    for (var i = 0; i < 36; i++) {
      (function (n) {
        var b = document.createElement('button');
        b.textContent = n === target ? '\uD83D\uDE0E' : '\uD83D\uDE42';
        b.addEventListener('click', function () {
          if (n === target) { b.classList.add('bf-hit'); clearInterval(timer); qs('#bfHuntResult', host).textContent = 'Found it! +40 points'; addPoints(40); confetti(40); }
          else qs('#bfHuntResult', host).textContent = 'Nope, keep looking!';
        });
        grid.appendChild(b);
      })(i);
    }
    timer = setInterval(function () {
      left--; var t = qs('#bfHuntTime', host); if (t) t.textContent = left + 's';
      if (left <= 0) { clearInterval(timer); var r = qs('#bfHuntResult', host); if (r) r.textContent = 'Time up! The cool one was #' + (target + 1); }
    }, 1000);
    activeTimer = timer;
    qs('#bfHuntNew', host).addEventListener('click', function () { clearInterval(timer); R.hunt(host); });
  };

  /* 12 - mood forecast */
  R.mood = function (host) {
    var m = moodOfDay();
    host.innerHTML = '<p class="bf-note">Today\'s vibe, derived from the date. It tints the extras panel and the stickmen caps.</p>' +
      '<div class="bf-ship-card"><div style="font-size:1.6rem">' + m.genre + '</div><div class="bf-anime">' + m.name + '</div>' +
      '<p class="bf-note">' + m.line + '</p><div class="bf-vs">Accent: ' + m.accent + ' &nbsp; Cap: ' + m.cap + '</div></div>' +
      '<div class="bf-row"><button class="bf-btn" id="bfMoodNext">Try another mood</button></div>';
    qs('#bfMoodNext', host).addEventListener('click', function () {
      var cur = get('moodOverride', dayIndex() % MOODS.length);
      set('moodOverride', (cur + 1) % MOODS.length); applyTheme(); toast('Mood changed!'); R.mood(host);
    });
  };

  /* ---- launcher + views ---- */
  var FEATURES = [
    { id: 'shop', emoji: '\uD83D\uDE0E', name: 'Wardrobe Shop', desc: 'Spend points on caps & glasses', fn: R.shop },
    { id: 'comic', emoji: '\uD83D\uDCF8', name: 'Comic Strip', desc: '3-panel stickman comic to PNG', fn: R.comic },
    { id: 'speech', emoji: '\uD83D\uDDE3\uFE0F', name: 'Talking Stickmen', desc: 'Click a stickman, hear it speak', fn: R.speech },
    { id: 'dance', emoji: '\uD83D\uDC83', name: 'Dance Party', desc: 'Make the whole crew dance', fn: R.dance },
    { id: 'bingo', emoji: '\uD83D\uDDD3\uFE0F', name: 'Anime Bingo', desc: '5x5 card from your anime list', fn: R.bingo },
    { id: 'roast', emoji: '\uD83D\uDD25', name: 'Roast My Tier List', desc: 'AI humor about your rankings', fn: R.roast },
    { id: 'konami', emoji: '\uD83C\uDF08', name: 'Secret Code', desc: 'Rainbow stickmen easter egg', fn: R.konami },
    { id: 'seasonal', emoji: '\uD83C\uDF83', name: 'Seasonal Skins', desc: 'Holiday & seasonal cap colors', fn: R.seasonal },
    { id: 'ship', emoji: '\uD83D\uDC96', name: 'Ship or Sink', desc: 'Two anime, one verdict', fn: R.ship },
    { id: 'capsule', emoji: '\uD83D\uDDC3', name: 'Tier Time Capsule', desc: 'Save & compare tier snapshots', fn: R.capsule },
    { id: 'hunt', emoji: '\uD83D\uDE42', name: 'Hidden Stickman', desc: 'Spot the odd one before time runs out', fn: R.hunt },
    { id: 'mood', emoji: '\uD83C\uDF1F', name: 'Mood Forecast', desc: 'Daily anime vibe + theme colors', fn: R.mood }
  ];

  var modal, view;
  function home() {
    if (activeTimer) { clearInterval(activeTimer); activeTimer = null; }
    qs('#bfHeadTitle', modal).textContent = '✨ Extras';
    qs('#bfBack', modal).style.display = 'none';
    view.innerHTML = '<div class="bf-grid">' + FEATURES.map(function (f) {
      return '<button class="bf-card" data-feature="' + f.id + '"><span class="bf-emoji">' + f.emoji + '</span><b>' + f.name + '</b><span>' + f.desc + '</span></button>';
    }).join('') + '</div>';
    qsa('[data-feature]', view).forEach(function (b) {
      b.addEventListener('click', function () {
        var f = FEATURES.filter(function (x) { return x.id === b.getAttribute('data-feature'); })[0];
        if (activeTimer) { clearInterval(activeTimer); activeTimer = null; }
        qs('#bfHeadTitle', modal).textContent = f.emoji + ' ' + f.name;
        qs('#bfBack', modal).style.display = '';
        f.fn(view);
      });
    });
  }
  function boot() {
    modal = document.createElement('div');
    modal.className = 'bf-modal';
    modal.innerHTML = '<div class="bf-box"><div class="bf-head"><span class="bf-title" id="bfHeadTitle">✨ Extras</span>' +
      '<span><button class="bf-back" id="bfBack" style="display:none">← Back</button> <button class="bf-close" id="bfClose">✕</button></span></div>' +
      '<div id="bfView"></div></div>';
    document.body.appendChild(modal);
    view = qs('#bfView', modal);
    qs('#bfClose', modal).addEventListener('click', function () { modal.classList.remove('bf-open'); if (activeTimer) { clearInterval(activeTimer); activeTimer = null; } });
    qs('#bfBack', modal).addEventListener('click', home);
    modal.addEventListener('click', function (e) { if (e.target === modal) { modal.classList.remove('bf-open'); if (activeTimer) { clearInterval(activeTimer); activeTimer = null; } } });

    var btn = document.createElement('button');
    btn.className = 'bf-launch'; btn.id = 'bfLaunch'; btn.textContent = '✨ Extras';
    btn.addEventListener('click', function () { modal.classList.add('bf-open'); home(); });
    document.body.appendChild(btn);

    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button');
      if (b && /play\s*again/i.test(b.textContent || '')) { addPoints(15); toast('+15 points — game legend!'); }
    });

    document.body.classList.toggle('bf-dancing', !!get('dance', false));
    applyTheme();
  }

  window.BonusFeatures = {
    speak: speak,
    capColor: capColor,
    shadesColor: shadesColor,
    dancing: function () { return !!get('dance', false); },
    mood: moodOfDay,
    toast: toast,
    confetti: confetti
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
