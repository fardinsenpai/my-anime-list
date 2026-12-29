/* ==========================================================================
   FARDIN PIN PAD — shared helper for PIN inputs
   - sets numeric inputmode/keyboard hints on every PIN field
   - adds an on-screen numeric keypad (digits, backspace, clear)
   - adds a "Show PIN" toggle (switches the field between hidden and text)
   Works for one-field PINs and for 6 single-digit cell PINs.
   Usage: FardinPinPad.enhance([input, ...], { mount, before, accent })
   ========================================================================== */
(function () {
  'use strict';
  var KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'CLR'];

  function fire(inp) {
    try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
  }

  function enhance(inputs, opts) {
    opts = opts || {};
    inputs = Array.prototype.filter.call(inputs || [], function (el) { return el && el.tagName === 'INPUT'; });
    if (!inputs.length) return null;
    if (inputs[0].dataset && inputs[0].dataset.pinpadDone === '1') return null;

    var cells = inputs.length > 1 && inputs.every(function (i) { return Number(i.getAttribute('maxlength')) === 1; });
    inputs.forEach(function (inp) {
      inp.dataset.pinpadDone = '1';
      inp.setAttribute('inputmode', 'numeric');
      inp.setAttribute('pattern', '[0-9]*');
      inp.setAttribute('autocomplete', 'off');
      inp.setAttribute('spellcheck', 'false');
      try { inp.setAttribute('enterkeyhint', 'done'); } catch (e) {}
    });

    var ui = document.createElement('div');
    ui.className = 'pinpad-ui' + (opts.accent === 'green' ? ' pp-green' : opts.accent === 'gold' ? ' pp-gold' : '');
    ui.innerHTML =
      '<div class="pinpad-top">' +
        '<button type="button" class="pinpad-show" aria-pressed="false"><span class="pp-eye">👁</span><span class="pp-label">Show PIN</span></button>' +
      '</div>' +
      '<div class="pinpad-grid" role="group" aria-label="Numeric keypad">' +
        KEYS.map(function (k) {
          var fn = k === '⌫' || k === 'CLR';
          var val = k === '⌫' ? 'back' : k === 'CLR' ? 'clear' : k;
          return '<button type="button" class="pinpad-key' + (fn ? ' pp-fn' : '') + '" data-pinpad-key="' + val + '" aria-label="' +
            (k === '⌫' ? 'Backspace' : k === 'CLR' ? 'Clear' : k) + '">' + k + '</button>';
        }).join('') +
      '</div>';

    if (opts.mount) {
      if (opts.before && opts.before.parentNode === opts.mount) opts.mount.insertBefore(ui, opts.before);
      else opts.mount.appendChild(ui);
    } else {
      var parent = inputs[0].parentNode;
      if (parent && parent.parentNode) parent.parentNode.insertBefore(ui, parent.nextSibling);
      else if (parent) parent.appendChild(ui);
    }

    var active = inputs[0];
    Array.prototype.forEach.call(inputs, function (inp) {
      inp.addEventListener('focus', function () { active = inp; });
      inp.addEventListener('click', function () { active = inp; });
      /* keep keyboard entry clean: digits and edit keys only */
      inp.addEventListener('keydown', function (e) {
        var k = e.key;
        if (k === 'Backspace' || k === 'Tab' || k === 'Enter' || k === 'Escape' || k === 'ArrowLeft' || k === 'ArrowRight' ||
            k === 'Home' || k === 'End' || k === 'Delete' || (e.ctrlKey || e.metaKey)) return;
        if (k.length === 1 && !/[0-9]/.test(k)) e.preventDefault();
      });
      inp.addEventListener('input', function () {
        if (cells || opts.digitsOnly === false) return;
        var digits = String(inp.value || '').replace(/\D/g, '');
        if (digits !== inp.value) { inp.value = digits; fire(inp); }
      });
    });

    function firstEmptyCell() {
      for (var i = 0; i < inputs.length; i++) if (!inputs[i].value) return inputs[i];
      return null;
    }
    function lastFilledCell() {
      for (var i = inputs.length - 1; i >= 0; i--) if (inputs[i].value) return inputs[i];
      return null;
    }
    function typeDigit(d) {
      if (cells) {
        var target = firstEmptyCell();
        if (!target) return;
        target.value = d;
        fire(target);
        var next = inputs[inputs.indexOf(target) + 1];
        if (next) setTimeout(function () { try { next.focus(); } catch (e) {} }, 0);
        return;
      }
      var inp = (document.activeElement && inputs.indexOf(document.activeElement) !== -1) ? document.activeElement : active;
      if (!inp) inp = inputs[0];
      inp.focus();
      var max = Number(inp.getAttribute('maxlength')) || 12;
      if (String(inp.value || '').length >= max) return;
      inp.value = String(inp.value || '') + d;
      fire(inp);
    }
    function backspace() {
      if (cells) {
        var target = lastFilledCell();
        if (!target) { if (inputs[0].focus) inputs[0].focus(); return; }
        target.value = '';
        fire(target);
        try { target.focus(); } catch (e) {}
        return;
      }
      var inp = (document.activeElement && inputs.indexOf(document.activeElement) !== -1) ? document.activeElement : active;
      if (!inp) inp = inputs[0];
      inp.focus();
      inp.value = String(inp.value || '').slice(0, -1);
      fire(inp);
    }
    function clearAll() {
      inputs.forEach(function (inp) { inp.value = ''; fire(inp); });
      try { inputs[0].focus(); } catch (e) {}
    }

    ui.querySelector('.pinpad-grid').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-pinpad-key]') : null;
      if (!btn) return;
      e.preventDefault();
      var k = btn.getAttribute('data-pinpad-key');
      if (k === 'back') backspace();
      else if (k === 'clear') clearAll();
      else typeDigit(k);
    });

    var toggle = ui.querySelector('.pinpad-show');
    var label = ui.querySelector('.pp-label');
    var eye = ui.querySelector('.pp-eye');
    toggle.addEventListener('click', function () {
      var show = inputs[0].type === 'password';
      inputs.forEach(function (inp) { inp.type = show ? 'text' : 'password'; });
      toggle.setAttribute('aria-pressed', show ? 'true' : 'false');
      if (label) label.textContent = show ? 'Hide PIN' : 'Show PIN';
      if (eye) eye.textContent = show ? '🙈' : '👁';
      if (!cells) { try { active.focus(); } catch (e) {} }
    });

    return ui;
  }

  function auto() {
    /* Admin gates on index.html and HTML/admin.html use #adminPinScreen with 6 cells */
    Array.prototype.forEach.call(document.querySelectorAll('#adminPinScreen'), function (row) {
      var list = row.querySelectorAll('input');
      if (!list.length) return;
      var ui = enhance(list, { accent: 'green' });
      /* admin.html keeps the PIN row hidden until the data link is ready */
      if (ui && row.style && row.style.display === 'none') ui.style.display = 'none';
    });
  }

  window.FardinPinPad = { enhance: enhance, auto: auto };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(auto, 0); });
  else setTimeout(auto, 0);
})();
