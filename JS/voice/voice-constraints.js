// "Did you mean" comic thought bubble anchored to the Dynamic Island.
// Never opens the main Voice Control panel and never overlaps the Island.
(function () {
  'use strict';

  var activeCleanup = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function raf(fn) {
    return (window.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(fn);
  }
  function cancelRaf(id) {
    try { (window.cancelAnimationFrame || clearTimeout)(id); } catch (e) {}
  }

  function openConfirm(options, onChoose, opts) {
    opts = opts || {};
    var island = document.getElementById('voiceIsland');
    if (!options || !options.length) return false;

    var choices = options.map(function (opt) {
      if (opt && typeof opt === 'object') {
        return { label: String(opt.label == null ? opt.value : opt.label), value: opt.value };
      }
      return { label: String(opt), value: opt };
    }).filter(function (c) { return c.label; });
    if (!choices.length) return false;
    // Keep the bubble compact enough to stay inside a phone viewport.
    choices = choices.slice(0, 4);

    // Only one suggestion bubble at a time.
    if (typeof activeCleanup === 'function') {
      var prev = activeCleanup;
      activeCleanup = null;
      try { prev(false); } catch (e) {}
    }
    try {
      var stale = document.getElementById('voiceThoughtBubble');
      if (stale) stale.remove();
    } catch (e2) {}

    // The main panel and its old inline suggestion box are deliberately left closed.
    try {
      var oldSuggest = document.getElementById('vcSuggestion');
      if (oldSuggest) { oldSuggest.hidden = true; oldSuggest.innerHTML = ''; }
    } catch (e3) {}

    var bubble = document.createElement('div');
    bubble.id = 'voiceThoughtBubble';
    bubble.className = 'voice-thought-bubble';
    bubble.setAttribute('role', 'dialog');
    bubble.setAttribute('aria-label', 'Did you mean?');
    bubble.setAttribute('aria-live', 'assertive');

    var labels = choices.map(function (c) { return c.label; });
    var buttonsHtml = choices.map(function (c, i) {
      return '<button type="button" class="vthought-option" data-vthought-choice="' + i + '" title="' + esc(c.label) + '">' +
        '<span class="vthought-option-text">' + esc(c.label) + '</span>' +
        (choices.length === 1 ? '<span class="vthought-option-go">Tap to confirm</span>' : '') +
      '</button>';
    }).join('');

    bubble.innerHTML =
      '<div class="vthought-dots" aria-hidden="true"><span></span><span></span><span></span></div>' +
      '<div class="vthought-head">' +
        '<span class="vthought-kicker">Voice Control</span>' +
        '<span class="vthought-title">Did you mean' + (choices.length > 1 ? ' one of these' : '') + '?</span>' +
      '</div>' +
      '<div class="vthought-options">' + buttonsHtml + '</div>' +
      '<div class="vthought-timer" aria-live="off">' +
        '<span class="vthought-timer-bar"><i data-vthought-timer-bar></i></span>' +
        '<span class="vthought-timer-text" data-vthought-timer></span>' +
      '</div>' +
      '<div class="vthought-foot">' +
        '<span class="vthought-hint">' + (choices.length > 1 ? 'Pick the right command' : 'Tap the bubble to run it') + '</span>' +
        '<button type="button" class="vthought-cancel" data-vthought-cancel="1">Cancel</button>' +
      '</div>';
    document.body.appendChild(bubble);

    if (island) {
      if (island.dataset) island.dataset.vcConfirm = '1';
      else island.setAttribute('data-vc-confirm', '1');
      try { island.classList.add('is-suggesting'); } catch (e4) {}
    }

    var done = false;
    var placeRaf = null;
    var timeoutId = null;
    var countdownId = null;
    var resizeObserver = null;
    var mutationObserver = null;

    function schedulePlace() {
      if (done || placeRaf != null) return;
      placeRaf = raf(function () {
        placeRaf = null;
        if (!done) place();
      });
    }

    function place() {
      if (done || !bubble.isConnected) return;
      var vw = Math.max(240, window.innerWidth || document.documentElement.clientWidth || 360);
      var vh = Math.max(220, window.innerHeight || document.documentElement.clientHeight || 640);
      var rect = island ? island.getBoundingClientRect() : null;
      if (!rect || (!rect.width && !rect.height)) {
        rect = { left: vw / 2 - 100, right: vw / 2 + 100, top: 10, bottom: 54, width: 200, height: 44 };
      }

      // Auto-size by text length: short suggestions stay compact, long ones widen and wrap.
      var longest = 0;
      labels.forEach(function (lab) { longest = Math.max(longest, String(lab).length); });
      var ideal = Math.max(208, Math.min(430, 116 + longest * 6.6));
      var maxW = Math.max(176, vw - 16);
      var width = Math.min(ideal, maxW);
      bubble.style.width = Math.round(width) + 'px';
      bubble.style.maxWidth = 'calc(100vw - 16px)';

      var bubbleRect = bubble.getBoundingClientRect();
      var bh = Math.ceil(bubbleRect.height || bubble.offsetHeight || 108);
      var bw = Math.round(width);
      var gap = 26; // room for the three rising thought dots
      var margin = 8;
      var spaceBelow = vh - rect.bottom - gap - margin;
      var spaceAbove = rect.top - gap - margin;
      var placement = 'below';
      var top;

      if (spaceBelow >= bh || spaceBelow >= spaceAbove) {
        placement = 'below';
        top = rect.bottom + gap;
        // Never let clamping push the bubble up into the Island.
        if (top + bh > vh - margin) top = Math.max(rect.bottom + 4, vh - margin - bh);
      } else {
        placement = 'above';
        top = rect.top - gap - bh;
        if (top < margin) top = Math.min(Math.max(margin, rect.top - 4 - bh), rect.top - 4 - bh);
      }

      // Final zero-overlap guard against the Island rectangle.
      if (!(top >= rect.bottom + 4 || top + bh <= rect.top - 4)) {
        if (rect.bottom + 4 + bh <= vh - margin) {
          placement = 'below';
          top = rect.bottom + 4;
        } else if (rect.top - 4 - bh >= margin) {
          placement = 'above';
          top = rect.top - 4 - bh;
        } else {
          // Extremely short viewport: keep below the Island if at all possible.
          placement = 'below';
          top = Math.min(vh - margin - bh, rect.bottom + 4);
          if (top < rect.bottom + 4) top = rect.bottom + 4;
        }
      }
      top = Math.max(margin, Math.min(vh - margin - bh, top));

      // Horizontal: centered on the Island, clamped to the safe viewport area.
      var left = rect.left + rect.width / 2 - bw / 2;
      left = Math.max(margin, Math.min(vw - bw - margin, left));

      bubble.style.left = Math.round(left) + 'px';
      bubble.style.top = Math.round(top) + 'px';
      bubble.setAttribute('data-placement', placement);
      var tailX = Math.round(rect.left + rect.width / 2 - left);
      tailX = Math.max(22, Math.min(bw - 22, tailX));
      bubble.style.setProperty('--vthought-tail-x', tailX + 'px');
      bubble.style.visibility = 'visible';
    }

    function cleanup(confirmed) {
      if (done) return false;
      done = true;
      if (timeoutId) { clearTimeout(timeoutId); timeoutId = null; }
      if (countdownId) { clearInterval(countdownId); countdownId = null; }
      if (placeRaf != null) { cancelRaf(placeRaf); placeRaf = null; }
      window.removeEventListener('resize', schedulePlace);
      window.removeEventListener('orientationchange', schedulePlace);
      window.removeEventListener('scroll', schedulePlace, true);
      if (window.visualViewport) {
        try {
          window.visualViewport.removeEventListener('resize', schedulePlace);
          window.visualViewport.removeEventListener('scroll', schedulePlace);
        } catch (e) {}
      }
      document.removeEventListener('keydown', onKeyDown, true);
      if (resizeObserver) { try { resizeObserver.disconnect(); } catch (e2) {} resizeObserver = null; }
      if (mutationObserver) { try { mutationObserver.disconnect(); } catch (e3) {} mutationObserver = null; }
      try { bubble.remove(); } catch (e4) {}
      if (island) {
        try { delete island.dataset.vcConfirm; } catch (e5) { island.removeAttribute('data-vc-confirm'); }
        try { island.classList.remove('is-suggesting'); } catch (e6) {}
      }
      if (activeCleanup === cleanup) activeCleanup = null;
      if (!confirmed && typeof opts.onCancel === 'function') {
        try { opts.onCancel(); } catch (e7) {}
      }
      return true;
    }

    function choose(index) {
      var choice = choices[index];
      if (!choice) return false;
      cleanup(true);
      if (typeof onChoose === 'function') {
        try { onChoose(choice.value, choice.label); } catch (e) { console.error('Voice suggestion failed:', e); }
      }
      return true;
    }

    function onKeyDown(e) {
      if (e.key === 'Escape' || e.key === 'Esc') {
        e.preventDefault();
        cleanup(false);
      }
    }

    bubble.addEventListener('click', function (e) {
      var cancel = e.target.closest && e.target.closest('[data-vthought-cancel]');
      if (cancel) { e.preventDefault(); cleanup(false); return; }
      var btn = e.target.closest && e.target.closest('[data-vthought-choice]');
      if (btn) {
        e.preventDefault();
        choose(parseInt(btn.getAttribute('data-vthought-choice'), 10) || 0);
      }
    });

    // Let the bubble confirm, but never let its taps bubble out to page controls.
    bubble.addEventListener('pointerdown', function (e) { e.stopPropagation(); });

    window.addEventListener('resize', schedulePlace, { passive: true });
    window.addEventListener('orientationchange', schedulePlace, { passive: true });
    window.addEventListener('scroll', schedulePlace, true);
    if (window.visualViewport) {
      try {
        window.visualViewport.addEventListener('resize', schedulePlace);
        window.visualViewport.addEventListener('scroll', schedulePlace);
      } catch (e8) {}
    }
    document.addEventListener('keydown', onKeyDown, true);

    // Track Island drag position and bubble height changes without stealing focus.
    if (window.ResizeObserver) {
      try {
        resizeObserver = new ResizeObserver(schedulePlace);
        resizeObserver.observe(bubble);
        if (island) resizeObserver.observe(island);
      } catch (e9) {}
    }
    if (window.MutationObserver && island) {
      try {
        mutationObserver = new MutationObserver(schedulePlace);
        mutationObserver.observe(island, { attributes: true, attributeFilter: ['style', 'class'] });
      } catch (e10) {}
    }

    // Initial layout: place while measuring, then animate open in.
    bubble.style.visibility = 'hidden';
    place();
    raf(function () {
      if (done) return;
      place();
      bubble.classList.add('is-open');
    });

    activeCleanup = cleanup;
    var totalMs = Math.max(1000, parseInt(opts.timeout, 10) || 9000);
    var endsAt = Date.now() + totalMs;
    var timerText = bubble.querySelector('[data-vthought-timer]');
    var timerFill = bubble.querySelector('[data-vthought-timer-bar]');
    function tickCountdown() {
      if (done) return;
      var leftMs = Math.max(0, endsAt - Date.now());
      var secs = Math.max(1, Math.ceil(leftMs / 1000));
      if (timerText) timerText.textContent = 'Auto-close in ' + secs + 's';
      if (timerFill) timerFill.style.width = Math.max(0, Math.min(100, (leftMs / totalMs) * 100)).toFixed(1) + '%';
      if (leftMs <= 0) {
        if (countdownId) { clearInterval(countdownId); countdownId = null; }
        if (timeoutId) { clearTimeout(timeoutId); timeoutId = null; }
        cleanup(false);
      }
    }
    tickCountdown();
    countdownId = setInterval(tickCountdown, 100);
    timeoutId = setTimeout(function () {
      cleanup(false);
    }, totalMs + 150);
    return true;
  }

  window.VoiceConstraints = {
    isActive: function () { return typeof activeCleanup === 'function'; },
    cancel: function () {
      if (typeof activeCleanup === 'function') {
        var fn = activeCleanup;
        activeCleanup = null;
        try { fn(false); } catch (e) {}
      }
    },
    confirmAction: function (suggestedText, onConfirm) {
      return openConfirm([{ label: suggestedText, value: suggestedText }], function (value) {
        if (typeof onConfirm === 'function') onConfirm(value);
      });
    },
    confirmChoice: function (options, onChoose, opts) {
      return openConfirm(options, onChoose, opts);
    }
  };
})();
