/* ==========================================================================
   OFFLINE SUPPORT (item 13)
   The hub keeps working without a connection:
   - the whole app shell (HTML, CSS, JS, games, data, logos, characters.json)
     is pre-cached on install;
   - navigations are served instantly from cache (stale-while-revalidate)
     with a short network timeout refresh, so pages open fast offline and the
     splash never hangs waiting for a dead network;
   - local posters / character portraits / scene art / audio are cached the
     first time they are seen (runtime cache-first);
   - API calls (AI chat, Supabase, AniList) always go live; when offline the
     existing local fallbacks keep the site usable.
   ========================================================================== */
var VERSION = 'fardin-hub-v199';
var IMG_VERSION = 'fardin-img-v1';
var CORE = [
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
  './JS/notification-center.js',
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
  './Data/anime-dub-overrides.json',
  './Data/itch-games.json',
  './Data/manifest.json',
  './Assets/logo.png',
  './Assets/logo-app.png',
  './Assets/logo-192.png',
  './Assets/logo-512.png',
  './Assets/logo-2.png',
  './Assets/hi-logo.png',
  './Assets/9-logo.png',
  './Assets/AniDisk-logo.png',
  './Assets/animevilla-logo.webp',
  './Assets/characters/characters.json',
  './Assets/scenes/manifest.json',
  './Assets/items/manifest.json',
  './JS/login-otp.js',
  './HTML/privacy.html',
  './HTML/terms.html',
  './HTML/admin.html',
  './CSS/admin.css',
  './JS/admin.js',
  './CSS/pin-pad.css',
  './JS/pin-pad.js',
  './JS/howto-anim.js',
  './CSS/journey.css',
  './JS/journey.js',
  './HTML/start-journey.html',
  './Data/journey-anime.json',
  './CSS/chat-admin.css',
  './JS/chat-admin.js',
  './HTML/chat-admin.html'
];

/* Versioned URLs (script.js?v=...) must still find the unversioned copy
   that install() puts in the cache. */
function cacheMatch(req) {
  return caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    var u;
    try { u = new URL(typeof req === 'string' ? req : req.url, self.location.href); } catch (e) { return undefined; }
    return caches.match(new Request(u.origin + u.pathname), { ignoreSearch: true });
  });
}

function staticKey(url) {
  return new Request(url.origin + url.pathname);
}

function fetchWithTimeout(req, opts, ms) {
  return new Promise(function (resolve, reject) {
    var settled = false;
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      if (ctrl) { try { ctrl.abort(); } catch (e) { } }
      reject(new Error('timeout'));
    }, ms || 4000);
    var options = Object.assign({}, opts || {});
    if (ctrl) options.signal = ctrl.signal;
    fetch(req, options).then(function (res) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(res);
    }, function (err) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });
  });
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

self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function isApi(url) {
  return /supabase\.co|anilist\.co|groq\.com|openai|jikan|nekos\.best|kitsu\.io|tvmaze\.com|wikipedia\.org|r\.jina\.ai|mxplayer|museindia|formspree\.io|challenges\.cloudflare\.com/.test(url.hostname);
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (isApi(url)) return; /* always live */

  /* the build stamp is how the page learns a new deploy landed - it has to
     come from the network, never from a cache */
  if (/\/version\.json$/.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: 'no-store' }).catch(function () {
      return new Response('{}', { headers: { 'Content-Type': 'application/json' } });
    }));
    return;
  }

  /* images from the CDN and remote assets: serve remembered copies instantly,
     otherwise fetch, remember and return */
  if (url.origin !== self.location.origin) {
    if (!/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(url.pathname)) return;
    e.respondWith(
      caches.open(IMG_VERSION).then(function (cache) {
        return cache.match(req, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          return fetchWithTimeout(req, {}, 8000).then(function (res) {
            if (res && (res.ok || res.type === 'opaque')) {
              try { cache.put(req, res.clone()); } catch (err) { }
            }
            return res;
          }).catch(function () {
            return new Response('', { status: 504, statusText: 'Offline' });
          });
        });
      })
    );
    return;
  }

  /* navigations: stale-while-revalidate. The cached page (or app shell) opens
     immediately, even on a slow/dead connection; a fresh copy refreshes the
     cache in the background whenever the network answers within 4s. */
  if (req.mode === 'navigate') {
    var navNet = fetchWithTimeout(req, { cache: 'no-cache' }, 3000).then(function (res) {
      if (res && res.ok) {
        try {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        } catch (err) { }
      }
      return res;
    });
    e.waitUntil(navNet.catch(function () { }));
    /* Only the main app is an SPA. Standalone pages such as /HTML/admin.html
       must NEVER fall back to the main index.html shell, otherwise the admin
       page can render the main site's raw markup. */
    var isStandalonePage = /\/HTML\//i.test(url.pathname) || /\.html?$/i.test(url.pathname);
    if (isStandalonePage) {
      e.respondWith(
        cacheMatch(req).then(function (cached) {
          return navNet.then(function (res) {
            return (res && res.ok) ? res : (cached || res);
          }).catch(function () {
            if (cached) return cached;
            return new Response('<!doctype html><meta charset="utf-8"><title>Offline</title>' +
              '<body style="background:#080810;color:#fff;font-family:sans-serif;padding:40px">' +
              '<h1>Offline</h1><p>This page has not been saved yet. Reconnect once to cache it.</p></body>',
              { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
          });
        })
      );
      return;
    }
    e.respondWith(
      cacheMatch(req).then(function (hit) { return hit || cacheMatch('./'); }).then(function (cached) {
        if (cached) return cached;
        return navNet.catch(function () {
          return new Response('<!doctype html><meta charset="utf-8"><title>Offline</title>' +
            '<body style="background:#080810;color:#fff;font-family:sans-serif;padding:40px">' +
            '<h1>Offline</h1><p>This page has not been saved yet. Reconnect once to cache it.</p></body>',
            { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
        });
      })
    );
    return;
  }

  /* everything else (CSS, JS, data JSON, local art, audio): cache-first with a
     background refresh. Stored under the path without ?v=... so a version
     bump REPLACES the old copy instead of leaving several stale ones behind. */
  var key = staticKey(url);
  e.respondWith(
    cacheMatch(key).then(function (hit) {
      var net = fetchWithTimeout(req, {}, 8000).then(function (res) {
        if (res && res.ok) {
          try {
            var copy = res.clone();
            caches.open(VERSION).then(function (c) { c.put(key, copy); });
          } catch (err) { }
        }
        return res;
      }).catch(function () { return hit; });
      if (hit) {
        e.waitUntil(net.catch(function () { }));
        return hit;
      }
      return net.then(function (res) {
        if (res) return res;
        if (/\.json$/i.test(url.pathname)) return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
        return new Response('', { status: 504, statusText: 'Offline' });
      });
    })
  );
});
