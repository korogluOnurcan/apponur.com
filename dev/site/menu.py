#!/usr/bin/env python3
"""Writes the menu, the footer and the lists of related pages on every page from one list: CATS below.

Run from the root of the repository after adding, renaming or moving a page:
  python3 dev/site/menu.py
It only replaces what stands between <!-- menu -->, <!-- footer -->, <!-- related --> or <!-- study --> and their ends.
"""
import glob, html, re
# (id, English, Spanish, pages); a page is (English path, Spanish path, English name, Spanish name, English line, Spanish line)
CATS = [
 ("test", "The test", "El examen", [
  ("/civics-test/", "/es/examen-civico/", "Citizenship test guide", "Guía del examen", "How it works and how to pass", "Cómo funciona y cómo aprobar"),
  ("/128-civics-questions/", "/es/128-preguntas-ciudadania/", "128 civics questions", "128 preguntas cívicas", "The 2025 test, with every answer", "El examen de 2025, en español e inglés"),
  ("/100-civics-questions/", "/es/100-preguntas-ciudadania/", "100 civics questions", "100 preguntas cívicas", "The 2008 test, for earlier N-400s", "El examen de 2008, para N-400 anteriores"),
  ("/65-20-civics-questions/", "/es/preguntas-ciudadania-65-20/", "65/20 questions", "Preguntas 65/20", "The 20 questions for 65 and older", "Las 20 preguntas para mayores de 65"),
  ("/state-answers/", "/es/respuestas-por-estado/", "Answers for your state", "Respuestas de tu estado", "Governor, senators and capital", "Gobernador, senadores y capital"),
  ("/age-exemptions/", "/es/ciudadania-en-espanol/", "Age exemptions", "Ciudadanía en español", "The 50/20, 55/15 and 65/20 rules", "Las reglas 50/20, 55/15 y 65/20"),
 ]),
 ("practice", "Practice", "Práctica", [
  ("/practice-test/", "/es/examen-de-practica/", "Practice test", "Examen de práctica", "New questions every time", "Preguntas nuevas cada vez"),
  ("/flashcards/", "/es/tarjetas-de-estudio/", "Flashcards", "Tarjetas de estudio", "Online with audio, or a PDF to print", "En línea con audio, o en PDF"),
  ("/study-plan/", "/es/plan-de-estudio/", "Study plan", "Plan de estudio", "Week by week until your interview", "Semana a semana hasta tu entrevista"),
  ("/reading-writing-test/", "/es/examen-lectura-escritura/", "Reading and writing", "Lectura y escritura", "Official word lists and dictation", "Listas oficiales de palabras y dictado"),
 ]),
 ("interview", "Interview", "Entrevista", [
  ("/citizenship-interview/", "/es/entrevista-de-ciudadania/", "The citizenship interview", "La entrevista de ciudadanía", "What to bring and what happens", "Qué llevar y qué pasa ese día"),
  ("/n-400-interview-questions/", "/es/preguntas-n-400/", "N-400 questions", "Preguntas del N-400", "What the officer asks about your form", "Lo que pregunta el oficial sobre tu formulario"),
 ]),
 ("apps", "Apps", "Apps", [
  ("/#apps", "/es/#apps", "Download the app", "Descarga la app", "iPhone, iPad and Android, in English or Spanish", "iPhone, iPad y Android, en español o inglés"),
  ("/best-citizenship-test-apps/", "/es/mejores-apps-examen-ciudadania/", "Compare citizenship apps", "Compara las apps", "Seven apps side by side", "Seis apps lado a lado"),
 ]),
 ("help", "Help", "Ayuda", [
  ("/support/", "/support/", "Support", "Ayuda y contacto", "Premium, your data, and our email", "Premium, tus datos y nuestro correo"),
  ("/privacy/", "/privacy/", "Privacy policy", "Política de privacidad", "What the apps keep, and where", "Qué guardan las apps y dónde"),
  ("/terms/", "/terms/", "Terms of use", "Términos de uso", "The rules for using the apps", "Las reglas para usar las apps"),
 ]),
]
NEAR = {"test": "practice", "practice": "interview", "interview": "practice", "apps": "practice"}  # what to offer next
STORES = [("https://apps.apple.com/us/app/id1615982636", "iPhone (English)", "iPhone (inglés)"), ("https://play.google.com/store/apps/details?id=com.apponur.uscitizenshiptest", "Android (English)", "Android (inglés)"),
          ("https://apps.apple.com/us/app/id1617090965", "iPhone (Spanish)", "iPhone (español)"), ("https://play.google.com/store/apps/details?id=com.apponur.spanishuscitizenshiptest", "Android (Spanish)", "Android (español)")]
e = lambda s: html.escape(s, quote=False)

def text(lang, en, es):
    """(attributes, text): pages with both languages on one address carry both, and lang.js switches them."""
    return (f' data-en="{html.escape(en)}" data-es="{html.escape(es)}"', e(en)) if lang == "both" else ("", e(es if lang == "es" else en))
def href(lang, p): return f'href="{p[0]}" data-href-en="{p[0]}" data-href-es="{p[1]}"' if lang == "both" and p[0] != p[1] else f'href="{p[1] if lang == "es" else p[0]}"'
def link(lang, p, here, line=True):
    a, t = text(lang, p[2], p[3]); b, u = text(lang, p[4], p[5]); cur = ' aria-current="page"' if here in p[:2] else ""
    return f'<li><a {href(lang, p)}{cur}><b{a}>{t}</b><span{b}>{u}</span></a></li>' if line else f'<li><a {href(lang, p)}{a}>{t}</a></li>'
def menu(lang, here):
    out = ""
    for key, en, es, pages in CATS:
        a, t = text(lang, en, es); on = " here" if any(here in p[:2] for p in pages) else ""
        out += f'\n      <details class="menu{on}" name="menu"><summary{a}>{t}</summary><ul>' + "".join(link(lang, p, here) for p in pages) + "</ul></details>"
    return out + "\n      "
def footer(lang, here):
    out = ""
    for key, en, es, pages in CATS:
        a, t = text(lang, en, es); items = [link(lang, p, here, False) for p in pages]
        if key == "apps": items = [f'<li><a href="{u}"{text(lang, x, y)[0]}>{text(lang, x, y)[1]}</a></li>' for u, x, y in STORES] + items[1:]
        out += f"\n      <div><h4{a}>{t}</h4><ul>" + "".join(items) + "</ul></div>"
    return out + "\n      "
def group(lang, cat, here):
    key, en, es, pages = cat; pages = [p for p in pages if here not in p[:2]]
    return f'\n        <div class="group"><h3 id="{key}"{text(lang, en, es)[0]}>{text(lang, en, es)[1]}</h3><ul class="study-list">' + "".join(link(lang, p, here) for p in pages) + "</ul></div>"
def related(lang, here):
    mine = next(c for c in CATS if any(here in p[:2] for p in c[3])); by = {c[0]: c for c in CATS}
    return '\n        <div class="groups">' + group(lang, mine, here).replace(' id="', ' id="more-') + group(lang, by[NEAR[mine[0]]], here).replace(' id="', ' id="more-') + "</div>\n      "
def put(s, name, value): return re.sub(rf"(<!-- {name} -->).*?(<!-- /{name} -->)", lambda m: m[1] + value + m[2], s, flags=re.S)

if __name__ == "__main__":
    n = 0
    for f in sorted(glob.glob("**/*.html", recursive=True)):
        if "node_modules" in f: continue
        with open(f, encoding="utf-8") as h: s = old = h.read()
        here = "/" + f.replace("index.html", ""); lang = "both" if f.split("/")[0] in ("privacy", "terms", "support") else "es" if f.startswith("es/") else "en"
        if "<!-- menu -->" in s: s = put(s, "menu", menu(lang, here))
        if "<!-- footer -->" in s: s = put(s, "footer", footer(lang, here))
        if "<!-- related -->" in s: s = put(s, "related", related(lang, here))
        if "<!-- study -->" in s: s = put(s, "study", '\n        <div class="groups">' + "".join(group(lang, c, here) for c in CATS[:3]) + "</div>\n      ")
        if s != old:
            n += 1
            with open(f, "w", encoding="utf-8") as h: h.write(s)
    print(n, "pages updated")
