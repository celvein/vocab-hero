(function (root) {
  function speakWord(word) {
    if (!("speechSynthesis" in window) || !word) return false;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(word);
      utterance.lang = "en-US";
      utterance.rate = 0.92;
      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      return false;
    }
  }
  root.VocabAudio = { speakWord };
})(window);
