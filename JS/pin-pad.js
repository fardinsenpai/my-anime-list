/* ==========================================================================
   FARDIN PIN PAD — shared helper for PIN inputs
   - sets numeric inputmode/keyboard hints on every PIN field
   - types with the normal device keyboard (no on-screen keypad)
   - adds a "Show PIN" toggle (switches the field between hidden and text)
   Works for one-field PINs and for 6 single-digit cell PINs.
   Usage: FardinPinPad.enhance([input, ...], { mount, before, accent })
   ========================================================================== */
(function () {
  'use strict';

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
