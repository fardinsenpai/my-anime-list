/* ══════════════════════════════════════════════════════════════════════
   ANIME WEB GAMES
   Fourteen games built from the site's own list (and from AniList for the
   character art), so the hub works offline too.

   Every game asks a signed-in visitor for a player name once, keeps the
   score locally and only sends it to Supabase when it breaks into the top
   three of that game.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* Where this file itself was served from. Captured while the tag is still
     being parsed, because after that document.currentScript is gone - it is
     what keeps relative data fetches working when a deep link has already
     pushed the path to /games/<name>. */
  var SITE_BASE = (function () {
    var s = document.currentScript;
    if (s && s.src) return s.src.replace(/[^/]*$/, '');
    return './';
  })();

  var SUPABASE_URL = 'https://ldzlefdklcgvqcbqibtt.supabase.co';
  var SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkemxlZmRrbGNndnFjYnFpYnR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwMzk1OTAsImV4cCI6MjA5NjYxNTU5MH0.X3TGuLIpjrnPXMgCv4ZKIIjB6pItPgkdebf4JPdhuYs';
  var SCORES = 'game_scores';
  var PLAYERS = 'game_players';
  var PLAYER_KEY = 'game_player_v1';

  var db = null;
  var player = null;
  var charPool = null;
  /* pass-and-play / play-with-friends state */
  var match = null;
  var primaryPlayer = null;
  var preserveMatchOnStart = false;
  var roomSeries = null;
  var roomEventOff = null, roomFinalTimer = null, roomFinishNoticeTimer = null;
  var roomGameAction = null;
  var miniGameTimeouts = [], miniGameIntervals = [];
  var agHubScrollY = 0;
  var stickResumeTimer = null;
  var GREEN_STICK_COLORS = ['#22ff88', '#00e5ff', '#ffd700', '#8a5cff', '#ff9f43', '#4da6ff'];
  var greenStickColor = GREEN_STICK_COLORS[0];

  /* Force an instant scroll even when a stylesheet sets scroll-behavior:smooth */
  function jumpScroll(y) {
    var root = document.documentElement;
    var old = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    try { window.scrollTo(0, y); } catch (e) {}
    root.style.scrollBehavior = old;
  }
  function resumeStickmenSoon() {
    if (stickResumeTimer) clearTimeout(stickResumeTimer);
    stickResumeTimer = setTimeout(function () {
      stickResumeTimer = null;
      try { if (window.Stickmen && window.Stickmen.resume) window.Stickmen.resume(); } catch (e) {}
    }, 3000);
  }

  function scheduleMiniTimeout(callback, delay) {
    var timer = setTimeout(function () {
      miniGameTimeouts = miniGameTimeouts.filter(function (id) { return id !== timer; });
      callback();
    }, delay);
    miniGameTimeouts.push(timer);
    return timer;
  }
  function scheduleMiniInterval(callback, delay) {
    var timer = setInterval(callback, delay);
    miniGameIntervals.push(timer);
    return timer;
  }
  function clearMiniGameTimers() {
    miniGameTimeouts.forEach(function (timer) { clearTimeout(timer); });
    miniGameIntervals.forEach(function (timer) { clearInterval(timer); });
    miniGameTimeouts = [];
    miniGameIntervals = [];
  }

  /* ─────────────────────────────────────────── helpers */
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined && html !== null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  /* Online room sync: every player in a Play Online / competitive room derives
     the exact same question stream from the shared room id + game slot. The
     seeded PRNG is only active while an online room series is running. */
  var roomRng = null, roomRngState = 0, roomRngKey = '';
  function roomSeedString() {
    try {
      var id = (window.GameRooms && typeof window.GameRooms.currentRoom === 'function' && window.GameRooms.currentRoom()) || '';
      if (!id || !roomSeries) return '';
      var key = roomSeries.currentKey || (roomSeries.games && roomSeries.games[roomSeries.index]) || '';
      return String(id) + ':' + String(roomSeries.index || 0) + ':' + String(key);
    } catch (e) { return ''; }
  }
  function seedRoomRng(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    roomRngState = h >>> 0;
    roomRngKey = str;
    roomRng = function () {
      roomRngState = (roomRngState + 0x6D2B79F5) >>> 0;
      var t = roomRngState;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function syncRoomRng() {
    var key = roomSeedString();
    if (!key) return false;
    if (key !== roomRngKey) seedRoomRng(key);
    return true;
  }
  function rnd() {
    if (syncRoomRng()) return roomRng();
    return Math.random();
  }
  function resetRoomRng() { roomRngKey = ''; roomRng = null; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  var AgBot = {
    delay: function (min, max) { return (min || 500) + Math.random() * ((max || 1100) - (min || 500)); },
    choose: function (good, bad, accuracy) {
      return Math.random() < (accuracy == null ? 0.72 : accuracy) ? good : bad;
    }
  };
  window.AgBot = AgBot;
  var ANIME_ASSET_CACHE = 'fardin-anime-assets-v1';
  var animeAssetCache = {};
  try { animeAssetCache = JSON.parse(localStorage.getItem(ANIME_ASSET_CACHE) || '{}') || {}; } catch (e) {}

  var animeAssetService = {
    cacheKey: ANIME_ASSET_CACHE,
    save: function () {
      try { localStorage.setItem(ANIME_ASSET_CACHE, JSON.stringify(animeAssetCache)); } catch (e) {}
    },
    fetchCharacters: function (limit) {
      limit = limit || 25;
      if (animeAssetCache.characters && animeAssetCache.characters.length) {
        return Promise.resolve(animeAssetCache.characters.slice(0, limit));
      }
      var sources = [
        animeAssetService.aniListCharacters(limit),
        animeAssetService.fetchNeko(Math.min(10, limit)),
        fetch('https://api.jikan.moe/v4/top/characters?limit=' + limit)
          .then(function (res) { return res.ok ? res.json() : null; })
          .then(function (data) {
            return data && data.data ? data.data.map(function (item) {
              return item.images && item.images.webp ? item.images.webp.image_url : '';
            }).filter(Boolean) : [];
          }).catch(function () { return []; })
      ];
      return Promise.all(sources).then(function (groups) {
        var urls = [];
        groups.forEach(function (group) {
          (group || []).forEach(function (url) { if (url && urls.indexOf(url) === -1) urls.push(url); });
        });
        if (!urls.length) return [];
        animeAssetCache.characters = urls;
        animeAssetService.save();
        return urls.slice(0, limit);
      });
    },
    fetchScenes: function (limit) {
      limit = limit || 25;
      if (animeAssetCache.scenes && animeAssetCache.scenes.length) {
        return Promise.resolve(animeAssetCache.scenes.slice(0, limit));
      }
      var sources = [
        animeAssetService.aniListBanners(limit),
        fetch('https://api.jikan.moe/v4/top/anime?limit=' + limit)
          .then(function (res) { return res.ok ? res.json() : null; })
          .then(function (data) {
            return data && data.data ? data.data.map(function (item) {
              var trailer = item.trailer && item.trailer.images;
              return trailer && trailer.maximum_image_url ? trailer.maximum_image_url :
                (item.images && item.images.webp ? item.images.webp.large_image_url : '');
            }).filter(Boolean) : [];
          }).catch(function () { return []; })
      ];
      return Promise.all(sources).then(function (groups) {
        var urls = [];
        groups.forEach(function (group) {
          (group || []).forEach(function (url) { if (url && urls.indexOf(url) === -1) urls.push(url); });
        });
        if (!urls.length) return [];
        animeAssetCache.scenes = urls;
        animeAssetService.save();
        return urls.slice(0, limit);
      });
    },
    aniListCharacters: function (limit) {
      limit = limit || 25;
      if (animeAssetCache.anilistCharacters && animeAssetCache.anilistCharacters.length) {
        return Promise.resolve(animeAssetCache.anilistCharacters.slice(0, limit));
      }
      var query = 'query ($n: Int) { Page(page: 1, perPage: $n) { characters(sort: POPULARITY_DESC) { nodes { image { large } } } } }';
      return fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query: query, variables: { n: limit } })
      }).then(function (res) { return res.ok ? res.json() : null; }).then(function (json) {
        var nodes = json && json.data && json.data.Page && json.data.Page.characters && json.data.Page.characters.nodes || [];
        var urls = nodes.map(function (node) { return node.image && node.image.large || ''; }).filter(Boolean);
        if (urls.length) { animeAssetCache.anilistCharacters = urls; animeAssetService.save(); }
        return urls;
      }).catch(function () { return []; });
    },
    aniListBanners: function (limit) {
      limit = limit || 25;
      if (animeAssetCache.anilistBanners && animeAssetCache.anilistBanners.length) {
        return Promise.resolve(animeAssetCache.anilistBanners.slice(0, limit));
      }
      var query = 'query ($n: Int) { Page(page: 1, perPage: $n) { media(type: ANIME, sort: POPULARITY_DESC) { bannerImage coverImage { extraLarge } } } }';
      return fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query: query, variables: { n: limit } })
      }).then(function (res) { return res.ok ? res.json() : null; }).then(function (json) {
        var media = json && json.data && json.data.Page && json.data.Page.media || [];
        var urls = media.map(function (m) { return m.bannerImage || (m.coverImage && m.coverImage.extraLarge) || ''; }).filter(Boolean);
        if (urls.length) { animeAssetCache.anilistBanners = urls; animeAssetService.save(); }
        return urls;
      }).catch(function () { return []; });
    },
    fetchNeko: function (amount) {
      amount = amount || 10;
      if (animeAssetCache.neko && animeAssetCache.neko.length) {
        return Promise.resolve(animeAssetCache.neko.slice(0, amount));
      }
      return fetch('https://nekos.best/api/v2/neko?amount=' + amount)
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          var urls = data && data.results ? data.results.map(function (item) { return item.url; }).filter(Boolean) : [];
          if (!urls.length) return [];
          animeAssetCache.neko = urls;
          animeAssetService.save();
          return urls;
        }).catch(function () { return []; });
    },
    whenReady: function () {
      if (animeAssetService._ready) return animeAssetService._ready;
      animeAssetService._ready = Promise.all([
        animeAssetService.fetchCharacters(25),
        animeAssetService.fetchScenes(25),
        animeAssetService.fetchNeko(10)
      ]).catch(function () { return []; });
      return animeAssetService._ready;
    },
    fallback: function (item) {
      if (item) {
        if (item.image) return item.image;
        if (item.poster) return item.poster;
        if (item.character && item.character.image) return item.character.image;
      }
      var list = animeAssetCache.characters || [];
      return list.length ? list[Math.floor(Math.random() * list.length)] : '';
    },
    img: function (src, alt, cls) {
      var safeAlt = esc(alt || 'Anime artwork');
      var safeClass = esc(cls || '');
      var fallback = animeAssetCache.characters && animeAssetCache.characters[0]
        ? animeAssetCache.characters[0] : '';
      return '<img class="' + safeClass + '" src="' + esc(src || fallback) + '" alt="' + safeAlt +
        '" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'' +
        esc(fallback || 'Assets/logo.png') + '\';this.closest(&quot;.ag-anime-image&quot;)?.classList.add(&quot;is-fallback&quot;)">';
    }
  };
  window.animeAssetService = animeAssetService;
  var QUESTION_HISTORY_KEY = 'fardin_game_question_history_v1';
  var recentQuestionKeys = [];
  try {
    var savedQuestionKeys = JSON.parse(localStorage.getItem(QUESTION_HISTORY_KEY) || '[]');
    if (Array.isArray(savedQuestionKeys)) recentQuestionKeys = savedQuestionKeys.slice(0, 30);
  } catch (e) {}
  function questionKey(value) {
    return String(value == null ? '' : value).toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function rememberQuestion(value) {
    var key = questionKey(value);
    if (!key) return;
    recentQuestionKeys = [key].concat(recentQuestionKeys.filter(function (old) { return old !== key; })).slice(0, 30);
    try { localStorage.setItem(QUESTION_HISTORY_KEY, JSON.stringify(recentQuestionKeys)); } catch (e) {}
  }
  function questionIsRecent(value) {
    var key = questionKey(value);
    return !!key && recentQuestionKeys.indexOf(key) !== -1;
  }
  function pickQuestion(pool, keyOf) {
    if (!pool || !pool.length) return null;
    keyOf = keyOf || function (item) { return item; };
    /* Online rooms ignore each device's local history so every player gets
       the exact same question from the shared seeded stream. */
    if (syncRoomRng()) {
      var roomChosen = pick(pool);
      if (roomChosen != null) rememberQuestion(keyOf(roomChosen));
      return roomChosen;
    }
    var fresh = pool.filter(function (item) { return !questionIsRecent(keyOf(item)); });
    if (!fresh.length) fresh = pool.filter(function (item) { return questionKey(keyOf(item)) !== recentQuestionKeys[0]; });
    var chosen = pick(fresh.length ? fresh : pool);
    if (chosen != null) rememberQuestion(keyOf(chosen));
    return chosen;
  }
  function pickQuestionSet(pool, count, keyOf) {
    var remaining = (pool || []).slice(), out = [];
    keyOf = keyOf || function (item) { return item; };
    var inRoom = syncRoomRng();
    while (remaining.length && out.length < count) {
      var fresh = remaining.filter(function (item) { return !questionIsRecent(keyOf(item)); });
      if (!fresh.length) fresh = remaining.filter(function (item) { return questionKey(keyOf(item)) !== recentQuestionKeys[0]; });
      var chosen = pick(inRoom || !fresh.length ? remaining : fresh);
      out.push(chosen);
      rememberQuestion(keyOf(chosen));
      remaining.splice(remaining.indexOf(chosen), 1);
    }
    return out;
  }
  window.pickRecentAnimeQuestion = pickQuestion;
  window.rememberAnimeQuestion = rememberQuestion;

  /* True or False is only a game when the truth is split down the middle.
     The facts file is mostly true statements, so shuffling it and taking ten
     used to hand the player a run of nearly all TRUE claims. This builder
     draws half TRUE and half FALSE from two separate pools and only then
     shuffles the round. */
  function balancedFactRound(all, n) {
    n = n || 10;
    var truths = [], lies = [], seen = {};
    (all || []).forEach(function (f) {
      if (!f || !f[0]) return;
      var key = String(f[0]).trim().toLowerCase();
      if (seen[key]) return;
      seen[key] = 1;
      (f[1] ? truths : lies).push(f);
    });
    var wantFalse = Math.ceil(n / 2);
    var out = lies.length
      ? shuffle(lies.slice()).slice(0, Math.min(wantFalse, lies.length))
      : [];
    var wantTrue = n - out.length;
    out = out.concat(shuffle(truths.slice()).slice(0, Math.min(wantTrue, truths.length)));
    /* a tiny pool could still leave the round short — top it up from either side */
    if (out.length < n) {
      var rest = shuffle(truths.concat(lies).filter(function (f) { return out.indexOf(f) === -1; }));
      out = out.concat(rest.slice(0, n - out.length));
    }
    return shuffle(out);
  }

  /* ── answers are judged kindly: spaces, punctuation and small spelling
        mistakes never lose a point ───────────────────────────────────── */
  function norm(s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }
  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      for (j = 0; j <= b.length; j++) prev[j] = cur[j];
    }
    return prev[b.length];
  }
  // Canonical character name → list of acceptable aliases / display names
  var CHARACTER_ALIASES = {
    // Naruto characters
    'naruto uzumaki': ['naruto', 'uzumaki', 'naruto uzumaki'],
    'naruto': ['naruto uzumaki', 'uzumaki'],
    'sasuke uchiha': ['sasuke', 'uchiha'],
    'sasuke': ['sasuke uchiha', 'uchiha'],
    'sakura haruno': ['sakura', 'haruno'],
    'sakura': ['sakura haruno', 'haruno'],
    'madara uchiha': ['madara', 'uchiha'],
    'obito uchiha': ['obito', 'uchiha'],
    'minato namikaze': ['minato', 'fourth hokage', 'yellow flash'],
    'minato': ['minato namikaze', 'fourth hokage'],
    'jiraiya': ['pervy sage', 'jirayia'],
    'kakashi hatake': ['kakashi', 'hatake', 'copy nin'],
    'kakashi': ['kakashi hatake', 'hatake'],
    'itachi uchiha': ['itachi', 'uchiha'],
    'light yagami': ['light', 'yagami'],
    'ryuk': ['ryuk'],
    'mikasa ackerman': ['mikasa', 'ackerman'],
    'eren yeager': ['eren', 'yeager'],
    'armin arlert': ['armin', 'arlert'],
    'levir rennwald': ['levi', 'rivai'],
    'levi ackerman': ['levi', 'rivai'],
    'kyojuro rengoku': ['rengoku'],
    'zenitsu agatsuma': ['zenitsu'],
    'inosuke hashibira': ['inosuke'],
    'tanjiro kamado': ['tanjiro', 'kamado'],
    'nezuko kamado': ['nezuko'],
    'saitama': ['one punch man', 'caped baldy'],
    'son goku': ['goku', 'dragon ball'],
    'vegeta': ['vegeta'],
    'piccolo': ['piccolo'],
    'frieren': ['frieren'],
    'subaru natsuki': ['subaru'],
    'rem': ['rem'],
    'karen kuzuryuu': ['kaede'],
    'shoyo hinata': ['hinata'],
    'izuku midoriya': ['deku', 'midoriya'],
    'katsuki bakugo': ['bakugo'],
    'toshinori yagi': ['all might', 'allmight'],
    'rohan kishibe': ['rohan'],
    'jotaro kujo': ['jotaro'],
    'dio brando': ['dio'],
    'joseph joestar': ['joseph', 'joJo'],
    'monkey d luffy': ['luffy'],
    'roronoa zoro': ['zoro', 'roronoa', 'pirate hunter'],
    'nami': ['cat burglar'],
    'usagi tsukino': ['sailor moon'],
    'kinjiro de go': [],
  };

  function norm(s) {
    if (s == null) return '';
    return String(s)
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function answerMatches(input, accepted, alt) {
    var a = norm(input);
    if (!a) return false;

    // 1. Exact match against accepted or alt
    var list = [accepted].concat(alt || []);
    for (var i = 0; i < list.length; i++) {
      var b = norm(list[i]);
      if (!b) continue;
      if (a === b) return true;
    }

    // 2. Fuzzy match (partial word removal, Levenshtein)
    list = [accepted].concat(alt || []);
    for (var i = 0; i < list.length; i++) {
      var b = norm(list[i]);
      if (!b) continue;
      if (a.replace(/\s+/g, '') === b.replace(/\s+/g, '')) return true;
      if (b.length >= 4 && a.length >= 4 && (a.indexOf(b) > -1 || b.indexOf(a) > -1)) return true;
      /* Short answers (like the single-letter "L") must match exactly —
         a tolerance of 1 would accept any one-character guess. */
      var max = b.length >= 10 ? 3 : b.length >= 6 ? 2 : b.length >= 4 ? 1 : 0;
      if (Math.abs(a.length - b.length) <= max && levenshtein(a, b) <= max) return true;
    }

    // 3. Alias dictionary lookup — check aliases in both directions between the
    //    input and every accepted answer. (Previously this looked up the input's
    //    own alias list and compared it to the input, so aliases never matched.)
    var aNorm = norm(a);
    for (var m = 0; m < list.length; m++) {
      var candidateNorm = norm(list[m]);
      if (candidateNorm && aliasMatches(aNorm, candidateNorm)) return true;
    }

    // 4. Prefix matching against the accepted answer only (e.g. "naruto" for
    //    "Naruto Shippuden", or "aot" for "Attack on Titan"). Never accept an
    //    answer just because it shares a prefix with an unrelated title.
    for (var n = 0; n < list.length; n++) {
      var bTitle = norm(list[n]);
      if (bTitle && isAnimeTitlePrefix(aNorm, bTitle)) return true;
    }

    return false;
  }

  function aliasMatches(inputNorm, candidateNorm) {
    if (!inputNorm || !candidateNorm) return false;
    var aliases = CHARACTER_ALIASES[candidateNorm];
    if (aliases) {
      for (var i = 0; i < aliases.length; i++) {
        if (norm(aliases[i]) === inputNorm) return true;
      }
    }
    var reverse = CHARACTER_ALIASES[inputNorm];
    if (reverse) {
      for (var j = 0; j < reverse.length; j++) {
        if (norm(reverse[j]) === candidateNorm) return true;
      }
    }
    return false;
  }

  // Check whether the answer is a valid short form / prefix of this exact candidate title
  function isAnimeTitlePrefix(inputNorm, candidateNorm) {
    if (!inputNorm || !candidateNorm) return false;
    if (inputNorm.length < 3) return false;
    if (candidateNorm.indexOf(inputNorm + ' ') === 0) return true;
    if (inputNorm.indexOf(candidateNorm + ' ') === 0) return true;
    var shortForms = {
      'aot': 'attack on titan',
      'mha': 'my hero academia',
      'bnha': 'my hero academia',
      'opm': 'one punch man',
      'fmab': 'fullmetal alchemist',
      'hxh': 'hunter x hunter',
      'kny': 'demon slayer',
      'snk': 'attack on titan'
    };
    var expanded = shortForms[inputNorm];
    if (expanded && (candidateNorm === expanded || candidateNorm.indexOf(expanded + ' ') === 0)) return true;
    return false;
  }

  /* ─────────────────────────────────────────── the game list */
  var GAMES = [
    { key: 'quest', title: 'Anime Quest', icon: '🎯', tag: 'TRIVIA',
      desc: 'Ten trivia questions about the anime you pick. Earn a rank from F to SSS and download your certificate.' },
    { key: 'tournament', title: 'Anime Tournament', icon: '🏆', tag: 'BRACKET',
      desc: 'Draft a roster, pick a genre and auto-simulate the whole bracket until a champion is crowned.' },
    { key: 'card', title: 'Guess the Anime', icon: '🕵️', tag: 'CLUES',
      desc: 'Five clues, ten points. Every extra clue costs points - and the first clue is nearly impossible.' },
    { key: 'character', title: 'Guess the Character', icon: '👤', tag: 'SHADOW',
      desc: 'A face in the dark. Type the name - the art comes straight from AniList.' },
    /* ═══════════ NEW GUESS GAMES ═══════════ */
    { key: 'dialogue', title: 'Guess the Dialogue', icon: '🎙️', tag: 'DIALOGUE',
      desc: 'A famous anime line appears in English, Japanese or Hindi. Guess which character spoke it in five rounds.' },
    { key: 'animewords', title: 'Anime in Words', icon: '🧩', tag: 'CLUE WORDS',
      desc: 'One special clue word, one anime title. 400+ curated words from easy to very hard - search your answer.' },
    { key: 'nameanime', title: 'Name of an Anime', icon: '🎬', tag: 'PROMPTS',
      desc: 'Random prompts: starting letter, ending letter, word count, common words or numbers. Skip shows only the top 3.' },
    { key: 'emoji', title: 'Emoji Anime', icon: '😀', tag: 'EMOJIS',
      desc: 'Three little pictures stand in for a whole series. Type the anime.' },
    { key: 'truefalse', title: 'True or False', icon: '⚖️', tag: 'FACTS',
      desc: 'Ten statements about the list - half of them are lies. Spot every one.' },
    { key: 'scramble', title: 'Title Scramble', icon: '🔀', tag: 'SCRAMBLE',
      desc: 'The anime title comes back in pieces. Put it back together.' },
    { key: 'initials', title: 'Initials Challenge', icon: '🔤', tag: 'INITIALS',
      desc: 'The first letters of the title, a genre and a year. Name it.' },
    { key: 'memory', title: 'Anime Memory', icon: '🃏', tag: 'MEMORY',
      desc: 'Twelve cards, six pairs of anime. Find them all before the clock runs out.' },
    { key: 'timeline', title: 'Timeline Rush', icon: '📅', tag: 'TIMELINE',
      desc: 'Five anime, one order. Put them on the timeline from oldest to newest.' },
    { key: 'fight', title: 'Anime Duel Rush', icon: '👊', tag: 'ACTION',
      desc: 'Pick your fighter, watch the power bar and land the hit in the perfect window.' },
    { key: 'power', title: 'Strongest Round', icon: '🏋️', tag: 'POWER',
      desc: 'Two anime, one bracket. Who wins the power fight? Ten rounds of bracket action.' },
    { key: 'genre', title: 'Genre Rush', icon: '🏷️', tag: 'QUICK',
      desc: 'Fifteen seconds a card. Which genre does this anime belong to?' },
    { key: 'arcade', title: 'Action Arcade', icon: '🕹️', tag: 'ITCH.IO',
      desc: 'Real action and anime games from itch.io, playable right here. Some come with their source code.' },
    /* ═══════════ 2-PLAYER MINI-GAMES ═══════════ */
    { key: 'relic', title: 'Anime Relic Sea Battle', icon: '🔮', tag: 'SEA BATTLE',
      desc: 'Battleship with anime relics. Hide 5 relics on your grid, then take turns to aim and sink the rival fleet. A hit lets you fire again; first to destroy all 5 wins!' },
    { key: 'tug', title: 'Chakra Tug of War', icon: '🪢', tag: 'TAP',
      desc: 'Rapid-tap duel. Pull the chakra meter past the opponent’s threshold to win!' },
    { key: 'kunai', title: 'Kunai Reflex Duel', icon: '⚡', tag: 'REFLEX',
      desc: 'Wait for STRIKE! then tap first. Early taps penalize. Best of 5 rounds wins!' },
    { key: 'ttt', title: 'Anime Tic-Tac-Toe', icon: '⭕', tag: 'GRID',
      desc: 'Kunai vs Shuriken on a 3×3 grid. Your avatar vs the CPU or a rival in a smart Best-of-3 battle with glowing marks and instant rematch!' },
    { key: 'quote', title: 'Emoji & Quote Duel', icon: '💬', tag: 'QUOTE',
      desc: 'Race to identify a series from its emoji clue. Fastest right answer wins the round. Best of 7 wins!' },
    /* ═══════════ EXPANDED ANIME PLAYGROUND GAMES ═══════════ */
    { key: 'relicdash', title: 'Relic Dash: Card Arena', icon: '🏁', tag: 'BOARD',
      desc: 'One token each, tiles 1 to 80. Draw 3 cards, pick one: run, boost, swap or send your rival home.' },
    { key: 'auraseal', title: 'Aura Seal Reflex', icon: '🔴', tag: 'REFLEX',
      desc: 'Match two visible relics to their real auras or find the missing true-seal object.' },
    { key: 'twinorb', title: 'Twin Orb Relic Hunt', icon: '🫧', tag: 'SPEED',
      desc: 'Solo Common Item: two boxes of 7 real anime items, one match hidden in both. 5 rounds, no round time limit.' },
    { key: 'runegrid', title: 'Rune Grid Shatter', icon: '🧩', tag: 'PUZZLE',
      desc: 'Place 3x3 rune pieces on a 9x9 anime grid and clear rows, columns and regions.' },
    { key: 'ciphergrid', title: 'Cipher Grid: Anime Sudoku', icon: '9', tag: 'SUDOKU',
      desc: '9x9 Sudoku with 3 difficulties, red Life hearts, light-blue guides, hints and a one-time extra-lives rescue.' },
    { key: 'tenfold', title: 'Tenfold Pair Seal', icon: '🔟', tag: 'SUMS',
      desc: 'Clear equal numbers and pairs that sum to ten, with hints and add-number charges.' },
    { key: 'fatedice', title: 'Fate Dice: Combo Scroll', icon: '🎲', tag: 'DICE',
      desc: 'Hold and reroll five anime dice, then score every Yahtzee-style combo.' },
    { key: 'stampede', title: 'Stampede Surge: Beast & Blade', icon: '🐂', tag: 'DODGE',
      desc: 'Jump and dodge beast charges, ninja projectiles and eagle attacks from both lanes.' },
    { key: 'tripleseal', title: 'Triple Seal: Relic Triad', icon: '◆', tag: 'SET',
      desc: 'Claim a valid three-card set across color, shape, count and fill traits.' },
    { key: 'frameshift', title: 'Frame Shift: Anime Slide', icon: '🖼️', tag: 'SLIDE',
      desc: 'Slide the tiles to rebuild a famous anime scene. 3 sizes, time-points scoring, 3-second hints and fresh scene shuffles.' },
    { key: 'barrierclash', title: 'Barrier Clash: Brick Blast', icon: '🏐', tag: 'DUEL',
      desc: 'Drag your paddle, protect the lane and blast weak, strong and unbreakable seals.' },
    { key: 'quadseal', title: 'Quad Seal: 4-in-a-Row', icon: '7', tag: 'CONNECT',
      desc: 'Drop circular anime relic discs and connect four horizontally, vertically or diagonally.' }
  ];
  /* Card order requested by the owner:
     Guess the Character -> True or False
     Name of an Anime -> Tic-Tac-Toe, Sudoku, Frame Shift, 4-in-a-Row, Sea Battle */
  var GAME_ORDER = [
    'quest', 'tournament', 'card', 'character',
    'truefalse', 'dialogue', 'animewords', 'nameanime',
    'ttt', 'ciphergrid', 'frameshift', 'quadseal', 'relic',
    'emoji', 'scramble', 'initials', 'memory', 'timeline', 'fight',
    'power', 'genre', 'arcade', 'tug', 'kunai', 'quote',
    'relicdash', 'auraseal', 'twinorb', 'runegrid', 'tenfold',
    'fatedice', 'stampede', 'tripleseal', 'barrierclash'
  ];
  GAMES.sort(function (a, b) {
    var ai = GAME_ORDER.indexOf(a.key), bi = GAME_ORDER.indexOf(b.key);
    if (ai === -1) ai = 999; if (bi === -1) bi = 999;
    return ai - bi;
  });
  var gameCountLink = document.getElementById('gamesHubLink');
  if (gameCountLink) gameCountLink.setAttribute('data-game-count', String(GAMES.length));
  /* every game gets a drawn logo instead of an emoji */
  var GAME_ICONS = {
    quest: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="6"/><path d="M13.6 12.6a2.6 2.6 0 1 1 3.4 2.5c-.7.5-1 1-1 1.8"/><circle cx="16" cy="21" r=".9" fill="currentColor" stroke="none"/></svg>',
    tournament: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h14v6a7 7 0 0 1-14 0z"/><path d="M9 6H6v2a4 4 0 0 0 4 4"/><path d="M23 6h3v2a4 4 0 0 1-4 4"/><path d="M16 17v5"/><path d="M11 26h10"/><path d="M13 22h6"/></svg>',
    card: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="13" height="18" rx="2.5"/><path d="M8 12h5M8 16h3.5"/><circle cx="22" cy="20" r="5.5"/><path d="M26 24l3 3"/></svg>',
    character: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="9.5" r="5"/><path d="M6 27a10 10 0 0 1 20 0"/><path d="M12.5 12c1 1.8 6 1.8 7 0" opacity=".5"/></svg>',
    emoji: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="12"/><path d="M10.5 19.5a6.5 6.5 0 0 0 11 0"/><circle cx="12" cy="12.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="20" cy="12.5" r="1.4" fill="currentColor" stroke="none"/></svg>',
    truefalse: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M16 5v21"/><path d="M7 9h18"/><path d="M6 9l-2.5 7h5z"/><path d="M26 9l-2.5 7h5z"/><path d="M11 26h10"/></svg>',
    wordle: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="11" height="11" rx="2"/><rect x="17" y="5" width="11" height="11" rx="2" fill="currentColor" opacity=".28"/><rect x="4" y="18" width="11" height="11" rx="2"/><rect x="17" y="18" width="11" height="11" rx="2"/></svg>',
    scramble: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9h7M6 9l3.5 3.5"/><path d="M26 9h-7M26 9l-3.5 3.5"/><path d="M6 23h7M6 23l3.5-3.5"/><path d="M26 23h-7M26 23l-3.5-3.5"/></svg>',
    initials: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 23l4-14 4 14"/><path d="M7.2 18h5.6"/><path d="M18 23V9h3a4 4 0 0 1 0 8h-3"/></svg>',
    memory: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="12" height="16" rx="2.5"/><rect x="16" y="8" width="12" height="16" rx="2.5"/></svg>',
    timeline: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="12"/><path d="M16 9v7l5 3"/></svg>',
    fight: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 3L9 15h6l-3 10 11-13h-6z"/><path d="M6 24l3 3M26 24l-3 3"/></svg>',
    power: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 10v12M23 10v12M12 16h8"/><path d="M5 11v10M27 11v10"/></svg>',
    genre: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14L14 4l12 12-10 10z"/><circle cx="11.5" cy="10.5" r="1.7" fill="currentColor" stroke="none"/></svg>',
    dialogue: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="11" y="4" width="10" height="16" rx="5"/><path d="M7 15a9 9 0 0 0 18 0M16 24v4M11 28h10"/><path d="M4 11c1.5 1.5 1.5 4.5 0 6M28 11c-1.5 1.5-1.5 4.5 0 6" opacity=".6"/></svg>',
    animewords: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h22v14H14l-6 5v-5H5z"/><path d="M11 12h10M11 16h6"/><circle cx="24" cy="23" r="4"/><path d="M27 26l3 3"/></svg>',
    nameanime: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="24" height="18" rx="3"/><path d="M9 12h7M9 17h4M9 21h6"/><path d="M20 12l4 4-4 4M24 16h-5"/></svg>',
    arcade: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="12" width="25" height="16" rx="4"/><path d="M12 16v4M10 18h4"/><circle cx="21" cy="18" r="2.6"/></svg>',
    relic: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="10"/><path d="M6 22l8-8M26 22l-8-8"/><path d="M10 14l-2 8M22 14l2 8"/><circle cx="14" cy="10" r="4"/></svg>',
    tug: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16h20"/><path d="M10 20l4-10M22 20l-4-10"/><path d="M14 6l8 12"/><path d="M18 6l-8 12"/></svg>',
    kunai: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h20"/><path d="M14 16l6-10M20 16l-6-10"/><circle cx="16" cy="24" r="4"/></svg>',
    ttt: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 14l4-14 4 14"/><path d="M10 18h4"/><path d="M18 18h-4"/><circle cx="16" cy="10" r="4"/></svg>',
    quote: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="10"/><path d="M6 22l8-8M26 22l-8-8"/><text x="16" y="18" font-family="inherit" font-size="11" fill="currentColor" text-anchor="middle">Nani?!</text><text x="16" y="22" font-family="inherit" font-size="11" fill="currentColor" text-anchor="middle">GG!</text></svg>',
    relicdash: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 24h24"/><path d="M7 24V8M7 8h18v5H7"/><path d="M10 20l3-4 3 2 4-5 5 7"/><circle cx="10" cy="20" r="2" fill="currentColor" stroke="none"/><circle cx="20" cy="13" r="2" fill="currentColor" stroke="none"/></svg>',
    auraseal: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="10"/><circle cx="16" cy="16" r="5"/><path d="M16 2v4M16 26v4M2 16h4M26 16h4"/></svg>',
    twinorb: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="16" r="7"/><circle cx="22" cy="16" r="7"/><circle cx="16" cy="16" r="2.5" fill="currentColor" stroke="none"/><path d="M10 9v14M22 9v14"/></svg>',
    runegrid: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="24" height="24" rx="3"/><path d="M12 4v24M20 4v24M4 12h24M4 20h24"/></svg>',
    ciphergrid: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="24" height="24" rx="2"/><path d="M12 4v24M20 4v24M4 12h24M4 20h24"/><text x="16" y="11" font-family="Orbitron,sans-serif" font-size="7" text-anchor="middle" fill="currentColor" stroke="none">9</text></svg>',
    tenfold: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="5" width="22" height="22" rx="3"/><text x="16" y="21" font-family="Orbitron,sans-serif" font-size="16" font-weight="900" text-anchor="middle" fill="currentColor" stroke="none">10</text></svg>',
    fatedice: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="20" height="20" rx="4" transform="rotate(45 16 16)" fill="rgba(0,242,254,.08)"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="20" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="16" cy="16" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="20" cy="20" r="1.5" fill="currentColor" stroke="none"/></svg>',
    stampede: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 23l4-8 5-3 5 3 8-2"/><path d="M9 15l-3-5M14 12l-2-6M19 12l3-6M27 13l3-3"/><path d="M8 23v4M14 23v4M21 23v4M27 23v4"/><circle cx="23" cy="20" r="2.5"/></svg>',
    tripleseal: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4l11 19H5z"/><path d="M16 4v19M5 23l11-19 11 19"/><circle cx="16" cy="23" r="3" fill="currentColor" stroke="none"/></svg>',
    frameshift: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="24" height="24" rx="3"/><path d="M12 4v24M20 4v24M4 12h24M4 20h24"/><path d="M15 15l-4 4 4 4M17 17h5"/></svg>',
    barrierclash: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 25h18"/><path d="M8 7h16"/><circle cx="16" cy="16" r="4"/><path d="M10 20l-3-3M22 12l3-3"/></svg>',
    quadseal: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="7" width="22" height="20" rx="3"/><circle cx="10" cy="12" r="2.5"/><circle cx="16" cy="12" r="2.5"/><circle cx="22" cy="12" r="2.5"/><circle cx="10" cy="18" r="2.5"/><circle cx="16" cy="18" r="2.5"/><circle cx="22" cy="18" r="2.5"/><circle cx="10" cy="24" r="2.5"/><circle cx="16" cy="24" r="2.5"/><circle cx="22" cy="24" r="2.5"/></svg>'
  };

  var GAME_BY_KEY = {};
  GAMES.forEach(function (g) {
    g.svg = GAME_ICONS[g.key] || '';
    GAME_BY_KEY[g.key] = g;
  });
  /* These need a second player. Everything else can be played alone, so its
     primary button is labelled Solo Play instead of Play with Bot. */
  var TWO_PLAYER_GAMES = {
    relic: 1, tug: 1, kunai: 1, ttt: 1, quote: 1,
    relicdash: 1, auraseal: 1, stampede: 1,
    tripleseal: 1, barrierclash: 1, quadseal: 1
  };

  /* how to play - the same block on every game */
  var HOWTO = {
    quest: ['Pick the anime you want to be quizzed on.', 'Choose a difficulty and start.', 'Answer 10 questions - each right answer is a point.', 'Your rank (F to SSS) and certificate are yours.'],
    tournament: ['Pick the genre for your bracket.', 'Draft your roster - the stronger the pick, the better.', 'The bracket is simulated round by round.', 'The last one standing is the champion.'],
    card: ['You start with 10 points and one very hard clue.', 'Type the title and press SUBMIT whenever you are sure.', 'Need another clue? It costs points (-1, -1.5, -2, -2.5).', 'A wrong answer costs 2 points and shows the answer.'],
    character: ['A portrait appears as a dark silhouette.', 'Type the character name - spelling is forgiving.', 'A wrong guess shows you who it was.', 'Five characters, one point each.'],
    emoji: ['Three emoji stand in for a series.', 'Type the anime title.', 'A wrong guess shows you the answer.', 'Five rounds, five points.'],
    truefalse: ['Read the statement carefully.', 'Decide whether it is TRUE or FALSE.', 'Half of the statements are lies.', 'Ten statements, one point each.'],
    wordle: ['Guess the title in six tries.', 'Green means the letter is right and in place.', 'Yellow means the letter is in the title somewhere else.', 'Grey means it is not in the title at all.'],
    scramble: ['The title comes back in pieces.', 'Type the title in the right order.', 'A wrong guess shows you the answer.', 'Five rounds, five points.'],
    initials: ['You get the first letters and one hint.', 'Type the full anime title.', 'A wrong guess shows you the answer.', 'Five rounds, five points.'],
    memory: ['Twelve cards, six pairs of anime.', 'Turn two cards at a time.', 'Find every pair in as few moves as you can.', 'The fewer moves, the higher the score.'],
    timeline: ['Five anime, no years shown.', 'Put them from the oldest to the newest.', 'Lock the order when you are sure.', 'Each correct position is a point.'],
    fight: ['Pick your fighter for the round.', 'Watch the power bar and press HIT in the green window.', 'A perfect hit scores, a miss does not.', 'Five rounds, one champion.'],
    power: ['Two anime face each other.', 'Pick the one you think is stronger.', 'A wrong pick shows you who really wins.', 'Ten rounds of bracket action.'],
    genre: ['A poster appears with no title.', 'Pick the genre it belongs to.', 'A wrong pick shows you the genre.', 'Ten cards, ten chances.'],
    relicdash: ['Each player has ONE token racing along tiles 1 to 80. You start on tile 1; reach tile 80 first to win.', 'Every turn you draw 3 cards and pick ONE: cards 1–6 advance that many tiles; Swap exchanges places with your rival if that moves you ahead (otherwise +2); Send-Home warps your rival back to tile 1 (if they are already home, advance +2).', 'Landing on a ⚡ boost tile (2, 9, 19, 26, 35, 42, 51, 58, 67, 74) adds +2 extra tiles. Landing on the rival\'s tile sends their token home — except on the goal.', 'In Bot and Friend modes your token uses your avatar; the CPU uses the site logo. In Online duels both players race with their own avatar.', 'Scoring: win the race for 15 points, plus 10 bonus points if you finish within 30 seconds (25 max). A loss scores 0. The CPU reads all 3 cards and blocks, swaps and boosts smartly — it can beat you!'],
    auraseal: ['Learn each relic and its real aura color.', 'If a pictured relic has its real color, tap that relic.', 'If neither pictured relic has its real color, tap the missing relic whose real color is absent.', 'First to 10 points wins; wrong taps score for the rival.'],
    twinorb: ['Solo mode: 5 rounds, no per-round time limit — the total clock keeps running.', 'Each round shows two treasure boxes with 7 real anime items in each box. Exactly ONE common item is hidden in both boxes.', 'Tap that common item in either box to clear the round. A wrong pick disables that item and costs −1 point, but you can keep looking in the same round.', 'Scoring: finish all 5 rounds in 30 seconds or less for 10 points, 45 seconds or less for 7 points, or over 45 seconds for 5 points. Subtract 1 point for every wrong pick (minimum 0).'],
    runegrid: ['Place a rune piece onto the 9x9 board.', 'Complete a full row, column or 3x3 region to clear it.', 'Consecutive clears build streaks and one move can build a combo.', 'The game ends when no remaining piece fits.'],
    ciphergrid: ['Choose Easy (40–45 clues), Medium (32–36 clues) or Hard (26–30 clues) on the start screen, then pick an empty white box and a number from 1 to 9.', 'Every row, column and 3×3 box must contain each number 1–9 once. Selecting a box highlights its row, column and 3×3 box light blue. There is NO Notes mode.', 'You start with 3 red Life hearts. A wrong entry turns the offending 3×3 box and cell red, clears the entry and costs 1 life.', 'Complete the grid: 3 lives left = 30 pts, 2 lives left = 25 pts, 1 life left = 20 pts. Hint fills the correct digit for the selected (or a random empty) box and deducts 2 points per use.', 'If all lives run out, a Game Over popup shows red LOSER and “What to do?”: “Play Another” starts a fresh puzzle, or “Get Extra 3 Lives” (once per game) resumes the exact board with 3 extra lives and the notification “Loser given 3 more chance”. After using extra lives, every mistake deducts an extra 2 points from your final score.', 'Final score = life tier (30 / 25 / 20) − 2 per Hint − 2 per mistake made after extra lives, minimum 0.'],
    tenfold: ['Tap two matching numbers or two numbers that sum to ten.', 'Pairs may connect horizontally, vertically, diagonally or wrap to the next row.', 'Use Add Numbers up to five times to append board numbers.', 'Use Hint when stuck and clear the board to finish.'],
    fatedice: ['Roll five dice, up to three rolls per turn.', 'Tap dice to hold or release them between rolls.', 'Choose an unused combo box to score the hand.', 'Score 63 or more on 1-6 to gain a 35-point bonus.'],
    stampede: ['Watch for floor shake, ninja projectiles and sky hazards.', 'Tap to jump and stay clear of incoming dangers.', 'Avoid charges, projectiles and eagle swoops from both directions.', 'The first player hit five times loses.'],
    tripleseal: ['Press CLAIM to start the 8-second selection window.', 'Select exactly three relic cards.', 'For every trait, the cards must be all the same or all different.', 'A valid triple scores for you; invalid or timeout gives the rival a point.'],
    frameshift: ['Pick a compact difficulty on the start screen: Easy = 6 (2×3 frame), Hard = 8 (3×3 frame, 8 tiles + gap), Difficult = 12 (4×3 frame).', 'Every board hides a curated famous anime scene. Tap a tile next to the empty gap to slide it; rebuild the original image to win. The timer starts only after the scene has loaded.', 'Time points: 30 seconds or less = 10 pts · 45 seconds or less = 8 pts · 2 minutes or less = 6 pts · 6 minutes or less = 4 pts · over 6 minutes = 2 pts.', 'HINT reveals the complete original scene for 3 seconds. The first 3 hints each round are free; every hint from the 4th click onward deducts 1 extra point (extra hints stack, score never drops below 0).', 'RESET puts the tiles back into the exact initial scramble and restarts the timer and hint count. SHUFFLE loads a different famous anime scene with a fresh scramble.'],
    barrierclash: ['Drag your bottom paddle to move the spirit orb.', 'Break weak and strong center seals while guarding the bottom lane.', 'Unbreakable seals cannot be destroyed.', 'Missing the orb gives the rival a point; first to 5 wins.'],
    quadseal: ['Choose a column to drop your relic disc.', 'Discs fall to the lowest open slot.', 'Connect four discs horizontally, vertically or diagonally.', 'The first player to connect four wins.'],
    relic: ['DEPLOY — Pick a relic in the tray and place it on your 10×10 grid. Tap the relic again or tap ROTATE to change its direction. Drag to move it. RANDOM places all relics; SAVE locks your fleet. Relics never touch each other or the board edge.', 'FLEET — 5 anime relics: 1×5, 1×4, 1×3, 1×3 and 1×2 cells. The bot places its fleet behind the "Bot is placing relics..." veil.', 'TARGET — On your turn, tap a cell on the enemy grid. Crosshair cells can be fired at. Each cell can be fired at once.', 'HIT / MISS — X marks a miss. A spark marks a hit. When every cell of a relic is hit, the relic is destroyed and shows as ☠ on the status bar.', 'TURNS — A hit lets you fire again. A miss passes the turn. You and the bot take turns until one fleet is gone.', 'SCORING — Your score is the number of enemy relics you destroy (5 = victory). Destroy all 5 enemy relics first to win.'],
    tug: ['Tap PULL rapidly to drag the chakra meter toward your side.', 'The meter decays slowly back to the centre.', 'Pull it past the rival threshold to win.', 'Watch the rival pace and keep tapping.'],
    kunai: ['Wait for the STRIKE signal — do not tap early.', 'Tap as soon as STRIKE appears.', 'Early taps lose the round.', 'Best of five rounds wins the duel.'],
    ttt: ['Play Best-of-3 against the CPU, a friend on this device, or online. You play as X with your avatar; the CPU/opponent uses the site logo or their own avatar in online PvP.', 'Take turns claiming empty cells on the 3×3 board. The active player\'s circular avatar glows red while the opponent\'s glows soft blue.', 'Three in a row, column or diagonal wins a game. The starting player alternates each game (X starts game 1, O starts game 2, X starts game 3). First to 2 game wins takes the series; a drawn game goes to the next game.', 'The CPU uses a smart minimax search — it blocks, forks and takes wins, so think ahead! You can never win by just waiting for a first-move mistake.', 'After the series, a replay prompt asks "Wanna play another round (4s) [✕]". Click it to replay Best-of-3; wait 4 seconds or click ✕ to reach the series Result screen.'],
    quote: ['Read the emoji clue shown on screen.', 'Type the anime title it points to.', 'A correct answer scores a point; a wrong one passes the turn.', 'Best of seven rounds wins.'],
    dialogue: ['A famous anime dialogue appears in English, Japanese or Hindi.', 'Read or replay the line, then type the character who spoke it.', 'Spelling is forgiving - minor typos count as correct.', 'Five rounds, one point each. Use Skip if you are stuck.'],
    animewords: ['One special clue word is shown - it belongs to one anime.', 'Type the anime title in the search-style answer box and press SUBMIT.', 'Minor spelling mistakes are accepted as correct.', 'Five rounds, one point each. Easy and very hard clues are mixed.'],
    nameanime: ['A random prompt appears: starting letter, ending letter, word count, common word or number.', 'Type any anime title that fits the prompt - multiple answers may be valid.', 'Spelling is forgiving; any matching title is accepted.', 'Skip shows only the top 3 matching answers, not the whole list. Five rounds.'],
    arcade: ['Browse the itch.io arcade cabinets.', 'Press NEXT GAME to see another action title.', 'Open a game in an embedded frame, or open itch.io in a new tab.', 'No account is needed to play.']
  };

  /* ─────────────────────────────────────────── the data the games use */
  function buildDb() {
    if (db) return db;
    var list = [];
    var cards = document.querySelectorAll('#grid .card');
    var genresById = {};
    try {
      var G = window.ANIME_GENRES || {};
      Object.keys(G).forEach(function (g) {
        if (g === 'All' || !G[g] || !G[g].nums) return;
        G[g].nums.forEach(function (n) {
          if (!genresById[n]) genresById[n] = [];
          genresById[n].push(g);
        });
      });
    } catch (e) {}
    var studios = window.STUDIO_DATA || {};
    var ratings = window.RATING_DATA || {};

    Array.prototype.forEach.call(cards, function (c, i) {
      var numEl = c.querySelector('.number');
      var id = numEl ? parseInt(String(numEl.textContent || '').replace(/\D/g, ''), 10) : (i + 1);
      if (!id) return;
      var titleEl = c.querySelector('.title');
      var title = titleEl ? String(titleEl.textContent || '').trim() : '';
      if (!title) return;
      var img = c.querySelector('.poster-wrap img');
      var epsEl = c.querySelector('.back-episodes');
      var eps = epsEl ? parseInt(String(epsEl.textContent || '').replace(/[^\d]/g, ''), 10) : 0;
      var seaEl = c.querySelector('.back-season');
      var seasonText = seaEl ? String(seaEl.textContent || '').replace(/🌸/, '').trim() : '';
      var r = ratings[id] || {};
      var year = 0;
      var m = String(r.season || '').match(/(\d{4})/);
      if (m) year = parseInt(m[1], 10);
      list.push({
        id: id, title: title,
        poster: img ? img.getAttribute('src') : '',
        eps: eps || 0,
        seasonText: seasonText,
        seasons: (seasonText.match(/\d+/g) || []).length,
        year: year,
        airText: r.season || '',
        genres: genresById[id] || [],
        studio: (studios[id] || [])[0] || '',
        mal: r.malScore || 0
      });
    });
    db = list;
    return db;
  }
  function famousPool() {
    var list = buildDb();
    var withData = list.filter(function (a) { return a.eps > 0 && a.year > 1980; });
    var top = withData.filter(function (a) { return a.id <= 120; });
    return top.length >= 20 ? top : withData;
  }

  /* ─────────────────────────────────────────── supabase */
  function readSession() {
    return new Promise(function (resolve) {
      try {
        var c = (typeof window.authClient === 'function') ? window.authClient() : null;
        if (!c) return resolve(null);
        c.auth.getSession().then(function (r) { resolve(r && r.data ? r.data.session : null); });
      } catch (e) { resolve(null); }
    });
  }
  function token() {
    return readSession().then(function (s) { return (s && s.access_token) || ''; });
  }
  function sb(path, opts) {
    opts = opts || {};
    return token().then(function (t) {
      var headers = Object.assign({
        apikey: SUPABASE_KEY,
        Authorization: 'Bearer ' + (t || SUPABASE_KEY),
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      }, opts.headers || {});
      return fetch(SUPABASE_URL + '/rest/v1/' + path, Object.assign({}, opts, { headers: headers }));
    });
  }
  function profileName() {
    var n = '';
    try { if (window.AUTH_USER && window.AUTH_USER.name) n = window.AUTH_USER.name; } catch (e) {}
    return n;
  }
  function profileAvatar() {
    var a = '';
    try { if (window.AUTH_USER && window.AUTH_USER.avatar) a = window.AUTH_USER.avatar; } catch (e) {}
    return a;
  }
  function avatarMarkup(avatar, className, name) {
    var cls = esc(className || '');
    if (String(avatar || '').indexOf('preset:') === 0) {
      var presetList = {};
      try { presetList = typeof AVATAR_PRESETS !== 'undefined' ? AVATAR_PRESETS : (window.AVATAR_PRESETS || {}); } catch (e) {}
      var preset = presetList[String(avatar).slice(7)];
      if (preset && preset.svg) {
        return '<span class="' + cls + ' ag-avatar-preset" style="background:' + esc(preset.bg || '#222') + '">' + preset.svg + '</span>';
      }
    } else if (avatar) {
      return '<img class="' + cls + '" src="' + esc(avatar) + '" alt="">';
    }
    var fallback = cls.indexOf('ag-turn-ava') !== -1 ? ' ag-turn-ava--none' :
      cls.indexOf('ag-board-ava') !== -1 ? ' ag-board-ava--none' : '';
    return '<span class="' + cls + fallback + ' ag-avatar-fallback">' + esc(String(name || '?').charAt(0).toUpperCase()) + '</span>';
  }
  /* Round avatar chip used by the board games. The opponent/bot side always
     shows the site logo (with a safe badge fallback). The player side shows
     the sign-in / profile avatar, and falls back to the initial letter when
     the image is missing or fails to load. */
  function agAvaChip(p, cls) {
    var name = (p && p.name) || 'Player';
    var base = 'ag-ava-chip ' + (cls || '');
    var logo = new URL('../Assets/logo.png', SITE_BASE).href;
    var offErr = 'this.style.display=\'none\';var f=this.nextElementSibling;if(f)f.classList.add(\'is-on\')';
    if (p && p.bot) {
      return '<span class="' + esc(base) + ' is-bot">' +
        '<img src="' + esc(logo) + '" alt="Bot" loading="lazy" decoding="async" onerror="' + offErr + '">' +
        '<b class="ag-ava-fb" aria-hidden="true">🤖</b></span>';
    }
    var av = (p && p.avatar) || (p && p.me ? profileAvatar() : '') || '';
    if (String(av).indexOf('preset:') === 0) return avatarMarkup(av, base, name);
    if (av) {
      return '<span class="' + esc(base) + '">' +
        '<img src="' + esc(av) + '" alt="" loading="lazy" decoding="async" onerror="' + offErr + '">' +
        '<b class="ag-ava-fb" aria-hidden="true">' + esc(name.charAt(0).toUpperCase() || '?') + '</b></span>';
    }
    return avatarMarkup('', base, name);
  }
  function readPlayer() {
    try {
      var raw = localStorage.getItem(PLAYER_KEY);
      var p = raw ? JSON.parse(raw) : null;
      return (p && p.name) ? p : null;
    } catch (e) { return null; }
  }
  function writePlayer(p) { try { localStorage.setItem(PLAYER_KEY, JSON.stringify(p)); } catch (e) {} }
  function profileAvatarOptions(selected) {
    var presets = {};
    try { presets = typeof AVATAR_PRESETS !== 'undefined' ? AVATAR_PRESETS : (window.AVATAR_PRESETS || {}); } catch (e) {}
    var choices = ['<button type="button" class="ag-profile-avatar' + (!selected ? ' on' : '') +
      '" data-profile-avatar="" aria-label="Use sign-in photo">Google photo</button>'];
    Object.keys(presets).forEach(function (id) {
      var preset = presets[id];
      choices.push('<button type="button" class="ag-profile-avatar' +
        (selected === 'preset:' + id ? ' on' : '') +
        '" data-profile-avatar="' + esc('preset:' + id) + '" title="' + esc(preset.label || id) +
        '" aria-label="' + esc(preset.label || id) + '" style="background:' + esc(preset.bg || '#222') + '">' +
        String(preset.svg || '') + '</button>');
    });
    return choices.join('');
  }
  function openProfileSettings() {
    askPlayerName(function () {
      var current = player || readPlayer();
      if (!current) return;
      var selectedAvatar = current.avatar || '';
      var modal = el('div', 'ag-gate ag-profile-gate');
      modal.innerHTML =
        '<div class="ag-gate-box ag-profile-box" role="dialog" aria-modal="true" aria-labelledby="agProfileTitle">' +
          '<div class="ag-gate-title" id="agProfileTitle">PLAYER SETTINGS</div>' +
          '<p class="ag-gate-note">Edit the profile shown in games and rooms.</p>' +
          '<label class="ag-gate-label" for="agProfileName">In-Game Name</label>' +
          '<input class="ag-gate-input" id="agProfileName" maxlength="40" value="' + esc(current.name || '') + '">' +
          '<label class="ag-gate-label ag-profile-avatar-label">Avatar</label>' +
          '<div class="ag-profile-avatars" id="agProfileAvatars">' + profileAvatarOptions(selectedAvatar) + '</div>' +
          '<label class="ag-gate-label ag-profile-uid-label" for="agProfileUid">UID (4-digit)</label>' +
          '<input class="ag-gate-input" id="agProfileUid" inputmode="numeric" maxlength="4" value="' + esc(current.uid || '') + '">' +
          '<div class="ag-profile-error" id="agProfileError" aria-live="polite"></div>' +
          '<div class="ag-gate-actions">' +
            '<button type="button" class="ag-btn ag-btn--go" id="agProfileSave">Save</button>' +
            '<button type="button" class="ag-btn ag-btn--ghost" id="agProfileCancel">Cancel</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);
      var error = modal.querySelector('#agProfileError');
      var avatarList = modal.querySelector('#agProfileAvatars');
      avatarList.addEventListener('click', function (event) {
        var choice = event.target.closest('[data-profile-avatar]');
        if (!choice) return;
        selectedAvatar = choice.getAttribute('data-profile-avatar') || '';
        Array.prototype.forEach.call(avatarList.querySelectorAll('[data-profile-avatar]'), function (button) {
          button.classList.toggle('on', button === choice);
        });
      });
      modal.querySelector('#agProfileCancel').onclick = function () { modal.remove(); };
      modal.querySelector('#agProfileUid').addEventListener('input', function () {
        this.value = this.value.replace(/\D/g, '').slice(0, 4);
      });
      modal.querySelector('#agProfileSave').onclick = function () {
        var name = String(modal.querySelector('#agProfileName').value || '').trim().slice(0, 40);
        var uid = String(modal.querySelector('#agProfileUid').value || '').trim();
        if (!name) { error.textContent = 'Enter a player name.'; return; }
        if (!/^\d{4}$/.test(uid)) { error.textContent = 'UID must be exactly 4 digits.'; return; }
        error.textContent = 'Checking UID…';
        window.GameUid.isTaken(uid, current.uid).then(function (taken) {
          if (taken) throw new Error('That UID is already in use.');
          error.textContent = 'Saving…';
          return window.GameUid.updateProfile({ uid: uid, oldUid: current.uid || '', name: name, avatar: selectedAvatar });
        }).then(function (updated) {
          player = Object.assign({}, current, updated);
          writePlayer(player);
          if (typeof window.renderAccountUI === 'function') window.renderAccountUI();
          modal.remove();
          if (typeof toast === 'function') toast('Player profile updated.', 'ok');
        }).catch(function (cause) {
          error.textContent = cause.message || 'Could not save your player profile.';
        });
      };
    });
  }

  /* ---------- Item 18: individual game tour guide (opens ONLY on click) ---------- */
  var agTourState = null;
  function gamesTourSteps() {
    return [
      {
        title: 'Welcome to Fardin Anime Games Hub!',
        desc: 'Your arcade is ready: ' + GAMES.length + ' games added so far - quiz shows, board games, card battles and party modes, all built around Fardin\'s anime list. Use Next/Back or scroll the guide; tap AUTO any time for the 3D guide to narrate every stop.',
        target: '.ag-head'
      },
      {
        title: 'Make a Room',
        desc: 'Tap "Make a Room" to host a private or public online room. Pick the game or tournament mode (Best of 3, 5, 7 or 9), choose Auto-select or your own Game 1-N order, and share the 4-digit room ID.',
        target: '[data-room-action="make"]'
      },
      {
        title: 'Join a Room',
        desc: 'Tap "Join in a Room" and enter a friend\'s 4-digit room ID to take the second player seat. If the room already has two players, you are moved to Spectators automatically.',
        target: '[data-room-action="join"]'
      },
      {
        title: 'LAN Wi-Fi',
        desc: 'Tap "Play In LAN WiFi" to connect devices on the same Wi-Fi/local network. Great for low-lag matches with friends in the same room - no mobile data needed.',
        target: '[data-room-action="lan"]'
      },
      {
        title: 'Watch Party',
        desc: 'Tap "Watch Party" to spectate live rooms. Watch both sides play in real time, follow the score and chat reactions without taking a player seat.',
        target: '[data-room-action="watch"]'
      },
      {
        title: 'On Settings icon',
        desc: 'Tap the Settings gear next to Guide. One game-themed popup lets you edit your In-Game Name, Avatar and 4-digit UID - then Save, and your profile is stored securely in Supabase for every game and room.',
        target: '#agSettingsBtn'
      },
      {
        title: 'Guess the Anime',
        desc: 'This is the Guess the Anime card. Each round gives one very hard clue; type the anime title and submit. Extra clues cost points, and a wrong answer costs 2 points - every game has a quick How to Play card before it starts.',
        target: '[data-ag-game="card"]'
      },
      {
        title: 'Click on Guess the Anime and focus on solo play',
        desc: 'Open Guess the Anime and focus on SOLO PLAY first: tap PLAY / SOLO PLAY on the start screen, answer all rounds and post a score. Once you are signed in the game is fully playable and your score can climb the overall leaderboard.',
        target: '[data-ag-game="card"]',
        action: { label: 'Open Guess the Anime \u2192', run: function () { startGame('card'); } }
      },
      {
        title: 'How to Play',
        desc: 'Tap "How to play" to open the rules panel. It explains sign-in, scoring, top-three cloud saves and duel modes; each game screen also repeats its own short rules block before you start.',
        target: '#agHowtoBtn'
      },
      {
        title: 'Admin Challenge',
        desc: 'Inside How to Play you will find "CHALLENGE ADMIN". Send a challenge request straight to the admin (with optional proof). The admin can accept, decline or reply, and you get notified of the answer.',
        target: '#agHubChallengeBtn',
        openHowto: true
      }
    ];
  }
  function openGamesTour() {
    if (agTourState) return;
    if (!document.querySelector('#agGameGrid')) {
      try { openGamesHub(); } catch (e) {}
    }
    var steps = gamesTourSteps();
    var index = 0, auto = false, autoTimer = null, howtoOpenedByTour = false;
    var mascot = null, mascotLoading = null;
    var state = { active: true };
    agTourState = state;
    var root = el('div', 'agt-root');
    root.innerHTML =
      '<div class="agt-spot" aria-hidden="true"></div>' +
      '<div class="agt-panel" role="dialog" aria-modal="false" aria-label="Game tour guide">' +
        '<div class="agt-head">' +
          '<div class="agt-badge"><span class="agt-badge-ico" aria-hidden="true">&#127918;</span>' +
            '<div><b>GAME TOUR</b><small id="agtGamesCount">' + GAMES.length + ' games added</small></div></div>' +
          '<div class="agt-progress"><span id="agtCount">1 / ' + steps.length + '</span>' +
            '<div class="agt-bar"><i id="agtBar"></i></div></div>' +
          '<button type="button" class="agt-x" id="agtClose" aria-label="Close tour">&#10005;</button>' +
        '</div>' +
        '<div class="agt-body" id="agtBody" tabindex="0">' +
          '<h3 class="agt-title" id="agtTitle"></h3>' +
          '<p class="agt-desc" id="agtDesc"></p>' +
          '<div class="agt-action" id="agtAction" hidden></div>' +
        '</div>' +
        '<div class="agt-foot">' +
          '<button type="button" class="agt-btn agt-btn--auto" id="agtAuto" aria-pressed="false">&#9654; AUTO + 3D GUIDE</button>' +
          '<div class="agt-nav">' +
            '<button type="button" class="agt-btn" id="agtSkip">Skip</button>' +
            '<button type="button" class="agt-btn" id="agtPrev">&#8592; Back</button>' +
            '<button type="button" class="agt-btn agt-btn--next" id="agtNext">Next &#8594;</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);
    var spot = root.querySelector('.agt-spot');
    var panel = root.querySelector('.agt-panel');
    var bodyEl = root.querySelector('#agtBody');
    var titleEl = root.querySelector('#agtTitle');
    var descEl = root.querySelector('#agtDesc');
    var countEl = root.querySelector('#agtCount');
    var barEl = root.querySelector('#agtBar');
    var autoBtn = root.querySelector('#agtAuto');
    var prevBtn = root.querySelector('#agtPrev');
    var nextBtn = root.querySelector('#agtNext');
    var actionBox = root.querySelector('#agtAction');

    function stopSpeech() {
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    }
    function howtoBlockEl() { return document.querySelector('#agHowtoBlock'); }
    function targetFor(step) {
      if (step && step.openHowto) {
        var block = howtoBlockEl();
        if (block && block.hidden) {
          block.hidden = false;
          var hb = document.querySelector('#agHowtoBtn');
          if (hb) hb.classList.add('active');
          howtoOpenedByTour = true;
        }
      }
      var found = step && step.target ? document.querySelector(step.target) : null;
      if (!found || !found.getClientRects().length) {
        found = document.querySelector('.ag-head') || document.querySelector('.ag-wrap');
      }
      return found;
    }
    function targetRect(step) {
      var t = targetFor(step);
      if (!t) return null;
      var r = t.getBoundingClientRect();
      return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    }
    function placeSpot() {
      if (!agTourState) return;
      var step = steps[index];
      var r = targetRect(step);
      if (!r) { spot.style.display = 'none'; return; }
      var pad = 6;
      spot.style.display = 'block';
      spot.style.left = Math.max(4, r.left - pad) + 'px';
      spot.style.top = Math.max(4, r.top - pad) + 'px';
      spot.style.width = Math.max(24, Math.min(window.innerWidth - 8, r.width + pad * 2)) + 'px';
      spot.style.height = Math.max(26, r.height + pad * 2) + 'px';
      if (mascot && typeof mascot.setStep === 'function') {
        try { mascot.setStep(r, -1, { bubbleH: panel.offsetHeight || 220 }); } catch (e) {}
      }
    }
    function ensureMascot() {
      document.body.classList.add('tour-mascot-on');
      if (mascot) { try { mascot.show(); } catch (e) {} return; }
      if (mascotLoading) return;
      mascotLoading = import('./guide-mascot.js?v=20261110e').then(function (mod) {
        mascot = mod.createGuide({
          onAnchor: function () {},
          onModel: function () {
            if (!agTourState || !auto || !mascot) return;
            try {
              mascot.wave();
              var r = targetRect(steps[index]);
              if (r) mascot.setStep(r, -1, { greet: index === 0, bubbleH: panel.offsetHeight || 220 });
            } catch (e) {}
          }
        });
        mascotLoading = null;
        if (agTourState && auto) {
          try { mascot.show(); } catch (e) {}
          placeSpot();
        }
      }).catch(function () { mascotLoading = null; });
    }
    function advanceAuto(stepIdx, doneFlag) {
      if (!agTourState || !auto || index !== stepIdx || doneFlag.done) return;
      doneFlag.done = true;
      if (index < steps.length - 1) showStep(index + 1);
      else endTour();
    }
    function narrate(step) {
      stopSpeech();
      if (!auto) return;
      if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
      var stepIdx = index;
      var doneFlag = { done: false };
      var text = step.title + '. ' + step.desc;
      var spoke = false;
      try {
        if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
          var u = new window.SpeechSynthesisUtterance(text);
          u.lang = 'en-US';
          u.rate = 1.03;
          u.pitch = 1.05;
          u.volume = 1;
          u.onend = function () { setTimeout(function () { advanceAuto(stepIdx, doneFlag); }, 650); };
          u.onerror = function () { setTimeout(function () { advanceAuto(stepIdx, doneFlag); }, 3000); };
          window.speechSynthesis.speak(u);
          spoke = true;
        }
      } catch (e) { spoke = false; }
      autoTimer = setTimeout(function () { advanceAuto(stepIdx, doneFlag); },
        Math.max(7000, Math.min(17000, 4500 + text.length * 55)));
    }
    function setAuto(on) {
      auto = !!on;
      autoBtn.classList.toggle('is-on', auto);
      autoBtn.setAttribute('aria-pressed', auto ? 'true' : 'false');
      autoBtn.innerHTML = auto ? '&#9632; AUTO ON' : '&#9654; AUTO + 3D GUIDE';
      if (auto) {
        ensureMascot();
        narrate(steps[index]);
      } else {
        stopSpeech();
        if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
        if (mascot) { try { mascot.hide(); } catch (e) {} }
        document.body.classList.remove('tour-mascot-on');
      }
    }
    function showStep(i) {
      if (!agTourState) return;
      index = Math.max(0, Math.min(steps.length - 1, i));
      if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
      stopSpeech();
      if (howtoOpenedByTour && index !== steps.length - 1) {
        var hb = howtoBlockEl();
        if (hb) hb.hidden = true;
        var hbBtn = document.querySelector('#agHowtoBtn');
        if (hbBtn) hbBtn.classList.remove('active');
        howtoOpenedByTour = false;
      }
      var step = steps[index];
      titleEl.textContent = step.title;
      descEl.textContent = step.desc;
      countEl.textContent = (index + 1) + ' / ' + steps.length;
      barEl.style.width = (((index + 1) / steps.length) * 100).toFixed(2) + '%';
      if (step.action) {
        actionBox.hidden = false;
        actionBox.innerHTML = '';
        var actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.className = 'agt-btn agt-btn--play';
        actionBtn.innerHTML = step.action.label;
        actionBtn.onclick = function () { var run = step.action.run; endTour(); run(); };
        actionBox.appendChild(actionBtn);
      } else {
        actionBox.hidden = true;
        actionBox.innerHTML = '';
      }
      var t = targetFor(step);
      if (t) {
        try {
          if (step.target === '.ag-head') window.scrollTo({ top: 0, behavior: 'smooth' });
          else t.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        } catch (e) {
          try { if (t.scrollIntoView) t.scrollIntoView(); } catch (e2) {}
        }
      }
      placeSpot();
      setTimeout(placeSpot, 120);
      setTimeout(placeSpot, 430);
      prevBtn.disabled = index === 0;
      nextBtn.textContent = index === steps.length - 1 ? 'Finish \u2713' : 'Next \u2192';
      bodyEl.scrollTop = 0;
      if (auto) { ensureMascot(); narrate(step); }
    }
    var keyHandler = function (e) {
      if (!agTourState) return;
      if (e.key === 'Escape') { e.preventDefault(); endTour(); }
      else if (e.key === 'ArrowRight' && index < steps.length - 1) showStep(index + 1);
      else if (e.key === 'ArrowLeft' && index > 0) showStep(index - 1);
    };
    function endTour() {
      if (!agTourState) return;
      agTourState = null;
      stopSpeech();
      if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
      if (mascot) { try { mascot.hide(); } catch (e) {} }
      document.body.classList.remove('tour-mascot-on');
      if (howtoOpenedByTour) {
        var hb = howtoBlockEl();
        if (hb) hb.hidden = true;
        var hbBtn = document.querySelector('#agHowtoBtn');
        if (hbBtn) hbBtn.classList.remove('active');
        howtoOpenedByTour = false;
      }
      window.removeEventListener('resize', placeSpot);
      window.removeEventListener('scroll', placeSpot, true);
      document.removeEventListener('keydown', keyHandler);
      if (root && root.parentNode) root.parentNode.removeChild(root);
      var tb = document.getElementById('agTourGuideBtn');
      if (tb && tb.focus) { try { tb.focus(); } catch (e) {} }
    }
    root.querySelector('#agtClose').onclick = endTour;
    root.querySelector('#agtSkip').onclick = endTour;  /* immediate, no skip popup */
    prevBtn.onclick = function () { if (index > 0) showStep(index - 1); };
    nextBtn.onclick = function () {
      if (index < steps.length - 1) showStep(index + 1);
      else endTour();
    };
    autoBtn.onclick = function () { setAuto(!auto); };
    window.addEventListener('resize', placeSpot);
    window.addEventListener('scroll', placeSpot, true);
    document.addEventListener('keydown', keyHandler);
    showStep(0);
  }

  /* ── score normalization: inflated point scales -> 10-point scale ──
     Audit result: Rune Grid & Tenfold Pair Seal scored up to 500, Fate Dice
     up to 450 and Stampede Surge up to 1000 points per run. They now finish
     on a 10-point scale. Cloud rows and hooks stay the same: old rows are
     converted on read by their legacy max, new rows are saved as x/10. */
  var SCORE_TEN_SCALE = { stampede: 1000, runegrid: 500, tenfold: 500, fatedice: 450 };
  function toTenScale(key, score, max) {
    var legacy = SCORE_TEN_SCALE[key];
    if (!legacy) return { score: Number(score) || 0, max: Number(max) || 5 };
    var s = Math.max(0, Number(score) || 0);
    var m = Number(max) || 0;
    /* already on the 10-point scale */
    if (m <= 10) return { score: Math.round(Math.min(10, s) * 10) / 10, max: 10 };
    return { score: Math.round(Math.max(0, Math.min(1, s / m)) * 100) / 10, max: 10 };
  }
  function normRowScore(r) {
    if (!r) return 0;
    var key = r.game_key, legacy = SCORE_TEN_SCALE[key];
    var s = Math.max(0, Number(r.score) || 0);
    if (!legacy) return s;
    var oldMax = Number(r.max_score) || 0;
    if (s <= 10 && oldMax && oldMax <= 10) return s;   /* new row: already x/10 */
    return toTenScale(key, s, oldMax > 10 ? oldMax : legacy).score;
  }

  /* the board of one game */
  function topScores(gameKey, limit) {
    var n = limit || 3;
    var q = SCORES + '?select=*&game_key=eq.' + encodeURIComponent(gameKey) +
      '&order=score.desc,played_at.asc&limit=' + (n + 10);
    return sb(q, { method: 'GET' }).then(function (res) { return res.ok ? res.json() : []; })
      .catch(function () { return []; })
      .then(function (rows) {
        return readRemoved().then(function (rm) {
          var seen = {};
          var unique = (rows || []).filter(function (r) {
            if (isRemoved(r, rm)) return false;
            /* one player (same id) can only hold one row on a game board */
            var key = String(r.user_id || r.id || r.user_name || '').toLowerCase();
            if (seen[key]) return false;
            seen[key] = true;
            return true;
          });
          if (SCORE_TEN_SCALE[gameKey]) {
            unique = unique.map(function (r) {
              var c = Object.assign({}, r);
              c.score = normRowScore(c);
              c.max_score = 10;
              return c;
            }).sort(function (a, b) { return b.score - a.score; });
          }
          return unique.slice(0, n);
        });
      });
  }
  /* only a score that breaks into the top three is sent to the cloud */
  function saveScore(gameKey, score, maxScore) {
    if (!player || player.offline) return Promise.resolve(false);
    return readSession().then(function (sess) {
      var uid = (sess && sess.user && sess.user.id) || player.id;
      if (!uid || String(uid).indexOf('u-') === 0) return false;
      return topScores(gameKey, 3).then(function (rows) {
      var best = rows.length ? (rows[rows.length - 1].score || 0) : 0;
      if (rows.length >= 3 && score <= best) return false;   /* not good enough for the board */
        var row = {
          user_id: uid, user_name: player.name, avatar: player.avatar || '',
          game_key: gameKey, score: score, max_score: maxScore || 5,
          played_at: new Date().toISOString()
        };
        return sb(SCORES + '?on_conflict=user_id,game_key', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify(row)
        }).then(function (res) { return res.ok; }).catch(function () { return false; });
      });
    });
  }
  function allScores() {
    return sb(SCORES + '?select=*&order=score.desc&limit=1000', { method: 'GET' })
      .then(function (res) { return res.ok ? res.json() : []; }).catch(function () { return []; })
      .then(function (rows) {
        return (rows || []).map(function (r) {
          if (r && SCORE_TEN_SCALE[r.game_key]) {
            var c = Object.assign({}, r);
            c.score = normRowScore(r);
            c.max_score = 10;
            return c;
          }
          return r;
        });
      });
  }
  function overallBoard() {
    return readRemoved().then(function (rm) {
      return allScores().then(function (rows) {
      var byUser = {};
      rows.forEach(function (r) {
        if (!r || !r.user_id || isRemoved(r, rm)) return;
        var u = byUser[r.user_id] || (byUser[r.user_id] = {
          id: r.user_id, name: r.user_name || 'Player', avatar: r.avatar || '', points: 0, games: {}
        });
        /* Main leaderboard: sum EVERY score belonging to this account so it
           shows one combined entry with the account's total points. */
        u.points += Math.max(0, Number(r.score) || 0);
        var gk = r.game_key || '_';
        u.games[gk] = (u.games[gk] || 0) + Math.max(0, Number(r.score) || 0);
      });
      var list = Object.keys(byUser).map(function (k) {
        var u = byUser[k];
        u.played = Object.keys(u.games).length;
        return u;
      });
      list.sort(function (a, b) { return b.points - a.points || a.name.localeCompare(b.name); });
      return list.slice(0, 10);
      });
    });
  }
  /* mode 'player' removes a player from the whole board, mode 'row'
     removes a single score of one game */
  function boardHtml(rows, emptyText, mode) {
    if (!rows || !rows.length) return '<div class="ag-board-empty">' + esc(emptyText || 'No scores yet - be the first!') + '</div>';
    /* defensive guard: never render the same player id twice */
    var seen = {};
    rows = rows.filter(function (r) {
      var key = String(r.user_id || r.id || r.user_name || '').toLowerCase();
      if (!key || seen[key]) return false;
      seen[key] = true;
      return true;
    });
    return rows.map(function (r, i) {
      var medal = ['🥇', '🥈', '🥉'][i] || ('#' + (i + 1));
      var av = avatarMarkup(r.avatar, 'ag-board-ava', r.name);
      var del = agAdmin
        ? '<button class="ag-board-del" data-ag-del="' + (mode === 'player' ? 'player' : 'row') +
          '" data-ag-id="' + esc(String(r.id)) + '" title="Remove this result" aria-label="Remove this result">✕</button>'
        : '';
      return '<div class="ag-board-row">' +
        '<span class="ag-board-rank">' + medal + '</span>' + av +
        '<span class="ag-board-name">' + esc(r.name || r.user_name || 'Player') + '</span>' +
        '<span class="ag-board-score">' + (r.score != null ? r.score : (r.points != null ? r.points : 0)) + '</span>' +
        del +
        '</div>';
    }).join('');
  }

  function showLoginRequired() {
    var m = el('div', 'ag-gate ag-login-required');
    m.innerHTML =
      '<div class="ag-gate-box">' +
        '<div class="ag-gate-title">Please Login first to play Games</div>' +
        '<p class="ag-gate-note">Sign in to save your profile and play.</p>' +
        '<div class="ag-gate-actions">' +
          '<button class="ag-btn ag-btn--go" id="agLoginNow">Login</button>' +
          '<button class="ag-btn ag-btn--ghost" id="agLoginCancel">Cancel</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);
    m.querySelector('#agLoginCancel').onclick = function () { m.remove(); };
    m.querySelector('#agLoginNow').onclick = function () {
      m.remove();
      if (typeof window.openLoginPage === 'function') window.openLoginPage('in');
      else {
        var account = document.getElementById('accountBtn');
        if (account) account.click();
      }
    };
  }
  function askPlayerName(cb) {
    if (agAdmin) {
      player = player || {
        id: 'admin-offline',
        uid: '',
        name: 'Admin',
        avatar: '',
        offline: true
      };
      if (typeof cb === 'function') cb();
      return;
    }
    readSession().then(function (session) {
      var user = session && session.user;
      if (!user || !user.id) {
        /* Offline guest fallback: playable without login while offline, and a
           default "Stranger" player for signed-out visitors. */
        var off = (typeof navigator !== 'undefined' && navigator.onLine === false);
        player = {
          id: off ? 'offline' : 'guest',
          uid: '',
          name: off ? 'offline' : 'Stranger',
          avatar: off ? 'Assets/logo.png' : '',
          offline: true
        };
        if (typeof cb === 'function') cb();
        return;
      }
      var saved = readPlayer();
      if (saved && saved.id === user.id) {
        player = saved;
      } else {
        var meta = user.user_metadata || {};
        var displayName = profileName() || meta.full_name || meta.name || user.email && user.email.split('@')[0] || 'Player';
        player = {
          id: user.id,
          uid: '',
          name: String(displayName).trim().slice(0, 40),
          avatar: profileAvatar() || ''
        };
        writePlayer(player);
      }
      /* roll back to the proven popup flow: show the generated UID once, let
         the player keep it or create their own, then register it */
      if (!player.uid && window.GameUid && typeof window.GameUid.show === 'function') {
        window.GameUid.show(player, function (uid) {
          player.uid = uid;
          writePlayer(player);
          if (typeof cb === 'function') cb();
        });
        return;
      }
      if (typeof cb === 'function') cb();
    }).catch(function (error) {
      console.error('Game login check failed:', error);
      if (typeof toast === 'function') toast('Could not verify your login. Please try again.', 'err');
    });
  }

  /* ─────────────────────────────────────────── the board keeper (admin)
     The same idea as the Hot Takes admin: tap the heading three times, type
     the PIN and every score on the board grows a remove button.

     How a result leaves the board
     The games table has no rule that lets anybody delete a row - the cloud
     would answer "nothing happened" and keep the score. So the board
     keeper writes a small marker in the admin log (the very table the panel
     writes its commits to) and every board leaves those results out. No key
     and no database work is needed for that. If the owner ever adds a
     delete rule to the table, the panel sees that the row really went and
     leaves the marker alone. */
  var AG_ADMIN_PIN = '112233';
  var agAdmin = false;
  try { agAdmin = sessionStorage.getItem('fardin-ag-admin') === '1'; } catch (e) {}
  var agGameKey = '';
  var REMOVED_K = 'games-score-removed';

  /* a short word on screen - the site already has a toast */
  function agSay(title, msg, type) {
    if (typeof showToast === 'function') showToast(title, msg, type);
  }
  function whenText(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    var mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()];
    return d.getDate() + ' ' + mon + ' ' + d.getFullYear();
  }

  /* ── the markers ────────────────────────────────────────────────────── */
  function readRemoved() {
    var out = { ids: {}, users: {}, games: {}, list: [] };
    return fetch(SUPABASE_URL + '/rest/v1/commit_log?select=id,t,d&k=eq.' + REMOVED_K + '&order=t.desc&limit=200', {
      headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }
    }).then(function (res) { return res.ok ? res.json() : []; })
      .catch(function () { return []; })
      .then(function (rows) {
        (rows || []).forEach(function (r) {
          var d = String(r.d || '');
          var m = /^([a-z]+):(.+)$/.exec(d);
          if (!m) return;
          out.list.push({ id: r.id, d: d });
          if (m[1] === 'id') out.ids[m[2]] = true;
          else if (m[1] === 'user') out.users[m[2]] = true;
          else if (m[1] === 'game') out.games[m[2]] = true;
        });
        return out;
      });
  }
  function writeMarker(kind, value) {
    return fetch(SUPABASE_URL + '/rest/v1/commit_log', {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json', Prefer: 'return=minimal'
      },
      body: JSON.stringify({ t: new Date().toISOString(), k: REMOVED_K, ok: true, d: kind + ':' + value })
    }).then(function (res) { return res.ok; }).catch(function () { return false; });
  }
  function undoMarker(id) {
    return fetch(SUPABASE_URL + '/rest/v1/commit_log?id=eq.' + encodeURIComponent(id), {
      method: 'DELETE',
      headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }
    }).then(function (res) { return res.ok; }).catch(function () { return false; });
  }
  /* a result is out of the board when a marker says so */
  function isRemoved(r, rm) {
    if (!r || !rm) return false;
    if (r.id != null && rm.ids[String(r.id)]) return true;
    if (r.user_id && rm.users[String(r.user_id)]) return true;
    if (r.id != null && rm.users[String(r.id)]) return true;
    if (r.game_key && rm.games[String(r.game_key)]) return true;
    return false;
  }
  function removedLabel(d) {
    if (d.indexOf('user:') === 0) return 'the whole player ' + d.slice(5);
    if (d.indexOf('game:') === 0) {
      var k = d.slice(5);
      return 'every score of ' + (GAME_BY_KEY[k] ? GAME_BY_KEY[k].title : k);
    }
    return 'score #' + d.slice(3);
  }

  /* ── the removals ─────────────────────────────────────────────────────
     A real delete is tried first - when the table has the rule for it the
     row is gone for good. Otherwise the marker takes the result off the
     board, and the panel says so instead of pretending. */
  function removalLanded(res) {
    if (!res || !res.ok) return false;
    return res.json().then(function (rows) {
      return Array.isArray(rows) && rows.length > 0;
    }).catch(function () { return false; });
  }
  function removeScoreRow(id) {
    return sb(SCORES + '?id=eq.' + encodeURIComponent(id), { method: 'DELETE' })
      .then(removalLanded)
      .then(function (landed) { return landed ? true : writeMarker('id', id); })
      .catch(function () { return writeMarker('id', id); });
  }
  function removePlayerRows(userId) {
    return sb(SCORES + '?user_id=eq.' + encodeURIComponent(userId), { method: 'DELETE' })
      .then(removalLanded)
      .then(function (landed) { return landed ? true : writeMarker('user', userId); })
      .catch(function () { return writeMarker('user', userId); });
  }
  function wipeGameRows(gameKey) {
    return sb(SCORES + '?game_key=eq.' + encodeURIComponent(gameKey), { method: 'DELETE' })
      .then(removalLanded)
      .then(function (landed) { return landed ? true : writeMarker('game', gameKey); })
      .catch(function () { return writeMarker('game', gameKey); });
  }

  /* ── the PIN box - the same six digits as the Hot Takes admin ───────── */
  function agAskPin(onOk) {
    var old = document.getElementById('agPinOverlay');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var m = el('div', 'ag-gate');
    m.id = 'agPinOverlay';
    m.innerHTML =
      '<div class="ag-gate-box ag-pin-box">' +
        '<div class="ag-pin-brand">BOARD KEEPER · ADMIN</div>' +
        '<p class="ag-pin-sub">Type the admin PIN to unlock the remove buttons on the leaderboards.</p>' +
        '<label class="ag-pin-label" for="agPinInput">Admin PIN</label>' +
        '<div class="ag-pin-cells">' +
          '<input class="ag-pin-cell" type="password" inputmode="numeric" maxlength="1" autocomplete="off" aria-label="Digit 1">' +
          '<input class="ag-pin-cell" type="password" inputmode="numeric" maxlength="1" autocomplete="off" aria-label="Digit 2">' +
          '<input class="ag-pin-cell" type="password" inputmode="numeric" maxlength="1" autocomplete="off" aria-label="Digit 3">' +
          '<input class="ag-pin-cell" type="password" inputmode="numeric" maxlength="1" autocomplete="off" aria-label="Digit 4">' +
          '<input class="ag-pin-cell" type="password" inputmode="numeric" maxlength="1" autocomplete="off" aria-label="Digit 5">' +
          '<input class="ag-pin-cell" type="password" inputmode="numeric" maxlength="1" autocomplete="off" aria-label="Digit 6">' +
        '</div>' +
        '<input class="ag-gate-input" id="agPinInput" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="······" style="position:absolute;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none">' +
        '<div class="ag-pin-err" id="agPinErr"></div>' +
        '<div class="ag-pin-actions">' +
          '<button class="ag-pin-unlock" id="agPinOk">Unlock</button>' +
          '<button class="ag-pin-cancel" id="agPinCancel">Cancel</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);
    var input = m.querySelector('#agPinInput');
    var err = m.querySelector('#agPinErr');
    var ok = m.querySelector('#agPinOk');
    var cancel = m.querySelector('#agPinCancel');
    var cells = Array.prototype.slice.call(m.querySelectorAll('.ag-pin-cell'));
    function close() { if (m.parentNode) m.remove(); }
    function collect() { return cells.map(function (c) { return c.value || ''; }).join(''); }
    function sync(cellsCount) {
      var v = collect();
      input.value = v;
      cells.forEach(function (c, i) {
        c.classList.toggle('ag-pin-cell--filled', i < v.length);
        if (i === cellsCount && cellsCount < 6) c.classList.add('ag-pin-cell--active');
        else c.classList.remove('ag-pin-cell--active');
      });
      return v;
    }
    function submit() {
      var v = collect();
      var liveGamePin = window.FardinPins ? window.FardinPins.get('game_pin', AG_ADMIN_PIN) : AG_ADMIN_PIN;
      if (v === liveGamePin) {
        close();
        try { onOk(); } catch (e) { if (window.console) console.error('board keeper:', e); }
        return;
      }
      err.textContent = v ? 'WRONG PIN - TRY AGAIN' : 'ENTER THE 6-DIGIT PIN';
      cells.forEach(function (c) { c.value = ''; c.classList.remove('ag-pin-cell--filled'); });
      sync(0);
      if (cells[0]) cells[0].focus();
    }
    ok.onclick = submit;
    cancel.onclick = close;
    cells.forEach(function (cell, idx) {
      cell.addEventListener('input', function () {
        cell.value = cell.value.replace(/\D/g, '').slice(-1);
        if (cell.value && idx < 5) cells[idx + 1].focus();
        sync(idx + 1);
        if (collect().length === 6) setTimeout(submit, 80);
      });
      cell.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); submit(); }
        if (e.key === 'Backspace' && !cell.value && idx > 0) { cells[idx - 1].focus(); }
      });
      cell.addEventListener('focus', function () { sync(idx); });
    });
    input.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } };
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    setTimeout(function () { try { if (cells[0]) cells[0].focus(); } catch (e) {} }, 60);
  }

  function setAgAdmin(on) {
    agAdmin = !!on;
    try {
      if (agAdmin) sessionStorage.setItem('fardin-ag-admin', '1');
      else sessionStorage.removeItem('fardin-ag-admin');
    } catch (e) {}
    agSay(agAdmin ? 'Board keeper unlocked' : 'Board keeper locked',
      agAdmin ? 'The remove buttons are on the leaderboards.' : 'The leaderboards are back to normal.',
      agAdmin ? undefined : 'warning');
    if (agGameKey) refreshBoards(); else renderHub();
  }
  function wireAgAdminUnlock(titleEl) {
    if (!titleEl) return;
    titleEl.style.cursor = 'pointer';
    titleEl.title = 'Tap 3 times to open admin tools';
    titleEl.setAttribute('role', 'button');
    titleEl.tabIndex = 0;
    var clickCount = 0;
    var clickTimer = null;
    function resetClickCount() {
      clickCount = 0;
      if (clickTimer) {
        clearTimeout(clickTimer);
        clickTimer = null;
      }
    }
    function openAdmin() {
      if (agAdmin) setAgAdmin(false);
      else agAskPin(function () { setAgAdmin(true); });
    }
    function countAdminClick() {
      clickCount++;
      if (clickTimer) clearTimeout(clickTimer);
      if (clickCount >= 3) {
        resetClickCount();
        openAdmin();
        return;
      }
      clickTimer = setTimeout(resetClickCount, 1200);
    }
    titleEl.addEventListener('click', countAdminClick);
    titleEl.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        countAdminClick();
      }
    });
  }

  /* every score on the cloud, grouped by game, and what was removed */
  function renderAdminList() {
    var host = document.getElementById('agAdminList');
    if (!host) return;
    readRemoved().then(function (rm) {
      return allScores().then(function (rows) {
        if (!host.isConnected) return;
        var removedHtml = rm.list.length
          ? '<div class="ag-admin-group ag-admin-group--removed">' +
              '<div class="ag-admin-game"><span>REMOVED RESULTS</span></div>' +
              rm.list.map(function (m) {
                return '<div class="ag-admin-row">' +
                  '<span class="ag-admin-name">' + esc(removedLabel(m.d)) + '</span>' +
                  '<button class="ag-admin-undo" data-ag-undo="' + esc(String(m.id)) + '">UNDO</button>' +
                '</div>';
              }).join('') +
            '</div>'
          : '';
        if (!rows || !rows.length) {
          host.innerHTML = removedHtml || '<div class="ag-board-empty">The board is empty - there is nothing to remove.</div>';
          return;
        }
        var byGame = {};
        rows.forEach(function (r) {
          var k = r.game_key || 'other';
          (byGame[k] = byGame[k] || []).push(r);
        });
        var keys = Object.keys(byGame).sort(function (a, b) { return a.localeCompare(b); });
        host.innerHTML = removedHtml + keys.map(function (k) {
          var g = GAME_BY_KEY[k];
          var title = g ? g.title : k;
          var list = byGame[k].slice().sort(function (a, b) { return (b.score || 0) - (a.score || 0); });
          return '<div class="ag-admin-group">' +
            '<div class="ag-admin-game"><span>' + esc(title) + '</span>' +
              '<button class="ag-admin-wipe" data-ag-wipe="' + esc(k) + '">WIPE</button></div>' +
            list.map(function (r) {
              var gone = isRemoved(r, rm);
              return '<div class="ag-admin-row' + (gone ? ' ag-admin-row--gone' : '') + '">' +
                '<span class="ag-board-ava ag-board-ava--none">' + esc((r.user_name || '?').charAt(0).toUpperCase()) + '</span>' +
                '<span class="ag-admin-name">' + esc(r.user_name || 'Player') + '</span>' +
                '<span class="ag-admin-when">' + esc(whenText(r.played_at)) + '</span>' +
                '<span class="ag-board-score">' + (r.score || 0) + '</span>' +
                (gone
                  ? '<span class="ag-admin-gone">REMOVED</span>'
                  : '<button class="ag-board-del" data-ag-del="row" data-ag-id="' + esc(String(r.id)) + '" title="Remove this result" aria-label="Remove this result">✕</button>') +
              '</div>';
            }).join('') +
          '</div>';
        }).join('');
      });
    });
  }

  function renderRoomDashboard(root) {
    var host = root.querySelector('#agRoomDashboard');
    if (!host) return;
    if (!window.GameRooms || typeof window.GameRooms.adminDashboard !== 'function') {
      host.textContent = 'Room dashboard is unavailable.';
      return;
    }
    window.GameRooms.adminDashboard().then(function (data) {
      if (!host.isConnected) return;
      host.innerHTML =
        '<div class="ag-room-admin-stats">' +
          '<div><b>' + esc(String(data.roomsCreated)) + '</b><span>Total rooms created</span></div>' +
          '<div><b>' + esc(String(data.roomsActive)) + '</b><span>Active rooms</span></div>' +
        '</div>' +
        (data.logs.length ? '<div class="ag-room-admin-logs">' + data.logs.map(function (row) {
          var label = row.action === 'room_created' ? 'Created room ' + row.room_id
            : row.action === 'match_started' ? row.host_name + ' vs ' + row.guest_name + ' started ' + row.game_key
            : row.player_name + ' played ' + row.game_key + ' (' + row.score + '/' + row.max_score + ')';
          return '<div class="ag-room-admin-log"><span>' + esc(label || 'Room activity') +
            '</span><time>' + esc(whenText(row.created_at)) + '</time></div>';
        }).join('') + '</div>' : '<div class="ag-board-empty">No room activity recorded yet.</div>');
    }).catch(function (error) {
      if (host.isConnected) host.textContent = 'Could not load room statistics. Check Supabase configuration.';
      console.error('Room dashboard load failed:', error);
    });
  }

  /* the boards are read from the cloud again after a removal */
  function refreshBoards() {
    var overall = document.getElementById('agOverallBoard');
    if (overall) {
      overallBoard().then(function (rows) {
        if (!overall.isConnected) return;
        overall.innerHTML = boardHtml(rows, 'No scores yet - play a game and claim the top!', 'player');
      });
    }
    var gb = document.getElementById('agGameBoard');
    if (gb && agGameKey) {
      topScores(agGameKey, 3).then(function (rows) {
        if (!gb.isConnected) return;
        gb.innerHTML = boardHtml(rows, 'No scores yet - be the first!', 'row');
      });
    }
    if (agAdmin) {
      renderAdminList();
      renderRoomDashboard(wrap);
    }
  }

  /* one click on the boards removes a result - the handler lives on the
     document, so a board that is re-drawn keeps working */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest || !agAdmin) return;
    var undo = t.closest('[data-ag-undo]');
    if (undo) {
      e.preventDefault();
      var mid = undo.getAttribute('data-ag-undo');
      undo.disabled = true;
      undoMarker(mid).then(function (ok) {
        agSay(ok ? 'Result is back' : 'Could not undo that',
          ok ? 'That score is on the board again.' : 'The cloud refused the request.',
          ok ? undefined : 'warning');
        refreshBoards();
      });
      return;
    }
    var wipe = t.closest('[data-ag-wipe]');
    if (wipe) {
      e.preventDefault();
      var wk = wipe.getAttribute('data-ag-wipe');
      var wg = GAME_BY_KEY[wk];
      var wname = wg ? wg.title : wk;
      if (!window.confirm('Remove EVERY score of "' + wname + '"? The whole board of that game goes.')) return;
      wipe.disabled = true;
      wipeGameRows(wk).then(function (ok) {
        agSay(ok ? 'Game cleared' : 'Could not clear that game',
          ok ? 'Every score of ' + wname + ' is off the board.'
             : 'Nothing changed. Try again in a moment.',
          ok ? undefined : 'warning');
        refreshBoards();
      });
      return;
    }
    var del = t.closest('[data-ag-del]');
    if (del) {
      e.preventDefault();
      var kind = del.getAttribute('data-ag-del');
      var id = del.getAttribute('data-ag-id');
      del.disabled = true;
      var job = kind === 'player' ? removePlayerRows(id) : removeScoreRow(id);
      job.then(function (ok) {
        agSay(ok ? 'Result removed' : 'Nothing changed',
          ok ? (kind === 'player' ? 'That player is off the board.' : 'That score is off the board.')
             : 'The board did not change. Try again in a moment.',
          ok ? undefined : 'warning');
        refreshBoards();
      });
    }
  });

  /* ─────────────────────────────────────────── the hub */
  /* the games are a page of the site - the same place as the quest */
  function gamesHost() {
    return document.getElementById('gamesHubBody');
  }

  /* A full-screen panel opened elsewhere (waifus, chat, name gate) can leave
     the body scroll-locked or an overlay covering the page. Clear all of that
     whenever we enter the games page or a game so the result can scroll. */
  function clearPageLocks() {
    try { document.body.style.overflow = ''; } catch (e) {}
    try { if (typeof closeWaifus === 'function') closeWaifus(); } catch (e) {}
    try { if (typeof setChatOpen === 'function') setChatOpen(false); } catch (e) {}
    try { if (typeof closeMenu === 'function') closeMenu(); } catch (e) {}
    ['menuOverlay', 'chatBackdrop'].forEach(function (id) {
      var n = document.getElementById(id);
      if (n) n.classList.remove('open');
    });
    var sidebar = document.querySelector('.chat-sidebar');
    if (sidebar) sidebar.classList.remove('open');
    var gate = document.querySelector('.ag-gate');
    if (gate && gate.parentNode) gate.parentNode.removeChild(gate);
  }

  function openGamesHub() {
    document.body.classList.remove('ag-playing');
    clearPageLocks();
    if (typeof closeMenu === 'function') closeMenu();
    if (typeof closeFloatingOverlays === 'function') { try { closeFloatingOverlays(); } catch (e) {} }
    var ids = ['analysisContainer', 'topSecretsContainer', 'hotTakesContainer', 'topFiveDropdown', 'animeQuestContainer'];
    ids.forEach(function (id) {
      var e = document.getElementById(id);
      if (e) e.style.display = 'none';
    });
    /* the games are a page of their own - the home content steps aside */
    if (typeof hideAllSections === 'function') {
      try { hideAllSections(); } catch (e) {}
    }
    /* the big collection title belongs to the collection - the games page
       has its own heading, and goHome brings this one back */
    var siteTitle = document.querySelector('.header h1');
    if (siteTitle) siteTitle.style.display = 'none';
    var page = document.getElementById('gamesHubContainer');
    if (page) page.style.display = 'block';
    try { history.pushState(null, '', 'anime-games'); } catch (e) {}
    renderHub();
    jumpScroll(0);
  }

  function closeGames() {
    disposeActivePack();
    agGameKey = '';
    resumeStickmenSoon();
    /* opening the games hides the home content (the grid, the search, the
       counters). closing them has to put all of that back - goHome does
       exactly that, and it is the same road the sidebar's Home takes. */
    if (typeof goHome === 'function') {
      try { goHome(); return; } catch (e) { if (window.console) console.error('games close:', e); }
    }
    var page = document.getElementById('gamesHubContainer');
    if (page) page.style.display = 'none';
    try { history.pushState(null, '', 'home'); } catch (e) {}
  }
  function renderHub(keepScroll) {
    disposeActivePack();
    document.body.classList.remove('ag-playing');
    var gamesLink = document.getElementById('gamesHubLink');
    if (gamesLink) gamesLink.setAttribute('data-game-count', String(GAMES.length));
    var page = document.getElementById('gamesHubContainer');
    /* goHome() parks this container with an inline display:none - make sure
       coming back to the list can never land on a blank screen */
    if (page) page.style.display = 'block';
    var host = gamesHost();
    if (!host) return;
    if (!keepScroll) agHubScrollY = window.scrollY || document.documentElement.scrollTop || 0;
    /* stickmen return to the main page after a calm 3s delay, never instantly */
    resumeStickmenSoon();
    stopTimer();
    host.innerHTML = '';
    var wrap = el('div', 'ag-wrap');
    wrap.innerHTML =
      '<header class="ag-head">' +
        '<div class="ag-head-main">' +
          '<div class="ag-head-title" id="agMainTitle">Anime Games to Play:</div>' +
          (agAdmin ? '<div class="ag-admin-badge" id="agAdminBadge">BOARD KEEPER ON - TAP TO LOCK</div>' : '') +
          '<div class="ag-head-sub">' + GAMES.length + ' games built from Fardin\'s own list - play, score, climb the board.</div>' +
        '</div>' +
        '<div class="ag-head-actions">' +
          '<button class="ag-tour-btn" id="agTourGuideBtn" title="Game Tour Guide" aria-label="Game Tour Guide">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></svg>' +
            '<span>Guide</span>' +
          '</button>' +
          '<button class="ag-settings-btn" id="agSettingsBtn" title="Settings" aria-label="Settings">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>' +
            '<span>Settings</span>' +
          '</button>' +
          '<button class="ag-howto-btn" id="agHowtoBtn" title="How to Play" aria-label="How to Play">How to play</button>' +
          '<button class="ag-close" id="agHubClose" aria-label="Close">✕</button>' +
        '</div>' +
      '</header>' +
      '<div class="ag-howto ag-howto--hub" id="agHowtoBlock" hidden>' +
        '<div class="ag-howto-title">HOW TO PLAY</div>' +
        '<div class="ag-howto-anim" id="agHubHowtoAnim"></div>' +
        '<div class="ag-howto-duel"><span class="ag-duel-vs">VS</span><span class="ag-duel-text"><b>Duel games</b> \u2014 play against the bot or invite your friends. The same board works for all of them.</span></div>' +
        '<div class="ag-howto-challenge"><button type="button" class="ag-btn ag-btn--challenge" id="agHubChallengeBtn">\u2694 CHALLENGE ADMIN</button></div>' +
      '</div>' +
      '<nav class="ag-room-quick" aria-label="Online games">' +
        '<button type="button" data-room-action="make">Make a Room</button>' +
        '<button type="button" data-room-action="join">Join in a Room</button>' +
        '<button type="button" data-room-action="watch">Watch Party</button>' +
        '<button type="button" data-room-action="lan">Play In LAN WiFi</button>' +
      '</nav>' +
      '<div class="ag-grid" id="agGameGrid"></div>' +
      '<section class="ag-overall">' +
        '<div class="ag-section-title">OVERALL LEADERBOARD <span>points across every game</span></div>' +
        '<div class="ag-board" id="agOverallBoard"><div class="ag-board-empty">Loading…</div></div>' +
      '</section>' +
      (agAdmin ?
        '<section class="ag-room-admin-dashboard">' +
          '<div class="ag-section-title">ROOM DASHBOARD <span>live room activity</span></div>' +
          '<div id="agRoomDashboard"><div class="ag-board-empty">Loading room activity…</div></div>' +
        '</section>' +
        '<section class="ag-admin">' +
          '<div class="ag-section-title">BOARD KEEPER <span>admin - remove any result</span></div>' +
          '<div class="ag-admin-note">Every score on the cloud. The cross removes one result, WIPE empties a whole game.</div>' +
          '<div class="ag-admin-list" id="agAdminList"><div class="ag-board-empty">Loading…</div></div>' +
        '</section>' : '');
    host.appendChild(wrap);
    var grid = wrap.querySelector('#agGameGrid');
    GAMES.forEach(function (g) {
      var card = el('button', 'ag-game');
      card.setAttribute('data-ag-game', g.key);
      card.innerHTML =
        '<span class="ag-game-icon">' + (GAME_ICONS[g.key] || g.icon) + '</span>' +
        '<span class="ag-game-title">' + esc(g.title) + '</span>' +
        '<span class="ag-game-tag">' + esc(g.tag) + '</span>' +
        '<span class="ag-game-desc">' + esc(g.desc) + '</span>' +
        '<span class="ag-game-go">PLAY ▸</span>';
      card.onclick = function () { startGame(g.key); };
      grid.appendChild(card);
    });
    wrap.querySelector('#agHubClose').onclick = closeGames;
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-room-action]'), function (button) {
      button.onclick = function () {
        var rooms = window.GameRooms;
        var action = button.getAttribute('data-room-action');
        if (rooms && typeof rooms[action] === 'function') rooms[action]();
      };
    });
    /* the heading opens the board keeper PIN prompt */
    wireAgAdminUnlock(wrap.querySelector('#agMainTitle'));
    /* how-to-play toggle button */
    var howtoBtn = wrap.querySelector('#agHowtoBtn');
    var howtoBlock = wrap.querySelector('#agHowtoBlock');
    if (howtoBtn && howtoBlock) {
      howtoBtn.onclick = function() {
        howtoBlock.hidden = !howtoBlock.hidden;
        howtoBtn.classList.toggle('active', !howtoBlock.hidden);
        if (!howtoBlock.hidden) {
          var hubAnim = wrap.querySelector('#agHubHowtoAnim');
          if (hubAnim && window.FardinHowTo) {
            window.FardinHowTo.mount(hubAnim, 'hub', { captions: [
              'Sign in to unlock game play.',
              'Pick a game - every one of them explains itself before you start.',
              'Only a score that breaks into the top three is saved to the cloud.'
            ] });
          }
        } else if (window.FardinHowTo) {
          window.FardinHowTo.stop(howtoBlock);
        }
      };
    }
    /* one Settings button on the main games page - opens the game-themed profile popup */
    var settingsBtn = wrap.querySelector('#agSettingsBtn');
    if (settingsBtn) settingsBtn.onclick = function () { openProfileSettings(); };
    var tourBtn = wrap.querySelector('#agTourGuideBtn');
    if (tourBtn) tourBtn.onclick = function () { openGamesTour(); };
    var hubChallenge = wrap.querySelector('#agHubChallengeBtn');
    if (hubChallenge) hubChallenge.onclick = function () { openChallengeModal('card', 'Guess the Anime'); };
    var badge = wrap.querySelector('#agAdminBadge');
    if (badge) badge.onclick = function () { setAgAdmin(false); };
    if (agAdmin) {
      renderAdminList();
      renderRoomDashboard(wrap);
    }
    overallBoard().then(function (rows) {
      var host = wrap.querySelector('#agOverallBoard');
      if (host) host.innerHTML = boardHtml(rows, 'No scores yet - play a game and claim the top!', 'player');
    });
  }

  /* ─────────────────────────────────────────── a game screen */
  /* ───────────────────── turn display + pass-and-play helpers ───────── */
  function avatarTag(p, extra) {
    var name = (p && p.name) || 'Player';
    var cls = 'ag-turn-ava ' + (extra || '');
    return avatarMarkup(p && p.avatar, cls, name);
  }
  function paintTurn(wrap) {
    var host = (wrap || document).querySelector('#agTurn');
    if (!host) return;
    if (!match || !match.players || match.players.length < 2) {
      host.hidden = true;
      host.innerHTML = '';
      return;
    }
    host.hidden = false;
    var p = match.players[match.turn];
    if (!p) { host.innerHTML = ''; return; }
    host.innerHTML = avatarTag(p, 'ag-turn-ava--sm') + '<span>' + esc(p.name) + "'s Turn</span>";
  }
  function clickFreshStart(keepMatch) {
    function click() {
      var start = document.querySelector('#agStage .ag-start .ag-btn--go');
      if (!start) return;
      preserveMatchOnStart = !!keepMatch;
      start.click();
    }
    if (document.querySelector('#agStage .ag-start .ag-btn--go')) click();
    else requestAnimationFrame(click);
  }
  function beginMatch(key, p2) {
    primaryPlayer = player;
    match = { key: key, players: [player, p2], turn: 0, results: [] };
    /* the first player is randomised, so Player 1 is not always first */
    if (Math.random() < 0.5) match.players.reverse();
    player = match.players[0];
    openGameScreen(key);
    requestAnimationFrame(function () { paintTurn(); clickFreshStart(true); });
  }
  function restartMatch() {
    if (!match) { clickFreshStart(); return; }
    var key = match.key, p2 = match.players.find(function (p) { return p !== primaryPlayer; }) || match.players[1];
    match.players = [primaryPlayer || match.players[0], p2];
    if (Math.random() < 0.5) match.players.reverse();
    match.turn = 0; match.results = [];
    player = match.players[0];
    openGameScreen(key);
    requestAnimationFrame(function () { paintTurn(); clickFreshStart(true); });
  }
  function showMatchResult(key, wrap, max) {
    var a = match.results[0], b = match.results[1];
    if (!a || !b) return;
    var winner = a.score > b.score ? a : b.score > a.score ? b : (a.ms <= b.ms ? a : b);
    var verdict = winner.player.name + ' wins the match!';
    var row = function (r) {
      return '<div class="ag-match-row' + (r === winner ? ' ag-match-row--win' : '') + '">' +
        avatarTag(r.player, 'ag-turn-ava--sm') +
        '<span class="ag-match-name">' + esc(r.player.name) + '</span>' +
        '<span class="ag-match-score">' + r.score + ' / ' + (r.max || max) + '</span>' +
        '<span class="ag-match-time">' + fmtTime(r.ms) + '</span></div>';
    };
    /* Only the signed-in player owns the cloud id. Saving both rows wrote the
       same user_id twice and the second result overwrote the first, which made
       one id appear more than once on the board. Save the owner's best result. */
    var queue = Promise.resolve();
    var ownerResult = match.results.filter(function (r) {
      return primaryPlayer && r.player && r.player.id === primaryPlayer.id;
    }).sort(function (x, y) { return y.score - x.score; })[0] || winner;
    queue = queue.then(function () {
      player = ownerResult.player;
      return saveScore(key, ownerResult.score, ownerResult.max || max);
    });
    queue.then(function () {
      player = primaryPlayer || player;
      return topScores(key, 3);
    }).then(function (rows) {
      var host = wrap.querySelector('#agGameBoard');
      if (host) host.innerHTML = boardHtml(rows, 'No scores yet - be the first!', 'row');
    });

    var matchReviews = '';
    [a, b].forEach(function (r) {
      if (!r || !Array.isArray(r.history) || !r.history.length) return;
      matchReviews += summaryHtml(r.history, r.player.name + ' · ROUND REVIEW');
    });
    ['agHud', 'agQType', 'agInRow', 'agSkipRow', 'agNextRow'].forEach(function (id) {
      var c = wrap.querySelector('#' + id); if (c) c.hidden = true;
    });
    var overall = wrap.querySelector('.ag-overall--game');
    if (overall) overall.hidden = false;
    wrap.querySelector('#agStage').innerHTML =
      '<div class="ag-result ag-result--match">' +
        '<div class="ag-result-head"><div class="ag-result-bubble">' + esc(verdict) + '</div></div>' +
        '<div class="ag-match-scores">' + row(a) + row(b) + '</div>' +
        '<div class="ag-result-time">Higher score wins — tie goes to less time</div>' +
        '<div class="ag-saved-note" id="agSavedNote">Checking the leaderboard…</div>' +
        matchReviews +
        '<div class="ag-result-actions">' +
          '<button class="ag-btn ag-btn--go" id="agAgain">PLAY AGAIN</button>' +
          '<button class="ag-btn ag-btn--ghost" id="agBackHub">ALL GAMES</button>' +
        '</div>' +
      '</div>';
    setTimeout(function () {
      var note = wrap.querySelector('#agSavedNote');
      if (note) note.textContent = 'Match complete — qualifying scores were submitted.';
    }, 700);
    wrap.querySelector('#agAgain').onclick = restartMatch;
    wrap.querySelector('#agBackHub').onclick = function () {
      var returnScroll = agHubScrollY;
      match = null; player = primaryPlayer || player;
      renderHub(true);
      jumpScroll(returnScroll);
    };
  }

  function launchRoomSeriesGame() {
    if (!roomSeries || roomSeries.index >= roomSeries.games.length) return;
    var key = roomSeries.games[roomSeries.index];
    roomSeries.currentKey = key;
    /* every online peer reseeds from room id + game slot so the exact same
       question stream is generated on every device */
    resetRoomRng();
    openGameScreen(key);
    requestAnimationFrame(function () {
      paintTurn();
      clickFreshStart();
    });
  }
  function finishRoomSeries(key, score, wrap, max, history) {
    var runMs = elapsedMs();
    stopTimer();
    roomSeries.results.push({
      key: key, score: score, max: max, ms: runMs,
      history: Array.isArray(history) ? history.slice() : []
    });
    var isLast = roomSeries.index + 1 >= roomSeries.games.length;
    if (window.GameRooms && typeof window.GameRooms.pushResult === 'function') {
      window.GameRooms.pushResult(
        key, player, score, max, roomSeries.index, roomSeries.games.length,
        roomSeries.mode, runMs, isLast
      );
    }
    saveScore(key, score, max).catch(function (error) {
      console.error('Room score save failed:', error);
    });
    ['agHud', 'agQType', 'agInRow', 'agSkipRow', 'agNextRow'].forEach(function (id) {
      var c = wrap.querySelector('#' + id);
      if (c) c.hidden = true;
    });
    var overall = wrap.querySelector('.ag-overall--game');
    if (overall) overall.hidden = false;
    var completed = roomSeries.index + 1;
    if (completed < roomSeries.games.length) {
      var seriesReview = summaryHtml(summaryForGame(GAME_BY_KEY[key], score, max, history));
      wrap.querySelector('#agStage').innerHTML =
        '<div class="ag-result ag-room-series-result">' +
          '<div class="ag-result-bubble">' + esc(GAME_BY_KEY[key].title) + ' complete</div>' +
          '<div class="ag-result-score">' + score + ' / ' + max + '</div>' +
          '<p class="ag-start-note">' + esc(roomSeries.mode === 'tournament' ? 'Tournament round ' : 'Series game ') +
            completed + ' of ' + roomSeries.games.length + '</p>' +
          seriesReview +
          '<button class="ag-btn ag-btn--go" id="agSeriesNext">NEXT GAME ▸</button>' +
        '</div>';
      wrap.querySelector('#agSeriesNext').onclick = function () {
        roomSeries.index++;
        launchRoomSeriesGame();
      };
      return;
    }
    var points = roomSeries.results.reduce(function (sum, result) {
      return sum + (result.max ? result.score / result.max : 0);
    }, 0);
    if (window.GameRooms && typeof window.GameRooms.pushSeriesTotal === 'function') {
      window.GameRooms.pushSeriesTotal(roomSeries.mode, points, roomSeries.games.length);
    }
    roomSeries.localFinished = true;
    roomSeries.wrap = wrap;
    roomSeries.localPoints = points;
    renderRoomSeriesFinal();
  }
  function showRoomFinishNotice(name) {
    var notice = document.getElementById('agOpponentFinished');
    if (!notice) {
      notice = document.createElement('div');
      notice.id = 'agOpponentFinished';
      notice.className = 'ag-opponent-finished';
      notice.setAttribute('role', 'status');
      document.body.appendChild(notice);
    }
    notice.textContent = String(name || 'Opponent') + ' Already finished the game hurry up!';
    notice.classList.add('on');
    if (roomFinishNoticeTimer) clearTimeout(roomFinishNoticeTimer);
    roomFinishNoticeTimer = setTimeout(function () { notice.classList.remove('on'); }, 6000);
  }
  function totalRoomResult(results) {
    var total = { score: 0, max: 0, ms: 0, count: 0 };
    Object.keys(results || {}).forEach(function (index) {
      var result = results[index];
      if (!result) return;
      total.score += Number(result.score) || 0;
      total.max += Number(result.max) || 0;
      total.ms += Number(result.ms != null ? result.ms : result.elapsed) || 0;
      total.count++;
    });
    return total;
  }
  function renderRoomSeriesFinal() {
    if (!roomSeries || !roomSeries.localFinished || !roomSeries.wrap) return;
    var local = totalRoomResult(roomSeries.results);
    var remote = totalRoomResult(roomSeries.remoteResults);
    var completedBoth = remote.count >= roomSeries.games.length;
    var winnerSide = null;
    if (completedBoth) {
      if (local.score > remote.score) winnerSide = roomSeries.side;
      else if (remote.score > local.score) winnerSide = roomSeries.side === 'host' ? 'guest' : 'host';
      else if (local.ms < remote.ms) winnerSide = roomSeries.side;
      else if (remote.ms < local.ms) winnerSide = roomSeries.side === 'host' ? 'guest' : 'host';
      else winnerSide = 'tie';
    }
    var localPlayer = roomSeries.side === 'host' ? roomSeries.host : roomSeries.guest;
    var otherPlayer = roomSeries.side === 'host' ? roomSeries.guest : roomSeries.host;
    var otherSide = roomSeries.side === 'host' ? 'guest' : 'host';
    function resultRow(p, total, isWinner) {
      return '<div class="ag-room-final-row' + (isWinner ? ' is-winner' : '') + '">' +
        '<div class="ag-room-final-avatar">' + avatarTag(p, 'ag-turn-ava--sm') +
          (isWinner ? '<span class="ag-room-crown" aria-label="Winner">♛</span>' : '') + '</div>' +
        '<div class="ag-room-final-copy"><b>' + esc(p.name) + '</b>' +
          '<span>' + total.score + ' points · ' + fmtTime(total.ms) + '</span></div>' +
        (isWinner ? '<strong class="ag-room-winner-badge">WINNER</strong>' : '') +
        '</div>';
    }
    var headline = completedBoth
      ? winnerSide === 'tie' ? 'MATCH TIED' : (winnerSide === roomSeries.side ? 'YOU WIN!' : esc(otherPlayer.name) + ' WINS!')
      : 'YOUR RESULT';
    var details = completedBoth
      ? 'Higher score wins; ties go to the faster finish.'
      : esc(otherPlayer.name) + ' is still playing';
    var localReview = [];
    (roomSeries.results || []).forEach(function (result) {
      if (!result || !Array.isArray(result.history) || !result.history.length) return;
      var gameTitle = GAME_BY_KEY[result.key] ? GAME_BY_KEY[result.key].title : result.key;
      result.history.forEach(function (item) {
        var copy = Object.assign({}, item);
        if (roomSeries.games.length > 1) copy.question = gameTitle + ' · ' + (copy.question || 'Round');
        localReview.push(copy);
      });
    });
    if (!localReview.length) {
      (roomSeries.results || []).forEach(function (result) {
        if (!result) return;
        var g = GAME_BY_KEY[result.key];
        localReview.push({
          question: (g ? g.title : result.key) + (roomSeries.games.length > 1 ? ' — full run' : ''),
          yourAnswer: result.score + ' / ' + result.max + ' points',
          correctAnswer: 'Best possible: ' + result.max + ' / ' + result.max + ' points',
          correct: result.score >= result.max,
          neutral: true,
          yourLabel: 'Your result',
          rightLabel: 'Goal'
        });
      });
    }
    var roomReviewHtml = summaryHtml(localReview, 'YOUR ROUND REVIEW');
    var stage = roomSeries.wrap.querySelector('#agStage');
    if (!stage) return;
    stage.innerHTML =
      '<div class="ag-result ag-room-series-result ag-room-final-result">' +
        '<div class="ag-result-bubble">' + headline + '</div>' +
        '<div class="ag-room-final-scores">' +
          resultRow(localPlayer, local, completedBoth && winnerSide === roomSeries.side) +
          (completedBoth
            ? resultRow(otherPlayer, remote, winnerSide === otherSide)
            : '<div class="ag-room-still-playing">' + details + '</div>') +
        '</div>' +
        (completedBoth ? '<div class="ag-result-time">' + details + '</div>' : '') +
        roomReviewHtml +
        '<div class="ag-room-final-actions">' +
          (completedBoth
            ? '<button class="ag-btn ag-btn--go" id="agRoomSeriesAgain">PLAY AGAIN</button>' +
              '<div class="ag-room-return-count" id="agRoomReturnCount"></div>'
            : '<div class="ag-room-result-wait">Waiting for the other player to finish…</div>') +
        '</div>' +
      '</div>';
    if (!completedBoth) return;
    if (!roomSeries.returnAt) roomSeries.returnAt = Date.now() + 10000;
    var returnButton = roomSeries.wrap.querySelector('#agRoomSeriesAgain');
    returnButton.onclick = function () {
      if (roomFinalTimer) { clearInterval(roomFinalTimer); roomFinalTimer = null; }
      if (window.GameRooms && window.GameRooms.returnToLobby) window.GameRooms.returnToLobby(winnerSide);
    };
    function updateReturnCount() {
      if (!roomSeries || !roomSeries.wrap) return;
      var seconds = Math.max(0, Math.ceil((roomSeries.returnAt - Date.now()) / 1000));
      var count = roomSeries.wrap.querySelector('#agRoomReturnCount');
      if (count) count.textContent = 'Back to the lobby (' + seconds + 's)';
      if (!seconds) {
        if (roomFinalTimer) { clearInterval(roomFinalTimer); roomFinalTimer = null; }
        if (window.GameRooms && window.GameRooms.returnToLobby) window.GameRooms.returnToLobby(winnerSide);
      }
    }
    updateReturnCount();
    if (!roomFinalTimer) roomFinalTimer = setInterval(updateReturnCount, 1000);
  }
  function startRoomMatch(key, host, guest, side, options) {
    roomGameAction = null;
    if (roomFinalTimer) { clearInterval(roomFinalTimer); roomFinalTimer = null; }
    if (roomFinishNoticeTimer) { clearTimeout(roomFinishNoticeTimer); roomFinishNoticeTimer = null; }
    var oldNotice = document.getElementById('agOpponentFinished');
    if (oldNotice) oldNotice.classList.remove('on');
    var local = readPlayer() || {};
    var roomPlayer = side === 'guest' ? guest : host;
    match = null;
    primaryPlayer = local;
    player = Object.assign({}, local, roomPlayer, {
      id: local.id || roomPlayer.id,
      uid: roomPlayer.uid,
      name: roomPlayer.name || local.name,
      avatar: roomPlayer.avatar || local.avatar || ''
    });
    options = options || {};
    resetRoomRng();
    roomSeries = {
      mode: options.mode || 'single',
      seriesSize: Number(options.seriesSize) || 0,
      games: Array.isArray(options.gameKeys) && options.gameKeys.length ? options.gameKeys.slice() : [key],
      index: 0,
      results: [],
      remoteResults: {},
      side: side,
      host: host,
      guest: guest,
      localFinished: false,
      wrap: null
    };
    if (roomEventOff) roomEventOff();
    if (window.GameRooms && window.GameRooms.onMatchEvent) {
      roomEventOff = window.GameRooms.onMatchEvent(function (event) {
        if (!event) return;
        if (event.type === 'game_action') {
          if (roomGameAction) roomGameAction(event);
          return;
        }
        if (!roomSeries || event.type !== 'result' || event.side === roomSeries.side) return;
        roomSeries.remoteResults[event.seriesIndex || 0] = {
          score: Number(event.score) || 0,
          max: Number(event.max) || 0,
          elapsed: Number(event.elapsed) || 0
        };
        if (event.finishedSeries) {
          roomSeries.remoteFinished = true;
          showRoomFinishNotice(event.name || (side === 'host' ? guest.name : host.name));
        }
        renderRoomSeriesFinal();
      });
    }
    launchRoomSeriesGame();
  }

  function ensureLocalPlayer(cb) {
    var saved = readPlayer();
    if (saved) { player = saved; cb(); return; }
    player = { id: 'u-local', uid: '', name: profileName() || 'Player', avatar: profileAvatar() || '' };
    writePlayer(player);
    cb();
  }

  function startGame(key) {
    var g = GAME_BY_KEY[key];
    if (!g) return;
    if (key === 'quest' || key === 'tournament') {
      askPlayerName(function () {
        if (key === 'quest') {
          var b = document.getElementById('animeQuestBtn');
          if (b) b.click();
          return;
        }
        if (typeof window.openTournament === 'function') window.openTournament();
      });
      return;
    }
    ensureLocalPlayer(function () { openGameScreen(key); });
  }

  /* A permanent stickman drawn as SVG so it can sit inside the layout at any
     size - same proportions as the canvas crowd (head r9 at y-38, torso to
     y-8, limbs to y12) so the two styles read as the same character.
       mode 'sit'  -> the green one perched on a ledge above the score
       mode 'head' -> just the head, for the verdict on the result screen */
  function stickSvg(tone, extraCls, mode) {
    var col = tone === 'red' ? '#ef4444' : tone === 'green' ? greenStickColor : '#4dd4ac';
    var mouth = tone === 'red'
      ? 'M -4 -33 Q 0 -27 4 -33'      /* red one grins wide - it wants you to skip */
      : 'M -4 -35 Q 0 -29 4 -35';
    var sit = mode === 'sit', head = mode === 'head';
    var vb = head ? '-15 -52 30 30' : sit ? '-46 -54 74 78' : '-20 -56 40 78';
    var body = '', ledge = '';
    if (sit) {
      /* seated on the score bar: torso leaning back, one hand propped on
         the bar behind, the other resting on the knee, both shins dangling
         over the bar's top edge */
      body =
        '<path class="ag-stick-torso" d="M0 -29 L-9 -13" stroke="' + col + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
        '<path class="ag-stick-arm-left" d="M-2 -25 L-18 -13" stroke="' + col + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '<path class="ag-stick-arm-right" d="M-3 -25 L7 -19" stroke="' + col + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '<path class="ag-stick-leg-front" d="M-9 -13 L-24 -11 M-24 -11 L-24 7 M-24 7 L-29 7" stroke="' + col + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '<path class="ag-stick-leg-back" d="M-9 -13 L-17 -9 M-17 -9 L-17 9 M-17 9 L-12 9" stroke="' + col + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
      /* no drawn shelf - the stickman sits on the score bar itself, legs
         hanging over its top edge */
      // solid ground base under the red standing stickman (skip mode)
      if (mode === 'skip') {
        ledge += '<path class="ag-ground" d="M-24 14 L24 14" fill="none" stroke="' + col + '" stroke-width="2" stroke-opacity=".9" stroke-linecap="round"/>' +
                  '<path class="ag-ground-ticks" d="M-24 14 L-24 18 M-12 14 L-12 18 M0 14 L0 18 M12 14 L12 18 M24 14 L24 18" fill="none" stroke="' + col + '" stroke-width="1" stroke-opacity=".5" stroke-linecap="round"/>';
      }
    } else if (!head) {
      /* two visible arms; the right one swings up to scratch the head */
      body =
        '<path class="ag-stick-torso" d="M0 -29 L0 -8" stroke="' + col + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
        '<path class="ag-stick-arm-left" d="M0 -22 L-12 -16" stroke="' + col + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '<path class="ag-stick-arm-right" d="M0 -22 L12 -16" stroke="' + col + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '<path class="ag-stick-legs" d="M0 -8 L-8 12 M0 -8 L8 12" stroke="' + col + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
      /* stylish neon tech-base instead of a plain line */
      if (mode === 'skip') {
        ledge =
          '<path class="ag-ground-glow" d="M-28 15 Q0 23 28 15" fill="none" stroke="' + col + '" stroke-width="7" stroke-opacity=".14" stroke-linecap="round"/>' +
          '<path class="ag-ground" d="M-26 14 L26 14" fill="none" stroke="' + col + '" stroke-width="2.6" stroke-linecap="round"/>' +
          '<path class="ag-ground-ticks" d="M-24 14 L-24 18 M-12 14 L-12 18 M0 14 L0 18 M12 14 L12 18 M24 14 L24 18" fill="none" stroke="' + col + '" stroke-width="1" stroke-opacity=".55" stroke-linecap="round"/>' +
          '<path class="ag-ground-chevron" d="M-31 14 l4 -4 M31 14 l-4 -4" fill="none" stroke="' + col + '" stroke-width="2" stroke-linecap="round"/>';
      }
    }
    return '<svg class="ag-stick ' + (extraCls || '') + '" viewBox="' + vb + '" role="img" aria-hidden="true" focusable="false">' +
      '<g class="ag-stick-g">' +
        '<circle class="ag-stick-head" cx="0" cy="-38" r="9" fill="' + col + '"/>' +
        '<g class="ag-stick-eyes">' +
          '<circle cx="-3.2" cy="-40" r="2.3" fill="#fff"/><circle cx="3.2" cy="-40" r="2.3" fill="#fff"/>' +
          '<circle cx="-3.2" cy="-40" r="1.15" fill="#111"/><circle cx="3.2" cy="-40" r="1.15" fill="#111"/>' +
        '</g>' +
        '<path class="ag-stick-mouth" d="' + mouth + '" fill="none" stroke="#111" stroke-width="1.3" stroke-linecap="round"/>' +
        body +
      '</g>' + ledge + '</svg>';
  }

  function openGameScreen(key) {
    disposeActivePack();
    clearPageLocks();
    clearMiniGameTimers();
    var g = GAME_BY_KEY[key];
    var host = gamesHost();
    if (!host) return;
    agGameKey = key;
    greenStickColor = pick(GREEN_STICK_COLORS);
    document.body.classList.add('ag-playing');
    try {
      var route = 'games/' + encodeURIComponent(key);
      if (typeof window.getAppRoute === 'function') {
        history.pushState({game:key}, '', window.getAppRoute(route));
      } else {
        history.pushState({game:key}, '', route);
      }
    } catch (e) {}
    /* scroll to top so game starts at the top - instant, no inherited offset */
    jumpScroll(0);
    /* the two permanent stickmen below replace the wandering crowd here */
    try { if (window.Stickmen && window.Stickmen.suppress) window.Stickmen.suppress(); } catch (e) {}
    /* fresh colours for the two permanent stickmen on every new game */
    try { if (window.Stickmen && window.Stickmen.recolorForGame) window.Stickmen.recolorForGame(); } catch (e) {}
    stopTimer();
    host.innerHTML = '';
    var wrap = el('div', 'ag-wrap ag-wrap--game');
    wrap.innerHTML =
      '<div class="ag-shell"><div class="ag-shell-in">' +
      '<header class="ag-head ag-head--game' + (g.key === 'initials' ? '' : ' ag-head--no-ap') + '">' +
        (g.key === 'initials' ? '<span class="ag-head-badge" id="agHeadBadge">AP</span>' : '') +
        '<div class="ag-head-title">' + (GAME_ICONS[g.key] || g.icon) + ' <span>' + esc(g.title) + '</span></div>' +
        '<div class="ag-head-actions">' +
          '<button class="ag-close" id="agGameClose" aria-label="Back">✕</button>' +
        '</div>' +
      '</header>' +
      '<div class="ag-play" id="agPlay">' +
        '<div class="ag-hud" id="agHud" hidden>' +
          '<div class="ag-turn" id="agTurn"></div>' +
          /* the green one perches on the top edge of the score side */
          '<span class="ag-hud-perch">' + stickSvg('green', 'ag-stick--sit', 'sit') + '</span>' +
          /* the live timer lives in a neon thought bubble beside its head */
          '<span class="ag-thought" aria-live="off">' +
            '<span class="ag-thought-bubble" id="agHudTime">0:00</span>' +
            '<span class="ag-thought-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
          '</span>' +
          '<div class="ag-hud-row">' +
            '<div class="ag-hud-cell"><span class="ag-hud-k">ROUND:</span>' +
              '<b class="ag-hud-v" id="agHudRound">02 / 05</b></div>' +
            '<div class="ag-hud-cell ag-hud-cell--score">' +
              '<span class="ag-hud-k">SCORE:</span>' +
              '<b class="ag-hud-v ag-hud-v--score" id="agHudScore">0</b>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ag-qtype" id="agQType" hidden></div>' +
        '<div class="ag-stage ag-qbox" id="agStage"></div>' +
        '<div class="ag-inrow" id="agInRow" hidden></div>' +
        '<div class="ag-skip" id="agSkipRow" role="button" tabindex="0" hidden>' +
          '<span class="ag-skip-stick">' + stickSvg('red', 'ag-stick--skip', 'skip') + '</span>' +
          '<span class="ag-skip-txt">Don\'t Know? <b>Skip here…</b></span>' +
        '</div>' +
        '<div class="ag-next-row" id="agNextRow" hidden>' +
          '<button type="button" class="ag-btn ag-btn--go ag-next-btn" id="agNextRound">NEXT ▸</button>' +
        '</div>' +
      '</div>' +
      '<section class="ag-overall ag-overall--game">' +
        '<div class="ag-section-title">TOP THREE <span>' + esc(g.title) + '</span></div>' +
        '<div class="ag-board" id="agGameBoard"><div class="ag-board-empty">Loading…</div></div>' +
      '</section>' +
      '</div></div>';
    host.appendChild(wrap);
    wrap.querySelector('#agGameClose').onclick = function () {
      stopTimer();
      clearMiniGameTimers();
      if (roomFinalTimer) { clearInterval(roomFinalTimer); roomFinalTimer = null; }
      if (roomFinishNoticeTimer) { clearTimeout(roomFinishNoticeTimer); roomFinishNoticeTimer = null; }
      if (roomEventOff) { roomEventOff(); roomEventOff = null; }
      roomGameAction = null;
      roomSeries = null;
      if (match) { match = null; player = primaryPlayer || player; }
      var returnScroll = agHubScrollY;
      renderHub(true);
      jumpScroll(returnScroll);
    };
    paintTurn(wrap);
    var stage = wrap.querySelector('#agStage');

    var api = {
      stage: stage, wrap: wrap, key: key, score: 0, round: 0, rounds: 5,
      history: [], _historySlots: {},
      finish: function (score, max) { finishGame(key, score, wrap, max, api.history); }
    };

    /* the skip strip: the text and the red stickman are the same button */
    var skipRow = wrap.querySelector('#agSkipRow');
    if (skipRow) {
      skipRow.onclick = function () { doSkip(api); };
      skipRow.onkeydown = function (e) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); doSkip(api); }
      };
    }

    topScores(key, 3).then(function (rows) {
      var host = wrap.querySelector('#agGameBoard');
      if (host) host.innerHTML = boardHtml(rows, 'No scores yet - be the first!', 'row');
    });

    var builder = BUILDERS[key];
    if (builder) {
      builder(api);
    } else {
      api.stage.innerHTML = '<div class="ag-start"><div class="ag-start-title">' +
        esc(g.title) + '</div><p class="ag-start-note">This game is temporarily unavailable.</p></div>';
    }
  }

  /* ─────────────────────── the permanent play chrome (header / timer / skip) */
  var _timerId = null, _timerFrom = 0;
  function stopTimer() {
    if (_timerId) { clearInterval(_timerId); _timerId = null; }
  }
  function fmtTime(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var m = Math.floor(s / 60);
    return m + ':' + String(s % 60).padStart(2, '0');
  }
  function startTimer() {
    stopTimer();
    _timerFrom = Date.now();
    var out = document.getElementById('agHudTime');
    if (out) out.textContent = '0:00';
    _timerId = setInterval(function () {
      var t = document.getElementById('agHudTime');
      if (t) t.textContent = fmtTime(Date.now() - _timerFrom);
      else stopTimer();
    }, 1000);
  }
  function elapsedMs() { return _timerFrom ? Date.now() - _timerFrom : 0; }

  /* The first round of a game flips the start screen into the real layout:
     the HUD, question type, input row and skip strip appear, and the timer
     begins. Called from roundHead(), which every builder already runs first. */
  function ensurePlayChrome(api) {
    if (api._chrome) return;
    api._chrome = true;
    var play = api.wrap && api.wrap.querySelector('#agPlay');
    if (!play) return;
    ['agHud', 'agQType', 'agInRow', 'agSkipRow'].forEach(function (id) {
      var n = play.querySelector('#' + id);
      if (n) n.hidden = false;
    });
    /* games that have no designed skip path get no skip strip at all */
    if ([
      'memory', 'arcade', 'relic', 'tug', 'kunai', 'ttt', 'quote',
      'relicdash', 'auraseal', 'twinorb', 'runegrid', 'ciphergrid', 'tenfold',
      'fatedice', 'stampede', 'tripleseal', 'frameshift', 'barrierclash', 'quadseal'
    ].indexOf(api.key) !== -1) {
      var skip = play.querySelector('#agSkipRow');
      if (skip) skip.hidden = true;
    }
    play.classList.add('ag-play--live');
    paintTurn(api.wrap);
    /* the leaderboard only belongs on the hub and result screen - hide it
       while a round is live so the play area fits without scrolling */
    var overall = api.wrap && api.wrap.querySelector('.ag-overall--game');
    if (overall) overall.hidden = true;
    startTimer();
  }

  /* Skip: the red strip (text or stickman) gives up the round. Input games
     hand it to their own submit path so the answer still comes back through
     wrongAnswer(); the rest register api._onSkip themselves. */
  function doSkip(api) {
    if (api._skipLock) return;
    api._skipLock = true;
    if (typeof api._onSkip === 'function') { api._onSkip(); return; }
    skipVerdict(api, api._answerText || 'a tricky one', null);
  }

  /* "LOL It's <Answer> Next (3s)" - Next advances at once, the (3s) counts
     down and fires it if the player does not press it. */
  function skipVerdict(api, answerText, nextFn) {
    var box = api.stage;
    box.insertAdjacentHTML('beforeend',
      '<div class="ag-verdict ag-verdict--skip">LOL It\'s <b>' + esc(answerText) + '</b> ' +
        '<button type="button" class="ag-btn ag-btn--go ag-next-btn" id="agSkipNext">Next ' +
        '<span class="ag-next-cd" id="agNextCd">(3s)</span></button></div>');
    revealFeedback(api);
    var btn = box.querySelector('#agSkipNext');
    var cd = box.querySelector('#agNextCd');
    var left = 3, done = false;
    /* advance() performs the actual round transition; go() is the guarded
       user entry point. The auto-tick calls advance() directly because
       go() bails when `done` is already true - calling go() from the tick
       (which sets done=true first) would never advance and stall on 1s. */
    function advance() {
      clearInterval(tick);
      api._nextClicked = true;
      if (typeof nextFn === 'function') nextFn(api);
      else if (typeof api._onNext === 'function') api._onNext(api);
    }
    function go() {
      if (done) return;
      done = true;
      advance();
    }
    var tick = setInterval(function () {
      left--;
      if (left <= 0) {
        if (!done) { done = true; advance(); }
      } else if (cd) {
        cd.textContent = '(' + left + 's)';
      }
    }, 1000);
    if (btn) btn.onclick = go;
    /* only the single inline Next button in the verdict - the extra
       persistent bottom-right NEXT button stays hidden */
    var nextRow = document.querySelector('#agNextRow');
    if (nextRow) nextRow.hidden = true;
  }


  /* ─────────────────────────────────────────── shared bits */
  /* The round bar moved into the permanent header, so this no longer returns
     markup - it drives the HUD and the question-type strip instead and lets
     the builder's own content fill the centre box on its own. Every builder
     already opens a round with this call, which makes it the right place to
     flip the start screen into the play layout. */
  function roundHead(api, label, extra) {
    ensurePlayChrome(api);
    api._skipLock = false;
    api._onSkip = null;
    if (api.answer) api._answerText = api.answer;
    /* hide the persistent NEXT button when a new round begins */
    var nextRow = document.querySelector('#agNextRow');
    if (nextRow) nextRow.hidden = true;
    api._nextClicked = false;
    var play = api.wrap && api.wrap.querySelector('#agPlay');
    if (play) {
      var r = play.querySelector('#agHudRound');
      if (r) r.textContent = String(api.round).padStart(2, '0') + ' / ' + String(api.rounds).padStart(2, '0');
      var s = play.querySelector('#agHudScore');
      if (s) s.textContent = api.score;
      var q = play.querySelector('#agQType');
      if (q) {
        if (!label) {
          /* the initials game puts its prompt inside the puzzle box instead */
          q.innerHTML = '';
          q.hidden = true;
        } else {
          q.innerHTML = esc(label) +
            (extra ? '<span class="ag-qtype-pts">POINTS <b>' + extra + '</b></span>' : '');
          q.hidden = false;
        }
      }
    }
    if (window.GameRooms && typeof window.GameRooms.pushState === 'function') {
      window.GameRooms.pushState(api.key, player, api.score, api.round, api.rounds, label,
        roomSeries ? roomSeries.index : 0);
    }
    return '';
  }
  function openHowToModal(key) {
    var g = GAME_BY_KEY[key] || { title: 'Game' };
    var old = document.getElementById('agHowtoModal');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var steps = HOWTO[key] || [];
    var m = el('div', 'ag-howto-modal');
    m.id = 'agHowtoModal';
    m.innerHTML =
      '<div class="ag-howto-modal-box" role="dialog" aria-modal="true" aria-label="How to play ' + esc(g.title) + '">' +
        '<button class="ag-howto-modal-close" aria-label="Close">✕</button>' +
        '<div class="ag-howto-modal-title">HOW TO PLAY · ' + esc(g.title) + '</div>' +
        '<div class="ag-howto-anim ag-howto-anim--modal" id="agHowtoModalAnim"></div>' +
        '<div class="ag-howto-modal-modes"><b>PLAY MODES</b>' +
          '<span>Bot — play against the house AI</span>' +
          '<span>Friend — local two-player pass-and-play</span>' +
          '<span>Online — join or make a room</span>' +
          '<span>LAN — play on the same Wi-Fi network</span>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);
    var animHost = m.querySelector('#agHowtoModalAnim');
    if (animHost && window.FardinHowTo) window.FardinHowTo.mount(animHost, key, { captions: steps });
    function close() {
      if (window.FardinHowTo) window.FardinHowTo.stop(m);
      if (m.parentNode) m.parentNode.removeChild(m);
    }
    m.querySelector('.ag-howto-modal-close').onclick = close;
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
  }
  function howToBlock(key) {
    var steps = HOWTO[key] || [];
    return '<div class="ag-howto">' +
      '<div class="ag-howto-title">HOW TO PLAY</div>' +
      '<div class="ag-howto-anim" data-howto-anim="' + esc(key) + '"></div>' +
      '<div class="ag-howto-duel"><span class="ag-duel-vs">VS</span><span class="ag-duel-text"><b>Duel games</b> \u2014 play against the bot or invite your friends. The same board works for all of them.</span></div>' +
      '<div class="ag-howto-challenge"><button type="button" class="ag-btn ag-btn--challenge" id="agChallengeAdminBtn">🏆 CHALLENGE ADMIN</button></div>' +
    '</div>';
  }
  /* ─────────────────────────── Challenge Admin ───────────────────────────
     A player can challenge the admin to play the current game. The request
     goes to the Supabase Edge Function "challenge-admin" (Telegram bot with
     Accept / Decline buttons). If the function is not reachable, the old
     Anime Suggestion Formspree form is used as the email fallback. */
  var CHALLENGE_FN = '/functions/v1/challenge-admin';
  var CHALLENGE_FORMSPREE = 'https://formspree.io/f/xkoyoqog';
  var CHALLENGE_TURNSTILE_KEY = '0x4AAAAAAFdDwRBQYy3Tl_Od';
  var CHALLENGE_TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  var challengeTurnstileBusy = false;
  function loadChallengeTurnstile(cb) {
    if (window.turnstile) { cb(); return; }
    if (challengeTurnstileBusy) {
      var tries = 0;
      (function wait() {
        if (window.turnstile || tries++ > 40) { cb(); return; }
        setTimeout(wait, 150);
      })();
      return;
    }
    challengeTurnstileBusy = true;
    var s = document.createElement('script');
    s.src = CHALLENGE_TURNSTILE_SRC;
    s.async = true;
    s.onload = function () { cb(); };
    s.onerror = function () { challengeTurnstileBusy = false; cb(); };
    (document.head || document.documentElement).appendChild(s);
  }
  function openChallengeModal(gameKey, gameTitle) {
    var old = document.getElementById('agChallengeModal');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var m = el('div', 'ag-challenge-modal');
    m.id = 'agChallengeModal';
    m.innerHTML =
      '<div class="ag-challenge-box" role="dialog" aria-modal="true" aria-labelledby="agChallengeTitle">' +
        '<button type="button" class="ag-challenge-close" id="agChallengeClose" aria-label="Close">✕</button>' +
        '<div class="ag-challenge-kicker">🏆 CHALLENGE ADMIN</div>' +
        '<div class="ag-challenge-title" id="agChallengeTitle">' + esc(gameTitle || 'Anime Game') + '</div>' +
        '<p class="ag-challenge-sub">Ask the admin for a match in this game. He gets your note and answers you by email.</p>' +
        '<label class="ag-challenge-label" for="agChEmail">Your email</label>' +
        '<input class="ag-challenge-input" id="agChEmail" type="email" inputmode="email" autocomplete="email" maxlength="120" placeholder="you@example.com" spellcheck="false">' +
        '<div class="ag-challenge-lock" id="agChLock" hidden>Using the email of your signed-in account. You can change it.</div>' +
        '<label class="ag-challenge-label" for="agChNote">Note for the admin <span>(optional)</span></label>' +
        '<textarea class="ag-challenge-input ag-challenge-note" id="agChNote" maxlength="200" rows="2" placeholder="Short message to the admin"></textarea>' +
        '<div class="ag-challenge-turn" id="agChTurn"></div>' +
        '<div class="ag-challenge-error" id="agChError" aria-live="polite"></div>' +
        '<button type="button" class="ag-btn ag-btn--go ag-challenge-send" id="agChSend">⚔️ SEND CHALLENGE</button>' +
      '</div>';
    document.body.appendChild(m);

    var box = m.querySelector('.ag-challenge-box');
    var emailInput = m.querySelector('#agChEmail');
    var lockHint = m.querySelector('#agChLock');
    var noteInput = m.querySelector('#agChNote');
    var errEl = m.querySelector('#agChError');
    var sendBtn = m.querySelector('#agChSend');
    var turnHost = m.querySelector('#agChTurn');
    var turnToken = '';
    var turnWidget = null;
    var playerName = '';
    var authUserId = '';

    function localPlayerName() {
      var n = '';
      try { if (player && player.name) n = player.name; } catch (e) {}
      if (!n) { var saved = readPlayer(); if (saved && saved.name) n = saved.name; }
      if (!n) n = profileName();
      return String(n || '').trim();
    }

    /* an email login fills the field, but the player can still change it */
    readSession().then(function (session) {
      var user = session && session.user;
      var mail = user && user.email ? String(user.email) : '';
      var meta = (user && user.user_metadata) || {};
      if (user && user.id) authUserId = String(user.id);
      if (user && user.is_anonymous) { mail = ''; authUserId = ''; }
      if (/@phone\.fardinanimehub\.com$/i.test(mail)) mail = '';
      if (mail) {
        emailInput.value = mail;
        lockHint.hidden = false;
      }
      if (!playerName) {
        playerName = localPlayerName() || meta.full_name || meta.name ||
          (mail ? mail.split('@')[0] : '') || '';
      }
    }).catch(function () {});

    function paintTurnstile() {
      if (!window.turnstile) {
        turnHost.innerHTML = '<div class="ag-challenge-turn-note">Loading the human check…</div>';
        loadChallengeTurnstile(function () {
          if (!window.turnstile) {
            turnHost.innerHTML = '<div class="ag-challenge-turn-note">The human check could not load. Check your connection and try again.</div>';
            return;
          }
          paintTurnstile();
        });
        return;
      }
      turnHost.innerHTML = '';
      try {
        turnWidget = window.turnstile.render(turnHost, {
          sitekey: CHALLENGE_TURNSTILE_KEY,
          theme: 'dark',
          size: 'flexible',
          callback: function (t) { turnToken = t || ''; errEl.textContent = ''; },
          'expired-callback': function () { turnToken = ''; },
          'error-callback': function () { turnToken = ''; }
        });
      } catch (e) {
        turnHost.innerHTML = '<div class="ag-challenge-turn-note">The human check could not load. Try again later.</div>';
      }
    }
    paintTurnstile();

    function onKey(e) { if (e.key === 'Escape' || e.key === 'Esc') close(); }
    function close() {
      document.removeEventListener('keydown', onKey);
      if (turnWidget != null && window.turnstile) {
        try { window.turnstile.remove(turnWidget); } catch (e) {}
      }
      if (m.parentNode) m.parentNode.removeChild(m);
    }
    document.addEventListener('keydown', onKey);
    m.querySelector('#agChallengeClose').onclick = close;
    m.addEventListener('click', function (e) { if (e.target === m) close(); });

    function showDone() {
      box.innerHTML =
        '<div class="ag-challenge-done">' +
          '<div class="ag-challenge-done-icon">✔</div>' +
          '<div class="ag-challenge-done-text">Sent to admin! Please wait for his response, and till then enjoy all games.</div>' +
          '<button type="button" class="ag-btn ag-btn--go ag-challenge-ok" id="agChDone">OK</button>' +
        '</div>';
      var ok = box.querySelector('#agChDone');
      if (ok) ok.onclick = close;
    }

    function fallbackFormspree(payload) {
      var fd = new FormData();
      fd.append('username', payload.userName);
      fd.append('anime', payload.gameName);
      fd.append('email', payload.email);
      fd.append('reason', payload.userName + ' sent you a challenge to play ' + payload.gameName +
        ' with you. Note: ' + (payload.note || '(no note)') + ' | Reply to: ' + payload.email);
      fd.append('_subject', 'Anime Hub challenge: ' + payload.userName + ' vs ' + payload.gameName);
      return fetch(CHALLENGE_FORMSPREE, {
        method: 'POST', body: fd, headers: { Accept: 'application/json' }
      }).then(function (r) { return r.ok; }).catch(function () { return false; });
    }

    sendBtn.onclick = function () {
      if (sendBtn.disabled) return;
      var email = String(emailInput.value || '').trim().toLowerCase();
      var note = String(noteInput.value || '').trim().slice(0, 200);
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
      if (!emailOk) {
        errEl.textContent = 'Enter a valid email address.';
        try { emailInput.focus(); } catch (e) {}
        return;
      }
      if (!turnToken) {
        errEl.textContent = 'Please pass the human check first.';
        return;
      }
      errEl.textContent = '';
      sendBtn.disabled = true;
      sendBtn.textContent = 'SENDING…';
      var payload = {
        action: 'send',
        gameKey: String(gameKey || ''),
        gameName: String(gameTitle || 'Anime Game'),
        email: email,
        note: note,
        userName: playerName || (email ? email.split('@')[0] : 'A player'),
        userAuthId: authUserId || '',
        turnstileToken: turnToken
      };
      fetch(SUPABASE_URL + CHALLENGE_FN, {
        method: 'POST',
        headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (r) {
        return r.text().then(function (t) {
          var j = null;
          try { j = JSON.parse(t); } catch (e) {}
          return { ok: r.ok, status: r.status, body: j };
        });
      }).catch(function () { return null; })
        .then(function (res) {
          if (res && res.ok && res.body && res.body.ok) return true;
          var fallback = !res || !res.body || res.body.fallback === true ||
            res.status === 404 || res.status === 405 || res.status >= 500;
          if (fallback) return fallbackFormspree(payload);
          throw new Error((res.body && res.body.message) || 'Could not send the challenge. Please try again.');
        })
        .then(function (sent) {
          if (!sent) throw new Error('Could not send the challenge. Please try again.');
          showDone();
        })
        .catch(function (error) {
          errEl.textContent = (error && error.message) || 'Could not send the challenge. Please try again.';
          sendBtn.disabled = false;
          sendBtn.textContent = '⚔️ SEND CHALLENGE';
          turnToken = '';
          if (turnWidget != null && window.turnstile) {
            try { window.turnstile.reset(turnWidget); } catch (e) {}
          }
        });
    };
  }
  window.openChallengeModal = openChallengeModal;
  function startScreen(api, key, title, note, btnId, onStart, opts) {
    opts = opts || {};
    var primaryLabel = opts.primaryLabel || (TWO_PLAYER_GAMES[key] ? '🤖 PLAY WITH BOT ▸' : '🎮 SOLO PLAY ▸');
    var modesHtml = opts.soloOnly
      ? '<div class="ag-start-modes">' +
          '<button class="ag-btn ag-btn--go ag-btn--big" id="' + btnId + '">' + primaryLabel + '</button>' +
        '</div>'
      : '<div class="ag-start-modes">' +
          '<button class="ag-btn ag-btn--go ag-btn--big" id="' + btnId + '">' + primaryLabel + '</button>' +
          '<button class="ag-btn ag-btn--friends ag-btn--big" id="agFriendsBtn">👥 FRIEND</button>' +
        '</div>' +
        '<div class="ag-start-modes ag-start-modes--wide">' +
          '<button class="ag-btn ag-btn--online ag-btn--big" id="agOnlineBtn">🌐 ONLINE</button>' +
          '<button class="ag-btn ag-btn--online ag-btn--big" id="agLanBtn">📶 LAN</button>' +
        '</div>';
    api.stage.innerHTML =
      '<div class="ag-start">' +
        '<div class="ag-start-title">' + esc(title) + '</div>' +
        '<p class="ag-start-note">' + esc(note) + '</p>' +
        (opts.extraHtml || '') +
        modesHtml +
        howToBlock(key) +
      '</div>';
    var howtoAnimHost = api.stage.querySelector('.ag-howto-anim');
    if (howtoAnimHost && window.FardinHowTo) {
      window.FardinHowTo.mount(howtoAnimHost, key, { captions: HOWTO[key] || [] });
    }
    function playAction(fn) {
      jumpScroll(0);
      askPlayerName(function () { fn(); });
    }
    var challengeBtn = api.stage.querySelector('#agChallengeAdminBtn');
    if (challengeBtn) {
      challengeBtn.onclick = function() {
        if (typeof openChallengeModal === 'function') {
          openChallengeModal(key, title);
        }
      };
    }
    var b = api.stage.querySelector('#' + btnId);
    if (b) b.onclick = function () {
      playAction(function () {
        var keepMatch = preserveMatchOnStart;
        preserveMatchOnStart = false;
        if (match && !keepMatch) { match = null; player = primaryPlayer || player; }
        onStart();
      });
    };
    var f = api.stage.querySelector('#agFriendsBtn');
    if (f) {
      f.onclick = function () {
        playAction(function () {
          if (!window.GameUid) return;
          window.GameUid.friendsModal(function (p2, localP1) {
            if (localP1) player = localP1;
            beginMatch(key, p2);
          });
        });
      };
    }
    var online = api.stage.querySelector('#agOnlineBtn');
    if (online) online.onclick = function () {
      playAction(function () { if (window.GameRooms) window.GameRooms.open(); });
    };
    var lan = api.stage.querySelector('#agLanBtn');
    if (lan) lan.onclick = function () {
      playAction(function () {
        if (window.GameRooms && typeof window.GameRooms.lan === 'function') window.GameRooms.lan();
      });
    };
  }
  /* the answer box: no auto focus, tap or click to open the keyboard, empty
     submits are ignored. It now lives in the permanent input row under the
     centre box with the placeholder the brief asks for, and the search
     suggestion list stays attached exactly as before (Guess the Character
     turns it off with opts.search === false because it wants a person's
     name, not an anime title). The old inline skip button is gone - the red
     strip at the bottom is the skip now. */
  function answerRow(api, id, placeholder, onSubmit, withSkip, opts) {
    opts = opts || {};
    var host = (api.wrap && api.wrap.querySelector('#agInRow')) || api.stage;
    var inputType = opts.type === 'search' ? 'search' : 'text';
    var inputPlaceholder = placeholder || 'My Guess';
    host.innerHTML =
      '<div class="ag-answer-row">' +
        '<input class="ag-answer-input" id="' + id + '" type="' + inputType + '" placeholder="' + esc(inputPlaceholder) + '" autocomplete="off" spellcheck="false" enterkeyhint="go" aria-label="' + esc(inputPlaceholder) + '">' +
        '<button class="ag-btn ag-btn--go" id="' + id + 'Go">SUBMIT</button>' +
      '</div>';
    var input = host.querySelector('#' + id);
    var go = host.querySelector('#' + id + 'Go');
    /* the anime search suggests the titles of the list. A pick fills the box
       and the player presses SUBMIT (it must never empty the box behind them).
       The opts object travels along: it carries exclude, which keeps the
       answer itself out of the suggestion list, and search:false, which
       Guess the Character uses because it wants a person's name, not an
       anime title. */
    if (window.AnimeSearch && input && opts.search !== false) {
      /* show every matching title, including the real answer, so typing the
         full name always brings it up and a click can autofill it */
      delete opts.exclude;
      window.AnimeSearch.attach(input, opts);
    }
    ['pointerdown', 'touchstart', 'click'].forEach(function (ev) {
      input.addEventListener(ev, function () {
        setTimeout(function () { try { input.focus(); } catch (e) {} }, 0);
      });
    });
    function submit() {
      var v = String(input.value || '').trim();
      if (!v) {
        input.classList.add('ag-answer-empty');
        setTimeout(function () { input.classList.remove('ag-answer-empty'); }, 700);
        return;
      }
      go.disabled = true;
      input.disabled = true;
      onSubmit(v);
    }
    go.onclick = submit;
    input.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } };
    if (withSkip) {
      api._onSkip = function () {
        api._skipped = true;
        go.disabled = true;
        input.disabled = true;
        onSubmit(null);
      };
    }
    return input;
  }
  /* how long a verdict stays on screen before the next round:
     long enough to read the answer, short enough to keep the game moving */
  var HOLD_RIGHT = 1900;
  var HOLD_WRONG = 3800;

  /* On phones the keyboard can shrink the viewport and hide a verdict that
     sits at the bottom of the centre box. Pull the latest feedback into view
     so it always shows above the input field / keyboard. */
  function revealFeedback(api) {
    var wrap = api && api.wrap;
    if (!wrap) return;
    setTimeout(function () {
      /* Scroll only the game's own stage - never the page behind it. This
         keeps the start/game section in view on phones with a keyboard. */
      var stage = wrap.querySelector('#agStage') || wrap.querySelector('.ag-stage');
      if (!stage) return;
      var target = stage.scrollHeight - stage.clientHeight;
      stage.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
    }, 60);
  }

  /* a wrong answer shows the right one and moves on; a skip shows it through
     the "LOL It's <Answer> Next (3s)" strip, where Next is a real button. */
  function wrongAnswer(api, right, nextFn) {
    if (api._skipped) {
      api._skipped = false;
      skipVerdict(api, right, nextFn);
      return;
    }
    api.stage.insertAdjacentHTML('beforeend',
      '<div class="ag-verdict no">Nope - it was <b>' + esc(right) + '</b></div>');
    revealFeedback(api);
    /* show the persistent NEXT button so the player can advance manually */
    var nextRow = document.querySelector('#agNextRow');
    api._nextClicked = false;
    if (nextRow) {
      nextRow.hidden = false;
      var persistentBtn = nextRow.querySelector('#agNextRound');
      if (persistentBtn) {
        persistentBtn.onclick = function () {
          if (api._nextClicked) return;
          api._nextClicked = true;
          nextFn(api);
        };
      }
    }
    setTimeout(function () {
      if (api._nextClicked) return;
      /* auto-advance if player hasn't clicked NEXT */
      nextFn(api);
    }, HOLD_WRONG);
  }
  function optionsHtml(items, correct, onPick, cssClass) {
    var box = el('div', 'ag-options');
    shuffle(items).forEach(function (t) {
      var b = el('button', 'ag-option' + (cssClass ? ' ' + cssClass : ''), esc(t));
      b.onclick = function () {
        if (box.dataset.locked) return;
        box.dataset.locked = '1';
        var ok = t === correct;
        Array.prototype.forEach.call(box.children, function (c) {
          c.disabled = true;
          if (c.textContent === correct) c.classList.add('ag-option--right');
          else if (c.textContent === t) c.classList.add('ag-option--wrong');
        });
        onPick(ok, t);
      };
      box.appendChild(b);
    });
    return box;
  }
  function choices(pool, correct, n) {
    var out = [correct], tries = 0;
    while (out.length < (n || 4) && tries < 300) {
      tries++;
      var c = pick(pool);
      if (c && out.indexOf(c) === -1) out.push(c);
    }
    return out;
  }

  /* ══════════════════════════════════════════════════════════════════════
     1. GUESS THE ANIME - five clues, ten points, every clue costs
     ══════════════════════════════════════════════════════════════════════ */
  var CLUE_COST = [1, 1.5, 2, 2.5];

  function buildCardGame(api) {
    var clues = (window.GUESS_CLUES || {});
    var names = Object.keys(clues);
    startScreen(api, 'card', 'GUESS THE ANIME',
      'Ten points to start. Reveal a clue, answer what you can - each extra clue costs points, and the first one is nearly impossible.',
      'agCardStart', function () {
        api.names = names;
        api.round = 0;
        api.score = 0;
        nextCardRound(api);
      });
  }

  function nextCardRound(api) {
    if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
    api.round++;
    var clues = window.GUESS_CLUES || {};
    var names = api.names || Object.keys(clues);
    var title = pickQuestion(names);
    var entry = clues[title] || { sets: [[]] };
    var set = pick(entry.sets && entry.sets.length ? entry.sets : [[]]);
    api.answer = title;
    api.alt = entry.alt || [];
    api.clues = set.slice(0, 5);
    api.clueIndex = 0;
    api.points = 10;
    drawClue(api);
  }

  function drawClue(api) {
    var nextCost = api.clueIndex < api.clues.length - 1 ? CLUE_COST[api.clueIndex] : 0;
    /* genre + year come from this site's own card data, never an outside API */
    var local = buildDb().filter(function (a) { return a.title === api.answer; })[0] || {};
    var meta = (local.genres && local.genres.length ? local.genres.slice(0, 2).join(' • ') : '') +
      (local.year ? (local.genres && local.genres.length ? ' • ' : '') + local.year : '');
    api.stage.innerHTML = roundHead(api, 'Clue ' + (api.clueIndex + 1) + ' of ' + api.clues.length, api.points) +
      '<div class="ag-clue-box">' +
        '<div class="ag-clue-no">CLUE ' + (api.clueIndex + 1) + '</div>' +
        (meta ? '<div class="ag-clue-meta">' + esc(meta) + '</div>' : '') +
        '<div class="ag-clue-text">' + esc(api.clues[api.clueIndex]) + '</div>' +
      '</div>';
    answerRow(api, 'agCardInput', 'Type the anime title…', function (v) {
      var ok = answerMatches(v, api.answer, api.alt);
      recordHistory(api, {
        question: 'Clue: ' + api.clues.slice(0, api.clueIndex + 1).join(' • '),
        yourAnswer: v, correctAnswer: api.answer, correct: ok, skipped: v == null
      });
      if (ok) {
        api.score += Math.max(0, Math.round(api.points * 10) / 10);
        api.stage.insertAdjacentHTML('beforeend',
          '<div class="ag-verdict ok">Correct! <b>' + esc(api.answer) + '</b> - ' + api.points + ' points banked ⚡</div>');
        setTimeout(function () { nextCardRound(api); }, HOLD_RIGHT);
      } else {
        api.points = Math.max(0, api.points - 2);
        wrongAnswer(api, api.answer, nextCardRound);
      }
    }, true, { exclude: api.answer });
    if (nextCost) {
      api.stage.insertAdjacentHTML('beforeend',
        '<button class="ag-next-clue" id="agNextClue">NEXT CLUE <b>-' + nextCost + ' points</b></button>');
      api.stage.querySelector('#agNextClue').onclick = function () {
        api.points = Math.max(0, api.points - nextCost);
        api.clueIndex++;
        drawClue(api);
      };
    } else {
      api.stage.insertAdjacentHTML('beforeend', '<div class="ag-last-clue">This is the last clue.</div>');
    }
  }

  /* ══════════════════════════════════════════════════════════════════════
     2. GUESS THE CHARACTER - the art comes from AniList
     ══════════════════════════════════════════════════════════════════════ */
  var CHAR_ANIME = [
    'Naruto', 'One Piece', 'Jujutsu Kaisen', 'Demon Slayer', 'Attack on Titan',
    'Death Note', 'Hunter X Hunter', 'Fullmetal Alchemist Brotherhood', 'Chainsaw Man',
    'Solo Leveling', 'Blue Lock', 'Spy X Family', 'My Hero Academia', 'Tokyo Revengers',
    'One-Punch Man', 'Haikyuu!!', 'Sword Art Online', 'Mob Psycho 100',
    'Frieren Beyond Journey\'s End', 'Vinland Saga', 'Code Geass', 'Black Clover',
    'My Dress-Up Darling', 'Fire Force', 'Overlord', 'Dandadan', 'Horimiya',
    'Kaguya Sama - Love Is War', 'Dr.Stone', 'Classroom of the Elite'
  ];

  /* Local character cache: 160 famous characters and their portraits were
     fetched at build time into Assets/characters/characters.json + local
     image files, so Guess the Character loads instantly (and works offline)
     instead of waiting on 30 AniList queries every round. */
  function fetchCharactersLocal() {
    var url;
    try { url = new URL('../Assets/characters/characters.json', SITE_BASE).href; }
    catch (e) { url = 'Assets/characters/characters.json'; }
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('character cache ' + r.status);
      return r.json();
    }).then(function (data) {
      var list = (data && data.characters) || [];
      if (!list.length) throw new Error('character cache empty');
      return list.map(function (c) {
        var img = String(c.img || '');
        if (img && !/^(https?:|data:)/i.test(img)) {
          try { img = new URL('../' + img.replace(/^\.?\//, ''), SITE_BASE).href; } catch (e) {}
        }
        return { name: c.name, anime: c.anime, role: c.role || '', img: img };
      }).filter(function (c) { return c.img && c.name; });
    });
  }
  function fetchCharactersRemote() {
    var out = [];
    var queue = CHAR_ANIME.slice();
    function chunk() {
      if (!queue.length) { charPool = out; return Promise.resolve(out); }
      var part = queue.splice(0, 8);
      var fields = part.map(function (name, i) {
        return 'm' + i + ': Media(search: ' + JSON.stringify(name) + ', type: ANIME) {' +
          'id title { english romaji } characters(perPage: 8, sort: [ROLE, RELEVANCE]) {' +
          'edges { role node { name { full } image { large } } } } }';
      }).join('\n');
      var query = 'query {\n' + fields + '\n}';
      return fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query: query })
      }).then(function (r) { return r.json(); })
        .then(function (json) {
          if (json && json.data) {
            part.forEach(function (name, i) {
              var media = json.data['m' + i];
              if (!media || !media.characters) return;
              var anime = (media.title && (media.title.english || media.title.romaji)) || name;
              (media.characters.edges || []).forEach(function (e) {
                if (!e.node || !e.node.image || !e.node.image.large) return;
                out.push({ name: e.node.name.full, anime: anime, role: e.role || '', img: e.node.image.large });
              });
            });
          }
          return chunk();
        })
        .catch(function () { return chunk(); });
    }
    return chunk();
  }
  function fetchCharacters() {
    if (charPool) return Promise.resolve(charPool);
    return fetchCharactersLocal()
      .catch(function () { return fetchCharactersRemote(); })
      .then(function (list) {
        if (list && list.length) charPool = list;
        return list || [];
      });
  }

  function buildCharacterGame(api) {
    startScreen(api, 'character', 'GUESS THE CHARACTER',
      'A face in the dark - type the name. 160+ famous characters are cached locally, so rounds start instantly.',
      'agCharStart', function () {
        api.stage.innerHTML = '<div class="ag-start"><div class="ag-start-title">Loading the cast…</div></div>';
        fetchCharacters().then(function (list) {
          api.pool = list;
          api.round = 0;
          api.score = 0;
          nextCharRound(api);
        });
      });
  }

  function nextCharRound(api) {
    if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
    api.round++;
    var pool = (api.pool || []).filter(function (c) { return c.img; });
    if (!pool.length) {
      api.stage.innerHTML = '<div class="ag-start"><div class="ag-start-title">No characters yet</div>' +
        '<p class="ag-start-note">The character art could not be loaded. Try again when you are online.</p></div>';
      return;
    }
    var c = pickQuestion(pool, function (item) { return item.anime || item.name; });
    api.answer = c.name;
    api.alt = [c.anime];
    api.stage.innerHTML = roundHead(api, 'Who is this?') +
      '<div class="ag-shadow">' +
        '<div class="ag-shadow-frame">' +
          '<img src="' + esc(c.img) + '" alt="">' +
          '<div class="ag-shadow-mark">?</div>' +
        '</div>' +
        '<div class="ag-shadow-hint">' + esc(c.anime) + ' · ' + esc(c.role) + '</div>' +
      '</div>';
    answerRow(api, 'agCharInput', 'Type the character name…', function (v) {
      var ok = answerMatches(v, api.answer, api.alt);
      recordHistory(api, {
        question: 'Who is this? (' + c.anime + (c.role ? ' · ' + c.role : '') + ')',
        yourAnswer: v, correctAnswer: c.name + ' (' + c.anime + ')', correct: ok, skipped: v == null
      });
      if (ok) {
        api.score++;
        api.stage.insertAdjacentHTML('beforeend',
          '<div class="ag-verdict ok">Correct! <b>' + esc(api.answer) + '</b> (' + esc(c.anime) + ')</div>');
        setTimeout(function () { nextCharRound(api); }, HOLD_RIGHT);
      } else {
        wrongAnswer(api, api.answer + ' (' + c.anime + ')', nextCharRound);
      }
    }, true, { search: false });
  }

  /* ══════════════════════════════════════════════════════════════════════
     3. EMOJI ANIME
     ══════════════════════════════════════════════════════════════════════ */
  function buildEmojiGame(api) {
    var sets = window.EMOJI_SETS || {};
    var names = Object.keys(sets);
    startScreen(api, 'emoji', 'EMOJI ANIME',
      'Three pictures, one series. Type the anime title - spelling is forgiving.',
      'agEmojiStart', function () {
        api.names = names;
        api.round = 0;
        api.score = 0;
        nextEmojiRound(api);
      });
  }

  function nextEmojiRound(api) {
    if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
    api.round++;
    var sets = window.EMOJI_SETS || {};
    var names = api.names || Object.keys(sets);
    var title = pickQuestion(names);
    api.answer = title;
    api.alt = [];
    var genre = '';
    var year = '';
    var cardNum = null;
    Array.prototype.forEach.call(document.querySelectorAll('#grid .card'), function (c) {
      var t = c.querySelector('.title');
      if (t && t.textContent.trim() === title && cardNum === null) {
        var n = c.querySelector('.number');
        cardNum = n ? n.textContent.replace(/\D/g, '') : null;
      }
    });
    if (cardNum && window.ANIME_GENRES) {
      /* ANIME_GENRES[...].nums is a Set of numbers while the card number we
         just scraped is a string, so match through has()/indexOf() either way */
      var cn = parseInt(cardNum, 10);
      Object.keys(window.ANIME_GENRES).forEach(function (k) {
        var nums = window.ANIME_GENRES[k] && window.ANIME_GENRES[k].nums;
        if (k === 'All' || !nums) return;
        var hit = typeof nums.has === 'function' ? nums.has(cn)
          : (typeof nums.indexOf === 'function' ? nums.indexOf(cn) > -1 : false);
        if (hit && !genre) genre = k;
      });
    }
    var r = (window.RATING_DATA && cardNum) ? window.RATING_DATA[cardNum] : null;
    if (r && r.season) { var m = String(r.season).match(/(19|20)\d{2}/); if (m) year = m[0]; }
    api.stage.innerHTML = roundHead(api, 'What is this anime?') +
      '<div class="ag-emoji">' + (sets[title] || []).map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
      '<div class="ag-emoji-meta">' + (genre ? '<span class="ag-emoji-genre">' + esc(genre) + '</span>' : '') + (year ? '<span class="ag-emoji-year">' + year + '</span>' : '') + '</div>';
    answerRow(api, 'agEmojiInput', 'Type the anime title…', function (v) {
      var ok = answerMatches(v, api.answer, api.alt);
      recordHistory(api, {
        question: 'Emoji: ' + (sets[title] || []).join(' '),
        yourAnswer: v, correctAnswer: api.answer, correct: ok, skipped: v == null
      });
      if (ok) {
        api.score++;
        api.stage.insertAdjacentHTML('beforeend', '<div class="ag-verdict ok">Correct! <b>' + esc(api.answer) + '</b></div>');
        revealFeedback(api);
        setTimeout(function () { nextEmojiRound(api); }, HOLD_RIGHT);
      } else {
        wrongAnswer(api, api.answer, nextEmojiRound);
      }
    }, true, { exclude: api.answer });
  }

  /* ══════════════════════════════════════════════════════════════════════
     4. TRUE OR FALSE
     ══════════════════════════════════════════════════════════════════════ */
  function buildTrueFalseGame(api) {
    var facts = window.TF_FACTS || [];
    startScreen(api, 'truefalse', 'TRUE OR FALSE',
      'Ten statements - exactly five are true and five are lies. Read carefully and call it.',
      'agTfStart', function () {
        var freshFacts = facts.filter(function (fact) { return !questionIsRecent(fact[0]); });
        var trueCount = freshFacts.filter(function (fact) { return !!fact[1]; }).length;
        var falseCount = freshFacts.length - trueCount;
        api.facts = balancedFactRound(trueCount >= 5 && falseCount >= 5 ? freshFacts : facts, 10);
        api.facts.forEach(function (fact) { rememberQuestion(fact[0]); });
        api.round = 0;
        api.score = 0;
        /* ten statements, not the default five: the round builder hands back
           exactly five truths and five lies, so the whole set has to be played
           or the "five and five" promise on the start screen is a lie too. */
        api.rounds = 10;
        nextTfRound(api);
      });
  }

  function nextTfRound(api) {
    if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
    api.round++;
    var f = api.facts[(api.round - 1) % api.facts.length];
    if (!f) return api.finish(api.score, api.rounds);
    api.truth = !!f[1];
    api.stage.innerHTML = roundHead(api, 'True or false?') +
      '<div class="ag-tf-claim">' + esc(f[0]) + '</div>' +
      '<div class="ag-tf-btns">' +
        '<button class="ag-btn ag-btn--tf" id="agTfTrue">TRUE</button>' +
        '<button class="ag-btn ag-btn--tf" id="agTfFalse">FALSE</button>' +
      '</div>';
    /* the red strip skips: it gives the call away through the LOL line */
    api._answerText = api.truth ? 'TRUE' : 'FALSE';
    api._onSkip = function () {
      recordHistory(api, {
        question: f[0], yourAnswer: 'Skipped', correctAnswer: api._answerText,
        correct: false, skipped: true
      });
      skipVerdict(api, api._answerText, nextTfRound);
    };
    function answered(said) {
      var ok = (said === api.truth);
      recordHistory(api, {
        question: f[0], yourAnswer: said ? 'TRUE' : 'FALSE', correctAnswer: api._answerText,
        correct: ok, skipped: false
      });
      if (ok) api.score++;
      var explanation = String(f[2] || (api.truth
        ? 'The statement matches the anime canon.'
        : 'The statement contradicts what happens in the anime.'));
      api.stage.insertAdjacentHTML('beforeend',
        '<div class="ag-verdict ' + (ok ? 'ok' : 'no') + '">' +
          (ok ? 'Correct!' : '<b>Correct answer: ' + (api.truth ? 'TRUE' : 'FALSE') + '.</b><br>' + esc(explanation)) + '</div>');
      if (!ok) {
        var nextRow = document.querySelector('#agNextRow');
        if (nextRow) {
          nextRow.hidden = false;
          var persistentBtn = nextRow.querySelector('#agNextRound');
          if (persistentBtn) {
            persistentBtn.onclick = function () {
              if (api._nextClicked) return;
              api._nextClicked = true;
              nextTfRound(api);
            };
          }
        }
      }
      setTimeout(function () {
        if (api._nextClicked) return;
        nextTfRound(api);
      }, ok ? HOLD_RIGHT : HOLD_WRONG);
    }
    api.stage.querySelector('#agTfTrue').onclick = function () { answered(true); };
    api.stage.querySelector('#agTfFalse').onclick = function () { answered(false); };
  }

  /* ══════════════════════════════════════════════════════════════════════
     5. ANIME WORDLE
     ══════════════════════════════════════════════════════════════════════ */
  function buildWordleGame(api) {
    startScreen(api, 'wordle', 'GUESS THE TITLE',
      'Six guesses at the anime title. Green means the letter is in the right place, yellow means it is in the title somewhere else.',
      'agWordleStart', function () {
        var pool = famousPool().filter(function (a) {
          var t = a.title.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
          return t.length >= 4 && t.length <= 16 && a.title.indexOf('(') === -1 && a.title.indexOf(':') === -1;
        });
        if (pool.length < 10) pool = famousPool();
        var picked = pickQuestion(pool, function (item) { return item.title; });
        api.answer = picked.title;
        api.alt = [];
        /* the word is the title without any punctuation - the tiles and the
           guess always use the same letters, so the length always matches */
        api.word = picked.title.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
        api.guesses = [];
        api._wordleSeq = 1;
        api.round = 1;
        api.rounds = 6;
        drawWordle(api);
      });
  }

  function drawWordle(api) {
    var w = api.word;
    var rows = '';
    for (var r = 0; r < 6; r++) {
      var g = (api.guesses[r] || '').toUpperCase();
      var cells = '';
      for (var i = 0; i < w.length; i++) {
        var ch = g[i] || '';
        var cls = '';
        if (ch) {
          if (ch === w[i].toUpperCase()) cls = 'ag-wl--right';
          else if (w.toUpperCase().indexOf(ch) > -1) cls = 'ag-wl--wrong';
          else cls = 'ag-wl--miss';
        }
        cells += '<span class="ag-wl-cell ' + cls + '">' + esc(ch) + '</span>';
      }
      rows += '<div class="ag-wl-row">' + cells + '</div>';
    }
    api.stage.innerHTML = roundHead(api, 'Guess the title') +
      '<div class="ag-wordle">' + rows + '</div>';
    answerRow(api, 'agWordleInput', 'Type the title...', function (v) {
      var g = norm(v);
      if (!g) return;
      var letters = g.replace(/ /g, '');
      var want = api.word.replace(/ /g, '');
      if (letters.length !== want.length) {
        api.stage.insertAdjacentHTML('beforeend',
          '<div class="ag-verdict no">Wrong number of letters - the title has ' + want.length + '.</div>');
        return;
      }
      api.guesses.push(g);
      var win = g === api.word;
      api.stage.insertAdjacentHTML('beforeend',
        '<div class="ag-verdict ' + (win ? 'ok' : 'no') + '">' +
          (win ? 'Solved in ' + api.guesses.length + '! It was <b>' + esc(api.answer) + '</b>' :
            (api.guesses.length >= 6 ? 'Out of guesses - it was <b>' + esc(api.answer) + '</b>' : 'Keep going...')) +
        '</div>');
      revealFeedback(api);
      if (win || api.guesses.length >= 6) {
        recordHistory(api, {
          slot: 'wordle:' + (api._wordleSeq || 1),
          question: 'Guess the title (' + want.length + ' letters)',
          yourAnswer: api.guesses.map(function (g) { return String(g).toUpperCase(); }).join(' → '),
          correctAnswer: api.answer, correct: win, skipped: false
        });
        setTimeout(function () { api.finish(win ? 1 : 0, 1); }, HOLD_WRONG);
      } else {
        setTimeout(function () { drawWordle(api); }, 1400);
      }
    }, true, { exclude: api.answer, search: false });
    /* skip reveals the answer and moves to a fresh title instead of sticking
       on a fake result card */
    api._onSkip = function () {
      recordHistory(api, {
        slot: 'wordle:' + (api._wordleSeq || 1),
        question: 'Guess the title (' + api.word.replace(/ /g, '').length + ' letters)',
        yourAnswer: 'Skipped', correctAnswer: api.answer, correct: false, skipped: true
      });
      skipVerdict(api, api.answer, function (a) { nextWordleRound(a); });
    };
  }

  function nextWordleRound(api) {
    var pool = famousPool().filter(function (a) {
      var t = a.title.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
      return t.length >= 4 && t.length <= 16 && a.title.indexOf('(') === -1 && a.title.indexOf(':') === -1;
    });
    if (pool.length < 10) pool = famousPool();
    var picked = pickQuestion(pool, function (item) { return item.title; });
    api.answer = picked.title;
    api.word = picked.title.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    api.guesses = [];
    api._wordleSeq = (api._wordleSeq || 1) + 1;
    api.round = 1;
    drawWordle(api);
  }


  function buildScrambleGame(api) {
    startScreen(api, 'scramble', 'TITLE SCRAMBLE',
      'The anime title comes back in pieces. Put it back together - spelling is forgiving.',
      'agScrambleStart', function () {
        var pool = famousPool().filter(function (a) {
          return (a.title.match(/[a-z0-9]{3,}/gi) || []).length >= 2;
        });
        api.pool = pool;
        api.round = 0;
        api.score = 0;
        nextScrambleRound(api);
      });
  }
  function nextScrambleRound(api) {
    if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
    api.round++;
    var a = pickQuestion(api.pool, function (item) { return item.title; });
    api.answer = a.title;
    api.alt = [];
    var parts = a.title.match(/[a-z0-9]+|[^a-z0-9]+/gi) || [a.title];
    var wordIndexes = [];
    parts.forEach(function (part, index) {
      if (/^[a-z0-9]{3,}$/i.test(part)) wordIndexes.push(index);
    });
    var keepIndex = wordIndexes[Math.floor(rnd() * wordIndexes.length)];
    var mixed = parts.map(function (part, index) {
      if (!/^[a-z0-9]{3,}$/i.test(part) || index === keepIndex) return part;
      var chars = part.toLowerCase().split('');
      for (var i = chars.length - 1; i > 0; i--) {
        var j = Math.floor(rnd() * (i + 1));
        var t = chars[i]; chars[i] = chars[j]; chars[j] = t;
      }
      if (chars.join('') === part.toLowerCase()) chars.push(chars.shift());
      if (part.charAt(0) === part.charAt(0).toUpperCase()) chars[0] = chars[0].toUpperCase();
      return chars.join('');
    }).join('');
    api.stage.innerHTML = roundHead(api, 'Unscramble the title') +
      '<div class="ag-scramble ag-scramble--words">' + esc(mixed) + '</div>';
    answerRow(api, 'agScrambleInput', 'Type the title…', function (v) {
      var ok = answerMatches(v, api.answer, api.alt);
      recordHistory(api, {
        question: 'Unscramble: ' + mixed,
        yourAnswer: v, correctAnswer: api.answer, correct: ok, skipped: v == null
      });
      if (ok) {
        api.score++;
        api.stage.insertAdjacentHTML('beforeend', '<div class="ag-verdict ok">Correct! <b>' + esc(api.answer) + '</b></div>');
        revealFeedback(api);
        setTimeout(function () { nextScrambleRound(api); }, HOLD_RIGHT);
      } else {
        wrongAnswer(api, api.answer, nextScrambleRound);
      }
    }, true, { exclude: api.answer });
  }

  /* ══════════════════════════════════════════════════════════════════════
     7. INITIALS CHALLENGE
     ══════════════════════════════════════════════════════════════════════ */
  function buildInitialsGame(api) {
    startScreen(api, 'initials', 'INITIALS CHALLENGE',
      'The first letters of the title, one hint and nothing else. Type the anime.',
      'agInitialsStart', function () {
        var pool = famousPool().filter(function (a) { return a.title.replace(/[^a-z0-9 ]/gi, '').length >= 6; });
        api.pool = pool;
        api.round = 0;
        api.score = 0;
        nextInitialsRound(api);
      });
  }
  function nextInitialsRound(api) {
    if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
    api.round++;
    var a = pickQuestion(api.pool, function (item) { return item.title; });
    api.answer = a.title;
    api.alt = [];
    var initials = a.title.split(/\s+/).map(function (w) { return w.charAt(0); }).join(' ').toUpperCase();
    var initialsDisplay = initials.split(' ').join(' _ ') + ' _';
    var hint = (a.genres && a.genres.length ? a.genres[0] : 'Anime') + (a.year ? ' • ' + a.year : '');
    api.stage.innerHTML = roundHead(api, '') +
      '<div class="ag-initials">' + esc(initialsDisplay) + '</div>' +
      '<div class="ag-genre-year">' + esc(hint) + '</div>' +
      '<div class="ag-prompt">What is the Anime name?</div>';
    answerRow(api, 'agInitialsInput', 'Type the anime title…', function (v) {
      var ok = answerMatches(v, api.answer, api.alt);
      recordHistory(api, {
        question: 'Initials: ' + initialsDisplay + ' · ' + hint,
        yourAnswer: v, correctAnswer: api.answer, correct: ok, skipped: v == null
      });
      if (ok) {
        api.score++;
        var sc = api.wrap && api.wrap.querySelector('#agHudScore');
        if (sc) sc.textContent = api.score;
        api.stage.insertAdjacentHTML('beforeend', '<div class="ag-verdict ok">Correct! <b>' + esc(api.answer) + '</b></div>');
        revealFeedback(api);
        setTimeout(function () { nextInitialsRound(api); }, HOLD_RIGHT);
      } else {
        wrongAnswer(api, api.answer, nextInitialsRound);
      }
    }, true, { exclude: api.answer });
  }



  /* ══════════════════════════════════════════════════════════════════════
     7B. GUESS THE DIALOGUE — curated EN / JA / HI lines, 5 rounds
     ══════════════════════════════════════════════════════════════════════ */
  var currentDialogueAudio = null;
  function dialogueStopSpeech() {
    try { if (window.speechSynthesis && window.speechSynthesis.cancel) window.speechSynthesis.cancel(); } catch (e) {}
    if (currentDialogueAudio) {
      var a = currentDialogueAudio;
      currentDialogueAudio = null;
      try {
        a.onerror = null;
        a.onended = null;
        a.oncanplaythrough = null;
        a.pause();
        a.currentTime = 0;
      } catch (e) {}
    }
  }
  function dialogueLanguageLabel(lang) {
    if (lang === 'ja') return '日本語 · Japanese';
    if (lang === 'hi') return 'हिन्दी · Hindi';
    return 'English';
  }
  // Dialogue audio manifest: maps audio IDs to file paths under Assets/audio/dialogues/
  var dialogueAudioManifest = {
    'dlg-en-01': 'Assets/audio/dialogues/dlg-en-01.mp3',
    'dlg-en-02': 'Assets/audio/dialogues/dlg-en-02.mp3',
    'dlg-en-03': 'Assets/audio/dialogues/dlg-en-03.mp3',
    'dlg-en-04': 'Assets/audio/dialogues/dlg-en-04.mp3',
    'dlg-en-05': 'Assets/audio/dialogues/dlg-en-05.mp3',
    'dlg-en-06': 'Assets/audio/dialogues/dlg-en-06.mp3',
    'dlg-en-07': 'Assets/audio/dialogues/dlg-en-07.mp3',
    'dlg-en-08': 'Assets/audio/dialogues/dlg-en-08.mp3',
    'dlg-en-09': 'Assets/audio/dialogues/dlg-en-09.mp3',
    'dlg-en-10': 'Assets/audio/dialogues/dlg-en-10.mp3',
    'dlg-en-11': 'Assets/audio/dialogues/dlg-en-11.mp3',
    'dlg-en-12': 'Assets/audio/dialogues/dlg-en-12.mp3',
    'dlg-en-13': 'Assets/audio/dialogues/dlg-en-13.mp3',
    'dlg-en-14': 'Assets/audio/dialogues/dlg-en-14.mp3',
    'dlg-en-15': 'Assets/audio/dialogues/dlg-en-15.mp3',
    'dlg-en-16': 'Assets/audio/dialogues/dlg-en-16.mp3',
    'dlg-en-17': 'Assets/audio/dialogues/dlg-en-17.mp3',
    'dlg-en-18': 'Assets/audio/dialogues/dlg-en-18.mp3',
    'dlg-en-19': 'Assets/audio/dialogues/dlg-en-19.mp3',
    'dlg-en-20': 'Assets/audio/dialogues/dlg-en-20.mp3',
    'dlg-en-21': 'Assets/audio/dialogues/dlg-en-21.mp3',
    'dlg-en-22': 'Assets/audio/dialogues/dlg-en-22.mp3',
    'dlg-en-23': 'Assets/audio/dialogues/dlg-en-23.mp3',
    'dlg-en-24': 'Assets/audio/dialogues/dlg-en-24.mp3',
    'dlg-en-25': 'Assets/audio/dialogues/dlg-en-25.mp3',
    'dlg-en-26': 'Assets/audio/dialogues/dlg-en-26.mp3',
    'dlg-en-27': 'Assets/audio/dialogues/dlg-en-27.mp3',
    'dlg-en-28': 'Assets/audio/dialogues/dlg-en-28.mp3',
    'dlg-en-29': 'Assets/audio/dialogues/dlg-en-29.mp3',
    'dlg-en-30': 'Assets/audio/dialogues/dlg-en-30.mp3',
    'dlg-en-31': 'Assets/audio/dialogues/dlg-en-31.mp3',
    'dlg-en-32': 'Assets/audio/dialogues/dlg-en-32.mp3',
    'dlg-en-33': 'Assets/audio/dialogues/dlg-en-33.mp3',
    'dlg-en-34': 'Assets/audio/dialogues/dlg-en-34.mp3',
    'dlg-en-35': 'Assets/audio/dialogues/dlg-en-35.mp3',
    'dlg-en-36': 'Assets/audio/dialogues/dlg-en-36.mp3',
    'dlg-en-37': 'Assets/audio/dialogues/dlg-en-37.mp3',
    'dlg-en-38': 'Assets/audio/dialogues/dlg-en-38.mp3',
    'dlg-en-39': 'Assets/audio/dialogues/dlg-en-39.mp3',
    'dlg-en-40': 'Assets/audio/dialogues/dlg-en-40.mp3',
    'dlg-en-41': 'Assets/audio/dialogues/dlg-en-41.mp3',
    'dlg-en-42': 'Assets/audio/dialogues/dlg-en-42.mp3',
    'dlg-en-43': 'Assets/audio/dialogues/dlg-en-43.mp3',
    'dlg-en-44': 'Assets/audio/dialogues/dlg-en-44.mp3',
    'dlg-ja-01': 'Assets/audio/dialogues/dlg-ja-01.mp3',
    'dlg-ja-02': 'Assets/audio/dialogues/dlg-ja-02.mp3',
    'dlg-ja-03': 'Assets/audio/dialogues/dlg-ja-03.mp3',
    'dlg-ja-04': 'Assets/audio/dialogues/dlg-ja-04.mp3',
    'dlg-ja-05': 'Assets/audio/dialogues/dlg-ja-05.mp3',
    'dlg-ja-06': 'Assets/audio/dialogues/dlg-ja-06.mp3',
    'dlg-ja-07': 'Assets/audio/dialogues/dlg-ja-07.mp3',
    'dlg-ja-08': 'Assets/audio/dialogues/dlg-ja-08.mp3',
    'dlg-ja-09': 'Assets/audio/dialogues/dlg-ja-09.mp3',
    'dlg-ja-10': 'Assets/audio/dialogues/dlg-ja-10.mp3',
    'dlg-ja-11': 'Assets/audio/dialogues/dlg-ja-11.mp3',
    'dlg-ja-12': 'Assets/audio/dialogues/dlg-ja-12.mp3',
    'dlg-ja-13': 'Assets/audio/dialogues/dlg-ja-13.mp3',
    'dlg-ja-14': 'Assets/audio/dialogues/dlg-ja-14.mp3',
    'dlg-ja-15': 'Assets/audio/dialogues/dlg-ja-15.mp3',
    'dlg-ja-16': 'Assets/audio/dialogues/dlg-ja-16.mp3',
    'dlg-ja-17': 'Assets/audio/dialogues/dlg-ja-17.mp3',
    'dlg-ja-18': 'Assets/audio/dialogues/dlg-ja-18.mp3',
    'dlg-ja-19': 'Assets/audio/dialogues/dlg-ja-19.mp3',
    'dlg-ja-20': 'Assets/audio/dialogues/dlg-ja-20.mp3',
    'dlg-ja-21': 'Assets/audio/dialogues/dlg-ja-21.mp3',
    'dlg-ja-22': 'Assets/audio/dialogues/dlg-ja-22.mp3',
    'dlg-ja-23': 'Assets/audio/dialogues/dlg-ja-23.mp3',
    'dlg-ja-24': 'Assets/audio/dialogues/dlg-ja-24.mp3',
    'dlg-ja-25': 'Assets/audio/dialogues/dlg-ja-25.mp3',
    'dlg-ja-26': 'Assets/audio/dialogues/dlg-ja-26.mp3',
    'dlg-ja-27': 'Assets/audio/dialogues/dlg-ja-27.mp3',
    'dlg-ja-28': 'Assets/audio/dialogues/dlg-ja-28.mp3',
    'dlg-ja-29': 'Assets/audio/dialogues/dlg-ja-29.mp3',
    'dlg-ja-30': 'Assets/audio/dialogues/dlg-ja-30.mp3',
    'dlg-ja-31': 'Assets/audio/dialogues/dlg-ja-31.mp3',
    'dlg-ja-32': 'Assets/audio/dialogues/dlg-ja-32.mp3',
    'dlg-ja-33': 'Assets/audio/dialogues/dlg-ja-33.mp3',
    'dlg-ja-34': 'Assets/audio/dialogues/dlg-ja-34.mp3',
    'dlg-ja-35': 'Assets/audio/dialogues/dlg-ja-35.mp3',
    'dlg-ja-36': 'Assets/audio/dialogues/dlg-ja-36.mp3',
    'dlg-ja-37': 'Assets/audio/dialogues/dlg-ja-37.mp3',
    'dlg-ja-38': 'Assets/audio/dialogues/dlg-ja-38.mp3',
    'dlg-ja-39': 'Assets/audio/dialogues/dlg-ja-39.mp3',
    'dlg-ja-40': 'Assets/audio/dialogues/dlg-ja-40.mp3',
    'dlg-ja-41': 'Assets/audio/dialogues/dlg-ja-41.mp3',
    'dlg-ja-42': 'Assets/audio/dialogues/dlg-ja-42.mp3',
    'dlg-ja-43': 'Assets/audio/dialogues/dlg-ja-43.mp3',
    'dlg-ja-44': 'Assets/audio/dialogues/dlg-ja-44.mp3',
    'dlg-ja-45': 'Assets/audio/dialogues/dlg-ja-45.mp3',
    'dlg-hi-01': 'Assets/audio/dialogues/dlg-hi-01.mp3',
    'dlg-hi-02': 'Assets/audio/dialogues/dlg-hi-02.mp3',
    'dlg-hi-03': 'Assets/audio/dialogues/dlg-hi-03.mp3',
    'dlg-hi-04': 'Assets/audio/dialogues/dlg-hi-04.mp3',
    'dlg-hi-05': 'Assets/audio/dialogues/dlg-hi-05.mp3',
    'dlg-hi-06': 'Assets/audio/dialogues/dlg-hi-06.mp3',
    'dlg-hi-07': 'Assets/audio/dialogues/dlg-hi-07.mp3',
    'dlg-hi-08': 'Assets/audio/dialogues/dlg-hi-08.mp3',
    'dlg-hi-09': 'Assets/audio/dialogues/dlg-hi-09.mp3',
    'dlg-hi-10': 'Assets/audio/dialogues/dlg-hi-10.mp3',
    'dlg-hi-11': 'Assets/audio/dialogues/dlg-hi-11.mp3',
    'dlg-hi-12': 'Assets/audio/dialogues/dlg-hi-12.mp3',
    'dlg-hi-13': 'Assets/audio/dialogues/dlg-hi-13.mp3',
    'dlg-hi-14': 'Assets/audio/dialogues/dlg-hi-14.mp3',
    'dlg-hi-15': 'Assets/audio/dialogues/dlg-hi-15.mp3',
    'dlg-hi-16': 'Assets/audio/dialogues/dlg-hi-16.mp3',
    'dlg-hi-17': 'Assets/audio/dialogues/dlg-hi-17.mp3',
    'dlg-hi-18': 'Assets/audio/dialogues/dlg-hi-18.mp3',
    'dlg-hi-19': 'Assets/audio/dialogues/dlg-hi-19.mp3',
    'dlg-hi-20': 'Assets/audio/dialogues/dlg-hi-20.mp3',
    'dlg-hi-21': 'Assets/audio/dialogues/dlg-hi-21.mp3',
    'dlg-hi-22': 'Assets/audio/dialogues/dlg-hi-22.mp3',
    'dlg-hi-23': 'Assets/audio/dialogues/dlg-hi-23.mp3',
    'dlg-hi-24': 'Assets/audio/dialogues/dlg-hi-24.mp3',
    'dlg-hi-25': 'Assets/audio/dialogues/dlg-hi-25.mp3',
    'dlg-hi-26': 'Assets/audio/dialogues/dlg-hi-26.mp3',
    'dlg-hi-27': 'Assets/audio/dialogues/dlg-hi-27.mp3',
    'dlg-hi-28': 'Assets/audio/dialogues/dlg-hi-28.mp3',
    'dlg-hi-29': 'Assets/audio/dialogues/dlg-hi-29.mp3',
    'dlg-hi-30': 'Assets/audio/dialogues/dlg-hi-30.mp3',
    'dlg-hi-31': 'Assets/audio/dialogues/dlg-hi-31.mp3',
    'dlg-hi-32': 'Assets/audio/dialogues/dlg-hi-32.mp3',
    'dlg-hi-33': 'Assets/audio/dialogues/dlg-hi-33.mp3',
    'dlg-hi-34': 'Assets/audio/dialogues/dlg-hi-34.mp3',
    'dlg-hi-35': 'Assets/audio/dialogues/dlg-hi-35.mp3',
    'dlg-hi-36': 'Assets/audio/dialogues/dlg-hi-36.mp3',
    'dlg-hi-37': 'Assets/audio/dialogues/dlg-hi-37.mp3',
    'dlg-hi-38': 'Assets/audio/dialogues/dlg-hi-38.mp3',
    'dlg-hi-39': 'Assets/audio/dialogues/dlg-hi-39.mp3',
    'dlg-hi-40': 'Assets/audio/dialogues/dlg-hi-40.mp3',
    'dlg-hi-41': 'Assets/audio/dialogues/dlg-hi-41.mp3',
    'dlg-hi-42': 'Assets/audio/dialogues/dlg-hi-42.mp3',
    'dlg-hi-43': 'Assets/audio/dialogues/dlg-hi-43.mp3',
    'dlg-hi-44': 'Assets/audio/dialogues/dlg-hi-44.mp3',
    'dlg-hi-45': 'Assets/audio/dialogues/dlg-hi-45.mp3',
    'dlg-hi-46': 'Assets/audio/dialogues/dlg-hi-46.mp3',
    'dlg-hi-47': 'Assets/audio/dialogues/dlg-hi-47.mp3',
    'dlg-hi-48': 'Assets/audio/dialogues/dlg-hi-48.mp3',
    'dlg-hi-49': 'Assets/audio/dialogues/dlg-hi-49.mp3',
    'dlg-hi-50': 'Assets/audio/dialogues/dlg-hi-50.mp3',
  };

  function dialogueAudioStatus(orb, btn, message) {
    if (orb) orb.classList.add('is-speaking');
    if (btn) btn.textContent = message || '🔊';
    // Schedule removal after a brief notice period
    setTimeout(function () {
      dialogueStopSpeech();
      if (orb) orb.classList.remove('is-speaking');
      if (btn) btn.textContent = '🔊 Play again';
    }, 3000);
  }

  function dialogueSpeak(item, orb, btn) {
    dialogueStopSpeech();
    var audioId = item.audio || null;
    var hasAudioFile = audioId && dialogueAudioManifest[audioId] ? true : false;

    if (!hasAudioFile) {
      // No audio manifest entry — show status notice, do NOT fall back to TTS
      if (btn) btn.textContent = '🔇 Audio unavailable';
      if (orb) orb.classList.add('is-speaking');
      setTimeout(function () {
        if (orb) orb.classList.remove('is-speaking');
        if (btn) btn.textContent = '🔊 Play again';
      }, 2000);
      return;
    }

    // Try to play the audio file. Resolve against the JS folder so it still
    // works after the route is pushed to /games/<name>.
    var audioSrc;
    try {
      audioSrc = new URL('../' + dialogueAudioManifest[audioId], SITE_BASE).href;
    } catch (e) {
      audioSrc = dialogueAudioManifest[audioId];
    }
    var audio = new window.Audio(audioSrc);
    currentDialogueAudio = audio;
    function showMissing() {
      if (currentDialogueAudio !== audio) return;
      currentDialogueAudio = null;
      if (btn) { btn.classList.remove('is-playing'); btn.textContent = '🔇 Audio file missing'; }
      if (orb) orb.classList.remove('is-speaking');
      setTimeout(function () {
        if (btn && btn.textContent === '🔇 Audio file missing') btn.textContent = '🔊 Play again';
      }, 2000);
    }
    audio.onerror = showMissing;
    audio.onended = function () {
      if (currentDialogueAudio !== audio) return;
      currentDialogueAudio = null;
      if (orb) orb.classList.remove('is-speaking');
      if (btn) { btn.classList.remove('is-playing'); btn.textContent = '🔊 Play again'; }
    };
    if (orb) orb.classList.add('is-speaking');
    if (btn) btn.classList.add('is-playing');
    try {
      var playPromise = audio.play();
      if (playPromise && playPromise.catch) playPromise.catch(showMissing);
    } catch (e) {
      showMissing();
    }
  }
  function buildDialogueGame(api) {
    startScreen(api, 'dialogue', 'GUESS THE DIALOGUE',
      'A famous anime dialogue appears in English, Japanese or Hindi. Read it, listen to it, and name the character who spoke it. Spelling is forgiving.',
      'agDialogueStart', function () {
        var pool = (window.ANIME_DIALOGUES || []).filter(function (d) { return d && d.text && d.speaker; });
        if (!pool.length) {
          api.stage.innerHTML = '<div class="ag-start"><div class="ag-start-title">Dialogue list missing</div>' +
            '<p class="ag-start-note">The curated dialogue pool could not be loaded.</p></div>';
          return;
        }
        api.pool = pool;
        api.round = 0;
        api.rounds = 5;
        api.score = 0;
        nextDialogueRound(api);
      });
  }
  function nextDialogueRound(api) {
    dialogueStopSpeech();
    if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
    api.round++;
    var item = pickQuestion(api.pool, function (d) { return d.speaker + '|' + d.text; });
    if (!item) return api.finish(api.score, api.rounds);
    api.answer = item.speaker;
    api.alt = item.alt || [];
    api._roundItem = item;
    var lang = item.lang || 'en';
    api.stage.innerHTML = roundHead(api, 'Round ' + api.round + ' of ' + api.rounds + ' · Guess the speaker') +
      '<div class="ag-dialogue">' +
        '<div class="ag-dialogue-orb" id="agDialogueOrb" aria-hidden="true">' +
          '<span class="ag-dialogue-rays"></span>' +
          '<span class="ag-dialogue-ring"></span>' +
          '<span class="ag-dialogue-core">?</span>' +
        '</div>' +
        '<div class="ag-dialogue-meta">' +
          '<span class="ag-dialogue-lang">' + esc(dialogueLanguageLabel(lang)) + '</span>' +
          '<span class="ag-dialogue-rounddots" aria-hidden="true">' +
            [1, 2, 3, 4, 5].map(function (n) {
              return '<i class="' + (n <= api.round ? 'is-on' : '') + (n === api.round ? ' is-now' : '') + '"></i>';
            }).join('') +
          '</span>' +
        '</div>' +
        '<div class="ag-dialogue-card">' +
          '<div class="ag-dialogue-text">“' + esc(item.text) + '”</div>' +
          (item.romaji ? '<div class="ag-dialogue-romaji">' + esc(item.romaji) + '</div>' : '') +
          (item.translation ? '<div class="ag-dialogue-trans">' + esc(item.translation) + '</div>' : '') +
        '</div>' +
        '<button type="button" class="ag-dialogue-replay" id="agDialogueReplay">🔊 Play again</button>' +
      '</div>';
    var orb = api.stage.querySelector('#agDialogueOrb');
    var replay = api.stage.querySelector('#agDialogueReplay');
    if (replay) {
      replay.onclick = function () {
        replay.textContent = '🔊 Play again';
        dialogueSpeak(item, orb, replay);
      };
    }
    scheduleMiniTimeout(function () {
      if (api.stage && api.stage.querySelector('#agDialogueOrb') === orb) dialogueSpeak(item, orb, replay);
    }, 280);
    answerRow(api, 'agDialogueInput', 'Type the character name…', function (v) {
      silenceOrb();
      var ok = answerMatches(v, api.answer, api.alt);
      recordHistory(api, {
        question: '“' + item.text + '”',
        yourAnswer: v, correctAnswer: item.speaker + ' (' + item.anime + ')',
        correct: ok, skipped: v == null
      });
      if (ok) {
        api.score++;
        var sc = api.wrap && api.wrap.querySelector('#agHudScore');
        if (sc) sc.textContent = api.score;
        api.stage.insertAdjacentHTML('beforeend',
          '<div class="ag-verdict ok">Correct! <b>' + esc(item.speaker) + '</b> · ' + esc(item.anime) + '</div>');
        revealFeedback(api);
        scheduleMiniTimeout(function () { nextDialogueRound(api); }, HOLD_RIGHT);
      } else {
        wrongAnswer(api, item.speaker + ' (' + item.anime + ')', nextDialogueRound);
      }
    }, true, { search: false });
    function silenceOrb() {
      dialogueStopSpeech();
      if (orb) orb.classList.remove('is-speaking');
      if (replay) replay.classList.remove('is-playing');
    }
  }

  /* ══════════════════════════════════════════════════════════════════════
     7C. ANIME IN WORDS — 400+ curated special clue words, 5 rounds
     ══════════════════════════════════════════════════════════════════════ */
  function buildAnimeWordsGame(api) {
    var clueMap = window.ANIME_WORD_CLUES || {};
    var altMap = window.ANIME_WORD_ALTS || {};
    var entries = Object.keys(clueMap).map(function (clue) {
      var answer = clueMap[clue];
      return { clue: clue, answer: answer, alt: altMap[answer] || [] };
    });
    startScreen(api, 'animewords', 'ANIME IN WORDS',
      'One special clue word, one anime. Type the title in the search box - easy words hide famous series and hard words test a true fan.',
      'agWordsStart', function () {
        if (!entries.length) {
          api.stage.innerHTML = '<div class="ag-start"><div class="ag-start-title">Clue list missing</div>' +
            '<p class="ag-start-note">The curated clue word list could not be loaded.</p></div>';
          return;
        }
        api.pool = entries;
        api.round = 0;
        api.rounds = 5;
        api.score = 0;
        nextWordsRound(api);
      });
  }
  function nextWordsRound(api) {
    if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
    api.round++;
    var item = pickQuestion(api.pool, function (e) { return e.clue; });
    if (!item) return api.finish(api.score, api.rounds);
    api.answer = item.answer;
    api.alt = item.alt;
    api.stage.innerHTML = roundHead(api, 'Which anime does this clue belong to?') +
      '<div class="ag-word-clue">' +
        '<div class="ag-word-kicker">SPECIAL CLUE WORD</div>' +
        '<div class="ag-word-text">' + esc(item.clue) + '</div>' +
        '<div class="ag-word-sub">One word · one series</div>' +
      '</div>';
    answerRow(api, 'agWordsInput', 'Search the anime title…', function (v) {
      var ok = answerMatches(v, item.answer, item.alt);
      recordHistory(api, {
        question: 'Clue word: ' + item.clue,
        yourAnswer: v, correctAnswer: item.answer, correct: ok, skipped: v == null
      });
      if (ok) {
        api.score++;
        var sc = api.wrap && api.wrap.querySelector('#agHudScore');
        if (sc) sc.textContent = api.score;
        api.stage.insertAdjacentHTML('beforeend',
          '<div class="ag-verdict ok">Correct! <b>' + esc(item.answer) + '</b></div>');
        revealFeedback(api);
        scheduleMiniTimeout(function () { nextWordsRound(api); }, HOLD_RIGHT);
      } else {
        wrongAnswer(api, item.answer, nextWordsRound);
      }
    }, true, { type: 'search' });
  }

  /* ══════════════════════════════════════════════════════════════════════
     7D. NAME OF AN ANIME — randomized prompts, multi-answer, top-3 skip
     ══════════════════════════════════════════════════════════════════════ */
  function buildNameAnimePrompts() {
    var dbList = buildDb();
    var seen = {};
    var titles = [];
    dbList.forEach(function (a) {
      var t = String(a.title || '').trim();
      if (!t) return;
      var k = t.toLowerCase();
      if (seen[k]) return;
      seen[k] = 1;
      titles.push({ title: t, id: a.id || 9999 });
    });
    titles.sort(function (a, b) { return a.id - b.id; });
    var prompts = [];
    function add(key, category, label, answers) {
      var unique = [];
      answers.forEach(function (t) { if (unique.indexOf(t) === -1) unique.push(t); });
      if (!unique.length) return;
      prompts.push({ key: key, category: category, label: label, answers: unique });
    }
    var starts = {}, ends = {}, words = {};
    titles.forEach(function (t) {
      var clean = t.title.replace(/[^A-Za-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (!clean) return;
      var first = clean.charAt(0).toUpperCase();
      var last = clean.charAt(clean.length - 1).toUpperCase();
      if (/[A-Z]/.test(first)) (starts[first] = starts[first] || []).push(t.title);
      if (/[A-Z]/.test(last)) (ends[last] = ends[last] || []).push(t.title);
      var wc = clean.split(/\s+/).filter(Boolean).length;
      if (wc >= 1 && wc <= 6) (words[wc] = words[wc] || []).push(t.title);
    });
    Object.keys(starts).sort().forEach(function (ch) {
      add('start:' + ch, 'STARTING LETTER', 'Anime starting with the letter "' + ch + '"', starts[ch]);
    });
    Object.keys(ends).sort().forEach(function (ch) {
      add('end:' + ch, 'ENDING LETTER', 'Anime ending with the letter "' + ch + '"', ends[ch]);
    });
    [1, 2, 3, 4, 5, 6].forEach(function (n) {
      if (words[n]) add('words:' + n, 'WORD COUNT', 'Anime title with ' + n + ' word' + (n > 1 ? 's' : ''), words[n]);
    });
    var themes = ['my', 'the', 'hero', 'skill', 'life', 'love', 'school', 'magic', 'world', 'demon', 'lord', 'king', 'sword', 'girl', 'day', 'night', 'blue', 'red', 'black', 'white', 'star', 'moon', 'sun', 'fire', 'water', 'wind', 'heart', 'dream', 'game', 'death', 'blood', 'soul', 'shadow', 'light', 'dark', 'high', 'another', 'reincarnated', 'strongest', 'villain', 'princess', 'academy', 'dungeon', 'village', 'ninja', 'pirate', 'angel', 'devil', 'dragon', 'god', 'goddess', 'reborn', 'reincarnation', 'marriage', 'married', 'sister', 'brother', 'friend', 'friends', 'class', 'club', 'idol', 'detective', 'doctor', 'assassin', 'hunter', 'warrior', 'samurai', 'knight', 'wizard', 'witch', 'alchemist', 'farmer', 'farm', 'shop', 'store', 'restaurant'];
    themes.forEach(function (theme) {
      var re = new RegExp('(^|[^a-z0-9])' + theme + '([^a-z0-9]|$)', 'i');
      var ans = titles.filter(function (t) { return re.test(t.title); }).map(function (t) { return t.title; });
      if (ans.length) add('has:' + theme, 'COMMON WORD', 'Anime containing the word "' + theme + '"', ans);
    });
    var num2 = [], num3 = [], byNum = {};
    titles.forEach(function (t) {
      var found = t.title.match(/\d+/g) || [];
      found.forEach(function (raw) {
        var digits = raw.replace(/^0+(?=\d)/, '');
        if (digits.length === 2) {
          if (num2.indexOf(t.title) === -1) num2.push(t.title);
          (byNum[digits] = byNum[digits] || []).push(t.title);
        }
        if (digits.length === 3) {
          if (num3.indexOf(t.title) === -1) num3.push(t.title);
          (byNum[digits] = byNum[digits] || []).push(t.title);
        }
      });
    });
    if (num2.length) add('num:2digit', 'NUMBER', 'Anime containing a 2-digit number', num2);
    if (num3.length) add('num:3digit', 'NUMBER', 'Anime containing a 3-digit number', num3);
    Object.keys(byNum).sort().forEach(function (num) {
      add('num:' + num, 'NUMBER', 'Anime containing the number ' + num, byNum[num]);
    });
    return prompts;
  }
  function buildNameAnimeGame(api) {
    startScreen(api, 'nameanime', 'NAME OF AN ANIME',
      'Every round gives a random clue: a starting letter, an ending letter, word count, a common word or a number. Any anime that fits is accepted.',
      'agNameAnimeStart', function () {
        var pool = buildNameAnimePrompts();
        if (!pool.length) {
          api.stage.innerHTML = '<div class="ag-start"><div class="ag-start-title">Anime list missing</div>' +
            '<p class="ag-start-note">The site anime list could not be loaded.</p></div>';
          return;
        }
        api.pool = pool;
        api.round = 0;
        api.rounds = 5;
        api.score = 0;
        nextNameAnimeRound(api);
      });
  }
  function nextNameAnimeRound(api) {
    if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
    api.round++;
    var prompt = pickQuestion(api.pool, function (p) { return p.key; });
    if (!prompt) return api.finish(api.score, api.rounds);
    var top3 = prompt.answers.slice(0, 3);
    var top3Text = top3.join(' / ');
    api.answer = prompt.answers[0];
    api.alt = prompt.answers.slice(1);
    api._top3Text = top3Text;
    api._answerText = top3Text;
    api.stage.innerHTML = roundHead(api, prompt.category + ' · ' + prompt.answers.length + ' possible answer' + (prompt.answers.length > 1 ? 's' : '')) +
      '<div class="ag-name-clue">' +
        '<div class="ag-name-kicker">' + esc(prompt.category) + '</div>' +
        '<div class="ag-name-prompt">' + esc(prompt.label) + '</div>' +
        '<div class="ag-name-note">Any anime that fits the clue is accepted · Skip shows the top 3</div>' +
      '</div>';
    var input = answerRow(api, 'agNameInput', 'Type an anime title…', function (v) {
      var matched = null;
      if (v) {
        for (var i = 0; i < prompt.answers.length; i++) {
          if (answerMatches(v, prompt.answers[i], [])) { matched = prompt.answers[i]; break; }
        }
      }
      recordHistory(api, {
        question: prompt.label,
        yourAnswer: v, correctAnswer: matched || top3Text,
        correct: !!matched, skipped: !v
      });
      if (matched) {
        api.score++;
        var sc = api.wrap && api.wrap.querySelector('#agHudScore');
        if (sc) sc.textContent = api.score;
        api.stage.insertAdjacentHTML('beforeend',
          '<div class="ag-verdict ok">Correct! <b>' + esc(matched) + '</b></div>');
        revealFeedback(api);
        scheduleMiniTimeout(function () { nextNameAnimeRound(api); }, HOLD_RIGHT);
      } else {
        wrongAnswer(api, top3Text, nextNameAnimeRound);
      }
    }, true, { search: false });
    api._onSkip = function () {
      if (input) input.disabled = true;
      var go = api.wrap && api.wrap.querySelector('#agNameInputGo');
      if (go) go.disabled = true;
      recordHistory(api, {
        question: prompt.label,
        yourAnswer: 'Skipped', correctAnswer: top3Text,
        correct: false, skipped: true
      });
      skipVerdict(api, top3Text, nextNameAnimeRound);
    };
  }

  /* ══════════════════════════════════════════════════════════════════════
     8. ANIME MEMORY
     ══════════════════════════════════════════════════════════════════════ */
  function buildMemoryGame(api) {
    startScreen(api, 'memory', 'ANIME MEMORY',
      'Twelve cards, six pairs of anime. Turn two at a time and find every pair in as few moves as you can.',
      'agMemoryStart', function () {
        var pool = famousPool().filter(function (a) { return a.poster; });
        var chosen = pickQuestionSet(pool, 6, function (item) { return item.title; });
        api.cards = [];
        chosen.forEach(function (a) {
          api.cards.push({ pair: a.title, img: a.poster, face: 'back', done: false });
          api.cards.push({ pair: a.title, img: a.poster, face: 'back', done: false });
        });
        api.cards = shuffle(api.cards);
        api.flipped = [];
        api.moves = 0;
        api.rounds = 1;
        drawMemory(api);
      });
  }


  function drawMemory(api) {
    var left = api.cards.filter(function (x) { return !x.done; }).length / 2;
    api.stage.innerHTML = roundHead(api, 'Find the pairs') +
      '<div class="ag-memstats">MOVES <b id="agMemMoves">' + api.moves + '</b> · PAIRS LEFT <b id="agMemLeft">' + left + '</b></div>' +
      '<div class="ag-memory">' + api.cards.map(function (c, i) {
        return '<button class="ag-mem' + (c.done ? ' ag-mem--done' : '') + (c.face === 'front' ? ' ag-mem--open' : '') + '" data-i="' + i + '">' +
          '<span class="ag-mem-face ag-mem-front" style="background-image:url(' + esc(c.img) + ')"></span>' +
          '<span class="ag-mem-face ag-mem-back">?</span>' +
        '</button>';
      }).join('') + '</div>';
    /* the red strip skips: it names the pairs still hidden and ends the run */
    var open = api.cards.filter(function (x) { return !x.done; }).map(function (x) { return x.pair; });
    var uniq = open.filter(function (v, i) { return open.indexOf(v) === i; });
    api._answerText = uniq.length ? uniq.join(', ') : 'all six pairs';
    api._onSkip = function () {
      api.cards.forEach(function (c) { c.done = true; });
      recordHistory(api, {
        question: 'Find all six anime pairs',
        yourAnswer: 'Skipped after ' + api.moves + ' moves',
        correctAnswer: api._answerText, correct: false, skipped: true
      });
      skipVerdict(api, api._answerText, function (a) { a.finish(Math.max(1, 13 - a.moves), 12); });
    };
    api.stage.querySelectorAll('.ag-mem').forEach(function (b) {
      b.onclick = function () {
        var i = parseInt(b.getAttribute('data-i'), 10);
        var card = api.cards[i];
        if (!card || card.done || card.face === 'front' || api.flipped.length >= 2) return;
        card.face = 'front';
        b.classList.add('ag-mem--open');
        api.flipped.push(i);
        if (api.flipped.length < 2) return;
        api.moves++;
        var a = api.cards[api.flipped[0]], c = api.cards[api.flipped[1]];
        var movesEl = api.stage.querySelector('#agMemMoves');
        if (movesEl) movesEl.textContent = api.moves;
        if (a.pair === c.pair) {
          a.done = c.done = true;
          api.flipped = [];
          setTimeout(function () { drawMemory(api); }, 450);
          if (!api.cards.some(function (x) { return !x.done; })) {
            recordHistory(api, {
              question: 'Find all six anime pairs',
              yourAnswer: 'Found all 6 pairs in ' + api.moves + ' moves',
              correctAnswer: 'All 6 pairs matched', correct: true, skipped: false
            });
            api.stage.insertAdjacentHTML('beforeend',
              '<div class="ag-verdict ok">All ' + (api.cards.length / 2) + ' pairs found in ' + api.moves + ' moves!</div>');
            setTimeout(function () { api.finish(Math.max(1, 13 - api.moves), 12); }, 1400);
          }
        } else {
          var b0 = api.stage.querySelector('.ag-mem[data-i="' + api.flipped[0] + '"]');
          var b1 = api.stage.querySelector('.ag-mem[data-i="' + api.flipped[1] + '"]');
          if (b0) b0.classList.add('ag-mem--shake');
          if (b1) b1.classList.add('ag-mem--shake');
          setTimeout(function () {
            a.face = 'back';
            c.face = 'back';
            api.flipped = [];
            drawMemory(api);
          }, 700);
        }
      };
    });
  }


  function buildTimelineGame(api) {
    startScreen(api, 'timeline', 'TIMELINE RUSH',
      'Five anime, one order. Put them from the oldest to the newest.',
      'agTimelineStart', function () {
        var pool = famousPool().filter(function (a) { return a.year > 1980; });
        api.pool = pool;
        api.round = 0;
        api.score = 0;
        nextTimelineRound(api);
      });
  }
  function nextTimelineRound(api) {
    if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
    api.round++;
    var five = pickQuestionSet(api.pool, 5, function (item) { return item.title; });
    api.order = five.slice();
    api.five = five.slice().sort(function (x, y) { return x.year - y.year; });
    api.stage.innerHTML = roundHead(api, 'Oldest to newest') +
      '<div class="ag-tl-hint">Move the anime with the arrows, oldest first - then lock the order.</div>' +
      '<div class="ag-timeline" id="agTimeline"></div>' +
      '<button class="ag-btn ag-btn--go ag-btn--big" id="agTimelineGo">LOCK THE ORDER</button>';
    /* the red strip skips: it hands over the right order through the LOL line */
    api._answerText = api.five.map(function (a) { return a.title + ' (' + a.year + ')'; }).join(' → ');
    var timelineQuestion = 'Oldest to newest: ' + api.five.map(function (a) { return a.title; }).join(' · ');
    api._onSkip = function () {
      recordHistory(api, {
        question: timelineQuestion, yourAnswer: 'Skipped',
        correctAnswer: api._answerText, correct: false, skipped: true
      });
      skipVerdict(api, api._answerText, nextTimelineRound);
    };
    drawTimeline(api);
    api.stage.querySelector('#agTimelineGo').onclick = function () {
      var years = api.order.map(function (a) { return a.year; });
      var right = 0;
      for (var i = 1; i < years.length; i++) if (years[i] > years[i - 1]) right++;
      recordHistory(api, {
        question: timelineQuestion,
        yourAnswer: api.order.map(function (a) { return a.title; }).join(' → '),
        correctAnswer: api._answerText,
        correct: right === 4, partial: right > 0 && right < 4, skipped: false,
        note: right + ' of 4 positions correct.'
      });
      api.score += right;
      api.stage.insertAdjacentHTML('beforeend',
        '<div class="ag-verdict ' + (right >= 3 ? 'ok' : 'no') + '">' + right + ' of 4 positions correct.</div>');
      api.stage.querySelectorAll('.ag-tl-item').forEach(function (el2) {
        var y = api.order[parseInt(el2.getAttribute('data-i'), 10)].year;
        var tag = el2.querySelector('.ag-tl-year');
        if (tag) tag.textContent = y;
      });
      setTimeout(function () { nextTimelineRound(api); }, HOLD_RIGHT);
    };
  }

  function drawTimeline(api) {
    var host = api.stage.querySelector('#agTimeline');
    if (!host) return;
    host.innerHTML = api.order.map(function (a, i) {
      return '<div class="ag-tl-item" data-i="' + i + '">' +
        '<button class="ag-tl-move" data-dir="-1" title="Move up">&#9650;</button>' +
        '<span class="ag-tl-pos">' + (i + 1) + '</span>' +
        '<span class="ag-tl-title">' + esc(a.title) + '</span>' +
        '<span class="ag-tl-year">?</span>' +
        '<button class="ag-tl-move" data-dir="1" title="Move down">&#9660;</button>' +
        '</div>';
    }).join('');
    host.querySelectorAll('.ag-tl-move').forEach(function (b) {
      b.onclick = function () {
        var dir = parseInt(b.getAttribute('data-dir'), 10);
        var i = parseInt(b.parentNode.getAttribute('data-i'), 10);
        var j = i + dir;
        if (j < 0 || j >= api.order.length) return;
        var tmp = api.order[i];
        api.order[i] = api.order[j];
        api.order[j] = tmp;
        drawTimeline(api);
      };
    });
  }


  function buildFightGame(api) {
    startScreen(api, 'fight', 'ANIME DUEL RUSH',
      'Pick your fighter, watch the power bar and hit inside the green window. Five rounds, one champion.',
      'agFightStart', function () {
        api.pool = famousPool();
        api.round = 0;
        api.score = 0;
        nextFightRound(api);
      });
  }
  function nextFightRound(api) {
    if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
    api.round++;
    var mine = pickQuestion(api.pool, function (item) { return item.title; });
    var foe = pickQuestion(api.pool.filter(function (a) { return a.title !== mine.title; }), function (item) { return item.title; });
    api.mine = mine;
    api.foe = foe;
    api.hit = false;
    api.stage.innerHTML = roundHead(api, 'Round ' + api.round + ' · ' + mine.title + ' vs ' + foe.title) +
      '<div class="ag-fight">' +
        '<div class="ag-fighter ag-fighter--me"><div class="ag-fighter-name">' + esc(mine.title) + '</div>' +
          '<div class="ag-power"><div class="ag-power-fill" id="agPowerFill" style="width:0%"></div>' +
          '<div class="ag-power-window"></div></div></div>' +
        '<div class="ag-fight-vs">VS</div>' +
        '<div class="ag-fighter ag-fighter--foe"><div class="ag-fighter-name">' + esc(foe.title) + '</div>' +
          '<img class="ag-fighter-img" src="' + esc(foe.poster) + '" alt=""></div>' +
      '</div>' +
      '<button class="ag-btn ag-btn--go ag-btn--big" id="agFightHit">HIT!</button>';
    var fill = api.stage.querySelector('#agPowerFill');
    var pos = 0, dir = 1;
    var timer = setInterval(function () {
      if (api.hit) return;
      pos += dir * 3.2;
      if (pos >= 100) { pos = 100; dir = -1; }
      if (pos <= 0) { pos = 0; dir = 1; }
      fill.style.width = pos + '%';
      api.powerPos = pos;
    }, 16);
    api.stage.querySelector('#agFightHit').onclick = function () {
      if (api.hit) return;
      api.hit = true;
      clearInterval(timer);
      var good = api.powerPos >= 68 && api.powerPos <= 92;
      recordHistory(api, {
        question: 'Power window: ' + mine.title + ' vs ' + foe.title,
        yourAnswer: 'Hit at ' + Math.round(api.powerPos || 0) + '% power',
        correctAnswer: 'Hit between 68% and 92% power', correct: good, skipped: false
      });
      if (good) api.score++;
      api.stage.insertAdjacentHTML('beforeend',
        '<div class="ag-verdict ' + (good ? 'ok' : 'no') + '">' + (good ? 'PERFECT HIT!' : 'Missed the window…') + '</div>');
      setTimeout(function () { nextFightRound(api); }, good ? HOLD_WRONG : HOLD_WRONG);
    };
    /* the red strip skips: the answer is landing inside the green window */
    api._answerText = 'a hit between 68% and 92% power';
    api._onSkip = function () {
      clearInterval(timer);
      recordHistory(api, {
        question: 'Power window: ' + mine.title + ' vs ' + foe.title,
        yourAnswer: 'Skipped', correctAnswer: api._answerText, correct: false, skipped: true
      });
      skipVerdict(api, api._answerText, nextFightRound);
    };
  }

  /* ══════════════════════════════════════════════════════════════════════
     11. STRONGEST ROUND
     ══════════════════════════════════════════════════════════════════════ */
  function buildPowerGame(api) {
    startScreen(api, 'power', 'STRONGEST ROUND',
      'Two anime face each other. Pick the one you think is stronger - ten rounds of bracket action.',
      'agPowerStart', function () {
        api.pool = famousPool();
        api.round = 0;
        api.score = 0;
        /* the real MAL scores come from the site's own ratings file */
        api.mal = {};
        var load = (typeof loadRatings === 'function') ? loadRatings() : Promise.resolve(null);
        load.then(function (db) {
          if (db) {
            Object.keys(db).forEach(function (k) {
              if (db[k] && db[k].title && db[k].malScore) api.mal[db[k].title] = db[k].malScore;
            });
          }
          nextPowerRound(api);
        });
      });
  }


  function nextPowerRound(api) {
    if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
    api.round++;
    var scored = api.pool.map(function (a) {
      return { a: a, m: api.mal && api.mal[a.title] ? api.mal[a.title] : 0 };
    }).filter(function (x) { return x.m > 0; });
    if (scored.length < 2) scored = api.pool.map(function (a) { return { a: a, m: 0 }; });
    var pair = pickQuestionSet(scored, 2, function (item) { return item.a.title; });
    if (pair.length < 2) return api.finish(api.score, api.rounds);
    var strong = (pair[0].m && pair[1].m) ? (pair[0].m >= pair[1].m ? pair[0] : pair[1]) : pick(pair);
    api.stage.innerHTML = roundHead(api, 'Who is stronger?') +
      '<div class="ag-versus">' +
        '<button class="ag-vs-card" id="agVsA"><img src="' + esc(pair[0].a.poster) + '" alt=""><span>' + esc(pair[0].a.title) + '</span>' +
          '<small>' + esc((pair[0].a.genres && pair[0].a.genres[0]) || 'Anime') + '</small></button>' +
        '<div class="ag-vs-mid">VS</div>' +
        '<button class="ag-vs-card" id="agVsB"><img src="' + esc(pair[1].a.poster) + '" alt=""><span>' + esc(pair[1].a.title) + '</span>' +
          '<small>' + esc((pair[1].a.genres && pair[1].a.genres[0]) || 'Anime') + '</small></button>' +
      '</div>';
    /* the red strip skips and names the stronger one */
    api._answerText = strong.a.title;
    var powerQuestion = 'Who is stronger? ' + pair[0].a.title + ' vs ' + pair[1].a.title;
    api._onSkip = function () {
      recordHistory(api, {
        question: powerQuestion, yourAnswer: 'Skipped', correctAnswer: strong.a.title,
        correct: false, skipped: true
      });
      skipVerdict(api, api._answerText, nextPowerRound);
    };
    function answer(chosen) {
      var ok = chosen === strong;
      recordHistory(api, {
        question: powerQuestion, yourAnswer: chosen.a.title, correctAnswer: strong.a.title,
        correct: ok, skipped: false
      });
      if (ok) api.score++;
      api.stage.insertAdjacentHTML('beforeend',
        '<div class="ag-verdict ' + (ok ? 'ok' : 'no') + '">' +
          (ok ? 'Correct!' : 'It was <b>' + esc(strong.a.title) + '</b>') + '</div>');
      setTimeout(function () { nextPowerRound(api); }, HOLD_RIGHT);
    }
    api.stage.querySelector('#agVsA').onclick = function () { answer(pair[0]); };
    api.stage.querySelector('#agVsB').onclick = function () { answer(pair[1]); };
  }


  function buildGenreGame(api) {
    startScreen(api, 'genre', 'GENRE RUSH',
      'Fifteen seconds a card. Which genre does this anime belong to? Ten cards, ten chances.',
      'agGenreStart', function () {
        api.pool = famousPool().filter(function (a) { return a.genres && a.genres.length; });
        api.round = 0;
        api.score = 0;
        nextGenreRound(api);
      });
  }
  function nextGenreRound(api) {
    if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
    api.round++;
    var a = pickQuestion(api.pool, function (item) { return item.title; });
    var right = pick(a.genres);
    var all = [];
    famousPool().forEach(function (x) { x.genres.forEach(function (g) { if (all.indexOf(g) === -1) all.push(g); }); });
    var wrong = choices(all.filter(function (g) { return g !== right; }), right, 3);
    api.stage.innerHTML = roundHead(api, 'Which genre?') +
      '<div class="ag-poster"><img src="' + esc(a.poster) + '" alt=""></div>' +
      '<div class="ag-q">' + esc(a.title) + '</div>';
    var box = optionsHtml(wrong, right, function (ok, picked) {
      recordHistory(api, {
        question: 'Which genre? ' + a.title, yourAnswer: picked,
        correctAnswer: right, correct: ok, skipped: false
      });
      if (ok) api.score++;
      api.stage.insertAdjacentHTML('beforeend',
        '<div class="ag-verdict ' + (ok ? 'ok' : 'no') + '">' + (ok ? 'Correct!' : 'It is ' + esc(right)) + '</div>');
      setTimeout(function () { nextGenreRound(api); }, ok ? HOLD_RIGHT : HOLD_WRONG);
    });
    api.stage.appendChild(box);
    /* the red strip skips and names the genre */
    api._answerText = right;
    api._onSkip = function () {
      recordHistory(api, {
        question: 'Which genre? ' + a.title, yourAnswer: 'Skipped',
        correctAnswer: right, correct: false, skipped: true
      });
      skipVerdict(api, right, nextGenreRound);
    };
  }

  /* ─────────────────────────────────────────── the end of a game */
  function recordHistory(api, entry) {
    if (!api || !entry) return;
    if (!api.history) api.history = [];
    if (!api._historySlots) api._historySlots = {};
    var slot = String(entry.slot == null ? 'main' : entry.slot);
    var slotKey = String(api.round || 0) + '|' + slot;
    if (api._historySlots[slotKey]) return;
    api._historySlots[slotKey] = 1;
    var skipped = !!entry.skipped;
    var rawYour = entry.yourAnswer == null ? '' : String(entry.yourAnswer).trim();
    api.history.push({
      round: api.round || api.history.length + 1,
      question: String(entry.question == null ? '' : entry.question).trim(),
      yourAnswer: rawYour || (skipped ? 'Skipped' : '—'),
      correctAnswer: String(entry.correctAnswer == null ? '' : entry.correctAnswer).trim(),
      correct: !!entry.correct,
      skipped: skipped,
      partial: !!entry.partial,
      neutral: !!entry.neutral,
      note: entry.note ? String(entry.note).trim() : '',
      yourLabel: entry.yourLabel || 'Your answer',
      rightLabel: entry.rightLabel || 'Correct answer'
    });
  }

  function summaryForGame(g, score, max, history) {
    var items = Array.isArray(history) ? history.slice() : [];
    if (!items.length) {
      items.push({
        round: 1,
        question: (g && g.title ? g.title : 'Game') + ' — full run',
        yourAnswer: score + ' / ' + max + ' points',
        correctAnswer: 'Best possible: ' + max + ' / ' + max + ' points',
        correct: score >= max,
        neutral: true,
        yourLabel: 'Your result',
        rightLabel: 'Goal'
      });
    }
    return items;
  }

  function summaryHtml(items, heading) {
    if (!items || !items.length) return '';
    var correct = 0, wrong = 0, skipped = 0, partial = 0;
    items.forEach(function (it) {
      if (it.neutral) return;
      if (it.skipped) skipped++;
      else if (it.partial) partial++;
      else if (it.correct) correct++;
      else wrong++;
    });
    var meta = [];
    if (correct) meta.push(correct + ' correct');
    if (wrong) meta.push(wrong + ' wrong');
    if (partial) meta.push(partial + ' partial');
    if (skipped) meta.push(skipped + ' skipped');
    if (!meta.length) meta.push(items.length + ' round' + (items.length === 1 ? '' : 's'));
    var cards = items.map(function (it, index) {
      var cls = 'is-no', state = 'Wrong', badge = '✕';
      if (it.neutral) { cls = 'is-info'; state = 'Completed'; badge = '•'; }
      else if (it.skipped) { cls = 'is-skip'; state = 'Skipped'; badge = '↷'; }
      else if (it.partial) { cls = 'is-partial'; state = 'Partial'; badge = '◐'; }
      else if (it.correct) { cls = 'is-ok'; state = 'Correct'; badge = '✓'; }
      var q = it.question || ('Round ' + (index + 1));
      var you = it.yourAnswer || (it.skipped ? 'Skipped' : '—');
      var right = it.correctAnswer || '—';
      return '<div class="ag-summary-item ' + cls + '">' +
        '<div class="ag-summary-top">' +
          '<span class="ag-summary-badge" aria-hidden="true">' + badge + '</span>' +
          '<span class="ag-summary-no">Q' + esc(String(index + 1)) + '</span>' +
          '<span class="ag-summary-state">' + state + '</span>' +
        '</div>' +
        '<div class="ag-summary-q">' + esc(q) + '</div>' +
        '<div class="ag-summary-lines">' +
          '<div class="ag-summary-line ag-summary-line--you"><span>' + esc(it.yourLabel || 'Your answer') + '</span><b>' + esc(you) + '</b></div>' +
          '<div class="ag-summary-line ag-summary-line--right"><span>' + esc(it.rightLabel || 'Correct answer') + '</span><b>' + esc(right) + '</b></div>' +
        '</div>' +
        (it.note ? '<div class="ag-summary-note">' + esc(it.note) + '</div>' : '') +
      '</div>';
    }).join('');
    return '<div class="ag-summary" aria-label="Round review">' +
      '<div class="ag-summary-head">' +
        '<div class="ag-summary-title">' + esc(heading || 'ROUND REVIEW') + '</div>' +
        '<div class="ag-summary-meta">' + esc(meta.join(' · ')) + '</div>' +
      '</div>' +
      '<div class="ag-summary-list">' + cards + '</div>' +
    '</div>';
  }

  function finishGame(key, score, wrap, max, history) {
    disposeActivePack();
    clearPageLocks();
    clearMiniGameTimers();
    var g = GAME_BY_KEY[key];
    max = max || 5;
    /* every big-scale game reports on the 10-point scale */
    var ten = toTenScale(key, score, max);
    score = ten.score; max = ten.max;
    if (roomSeries && roomSeries.currentKey === key) {
      finishRoomSeries(key, score, wrap, max, history);
      return;
    }
    if (window.GameRooms && typeof window.GameRooms.pushResult === 'function') {
      window.GameRooms.pushResult(key, player, score, max);
    }

    /* ── pass-and-play: one player's full run is one turn ── */
    if (match && match.key === key) {
      var turnMs = elapsedMs();
      stopTimer();
      match.results[match.turn] = {
        score: score, max: max, ms: turnMs, player: match.players[match.turn],
        history: Array.isArray(history) ? history.slice() : []
      };
      if (match.turn === 0) {
        match.turn = 1;
        player = match.players[1];
        openGameScreen(key);
        requestAnimationFrame(function () { paintTurn(); clickFreshStart(true); });
        return;
      }
      showMatchResult(key, wrap, max);
      return;
    }

    var saved = false;
    saveScore(key, score, max).then(function (ok) {
      saved = ok;
      return topScores(key, 3);
    }).then(function (rows) {
      var host = wrap.querySelector('#agGameBoard');
      if (host) host.innerHTML = boardHtml(rows, 'No scores yet - be the first!', 'row');
    });
    var best = '–';
    try {
      var raw = JSON.parse(localStorage.getItem('ag_best_' + key) || 'null');
      if (raw && SCORE_TEN_SCALE[key] && Number(raw.score) > 10) {
        raw.score = toTenScale(key, raw.score, SCORE_TEN_SCALE[key]).score;
      }
      if (!raw || score > raw.score) {
        raw = { score: score, name: player ? player.name : '' };
        localStorage.setItem('ag_best_' + key, JSON.stringify(raw));
      }
      best = raw.score;
    } catch (e) {}
    /* the run clock stops here; the time is shown to the player only and is
       never part of what saveScore() sends up, so the board stays a score board */
    stopTimer();
    /* the run is over: put the play chrome away so nothing from a live round
       (or a skip verdict) can linger on the result screen */
    ['agHud', 'agQType', 'agInRow', 'agSkipRow', 'agNextRow'].forEach(function (id) {
      var c = wrap.querySelector('#' + id);
      if (c) c.hidden = true;
    });
    /* the board is allowed back on the result screen */
    var overall = wrap.querySelector('.ag-overall--game');
    if (overall) overall.hidden = false;
    var total = fmtTime(elapsedMs());
    var verdict = rankOf(score, max);
    var reviewHtml = summaryHtml(summaryForGame(g, score, max, history));
    wrap.querySelector('#agStage').innerHTML =
      '<div class="ag-result">' +
        '<div class="ag-result-head">' +
          '<div class="ag-result-bubble">' + esc(verdict) + '</div>' +
        '</div>' +
        '<div class="ag-result-icon">' + (GAME_ICONS[g.key] || g.icon) + '</div>' +
        '<div class="ag-result-score">' + score + ' / ' + max + '</div>' +
        '<div class="ag-result-time">TOTAL TIME <b>' + total + '</b></div>' +
        '<div class="ag-result-best">Your best here: ' + best + '</div>' +
        '<div class="ag-saved-note" id="agSavedNote">Checking the board…</div>' +
        reviewHtml +
        '<div class="ag-result-actions">' +
          '<button class="ag-btn ag-btn--go" id="agAgain">PLAY AGAIN</button>' +
          '<button class="ag-btn ag-btn--ghost" id="agBackHub">ALL GAMES</button>' +
        '</div>' +
      '</div>';
    setTimeout(function () {
      var note = wrap.querySelector('#agSavedNote');
      if (note) {
        note.textContent = saved
          ? '🏆 Saved to the cloud - you are in the top three!'
          : 'Kept on this device - only a top three score reaches the cloud.';
        note.className = 'ag-saved-note ' + (saved ? 'ag-saved-note--yes' : '');
      }
    }, 900);
    wrap.querySelector('#agAgain').onclick = function () {
      openGameScreen(key);
      /* go straight into a fresh round from the NEW screen only */
      var start = document.querySelector('#agStage .ag-start .ag-btn--go');
      if (start) start.click();
      else requestAnimationFrame(function () {
        var s = document.querySelector('#agStage .ag-start .ag-btn--go');
        if (s) s.click();
      });
    };
    wrap.querySelector('#agBackHub').onclick = function () {
      var returnScroll = agHubScrollY;
      renderHub(true);
      jumpScroll(returnScroll);
    };
  }

  function rankOf(score, max) {
    var pct = max ? score / max : 0;
    if (pct >= 1) return 'PERFECT - you know this list inside out 🏆';
    if (pct >= 0.8) return 'Excellent run 🔥';
    if (pct >= 0.6) return 'Solid work 👌';
    if (pct >= 0.4) return 'Getting there 💪';
    if (pct > 0) return 'One more run and you have it 😅';
    return 'Zero this time - the list wins today 😤';
  }
  function buildTicTacToe(api) {
    startScreen(api, 'ttt', GAME_BY_KEY.ttt.title,
      'Your avatar vs the rival on a glowing 3×3 grid. Win two games to take the Best-of-3 series.',
      'agTttStart', function () {
        var room = !!(window.GameRooms && window.GameRooms.currentRoom && window.GameRooms.currentRoom() && roomSeries);
        var mode = room ? 'room' : (match && match.key === 'ttt' ? 'local' : 'bot');
        var logoUrl = new URL('../Assets/logo.png', SITE_BASE).href;
        var localP = (mode === 'room') ? (roomSeries.side === 'host' ? roomSeries.host : roomSeries.guest)
                                       : (primaryPlayer || player);
        if (!localP) localP = player || { name: profileName() || 'You', avatar: profileAvatar() || '' };
        if (!localP.avatar && localP !== primaryPlayer && localP === player) localP = Object.assign({}, localP, { avatar: profileAvatar() || '' });
        var otherP;
        if (mode === 'room') {
          otherP = roomSeries.side === 'host' ? roomSeries.guest : roomSeries.host;
        } else if (mode === 'local') {
          otherP = (match.players || []).filter(function (p) {
            return p !== primaryPlayer && String(p.id) !== String(primaryPlayer && primaryPlayer.id);
          })[0] || (match.players || [])[1];
        } else {
          otherP = { name: 'CPU', avatar: '', bot: true };
        }
        if (!otherP) otherP = { name: 'Rival', avatar: '' };
        var localIsX = mode !== 'room' ? true : !!(window.GameRooms.role && window.GameRooms.role() === 'host');
        var pX = localIsX ? localP : otherP;
        var pO = localIsX ? otherP : localP;
        var players = [pX, pO];
        var marks = ['X', 'O'];
        var localIdx = localIsX ? 0 : 1;
        var lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
        var board = ['', '', '', '', '', '', '', '', ''];
        var turnIdx = 0, moveCount = 0, moveSeq = 0, gameIndex = 0, gamesPlayed = 0;
        var wins = [0, 0], draws = 0, gameOver = false, seriesDone = false;
        var cpuTimer = null, replayInterval = null, lastWinLine = null;
        api.round = 1; api.rounds = 3; api.score = 0;

        function avatarHtmlFor(p) {
          if (p && p.bot) return '<img class="ag-ttt2-ava-in" src="' + esc(logoUrl) + '" alt="CPU">';
          var av = (p && p.avatar) || (p === localP ? profileAvatar() : '') || '';
          return avatarMarkup(av, 'ag-ttt2-ava-in', (p && p.name) || 'Player');
        }
        function winLineOf(b) {
          for (var i = 0; i < lines.length; i++) {
            var ln = lines[i];
            if (b[ln[0]] && b[ln[0]] === b[ln[1]] && b[ln[1]] === b[ln[2]]) return ln;
          }
          return null;
        }
        function boardWinner(b) {
          var ln = winLineOf(b);
          if (ln) return b[ln[0]];
          return b.indexOf('') === -1 ? 'draw' : '';
        }
        /* Rule-based CPU: full minimax (take wins, block threats, build forks,
           fight for the centre) with a human-like tie-break order. */
        function minimax(b, turn, aiMark, humanMark, depth) {
          var w = boardWinner(b);
          if (w === aiMark) return 10 - depth;
          if (w === humanMark) return depth - 10;
          if (w === 'draw') return 0;
          var isMax = turn === aiMark;
          var best = isMax ? -Infinity : Infinity;
          for (var i = 0; i < 9; i++) {
            if (b[i]) continue;
            b[i] = turn;
            var sc = minimax(b, turn === 'X' ? 'O' : 'X', aiMark, humanMark, depth + 1);
            b[i] = '';
            if (isMax) { if (sc > best) best = sc; } else { if (sc < best) best = sc; }
          }
          return best;
        }
        function chooseBotMove() {
          var aiMark = 'O', humanMark = 'X';
          var bestScore = -Infinity, best = [];
          for (var i = 0; i < 9; i++) {
            if (board[i]) continue;
            board[i] = aiMark;
            var sc = minimax(board, 'X', aiMark, humanMark, 1);
            board[i] = '';
            if (sc > bestScore) { bestScore = sc; best = [i]; }
            else if (sc === bestScore) best.push(i);
          }
          if (!best.length) return -1;
          var prefer = [4, 0, 2, 6, 8, 1, 3, 5, 7];
          for (var k = 0; k < prefer.length; k++) if (best.indexOf(prefer[k]) >= 0) return prefer[k];
          return best[0];
        }
        function canLocalMove() {
          if (gameOver || seriesDone) return false;
          if (mode === 'room') return turnIdx === localIdx;
          if (mode === 'local') return true;
          return turnIdx === 0;
        }
        function statusText() {
          if (mode === 'bot') return turnIdx === 0 ? 'Your turn · place your avatar' : 'CPU is thinking…';
          if (mode === 'local') return (players[turnIdx].name || 'Player') + ' · place your avatar (' + marks[turnIdx] + ')';
          return turnIdx === localIdx ? 'Your turn (' + marks[turnIdx] + ')' : 'Waiting for ' + (players[turnIdx].name || 'rival') + '…';
        }
        function drawBoard() {
          if (seriesDone) return;
          api.round = Math.min(gameIndex + 1, 3);
          api.rounds = 3;
          roundHead(api, 'Best of 3 · Game ' + (gameIndex + 1));
          var winSet = {};
          if (gameOver && lastWinLine) lastWinLine.forEach(function (i) { winSet[i] = 1; });
          var headHtml = [0, 1].map(function (idx) {
            var p = players[idx];
            var active = !gameOver && turnIdx === idx;
            var cls = 'ag-ttt2-player ag-ttt2-p' + (idx + 1) + (active ? ' is-active' : ' is-opp');
            return '<div class="' + cls + '">' +
              '<span class="ag-ttt2-ava">' + avatarHtmlFor(p) + '</span>' +
              '<span class="ag-ttt2-meta">' +
                '<b>' + esc(p.name || (idx === 0 ? 'Player 1' : 'Player 2')) + '</b>' +
                '<small>' + marks[idx] + ' · ' + wins[idx] + ' win' + (wins[idx] === 1 ? '' : 's') + '</small>' +
                '<span class="ag-ttt2-pips">' + [0, 1].map(function (n) {
                  return '<i class="' + (wins[idx] > n ? 'on' : '') + '"></i>';
                }).join('') + '</span>' +
              '</span></div>';
          }).join('');
          var cellsHtml = board.map(function (mark, i) {
            var token = '';
            if (mark) {
              var pi = mark === 'X' ? 0 : 1;
              token = '<span class="ag-ttt2-token">' + avatarHtmlFor(players[pi]) + '</span>';
            }
            return '<button type="button" class="ag-ttt2-cell' + (mark ? ' has-mark' : '') + (winSet[i] ? ' is-win' : '') +
              '" data-ttt-cell="' + i + '"' + (mark || !canLocalMove() ? ' disabled' : '') + '>' + token + '</button>';
          }).join('');
          api.stage.innerHTML =
            '<div class="ag-playground ag-ttt2">' +
              '<div class="ag-ttt2-head">' + headHtml + '</div>' +
              '<div class="ag-ttt2-status">' + esc(statusText()) + ' · Game ' + (gameIndex + 1) + ' of 3</div>' +
              '<div class="ag-ttt2-board">' + cellsHtml + '</div>' +
              '<div class="ag-ttt2-note">' + (mode === 'bot' ? 'You are X · win 2 games to beat the CPU' : mode === 'room' ? 'Live online duel · first to 2 wins' : 'Pass & play · first to 2 wins') + '</div>' +
              '<div class="ag-ttt2-replay-slot" id="tttReplaySlot"></div>' +
            '</div>';
          Array.prototype.forEach.call(api.stage.querySelectorAll('[data-ttt-cell]'), function (button) {
            button.onclick = function () {
              if (!canLocalMove()) return;
              applyMove(Number(button.getAttribute('data-ttt-cell')), marks[turnIdx], true);
            };
          });
        }
        function maybeBot() {
          if (mode !== 'bot' || gameOver || seriesDone || turnIdx !== 1) return;
          cpuTimer = scheduleMiniTimeout(function () {
            cpuTimer = null;
            if (gameOver || seriesDone || turnIdx !== 1) return;
            var mv = chooseBotMove();
            if (mv >= 0) applyMove(mv, 'O', false);
          }, 480);
        }
        function applyMove(index, mark, localMove) {
          if (gameOver || seriesDone || index < 0 || index > 8 || board[index] || marks[turnIdx] !== mark) return;
          if (mode === 'room' && localMove && mark !== marks[localIdx]) return;
          board[index] = mark;
          moveCount++;
          moveSeq++;
          if (mode === 'room' && localMove && window.GameRooms.sendGameAction) {
            window.GameRooms.sendGameAction({ gameKey: 'ttt', moveIndex: index, sequence: moveSeq - 1 });
          }
          var ln = winLineOf(board);
          if (ln) {
            lastWinLine = ln;
            var wi = mark === 'X' ? 0 : 1;
            wins[wi]++;
            gamesPlayed++;
            gameOver = true;
            drawBoard();
            scheduleMiniTimeout(function () { afterGame(mark); }, 1050);
            return;
          }
          if (board.indexOf('') === -1) {
            draws++;
            gamesPlayed++;
            gameOver = true;
            lastWinLine = null;
            drawBoard();
            scheduleMiniTimeout(function () { afterGame('draw'); }, 1050);
            return;
          }
          turnIdx = 1 - turnIdx;
          drawBoard();
          maybeBot();
        }
        function afterGame() {
          if (seriesDone) return;
          if (wins[0] >= 2 || wins[1] >= 2 || gamesPlayed >= 3) {
            if (mode === 'room') { finishSeries(); return; }
            showReplayPrompt();
            return;
          }
          gameIndex++;
          scheduleMiniTimeout(startGame, 1150);
        }
        function showReplayPrompt() {
          var slot = api.stage.querySelector('#tttReplaySlot');
          if (!slot) return;
          slot.innerHTML =
            '<div class="ag-ttt2-replay" id="tttReplayBtn" role="button" tabindex="0" aria-label="Play another Best of 3">' +
              '<span id="tttReplayText">Wanna play another round (4s)</span>' +
              '<button type="button" class="ag-ttt2-replay-x" id="tttReplayX" aria-label="Close and show result">✕</button>' +
            '</div>';
          var box = slot.querySelector('#tttReplayBtn');
          var xBtn = slot.querySelector('#tttReplayX');
          var text = slot.querySelector('#tttReplayText');
          function clearReplayTimer() {
            if (replayInterval) { clearInterval(replayInterval); replayInterval = null; }
          }
          if (replayInterval) clearReplayTimer();
          var secs = 4;
          replayInterval = scheduleMiniInterval(function () {
            secs--;
            if (secs <= 0) {
              clearReplayTimer();
              finishSeries();
              return;
            }
            if (text) text.textContent = 'Wanna play another round (' + secs + 's)';
          }, 1000);
          xBtn.onclick = function (e) {
            e.stopPropagation();
            clearReplayTimer();
            finishSeries();
          };
          box.onclick = function () {
            clearReplayTimer();
            startSeries();
          };
          box.onkeydown = function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); box.click(); }
          };
        }
        function startSeries() {
          if (replayInterval) { clearInterval(replayInterval); replayInterval = null; }
          if (cpuTimer) { clearTimeout(cpuTimer); cpuTimer = null; }
          wins = [0, 0]; draws = 0; gamesPlayed = 0; gameIndex = 0;
          seriesDone = false; gameOver = false;
          startGame();
        }
        function startGame() {
          if (seriesDone) return;
          board = ['', '', '', '', '', '', '', '', ''];
          moveCount = 0;
          lastWinLine = null;
          gameOver = false;
          turnIdx = gameIndex % 2; /* game 1: X starts, game 2: O starts, game 3: X starts */
          drawBoard();
          maybeBot();
        }
        function finishSeries() {
          if (seriesDone) return;
          seriesDone = true;
          gameOver = true;
          if (cpuTimer) { clearTimeout(cpuTimer); cpuTimer = null; }
          if (replayInterval) { clearInterval(replayInterval); replayInterval = null; }
          roomGameAction = null;
          var myWins = mode === 'room' ? wins[localIdx] : wins[0];
          var rivalWins = mode === 'room' ? wins[1 - localIdx] : wins[1];
          if (mode === 'local') { match = null; player = primaryPlayer || player; }
          api.score = myWins;
          var verdict = myWins > rivalWins ? 'SERIES WON!' : myWins === rivalWins ? 'SERIES DRAWN' : 'SERIES LOST';
          recordHistory(api, {
            question: 'Best-of-3 Tic-Tac-Toe (' + (mode === 'bot' ? 'vs CPU' : mode === 'room' ? 'Online' : 'Friend') + ')',
            yourAnswer: myWins + ' - ' + rivalWins + (draws ? ' · ' + draws + ' draw' : ''),
            correctAnswer: 'First to 2 wins', correct: myWins > rivalWins, skipped: false
          });
          roundHead(api, 'Series complete');
          api.stage.innerHTML =
            '<div class="ag-playground ag-ttt2 ag-ttt2--done">' +
              '<div class="ag-result-bubble">' + esc(verdict) + '</div>' +
              '<div class="ag-ttt2-final">' +
                '<div class="ag-ttt2-final-side"><span class="ag-ttt2-ava is-opp">' + avatarHtmlFor(players[0]) + '</span><b>' + esc(players[0].name || 'Player 1') + '</b><span>' + wins[0] + ' win' + (wins[0] === 1 ? '' : 's') + '</span></div>' +
                '<div class="ag-ttt2-final-vs">VS</div>' +
                '<div class="ag-ttt2-final-side"><span class="ag-ttt2-ava is-opp">' + avatarHtmlFor(players[1]) + '</span><b>' + esc(players[1].name || 'Player 2') + '</b><span>' + wins[1] + ' win' + (wins[1] === 1 ? '' : 's') + '</span></div>' +
              '</div>' +
              '<p class="ag-start-note">' + (draws ? draws + ' drawn game' + (draws > 1 ? 's' : '') + ' · ' : '') + 'Best of 3 complete</p>' +
            '</div>';
          scheduleMiniTimeout(function () { api.finish(api.score, 3); }, 950);
        }
        if (mode === 'room') {
          roomGameAction = function (event) {
            if (seriesDone || gameOver || event.gameKey !== 'ttt' || Number(event.sequence) !== moveSeq) return;
            var mark = event.side === 'host' ? 'X' : 'O';
            applyMove(Number(event.moveIndex), mark, false);
          };
        } else roomGameAction = null;
        startSeries();
      });
  }
  function buildCipherGrid(api, g) {
    var selectedDiff = 'medium';
    var diffMeta = {
      easy:   { label: 'Easy',   clues: '40–45 clues', target: 43 },
      medium: { label: 'Medium', clues: '32–36 clues', target: 34 },
      hard:   { label: 'Hard',   clues: '26–30 clues', target: 28 }
    };
    var toastTimer = null;
    var clockTimer = null, wrongTimer = null;

    /* ── Sudoku engine: pattern-shuffled solution + symmetric clue removal ── */
    var BITS = [0, 1, 2, 4, 8, 16, 32, 64, 128, 256];
    var DIGIT_OF = {};
    for (var sd = 1; sd <= 9; sd++) DIGIT_OF[1 << (sd - 1)] = sd;

    function shuffleLocal(arr) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(rnd() * (i + 1));
        var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    }
    function countSolutions(board, limit) {
      var rows = [0,0,0,0,0,0,0,0,0], cols = [0,0,0,0,0,0,0,0,0], boxes = [0,0,0,0,0,0,0,0,0];
      for (var i = 0; i < 81; i++) {
        var v = board[i];
        if (v) {
          var r = (i / 9) | 0, c = i % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
          var bit = BITS[v];
          rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
        }
      }
      var count = 0;
      function search() {
        if (count >= limit) return;
        var best = -1, bestMask = 0, bestCnt = 10;
        for (var i = 0; i < 81; i++) {
          if (board[i]) continue;
          var r = (i / 9) | 0, c = i % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
          var mask = (~(rows[r] | cols[c] | boxes[b])) & 0x1FF;
          if (!mask) return;
          var cnt = 0, mm = mask;
          while (mm) { cnt++; mm &= (mm - 1); }
          if (cnt < bestCnt) { bestCnt = cnt; best = i; bestMask = mask; if (cnt === 1) break; }
        }
        if (best === -1) { count++; return; }
        var r2 = (best / 9) | 0, c2 = best % 9, b2 = ((r2 / 3) | 0) * 3 + ((c2 / 3) | 0);
        var m = bestMask;
        while (m) {
          var bit = m & -m; m ^= bit;
          var d = DIGIT_OF[bit];
          board[best] = d; rows[r2] |= bit; cols[c2] |= bit; boxes[b2] |= bit;
          search();
          board[best] = 0; rows[r2] ^= bit; cols[c2] ^= bit; boxes[b2] ^= bit;
          if (count >= limit) return;
        }
      }
      search();
      return count;
    }
    function generateSolution() {
      var pattern = function (r, c) { return (3 * (r % 3) + Math.floor(r / 3) + c) % 9; };
      var bands = [[0,1,2],[3,4,5],[6,7,8]];
      shuffleLocal(bands);
      var rows = [];
      bands.forEach(function (band) { shuffleLocal(band); band.forEach(function (r) { rows.push(r); }); });
      var stacks = [[0,1,2],[3,4,5],[6,7,8]];
      shuffleLocal(stacks);
      var cols = [];
      stacks.forEach(function (stack) { shuffleLocal(stack); stack.forEach(function (c) { cols.push(c); }); });
      var nums = shuffleLocal([1,2,3,4,5,6,7,8,9]);
      var grid = [];
      for (var r = 0; r < 9; r++) for (var c = 0; c < 9; c++) grid.push(nums[pattern(rows[r], cols[c])]);
      if (rnd() < 0.5) {
        var t = [];
        for (var rr = 0; rr < 9; rr++) for (var cc = 0; cc < 9; cc++) t.push(grid[cc * 9 + rr]);
        grid = t;
      }
      return grid;
    }
    function makePuzzle(difficulty) {
      var solution = generateSolution();
      var puzzle = solution.slice();
      var target = diffMeta[difficulty] ? diffMeta[difficulty].target : 34;
      var givens = 81;
      var pairs = [];
      for (var i = 0; i <= 40; i++) pairs.push(i);
      shuffleLocal(pairs);
      for (var k = 0; k < pairs.length && givens > target; k++) {
        var a = pairs[k], b = 80 - a;
        if (puzzle[a] === 0) continue;
        var va = puzzle[a], vb = puzzle[b];
        if (a === b) {
          if (givens - 1 < target) continue;
          puzzle[a] = 0;
          if (countSolutions(puzzle.slice(), 2) === 1) givens -= 1;
          else puzzle[a] = va;
        } else {
          if (givens - 2 < target) continue;
          puzzle[a] = 0; puzzle[b] = 0;
          if (countSolutions(puzzle.slice(), 2) === 1) givens -= 2;
          else { puzzle[a] = va; puzzle[b] = vb; }
        }
      }
      return { solution: solution, puzzle: puzzle, givens: givens };
    }
    function formatClock(sec) {
      var s = Math.max(0, Math.floor(sec));
      var m = Math.floor(s / 60);
      s = s % 60;
      return m + ':' + (s < 10 ? '0' : '') + s;
    }

    function showStart() {
      if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
      if (wrongTimer) { clearTimeout(wrongTimer); wrongTimer = null; }
      var diffsHtml = '<div class="ag-cipher2-diffs" role="group" aria-label="Difficulty">' +
        Object.keys(diffMeta).map(function (k) {
          var m = diffMeta[k];
          return '<button type="button" class="ag-cipher2-diff' + (k === selectedDiff ? ' is-active' : '') +
            '" data-cipher-diff="' + k + '" aria-pressed="' + (k === selectedDiff ? 'true' : 'false') + '">' +
            '<b>' + m.label + '</b><small>' + m.clues + '</small></button>';
        }).join('') +
      '</div>';
      startScreen(api, 'ciphergrid', g.title,
        'Fill the white grid so every row, column and 3×3 box holds 1–9. Three red Life hearts, three difficulty levels and a one-time extra-lives rescue.',
        'agCipherStart', function () {
          api.round = 1; api.rounds = 1; api.score = 0;
          launchPuzzle(selectedDiff);
        }, { soloOnly: true, primaryLabel: '🎮 START SUDOKU ▸', extraHtml: diffsHtml });
      Array.prototype.forEach.call(api.stage.querySelectorAll('[data-cipher-diff]'), function (btn) {
        btn.onclick = function () {
          selectedDiff = btn.getAttribute('data-cipher-diff');
          Array.prototype.forEach.call(api.stage.querySelectorAll('[data-cipher-diff]'), function (b) {
            var on = b === btn;
            b.classList.toggle('is-active', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
        };
      });
    }

    function clearToast() {
      var old = document.getElementById('agCipherToast');
      if (old) old.remove();
      if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    }
    function showCipherToast(title, msg) {
      clearToast();
      var t = document.createElement('div');
      t.id = 'agCipherToast';
      t.className = 'ag-cipher2-toast';
      t.innerHTML =
        '<span class="ag-cipher2-toast-ico">✅</span>' +
        '<span class="ag-cipher2-toast-body"><b>' + esc(title) + '</b><small>' + esc(msg) + '</small></span>' +
        '<button type="button" class="ag-cipher2-toast-x" aria-label="Close">✕</button>';
      document.body.appendChild(t);
      var x = t.querySelector('.ag-cipher2-toast-x');
      if (x) x.onclick = function () { t.remove(); };
      toastTimer = setTimeout(function () {
        if (!t.parentNode) return;
        t.classList.add('is-hiding');
        setTimeout(function () { if (t.parentNode) t.remove(); }, 340);
      }, 3800);
    }

    function launchPuzzle(diff) {
      if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
      if (wrongTimer) { clearTimeout(wrongTimer); wrongTimer = null; }
      clearToast();
      var oldModal = api.stage.querySelector('#agCipherModal');
      if (oldModal) oldModal.remove();
      roundHead(api, 'Cipher Grid · ' + diffMeta[diff].label);
      api.stage.innerHTML = '<div class="ag-playground ag-cipher2"><div class="ag-assets-loading"><div class="ag-assets-spinner"></div>Building a fresh ' + diffMeta[diff].label + ' grid…</div></div>';
      scheduleMiniTimeout(function () { beginPuzzle(diff); }, 50);
    }

    function beginPuzzle(diff) {
      if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
      if (wrongTimer) { clearTimeout(wrongTimer); wrongTimer = null; }
      var data = makePuzzle(diff);
      var solution = data.solution;
      var board = data.puzzle.slice();
      var given = board.map(function (v) { return v ? 1 : 0; });
      var diffLabel = diffMeta[diff] ? diffMeta[diff].label : 'Medium';
      var selected = -1;
      var lives = 3, extraMode = false, reviveUsed = false;
      var hintsUsed = 0, extraMistakes = 0;
      var hintCells = {};
      var wrongVal = 0, badCell = -1, badBox = -1;
      var finished = false, gameOver = false, checking = false;
      var startTime = Date.now();
      var feedMsg = 'Tap an empty white box, then choose a number from 1 to 9.';
      var feedTone = '';

      function setFeed(msg, tone) {
        feedMsg = msg;
        feedTone = tone || '';
        var f = api.stage.querySelector('#cipherFeed');
        if (f) {
          f.textContent = msg;
          f.className = 'ag-cipher2-feed' + (tone ? ' is-' + tone : '');
        }
      }
      function isComplete() {
        for (var i = 0; i < 81; i++) if (!board[i]) return false;
        return true;
      }
      function computeScore() {
        var base = lives >= 3 ? 30 : lives === 2 ? 25 : 20;
        var hintDeduction = hintsUsed * 2;
        var extraDeduction = extraMode ? extraMistakes * 2 : 0;
        return {
          base: base,
          hintDeduction: hintDeduction,
          extraDeduction: extraDeduction,
          score: Math.max(0, base - hintDeduction - extraDeduction)
        };
      }

      function paint() {
        var sc = computeScore();
        var hearts = '';
        for (var hi = 0; hi < 3; hi++) {
          hearts += '<span class="ag-cipher2-heart' + (hi < lives ? ' on' : '') + '">♥</span>';
        }
        var sr = selected >= 0 ? (selected / 9) | 0 : -1;
        var scc = selected >= 0 ? selected % 9 : -1;
        var sb = selected >= 0 ? ((sr / 3) | 0) * 3 + ((scc / 3) | 0) : -1;
        var selVal = selected >= 0 ? board[selected] : 0;
        var cellsHtml = '';
        for (var i = 0; i < 81; i++) {
          var r = (i / 9) | 0, c = i % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
          var cls = 'ag-cipher2-cell';
          if (c === 2 || c === 5) cls += ' br';
          if (r === 2 || r === 5) cls += ' bb';
          if (c === 0 || c === 3 || c === 6) cls += ' bl';
          if (r === 0 || r === 3 || r === 6) cls += ' bt';
          if (given[i]) cls += ' is-given';
          else if (hintCells[i]) cls += ' is-hint';
          if (selected >= 0 && (r === sr || c === scc || b === sb)) cls += ' is-hl';
          if (i === selected) cls += ' is-selected';
          if (selVal && board[i] && i !== selected && board[i] === selVal) cls += ' is-same';
          if (badBox === b) cls += ' is-badbox';
          if (i === badCell) cls += ' is-wrong';
          var showVal = board[i] ? board[i] : (i === badCell && wrongVal ? wrongVal : '');
          cellsHtml += '<button type="button" class="' + cls + '" data-sudoku-cell="' + i + '"' +
            (given[i] ? ' data-given="1"' : '') + '>' + (showVal || '') + '</button>';
        }
        var counts = {};
        for (var ci = 0; ci < 81; ci++) if (board[ci]) counts[board[ci]] = (counts[board[ci]] || 0) + 1;
        var padHtml = '';
        for (var d = 1; d <= 9; d++) {
          var left = 9 - (counts[d] || 0);
          padHtml += '<button type="button" class="ag-cipher2-num' + (left <= 0 ? ' is-done' : '') +
            '" data-sudoku-num="' + d + '"' + (left <= 0 || checking || finished || gameOver ? ' disabled' : '') + '>' +
            '<b>' + d + '</b><small>' + Math.max(0, left) + '</small></button>';
        }
        var elapsed = (Date.now() - startTime) / 1000;
        var locked = checking || finished || gameOver;
        api.stage.innerHTML =
          '<div class="ag-playground ag-cipher2' + (extraMode ? ' is-extra' : '') + '">' +
            '<div class="ag-cipher2-hud">' +
              '<div class="ag-cipher2-hudbox"><small>DIFFICULTY</small><b>' + esc(diffLabel) + '</b></div>' +
              '<div class="ag-cipher2-hudbox ag-cipher2-lifebox' + (extraMode ? ' is-extra' : '') + '">' +
                '<small>LIFE' + (extraMode ? ' · EXTRA CHANCE' : '') + '</small>' +
                '<b class="ag-cipher2-hearts">' + hearts + '</b>' +
              '</div>' +
              '<div class="ag-cipher2-hudbox"><small>TIME</small><b id="cipherClock">' + formatClock(elapsed) + '</b></div>' +
            '</div>' +
            '<div class="ag-cipher2-boardwrap">' +
              '<div class="ag-cipher2-board" role="grid" aria-label="Sudoku grid">' + cellsHtml + '</div>' +
            '</div>' +
            '<div class="ag-cipher2-scorehint">' +
              '<span>Lives ' + lives + ' → <b>' + sc.base + ' pts</b></span>' +
              (hintsUsed
                ? '<span class="is-pen">Hints ' + hintsUsed + ' × −2 = −' + sc.hintDeduction + '</span>'
                : '<span>Hint −2 each</span>') +
              (extraMode ? '<span class="is-pen">Extra mistakes −' + sc.extraDeduction + '</span>' : '') +
              '<span class="is-total">If cleared: <b>' + sc.score + ' / 30</b></span>' +
            '</div>' +
            '<div class="ag-cipher2-pad" role="group" aria-label="Numbers 1 to 9">' + padHtml + '</div>' +
            '<div class="ag-cipher2-actions">' +
              '<button type="button" class="ag-btn ag-btn--ghost ag-cipher2-hintbtn" id="agCipherHint"' + (locked ? ' disabled' : '') + '>💡 HINT <small>−2 pts</small></button>' +
            '</div>' +
            '<div class="ag-cipher2-feed' + (feedTone ? ' is-' + feedTone : '') + '" id="cipherFeed">' + esc(feedMsg) + '</div>' +
          '</div>';

        Array.prototype.forEach.call(api.stage.querySelectorAll('[data-sudoku-cell]'), function (btn) {
          btn.onclick = function () {
            if (checking || finished || gameOver) return;
            var idx = Number(btn.getAttribute('data-sudoku-cell'));
            selected = idx;
            setFeed(given[idx]
              ? 'Given number — its row, column and 3×3 box are highlighted.'
              : board[idx]
                ? 'Correct entry — its row, column and 3×3 box are highlighted.'
                : 'Empty box selected — choose a number below.');
            paint();
          };
        });
        Array.prototype.forEach.call(api.stage.querySelectorAll('[data-sudoku-num]'), function (btn) {
          btn.onclick = function () {
            if (checking || finished || gameOver) return;
            var d = Number(btn.getAttribute('data-sudoku-num'));
            if (selected < 0) { setFeed('Tap an empty white box first.', 'bad'); return; }
            if (given[selected] || board[selected]) {
              setFeed('Pick an empty white box — this one is already filled.', '');
              return;
            }
            enterNumber(d);
          };
        });
        var hb = api.stage.querySelector('#agCipherHint');
        if (hb) hb.onclick = useHint;
      }

      function enterNumber(d) {
        if (finished || gameOver || checking || selected < 0) return;
        if (d === solution[selected]) {
          board[selected] = d;
          if (isComplete()) { finishSudoku(); return; }
          setFeed('✅ ' + d + ' fits here — row, column and box stay clean.', 'ok');
          paint();
          return;
        }
        wrongVal = d;
        badCell = selected;
        badBox = ((selected / 27) | 0) * 3 + (((selected % 9) / 3) | 0);
        checking = true;
        lives = Math.max(0, lives - 1);
        if (extraMode) extraMistakes++;
        setFeed(
          extraMode
            ? '❌ Invalid entry! The 3×3 box flashes red · −1 life and −2 points (extra-lives rule).'
            : '❌ Invalid entry! The 3×3 box flashes red · 1 life lost.',
          'bad'
        );
        paint();
        wrongTimer = scheduleMiniTimeout(function () {
          wrongTimer = null;
          wrongVal = 0; badCell = -1; badBox = -1; checking = false;
          if (lives <= 0) {
            paint();
            showGameOver();
            return;
          }
          paint();
          setFeed(
            extraMode
              ? 'Extra chance active: each mistake costs 1 life and −2 points.'
              : 'Try again — check the row, column and 3×3 box for the right number.'
          );
        }, 980);
      }

      function useHint() {
        if (checking || finished || gameOver) return;
        var target = selected;
        if (target < 0 || given[target] || board[target]) {
          var empties = [];
          for (var i = 0; i < 81; i++) if (!board[i]) empties.push(i);
          if (!empties.length) return;
          target = empties[Math.floor(rnd() * empties.length)];
          selected = target;
        }
        board[target] = solution[target];
        hintCells[target] = 1;
        hintsUsed++;
        setFeed('💡 Hint placed ' + solution[target] + ' — −2 points.', 'hint');
        if (isComplete()) { finishSudoku(); return; }
        paint();
      }

      function showGameOver() {
        gameOver = true;
        checking = false;
        var old = api.stage.querySelector('#agCipherModal');
        if (old) old.remove();
        var canRevive = !reviveUsed;
        var modal = document.createElement('div');
        modal.className = 'ag-cipher2-modal';
        modal.id = 'agCipherModal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.innerHTML =
          '<div class="ag-cipher2-modal-card">' +
            '<div class="ag-cipher2-loser">LOSER</div>' +
            '<p class="ag-cipher2-modal-sub">All your lives are gone.</p>' +
            '<h3 class="ag-cipher2-what">What to do?</h3>' +
            '<div class="ag-cipher2-modal-actions">' +
              '<button type="button" class="ag-cipher2-action ag-cipher2-action--play" id="agCipherAnother">Play Another</button>' +
              (canRevive
                ? '<button type="button" class="ag-cipher2-action ag-cipher2-action--revive" id="agCipherRevive">Get Extra 3 Lives</button>'
                : '') +
            '</div>' +
            '<small class="ag-cipher2-modal-note">' +
              (canRevive
                ? 'One-time rescue: extra 3 lives resume this board. Each mistake after that deducts 2 points.'
                : 'No extra lives left this run.') +
            '</small>' +
          '</div>';
        api.stage.appendChild(modal);
        modal.querySelector('#agCipherAnother').onclick = function () {
          modal.remove();
          launchPuzzle(diff);
        };
        var rb = modal.querySelector('#agCipherRevive');
        if (rb) rb.onclick = function () {
          modal.remove();
          grantExtraLives();
        };
      }

      function grantExtraLives() {
        lives = 3;
        extraMode = true;
        reviveUsed = true;
        extraMistakes = 0;
        gameOver = false;
        checking = false;
        wrongVal = 0; badCell = -1; badBox = -1;
        if (wrongTimer) { clearTimeout(wrongTimer); wrongTimer = null; }
        setFeed('Loser given 3 more chance — extra lives active!', 'ok');
        paint();
        showCipherToast('Loser given 3 more chance', 'Extra 3 lives granted · every mistake from now on deducts 2 points');
      }

      function finishSudoku() {
        if (finished) return;
        finished = true;
        if (wrongTimer) { clearTimeout(wrongTimer); wrongTimer = null; }
        if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
        var elapsed = Math.max(0, (Date.now() - startTime) / 1000);
        var sc = computeScore();
        api.score = sc.score;
        recordHistory(api, {
          question: 'Cipher Grid · ' + diffLabel + ' Sudoku',
          yourAnswer: 'Solved in ' + formatClock(elapsed) + ' · ' + lives + ' lives left' + (extraMode ? ' · extra chance used' : ''),
          correctAnswer: 'Lives 3→30, 2→25, 1→20 · hint −2 each' + (extraMode ? ' · extra mistake −2 each' : ''),
          correct: true, skipped: false
        });
        roundHead(api, 'Cipher Grid · Solved');
        api.stage.innerHTML =
          '<div class="ag-playground ag-cipher2 ag-cipher2--done">' +
            '<div class="ag-result-bubble">GRID COMPLETE!</div>' +
            '<div class="ag-cipher2-result">' +
              '<div class="ag-cipher2-result-row"><span>Difficulty</span><b>' + esc(diffLabel) + '</b></div>' +
              '<div class="ag-cipher2-result-row"><span>Lives left · ' + lives + ' → ' + sc.base + ' pts</span><b>+' + sc.base + '</b></div>' +
              '<div class="ag-cipher2-result-row is-penalty"><span>Hints used · ' + hintsUsed + ' × −2</span><b>−' + sc.hintDeduction + '</b></div>' +
              (extraMode
                ? '<div class="ag-cipher2-result-row is-penalty"><span>Extra-lives mistakes · ' + extraMistakes + ' × −2</span><b>−' + sc.extraDeduction + '</b></div>'
                : '') +
              '<div class="ag-cipher2-result-row"><span>Time</span><b>' + formatClock(elapsed) + '</b></div>' +
              '<div class="ag-cipher2-result-total"><span>Final score</span><b>' + sc.score + ' / 30</b></div>' +
            '</div>' +
            '<p class="ag-start-note">Lives 3 → 30 · 2 → 25 · 1 → 20 · every hint −2' +
              (extraMode ? ' · every mistake after extra lives −2' : '') + ' · minimum 0.</p>' +
          '</div>';
        scheduleMiniTimeout(function () {
          api.score = sc.score;
          api.finish(sc.score, 30);
        }, 1400);
      }

      clockTimer = scheduleMiniInterval(function () {
        if (finished || gameOver) return;
        var c = api.stage.querySelector('#cipherClock');
        if (c) c.textContent = formatClock((Date.now() - startTime) / 1000);
      }, 250);
      paint();
    }

    showStart();
  }

  function buildFrameShift(api, g) {
    var selectedDiff = 'easy';
    var frameMeta = {
      easy:      { label: 'Easy',      big: '6',  sub: 'pieces · 2×3', cols: 3, rows: 2 },
      hard:      { label: 'Hard',      big: '8',  sub: 'pieces · 3×3', cols: 3, rows: 3 },
      difficult: { label: 'Difficult', big: '12', sub: 'pieces · 4×3', cols: 4, rows: 3 }
    };
    var fallbackScenes = [
      { id: 'naruto', anime: 'Naruto', image: 'Assets/scenes/naruto.jpg' },
      { id: 'one-piece', anime: 'One Piece', image: 'Assets/scenes/one-piece.jpg' },
      { id: 'attack-on-titan', anime: 'Attack on Titan', image: 'Assets/scenes/attack-on-titan.jpg' },
      { id: 'demon-slayer', anime: 'Demon Slayer', image: 'Assets/scenes/demon-slayer.jpg' },
      { id: 'jujutsu-kaisen', anime: 'Jujutsu Kaisen', image: 'Assets/scenes/jujutsu-kaisen.jpg' },
      { id: 'fullmetal-alchemist', anime: 'Fullmetal Alchemist: Brotherhood', image: 'Assets/scenes/fullmetal-alchemist.jpg' },
      { id: 'death-note', anime: 'Death Note', image: 'Assets/scenes/death-note.jpg' },
      { id: 'hunter-x-hunter', anime: 'Hunter x Hunter', image: 'Assets/scenes/hunter-x-hunter.jpg' },
      { id: 'bleach', anime: 'Bleach', image: 'Assets/scenes/bleach.jpg' },
      { id: 'dragon-ball-z', anime: 'Dragon Ball Z', image: 'Assets/scenes/dragon-ball-z.jpg' },
      { id: 'my-hero-academia', anime: 'My Hero Academia', image: 'Assets/scenes/my-hero-academia.jpg' },
      { id: 'sword-art-online', anime: 'Sword Art Online', image: 'Assets/scenes/sword-art-online.jpg' },
      { id: 'tokyo-ghoul', anime: 'Tokyo Ghoul', image: 'Assets/scenes/tokyo-ghoul.jpg' },
      { id: 'chainsaw-man', anime: 'Chainsaw Man', image: 'Assets/scenes/chainsaw-man.jpg' },
      { id: 'steins-gate', anime: 'Steins;Gate', image: 'Assets/scenes/steins-gate.jpg' },
      { id: 'fairy-tail', anime: 'Fairy Tail', image: 'Assets/scenes/fairy-tail.jpg' }
    ];
    var sceneCache = null, scenePromise = null;
    var lastSceneId = '';
    var clockTimer = null, revealTimer = null, finishTimer = null;
    var loadToken = 0, roundToken = 0;

    function clearFrameTimers() {
      if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
      if (revealTimer) { clearTimeout(revealTimer); revealTimer = null; }
      if (finishTimer) { clearTimeout(finishTimer); finishTimer = null; }
    }
    function formatClock(sec) {
      var s = Math.max(0, Math.floor(sec));
      var m = Math.floor(s / 60);
      s = s % 60;
      return m + ':' + (s < 10 ? '0' : '') + s;
    }
    function timePointsFor(sec) {
      if (sec <= 30) return 10;
      if (sec <= 45) return 8;
      if (sec <= 120) return 6;
      if (sec <= 360) return 4;
      return 2;
    }
    function timeTierLabel(sec) {
      if (sec <= 30) return '30s or less → 10 pts';
      if (sec <= 45) return '45s or less → 8 pts';
      if (sec <= 120) return '2 minutes or less → 6 pts';
      if (sec <= 360) return '6 minutes or less → 4 pts';
      return 'over 6 minutes → 2 pts';
    }
    function sceneUrl(scene) {
      if (!scene) return '';
      var img = String(scene.image || '');
      if (!img) return '';
      if (/^https?:\/\//i.test(img) || /^data:/i.test(img)) return img;
      img = img.replace(/^\.?\//, '');
      try { return new URL('../' + img, SITE_BASE).href; } catch (e) { return img; }
    }
    function loadScenes() {
      if (sceneCache) return Promise.resolve(sceneCache);
      if (scenePromise) return scenePromise;
      var url;
      try { url = new URL('../Assets/scenes/manifest.json', SITE_BASE).href; }
      catch (e) { url = 'Assets/scenes/manifest.json'; }
      scenePromise = fetch(url, { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (data) {
          var list = (data && Array.isArray(data.items)) ? data.items.filter(function (it) { return it && it.image; }) : [];
          if (!list.length) throw new Error('no scenes');
          sceneCache = list;
          return list;
        })
        .catch(function () {
          sceneCache = fallbackScenes.slice();
          return sceneCache;
        });
      return scenePromise;
    }
    function pickScene(scenes, avoidId) {
      var pool = scenes.filter(function (s) { return s.id !== avoidId; });
      if (!pool.length) pool = scenes.slice();
      return pool[Math.floor(rnd() * pool.length)];
    }
    function shuffleLocal(arr) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(rnd() * (i + 1));
        var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    }
    /* General solvability test for any cols × rows sliding puzzle.
       arr holds 0..cells-1; the last value (cells-1) is the empty gap. */
    function isSolvable(arr, cols, rows) {
      var cells = cols * rows;
      var blank = cells - 1;
      var inv = 0;
      for (var i = 0; i < cells; i++) {
        if (arr[i] === blank) continue;
        for (var j = i + 1; j < cells; j++) {
          if (arr[j] === blank) continue;
          if (arr[i] > arr[j]) inv++;
        }
      }
      if (cols % 2 === 1) return inv % 2 === 0;
      var blankIndex = arr.indexOf(blank);
      var rowFromTop = Math.floor(blankIndex / cols);
      var rowFromBottom = rows - rowFromTop; // 1-based from bottom
      return (inv + rowFromBottom) % 2 === 1;
    }
    function isSolvedBoard(arr) {
      for (var i = 0; i < arr.length; i++) if (arr[i] !== i) return false;
      return true;
    }
    function makeScramble(cols, rows) {
      var cells = cols * rows;
      var solved = [];
      for (var i = 0; i < cells; i++) solved.push(i);
      var minMisplaced = Math.min(cells - 1, 4);
      for (var tries = 0; tries < 2500; tries++) {
        var arr = shuffleLocal(solved.slice());
        if (isSolvedBoard(arr)) continue;
        if (!isSolvable(arr, cols, rows)) continue;
        var misplaced = 0;
        for (var k = 0; k < cells; k++) if (arr[k] !== k) misplaced++;
        if (misplaced >= minMisplaced) return arr;
      }
      /* Guaranteed fallback: random legal slides away from the solved frame. */
      var arr2 = solved.slice();
      var blankPos = cells - 1;
      var prevBlank = -1;
      var steps = 80 + cells * 6;
      for (var m = 0; m < steps; m++) {
        var br = Math.floor(blankPos / cols), bc = blankPos % cols;
        var opts = [];
        if (br > 0) opts.push(blankPos - cols);
        if (br < rows - 1) opts.push(blankPos + cols);
        if (bc > 0) opts.push(blankPos - 1);
        if (bc < cols - 1) opts.push(blankPos + 1);
        opts = opts.filter(function (o) { return o !== prevBlank; });
        var next = opts[Math.floor(rnd() * opts.length)];
        arr2[blankPos] = arr2[next];
        arr2[next] = cells - 1;
        prevBlank = blankPos;
        blankPos = next;
      }
      if (isSolvedBoard(arr2)) {
        var tmp = arr2[cells - 1]; arr2[cells - 1] = arr2[cells - 2]; arr2[cells - 2] = tmp;
      }
      return arr2;
    }

    function showStart() {
      clearFrameTimers();
      loadToken++;
      roundToken++;
      var diffsHtml = '<div class="ag-frame2-diffs" role="group" aria-label="Difficulty">' +
        Object.keys(frameMeta).map(function (k) {
          var m = frameMeta[k];
          return '<button type="button" class="ag-frame2-diff' + (k === selectedDiff ? ' is-active' : '') +
            '" data-frame-diff="' + k + '" aria-pressed="' + (k === selectedDiff ? 'true' : 'false') + '">' +
            '<b class="ag-frame2-diff-num">' + m.big + '</b>' +
            '<span class="ag-frame2-diff-meta"><strong>' + m.label + '</strong><small>' + m.sub + '</small></span>' +
          '</button>';
        }).join('') +
      '</div>';
      startScreen(api, 'frameshift', g.title,
        'Each board hides a famous anime scene. Slide the tiles into the empty gap to rebuild the original frame. The timer starts once the frame has loaded.',
        'agFrameStart', function () {
          api.round = 1; api.rounds = 1; api.score = 0;
          var token = ++loadToken;
          api.stage.innerHTML = '<div class="ag-playground ag-frame2"><div class="ag-assets-loading"><div class="ag-assets-spinner"></div>Loading a famous anime scene…</div></div>';
          loadScenes().then(function (scenes) {
            if (token !== loadToken) return;
            startRound(scenes);
          });
        }, { soloOnly: true, primaryLabel: '🎮 START PUZZLE ▸', extraHtml: diffsHtml });
      Array.prototype.forEach.call(api.stage.querySelectorAll('[data-frame-diff]'), function (btn) {
        btn.onclick = function () {
          selectedDiff = btn.getAttribute('data-frame-diff');
          Array.prototype.forEach.call(api.stage.querySelectorAll('[data-frame-diff]'), function (b) {
            var on = b === btn;
            b.classList.toggle('is-active', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
        };
      });
      loadScenes();
    }

    function startRound(scenes) {
      clearFrameTimers();
      roundToken++;
      loadToken++;
      var cfg = frameMeta[selectedDiff] || frameMeta.easy;
      var scene = pickScene(scenes, lastSceneId);
      var url = sceneUrl(scene);
      var token = loadToken;
      api.stage.innerHTML = '<div class="ag-playground ag-frame2"><div class="ag-assets-loading"><div class="ag-assets-spinner"></div>Loading the scene frame…</div></div>';
      if (!url) {
        attemptNextScene(scenes, scene.id, 1, token);
        return;
      }
      var img = new Image();
      img.onload = function () {
        if (token !== loadToken || !api.stage.isConnected) return;
        lastSceneId = scene.id;
        startPuzzle(scene, url, cfg);
      };
      img.onerror = function () {
        if (token !== loadToken) return;
        attemptNextScene(scenes, scene.id, 1, token);
      };
      img.src = url;
    }

    function attemptNextScene(scenes, avoidId, tries, token) {
      if (tries > Math.min(scenes.length, 6)) {
        api.stage.innerHTML =
          '<div class="ag-playground ag-frame2">' +
            '<div class="ag-start-title">Scene vault unavailable</div>' +
            '<p class="ag-start-note">The curated scene images could not be loaded. Check your connection and try again.</p>' +
            '<div class="ag-frame2-actions">' +
              '<button type="button" class="ag-btn ag-btn--go" id="frameRetryBtn">TRY AGAIN</button>' +
              '<button type="button" class="ag-btn ag-btn--ghost" id="frameBackBtn">CHOOSE DIFFICULTY</button>' +
            '</div>' +
          '</div>';
        var rb = api.stage.querySelector('#frameRetryBtn');
        if (rb) rb.onclick = function () { if (token === loadToken) startRound(scenes); };
        var bb = api.stage.querySelector('#frameBackBtn');
        if (bb) bb.onclick = function () { showStart(); };
        return;
      }
      var scene = pickScene(scenes, avoidId);
      var url = sceneUrl(scene);
      if (!url) { attemptNextScene(scenes, scene.id, tries + 1, token); return; }
      var img = new Image();
      img.onload = function () {
        if (token !== loadToken || !api.stage.isConnected) return;
        lastSceneId = scene.id;
        var cfg = frameMeta[selectedDiff] || frameMeta.easy;
        startPuzzle(scene, url, cfg);
      };
      img.onerror = function () {
        if (token !== loadToken) return;
        attemptNextScene(scenes, scene.id, tries + 1, token);
      };
      img.src = url;
    }

    function startPuzzle(scene, url, cfg) {
      roundToken++;
      var myToken = roundToken;
      var cols = cfg.cols, rows = cfg.rows, cells = cols * rows;
      var blankPiece = cells - 1;
      var initialBoard = makeScramble(cols, rows);
      var board = initialBoard.slice();
      var moves = 0, hintsUsed = 0, extraHintPenalty = 0;
      var startedAt = Date.now();
      var finished = false, hintVisible = false;
      var tileEls = {};

      api.round = 1; api.rounds = 1; api.score = 0;
      roundHead(api, 'Frame Shift · ' + cfg.label + ' · ' + scene.anime);
      api.stage.innerHTML =
        '<div class="ag-playground ag-frame2">' +
          '<div class="ag-frame2-hud">' +
            '<div class="ag-frame2-chip"><small>SCENE</small><b>' + esc(scene.anime || 'Anime Scene') + '</b></div>' +
            '<div class="ag-frame2-chip"><small>FRAME</small><b>' + cfg.big + ' · ' + esc(cfg.label) + '</b></div>' +
            '<div class="ag-frame2-chip"><small>TIME</small><b id="frameClock">0:00</b></div>' +
            '<div class="ag-frame2-chip"><small>MOVES</small><b id="frameMoves">0</b></div>' +
          '</div>' +
          '<div class="ag-frame2-stage">' +
            '<div class="ag-frame2-board" id="frameBoard"></div>' +
            '<div class="ag-frame2-reveal" id="frameReveal" aria-hidden="true"></div>' +
          '</div>' +
          '<div class="ag-frame2-potential" id="framePotential"></div>' +
          '<div class="ag-frame2-actions">' +
            '<button type="button" class="ag-btn ag-btn--go ag-frame2-btn" id="frameHintBtn"></button>' +
            '<button type="button" class="ag-btn ag-btn--ghost ag-frame2-btn" id="frameResetBtn">↺ RESET</button>' +
            '<button type="button" class="ag-btn ag-btn--ghost ag-frame2-btn" id="frameShuffleBtn">🔀 SHUFFLE</button>' +
          '</div>' +
          '<div class="ag-frame2-feed" id="frameFeed">Slide a tile next to the gap to rebuild this famous anime frame.</div>' +
        '</div>';

      var boardEl = api.stage.querySelector('#frameBoard');
      var revealEl = api.stage.querySelector('#frameReveal');
      var clockEl = api.stage.querySelector('#frameClock');
      var movesEl = api.stage.querySelector('#frameMoves');
      var potentialEl = api.stage.querySelector('#framePotential');
      var hintBtn = api.stage.querySelector('#frameHintBtn');
      var feedEl = api.stage.querySelector('#frameFeed');
      if (boardEl) {
        boardEl.style.setProperty('--cols', String(cols));
        boardEl.style.setProperty('--rows', String(rows));
        boardEl.style.aspectRatio = cols + ' / ' + rows;
      }
      if (revealEl) revealEl.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")';

      function setFeed(msg, tone) {
        if (!feedEl) return;
        feedEl.textContent = msg;
        feedEl.className = 'ag-frame2-feed' + (tone ? ' is-' + tone : '');
      }
      function buildTiles() {
        if (!boardEl) return;
        boardEl.innerHTML = '';
        tileEls = {};
        for (var p = 0; p < blankPiece; p++) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ag-frame2-tile';
          btn.setAttribute('aria-label', 'Slide tile ' + (p + 1));
          btn.setAttribute('data-frame-piece', String(p));
          var span = document.createElement('span');
          span.className = 'ag-frame2-tile-img';
          var origCol = p % cols, origRow = Math.floor(p / cols);
          span.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")';
          span.style.backgroundSize = (cols * 100) + '% ' + (rows * 100) + '%';
          span.style.backgroundPosition =
            (cols > 1 ? (origCol / (cols - 1)) * 100 : 0) + '% ' +
            (rows > 1 ? (origRow / (rows - 1)) * 100 : 0) + '%';
          btn.appendChild(span);
          (function (piece) {
            btn.onclick = function () { tileClick(piece); };
          })(p);
          boardEl.appendChild(btn);
          tileEls[p] = btn;
        }
        positionTiles();
      }
      function positionTiles() {
        for (var i = 0; i < cells; i++) {
          var p = board[i];
          if (p === blankPiece) continue;
          var el = tileEls[p];
          if (!el) continue;
          var col = i % cols, row = Math.floor(i / cols);
          el.style.transform = 'translate(' + (col * 100) + '%,' + (row * 100) + '%)';
        }
      }
      function updateHintBtn() {
        if (!hintBtn) return;
        if (finished) { hintBtn.disabled = true; return; }
        hintBtn.disabled = hintVisible;
        if (hintVisible) {
          hintBtn.innerHTML = '👁 REVEALING…';
        } else if (hintsUsed < 3) {
          hintBtn.innerHTML = '💡 HINT <small>' + (3 - hintsUsed) + ' free left</small>';
        } else {
          hintBtn.innerHTML = '💡 HINT <small>extra −1 pt</small>';
        }
      }
      function updateClockAndPotential() {
        if (finished) return;
        var elapsed = Math.max(0, (Date.now() - startedAt) / 1000);
        if (clockEl) clockEl.textContent = formatClock(elapsed);
        if (potentialEl) {
          var pts = timePointsFor(elapsed);
          var total = Math.max(0, pts - extraHintPenalty);
          potentialEl.innerHTML =
            '<span>Time points now: <b>' + pts + '</b></span>' +
            '<span>Extra hint penalty: <b>' + (extraHintPenalty ? '−' + extraHintPenalty : '0') + '</b></span>' +
            '<span class="is-total">Potential score: <b>' + total + ' / 10</b></span>';
        }
        if (movesEl) movesEl.textContent = String(moves);
        updateHintBtn();
      }
      function tileClick(piece) {
        if (finished || hintVisible) return;
        var pos = board.indexOf(piece);
        var blankPos = board.indexOf(blankPiece);
        if (pos < 0 || blankPos < 0) return;
        var pr = Math.floor(pos / cols), pc = pos % cols;
        var br = Math.floor(blankPos / cols), bc = blankPos % cols;
        if (Math.abs(pr - br) + Math.abs(pc - bc) !== 1) return;
        board[pos] = blankPiece;
        board[blankPos] = piece;
        moves++;
        positionTiles();
        if (movesEl) movesEl.textContent = String(moves);
        if (isSolvedBoard(board)) {
          finishFrame();
          return;
        }
        if (moves === 1) setFeed('Nice slide — keep rebuilding the frame.');
      }
      function showReveal() {
        if (finished || hintVisible) return;
        if (hintsUsed < 3) {
          hintsUsed++;
          setFeed('Free hint ' + hintsUsed + ' of 3 — original frame revealed for 3 seconds.', 'hint');
        } else {
          extraHintPenalty += 1;
          setFeed('Extra hint used — 1 point deducted. Original frame revealed for 3 seconds.', 'bad');
        }
        hintVisible = true;
        if (revealEl) revealEl.classList.add('is-on');
        updateClockAndPotential();
        if (revealTimer) { clearTimeout(revealTimer); revealTimer = null; }
        revealTimer = scheduleMiniTimeout(function () {
          revealTimer = null;
          hintVisible = false;
          if (revealEl) revealEl.classList.remove('is-on');
          if (!finished) {
            updateClockAndPotential();
            setFeed('Keep sliding — rebuild the original scene.');
          }
        }, 3000);
      }
      function resetFrame() {
        if (finished) return;
        if (revealTimer) { clearTimeout(revealTimer); revealTimer = null; }
        hintVisible = false;
        if (revealEl) revealEl.classList.remove('is-on');
        board = initialBoard.slice();
        moves = 0;
        hintsUsed = 0;
        extraHintPenalty = 0;
        startedAt = Date.now();
        positionTiles();
        updateClockAndPotential();
        setFeed('Reset — same initial scramble, timer and hint count restarted.');
      }
      function finishFrame() {
        if (finished) return;
        finished = true;
        if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
        if (revealTimer) { clearTimeout(revealTimer); revealTimer = null; }
        hintVisible = false;
        if (revealEl) revealEl.classList.remove('is-on');
        var elapsed = Math.max(0, (Date.now() - startedAt) / 1000);
        var basePts = timePointsFor(elapsed);
        var finalScore = Math.max(0, basePts - extraHintPenalty);
        api.score = finalScore;
        recordHistory(api, {
          question: 'Frame Shift · ' + cfg.label + ' (' + scene.anime + ')',
          yourAnswer: 'Restored in ' + elapsed.toFixed(1) + 's · ' + moves + ' moves',
          correctAnswer: timeTierLabel(elapsed) + ' · extra hints −' + extraHintPenalty,
          correct: true, skipped: false
        });
        roundHead(api, 'Frame restored');
        api.stage.innerHTML =
          '<div class="ag-playground ag-frame2 ag-frame2--done">' +
            '<div class="ag-frame2-thumb" id="frameDoneThumb"></div>' +
            '<div class="ag-result-bubble">FRAME RESTORED!</div>' +
            '<div class="ag-frame2-result">' +
              '<div class="ag-frame2-result-row"><span>Scene</span><b>' + esc(scene.anime || 'Anime Scene') + '</b></div>' +
              '<div class="ag-frame2-result-row"><span>Difficulty</span><b>' + esc(cfg.label) + ' · ' + cfg.big + ' pieces</b></div>' +
              '<div class="ag-frame2-result-row"><span>Time · ' + formatClock(elapsed) + ' · ' + timeTierLabel(elapsed) + '</span><b>+' + basePts + '</b></div>' +
              '<div class="ag-frame2-result-row is-penalty"><span>Extra hints · ' + extraHintPenalty + ' × −1</span><b>−' + extraHintPenalty + '</b></div>' +
              '<div class="ag-frame2-result-row"><span>Moves</span><b>' + moves + '</b></div>' +
              '<div class="ag-frame2-result-total"><span>Final score</span><b>' + finalScore + ' / 10</b></div>' +
            '</div>' +
            '<p class="ag-start-note">Time points: 30s or less 10 · 45s or less 8 · 2 min or less 6 · 6 min or less 4 · over 6 min 2. First 3 hints per round are free; every hint from the 4th click on deducts 1 point (minimum 0).</p>' +
          '</div>';
        var thumb = api.stage.querySelector('#frameDoneThumb');
        if (thumb) thumb.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")';
        finishTimer = scheduleMiniTimeout(function () {
          finishTimer = null;
          if (myToken !== roundToken) return;
          api.score = finalScore;
          api.finish(finalScore, 10);
        }, 1500);
      }

      buildTiles();
      if (hintBtn) hintBtn.onclick = showReveal;
      var resetBtn = api.stage.querySelector('#frameResetBtn');
      if (resetBtn) resetBtn.onclick = resetFrame;
      var shuffleBtn = api.stage.querySelector('#frameShuffleBtn');
      if (shuffleBtn) shuffleBtn.onclick = function () {
        if (finished) return;
        startRound(sceneCache || fallbackScenes);
      };
      updateClockAndPotential();
      /* Timer starts only now — after the scene image loaded and the board is on screen. */
      startedAt = Date.now();
      clockTimer = scheduleMiniInterval(function () {
        if (finished || myToken !== roundToken) return;
        updateClockAndPotential();
      }, 250);
    }

    showStart();
  }

  /* ══════════════════════════════════════════════════════════════════════
     PRO GAME PACK — Relic Dash, Aura Seal, Twin Orb, Rune Grid, Tenfold,
     Fate Dice, Stampede Surge and Triple Seal.

     Every game is a module with deterministic init/mount(container, context)
     and destroy/unmount() hooks. All timers, animation frames and listeners
     belong to the module and are released on EXIT, rematch or finish.
     ══════════════════════════════════════════════════════════════════════ */
  var PACK_KEYS = ['relicdash', 'auraseal', 'twinorb', 'runegrid', 'tenfold', 'fatedice', 'stampede', 'tripleseal'];
  var activePackDestroy = null;
  function disposeActivePack() {
    if (activePackDestroy) {
      var fn = activePackDestroy;
      activePackDestroy = null;
      try { fn(); } catch (e) {}
    }
  }
  var PACK_FALLBACK_ITEMS = [
    ['kunai', 'Kunai', 'Naruto'], ['shuriken', 'Shuriken', 'Naruto'],
    ['nichirin-sword', 'Nichirin Sword', 'Demon Slayer'], ['straw-hat', 'Straw Hat', 'One Piece'],
    ['devil-fruit', 'Devil Fruit', 'One Piece'], ['death-note', 'Death Note', 'Death Note'],
    ['dragon-ball', 'Dragon Ball', 'Dragon Ball'], ['senzu-bean', 'Senzu Bean', 'Dragon Ball'],
    ['philosophers-stone', "Philosopher's Stone", 'Fullmetal Alchemist'], ['sharingan-eye', 'Sharingan Eye', 'Naruto'],
    ['rinnegan-eye', 'Rinnegan Eye', 'Naruto'], ['byakugan-eye', 'Byakugan Eye', 'Naruto'],
    ['zanpakuto', 'Zanpakuto', 'Bleach'], ['hunter-license', 'Hunter License', 'Hunter x Hunter'],
    ['scouter', 'Scouter', 'Dragon Ball'], ['akatsuki-cloak', 'Akatsuki Cloak', 'Naruto'],
    ['ninja-scroll', 'Ninja Scroll', 'Naruto'], ['seal-scroll', 'Seal Scroll', 'Naruto'],
    ['samehada', 'Samehada', 'Naruto'], ['zangetsu', 'Zangetsu', 'Bleach'],
    ['enma-sword', 'Enma', 'One Piece'], ['wado-ichimonji', 'Wado Ichimonji', 'One Piece'],
    ['odm-gear', 'ODM Gear', 'Attack on Titan'], ['demon-slayer-uniform', 'Demon Slayer Uniform', 'Demon Slayer']
  ];

  function buildPackGame(api, g) {
    var key = api.key;

    function packItemsLoad() {
      if (buildPackGame._items) return Promise.resolve(buildPackGame._items);
      if (buildPackGame._itemsPromise) return buildPackGame._itemsPromise;
      var url;
      try { url = new URL('../Assets/items/manifest.json', SITE_BASE).href; }
      catch (e) { url = '../Assets/items/manifest.json'; }
      function norm(list) {
        var seen = {}, out = [];
        (list || []).forEach(function (raw, i) {
          if (!raw) return;
          var id = String(raw.id || ('item-' + i));
          if (seen[id]) return;
          seen[id] = 1;
          var image = String(raw.image || ('Assets/items/' + id + '.webp')).replace(/^\.?\//, '');
          var src;
          try { src = new URL('../' + image, SITE_BASE).href; } catch (e) { src = image; }
          out.push({ id: id, name: raw.name || id, anime: raw.anime || '', src: src, remote: raw.source || '' });
        });
        return out;
      }
      var fallback = PACK_FALLBACK_ITEMS.map(function (r) {
        return { id: r[0], name: r[1], anime: r[2], image: 'Assets/items/' + r[0] + '.webp' };
      });
      buildPackGame._itemsPromise = fetch(url, { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (data) {
          var list = norm((data && data.items) || []);
          if (list.length < 24) throw new Error('manifest too small');
          buildPackGame._items = list;
          return list;
        })
        .catch(function () {
          var list = norm(fallback);
          buildPackGame._items = list;
          return list;
        });
      return buildPackGame._itemsPromise;
    }

    function packArt(item, cls) {
      var initial = String((item && item.name) || '?').charAt(0).toUpperCase();
      return '<span class="ag-pk-art ' + (cls || '') + '">' +
        '<img data-pk-img src="' + esc((item && item.src) || '') + '" data-remote="' + esc((item && item.remote) || '') + '" alt="" decoding="async">' +
        '<b class="ag-pk-art-fb" aria-hidden="true">' + esc(initial) + '</b></span>';
    }
    function packWireImages(root) {
      var scope = root || api.stage;
      if (!scope || !scope.querySelectorAll) return;
      Array.prototype.forEach.call(scope.querySelectorAll('img[data-pk-img]:not([data-pk-wired])'), function (img) {
        img.setAttribute('data-pk-wired', '1');
        img.addEventListener('error', function () {
          var remote = img.getAttribute('data-remote');
          if (remote && img.getAttribute('data-pk-tried') !== '1') {
            img.setAttribute('data-pk-tried', '1');
            img.src = remote;
            return;
          }
          var host = img.parentNode;
          if (host && host.classList) host.classList.add('is-broken');
        });
      });
    }
    function packMe() {
      var p = (typeof primaryPlayer !== 'undefined' && primaryPlayer) || player || null;
      var name = (p && p.name) || profileName() || 'You';
      var avatar = (p && p.avatar) || profileAvatar() || '';
      return { name: name, avatar: avatar, me: true, id: (p && p.id) || 'u-local' };
    }
    function packRival(name) {
      return { name: name || 'Rival', avatar: '', bot: true };
    }
    function packSafeHistory(entry) {
      try { recordHistory(api, entry); } catch (e) {}
    }

    /* Creates the module wrapper for one game factory. The factory runs on
       mount and receives (ctx, body, context). */
    function makeModule(factory) {
      var dead = false, finished = false;
      var timeouts = [], intervals = [], rafs = [], listeners = [], cleanups = [];
      function later(fn, ms) {
        if (dead) return 0;
        var id = setTimeout(function () {
          timeouts = timeouts.filter(function (t) { return t !== id; });
          if (!dead) {
            try { fn(); } catch (e) { if (window.console) console.error(e); }
          }
        }, Math.max(0, ms || 0));
        timeouts.push(id);
        return id;
      }
      function cancelLater(id) {
        if (!id) return;
        timeouts = timeouts.filter(function (t) { return t !== id; });
        clearTimeout(id);
      }
      function every(fn, ms) {
        if (dead) return 0;
        var id = setInterval(function () {
          if (!dead) {
            try { fn(); } catch (e) { if (window.console) console.error(e); }
          }
        }, ms);
        intervals.push(id);
        return id;
      }
      function cancelEvery(id) {
        if (!id) return;
        intervals = intervals.filter(function (t) { return t !== id; });
        clearInterval(id);
      }
      function raf(fn) {
        if (dead) return 0;
        var id = requestAnimationFrame(function (ts) {
          rafs = rafs.filter(function (r) { return r !== id; });
          if (!dead) {
            try { fn(ts); } catch (e) { if (window.console) console.error(e); }
          }
        });
        rafs.push(id);
        return id;
      }
      function on(target, type, fn, opts) {
        if (!target) return;
        target.addEventListener(type, fn, opts || false);
        listeners.push([target, type, fn, opts || false]);
      }
      var ctx = {
        api: api, g: g, key: key, state: 'IDLE',
        setState: function (s) { ctx.state = s; },
        later: later, cancelLater: cancelLater, every: every, cancelEvery: cancelEvery, raf: raf,
        on: on,
        onStage: function (type, fn, opts) { on(api.stage, type, fn, opts); },
        items: packItemsLoad, art: packArt, wire: packWireImages,
        me: packMe, rival: packRival, history: packSafeHistory,
        onDestroy: function (fn) { if (typeof fn === 'function') cleanups.push(fn); },
        isDead: function () { return dead; }
      };
      var moduleObj = { key: key, status: 'IDLE' };
      ctx.finish = function (score, max) {
        if (dead || finished) return;
        finished = true;
        ctx.state = 'ENDED';
        moduleObj.status = 'ENDED';
        var out = Math.max(0, Math.min(Number(max) || 0, Math.round(Number(score) || 0)));
        destroy();
        try { api.finish(out, max); } catch (e) { if (window.console) console.error(e); }
      };
      ctx.exit = function () {
        destroy();
        var x = document.getElementById('agGameClose');
        if (x) x.click();
      };
      function destroy() {
        if (dead) return;
        dead = true;
        ctx.state = 'ENDED';
        moduleObj.status = 'ENDED';
        timeouts.forEach(function (t) { clearTimeout(t); });
        timeouts = [];
        intervals.forEach(function (t) { clearInterval(t); });
        intervals = [];
        rafs.forEach(function (r) { cancelAnimationFrame(r); });
        rafs = [];
        listeners.forEach(function (l) {
          try { l[0].removeEventListener(l[1], l[2], l[3]); } catch (e) {}
        });
        listeners = [];
        cleanups.forEach(function (fn) { try { fn(); } catch (e) {} });
        cleanups = [];
        if (api.stage) {
          api.stage.onclick = null;
          api.stage.onpointerdown = null;
          api.stage.onpointermove = null;
          api.stage.onpointerup = null;
        }
        if (typeof roomGameAction !== 'undefined' && moduleObj.key === 'relicdash') {
          try { roomGameAction = null; } catch (e) {}
        }
        if (api.wrap) api.wrap.classList.remove('ag-pk-mode', 'ag-pk-playing');
        document.body.classList.remove('ag-pk-playing');
        if (activePackDestroy === destroy) activePackDestroy = null;
        if (window.AnimeGames && window.AnimeGames.modules && window.AnimeGames.modules[key] === moduleObj) {
          window.AnimeGames.modules[key] = null;
        }
      }
      moduleObj.destroy = destroy;
      moduleObj.unmount = destroy;
      moduleObj.mount = function (container, context) {
        if (dead) return;
        if (container) api.stage = container;
        if (api.wrap) api.wrap.classList.add('ag-pk-mode');
        document.body.classList.add('ag-pk-playing');
        try { if (window.Stickmen && window.Stickmen.suppress) window.Stickmen.suppress(); } catch (e) {}
        api.stage.innerHTML =
          '<div class="ag-pk ag-pk--' + key + '">' +
            '<div class="ag-pk-head">' +
              '<div class="ag-pk-title">' + esc(g.title) + '</div>' +
              '<button type="button" class="ag-pk-exit" id="agPkExit">✕ EXIT</button>' +
            '</div>' +
            '<div class="ag-pk-body" id="agPkBody"></div>' +
          '</div>';
        api.stage.onclick = function (e) {
          var b = e.target && e.target.closest ? e.target.closest('#agPkExit') : null;
          if (b) ctx.exit();
        };
        moduleObj.status = 'PLAYING';
        ctx.state = 'PLAYING';
        var body = api.stage.querySelector('#agPkBody');
        try {
          factory(ctx, body, context || {});
        } catch (err) {
          if (window.console) console.error('pack game boot:', err);
          if (body) body.innerHTML = '<div class="ag-pk-error">This game could not start. Tap EXIT and try again.</div>';
        }
      };
      moduleObj.init = moduleObj.mount;
      activePackDestroy = destroy;
      try {
        if (window.AnimeGames) {
          window.AnimeGames.modules = window.AnimeGames.modules || {};
          window.AnimeGames.modules[key] = moduleObj;
        }
        api.module = moduleObj;
      } catch (e) {}
      return moduleObj;
    }

    /* ─────────────────────────────────────────────────────────────────────
       A. RELIC DASH: CARD ARENA — tiles 1..80, 3-card hand
       ───────────────────────────────────────────────────────────────────── */
    function factoryRelicDash(ctx, body, context) {
      var mode = context.mode || 'bot';
      var GOAL = 80;
      var BOOSTS = [2, 9, 19, 26, 35, 42, 51, 58, 67, 74];
      var localP = ctx.me();
      if (mode === 'local' && typeof player !== 'undefined' && player) {
        localP = { name: player.name || 'Player 1', avatar: player.avatar || profileAvatar() || '', me: true, id: player.id || 'p-local' };
      }
      var otherP;
      if (mode === 'local') {
        var mp = (typeof match !== 'undefined' && match && match.players) || [];
        otherP = mp.filter(function (p) {
          return p && String(p.id) !== String(localP.id || (typeof primaryPlayer !== 'undefined' && primaryPlayer && primaryPlayer.id));
        })[0] || mp[1] || { name: 'Player 2', avatar: '' };
      } else if (mode === 'room') {
        otherP = (typeof roomSeries !== 'undefined' && roomSeries && (roomSeries.side === 'host' ? roomSeries.guest : roomSeries.host)) || { name: 'Rival', avatar: '' };
      } else {
        otherP = ctx.rival('CPU');
      }
      if (!otherP.name) otherP.name = 'Rival';
      var localIdx = mode === 'room' ? (roomSeries && roomSeries.side === 'host' ? 0 : 1) : 0;
      var players = localIdx === 0 ? [localP, otherP] : [otherP, localP];
      function isBoost(t) { return t > 1 && t < GOAL && BOOSTS.indexOf(t) !== -1; }
      function clampTile(t) { t = Math.round(Number(t) || 1); return Math.max(1, Math.min(GOAL, t)); }

      var CARD_DEFS = [];
      for (var cn = 1; cn <= 6; cn++) for (var cc = 0; cc < 4; cc++) CARD_DEFS.push(cn);
      for (var cs = 0; cs < 6; cs++) CARD_DEFS.push('Swap');
      for (var chh = 0; chh < 6; chh++) CARD_DEFS.push('Send-Home');
      var deck = shuffle(CARD_DEFS.slice()), discard = [], hand = [];
      var positions = [1, 1];
      var turnIdx = 0, turnCount = 0;
      var state = 'IDLE', ended = false, resultSent = false;
      var startTime = Date.now(), botTimer = 0, clockId = 0;
      var pool = [], moveSeq = 0;

      function drawOne() {
        if (!deck.length) {
          if (!discard.length) deck = shuffle(CARD_DEFS.slice());
          else { deck = shuffle(discard.slice()); discard = []; }
        }
        return deck.length ? deck.pop() : 1;
      }
      function drawHand() {
        var out = [];
        for (var i = 0; i < 3; i++) out.push(drawOne());
        hand = out;
      }
      function formatClock(sec) {
        var s = Math.max(0, Math.floor(sec));
        var m = Math.floor(s / 60);
        s = s % 60;
        return m + ':' + (s < 10 ? '0' : '') + s;
      }
      function cardLabel(card) { return typeof card === 'number' ? String(card) : card; }
      function cardDesc(card) {
        if (typeof card === 'number') return '+' + card + ' steps';
        if (card === 'Swap') return 'Swap if ahead, else +2';
        return 'Rival to START, else +2';
      }
      function cardIcon(card) {
        if (typeof card === 'number') return '👟';
        return card === 'Swap' ? '🔄' : '🌀';
      }
      function itemFor(card, n) {
        if (!pool.length) return null;
        var seed = typeof card === 'number' ? card * 7 : (card === 'Swap' ? 11 : 17);
        return pool[(seed + n + turnCount * 3) % pool.length];
      }
      /* Result of a card, without touching live state. */
      function previewCard(card, myPos, rivalPos) {
        myPos = clampTile(myPos); rivalPos = clampTile(rivalPos);
        var res = { myPos: myPos, rivalPos: rivalPos, win: false, boosted: false, knocked: false, text: '' };
        function numeric(steps) {
          var np = clampTile(res.myPos + steps);
          var boosted = false, knocked = false;
          if (np < GOAL && isBoost(np)) { np = clampTile(np + 2); boosted = true; }
          if (np >= GOAL) {
            res.myPos = GOAL;
            res.win = true;
            res.boosted = boosted;
            res.text = 'Card ' + steps + ' reached tile 80 — GOAL!';
            return;
          }
          if (np === res.rivalPos && np > 1) { res.rivalPos = 1; knocked = true; }
          res.myPos = np;
          res.boosted = boosted;
          res.knocked = knocked;
          res.text = 'Card ' + steps + ' → tile ' + np + (boosted ? ' · ⚡ boost +2!' : '') + (knocked ? ' · rival sent home!' : '');
        }
        if (typeof card === 'number') { numeric(card); return res; }
        if (card === 'Swap') {
          if (res.rivalPos > res.myPos) {
            var mine = res.myPos;
            res.myPos = clampTile(res.rivalPos);
            res.rivalPos = clampTile(mine);
            res.win = res.myPos >= GOAL;
            res.text = 'Swap → jumped to tile ' + res.myPos + ', rival dropped to ' + res.rivalPos + '!';
          } else {
            numeric(2);
            res.text = 'Swap would set you back — +2 instead · ' + res.text.replace(/^Card 2 /, '');
          }
          return res;
        }
        if (card === 'Send-Home') {
          if (res.rivalPos > 1) {
            var from = res.rivalPos;
            res.rivalPos = 1;
            res.text = 'Send-Home → rival warped from tile ' + from + ' back to START!';
          } else {
            numeric(2);
            res.text = 'Rival is already home — +2 instead · ' + res.text.replace(/^Card 2 /, '');
          }
          return res;
        }
        numeric(Number(card) || 1);
        return res;
      }

      body.innerHTML =
        '<div class="ag-pk-rd">' +
          '<div class="ag-pk-row">' +
            '<div class="ag-pk-pinfo" id="rdP1"></div>' +
            '<div class="ag-pk-goal"><span>🏁</span><b>80</b></div>' +
            '<div class="ag-pk-pinfo" id="rdP2"></div>' +
          '</div>' +
          '<div class="ag-pk-bar"><span id="rdTurn">Your turn</span><span id="rdClock">⏱ 0:00</span></div>' +
          '<div class="ag-pk-rd-board" id="rdBoard"></div>' +
          '<div class="ag-pk-rd-hand" id="rdHand"></div>' +
          '<div class="ag-pk-feed" id="rdFeed">Pick one of three cards each turn. Land on ⚡ boost tiles for +2.</div>' +
        '</div>';

      function paintInfo() {
        [0, 1].forEach(function (idx) {
          var box = body.querySelector('#rdP' + (idx + 1));
          if (!box) return;
          var active = state === 'PLAYING' && !ended && turnIdx === idx;
          box.className = 'ag-pk-pinfo ag-pk-pinfo--' + (idx + 1) + (active ? ' is-active' : '');
          box.innerHTML =
            agAvaChip(players[idx], 'ag-pk-ava') +
            '<span class="ag-pk-meta"><b>' + esc(players[idx].name || ('Player ' + (idx + 1))) + '</b>' +
            '<small>Tile ' + positions[idx] + ' / 80</small>' +
            '<i class="ag-pk-posbar"><em style="width:' + Math.max(4, Math.round((positions[idx] - 1) / (GOAL - 1) * 100)) + '%"></em></i></span>';
        });
        var bar = body.querySelector('#rdTurn');
        if (bar) {
          var turnName = (players[turnIdx] && players[turnIdx].name) || ('Player ' + (turnIdx + 1));
          bar.textContent = ended ? 'Race complete'
            : mode === 'bot' ? (turnIdx === 0 ? 'Your turn' : 'CPU turn')
            : mode === 'room' ? (turnIdx === localIdx ? 'Your turn' : 'Rival turn')
            : turnName + "'s turn";
        }
      }
      function paintBoard() {
        var boardEl = body.querySelector('#rdBoard');
        if (!boardEl) return;
        var tokensAt = {};
        [0, 1].forEach(function (idx) {
          var t = clampTile(positions[idx]);
          (tokensAt[t] = tokensAt[t] || []).push(idx);
        });
        var cells = [];
        for (var t = 1; t <= GOAL; t++) {
          var cls = 'ag-pk-rd-cell';
          if (isBoost(t)) cls += ' is-boost';
          if (t === 1) cls += ' is-start';
          if (t === GOAL) cls += ' is-goal';
          var toks = '';
          (tokensAt[t] || []).forEach(function (idx) {
            var active = !ended && state === 'PLAYING' && turnIdx === idx;
            toks += '<span class="ag-pk-tok p' + (idx + 1) + (active ? ' is-active' : '') + '">' +
              agAvaChip(players[idx], 'ag-pk-tok-ava') + '</span>';
          });
          cells.push('<div class="' + cls + '" data-tile="' + t + '">' +
            '<span class="ag-pk-tile-num">' + (t === GOAL ? '🏁' : t) + '</span>' +
            (isBoost(t) ? '<span class="ag-pk-tile-boost">⚡</span>' : '') +
            (toks ? '<span class="ag-pk-tokens">' + toks + '</span>' : '') +
            '</div>');
        }
        boardEl.innerHTML = cells.join('');
      }
      function setFeed(msg) {
        var feed = body.querySelector('#rdFeed');
        if (feed) feed.textContent = msg;
      }
      function paintHand() {
        var handEl = body.querySelector('#rdHand');
        if (!handEl) return;
        if (ended || state === 'IDLE') { handEl.innerHTML = ''; return; }
        var isBotTurn = mode === 'bot' && turnIdx === 1;
        var isRemoteTurn = mode === 'room' && turnIdx !== localIdx;
        if (isRemoteTurn || !hand.length) {
          handEl.innerHTML = '<div class="ag-pk-wait">Waiting for rival card…</div>';
          return;
        }
        if (isBotTurn) {
          handEl.innerHTML = hand.map(function () {
            return '<div class="ag-pk-card is-back"><span>?</span></div>';
          }).join('');
          return;
        }
        var canClick = state === 'PLAYING' && !ended && (mode !== 'room' || turnIdx === localIdx);
        handEl.innerHTML = hand.map(function (card, i) {
          return '<button type="button" class="ag-pk-card' + (typeof card === 'number' ? ' is-num' : ' is-special') + '" data-rd-card="' + i + '"' + (canClick ? '' : ' disabled') + '>' +
            ctx.art(itemFor(card, i), 'ag-pk-card-art') +
            '<span class="ag-pk-card-icon">' + cardIcon(card) + '</span>' +
            '<b class="ag-pk-card-val">' + esc(cardLabel(card)) + '</b>' +
            '<small class="ag-pk-card-desc">' + esc(cardDesc(card)) + '</small>' +
            '</button>';
        }).join('');
        ctx.wire(handEl);
        Array.prototype.forEach.call(handEl.querySelectorAll('[data-rd-card]'), function (btn) {
          btn.onclick = function () {
            if (state !== 'PLAYING' || ended) return;
            if (mode === 'room' && turnIdx !== localIdx) return;
            var i = Number(btn.getAttribute('data-rd-card'));
            var chosen = hand[i];
            if (chosen === undefined) return;
            state = 'RESOLVING';
            if (mode === 'room' && window.GameRooms && window.GameRooms.sendGameAction) {
              try {
                window.GameRooms.sendGameAction({ gameKey: 'relicdash', turn: turnCount + 1, card: chosen });
              } catch (e) {}
            }
            playCard(chosen);
          };
        });
      }
      function playCard(card) {
        if (ended) return;
        if (state === 'PLAYING') state = 'RESOLVING';
        var actor = turnIdx, rival = 1 - actor;
        var pv = previewCard(card, positions[actor], positions[rival]);
        positions[actor] = clampTile(pv.myPos);
        positions[rival] = clampTile(pv.rivalPos);
        if (hand.length) { discard = discard.concat(hand); hand = []; }
        turnCount++;
        moveSeq++;
        setFeed((players[actor].name || 'Player') + ': ' + pv.text);
        if (pv.win) {
          paintInfo(); paintBoard(); paintHand();
          setFeed((players[actor].name || 'Player') + ' reached tile 80 — race over!');
          ctx.later(function () { finishRelic(actor); }, 650);
          return;
        }
        turnIdx = rival;
        paintInfo(); paintBoard(); paintHand();
        ctx.later(function () {
          if (ended || ctx.isDead()) return;
          beginTurn();
        }, 420);
      }
      function botChoose() {
        botTimer = 0;
        if (ended || ctx.isDead() || mode !== 'bot' || turnIdx !== 1 || state !== 'PLAYING' || !hand.length) return;
        var bestIdx = 0, bestScore = -Infinity;
        for (var i = 0; i < hand.length; i++) {
          var pv = previewCard(hand[i], positions[1], positions[0]);
          var sc;
          if (pv.win) sc = 100000;
          else {
            var gained = pv.myPos - positions[1];
            var pushed = positions[0] - pv.rivalPos;
            sc = pv.myPos - pv.rivalPos * 0.88;
            sc += gained * 0.35 + pushed * 0.45;
            if (pv.boosted) sc += 1.2;
            if (pv.knocked) sc += 2.5;
            if (pv.myPos >= 74) sc += 4;
            if (positions[0] >= 70 && pushed > 0) sc += 5;
            if (positions[0] - pv.rivalPos >= 10) sc += 2;
          }
          if (sc > bestScore) { bestScore = sc; bestIdx = i; }
        }
        var choice = hand[bestIdx];
        state = 'RESOLVING';
        setFeed('CPU is playing ' + cardLabel(choice) + '…');
        playCard(choice);
      }
      function beginTurn() {
        if (ended || ctx.isDead()) return;
        state = 'PLAYING';
        paintInfo(); paintBoard();
        var roomRemote = mode === 'room' && turnIdx !== localIdx;
        var botTurn = mode === 'bot' && turnIdx === 1;
        if (roomRemote) hand = [];
        else drawHand();
        paintHand();
        if (roomRemote) {
          setFeed('Waiting for ' + ((players[1 - localIdx] && players[1 - localIdx].name) || 'rival') + ' to play a card…');
          return;
        }
        if (botTurn) {
          setFeed('CPU is choosing a card…');
          if (botTimer) ctx.cancelLater(botTimer);
          botTimer = ctx.later(botChoose, 800);
          return;
        }
        setFeed(mode === 'local'
          ? ((players[turnIdx] && players[turnIdx].name) || 'Player') + ' · pick a card'
          : 'Your turn · pick a card');
      }
      function finishRelic(winnerIdx) {
        if (ended || resultSent) return;
        ended = true;
        resultSent = true;
        state = 'ENDED';
        if (botTimer) { ctx.cancelLater(botTimer); botTimer = 0; }
        if (clockId) { ctx.cancelEvery(clockId); clockId = 0; }
        var elapsed = Math.max(0, (Date.now() - startTime) / 1000);
        var under30 = elapsed <= 30;
        var winScore = 15 + (under30 ? 10 : 0);
        var iWon = winnerIdx === localIdx;
        var myScore = iWon ? winScore : 0;
        var winner = players[winnerIdx] || { name: 'Winner' };
        ctx.history({
          question: 'Relic Dash (' + (mode === 'bot' ? 'vs CPU' : mode === 'room' ? 'Online duel' : 'Friend duel') + ')',
          yourAnswer: (iWon ? 'Won' : 'Lost') + ' in ' + elapsed.toFixed(1) + 's vs ' + (winner.name || 'Rival'),
          correctAnswer: 'Reach tile 80 first · win 15 pts + 10 speed bonus under 30s',
          correct: iWon, skipped: false
        });
        if (mode === 'local') { try { match = null; player = primaryPlayer || player; } catch (e) {} }
        roundHead(api, 'Race complete');
        var title = iWon
          ? (mode === 'room' ? 'YOU WIN THE RACE!' : mode === 'bot' ? 'YOU BEAT THE CPU!' : (localP.name || 'You') + ' WINS!')
          : (winner.name || 'Rival') + ' WINS!';
        body.innerHTML =
          '<div class="ag-pk-banner">' +
            '<div class="ag-pk-banner-title">' + esc(title) + '</div>' +
            '<div class="ag-pk-banner-sub">' + esc(winner.name || 'Winner') + ' reached tile 80 in ' + elapsed.toFixed(1) + 's' + (under30 ? ' · ⚡ under 30s' : '') + '</div>' +
            '<div class="ag-pk-banner-score">' + myScore + ' / 25</div>' +
            '<div class="ag-pk-banner-sub">Win 15 points · +10 speed bonus under 30 seconds</div>' +
          '</div>';
        if (api.wrap) api.wrap.classList.remove('ag-pk-playing');
        ctx.later(function () { ctx.finish(myScore, 25); }, 900);
      }
      if (mode === 'room') {
        try {
          roomGameAction = function (event) {
            if (ended || ctx.isDead() || !event || event.gameKey !== 'relicdash') return;
            if (turnIdx === localIdx) return;
            if (Number(event.turn) !== turnCount + 1) return;
            playCard(event.card);
          };
        } catch (e) {}
      }
      ctx.items().then(function (list) {
        if (ctx.isDead()) return;
        pool = list;
        startTime = Date.now();
        state = 'PLAYING';
        paintInfo(); paintBoard();
        beginTurn();
        clockId = ctx.every(function () {
          var clock = body.querySelector('#rdClock');
          if (clock) clock.textContent = '⏱ ' + formatClock((Date.now() - startTime) / 1000);
        }, 250);
      });
    }

    /* ─────────────────────────────────────────────────────────────────────
       B. AURA SEAL REFLEX — unique true-seal target, performance.now timer
       ───────────────────────────────────────────────────────────────────── */
    function factoryAuraSeal(ctx, body) {
      var COLORS = ['Red', 'Green', 'Blue', 'Yellow', 'White'];
      var HEX = { Red: '#ff4d6d', Green: '#22ff88', Blue: '#00e5ff', Yellow: '#ffd700', White: '#ffffff' };
      var me = ctx.me(), rival = ctx.rival('Rival');
      var items = [], seals = [], scoreA = 0, scoreB = 0, round = 0;
      var state = 'IDLE', roundStart = 0, lastReact = null, target = 10, roundTimer = 0;
      var pool = [];

      function roundRender() {
        if (ctx.isDead() || state === 'ENDED') return;
        state = 'PLAYING';
        round++;
        api.round = round;
        if (scoreA >= target || scoreB >= target) { endMatch(); return; }
        if (pool.length < 7) { pool = shuffle(items.slice()); }
        var picked = pool.splice(0, 5);
        seals = picked.map(function (it, i) {
          return { item: it, idx: i, aura: COLORS[i] };
        });
        /* Pick a true-seal target (one of the 5 seals). */
        var tIdx = Math.floor(Math.random() * 5);
        var remaining = [0, 1, 2, 3, 4].filter(function (i) { return i !== tIdx; });
        var mode = Math.random() < 0.5 ? 'card' : 'missing';
        var shown = []; // shown aura color index per pictured card
        var pictured = []; // 2 seal indices shown on cards
        var solution = -1;
        if (mode === 'card') {
          var p1 = remaining.splice(Math.floor(Math.random() * remaining.length), 1)[0];
          var p2 = remaining.splice(Math.floor(Math.random() * remaining.length), 1)[0];
          pictured = [p1, p2];
          var wrongChoices = [0, 1, 2, 3, 4].filter(function (i) { return i !== p1 && i !== p2; });
          shown = [p1, wrongChoices[Math.floor(Math.random() * wrongChoices.length)]];
          solution = p1;
        } else {
          /* Missing true-seal: the two pictured relics must NOT show their own
             real aura, and the target is the only missing seal whose real aura
             is absent from the two shown auras. */
          solution = tIdx;
          var rest = [0, 1, 2, 3, 4].filter(function (i) { return i !== solution; });
          var pic = shuffle(rest.slice()).slice(0, 2);
          var notPic = rest.filter(function (i) { return pic.indexOf(i) === -1; });
          pictured = pic;
          var s1 = notPic[0], s2 = notPic[1];
          if (s1 === pic[0]) { var tmp = s1; s1 = s2; s2 = tmp; }
          if (s1 === pic[0] || s2 === pic[1]) {
            s1 = notPic[1]; s2 = notPic[0];
          }
          shown = [s1, s2];
          if (shown[0] === shown[1]) shown = [notPic[0], notPic[1]];
        }
        /* Build the 5 answer buttons */
        var buttons = seals.map(function (s) {
          return '<button type="button" class="ag-pk-aura-btn" data-aura="' + s.idx + '">' +
            ctx.art(s.item, 'ag-pk-aura-art') +
            '<b>' + esc(s.item.name) + '</b><small style="color:' + HEX[s.aura] + '">' + s.aura + '</small></button>';
        }).join('');
        var card1 = seals[pictured[0]], card2 = seals[pictured[1]];
        var tgt = seals[solution];
        body.innerHTML =
          '<div class="ag-pk-aura">' +
            '<div class="ag-pk-hud">' +
              '<span class="ag-pk-hudside">' + agAvaChip(me, 'ag-pk-ava') + '<b>' + esc(me.name) + '</b><i>' + scoreA + '</i></span>' +
              '<em>–</em>' +
              '<span class="ag-pk-hudside is-right"><i>' + scoreB + '</i><b>' + esc(rival.name) + '</b>' + agAvaChip(rival, 'ag-pk-ava') + '</span>' +
            '</div>' +
            '<div class="ag-pk-status" id="auraStatus">' + esc(lastReact == null ? 'First to ' + target + ' points. Tap the true seal!' : 'Last reaction ' + lastReact + ' ms') + '</div>' +
            '<div class="ag-pk-aura-cards">' +
              '<div class="ag-pk-aura-card" style="--aura:' + HEX[COLORS[shown[0]]] + '">' +
                ctx.art(card1.item, 'ag-pk-aura-card-art') +
                '<small>' + esc(card1.item.name) + '</small>' +
                '<b style="color:' + HEX[COLORS[shown[0]]] + '">' + COLORS[shown[0]] + ' aura</b>' +
              '</div>' +
              '<div class="ag-pk-aura-card" style="--aura:' + HEX[COLORS[shown[1]]] + '">' +
                ctx.art(card2.item, 'ag-pk-aura-card-art') +
                '<small>' + esc(card2.item.name) + '</small>' +
                '<b style="color:' + HEX[COLORS[shown[1]]] + '">' + COLORS[shown[1]] + ' aura</b>' +
              '</div>' +
            '</div>' +
            '<div class="ag-pk-aura-actions">' + buttons + '</div>' +
          '</div>';
        ctx.wire(body);
        roundStart = performance.now();
        var statusEl = body.querySelector('#auraStatus');
        Array.prototype.forEach.call(body.querySelectorAll('[data-aura]'), function (btn) {
          btn.onclick = function () {
            if (state !== 'PLAYING' || ctx.isDead()) return;
            state = 'RESOLVING';
            var elapsed = Math.max(0, Math.round(performance.now() - roundStart));
            var pickedIdx = Number(btn.getAttribute('data-aura'));
            var ok = pickedIdx === solution;
            lastReact = elapsed;
            if (ok) scoreA++; else scoreB++;
            Array.prototype.forEach.call(body.querySelectorAll('[data-aura]'), function (b) {
              b.disabled = true;
              if (Number(b.getAttribute('data-aura')) === solution) b.classList.add('is-correct');
              else if (b === btn) b.classList.add('is-wrong');
            });
            var cardEls = body.querySelectorAll('.ag-pk-aura-card');
            Array.prototype.forEach.call(cardEls, function (c) { c.classList.add(ok ? 'is-correct' : 'is-wrong'); });
            if (statusEl) {
              statusEl.textContent = (ok ? '✅ True seal! ' : '❌ Wrong seal — ') + 'Time: ' + elapsed + ' ms' + (ok ? '' : ' · True seal: ' + tgt.item.name);
            }
            if (scoreA >= target || scoreB >= target) {
              state = 'RESOLVING';
              roundTimer = ctx.later(function () { endMatch(); }, 700);
              return;
            }
            roundTimer = ctx.later(function () { roundTimer = 0; roundRender(); }, 650);
          };
        });
      }
      function endMatch() {
        if (state === 'ENDED' || ctx.isDead()) return;
        state = 'ENDED';
        var won = scoreA > scoreB;
        ctx.history({
          question: 'Aura Seal Reflex (first to ' + target + ')',
          yourAnswer: 'You ' + scoreA + ' – ' + scoreB + ' Rival' + (lastReact != null ? ' · last reaction ' + lastReact + ' ms' : ''),
          correctAnswer: 'Tap the relic showing its real aura, or the missing relic whose real aura is absent',
          correct: won, skipped: false
        });
        api.score = Math.max(0, Math.min(target, scoreA));
        roundHead(api, 'Aura Seal Reflex');
        body.innerHTML =
          '<div class="ag-pk-banner">' +
            '<div class="ag-pk-banner-avas">' +
              '<span class="ag-pk-banner-side' + (won ? ' is-win' : '') + '">' + agAvaChip(me, 'ag-pk-ava-lg') + '<b>' + esc(me.name) + '</b></span>' +
              '<em>VS</em>' +
              '<span class="ag-pk-banner-side' + (!won ? ' is-win' : '') + '">' + agAvaChip(rival, 'ag-pk-ava-lg') + '<b>' + esc(rival.name) + '</b></span>' +
            '</div>' +
            '<div class="ag-pk-banner-title">' + (won ? 'SEAL MASTERED!' : 'DEFEAT') + '</div>' +
            '<div class="ag-pk-banner-sub">You ' + scoreA + ' – ' + scoreB + ' Rival</div>' +
            '<div class="ag-pk-banner-score">' + Math.max(0, Math.min(target, scoreA)) + ' / ' + target + '</div>' +
          '</div>';
        ctx.later(function () { ctx.finish(Math.max(0, Math.min(target, scoreA)), target); }, 900);
      }
      ctx.items().then(function (list) {
        if (ctx.isDead()) return;
        items = list;
        pool = shuffle(items.slice());
        roundRender();
      });
    }

    /* ─────────────────────────────────────────────────────────────────────
       C. TWIN ORB RELIC HUNT — 2 boxes x 7, 5 rounds, one common item
       ───────────────────────────────────────────────────────────────────── */
    function factoryTwinOrb(ctx, body) {
      var ROUNDS = 5, PER_BOX = 7;
      var state = 'IDLE', roundIdx = 0, mistakes = 0, roundsCleared = 0;
      var startedAt = 0, clockId = 0, rounds = [], locked = false, done = false;

      function buildRound(items, used) {
        var pool = items.filter(function (it) { return !used[it.id]; });
        if (pool.length < PER_BOX * 2 - 1) { used = {}; pool = items.slice(); }
        function pickOne(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
        var commonPool = pool.slice(0, Math.min(pool.length, 60));
        var common = pickOne(commonPool);
        var rest = pool.filter(function (it) { return it.id !== common.id; });
        for (var i = rest.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var t = rest[i]; rest[i] = rest[j]; rest[j] = t;
        }
        var others = rest.slice(0, (PER_BOX - 1) * 2);
        if (others.length < (PER_BOX - 1) * 2) return null;
        var boxA = [common].concat(others.slice(0, PER_BOX - 1));
        var boxB = [common].concat(others.slice(PER_BOX - 1));
        function sh(arr) {
          for (var k = arr.length - 1; k > 0; k--) {
            var q = Math.floor(Math.random() * (k + 1));
            var tmp = arr[k]; arr[k] = arr[q]; arr[q] = tmp;
          }
          return arr;
        }
        sh(boxA); sh(boxB);
        used[common.id] = 1;
        others.forEach(function (it) { used[it.id] = 1; });
        return { common: common, boxA: boxA, boxB: boxB, wrong: {} };
      }
      function clockText(s) {
        s = Math.max(0, Math.floor(s));
        var m = Math.floor(s / 60);
        s = s % 60;
        return m + ':' + (s < 10 ? '0' : '') + s;
      }
      function feed(msg, tone) {
        var f = body.querySelector('#twinFeed');
        if (!f) return;
        f.textContent = msg;
        f.className = 'ag-pk-feed' + (tone ? ' is-' + tone : '');
      }
      function paintHud() {
        var rEl = body.querySelector('#twinRound');
        if (rEl) rEl.textContent = Math.min(roundIdx + 1, ROUNDS) + ' / ' + ROUNDS;
        var mEl = body.querySelector('#twinMist');
        if (mEl) mEl.textContent = '−' + mistakes;
        var cEl = body.querySelector('#twinClock');
        if (cEl) cEl.textContent = clockText((Date.now() - startedAt) / 1000);
      }
      function tile(item, box, idx) {
        return '<button type="button" class="ag-pk-twin-item" data-twin-box="' + box + '" data-twin-idx="' + idx + '" data-item-id="' + esc(item.id) + '" aria-label="' + esc(item.name + (item.anime ? ' from ' + item.anime : '')) + '">' +
          ctx.art(item, 'ag-pk-twin-art') +
          '<span class="ag-pk-twin-name">' + esc(item.name) + '</span>' +
          '<span class="ag-pk-twin-anime">' + esc(item.anime || '') + '</span>' +
          '</button>';
      }
      function renderRound() {
        var round = rounds[roundIdx];
        if (!round) { finishMatch(); return; }
        var boxA = body.querySelector('#twinBoxA');
        var boxB = body.querySelector('#twinBoxB');
        if (!boxA || !boxB) return;
        boxA.innerHTML = round.boxA.map(function (it, i) { return tile(it, 'A', i); }).join('');
        boxB.innerHTML = round.boxB.map(function (it, i) { return tile(it, 'B', i); }).join('');
        ctx.wire(body);
        Array.prototype.forEach.call(body.querySelectorAll('.ag-pk-twin-item'), function (btn) {
          btn.addEventListener('click', function () {
            if (state !== 'PLAYING' || locked || done || ctx.isDead()) return;
            pick(btn.getAttribute('data-twin-box'), Number(btn.getAttribute('data-twin-idx')));
          });
        });
        state = 'PLAYING';
        locked = false;
        api.round = roundIdx + 1;
        paintHud();
      }
      function pick(box, idx) {
        if (state !== 'PLAYING' || locked || done) return;
        var round = rounds[roundIdx];
        if (!round) return;
        var wkey = box + ':' + idx;
        if (round.wrong[wkey]) return;
        var item = box === 'A' ? round.boxA[idx] : round.boxB[idx];
        if (!item) return;
        if (item.id === round.common.id) {
          state = 'RESOLVING';
          locked = true;
          roundsCleared++;
          Array.prototype.forEach.call(body.querySelectorAll('.ag-pk-twin-item'), function (b) {
            b.disabled = true;
            if (b.getAttribute('data-item-id') === round.common.id) b.classList.add('is-correct');
            else b.classList.add('is-dim');
          });
          feed('✅ Match! ' + round.common.name + ' was hidden in both boxes.', 'ok');
          if (roundIdx >= ROUNDS - 1) {
            done = true;
            state = 'RESOLVING';
            paintHud();
            ctx.later(function () { finishMatch(); }, 900);
          } else {
            roundIdx++;
            api.round = roundIdx + 1;
            paintHud();
            feed('Round ' + (roundIdx + 1) + ' of ' + ROUNDS + '…');
            ctx.later(function () {
              if (ctx.isDead()) return;
              renderRound();
              feed('Pick the common item to clear the round.');
            }, 850);
          }
          return;
        }
        round.wrong[wkey] = 1;
        mistakes++;
        var elTile = body.querySelector('[data-twin-box="' + box + '"][data-twin-idx="' + idx + '"]');
        if (elTile) {
          elTile.classList.add('is-wrong');
          elTile.disabled = true;
          elTile.setAttribute('aria-disabled', 'true');
        }
        paintHud();
        feed('❌ Not the common item — −1 point (mistakes: ' + mistakes + '). Keep looking!', 'bad');
      }
      function finishMatch() {
        if (state === 'ENDED' || ctx.isDead()) return;
        state = 'ENDED';
        done = true;
        if (clockId) { ctx.cancelEvery(clockId); clockId = 0; }
        var elapsed = Math.max(0, (Date.now() - startedAt) / 1000);
        var tier = elapsed <= 30 ? 10 : elapsed <= 45 ? 7 : 5;
        var tierLabel = elapsed <= 30 ? '30s or less' : elapsed <= 45 ? '45s or less' : 'over 45s';
        var finalScore = Math.max(0, tier - mistakes);
        api.score = finalScore;
        api.round = ROUNDS;
        ctx.history({
          question: 'Twin Orb · Common Item (5 rounds)',
          yourAnswer: roundsCleared + '/5 rounds · ' + elapsed.toFixed(1) + 's · ' + mistakes + ' mistake' + (mistakes === 1 ? '' : 's'),
          correctAnswer: 'Base ' + tier + ' pts (' + tierLabel + ') · −1 per wrong pick',
          correct: finalScore >= 7, skipped: false
        });
        roundHead(api, 'Vault cleared');
        body.innerHTML =
          '<div class="ag-pk-banner">' +
            '<div class="ag-pk-banner-title">' + (finalScore >= 7 ? 'VAULT CLEARED!' : 'ROUNDS COMPLETE') + '</div>' +
            '<div class="ag-pk-banner-sub">' + roundsCleared + ' / 5 rounds · ' + elapsed.toFixed(1) + 's · ' + mistakes + ' wrong pick' + (mistakes === 1 ? '' : 's') + '</div>' +
            '<div class="ag-pk-banner-score">' + finalScore + ' / 10</div>' +
            '<div class="ag-pk-banner-sub">30s or less = 10 pts · 45s or less = 7 pts · over 45s = 5 pts · −1 per wrong pick</div>' +
          '</div>';
        ctx.later(function () { ctx.finish(finalScore, 10); }, 1000);
      }
      body.innerHTML = '<div class="ag-pk-loading">Opening the relic vault…</div>';
      ctx.items().then(function (list) {
        if (ctx.isDead()) return;
        rounds = [];
        var used = {};
        for (var r = 0; r < ROUNDS; r++) {
          var rr = buildRound(list, used);
          if (!rr) { rounds = []; break; }
          rounds.push(rr);
        }
        if (rounds.length < ROUNDS) {
          body.innerHTML = '<div class="ag-pk-error">Not enough relics were found to build the vault.</div>';
          return;
        }
        startedAt = Date.now();
        api.round = 1; api.rounds = ROUNDS; api.score = 0;
        body.innerHTML =
          '<div class="ag-pk-twin">' +
            '<div class="ag-pk-twin-head">' +
              '<div class="ag-pk-stat"><small>ROUND</small><b id="twinRound">1 / 5</b></div>' +
              '<div class="ag-pk-stat is-goal"><small>COMMON ITEM</small><b>Find the match</b></div>' +
              '<div class="ag-pk-stat"><small>MISTAKES</small><b id="twinMist">−0</b></div>' +
              '<div class="ag-pk-stat"><small>TIME</small><b id="twinClock">0:00</b></div>' +
            '</div>' +
            '<div class="ag-pk-twin-boxes">' +
              '<section class="ag-pk-twin-box"><header><span>📦</span><b>Box A</b><small>7 items</small></header><div class="ag-pk-twin-grid" id="twinBoxA"></div></section>' +
              '<section class="ag-pk-twin-box"><header><span>🎁</span><b>Box B</b><small>7 items</small></header><div class="ag-pk-twin-grid" id="twinBoxB"></div></section>' +
            '</div>' +
            '<div class="ag-pk-feed" id="twinFeed">Pick the common item to clear the round.</div>' +
          '</div>';
        renderRound();
        clockId = ctx.every(function () {
          var cEl = body.querySelector('#twinClock');
          if (cEl) cEl.textContent = clockText((Date.now() - startedAt) / 1000);
        }, 250);
      });
    }

    /* ─────────────────────────────────────────────────────────────────────
       D. RUNE GRID SHATTER — 9x9 grid, 3x3 rune pieces, drag or tap
       ───────────────────────────────────────────────────────────────────── */
    function factoryRuneGrid(ctx, body) {
      var SIZE = 9, MAX_SCORE = 500;
      var SHAPES = [
        [[0, 0]],
        [[0, 0], [0, 1]],
        [[0, 0], [1, 0]],
        [[0, 0], [0, 1], [0, 2]],
        [[0, 0], [1, 0], [2, 0]],
        [[0, 0], [0, 1], [0, 2], [1, 0]],
        [[0, 0], [1, 0], [1, 1], [1, 2]],
        [[0, 0], [0, 1], [1, 0], [1, 1]],
        [[0, 0], [0, 1], [1, 1], [1, 2]],
        [[0, 1], [1, 0], [1, 1], [1, 2]],
        [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2]],
        [[0, 0], [0, 1], [0, 2], [1, 1], [2, 1]]
      ];
      var grid = [], tray = [], items = [], score = 0, streak = 0, state = 'IDLE';
      var selectedIdx = -1, drag = null, boardEl, ghost = null;
      var tileSize = 0, boardRect = null;

      function emptyGrid() {
        return Array.from({ length: SIZE }, function () { return Array(SIZE).fill(null); });
      }
      function randomShape() { return SHAPES[Math.floor(Math.random() * 4) + 1 + Math.floor(Math.random() * (SHAPES.length - 2))] || SHAPES[0]; }
      function pickTray() {
        tray = [];
        for (var i = 0; i < 3; i++) {
          var s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
          var item = items.length ? items[Math.floor(Math.random() * items.length)] : { name: 'Rune', id: 'rune' };
          var color = ['#00f2fe', '#ffd700', '#ff2d78', '#8a5cff', '#2fe08a'][i];
          tray.push({ id: 'p' + Date.now() + '_' + i, shape: s.map(function (c) { return c.slice(); }), item: item, color: color });
        }
      }
      function cellsOf(piece, r, c) {
        return piece.shape.map(function (o) { return [r + o[0], c + o[1]]; });
      }
      function canPlace(piece, r, c) {
        if (r < 0 || c < 0) return false;
        for (var i = 0; i < piece.shape.length; i++) {
          var rr = r + piece.shape[i][0], cc = c + piece.shape[i][1];
          if (rr < 0 || rr >= SIZE || cc < 0 || cc >= SIZE) return false;
          if (grid[rr][cc]) return false;
        }
        return true;
      }
      function canAnyPieceFit(g, tr) {
        for (var t = 0; t < tr.length; t++) {
          for (var r = 0; r < SIZE; r++) for (var c = 0; c < SIZE; c++) {
            var ok = true;
            for (var i = 0; i < tr[t].shape.length; i++) {
              var rr = r + tr[t].shape[i][0], cc = c + tr[t].shape[i][1];
              if (rr < 0 || rr >= SIZE || cc < 0 || cc >= SIZE || g[rr][cc]) { ok = false; break; }
            }
            if (ok) return true;
          }
        }
        return false;
      }
      function fullLines() {
        var rows = [], cols = [], boxes = [];
        for (var r = 0; r < SIZE; r++) {
          if (grid[r].every(Boolean)) rows.push(r);
        }
        for (var c = 0; c < SIZE; c++) {
          var full = true;
          for (var r2 = 0; r2 < SIZE; r2++) if (!grid[r2][c]) { full = false; break; }
          if (full) cols.push(c);
        }
        for (var br = 0; br < 3; br++) for (var bc = 0; bc < 3; bc++) {
          var fullB = true;
          for (var x = 0; x < 3; x++) for (var y = 0; y < 3; y++) if (!grid[br * 3 + x][bc * 3 + y]) fullB = false;
          if (fullB) boxes.push([br, bc]);
        }
        return { rows: rows, cols: cols, boxes: boxes };
      }
      function clearLines() {
        var f = fullLines();
        var lines = f.rows.length + f.cols.length + f.boxes.length;
        if (!lines) { streak = 0; return 0; }
        var marked = {};
        f.rows.forEach(function (r) { for (var c = 0; c < SIZE; c++) marked[r + ':' + c] = 1; });
        f.cols.forEach(function (c) { for (var r = 0; r < SIZE; r++) marked[r + ':' + c] = 1; });
        f.boxes.forEach(function (b) {
          for (var x = 0; x < 3; x++) for (var y = 0; y < 3; y++) marked[(b[0] * 3 + x) + ':' + (b[1] * 3 + y)] = 1;
        });
        Array.prototype.forEach.call(body.querySelectorAll('.ag-pk-rune-cell'), function (cell) {
          var r = Number(cell.getAttribute('data-r')), c = Number(cell.getAttribute('data-c'));
          if (marked[r + ':' + c]) cell.classList.add('is-clearing');
        });
        Object.keys(marked).forEach(function (k) {
          var parts = k.split(':');
          grid[Number(parts[0])][Number(parts[1])] = null;
        });
        streak++;
        var mult = 1 + (lines - 1) + Math.min(3, streak - 1);
        return lines * 10 * mult;
      }
      function renderBoard() {
        if (!boardEl) return;
        var cells = [];
        for (var r = 0; r < SIZE; r++) for (var c = 0; c < SIZE; c++) {
          var cell = grid[r][c];
          cells.push('<button type="button" class="ag-pk-rune-cell' + (cell ? ' is-filled' : '') + (cell && cell.item ? '' : '') + '" data-r="' + r + '" data-c="' + c + '" aria-label="Rune cell ' + (r + 1) + ',' + (c + 1) + '">' +
            (cell ? ctx.art(cell.item, 'ag-pk-rune-img') : '') + '</button>');
        }
        boardEl.innerHTML = cells.join('');
        ctx.wire(boardEl);
      }
      function renderTray() {
        var trayEl = body.querySelector('#runeTray');
        if (!trayEl) return;
        trayEl.innerHTML = tray.map(function (p, i) {
          var maxR = 0, maxC = 0;
          p.shape.forEach(function (o) { maxR = Math.max(maxR, o[0]); maxC = Math.max(maxC, o[1]); });
          var cells = '';
          for (var r = 0; r <= maxR; r++) for (var c = 0; c <= maxC; c++) {
            var has = p.shape.some(function (o) { return o[0] === r && o[1] === c; });
            cells += '<i style="' + (has ? 'background:' + p.color + ';opacity:.9' : 'background:transparent') + '"></i>';
          }
          return '<button type="button" class="ag-pk-rune-piece' + (selectedIdx === i ? ' is-selected' : '') + '" data-piece="' + i + '" style="--cols:' + (maxC + 1) + ';--rows:' + (maxR + 1) + '">' +
            '<span class="ag-pk-rune-shape">' + cells + '</span>' +
            '<small>' + esc(p.item.name || 'Rune') + '</small></button>';
        }).join('');
        ctx.wire(trayEl);
        Array.prototype.forEach.call(trayEl.querySelectorAll('[data-piece]'), function (btn) {
          var idx = Number(btn.getAttribute('data-piece'));
          btn.addEventListener('pointerdown', function (e) {
            if (state !== 'PLAYING') return;
            e.preventDefault();
            startDrag(idx, e);
          });
        });
      }
      function renderHud() {
        var shown = toTenScale('runegrid', score, MAX_SCORE).score;
        var s = body.querySelector('#runeScore');
        if (s) s.textContent = String(shown);
        var st = body.querySelector('#runeStatus');
        if (st) st.textContent = 'Score ' + shown + ' · Streak ' + streak + ' · Place all 3 rune pieces';
      }
      function measure() {
        if (!boardEl) return;
        boardRect = boardEl.getBoundingClientRect();
        var gap = 2;
        tileSize = (boardRect.width - gap * (SIZE - 1)) / SIZE;
      }
      function cellFromPoint(x, y) {
        if (!boardEl) return null;
        boardRect = boardEl.getBoundingClientRect();
        if (!boardRect.width) return null;
        var gap = 2;
        var size = (boardRect.width - gap * (SIZE - 1)) / SIZE;
        if (x < boardRect.left || y < boardRect.top || x > boardRect.right || y > boardRect.bottom) return null;
        var c = Math.floor((x - boardRect.left) / (size + gap));
        var r = Math.floor((y - boardRect.top) / (size + gap));
        return { r: Math.max(0, Math.min(SIZE - 1, r)), c: Math.max(0, Math.min(SIZE - 1, c)) };
      }
      function highlight(r, c, valid) {
        Array.prototype.forEach.call(body.querySelectorAll('.ag-pk-rune-cell.is-preview,.ag-pk-rune-cell.is-bad'), function (el) {
          el.classList.remove('is-preview', 'is-bad');
        });
        if (r == null || c == null || selectedIdx < 0 || !tray[selectedIdx]) return;
        cellsOf(tray[selectedIdx], r, c).forEach(function (rc) {
          var cell = body.querySelector('.ag-pk-rune-cell[data-r="' + rc[0] + '"][data-c="' + rc[1] + '"]');
          if (cell) cell.classList.add(valid ? 'is-preview' : 'is-bad');
        });
      }
      var activeDragCleanup = null;
      ctx.onDestroy(function () { if (activeDragCleanup) activeDragCleanup(); });
      function startDrag(idx, e) {
        if (state !== 'PLAYING' || !tray[idx]) return;
        var startX = e.clientX, startY = e.clientY, moved = false, pid = e.pointerId;
        var piece = tray[idx];
        function teardown() {
          document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', up);
          document.removeEventListener('pointercancel', up);
          if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
          ghost = null;
          activeDragCleanup = null;
        }
        function move(ev) {
          if (ev.pointerId !== pid) return;
          if (!moved && (ev.clientX - startX) * (ev.clientX - startX) + (ev.clientY - startY) * (ev.clientY - startY) > 36) {
            moved = true;
            selectedIdx = idx;
            ghost = el('span', 'ag-pk-rune-ghost');
            ghost.innerHTML = '<b style="background:' + piece.color + '"></b>';
            document.body.appendChild(ghost);
            renderTray();
          }
          if (!moved) return;
          ghost.style.left = ev.clientX + 'px';
          ghost.style.top = ev.clientY + 'px';
          var cell = cellFromPoint(ev.clientX, ev.clientY);
          if (cell) {
            var r = Math.max(0, Math.min(SIZE - 1, cell.r)), c = Math.max(0, Math.min(SIZE - 1, cell.c));
            highlight(r, c, canPlace(piece, r, c));
          } else highlight(null, null, false);
        }
        function up(ev) {
          if (ev.pointerId != null && ev.pointerId !== pid) return;
          var px = ev.clientX, py = ev.clientY;
          if (activeDragCleanup) activeDragCleanup();
          highlight(null, null, false);
          if (!moved) {
            selectedIdx = selectedIdx === idx ? -1 : idx;
            renderTray();
            if (selectedIdx >= 0) setStatus('Piece selected — tap a grid cell to place it.');
            return;
          }
          var cell = cellFromPoint(px, py);
          if (cell) tryPlace(idx, cell.r, cell.c);
        }
        activeDragCleanup = teardown;
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', up);
      }
      function setStatus(msg) {
        var st = body.querySelector('#runeStatus');
        if (st) st.textContent = msg;
      }
      function tryPlace(idx, r, c) {
        if (state !== 'PLAYING' || !tray[idx]) return;
        if (!canPlace(tray[idx], r, c)) { setStatus('No room for that rune there.'); return; }
        state = 'RESOLVING';
        var piece = tray[idx];
        cellsOf(piece, r, c).forEach(function (rc) { grid[rc[0]][rc[1]] = { item: piece.item, color: piece.color }; });
        tray.splice(idx, 1);
        selectedIdx = -1;
        if (!tray.length) { pickTray(); }
        state = 'RESOLVING';
        renderBoard();
        var gained = 0;
        var f = fullLines();
        var lines = f.rows.length + f.cols.length + f.boxes.length;
        if (lines) {
          gained = clearLines();
          score = Math.min(MAX_SCORE, score + gained);
          renderHud();
          setStatus('Cleared ' + lines + ' line' + (lines === 1 ? '' : 's') + ' · +' + gained + ' pts' + (streak > 1 ? ' · streak ×' + streak : ''));
          ctx.later(function () {
            if (ctx.isDead()) return;
            renderBoard(); renderTray(); renderHud();
            ctx.later(function () {
              if (ctx.isDead()) return;
              state = 'PLAYING';
              checkEnd();
            }, 120);
          }, 240);
        } else {
          streak = 0;
          renderTray(); renderHud();
          setStatus('Placed. Clear a full row, column or 3×3 box.');
          ctx.later(function () {
            if (ctx.isDead()) return;
            state = 'PLAYING';
            checkEnd();
          }, 60);
        }
      }
      function checkEnd() {
        if (state !== 'PLAYING') return;
        if (!canAnyPieceFit(grid, tray)) {
          state = 'ENDED';
          finishRune();
        }
      }
      function finishRune() {
        ctx.history({
          question: 'Rune Grid Shatter',
          yourAnswer: 'Score ' + score + ' · best streak ' + streak,
          correctAnswer: 'Clear rows, columns and 3×3 regions until no piece fits',
          correct: score >= 150, skipped: false
        });
        body.innerHTML =
          '<div class="ag-pk-banner">' +
            '<div class="ag-pk-banner-title">NO MOVES LEFT</div>' +
            '<div class="ag-pk-banner-sub">No remaining rune piece fits the 9×9 board.</div>' +
            '<div class="ag-pk-banner-score">' + toTenScale('runegrid', score, MAX_SCORE).score + ' / 10</div>' +
          '</div>';
        ctx.later(function () { ctx.finish(score, MAX_SCORE); }, 900);
      }
      function tapCell(r, c) {
        if (state !== 'PLAYING') return;
        if (selectedIdx < 0) { setStatus('Pick a rune piece first, or drag it onto the grid.'); return; }
        tryPlace(selectedIdx, r, c);
      }
      body.innerHTML = '<div class="ag-pk-loading">Loading rune relics…</div>';
      ctx.items().then(function (list) {
        if (ctx.isDead()) return;
        items = list;
        grid = emptyGrid();
        pickTray();
        api.round = 1; api.rounds = 1; api.score = 0;
        body.innerHTML =
          '<div class="ag-pk-rune">' +
            '<div class="ag-pk-bar"><span id="runeScore">0</span><span id="runeStatus">Drag or tap a rune piece onto the grid.</span></div>' +
            '<div class="ag-pk-rune-board" id="runeBoard"></div>' +
            '<div class="ag-pk-rune-tray" id="runeTray"></div>' +
          '</div>';
        boardEl = body.querySelector('#runeBoard');
        boardEl.addEventListener('click', function (e) {
          var cell = e.target && e.target.closest ? e.target.closest('[data-r]') : null;
          if (!cell || !boardEl.contains(cell)) return;
          tapCell(Number(cell.getAttribute('data-r')), Number(cell.getAttribute('data-c')));
        });
        boardEl.addEventListener('pointermove', function (e) {
          if (state !== 'PLAYING' || selectedIdx < 0 || !tray[selectedIdx]) return;
          if (e.pointerType === 'touch') return;
          var cell = cellFromPoint(e.clientX, e.clientY);
          if (cell) highlight(cell.r, cell.c, canPlace(tray[selectedIdx], cell.r, cell.c));
        });
        boardEl.addEventListener('pointerleave', function () { highlight(null, null, false); });
        renderBoard(); renderTray(); renderHud();
        state = 'PLAYING';
        api.state = state;
        ctx.on(window, 'resize', function () { measure(); });
      });
    }

    /* ─────────────────────────────────────────────────────────────────────
       E. TENFOLD PAIR SEAL — equal pairs or pairs that sum to 10
       ───────────────────────────────────────────────────────────────────── */
    function factoryTenfold(ctx, body) {
      var COLS = 6, MAX_SCORE = 500;
      var board = [], rows = 5, charges = 5, score = 0, selected = -1;
      var state = 'IDLE', hintPair = null, hintTimer = 0;

      function newNumbers(count) {
        var out = [];
        for (var i = 0; i < count; i++) out.push(1 + Math.floor(Math.random() * 9));
        return out;
      }
      function shuffleArr(a) {
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
      }
      /* Adjacency (identical for validator and hint):
         right / left in the same row, wrap from the last tile of a row to the
         first tile of the next row, straight down, and both diagonals. */
      function adjacent(a, b) {
        if (a === b) return false;
        var lo = Math.min(a, b), hi = Math.max(a, b);
        var r = Math.floor(lo / COLS), c = lo % COLS;
        if (hi === lo + 1) return true;                 /* right, or wrap to next row start */
        if (hi === lo + COLS) return true;              /* straight down */
        if (hi === lo + COLS + 1) return c < COLS - 1;  /* down-right */
        if (hi === lo + COLS - 1) return c > 0;         /* down-left */
        return false;
      }
      function matches(a, b) {
        if (a === b) return false;
        var va = board[a], vb = board[b];
        if (!va || !vb) return false;
        return (va === vb || va + vb === 10) && adjacent(a, b);
      }
      function findPair() {
        for (var i = 0; i < board.length; i++) {
          if (!board[i]) continue;
          for (var j = i + 1; j < board.length; j++) {
            if (matches(i, j)) return [i, j];
          }
        }
        return null;
      }
      function render() {
        var root = body.querySelector('.ag-pk-ten');
        if (!root) return;
        root.style.setProperty('--rows', String(rows));
        var cells = '';
        for (var i = 0; i < rows * COLS; i++) {
          var v = board[i];
          var cls = 'ag-pk-ten-cell' + (selected === i ? ' is-selected' : '') +
            (hintPair && (hintPair[0] === i || hintPair[1] === i) ? ' is-hint' : '');
          cells += v
            ? '<button type="button" class="' + cls + '" data-ten="' + i + '">' + v + '</button>'
            : '<span class="ag-pk-ten-cell is-empty" aria-hidden="true"></span>';
        }
        var grid = body.querySelector('#tenBoard');
        if (grid) grid.innerHTML = cells;
        var st = body.querySelector('.ag-pk-status');
        if (st) st.textContent = 'Score ' + toTenScale('tenfold', score, MAX_SCORE).score + ' · Add Numbers ' + charges + '/5' + (hintPair ? ' · Hint: two glowing tiles match' : '');
        var addBtn = body.querySelector('#tenAdd');
        if (addBtn) {
          addBtn.disabled = charges <= 0;
          addBtn.textContent = '+ Add Row (' + charges + ')';
        }
        var hintBtn = body.querySelector('#tenHint');
        if (hintBtn) hintBtn.disabled = !findPair();
        Array.prototype.forEach.call(body.querySelectorAll('[data-ten]'), function (btn) {
          btn.onclick = function () {
            if (state !== 'PLAYING') return;
            var idx = Number(btn.getAttribute('data-ten'));
            tapTile(idx);
          };
        });
      }
      function clearHint() {
        hintPair = null;
        if (hintTimer) { ctx.cancelLater(hintTimer); hintTimer = 0; }
      }
      function afterChange() {
        if (ctx.isDead()) return;
        if (!board.some(Boolean)) { endGame(true); return; }
        var pair = findPair();
        if (!pair && charges <= 0) { endGame(false); return; }
        render();
        if (!pair && charges > 0) {
          var st = body.querySelector('.ag-pk-status');
          if (st) st.textContent = 'No pairs left — use + Add Row (' + charges + ' left).';
        }
      }
      function tapTile(idx) {
        if (state !== 'PLAYING' || !board[idx]) return;
        if (hintPair) clearHint();
        if (selected === idx) { selected = -1; render(); return; }
        if (selected < 0) { selected = idx; render(); return; }
        var first = selected;
        selected = -1;
        if (matches(first, idx)) {
          board[first] = 0;
          board[idx] = 0;
          score = Math.min(MAX_SCORE, score + 10);
          state = 'RESOLVING';
          render();
          var pairCls = '.ag-pk-ten-cell[data-ten="' + first + '"], .ag-pk-ten-cell[data-ten="' + idx + '"]';
          Array.prototype.forEach.call(body.querySelectorAll(pairCls), function (b) { b.classList.add('is-matched'); });
          ctx.later(function () {
            if (ctx.isDead()) return;
            state = 'PLAYING';
            afterChange();
          }, 180);
        } else {
          render();
        }
      }
      function addRow() {
        if (state !== 'PLAYING' || charges <= 0) return;
        clearHint();
        charges--;
        selected = -1;
        var added = newNumbers(COLS);
        board = board.concat(added);
        rows = Math.ceil(board.length / COLS);
        render();
        afterChange();
      }
      function hint() {
        if (state !== 'PLAYING') return;
        var pair = findPair();
        if (!pair) return;
        clearHint();
        hintPair = pair;
        render();
        hintTimer = ctx.later(function () { hintTimer = 0; hintPair = null; if (state === 'PLAYING') render(); }, 2200);
      }
      function endGame(cleared) {
        if (state === 'ENDED' || ctx.isDead()) return;
        state = 'ENDED';
        clearHint();
        var remaining = board.filter(Boolean).length;
        ctx.history({
          question: 'Tenfold Pair Seal',
          yourAnswer: (cleared ? 'Board cleared' : 'No moves left') + ' · Score ' + score + ' · ' + remaining + ' tiles left',
          correctAnswer: 'Match equal numbers or pairs that sum to 10 next to each other',
          correct: cleared || score >= 150, skipped: false
        });
        api.score = Math.max(0, Math.min(MAX_SCORE, score));
        body.innerHTML =
          '<div class="ag-pk-banner">' +
            '<div class="ag-pk-banner-title">' + (cleared ? 'BOARD CLEARED!' : 'NO PAIRS LEFT') + '</div>' +
            '<div class="ag-pk-banner-sub">' + (cleared ? 'Every seal has been matched.' : remaining + ' tiles remain and no Add Row charge is left.') + '</div>' +
            '<div class="ag-pk-banner-score">' + toTenScale('tenfold', api.score, MAX_SCORE).score + ' / 10</div>' +
          '</div>';
        ctx.later(function () { ctx.finish(api.score, MAX_SCORE); }, 900);
      }
      /* Build a friendly opening board: 15 pairs (equal or sum 10), shuffled. */
      function makeBoard() {
        var vals = [];
        for (var i = 0; i < 15; i++) {
          var v = 1 + Math.floor(Math.random() * 9);
          vals.push(v);
          if (Math.random() < 0.5) vals.push(v);
          else vals.push(10 - v);
        }
        /* guarantee no zero values */
        vals = vals.map(function (x) { return Math.max(1, Math.min(9, x)); });
        return shuffleArr(vals);
      }
      body.innerHTML =
        '<div class="ag-pk-ten" style="--rows:5">' +
          '<div class="ag-pk-status">Score 0 · Add Numbers 5/5</div>' +
          '<div class="ag-pk-ten-board" id="tenBoard"></div>' +
          '<div class="ag-pk-actions">' +
            '<button type="button" class="ag-pk-ctl" id="tenAdd">+ Add Row (5)</button>' +
            '<button type="button" class="ag-pk-ctl" id="tenHint">💡 Hint</button>' +
          '</div>' +
        '</div>';
      board = makeBoard();
      rows = 5;
      api.round = 1; api.rounds = 1; api.score = 0;
      state = 'PLAYING';
      render();
      body.querySelector('#tenAdd').onclick = addRow;
      body.querySelector('#tenHint').onclick = hint;
    }

    /* ─────────────────────────────────────────────────────────────────────
       F. FATE DICE: COMBO SCROLL — 5 dice, 2 rerolls per turn, 13 categories
       ───────────────────────────────────────────────────────────────────── */
    function factoryFateDice(ctx, body) {
      var MAX_SCORE = 450;
      var COMBOS = [
        { n: '1s', g: 'u', e: 'Total of every die showing 1.', v: function (d) { return d.filter(function (n) { return n === 1; }).length; } },
        { n: '2s', g: 'u', e: 'Total of every die showing 2.', v: function (d) { return d.filter(function (n) { return n === 2; }).length * 2; } },
        { n: '3s', g: 'u', e: 'Total of every die showing 3.', v: function (d) { return d.filter(function (n) { return n === 3; }).length * 3; } },
        { n: '4s', g: 'u', e: 'Total of every die showing 4.', v: function (d) { return d.filter(function (n) { return n === 4; }).length * 4; } },
        { n: '5s', g: 'u', e: 'Total of every die showing 5.', v: function (d) { return d.filter(function (n) { return n === 5; }).length * 5; } },
        { n: '6s', g: 'u', e: 'Total of every die showing 6.', v: function (d) { return d.filter(function (n) { return n === 6; }).length * 6; } },
        { n: '3x', g: 'l', e: 'Three of a kind — score all dice when any value shows 3+ times.', v: function (d) { var c = counts(d); return Object.keys(c).some(function (k) { return c[k] >= 3; }) ? sum(d) : 0; } },
        { n: '4x', g: 'l', e: 'Four of a kind — score all dice when any value shows 4+ times.', v: function (d) { var c = counts(d); return Object.keys(c).some(function (k) { return c[k] >= 4; }) ? sum(d) : 0; } },
        { n: 'House', g: 'l', e: 'Full house (three of one value and two of another) scores 25.', v: function (d) { var v = Object.keys(counts(d)).map(function (k) { return counts(d)[k]; }); return v.indexOf(2) >= 0 && v.indexOf(3) >= 0 ? 25 : 0; } },
        { n: 'Small', g: 'l', e: 'Four consecutive values in order scores 30.', v: function (d) { var s = Object.keys(counts(d)).map(Number).sort().join(','); return /(^|,)1,2,3,4(,|$)/.test(s) || /(^|,)2,3,4,5(,|$)/.test(s) || /(^|,)3,4,5,6(,|$)/.test(s) ? 30 : 0; } },
        { n: 'Large', g: 'l', e: 'Five consecutive values in order scores 40.', v: function (d) { var k = Object.keys(counts(d)).map(Number).sort().join(','); return k === '1,2,3,4,5' || k === '2,3,4,5,6' ? 40 : 0; } },
        { n: 'Yazy', g: 'l', e: 'All five dice the same scores 50.', v: function (d) { return d.every(function (n) { return n === d[0]; }) ? 50 : 0; } },
        { n: 'Chance', g: 'l', e: 'Score the total of all five dice, no conditions.', v: function (d) { return sum(d); } }
      ];
      function sum(d) { return d.reduce(function (a, b) { return a + b; }, 0); }
      function counts(d) { var c = {}; d.forEach(function (n) { c[n] = (c[n] || 0) + 1; }); return c; }
      var dice = [1, 1, 1, 1, 1], held = [false, false, false, false, false];
      var rerollsLeft = 2, upper = 0, lower = 0, selectedCombo = null, used = {};
      var state = 'IDLE', rolling = false, turnNo = 0, items = [];
      function grandTotal() { return upper + lower + (upper >= 63 ? 35 : 0); }
      function hasRolls() { return rerollsLeft > 0; }
      function render() {
        var root = body.querySelector('.ag-pk-dice');
        if (!root) return;
        var sheet = function (group) {
          return '<div class="ag-pk-dice-group"><b>' + (group === 'u' ? '1–6 · upper bonus 63+ → +35' : 'Combos') + '</b><div class="ag-pk-dice-sheet">' +
            COMBOS.map(function (combo, i) {
              if (combo.g !== group) return '';
              var val = used[i] ? '—' : combo.v(dice);
              return '<button type="button" class="ag-pk-combo' + (selectedCombo === i ? ' is-selected' : '') + '" data-combo="' + i + '"' + (used[i] || rolling ? ' disabled' : '') + ' title="' + esc(combo.e) + '">' +
                '<b>' + esc(combo.n) + '</b><span>' + val + '</span></button>';
            }).join('') + '</div></div>';
        };
        var diceHtml = dice.map(function (n, i) {
          return '<button type="button" class="ag-pk-die' + (held[i] ? ' is-held' : '') + (rolling && !held[i] ? ' is-rolling' : '') + '" data-die="' + i + '"' + (rolling ? ' disabled' : '') + ' aria-label="Die ' + (i + 1) + ': ' + n + (held[i] ? ' held' : '') + '">' +
            ctx.art(items[(i + turnNo) % Math.max(1, items.length)] || null, 'ag-pk-die-art') +
            '<b>' + (rolling && !held[i] ? '?' : n) + '</b>' +
            '<small>' + (held[i] ? 'HELD' : 'tap to hold') + '</small></button>';
        }).join('');
        root.innerHTML =
          '<div class="ag-pk-status">Total ' + grandTotal() + ' · Upper ' + upper + '/63 · Rerolls left ' + rerollsLeft + '</div>' +
          '<div class="ag-pk-dice-row">' + diceHtml + '</div>' +
          '<div class="ag-pk-actions">' +
            '<button type="button" class="ag-pk-ctl is-go" id="agRollDice"' + (rolling || !hasRolls() ? ' disabled' : '') + '>' + (rolling ? 'Rolling…' : '🎲 Reroll (' + rerollsLeft + ')') + '</button>' +
            '<button type="button" class="ag-pk-ctl is-save" id="agPlayCombo"' + (selectedCombo == null || rolling || state !== 'PLAYING' ? ' disabled' : '') + '>✅ Score ' + (selectedCombo == null ? '' : esc(COMBOS[selectedCombo].n)) + '</button>' +
          '</div>' +
          (selectedCombo == null ? '' : '<div class="ag-pk-explain">' + esc(COMBOS[selectedCombo].e) + '</div>') +
          '<div class="ag-pk-dice-sheets">' + sheet('u') + sheet('l') + '</div>';
        ctx.wire(root);
        Array.prototype.forEach.call(root.querySelectorAll('[data-die]'), function (btn) {
          btn.onclick = function () {
            if (state !== 'PLAYING' || rolling) return;
            var i = Number(btn.getAttribute('data-die'));
            held[i] = !held[i];
            render();
          };
        });
        var rollBtn = root.querySelector('#agRollDice');
        if (rollBtn) rollBtn.onclick = doRoll;
        Array.prototype.forEach.call(root.querySelectorAll('[data-combo]'), function (btn) {
          btn.onclick = function () {
            if (state !== 'PLAYING' || rolling) return;
            var i = Number(btn.getAttribute('data-combo'));
            if (used[i]) return;
            selectedCombo = i;
            render();
          };
        });
        var playBtn = root.querySelector('#agPlayCombo');
        if (playBtn) playBtn.onclick = playCombo;
      }
      function doRoll() {
        if (state !== 'PLAYING' || rolling || !hasRolls()) return;
        rolling = true;
        state = 'RESOLVING';
        rerollsLeft--;
        render();
        ctx.later(function () {
          if (ctx.isDead()) return;
          dice = dice.map(function (n, i) { return held[i] ? n : 1 + Math.floor(Math.random() * 6); });
          rolling = false;
          state = 'PLAYING';
          render();
        }, 320);
      }
      function newTurn(autoRoll) {
        dice = [1, 1, 1, 1, 1];
        held = [false, false, false, false, false];
        rerollsLeft = 2;
        selectedCombo = null;
        turnNo++;
        state = 'PLAYING';
        if (autoRoll) {
          rolling = true;
          state = 'RESOLVING';
          render();
          ctx.later(function () {
            if (ctx.isDead()) return;
            dice = dice.map(function () { return 1 + Math.floor(Math.random() * 6); });
            rolling = false;
            state = 'PLAYING';
            render();
          }, 360);
        } else render();
      }
      function playCombo() {
        if (state !== 'PLAYING' || rolling || selectedCombo == null || used[selectedCombo]) return;
        var combo = COMBOS[selectedCombo];
        var value = combo.v(dice);
        if (combo.g === 'u') upper += value; else lower += value;
        used[selectedCombo] = true;
        selectedCombo = null;
        state = 'RESOLVING';
        if (Object.keys(used).length >= COMBOS.length) {
          endGame();
          return;
        }
        newTurn(true);
      }
      function endGame() {
        if (state === 'ENDED' || ctx.isDead()) return;
        state = 'ENDED';
        var total = grandTotal();
        api.score = Math.max(0, Math.min(MAX_SCORE, total));
        ctx.history({
          question: 'Fate Dice: Combo Scroll',
          yourAnswer: 'Total ' + total + ' · Upper ' + upper + ' · Lower ' + lower,
          correctAnswer: 'Fill all 13 categories · upper bonus +35 at 63+',
          correct: total >= 200, skipped: false
        });
        body.innerHTML =
          '<div class="ag-pk-banner">' +
            '<div class="ag-pk-banner-title">SCROLL COMPLETE</div>' +
            '<div class="ag-pk-banner-sub">Upper ' + upper + (upper >= 63 ? ' (+35 bonus)' : '') + ' · Lower ' + lower + '</div>' +
            '<div class="ag-pk-banner-score">' + toTenScale('fatedice', api.score, MAX_SCORE).score + ' / 10</div>' +
          '</div>';
        ctx.later(function () { ctx.finish(api.score, MAX_SCORE); }, 950);
      }
      body.innerHTML = '<div class="ag-pk-dice"></div>';
      api.round = 1; api.rounds = 1; api.score = 0;
      ctx.items().then(function (list) {
        if (ctx.isDead()) return;
        items = list;
        newTurn(true);
      });
    }

    /* ─────────────────────────────────────────────────────────────────────
       G. STAMPEDE SURGE: BEAST & BLADE — 3-lane runner, dt-clamped loop
       ───────────────────────────────────────────────────────────────────── */
    function factoryStampede(ctx, body) {
      var LANES = 3;
      var state = 'IDLE', rafRunning = false, lastTs = 0;
      var W = 360, H = 420, dpr = 1;
      var player = { lane: 1, x: 0, jumpStart: -1, jumpDur: 430, invulnUntil: 0 };
      var buffer = null; /* { act: 'jump'|'left'|'right', at: ms } */
      var hazards = [], pickups = [];
      var elapsed = 0, nextSpawn = 0.7, nextPickup = 2.4, spawnGap = 0.95;
      var lives = 3, score = 0, distance = 0, speed = 170;
      var images = [], rival = ctx.rival('Rival'), me = ctx.me();
      var canvas, g2d, ended = false, avatarImg = null;

      function laneY(lane) { return H * 0.44 + lane * H * 0.17; }
      function playerHitbox() {
        var jumpH = player.jumpStart >= 0 ? Math.sin(Math.PI * Math.min(1, (performance.now() - player.jumpStart) / player.jumpDur)) * H * 0.17 : 0;
        var y = laneY(player.lane) - 26 - jumpH;
        return { x: player.x - 17, y: y, w: 34, h: 46, jumpH: jumpH };
      }
      function drawImageOrFallback(img, x, y, size, initial, color) {
        if (img && img.complete && img.naturalWidth > 0) {
          try { g2d.drawImage(img, x, y, size, size); return; } catch (e) {}
        }
        g2d.fillStyle = color || '#12324a';
        g2d.beginPath();
        g2d.arc(x + size / 2, y + size / 2, size / 2 - 2, 0, Math.PI * 2);
        g2d.fill();
        g2d.fillStyle = '#e9faff';
        g2d.font = '700 ' + Math.round(size * 0.42) + 'px Exo 2, sans-serif';
        g2d.textAlign = 'center';
        g2d.textBaseline = 'middle';
        g2d.fillText(String(initial || '?').charAt(0).toUpperCase(), x + size / 2, y + size / 2 + 1);
      }
      function resize() {
        if (!canvas) return;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        W = Math.max(240, canvas.clientWidth || 360);
        H = Math.max(200, canvas.clientHeight || 420);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        g2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        player.x = W * 0.22;
      }
      function setHudStatus(msg) {
        var elHud = body.querySelector('#stampStatus');
        if (elHud) elHud.textContent = msg;
        var sc = body.querySelector('#stampScore');
        if (sc) sc.textContent = String(toTenScale('stampede', score, 1000).score);
        var lv = body.querySelector('#stampLives');
        if (lv) lv.textContent = '❤'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives));
      }
      function tryAction(act, now) {
        if (state !== 'PLAYING' || ended) return false;
        if (now < player.invulnUntil) return false;
        if (act === 'jump') {
          if (player.jumpStart >= 0) { buffer = { act: act, at: now }; return false; }
          player.jumpStart = now;
          return true;
        }
        if (act === 'left' || act === 'right') {
          var next = Math.max(0, Math.min(LANES - 1, player.lane + (act === 'left' ? -1 : 1)));
          if (next === player.lane) return false;
          player.lane = next;
          return true;
        }
        return false;
      }
      function spawnHazard() {
        var r = Math.random();
        var lane = Math.floor(Math.random() * LANES);
        if (r < 0.45) {
          hazards.push({ type: 'beast', lane: lane, x: W + 60, w: 50, h: 34, v: 0.92 });
        } else if (r < 0.8) {
          hazards.push({ type: 'shuri', lane: lane, x: W + 40, w: 30, h: 20, v: 1.18 });
        } else {
          hazards.push({ type: 'eagle', lane: player.lane, x: W + 70, w: 44, h: 34, v: 1.08, t: 0 });
        }
      }
      function spawnPickup() {
        if (!images.length) return;
        var item = images[Math.floor(Math.random() * images.length)];
        pickups.push({ lane: Math.floor(Math.random() * LANES), x: W + 40, item: item, w: 32, h: 32 });
      }
      function hitPlayer(hz) {
        var now = performance.now();
        if (now < player.invulnUntil) return;
        var pb = playerHitbox();
        var lane = hz.lane;
        var px = player.x;
        if (Math.abs(hz.x - px) > (pb.w + hz.w) / 2 * 0.82) return;
        if (hz.type === 'eagle') {
          if (player.lane === lane) applyHit();
          return;
        }
        /* ground hazards: a jump clears them */
        if (player.lane === lane && pb.jumpH < 34) applyHit();
      }
      function applyHit() {
        lives--;
        player.invulnUntil = performance.now() + 1100;
        player.jumpStart = -1;
        buffer = null;
        setHudStatus('Hit! ' + (lives > 0 ? lives + ' heart' + (lives === 1 ? '' : 's') + ' left.' : 'Run over.'));
        if (lives <= 0) endRun();
      }
      function update(dt) {
        var now = performance.now();
        elapsed += dt;
        speed = Math.min(540, 170 + elapsed * 7);
        distance += speed * dt;
        if (player.jumpStart >= 0 && now - player.jumpStart >= player.jumpDur) {
          player.jumpStart = -1;
          if (buffer && buffer.act === 'jump' && now - buffer.at <= 140) { tryAction('jump', now); buffer = null; }
        }
        if (buffer && now - buffer.at > 140) buffer = null;
        if (buffer && buffer.act !== 'jump') {
          if (tryAction(buffer.act, now)) buffer = null;
        }
        nextSpawn -= dt;
        if (nextSpawn <= 0) {
          spawnHazard();
          nextSpawn = spawnGap + Math.random() * 0.5;
          spawnGap = Math.max(0.52, spawnGap - 0.012);
        }
        nextPickup -= dt;
        if (nextPickup <= 0) {
          spawnPickup();
          nextPickup = 3 + Math.random() * 2.2;
        }
        var dx = speed * dt;
        for (var i = hazards.length - 1; i >= 0; i--) {
          var hz = hazards[i];
          hz.x -= dx * hz.v;
          if (hz.type === 'eagle') hz.t = (hz.t || 0) + dt;
          hitPlayer(hz);
          if (hz.x < -90) hazards.splice(i, 1);
        }
        for (var j = pickups.length - 1; j >= 0; j--) {
          var pk = pickups[j];
          pk.x -= dx;
          if (player.lane === pk.lane && Math.abs(pk.x - player.x) < 32) {
            score += 25;
            pickups.splice(j, 1);
            setHudStatus('+25 relic!');
            continue;
          }
          if (pk.x < -60) pickups.splice(j, 1);
        }
        var relicBonus = score - (score % 25);
        score = Math.floor(distance / 10) + relicBonus;
        setHudStatusValue();
      }
      function setHudStatusValue() {
        var sc = body.querySelector('#stampScore');
        if (sc) sc.textContent = String(toTenScale('stampede', score, 1000).score);
        var lv = body.querySelector('#stampLives');
        if (lv) lv.textContent = '❤'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives));
        var rs = body.querySelector('#stampRival');
        if (rs) rs.textContent = String(Math.floor(distance / 10 * 0.82));
      }
      function draw(now) {
        if (!g2d) return;
        g2d.clearRect(0, 0, W, H);
        g2d.fillStyle = '#02060b';
        g2d.fillRect(0, 0, W, H);
        /* lane dividers */
        g2d.strokeStyle = 'rgba(0,242,254,.16)';
        g2d.lineWidth = 1;
        for (var l = 0; l < LANES; l++) {
          var y = laneY(l);
          g2d.beginPath();
          g2d.moveTo(0, y + 34);
          g2d.lineTo(W, y + 34);
          g2d.stroke();
        }
        /* pickups */
        pickups.forEach(function (pk) {
          var y = laneY(pk.lane) - 46;
          drawImageOrFallback(pk.img, pk.x - 16, y, 32, pk.item && pk.item.name, '#12324a');
          g2d.strokeStyle = 'rgba(255,215,0,.7)';
          g2d.beginPath();
          g2d.arc(pk.x, y + 16, 18, 0, Math.PI * 2);
          g2d.stroke();
        });
        /* hazards */
        hazards.forEach(function (hz) {
          var y = laneY(hz.lane) - 30;
          if (hz.type === 'beast') {
            g2d.fillStyle = '#ff9f43';
            g2d.beginPath();
            g2d.ellipse(hz.x, y + 16, 24, 16, 0, 0, Math.PI * 2);
            g2d.fill();
            g2d.fillStyle = '#2a1204';
            g2d.beginPath();
            g2d.arc(hz.x - 10, y + 12, 3, 0, Math.PI * 2);
            g2d.fill();
            g2d.fillStyle = '#ffe9cf';
            g2d.beginPath();
            g2d.moveTo(hz.x - 22, y + 4); g2d.lineTo(hz.x - 30, y - 8); g2d.lineTo(hz.x - 14, y + 1);
            g2d.fill();
          } else if (hz.type === 'shuri') {
            g2d.save();
            g2d.translate(hz.x, y + 14);
            g2d.rotate((now / 90) % (Math.PI * 2));
            g2d.fillStyle = '#9cc3d6';
            for (var k = 0; k < 4; k++) {
              g2d.rotate(Math.PI / 2);
              g2d.beginPath();
              g2d.moveTo(0, -3); g2d.lineTo(15, 0); g2d.lineTo(0, 3);
              g2d.fill();
            }
            g2d.restore();
          } else {
            /* eagle dive with lane warning */
            g2d.fillStyle = 'rgba(255,45,120,.16)';
            g2d.fillRect(0, laneY(hz.lane) - 34, W, 68);
            g2d.fillStyle = '#ff2d78';
            g2d.beginPath();
            g2d.moveTo(hz.x, y + 28);
            g2d.lineTo(hz.x - 22, y + 4);
            g2d.lineTo(hz.x - 6, y + 10);
            g2d.lineTo(hz.x, y - 4);
            g2d.lineTo(hz.x + 6, y + 10);
            g2d.lineTo(hz.x + 22, y + 4);
            g2d.closePath();
            g2d.fill();
            g2d.fillStyle = '#fff';
            g2d.font = '700 11px Exo 2, sans-serif';
            g2d.textAlign = 'center';
            g2d.fillText('⚠ ' + (hz.lane === 0 ? 'TOP' : hz.lane === 1 ? 'MID' : 'LOW') + ' LANE', W / 2, laneY(hz.lane) - 42);
          }
        });
        /* player sprite (avatar) with separate hitbox: sprite is larger than hitbox */
        var pb = playerHitbox();
        var flash = now < player.invulnUntil && Math.floor(now / 90) % 2 === 0;
        var sprite = 58;
        g2d.save();
        g2d.globalAlpha = flash ? 0.4 : 1;
        if (avatarImg && avatarImg.complete && avatarImg.naturalWidth) {
          g2d.save();
          g2d.beginPath();
          g2d.arc(pb.x + pb.w / 2, pb.y + pb.h / 2 - 12, sprite / 2, 0, Math.PI * 2);
          g2d.clip();
          try { g2d.drawImage(avatarImg, pb.x + pb.w / 2 - sprite / 2, pb.y + pb.h / 2 - 12 - sprite / 2, sprite, sprite); } catch (e) {}
          g2d.restore();
          g2d.strokeStyle = '#00f2fe';
        } else {
          g2d.fillStyle = '#00f2fe';
          g2d.beginPath();
          g2d.arc(pb.x + pb.w / 2, pb.y + pb.h / 2 - 12, sprite / 2, 0, Math.PI * 2);
          g2d.fill();
          g2d.fillStyle = '#04121a';
          g2d.font = '800 22px Exo 2, sans-serif';
          g2d.textAlign = 'center';
          g2d.textBaseline = 'middle';
          g2d.fillText(String(me.name || 'Y').charAt(0).toUpperCase(), pb.x + pb.w / 2, pb.y + pb.h / 2 - 12);
          g2d.strokeStyle = '#00f2fe';
        }
        g2d.lineWidth = 2;
        g2d.beginPath();
        g2d.arc(pb.x + pb.w / 2, pb.y + pb.h / 2 - 12, sprite / 2, 0, Math.PI * 2);
        g2d.stroke();
        g2d.restore();
        /* hitbox debug not drawn; sprite padding is visual only */
      }
      function frame(ts) {
        if (ctx.isDead() || !rafRunning) return;
        var now = ts || performance.now();
        if (!lastTs) lastTs = now;
        var dt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000));
        lastTs = now;
        if (state === 'PLAYING' && !ended) update(dt);
        draw(now);
        if (rafRunning) ctx.raf(frame);
      }
      function startLoop() {
        if (rafRunning || ctx.isDead()) return;
        rafRunning = true;
        lastTs = 0;
        ctx.raf(frame);
      }
      function stopLoop() { rafRunning = false; }
      function endRun() {
        if (ended) return;
        ended = true;
        state = 'ENDED';
        stopLoop();
        api.score = toTenScale('stampede', score, 1000).score;
        ctx.history({
          question: 'Stampede Surge: Beast & Blade',
          yourAnswer: 'Distance ' + Math.floor(distance) + ' m · Score ' + api.score + '/10 · ' + (3 - lives) + ' hits',
          correctAnswer: 'Dodge beasts, shuriken and eagles. Score = distance + relic pickups, on a 10-point scale.',
          correct: api.score >= 0.8, skipped: false
        });
        body.innerHTML =
          '<div class="ag-pk-banner">' +
            '<div class="ag-pk-banner-avas">' +
              '<span class="ag-pk-banner-side is-win">' + agAvaChip(me, 'ag-pk-ava-lg') + '<b>' + esc(me.name) + '</b></span>' +
              '<em>VS</em>' +
              '<span class="ag-pk-banner-side">' + agAvaChip(rival, 'ag-pk-ava-lg') + '<b>' + esc(rival.name) + '</b></span>' +
            '</div>' +
            '<div class="ag-pk-banner-title">STAMPEDE OVER</div>' +
            '<div class="ag-pk-banner-sub">Distance ' + Math.floor(distance) + ' m · Rival ' + Math.floor(distance / 10 * 0.82) + '</div>' +
            '<div class="ag-pk-banner-score">' + api.score + ' / 10</div>' +
          '</div>';
        ctx.later(function () { ctx.finish(api.score, 10); }, 1000);
      }
      function bindControls() {
        if (!canvas) return;
        canvas.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          buffer = null;
          if (!tryAction('jump', performance.now())) buffer = { act: 'jump', at: performance.now() };
        }, { passive: false });
        Array.prototype.forEach.call(body.querySelectorAll('[data-stamp-act]'), function (btn) {
          btn.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            var act = btn.getAttribute('data-stamp-act');
            if (!tryAction(act, performance.now())) buffer = { act: act, at: performance.now() };
          }, { passive: false });
        });
        ctx.on(window, 'keydown', function (e) {
          if (state !== 'PLAYING') return;
          if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); if (!tryAction('left', performance.now())) buffer = { act: 'left', at: performance.now() }; }
          else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); if (!tryAction('right', performance.now())) buffer = { act: 'right', at: performance.now() }; }
          else if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Spacebar' || e.key === 'w' || e.key === 'W') { e.preventDefault(); if (!tryAction('jump', performance.now())) buffer = { act: 'jump', at: performance.now() }; }
        });
        ctx.on(window, 'resize', resize);
      }
      function boot(list) {
        if (ctx.isDead()) return;
        images = shuffle(list.slice()).slice(0, 12).map(function (it) {
          var img = new Image();
          img.decoding = 'async';
          img.onerror = function () { img.__broken = true; };
          img.src = it.src;
          return { item: it, img: img };
        });
        /* preload player avatar for the canvas */
        var av = profileAvatar() || me.avatar;
        if (av) {
          var aimg = new Image();
          aimg.onload = function () { avatarImg = aimg; };
          aimg.src = av;
        }
        api.round = 1; api.rounds = 1; api.score = 0;
        body.innerHTML =
          '<div class="ag-pk-stamp">' +
            '<div class="ag-pk-stamp-hud">' +
              '<span class="ag-pk-hudside">' + agAvaChip(me, 'ag-pk-ava') + '<b>' + esc(me.name) + '</b><i id="stampScore">0</i></span>' +
              '<span class="ag-pk-lives" id="stampLives">❤❤❤</span>' +
              '<span class="ag-pk-hudside is-right"><i id="stampRival">0</i><b>' + esc(rival.name) + '</b>' + agAvaChip(rival, 'ag-pk-ava') + '</span>' +
            '</div>' +
            '<div class="ag-pk-stamp-status" id="stampStatus">Jump beasts & shuriken · switch lanes for eagles</div>' +
            '<canvas class="ag-pk-canvas" id="stampCanvas" aria-label="Stampede run"></canvas>' +
            '<div class="ag-pk-stamp-ctl">' +
              '<button type="button" class="ag-pk-ctl" data-stamp-act="left">◀ LANE</button>' +
              '<button type="button" class="ag-pk-ctl is-go" data-stamp-act="jump">JUMP</button>' +
              '<button type="button" class="ag-pk-ctl" data-stamp-act="right">LANE ▶</button>' +
            '</div>' +
          '</div>';
        canvas = body.querySelector('#stampCanvas');
        g2d = canvas.getContext('2d');
        resize();
        bindControls();
        state = 'PLAYING';
        startLoop();
      }
      ctx.items().then(boot);
    }

    /* ─────────────────────────────────────────────────────────────────────
       H. TRIPLE SEAL: RELIC TRIAD — full Set deck (color, shape, count, fill)
       ───────────────────────────────────────────────────────────────────── */
    function factoryTripleSeal(ctx, body) {
      var COLORS = ['Red', 'Blue', 'Gold'];
      var TINT = ['#ff4d6d', '#00e5ff', '#ffd700'];
      var SHAPES = ['Circle', 'Diamond', 'Crest'];
      var FILLS = ['Solid', 'Outline', 'Striped'];
      var MATCH_TIME = 60, TARGET = 5;
      var fullDeck = [], deck = [], board = [], selected = [];
      var you = 0, rivalPts = 0, timeLeft = MATCH_TIME, state = 'IDLE', tickId = 0, slot = 0;
      var lockedUntil = 0, me = ctx.me(), rival = ctx.rival('Rival');
      function cardId(c) { return c.color + '|' + c.shape + '|' + c.count + '|' + c.fill; }
      function makeFullDeck() {
        var out = [];
        for (var c = 0; c < 3; c++) for (var s = 0; s < 3; s++) for (var n = 1; n <= 3; n++) for (var f = 0; f < 3; f++) {
          out.push({ color: c, shape: s, count: n, fill: f });
        }
        return out;
      }
      function shuffleIn(a) {
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
      }
      function isSet(a, b, c) {
        var traits = ['color', 'shape', 'count', 'fill'];
        for (var i = 0; i < traits.length; i++) {
          var t = traits[i];
          var allSame = a[t] === b[t] && b[t] === c[t];
          var allDiff = a[t] !== b[t] && b[t] !== c[t] && a[t] !== c[t];
          if (!(allSame || allDiff)) return false;
        }
        return true;
      }
      function findSet() {
        for (var i = 0; i < board.length; i++) for (var j = i + 1; j < board.length; j++) for (var k = j + 1; k < board.length; k++) {
          if (isSet(board[i], board[j], board[k])) return [i, j, k];
        }
        return null;
      }
      function cardMarkup(card, idx, isSel) {
        var tint = TINT[card.color];
        var shapeCss = card.shape === 0 ? 'border-radius:50%;' : card.shape === 1 ? 'border-radius:3px;transform:rotate(45deg);' : 'border-radius:50% 50% 12% 12%;';
        var shape = '';
        for (var n = 0; n < card.count; n++) {
          var inner = '';
          if (card.fill === 0) inner = 'background:' + tint + ';';
          else if (card.fill === 1) inner = 'background:transparent;border:2px solid ' + tint + ';';
          else inner = 'background:repeating-linear-gradient(45deg,' + tint + ' 0 3px,rgba(0,0,0,.15) 3px 6px);border:2px solid ' + tint + ';';
          shape += '<i class="ag-pk-set-shape" style="' + shapeCss + inner + '"></i>';
        }
        return '<button type="button" class="ag-pk-set-card' + (isSel ? ' is-selected' : '') + '" data-set="' + idx + '" aria-label="' + esc(COLORS[card.color] + ' ' + SHAPES[card.shape] + ' ' + card.count + ' ' + FILLS[card.fill]) + '">' +
          '<span class="ag-pk-set-shapes">' + shape + '</span>' +
          '<b style="color:' + tint + '">' + COLORS[card.color] + '</b>' +
          '<small>' + SHAPES[card.shape] + ' · ' + card.count + ' · ' + FILLS[card.fill] + '</small>' +
          '</button>';
      }
      function render(feedText) {
        var root = body.querySelector('.ag-pk-set');
        if (!root) return;
        root.innerHTML =
          '<div class="ag-pk-set-hud">' +
            '<span class="ag-pk-hudside">' + agAvaChip(me, 'ag-pk-ava') + '<b>' + esc(me.name) + '</b><i>' + you + '</i></span>' +
            '<span class="ag-pk-set-timer" id="setTimer">' + Math.max(0, Math.ceil(timeLeft)) + 's</span>' +
            '<span class="ag-pk-hudside is-right"><i>' + rivalPts + '</i><b>' + esc(rival.name) + '</b>' + agAvaChip(rival, 'ag-pk-ava') + '</span>' +
          '</div>' +
          '<div class="ag-pk-status" id="setFeed">' + esc(feedText || 'Pick 3 cards where every trait is all same or all different. Target ' + TARGET + ' sets.') + '</div>' +
          '<div class="ag-pk-set-grid" id="setGrid">' + board.map(function (c, i) {
            return cardMarkup(c, i, selected.indexOf(i) !== -1);
          }).join('') + '</div>' +
          '<div class="ag-pk-status">Deck ' + deck.length + ' · Selected ' + selected.length + '/3</div>';
        Array.prototype.forEach.call(root.querySelectorAll('[data-set]'), function (btn) {
          btn.onclick = function () {
            if (state !== 'PLAYING') return;
            var idx = Number(btn.getAttribute('data-set'));
            var at = selected.indexOf(idx);
            if (at !== -1) { selected.splice(at, 1); render('Card deselected.'); return; }
            if (selected.length >= 3) return;
            selected.push(idx);
            render();
            if (selected.length === 3) resolveSelection();
          };
        });
      }
      function refill() {
        while (board.length < 12 && deck.length) board.push(deck.pop());
      }
      function resolveSelection() {
        if (state !== 'PLAYING') return;
        var a = board[selected[0]], b = board[selected[1]], c = board[selected[2]];
        if (!a || !b || !c) { selected = []; render(); return; }
        state = 'RESOLVING';
        if (isSet(a, b, c)) {
          you++;
          var picked = {};
          selected.forEach(function (i) { picked[i] = 1; });
          board = board.filter(function (ci, i) { return !picked[i]; });
          refill();
          selected = [];
          fixBoard();
          if (you >= TARGET) { endMatch(true); return; }
          render('✅ Valid triple! +1 set. (' + you + '/' + TARGET + ')');
          ctx.later(function () { if (!ctx.isDead() && state === 'RESOLVING') { state = 'PLAYING'; render(); } }, 260);
        } else {
          rivalPts++;
          render('❌ Not a triple — rival scores. Cards cleared.');
          if (rivalPts >= TARGET) { endMatch(false); return; }
          ctx.later(function () {
            if (ctx.isDead()) return;
            selected = [];
            if (state === 'RESOLVING') { state = 'PLAYING'; render(); }
          }, 520);
        }
      }
      function fixBoard() {
        if (findSet()) return;
        if (deck.length >= 3) {
          for (var i = 0; i < 3 && deck.length; i++) board.push(deck.pop());
          if (findSet()) return;
        }
        /* dead board: reshuffle a fresh deck and redeal */
        var fresh = makeFullDeck();
        shuffleIn(fresh);
        var keep = board.splice(0, Math.min(12, board.length));
        deck = fresh.concat(keep);
        shuffleIn(deck);
        board = [];
        refill();
        slot++;
      }
      function tick() {
        if (state === 'ENDED' || ctx.isDead()) return;
        timeLeft = Math.max(0, MATCH_TIME - (performance.now ? (Date.now() - startAt) / 1000 : 0));
        var tEl = body.querySelector('#setTimer');
        if (tEl) tEl.textContent = Math.max(0, Math.ceil(timeLeft)) + 's';
        if (timeLeft <= 0) {
          if (state === 'RESOLVING') { state = 'PLAYING'; selected = []; }
          endMatch(you >= TARGET);
        }
      }
      var startAt = 0;
      function endMatch(won) {
        if (state === 'ENDED' || ctx.isDead()) return;
        state = 'ENDED';
        if (tickId) { ctx.cancelEvery(tickId); tickId = 0; }
        api.score = Math.max(0, Math.min(TARGET, you));
        ctx.history({
          question: 'Triple Seal: Relic Triad',
          yourAnswer: 'You ' + you + ' – ' + rivalPts + ' Rival · ' + Math.round(MATCH_TIME - timeLeft) + 's',
          correctAnswer: 'Find 3 cards where each trait is all same or all different',
          correct: won, skipped: false
        });
        body.innerHTML =
          '<div class="ag-pk-banner">' +
            '<div class="ag-pk-banner-avas">' +
              '<span class="ag-pk-banner-side' + (won ? ' is-win' : '') + '">' + agAvaChip(me, 'ag-pk-ava-lg') + '<b>' + esc(me.name) + '</b></span>' +
              '<em>VS</em>' +
              '<span class="ag-pk-banner-side' + (!won ? ' is-win' : '') + '">' + agAvaChip(rival, 'ag-pk-ava-lg') + '<b>' + esc(rival.name) + '</b></span>' +
            '</div>' +
            '<div class="ag-pk-banner-title">' + (won ? 'TRIPLE SEALED!' : 'DEFEAT') + '</div>' +
            '<div class="ag-pk-banner-sub">You ' + you + ' – ' + rivalPts + ' Rival</div>' +
            '<div class="ag-pk-banner-score">' + api.score + ' / ' + TARGET + '</div>' +
          '</div>';
        ctx.later(function () { ctx.finish(api.score, TARGET); }, 950);
      }
      body.innerHTML = '<div class="ag-pk-set"></div>';
      api.round = 1; api.rounds = 1; api.score = 0;
      fullDeck = makeFullDeck();
      deck = shuffleIn(fullDeck.slice());
      board = [];
      refill();
      state = 'PLAYING';
      startAt = Date.now();
      render();
      tickId = ctx.every(tick, 250);
    }

    /* ── module wiring + start screen ── */
    var PACK_FACTORIES = {
      relicdash: factoryRelicDash,
      auraseal: factoryAuraSeal,
      twinorb: factoryTwinOrb,
      runegrid: factoryRuneGrid,
      tenfold: factoryTenfold,
      fatedice: factoryFateDice,
      stampede: factoryStampede,
      tripleseal: factoryTripleSeal
    };
    var factory = PACK_FACTORIES[key];
    if (!factory) {
      api.stage.innerHTML = '<div class="ag-start"><div class="ag-start-title">' + esc(g.title) + '</div><p class="ag-start-note">This game is temporarily unavailable.</p></div>';
      return;
    }
    var moduleObj = makeModule(function (ctx, body, context) {
      factory(ctx, body, context || {});
    });
    var supportsVersus = key === 'relicdash';
    startScreen(api, key, g.title, g.desc, 'agExpandedStart', function () {
      var mode = 'bot';
      try {
        var inRoom = !!(window.GameRooms && window.GameRooms.currentRoom && window.GameRooms.currentRoom() && roomSeries);
        if (inRoom) mode = 'room';
        else if (match && match.key === key) mode = 'local';
      } catch (e) {}
      roundHead(api, g.title);
      moduleObj.mount(api.stage, { mode: mode });
    }, supportsVersus ? null : { soloOnly: true });
  }


  function buildExpandedPlayground(api) {
    var g = GAME_BY_KEY[api.key];
    if (api.key === 'ciphergrid') { buildCipherGrid(api, g); return; }
    if (api.key === 'frameshift') { buildFrameShift(api, g); return; }
    if (PACK_KEYS.indexOf(api.key) !== -1) { buildPackGame(api, g); return; }
    function runExpanded() {
      roundHead(api, g.title);
      var characterUrls = [], sceneUrls = [];
      animeAssetService.fetchCharacters(25).then(function (urls) { characterUrls = urls; });
      animeAssetService.fetchScenes(25).then(function (urls) { sceneUrls = urls; });

      function assetUrl(index, scene) {
        var pool = scene ? sceneUrls : characterUrls;
        if (pool && pool.length) return pool[index % pool.length];
        var famous = famousPool();
        var item = famous[(index + api.round) % Math.max(1, famous.length)];
        return animeAssetService.fallback(item);
      }
      function image(index, cls, alt, scene) {
        return '<span class="ag-anime-image ' + (cls || '') + '">' +
          animeAssetService.img(assetUrl(index, scene), alt || g.title, cls || '') +
          '</span>';
      }
      function finish(score, max) {
        api.score = score;
        scheduleMiniTimeout(function () { api.finish(score, max); }, 450);
      }




      if (api.key === 'ciphergrid') {
        var solution = [
          [5,3,4,6,7,8,9,1,2],[6,7,2,1,9,5,3,4,8],[1,9,8,3,4,2,5,6,7],
          [8,5,9,7,6,1,4,2,3],[4,2,6,8,5,3,7,9,1],[7,1,3,9,2,4,8,5,6],
          [9,6,1,5,3,7,2,8,4],[2,8,7,4,1,9,6,3,5],[3,4,5,2,8,6,1,7,9]
        ];
        var puzzle = solution.map(function (row, r) { return row.map(function (n, c) { return (r * 9 + c) % 3 === 0 || r === c ? 0 : n; }); });
        var lives = 3, selected = null, started = Date.now(), best = 0;
        var notes = Array(81).fill(''), noteMode = false;
        var givens = puzzle.map(function (row) { return row.map(function (n) { return !!n; }); });
        var cipherTimer = scheduleMiniInterval(function () {
          var t = api.stage.querySelector('#agCipherTime');
          if (!t || !api.stage.isConnected) return;
          t.textContent = fmtTime(Date.now() - started);
        }, 1000);
        function drawCipher() {
          roundHead(api, 'Cipher Grid: Anime Sudoku');
          api.stage.innerHTML = '<div class="ag-playground ag-cipher"><div class="ag-mini-status">Lives: ' +
            '♥ '.repeat(lives) + '| Time: <span id="agCipherTime">' + fmtTime(Date.now() - started) +
            '</span> | Highscore: ' + best + '</div><div class="ag-cipher-board">' + puzzle.map(function (row, r) {
              return row.map(function (n, c) {
                var idx = r * 9 + c;
                var cls = 'ag-cipher-cell' + ((r + c) % 2 ? ' alt' : '') +
                  (!n && notes[idx] ? ' notes' : '') + (selected === idx ? ' selected' : '');
                return '<button class="' + cls + '" data-cipher="' + idx + '"' + (n ? ' disabled' : '') + '>' +
                  (n || notes[idx] || '') + '</button>';
              }).join('');
            }).join('') + '</div><div class="ag-cipher-keypad">' +
            [1,2,3,4,5,6,7,8,9].map(function (n) {
              return '<button class="ag-cipher-key" data-cipher-key="' + n + '">' + n + '</button>';
            }).join('') + '<button class="ag-cipher-key" data-cipher-note>' + (noteMode ? 'Notes: ON' : 'Notes') + '</button>' +
            '<button class="ag-cipher-key" data-cipher-erase>Erase</button>' +
            '<button class="ag-cipher-key" data-cipher-hint>Hint</button></div></div>';
          Array.prototype.forEach.call(api.stage.querySelectorAll('[data-cipher]'), function (button) {
            button.onclick = function () {
              selected = Number(button.getAttribute('data-cipher'));
              Array.prototype.forEach.call(api.stage.querySelectorAll('[data-cipher]'), function (b) { b.classList.remove('selected'); });
              button.classList.add('selected');
            };
          });
          Array.prototype.forEach.call(api.stage.querySelectorAll('[data-cipher-key]'), function (button) {
            button.onclick = function () {
              if (selected == null) return;
              var r = Math.floor(selected / 9), c = selected % 9, value = Number(button.getAttribute('data-cipher-key'));
              if (noteMode && !puzzle[r][c]) {
                var key = String(value), cur = notes[selected] || '';
                notes[selected] = cur.indexOf(key) === -1 ? (cur + key) : cur.replace(key, '');
                drawCipher();
                return;
              }
              if (solution[r][c] === value) {
                puzzle[r][c] = value; notes[selected] = '';
                if (puzzle.every(function (row) { return row.every(Boolean); })) {
                  best = Math.max(best, Math.max(1, 3000 - Math.floor((Date.now() - started) / 100)));
                  clearInterval(cipherTimer);
                  finish(best, 3000);
                } else drawCipher();
              } else {
                lives--;
                if (lives <= 0) { clearInterval(cipherTimer); finish(0, 3000); }
                else drawCipher();
              }
            };
          });
          var noteBtn = api.stage.querySelector('[data-cipher-note]');
          if (noteBtn) noteBtn.onclick = function () { noteMode = !noteMode; drawCipher(); };
          var eraseBtn = api.stage.querySelector('[data-cipher-erase]');
          if (eraseBtn) eraseBtn.onclick = function () {
            if (selected == null) return;
            var r = Math.floor(selected / 9), c = selected % 9;
            if (!givens[r][c]) puzzle[r][c] = 0;
            notes[selected] = '';
            drawCipher();
          };
          var hint = api.stage.querySelector('[data-cipher-hint]');
          if (hint) hint.onclick = function () {
            if (selected == null || puzzle[Math.floor(selected / 9)][selected % 9]) {
              selected = -1;
              for (var i = 0; i < 81; i++) {
                if (!puzzle[Math.floor(i / 9)][i % 9]) { selected = i; break; }
              }
              if (selected < 0) return;
            }
            var r = Math.floor(selected / 9), c = selected % 9;
            puzzle[r][c] = solution[r][c]; notes[selected] = '';
            lives = Math.max(0, lives - 1);
            if (lives <= 0) { clearInterval(cipherTimer); finish(0, 3000); return; }
            drawCipher();
          };
        }
        drawCipher(); return;
      }





      if (api.key === 'frameshift') {
        var frameSize = 3, frameMoves = 0, frameBest = 0, frameTiles = [];
        function isSolvable(arr, size) {
          var inv = 0;
          for (var i = 0; i < arr.length; i++) {
            for (var j = i + 1; j < arr.length; j++) {
              if (arr[i] && arr[j] && arr[i] > arr[j]) inv++;
            }
          }
          if (size % 2) return inv % 2 === 0;
          var rowFromBottom = size - Math.floor(arr.indexOf(0) / size);
          return rowFromBottom % 2 === 0 ? inv % 2 === 1 : inv % 2 === 0;
        }
        function solvable(size) {
          var arr = [];
          do {
            arr = [];
            for (var i = 0; i < size * size - 1; i++) arr.push(i + 1);
            arr.push(0);
            shuffle(arr);
          } while (!isSolvable(arr, size));
          return arr;
        }
        function drawFrame() {
          roundHead(api, 'Frame Shift: Anime Slide');
          var frameUrl = assetUrl(0, true) || animeAssetService.fallback();
          api.stage.innerHTML = '<div class="ag-playground ag-frame"><div class="ag-frame-tools">' +
            [3,4,5].map(function (n) { return '<button class="ag-diff-pill' + (n === frameSize ? ' selected' : '') +
              '" data-frame-size="' + n + '">' + (n === 3 ? 'Easy (8)' : n === 4 ? 'Medium (15)' : 'Hard (24)') +
              '</button>'; }).join('') + '</div><div class="ag-mini-status">Moves ' + frameMoves +
            ' | Best ' + (frameBest || '--') + '</div><div class="ag-frame-board" style="grid-template-columns:repeat(' +
            frameSize + ',1fr)">' + frameTiles.map(function (n, i) {
              if (!n) return '<span class="ag-frame-empty" aria-label="empty slot"></span>';
              var idx = n - 1, row = Math.floor(idx / frameSize), col = idx % frameSize;
              var bg = 'background-image:url(&quot;' + esc(frameUrl) + '&quot;);' +
                'background-size:' + (frameSize * 100) + '% ' + (frameSize * 100) + '%;' +
                'background-position:' + (frameSize > 1 ? (col / (frameSize - 1) * 100) : 0) + '% ' +
                (frameSize > 1 ? (row / (frameSize - 1) * 100) : 0) + '%';
              return '<button class="ag-frame-tile ag-frame-slice" data-frame="' + i + '" style="' + bg + '">' +
                '<span>' + n + '</span></button>';
            }).join('') + '</div><div class="ag-frame-actions"><button class="ag-btn" id="agFrameShuffle">Shuffle</button>' +
            '<button class="ag-btn ag-btn--ghost" id="agFrameReset">Reset</button></div></div>';
          Array.prototype.forEach.call(api.stage.querySelectorAll('[data-frame-size]'), function (button) {
            button.onclick = function () { frameSize = Number(button.getAttribute('data-frame-size')); frameMoves = 0; frameTiles = solvable(frameSize); drawFrame(); };
          });
          api.stage.querySelector('#agFrameShuffle').onclick = function () { frameMoves = 0; frameTiles = solvable(frameSize); drawFrame(); };
          api.stage.querySelector('#agFrameReset').onclick = function () { frameMoves = 0; frameTiles = []; for (var i = 0; i < frameSize * frameSize - 1; i++) frameTiles.push(i + 1); frameTiles.push(0); drawFrame(); };
          Array.prototype.forEach.call(api.stage.querySelectorAll('[data-frame]'), function (button) {
            button.onclick = function () {
              var index = Number(button.getAttribute('data-frame')), empty = frameTiles.indexOf(0);
              var rowA = Math.floor(index/frameSize), colA = index%frameSize, rowB = Math.floor(empty/frameSize), colB = empty%frameSize;
              if (Math.abs(rowA-rowB)+Math.abs(colA-colB) !== 1) return;
              frameTiles[empty] = frameTiles[index]; frameTiles[index] = 0; frameMoves++;
              if (frameTiles.every(function (n,i) { return i === frameTiles.length-1 ? n === 0 : n === i+1; })) {
                frameBest = frameBest ? Math.min(frameBest,frameMoves) : frameMoves; finish(frameMoves, 100);
              } else drawFrame();
            };
          });
        }
        frameTiles = solvable(frameSize); drawFrame(); return;
      }

      if (api.key === 'barrierclash') {
        var brickScore = [0, 0], roundNo = 1, paddleX = 50, topPaddleX = 50, ballX = 50, ballY = 82, vx = 1.2, vy = -1.4;
        var blocks = [1, 2, 9, 1, 2, 9, 1, 2];
        /* Board geometry in percent of the arena (matches the CSS):
           seals span left/right 8%..92% and top/bottom 42%..63.4%.
           The side walls line up with the seal field, so the orb can never
           slip around the barrier into the top corners. */
        var FIELD_L = 8, FIELD_R = 92, COL_W = (FIELD_R - FIELD_L) / 8;
        var WALL_L = FIELD_L + 2.5, WALL_R = FIELD_R - 2.5;
        var BRICK_TOP = 42 + 4, BRICK_BOTTOM = 42 + 21.4 + 4;
        var BALL_HOME_X = 50, BALL_HOME_Y = 82;
        function drawBarrier() {
          roundHead(api, 'Barrier Clash: Brick Blast');
          api.stage.innerHTML = '<div class="ag-playground ag-barrier"><div class="ag-mini-status">You ' +
            brickScore[0] + ' - ' + brickScore[1] + ' Rival | Round ' + roundNo + ' | Speed ' +
            (1 + (roundNo - 1) * .15).toFixed(1) + 'x</div><div class="ag-barrier-arena" id="agBarrierArena">' +
            '<div class="ag-barrier-opponent"><span>Opponent Paddle</span></div><div class="ag-barrier-blocks">' +
            blocks.map(function (n, i) { return '<span class="ag-barrier-block block-' + n + '">' +
              image(i, 'ag-barrier-art', n === 9 ? 'Unbreakable seal' : 'Seal') + '</span>'; }).join('') +
            '</div><div class="ag-barrier-ball" id="agBarrierBall">' + image(8, 'ag-barrier-orb', 'Spirit orb') +
            '</div><div class="ag-barrier-paddle" id="agBarrierPaddle"><span>Player Paddle</span></div></div></div>';
          var arena = api.stage.querySelector('#agBarrierArena'), paddle = api.stage.querySelector('#agBarrierPaddle'), ball = api.stage.querySelector('#agBarrierBall'), opponent = api.stage.querySelector('.ag-barrier-opponent');
          function updateBarrierStatus() {
            var sEl = api.stage.querySelector('.ag-mini-status');
            if (sEl) sEl.textContent = 'You ' + brickScore[0] + ' - ' + brickScore[1] + ' Rival | Round ' + roundNo +
              ' | Speed ' + (1 + (roundNo - 1) * 0.15).toFixed(1) + 'x';
          }
          function placeBall() { ball.style.left = ballX + '%'; ball.style.top = ballY + '%'; }
          arena.onpointermove = function (event) {
            var rect = arena.getBoundingClientRect();
            paddleX = Math.max(8, Math.min(92, ((event.clientX - rect.left) / rect.width) * 100));
            paddle.style.left = paddleX + '%';
          };
          paddle.style.left = paddleX + '%';
          if (opponent) opponent.style.left = topPaddleX + '%';
          placeBall();
          var timer = scheduleMiniInterval(function () {
            var speed = 1 + (roundNo - 1) * 0.15;
            ballX += vx * speed; ballY += vy * speed;
            /* side walls (aligned with the seal field) */
            if (ballX <= WALL_L) { ballX = WALL_L; vx = Math.abs(vx); }
            if (ballX >= WALL_R) { ballX = WALL_R; vx = -Math.abs(vx); }
            /* rival paddle tracks the orb with capped speed and fair delay */
            if (Math.random() < 0.18) topPaddleX += Math.max(-3.2, Math.min(3.2, (ballX - topPaddleX) * 0.12));
            topPaddleX = Math.max(WALL_L + 4, Math.min(WALL_R - 4, topPaddleX));
            if (opponent) opponent.style.left = topPaddleX + '%';
            /* seals: the orb bounces back down off every seal; weak and strong
               seals break, unbreakable seals (9) only bounce it back */
            if (ballY >= BRICK_TOP && ballY <= BRICK_BOTTOM) {
              var col = Math.floor((ballX - FIELD_L) / COL_W);
              if (col < 0) col = 0;
              if (col > blocks.length - 1) col = blocks.length - 1;
              if (blocks[col] > 0) {
                if (blocks[col] !== 9) {
                  blocks[col]--; brickScore[0]++;
                  /* redraw the seal: cracked when one hit left, faded when broken */
                  var sealEl = api.stage.querySelectorAll('.ag-barrier-block')[col];
                  if (sealEl) {
                    sealEl.classList.toggle('is-broken', blocks[col] <= 0);
                    sealEl.classList.toggle('is-hit', blocks[col] === 1);
                  }
                }
                vy = Math.abs(vy);
                ballY = BRICK_BOTTOM + 0.5;
                updateBarrierStatus();
              }
            }
            /* bottom paddle */
            if (ballY >= 88) {
              if (Math.abs(ballX - paddleX) < 16) { vy = -Math.abs(vy); roundNo++; updateBarrierStatus(); }
              else { brickScore[1]++; ballX = BALL_HOME_X; ballY = BALL_HOME_Y; vx = 1.2; vy = -1.4; updateBarrierStatus(); }
            }
            placeBall();
            if (brickScore[0] >= 5 || brickScore[1] >= 5) {
              clearInterval(timer); finish(brickScore[0], 5);
            }
          }, 45);
        }
        drawBarrier(); return;
      }

      if (api.key === 'quadseal') {
        var quadRoom = !!(window.GameRooms && window.GameRooms.currentRoom && window.GameRooms.currentRoom() && roomSeries);
        var quadMode = quadRoom ? 'room' : (match && match.key === 'quadseal' ? 'local' : 'bot');
        var quadLocalP = quadRoom ? (roomSeries.side === 'host' ? roomSeries.host : roomSeries.guest)
                                  : (primaryPlayer || player);
        if (!quadLocalP) quadLocalP = player || { name: profileName() || 'You', avatar: profileAvatar() || '' };
        quadLocalP = Object.assign({}, quadLocalP, { avatar: quadLocalP.avatar || profileAvatar() || '', me: true });
        var quadOtherP;
        if (quadMode === 'room') {
          quadOtherP = quadRoom && roomSeries.side === 'host' ? roomSeries.guest : roomSeries.host;
        } else if (quadMode === 'local' && match) {
          quadOtherP = (match.players || []).filter(function (p) {
            return p !== primaryPlayer && String(p.id) !== String(primaryPlayer && primaryPlayer.id);
          })[0] || (match.players || [])[1];
        } else {
          quadOtherP = { name: 'Bot', avatar: '', bot: true };
        }
        if (!quadOtherP) quadOtherP = { name: 'Rival', avatar: '' };
        var quadLocalIdx = quadRoom ? (roomSeries.side === 'host' ? 0 : 1) : 0;
        var quadPlayers = quadLocalIdx === 0 ? [quadLocalP, quadOtherP] : [quadOtherP, quadLocalP];
        var QUAD_ROWS = 6, QUAD_COLS = 7, QUAD_DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
        var quadBoard = Array.from({ length: QUAD_ROWS }, function () { return Array(QUAD_COLS).fill(0); });
        var quadTurn = 0, quadMoves = 0, quadSeq = 0, quadOver = false, quadLocked = false, quadBotTimer = null, quadResultSent = false;
        api.round = 1; api.rounds = 1; api.score = 0;
        if (api.wrap) api.wrap.classList.add('ag-quad-mode');

        function quadAva(p) { return agAvaChip(p, 'ag-quad-ava'); }
        function quadWinnerName(idx) {
          if (idx < 0) return 'Nobody';
          if (quadPlayers[idx] && quadPlayers[idx].bot) return 'Bot';
          return (quadPlayers[idx] && quadPlayers[idx].name) || 'Player';
        }
        /* Returns 1 (Flame = player 0), 2 (Frost = player 1), 'draw' or ''. */
        function quadWinner() {
          for (var r = 0; r < QUAD_ROWS; r++) for (var c = 0; c < QUAD_COLS; c++) {
            var p = quadBoard[r][c]; if (!p) continue;
            for (var d = 0; d < 4; d++) {
              var count = 1;
              for (var k = 1; k < 4; k++) {
                var rr = r + QUAD_DIRS[d][0] * k, cc = c + QUAD_DIRS[d][1] * k;
                if (rr < 0 || rr >= QUAD_ROWS || cc < 0 || cc >= QUAD_COLS || quadBoard[rr][cc] !== p) break;
                count++;
              }
              if (count >= 4) return p;
            }
          }
          return quadMoves >= QUAD_ROWS * QUAD_COLS ? 'draw' : '';
        }
        /* Cells of the winning run of four (used to glow the winning line). */
        function quadWinCells(winnerIdx) {
          if (winnerIdx < 0) return [];
          var mark = winnerIdx + 1, out = [];
          for (var r = 0; r < QUAD_ROWS; r++) for (var c = 0; c < QUAD_COLS; c++) {
            if (quadBoard[r][c] !== mark) continue;
            for (var d = 0; d < 4; d++) {
              var list = [], ok = true;
              for (var k = 0; k < 4; k++) {
                var rr = r + QUAD_DIRS[d][0] * k, cc = c + QUAD_DIRS[d][1] * k;
                if (rr < 0 || rr >= QUAD_ROWS || cc < 0 || cc >= QUAD_COLS || quadBoard[rr][cc] !== mark) { ok = false; break; }
                list.push(rr * QUAD_COLS + cc);
              }
              if (ok) list.forEach(function (i) { if (out.indexOf(i) === -1) out.push(i); });
            }
          }
          return out;
        }
        function quadDropRow(col) {
          if (col < 0 || col >= QUAD_COLS || !isFinite(col)) return -1;
          for (var r = QUAD_ROWS - 1; r >= 0; r--) if (!quadBoard[r][col]) return r;
          return -1;
        }
        function quadCanLocalMove() {
          if (quadOver || quadLocked) return false;
          if (quadMode === 'room') return quadTurn === quadLocalIdx;
          if (quadMode === 'local') return true;
          return quadTurn === 0;
        }
        function quadTurnText() {
          if (quadOver) return 'Match finished';
          if (quadMode === 'bot') return quadTurn === 0 ? 'Your turn — drop the Flame relic' : 'Bot is aiming…';
          if (quadMode === 'local') return quadTurnTextName(quadTurn) + "'s turn — drop a relic";
          return quadTurn === quadLocalIdx ? 'Your turn — drop a relic' : 'Waiting for ' + quadTurnTextName(quadTurn) + '…';
        }
        function quadTurnTextName(idx) {
          if (quadMode === 'bot') return idx === 0 ? (quadPlayers[0].name || 'You') : 'Bot';
          return (quadPlayers[idx] && quadPlayers[idx].name) || 'Player';
        }
        /* Would dropping in this column win for `mark` (1 or 2)? */
        function quadWouldWin(col, mark) {
          var row = quadDropRow(col);
          if (row < 0) return false;
          quadBoard[row][col] = mark;
          var w = quadWinner();
          quadBoard[row][col] = 0;
          return w === mark;
        }
        function quadBotCol() {
          var open = [], i;
          for (var c = 0; c < QUAD_COLS; c++) if (!quadBoard[0][c]) open.push(c);
          if (!open.length) return -1;
          for (i = 0; i < open.length; i++) if (quadWouldWin(open[i], 2)) return open[i]; /* win now */
          for (i = 0; i < open.length; i++) if (quadWouldWin(open[i], 1)) return open[i]; /* block the player */
          for (i = 0; i < open.length; i++) if (open[i] === 3) return open[i]; /* centre */
          return open[Math.floor(Math.random() * open.length)];
        }
        function quadBanner(winnerIdx) {
          var title, sub;
          if (winnerIdx === -1) { title = 'DRAW'; sub = 'Board full — nobody got four.'; }
          else if (quadMode === 'bot') { title = winnerIdx === 0 ? 'VICTORY!' : 'DEFEAT'; sub = 'Flame = ' + quadTurnTextName(0) + ' · Frost = Bot'; }
          else { title = quadWinnerName(winnerIdx).toUpperCase() + ' WINS!'; sub = 'Four relics in a row!'; }
          return '<div class="ag-quad-banner" role="status">' +
            '<div class="ag-quad-banner-avas">' +
              '<span class="ag-quad-banner-side' + (winnerIdx === 0 ? ' is-win' : '') + '">' + quadAva(quadPlayers[0]) + '<b>' + esc(quadTurnTextName(0)) + '</b></span>' +
              '<em>VS</em>' +
              '<span class="ag-quad-banner-side' + (winnerIdx === 1 ? ' is-win' : '') + '">' + quadAva(quadPlayers[1]) + '<b>' + esc(quadTurnTextName(1)) + '</b></span>' +
            '</div>' +
            '<div class="ag-quad-banner-title">' + esc(title) + '</div>' +
            '<div class="ag-quad-banner-sub">' + esc(sub) + '</div>' +
          '</div>';
        }
        function quadExit() {
          if (api.wrap) api.wrap.classList.remove('ag-quad-mode');
          var x = document.getElementById('agGameClose');
          if (x) x.click();
        }
        function quadStart() {
          quadBoard = Array.from({ length: QUAD_ROWS }, function () { return Array(QUAD_COLS).fill(0); });
          quadTurn = 0; quadMoves = 0; quadSeq = 0; quadOver = false; quadLocked = false; quadResultSent = false;
          api.round = 1; api.rounds = 1; api.score = 0;
          drawQuad();
          quadMaybeBot();
        }
        function drawQuad(winInfo) {
          roundHead(api, 'Quad Seal: 4-in-a-Row');
          var active = quadOver ? -1 : quadTurn;
          var winSet = {};
          if (winInfo && winInfo.cells) winInfo.cells.forEach(function (idx) { winSet[idx] = 1; });
          var hud = '<div class="ag-quad-hud">' + quadPlayers.map(function (p, i) {
            var cls = 'ag-quad-side ag-quad-side--' + (i + 1) + (active === i ? ' is-turn' : '') + (winInfo && winInfo.winner === i ? ' is-winner' : '');
            var role = p && p.bot ? 'Bot · Frost' : (i === 0 ? 'Flame' : 'Frost');
            return '<div class="' + cls + '">' + quadAva(p) + '<span><b>' + esc(p ? p.name || 'Player' : 'Player') + '</b><small>' + esc(role) + '</small></span></div>';
          }).join('<i class="ag-quad-vs">VS</i>') + '</div>';
          var colBtns = '';
          for (var c = 0; c < QUAD_COLS; c++) {
            var full = !!quadBoard[0][c];
            var turnOwner = quadTurn === 1 ? 1 : 0;
            colBtns += '<button type="button" class="ag-quad-drop' + (full ? ' is-full' : '') + '" data-quad-col="' + c + '" aria-label="Drop in column ' + (c + 1) + '"' + (full ? ' disabled' : '') + '>' +
              '<span class="ag-quad-drop-ava">' + quadAva(quadPlayers[turnOwner]) + '</span><small>▼ ' + (c + 1) + '</small></button>';
          }
          var cells = '';
          for (var r = 0; r < QUAD_ROWS; r++) for (var cc = 0; cc < QUAD_COLS; cc++) {
            var cell = quadBoard[r][cc], idx = r * QUAD_COLS + cc;
            var owner = cell ? cell - 1 : -1;
            cells += '<button type="button" class="ag-quad-cell' + (cell ? ' has-disc ag-quad-cell--' + cell : '') + (winSet[idx] ? ' is-win' : '') + '" data-quad-cell="' + idx + '" tabindex="-1" aria-label="Cell ' + (r + 1) + '-' + (cc + 1) + (cell ? ' ' + esc(quadTurnTextName(owner)) : ' empty') + '">' +
              (cell ? '<span class="ag-quad-disc ag-quad-disc-' + cell + '">' + quadAva(quadPlayers[owner]) + '</span>' : '') + '</button>';
          }
          api.stage.innerHTML = '<div class="ag-playground ag-quad">' +
            '<div class="ag-quad-top">' +
              '<button type="button" class="ag-quad-exit" id="quadExit" aria-label="Exit game">✕ EXIT</button>' +
              hud +
            '</div>' +
            '<div class="ag-quad-status' + (quadOver ? ' is-over' : '') + '">' + esc(quadTurnText()) + '</div>' +
            '<div class="ag-quad-columns">' + colBtns + '</div>' +
            '<div class="ag-quad-board">' + cells + '</div>' +
            (quadOver ? quadBanner(winInfo ? winInfo.winner : -1) : '') +
            '<div class="ag-quad-foot"><button type="button" class="ag-quad-exit" id="quadExit2">✕ EXIT</button>' +
              '<button type="button" class="ag-quad-rematch" id="quadRematch">🔁 REPLAY</button></div>' +
          '</div>';
          var ex1 = api.stage.querySelector('#quadExit'); if (ex1) ex1.onclick = quadExit;
          var ex2 = api.stage.querySelector('#quadExit2'); if (ex2) ex2.onclick = quadExit;
          var rem = api.stage.querySelector('#quadRematch'); if (rem) rem.onclick = function () { if (quadOver) quadStart(); };
          Array.prototype.forEach.call(api.stage.querySelectorAll('[data-quad-col]'), function (button) {
            button.onclick = function () {
              if (!quadCanLocalMove()) return;
              var col = Number(button.getAttribute('data-quad-col'));
              quadMove(col, quadTurn, true);
            };
          });
        }
        function quadMove(col, byIdx, local) {
          if (quadOver || quadLocked) return;
          if (quadMode === 'room' && local && byIdx !== quadLocalIdx) return;
          var row = quadDropRow(col);
          if (row < 0) return;
          quadBoard[row][col] = byIdx + 1;
          quadMoves++;
          quadSeq++;
          if (quadMode === 'room' && local && window.GameRooms && window.GameRooms.sendGameAction) {
            window.GameRooms.sendGameAction({ gameKey: 'quadseal', col: col, sequence: quadSeq });
          }
          var w = quadWinner();
          if (w) {
            quadOver = true; quadLocked = true;
            var winnerIdx = w === 'draw' ? -1 : w - 1;
            drawQuad({ winner: winnerIdx, cells: quadWinCells(winnerIdx) });
            quadFinish(winnerIdx);
            return;
          }
          quadTurn = 1 - quadTurn;
          drawQuad();
          quadMaybeBot();
        }
        function quadFinish(winnerIdx) {
          var mySideIdx = quadMode === 'room' ? quadLocalIdx : 0;
          var won = winnerIdx === mySideIdx;
          api.score = winnerIdx === -1 ? 0 : (won ? 1 : 0);
          recordHistory(api, {
            question: 'Quad Seal: 4-in-a-Row (' + (quadMode === 'bot' ? 'vs Bot' : quadMode === 'room' ? 'Online' : 'Friend') + ')',
            yourAnswer: winnerIdx === -1 ? 'Draw — board full' : quadWinnerName(winnerIdx) + ' won the match',
            correctAnswer: 'Connect four relics in a row',
            correct: won, skipped: false
          });
          roomGameAction = null;
          if (quadMode === 'local') { match = null; player = primaryPlayer || player; }
          if (api.wrap) api.wrap.classList.remove('ag-quad-mode');
          var outScore = api.score;
          if (quadResultSent) return;
          quadResultSent = true;
          scheduleMiniTimeout(function () { api.finish(outScore, 1); }, 1400);
        }
        function quadMaybeBot() {
          if (quadMode !== 'bot' || quadOver || quadLocked || quadTurn !== 1) return;
          quadBotTimer = scheduleMiniTimeout(function () {
            quadBotTimer = null;
            if (quadMode !== 'bot' || quadOver || quadLocked || quadTurn !== 1) return;
            var col = quadBotCol();
            if (col >= 0) quadMove(col, 1, false);
          }, AgBot.delay(500, 1000));
        }
        if (quadMode === 'room') {
          roomGameAction = function (event) {
            if (!event || event.gameKey !== 'quadseal' || quadOver || quadLocked) return;
            if (Number(event.sequence) !== quadSeq + 1) return;
            quadMove(Number(event.col), 1 - quadLocalIdx, false);
          };
        } else roomGameAction = null;
        quadStart(); return;
      }
    }
    startScreen(api, api.key, g.title, g.desc, 'agExpandedStart', function () {
      roundHead(api, g.title);
      api.stage.innerHTML = '<div class="ag-playground ag-assets-loading"><div class="ag-assets-spinner"></div>Loading anime art…</div>';
      animeAssetService.whenReady().then(function () {
        runExpanded();
      }).catch(function () { runExpanded(); });
    }, api.key === 'twinorb' ? { soloOnly: true } : null);
  }

  function buildRecentMiniGame(api) {
    var title = GAME_BY_KEY[api.key].title;
    var notes = {
      relic: 'Sea Battle with anime relics: hide your fleet, aim at the enemy grid, and sink all 5 relics first.',
      tug: 'Tap fast to pull the chakra rope to your side before time runs out.',
      kunai: 'Wait for the strike signal, then react quickly. Early taps cost a round.',
      quote: 'Decode the emoji clue and choose the anime it points to.'
    };
    startScreen(api, api.key, title, notes[api.key], 'agRecentStart', function () {
      if (api.key === 'relic') return startRelic();
      if (api.key === 'tug') return startTapGame();
      if (api.key === 'kunai') return startReflex();
      startAnimeQuiz();
    });
    function showRound(label) {
      api.round++;
      roundHead(api, label);
      api.stage.innerHTML = '';
    }
    function startRelic() {
      /* Anime Relic Sea Battle: Battleship loop with anime relics. */
      var N = 10;
      var POOLS = {
        5: [
          ['nichirin-sword', 'Nichirin Blade', 'Demon Slayer'],
          ['zangetsu', 'Zangetsu', 'Bleach'],
          ['enma-sword', 'Enma', 'One Piece'],
          ['kubikiribocho', 'Dragon Slayer Sword', 'Naruto'],
          ['samehada', 'Samehada', 'Naruto'],
          ['elucidator', 'Elucidator', 'Sword Art Online'],
          ['dark-repulser', 'Dark Repulser', 'Sword Art Online'],
          ['wado-ichimonji', 'Wado Ichimonji', 'One Piece'],
          ['sandai-kitetsu', 'Sandai Kitetsu', 'One Piece'],
          ['slaughter-demon', 'Slaughter Demon', 'Jujutsu Kaisen']
        ],
        4: [
          ['philosophers-stone', "Philosopher's Stone", 'Fullmetal Alchemist'],
          ['devil-fruit', 'Devil Fruit', 'One Piece'],
          ['dragon-ball', 'Dragon Ball', 'Dragon Ball'],
          ['akatsuki-cloak', 'Akatsuki Cloak', 'Naruto'],
          ['survey-corps-cape', 'Survey Corps Cloak', 'Attack on Titan'],
          ['magic-crystal', 'Mana Crystal', 'Re:Zero'],
          ['seal-scroll', 'Spell Scroll', 'Naruto'],
          ['hogyoku', 'Hogyoku', 'Bleach'],
          ['shikon-jewel', 'Shikon Jewel', 'Inuyasha'],
          ['silver-crystal', 'Silver Crystal', 'Sailor Moon']
        ],
        3: [
          ['death-note', 'Death Note', 'Death Note'],
          ['bingo-book', 'Magic Tome', 'Naruto'],
          ['ninja-scroll', 'Ninja Scroll', 'Naruto'],
          ['beako-gospel', 'Grimoire', 'Re:Zero'],
          ['hero-notebook', 'Hero Notebook', 'My Hero Academia'],
          ['hunter-license', 'Hunter License', 'Hunter x Hunter'],
          ['dragon-radar', 'Dragon Radar', 'Dragon Ball'],
          ['clow-cards', 'Clow Cards', 'Cardcaptor Sakura'],
          ['celestial-keys', 'Celestial Keys', 'Fairy Tail'],
          ['flying-thunder-kunai', 'Flying Thunder Kunai', 'Naruto']
        ],
        2: [
          ['kunai', 'Kunai', 'Naruto'],
          ['shuriken', 'Shuriken', 'Naruto'],
          ['senbon', 'Senbon', 'Naruto'],
          ['explosive-tag', 'Explosive Tag', 'Naruto'],
          ['forehead-protector', 'Headband', 'Naruto'],
          ['straw-hat', 'Straw Hat', 'One Piece'],
          ['potara', 'Potara Earring', 'Dragon Ball'],
          ['fox-devil', 'Fox Devil', 'Chainsaw Man'],
          ['teleport-crystal', 'Teleport Crystal', 'Sword Art Online'],
          ['puck-crystal', 'Puck Crystal', 'Re:Zero']
        ]
      };
      var manifestById = {}, itemCache = {};
      var p1 = primaryPlayer || player || { name: profileName() || 'You', avatar: profileAvatar() || '' };
      var isRoom = !!(window.GameRooms && window.GameRooms.currentRoom && window.GameRooms.currentRoom() && roomSeries);
      var mode = isRoom ? 'room' : (match && match.key === 'relic' ? 'local' : 'bot');
      var mySide = isRoom ? (roomSeries.side === 'host' ? 0 : 1) : 0;
      var viewer = mySide;
      var players;
      if (mode === 'room') {
        players = [
          Object.assign({ name: 'Host', avatar: '' }, roomSeries.host || {}),
          Object.assign({ name: 'Guest', avatar: '' }, roomSeries.guest || {})
        ];
      } else if (mode === 'local') {
        var pOther = (match.players || []).filter(function (p) {
          return p !== primaryPlayer && String(p.id) !== String(primaryPlayer && primaryPlayer.id);
        })[0] || (match.players || [])[1] || { name: 'Player 2', avatar: '' };
        p1 = Object.assign({}, p1);
        players = [p1, pOther];
      } else {
        players = [Object.assign({}, p1), { name: 'Bot', avatar: '', bot: true }];
      }
      players.forEach(function (p, i) {
        if (!p.bot) {
          players[i] = Object.assign({}, p, { avatar: p.avatar || profileAvatar() || '', me: i === mySide });
        }
      });

      var fleets = [null, null];
      var shots = [{}, {}];
      var phase = 'load', turn = 0, selected = -1, busy = false, finished = false;
      var infoText = '', passFor = '', bannerWin = -1, resultSent = false;
      var roomOppReady = false, moveSeq = 0, drag = null;

      function reducedMotion() {
        try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
      }
      function playerAt(side) { return players[side] || { name: 'Player', avatar: '' }; }
      function coord(cell) { return 'ABCDEFGHIJ'.charAt(cell % N) + (Math.floor(cell / N) + 1); }

      /* ---------- fleet & shots ---------- */
      function resolveItem(entry) {
        var id = entry[0];
        if (!itemCache[id]) {
          var meta = manifestById[id] || {};
          var urlPath = '../Assets/items/' + id + '.webp';
          if (typeof window.getAppRoute === 'function') {
            // getAppRoute handles root vs subfolder
            urlPath = window.getAppRoute('Assets/items/' + id + '.webp');
          }
          itemCache[id] = {
            id: id, name: meta.name || entry[1], anime: meta.anime || entry[2] || 'Anime',
            img: new URL(urlPath, location.origin).href,
            remote: meta.source || ''
          };
        }
        return Object.assign({}, itemCache[id]);
      }
      function makeFleet() {
        var fleet = [], used = {};
        [5, 4, 3, 3, 2].forEach(function (len) {
          var pool = shuffle(POOLS[len].slice()), entry = null;
          for (var i = 0; i < pool.length; i++) {
            if (len === 3 && used[pool[i][0]] && pool.length > 1) continue;
            entry = pool[i]; break;
          }
          entry = entry || pool[0];
          used[entry[0]] = 1;
          var item = resolveItem(entry);
          fleet.push({
            id: item.id, name: item.name, anime: item.anime, img: item.img, remote: item.remote,
            len: len, r: null, c: null, horiz: true, cells: [], hits: 0, sunk: false
          });
        });
        return fleet;
      }
      function shipCells(r, c, len, horiz) {
        var out = [];
        for (var k = 0; k < len; k++) out.push(horiz ? r * N + c + k : (r + k) * N + c);
        return out;
      }
      function shipAt(fleet, cell) {
        if (!fleet) return null;
        for (var i = 0; i < fleet.length; i++) if (fleet[i].cells && fleet[i].cells.indexOf(cell) !== -1) return fleet[i];
        return null;
      }
      function canPlace(fleet, ship, r, c, horiz) {
        if (r < 0 || c < 0) return false;
        if (r + (horiz ? 1 : ship.len) > N || c + (horiz ? ship.len : 1) > N) return false;
        var taken = {};
        (fleet || []).forEach(function (s) {
          if (s !== ship && s.r != null && s.cells) s.cells.forEach(function (i) { taken[i] = 1; });
        });
        var cells = shipCells(r, c, ship.len, horiz);
        for (var i = 0; i < cells.length; i++) if (taken[cells[i]]) return false;
        return true;
      }
      function setShipCells(ship, r, c, horiz) {
        ship.r = r; ship.c = c; ship.horiz = !!horiz;
        ship.cells = shipCells(r, c, ship.len, ship.horiz);
      }
      function randomPlaceFleet(fleet) {
        (fleet || []).forEach(function (ship) {
          if (ship.r != null) return;
          var ok = false, tries = 0;
          while (!ok && tries++ < 900) {
            var h = rnd() < 0.5;
            var r = Math.floor(rnd() * N), c = Math.floor(rnd() * N);
            if (canPlace(fleet, ship, r, c, h)) { setShipCells(ship, r, c, h); ok = true; }
          }
        });
      }
      function sunkCount(side) { return (fleets[side] || []).filter(function (s) { return s.sunk; }).length; }
      function fleetDestroyed(fleet) { return !!fleet && fleet.length > 0 && fleet.every(function (s) { return s.sunk; }); }
      function applyShot(side, cell) {
        if (shots[side][cell]) return null;
        var fleet = fleets[side] || [], ship = shipAt(fleet, cell), res;
        if (ship) {
          ship.hits++;
          if (ship.hits >= ship.len) ship.sunk = true;
          res = { hit: true, sunk: ship.sunk, shipIdx: fleet.indexOf(ship) };
        } else res = { hit: false };
        shots[side][cell] = res;
        return res;
      }

      /* ---------- images (real files, remote retry, letter fallback) ---------- */
      function relicArt(item, cls, dead, silhouette) {
        var initial = String((item && item.name) || '?').charAt(0).toUpperCase();
        return '<span class="ag-sb-art ' + (cls || '') + (dead ? ' is-dead' : '') + (silhouette ? ' is-silhouette' : '') + '">' +
          '<img data-sb-img src="' + esc((item && item.img) || '') + '" data-remote="' + esc((item && item.remote) || '') + '" alt="" loading="lazy" decoding="async">' +
          '<b class="ag-sb-art-fb" aria-hidden="true">' + esc(initial) + '</b></span>';
      }
      function wireRelicImages(root) {
        Array.prototype.forEach.call(root.querySelectorAll('img[data-sb-img]:not([data-sb-wired])'), function (img) {
          img.setAttribute('data-sb-wired', '1');
          img.addEventListener('error', function () {
            var remote = img.getAttribute('data-remote');
            if (remote && img.getAttribute('data-sb-tried') !== '1') {
              img.setAttribute('data-sb-tried', '1');
              img.src = remote;
              return;
            }
            if (img.parentNode && img.parentNode.classList) img.parentNode.classList.add('is-broken');
          });
        });
      }

      /* ---------- markup ---------- */
      function statusText() {
        if (phase === 'load') return 'Opening the relic vault…';
        if (phase === 'place') {
          if (mode === 'local' && viewer === 1) return playerAt(1).name + ' — place your relics';
          return 'Deploy: pick a relic, tap it to rotate, then tap or drag it onto your grid.';
        }
        if (phase === 'botplace') return 'Bot is placing relics...';
        if (phase === 'wait') return 'Waiting for ' + playerAt(1 - viewer).name + '…';
        if (phase === 'pass') {
          if (passFor === 'place') return 'Pass the device to ' + playerAt(viewer).name + ' to place relics.';
          return 'Pass the device to ' + playerAt(viewer).name + " — " + playerAt(viewer).name + "'s turn.";
        }
        if (phase === 'battle') {
          if (turn === viewer) return 'YOUR TURN — tap the enemy grid to fire!';
          return mode === 'bot' ? 'BOT is aiming…' : 'Waiting for ' + playerAt(turn).name + '…';
        }
        if (phase === 'over') return bannerWin < 0 ? 'Draw' : playerAt(bannerWin).name + ' wins!';
        return '';
      }
      function defaultInfo() {
        return phase === 'place' ? 'Tap a relic twice or use ROTATE to change its direction.' : 'Tap a hit or miss cell to inspect it.';
      }
      function boardHtml(isOwn, side) {
        var fleet = fleets[side] || [];
        var onSide = shots[side] || {};
        var cells = [];
        for (var i = 0; i < N * N; i++) {
          var cls = 'ag-sb-cell', inner = '', shot = onSide[i], ship = null;
          if (isOwn && fleet.length) {
            ship = shipAt(fleet, i);
            if (ship) {
              cls += ' has-relic' + (ship.hits > 0 ? ' is-damaged' : '') + (ship.sunk ? ' is-sunk' : '');
              inner = relicArt(ship, 'ag-sb-tile-art', ship.sunk, false);
            }
          }
          if (shot) {
            if (shot.hit) {
              cls += ' is-hit' + (shot.sunk ? ' is-destroyed' : '');
              if (!isOwn) {
                var es = fleet[shot.shipIdx];
                if (es) inner = relicArt(es, 'ag-sb-tile-art', shot.sunk, false);
              }
              inner += '<span class="ag-sb-mark ag-sb-mark--hit" aria-hidden="true">✦</span>';
              if (shot.sunk) inner += '<span class="ag-sb-skull" aria-hidden="true">☠</span>';
            } else {
              cls += ' is-miss';
              inner = '<span class="ag-sb-mark ag-sb-mark--miss" aria-hidden="true">✕</span>';
            }
          } else if (!isOwn && phase === 'battle' && turn === viewer && !busy) {
            cls += ' can-fire';
          }
          cells.push('<button type="button" class="' + cls + '" data-sb-cell="' + i + '" ' + (isOwn ? 'data-own="' + i + '"' : 'data-enemy="' + i + '"') +
            ' aria-label="' + (isOwn ? 'Your' : 'Enemy') + ' cell ' + coord(i) + '">' + inner + '</button>');
        }
        var ownSidePlayer = playerAt(side);
        var label = mode === 'bot' ? (isOwn ? 'YOU' : 'BOT') : (ownSidePlayer.name || 'Player');
        var head = '<span class="ag-sb-side-ava">' + agAvaChip(ownSidePlayer, 'ag-sb-ava') + '</span>' +
          '<b>' + esc(label) + '</b><small>' + (isOwn ? 'YOUR GRID' : 'ENEMY GRID') + '</small>';
        var veil = '';
        if (!isOwn) {
          if (mode === 'bot' && (phase === 'place' || phase === 'botplace')) veil = '<div class="ag-sb-board-veil">🤖 Bot is placing relics…</div>';
          else if (mode !== 'bot' && phase === 'place') veil = '<div class="ag-sb-board-veil">Enemy relics are hidden</div>';
        }
        return '<div class="ag-sb-side">' +
          '<div class="ag-sb-side-head">' + head + '</div>' +
          '<div class="ag-sb-board' + (isOwn ? '' : ' ag-sb-board--enemy') + '" id="' + (isOwn ? 'agSbOwn' : 'agSbEnemy') + '">' + cells.join('') + veil + '</div>' +
        '</div>';
      }
      function chipsHtml(side, hideNames) {
        var fleet = fleets[side] || [];
        if (!fleet.length) return '<span class="ag-sb-chip is-empty">—</span>';
        return fleet.map(function (s) {
          var dead = s.sunk, hidden = hideNames && !dead;
          var progress = dead ? '☠' : (hideNames ? (s.hits > 0 ? '×' + s.hits : '') : s.hits + '/' + s.len);
          return '<span class="ag-sb-chip' + (dead ? ' is-dead' : '') + (s.hits > 0 && !dead ? ' is-dmg' : '') + (hidden ? ' is-hidden' : '') + '">' +
            relicArt(s, 'ag-sb-chip-art', dead, hidden) +
            '<b>' + esc(hidden ? '???' : s.name) + '</b><i>' + progress + '</i></span>';
        }).join('');
      }
      function barsHtml() {
        var enemySide = 1 - viewer;
        var yk = sunkCount(enemySide), rk = sunkCount(viewer);
        return '<div class="ag-sb-bars">' +
          '<div class="ag-sb-bar"><span class="ag-sb-bar-k">YOUR RELICS<br>' + Math.max(0, 5 - rk) + ' LEFT</span><div class="ag-sb-chips">' + chipsHtml(viewer, false) + '</div></div>' +
          '<div class="ag-sb-bar"><span class="ag-sb-bar-k">ENEMY RELICS<br>' + Math.max(0, 5 - yk) + ' LEFT</span><div class="ag-sb-chips">' + chipsHtml(enemySide, true) + '</div></div>' +
        '</div>';
      }
      function trayHtml() {
        var fleet = fleets[viewer] || [];
        return '<div class="ag-sb-tray" role="group" aria-label="Relic tray">' + fleet.map(function (s, i) {
          var placed = s.r != null, sel = selected === i;
          return '<button type="button" class="ag-sb-tray-item' + (sel ? ' is-selected' : '') + (placed ? ' is-placed' : '') + '" data-tray="' + i + '" aria-pressed="' + (sel ? 'true' : 'false') + '" aria-label="' + esc(s.name + ', ' + s.len + ' cells') + '">' +
            relicArt(s, 'ag-sb-tray-art', false, !sel && !placed) +
            '<b>' + esc(s.name) + '</b><small>1×' + s.len + (placed ? ' ✓' : '') + '</small></button>';
        }).join('') + '</div>';
      }
      function controlsHtml() {
        var allPlaced = !!fleets[viewer] && fleets[viewer].every(function (s) { return s.r != null; });
        return '<div class="ag-sb-controls">' +
          '<button type="button" class="ag-sb-ctl" data-sb-act="rotate">⟳ ROTATE</button>' +
          '<button type="button" class="ag-sb-ctl" data-sb-act="random">🎲 RANDOM</button>' +
          '<button type="button" class="ag-sb-ctl is-save" data-sb-act="save"' + (allPlaced ? '' : ' disabled aria-disabled="true"') + '>✅ SAVE</button>' +
        '</div>';
      }
      function bannerHtml() {
        var youWin = bannerWin === viewer;
        var title = bannerWin < 0 ? 'DRAW' : (mode === 'bot' ? (bannerWin === 0 ? 'VICTORY!' : 'DEFEAT')
          : (youWin ? 'VICTORY!' : playerAt(bannerWin).name.toUpperCase() + ' WINS!'));
        var sub = bannerWin < 0 ? 'No relics left standing.'
          : (youWin ? 'You sank all 5 enemy relics.' : playerAt(bannerWin).name + ' sank all 5 relics first.');
        return '<div class="ag-sb-banner" role="status">' +
          '<div class="ag-sb-banner-avas">' +
            '<span class="ag-sb-banner-side' + (bannerWin === 0 ? ' is-win' : '') + '">' + agAvaChip(playerAt(0), 'ag-sb-ava') + '<b>' + esc(playerAt(0).name) + '</b></span>' +
            '<em>VS</em>' +
            '<span class="ag-sb-banner-side' + (bannerWin === 1 ? ' is-win' : '') + '">' + agAvaChip(playerAt(1), 'ag-sb-ava') + '<b>' + esc(playerAt(1).name) + '</b></span>' +
          '</div>' +
          '<div class="ag-sb-banner-title">' + esc(title) + '</div>' +
          '<div class="ag-sb-banner-sub">' + esc(sub) + ' · Score ' + sunkCount(1) + ' – ' + sunkCount(0) + '</div>' +
          '<div class="ag-sb-banner-actions">' +
            '<button type="button" class="ag-sb-ctl is-save" data-sb-act="replay">🔁 REPLAY</button>' +
            '<button type="button" class="ag-sb-ctl" data-sb-act="banner-exit">✕ EXIT</button>' +
          '</div>' +
        '</div>';
      }
      function render() {
        if (!api.stage) return;
        var enemySide = 1 - viewer;
        var html = '<div class="ag-sb ag-sb--' + phase + '" id="agSbRoot">' +
          '<div class="ag-sb-top">' +
            '<button type="button" class="ag-sb-exit" data-sb-act="exit">✕ EXIT</button>' +
            '<div class="ag-sb-score">' +
              '<span class="ag-sb-score-side is-you">' + agAvaChip(playerAt(viewer), 'ag-sb-ava') + '<b>' + esc(playerAt(viewer).name) + '</b><i>' + sunkCount(enemySide) + '</i></span>' +
              '<em>–</em>' +
              '<span class="ag-sb-score-side is-rival"><i>' + sunkCount(viewer) + '</i><b>' + esc(playerAt(enemySide).name) + '</b>' + agAvaChip(playerAt(enemySide), 'ag-sb-ava') + '</span>' +
            '</div>' +
            '<button type="button" class="ag-sb-help" data-sb-act="help">? RULES</button>' +
          '</div>' +
          '<div class="ag-sb-status" id="agSbStatus" aria-live="polite">' + esc(statusText()) + '</div>' +
          '<div class="ag-sb-grids">' + boardHtml(true, viewer) + boardHtml(false, enemySide) + '</div>' +
          barsHtml() +
          (phase === 'place' ? trayHtml() + controlsHtml() : '') +
          (phase === 'pass' ? '<div class="ag-sb-pass"><button type="button" class="ag-btn ag-btn--go" data-sb-act="pass">' + (passFor === 'place' ? 'START PLACEMENT' : 'CONTINUE') + ' ▸</button></div>' : '') +
          (phase === 'over' ? bannerHtml() : '') +
          '<div class="ag-sb-info" id="agSbInfo">' + esc(infoText || defaultInfo()) + '</div>' +
        '</div>';
        api.stage.innerHTML = html;
        wireRelicImages(api.stage);
      }

      /* ---------- placement interactions ---------- */
      function ownBoardCellAt(x, y) {
        var elem = document.elementFromPoint(x, y);
        if (!elem || !elem.closest) return null;
        var cell = elem.closest('[data-own]');
        if (!cell || !api.stage.contains(cell)) return null;
        return cell;
      }
      function placePos(ship, idx) {
        var r = Math.floor(idx / N), c = idx % N, h = ship.horiz;
        r = Math.max(0, Math.min(r, N - (h ? 1 : ship.len)));
        c = Math.max(0, Math.min(c, N - (h ? ship.len : 1)));
        return { r: r, c: c, h: h, valid: canPlace(fleets[viewer], ship, r, c, h), cells: shipCells(r, c, ship.len, h) };
      }
      function clearPreview() {
        Array.prototype.forEach.call(api.stage.querySelectorAll('.ag-sb-cell.is-preview,.ag-sb-cell.is-preview-bad'), function (c) {
          c.classList.remove('is-preview'); c.classList.remove('is-preview-bad');
        });
      }
      function paintPreview(preview) {
        clearPreview();
        if (!preview || !preview.cells) return;
        preview.cells.forEach(function (i) {
          var cell = api.stage.querySelector('[data-own="' + i + '"]');
          if (cell) cell.classList.add(preview.valid ? 'is-preview' : 'is-preview-bad');
        });
      }
      function rotateShip(ship) {
        var nh = !ship.horiz;
        if (ship.r != null) {
          var r = Math.max(0, Math.min(ship.r, N - (nh ? 1 : ship.len)));
          var c = Math.max(0, Math.min(ship.c, N - (nh ? ship.len : 1)));
          if (canPlace(fleets[viewer], ship, r, c, nh)) {
            setShipCells(ship, r, c, nh);
            infoText = ship.name + ' rotated.';
          } else infoText = 'No room to rotate ' + ship.name + ' here.';
        } else {
          ship.horiz = nh;
          infoText = ship.name + ' will lie ' + (nh ? 'sideways' : 'up-down') + '.';
        }
      }
      function onDown(e) {
        if (phase !== 'place' || !(window.PointerEvent)) return;
        if (e.button != null && e.button !== 0) return;
        var elem = e.target && e.target.closest ? e.target.closest('[data-tray],[data-own]') : null;
        if (!elem || !api.stage.contains(elem)) return;
        var fleet = fleets[viewer] || [];
        var shipIdx = -1, from = '', tapCell = null, ship = null;
        if (elem.hasAttribute('data-tray')) {
          shipIdx = Number(elem.getAttribute('data-tray'));
          ship = fleet[shipIdx];
          from = 'tray';
          if (!ship) return;
        } else {
          tapCell = Number(elem.getAttribute('data-own'));
          ship = shipAt(fleet, tapCell);
          if (ship) {
            shipIdx = fleet.indexOf(ship);
            from = 'grid';
          } else {
            if (selected < 0) return;
            ship = fleet[selected];
            if (!ship) return;
            shipIdx = selected;
            from = 'tapcell';
          }
        }
        drag = { shipIdx: shipIdx, from: from, tapCell: tapCell, moved: false, x0: e.clientX, y0: e.clientY, pid: e.pointerId, preview: null };
        try { elem.setPointerCapture(e.pointerId); } catch (err) {}
        if (e.cancelable) e.preventDefault();
        document.addEventListener('pointermove', onMove);
        document.addEventListener('pointerup', onUp);
        document.addEventListener('pointercancel', onUp);
      }
      function onMove(e) {
        if (!drag || e.pointerId !== drag.pid) return;
        var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
        if (!drag.moved) {
          if (dx * dx + dy * dy < 36) return;
          drag.moved = true;
        }
        var cell = ownBoardCellAt(e.clientX, e.clientY);
        var ship = fleets[viewer] && fleets[viewer][drag.shipIdx];
        var preview = (cell && ship) ? placePos(ship, Number(cell.getAttribute('data-own'))) : null;
        drag.preview = preview;
        paintPreview(preview);
      }
      function onUp(e) {
        if (!drag || (e && e.pointerId != null && e.pointerId !== drag.pid)) return;
        var d = drag;
        drag = null;
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
        paintPreview(null);
        var ship = fleets[viewer] && fleets[viewer][d.shipIdx];
        if (!ship) return;
        if (!d.moved) {
          if (d.from === 'grid' || d.from === 'tray') {
            if (selected === d.shipIdx) rotateShip(ship);
            else selected = d.shipIdx;
            render();
            return;
          }
          if (d.from === 'tapcell') {
            var pos = d.tapCell != null ? placePos(ship, d.tapCell) : null;
            if (pos && pos.valid) {
              setShipCells(ship, pos.r, pos.c, pos.h);
              selected = d.shipIdx;
              infoText = ship.name + ' placed.';
            } else infoText = 'No room for ' + ship.name + ' there.';
            render();
            return;
          }
          return;
        }
        if (d.preview && d.preview.valid) {
          setShipCells(ship, d.preview.r, d.preview.c, d.preview.h);
          selected = d.shipIdx;
          infoText = ship.name + ' placed.';
        } else if (d.preview) {
          infoText = 'No room for ' + ship.name + ' there.';
        }
        render();
      }

      /* ---------- rules modal ---------- */
      function openRulesModal() {
        var old = document.getElementById('agSbRules');
        if (old && old.parentNode) old.parentNode.removeChild(old);
        var rules = [
          '<b>DEPLOY</b> — Pick a relic in the tray. Tap it again (or tap ROTATE) to change its direction. Tap or drag it onto your grid. RANDOM places all relics; SAVE locks your fleet. Relics never touch each other.',
          '<b>FLEET</b> — 5 relics: 1×5, 1×4, 1×3, 1×3 and 1×2 cells (17 cells). The bot places its fleet behind the "Bot is placing relics..." veil.',
          '<b>TARGET</b> — On your turn, tap a crosshair cell on the enemy grid. Each cell can be fired at once.',
          '<b>HIT / MISS</b> — ✕ marks a miss. A spark marks a hit. When every cell of a relic is hit, it is destroyed and shows ☠ on the enemy bar. Tap any fired cell to inspect it.',
          '<b>TURNS</b> — A hit lets you fire again. A miss passes the turn. You and the bot/rival alternate until one fleet is gone.',
          '<b>SCORING</b> — You score one point for each enemy relic you destroy (5 = victory). Sink all 5 enemy relics first to win.'
        ];
        var m = el('div', 'ag-sb-modal');
        m.id = 'agSbRules';
        m.innerHTML = '<div class="ag-sb-modal-box" role="dialog" aria-modal="true" aria-labelledby="agSbRulesTitle">' +
          '<button type="button" class="ag-sb-modal-x" id="agSbRulesX" aria-label="Close rules">✕</button>' +
          '<div class="ag-sb-modal-title" id="agSbRulesTitle">HOW TO PLAY</div>' +
          '<div class="ag-howto-anim ag-howto-anim--modal" id="agSbRulesAnim"></div>' +
          '<button type="button" class="ag-btn ag-btn--go ag-sb-modal-ok" id="agSbRulesOk">GOT IT</button>' +
        '</div>';
        document.body.appendChild(m);
        var sbAnimHost = m.querySelector('#agSbRulesAnim');
        if (sbAnimHost && window.FardinHowTo) window.FardinHowTo.mount(sbAnimHost, 'relic', { captions: HOWTO.relic || rules });
        function close() {
          if (window.FardinHowTo) window.FardinHowTo.stop(m);
          document.removeEventListener('keydown', onKey);
          if (m.parentNode) m.parentNode.removeChild(m);
        }
        function onKey(ev) { if (ev.key === 'Escape') close(); }
        m.addEventListener('click', function (ev) { if (ev.target === m) close(); });
        document.addEventListener('keydown', onKey);
        var x = m.querySelector('#agSbRulesX'); if (x) x.onclick = close;
        var ok = m.querySelector('#agSbRulesOk'); if (ok) ok.onclick = close;
      }

      /* ---------- flow ---------- */
      function exitGame() {
        clearMiniGameTimers();
        var x = document.getElementById('agGameClose');
        if (x) x.click();
      }
      function sendRoom(payload) {
        if (mode !== 'room' || !window.GameRooms || typeof window.GameRooms.sendGameAction !== 'function') return;
        payload.gameKey = 'relic';
        payload.sequence = moveSeq++;
        window.GameRooms.sendGameAction(payload);
      }
      function finishToResult(then) {
        if (resultSent) { if (typeof then === 'function') then(); return; }
        resultSent = true;
        clearMiniGameTimers();
        if (api.wrap) api.wrap.classList.remove('ag-sb-mode');
        api.stage.onclick = null;
        api.stage.onpointerdown = null;
        api.finish(api.score || 0, 5);
        if (typeof then === 'function') setTimeout(then, 60);
      }
      function trySave() {
        var fleet = fleets[viewer] || [];
        if (!fleet.length || fleet.some(function (s) { return s.r == null; })) {
          infoText = 'Place all 5 relics first.';
          render();
          return;
        }
        if (mode === 'bot') {
          phase = 'botplace';
          infoText = 'Bot is placing relics...';
          selected = -1;
          render();
          scheduleMiniTimeout(function () {
            if (phase !== 'botplace' || finished) return;
            fleets[1] = makeFleet();
            randomPlaceFleet(fleets[1]);
            startBattle();
          }, 950);
          return;
        }
        if (mode === 'local') {
          if (viewer === 0) {
            viewer = 1; phase = 'pass'; passFor = 'place'; selected = 0; infoText = '';
            render();
          } else startBattle();
          return;
        }
        phase = 'wait';
        sendRoom({ type: 'sb-ready', fleet: fleet.map(function (s) {
          return { cells: s.cells.slice(), len: s.len, id: s.id, name: s.name, anime: s.anime };
        }) });
        infoText = 'Waiting for ' + playerAt(1 - viewer).name + ' to place relics...';
        render();
        if (roomOppReady) startBattle();
      }
      function startBattle() {
        if (finished || phase === 'over') return;
        phase = 'battle';
        turn = 0; busy = false; selected = -1;
        viewer = mode === 'room' ? mySide : 0;
        infoText = turn === viewer ? 'Your turn — tap the enemy grid to fire.' : 'Waiting for ' + playerAt(turn).name + '…';
        render();
        maybeBot();
      }
      function fireAnimation(sideName, cell, done) {
        var board = api.stage.querySelector(sideName === 'enemy' ? '#agSbEnemy' : '#agSbOwn');
        var target = board && board.querySelector('[data-sb-cell="' + cell + '"]');
        if (!board || !target || reducedMotion()) { done(); return; }
        var shot = el('span', 'ag-sb-shot');
        var tx = target.offsetLeft + target.offsetWidth / 2;
        var ty = target.offsetTop + target.offsetHeight / 2;
        var fromY = sideName === 'enemy' ? board.clientHeight + 18 : -18;
        shot.style.left = tx + 'px';
        shot.style.top = ty + 'px';
        shot.style.transform = 'translate(-50%,-50%) translate(0,' + (fromY - ty) + 'px)';
        board.appendChild(shot);
        void shot.offsetWidth;
        shot.style.transition = 'transform .26s cubic-bezier(.2,.8,.3,1), opacity .1s .22s';
        shot.style.transform = 'translate(-50%,-50%)';
        shot.style.opacity = '0';
        scheduleMiniTimeout(function () {
          if (shot.parentNode) shot.parentNode.removeChild(shot);
          done();
        }, 290);
      }
      function playerFire(cell) {
        if (phase !== 'battle' || busy || finished || turn !== viewer) return;
        var enemySide = 1 - viewer;
        if (shots[enemySide][cell]) return;
        busy = true;
        render();
        fireAnimation('enemy', cell, function () {
          busy = false;
          if (phase !== 'battle' || finished) return;
          var res = applyShot(enemySide, cell);
          if (!res) { render(); return; }
          if (mode === 'room') sendRoom({ type: 'sb-shot', cell: cell });
          afterShot(viewer, cell, res, enemySide);
        });
      }
      function botPick() {
        var mine = shots[0], adj = [], cand = [];
        Object.keys(mine).forEach(function (k) {
          var s = mine[k];
          if (!s.hit || s.sunk) return;
          var idx = Number(k), r = Math.floor(idx / N), c = idx % N;
          [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(function (rc) {
            if (rc[0] < 0 || rc[0] >= N || rc[1] < 0 || rc[1] >= N) return;
            var ci = rc[0] * N + rc[1];
            if (!mine[ci]) adj.push(ci);
          });
        });
        if (adj.length) return adj[Math.floor(Math.random() * adj.length)];
        for (var i = 0; i < N * N; i++) {
          if (mine[i]) continue;
          if ((Math.floor(i / N) + i % N) % 2 === 0) cand.push(i);
        }
        if (!cand.length) for (var j = 0; j < N * N; j++) if (!mine[j]) cand.push(j);
        return cand.length ? cand[Math.floor(Math.random() * cand.length)] : -1;
      }
      function maybeBot() {
        if (mode !== 'bot' || phase !== 'battle' || finished || busy || turn !== 1) return;
        scheduleMiniTimeout(function () {
          if (mode !== 'bot' || phase !== 'battle' || finished || busy || turn !== 1) return;
          var cell = botPick();
          if (cell < 0) { render(); return; }
          busy = true;
          render();
          fireAnimation('own', cell, function () {
            busy = false;
            if (phase !== 'battle' || finished) return;
            var res = applyShot(0, cell);
            if (!res) { render(); return; }
            afterShot(1, cell, res, 0);
          });
        }, AgBot.delay(650, 1150));
      }
      function afterShot(shooter, cell, res, targetSide) {
        if (res.hit) {
          var ship = (fleets[targetSide] || [])[res.shipIdx];
          infoText = (res.sunk ? '☠️ Destroyed: ' : '💥 Hit: ') + (ship ? ship.name + ' · ' + ship.anime : 'relic') +
            ' at ' + coord(cell) + (targetSide === viewer ? ' (your fleet)' : '');
        } else infoText = '✕ Miss at ' + coord(cell) + '.';
        if (fleetDestroyed(fleets[targetSide])) { endGame(shooter); return; }
        if (res.hit) {
          render();
          if (mode === 'bot' && shooter === 1) maybeBot();
          return;
        }
        turn = 1 - turn;
        if (mode === 'local') {
          viewer = turn; phase = 'pass'; passFor = 'battle';
          render();
          return;
        }
        render();
        if (mode === 'bot' && turn === 1) maybeBot();
      }
      function endGame(winnerSide) {
        if (finished) return;
        finished = true; phase = 'over'; busy = false; bannerWin = winnerSide;
        var localSide = mode === 'room' ? mySide : 0;
        var myKills = sunkCount(1 - localSide);
        var won = winnerSide === localSide;
        api.score = won ? 5 : myKills;
        recordHistory(api, {
          question: 'Anime Relic Sea Battle (' + (mode === 'bot' ? 'vs Bot' : mode === 'room' ? 'Online' : 'Friend') + ')',
          yourAnswer: (won ? 'Victory' : 'Defeat') + ' · ' + playerAt(winnerSide).name + ' sank ' + sunkCount(1 - winnerSide) + ' relics · ' + myKills + ' – ' + sunkCount(localSide),
          correctAnswer: 'Destroy all 5 enemy relics first',
          correct: won, skipped: false
        });
        if (mode === 'local') { match = null; player = primaryPlayer || player; }
        roomGameAction = null;
        render();
        scheduleMiniTimeout(function () { finishToResult(); }, 2200);
      }
      function inspectShot(side, cell) {
        if (cell == null || isNaN(cell)) return;
        var shot = shots[side] && shots[side][cell];
        if (!shot) return;
        if (!shot.hit) infoText = (side === viewer ? 'Your' : 'Enemy') + ' shot missed at ' + coord(cell) + '.';
        else {
          var ship = (fleets[side] || [])[shot.shipIdx];
          if (ship) infoText = (shot.sunk ? '☠️ Destroyed: ' : '💥 Hit: ') + ship.name + ' (' + ship.anime + ') · ' + ship.hits + '/' + ship.len + ' cells' + (side === viewer ? ' · your relic' : '');
        }
        render();
      }

      /* ---------- remote (online) hooks ---------- */
      function applyRemoteReady(fleetData) {
        if (mode !== 'room' || !Array.isArray(fleetData)) return;
        var opp = 1 - viewer;
        fleets[opp] = fleetData.map(function (raw) {
          var id = String(raw.id || '');
          var meta = manifestById[id] || {};
          var entry = null;
          Object.keys(POOLS).forEach(function (len) {
            POOLS[len].forEach(function (e) { if (e[0] === id) entry = e; });
          });
          var item = resolveItem(entry || [id || 'relic', raw.name || 'Relic', raw.anime || 'Anime']);
          var ship = {
            id: item.id, name: meta.name || raw.name || item.name, anime: meta.anime || raw.anime || item.anime,
            img: item.img, remote: item.remote, len: Number(raw.len) || (raw.cells && raw.cells.length) || 2,
            r: null, c: null, horiz: true, cells: Array.isArray(raw.cells) ? raw.cells.slice() : [], hits: 0, sunk: false
          };
          return ship;
        });
        roomOppReady = true;
        if (phase === 'wait') startBattle();
      }
      function applyRemoteShot(cell) {
        if (mode !== 'room' || phase !== 'battle' || finished) return;
        if (cell == null || isNaN(cell) || shots[viewer][cell]) return;
        var res = applyShot(viewer, cell);
        if (!res) return;
        afterShot(1 - viewer, cell, res, viewer);
      }
      function onStageClick(e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-sb-act],[data-enemy],[data-own]') : null;
        if (!t || !api.stage.contains(t)) return;
        var act = t.getAttribute('data-sb-act');
        if (act === 'help') { openRulesModal(); return; }
        if (phase === 'over') {
          if (act === 'replay') finishToResult(function () { var b = document.getElementById('agAgain'); if (b) b.click(); });
          else if (act === 'banner-exit') finishToResult(function () { var b = document.getElementById('agBackHub'); if (b) b.click(); });
          else if (act === 'exit') exitGame();
          return;
        }
        if (act === 'exit') { exitGame(); return; }
        if (phase === 'place') {
          if (act === 'rotate') {
            var sel = selected >= 0 && fleets[viewer] ? fleets[viewer][selected] : null;
            if (!sel && fleets[viewer] && fleets[viewer].length) { sel = fleets[viewer][0]; selected = 0; }
            if (sel) { rotateShip(sel); render(); }
            return;
          }
          if (act === 'random') {
            randomPlaceFleet(fleets[viewer]); selected = -1;
            infoText = 'Relics auto-placed. Tap SAVE to lock your fleet.';
            render();
            return;
          }
          if (act === 'save') { trySave(); return; }
          return;
        }
        if (phase === 'pass' && act === 'pass') {
          phase = passFor === 'place' ? 'place' : 'battle';
          if (phase === 'place') { selected = 0; infoText = ''; }
          render();
          if (phase === 'battle') maybeBot();
          return;
        }
        if (phase === 'battle') {
          if (t.hasAttribute('data-enemy')) {
            var cell = Number(t.getAttribute('data-enemy'));
            if (turn === viewer && !busy && !shots[1 - viewer][cell]) playerFire(cell);
            else inspectShot(1 - viewer, cell);
            return;
          }
          if (t.hasAttribute('data-own')) inspectShot(viewer, Number(t.getAttribute('data-own')));
        }
      }
      function onStartPlacement() {
        if (!api.stage || !api.stage.isConnected) return;
        if (mode === 'room') {
          fleets[mySide] = makeFleet();
          viewer = mySide;
        } else {
          fleets[0] = makeFleet();
          fleets[1] = makeFleet();
          viewer = 0;
        }
        phase = 'place'; selected = 0; infoText = ''; turn = 0;
        render();
      }

      api.round = 1; api.rounds = 1; api.score = 0;
      if (api.wrap) api.wrap.classList.add('ag-sb-mode');
      roundHead(api, '');
      api.stage.onclick = onStageClick;
      api.stage.onpointerdown = onDown;
      if (mode === 'room') {
        roomGameAction = function (event) {
          if (!event || event.gameKey !== 'relic') return;
          if (event.type === 'sb-ready') applyRemoteReady(event.fleet);
          else if (event.type === 'sb-shot') applyRemoteShot(Number(event.cell));
        };
      } else roomGameAction = null;
      render();
      var relicManifestUrl;
      try { 
        var path = '../Assets/items/manifest.json';
        if (typeof window.getAppRoute === 'function') {
           path = window.getAppRoute('Assets/items/manifest.json');
        }
        relicManifestUrl = new URL(path, location.origin).href; 
      }
      catch (e) { relicManifestUrl = '../Assets/items/manifest.json'; }
      fetch(relicManifestUrl, { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (data) {
          ((data && data.items) || []).forEach(function (it) { if (it && it.id) manifestById[it.id] = it; });
        })
        .catch(function () {})
        .then(function () { onStartPlacement(); });
    }
    function startLaneDuel() {
      api.round = 0; api.rounds = 5; api.score = 0;
      function next() {
        if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
        showRound(api.key === 'pong' ? 'Pong return' : 'Air hockey');
        var target = Math.random() < .5 ? 'LEFT' : 'RIGHT';
        api.stage.innerHTML =
          '<div class="ag-mini-game"><div class="ag-mini-status">Round ' + api.round + ' · score ' + api.score + '</div>' +
          '<div class="ag-mini-orb">' + (api.key === 'pong' ? '🏓' : '🔴') + '</div>' +
          '<p class="ag-start-note">Predict the incoming lane!</p><div class="ag-mini-controls">' +
            ['LEFT','RIGHT'].map(function (lane) { return '<button class="ag-btn ag-btn--go" data-lane="' + lane + '">' + lane + '</button>'; }).join('') +
          '</div></div>';
        Array.prototype.forEach.call(api.stage.querySelectorAll('[data-lane]'), function (button) {
          button.onclick = function () {
            Array.prototype.forEach.call(api.stage.querySelectorAll('[data-lane]'), function (laneButton) { laneButton.disabled = true; });
            var correct = button.getAttribute('data-lane') === target;
            if (correct) api.score++;
            api.stage.insertAdjacentHTML('beforeend', '<p class="ag-mini-feedback">' + (correct ? 'Clean return!' : 'Missed the lane — it came from ' + target) + '</p>');
            scheduleMiniTimeout(next, 650);
          };
        });
      }
      next();
    }
    function startJutsu() {
      api.round = 0; api.rounds = 5; api.score = 0;
      var signs = ['🪨 Rock', '📄 Paper', '✂️ Scissors'];
      var beats = { '🪨 Rock': '✂️ Scissors', '📄 Paper': '🪨 Rock', '✂️ Scissors': '📄 Paper' };
      function next() {
        if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
        showRound('Hand-sign showdown');
        api.stage.innerHTML = '<div class="ag-mini-game"><div class="ag-mini-status">Round ' + api.round + ' / 5 · wins ' + api.score + '</div>' +
          '<div class="ag-mini-controls">' + signs.map(function (sign) {
            return '<button class="ag-btn" data-sign="' + esc(sign) + '">' + esc(sign) + '</button>';
          }).join('') + '</div></div>';
        Array.prototype.forEach.call(api.stage.querySelectorAll('[data-sign]'), function (button) {
          button.onclick = function () {
            Array.prototype.forEach.call(api.stage.querySelectorAll('[data-sign]'), function (signButton) { signButton.disabled = true; });
            var user = button.getAttribute('data-sign'), cpu = pick(signs);
            var won = beats[user] === cpu, draw = user === cpu;
            if (won) api.score++;
            api.stage.insertAdjacentHTML('beforeend', '<p class="ag-mini-feedback">' +
              (draw ? 'Draw!' : won ? 'Your jutsu wins!' : 'Rival wins this round!') + ' Rival chose ' + esc(cpu) + '</p>');
            scheduleMiniTimeout(next, 650);
          };
        });
      }
      next();
    }
    function startAnimeQuiz() {
      api.round = 0; api.rounds = api.key === 'quote' ? 7 : 5; api.score = 0;
      var pool = famousPool();
      if (api.key === 'quote' && window.EMOJI_SETS) {
        var emojiTitles = Object.keys(window.EMOJI_SETS);
        var emojiPool = pool.filter(function (anime) { return emojiTitles.indexOf(anime.title) !== -1; });
        if (emojiPool.length) pool = emojiPool;
      }
      function next() {
        if (api.round >= api.rounds) return api.finish(api.score, api.rounds);
        showRound(api.key === 'shadowrace' ? 'Silhouette speed race' : api.key === 'quote' ? 'Emoji clue' : 'Bounty clue');
        var answer = pickQuestion(pool, function (item) { return item.title; });
        var genres = answer.genres && answer.genres.length ? answer.genres.slice(0, 2).join(' / ') : 'Anime';
        var emojis = window.EMOJI_SETS && window.EMOJI_SETS[answer.title];
        var clue = api.key === 'shadowrace' ? 'Genres: ' + genres + ' · Year: ' + (answer.seasonYear || 'unknown') :
          api.key === 'quote' ? (emojis ? emojis.join(' ') : '🎭 ' + genres + ' · ✨ ' + String(answer.seasonYear || 'classic')) :
            '💰 Bounty clue: ' + genres + ' · ' + (answer.seasonYear || 'unknown');
        var candidates = choices(pool.map(function (anime) { return anime.title; }), answer.title, 4);
        api.stage.innerHTML = '<div class="ag-mini-game"><div class="ag-mini-status">Round ' + api.round + ' / ' + api.rounds + ' · score ' + api.score + '</div>' +
          '<div class="ag-mini-clue">' + esc(clue) + '</div></div>';
        var buttons = optionsHtml(candidates, answer.title, function (correct, picked) {
          recordHistory(api, {
            question: clue, yourAnswer: picked, correctAnswer: answer.title,
            correct: correct, skipped: false
          });
          if (correct) api.score++;
          api.stage.insertAdjacentHTML('beforeend', '<p class="ag-mini-feedback">' +
            (correct ? 'Correct!' : 'Answer: ' + esc(answer.title)) + '</p>');
          scheduleMiniTimeout(next, 600);
        });
        api.stage.querySelector('.ag-mini-game').appendChild(buttons);
      }
      if (!pool.length) return api.finish(0, api.rounds);
      next();
    }
    function startReflex() {
      api.round = 0; api.rounds = 3; api.score = 0;
      var delay = null, startedAt = 0, active = false;
      function next() {
        if (api.round >= api.rounds) return api.finish(api.score, 9);
        showRound('Kunai reflex');
        active = false;
        api.stage.innerHTML = '<div class="ag-mini-game"><div class="ag-mini-status">Round ' + api.round + ' / 3 · points ' + api.score + '</div>' +
          '<button class="ag-btn ag-btn--go ag-reflex-button">WAIT…</button><div class="ag-mini-feedback">Strike only when the button turns gold.</div></div>';
        var button = api.stage.querySelector('.ag-reflex-button');
        button.onclick = function () {
          if (!active) {
            clearTimeout(delay);
            recordHistory(api, {
              question: 'Kunai reflex round ' + api.round,
              yourAnswer: 'Tapped early', correctAnswer: 'Wait for STRIKE, then tap',
              correct: false, skipped: false
            });
            button.textContent = 'EARLY!';
            button.disabled = true;
            scheduleMiniTimeout(next, 500);
            return;
          }
          active = false;
          var reaction = Date.now() - startedAt;
          var points = reaction < 450 ? 3 : reaction < 800 ? 2 : 1;
          api.score += points;
          recordHistory(api, {
            question: 'Kunai reflex round ' + api.round,
            yourAnswer: reaction + ' ms', correctAnswer: 'Wait for STRIKE, then tap (under 800 ms)',
            correct: reaction < 800, partial: reaction >= 800, skipped: false,
            note: points + ' point' + (points === 1 ? '' : 's') + ' scored.'
          });
          button.textContent = reaction + ' ms';
          button.disabled = true;
          scheduleMiniTimeout(next, 550);
        };
        delay = scheduleMiniTimeout(function () {
          if (!button.isConnected) return;
          active = true; startedAt = Date.now(); button.textContent = '⚡ STRIKE!';
        }, 1100 + Math.random() * 1800);
      }
      next();
    }
    function startMemory() {
      var pool = pickQuestionSet(famousPool().slice(), 6, function (item) { return item.title; });
      if (pool.length < 6) return api.finish(0, 6);
      var deck = shuffle(pool.concat(pool)), open = [], matched = {};
      api.round = 1; api.rounds = 6; api.score = 0;
      function draw() {
        roundHead(api, 'Memory card clash');
        api.stage.innerHTML = '<div class="ag-mini-game"><div class="ag-mini-status">Pairs ' + api.score + ' / 6 · moves ' + api.round + '</div>' +
          '<div class="ag-memory-grid">' + deck.map(function (item, index) {
            var faceUp = matched[index] || open.indexOf(index) !== -1;
            return '<button class="ag-memory-card' + (faceUp ? ' face-up' : '') + '" data-memory="' + index + '"' +
              (matched[index] || open.length >= 2 ? ' disabled' : '') + '>' +
              (faceUp ? esc(item.title) : '?') + '</button>';
          }).join('') + '</div></div>';
        Array.prototype.forEach.call(api.stage.querySelectorAll('[data-memory]'), function (button) {
          button.onclick = function () {
            var index = Number(button.getAttribute('data-memory'));
            if (open.indexOf(index) !== -1 || matched[index]) return;
            open.push(index); draw();
            if (open.length === 2) {
              api.round++;
              var first = open[0], second = open[1];
              if (deck[first].title === deck[second].title) {
                matched[first] = matched[second] = true; open = []; api.score++; draw();
                if (api.score === 6) scheduleMiniTimeout(function () { api.finish(api.score, 6); }, 450);
              } else scheduleMiniTimeout(function () { open = []; draw(); }, 650);
            }
          };
        });
      }
      draw();
    }
    function startTapGame() {
      api.round = 1; api.rounds = 1; api.score = 0;
      roundHead(api, api.key === 'tug' ? 'Chakra tug' : 'Bounty tap');
      var clicks = 0, endAt = Date.now() + (api.key === 'tug' ? 8000 : 10000), cpu = 0;
      var cpuTimer = scheduleMiniInterval(function () { cpu += 1; }, api.key === 'tug' ? 720 : 1000);
      api.stage.innerHTML = '<div class="ag-mini-game"><div class="ag-mini-status" data-tap-time></div>' +
        '<div class="ag-mini-status" data-tap-score></div><button class="ag-btn ag-btn--go ag-tap-target">' +
        (api.key === 'tug' ? 'PULL!' : '💰 TAP TARGET') + '</button></div>';
      var target = api.stage.querySelector('.ag-tap-target');
      var timeNode = api.stage.querySelector('[data-tap-time]');
      var scoreNode = api.stage.querySelector('[data-tap-score]');
      target.onclick = function () {
        clicks++;
        var bomb = api.key === 'bounty' && Math.random() < .22;
        if (bomb) clicks -= 2;
        scoreNode.textContent = (bomb ? '💣 Bomb! ' : '✨ Nice! ') + 'Your power ' + Math.max(0, clicks) + ' · rival ' + cpu;
      };
      var tick = scheduleMiniInterval(function () {
        var remain = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
        timeNode.textContent = remain + ' seconds left';
        if (!remain) {
          clearInterval(tick); clearInterval(cpuTimer);
          api.score = api.key === 'tug'
            ? Math.max(0, Math.min(12, clicks - cpu + 6))
            : Math.max(0, Math.min(15, clicks));
          api.finish(api.score, api.key === 'tug' ? 12 : 15);
        }
      }, 200);
      timeNode.textContent = 'Ready…';
      scoreNode.textContent = 'Your power 0 · rival 0';
    }
  }

  /* ─────────────────────────────────────────── public API */
  var BUILDERS = {
    card: buildCardGame,
    character: buildCharacterGame,
    emoji: buildEmojiGame,
    truefalse: buildTrueFalseGame,
    wordle: buildWordleGame,
    scramble: buildScrambleGame,
    initials: buildInitialsGame,
    memory: buildMemoryGame,
    timeline: buildTimelineGame,
    fight: buildFightGame,
    power: buildPowerGame,
    genre: buildGenreGame,
    dialogue: buildDialogueGame,
    animewords: buildAnimeWordsGame,
    nameanime: buildNameAnimeGame,
    arcade: buildArcadeGame,
    relic: buildRecentMiniGame,
    tug: buildRecentMiniGame,
    kunai: buildRecentMiniGame,
    ttt: buildTicTacToe,
    quote: buildRecentMiniGame,
    relicdash: buildExpandedPlayground,
    auraseal: buildExpandedPlayground,
    twinorb: buildExpandedPlayground,
    runegrid: buildExpandedPlayground,
    ciphergrid: buildExpandedPlayground,
    tenfold: buildExpandedPlayground,
    fatedice: buildExpandedPlayground,
    stampede: buildExpandedPlayground,
    tripleseal: buildExpandedPlayground,
    frameshift: buildExpandedPlayground,
    barrierclash: buildExpandedPlayground,
    quadseal: buildExpandedPlayground
  };

  /* the itch.io arcade - the games are fetched into Data/itch-games.json */
  function buildArcadeGame(api) {
    api.stage.innerHTML = '<div class="ag-start"><div class="ag-start-title">Loading the arcade...</div></div>';
    fetch(new URL('../Data/itch-games.json?v=20261112a', SITE_BASE).href, { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var list = (j && j.games) || [];
        if (!list.length) {
          api.stage.innerHTML = '<div class="ag-start"><div class="ag-start-title">No arcade games yet</div>' +
            '<p class="ag-start-note">The arcade list is built by scripts/fetch-itch-games.js. Run it and push the result.</p></div>';
          return;
        }
        api.games = list;
        api.pick = 0;
        drawArcade(api);
      })
      .catch(function () {
        api.stage.innerHTML = '<div class="ag-start"><div class="ag-start-title">The arcade is offline</div>' +
          '<p class="ag-start-note">The game list could not be loaded. Try again when you are online.</p></div>';
      });
  }

  /* Cabins from the target game onward are still being finished. Change this
     title (or the flag in Data/itch-games.json) to move the marker. */
  var ARCADE_UC_FROM = 'Interact With Me!';
  function arcadeUnderConstruction(g, index, list) {
    if (g && g.underConstruction === true) return true;
    var start = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].title === ARCADE_UC_FROM) { start = i; break; }
    }
    return start >= 0 && index >= start;
  }

  function drawArcade(api) {
    var idx = api.pick % api.games.length;
    var g = api.games[idx];
    var uc = arcadeUnderConstruction(g, idx, api.games);
    api.round = api.pick + 1;
    api.rounds = api.games.length;
    api.stage.innerHTML = roundHead(api, 'Game ' + (api.pick + 1) + ' of ' + api.games.length) +
      '<div class="ag-arcade' + (uc ? ' ag-arcade--uc' : '') + '">' +
        '<div class="ag-arcade-head">' +
          '<a class="ag-arcade-title" href="' + esc(g.url) + '" target="_blank" rel="noopener">' + esc(g.title) + '</a>' +
          (g.source ? '<span class="ag-arcade-src">SOURCE CODE</span>' : '<span class="ag-arcade-tag">' + esc(g.tag || 'itch.io') + '</span>') +
          (uc ? '<span class="ag-uc-chip">UNDER CONSTRUCTION</span>' : '') +
        '</div>' +
        '<p class="ag-arcade-desc">' + esc(g.desc || '') + '</p>' +
        '<div class="ag-arcade-frame">' +
          '<iframe src="' + esc(g.embed) + '" width="100%" height="520" frameborder="0" scrolling="no" allowfullscreen></iframe>' +
          (uc ? '<span class="ag-uc-badge" title="This cabinet is still under construction">Under Construction</span>' : '') +
        '</div>' +
        '<div class="ag-arcade-actions">' +
          '<button class="ag-btn ag-btn--go" id="agArcadeNext">NEXT GAME</button>' +
          '<a class="ag-btn ag-btn--ghost" href="' + esc(g.url) + '" target="_blank" rel="noopener">OPEN ON ITCH.IO</a>' +
        '</div>' +
      '</div>';
    api.stage.querySelector('#agArcadeNext').onclick = function () {
      api.pick++;
      drawArcade(api);
    };
    /* the red strip skips this cabinet and moves to the next one */
    api._answerText = g.title;
    api._onSkip = function () {
      api.pick++;
      skipVerdict(api, api._answerText, drawArcade);
    };
  }

  window.addEventListener('scroll', function () {
    if (document.body.classList.contains('ag-playing')) return;
    var page = document.getElementById('gamesHubContainer');
    if (page && page.style.display === 'block') {
      agHubScrollY = window.scrollY || document.documentElement.scrollTop || 0;
    }
  }, { passive: true });

  window.openGamesHub = openGamesHub;
  window.AnimeGames = {
    open: openGamesHub, close: closeGames, games: GAMES,
    roomGames: GAMES.filter(function (g) { return !!BUILDERS[g.key]; }),
    twoPlayerGames: TWO_PLAYER_GAMES,
    saveScore: saveScore, topScores: topScores, overallBoard: overallBoard,
    boardHtml: boardHtml, readPlayer: readPlayer, buildDb: buildDb,
    openProfileSettings: openProfileSettings,
    _openGameScreen: function (key) {
      ensureLocalPlayer(function () { openGameScreen(key); });
    }, _startGame: startGame,
    _beginMatch: beginMatch, _finishGame: finishGame,
    ensurePlayer: function (done) {
      askPlayerName(function () { if (typeof done === 'function') done(player); });
    },
    startRoomMatch: startRoomMatch,
    fetchCharacters: fetchCharacters
  };

  /* This file loads on demand (see JS/script.js), so DOMContentLoaded may
     have fired already. Build the database now if the page is ready. */
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    buildDb();
  } else {
    document.addEventListener('DOMContentLoaded', function () { buildDb(); });
  }
})();
