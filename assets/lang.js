// Language handling for apponur.com.
// The home and guide pages have separate English (/) and Spanish (/es/) URLs.
// Privacy, terms and support hold both languages on one URL and switch in place.
// Order for those pages: ?lang=es|en in the URL, then the visitor's last choice, then the browser language.
document.documentElement.classList.add("js");
(function () {
  function stored() { try { return localStorage.getItem("lang"); } catch (e) { return null; } }
  function store(l) { try { localStorage.setItem("lang", l); } catch (e) {} }

  var q = new URLSearchParams(location.search).get("lang");
  var fixed = document.documentElement.getAttribute("data-fixed-lang");

  // Old links such as /?lang=es go to the Spanish home page.
  if (fixed === "en" && q === "es" && document.querySelector("link[hreflang='es']")) {
    location.replace(new URL(document.querySelector("link[hreflang='es']").href).pathname + location.hash);
    return;
  }

  if (fixed) {
    document.addEventListener("DOMContentLoaded", function () {
      document.querySelectorAll(".lang a[hreflang]").forEach(function (a) {
        a.addEventListener("click", function () { store(a.getAttribute("hreflang")); });
      });
    });
    store(fixed);
    return;
  }

  var initial = (q === "es" || q === "en") ? q
    : (stored() || ((navigator.language || "en").toLowerCase().indexOf("es") === 0 ? "es" : "en"));

  function apply(l) {
    document.documentElement.lang = l;
    store(l);
    document.querySelectorAll("[data-en]").forEach(function (el) {
      el.textContent = el.getAttribute("data-" + l);
    });
    document.querySelectorAll("[data-href-en]").forEach(function (el) {
      el.setAttribute("href", el.getAttribute("data-href-" + l));
    });
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.lang === l);
    });
    var t = document.querySelector("meta[name='title-" + l + "']");
    if (t) document.title = t.content;
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.addEventListener("click", function () { apply(b.dataset.lang); });
    });
    apply(initial);
  });
})();

// On a phone the links sit behind a menu button; without this script they stay a row that scrolls sideways.
document.addEventListener("DOMContentLoaded", function () {
  var top = document.querySelector(".top"), nav = top && top.querySelector("nav");
  if (!nav || !nav.querySelector(".menu")) return;
  var b = document.createElement("button");
  b.type = "button";
  b.className = "menu-btn";
  b.setAttribute("aria-label", document.documentElement.lang === "es" ? "Menú" : "Menu");
  b.setAttribute("aria-expanded", "false");
  b.innerHTML = "<i></i>";
  function set(open) { top.classList.toggle("open", open); b.setAttribute("aria-expanded", open); }
  b.addEventListener("click", function () { set(!top.classList.contains("open")); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
  top.insertBefore(b, nav);
  top.classList.add("has-menu");
  nav.setAttribute("data-lenis-prevent", "");
  // One category open at a time; a click outside or Escape closes it.
  var menus = nav.querySelectorAll(".menu");
  function shut(but) { menus.forEach(function (m) { if (m !== but) m.open = false; }); }
  menus.forEach(function (m) { m.addEventListener("toggle", function () { if (m.open) shut(m); }); });
  document.addEventListener("click", function (e) { if (!e.target.closest(".menu") || e.target.closest(".menu a")) shut(); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var open = nav.querySelector(".menu[open]"); shut(); if (open) open.firstElementChild.focus();
  });
});
