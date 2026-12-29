/* ==========================================================================
   FARDIN HOW-TO-ANIM — 2D animated step-by-step "How to Play"
   --------------------------------------------------------------------------
   Every game gets its own auto-playing animation on a black (#000) canvas
   with neon accents. Steps play in sequence and loop:
     - Tic-Tac-Toe: tap/place mark -> win line -> draw -> win banner
     - every other game uses scenes that match its real mechanics
       (no Tic-Tac-Toe text or copy is used on other games)
   All timers use requestAnimationFrame. The loop stops itself when the
   canvas leaves the page, and stop()/stopAll() clear the frame for modals.

   API:
     FardinHowTo.mount(container, gameKey, { captions: [..], accent: '#hex' })
     FardinHowTo.stop(container)
     FardinHowTo.stopAll()
   ========================================================================== */
(function () {
  'use strict';
  var W = 640, H = 360;
  var STEP_MS = 2700, GAP_MS = 420;
  var running = [];

  /* ---------------- tiny draw helpers ---------------- */
  function hexA(hex, a) {
    var h = String(hex || '#00f2fe').replace('#', '');
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    var n = parseInt(h, 16);
    if (isNaN(n)) return 'rgba(0,242,254,' + a + ')';
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function ease(p) { return p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.pow(1 - p, 3); }
  function clamp01(p) { return p < 0 ? 0 : p > 1 ? 1 : p; }
  function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function txt(c, s, x, y, size, color, align, weight, font) {
    c.font = (weight || 700) + ' ' + size + 'px ' + (font || "'Orbitron','Rajdhani',sans-serif");
    c.fillStyle = color;
    c.textAlign = align || 'center';
    c.textBaseline = 'middle';
    c.fillText(s, x, y);
  }
  function glowOn(c, color, blur) { c.shadowColor = color; c.shadowBlur = blur || 14; }
  function glowOff(c) { c.shadowBlur = 0; c.shadowColor = 'transparent'; }
  function check(c, x, y, r, p) {
    if (p <= 0) return;
    c.save();
    c.globalAlpha = clamp01(p * 2);
    glowOn(c, '#22ff88', 16);
    c.strokeStyle = '#22ff88'; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(x - r * 0.42, y + r * 0.02);
    c.lineTo(x - r * 0.08, y + r * 0.36);
    c.lineTo(x + r * 0.48, y - r * 0.32);
    if (p < 1) {
      c.setLineDash([r * 2.2 * p, r * 4]);
    }
    c.stroke();
    c.restore();
  }
  function backdrop(c, ac) {
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    var g = c.createRadialGradient(W / 2, -30, 10, W / 2, -30, W * 0.78);
    g.addColorStop(0, hexA(ac, 0.2));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(255,255,255,0.035)'; c.lineWidth = 1;
    for (var x = 40; x < W; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (var y = 40; y < H; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    /* frame glow */
    c.strokeStyle = hexA(ac, 0.35); c.lineWidth = 2;
    rr(c, 8, 8, W - 16, H - 16, 16); c.stroke();
  }
  function scaled(c, x, y, s) { c.translate(x, y); c.scale(s, s); c.translate(-x, -y); }

  /* ============================ SCENES ============================ */

  /* typing: clue panel + answer typed out + tick */
  function scTyping(c, ac, p, sc) {
    var clueLines = sc.clue || ['Clue appears here'];
    var box = { x: 90, y: 58, w: 460, h: 92 };
    c.save();
    glowOn(c, ac, 12);
    c.fillStyle = 'rgba(0,0,0,0.7)';
    rr(c, box.x, box.y, box.w, box.h, 14); c.fill();
    c.strokeStyle = hexA(ac, 0.65); c.lineWidth = 2; rr(c, box.x, box.y, box.w, box.h, 14); c.stroke();
    glowOff(c);
    txt(c, (sc.tag || 'CLUE').toUpperCase(), box.x + box.w / 2, box.y + 18, 10, hexA(ac, 0.9), 'center', 800);
    /* simple 1-2 line clue */
    clueLines.forEach(function (line, i) {
      txt(c, line, box.x + box.w / 2, box.y + 44 + i * 22, 16, '#e8faff', 'center', 700, "'Rajdhani',sans-serif");
    });
    c.restore();

    /* answer box */
    var ans = String(sc.answer || 'ANSWER');
    var typed = ans.slice(0, Math.floor(seg(p, 0.12, 0.72) * ans.length + 0.001));
    var ax = 130, ay = 190, aw = 380, ah = 58;
    c.fillStyle = '#05070b';
    rr(c, ax, ay, aw, ah, 12); c.fill();
    c.strokeStyle = p > 0.78 ? '#22ff88' : hexA(ac, 0.55); c.lineWidth = 2;
    rr(c, ax, ay, aw, ah, 12); c.stroke();
    txt(c, typed, ax + aw / 2, ay + ah / 2 + 1, 22, '#f2fcff', 'center', 800);
    if (p < 0.75 && Math.floor(p * 8) % 2 === 0) {
      c.fillStyle = ac;
      c.fillRect(ax + aw / 2 + (typed.length * 8), ay + 16, 2, 26);
    }
    check(c, 540, ay + ah / 2, 24, seg(p, 0.78, 0.95));
    /* progress bar */
    var bw = 220, bx = (W - bw) / 2, by = 286;
    c.fillStyle = 'rgba(255,255,255,0.12)'; rr(c, bx, by, bw, 8, 4); c.fill();
    glowOn(c, ac, 10);
    c.fillStyle = ac; rr(c, bx, by, bw * clamp01(p), 8, 4); c.fill();
    glowOff(c);
  }

  /* choose: question + option buttons; correct option highlights */
  function scChoose(c, ac, p, sc) {
    txt(c, sc.q || 'Pick the right answer', W / 2, 58, 18, '#f2fcff', 'center', 800);
    var opts = sc.opts || ['A', 'B', 'C', 'D'];
    var cols = opts.length > 2 ? 2 : 1;
    var ow = cols === 2 ? 200 : 340, oh = 58, gx = 20, gy = 18;
    var totalW = cols * ow + (cols - 1) * gx;
    var sx = (W - totalW) / 2, sy = 110;
    opts.forEach(function (label, i) {
      var col = i % cols, row = Math.floor(i / cols);
      var x = sx + col * (ow + gx), y = sy + row * (oh + gy);
      var picked = p > 0.55 && i === (sc.pick == null ? 0 : sc.pick);
      var pulse = picked ? 0.6 + 0.4 * Math.sin((p - 0.55) * 18) : 0;
      c.save();
      if (picked) glowOn(c, '#22ff88', 16 + pulse * 8);
      c.fillStyle = picked ? 'rgba(34,255,136,0.16)' : 'rgba(255,255,255,0.04)';
      rr(c, x, y, ow, oh, 13); c.fill();
      c.strokeStyle = picked ? '#22ff88' : hexA(ac, 0.45); c.lineWidth = 2;
      rr(c, x, y, ow, oh, 13); c.stroke();
      glowOff(c);
      txt(c, label, x + ow / 2, y + oh / 2 + 1, 17, picked ? '#b7ffd8' : '#dffaff', 'center', 700, "'Rajdhani',sans-serif");
      if (picked) txt(c, '✓', x + ow - 20, y + oh / 2, 18, '#22ff88', 'center', 900);
      c.restore();
    });
    if (sc.foot) txt(c, sc.foot, W / 2, 318, 13, hexA(ac, 0.85), 'center', 700, "'Rajdhani',sans-serif");
  }

  /* tic-tac-toe style 3x3 marks: place, win line, draw, win banner */
  function scMark(c, ac, p, sc) {
    var gx = W / 2 - 108, gy = 46, gs = 216, cell = gs / 3;
    c.save();
    glowOn(c, ac, 10);
    c.strokeStyle = hexA(ac, 0.8); c.lineWidth = 3; c.lineCap = 'round';
    for (var i = 1; i < 3; i++) {
      c.beginPath(); c.moveTo(gx + i * cell, gy); c.lineTo(gx + i * cell, gy + gs); c.stroke();
      c.beginPath(); c.moveTo(gx, gy + i * cell); c.lineTo(gx + gs, gy + i * cell); c.stroke();
    }
    glowOff(c);
    var moves = sc.moves || [];
    var per = 0.7 / Math.max(1, moves.length);
    moves.forEach(function (m, i) {
      var k = seg(p, i * per, i * per + per * 0.9);
      if (k <= 0) return;
      var idx = m[0], mark = m[1];
      var cx = gx + (idx % 3) * cell + cell / 2;
      var cy = gy + Math.floor(idx / 3) * cell + cell / 2;
      c.save();
      c.globalAlpha = clamp01(k * 1.6);
      var s = 0.6 + 0.4 * ease(k);
      c.translate(cx, cy); c.scale(s, s);
      if (mark === 'X') {
        glowOn(c, '#00f2fe', 12);
        c.strokeStyle = '#00f2fe'; c.lineWidth = 6; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-26, -26); c.lineTo(26, 26); c.stroke();
        c.beginPath(); c.moveTo(26, -26); c.lineTo(-26, 26); c.stroke();
      } else {
        glowOn(c, '#f093fb', 12);
        c.strokeStyle = '#f093fb'; c.lineWidth = 6;
        c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); c.stroke();
      }
      glowOff(c);
      c.restore();
    });
    /* win line */
    if (sc.win && p > 0.72) {
      var a = sc.win[0], b = sc.win[2];
      var x1 = gx + (a % 3) * cell + cell / 2, y1 = gy + Math.floor(a / 3) * cell + cell / 2;
      var x2 = gx + (b % 3) * cell + cell / 2, y2 = gy + Math.floor(b / 3) * cell + cell / 2;
      var lp = seg(p, 0.72, 0.95);
      c.save();
      glowOn(c, '#22ff88', 20);
      c.strokeStyle = '#22ff88'; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 + (x2 - x1) * lp, y1 + (y2 - y1) * lp); c.stroke();
      c.restore();
      if (lp > 0.9) txt(c, 'WIN LINE!', W / 2, 300, 16, '#22ff88', 'center', 900);
    }
    if (sc.draw && p > 0.72) {
      var da = seg(p, 0.72, 0.9);
      c.save(); c.globalAlpha = da;
      txt(c, 'DRAW', W / 2, 300, 26, '#ffd700', 'center', 900);
      c.restore();
    }
    if (sc.banner && p > 0.55) {
      var bp = ease(seg(p, 0.55, 0.8));
      c.save();
      c.globalAlpha = bp;
      scaled(c, W / 2, 300, 0.7 + 0.3 * bp);
      glowOn(c, '#ffd700', 20);
      txt(c, sc.banner, W / 2, 300, 26, '#ffd700', 'center', 900);
      glowOff(c);
      c.restore();
    }
    c.restore();
  }

  /* connect-four drop grid (Quad Seal) */
  function scDrop(c, ac, p, sc) {
    var cols = 7, rows = 6, cw = 40, ch = 38;
    var gx = W / 2 - (cols * cw) / 2, gy = 66;
    c.save();
    glowOn(c, ac, 10);
    c.fillStyle = 'rgba(0,0,0,0.72)';
    rr(c, gx - 14, gy - 34, cols * cw + 28, rows * ch + 48, 16); c.fill();
    c.strokeStyle = hexA(ac, 0.65); c.lineWidth = 2;
    rr(c, gx - 14, gy - 34, cols * cw + 28, rows * ch + 48, 16); c.stroke();
    glowOff(c);
    for (var r = 0; r < rows; r++) {
      for (var col = 0; col < cols; col++) {
        c.fillStyle = 'rgba(255,255,255,0.06)';
        c.beginPath(); c.arc(gx + col * cw + cw / 2, gy + r * ch + ch / 2, 13, 0, Math.PI * 2); c.fill();
      }
    }
    var moves = sc.moves || [];
    var per = 0.78 / Math.max(1, moves.length);
    moves.forEach(function (m, i) {
      var k = seg(p, i * per, i * per + per * 0.9);
      if (k <= 0) return;
      var col = m[0], row = m[1], who = m[2] || 0;
      var dx = gx + col * cw + cw / 2;
      var targetY = gy + row * ch + ch / 2;
      var startY = gy - 24;
      var y = startY + (targetY - startY) * ease(k);
      var colr = who === 0 ? '#00f2fe' : '#ff4d8a';
      c.save();
      glowOn(c, colr, 10);
      c.fillStyle = colr;
      c.beginPath(); c.arc(dx, y, 13, 0, Math.PI * 2); c.fill();
      c.restore();
    });
    if (sc.win && p > 0.8) {
      var pts = sc.win.map(function (m) { return [gx + m[0] * cw + cw / 2, gy + m[1] * ch + ch / 2]; });
      glowOn(c, '#ffd700', 18);
      c.strokeStyle = '#ffd700'; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      for (var q = 1; q < pts.length; q++) c.lineTo(pts[q][0], pts[q][1]);
      c.stroke();
      glowOff(c);
      txt(c, 'FOUR IN A ROW!', W / 2, 30, 16, '#ffd700', 'center', 900);
    }
    c.restore();
  }

  /* memory / flip pairs grid */
  function scPairs(c, ac, p, sc) {
    var cols = 4, rows = 3, cw = 66, ch = 82, gx = 20, gy = 22;
    var totalW = cols * cw + (cols - 1) * gx, totalH = rows * ch + (rows - 1) * gy;
    var sx = (W - totalW) / 2, sy = 42;
    var order = sc.order || [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5];
    var openPairs = Math.floor(p * 4.2);
    for (var i = 0; i < cols * rows; i++) {
      var x = sx + (i % cols) * (cw + gx), y = sy + Math.floor(i / cols) * (ch + gy);
      var flipped = order[i] === openPairs || order[i] === openPairs - 1;
      var face = sc.faces || ['🍥', '⚔', '🔥', '🌙', '👑', '⭐'];
      c.save();
      if (flipped) glowOn(c, '#22ff88', 12); else glowOn(c, ac, 8);
      c.fillStyle = flipped ? 'rgba(34,255,136,0.14)' : 'rgba(0,242,254,0.1)';
      rr(c, x, y, cw, ch, 11); c.fill();
      c.strokeStyle = flipped ? '#22ff88' : hexA(ac, 0.6); c.lineWidth = 2;
      rr(c, x, y, cw, ch, 11); c.stroke();
      glowOff(c);
      if (flipped) txt(c, face[order[i] % face.length], x + cw / 2, y + ch / 2, 28, '#fff');
      else txt(c, '?', x + cw / 2, y + ch / 2, 26, hexA(ac, 0.8), 'center', 900);
      c.restore();
    }
  }

  /* order tiles: shuffled items slide into correct order */
  function scSequence(c, ac, p, sc) {
    var items = sc.items || ['A', 'B', 'C', 'D'];
    var per = 0.62;
    var moved = ease(seg(p, 0.28, per));
    var ok = p > per + 0.05;
    var slotW = 118, gap = 12;
    var total = items.length * slotW + (items.length - 1) * gap;
    var sx = (W - total) / 2, y = 126, h = 74;
    var perm = sc.perm || items.map(function (_x, i) { return (i * 2 + 1) % items.length; });
    /* draw BASE slots */
    items.forEach(function (it, i) {
      var x = sx + i * (slotW + gap);
      c.fillStyle = 'rgba(255,255,255,0.035)';
      rr(c, x, y, slotW, h, 13); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1.5;
      rr(c, x, y, slotW, h, 13); c.stroke();
    });
    items.forEach(function (it, i) {
      var home = perm[i];
      var fromX = sx + i * (slotW + gap);
      var toX = sx + home * (slotW + gap);
      var x = fromX + (toX - fromX) * moved;
      c.save();
      glowOn(c, ok ? '#22ff88' : ac, ok ? 16 : 10);
      c.fillStyle = ok ? 'rgba(34,255,136,0.16)' : 'rgba(0,242,254,0.13)';
      rr(c, x, y, slotW, h, 13); c.fill();
      c.strokeStyle = ok ? '#22ff88' : hexA(ac, 0.75); c.lineWidth = 2.4;
      rr(c, x, y, slotW, h, 13); c.stroke();
      glowOff(c);
      txt(c, it, x + slotW / 2, y + h / 2 + 1, 15, '#f2fcff', 'center', 800, "'Rajdhani',sans-serif");
      c.restore();
    });
    txt(c, sc.hint || 'Put the pieces in the right order', W / 2, 70, 16, hexA(ac, 0.95), 'center', 800);
    if (ok) check(c, W / 2, 264, 26, seg(p, per + 0.1, per + 0.3));
    if (sc.foot) txt(c, sc.foot, W / 2, 318, 13, '#9fe8ff', 'center', 700, "'Rajdhani',sans-serif");
  }

  /* two-card VS bracket (tournament / power) */
  function scBracket(c, ac, p, sc) {
    var names = sc.names || ['ANIME A', 'ANIME B'];
    var choose = sc.pick == null ? 0 : sc.pick;
    var cardW = 190, cardH = 180;
    var y = 80;
    names.forEach(function (nm, i) {
      var x = i === 0 ? 70 : W - 70 - cardW;
      var win = p > 0.58 && i === choose;
      c.save();
      if (win) glowOn(c, '#ffd700', 20); else glowOn(c, ac, 8);
      c.fillStyle = win ? 'rgba(255,215,0,0.14)' : 'rgba(0,242,254,0.07)';
      rr(c, x, y, cardW, cardH, 16); c.fill();
      c.strokeStyle = win ? '#ffd700' : hexA(ac, 0.55); c.lineWidth = win ? 3 : 2;
      rr(c, x, y, cardW, cardH, 16); c.stroke();
      glowOff(c);
      txt(c, sc.icons ? sc.icons[i] : (i === 0 ? '⚔' : '🔥'), x + cardW / 2, y + 70, 46, '#fff');
      txt(c, nm, x + cardW / 2, y + 134, 15, '#f2fcff', 'center', 800, "'Rajdhani',sans-serif");
      if (win) {
        c.save();
        c.globalAlpha = clamp01(seg(p, 0.58, 0.72));
        txt(c, 'WINNER', x + cardW / 2, y + cardH + 22, 14, '#ffd700', 'center', 900);
        c.restore();
      }
      c.restore();
    });
    /* VS badge */
    c.save();
    glowOn(c, ac, 14);
    c.fillStyle = '#000'; c.beginPath(); c.arc(W / 2, y + cardH / 2, 30, 0, Math.PI * 2); c.fill();
    c.strokeStyle = ac; c.lineWidth = 2.4; c.beginPath(); c.arc(W / 2, y + cardH / 2, 30, 0, Math.PI * 2); c.stroke();
    glowOff(c);
    txt(c, 'VS', W / 2, y + cardH / 2 + 1, 18, ac, 'center', 900);
    txt(c, sc.stage || 'ROUND 1', W / 2, 40, 14, hexA(ac, 0.9), 'center', 800);
    c.restore();
  }

  /* timing meter: hit window, tug of war, strike, paddle-bricks */
  function scMeter(c, ac, p, sc) {
    var variant = sc.variant || 'hit';
    if (variant === 'paddle') {
      /* bricks + paddle */
      var bx = 120, by = 40, rows = 5, cols = 8, bw = 50, bh = 18;
      for (var r = 0; r < rows; r++) {
        for (var col = 0; col < cols; col++) {
          var broken = (r * cols + col) < Math.floor(p * 26);
          if (broken) continue;
          var strong = r < 2, hard = r === 0 || (r === 1 && col % 3 === 0);
          c.fillStyle = hard ? '#555' : strong ? '#f093fb' : '#00f2fe';
          glowOn(c, c.fillStyle, 6);
          rr(c, bx + col * (bw + 6), by + r * (bh + 8), bw, bh, 5); c.fill();
        }
      }
      glowOff(c);
      var px = W / 2 + Math.sin(p * 9) * 120;
      glowOn(c, ac, 12);
      c.fillStyle = ac; rr(c, px - 48, 286, 96, 12, 6); c.fill();
      c.fillStyle = '#ffd700'; c.beginPath(); c.arc(W / 2 + Math.sin(p * 16) * 60, 286 - (p * 180) % 190 - 20, 8, 0, Math.PI * 2); c.fill();
      glowOff(c);
      txt(c, 'MOVE THE PADDLE · BREAK SEALS · GUARD THE LANE', W / 2, 334, 11, hexA(ac, 0.85), 'center', 800);
      return;
    }
    if (variant === 'tug') {
      var left = 0.5 - 0.32 * ease(seg(p, 0.1, 0.9)) + Math.sin(p * 22) * 0.015;
      c.save();
      glowOn(c, ac, 10);
      c.fillStyle = 'rgba(255,255,255,0.08)'; rr(c, 90, 136, 460, 20, 10); c.fill();
      c.fillStyle = '#00f2fe'; rr(c, 90, 136, 460 * 0.42, 20, 10); c.fill();
      c.fillStyle = '#ff4d8a'; rr(c, 90 + 460 * 0.58, 136, 460 * 0.42, 20, 10); c.fill();
      /* tug knot */
      var kx = 90 + 460 * clamp01(left);
      glowOn(c, '#ffd700', 16);
      c.fillStyle = '#ffd700'; c.beginPath(); c.arc(kx, 146, 16, 0, Math.PI * 2); c.fill();
      glowOff(c);
      txt(c, 'YOU', 132, 110, 15, '#9bf6ff', 'center', 900);
      txt(c, 'RIVAL', W - 132, 110, 15, '#ffb0c8', 'center', 900);
      /* tap markers */
      var tapN = Math.floor(p * 9);
      for (var i = 0; i < tapN; i++) {
        c.globalAlpha = 0.35 + 0.4 * (i % 2);
        txt(c, 'TAP', 100 + (i % 2) * 46, 206 + Math.floor(i / 2) * 22, 12, ac, 'center', 800);
      }
      c.restore();
      txt(c, 'TAP FAST · PULL THE METER PAST THE RIVAL LINE', W / 2, 300, 12, hexA(ac, 0.9), 'center', 800);
      return;
    }
    if (variant === 'strike') {
      var strike = p > 0.45 && p < 0.68;
      c.save();
      glowOn(c, strike ? '#ffd700' : ac, strike ? 26 : 8);
      c.fillStyle = strike ? 'rgba(255,215,0,0.24)' : 'rgba(0,242,254,0.08)';
      c.beginPath(); c.arc(W / 2, 158, 76, 0, Math.PI * 2); c.fill();
      c.strokeStyle = strike ? '#ffd700' : hexA(ac, 0.6); c.lineWidth = 3;
      c.beginPath(); c.arc(W / 2, 158, 76, 0, Math.PI * 2); c.stroke();
      glowOff(c);
      txt(c, strike ? 'STRIKE!' : 'WAIT…', W / 2, 159, strike ? 26 : 20, strike ? '#ffd700' : '#9fe8ff', 'center', 900);
      if (p > 0.68) {
        c.save(); c.globalAlpha = clamp01(seg(p, 0.68, 0.78));
        txt(c, 'TAP NOW', W / 2, 252, 16, '#22ff88', 'center', 900);
        c.restore();
      }
      txt(c, 'EARLY TAP = LOST ROUND', W / 2, 306, 12, '#ff8aa8', 'center', 800);
      c.restore();
      return;
    }
    /* hit window meter (Duel Rush) */
    var zoneA = 0.62, zoneB = 0.78;
    var barX = 110, barY = 156, barW = 420, barH = 26;
    c.save();
    glowOn(c, ac, 8);
    c.fillStyle = 'rgba(255,255,255,0.08)'; rr(c, barX, barY, barW, barH, 13); c.fill();
    c.fillStyle = 'rgba(34,255,136,0.25)';
    rr(c, barX + barW * zoneA, barY, barW * (zoneB - zoneA), barH, 8); c.fill();
    c.strokeStyle = '#22ff88'; c.lineWidth = 2;
    rr(c, barX + barW * zoneA, barY, barW * (zoneB - zoneA), barH, 8); c.stroke();
    var mp = 0.08 + 0.9 * ((p * 1.25) % 1);
    var inZone = mp >= zoneA && mp <= zoneB;
    c.fillStyle = inZone ? '#ffd700' : '#fff';
    glowOn(c, inZone ? '#ffd700' : ac, 16);
    c.beginPath(); c.arc(barX + barW * mp, barY + barH / 2, 15, 0, Math.PI * 2); c.fill();
    glowOff(c);
    txt(c, 'POWER BAR', barX, barY - 26, 12, hexA(ac, 0.9), 'left', 800);
    if (inZone) txt(c, 'HIT!', W / 2, 232, 26, '#ffd700', 'center', 900);
    else txt(c, 'press HIT in the green window', W / 2, 232, 15, '#9fe8ff', 'center', 700, "'Rajdhani',sans-serif");
    txt(c, sc.foot || 'PERFECT HIT SCORES · MISS DOES NOT', W / 2, 300, 12, hexA(ac, 0.85), 'center', 800);
    c.restore();
  }

  /* race track 1..80 (Relic Dash) with boost tiles */
  function scTrack(c, ac, p, sc) {
    var x0 = 54, x1 = W - 54, y = 176;
    var boosts = [2, 9, 19, 26, 35, 42, 51, 58, 67, 74];
    c.save();
    glowOn(c, ac, 10);
    c.fillStyle = 'rgba(255,255,255,0.07)'; rr(c, x0, y, x1 - x0, 18, 9); c.fill();
    c.strokeStyle = hexA(ac, 0.5); c.lineWidth = 1.5; rr(c, x0, y, x1 - x0, 18, 9); c.stroke();
    glowOff(c);
    boosts.forEach(function (n) {
      var bx = x0 + ((n - 1) / 79) * (x1 - x0);
      c.fillStyle = '#ffd700'; c.beginPath(); c.arc(bx, y + 9, 4, 0, Math.PI * 2); c.fill();
    });
    var s1 = 0.02 + 0.86 * ease(seg(p, 0.08, 0.85));
    var s2 = 0.02 + 0.7 * ease(seg(p, 0.2, 0.9));
    var p1x = x0 + s1 * (x1 - x0), p2x = x0 + s2 * (x1 - x0);
    glowOn(c, '#00f2fe', 14);
    c.fillStyle = '#00f2fe'; c.beginPath(); c.arc(p1x, y - 18, 12, 0, Math.PI * 2); c.fill();
    glowOff(c);
    glowOn(c, '#ff4d8a', 14);
    c.fillStyle = '#ff4d8a'; c.beginPath(); c.arc(p2x, y + 38, 12, 0, Math.PI * 2); c.fill();
    glowOff(c);
    txt(c, 'YOU', p1x, y - 42, 12, '#9bf6ff', 'center', 800);
    txt(c, 'RIVAL', p2x, y + 62, 12, '#ffb0c8', 'center', 800);
    /* cards at bottom */
    var cards = sc.cards || ['+4', '+2', 'SWAP'];
    cards.forEach(function (t, i) {
      var cx = 150 + i * 118, cy = 274, activeCard = Math.floor(p * 3) % 3 === i;
      c.save();
      if (activeCard) glowOn(c, '#ffd700', 16);
      c.fillStyle = activeCard ? 'rgba(255,215,0,0.16)' : 'rgba(255,255,255,0.05)';
      rr(c, cx, cy, 92, 48, 11); c.fill();
      c.strokeStyle = activeCard ? '#ffd700' : hexA(ac, 0.5); c.lineWidth = 2;
      rr(c, cx, cy, 92, 48, 11); c.stroke();
      glowOff(c);
      txt(c, t, cx + 46, cy + 25, 15, activeCard ? '#ffd700' : '#dffaff', 'center', 900);
      c.restore();
    });
    txt(c, 'TILES 1 → 80', W / 2, 46, 16, hexA(ac, 0.95), 'center', 900);
    c.restore();
  }

  /* 9x9 board variants: sudoku, rune blocks, frame slide, tenfold numbers */
  function scSudoku(c, ac, p, sc) {
    var variant = sc.variant || 'sudoku';
    if (variant === 'ten') {
      var cols = 6, rows = 5, cell = 46, gx = 46, gy = 62;
      var sx = (W - cols * cell) / 2, sy = gy;
      var matched = Math.floor(seg(p, 0.2, 0.85) * 3);
      var pairIdx = sc.pair || [2, 8, 15, 22];
      for (var r = 0; r < rows; r++) {
        for (var col = 0; col < cols; col++) {
          var i = r * cols + col;
          var x = sx + col * cell, y = sy + r * cell;
          var num = ((i * 7 + 3) % 9) + 1;
          var hot = matched > 0 && pairIdx.indexOf(i) !== -1 && ((i === pairIdx[0] || i === pairIdx[1]) && p < 0.55 || (i === pairIdx[2] || i === pairIdx[3]) && p >= 0.55);
          c.save();
          if (hot) glowOn(c, '#22ff88', 14);
          c.fillStyle = hot ? 'rgba(34,255,136,0.2)' : 'rgba(255,255,255,0.05)';
          rr(c, x + 2, y + 2, cell - 4, cell - 4, 7); c.fill();
          c.strokeStyle = hot ? '#22ff88' : hexA(ac, 0.35); c.lineWidth = 1.5;
          rr(c, x + 2, y + 2, cell - 4, cell - 4, 7); c.stroke();
          glowOff(c);
          txt(c, String(num), x + cell / 2, y + cell / 2 + 1, 19, hot ? '#b7ffd8' : '#f2fcff', 'center', 900);
          c.restore();
        }
      }
      txt(c, 'PAIRS EQUAL OR SUM TO 10', W / 2, 34, 13, hexA(ac, 0.9), 'center', 800);
      return;
    }
    if (variant === 'frame') {
      var n = 3, cell2 = 74, sx2 = (W - n * cell2) / 2, sy2 = 74;
      var tiles = [0, 1, 2, 3, 5, 6, 7, 4]; /* last is the gap */
      var slide = Math.floor(seg(p, 0.15, 0.85) * 3);
      for (var i2 = 0; i2 < 9; i2++) {
        var x2 = sx2 + (i2 % n) * cell2, y2 = sy2 + Math.floor(i2 / n) * cell2;
        var empty = (i2 === 8 - slide);
        c.save();
        if (empty) {
          c.fillStyle = 'rgba(255,255,255,0.03)';
          rr(c, x2 + 3, y2 + 3, cell2 - 6, cell2 - 6, 8); c.fill();
        } else {
          glowOn(c, ac, 8);
          c.fillStyle = 'rgba(0,242,254,0.12)';
          rr(c, x2 + 3, y2 + 3, cell2 - 6, cell2 - 6, 8); c.fill();
          c.strokeStyle = hexA(ac, 0.6); c.lineWidth = 2; rr(c, x2 + 3, y2 + 3, cell2 - 6, cell2 - 6, 8); c.stroke();
          glowOff(c);
          /* mini picture pieces */
          c.fillStyle = ['#ffd700', '#f093fb', '#00f2fe'][i2 % 3];
          c.globalAlpha = 0.75;
          rr(c, x2 + 16, y2 + 16, cell2 - 32, cell2 - 32, 5); c.fill();
          c.globalAlpha = 1;
          txt(c, String(i2 + 1), x2 + cell2 / 2, y2 + cell2 / 2 + 1, 17, '#04121a', 'center', 900);
        }
        c.restore();
      }
      txt(c, 'SLIDE A TILE NEXT TO THE GAP', W / 2, 40, 14, hexA(ac, 0.9), 'center', 800);
      return;
    }
    if (variant === 'rune') {
      /* 9x9 with a 3x3 coloured piece placed */
      var gsize = 252, gx3 = (W - gsize) / 2 - 100, gy3 = 56, c3 = gsize / 9;
      c.save();
      glowOn(c, ac, 8);
      c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1;
      for (var k = 0; k <= 9; k++) {
        c.beginPath(); c.moveTo(gx3 + k * c3, gy3); c.lineTo(gx3 + k * c3, gy3 + gsize); c.stroke();
        c.beginPath(); c.moveTo(gx3, gy3 + k * c3); c.lineTo(gx3 + gsize, gy3 + k * c3); c.stroke();
      }
      glowOff(c);
      c.strokeStyle = hexA(ac, 0.7); c.lineWidth = 2.5;
      rr(c, gx3 - 2, gy3 - 2, gsize + 4, gsize + 4, 6); c.stroke();
      var placeR = 3, placeC = 3;
      c.fillStyle = ['rgba(255,215,0,0.55)', 'rgba(0,242,254,0.55)', 'rgba(240,147,251,0.55)'];
      for (var r3 = 0; r3 < 3; r3++) {
        for (var c3i = 0; c3i < 3; c3i++) {
          c.fillStyle = ['#ffd700', '#00f2fe', '#f093fb'][(r3 * 3 + c3i) % 3];
          c.globalAlpha = 0.5;
          rr(c, gx3 + (placeR + r3) * c3 + 2, gy3 + (placeC + c3i) * c3 + 2, c3 - 4, c3 - 4, 4); c.fill();
        }
      }
      c.globalAlpha = 1;
      /* piece tray */
      var px2 = 440, py2 = 120;
      for (var t = 0; t < 3; t++) {
        var tg = p > t * 0.25;
        c.save(); if (tg) glowOn(c, ac, 10);
        c.fillStyle = 'rgba(255,255,255,0.05)'; rr(c, px2, py2 + t * 62, 92, 48, 10); c.fill();
        c.strokeStyle = tg ? ac : 'rgba(255,255,255,0.2)'; c.lineWidth = 2; rr(c, px2, py2 + t * 62, 92, 48, 10); c.stroke();
        c.restore();
        c.fillStyle = ['#ffd700', '#00f2fe', '#f093fb'][t];
        rr(c, px2 + 30, py2 + t * 62 + 12, 32, 24, 4); c.fill();
      }
      txt(c, 'PLACE A RUNE PIECE ON THE 9×9 GRID', W / 2, 34, 13, hexA(ac, 0.9), 'center', 800);
      txt(c, 'CLEAR ROWS · COLUMNS · 3×3 REGIONS', W / 2, 278, 13, '#ffd700', 'center', 800);
      c.restore();
      return;
    }
    /* classic sudoku */
    var gs = 252, gx4 = (W - gs) / 2, gy4 = 48, cell4 = gs / 9;
    c.save();
    glowOn(c, ac, 8);
    c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = 1;
    for (var k2 = 0; k2 <= 9; k2++) {
      c.beginPath(); c.moveTo(gx4 + k2 * cell4, gy4); c.lineTo(gx4 + k2 * cell4, gy4 + gs); c.stroke();
      c.beginPath(); c.moveTo(gx4, gy4 + k2 * cell4); c.lineTo(gx4 + gs, gy4 + k2 * cell4); c.stroke();
    }
    glowOff(c);
    c.strokeStyle = hexA(ac, 0.8); c.lineWidth = 2.4;
    for (var b = 0; b <= 3; b++) {
      c.beginPath(); c.moveTo(gx4 + b * cell4 * 3, gy4); c.lineTo(gx4 + b * cell4 * 3, gy4 + gs); c.stroke();
      c.beginPath(); c.moveTo(gx4, gy4 + b * cell4 * 3); c.lineTo(gx4 + gs, gy4 + b * cell4 * 3); c.stroke();
    }
    var givens = sc.givens || [[0, 0, 5], [0, 1, 3], [0, 4, 7], [1, 0, 6], [1, 3, 1], [2, 2, 9], [3, 1, 2], [4, 4, 8]];
    givens.forEach(function (g) {
      txt(c, String(g[2]), gx4 + g[1] * cell4 + cell4 / 2, gy4 + g[0] * cell4 + cell4 / 2 + 1, 16, '#dffaff', 'center', 800);
    });
    /* selected cell */
    var sr = sc.selRow == null ? 4 : sc.selRow, scol = sc.selCol == null ? 2 : sc.selCol;
    var sx4 = gx4 + scol * cell4, sy4 = gy4 + sr * cell4;
    c.strokeStyle = '#ffd700'; c.lineWidth = 2.4; rr(c, sx4 + 1, sy4 + 1, cell4 - 2, cell4 - 2, 4); c.stroke();
    if (p > 0.45) txt(c, String(sc.digit || 4), sx4 + cell4 / 2, sy4 + cell4 / 2 + 1, 17, '#ffd700', 'center', 900);
    /* hearts */
    var hearts = 3 - (p > 0.72 ? 1 : 0);
    for (var h = 0; h < 3; h++) {
      txt(c, h < hearts ? '❤' : '♡', gx4 + gs + 34, 110 + h * 36, 24, h < hearts ? '#ff4d6d' : 'rgba(255,255,255,0.25)', 'center', 700, "'Rajdhani',sans-serif");
    }
    txt(c, 'ROW · COLUMN · 3×3 BOX: 1–9 ONCE', W / 2, 326, 12, hexA(ac, 0.85), 'center', 800);
    c.restore();
  }

  /* dice roll + hold + score rows (Fate Dice) */
  function scDice(c, ac, p, sc) {
    var vals = [2, 5, 4, 6, 1];
    var rand = Math.floor(p * 22);
    for (var i = 0; i < 5; i++) {
      var held = i < 2 && p > 0.3;
      var x = 82 + i * 98, y = 78, s = 68;
      var v = held ? (i === 0 ? 3 : 6) : (vals[i] + rand + i) % 6 + 1;
      c.save();
      glowOn(c, held ? '#ffd700' : ac, held ? 16 : 8);
      c.fillStyle = held ? 'rgba(255,215,0,0.12)' : 'rgba(0,242,254,0.08)';
      rr(c, x, y, s, s, 14); c.fill();
      c.strokeStyle = held ? '#ffd700' : hexA(ac, 0.6); c.lineWidth = 2.4;
      rr(c, x, y, s, s, 14); c.stroke();
      glowOff(c);
      /* pips */
      var pipMap = { 1: [[.5, .5]], 2: [[.28, .28], [.72, .72]], 3: [[.28, .28], [.5, .5], [.72, .72]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], 5: [[.28, .28], [.72, .28], [.5, .5], [.28, .72], [.72, .72]], 6: [[.28, .28], [.72, .28], [.28, .5], [.72, .5], [.28, .72], [.72, .72]] };
      (pipMap[v] || []).forEach(function (pt) {
        c.fillStyle = held ? '#ffd700' : '#e8faff';
        c.beginPath(); c.arc(x + pt[0] * s, y + pt[1] * s, 5.5, 0, Math.PI * 2); c.fill();
      });
      if (held) txt(c, 'HOLD', x + s / 2, y + s + 16, 10, '#ffd700', 'center', 800);
      c.restore();
    }
    var rows = sc.rows || ['ONES', 'TWOS', 'THREES', 'FOURS', 'FIVES', 'SIXES'];
    rows.forEach(function (r, i) {
      var x = 120 + (i % 2) * 210, y = 202 + Math.floor(i / 2) * 34;
      var on = p > 0.55 + i * 0.05;
      c.fillStyle = on ? 'rgba(34,255,136,0.14)' : 'rgba(255,255,255,0.04)';
      rr(c, x, y, 190, 28, 8); c.fill();
      c.strokeStyle = on ? '#22ff88' : hexA(ac, 0.3); c.lineWidth = 1.5; rr(c, x, y, 190, 28, 8); c.stroke();
      txt(c, r, x + 64, y + 15, 11, on ? '#b7ffd8' : '#cfe9f2', 'center', 800);
      if (on) txt(c, String((i + 1) * 3), x + 150, y + 15, 12, '#22ff88', 'center', 900);
    });
    txt(c, 'ROLL · HOLD · SCORE THE COMBO', W / 2, 34, 14, hexA(ac, 0.9), 'center', 800);
  }

  /* dodge lanes (Stampede Surge) */
  function scDodge(c, ac, p, sc) {
    var lanes = [110, 180, 250];
    c.save();
    lanes.forEach(function (ly) {
      c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(30, ly + 34); c.lineTo(W - 30, ly + 34); c.stroke();
    });
    /* hazards moving left */
    var hz = [
      { x: W - ((p * 900) % 700), ly: 0, icon: '🐂' },
      { x: W - (((p * 720) + 260) % 700), ly: 1, icon: '✦' },
      { x: W - (((p * 820) + 440) % 700), ly: 2, icon: '🦅' }
    ];
    hz.forEach(function (h) {
      c.fillStyle = 'rgba(255,45,120,0.16)';
      rr(c, h.x - 28, lanes[h.ly] - 4, 56, 36, 8); c.fill();
      txt(c, h.icon === '✦' ? '➤' : h.icon, h.x, lanes[h.ly] + 14, 26, '#ff4d8a', 'center', 700, "'Rajdhani',sans-serif");
    });
    /* warning flash on a lane */
    if (p > 0.35 && p < 0.6) {
      c.fillStyle = 'rgba(255,215,0,0.1)';
      c.fillRect(30, lanes[1] - 6, W - 60, 42);
      txt(c, '⚠ WATCH THE LANE', W / 2, lanes[1] + 14, 12, '#ffd700', 'center', 800);
    }
    /* player icon jumping */
    var px = 150, baseY = lanes[1] + 26;
    var jump = Math.abs(Math.sin(p * Math.PI * 2)) * 46;
    glowOn(c, ac, 14);
    c.fillStyle = 'rgba(0,242,254,0.22)';
    c.beginPath(); c.arc(px, baseY - jump, 22, 0, Math.PI * 2); c.fill();
    c.strokeStyle = ac; c.lineWidth = 2.4;
    c.beginPath(); c.arc(px, baseY - jump, 22, 0, Math.PI * 2); c.stroke();
    glowOff(c);
    txt(c, 'YOU', px, baseY - jump, 11, '#dffaff', 'center', 900);
    txt(c, 'JUMP · DODGE BEASTS · PROJECTILES · EAGLES', W / 2, 34, 12, hexA(ac, 0.9), 'center', 800);
    for (var h2 = 0; h2 < 3; h2++) txt(c, h2 < 2 ? '❤' : '♡', W - 70 + h2 * 22, 325, 18, h2 < 2 ? '#ff4d6d' : 'rgba(255,255,255,0.25)', 'center', 700, "'Rajdhani',sans-serif");
    c.restore();
  }

  /* SET triples: three cards with traits */
  function scSet3(c, ac, p, sc) {
    var shapes = ['●', '▲', '■'];
    var colors = ['#00f2fe', '#f093fb', '#ffd700'];
    var counts = [1, 1, 2];
    for (var i = 0; i < 3; i++) {
      var x = 66 + i * 176, y = 92, w = 148, h = 140;
      var picked = p > 0.35 + i * 0.12;
      c.save();
      if (picked) glowOn(c, '#22ff88', 16); else glowOn(c, ac, 8);
      c.fillStyle = picked ? 'rgba(34,255,136,0.12)' : 'rgba(0,242,254,0.07)';
      rr(c, x, y, w, h, 16); c.fill();
      c.strokeStyle = picked ? '#22ff88' : hexA(ac, 0.5); c.lineWidth = 2.4;
      rr(c, x, y, w, h, 16); c.stroke();
      glowOff(c);
      var shape = shapes[i], col = colors[i];
      for (var k = 0; k < counts[i]; k++) {
        txt(c, shape, x + w / 2 - (counts[i] > 1 ? 22 : 0) + k * 44, y + h / 2, 40, col, 'center', 700, "'Rajdhani',sans-serif");
      }
      c.restore();
    }
    txt(c, 'EVERY TRAIT: ALL SAME OR ALL DIFFERENT', W / 2, 48, 13, hexA(ac, 0.95), 'center', 800);
    var labels = ['COLOR ✓', 'SHAPE ✓', 'COUNT ✓'];
    labels.forEach(function (l, i) {
      var on = p > 0.62 + i * 0.08;
      txt(c, l, W / 2 - 130 + i * 130, 286, 13, on ? '#22ff88' : 'rgba(255,255,255,0.35)', 'center', 800);
    });
  }

  /* relic boxes / aura colors (Twin Orb, Aura Seal) */
  function scRelics(c, ac, p, sc) {
    var variant = sc.variant || 'boxes';
    if (variant === 'aura') {
      var items = sc.items || [{ icon: '🔮', col: '#00f2fe', ok: true }, { icon: '🗡', col: '#ff4d8a', ok: false }, { icon: '🏺', col: '#ffd700', ok: false }];
      var chosen = p > 0.55 ? (sc.pick == null ? 0 : sc.pick) : -1;
      items.forEach(function (it, i) {
        var x = 120 + i * 150, y = 120, r = 52;
        var sel = i === chosen;
        c.save();
        if (sel) glowOn(c, '#22ff88', 20); else glowOn(c, it.col, 10);
        c.fillStyle = 'rgba(255,255,255,0.05)';
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
        c.strokeStyle = sel ? '#22ff88' : hexA(it.col, 0.8); c.lineWidth = 3;
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
        glowOff(c);
        txt(c, it.icon, x, y, 40);
        /* aura ring */
        c.strokeStyle = sel ? '#22ff88' : it.col;
        c.lineWidth = 3; c.beginPath(); c.arc(x, y, r + 12, 0, Math.PI * 2 * ease(seg(p, 0.5, 0.8))); c.stroke();
        if (sel) txt(c, 'TRUE AURA ✓', x, y + r + 34, 12, '#22ff88', 'center', 800);
        c.restore();
      });
      txt(c, 'MATCH THE RELIC TO ITS REAL AURA COLOR', W / 2, 48, 13, hexA(ac, 0.9), 'center', 800);
      txt(c, 'WRONG TAP GIVES THE RIVAL A POINT', W / 2, 296, 12, '#ff8aa8', 'center', 800);
      return;
    }
    /* two boxes with a hidden common item */
    var icons = ['🍥', '⚔', '🔥', '🌙', '👑', '⭐', '🎴'];
    var common = sc.common == null ? 2 : sc.common;
    [0, 1].forEach(function (side) {
      var bx = side === 0 ? 56 : W - 56 - 236, by = 82, bw = 236, bh = 210;
      c.save();
      glowOn(c, ac, 10);
      c.fillStyle = 'rgba(0,242,254,0.05)'; rr(c, bx, by, bw, bh, 16); c.fill();
      c.strokeStyle = hexA(ac, 0.55); c.lineWidth = 2.4; rr(c, bx, by, bw, bh, 16); c.stroke();
      glowOff(c);
      txt(c, side === 0 ? 'BOX A' : 'BOX B', bx + bw / 2, by - 18, 12, hexA(ac, 0.9), 'center', 800);
      for (var i = 0; i < 7; i++) {
        var ix = bx + 34 + (i % 4) * 54, iy = by + 46 + Math.floor(i / 4) * 74;
        var idx = side === 0 ? i : (i + 3) % 7;
        var isCommon = idx === common;
        var show = isCommon && p > 0.55;
        c.save();
        if (show) glowOn(c, '#22ff88', 18);
        c.fillStyle = show ? 'rgba(34,255,136,0.22)' : 'rgba(255,255,255,0.06)';
        rr(c, ix - 22, iy - 22, 44, 44, 9); c.fill();
        c.strokeStyle = show ? '#22ff88' : 'rgba(255,255,255,0.14)'; c.lineWidth = 1.5;
        rr(c, ix - 22, iy - 22, 44, 44, 9); c.stroke();
        glowOff(c);
        txt(c, icons[idx], ix, iy + 1, 22);
        c.restore();
      }
      c.restore();
    });
    txt(c, 'ONE COMMON ITEM HIDES IN BOTH BOXES', W / 2, 40, 14, hexA(ac, 0.95), 'center', 800);
    if (p > 0.58) txt(c, 'TAP THE COMMON ITEM', W / 2, 322, 13, '#22ff88', 'center', 800);
  }

  /* sea battle grid: deploy + fire */
  function scSea(c, ac, p, sc) {
    var n = 8, cell = 30, size = n * cell;
    var gx = 66, gy = 70;
    c.save();
    glowOn(c, ac, 8);
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1;
    for (var k = 0; k <= n; k++) {
      c.beginPath(); c.moveTo(gx + k * cell, gy); c.lineTo(gx + k * cell, gy + size); c.stroke();
      c.beginPath(); c.moveTo(gx, gy + k * cell); c.lineTo(gx + size, gy + k * cell); c.stroke();
    }
    glowOff(c);
    c.strokeStyle = hexA(ac, 0.7); c.lineWidth = 2.4; rr(c, gx - 2, gy - 2, size + 4, size + 4, 6); c.stroke();
    /* ships (phase deploy) */
    var ships = sc.ships || [[1, 1, 4, true], [3, 4, 3, false], [5, 1, 2, true]];
    ships.forEach(function (s, i) {
      var show = p > 0.12 + i * 0.14;
      if (!show) return;
      for (var k2 = 0; k2 < s[2]; k2++) {
        var r2 = s[0] + (s[3] ? 0 : k2), c2 = s[1] + (s[3] ? k2 : 0);
        c.fillStyle = 'rgba(0,242,254,0.28)';
        rr(c, gx + c2 * cell + 2, gy + r2 * cell + 2, cell - 4, cell - 4, 5); c.fill();
        c.strokeStyle = hexA(ac, 0.8); c.lineWidth = 1.5;
        rr(c, gx + c2 * cell + 2, gy + r2 * cell + 2, cell - 4, cell - 4, 5); c.stroke();
      }
    });
    /* target grid on the right */
    var tx = W - 66 - size, ty = 70;
    c.save();
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1;
    for (var k3 = 0; k3 <= n; k3++) {
      c.beginPath(); c.moveTo(tx + k3 * cell, ty); c.lineTo(tx + k3 * cell, ty + size); c.stroke();
      c.beginPath(); c.moveTo(tx, ty + k3 * cell); c.lineTo(tx + size, ty + k3 * cell); c.stroke();
    }
    c.strokeStyle = '#ff4d8a'; c.lineWidth = 2.4; rr(c, tx - 2, ty - 2, size + 4, size + 4, 6); c.stroke();
    var shots = sc.shots || [[2, 2, 'miss'], [5, 5, 'hit'], [1, 6, 'miss'], [6, 3, 'hit']];
    shots.forEach(function (sh, i) {
      if (p < 0.3 + i * 0.13) return;
      var cx = tx + sh[1] * cell + cell / 2, cy = ty + sh[0] * cell + cell / 2;
      if (sh[2] === 'hit') {
        glowOn(c, '#ffd700', 14);
        txt(c, '✷', cx, cy + 1, 24, '#ffd700', 'center', 900);
      } else {
        txt(c, '✕', cx, cy + 1, 20, '#9fe8ff', 'center', 900);
      }
      glowOff(c);
    });
    if (p > 0.4) {
      var ring = (p * 2) % 1;
      c.strokeStyle = 'rgba(255,215,0,' + (0.7 * (1 - ring)) + ')'; c.lineWidth = 2;
      c.beginPath(); c.arc(tx + 5 * cell + cell / 2, ty + 5 * cell + cell / 2, 10 + ring * 20, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
    txt(c, 'YOUR FLEET', gx + size / 2, 46, 12, hexA(ac, 0.9), 'center', 800);
    txt(c, 'ENEMY GRID · FIRE HERE', tx + size / 2, 46, 12, '#ffb0c8', 'center', 800);
    txt(c, 'HIT = FIRE AGAIN · MISS = TURN PASSES', W / 2, 326, 12, hexA(ac, 0.85), 'center', 800);
    c.restore();
  }

  /* arcade cabinets */
  function scArcade(c, ac, p, sc) {
    var names = ['ACTION', 'ANIME', 'ARCADE'];
    for (var i = 0; i < 3; i++) {
      var x = 86 + i * 168, y = 78, w = 140, h = 180;
      var on = Math.floor(p * 5) % 3 === i;
      c.save();
      if (on) glowOn(c, ac, 16); else glowOn(c, ac, 5);
      c.fillStyle = on ? 'rgba(0,242,254,0.16)' : 'rgba(255,255,255,0.04)';
      rr(c, x, y, w, h, 14); c.fill();
      c.strokeStyle = on ? ac : hexA(ac, 0.4); c.lineWidth = 2.4; rr(c, x, y, w, h, 14); c.stroke();
      glowOff(c);
      /* screen */
      c.fillStyle = '#000'; rr(c, x + 16, y + 18, w - 32, 74, 7); c.fill();
      c.strokeStyle = hexA(ac, 0.6); c.lineWidth = 1.5; rr(c, x + 16, y + 18, w - 32, 74, 7); c.stroke();
      txt(c, '▶', x + w / 2, y + 55, on ? 26 : 18, on ? '#ffd700' : hexA(ac, 0.7));
      txt(c, names[i], x + w / 2, y + 112, 11, '#dffaff', 'center', 800);
      /* joystick + buttons */
      c.fillStyle = '#ff4d8a'; c.beginPath(); c.arc(x + 40, y + 146, 7, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffd700'; c.beginPath(); c.arc(x + 68, y + 146, 7, 0, Math.PI * 2); c.fill();
      c.fillStyle = ac; c.beginPath(); c.arc(x + 96, y + 146, 7, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    txt(c, 'PICK A CABINET · PLAY RIGHT HERE', W / 2, 44, 14, hexA(ac, 0.9), 'center', 800);
    txt(c, 'NO ACCOUNT NEEDED', W / 2, 302, 12, '#9fe8ff', 'center', 800);
  }

  /* hub overview: sign in -> pick game -> top-3 cloud save */
  function scHub(c, ac, p, sc) {
    var stage = sc.stage == null ? 0 : sc.stage;
    if (stage === 0) {
      c.save(); glowOn(c, ac, 12);
      c.fillStyle = 'rgba(0,242,254,0.08)'; rr(c, 200, 80, 240, 170, 18); c.fill();
      c.strokeStyle = hexA(ac, 0.6); c.lineWidth = 2.4; rr(c, 200, 80, 240, 170, 18); c.stroke();
      glowOff(c);
      txt(c, '👤', W / 2, 132, 36);
      txt(c, 'SIGN IN', W / 2, 186, 18, '#f2fcff', 'center', 900);
      check(c, W / 2, 220, 18, seg(p, 0.3, 0.7));
    } else if (stage === 1) {
      var keys = ['🎯', '🃏', '⏱', '👑'];
      keys.forEach(function (k, i) {
        var x = 100 + i * 118, y = 120, s = 92;
        var on = Math.floor(p * 4) % 4 === i;
        c.save(); if (on) glowOn(c, ac, 16);
        c.fillStyle = on ? 'rgba(0,242,254,0.18)' : 'rgba(255,255,255,0.05)';
        rr(c, x, y, s, s, 14); c.fill();
        c.strokeStyle = on ? ac : hexA(ac, 0.4); c.lineWidth = 2.4; rr(c, x, y, s, s, 14); c.stroke();
        glowOff(c);
        txt(c, k, x + s / 2, y + s / 2, 36);
        c.restore();
      });
      txt(c, 'PICK A GAME · IT EXPLAINS ITSELF FIRST', W / 2, 74, 14, hexA(ac, 0.9), 'center', 800);
    } else {
      c.save(); glowOn(c, '#ffd700', 18);
      txt(c, '🏆', W / 2, 140, 64);
      glowOff(c);
      txt(c, 'TOP 3 SCORES GO TO THE CLOUD', W / 2, 220, 16, '#ffd700', 'center', 900);
      txt(c, 'break into the top three to save your result', W / 2, 250, 13, '#9fe8ff', 'center', 700, "'Rajdhani',sans-serif");
    }
  }

  var DRAW = {
    typing: scTyping, choose: scChoose, mark: scMark, drop: scDrop, pairs: scPairs,
    sequence: scSequence, bracket: scBracket, meter: scMeter, track: scTrack,
    sudoku: scSudoku, dice: scDice, dodge: scDodge, set3: scSet3, relics: scRelics,
    sea: scSea, arcade: scArcade, hub: scHub
  };

  /* ============================ GAME SCENES ============================ */
  /* Each scene matches the game's real mechanics. Captions come from the
     game's HOWTO steps (passed in by anime-games.js). */
  var SPECS = {
    ttt: { ac: '#00f2fe', scenes: [
      { t: 'mark', moves: [[4, 'X'], [0, 'O'], [2, 'X']] },
      { t: 'mark', moves: [[4, 'X'], [0, 'O'], [8, 'X'], [2, 'O'], [6, 'X'], [3, 'O'], [1, 'X']], win: [0, 4, 8] },
      { t: 'mark', moves: [[0, 'X'], [1, 'O'], [2, 'X'], [3, 'O'], [4, 'X'], [5, 'O'], [7, 'X'], [6, 'O'], [8, 'X']], draw: true },
      { t: 'mark', moves: [[4, 'X'], [0, 'O'], [8, 'X'], [2, 'O'], [6, 'X']], win: [0, 4, 8], banner: 'WIN! BEST OF 3' }
    ] },
    quadseal: { ac: '#ffd700', scenes: [
      { t: 'drop', moves: [[3, 5, 0], [3, 4, 1]] },
      { t: 'drop', moves: [[2, 5, 0], [3, 5, 1], [2, 4, 0], [3, 4, 1], [2, 3, 0], [3, 3, 1], [2, 2, 0]], win: [[2, 2], [2, 3], [2, 4], [2, 5]] }
    ] },
    memory: { ac: '#f093fb', scenes: [ { t: 'pairs' }, { t: 'pairs', order: [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5] } ] },
    scramble: { ac: '#00f2fe', scenes: [
      { t: 'sequence', items: ['NARUTO', 'ONE PIECE', 'BLEACH', 'DEMON SLAYER'], perm: [2, 0, 3, 1], hint: 'THE TITLE COMES BACK IN PIECES' },
      { t: 'sequence', items: ['A', 'T', 'T', 'A', 'C', 'K'], perm: [4, 1, 5, 0, 3, 2], hint: 'PUT THE TITLE BACK TOGETHER' }
    ] },
    timeline: { ac: '#ffd700', scenes: [
      { t: 'sequence', items: ['1999', '2004', '2011', '2019'], perm: [1, 3, 0, 2], hint: 'OLDEST TO NEWEST', foot: 'LOCK THE ORDER WHEN YOU ARE SURE' }
    ] },
    tournament: { ac: '#ffd700', scenes: [
      { t: 'bracket', names: ['ACTION', 'ISekai'], pick: 0, icons: ['⚔', '🌌'], stage: 'PICK A GENRE' },
      { t: 'bracket', names: ['NARUTO', 'BLEACH'], pick: 0, icons: ['🍥', '⚔'], stage: 'ROUND 1' },
      { t: 'bracket', names: ['ONE PIECE', 'DEMON SLAYER'], pick: 1, icons: ['🏴‍☠️', '🔥'], stage: 'FINAL' },
      { t: 'bracket', names: ['NARUTO', 'DEMON SLAYER'], pick: 0, icons: ['🍥', '🔥'], stage: 'CHAMPION' }
    ] },
    power: { ac: '#ff4d8a', scenes: [
      { t: 'bracket', names: ['GOKU', 'SAITAMA'], pick: 1, icons: ['💥', '👊'], stage: 'WHO WINS THE POWER FIGHT?' },
      { t: 'bracket', names: ['GOJO', 'MAKIMA'], pick: 0, icons: ['🔵', '🔴'], stage: 'ROUND 2' }
    ] },
    fight: { ac: '#ff4d8a', scenes: [
      { t: 'bracket', names: ['FIGHTER A', 'FIGHTER B'], pick: 0, stage: 'PICK YOUR FIGHTER' },
      { t: 'meter', variant: 'hit', foot: 'PRESS HIT IN THE GREEN WINDOW' },
      { t: 'meter', variant: 'hit', foot: 'PERFECT HIT SCORES · MISS DOES NOT' }
    ] },
    tug: { ac: '#00f2fe', scenes: [ { t: 'meter', variant: 'tug' } ] },
    kunai: { ac: '#ffd700', scenes: [ { t: 'meter', variant: 'strike' }, { t: 'meter', variant: 'strike' } ] },
    barrierclash: { ac: '#00f2fe', scenes: [ { t: 'meter', variant: 'paddle' } ] },
    fatedice: { ac: '#ffd700', scenes: [
      { t: 'dice', rows: ['ONES', 'TWOS', 'THREES', 'FOURS', 'FIVES', 'SIXES'] },
      { t: 'dice', rows: ['PAIR', 'TWO PAIRS', 'TRIPLE', 'STRAIGHT', 'FULL HOUSE', 'YAHTZEE'] }
    ] },
    stampede: { ac: '#ff8a3d', scenes: [ { t: 'dodge' } ] },
    tripleseal: { ac: '#00f2fe', scenes: [ { t: 'set3' } ] },
    twinorb: { ac: '#00f2fe', scenes: [ { t: 'relics', variant: 'boxes' } ] },
    auraseal: { ac: '#f093fb', scenes: [ { t: 'relics', variant: 'aura', pick: 0 } ] },
    relic: { ac: '#00f2fe', scenes: [
      { t: 'sea', ships: [[1, 1, 4, true], [3, 4, 3, false], [5, 1, 2, true]] },
      { t: 'sea' }
    ], literal: true },
    relicdash: { ac: '#ffd700', scenes: [ { t: 'track', cards: ['+4', '+2', 'SWAP'] }, { t: 'track', cards: ['-6', '+3', 'HOME'] } ] },
    ciphergrid: { ac: '#00f2fe', scenes: [ { t: 'sudoku', variant: 'sudoku', digit: 4 }, { t: 'sudoku', variant: 'sudoku', digit: 7, selRow: 4, selCol: 2 } ] },
    runegrid: { ac: '#f093fb', scenes: [ { t: 'sudoku', variant: 'rune' } ] },
    tenfold: { ac: '#ffd700', scenes: [ { t: 'sudoku', variant: 'ten' } ] },
    frameshift: { ac: '#00f2fe', scenes: [ { t: 'sudoku', variant: 'frame' } ] },
    arcade: { ac: '#00f2fe', scenes: [ { t: 'arcade' } ] },
    quest: { ac: '#ffd700', scenes: [
      { t: 'choose', q: 'Pick the anime you want to be quizzed on', opts: ['Naruto', 'One Piece', 'Bleach', 'Blue Lock'], pick: 0 },
      { t: 'choose', q: 'Choose a difficulty', opts: ['Easy', 'Normal', 'Hard'], pick: 1, foot: 'TEN QUESTIONS · ONE POINT EACH' },
      { t: 'typing', tag: 'QUESTION 1 / 10', clue: ['Which anime has the Hidden Leaf Village?'], answer: 'NARUTO' },
      { t: 'choose', q: 'Your result', opts: ['F → SSS RANK', 'Download certificate'], pick: 0, foot: '10 / 10 = SSS' }
    ] },
    card: { ac: '#00f2fe', scenes: [
      { t: 'typing', tag: 'CLUE 1 (HARD)', clue: ['A very hard clue appears first'], answer: 'ONE PIECE' },
      { t: 'typing', tag: 'CLUE 2 · -1 PT', clue: ['A second clue costs 1 point'], answer: 'ONE PIECE' },
      { t: 'typing', tag: 'WRONG · -2 PTS', clue: ['A wrong answer costs 2 points'], answer: 'ONE PIECE' }
    ] },
    character: { ac: '#f093fb', scenes: [
      { t: 'typing', tag: 'SILHOUETTE', clue: ['A face appears in the dark'], answer: 'ITACHI' },
      { t: 'typing', tag: 'FORGIVING SPELLING', clue: ['Minor typos still count'], answer: 'GOJO SATORU' }
    ] },
    dialogue: { ac: '#ffd700', scenes: [
      { t: 'typing', tag: 'DIALOGUE', clue: ['"I am going to be King of the Pirates!"'], answer: 'LUFFY' },
      { t: 'typing', tag: 'YOUR TURN', clue: ['Who spoke this famous line?'], answer: 'LUFFY' }
    ] },
    animewords: { ac: '#f093fb', scenes: [
      { t: 'typing', tag: 'ONE CLUE WORD', clue: ['"PIRATE" → which anime?'], answer: 'ONE PIECE' }
    ] },
    nameanime: { ac: '#00f2fe', scenes: [
      { t: 'typing', tag: 'PROMPT · STARTS WITH "N"', clue: ['Name any anime starting with N'], answer: 'NARUTO' },
      { t: 'choose', q: 'Prompt: word count = 2', opts: ['ONE PIECE', 'BLEACH', 'NARUTO'], pick: 0 }
    ] },
    emoji: { ac: '#ffd700', scenes: [
      { t: 'typing', tag: 'EMOJI CLUE', clue: ['🍥 ⚔️ 🍥 → anime title?'], answer: 'NARUTO' }
    ] },
    quote: { ac: '#f093fb', scenes: [
      { t: 'typing', tag: 'EMOJI CLUE', clue: ['🐟 🍥 ⚔️ → which series?'], answer: 'ONE PIECE' }
    ] },
    truefalse: { ac: '#00f2fe', scenes: [
      { t: 'choose', q: '"One Piece has more than 1000 episodes."', opts: ['TRUE', 'FALSE'], pick: 0, foot: 'HALF THE STATEMENTS ARE LIES' },
      { t: 'choose', q: '"Naruto is a sports anime."', opts: ['TRUE', 'FALSE'], pick: 1 }
    ] },
    genre: { ac: '#f093fb', scenes: [
      { t: 'choose', q: 'Which genre does this anime belong to?', opts: ['Action', 'Sports', 'Romcom', 'Sci-Fi'], pick: 0, foot: '15 SECONDS A CARD' }
    ] },
    initials: { ac: '#ffd700', scenes: [
      { t: 'typing', tag: 'INITIALS · A O T · 2013', clue: ['First letters + genre + year'], answer: 'ATTACK ON TITAN' }
    ] },
    wordle: { ac: '#00f2fe', scenes: [
      { t: 'typing', tag: 'GUESS THE TITLE', clue: ['Six tries · green = right place'], answer: 'BLEACH' }
    ] },
    hub: { ac: '#00f2fe', scenes: [
      { t: 'hub', stage: 0 }, { t: 'hub', stage: 1 }, { t: 'hub', stage: 2 }
    ] }
  };
  var FALLBACK = { ac: '#00f2fe', scenes: [
    { t: 'choose', q: 'HOW TO PLAY', opts: ['Read the steps', 'Start the game'], pick: 0 }
  ] };

  /* ============================ PUBLIC API ============================ */
  function stopHandle(h) {
    if (!h || h.stopped) return;
    h.stopped = true;
    if (h.raf) cancelAnimationFrame(h.raf);
    var i = running.indexOf(h);
    if (i !== -1) running.splice(i, 1);
  }

  function mount(container, key, opts) {
    if (!container) return null;
    opts = opts || {};
    stopIn(container);
    /* remove an old widget inside this container */
    Array.prototype.forEach.call(container.querySelectorAll(':scope > .ha-wrap'), function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });

    var spec = SPECS[key] || FALLBACK;
    var ac = opts.accent || spec.ac || '#00f2fe';
    var scenes = spec.scenes || FALLBACK.scenes;
    var captions = Array.isArray(opts.captions) && opts.captions.length ? opts.captions : scenes.map(function () { return 'How to play'; });
    /* plain captions (strip simple HTML tags from HOWTO strings) */
    captions = captions.map(function (s) { return String(s || '').replace(/<[^>]*>/g, '').trim(); });
    var totalSteps = captions.length;
    var stepIdx = 0;
    var startAt = performance.now();
    var handle = { stopped: false, raf: 0, container: container };

    var wrap = document.createElement('div');
    wrap.className = 'ha-wrap';
    wrap.setAttribute('data-ha-key', key);
    wrap.innerHTML =
      '<canvas class="ha-canvas" width="' + W + '" height="' + H + '" aria-label="Animated how to play for ' + String(key).replace(/"/g, '') + '"></canvas>' +
      '<div class="ha-bar">' +
        '<div class="ha-cap"><span class="ha-step"></span><span class="ha-text"></span></div>' +
        '<div class="ha-foot"><span class="ha-dots" aria-hidden="true"></span><button type="button" class="ha-replay" aria-label="Replay animation">↻ Replay</button></div>' +
      '</div>';
    container.appendChild(wrap);

    var canvas = wrap.querySelector('.ha-canvas');
    var ctx = canvas.getContext('2d');
    var stepEl = wrap.querySelector('.ha-step');
    var textEl = wrap.querySelector('.ha-text');
    var dotsEl = wrap.querySelector('.ha-dots');

    function renderDots() {
      var html = '';
      for (var i = 0; i < totalSteps; i++) html += '<i class="' + (i === stepIdx ? 'on' : '') + '"></i>';
      dotsEl.innerHTML = html;
    }
    function renderCaption() {
      var cap = captions[stepIdx] || '';
      stepEl.textContent = 'STEP ' + (stepIdx + 1) + ' / ' + totalSteps;
      textEl.textContent = cap;
      renderDots();
    }
    function sceneAt(i) {
      return scenes[Math.min(i, scenes.length - 1)] || scenes[0];
    }
    function drawFrame(p, tSec) {
      var sc = sceneAt(stepIdx);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      backdrop(ctx, ac);
      var fn = DRAW[sc.t] || DRAW.choose;
      ctx.save();
      fn(ctx, ac, p, sc, tSec);
      ctx.restore();
    }
    function tick(now) {
      if (handle.stopped) return;
      if (!wrap.isConnected) { stopHandle(handle); return; }
      var el = now - startAt;
      if (el >= STEP_MS + GAP_MS) {
        stepIdx = (stepIdx + 1) % totalSteps;
        startAt = now;
        el = 0;
        renderCaption();
      }
      var p = Math.min(1, el / STEP_MS);
      drawFrame(p, now / 1000);
      handle.raf = requestAnimationFrame(tick);
    }
    function restart() {
      stepIdx = 0;
      startAt = performance.now();
      renderCaption();
    }
    wrap.querySelector('.ha-replay').addEventListener('click', function (e) {
      e.preventDefault();
      restart();
    });
    renderCaption();
    drawFrame(0.001, 0);
    handle.raf = requestAnimationFrame(tick);
    handle.stop = function () { stopHandle(handle); };
    handle.restart = restart;
    running.push(handle);
    return handle;
  }

  function stopIn(container) {
    running.slice().forEach(function (h) {
      if (h.container === container || (container && container.contains && container.contains(h.container))) stopHandle(h);
    });
  }
  function stopAll() { running.slice().forEach(stopHandle); }
  function stop(container) {
    if (!container) return stopAll();
    stopIn(container);
  }

  window.FardinHowTo = { mount: mount, stop: stop, stopAll: stopAll, specs: Object.keys(SPECS) };
})();
