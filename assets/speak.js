// Reads English text aloud with the browser's own voice, for the study pages.
// Browsers often default to a novelty or very old voice, so the most natural one the device has is picked:
// natural and premium voices first, then Google's, then the well-known good system voices (as in quiz.js).
(function () {
  var synth = "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function" ? window.speechSynthesis : null;
  var voice = null, playing = null;
  var NOVELTY = /\b(albert|bad ?news|bahh|bells|boing|bubbles|cellos|wobble|fred|good ?news|jester|junior|organ|superstar|ralph|trinoids|whisper|zarvox|deranged|hysterical|kathy|princess|vicki|victoria|bruce|agnes)\b/i;
  var OLD = /eloquence|\b(grandma|grandpa|rocko|eddy|flo|reed|sandy|shelley)\b/i;
  var GOOD = /\b(samantha|ava|allison|susan|zoe|evan|nathan|joelle|tom|noelle|nicky|aaron)\b/i;
  function score(v) {
    var n = (v.name || "") + " " + (v.voiceURI || ""), lang = (v.lang || "").replace("_", "-").toLowerCase();
    if (lang.slice(0, 2) !== "en" || NOVELTY.test(n)) return -1;
    var s = lang === "en-us" ? 6 : lang === "en-ca" ? 4 : 0;
    if (/natural|neural/i.test(n)) return s + 100;
    if (/premium/i.test(n)) return s + 90;
    if (/enhanced|mejorad/i.test(n)) return s + 80;
    if (/google/i.test(n)) return s + 70;
    if (GOOD.test(n)) return s + 60;
    return s + (OLD.test(n) ? 10 : 30);
  }
  function choose() {
    var best = -1;
    (synth.getVoices() || []).forEach(function (v) { var s = score(v); if (s > best) { best = s; voice = v; } });
  }
  if (synth) { choose(); if (synth.addEventListener) synth.addEventListener("voiceschanged", choose); }

  function stop() {
    if (playing) playing.classList.remove("on");
    playing = null;
    if (synth) try { synth.cancel(); } catch (e) {}
  }
  // Says the text; the button that asked for it is lit meanwhile, and stops it when pressed again.
  function say(text, button, rate) {
    var again = button && playing === button;
    stop();
    if (!synth || again) return;
    if (!voice) choose();
    var u = new SpeechSynthesisUtterance(text.replace(/\((\d+)\)/g, "").replace(/[()★]/g, "").replace(/_+/g, ""));
    u.lang = voice ? voice.lang : "en-US";
    if (voice) u.voice = voice;
    u.rate = rate || 0.92;
    if (button) { playing = button; button.classList.add("on"); }
    u.onend = u.onerror = function () { if (playing === button) { playing = null; if (button) button.classList.remove("on"); } };
    synth.speak(u);
  }
  function button(label, text, rate) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "icon-btn"; b.setAttribute("aria-label", label);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path d="M18 6.5a7.8 7.8 0 0 1 0 11"/></svg>';
    b.addEventListener("click", function () { say(typeof text === "function" ? text() : text, b, rate); });
    return b;
  }
  window.Speak = { can: !!synth, say: say, stop: stop, button: button };
  window.addEventListener("pagehide", stop);

  // Sentences marked with data-say get a speaker.
  if (synth) document.querySelectorAll("[data-say]").forEach(function (li) {
    li.appendChild(button((document.documentElement.lang === "es" ? "Escuchar: " : "Listen: ") + li.dataset.say, li.dataset.say, 0.85));
  });
})();
