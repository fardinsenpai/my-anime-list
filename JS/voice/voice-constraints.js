// Non-blocking confidence confirmation shown inside the Dynamic Island.
(function () {
  'use strict';
  var activeCleanup = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function openConfirm(options, onChoose, opts) {
    opts = opts || {};
    var island = document.getElementById('voiceIsland');
    var textEl = document.getElementById('voiceIslandText');
    if (!island || !textEl || !options || !options.length) return false;

    var choices = options.map(function (opt) {
      if (opt && typeof opt === 'object') {
        return { label: String(opt.label == null ? opt.value : opt.label), value: opt.value };
      }
      return { label: String(opt), value: opt };
    }).filter(function (c) { return c.label; });
    if (!choices.length) return false;

    // Only one confirmation at a time.
    if (typeof activeCleanup === 'function') activeCleanup(false);

    var originalHtml = textEl.innerHTML;
    var originalText = textEl.textContent;
    var timer = null;
    var done = false;

    function cleanup(restore) {
      if (done) return;
      done = true;
      if (timer) { clearTimeout(timer); timer = null; }
      island.removeEventListener('click', clickHandler, true);
      island.classList.remove('is-paused');
      if (island.dataset) delete island.dataset.vcConfirm;
      else island.removeAttribute('data-vc-confirm');
      if (restore) {
        textEl.innerHTML = originalHtml;
        if (textEl.textContent !== originalText) textEl.textContent = originalText;
      }
      if (activeCleanup === cleanup) activeCleanup = null;
    }

    function choose(choice) {
      cleanup(true);
      if (typeof onChoose === 'function') onChoose(choice.value, choice);
    }

    function clickHandler(e) {
      // Stop the Island's normal pause/resume/drag click handlers from firing.
      if (e) {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      }
      if (choices.length === 1) {
        choose(choices[0]);
        return;
      }
      var btn = e && e.target && e.target.closest ? e.target.closest('[data-vc-choice]') : null;
      if (!btn) return; // Tap outside a choice keeps the quick prompt open.
      var idx = parseInt(btn.getAttribute('data-vc-choice'), 10);
      if (isNaN(idx) || !choices[idx]) return;
      choose(choices[idx]);
    }

    activeCleanup = cleanup;
    if (island.dataset) island.dataset.vcConfirm = '1';
    else island.setAttribute('data-vc-confirm', '1');
    if (choices.length === 1) {
      textEl.innerHTML = 'Did you mean: <b style="color:#ffd700;cursor:pointer;text-decoration:underline;">' +
        esc(choices[0].label) + '</b>? (Tap to confirm)';
    } else {
      var btnStyle = 'display:inline-block;margin:1px 2px;padding:1px 7px;border:1px solid rgba(255,215,0,.65);' +
        'border-radius:999px;background:rgba(8,8,16,.92);color:#ffd700;font:inherit;font-weight:700;' +
        'line-height:1.35;cursor:pointer;max-width:100%;white-space:normal;word-break:break-word;vertical-align:middle;';
      textEl.innerHTML = 'Did you mean: ' + choices.map(function (c, idx) {
        return '<button type="button" data-vc-choice="' + idx + '" style="' + btnStyle + '">' + esc(c.label) + '</button>';
      }).join(' <span style="opacity:.65;">or</span> ') + '?';
    }
    island.classList.add('is-paused');

    // Capture phase means the tap chooses/confirms instead of toggling pause/resume.
    island.addEventListener('click', clickHandler, true);

    timer = setTimeout(function () {
      cleanup(true);
    }, opts.timeout || 6500);
    return true;
  }

  window.VoiceConstraints = {
    isActive: function () { return typeof activeCleanup === 'function'; },
    cancel: function () {
      if (typeof activeCleanup === 'function') {
        var fn = activeCleanup;
        activeCleanup = null;
        fn(false);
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
