/* ==========================================================================
   START YOUR ANIME JOURNEY — full page finder (genre -> length -> admin pick)
   Data: Data/journey-anime.json (built from the site cards + genre map).

   ADDING A NEW GENRE LATER:
   - any genre tag found on an anime in Data/journey-anime.json, or a key in
     its "genres" icon map, is added to Step 1 automatically;
   - optional text from Fardin's notes/admin data can be placed in
     Data/journey-anime.json as:
       "genreMeta": { "<genre>": { "desc": "...", "why": "...", "covers": "..." } }
       "genreOpinions": { "<genre>": "Admin Opinion text in Title Case" }
   Watch Now uses the same streaming sites + slug rules as the main site.
   ========================================================================== */
(function () {
  'use strict';

  var LENGTHS = [
    { id: 'big', name: 'Big', icon: '🌌', rule: 'Longest of the three picks',
      desc: 'Big anime. A long journey in one world. Best when you want to stay with the same story for a long time.' },
    { id: 'medium', name: 'Medium / Average', icon: '📺', rule: 'Middle of the three picks',
      desc: 'Average length. A few seasons are enough to tell a full story, and you can finish it in a few weeks.' },
    { id: 'short', name: 'Short', icon: '⚡', rule: 'Shortest of the three picks',
      desc: 'Short and fast. Great for a quick, complete story between long shows.' }
  ];

  /* full catalog: display genre -> hub genre data name, description, why/covers,
     Fardin's Title-Case Admin Opinion, and the three core picks. */
  var DEFAULT_OPINION = 'A Strong Recommendation For You; You Can Watch It Right Now.';
  var RECS = {
    'Action': {
      dataGenre: 'Action', icon: '⚔',
      desc: 'Fights, battles and big power moments.',
      why: 'You enjoy fast, high-energy scenes. Action fits you because every episode gives you a clear goal: win the fight, protect a friend, or grow stronger.',
      covers: 'Battle shounen, ninja wars, superpower fighters, hand-to-hand combat and heroic comebacks.',
      opinion: 'Action Anime Should Not Rely Only On Fighting; It Needs A Strong Storyline, Which Rarely Builds In 10-20 Episodes, So You Need To Watch Longer Series. If You Are Used To American Animation, Try To Be Hero X (Short With A Strong Storyline). For Hand-To-Hand Combat, Watch Baki Hanma Or Wind Breaker.',
      picks: ['Naruto', 'Bleach', 'Black Clover']
    },
    'Adventure': {
      dataGenre: 'Adventure', icon: '🗺',
      desc: 'Travel to new worlds and go on big quests.',
      why: 'You like to explore. Adventure fits you because the story keeps moving to new places, new people and new mysteries.',
      covers: 'Quest stories, sea voyages, dungeon crawls, treasure hunts and long travels with a team.',
      opinion: "This Genre Captures The True Spirit Of Anime. I Do Not Usually Recommend One Piece To Newer Viewers Because It Is Too Long—Start With Frieren: Beyond Journey's End Instead.",
      picks: ['One Piece', 'Hunter x Hunter', "Frieren: Beyond Journey's End"]
    },
    'Comedy': {
      dataGenre: 'Comedy', icon: '🃏',
      desc: 'Laugh out loud with funny characters.',
      why: 'You watch anime to feel good. Comedy fits you because it gives quick laughs, silly situations and a light mood after a busy day.',
      covers: 'School comedies, parodies, gag shows, absurd humour and feel-good jokes.',
      opinion: DEFAULT_OPINION,
      picks: ['Gintama', 'Mashle: Magic and Muscles', 'Spy x Family']
    },
    'Isekai': {
      dataGenre: 'Isekai', icon: '🌌',
      desc: 'A normal person wakes up in another world.',
      why: 'You want an escape. Isekai fits you because you follow a hero from our world who starts fresh and grows strong in a new one.',
      covers: 'Reincarnation stories, summoned heroes, transported students, game worlds and kingdom building.',
      opinion: 'Isekai Anime Are Usually Quite Short, So Here I Recommend A Longer One. Trust Me—You Will Really Enjoy It.',
      picks: ['That Time I Got Reincarnated as a Slime (Tensura)', 'Welcome to Demon School! Iruma-kun', 'Tsukimichi: Moonlit Fantasy']
    },
    'Rom-Com': {
      dataGenre: 'Romcom', icon: '💕',
      desc: 'Romance with a big smile.',
      why: 'You enjoy love stories with humour. Rom-Com fits you because it gives sweet moments and funny misunderstandings in the same episode.',
      covers: 'Crush stories, fake relationships, love triangles and slow-burn couples.',
      opinion: DEFAULT_OPINION,
      picks: ['Horimiya', "Komi Can't Communicate", 'Tomo-chan Is a Girl!']
    },
    'High-School': {
      dataGenre: 'High School', icon: '🏫',
      desc: 'Friendship, clubs, crushes and school life.',
      why: 'You like simple, warm stories with young energy. High-School fits you because it mixes daily life, competition, young love and growing up.',
      covers: 'School clubs, cooking battles, classroom secrets, festivals and coming-of-age stories.',
      opinion: 'Trust Me On This—Food Wars! Shokugeki No Soma Is A Legendary Anime Even With Its Fanservice. Its Story, Animation, And Character Depth Are Next Level, And As A Complete Series You Can Watch It Now In Hindi/Urdu Dub.',
      picks: ['Food Wars! Shokugeki no Soma', 'Assassination Classroom', 'Wind Breaker']
    },
    'Dark/Horror': {
      dataGenre: 'Dark / Horror', icon: '💀',
      desc: 'Fear, danger and the darker side of people.',
      why: 'You want tension. Dark/Horror fits you because the stakes feel real and the story does not look away from fear.',
      covers: 'Survival games, monsters, curses, psychological horror and brutal action.',
      opinion: DEFAULT_OPINION,
      picks: ['Attack on Titan', 'Lord of Mysteries', 'Uzumaki']
    },
    'Slice of Life': {
      dataGenre: 'Slice of Life', icon: '🌸',
      desc: 'Calm days, warm moments and daily life.',
      why: 'You watch anime to relax. Slice of Life fits you because it is soft, warm and cosy, with no stress.',
      covers: 'City life, music, camping, healing stories and everyday friendship.',
      opinion: 'Slice Of Life Is Always Enjoyable In Shorter Runs, So Pick Any Of My Three Length-Based Recommendations.',
      picks: ['Your Lie in April', 'ReLIFE', 'Zom 100: Bucket List of the Dead']
    },
    'Historical': {
      dataGenre: 'Historical', icon: '📜',
      desc: 'Old Japan, samurai, wars and legends.',
      why: 'You like the past. Historical fits you because it shows old worlds, warriors and stories with a real sense of time and place.',
      covers: 'Samurai eras, sword masters, wars, kingdoms and legends of old Japan.',
      opinion: DEFAULT_OPINION,
      picks: ['Demon Slayer', 'Rurouni Kenshin', 'The Elusive Samurai']
    },
    'Sports': {
      dataGenre: 'Sports', icon: '🏆',
      desc: 'Team spirit, rivals and big matches.',
      why: 'You love the energy of a match. Sports fits you because it mixes hard work, friendship and last-minute wins.',
      covers: 'Football, volleyball, racing, boxing and other sports with intense rivalries.',
      opinion: 'This Is My Favorite Genre, So Here Is An Honest Take: For Football, Watch Blue Lock And Aoashi; For Racing, Watch MF Ghost; And Haikyu!! Remains The Father Of All Sports Anime.',
      picks: ['Haikyu!!', 'MF Ghost', 'Blue Lock']
    },
    'Psychological': {
      dataGenre: 'Psychological', icon: '🧠',
      desc: 'Mind games, twists and deep stories.',
      why: 'You like to think one step ahead. Psychological fits you because it plays with truth, motives and clever plans.',
      covers: 'Detectives, mind games, crime, survival tests and deep character studies.',
      opinion: DEFAULT_OPINION,
      picks: ['Classroom of the Elite', 'Death Note', 'Liar Game']
    },
    'Overpowered': {
      dataGenre: 'Overpowered', icon: '💥',
      desc: 'Heroes who are ridiculously strong.',
      why: 'You love big power. Overpowered fits you because you get pure fun: a hero so strong that nothing can stop them.',
      covers: 'Level-up heroes, hidden masters, godlike fighters and one-hit wins.',
      opinion: 'My Favorite Genre—Honestly, It Is Hard To Pick Just One. You Can Watch That Time I Got Reincarnated As A Slime (Tensura), Overlord, My Instant Death Ability Is So Overpowered, No One In This Other World Stands A Chance Against Me!, The Misfit Of Demon King Academy, Mashle: Magic And Muscles, Or The Eminence In Shadow. Out Of My Three Core Picks, Finish Everything In The Overpowered Genre—OP Means OP.',
      picks: ['The Daily Life of the Immortal King', 'One-Punch Man', 'My Instant Death Ability Is So Overpowered, No One in This Other World Stands a Chance Against Me!']
    },
    'Sad': {
      dataGenre: 'Sad', icon: '😢',
      desc: 'Emotional stories that make you cry.',
      why: 'You want a story that stays with you. Sad fits you because it touches your heart and makes every happy moment count.',
      covers: 'Tear-jerker dramas, tragic love, family stories and emotional endings.',
      opinion: 'I Never Set Out To Watch An Anime Knowing It Is Sad, So This Genre Feels Compact Here, But You Must Watch Your Lie In April, Oshi No Ko, And Erased To See What Anime Can Do.',
      picks: ['Oshi no Ko', 'Assassination Classroom', 'Erased']
    },
    'Magical': {
      dataGenre: 'Magical', icon: '✨',
      desc: 'Magic, spells and wonder.',
      why: 'You love fantasy. Magical fits you because it opens a world of spells, wizards, academies of magic and shining power.',
      covers: 'Guilds of wizards, magic academies, curses, enchanted worlds and heroes with strange powers.',
      opinion: 'This Genre Has A Huge Catalog; I Placed My Personal Favorites Here.',
      picks: ['Fairy Tail', 'My Hero Academia', 'Overlord']
    },
    'Sci-Fi': {
      dataGenre: 'Sci-Fi', icon: '🚀',
      desc: 'Future worlds, machines and big ideas.',
      why: 'You like to think. Sci-Fi fits you because it asks big questions about technology, science and the future.',
      covers: 'Space travel, robots, cyberpunk cities, time jumps and future wars.',
      opinion: DEFAULT_OPINION,
      picks: ['Dr. Stone', 'Sword Art Online', 'Cyberpunk: Edgerunners']
    }
  };

  /* extra opinion text that matches a hub genre name when it is added later */
  var GENRE_OPINION_ALIASES = {
    'Romance': 'Romance Is Always Enjoyable In Shorter Runs, So Pick Any Of My Three Length-Based Recommendations.',
    'History': 'A Strong Recommendation For You; You Can Watch It Right Now.',
    'Si-Fi': 'A Strong Recommendation For You; You Can Watch It Right Now.'
  };

  /* same streaming list + slug rules as JS/script.js */
  var WATCH_SITES = [
    { name: 'Hianime', tag: 'SUB', type: 'slug', url: 'https://hianime.dk/', icon: 'H', logo: 'Assets/hi-logo.png', color: '#6ee7ff' },
    { name: '9anime', tag: 'SUB', type: 'slug', url: 'https://9anime.org.lv/anime/', suffix: '/', search: 'https://9anime.org.lv/?s=', icon: '9', logo: 'Assets/9-logo.png', color: '#ff8a3d' },
    { name: 'AniDisk', tag: 'HINDI', type: 'slug', url: 'https://anidisk.org/anime/', icon: 'AD', logo: 'Assets/AniDisk-logo.png', color: '#ffd700' },
    { name: 'AnimeWorld', tag: 'HINDI', type: 'slug', url: 'https://watchanimeworld.one/series/', icon: 'AW', color: '#7cf29b' },
    { name: 'AnimeVilla', tag: 'HINDI', type: 'slug', url: 'https://animevilla.org/anime/', suffix: '-hindi-dubbed/', icon: 'AV', logo: 'Assets/animevilla-logo.webp', wide: true, color: '#ff6b9d' }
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
  function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function normTitle(s) {
    return String(s == null ? '' : s).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function epsOf(a) { return Number(a && a.eps) || 0; }
  function lenLabel(id) {
    for (var i = 0; i < LENGTHS.length; i++) if (LENGTHS[i].id === id) return LENGTHS[i].name;
    return id;
  }

  var state = { genre: '', length: '', activeTitle: '', activeOpinionGenre: '' };
  var anime = [];
  var genreIcons = {};
  var dataExtra = {}; /* genreMeta + genreOpinions from Data/journey-anime.json */
  var LIST = [];      /* built list of genres in display order */
  var REC_BY_GENRE = {}; /* display genre -> rec */
  var REC_BY_DATA = {};  /* hub data genre name -> rec */
  var ANIME_BY_NORM = {};
  var LINK_TITLES = [];  /* titles that become clickable links inside opinions */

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

  function findAnime(title) {
    var k = normTitle(title);
    if (ANIME_BY_NORM[k]) return ANIME_BY_NORM[k];
    /* light fallback: ignore a trailing "(...)" tag or a missing colon */
    var base = k.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
    if (ANIME_BY_NORM[base]) return ANIME_BY_NORM[base];
    for (var i = 0; i < anime.length; i++) {
      var n = normTitle(anime[i].title).replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
      if (n === base) return anime[i];
    }
    return null;
  }

  function makeRec(genre, src) {
    var rec = {
      genre: genre,
      dataGenre: src.dataGenre || genre,
      icon: src.icon || genreIcons[src.dataGenre || genre] || genreIcons[genre] || '✦',
      desc: src.desc || (dataExtra.meta[genre] && dataExtra.meta[genre].desc) || 'More stories from this genre in the hub.',
      why: src.why || (dataExtra.meta[genre] && dataExtra.meta[genre].why) || '',
      covers: src.covers || (dataExtra.meta[genre] && dataExtra.meta[genre].covers) || '',
      opinion: src.opinion || dataExtra.opinions[genre] || GENRE_OPINION_ALIASES[genre] || DEFAULT_OPINION,
      pickTitles: (src.picks || []).slice(),
      picks: [],
      extras: !src.picks
    };
    if (!rec.why) {
      rec.why = 'You picked ' + genre + '. ' + rec.desc + ' This genre fits you because every story here gives you the same kind of feeling, told in a different world.';
    }
    if (!rec.covers) {
      rec.covers = 'Every ' + genre + ' title in Fardin\'s list, from the longest series to the shortest one.';
    }
    return rec;
  }

  function buildRecs() {
    LIST = [];
    REC_BY_GENRE = {};
    REC_BY_DATA = {};
    Object.keys(RECS).forEach(function (g) {
      var r = makeRec(g, RECS[g]);
      LIST.push(r);
      REC_BY_GENRE[g] = r;
      REC_BY_DATA[normTitle(r.dataGenre)] = r;
    });

    function addExtra(name) {
      if (!name) return;
      var n = normTitle(name);
      if (!n || REC_BY_GENRE[name] || REC_BY_DATA[n]) return;
      var r = makeRec(name, { dataGenre: name, picks: null });
      LIST.push(r);
      REC_BY_GENRE[name] = r;
      REC_BY_DATA[n] = r;
    }
    /* genres in the hub icon list, genreMeta from notes/admin data, then any genre tag on an anime */
    Object.keys(genreIcons).forEach(addExtra);
    Object.keys(dataExtra.meta).forEach(addExtra);
    Object.keys(dataExtra.opinions).forEach(addExtra);
    anime.forEach(function (a) {
      (a.genres || []).forEach(addExtra);
    });

    /* resolve picks and sort longest -> shortest (Big, Medium, Short). High-School gives
       Food Wars! (86) = Big, Assassination Classroom (49) = Medium, Wind Breaker (25) = Short. */
    LIST.forEach(function (rec) {
      if (rec.extras) {
        var list = animeInGenre(rec, true).slice().sort(function (a, b) { return epsOf(b) - epsOf(a); });
        rec.picks = list.slice(0, 3);
        rec.pickTitles = rec.picks.map(function (a) { return a.title; });
      } else {
        rec.picks = rec.pickTitles.map(function (t) {
          var a = findAnime(t);
          return a || { title: t, poster: '', eps: 0, genres: [] };
        });
        rec.picks = rec.picks.map(function (a, i) { return { a: a, i: i }; })
          .sort(function (x, y) { return epsOf(y.a) - epsOf(x.a) || x.i - y.i; })
          .map(function (x) { return x.a; });
      }
    });

    /* titles that can be clickable inside an Admin Opinion */
    var seen = {};
    LINK_TITLES = [];
    LIST.forEach(function (rec) {
      rec.picks.forEach(function (a) { if (!seen[normTitle(a.title)]) { seen[normTitle(a.title)] = 1; LINK_TITLES.push(a.title); } });
    });
    anime.forEach(function (a) {
      if (String(a.title || '').length >= 4 && !seen[normTitle(a.title)]) { seen[normTitle(a.title)] = 1; LINK_TITLES.push(a.title); }
    });
    LINK_TITLES.sort(function (a, b) { return b.length - a.length; });
  }

  function animeInGenre(rec, skipPicks) {
    var wantData = normTitle(rec.dataGenre);
    var recNames = {};
    if (!skipPicks) rec.picks.forEach(function (a) { recNames[normTitle(a.title)] = 1; });
    return anime.filter(function (a) {
      if (recNames[normTitle(a.title)]) return true;
      var gs = (a.genres || []).map(normTitle);
      return gs.indexOf(wantData) !== -1;
    });
  }

  function pickForLength(rec, lenId) {
    if (!rec || !rec.picks || !rec.picks.length) return null;
    var idx = lenId === 'big' ? 0 : lenId === 'medium' ? 1 : 2;
    return rec.picks[Math.min(idx, rec.picks.length - 1)];
  }

  /* ---------- opinion with clickable anime names ---------- */
  function linkifyOpinion(text) {
    var titles = LINK_TITLES;
    if (!titles.length) return esc(text);
    var re = new RegExp('(^|[^A-Za-z0-9])(' + titles.map(escapeRe).join('|') + ')(?=[^A-Za-z0-9]|$)', 'gi');
    var out = '', last = 0, m;
    while ((m = re.exec(text))) {
      var prefix = m[1] || '';
      var found = m[2];
      var start = m.index + prefix.length;
      out += esc(text.slice(last, start));
      var target = findAnime(found);
      var canonical = target ? target.title : found;
      out += '<button type="button" class="jr-op-link" data-jr-anime="' + esc(canonical) + '" title="Show ' + esc(canonical) + ' in the recommendation card">' + esc(found) + '</button>';
      last = start + found.length;
      re.lastIndex = last;
      if (re.lastIndex === m.index) re.lastIndex++;
    }
    out += esc(text.slice(last));
    return out;
  }

  /* ---------- step 1: genre cards ---------- */
  function buildGenreCards() {
    var wrap = $('jrGenres');
    if (!wrap) return;
    wrap.innerHTML = LIST.map(function (rec) {
      var count = animeInGenre(rec).length;
      return '<button type="button" class="jr-genre' + (rec.genre === state.genre ? ' on' : '') + '" data-genre="' + esc(rec.genre) + '">' +
        '<span class="jr-genre-count">' + count + '</span>' +
        '<span class="jr-genre-icon">' + esc(rec.icon) + '</span>' +
        '<span class="jr-genre-name">' + esc(rec.genre) + '</span>' +
        '<span class="jr-genre-desc">' + esc(rec.desc) + '</span>' +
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
    var rec = REC_BY_GENRE[state.genre];
    if (!rec) { box.classList.remove('on'); box.innerHTML = ''; return; }
    var total = animeInGenre(rec).length;
    box.innerHTML =
      '<div class="jr-gd-head"><h3>' + esc(rec.icon) + ' ' + esc(rec.genre) + '</h3>' +
        '<span>' + total + ' anime in this genre on the site</span></div>' +
      '<div class="jr-gd-cols">' +
        '<div class="jr-gd-box"><b>WHY IT FITS YOU</b><p>' + esc(rec.why) + '</p></div>' +
        '<div class="jr-gd-box"><b>WHAT KIND OF ANIME IT COVERS</b><p>' + esc(rec.covers) + '</p></div>' +
        '<div class="jr-gd-box"><b>MY THREE LENGTH PICKS</b><div class="jr-gd-picks">' +
          rec.picks.map(function (a, i) {
            return '<div class="jr-gd-pick"><span>' + esc(lenLabel(LENGTHS[i].id)) + '</span>' +
              (epsOf(a) ? '<small>Total ep: ' + epsOf(a) + '</small>' : '') + '</div>';
          }).join('') +
        '</div></div>' +
      '</div>';
    box.classList.add('on');
  }

  /* ---------- step 2: length picker ---------- */
  function buildLengths() {
    var wrap = $('jrLengths');
    if (!wrap) return;
    var rec = REC_BY_GENRE[state.genre];
    wrap.innerHTML = LENGTHS.map(function (l) {
      var pick = pickForLength(rec, l.id);
      return '<button type="button" class="jr-length' + (l.id === state.length ? ' on' : '') + '" data-length="' + l.id + '">' +
        '<div class="jr-length-ic">' + l.icon + '</div>' +
        '<div class="jr-length-name">' + esc(l.name) + '</div>' +
        '<div class="jr-length-rule">' + esc(l.rule) + '</div>' +
        '<div class="jr-length-desc">' + esc(l.desc) + '</div>' +
        (pick ? '<div class="jr-length-pick">✨ Admin pick: <b><span class="jr-ap-play" aria-hidden="true">▶</span>' + esc(pick.title) + '</b></div>' : '') +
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
    var next = $('jrLengthNext');
    if (next) next.disabled = !state.length;
  }

  /* ---------- step 3: admin recommendation card + other matches ---------- */
  function opinionGenreForAnime(a, currentRec) {
    if (!a) return currentRec;
    var n = normTitle(a.title);
    if (currentRec && currentRec.picks.some(function (p) { return normTitle(p.title) === n; })) return currentRec;
    for (var i = 0; i < LIST.length; i++) {
      if (LIST[i].picks.some(function (p) { return normTitle(p.title) === n; })) return LIST[i];
    }
    var gs = (a.genres || []).map(normTitle);
    for (var j = 0; j < gs.length; j++) if (REC_BY_DATA[gs[j]]) return REC_BY_DATA[gs[j]];
    return currentRec;
  }

  function setActiveAnime(title) {
    var a = findAnime(title);
    if (!a) return;
    var currentRec = REC_BY_GENRE[state.genre] || LIST[0];
    var opRec = opinionGenreForAnime(a, currentRec);
    state.activeTitle = a.title;
    state.activeOpinionGenre = opRec ? opRec.genre : state.genre;
    /* keep the length highlight in sync when the clicked anime is a core pick */
    if (opRec) {
      for (var i = 0; i < opRec.picks.length; i++) {
        if (normTitle(opRec.picks[i].title) === normTitle(a.title)) { state.length = LENGTHS[i].id; break; }
      }
    }
    renderResults();
    var card = $('jrAdminCard');
    if (card && card.scrollIntoView) { try { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
  }

  function cardHtml(a) {
    var eps = 'Total ep: ' + (epsOf(a) || 'N/A');
    var rate = a.mal ? '★ ' + Number(a.mal).toFixed(1) : '';
    return '<article class="jr-card" data-title="' + esc(a.title) + '">' +
      '<div class="jr-card-poster">' +
        '<img loading="lazy" src="' + esc(a.poster) + '" alt="' + esc(a.title) + ' poster" onerror="this.style.display=\'none\'"/>' +
        (rate ? '<span class="jr-card-rate">' + esc(rate) + '</span>' : '') +
      '</div>' +
      '<div class="jr-card-info">' +
        '<div class="jr-card-title">' + esc(a.title) + '</div>' +
        '<div class="jr-card-ep">' + esc(eps) + '</div>' +
        '<div class="jr-card-genres">' + (a.genres || []).slice(0, 3).map(function (g) {
          return '<span>' + esc(g) + '</span>';
        }).join('') + '</div>' +
        '<button type="button" class="jr-watch" data-watch="' + esc(a.title) + '">▶ Watch Now</button>' +
      '</div>' +
    '</article>';
  }

  function renderResults() {
    var cardBox = $('jrAdminCard');
    var grid = $('jrGrid');
    var sum = $('jrSummary');
    if (!cardBox || !grid) return;
    var rec = REC_BY_GENRE[state.genre] || LIST[0];
    if (!rec) return;
    var active = (state.activeTitle && findAnime(state.activeTitle)) || pickForLength(rec, state.length) || rec.picks[0] || animeInGenre(rec)[0];
    if (!active) {
      cardBox.innerHTML = '<div class="jr-empty">No anime found for this genre yet. Try another genre.</div>';
      grid.innerHTML = '';
      return;
    }
    state.activeTitle = active.title;
    var opRec = (state.activeOpinionGenre && REC_BY_GENRE[state.activeOpinionGenre]) || rec;

    if (sum) {
      sum.innerHTML = 'Admin pick for <b>' + esc(rec.genre) + '</b> · <b>' + esc(lenLabel(state.length)) + '</b> — ' + esc(active.title);
    }

    cardBox.innerHTML =
      '<article class="jr-admin-card" data-title="' + esc(active.title) + '">' +
        '<div class="jr-admin-poster">' +
          '<img src="' + esc(active.poster) + '" alt="' + esc(active.title) + ' poster" onerror="this.style.display=\'none\'"/>' +
        '</div>' +
        '<div class="jr-admin-info">' +
          '<div class="jr-admin-kicker">👑 ADMIN RECOMMENDATION</div>' +
          '<h3 class="jr-admin-name">' + esc(active.title) + '</h3>' +
          '<div class="jr-admin-ep">Total ep: ' + esc(epsOf(active) || 'N/A') + '</div>' +
          '<p class="jr-admin-opinion"><span class="jr-op-label">Admin Opinion:</span> ' + linkifyOpinion(opRec.opinion) + '</p>' +
          '<div class="jr-admin-actions">' +
            '<button type="button" class="jr-watch" data-watch="' + esc(active.title) + '">▶ Watch Now</button>' +
            '<span class="jr-admin-note">Tap any <span class="jr-op-demo">anime name</span> in the opinion to swap this card.</span>' +
          '</div>' +
        '</div>' +
      '</article>';

    /* other matches in this genre, excluding the active card */
    var activeN = normTitle(active.title);
    var others = animeInGenre(rec).filter(function (a) { return normTitle(a.title) !== activeN; });
    var pickOrder = {};
    rec.picks.forEach(function (p, i) { pickOrder[normTitle(p.title)] = i; });
    others.sort(function (a, b) {
      var pa = pickOrder[normTitle(a.title)], pb = pickOrder[normTitle(b.title)];
      if (pa !== undefined || pb !== undefined) {
        if (pa === undefined) return 1;
        if (pb === undefined) return -1;
        return pa - pb;
      }
      return (b.mal || 0) - (a.mal || 0) || String(a.title).localeCompare(String(b.title));
    });
    var countEl = $('jrOtherCount');
    if (countEl) countEl.textContent = '(' + others.length + ' in ' + rec.genre + ')';
    if (!others.length) {
      grid.innerHTML = '<div class="jr-empty">This is the only title in this genre right now.</div>';
    } else {
      grid.innerHTML = others.map(cardHtml).join('');
    }

    /* opinion links + watch buttons */
    Array.prototype.forEach.call(document.querySelectorAll('#jrAdminCard [data-jr-anime]'), function (b) {
      b.onclick = function (e) {
        e.preventDefault();
        setActiveAnime(b.getAttribute('data-jr-anime'));
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('#jrAdminCard [data-watch], #jrGrid [data-watch]'), function (btn) {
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
        (site.logo ? '<img class="jr-site-icon jr-site-logo' + (site.wide ? ' wide' : '') + '" src="' + esc(site.logo) + '" alt=""/' + '>' : '<span class="jr-site-icon">' + esc(site.icon) + '</span>') +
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
      state.length = '';
      state.activeTitle = '';
      state.activeOpinionGenre = '';
      buildLengths();
      showPanel('length');
    };
    var backGenre = $('jrBackGenre'); if (backGenre) backGenre.onclick = function () { showPanel('genre'); };
    var lNext = $('jrLengthNext');
    if (lNext) lNext.onclick = function () {
      if (!state.length) return;
      state.activeTitle = '';
      state.activeOpinionGenre = '';
      renderResults();
      showPanel('result');
    };
    var backLen = $('jrBackLength');
    if (backLen) backLen.onclick = function () {
      buildLengths();
      showPanel('length');
    };
    var restart = $('jrRestart');
    if (restart) restart.onclick = function () {
      state.genre = ''; state.length = ''; state.activeTitle = ''; state.activeOpinionGenre = '';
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
    buildLengths();
    showPanel('intro');
    fetch('Data/journey-anime.json').then(function (r) { return r.json(); }).then(function (data) {
      anime = (data && data.anime) || [];
      genreIcons = (data && data.genres) || {};
      dataExtra = {
        meta: (data && data.genreMeta) || {},
        opinions: (data && data.genreOpinions) || {}
      };
      ANIME_BY_NORM = {};
      anime.forEach(function (a) {
        if (a && a.title && !ANIME_BY_NORM[normTitle(a.title)]) ANIME_BY_NORM[normTitle(a.title)] = a;
      });
      buildRecs();
      buildGenreCards();
      buildLengths();
      if (state.genre) renderGenreDetail();
    }).catch(function () {
      var wrap = $('jrGenres');
      if (wrap) wrap.innerHTML = '<div class="jr-empty">Could not load the anime list. Check your connection and reload the page.</div>';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
