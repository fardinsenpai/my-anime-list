/* ==========================================================================
   START YOUR ANIME JOURNEY — full page finder (genre -> length -> matches)
   Data: Data/journey-anime.json (built from the site cards + genre map).
   Watch Now uses the same streaming sites + slug rules as the main site.
   ========================================================================== */
(function () {
  'use strict';

  var LENGTHS = [
    { id: 'big', name: 'Big', icon: '🌌', rule: '100+ episodes',
      desc: 'Big anime. Long journeys with many seasons. Perfect when you want to live in one world for a long time.' },
    { id: 'medium', name: 'Medium / Average', icon: '📺', rule: '25 to 99 episodes',
      desc: 'Average length. A few seasons are enough to tell a full story, and you can finish it in a few weeks.' },
    { id: 'short', name: 'Short', icon: '⚡', rule: '24 episodes or fewer',
      desc: 'Short and fast. One season or less. Great for a quick, complete story between long shows.' }
  ];

  /* genre copy: short card text + "why it fits" + "what it covers" */
  var GENRE_INFO = {
    'Action': {
      desc: 'Fights, battles and big power moments.',
      why: 'You enjoy fast, high-energy scenes. Action fits you because every episode gives you a clear goal: win the fight, protect a friend, or grow stronger.',
      covers: 'Battle shounen, ninja and samurai wars, superpower fighters, tournament arcs and heroic comebacks.'
    },
    'Adventure': {
      desc: 'Travel to new worlds and go on big quests.',
      why: 'You like to explore. Adventure fits you because the story keeps moving to new places, new people and new mysteries.',
      covers: 'Quest stories, island hopping, dungeon crawls, treasure hunts and long travels with a team.'
    },
    'Comedy': {
      desc: 'Laugh out loud with funny characters.',
      why: 'You watch anime to feel good. Comedy fits you because it gives quick laughs, silly situations and a light mood after a busy day.',
      covers: 'School comedies, parodies, gag shows, absurd humour and feel-good slice-of-life jokes.'
    },
    'Sports': {
      desc: 'Team spirit, rivals and big matches.',
      why: 'You love the energy of a match. Sports fits you because it mixes hard work, friendship and last-minute wins.',
      covers: 'Football, volleyball, basketball, boxing, cycling and other sports with intense rivalries.'
    },
    'Isekai': {
      desc: 'A normal person wakes up in another world.',
      why: 'You want an escape. Isekai fits you because you follow a hero from our world who starts fresh and grows strong in a new one.',
      covers: 'Reincarnation stories, summoned heroes, transported students, game worlds and kingdom building.'
    },
    'High School': {
      desc: 'Friendship, clubs, crushes and school life.',
      why: 'You like simple, warm stories. High School fits you because it mixes daily life, young love and growing up.',
      covers: 'School clubs, classroom romance, festivals, first love and coming-of-age stories.'
    },
    'Sci-Fi': {
      desc: 'Future worlds, machines and big ideas.',
      why: 'You like to think. Sci-Fi fits you because it asks big questions about technology, space and what it means to be human.',
      covers: 'Space travel, robots, cyberpunk cities, time travel and future wars.'
    },
    'Dark / Horror': {
      desc: 'Fear, danger and the darker side of people.',
      why: 'You want tension. Dark / Horror fits you because the stakes feel real and the story does not look away from fear.',
      covers: 'Survival games, monsters, curses, psychological horror and brutal action.'
    },
    'Romcom': {
      desc: 'Romance with a big smile.',
      why: 'You enjoy love stories with humour. Romcom fits you because it gives sweet moments and funny misunderstandings in the same episode.',
      covers: 'Crush stories, fake relationships, love triangles and slow-burn couples.'
    },
    'Slice of Life': {
      desc: 'Calm days, warm moments and daily life.',
      why: 'You watch anime to relax. Slice of Life fits you because it is soft, slow and cosy, with no stress.',
      covers: 'City life, cooking, camping, healing stories and everyday friendship.'
    },
    'Historical': {
      desc: 'Old Japan, samurai, wars and legends.',
      why: 'You like the past. Historical fits you because it shows old worlds, warriors and stories with a real sense of time and place.',
      covers: 'Samurai eras, wars, kingdoms, historical dramas and legends with swords.'
    },
    'Psychological': {
      desc: 'Mind games, twists and deep stories.',
      why: 'You like to think one step ahead. Psychological fits you because it plays with truth, motives and clever plans.',
      covers: 'Detectives, mind games, crime, survival tests and deep character studies.'
    },
    'Magical': {
      desc: 'Magic, spells and wonder.',
      why: 'You love fantasy. Magical fits you because it opens a world of spells, magical girls, wands and shining power.',
      covers: 'Magical girls, wizards, academies of magic, curses and enchanted worlds.'
    },
    'Sad': {
      desc: 'Emotional stories that make you cry.',
      why: 'You want a story that stays with you. Sad fits you because it touches your heart and makes every happy moment count.',
      covers: 'Tear-jerker dramas, tragic love, family stories, war dramas and emotional endings.'
    },
    'Overpowered': {
      desc: 'Heroes who are ridiculously strong.',
      why: 'You love big power. Overpowered fits you because you get pure fun: a hero so strong that nothing can stop them.',
      covers: 'Level-up heroes, hidden masters, godlike fighters and one-hit wins.'
    }
  };

  /* same streaming list + slug rules as JS/script.js */
  var WATCH_SITES = [
    { name: 'Hianime', tag: 'SUB', type: 'slug', url: 'https://hianime.dk/', icon: 'H', color: '#6ee7ff' },
    { name: '9anime', tag: 'SUB', type: 'slug', url: 'https://9anime.org.lv/anime/', suffix: '/', search: 'https://9anime.org.lv/?s=', icon: '9', color: '#ff8a3d' },
    { name: 'AniDisk', tag: 'HINDI', type: 'slug', url: 'https://anidisk.org/anime/', icon: 'AD', color: '#ffd700' },
    { name: 'AnimeWorld', tag: 'HINDI', type: 'slug', url: 'https://watchanimeworld.one/series/', icon: 'AW', color: '#7cf29b' },
    { name: 'AnimeVilla', tag: 'HINDI', type: 'slug', url: 'https://animevilla.org/anime/', suffix: '-hindi-dubbed/', icon: 'AV', color: '#ff6b9d' }
  ];
  function watchSlug(title) {
    return String(title || '').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/&/g, ' and ')
      .replace(/['\u2018\u2019`]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
  function buildWatchUrl(site, title) {
    var clean = String(title || '').trim();
    if (site.type !== 'slug') return site.url + encodeURIComponent(clean);
    var slug = watchSlug(clean);
    var links = window.NINEANIME_LINKS;
    if (site.search && links && Object.prototype.hasOwnProperty.call(links, slug)) {
      if (!links[slug]) return site.search + encodeURIComponent(clean);
      slug = links[slug];
    }
    return site.url + slug + (site.suffix || '');
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function lenOf(a) {
    var e = Number(a.eps) || 0;
    if (e >= 100) return 'big';
    if (e >= 25) return 'medium';
    if (e > 0) return 'short';
    return 'medium'; /* unknown episode count: keep it reachable as average */
  }
  function lenLabel(id) {
    for (var i = 0; i < LENGTHS.length; i++) if (LENGTHS[i].id === id) return LENGTHS[i].name;
    return id;
  }

  var state = { genre: '', length: '', filterGenre: '', filterLength: '' };
  var anime = [];
  var genreIcons = {};

  var $ = function (id) { return document.getElementById(id); };
  var panels = { intro: $('jrPanelIntro'), genre: $('jrPanelGenre'), length: $('jrPanelLength'), result: $('jrPanelResult') };

  function showPanel(name) {
    for (var k in panels) {
      if (panels[k]) panels[k].classList.toggle('on', k === name);
    }
    var prog = $('jrProgress');
    if (prog) {
      prog.hidden = name === 'intro';
      var step = name === 'genre' ? 1 : name === 'length' ? 2 : name === 'result' ? 3 : 0;
      Array.prototype.forEach.call(prog.querySelectorAll('.jr-dot'), function (d) {
        var n = Number(d.getAttribute('data-dot'));
        d.classList.toggle('on', n === step);
        d.classList.toggle('done', n < step);
      });
    }
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
  }

  var GENRE_ORDER = ['Action', 'Adventure', 'Comedy', 'Sports', 'Isekai', 'High School', 'Sci-Fi',
    'Dark / Horror', 'Romcom', 'Slice of Life', 'Historical', 'Psychological', 'Magical', 'Sad', 'Overpowered'];

  function buildGenreCards() {
    var wrap = $('jrGenres');
    if (!wrap) return;
    var names = GENRE_ORDER.filter(function (g) { return GENRE_INFO[g]; });
    Object.keys(genreIcons).forEach(function (g) {
      if (names.indexOf(g) === -1 && GENRE_INFO[g]) names.push(g);
    });
    wrap.innerHTML = names.map(function (g) {
      var info = GENRE_INFO[g];
      var count = anime.filter(function (a) { return a.genres.indexOf(g) !== -1; }).length;
      return '<button type="button" class="jr-genre" data-genre="' + esc(g) + '">' +
        '<span class="jr-genre-count">' + count + '</span>' +
        '<span class="jr-genre-icon">' + esc(genreIcons[g] || '✦') + '</span>' +
        '<span class="jr-genre-name">' + esc(g) + '</span>' +
        '<span class="jr-genre-desc">' + esc(info.desc) + '</span>' +
      '</button>';
    }).join('');
    Array.prototype.forEach.call(wrap.querySelectorAll('.jr-genre'), function (btn) {
      btn.onclick = function () {
        state.genre = btn.getAttribute('data-genre');
        Array.prototype.forEach.call(wrap.querySelectorAll('.jr-genre'), function (b) {
          b.classList.toggle('on', b === btn);
        });
        renderGenreDetail();
        var next = $('jrGenreNext');
        if (next) next.disabled = false;
      };
    });
  }

  function renderGenreDetail() {
    var box = $('jrGenreDetail');
    if (!box) return;
    var g = state.genre;
    if (!g || !GENRE_INFO[g]) { box.classList.remove('on'); box.innerHTML = ''; return; }
    var info = GENRE_INFO[g];
    var list = anime.filter(function (a) { return a.genres.indexOf(g) !== -1; });
    var top = list.slice().sort(function (a, b) { return (b.mal || 0) - (a.mal || 0); }).slice(0, 5);
    box.innerHTML =
      '<div class="jr-gd-head"><h3>' + esc(genreIcons[g] || '✦') + ' ' + esc(g) + '</h3>' +
        '<span>' + list.length + ' anime in this genre on the site</span></div>' +
      '<div class="jr-gd-cols">' +
        '<div class="jr-gd-box"><b>WHY IT FITS YOU</b><p>' + esc(info.why) + '</p></div>' +
        '<div class="jr-gd-box"><b>WHAT KIND OF ANIME IT COVERS</b><p>' + esc(info.covers) + '</p></div>' +
        '<div class="jr-gd-box"><b>POPULAR IN THIS GENRE</b><div class="jr-gd-chips">' +
          top.map(function (a) { return '<span class="jr-gd-chip">' + esc(a.title) + '</span>'; }).join('') +
        '</div></div>' +
      '</div>';
    box.classList.add('on');
  }

  function buildLengths() {
    var wrap = $('jrLengths');
    if (!wrap) return;
    wrap.innerHTML = LENGTHS.map(function (l) {
      return '<button type="button" class="jr-length" data-length="' + l.id + '">' +
        '<div class="jr-length-ic">' + l.icon + '</div>' +
        '<div class="jr-length-name">' + esc(l.name) + '</div>' +
        '<div class="jr-length-rule">' + esc(l.rule) + '</div>' +
        '<div class="jr-length-desc">' + esc(l.desc) + '</div>' +
      '</button>';
    }).join('');
    Array.prototype.forEach.call(wrap.querySelectorAll('.jr-length'), function (btn) {
      btn.onclick = function () {
        state.length = btn.getAttribute('data-length');
        Array.prototype.forEach.call(wrap.querySelectorAll('.jr-length'), function (b) {
          b.classList.toggle('on', b === btn);
        });
        var next = $('jrLengthNext');
        if (next) next.disabled = false;
      };
    });
  }

  function filteredMatches() {
    return anime.filter(function (a) {
      if (a.genres.indexOf(state.genre) === -1) return false;
      if (state.filterLength && lenOf(a) !== state.filterLength) return false;
      if (state.filterGenre && a.genres.indexOf(state.filterGenre) === -1) return false;
      return true;
    }).sort(function (a, b) {
      return (b.mal || 0) - (a.mal || 0) || String(a.title).localeCompare(String(b.title));
    });
  }

  function cardHtml(a) {
    var eps = a.eps ? a.eps + ' ep' : 'Episodes N/A';
    var seasons = a.seasons > 1 ? (a.seasons + ' seasons') : '1 season';
    var rate = a.mal ? '★ ' + Number(a.mal).toFixed(1) : '';
    return '<article class="jr-card" data-title="' + esc(a.title) + '">' +
      '<div class="jr-card-poster">' +
        '<img loading="lazy" src="' + esc(a.poster) + '" alt="' + esc(a.title) + ' poster" onerror="this.style.display=\'none\'"/>' +
        '<span class="jr-card-no">#' + esc(a.n) + '</span>' +
        (rate ? '<span class="jr-card-rate">' + esc(rate) + '</span>' : '') +
      '</div>' +
      '<div class="jr-card-info">' +
        '<div class="jr-card-title">' + esc(a.title) + '</div>' +
        '<div class="jr-card-meta">' + esc(eps) + ' · ' + esc(seasons) + ' · ' + esc(lenLabel(lenOf(a))) + '</div>' +
        '<div class="jr-card-genres">' + a.genres.slice(0, 3).map(function (g) {
          return '<span>' + esc(g) + '</span>';
        }).join('') + '</div>' +
        '<button type="button" class="jr-watch" data-watch="' + esc(a.title) + '">▶ Watch Now</button>' +
      '</div>' +
    '</article>';
  }

  function renderFilters() {
    var gRow = $('jrFilterGenres');
    var lRow = $('jrFilterLengths');
    if (gRow) {
      var gs = [''].concat(GENRE_ORDER.filter(function (g) { return GENRE_INFO[g]; }));
      gRow.innerHTML = '<span class="jr-filter-label">GENRE</span>' + gs.map(function (g) {
        var on = (g === '' && !state.filterGenre) || (g === state.filterGenre);
        var label = g === '' ? 'All' : (genreIcons[g] || '') + ' ' + g;
        return '<button type="button" class="jr-chip' + (on ? ' on' : '') + '" data-fgenre="' + esc(g) + '">' + esc(label) + '</button>';
      }).join('');
      Array.prototype.forEach.call(gRow.querySelectorAll('[data-fgenre]'), function (b) {
        b.onclick = function () {
          state.filterGenre = b.getAttribute('data-fgenre');
          renderFilters();
          renderResults();
        };
      });
    }
    if (lRow) {
      var ls = [''].concat(LENGTHS.map(function (l) { return l.id; }));
      lRow.innerHTML = '<span class="jr-filter-label">LENGTH</span>' + ls.map(function (id) {
        var on = (id === '' && !state.filterLength) || (id === state.filterLength);
        var label = id === '' ? 'All' : lenLabel(id);
        return '<button type="button" class="jr-chip' + (on ? ' on' : '') + '" data-flen="' + esc(id) + '">' + esc(label) + '</button>';
      }).join('');
      Array.prototype.forEach.call(lRow.querySelectorAll('[data-flen]'), function (b) {
        b.onclick = function () {
          state.filterLength = b.getAttribute('data-flen');
          renderFilters();
          renderResults();
        };
      });
    }
  }

  function renderResults() {
    var grid = $('jrGrid');
    var sum = $('jrSummary');
    if (!grid) return;
    var list = filteredMatches();
    if (sum) {
      sum.innerHTML = 'Best matches for <b>' + esc(state.genre) + '</b> · <b>' + esc(lenLabel(state.length)) + '</b> size' +
        (state.filterGenre || state.filterLength
          ? ' · filter: ' + esc(state.filterGenre || 'all genres') + ' / ' + esc(state.filterLength ? lenLabel(state.filterLength) : 'all lengths')
          : '') +
        ' · <b>' + list.length + '</b> anime';
    }
    if (!list.length) {
      grid.innerHTML = '<div class="jr-empty">No anime match these filters. Try another genre or length.</div>';
      return;
    }
    grid.innerHTML = list.map(cardHtml).join('');
    Array.prototype.forEach.call(grid.querySelectorAll('[data-watch]'), function (btn) {
      btn.onclick = function (e) {
        e.stopPropagation();
        openWatch(btn.getAttribute('data-watch'));
      };
    });
  }

  /* ---------- Watch Now modal ---------- */
  var lastFocus = null;
  function openWatch(title) {
    var modal = $('jrWatchModal');
    if (!modal) return;
    lastFocus = document.activeElement;
    $('jrWatchTitle').textContent = title;
    $('jrSites').innerHTML = WATCH_SITES.map(function (site) {
      var url = buildWatchUrl(site, title);
      return '<a class="jr-site" style="--sc:' + site.color + '" target="_blank" rel="noopener noreferrer" href="' + esc(url) + '">' +
        '<span class="jr-site-icon">' + esc(site.icon) + '</span>' +
        '<span class="jr-site-name">' + esc(site.name) + '</span>' +
        '<span class="jr-site-tag ' + (site.tag === 'SUB' ? '' : 'hindi') + '">' + esc(site.tag) + '</span>' +
        '<span class="jr-site-go">↗</span>' +
      '</a>';
    }).join('');
    modal.classList.add('on');
    modal.setAttribute('aria-hidden', 'false');
    var x = $('jrWatchClose');
    if (x) setTimeout(function () { try { x.focus(); } catch (e) {} }, 30);
  }
  function closeWatch() {
    var modal = $('jrWatchModal');
    if (!modal) return;
    modal.classList.remove('on');
    modal.setAttribute('aria-hidden', 'true');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  function wire() {
    var start = $('jrStart'); if (start) start.onclick = function () { showPanel('genre'); };
    var backIntro = $('jrBackIntro'); if (backIntro) backIntro.onclick = function () { showPanel('intro'); };
    var gNext = $('jrGenreNext');
    if (gNext) gNext.onclick = function () {
      if (!state.genre) return;
      showPanel('length');
    };
    var backGenre = $('jrBackGenre'); if (backGenre) backGenre.onclick = function () { showPanel('genre'); };
    var lNext = $('jrLengthNext');
    if (lNext) lNext.onclick = function () {
      if (!state.length) return;
      state.filterGenre = '';
      state.filterLength = '';
      renderFilters();
      renderResults();
      showPanel('result');
    };
    var backLen = $('jrBackLength'); if (backLen) backLen.onclick = function () { showPanel('length'); };
    var restart = $('jrRestart');
    if (restart) restart.onclick = function () {
      state.genre = ''; state.length = ''; state.filterGenre = ''; state.filterLength = '';
      Array.prototype.forEach.call(document.querySelectorAll('.jr-genre.on, .jr-length.on'), function (b) { b.classList.remove('on'); });
      var d = $('jrGenreDetail'); if (d) { d.classList.remove('on'); d.innerHTML = ''; }
      if ($('jrGenreNext')) $('jrGenreNext').disabled = true;
      if ($('jrLengthNext')) $('jrLengthNext').disabled = true;
      showPanel('intro');
    };
    var close = $('jrWatchClose'); if (close) close.onclick = closeWatch;
    var modal = $('jrWatchModal');
    if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeWatch(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeWatch();
    });
  }

  function start() {
    wire();
    buildGenreCards();
    buildLengths();
    showPanel('intro');
    fetch('Data/journey-anime.json').then(function (r) { return r.json(); }).then(function (data) {
      anime = (data && data.anime) || [];
      genreIcons = (data && data.genres) || {};
      buildGenreCards();
    }).catch(function () {
      var wrap = $('jrGenres');
      if (wrap) wrap.innerHTML = '<div class="jr-empty">Could not load the anime list. Check your connection and reload the page.</div>';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
