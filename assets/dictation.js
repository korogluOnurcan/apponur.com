// Dictation for the writing test: the browser says a sentence, the visitor writes it, and the two are compared the way
// the officer does: every word has to be there, but capitals and punctuation don't matter.
(function () {
  if (!window.Speak || !Speak.can) return;
  var es = document.documentElement.lang === "es";
  var T = es ? { play: "Escuchar la oración", again: "Escuchar otra vez", write: "Escribe lo que oyes, en inglés", check: "Revisar", next: "Otra oración", good: "Correcto. Esto aprobaría la parte de escritura.", close: "Casi. Revisa la ortografía:", bad: "Todavía no. La oración es:", empty: "Escribe la oración primero." }
              : { play: "Play the sentence", again: "Play it again", write: "Write what you hear", check: "Check it", next: "Next sentence", good: "Correct. This would pass the writing test.", close: "Almost. Check your spelling:", bad: "Not yet. The sentence is:", empty: "Write the sentence first." };
  var list = Array.prototype.slice.call(document.querySelectorAll("#writing [data-say]")).map(function (li) { return li.dataset.say; });
  var box = document.getElementById("dict"), order = [], sentence;
  document.getElementById("dictation").hidden = false;
  box.innerHTML = '<div class="row"><button type="button" class="btn" id="d-play"></button></div><div class="field" style="margin-top:18px"><label class="lab" for="d-text"></label><input type="text" id="d-text" lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></div><div class="row"><button type="button" class="btn alt" id="d-check"></button><button type="button" class="btn alt" id="d-next"></button></div><p id="d-result" aria-live="polite" style="margin:18px 0 0"></p>';
  var play = document.getElementById("d-play"), text = document.getElementById("d-text"), check = document.getElementById("d-check"), next = document.getElementById("d-next"), result = document.getElementById("d-result");
  box.querySelector("label").textContent = T.write; check.textContent = T.check; next.textContent = T.next;

  var DIGITS = { "50": "fifty", "100": "one hundred", "1": "one" };
  function words(s) {
    return s.toLowerCase().replace(/[’‘']/g, "").replace(/\bd\.?\s?c\b\.?/g, "dc").replace(/[^a-z0-9 ]/g, " ").replace(/\b(100|50|1)\b/g, function (d) { return DIGITS[d]; }).split(/\s+/).filter(Boolean);
  }
  function distance(a, b) {
    var row = []; for (var j = 0; j <= b.length; j++) row[j] = j;
    for (var i = 1; i <= a.length; i++) { var last = i - 1; row[0] = i; for (j = 1; j <= b.length; j++) { var keep = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1)); last = keep; } }
    return row[b.length];
  }
  function say() { Speak.say(sentence, null, 0.8); play.textContent = T.again; }
  function fresh() {
    if (!order.length) { order = list.slice().sort(function () { return Math.random() - 0.5; }); if (order[order.length - 1] === sentence) order.reverse(); }
    sentence = order.pop(); text.value = ""; result.textContent = ""; play.textContent = T.play;
  }
  function grade() {
    var mine = words(text.value), right = words(sentence), verdict;
    if (!mine.length) { result.textContent = T.empty; result.className = "quiet"; return; }
    if (mine.join(" ") === right.join(" ")) verdict = "good";
    else verdict = mine.length === right.length && mine.every(function (w, i) { return distance(w, right[i]) <= (right[i].length > 4 ? 2 : 1); }) ? "close" : "bad";
    result.className = "";
    result.innerHTML = '<span class="' + (verdict === "good" ? "right" : verdict === "bad" ? "wrong" : "lab") + '" style="display:inline">' + T[verdict] + "</span> ";
    if (verdict !== "good") { var b = document.createElement("b"); b.lang = "en"; b.textContent = sentence; result.appendChild(b); }
  }
  play.addEventListener("click", say);
  check.addEventListener("click", grade);
  text.addEventListener("keydown", function (e) { if (e.key === "Enter") grade(); });
  next.addEventListener("click", function () { fresh(); say(); text.focus({ preventScroll: true }); });
  fresh();
})();
