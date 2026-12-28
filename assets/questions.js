// Question lists: search, 65/20 filter, hidden answers, print, read aloud, and the answers for the visitor's state.
// Every question and answer is in the HTML, so the lists work without this file.
(function () {
  var es = document.documentElement.lang === "es";
  var T = es
    ? { show: "Mostrar respuesta", listen: "Escuchar en inglés: ", one: "1 pregunta", many: " preguntas", none: "Ninguna pregunta coincide. Prueba con otra palabra.", vacant: "Vacante ahora", and: " y ",
        dc: { governor: "D.C. no tiene gobernador", senators: "D.C. no tiene senadores", capital: "D.C. no es un estado y no tiene capital" } }
    : { show: "Show answer", listen: "Listen: ", one: "1 question", many: " questions", none: "No question matches. Try another word.", vacant: "Vacant now", and: " or ",
        dc: { governor: "D.C. does not have a governor", senators: "D.C. has no U.S. senators", capital: "D.C. is not a state and does not have a capital" } };
  var article = document.querySelector(".doc article");
  var tools = document.getElementById("tools"), find = document.getElementById("find"), star = document.getElementById("only-star");
  var hide = document.getElementById("hide"), count = document.getElementById("count"), state = document.getElementById("state");
  var items = Array.prototype.slice.call(document.querySelectorAll(".q"));
  function plain(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘]/g, "'"); }
  tools.hidden = false;

  // ---------- each question: listen, and "show answer" while the answers are hidden ----------
  items.forEach(function (li) {
    var head = li.querySelector("h3,h4"), english = es ? head.querySelector(".en").textContent : head.textContent.replace(/^\s*\d+\.\s*/, "").replace(/★.*$/, "").trim();
    li._text = plain(li.textContent);
    if (window.Speak && Speak.can) li.appendChild(Speak.button(T.listen + english, function () {
      var hidden = article.classList.contains("hide-answers") && !li.classList.contains("open");
      var a = li.querySelector(es ? ".ans li .en" : ".ans li") || li.querySelector(".ans li"), who = li.querySelector("[data-local]");
      var answer = who ? (who.dataset.set || "") : a.textContent;
      return english + (hidden || !answer ? "" : " … " + answer);
    }));
    var b = document.createElement("button");
    b.type = "button"; b.className = "chip show"; b.textContent = T.show; b.hidden = true;
    b.addEventListener("click", function () { li.classList.add("open"); b.hidden = true; });
    li.appendChild(b); li._show = b;
  });

  // ---------- search and the 65/20 filter ----------
  function filter() {
    var words = find ? plain(find.value).split(/\s+/).filter(Boolean) : [], only = star && star.getAttribute("aria-pressed") === "true", n = 0;
    items.forEach(function (li) {
      var on = (!only || li.hasAttribute("data-star")) && words.every(function (w) { return li._text.indexOf(w) >= 0; });
      li.hidden = !on; if (on) n++;
    });
    document.querySelectorAll(".part").forEach(function (part) {
      part.querySelectorAll(".qs").forEach(function (list) { list.hidden = list.previousElementSibling.hidden = !list.querySelector(".q:not([hidden])"); });
      part.hidden = !part.querySelector(".q:not([hidden])");
    });
    count.textContent = !words.length && !only ? "" : n === 0 ? T.none : n === 1 ? T.one : n + T.many;
  }
  if (find) find.addEventListener("input", filter);
  if (star) star.addEventListener("click", function () { star.setAttribute("aria-pressed", String(star.getAttribute("aria-pressed") !== "true")); filter(); });

  hide.addEventListener("click", function () {
    var on = hide.getAttribute("aria-pressed") !== "true";
    hide.setAttribute("aria-pressed", String(on));
    article.classList.toggle("hide-answers", on);
    items.forEach(function (li) { li.classList.remove("open"); li._show.hidden = !on; });
  });
  document.getElementById("print").addEventListener("click", function () { window.print(); });

  // ---------- names: the visitor's state, and any official who changed after the page was written ----------
  fetch("/data/officials/v1.json", { cache: "no-cache" })
    .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
    .then(function (data) {
      document.querySelectorAll("[data-n]").forEach(function (el) {
        var v = data.national[el.dataset.n], name = v && (v.name || v);
        if (el.dataset.n === "presidentParty" && es) name = { Republican: "Republicano (Republican)", Democratic: "Demócrata (Democratic)" }[v] || v;
        if (typeof name === "string" && el.textContent !== name) el.textContent = name;
      });
      Object.keys(data.states).sort(function (a, b) { return data.states[a].name < data.states[b].name ? -1 : 1; }).forEach(function (code) {
        state.add(new Option(data.states[code].name, code));
      });
      function fill() {
        var s = data.states[state.value];
        document.querySelectorAll("[data-local]").forEach(function (li) {
          var kind = li.dataset.local, who = li.querySelector(".who"), link = li.querySelector("a");
          if (kind === "rep") return;
          if (!who.dataset.was) who.dataset.was = who.textContent;
          var text = !s ? "" : state.value === "DC" ? T.dc[kind]
            : kind === "capital" ? s.capital
            : kind === "governor" ? (s.governor ? s.governor.name : T.vacant)
            : s.senators.map(function (p) { return p.name; }).join(T.and) || T.vacant;
          li.dataset.set = text; who.textContent = text || who.dataset.was; link.hidden = !!text;
        });
        try { if (state.value) localStorage.setItem("state", state.value); else localStorage.removeItem("state"); } catch (e) {}
      }
      var saved = null;
      try { saved = localStorage.getItem("state"); } catch (e) {}
      if (saved && data.states[saved]) { state.value = saved; fill(); }
      state.addEventListener("change", fill);
    })
    .catch(function () { state.closest("label").hidden = true; });
})();
