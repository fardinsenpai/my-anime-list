/* ══════════════════════════════════════════════════════════════════════
   ANIME SEARCH SUGGESTIONS
   Any text box can ask for anime: type and the list of the site's own cards
   comes back as live suggestions. Picking one writes that title into the box
   and fires the normal input/change events, so a filtering box filters and a
   game answer box stays filled for the player to submit.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var index = [];          /* [{title, poster, id}] */
  var openBox = null;
  var owner = null;
  /* Set while a pick is being written into the box. The synthetic input /
     focus events we fire would otherwise re-open the suggestion list on the
     title we just picked. */
  var suppress = false;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* the list comes from the cards on the page - the same data the site shows */
  function buildIndex() {
    if (index.length) return index;
    var cards = document.querySelectorAll('#grid .card');
    Array.prototype.forEach.call(cards, function (c) {
      var t = c.querySelector('.title');
      var title = t ? String(t.textContent || '').trim() : '';
      if (!title) return;
      var img = c.querySelector('.poster-wrap img');
      var b = c.querySelector('.badge');
      index.push({
        title: title,
        lower: title.toLowerCase(),
        poster: img ? img.getAttribute('src') : '',
        id: b ? String(b.textContent || '').replace(/\D/g, '') : ''
      });
    });
    return index;
  }

  /* the admin can add extra titles that are not cards yet */
  function extraTitles(cb) {
    fetch('../Data/anime-ratings.json', { cache: 'force-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var out = [];
        try {
          Object.keys(j || {}).forEach(function (k) {
            var e = j[k];
            if (e && e.title && !out.some(function (x) { return x.title === e.title; })) out.push({ title: e.title, lower: e.title.toLowerCase(), poster: '', id: k });
          });
        } catch (e) {}
        cb(out);
      })
      .catch(function () { cb([]); });
  }

  function score(item, q) {
    var t = item.lower;
    if (t === q) return 0;
    if (t.indexOf(q) === 0) return 1;
    var word = t.split(' ').some(function (w) { return w.indexOf(q) === 0; });
    if (word) return 2;
    if (t.indexOf(q) > -1) return 3;
    /* a light fuzzy match: every letter of the query in order */
    var i = 0;
    for (var j = 0; j < t.length && i < q.length; j++) if (t[j] === q[i]) i++;
    if (i === q.length && q.length > 1) return 4;
    return 99;
  }

  function matches(q, exclude) {
    var list = buildIndex().map(function (it) { return { it: it, s: score(it, q) }; })
      .filter(function (x) { return x.s < 99; })
      .filter(function (x) { return !exclude || x.it.title.toLowerCase() !== String(exclude).toLowerCase(); })
      .sort(function (a, b) { return a.s - b.s || a.it.title.length - b.it.title.length; })
      .slice(0, 8).map(function (x) { return x.it; });
    return list;
  }

  function close() {
    if (openBox && openBox.parentNode) openBox.parentNode.removeChild(openBox);
    openBox = null;
    owner = null;
  }

  function draw(input, list) {
    /* Reuse the existing popup while typing so it never flickers or jumps. */
    var box = openBox;
    if (!box || !box.parentNode) {
      box = document.createElement('div');
      box.className = 'as-box';
      document.body.appendChild(box);
      openBox = box;
    }
    owner = input;
    box.textContent = '';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'as-close';
    closeBtn.setAttribute('aria-label', 'Close suggestions');
    closeBtn.textContent = '×';
    closeBtn.onclick = function () { close(); };
    box.appendChild(closeBtn);
    list.forEach(function (it) {
      var row = document.createElement('button');
      row.type = 'button';
      row.className = 'as-item';
      row.innerHTML =
        (it.poster ? '<img class="as-poster" src="' + esc(it.poster) + '" alt="">' : '<span class="as-poster as-poster--none">🎴</span>') +
        '<span class="as-title">' + esc(it.title) + '</span>' +
        (it.id ? '<span class="as-num">#' + esc(it.id) + '</span>' : '');
      /* keep the text box focused while the row is clicked - a blur would
         close the list before the click ever lands */
      row.onmousedown = function (e) { e.preventDefault(); };
      row.onclick = function () {
        var pickTitle = it.title;
        suppress = true;
        close();
        /* A pick WRITES the title into the box and leaves it there. The old
           code emptied the box again a moment later, which is why the game
           answer inputs looked like a select box that had swallowed the text. */
        input.value = pickTitle;
        try { input.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
        /* optional submit hook: data-search-submit holds the id of the button
           that should be pressed (not the string "1") */
        var submitId = input.getAttribute('data-search-submit');
        if (submitId && submitId !== '0' && submitId !== '1') {
          var btn = document.getElementById(submitId);
          if (btn) {
            suppress = false;
            try { btn.click(); } catch (e) {}
            return;
          }
        }
        try { input.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
        suppress = false;
        /* focus, but do not let that focus re-open the dropdown */
        try {
          suppress = true;
          input.focus({ preventScroll: true });
        } catch (e) {
          try { input.focus(); } catch (e2) {}
        }
        suppress = false;
      };
      box.appendChild(row);
    });
    if (!list.length) {
      var none = document.createElement('div');
      none.className = 'as-empty';
      none.textContent = 'No anime matches that yet';
      box.appendChild(none);
    }
    var r = input.getBoundingClientRect();
    box.style.left = Math.round(r.left) + 'px';
    box.style.top = Math.round(r.bottom + 6) + 'px';
    box.style.width = Math.round(Math.max(r.width, 260)) + 'px';
    pinNow();
  }

  function attach(input, opts) {
    if (!input || input.getAttribute('data-search-on')) return;
    /* callers can opt out even if they reach attach() by mistake */
    if (opts && opts.search === false) return;
    input.setAttribute('data-search-on', '1');
    input.__searchOpts = opts || {};
    function refresh() {
      if (suppress) return;
      var q = String(input.value || '').trim().toLowerCase();
      if (q.length < 1) { close(); return; }
      var ex = (input.__searchOpts && input.__searchOpts.exclude) ? input.__searchOpts.exclude : null;
      draw(input, matches(q, ex));
    }
    input.addEventListener('input', refresh);
    input.addEventListener('focus', refresh);
    /* stay open until the close button or a picked title dismisses it */
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { close(); input.blur(); }
    });
  }

  /* no outside-click auto-close: the list stays up until ✕ or a selection */

  /* Scrolling must not yank the dropdown away - keep it pinned under the
     input and only the close button / a picked title dismisses it. */
  var pinQueued = false;
  function pinNow() {
    pinQueued = false;
    if (!openBox || !owner || !owner.isConnected) return;
    var r = owner.getBoundingClientRect();
    var w = Math.round(Math.max(r.width, 260));
    var h = openBox.offsetHeight || 220;
    var left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left));
    var top = r.bottom + 6;
    if (top + h > window.innerHeight - 8 && r.top > h) top = r.top - h - 6;
    top = Math.max(8, Math.min(window.innerHeight - Math.min(h, window.innerHeight - 16) - 8, top));
    openBox.style.left = Math.round(left) + 'px';
    openBox.style.top = Math.round(top) + 'px';
    openBox.style.width = w + 'px';
  }
  function pin() {
    if (pinQueued) return;
    pinQueued = true;
    requestAnimationFrame(pinNow);
  }
  window.addEventListener('scroll', pin, true);
  window.addEventListener('resize', pin);
  /* if the screen that owned the list is replaced (game start, route change),
     drop the stale popup instead of leaving it floating over the home page */
  try {
    var obs = new MutationObserver(function () {
      if (openBox && owner && !owner.isConnected) close();
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  window.addEventListener('popstate', close);

  window.AnimeSearch = {
    attach: attach,
    matches: matches,
    index: buildIndex,
    extra: extraTitles
  };

  /* The main search box is a plain live filter (#searchBox oninput), not a
     picker. Attaching the suggestion list here made it behave like the
     "select the anime" box from Guess the Anime, so it is deliberately left
     alone. Games that want suggestions call AnimeSearch.attach() themselves;
     Guess the Character passes { search: false } and gets no list at all. */
})();
