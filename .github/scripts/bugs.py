#!/usr/bin/env python3
"""Edits data/bugs/v1.json, the list on the hidden https://apponur.com/app/known-bugs/ page.

The apps open that page from Contact Us › Bug Reward, so people can check whether a bug is
already known before they report it. Nothing else on the site links to it.

Run without arguments for a menu (in Turkish), or use the commands directly:

  bugs.py list
  bugs.py add --en "Audio stops after the screen locks" [--es "..."] [--platform ios|android] [--app en|es]
  bugs.py fixed 3 [--version 4.1]      # mark bug 3 fixed (in version 4.1)
  bugs.py fixing 3                     # move bug 3 back to "Being fixed"
  bugs.py edit 3 [--en ...] [--es ...] [--platform ...] [--app ...]
  bugs.py remove 3

Each entry:
  id         number, given automatically
  status     "fixing" or "fixed"
  en, es     the bug in English and Spanish (es may be empty; the page then shows en)
  platforms  ["ios"], ["android"] or both; a single one shows as a tag
  apps       ["en"], ["es"] or both; a single one shows as a tag
  reported   YYYY-MM-DD
  fixed      YYYY-MM-DD or null
  fixed_in   app version that has the fix, or null ("coming in the next update")
"""

import argparse
import datetime
import json
import os
import sys

PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "data", "bugs", "v1.json")
PLATFORMS = ["ios", "android"]
APPS = ["en", "es"]


def today():
    return datetime.date.today().isoformat()


def load():
    with open(PATH, encoding="utf-8") as f:
        data = json.load(f)
    data.setdefault("bugs", [])
    return data


def save(data):
    data["updated"] = today()
    data["bugs"].sort(key=lambda b: b["id"])
    tmp = PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(tmp, PATH)


def find(data, bug_id):
    for b in data["bugs"]:
        if b["id"] == bug_id:
            return b
    sys.exit(f"Hata #{bug_id} listede yok.")


def scope(value, allowed):
    """'ios' -> ['ios'], None/'' /'all' -> all of them."""
    if not value or value == "all":
        return list(allowed)
    if value not in allowed:
        sys.exit(f"'{value}' geçersiz; şunlardan biri olmalı: {', '.join(allowed)} veya all")
    return [value]


def describe(b):
    state = "ÇÖZÜLDÜ" if b["status"] == "fixed" else "ÇÖZÜLÜYOR"
    extra = []
    if b["status"] == "fixed":
        extra.append(f"sürüm {b['fixed_in']}" if b.get("fixed_in") else "sonraki güncellemede")
    if len(b.get("platforms", PLATFORMS)) == 1:
        extra.append(b["platforms"][0])
    if len(b.get("apps", APPS)) == 1:
        extra.append(f"{b['apps'][0].upper()} uygulaması")
    tail = f"  ({', '.join(extra)})" if extra else ""
    es = f"\n        ES: {b['es']}" if b.get("es") else "\n        ES: (yok, İngilizcesi gösterilir)"
    return f"  #{b['id']:<3} [{state}] {b['en']}{tail}{es}"


def cmd_list(data, _=None):
    if not data["bugs"]:
        print("  Liste boş.")
    for b in sorted(data["bugs"], key=lambda b: (b["status"] == "fixed", b["id"])):
        print(describe(b))


def cmd_add(data, a):
    en = a.en.strip()
    if not en:
        sys.exit("İngilizce açıklama boş olamaz.")
    bug = {
        "id": max((b["id"] for b in data["bugs"]), default=0) + 1,
        "status": "fixing",
        "en": en,
        "es": (a.es or "").strip(),
        "platforms": scope(a.platform, PLATFORMS),
        "apps": scope(a.app, APPS),
        "reported": a.date or today(),
        "fixed": None,
        "fixed_in": None,
    }
    data["bugs"].append(bug)
    save(data)
    print(f"Eklendi (Çözülüyor):\n{describe(bug)}")


def cmd_fixed(data, a):
    b = find(data, a.id)
    b["status"] = "fixed"
    b["fixed"] = a.date or today()
    b["fixed_in"] = (a.version or "").strip() or None
    save(data)
    print(f"Çözüldü olarak işaretlendi:\n{describe(b)}")


def cmd_fixing(data, a):
    b = find(data, a.id)
    b["status"] = "fixing"
    b["fixed"] = None
    b["fixed_in"] = None
    save(data)
    print(f"Tekrar Çözülüyor'a alındı:\n{describe(b)}")


def cmd_edit(data, a):
    b = find(data, a.id)
    if a.en is not None and a.en.strip():
        b["en"] = a.en.strip()
    if a.es is not None:
        b["es"] = a.es.strip()
    if a.platform is not None:
        b["platforms"] = scope(a.platform, PLATFORMS)
    if a.app is not None:
        b["apps"] = scope(a.app, APPS)
    save(data)
    print(f"Güncellendi:\n{describe(b)}")


def cmd_remove(data, a):
    b = find(data, a.id)
    data["bugs"].remove(b)
    save(data)
    print(f"Silindi: #{b['id']} {b['en']}")


# ---------- menu ----------

def ask(prompt, default=None):
    suffix = f" [{default}]" if default else ""
    value = input(f"{prompt}{suffix}: ").strip()
    return value or (default or "")


def ask_id(data, wanted_status=None):
    candidates = [b for b in data["bugs"] if wanted_status is None or b["status"] == wanted_status]
    if not candidates:
        print("  Uygun hata yok.")
        return None
    for b in candidates:
        print(describe(b))
    raw = ask("Hata numarası (#)")
    try:
        bug_id = int(raw.lstrip("#"))
    except ValueError:
        print("  Numara anlaşılmadı.")
        return None
    if not any(b["id"] == bug_id for b in candidates):
        print("  Bu numara listede yok.")
        return None
    return bug_id


def ask_scope(prompt, options, current=None):
    """Blank means all of them, or, when editing (current given), keep what it is."""
    hint = f"şu an: {'/'.join(current)}, boş = aynı kalsın" if current else "boş = hepsi"
    raw = ask(f"{prompt} ({' / '.join(options)} / all; {hint})").lower()
    if raw in options or raw == "all":
        return raw
    return None if current else "all"


def menu():
    while True:
        data = load()
        print("\n=== Bilinen hatalar (apponur.com/app/known-bugs) ===")
        cmd_list(data)
        print("\n1) Yeni hata ekle (Çözülüyor bölümüne)")
        print("2) Bir hatayı Çözüldü yap")
        print("3) Çözüldü'yü geri al (tekrar Çözülüyor)")
        print("4) Bir hatanın yazısını düzenle")
        print("5) Bir hatayı listeden sil")
        print("6) Bitir")
        choice = ask("Seçim")
        ns = argparse.Namespace(date=None)
        if choice == "1":
            print("Kullanıcının göreceği kısa bir cümle yaz. Örn: \"Ekran kilitlenince sesli okuma duruyor\" →")
            ns.en = ask("İngilizce")
            if not ns.en:
                print("  Boş bırakıldı, eklenmedi.")
                continue
            ns.es = ask("İspanyolca (boş = İngilizcesi gösterilir)")
            ns.platform = ask_scope("Platform", PLATFORMS)
            ns.app = ask_scope("Uygulama", APPS)
            cmd_add(data, ns)
        elif choice == "2":
            ns.id = ask_id(data, "fixing")
            if ns.id is None:
                continue
            ns.version = ask("Düzeltmenin geldiği sürüm (örn. 4.1; henüz yayında değilse boş bırak)")
            cmd_fixed(data, ns)
        elif choice == "3":
            ns.id = ask_id(data, "fixed")
            if ns.id is not None:
                cmd_fixing(data, ns)
        elif choice == "4":
            ns.id = ask_id(data)
            if ns.id is None:
                continue
            b = find(data, ns.id)
            ns.en = ask("İngilizce", b["en"])
            ns.es = ask("İspanyolca", b.get("es") or None)
            ns.platform = ask_scope("Platform", PLATFORMS, b.get("platforms", PLATFORMS))
            ns.app = ask_scope("Uygulama", APPS, b.get("apps", APPS))
            cmd_edit(data, ns)
        elif choice == "5":
            ns.id = ask_id(data)
            if ns.id is not None and ask("Emin misin? (e/h)", "h").lower().startswith("e"):
                cmd_remove(data, ns)
        elif choice == "6" or choice == "":
            return
        else:
            print("  1-6 arası bir seçim yap.")


def main():
    if len(sys.argv) == 1:
        try:
            menu()
        except (KeyboardInterrupt, EOFError):
            print()
        return

    p = argparse.ArgumentParser(description="apponur.com bilinen hatalar listesi")
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list")
    s = sub.add_parser("add")
    s.add_argument("--en", required=True)
    s.add_argument("--es")
    s.add_argument("--platform", choices=PLATFORMS + ["all"])
    s.add_argument("--app", choices=APPS + ["all"])
    s.add_argument("--date", help="YYYY-MM-DD, default today")
    s = sub.add_parser("fixed")
    s.add_argument("id", type=int)
    s.add_argument("--version")
    s.add_argument("--date")
    s = sub.add_parser("fixing")
    s.add_argument("id", type=int)
    s = sub.add_parser("edit")
    s.add_argument("id", type=int)
    s.add_argument("--en")
    s.add_argument("--es")
    s.add_argument("--platform", choices=PLATFORMS + ["all"])
    s.add_argument("--app", choices=APPS + ["all"])
    s = sub.add_parser("remove")
    s.add_argument("id", type=int)
    a = p.parse_args()
    {"list": cmd_list, "add": cmd_add, "fixed": cmd_fixed, "fixing": cmd_fixing,
     "edit": cmd_edit, "remove": cmd_remove}[a.cmd](load(), a)


if __name__ == "__main__":
    main()
