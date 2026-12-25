/* ══════════════════════════════════════════════════════════════════════
   OFFLINE SUPPORT
   The hub keeps working without a connection: the whole app shell is
   cached, the data files come out of the cache and the posters are stored
   the first time they are seen. API calls (the AI chat, Supabase, AniList)
   always go to the network - when there is none, the site still runs.
   ══════════════════════════════════════════════════════════════════════ */
var VERSION = 'fardin-hub-v159';
var IMG_VERSION = 'fardin-img-v1';
var CORE = [
  './',
  './',
  './CSS/style.css',
  './CSS/features.css',
  './CSS/chat-styles.css',
  './CSS/duel-system.css',
  './CSS/tournament.css',
  './CSS/anime-games.css',
 './CSS/voice/voice.css',
  './CSS/login-otp.css',
  './CSS/search-suggest.css',
  './JS/script.js',
  './JS/tierlist.js',
  './JS/stickmen.js',
  './JS/shortcuts.js',
  './JS/perf-guard.js',
  './JS/duel-system.js',
  './JS/tournament.js',
  './JS/game-data.js',
  './JS/game-data-extra.js',
  './JS/game-data-facts.js',
  './JS/game-data-new.js',
  './JS/anime-search.js',
  './JS/anime-games.js',
  './JS/uid-system.js',
  './JS/rooms-system.js',
  './JS/chat-cloud.js',
  './JS/wishlist.js',
 './JS/voice/voice.js',
  './JS/voice/voice-fuzzy.js',
  './JS/voice/voice-constraints.js',
  './Assets/Voice/naruto.mp3',
  './Assets/Voice/hinata.mp3',
  './Assets/Voice/gojo.mp3',
  './Assets/Voice/alya.mp3',
  './Assets/Voice/luffy.mp3',
  './Assets/Voice/madara.mp3',
  './Assets/Voice/sakura.mp3',
  './Assets/Voice/sasuke.mp3',
  './Assets/Voice/nami.mp3',
  './Assets/Voice/itachi.mp3',
  './Assets/Voice/mikasa.mp3',
  './Assets/Voice/levi.mp3',
  './JS/anime-fetch.js',
  './JS/quest-data.js',
  './JS/guide-mascot.js',
  './JS/site-knowledge.js',
  './Data/site-knowledge.json',
  './JS/anime-data.js',
  './JS/watch-links.js',
  './Data/anime-ratings.json',
  './Data/anime-dubs.json',
  './Data/itch-games.json',
  './Data/manifest.json',
  './Assets/logo.png',
  './Assets/logo-2.png',
  './JS/login-otp.js',
  './HTML/privacy.html',
  './HTML/terms.html'
];

/* Versioned URLs (script.js?v=…) must still find the unversioned copy
   that install() puts in the cache. Without this, every asset looked
   missing offline even though the whole app shell had been cached. */
function cacheMatch(req) {
  return caches.match(req, { ignoreSearch: true });
}

function staticKey(url) {
  return new Request(url.origin + url.pathname);
}

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (cache) {
      return Promise.all(CORE.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () { });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== VERSION && k !== IMG_VERSION) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function isApi(url) {
  return /supabase\.co|anilist\.co|groq\.com|openai|jikan|nekos\.best|kitsu\.io|tvmaze\.com|wikipedia\.org|r\.jina\.ai|mxplayer|museindia/.test(url.hostname);
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (isApi(url)) return;                    /* always live */

  /* the build stamp is how the page learns a new deploy landed - it has to
     come from the network, never from a cache */
  if (/\/version\.json$/.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: 'no-store' }).catch(function () {
      return new Response('{}', { headers: { 'Content-Type': 'application/json' } });
    }));
    return;
  }

  /* images from the CDN: keep the ones we have seen */
  if (url.origin !== self.location.origin) {
    if (!/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(url.pathname)) return;
    e.respondWith(
      caches.open(IMG_VERSION).then(function (cache) {
        return cache.match(req, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          return fetch(req).then(function (res) {
            if (res && (res.ok || res.type === 'opaque')) {
              try { cache.put(req, res.clone()); } catch (err) { }
            }
            return res;
          }).catch(function () { return hit; });
        });
      })
    );
    return;
  }

  /* a page: network first, the cached copy when there is no network.
     IMPORTANT: the response is cached under the URL that was requested -
     caching every navigation under './' would poison the app
     shell with the admin page the moment somebody opens it. */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-cache' }).then(function (res) {
        try {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        } catch (err) { }
        return res;
      }).catch(function () {
        return cacheMatch(req).then(function (hit) {
          return hit || cacheMatch('./');
        });
      })
    );
    return;
  }

  /* everything else: the cache first, refreshed in the background.
     Store under the path without ?v=… so a version bump REPLACES the old
     copy instead of leaving several stale ones behind. */
  var key = staticKey(url);
  e.respondWith(
    cacheMatch(key).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          try {
            var copy = res.clone();
            caches.open(VERSION).then(function (c) { c.put(key, copy); });
          } catch (err) { }
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
