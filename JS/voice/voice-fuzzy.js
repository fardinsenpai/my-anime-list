// Injecting fuzzy matcher dependency simulation.
// In a real environment, this would be a library or module.
window.FuzzyMatcher = {
    // Basic Damerau-Levenshtein distance
    distance: function(s1, s2) {
        s1 = s1.toLowerCase(); s2 = s2.toLowerCase();
        var n = s1.length, m = s2.length;
        if (n === 0) return m;
        if (m === 0) return n;
        var matrix = Array(n + 1).fill(0).map(() => Array(m + 1).fill(0));
        for (var i = 0; i <= n; i++) matrix[i][0] = i;
        for (var j = 0; j <= m; j++) matrix[0][j] = j;
        for (var i = 1; i <= n; i++) {
            for (var j = 1; j <= m; j++) {
                var cost = (s1[i - 1] === s2[j - 1]) ? 0 : 1;
                matrix[i][j] = Math.min(matrix[i - 1][j] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j - 1] + cost);
            }
        }
        return matrix[n][m];
    },
    // Simple phonetic normalization (including basic Banglish support)
    phonetic: function(s) {
        // Basic reduction: remove repeated letters, simplify sounds
        var res = s.toLowerCase().replace(/ph/g, 'f').replace(/k(?=e|i|y)/g, 'c').replace(/(.)\\1+/g, '$1');
        // Banglish phonetics: e.g. 'sh' → 's', 'ch' → 'c' (or common mappings)
        return res.replace(/sh/g, 's').replace(/ch/g, 'c').replace(/ee/g, 'i').replace(/oo/g, 'u');
    },
    match: function(input, candidates) {
        var normalized = this.phonetic(input);
        var matches = candidates.map(function(c) {
            var n = FuzzyMatcher.phonetic(c);
            var d = FuzzyMatcher.distance(normalized, n);
            var score = Math.max(0, 1 - (d / Math.max(normalized.length, n.length)));
            return { candidate: c, score: score };
        });
        matches.sort((a, b) => b.score - a.score);
        return matches;
    }
};
console.log("FuzzyMatcher injected.");
