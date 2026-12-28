// The civics practice test: random questions, answered out loud and marked by the visitor, with the real pass rules.
(function () {
  var root = document.getElementById("sim"), es = document.documentElement.lang === "es";
  var T = es ? {
    which: "¿Qué examen vas a tomar?", t25: "Examen de 2025", s25: "Presentaste tu N-400 el 20 de octubre de 2025 o después. Hasta 20 preguntas.", t08: "Examen de 2008", s08: "Presentaste tu N-400 antes del 20 de octubre de 2025. Hasta 10 preguntas.",
    senior: "Califico para la regla 65/20", seniorS: "65 años o más y 20 años como residente permanente. 10 de solo 20 preguntas.", state: "Tu estado", pick: "Elige tu estado (opcional)", options: "Opciones", read: "Leer las preguntas en voz alta", readS: "En inglés, como el oficial.",
    trans: "Mostrar la traducción al español", transS: "Desactívala para practicar solo en inglés.", start: "Empezar el examen", q: "Pregunta", of: " de hasta ", ok: "Correctas", miss: "Falladas", need: " de ", listen: "Escuchar la pregunta",
    aloud: "Di tu respuesta en voz alta, en inglés. Después mira la respuesta oficial.", see: "Ver la respuesta", official: "Respuestas oficiales", any: "Basta con una, a menos que la pregunta pida más.", got: "La acerté", no: "La fallé",
    pass: "Aprobaste", passS: function (c, d) { return "Acertaste " + c + " de " + d + " preguntas. En el examen real, el oficial se detendría aquí."; },
    fail: "Esta vez no aprobaste", failS: function (c, d) { return "Acertaste " + c + " de " + d + " preguntas. Estudia las que fallaste e inténtalo otra vez: recibirás preguntas nuevas."; },
    missed: "Las preguntas que fallaste", again: "Hacer otro examen", change: "Cambiar las opciones", quit: "Salir", depends: { rep: "El nombre de tu representante. Depende de tu dirección.", senators: "Uno de los senadores de tu estado.", governor: "El gobernador de tu estado.", capital: "La capital de tu estado." },
    find: { rep: ["https://www.house.gov/representatives/find-your-representative", "Buscar a tu representante"], state: ["/es/respuestas-por-estado/", "Buscar la respuesta de tu estado"] }, error: "No se pudieron cargar las preguntas. Revisa tu conexión y vuelve a cargar la página.", now: "La persona que ocupa el cargo hoy.",
    dc: { governor: "D.C. does not have a governor", senators: "D.C. has no U.S. senators", capital: "D.C. is not a state and does not have a capital" }
  } : {
    which: "Which test will you take?", t25: "2025 test", s25: "You filed your N-400 on or after October 20, 2025. Up to 20 questions.", t08: "2008 test", s08: "You filed your N-400 before October 20, 2025. Up to 10 questions.",
    senior: "I qualify for the 65/20 rule", seniorS: "65 or older with 20 years as a permanent resident. 10 out of only 20 questions.", state: "Your state", pick: "Choose your state (optional)", options: "Options", read: "Read the questions aloud", readS: "Like the officer does.",
    start: "Start the test", q: "Question", of: " of up to ", ok: "Correct", miss: "Missed", need: " of ", listen: "Listen to the question",
    aloud: "Say your answer out loud. Then look at the official answer.", see: "Show the answer", official: "Official answers", any: "One is enough, unless the question asks for more.", got: "I got it right", no: "I missed it",
    pass: "You passed", passS: function (c, d) { return "You got " + c + " of " + d + " questions right. On the real test, the officer would stop here."; },
    fail: "Not this time", failS: function (c, d) { return "You got " + c + " of " + d + " questions right. Study the ones you missed and try again. You will get new questions."; },
    missed: "The questions you missed", again: "Take another test", change: "Change the options", quit: "Quit", depends: { rep: "The name of your representative. It depends on your address.", senators: "One of your state’s U.S. senators.", governor: "The governor of your state.", capital: "The capital of your state." },
    find: { rep: ["https://www.house.gov/representatives/find-your-representative", "Find your representative"], state: ["/state-answers/", "Find your state’s answer"] }, error: "The questions could not be loaded. Check your connection and reload the page.", now: "The person in office today.",
    dc: { governor: "D.C. does not have a governor", senators: "D.C. has no U.S. senators", capital: "D.C. is not a state and does not have a capital" }
  };
  var can = window.Speak && Speak.can;
  var opt = { test: "2025", senior: false, state: "", read: false, trans: true };
  try { Object.assign(opt, JSON.parse(localStorage.getItem("practice") || "{}")); opt.state = localStorage.getItem("state") || opt.state; } catch (e) {}
  var bank, officials, run, focusNext = false;

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function add(parent) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]); return parent; }
  function btn(text, cls, go) { var b = el("button", "btn" + (cls ? " " + cls : ""), text); b.type = "button"; b.addEventListener("click", go); return b; }
  // Puts a new screen in the card. After the first one, focus moves to its heading so screen readers read it.
  function show(node, target) {
    if (can) Speak.stop();
    root.textContent = ""; root.appendChild(node);
    if (focusNext && target) { target.tabIndex = -1; target.style.outline = "none"; target.focus({ preventScroll: true }); if (root.getBoundingClientRect().top < 0) root.scrollIntoView(); }
    focusNext = true;
  }
  function save() { try { localStorage.setItem("practice", JSON.stringify({ test: opt.test, senior: opt.senior, read: opt.read, trans: opt.trans })); if (opt.state) localStorage.setItem("state", opt.state); else localStorage.removeItem("state"); } catch (e) {} }

  // ---------- options ----------
  function choice(type, name, value, title, small, on, change) {
    var i = el("input"); i.type = type; i.name = name; i.value = value; i.checked = on;
    i.addEventListener("change", function () { change(i.checked); });
    return add(el("label"), i, add(el("span"), el("b", "", title), el("small", "", small)));
  }
  function setup() {
    var f = el("div"), lead = el("legend", "", T.which);
    var test = add(el("fieldset"), lead, add(el("div", "pick"),
      choice("radio", "test", "2025", T.t25, T.s25, opt.test === "2025", function () { opt.test = "2025"; }),
      choice("radio", "test", "2008", T.t08, T.s08, opt.test === "2008", function () { opt.test = "2008"; }),
      choice("checkbox", "senior", "1", T.senior, T.seniorS, opt.senior, function (v) { opt.senior = v; })));
    var where = el("div", "field"), lab = el("label", "lab", T.state), sel = el("select");
    lab.htmlFor = sel.id = "sim-state"; sel.add(new Option(T.pick, ""));
    if (officials) Object.keys(officials.states).sort(function (a, b) { return officials.states[a].name < officials.states[b].name ? -1 : 1; }).forEach(function (c) { sel.add(new Option(officials.states[c].name, c)); });
    sel.value = opt.state; sel.addEventListener("change", function () { opt.state = sel.value; });
    add(where, lab, sel);
    var more = add(el("fieldset"), el("legend", "", T.options), add(el("div", "pick"),
      can && choice("checkbox", "read", "1", T.read, T.readS, opt.read, function (v) { opt.read = v; }),
      es && choice("checkbox", "trans", "1", T.trans, T.transS, opt.trans, function (v) { opt.trans = v; })));
    show(add(f, test, officials && where, (can || es) && more, btn(T.start, "", start)), lead);
  }

  // ---------- questions ----------
  function rules() { return opt.senior ? { ask: 10, pass: 6, fail: 5 } : opt.test === "2025" ? { ask: 20, pass: 12, fail: 9 } : { ask: 10, pass: 6, fail: 5 }; }
  function start() {
    save();
    var pool = bank[opt.test].filter(function (q) { return !opt.senior || q.s; }).slice(), key = "seen-" + opt.test, seen = [];
    try { seen = JSON.parse(sessionStorage.getItem(key) || "[]"); } catch (e) {}
    for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    var r = rules(), fresh = pool.filter(function (q) { return seen.indexOf(q.n) < 0; });
    // Questions from the last tests come back only when the list runs out of new ones.
    if (fresh.length < r.ask) { seen = []; fresh = fresh.concat(pool.filter(function (q) { return fresh.indexOf(q) < 0; })); }
    run = { list: fresh.slice(0, r.ask), at: 0, ok: 0, missed: [], rule: r };
    try { sessionStorage.setItem(key, JSON.stringify(seen.concat(run.list.map(function (q) { return q.n; })))); } catch (e) {}
    question();
  }
  function answers(q) {   // [{en, es}], and a link when the answer depends on where the visitor lives
    var n = officials && officials.national, s = officials && officials.states[opt.state];
    if (q.name) { var v = n && n[q.name], name = v && (v.name || v); return name ? { list: [{ en: name }], note: T.now } : { list: [], link: ["https://www.uscis.gov/citizenship/testupdates", "uscis.gov/citizenship/testupdates"] }; }
    if (q.local) {
      if (q.local === "rep" || !s) return { list: [], note: T.depends[q.local], link: q.local === "rep" ? T.find.rep : T.find.state };
      if (opt.state === "DC") return { list: [{ en: T.dc[q.local] }] };
      if (q.local === "senators") return s.senators.length ? { list: s.senators.map(function (p) { return { en: p.name }; }) } : { list: [], note: T.depends.senators, link: T.find.state };
      var one = q.local === "capital" ? s.capital : s.governor && s.governor.name;
      return one ? { list: [{ en: one }] } : { list: [], note: T.depends[q.local], link: T.find.state };
    }
    return { list: q.a.map(function (a, i) { return { en: a, es: es && opt.trans && q.ae[i] !== a ? q.ae[i] : "" }; }) };
  }
  function answerNode(q) {
    var a = answers(q), box = el("div"), ul = el("ul");
    a.list.forEach(function (x) { var li = el("li"), en = el("span", "", x.en); en.lang = "en"; add(li, en); if (x.es) add(li, el("span", "tr", " · " + x.es)); ul.appendChild(li); });
    if (a.list.length) box.appendChild(ul);
    if (a.note) box.appendChild(el("p", "quiet", a.note));
    if (a.link) { var l = el("a", "", a.link[1]); l.href = a.link[0]; l.target = "_blank"; l.rel = "noopener"; add(box, add(el("p"), l)); }
    return { node: box, many: a.list.length > 1 };
  }
  function tally(label, n, of) { var s = el("span"); add(s, document.createTextNode(label + " ")); add(s, el("b", "", String(n))); if (of) s.appendChild(document.createTextNode(T.need + of)); return s; }
  function question() {
    var q = run.list[run.at], page = el("div"), h = el("h2", "", q.q); h.lang = "en";
    var top = add(el("div", "score"), tally(T.q, run.at + 1, null), tally(T.ok, run.ok, run.rule.pass), tally(T.miss, run.missed.length, run.rule.fail));
    top.firstChild.appendChild(document.createTextNode(T.of + run.rule.ask));
    var ask = add(el("div", "ask"), h, es && opt.trans && el("span", "tr", q.qe)), speaker = can && Speak.button(T.listen, q.q);
    if (speaker) ask.appendChild(speaker);
    var tip = el("p", "quiet", T.aloud), row = el("div", "row"), box = el("div"); box.setAttribute("aria-live", "polite");
    add(row, btn(T.see, "", function () {
      var a = answerNode(q);
      tip.remove(); row.remove();
      add(box, add(el("div", "official"), el("b", "", T.official), a.node, a.many && el("p", "quiet", T.any)));
      var yes = btn(T.got, "", function () { mark(true); });
      add(page, add(el("div", "row"), yes, btn(T.no, "alt", function () { mark(false); })));
      yes.focus({ preventScroll: true });
    }), btn(T.quit, "alt", setup));
    show(add(page, top, ask, tip, box, row), h);
    if (opt.read && speaker) Speak.say(q.q, speaker);
  }
  function mark(right) {
    if (right) run.ok++; else run.missed.push(run.list[run.at]);
    run.at++;
    if (run.ok >= run.rule.pass) return result(true);
    if (run.missed.length >= run.rule.fail || run.at >= run.list.length) return result(false);
    question();
  }
  function result(passed) {
    var h = el("h2", "", passed ? T.pass : T.fail), page = add(el("div", "result"), h, el("p", "", (passed ? T.passS : T.failS)(run.ok, run.at)));
    if (run.missed.length) {
      var list = el("ul", "missed");
      run.missed.forEach(function (q) { var b = el("b", "", q.q); b.lang = "en"; list.appendChild(add(el("li"), b, es && opt.trans && el("span", "quiet", q.qe), answerNode(q).node)); });
      add(page, el("p", "lab", T.missed), list);
    }
    show(add(page, add(el("div", "row"), btn(T.again, "", start), btn(T.change, "alt", setup))), h);
  }

  Promise.all([
    fetch("/assets/civics.json").then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }),
    fetch("/data/officials/v1.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
  ]).then(function (r) { bank = r[0]; officials = r[1]; setup(); })
    .catch(function () { root.textContent = ""; root.appendChild(el("p", "", T.error)); });
})();
