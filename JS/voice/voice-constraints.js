// Injected constraints & confirmation prompt for Voice Control
window.VoiceConstraints = {
    // Show non-blocking quick confirmation prompt in the Dynamic Island
    confirmAction: function(suggestedText, onConfirm) {
        var island = document.getElementById('voiceIsland');
        var textEl = document.getElementById('voiceIslandText');
        if (!island || !textEl) return;
        
        var originalText = textEl.textContent;
        textEl.innerHTML = 'Did you mean: <b style="color:#ffd700;cursor:pointer;text-decoration:underline;">' + suggestedText + '</b>? (Click to confirm)';
        island.classList.add('is-paused');
        
        var clickHandler = function() {
            island.removeEventListener('click', clickHandler);
            textEl.textContent = originalText;
            island.classList.remove('is-paused');
            onConfirm();
        };
        island.addEventListener('click', clickHandler);
        
        // Auto-dismiss after 6 seconds if not clicked
        setTimeout(function() {
            island.removeEventListener('click', clickHandler);
            if (textEl.textContent.indexOf(suggestedText) !== -1) {
                textEl.textContent = originalText;
                island.classList.remove('is-paused');
            }
        }, 6000);
    }
};
console.log("VoiceConstraints and confirmation prompt loaded.");
