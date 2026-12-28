// State answers pages: the "choose your state" card, and a check for names that changed after the page was built.
// The names are already in the HTML (see .github/scripts/state_pages.py), so the page works without this file.
(function () {
  var es = document.documentElement.lang === "es";
  var select = document.getElementById("state");
  var card = document.getElementById("state-card");
  var rows = Array.prototype.slice.call(document.querySelectorAll("tr[data-state]"));

  function cell(row, field) { return row.querySelector('[data-f="' + field + '"]'); }

  function show(row) {
    card.hidden = !row;
    if (!row) return;
    ["governor", "senators", "capital"].forEach(function (field) {
      card.querySelector('[data-c="' + field + '"]').textContent = cell(row, field).textContent;
    });
  }

  function chosen() { return rows.filter(function (row) { return row.id === select.value; })[0]; }

  rows.forEach(function (row) {
    var option = document.createElement("option");
    option.value = row.id;
    option.textContent = row.querySelector("th").firstChild.textContent;
    select.appendChild(option);
  });
  document.getElementById("picker").hidden = false;

  select.addEventListener("change", function () {
    show(chosen());
    // The address keeps the state, so it can be saved or shared.
    history.replaceState(null, "", select.value ? "#" + select.value : location.pathname);
  });

  // An address with a state (/state-answers/#texas) opens with that state chosen.
  var asked = location.hash.slice(1);
  if (rows.some(function (row) { return row.id === asked; })) {
    select.value = asked;
    show(chosen());
  }

  fetch("/data/officials/v1.json", { cache: "no-cache" })
    .then(function (response) { return response.ok ? response.json() : Promise.reject(response.status); })
    .then(function (data) {
      function put(element, text) { if (element && text && element.textContent !== text) element.textContent = text; }
      // Each name in its own span, so it never breaks at the end of a line.
      function putNames(element, people) {
        var names = people.filter(Boolean).map(function (person) { return person.name; });
        var and = es ? " y " : " and ";
        if (!names.length) return put(element, es ? "Vacante ahora" : "Vacant now");
        if (element.textContent === names.join(and)) return;
        element.textContent = "";
        names.forEach(function (name, i) {
          var span = document.createElement("span");
          span.className = "nm";
          span.textContent = name;
          if (i) element.append(and);
          element.append(span);
        });
      }

      rows.forEach(function (row) {
        var state = data.states[row.dataset.state];
        if (!state || row.dataset.state === "DC") return;
        putNames(cell(row, "governor"), [state.governor]);
        putNames(cell(row, "senators"), state.senators);
      });
      ["president", "vicePresident", "speaker", "chiefJustice"].forEach(function (key) {
        put(document.querySelector('[data-n="' + key + '"]'), (data.national[key] || {}).name);
      });
      var party = data.national.presidentParty;
      if (es) party = { Republican: "Republicano (Republican)", Democratic: "Demócrata (Democratic)" }[party] || party;
      put(document.querySelector('[data-n="presidentParty"]'), party);

      var date = data.checkedAt.slice(0, 10);
      document.querySelectorAll("[data-checked] time").forEach(function (time) {
        time.dateTime = date;
        time.textContent = new Date(date + "T12:00:00Z").toLocaleDateString(es ? "es-US" : "en-US",
          { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
      });
      show(chosen());
    })
    .catch(function () { /* Offline or blocked: the names in the page stay. */ });
})();
