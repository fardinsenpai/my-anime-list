// Fuzzy / phonetic command matcher for Voice Control.
// Kept dependency-free so it loads before voice.js in every browser.
(function () {
  'use strict';

  function clean(s) {
    s = String(s == null ? '' : s).toLowerCase();
    try { s = s.normalize('NFC'); } catch (e) {}
    s = s.replace(/[\u0300-\u036f]/g, '');
    return s.replace(/[^a-z0-9\u0980-\u09FF]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function distance(s1, s2) {
    s1 = String(s1 || '').toLowerCase();
    s2 = String(s2 || '').toLowerCase();
    var n = s1.length, m = s2.length;
    if (n === 0) return m;
    if (m === 0) return n;
    var matrix = [];
    for (var i = 0; i <= n; i++) {
      matrix[i] = [i];
    }
    for (var j = 0; j <= m; j++) matrix[0][j] = j;
    for (var x = 1; x <= n; x++) {
      for (var y = 1; y <= m; y++) {
        var cost = s1[x - 1] === s2[y - 1] ? 0 : 1;
        matrix[x][y] = Math.min(
          matrix[x - 1][y] + 1,
          matrix[x][y - 1] + 1,
          matrix[x - 1][y - 1] + cost
        );
        // Transposition counts as one edit.
        if (x > 1 && y > 1 && s1[x - 1] === s2[y - 2] && s1[x - 2] === s2[y - 1]) {
          matrix[x][y] = Math.min(matrix[x][y], matrix[x - 2][y - 2] + 1);
        }
      }
    }
    return matrix[n][m];
  }

  var BANGLA_CHAR_MAP = {
    // Independent vowels
    '\u0985': 'o', '\u0986': 'a', '\u0987': 'i', '\u0988': 'i', '\u0989': 'u', '\u098a': 'u',
    '\u098b': 'ri', '\u098f': 'e', '\u0990': 'oi', '\u0993': 'o', '\u0994': 'ou',
    // Consonants
    '\u0995': 'k', '\u0996': 'kh', '\u0997': 'g', '\u0998': 'gh', '\u0999': 'ng',
    '\u099a': 'ch', '\u099b': 'chh', '\u099c': 'j', '\u099d': 'jh', '\u099e': 'n',
    '\u099f': 't', '\u09a0': 'th', '\u09a1': 'd', '\u09a2': 'dh', '\u09a3': 'n',
    '\u09a4': 't', '\u09a5': 'th', '\u09a6': 'd', '\u09a7': 'dh', '\u09a8': 'n',
    '\u09aa': 'p', '\u09ab': 'f', '\u09ac': 'b', '\u09ad': 'v', '\u09ae': 'm',
    '\u09af': 'j', '\u09b0': 'r', '\u09b2': 'l', '\u09b6': 'sh', '\u09b7': 'sh',
    '\u09b8': 's', '\u09b9': 'h', '\u09dc': 'r', '\u09dd': 'rh', '\u09df': 'y',
    '\u09ce': 't', '\u0982': 'ng', '\u0983': 'h', '\u0981': 'n', '\u09f3': 't',
    // Dependent vowel signs
    '\u09be': 'a', '\u09bf': 'i', '\u09c0': 'i', '\u09c1': 'u', '\u09c2': 'u', '\u09c3': 'ri',
    '\u09c7': 'e', '\u09c8': 'oi', '\u09cb': 'o', '\u09cc': 'ou', '\u09d7': 'ou'
  };
  var BANGLA_CONS_RE = /[\u0995-\u09b9\u09dc-\u09df\u09ce]/;
  var BANGLA_SIGN_RE = /[\u09be-\u09c8\u09cb-\u09cc\u09d7]/;
  var BANGLA_DIGITS = { '\u09e6': '0', '\u09e7': '1', '\u09e8': '2', '\u09e9': '3', '\u09ea': '4',
    '\u09eb': '5', '\u09ec': '6', '\u09ed': '7', '\u09ee': '8', '\u09ef': '9' };

  function transliterateBangla(input) {
    var s = String(input == null ? '' : input).toLowerCase();
    if (!/[\u0980-\u09ff]/.test(s)) return s;
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (BANGLA_DIGITS[ch]) { out += BANGLA_DIGITS[ch]; continue; }
      if (ch === '\u09cd' || ch === '\u200c' || ch === '\u200d') continue; // hasanta / ZWNJ / ZWJ
      var mapped = BANGLA_CHAR_MAP[ch];
      if (mapped != null) {
        out += mapped;
        // Bengali consonants carry an inherent short vowel when followed
        // directly by another consonant (e.g. হট -> hot, হোম -> hom).
        if (BANGLA_CONS_RE.test(ch)) {
          var next = s.charAt(i + 1);
          if (next && BANGLA_CONS_RE.test(next) && !BANGLA_SIGN_RE.test(next)) out += 'o';
        }
      } else if (/[\u0980-\u09ff]/.test(ch)) {
        // Unknown Bengali mark: keep a space only when the source had spaces.
        out += '';
      } else {
        out += ch;
      }
    }
    return out.replace(/\s+/g, ' ').trim();
  }

  // Phonetic-ish spelling normalisation for English, Banglish, Bangla and ASR slips.
  function phonetic(input) {
    var res = transliterateBangla(clean(input));
    if (!res) return '';
    res = res
      .replace(/ph/g, 'f')
      .replace(/gh/g, 'g')
      .replace(/kh/g, 'k')
      .replace(/th/g, 't')
      .replace(/dh/g, 'd')
      .replace(/bh/g, 'v')
      .replace(/ck/g, 'k')
      .replace(/sh/g, 's')
      .replace(/chh/g, 'c')
      .replace(/ch/g, 'c')
      .replace(/qu/g, 'k')
      .replace(/q/g, 'k')
      .replace(/x/g, 'ks')
      .replace(/z/g, 'j');
    // Soft c/g before e, i, y: page -> paje, voice -> voise, city -> siti.
    res = res.replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k');
    res = res.replace(/g(?=[eiy])/g, 'j');
    // English "magic e" vowel shifts (name -> nem, page -> pej, takes -> teks).
    res = res.replace(/a([bcdfghjklmnpqrstvwxyz])e/g, 'e$1');
    res = res.replace(/([a-z])\1+/g, '$1');
    // Bangla "উই" loan spellings (উইশ -> wish, উইল -> will).
    res = res.replace(/(^|\s)ui/g, '$1wi');
    res = res
      .replace(/ee/g, 'i')
      .replace(/ea/g, 'i')
      .replace(/ie/g, 'i')
      .replace(/oo/g, 'u')
      .replace(/ou/g, 'u')
      .replace(/au/g, 'o')
      .replace(/aw/g, 'o')
      .replace(/ai/g, 'e')
      .replace(/ay/g, 'e')
      .replace(/oi/g, 'e')
      .replace(/oy/g, 'e')
      .replace(/y/g, 'i')
      .replace(/w/g, 'v');
    // Drop silent trailing e after a consonant (home -> hom, close -> clos).
    res = res.split(' ').map(function (w) {
      if (w.length > 2 && /[bcdfghjklmnpqrstvwxyz]e$/.test(w) && !/^(?:the|she|he|be|me|we)$/.test(w)) {
        w = w.slice(0, -1);
      }
      return w;
    }).join(' ');
    return res.replace(/\s+/g, ' ').trim();
  }

  function tokenSimilarity(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    var pa = phonetic(a), pb = phonetic(b);
    if (!pa || !pb) return 0;
    if (pa === pb) return 0.96;
    var d = distance(pa, pb);
    var sim = Math.max(0, 1 - d / Math.max(pa.length, pb.length, 1));
    // Prefix tolerance catches "home"/"homepage", "tier"/"tierlist".
    if (pa.length >= 3 && pb.length >= 3 && (pa.indexOf(pb) === 0 || pb.indexOf(pa) === 0)) {
      sim = Math.max(sim, 0.82);
    }
    return sim;
  }

  function phraseScore(input, candidate) {
    var qi = clean(input), cc = clean(candidate);
    if (!qi || !cc) return 0;
    if (qi === cc) return 1;
    var qiPh = phonetic(qi), ccPh = phonetic(cc);
    if (qiPh === ccPh) return 0.98;

    var qTokens = qi.split(' ').filter(Boolean);
    var cTokens = cc.split(' ').filter(Boolean);
    if (!qTokens.length || !cTokens.length) return 0;

    // Whole-phrase token containment is strong, but scale it by how much of
    // the utterance is covered. Otherwise a generic action like "open" would
    // score ~0.88 inside "open wsh list" and beat the real target.
    if (cc.length >= 3 && (' ' + qi + ' ').indexOf(' ' + cc + ' ') !== -1) {
      var covCandidate = cTokens.length / qTokens.length;
      return Math.min(0.95, 0.45 + 0.45 * covCandidate + Math.min(0.06, cTokens.length * 0.015) + 0.03);
    }
    if (qi.length >= 3 && (' ' + cc + ' ').indexOf(' ' + qi + ' ') !== -1) {
      var covQuery = qTokens.length / cTokens.length;
      return Math.min(0.92, 0.52 + 0.36 * covQuery + Math.min(0.06, qTokens.length * 0.02));
    }

    function bestFor(tok, other) {
      var best = 0;
      for (var i = 0; i < other.length; i++) {
        var s = tokenSimilarity(tok, other[i]);
        if (s > best) best = s;
      }
      return best;
    }

    var cMatched = 0, cSum = 0;
    for (var i = 0; i < cTokens.length; i++) {
      var cs = bestFor(cTokens[i], qTokens);
      cSum += cs;
      if (cs >= 0.76) cMatched++;
    }
    var qMatched = 0, qSum = 0;
    for (var j = 0; j < qTokens.length; j++) {
      var qs = bestFor(qTokens[j], cTokens);
      qSum += qs;
      if (qs >= 0.76) qMatched++;
    }
    var precision = cMatched / cTokens.length;
    var recall = qMatched / qTokens.length;
    var f1 = (precision + recall) ? (2 * precision * recall / (precision + recall)) : 0;
    var avg = ((cSum / cTokens.length) + (qSum / qTokens.length)) / 2;
    var tokenScore = Math.max(f1, avg * 0.9);

    var fullPh = Math.max(0, 1 - distance(qiPh, ccPh) / Math.max(qiPh.length, ccPh.length, 1));
    // Short candidates should not be drowned by long noisy transcripts, but
    // also should not beat a genuinely close long phrase.
    var score = Math.max(fullPh * 0.62, tokenScore * 0.9);
    if (cTokens.length > qTokens.length + 2) score *= 0.88;
    return Math.max(0, Math.min(1, score));
  }

  window.FuzzyMatcher = {
    distance: distance,
    phonetic: phonetic,
    tokenSimilarity: tokenSimilarity,
    phraseScore: phraseScore,
    match: function (input, candidates) {
      candidates = Array.isArray(candidates) ? candidates : [];
      var matches = candidates.map(function (c) {
        return { candidate: c, score: phraseScore(input, c) };
      });
      matches.sort(function (a, b) { return b.score - a.score; });
      return matches;
    }
  };
})();
