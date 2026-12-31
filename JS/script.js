/* ── the tour guide's VRM is ~9 MB. Start pulling it down as early as the
      connection allows, so Komi is already standing there when the tour
      card pops up instead of arriving a couple of seconds later.
      {
        element: '#tierNavBtn',
        guide: 'Momo Ayase',
        popover: { title: '🅢 Tier List Maker', description: 'Rank every anime into S/A/B/C/D tiers. Drag titles, rename tiers, auto-rank by rating, and export a shareable PNG.', side: 'right' }
      },
      Skipped on data-saver and slow lines. ─────────────────────────────── */
var APP_BASE_PATH = (function () {
  var script = document.currentScript;
  var path = script && script.src ? new URL(script.src, document.baseURI).pathname : '';
  return path.replace(/\/JS\/script\.js$/i, '').replace(/\/$/, '');
})();

/* ── LAZY SCRIPTS ───────────────────────────────────────────────────────
   Anime Quest and Anime Web Games are heavy (about 850 KB of data + code).
   Their scripts are not in index.html any more: they load the first time the
   visitor opens the section. Loads run one after the other so the data files
   keep their order (game-data-extra.js patches window.GUESS_CLUES). */
var APP_SCRIPT_BASE = (function () {
  var script = document.currentScript;
  if (script && script.src) return script.src.replace(/\/JS\/script\.js(\?.*)?$/i, '/');
  return new URL('./', document.baseURI).href;
})();
var _lazyScriptLoads = {};
function loadLazyScript(path) {
  if (_lazyScriptLoads[path]) return _lazyScriptLoads[path];
  _lazyScriptLoads[path] = new Promise(function (resolve, reject) {
    var s = document.createElement('script');
    s.src = APP_SCRIPT_BASE + path;
    s.async = false;
    s.onload = function () { resolve(path); };
    s.onerror = function () { delete _lazyScriptLoads[path]; reject(new Error('Could not load ' + path)); };
    (document.head || document.documentElement).appendChild(s);
  });
  return _lazyScriptLoads[path];
}
function loadLazyScripts(paths) {
  return paths.reduce(function (p, path) {
    return p.then(function () { return loadLazyScript(path); });
  }, Promise.resolve());
}
var QUEST_SCRIPTS = ['JS/quest-data.js?v=202612150009'];
var GAMES_SCRIPTS = [
  'JS/game-data.js?v=202612150009',
  'JS/game-data-extra.js?v=202612150009',
  'JS/game-data-facts.js?v=202612150009',
  'JS/game-data-new.js?v=202612250001',
  'JS/uid-system.js?v=202612240005',
  'JS/howto-anim.js?v=202612290002',
  'JS/anime-games.js?v=202612290002'
];
function loadQuestScripts() {
  if (typeof QUEST_ANIME_LIST !== 'undefined' && typeof QUEST_BANK !== 'undefined') return Promise.resolve();
  return loadLazyScripts(QUEST_SCRIPTS);
}
function loadGamesScripts() {
  if (window.AnimeGames && typeof window.AnimeGames.open === 'function') return Promise.resolve();
  return loadLazyScripts(GAMES_SCRIPTS);
}
/* The side menu calls openGamesHub() directly. Until anime-games.js has
   loaded, this small stand-in loads it first. anime-games.js replaces it
   with its own function when it arrives. */
function openGamesHub() {
  if (window.AnimeGames && typeof window.AnimeGames.open === 'function') {
    window.AnimeGames.open();
    return;
  }
  loadGamesScripts().then(function () {
    if (window.AnimeGames && typeof window.AnimeGames.open === 'function') window.AnimeGames.open();
  }).catch(function (e) { if (window.console) console.error('games load:', e); });
}

(function preloadGuideModel() {
  try {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (c && (c.saveData || /slow-2g|2g/.test(c.effectiveType || ''))) return;
  } catch (e) {}
  try {
    if (!document.head) return;
    var link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'fetch';
    link.href = 'Assets/Komi%20Shouko.vrm';
    document.head.appendChild(link);
  } catch (e) {}
})();

// === AUTO-GENERATED DATA (OTT, Studio, Rating) ===
window.OTT_DATA = {"1":["Crunchyroll","Hulu","Netflix"],"3":["Hulu","Crunchyroll"],"4":["Crunchyroll","Hulu"],"5":["Crunchyroll","Hulu","Netflix"],"6":["Hulu"],"7":["Crunchyroll","Hulu"],"8":["Netflix"],"9":["Beta Series"],"10":["Crunchyroll"],"11":["Crunchyroll","Netflix"],"12":["Netflix","Hulu","Tubi","YouTube"],"13":["Amazon Prime","HiDive","Netflix","Crunchyroll"],"14":["Hulu","Crunchyroll"],"15":["Crunchyroll"],"16":["Crunchyroll"],"17":["Crunchyroll","Hulu","YouTube"],"18":["Crunchyroll"],"19":["Beta Series","Hulu","Netflix"],"20":["Crunchyroll"],"21":["Hulu","Crunchyroll","HiDive","Netflix"],"22":["Crunchyroll"],"23":["Hulu","Netflix","Tubi","Crunchyroll"],"24":["Crunchyroll","Hulu","Netflix"],"25":["Crunchyroll"],"26":["Crunchyroll"],"27":["Netflix"],"28":["Beta Series","Hulu"],"29":["Netflix","Hulu","Crunchyroll"],"30":["Crunchyroll"],"31":["Crunchyroll","YouTube"],"32":["Netflix"],"33":["Hulu"],"34":["Crunchyroll"],"35":["Crunchyroll"],"36":["Crunchyroll"],"37":["Hulu"],"38":[],"39":["Netflix"],"40":["Crunchyroll","Hulu"],"41":["Crunchyroll","YouTube"],"42":["Beta Series"],"43":["Crunchyroll"],"44":[],"45":["Crunchyroll"],"46":[],"47":[],"48":["Beta Series","Netflix"],"49":["Amazon Prime","HiDive"],"50":["Crunchyroll"],"51":["Crunchyroll"],"52":["Crunchyroll"],"53":[],"54":["Crunchyroll"],"55":["Crunchyroll","Hulu"],"56":["Crunchyroll"],"57":["Crunchyroll"],"58":[],"59":["HiDive","Crunchyroll"],"60":["Crunchyroll"],"61":[],"62":["Crunchyroll"],"63":["HiDive"],"64":["Crunchyroll"],"65":["Hulu","Netflix","Crunchyroll"],"66":["Crunchyroll"],"67":[],"68":["Crunchyroll"],"69":["Crunchyroll"],"70":["Hulu"],"71":["HiDive"],"72":["Crunchyroll"],"73":["Crunchyroll","Netflix"],"74":["Netflix"],"75":["Netflix"],"76":["Crunchyroll"],"77":["Netflix"],"78":["Crunchyroll"],"79":["Netflix"],"80":["Crunchyroll"],"81":["Netflix"],"82":["Crunchyroll"],"83":["Crunchyroll","Netflix"],"84":["Crunchyroll"],"85":["Hulu","Amazon Prime"],"86":["Crunchyroll"],"87":["Crunchyroll"],"88":["Crunchyroll","Netflix","Hulu"],"89":["Crunchyroll"],"90":["Crunchyroll"],"91":["Crunchyroll"],"92":["Hulu","Crunchyroll"],"93":["Crunchyroll"],"94":["Crunchyroll"],"95":["Crunchyroll"],"96":[],"97":["Netflix"],"98":["Netflix"],"99":["Hulu","Crunchyroll"],"100":["Amazon Prime","Hulu"],"101":["Crunchyroll","HiDive"],"103":["Crunchyroll"],"104":["Crunchyroll","Netflix"],"105":["Crunchyroll"],"106":["Hulu","Crunchyroll"],"107":[],"108":["Crunchyroll","Hulu"],"109":["Crunchyroll"],"110":["Beta Series"],"111":["Crunchyroll"],"112":["Crunchyroll"],"113":["Crunchyroll"],"114":["Crunchyroll"],"115":["Crunchyroll"],"116":["Crunchyroll","YouTube"],"117":["Crunchyroll"],"118":["Crunchyroll"],"119":["Crunchyroll"],"120":["Crunchyroll"],"121":["Crunchyroll"],"122":["Netflix"],"123":["Crunchyroll"],"124":["Crunchyroll"],"125":["Crunchyroll"],"127":["Crunchyroll"],"128":["Crunchyroll"],"129":["Netflix"],"130":["Crunchyroll"],"131":["Crunchyroll"],"132":["Crunchyroll"],"133":["Crunchyroll"],"134":["Crunchyroll"],"135":["Crunchyroll","Hulu","Netflix"],"136":["Crunchyroll"],"137":["Crunchyroll"],"138":["Crunchyroll"],"139":["Crunchyroll"],"140":["Crunchyroll"],"141":["Crunchyroll"],"142":["Crunchyroll"],"143":["Crunchyroll"],"144":["Crunchyroll"],"145":["Crunchyroll"],"146":["Netflix"],"147":["Crunchyroll"],"148":["Beta Series"],"149":["Crunchyroll"],"150":["Netflix","Crunchyroll","Hulu"],"151":["Crunchyroll","HiDive"],"152":["Netflix"],"153":["Crunchyroll"],"154":["Netflix"],"155":["Crunchyroll"],"156":["Crunchyroll"],"157":["Crunchyroll"],"158":["Beta Series"],"159":["Crunchyroll"],"160":["Crunchyroll"],"161":["Netflix"],"162":["Crunchyroll"],"163":["Crunchyroll"],"164":["Hulu","Crunchyroll"],"165":["Crunchyroll"],"166":["Crunchyroll"],"167":["Crunchyroll"],"168":["Crunchyroll"],"169":["Crunchyroll"],"170":["Crunchyroll"],"171":["Crunchyroll"],"172":[],"173":["HiDive"],"174":["Crunchyroll"],"175":["Hulu","Crunchyroll"],"176":["Hulu","Crunchyroll"],"177":["Beta Series"],"178":[],"180":["Hulu","Crunchyroll"],"181":["Crunchyroll"],"182":["Crunchyroll"],"183":["Crunchyroll"],"184":["Crunchyroll"],"185":["Crunchyroll"],"186":["Hulu","HiDive","Crunchyroll"],"187":["Crunchyroll"],"188":["Crunchyroll"],"189":["Crunchyroll"],"190":["HiDive"],"191":["Crunchyroll","Netflix"],"192":["Amazon Prime"],"194":["Crunchyroll"],"195":["Crunchyroll"],"196":["Crunchyroll"],"197":["Crunchyroll"],"198":[],"199":["Crunchyroll"],"200":["Crunchyroll","Netflix"],"201":["HiDive"],"202":["Crunchyroll"],"203":["Crunchyroll"],"204":[],"205":["Hulu","Crunchyroll"],"206":["Crunchyroll"],"207":["Crunchyroll"],"208":["Crunchyroll"],"209":["Crunchyroll"],"210":[],"211":["Crunchyroll"],"212":["Crunchyroll"],"213":["Crunchyroll","Netflix"],"214":["Crunchyroll"],"215":[],"216":["Crunchyroll"],"217":["Hulu"],"218":[],"219":["Netflix"],"220":["Crunchyroll"],"221":["Crunchyroll","Hulu"],"222":["Crunchyroll"],"223":["Hulu","Crunchyroll","Netflix"],"224":["Crunchyroll","Amazon Prime"],"225":["Crunchyroll"],"226":["Beta Series"],"227":["Hulu","Netflix"],"228":["Hulu","Crunchyroll"],"229":["Crunchyroll"],"230":["Netflix"],"231":["Hulu","Crunchyroll","Amazon Prime","Netflix"],"232":["Crunchyroll"],"233":["Crunchyroll"],"234":[],"235":["Crunchyroll"],"237":["Crunchyroll"],"238":["Crunchyroll"],"239":["Crunchyroll"],"240":["Crunchyroll"],"241":["Netflix"],"242":["Crunchyroll"],"243":["Crunchyroll"],"244":["Crunchyroll"],"245":["Crunchyroll"],"246":[],"247":["Hulu"],"248":["Netflix"],"249":["Amazon Prime","HiDive"],"250":["Crunchyroll"],"251":["HiDive","Amazon Prime"],"252":["Crunchyroll"],"253":["Crunchyroll","Amazon Prime"],"254":["Crunchyroll","Netflix","Funimation"],"255":["Crunchyroll","HiDive","Amazon Prime"],"256":["Crunchyroll"],"257":["Crunchyroll"],"258":["Crunchyroll"],"259":["Crunchyroll"],"261":["Crunchyroll"],"262":["Crunchyroll"],"263":["Crunchyroll"],"264":["Crunchyroll"],"265":["Crunchyroll"],"266":["Crunchyroll","YouTube"],"267":["Crunchyroll"],"268":["Crunchyroll"],"269":["Crunchyroll"],"270":["Crunchyroll","YouTube"],"271":["Crunchyroll","YouTube"],"272":["Crunchyroll"],"273":["Crunchyroll"],"274":["YouTube","Crunchyroll","Amazon Prime","Netflix"],"275":["YouTube","Netflix"],"276":["Crunchyroll","YouTube"],"277":["Netflix","Crunchyroll"],"279":["Netflix","Crunchyroll"],"280":["Crunchyroll"],"281":["Crunchyroll","YouTube"],"282":["Crunchyroll","YouTube"],"283":["Crunchyroll"],"284":["HiDive"],"285":[],"286":["Hulu","Crunchyroll"],"287":["YouTube","Crunchyroll"],"288":["YouTube"],"290":["Crunchyroll","YouTube"],"291":["Crunchyroll"],"291":["Crunchyroll"],"292":["Hulu","YouTube","Netflix","Crunchyroll"],"293":["Netflix","YouTube"],"294":["YouTube","HiDive"]};
window.STUDIO_DATA = {"1":["Bones"],"3":["Studio Pierrot"],"4":["Toei Animation"],"5":["Studio Pierrot"],"6":[],"7":["A-1 Pictures","Bridge","CloverWorks"],"8":[],"9":[],"10":[],"11":["MAPPA"],"12":["Madhouse"],"13":["Wit Studio"],"14":["Lerche"],"15":[],"16":[],"17":["Madhouse"],"18":["Studio Bind"],"19":[],"20":[],"21":["Production I.G"],"22":[],"23":["Madhouse"],"24":["ufotable"],"25":["TMS Entertainment"],"26":[],"27":[],"28":[],"29":["Wit Studio"],"30":[],"31":["Lerche"],"32":["Haoliners Animation League"],"33":["J.C.Staff"],"34":[],"35":[],"36":["Lerche"],"37":[],"38":["CoMix Wave Films"],"39":[],"40":[],"41":[],"42":["ufotable"],"43":[],"44":[],"45":[],"46":[],"47":[],"48":[],"49":["MAPPA","Tezuka Productions"],"50":[],"51":[],"52":[],"53":["Production I.G"],"54":[],"55":["David Production"],"56":[],"57":[],"58":[],"59":["Diomedea"],"60":[],"61":["TriF Studio"],"62":[],"63":[],"64":[],"65":[],"66":[],"67":["Brain's Base"],"68":["White Fox"],"69":["Ajia-Do"],"70":[],"71":[],"72":[],"73":[],"74":[],"75":["Trigger"],"76":[],"77":[],"78":[],"79":[],"80":[],"81":[],"82":[],"83":[],"84":[],"85":[],"86":[],"87":[],"88":[],"89":[],"90":[],"91":[],"92":["Studio Gallop","Studio DEEN"],"93":[],"94":["MAPPA"],"95":[],"96":["Tsuchida Productions"],"97":[],"98":["Larx Entertainment"],"99":["Madhouse"],"100":[],"101":["Shin-Ei Animation"],"103":[],"104":["David Production"],"105":["8bit"],"106":["A-1 Pictures","Trigger","CLOVERWORKS"],"107":["J.C.Staff"],"108":["A-1 Pictures"],"109":[],"110":[],"111":[],"112":[],"113":[],"114":[],"115":[],"116":["White Fox"],"117":[],"118":[],"119":[],"120":[],"121":[],"122":[],"123":["Brain's Base"],"124":[],"125":["Bones"],"127":[],"128":[],"129":[],"130":[],"131":[],"132":[],"133":[],"134":["Bandai Namco Pictures"],"135":[],"136":[],"137":[],"138":[],"139":[],"140":["Bones"],"141":["Studio Pierrot"],"142":[],"143":[],"144":[],"145":[],"146":[],"147":[],"148":[],"149":[],"150":[],"151":[],"152":[],"153":[],"154":[],"155":[],"156":["Wit Studio"],"157":[],"158":[],"159":[],"160":[],"161":[],"162":[],"163":[],"164":[],"165":[],"166":[],"167":[],"168":[],"169":[],"170":[],"171":[],"172":["Lerche"],"173":[],"174":[],"175":["EKACHI EPILKA"],"176":["LIDENFILMS"],"177":[],"178":[],"180":["Madhouse"],"181":[],"182":[],"183":[],"184":[],"185":[],"186":["J.C.Staff"],"187":[],"188":[],"189":[],"190":[],"191":[],"192":[],"194":[],"195":[],"196":[],"197":[],"198":[],"199":[],"200":[],"201":[],"202":[],"203":[],"204":[],"205":["Studio Pierrot"],"206":[],"207":[],"208":[],"209":[],"210":[],"211":[],"212":["Silver Link"],"213":["David Production"],"214":["Kinema Citrus"],"215":[],"216":[],"217":[],"218":["Maho Film"],"219":[],"220":[],"221":[],"222":[],"223":[],"224":[],"225":[],"226":[],"227":[],"228":["White Fox","Asread"],"229":[],"230":[],"231":[],"232":[],"233":[],"234":["Madhouse"],"235":["MAPPA"],"237":[],"238":[],"239":[],"240":[],"241":[],"242":[],"243":[],"244":[],"245":[],"246":[],"247":[],"248":["Science SARU"],"249":["Kinema Citrus"],"250":["Silver Link"],"251":["Doga Kobo"],"252":["Production I.G"],"253":["NAZ"],"254":["MAPPA"],"255":["J.C.Staff"],"256":["Diomedéa"],"257":["8bit"],"258":["Studio Kai","HORNETS"],"259":["Studio Deen"],"261":[],"262":["TMS Entertainment"],"263":[],"264":["EMT Squared"],"265":["Staple Entertainment"],"266":["STUDIO EEK"],"267":["LIDENFILMS"],"268":["Gekkou"],"269":["Brain's Base"],"270":["GoHands"],"271":["P.A.WORKS"],"272":["J.C.STAFF"],"273":["Brain's Base"],"274":["Drive"],"275":["Wawayu Animation"],"276":["J.C.STAFF"],"277":["Sunrise"],"279":["GONZO"],"280":["Studio Flad"],"281":["JUVENAGE"],"282":["CompTown"],"283":["A.C.G.T."],"284":["Yokohama Animation Lab"],"285":["Wawayu Animation"],"286":["GEEKTOYS"],"287":["G.CMay Animation & Film"],"288":["Passion Paint Animation"],"290":["Orange"],"291":["animation studio42"],"291":["animation studio42"],"292":["Maho Film"],"293":["A-1 Pictures"],"294":["Okuruto Noboru"]};
window.RATING_DATA = {"1":{"rating":94,"season":"Spring 2016"},"2":{"rating":79.6,"season":"Fall 2002"},"3":{"rating":84.06,"season":"Winter 2007"},"4":{"rating":83.99,"season":"Fall 1999"},"5":{"rating":78.49,"season":"Fall 2017"},"6":{"rating":77.34,"season":"Fall 2004"},"7":{"rating":82.14,"season":"Fall 2018"},"8":{"rating":77.3,"season":"Summer 2021"},"9":{"rating":81.32,"season":"Fall 2022"},"10":{"rating":82.99,"season":"Winter 2024"},"11":{"rating":85.9,"season":"Fall 2020"},"12":{"rating":83.12,"season":"Fall 2006"},"13":{"rating":82.71,"season":"Summer 2019"},"14":{"rating":83.12,"season":"Winter 2016"},"15":{"rating":77.46,"season":"Spring 2023"},"16":{"rating":73.31,"season":"Spring 2024"},"17":{"rating":84.17,"season":"Fall 2011","malScore":8.4},"18":{"rating":82.23,"season":"Winter 2021"},"19":{"rating":85.16,"season":"Spring 2022"},"20":{"rating":80.54,"season":"Summer 2016"},"21":{"rating":82.91,"season":"Spring 2014"},"22":{"rating":81.89,"season":"Spring 2021"},"23":{"rating":83.47,"season":"Fall 2015"},"24":{"rating":86.24,"season":"Spring 2019"},"25":{"rating":82.16,"season":"Summer 2019"},"26":{"rating":83.71,"season":"Spring 2024"},"27":{"rating":75.26,"season":"Fall 2022"},"28":{"rating":84.17,"season":"Fall 2022"},"29":{"rating":84.5,"season":"Spring 2013"},"30":{"rating":78.17,"season":"Spring 2024"},"31":{"rating":78,"season":"Summer 2017"},"32":{"rating":74.1,"season":"Winter 2020","malScore":7.6},"33":{"rating":76.42,"season":"Summer 2015"},"34":{"rating":64.96,"season":"Spring 2023"},"35":{"rating":71.19,"season":"Summer 2020"},"36":{"rating":68.51,"season":"Fall 2018"},"37":{"rating":72.86,"season":"Spring 1997"},"38":{"rating":83.32,"season":"Summer 2016"},"39":{"rating":81.94,"season":"Fall 2022"},"40":{"rating":78.62,"season":"Summer 2023"},"41":{"rating":75.48,"season":"Fall 2022"},"42":{"rating":86.64,"season":"Fall 2020"},"43":{"rating":81.12,"season":"Winter 2023"},"44":{"rating":null,"season":null},"45":{"rating":78.93,"season":"Spring 2023"},"46":{"rating":82.55,"season":"Summer 2021"},"47":{"rating":82.13,"season":"Winter 2016"},"48":{"rating":83.04,"season":"Fall 2021"},"49":{"rating":82.11,"season":"Winter 2019"},"50":{"rating":81.36,"season":"Spring 2023"},"51":{"rating":76.76,"season":"Summer 2024"},"52":{"rating":65.11,"season":"Summer 2024"},"53":{"rating":58.48,"season":"Summer 2024"},"54":{"rating":73.38,"season":"Fall 2024"},"55":{"rating":78.54,"season":"Summer 2019"},"56":{"rating":78.36,"season":"Winter 2023"},"57":{"rating":69.8,"season":"Summer 2023"},"58":{"rating":68.23,"season":"Summer 2024"},"59":{"rating":67.23,"season":"Winter 2019"},"60":{"rating":73.43,"season":"Fall 2024"},"61":{"rating":68.53,"season":"Summer 2018"},"62":{"rating":74.05,"season":"Summer 2024"},"63":{"rating":69.84,"season":"Summer 2024"},"64":{"rating":79.39,"season":"Summer 2024"},"65":{"rating":85.47,"season":"Fall 2024"},"66":{"rating":63.42,"season":"Fall 2023"},"67":{"rating":73.18,"season":"Summer 2013"},"68":{"rating":82.07,"season":"Spring 2016"},"69":{"rating":70.48,"season":"Summer 2018"},"70":{"rating":74.35,"season":"Spring 2024"},"71":{"rating":67.91,"season":"Fall 2022"},"72":{"rating":71.61,"season":"Winter 2024"},"73":{"rating":82.33,"season":"Fall 2006"},"74":{"rating":77.11,"season":"Winter 2025"},"75":{"rating":82.92,"season":"Summer 2022"},"76":{"rating":76.42,"season":"Spring 2020"},"77":{"rating":78.56,"season":"Summer 2023"},"78":{"rating":63.78,"season":"Winter 2022"},"79":{"rating":70.3,"season":"Spring 2024"},"80":{"rating":63.05,"season":"Summer 2021"},"81":{"rating":80.93,"season":"Spring 2023"},"82":{"rating":74.01,"season":"Fall 2023"},"83":{"rating":81.79,"season":"Winter 2022"},"84":{"rating":80.98,"season":"Summer 2024"},"85":{"rating":76.84,"season":"Spring 1989"},"86":{"rating":77.98,"season":"Summer 2024"},"87":{"rating":72.32,"season":"Fall 2024"},"88":{"rating":86.88,"season":"Fall 2023"},"89":{"rating":73.98,"season":"Fall 2021"},"90":{"rating":63.2,"season":"Spring 2023"},"91":{"rating":69.56,"season":"Winter 2025"},"92":{"rating":81.68,"season":"Winter 1996"},"93":{"rating":77.8,"season":"Summer 2021"},"94":{"rating":71.88,"season":"Summer 2020"},"95":{"rating":76.56,"season":"Spring 2022"},"96":{"rating":72.38,"season":"Fall 1983"},"97":{"rating":68.39,"season":"Spring 2021"},"98":{"rating":69.59,"season":"Summer 2019"},"99":{"rating":79.85,"season":"Summer 2015","malScore":8},"100":{"rating":null,"season":"Fall 2019"},"101":{"rating":75.95,"season":"Winter 2014"},"103":{"rating":78.32,"season":"Winter 2023"},"104":{"rating":80.35,"season":"Fall 2012"},"105":{"rating":82.19,"season":"Fall 2018"},"106":{"rating":73.81,"season":"Winter 2018"},"107":{"rating":61.89,"season":"Summer 1987"},"108":{"rating":82.21,"season":"Winter 2019"},"109":{"rating":82.1,"season":"Winter 2021"},"110":{"rating":80.88,"season":"Spring 2022"},"111":{"rating":71.67,"season":"Winter 2025"},"112":{"rating":69.09,"season":"Spring 2022"},"113":{"rating":68.22,"season":"Spring 2024"},"114":{"rating":68.53,"season":"Fall 2023"},"115":{"rating":71.99,"season":"Summer 2024"},"116":{"rating":74.44,"season":"Fall 2018"},"117":{"rating":70.56,"season":"Spring 2021"},"118":{"rating":64.37,"season":"Winter 2023"},"119":{"rating":76.31,"season":"Winter 2022"},"120":{"rating":66.7,"season":"Fall 2023"},"121":{"rating":73.89,"season":"Spring 2024"},"122":{"rating":75.46,"season":"Spring 2020"},"123":{"rating":81.79,"season":"Winter 2018"},"124":{"rating":68.22,"season":"Fall 2023"},"125":{"rating":81.85,"season":"Winter 2021"},"127":{"rating":72.31,"season":"Winter 2023"},"128":{"rating":68.49,"season":"Winter 2025"},"129":{"rating":70.33,"season":"Spring 2024"},"130":{"rating":64.57,"season":"Summer 2024"},"131":{"rating":72.93,"season":"Summer 2024"},"132":{"rating":72.47,"season":"Spring 2025"},"133":{"rating":64.58,"season":"Fall 2024"},"134":{"rating":79.13,"season":"Fall 2019"},"135":{"rating":73.59,"season":"Summer 2012"},"136":{"rating":62.87,"season":"Spring 2024"},"137":{"rating":75.53,"season":"Spring 2024"},"138":{"rating":71.12,"season":"Fall 2024"},"139":{"rating":77.15,"season":"Winter 2024"},"140":{"rating":82.37,"season":"Summer 2016"},"141":{"rating":76.41,"season":"Fall 2020"},"142":{"rating":74.93,"season":"Spring 2024"},"143":{"rating":71.57,"season":"Spring 2025"},"144":{"rating":66.48,"season":"Spring 2025"},"145":{"rating":71.27,"season":"Spring 2025"},"146":{"rating":82.99,"season":"Fall 2023"},"147":{"rating":71.78,"season":"Spring 2025"},"148":{"rating":66.36,"season":"Summer 2022"},"149":{"rating":61.65,"season":"Winter 2024"},"150":{"rating":73.09,"season":"Spring 2025"},"151":{"rating":75.54,"season":"Spring 2016"},"152":{"rating":69.65,"season":"Winter 2021"},"153":{"rating":74.31,"season":"Summer 2024"},"154":{"rating":85.24,"season":"Winter 2024"},"155":{"rating":74.76,"season":"Winter 2023"},"156":{"rating":81.81,"season":"Fall 2017"},"157":{"rating":73.2,"season":"Spring 2024"},"158":{"rating":79.35,"season":"Summer 2021"},"159":{"rating":63.49,"season":"Spring 2024"},"160":{"rating":70.15,"season":"Fall 2021"},"161":{"rating":72.34,"season":"Spring 2015"},"162":{"rating":76.02,"season":"Summer 2024"},"163":{"rating":71.64,"season":"Spring 2024"},"164":{"rating":72.55,"season":"Fall 2012"},"165":{"rating":64.32,"season":"Summer 2023"},"166":{"rating":79.59,"season":"Fall 2020"},"167":{"rating":65.42,"season":"Summer 2024"},"168":{"rating":72.88,"season":"Fall 2024"},"169":{"rating":67.19,"season":"Spring 2023"},"170":{"rating":74.19,"season":"Spring 2023"},"171":{"rating":71.54,"season":"Summer 2023"},"172":{"rating":81.83,"season":"Winter 2020"},"173":{"rating":72.54,"season":"Fall 2025"},"174":{"rating":65.4,"season":"Winter 2025"},"175":{"rating":64.8,"season":"Summer 2019"},"176":{"rating":67.58,"season":"Fall 2019"},"177":{"rating":72.72,"season":"Spring 2022"},"178":{"rating":71.35,"season":"Summer 2025"},"180":{"rating":67.22,"season":"Spring 2007"},"181":{"rating":81.42,"season":"Fall 2023"},"182":{"rating":83.67,"season":"Spring 2025"},"183":{"rating":63.04,"season":"Summer 2024"},"184":{"rating":66.51,"season":"Spring 2024"},"185":{"rating":75.62,"season":"Fall 2025"},"186":{"rating":82.05,"season":"Spring 2015"},"187":{"rating":68.38,"season":"Fall 2025"},"188":{"rating":79.97,"season":"Summer 2025"},"189":{"rating":77.49,"season":"Winter 2023"},"190":{"rating":74.93,"season":"Fall 2023"},"191":{"rating":88.76,"season":"Summer 2023"},"192":{"rating":80.42,"season":"Fall 2025"},"194":{"rating":67.02,"season":"Winter 2023"},"195":{"rating":74.76,"season":"Summer 2020"},"196":{"rating":75.34,"season":"Spring 2023"},"197":{"rating":67.63,"season":"Spring 2016"},"198":{"rating":null,"season":null},"199":{"rating":69.09,"season":"Winter 2025"},"200":{"rating":81.91,"season":"Spring 2012"},"201":{"rating":82.12,"season":"Fall 2022"},"202":{"rating":76.07,"season":"Fall 2023"},"203":{"rating":82.72,"season":"Summer 2025"},"204":{"rating":70.58,"season":"Fall 2025"},"205":{"rating":80.14,"season":"Summer 2014"},"206":{"rating":69.46,"season":"Winter 2026"},"207":{"rating":66.01,"season":"Winter 2026"},"208":{"rating":63.65,"season":"Summer 2025"},"209":{"rating":69.73,"season":"Winter 2026"},"210":{"rating":72.38,"season":"Winter 2026"},"211":{"rating":83.87,"season":"Winter 2026"},"212":{"rating":76.28,"season":"Winter 2020"},"213":{"rating":77.11,"season":"Summer 2018"},"214":{"rating":81.45,"season":"Winter 2019"},"215":{"rating":69.22,"season":"Winter 2026"},"216":{"rating":69.11,"season":"Winter 2026"},"217":{"rating":82.66,"season":"Spring 2022"},"218":{"rating":65.59,"season":"Fall 2020"},"219":{"rating":80.32,"season":"Fall 2021"},"220":{"rating":84.58,"season":"Spring 2025"},"221":{"rating":82.14,"season":"Spring 2006"},"222":{"rating":71.15,"season":"Winter 2023"},"223":{"rating":82.29,"season":"Fall 2014"},"224":{"rating":82.16,"season":"Fall 2021"},"225":{"rating":65.95,"season":"Summer 2023"},"226":{"rating":71.52,"season":"Summer 2022"},"227":{"rating":73.95,"season":"Spring 2025"},"228":{"rating":67.16,"season":"Summer 2019"},"229":{"rating":66,"season":"Winter 2022"},"230":{"rating":null,"season":"Spring 2026"},"231":{"rating":83.03,"season":"Spring 2009"},"232":{"rating":81.25,"season":"Winter 2026"},"233":{"rating":61.99,"season":"Winter 2022"},"234":{"rating":62.63,"season":"Summer 2008"},"235":{"rating":81.79,"season":"Fall 2016"},"237":{"rating":79.37,"season":"Spring 2026"},"238":{"rating":76.26,"season":"Spring 2026"},"239":{"rating":87.07,"season":"Spring 2026"},"240":{"rating":73.84,"season":"Spring 2026"},"241":{"rating":79.09,"season":"Spring 2026"},"242":{"rating":68.43,"season":"Winter 2026"},"243":{"rating":75.71,"season":"Spring 2026"},"244":{"rating":70.89,"season":"Spring 2026"},"245":{"rating":79.1,"season":"Spring 2026"},"246":{"rating":null,"season":"Spring 2026"},"247":{"rating":60.55,"season":"Spring 2022"},"248":{"rating":78.21,"season":"Winter 2018"},"249":{"rating":82.23,"season":"Summer 2017"},"250":{"rating":72,"season":"Spring 2019"},"251":{"rating":87,"season":"Spring 2023"},"252":{"rating":76,"season":"Fall 2014"},"253":{"rating":72,"season":"Winter 2026"},"254":{"rating":81,"season":"Summer 2014"},"255":{"rating":69,"season":"Fall 2017"},"256":{"rating":75.48,"season":"Winter 2013"},"257":{"rating":73.87,"season":"Winter 2020"},"258":{"rating":72.68,"season":"Spring 2022"},"259":{"rating":68.75,"season":"Winter 2025"},"260":{"rating":75,"season":"Winter 2023"},"261":{"rating":70,"season":"Summer 2025"},"262":{"rating":69,"season":"Summer 2021"},"263":{"rating":69,"season":"Summer 2026"},"264":{"rating":62,"season":"Summer 2026","malScore":6.18},"265":{"rating":63,"season":"Summer 2023","malScore":6.83},"266":{"rating":68,"season":"Summer 2026","malScore":7.19},"267":{"rating":73,"season":"Summer 2026","malScore":7.56},"268":{"rating":62,"season":"Summer 2026","malScore":6.76},"269":{"rating":69,"season":"Summer 2026","malScore":6.99},"270":{"rating":67,"season":"Summer 2026","malScore":7.12},"271":{"rating":73,"season":"Fall 2026","malScore":6.89},"272":{"rating":76,"season":"Summer 2026","malScore":7.77},"273":{"rating":61,"season":"Summer 2026","malScore":6.2},"274":{"rating":74,"season":"Spring 2023","malScore":7.56},"275":{"rating":71,"season":"Fall 2018","malScore":7.24},"276":{"rating":78,"season":"Winter 2026","malScore":7.78},"277":{"rating":77,"season":"Spring 1979","malScore":7.85},"279":{"rating":64,"season":"Spring 2004","malScore":6.9},"280":{"rating":57,"season":"Spring 2026","malScore":6.4},"281":{"rating":71,"season":"Spring 2026","malScore":7.4},"282":{"rating":66,"season":"Winter 2026","malScore":7.05},"283":{"rating":64,"season":"Winter 2026","malScore":6.9},"284":{"rating":72,"season":"Winter 2026","malScore":7.48},"285":{"rating":64,"season":"Fall 2024","malScore":6.9},"286":{"rating":63,"season":"Winter 2020","malScore":6.83},"287":{"rating":75,"season":"Spring 2017","malScore":7.7},"288":{"rating":69,"season":"Summer 2023","malScore":7.63},"290":{"rating":67,"season":"Winter 2026","malScore":6.76},"291":{"rating":68,"season":"Summer 2026","malScore":6.83},"291":{"rating":68,"season":"Summer 2026","malScore":6.83},"292":{"rating":68,"season":"Fall 2020","malScore":6.95},"293":{"rating":72,"season":"Fall 2014","malScore":7.48},"294":{"rating":62,"season":"Winter 2024","malScore":6.35}};

function initCounterBoxes() {
  const duration = 4000; // 4 seconds for the counters to count up
  const boxes = document.querySelectorAll(".counter-box");

  /* counters are always visible - no hide/entry animation */
  boxes.forEach((box) => { box.classList.add("show"); });

  /* The counting must start when the boxes are actually on screen - before
     that the numbers would race behind the reveal. */
  const startCounting = () => {
    const stats = getStats();
    counterUp("animeCount", 293, duration);
    counterUp("seasonCount", 437, duration);
    counterUp("episodeCount", 10365, duration);
  };

  let started = false;
  const go = () => {
    if (started) return;
    started = true;
    startCounting();
  };

  const first = boxes[0];
  if (first && typeof IntersectionObserver === 'function') {
    /* wait until the counter row scrolls into view */
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { go(); io.disconnect(); }
      });
    }, { threshold: 0.15 });
    io.observe(first);
    /* a safety net: if the observer never fires (old browser, weird layout)
       the counters still start after the reveal */
    setTimeout(go, 2500);
  } else {
    setTimeout(go, 400);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCounterBoxes);
} else {
  initCounterBoxes();
}

// === TOPBAR MENU & SEARCH ===
const menuBtn = document.getElementById('menuBtn');
const sideMenu = document.getElementById('sideMenu');
const menuOverlay = document.getElementById('menuOverlay');
const topSearchBtn = document.getElementById('topSearchBtn');

function getAppRoute(route) {
  return APP_BASE_PATH + '/' + String(route || '').replace(/^\/+/, '');
}
window.getAppRoute = getAppRoute;

function openMenu() {
  if(sideMenu) sideMenu.classList.add('open');
  if(menuOverlay) menuOverlay.classList.add('open');
}
function closeMenu() {
  if(sideMenu) sideMenu.classList.remove('open');
  if(menuOverlay) menuOverlay.classList.remove('open');
}

if(menuBtn) {
  menuBtn.onclick = () => {
    sideMenu && sideMenu.classList.contains('open') ? closeMenu() : openMenu();
  };
}

if(topSearchBtn) {
  topSearchBtn.onclick = (e) => {
    e.preventDefault();
    const box = document.getElementById('searchBox');
    if(box) {
      if (!box.getClientRects().length && typeof goHome === 'function') goHome();
      closeMenu();
      requestAnimationFrame(function () {
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
        box.focus({ preventScroll: true });
      });
    }
  };
}

if(menuOverlay) menuOverlay.onclick = closeMenu;

// === 1. Data & Order (kept as before) ===
function filterTopFive(genre) {
  var container = document.getElementById('topFiveResults');
  if (!container) return;
  var ids = TOP_5_DATA[genre];
  if (!ids) { container.innerHTML = ''; return; }

  var tabs = document.querySelectorAll('#topFiveDropdown .body-dropdown-container a');
  for (var i = 0; i < tabs.length; i++) tabs[i].classList.remove('topfive-active');
  var activeTab = document.querySelector('#topFiveDropdown .body-dropdown-container a[onclick*="' + genre + '"]');
  if (activeTab) activeTab.classList.add('topfive-active');

  container.innerHTML = '';
  var allCards = document.querySelectorAll('#grid .card');
  for (var j = 0; j < ids.length; j++) {
    var target = null;
    for (var k = 0; k < allCards.length; k++) {
      var badge = allCards[k].querySelector('.badge');
      if (badge && parseInt(badge.textContent.replace(/\D/g, '')) === ids[j]) {
        target = allCards[k].cloneNode(true);
        break;
      }
    }
    if (target) {
      target.removeAttribute('style');
      var badge = target.querySelector('.badge');
      if (badge) badge.textContent = 'Top-' + (j + 1);
      target.addEventListener('click', function () {
        document.querySelectorAll('#topFiveResults .card.flipped').forEach(function (fc) {
          if (fc !== this) fc.classList.remove('flipped');
        }, this);
        this.classList.toggle('flipped');
      });
      container.appendChild(target);
    }
  }
}

const TOP_5_DATA = {
    "Action": [
      3,
      6,
      1,
      5,
      201
    ],
    "Adventure": [
      4,
      7,
      17,
      24,
      55
    ],
    "Isekai": [
      105,
      99,
      76,
      135,
      181
    ],
    "Comedy": [
      221,
      19,
      15,
      191,
      123
    ],
    "Sports": [
      21,
      9,
      202,
      186,
      8
    ],
    "Romcom": [
      109,
      219,
      41,
      103,
      56
    ],
    "Sci-Fi": [
      25,
      76,
      164,
      73,
      220
    ],
    "Historical": [
      13,
      92,
      49,
      24,
      86
    ],
    "Dark / Horror": [
      29,
      205,
      12,
      53,
      217
    ],
    "Slice of Life": [
      223,
      251,
      20,
      113,
      47
    ],
    "Psychological": [
      12,
      31,
      95,
      47,
      68
    ],
    "Movie": [
      38,
      39,
      81,
      122,
      48
    ],
    "Magical": [
      5,
      1,
      7,
      6,
      17
    ],
    "Sad": [
      251,
      223,
      14,
      38,
      11
    ],
    "Overpowered": [
      293,
      32,
      105,
      201,
      195
    ]
  };

// === 🏆 CRUNCHYROLL ANIME OF THE YEAR WINNERS ===
const AWARD_WINNERS = {
  "2026": { id: 1,   title: "My Hero Academia FINAL SEASON" },
  "2025": { id: 10,  title: "Solo Leveling" },
  "2024": { id: 11,  title: "Jujutsu Kaisen Season 2" },
  "2021": { id: 11,  title: "Jujutsu Kaisen" },
  "2023": { id: 75,  title: "Cyberpunk: Edgerunners" },
  "2022": { id: 29,  title: "Attack on Titan Final Season" },
  "2020": { id: 24,  title: "Demon Slayer" },
  "2019": { id: 248, title: "Devilman Crybaby" },
  "2018": { id: 249, title: "Made in Abyss" },
  "2017": { id: 235, title: "Yuri!!! on Ice" }
};

const waifus = [
{ name:"Zero Two", anime:"Darling in the FranXX", first:"Episode 1", img:"https://i.pinimg.com/736x/a7/96/2e/a7962e49a3cace72a643f7e147538544.jpg" },
{ name:"Marin Kitagawa", anime:"My Dress-Up Darling", first:"Episode 1", img:"https://i.pinimg.com/736x/a2/e2/6e/a2e26e6973b095861675608b8eed6d48.jpg" },
{ name:"Emilia", anime:"Re:Zero", first:"Episode 1", img:"https://i.pinimg.com/736x/de/72/da/de72da49d7270e5043a1a34b324943e1.jpg" },
{ name:"Shuna", anime:"Tensura", first:"Episode 6", img:"https://i.pinimg.com/736x/71/1c/12/711c12c2ca519d52763ee58ba08dee70.jpg" },
{ name:"Shion", anime:"Tensura", first:"Episode 6", img:"https://i.pinimg.com/736x/26/fb/94/26fb943063f4f77c979e8006c96b23e7.jpg" },
{ name:"Yor Forger", anime:"Spy x Family", first:"Episode 2", img:"https://i.pinimg.com/736x/fe/1d/9a/fe1d9a2c35350d3c68bf133df87a5935.jpg" },
{ name:"Hinata Hyuga", anime:"Naruto", first:"Episode 1", img:"https://i.pinimg.com/1200x/87/ee/1e/87ee1ec6e2256af0094a32a24e9ca478.jpg" },
{ name:"Lucy Heartfilia", anime:"Fairy Tail", first:"Episode 1", img:"https://i.pinimg.com/736x/82/55/6b/82556bdf1f560762ef73fabb34b3e15a.jpg" },
{ name:"Fern", anime:"Frieren Beyond Journey's End", first:"Episode 2", img:"https://i.pinimg.com/736x/01/f8/fd/01f8fd15a396b327d11cafb1335a202a.jpg" },
{ name:"Akari Watanabe", anime:"More Than a Married Couple", first:"Episode 1", img:"https://i.pinimg.com/1200x/d5/1d/38/d51d38c70049ee0375290bc8dadccb68.jpg" },
{ name:"Tomo Aizawa", anime:"Tomo-chan Is a Girl!", first:"Episode 1", img:"https://i.pinimg.com/736x/25/32/fb/2532fbb8dd701946a0c377164f1cc30b.jpg" },
{ name:"Hori Kyouko", anime:"Horimiya", first:"Episode 1", img:"https://i.pinimg.com/736x/47/36/1c/47361c5d4b602f56d09037609add528f.jpg" },
{ name:"Asuna Yuuki", anime:"Sword Art Online", first:"Episode 2", img:"https://i.pinimg.com/1200x/0a/65/b2/0a65b20e82b0cc6ce9bde6a1d20dc935.jpg" },
{ name:"Elfaria Albis Serfort", anime:"Wistoria: Wand and Sword", first:"Episode 1", img:"https://i.pinimg.com/736x/60/b4/7f/60b47faabcd2a3c04443ee56d17f6c1a.jpg" },
{ name:"Annie Leonhart", anime:"Attack on Titan", first:"Episode 5", img:"https://i.pinimg.com/736x/49/c9/da/49c9dad1fbf3e1c6e670c5cfb7a4bfa7.jpg" },
{ name:"Nobara Kugisaki", anime:"Jujutsu Kaisen", first:"Episode 3", img:"https://i.pinimg.com/736x/b3/e1/52/b3e1529e9cbbcc3746f3bfb20a9b1fc4.jpg" },
{ name:"Maki Zenin", anime:"Jujutsu Kaisen", first:"Episode 5", img:"https://i.pinimg.com/736x/8f/8f/61/8f8f61f2f3169e16e6c96ba2567506c9.jpg" },
{ name:"Chizuru Mizuhara", anime:"Rent A Girlfriend", first:"Episode 1", img:"https://i.pinimg.com/736x/f2/ab/db/f2abdbf17a7ec5929c1b7c63351759f1.jpg" },
{ name:"Alya", anime:"Alya Sometimes Hides Her Feelings in Russian", first:"Episode 1", img:"https://cdn.polyspeak.ai/speakmaster/b1b542877ee7e46dab98b61052c74639.webp" },
{ name:"Raphtalia", anime:"Shield Hero", first:"Episode 2", img:"https://wallpapers.com/images/hd/raphtalia-rising-of-the-shield-hero-hjyqjb1uc7ch9qgm.webp" },
{ name:"Nezuko Kamado", anime:"Demon Slayer", first:"Episode 1", img:"https://i.pinimg.com/1200x/90/90/82/909082c7152c4aa557c4133ad63f7cf5.jpg" },
{ name:"Shinobu Kochou", anime:"Demon Slayer", first:"Episode 15", img:"https://images.alphacoders.com/124/thumb-1920-1248332.jpg" },
{ name:"Mitsuri Kanroji", anime:"Demon Slayer", first:"Episode 21", img:"https://wallpapers.com/images/high/mitsuri-kanroji-sunglasses-je6rn6rjp4rj5gwv.webp" },
{ name:"Tsunade", anime:"Naruto", first:"Episode 83", img:"https://wallpapers.com/images/high/tsunade-iphone-ovmbonragdaqzuri.webp" },
{ name:"Erza Scarlet", anime:"Fairy Tail", first:"Episode 4", img:"https://wallpapers.com/images/high/erza-scarlet-1080-x-1920-wallpaper-u8imd2ydifw92nup.webp" },
{ name:"Juvia Lockser", anime:"Fairy Tail", first:"Episode 21", img:"https://wallpapers.com/images/high/juvia-lockser-1600-x-1103-wallpaper-gklq2nqmfpwqq60n.webp" },
{ name:"Kaguya Shinomiya", anime:"Kaguya-sama", first:"Episode 1", img:"https://wallpapers.com/images/high/kaguya-sama-love-is-war-zv3ms1t9labfsk1p.webp" },
{ name:"Chika Fujiwara", anime:"Kaguya-sama", first:"Episode 1", img:"https://4kwallpapers.com/images/walls/thumbs_3t/16162.jpg" },
{ name:"Frieren", anime:"Frieren Beyond Journey's End", first:"Episode 1", img:"https://wallpapers.com/images/high/elven-mage-frieren-contemplative-journey-26rwlnum3uzoexzy.webp" },
{ name:"Maomao", anime:"The Apothecary Diaries", first:"Episode 1", img:"https://i.pinimg.com/736x/53/98/b3/5398b32834a98ed3a5fcc3f37f7193e5.jpg" },
{ name:"Akane Kinoshita", anime:"My Love Story with Yamada-kun at Lv999", first:"Episode 1", img:"https://i.pinimg.com/1200x/87/33/6b/87336b2e07233383e54a36094ab8d1c0.jpg" },
{ name:"Rem", anime:"Re:Zero", first:"Episode 11", img:"https://i.pinimg.com/736x/c4/ac/64/c4ac640eb1e132a5541664ab07328e46.jpg" },
{ name:"Ram", anime:"Re:Zero", first:"Episode 11", img:"https://i.pinimg.com/736x/cd/4e/d0/cd4ed01accd83254ee90c6d59891073c.jpg" },
{ name:"Sinon", anime:"Sword Art Online II", first:"Episode 1", img:"https://i.pinimg.com/736x/ed/43/64/ed43644dcae030f25afac2ac222f55de.jpg" },
{ name:"Mikasa Ackerman", anime:"Attack on Titan", first:"Episode 1", img:"https://i.pinimg.com/736x/56/61/34/566134dcb9430e1005f5b778819485de.jpg" },
{ name:"Makima", anime:"Chainsaw Man", first:"Episode 1", img:"https://i.pinimg.com/736x/b9/48/47/b94847032d187b4617c5a8467e860333.jpg" },
{ name:"Power", anime:"Chainsaw Man", first:"Episode 2", img:"https://i.pinimg.com/736x/44/e9/18/44e9181bcfd5513424a982c1eaa1efe0.jpg" },
{ name:"Nami", anime:"One Piece", first:"Episode 1", img:"https://i.pinimg.com/736x/bf/3b/17/bf3b171463c1e215086adda75b2a7d3d.jpg" },
{ name:"Nico Robin", anime:"One Piece", first:"Episode 67", img:"https://i.pinimg.com/736x/bf/07/a9/bf07a9ef2833c3a790a6c4df3f6cc2fe.jpg" },
{ name:"Rukia Kuchiki", anime:"Bleach", first:"Episode 1", img:"https://i.pinimg.com/1200x/07/92/22/079222e2c501e5cbb20e8c45040371fd.jpg" },
{ name:"Orihime Inoue", anime:"Bleach", first:"Episode 2", img:"https://i.pinimg.com/736x/41/4f/50/414f50733aa5c5eedce0ced80aaf9f78.jpg" },
{ name:"C.C.", anime:"Code Geass", first:"Episode 1", img:"https://i.pinimg.com/736x/f5/58/95/f55895a482ea6976e5e46d8c6e9a2707.jpg" },
{ name:"Ochaco Uraraka", anime:"My Hero Academia", first:"Episode 1", img:"https://i.pinimg.com/736x/67/57/9c/67579ca049af72c18b8d6895ac0aa00a.jpg" },
{ name:"Winry Rockbell", anime:"Fullmetal Alchemist Brotherhood", first:"Episode 2", img:"https://i.pinimg.com/736x/02/5b/b3/025bb342f2154ca43ae289f7b73b1869.jpg" },
{ name:"Tatsumaki", anime:"One-Punch Man", first:"Episode 5", img:"https://i.pinimg.com/1200x/41/26/e4/4126e4daabe78d16c69e2fa421fd15ac.jpg" },
{ name:"Riza Hawkeye", anime:"Fullmetal Alchemist Brotherhood", first:"Episode 1", img:"https://i.pinimg.com/736x/63/94/69/63946966834bbfa7e823e8c15202ca1f.jpg" },
{ name:"Kaori Miyazono", anime:"Your Lie in April", first:"Episode 1", img:"https://i.pinimg.com/736x/85/b0/a5/85b0a5e523e59b48298f743d94ed7367.jpg" },
{ name:"Erina Nakiri", anime:"Food Wars", first:"Episode 1", img:"https://i.pinimg.com/1200x/f6/9a/f7/f69af773a86a2a0e565328ff7148c6e0.jpg" },
{ name:"Noelle Silva", anime:"Black Clover", first:"Episode 3", img:"https://i.pinimg.com/736x/95/4b/52/954b529c59ba7099432b4bb18ac68b25.jpg" },
{ name:"Albedo", anime:"Overlord", first:"Episode 1", img:"https://i.pinimg.com/736x/54/9f/62/549f62b7a8ca907ccd8734579256a42c.jpg" },
{ name:"Misa Amane", anime:"Death Note", first:"Episode 2", img:"https://i.pinimg.com/736x/0d/b5/75/0db57584ad8d9647edc493316ad515ce.jpg" },
{ name:"Shouko Komi", anime:"Komi Can't Communicate", first:"Episode 1", img:"https://i.pinimg.com/736x/9f/14/f8/9f14f89839cc2f16c51e1adc285bd70b.jpg" },
{ name:"Lucy", anime:"Cyberpunk Edgerunners", first:"Episode 1", img:"https://i.pinimg.com/736x/b6/93/a5/b693a577849ff44a9e97a2e461f1220d.jpg" },
{ name:"Momo Ayase", anime:"Dandadan", first:"Episode 1", img:"https://i.pinimg.com/736x/ae/6d/f9/ae6df95dafb57dade126a75ba46ee9bb.jpg" },
];

function openWaifus(){
  if (typeof closeMenu === 'function') closeMenu();
  var chatBubble = document.getElementById('chatBubble');
  if (chatBubble) chatBubble.style.display = 'none';

  const overlay = document.getElementById("waifuOverlay");
  const grid = document.getElementById("waifuGrid");

  if (overlay.style.display === "block") return;

  history.pushState(null, '', 'waifus');

  document.body.style.overflow = 'hidden';

  grid.innerHTML = "";

  waifus.forEach((w, index) => {

    grid.innerHTML += `

      <div class="waifu-card">

        <div class="waifu-inner">

          <div class="waifu-front">

            <img src="${w.img}" alt="${w.name}">

            <div class="waifu-badge">
              #${index + 1}
            </div>

            <div class="waifu-info">
              <h3>${w.name}</h3>
            </div>

          </div>

          <div class="waifu-back">

            <h3>${w.anime}</h3>

            <p>${w.first}</p>

          </div>

        </div>

      </div>

    `;

  });

  overlay.style.display = "block";

  requestAnimationFrame(() => {

    document.querySelectorAll(".waifu-card").forEach(card => {

      card.addEventListener("click", () => {
        card.classList.toggle("flip");
      });

    });

  });

}

function closeWaifus(){
  var ov = document.getElementById("waifuOverlay");
  if (ov && ov.style.display === "block") history.replaceState(null, '', '.');
  if (ov) ov.style.display = "none";
  document.body.style.overflow = '';
  var chatBubble = document.getElementById('chatBubble');
  var lastPathPart = location.pathname.replace(/\/+$/, '').split('/').pop();
  if (chatBubble && (!lastPathPart || lastPathPart === 'home' || lastPathPart === 'index.html' || lastPathPart === 'my-anime-list')) {
    chatBubble.style.display = 'flex';
  }
}

function filterWaifus(val) {
  const q = val.toLowerCase().trim();
  document.querySelectorAll("#waifuGrid .waifu-card").forEach(card => {
    const name = card.querySelector(".waifu-info h3")?.textContent?.toLowerCase() || '';
    const anime = card.querySelector(".waifu-back h3")?.textContent?.toLowerCase() || '';
    card.style.display = (!q || name.includes(q) || anime.includes(q)) ? '' : 'none';
  });
}

function showToast(title, msg, type) {
  const existing = document.querySelector('.award-toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.className = 'award-toast';
  toast.innerHTML = `<strong>${title}</strong><br>${msg}`;
  Object.assign(toast.style, {
    position:'fixed', bottom:'30px', right:'30px', zIndex:'9999',
    padding:'16px 24px', borderRadius:'12px', color:'#fff',
    fontFamily:'Rajdhani, sans-serif', fontSize:'1.1rem',
    boxShadow:'0 8px 32px rgba(0,0,0,0.4)', opacity:'0',
    transform:'translateY(20px)', transition:'all 0.4s ease',
    background: type === 'warning' ? 'linear-gradient(135deg,#ff416c,#ff4b2b)' : '#333'
  });
  document.body.appendChild(toast);
  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';
  });
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(20px)';
    setTimeout(() => toast.remove(), 400);
  }, 3500);
}

function hideAllSections() {
  document.body.classList.remove('ag-playing');
  var ids = ['scrollProgress', 'topFiveDropdown', 'analysisContainer', 'topSecretsContainer', 'hotTakesContainer', 'chatBubble', 'grid', 'animeQuestContainer', 'nowStrip', 'gamesHubContainer'];
  ids.forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
  var selectors = ['.counter-container', '.search-wrap', '.filter-section', '.anime-footer', '.mood-picker', '.quote-wrap', '.copy-all-wrap'];
  selectors.forEach(function(sel) {
    var el = document.querySelector(sel);
    if (el) el.style.display = 'none';
  });
  closeFloatingOverlays();
  if (typeof closeSuggestion === 'function') closeSuggestion();
}

// Crown Conquest (and any other floating overlay) is not one of the normal
// sections, so it has to be told to slide down when the visitor goes elsewhere
var _overlayClosing = false;
function closeFloatingOverlays() {
  if (_overlayClosing) return;
  if (location.pathname.indexOf('/tournament') > -1) return;   // it is the page we are on
  _overlayClosing = true;
  try { if (typeof window.closeTournament === 'function') window.closeTournament(); } catch (e) {}
  window.setTimeout(function () { _overlayClosing = false; }, 400);
}

// any route change closes the floating panels - not only the section buttons
(function () {
  var push = history.pushState, replace = history.replaceState;
  history.pushState = function () {
    var r = push.apply(history, arguments);
    closeFloatingOverlays();
    return r;
  };
  history.replaceState = function () {
    var r = replace.apply(history, arguments);
    closeFloatingOverlays();
    return r;
  };
})();

function showChartLoading() {
  ['pieChart', 'ottChart', 'studioChart', 'episodeChart', 'ratingChart'].forEach(function(id) {
    var c = document.getElementById(id);
    if (!c) return;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#b0d4f0';
    ctx.font = '14px Exo 2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Loading...', c.width / 2, c.height / 2);
  });
}

function showAllAwardWinners() {
  history.pushState(null, '', 'aoy');
  closeWaifus();
  hideAllSections();
  var _awTitle = document.querySelector('.header h1');
  if (_awTitle) _awTitle.style.display = '';
  const grid = document.getElementById('grid');
  if (grid) grid.style.display = 'grid';
  const cards = Array.from(document.querySelectorAll('.card'));

  cards.forEach(card => {
    card.classList.add('hidden');
    card.style.display = "none";
  });

  const mainTitle = document.querySelector('.header h1');
  if (mainTitle) mainTitle.style.display = '';
  if (mainTitle) {
    mainTitle.textContent = 'Crunchyroll Anime of the Year Winners';
    mainTitle.setAttribute('data-text', 'Crunchyroll Anime of the Year Winners');
    mainTitle.style.fontSize = "clamp(1.2rem, 3.5vw, 2rem)";
  }

  const years = Object.keys(AWARD_WINNERS).sort((a, b) => b - a);
  let foundCount = 0;

  years.forEach(year => {
    const winner = AWARD_WINNERS[year];
    if (winner.id === null) return;

    const matchingCard = cards.find(card => {
      const numEl = card.querySelector('.number');
      return numEl && parseInt(numEl.textContent.replace(/\D/g, '')) === winner.id;
    });

    if (matchingCard) {
      /* clone: the same anime can win more than one year (e.g. Jujutsu
         Kaisen in 2021 and 2024) and moving the original node would only
         show it once */
      const winnerCard = matchingCard.cloneNode(true);
      winnerCard.classList.add('award-clone');
      winnerCard.classList.remove('hidden');
      winnerCard.style.display = "block";
      const badge = winnerCard.querySelector('.badge');
      if (badge) badge.textContent = `👑 ${year} WINNER`;
      grid.appendChild(winnerCard);
      foundCount++;
    }
  });

  if (typeof closeMenu === 'function') closeMenu();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goHome(fromHistory) {
  const homePath = getAppRoute('home');
  if (!fromHistory && location.pathname !== homePath) history.pushState(null, '', homePath);
  document.body.classList.remove('ag-playing');
  closeWaifus();
  closeFloatingOverlays();

  var ids = ['analysisContainer', 'topSecretsContainer', 'hotTakesContainer', 'topFiveDropdown', 'animeQuestContainer', 'gamesHubContainer'];
  ids.forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  var pb = document.getElementById('scrollProgress');
  if (pb) pb.style.display = 'block';

  var grid = document.getElementById('grid');
  if (grid) {
    grid.style.display = '';
    /* drop the cloned award cards from a previous winners view */
    Array.prototype.forEach.call(grid.querySelectorAll('.card.award-clone'), function (c) { c.remove(); });
    var allCards = Array.from(document.querySelectorAll('.card'));
    allCards.sort(function(a, b) {
      var numA = parseInt((a.querySelector('.number') || {}).textContent.replace(/\D/g, '') || '0');
      var numB = parseInt((b.querySelector('.number') || {}).textContent.replace(/\D/g, '') || '0');
      return numA - numB;
    }).forEach(function(card) {
      card.classList.remove('hidden');
      card.style.display = '';
      var badge = card.querySelector('.badge');
      var originalNum = (card.querySelector('.number') || {}).textContent.replace(/\D/g, '');
      if (badge) badge.textContent = '#' + originalNum;
      grid.appendChild(card);
    });
  }

  var showEls = ['.counter-container', '.search-wrap', '.filter-section', '.anime-footer', '.mood-picker', '.quote-wrap', '.copy-all-wrap'];
  showEls.forEach(function(sel) {
    var el = document.querySelector(sel);
    if (el) el.style.display = '';
  });
  var counter = document.querySelector('.counter-container');
  if (counter) counter.style.display = 'flex';
  var search = document.querySelector('.search-wrap');
  if (search) search.style.display = 'flex';
  var chatBubble = document.getElementById('chatBubble');
  if (chatBubble) chatBubble.style.display = 'flex';
  var nowStrip = document.getElementById('nowStrip');
  if (nowStrip && nowStrip.innerHTML) nowStrip.style.display = '';

  var mainTitle = document.querySelector('.header h1');
  if (mainTitle) {
    mainTitle.style.display = '';
    mainTitle.textContent = "Let's See What Anime I Have Watched:-";
    mainTitle.setAttribute('data-text', "Let's See What Anime I Have Watched:-");
    mainTitle.style.fontSize = '';
  }

  if (typeof toggleDuelMode === 'function' && window.DuelState && window.DuelState.isActive) {
    toggleDuelMode();
  }

  if (typeof removeOverlay === 'function') removeOverlay();

  if (typeof closeMenu === 'function') closeMenu();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Unified back-navigation handler for section views
window.addEventListener('popstate', function () {
  var ov = document.getElementById('waifuOverlay');
  if (ov && ov.style.display === 'block' && !location.pathname.endsWith('/waifus')) {
    closeWaifus(); return;
  }
  /* tier list overlay follows the URL - it appears only on /tier-list.
     Both directions: leaving the route closes it, returning to the route
     reopens it (otherwise back/forward could show the URL without the panel). */
  if (window.TierList && typeof window.TierList.open === 'function' && typeof window.TierList.close === 'function') {
    var tlOv = document.querySelector('.tl2-overlay, .tl-overlay');
    var tlWantOpen = location.pathname.endsWith('/tier-list');
    var tlIsOpen = !!(tlOv && tlOv.classList && tlOv.classList.contains('show'));
    if (tlWantOpen && !tlIsOpen) window.TierList.open();
    else if (!tlWantOpen && tlIsOpen) window.TierList.close();
  }
  if (location.pathname.endsWith('/home')) {
    goHome(true); return;
  }
  var ht = document.getElementById('hotTakesContainer');
  var ac = document.getElementById('analysisContainer');
  var ts = document.getElementById('topSecretsContainer');
  var h1 = document.querySelector('.header h1');
  var inSection = (ht && ht.style.display === 'block') ||
                  (ac && ac.style.display === 'block') ||
                  (ts && ts.style.display === 'block') ||
                  (h1 && h1.textContent === 'Crunchyroll Anime of the Year Winners');
  if (inSection) {
    var onPath = location.pathname.endsWith('/hot-takes') ||
                 location.pathname.endsWith('/analysis') ||
                 location.pathname.endsWith('/top-secrets') ||
                 location.pathname.endsWith('/aoy');
    if (!onPath) goHome();
  }
});

  const analysisBtn = document.getElementById('analysisSideBtn');
  const analysisContainer = document.getElementById('analysisContainer');
  if (analysisBtn && analysisContainer) {
    analysisBtn.onclick = function(e) {
      e.preventDefault();
      history.pushState(null, '', 'analysis');
      closeWaifus();
      hideAllSections();
      analysisContainer.style.display = 'block';
      const mainTitle = document.querySelector('.header h1');
      if (mainTitle) mainTitle.style.display = '';
      if (mainTitle) {
        mainTitle.textContent = 'Analysis';
        mainTitle.setAttribute('data-text', 'Analysis');
      }

      showChartLoading();
      void analysisContainer.offsetHeight;
      drawPieChart();
      setTimeout(() => { try { drawOttPie(); } catch(e) { console.error(e); } }, 200);
      setTimeout(() => { try { drawStudioPie(); } catch(e) { console.error(e); } }, 400);
      setTimeout(() => { try { drawRatingChart(); } catch(e) { console.error(e); } }, 600);
      setTimeout(() => { try { drawEpisodePie(); } catch(e) { console.error(e); } }, 800);
      if (typeof closeMenu === 'function') closeMenu();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  }

  const topFiveBtn = document.getElementById('topFiveSideBtn');
  const topFiveContainer = document.getElementById('topFiveDropdown');
  if (topFiveBtn && topFiveContainer) {
    topFiveBtn.onclick = function(e) {
      e.preventDefault();
      history.pushState(null, '', 'top-5');
      closeWaifus();
      hideAllSections();
      topFiveContainer.style.display = 'block';
      if (!document.getElementById('topFiveNote')) {
        var note = document.createElement('div');
        note.id = 'topFiveNote';
        note.style.cssText = 'text-align:center;font-size:13px;color:#ff4444;padding:8px 12px;margin:6px 0 10px;border-bottom:1px solid rgba(255,215,0,0.2);';
        note.textContent = "⚠️ That's My opinion — Drop Yours on Hot Takes";
        var heading = topFiveContainer.querySelector('.topfive-results');
        if (heading) heading.after(note);
      }
      filterTopFive('Action');
      var mainTitle = document.querySelector('.header h1');
      if (mainTitle) {
        mainTitle.textContent = 'Top 5 Picks';
        mainTitle.setAttribute('data-text', 'Top 5 Picks');
      }
      if (typeof closeMenu === 'function') closeMenu();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  }

  const topSecretsBtn = document.getElementById('topSecretsBtn');
  const topSecretsContainer = document.getElementById('topSecretsContainer');
  if (topSecretsBtn && topSecretsContainer) {
    topSecretsBtn.onclick = function(e) {
      e.preventDefault();
      history.pushState(null, '', 'top-secrets');
      closeWaifus();
      hideAllSections();
      topSecretsContainer.style.display = 'block';
      const mainTitle = document.querySelector('.header h1');
      if (mainTitle) mainTitle.style.display = '';
      if (mainTitle) {
        mainTitle.textContent = ' Top Secrets';
        mainTitle.setAttribute('data-text', ' Top Secrets');
      }
      if (typeof closeMenu === 'function') closeMenu();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  }

  const hotTakesBtn = document.getElementById('hotTakesBtn');
  const hotTakesContainer = document.getElementById('hotTakesContainer');
  if (hotTakesBtn && hotTakesContainer) {
    hotTakesBtn.onclick = function(e) {
      e.preventDefault();
      history.pushState(null, '', 'hot-takes');
      closeWaifus();
      hideAllSections();
      hotTakesContainer.style.display = 'block';
      try {
        if (window.FardinBotCheck) window.FardinBotCheck.mount(document.getElementById('htTurnstile'), 'hot-takes');
      } catch (e) {}
      const mainTitle = document.querySelector('.header h1');
      if (mainTitle) mainTitle.style.display = '';
      if (mainTitle) {
        mainTitle.textContent = ' Hot Takes';
        mainTitle.setAttribute('data-text', ' Hot Takes');
      }
      if (typeof closeMenu === 'function') closeMenu();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  }

  const animeQuestBtn = document.getElementById('animeQuestBtn');
  const animeQuestContainer = document.getElementById('animeQuestContainer');
  if (animeQuestBtn && animeQuestContainer) {
    animeQuestBtn.onclick = function(e) {
      e.preventDefault();
      history.pushState(null, '', 'anime-quest');
      closeWaifus();
      hideAllSections();
      animeQuestContainer.style.display = 'block';
      const mainTitle = document.querySelector('.header h1');
      if (mainTitle) mainTitle.style.display = '';
      if (mainTitle) {
        mainTitle.innerHTML = '<span class="h1-emoji">🎮</span> Anime Quest';
        mainTitle.setAttribute('data-text', '🎮 Anime Quest');
      }
      if (typeof closeMenu === 'function') closeMenu();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      loadQuestScripts().then(function () {
        if (typeof initQuest === 'function') initQuest();
      }).catch(function (err) {
        if (window.console) console.error('quest load:', err);
      });
    };
  }

  // Copy site name from copy buttons
  document.addEventListener('click', function(e) {
    const btn = e.target.closest('.copy-btn');
    if (!btn) return;
    const card = btn.closest('.site-card');
    if (!card) return;
    const name = card.dataset.name;
    if (!name) return;
    navigator.clipboard.writeText(name).then(() => {
      btn.classList.add('copied');
      btn.textContent = '✅';
      let toast = document.getElementById('copyToast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'copyToast';
        toast.style.cssText = 'position:fixed;bottom:30px;left:50%;transform:translateX(-50%);background:rgba(10,14,26,0.95);color:#ffd700;font-family:Exo 2,sans-serif;font-size:14px;font-weight:600;padding:10px 22px;border-radius:10px;border:1px solid rgba(255,215,0,0.3);box-shadow:0 0 20px rgba(255,215,0,0.15);z-index:9999;white-space:nowrap;opacity:0;transition:opacity 0.3s;pointer-events:none;';
        document.body.appendChild(toast);
      }
      toast.textContent = `✅ Copied: ${name}`;
      toast.style.opacity = '1';
      clearTimeout(toast._hide);
      toast._hide = setTimeout(() => { toast.style.opacity = '0'; }, 2000);
      setTimeout(() => { btn.classList.remove('copied'); btn.textContent = '📋'; }, 1500);
    });
  });

  // Home shows petals normally
  const homeBtn = document.getElementById('homeLink');
  if(homeBtn) {
    homeBtn.onclick = function(e) {
      e.preventDefault();
      goHome();
    };
  }

  const topbarHome = document.getElementById('topbarHome');
  if (topbarHome) {
    topbarHome.addEventListener('click', function () {
      goHome();
    });
    topbarHome.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      goHome();
    });
  }
// ===============================
// SUGGESTION PANEL
// ===============================

/* ═══ Cloudflare Turnstile bot-check helper (Hot Takes + Suggestions) ═══ */
var FARDIN_TURNSTILE_KEY = '0x4AAAAAAFdDwRBQYy3Tl_Od';
var FARDIN_TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
(function () {
  var handles = {};
  function loadScript(cb) {
    if (window.turnstile) { cb(true); return; }
    var s = document.getElementById('fardinTurnstileScript');
    if (!s) {
      s = document.createElement('script');
      s.id = 'fardinTurnstileScript';
      s.src = FARDIN_TURNSTILE_SRC;
      s.async = true; s.defer = true;
      s.onload = function () { cb(!!window.turnstile); };
      s.onerror = function () { cb(false); };
      (document.head || document.documentElement).appendChild(s);
      return;
    }
    var tries = 0;
    (function wait() {
      if (window.turnstile) { cb(true); return; }
      if (tries++ > 60) { cb(false); return; }
      setTimeout(wait, 150);
    })();
  }
  function mount(el, key) {
    if (!el) return null;
    if (handles[key]) return handles[key];
    var handle = {
      el: el, token: '', available: false, loading: true, mounted: false, widgetId: null,
      reset: function () {
        handle.token = '';
        if (handle.mounted && window.turnstile && handle.widgetId != null) {
          try { window.turnstile.reset(handle.widgetId); } catch (e) {}
        }
      }
    };
    handles[key] = handle;
    loadScript(function (ok) {
      handle.loading = false;
      handle.available = !!ok && !!window.turnstile;
      if (!handle.available) {
        el.innerHTML = '<span class="bot-check-offline">Bot check unavailable right now \u2014 you can still submit.</span>';
        return;
      }
      try {
        handle.widgetId = window.turnstile.render(el, {
          sitekey: FARDIN_TURNSTILE_KEY,
          theme: 'dark',
          callback: function (token) { handle.token = token || ''; },
          'expired-callback': function () { handle.token = ''; },
          'error-callback': function () { handle.token = ''; }
        });
        handle.mounted = true;
        el.setAttribute('data-mounted', '1');
      } catch (e) {
        handle.available = false;
        el.innerHTML = '<span class="bot-check-offline">Bot check unavailable right now \u2014 you can still submit.</span>';
      }
    });
    return handle;
  }
  window.FardinBotCheck = { mount: mount };
})();

const suggestionPanel = document.getElementById("suggestionPanel");

function openSuggestion() {
  suggestionPanel.classList.add("open");
  try {
    if (window.FardinBotCheck) window.FardinBotCheck.mount(document.getElementById('sugTurnstile'), 'suggestion');
  } catch (e) {}
}

/* Suggestion form: Turnstile check + AJAX submit to the same Formspree inbox */
(function () {
  var form = document.querySelector('.suggestion-form');
  if (!form) return;
  var status = document.getElementById('sugStatus');
  function ensureBot() {
    return window.FardinBotCheck ? window.FardinBotCheck.mount(document.getElementById('sugTurnstile'), 'suggestion') : null;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bot = ensureBot();
    if (bot) {
      if (bot.loading) {
        if (status) { status.textContent = 'Loading the human check\u2026'; status.className = 'sug-status is-bad'; }
        return;
      }
      if (bot.available && !bot.token) {
        if (status) { status.textContent = 'Please complete the Cloudflare human check first.'; status.className = 'sug-status is-bad'; }
        return;
      }
    }
    var nameEl = form.querySelector('[name="username"]');
    var animeEl = form.querySelector('[name="anime"]');
    if (!nameEl || !String(nameEl.value || '').trim() || !animeEl || !String(animeEl.value || '').trim()) {
      if (status) { status.textContent = 'Please fill in your name and the anime name.'; status.className = 'sug-status is-bad'; }
      return;
    }
    if (status) { status.textContent = 'Sending suggestion\u2026'; status.className = 'sug-status'; }
    var btn = form.querySelector('.send-btn');
    if (btn) btn.disabled = true;
    fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' }
    }).then(function (r) {
      if (!r.ok) throw new Error('request failed');
      return r;
    }).then(function () {
      if (status) { status.textContent = 'Suggestion sent! Thank you.'; status.className = 'sug-status is-ok'; }
      form.reset();
      if (bot) bot.reset();
    }).catch(function () {
      if (status) { status.textContent = 'Could not send right now. Please try again.'; status.className = 'sug-status is-bad'; }
    }).then(function () {
      if (btn) btn.disabled = false;
    });
  });
})();

function closeSuggestion() {
  suggestionPanel.classList.remove("open");
}

function openOwnerInfo() {
  var p = document.getElementById('ownerPanel');
  if (!p) return;
  p.classList.add('open');
  p.setAttribute('aria-hidden', 'false');
  var closeBtn = p.querySelector('.owner-close');
  if (closeBtn) setTimeout(function () { try { closeBtn.focus({ preventScroll: true }); } catch (e) { closeBtn.focus(); } }, 120);
}
function closeOwnerInfo() {
  var p = document.getElementById('ownerPanel');
  if (!p) return;
  p.classList.remove('open');
  p.setAttribute('aria-hidden', 'true');
  if (document.activeElement && p.contains(document.activeElement)) {
    try { document.activeElement.blur(); } catch (e) {}
  }
}
(function () {
  var p = document.getElementById('ownerPanel');
  if (!p) return;
  p.addEventListener('click', function (e) { if (e.target === p) closeOwnerInfo(); });
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Escape' || e.key === 'Esc') && p.classList.contains('open')) closeOwnerInfo();
  });
})();
function copyEmail() {
  var email = 'fardinsenpai.io@gmail.com';
  if (navigator.clipboard) {
    navigator.clipboard.writeText(email);
  } else {
    var ta = document.createElement('textarea');
    ta.value = email; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); document.body.removeChild(ta);
  }
  var t = document.createElement('div');
  t.textContent = '✓ Email copied!';
  t.style.cssText = 'position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:rgba(10,10,16,0.94);color:#fff;padding:12px 20px;border-radius:999px;border:1px solid rgba(0,242,254,0.45);font:700 13px/1 "Rajdhani",sans-serif;letter-spacing:.8px;z-index:100010;box-shadow:0 12px 34px rgba(0,0,0,0.65),0 0 24px -8px rgba(0,242,254,0.65);backdrop-filter:blur(12px);transition:opacity .3s';
  document.body.appendChild(t);
  setTimeout(function() { t.style.opacity = '0'; setTimeout(function() { t.remove(); }, 300); }, 1500);
}

(function () {
  const GENRES = {
    "All":        { icon: "✦", nums: null },
    "Action":        { icon: "⚔", nums: new Set([1,2,3,4,5,6,7,8,10,11,13,14,15,16,17,19,22,23,24,26,27,28,29,30,32,34,36,37,40,42,43,46,48,49,50,52,55,61,62,63,64,65,66,67,68,69,70,73,74,75,76,78,80,81,85,86,89,90,92,93,94,97,98,99,100,102,104,105,106,107,114,115,116,118,125,126,127,129,130,135,136,137,139,140,141,146,149,152,158,162,165,169,170,173,174,175,179,180,181,184,187,188,190,194,195,198,199,201,202,203,205,212,214,218,220,221,225,226,227,228,230,231,232,234,237,240,242,243,246,247,248,253,255,256,258,259,261,262,263,264,266,268,269,270,272,273,279,280,282,283,284,285,286,287,288,289,290,291,292,293,294]) },
    "Adventure":        { icon: "🗺", nums: new Set([1,2,3,4,5,6,7,10,13,17,18,25,29,36,37,39,46,62,64,66,76,79,81,93,100,104,105,118,120,126,128,134,135,136,137,143,149,154,155,156,160,161,163,165,167,171,179,181,182,183,188,189,191,206,207,208,209,214,216,224,231,233,237,239,240,249,253,258,259,260,261,262,263,264,265,266,268,270,271,272,273,274,275,280,281,282,283,284,285,286,288,291,292,293,294]) },
    "Comedy":        { icon: "🃏", nums: new Set([4,5,7,14,15,19,23,32,33,40,43,56,62,63,65,67,69,70,74,84,85,90,101,105,108,115,117,123,131,133,134,138,139,140,144,148,150,151,154,155,157,162,169,171,175,176,185,186,195,196,197,198,199,201,213,215,219,220,221,222,229,230,238,241,243,245,250,253,256,257,260,271,272,273,274,280,281,285,289,290,293,294]) },
    "Sports":        { icon: "🏆", nums: new Set([8,9,16,21,30,44,94,96,98,110,125,129,132,200,202,235,246]) },
    "Isekai":        { icon: "🌌", nums: new Set([18,34,52,63,68,69,82,89,90,93,99,102,105,114,115,117,120,127,128,131,133,134,135,137,139,142,143,149,154,155,160,161,163,165,167,169,170,171,173,174,175,181,184,185,187,189,194,198,199,201,207,208,209,212,214,216,218,222,226,228,232,233,236,238,250,253,256,258,259,260,261,262,264,265,267,270,275,280,281,284,292,294]) },
    "High School":        { icon: "🏫", nums: new Set([1, 11, 14, 15, 16, 20, 21, 27, 30, 31, 32, 33, 41, 48, 51, 56, 59, 64, 71, 72, 73, 82, 83, 84, 101, 103, 108, 109, 113, 118, 119, 122, 123, 134, 144, 151, 176, 177, 185, 186, 195, 197, 200, 201, 210, 211, 219, 223, 225, 241, 246, 251, 252]) },
    "Sci-Fi":        { icon: "🚀", nums: new Set([25,26,61,65,71,73,75,78,106,135,141,164,183,213,217,234,242,247,255,263]) },
    "Dark / Horror":        { icon: "💀", nums: new Set([10,11,12,22,24,27,28,29,40,42,47,48,49,50,52,53,65,66,67,68,73,75,76,95,99,100,114,116,130,141,152,158,159,170,172,180,182,184,190,203,205,214,217,225,228,231,242,247,248,249,251,279,283,289]) },
    "Romcom":        { icon: "💕", nums: new Set([20,35,38,41,45,51,57,58,59,60,71,72,77,80,82,83,84,85,87,91,103,106,108,109,112,113,122,132,138,142,153,159,162,166,168,177,185,193,197,207,210,211,219,223,238,240,241,243,245,252,265,267,269,275,276,286,291]) },
    "Slice of Life":        { icon: "🌸", nums: new Set([12,19,20,27,31,35,38,39,43,47,51,54,57,58,59,72,77,79,83,88,95,103,109,111,112,113,119,121,122,123,124,133,138,144,145,147,148,150,151,153,156,157,160,161,164,166,168,172,176,177,178,186,189,191,192,193,196,204,206,208,210,213,215,219,222,223,224,235,241,245,252,257,259,269,271,281,291,292]) },
    "Historical":        { icon: "📜", nums: new Set([13,24,42,49,77,86,88,92,97,146,158,168,227,275]) },
    "Psychological":        { icon: "🧠", nums: new Set([12,25, 29, 31, 47, 53,54, 68, 73,76,78, 95, 135,152,170,186, 205, 244, 254]) },
    "Magical":        { icon: "✨", nums: new Set([1,5,6,7,17,18,32,34,52,63,68,69,82,89,90,93,99,102,105,114,115,117,120,127,128,131,133,134,135,137,139,142,143,149,154,155,161,163,165,167,171,175,181,185,195,199,201,208,212,216,226,232,236,238,256,259,260,264,265,267,275,280,281,292]) },
    "Sad":        { icon: "😢", nums: new Set([11,12,14,29,31,38,42,47,49,53,54,68,73,76,78,95,135,152,170,186,205,217,223,244,248,249,251,254]) },
    "Overpowered":        { icon: "💥", nums: new Set([1,5,6,7,17,32,76,93,99,102,105,114,120,131,134,135,149,154,160,165,173,174,181,184,187,189,195,198,201,207,208,209,214,226,250,253,258,261,262,267,270,294,999]) },

  };
// Just 1 line add for global expose
  window.ANIME_GENRES = GENRES;
  function getTotalCards() { return document.querySelectorAll('.card').length; }

  function injectCardGenres() {
    const genreNames = Object.keys(GENRES).filter(n => n !== 'All');
    document.querySelectorAll('.card').forEach(card => {
      const n = parseInt((card.querySelector('.number') || {}).textContent?.match(/\d+/)?.[0], 10);
      if (isNaN(n)) return;
      const genres = genreNames.filter(name => {
        const set = GENRES[name].nums;
        return set && set.has(n);
      });
      if (genres.length === 0) return;
      if (card.querySelector('.back-genre')) return;
      const backContent = card.querySelector('.back-content');
      if (!backContent) return;
      const genreDiv = document.createElement('div');
      genreDiv.className = 'back-genre';
      genreDiv.textContent = genres.join(' · ');
      const title = backContent.querySelector('.back-title');
      if (title && title.nextSibling) {
        backContent.insertBefore(genreDiv, title.nextSibling);
      } else {
        const hint = backContent.querySelector('.back-tap-hint');
        if (hint) {
          backContent.insertBefore(genreDiv, hint);
        } else {
          backContent.appendChild(genreDiv);
        }
      }
    });
  }

  function countForGenre(name) {
    const set = GENRES[name].nums;
    if (!set) return getTotalCards();
    let c = 0;
    document.querySelectorAll('.card').forEach(card => {
      const n = parseInt((card.querySelector('.number') || {}).textContent?.match(/\d+/)?.[0], 10);
      if (!isNaN(n) && set.has(n)) c++;
    });
    return c;
  }

  function getNum(card) {
    const el = card.querySelector('.number');
    if (!el) return null;
    const m = el.textContent.match(/\d+/);
    return m ? parseInt(m[0], 10) : null;
  }

  function buildPills() {
    const wrap = document.getElementById('pillsWrap');
    if (!wrap) return;
    Object.entries(GENRES).forEach(([name, g]) => {
      const btn = document.createElement('button');
      btn.className = 'pill' + (name === 'All' ? ' active' : '');
      btn.dataset.genre = name;
      const cnt = countForGenre(name);
      btn.innerHTML = `<span style="font-size:14px">${g.icon}</span>${name}<span class="pill-count">${cnt}</span>`;
      btn.addEventListener('click', () => applyFilter(name));
      wrap.appendChild(btn);
    });
  }

  function applyFilter(name) {
    const set = GENRES[name].nums;
    const cards = document.querySelectorAll('.card');
    let vis = 0;
    cards.forEach(card => {
      const n = getNum(card);
      const show = n !== null && (!set || set.has(n));
      card.style.display = '';
      card.classList.toggle('hidden', !show);
      if (show) vis++;
    });
    updateBadgeNumbers();
    document.querySelectorAll('.pill').forEach(p =>
      p.classList.toggle('active', p.dataset.genre === name));
    const status = document.getElementById('filterStatus');
    if (status) status.innerHTML = `Showing <strong>${vis}</strong> of <strong>${getTotalCards()}</strong> anime`;
    const clr = document.getElementById('clearBtn');
    if (clr) clr.classList.toggle('hidden', name === 'All');
    // the now-strip stays visible while a genre filter is on
    // block the END dock button while a genre filter is active
    window.__genreFilterActive = (name !== 'All');
    if (typeof window.__syncQuoteVisibility === 'function') window.__syncQuoteVisibility();
    if (typeof window.__repaintScrollDock === 'function') window.__repaintScrollDock();
  }

  // ===== chat chips: one per genre, so the chat can recommend from ANY genre =====
  // The four chips that were already there stay exactly as they are — this only fills the gaps.
  const CHAT_CHIP_ICON = { 'Romcom': '💗' };   // 💕 is already taken by the Romance chip
  function buildChatGenreChips() {
    const row = document.getElementById('chatGenreChips');
    if (!row) return;
    const key = function (s) {
      return String(s == null ? '' : s).replace(/[^\w ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
    };
    const have = new Set(Array.from(row.querySelectorAll('button')).map(function (b) { return key(b.textContent); }));
    Object.keys(GENRES).forEach(function (name) {
      if (name === 'All' || have.has(key(name))) return;
      const btn = document.createElement('button');
      btn.textContent = (CHAT_CHIP_ICON[name] || GENRES[name].icon) + ' ' + name;
      const a = /^[aeiou]/i.test(name) ? 'an ' : 'a ';
      btn.title = 'Ask Senpai for ' + a + name + ' anime';
      btn.addEventListener('click', function () { quickAction('Recommend ' + a + name + ' anime'); });
      row.appendChild(btn);
    });
  }

  function initGenreUI() {
    buildPills();
    injectCardGenres();
    buildChatGenreChips();
    var clr = document.getElementById('clearBtn');
    if (clr) clr.addEventListener('click', function() { applyFilter('All'); });
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    initGenreUI();
  } else {
    document.addEventListener('DOMContentLoaded', initGenreUI);
  }

    

})();

function drawPieChart() {
  const GENRES = window.ANIME_GENRES;
  if (!GENRES) return;
  const canvas = document.getElementById('pieChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const TOTAL = document.querySelectorAll('.card').length;
  const entries = [];
  Object.entries(GENRES).forEach(([name, g]) => {
    if (name === 'All') return;
    const set = g.nums;
    if (!set) return;
    let count = 0;
    document.querySelectorAll('.card').forEach(card => {
      const n = parseInt((card.querySelector('.number') || {}).textContent?.match(/\d+/)?.[0], 10);
      if (!isNaN(n) && set.has(n)) count++;
    });
    if (count > 0) entries.push({ name, icon: g.icon, count });
  });
  entries.sort((a, b) => b.count - a.count);
  const totalAssign = entries.reduce((s, e) => s + e.count, 0);
  entries.forEach(e => e.pct = (e.count / totalAssign) * 100);

  const colors = ['#FF6B6B','#4ECDC4','#45B7D1','#FFA07A','#98D8C8','#F7DC6F','#BB8FCE','#82E0AA','#F1948A','#85C1E9','#F0B27A','#D2B4DE'];
  const cx = 150, cy = 150, r = 120;

  const slices = [];
  let angleOffset = 0;
  entries.forEach((entry, i) => {
    const sliceAngle = (entry.pct / 100) * Math.PI * 2;
    const color = colors[i % colors.length];
    slices.push({ start: angleOffset, end: angleOffset + sliceAngle, mid: angleOffset + sliceAngle / 2, entry, color });
    angleOffset += sliceAngle;
  });

  let hoverAmount = 0, targetIdx = -1, hoverAnimId = null, entryDone = false;

  function draw(progress, idx, amt) {
    ctx.clearRect(0, 0, 300, 300);
    const drawEnd = progress * angleOffset;
    const a = amt ?? 0;
    const renderOrder = slices.map((_, i) => i).sort((a, b) => (a === idx ? 1 : 0) - (b === idx ? 1 : 0));
    renderOrder.forEach(i => {
      const s = slices[i];
      if (s.start >= drawEnd) return;
      const end = Math.min(s.end, drawEnd);
      const isHover = i === idx;
      const f = isHover ? a : 0;
      const sr = r * (1 + 0.04 * f);
      const off = 12 * f;
      const ox = Math.cos(s.mid) * off;
      const oy = Math.sin(s.mid) * off;
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + oy);
      ctx.arc(cx + ox, cy + oy, sr, s.start - Math.PI / 2, end - Math.PI / 2);
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();
      ctx.strokeStyle = isHover && f > 0.3 ? '#ffd700' : '#0a0e1a';
      ctx.lineWidth = isHover && f > 0.3 ? 3.5 : 2;
      ctx.stroke();
      if (isHover && f > 0.3) {
        ctx.shadowColor = 'rgba(255,215,0,0.6)';
        ctx.shadowBlur = 28 * f;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    });
  }

  function animateHover() {
    const t = targetIdx >= 0 ? 1 : 0;
    hoverAmount += (t - hoverAmount) * 0.18;
    if (Math.abs(hoverAmount - t) < 0.001) { hoverAmount = t; if (hoverAnimId) { cancelAnimationFrame(hoverAnimId); hoverAnimId = null; } }
    draw(1, targetIdx >= 0 ? targetIdx : -1, hoverAmount);
    if (Math.abs(hoverAmount - t) > 0.001) hoverAnimId = requestAnimationFrame(animateHover);
  }

  let tooltip = document.getElementById('pieTooltip');
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.id = 'pieTooltip';
    tooltip.style.cssText = 'position:fixed;pointer-events:none;background:rgba(10,14,26,0.92);color:#ffd700;font-family:Exo 2,sans-serif;font-size:13px;font-weight:600;padding:6px 12px;border-radius:8px;border:1px solid rgba(255,215,0,0.3);box-shadow:0 0 12px rgba(255,215,0,0.15);display:none;z-index:999;white-space:nowrap;';
    document.body.appendChild(tooltip);
  }

  const entryDuration = 900;
  const entryStart = performance.now();
  (function anim(now) {
    const t = Math.min((now - entryStart) / entryDuration, 1);
    draw(1 - Math.pow(1 - t, 3), -1, 0);
    if (t < 1) { requestAnimationFrame(anim); } else { entryDone = true; draw(1, -1, 0); }
  })(performance.now());

  function getSliceIdx(mx, my) {
    const rect = canvas.getBoundingClientRect();
    const dx = mx - rect.left - cx, dy = my - rect.top - cy;
    if (Math.sqrt(dx * dx + dy * dy) > r) return -1;
    let angle = Math.atan2(dy, dx) + Math.PI / 2;
    if (angle < 0) angle += Math.PI * 2;
    for (let i = 0; i < slices.length; i++) {
      if (angle >= slices[i].start && angle < slices[i].end) return i;
    }
    return -1;
  }

  function onMove(e) {
    const mx = e.clientX ?? e.touches?.[0]?.clientX;
    const my = e.clientY ?? e.touches?.[0]?.clientY;
    if (mx == null) return;
    const idx = getSliceIdx(mx, my);
    if (idx !== targetIdx) { targetIdx = idx; if (entryDone) animateHover(); }
    if (idx >= 0) {
      tooltip.textContent = `${slices[idx].entry.icon} ${slices[idx].entry.name}: ${entries[idx].pct.toFixed(1)}%`;
      tooltip.style.left = (mx + 14) + 'px';
      tooltip.style.top = (my - 8) + 'px';
      tooltip.style.display = 'block';
      canvas.style.cursor = 'pointer';
    } else { tooltip.style.display = 'none'; canvas.style.cursor = 'default'; }
  }

  function onLeave() { targetIdx = -1; tooltip.style.display = 'none'; canvas.style.cursor = 'default'; if (entryDone) animateHover(); }

  canvas.removeEventListener('mousemove', onMove);
  canvas.removeEventListener('mouseleave', onLeave);
  canvas.removeEventListener('touchmove', onMove);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseleave', onLeave);
  canvas.addEventListener('touchmove', onMove, { passive: true });

  const legend = document.getElementById('analysisLegend');
  legend.innerHTML = '';
  entries.forEach((entry, i) => {
    const div = document.createElement('div');
    div.className = 'legend-item';
    div.innerHTML = `<span class="legend-color" style="background:${colors[i % colors.length]}"></span><span class="legend-label">${entry.icon} ${entry.name}</span><span class="legend-pct">${entry.pct.toFixed(1)}%</span>`;
    legend.appendChild(div);
  });
}

function drawOttPie() {
  if (!window.OTT_DATA) return;
  const canvas = document.getElementById('ottChart');
  if (!canvas) return;
  canvas.width = 300; canvas.height = 300;
  const ctx = canvas.getContext('2d');
  const entries = [];
  const counts = {};
  Object.values(window.OTT_DATA).forEach(arr => arr.forEach(p => counts[p] = (counts[p] || 0) + 1));
  Object.entries(counts).forEach(([name, count]) => entries.push({ name, count }));
  entries.sort((a, b) => b.count - a.count);
  const totalAssign = entries.reduce((s, e) => s + e.count, 0);
  entries.forEach(e => e.pct = (e.count / totalAssign) * 100);

  const colors = ['#FF6B6B','#4ECDC4','#45B7D1','#FFA07A','#98D8C8','#F7DC6F','#BB8FCE','#82E0AA','#F1948A'];
  const cx = 150, cy = 150, r = 120;
  const slices = [];
  let angleOffset = 0;
  entries.forEach((entry, i) => {
    const sliceAngle = (entry.pct / 100) * Math.PI * 2;
    const color = colors[i % colors.length];
    slices.push({ start: angleOffset, end: angleOffset + sliceAngle, mid: angleOffset + sliceAngle / 2, entry, color });
    angleOffset += sliceAngle;
  });

  let hoverAmount = 0, targetIdx = -1, hoverAnimId = null, entryDone = false;

  function draw(progress, idx, amt) {
    ctx.clearRect(0, 0, 300, 300);
    const drawEnd = progress * angleOffset;
    const a = amt ?? 0;
    const renderOrder = slices.map((_, i) => i).sort((a, b) => (a === idx ? 1 : 0) - (b === idx ? 1 : 0));
    renderOrder.forEach(i => {
      const s = slices[i];
      if (s.start >= drawEnd) return;
      const end = Math.min(s.end, drawEnd);
      const isHover = i === idx;
      const f = isHover ? a : 0;
      const sr = r * (1 + 0.04 * f);
      const off = 12 * f;
      const ox = Math.cos(s.mid) * off;
      const oy = Math.sin(s.mid) * off;
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + oy);
      ctx.arc(cx + ox, cy + oy, sr, s.start - Math.PI / 2, end - Math.PI / 2);
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();
      ctx.strokeStyle = isHover && f > 0.3 ? '#ffd700' : '#0a0e1a';
      ctx.lineWidth = isHover && f > 0.3 ? 3.5 : 2;
      ctx.stroke();
      if (isHover && f > 0.3) {
        ctx.shadowColor = 'rgba(255,215,0,0.6)';
        ctx.shadowBlur = 28 * f;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    });
  }

  function animateHover() {
    const t = targetIdx >= 0 ? 1 : 0;
    hoverAmount += (t - hoverAmount) * 0.18;
    if (Math.abs(hoverAmount - t) < 0.001) { hoverAmount = t; if (hoverAnimId) { cancelAnimationFrame(hoverAnimId); hoverAnimId = null; } }
    draw(1, targetIdx >= 0 ? targetIdx : -1, hoverAmount);
    if (Math.abs(hoverAmount - t) > 0.001) hoverAnimId = requestAnimationFrame(animateHover);
  }

  let tooltip = document.getElementById('pieTooltip');
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.id = 'pieTooltip';
    tooltip.style.cssText = 'position:fixed;pointer-events:none;background:rgba(10,14,26,0.92);color:#ffd700;font-family:Exo 2,sans-serif;font-size:13px;font-weight:600;padding:6px 12px;border-radius:8px;border:1px solid rgba(255,215,0,0.3);box-shadow:0 0 12px rgba(255,215,0,0.15);display:none;z-index:999;white-space:nowrap;';
    document.body.appendChild(tooltip);
  }

  const entryDuration = 900;
  const entryStart = performance.now();
  (function anim(now) {
    const t = Math.min((now - entryStart) / entryDuration, 1);
    draw(1 - Math.pow(1 - t, 3), -1, 0);
    if (t < 1) { requestAnimationFrame(anim); } else { entryDone = true; draw(1, -1, 0); }
  })(performance.now());

  function getSliceIdx(mx, my) {
    const rect = canvas.getBoundingClientRect();
    const dx = mx - rect.left - cx, dy = my - rect.top - cy;
    if (Math.sqrt(dx * dx + dy * dy) > r) return -1;
    let angle = Math.atan2(dy, dx) + Math.PI / 2;
    if (angle < 0) angle += Math.PI * 2;
    for (let i = 0; i < slices.length; i++) {
      if (angle >= slices[i].start && angle < slices[i].end) return i;
    }
    return -1;
  }

  function onMove(e) {
    const mx = e.clientX ?? e.touches?.[0]?.clientX;
    const my = e.clientY ?? e.touches?.[0]?.clientY;
    if (mx == null) return;
    const idx = getSliceIdx(mx, my);
    if (idx !== targetIdx) { targetIdx = idx; if (entryDone) animateHover(); }
    if (idx >= 0) {
      tooltip.textContent = `${slices[idx].entry.pct.toFixed(1)}% - ${slices[idx].entry.name}`;
      tooltip.style.left = (mx + 14) + 'px';
      tooltip.style.top = (my - 8) + 'px';
      tooltip.style.display = 'block';
      canvas.style.cursor = 'pointer';
    } else { tooltip.style.display = 'none'; canvas.style.cursor = 'default'; }
  }

  function onLeave() { targetIdx = -1; tooltip.style.display = 'none'; canvas.style.cursor = 'default'; if (entryDone) animateHover(); }

  canvas.removeEventListener('mousemove', onMove);
  canvas.removeEventListener('mouseleave', onLeave);
  canvas.removeEventListener('touchmove', onMove);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseleave', onLeave);
  canvas.addEventListener('touchmove', onMove, { passive: true });

  const legend = document.getElementById('ottLegend');
  legend.innerHTML = '';
  entries.forEach((entry, i) => {
    const div = document.createElement('div');
    div.className = 'legend-item';
    div.innerHTML = `<span class="legend-color" style="background:${colors[i % colors.length]}"></span><span class="legend-label">${entry.name}</span><span class="legend-pct">${entry.pct.toFixed(1)}%</span>`;
    legend.appendChild(div);
  });
}

function drawStudioPie() {
  if (!window.STUDIO_DATA) return;
  const canvas = document.getElementById('studioChart');
  if (!canvas) return;
  canvas.width = 300; canvas.height = 300;
  const ctx = canvas.getContext('2d');
  const counts = {};
  Object.values(window.STUDIO_DATA).forEach(arr => arr.forEach(s => counts[s] = (counts[s] || 0) + 1));
  let entries = Object.entries(counts).map(([name, count]) => ({ name, count }));
  entries.sort((a, b) => b.count - a.count);
  entries = entries.slice(0, 10);
  const totalAssign = entries.reduce((s, e) => s + e.count, 0);
  entries.forEach(e => e.pct = (e.count / totalAssign) * 100);

  const colors = ['#FF6B6B','#4ECDC4','#45B7D1','#FFA07A','#98D8C8','#F7DC6F','#BB8FCE','#82E0AA','#F1948A','#85C1E9'];
  const cx = 150, cy = 150, r = 120;
  const slices = [];
  let angleOffset = 0;
  entries.forEach((entry, i) => {
    const sliceAngle = (entry.pct / 100) * Math.PI * 2;
    slices.push({ start: angleOffset, end: angleOffset + sliceAngle, mid: angleOffset + sliceAngle / 2, entry, color: colors[i % colors.length] });
    angleOffset += sliceAngle;
  });

  let hoverAmount = 0, targetIdx = -1, hoverAnimId = null, entryDone = false;

  function draw(progress, idx, amt) {
    ctx.clearRect(0, 0, 300, 300);
    const drawEnd = progress * angleOffset;
    const a = amt ?? 0;
    const renderOrder = slices.map((_, i) => i).sort((a, b) => (a === idx ? 1 : 0) - (b === idx ? 1 : 0));
    renderOrder.forEach(i => {
      const s = slices[i];
      if (s.start >= drawEnd) return;
      const end = Math.min(s.end, drawEnd);
      const isHover = i === idx;
      const f = isHover ? a : 0;
      const sr = r * (1 + 0.04 * f);
      const off = 12 * f;
      const ox = Math.cos(s.mid) * off;
      const oy = Math.sin(s.mid) * off;
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + oy);
      ctx.arc(cx + ox, cy + oy, sr, s.start - Math.PI / 2, end - Math.PI / 2);
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();
      ctx.strokeStyle = isHover && f > 0.3 ? '#ffd700' : '#0a0e1a';
      ctx.lineWidth = isHover && f > 0.3 ? 3.5 : 2;
      ctx.stroke();
      if (isHover && f > 0.3) {
        ctx.shadowColor = 'rgba(255,215,0,0.6)';
        ctx.shadowBlur = 28 * f;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    });
  }

  function animateHover() {
    const t = targetIdx >= 0 ? 1 : 0;
    hoverAmount += (t - hoverAmount) * 0.18;
    if (Math.abs(hoverAmount - t) < 0.001) { hoverAmount = t; if (hoverAnimId) { cancelAnimationFrame(hoverAnimId); hoverAnimId = null; } }
    draw(1, targetIdx >= 0 ? targetIdx : -1, hoverAmount);
    if (Math.abs(hoverAmount - t) > 0.001) hoverAnimId = requestAnimationFrame(animateHover);
  }

  let tooltip = document.getElementById('pieTooltip');
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.id = 'pieTooltip';
    tooltip.style.cssText = 'position:fixed;pointer-events:none;background:rgba(10,14,26,0.92);color:#ffd700;font-family:Exo 2,sans-serif;font-size:13px;font-weight:600;padding:6px 12px;border-radius:8px;border:1px solid rgba(255,215,0,0.3);box-shadow:0 0 12px rgba(255,215,0,0.15);display:none;z-index:999;white-space:nowrap;';
    document.body.appendChild(tooltip);
  }

  const entryDuration = 900;
  const entryStart = performance.now();
  (function anim(now) {
    const t = Math.min((now - entryStart) / entryDuration, 1);
    draw(1 - Math.pow(1 - t, 3), -1, 0);
    if (t < 1) { requestAnimationFrame(anim); } else { entryDone = true; draw(1, -1, 0); }
  })(performance.now());

  function getSliceIdx(mx, my) {
    const rect = canvas.getBoundingClientRect();
    const dx = mx - rect.left - cx, dy = my - rect.top - cy;
    if (Math.sqrt(dx * dx + dy * dy) > r) return -1;
    let angle = Math.atan2(dy, dx) + Math.PI / 2;
    if (angle < 0) angle += Math.PI * 2;
    for (let i = 0; i < slices.length; i++) {
      if (angle >= slices[i].start && angle < slices[i].end) return i;
    }
    return -1;
  }

  function onMove(e) {
    const mx = e.clientX ?? e.touches?.[0]?.clientX;
    const my = e.clientY ?? e.touches?.[0]?.clientY;
    if (mx == null) return;
    const idx = getSliceIdx(mx, my);
    if (idx !== targetIdx) { targetIdx = idx; if (entryDone) animateHover(); }
    if (idx >= 0) {
      tooltip.textContent = `${slices[idx].entry.pct.toFixed(1)}% - ${slices[idx].entry.name}`;
      tooltip.style.left = (mx + 14) + 'px';
      tooltip.style.top = (my - 8) + 'px';
      tooltip.style.display = 'block';
      canvas.style.cursor = 'pointer';
    } else { tooltip.style.display = 'none'; canvas.style.cursor = 'default'; }
  }

  function onLeave() { targetIdx = -1; tooltip.style.display = 'none'; canvas.style.cursor = 'default'; if (entryDone) animateHover(); }

  canvas.removeEventListener('mousemove', onMove);
  canvas.removeEventListener('mouseleave', onLeave);
  canvas.removeEventListener('touchmove', onMove);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseleave', onLeave);
  canvas.addEventListener('touchmove', onMove, { passive: true });

  const legend = document.getElementById('studioLegend');
  legend.innerHTML = '';
  entries.forEach((entry, i) => {
    const div = document.createElement('div');
    div.className = 'legend-item';
    div.innerHTML = `<span class="legend-color" style="background:${colors[i % colors.length]}"></span><span class="legend-label">${entry.name}</span><span class="legend-pct">${entry.pct.toFixed(1)}%</span>`;
    legend.appendChild(div);
  });
}

function drawEpisodePie() {
  const canvas = document.getElementById('episodeChart');
  if (!canvas) return;
  canvas.width = 300; canvas.height = 300;
  const ctx = canvas.getContext('2d');

  const buckets = {
    '1–11 eps': 0,
    '12 eps': 0,
    '13 eps': 0,
    '14–23 eps': 0,
    '24–26 eps': 0,
    '27–49 eps': 0,
    '50–99 eps': 0,
    '100+ eps': 0,
    'Movie': 0,
    'N/A': 0,
  };

  document.querySelectorAll('.card').forEach(card => {
    const epText = card.querySelector('.back-episodes')?.textContent || '';
    const seasonText = card.querySelector('.back-season')?.textContent || '';
    const isMovie = /🎬/.test(seasonText) || /Runtime/.test(epText);
    if (isMovie) { buckets['Movie']++; return; }
    const match = epText.match(/[\d,]+/);
    if (!match) { buckets['N/A']++; return; }
    const num = parseInt(match[0].replace(/,/g, ''), 10);
    if (isNaN(num) || epText.includes('Not Agree')) { buckets['N/A']++; return; }
    if (num <= 11) buckets['1–11 eps']++;
    else if (num === 12) buckets['12 eps']++;
    else if (num === 13) buckets['13 eps']++;
    else if (num <= 23) buckets['14–23 eps']++;
    else if (num <= 26) buckets['24–26 eps']++;
    else if (num <= 49) buckets['27–49 eps']++;
    else if (num <= 99) buckets['50–99 eps']++;
    else buckets['100+ eps']++;
  });

  const entries = Object.entries(buckets).filter(([, v]) => v > 0).map(([name, count]) => ({ name, count }));
  const total = entries.reduce((s, e) => s + e.count, 0);
  if (total === 0) { ctx.fillStyle = '#b0d4f0'; ctx.font = '14px Exo 2'; ctx.textAlign = 'center'; ctx.fillText('No data', 150, 150); return; }
  entries.forEach(e => e.pct = (e.count / total) * 100);

  const colors = ['#FF6B6B','#4ECDC4','#45B7D1','#FFA07A','#98D8C8','#F7DC6F','#BB8FCE','#82E0AA','#F1948A','#85C1E9'];
  const cx = 150, cy = 150, r = 120;

  const slices = [];
  let angleOffset = 0;
  entries.forEach((entry, i) => {
    const sliceAngle = (entry.pct / 100) * Math.PI * 2;
    const color = colors[i % colors.length];
    slices.push({ start: angleOffset, end: angleOffset + sliceAngle, mid: angleOffset + sliceAngle / 2, entry, color });
    angleOffset += sliceAngle;
  });

  let hoverAmount = 0, targetIdx = -1, hoverAnimId = null, entryDone = false;

  function draw(progress, idx, amt) {
    ctx.clearRect(0, 0, 300, 300);
    const drawEnd = progress * angleOffset;
    const a = amt ?? 0;
    slices.forEach((sl, i) => {
      if (sl.start >= drawEnd) return;
      const end = Math.min(sl.end, drawEnd);
      const isHover = i === idx;
      const f = isHover ? a : 0;
      const sr = r * (1 + 0.04 * f);
      const off = 12 * f;
      const ox = Math.cos(sl.mid) * off;
      const oy = Math.sin(sl.mid) * off;
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + oy);
      ctx.arc(cx + ox, cy + oy, sr, sl.start - Math.PI / 2, end - Math.PI / 2);
      ctx.closePath();
      ctx.fillStyle = sl.color;
      ctx.fill();
      ctx.strokeStyle = isHover && f > 0.3 ? '#ffd700' : '#0a0e1a';
      ctx.lineWidth = isHover && f > 0.3 ? 3.5 : 2;
      ctx.stroke();
      if (isHover && f > 0.3) {
        ctx.shadowColor = 'rgba(255,215,0,0.6)';
        ctx.shadowBlur = 28 * f;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    });
  }

  function animateEntry() {
    const dur = 900, start = performance.now();
    function step(now) {
      const t = Math.min((now - start) / dur, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      draw(ease, -1, 0);
      if (t < 1) requestAnimationFrame(step);
      else { entryDone = true; buildLegend(); }
    }
    requestAnimationFrame(step);
  }

  function buildLegend() {
    const legend = document.getElementById('episodeLegend');
    if (!legend) return;
    legend.innerHTML = '';
    entries.forEach((entry, i) => {
      const div = document.createElement('div');
      div.className = 'legend-item';
      div.innerHTML = `<span class="legend-color" style="background:${colors[i % colors.length]}"></span><span class="legend-label">${entry.name}</span><span class="legend-pct">${entry.pct.toFixed(1)}%</span>`;
      legend.appendChild(div);
    });
  }

  function animateHover() {
    const t = targetIdx >= 0 ? 1 : 0;
    hoverAmount += (t - hoverAmount) * 0.18;
    if (Math.abs(hoverAmount - t) < 0.001) { hoverAmount = t; if (hoverAnimId) { cancelAnimationFrame(hoverAnimId); hoverAnimId = null; } }
    draw(1, targetIdx >= 0 ? targetIdx : -1, hoverAmount);
    if (Math.abs(hoverAmount - t) > 0.001) hoverAnimId = requestAnimationFrame(animateHover);
  }

  let tooltip = document.getElementById('pieTooltip');
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.id = 'pieTooltip';
    tooltip.style.cssText = 'position:fixed;pointer-events:none;background:rgba(10,14,26,0.92);color:#ffd700;font-family:Exo 2,sans-serif;font-size:13px;font-weight:600;padding:6px 12px;border-radius:8px;border:1px solid rgba(255,215,0,0.3);box-shadow:0 0 12px rgba(255,215,0,0.15);display:none;z-index:999;white-space:nowrap;';
    document.body.appendChild(tooltip);
  }

  function getSliceIdx(mx, my) {
    const rect = canvas.getBoundingClientRect();
    const dx = mx - rect.left - cx, dy = my - rect.top - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > r || dist < 20) return -1;
    let angle = Math.atan2(dy, dx) + Math.PI / 2;
    if (angle < 0) angle += Math.PI * 2;
    for (let i = 0; i < slices.length; i++) {
      if (angle >= slices[i].start && angle < slices[i].end) return i;
    }
    return -1;
  }

  function onMove(e) {
    const mx = e.clientX ?? e.touches?.[0]?.clientX;
    const my = e.clientY ?? e.touches?.[0]?.clientY;
    if (mx == null) return;
    const idx = getSliceIdx(mx, my);
    if (idx !== targetIdx) { targetIdx = idx; if (entryDone) animateHover(); }
    if (idx >= 0) {
      tooltip.textContent = `${entries[idx].name}: ${entries[idx].pct.toFixed(1)}%`;
      tooltip.style.left = (mx + 14) + 'px';
      tooltip.style.top = (my - 8) + 'px';
      tooltip.style.display = 'block';
      canvas.style.cursor = 'pointer';
    } else { tooltip.style.display = 'none'; canvas.style.cursor = 'default'; }
  }

  function onLeave() { targetIdx = -1; tooltip.style.display = 'none'; canvas.style.cursor = 'default'; if (entryDone) animateHover(); }

  canvas.removeEventListener('mousemove', onMove);
  canvas.removeEventListener('mouseleave', onLeave);
  canvas.removeEventListener('touchmove', onMove);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseleave', onLeave);
  canvas.addEventListener('touchmove', onMove, { passive: true });

  animateEntry();
}

function drawRatingChart() {
  if (!window.RATING_DATA || !window.OTT_DATA) return;
  const canvas = document.getElementById('ratingChart');
  if (!canvas) return;
  canvas.width = 600; canvas.height = 360;
  const ctx = canvas.getContext('2d');
  const W = 600, H = 360, pad = { top: 16, bottom: 16, left: 160, right: 50 };

  // Get titles from DOM cards
  const numToTitle = {};
  document.querySelectorAll('.card').forEach(card => {
    const numEl = card.querySelector('.number');
    const titleEl = card.querySelector('.title');
    if (numEl && titleEl) {
      const n = parseInt(numEl.textContent.replace(/\D/g, ''), 10);
      if (!isNaN(n)) numToTitle[n] = titleEl.textContent.trim();
    }
  });

  // Get anime on Crunchyroll with ratings
  const entries = [];
  Object.entries(window.OTT_DATA).forEach(([num, platforms]) => {
    if (!platforms.includes('Crunchyroll')) return;
    const meta = window.RATING_DATA[num];
    if (!meta || meta.rating === null) return;
    const title = numToTitle[num] || `#${num}`;
    entries.push({ num: parseInt(num), title, rating: meta.rating });
  });

  entries.sort((a, b) => b.rating - a.rating);
  const top = entries.slice(0, 10);
  if (top.length === 0) { ctx.fillStyle = '#b0d4f0'; ctx.font = '14px Exo 2'; ctx.textAlign = 'center'; ctx.fillText('No data', W/2, H/2); return; }

  const maxRating = 10;
  const chartH = H - pad.top - pad.bottom;
  const chartW = W - pad.left - pad.right;
  const barH = Math.min(28, (chartH - (top.length - 1) * 6) / top.length);
  const colors = ['#FF6B6B','#FF8E53','#FFA07A','#FFD700','#98D8C8','#4ECDC4','#45B7D1','#85C1E9','#BB8FCE','#D2B4DE'];

  function drawBars(progress) {
    ctx.clearRect(0, 0, W, H);

    // Grid lines
    ctx.strokeStyle = 'rgba(0,229,255,0.07)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const x = pad.left + (chartW * i / 4);
      ctx.beginPath(); ctx.moveTo(x, pad.top); ctx.lineTo(x, H - pad.bottom); ctx.stroke();
      ctx.fillStyle = 'rgba(176,212,240,0.3)';
      ctx.font = '9px Exo 2';
      ctx.textAlign = 'center';
      ctx.fillText((maxRating * i / 4).toFixed(1), x, H - pad.bottom + 14);
    }

    // Bars
    top.forEach((item, i) => {
      const y = pad.top + i * (barH + 6);
      const barW = (item.rating / 100) * chartW * progress;
      ctx.fillStyle = colors[i];
      ctx.shadowColor = 'rgba(255,215,0,0.1)';
      ctx.shadowBlur = 6;
      const r = 4;
      if (barW > 0) {
        ctx.beginPath();
        ctx.moveTo(pad.left, y + r);
        ctx.lineTo(pad.left + barW - r, y);
        ctx.quadraticCurveTo(pad.left + barW, y, pad.left + barW, y + r);
        ctx.lineTo(pad.left + barW, y + barH - r);
        ctx.quadraticCurveTo(pad.left + barW, y + barH, pad.left + barW - r, y + barH);
        ctx.lineTo(pad.left + r, y + barH);
        ctx.quadraticCurveTo(pad.left, y + barH, pad.left, y + barH - r);
        ctx.closePath();
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Title
      ctx.fillStyle = '#b0d4f0';
      ctx.font = '11px Exo 2';
      ctx.textAlign = 'right';
      let label = item.title;
      const maxW = pad.left - 18;
      if (ctx.measureText(label).width > maxW) {
        while (ctx.measureText(label + '...').width > maxW && label.length > 0) label = label.slice(0, -1);
        label += '...';
      }
      ctx.fillText(label, pad.left - 14, y + barH / 2 + 4);

      // Rating label fades in after bar reaches ~80%
      if (progress > 0.8) {
        ctx.globalAlpha = Math.min(1, (progress - 0.8) / 0.2);
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 12px Exo 2';
        ctx.textAlign = 'left';
        ctx.fillText((item.rating / 10).toFixed(1) + '/10', pad.left + barW + 8, y + barH / 2 + 4);
        ctx.globalAlpha = 1;
      }
    });
  }

  const barDuration = 800;
  const barStart = performance.now();
  (function anim(now) {
    const t = Math.min((now - barStart) / barDuration, 1);
    drawBars(1 - Math.pow(1 - t, 3));
    if (t < 1) requestAnimationFrame(anim);
  })(performance.now());
}

const cards = document.querySelectorAll(".card");

function updateBadgeNumbers() {
  let count = 0;
  document.querySelectorAll('.card').forEach(card => {
    const badge = card.querySelector('.badge');
    if (!badge) return;
    const isVisible = card.style.display !== 'none' && !card.classList.contains('hidden');
    if (isVisible) {
      count++;
      badge.textContent = `#${count}`;
    }
  });
}

function showCardsOnScroll() {
  const triggerBottom = window.innerHeight * 0.85;
  cards.forEach(card => {
    const cardTop = card.getBoundingClientRect().top;
    if(cardTop < triggerBottom) {
      card.classList.add("show");
    }
  });
}

let scrollTimer;
window.addEventListener("scroll", function() {
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(showCardsOnScroll, 50);
});
window.addEventListener("load", showCardsOnScroll);

    /* The quote bar is a home-page-only decoration: hide it while the visitor
       is searching or using a genre filter. */
    function syncQuoteVisibility() {
      var wrap = document.querySelector('.quote-wrap');
      if (!wrap) return;
      var box = document.getElementById('searchBox');
      var searching = !!(box && box.value.trim().length);
      var filtering = !!window.__genreFilterActive;
      wrap.style.display = (searching || filtering) ? 'none' : '';
    }
    window.__syncQuoteVisibility = syncQuoteVisibility;

    function filterCards(){
      syncQuoteVisibility();
      var q = document.getElementById('searchBox').value.toLowerCase().trim();
      var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));
      var msg = document.getElementById('noResultMsg');
      if (!q) {
        cards.forEach(function(c){ c.style.display = ''; c.classList.remove('hidden'); });
        updateBadgeNumbers();
        if (msg) msg.remove();
        return;
      }

      function titleOf(c){
        var t = c.querySelector('.title');
        return t ? t.textContent.toLowerCase() : '';
      }
      function numOf(c){
        var b = c.querySelector('.badge'), n = c.querySelector('.number');
        return ((b ? b.textContent : '') + ' ' + (n ? n.textContent : '')).toLowerCase();
      }

      // 1. exact substring pass
      var visible = 0;
      cards.forEach(function(c){
        var match = titleOf(c).indexOf(q) !== -1 || numOf(c).indexOf(q) !== -1
          // "#12" typed for card 12
          || numOf(c).replace(/\D/g, '') === q.replace(/\D/g, '');
        c.style.display = '';
        c.classList.toggle('hidden', !match);
        if (match) visible++;
      });

      // 2. if nothing matched, fuzzy pass — show the closest titles
      var fuzzy = false;
      if (visible === 0) {
        var scored = cards.map(function(c){
          return { card: c, score: fuzzyScore(q, titleOf(c)) };
        }).filter(function(x){ return x.score > 0; })
          .sort(function(a, b){ return b.score - a.score; });
        // only keep results that are actually similar (not the whole list)
        var cutoff = Math.max(scored.length ? scored[0].score * 0.55 : 0, 0.3);
        var top = scored.filter(function(x){ return x.score >= cutoff; }).slice(0, 12);
        if (top.length) {
          fuzzy = true;
          visible = top.length;
          var keep = [];
          top.forEach(function(x){ keep.push(x.card); });
          cards.forEach(function(c){
            var on = keep.indexOf(c) !== -1;
            c.style.display = '';
            c.classList.toggle('hidden', !on);
          });
        } else {
          cards.forEach(function(c){ c.classList.add('hidden'); c.style.display = 'none'; });
        }
      }

      updateBadgeNumbers();

      // 3. message: no result, or a "did you mean" hint for fuzzy hits
      if (visible === 0) {
        if (!msg) {
          msg = document.createElement('div');
          msg.id = 'noResultMsg';
          msg.style.cssText = 'grid-column:1/-1;text-align:center;padding:60px 20px;color:rgba(255,255,255,0.3);font-family:Poppins,sans-serif;font-size:15px;';
          document.getElementById('grid').appendChild(msg);
        }
        msg.innerHTML = '😕 No anime found matching "<strong>' + q + '</strong>"';
        msg.style.display = '';
      } else if (fuzzy) {
        if (!msg) {
          msg = document.createElement('div');
          msg.id = 'noResultMsg';
          msg.style.cssText = 'grid-column:1/-1;text-align:center;padding:18px 20px 6px;color:rgba(255,215,0,0.75);font-family:Poppins,sans-serif;font-size:14px;';
        }
        msg.innerHTML = '🤔 No exact match for "<strong>' + q + '</strong>" — did you mean one of these?';
        msg.style.display = '';
        var grid = document.getElementById('grid');
        if (grid && msg.parentElement !== grid) grid.insertBefore(msg, grid.firstChild);
        else if (grid) grid.insertBefore(msg, grid.firstChild);
      } else {
        if (msg) msg.remove();
      }
    }

    /* Similarity 0..1 between two strings (Dice bigram coefficient), used to
       surface near-matches when a search is misspelled. */
    function fuzzyScore(a, b) {
      if (!a || !b) return 0;
      if (a === b) return 1;
      function bigrams(s) {
        s = s.replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
        if (s.length < 2) return [s];
        var out = [];
        for (var i = 0; i < s.length - 1; i++) out.push(s.substr(i, 2));
        return out;
      }
      var A = bigrams(a), B = bigrams(b);
      if (!A.length || !B.length) return 0;
      var counts = {}, hit = 0;
      A.forEach(function(g){ counts[g] = (counts[g] || 0) + 1; });
      B.forEach(function(g){ if (counts[g] > 0) { counts[g]--; hit++; } });
      return (2 * hit) / (A.length + B.length);
    }

/* Sticky search visibility — throttled to one read per animation frame.
   The old handler measured layout on every scroll event (dozens per second). */
(function () {
  var ticking = false;
  function paintSticky() {
    ticking = false;
    var mainSearch = document.getElementById("searchBox");
    var stickySearch = document.getElementById('stickySearch');
    if (!mainSearch || !stickySearch) return;
    var rect = mainSearch.getBoundingClientRect();
    stickySearch.style.display = rect.bottom < 0 ? "block" : "none";
  }
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(paintSticky);
  }, { passive: true });
})();

// Search bar interaction logic
function filterAnime(value) {
    let searchTerm = value.toLowerCase();
    let cards = document.querySelectorAll('.card');
    
    cards.forEach(card => {
        let title = card.querySelector('.title').innerText.toLowerCase();
        if (title.includes(searchTerm)) {
            card.style.display = "block";
        } else {
            card.style.display = "none";
        }
    });
    updateBadgeNumbers();
}

var hubActiveCounters = 0;
function counterUp(id, target, duration) {
  const element = document.getElementById(id);
  if (!element) return;
  duration = duration || 1200;
  // iv) While a counter is running, heavy decoration (thunder, petals,
  // particles, quote rotation) checks hubCounting() and stays quiet.
  hubActiveCounters++;
  window.counterThrottleEnd = Math.max(window.counterThrottleEnd || 0, Date.now() + duration + 200);
  document.body.classList.add('hub-counting');

  var finished = false;
  var guard = null;

  function finish() {
    if (finished) return;
    finished = true;
    if (guard) clearTimeout(guard);
    element.innerText = target + "+";
    hubActiveCounters--;
    if (hubActiveCounters <= 0) {
      hubActiveCounters = 0;
      window.counterThrottleEnd = 0;
      document.body.classList.remove('hub-counting');
    }
  }

  // A hidden tab has no animation frames — settle the number and release the
  // "counting" lock instead of freezing the whole decoration budget.
  if (document.hidden) { finish(); return; }
  guard = setTimeout(finish, duration + 400);

  const startAt = performance.now();
  function frame(now) {
    if (finished) return;
    var t = Math.min(1, (now - startAt) / duration);
    var eased = 1 - Math.pow(1 - t, 3);           // ease-out, no jank
    element.innerText = Math.floor(target * eased) + "+";
    if (t < 1) {
      requestAnimationFrame(frame);
      return;
    }
    finish();
  }
  requestAnimationFrame(frame);
}
function autoFilter(category) {
    const cards = document.querySelectorAll('.card');
    
    cards.forEach(card => {
        const statusText = card.querySelector('.season')?.innerText || '';

        if (category === 'all') {
            card.style.display = "block";
        } 
        else if (category === 'Series') {
            if (statusText.includes('Season') || statusText.includes('Episodes')) {
                card.style.display = "block";
            } else {
                card.style.display = "none";
            }
        } 
        else if (category === 'Ongoing') {
            if (statusText.includes('Ongoing')) {
                card.style.display = "block";
            } else {
                card.style.display = "none";
            }
        } 
        else if (category === 'Movie') {
            if (statusText.includes('Movie')) {
                card.style.display = "block";
            } else {
                card.style.display = "none";
            }
        }
    });
    updateBadgeNumbers();
}
// script.js

/* ══════════════════════════════════════════════════════════════════
   🧊 BOOT BUDGET — the first seconds after a reload belong to the page,
   not to decoration. Every ambient effect checks these clocks, so the
   counters, poster decoding and first paint get the main thread alone.
   ══════════════════════════════════════════════════════════════════ */
var HUB_BOOT_AT = Date.now();
var hubThunderQuietUntil = HUB_BOOT_AT + 10000;   // i)   10s: no thunder
var hubSakuraQuietUntil  = HUB_BOOT_AT + 8000;    // iii)  8s: max 3 petals
var hubCardQuietUntil    = HUB_BOOT_AT + 12000;   // ii)  12s: no card float
var hubBackendAt         = HUB_BOOT_AT + 20000;   // v)   20s: backend sync

/* iv) the counter animation owns the main thread while it runs */
function hubCounting() { return Date.now() < (window.counterThrottleEnd || 0); }
/* vi) the visitor is reading a card — keep the sky quiet */
function hubWatchingCard() {
  return !!document.querySelector('.card.flipped, .card.show-servers');
}
/* v/vii) run a backend task once the page has been idle for a while */
function hubOnIdle(fn) {
  var wait = Math.max(0, hubBackendAt - Date.now());
  setTimeout(function () {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(fn, { timeout: 3000 });
    } else {
      fn();
    }
  }, wait);
}
/* vii) pause every decorative CSS animation while the tab is hidden */
document.addEventListener('visibilitychange', function () {
  document.body.classList.toggle('hub-hidden', document.hidden);
});
document.body.classList.toggle('hub-hidden', document.hidden);

function createSakura() {
    // Never build petals while the tab is hidden or the counter is animating.
    if (document.hidden) return;
    if (hubCounting()) return;
    var MAX_PETALS = (typeof window.__lightDevice !== 'undefined' && window.__lightDevice) ? 2 : 6;
    // iii) Very few sakura will drop when the web is starting — 2 for 8s
    if (Date.now() < hubSakuraQuietUntil) MAX_PETALS = Math.min(MAX_PETALS, 2);
    if (document.querySelectorAll('.sakura').length >= MAX_PETALS) return;
    const sakura = document.createElement("div");
    sakura.classList.add("sakura");

    const size = Math.random() * 12 + 4;
    const fallDuration = Math.random() * 10 + 6;
    const swayDir = Math.random() > 0.5 ? 1 : -1;
    const swayDist = Math.random() * 60 + 20;
    const spinSpeed = Math.random() * 360 + 180;
    const hueShift = Math.random() * 20 - 10;
    const opacity = Math.random() * 0.4 + 0.3;
    const startX = Math.random() * 100;
    const delay = Math.random() * 8;
    const scale = Math.random() * 0.5 + 0.7;

    const shapes = [
      "100% 0% 100% 0% / 100% 0% 100% 0%",
      "0% 100% 0% 100% / 0% 100% 0% 100%",
      "50% 50% 50% 50% / 50% 50% 50% 50%",
      "80% 20% 80% 20% / 40% 80% 20% 60%",
      "60% 40% 30% 70% / 50% 60% 40% 50%",
    ];
    const shape = shapes[Math.floor(Math.random() * shapes.length)];

    sakura.style.cssText = `
      left: ${startX}vw;
      width: ${size}px;
      height: ${size * (Math.random() * 0.4 + 0.8)}px;
      border-radius: ${shape};
      opacity: ${opacity};
      animation-duration: ${fallDuration}s, ${Math.random() * 3 + 2}s;
      animation-delay: ${delay}s, ${delay}s;
      transform: scale(${scale});
      --sway-dir: ${swayDir};
      --sway-dist: ${swayDist}px;
      --spin: ${spinSpeed}deg;
      --hue: ${hueShift};
    `;

    document.body.appendChild(sakura);

    setTimeout(() => {
        sakura.remove();
    }, (fallDuration + delay) * 1000 + 500);
}

// Periodic petal regeneration for continuous effect.
// One interval, one budget — createSakura() itself throttles the first 8s and
// returns instantly while the counter animates or the tab is hidden.
// A petal every 1.4s keeps the rain light (it used to be every 0.55s).
var sakuraInterval = setInterval(createSakura, 1400);
window.__perfSakuraInterval = sakuraInterval;

/* === FARDIN'S OTAKU LIST - PREMIUM SAKURA CHAT JS === */

function toggleSakuraChat() {
  const chatBox = document.getElementById("sakuraChatBox");
  chatBox.classList.toggle("active");
}


// Auto flip back when clicking another card.
// Delegated on document so cards the admin adds later (they sit in the HTML
// after this script tag, so they don't exist when the page loads) flip too.
document.addEventListener('click', function (e) {
  var card = e.target.closest('.card');
  if (!card) return;
  // Top-5 clones bind their own click handler when built — skip them here
  // or the two handlers would toggle twice and the card would never flip.
  if (card.closest('#topFiveResults')) return;
  // clicks inside the server-picker face (side 3) are handled by its own UI
  if (card.classList.contains('show-servers')) return;

  // Flip back ALL other cards first
  document.querySelectorAll('.card.flipped').forEach(flippedCard => {
    if (flippedCard !== card) {
      flippedCard.classList.remove('flipped');
    }
  });
  document.querySelectorAll('.card.show-servers').forEach(function (c) {
    if (c !== card) c.classList.remove('show-servers');
  });
  // a fresh flip from the front also clears any servers face on this card
  card.classList.remove('show-servers');

  // Then toggle current card
  card.classList.toggle('flipped');
});

// Dynamic animation delay for pills
// Add this inside your pill generation code
// Find where you create pills and add this after:

document.querySelectorAll('.pill').forEach((pill, index) => {
  pill.style.animationDelay = `${0.1 + index * 0.05}s`;
});

// Hide counter, genre, and currently watching when searching
const searchBox = document.getElementById('searchBox');
const counterContainer = document.querySelector('.counter-container');
const filterSection = document.querySelector('.filter-section');
const footerEl = document.querySelector('.anime-footer');

searchBox.addEventListener('input', function () {
  const value = this.value.trim();

  if (value.length > 0) {
    counterContainer.style.opacity = '0';
    counterContainer.style.transform = 'translateY(-20px)';
    counterContainer.style.pointerEvents = 'none';
    counterContainer.style.height = '0';
    counterContainer.style.overflow = 'hidden';
    counterContainer.style.marginBottom = '0';
    counterContainer.style.transition = 'all 0.4s ease';

    filterSection.style.opacity = '0';
    filterSection.style.transform = 'translateY(-20px)';
    filterSection.style.pointerEvents = 'none';
    filterSection.style.height = '0';
    filterSection.style.overflow = 'hidden';
    filterSection.style.marginBottom = '0';
    filterSection.style.transition = 'all 0.4s ease';

    if (footerEl) footerEl.style.display = 'none';

    var nowStripSearch = document.getElementById('nowStrip');
    if (nowStripSearch) nowStripSearch.style.display = 'none';

  } else {
    counterContainer.style.opacity = '1';
    counterContainer.style.transform = 'translateY(0)';
    counterContainer.style.pointerEvents = 'auto';
    counterContainer.style.height = '';
    counterContainer.style.overflow = '';
    counterContainer.style.marginBottom = '';
    counterContainer.style.transition = 'all 0.4s ease';

    filterSection.style.opacity = '1';
    filterSection.style.transform = 'translateY(0)';
    filterSection.style.pointerEvents = 'auto';
    filterSection.style.height = '';
    filterSection.style.overflow = '';
    filterSection.style.marginBottom = '';
    filterSection.style.transition = 'all 0.4s ease';

    if (footerEl) footerEl.style.display = '';

    var nowStripSearch = document.getElementById('nowStrip');
    if (nowStripSearch && nowStripSearch.innerHTML) nowStripSearch.style.display = '';
  }
  // a search can leave a short list — let the dock re-check its <20 rule
  if (typeof window.__repaintScrollDock === 'function') window.__repaintScrollDock();
});

// ===== NOW STRIP — permanent Currently Reading / Watching tickets on the home page =====
// Single source of truth is the #statsBarContainer markup the admin panel commits,
// so a manga/anime update from the admin flows into the home page automatically.
(function () {
  var strip = document.getElementById('nowStrip');
  if (!strip) return;
  // document-wide: the cards live in the hidden #statsBarSource markup
  var cards = document.querySelectorAll('.stats-bar-card');
  if (!cards.length) return;
  var txt = function (el) { return el ? el.textContent.trim() : ''; };
  var html = '';
  cards.forEach(function (card) {
    var label = txt(card.querySelector('.stats-bar-label'));
    var imgEl = card.querySelector('.stats-bar-poster img');
    var title = txt(card.querySelector('.stats-bar-title'));
    var meta = txt(card.querySelector('.stats-bar-meta'));
    var eps = txt(card.querySelector('.stats-bar-eps'));
    var fill = card.querySelector('.stats-bar-fill');
    var prog = fill ? (parseFloat(fill.style.width) || 0) : 0;
    /* 68 -> "68", 68.5 -> "68.5": decimals only show when there is one */
    var progTxt = String(Math.round(prog * 100) / 100);
    if (!title) return;
    var reading = label.indexOf('Reading') > -1;
    html += '<div class="now-card ' + (reading ? 'now-reading' : 'now-watching') + '">' +
      '<div class="now-ringwrap">' +
        '<div class="now-ring" style="--p:' + prog + '">' +
          '<div class="now-ring-track"></div>' +
          '<div class="now-ring-fill"></div>' +
          '<div class="now-poster">' + (imgEl ? '<img src="' + imgEl.src + '" alt="' + title + '" loading="lazy">' : '') + '</div>' +
        '</div>' +
        '<div class="now-pct">' + progTxt + '%</div>' +
      '</div>' +
      '<div class="now-info">' +
        '<div class="now-label">' + label.replace(/^[^\w]+/, '').trim() + '</div>' +
        '<div class="now-title">' + title + '</div>' +
        '<div class="now-meta">' + meta + '</div>' +
        '<div class="now-eps">' + eps + '</div>' +
      '</div>' +
    '</div>';
  });
  if (!html) return;
  strip.innerHTML = html;
  strip.style.display = '';
  /* a Watching / Reading ticket takes you straight to its card */
  strip.onclick = function (e) {
    var ticket = e.target && e.target.closest ? e.target.closest('.now-card') : null;
    if (!ticket) return;
    var titleEl = ticket.querySelector('.now-title');
    if (!titleEl) return;
    var wanted = titleEl.textContent.trim().toLowerCase();
    var all = document.querySelectorAll('#grid .card');
    for (var i = 0; i < all.length; i++) {
      var t = all[i].querySelector('.title');
      if (t && t.textContent.trim().toLowerCase() === wanted) {
        all[i].scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
        all[i].classList.add('card-jump-flash');
        setTimeout(function (card) { return function () { card.classList.remove('card-jump-flash'); }; }(all[i]), 2200);
        return;
      }
    }
  };
})();

function searchAnime() {
    const _inp = document.getElementById('search-input');
    if (!_inp) return;
    let input = _inp.value.toLowerCase();
    let cards = document.querySelectorAll('.card');
    let noResults = document.getElementById('no-results');
    let visibleCount = 0;

    cards.forEach(card => {
        let title = card.querySelector('.title').innerText.toLowerCase();
        
        if (title.includes(input)) {
            card.style.display = "block";
            visibleCount++;
        } else {
            card.style.display = "none";
        }
    });
    updateBadgeNumbers();

    if (visibleCount === 0) {
        noResults.style.display = "block";
    } else {
        noResults.style.display = "none";
    }
}

cards.forEach((card, i) => {
  setTimeout(() => {
    card.classList.add("show");
  }, i * 80);
});

/* ⚡⚡⚡ LIGHTNING — plasma-core bolts with recursive branches, afterglow
   and a soft thunder flash. The old version was a single blue polyline with
   one level of branches; this one has a white-hot core, layered glow, branch
   chains that fork again, per-bolt life so several can be live at once, and a
   short screen flash that sells the "thunder" moment. ⚡⚡⚡ */

class LightningBolt {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;

    // start somewhere along the sky, bias the aim slightly toward the middle
    this.x = Math.random() * this.width;
    this.y = -10;
    this.hue = 200 + Math.random() * 40;          // blue → violet
    this.life = 0;
    this.maxLife = 22 + Math.floor(Math.random() * 16);
    this.glow = 1;
    this.segments = this.createPath(this.x, this.y, this.height * (0.55 + Math.random() * 0.45), 1);
    this.branches = [];
    this.segments.forEach((seg, i) => {
      if (i > 3 && Math.random() < 0.22) this.branches.push(this.createPath(seg.x, seg.y, 80 + Math.random() * 180, 0.7));
    });
  }

  /* Builds a jagged path with gently increasing / decreasing step sizes so the
     bolt looks natural instead of uniformly random. */
  createPath(startX, startY, length, scale) {
    const pts = [{ x: startX, y: startY }];
    let x = startX, y = startY;
    const steps = Math.max(6, Math.round((length / this.height) * 22));
    let step = length / steps;
    for (let i = 0; i < steps; i++) {
      step *= 0.92 + Math.random() * 0.18;        // vary the stride
      x += (Math.random() - 0.5) * 46 * scale;
      y += step;
      pts.push({ x, y });
    }
    return pts;
  }

  strokePath(pts, width, style) {
    const c = this.ctx;
    c.strokeStyle = style;
    c.lineWidth = width;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    c.stroke();
  }

  draw() {
    const c = this.ctx;
    const flicker = 0.55 + Math.random() * 0.45;
    const fade = Math.max(0, 1 - this.life / this.maxLife);
    const alpha = flicker * fade;

    c.save();
    c.globalCompositeOperation = 'lighter';       // additive → real glow

    const paths = [{ pts: this.segments, w: 1 }];
    this.branches.forEach(b => {
      paths.push({ pts: b, w: 0.6 });
      // one second-generation fork on a longer branch, occasionally
      if (b.length > 4 && Math.random() < 0.35) paths.push({ pts: this.createPath(b[b.length - 1].x, b[b.length - 1].y, 60 + Math.random() * 90, 0.5), w: 0.35 });
    });

    paths.forEach(({ pts, w }) => {
      // wide violet halo
      this.strokePath(pts, (11 + Math.random() * 4) * w, `hsla(${this.hue + 30}, 100%, 62%, ${0.045 * alpha})`);
      // mid glow
      this.strokePath(pts, (5.5 + Math.random() * 2) * w, `hsla(${this.hue}, 100%, 68%, ${0.15 * alpha})`);
      // bright body
      this.strokePath(pts, (2.2 + Math.random() * 1.2) * w, `hsla(${this.hue}, 100%, 80%, ${0.55 * alpha})`);
      // white-hot core
      this.strokePath(pts, (0.9 + Math.random() * 0.5) * w, `rgba(255,255,255,${0.9 * alpha})`);
    });

    c.restore();
    this.life++;
  }

  get finished() { return this.life > this.maxLife; }
}

// Canvas resize handler
const canvas = document.getElementById('lightningCanvas');
if (canvas) {
  const ctx = canvas.getContext('2d');
  const coarsePointer = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  let bolts = [];
  let lightningTimeout = null;
  let flashLevel = 0;
  let rafId = null;
  let lightningEnabled = !coarsePointer;

  /* A short full-screen brightness pulse that fades out — the "thunder" feel. */
  function flashCanvas() {
    flashLevel = 0.5 + Math.random() * 0.4;
  }

  function nextGap() {
    /* thunder is decoration, not the main event: a rare quick flash, and a
       long calm gap in between */
    return Math.random() < 0.10 ? 1400 + Math.random() * 1600 : 9000 + Math.random() * 14000;
  }

  function scheduleNext(ms) {
    if (!lightningEnabled) return;
    if (lightningTimeout) clearTimeout(lightningTimeout);
    lightningTimeout = setTimeout(createLightning, ms);
  }

  /* The rAF loop only exists while a bolt or a flash is on screen. */
  function ensureLoop() {
    if (rafId === null) rafId = requestAnimationFrame(animate);
  }

  function createLightning() {
    lightningTimeout = null;
    if (!lightningEnabled) return;

    // i) Thunder drops on reload, no thunder for the next 10 seconds
    if (Date.now() < hubThunderQuietUntil) {
      scheduleNext(Math.min(2000, Math.max(250, hubThunderQuietUntil - Date.now() + 120)));
      return;
    }

    // iv) never fight the counters, and never run in a hidden tab
    if (document.hidden) { scheduleNext(4000); return; }
    if (hubCounting()) { scheduleNext(1200); return; }

    // vi) a flipped / watching card gets a calm sky
    if (hubWatchingCard()) { scheduleNext(2500); return; }

    // Occasionally a double-strike (two bolts a hair apart)
    const count = Math.random() < 0.3 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        if (!lightningEnabled) return;
        bolts.push(new LightningBolt(canvas));
        if (i === 0) flashCanvas();
        ensureLoop();
      }, i * 90);
    }
    scheduleNext(nextGap());
  }

  function animate() {
    rafId = null;
    if (!lightningEnabled) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // thunder flash (fills the whole canvas softly, then decays)
    if (flashLevel > 0.001) {
      ctx.fillStyle = 'rgba(150,190,255,' + (flashLevel * 0.16).toFixed(3) + ')';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      flashLevel *= 0.86;
    }

    bolts.forEach(b => b.draw());
    bolts = bolts.filter(b => !b.finished);

    // vii) idle sky = zero animation frames
    if (bolts.length || flashLevel > 0.001) ensureLoop();
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  window.__perfLightning = {
    stop: function() {
      lightningEnabled = false;
      if (lightningTimeout) { clearTimeout(lightningTimeout); lightningTimeout = null; }
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
      bolts = [];
      flashLevel = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
    start: function() {
      if (coarsePointer) return;
      lightningEnabled = true;
      if (!lightningTimeout) createLightning();
    }
  };

  /* vii) hidden tab: stop drawing immediately, resume gently on return */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
      bolts = [];
      flashLevel = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    } else if (lightningEnabled && !lightningTimeout) {
      scheduleNext(1200);
    }
  });

  if (lightningEnabled) createLightning();
}

// ── Back to Top Button ──
function isScrollButtonSection() {
  var p = window.location.pathname;
  if (p.endsWith('/home') || p === '/' || p === '' || p.endsWith('/index.html') || p.endsWith('/my-anime-list')) return true;
  if (p.endsWith('/anime-duel')) return true;
  if (p.endsWith('/waifus')) return true;
  return false;
}
// ── Scroll dock: TOP / END + a progress line ─────────────────────────────
// One floating control for both directions, drawn in the Manga Ink theme.
// The visibility is always derived from the current route + scroll position,
// so it can never get stuck hidden the way the old button did.
function prefersReducedMotion() {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

function scrollToEnd() {
  // A genre filter is active — the list is short, so the END jump is disabled.
  if (window.__genreFilterActive) return;
  var cards = document.querySelectorAll('#grid .card');
  var last = null;
  for (var i = cards.length - 1; i >= 0; i--) {
    if (cards[i].style.display !== 'none' && !cards[i].classList.contains('hidden')) { last = cards[i]; break; }
  }
  var target;
  if (last) {
    var box = last.getBoundingClientRect();
    target = Math.max(0, box.top + window.pageYOffset - window.innerHeight + box.height + 28);
  } else {
    var doc = document.documentElement;
    var body = document.body;
    target = Math.max(Math.max(doc ? doc.scrollHeight : 0, body ? body.scrollHeight : 0) - window.innerHeight, 0);
  }
  window.scrollTo({ top: target, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  return;
  // always animate — a long smooth ride is what the END button should feel like
  window.scrollTo({ top: max > 0 ? max : 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

(function buildScrollDock() {
  if (document.getElementById('scrollDock')) return;

  var dock = document.createElement('div');
  dock.id = 'scrollDock';
  dock.setAttribute('role', 'group');
  dock.setAttribute('aria-label', 'Scroll controls');
  dock.style.cssText = 'position:fixed;left:26px;bottom:26px;z-index:9998;' +
    'display:flex;flex-direction:column;align-items:center;gap:10px;' +
    'opacity:0;transform:translateY(18px) scale(.92);pointer-events:none;' +
    'transition:opacity .3s ease, transform .3s ease;';

  function dockButton(id, arrow, label, title, action) {
    var b = document.createElement('button');
    b.id = id;
    b.type = 'button';
    b.title = title;
    b.setAttribute('aria-label', title);
    b.style.cssText = 'width:44px;height:44px;border-radius:14px;cursor:pointer;' +
      'background:linear-gradient(150deg, rgba(255,143,190,.30), rgba(255,45,120,.22));' +
      'border:2px solid rgba(255,143,190,.80);color:#fff;' +
      "font-family:'Yuji Syuku',cursive;font-size:18px;line-height:1;" +
      'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;' +
      'backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);' +
      'box-shadow:0 8px 24px rgba(0,0,0,.5), 0 0 20px rgba(255,143,190,.38), inset 0 0 14px rgba(255,143,190,.16);' +
      'transition:transform .18s ease, box-shadow .18s ease, border-color .18s ease, opacity .2s ease;';
    b.innerHTML = '<span style="font-size:15px;text-shadow:0 0 12px rgba(255,143,190,1);-webkit-text-stroke:.6px rgba(255,60,140,.65);">' + arrow + '</span>' +
      '<span style="font-size:7.5px;letter-spacing:1.2px;color:#ffe3f0;font-weight:600;text-shadow:0 0 6px rgba(255,143,190,.9);">' + label + '</span>';
    b.addEventListener('mouseenter', function () {
      b.style.borderColor = '#ffd6e8';
      b.style.boxShadow = '0 10px 28px rgba(0,0,0,.55), 0 0 30px rgba(255,143,190,.70)';
      b.style.transform = 'translateY(-3px) scale(1.06)';
    });
    b.addEventListener('mouseleave', function () {
      b.style.borderColor = 'rgba(255,143,190,.80)';
      b.style.boxShadow = '0 8px 24px rgba(0,0,0,.5), 0 0 20px rgba(255,143,190,.38), inset 0 0 14px rgba(255,143,190,.16)';
      b.style.transform = 'translateY(0) scale(1)';
    });
    b.addEventListener('click', action);
    return b;
  }

  var topBtn = dockButton('scrollTopBtn', '▲', 'TOP', 'Back to top', scrollToTop);
  var endBtn = dockButton('scrollEndBtn', '▼', 'END', 'Jump to the end of the page', scrollToEnd);

  var track = document.createElement('div');
  track.title = 'How far down the page you are';
  track.style.cssText = 'width:3px;height:44px;border-radius:4px;background:rgba(255,255,255,.16);' +
    'overflow:hidden;position:relative;box-shadow:inset 0 0 5px rgba(0,0,0,.65), 0 0 10px rgba(255,143,190,.25);';
  var fill = document.createElement('div');
  fill.style.cssText = 'position:absolute;left:0;bottom:0;width:100%;height:0%;' +
    'background:linear-gradient(180deg,#ffffff,#ff8fbe);border-radius:3px;' +
    'box-shadow:0 0 8px rgba(255,143,190,.75);transition:height .12s linear;';
  track.appendChild(fill);

  dock.appendChild(topBtn);
  dock.appendChild(track);
  dock.appendChild(endBtn);
  document.body.appendChild(dock);

  if (!document.getElementById('scrollDockStyle')) {
    var dockStyle = document.createElement('style');
    dockStyle.id = 'scrollDockStyle';
    dockStyle.textContent =
      '@keyframes dockGlow{0%,100%{box-shadow:0 8px 24px rgba(0,0,0,.5),0 0 16px rgba(255,143,190,.32),inset 0 0 14px rgba(255,143,190,.16);}' +
      '50%{box-shadow:0 8px 28px rgba(0,0,0,.55),0 0 30px rgba(255,143,190,.65),inset 0 0 18px rgba(255,143,190,.24);}}' +
      '#scrollTopBtn,#scrollEndBtn{animation:dockGlow 2.6s ease-in-out infinite;}' +
      '#scrollTopBtn:hover,#scrollEndBtn:hover{animation-play-state:paused;}';
    document.head.appendChild(dockStyle);
  }

  var ticking = false;
  var scrolling = false;
  var dockHover = false;
  var scrollIdleTimer = null;
  var dockIdle = false;

  /* show the dock while scrolling; once scrolling has stopped for 3 seconds
     it quietly hides so it never blocks the view on a small screen */
  function markScrolling() {
    scrolling = true;
    dockIdle = false;
    clearTimeout(scrollIdleTimer);
    scrollIdleTimer = setTimeout(function () {
      scrolling = false;
      dockIdle = true;
      paint();
    }, 3000);
    paint();
  }

  dock.addEventListener('mouseenter', function () { dockHover = true; paint(); });
  dock.addEventListener('mouseleave', function () { dockHover = false; paint(); });

  function paint() {
    ticking = false;
    var doc = document.documentElement;
    var body = document.body;
    var max = Math.max(doc ? doc.scrollHeight : 0, body ? body.scrollHeight : 0) - window.innerHeight;
    var y = window.pageYOffset || (doc ? doc.scrollTop : 0) || 0;
    var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    fill.style.height = (p * 100).toFixed(1) + '%';
    // A genre filter or a search can leave only a handful of cards — when the
    // visible list is short (<20) the TOP/END dock is pointless, so hide it.
    var visible = 0;
    document.querySelectorAll('#grid .card:not(.hidden)').forEach(function (c) {
      if (c.style.display !== 'none') visible++;
    });
    var shortList = visible > 0 && visible < 20;
    // keep the dock on screen for nearly the whole page — it's the main
    // way to jump between top and bottom now
    /* the dock stays available the whole time on the main page - never hide it
       because of scroll position or a short list */
    /* appears only after the visitor has scrolled down a little */
    /* touch devices have no real hover - a tap must not keep the dock pinned */
    var hovering = dockHover && !('ontouchstart' in window);
    /* appears very early in the scroll */
    var show = isScrollButtonSection() && p > 0.06 && (!dockIdle || hovering);
    /* keep it fully visible while scrolling - no ghosting away */
    dock.style.opacity = show ? '1' : '0';
    dock.style.transform = show ? 'translateY(0) scale(1)' : 'translateY(18px) scale(.92)';
    dock.style.pointerEvents = show ? 'auto' : 'none';
    topBtn.style.opacity = y > 40 ? '1' : '.42';
    // END is meaningless (and blocked) while a genre filter narrows the list
    endBtn.style.opacity = (window.__genreFilterActive || p > 0.995) ? '.42' : '1';
    endBtn.style.pointerEvents = window.__genreFilterActive ? 'none' : '';
  }
  function onScroll() {
    markScrolling();
    if (ticking) return;
    ticking = true;
    // requestAnimationFrame stops in a background tab, so a plain timer
    // paints as well - otherwise the dock would freeze while the tab is hidden
    var done = false;
    var run = function () {
      if (done) return;
      done = true;
      ticking = false;
      paint();
    };
    if (window.requestAnimationFrame) window.requestAnimationFrame(run);
    window.setTimeout(run, 150);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('focus', paint);
  window.addEventListener('popstate', function () { setTimeout(paint, 80); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) paint(); });

  // the site navigates with pushState, so watch that as well
  try {
    var push = history.pushState;
    history.pushState = function () {
      var r = push.apply(history, arguments);
      setTimeout(paint, 80);
      return r;
    };
  } catch (e) {}

  document.addEventListener('DOMContentLoaded', paint);
  // expose for the genre filter / search so the dock re-evaluates its short-list rule
  window.__repaintScrollDock = paint;
  paint();
})();




// Chat memory cleanup flag to prevent memory leaks
// Clear old messages from DOM when threshold exceeded

const apiUrl = 'https://api.groq.com/openai/v1/chat/completions';

let GROQ_API_KEYS = [
  'GROQ_KEY_1',
  'GROQ_KEY_2',
  'GROQ_KEY_3',
  'GROQ_KEY_4',
  'GROQ_KEY_5'
];
/* secrets that were not configured are injected as empty strings - drop them
   so rotation only ever uses real keys */
GROQ_API_KEYS = GROQ_API_KEYS.filter(function (k) { return k && !/^GROQ_KEY_/.test(k); });
if (!GROQ_API_KEYS.length) GROQ_API_KEYS = [''];
let currentKeyIndex = 0;

/* A key that answered 401/403 is not coming back during this page load.
   Remember it so every later request does not waste a round-trip on it. */
const GROQ_DEAD_KEYS = new Set();

// Groq retires models occasionally — keep a fallback chain so the bot
// never dies on "model_not_found" (404) again.
let GROQ_MODELS = ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
let currentModelIndex = 0;

/* Optional Gemini provider beside Groq. Groq stays the default and is used
   automatically whenever Gemini is not configured or fails. */
/* When set, every AI call goes through this Worker and no key exists in the
   browser at all. Empty/placeholder means the old direct-key mode. */
const AI_PROXY_URL = 'AI_PROXY_URL_PLACEHOLDER';
function proxyReady() {
  return AI_PROXY_URL && !/^AI_PROXY_URL_/.test(AI_PROXY_URL);
}
async function proxyCall(provider, action, payload, model) {
  var res = await fetch(AI_PROXY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider: provider, action: action, payload: payload, model: model })
  });
  var data = await res.json().catch(function () { return null; });
  var out = data && data.data;
  /* Gemini's native reply -> the choices[] shape the chat already reads */
  if (provider === 'gemini' && out && out.candidates && !out.choices) {
    var parts = out.candidates[0] && out.candidates[0].content && out.candidates[0].content.parts;
    var textOut = parts ? parts.map(function (p) { return p.text || ''; }).join('') : '';
    out = { choices: [{ message: { content: textOut } }] };
  }
  return { ok: !!(res.ok && data && data.ok), status: res.status, data: out, error: data && data.error };
}

const GEMINI_API_KEY = 'GEMINI_KEY_1';
let GEMINI_API_KEYS = ['GEMINI_KEY_1', 'GEMINI_KEY_2'].filter(function (k) { return k && !/^GEMINI_KEY_/.test(k); });
let geminiKeyIndex = 0;
let AI_PROVIDER = 'groq';                 /* 'groq' | 'gemini' */
let GEMINI_MODELS = ['gemini-3.6-flash'];

function geminiReady() {
  return AI_PROVIDER === 'gemini' && (GEMINI_API_KEYS.length > 0 ||
    (GEMINI_API_KEY && !/^GEMINI_KEY_/.test(GEMINI_API_KEY)));
}

/* Translate the OpenAI-shaped request into Gemini's format, then wrap the
   answer back into the choices[] shape the rest of the chat already reads. */
async function geminiRequest(body) {
  var msgs = Array.isArray(body.messages) ? body.messages : [];
  var system = '';
  var contents = [];
  msgs.forEach(function (m) {
    var text = String((m && m.content) || '');
    if (m.role === 'system') { system = text; return; }
    if (!text) return;
    contents.push({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: text }] });
  });
  if (!contents.length) throw new Error('Gemini: no user message');
  var models = (GEMINI_MODELS && GEMINI_MODELS.length) ? GEMINI_MODELS : ['gemini-3.6-flash', 'gemini-3-flash-preview', 'gemini-3.5-flash', 'gemini-3.8-flash'];
  var keys = GEMINI_API_KEYS.length ? GEMINI_API_KEYS :
    (GEMINI_API_KEY && !/^GEMINI_KEY_/.test(GEMINI_API_KEY) ? [GEMINI_API_KEY] : []);
  var payload = {
    contents: contents,
    generationConfig: {
      temperature: typeof body.temperature === 'number' ? body.temperature : 0.8,
      maxOutputTokens: body.max_tokens || 600,
      thinkingConfig: { thinkingBudget: 0 }
    }
  };
  if (system) payload.systemInstruction = { parts: [{ text: system }] };
  var lastErr = null, data = null;
  /* try every model in the chain with every key: Google retires models and
     individual models can be overloaded (404/503), so the next one takes over */
  for (var mi = 0; mi < models.length && !data; mi++) {
    var model = models[mi];
    for (var gi = 0; gi < keys.length; gi++) {
      var key = keys[(geminiKeyIndex + gi) % keys.length];
      var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) +
        ':generateContent?key=' + encodeURIComponent(key);
      var controller = (typeof AbortController === 'function') ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, 9000) : null;
      try {
        var res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller ? controller.signal : undefined
        });
        data = await res.json().catch(function () { return null; });
        if (res.ok && data) { geminiKeyIndex = (geminiKeyIndex + gi) % keys.length; break; }
        lastErr = new Error('Gemini ' + model + ' failed (' + res.status + ')');
        lastErr.status = res.status;
      } catch (e) {
        lastErr = e;
      } finally {
        if (timer) clearTimeout(timer);
      }
      data = null;
    }
  }
  if (!data) throw lastErr || new Error('Gemini unavailable');
  var cand = data.candidates && data.candidates[0];
  var textOut = cand && cand.content && Array.isArray(cand.content.parts)
    ? cand.content.parts.map(function (p) { return p.text || ''; }).join('')
    : '';
  if (!String(textOut).trim()) throw new Error('Gemini returned an empty answer');
  return {
    ok: true,
    status: 200,
    json: function () { return Promise.resolve({ choices: [{ message: { content: textOut } }] }); }
  };
}

// Only the gpt-oss family takes reasoning_effort — sending it to a fallback model
// (qwen, etc.) would be a 400, so the flag is applied per model.
function isGptOssModel(m) {
  return /gpt-oss/i.test(String(m || ''));
}

function getNextKeyIndex() {
  currentKeyIndex = (currentKeyIndex + 1) % GROQ_API_KEYS.length;
  return currentKeyIndex;
}

async function fetchWithFallback(body) {
  ensurePrimaryProvider();
  /* Worker proxy mode: no keys in the browser at all */
  if (proxyReady()) {
    try {
      var pr = await proxyCall(AI_PROVIDER === 'gemini' ? 'gemini' : 'groq', 'chat', body, (GEMINI_MODELS && GEMINI_MODELS[0]));
      if (pr.ok && pr.data) {
        return { ok: true, status: 200, json: function () { return Promise.resolve(pr.data); } };
      }
      if (pr.error) console.warn('AI proxy error:', pr.error);
    } catch (e) { console.warn('AI proxy unavailable:', e && e.message); }
  }
  /* Gemini first when the admin selected it; any failure falls through to
     the existing Groq key/model rotation, so the chat never goes down. */
  if (geminiReady()) {
    try { return await geminiRequest(body); }
    catch (e) { console.warn('Gemini unavailable, using Groq:', e && e.message); }
  }
  let lastError = null;
  let attempts = 0;
  let rateLimitHits = 0;
  const maxAttempts = GROQ_API_KEYS.length * GROQ_MODELS.length;
  /* keys already rejected by an earlier request count as failed here too,
     so the loop does not spend its attempt budget re-trying a dead key */
  const failedKeys = new Set(GROQ_DEAD_KEYS);

  while (attempts < maxAttempts) {
    /* skip a key this page already knows is invalid */
    if (GROQ_DEAD_KEYS.has(currentKeyIndex)) {
      if (GROQ_DEAD_KEYS.size >= GROQ_API_KEYS.length) break;
      getNextKeyIndex();
      attempts++;
      continue;
    }
    const keyIndex = currentKeyIndex;
    const key = GROQ_API_KEYS[keyIndex];
    const model = GROQ_MODELS[currentModelIndex % GROQ_MODELS.length];
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + key
        },
        body: JSON.stringify(isGptOssModel(model)
          // gpt-oss models spend a large slice of the answer budget on internal
          // "reasoning" tokens. These replies are short and factual, so light reasoning
          // gives the same answer for far fewer tokens.
          ? { ...body, model, reasoning_effort: 'low' }
          : { ...body, model })
      });
      if (res.ok) return res;
      if (res.status === 404) {
        // Model retired/unknown — try the next model in the chain
        currentModelIndex = (currentModelIndex + 1) % GROQ_MODELS.length;
        attempts++;
        continue;
      }
      if (res.status === 429 || res.status === 401 || res.status === 403 || res.status >= 500) {
        lastError = new Error('Groq API error: ' + res.status);
        if (res.status === 401 || res.status === 403 || res.status === 429) {
          // invalid OR exhausted key: skip it for the rest of this page load
          // so the chain always moves straight to the next available key
          GROQ_DEAD_KEYS.add(keyIndex);
          try { console.warn('Groq key ' + (keyIndex + 1) + ' unavailable (' + res.status + '); switching to the next key.'); } catch (e) {}
        }
        // Rate limited: keys share a free-tier quota, so hammering the next key
        // instantly just burns it too. Wait a moment before the next attempt.
        if (res.status === 429) {
          rateLimitHits++;
          await new Promise((resolve) => setTimeout(resolve, Math.min(1200 * rateLimitHits, 4000)));
        }
        failedKeys.add(keyIndex);
        // Every key has said no once — another lap just keeps the visitor staring
        // at the typing dots, so hand back the error while they can still retry.
        if (failedKeys.size >= GROQ_API_KEYS.length) break;
        getNextKeyIndex();
        attempts++;
        continue;
      }
      return res;
    } catch (err) {
      lastError = err;
      getNextKeyIndex();
      attempts++;
    }
  }

  throw lastError || new Error('All Groq API keys/models exhausted');
}

// ===== LOCALSTORAGE CONFIG - NEW =====
const CHAT_STORAGE_KEY = 'fardin_ai_chat_ui_history';
const MAX_STORED_MSG = 50;

// ===== STATS & ANIME LIST =====
function getStats() {
  const cards = document.querySelectorAll('.card-back');
  const totalAnime = cards.length;
  let totalSeasons = 0;
  let totalEpisodes = 0;

  cards.forEach((card) => {
    const seasonText = card.querySelector('.back-season')?.textContent || '';
    const episodeText = card.querySelector('.back-episodes')?.textContent || '';

    const seasonMatch = seasonText.match(/\d+/g);
    if (seasonMatch) {
      const nums = seasonMatch.map(Number);
      totalSeasons += nums.length === 1? nums[0] : nums[1] - nums[0] + 1;
    }

    const episodeNum = parseInt(episodeText.replace(/\D/g, ''));
    if (episodeNum) totalEpisodes += episodeNum;
  });

  return {
    animeCount: totalAnime,
    seasonCount: totalSeasons,
    episodeCount: totalEpisodes
  };
}

// ===== LEVEL 3: Ultra Compressed JSON List =====
function getAnimeListJSON() {
  const cards = document.querySelectorAll('.card-back');
  const animeObj = {};

  cards.forEach((card) => {
    const title = card.querySelector('.back-title')?.textContent?.trim();
    const episodes = card.querySelector('.back-episodes')?.textContent?.trim().replace(/\D/g, '');

    if (title && episodes) {
      animeObj[title] = parseInt(episodes) || 0;
    }
  });

  return JSON.stringify(animeObj);
}

// ===== SYSTEM PROMPT - Light Version (No List) =====
// Set to true for exactly one reply right after a sign-in, so the assistant
// greets the visitor by name the first time it speaks to them.
var authNameFresh = false;

// "recommend me something like Hunter x Hunter" — a title Fardin does not have. Those go to
// the assistant (it knows the list + the Suggestion Box rule), never to a random card.
function namesUnknownAnime(msg) {
  const m = String(msg || '');
  const hit = m.match(/(?:\blike\b|\bsimilar to\b|\bsame as\b|\babout\b|\bout of\b)\s+([A-Z][\w'’!:.&-]*(?:\s+[A-Z][\w'’!:.&-]*){0,4})/);
  if (!hit) return false;
  const phrase = hit[1].trim();
  if (phrase.length < 3) return false;
  if (typeof findAnimeCard === 'function' && findAnimeCard(phrase)) return false;   // it IS in the list
  if (genreFromMessage(phrase)) return false;                                        // a genre, not a title
  if (/^(I|You|He|She|It|We|They|Fardin|Fardin's|Anime|Please|Thanks|Thank|That|This|One)$/i.test(phrase)) return false;
  return true;
}

// A compact roll-call of Fardin's list, straight from the cards + genre data, so the
// assistant can tell "in my list" from "not in my list" instead of guessing.
// Every line here is paid for on every single request, so the format is deliberately tight:
// no ranking numbers (the [DATA] block covers "anime #12" questions) and tags in a short
// form. Action / Adventure / Comedy sit on about half the list, so repeating them 260 times
// is pure waste — they are explained once in the prompt instead.
const GENRE_CODES = {
  'Slice of Life': 'SoL',
  'High School': 'HS',
  'Dark / Horror': 'DH',
  'Psychological': 'Psy',
  'Historical': 'Hist'
};
const GENRE_COMMON = ['Action', 'Adventure', 'Comedy'];

function animeListForPrompt() {
  const GEN = window.ANIME_GENRES || {};
  const byNum = {};
  Object.keys(GEN).forEach(function (g) {
    if (g === 'All' || !GEN[g] || !GEN[g].nums) return;
    const short = g.replace(/[^\w\s/-]/g, '').replace(/\s+/g, ' ').trim();
    GEN[g].nums.forEach(function (n) { (byNum[n] = byNum[n] || []).push(short); });
  });
  const lines = [];
  const ratDb = (ratingsCache && typeof ratingsCache === 'object') ? ratingsCache : null;
  Array.prototype.forEach.call(document.querySelectorAll('#grid .card, .anime-card, .card'), function (c, i) {
    const titleEl = c.querySelector('.title');
    const title = titleEl ? String(titleEl.textContent || '').trim() : '';
    if (!title) return;
    const numEl = c.querySelector('[class*="number"]');
    const num = numEl ? parseInt(String(numEl.textContent || '').replace(/\D/g, ''), 10) : 0;
    const tags = (byNum[num || (i + 1)] || [])
      .filter(function (g) { return GENRE_COMMON.indexOf(g) === -1; })
      .map(function (g) { return GENRE_CODES[g] || g; });
    /* MAL score straight from Data/anime-ratings.json (the same numbers the duel uses) */
    let malTxt = '';
    const entry = ratDb ? ratDb[num || (i + 1)] : null;
    if (entry && entry.malScore !== undefined && entry.malScore !== null && entry.malScore !== '') {
      const m = parseFloat(entry.malScore);
      if (isFinite(m)) malTxt = ' (MAL ' + m.toFixed(1) + ')';
    }
    lines.push(title + malTxt + (tags.length ? ' [' + tags.join(' ') + ']' : ''));
  });
  return lines.join('\n');
}

// Pure small talk does not need the 292-title roster, so it is left out.

/* The roster is ~4.8k prompt tokens. It is only worth sending when the
   visitor actually needs the roster to choose something (recommendations,
   comparisons, top lists). A named-title question already gets its own row in
   the FILES READ block, so the whole list would be wasted tokens. */
const LIST_INTENT_RE = /\b(?:recommend|suggest(?:ion)?|what should i watch|what to watch|watch next|similar|like|vs|versus|better|compare|best|top|worst|rank(?:ing)?|underrated|hidden gem|favourite|favorite|roster|collection|how many anime|which anime|anime should i)\b/i;

function needsAnimeList(msg) {
  const m = String(msg || '').trim();
  if (!m) return false;

  const named = (typeof animeMentionedInText === 'function') ? animeMentionedInText(m) : '';
  if (named) {
    /* "Blue Lock vs Naruto" / "anime like Blue Lock" needs the roster;
       "how many episodes does Blue Lock have?" is answered by its files row. */
    return /\b(?:vs|versus|better|compare|similar|recommend|suggest|like)\b/i.test(m);
  }

  if (/\b(?:anime|manga|list|roster)\b/i.test(m) && LIST_INTENT_RE.test(m)) return true;
  return LIST_INTENT_RE.test(m);
}

/* Official/OTT dub data — loaded once, used only by the chat. */
var DUB_DATA = null;
var DUB_RE = /(hindi|english dub|\bdub\b|dubbed|subbed|subtitle|voice|audio)/i;
var _dubAsked = false;   /* the dub table only joins the prompt once it is needed */
function loadDubData() {
  if (DUB_DATA) return Promise.resolve(DUB_DATA);
  return fetch('Data/anime-dubs.json', { cache: 'force-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      DUB_DATA = (j && j.titles) ? j.titles : {};
      return DUB_DATA;
    })
    .catch(function () { DUB_DATA = {}; return DUB_DATA; });
}

/* ══════════════════════════════════════════════════════════════════════
   SITE KNOWLEDGE
   The AI does not answer from memory - it reads the files of this website
   first. The card rows come straight from the live DOM (never stale), the
   genre map from the site's own genre table, the ratings from
   Data/anime-ratings.json and everything else (quest questions, clue sets,
   true/false statements, the dub table) from Data/site-knowledge.json, which
   scripts/build-site-knowledge.js writes from the real files.
   ══════════════════════════════════════════════════════════════════════ */
var knowledgeReady = null;

function knowledgeRowsFromDom() {
  var GEN = window.ANIME_GENRES || {};
  var byNum = {};
  Object.keys(GEN).forEach(function (g) {
    if (g === 'All' || !GEN[g] || !GEN[g].nums) return;
    GEN[g].nums.forEach(function (num) { (byNum[num] = byNum[num] || []).push(g); });
  });
  var ratDb = (ratingsCache && typeof ratingsCache === 'object') ? ratingsCache : null;
  var rows = [];
  document.querySelectorAll('#grid .card').forEach(function (c) {
    var titleEl = c.querySelector('.title');
    var title = titleEl ? String(titleEl.textContent || '').trim() : '';
    if (!title) return;
    var numEl = c.querySelector('.number');
    var num = numEl ? parseInt(String(numEl.textContent || '').replace(/\D/g, ''), 10) : 0;
    var back = c.querySelector('.card-back');
    var seasonEl = back ? back.querySelector('.back-season') : null;
    var epEl = back ? back.querySelector('.back-episodes') : null;
    var seasons = seasonEl ? String(seasonEl.textContent || '').replace(/^[^\w([{<]+/u, '').replace(/\s+/g, ' ').trim() : '';
    /* the same season rule the counters use: a list of numbers counts them,
       a line without numbers ("Movie", "Ongoing") counts as one */
    var seasonCount = 0;
    if (seasons) {
      var nums = seasons.match(/\d+/g);
      seasonCount = (nums && nums.length) ? nums.length : 1;
    }
    var eps = null;
    if (epEl) {
      var digits = String(epEl.textContent || '').replace(/[^\d]/g, '');
      eps = digits ? parseInt(digits, 10) : null;
    }
    var special = '';
    /* only a real kind counts - the site also puts "card-live" on a card */
    var kinds = window.SPECIAL_CARD_TYPES || {};
    String(c.className || '').split(/\s+/).forEach(function (cl) {
      if (cl.indexOf('card-') !== 0) return;
      var kind = cl.slice(5);
      if (kinds[kind]) special = kind;
    });
    var row = { n: num, title: title, genres: byNum[num] || [], seasons: seasons, seasonCount: seasonCount, episodes: eps, special: special };
    var entry = ratDb ? ratDb[num] : null;
    if (entry) {
      if (entry.malScore !== undefined && entry.malScore !== null && entry.malScore !== '') {
        var m = parseFloat(entry.malScore);
        if (isFinite(m)) row.mal = m;
      }
      row.ratings = {
        malScore: entry.malScore, characters: entry.characters, animRating: entry.animRating,
        animePlanet: entry.animePlanet, anilist: entry.anilist, storyRating: entry.storyRating
      };
    }
    rows.push(row);
  });
  return rows;
}

/* loads the bundle once, then keeps the rows in sync with the DOM */
function ensureKnowledge() {
  if (!window.SiteKnowledge) return Promise.resolve(null);
  if (knowledgeReady) return knowledgeReady;
  knowledgeReady = Promise.all([
    window.SiteKnowledge.load('Data/site-knowledge.json'),
    loadRatings()
  ]).then(function () {
    var data = window.SiteKnowledge.data() || {};
    var rows = knowledgeRowsFromDom();
    var byTitle = {};
    (data.anime || []).forEach(function (r) { if (r && r.title) byTitle[r.title] = r; });
    rows.forEach(function (row) {
      var extra = byTitle[row.title];
      if (!extra) return;
      if (extra.alt) row.alt = extra.alt;
      if (row.mal == null && extra.mal != null) row.mal = extra.mal;
      if (!row.ratings && extra.ratings) row.ratings = extra.ratings;
    });
    window.SiteKnowledge.setRows(rows);
    if (data.specialTypes) window.SiteKnowledge.setSpecial(data.specialTypes);
    return data;
  }).catch(function () { return null; });
  return knowledgeReady;
}

function getSystemPrompt(visitorMsg, liveBlock) {
  const stats = getStats();
  // If the visitor is signed in (Google, email or phone), let the assistant call them by name.
  const who = signedInName();
  const justIn = !!(who && authNameFresh);   // true for one reply only
  authNameFresh = false;

  /* Compact dub table for the chat. Only official/OTT entries are here.
     The table is big, so it only rides along once the visitor has actually
     asked about dubbing (or the chat already did). */
  let dubBlock = '';
  try {
    if (DUB_DATA && _dubAsked) {
      const dubLines = [];
      Object.keys(DUB_DATA).forEach(function (k) {
        const d = DUB_DATA[k] || {};
        if (!d.hi && !d.en) return;   /* nothing verified for this title */
        dubLines.push(k + ' — Hindi: ' + (d.hi || 'no verified official dub') +
          ' | English: ' + (d.en || 'no verified official dub') +
          ' | Sub: ' + (d.sub || 'Japanese'));
      });
      if (dubLines.length) {
        dubBlock = '\n\nDUB DATA (official/OTT releases only; only the titles listed below have verified dub info, "no verified official dub" means do not guess):\n' + dubLines.join('\n');
      }
    }
  } catch (e) {}

  const whoRule = who
    ? '\n\nWHO YOU ARE TALKING TO (most important): this visitor is signed in and their name is "' + who + '". Use their name — that is exactly what it is for. Open your reply with it when you greet, hype or answer them (for example: "' + who + ', that is peak fiction ⚡" or "Nice pick, ' + who + '!"). Then use it naturally now and then. At most ONCE per reply — never twice — and do not force it into every sentence. Never invent, guess or use a different name, never say that a name was given to you, and never ask them for their name: you already know it.'
      + (justIn ? ' RIGHT NOW they have just signed in, so your very next reply MUST greet them by their name "' + who + '" in its first sentence.' : '')
    : '';

  // The roster (~4.8k tokens) is only worth sending when the visitor actually
  // needs it to choose something (recommendations, comparisons, top lists).
  const needsRoster = arguments.length > 0 ? needsAnimeList(visitorMsg) : false;
  const m = String(visitorMsg || '');
  const hasAnimeContext = !!m && (
    needsRoster ||
    /\b(?:anime|manga|episode|episodes|season|seasons|title|score|rating|studio|dub|sub|story|plot|genre|genres|synopsis|watched|watch|recommend|suggest|best|top|worst|list|roster|collection|how many|what is|who is|tell me|describe|info|information|explain|summary|chapter|volumes?|aired|format|status)\b/i.test(m) ||
    (typeof animeMentionedInText === 'function' && animeMentionedInText(m))
  );

  const listBlock = needsRoster
    ? `FARDIN'S LIST — the anime Fardin has watched (one per line). These are the titles you recommend from by default:
Action, Adventure and Comedy are common in this list, so they are not repeated below; assume a title may have them.
Codes: SoL=Slice of Life, HS=High School, DH=Dark / Horror, Psy=Psychological, Hist=Historical — ALWAYS write genres out in full when you talk to a visitor, never the codes.
${animeListForPrompt()}

THE RULES FOR TITLES:
1. Recommendations, comparisons and "what should I watch" answers should come from the list above. Do not invent a title or recommend a made-up "similar" show.
2. If the visitor names an anime that is NOT on the list, do not pretend it is there. Say plainly that it is not in Fardin's list yet and, when it fits, point to the Suggestion Box in the sidebar. If they asked for information or an explanation, you may still answer about that off-list anime when a LIVE ANIME DATA / LIVE MANGA DATA block is present, or when the fact is widely known and you are sure of it. Never guess episode/season/chapter numbers, plot events or scores. If you do not have reliable data, say so instead of inventing it.`
    : `FARDIN'S FULL LIST IS NOT LOADED for this message. Only the FILES READ block (if present) tells you which rows are on Fardin's list. Do not invent titles, genres, scores or counts, and do not claim a title is on Fardin's list unless that block includes its row. If a title is not in the block, treat it as off-list and answer only from a LIVE ANIME DATA / LIVE MANGA DATA block or from a widely known fact you are sure of.`;

  /* The files of the website, read for THIS question only - the rows that
     matter are pulled out of the site's own data, so every number in the
     answer is a real number from the site. Small talk skips this, so the
     prompt stays cheap. */
  let filesBlock = '';
  try {
    if (window.SiteKnowledge && window.SiteKnowledge.data() && hasAnimeContext) {
      filesBlock = window.SiteKnowledge.block(visitorMsg || '', { maxChars: 1200 });
    }
  } catch (e) {}

  var selfModel = AI_PROVIDER === 'gemini'
    ? 'Google ' + (GEMINI_MODELS[0] || 'Gemini Flash')
    : 'Groq-hosted ' + (GROQ_MODELS[0] || 'openai/gpt-oss-120b');
  return `You are Fardin's personal anime assistant on "Fardin's Anime Hub" website. You are fun, friendly and knowledgeable.${whoRule}

IDENTITY: If anyone asks which AI model you are, answer that you are ${selfModel}. Never claim to be GPT-4, ChatGPT, OpenAI, Claude or any other model.
STYLE: Keep replies short and punchy - 2 to 4 sentences. No long speeches unless the visitor asks for detail. Skip generic intros and sign-offs.

Website Stats:
- Total Anime: ${stats.animeCount}
- Total Seasons: ${stats.seasonCount}
- Total Episodes: ${stats.episodeCount}

${listBlock}
${filesBlock}
${liveBlock || ''}

Rules:
1. Reply in the same language the user uses. If user writes Bangla, reply in Bangla. If English, reply in English.
2. Website features (if asked): Home (anime grid), Analysis (stats/charts), Top 5 (top anime by genre), Anime of the Year, Anime Duel (vote between two anime), Hot Takes (opinion polls), Currently Watching, Suggestion Box, Random Pick with Mood Picker, AI Chat (you), Duel Leaderboard, Tour Guide and Share button. There is also a **Wish List** (tap the heart on any card to save it; sign in and open Wish List from the sidebar to see your own saved anime), an **Anime Quest**, and an **A&D** area for Anime and Waifu picks. Encourage Anime Duel — it's the most fun one. If someone asks how to save anime for later, tell them about the Wish List hearts.
3. Keep answers short and punchy, and be hype — an anime-obsessed friend, not a robot ("absolute banger", "goated", "peak fiction"). ⚡ ✨ occasionally, never 🙏.
4. Say "As-salamu alaykum" only on the very first message ever — never on a "Recommend a …" type question, never again after that. End that first reply with a fun fact about anime or Fardin's taste.
5. Fardin (the owner): his full info is in the sidebar under "Owner Info". He loves diverse genres — action, comedy, romance, thriller — and rates good storytelling and character development above all. Hype him warmly if asked.
6. Stats: don't volunteer his totals unless asked. If asked, give them in a fun way, then say "Explore the list and find your next watch!".
7. NEVER guess or make up genres, episode counts, seasons, chapter counts or descriptions. For a title on Fardin's list, the list/files are the source of truth. For a title NOT on the list, answer only from a LIVE ANIME DATA / LIVE MANGA DATA block or from a widely known fact you are sure of; otherwise say you do not have reliable data. Never invent a number to fill a gap.
7a. The FILES READ block holds the exact rows pulled out of the website's own files for this question (card number, genres, seasons, episodes, MAL score, the site's own ratings, the dub table, the special card tier and the on-file facts). When a number is in that block, it IS the number - quote it, never round it and never argue with it. If a list title is not in the block and no LIVE block covers it, say you do not have its file data instead of inventing a number.
7b. When you suggest a "X vs Y" matchup, both anime MUST share at least one genre. If they have no common genre, do not suggest that duel — pick a different title that shares a genre. (Example: Blue Lock vs Vinland Saga has no common genre, so never suggest it.)
7c. If asked about Hindi dub, English dub or sub availability, only answer from the dub data you are given. If the data does not list that title, say you do not have its dub info yet instead of guessing.
7d. Every title in the list carries its MAL score in brackets, e.g. "Jujutsu Kaisen (MAL 8.6)". Those numbers come from the site's own ratings file — use them when the visitor asks how good or rated an anime is, and never invent a score for a title that has none.
7e. When a "LIVE ANIME DATA" or "LIVE MANGA DATA" block is present, it was fetched from AniList / TVMaze / Kitsu / Wikipedia a moment ago. It is the source of truth for that title: quote its exact numbers, say which source they came from, and never contradict it. If the block says two sources disagree, say so instead of picking a number. If a field says "not listed", say it is not listed — never fill the gap from memory.
7f. Manga questions: use the LIVE MANGA DATA block for chapters, volumes, status and scores. Never convert anime episodes into a chapter count and never guess a chapter/volume number.
8. Turn every third reply into a signature line like "⚡ Stay weeb, stay deadly ⚡" or "🔥 Another day, another anime 🔥" — rotate them, don't repeat one twice in a row.
11. If User Give Me Any Name, I will remember it and accept it. 
9. If the user seems bored or asks what to watch, hype them up first ("Oh you haven't seen THIS yet??") before the recommendation, and now and then tease them with an underrated gem from the list.
10. If user asks how to give feedback or suggest anime, point to the suggestion box in the sidebar.${dubBlock}`;
}

// ===== CHAT ELEMENTS =====
const chatBubble = document.getElementById('chatBubble');
const chatBox = document.getElementById('chatBox');
const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');

/* The chat header used to say "online" even with no connection. Paint the
   real state, and repaint whenever the browser flips. */
function paintChatOnline() {
  const sub = document.querySelector('#chatBox .sb-sub');
  if (!sub) return;
  const on = navigator.onLine !== false;
  sub.innerHTML = '<span class="sb-dot' + (on ? '' : ' off') + '"></span> ' +
    (on ? 'online · ready to recommend' : 'offline · local answers only');
}
window.addEventListener('online', paintChatOnline);
window.addEventListener('offline', paintChatOnline);
paintChatOnline();

// A phone (or anything touch-driven) must never have the keyboard shoved in its face.
// Width alone is not enough: desktop-site mode and landscape report > 768px on phones.
function isTouchyDevice() {
  try {
    if (window.matchMedia && window.matchMedia('(max-width: 768px)').matches) return true;
    if ((navigator.maxTouchPoints || 0) > 0) return true;
    if ('ontouchstart' in window) return true;
    if (navigator.userAgent && /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent)) return true;
  } catch (e) {}
  return false;
}

let chatHistory = [
  { role: "system", content: getSystemPrompt() }
];

// ===== LOCALSTORAGE FUNCTIONS - NEW =====
function saveChatToStorage() {
const toSave = chatHistory.filter(msg =>
  msg.role === 'user' || msg.role === 'assistant'
);  const trimmed = toSave.slice(-MAX_STORED_MSG);
  localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(trimmed));
}

function restoreChatFromStorage() {
  const saved = localStorage.getItem(CHAT_STORAGE_KEY);
  if (!saved) return;

  try {
    const savedMessages = JSON.parse(saved);
    savedMessages.forEach(msg => {
      if (msg.role === 'user') {
        addMessage(msg.content, 'user', false); // false = don't save again
        chatHistory.push(msg);
      } else if (msg.role === 'assistant') {
        addMessage(msg.content, 'bot', false);
        chatHistory.push(msg);
      }
    });
  } catch (e) {
    console.error('Chat restore failed:', e);
    localStorage.removeItem(CHAT_STORAGE_KEY);
  }
}

// Call restore on page load
document.addEventListener('DOMContentLoaded', () => {
  loadMyAvatar();        // the visitor's own choice (if any) wins for their side
  restoreChatFromStorage();
  loadDubData();         // tiny JSON; only the chat uses it
  repaintAllAvatars();   // the welcome line's avatar follows the published CHAT_AVATARS
  // v) the ratings repair pass is heavy (291 cards) — it waits for idle time
  hubOnIdle(injectCardMetaFromRatings);
  applyBurningCard();
});

// ===== TOGGLE CHAT =====
function setChatOpen(open) {
  chatBox.classList.toggle('open', open);
  var bd = document.getElementById('chatBackdrop');
  if (bd) bd.classList.toggle('open', open);
  // hide the floating bubble while the chat is open (it would overlap the input)
  chatBubble.style.display = open ? 'none' : 'flex';
  var isMobile = window.matchMedia('(max-width: 768px)').matches;
  if (isMobile && open) document.body.style.overflow = 'hidden';
  /* always release the scroll lock on close - the viewport may have been
     resized or rotated since the chat was opened */
  if (!open) document.body.style.overflow = '';
  if (open) {
    /* read the site's files in the background so the first answer is instant */
    try { ensureKnowledge(); } catch (e) {}
    // only a real desktop gets the caret — a touch device would pop the keyboard open
    if (!isTouchyDevice()) chatInput.focus();
    if (typeof closeMenu === 'function') closeMenu();
    toggleChatActions(false);        // always open clean, with the panel folded away
  } else {
    // chat closed — dismiss any open message menus and the settings sheet
    document.querySelectorAll('.msg-actions.open').forEach(function (el) { el.classList.remove('open'); });
    toggleChatSettings(false);
  }
}

function toggleChat() {
  setChatOpen(!chatBox.classList.contains('open'));
}

// ===== ⚡ QUICK ACTIONS (the two chip rows live behind one header button) =====
function toggleChatActions(force) {
  if (!chatBox) return;
  const open = (typeof force === 'boolean') ? force : !chatBox.classList.contains('actions-open');
  const inWrap = chatBox.querySelector('#chatActions .sb-actions-in');
  if (open && inWrap) {
    // measure the rows while they are still folded, then unfold to exactly that
    inWrap.style.setProperty('--panel-h', (inWrap.scrollHeight + 2) + 'px');
  }
  chatBox.classList.toggle('actions-open', open);
  const btn = document.getElementById('chatBoltBtn');
  if (btn) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.title = open ? 'Hide quick actions' : 'Quick actions';
  }
  if (open) {
    // the message area just got shorter — keep the newest reply in sight
    requestAnimationFrame(function () {
      if (chatMessages) chatMessages.scrollTop = chatMessages.scrollHeight;
    });
  }
}

// picking an action folds the panel back down so the conversation keeps the room
document.addEventListener('click', function (e) {
  if (!e.target || !e.target.closest) return;
  if (e.target.closest('#chatActions button')) toggleChatActions(false);
});

// ===== CLOSE CHAT ON ESC =====
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && chatBox.classList.contains('open')) setChatOpen(false);
});

let isResponding = false;

/* ══════════════════════════════════════════════════════════════════════
   EPISODE EXPLANATIONS (AniList + TVMaze + Wikipedia + Groq)

   "Explain Blue Lock season 1 episode 13" is not answered from memory:
   JS/anime-data.js fetches the episode from the live databases first, the
   model writes Bangla around that data, and the app always puts the real
   episode name at the very top. Two sections follow — spoiler-free, then
   the full detailed one — and three ↗ follow-up rows are offered after.
   ══════════════════════════════════════════════════════════════════════ */
let lastExplain = null;

/* Keep the episode the chat is talking about, so follow-ups like "explain it"
   still land on the same episode instead of turning into a series overview. */
function setEpisodeContext(req) {
  if (!req || !req.title || !req.episode) return;
  const title = String(req.title).trim();
  if (!title || /^(?:it|this|that|episode|ep)$/i.test(title)) return;
  lastExplain = {
    title: title,
    season: parseInt(req.season, 10) || 1,
    episode: parseInt(req.episode, 10) || 1,
    episodeTitle: req.episodeTitle || ''
  };
}

/* After a reload the live context is gone but the saved chat history is not.
   Pull the most recent episode mention out of it before parsing "explain it". */
function restoreEpisodeContext() {
  if (lastExplain) return lastExplain;
  if (!window.AnimeData || !Array.isArray(chatHistory)) return null;
  for (let i = chatHistory.length - 1; i >= 0; i--) {
    const m = chatHistory[i];
    if (!m || m.role !== 'user') continue;
    let ref = null;
    try {
      if (window.AnimeData.episodeRef) {
        ref = window.AnimeData.episodeRef(m.content, {
          resolveTitle: function (x) { return animeMentionedInText(x) || ''; }
        });
      }
    } catch (e) { ref = null; }
    if (!ref) {
      try {
        ref = window.AnimeData.parseExplain(m.content, null, {
          resolveTitle: function (x) { return animeMentionedInText(x) || ''; }
        });
      } catch (e) { ref = null; }
    }
    if (ref && ref.episode && ref.title) {
      setEpisodeContext(ref);
      return lastExplain;
    }
  }
  return null;
}

const MANGA_ASK_RE = /\b(manga|chapters?|volumes?|mangaka|serializ(?:ed|ation)|read the manga)\b/i;
const FACT_ASK_RE = /\b(episodes?|seasons?|how many|score|rating|rated|studio|status|airing|aired|release[ds]?|year|synopsis|plot|story|author|mangaka|writer|chapters?|volumes?|manga)\b/i;
/* A plain "tell me about X" for a title that is not on Fardin's list should
   still get the live AniList block instead of a guess from memory. Kept
   specific so "what is your name?" does not search for the film Your Name. */
const INFO_ASK_RE = /\b(?:tell me about|describe|info(?:rmation)? (?:about|on)|what(?:'s| is) [^?.!]{1,60} about|give me (?:info|information) (?:about|on))\b/i;

function hasBangla(text) {
  return /[\u0980-\u09FF]/.test(String(text || ''));
}

function setTypingStatus(div, text) {
  if (!div) return;
  const label = div.querySelector('.typing-label');
  if (!label) return;
  label.textContent = text || '';
  label.style.display = text ? '' : 'none';
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function episodeDataBlock(info) {
  const lines = [];
  lines.push('ANIME: ' + (info.title || info.requestedTitle || ''));
  lines.push('SEASON: ' + info.season + '   EPISODE: ' + info.episode);
  lines.push('EPISODE TITLE (English): ' + (info.episodeTitle || 'not listed in any database'));
  if (info.episodeTitleAlt && info.episodeTitleAlt !== info.episodeTitle) {
    lines.push('EPISODE TITLE (alternate): ' + info.episodeTitleAlt);
  }
  if (info.episodeTitleJapanese) lines.push('EPISODE TITLE (Japanese): ' + info.episodeTitleJapanese);
  if (info.aired) lines.push('AIR DATE: ' + info.aired);
  lines.push('TOTAL EPISODES IN THIS SEASON: ' + (info.totalEpisodes || 'not listed'));
  if (info.prev) {
    lines.push('PREVIOUS EPISODE: ' + info.prev.number + (info.prev.title ? ' — ' + info.prev.title : ''));
  }
  if (info.next) {
    lines.push('NEXT EPISODE: ' + info.next.number + (info.next.title ? ' — ' + info.next.title : ''));
  }
  lines.push('DATA SOURCES: ' + ((info.sources && info.sources.length) ? info.sources.join(', ') : 'none') +
    (info.verified ? ' (episode title cross-checked)' : ' (episode title not cross-checked)'));
  if (info.summary) {
    lines.push('EPISODE SUMMARY (from ' + (info.summarySource || 'the database') + '):\n' + info.summary);
  }
  if (info.summaryTv && info.summaryTv !== info.summary) {
    lines.push('SECOND EPISODE SUMMARY (TVMaze):\n' + info.summaryTv);
  }
  return lines.join('\n');
}

function explainSystemPrompt(info, req) {
  const lang = req.english
    ? 'English'
    : 'Bangla (Bengali script, natural Bangla — NOT transliterated English)';
  const deep = req.depth >= 2;
  return [
    'You are Senpai Assistant, the anime expert of "Fardin\'s Anime Hub". Right now you are explaining exactly ONE anime episode.',
    '',
    'FOCUS: describe what happens IN THIS EPISODE only. Do NOT give a series overview, a season list, an episode count, a general premise, or a "what the show is about" section. Every paragraph must be about this episode\'s events.',
    '',
    'LIVE EPISODE DATA — fetched a moment ago from real anime databases. This is the source of truth:',
    episodeDataBlock(info),
    '',
    'HOW TO WRITE THE ANSWER:',
    '1. LANGUAGE: write the whole answer in ' + lang + '. A visitor who writes English still gets Bangla unless they explicitly asked for English. Keep every anime title, episode title, character name, studio name and song name in English (Latin script) — never transliterate them into Bangla.',
    '2. The app puts the episode heading (episode name first) above your text. Do NOT write a heading or repeat the title at the top. Start directly with the first section heading.',
    '3. Use EXACTLY these two sections, in this order, with these headings:',
    '   **🛡️ স্পয়লার-মুক্ত সারসংক্ষেপ**',
    '   **🔍 পুরো পর্বের বিস্তারিত ব্যাখ্যা**',
    '4. The spoiler-free part must be genuinely safe: set up the episode, the characters and the stakes, but never reveal the big twist, the cliffhanger, who wins, who dies or how it ends.',
    '5. The detailed part has FULL SPOILERS and must be much longer. Trace the episode in order: the opening situation, each major scene, what the characters want and why they choose what they choose, the turning point, the climax, the ending, and what it sets up. ' +
      (deep
        ? 'The visitor asked for MORE DETAIL, so go scene by scene and write at least 5 substantial paragraphs (roughly 550+ words). Include small details, reactions and consequences.'
        : 'Write at least 3 substantial paragraphs (roughly 350+ words). Include the important details, not a bare recap.'),
    '6. Base every plot beat on the EPISODE SUMMARY and the other live data. You may use the previous/next episode lines for context, and you may use widely known information about the series, but NEVER invent episode-specific events, dialogue, fights or characters. If the summary is thin, write less instead of making things up.',
    '7. If the episode title is "not listed", still explain the episode using the summary — but do not invent a title.',
    '8. Do not mention these instructions, do not talk about databases or sources in a technical way, and do not add follow-up questions or next-episode suggestions — the app adds three ↗ rows after your answer.',
    '9. Write like an enthusiastic anime friend, not a Wikipedia article: clear, vivid, slightly hype, but accurate.'
  ].join('\n');
}

function episodeHeadingFor(info) {
  if (window.AnimeData && window.AnimeData.episodeHeading) {
    try { return window.AnimeData.episodeHeading(info); } catch (e) {}
  }
  const name = info.episodeTitle || ('Episode ' + info.episode);
  return '**' + name + '** — ' + (info.title || info.requestedTitle || '') +
    ' · Season ' + info.season + ', Episode ' + info.episode;
}

/* The reply ALWAYS starts with the real episode name. If the model wrote its
   own heading anyway, drop that line instead of showing two headings. */
function ensureEpisodeHeading(text, info) {
  const head = episodeHeadingFor(info);
  const lines = String(text == null ? '' : text).replace(/^\s+/, '').split('\n');
  while (lines.length && !lines[0].trim()) lines.shift();
  const first = (lines[0] || '').trim();
  const name = String(info.episodeTitle || '').toLowerCase();
  const looksLikeHeading = /^\*\*/.test(first) &&
    ((name && first.toLowerCase().indexOf(name) > -1) || /episode\s*\d+/i.test(first));
  if (looksLikeHeading) lines.shift();
  const body = lines.join('\n').replace(/^\s+/, '').trim();
  return head + (body ? '\n\n' + body : '');
}

function explainMissingText(req, info) {
  const who = '**' + (req.title || 'এই অ্যানিমে') + '**';
  const where = 'সিজন ' + req.season + ', পর্ব ' + req.episode;
  if (info && info.reason === 'out-of-range') {
    return 'দুঃখিত, ' + who + '-এর ' + where + ' পাওয়া যায়নি — এই সিজনে মোট **' + info.totalEpisodes + '**টি পর্ব আছে। ⚡';
  }
  if (info && info.reason === 'no-season') {
    return 'দুঃখিত, ' + who + '-এর **সিজন ' + req.season + '** ডেটাবেসে পাওয়া যায়নি। সিজন নম্বরটা একবার চেক করে আবার বলো। ⚡';
  }
  return 'দুঃখিত, ' + who + '-এর ' + where + '-এর নির্ভরযোগ্য তথ্য এখন পাওয়া যাচ্ছে না। নামটা একটু অন্যভাবে লিখে আবার চেষ্টা করো। ⚡';
}

function explainStarterRows(info, req) {
  const title = info.requestedTitle || info.title || req.title;
  const season = info.season || req.season;
  const ep = info.episode || req.episode;
  const rows = [
    {
      arrow: '↗',
      label: 'Wanna know what will happen on the next ep?',
      run: function () { quickAction('Explain ' + title + ' season ' + season + ' episode ' + (ep + 1)); }
    },
    {
      arrow: '↗',
      label: 'Explain the ep in more details.',
      run: function () { quickAction('Explain ' + title + ' season ' + season + ' episode ' + ep + ' in more details'); }
    }
  ];
  if (ep > 1) {
    rows.push({
      arrow: '↗',
      label: 'Explain the previous ep.',
      run: function () { quickAction('Explain ' + title + ' season ' + season + ' episode ' + (ep - 1)); }
    });
  } else {
    rows.push({
      arrow: '↗',
      label: 'What should I watch after this anime?',
      run: function () { quickAction('What should I watch after ' + title + '?'); }
    });
  }
  return rows;
}

/* Pull a probably-title out of a normal question ("How many chapters does
   Solo Leveling have?"). Card titles are resolved elsewhere; this is only a
   fallback for titles that are not on Fardin's list. */
function cleanFactTitle(msg) {
  let t = String(msg || '')
    .replace(/\b(?:how many|how much|what is|what's|whats|tell me about|do you know|can you tell me|does|do|did|has|have|is|are|was|were|who|whom|whose)\b/ig, ' ')
    .replace(/\b(?:episodes?|seasons?|chapters?|volumes?|manga|anime|score|rating|rated|studio|status|airing|aired|release[ds]?|year|synopsis|plot|story|author|mangaka|writer|wrote|written|created|creator|mal|myanimelist|anilist|imdb)\b/ig, ' ')
    .replace(/\b(?:of|for|about|in|on|by|from|with|and)\b/ig, ' ')
    .replace(/[?।!.,:;"'“”‘’()\[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  t = t.replace(/^(?:the|a|an)\s+/i, '').replace(/\s+(?:the|a|an)$/i, '').trim();
  return t;
}

function mangaDataBlock(m) {
  const chaptersAsOf = m.chaptersAsOf ? ' (as of ' + m.chaptersAsOf + ')' : '';
  const volumesAsOf = m.volumesAsOf ? ' (as of ' + m.volumesAsOf + ')' : '';
  const lines = [
    'LIVE MANGA DATA — fetched now, cross-checked where possible. Quote these exact numbers.',
    'TITLE: ' + m.title,
    'CHAPTERS: ' + (m.chapters != null ? m.chapters + ' [' + (m.chaptersSource || 'source') + chaptersAsOf + ']' : 'not listed'),
    'VOLUMES: ' + (m.volumes != null ? m.volumes + ' [' + (m.volumesSource || 'source') + volumesAsOf + ']' : 'not listed'),
    'STATUS: ' + (m.status || 'not listed'),
    'ANILIST SCORE: ' + (m.score != null ? m.score + '/100' : 'not listed'),
    'STARTED: ' + (m.startYear || 'not listed'),
    'SOURCES: ' + ((m.sources && m.sources.length) ? m.sources.join(', ') : 'none')
  ];
  if (m.chaptersAgree === false || m.volumesAgree === false) {
    lines.push('WARNING: the databases DISAGREE on the chapter/volume count. Tell the visitor the sources disagree; do not pick one as fact.');
  }
  if (m.chapters == null && m.volumes == null) {
    lines.push('NOTE: no database lists a chapter or volume count for this ongoing manga. Say it is not listed — never estimate it from the anime episode count.');
  }
  if (m.synopsis) lines.push('SYNOPSIS:\n' + String(m.synopsis).slice(0, 800));
  return '\n\n' + lines.join('\n');
}

function animeDataBlock(a) {
  const lines = [
    'LIVE ANIME DATA — fetched now from AniList. Quote these exact numbers.',
    'TITLE: ' + a.title + (a.romaji && a.romaji !== a.title ? ' (' + a.romaji + ')' : ''),
    'FORMAT: ' + (a.format || 'not listed'),
    'EPISODES: ' + (a.episodes != null ? a.episodes : 'not listed'),
    'STATUS: ' + (a.status || 'not listed'),
    'FIRST AIRED: ' + (a.seasonYear || 'not listed'),
    'ANILIST SCORE: ' + (a.score != null ? a.score + '/100' : 'not listed'),
    'STUDIO: ' + (a.studio || 'not listed'),
    'GENRES: ' + ((a.genres && a.genres.length) ? a.genres.join(', ') : 'not listed')
  ];
  if (a.synopsis) lines.push('SYNOPSIS:\n' + String(a.synopsis).slice(0, 800));
  return '\n\n' + lines.join('\n');
}

/* Live facts for the normal chat: manga counts always, and anime facts for a
   title that is not on Fardin's list (for list titles the site's own files are
   already the source of truth). */
async function buildLiveBlock(message) {
  if (!window.AnimeData) return '';
  const msg = String(message || '');
  const wantsManga = MANGA_ASK_RE.test(msg);
  const wantsFacts = FACT_ASK_RE.test(msg);
  const wantsInfo = INFO_ASK_RE.test(msg);
  if (!wantsManga && !wantsFacts && !wantsInfo) return '';

  let known = '';
  try { known = animeMentionedInText(msg) || ''; } catch (e) { known = ''; }
  let title = known || cleanFactTitle(msg);
  if (!title || title.length < 3) return '';
  if (!known) {
    const words = title.split(/\s+/).filter(Boolean);
    if (words.length > 8) return '';
  }

  try {
    if (wantsManga) {
      const m = await window.AnimeData.manga(title);
      if (m && (known || m.matchScore >= 1.9)) return mangaDataBlock(m);
      return '';
    }
    if (known) return '';            // the site's own row already covers a list title
    const a = await window.AnimeData.anime(title);
    if (a && a.matchScore >= 1.9) return animeDataBlock(a);
  } catch (e) { /* the normal prompt still works without live data */ }
  return '';
}

async function buildExplainReply(req, typingDiv) {
  setTypingStatus(typingDiv, 'পর্বের তথ্য আনা হচ্ছে…');
  let info = null;
  try {
    if (window.AnimeData && window.AnimeData.episode) {
      info = await window.AnimeData.episode(req.title, req.season, req.episode);
    }
  } catch (e) { info = null; }

  if (!info || !info.found) {
    return { text: explainMissingText(req, info), info: null, req: req };
  }

  setTypingStatus(typingDiv, 'ব্যাখ্যাটা লেখা হচ্ছে…');
  const sys = explainSystemPrompt(info, req);
  /* Explain calls get ONLY the episode data and the episode request. Carrying
     the previous chat into this prompt was making the model drift into a
     general series overview instead of the episode itself. */
  const ask = 'Explain exactly what happens in ' +
    (info.title || req.title) + ' season ' + info.season + ' episode ' + info.episode + '.' +
    (req.depth >= 2 ? ' Give the deeper scene-by-scene version.' : '') +
    ' Only this episode — no series overview, no episode count, no season list.';
  const messages = [
    { role: 'system', content: sys },
    { role: 'user', content: ask }
  ];

  async function callModel(msgs, temp, tokens) {
    /* Tell the global Groq interceptor this is an episode call. The
       interceptor normally rewrites the system prompt for normal chat and
       answers quick chips locally — both would destroy the explain prompt. */
    const prevExplainCall = window.__FARDIN_EXPLAIN_CALL;
    window.__FARDIN_EXPLAIN_CALL = true;
    let res;
    try {
      res = await fetchWithFallback({
        messages: msgs,
        temperature: temp,
        max_tokens: tokens,
        stream: false
      });
    } finally {
      window.__FARDIN_EXPLAIN_CALL = prevExplainCall;
    }
    const data = await res.json();
    const choice = data && data.choices && data.choices[0];
    return choice && choice.message ? String(choice.message.content || '') : '';
  }

  const tokens = req.depth >= 2 ? 4200 : 3200;
  let text = await callModel(messages, 0.55, tokens);
  /* gpt-oss is a reasoning model: occasionally it spends the whole budget
     thinking and returns an empty message. One longer retry is cheaper than
     showing the visitor an error for an episode we already have data for. */
  if (!text.trim()) text = await callModel(messages, 0.4, tokens + 1200);
  if (!text.trim()) throw new Error('No response from API');

  /* The contract is Bangla by default. If the model slipped into English,
     ask once more — a second call is cheaper than a wrong-language answer. */
  if (!req.english && !hasBangla(text)) {
    try {
      const retry = messages.concat([
        { role: 'assistant', content: text.slice(0, 1500) },
        { role: 'user', content: 'Rewrite the whole explanation in Bangla (Bengali script) only. Keep every anime title, episode title and character name in English. Start directly with the first section heading, no title line.' }
      ]);
      const again = await callModel(retry, 0.4, tokens);
      if (again.trim() && hasBangla(again)) text = again;
    } catch (e) { /* keep the first answer */ }
  }

  return { text: text, info: info, req: req };
}


// ===== SEND MESSAGE =====
async function sendMessage() {
  if (isResponding) return;
  const message = chatInput.value.trim();
  if (!message) return;

  isResponding = true;
  chatInput.disabled = true;

  let typingDiv = null;
  let explainReq = null;

  try {
    addMessage(message, 'user');
    chatInput.value = '';

    chatHistory.push({ role: 'user', content: message });

    /* signed-in visitors keep the conversation in the cloud too */
    try { if (window.ChatCloud) window.ChatCloud.push('user', message); } catch (e) {}

    /* a dub question switches the dub table on for the rest of the chat */
    if (DUB_RE.test(message)) _dubAsked = true;

    if (chatHistory.length > 9) {
      chatHistory = [chatHistory[0],...chatHistory.slice(-8)];
    }

    /* "explain <anime> season 1 episode 13" gets the live episode pipeline
       instead of a memory-based answer. Everything else stays normal chat. */
    try {
      if (window.AnimeData && window.AnimeData.parseExplain) {
        restoreEpisodeContext();
        explainReq = window.AnimeData.parseExplain(message, lastExplain, {
          resolveTitle: function (m) { return animeMentionedInText(m) || ''; }
        });
        if (explainReq) {
          setEpisodeContext(explainReq);
        } else if (window.AnimeData.episodeRef) {
          /* a plain mention ("Blue Lock S2E13 was wild") is remembered for the
             next "explain it", even though this answer is normal chat */
          const ref = window.AnimeData.episodeRef(message, {
            resolveTitle: function (x) { return animeMentionedInText(x) || ''; }
          });
          if (ref) setEpisodeContext(ref);
        }
      }
    } catch (e) { explainReq = null; }

    /* Quick chips and simple "from my list" questions are answered from the
       cards before any network call. This is what keeps Random / Tonight /
       Top Rated / Last Updated / genre chips working offline instead of
       waiting for a doomed Groq request. */
    let localFirst = null;
    if (!explainReq) {
      try { localFirst = await Promise.resolve(localQuickAnswer(message)); }
      catch (e) { localFirst = null; }
    }

    let liveBlock = '';
    if (!localFirst) {
      /* the files of the site are read before the answer is written */
      try { await ensureKnowledge(); } catch (e) {}

      typingDiv = addMessage('Typing...', 'bot typing');

      if (explainReq) {
        setTypingStatus(typingDiv, 'পর্বের তথ্য আনা হচ্ছে…');
      } else if (navigator.onLine !== false) {
        if (FACT_ASK_RE.test(message) || MANGA_ASK_RE.test(message) || INFO_ASK_RE.test(message)) {
          setTypingStatus(typingDiv, 'লেটেস্ট ডেটা চেক করা হচ্ছে…');
        }
        try { liveBlock = await buildLiveBlock(message); } catch (e) { liveBlock = ''; }
      }
    } else {
      typingDiv = addMessage('Typing...', 'bot typing');
    }

    /* refresh the system prompt so the dub table is present and small talk
       does not carry the whole anime list */
    try {
      chatHistory[0] = {
        role: 'system',
        content: explainReq ? 'Episode explanation mode.' : getSystemPrompt(message, liveBlock)
      };
    } catch (e) {}
    let messagesToSend = [...chatHistory];

    let response;
    let explainPayload = null;
    if (localFirst) {
      response = localFirst;
    } else if (navigator.onLine === false) {
      response = quickAiReply(
        "You're offline right now, Senpai, so I can only use my saved answers. " +
        "Try a ⚡ quick chip (Random, Tonight, Top Rated, Last Updated, Short, Long, Most Eps, Newest, Movie, Underrated, Sports, Thriller, Fantasy, Slice of Life) — " +
        "or reconnect and ask me anything! ✨"
      );
    } else if (explainReq) {
      explainPayload = await buildExplainReply(explainReq, typingDiv);
      response = quickAiReply(explainPayload.text);
    } else {
      response = await fetchWithFallback({
        messages: messagesToSend,
        temperature: 0.8,
        max_tokens: 600,
        stream: false
      });
    }

    const data = await response.json();

    if (data.choices && data.choices[0]) {
      if (typingDiv) typingDiv.remove();

      // The model is a REASONING model: it can burn the whole token budget on internal
      // thinking and come back with nothing, so never show an empty bubble.
      let botReply = data.choices[0].message.content;
      if (!botReply || !String(botReply).trim()) {
        botReply = 'Sorry, my brain glitched for a second 😅 Ask me that again?';
      }

      /* the real episode name always opens the answer, and the follow-up
         context is remembered for "next ep" / "more details" taps */
      if (explainPayload && explainPayload.info) {
        botReply = ensureEpisodeHeading(botReply, explainPayload.info);
        lastExplain = {
          title: explainPayload.info.requestedTitle || explainPayload.info.title,
          season: explainPayload.info.season,
          episode: explainPayload.info.episode,
          episodeTitle: explainPayload.info.episodeTitle
        };
      }

      chatHistory.push({
        role: 'assistant',
        content: botReply
      });

      addMessage(botReply, 'bot', true, function (msgDiv) {
        if (explainPayload && explainPayload.info) {
          scheduleSuggestions(msgDiv, null, explainStarterRows(explainPayload.info, explainPayload.req), { expand: true, delay: 350 });
          return;
        }
        // a plain hello deserves a welcome, not anime rows: friendly openers instead
        const starters = isGreeting(message) ? greetingStarterRows() : null;
        scheduleSuggestions(msgDiv, animeMentionedInText(botReply), starters);
      });

      try { if (window.ChatCloud) window.ChatCloud.push('assistant', botReply); } catch (e) {}

      saveChatToStorage();
    } else {
      throw new Error('No response from API');
    }
  } catch (error) {
    if (typingDiv) typingDiv.remove();
    const errText = error.message || '';
    let msg;
    if (explainReq) {
      msg = 'দুঃখিত, ব্যাখ্যাটা এখন তৈরি করা যাচ্ছে না। ইন্টারনেট বা AI সার্ভিসে সমস্যা থাকতে পারে — একটু পরে আবার চেষ্টা করো। ⚡';
    } else {
      msg = errText.includes('429')
        ? 'Too many requests right now, Senpai! 🥺 Give me a few seconds and ask me again.'
        : (errText.includes('401')
          ? 'The AI service is currently unavailable. Please try again later! ✨'
          : 'I worked Too Much Today, Try Again After a While! Till then, Enjoy many features from SideBar! ✨');
    }
    addMessage(msg, 'bot');
    console.error('Chat Error:', error);
  }

  isResponding = false;
  chatInput.disabled = false;
  // A message that came from a chip or a suggestion row never grabs focus back — on a phone
  // that yanks the keyboard up by itself. Only a message the visitor actually typed does.
  const fromButton = sentFromButton;
  sentFromButton = false;
  if (!fromButton) chatInput.focus();
}

// Messages still animating — if the tab gets hidden, we finish them instantly
// (browsers throttle timers in background tabs, so a long answer would crawl)
const pendingTypers = new Set();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  pendingTypers.forEach((finish) => { try { finish(); } catch (e) {} });
  pendingTypers.clear();
});

// ===== ADD MESSAGE TO UI - PREMIUM ANIMATION VERSION =====
// The AI writes anime titles (and people's names) as **bold**. Render that as the site's
// yellow, in bold — and never leave raw asterisks on screen. Built as real DOM nodes, so
// nothing the model writes can ever inject HTML.
function richChatText(text) {
  const frag = document.createDocumentFragment();
  const src = String(text == null ? '' : text);
  const re = /\*\*([^*]+)\*\*/g;
  let last = 0;
  let m;
  while ((m = re.exec(src))) {
    if (m.index > last) frag.appendChild(document.createTextNode(src.slice(last, m.index)));
    const strong = document.createElement('strong');
    strong.className = 'msg-strong';
    strong.textContent = m[1];
    makeAnimeLink(strong);          // underlined + click jumps to that anime's card
    frag.appendChild(strong);
    last = m.index + m[0].length;
  }
  if (last < src.length) frag.appendChild(document.createTextNode(src.slice(last).replace(/\*\*/g, '')));
  paintNameInFrag(frag);
  return frag;
}

// Also paint the signed-in visitor's own name in that same yellow, wherever it appears —
// so their name always shows yellow, whether the model wrapped it in ** or not.
function paintNameInFrag(frag) {
  const nm = signedInName();
  if (!nm) return;
  // NB: the capture group matters — without it split() drops the matched name entirely
  const re = new RegExp('\\b(' + String(nm).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\b', 'g');
  Array.from(frag.childNodes).forEach(function (node) {
    if (node.nodeType !== 3) return;          // skip text that is already painted yellow
    const txt = node.nodeValue;
    re.lastIndex = 0;
    if (!re.test(txt)) return;
    re.lastIndex = 0;
    const parts = txt.split(re);
    const repl = document.createDocumentFragment();
    parts.forEach(function (part, i) {
      if (!part) return;
      if (i % 2 === 1) {
        const s = document.createElement('strong');
        s.className = 'msg-strong';
        s.textContent = part;
        repl.appendChild(s);
      } else {
        repl.appendChild(document.createTextNode(part));
      }
    });
    node.parentNode.replaceChild(repl, node);
  });
}

/* ===== anime names in the chat are links back to their card ===== */
// Every card on Home, keyed by its title, so a name in the chat can be matched to a card.
// Rebuilt only when the grid changes shape — the typewriter reprints the text on every chunk.
let _cardIndex = null;
let _cardIndexCount = -1;
let _cardIndexProbe = null;

function normaliseTitle(s) {
  return String(s == null ? '' : s)
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function animeCardIndex() {
  const cards = Array.from(document.querySelectorAll('#grid .card'));
  if (_cardIndex && cards.length === _cardIndexCount && _cardIndexProbe && document.contains(_cardIndexProbe)) {
    return _cardIndex;
  }
  const map = new Map();
  cards.forEach(function (card) {
    const t = card.querySelector('.title');
    const key = normaliseTitle(t ? t.textContent : '');
    if (key && !map.has(key)) map.set(key, card);
  });
  _cardIndex = map;
  _cardIndexCount = cards.length;
  _cardIndexProbe = cards.length ? cards[0] : null;
  return map;
}

// "" (unknown) → null. Exact title first, then the closest prefix match, so
// "Demon Slayer" finds a Demon Slayer card and "Naruto" never steals "Naruto Shippuden".
function cardRank(card) {
  const n = card.querySelector('.number');
  const v = n ? parseInt((n.textContent || '').replace(/\D/g, ''), 10) : NaN;
  return isNaN(v) ? Infinity : v;
}

function findAnimeCard(name) {
  const want = normaliseTitle(name);
  if (!want) return null;
  const map = animeCardIndex();
  if (map.has(want)) return map.get(want);
  // A short name can fit several cards ("Demon Slayer" → series, Mugen Train, …).
  // Take the one Fardin ranks highest, i.e. the one nearest the top of his own list.
  let best = null;
  let bestRank = Infinity;
  map.forEach(function (card, key) {
    if (key.indexOf(want) !== 0 && want.indexOf(key) !== 0) return;
    const rank = cardRank(card);
    if (rank < bestRank) { best = card; bestRank = rank; }
  });
  return best;
}

// Mark a yellow word as a link when it really is one of Fardin's anime.
function makeAnimeLink(el) {
  const card = findAnimeCard(el.textContent);
  if (!card) return;
  const titleEl = card.querySelector('.title');
  const title = (titleEl ? titleEl.textContent : el.textContent).trim();
  el.classList.add('msg-strong-link');
  el.setAttribute('data-anime', title);
  el.setAttribute('title', 'Show ' + title + ' on the page');
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
}

// Underline clicked → close the chat if it covers the screen, open Home, scroll the card in.
function jumpToAnimeCard(title) {
  const card = findAnimeCard(title);
  if (!card) return;
  const chatBoxEl = document.getElementById('chatBox');
  const fullScreenChat = window.matchMedia('(max-width: 768px)').matches;
  if (fullScreenChat && chatBoxEl && chatBoxEl.classList.contains('open')) toggleChat();

  const grid = document.getElementById('grid');
  const leftHome = !grid || grid.style.display === 'none';
  if (leftHome && typeof goHome === 'function') {
    goHome();
    window.scrollTo({ top: 0, behavior: 'auto' });   // cancel goHome's own smooth scroll
  }

  // a search term can be hiding the card
  const search = document.getElementById('searchBox');
  if (search && search.value) {
    search.value = '';
    search.dispatchEvent(new Event('input', { bubbles: true }));
  }
  if (typeof filterCards === 'function') filterCards();

  card.classList.remove('hidden');
  card.style.display = '';
  if (typeof updateBadgeNumbers === 'function') updateBadgeNumbers();

  setTimeout(function () {
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    clearTimeout(card._jumpFlashTimer);        // a second click restarts the pulse cleanly
    card.classList.remove('card-jump-flash');
    void card.offsetWidth;                     // let the pulse replay on a second click
    card.classList.add('card-jump-flash');
    card._jumpFlashTimer = setTimeout(function () { card.classList.remove('card-jump-flash'); }, 2800);
  }, leftHome ? 140 : 30);
}

/* ===== suggestions under the newest reply (the grey ↘ rows) ===== */
function cardTitleOf(card) {
  const t = card && card.querySelector('.title');
  return t ? t.textContent.trim() : '';
}

// Which anime was that reply about? The AI bolds titles, so look inside ** ** first,
// then fall back to any known title written plainly in the text.
function animeMentionedInText(text) {
  const src = String(text == null ? '' : text);
  const bold = src.match(/\*\*[^*]+\*\*/g) || [];
  for (let i = 0; i < bold.length; i++) {
    const card = findAnimeCard(bold[i].replace(/\*\*/g, ''));
    if (card) return cardTitleOf(card);
  }
  const plain = normaliseTitle(src);
  let best = null;
  let bestLen = 0;
  animeCardIndex().forEach(function (card, key) {
    if (key.length > bestLen && plain.indexOf(key) > -1) { best = card; bestLen = key.length; }
  });
  return best ? cardTitleOf(best) : null;
}

function genresOfCard(card) {
  const el = card && card.querySelector('.back-genre');
  if (!el) return [];
  return String(el.textContent).split('·').map(function (s) { return s.trim(); }).filter(Boolean);
}

// Another anime of his in the same genre — used for the "vs" suggestion. Picks the most
// specific genre the anime has (Sports, say — not the huge Action pile).
function siblingAnime(card, anime) {
  const mine = genresOfCard(card);
  if (!mine.length) return null;
  const GEN = window.ANIME_GENRES || {};
  mine.sort(function (a, b) {
    const sa = GEN[a] && GEN[a].nums ? GEN[a].nums.size : Infinity;
    const sb = GEN[b] && GEN[b].nums ? GEN[b].nums.size : Infinity;
    return sa - sb;
  });
  /* Try the most specific genre first, then the next one — every candidate
     still shares at least one real genre with this anime. */
  let best = null;
  for (let gi = 0; gi < mine.length && !best; gi++) {
    const wanted = mine[gi];
    animeCardIndex().forEach(function (c, key) {
      if (best) return;
      if (cardTitleOf(c) === anime) return;
      if (genresOfCard(c).indexOf(wanted) > -1) best = c;
    });
  }
  return best ? cardTitleOf(best) : null;
}

// A first "hi" / "hello" / "assalamu alaikum" is not an anime question, so it gets a
// welcome instead: friendly openers a brand-new visitor can just tap.
const GREETING_RE = /^\s*(?:hi+|hey+|hello+|yo+|sup|hola|salam|assalamu?|as-salamu?|assalamualaikum|good (?:morning|afternoon|evening|night))(?:\s+,?\s*[a-z']+){0,3}\s*[!.,?]*(?:\s+(?:bro|bruh|man|dude|mate|fardin|senpai|buddy|bhai|vai|boss))?\s*[!.,?]*$/i;

function isGreeting(text) {
  return GREETING_RE.test(String(text || '').trim());
}

function greetingStarterRows() {
  return [
    { label: 'Hey Senpai, suggest me a fresh anime', run: function () { quickAction('Hey Senpai, suggest me a fresh anime'); } },
    { label: 'What should I watch tonight?', run: function () { quickAction('What should I watch tonight?'); } },
    { label: "What's the highest rated anime in your list?", run: function () { quickAction("What's the highest rated anime in your list?"); } },
    { label: 'What can you do?', run: function () { quickAction('What can you do?'); } }
  ];
}

// The ↘ rows for one reply. Every one of them is built from Fardin's own data,
// so suggesting them costs no extra AI request.
function suggestRowsFor(anime) {
  if (!anime) return [];
  const card = findAnimeCard(anime);
  const rows = [];
  const sib = siblingAnime(card, anime);
  // a title that already contains "VS" makes a nonsense "X vs Y" row, so skip it there
  if (sib && !/\bvs\.?\b/i.test(anime)) {
    rows.push({
      label: sib + ' vs ' + anime + ' — which is better?',
      run: function () { quickAction(sib + ' vs ' + anime + ' — which is better?'); }
    });
  }
  rows.push({
    label: 'How many episodes and seasons does ' + anime + ' have?',
    run: function () { quickAction('How many episodes and seasons does ' + anime + ' have?'); }
  });
  rows.push({
    label: 'What should I watch after ' + anime + '?',
    run: function () { quickAction('What should I watch after ' + anime + '?'); }
  });
  return rows;
}

// Draw them under this reply — only the newest answer keeps its suggestions. They slide
// in one by one, 3s after the answer ended, and the chat scrolls so they can be seen.
let _suggestsToken = 0;
const SUGGEST_DELAY_MS = 600;

function scheduleSuggestions(msgDiv, anime, starters, opts) {
  if (!msgDiv) return;
  const delay = (opts && typeof opts.delay === 'number') ? opts.delay : SUGGEST_DELAY_MS;
  setTimeout(function () {
    // a newer answer may have arrived in the meantime — only the newest keeps them
    const bots = chatMessages.querySelectorAll('.msg.bot');
    if (!bots.length || bots[bots.length - 1] !== msgDiv) return;
    renderSuggestions(msgDiv, anime, starters, opts);
  }, delay);
}

// The rows the visitor just tapped through — never offered again by the answer that follows.
let lastSuggestSet = [];

function makeSuggestRow(r) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'msg-suggest';
  const arrow = document.createElement('span');
  arrow.className = 'sg-arrow';
  arrow.textContent = r.arrow || '↘';
  const txt = document.createElement('span');
  txt.className = 'sg-text';
  txt.textContent = r.label;
  b.appendChild(arrow);
  b.appendChild(txt);
  b.addEventListener('click', function () {
    // The block has done its job. Clear it straight away, so the answer that follows never
    // sits under the old suggestions — and remember every row it held, so none of them come
    // straight back with the new answer.
    const box = b.closest ? b.closest('.msg-suggests') : null;
    if (box) {
      // every row this answer offered — including the ones still behind "See more..."
      lastSuggestSet = box._allLabels ? box._allLabels.slice() : Array.prototype.map.call(box.querySelectorAll('.msg-suggest'), function (el) {
        return String(el.textContent || '').replace(/^\s*[↘↗]\s*/, '').trim();
      });
      box.remove();
    } else {
      lastSuggestSet = [r.label];
    }
    r.run();
  });
  return b;
}

function scrollChatToSuggestions() {
  try {
    chatMessages.scrollTo({ top: chatMessages.scrollHeight, behavior: 'smooth' });
  } catch (e) {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
}

// One visible row, the rest behind a green "See more..." that unveils them one by one.
// opts.expand = true shows every row straight away (used by episode explanations,
// which have exactly three ↗ follow-ups the visitor should see immediately).
function renderSuggestions(msgDiv, anime, starters, opts) {
  if (!msgDiv || !msgDiv.parentNode) return;
  const myToken = ++_suggestsToken;
  chatMessages.querySelectorAll('.msg-suggests').forEach(function (el) { el.remove(); });
  let rows = (starters && starters.length) ? starters.slice() : suggestRowsFor(anime);
  // one-shot: never repeat a row from the block the visitor just tapped through.
  // Episode explanations are the exception: their three ↗ rows are a fixed menu
  // and must all come back after every episode.
  const used = lastSuggestSet;
  lastSuggestSet = [];
  const expand = !!(opts && opts.expand);
  if (used.length && !expand) rows = rows.filter(function (r) { return used.indexOf(r.label) === -1; });
  if (!rows.length) return;
  const box = document.createElement('div');
  box.className = 'msg-suggests';
  box._allLabels = rows.map(function (r) { return r.label; });
  box.appendChild(makeSuggestRow(rows[0]));
  if (rows.length > 1 && !expand) {
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'msg-suggest-more';
    more.textContent = 'See more...';
    more.addEventListener('click', function () {
      if (myToken !== _suggestsToken) return;      // a newer answer took over
      rows.slice(1).forEach(function (r) { box.insertBefore(makeSuggestRow(r), more); });
      more.remove();
      scrollChatToSuggestions();
    });
    box.appendChild(more);
  } else if (expand) {
    rows.slice(1).forEach(function (r) { box.appendChild(makeSuggestRow(r)); });
  }
  if (myToken !== _suggestsToken) return;
  msgDiv.parentNode.insertBefore(box, msgDiv.nextSibling);
  // bring them into view as they arrive (the rows hold their space, so this is final)
  scrollChatToSuggestions();
}



function addMessage(text, type, shouldSave = true, onTyped = null) {
  const msgDiv = document.createElement('div');
  msgDiv.className = `msg ${type}`;
  msgDiv.dataset.raw = text; // full text, used by copy/share

  // USER MESSAGE → instant
  if (type === 'user') {
    msgDiv.appendChild(createMsgAvatar('user'));
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    const userSpan = document.createElement('span');
    userSpan.textContent = text;
    bubble.appendChild(userSpan);
    msgDiv.appendChild(bubble);
    addMessageActions(msgDiv);
  }

  // BOT MESSAGE → animated typing effect
  else if (type === 'bot') {

    msgDiv.appendChild(createMsgAvatar('ai'));
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    // Create span for animated text
    const textSpan = document.createElement('span');
    bubble.appendChild(textSpan);
    msgDiv.appendChild(bubble);

    // Copy/share are available right away — they always use the full text (dataset.raw)
    addMessageActions(msgDiv);

    let index = 0;
    let timer = null;
    let done = false;

    function finish() {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      msgDiv.classList.remove('typing-live');    // the blinking caret has done its job
      textSpan.replaceChildren(richChatText(text));
      pendingTypers.delete(finish);
      chatMessages.scrollTop = chatMessages.scrollHeight;
      if (typeof onTyped === 'function') onTyped(msgDiv);   // e.g. draw the ↘ suggestions
    }

    // Reveal it quickly — the old 2.8s crawl made a long answer feel stuck. The whole
    // reveal is now capped at ~650ms, no matter how long the reply is.
    const duration = Math.min(650, Math.max(140, text.length * 2.5));
    const STEP = 16;                                   // ms between chunks
    const steps = Math.max(5, Math.round(duration / STEP));
    const CHUNK = Math.max(1, Math.ceil(text.length / steps));

    // never flash a half-written ** while the bold markers are still being typed out
    function preview(src) {
      return richChatText(String(src).replace(/\*{1,2}$/, ''));
    }

    function typeChunk() {
      if (done) return;
      index = Math.min(index + CHUNK, text.length);
      textSpan.replaceChildren(index >= text.length ? richChatText(text) : preview(text.slice(0, index)));

      // Auto scroll while typing
      chatMessages.scrollTop = chatMessages.scrollHeight;

      if (index < text.length) timer = setTimeout(typeChunk, STEP);
      else finish();
    }

    if (!text.length) {
      finish();
    } else if (document.hidden) {
      finish(); // created while this tab is in the background — no point animating
    } else {
      pendingTypers.add(finish); // reveal the full answer at once if the tab gets hidden
      msgDiv.classList.add('typing-live');          // shows the blinking caret
      timer = setTimeout(typeChunk, 24);
    }
  }

  // TYPING INDICATOR
  else if (type.includes('typing')) {
    msgDiv.innerHTML = `
      <div class="msg-bubble">
        <div class="typing-animation">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <div class="typing-label" style="display:none"></div>
      </div>
    `;
  }

  msgDiv.dataset.role = type === 'user' ? 'user' : 'assistant';

  // Smooth appearance
  msgDiv.style.opacity = '0';
  msgDiv.style.transform = 'translateY(10px)';

  chatMessages.appendChild(msgDiv);

  setTimeout(() => {
    msgDiv.style.transition = 'all 0.3s ease';
    msgDiv.style.opacity = '1';
    msgDiv.style.transform = 'translateY(0)';
  }, 10);

  chatMessages.scrollTop = chatMessages.scrollHeight;

  // Save
  if (shouldSave && (type === 'user' || type === 'bot')) {
    saveChatToStorage();
  }

  return msgDiv;
}

/* ══════════════════════════════════════
   🖼️ MESSAGE AVATARS (Senpai + user)
   Value = 'preset:<id>' or 'img:<path>' — published from the admin panel.
   Keep this line on ONE line, the admin picker rewrites it by regex.
══════════════════════════════════════ */

let CHAT_AVATARS = { ai: 'img:https://s4.anilist.co/file/anilistcdn/character/large/b5187-y1OEdRu9sPN2.png', user: 'img:https://s4.anilist.co/file/anilistcdn/character/large/b123285-tKijiuQErDS0.png' };

// Ready-made avatars (drawn as SVG so they stay crisp at any size)
const AVATAR_PRESETS = {
  sharingan: {
    label: 'Sharingan',
    bg: 'radial-gradient(circle at 32% 28%, #ff8fb8, #ff2d55 75%)',
    border: 'rgba(255,214,232,0.75)',
    glow: '0 0 10px rgba(255,45,85,0.45)',
    svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#8b0000" stroke="#ff2200" stroke-width="3"></circle><circle cx="50" cy="50" r="15" fill="#1a0000"></circle><circle cx="50" cy="28" r="7" fill="#1a0000"></circle><circle cx="69" cy="61" r="7" fill="#1a0000"></circle><circle cx="31" cy="61" r="7" fill="#1a0000"></circle><circle cx="50" cy="50" r="6" fill="#ff2200"></circle></svg>'
  },
  rinnegan: {
    label: 'Rinnegan',
    bg: 'radial-gradient(circle at 32% 28%, #c4b5fd, #5b21b6 78%)',
    border: 'rgba(221,214,254,0.8)',
    glow: '0 0 10px rgba(124,58,237,0.5)',
    svg: '<svg viewBox="0 0 100 100" fill="none" stroke="#ede9fe" stroke-width="6"><circle cx="50" cy="50" r="40"></circle><circle cx="50" cy="50" r="24"></circle><circle cx="50" cy="50" r="9" fill="#ede9fe" stroke="none"></circle></svg>'
  },
  kitsune: {
    label: 'Kitsune',
    bg: 'radial-gradient(circle at 32% 28%, #fdba74, #ea580c 78%)',
    border: 'rgba(254,215,170,0.85)',
    glow: '0 0 10px rgba(249,115,22,0.45)',
    svg: '<svg viewBox="0 0 24 24"><path d="M4 3 L8.2 6.2 L15.8 6.2 L20 3 L19.5 10.2 C19.5 15.4 16.1 19.5 12 19.5 C7.9 19.5 4.5 15.4 4.5 10.2 Z" fill="#fff7ed"></path><circle cx="9.2" cy="11.2" r="1.3" fill="#7c2d12"></circle><circle cx="14.8" cy="11.2" r="1.3" fill="#7c2d12"></circle><path d="M12 14.4l-1.4 1.5h2.8z" fill="#7c2d12"></path></svg>'
  },
  neko: {
    label: 'Neko',
    bg: 'radial-gradient(circle at 32% 28%, #fbcfe8, #db2777 80%)',
    border: 'rgba(251,207,232,0.85)',
    glow: '0 0 10px rgba(219,39,119,0.45)',
    svg: '<svg viewBox="0 0 24 24"><path d="M5.2 7.2 L4.4 2.6 L8.7 4.7 Z" fill="#fff0f6"></path><path d="M18.8 7.2 L19.6 2.6 L15.3 4.7 Z" fill="#fff0f6"></path><circle cx="12" cy="12.6" r="7.6" fill="#fff0f6"></circle><circle cx="9.3" cy="11.6" r="1.2" fill="#831843"></circle><circle cx="14.7" cy="11.6" r="1.2" fill="#831843"></circle><path d="M12 14.6l-1.2 1.3h2.4z" fill="#831843"></path></svg>'
  },
  sakura: {
    label: 'Sakura',
    bg: 'radial-gradient(circle at 32% 28%, #ffe9f4, #ff8fb8 80%)',
    border: 'rgba(255,143,184,0.95)',
    glow: '0 0 10px rgba(255,95,158,0.5)',
    svg: '<svg viewBox="0 0 24 24"><g transform="translate(12 12)" fill="#be185d"><ellipse cx="0" cy="-5" rx="3.1" ry="5"></ellipse><ellipse cx="0" cy="-5" rx="3.1" ry="5" transform="rotate(72)"></ellipse><ellipse cx="0" cy="-5" rx="3.1" ry="5" transform="rotate(144)"></ellipse><ellipse cx="0" cy="-5" rx="3.1" ry="5" transform="rotate(216)"></ellipse><ellipse cx="0" cy="-5" rx="3.1" ry="5" transform="rotate(288)"></ellipse></g><circle cx="12" cy="12" r="1.9" fill="#ffe4ef"></circle></svg>'
  },
  samurai: {
    label: 'Samurai',
    bg: 'radial-gradient(circle at 32% 28%, #60a5fa, #1e3a8a 80%)',
    border: 'rgba(191,219,254,0.85)',
    glow: '0 0 10px rgba(37,99,235,0.5)',
    svg: '<svg viewBox="0 0 24 24"><path d="M12 2.6c-5 0-8.6 3.7-8.6 8.6 0 1.9 0.5 3.4 1.3 4.6h14.6c0.8-1.2 1.3-2.7 1.3-4.6 0-4.9-3.6-8.6-8.6-8.6z" fill="#f8faff"></path><path d="M12 2.6c-1.3 0-2.5 0.2-3.6 0.7L12 9.4l3.6-6.1c-1.1-0.5-2.3-0.7-3.6-0.7z" fill="#a5b4fc"></path><path d="M4.7 15.8h14.6l-1.9 4.2a1 1 0 0 1-0.9 0.6H7.5a1 1 0 0 1-0.9-0.6z" fill="#4f46e5"></path><rect x="10.7" y="15.8" width="2.6" height="4.8" rx="0.7" fill="#eef2ff"></rect></svg>'
  },
  ramen: {
    label: 'Ramen',
    bg: 'radial-gradient(circle at 32% 28%, #fde68a, #d97706 80%)',
    border: 'rgba(253,230,138,0.85)',
    glow: '0 0 10px rgba(217,119,6,0.45)',
    svg: '<svg viewBox="0 0 24 24"><path d="M3 11.2h18c0 5.1-4 8.8-9 8.8s-9-3.7-9-8.8z" fill="#fde68a"></path><path d="M4.6 12.6h14.8c-0.4 3.6-3.5 6-7.4 6s-7-2.4-7.4-6z" fill="#7c2d12"></path><path d="M8.2 9c1-1.3 1-2.4 0-3.7M12 8.4c1.2-1.5 1.2-2.9 0-4.4M15.8 9c1-1.3 1-2.4 0-3.7" stroke="#fff7ed" stroke-width="1.4" fill="none" stroke-linecap="round"></path></svg>'
  },
  chibi: {
    label: 'Chibi',
    bg: 'radial-gradient(circle at 32% 28%, #fbcfe8, #be185d 82%)',
    border: 'rgba(252,231,243,0.85)',
    glow: '0 0 10px rgba(190,24,93,0.45)',
    svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.6" fill="#9d174d"></circle><circle cx="12" cy="13.8" r="6.6" fill="#ffe9f2"></circle><path d="M5 11.5C5.6 8.6 8.4 6.9 12 6.9s6.4 1.7 7 4.6c-1.2 1.2-2.4 1.4-3.4 0.6-0.9-0.7-1.2-1.6-2.1-2.2-1.1 0.7-1.6 1.6-2.6 2.2-1 0.6-2.2 0.4-3.5-0.6z" fill="#7f1d4d"></path><circle cx="9.5" cy="14.6" r="1.2" fill="#4a044e"></circle><circle cx="14.5" cy="14.6" r="1.2" fill="#4a044e"></circle><path d="M10.9 17.2c0.8 0.7 1.4 0.7 2.2 0" stroke="#4a044e" stroke-width="1" fill="none" stroke-linecap="round"></path></svg>'
  },
  person: {
    label: 'You',
    bg: 'radial-gradient(circle at 32% 28%, #a78bfa, #6d28d9 80%)',
    border: 'rgba(196,181,253,0.7)',
    glow: '0 0 10px rgba(139,92,246,0.4)',
    svg: '<svg viewBox="0 0 24 24" fill="#f3e8ff"><circle cx="12" cy="8" r="4.2"></circle><path d="M3.8 21a8.2 8.2 0 0 1 16.4 0z"></path></svg>'
  }
};

/* A big anime-themed extension pack. Emoji-based SVG keeps every avatar
   crisp and small while giving the picker a lot more personality. */
(function addAnimeAvatarPack() {
  function mk(label, emoji, c1, c2, border) {
    return {
      label: label,
      bg: 'radial-gradient(circle at 32% 28%, ' + c1 + ', ' + c2 + ' 80%)',
      border: border || 'rgba(255,255,255,0.6)',
      glow: '0 0 10px ' + c2,
      svg: '<svg viewBox="0 0 100 100"><text x="50" y="70" text-anchor="middle" font-size="58">' + emoji + '</text></svg>'
    };
  }
  var pack = [
    ['luffy', 'Luffy', '\uD83C\uDF3F', '#ffd9a0', '#e2562c', 'rgba(255,217,160,.8)'],
    ['zoro', 'Zoro', '\u2694\uFE0F', '#bbf7d0', '#15803d', 'rgba(187,247,208,.8)'],
    ['nami', 'Nami', '\uD83C\uDF0A', '#a5f3fc', '#0369a1', 'rgba(165,243,252,.8)'],
    ['sanji', 'Sanji', '\uD83C\uDF44', '#fde68a', '#b45309', 'rgba(253,230,138,.8)'],
    ['goku', 'Goku', '\uD83D\uDC28', '#fde68a', '#ea580c', 'rgba(253,230,138,.8)'],
    ['vegeta', 'Vegeta', '\uD83D\uDE08', '#c4b5fd', '#6d28d9', 'rgba(196,181,253,.8)'],
    ['narutoPack', 'Naruto', '\uD83E\uDD8A', '#fdba74', '#c2410c', 'rgba(253,186,116,.8)'],
    ['sasuke', 'Sasuke', '\uD83D\uDDE1\uFE0F', '#c7d2fe', '#4338ca', 'rgba(199,210,254,.8)'],
    ['sakuraPack', 'Sakura', '\uD83C\uDF38', '#fbcfe8', '#db2777', 'rgba(251,207,232,.8)'],
    ['kakashi', 'Kakashi', '\uD83E\uDD8D', '#a5b4fc', '#4338ca', 'rgba(165,180,252,.8)'],
    ['itachi', 'Itachi', '\uD83D\uDC41\uFE0F', '#fecaca', '#b91c1c', 'rgba(254,202,202,.8)'],
    ['gojo', 'Gojo', '\uD83D\uDC40', '#a5f3fc', '#0284c7', 'rgba(165,243,252,.85)'],
    ['megumi', 'Megumi', '\uD83D\uDC3A', '#a7f3d0', '#065f46', 'rgba(167,243,208,.8)'],
    ['yuji', 'Yuji', '\uD83D\uDE0A', '#fecdd3', '#e11d48', 'rgba(254,205,211,.8)'],
    ['tanjiro', 'Tanjiro', '\uD83D\uDDE1\uFE0F', '#fecaca', '#dc2626', 'rgba(254,202,202,.8)'],
    ['nezuko', 'Nezuko', '\uD83C\uDF33', '#fbcfe8', '#be185d', 'rgba(251,207,232,.8)'],
    ['zenitsu', 'Zenitsu', '\u26A1', '#fef08a', '#ca8a04', 'rgba(254,240,138,.8)'],
    ['inosuke', 'Inosuke', '\uD83D\uDC3E', '#fed7aa', '#9a3412', 'rgba(254,215,170,.8)'],
    ['levi', 'Levi', '\uD83E\uDDF9', '#d9f99d', '#3f6212', 'rgba(217,249,157,.8)'],
    ['eren', 'Eren', '\uD83D\uDC3A', '#d6d3d1', '#44403c', 'rgba(214,211,209,.8)'],
    ['mikasa', 'Mikasa', '\uD83E\uDDE0', '#fecdd3', '#9f1239', 'rgba(254,205,211,.8)'],
    ['deku', 'Deku', '\uD83D\uDCA5', '#a7f3d0', '#047857', 'rgba(167,243,208,.8)'],
    ['bakugo', 'Bakugo', '\uD83D\uDCA5', '#fde68a', '#b45309', 'rgba(253,230,138,.8)'],
    ['shigaraki', 'Shigaraki', '\uD83D\uDC3C', '#e9d5ff', '#7e22ce', 'rgba(233,213,255,.8)'],
    ['sung', 'Sung Jinwoo', '\uD83D\uDDE0\uFE0F', '#bfdbfe', '#1e3a8a', 'rgba(191,219,254,.8)'],
    ['denji', 'Denji', '\uD83D\uDC29', '#fed7aa', '#9a3412', 'rgba(254,215,170,.8)'],
    ['makima', 'Makima', '\uD83D\uDC40', '#fecaca', '#991b1b', 'rgba(254,202,202,.8)'],
    ['yor', 'Yor', '\uD83D\uDD2A', '#fbcfe8', '#9d174d', 'rgba(251,207,232,.8)'],
    ['anya', 'Anya', '\uD83D\uDE0B', '#fde68a', '#d97706', 'rgba(253,230,138,.8)'],
    ['loid', 'Loid', '\uD83D\uDDA5\uFE0F', '#bfdbfe', '#1d4ed8', 'rgba(191,219,254,.8)'],
    ['light', 'Light', '\uD83D\uDCDD', '#d9f99d', '#3f6212', 'rgba(217,249,157,.8)'],
    ['ryuk', 'Ryuk', '\uD83D\uDC79', '#e5e7eb', '#4b5563', 'rgba(229,231,235,.8)'],
    ['edward', 'Edward', '\u2697\uFE0F', '#fcd34d', '#92400e', 'rgba(252,211,77,.8)'],
    ['alphonse', 'Alphonse', '\uD83E\uDD16', '#fcd34d', '#b45309', 'rgba(252,211,77,.8)'],
    ['subaru', 'Subaru', '\uD83D\uDD04', '#c4b5fd', '#5b21b6', 'rgba(196,181,253,.8)'],
    ['emilia', 'Emilia', '\u2744\uFE0F', '#e0f2fe', '#0369a1', 'rgba(224,242,254,.8)'],
    ['rem', 'Rem', '\uD83D\uDC49', '#bfdbfe', '#1e40af', 'rgba(191,219,254,.8)'],
    ['asuna', 'Asuna', '\u2694\uFE0F', '#fecdd3', '#be123c', 'rgba(254,205,211,.8)'],
    ['kirito', 'Kirito', '\uD83D\uDDE1\uFE0F', '#c7d2fe', '#312e81', 'rgba(199,210,254,.8)'],
    ['hiruhiko', 'Chihiro', '\uD83D\uDD25', '#fed7aa', '#c2410c', 'rgba(254,215,170,.8)'],
    ['denki', 'Denki', '\u26A1', '#fef08a', '#a16207', 'rgba(254,240,138,.8)']
  ];
  pack.forEach(function (p) { AVATAR_PRESETS[p[0]] = mk(p[1], p[2], p[3], p[4], p[5]); });
})();

// The visitor's own choices (chat ⚙️ sheet) win per side; '' = use the site default for that side
const MY_AVATAR_KEYS = { user: 'fardin_chat_my_avatar', ai: 'fardin_chat_my_avatar_ai' };
let MY_AVATAR = { user: '', ai: '' };
let CS_SIDE = 'user';   // which avatar the ⚙️ sheet is editing ('user' | 'ai')

// preset:<id> · an uploaded picture (data URL) · an anime character (AniList URL)
function validAvatarValue(v) {
  return /^(preset:[a-z0-9-]+|img:(data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+|https?:\/\/[^\s'"]+))$/.test(v || '');
}

function loadMyAvatar() {
  ['user', 'ai'].forEach(function(side) {
    var v = '';
    try { v = localStorage.getItem(MY_AVATAR_KEYS[side]) || ''; } catch (e) { v = ''; }
    MY_AVATAR[side] = validAvatarValue(v) ? v : '';
  });
}

function saveMyAvatar(side, value) {
  side = side === 'ai' ? 'ai' : 'user';
  var prev = MY_AVATAR[side];
  MY_AVATAR[side] = value || '';
  try {
    if (MY_AVATAR[side]) localStorage.setItem(MY_AVATAR_KEYS[side], MY_AVATAR[side]);
    else localStorage.removeItem(MY_AVATAR_KEYS[side]);
    return true;
  } catch (e) {
    // localStorage full (a very big picture) — put the previous one back
    MY_AVATAR[side] = prev;
    try {
      if (prev) localStorage.setItem(MY_AVATAR_KEYS[side], prev);
      else localStorage.removeItem(MY_AVATAR_KEYS[side]);
    } catch (e2) {}
    return false;
  }
}

function avatarValue(side) {
  side = side === 'ai' ? 'ai' : 'user';
  if (MY_AVATAR[side]) return MY_AVATAR[side];
  // signed in with Google? that photo is the starting avatar until they pick their own
  if (side === 'user') { var g = googleAvatarValue(); if (g) return g; }
  var v = CHAT_AVATARS ? CHAT_AVATARS[side] : '';
  return typeof v === 'string' ? v : '';
}

// What the site publishes for everyone (ignores this browser's own pick) — used by the admin panel
function publishedAvatar(side) {
  var v = CHAT_AVATARS ? CHAT_AVATARS[side] : '';
  return typeof v === 'string' ? v : '';
}

// 'preset:neko' → that preset · 'img:avatars/ai-avatar.webp?v=1' → your own picture
function avatarSpec(side) {
  var v = avatarValue(side);
  var img = /^img:(.+)$/.exec(v);
  if (img) return { kind: 'img', src: img[1] };
  var pre = /^preset:([a-z0-9-]+)$/.exec(v);
  if (pre && AVATAR_PRESETS[pre[1]]) return { kind: 'preset', id: pre[1] };
  return { kind: 'preset', id: side === 'user' ? 'person' : 'sharingan' };
}

// Human label for whatever value is set ('Neko', 'uploaded picture', 'anime character')
function avatarValueLabel(value) {
  if (value && value === googleAvatarValue()) return 'Google photo';
  var img = /^img:(.+)$/.exec(value || '');
  if (img) return /^https?:/i.test(img[1]) ? 'anime character' : 'uploaded picture';
  var pre = /^preset:([a-z0-9-]+)$/.exec(value || '');
  if (pre && AVATAR_PRESETS[pre[1]]) return AVATAR_PRESETS[pre[1]].label;
  return 'default';
}

// If a picture/anime character can't be loaded (offline, dead link), show the preset instead
function paintAvatarFallback(el, side) {
  var p = AVATAR_PRESETS[side === 'user' ? 'person' : 'sharingan'];
  el.style.background = p.bg;
  el.style.borderColor = p.border;
  el.style.boxShadow = p.glow;
  el.innerHTML = p.svg;
}

function paintAvatar(el, type) {
  var side = type === 'user' ? 'user' : 'ai';
  el.className = 'msg-avatar msg-avatar-' + side;
  el.setAttribute('aria-hidden', 'true');
  var spec = avatarSpec(side);
  if (spec.kind === 'img') {
    el.style.background = 'rgba(255,255,255,0.08)';
    el.style.borderColor = 'rgba(255,255,255,0.35)';
    el.style.boxShadow = 'none';
    el.innerHTML = '';
    var im = document.createElement('img');
    im.className = 'msg-avatar-img';
    im.alt = '';
    im.onerror = function() { paintAvatarFallback(el, side); };
    im.src = spec.src;
    el.appendChild(im);
    return;
  }
  var p = AVATAR_PRESETS[spec.id];
  el.style.background = p.bg;
  el.style.borderColor = p.border;
  el.style.boxShadow = p.glow;
  el.innerHTML = p.svg;
}

function createMsgAvatar(type) {
  var avatar = document.createElement('div');
  paintAvatar(avatar, type);
  return avatar;
}

// Repaint every avatar already on screen (welcome line + restored history)
function repaintAllAvatars() {
  document.querySelectorAll('#chatMessages .msg').forEach(function(m) {
    var av = m.querySelector('.msg-avatar');
    if (av) paintAvatar(av, m.classList.contains('user') ? 'user' : 'ai');
  });
}

// Pages a "3 avatars at a time" strip; falls back to an instant jump when the
// browser throttles smooth scrolling (e.g. in a background tab).
function pageAvatarStrip(strip, dir) {
  if (!strip) return;
  var max = strip.scrollWidth - strip.clientWidth;
  var from = strip.scrollLeft;
  var target = Math.max(0, Math.min(max, from + dir * strip.clientWidth));
  if (Math.abs(target - from) < 2) return;
  strip.scrollTo({ left: target, behavior: 'smooth' });
  window.setTimeout(function() {
    if (Math.abs(strip.scrollLeft - from) < 2) strip.scrollLeft = target;
  }, 380);
}

/* ══════════════════════════════════════
   🎴 ANIME CHARACTER AVATARS (live from AniList)
   Shared by the chat ⚙️ sheet (own avatar) and the admin picker (published).
   Character art © its respective owners — displayed from the AniList database.
══════════════════════════════════════ */

const ANILIST_API = 'https://graphql.anilist.co';
const CHAR_PER_PAGE = 30;
let CHAR_STATE = { query: '', page: 1, hasNext: true, list: [], busy: false, error: '' };

// top-30 most popular characters, or a name search — 30 per call
async function fetchCharacters(query, page) {
  var body = {
    query: 'query($p:Int,$q:String){Page(page:$p,perPage:' + CHAR_PER_PAGE + '){pageInfo{hasNextPage}' +
           ' characters(search:$q, sort:FAVOURITES_DESC){id name{full} image{medium large}}}}',
    variables: { p: page, q: query || null }
  };
  var res = await fetch(ANILIST_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error('AniList ' + res.status);
  var j = await res.json();
  if (j.errors && j.errors.length) throw new Error('AniList rejected the search');
  var pg = j.data && j.data.Page;
  if (!pg) throw new Error('AniList returned nothing');
  return { list: pg.characters || [], hasNext: !!(pg.pageInfo && pg.pageInfo.hasNextPage) };
}

/* ── Secondary avatar character sources (beside the untouched AniList fetcher) ──
   Both return the same { list: [{ id, name:{ full }, image:{ medium, large } }], hasNext }
   shape, so the existing galleries and click handlers work without changing AniList. */
var CHAR_SOURCE = 'anilist';

function syncCharSourceButtons(source) {
  source = source || 'anilist';
  document.querySelectorAll('.av-source-btn[data-char-source]').forEach(function (b) {
    var on = b.getAttribute('data-char-source') === source;
    b.classList.toggle('on', on);
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

// Jikan/MAL avatar fetcher removed — only AniList and Kitsu remain active
// window.fetchJikanCharacters = async function(query, page, perPage) { ... };

window.fetchKitsuCharacters = async function(query, page, perPage) {
  page = Math.max(1, parseInt(page, 10) || 1);
  var limit = Math.min(20, Math.max(1, parseInt(perPage, 10) || 18));
  var offset = (page - 1) * limit;
  var q = String(query == null ? '' : query).trim();
  var url = 'https://kitsu.io/api/edge/characters?page[limit]=' + limit + '&page[offset]=' + offset;
  if (q) url += '&filter[name]=' + encodeURIComponent(q);
  var res;
  try {
    res = await fetch(url, { headers: { 'Accept': 'application/vnd.api+json, application/json' } });
  } catch (e) {
    throw new Error('Kitsu is unavailable here (blocked/CORS/network)');
  }
  if (res.status === 429) throw new Error('Kitsu rate limit — wait a moment or use AniList/MyAnimeList');
  if (!res.ok) throw new Error('Kitsu error ' + res.status);
  var j;
  try { j = await res.json(); } catch (e2) { throw new Error('Kitsu returned an unreadable response'); }
  var data = Array.isArray(j && j.data) ? j.data : [];
  var list = data.map(function(c) {
    var at = (c && c.attributes) || {};
    var im = at.image || {};
    var medium = im.medium || im.large || im.original || im.small || '';
    var large = im.large || im.original || im.medium || medium;
    return {
      id: 'kitsu-' + String((c && c.id) || Math.random().toString(36).slice(2)),
      source: 'kitsu',
      name: { full: String(at.canonicalName || at.name || 'Character') },
      image: { medium: medium, large: large }
    };
  }).filter(function(c) { return c.image.medium || c.image.large; });
  var nextLink = j && j.links && j.links.next;
  return { list: list, hasNext: !!nextLink };
};

async function loadAlternateCharacters(source, inputId, retry) {
  var el = inputId ? document.getElementById(inputId) : null;
  var q = el ? String(el.value || '').trim() : String(CHAR_STATE.query || '').trim();
  CHAR_SOURCE = source;
  syncCharSourceButtons(source);
  if (CHAR_STATE.busy) {
    retry = retry || 0;
    if (retry < 30) {
      setTimeout(function() {
        if (CHAR_SOURCE === source) loadAlternateCharacters(source, inputId, retry + 1);
      }, 280);
    }
    return;
  }
  var fetcher = source === 'kitsu' ? window.fetchKitsuCharacters : null;
  CHAR_STATE.query = q;
  CHAR_STATE.page = 1;
  CHAR_STATE.hasNext = false;
  CHAR_STATE.list = [];
  CHAR_STATE.busy = true;
  CHAR_STATE.error = '';
  renderCharGrids();
  if (typeof fetcher !== 'function') {
    CHAR_STATE.busy = false;
    CHAR_STATE.error = 'This avatar source is unavailable right now — try AniList or Kitsu.';
    renderCharGrids();
    return;
  }
  try {
    var r = await fetcher(q, 1, 24);
    if (CHAR_SOURCE !== source) return;
    CHAR_STATE.list = (r && r.list) || [];
    CHAR_STATE.hasNext = !!(r && r.hasNext);
    CHAR_STATE.error = CHAR_STATE.list.length ? '' : 'No characters found — try another name or source.';
  } catch (e) {
    if (CHAR_SOURCE !== source) return;
    CHAR_STATE.error = ((e && e.message) || 'Source unavailable') + ' — try AniList or another source.';
  }
  if (CHAR_SOURCE === source) {
    CHAR_STATE.busy = false;
    renderCharGrids();
  }
}

async function loadMoreAlternateCharacters() {
  var source = CHAR_SOURCE;
  if (source === 'anilist' || CHAR_STATE.busy || !CHAR_STATE.hasNext) return;
  var fetcher = source === 'kitsu' ? window.fetchKitsuCharacters : null;
  if (typeof fetcher !== 'function') return;
  var nextPage = (CHAR_STATE.page || 1) + 1;
  CHAR_STATE.busy = true;
  CHAR_STATE.error = '';
  renderCharGrids();
  try {
    var r = await fetcher(CHAR_STATE.query, nextPage, 24);
    if (CHAR_SOURCE !== source) return;
    CHAR_STATE.page = nextPage;
    CHAR_STATE.list = CHAR_STATE.list.concat((r && r.list) || []);
    CHAR_STATE.hasNext = !!(r && r.hasNext);
  } catch (e) {
    if (CHAR_SOURCE !== source) return;
    CHAR_STATE.error = ((e && e.message) || 'Could not load more') + ' — try another source.';
  }
  if (CHAR_SOURCE === source) {
    CHAR_STATE.busy = false;
    renderCharGrids();
  }
}

function searchCharacterSource(source, inputId) {
  source = source || 'anilist';
  if (source === 'anilist') {
    if (CHAR_SOURCE !== 'anilist') CHAR_STATE.busy = false;
    CHAR_SOURCE = 'anilist';
    syncCharSourceButtons('anilist');
    return searchCharacters(inputId);
  }
  CHAR_SOURCE = source;
  syncCharSourceButtons(source);
  return loadAlternateCharacters(source, inputId, 0);
}

function retryCharSource() {
  if (CHAR_SOURCE !== 'anilist') return loadAlternateCharacters(CHAR_SOURCE, null, 0);
  return loadCharacters(true);
}

async function loadCharacters(replace) {
  if (CHAR_STATE.busy) return;
  CHAR_STATE.busy = true;
  CHAR_STATE.error = '';
  renderCharGrids();                                     // shows the loading note
  var wanted = CHAR_STATE.page;
  try {
    var r = await fetchCharacters(CHAR_STATE.query, wanted);
    CHAR_STATE.list = replace ? r.list : CHAR_STATE.list.concat(r.list);
    CHAR_STATE.hasNext = r.hasNext;
  } catch (e) {
    CHAR_STATE.error = (e && e.message) || 'connection failed';
    if (!replace) CHAR_STATE.page -= 1;
  } finally {
    CHAR_STATE.busy = false;
    renderCharGrids();
  }
}

async function searchCharacters(inputId) {
  if (CHAR_SOURCE !== 'anilist') return loadAlternateCharacters(CHAR_SOURCE, inputId, 0);
  var el = inputId ? document.getElementById(inputId) : null;
  CHAR_STATE.query = el ? (el.value || '').trim() : '';
  CHAR_STATE.page = 1;
  await loadCharacters(true);
}

async function resetCharSearch(inputId) {
  if (CHAR_SOURCE !== 'anilist') { CHAR_STATE.busy = false; CHAR_SOURCE = 'anilist'; syncCharSourceButtons('anilist'); }
  var el = inputId ? document.getElementById(inputId) : null;
  if (el) el.value = '';
  CHAR_STATE.query = '';
  CHAR_STATE.page = 1;
  await loadCharacters(true);
}

async function loadMoreCharacters() {
  if (CHAR_SOURCE !== 'anilist') { await loadMoreAlternateCharacters(); return; }
  if (!CHAR_STATE.hasNext) return;
  CHAR_STATE.page += 1;
  await loadCharacters(false);
}

// loads the gallery the first time the admin panel's collapsed section is opened
function charSectionToggled(el) {
  if (el && el.open && !CHAR_STATE.list.length && !CHAR_STATE.busy) loadCharacters(true);
}

// Every mounted gallery ([data-char-target="my|ai|user"]) shows the same results
function renderCharGrids() {
  var grids = document.querySelectorAll('[data-char-target]');
  if (!grids.length) return;
  var html;
  if (CHAR_STATE.error) {
    html = '<div class="av-note av-note-err">⚠ ' + CHAR_STATE.error.replace(/[<>]/g, '') +
           '<br><button class="av-mini" onclick="retryCharSource()">↻ RETRY</button></div>';
  } else if (CHAR_STATE.busy && !CHAR_STATE.list.length) {
    html = '<div class="av-note">Loading anime characters…</div>';
  } else if (!CHAR_STATE.list.length) {
    html = '<div class="av-note">No characters found — try another name.</div>';
  } else {
    html = CHAR_STATE.list.map(function(c) {
      var src = (c.image && (c.image.medium || c.image.large)) || '';
      var full = (c.image && (c.image.large || c.image.medium)) || src;   // what gets stored when picked
      var name = ((c.name && c.name.full) || '?').replace(/"/g, '');
      return '<button class="av-item av-char" data-char="' + c.id + '" data-av="img:' + full + '" onclick="pickCharacter(this,\'' + c.id + '\')" title="' + name + '">' +
        '<span class="av-thumb av-char-thumb"><img alt="" src="' + src + '"></span>' +
        '<span class="av-name">' + name + '</span>' +
      '</button>';
    }).join('') +
    (CHAR_STATE.busy ? '<div class="av-note">Loading more…</div>'
                     : (!CHAR_STATE.hasNext ? '<div class="av-note">— end of list —</div>' : ''));
  }
  grids.forEach(function(g) {
    g.innerHTML = html;
    // a dead thumbnail just hides itself instead of showing a broken image
    g.querySelectorAll('.av-char-thumb img').forEach(function(im) {
      im.loading = 'lazy';
      im.decoding = 'async';
      im.onerror = function() { var tile = im.closest('.av-char'); if (tile) tile.style.display = 'none'; };
    });
    if (CHAR_STATE.error || (CHAR_STATE.busy && !CHAR_STATE.list.length) || !CHAR_STATE.list.length) return;
    var target = g.getAttribute('data-char-target');
    var cur = target === 'my' ? avatarValue(CS_SIDE) : publishedAvatar(target);
    g.querySelectorAll('.av-char').forEach(function(b) {
      b.classList.toggle('sel', !!cur && (b.getAttribute('data-av') === cur || charIsCurrent(b.getAttribute('data-char'), cur)));
    });
  });
}

// AniList image files are named 'b<characterId>-<hash>.<ext>' — that pins down the character
function charIsCurrent(id, value) {
  var m = /^img:(.+)$/.exec(value || '');
  if (!m) return false;
  var base = (m[1].split('?')[0].split('/').pop() || '');
  return base.indexOf('b' + id + '-') === 0 || base.indexOf('b' + id + '.') === 0;
}

// 'my' = this visitor's own avatar (kept in the browser) · 'ai'/'user' = admin publish
async function pickCharacter(btn, id) {
  var ch = null;
  for (var i = 0; i < CHAR_STATE.list.length; i++) {
    if (String(CHAR_STATE.list[i].id) === String(id)) { ch = CHAR_STATE.list[i]; break; }
  }
  if (!ch) return;
  var url = (ch.image && (ch.image.large || ch.image.medium)) || '';
  if (!url) return;
  var name = (ch.name && ch.name.full) || 'Character';
  var wrap = btn && btn.closest ? btn.closest('[data-char-target]') : null;
  var target = wrap ? wrap.getAttribute('data-char-target') : 'my';
  var value = 'img:' + url;

  if (target === 'my') {
    if (!saveMyAvatar(CS_SIDE, value)) { chatToast('Could not save that avatar 😢'); return; }
    applyMyAvatarChange();
    chatToast(CS_SIDE === 'ai' ? name + ' is now Senpai 🎴' : name + ' is now your avatar 🎴');
    return;
  }
  if (!getPat()) { msgFail('Save your PAT first (field at the top of the panel)'); return; }
  await setChatAvatar(target, value, 'anime character avatar: ' + name);
  renderCharGrids();
}

/* ══════════════════════════════════════
   ⚙️ CHAT AVATAR SETTINGS (gear in the chat header)
   Lets anyone restyle BOTH avatars — Senpai's and their own — kept in this browser only.
══════════════════════════════════════ */

function toggleChatSettings(force) {
  var sheet = document.getElementById('chatSettings');
  if (!sheet) return;
  var open = typeof force === 'boolean' ? force : !sheet.classList.contains('open');
  if (open) renderChatSettings();
  sheet.classList.toggle('open', open);
  var btn = document.getElementById('chatGearBtn');
  if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) {
    // one popup at a time — hide any open message menu
    document.querySelectorAll('.chat-messages .msg-actions.open').forEach(function(el) { el.classList.remove('open'); });
  }
}

function setChatAvatarTab(side) {
  CS_SIDE = side === 'ai' ? 'ai' : 'user';
  renderChatSettings();
  var body = document.getElementById('chatSettingsBody');
  if (body) body.scrollTop = 0;
}

function renderChatSettings() {
  var body = document.getElementById('chatSettingsBody');
  if (!body) return;
  var isAi = CS_SIDE === 'ai';
  body.innerHTML =
    '<div class="cs-tabs">' +
      '<button class="cs-tab' + (isAi ? '' : ' on') + '" onclick="setChatAvatarTab(\'user\')">👤 Your avatar</button>' +
      '<button class="cs-tab' + (isAi ? ' on' : '') + '" onclick="setChatAvatarTab(\'ai\')">🤖 Senpai\'s avatar</button>' +
    '</div>' +
    '<div class="cs-label">' + (isAi
      ? 'Change how <b>Senpai</b> looks — only on your screen. It is saved in this browser, so everyone else still sees the site\'s own Senpai avatar.'
      : 'Choose your own avatar — it changes only how <b>your</b> messages look, and it is remembered in this browser. No account needed.') +
      (!isAi && AUTH_USER
        ? '<div class="cs-signedin">Signed in as <b>' + authEsc(AUTH_USER.first || AUTH_USER.name) + '</b> — your Google photo is used until you pick something below.</div>'
        : '') +
    '</div>' +
    '<div class="cs-preview-row">' +
      '<div class="cs-preview-avatar" id="csPreview"></div>' +
      '<div class="cs-preview-info">' +
        '<div class="cs-preview-name" id="csPreviewName">…</div>' +
        '<button class="cs-mini" onclick="pickMyAvatarImage()">📷  ' + (isAi ? 'UPLOAD A PICTURE' : 'UPLOAD MY PICTURE') + '</button>' +
        '<button class="cs-mini" onclick="resetMyAvatar()">↺  USE SITE DEFAULT</button>' +
      '</div>' +
    '</div>' +
    '<div class="cs-sec">🎨 Presets</div>' +
    '<div class="av-rail">' +
      '<button class="av-nav" onclick="scrollChatAvatarStrip(-1)" aria-label="previous 3">◀</button>' +
      '<div class="av-strip" id="csStrip"></div>' +
      '<button class="av-nav" onclick="scrollChatAvatarStrip(1)" aria-label="next 3">▶</button>' +
    '</div>' +
    '<div class="cs-note">◀ ▶ moves 3 avatars at a time · 9 presets in total.</div>' +
    '<div class="cs-sec">🎴 Anime characters <span class="cs-src">AniList · MyAnimeList · Kitsu</span></div>' +
    '<div class="cs-search">' +
      '<input type="text" id="csCharQuery" value="' + (CHAR_STATE.query || '').replace(/"/g, '&quot;') + '" placeholder="Search a character — naruto, levi, goku…" onkeydown="if(event.key===\'Enter\'){event.preventDefault();searchCharacters(\'csCharQuery\');}">' +
      '<button onclick="searchCharacters(\'csCharQuery\')" aria-label="Search characters">🔎</button>' +
    '</div>' +
    '<div class="av-sources" role="group" aria-label="Character search sources">' +
      '<button type="button" class="av-source-btn on" data-char-source="anilist" onclick="searchCharacterSource(\'anilist\',\'csCharQuery\')">AniList</button>' +
      '<button type="button" class="av-source-btn" data-char-source="kitsu" onclick="searchCharacterSource(\'kitsu\',\'csCharQuery\')">Kitsu</button>' +
    '</div>' +
    '<div class="av-grid" data-char-target="my" id="csCharGrid"></div>' +
    '<div class="cs-actions">' +
      '<button class="cs-mini" onclick="resetCharSearch(\'csCharQuery\')">🔥  TOP 30</button>' +
      '<button class="cs-mini" onclick="loadMoreCharacters()">⤓  30 MORE</button>' +
    '</div>' +
    '<input type="file" accept="image/*" id="csFile" style="display:none" onchange="onMyAvatarFile(this)">' +
    '<div class="cs-note">Character art © their respective owners · shown from the AniList database.</div>';
  fillChatAvatarStrip();
  updateMyAvatarPreview();
  renderCharGrids();
  if (!CHAR_STATE.list.length && !CHAR_STATE.busy && !CHAR_STATE.error) loadCharacters(true);
}

function fillChatAvatarStrip() {
  var strip = document.getElementById('csStrip');
  if (!strip) return;
  strip.innerHTML = AVATAR_STRIP_ORDER.map(function(id) {
    var p = AVATAR_PRESETS[id];
    return '<button class="av-item" data-av="preset:' + id + '" onclick="chooseMyAvatar(\'preset:' + id + '\')" title="' + p.label + '">' +
      '<span class="av-thumb" style="background:' + p.bg + ';border-color:' + p.border + ';box-shadow:' + p.glow + ';">' + p.svg + '</span>' +
      '<span class="av-name">' + p.label + '</span>' +
    '</button>';
  }).join('');
  refreshChatAvatarSelection();
}

function refreshChatAvatarSelection() {
  var strip = document.getElementById('csStrip');
  if (!strip) return;
  var cur = avatarValue(CS_SIDE);
  strip.querySelectorAll('.av-item').forEach(function(b) {
    b.classList.toggle('sel', b.getAttribute('data-av') === cur);
  });
}

function updateMyAvatarPreview() {
  var prev = document.getElementById('csPreview');
  if (!prev) return;
  var spec = avatarSpec(CS_SIDE);
  if (spec.kind === 'img') {
    prev.style.background = 'rgba(255,255,255,0.08)';
    prev.style.borderColor = 'rgba(255,255,255,0.35)';
    prev.style.boxShadow = 'none';
    prev.innerHTML = '';
    var im = document.createElement('img');
    im.alt = '';
    im.onerror = function() { paintAvatarFallback(prev, CS_SIDE); };
    im.src = spec.src;
    prev.appendChild(im);
  } else {
    var p = AVATAR_PRESETS[spec.id];
    prev.style.background = p.bg;
    prev.style.borderColor = p.border;
    prev.style.boxShadow = p.glow;
    prev.innerHTML = p.svg;
  }
  var nameEl = document.getElementById('csPreviewName');
  if (nameEl) {
    var curVal = avatarValue(CS_SIDE);
    var suffix = MY_AVATAR[CS_SIDE]
      ? '  ·  yours ✨'
      : (curVal && curVal === googleAvatarValue() ? '  ·  from Google' : '  ·  site default');
    nameEl.textContent = avatarValueLabel(curVal) + suffix;
  }
}

function scrollChatAvatarStrip(dir) {
  pageAvatarStrip(document.getElementById('csStrip'), dir);
}

// repaint the chat + this sheet after either side changed
function applyMyAvatarChange() {
  repaintAllAvatars();
  refreshChatAvatarSelection();
  updateMyAvatarPreview();
  renderCharGrids();
  try { renderAccountUI(); } catch (e) {}   // the topbar chip + card follow the new avatar
}

function chooseMyAvatar(value) {
  if (!/^preset:[a-z0-9-]+$/.test(value)) return;
  if (!saveMyAvatar(CS_SIDE, value)) { chatToast('Could not save that avatar 😢'); return; }
  applyMyAvatarChange();
  chatToast(CS_SIDE === 'ai' ? 'Senpai\'s avatar updated ✨' : 'Avatar updated ✨');
}

function resetMyAvatar() {
  saveMyAvatar(CS_SIDE, '');
  applyMyAvatarChange();
  var msg = (CS_SIDE === 'user' && googleAvatarValue())
    ? 'Back to your Google photo 👌'
    : (CS_SIDE === 'ai' ? 'Senpai is back to the site avatar 👌' : 'Back to the site default 👌');
  chatToast(msg);
}

function pickMyAvatarImage() {
  var input = document.getElementById('csFile');
  if (input) input.click();
}

async function onMyAvatarFile(input) {
  var file = input && input.files && input.files[0];
  if (!file) return;
  try {
    var dataUrl = await resizeAvatarImage(file, 128); // kept small — it lives in localStorage
    if (!saveMyAvatar(CS_SIDE, 'img:' + dataUrl)) { chatToast('That picture is too big to save 😢'); return; }
    applyMyAvatarChange();
    chatToast(CS_SIDE === 'ai' ? 'Senpai has a new face ✨' : 'Your picture is now your avatar ✨');
  } catch (e) {
    chatToast('Could not read that picture 😢');
  } finally {
    input.value = '';
  }
}

/* ══════════════════════════════════════
   📋 COPY / 📤 SHARE FOR EVERY MESSAGE
══════════════════════════════════════ */

// Adds the copy button to a message bubble (safe to call twice)
function addMessageActions(msgDiv) {
  if (!msgDiv || msgDiv.classList.contains('typing')) return;
  if (msgDiv.classList.contains('intro')) return; // welcome line: no options menu
  if (msgDiv.querySelector('.msg-actions')) return;

  const bar = document.createElement('div');
  bar.className = 'msg-actions';
  bar.innerHTML =
    '<button type="button" class="msg-act" data-act="copy" title="Copy message" aria-label="Copy message">' +
      '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"></rect><path d="M5 15V5a2 2 0 0 1 2-2h10"></path></svg>' +
    '</button>';

  msgDiv.appendChild(bar);
}

// Small feedback pill inside the chat panel (stays above the chat, unlike the page toasts)
function chatToast(message) {
  const box = document.getElementById('chatBox') || document.body;
  const old = document.getElementById('chatToast');
  if (old) old.remove();

  const t = document.createElement('div');
  t.id = 'chatToast';
  t.textContent = message;
  box.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 320);
  }, 2100);
}

async function copyChatText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) { /* fall through to legacy copy */ }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (e) {
    return false;
  }
}

// One delegated listener handles every message's copy button
chatMessages.addEventListener('click', async (e) => {
  const btn = e.target.closest('.msg-act');
  if (!btn || btn.dataset.act !== 'copy') return;

  const msgEl = btn.closest('.msg');
  const text = (msgEl && msgEl.dataset.raw) ? msgEl.dataset.raw : '';
  if (!text.trim()) return;

  const ok = await copyChatText(text);
  chatToast(ok ? '📋 Copied to clipboard!' : '⚠️ Could not copy');
  if (ok) {
    btn.classList.add('done');
    setTimeout(() => btn.classList.remove('done'), 900);
  }
});

// Note: the welcome/intro line intentionally gets no options menu (see addMessageActions).


// ===== QUICK ACTION BUTTONS =====
// Anything sent from a button (a ⚡ chip or a ↘ row) must not pull focus back into the text
// box afterwards: on a phone that yanks the on-screen keyboard up for no reason.
let sentFromButton = false;

function quickAction(text) {
  sentFromButton = true;
  // if the keyboard happens to be up, put it away — the visitor tapped a button, not the box
  if (isTouchyDevice()) {
    try { chatInput.blur(); } catch (e) {}
  }
  chatInput.value = text;
  sendMessage();
}

// ===== ENTER KEY SUPPORT =====
chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    sendMessage();
  }
});

// ===== ANIME NAME IN A REPLY → JUMP TO ITS CARD =====
// Delegated, so it keeps working while the typewriter reprints the bubble.
function chatAnimeLinkTarget(e) {
  const t = e.target;
  return (t && t.closest) ? t.closest('.msg-strong-link') : null;
}
chatMessages.addEventListener('click', function (e) {
  const link = chatAnimeLinkTarget(e);
  if (!link) return;
  e.preventDefault();
  jumpToAnimeCard(link.getAttribute('data-anime') || link.textContent);
});
chatMessages.addEventListener('keydown', function (e) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const link = chatAnimeLinkTarget(e);
  if (!link) return;
  e.preventDefault();
  jumpToAnimeCard(link.getAttribute('data-anime') || link.textContent);
});

// ===== CLOSE CHAT ON OUTSIDE CLICK =====
document.addEventListener('click', (e) => {
  // composedPath() is captured when the click is dispatched, so it still works when a
  // handler rebuilds the DOM mid-click (e.g. the ⚙️ avatar tabs, or picking a character)
  // and e.target ends up detached from the document.
  const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
  const target = e.target;
  const inPath = (el) => path.indexOf(el) > -1;
  const insideChat = path.length
    ? (inPath(chatBox) || inPath(chatBubble))
    : (target instanceof Element && (chatBox.contains(target) || chatBubble.contains(target)));

  if (!insideChat && chatBox.classList.contains('open')) setChatOpen(false);
});

// ===== AI CONTEXT HELPER - Enhanced context building =====

/* ══════════════════════════════════════
   ⚡ LOCAL QUICK ANSWERS
   Every quick-action chip is answerable from Fardin's own list, so they are answered
   right here — no Groq request, no tokens spent.
══════════════════════════════════════ */

// One MAL score for a card: prefer the explicit malScore field, fall back to the
// legacy 0-100 `rating` value divided by ten, so new and old entries read alike.
function malScoreOf(id) {
  var entry = (window.RATING_DATA || {})[id];
  if (!entry) return null;
  if (entry.malScore !== undefined && entry.malScore !== null && entry.malScore !== '') {
    var m = parseFloat(entry.malScore);
    if (isFinite(m)) return m;
  }
  if (entry.rating !== undefined && entry.rating !== null) {
    var r = parseFloat(entry.rating);
    if (isFinite(r)) return r / 10;
  }
  return null;
}

// the same Power Score Anime Duel uses, so both pages agree on "rated"
function overallScore(a) {
  const mal = parseFloat(a.malScore || 0);
  const story = parseFloat(a.storyRating || 0);
  const anim = parseFloat(a.animRating || 0);
  const chars = parseFloat(a.characters || 0);
  const anilist = parseFloat(a.anilist || 0) / 10;
  return parseFloat(((mal * 0.25) + (story * 0.3) + (anim * 0.2) + (chars * 0.1) + (anilist * 0.15)).toFixed(2));
}

/* The rich ratings file (MAL / Animation / Characters / Story / Anime-Planet).
   Declared with var so the chat prompt can read it before this line runs. */
var ratingsCache = null;
var ratingsLoading = null;
function loadRatings() {
  if (ratingsCache) return Promise.resolve(ratingsCache);
  if (!ratingsLoading) {
    ratingsLoading = fetch('Data/anime-ratings.json', { cache: 'no-cache' })
      .then(function (r) { return r.json(); })
      .then(function (d) { ratingsCache = d || {}; return ratingsCache; })
      .catch(function () { ratingsLoading = null; return null; });
  }
  return ratingsLoading;
}

/* Safeguard: if any card is missing genre/MAL display, inject it from
   the ratings DB so future admin commits never leave cards blank. */
function injectCardMetaFromRatings() {
  loadRatings().then(function (db) {
    if (!db) return;
    document.querySelectorAll('.card, .anime-card').forEach(function (card) {
      var badgeEl = card.querySelector('.badge');
      if (!badgeEl) return;
      var idMatch = String(badgeEl.textContent || '').trim().match(/#(\d+)/);
      if (!idMatch) return;
      var entry = db[idMatch[1]];
      if (!entry || !entry.title) return;
      var genreEl = card.querySelector('.back-genre');
      var malEl = card.querySelector('.back-mal, .back-mal-score');
      var backContent = card.querySelector('.back-content');
      if (!genreEl && backContent && entry.genres) {
        var div = document.createElement('div');
        div.className = 'back-genre';
        div.textContent = Array.isArray(entry.genres) ? entry.genres.join(' · ') : String(entry.genres || '');
        var t = backContent.querySelector('.back-title');
        if (t && t.nextSibling) backContent.insertBefore(div, t.nextSibling);
        else backContent.appendChild(div);
      }
      if (!malEl && backContent && typeof entry.malScore === 'number') {
        var mdiv = document.createElement('div');
        mdiv.className = 'back-mal-score';
        mdiv.textContent = '⭐ MAL Rating: ' + entry.malScore.toFixed(1) + '/10';
        var hint = backContent.querySelector('.back-tap-hint');
        if (hint) backContent.insertBefore(mdiv, hint);
        else backContent.appendChild(mdiv);
      }
    });
  });
}

function localCards() {
  return Array.prototype.slice.call(document.querySelectorAll('.anime-card,.card'));
}

// Special burning glow for card #7 (Fairy Tail)
/* The 16 special card kinds. The name is printed on the BACK of the card and
   every kind has its own colour (see ../CSS/style.css). */
const SPECIAL_CARD_TYPES = {
  legendary:  { t: 'LEGENDARY',    s: 'MYTHIC TIER' },
  epic:       { t: 'EPIC',         s: 'SAVAGE TIER' },
  op:         { t: 'OVER POWERED', s: 'ABSOLUTE FORCE' },
  isekaiking: { t: 'ISEKAI LORD',  s: 'OTHER WORLD' },
  burning:    { t: 'FIRE',         s: 'BLAZING SOUL' },
  earth:      { t: 'EARTH',        s: 'UNSHAKEN' },
  black:      { t: 'CURSED',       s: 'BLACK SOUL' },
  wind:       { t: 'WIND',         s: 'STORM RIDER' },
  lightning:  { t: 'THUNDER',      s: 'STORM CALLER' },
  speed:      { t: 'SPEED',        s: 'FLASH STEP' },
  frozen:     { t: 'FROZEN',       s: 'ICE HEART' },
  healing:    { t: 'HEALING',      s: 'LIFE BRINGER' },
  science:    { t: 'SCIENCE',      s: 'THE GENIUS' },
  romance:    { t: 'ROMANCE',      s: 'SWEET HEART' },
  psychic:    { t: 'PSYCHIC',      s: 'MIND READER' },
  levelup:    { t: 'LEVEL UP',     s: 'RISING STAR' }
};
window.SPECIAL_CARD_TYPES = SPECIAL_CARD_TYPES;

/* The special kind comes from the card's own class (card-<kind>). There is no
   stamp on the front any more - only the name on the back and the glow. */
function applyBurningCard() {
  document.querySelectorAll('.card').forEach(function (card) {
    var cls = String(card.className || '').split(/\s+/);
    var special = '';
    for (var i = 0; i < cls.length; i++) {
      var m = /^card-(.+)$/.exec(cls[i]);
      if (m && SPECIAL_CARD_TYPES[m[1]]) { special = m[1]; break; }
    }
    if (!special) return;
    var kind = SPECIAL_CARD_TYPES[special];
    var backContent = card.querySelector('.back-content');
    if (!backContent) return;
    var label = backContent.querySelector('.back-special-label');
    if (!label) {
      label = document.createElement('div');
      backContent.insertBefore(label, backContent.firstChild);
    }
    label.className = 'back-special-label back-special-label--' + special;
    label.innerHTML = '<b>' + kind.t + '</b><i>' + kind.s + '</i>';
    /* no stamp on the front any more */
    var old = card.querySelector('.special-stamp');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  });
}

// title / episodes / seasons, exactly as the card back shows them
function cardFacts(card) {
  if (!card) return null;
  const text = function (sel) {
    const el = card.querySelector(sel);
    return el ? String(el.textContent || '').trim() : '';
  };
  const title = text('.title') || text('.back-title');
  if (!title) return null;
  return { title: title, ep: text('.back-episodes'), seas: text('.back-season') };
}

// the reply a real API answer would have produced, minus the request
function quickAiReply(text) {
  return { ok: true, status: 200, json: function () { return Promise.resolve({ choices: [{ message: { content: text } }] }); } };
}

function stripEmoji(name) {
  return String(name || '').replace(/[^\w\s/-]/g, '').replace(/\s+/g, ' ').trim();
}

// which genre does this message ask for? (works for every chip, emoji or not)
function genreFromMessage(msg) {
  const GEN = window.ANIME_GENRES || {};
  const m = String(msg || '').toLowerCase();
  let bestKey = null;
  let bestLen = -1;
  Object.keys(GEN).forEach(function (key) {
    if (key === 'All') return;
    const name = stripEmoji(key).toLowerCase();
    if (!name || m.indexOf(name) === -1) return;
    if (name.length > bestLen) { bestLen = name.length; bestKey = key; }   // longest match wins
  });
  if (bestKey) return bestKey;
  // everyday wording that isn't a genre key of its own
  if (/\bromance\b/.test(m)) {
    const r = Object.keys(GEN).find(function (k) { return /romcom|romance/i.test(k); });
    if (r) return r;
  }
  return null;
}

function pickLine(f) {
  return [f.ep, f.seas].filter(Boolean).join(' • ');
}

// a card per ranking number, so a genre's number list can be turned into cards
function cardsByNumber() {
  const map = {};
  localCards().forEach(function (c) {
    const el = c.querySelector('[class*="number"]');
    const n = el ? parseInt(String(el.textContent || '').replace(/\D/g, ''), 10) : 0;
    if (n) map[n] = c;
  });
  return map;
}

// His own anime sharing the most specific genre (Sports before Action, say) — used by
// "what should I watch after X?" and answered without touching the API.
function sameGenrePicks(card, want) {
  const GEN = window.ANIME_GENRES || {};
  const byNum = cardsByNumber();
  const myTitle = cardTitleOf(card);
  const mine = genresOfCard(card).slice().sort(function (a, b) {
    const sa = GEN[a] && GEN[a].nums ? GEN[a].nums.size : Infinity;
    const sb = GEN[b] && GEN[b].nums ? GEN[b].nums.size : Infinity;
    return sa - sb;
  });
  const picked = [];
  mine.forEach(function (g) {
    if (picked.length >= want) return;
    const nums = (GEN[g] && GEN[g].nums) ? Array.from(GEN[g].nums) : [];
    for (let i = nums.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = nums[i]; nums[i] = nums[j]; nums[j] = t;
    }
    for (let i = 0; i < nums.length && picked.length < want; i++) {
      const c = byNum[nums[i]];
      if (!c || picked.indexOf(c) > -1) continue;
      const t = cardTitleOf(c);
      if (!t || t === myTitle) continue;
      picked.push(c);
    }
  });
  return picked.map(cardFacts).filter(Boolean);
}

/* The ratings entry for a title, straight from Data/anime-ratings.json (same file the duel uses) */
function entryByTitle(db, title) {
  const t = String(title || '').toLowerCase();
  if (!t || !db) return null;
  let hit = null;
  Object.keys(db).forEach(function (k) {
    const e = db[k];
    const et = e && e.title ? String(e.title).toLowerCase() : '';
    if (!et) return;
    if (et === t) hit = e;
    else if (!hit && (et.indexOf(t) > -1 || t.indexOf(et) > -1)) hit = e;
  });
  return hit;
}

function malScoreByTitle(db, title) {
  const hit = entryByTitle(db, title);
  if (!hit) return null;
  const m = parseFloat(hit.malScore);
  return isFinite(m) ? m : null;
}

function localQuickAnswer(userMsg) {
  const msg = String(userMsg || '');
  if (!msg) return null;

  /* Instant local replies for the questions people ask most - no network,
     no 5-second wait for a greeting or "which model are you?". */
  if (/^(hi|hello|hey|yo|salam|assalamu|assalamu alaikum|good morning|good evening)\b/i.test(msg) && msg.length < 32) {
    var who = (typeof signedInName === 'function') ? signedInName() : '';
    return quickAiReply((who ? who + ', ' : '') + 'hey! 👋 Ask me anything about the anime on this hub — recommendations, stats, or a quick fun fact.');
  }
  if (/model name|which model|what model|which ai|who are you|what are you/i.test(msg) && msg.length < 60) {
    var me = AI_PROVIDER === 'gemini'
      ? 'Google ' + (GEMINI_MODELS && GEMINI_MODELS[0] ? GEMINI_MODELS[0] : 'Gemini Flash')
      : 'Groq-hosted ' + (GROQ_MODELS && GROQ_MODELS[0] ? GROQ_MODELS[0] : 'gpt-oss');
    return quickAiReply('I am ' + me + ' ⚡ — Fardin\'s anime assistant. Stay weeb, stay deadly!');
  }

  // 🗓️ when was the hub last updated? — the page's own publish time, straight from the header
  if (/last updated|latest update|site.*updat|updat.*site|when.*updat/i.test(msg)) {
    let when = '';
    try {
      const d = new Date(document.lastModified);
      if (!isNaN(d.getTime())) when = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {}
    return quickAiReply('This hub was last published ' + (when ? 'on **' + when + '**' : 'very recently') +
      ' — Fardin keeps adding anime to the list, so check back often! ⚡');
  }

  // 👤 who is Fardin?
  if (/about fardin|who is fardin|who'?s fardin|fardin.*(bio|owner|taste)/i.test(msg)) {
    return quickAiReply('Fardin is the owner of this hub — an anime lover who tracks everything he has watched and ranks it all for you.\n\n' +
      'His taste is wide: **action, comedy, romance and thriller**, with great storytelling and strong character development over flashy fights. ' +
      'His full info sits in the sidebar under **Owner Info** ⚡');
  }

  // ⚔️ "A vs B — which is better?" — the two cards plus the same score Anime Duel uses
  if (/\bvs\.?\b/i.test(msg) && /better/i.test(msg)) {
    const parts = msg.replace(/[—–-]\s*which is better[\s\S]*$/i, '').split(/\s+vs\.?\s+/i);
    if (parts.length === 2) {
      const cardA = (typeof findAnimeCard === 'function') ? findAnimeCard(parts[0].trim()) : null;
      const cardB = (typeof findAnimeCard === 'function') ? findAnimeCard(parts[1].trim()) : null;
      const fa = cardFacts(cardA), fb = cardFacts(cardB);
      if (fa && fb) {
        const ga = genresOfCard(cardA), gb = genresOfCard(cardB);
        const shared = ga.filter(function (g) { return gb.indexOf(g) > -1; });
        if (!shared.length) {
          return quickAiReply('⚔️ **' + fa.title + '** vs **' + fb.title + '** is not a fair duel — they do not share a genre.\n\n' +
            'Try a same-genre matchup instead, or open **Anime Duel** in the sidebar and pick two titles that actually have something in common ⚡');
        }
        return loadRatings().then(function (r) {
          const scoreOf = function (title) {
            if (!r) return null;
            const key = String(title).toLowerCase();
            let hit = null;
            Object.keys(r).forEach(function (k) {
              const entry = r[k];
              const t = entry && entry.title ? String(entry.title).toLowerCase() : '';
              if (!t) return;
              if (t === key) hit = entry;
              else if (!hit && (t.indexOf(key) > -1 || key.indexOf(t) > -1)) hit = entry;
            });
            if (!hit) return null;
            const s = overallScore(hit);
            return s > 0 ? s : null;
          };
          const epOf = function (f) { const n = parseInt(String(f.ep).replace(/\D/g, ''), 10); return isNaN(n) ? '' : n; };
          const lines = [];
          const ea = epOf(fa), eb = epOf(fb);
          if (ea || eb) lines.push('📺 Episodes: ' + (ea || '?') + ' vs ' + (eb || '?'));
          if (fa.seas || fb.seas) {
            const clean = function (s) { return String(s || '—').replace(/^[^\w]+/, ''); };
            lines.push('🌸 Seasons — ' + fa.title + ': ' + clean(fa.seas) + '\n🌸 ' + fb.title + ': ' + clean(fb.seas));
          }
          const sa = scoreOf(fa.title), sb = scoreOf(fb.title);
          if (sa && sb) lines.push('🌟 Overall score: ' + sa.toFixed(2) + ' vs ' + sb.toFixed(2));
          return quickAiReply('⚔️ **' + fa.title + '** vs **' + fb.title + '**\n\n' + lines.join('\n') +
            '\n\nBoth are in Fardin\'s list — open **Anime Duel** in the sidebar and vote for your winner! ⚡');
        });
      }
    }
  }

  // 🔜 "What should I watch after X?" — the follow-up comes from his list too
  if (/\bwatch (?:after|next)\b|what should i watch after/i.test(msg)) {
    const title = (typeof animeMentionedInText === 'function') ? animeMentionedInText(msg) : null;
    const card = title && typeof findAnimeCard === 'function' ? findAnimeCard(title) : null;
    if (card) {
      const picks = sameGenrePicks(card, 2);
      if (picks.length) {
        const body = picks.map(function (f) { const m = pickLine(f); return '**' + f.title + '**' + (m ? '\n' + m : ''); }).join('\n\n');
        return quickAiReply('Right after **' + title + '**, queue these from Fardin\'s list:\n\n' + body +
          '\n\nWant a completely different genre instead? Just tell me ⚡');
      }
    }
  }

  // 🔢 "how many episodes and seasons does X have?" — the card already knows
  if (/how many (episodes|seasons)|episodes and seasons|episode count|season count|how long is/i.test(msg)) {
    const title = (typeof animeMentionedInText === 'function') ? animeMentionedInText(msg) : null;
    const f = title && typeof findAnimeCard === 'function' ? cardFacts(findAnimeCard(title)) : null;
    if (f) {
      const parts = [f.ep, f.seas].filter(Boolean).join(' • ');
      return quickAiReply("Straight from Fardin's list — **" + f.title + "**:\n\n" + (parts || 'episode info is on its card') +
        '\n\nTap the name above to jump to its card ⚡');
    }
  }

  // 💬 "is X worth it?" / "tell me about X" — the card itself knows
  if (/\b(worth it|worth watching|should i watch|should i start|tell me about|what'?s .* about|info (on|about)|more about)\b/i.test(msg)) {
    const title = (typeof animeMentionedInText === 'function') ? animeMentionedInText(msg) : null;
    const card = title && typeof findAnimeCard === 'function' ? findAnimeCard(title) : null;
    if (card) {
      const f = cardFacts(card);
      const g = genresOfCard(card);
      return loadRatings().then(function (r) {
        const lines = [];
        if (g && g.length) lines.push('🎭 Genres: ' + g.join(', '));
        const eps = String(f.ep || '').replace(/[📺🎬]/g, '').replace('Total Episodes:', '').trim();
        if (eps) lines.push('📺 Episodes: ' + eps);
        if (f.seas) lines.push('🌸 Seasons: ' + String(f.seas).replace(/^[^\w]+/, ''));
        const mal = malScoreByTitle(r, f.title);
        if (mal !== null) lines.push('⭐ MAL: ' + mal.toFixed(1) + '/10');
        const entry = entryByTitle(r, f.title);
        const overall = entry ? overallScore(entry) : 0;
        if (overall > 0) lines.push('⭐ Fardin\'s power score: ' + overall.toFixed(2) + '/10');
        return quickAiReply('**' + f.title + '** is on Fardin\'s list:\n\n' +
          (lines.length ? lines.join('\n') : 'Tap the name above to jump to its card') +
          '\n\nTap the name above to jump to its card ⚡');
      });
    }
  }

  // 🌙 tonight — a short one, so it fits in an evening
  if (/tonight/i.test(msg)) {
    const cards = localCards();
    if (!cards.length) return null;
    const epsOf = function (c) { const f = cardFacts(c); const n = f ? parseInt(String(f.ep).replace(/\D/g, ''), 10) : 0; return isNaN(n) ? 0 : n; };
    const shortOnes = cards.filter(function (c) { const n = epsOf(c); return n > 0 && n <= 26; });
    const pool = shortOnes.length ? shortOnes : cards;
    const f = cardFacts(pool[Math.floor(Math.random() * pool.length)]);
    if (!f) return null;
    const meta = pickLine(f);
    return quickAiReply("Tonight's pick from Fardin's list:\n\n**" + f.title + "**\n" + (meta ? meta + '\n\n' : '\n') +
      (shortOnes.length ? 'A short one — perfect for a single sitting 😌' : 'A real ride — clear your evening 😄') +
      ' Want a different vibe? Just tell me.');
  }

  // ⭐ highest rated — computed from Data/anime-ratings.json, same score as Anime Duel
  if (/highest rated|top rated|best rated|highest score|top anime|best anime/i.test(msg)) {
    return loadRatings().then(function (r) {
      const rows = [];
      if (r) {
        Object.keys(r).forEach(function (k) {
          const a = r[k];
          if (!a || !a.title) return;
          const score = overallScore(a);
          if (score > 0) rows.push({ title: String(a.title), score: score });
        });
        rows.sort(function (x, y) { return y.score - x.score; });
      }
      if (!rows.length) {
        const f = cardFacts(localCards()[0]);
        return quickAiReply(f ? "The score sheet didn't load for me just now — but Fardin's list opens with **" + f.title + "** 😄"
                              : 'Give me a second and ask me again! ⚡');
      }
      const medals = ['🥇', '🥈', '🥉'];
      const body = rows.slice(0, 3).map(function (t, i) {
        return medals[i] + ' **' + t.title + '** — ' + t.score.toFixed(2) + ' 🌟';
      }).join('\n');
      return quickAiReply("Highest rated in Fardin's list (overall score):\n\n" + body +
        '\n\nWant the full head-to-head breakdown? Open **Anime Duel** and put two of them in the ring ⚔️');
    });
  }

  /* ── Hindi / English / Sub availability (official/OTT only) ─────────── */
  if (/hindi dub|english dub|\bdub\b|dubbed|subbed|subtitle|japanese audio|sub or dub|dub or sub/i.test(msg)) {
    return loadDubData().then(function (db) {
      db = db || {};
      var keys = Object.keys(db);
      var lower = msg.toLowerCase();
      var key = keys.find(function (k) { return lower.indexOf(k.toLowerCase()) > -1; });
      if (!key) {
        var card = (typeof findAnimeCard === 'function') ? findAnimeCard(msg) : null;
        var title = card ? cardTitleOf(card) : '';
        if (title) key = keys.find(function (k) { return k.toLowerCase() === title.toLowerCase(); });
      }
      if (key) {
        var d = db[key] || {};
        return quickAiReply('**' + key + '** audio options (official/OTT only):\n\n' +
          '🇮🇳 Hindi: ' + (d.hi ? '**' + d.hi + '**' : 'no verified official dub yet') + '\n' +
          '🇬🇧 English: ' + (d.en ? '**' + d.en + '**' : 'no verified official dub yet') + '\n' +
          '🇯🇵 Sub: ' + (d.sub ? '**' + d.sub + '** (Japanese audio + subtitles)' : '**Japanese**') + '\n\n' +
          'Only official/OTT releases are listed — no fan dubs ⚡');
      }
      var hi = keys.filter(function (k) { return db[k] && db[k].hi; });
      if (hi.length) {
        return quickAiReply('Official Hindi dubs I can verify:\n\n' +
          hi.slice(0, 14).map(function (k) { return '• **' + k + '** — ' + db[k].hi; }).join('\n') +
          '\n\nAsk me about one title for its English/Sub details ⚡');
      }
      return quickAiReply('I do not have verified dub data for that title yet. I only list official/OTT releases (Crunchyroll, Netflix, Sony, MX Player, Muse India), so I will not guess ⚡');
    });
  }

  /* ── extra offline-friendly prompts (the ⚡ chips) ─────────────────── */
  const epCountOf = function (c) {
    const f = cardFacts(c);
    const n = f ? parseInt(String(f.ep).replace(/\D/g, ''), 10) : 0;
    return isNaN(n) ? 0 : n;
  };
  const pickEp = function (test, intro) {
    const pool = localCards().filter(function (c) { return test(epCountOf(c), c); });
    if (!pool.length) return null;
    const f = cardFacts(pool[Math.floor(Math.random() * pool.length)]);
    if (!f) return null;
    const meta = pickLine(f);
    return quickAiReply(intro + '\n\n**' + f.title + '**' + (meta ? '\n' + meta : '') +
      '\n\nWant another? Just ask ⚡');
  };

  if (/short anime|short series|quick watch|few episodes/i.test(msg)) {
    return pickEp(function (n) { return n > 0 && n <= 26; },
      'A short one from Fardin\'s list — perfect for a single sitting:');
  }
  if (/long anime|long series|longest series|many episodes/i.test(msg)) {
    return pickEp(function (n) { return n >= 50; },
      'A long ride from Fardin\'s list — clear your schedule:');
  }
  if (/most episodes|highest episode count|biggest series/i.test(msg)) {
    const cards = localCards().slice().sort(function (a, b) { return epCountOf(b) - epCountOf(a); });
    const f = cards.length ? cardFacts(cards[0]) : null;
    if (f) return quickAiReply('The biggest one in Fardin\'s list:\n\n**' + f.title + '**' +
      (pickLine(f) ? '\n' + pickLine(f) : '') + '\n\nA true marathon ⚡');
  }
  if (/newest|latest addition|recently added|last added/i.test(msg)) {
    const cards = localCards().slice().sort(function (a, b) {
      const num = function (c) {
        const el = c.querySelector('.number');
        return parseInt(String((el && el.textContent) || '').replace(/\D/g, '') || '0', 10) || 0;
      };
      return num(b) - num(a);
    });
    const f = cards.length ? cardFacts(cards[0]) : null;
    if (f) return quickAiReply('The newest addition to Fardin\'s list:\n\n**' + f.title + '**' +
      (pickLine(f) ? '\n' + pickLine(f) : '') + '\n\nFresh off the watchlist ⚡');
  }
  if (/\bmovie\b|\bfilm\b/i.test(msg)) {
    return pickEp(function (n, c) {
      return n === 1 || /movie|film/i.test(cardTitleOf(c) || '');
    }, 'Movie-night pick from Fardin\'s list:');
  }
  if (/underrated|hidden gem|underappreciated/i.test(msg)) {
    return loadRatings().then(function (r) {
      const rows = [];
      if (r) Object.keys(r).forEach(function (k) {
        const a = r[k];
        if (!a || !a.title) return;
        const s = overallScore(a);
        if (s > 0) rows.push({ title: String(a.title), score: s });
      });
      rows.sort(function (x, y) { return x.score - y.score; });
      const pick = rows.find(function (t) { return t.score >= 7; }) || rows[0];
      if (pick) {
        return quickAiReply('An underrated gem from Fardin\'s list:\n\n**' + pick.title + '** — ' +
          pick.score.toFixed(2) + ' 🌟\n\nGive it a shot — it deserves more love ⚡');
      }
      return null;
    });
  }

  /* ── Random / genre chips, answered from the cards themselves ─────────
     This is also what makes the ⚡ Random / genre chips work with no
     connection: no API request is needed for a pick from Fardin's list. */
  const named = (typeof animeMentionedInText === 'function') ? animeMentionedInText(msg) : null;
  const unknown = (typeof namesUnknownAnime === 'function') ? namesUnknownAnime(msg) : false;
  if (!named && !unknown && /random|surprise me|suggest|recommend|pick|give me/i.test(msg)) {
    const genreKey = genreFromMessage(msg);
    const cards = localCards();
    let pool = cards;

    if (genreKey && window.ANIME_GENRES && window.ANIME_GENRES[genreKey] && window.ANIME_GENRES[genreKey].nums) {
      const nums = window.ANIME_GENRES[genreKey].nums;
      pool = cards.filter(function (c) {
        const el = c.querySelector('.number');
        const n = parseInt(String((el && el.textContent) || '').replace(/\D/g, ''), 10);
        return n && nums.has(n);
      });
    }

    if (!pool.length) pool = cards;
    const f = pool.length ? cardFacts(pool[Math.floor(Math.random() * pool.length)]) : null;
    if (f) {
      const genre = genreKey ? stripEmoji(genreKey) : '';
      const art = genre ? (/^[aeiou]/i.test(genre) ? 'an ' : 'a ') : '';
      const meta = pickLine(f);
      return quickAiReply(
        (genre ? 'Here\'s ' + art + genre + ' anime from Fardin\'s list:' : 'Here\'s a random pick from Fardin\'s list:') +
        '\n\n**' + f.title + '**' + (meta ? '\n' + meta : '') +
        '\n\nWant another? Tap the chip again ⚡'
      );
    }
  }

  return null;
}

const originalFetch = window.fetch;

window.fetch = function(...args) {
  const [input, options] = args;
  /* Some libraries (three.js FileLoader) pass a Request object, not a
     string — normalise it before the Groq check. */
  const url = typeof input === 'string' ? input : ((input && input.url) || '');

  // Intercept Groq API call
  if (url.includes('groq.com') && options?.body) {
    let isExplainCall = !!window.__FARDIN_EXPLAIN_CALL;
    if (!isExplainCall) {
      try {
        const probe = JSON.parse(options.body);
        const sys = probe && probe.messages && probe.messages[0] && probe.messages[0].content;
        isExplainCall = /explaining exactly ONE anime episode/i.test(String(sys || ''));
      } catch (e) {}
    }
    if (isExplainCall) return originalFetch.apply(this, args);

    console.log('Interceptor fired');
    try {
      const body = JSON.parse(options.body);
      const userMsg = body.messages[body.messages.length - 1]?.content || '';

      // ⚡ quick buttons: answered from Fardin's own list, so no request leaves the browser
      const quickLocal = localQuickAnswer(userMsg);
      if (quickLocal) {
        console.log('Local quick answer — no Groq tokens used');
        return Promise.resolve(quickLocal);
      }

      // Build genre reverse-map: anime number → genres
      const animeGenres = window.ANIME_GENRES || {};
      const numToGenres = {};
      Object.keys(animeGenres).forEach(genre => {
        const nums = animeGenres[genre].nums;
        if (!nums) return;
        nums.forEach(n => {
          if (!numToGenres[n]) numToGenres[n] = [];
          numToGenres[n].push(genre);
        });
      });

      let extraInfo = '';
      const cards = [...document.querySelectorAll('.anime-card,.card')];

      // Number query: find card by number
      const numMatch = userMsg.match(/#?(\d+)\s*(number|no\.?|th|st|nd|rd)?/i);
      if (numMatch) {
        const num = parseInt(numMatch[1]);
        const found = cards.find(c => {
          const n = c.querySelector('[class*="number"], [class*="no"]')?.textContent?.replace(/\D/g, '');
          return n && parseInt(n) === num;
        });
        if (found) {
          const t = found.querySelector('.title, .back-title, h3')?.textContent?.trim();
          extraInfo += `\n[DATA]: Anime #${num} is "${t}".`;
        } else {
          extraInfo += `\n[DATA]: Fardin hasn't watched anime #${num} yet.`;
        }
      }

      // Random/suggest: pick one and override — but if the visitor named a specific anime
      // from the list, that is a real question (compare / similar to), so let the assistant
      // answer it with the full list instead of throwing a random card at them.
      const namedAnime = (typeof animeMentionedInText === 'function') ? animeMentionedInText(userMsg) : null;
      if (!namedAnime && !namesUnknownAnime(userMsg) && /random|suggest|pick|recommend|give.*anime/i.test(userMsg)) {
        let forcedTitle = '', forcedGenre = '', forcedEp = '', forcedSeas = '';
        const genreKey = genreFromMessage(userMsg);
        if (genreKey) {
          const validNums = [...animeGenres[genreKey].nums];
          const validCards = cards.filter(c => {
            const n = c.querySelector('[class*="number"], [class*="no"]')?.textContent?.replace(/\D/g, '');
            return n && validNums.includes(parseInt(n));
          });
          const validCard = validCards.length ? validCards[Math.floor(Math.random() * validCards.length)] : null;
          if (validCard) {
            forcedTitle = validCard.querySelector('.title, .back-title, h3')?.textContent?.trim() || '';
            forcedEp = validCard.querySelector('.back-episodes')?.textContent?.trim() || '';
            forcedSeas = validCard.querySelector('.back-season')?.textContent?.trim() || '';
            forcedGenre = stripEmoji(genreKey);
          }
        } else {
          const randomCard = cards[Math.floor(Math.random() * cards.length)];
          forcedTitle = randomCard.querySelector('.title, .back-title, h3')?.textContent?.trim() || '';
          forcedEp = randomCard.querySelector('.back-episodes')?.textContent?.trim() || '';
          forcedSeas = randomCard.querySelector('.back-season')?.textContent?.trim() || '';
        }
        if (forcedTitle) {
          const art = /^[aeiou]/i.test(forcedGenre) ? 'an' : 'a';
          const forcedMsg = forcedGenre
            ? `Here's ${art} ${forcedGenre} anime from Fardin's list:\n\n**${forcedTitle}**\n${forcedEp} • ${forcedSeas}\n\nThis is an absolute banger from Fardin's collection! Want to know more about it? ⚡`
            : `Here's a random pick from Fardin's list:\n\n**${forcedTitle}**\n${forcedEp} • ${forcedSeas}\n\nGive it a watch if you haven't already! ⚡`;
          // Return fake response — no API call needed
          return Promise.resolve(quickAiReply(forcedMsg));
        }
      }

      // Rebuild the system prompt on every request, so late changes (like the visitor
      // signing in with Google and giving us their name) are picked up immediately.
      if (body.messages[0]?.role === 'system') {
        // pass the visitor's message so plain small talk can skip the 260-title roster
        body.messages[0].content = getSystemPrompt(userMsg) + (extraInfo || '');
        options.body = JSON.stringify(body);
      }

    } catch (e) {
      console.log('AI context error:', e);
    }
  }

  return originalFetch.apply(this, args);
};

// ===== CLEAR CHAT HISTORY - UPDATED =====
function clearChatHistory() {
  if (confirm('Clear chat history? This cannot be undone.')) {
    localStorage.removeItem(CHAT_STORAGE_KEY);
    chatMessages.innerHTML = '';
    chatHistory = [
      { role: "system", content: getSystemPrompt() }
    ];
    addMessage('Chat history has been cleared successfully!', 'bot');
  }
}



/* ══════════════════════════════════════
   🤖 SIDEBAR AI CHAT - SIMPLE & WORKING
══════════════════════════════════════ */

// Sidebar button click
document.addEventListener('click', function(e) {
  // AI Chat menu button
  if (e.target.closest('#aiChatMenuBtn')) {
    e.preventDefault();
    
    // Toggle sidebar visibility
    document.getElementById('sideBar')?.classList.remove('open');
    document.querySelector('.sidebar-overlay')?.classList.remove('active');
    
    // Chat bubble click handler
    document.querySelector('.chat-bubble')?.click();
  }
  
  // Close button click - manual close
  if (e.target.closest('.chat-sidebar .chat-close, .chat-sidebar #chatCloseBtn')) {
    setChatOpen(false);
  }
});

// ── Custom Tour Guide ──
(function () {
  var tourActive = false;
  var currentStep = 0;
  var tourSteps;
  var overlay, highlight, tooltip, arrow, autoCloseTimer, autoCloseCount;
  var closeBtn, titleEl, descEl, progressEl, prevBtn, nextBtn, skipBtn, autoBtn;
  /* the auto walk: when the visitor wants it, the guide moves on by himself */
  var autoTour = false;
  var autoTimer = null;
  var AUTO_DELAY = 3500;
  var AUTO_KEY = 'fardin_tour_auto';
  var guideDoll, guideEyes, guideForm, barEl;
  var baseGaze = { x: 0, y: 0 };
  var mascot = null, mascotLoading = null, lastStepRect = null;
  var bubbleSide = -1;
  var MASCOT_SRC = './guide-mascot.js?v=20261110e';

  function applyGaze(x, y) {
    if (!guideEyes) return;
    guideEyes.style.setProperty('--td-ex', x.toFixed(2) + 'px');
    guideEyes.style.setProperty('--td-ey', y.toFixed(2) + 'px');
  }

  /* ── full-screen 3D mascot ──────────────────────────────────────────
     The tour guide is a WebGL figure that stands on top of the page (not
     inside a card): she walks toward each highlighted element, points at
     it, and the tour bubble is pinned above her head. The old in-card doll
     stays as a fallback until the engine is ready / if WebGL is missing. */
  function loadMascot() {
    if (mascot || mascotLoading) return;
    mascotLoading = import(MASCOT_SRC)
      .then(function (mod) {
        return mod.createGuide({
          onAnchor: function (x, y) {
            if (tourActive) anchorBubble(x, y);
          },
          onModel: function () {
            /* The VRM can finish loading after the welcome step began —
               wave again so she greets the visitor when she appears. */
            if (!tourActive || currentStep !== 0) return;
            setTimeout(function () {
              if (tourActive && currentStep === 0 && mascot) mascot.wave();
            }, 250);
          }
        });
      })
      .then(function (api) {
        mascot = api;
        mascotLoading = null;
        if (tourActive) enableMascotMode();
        return api;
      })
      .catch(function () { mascotLoading = null; });
  }

  /* Pull the guide in while the page is idle, so clicking "Tour Guide"
     shows Komi right away. Cheap lines and data-saver are skipped. */
  function preloadMascotWhenIdle() {
    try {
      var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (c && (c.saveData || /slow-2g|2g/.test(c.effectiveType || ''))) return;
    } catch (e) {}
    loadMascot();
  }

  /* Wait for the VRM (up to ticks*100ms) before opening the tour, so the
     card and Komi appear together instead of the card showing up alone. */
  function waitForMascot(ticks, done) {
    var left = ticks || 0;
    var go = function () {
      if (tourActive) return;
      if (mascot || left <= 0) { done(); return; }
      left--;
      setTimeout(go, 100);
    };
    setTimeout(go, 200);
  }

  function enableMascotMode() {
    if (!tooltip || !mascot) return;
    tooltip.classList.add('tour-tooltip--mascot');
    document.body.classList.add('tour-mascot-on');
    if (lastStepRect) {
      mascot.show();
      mascot.setStep(lastStepRect, bubbleSide, {
        greet: currentStep === 0,
        bubbleH: tooltip.offsetHeight || 220
      });
    }
  }

  function anchorBubble(x, y) {
    if (!tooltip || !tourActive) return;
    if (!tooltip.classList.contains('tour-tooltip--mascot')) return;
    var tw = tooltip.offsetWidth || 360;
    var th = tooltip.offsetHeight || 180;
    var vw = window.innerWidth;
    var vh = window.innerHeight;

    /* Phones: pin the bubble to the top of the screen. Anchored above her
       head it covered the sidebar option she was explaining. The tail still
       points down toward her head. */
    if (vw < 768) {
      tooltip.classList.remove('tour-tooltip--below');
      tooltip.classList.remove('tour-tooltip--side');
      var top = 74;
      if (lastStepRect && lastStepRect.top < vh * 0.3) {
        top = Math.min(vh * 0.44, lastStepRect.bottom + 12);
      }
      top = Math.max(10, Math.min(vh - th - 10, top));
      var left = Math.max(8, (vw - tw) / 2);
      tooltip.style.left = Math.round(left) + 'px';
      tooltip.style.top = Math.round(top) + 'px';
      var tail = Math.max(22, Math.min(tw - 22, x - left));
      tooltip.style.setProperty('--tail-x', Math.round(tail) + 'px');
      return;
    }

    /* Sidebar steps: the menu is only 270px wide and the bubble is 380px,
       so anchoring the bubble to her head always covers menu names. Keep
       the bubble over the grid to the right of the menu, vertically centred
       on the highlighted option, with its tail pointing left at the option. */
    if (lastStepRect && lastStepRect.left < 300 && lastStepRect.width < 340) {
      tooltip.classList.remove('tour-tooltip--below');
      tooltip.classList.add('tour-tooltip--side');
      var bx = Math.max(294, Math.min(vw - tw - 10, lastStepRect.right + 14));
      var by = lastStepRect.top + lastStepRect.height / 2 - th / 2;
      by = Math.max(10, Math.min(vh - th - 10, by));
      tooltip.style.left = Math.round(bx) + 'px';
      tooltip.style.top = Math.round(by) + 'px';
      return;
    }
    tooltip.classList.remove('tour-tooltip--side');

    /* Desktop: keep the pointing arm visible — the bubble sits on the side
       away from whatever she is pointing at. When she has climbed up to a
       high target, the bubble flips below her head so it cannot cover the
       option she is explaining. */
    var shift = bubbleSide * Math.min(120, tw * 0.3);
    var targetCy = lastStepRect ? lastStepRect.top + lastStepRect.height / 2 : y;
    var below = targetCy < y - 4 && (y + 18 + th <= vh - 10);
    tooltip.classList.toggle('tour-tooltip--below', below);
    var dleft;
    if (below) {
      /* Below her head and fully to one side, so her body stays visible. */
      var wantLeft = bubbleSide < 0;
      var lx = x - tw - 28;
      var rx = x + 28;
      if (wantLeft && lx < 10 && rx + tw <= vw - 10) wantLeft = false;
      if (!wantLeft && rx + tw > vw - 10 && lx >= 10) wantLeft = true;
      dleft = wantLeft ? lx : rx;
      dleft = Math.max(10, Math.min(vw - tw - 10, dleft));
    } else {
      dleft = Math.max(10, Math.min(vw - tw - 10, x + shift - tw / 2));
    }
    var dtop = below ? y + 18 : Math.max(10, y - th - 18);
    tooltip.style.left = Math.round(dleft) + 'px';
    tooltip.style.top = Math.round(dtop) + 'px';
    tooltip.style.setProperty('--tail-x', Math.round(Math.max(20, Math.min(tw - 20, x - dleft))) + 'px');
  }

  /* A real 3D figure, built from depth layers — no avatar image anywhere. */
  var DOLL_HTML =
    '<div class="tour-doll" aria-hidden="true">' +
      '<div class="td-scene">' +
        '<div class="td-rig">' +
          '<div class="td-stage">' +
            '<div class="td-backhair"></div>' +
            '<div class="td-neck"></div>' +
            '<div class="td-body">' +
              '<span class="td-shirt"></span>' +
              '<span class="td-lapel td-lapel-l"></span>' +
              '<span class="td-lapel td-lapel-r"></span>' +
              '<span class="td-pin"></span>' +
              '<span class="td-ribbon"><i></i></span>' +
            '</div>' +
            '<div class="td-head">' +
              '<div class="td-face">' +
                '<span class="td-brow td-brow-l"></span>' +
                '<span class="td-brow td-brow-r"></span>' +
                '<span class="td-eyes">' +
                  '<span class="td-eye td-eye-l"><i class="td-iris"></i><i class="td-pupil"></i><i class="td-glint"></i><i class="td-lid"></i></span>' +
                  '<span class="td-eye td-eye-r"><i class="td-iris"></i><i class="td-pupil"></i><i class="td-glint"></i><i class="td-lid"></i></span>' +
                '</span>' +
                '<span class="td-blush td-blush-l"></span>' +
                '<span class="td-blush td-blush-r"></span>' +
                '<span class="td-mouth"></span>' +
              '</div>' +
            '</div>' +
            '<div class="td-crown"></div>' +
            '<div class="td-bangs">' +
              '<span class="td-bang-1"></span><span class="td-bang-2"></span><span class="td-bang-3"></span><span class="td-bang-4"></span><span class="td-bang-5"></span>' +
            '</div>' +
            '<div class="td-lock td-lock-l"></div>' +
            '<div class="td-lock td-lock-r"></div>' +
            '<div class="td-ahoge"></div>' +
            '<div class="td-rim"></div>' +
          '</div>' +
        '</div>' +
        '<div class="td-base"><i></i></div>' +
      '</div>' +
      '<div class="td-holo"></div>' +
    '</div>';

  function initTour() {
    overlay = document.createElement('div');
    overlay.className = 'tour-overlay';
    highlight = document.createElement('div');
    highlight.className = 'tour-highlight';
    tooltip = document.createElement('div');
    tooltip.className = 'tour-tooltip';
    tooltip.innerHTML =
      '<div class="tour-tooltip-inner">' +
        '<div class="tour-mascot-tag"><span>RAPAYEL</span><i>ALISA MIKHAILOVNA KUJOU</i></div>' +
        '<button class="tour-close-btn">&times;</button>' +
        '<div class="tour-guide">' +
          DOLL_HTML +
          '<svg class="tour-stickman" viewBox="0 0 40 56" aria-hidden="true">' +
            '<circle cx="20" cy="11" r="7" fill="none" stroke="#00E5FF" stroke-width="2.4"/>' +
            '<path d="M13 9.5h14M16 11h3M21 11h3" stroke="#00E5FF" stroke-width="1.6"/>' +
            '<path d="M13 6.5q7-6 14 0l2 1H11z" fill="#ff2d78"/>' +
            '<path d="M20 18v20M20 23l-9 8M20 23l9 8M20 38l-7 13M20 38l7 13" fill="none" stroke="#00E5FF" stroke-width="2.4" stroke-linecap="round"/>' +
          '</svg>' +
          '<div class="tour-guide-meta">' +
            '<span class="tour-guide-name">RAPAYEL</span>' +
            '<span class="tour-guide-form">ALISA MIKHAILOVNA KUJOU</span>' +
            '<span class="tour-guide-status"><i></i>Hologram online</span>' +
          '</div>' +
          '<span class="tour-guide-tag">GUIDE</span>' +
        '</div>' +
        '<div class="tour-bar"><span></span></div>' +
        '<div class="tour-title"></div>' +
        '<div class="tour-desc"></div>' +
        '<div class="tour-footer">' +
          '<span class="tour-progress"></span>' +
          '<div class="tour-buttons">' +
            '<button class="tour-btn tour-btn-auto" title="Let the guide walk by himself (3.5s per stop)">&#9654; AUTO</button>' +
            '<button class="tour-btn tour-btn-skip">Skip</button>' +
            '<button class="tour-btn tour-btn-prev">\u2190 Back</button>' +
            '<button class="tour-btn tour-btn-next">Next \u2192</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    arrow = document.createElement('div');
    arrow.className = 'tour-arrow';
    tooltip.appendChild(arrow);

    document.body.appendChild(overlay);
    document.body.appendChild(highlight);
    document.body.appendChild(tooltip);

    /* Clicking anywhere outside the popup closes the tour. The overlay covers
       the rest of the page while the tour is open, so the click does not also
       trigger whatever is underneath. */
    overlay.addEventListener('click', function () {
      if (!tourActive) return;
      clearInterval(autoCloseTimer);
      endTour();
    });

    closeBtn = tooltip.querySelector('.tour-close-btn');
    titleEl = tooltip.querySelector('.tour-title');
    descEl = tooltip.querySelector('.tour-desc');
    progressEl = tooltip.querySelector('.tour-progress');
    prevBtn = tooltip.querySelector('.tour-btn-prev');
    nextBtn = tooltip.querySelector('.tour-btn-next');
    skipBtn = tooltip.querySelector('.tour-btn-skip');
    autoBtn = tooltip.querySelector('.tour-btn-auto');
    guideDoll = tooltip.querySelector('.tour-doll');
    guideEyes = tooltip.querySelector('.td-eyes');
    guideForm = tooltip.querySelector('.tour-guide-form');
    barEl = tooltip.querySelector('.tour-bar span');

    /* live parallax: the figure turns toward the cursor, eyes follow. */
    tooltip.addEventListener('mousemove', function (e) {
      if (!guideDoll) return;
      var r = guideDoll.getBoundingClientRect();
      if (!r.width) return;
      var nx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 1.4)));
      var ny = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height * 1.4)));
      guideDoll.classList.add('td-live');
      guideDoll.style.setProperty('--td-ry', (nx * 26).toFixed(1) + 'deg');
      guideDoll.style.setProperty('--td-rx', (-ny * 14).toFixed(1) + 'deg');
      applyGaze(nx * 1.6, ny * 1.2);
    });
    tooltip.addEventListener('mouseleave', function () {
      if (!guideDoll) return;
      guideDoll.classList.remove('td-live');
      guideDoll.style.setProperty('--td-ry', '0deg');
      guideDoll.style.setProperty('--td-rx', '0deg');
      applyGaze(baseGaze.x, baseGaze.y);
    });

    closeBtn.addEventListener('click', function () { clearInterval(autoCloseTimer); endTour(); });
    prevBtn.addEventListener('click', function () { if (currentStep > 0) showStep(currentStep - 1); });
    nextBtn.addEventListener('click', function () {
      if (currentStep < tourSteps.length - 1) { showStep(currentStep + 1); }
      else { finishTour(); }
    });
    skipBtn.addEventListener('click', function () { clearInterval(autoCloseTimer); endTour(); });
    if (autoBtn) {
      autoBtn.addEventListener('click', function () {
        setAutoTour(!autoTour);
        if (autoTour) scheduleAutoStep();
      });
    }
  }

  /* Rapayel's body is a single fixed 3D figure — Alisa Mikhailovna Kujou.
     She never swaps avatars; the model itself reacts to each stop. */

  function burstConfetti() {
    var colors = ['#ffd166', '#ff6b9d', '#00e5ff', '#a78bfa', '#4ade80'];
    for (var i = 0; i < 30; i++) {
      var c = document.createElement('i');
      c.className = 'tour-confetti';
      c.style.left = (44 + Math.random() * 12).toFixed(1) + 'vw';
      c.style.top = (32 + Math.random() * 12).toFixed(1) + 'vh';
      c.style.background = colors[i % colors.length];
      c.style.setProperty('--dx', ((Math.random() - 0.5) * 70).toFixed(1) + 'vw');
      c.style.setProperty('--rot', (Math.random() * 720 - 360).toFixed(0) + 'deg');
      c.style.animationDelay = (Math.random() * 0.25).toFixed(2) + 's';
      document.body.appendChild(c);
      (function (el) { setTimeout(function () { el.remove(); }, 1900); })(c);
    }
  }

  function finishTour() {
    burstConfetti();
    clearInterval(autoCloseTimer);
    if (mascot) {
      mascot.celebrate();
      setTimeout(endTour, 750);
    } else {
      endTour();
    }
  }

  function showStep(index, attempt) {
    if (!tourActive || !tourSteps) return;
    var step = tourSteps[index];
    if (!step) { endTour(); return; }
    var el = typeof step.element === 'string' ? document.querySelector(step.element) : step.element;
    var preBox = el ? el.getBoundingClientRect() : null;
    if (!el || (!preBox.width && !preBox.height)) {
      /* Late-rendering sections (the now-strip, a page transition) get a
         short grace period before the step is skipped, so the tour always
         starts at the welcome card instead of jumping ahead. */
      attempt = attempt || 0;
      if (attempt < 6) {
        setTimeout(function () { showStep(index, attempt + 1); }, 300);
        return;
      }
      if (index < tourSteps.length - 1) { showStep(index + 1); return; }
      finishTour(); return;
    }

    currentStep = index;

    if (step.onHighlightStarted) step.onHighlightStarted(el, step);

    el.scrollIntoView({ behavior: 'auto', block: 'center' });

    var scheduleMeasure = function () {
      if (!tourActive) return;
      var rect = el.getBoundingClientRect();

      highlight.style.cssText =
        'display:block;position:fixed;z-index:100001;pointer-events:none;' +
        'border-radius:14px;box-shadow:0 0 0 9999px rgba(4,6,16,0.62),0 0 0 2px rgba(255,209,102,0.92),0 0 0 7px rgba(255,105,157,0.18),0 0 46px 10px rgba(255,209,102,0.38);' +
        'left:' + rect.left + 'px;top:' + rect.top + 'px;' +
        'width:' + rect.width + 'px;height:' + rect.height + 'px';
      overlay.style.display = 'block';
      overlay.style.pointerEvents = 'auto';

      var side = step.popover && step.popover.side || 'bottom';
      var align = step.popover && step.popover.align || 'center';

      titleEl.textContent = step.popover && step.popover.title || '';
      descEl.innerHTML = step.popover && step.popover.description || '';
      progressEl.textContent = (index + 1) + ' of ' + tourSteps.length;
      if (barEl) barEl.style.width = (((index + 1) / tourSteps.length) * 100).toFixed(1) + '%';

      /* Alisa reacts to every stop: a small hop, then she looks at the
         highlighted element instead of staring straight ahead. */
      if (guideDoll) {
        guideDoll.classList.remove('td-pop');
        void guideDoll.offsetWidth;
        guideDoll.classList.add('td-pop');
      }

      prevBtn.style.display = index === 0 ? 'none' : '';
      nextBtn.textContent = index === tourSteps.length - 1 ? '\uD83C\uDF89 Finish' : 'Next \u2192';
      skipBtn.style.display = index === 0 ? '' : 'none';
      if (index === 0) { skipBtn.textContent = 'Skip 15'; autoCloseCount = 15; }

      clearInterval(autoCloseTimer);
      /* the welcome card counts down to a skip - not in the auto walk,
         the guide is on his own there */
      if (index === 0 && !autoTour) {
        autoCloseTimer = setInterval(function () {
          autoCloseCount--;
          if (autoCloseCount <= 0) { clearInterval(autoCloseTimer); endTour(); return; }
          skipBtn.textContent = 'Skip ' + autoCloseCount;
        }, 1000);
      }

      /* the next stop arrives on its own when the auto walk is on */
      scheduleAutoStep();

      lastStepRect = rect;
      var targetCx = rect.left + rect.width / 2;
      bubbleSide = targetCx >= window.innerWidth * 0.5 ? -1 : 1;

      /* Show the card before measuring, so the mascot knows how tall the
         bubble is and can keep it on screen while walking up and down. */
      tooltip.style.display = 'block';
      var bubbleH = tooltip.offsetHeight || 220;

      if (mascot) {
        /* On a phone the bubble is pinned to the top, but for a target near
           the top it is pushed down. Tell her the real bubble top so she
           stops walking up into it. */
        var bubbleTop = 74;
        if (window.innerWidth < 768 && rect.top < window.innerHeight * 0.3) {
          bubbleTop = Math.min(window.innerHeight * 0.44, rect.bottom + 12);
        }
        mascot.show();
        mascot.setStep(rect, bubbleSide, { greet: index === 0, bubbleH: bubbleH, bubbleTop: bubbleTop });
      }

      if (mascot && tooltip.classList.contains('tour-tooltip--mascot')) {
        var hp = mascot.headScreen();
        anchorBubble(hp.x, hp.y);
      } else {
        tooltip.style.left = '-9999px';
        tooltip.style.top = '-9999px';
        positionTooltip(rect, side, align);
      }

      /* eyes track the spotlight target for this step */
      if (guideDoll) {
        var dr = guideDoll.getBoundingClientRect();
        if (dr.width) {
          baseGaze = {
            x: Math.max(-1.5, Math.min(1.5, (rect.left + rect.width / 2 - (dr.left + dr.width / 2)) / 260)),
            y: Math.max(-1.3, Math.min(1.3, (rect.top + rect.height / 2 - (dr.top + dr.height / 2)) / 280))
          };
          applyGaze(baseGaze.x, baseGaze.y);
        }
      }
    };

    /* The slide-in sidebar is the only animated target: it takes ~300ms
       to slide, and rAF may wait for the next frame, so measure after the
       animation has finished. The highlight, the bubble side and where
       she stands all come from this one rect — measuring mid-slide puts
       Home off-screen and she ends up pointing off the left edge. */
    if (step.sidebarTransition) {
      setTimeout(scheduleMeasure, 500);
    } else {
      requestAnimationFrame(scheduleMeasure);
    }
  }

  function positionTooltip(rect, side) {
    var tt = tooltip;
    var tw = tt.offsetWidth;
    var th = tt.offsetHeight;
    var gap = 14;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var minSpace = 220;
    if (side === 'right' && rect.right + gap + minSpace > vw) side = 'bottom';
    if (side === 'left' && rect.left - gap - minSpace < 0) side = 'bottom';
    if (side === 'top' && rect.top - gap - 200 < 0) side = 'bottom';
    var left, top;

    arrow.className = 'tour-arrow';

    switch (side) {
      case 'top':
        left = rect.left + rect.width / 2 - tw / 2;
        top = rect.top - th - gap;
        arrow.className += ' tour-arrow-down';
        break;
      case 'left':
        left = rect.left - tw - gap;
        top = rect.top + rect.height / 2 - th / 2;
        arrow.className += ' tour-arrow-right';
        break;
      case 'right':
        left = rect.right + gap;
        top = rect.top + rect.height / 2 - th / 2;
        arrow.className += ' tour-arrow-left';
        break;
      default: // bottom
        left = rect.left + rect.width / 2 - tw / 2;
        top = rect.bottom + gap;
        arrow.className += ' tour-arrow-up';
        break;
    }

    if (left < 10) left = 10;
    if (left + tw > vw - 10) left = vw - tw - 10;
    if (top < 10) top = 10;
    if (top + th > vh - 10) top = vh - th - 10;

    if (left + tw > rect.left && left < rect.right && top + th > rect.top && top < rect.bottom) {
      var fallback = side === 'left' || side === 'right' ? 'top' : 'bottom';
      arrow.className = 'tour-arrow';
      switch (fallback) {
        case 'top':
          left = rect.left + rect.width / 2 - tw / 2;
          top = rect.top - th - gap;
          arrow.className += ' tour-arrow-down';
          break;
        default:
          left = rect.left + rect.width / 2 - tw / 2;
          top = rect.bottom + gap;
          arrow.className += ' tour-arrow-up';
          break;
      }
      if (left < 10) left = 10;
      if (left + tw > vw - 10) left = vw - tw - 10;
      if (top < 10) top = 10;
      if (top + th > vh - 10) top = vh - th - 10;
    }

    tt.style.left = Math.round(left) + 'px';
    tt.style.top = Math.round(top) + 'px';
  }

  /* ── the auto walk ──────────────────────────────────────────────
     The visitor can let the guide walk by himself: every stop gets 3.5
     seconds and then the next one starts on its own. The choice is
     remembered, so the next tour walks by itself too. */
  function clearAutoStep() {
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
    if (autoBtn) autoBtn.classList.remove('is-running');
  }

  function scheduleAutoStep() {
    clearAutoStep();
    if (!autoTour || !tourActive || !tourSteps) return;
    if (autoBtn) {
      autoBtn.classList.remove('is-running');
      void autoBtn.offsetWidth;      /* restart the little countdown sweep */
      autoBtn.classList.add('is-running');
    }
    autoTimer = setTimeout(function () {
      autoTimer = null;
      if (!tourActive || !autoTour) return;
      if (currentStep < tourSteps.length - 1) showStep(currentStep + 1);
      else finishTour();
    }, AUTO_DELAY);
  }

  function setAutoTour(on) {
    autoTour = !!on;
    try { localStorage.setItem(AUTO_KEY, autoTour ? '1' : '0'); } catch (e) {}
    if (autoBtn) {
      autoBtn.classList.toggle('is-on', autoTour);
      autoBtn.innerHTML = autoTour ? '&#10073;&#10073; AUTO' : '&#9654; AUTO';
      autoBtn.title = autoTour
        ? 'The guide walks by himself - click to stop him'
        : 'Let the guide walk by himself (3.5s per stop)';
    }
    if (autoTour) scheduleAutoStep();
    else clearAutoStep();
  }

  function endTour() {
    tourActive = false;
    clearAutoStep();
    overlay.style.display = 'none';
    overlay.style.pointerEvents = 'none';
    highlight.style.display = 'none';
    tooltip.style.display = 'none';
    tooltip.classList.remove('tour-tooltip--mascot');
    document.body.classList.remove('tour-mascot-on');
    if (mascot) mascot.hide();
    closeMenu();
  }

  function startTour() {
    if (!tooltip) initTour();
    if (location.pathname.indexOf('/home') === -1 && typeof goHome === 'function') goHome();
    var wasActive = tourActive;
    tourActive = true;
    /* the visitor's choice from last time: the guide walks by himself.
       A restart while the tour is already running keeps the current choice. */
    if (!wasActive) {
      var storedAuto = false;
      try { storedAuto = localStorage.getItem(AUTO_KEY) === '1'; } catch (e) {}
      autoTour = false;
      setAutoTour(storedAuto);
    }
    currentStep = 0;
    tourSteps = initSteps();
    closeMenu();
    loadMascot();
    if (mascot) {
      tooltip.classList.add('tour-tooltip--mascot');
      document.body.classList.add('tour-mascot-on');
    }
    setTimeout(function () { showStep(0); }, 300);
  }

  function initSteps() {
    return [
      {
        element: '.heading-glitch',
        guide: 'Zero Two',
        popover: { title: '\uD83D\uDC4B I\'m Rapayel', description: 'Welcome to <strong>Fardin\'s Anime Hub</strong> \u2014 your personal anime collection dashboard. I\'m Rapayel, your guide. I\'ll walk beside every feature and point at it with my stick.<br><br>You can replay this tour anytime from <strong>sidebar \u2192 Tour Guide</strong>.', side: 'bottom' }
      },
      {
        element: '#accountBtn',
        guide: 'Komi',
        popover: { title: '🔐 Sign in (optional)', description: 'Tap <strong>Sign in</strong> here to log in with Google, or with an email and password. An account is what saves things to the cloud: <strong>your wish list, your game scores and the leaderboards, hot takes and the AI chat history</strong>.<br><br>Browsing, searching, the tour and every game screen work without it — but a score only reaches the board when you are signed in.', side: 'bottom' }
      },
      {
        element: '#topNotifBtn',
        guide: 'Komi',
        popover: { title: '🔔 Notifications', description: 'This bell is your notification center. A red badge shows how many messages are unread. Open it to read welcome messages, new anime card alerts, announcements from Fardin, and answers to your game challenges.<br><br>You can <strong>Reply</strong> under a notification (it goes to Fardin on Telegram), <strong>Delete</strong> it, or wait for the live popup — a quick game-style toast appears in the top corner and closes itself after 3 seconds.', side: 'bottom' }
      },
      {
        element: '#nowStrip',
        guide: 'Frieren',
        popover: { title: '\u25B6 Currently Watching & Reading', description: 'This strip shows what Fardin is watching and reading right now, pulled from his own tracker.', side: 'bottom' }
      },
      {
        element: '#searchBox',
        guide: 'Fern',
        popover: { title: '\uD83D\uDD0D Quick Search', description: 'Type any anime name here to instantly filter the entire collection. No page reload needed!', side: 'bottom' }
      },
      {
        element: '.filter-section',
        guide: 'Marin Kitagawa',
        popover: { title: '\uD83C\uDFF7\uFE0F Genre Filter', description: 'Click any genre pill to filter anime by category \u2014 Action, Comedy, Romance, Isekai, and more. Each shows the count!', side: 'bottom' }
      },
      {
        element: '#perfToggle',
        guide: 'Makima',
        popover: { title: '⚙️ Graphics Mode', description: 'Is the site lagging? Click here to switch between Advanced, High, Poor, or Low mode to control effects like thunder, sakura, and card animations.', side: 'bottom' }
      },
      {
        element: '#grid',
        guide: 'Hinata Hyuga',
        popover: { title: '\uD83D\uDCDA Total Cards', description: 'Browse all <strong>' + document.querySelectorAll('#grid .card').length + ' anime cards</strong> Fardin has watched. Click any card to flip it and see details.', side: 'top' },
        onHighlightStarted: function () { var _c = document.querySelector('.card'); if (_c) { setTimeout(function() { _c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50); } }
      },
      {
        element: '.menu-btn',
        guide: 'Emilia',
        popover: { title: '\uD83D\uDCCC Sidebar Menu', description: 'Click the hamburger menu to open the sidebar. Let\'s look at what\'s inside!', side: 'bottom' },
        onHighlightStarted: function () { closeMenu(); }
      },
      {
        element: '#homeLink',
        guide: 'Asuna Yuuki',
        popover: { title: '\uD83C\uDFE0 Home', description: 'Returns to the main anime grid anytime. Your home base!', side: 'right' },
        onHighlightStarted: function () { openMenu(); },
        sidebarTransition: true
      },
      {
        element: '#topFiveSideBtn',
        guide: 'Erza Scarlet',
        popover: { title: '\uD83C\uDFC6 Top 5 Picks', description: 'See the top 5 anime recommendations by genre \u2014 Action, Isekai, Romcom, and more!', side: 'right' }
      },
      {
        element: '#duel-nav-link',
        guide: 'Mikasa Ackerman',
        popover: { title: '\u2694\uFE0F Anime Duel', description: 'Battle two anime head-to-head! Compare ratings and see which one wins. A fun way to discover top-rated shows.', side: 'right' }
      },
      {
        element: '#hotTakesBtn',
        guide: 'Power',
        popover: { title: '\uD83D\uDD25 Hot Takes', description: 'Share your hot takes on any anime! Post comments and see what others think in real-time.', side: 'right' }
      },
      {
        element: '#gamesHubLink',
        guide: 'Raphtalia',
        popover: { title: '🎮 Anime Web Games', description: 'Play a collection of anime games built from this list - guess titles, read clues, challenge friends and climb the leaderboards!', side: 'right' }
      },
      {
        element: '#animeQuestBtn',
        guide: 'Chika Fujiwara',
        popover: { title: '\uD83C\uDFAE Anime Quest', description: 'Test your anime knowledge! Pick your favorite series, choose a difficulty, and answer 10 trivia questions. Earn ranks from F to SSS and download your certificate!', side: 'right' }
      },
      {
        element: '#tierNavBtn',
        guide: 'Momo Ayase',
        popover: { title: '🅢 Tier List Maker', description: 'Rank every anime into S/A/B/C/D tiers. Drag titles, rename tiers, auto-rank by rating, and export a shareable PNG.', side: 'right' }
      },
      {
        element: '#aiChatMenuBtn',
        guide: 'Alya',
        popover: { title: '\uD83E\uDD16 AI Anime Discussion', description: 'Open the AI chat from the sidebar to discuss any anime, get recommendations and ask questions about the hub.', side: 'right' }
      },
      {
        element: 'nav.side-nav a[onclick*="showAllAwardWinners"]',
        guide: 'Maomao',
        popover: { title: '\uD83C\uDFC5 Anime of the Year', description: 'See Crunchyroll\'s Anime of the Year winners from 2017 to 2026, filtered from Fardin\'s list.', side: 'right' }
      },
      {
        element: 'nav.side-nav a[onclick*="openWaifus"]',
        guide: 'Momo Ayase',
        popover: { title: '\uD83D\uDC95 Find Your Waifus', description: 'A gallery of beloved anime characters with flip cards. Search by name or series!', side: 'right' }
      },
      {
        element: '#wishlistBtn',
        guide: 'Alyssa',
        popover: { title: 'Wish List', description: 'Log in, then tap the <strong>heart</strong> on any card to save it. Your list lives in <strong>Available, Ongoing, Pending</strong> and <strong>Re-watch</strong> \u2014 add anime by URL and track what to watch next!', side: 'right' }
      },
      {
        element: 'nav.side-nav a[onclick*="openRandomPick"]',
        guide: 'Akari Watanabe',
        popover: { title: '\uD83C\uDFA8 Random Pick by Mood', description: 'Choose your mood \u2014 Funny, Sad, Romantic, Dark & more! We\'ll pick a matching anime just for your vibe.', side: 'right' }
      },
      {
        element: 'nav.side-nav a[onclick*="showDuelLeaderboard"]',
        guide: 'Mikasa Ackerman',
        popover: { title: '\uD83C\uDFC6 Duel Leaderboard', description: 'See every anime duel result \u2014 wins, losses and the current champions across the hub.', side: 'right' }
      },
      {
        element: 'nav.side-nav a[onclick*="openSuggestion"]',
        guide: 'Hori Kyouko',
        popover: { title: '\uD83D\uDCA1 Drop Suggestion', description: 'Have an anime you think Fardin should watch? Drop your suggestion here!', side: 'right' },
        onHighlightStarted: function () { if (!sideMenu || !sideMenu.classList.contains('open')) openMenu(); }
      },
      {
        element: '#analysisSideBtn',
        guide: 'Maki Zenin',
        popover: { title: '\uD83D\uDCC8 Analysis', description: 'Interactive pie charts and bar charts for genre distribution, OTT platforms, studios, episodes, and ratings.', side: 'right' }
      },
      {
        element: '#topSecretsBtn',
        guide: 'C.C.',
        popover: { title: '\uD83D\uDD10 Top Secrets', description: 'Hidden resource guide! Get download sites, streaming platforms, and pro tips for watching anime.', side: 'right' }
      },
      {
        element: '#tourGuideBtn',
        guide: 'Rapayel',
        popover: { title: '\uD83E\uDDED Tour Guide', description: 'Replay this walkthrough anytime from here \u2014 Rapayel will show you around the hub again.', side: 'right' }
      },
      {
        element: '#installAppBtn',
        guide: 'Noelle Silva',
        popover: { title: '\u2B07 Install App', description: 'Install Fardin\'s Anime Hub as a standalone app on your device for quick access anytime! Works like a native app.', side: 'right' }
      },
      {
        element: 'nav.side-nav a[onclick*="openOwnerInfo"]',
        guide: 'Rapayel',
        popover: { title: '\uD83D\uDC64 Owner Info', description: 'Meet the owner — Fardin Ahmed Tasfin — with links to socials and contact.', side: 'right' }
      },
      {
        element: '#chatBubble',
        guide: 'Alya',
        popover: { title: '\uD83E\uDD16 AI Chat', description: 'Chat with Fardin\'s personal AI assistant! Ask about any anime, get recommendations, or just have fun.', side: 'left' },
        onHighlightStarted: function () { closeMenu(); }
      },
    ];
  }

  document.addEventListener('keydown', function (e) {
    if (!tourActive) return;
    if (e.key === 'Escape') { clearInterval(autoCloseTimer); endTour(); }
    else if (e.key === 'ArrowRight' || e.key === 'Enter') {
      if (currentStep < tourSteps.length - 1) showStep(currentStep + 1);
      else finishTour();
    }
    else if (e.key === 'ArrowLeft') { if (currentStep > 0) showStep(currentStep - 1); }
  });

  var tourBtn = document.getElementById('tourGuideBtn');
  if (tourBtn) {
    /* Start fetching the VRM as soon as the visitor shows intent, so Komi
       is already there when the welcome card appears. */
    tourBtn.addEventListener('pointerenter', loadMascot, { passive: true });
    tourBtn.addEventListener('focus', loadMascot);
    tourBtn.addEventListener('click', function (e) {
      e.preventDefault();
      goHome();
      loadMascot();
      /* give her a moment to materialise (the summoning ring shows meanwhile) */
      waitForMascot(15, startTour);
    });
  }

  /* The VRM file itself is already being downloaded (the <link rel=preload>
     in the head), so importing the guide module early costs almost nothing
     and by the time anyone taps "Tour Guide" Komi is already there. */
  setTimeout(preloadMascotWhenIdle, 700);

  var p = window.location.pathname.replace(/\/+$/, '');
  var forceTour = /[?&]tour=1\b/.test(window.location.search);
  if (forceTour) {
    localStorage.setItem('fardin_tour_done', '1');
    loadMascot();
    waitForMascot(30, startTour);
  } else if (!localStorage.getItem('fardin_tour_done') && (p.endsWith('/home') || p.endsWith('/my-anime-list') || p === '' || p === '/')) {
    localStorage.setItem('fardin_tour_done', '1');
    loadMascot();
    /* the tour opens with Komi already standing there */
    waitForMascot(30, startTour);
  }

  /* small public surface for debugging / manual replay */
  window.__tour = {
    start: startTour,
    end: endTour,
    auto: function (on) { setAutoTour(on === undefined ? !autoTour : !!on); if (autoTour) scheduleAutoStep(); return autoTour; },
    isAuto: function () { return autoTour; },
    next: function () { if (tourActive && currentStep < tourSteps.length - 1) showStep(currentStep + 1); },
    prev: function () { if (tourActive && currentStep > 0) showStep(currentStep - 1); }
  };
  window.__tourDebug = function () {
    return {
      active: tourActive,
      step: currentStep,
      steps: tourSteps ? tourSteps.length : 0,
      mascot: !!mascot,
      loading: !!mascotLoading,
      ttStyle: tooltip ? tooltip.getAttribute('style') : null,
      ttDisplay: tooltip ? getComputedStyle(tooltip).display : null,
      ttRect: tooltip ? (function () { var r = tooltip.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })() : null,
      rect: lastStepRect ? { x: Math.round(lastStepRect.x), y: Math.round(lastStepRect.y), w: Math.round(lastStepRect.width), h: Math.round(lastStepRect.height) } : null
    };
  };

  // ========== Hot Takes ==========
  var ADMIN_NAME = 'Fardin';
  var LS_KEY = 'fardin_hot_takes';
  var USER_ID_KEY = 'fardin_uid';

  var myId = localStorage.getItem(USER_ID_KEY);
  if (!myId) {
    myId = 'u' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem(USER_ID_KEY, myId);
  }

  // A take written while signed in carries "|a" at the end of its id. That is
  // what draws the blue verified tick, and it survives the round-trip through
  // Supabase without needing a new column. Ownership checks still compare the
  // part before the pipe, so deleting your own take keeps working.
  function htOwnerId(v) { return String(v == null ? '' : v).split('|')[0]; }
  // is this browser signed in right now? the tick is stamped when a take is written
  function htSignedIn() {
    try { return !!(typeof AUTH_USER !== 'undefined' && AUTH_USER && AUTH_USER.id); } catch (e) { return false; }
  }
  // The blue tick now means "we know this person owns that address" - a code
  // they entered, or a provider (Google/GitHub) that confirmed it. A phone
  // login name is never confirmed, so it never earns the tick.
  function htVerified() {
    if (!htSignedIn()) return false;
    try { return !!(AUTH_USER && AUTH_USER.confirmed); } catch (e) { return false; }
  }
  function htTakeUserId() { return myId + (htVerified() ? '|a' : ''); }
  function htIsVerified(c) {
    return String((c && c._userId) || '').split('|').indexOf('a') !== -1;
  }

  var SUPABASE_URL = 'https://ldzlefdklcgvqcbqibtt.supabase.co';
  var SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkemxlZmRrbGNndnFjYnFpYnR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwMzk1OTAsImV4cCI6MjA5NjYxNTU5MH0.X3TGuLIpjrnPXMgCv4ZKIIjB6pItPgkdebf4JPdhuYs';

  function supabaseFetch(path, options) {
    options = options || {};
    return fetch(SUPABASE_URL + '/rest/v1/' + path, {
      ...options,
      headers: Object.assign({
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
        // the database checks this header to know who is writing - without it
        // nobody could ever delete their own take
        'x-device-id': myId
      }, options.headers || {})
    });
  }

  /* Retry wrapper with exponential backoff */
  function supabaseFetchWithRetry(path, options, maxRetries) {
    if (maxRetries === undefined) maxRetries = 2;
    var delay = 1000;
    function attempt(remaining) {
      return supabaseFetch(path, options).then(function(r) {
        if (!r.ok && remaining > 0 && r.status >= 500) {
          return new Promise(function(resolve) { setTimeout(resolve, delay); }).then(function() {
            delay *= 2; return attempt(remaining - 1);
          });
        }
        if (!r.ok) throw new Error('status ' + r.status);
        return r;
      }).catch(function(err) {
        if (remaining > 0) {
          return new Promise(function(resolve) { setTimeout(resolve, delay); }).then(function() {
            delay *= 2; return attempt(remaining - 1);
          });
        }
        throw err;
      });
    }
    return attempt(maxRetries);
  }

  function tsOf(c) {
    if (!c) return 0;
    if (c._ts) return c._ts;
    var t = c.createdAt ? new Date(c.createdAt).getTime() : 0;
    return isNaN(t) ? 0 : t;
  }

  // pinned takes sit on top; everything else stays newest-first
  function htOrder(a, b) {
    var pa = a && a.pinned ? 1 : 0;
    var pb = b && b.pinned ? 1 : 0;
    if (pa !== pb) return pb - pa;
    return tsOf(b) - tsOf(a);
  }

  // Always newest-first in storage AND on screen. The old code sorted only for
  // the render, so the array order and the visible order disagreed - which is
  // how a like could be written to the take below the one that was clicked.
  function loadComments() {
    var arr;
    try { arr = JSON.parse(localStorage.getItem(LS_KEY)) || []; }
    catch(e) { arr = []; }
    if (!Array.isArray(arr)) arr = [];
    arr = arr.filter(function (c) { return !htIsGone(c); });
    arr.sort(htOrder);
    return arr;
  }

  function saveComments(arr) {
    try {
      if (Array.isArray(arr)) arr.sort(function(a, b) { return tsOf(b) - tsOf(a); });
      localStorage.setItem(LS_KEY, JSON.stringify(arr));
    } catch(e) {}
  }

  function fmtCount(n) {
    n = Number(n) || 0;
    if (n < 1000) return String(n);
    return (n / 1000).toFixed(n < 10000 ? 1 : 0).replace(/\.0$/, '') + 'k';
  }

  // A take is found by its row id - or, before it ever reached the cloud, by the
  // fingerprint it was created with. Never by its position in an array.
  function findComment(all, target) {
    if (!target || !Array.isArray(all)) return { index: -1, item: null };
    var i;
    if (target.id != null) {
      for (i = 0; i < all.length; i++) {
        if (all[i] && all[i].id != null && String(all[i].id) === String(target.id)) return { index: i, item: all[i] };
      }
      return { index: -1, item: null };
    }
    var fp = (target._userId || '') + '|' + (target.createdAt || '');
    for (i = 0; i < all.length; i++) {
      if (all[i] && all[i].id == null && ((all[i]._userId || '') + '|' + (all[i].createdAt || '')) === fp) return { index: i, item: all[i] };
    }
    return { index: -1, item: null };
  }

  // comments keep their line breaks (the stylesheet renders them as normal text)
  function htText(s) {
    return escHtml(String(s == null ? '' : s)).replace(/\r\n?/g, '\n').replace(/\n/g, '<br>');
  }

  function htToast(title, msg, type) {
    if (typeof showToast === 'function') { showToast(escHtml(title), escHtml(msg), type || 'warning'); return; }
    try { alert(msg); } catch(e) {}
  }

  var htWarnedReadOnly = false;
  function htWarnReadOnly() {
    if (htWarnedReadOnly) return;
    htWarnedReadOnly = true;
    htToast('Not saved', 'The takes table is read-only right now, so that change could not be saved.', 'warning');
  }

  /* ── a take that will not delete ──
     The table only lets a device delete the rows it wrote itself, and the admin
     has to be able to remove anyone's. When the row survives the DELETE, a
     marker in the admin log hides it from every visitor - the same trick the
     game boards use, so no service key and no database work is needed. */
  var HT_REMOVED_K = 'take-removed';
  var htRemoved = null;               /* {"22": true} once the markers are read */

  function htReadRemoved() {
    if (htRemoved) return Promise.resolve(htRemoved);
    return fetch(SUPABASE_URL + '/rest/v1/commit_log?select=id,d&k=eq.' + HT_REMOVED_K + '&order=t.desc&limit=500', {
      headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }
    }).then(function (res) { return res.ok ? res.json() : []; })
      .catch(function () { return []; })
      .then(function (rows) {
        var out = {};
        (rows || []).forEach(function (r) {
          var m = /^id:(.+)$/.exec(String(r.d || ''));
          if (m) out[m[1]] = true;
        });
        htRemoved = out;
        return out;
      });
  }

  function htMarkRemoved(id) {
    return fetch(SUPABASE_URL + '/rest/v1/commit_log', {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json', Prefer: 'return=minimal'
      },
      body: JSON.stringify({ t: new Date().toISOString(), k: HT_REMOVED_K, ok: true, d: 'id:' + id })
    }).then(function (res) { return res.ok; }).catch(function () { return false; });
  }

  function htIsGone(row) {
    return !!(row && row.id != null && htRemoved && htRemoved[String(row.id)]);
  }

  // PATCH one take. Returns false when the row was not actually written - the
  // table being read-only used to fail silently while the screen still showed
  // the change, then quietly reverted 15 seconds later.
  function patchTake(id, body) {
    return supabaseFetchWithRetry('hot_takes?id=eq.' + id, { method: 'PATCH', body: JSON.stringify(body) }, 1)
      .then(function(r) { return r.json().catch(function() { return null; }); })
      .then(function(rows) {
        if (Array.isArray(rows) && rows.length === 0) { htWarnReadOnly(); return false; }
        return true;
      })
      .catch(function(err) {
        console.warn('Supabase write error:', err);
        htWarnReadOnly();
        return false;
      });
  }

  function togglePin(rendered) {
    var all = loadComments();
    var hit = findComment(all, rendered);
    if (hit.index < 0) return;
    var item = hit.item;
    item.pinned = !item.pinned;
    saveComments(all);
    renderFeed(all);          // pinned takes jump to the top right away
    htToast(item.pinned ? 'Pinned \uD83D\uDCCC' : 'Unpinned', item.pinned ? 'This take now sits on top.' : 'Back in date order.', 'info');
    if (item.id == null) return;   // local-only take: nothing to patch yet
    patchTake(item.id, { pinned: !!item.pinned }).then(function (ok) {
      if (!ok) {                  // the write did not land -> put it back
        var all2 = loadComments();
        var hit2 = findComment(all2, rendered);
        if (!hit2.item) return;
        hit2.item.pinned = !hit2.item.pinned;
        saveComments(all2);
        renderFeed(all2);
      }
    });
  }

  function deleteTake(take) {
    if (!take || take.id == null) return;
    supabaseFetchWithRetry('hot_takes?id=eq.' + take.id, { method: 'DELETE' }, 1)
      .then(function(r) { return r.json().catch(function() { return null; }); })
      .then(function(rows) {
        /* the row really went - this device wrote it */
        if (Array.isArray(rows) && rows.length > 0) return true;
        /* it is somebody else's take: hide it with a marker instead */
        return htMarkRemoved(take.id);
      })
      .then(function(ok) {
        if (!ok) throw new Error('take still there');
        if (!htRemoved) htRemoved = {};
        htRemoved[String(take.id)] = true;
        htToast('Deleted', 'That take is gone from the feed.', 'info');
      })
      .catch(function(err) {
        console.warn('Supabase delete error:', err);
        htWarnReadOnly();
        var back = loadComments();
        back.push(take);
        saveComments(back);
        renderFeed(back);
      });
  }

  // ── admin: give anybody a different face ────────────────────────────────
  // The face lives on the row itself (take.avatar / reply.avatar), so a pick
  // made here is what every visitor sees - not just this browser.
  function htAvatarChoices() {
    var list = [
      { id: 'site:admin', label: 'LOGO' },
      { id: 'site:photo', label: 'PHOTO' }
    ];
    var keys = Object.keys(AVATAR_PRESETS);
    for (var i = 0; i < keys.length; i++) {
      var p = AVATAR_PRESETS[keys[i]] || {};
      list.push({ id: 'preset:' + keys[i], label: String(p.label || keys[i]).toUpperCase() });
    }
    return list;
  }

  function htCloseAvatarPicker() {
    var old = document.getElementById('htAvatarPicker');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function htOpenAvatarPicker(opt) {
    opt = opt || {};
    htCloseAvatarPicker();
    var ov = document.createElement('div');
    ov.id = 'htAvatarPicker';
    ov.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;' +
      'background:rgba(3,3,8,.8);display:flex;align-items:center;justify-content:center;padding:16px;';

    var tiles = '';
    var choices = htAvatarChoices();
    for (var i = 0; i < choices.length; i++) {
      var o = choices[i];
      var on = String(opt.current || '') === o.id;
      tiles += '<button type="button" data-avopt="' + escHtml(o.id) + '" title="' + escHtml(o.label) + '" ' +
        'style="background:rgba(255,255,255,.04);border:1px solid ' + (on ? '#ffd700' : 'rgba(255,255,255,.16)') + ';' +
        'border-radius:12px;padding:8px 9px 6px;display:flex;flex-direction:column;align-items:center;gap:6px;' +
        'cursor:pointer;color:' + (on ? '#ffd700' : '#9a9aab') + ';font-size:9px;letter-spacing:.6px;font-weight:700;">' +
        htAvatarHtml(o.id, null, 34) +
        '<span>' + escHtml(o.label) + '</span>' +
      '</button>';
    }

    ov.innerHTML = '<div style="width:min(540px,100%);max-height:88vh;overflow:auto;background:#0a0a0f;' +
      'border:1px solid rgba(255,215,0,.32);border-radius:16px;padding:18px;box-shadow:0 24px 70px rgba(0,0,0,.65);">' +
      '<div style="font-family:Orbitron,sans-serif;font-size:13px;font-weight:700;color:#ffd700;letter-spacing:1px;">' +
        '\uD83D\uDDC0 AVATAR \u2014 ' + escHtml(String(opt.name || 'this person')) + '</div>' +
      '<div style="font-size:10.5px;line-height:1.7;color:#8a8a99;margin:7px 0 14px;">' +
        'Pick a face for this person. It is written to the takes table, so every visitor sees it \u2014 ' +
        'not only this browser.</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:9px;">' + tiles + '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:16px;">' +
        '<button type="button" id="htAvUpload" style="padding:9px 13px;background:transparent;border:1px solid rgba(255,255,255,.2);' +
          'border-radius:10px;color:#c9c9d6;font-size:11px;letter-spacing:1px;cursor:pointer;">\uD83D\uDCF7 UPLOAD</button>' +
        '<input type="file" id="htAvFile" accept="image/*" style="display:none;">' +
        '<button type="button" id="htAvAuto" style="padding:9px 13px;background:transparent;border:1px solid rgba(255,255,255,.2);' +
          'border-radius:10px;color:#c9c9d6;font-size:11px;letter-spacing:1px;cursor:pointer;">\u21BA AUTO</button>' +
        '<span style="flex:1;min-width:8px;"></span>' +
        '<button type="button" id="htAvCancel" style="padding:9px 15px;background:transparent;border:1px solid rgba(255,255,255,.18);' +
          'border-radius:10px;color:#c9c9d6;font-size:11px;letter-spacing:1px;cursor:pointer;">CANCEL</button>' +
      '</div>' +
    '</div>';

    document.body.appendChild(ov);

    ov.addEventListener('click', function (e) { if (e.target === ov) htCloseAvatarPicker(); });
    var btns = ov.querySelectorAll('[data-avopt]');
    for (var b = 0; b < btns.length; b++) {
      btns[b].addEventListener('click', function (e) {
        e.stopPropagation();
        var val = this.getAttribute('data-avopt');
        htCloseAvatarPicker();
        if (typeof opt.onPick === 'function') opt.onPick(val);
      });
    }
    ov.querySelector('#htAvCancel').addEventListener('click', function () { htCloseAvatarPicker(); });
    ov.querySelector('#htAvAuto').addEventListener('click', function () {
      htCloseAvatarPicker();
      if (typeof opt.onPick === 'function') opt.onPick('');
    });
    ov.querySelector('#htAvUpload').addEventListener('click', function () {
      var f = ov.querySelector('#htAvFile');
      if (f) f.click();
    });
    ov.querySelector('#htAvFile').addEventListener('change', function () {
      var file = this.files && this.files[0];
      if (!file) return;
      if (!/^image\//i.test(file.type)) { htToast('Not an image', 'Pick a picture file.', 'warning'); return; }
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var max = 96;
          var scale = Math.min(1, max / Math.max(img.width || 1, img.height || 1));
          var w = Math.max(1, Math.round((img.width || 1) * scale));
          var h = Math.max(1, Math.round((img.height || 1) * scale));
          var cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          var url = '';
          try { url = cv.toDataURL('image/jpeg', 0.86); } catch (err) {}
          htCloseAvatarPicker();
          if (!url) { htToast('Could not read that', 'Try another picture.', 'warning'); return; }
          if (typeof opt.onPick === 'function') opt.onPick('img:' + url);
        };
        img.onerror = function () { htToast('Could not open that', 'Try another picture.', 'warning'); };
        img.src = String(reader.result || '');
      };
      reader.onerror = function () { htToast('Could not read that file', 'Try another picture.', 'warning'); };
      reader.readAsDataURL(file);
    });
  }

  // write a new face onto a take and push it to the cloud
  function htSetTakeAvatar(rendered, val) {
    var all = loadComments();
    var hit = findComment(all, rendered);
    if (hit.index < 0) return;
    var item = hit.item;
    var before = item.avatar || '';
    item.avatar = val;
    saveComments(all);
    renderFeed(all);
    htToast('Face changed', val ? 'Everyone sees the new one now.' : 'Back to the automatic face.', 'info');
    if (item.id == null) return;
    patchTake(item.id, { avatar: val || null }).then(function (ok) {
      if (ok) return;
      var all2 = loadComments();
      var hit2 = findComment(all2, rendered);
      if (!hit2.item) return;
      hit2.item.avatar = before;
      saveComments(all2);
      renderFeed(all2);
    });
  }

  // same, but for one reply inside a take
  function htSetReplyAvatar(rendered, idx, val) {
    var all = loadComments();
    var hit = findComment(all, rendered);
    if (hit.index < 0) return;
    var item = hit.item;
    if (!item.replies || !item.replies[idx]) return;
    var before = item.replies[idx].avatar || '';
    item.replies[idx].avatar = val;
    saveComments(all);
    renderFeed(all);
    htToast('Face changed', val ? 'Everyone sees the new one now.' : 'Back to the automatic face.', 'info');
    if (item.id == null) return;
    patchTake(item.id, { replies: item.replies }).then(function (ok) {
      if (ok) return;
      var all2 = loadComments();
      var hit2 = findComment(all2, rendered);
      if (!hit2.item || !hit2.item.replies || !hit2.item.replies[idx]) return;
      hit2.item.replies[idx].avatar = before;
      saveComments(all2);
      renderFeed(all2);
    });
  }

  function toggleVote(target, type) {
    var likes = target.likes || (target.likes = []);
    var dislikes = target.dislikes || (target.dislikes = []);
    var li = likes.indexOf(myId);
    var di = dislikes.indexOf(myId);
    if (type === 'like') {
      if (li !== -1) likes.splice(li, 1);
      else { if (di !== -1) dislikes.splice(di, 1); likes.push(myId); }
    } else {
      if (di !== -1) dislikes.splice(di, 1);
      else { if (li !== -1) likes.splice(li, 1); dislikes.push(myId); }
    }
  }

  /* ── avatars ──────────────────────────────────────────────────────────────
     Every take gets a face: the preset its author picked, the photo from the
     account they signed in with, or one derived from their id so even anonymous
     takes look like somebody. Sizes are inline, so the stylesheet is untouched. */
  var HT_AVATAR_KEY = 'fardin_ht_avatar';
  var htPickedAvatar = '';
  try { htPickedAvatar = localStorage.getItem(HT_AVATAR_KEY) || ''; } catch (e) {}
  var htAvatarColumn = null;   // null = not checked yet, true/false after the probe
  var htPinnedColumn = null;   // same, for the pin column

  function htAttr(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function htAvatarOk(v) {
    v = String(v || '');
    if (/^preset:[a-z0-9-]+$/.test(v)) return !!AVATAR_PRESETS[v.slice(7)];
    return /^img:https:\/\/[^\s"'<>]{6,480}$/i.test(v);
  }

  function htAvatarHash(s) {
    s = String(s || 'anon');
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function htAutoPreset(seed) {
    var ids = Object.keys(AVATAR_PRESETS);
    return ids[htAvatarHash(seed) % ids.length];
  }

  // what this browser sends with its next take / reply
  function htMyAvatar() {
    if (htPickedAvatar === 'photo') return googleAvatarValue() || '';
    if (htPickedAvatar === 'auto' || !htPickedAvatar) return '';
    return htAvatarOk(htPickedAvatar) ? htPickedAvatar : '';
  }

  function htAvatarHtml(value, person, size) {
    size = size || 26;
    var v = htAvatarPickOk(value) ? String(value) : '';
    var seed = (person && (person._userId || person.userName)) || '';
    var box = 'width:' + size + 'px;height:' + size + 'px;border-radius:50%;display:inline-flex;' +
      'align-items:center;justify-content:center;overflow:hidden;flex:0 0 auto;vertical-align:middle;' +
      'margin-right:6px;border:1px solid rgba(199,125,255,0.5);';
    if (v === ADMIN_AVATAR) {
      return '<span style="' + box + 'background:transparent;" title="Fardin\u2019s Anime Hub">' +
        '<img src="' + ADMIN_AVATAR_SRC + '" alt="" data-av="1" ' +
        'style="width:100%;height:100%;object-fit:cover;display:block;">' +
      '</span>';
    }
    if (v === 'site:photo') {
      return '<span style="' + box + 'background:transparent;" title="Fardin">' +
        '<img src="' + ADMIN_PHOTO_SRC + '" alt="" data-av="1" ' +
        'style="width:100%;height:100%;object-fit:cover;display:block;">' +
      '</span>';
    }
    if (/^img:(https:|data:image\/)/i.test(v)) {
      var under = AVATAR_PRESETS[htAutoPreset(seed)];
      return '<span style="' + box + 'background:' + under.bg + ';" title="avatar">' +
        '<img src="' + htAttr(v.slice(4)) + '" alt="" loading="lazy" data-av="1" ' +
        'style="width:100%;height:100%;object-fit:cover;display:block;">' +
      '</span>';
    }
    var id = /^preset:/.test(v) ? v.slice(7) : htAutoPreset(seed);
    var p = AVATAR_PRESETS[id] || AVATAR_PRESETS.person;
    return '<span style="' + box + 'background:' + p.bg + ';border-color:' + p.border + ';" title="' + htAttr(p.label) + '">' +
      p.svg.replace('<svg', '<svg width="100%" height="100%"') +
    '</span>';
  }

  // a dead picture link hides itself instead of showing a broken-image icon
  function htWireAvatars(root) {
    if (!root) return;
    var imgs = root.querySelectorAll('img[data-av]');
    for (var i = 0; i < imgs.length; i++) {
      (function (im) { im.addEventListener('error', function () { im.style.display = 'none'; }); })(imgs[i]);
    }
  }

  // which optional columns exist yet? read one row instead of asking for a
  // missing column (that used to log a 400 in the console)
  function htProbeColumns() {
    if (htAvatarColumn !== null) return Promise.resolve({ avatar: htAvatarColumn, pinned: !!htPinnedColumn });
    return supabaseFetch('hot_takes?select=*&limit=1')
      .then(function (r) { return r.json().catch(function () { return null; }); })
      .then(function (rows) {
        if (!Array.isArray(rows)) { htAvatarColumn = false; htPinnedColumn = false; return { avatar: false, pinned: false }; }
        // empty table: cannot tell yet, and every write falls back safely
        var has = function (k) { return rows.length > 0 && Object.prototype.hasOwnProperty.call(rows[0], k); };
        htAvatarColumn = rows.length === 0 ? true : has('avatar');
        htPinnedColumn = rows.length === 0 ? true : has('pinned');
        return { avatar: htAvatarColumn, pinned: htPinnedColumn };
      })
      .catch(function () { htAvatarColumn = false; htPinnedColumn = false; return { avatar: false, pinned: false }; });
  }

  var VOTE_UP_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>';
  var VOTE_DOWN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10zM17 2h3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-3"/></svg>';
  // ---- the admin reply look (chosen in HTML/admin.html -> REPLY) ----------------
  // the gold shield stays the default, now with a soft glow; every alternative is
  // a plain string so the panel can swap it without touching a line of CSS
  var ADMIN_BADGES = {
    'shield': '<svg width="16" height="16" viewBox="0 0 64 64" fill="none" style="vertical-align:middle;"><path d="M32 6L8 18v12c0 18 10 28 24 28s24-10 24-28V18L32 6z" fill="#1a1a2e" stroke="#ffd700" stroke-width="3"/><path d="M22 32l7 7 13-13" stroke="#ffd700" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'shield-glow': '<svg width="16" height="16" viewBox="0 0 64 64" fill="none" style="vertical-align:middle;filter:drop-shadow(0 0 3px rgba(255,215,0,0.75));"><path d="M32 6L8 18v12c0 18 10 28 24 28s24-10 24-28V18L32 6z" fill="#1a1a2e" stroke="#ffd700" stroke-width="3"/><path d="M22 32l7 7 13-13" stroke="#ffd700" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'coin-gold': '<svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#ffd700"/><circle cx="12" cy="12" r="10.5" fill="none" stroke="#b8860b" stroke-width="1"/><text x="12" y="16.4" text-anchor="middle" font-size="13" font-weight="900" font-family="Arial,sans-serif" fill="#1a1a2e">F</text></svg>',
    'coin-blue': '<svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#1877F2"/><text x="12" y="16.4" text-anchor="middle" font-size="13" font-weight="900" font-family="Arial,sans-serif" fill="#fff">F</text></svg>',
    'check-gold': '<svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#ffd700"/><path d="M7.4 12.3l3.1 3.2 6.1-6.6" fill="none" stroke="#1a1a2e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'tick-blue': '<svg width="15" height="15" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="11" fill="#1877F2"/><path d="M7 12.4l3.2 3.2L17 8.6" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'star': '<svg width="16" height="16" viewBox="0 0 24 24"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z" fill="#ffd700"/></svg>',
    'crown': '<span style="font-size:13px;line-height:1;">\uD83D\uDC51</span>',
    'flame': '<span style="font-size:13px;line-height:1;">\uD83D\uDD25</span>',
    'bolt': '<span style="font-size:13px;line-height:1;">\u26A1</span>',
    'sparkle': '<span style="font-size:13px;line-height:1;">\u2728</span>',
    'gem': '<span style="font-size:13px;line-height:1;">\uD83D\uDC8E</span>',
    'sakura': '<span style="font-size:13px;line-height:1;">\uD83C\uDF38</span>'
  };
  var ADMIN_BADGE_DEFAULT = 'shield-glow';

  // every admin reply wears one of these faces - both files are small squares
  var ADMIN_AVATAR_SRC = 'Assets/admin-avatar.png';   // the character from the site logo
  var ADMIN_PHOTO_SRC = 'Assets/admin-photo.jpg';     // the real photo, cropped square
  var ADMIN_AVATAR = 'site:admin';
  var ADMIN_REPLY_KEY = 'fardin.admin.reply';

  // HTML/admin.html (REPLY tab) writes this key; the public page only ever reads it
  function htAdminCfg() {
    var cfg = { avatar: '', badge: '' };
    try {
      var o = JSON.parse(localStorage.getItem(ADMIN_REPLY_KEY) || '{}') || {};
      cfg.avatar = String(o.avatar || '');
      cfg.badge = String(o.badge || '');
    } catch (e) {}
    if (!ADMIN_BADGES[cfg.badge]) cfg.badge = ADMIN_BADGE_DEFAULT;
    return cfg;
  }
  function htAvatarPickOk(v) {
    v = String(v || '');
    if (/^site:(admin|photo)$/.test(v)) return true;
    if (/^img:data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(v)) return true;
    return htAvatarOk(v);
  }
  function htAdminAvatarValue() { return htAdminCfg().avatar || ADMIN_AVATAR; }
  function htAdminReplyAvatar(rep) {
    var v = String((rep && rep.avatar) || '');
    return htAvatarPickOk(v) ? v : htAdminAvatarValue();
  }
  function htAdminReplyBadge(rep) {
    var id = String((rep && rep.badge) || '');
    if (!ADMIN_BADGES[id]) id = htAdminCfg().badge;
    return ADMIN_BADGES[id] || ADMIN_BADGES[ADMIN_BADGE_DEFAULT];
  }

  // the blue tick for takes written by a signed-in account
  var VERIFIED_SVG = '<span title="Verified account" aria-label="Verified" style="display:inline-block;vertical-align:middle;margin-left:5px;line-height:0;">' +
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="11" fill="#1877F2"></circle>' +
      '<path d="M6.9 12.4l3.3 3.4 6.9-7.1" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"></path>' +
    '</svg></span>';

  // replies are written from admin mode, so they carry the admin sign
  function htIsAdminReply(rep) {
    try {
      if (rep && rep.admin) return true;
      var n = String((rep && rep.userName) || '').trim().toLowerCase();
      return !!n && n === String(ADMIN_NAME).trim().toLowerCase();
    } catch (e) { return false; }
  }

  function voteBtnHtml(kind, active, count, replyIdx) {
    var isUp = kind === 'up';
    return '<button class="ht-vote ht-vote-' + kind + (active ? ' ht-voted' : '') + '" type="button"' +
      ' data-type="' + (isUp ? 'like' : 'dislike') + '"' +
      (replyIdx !== undefined ? ' data-r="' + replyIdx + '"' : '') +
      ' title="' + (isUp ? 'Like' : 'Dislike') + '"' +
      ' aria-label="' + (isUp ? 'Like' : 'Dislike') + '"' +
      ' aria-pressed="' + (active ? 'true' : 'false') + '">' +
      (isUp ? VOTE_UP_SVG : VOTE_DOWN_SVG) + ' <span class="ht-vote-count">' + fmtCount(count) + '</span></button>';
  }

  function handleVote(rendered, btn) {
    var replyIdx = btn.dataset.r !== undefined ? parseInt(btn.dataset.r, 10) : -1;
    var type = btn.dataset.type;
    var all = loadComments();
    var hit = findComment(all, rendered);
    if (!hit.item) return;
    var parent = hit.item;
    var target = replyIdx >= 0 ? (parent.replies || [])[replyIdx] : parent;
    if (!target) return;

    toggleVote(target, type);
    saveComments(all);
    renderFeed(all);

    if (parent.id == null) return;   // never reached the cloud yet - nothing to patch
    var body = replyIdx >= 0
      ? { replies: parent.replies }
      : { likes: parent.likes, dislikes: parent.dislikes };

    patchTake(parent.id, body).then(function(ok) {
      if (ok) return;
      // the write never landed - undo it, so the screen tells the truth
      var all2 = loadComments();
      var hit2 = findComment(all2, rendered);
      if (!hit2.item) return;
      var t2 = replyIdx >= 0 ? (hit2.item.replies || [])[replyIdx] : hit2.item;
      if (!t2) return;
      toggleVote(t2, type);
      saveComments(all2);
      renderFeed(all2);
    });
  }

  function escHtml(s) {
    var d = document.createElement('div');
    d.appendChild(document.createTextNode(s));
    return d.innerHTML;
  }

  function formatTime(iso) {
    if (!iso) return '';
    var date = new Date(iso);
    if (isNaN(date)) return '';
    var now = new Date();
    var diff = Math.floor((now - date) / 1000);
    // the year always rides along, so a take cannot be mistaken for this year's
    var yr = ' \u00B7 ' + date.getFullYear();
    if (diff < 60) return 'just now' + yr;
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago' + yr;
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago' + yr;
    if (diff < 172800) return 'yesterday' + yr;
    var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var mon = months[date.getMonth()];
    var day = date.getDate();
    var h = date.getHours();
    var m = date.getMinutes();
    var ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return mon + ' ' + day + ', ' + date.getFullYear() + ' \u00B7 ' + (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ' ' + ampm;
  }

  var adminMode = false;
  var FEED = document.getElementById('htFeed');

  var adminBadge = null;
  var heading = document.querySelector('.hot-takes-heading');

  function setAdminMode(on) {
    adminMode = !!on;
    if (adminBadge) adminBadge.style.display = adminMode ? 'inline' : 'none';
    renderFeed(loadComments());
  }

  // Hot Takes has its own PIN; the main admin panel (114477) stays separate
  var HT_ADMIN_PIN = '112233';
  function htAdminPinCode() {
    return window.FardinPins ? window.FardinPins.get('hot_takes_pin', HT_ADMIN_PIN) : HT_ADMIN_PIN;
  }

  // a small PIN pad, styled inline (the Hot Takes stylesheet stays untouched)
  function htAskPin(onOk) {
    var old = document.getElementById('htPinOverlay');
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var ov = document.createElement('div');
    ov.id = 'htPinOverlay';
    ov.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(4,4,9,0.84);padding:18px;';

    var box = document.createElement('div');
    box.style.cssText = 'width:100%;max-width:340px;box-sizing:border-box;background:#12121a;border:1px solid rgba(255,215,0,0.38);border-radius:16px;padding:20px;box-shadow:0 24px 70px rgba(0,0,0,0.65);color:#f2f2f7;text-align:center;';
    box.innerHTML =
      '<div style="font-size:11px;letter-spacing:2.2px;color:#ffd700;font-weight:700;">\uD83D\uDD10 HOT TAKES \u00B7 ADMIN</div>' +
      '<div style="margin:10px 0 14px;font-size:12px;line-height:1.5;color:#b9b9c9;">Enter the admin PIN to unlock the pin, reply and delete tools.</div>' +
      '<input id="htPinInput" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="\u2022\u2022\u2022\u2022\u2022\u2022" style="width:100%;box-sizing:border-box;padding:11px 12px;background:#0a0a0f;border:1px solid rgba(255,215,0,0.35);border-radius:10px;color:#fff;font-size:22px;letter-spacing:8px;text-align:center;outline:none;font-family:monospace;">' +
      '<div id="htPinErr" style="height:16px;margin-top:8px;font-size:11px;letter-spacing:1.2px;color:#ff4d6d;"></div>' +
      '<div style="display:flex;gap:8px;">' +
        '<button id="htPinCancel" type="button" style="flex:1;padding:10px;background:transparent;border:1px solid rgba(255,255,255,0.18);border-radius:10px;color:#c9c9d6;font-size:12px;letter-spacing:1px;cursor:pointer;">CANCEL</button>' +
        '<button id="htPinGo" type="button" style="flex:1.4;padding:10px;background:#ffd700;border:1px solid #ffd700;border-radius:10px;color:#141400;font-weight:700;font-size:12px;letter-spacing:1px;cursor:pointer;">UNLOCK</button>' +
      '</div>';

    ov.appendChild(box);
    document.body.appendChild(ov);

    var inp = box.querySelector('#htPinInput');
    var err = box.querySelector('#htPinErr');
    if (window.FardinPinPad) {
      try {
        window.FardinPinPad.enhance([inp], { mount: box, before: err, accent: 'gold' });
      } catch (e) {}
    }
    var closed = false;

    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
    }
    function close() {
      if (closed) return;
      closed = true;
      if (ov.parentNode) ov.parentNode.removeChild(ov);
      document.removeEventListener('keydown', onKey, true);
    }
    function submit() {
      var val = String(inp.value || '').replace(/\D/g, '');
      if (val === htAdminPinCode()) {
        close();
        try { onOk(); } catch (e) {}
        return;
      }
      err.textContent = val ? 'WRONG PIN \u2014 TRY AGAIN' : 'ENTER THE 6-DIGIT PIN';
      inp.value = '';
      inp.focus();
      inp.style.borderColor = '#ff4d6d';
      setTimeout(function() { inp.style.borderColor = 'rgba(255,215,0,0.35)'; }, 900);
    }

    box.querySelector('#htPinCancel').addEventListener('click', close);
    box.querySelector('#htPinGo').addEventListener('click', submit);
    inp.addEventListener('input', function() {
      inp.value = inp.value.replace(/\D/g, '').slice(0, 6);
      err.textContent = '';
      if (inp.value.length === 6) submit();
    });
    inp.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
    });
    ov.addEventListener('click', function(e) { if (e.target === ov) close(); });
    document.addEventListener('keydown', onKey, true);
    setTimeout(function() { try { inp.focus(); } catch (e) {} }, 80);
  }

  if (heading) {
    heading.style.cursor = 'pointer';
    heading.title = '';
    adminBadge = document.createElement('span');
    adminBadge.style.cssText = 'display:none;margin-left:8px;vertical-align:middle;cursor:pointer;';
    adminBadge.innerHTML = '<svg width="22" height="22" viewBox="0 0 64 64" fill="none"><path d="M32 6L8 18v12c0 18 10 28 24 28s24-10 24-28V18L32 6z" fill="#1a1a2e" stroke="#ffd700" stroke-width="3"/><path d="M22 32l7 7 13-13" stroke="#ffd700" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    heading.appendChild(adminBadge);
    var clickCount = 0;
    var clickTimer = null;
    heading.addEventListener('click', function() {
      clickCount++;
      if (clickCount === 3) {
        clickCount = 0;
        clearTimeout(clickTimer);
        if (adminMode) {
          setAdminMode(false);
          htToast('Admin tools locked', 'Pin, reply and delete are hidden again.', 'info');
        } else {
          htAskPin(function() {
            setAdminMode(true);
            htToast('Admin tools unlocked', 'Pin, reply and delete are on.', 'info');
          });
        }
      } else {
        clearTimeout(clickTimer);
        clickTimer = setTimeout(function() { clickCount = 0; }, 500);
      }
    });
  }

  // relative times ("just now" -> "2m ago") keep ticking even on a poll where
  // the feed itself did not change and the re-render is skipped
  function htRefreshTimes() {
    var nodes = document.querySelectorAll('.ht-comment-time[data-t]');
    for (var i = 0; i < nodes.length; i++) {
      var txt = formatTime(nodes[i].getAttribute('data-t'));
      if (txt) nodes[i].textContent = (nodes[i].getAttribute('data-noclock') ? '' : '\uD83D\uDD52 ') + txt;
    }
  }

  var htLoading = false;
  function renderFeed(comments) {
    if (!FEED) return;
    // whatever is now on screen is the new baseline, so the next poll can tell
    // a real change from a repeat of what this tab already shows
    htLastSig = htSig(comments);
    FEED.innerHTML = '';
    if (!comments || comments.length === 0) {
      FEED.innerHTML = htLoading
        ? '<p class="ht-empty">Loading takes\u2026</p>'
        : '<p class="ht-empty">No takes yet. Be the first!</p>';
      return;
    }
    comments.sort(htOrder);
    for (var i = 0; i < comments.length; i++) {
      FEED.appendChild(renderCommentEl(comments[i]));
    }
  }

  function renderCommentEl(c) {
    var div = document.createElement('div');
    div.className = 'ht-comment';
    if (c.pinned) div.style.borderColor = 'rgba(255,215,0,0.3)';

    var canDelete = adminMode || htOwnerId(c._userId) === myId;

    var likes = c.likes || [];
    var dislikes = c.dislikes || [];
    var liked = likes.indexOf(myId) !== -1;
    var disliked = dislikes.indexOf(myId) !== -1;

    var pinned = !!c.pinned;
    var topHtml = '<div class="ht-comment-top">' +
      '<span class="ht-comment-user">' + htAvatarHtml(c.avatar, c, 26) + escHtml(c.userName || 'Anonymous') +
        (htIsVerified(c) ? VERIFIED_SVG : '') +
        (pinned ? '<span style="font-size:9px;font-weight:700;letter-spacing:1.2px;color:#ffd700;-webkit-text-fill-color:#ffd700;margin-left:8px;vertical-align:middle;">\uD83D\uDCCC PINNED</span>' : '') +
      '</span>' +
      '<span class="ht-comment-actions">' +
      (adminMode && htPinnedColumn ? '<button class="ht-reply-btn ht-pin-btn" type="button" title="' + (pinned ? 'Unpin this take' : 'Pin this take to the top') + '" aria-label="' + (pinned ? 'Unpin this take' : 'Pin this take') + '" aria-pressed="' + (pinned ? 'true' : 'false') + '">' + (pinned ? '\uD83D\uDCCC' : '\uD83D\uDCCD') + '</button>' : '') +
      (adminMode ? '<button class="ht-reply-btn" type="button" title="Reply as ' + escHtml(ADMIN_NAME) + '">\u21A9 Reply</button>' : '') +
      (adminMode ? '<button class="ht-av-btn" type="button" title="Change this avatar" aria-label="Change this avatar" style="background:rgba(199,125,255,.12);border:1.5px solid rgba(199,125,255,.25);border-radius:8px;color:#d0a0ff;font-size:11px;padding:5px 8px;letter-spacing:.5px;cursor:pointer;line-height:1;">\uD83D\uDDC0</button>' : '') +
      (canDelete ? '<button class="ht-del-btn" type="button" title="Delete this take" aria-label="Delete this take">\uD83D\uDDD1\uFE0F</button>' : '') +
      '</span>' +
    '</div>' +
    '<div class="ht-comment-text">' + htText(c.comment) + '</div>' +
    '<div class="ht-vote-row">' +
      voteBtnHtml('up', liked, likes.length) +
      voteBtnHtml('down', disliked, dislikes.length) +
    '</div>' +
    (c.createdAt ? '<div class="ht-comment-time" data-t="' + escHtml(c.createdAt) + '">\uD83D\uDD52 ' + formatTime(c.createdAt) + '</div>' : '');

    var repliesHtml = '';
    if (c.replies && c.replies.length > 0) {
      repliesHtml += '<div class="ht-replies">';
      for (var r = 0; r < c.replies.length; r++) {
        var rep = c.replies[r] || {};
        var rLikes = rep.likes || [];
        var rDislikes = rep.dislikes || [];
        var rLiked = rLikes.indexOf(myId) !== -1;
        var rDisliked = rDislikes.indexOf(myId) !== -1;
        repliesHtml += '<div class="ht-reply">' +
          '<div class="ht-reply-top"><span class="ht-reply-admin">' + htAvatarHtml(htIsAdminReply(rep) ? htAdminReplyAvatar(rep) : rep.avatar, rep, 18) + escHtml(rep.userName || ADMIN_NAME) + (htIsAdminReply(rep) ? '<span title="Admin" aria-label="Admin" style="display:inline-block;vertical-align:middle;margin-left:5px;">' + htAdminReplyBadge(rep) + '</span>' : '') + '</span>' +
          (adminMode ? '<button class="ht-reply-av" type="button" data-r="' + r + '" title="Change this avatar" aria-label="Change this avatar" style="background:none;border:none;cursor:pointer;font-size:12px;opacity:.55;padding:0 5px;">\uD83D\uDDC0</button>' : '') +
          (adminMode ? '<button class="ht-reply-del" type="button" data-r="' + r + '" title="Delete this reply" aria-label="Delete this reply">\uD83D\uDDD1\uFE0F</button>' : '') +
          '</div>' +
          '<div class="ht-reply-text">' + htText(rep.comment) + '</div>' +
          '<div class="ht-vote-row">' +
            voteBtnHtml('up', rLiked, rLikes.length, r) +
            voteBtnHtml('down', rDisliked, rDislikes.length, r) +
          '</div>' +
          (rep.createdAt ? '<div class="ht-comment-time" data-t="' + escHtml(rep.createdAt) + '" data-noclock="1">' + formatTime(rep.createdAt) + '</div>' : '') +
        '</div>';
      }
      repliesHtml += '</div>';
    }

    div.innerHTML = topHtml + repliesHtml;
    htWireAvatars(div);

    // every button re-finds its take by id in the live list - the old code used
    // the array position captured at render time, which is how a like could land
    // on the take below the one you clicked
    var voteBtns = div.querySelectorAll('.ht-vote');
    for (var v = 0; v < voteBtns.length; v++) {
      (function (btn) {
        btn.addEventListener('click', function () { handleVote(c, btn); });
      })(voteBtns[v]);
    }

    var delBtn = div.querySelector('.ht-del-btn');
    if (delBtn) delBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!confirm('Delete this take?')) return;
      var all = loadComments();
      var hit = findComment(all, c);
      if (hit.index < 0) return;
      var removed = all.splice(hit.index, 1)[0];
      saveComments(all);
      renderFeed(all);
      deleteTake(removed);
    });

    var pinBtn = div.querySelector('.ht-pin-btn');
    if (pinBtn) pinBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      togglePin(c);
    });

    var avBtn = div.querySelector('.ht-av-btn');
    if (avBtn) avBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      htOpenAvatarPicker({
        current: c.avatar,
        name: c.userName || 'this take',
        onPick: function (val) { htSetTakeAvatar(c, val); }
      });
    });

    var replyBtn = div.querySelector('.ht-reply-btn:not(.ht-pin-btn)');
    if (replyBtn) replyBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var existing = div.querySelector('.ht-reply-form');
      if (existing) { existing.remove(); return; }
      var form = document.createElement('div');
      form.className = 'ht-reply-form';
      form.innerHTML =
        '<textarea class="ht-reply-input" placeholder="Reply as ' + escHtml(ADMIN_NAME) + '..." maxlength="500"></textarea>' +
        '<button class="ht-reply-submit" type="button">Reply</button>';
      div.appendChild(form);
      var textarea = form.querySelector('.ht-reply-input');
      var sendBtn = form.querySelector('.ht-reply-submit');
      textarea.focus();
      sendBtn.addEventListener('click', function () {
        var text = textarea.value.trim();
        if (!text) { htToast('Empty reply', 'Write something before sending.', 'warning'); return; }
        var all = loadComments();
        var hit = findComment(all, c);
        if (!hit.item) { syncFromSupabase(true); return; }
        var parent = hit.item;
        if (!parent.replies) parent.replies = [];
        var acfg = htAdminCfg();
        var reply = { userName: ADMIN_NAME, comment: text, createdAt: new Date().toISOString(), likes: [], dislikes: [], avatar: acfg.avatar || ADMIN_AVATAR, badge: acfg.badge, admin: true };
        parent.replies.push(reply);
        saveComments(all);
        renderFeed(all);
        if (parent.id == null) return;
        patchTake(parent.id, { replies: parent.replies }).then(function (ok) {
          if (ok) return;
          var all2 = loadComments();
          var hit2 = findComment(all2, c);
          if (!hit2.item || !hit2.item.replies) return;
          for (var i = hit2.item.replies.length - 1; i >= 0; i--) {
            if (hit2.item.replies[i] && hit2.item.replies[i].createdAt === reply.createdAt) {
              hit2.item.replies.splice(i, 1);
              break;
            }
          }
          saveComments(all2);
          renderFeed(all2);
        });
      });
    });

    var replyDelBtns = div.querySelectorAll('.ht-reply-del');
    for (var rd = 0; rd < replyDelBtns.length; rd++) {
      (function (rdBtn) {
        rdBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (!confirm('Delete this reply?')) return;
          var ridx = parseInt(rdBtn.dataset.r, 10);
          var all = loadComments();
          var hit = findComment(all, c);
          if (!hit.item || !hit.item.replies || !hit.item.replies[ridx]) return;
          var parent = hit.item;
          var gone = parent.replies.splice(ridx, 1)[0];
          saveComments(all);
          renderFeed(all);
          if (parent.id == null) return;
          patchTake(parent.id, { replies: parent.replies }).then(function (ok) {
            if (ok) return;
            var all2 = loadComments();
            var hit2 = findComment(all2, c);
            if (!hit2.item) return;
            if (!hit2.item.replies) hit2.item.replies = [];
            hit2.item.replies.splice(ridx, 0, gone);
            saveComments(all2);
            renderFeed(all2);
          });
        });
      })(replyDelBtns[rd]);
    }

    var replyAvBtns = div.querySelectorAll('.ht-reply-av');
    for (var ra = 0; ra < replyAvBtns.length; ra++) {
      (function (raBtn) {
        raBtn.addEventListener('mouseenter', function () { raBtn.style.opacity = '1'; });
        raBtn.addEventListener('mouseleave', function () { raBtn.style.opacity = '.55'; });
        raBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          var ridx = parseInt(raBtn.dataset.r, 10);
          var rep = (c.replies && c.replies[ridx]) || {};
          htOpenAvatarPicker({
            current: rep.avatar,
            name: rep.userName || 'this reply',
            onPick: function (val) { htSetReplyAvatar(c, ridx, val); }
          });
        });
      })(replyAvBtns[ra]);
    }

    return div;
  }

  renderFeed(loadComments());

  function htSig(rows) {
    return (rows || []).map(function(c) {
      return [c.id, c.userName, c.comment, c.createdAt, (c.likes || []).length, (c.dislikes || []).length, (c.replies || []).length, (c.pinned ? 1 : 0)].join('~');
    }).join('\u00A7');
  }
  var htLastSig = htSig(loadComments());

  function htOpen() {
    var el = document.getElementById('hotTakesContainer');
    return !!(el && el.style.display !== 'none' && el.offsetParent !== null);
  }

  function htReplyBusy() {
    var t = document.querySelector('.ht-reply-input');
    return !!(t && String(t.value || '').trim());
  }

  // Only talk to the cloud while the section is actually on screen. This used
  // to pull the whole table every 15 seconds for every visitor, open or not.
  function syncFromSupabase(force) {
    if (!force && (!htOpen() || document.hidden)) return Promise.resolve();
    return htReadRemoved().then(function () {
      return supabaseFetchWithRetry('hot_takes?order=createdAt.desc&select=*', {}, 1);
    })
      .then(function(r) { return r.json(); })
      .then(function(data) {
        if (!Array.isArray(data)) return;
        var mapped = data.filter(function(row) { return !htIsGone(row); }).map(function(row) {
          row._ts = row.createdAt ? new Date(row.createdAt).getTime() : 0;
          return row;
        });
        var local = loadComments();
        // keep takes this browser wrote but the cloud never accepted - and drop
        // the local copy once the same take is visible in the cloud
        var pending = local.filter(function(c) {
          if (!c || c.id != null || htOwnerId(c._userId) !== myId) return false;
          for (var k = 0; k < mapped.length; k++) {
            var row = mapped[k];
            if (row && row._userId === c._userId && String(row.comment) === String(c.comment) &&
                Math.abs(tsOf(row) - tsOf(c)) < 600000) return false;
          }
          return true;
        });
        var merged = mapped.concat(pending);
        saveComments(merged);

        var sig = htSig(merged);
        var wasLoading = htLoading;
        htLoading = false;
        if (sig === htLastSig && !wasLoading) { htRefreshTimes(); return; }   // nothing new - leave the DOM alone
        if (htReplyBusy()) return;                      // never wipe a reply being typed
        htLastSig = sig;
        renderFeed(merged);
      })
      .catch(function(err) {
        console.warn('Supabase sync error:', err);
        if (htLoading) { htLoading = false; renderFeed(loadComments()); }
      });
  }

  // ── the picker that sits under the name box ───────────────────────────────
  function htPaintPicker() {
    var bar = document.getElementById('htAvatarBar');
    if (!bar) return;
    var sel = htPickedAvatar || 'auto';
    if (sel === 'photo' && !googleAvatarValue()) sel = 'auto';
    var btns = bar.querySelectorAll('[data-av-value]');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-av-value') === sel;
      btns[i].style.boxShadow = on ? '0 0 0 2px #ffd700, 0 0 12px rgba(255,215,0,0.4)' : 'none';
      btns[i].style.transform = on ? 'scale(1.1)' : 'none';
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function htBuildPicker() {
    var form = document.querySelector('.hot-takes-form');
    if (!form) return;
    var old = document.getElementById('htAvatarBar');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    if (!htAvatarColumn) return;   // no column -> nothing would be saved for others
    if (!htPickedAvatar && googleAvatarValue()) htPickedAvatar = 'photo';

    var bar = document.createElement('div');
    bar.id = 'htAvatarBar';
    bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin:-2px 0 0;padding:2px;';
    var visibleLimit = 12;
    var choiceCount = 0;
    var extraButtons = [];

    var lab = document.createElement('span');
    lab.textContent = 'AVATAR';
    lab.style.cssText = 'font-family:Orbitron,sans-serif;font-size:9px;font-weight:700;letter-spacing:1.6px;color:#c77dff;margin-right:2px;';
    bar.appendChild(lab);

    function addBtn(value, label, bg, border, html) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-av-value', value);
      b.title = label;
      b.setAttribute('aria-label', 'Avatar: ' + label);
      b.style.cssText = 'width:27px;height:27px;border-radius:50%;padding:0;cursor:pointer;' +
        'display:inline-flex;align-items:center;justify-content:center;overflow:hidden;' +
        'border:1px solid ' + (border || 'rgba(199,125,255,0.45)') + ';background:' + bg + ';' +
        'transition:transform .15s, box-shadow .15s;';
      b.innerHTML = html;
      choiceCount++;
      if (choiceCount > visibleLimit) {
        b.hidden = true;
        /* inline display beats the UA [hidden] rule, so hide explicitly too */
        b.style.display = 'none';
        extraButtons.push(b);
      }
      b.addEventListener('click', function() {
        htPickedAvatar = value;
        try { localStorage.setItem(HT_AVATAR_KEY, value); } catch (e) {}
        htPaintPicker();
      });
      bar.appendChild(b);
      var im = b.querySelector('img');
      if (im) im.addEventListener('error', function() { im.style.display = 'none'; });
    }

    addBtn('auto', 'Automatic - made from your name', 'rgba(0,0,0,0.4)', 'rgba(199,125,255,0.5)',
      '<span style="font-size:13px;line-height:1;">\u2728</span>');

    var photo = googleAvatarValue();
    if (photo) addBtn('photo', 'Your account photo', 'rgba(0,0,0,0.4)', 'rgba(0,229,255,0.6)',
      '<img src="' + htAttr(photo.slice(4)) + '" alt="" style="width:100%;height:100%;object-fit:cover;display:block;">');

    Object.keys(AVATAR_PRESETS).forEach(function(id) {
      var p = AVATAR_PRESETS[id];
      addBtn('preset:' + id, p.label, p.bg, p.border, p.svg.replace('<svg', '<svg width="100%" height="100%"'));
    });

    if (extraButtons.length) {
      var more = document.createElement('button');
      more.type = 'button';
      more.className = 'ht-avatar-more';
      more.textContent = '\u2026';
      more.setAttribute('aria-label', 'Show more avatars');
      more.setAttribute('aria-expanded', 'false');
      more.style.cssText = 'width:27px;height:27px;border-radius:50%;padding:0;cursor:pointer;border:1px solid rgba(199,125,255,.55);background:rgba(0,0,0,.4);color:#e4c4ff;font-size:17px;line-height:1;';
      more.addEventListener('click', function () {
        var expanded = more.getAttribute('aria-expanded') !== 'true';
        extraButtons.forEach(function (button) {
          button.hidden = !expanded;
          button.style.display = expanded ? 'inline-flex' : 'none';
        });
        more.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        more.setAttribute('aria-label', expanded ? 'Show fewer avatars' : 'Show more avatars');
        more.textContent = expanded ? '\u2212' : '\u2026';
      });
      bar.appendChild(more);
    }

    form.insertBefore(bar, form.children[1] || null);
    htPaintPicker();
  }

  var htOpenBtn = document.getElementById('hotTakesBtn');
  if (htOpenBtn) htOpenBtn.addEventListener('click', function() {
    if (loadComments().length === 0) { htLoading = true; renderFeed([]); }
    syncFromSupabase(true);
    htSyncAccountName();
    htProbeColumns().then(function(cols) {
      if (cols.avatar) htBuildPicker();
      renderFeed(loadComments());   // pin buttons appear once we know the column exists
    });
  });

  document.addEventListener('visibilitychange', function() {
    if (!document.hidden && htOpen()) syncFromSupabase(true);
  });

  setInterval(function() { syncFromSupabase(); }, 30000);

  /* ══════════════════════════════════════
     🎲 RANDOM ANIME PICKER + MOOD PICKER
  ══════════════════════════════════════ */
  var MOOD_GENRES = {
    funny:    ['Comedy'],
    sad:      ['Slice of Life'],
    exciting: ['Action', 'Adventure', 'Sports'],
    romantic: ['Romcom'],
    fantasy:  ['Isekai', 'Adventure'],
    pumped:   ['Sports', 'Action'],
    dark:     ['Dark / Horror', 'Psychological'],
    mindbend: ['Psychological', 'Sci-Fi']
  };
  var MOOD_LABELS = {
    any: '🎲 Surprise', funny: '😆 Funny', sad: '😢 Sad', exciting: '⚡ Exciting',
    romantic: '💕 Romantic', fantasy: '🌌 Fantasy', pumped: '🏆 Pumped',
    dark: '💀 Dark', mindbend: '🧠 Mind-bend'
  };

  function doPick(cards, mood, label) {
    var spinner = document.getElementById('randomSpinner');
    var result = document.getElementById('randomResult');
    var poster = document.getElementById('randomPoster');
    var badge = document.getElementById('randomBadge');
    var title = document.getElementById('randomTitle');
    var season = document.getElementById('randomSeason');
    var episodes = document.getElementById('randomEpisodes');

    var pick = cards[Math.floor(Math.random() * cards.length)];
    var img = pick.querySelector('.poster-wrap img') || pick.querySelector('img');
    var num = pick.querySelector('.number');
    var titleEl = pick.querySelector('.title');
    var backSeason = pick.querySelector('.back-season');
    var backEpisodes = pick.querySelector('.back-episodes');

    result.style.display = 'none';
    spinner.style.display = 'block';

    setTimeout(function() {
      spinner.querySelector('.random-spinner-inner').style.animation = 'none';
      spinner.style.display = 'none';

      poster.src = img ? img.src : '';
      poster.alt = titleEl ? titleEl.textContent.trim() : '';
      badge.textContent = (num ? num.textContent.trim() : '#?') + ' ' + label;
      title.textContent = titleEl ? titleEl.textContent.trim() : 'Unknown';
      season.textContent = backSeason ? backSeason.textContent.trim() : '';
      episodes.textContent = backEpisodes ? backEpisodes.textContent.trim() : '';

      result.style.display = 'flex';
      setTimeout(function() {
        spinner.querySelector('.random-spinner-inner').style.animation = 'random-dice-spin 0.3s linear infinite';
      }, 100);
    }, 600);
  }

  window.openRandomPick = function() {
    document.getElementById('randomModal').classList.add('open');
    doPick(Array.from(document.querySelectorAll('#grid .card')), null, '🎲 Surprise');
  };

  window.closeRandomPick = function() {
    document.getElementById('randomModal').classList.remove('open');
  };

  window.pickByMood = function(mood) {
    var cards = Array.from(document.querySelectorAll('#grid .card'));
    if (cards.length === 0) return;

    if (mood === 'any') {
      doPick(cards, null, '🎲 Surprise');
      return;
    }

    var genres = MOOD_GENRES[mood];
    if (!genres) return;
    var genreSets = genres.map(function(g) { return (window.ANIME_GENRES || {})[g] && (window.ANIME_GENRES[g].nums); }).filter(Boolean);
    if (genreSets.length === 0) return;

    var matches = cards.filter(function(card) {
      var n = parseInt((card.querySelector('.number') || {}).textContent.replace(/\D/g, ''), 10);
      if (!n) return false;
      return genreSets.some(function(set) { return set.has(n); });
    });

    if (matches.length === 0) return;
    doPick(matches, mood, MOOD_LABELS[mood] || mood);
  };

  document.addEventListener('click', function(e) {
    var modal = document.getElementById('randomModal');
    if (e.target === modal) closeRandomPick();
  });

  var NAME_KEY = 'fardin_ht_name';
  var nameInput = document.getElementById('htUserName');
  var commentInput = document.getElementById('htComment');
  var submitBtn = document.getElementById('htSubmitBtn');

  // remember the name - nobody wants to type it with every take
  try {
    var htSavedName = localStorage.getItem(NAME_KEY);
    if (htSavedName && nameInput) nameInput.value = htSavedName;
  } catch(e) {}

  // signed in? the account name fills the box (and follows a later sign-in)
  var htAutoName = '';
  function htAccountName() {
    try {
      if (!AUTH_USER) return '';
      var full = String(AUTH_USER.name || '').trim();
      var first = String(AUTH_USER.first || '').trim();
      var n = full || first;
      if (n.length > 20) n = (first && first.length <= 20) ? first : n.slice(0, 20);
      return n;
    } catch (e) { return ''; }
  }
  function htSyncAccountName() {
    if (!nameInput) return;
    var n = htAccountName();
    var cur = String(nameInput.value || '').trim();
    if (n) {
      // fill an empty box - never overwrite a name the person typed themselves
      if (!cur || cur === htAutoName) { nameInput.value = n; htAutoName = n; }
    } else if (cur && cur === htAutoName) {
      nameInput.value = '';
      htAutoName = '';
    }
  }
  htSyncAccountName();
  document.addEventListener('fardin:auth-changed', function() {
    htSyncAccountName();
    htPaintAuthHint();
    if (htAvatarColumn) htBuildPicker();
  });
  if (nameInput) nameInput.addEventListener('change', function() {
    try { localStorage.setItem(NAME_KEY, nameInput.value.trim()); } catch(e) {}
  });

  // -- the tick is stamped at post time, so the form has to say whether this
  //    browser is signed in - otherwise a take comes out unbadged with no hint --
  var authHint = null;
  if (submitBtn && submitBtn.parentNode) {
    authHint = document.createElement('div');
    authHint.id = 'htAuthHint';
    authHint.style.cssText = 'font-size:11px;line-height:1.7;letter-spacing:0.3px;color:#8b8b9e;';
    submitBtn.parentNode.appendChild(authHint);
  }
  function htPaintAuthHint() {
    if (!authHint) return;
    if (htVerified()) {
      var who = '';
      try { who = String((AUTH_USER && (AUTH_USER.first || AUTH_USER.name)) || ''); } catch (e) {}
      authHint.innerHTML = '<span style="color:#1877F2;font-weight:700;">&#10003;</span> Signed in' +
        (who ? ' as <span style="color:#ffd700;">' + escHtml(who) + '</span>' : '') +
        ' \u2014 this take gets the blue badge.';
    } else if (htSignedIn()) {
      authHint.innerHTML = 'Signed in, but your address is <b>not confirmed</b> \u2014 ' +
        'sign in with an email code to earn the blue <span style="color:#1877F2;font-weight:700;">&#10003;</span> badge.';
    } else {
      authHint.innerHTML = 'Not signed in \u2014 the blue <span style="color:#1877F2;font-weight:700;">&#10003;</span> ' +
        'badge is only added to takes written while signed in with a confirmed address. ' +
        '<a href="javascript:void(0)" id="htAuthSignIn" style="color:#c77dff;text-decoration:underline;">Sign in</a>';
      var link = document.getElementById('htAuthSignIn');
      if (link) link.addEventListener('click', function(e) {
        e.preventDefault();
        try { openLoginPage('in'); } catch (err) {}
      });
    }
  }
  htPaintAuthHint();

  // a fresh prompt each day, straight in the empty box - no styling involved
  if (commentInput) {
    var HT_PROMPTS = [
      'Naruto > One Piece - fight me',
      'Solo Leveling is overrated. Change my mind.',
      'Best anime of 2011, and it is not what you think',
      'AoT ending was perfect. Come at me.',
      'Dubbed > subbed. I said what I said.'
    ];
    commentInput.placeholder = HT_PROMPTS[Math.floor(Date.now() / 86400000) % HT_PROMPTS.length];
    commentInput.addEventListener('keydown', function(e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'Enter' || e.keyCode === 13)) {
        e.preventDefault();
        if (submitBtn) submitBtn.click();
      }
    });
  }

  function submitTake() {
    var name = nameInput ? nameInput.value.trim() : '';
    var comment = commentInput ? commentInput.value.trim() : '';
    if (!name) { htToast('Add your name', 'Please enter your name first.', 'warning'); if (nameInput) nameInput.focus(); return; }
    if (!comment) { htToast('Say something', 'Please write a take first.', 'warning'); if (commentInput) commentInput.focus(); return; }
    try { localStorage.setItem(NAME_KEY, name); } catch(e) {}

    // same take twice in a minute is almost always a double click, not an opinion
    var dupe = loadComments().filter(function(c) {
      return htOwnerId(c._userId) === myId && String(c.comment || '').trim() === comment && (Date.now() - tsOf(c)) < 60000;
    })[0];
    if (dupe) { htToast('Already posted', 'You posted that exact take a minute ago.', 'warning'); return; }

    /* Cloudflare Turnstile human check (gracefully skipped only if the
       widget script is blocked/unavailable, e.g. offline). */
    var htBotEl = document.getElementById('htTurnstile');
    var htBot = window.FardinBotCheck ? window.FardinBotCheck.mount(htBotEl, 'hot-takes') : null;
    if (htBot) {
      if (htBot.loading) { htToast('One moment', 'Loading the human check\u2026', 'warning'); return; }
      if (htBot.available && !htBot.token) {
        htToast('Human check', 'Please complete the Cloudflare bot check first.', 'warning');
        return;
      }
    }

    var av = htMyAvatar();
    var entry = {
      userName: name,
      comment: comment,
      createdAt: new Date().toISOString(),
      _ts: Date.now(),
      _userId: htTakeUserId(),
      avatar: av,
      replies: [],
      likes: [],
      dislikes: [],
      _pending: true
    };
    var all = loadComments();
    all.push(entry);
    saveComments(all);
    renderFeed(all);

    var postedAt = entry.createdAt;
    if (commentInput) commentInput.value = '';
    if (nameInput) nameInput.value = name;
    if (submitBtn) submitBtn.disabled = true;

    var payload = {
      userName: name,
      comment: comment,
      _userId: htTakeUserId(),
      replies: [],
      likes: [],
      dislikes: []
    };
    if (av) payload.avatar = av;

    function insertTake(body) {
      return supabaseFetchWithRetry('hot_takes', { method: 'POST', body: JSON.stringify(body) }, 2);
    }

    insertTake(payload).catch(function(err) {
      // table not migrated yet? post the take anyway, just without the face
      if (!payload.avatar || String((err && err.message) || '').indexOf('400') === -1) throw err;
      var bare = {};
      for (var k in payload) if (k !== 'avatar') bare[k] = payload[k];
      htAvatarColumn = false;
      var bar = document.getElementById('htAvatarBar');
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
      return insertTake(bare);
    }).then(function(r) {
      return r.json().catch(function() { return null; });
    }).then(function(rows) {
      var row = Array.isArray(rows) ? rows[0] : null;
      var fresh = loadComments();
      for (var i = 0; i < fresh.length; i++) {
        if (fresh[i] && fresh[i]._pending && htOwnerId(fresh[i]._userId) === myId && fresh[i].createdAt === postedAt) {
          if (row && row.id != null) { fresh[i].id = row.id; delete fresh[i]._pending; }
          break;
        }
      }
      saveComments(fresh);
      if (row && row.id != null) htToast('Posted \uD83D\uDD25', 'Your take is live.', 'info');
    }).catch(function(err) {
      console.warn('Supabase write error:', err);
      htToast('Saved on this device', 'Cloud sync failed - your take is kept here and will show when the connection is back.', 'warning');
    }).then(function() {
      if (submitBtn) submitBtn.disabled = false;
      if (htBot) htBot.reset();
    });
  }

  if (submitBtn) submitBtn.addEventListener('click', submitTake);
})();

/* ══════════════════════════════════════
   🖼️ WEBP SRCSET FOR ALL CARD IMAGES
══════════════════════════════════════ */
(function() {
  function isWebPSupported() {
    var canvas = document.createElement('canvas');
    if (canvas.getContext && canvas.getContext('2d')) {
      return canvas.toDataURL('image/webp').indexOf('image/webp') === 0;
    }
    return false;
  }

  if (!isWebPSupported()) return;

  function webpUrl(url) {
    var extMatch = url.match(/\.(jpe?g|png)(\?.*)?$/i);
    if (!extMatch) return null;
    var base = url.substring(0, url.lastIndexOf(extMatch[0]));
    var params = extMatch[2] || '';
    var connector = params ? '&' : '?';
    return base + '.webp' + params + connector + 'fmt=webp';
  }

  function upgradeImages() {
    document.querySelectorAll('#grid .card .poster-wrap img').forEach(function(img) {
      if (img.closest('picture')) return;
      var origSrc = img.getAttribute('src');
      var wp = webpUrl(origSrc);
      if (!wp) return;

      var picture = document.createElement('picture');
      var source = document.createElement('source');
      source.srcset = wp;
      source.type = 'image/webp';

      img.parentNode.insertBefore(picture, img);
      picture.appendChild(source);
      picture.appendChild(img);
    });
  }

  if (document.readyState === 'complete') upgradeImages();
  else window.addEventListener('load', upgradeImages);
})();

/* ══════════════════════════════════════
   🔗 SHARE BUTTON ON EACH CARD
══════════════════════════════════════ */
(function() {
  function injectShareButtons() {
    document.querySelectorAll('#grid .card').forEach(function(card) {
      if (card.querySelector('.share-btn')) return;
      var numEl = card.querySelector('.number');
      if (!numEl) return;
      var num = numEl.textContent.replace(/\D/g, '');
      var titleEl = card.querySelector('.title');
      var title = titleEl ? titleEl.textContent.trim() : 'Anime #' + num;

      var btn = document.createElement('button');
      btn.className = 'share-btn';
      btn.setAttribute('aria-label', 'Share ' + title);
      btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>';
      btn.title = 'Share this anime';

      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        var url = window.location.origin + window.location.pathname + '#anime-' + num;
        var shareData = { title: title, text: title + ' | Fardin\'s Anime Hub', url: url };

        if (navigator.share) {
          navigator.share(shareData).catch(function() {});
        } else {
          navigator.clipboard.writeText(url).then(function() {
            showShareToast(title);
          }).catch(function() {
            prompt('Copy this link:', url);
          });
        }
      });

      card.querySelector('.poster-wrap').appendChild(btn);
    });
  }

  function showShareToast(title) {
    var t = document.createElement('div');
    t.className = 'share-toast';
    t.textContent = 'Link copied: ' + title;
    document.body.appendChild(t);
    requestAnimationFrame(function() {
      t.style.opacity = '1';
      t.style.transform = 'translateX(-50%) translateY(0)';
    });
    setTimeout(function() {
      t.style.opacity = '0';
      t.style.transform = 'translateX(-50%) translateY(20px)';
      setTimeout(function() { t.remove(); }, 400);
    }, 2500);
  }

  // Handle hash on load — scroll to and flip card
  function handleHash() {
    var match = window.location.hash.match(/^#anime-(\d+)$/);
    if (!match) return;
    var targetNum = match[1];
    var cards = document.querySelectorAll('#grid .card');
    for (var i = 0; i < cards.length; i++) {
      var numEl = cards[i].querySelector('.number');
      if (numEl && numEl.textContent.replace(/\D/g, '') === targetNum) {
        cards[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(function(c) { return function() { c.classList.add('flipped'); }; }(cards[i]), 600);
        break;
      }
    }
  }

  if (document.readyState === 'complete') {
    injectShareButtons();
    handleHash();
  } else {
    window.addEventListener('load', function() {
      injectShareButtons();
      handleHash();
    });
  }

  // Re-inject when home is clicked (cards get re-shuffled)
  var origHome = document.getElementById('homeLink');
  if (origHome) {
    origHome.addEventListener('click', function() {
      setTimeout(injectShareButtons, 100);
    });
  }

  /* ============ NEW STYLE FEATURES ============ */

  // 1. Scroll progress bar
  var progressBar = document.getElementById('scrollProgress');
  if (progressBar) {
    window.addEventListener('scroll', function() {
      var scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      var docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      progressBar.style.width = (scrollTop / docHeight) * 100 + '%';
    });
  }

  // 2. Water ripple on click
  document.addEventListener('click', function(e) {
    var ripple = document.createElement('div');
    ripple.className = 'ripple';
    var size = Math.random() * 40 + 30;
    ripple.style.width = size + 'px';
    ripple.style.height = size + 'px';
    /* .ripple is position:fixed, so use viewport coordinates (pageX/pageY
       included the scroll offset and drew the glow far below the tap). */
    var px = (e.clientX != null ? e.clientX : e.pageX) - size / 2;
    var py = (e.clientY != null ? e.clientY : e.pageY) - size / 2;
    ripple.style.left = px + 'px';
    ripple.style.top = py + 'px';
    document.body.appendChild(ripple);
    setTimeout(function() { ripple.remove(); }, 700);
  });

  // 3. Inject card glow and rating stars
  function injectCardEnhancements() {
    var cards = document.querySelectorAll('#grid .card');
    cards.forEach(function(card) {
      if (card.querySelector('.card-glow')) return;
      var glow = document.createElement('div');
      glow.className = 'card-glow';
      glow.style.background = 'radial-gradient(circle at 50% 50%, rgba(0,229,255,0.08), transparent 70%)';
      card.style.position = 'relative';
      card.insertBefore(glow, card.firstChild);

      var numEl = card.querySelector('.number');
      var cardNum = numEl ? parseInt(numEl.textContent.replace(/\D/g, '')) : null;
      var backContent = card.querySelector('.back-content');
      var score = cardNum ? malScoreOf(cardNum) : null;
      if (score !== null && backContent && !card.querySelector('.back-mal, .back-mal-score')) {
        var malEl = document.createElement('div');
        malEl.className = 'back-mal-score';
        malEl.textContent = '⭐ MAL Rating: ' + score.toFixed(1) + '/10';
        var hint = backContent.querySelector('.back-tap-hint');
        if (hint) {
          backContent.insertBefore(malEl, hint);
        } else {
          backContent.appendChild(malEl);
        }
      }
    });
  }

  /* ── WATCH ANIME — open streaming sites ──
     hianime.dk and 9anime both resolve a title slug straight to the anime
     page, so the button lands on the show instead of a search result.
     type:'slug' builds that path; type:'search' uses the site's search box.
     9anime carries no page for a handful of titles — JS/watch-links.js lists
     them, and those open the search box instead of a dead link. */
  var WATCH_SITES = [
    { name: 'Hianime', tag: 'SUB', type: 'slug', url: 'https://hianime.dk/', icon: 'H', logo: 'Assets/hi-logo.png', color: '#6ee7ff' },
    { name: '9anime', tag: 'SUB', type: 'slug', url: 'https://9anime.org.lv/anime/', suffix: '/', search: 'https://9anime.org.lv/?s=', icon: '9', logo: 'Assets/9-logo.png', color: '#ff8a3d' },
    { name: 'AniDisk', tag: 'HINDI', type: 'slug', url: 'https://anidisk.org/anime/', icon: 'AD', logo: 'Assets/AniDisk-logo.png', color: '#ffd700' },
    { name: 'AnimeWorld', tag: 'HINDI', type: 'slug', url: 'https://watchanimeworld.one/series/', icon: 'AW', color: '#7cf29b' },
    { name: 'AnimeVilla', tag: 'HINDI', type: 'slug', url: 'https://animevilla.org/anime/', suffix: '-hindi-dubbed/', icon: 'AV', logo: 'Assets/animevilla-logo.webp', wide: true, color: '#ff6b9d' }
  ];

  /* "Naruto Shippuden" -> "naruto-shippuden"; drops punctuation/accents.
     Apostrophes vanish rather than become a dash: "Hell's Paradise" is
     hells-paradise on both sites, never hell-s-paradise. */
  function watchSlug(title) {
    return String(title || '')
      .toLowerCase()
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
      /* "" means 9anime has no page for this one; a value is its real slug */
      if (!links[slug]) return site.search + encodeURIComponent(clean);
      slug = links[slug];
    }
    return site.url + slug + (site.suffix || '');
  }

  function injectWatchButtons() {
    var style = document.createElement('style');
    style.textContent = [
      '.poster-wrap { position: relative !important; }',
      '.watch-btn {',
      '  position: absolute; bottom: 8px; right: 8px;',
      '  display: inline-flex; align-items: center; gap: 5px;',
      '  padding: 6px 11px 6px 8px; border: 0; border-radius: 999px;',
      '  background: linear-gradient(135deg, #ffe066 0%, #ffc107 46%, #ff9800 100%);',
      '  color: #201000; font-family: inherit; font-size: 10.5px; font-weight: 900;',
      '  letter-spacing: .6px; line-height: 1; text-transform: uppercase; white-space: nowrap;',
      '  cursor: pointer; z-index: 12; overflow: hidden; isolation: isolate;',
      '  box-shadow: 0 4px 14px -2px rgba(255,170,0,.55), inset 0 1px 0 rgba(255,255,255,.7), inset 0 -2px 6px rgba(180,90,0,.35);',
      '  transition: transform .2s cubic-bezier(.34,1.56,.64,1), box-shadow .2s, filter .2s;',
      '}',
      '.watch-btn::before { content: ""; position: absolute; inset: -2px; z-index: -1;',
      '  background: linear-gradient(100deg, transparent 18%, rgba(255,255,255,.75) 48%, transparent 78%);',
      '  transform: translateX(-160%) skewX(-12deg); transition: transform .6s cubic-bezier(.4,0,.2,1); }',
      '.watch-btn:hover { transform: translateY(-2px) scale(1.05);',
      '  box-shadow: 0 8px 22px -4px rgba(255,170,0,.8), inset 0 1px 0 rgba(255,255,255,.85);',
      '  filter: saturate(1.12) brightness(1.04); }',
      '.watch-btn:hover::before { transform: translateX(160%) skewX(-12deg); }',
      '.watch-btn:active { transform: translateY(0) scale(.96); }',
      '.watch-btn:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }',
      '.watch-btn .wb-ico { display: grid; place-items: center; width: 16px; height: 16px;',
      '  padding-left: 1px; border-radius: 50%; background: rgba(32,16,0,.85);',
      '  color: #ffd54a; font-size: 7px; box-shadow: inset 0 0 6px rgba(0,0,0,.6); }',
      '@media (max-width: 767px) {',
      '  .watch-btn { padding: 5px 9px 5px 7px; font-size: 9.5px; gap: 4px; }',
      '  .watch-btn .wb-ico { width: 14px; height: 14px; font-size: 6px; }',
      '}'
    ].join('');
    document.head.appendChild(style);

    var cards = document.querySelectorAll('#grid .card');
    cards.forEach(function (card) {
      if (card.querySelector('.watch-btn')) return;
      var posterWrap = card.querySelector('.poster-wrap');
      if (!posterWrap) return;
      var titleEl = card.querySelector('.title') || card.querySelector('.back-title');
      var title = titleEl ? titleEl.textContent.trim() : '';

      /* side 3 (the server picker) is built on the first Watch click —
         291 server lists at boot was the single heaviest part of first paint */
      var btn = document.createElement('button');
      btn.className = 'watch-btn';
      btn.title = 'Watch ' + title + ' online';
      btn.innerHTML = '<span class="wb-ico">\u25B6</span><span>Watch</span>';
      btn.onclick = function (e) {
        e.stopPropagation();
        e.preventDefault();
        openServersFace(card);
      };
      posterWrap.appendChild(btn);
    });
  }

  /* Server-picker face markup (side 3 of the card). */
  function buildServersHTML(title) {
    var rows = WATCH_SITES.map(function (site) {
      var tag = site.tag === 'SUB' ? 'tag-sub' : 'tag-hindi';
      return '<button class="csite" type="button" style="--sc:' + site.color + '" data-url="' + buildWatchUrl(site, title).replace(/"/g, '&quot;') + '">' +
        (site.logo ? '<span class="csite-icon csite-icon--logo' + (site.wide ? ' csite-icon--wide' : '') + '"><img src="' + site.logo + '" alt=""></span>' : '<span class="csite-icon">' + site.icon + '</span>') +
        '<span class="csite-name">' + site.name + '</span>' +
        '<span class="csite-tag ' + tag + '">' + site.tag + '</span>' +
        '<span class="csite-go">↗</span></button>';
    }).join('');
    return '<div class="csrv-head"><span>SELECT A SERVER</span></div>' +
      '<div class="csrv-title">' + title.replace(/</g, '&lt;') + '</div>' +
      '<div class="csrv-list">' + rows + '</div>' +
      '<button class="csrv-back" type="button">↩ Back</button>';
  }

  /* Wire clicks once per card face (delegated on the grid). */
  function wireServerFaces() {
    var grid = document.getElementById('grid');
    if (!grid || grid.dataset.srvWired) return;
    grid.dataset.srvWired = '1';
    grid.addEventListener('click', function (e) {
      var siteBtn = e.target.closest('.csite');
      if (siteBtn) {
        e.stopPropagation();
        e.preventDefault();
        if (siteBtn.dataset.url) window.open(siteBtn.dataset.url, '_blank', 'noopener');
        return;
      }
      var back = e.target.closest('.csrv-back');
      if (back) {
        e.stopPropagation();
        e.preventDefault();
        var c = back.closest('.card');
        if (c) c.classList.remove('show-servers');
      }
    });
  }

  /* Build the server face lazily — only when the visitor actually watches. */
  function ensureServersFace(card) {
    if (!card || card.querySelector('.card-servers')) return;
    var inner = card.querySelector('.card-inner');
    if (!inner) return;
    var titleEl = card.querySelector('.title') || card.querySelector('.back-title');
    var title = titleEl ? titleEl.textContent.trim() : '';
    var face = document.createElement('div');
    face.className = 'card-servers';
    face.innerHTML = buildServersHTML(title);
    inner.appendChild(face);
  }

  function openServersFace(card) {
    ensureServersFace(card);
    // close any other open server faces, then flip this one
    document.querySelectorAll('.card.show-servers').forEach(function (c) {
      if (c !== card) c.classList.remove('show-servers');
    });
    card.classList.remove('flipped');
    card.classList.add('show-servers');
  }

  // 4. Card hover glow trail
  //    rAF-throttled: a raw mousemove fires dozens of times a second and each
  //    pass writes a fresh radial-gradient — the single biggest source of
  //    jank on weak devices. We now read the last position once per frame.
  var _glowX = -1, _glowY = -1, _glowCard = null, _glowQueued = false;
  function updateCardGlow(e) {
    if (document.body.classList.contains('perf-no-glow')) return;
    _glowX = e.clientX; _glowY = e.clientY;
    var target = document.elementFromPoint(_glowX, _glowY);
    _glowCard = target && target.closest ? target.closest('#grid .card') : null;
    if (!_glowCard) return;
    if (_glowQueued) return;
    _glowQueued = true;
    requestAnimationFrame(function() {
      _glowQueued = false;
      if (!_glowCard || !_glowCard.isConnected) return;
      var glow = _glowCard.querySelector('.card-glow');
      if (!glow) return;
      var rect = _glowCard.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var x = Math.max(0, Math.min(100, ((_glowX - rect.left) / rect.width) * 100));
      var y = Math.max(0, Math.min(100, ((_glowY - rect.top) / rect.height) * 100));
      glow.style.background = 'radial-gradient(circle at ' + x.toFixed(1) + '% ' + y.toFixed(1) + '%, rgba(0,229,255,0.15), transparent 70%)';
    });
  }
  document.addEventListener('pointermove', updateCardGlow, { passive: true });
  document.addEventListener('pointerdown', updateCardGlow, { passive: true });

  // 5. Random card tilt
  function randomizeCardTilt() {
    // vii) No extra script will work when the user does not see it.
    // Cards out of display won't float — only tilt cards that are in viewport.
    var cards = document.querySelectorAll('#grid .card');
    cards.forEach(function(card) {
      var rect = card.getBoundingClientRect();
      var isVisible = rect.top <= (window.innerHeight || document.documentElement.clientHeight) &&
                      rect.bottom >= 0;
      if (!isVisible) {
        // card is out of view — remove tilt to save scripts
        card.style.removeProperty('--card-tilt');
        return;
      }
      var tilt = ((Math.random() - 0.5) * 1.2).toFixed(2);
      card.style.setProperty('--card-tilt', tilt + 'deg');
    });
  }

  // 7. Ambient floating particles
  function createAmbientParticles() {
    // Skip decorative particles entirely on light modes / small screens — they
    // are pure eye-candy and each one costs a compositor layer.
    var body = document.body;
    if (document.hidden) return;
    if (hubCounting()) return;
    if (body.classList.contains('perf-no-glow') || body.classList.contains('perf-no-card-float')) return;
    if (window.matchMedia && window.matchMedia('(max-width: 768px)').matches) return;
    var count = (typeof window.__lightDevice !== 'undefined' && window.__lightDevice) ? 4 : 12;
    for (var i = 0; i < count; i++) {
      (function() {
        var p = document.createElement('div');
        p.className = 'ambient-particle';
        var size = Math.random() * 3 + 1;
        var dur = Math.random() * 30 + 20;
        var drift = (Math.random() - 0.5) * 2;
        p.style.cssText = [
          'left:' + (Math.random() * 100) + 'vw',
          'width:' + size + 'px',
          'height:' + size + 'px',
          '--drift:' + drift.toFixed(1),
          'animation-duration:' + dur.toFixed(1) + 's',
          'animation-delay:' + (Math.random() * 20) + 's',
          'opacity:' + (Math.random() * 0.3 + 0.1)
        ].join(';');
        document.body.appendChild(p);
      })();
    }
  }

  // 8. Anime quote rotator
  var ANIME_QUOTES = [
    '"A person can become a king or a beggar. It all depends on their will." - One Piece',
    '"The world isn\'t perfect. But it\'s there for us, doing the best it can." - Fullmetal Alchemist',
    '"If you don\'t take risks, you can\'t create a future." - One Piece',
    '"Hard work is worthless for those that don\'t believe in themselves." - Naruto',
    '"Forgetting is like a wound. The wound may heal, but it has already left a scar." - One Piece',
    '"Sometimes I do feel like I\'m a failure. Like there\'s no hope for me. But even so, I\'m not gonna give up." - Naruto',
    '"The moment you give up is the moment you let someone else win." - Kuroko no Basket',
    '"A lesson without pain is meaningless." - Fullmetal Alchemist',
    '"The only one who can beat me is me." - Haikyuu',
    '"It\'s not the face that makes someone a monster; it\'s the choices they make." - One Punch Man',
    '"Power is not will, it is the phenomenon of physically making things happen." - Madara Uchiha',
    '"People live their lives bound by what they accept as correct and true. That\'s how they define reality." - Itachi Uchiha',
    '"Those who cannot acknowledge themselves will eventually fail." - Itachi Uchiha',
    '"Fear is not evil. It tells you what weakness is. And once you know your weakness, you can become stronger." - Gildarts Clive (Fairy Tail)',
    '"No matter how deep the night, morning always comes." - Luffy',
    '"The difference between the novice and the master is that the master has failed more times than the novice has tried." - Koro-sensei (Assassination Classroom)',
    '"If you can\'t find a reason to fight, then don\'t. But if you find a reason, fight like your life depends on it." - Gildarts Clive (Fairy Tail)',
    '"Reject common sense to make the impossible possible." - Lelouch vi Britannia',
    '"No one knows what the future holds. That\'s why its potential is infinite." - Okabe Rintarou (Steins;Gate)',
    '"If you only face forward, there is something you will miss." - Jiraiya',
    '"A dropout will beat a genius through hard work." - Rock Lee',
    '"The world isn\'t made for you to escape from reality. It\'s made for you to face it." - Shinji Ikari',
    '"There is no such thing as peace in this world. That is why we must fight." - Lelouch vi Britannia',
    '"Dreams are what keep us going. Without them, we\'re just wandering." - Luffy',
    '"Even if we don\'t have a future, we still have to live for the present." - Jiraiya',
    '"The world is cruel. But it\'s also beautiful." - Mikasa Ackerman',
    '"When you hit the wall, that\'s when you show your true strength." - Saitama',
    '"If you don\'t like the hand you were dealt, change your destiny." - Lelouch vi Britannia',
    '"I don\'t want to conquer anything. I just want to protect the people I care about." - Luffy',
    '"There are no regrets. If you have regrets, change the future." - Rintarou Okabe (Steins;Gate)',
    '"The hardest battles are fought in the mind." - Levi Ackerman',
    '"A person grows up when they are able to overcome hardships." - Itachi Uchiha',
    '"It may be hard, but you have to keep moving forward." - Eren Yeager',
    '"Don\'t give up until the very end." - Mumen Rider (One Punch Man)',
    '"The only thing we\'re allowed to do is believe that we won\'t regret the choice we made." - Levi Ackerman',
    '"No one cares what you\'re really feeling, so just keep smiling." - Yato (Noragami)',
    '"A single act of kindness can change someone\'s entire life." - Tanjiro Kamado',
    '"The world might be filled with suffering, but it\'s also filled with people overcoming it." - Rengoku Kyojuro (Demon Slayer)',
    '"Don\'t let anyone tell you what you can and cannot do." - Naruto Uzumaki',
    '"Set your heart ablaze." - Rengoku Kyojuro (Demon Slayer)',
    '"I don\'t need a reason to save people." - My Hero Academia',
    '"Go beyond! Plus Ultra!" - My Hero Academia',
    '"The past is a source of knowledge, and the future is a source of hope." - Jiraiya',
    '"If you don\'t hold your own, you can\'t protect anyone." - Levi Ackerman',
    '"When you give up, that\'s when the game ends." - Haikyuu',
    '"Talent is something you make bloom, instinct is something you polish." - Oikawa Tooru (Haikyuu)',
    '"I\'m not interested in whether you\'ve lived up to my expectations. I\'m interested in what you\'re going to do." - Shota Aizawa (My Hero Academia)',
    '"The only ones who should kill are those who are prepared to be killed." - Lelouch vi Britannia',
    '"It doesn\'t matter if you\'re weak, as long as you don\'t give up." - Rock Lee',
    '"I\'ll take a thousand steps forward even if I have to crawl." - Tanjiro Kamado',
    '"A world without pain is a world without growth." - Mushoku Tensei',
    '"In the face of despair, you have no choice but to fight." - Eren Yeager',
    '"To be born free is an accident. To live free is a privilege." - Vinland Saga',
    '"A true warrior needs no sword." - Thors (Vinland Saga)',
    '"Power is not given to you. You have to take it." - Sung Jinwoo (Solo Leveling)',
    '"Fear is not evil. It tells you what weakness is." - Gildarts Clive (Fairy Tail)',
    '"If you can\'t do something, then don\'t. Focus on what you can do." - Shigeo Kageyama (Mob Psycho 100)',
    '"The more you know, the less you need." - Yato (Noragami)',
    '"There is no greater agony than bearing an untold story inside you." - Erased',
    '"If you only see one side, you\'ll never understand the whole picture." - Hange Zoe (Attack on Titan)',
    '"You can\'t connect the dots looking forward; you can only connect them looking backward." - Steins;Gate',
    '"The moment you think of giving up, think of the reason why you held on so long." - Naruto',
    '"It\'s impossible to be who you were yesterday. We are all meant to change." - Mushoku Tensei',
    '"I\'ll bet being strong is lonely, but being weak is lonely too." - Denji (Chainsaw Man)',
    '"Revenge is not justice. It\'s just our own anger." - Vinland Saga',
    '"If you die, you\'re dead. That\'s all there is to it." - Levi Ackerman',
    '"Those who stand at the top determine what\'s wrong and what\'s right!" - Lelouch vi Britannia',
    '"I hate perfection. To be perfect is to be unable to improve." - Shigeo Kageyama (Mob Psycho 100)',
    '"My currently watching anime is always my favorite anime" - Fardin (Admin)'
  ];
  var quoteIndex = -1, quoteTimer = null, quoteFadeTimer = null, quotePaused = false;
  function displayQuote(index) {
    var el = document.getElementById('animeQuote');
    if (!el) return;
    quoteIndex = (index + ANIME_QUOTES.length) % ANIME_QUOTES.length;
    var q = ANIME_QUOTES[quoteIndex];
    el.style.opacity = '0';
    if (quoteFadeTimer) clearTimeout(quoteFadeTimer);
    quoteFadeTimer = setTimeout(function() {
      el.innerHTML = q.replace(/\(([^)]+)\)/g, '<span style="color:#ADFF2F;font-weight:600">($1)</span>');
      el.style.opacity = '1';
    }, 240);
  }
  function autoQuote() {
    /* sequential rotation avoids showing the same quote twice in a row */
    displayQuote(quoteIndex + 1 + (Math.random() < 0.12 ? 2 : 0));
  }
  function nextQuote() { displayQuote(quoteIndex + 1); resetAutoTimer(); }
  function prevQuote() { displayQuote(quoteIndex - 1); resetAutoTimer(); }
  function resetAutoTimer() {
    if (quoteTimer) clearInterval(quoteTimer);
    window.__quoteTimer = quoteTimer = setInterval(function() {
      // no point rotating a quote nobody can see, while counters run, or on hover
      if (document.hidden || hubCounting() || quotePaused) return;
      autoQuote();
    }, 9000);
  }
  setTimeout(function() {
    resetAutoTimer();
    var start = Math.floor(Math.random() * ANIME_QUOTES.length);
    displayQuote(start);
    var wrap = document.querySelector('.quote-wrap');
    var el = document.getElementById('animeQuote');
    if (el) el.setAttribute('aria-live', 'polite');
    if (wrap) {
      wrap.addEventListener('mouseenter', function () { quotePaused = true; });
      wrap.addEventListener('mouseleave', function () { quotePaused = false; });
      wrap.addEventListener('focusin', function () { quotePaused = true; });
      wrap.addEventListener('focusout', function () { quotePaused = false; });
    }
  }, 1000);
  document.getElementById('quotePrevBtn').onclick = prevQuote;
  document.getElementById('quoteNextBtn').onclick = nextQuote;

  // Init all enhancements on DOM ready (exactly once)
  var hubEnhancementsReady = false;
  var hubCardObserver = null;

  /* vii) Only cards near the viewport float. 291 infinite CSS animations
     collapsed to the ~8 the visitor can actually see. */
  function observeCardFloat() {
    var gridCards = document.querySelectorAll('#grid .card');
    if (!gridCards.length) return;           // other pages keep their own motion
    if (!('IntersectionObserver' in window)) {
      gridCards.forEach(function (c) { c.classList.add('card-live'); });
      return;
    }
    document.body.classList.add('hub-float-io');
    if (hubCardObserver) hubCardObserver.disconnect();
    hubCardObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        en.target.classList.toggle('card-live', en.isIntersecting);
      });
    }, { rootMargin: '240px 0px' });
    // mark the cards already near the fold synchronously — the observer
    // callback is async and a hidden tab may not deliver it at all
    var vh = window.innerHeight || 800;
    document.querySelectorAll('#grid .card').forEach(function (c) {
      var r = c.getBoundingClientRect();
      if (r.top < vh + 240 && r.bottom > -240) c.classList.add('card-live');
      hubCardObserver.observe(c);
    });
  }
  window.__observeCards = observeCardFloat;

  function initEnhancements() {
    if (hubEnhancementsReady) return;
    hubEnhancementsReady = true;

    injectCardEnhancements();
    injectWatchButtons();
    wireServerFaces();
    randomizeCardTilt();
    observeCardFloat();

    // ii) every floating card stays still for the first 12s after a reload
    document.body.classList.add('hub-quiet');
    var quietLeft = Math.max(0, hubCardQuietUntil - Date.now());
    setTimeout(function () { document.body.classList.remove('hub-quiet'); }, quietLeft);

    // vii) ambient dust is pure decoration — it can wait for the quiet window
    setTimeout(createAmbientParticles, quietLeft);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEnhancements);
  } else {
    initEnhancements();
  }

  /* ============================================================
     PERFORMANCE MODE MANAGER
     ============================================================ */
  var perfMode = 'advanced';
  var isPerfOpen = false;
  var lightDeviceDetected = false;

  function setPerfMode(mode) {
    perfMode = mode;
    try { localStorage.setItem('perfMode', mode); } catch (e) {}
    document.body.classList.remove('perf-no-thunder', 'perf-no-counter-anim',
      'perf-no-blink', 'perf-no-card-float', 'perf-no-heading-anim', 'perf-no-glow', 'perf-no-blur');
    // heavy modes can afford the full particle budget again
    window.__lightDevice = (mode === 'poor' || mode === 'low');

    if (mode === 'ultra') {
      if (window.__perfLightning) window.__perfLightning.start();
      if (window.__perfSakuraInterval) { clearInterval(window.__perfSakuraInterval); window.__perfSakuraInterval = null; }
      window.__perfSakuraInterval = setInterval(createSakura, 550);
      return;
    }
    if (mode === 'advanced') {
      document.body.classList.add('perf-no-card-float', 'perf-no-heading-anim');
      if (window.__perfLightning) window.__perfLightning.start();
      if (window.__perfSakuraInterval) { clearInterval(window.__perfSakuraInterval); window.__perfSakuraInterval = null; }
      window.__perfSakuraInterval = setInterval(createSakura, 550);
      return;
    }
    if (mode === 'high') {
      document.body.classList.add('perf-no-thunder', 'perf-no-blink', 'perf-no-card-float', 'perf-no-heading-anim');
      if (window.__perfLightning) window.__perfLightning.stop();
      if (window.__perfSakuraInterval) { clearInterval(window.__perfSakuraInterval); window.__perfSakuraInterval = null; }
      window.__perfSakuraInterval = setInterval(createSakura, 550);
      return;
    }
    if (mode === 'poor') {
      document.body.classList.add('perf-no-thunder', 'perf-no-counter-anim',
        'perf-no-blink', 'perf-no-card-float', 'perf-no-heading-anim', 'perf-no-glow', 'perf-no-blur');
      if (window.__perfLightning) window.__perfLightning.stop();
      if (window.__perfSakuraInterval) { clearInterval(window.__perfSakuraInterval); window.__perfSakuraInterval = null; }
      // stop the petals and the quote rotator entirely, and clear what is on screen
      window.__lightDevice = true;
      document.querySelectorAll('.sakura').forEach(function (s) { s.remove(); });
      if (window.__quoteTimer) { clearInterval(window.__quoteTimer); window.__quoteTimer = null; }
      return;
    }
    if (mode === 'low') {
      document.body.classList.add('perf-no-thunder', 'perf-no-counter-anim',
        'perf-no-blink', 'perf-no-card-float', 'perf-no-heading-anim', 'perf-no-glow', 'perf-no-blur');
      if (window.__perfLightning) window.__perfLightning.stop();
      if (window.__perfSakuraInterval) { clearInterval(window.__perfSakuraInterval); window.__perfSakuraInterval = null; }
      window.__lightDevice = true;
      document.querySelectorAll('.sakura').forEach(function (s) { s.remove(); });
      if (window.__quoteTimer) { clearInterval(window.__quoteTimer); window.__quoteTimer = null; }
      return;
    }
  }

  // Wire up the Graphics Mode UI
  function applyTheme(theme) {
    theme = theme === 'light' ? 'light' : 'dark';
    try { localStorage.setItem('themeMode', theme); } catch (e) {}
    document.body.classList.toggle('theme-light', theme === 'light');
    var popup = document.getElementById('perfPopup');
    if (popup) popup.querySelectorAll('.perf-theme-btn').forEach(function (b) {
      b.classList.toggle('perf-theme-btn--active', b.getAttribute('data-theme') === theme);
    });
  }
  function wirePerfUI() {
    var toggle = document.getElementById('perfToggle');
    var popup = document.getElementById('perfPopup');
    var close = document.getElementById('perfClose');
    if (!toggle || !popup) return;

    // Restore saved mode
    var saved;
    try { saved = localStorage.getItem('perfMode'); } catch (e) {}
    if (saved && ['advanced','high','poor','low','ultra'].indexOf(saved) >= 0) {
      setPerfMode(saved);
      popup.querySelectorAll('.perf-mode-btn').forEach(function (b) {
        b.classList.toggle('perf-mode-btn--active', b.getAttribute('data-mode') === saved);
      });
    }

    // Restore saved theme
    var savedTheme;
    try { savedTheme = localStorage.getItem('themeMode'); } catch (e) {}
    if (savedTheme === 'light' || savedTheme === 'dark') {
      applyTheme(savedTheme);
    } else {
      applyTheme('dark');
    }

    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      isPerfOpen = !isPerfOpen;
      popup.classList.toggle('perf-popup--open', isPerfOpen);
    });

    if (close) {
      close.addEventListener('click', function () {
        isPerfOpen = false;
        popup.classList.remove('perf-popup--open');
      });
    }

    popup.querySelectorAll('.perf-mode-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = this.getAttribute('data-mode');
        if (!mode) return;
        setPerfMode(mode);
        popup.querySelectorAll('.perf-mode-btn').forEach(function (b) {
          b.classList.remove('perf-mode-btn--active');
        });
        this.classList.add('perf-mode-btn--active');
        setTimeout(function () { isPerfOpen = false; popup.classList.remove('perf-popup--open'); }, 400);
      });
    });

    popup.querySelectorAll('.perf-theme-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var theme = this.getAttribute('data-theme');
        if (!theme) return;
        applyTheme(theme);
      });
    });

    document.addEventListener('click', function (e) {
      var icon = document.getElementById('perfToggle');
      if (isPerfOpen && icon && !icon.contains(e.target) && popup && !popup.contains(e.target)) {
        isPerfOpen = false;
        popup.classList.remove('perf-popup--open');
      }
    });
  }

  /* ── auto-detect a light device so the first paint is already smooth ──
     Weak phones used to start on "advanced" (heavy) and only stop lagging if
     the visitor found the Graphics Mode menu. Now we look at memory, CPU
     cores, screen size and DPR and pick a sensible default the first time. */
  function detectLightDevice() {
    var m = recommendedGraphicsMode();
    return m === 'poor' || m === 'low';
  }
  function recommendedGraphicsMode() {
    try {
      var mem = navigator.deviceMemory || 8;
      var cores = navigator.hardwareConcurrency || 8;
      var dpr = window.devicePixelRatio || 1;
      var mobile = (window.matchMedia && window.matchMedia('(max-width: 768px)').matches) ||
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
      var conn = navigator.connection;
      var slow = conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''));
      if (slow || mem <= 2 || cores <= 2) return 'poor';
      if (mem <= 4 || cores <= 4 || (mobile && dpr >= 3)) return 'low';
      if (mobile || mem <= 8 || cores <= 8 || dpr >= 2) return 'high';
      if (mem >= 16 && cores >= 12 && !mobile) return 'ultra';
    } catch (e) {}
    return 'advanced';
  }
  window.recommendedGraphicsMode = recommendedGraphicsMode;

  var _savedMode = null;
  try { _savedMode = localStorage.getItem('perfMode'); } catch (e) {}
  window.__lightDevice = detectLightDevice();

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    wirePerfUI();
  } else {
    document.addEventListener('DOMContentLoaded', wirePerfUI);
  }

  // First visit: let the device pick the mode instead of forcing one setting.
  if (!_savedMode) {
    var autoMode = recommendedGraphicsMode();
    window.__lightDevice = (autoMode === 'poor' || autoMode === 'low');
    setPerfMode(autoMode);
    try { localStorage.setItem('perfMode', autoMode); } catch (e) {}
    setTimeout(function () {
      var popup = document.getElementById('perfPopup');
      if (popup) popup.querySelectorAll('.perf-mode-btn').forEach(function (b) {
        b.classList.toggle('perf-mode-btn--active', b.getAttribute('data-mode') === autoMode);
      });
    }, 400);
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    initEnhancements();
  } else {
    document.addEventListener('DOMContentLoaded', initEnhancements);
  }

  /* Consume SPA redirect from HTML/404.html (mobile-friendly).
     IMPORTANT: this must run AFTER every <script> has been parsed. Rewriting
     the URL earlier changes the document base, so the relative script tags
     below (JS/tierlist.js, seasonal.js, JS/stickmen.js) resolve against the deep
     path and 404 - e.g. /games/emoji -> /games/tierlist.js. Deferring it into
     routeOnPath() keeps the original base while those tags are loading. */
  function isKnownRoute(path) {
    if (!path || path === '/') return false;
    if (path === '/home' || path === '/my-anime-list') return true;
    if (path.indexOf('/games/') === 0) {
      var gname = path.slice('/games/'.length).replace(/\/+$/, '');
      if (window.AnimeGames && Array.isArray(window.AnimeGames.games)) {
        for (var gi = 0; gi < window.AnimeGames.games.length; gi++) {
          if (window.AnimeGames.games[gi].key === gname) return true;
        }
      }
      /* section aliases that were historically mistyped under /games/ */
      if (gname === 'top-5' || gname === 'top5' || gname === 'analysis' || gname === 'hot-takes' || gname === 'top-secrets') return true;
      /* the games list is not loaded yet on a cold open - trust the name */
      if (!window.AnimeGames && gname) return true;
      return false;
    }
    var known = ['/analysis', '/top-5', '/top-secrets', '/hot-takes', '/tier-list', '/aoy', '/waifus', '/tournament', '/anime-duel', '/anime-quest', '/anime-games'];
    for (var i = 0; i < known.length; i++) {
      if (path === known[i] || path.indexOf(known[i] + '/') === 0) return true;
    }
    return false;
  }
  function consumeSpaRedirect() {
    var redirect = null;
    try { redirect = sessionStorage.getItem('spaRedirect'); } catch (e) { redirect = null; }
    if (redirect) {
      try { sessionStorage.removeItem('spaRedirect'); } catch (e) {}
      var base = location.origin + '/my-anime-list';
      var path = redirect.replace(base, '').split('?')[0];
      /* only restore real routes - unknown paths stay on Home with a clean URL */
      if (isKnownRoute(path)) {
        try { history.replaceState(null, '', base + path); } catch (e) {}
      }
    }
  }

  // GitHub Pages SPA routing — auto-open feature based on URL path
  function routeOnPath() {
    consumeSpaRedirect();
    var p = window.location.pathname;
    if (p.endsWith('/home') || p === '/my-anime-list/' || p.endsWith('/my-anime-list') || p === '/' || p === '') {
      if (typeof goHome === 'function') goHome();
    } else if (p.endsWith('/anime-duel') && typeof toggleDuelMode === 'function') {
      toggleDuelMode();
    } else if (p.endsWith('/tournament') && typeof openTournament === 'function') {
      openTournament();
    } else if (p.endsWith('/aoy') && typeof showAllAwardWinners === 'function') {
      showAllAwardWinners();
    } else if (p.endsWith('/waifus') && typeof openWaifus === 'function') {
      openWaifus();
    } else if (/\/anime-games\/?$/.test(p)) {
      openGamesHub();
    } else if (/\/anime-quest\/?$/.test(p)) {
      var _qbtn = document.getElementById('animeQuestBtn');
      if (_qbtn) _qbtn.click();
    } else if (p.indexOf('/games/') > -1) {
      var gname = decodeURIComponent(p.split('/games/')[1] || '').replace(/\/+$/, '');
      /* top-5 / analysis / etc. are sections, not games - a stale /games/top-5
         (or any unknown game key) must not try to open a non-existent game */
      var isRealGame = false;
      if (gname && window.AnimeGames && Array.isArray(window.AnimeGames.games)) {
        for (var gi = 0; gi < window.AnimeGames.games.length; gi++) {
          if (window.AnimeGames.games[gi].key === gname) { isRealGame = true; break; }
        }
      }
      /* the game scripts load on demand, so on a cold open the list is not
         there yet - any name that is not a section alias is a game */
      if (!isRealGame && gname && !(window.AnimeGames && Array.isArray(window.AnimeGames.games))) {
        isRealGame = !(gname === 'top-5' || gname === 'top5' || gname === 'analysis' || gname === 'hot-takes' || gname === 'top-secrets');
      }
      if (!isRealGame) {
        /* a non-game path under /games/ (e.g. /games/top-5) is a section,
           not a broken game - route it to its real section instead of /home */
        var _btn = null;
        if (gname === 'top-5' || gname === 'top5') _btn = document.getElementById('topFiveSideBtn');
        else if (gname === 'analysis') _btn = document.getElementById('analysisSideBtn');
        else if (gname === 'hot-takes') _btn = document.getElementById('hotTakesBtn');
        else if (gname === 'top-secrets') _btn = document.getElementById('topSecretsBtn');
        if (_btn) { _btn.click(); }
        else if (typeof goHome === 'function') goHome();
      } else {
        loadGamesScripts().then(function () {
          if (typeof openGamesHub === 'function') openGamesHub();
          if (window.AnimeGames && typeof window.AnimeGames._openGameScreen === 'function') { setTimeout(function () { try { window.AnimeGames._openGameScreen(gname); } catch (e) {} }, 120); }
        }).catch(function (err) { if (window.console) console.error('games load:', err); });
      }
    } else if (p.endsWith('/hot-takes')) {
      var btn = document.getElementById('hotTakesBtn');
      if (btn) btn.click();
    } else if (p.endsWith('/tier-list')) {
      if (window.TierList && typeof window.TierList.open === 'function') window.TierList.open();
    } else if (p.endsWith('/analysis')) {
      var btn = document.getElementById('analysisSideBtn');
      if (btn) btn.click();
    } else if (p.endsWith('/top-5')) {
      var btn = document.getElementById('topFiveSideBtn');
      if (btn) btn.click();
    } else if (p.endsWith('/top-secrets')) {
      var btn = document.getElementById('topSecretsBtn');
      if (btn) btn.click();
    }
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    routeOnPath();
  } else {
    document.addEventListener('DOMContentLoaded', routeOnPath);
  }
})();

// === Service Worker Registration ===
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function() {
    navigator.serviceWorker.register('sw.js').catch(function () { });
  });
}

// === PWA Install Prompt ===
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', function(e) {
  e.preventDefault();
  deferredPrompt = e;
  var btn = document.getElementById('installAppBtn');
  if (btn) btn.style.display = '';
});

window.addEventListener('appinstalled', function() {
  deferredPrompt = null;
  var btn = document.getElementById('installAppBtn');
  if (btn) btn.style.display = 'none';
});

document.addEventListener('click', function(e) {
  var target = e.target.closest('#installAppBtn');
  if (!target) return;
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  deferredPrompt.userChoice.then(function(result) {
    if (result.outcome === 'accepted') {
      var btn = document.getElementById('installAppBtn');
      if (btn) btn.style.display = 'none';
    }
    deferredPrompt = null;
  });
});

// === ADMIN PANEL ===
const ADMIN_PIN = '114477';
const GITHUB_OWNER = 'fardinsenpai';
const GITHUB_REPO = 'my-anime-list';
const GITHUB_BRANCH = 'main';

// === ADMIN ACCESS: click All Genre 3 times ===
// Same secret as before — but the panel is its own page now (HTML/admin.html), so it opens
// as a blank tab instead of a pop-up. Pop-up blockers fall back to the old pop-up.
(function() {
  var count = 0, timer = null;
  document.addEventListener('click', function(e) {
    var pill = e.target.closest('.pill[data-genre="All"]');
    if (!pill) { count = 0; return; }
    count++;
    if (count === 3) {
      count = 0; clearTimeout(timer);
      var w = null;
      try { w = window.open('HTML/admin.html', 'fardinAdmin'); } catch (err) { w = null; }
      if (w) { try { w.focus(); } catch (err2) {} }
      else openAdmin();   // blocked? the old pop-up still works
    } else {
      clearTimeout(timer);
      timer = setTimeout(function() { count = 0; }, 800);
    }
  });
})();

function openAdmin() {
  var o = document.getElementById('adminOverlay');
  if (o) {
    o.classList.add('open');
    document.querySelectorAll('#adminPinScreen input').forEach(function(inp) { inp.value = ''; });
    document.getElementById('adminPinError').style.display = 'none';
    document.getElementById('adminPinScreen').style.display = 'block';
    document.getElementById('adminDashboard').style.display = 'none';
    var first = document.getElementById('adminPinInput');
    if (first) setTimeout(function() { first.focus(); }, 100);
  }
  (function() {
    var el = document.getElementById('adminPatDisplay');
    if (!el) return;
    // the PAT the owner saved in this browser (masked) - never in the code
    var p = '';
    try { p = localStorage.getItem('gh_pat') || ''; } catch (e) {}
    el.textContent = '';
  })();
}

function closeAdmin() {
  var o = document.getElementById('adminOverlay');
  if (o) o.classList.remove('open');
}

function movePin(inp, idx) {
  if (inp.value.length >= 1 && idx < 5) {
    var next = inp.parentElement.children[idx + 1];
    if (next) next.focus();
  }
  if (idx === 5 && inp.value.length >= 1) {
    checkAdminPin();
  }
}

function pinKey(inp, e, idx) {
  if (e.key === 'Backspace' && !inp.value && idx > 0) {
    var prev = inp.parentElement.children[idx - 1];
    if (prev) { prev.focus(); prev.value = ''; }
  }
}

var _legacyPinChecking = false;
function checkAdminPin() {
  if (_legacyPinChecking) return;
  var pin = '';
  var inputs = document.querySelectorAll('#adminPinScreen input');
  inputs.forEach(function(inp) { pin += inp.value; });
  var errBox = document.getElementById('adminPinError');
  function deny(text) {
    if (errBox) { errBox.textContent = text || '✕ ACCESS DENIED'; errBox.style.display = 'block'; }
    inputs.forEach(function(inp) { inp.value = ''; });
    var first = document.getElementById('adminPinInput');
    if (first) first.focus();
  }
  if (pin.length < 4) { deny(); return; }
  /* the Admin Panel PIN is checked by the Edge Function, never here */
  if (!window.FardinPins || typeof window.FardinPins.verifyAdmin !== 'function') {
    deny('✕ Could not check the PIN. Reload the page.');
    return;
  }
  _legacyPinChecking = true;
  window.FardinPins.verifyAdmin(pin).then(function (ok) {
    _legacyPinChecking = false;
    if (!ok) { deny(); return; }
    if (errBox) errBox.style.display = 'none';
    document.getElementById('adminPinScreen').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'block';
    initAdminGui();
  }).catch(function () {
    _legacyPinChecking = false;
    deny('✕ Could not check the PIN. Check your connection.');
  });
}

// === GUI ADMIN ===
var _selectedOtt = [], _selectedStudio = [], _selectedGenre = [];
var _watchId = 0, _readId = 0, _editId = 0, _awardId = 0;

function getUniqueOtt(all) {
  var freq = {};
  if (typeof OTT_DATA === 'object') Object.keys(OTT_DATA).forEach(function(k) { (OTT_DATA[k]||[]).forEach(function(v) { freq[v] = (freq[v]||0) + 1; }); });
  var sorted = Object.keys(freq).sort(function(a,b) { return (freq[b]||0) - (freq[a]||0); });
  return all ? sorted : sorted.slice(0, 50);
}

function getUniqueStudios(all) {
  var freq = {};
  if (typeof STUDIO_DATA === 'object') Object.keys(STUDIO_DATA).forEach(function(k) { (STUDIO_DATA[k]||[]).forEach(function(v) { freq[v] = (freq[v]||0) + 1; }); });
  var sorted = Object.keys(freq).sort(function(a,b) { return (freq[b]||0) - (freq[a]||0); });
  return all ? sorted : sorted.slice(0, 50);
}

function getUniqueGenres() {
  var set = {};
  document.querySelectorAll('#grid .card .back-genre').forEach(function(el) {
    (el.textContent||'').split(',').forEach(function(g) { var t = g.trim(); if (t) set[t] = 1; });
  });
  if (typeof TOP_5_DATA === 'object') Object.keys(TOP_5_DATA).forEach(function(g) { if (g) set[g] = 1; });
  return Object.keys(set).sort();
}

function showLoading() { var el = document.getElementById('adminLoading'); if (el) el.style.display = 'flex'; }
function hideLoading() { var el = document.getElementById('adminLoading'); if (el) el.style.display = 'none'; }

/* ── commit progress / step indicator ────────────────────────── */
function adStep(text) {
  var line = document.getElementById('adLoadingLine');
  var step = document.getElementById('adLoadingStep');
  if (line) line.textContent = line ? '⏳ ' + text : '';
  if (step) step.textContent = '';
}

/* ── localStorage commit log (success or failure, always recorded) ───── */
var COMMIT_LOG_KEY = 'admin_commit_log';
var COMMIT_LOG_MAX = 50;

function saveCommitResult(kind, ok, detail) {
  try {
    var log = [];
    var raw = localStorage.getItem(COMMIT_LOG_KEY);
    if (raw) { try { log = JSON.parse(raw); if (!Array.isArray(log)) log = []; } catch (e) { log = []; } }
    log.unshift({ t: new Date().toISOString(), k: kind, ok: !!ok, d: detail || '' });
    if (log.length > COMMIT_LOG_MAX) log.length = COMMIT_LOG_MAX;
    localStorage.setItem(COMMIT_LOG_KEY, JSON.stringify(log));
  } catch (e) { /* localStorage full — never block the UI */ }
}

/* ── the PAT vault: paste once, it stays ─────────────────────────── */
function initPatVault() {
  var input = document.getElementById('adminPatInput');
  if (!input) return;
  try {
    var saved = localStorage.getItem('gh_pat') || '';
    if (saved && !input.value) input.value = saved;
  } catch (e) {}
  if (input._patWired) return;
  input._patWired = true;
  var timer = null;
  function store() {
    var v = input.value.trim();
    if (!v) return;
    try { localStorage.setItem('gh_pat', v); } catch (e) {}
    if (typeof paintPatStatus === 'function') paintPatStatus();
  }
  input.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(store, 500);
  });
  input.addEventListener('change', store);
  input.addEventListener('blur', store);
  /* the status line tells the visitor right away that a PAT is remembered */
  if (typeof paintPatStatus === 'function') paintPatStatus();
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPatVault);
} else {
  initPatVault();
}

function getPat() { return localStorage.getItem('gh_pat'); }

function savePat() {
  var pat = document.getElementById('adminPatInput').value.trim();
  if (!pat) return;
  localStorage.setItem('gh_pat', pat);
  msgOk('PAT saved');
}


async function githubFetch(path) {
  var pat = getPat();
  if (!pat) return null;
  var res = await fetch('https://api.github.com/repos/' + GITHUB_OWNER + '/' + GITHUB_REPO + '/contents/' + path + '?ref=' + GITHUB_BRANCH, {
    headers: { 'Authorization': 'token ' + pat, 'Accept': 'application/vnd.github.v3+json' }
  });
  if (!res.ok) return null;
  return await res.json();
}

async function githubCommit(path, content, message) {
  var pat = getPat();
  if (!pat) return false;
  try {
    var attempt = 0;
    while (attempt < 3) {
      var existing = await githubFetch(path);
      var body = { message: message, content: btoa(unescape(encodeURIComponent(content))), branch: GITHUB_BRANCH };
      if (existing && existing.sha) body.sha = existing.sha;
      var res = await fetch('https://api.github.com/repos/' + GITHUB_OWNER + '/' + GITHUB_REPO + '/contents/' + path, {
        method: 'PUT', headers: { 'Authorization': 'token ' + pat, 'Accept': 'application/vnd.github.v3+json', 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (res.ok) break;
      if (res.status === 409 && attempt < 2) {
        attempt++;
        await new Promise(function (r) { setTimeout(r, 600 * attempt); });
        continue;
      }
      return false;
    }
    return true;
  } catch(e) { return false; }
}

function switchAdminTab(tab) {
  document.querySelectorAll('.admin-g-tab').forEach(function(t) { t.classList.toggle('active', t.dataset.tab === tab); });
  document.querySelectorAll('.admin-g-content').forEach(function(c) { c.classList.toggle('active', c.id === 'tab' + tab.charAt(0).toUpperCase() + tab.slice(1)); });
  if (tab === 'add') { renderPills('ott', ''); renderPills('studio', ''); renderPills('genre', ''); }
  if (tab === 'ai') { updateAiStatus(); refreshAiModels(); renderAvatarPicker(); }
}

// ===== AI CHATBOT MODEL PICKER (admin — rewrites GROQ_MODELS in script.js on GitHub) =====
var GROQ_MODELS_DEFAULT = ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'];

function geminiConfigured() {
  return !!(GEMINI_API_KEYS && GEMINI_API_KEYS.length) ||
    !!(GEMINI_API_KEY && !/^GEMINI_KEY_/.test(GEMINI_API_KEY));
}
/* Gemini is only trusted while at least one model is healthy. If every graded
   model is red, Groq becomes/stays the primary provider automatically. */
function geminiHealthy() {
  try {
    var q = JSON.parse(localStorage.getItem('ai_model_quality') || '{}') || {};
    var graded = Object.keys(q).filter(function (m) { return q[m] === 'green' || q[m] === 'yellow' || q[m] === 'red'; });
    if (!graded.length) return true; /* not tested yet - let it try, Groq is the fallback */
    return graded.some(function (m) { return q[m] === 'green' || q[m] === 'yellow'; });
  } catch (e) { return false; }
}
function ensurePrimaryProvider() {
  if (AI_PROVIDER === 'gemini' && (!geminiConfigured() || !geminiHealthy())) {
    AI_PROVIDER = 'groq';
    return false;
  }
  return true;
}
function updateAiStatus() {
  var switched = !ensurePrimaryProvider();
  var el = document.getElementById('aiModelStatus');
  if (el) el.textContent = 'Primary provider: ' + AI_PROVIDER.toUpperCase() +
    '  |  Groq model: ' + GROQ_MODELS[0] + '  (+' + (GROQ_MODELS.length - 1) + ' fallbacks)' +
    '  |  Gemini: ' + (geminiConfigured() ? (geminiHealthy() ? 'ready' : 'unhealthy') : 'no key');
  var ps = document.getElementById('aiProviderSelect');
  if (ps) ps.value = AI_PROVIDER;
  var gm = document.getElementById('geminiModelSelect');
  if (gm && GEMINI_MODELS && GEMINI_MODELS[0]) gm.value = GEMINI_MODELS[0];
  applySavedAiColors();
  var st = document.getElementById('aiProviderStatus');
  if (st) {
    st.textContent = switched
      ? '⚠ Gemini is not working — Groq is now the primary provider.'
      : (geminiConfigured()
        ? (geminiHealthy() ? '✅ Gemini ready — provider: ' + AI_PROVIDER.toUpperCase() : '⚠ Gemini models unhealthy — using Groq.')
        : 'ℹ Gemini key not set — Groq is the primary provider.');
  }
}

/* model health colours survive reloads in localStorage */
var AI_QUALITY_KEY = 'ai_model_quality';
function getAiQuality() {
  try { return JSON.parse(localStorage.getItem(AI_QUALITY_KEY) || '{}') || {}; } catch (e) { return {}; }
}
function colorModelOption(sel, model, quality) {
  var opt = sel && sel.querySelector('option[value="' + model + '"]');
  if (!opt) return;
  var bg = quality === 'green' ? '#187a46' : quality === 'yellow' ? '#8a6b18' : '#8c2739';
  opt.style.background = bg;
  opt.style.color = '#fff';
}
function applySavedAiColors() {
  var q = getAiQuality();
  ['aiModelSelect', 'geminiModelSelect'].forEach(function (id) {
    var sel = document.getElementById(id);
    if (!sel) return;
    Array.prototype.forEach.call(sel.options, function (o) {
      if (q[o.value]) colorModelOption(sel, o.value, q[o.value]);
    });
  });
}
async function gradeGeminiModels(models) {
  var sel = document.getElementById('geminiModelSelect');
  var key = (GEMINI_API_KEYS && GEMINI_API_KEYS[0]) || GEMINI_API_KEY;
  if (!sel || !key || /^GEMINI_KEY_/.test(key)) return;
  var q = getAiQuality();
  var list = (models || []).slice(0, 8);
  for (var i = 0; i < list.length; i++) {
    var model = list[i];
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key);
    var started = Date.now();
    var quality = 'red';
    try {
      var ctl = (typeof AbortController === 'function') ? new AbortController() : null;
      var timer = ctl ? setTimeout(function () { ctl.abort(); }, 6000) : null;
      var r;
      if (proxyReady()) {
        r = await proxyCall('gemini', 'chat', { contents: [{ role: 'user', parts: [{ text: 'hi' }] }], generationConfig: { maxOutputTokens: 8 } }, model);
      } else {
        r = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'hi' }] }], generationConfig: { maxOutputTokens: 8 } }),
          signal: ctl ? ctl.signal : undefined
        });
      }
      if (timer) clearTimeout(timer);
      var ms = Date.now() - started;
      quality = r.ok ? (ms < 2500 ? 'green' : 'yellow') : 'red';
    } catch (e) { quality = 'red'; }
    q[model] = quality;
    try { localStorage.setItem(AI_QUALITY_KEY, JSON.stringify(q)); } catch (e) {}
    colorModelOption(sel, model, quality);
  }
}

async function refreshGeminiModels() {
  var sel = document.getElementById('geminiModelSelect');
  var st = document.getElementById('aiProviderStatus');
  if (!sel) return;
  var key = (GEMINI_API_KEYS && GEMINI_API_KEYS[0]) || GEMINI_API_KEY;
  if (!key || /^GEMINI_KEY_/.test(key)) {
    if (st) st.textContent = 'Add GEMINI_KEY_1 secret first, then redeploy.';
    return;
  }
  if (st) st.textContent = 'fetching Gemini model list...';
  try {
    var j;
    if (proxyReady()) {
      var gm = await proxyCall('gemini', 'models', null, GEMINI_MODELS[0]);
      if (!gm.ok) throw new Error('proxy HTTP ' + gm.status);
      j = gm.data;
    } else {
      var r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(key));
      j = await r.json();
      if (!r.ok) throw new Error('HTTP ' + r.status);
    }
    if (!j.models) throw new Error('no Gemini models returned');
    var names = j.models.filter(function (m) {
      var methods = m.supportedGenerationMethods || [];
      return methods.indexOf('generateContent') > -1 && /gemini/i.test(m.name || '');
    }).map(function (m) { return String(m.name).replace(/^models\//, ''); });
    if (!names.length) throw new Error('no Gemini models returned');
    sel.innerHTML = names.map(function (n) {
      return '<option value="' + n + '">' + n + '</option>';
    }).join('');
    if (GEMINI_MODELS[0]) sel.value = GEMINI_MODELS[0];
    applySavedAiColors();
    if (st) st.textContent = names.length + ' Gemini models loaded — testing health (green/yellow/red)…';
    gradeGeminiModels(names);
  } catch (e) {
    if (st) st.textContent = 'Gemini list error: ' + (e && e.message ? e.message : e);
  }
}

async function saveAiProvider() {
  var sel = document.getElementById('aiProviderSelect');
  var gm = document.getElementById('geminiModelSelect');
  var st = document.getElementById('aiProviderStatus');
  if (!sel) return;
  var provider = sel.value === 'gemini' ? 'gemini' : 'groq';
  var model = gm ? gm.value : 'gemini-3-flash-preview';
  if (provider === 'gemini' && (!geminiConfigured() || !geminiHealthy())) {
    if (st) st.textContent = '❌ Cannot use Gemini: no key or every graded model is red. Groq stays primary.';
    sel.value = 'groq';
    return;
  }
  try {
    var res = await githubFetch('JS/script.js');
    var text = typeof res === 'string' ? res : (res && res.content ? decodeURIComponent(escape(atob(res.content.replace(/\s/g, '')))) : null);
    if (!text) throw new Error('could not read script.js');
    if (!/(?:const|let|var) AI_PROVIDER = '[^']*';/.test(text)) throw new Error('AI_PROVIDER line not found');
    if (!/(?:const|let|var) GEMINI_MODELS = \[[^\]]*\];/.test(text)) throw new Error('GEMINI_MODELS line not found');
    text = text.replace(/(?:const|let|var) AI_PROVIDER = '[^']*';/, "let AI_PROVIDER = '" + provider + "';");
    text = text.replace(/(?:const|let|var) GEMINI_MODELS = \[[^\]]*\];/, "let GEMINI_MODELS = ['" + model + "'];");
    var ok = await githubCommit('JS/script.js', text, 'admin: AI provider ' + provider + ' / ' + model);
    if (!ok) throw new Error('GitHub commit failed');
    AI_PROVIDER = provider;
    GEMINI_MODELS = [model];
    if (st) st.textContent = '✅ SUCCESS — committed JS/script.js with primary provider ' + provider.toUpperCase() +
      ' / model ' + model + '. It goes live after the Pages deploy finishes.';
    updateAiStatus();
  } catch (e) {
    if (st) st.textContent = '❌ FAILED — could not change provider to ' + provider.toUpperCase() + ': ' +
      (e && e.message ? e.message : e) + '. Check the GitHub PAT and that JS/script.js is writable, then try again.';
  }
}

async function refreshAiModels() {
  var sel = document.getElementById('aiModelSelect');
  var status = document.getElementById('aiModelListStatus');
  if (!sel || !status) return;
  status.textContent = 'fetching Groq model list...';
  try {
    var data;
    if (proxyReady()) {
      var gr = await proxyCall('groq', 'models', null);
      if (!gr.ok) throw new Error('proxy HTTP ' + gr.status);
      data = gr.data;
    } else {
      var res = await fetch('https://api.groq.com/openai/v1/models', { headers: { 'Authorization': 'Bearer ' + GROQ_API_KEYS[0] } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      data = await res.json();
    }
    var deny = /prompt-guard|safeguard|whisper|orpheus|tts|embed|stable-diffusion/i;
    var list = (data.data || []).filter(function(m) {
      if (m.active === false) return false;
      var input = m.input_modalities || ['text'];
      var output = m.output_modalities || ['text'];
      if (input.indexOf('text') === -1 || output.indexOf('text') === -1) return false;
      return !deny.test(m.id);
    }).sort(function(a, b) { return (b.created || 0) - (a.created || 0); });
    sel.innerHTML = list.map(function(m) {
      var d = m.created ? new Date(m.created * 1000).toISOString().slice(0, 10) : '';
      return '<option value="' + m.id.replace(/"/g, '&quot;') + '">' + m.id + (d ? '  ·  added ' + d : '') + '</option>';
    }).join('');
    status.textContent = list.length + ' chat models found (newest first)';
  } catch (e) {
    status.textContent = 'Could not load list: ' + e.message;
  }
}

function saveAiModel() {
  var sel = document.getElementById('aiModelSelect');
  if (!sel || !sel.value) { msgFail('No model selected — press REFRESH LIST first'); return; }
  var picked = sel.value.replace(/['"\\\[\]\s;]/g, ''); // model ids are [a-z0-9/.-_]; strip anything code-like
  var chain = [picked].concat(GROQ_MODELS.filter(function(m) { return m !== picked; })).slice(0, 5);
  updateModelOnGithub(chain, 'set primary model to ' + picked);
}

function resetAiModel() {
  updateModelOnGithub(GROQ_MODELS_DEFAULT.slice(), 'restore default model chain');
}

async function updateModelOnGithub(chain, why) {
  if (!getPat()) { msgFail('Save your PAT first (field at the top of the panel)'); return; }
  var file = await githubFetch('JS/script.js');
  if (!file || !file.content) { msgFail('Could not fetch script.js from GitHub — check PAT'); return; }
  var text;
  try { text = decodeURIComponent(escape(atob(file.content))); } catch (e) { msgFail('Could not decode script.js'); return; }
  if (!/(?:const|let|var) GROQ_MODELS = \[[^\]]*\];/.test(text)) { msgFail('GROQ_MODELS line not found in script.js'); return; }
  var newLine = 'let GROQ_MODELS = [' + chain.map(function(m) { return "'" + m + "'"; }).join(', ') + '];';
  var updated = text.replace(/(?:const|let|var) GROQ_MODELS = \[[^\]]*\];/, newLine);
  if (updated === text) { msgFail('Model line unchanged — nothing to commit'); return; }
  var ok = await githubCommit('JS/script.js', updated, 'feat(chatbot): admin ' + why);
  if (ok) {
    GROQ_MODELS = chain;
    updateAiStatus();
    msgOk('Committed to GitHub ✓ — chatbot uses it in ~1 min');
  } else {
    msgFail('GitHub commit failed — check PAT and try again');
  }
}

// ===== AVATAR PICKER (admin) — publishes the CHAT_AVATARS line in script.js on GitHub =====
const AVATAR_STRIP_ORDER = ['sharingan', 'rinnegan', 'kitsune', 'neko', 'sakura', 'samurai', 'ramen', 'chibi', 'person'];

function renderAvatarPicker() {
  var body = document.getElementById('avatarPickerBody');
  if (!body) return;
  body.innerHTML = ['ai', 'user'].map(function(side) {
    var title = side === 'ai' ? '🤖 SENPAI (AI)' : '👤 YOU (CHAT VISITOR)';
    return '' +
      '<div class="av-group" data-side="' + side + '">' +
        '<div class="av-head">' +
          '<span class="av-title">' + title + '</span>' +
          '<button class="av-mini" onclick="pickAvatarImage(\'' + side + '\')">📷 UPLOAD</button>' +
          '<button class="av-mini" onclick="resetAvatar(\'' + side + '\')">↺ RESET</button>' +
        '</div>' +
        '<div class="av-rail">' +
          '<button class="av-nav" onclick="scrollAvatarStrip(\'' + side + '\',-1)" aria-label="previous 3">◀</button>' +
          '<div class="av-strip" id="avStrip-' + side + '"></div>' +
          '<button class="av-nav" onclick="scrollAvatarStrip(\'' + side + '\',1)" aria-label="next 3">▶</button>' +
        '</div>' +
        '<div class="av-current" id="avCurrent-' + side + '">current: …</div>' +
        '<details class="av-chars" ontoggle="charSectionToggled(this)" open>' +
          '<summary>🎴 ANIME CHARACTERS <span class="av-src">AniList</span></summary>' +
          '<div class="av-search">' +
            '<input type="text" id="avCharQuery-' + side + '" placeholder="search a character…" onkeydown="if(event.key===\'Enter\'){event.preventDefault();searchCharacters(\'avCharQuery-' + side + '\');}">' +
            '<button onclick="searchCharacters(\'avCharQuery-' + side + '\')" aria-label="Search characters">🔎</button>' +
          '</div>' +
          '<div class="av-grid" data-char-target="' + side + '" id="avCharGrid-' + side + '"></div>' +
          '<div class="av-characts">' +
            '<button class="av-mini" onclick="resetCharSearch(\'avCharQuery-' + side + '\')">🔥 TOP 30</button>' +
            '<button class="av-mini" onclick="loadMoreCharacters()">⤓ 30 MORE</button>' +
          '</div>' +
        '</details>' +
        '<input type="file" accept="image/*" id="avFile-' + side + '" style="display:none" onchange="onAvatarFile(\'' + side + '\', this)">' +
      '</div>';
  }).join('');
  fillAvatarStrip('ai');
  fillAvatarStrip('user');
  updateAvatarCurrentLabels();
  renderCharGrids();
  if (!CHAR_STATE.list.length && !CHAR_STATE.busy && !CHAR_STATE.error) loadCharacters(true);
}

function fillAvatarStrip(side) {
  var strip = document.getElementById('avStrip-' + side);
  if (!strip) return;
  strip.innerHTML = AVATAR_STRIP_ORDER.map(function(id) {
    var p = AVATAR_PRESETS[id];
    return '<button class="av-item" data-side="' + side + '" data-av="preset:' + id + '" onclick="choosePreset(\'' + side + '\',\'' + id + '\')" title="' + p.label + '">' +
      '<span class="av-thumb" style="background:' + p.bg + ';border-color:' + p.border + ';box-shadow:' + p.glow + ';">' + p.svg + '</span>' +
      '<span class="av-name">' + p.label + '</span>' +
    '</button>';
  }).join('');
  refreshAvatarSelection(side);
}

function refreshAvatarSelection(side) {
  var strip = document.getElementById('avStrip-' + side);
  if (!strip) return;
  var cur = publishedAvatar(side);   // the admin edits what everyone sees
  strip.querySelectorAll('.av-item').forEach(function(b) {
    b.classList.toggle('sel', b.getAttribute('data-av') === cur);
  });
}

function updateAvatarCurrentLabels() {
  ['ai', 'user'].forEach(function(side) {
    var el = document.getElementById('avCurrent-' + side);
    if (!el) return;
    el.textContent = 'current: ' + avatarValueLabel(publishedAvatar(side));
  });
}

// one page = exactly 3 avatars (shared pager, see pageAvatarStrip)
function scrollAvatarStrip(side, dir) {
  pageAvatarStrip(document.getElementById('avStrip-' + side), dir);
}

function choosePreset(side, id) {
  setChatAvatar(side, 'preset:' + id, id + ' for the ' + side + ' avatar');
}

function resetAvatar(side) {
  setChatAvatar(side, side === 'user' ? 'preset:person' : 'preset:sharingan', 'reset the ' + side + ' avatar');
}

function pickAvatarImage(side) {
  var input = document.getElementById('avFile-' + side);
  if (input) input.click();
}

// Reads the chosen picture, square-crops it to 256x256 and commits it to avatars/ in the repo
async function onAvatarFile(side, input) {
  var file = input && input.files && input.files[0];
  if (!file) return;
  if (!getPat()) { msgFail('Save your PAT first (field at the top of the panel)'); input.value = ''; return; }
  showLoading();
  try {
    var dataUrl = await resizeAvatarImage(file, 256);
    var mime = dataUrl.slice(5, dataUrl.indexOf(';'));
    var ext = mime.indexOf('webp') > -1 ? 'webp' : (mime.indexOf('png') > -1 ? 'png' : 'jpg');
    var path = 'avatars/' + (side === 'user' ? 'user' : 'ai') + '-avatar.' + ext;
    var ok = await commitBase64(path, dataUrl.slice(dataUrl.indexOf(',') + 1), 'feat(chat): upload the ' + side + ' avatar picture');
    if (!ok) { msgFail('Picture upload failed — check the PAT'); return; }
    await setChatAvatar(side, 'img:' + path + '?v=' + Date.now(), 'picture for the ' + side + ' avatar');
  } catch (e) {
    msgFail('Could not read that picture');
  } finally {
    hideLoading();
    input.value = '';
  }
}

function resizeAvatarImage(file, size) {
  return new Promise(function(resolve, reject) {
    var reader = new FileReader();
    reader.onerror = function() { reject(new Error('read failed')); };
    reader.onload = function() {
      var img = new Image();
      img.onerror = function() { reject(new Error('decode failed')); };
      img.onload = function() {
        var c = document.createElement('canvas');
        c.width = size; c.height = size;
        var ctx = c.getContext('2d');
        var s = Math.min(img.width, img.height) || size;
        ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
        var out = '';
        try { out = c.toDataURL('image/webp', 0.9); } catch (e) { out = ''; }
        if (out.indexOf('data:image/webp') !== 0) out = c.toDataURL('image/png');
        resolve(out);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Same as githubCommit, but the content is already base64 (used for pictures)
async function commitBase64(path, base64, message) {
  var pat = getPat();
  if (!pat) return false;
  try {
    var existing = await githubFetch(path);
    var body = { message: message, content: base64, branch: GITHUB_BRANCH };
    if (existing && existing.sha) body.sha = existing.sha;
    var res = await fetch('https://api.github.com/repos/' + GITHUB_OWNER + '/' + GITHUB_REPO + '/contents/' + path, {
      method: 'PUT',
      headers: { 'Authorization': 'token ' + pat, 'Accept': 'application/vnd.github.v3+json', 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    return res.ok;
  } catch (e) { return false; }
}

async function setChatAvatar(side, value, why) {
  if (!getPat()) { msgFail('Save your PAT first (field at the top of the panel)'); return; }
  if (!/^(preset:[a-z0-9-]+|img:[A-Za-z0-9._\-\/]+(\?v=[0-9]+)?|img:https?:\/\/[^\s'"\\]+)$/.test(value)) { msgFail('Unsupported avatar value'); return; }
  showLoading();
  try {
    var file = await githubFetch('JS/script.js');
    if (!file || !file.content) { msgFail('Could not fetch script.js from GitHub — check the PAT'); return; }
    var text;
    try { text = decodeURIComponent(escape(atob(file.content))); } catch (e) { msgFail('Could not decode script.js'); return; }
    if (!/(?:const|let|var) CHAT_AVATARS = \{[^}]*\};/.test(text)) { msgFail('CHAT_AVATARS line not found in script.js'); return; }
    // the OTHER side's value comes from the file on GitHub — never from this browser's own pick
    var m = /(?:const|let|var) CHAT_AVATARS = \{([^}]*)\};/.exec(text);
    var next = { ai: 'preset:sharingan', user: 'preset:person' };
    if (m) {
      var aiMatch = /ai:\s*'([^']*)'/.exec(m[1]);
      var userMatch = /user:\s*'([^']*)'/.exec(m[1]);
      if (aiMatch) next.ai = aiMatch[1];
      if (userMatch) next.user = userMatch[1];
    }
    next[side] = value;
    var newLine = "let CHAT_AVATARS = { ai: '" + next.ai.replace(/['\\]/g, '') + "', user: '" + next.user.replace(/['\\]/g, '') + "' };";
    var updated = text.replace(/(?:const|let|var) CHAT_AVATARS = \{[^}]*\};/, newLine);
    if (updated === text) { msgOk('That avatar is already published'); return; }
    var ok = await githubCommit('JS/script.js', updated, 'feat(chat): ' + why);
    if (!ok) { msgFail('Publish failed — check the PAT'); return; }
    CHAT_AVATARS = next;
    repaintAllAvatars();
    refreshAvatarSelection(side);
    updateAvatarCurrentLabels();
    msgOk('Avatar published ✓ — live for everyone in ~1-10 min');
  } finally {
    hideLoading();
  }
}

function initAdminGui() {
  var pat = getPat();
  var sk = getPat(); if (sk) document.getElementById('adminPatInput').value = sk;
  loadTop5Form();
  loadAwardsForm();
  renderPills('ott', '');
  renderPills('studio', '');
  renderPills('genre', '');
  renderSelectedPills();
  document.getElementById('adminAddTitle').value = '';
  document.getElementById('adminAddImg').value = '';
  document.getElementById('adminAddSeason').value = '';
  document.getElementById('adminAddEps').value = '';
  document.getElementById('adminAddRating').value = '';
  document.getElementById('adminAddSeasonLabel').value = '';
  var today = new Date().toLocaleDateString('en-GB');
  var dateInput = document.getElementById('adminDateInput');
  if (dateInput) dateInput.value = today;
  var ac = document.getElementById('animeCount'), sc = document.getElementById('seasonCount'), ec = document.getElementById('episodeCount');
  var acv = ac ? ac.textContent : '0', scv = sc ? sc.textContent : '0', ecv = ec ? ec.textContent : '0';
  if (document.getElementById('adminStatsAnime')) document.getElementById('adminStatsAnime').placeholder = 'Current: ' + acv;
  if (document.getElementById('adminStatsSeasons')) document.getElementById('adminStatsSeasons').placeholder = 'Current: ' + scv;
  if (document.getElementById('adminStatsEps')) document.getElementById('adminStatsEps').placeholder = 'Current: ' + ecv;
  if (document.getElementById('adminStatsAnime')) document.getElementById('adminStatsAnime').value = '';
  if (document.getElementById('adminStatsSeasons')) document.getElementById('adminStatsSeasons').value = '';
  if (document.getElementById('adminStatsEps')) document.getElementById('adminStatsEps').value = '';
  switchAdminTab('watch');
}

function loadTop5Form() {
  var form = document.getElementById('adminTop5Form');
  if (!form) return;
  form.innerHTML = '';
  Object.keys(TOP_5_DATA).forEach(function(g) {
    var ids = TOP_5_DATA[g];
    var div = document.createElement('div');
    div.className = 'admin-g-group';
    div.innerHTML = '<div class="admin-g-group-label">' + g + '</div><div class="admin-g-id-row">' +
      ids.map(function(id, i) { return '<input type="number" class="admin-g-id-input" data-genre="' + g + '" data-idx="' + i + '" value="' + id + '">'; }).join('') +
    '</div>';
    form.appendChild(div);
  });
}

function loadAwardsForm() {
  var form = document.getElementById('adminAwardsForm');
  if (!form) return;
  form.innerHTML = '';
  Object.keys(AWARD_WINNERS).forEach(function(year) {
    var entry = AWARD_WINNERS[year];
    var div = document.createElement('div');
    div.className = 'admin-g-group';
    div.innerHTML = '<div class="admin-g-group-label">' + year + '</div>' +
      '<div style="display:flex;gap:6px;align-items:center;">' +
      '<input type="number" class="admin-g-id-input" data-year="' + year + '" value="' + entry.id + '" placeholder="ID" style="width:50px;">' +
      '<input type="text" class="admin-g-title-input" data-year="' + year + '" value="' + entry.title.replace(/"/g,'&quot;') + '" placeholder="Title" style="flex:1;">' +
      '</div>';
    form.appendChild(div);
  });
}

function searchAwardAnime(q) {
  var container = document.getElementById('adminAwardResults');
  if (!container) return;
  container.innerHTML = '';
  if (!q || q.length < 1) return;
  q = q.toLowerCase();
  var found = 0;
  document.querySelectorAll('#grid .card').forEach(function(c) {
    var t = c.querySelector('.title');
    var n = c.querySelector('.number');
    if (!t || !n) return;
    if (!t.textContent.toLowerCase().includes(q)) return;
    if (found >= 18) return;
    found++;
    var img = c.querySelector('.poster-wrap img');
    var id = parseInt(n.textContent.replace(/\D/g, ''));
    var div = document.createElement('div');
    div.style.cssText = 'display:flex;align-items:center;gap:4px;padding:3px;border-radius:3px;background:rgba(0,255,65,0.02);border:1px solid rgba(0,255,65,0.06);cursor:pointer;transition:all 0.15s;font-family:monospace;';
    div.onmouseover = function() { this.style.background = 'rgba(0,255,65,0.06)'; this.style.borderColor = 'rgba(0,255,65,0.15)'; };
    div.onmouseout = function() { this.style.background = 'rgba(0,255,65,0.02)'; this.style.borderColor = 'rgba(0,255,65,0.06)'; };
    div.innerHTML = (img ? '<img src="' + img.src + '" style="width:24px;height:34px;object-fit:cover;border-radius:2px;flex-shrink:0;">' : '') + '<span style="font-size:9px;color:rgba(0,255,65,0.5);">#' + id + '</span><span style="font-size:9px;color:rgba(0,255,65,0.7);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + t.textContent + '</span>';
    div.setAttribute('data-id', id);
    div.onclick = function() { selectAwardAnime(parseInt(this.getAttribute('data-id'))); };
    container.appendChild(div);
  });
}

function selectAwardAnime(id) {
  _awardId = id;
  document.querySelectorAll('#adminAwardResults > div').forEach(function(d) {
    d.style.borderColor = 'rgba(0,255,65,0.06)';
    d.style.background = 'rgba(0,255,65,0.02)';
    if (parseInt(d.getAttribute('data-id')) === id) {
      d.style.borderColor = '#00ff41';
      d.style.background = 'rgba(0,255,65,0.1)';
    }
  });
  document.querySelectorAll('#grid .card').forEach(function(c) {
    var numEl = c.querySelector('.number');
    var nid = numEl ? parseInt(numEl.textContent.replace(/\D/g, '')) : 0;
    if (nid === id) {
      var title = c.querySelector('.title');
      var img = c.querySelector('.poster-wrap img');
      var preview = document.getElementById('adminAwardPreview');
      var previewImg = document.getElementById('adminAwardPreviewImg');
      var previewTitle = document.getElementById('adminAwardPreviewTitle');
      var previewId = document.getElementById('adminAwardPreviewId');
      if (preview) preview.style.display = 'block';
      if (previewImg && img) previewImg.src = img.src;
      if (previewTitle && title) previewTitle.textContent = title.textContent;
      if (previewId) previewId.textContent = '#' + id;
    }
  });
}

function addAwardFromSelection() {
  var year = (document.getElementById('adminAwardYear').value || '').trim();
  if (!_awardId) { msgFail('Select an anime first'); return; }
  if (!year) { msgFail('Enter a year'); return; }
  var form = document.getElementById('adminAwardsForm');
  var existing = form.querySelectorAll('.admin-g-group .admin-g-group-label');
  var dup = false;
  [].forEach.call(existing, function(l) { if (l.textContent === year) dup = true; });
  if (dup) { msgFail('Year ' + year + ' already exists in list'); return; }
  var title = document.getElementById('adminAwardPreviewTitle').textContent || '';
  var div = document.createElement('div');
  div.className = 'admin-g-group';
  div.innerHTML = '<div class="admin-g-group-label">' + year + '</div>' +
    '<div style="display:flex;gap:6px;align-items:center;">' +
    '<input type="number" class="admin-g-id-input" value="' + _awardId + '" placeholder="ID" style="width:50px;">' +
    '<input type="text" class="admin-g-title-input" value="' + title.replace(/"/g,'&quot;') + '" placeholder="Title" style="flex:1;">' +
    '<button class="admin-g-btn" onclick="this.closest(\'.admin-g-group\').remove()" style="flex-shrink:0;padding:6px 8px;">✕</button>' +
    '</div>';
  form.appendChild(div);
  document.getElementById('adminAwardYear').value = '';
  document.getElementById('adminAwardSearch').value = '';
  document.getElementById('adminAwardResults').innerHTML = '';
  document.getElementById('adminAwardPreview').style.display = 'none';
  _awardId = 0;
  msgOk('Award added to list. Commit when done.');
}

function renderPills(type, filter) {
  var list = document.getElementById('admin' + type.charAt(0).toUpperCase() + type.slice(1) + 'List');
  if (!list) return;
  var q = (filter || '').toLowerCase();
  var data = type === 'ott' ? getUniqueOtt(true) : type === 'studio' ? getUniqueStudios(true) : getUniqueGenres();
  var selected = type === 'ott' ? _selectedOtt : type === 'studio' ? _selectedStudio : _selectedGenre;
  list.innerHTML = '';
  data.forEach(function(v) {
    if (q && !v.toLowerCase().includes(q)) return;
    var div = document.createElement('div');
    div.className = 'admin-g-pill' + (selected.indexOf(v) !== -1 ? ' selected' : '');
    div.textContent = v;
    div.onclick = function() { togglePill(type, v); };
    list.appendChild(div);
  });
}

function togglePill(type, value) {
  var arr = type === 'ott' ? _selectedOtt : type === 'studio' ? _selectedStudio : _selectedGenre;
  var idx = arr.indexOf(value);
  if (idx !== -1) arr.splice(idx, 1); else arr.push(value);
  renderPills(type, document.getElementById('admin' + type.charAt(0).toUpperCase() + type.slice(1) + 'Search').value);
  renderSelectedPills();
}

function filterPills(input, type) {
  renderPills(type, input.value);
}

function renderSelectedPills() {
  var container = document.getElementById('adminSelectedPills');
  if (!container) return;
  container.innerHTML = '';
  var all = [];
  _selectedOtt.forEach(function(v) { all.push({ type: 'ott', v: v }); });
  _selectedStudio.forEach(function(v) { all.push({ type: 'studio', v: v }); });
  _selectedGenre.forEach(function(v) { all.push({ type: 'genre', v: v }); });
  if (all.length === 0) { container.style.display = 'none'; return; }
  container.style.display = 'flex';
  all.forEach(function(item) {
    var span = document.createElement('span');
    span.className = 'admin-g-selected-pill';
    var label = item.type === 'ott' ? '📺 ' : item.type === 'studio' ? '🎬 ' : '🏷️ ';
    span.innerHTML = label + item.v + ' <span onclick="togglePill(\'' + item.type + '\',\'' + item.v.replace(/'/g,"\\'") + '\')">✕</span>';
    container.appendChild(span);
  });
}

function msgOk(msg) {
  var el = document.createElement('div');
  el.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#0a0a0a;border:1px solid #00ff41;color:#00ff41;padding:10px 20px;font-family:monospace;font-size:12px;z-index:300000;border-radius:4px;box-shadow:0 0 20px rgba(0,255,65,0.2);';
  el.textContent = '✓ ' + msg;
  document.body.appendChild(el);
  setTimeout(function() { el.remove(); }, 3000);
}

function msgFail(msg) {
  var el = document.createElement('div');
  el.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#0a0a0a;border:1px solid #ff3355;color:#ff3355;padding:10px 20px;font-family:monospace;font-size:12px;z-index:300000;border-radius:4px;box-shadow:0 0 20px rgba(255,51,85,0.2);';
  el.textContent = '✕ ' + msg;
  document.body.appendChild(el);
  setTimeout(function() { el.remove(); }, 3000);
}

async function commitTop5() {
  var inputs = document.querySelectorAll('#adminTop5Form .admin-g-id-input');
  var newData = {};
  inputs.forEach(function(inp) {
    var g = inp.dataset.genre;
    var idx = parseInt(inp.dataset.idx);
    if (!newData[g]) newData[g] = [];
    newData[g][idx] = parseInt(inp.value) || 0;
  });
  showLoading();
  var scriptData = await githubFetch('JS/script.js');
  if (!scriptData) { hideLoading(); msgFail('Fetch failed. Check PAT.'); return; }
  var content = decodeURIComponent(escape(atob(scriptData.content)));
  var jsonStr = JSON.stringify(newData, null, 2).split('\n').map(function(l, i) { return i === 0 ? l : '  ' + l; }).join('\n');
  content = content.replace(/const TOP_5_DATA\s*=\s*\{[\s\S]*?\};/, 'const TOP_5_DATA = ' + jsonStr + ';');
  var ok = await githubCommit('JS/script.js', content, 'admin: update Top 5 picks');
  hideLoading();
  if (ok) { msgOk('Top 5 updated'); Object.assign(TOP_5_DATA, newData); }
  else msgFail('Commit failed');
}

async function commitAwardWinners() {
  var groups = document.querySelectorAll('#adminAwardsForm .admin-g-group');
  var newData = {};
  [].forEach.call(groups, function(g) {
    var year = g.querySelector('.admin-g-group-label').textContent;
    var idInput = g.querySelector('.admin-g-id-input');
    var titleInput = g.querySelector('.admin-g-title-input');
    if (year && idInput) {
      newData[year] = { id: parseInt(idInput.value) || 0, title: titleInput ? titleInput.value.trim() : '' };
    }
  });
  showLoading();
  var scriptData = await githubFetch('JS/script.js');
  if (!scriptData) { hideLoading(); msgFail('Fetch failed. Check PAT.'); return; }
  var content = decodeURIComponent(escape(atob(scriptData.content)));
  var jsonStr = JSON.stringify(newData, null, 2).split('\n').map(function(l, i) { return i === 0 ? l : '  ' + l; }).join('\n');
  content = content.replace(/const AWARD_WINNERS\s*=\s*\{[\s\S]*?\};/, 'const AWARD_WINNERS = ' + jsonStr + ';');
  var ok = await githubCommit('JS/script.js', content, 'admin: update Award Winners');
  hideLoading();
  if (ok) { msgOk('Award Winners updated'); Object.assign(AWARD_WINNERS, newData); }
  else msgFail('Commit failed');
}

function searchWatch(q) {
  var container = document.getElementById('adminWatchResults');
  if (!container) return;
  container.innerHTML = '';
  if (!q || q.length < 1) return;
  q = q.toLowerCase();
  var found = 0;
  document.querySelectorAll('#grid .card').forEach(function(c) {
    var t = c.querySelector('.title');
    var n = c.querySelector('.number');
    if (!t || !n) return;
    if (!t.textContent.toLowerCase().includes(q)) return;
    if (found >= 18) return;
    found++;
    var img = c.querySelector('.poster-wrap img');
    var id = parseInt(n.textContent.replace(/\D/g, ''));
    var div = document.createElement('div');
    div.style.cssText = 'display:flex;align-items:center;gap:4px;padding:3px;border-radius:3px;background:rgba(0,255,65,0.02);border:1px solid rgba(0,255,65,0.06);cursor:pointer;transition:all 0.15s;font-family:monospace;';
    div.onmouseover = function() { this.style.background = 'rgba(0,255,65,0.06)'; this.style.borderColor = 'rgba(0,255,65,0.15)'; };
    div.onmouseout = function() { this.style.background = 'rgba(0,255,65,0.02)'; this.style.borderColor = 'rgba(0,255,65,0.06)'; };
    div.innerHTML = (img ? '<img src="' + img.src + '" style="width:24px;height:34px;object-fit:cover;border-radius:2px;flex-shrink:0;">' : '') + '<span style="font-size:9px;color:rgba(0,255,65,0.5);">#' + id + '</span><span style="font-size:9px;color:rgba(0,255,65,0.7);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + t.textContent + '</span>';
    div.setAttribute('data-id', id);
    div.onclick = function() { selectWatchCard(id); };
    container.appendChild(div);
  });
}

function selectWatchCard(id) {
  _watchId = id;
  document.querySelectorAll('#adminWatchResults > div').forEach(function(d) {
    d.style.borderColor = 'rgba(0,255,65,0.06)';
    d.style.background = 'rgba(0,255,65,0.02)';
    if (parseInt(d.getAttribute('data-id')) === id) {
      d.style.borderColor = '#00ff41';
      d.style.background = 'rgba(0,255,65,0.1)';
    }
  });
  var allCards = document.querySelectorAll('#grid .card');
  for (var i = 0; i < allCards.length; i++) {
    var numEl = allCards[i].querySelector('.number');
    var nid = numEl ? parseInt(numEl.textContent.replace(/\D/g, '')) : 0;
    if (nid === id) {
      var title = allCards[i].querySelector('.title');
      var img = allCards[i].querySelector('.poster-wrap img');
      var seasonEl = allCards[i].querySelector('.back-season');
      var preview = document.getElementById('adminWatchPreview');
      var previewImg = document.getElementById('adminWatchPreviewImg');
      var previewTitle = document.getElementById('adminWatchPreviewTitle');
      var previewId = document.getElementById('adminWatchPreviewId');
      if (preview) preview.style.display = 'block';
      if (previewImg && img) previewImg.src = img.src;
      if (previewTitle && title) previewTitle.textContent = title.textContent;
      if (previewId) previewId.textContent = '#' + id + ' | ' + (seasonEl ? seasonEl.textContent.replace(/[🌸📺]/g,'').trim() : '');
      break;
    }
  }
}

function searchRead(q) {
  var container = document.getElementById('adminReadResults');
  if (!container) return;
  container.innerHTML = '';
  if (!q || q.length < 1) return;
  q = q.toLowerCase();
  var found = 0;
  document.querySelectorAll('#grid .card').forEach(function(c) {
    var t = c.querySelector('.title');
    var n = c.querySelector('.number');
    if (!t || !n) return;
    if (!t.textContent.toLowerCase().includes(q)) return;
    if (found >= 18) return;
    found++;
    var img = c.querySelector('.poster-wrap img');
    var id = parseInt(n.textContent.replace(/\D/g, ''));
    var div = document.createElement('div');
    div.style.cssText = 'display:flex;align-items:center;gap:4px;padding:3px;border-radius:3px;background:rgba(0,255,65,0.02);border:1px solid rgba(0,255,65,0.06);cursor:pointer;transition:all 0.15s;font-family:monospace;';
    div.onmouseover = function() { this.style.background = 'rgba(0,255,65,0.06)'; this.style.borderColor = 'rgba(0,255,65,0.15)'; };
    div.onmouseout = function() { this.style.background = 'rgba(0,255,65,0.02)'; this.style.borderColor = 'rgba(0,255,65,0.06)'; };
    div.innerHTML = (img ? '<img src="' + img.src + '" style="width:24px;height:34px;object-fit:cover;border-radius:2px;flex-shrink:0;">' : '') + '<span style="font-size:9px;color:rgba(0,255,65,0.5);">#' + id + '</span><span style="font-size:9px;color:rgba(0,255,65,0.7);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + t.textContent + '</span>';
    div.setAttribute('data-id', id);
    div.onclick = function() { selectReadCard(id); };
    container.appendChild(div);
  });
}

function selectReadCard(id) {
  _readId = id;
  document.querySelectorAll('#adminReadResults > div').forEach(function(d) {
    d.style.borderColor = 'rgba(0,255,65,0.06)';
    d.style.background = 'rgba(0,255,65,0.02)';
    if (parseInt(d.getAttribute('data-id')) === id) {
      d.style.borderColor = '#00ff41';
      d.style.background = 'rgba(0,255,65,0.1)';
    }
  });
  var allCards = document.querySelectorAll('#grid .card');
  for (var i = 0; i < allCards.length; i++) {
    var numEl = allCards[i].querySelector('.number');
    var nid = numEl ? parseInt(numEl.textContent.replace(/\D/g, '')) : 0;
    if (nid === id) {
      var title = allCards[i].querySelector('.title');
      var img = allCards[i].querySelector('.poster-wrap img');
      var preview = document.getElementById('adminReadPreview');
      var previewImg = document.getElementById('adminReadPreviewImg');
      var previewTitle = document.getElementById('adminReadPreviewTitle');
      var previewId = document.getElementById('adminReadPreviewId');
      if (preview) preview.style.display = 'block';
      if (previewImg && img) previewImg.src = img.src;
      if (previewTitle && title) previewTitle.textContent = title.textContent;
      if (previewId) previewId.textContent = '#' + id + ' | Manga';
      break;
    }
  }
}

async function commitMangaReading() {
  if (!_readId) { msgFail('Search and select a manga first'); return; }
  var curChapter = document.getElementById('adminReadCurChapter').value.trim();
  var totalChapter = document.getElementById('adminReadTotalChapter').value.trim();
  var meta = document.getElementById('adminReadMeta').value.trim();
  var progress = document.getElementById('adminReadProgress').value.trim();
  if (!curChapter) { msgFail('Enter current chapter'); return; }
  var prog = parseInt(progress) || 0;
  showLoading();
  try {
    var allCards = document.querySelectorAll('#grid .card');
    var foundCard = null;
    for (var i = 0; i < allCards.length; i++) {
      var numEl = allCards[i].querySelector('.number');
      var nid = numEl ? parseInt(numEl.textContent.replace(/\D/g, '')) : 0;
      if (nid === _readId) { foundCard = allCards[i]; break; }
    }
    if (!foundCard) { hideLoading(); saveCommitResult('reading', false, 'card #' + _readId + ' not found'); msgFail('Card #' + _readId + ' not found'); return; }
    var title = foundCard.querySelector('.title').textContent;
    var img = foundCard.querySelector('.poster-wrap img').src;
    if (!meta) meta = 'Manga';
    var chapterDisplay = totalChapter ? 'Chapter ' + curChapter + ' / ' + totalChapter : 'Chapter ' + curChapter;
    var data = await githubFetch('index.html');
    if (!data) { hideLoading(); saveCommitResult('reading', false, 'fetch failed'); msgFail('Failed to fetch. Check PAT.'); return; }
    var content = decodeURIComponent(escape(atob(data.content)));
    var readBlock = content.match(/^.*<div class="stats-bar-card">\s*<div class="stats-bar-label">📖 Currently Reading.*$/m);
    if (!readBlock) { hideLoading(); saveCommitResult('reading', false, 'reading block not found'); msgFail('Reading block not found'); return; }
    var oldHtml = readBlock[0];
    var newHtml = '<div class="stats-bar-card">' +
      '<div class="stats-bar-label">📖 Currently Reading</div>' +
      '<div class="stats-bar-inner">' +
        '<div class="stats-bar-poster"><img src="' + img.replace(/"/g,'&quot;') + '" alt="' + title.replace(/"/g,'&quot;') + '"></div>' +
        '<div class="stats-bar-info">' +
          '<div class="stats-bar-title">' + title + '</div>' +
          '<div class="stats-bar-meta">' + meta + '</div>' +
          '<div class="stats-bar-track"><div class="stats-bar-fill" style="width: ' + prog + '%;"></div></div>' +
          '<div class="stats-bar-eps">' + chapterDisplay + '</div>' +
        '</div>' +
      '</div></div>';
    content = content.replace(oldHtml, newHtml);
    var ok = await githubCommit('index.html', content, 'admin: update reading to ' + title);
    hideLoading();
    saveCommitResult('reading', ok, ok ? title : 'commit failed');
    if (ok) msgOk('Reading updated: ' + title);
    else msgFail('Commit failed');
  } catch (e) {
    hideLoading();
    saveCommitResult('reading', false, 'exception: ' + ((e && e.message) || e));
    msgFail('Commit threw: ' + ((e && e.message) || e));
  }
}

function searchEdit(q) {
  var container = document.getElementById('adminEditResults');
  if (!container) return;
  container.innerHTML = '';
  if (!q || q.length < 1) return;
  q = q.toLowerCase();
  var found = 0;
  document.querySelectorAll('#grid .card').forEach(function(c) {
    var t = c.querySelector('.title');
    var n = c.querySelector('.number');
    if (!t || !n) return;
    if (!t.textContent.toLowerCase().includes(q)) return;
    if (found >= 18) return;
    found++;
    var img = c.querySelector('.poster-wrap img');
    var id = parseInt(n.textContent.replace(/\D/g, ''));
    var div = document.createElement('div');
    div.style.cssText = 'display:flex;align-items:center;gap:4px;padding:3px;border-radius:3px;background:rgba(0,255,65,0.02);border:1px solid rgba(0,255,65,0.06);cursor:pointer;transition:all 0.15s;font-family:monospace;';
    div.onmouseover = function() { this.style.background = 'rgba(0,255,65,0.06)'; this.style.borderColor = 'rgba(0,255,65,0.15)'; };
    div.onmouseout = function() { this.style.background = 'rgba(0,255,65,0.02)'; this.style.borderColor = 'rgba(0,255,65,0.06)'; };
    div.innerHTML = (img ? '<img src="' + img.src + '" style="width:24px;height:34px;object-fit:cover;border-radius:2px;flex-shrink:0;">' : '') + '<span style="font-size:9px;color:rgba(0,255,65,0.5);">#' + id + '</span><span style="font-size:9px;color:rgba(0,255,65,0.7);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + t.textContent + '</span>';
    div.setAttribute('data-id', id);
    div.onclick = function() { selectEditCard(id); };
    container.appendChild(div);
  });
}

function selectEditCard(id) {
  _editId = id;
  document.querySelectorAll('#adminEditResults > div').forEach(function(d) {
    d.style.borderColor = 'rgba(0,255,65,0.06)';
    d.style.background = 'rgba(0,255,65,0.02)';
    if (parseInt(d.getAttribute('data-id')) === id) {
      d.style.borderColor = '#00ff41';
      d.style.background = 'rgba(0,255,65,0.1)';
    }
  });
  var allCards = document.querySelectorAll('#grid .card');
  for (var i = 0; i < allCards.length; i++) {
    var numEl = allCards[i].querySelector('.number');
    var nid = numEl ? parseInt(numEl.textContent.replace(/\D/g, '')) : 0;
    if (nid === id) {
      var title = allCards[i].querySelector('.title');
      var img = allCards[i].querySelector('.poster-wrap img');
      var seasonEl = allCards[i].querySelector('.back-season');
      var epsEl = allCards[i].querySelector('.back-episodes');
      var genreEl = allCards[i].querySelector('.back-genre');
      var preview = document.getElementById('adminEditPreview');
      var previewImg = document.getElementById('adminEditPreviewImg');
      var previewTitle = document.getElementById('adminEditPreviewTitle');
      var previewId = document.getElementById('adminEditPreviewId');
      if (preview) preview.style.display = 'block';
      if (previewImg && img) previewImg.src = img.src;
      if (previewTitle && title) previewTitle.textContent = title.textContent;
      if (previewId) previewId.textContent = '#' + id;
      document.getElementById('adminEditName').value = title ? title.textContent : '';
      document.getElementById('adminEditImg').value = img ? img.src : '';
      var genreText = genreEl ? genreEl.textContent : '';
      if (!genreText && window.ANIME_GENRES) {
        genreText = Object.keys(window.ANIME_GENRES).filter(function(n) {
          var g = window.ANIME_GENRES[n];
          return n !== 'All' && g && g.nums && g.nums.has(id);
        }).join(' · ');
      }
      document.getElementById('adminEditGenre').value = genreText;
      var malField = document.getElementById('adminEditMal');
      if (malField) {
        var ms = malScoreOf(id);
        malField.value = ms === null ? '' : ms.toFixed(1);
      }
      document.getElementById('adminEditSeasons').value = seasonEl ? seasonEl.textContent.replace(/[🌸📺]/g,'').trim() : '';
      document.getElementById('adminEditEps').value = epsEl ? epsEl.textContent.replace(/[📺🎬]/g,'').replace('Total Episodes:','').trim() : '';
      break;
    }
  }
}

// Add/remove one anime id inside the GENRES sets, so the card back, the genre
// pills and the admin EDIT form all agree about that anime's genres.
function applyGenres(js, id, wanted) {
  return js.replace(/"([\w\s/]+)":\s*\{[^}]*?nums:\s*new\s*Set\(\[([\d,]*)\]\)\s*\}/g, function(match, genreName, numsStr) {
    var nums = numsStr ? numsStr.split(',').map(function(n) { return parseInt(n.trim(), 10); }).filter(function(n) { return !isNaN(n); }) : [];
    if (wanted.indexOf(genreName) !== -1) {
      if (nums.indexOf(id) === -1) { nums.push(id); nums.sort(function(a, b) { return a - b; }); }
    } else {
      var idx = nums.indexOf(id);
      if (idx !== -1) nums.splice(idx, 1);
    }
    var iconMatch = match.match(/icon:\s*"([^"]+)"/);
    var icon = iconMatch ? iconMatch[1] : '✦';
    return '"' + genreName + '":        { icon: "' + icon + '", nums: new Set([' + nums.join(',') + ']) }';
  });
}

// Write one field ("malScore", say) into a RATING_DATA entry, adding it if absent.
function setRatingField(js, id, field, value) {
  var entryRe = new RegExp('"' + id + '":\\{[^}]*\\}');
  return js.replace(entryRe, function(entry) {
    var fieldRe = new RegExp('"' + field + '":\\s*[^,}]+');
    if (fieldRe.test(entry)) return entry.replace(fieldRe, '"' + field + '":' + value);
    return entry.replace(/\}$/, ',"' + field + '":' + value + '}');
  });
}

async function commitEditAnime() {
  var name = document.getElementById('adminEditName').value.trim();
  var genre = document.getElementById('adminEditGenre').value.trim();
  var seasons = document.getElementById('adminEditSeasons').value.trim();
  var episodes = document.getElementById('adminEditEps').value.trim();
  if (!_editId || !name) { msgFail('Select anime and enter name'); return; }
  showLoading();
  try {
    var indexData = await githubFetch('index.html');
    var scriptData = await githubFetch('JS/script.js');
    if (!indexData || !scriptData) { hideLoading(); msgFail('Failed to fetch files'); return; }
    var indexContent = decodeURIComponent(escape(atob(indexData.content)));
    var scriptContent = decodeURIComponent(escape(atob(scriptData.content)));
    var lines = indexContent.split('\n');
    var cardIdx = -1;
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].includes('<span class="badge">#' + _editId + '</span>')) { cardIdx = i; break; }
    }
    if (cardIdx === -1) { hideLoading(); msgFail('Card not found'); return; }
    var img = document.getElementById('adminEditImg').value.trim() || '';
    var seasonText = seasons ? '🌸 ' + seasons : '';
    var epsText = episodes ? '📺 Total Episodes: ' + episodes : '';
    var newCard = '<div class="card"><div class="card-inner"><div class="card-front"><div class="poster-wrap"><img src="' + img.replace(/"/g,'&quot;') + '" alt="' + name.replace(/"/g,'&quot;') + '" loading="lazy"/><span class="badge">#' + _editId + '</span></div><div class="info"><div class="number">NO. ' + _editId + '</div><div class="title">' + name + '</div></div></div><div class="card-back"><div class="back-content"><div class="back-title">' + name + '</div><div class="back-season">' + seasonText + '</div><div class="back-episodes">' + epsText + '</div><div class="back-tap-hint">click to flip back</div></div></div></div></div>';
    lines[cardIdx] = newCard;
    indexContent = lines.join('\n');
    if (genre) {
      var newGenres = genre.split(/[,·]/).map(function(g) { return g.trim(); }).filter(Boolean);
      scriptContent = applyGenres(scriptContent, _editId, newGenres);
    }
    var malInput = document.getElementById('adminEditMal');
    var malVal = malInput ? malInput.value.trim() : '';
    if (malVal !== '' && isFinite(parseFloat(malVal))) {
      scriptContent = setRatingField(scriptContent, _editId, 'malScore', parseFloat(malVal));
    }
    var ok1 = await githubCommit('index.html', indexContent, 'admin: edit anime #' + _editId + ' - ' + name);
    var ok2 = await githubCommit('JS/script.js', scriptContent, 'admin: edit genres for #' + _editId);
    hideLoading();
    var ok = ok1 && ok2;
    saveCommitResult('edit-anime', ok, 'anime #' + _editId + ' - ' + name);
    if (ok) { msgOk('Anime #' + _editId + ' updated'); }
    else msgFail('Commit failed');
  } catch (e) {
    hideLoading();
    saveCommitResult('edit-anime', false, 'exception: ' + ((e && e.message) || e));
    msgFail('Commit threw: ' + ((e && e.message) || e));
  }
}

async function commitDate(dateStr) {
  showLoading();
  try {
    var data = await githubFetch('index.html');
    if (!data) { hideLoading(); msgFail('Fetch failed. Check PAT.'); return; }
    var content = decodeURIComponent(escape(atob(data.content)));
    content = content.replace(/(<span id="lastUpdatedDate">)(.*?)(<\/span>)/, '$1' + dateStr + '$3');
    var ok = await githubCommit('index.html', content, 'admin: update date to ' + dateStr);
    hideLoading();
    saveCommitResult('date', ok, ok ? dateStr : 'commit failed');
    if (ok) { msgOk('Date updated to ' + dateStr); var el = document.getElementById('lastUpdatedDate'); if (el) el.textContent = dateStr; }
    else msgFail('Commit failed');
  } catch (e) {
    hideLoading();
    saveCommitResult('date', false, 'exception: ' + ((e && e.message) || e));
    msgFail('Commit threw: ' + ((e && e.message) || e));
  }
}

async function commitStats() {
  var animeInp = document.getElementById('adminStatsAnime');
  var seasonsInp = document.getElementById('adminStatsSeasons');
  var epsInp = document.getElementById('adminStatsEps');
  var anime = animeInp.value.trim();
  var seasons = seasonsInp.value.trim();
  var eps = epsInp.value.trim();
  if (!anime && !seasons && !eps) { msgFail('Enter at least one increase'); return; }
  showLoading();
  try {
    var scriptData = await githubFetch('JS/script.js');
    if (!scriptData) { hideLoading(); msgFail('Fetch failed'); return; }
    var content = decodeURIComponent(escape(atob(scriptData.content)));
    var newAnime = null, newSeasons = null, newEps = null;
    if (anime) {
      var cur = parseInt((animeInp.placeholder.match(/\d+/) || ['0'])[0]) || 0;
      newAnime = cur + parseInt(anime);
      content = content.replace(/counterUp\("animeCount",\s*\d+/, 'counterUp("animeCount", ' + newAnime);
    }
    if (seasons) {
      var curS = parseInt((seasonsInp.placeholder.match(/\d+/) || ['0'])[0]) || 0;
      newSeasons = curS + parseInt(seasons);
      content = content.replace(/counterUp\("seasonCount",\s*\d+/, 'counterUp("seasonCount", ' + newSeasons);
    }
    if (eps) {
      var curE = parseInt((epsInp.placeholder.match(/\d+/) || ['0'])[0]) || 0;
      newEps = curE + parseInt(eps);
      content = content.replace(/counterUp\("episodeCount",\s*\d+/, 'counterUp("episodeCount", ' + newEps);
    }
    var ok = await githubCommit('JS/script.js', content, 'admin: increase counter stats');
    hideLoading();
    saveCommitResult('stats', ok, ok ? 'updated' : 'commit failed');
    if (ok) {
      msgOk('Stats increased');
      if (newAnime !== null) { document.getElementById('animeCount').textContent = newAnime; animeInp.placeholder = 'Current: ' + newAnime; }
      if (newSeasons !== null) { document.getElementById('seasonCount').textContent = newSeasons; seasonsInp.placeholder = 'Current: ' + newSeasons; }
      if (newEps !== null) { document.getElementById('episodeCount').textContent = newEps; epsInp.placeholder = 'Current: ' + newEps; }
      animeInp.value = ''; seasonsInp.value = ''; epsInp.value = '';
    }
    else msgFail('Commit failed');
  } catch (e) {
    hideLoading();
    saveCommitResult('stats', false, 'exception: ' + ((e && e.message) || e));
    msgFail('Commit threw: ' + ((e && e.message) || e));
  }
}

async function commitWatching() {
  if (!_watchId) { msgFail('Search and select an anime first'); return; }
  var curEps = document.getElementById('adminWatchCurEps').value.trim();
  var totalEps = document.getElementById('adminWatchTotalEps').value.trim();
  var season = document.getElementById('adminWatchSeason').value.trim();
  var progress = document.getElementById('adminWatchProgress').value.trim();
  if (!curEps) { msgFail('Enter current episode'); return; }
  var watchId = _watchId;
  var eps = totalEps ? 'Episode ' + curEps + ' / ' + totalEps : 'Episode ' + curEps;
  var prog = parseInt(progress) || 0;
  showLoading();
  try {
    var allCards = document.querySelectorAll('#grid .card');
    var foundCard = null;
    for (var i = 0; i < allCards.length; i++) {
      var numEl = allCards[i].querySelector('.number');
      var nid = numEl ? parseInt(numEl.textContent.replace(/\D/g, '')) : 0;
      if (nid === watchId) { foundCard = allCards[i]; break; }
    }
    if (!foundCard) { hideLoading(); msgFail('Card #' + watchId + ' not found'); return; }
    var title = foundCard.querySelector('.title').textContent;
    var img = foundCard.querySelector('.poster-wrap img').src;
    if (!season) {
      var seasonEl = foundCard.querySelector('.back-season');
      season = seasonEl ? seasonEl.textContent.replace(/[🌸📺]/g,'').trim() : 'Season-1';
    }
    var data = await githubFetch('index.html');
    if (!data) { hideLoading(); msgFail('Failed to fetch. Check PAT.'); return; }
    var content = decodeURIComponent(escape(atob(data.content)));
    var watchBlock = content.match(/^.*<div class="stats-bar-card">\s*<div class="stats-bar-label">🎬 Currently Watching.*$/m);
    if (!watchBlock) { hideLoading(); msgFail('Watching block not found'); return; }
    var oldHtml = watchBlock[0];
    var newHtml = '<div class="stats-bar-card">' +
      '<div class="stats-bar-label">🎬 Currently Watching</div>' +
      '<div class="stats-bar-inner">' +
        '<div class="stats-bar-poster"><img src="' + img.replace(/"/g,'&quot;') + '" alt="' + title.replace(/"/g,'&quot;') + '"></div>' +
        '<div class="stats-bar-info">' +
          '<div class="stats-bar-title">' + title + '</div>' +
          '<div class="stats-bar-meta">' + season + '</div>' +
          '<div class="stats-bar-track"><div class="stats-bar-fill" style="width: ' + prog + '%;"></div></div>' +
          '<div class="stats-bar-eps">' + eps + '</div>' +
        '</div>' +
      '</div></div>';
    content = content.replace(oldHtml, newHtml);
    var ok = await githubCommit('index.html', content, 'admin: update watching to ' + title);
    hideLoading();
    saveCommitResult('watching', ok, ok ? title : 'commit failed');
    if (ok) msgOk('Watching updated to: ' + title);
    else msgFail('Commit failed');
  } catch (e) {
    hideLoading();
    saveCommitResult('watching', false, 'exception: ' + ((e && e.message) || e));
    msgFail('Commit threw: ' + ((e && e.message) || e));
  }
}

/* ── manual duel-rating popup ── lets the admin override/enter the duel
   ratings (malScore, characters, animRating, animePlanet, anilist, storyRating)
   when auto-derived values are missing or wrong (e.g. no Anime Planet data). ── */
function showDuelRatingPopup(title, derived) {
  return new Promise(function (resolve) {
    var overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:1000000;display:flex;align-items:center;justify-content:center;font-family:monospace;';
    var box = document.createElement('div');
    box.style.cssText = 'background:#0a0a0a;border:1px solid #00ff41;border-radius:6px;padding:18px;max-width:460px;width:90%;color:#fff;box-shadow:0 0 30px rgba(0,255,65,0.25);';
    box.innerHTML =
      '<div style="font-weight:bold;margin-bottom:12px;color:#00ff41;">⚔️ Duel Ratings for "' + title.replace(/"/g, '&quot;') + '"</div>' +
      '<div style="font-size:11px;color:#8b93a7;margin-bottom:12px;">Auto-derived values shown — edit any field, then press SAVE. Leave blank to keep the derived value.</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 16px;margin-bottom:14px;">' +
      '<div style="font-size:11px;color:#aaa;">MAL Score</div><input id="dr-mal" type="number" step="0.01" min="0" max="10" value="' + (derived.mal || '') + '" style="background:#111;border:1px solid #333;color:#fff;padding:4px 6px;border-radius:3px;">' +
      '<div style="font-size:11px;color:#aaa;">Characters</div><input id="dr-char" type="number" step="0.1" min="0" max="10" value="' + (derived.chars || '') + '" style="background:#111;border:1px solid #333;color:#fff;padding:4px 6px;border-radius:3px;">' +
      '<div style="font-size:11px;color:#aaa;">Animation</div><input id="dr-anim" type="number" step="0.1" min="0" max="10" value="' + (derived.anim || '') + '" style="background:#111;border:1px solid #333;color:#fff;padding:4px 6px;border-radius:3px;">' +
      '<div style="font-size:11px;color:#aaa;">Anime Planet</div><input id="dr-planet" type="number" step="0.1" min="0" max="10" value="' + (derived.planet || '') + '" style="background:#111;border:1px solid #333;color:#fff;padding:4px 6px;border-radius:3px;">' +
      '<div style="font-size:11px;color:#aaa;">AniList</div><input id="dr-anilist" type="number" step="1" min="0" max="100" value="' + (derived.anilist || '') + '" style="background:#111;border:1px solid #333;color:#fff;padding:4px 6px;border-radius:3px;">' +
      '<div style="font-size:11px;color:#aaa;">Story Rating</div><input id="dr-story" type="number" step="0.1" min="0" max="10" value="' + (derived.story || '') + '" style="background:#111;border:1px solid #333;color:#fff;padding:4px 6px;border-radius:3px;">' +
      '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
      '<button id="dr-cancel" style="background:#222;border:1px solid #444;color:#fff;padding:6px 14px;border-radius:3px;cursor:pointer;">CANCEL</button>' +
      '<button id="dr-save" style="background:#00ff41;border:none;color:#000;padding:6px 16px;border-radius:3px;font-weight:bold;cursor:pointer;">SAVE</button>' +
      '</div>';
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    var inputs = { mal: box.querySelector('#dr-mal'), chars: box.querySelector('#dr-char'), anim: box.querySelector('#dr-anim'), planet: box.querySelector('#dr-planet'), anilist: box.querySelector('#dr-anilist'), story: box.querySelector('#dr-story') };
    function cleanup() { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }
    box.querySelector('#dr-cancel').onclick = function () { cleanup(); resolve(null); };
    box.querySelector('#dr-save').onclick = function () {
      var out = {};
      Object.keys(inputs).forEach(function (k) {
        var v = inputs[k].value.trim();
        out[k] = v === '' ? null : parseFloat(v);
      });
      cleanup();
      resolve(out);
    };
    box.querySelector('#dr-mal').focus();
  });
}

async function commitAddAnime() {
  var title = document.getElementById('adminAddTitle').value.trim();
  var img = document.getElementById('adminAddImg').value.trim();
  var season = document.getElementById('adminAddSeason').value.trim();
  var eps = parseInt(document.getElementById('adminAddEps').value) || 0;
  var rating = parseInt(document.getElementById('adminAddRating').value) || null;
  var mal = parseFloat(document.getElementById('adminAddMal').value);
  var ott = _selectedOtt.join(', ');
  var studio = _selectedStudio.join(', ');
  var genre = _selectedGenre.join(', ');
  var seasonLabel = document.getElementById('adminAddSeasonLabel').value.trim() || 'Season-1';
  if (!title || !img) { msgFail('Title and Image URL required'); return; }
  showLoading();
  try {
    var indexData = await githubFetch('index.html');
    var scriptData = await githubFetch('JS/script.js');
    var ratingsData = await githubFetch('Data/anime-ratings.json');
    if (!indexData || !scriptData) { hideLoading(); saveCommitResult('add-anime', false, 'fetch failed (HTML/index.html / script.js)'); msgFail('Failed to fetch files. Check PAT.'); return; }
    var indexContent = decodeURIComponent(escape(atob(indexData.content)));
    var scriptContent = decodeURIComponent(escape(atob(scriptData.content)));
    var ratingsContent = ratingsData ? decodeURIComponent(escape(atob(ratingsData.content))) : '';
    var maxId = 0;
    // card badges in HTML/index.html are the real serial numbers — script.js also
    // holds year keys like "2026": { that must never count as anime IDs
    var badgeMax = indexContent.match(/class="badge">#(\d+)</g);
    if (badgeMax) badgeMax.forEach(function(m) { var n = parseInt(m.replace(/\D/g,'')); if (n > maxId) maxId = n; });
    if (typeof RATING_DATA === 'object') Object.keys(RATING_DATA).forEach(function(k) { var n = parseInt(k); if (n > maxId) maxId = n; });
    var nextId = maxId + 1;
    var cardHtml = '\n\n<div class="card"><div class="card-inner"><div class="card-front"><div class="poster-wrap"><img src="' + img.replace(/"/g,'&quot;') + '" alt="' + title.replace(/"/g,'&quot;') + '" loading="lazy"/><span class="badge">#' + nextId + '</span></div><div class="info"><div class="number">NO. ' + nextId + '</div><div class="title">' + title + '</div></div></div><div class="card-back"><div class="back-content"><div class="back-title">' + title + '</div><div class="back-season">🌸 ' + seasonLabel + '</div><div class="back-episodes">📺 Total Episodes: ' + eps + '</div><div class="back-tap-hint">click to flip back</div></div></div></div></div>';
    indexContent = indexContent.replace(/<!-- === GRID END === -->/, cardHtml + '\n\n<!-- === GRID END === -->');
    scriptContent = scriptContent.replace(/counterUp\("seasonCount",\s*(\d+)/, function(m, c) { return 'counterUp("seasonCount", ' + (parseInt(c) + 1); });
    scriptContent = scriptContent.replace(/counterUp\("episodeCount",\s*(\d+)/, function(m, c) { return 'counterUp("episodeCount", ' + (parseInt(c) + eps); });
    var addEntry = function(key, entry) {
      var pos = scriptContent.indexOf(key); if (pos === -1) return scriptContent;
      var start = pos + key.length, i = start, braces = 0;
      if (scriptContent[i] === '{') braces = 1; else return scriptContent;
      i++; while (i < scriptContent.length && braces > 0) { if (scriptContent[i] === '{') braces++; else if (scriptContent[i] === '}') braces--; i++; }
      var before = scriptContent.substring(0, i - 1), after = scriptContent.substring(i - 1);
      before = before.replace(/,(\s*)$/, function(m, s) { return s; });
      return before + ',' + entry + after;
    };
    scriptContent = addEntry('window.RATING_DATA = ', '"' + nextId + '":{"rating":' + rating + ',"season":"' + season + '"' + (isFinite(mal) ? ',"malScore":' + mal : '') + '}');
    var ottArr = ott ? '["' + ott.split(/\s*,\s*/).join('","') + '"]' : '[]';
    scriptContent = addEntry('window.OTT_DATA = ', '"' + nextId + '":' + ottArr);
    var studioArr = studio ? '["' + studio.split(/\s*,\s*/).join('","') + '"]' : '[]';
    scriptContent = addEntry('window.STUDIO_DATA = ', '"' + nextId + '":' + studioArr);
    var duelMal = isFinite(mal) ? mal : (rating ? (0.0725 * rating + 2.2649) : 0);
    duelMal = Math.round(duelMal * 100) / 100;
    var duelSub = Math.round(duelMal * 2) / 2;
    var duelPlanet = Math.round((duelMal / 2) * 10) / 10;
    var duelAnilist = rating || 0;
    var derived = { mal: duelMal, chars: duelSub, anim: duelSub, planet: duelPlanet, anilist: duelAnilist, story: duelSub };
    // If any duel data is missing / unsure (e.g. no Anime Planet), let the admin enter it manually.
    var manual = await showDuelRatingPopup(title, derived);
    if (manual) {
      if (manual.mal != null) duelMal = manual.mal;
      if (manual.chars != null) duelSub = manual.chars;
      if (manual.anim != null) duelSub = manual.anim;
      if (manual.planet != null) duelPlanet = manual.planet;
      if (manual.anilist != null) duelAnilist = manual.anilist;
      if (manual.story != null) duelSub = manual.story;
    }
    var duelEntry = '\n    "' + nextId + '": {\n' +
      '        "malScore": ' + duelMal + ',\n' +
      '        "characters": ' + duelSub + ',\n' +
      '        "animRating": ' + duelSub + ',\n' +
      '        "animePlanet": ' + duelPlanet + ',\n' +
      '        "anilist": ' + duelAnilist + ',\n' +
      '        "title": ' + JSON.stringify(title) + ',\n' +
      '        "storyRating": ' + duelSub + '\n' +
      '    }';
    if (ratingsContent) {
      var _rc = ratingsContent.lastIndexOf('}');
      if (_rc >= 0) {
        var _before = ratingsContent.substring(0, _rc).replace(/,\s*$/, '');
        ratingsContent = _before + ',' + duelEntry + '\n}' + ratingsContent.substring(_rc + 1);
      }
    } else {
      // Data/anime-ratings.json does not exist yet — create it with this single entry
      ratingsContent = '{\n' + duelEntry + '\n}';
    }
    if (genre) {
      var addGenres = genre.split(/[,·]/).map(function(g) { return g.trim(); }).filter(Boolean);
      scriptContent = applyGenres(scriptContent, nextId, addGenres);
    }
    var ok1 = await githubCommit('index.html', indexContent, 'admin: add anime #' + nextId + ' - ' + title);
    var ok2 = await githubCommit('JS/script.js', scriptContent, 'admin: add data for anime #' + nextId + ' - ' + title);
    var ok3 = await githubCommit('Data/anime-ratings.json', ratingsContent, 'admin: duel data for anime #' + nextId + ' - ' + title);
    hideLoading();
    var ok = ok1 && ok2 && ok3;
    saveCommitResult('add-anime', ok, 'anime #' + nextId + ' - ' + title);
    if (ok) msgOk('Anime #' + nextId + ' added: ' + title + ' (duel data included)');
    else msgFail('One or more commits failed');
  } catch (e) {
    hideLoading();
    saveCommitResult('add-anime', false, 'exception: ' + ((e && e.message) || e));
    msgFail('Commit threw: ' + ((e && e.message) || e));
  }
}

// ===================== ANIME QUEST =====================
var _questSelected = [];
var _questQuestions = [];
var _questIndex = 0;
var _questScore = 0;
var _questAnswers = [];
var _questStartTime = 0;
var _questDifficulty = 'mixed';
var QUEST_DIFFICULTIES = ['easy','normal','hard','mixed'];

function shuffleArray(arr) {
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}

function wrapQuestName(name) {
  var words = name.split(' ');
  var lines = [];
  var current = '';
  for (var i = 0; i < words.length; i++) {
    if (current && (current + ' ' + words[i]).length > 12) {
      lines.push(current);
      current = words[i];
    } else {
      current = current ? current + ' ' + words[i] : words[i];
    }
  }
  if (current) lines.push(current);
  if (lines.length === 1 && lines[0].length > 14) {
    var mid = Math.ceil(lines[0].length / 2);
    var space = lines[0].indexOf(' ', mid);
    if (space > -1) lines = [lines[0].substring(0, space), lines[0].substring(space+1)];
    else lines = [lines[0].substring(0, mid), lines[0].substring(mid)];
  }
  return lines.join('<br>');
}

/* ── THE VAULT: every anime you beat gets saved here ───────────────── */
var QUEST_VAULT_KEY = 'aq_vault_v1';
var _questStreak = 0;
var _questBestStreak = 0;
var _questRunSaves = [];
var _questTimer = null;

function aqEsc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function readQuestVault() {
  try {
    var raw = localStorage.getItem(QUEST_VAULT_KEY);
    var v = raw ? JSON.parse(raw) : [];
    return (v && typeof v === 'object' && v.length !== undefined) ? v : [];
  } catch (e) { return []; }
}

function writeQuestVault(list) {
  try { localStorage.setItem(QUEST_VAULT_KEY, JSON.stringify(list)); } catch (e) {}
}

/* Save one anime into the vault (it only grows, and it counts repeats). */
function questSaveAnime(title) {
  if (!title) return;
  var list = readQuestVault();
  var hit = null;
  for (var i = 0; i < list.length; i++) {
    if (list[i] && list[i].title === title) { hit = list[i]; break; }
  }
  if (hit) {
    hit.count = (hit.count || 1) + 1;
    hit.at = Date.now();
  } else {
    list.push({ title: title, count: 1, at: Date.now() });
    _questRunSaves.push(title);
  }
  writeQuestVault(list);
  renderQuestVault();
}

function renderQuestVault() {
  var list = readQuestVault();
  var countEl = document.getElementById('questVaultCount');
  if (countEl) countEl.textContent = list.length;
  var mini = document.getElementById('questVaultMini');
  if (mini) {
    if (!list.length) {
      mini.innerHTML = '<span class="aq-vault-empty">Nothing saved yet — beat an anime to save it.</span>';
    } else {
      mini.innerHTML = list.slice(-14).reverse().map(function (v) {
        return '<span class="aq-vault-chip">' + aqEsc(v.title) + (v.count > 1 ? ' ×' + v.count : '') + '</span>';
      }).join('');
    }
  }
  var run = document.getElementById('questVaultList');
  if (run) {
    if (!_questRunSaves.length) {
      run.innerHTML = '<span class="aq-vault-empty">No anime saved in this run — get one right to save it.</span>';
    } else {
      run.innerHTML = _questRunSaves.map(function (t) {
        return '<span class="aq-vault-chip">' + aqEsc(t) + '</span>';
      }).join('');
    }
  }
}

/* Send the anime saved in this run to the signed-in visitor's Wish List. */
function sendQuestSavesToWishList() {
  if (!_questRunSaves.length) { msgFail('No anime saved in this run yet.'); return; }
  if (typeof WL === 'undefined' || !WL || !WL.me) {
    msgFail('Sign in first, then the saved anime can go on your Wish List.');
    return;
  }
  if (typeof saveRow !== 'function') { msgFail('Wish List is not ready yet.'); return; }
  var added = 0, skipped = 0;
  _questRunSaves.forEach(function (title) {
    var card = (typeof findAnimeCard === 'function') ? findAnimeCard(title) : null;
    var numEl = card ? card.querySelector('.number') : null;
    var num = numEl ? String(numEl.textContent || '').replace(/\D/g, '') : '';
    if (!num) { skipped++; return; }
    var already = false;
    for (var i = 0; i < WL.rows.length; i++) {
      if (String(WL.rows[i].anime_num) === num) { already = true; break; }
    }
    if (already) { skipped++; return; }
    try {
      saveRow({ num: num, title: title }, 'available');
      added++;
    } catch (e) { skipped++; }
  });
  if (added) msgOk(added + ' anime sent to your Wish List ⚡');
  else msgFail('Nothing new to send — they are already on your Wish List.');
  if (skipped) console.log('[quest] skipped', skipped);
}

/* the live HUD (progress, score, streak, clock) */
function questUpdateHud() {
  var total = _questQuestions.length || 10;
  var fill = document.getElementById('questHudFill');
  if (fill) fill.style.width = Math.round((_questIndex / total) * 100) + '%';
  var scoreEl = document.getElementById('questHudScore');
  if (scoreEl) scoreEl.textContent = _questScore;
  var streakEl = document.getElementById('questHudStreak');
  if (streakEl) streakEl.textContent = _questStreak;
  var timeEl = document.getElementById('questHudTime');
  if (timeEl && _questStartTime) {
    var secs = Math.floor((Date.now() - _questStartTime) / 1000);
    timeEl.textContent = Math.floor(secs / 60) + ':' + (secs % 60 < 10 ? '0' : '') + (secs % 60);
  }
}

function questStartTimer() {
  questStopTimer();
  _questTimer = setInterval(questUpdateHud, 1000);
}
function questStopTimer() {
  if (_questTimer) { clearInterval(_questTimer); _questTimer = null; }
}

function initQuest() {
  if (typeof QUEST_ANIME_LIST === 'undefined') return;
  _questSelected = [];
  _questQuestions = [];
  _questIndex = 0;
  _questScore = 0;
  _questAnswers = [];
  _questDifficulty = 'mixed';
  document.getElementById('questSelectPhase').style.display = 'block';
  document.getElementById('questQuizPhase').style.display = 'none';
  document.getElementById('questResultsPhase').style.display = 'none';
  var list = document.getElementById('questAnimeList');
  list.innerHTML = '';
  QUEST_ANIME_LIST.forEach(function(a) {
    var card = document.createElement('div');
    card.className = 'quest-anime-card';
    card.dataset.id = a.id;
    card.innerHTML = '<span class="qac-check">✓</span><img class="qac-icon" src="' + a.icon + '" alt=""><span class="qac-name">' + wrapQuestName(a.id) + '</span>';
    if (a.id.length > 26) card.querySelector('.qac-name').style.fontSize = '7px';
    else if (a.id.length > 20) card.querySelector('.qac-name').style.fontSize = '8px';
    else if (a.id.length > 14) card.querySelector('.qac-name').style.fontSize = '9px';
    card.onclick = function() { toggleQuestAnime(a.id); };
    list.appendChild(card);
  });
  document.getElementById('questStartBtn').style.display = 'none';
  document.getElementById('questResetSelectBtn').style.display = 'none';
  document.getElementById('questSelectedCount').textContent = '0';
  var diffLabel = document.getElementById('questDiffLabel');
  if (diffLabel) diffLabel.textContent = 'Mixed';
  renderQuestVault();
  var diffSel = document.getElementById('questDiffSelector');
  diffSel.innerHTML = '';
  QUEST_DIFFICULTIES.forEach(function(d) {
    var pill = document.createElement('button');
    pill.className = 'qd-pill qd-' + d + (d === 'mixed' ? ' selected' : '');
    pill.dataset.diff = d;
    var labels = { easy:'Easy', normal:'Normal', hard:'Hard', mixed:'Mixed' };
    var stars = { easy:'★', normal:'★★', hard:'★★★', mixed:'★★★★★' };
    pill.innerHTML = '<span class="qd-dot qd-' + d + '"></span><span class="qd-label">' + labels[d] + '</span> <span class="qd-stars">' + stars[d] + '</span>';
    pill.onclick = function() { selectQuestDifficulty(d); };
    diffSel.appendChild(pill);
  });
}

function selectQuestDifficulty(d) {
  _questDifficulty = d;
  var pills = document.querySelectorAll('#questDiffSelector .qd-pill');
  pills.forEach(function(p) { p.classList.toggle('selected', p.dataset.diff === d); });
  var labels = { easy:'Easy', normal:'Normal', hard:'Hard', mixed:'Mixed' };
  var labelEl = document.getElementById('questDiffLabel');
  if (labelEl) labelEl.textContent = labels[d] || d;
}

function toggleQuestAnime(id) {
  var idx = _questSelected.indexOf(id);
  if (idx !== -1) { _questSelected.splice(idx, 1); }
  else { _questSelected.push(id); }
  var cards = document.querySelectorAll('#questAnimeList .quest-anime-card');
  cards.forEach(function(c) {
    c.classList.toggle('selected', _questSelected.indexOf(c.dataset.id) !== -1);
  });
  document.getElementById('questSelectedCount').textContent = _questSelected.length;
  document.getElementById('questStartBtn').style.display = _questSelected.length > 0 ? 'inline-block' : 'none';
  document.getElementById('questResetSelectBtn').style.display = _questSelected.length > 0 ? 'inline-block' : 'none';
}

function resetQuestSelection() {
  _questSelected = [];
  document.querySelectorAll('#questAnimeList .quest-anime-card').forEach(function(c) { c.classList.remove('selected'); });
  document.getElementById('questSelectedCount').textContent = '0';
  document.getElementById('questStartBtn').style.display = 'none';
  document.getElementById('questResetSelectBtn').style.display = 'none';
}

function startQuest() {
  if (typeof QUEST_BANK === 'undefined') return;
  if (_questSelected.length === 0) return;
  var pool = QUEST_BANK.filter(function(q) { return _questSelected.indexOf(q.anime) !== -1; });
  if (_questDifficulty !== 'mixed') pool = pool.filter(function(q) { return q.difficulty === _questDifficulty; });
  if (pool.length < 10) {
    msgFail('Not enough ' + _questDifficulty + ' questions. Select more anime or change difficulty.');
    return;
  }
  function chooseQuestQuestions(source, count) {
    var pending = source.slice();
    var chosen = [];
    while (pending.length && chosen.length < count) {
      var question = typeof window.pickRecentAnimeQuestion === 'function'
        ? window.pickRecentAnimeQuestion(pending, function (item) { return item.anime + ' ' + item.question; })
        : pending[Math.floor(Math.random() * pending.length)];
      chosen.push(question);
      pending.splice(pending.indexOf(question), 1);
    }
    return chosen;
  }
  var numericalPool = pool.filter(function(q) { return typeof q.options === 'undefined'; });
  var regularPool = pool.filter(function(q) { return typeof q.options !== 'undefined'; });
  if (numericalPool.length > 0) {
    var regCount = Math.min(9, regularPool.length);
    _questQuestions = chooseQuestQuestions(regularPool, regCount);
    var insertAt = Math.min(5 + Math.floor(Math.random() * Math.min(4, _questQuestions.length - 5)), _questQuestions.length);
    _questQuestions.splice(insertAt, 0, chooseQuestQuestions(numericalPool, 1)[0]);
    if (_questQuestions.length < 10) {
      var remainder = pool.filter(function(q) { return _questQuestions.indexOf(q) === -1; });
      _questQuestions = _questQuestions.concat(chooseQuestQuestions(remainder, 10 - _questQuestions.length));
    }
  } else {
    _questQuestions = chooseQuestQuestions(pool, 10);
  }
  shuffleArray(_questQuestions);
  _questIndex = 0;
  _questScore = 0;
  _questAnswers = [];
  _questStreak = 0;
  _questBestStreak = 0;
  _questRunSaves = [];
  _questStartTime = Date.now();
  var fb = document.getElementById('questFeedback');
  if (fb) { fb.textContent = ''; fb.className = 'aq-feedback'; }
  document.getElementById('questSelectPhase').style.display = 'none';
  document.getElementById('questQuizPhase').style.display = 'block';
  document.getElementById('questResultsPhase').style.display = 'none';
  questStartTimer();
  showQuestQuestion();
}

function showQuestQuestion() {
  if (_questIndex >= _questQuestions.length) { showQuestResults(); return; }
  var q = _questQuestions[_questIndex];
  document.getElementById('questProgress').textContent = 'Question ' + (_questIndex + 1) + ' / ' + _questQuestions.length;
  document.getElementById('questQuestion').textContent = q.question;
  questUpdateHud();
  var opts = document.getElementById('questOptions');
  opts.innerHTML = '';
  if (typeof q.options === 'undefined') {
    var surprise = document.createElement('div');
    surprise.className = 'qo-surprise';
    surprise.textContent = '✨ SURPRISE! ✨';
    opts.appendChild(surprise);
    var wrapper = document.createElement('div');
    wrapper.className = 'qo-num-wrapper';
    var inp = document.createElement('input');
    inp.type = 'number';
    inp.className = 'qo-num-input';
    var skipBtn = document.createElement('button');
    skipBtn.className = 'qo-num-skip';
    skipBtn.textContent = 'Skip';
    skipBtn.onclick = function() { answerNum(null, q.correct); };
    wrapper.appendChild(inp);
    wrapper.appendChild(skipBtn);
    opts.appendChild(wrapper);
    inp.addEventListener('keydown', function(e) { if (e.key === 'Enter') { e.preventDefault(); answerNum(inp.value, q.correct); } });
    inp.focus();
  } else {
    var indices = [0, 1, 2, 3];
    shuffleArray(indices);
    var displayedOptions = indices.map(function(i) { return q.options[i]; });
    var correctText = q.options[q.correct];
    var keys = ['A', 'B', 'C', 'D'];
    displayedOptions.forEach(function(text, i) {
      var btn = document.createElement('button');
      btn.className = 'qo-btn';
      btn.setAttribute('data-key', keys[i] || '?');
      btn.textContent = text;
      btn.onclick = function() { answerQuest(text, correctText); };
      opts.appendChild(btn);
    });
  }
}

/* The green / red feedback line under the question. */
function questFeedback(ok, text) {
  var fb = document.getElementById('questFeedback');
  if (!fb) return;
  fb.textContent = text || '';
  fb.className = 'aq-feedback ' + (ok ? 'ok' : 'no');
  questUpdateHud();
}

function answerNum(value, correctNum) {
  var selected = value === null || value === '' ? 'Skipped' : value;
  var isCorrect = value !== null && value !== '' && Number(value) === correctNum;
  var q = _questQuestions[_questIndex];
  _questAnswers.push({ question: q.question, correct: correctNum, userAnswer: selected, isCorrect: isCorrect, anime: q.anime, difficulty: q.difficulty });
  document.querySelectorAll('#questOptions .qo-btn, #questOptions .qo-num-submit, #questOptions .qo-num-skip').forEach(function(b) { b.onclick = null; b.disabled = true; });
  if (isCorrect) { _questScore++; _questStreak++; questSaveAnime(q.anime); }
  else { _questStreak = 0; }
  if (_questStreak > _questBestStreak) _questBestStreak = _questStreak;
  questFeedback(isCorrect, isCorrect ? ('Correct — ' + q.anime + ' saved to your vault ⚡') : ('The answer was ' + correctNum));
  _questIndex++;
  setTimeout(function () { showQuestQuestion(); }, 950);
}

function answerQuest(selected, correct) {
  var isCorrect = selected === correct;
  var q = _questQuestions[_questIndex];
  _questAnswers.push({ question: q.question, correct: correct, userAnswer: selected, isCorrect: isCorrect, anime: q.anime, difficulty: q.difficulty });
  document.querySelectorAll('#questOptions .qo-btn').forEach(function(b) {
    b.onclick = null;
    b.disabled = true;
    if (b.textContent === correct) b.classList.add('qo-right');
    else if (b.textContent === selected) b.classList.add('qo-wrong');
  });
  if (isCorrect) { _questScore++; _questStreak++; questSaveAnime(q.anime); }
  else { _questStreak = 0; }
  if (_questStreak > _questBestStreak) _questBestStreak = _questStreak;
  questFeedback(isCorrect, isCorrect ? ('Correct! ' + q.anime + ' saved to your vault ⚡') : ('Nope — the answer was "' + correct + '"'));
  _questIndex++;
  setTimeout(function () { showQuestQuestion(); }, 1150);
}

function getRankKey(s) {
  if (s === 10) return 'sss';
  if (s === 9) return 'ss';
  if (s === 8) return 's';
  if (s === 7) return 'a';
  if (s === 6) return 'b';
  if (s === 5) return 'c';
  if (s === 4) return 'b';
  return 'f';
}

function showQuestResults() {
  questStopTimer();
  document.getElementById('questQuizPhase').style.display = 'none';
  document.getElementById('questResultsPhase').style.display = 'block';
  var pct = Math.round((_questScore / _questQuestions.length) * 100);
  document.getElementById('questScore').textContent = _questScore + ' / ' + _questQuestions.length + ' (' + pct + '%)';
  var gradeEl = document.getElementById('questGrade');
  var elapsed = Math.round((Date.now() - _questStartTime) / 1000);
  var mins = Math.floor(elapsed / 60);
  var secs = elapsed % 60;
  document.getElementById('questTime').textContent = 'Taken Time ⏱ ' + mins + 'm ' + (secs < 10 ? '0' : '') + secs + 's';
  document.getElementById('qcTime').textContent = '⏱ ' + mins + 'm ' + (secs < 10 ? '0' : '') + secs + 's';
  var s = _questScore;
  if (s === 10) gradeEl.textContent = 'SSS Rank Watcher 👑';
  else if (s === 9) gradeEl.textContent = 'SS Rank Watcher';
  else if (s === 8) gradeEl.textContent = 'S Rank Watcher';
  else if (s === 7) gradeEl.textContent = 'A Rank Watcher';
  else if (s === 6) gradeEl.textContent = 'B Rank Watcher';
  else if (s === 5) gradeEl.textContent = 'C Rank Watcher';
  else if (s === 4) gradeEl.textContent = 'B Rank Watcher';
  else gradeEl.textContent = 'F Rank Watcher';
  // Certificate setup
  var rankKey = getRankKey(s);
  var cert = document.getElementById('questCertificate');
  cert.className = 'qc-frame qc-' + rankKey;
  cert.style.display = 'block';
  var rankLabels = { sss:'SSS', ss:'SS', s:'S', a:'A', b:'B', c:'C', f:'F' };
  document.getElementById('qcRank').textContent = rankLabels[rankKey] || '';
  var diffStars = { easy:'★', normal:'★★', hard:'★★★', mixed:'★★★★★' };
  var diffKey = _questDifficulty || 'mixed';
  document.getElementById('qcDiff').innerHTML = '<span class="qc-diff-stars">' + (diffStars[diffKey] || '') + '</span>';
  document.getElementById('qcDiff').style.display = '';
  // Anime name(s) in center
  var names = [];
  _questQuestions.forEach(function(q) {
    if (names.indexOf(q.anime) === -1) names.push(q.anime);
  });
  var qcNameEl = document.getElementById('qcAnimeName');
  var singleName = names[0] || '';
  var animeText = names.length > 1 ? 'Combined<br>' + names.length + ' Anime' : (singleName.length > 14 ? wrapQuestName(singleName) : singleName);
  qcNameEl.innerHTML = animeText;
  if (singleName.length > 20) qcNameEl.style.fontSize = '14px';
  else if (singleName.length > 14) qcNameEl.style.fontSize = '16px';
  else qcNameEl.style.fontSize = '';
  // Reset photo
  document.getElementById('qcUserPhoto').style.display = 'none';
  document.getElementById('qcUserPhoto').src = '';
  setupCertDrop();
  var review = document.getElementById('questReview');
  review.innerHTML = '';
  _questAnswers.forEach(function(a) {
    var div = document.createElement('div');
    div.className = 'qr-item ' + (a.isCorrect ? 'qr-correct' : 'qr-wrong');
    div.innerHTML = '<div class="qr-q">' + a.question + '</div><div class="qr-a">✓ ' + a.correct + '</div>' + (!a.isCorrect ? '<div class="qr-w">✗ You: ' + a.userAnswer + '</div>' : '');
    review.appendChild(div);
  });

  /* the stat row + the vault */
  var statScore = document.getElementById('aqStatScore');
  if (statScore) statScore.textContent = pct + '%';
  var statCorrect = document.getElementById('aqStatCorrect');
  if (statCorrect) statCorrect.textContent = _questScore + '/' + _questQuestions.length;
  var statStreak = document.getElementById('aqStatStreak');
  if (statStreak) statStreak.textContent = _questBestStreak;
  var statSaved = document.getElementById('aqStatSaved');
  if (statSaved) statSaved.textContent = _questRunSaves.length;
  renderQuestVault();
  var saveBtn = document.getElementById('aqSaveToWish');
  if (saveBtn) saveBtn.style.display = _questRunSaves.length ? '' : 'none';
}

function loadCertPhoto(file) {
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function(ev) {
    var img = document.getElementById('qcUserPhoto');
    img.src = ev.target.result;
    img.style.display = 'block';
  };
  reader.readAsDataURL(file);
}

function handleCertPhoto(e) {
  loadCertPhoto(e.target.files[0]);
}

function setupCertDrop() {
  var cert = document.getElementById('questCertificate');
  var inner = document.getElementById('qcInner');
  ['dragenter','dragover','dragleave','drop'].forEach(function(evt) {
    inner.addEventListener(evt, function(e) { e.preventDefault(); e.stopPropagation(); }, false);
  });
  inner.addEventListener('dragenter', function() { inner.classList.add('qc-dragover'); });
  inner.addEventListener('dragover', function() { inner.classList.add('qc-dragover'); });
  inner.addEventListener('dragleave', function(e) {
    if (!inner.contains(e.relatedTarget)) inner.classList.remove('qc-dragover');
  });
  inner.addEventListener('drop', function(e) {
    inner.classList.remove('qc-dragover');
    var files = e.dataTransfer.files;
    if (files.length && files[0].type.startsWith('image/')) loadCertPhoto(files[0]);
  });
}

function downloadCertificate() {
  var cert = document.getElementById('questCertificate');
  if (!cert || !html2canvas) return;
  var photoImg = document.getElementById('qcUserPhoto');
  if (!photoImg || !photoImg.src || photoImg.style.display === 'none' || photoImg.src === window.location.href || photoImg.src === '') {
    msgFail('Please upload a photo first before downloading the certificate.');
    return;
  }
  var btns = document.querySelectorAll('#questResultsPhase .admin-btn');
  btns.forEach(function(b) { if (b.textContent.indexOf('Download') > -1) b.style.display = 'none'; });
  var popup = document.createElement('div');
  popup.id = 'qcDownloadPopup';
  popup.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;z-index:99999;font-family:monospace;';
  popup.innerHTML = '<div style="background:#0a0a0a;border:1px solid #00ff41;border-radius:12px;padding:30px 40px;text-align:center;box-shadow:0 0 30px rgba(0,255,65,0.1);"><div style="font-size:16px;color:#00ff41;margin-bottom:10px;">⏳ Preparing your photo to download...</div><div style="font-size:13px;color:#889;">Please wait</div></div>';
  document.body.appendChild(popup);
  var clone = cert.cloneNode(true);
  clone.style.width = '380px';
  clone.style.height = '480px';
  clone.style.position = 'fixed';
  clone.style.top = '-9999px';
  clone.style.left = '-9999px';
  clone.style.borderRadius = '0';
  clone.style.overflow = 'visible';
  clone.style.transition = 'none';
  var inner = clone.querySelector('.qc-inner');
  if (inner) { inner.style.overflow = 'visible'; inner.style.transition = 'none'; inner.style.boxShadow = 'none'; }
  var photo = clone.querySelector('.qc-bg-photo');
  if (photo) { photo.style.borderRadius = '18px'; photo.style.overflow = 'hidden'; }
  var innerBorder = clone.querySelector('.qc-inner-border');
  if (innerBorder) innerBorder.style.display = 'none';
  clone.querySelectorAll('.qc-rank, .qc-anime-name, .qc-diff-stars, .qc-logo').forEach(function(el) {
    if (el) { el.style.filter = 'none'; el.style.boxShadow = 'none'; el.style.webkitTextStroke = 'none'; }
  });
  document.body.appendChild(clone);
  setTimeout(function() {
    html2canvas(clone, { scale: 2, useCORS: true, width: 380, height: 480, windowWidth: 380, windowHeight: 480, backgroundColor: null, scrollX: 0, scrollY: 0 }).then(function(canvas) {
    document.body.removeChild(clone);
    var p = document.getElementById('qcDownloadPopup');
    if (p) document.body.removeChild(p);
    btns.forEach(function(b) { if (b.textContent.indexOf('Download') > -1) b.style.display = ''; });
    var link = document.createElement('a');
    var names = [];
    _questQuestions.forEach(function(q) {
      if (names.indexOf(q.anime) === -1) names.push(q.anime);
    });
    link.download = 'anime-quest-certificate-of-' + names.join('-').replace(/\s+/g, '_') + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  }).catch(function() {
    if (clone.parentNode) document.body.removeChild(clone);
    var p = document.getElementById('qcDownloadPopup');
    if (p) document.body.removeChild(p);
    btns.forEach(function(b) { if (b.textContent.indexOf('Download') > -1) b.style.display = ''; });
    msgFail('Download failed. Try again.');
    });
  });
}

function resetQuest() {
  questStopTimer();
  _questQuestions = [];
  _questIndex = 0;
  _questScore = 0;
  _questAnswers = [];
  _questStartTime = 0;
  _questStreak = 0;
  _questBestStreak = 0;
  _questRunSaves = [];
  document.getElementById('questSelectPhase').style.display = 'block';
  document.getElementById('questQuizPhase').style.display = 'none';
  document.getElementById('questResultsPhase').style.display = 'none';
  document.getElementById('questCertificate').style.display = 'none';
  document.getElementById('qcAnimeName').textContent = '';
  document.getElementById('qcAnimeName').style.fontSize = '';
  document.getElementById('qcTime').textContent = '';
  document.getElementById('questSelectedCount').textContent = String(_questSelected.length);
  document.getElementById('questStartBtn').style.display = _questSelected.length > 0 ? 'inline-block' : 'none';
}

function backToQuestSelect() {
  resetQuest();
}

// The old in-page "End" button is gone - the floating scroll dock does both
// jobs now (TOP and END). Kept as a thin wrapper so old links still work.
function fastScrollToBottom() {
  scrollToEnd();
}

/* ══════════════════════════════════════════════════════════════════════
   🔐 GOOGLE SIGN-IN (Supabase Auth) — additive & completely optional
   Visitors can ignore this entirely: nothing runs until they tap the
   topbar button. No existing feature depends on it.
   ══════════════════════════════════════════════════════════════════════ */
var AUTH_URL = 'https://ldzlefdklcgvqcbqibtt.supabase.co';
var AUTH_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkemxlZmRrbGNndnFjYnFpYnR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwMzk1OTAsImV4cCI6MjA5NjYxNTU5MH0.X3TGuLIpjrnPXMgCv4ZKIIjB6pItPgkdebf4JPdhuYs';

// NB: kept as var on purpose — getSystemPrompt() and the avatar helpers are called
// while the page is still loading, i.e. before this line runs, and a let/const here
// would throw a temporal-dead-zone error and break the rest of the file.
var AUTH_USER = null;        // { id, email, name, first, avatar } or null
var authClientRef = null;
var ACCOUNT_UID_LOOKUPS = {};
// A phone number used as a login name is stored internally as "<digits>@phone.fardinanimehub.com"
// so it can work exactly like an email address with a password — no SMS provider needed.
// NB: this domain must NOT be a reserved one (example.com, .local, .invalid …) — Supabase
// refuses those at sign-up. It is only ever an internal login name; no mail is ever sent to it.
var PHONE_SUFFIX = '@phone.fardinanimehub.com';

function authEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function authClient() {
  if (authClientRef) return authClientRef;
  if (!window.supabase || typeof window.supabase.createClient !== 'function') return null;
  try {
    authClientRef = window.supabase.createClient(AUTH_URL, AUTH_ANON, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  } catch (e) {
    authClientRef = null;
  }
  authTakeoverRedirect(authClientRef);
  return authClientRef;
}

// profile photo: only ever an https image link, never anything else
function authPhoto(u) {
  u = String(u || '').trim();
  if (!/^https:\/\/[^\s"'<>]{6,480}$/i.test(u)) return '';
  return u;
}

function authUserFrom(session) {
  var u = session && session.user;
  if (!u) return null;
  var m = u.user_metadata || {};
  var fn = String(m.first_name || '').trim();
  var ln = String(m.last_name || '').trim();
  var full = String(m.full_name || m.name || m.user_name || ((fn || ln) ? (fn + ' ' + ln).trim() : '')).trim();
  var phone = String(m.phone || '').trim();
  var isPhoneAccount = u.email ? String(u.email).indexOf(PHONE_SUFFIX) > -1 : false;
  // "confirmed" means WE know this person owns that address.
  //   * Google / GitHub confirmed it for us
  //   * or they entered our email code (checked against verified_users below)
  // Supabase sets email_confirmed_at on every account when "Confirm email" is
  // off, so that field proves nothing and must not be used here.
  var provider = String((u.app_metadata && u.app_metadata.provider) || '').toLowerCase();
  var oauthConfirmed = provider === 'google' || provider === 'github' || provider === 'apple';
  var first = String(m.given_name || fn).trim() ||
              (full ? full.split(/\s+/)[0] : '') ||
              (isPhoneAccount ? '' : (u.email ? String(u.email).split('@')[0] : '')) ||
              phone;
  return {
    id: u.id || '',
    email: u.email || '',
    contactEmail: String(m.contact_email || '').trim(),
    phone: phone,
    // names are always shown in CAPITALS, whoever they signed in with
    name: String(full || first || '').toUpperCase(),
    first: String(first || '').toUpperCase(),
    avatar: authPhoto(m.avatar_url || m.picture || ''),
    // the blue tick means "confirmed", not just "signed in"
    confirmed: oauthConfirmed,
    oauth: oauthConfirmed,
    provider: provider
  };
}

// A phone login name is never confirmed, so it never earns the blue tick.
function authCheckVerified() {
  if (!AUTH_USER || !AUTH_USER.email) return;
  if (AUTH_USER.oauth || AUTH_USER.confirmed) return;
  try {
    var c = authClient();
    if (!c) return;
    Promise.resolve(c.rpc('is_email_verified', { p_email: AUTH_USER.email })).then(function (res) {
      if (res && res.data === true) {
        AUTH_USER.confirmed = true;
        try { renderAccountUI(); } catch (e) {}
        try { htPaintAuthHint(); } catch (e) {}
      }
    }).catch(function () {});
  } catch (e) {}
}

// Show — in the topbar chip and in the account card — the avatar the person is using
// right now: their own pick, their Google photo, or the site default. Picture or character.
function paintAccountAvatar(el) {
  if (!el) return;
  if (!AUTH_USER) { el.hidden = true; el.innerHTML = ''; return; }
  var spec = avatarSpec('user');
  if (spec.kind === 'img') {
    el.innerHTML = '';
    el.style.background = 'rgba(255,255,255,0.08)';
    el.style.borderColor = 'rgba(255,255,255,0.35)';
    el.style.boxShadow = 'none';
    var im = document.createElement('img');
    im.alt = '';
    im.onerror = function() { paintAvatarFallback(el, 'user'); };   // never show a broken-image icon
    im.src = spec.src;
    el.appendChild(im);
  } else {
    var p = AVATAR_PRESETS[spec.id];
    el.style.background = p.bg;
    el.style.borderColor = p.border;
    el.style.boxShadow = p.glow;
    el.innerHTML = p.svg;
  }
  el.hidden = false;
}

// The visitor's Google photo, used as their own chat avatar until they pick one in ⚙️
function googleAvatarValue() {
  return (AUTH_USER && AUTH_USER.avatar) ? 'img:' + AUTH_USER.avatar : '';
}

// The name the assistant should use (first name only), or '' when signed out
function signedInName() {
  return AUTH_USER ? AUTH_USER.first : '';
}

function authNotify(message) {
  var box = document.getElementById('chatBox');
  if (box && box.classList.contains('open')) {
    try { chatToast(message); return; } catch (e) {}
  }
  var btn = document.getElementById('accountBtn');
  if (!btn) return;
  btn.classList.add('account-flash');
  setTimeout(function() { btn.classList.remove('account-flash'); }, 1700);
}

// A successful sign-in / sign-out changes what the whole page should show
// (topbar, chat, wishlist, games, comments). Refresh once so every section
// starts from the new session instead of half-updating in place.
// Only explicit actions call this: restoring a saved session on page load and
// token refreshes never trigger a reload.
var AUTH_RELOADING = false;
function authReloadAfterChange() {
  if (AUTH_RELOADING) return;
  AUTH_RELOADING = true;
  // give Supabase a moment to persist the new session before the reload
  window.setTimeout(function() {
    try { window.location.reload(); }
    catch (e) { AUTH_RELOADING = false; }
  }, 250);
}

function renderAccountUI() {
  var btn = document.getElementById('accountBtn');
  if (!btn) return;
  var av = document.getElementById('accountAv');
  var gIc = document.getElementById('accountG');
  var txt = document.getElementById('accountTxt');
  var pop = document.getElementById('accountPop');
  var popName = document.getElementById('accountPopName');
  var popMail = document.getElementById('accountPopMail');
  var popAv = document.getElementById('accountPopAv');
  var popUid = document.getElementById('accountPopUid');

  if (AUTH_USER) {
    btn.setAttribute('title', 'Signed in as ' + (AUTH_USER.first || AUTH_USER.email) + ' — click for options');
    paintAccountAvatar(av);            // their CURRENT avatar first…
    if (gIc) gIc.hidden = true;
    if (txt) txt.textContent = AUTH_USER.first || 'Signed in';
    if (popName) popName.textContent = AUTH_USER.name || AUTH_USER.first || 'Signed in';   // …then the name, in capitals
    if (popMail) {
      var mailTxt = AUTH_USER.phone || AUTH_USER.email || '';
      if (String(mailTxt).indexOf(PHONE_SUFFIX) > -1) mailTxt = String(mailTxt).replace(PHONE_SUFFIX, '');   // show the number, not the internal id
      if (AUTH_USER.contactEmail && mailTxt.indexOf(AUTH_USER.contactEmail) === -1) {
        mailTxt += '  \u00b7  ' + AUTH_USER.contactEmail;
      }
      popMail.textContent = mailTxt;
    }
    /* Add Email: only mobile-login accounts (internal @phone.fardinanimehub.com
       address, no real email bound yet) see this option. */
    var addEmailBtn = document.getElementById('accountAddEmailBtn');
    var isPhoneLogin = String(AUTH_USER.email || '').indexOf(PHONE_SUFFIX) > -1;
    var needsEmail = isPhoneLogin && !AUTH_USER.contactEmail;
    if (addEmailBtn) addEmailBtn.hidden = !needsEmail;
    var emailEd = document.getElementById('accountEmailEditor');
    if (emailEd && !needsEmail) emailEd.hidden = true;
    paintAccountAvatar(popAv);
    if (popUid) {
      popUid.hidden = false;
      var cachedPlayer = null;
      try { cachedPlayer = JSON.parse(localStorage.getItem('game_player_v1') || 'null'); } catch (e) {}
      if (cachedPlayer && cachedPlayer.id === AUTH_USER.id && /^\d{4}$/.test(String(cachedPlayer.uid || ''))) {
        popUid.textContent = 'Player UID: ' + cachedPlayer.uid;
      } else {
        popUid.textContent = 'Player UID: checking…';
        var uidEmail = String(AUTH_USER.email || '').trim();
        if (uidEmail && window.GameUid && typeof window.GameUid.lookupByContact === 'function') {
          if (!ACCOUNT_UID_LOOKUPS[uidEmail]) {
            ACCOUNT_UID_LOOKUPS[uidEmail] = window.GameUid.lookupByContact(uidEmail);
          }
          var lookupEmail = uidEmail;
          ACCOUNT_UID_LOOKUPS[uidEmail].then(function (uid) {
            if (AUTH_USER && AUTH_USER.email === lookupEmail && popUid.isConnected) {
              popUid.textContent = uid ? 'Player UID: ' + uid : 'Player UID: not set yet';
            }
          }).catch(function (error) {
            console.error('Account UID lookup failed:', error);
            if (AUTH_USER && AUTH_USER.email === lookupEmail && popUid.isConnected) {
              popUid.textContent = 'Player UID: unavailable';
            }
          });
        } else {
          popUid.textContent = 'Player UID: not set yet';
        }
      }
    }
  } else {
    btn.setAttribute('title', 'Sign in with Google');
    paintAccountAvatar(av);
    paintAccountAvatar(popAv);
    if (gIc) gIc.hidden = false;
    if (txt) txt.textContent = 'Sign in';
    if (popUid) { popUid.hidden = true; popUid.textContent = ''; }
    if (pop) { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    var addEmailBtnOff = document.getElementById('accountAddEmailBtn');
    if (addEmailBtnOff) addEmailBtnOff.hidden = true;
    var emailEdOff = document.getElementById('accountEmailEditor');
    if (emailEdOff) emailEdOff.hidden = true;
  }
}

function applyAuthToChat() {
  try { repaintAllAvatars(); } catch (e) {}
  try {
    if (document.getElementById('csStrip')) { refreshChatAvatarSelection(); updateMyAvatarPreview(); }
  } catch (e) {}
}

function setAuthUser(session, opts) {
  var next = authUserFrom(session);
  var was = AUTH_USER;
  AUTH_USER = next;
  var idChanged = (was ? was.id : '') !== (next ? next.id : '');
  try { authCheckVerified(); } catch (e) {}
  renderAccountUI();
  if (idChanged) {
    applyAuthToChat();
    if (next) closeLoginPage();   // hide the login page the moment they're in
    lgWipePasswords();            // and never leave a typed password behind
    // keep the chat's stored system message in step with who is signed in
    // (this is the message that carries the "call them by name" rule)
    try {
      if (Array.isArray(chatHistory) && chatHistory[0] && chatHistory[0].role === 'system') {
        chatHistory[0].content = getSystemPrompt();
      }
    } catch (e) {}
    if (next && !(opts && opts.silent)) {
      authNameFresh = true;   // -> the assistant's very next reply greets them by name
      // "Choose your avatar" is a one-time welcome, exactly like the tour guide: it
      // shows the first time you sign in in this browser, and never again after that.
      var awSeen = false;
      try { awSeen = !!localStorage.getItem('fardin_avatar_welcome_done'); } catch (e) {}
      if (!awSeen) window.setTimeout(function() { openAvatarWelcome(); }, 600);   // let the toast land first
      authNotify('Signed in as ' + (next.first || next.email) + ' ✨');
    }
    // other parts of the page (Hot Takes) follow the signed-in name/photo
    try { document.dispatchEvent(new CustomEvent('fardin:auth-changed')); } catch (e) {}
  }
}

function toggleAccountPop(force) {
  var pop = document.getElementById('accountPop');
  var btn = document.getElementById('accountBtn');
  if (!pop || !btn) return;
  var open = typeof force === 'boolean' ? force : pop.hidden;
  pop.hidden = !open;
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

// Where an OAuth provider should send the visitor back to.
//
// This site's router rewrites the address bar to /my-anime-list/home, but GitHub
// Pages does not actually serve that path — it serves HTML/404.html, whose SPA
// redirect bounces to the root and LOSES the #access_token in the process, so a
// redirect login looks like it did nothing. Google never noticed because it
// signs in through a popup (id_token) instead of a redirect.
// So: always come back to the folder that really serves the app, tokens and all.
function authReturnUrl() {
  var p = String(window.location.pathname || '/');
  return window.location.origin + p.replace(/[^/]*$/, '');
}

async function signInWithGoogle() {
  var c = authClient();
  if (!c) { authNotify('Sign-in is unavailable right now 😢'); return; }
  var back = authReturnUrl();
  try {
    var res = await c.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: back, queryParams: { prompt: 'select_account' } }
    });
    if (res && res.error) authNotify('Could not start sign-in 😢');
  } catch (e) {
    authNotify('Could not start sign-in 😢');
  }
}

// GitHub sign-in. No popup flow exists for GitHub, so this is a plain redirect:
// the browser leaves for github.com, comes back with ?code=…, and Supabase's
// client (goTrue) exchanges it on load — exactly the same return path Google
// uses through redirectTo.
// The scopes are asked for explicitly because GitHub reports a null address
// when the person keeps their email private, and every account here needs one.
async function signInWithGitHub() {
  var c = authClient();
  if (!c) { authNotify('Sign-in is unavailable right now 😢'); return; }
  var back = authReturnUrl();
  try {
    var res = await c.auth.signInWithOAuth({
      provider: 'github',
      options: { redirectTo: back, scopes: 'read:user user:email' }
    });
    if (res && res.error) authNotify('Could not start GitHub sign-in 😢');
  } catch (e) {
    authNotify('Could not start GitHub sign-in 😢');
  }
}

async function signOutOfGoogle() {
  var c = authClient();
  try { if (c) await c.auth.signOut(); } catch (e) {}
  AUTH_USER = null;
  renderAccountUI();
  applyAuthToChat();
  authNotify('Signed out 👋');
  authReloadAfterChange();
}

// Google sends the visitor back with ?code=… — hide it once it has been exchanged,
// but keep ?error=… visible so problems can actually be read.
function authCleanUrl() {
  var q = String(window.location.search || '');
  var h = String(window.location.hash || '');
  if (/error=/.test(q) || /error=/.test(h)) return;
  if (!/[?&]code=/.test(q) && !/access_token=/.test(h)) return;
  try { window.history.replaceState({}, document.title, window.location.origin + window.location.pathname); } catch (e) {}
}

function authReportRedirectError() {
  var all = String(window.location.search || '') + '&' + String(window.location.hash || '');
  var m = /[?#&]error_description=([^&]+)/.exec(all);
  if (!m) return false;
  authFail('Sign-in failed: ' + decodeURIComponent(m[1].replace(/\+/g, ' ')));
  return true;
}

/* A sign-in that goes wrong must SAY so — authNotify only flashes the account
   button for 1.7s, which is far too easy to miss when you are staring at the
   page wondering why nothing happened. */
function authFail(msg) {
  authNotify(msg);
  var box = document.getElementById('chatBox');
  var chatOpen = box && box.classList.contains('open');
  if (chatOpen) return;   // chatToast already showed it
  try { if (typeof showToast === 'function') showToast('Sign-in problem', authEsc(msg), 'warning'); } catch (e) {}
}

/* ── finishing a redirect login ────────────────────────────────────────
   The router rewrites the address bar on boot (pushState('home')), which
   throws away both ?code=… (PKCE) and #access_token=… before this client —
   created lazily — ever looks at the URL. The first inline script in
   HTML/index.html stores them in window.__AUTH_REDIRECT; this hands them to
   Supabase, so GitHub sign-in actually lands instead of silently doing
   nothing. Works for a code (PKCE) or for raw tokens in the fragment. */
var AUTH_REDIRECT_DONE = false;

function authTakeoverRedirect(client) {
  if (!client || AUTH_REDIRECT_DONE) return;
  var r = window.__AUTH_REDIRECT;
  if (!r) return;
  AUTH_REDIRECT_DONE = true;

  function finish(res) {
    if (res && res.error) {
      authFail('Sign-in could not be completed 😢 — ' + (res.error.message || 'unknown error'));
      return;
    }
    window.__AUTH_REDIRECT = null;
    authCleanUrl();
  }

  if (r.error_description || r.error) {
    authFail('Sign-in was refused: ' + (r.error_description || r.error));
    return;
  }

  client.auth.getSession().then(function (s) {
    // if detectSessionInUrl got there first, there is nothing left to do
    if (s && s.data && s.data.session) { finish(null); return; }
    if (r.code) {
      client.auth.exchangeCodeForSession(r.code).then(finish).catch(function (e) {
        authFail('Sign-in could not be completed 😢 — ' + ((e && e.message) || 'the code was already used or expired'));
      });
    } else if (r.access_token) {
      client.auth.setSession({ access_token: r.access_token, refresh_token: r.refresh_token || '' }).then(finish).catch(function () {
        authFail('Sign-in could not be completed 😢');
      });
    } else {
      authFail('Sign-in could not be completed 😢 — nothing came back from the provider');
    }
  }).catch(function () {
    authFail('Sign-in could not be completed 😢');
  });
}

/* ══════════════════════════════════════════════════════════════════════
   🎴 PLAYER PROFILE — inline Supabase name editing + Change Avatar modal
   Reuses existing Supabase auth metadata, game_uids.updateProfile RPC,
   local avatar storage, waifus[] and the untouched AniList fetcher.
   ══════════════════════════════════════════════════════════════════════ */
var ACAV = {
  modal: null,
  draftValue: '',
  draftSource: 'default',
  draftLabel: 'Default avatar',
  tab: 'upload',
  charSource: 'anilist',
  charQuery: '',
  charPage: 1,
  charHasNext: false,
  charList: [],
  charBusy: false,
  charError: '',
  charSeq: 0,
  saving: false,
  returnFocus: null,
  noteTimer: null
};

function acavEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function acavProviderLabel() {
  var p = String((AUTH_USER && AUTH_USER.provider) || '').toLowerCase();
  if (p === 'google') return 'Google';
  if (p === 'github') return 'GitHub';
  if (p === 'apple') return 'Apple';
  return 'Sign-in';
}
function acavGameProfileAvatar(value) {
  value = String(value || '');
  if (!value) return '';
  if (/^preset:[a-z0-9-]+$/.test(value)) return value;
  var m = /^img:(https?:\/\/[^\s'"]+)$/i.exec(value);
  if (m && m[1].length <= 480) return m[1];
  return null; /* large uploaded data URL: keep it in browser storage only */
}
function acavLabelForValue(value, source) {
  if (!value) {
    if (googleAvatarValue()) return acavProviderLabel() + ' sign-in photo';
    return 'Default avatar';
  }
  if (/^preset:/.test(value)) {
    var p = /^preset:([a-z0-9-]+)$/.exec(value);
    return (p && AVATAR_PRESETS[p[1]] && AVATAR_PRESETS[p[1]].label) || 'Preset avatar';
  }
  if (value === googleAvatarValue()) return acavProviderLabel() + ' sign-in photo';
  if (source === 'upload' || /^img:data:/i.test(value)) return 'Uploaded photo';
  return source === 'waifu' ? 'Waifu character' : 'Anime character avatar';
}
function acavPaintPreview(el, value) {
  if (!el) return;
  var actual = value || googleAvatarValue() || (typeof avatarValue === 'function' ? 'preset:person' : '');
  var img = /^img:(.+)$/.exec(actual || '');
  if (img) {
    el.innerHTML = '';
    var im = document.createElement('img');
    im.alt = '';
    im.onerror = function () {
      el.innerHTML = '<span class="acav-preview-fallback">🎴</span>';
    };
    im.src = img[1];
    el.appendChild(im);
    return;
  }
  var pre = /^preset:([a-z0-9-]+)$/.exec(actual || '');
  var preset = pre && AVATAR_PRESETS[pre[1]];
  if (preset) {
    el.innerHTML = preset.svg || '<span class="acav-preview-fallback">🎴</span>';
    return;
  }
  el.innerHTML = '<span class="acav-preview-fallback">🎴</span>';
}

function findAccountUidInfo() {
  if (!AUTH_USER) return Promise.resolve(null);
  var cached = null;
  try { cached = JSON.parse(localStorage.getItem('game_player_v1') || 'null'); } catch (e) {}
  if (cached && cached.id === AUTH_USER.id && /^\d{4}$/.test(String(cached.uid || ''))) {
    return Promise.resolve({ uid: String(cached.uid), cachedName: cached.name || '', cachedAvatar: cached.avatar || '' });
  }
  var contacts = [];
  if (AUTH_USER.email) contacts.push(String(AUTH_USER.email).trim());
  if (AUTH_USER.phone) contacts.push(String(AUTH_USER.phone).trim());
  if (!contacts.length || !window.GameUid || typeof window.GameUid.lookupByContact !== 'function') {
    return Promise.resolve(null);
  }
  return window.GameUid.lookupByContact(contacts[0]).then(function (uid) {
    if (!uid && contacts[1]) return window.GameUid.lookupByContact(contacts[1]);
    return uid;
  }).then(function (uid) {
    return /^\d{4}$/.test(String(uid || '')) ? { uid: String(uid), cachedName: '', cachedAvatar: '' } : null;
  }).catch(function () { return null; });
}
function updateCachedGamePlayer(patch) {
  if (!AUTH_USER) return;
  try {
    var p = JSON.parse(localStorage.getItem('game_player_v1') || 'null');
    if (p && p.id === AUTH_USER.id && patch) {
      Object.keys(patch).forEach(function (k) { p[k] = patch[k]; });
      localStorage.setItem('game_player_v1', JSON.stringify(p));
    }
  } catch (e) {}
}
function setAccountPopNote(text, state) {
  var note = document.getElementById('accountPopNote');
  if (!note) return;
  if (ACAV.noteTimer) { clearTimeout(ACAV.noteTimer); ACAV.noteTimer = null; }
  if (!text) { note.hidden = true; note.textContent = ''; note.className = 'account-pop-note'; return; }
  note.hidden = false;
  note.textContent = text;
  note.className = 'account-pop-note' + (state ? ' is-' + state : '');
  ACAV.noteTimer = setTimeout(function () {
    ACAV.noteTimer = null;
    note.hidden = true;
  }, 3200);
}
function resetAccountNameEditor() {
  var ed = document.getElementById('accountNameEditor');
  var msg = document.getElementById('accountNameMsg');
  var inp = document.getElementById('accountNameInput');
  var btn = document.getElementById('accountNameSaveBtn');
  if (ed) ed.hidden = true;
  if (msg) { msg.textContent = ''; msg.className = 'account-pop-msg'; }
  if (inp) inp.disabled = false;
  if (btn) btn.disabled = false;
}
function openAccountNameEditor() {
  if (!AUTH_USER) return;
  var ed = document.getElementById('accountNameEditor');
  var inp = document.getElementById('accountNameInput');
  var msg = document.getElementById('accountNameMsg');
  if (!ed || !inp) return;
  ed.hidden = false;
  inp.value = AUTH_USER.name || AUTH_USER.first || '';
  inp.disabled = false;
  if (msg) { msg.textContent = ''; msg.className = 'account-pop-msg'; }
  setTimeout(function () {
    try { inp.focus(); inp.select(); } catch (e) {}
  }, 30);
}
async function saveAccountNameFromEditor() {
  if (!AUTH_USER) { setAccountPopNote('Sign in first to edit your name.', 'error'); return; }
  var inp = document.getElementById('accountNameInput');
  var btn = document.getElementById('accountNameSaveBtn');
  var msg = document.getElementById('accountNameMsg');
  if (!inp || !btn) return;
  var raw = String(inp.value || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (raw.length < 2) {
    if (msg) { msg.textContent = 'Enter a name with at least 2 characters.'; msg.className = 'account-pop-msg is-error'; }
    try { inp.focus(); } catch (e) {}
    return;
  }
  var upper = raw.toUpperCase();
  var parts = upper.split(' ');
  var firstPart = parts[0] || upper;
  var rest = parts.slice(1).join(' ');
  btn.disabled = true;
  inp.disabled = true;
  if (msg) { msg.textContent = 'Saving to Supabase…'; msg.className = 'account-pop-msg'; }
  try {
    var c = authClient();
    if (!c) throw new Error('Supabase is not available right now.');
    var sessRes = await c.auth.getSession();
    var session = sessRes && sessRes.data && sessRes.data.session;
    if (!session || !session.user) throw new Error('Your session expired — sign in again.');
    var existing = Object.assign({}, session.user.user_metadata || {});
    var meta = Object.assign({}, existing, {
      name: upper,
      full_name: upper,
      first_name: firstPart,
      given_name: firstPart,
      last_name: rest
    });
    var upd = await c.auth.updateUser({ data: meta });
    if (upd && upd.error) throw upd.error;
    AUTH_USER.name = upper;
    AUTH_USER.first = firstPart;
    /* Mirror the chosen name into the existing game_uids profile if one exists. */
    try {
      var uidInfo = await findAccountUidInfo();
      if (uidInfo && window.GameUid && typeof window.GameUid.updateProfile === 'function') {
        await window.GameUid.updateProfile({
          uid: uidInfo.uid,
          name: upper,
          avatar: uidInfo.cachedAvatar || ''
        });
        updateCachedGamePlayer({ name: upper });
      }
    } catch (e2) {}
    renderAccountUI();
    try { if (document.getElementById('csStrip')) refreshChatAvatarSelection(); } catch (e3) {}
    if (msg) { msg.textContent = 'Saved to Supabase ✓'; msg.className = 'account-pop-msg is-ok'; }
    setAccountPopNote('Player name saved ✓', 'ok');
    inp.disabled = false;
    btn.disabled = false;
    setTimeout(function () {
      var ed = document.getElementById('accountNameEditor');
      if (ed && !ed.hidden) ed.hidden = true;
    }, 750);
  } catch (e4) {
    if (msg) { msg.textContent = 'Could not save: ' + ((e4 && e4.message) || 'Supabase request failed'); msg.className = 'account-pop-msg is-error'; }
    inp.disabled = false;
    btn.disabled = false;
  }
}

/* ---- Add Email for mobile-login accounts (item 10) ---- */
function resetAccountEmailEditor() {
  var ed = document.getElementById('accountEmailEditor');
  var inp = document.getElementById('accountEmailInput');
  var msg = document.getElementById('accountEmailMsg');
  var btn = document.getElementById('accountEmailSaveBtn');
  if (ed) ed.hidden = true;
  if (inp) { inp.value = ''; inp.disabled = false; }
  if (btn) btn.disabled = false;
  if (msg) { msg.textContent = ''; msg.className = 'account-pop-msg'; }
}
function openAccountEmailEditor() {
  if (!AUTH_USER) return;
  var ed = document.getElementById('accountEmailEditor');
  var inp = document.getElementById('accountEmailInput');
  var msg = document.getElementById('accountEmailMsg');
  if (!ed || !inp) return;
  ed.hidden = false;
  inp.disabled = false;
  if (msg) { msg.textContent = ''; msg.className = 'account-pop-msg'; }
  setTimeout(function () { try { inp.focus(); } catch (e) {} }, 30);
}
async function saveAccountEmailFromEditor() {
  if (!AUTH_USER) { setAccountPopNote('Sign in first to add an email.', 'error'); return; }
  var inp = document.getElementById('accountEmailInput');
  var btn = document.getElementById('accountEmailSaveBtn');
  var msg = document.getElementById('accountEmailMsg');
  if (!inp || !btn) return;
  var email = String(inp.value || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    if (msg) { msg.textContent = 'Enter a valid email address.'; msg.className = 'account-pop-msg is-error'; }
    try { inp.focus(); } catch (e) {}
    return;
  }
  btn.disabled = true;
  inp.disabled = true;
  if (msg) { msg.textContent = 'Saving to Supabase\u2026'; msg.className = 'account-pop-msg'; }
  try {
    var c = authClient();
    if (!c) throw new Error('Supabase is not available right now.');
    var sessRes = await c.auth.getSession();
    var session = sessRes && sessRes.data && sessRes.data.session;
    if (!session || !session.user) throw new Error('Your session expired \u2014 sign in again.');
    var meta = Object.assign({}, session.user.user_metadata || {}, {
      contact_email: email,
      email: email
    });
    /* Bind the real email to the mobile account in Supabase Auth (metadata is
       always stored even when Supabase asks for email confirmation first). */
    var upd = await c.auth.updateUser({ email: email, data: meta });
    if (upd && upd.error) throw upd.error;
    AUTH_USER.contactEmail = email;
    var updatedEmail = upd && upd.data && upd.data.user && upd.data.user.email;
    if (updatedEmail && String(updatedEmail).indexOf(PHONE_SUFFIX) === -1) AUTH_USER.email = updatedEmail;
    renderAccountUI();
    if (msg) { msg.textContent = 'Email saved to Supabase \u2705'; msg.className = 'account-pop-msg is-ok'; }
    setAccountPopNote('Email added to your account \u2705', 'ok');
    setTimeout(function () {
      var ed = document.getElementById('accountEmailEditor');
      if (ed && !ed.hidden) ed.hidden = true;
    }, 850);
  } catch (e4) {
    if (msg) { msg.textContent = 'Could not save: ' + ((e4 && e4.message) || 'Supabase request failed'); msg.className = 'account-pop-msg is-error'; }
    inp.disabled = false;
    btn.disabled = false;
  }
}

function acavSetStatus(text, state) {
  var el = document.getElementById('acavStatus');
  if (!el) return;
  el.textContent = text || '';
  el.className = 'acav-status' + (state ? ' is-' + state : '');
}
function acavRefreshProviderUI() {
  var modal = ACAV.modal;
  if (!modal) return;
  var has = !!googleAvatarValue();
  var provider = acavProviderLabel();
  var tab = modal.querySelector('#acavSigninTab');
  if (tab) { tab.hidden = !has; tab.disabled = !has; }
  var prev = modal.querySelector('#acavProviderPreview');
  var title = modal.querySelector('#acavProviderTitle');
  var text = modal.querySelector('#acavProviderText');
  var useBtn = modal.querySelector('#acavUseProvider');
  if (prev) {
    if (has) {
      prev.innerHTML = '';
      var im = document.createElement('img');
      im.alt = '';
      im.onerror = function () { prev.innerHTML = '<span class="acav-preview-fallback">⭐</span>'; };
      im.src = googleAvatarValue().replace(/^img:/, '');
      prev.appendChild(im);
    } else {
      prev.innerHTML = '<span class="acav-preview-fallback">⭐</span>';
    }
  }
  if (title) title.textContent = has ? provider + ' profile photo' : 'Sign-in photo unavailable';
  if (text) {
    text.textContent = has
      ? 'Use the default photo from your signed-in ' + provider + ' account. It is used automatically until you choose another avatar.'
      : 'Your sign-in provider did not share a profile photo. Upload a picture or pick an AniList / Waifu avatar instead.';
  }
  if (useBtn) {
    useBtn.hidden = !has;
    useBtn.textContent = 'Use my ' + provider + ' photo';
  }
}
function acavRenderStage() {
  var modal = ACAV.modal;
  if (!modal) return;
  var preview = modal.querySelector('#acavPreview');
  var name = modal.querySelector('#acavName');
  var hint = modal.querySelector('#acavHint');
  acavPaintPreview(preview, ACAV.draftValue);
  var label = ACAV.draftLabel || acavLabelForValue(ACAV.draftValue, ACAV.draftSource);
  if (name) name.textContent = label;
  if (hint) {
    if (ACAV.draftSource === 'signin') hint.textContent = 'Using your ' + acavProviderLabel() + ' sign-in profile photo.';
    else if (ACAV.draftSource === 'upload') hint.textContent = 'Local upload selected — tap Save Avatar to apply it.';
    else if (ACAV.draftSource === 'anilist') hint.textContent = 'Anime character selected — tap Save Avatar to apply it.';
    else if (ACAV.draftSource === 'waifu') hint.textContent = 'Waifu List character selected — tap Save Avatar to apply it.';
    else if (ACAV.draftSource === 'preset') hint.textContent = 'Preset avatar selected — tap Save Avatar to apply it.';
    else hint.textContent = 'Pick a source below, then tap Save Avatar.';
  }
  acavSyncSelections();
}
function acavSyncSelections() {
  var modal = ACAV.modal;
  if (!modal) return;
  modal.querySelectorAll('[data-acav-value]').forEach(function (el) {
    var on = !!ACAV.draftValue && el.getAttribute('data-acav-value') === ACAV.draftValue;
    el.classList.toggle('is-selected', on);
    el.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  var providerBtn = modal.querySelector('#acavUseProvider');
  if (providerBtn) providerBtn.classList.toggle('is-selected', !ACAV.draftValue && ACAV.draftSource === 'signin' && !!googleAvatarValue());
}
function acavPickDraft(value, source, label) {
  value = value || '';
  if (value && !validAvatarValue(value)) {
    acavSetStatus('That image link is not supported. Pick another avatar or upload a picture.', 'error');
    return;
  }
  ACAV.draftValue = value;
  ACAV.draftSource = source || 'default';
  ACAV.draftLabel = label || acavLabelForValue(value, source);
  acavRenderStage();
  acavSetStatus('');
}
function acavResetDraft() {
  var explicit = '';
  try { explicit = (MY_AVATAR && MY_AVATAR.user) || localStorage.getItem(MY_AVATAR_KEYS.user) || ''; } catch (e) {}
  if (!validAvatarValue(explicit)) explicit = '';
  if (explicit) {
    var src = 'anilist';
    if (/^preset:/.test(explicit)) src = 'preset';
    else if (/^img:data:/i.test(explicit)) src = 'upload';
    else if (explicit === googleAvatarValue()) src = 'signin';
    ACAV.draftValue = explicit;
    ACAV.draftSource = src;
    ACAV.draftLabel = acavLabelForValue(explicit, src);
  } else if (googleAvatarValue()) {
    ACAV.draftValue = '';
    ACAV.draftSource = 'signin';
    ACAV.draftLabel = acavProviderLabel() + ' sign-in photo';
  } else {
    ACAV.draftValue = '';
    ACAV.draftSource = 'default';
    ACAV.draftLabel = 'Default avatar';
  }
  acavRenderStage();
}
function acavSetTab(tab) {
  var modal = ACAV.modal;
  if (!modal) return;
  if (tab === 'signin' && !googleAvatarValue()) tab = 'upload';
  ACAV.tab = tab || 'upload';
  modal.querySelectorAll('[data-acav-tab]').forEach(function (b) {
    var on = b.getAttribute('data-acav-tab') === ACAV.tab;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  modal.querySelectorAll('[data-acav-panel]').forEach(function (p) {
    p.classList.toggle('is-active', p.getAttribute('data-acav-panel') === ACAV.tab);
  });
  if (ACAV.tab === 'anilist') {
    acavRenderCharGrid();
    if (!ACAV.charList.length && !ACAV.charBusy && !ACAV.charError) acavSearchCharacters(true);
  }
}
function acavRenderCharGrid() {
  var modal = ACAV.modal;
  if (!modal) return;
  var grid = modal.querySelector('#acavCharGrid');
  var status = modal.querySelector('#acavCharStatus');
  var more = modal.querySelector('#acavCharMore');
  if (!grid) return;
  var sourceName = ACAV.charSource === 'kitsu' ? 'Kitsu' : 'AniList';
  modal.querySelectorAll('[data-acav-source]').forEach(function (b) {
    var on = b.getAttribute('data-acav-source') === ACAV.charSource;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  if (ACAV.charBusy && !ACAV.charList.length) {
    grid.innerHTML = '<div class="acav-grid-note">Loading anime characters from ' + acavEsc(sourceName) + '…</div>';
  } else if (ACAV.charError && !ACAV.charList.length) {
    grid.innerHTML = '<div class="acav-grid-note is-error">⚠ ' + acavEsc(ACAV.charError) +
      '<br><button type="button" class="acav-mini-btn" data-acav-retry="1">↻ RETRY</button></div>';
  } else if (!ACAV.charList.length) {
    grid.innerHTML = '<div class="acav-grid-note">No characters found — try another name or source.</div>';
  } else {
    var html = '';
    if (ACAV.charError) html += '<div class="acav-grid-note is-error">⚠ ' + acavEsc(ACAV.charError) + '</div>';
    html += ACAV.charList.map(function (c, i) {
      var src = (c && c.image && (c.image.medium || c.image.large)) || '';
      var full = (c && c.image && (c.image.large || c.image.medium)) || src;
      var name = String((c && c.name && c.name.full) || 'Character');
      var value = full ? 'img:' + full : '';
      return '<button type="button" class="acav-tile' + (ACAV.draftValue && ACAV.draftValue === value ? ' is-selected' : '') +
        '" data-acav-tile="' + i + '" data-acav-value="' + acavEsc(value) + '" title="' + acavEsc(name) + '">' +
        '<span class="acav-tile-media"><span class="acav-tile-fallback">🎴</span>' +
        (src ? '<img loading="lazy" decoding="async" alt="" src="' + acavEsc(src) + '">' : '') + '</span>' +
        '<span class="acav-tile-name">' + acavEsc(name) + '</span></button>';
    }).join('');
    grid.innerHTML = html;
    grid.querySelectorAll('.acav-tile img').forEach(function (im) {
      im.onerror = function () { im.style.display = 'none'; };
    });
  }
  if (status) {
    status.textContent = ACAV.charBusy
      ? 'Loading from ' + sourceName + '…'
      : (ACAV.charError ? '' : (ACAV.charList.length ? ACAV.charList.length + ' characters · ' + sourceName : ''));
  }
  if (more) more.hidden = !(ACAV.charHasNext && !ACAV.charBusy && ACAV.charList.length > 0);
}
async function acavSearchCharacters(reset) {
  var modal = ACAV.modal;
  if (!modal) return;
  if (!reset && (ACAV.charBusy || !ACAV.charHasNext)) return;
  var qEl = modal.querySelector('#acavCharQuery');
  var query = qEl ? String(qEl.value || '').trim() : '';
  if (reset) {
    ACAV.charQuery = query;
    ACAV.charPage = 1;
    ACAV.charList = [];
    ACAV.charHasNext = false;
    ACAV.charError = '';
  }
  var seq = ++ACAV.charSeq;
  var source = ACAV.charSource;
  var page = reset ? 1 : ((ACAV.charPage || 1) + 1);
  ACAV.charBusy = true;
  if (reset) ACAV.charError = '';
  acavRenderCharGrid();
  try {
    var r;
    if (source === 'anilist') {
      r = await fetchCharacters(ACAV.charQuery, page); /* untouched AniList fetcher */
    } else {
      var fetcher = source === 'kitsu' ? window.fetchKitsuCharacters : null;
      if (typeof fetcher !== 'function') throw new Error('This source is unavailable right now');
      r = await fetcher(ACAV.charQuery, page, 24);
    }
    if (seq !== ACAV.charSeq) return;
    ACAV.charList = reset ? ((r && r.list) || []) : ACAV.charList.concat((r && r.list) || []);
    ACAV.charPage = page;
    ACAV.charHasNext = !!(r && r.hasNext);
    ACAV.charError = ACAV.charList.length ? '' : 'No characters found — try another name or source.';
  } catch (err) {
    if (seq !== ACAV.charSeq) return;
    var msg = (err && err.message) || 'Could not reach the avatar source';
    if (!/source|AniList|Kitsu|rate limit|network|CORS|blocked/i.test(msg)) msg += ' — try AniList or another source.';
    ACAV.charError = msg;
  }
  if (seq === ACAV.charSeq) {
    ACAV.charBusy = false;
    acavRenderCharGrid();
  }
}
function acavRenderWaifuGrid() {
  var modal = ACAV.modal;
  if (!modal) return;
  var grid = modal.querySelector('#acavWaifuGrid');
  if (!grid) return;
  var list = [];
  try { if (typeof waifus !== 'undefined' && Array.isArray(waifus)) list = waifus; } catch (e) {}
  if (!list.length) {
    grid.innerHTML = '<div class="acav-grid-note">Waifu List is unavailable right now.</div>';
    return;
  }
  grid.innerHTML = list.map(function (w, i) {
    var src = String((w && w.img) || '');
    var name = String((w && w.name) || 'Waifu');
    var value = src ? 'img:' + src : '';
    return '<button type="button" class="acav-tile' + (ACAV.draftValue && ACAV.draftValue === value ? ' is-selected' : '') +
      '" data-acav-waifu="' + i + '" data-acav-value="' + acavEsc(value) + '" title="' + acavEsc(name) + '">' +
      '<span class="acav-tile-media"><span class="acav-tile-fallback">💖</span>' +
      (src ? '<img loading="lazy" decoding="async" alt="" src="' + acavEsc(src) + '">' : '') + '</span>' +
      '<span class="acav-tile-name">' + acavEsc(name) + '</span></button>';
  }).join('');
  grid.querySelectorAll('.acav-tile img').forEach(function (im) {
    im.onerror = function () { im.style.display = 'none'; };
  });
}
async function acavSaveSelection() {
  if (ACAV.saving) return;
  var modal = ACAV.modal;
  if (!modal) return;
  var saveBtn = modal.querySelector('#acavSave');
  var value = ACAV.draftValue || '';
  if (value && !validAvatarValue(value)) {
    acavSetStatus('Choose a valid avatar first.', 'error');
    return;
  }
  ACAV.saving = true;
  if (saveBtn) saveBtn.disabled = true;
  acavSetStatus('Saving avatar…', '');
  var saved = false;
  try { saved = saveMyAvatar('user', value); } catch (e) { saved = false; }
  if (!saved) {
    ACAV.saving = false;
    if (saveBtn) saveBtn.disabled = false;
    acavSetStatus('Could not save this avatar — browser storage may be full. Try a smaller upload.', 'error');
    return;
  }
  try { repaintAllAvatars(); } catch (e1) {}
  try { if (typeof refreshChatAvatarSelection === 'function') refreshChatAvatarSelection(); } catch (e2) {}
  try { if (typeof updateMyAvatarPreview === 'function') updateMyAvatarPreview(); } catch (e3) {}
  try { renderAccountUI(); } catch (e4) {}
  try { if (document.getElementById('awGoogleBtn')) awGoogleBtn.hidden = !googleAvatarValue(); } catch (e5) {}
  /* Reuse existing Supabase game profile persistence when the avatar is compact enough. */
  try {
    var profileAvatar = acavGameProfileAvatar(value);
    if (profileAvatar !== null) {
      var uidInfo = await findAccountUidInfo();
      if (uidInfo && window.GameUid && typeof window.GameUid.updateProfile === 'function') {
        var profileName = uidInfo.cachedName || (AUTH_USER && AUTH_USER.name) || 'Player';
        await window.GameUid.updateProfile({ uid: uidInfo.uid, name: profileName, avatar: profileAvatar });
        updateCachedGamePlayer({ avatar: profileAvatar });
      }
    }
  } catch (e6) {}
  ACAV.saving = false;
  if (saveBtn) saveBtn.disabled = false;
  acavSetStatus('Avatar saved ✓', 'ok');
  setTimeout(function () {
    closeAccountAvatarModal();
    setAccountPopNote('Avatar saved ✓', 'ok');
  }, 420);
}

function ensureAccountAvatarModal() {
  if (ACAV.modal && ACAV.modal.isConnected) return ACAV.modal;
  var modal = document.createElement('div');
  modal.id = 'accountAvatarModal';
  modal.className = 'acav-overlay';
  modal.hidden = true;
  modal.innerHTML =
    '<div class="acav-card" role="dialog" aria-modal="true" aria-labelledby="acavTitle">' +
      '<div class="acav-head">' +
        '<div>' +
          '<div class="acav-kicker">PLAYER CUSTOMIZATION</div>' +
          '<h2 class="acav-title" id="acavTitle">CHANGE AVATAR</h2>' +
        '</div>' +
        '<button type="button" class="acav-x" id="acavCloseBtn" aria-label="Close avatar picker">✕</button>' +
      '</div>' +
      '<div class="acav-stage">' +
        '<div class="acav-preview" id="acavPreview"></div>' +
        '<div class="acav-stage-info">' +
          '<div class="acav-mini-label">Selected avatar</div>' +
          '<div class="acav-name" id="acavName">Default avatar</div>' +
          '<div class="acav-hint" id="acavHint">Pick a source below, then tap Save Avatar.</div>' +
        '</div>' +
      '</div>' +
      '<div class="acav-tabs" role="tablist" aria-label="Avatar sources">' +
        '<button type="button" class="acav-tab is-active" data-acav-tab="upload" role="tab" aria-selected="true">📷 Upload</button>' +
        '<button type="button" class="acav-tab" data-acav-tab="anilist" role="tab" aria-selected="false">🎴 AniList Avatar</button>' +
        '<button type="button" class="acav-tab" data-acav-tab="waifu" role="tab" aria-selected="false">💖 Waifu List</button>' +
        '<button type="button" class="acav-tab" data-acav-tab="signin" id="acavSigninTab" role="tab" aria-selected="false">⭐ Sign-in Photo</button>' +
      '</div>' +
      '<div class="acav-panels">' +
        '<section class="acav-panel is-active" data-acav-panel="upload">' +
          '<input type="file" id="acavFileInput" accept="image/*" hidden>' +
          '<button type="button" class="acav-upload-btn" id="acavUploadBtn">📷 Choose image from device</button>' +
          '<div class="acav-panel-note">JPG, PNG or WebP — resized locally into a small square avatar and saved in this browser.</div>' +
          '<div class="acav-inline-msg" id="acavUploadMsg" aria-live="polite"></div>' +
        '</section>' +
        '<section class="acav-panel" data-acav-panel="anilist">' +
          '<div class="acav-search-row"><input type="text" id="acavCharQuery" maxlength="40" autocomplete="off" placeholder="Search anime characters — Gojo, Naruto, Hinata…"></div>' +
          '<div class="acav-source-row" role="group" aria-label="Character search sources">' +
            '<button type="button" class="acav-source-btn is-active" data-acav-source="anilist" aria-pressed="true">AniList</button>' +
            '<button type="button" class="acav-source-btn" data-acav-source="kitsu" aria-pressed="false">Kitsu</button>' +
          '</div>' +
          '<div class="acav-grid" id="acavCharGrid" aria-live="polite"></div>' +
          '<div class="acav-more-row"><span class="acav-char-status" id="acavCharStatus"></span><button type="button" class="acav-mini-btn" id="acavCharMore" hidden>Load more</button></div>' +
        '</section>' +
        '<section class="acav-panel" data-acav-panel="waifu">' +
          '<div class="acav-panel-note">Pick a character from the site\'s Waifu List gallery.</div>' +
          '<div class="acav-grid acav-waifu-grid" id="acavWaifuGrid"></div>' +
        '</section>' +
        '<section class="acav-panel" data-acav-panel="signin">' +
          '<div class="acav-signin-card">' +
            '<div class="acav-provider-preview" id="acavProviderPreview"></div>' +
            '<div class="acav-signin-copy">' +
              '<b id="acavProviderTitle">Sign-in photo</b>' +
              '<span id="acavProviderText"></span>' +
              '<button type="button" class="acav-upload-btn acav-provider-btn" id="acavUseProvider">Use sign-in photo</button>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>' +
      '<div class="acav-status" id="acavStatus" role="status" aria-live="polite"></div>' +
      '<div class="acav-actions">' +
        '<button type="button" class="acav-btn acav-btn-ghost" id="acavCancel">Cancel</button>' +
        '<button type="button" class="acav-btn acav-btn-save" id="acavSave">Save Avatar</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(modal);
  ACAV.modal = modal;

  modal.addEventListener('click', function (e) {
    /* Keep document-level account-menu close handlers from firing through the modal. */
    e.stopPropagation();
    if (e.target === modal) { closeAccountAvatarModal(); return; }
    var tabBtn = e.target.closest && e.target.closest('[data-acav-tab]');
    if (tabBtn && !tabBtn.disabled) { acavSetTab(tabBtn.getAttribute('data-acav-tab')); return; }
    var srcBtn = e.target.closest && e.target.closest('[data-acav-source]');
    if (srcBtn) {
      ACAV.charSource = srcBtn.getAttribute('data-acav-source') || 'anilist';
      ACAV.charList = [];
      ACAV.charError = '';
      ACAV.charHasNext = false;
      acavSearchCharacters(true);
      return;
    }
    var charTile = e.target.closest && e.target.closest('[data-acav-tile]');
    if (charTile) {
      var ci = parseInt(charTile.getAttribute('data-acav-tile'), 10);
      var c = ACAV.charList[ci];
      if (!c) return;
      var curl = (c.image && (c.image.large || c.image.medium)) || '';
      if (!curl) { acavSetStatus('That character art could not be loaded — try another.', 'error'); return; }
      acavPickDraft('img:' + curl, 'anilist', String((c.name && c.name.full) || 'Anime character'));
      return;
    }
    var waifuBtn = e.target.closest && e.target.closest('[data-acav-waifu]');
    if (waifuBtn) {
      var wi = parseInt(waifuBtn.getAttribute('data-acav-waifu'), 10);
      var w = (typeof waifus !== 'undefined' && waifus[wi]) || null;
      if (!w || !w.img) return;
      acavPickDraft('img:' + w.img, 'waifu', String(w.name || 'Waifu character'));
      return;
    }
    if (e.target.closest && e.target.closest('#acavUseProvider')) {
      if (!googleAvatarValue()) { acavSetStatus('No sign-in photo is available — pick another source.', 'error'); return; }
      acavPickDraft('', 'signin', acavProviderLabel() + ' sign-in photo');
      return;
    }
    if (e.target.closest && e.target.closest('#acavUploadBtn')) {
      var fi = modal.querySelector('#acavFileInput');
      if (fi) fi.click();
      return;
    }
    if (e.target.closest && e.target.closest('#acavCharMore')) { acavSearchCharacters(false); return; }
    if (e.target.closest && e.target.closest('[data-acav-retry]')) { acavSearchCharacters(true); return; }
    if (e.target.closest && e.target.closest('#acavCloseBtn')) { closeAccountAvatarModal(); return; }
    if (e.target.closest && e.target.closest('#acavCancel')) { closeAccountAvatarModal(); return; }
    if (e.target.closest && e.target.closest('#acavSave')) { acavSaveSelection(); return; }
  });

  var fi = modal.querySelector('#acavFileInput');
  if (fi) fi.addEventListener('change', async function () {
    var file = fi.files && fi.files[0];
    fi.value = '';
    var umsg = modal.querySelector('#acavUploadMsg');
    if (!file) return;
    if (!/^image\//.test(file.type || '')) {
      if (umsg) { umsg.textContent = 'Please choose an image file.'; umsg.className = 'acav-inline-msg is-error'; }
      return;
    }
    if (umsg) { umsg.textContent = 'Preparing image…'; umsg.className = 'acav-inline-msg'; }
    try {
      var dataUrl = await resizeAvatarImage(file, 128);
      if (!dataUrl) throw new Error('Could not read that image');
      acavPickDraft('img:' + dataUrl, 'upload', 'Uploaded photo');
      if (umsg) { umsg.textContent = 'Image ready — tap Save Avatar to apply it.'; umsg.className = 'acav-inline-msg is-ok'; }
    } catch (err) {
      if (umsg) { umsg.textContent = 'Could not read that image. Try a JPG, PNG or WebP.'; umsg.className = 'acav-inline-msg is-error'; }
    }
  });

  var qEl = modal.querySelector('#acavCharQuery');
  if (qEl) qEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      acavSearchCharacters(true);
    }
  });
  acavRenderWaifuGrid();
  return modal;
}

function openAccountAvatarModal() {
  if (!AUTH_USER) { chatToast('Sign in first to change your avatar ✨'); return; }
  if (typeof chatToast === 'function') { try { if (document.getElementById('chatBox')) chatToast(''); } catch (e0) {} }
  var modal = ensureAccountAvatarModal();
  ACAV.returnFocus = document.activeElement;
  ACAV.charSeq++;
  ACAV.charBusy = false;
  ACAV.charError = '';
  ACAV.charList = [];
  ACAV.charHasNext = false;
  ACAV.charPage = 1;
  ACAV.charQuery = '';
  ACAV.charSource = 'anilist';
  ACAV.saving = false;
  var fi = modal.querySelector('#acavFileInput');
  if (fi) fi.value = '';
  var umsg = modal.querySelector('#acavUploadMsg');
  if (umsg) { umsg.textContent = ''; umsg.className = 'acav-inline-msg'; }
  acavSetStatus('');
  var saveBtn = modal.querySelector('#acavSave');
  if (saveBtn) saveBtn.disabled = false;
  acavRefreshProviderUI();
  acavResetDraft();
  acavRenderWaifuGrid();
  acavRenderCharGrid();
  acavSetTab('upload');
  modal.hidden = false;
  document.body.classList.add('acav-open');
  requestAnimationFrame(function () { modal.classList.add('is-open'); });
  setTimeout(function () {
    var b = modal.querySelector('#acavUploadBtn');
    if (b) { try { b.focus(); } catch (e) {} }
  }, 60);
}
function closeAccountAvatarModal() {
  if (!ACAV.modal || ACAV.modal.hidden) return;
  ACAV.modal.classList.remove('is-open');
  ACAV.modal.hidden = true;
  document.body.classList.remove('acav-open');
  ACAV.charSeq++;
  ACAV.charBusy = false;
  var focusEl = ACAV.returnFocus;
  ACAV.returnFocus = null;
  if (focusEl && focusEl.focus) { try { focusEl.focus(); } catch (e) {} }
}

function initAccountProfileUI() {
  if (window.__accountProfileUIWired) return;
  window.__accountProfileUIWired = true;
  var editBtn = document.getElementById('accountNameEditBtn');
  if (editBtn) editBtn.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    var ed = document.getElementById('accountNameEditor');
    if (ed && !ed.hidden) resetAccountNameEditor();
    else openAccountNameEditor();
  });
  var saveBtn = document.getElementById('accountNameSaveBtn');
  if (saveBtn) saveBtn.addEventListener('click', function (e) { e.preventDefault(); saveAccountNameFromEditor(); });
  var cancelBtn = document.getElementById('accountNameCancelBtn');
  if (cancelBtn) cancelBtn.addEventListener('click', function (e) { e.preventDefault(); resetAccountNameEditor(); });
  var nameInput = document.getElementById('accountNameInput');
  if (nameInput) nameInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); saveAccountNameFromEditor(); }
    else if (e.key === 'Escape') { e.preventDefault(); resetAccountNameEditor(); }
  });
  var addEmailBtn = document.getElementById('accountAddEmailBtn');
  if (addEmailBtn) addEmailBtn.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    var ed = document.getElementById('accountEmailEditor');
    if (ed && !ed.hidden) resetAccountEmailEditor();
    else openAccountEmailEditor();
  });
  var emailSaveBtn = document.getElementById('accountEmailSaveBtn');
  if (emailSaveBtn) emailSaveBtn.addEventListener('click', function (e) { e.preventDefault(); saveAccountEmailFromEditor(); });
  var emailCancelBtn = document.getElementById('accountEmailCancelBtn');
  if (emailCancelBtn) emailCancelBtn.addEventListener('click', function (e) { e.preventDefault(); resetAccountEmailEditor(); });
  var emailInput = document.getElementById('accountEmailInput');
  if (emailInput) emailInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); saveAccountEmailFromEditor(); }
    else if (e.key === 'Escape') { e.preventDefault(); resetAccountEmailEditor(); }
  });
  var changeBtn = document.getElementById('accountChangeAvatarBtn');
  if (changeBtn) changeBtn.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    openAccountAvatarModal();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' && e.key !== 'Esc') return;
    if (ACAV.modal && !ACAV.modal.hidden) { e.preventDefault(); closeAccountAvatarModal(); }
  });
}
function initGoogleAuth() {
  var btn = document.getElementById('accountBtn');
  var popBtn = document.getElementById('accountPopBtn');

  if (btn) btn.addEventListener('click', function(e) {
    e.preventDefault();
    if (AUTH_USER) toggleAccountPop();
    else openLoginPage('in');   // the full login page: Google, or email/phone + password
  });

  if (popBtn) popBtn.addEventListener('click', function(e) {
    e.preventDefault();
    toggleAccountPop(false);
    signOutOfGoogle();
  });
  // click anywhere else closes the account menu and the Google sign-in popover
  document.addEventListener('click', function(e) {
    var area = document.getElementById('accountArea');
    var path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    var inside = path.length
      ? path.indexOf(area) > -1
      : (!!area && e.target instanceof Element && area.contains(e.target));
    if (inside) return;
    // the login page's Google button opens the small Google popover in this same click
    if (e.target && e.target.closest && e.target.closest('#lgGoogleBtn')) return;
    var pop = document.getElementById('accountPop');
    if (pop && !pop.hidden) toggleAccountPop(false);
    gsiClosePop();
  });

  initAccountProfileUI();
  renderAccountUI();
  authReportRedirectError();

  var c = authClient();
  if (!c) return;

  c.auth.getSession().then(function(r) {
    setAuthUser(r && r.data ? r.data.session : null, { silent: true });
    authCleanUrl();
  }).catch(function() { authCleanUrl(); });

  c.auth.onAuthStateChange(function(evt, session) {
    setAuthUser(session, { silent: evt !== 'SIGNED_IN' });
  });
}

if (document.readyState === 'complete' || document.readyState === 'interactive') {
  initGoogleAuth();
} else {
  document.addEventListener('DOMContentLoaded', initGoogleAuth);
}

/* ══════════════════════════════════════════════════════════════════════
   🔐 SIGN-IN, STEP 2 — Google's own button.
   Why: with the redirect flow the Google popup says "…supabase.co".
   Using Google Identity Services + signInWithIdToken makes it say
   "…fardinsenpai.github.io" instead. Purely additive: if Google's
   library is missing, slow, or unhappy, we fall straight back to the
   redirect sign-in that already worked. Nothing can dead-end.
   ══════════════════════════════════════════════════════════════════════ */
var GOOGLE_CLIENT_ID = '578802172526-jhu9lq7f3i6r24s1ruu91a3himfpmg7t.apps.googleusercontent.com';
var gsiRawNonce = '';

function gsiAvailable() {
  return !!(window.google && window.google.accounts && window.google.accounts.id);
}

function gsiPop() { return document.getElementById('googlePop'); }

function gsiClosePop() {
  var pop = gsiPop();
  if (pop && !pop.hidden) {
    pop.hidden = true;
    var btn = document.getElementById('accountBtn');
    if (btn && !AUTH_USER) btn.setAttribute('aria-expanded', 'false');
  }
}

// A nonce for replay protection: Google gets the SHA-256 hash, Supabase gets the raw value.
function gsiNonces() {
  var bytes = crypto.getRandomValues(new Uint8Array(32)), raw = '';
  for (var i = 0; i < bytes.length; i++) raw += String.fromCharCode(bytes[i]);
  raw = btoa(raw);
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)).then(function(buf) {
    var arr = new Uint8Array(buf), hex = '';
    for (var j = 0; j < arr.length; j++) hex += ('0' + arr[j].toString(16)).slice(-2);
    return { raw: raw, hashed: hex };
  });
}

function gsiRender() {
  var slot = document.getElementById('gsiSlot');
  var note = document.getElementById('gsiNote');
  if (!slot || !gsiAvailable()) return;
  slot.innerHTML = '';
  gsiNonces().then(function(n) {
    gsiRawNonce = n.raw;
    try {
      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: gsiOnCredential,
        nonce: n.hashed,
        ux_mode: 'popup',
        auto_select: false
      });
      google.accounts.id.renderButton(slot, {
        type: 'standard',
        shape: 'pill',
        theme: 'filled_black',
        text: 'signin_with',
        size: 'large',
        logo_alignment: 'left',
        width: 252
      });
      if (note) note.textContent = 'A small Google window opens — you come straight back here.';
    } catch (e) {
      if (note) note.textContent = "Google's button wouldn't load — use basic sign-in below.";
    }
  }).catch(function() {
    if (note) note.textContent = "Google's button wouldn't load — use basic sign-in below.";
  });
}

async function gsiOnCredential(response) {
  var note = document.getElementById('gsiNote');
  var c = authClient();
  if (!c || !response || !response.credential) {
    if (note) note.textContent = 'Sign-in is unavailable — use basic sign-in below.';
    return;
  }
  if (note) note.textContent = 'Signing you in…';
  try {
    var res = await c.auth.signInWithIdToken({
      provider: 'google',
      token: response.credential,
      nonce: gsiRawNonce
    });
    if (res && res.error) {
      if (note) note.textContent = 'Google sign-in failed — use basic sign-in below.';
      authNotify('Sign-in failed 😢');
      return;
    }
    gsiRawNonce = '';
    gsiClosePop();   // the existing onAuthStateChange listener finishes the job
    authReloadAfterChange();   // then refresh the whole page with the new session
  } catch (e) {
    if (note) note.textContent = 'Google sign-in failed — use basic sign-in below.';
  }
}

function gsiBasicSignIn() {
  gsiClosePop();
  signInWithGoogle();   // the original redirect flow, untouched
}

// Google's popover has to live at the top level of the page. Inside the fixed header it is
// trapped in the header's stacking context (z-index 10000), so the login page (z-index
// 10040) always painted over it — the Google button was there but invisible behind the new
// login popup. Moved straight to <body> it keeps `position: fixed`, so it looks the same.
function placeGsiPop() {
  var pop = gsiPop();
  if (!pop) return;
  if (pop.parentNode !== document.body) document.body.appendChild(pop);
  pop.style.top = '';
  pop.style.left = 'auto';
  pop.style.right = '';
  var lg = document.getElementById('loginPage');
  if (lg && !lg.hidden) {
    // opened from the login page: centre it so it clearly belongs to that card
    var w = pop.offsetWidth || 332;
    pop.style.top = '70px';
    pop.style.left = Math.max(12, Math.round((window.innerWidth - w) / 2)) + 'px';
    pop.style.right = 'auto';
  }
}

// Called from the topbar button while signed out.
function startGoogleSignIn() {
  var pop = gsiPop();
  if (!pop) { signInWithGoogle(); return; }   // no markup? behave exactly as before
  if (!pop.hidden) { gsiClosePop(); return; } // clicking Sign in again closes it
  pop.hidden = false;
  placeGsiPop();                              // out of the header: above the login page too
  var aBtn = document.getElementById('accountBtn');
  if (aBtn) aBtn.setAttribute('aria-expanded', 'true');
  if (gsiAvailable()) { gsiRender(); return; }

  var note = document.getElementById('gsiNote');
  if (note) note.textContent = 'Loading Google…';
  var tries = 0;
  var t = setInterval(function() {
    if (gsiAvailable()) {
      clearInterval(t);
      gsiRender();
    } else if (++tries > 12) {
      clearInterval(t);
      if (note) note.textContent = "Google's button didn't load — use basic sign-in below.";
    }
  }, 250);
}

(function gsiWire() {
  function wire() {
    var basic = document.getElementById('gsiBasicBtn');
    if (basic) basic.addEventListener('click', function(e) {
      e.preventDefault();
      gsiBasicSignIn();
    });
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') gsiClosePop();
    });
    // a tap outside closes it (the pop lives on <body> now, so nothing else does this)
    document.addEventListener('pointerdown', function(e) {
      var pop = gsiPop();
      if (!pop || pop.hidden) return;
      var t = e.target;
      if (pop === t || (t && pop.contains(t))) return;
      if (t && t.closest && (t.closest('#accountBtn') || t.closest('#lgGoogleBtn'))) return;
      gsiClosePop();
    }, true);
    window.addEventListener('resize', function() {
      var pop = gsiPop();
      if (pop && !pop.hidden) placeGsiPop();
    });
  }
  if (document.readyState === 'complete' || document.readyState === 'interactive') wire();
  else document.addEventListener('DOMContentLoaded', wire);
})();

/* ══════════════════════════════════════════════════════════════════════
   🎴 "CHOOSE YOUR AVATAR" — the welcome popup that opens right after a
   visitor signs in with Google. It uses the exact same machinery as the
   chat's ⚙️ picker: the same 9 presets, the same live AniList gallery and
   the same "use my Google photo" option — so whatever they pick here shows
   up in the chat instantly, and they can still change it later from ⚙️.
   Purely additive: nothing here runs unless a popup opens.
   ══════════════════════════════════════════════════════════════════════ */

function openAvatarWelcome() {
  var ov = document.getElementById('avatarWelcome');
  if (!ov) return;

  // one-time only, like the tour guide — mark it as shown straight away
  try { localStorage.setItem('fardin_avatar_welcome_done', '1'); } catch (e) {}

  CS_SIDE = 'user';   // this popup always edits the VISITOR's own avatar

  var sub = document.getElementById('avwSub');
  if (sub && AUTH_USER) {
    sub.innerHTML = 'Signed in as <b>' + authEsc(AUTH_USER.first || AUTH_USER.name || 'you') +
      '</b> — pick how you want to look in the chat. You can change it any time from the ⚙️ button in the chat.';
  }
  var gBtn = document.getElementById('awGoogleBtn');
  if (gBtn) gBtn.hidden = !googleAvatarValue();   // only offer it when they have a Google photo

  fillWelcomeStrip();
  updateWelcomePreview();
  ov.hidden = false;

  renderCharGrids();
  if (!CHAR_STATE.list.length && !CHAR_STATE.busy && !CHAR_STATE.error) loadCharacters(true);
}

function closeAvatarWelcome() {
  var ov = document.getElementById('avatarWelcome');
  if (ov) ov.hidden = true;
}

function fillWelcomeStrip() {
  var strip = document.getElementById('awStrip');
  if (!strip) return;
  strip.innerHTML = AVATAR_STRIP_ORDER.map(function(id) {
    var p = AVATAR_PRESETS[id];
    return '<button class="av-item" data-av="preset:' + id + '" onclick="chooseWelcomeAvatar(\'preset:' + id + '\')" title="' + p.label + '">' +
      '<span class="av-thumb" style="background:' + p.bg + ';border-color:' + p.border + ';box-shadow:' + p.glow + ';">' + p.svg + '</span>' +
      '<span class="av-name">' + p.label + '</span>' +
    '</button>';
  }).join('');
  refreshWelcomeSelection();
}

function refreshWelcomeSelection() {
  var strip = document.getElementById('awStrip');
  if (!strip) return;
  var cur = avatarValue('user');
  strip.querySelectorAll('.av-item').forEach(function(b) {
    b.classList.toggle('sel', b.getAttribute('data-av') === cur);
  });
}

function updateWelcomePreview() {
  var prev = document.getElementById('awPreview');
  if (!prev) return;
  var spec = avatarSpec('user');
  if (spec.kind === 'img') {
    prev.style.background = 'rgba(255,255,255,0.08)';
    prev.style.borderColor = 'rgba(255,255,255,0.35)';
    prev.style.boxShadow = 'none';
    prev.innerHTML = '';
    var im = document.createElement('img');
    im.alt = '';
    im.onerror = function() { paintAvatarFallback(prev, 'user'); };
    im.src = spec.src;
    prev.appendChild(im);
  } else {
    var p = AVATAR_PRESETS[spec.id];
    prev.style.background = p.bg;
    prev.style.borderColor = p.border;
    prev.style.boxShadow = p.glow;
    prev.innerHTML = p.svg;
  }
  var nameEl = document.getElementById('awPreviewName');
  if (nameEl) {
    var curVal = avatarValue('user');
    var suffix = MY_AVATAR.user
      ? '  ·  yours ✨'
      : (curVal && curVal === googleAvatarValue() ? '  ·  from Google' : '  ·  site default');
    nameEl.textContent = avatarValueLabel(curVal) + suffix;
  }
}

function scrollWelcomeStrip(dir) {
  pageAvatarStrip(document.getElementById('awStrip'), dir);
}

// Reuses the chat sheet's chooser, then refreshes this popup's own highlight.
function chooseWelcomeAvatar(value) {
  chooseMyAvatar(value);          // validates · saves · repaints the chat · toasts
  refreshWelcomeSelection();
  updateWelcomePreview();
}

function useGooglePhotoForAvatar() {
  if (!googleAvatarValue()) { chatToast('Sign in with Google to use its photo 😊'); return; }
  saveMyAvatar('user', '');        // '' = fall straight back to the Google photo
  repaintAllAvatars();
  refreshWelcomeSelection();
  updateWelcomePreview();
  renderCharGrids();
  try { renderAccountUI(); } catch (e) {}   // keep the topbar chip + card in step
  chatToast('Your Google photo is now your avatar ✨');
}

function pickWelcomeImage() {
  var input = document.getElementById('awFile');
  if (input) input.click();
}

async function welcomeAvatarFile(input) {
  await onMyAvatarFile(input);     // same upload + resize path as the chat sheet
  refreshWelcomeSelection();
  updateWelcomePreview();
}

(function avatarWelcomeWire() {
  function wire() {
    var ov = document.getElementById('avatarWelcome');
    if (!ov) return;

    var x = document.getElementById('avwClose');
    if (x) x.addEventListener('click', closeAvatarWelcome);

    // clicking the dark backdrop (not the card) closes it
    ov.addEventListener('click', function(e) { if (e.target === ov) closeAvatarWelcome(); });

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && !ov.hidden) closeAvatarWelcome();
    });

    // a character tapped in this popup also came from renderCharGrids()/pickCharacter(),
    // which only refreshes the chat sheet — so refresh our strip + preview too
    var grid = document.getElementById('awCharGrid');
    if (grid) grid.addEventListener('click', function() {
      window.setTimeout(function() { refreshWelcomeSelection(); updateWelcomePreview(); }, 0);
    });
  }
  if (document.readyState === 'complete' || document.readyState === 'interactive') wire();
  else document.addEventListener('DOMContentLoaded', wire);
})();

/* ══════════════════════════════════════════════════════════════════════
   🔐 LOGIN PAGE — email/phone + password, or Google.
   • Create account: First name, Surname, Email (or phone), Password.
   • A phone number works as the login name too: it is stored internally as
     8801712345678@phone.fardinanimehub.com, so it behaves exactly like an email
     address + password. No SMS is ever sent (that would need a paid provider).
   • Nothing is verified, so there is nothing to wait for — create it and
     you are straight in. The account lives in Supabase → Authentication → Users.
   • Purely additive: Google sign-in and every existing feature are untouched.
   ══════════════════════════════════════════════════════════════════════ */

var LG_MODE = 'in';   // 'in' = log in · 'up' = create account

// 01712 345678 · +880 1712-345678 and 8801712345678 must all be the same person
function loginPhoneDigits(raw) {
  var d = String(raw || '').replace(/[^0-9]/g, '');
  if (d.length === 11 && d.charAt(0) === '0') return '880' + d.slice(1);   // 01… (Bangladesh)
  if (d.length === 14 && d.indexOf('8800') === 0) return '880' + d.slice(4);
  return d;
}

// an email stays as it is; a phone number becomes <digits>@phone.fardinanimehub.com
function loginIdToEmail(ident) {
  var s = String(ident || '').trim();
  if (!s) return '';
  if (s.indexOf('@') > -1) return s.toLowerCase();
  var d = loginPhoneDigits(s);
  return d.length >= 8 ? d + PHONE_SUFFIX : '';
}

function loginIsPhone(ident) {
  var s = String(ident || '').trim();
  return s.indexOf('@') === -1 && loginPhoneDigits(s).length >= 8;
}

// Turn Supabase's technical errors into something a visitor can act on
function loginErrText(msg) {
  var m = String(msg || '').toLowerCase();
  if (m.indexOf('invalid login credentials') > -1) return 'Wrong email/phone or password. Please try again.';
  if (m.indexOf('already registered') > -1) return 'That email or phone already has an account - switch to "Log in".';
  if (m.indexOf('at least 6') > -1 || m.indexOf('password should be') > -1) return 'Password must be at least 6 characters.';
  if (m.indexOf('email not confirmed') > -1) return 'This account still needs its email confirmed. In Supabase, turn OFF "Confirm email" so people can log in instantly.';
  if (m.indexOf('signups not allowed') > -1 || m.indexOf('signup is disabled') > -1 || m.indexOf('disabled') > -1) return 'New sign-ups are switched off in Supabase (Authentication > Sign In / Providers > Email > Enable email signups).';
  if (m.indexOf('email rate limit') > -1) return 'Supabase\'s email limit was reached (confirmation emails are switched on). Please try again in a few minutes.';
  if (m.indexOf('rate limit') > -1 || m.indexOf('too many') > -1 || m.indexOf('for security purposes') > -1) return 'Too many attempts just now - wait a minute and try again.';
  if (m.indexOf('unable to validate email') > -1 || m.indexOf('invalid email') > -1) return 'That email address looks invalid.';
  if (m.indexOf('weak') > -1) return 'That password is too easy - mix letters and numbers.';
  return msg ? String(msg) : 'Something went wrong. Please try again.';
}

function lgSetMsg(text, kind) {
  var el = document.getElementById('lgMsg');
  if (!el) return;
  el.hidden = !text;
  el.textContent = text || '';
  el.className = 'lg-msg' + (kind ? ' ' + kind : '');
  // a failed attempt re-arms the human check - the button stays locked until
  // the person ticks the box again
  if (kind === 'bad' && window.otpAuth && window.otpAuth.rearmCaptcha) {
    try { window.otpAuth.rearmCaptcha(); } catch (e) {}
  }
}

function lgBusy(on) {
  var b = document.getElementById('lgSubmit');
  if (!b) return;
  b.disabled = !!on;
  if (on) { b.textContent = 'Working...'; return; }
  // the code sign-in owns the button label when it is in charge
  if (window.otpAuth && window.otpAuth.paintPasswordVisibility) {
    window.otpAuth.paintPasswordVisibility();
    return;
  }
  b.textContent = LG_MODE === 'up' ? 'Create account' : 'Log in';
}

// never leave a typed password sitting in the box once the person is in (or out)
function lgWipePasswords() {
  var a = document.getElementById('lgPass');
  if (a) a.value = '';
  var b = document.getElementById('lgPass2');
  if (b) b.value = '';
}

function setLoginMode(mode) {
  LG_MODE = mode === 'up' ? 'up' : 'in';
  var up = LG_MODE === 'up';
  var row = document.getElementById('lgNameRow');
  if (row) row.hidden = !up;
  var t = document.getElementById('lgTitle');
  if (t) t.textContent = up ? 'Create your account' : 'Log in';
  var s = document.getElementById('lgSub');
  if (s) {
    var emailOn = !(window.otpAuth && window.otpAuth.emailEnabled === false);
    s.textContent = up
      ? (emailOn
        ? 'Your first name and your email. We mail you a 6-digit code to confirm the address.'
        : 'Your first name and a phone number. A password protects the account.')
      : (emailOn
        ? 'Use your email or phone number with your password — or ask for a 6-digit code instead.'
        : 'Phone number with a password — or use Google or GitHub, they confirm your address.');
  }
  var tabIn = document.getElementById('lgTabIn'), tabUp = document.getElementById('lgTabUp');
  if (tabIn) tabIn.classList.toggle('on', !up);
  if (tabUp) tabUp.classList.toggle('on', up);
  var pass = document.getElementById('lgPass');
  if (pass) pass.setAttribute('autocomplete', up ? 'new-password' : 'current-password');
  var f2 = document.getElementById('lgPass2Field');
  if (f2) f2.hidden = !up;                 // the "confirm password" box only exists when creating
  if (!up) {
    var p2 = document.getElementById('lgPass2');
    if (p2) p2.value = '';
  }
  // the email path uses a code instead of a password - reset that screen too
  if (window.otpAuth) {
    if (window.otpAuth.showEmailStep) window.otpAuth.showEmailStep();
    if (window.otpAuth.paintPasswordVisibility) window.otpAuth.paintPasswordVisibility();
  }
  lgSetMsg('');
  lgBusy(false);
}

function openLoginPage(mode) {
  var ov = document.getElementById('loginPage');
  if (!ov) return;
  setLoginMode(mode);
  ov.hidden = false;
  var up = LG_MODE === 'up';
  window.setTimeout(function() {
    var f = document.getElementById(up ? 'lgFirst' : 'lgIdent');
    if (f) { try { f.focus(); } catch (e) {} }
  }, 80);
}

function closeLoginPage() {
  var ov = document.getElementById('loginPage');
  if (ov && !ov.hidden) ov.hidden = true;
  if (String(location.hash || '').toLowerCase().indexOf('login') > -1) {
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
}

async function lgDoSubmit(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  var c = authClient();
  if (!c) { lgSetMsg('Sign-in is not available right now — check your connection.', 'bad'); return; }

  var up = LG_MODE === 'up';
  var first = String((document.getElementById('lgFirst') || {}).value || '').trim();
  var last = String((document.getElementById('lgLast') || {}).value || '').trim();
  var ident = String((document.getElementById('lgIdent') || {}).value || '').trim();
  var pass = String((document.getElementById('lgPass') || {}).value || '');
  var pass2 = String((document.getElementById('lgPass2') || {}).value || '');
  first = first.toUpperCase();                     // names are always kept in capital letters
  last = last.toUpperCase();

  if (up && !first) { lgSetMsg('Please write your first name.', 'bad'); return; }
  if (!ident) { lgSetMsg('Please write your email or your phone number.', 'bad'); return; }
  var email = loginIdToEmail(ident);
  if (!email) { lgSetMsg('That does not look like an email or a phone number.', 'bad'); return; }
  // EMAIL = a 6-digit code mailed by our own Edge Function (Resend + Turnstile).
  // PHONE keeps the old password flow, but a phone login is never "verified".
  if (window.otpAuth && window.otpAuth.intercept && !loginIsPhone(ident)) {
    var handled = await window.otpAuth.intercept({
      email: email, ident: ident, up: up, first: first, last: last,
      phone: false, setMsg: lgSetMsg, busy: lgBusy
    });
    if (handled) return;
  }
  if (!pass) { lgSetMsg('Please write a password.', 'bad'); return; }
  if (up && pass.length < 6) { lgSetMsg('Password must be at least 6 characters.', 'bad'); return; }
  if (up && pass2 !== pass) {
    lgSetMsg('The two passwords do not match — please type the same password twice.', 'bad');
    var p2f = document.getElementById('lgPass2');
    if (p2f) { try { p2f.focus(); } catch (e) {} }
    return;
  }

  lgBusy(true);
  lgSetMsg('');
  var signedInNow = false;
  try {
    if (up) {
      var meta = { first_name: first, last_name: last, full_name: (first + ' ' + last).trim() };
      // keep the number as the person wrote it (just tidied) so their card shows something
      // familiar; the internal login id always uses the normalised digits
      if (loginIsPhone(ident)) meta.phone = String(ident).replace(/[\s\-().]/g, '');
      var res = await c.auth.signUp({ email: email, password: pass, options: { data: meta } });
      if (res && res.error) { lgSetMsg(loginErrText(res.error.message), 'bad'); lgBusy(false); return; }
      signedInNow = !!(res && res.data && res.data.session);
      if (!signedInNow) {
        // only happens if "Confirm email" is still ON in Supabase
        lgSetMsg('Account created - now log in with the same email/phone and password.', 'good');
        setLoginMode('in');
        var idf = document.getElementById('lgIdent');
        if (idf) idf.value = ident;
      }
      // signed in: setAuthUser() closes this page and the avatar popup takes over
    } else {
      var r2 = await c.auth.signInWithPassword({ email: email, password: pass });
      if (r2 && r2.error) { lgSetMsg(loginErrText(r2.error.message), 'bad'); lgBusy(false); return; }
      signedInNow = true;
    }
  } catch (e) {
    lgSetMsg('Something went wrong. Check your internet and try again.', 'bad');
    lgBusy(false);
    return;
  }
  lgBusy(false);
  if (signedInNow) authReloadAfterChange();
}

/* ---- Test bypass PIN (item 11) ----
   Triple-tap the "Log in" text on the Sign-In page to open the PIN modal.
   PIN 112233 signs in the FARDIN TEST account
   (mobile 01540671213 / password Fardin123). */
async function signInLocalTestAccount() {
  var c = authClient();
  if (!c) throw new Error('Supabase is not available right now.');
  var email = loginIdToEmail('01540671213');
  var res = await c.auth.signInWithPassword({ email: email, password: 'Fardin123' });
  if (res && res.error) {
    /* Local test account may not exist yet: create it once. */
    var created = await c.auth.signUp({
      email: email, password: 'Fardin123',
      options: { data: { name: 'FARDIN TEST', full_name: 'FARDIN TEST', first_name: 'FARDIN TEST', phone: '01540671213' } }
    });
    if (created && created.error) throw new Error(loginErrText(created.error.message));
    if (!(created && created.data && created.data.session)) {
      var retry = await c.auth.signInWithPassword({ email: email, password: 'Fardin123' });
      if (retry && retry.error) throw new Error(loginErrText(retry.error.message));
    }
  }
  try {
    await c.auth.updateUser({ data: { name: 'FARDIN TEST', full_name: 'FARDIN TEST', first_name: 'FARDIN TEST', last_name: '', phone: '01540671213' } });
  } catch (e) {}
  return true;
}
/* the test-account PIN box exists only on this computer (localhost / LAN).
   It must never open on the public site. */
function isLocalTestHost() {
  var h = String(location.hostname || '').toLowerCase();
  return location.protocol === 'file:' || h === 'localhost' || h === '127.0.0.1' ||
    h === '[::1]' || h === '::1' || h === '0.0.0.0' || /^192\.168\.|^10\./.test(h);
}
function openLocalTestPin() {
  if (!isLocalTestHost()) return;
  var old = document.getElementById('lgTestPin');
  if (old && old.parentNode) old.parentNode.removeChild(old);
  var m = document.createElement('div');
  m.id = 'lgTestPin';
  m.className = 'lg-pin-overlay';
  m.innerHTML =
    '<div class="lg-pin-card" role="dialog" aria-modal="true" aria-label="Developer test PIN">' +
      '<div class="lg-pin-title">TEST ACCESS</div>' +
      '<p class="lg-pin-sub">Enter the 6-digit test PIN.</p>' +
      '<input class="lg-pin-input" id="lgTestPinInput" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="******" aria-label="Test PIN">' +
      '<div class="lg-pin-msg" id="lgTestPinMsg" aria-live="polite"></div>' +
      '<div class="lg-pin-actions">' +
        '<button type="button" class="lg-pin-go" id="lgTestPinGo">Unlock</button>' +
        '<button type="button" class="lg-pin-cancel" id="lgTestPinCancel">Cancel</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(m);
  var inp = m.querySelector('#lgTestPinInput');
  var msg = m.querySelector('#lgTestPinMsg');
  if (window.FardinPinPad) {
    try {
      window.FardinPinPad.enhance([inp], { mount: m.querySelector('.lg-pin-card'), before: msg });
    } catch (e) {}
  }
  var go = m.querySelector('#lgTestPinGo');
  function close() { if (m.parentNode) m.parentNode.removeChild(m); }
  async function submit() {
    var pin = String(inp.value || '').replace(/\s+/g, '');
    var liveLoginPin = window.FardinPins ? window.FardinPins.get('login_pin', '112233') : '112233';
    if (pin !== liveLoginPin) {
      msg.textContent = 'Incorrect PIN.';
      msg.className = 'lg-pin-msg is-bad';
      inp.value = ''; inp.focus();
      return;
    }
    go.disabled = true;
    msg.textContent = 'Signing in as FARDIN TEST\u2026';
    msg.className = 'lg-pin-msg';
    try {
      await signInLocalTestAccount();
      close();
      authReloadAfterChange();
    } catch (e) {
      go.disabled = false;
      msg.textContent = (e && e.message) || 'Test sign-in failed.';
      msg.className = 'lg-pin-msg is-bad';
    }
  }
  go.onclick = submit;
  m.querySelector('#lgTestPinCancel').onclick = close;
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); submit(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  });
  m.addEventListener('click', function (e) { if (e.target === m) close(); });
  setTimeout(function () { try { inp.focus(); } catch (e) {} }, 40);
}

(function loginPageWire() {
  function wire() {
    var ov = document.getElementById('loginPage');
    if (!ov) return;

    var form = document.getElementById('lgForm');
    if (form) form.addEventListener('submit', lgDoSubmit);

    /* triple-tap the login text -> test PIN modal */
    (function () {
      var taps = 0, timer = null;
      function bindTap(el) {
        if (!el) return;
        el.addEventListener('click', function () {
          if (!isLocalTestHost()) return;
          taps++;
          if (timer) clearTimeout(timer);
          timer = setTimeout(function () { taps = 0; }, 1100);
          if (taps >= 3) {
            taps = 0;
            if (timer) clearTimeout(timer);
            openLocalTestPin();
          }
        });
      }
      bindTap(document.getElementById('lgTitle'));
      bindTap(ov.querySelector('.lg-brand'));
      bindTap(document.getElementById('lgTabIn'));
    })();

    var x = document.getElementById('lgClose');
    if (x) x.addEventListener('click', closeLoginPage);
    ov.addEventListener('click', function(e) { if (e.target === ov) closeLoginPage(); });

    var tIn = document.getElementById('lgTabIn');
    if (tIn) tIn.addEventListener('click', function() { setLoginMode('in'); });
    var tUp = document.getElementById('lgTabUp');
    if (tUp) tUp.addEventListener('click', function() { setLoginMode('up'); });

    var eye = document.getElementById('lgEye');
    if (eye) eye.addEventListener('click', function() {
      var p = document.getElementById('lgPass');
      if (!p) return;
      var show = p.type === 'password';
      p.type = show ? 'text' : 'password';
      eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });

    var g = document.getElementById('lgGoogleBtn');
    if (g) g.addEventListener('click', function(e) {
      e.preventDefault();
      startGoogleSignIn();   // the small Google popover, raised above this page
    });

    var gh = document.getElementById('lgGithubBtn');
    if (gh) gh.addEventListener('click', function(e) {
      e.preventDefault();
      signInWithGitHub();    // straight redirect to github.com and back
    });

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && !ov.hidden) closeLoginPage();
    });

    // /#login opens it straight away, so the page can be linked to
    if (String(location.hash || '').toLowerCase().indexOf('login') > -1) {
      window.setTimeout(function() { openLoginPage('in'); }, 300);
    }
  }
  if (document.readyState === 'complete' || document.readyState === 'interactive') wire();
  else document.addEventListener('DOMContentLoaded', wire);
})();

// ── mobile: keep the chat glued to the visible area ─────────────────────
// When the phone keyboard opens, the layout viewport does not shrink on
// every browser, so the input row - and the send button with it - could end
// up under the keyboard. visualViewport knows the real visible box.
(function keepChatInView() {
  function bind() {
    var box = document.getElementById('chatBox');
    if (!box) return;
    var vv = window.visualViewport;
    if (!vv) return;
    function sync() {
      var mobile = window.innerWidth <= 768;
      var hidden = window.innerHeight - vv.height;   // the keyboard height
      var open = box.classList.contains('open');
      if (mobile && open && hidden > 180) {
        box.style.height = Math.round(vv.height) + 'px';
        box.style.top = Math.round(vv.offsetTop) + 'px';
        box.style.bottom = 'auto';
      } else {
        box.style.height = '';
        box.style.top = '';
        box.style.bottom = '';
      }
    }
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    window.addEventListener('orientationchange', function () { setTimeout(sync, 300); });
  }
  if (document.readyState === 'complete' || document.readyState === 'interactive') bind();
  else document.addEventListener('DOMContentLoaded', bind);
})();

// ═══════════════════════════════════════════════════════════════════════
// TITLE THEME — "MANGA INK"
// Picked from the title-style preview: Yuji Syuku brush, white→pink
// gradient, pink ink outline. Injected as a runtime stylesheet so
// ../CSS/style.css stays exactly as it is.
// ═══════════════════════════════════════════════════════════════════════
var TITLE_THEME = {
  name: 'manga-ink',
  title: {
    font: "'Yuji Syuku', cursive",
    weight: '400',
    tracking: '1px',
    grad: 'linear-gradient(100deg, #ffffff, #ffd7ea 55%, #ff8fbe)',
    stroke: '1px rgba(255,60,140,.55)',
    sliceTop: 'hue-rotate(350deg)',      // the glitch slice stays a print mis-registration
    sliceBottom: 'hue-rotate(15deg)',
    bar: 'linear-gradient(90deg, transparent, #ff8fbe, #ffffff, transparent)',
    barGlow: '0 0 12px rgba(255,143,190,0.55)'
  },
  sub: {
    font: "'Yuji Syuku', cursive",
    color: '#ff8fbe',
    glow: '0 0 20px rgba(255,143,190,.45)',
    underline: 'linear-gradient(90deg, #ff8fbe, #ffd7ea, transparent)'
  },
  footer: {
    font: "'Yuji Syuku', cursive",
    grad: 'linear-gradient(100deg, #ffffff 0%, #ffd7ea 25%, #ff8fbe 50%, #ffd7ea 75%, #ffffff 100%)',
    stroke: '1px rgba(255,60,140,.5)',
    glow: '0 0 18px rgba(255,143,190,.3)',
    halo: 'radial-gradient(circle, rgba(255,143,190,.20), transparent 70%)',
    line: 'linear-gradient(90deg, transparent, #ff8fbe, #ffffff, #ff8fbe, transparent)',
    lineGlow: '0 0 14px rgba(255,143,190,.55)',
    soft: '#ffd7ea',
    softGlow: '0 0 16px rgba(255,143,190,.3)',
    sign: 'rgba(255,215,234,.72)'
  }
};

(function applyTitleTheme() {
  if (!TITLE_THEME) return;
  var t = TITLE_THEME;
  var css = [
    '.header h1 {',
    '  font-family: ' + t.title.font + ' !important;',
    '  font-weight: ' + t.title.weight + ' !important;',
    '  letter-spacing: ' + t.title.tracking + ' !important;',
    '  background: ' + t.title.grad + ' !important;',
    '  -webkit-background-clip: text !important;',
    '  -webkit-text-fill-color: transparent !important;',
    '  background-clip: text !important;',
    '  -webkit-text-stroke: ' + t.title.stroke + ';',
    '}',
    '.header h1::before {',
    '  background: ' + t.title.grad + ' !important;',
    '  -webkit-background-clip: text !important;',
    '  -webkit-text-fill-color: transparent !important;',
    '  background-clip: text !important;',
    '  filter: ' + t.title.sliceTop + ';',
    '}',
    '.header h1::after {',
    '  background: ' + t.title.bar + ' !important;',
    '  box-shadow: ' + t.title.barGlow + ';',
    '}',
    '.hot-takes-heading {',
    '  font-family: ' + t.sub.font + ' !important;',
    '  color: ' + t.sub.color + ' !important;',
    '  text-shadow: ' + t.sub.glow + ' !important;',
    '}',
    '.hot-takes-heading::after {',
    '  background: ' + t.sub.underline + ' !important;',
    '}',
    '.topfive-heading {',
    '  font-family: ' + t.sub.font + ' !important;',
    '  color: ' + t.sub.color + ' !important;',
    '  text-shadow: ' + t.sub.glow + ' !important;',
    '}',
    '/* the end-of-journey footer, same brush-and-ink language */',
    '.anime-footer h2 {',
    '  font-family: ' + t.footer.font + ' !important;',
    '  font-weight: 400 !important;',
    '  letter-spacing: 1px !important;',
    '  background: ' + t.footer.grad + ' !important;',
    '  background-size: 220% auto !important;',
    '  -webkit-background-clip: text !important;',
    '  -webkit-text-fill-color: transparent !important;',
    '  background-clip: text !important;',
    '  -webkit-text-stroke: ' + t.footer.stroke + ' !important;',
    '  text-shadow: ' + t.footer.glow + ' !important;',
    '  animation: footerShimmer 5s ease-in-out infinite !important;',
    '}',
    '.footer-glow {',
    '  background: ' + t.footer.halo + ' !important;',
    '}',
    '.footer-line {',
    '  background: ' + t.footer.line + ' !important;',
    '  box-shadow: ' + t.footer.lineGlow + ' !important;',
    '}',
    '.anime-footer p {',
    '  font-family: ' + t.footer.font + ' !important;',
    '  font-size: 17px !important;',
    '  color: ' + t.footer.soft + ' !important;',
    '  letter-spacing: .4px !important;',
    '  text-shadow: ' + t.footer.softGlow + ' !important;',
    '}',
    '.anime-footer span {',
    '  font-family: ' + t.footer.font + ' !important;',
    '  font-size: 14px !important;',
    '  color: ' + t.footer.sign + ' !important;',
    '  letter-spacing: 1px !important;',
    '}',
    '.last-updated {',
    "  font-family: 'Rajdhani', monospace !important;",
    '  color: #ff8fbe !important;',
    '  background: rgba(255,143,190,.07) !important;',
    '  border: 1px solid rgba(255,143,190,.34) !important;',
    '  box-shadow: 0 0 18px rgba(255,143,190,.18) !important;',
    '}',
    '.last-updated span {',
    '  color: #ffffff !important;',
    '}'
  ].join('\n');

  var old = document.getElementById('titleThemeStyle');
  if (old && old.parentNode) old.parentNode.removeChild(old);
  var st = document.createElement('style');
  st.id = 'titleThemeStyle';
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
})();

/* tier list nav item: close the mobile drawer, then open the maker */
(function () {
  var btn = document.getElementById('tierNavBtn');
  if (!btn) return;
  btn.addEventListener('click', function (e) {
    e.preventDefault();
    if (typeof closeMenu === 'function') closeMenu();
    if (typeof closeFloatingOverlays === 'function') closeFloatingOverlays();
    try { history.pushState(null, '', 'tier-list'); } catch (err) {}
    if (window.TierList && typeof window.TierList.open === 'function') window.TierList.open();
  });
})();

/* =========================================
   COPY ALL CARD (serial. Title . [season; episodes])
========================================= */
(function () {
  var btn = document.getElementById('copyAllCardsBtn');
  if (!btn) return;
  var txt = btn.querySelector('.copy-all-txt');
  var status = document.getElementById('copyAllStatus');
  var original = txt ? txt.textContent : 'Copy All Cards';
  var resetTimer = null;

  function cleanPart(el) {
    if (!el) return '';
    var s = String(el.textContent || '').replace(/\s+/g, ' ').trim();
    // drop leading decorative emoji/symbols before the real label
    s = s.replace(/^[^A-Za-z0-9\u00C0-\u024F]+/, '').trim();
    return s;
  }

  function buildCardText() {
    var grid = document.getElementById('grid');
    if (!grid) return '';
    var cards = grid.querySelectorAll('.card');
    var lines = [];
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var numberEl = c.querySelector('.number');
      var serial = numberEl ? (String(numberEl.textContent || '').match(/\d+/) || [''])[0] : '';
      if (!serial) {
        var badge = c.querySelector('.badge');
        serial = badge ? (String(badge.textContent || '').match(/\d+/) || [''])[0] : String(i + 1);
      }
      var titleEl = c.querySelector('.back-title') || c.querySelector('.title');
      var name = titleEl ? String(titleEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
      if (!name) {
        var img = c.querySelector('img[alt]');
        name = img ? img.getAttribute('alt') : '';
      }
      var season = cleanPart(c.querySelector('.back-season'));
      var episodes = cleanPart(c.querySelector('.back-episodes'));
      var bracketParts = [];
      if (season) bracketParts.push(season);
      if (episodes) bracketParts.push(episodes);
      var bracket = bracketParts.length ? ' [' + bracketParts.join('; ') + ']' : '';
      lines.push(serial + '. ' + name + ' .' + bracket);
    }
    return lines.join('\n');
  }

  function flash(text, ok) {
    if (txt) txt.textContent = text;
    btn.classList.toggle('is-copied', !!ok);
    btn.classList.toggle('is-error', !ok);
    if (status) status.textContent = ok ? 'All card entries copied to clipboard.' : 'Could not copy - please try again.';
    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = setTimeout(function () {
      if (txt) txt.textContent = original;
      btn.classList.remove('is-copied', 'is-error');
      if (status) status.textContent = '';
    }, 2400);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {}
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  btn.addEventListener('click', async function () {
    var text = buildCardText();
    if (!text) { flash('No Cards Found', false); return; }
    var ok = await copyText(text);
    if (ok) {
      var count = text.split('\n').length;
      flash('Copied ' + count + ' Cards', true);
    } else {
      flash('Copy Failed', false);
    }
  });
})();
