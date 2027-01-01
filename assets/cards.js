// Flashcards for the civics questions: flip, swipe or use the keyboard, and keep what you know on this device.
// The questions are /assets/civics.json; the names of current officials come from /data/officials/v1.json.
(function () {
  var root = document.getElementById("cards"); if (!root) return;
  var es = document.documentElement.lang === "es", can = window.Speak && Speak.can;
  var T = es ? {
    test: "Examen", t25: "2025 · 128 preguntas", t08: "2008 · 100 preguntas", star: "Solo 65/20", left: "Solo las que me faltan", mix: "Mezclar",
    q: "Pregunta ", flip: "Ver la respuesta", back: "Ver la pregunta", again: "Repasar otra vez", know: "Me la sé", undo: "Atrás", listen: "Escuchar en inglés",
    known: " de ", knownEnd: " sabidas", done: "¡Te las sabes todas!", doneS: "Mézclalas otra vez mañana o haz un examen de práctica.", start: "Empezar de nuevo", practice: "Examen de práctica", practiceUrl: "/es/examen-de-practica/",
    any: "Basta con una respuesta", state: "Tu estado", pick: "Elige tu estado", find: "Busca tu estado en la lista", findUrl: "/es/respuestas-por-estado/", rep: "Depende de tu dirección: búscalo en house.gov", error: "No se pudieron cargar las tarjetas. Revisa tu conexión y recarga la página.",
    keys: "Con el teclado: espacio para voltear, → me la sé, ← repasar.", reset: "Borrar mi progreso",
    dc: { governor: "D.C. no tiene gobernador", senators: "D.C. no tiene senadores", capital: "D.C. no es un estado y no tiene capital" }
  } : {
    test: "Test", t25: "2025 · 128 questions", t08: "2008 · 100 questions", star: "65/20 only", left: "Only the ones left", mix: "Shuffle",
    q: "Question ", flip: "Show the answer", back: "Show the question", again: "Study again", know: "I know it", undo: "Back", listen: "Listen",
    known: " of ", knownEnd: " known", done: "You know them all.", doneS: "Shuffle them again tomorrow, or take a practice test.", start: "Start over", practice: "Practice test", practiceUrl: "/practice-test/",
    any: "One answer is enough", state: "Your state", pick: "Choose your state", find: "Find your state in the list", findUrl: "/state-answers/", rep: "Depends on your address: look it up on house.gov", error: "The flashcards could not load. Check your connection and reload the page.",
    keys: "On a keyboard: space flips, → I know it, ← study again.", reset: "Clear my progress",
    dc: { governor: "D.C. does not have a governor", senators: "D.C. has no U.S. senators", capital: "D.C. is not a state and does not have a capital" }
  };
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var bank, officials, opt = get("cards", { test: "2025", star: false, left: false }), known = {}, deck = [], at = 0, past = [], open = false, busy = false, card;
  var state = ""; try { state = localStorage.getItem("state") || ""; } catch (e) {}

  function answers(q) {
    var n = officials && officials.national, s = officials && officials.states[state];
    if (q.name) { var v = n && n[q.name], name = v && (v.name || v); return name ? [[name]] : []; }
    if (q.local) {
      if (q.local === "rep" || !s) return [];
      if (state === "DC") return [[T.dc[q.local]]];
      if (q.local === "senators") return s.senators.map(function (p) { return [p.name]; });
      var one = q.local === "capital" ? s.capital : s.governor && s.governor.name; return one ? [[one]] : [];
    }
    return q.a.map(function (a, i) { return [a, es && q.ae[i] !== a ? q.ae[i] : ""]; });
  }
  function pool() { return bank[opt.test].filter(function (q) { return !opt.star || q.s; }); }
  function build(mix) {
    known = get("cards-" + opt.test, {});
    deck = pool().filter(function (q) { return !opt.left || !known[q.n]; }); past = []; at = 0;
    if (mix) for (var i = deck.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
    draw();
  }
  // ---------- the screen ----------
  var bar = el("div", "cards-bar"), stage = el("div", "deck"), acts = el("div", "cards-acts"), meter = el("div", "cards-meter"), fill = el("i"), count = el("p", "cards-count"), sel = el("select");
  count.setAttribute("aria-live", "polite");
  function toggle(label, on, go) { var b = el("button", "chip", label); b.type = "button"; b.setAttribute("aria-pressed", String(on)); b.onclick = function () { go(b); }; return b; }
  function btn(label, cls, go) { var b = el("button", cls, label); b.type = "button"; b.onclick = go; return b; }
  function options() {
    bar.textContent = "";
    ["2025", "2008"].forEach(function (v) { add(bar, toggle(v === "2025" ? T.t25 : T.t08, opt.test === v, function () { opt.test = v; save(); })); });
    add(bar, toggle(T.star, opt.star, function () { opt.star = !opt.star; save(); }), toggle(T.left, opt.left, function () { opt.left = !opt.left; save(); }), btn(T.mix, "chip", function () { build(true); }));
    if (officials) {
      var lab = el("label", "cards-state"), names = officials.states; sel.textContent = ""; sel.add(new Option(T.pick, ""));
      Object.keys(names).sort(function (a, b) { return names[a].name < names[b].name ? -1 : 1; }).forEach(function (c) { sel.add(new Option(names[c].name, c)); });
      sel.value = state; sel.onchange = function () { state = sel.value; try { if (state) localStorage.setItem("state", state); else localStorage.removeItem("state"); } catch (e) {} draw(); };
      add(bar, add(lab, el("span", "sr-only", T.state), sel));
    }
  }
  function save() { put("cards", opt); options(); build(); }
  function face(q, front) {
    var f = el("div", front ? "face front" : "face back"), top = el("p", "face-top", T.q + q.n + (q.s ? " ★" : ""));
    add(f, top);
    if (front) {
      var h = el("h2", "", q.q); h.lang = "en"; add(f, h); if (es) add(f, el("p", "tr", q.qe));
    } else {
      var list = answers(q), ul = el("ul"); if (list.length > 6) ul.className = "many";
      list.forEach(function (a) { var li = el("li"), b = el("b", "", a[0]); b.lang = "en"; add(li, b, a[1] && el("span", "tr", a[1])); ul.appendChild(li); });
      if (list.length) add(f, ul, list.length > 1 && !q.local && !/\b(two|three|five)\b/i.test(q.q) && el("p", "face-note", T.any));
      else { var p = el("p", "face-note"), a = el("a", "", q.local === "rep" ? T.rep : T.find); a.href = q.local === "rep" ? "https://www.house.gov/representatives/find-your-representative" : T.findUrl; add(p, a); add(f, p); }
    }
    if (can) add(f, Speak.button(T.listen, function () { return front ? q.q : answers(q).map(function (a) { return a[0]; }).slice(0, 3).join(". "); }));
    return f;
  }
  function draw() {
    if (can) Speak.stop();
    var all = pool(), n = all.filter(function (q) { return known[q.n]; }).length, q = deck[at];
    fill.style.transform = "scaleX(" + (all.length ? n / all.length : 0) + ")"; count.textContent = n + T.known + all.length + T.knownEnd;
    stage.textContent = ""; acts.textContent = ""; open = false; busy = false; card = null;
    if (!q) {
      var end = el("div", "deck-end"), left = all.length - n; // Everything in this pile was seen: the unknown ones come back.
      if (left > 0) { deck = all.filter(function (x) { return !known[x.n]; }); at = 0; past = []; return draw(); }
      var link = el("a", "btn", T.practice); link.href = T.practiceUrl;
      add(stage, add(end, el("h2", "", T.done), el("p", "", T.doneS), add(el("div", "row"), link, btn(T.start, "btn alt", function () { put("cards-" + opt.test, {}); opt.left = false; save(); }))));
      return;
    }
    card = add(el("div", "card"), face(q, true), face(q, false)); card.lastChild.inert = true;
    add(stage, el("div", "under u2"), el("div", "under u1"), card); drag(card);
    var flipper = btn(T.flip, "btn flip", flip); flipper.id = "flip";
    add(acts, btn(T.again, "btn again", function () { go(false); }), flipper, btn(T.know, "btn know", function () { go(true); }));
  }
  function flip() {
    if (!card || busy) return; open = !open; card.classList.toggle("open", open); if (can) Speak.stop();
    card.firstChild.inert = open; card.lastChild.inert = !open; document.getElementById("flip").textContent = open ? T.back : T.flip;
  }
  function go(yes) {
    if (!card || busy) return; busy = true; var q = deck[at];
    if (yes) known[q.n] = 1; else delete known[q.n]; put("cards-" + opt.test, known); past.push(at);
    card.style.transition = ""; card.classList.add(yes ? "gone-right" : "gone-left"); at++;
    setTimeout(function () { var had = document.activeElement && acts.contains(document.activeElement); draw(); if (had) { var f = document.getElementById("flip"); if (f) f.focus({ preventScroll: true }); } }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 320);
  }
  function drag(c) {
    var x0, y0, dx = 0, on = false;
    c.addEventListener("pointerdown", function (e) { if (e.target.closest("a,button") || busy) return; x0 = e.clientX; y0 = e.clientY; dx = 0; on = true; c.style.transition = "none"; });
    addEventListener("pointermove", function m(e) {
      if (!c.isConnected) return removeEventListener("pointermove", m); if (!on) return; dx = e.clientX - x0;
      if (Math.abs(dx) > 8) { c.style.translate = dx + "px"; c.style.rotate = dx / 28 + "deg"; c.dataset.to = dx > 70 ? "know" : dx < -70 ? "again" : ""; }
    });
    function end(e) {
      if (!c.isConnected) { removeEventListener("pointerup", end); removeEventListener("pointercancel", end); return; } if (!on) return; on = false; c.style.transition = "";
      var far = Math.abs(dx) > 90; if (!far) { c.style.translate = ""; c.style.rotate = ""; c.dataset.to = ""; }
      if (e.type === "pointerup") { if (far) go(dx > 0); else if (Math.abs(dx) < 8 && Math.abs(e.clientY - y0) < 8) flip(); }
    }
    addEventListener("pointerup", end); addEventListener("pointercancel", end);
  }
  document.addEventListener("keydown", function (e) {
    if (e.target.closest("input,select,textarea,a") || e.metaKey || e.ctrlKey || e.altKey) return;
    var r = root.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    if (e.key === "ArrowRight") { e.preventDefault(); go(true); } else if (e.key === "ArrowLeft") { e.preventDefault(); go(false); }
    else if (e.key === " " && !e.target.closest("button")) { e.preventDefault(); flip(); }
  });

  Promise.all([
    fetch("/assets/civics.json").then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }),
    fetch("/data/officials/v1.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
  ]).then(function (r) {
    bank = r[0]; officials = r[1]; root.textContent = ""; add(meter, fill);
    add(root, bar, add(el("div", "cards-top"), count, meter), stage, acts, el("p", "cards-keys", T.keys)); options(); build();
  }).catch(function () { root.textContent = ""; root.appendChild(el("p", "", T.error)); });
})();
