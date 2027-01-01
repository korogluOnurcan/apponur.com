#!/usr/bin/env python3
"""Writes the names on the state answers and question list pages from data/officials/v1.json.

Search engines and AI assistants read the HTML as it is served, so the current names are in the page itself.
assets/state-answers.js and assets/questions.js read the same JSON in the browser and correct a name that changed
since this ran.

Only the text between <!-- officials:NAME --> and <!-- /officials:NAME --> is replaced, and the year in the title of
a question list ("... for 2027"). The rest of each page is edited by hand.

officials.py runs this at the end of every run on GitHub. By hand, from the root of the repository:
  python3 .github/scripts/state_pages.py

Python 3.9+, standard library only.
"""

import datetime as dt
import html
import json
import re
import sys

DATA = "data/officials/v1.json"

MONTHS_ES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre",
             "noviembre", "diciembre"]

# States whose Spanish name differs from the English one.
NAMES_ES = {
    "DC": "Distrito de Columbia", "HI": "Hawái", "LA": "Luisiana", "MI": "Míchigan", "MS": "Misisipi",
    "MO": "Misuri", "NC": "Carolina del Norte", "ND": "Dakota del Norte", "NH": "Nuevo Hampshire",
    "NJ": "Nueva Jersey", "NM": "Nuevo México", "NY": "Nueva York", "OR": "Oregón", "PA": "Pensilvania",
    "SC": "Carolina del Sur", "SD": "Dakota del Sur", "TX": "Texas", "WV": "Virginia Occidental",
}

TEXT = {
    "en": {
        "page": "state-answers/index.html", "and": " and ", "vacant": "Vacant now",
        "labels": ("Governor", "U.S. senators", "Capital"),
        "dc": ("D.C. does not have a governor", "D.C. has no U.S. senators",
               "D.C. is not a state and does not have a capital"),
        "parties": {},
    },
    "es": {
        "page": "es/respuestas-por-estado/index.html", "and": " y ", "vacant": "Vacante ahora",
        "labels": ("Gobernador", "Senadores", "Capital"),
        "dc": ("D.C. no tiene gobernador", "D.C. no tiene senadores", "D.C. no es un estado y no tiene capital"),
        "parties": {"Republican": "Republicano (Republican)", "Democratic": "Demócrata (Democratic)"},
    },
}

# Question lists that show the national officials (and the date they were checked), by language.
LISTS = {
    "en": ("128-civics-questions/index.html", "100-civics-questions/index.html", "65-20-civics-questions/index.html"),
    "es": ("es/128-preguntas-ciudadania/index.html", "es/100-preguntas-ciudadania/index.html",
           "es/preguntas-ciudadania-65-20/index.html"),
}
# These have the current year in the title too.
YEARS = ("practice-test/index.html", "es/examen-de-practica/index.html", "flashcards/index.html",
         "es/tarjetas-de-estudio/index.html", "study-plan/index.html", "es/plan-de-estudio/index.html")


def slug(name):
    return re.sub(r"[^a-z]+", "-", name.lower()).strip("-")


def day(iso, lang):
    d = dt.date.fromisoformat(iso[:10])
    if lang == "es":
        return f"{d.day} de {MONTHS_ES[d.month - 1]} de {d.year}"
    return f"{d:%B} {d.day}, {d.year}"


def whole(name):
    """A name that never breaks at the end of a line."""
    return f'<span class="nm">{html.escape(name, quote=False)}</span>'


def state_rows(states, lang):
    text = TEXT[lang]
    rows = []
    for code, state in states.items():
        name = NAMES_ES.get(code, state["name"]) if lang == "es" else state["name"]
        rows.append((name, code, state))
    # Accents sort with their plain letter: Míchigan next to Minnesota.
    plain = str.maketrans("áéíóú", "aeiou")
    rows.sort(key=lambda row: row[0].lower().translate(plain))

    out = []
    for name, code, state in rows:
        if code == "DC":
            values = [html.escape(value, quote=False) for value in text["dc"]]
        else:
            senators = text["and"].join(whole(s["name"]) for s in state["senators"])
            governor = (state["governor"] or {}).get("name")
            values = (whole(governor) if governor else text["vacant"], senators or text["vacant"],
                      html.escape(state["capital"], quote=False))
        english = f"<small>{html.escape(state['name'])}</small>" if name != state["name"] else ""
        cells = "".join(
            f'<td data-label="{label}"><span data-f="{field}">{value}</span></td>'
            for label, field, value in zip(text["labels"], ("governor", "senators", "capital"), values))
        out.append(f'            <tr id="{slug(state["name"])}" data-state="{code}">'
                   f'<th scope="row">{html.escape(name)}{english}</th>{cells}</tr>')
    return "\n" + "\n".join(out) + "\n            "


def fill(page, name, value):
    pattern = re.compile(rf"(<!-- officials:{name} -->).*?(<!-- /officials:{name} -->)", re.S)
    page, count = pattern.subn(lambda m: m[1] + value + m[2], page)
    if not count:
        sys.exit(f"Marker officials:{name} is missing.")
    return page


def this_year(page, year):
    """The year in the page's title and share title: "... for 2027", "... para 2027"."""
    def line(match):
        return re.sub(r"\b(for|para) 20\d\d\b", lambda m: f"{m[1]} {year}", match[0])
    return re.sub(r'<title>[^<]*</title>|<meta property="og:title"[^>]*>', line, page)


def refresh_list(path, lang, national, checked):
    with open(path, encoding="utf-8") as f:
        page = f.read()
    values = {key: html.escape(national[key]["name"], quote=False)
              for key in ("president", "vicePresident", "speaker", "chiefJustice")}
    party = national["presidentParty"]
    values["presidentParty"] = TEXT[lang]["parties"].get(party, party)
    values["checked"] = f'<time datetime="{checked}">{day(checked, lang)}</time>'
    for name in sorted(set(re.findall(r"<!-- officials:(\w+) -->", page))):
        page = fill(page, name, values[name])
    page = this_year(page, checked[:4])
    with open(path, "w", encoding="utf-8") as f:
        f.write(page)
    print(f"{path}: names confirmed {checked}")


def main():
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    national = data["national"]
    if len(data["states"]) != 51:
        sys.exit("The data doesn't have 50 states and D.C.; the pages were left as they were.")

    for lang, text in TEXT.items():
        with open(text["page"], encoding="utf-8") as f:
            page = f.read()
        page = fill(page, "states", state_rows(data["states"], lang))
        for key in ("president", "vicePresident", "speaker", "chiefJustice"):
            page = fill(page, key, html.escape(national[key]["name"], quote=False))
        party = national["presidentParty"]
        page = fill(page, "presidentParty", text["parties"].get(party, party))
        checked = data["checkedAt"][:10]
        page = fill(page, "checked", f'<time datetime="{checked}">{day(checked, lang)}</time>')
        with open(text["page"], "w", encoding="utf-8") as f:
            f.write(page)
        print(f"{text['page']}: names confirmed {checked}")

        for path in LISTS[lang]:
            refresh_list(path, lang, national, checked)
    for path in YEARS:
        with open(path, encoding="utf-8") as f:
            page = f.read()
        with open(path, "w", encoding="utf-8") as f:
            f.write(this_year(page, data["checkedAt"][:4]))


if __name__ == "__main__":
    main()
