# -*- coding: utf-8 -*-
"""Lit les 283 fiches de Programmes/<catégorie>/<logiciel>/index.html, sans jamais les modifier.

    python _site/fiches.py            → contrôle et résumé
"""
import html
import os
import re
import unicodedata

SITE = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(SITE)
SOURCE = os.path.join(RACINE, "Programmes")


def slug(s):
    s = "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.category(c).startswith("M")).lower()
    return re.sub(r"[^a-z0-9]+", "-", s.replace("+", " plus ").replace("#", " sharp ")).strip("-")


def texte(h):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", h))).strip()


def un(motif, h, obligatoire=True):
    m = re.search(motif, h, re.S)
    assert m or not obligatoire, motif
    return texte(m[1]) if m else ""


def lire(cat, nom):
    d = os.path.join(SOURCE, cat, nom)
    with open(os.path.join(d, "index.html"), encoding="utf-8") as f:
        h = f.read()
    dl = {texte(a): texte(b) for a, b in re.findall(r"<dt>(.*?)</dt><dd[^>]*>(.*?)</dd>", h, re.S)}
    listes = {texte(t).lower(): [texte(x) for x in re.findall(r"<li>(.*?)</li>", l, re.S)] for t, l in re.findall(r"<h2>([^<]*)</h2>\s*<[uo]l>(.*?)</[uo]l>", h, re.S)}
    fichiers = sorted(f for f in os.listdir(d) if f not in ("index.html", "Screenshot.png"))
    return {"cat": cat, "dossier": nom, "nom": un(r"<h1>(.*?)</h1>", h), "slogan": un(r'<p class="tag">(.*?)</p>', h), "usage": un(r'<p class="cat">(.*?)</p>', h).split("·")[-1].strip(),
            "resume": un(r'<section id="presentation"><h2>[^<]*</h2>(.*?)</section>', h), "dl": dl, "listes": listes, "fichiers": fichiers,
            "note": un(r'class="card note"><h2>[^<]*</h2>(.*?)</div>', h, False), "ligne": un(r'<p class="file">(.*?)</p>', h, False),
            "liens": re.findall(r'<a class="btn[^"]*" href="([^"]*)"[^>]*>(.*?)</a>', h)}


def lire_tout():
    return [lire(c, n) for c in sorted(os.listdir(SOURCE), key=slug) if os.path.isdir(os.path.join(SOURCE, c)) for n in sorted(os.listdir(os.path.join(SOURCE, c)), key=slug) if os.path.isdir(os.path.join(SOURCE, c, n))]


if __name__ == "__main__":
    from collections import Counter
    L = lire_tout()
    print(len(L), "logiciels,", len({x["cat"] for x in L}), "catégories")
    print("champs :", Counter(k for x in L for k in x["dl"]).most_common())
    print("listes :", Counter(k for x in L for k in x["listes"]).most_common())
    print("licences :", Counter(re.split(r"[.,]", x["dl"].get("Type de licence", "?"))[0] for x in L).most_common(30))
    print("systèmes :", Counter(x["dl"].get("Systèmes compatibles", "?") for x in L).most_common(25))
    print("sans fichier :", [x["nom"] for x in L if not x["fichiers"]])
    print("plusieurs fichiers :", [(x["nom"], x["fichiers"]) for x in L if len(x["fichiers"]) > 1])
    print("fichier fourni ≠ disque :", [(x["nom"], x["dl"].get("Fichier fourni"), x["fichiers"]) for x in L if not any(f in x["dl"].get("Fichier fourni", "") for f in x["fichiers"])][:20])
    print("sans empreinte :", [x["nom"] for x in L if not re.fullmatch(r"[0-9a-f]{64}", x["dl"].get("Empreinte SHA-256", ""))][:20])
    s = Counter(slug(x["nom"]) for x in L)
    print("slugs en double :", [k for k, v in s.items() if v > 1], "| nom ≠ dossier :", [(x["nom"], x["dossier"]) for x in L if x["nom"] != x["dossier"]][:20])
    print("usages :", len({x["usage"] for x in L}), Counter(x["usage"] for x in L).most_common(12))
    print("libellés des boutons :", Counter(re.sub(re.escape(html.escape(x["nom"])), "X", b[1]) for x in L for b in x["liens"]).most_common(8))
