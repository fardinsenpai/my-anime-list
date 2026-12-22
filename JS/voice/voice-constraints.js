// Non-blocking confidence confirmation shown in a dedicated suggestion area
// inside Voice Control (and mirrored to the Dynamic Island).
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
    if (!options || !options.length) return false;

    var choices = options.map(function (opt) {
      if (opt && typeof opt === 'object') {
        return { label: String(opt.label == null ? opt.value : opt.label), value: opt.value };
      }
      return { label: String(opt), value: opt };
    }).filter(function (c) { return c.label; });
    if (!choices.length) return false;

    // Only one confirmation at a time.
    if (typeof activeCleanup === 'function') activeCleanup(false);

    /* Make sure the dedicated suggestion area is visible even if the settings
       overlay or a closed popup was covering it when the command was spoken. */
    try {
      if (document.querySelector('.vc-settings-overlay.is-open')) {
        var settingsClose = document.getElementById('vcSettingsClose');
        if (settingsClose) settingsClose.click();
      }
      if (document.getElementById('voiceAvatarPanel') &&
          !document.getElementById('voiceAvatarPanel').classList.contains('is-open') &&
          window.VoiceControl && typeof window.VoiceControl.openPanel === 'function') {
        window.VoiceControl.openPanel();
      }
    } catch (eOpen) {}

    var suggestionEl = document.getElementById('vcSuggestion');
    var originalHtml = textEl ? textEl.innerHTML : '';
    var originalText = textEl ? textEl.textContent : '';
    var timer = null;
    var done = false;

    function cleanup(restore) {
      if (done) return;
      done = true;
      if (timer) { clearTimeout(timer); timer = null; }
      if (island) {
        island.removeEventListener('click', clickHandler, true);
        island.classList.remove('is-paused');
        if (island.dataset) delete island.dataset.vcConfirm;
        else island.removeAttribute('data-vc-confirm');
      }
      if (suggestionEl) {
        suggestionEl.removeEventListener('click', suggestionClickHandler);
        suggestionEl.hidden = true;
        suggestionEl.innerHTML = '';
        suggestionEl.classList.remove('is-open');
        if (suggestionEl.dataset) delete suggestionEl.dataset.vcChoice;
      }
      if (restore && textEl) {
        textEl.innerHTML = originalHtml;
        if (textEl.textContent !== originalText) textEl.textContent = originalText;
      }
      if (activeCleanup === cleanup) activeCleanup = null;
    }

    function choose(choice) {
      cleanup(true);
      if (typeof onChoose === 'function') onChoose(choice.value, choice);
    }

    function pickFromEvent(e) {
      if (!e || !e.target || !e.target.closest) return;
      if (e.target.closest('[data-vc-dismiss]')) {
        cleanup(true);
        return;
      }
      var btn = e.target.closest('[data-vc-choice]');
      if (!btn) return;
      var idx = parseInt(btn.getAttribute('data-vc-choice'), 10);
      if (isNaN(idx) || !choices[idx]) return;
      choose(choices[idx]);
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
      pickFromEvent(e);
    }

    function suggestionClickHandler(e) {
      if (!e) return;
      var dismiss = e.target && e.target.closest ? e.target.closest('[data-vc-dismiss]') : null;
      var btn = e.target && e.target.closest ? e.target.closest('[data-vc-choice]') : null;
      if (!dismiss && !btn) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      pickFromEvent(e);
    }

    activeCleanup = cleanup;

    /* Dedicated visible suggestion/confirmation area in the Voice Control panel. */
    if (suggestionEl) {
      var optionButtons = choices.map(function (c, idx) {
        return '<button type="button" class="vc-suggest-btn" data-vc-choice="' + idx + '">' +
          '<span class="vc-suggest-btn-label">' + esc(c.label) + '</span>' +
          '<span class="vc-suggest-btn-go">Tap to confirm</span>' +
        '</button>';
      }).join('');
      suggestionEl.innerHTML =
        '<div class="vc-suggest-head"><span class="vc-suggest-ico" aria-hidden="true">✨</span>' +
          '<span>Did you mean:</span></div>' +
        '<div class="vc-suggest-list">' + optionButtons + '</div>' +
        '<button type="button" class="vc-suggest-cancel" data-vc-dismiss="1">Cancel</button>';
      suggestionEl.hidden = false;
      suggestionEl.classList.add('is-open');
      suggestionEl.addEventListener('click', suggestionClickHandler);
    }

    if (island) {
      if (island.dataset) island.dataset.vcConfirm = '1';
      else island.setAttribute('data-vc-confirm', '1');
      island.classList.add('is-paused');
      if (textEl) {
        if (choices.length === 1) {
          textEl.innerHTML = 'Did you mean: <b style="color:#ffd700;cursor:pointer;text-decoration:underline;">' +
            esc(choices[0].label) + '</b>? (Tap to confirm)';
        } else {
          var btnStyle = 'display:inline-block;margin:1px 2px;padding:1px 7px;border:1px solid rgba(255,215,0,.65);' +
            'border-radius:999px;background:#000000;color:#ffd700;font:inherit;font-weight:700;' +
            'line-height:1.35;cursor:pointer;max-width:100%;white-space:normal;word-break:break-word;vertical-align:middle;';
          textEl.innerHTML = 'Did you mean: ' + choices.map(function (c, idx) {
            return '<button type="button" data-vc-choice="' + idx + '" style="' + btnStyle + '">' + esc(c.label) + '</button>';
          }).join(' <span style="opacity:.65;">or</span> ') + '?';
        }
      }
      // Capture phase means the tap chooses/confirms instead of toggling pause/resume.
      island.addEventListener('click', clickHandler, true);
    }

    timer = setTimeout(function () {
      cleanup(true);
    }, opts.timeout || 8000);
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
