#!/usr/bin/env python3
"""Makes the six PDFs in /pdf/ from assets/civics.json with headless Chrome.

Run from the root of the repository after the questions, the President, Vice President or Chief Justice change:
  python3 dev/pdf/build.py
Names that change more often or by state (Speaker, senators, representative, governor, capital) are left as a line to
fill in, so a printed list never shows an old one.
"""
import datetime, html, json, os, subprocess, tempfile, shutil
from concurrent.futures import ThreadPoolExecutor
ROOT = os.getcwd()
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
BANK = json.load(open("assets/civics.json")); NAT = json.load(open("data/officials/v1.json"))["national"]
MES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
D = datetime.date.today(); e = lambda s: html.escape(s, quote=False)
T = {
 "en": dict(date=f"{D:%B} {D.day}, {D.year}", q="Question", write="Write today’s name:", look="apponur.com/state-answers", rep="house.gov",
   t25="128 civics questions and answers", t08="100 civics questions and answers", s25="2025 civics test, for people who filed Form N-400 on or after October 20, 2025",
   s08="2008 civics test, for people who filed Form N-400 before October 20, 2025",
   r25="The officer asks up to 20 of these questions out loud. 12 correct answers pass.", r08="The officer asks up to 10 of these questions out loud. 6 correct answers pass.",
   star="★ marks the 20 questions for applicants who are 65 or older and have been permanent residents for at least 20 years.",
   note="One answer is enough, unless the question asks for more.", foot="Names checked {d}. Practice free at apponur.com. Apponur is independent and not affiliated with USCIS.",
   how="Print double-sided, flip on the long edge, then cut along the lines.", cards="Citizenship test flashcards", party={}),
 "es": dict(date=f"{D.day} de {MES[D.month-1]} de {D.year}", q="Pregunta", write="Escribe el nombre de hoy:", look="apponur.com/es/respuestas-por-estado", rep="house.gov",
   t25="128 preguntas cívicas con respuestas", t08="100 preguntas cívicas con respuestas", s25="Examen cívico de 2025, para quienes presentaron el N-400 el 20 de octubre de 2025 o después",
   s08="Examen cívico de 2008, para quienes presentaron el N-400 antes del 20 de octubre de 2025",
   r25="El oficial hace hasta 20 de estas preguntas en voz alta. Apruebas con 12 correctas.", r08="El oficial hace hasta 10 de estas preguntas en voz alta. Apruebas con 6 correctas.",
   star="★ marca las 20 preguntas para solicitantes de 65 años o más con al menos 20 años como residentes permanentes.",
   note="Basta con una respuesta, a menos que la pregunta pida más.", foot="Nombres revisados el {d}. Practica gratis en apponur.com/es. Apponur es independiente y no está afiliado a USCIS.",
   how="Imprime por los dos lados, voltea por el borde largo y recorta por las líneas.", cards="Tarjetas para el examen de ciudadanía", party={"Republican": "Republicano", "Democratic": "Demócrata"}),
}
FONT = f"@font-face{{font-family:Archivo;src:url('file://{ROOT}/assets/fonts/archivo.woff2');font-weight:100 900;font-stretch:62% 125%}}*{{box-sizing:border-box;margin:0;padding:0}}html{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}body{{font-family:Archivo;color:#16284A}}"

def answers(q, l):
    """[(English, Spanish)], or None when the reader fills in the name."""
    if q.get("local") or q.get("name") == "speaker": return None
    if q.get("name"):
        v = NAT[q["name"]]; v = v if isinstance(v, str) else v["name"]; return [(v, T["es"]["party"].get(v, "") if l == "es" else "")]
    return [(a, b if l == "es" and a != b else "") for a, b in zip(q["a"], q["ae"])]

def sheet(l, test):
    t = T[l]; y = test[2:]; out = ""
    for q in BANK[test]:
        a = answers(q, l); star = " ★" if q.get("s") else ""; title = e(q["q"]) + star if l == "en" else f'{e(q["qe"])}{star}<i lang="en">{e(q["q"])}</i>'
        body = f'<p class="w">{t["write"]}<u></u><small>{t["rep"] if q.get("local") == "rep" else t["look"]}</small></p>' if a is None else "<ul>" + "".join(f'<li>{e(y2 or x)}{f"<i>{e(x)}</i>" if y2 else ""}</li>' for x, y2 in a) + "</ul>"
        out += f'<div class="q"><b>{q["n"]}</b><div><h2>{title}</h2>{body}</div></div>'
    return f'''<!doctype html><html lang="{l}"><meta charset="utf-8"><title>{t["t"+y]} | Apponur</title><style>{FONT}@page{{size:Letter;margin:13mm 13mm 14mm}}
header{{background:#0F1C38;color:#fff;border-radius:8px;padding:20px 24px;margin-bottom:14px}}h1{{font-size:27px;font-weight:700;font-stretch:110%;letter-spacing:-.03em;line-height:1.05}}header p{{font-size:12px;line-height:1.45;margin-top:7px;color:#DCE4F3}}header p b{{color:#fff}}
main{{columns:2;column-gap:9mm}}.q{{display:grid;grid-template-columns:24px 1fr;gap:4px;padding:6px 0;border-top:.7px solid #B9C5DA;break-inside:avoid;font-size:10.6px;line-height:1.33}}.q>b{{color:#B5222E;font-size:12px}}h2{{font-size:11.6px;line-height:1.28;font-weight:700}}i{{font-style:normal;color:#4A5A7A;font-weight:400}}h2 i{{display:block;font-size:10.4px}}li i::before{{content:" · "}}ul{{list-style:none;margin-top:2px}}li{{padding-left:9px;position:relative}}li::before{{content:"";position:absolute;left:0;top:.5em;width:3.5px;height:3.5px;background:#B5222E}}
.w{{margin-top:3px}}.w u{{display:block;height:17px;border-bottom:1px solid #16284A;text-decoration:none}}small{{color:#4A5A7A}}footer{{margin-top:12px;font-size:9.5px;color:#4A5A7A}}</style>
<header><h1>{t["t"+y]}</h1><p><b>{t["s"+y]}.</b><br>{t["r"+y]} {t["note"]}<br>{t["star"]}</p></header><main>{out}</main><footer>{t["foot"].format(d=t["date"])}</footer>'''

def cards(l):
    t = T[l]; bank = BANK["2025"]; pages = ""
    for i in range(0, len(bank), 8):
        part = bank[i:i+8]; front = back = ""
        for q in part: front += f'<div class="c f"><span>{q["n"]}{" ★" if q.get("s") else ""}</span><h2 lang="en">{e(q["q"])}</h2>{("<p>" + e(q["qe"]) + "</p>") if l == "es" else ""}</div>'
        rows = [part[j:j+2][::-1] for j in range(0, len(part), 2)]  # mirrored, so each answer lands behind its question
        for q in [x for r in rows for x in r]:
            a = answers(q, l)
            body = f'<p class="w">{t["write"]}<u></u><u></u><small>{t["rep"] if q.get("local") == "rep" else t["look"]}</small></p>' if a is None else f'<ul class="{"long" if len(a) > 5 else ""}">' + "".join(f'<li>{e(x)}{f"<i>{e(y)}</i>" if y else ""}</li>' for x, y in a) + "</ul>"
            back += f'<div class="c b"><span>{q["n"]}</span>{body}</div>'
        pages += f'<section>{front}</section><section>{back}</section>'
    return f'''<!doctype html><html lang="{l}"><meta charset="utf-8"><title>{t["cards"]}: 128 | Apponur</title><style>{FONT}@page{{size:Letter;margin:0}}
section{{width:216mm;height:279mm;padding:9.5mm 8mm;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(4,1fr);break-after:page;overflow:hidden}}section:last-child{{break-after:auto}}
.c{{position:relative;border:.6px dashed #9AA8C2;margin:-.3px;padding:11mm 8mm 6mm;display:flex;flex-direction:column;justify-content:center;overflow:hidden}}.c span{{position:absolute;left:8mm;top:5mm;font-weight:700;font-size:13px;color:#B5222E}}
h2{{font-size:18px;line-height:1.18;font-weight:650;letter-spacing:-.015em;text-wrap:balance}}.f p{{font-size:12.5px;line-height:1.3;margin-top:6px;color:#4A5A7A}}
ul{{list-style:none;font-size:14.5px;line-height:1.25;font-weight:600}}li{{margin:3px 0}}li i{{font-style:normal;font-weight:400;color:#4A5A7A;font-size:.84em;display:block}}.long{{columns:2;column-gap:10px;font-size:10px}}.long li{{break-inside:avoid;margin:1.5px 0}}
.w{{font-size:13px;font-weight:600}}.w u{{display:block;height:26px;border-bottom:1px solid #16284A;text-decoration:none}}small{{font-weight:400;color:#4A5A7A}}</style>{pages}'''

JOBS = {"128-civics-questions-2025": lambda: sheet("en", "2025"), "100-civics-questions-2008": lambda: sheet("en", "2008"), "128-preguntas-ciudadania-2025": lambda: sheet("es", "2025"),
        "100-preguntas-ciudadania-2008": lambda: sheet("es", "2008"), "civics-flashcards-128": lambda: cards("en"), "tarjetas-ciudadania-128": lambda: cards("es")}
def run(name):
    tmp = tempfile.mkdtemp(); open(tmp + "/a.html", "w", encoding="utf-8").write(JOBS[name]().replace("EE. UU.", "EE.\u00a0UU.")); out = f"{ROOT}/pdf/{name}.pdf"
    try: subprocess.run([CHROME, "--headless=new", "--no-first-run", f"--user-data-dir={tmp}/p", "--allow-file-access-from-files", "--no-pdf-header-footer", "--virtual-time-budget=2000", f"--print-to-pdf={out}", f"file://{tmp}/a.html"], capture_output=True, timeout=45)
    finally: shutil.rmtree(tmp, ignore_errors=True)
    return f"{name}.pdf {os.path.getsize(out)//1024} KB"
if __name__ == "__main__":
    os.makedirs("pdf", exist_ok=True)
    with ThreadPoolExecutor(3) as pool:
        for line in pool.map(run, JOBS): print(line)
