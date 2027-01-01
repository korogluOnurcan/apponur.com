// The study plan: takes the interview date and the test, and writes the weeks. Ticks stay on this device.
// Without this file the page still shows the eight-week plan that is in the HTML.
(function () {
  var form = document.getElementById("plan-form"), out = document.getElementById("plan-weeks"); if (!form) return;
  var es = document.documentElement.lang === "es", loc = es ? "es-US" : "en-US", data = JSON.parse(document.getElementById("plan-data").textContent), T = data.t;
  form.hidden = false;
  function get(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var saved = get("plan"), date = form.elements.date, test = form.elements.test, sum = document.getElementById("plan-sum"), cal = document.getElementById("plan-ics");
  function local(s) { var p = s.split("-"); return new Date(+p[0], p[1] - 1, +p[2]); }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function plus(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function show(d) { return d.toLocaleDateString(loc, { month: "short", day: "numeric" }); }
  function fill(s, v) { return s.replace(/\{(\w+)\}/g, function (_, k) { return v[k]; }); }
  var today = new Date(); today.setHours(0, 0, 0, 0);
  date.min = iso(plus(today, 1)); if (saved.date && local(saved.date) > today) date.value = saved.date; if (saved.test) test.value = saved.test;

  function make() {
    var total = { "2025": 128, "2008": 100, "star": 20 }[test.value], list = data.lists[test.value], from = today;
    if (saved.from && saved.date === date.value && local(saved.from) <= today) from = local(saved.from);
    var end = date.value ? local(date.value) : plus(from, 56), days = Math.max(1, Math.round((end - from) / 864e5));
    if (end <= today) { sum.textContent = T.past; out.textContent = ""; cal.hidden = true; return; }
    var review = days < 4 ? 1 : Math.max(2, Math.min(14, Math.round(days * .2))), learn = Math.max(1, days - review), per = Math.ceil(total / learn), weeks = Math.max(1, Math.ceil(learn / 7)), n = 0, ticks = get("plan-ticks");
    saved = { date: date.value, test: test.value, from: iso(from) }; put("plan", saved);
    var need = Math.ceil(total / per);
    sum.textContent = fill(date.value ? T.sum : T.sumNo, { days: Math.round((end - today) / 864e5), per: per, min: Math.max(15, Math.min(60, Math.round((per * 2 + 12) / 5) * 5)) });
    out.textContent = "";
    for (var w = 0; w < weeks; w++) {
      var a = plus(from, w * 7), last = Math.min(learn, (w + 1) * 7), b = plus(from, last - 1), lo = Math.min(total, n) + 1; n = Math.min(total, Math.round(total * last / learn));
      var items = [], extra = data.extra[weeks === 1 ? 0 : Math.round(w * (data.extra.length - 1) / (weeks - 1))];
      if (lo <= n) items.push([fill(lo === n ? T.one : T.range, { a: lo, b: n }), list + (test.value === "star" ? "" : "#q" + lo)]);
      if (w) items.push([T.cards, data.cards]); items.push(extra);
      if (weeks === 1) items = items.concat(data.extra.slice(1, 4));
      row(fill(T.week, { n: w + 1 }), show(a) + " – " + show(b), items, "w" + w, ticks);
    }
    row(T.review, show(plus(from, learn)) + " – " + show(plus(end, -1)), data.last, "r", ticks);
    if (date.value) row(T.day, end.toLocaleDateString(loc, { weekday: "long", month: "long", day: "numeric" }), data.day, "d", ticks);
    cal.hidden = !date.value; cal.onclick = function () { file(end, per); };
  }
  function row(title, when, items, key, ticks) {
    var li = document.createElement("li"), h = document.createElement("h3"), s = document.createElement("span"), ul = document.createElement("ul");
    h.textContent = title; s.textContent = when; h.appendChild(s); li.appendChild(h);
    items.forEach(function (it, i) {
      var l = document.createElement("li"), c = document.createElement("input"), a = document.createElement(it[1] ? "a" : "span"), id = "t-" + key + i;
      c.type = "checkbox"; c.id = id; c.checked = !!ticks[key + i]; c.setAttribute("aria-label", it[0]); a.textContent = it[0]; if (it[1]) a.href = it[1];
      c.onchange = function () { var t = get("plan-ticks"); if (c.checked) t[key + i] = 1; else delete t[key + i]; put("plan-ticks", t); };
      l.appendChild(c); l.appendChild(a); ul.appendChild(l);
    });
    li.appendChild(ul); out.appendChild(li);
  }
  // A calendar file: a daily reminder at 7 p.m. until the day before, and the interview day.
  function file(end, per) {
    function d(x) { return iso(x).replace(/-/g, ""); }
    var stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, ""), L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Apponur//Study plan//EN",
      "BEGIN:VEVENT", "UID:study-" + stamp + "@apponur.com", "DTSTAMP:" + stamp, "DTSTART:" + d(today) + "T190000", "DURATION:PT20M", "RRULE:FREQ=DAILY;UNTIL=" + d(plus(end, -1)) + "T235959", "SUMMARY:" + T.calStudy, "DESCRIPTION:" + fill(T.calNote, { per: per }) + " " + location.origin + location.pathname, "END:VEVENT",
      "BEGIN:VEVENT", "UID:interview-" + stamp + "@apponur.com", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + d(end), "SUMMARY:" + T.calDay, "DESCRIPTION:" + T.calBring, "END:VEVENT", "END:VCALENDAR"];
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([L.join("\r\n")], { type: "text/calendar" })); a.download = "study-plan.ics"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }
  date.addEventListener("change", make); test.addEventListener("change", make);
  form.addEventListener("submit", function (e) { e.preventDefault(); make(); });
  if (saved.date || saved.test) make();
})();
